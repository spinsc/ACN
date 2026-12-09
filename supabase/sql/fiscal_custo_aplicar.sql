-- Aplicar ao cadastro o custo e o dado fiscal da última nota de entrada (09/12/2026, fatia E6 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md). É a PRIMEIRA fatia da entrada de notas que grava em
-- dado existente (o cadastro de itens): por isso só acontece por escolha de uma pessoa, campo a campo, depois de ela ver o antes e o depois, e fica no histórico.
-- Decisões do Matheus (09/12/2026): (1) cada campo segue a regra que já existe: custo, IPI, ST e NCM são campos do item e só o Admin os altera (regra de 03/12, enquanto o Focco existe);
-- CEST e origem são dado fiscal: Admin, gerentes e Fiscal; (2) acima de 30% de diferença do custo do cadastro o sistema pede o MOTIVO (5 letras ou mais) e deixa aplicar.
-- Como funciona: a tela só MOSTRA a prévia; quem calcula é o banco, de novo, a partir da linha da nota (chave + posição) que a pessoa escolheu, conferindo que ela ainda vale (nota autorizada,
-- não cancelada, produto ainda ligado a ESTE item, não é remessa de cliente). A conta é a mesma de FiscalCusto.ts (preço líquido = valor − desconto + frete + outras, ÷ (quantidade × fator);
-- IPI% sobre o líquido; ST% sobre o líquido com IPI; custo com 4 casas, percentuais com 4 casas). Tudo ou nada, com o item travado.
--  * `antes`: o que a tela viu do cadastro. Se outra pessoa mexeu no meio, recusa (LC013) para ninguém sobrescrever sem ver.
--  * custo grava em `cadastro_itens_valores.custo_unit` (onde o custo mora desde a V1) e IPI e ST em `cadastro_itens`; NCM em `cadastro_itens`; CEST e origem em `fiscal_itens`.
--  * a origem da nota entra convertida (1 vira 2 e 6 vira 7: mercadoria importada comprada no mercado interno; a confirmar com a Audicon).
--  * item comprado em embalagem ou com moeda que não é real: o custo não se aplica por aqui (LC012).
--  * "uma operação, dois CNPJ": cada aplicação guarda a empresa da nota que a originou (`fiscal_custo_aplicacoes.empresa`, obrigatória, sem padrão).
-- Aqui: UMA TABELA NOVA (o histórico, só a função grava) e DUAS FUNÇÕES. Nenhum dado existente muda ao aplicar este SQL.
-- Para desfazer: fiscal_custo_aplicar_reverter.sql (as funções saem; a tabela do histórico só com o OK do usuário).

set local lock_timeout = '3s';

create table if not exists public.fiscal_custo_aplicacoes (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.cadastro_itens(id) on delete set null,
  item_codigo text,
  item_nome text,
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,   -- a empresa da nota que deu o custo: nunca ACN por padrão
  chave text not null,
  n integer not null,
  numero bigint,
  emissao_dia date,
  fornecedor text,
  campos text[] not null check (cardinality(campos) > 0),
  antes jsonb not null,
  depois jsonb not null,
  diferenca_pct numeric,
  motivo text,
  aplicado_em timestamptz not null default clock_timestamp(),
  aplicado_por_id uuid                                                                   -- auth_usuarios.id (pessoa é o ID)
);
create index if not exists fiscal_custo_aplicacoes_item_idx on public.fiscal_custo_aplicacoes (item_id, aplicado_em desc);

alter table public.fiscal_custo_aplicacoes enable row level security;
revoke all on public.fiscal_custo_aplicacoes from anon, public;
revoke insert, update, delete, truncate on public.fiscal_custo_aplicacoes from authenticated;
drop policy if exists etapa17_valores on public.fiscal_custo_aplicacoes;
create policy etapa17_valores on public.fiscal_custo_aplicacoes for select to authenticated
  using ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores()));

-- ── Quantas OPs já têm nota emitida com este item (o aviso de que NCM e origem novos só valem daqui para a frente) ──
create or replace function public.fiscal_item_em_ops_com_nota(p_item_id uuid)
returns integer
language sql
stable
security invoker
set search_path to 'public', 'pg_temp'
as $$
  select count(*)::integer
    from public.oples o
   where (nullif(btrim(coalesce(o.numero_nf, '')), '') is not null or nullif(btrim(coalesce(o.numero_nf_servico, '')), '') is not null)
     and jsonb_typeof(o.itens_vendidos) = 'array'
     and o.itens_vendidos @> jsonb_build_array(jsonb_build_object('item_id', p_item_id::text));
$$;
revoke all on function public.fiscal_item_em_ops_com_nota(uuid) from public, anon;
grant execute on function public.fiscal_item_em_ops_com_nota(uuid) to authenticated;

-- ── A porta de gravação ──
-- p: {item_id, chave, n, campos: ['custo'|'ncm'|'cest'|'origem'...], motivo, antes: {custo_unit, ipi_pct, st_pct, ncm, cest, origem_fiscal}}
create or replace function public.fiscal_custo_aplicar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_item uuid; v_chave text := btrim(coalesce(p->>'chave', '')); v_n integer; v_motivo text := btrim(coalesce(p->>'motivo', ''));
  v_antes jsonb := coalesce(p->'antes', '{}'::jsonb);
  v_campos text[]; v_c text;
  v_admin boolean := (select public.eh_admin());
  v_fiscal boolean := (select public.eh_admin()) or coalesce((select public.perfil_atual()) ~* '^gerente', false) or (select public.tem_alguma_aba(array['fiscal']));
  v_ator uuid; v_agora timestamptz := clock_timestamp();
  it public.cadastro_itens%rowtype; vl public.cadastro_itens_valores%rowtype; vf public.fiscal_itens%rowtype; v_tem_vl boolean; v_tem_vf boolean;
  r record;
  v_fator numeric; v_qtd numeric; v_liq numeric; v_qn numeric; v_preco numeric; v_ipi numeric; v_st numeric; v_ipi_pct numeric; v_st_pct numeric; v_total numeric;
  v_custo_antes numeric; v_ipi_antes numeric; v_st_antes numeric; v_total_antes numeric; v_dif numeric;
  v_ncm text; v_cest text; v_origem smallint; v_origem_nota text;
  v_antes_reg jsonb := '{}'::jsonb; v_depois jsonb := '{}'::jsonb; v_id uuid;
begin
  if not ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: o custo das notas é de quem é do Fiscal, Financeiro ou Compras e vê valores.' using errcode = '42501';
  end if;
  begin
    v_item := nullif(p->>'item_id', '')::uuid; v_n := (p->>'n')::integer;
  exception when others then v_item := null; v_n := null;
  end;
  if v_item is null or v_n is null or v_chave = '' then
    raise exception 'Faltam o item ou a linha da nota. Atualize a janela e confira.' using errcode = 'LC001';
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into v_campos from jsonb_array_elements_text(coalesce(p->'campos', '[]'::jsonb)) x;
  if cardinality(v_campos) = 0 then raise exception 'Marque o que quer aplicar ao cadastro.' using errcode = 'LC001'; end if;
  foreach v_c in array v_campos loop
    if v_c not in ('custo', 'ncm', 'cest', 'origem') then raise exception 'Campo desconhecido: %.', v_c using errcode = 'LC001'; end if;
    if v_c in ('custo', 'ncm') and not v_admin then
      raise exception 'Só o Admin altera % do item (regra do cadastro de itens).', case v_c when 'custo' then 'o custo, o IPI e o ST' else 'o NCM' end using errcode = 'LC010';
    end if;
    if v_c in ('cest', 'origem') and not v_fiscal then
      raise exception 'Sem permissão para alterar o % do item: é do Admin, dos gerentes e do Fiscal.', case v_c when 'cest' then 'CEST' else 'origem' end using errcode = 'LC010';
    end if;
  end loop;

  select * into it from public.cadastro_itens where id = v_item for update;
  if not found or not coalesce(it.ativo, true) or coalesce(it.eh_conjunto_instalacao, false) then
    raise exception 'O item não existe, está desativado ou é o Conjunto Elétrico. Atualize e confira.' using errcode = 'LC011';
  end if;
  if 'custo' = any (v_campos) then
    if coalesce(it.compra_multiplo, 1) > 1 then raise exception 'Este item é comprado em embalagem com mais de uma unidade: o custo se ajusta pela ficha do item.' using errcode = 'LC012'; end if;
    if upper(btrim(coalesce(it.moeda, 'REAL'))) not in ('REAL', 'BRL') then raise exception 'Este item tem o custo em outra moeda que não o real: o custo se ajusta pela ficha do item.' using errcode = 'LC012'; end if;
  end if;

  -- a linha da nota: precisa valer agora (a tela pode estar velha)
  select en.empresa, en.numero, en.emissao_dia, en.emitente_nome, i.ncm, i.cest, i.origem, i.quantidade, l.fator,
         v.valor_total, v.valor_desconto, v.valor_frete, v.valor_outras, v.valor_ipi, v.valor_st
    into r
    from public.fiscal_entradas en
    join public.fiscal_entradas_itens i on i.chave = en.chave
    join public.fiscal_entradas_itens_valores v on v.chave = i.chave and v.n = i.n
    join public.fiscal_produtos_fornecedor l on l.situacao = 'ligado' and l.item_id = v_item and l.emitente_cnpj = en.emitente_cnpj
         and l.codigo = btrim(coalesce(i.codigo, '')) and l.unidade = upper(btrim(coalesce(i.unidade, '')))
    left join public.fiscal_entradas_tipos t on t.chave = en.chave
   where en.chave = v_chave and i.n = v_n and coalesce(en.autorizada, true)
     and not exists (select 1 from public.fiscal_entradas_eventos c where c.chave = en.chave and c.tp_evento = '110111' and (c.cstat is null or c.cstat in ('135', '136', '155')))
     and coalesce(t.itens -> (i.n::text) ->> 'tipo', t.tipo, '') <> 'remessa_cliente';
  if not found then
    raise exception 'Esta entrada não vale mais (nota cancelada, produto desligado ou ligado a outro item). Atualize e confira.' using errcode = 'LC020';
  end if;

  v_fator := r.fator; v_qtd := r.quantidade;
  v_liq := coalesce(r.valor_total, 0) - coalesce(r.valor_desconto, 0) + coalesce(r.valor_frete, 0) + coalesce(r.valor_outras, 0);
  if v_fator is null or v_fator <= 0 or v_qtd is null or v_qtd <= 0 or r.valor_total is null or v_liq <= 0 then
    raise exception 'Esta linha não permite calcular o custo (sem quantidade, fator ou valor).' using errcode = 'LC021';
  end if;
  v_qn := v_qtd * v_fator; v_preco := v_liq / v_qn; v_ipi := coalesce(r.valor_ipi, 0); v_st := coalesce(r.valor_st, 0);
  v_ipi_pct := v_ipi / v_liq * 100; v_st_pct := v_st / (v_liq + v_ipi) * 100; v_total := v_preco + v_ipi / v_qn + v_st / v_qn;

  select * into vl from public.cadastro_itens_valores where item_id = v_item; v_tem_vl := found;
  select * into vf from public.fiscal_itens where item_id = v_item; v_tem_vf := found;
  v_custo_antes := coalesce(vl.custo_unit, 0); v_ipi_antes := coalesce(it.ipi_pct, 0); v_st_antes := coalesce(it.st_pct, 0);
  v_total_antes := v_custo_antes * (1 + v_ipi_antes / 100) * (1 + v_st_antes / 100);
  if v_total_antes > 0 then v_dif := (v_total - v_total_antes) / v_total_antes * 100; end if;

  -- ninguém sobrescreve o que não viu: o que a tela leu tem de ser o que está no cadastro agora
  if 'custo' = any (v_campos) and (
       not (v_antes ? 'custo_unit' and v_antes ? 'ipi_pct' and v_antes ? 'st_pct')
       or round(coalesce((v_antes ->> 'custo_unit')::numeric, 0), 6) is distinct from round(v_custo_antes, 6)
       or round(coalesce((v_antes ->> 'ipi_pct')::numeric, 0), 6) is distinct from round(v_ipi_antes, 6)
       or round(coalesce((v_antes ->> 'st_pct')::numeric, 0), 6) is distinct from round(v_st_antes, 6)) then
    raise exception 'Outra pessoa mudou o custo, o IPI ou o ST deste item enquanto a janela estava aberta. Atualize e confira.' using errcode = 'LC013';
  end if;
  if 'ncm' = any (v_campos) and (not (v_antes ? 'ncm') or regexp_replace(coalesce(v_antes ->> 'ncm', ''), '\D', '', 'g') is distinct from regexp_replace(coalesce(it.ncm, ''), '\D', '', 'g')) then
    raise exception 'Outra pessoa mudou o NCM deste item enquanto a janela estava aberta. Atualize e confira.' using errcode = 'LC013';
  end if;
  if 'cest' = any (v_campos) and (not (v_antes ? 'cest') or regexp_replace(coalesce(v_antes ->> 'cest', ''), '\D', '', 'g') is distinct from regexp_replace(coalesce(vf.cest, ''), '\D', '', 'g')) then
    raise exception 'Outra pessoa mudou o CEST deste item enquanto a janela estava aberta. Atualize e confira.' using errcode = 'LC013';
  end if;
  if 'origem' = any (v_campos) and (not (v_antes ? 'origem_fiscal') or coalesce(v_antes ->> 'origem_fiscal', '') is distinct from coalesce(vf.origem_fiscal::text, '')) then
    raise exception 'Outra pessoa mudou a origem deste item enquanto a janela estava aberta. Atualize e confira.' using errcode = 'LC013';
  end if;

  -- a trava de 30%: não impede, exige o motivo
  if 'custo' = any (v_campos) and v_dif is not null and abs(v_dif) - 30 > 1e-9 and length(v_motivo) < 5 then
    raise exception 'O custo da nota difere % %% do cadastro. Escreva o motivo (5 letras ou mais) para aplicar.', round(v_dif, 1) using errcode = 'LC030';
  end if;

  if 'custo' = any (v_campos) then
    if round(v_preco, 4) <= 0 then raise exception 'O custo por unidade ficou abaixo de R$ 0,0001: confira o fator da ligação do produto.' using errcode = 'LC022'; end if;
    v_antes_reg := v_antes_reg || jsonb_build_object('custo_unit', v_custo_antes, 'ipi_pct', v_ipi_antes, 'st_pct', v_st_antes);
    v_depois := v_depois || jsonb_build_object('custo_unit', round(v_preco, 4), 'ipi_pct', round(v_ipi_pct, 4), 'st_pct', round(v_st_pct, 4));
  end if;
  if 'ncm' = any (v_campos) then
    v_ncm := regexp_replace(coalesce(r.ncm, ''), '\D', '', 'g');
    if length(v_ncm) <> 8 then raise exception 'A nota não traz um NCM de 8 dígitos para esta linha.' using errcode = 'LC040'; end if;
    v_antes_reg := v_antes_reg || jsonb_build_object('ncm', it.ncm);
    v_depois := v_depois || jsonb_build_object('ncm', v_ncm);
  end if;
  if 'cest' = any (v_campos) then
    v_cest := regexp_replace(coalesce(r.cest, ''), '\D', '', 'g');
    if length(v_cest) <> 7 then raise exception 'A nota não traz um CEST de 7 dígitos para esta linha.' using errcode = 'LC041'; end if;
    if v_tem_vf and vf.cest_nao_se_aplica then raise exception 'O cadastro fiscal diz que o CEST não se aplica a este item: desmarque isso antes.' using errcode = 'LC042'; end if;
    v_antes_reg := v_antes_reg || jsonb_build_object('cest', vf.cest);
    v_depois := v_depois || jsonb_build_object('cest', v_cest);
  end if;
  if 'origem' = any (v_campos) then
    v_origem_nota := btrim(coalesce(r.origem, ''));
    if v_origem_nota !~ '^[0-8]$' then raise exception 'A nota não traz a origem da mercadoria para esta linha.' using errcode = 'LC043'; end if;
    v_origem := case v_origem_nota when '1' then 2 when '6' then 7 else v_origem_nota::smallint end;
    v_antes_reg := v_antes_reg || jsonb_build_object('origem_fiscal', vf.origem_fiscal);
    v_depois := v_depois || jsonb_build_object('origem_fiscal', v_origem, 'origem_na_nota', v_origem_nota::smallint);
  end if;

  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está de fato no computador, não a pessoa do "Ver como"

  if 'custo' = any (v_campos) then
    insert into public.cadastro_itens_valores (item_id, custo_unit, atualizado_em) values (v_item, round(v_preco, 4), v_agora)
      on conflict (item_id) do update set custo_unit = excluded.custo_unit, atualizado_em = excluded.atualizado_em;
    update public.cadastro_itens set ipi_pct = round(v_ipi_pct, 4), st_pct = round(v_st_pct, 4) where id = v_item;
  end if;
  if 'ncm' = any (v_campos) then update public.cadastro_itens set ncm = v_ncm where id = v_item; end if;
  if 'cest' = any (v_campos) or 'origem' = any (v_campos) then
    insert into public.fiscal_itens (item_id, cest, origem_fiscal, atualizado_em, atualizado_por_id)
    values (v_item, case when 'cest' = any (v_campos) then v_cest end, case when 'origem' = any (v_campos) then v_origem end, v_agora, v_ator)
    on conflict (item_id) do update set
      cest = case when 'cest' = any (v_campos) then excluded.cest else public.fiscal_itens.cest end,
      cest_nao_se_aplica = case when 'cest' = any (v_campos) then false else public.fiscal_itens.cest_nao_se_aplica end,
      origem_fiscal = case when 'origem' = any (v_campos) then excluded.origem_fiscal else public.fiscal_itens.origem_fiscal end,
      atualizado_em = excluded.atualizado_em, atualizado_por_id = excluded.atualizado_por_id;
  end if;

  insert into public.fiscal_custo_aplicacoes (item_id, item_codigo, item_nome, empresa, chave, n, numero, emissao_dia, fornecedor, campos, antes, depois, diferenca_pct, motivo, aplicado_em, aplicado_por_id)
  values (v_item, it.codigo, it.nome, r.empresa, v_chave, v_n, r.numero, r.emissao_dia, r.emitente_nome, v_campos, v_antes_reg, v_depois,
          case when 'custo' = any (v_campos) then round(v_dif, 2) end, nullif(v_motivo, ''), v_agora, v_ator)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'antes', v_antes_reg, 'depois', v_depois, 'diferenca_pct', case when 'custo' = any (v_campos) then round(v_dif, 2) end, 'empresa', r.empresa);
end;
$$;
revoke all on function public.fiscal_custo_aplicar(jsonb) from public, anon;
grant execute on function public.fiscal_custo_aplicar(jsonb) to authenticated;

-- ── O histórico de um item (o que a janela mostra em "Já aplicado ao cadastro") ──
-- security invoker: quem manda é a política da tabela (Fiscal, Financeiro ou Compras E "Ver valores"); o nome da pessoa vem do ID (pessoa é o ID, nunca o texto).
create or replace function public.fiscal_custo_aplicacoes_do_item(p_item_id uuid, p_limite integer default 20)
returns jsonb
language sql
stable
security invoker
set search_path to 'public', 'pg_temp'
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', x.id, 'aplicado_em', x.aplicado_em, 'aplicado_por', (select u.nome from public.auth_usuarios u where u.id = x.aplicado_por_id),
           'empresa', x.empresa, 'numero', x.numero, 'emissao_dia', x.emissao_dia, 'fornecedor', x.fornecedor, 'campos', x.campos,
           'antes', x.antes, 'depois', x.depois, 'diferenca_pct', x.diferenca_pct, 'motivo', x.motivo) order by x.aplicado_em desc), '[]'::jsonb)
    from (select * from public.fiscal_custo_aplicacoes a where a.item_id = p_item_id order by a.aplicado_em desc limit greatest(1, least(coalesce(p_limite, 20), 100))) x;
$$;
revoke all on function public.fiscal_custo_aplicacoes_do_item(uuid, integer) from public, anon;
grant execute on function public.fiscal_custo_aplicacoes_do_item(uuid, integer) to authenticated;
