-- Licitações L3a (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): os ITENS da ata ou do contrato, os EMPENHOS (notas de empenho, NE) e o SALDO de cada item.
--
-- Decisões do usuário (30/11/2026): (1) a L3 sai em duas partes, e esta é a primeira (itens, empenhos e saldo; entregas, alerta de prazo e endereço das abas vêm na L3b);
-- (2) empenho que passa do saldo da ata é RECUSADO pelo banco, que diz quanto falta; (3) a adesão ("carona") NÃO gasta o saldo da ata: tem conta própria contra os limites do instrumento
-- (`limite_adesao_pct` por órgão e `limite_adesoes_total_x` no total), e esses limites só AVISAM, nunca bloqueiam (decisão da gerente).
--
-- O que muda no banco:
--  1) `licitacao_instrumento_itens`: o que a ata registrou (ou o contrato contratou), item a item, com a quantidade registrada. Nada se apaga: o item sai da lista por situação ("retirado").
--     O dinheiro (valor unitário) mora na tabela-irmã `licitacao_instrumento_itens_valores` (política `etapa17_valores`: aba Licitações E "Ver valores").
--  2) `licitacao_empenhos` + `licitacao_empenho_itens`: cada nota de empenho e as quantidades que ela pede de cada item. A linha do empenho guarda uma CÓPIA do valor unitário da hora em que
--     nasceu (`licitacao_empenho_itens_valores`), porque o reajuste da ata muda o preço do item e não pode mudar o empenho já emitido. Empenho cancelado devolve o saldo e nunca se apaga.
--  3) QUEM GRAVA SÃO AS FUNÇÕES `licitacao_itens_gravar`, `licitacao_empenho_gravar` e `licitacao_empenho_cancelar` (tudo ou nada; travam o instrumento, então dois empenhos ao mesmo tempo
--     não estouram o saldo; identidade pela `uid_efetivo()`; deixam histórico). As tabelas só têm política de leitura: tela nova grava por elas, nunca por `insert` ou `update` direto.
--     O saldo que a tela mostra é conta de leitura; o que vale é a conferência do banco na hora de gravar.
--  4) `licitacao_instrumentos_saldos()`: um resumo por instrumento (quantidades, sem dinheiro) para a lista da aba Contratos e Atas.
--  5) Nada do Calendário muda nesta parte (o alerta de prazo de entrega é da L3b).
-- Reverter: licitacoes_instrumentos_l3a_reverter.sql (só antes de haver dados). Teste (tudo desfeito): licitacoes_instrumentos_l3a_teste.sql.
set local lock_timeout = '3s';

-- 1) os itens da ata ou do contrato -----------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.licitacao_instrumento_itens (
  id uuid primary key default gen_random_uuid(),
  instrumento_id uuid not null references public.licitacao_instrumentos(id) on delete restrict,
  ordem integer not null default 0,
  numero text,                                           -- o número do item no edital ("1", "2-A"); texto, porque o edital manda
  descricao text not null check (btrim(descricao) <> ''),
  unidade text not null default 'un' check (btrim(unidade) <> ''),
  quantidade_registrada numeric(14, 3) not null check (quantidade_registrada > 0),
  situacao text not null default 'ativo' check (situacao in ('ativo', 'retirado')),   -- nada se apaga: "retirado" some da lista e das contas
  observacao text,
  criado_por text,
  criado_por_nome text,
  criado_em timestamptz not null default now(),
  atualizado_por_nome text,
  atualizado_em timestamptz not null default now()
);
create index if not exists licitacao_instrumento_itens_instr_idx on public.licitacao_instrumento_itens (instrumento_id, ordem);

create table if not exists public.licitacao_instrumento_itens_valores (
  item_id uuid primary key references public.licitacao_instrumento_itens(id) on delete restrict,
  valor_unitario numeric(16, 4) check (valor_unitario is null or valor_unitario >= 0),
  atualizado_em timestamptz not null default now()
);

-- 2) os empenhos -------------------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.licitacao_empenhos (
  id uuid primary key default gen_random_uuid(),
  instrumento_id uuid not null references public.licitacao_instrumentos(id) on delete restrict,
  numero_ne text not null check (btrim(numero_ne) <> ''),
  forma text check (forma is null or forma in ('gerenciador', 'participante', 'adesao')),   -- só a ata tem forma; no contrato fica vazia
  orgao text,                                            -- o órgão que emitiu a NE (obrigatório para participante e adesão: a conta da adesão é por órgão)
  data_emissao date,
  recebida_em date,                                      -- o dia em que recebemos a NE: de onde o prazo de entrega começa a contar
  prazo_dias integer check (prazo_dias is null or prazo_dias >= 0),
  prazo_unidade text check (prazo_unidade is null or prazo_unidade in ('corridos', 'uteis')),   -- ajuda do cálculo: quem manda é a data limite digitada
  data_limite date,                                      -- a data limite de entrega, DIGITADA (decisão da gerente); o Calendário (L3b) lê esta
  local_entrega text,
  observacao text,
  situacao text not null default 'ativo' check (situacao in ('ativo', 'cancelado')),
  motivo_cancelamento text,
  cancelado_em timestamptz,
  cancelado_por_nome text,
  historico jsonb not null default '[]'::jsonb,
  criado_por text,
  criado_por_nome text,
  criado_em timestamptz not null default now(),
  atualizado_por_nome text,
  atualizado_em timestamptz not null default now()
);
-- o número da NE é único dentro da ata entre os empenhos VIVOS: quem cancelou um empenho pode lançar de novo o mesmo número
create unique index if not exists licitacao_empenhos_ne_un on public.licitacao_empenhos (instrumento_id, lower(btrim(numero_ne))) where situacao <> 'cancelado';
create index if not exists licitacao_empenhos_instr_idx on public.licitacao_empenhos (instrumento_id);

create table if not exists public.licitacao_empenho_itens (
  id uuid primary key default gen_random_uuid(),
  empenho_id uuid not null references public.licitacao_empenhos(id) on delete restrict,
  item_id uuid not null references public.licitacao_instrumento_itens(id) on delete restrict,
  quantidade numeric(14, 3) not null check (quantidade > 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (empenho_id, item_id)
);
create index if not exists licitacao_empenho_itens_item_idx on public.licitacao_empenho_itens (item_id);

create table if not exists public.licitacao_empenho_itens_valores (
  empenho_item_id uuid primary key references public.licitacao_empenho_itens(id) on delete restrict,
  valor_unitario numeric(16, 4) check (valor_unitario is null or valor_unitario >= 0),   -- a cópia do preço do item na hora em que a linha nasceu
  atualizado_em timestamptz not null default now()
);

alter table public.licitacao_instrumento_itens enable row level security;
alter table public.licitacao_instrumento_itens_valores enable row level security;
alter table public.licitacao_empenhos enable row level security;
alter table public.licitacao_empenho_itens enable row level security;
alter table public.licitacao_empenho_itens_valores enable row level security;
drop policy if exists etapa17_le on public.licitacao_instrumento_itens;
create policy etapa17_le on public.licitacao_instrumento_itens for select to authenticated using ((select public.tem_alguma_aba(array['licitacoes'])));
drop policy if exists etapa17_le on public.licitacao_empenhos;
create policy etapa17_le on public.licitacao_empenhos for select to authenticated using ((select public.tem_alguma_aba(array['licitacoes'])));
drop policy if exists etapa17_le on public.licitacao_empenho_itens;
create policy etapa17_le on public.licitacao_empenho_itens for select to authenticated using ((select public.tem_alguma_aba(array['licitacoes'])));
drop policy if exists etapa17_valores on public.licitacao_instrumento_itens_valores;
create policy etapa17_valores on public.licitacao_instrumento_itens_valores for select to authenticated
  using (((select public.tem_alguma_aba(array['licitacoes'])) and (select public.pode_ver_valores())));
drop policy if exists etapa17_valores on public.licitacao_empenho_itens_valores;
create policy etapa17_valores on public.licitacao_empenho_itens_valores for select to authenticated
  using (((select public.tem_alguma_aba(array['licitacoes'])) and (select public.pode_ver_valores())));
-- o Supabase dá escrita por padrão: aqui só as funções gravam
revoke all on public.licitacao_instrumento_itens, public.licitacao_instrumento_itens_valores, public.licitacao_empenhos, public.licitacao_empenho_itens,
  public.licitacao_empenho_itens_valores from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.licitacao_instrumento_itens, public.licitacao_instrumento_itens_valores, public.licitacao_empenhos,
  public.licitacao_empenho_itens, public.licitacao_empenho_itens_valores from authenticated;

-- as colunas de pessoa (criado_por, criado_por_nome, atualizado_por_nome, cancelado_por_nome) ganham o ID ao lado e o gatilho que acompanha o renome (PLANO_USUARIOS_POR_ID)
select public.pessoa_aplicar_lote(array['licitacao_instrumento_itens', 'licitacao_empenhos']);

-- 3) ajudantes internos (só as funções de baixo os chamam; ninguém de fora executa) ----------------------------------------------------------------------------------------------------
-- 8.000 vira "8" e 2.500 vira "2,5": as frases de erro falam como a pessoa fala
create or replace function public.licitacao_qtd_texto(p numeric)
returns text language sql immutable set search_path to 'public', 'pg_temp' as $f$
  select replace(regexp_replace(regexp_replace(coalesce(p, 0)::text, '(\.[0-9]*?)0+$', '\1'), '\.$', ''), '.', ',')
$f$;

-- quem está gravando: devolve nulo se a pessoa não tem a aba Licitações (a função que grava recusa)
create or replace function public.licitacao_contrato_ator()
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare u record;
begin
  select u2.id, u2.nome, u2.email into u from public.auth_usuarios u2 where u2.auth_id = public.uid_efetivo() and coalesce(u2.ativo, false) limit 1;
  if u.id is null or not (select public.tem_alguma_aba(array['licitacoes'])) then return null; end if;
  return jsonb_build_object('id', u.id, 'nome', u.nome, 'email', u.email, 've_valores', (select public.pode_ver_valores()),
    'autor', case when auth.uid() is distinct from public.uid_efetivo()
                  then coalesce((select r.nome from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), 'Admin') || ' (vendo como ' || u.nome || ')'
                  else u.nome end);
end
$f$;

-- o histórico do instrumento recebe os fatos dos itens e dos empenhos. NÃO mexe no `atualizado_em` do instrumento: esse carimbo é a trava de quem edita os DADOS da ata,
-- e um empenho novo não pode fazer a tela de edição achar que "outra pessoa mexeu".
create or replace function public.licitacao_instrumento_anotar(p_instrumento_id uuid, p_entrada jsonb)
returns void language sql security definer set search_path to 'public', 'pg_temp' as $f$
  update public.licitacao_instrumentos set historico = coalesce(historico, '[]'::jsonb) || jsonb_build_array(p_entrada) where id = p_instrumento_id;
$f$;
revoke all on function public.licitacao_qtd_texto(numeric), public.licitacao_contrato_ator(), public.licitacao_instrumento_anotar(uuid, jsonb) from public, anon, authenticated;

-- 4) os itens ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
-- p_itens: lista de {id?, numero, descricao, unidade, quantidade_registrada, valor_unitario?, observacao, ordem, situacao, atualizado_em?}. Sem `id` o item nasce; com `id` o item é alterado
-- (e, se vier `atualizado_em`, só se ninguém mexeu nele depois). Tudo ou nada: qualquer item recusado desfaz o envio inteiro.
create or replace function public.licitacao_itens_gravar(p_instrumento_id uuid, p_itens jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  v_ins public.licitacao_instrumentos%rowtype;
  v_el jsonb; v_id uuid;
  v_antes public.licitacao_instrumento_itens%rowtype; v_novo public.licitacao_instrumento_itens%rowtype;
  v_agora timestamptz := now(); v_autor text; v_ve boolean;
  v_novos int := 0; v_alterados int := 0; v_retirados int := 0; v_reativados int := 0;
  v_textos text[] := '{}'; v_partes text[]; v_rot text; v_n int; v_empenhada numeric; v_nes text; v_texto text;
  v_val_antes numeric; v_val_novo numeric; v_val_mudou boolean;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LI100', 'erro', 'Você não tem acesso às Licitações para gravar os itens da ata ou do contrato.'); end if;
  v_autor := a->>'autor'; v_ve := coalesce((a->>'ve_valores')::boolean, false);
  begin
    -- o instrumento é o que se trava: quem mexe no saldo da mesma ata espera a vez
    select * into v_ins from public.licitacao_instrumentos where id = p_instrumento_id for update;
    if v_ins.id is null then raise exception '%', 'LI101|Não achei esta ata ou contrato (talvez a lista esteja antiga).'; end if;
    if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then raise exception '%', 'LI102|Não há nenhum item para gravar.'; end if;
    if jsonb_array_length(p_itens) > 500 then raise exception '%', 'LI103|Itens demais de uma vez: grave no máximo 500 por vez.'; end if;
    select count(*) into v_n from (select e.value->>'id' from jsonb_array_elements(p_itens) e where nullif(btrim(e.value->>'id'), '') is not null group by 1 having count(*) > 1) q;
    if v_n > 0 then raise exception '%', 'LI123|O mesmo item veio duas vezes no envio.'; end if;

    for v_el in select e.value from jsonb_array_elements(p_itens) e loop
      v_id := nullif(btrim(v_el->>'id'), '')::uuid;
      v_partes := '{}';
      if v_id is null then
        v_antes := null; v_novo := null;
        v_novo.id := gen_random_uuid(); v_novo.instrumento_id := v_ins.id; v_novo.unidade := 'un'; v_novo.situacao := 'ativo';
      else
        select * into v_antes from public.licitacao_instrumento_itens i where i.id = v_id and i.instrumento_id = v_ins.id for update;
        if v_antes.id is null then raise exception '%', 'LI104|Não achei um dos itens nesta ata ou contrato (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
        if nullif(btrim(v_el->>'atualizado_em'), '') is not null and v_antes.atualizado_em <> (v_el->>'atualizado_em')::timestamptz then
          raise exception '%', 'LI105|Outra pessoa mexeu no item "' || left(v_antes.descricao, 60) || '" depois que você abriu. Releia e faça de novo.';
        end if;
        v_novo := v_antes;
      end if;
      if v_el ? 'numero' then v_novo.numero := nullif(btrim(v_el->>'numero'), ''); end if;
      if v_el ? 'descricao' then v_novo.descricao := btrim(coalesce(v_el->>'descricao', '')); end if;
      if v_el ? 'unidade' then v_novo.unidade := coalesce(nullif(btrim(v_el->>'unidade'), ''), 'un'); end if;
      if v_el ? 'quantidade_registrada' then v_novo.quantidade_registrada := nullif(btrim(v_el->>'quantidade_registrada'), '')::numeric; end if;
      if v_el ? 'observacao' then v_novo.observacao := nullif(btrim(v_el->>'observacao'), ''); end if;
      if v_el ? 'situacao' then v_novo.situacao := nullif(btrim(v_el->>'situacao'), ''); end if;
      if v_el ? 'ordem' then v_novo.ordem := nullif(btrim(v_el->>'ordem'), '')::integer; end if;
      if v_novo.ordem is null then
        v_novo.ordem := coalesce((select max(i.ordem) from public.licitacao_instrumento_itens i where i.instrumento_id = v_ins.id), 0) + 1;
      end if;
      v_rot := coalesce(nullif(v_novo.numero, ''), v_novo.ordem::text);

      -- as regras que a tela também confere (o banco não confia na tela)
      if v_novo.descricao is null or v_novo.descricao = '' then raise exception '%', 'LI110|Todo item precisa de descrição.'; end if;
      if v_novo.quantidade_registrada is null or v_novo.quantidade_registrada <= 0 then
        raise exception '%', 'LI111|A quantidade registrada do item "' || left(v_novo.descricao, 60) || '" tem de ser maior que zero.';
      end if;
      if v_novo.situacao is null or v_novo.situacao not in ('ativo', 'retirado') then raise exception '%', 'LI112|A situação do item tem de ser ativo ou retirado.'; end if;

      -- o dinheiro só se grava (e só se lê) com "Ver valores"; quem não vê não altera nem sabe que existe
      v_val_mudou := false; v_val_novo := null; v_val_antes := null;
      if v_ve and v_el ? 'valor_unitario' then
        v_val_novo := nullif(btrim(v_el->>'valor_unitario'), '')::numeric;
        if v_val_novo is not null and v_val_novo < 0 then raise exception '%', 'LI120|O valor unitário do item "' || left(v_novo.descricao, 60) || '" não pode ser negativo.'; end if;
        select v.valor_unitario into v_val_antes from public.licitacao_instrumento_itens_valores v where v.item_id = v_novo.id;
        v_val_mudou := v_val_novo is distinct from v_val_antes;
      end if;

      if v_id is not null then
        if v_novo.numero is distinct from v_antes.numero then v_partes := array_append(v_partes, 'número'); end if;
        if v_novo.descricao is distinct from v_antes.descricao then v_partes := array_append(v_partes, 'descrição'); end if;
        if v_novo.unidade is distinct from v_antes.unidade then v_partes := array_append(v_partes, 'unidade'); end if;
        if v_novo.quantidade_registrada is distinct from v_antes.quantidade_registrada then
          v_partes := array_append(v_partes, 'quantidade registrada ' || public.licitacao_qtd_texto(v_antes.quantidade_registrada) || ' → ' || public.licitacao_qtd_texto(v_novo.quantidade_registrada));
        end if;
        if v_novo.observacao is distinct from v_antes.observacao then v_partes := array_append(v_partes, 'observação'); end if;
        if v_novo.ordem is distinct from v_antes.ordem then v_partes := array_append(v_partes, 'ordem'); end if;
        if v_novo.situacao is distinct from v_antes.situacao then v_partes := array_append(v_partes, case when v_novo.situacao = 'retirado' then 'retirado da lista' else 'de volta à lista' end); end if;
        if v_val_mudou then v_partes := array_append(v_partes, 'valor unitário'); end if;
        if array_length(v_partes, 1) is null then continue; end if;   -- nada mudou neste item

        -- a quantidade registrada não pode ficar abaixo do que já foi empenhado (a adesão tem conta própria e não entra aqui)
        if v_novo.quantidade_registrada < v_antes.quantidade_registrada then
          select coalesce(sum(ei.quantidade), 0) into v_empenhada from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
           where ei.item_id = v_novo.id and e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao';
          if v_novo.quantidade_registrada < v_empenhada then
            raise exception '%', 'LI107|O item "' || left(v_novo.descricao, 60) || '" já tem ' || public.licitacao_qtd_texto(v_empenhada) || ' ' || v_novo.unidade
              || ' empenhadas, então a quantidade registrada não pode ficar abaixo disso.';
          end if;
        end if;
        -- retirar da lista só o item que nenhum empenho vivo usa
        if v_antes.situacao = 'ativo' and v_novo.situacao = 'retirado' then
          select string_agg(distinct e.numero_ne, ', ') into v_nes from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
           where ei.item_id = v_novo.id and e.situacao = 'ativo';
          if v_nes is not null then
            raise exception '%', 'LI106|O item "' || left(v_novo.descricao, 60) || '" está num empenho ativo (' || v_nes || '). Cancele o empenho antes de retirar o item.';
          end if;
        end if;
      end if;

      if v_id is null then
        insert into public.licitacao_instrumento_itens (id, instrumento_id, ordem, numero, descricao, unidade, quantidade_registrada, situacao, observacao,
                                                        criado_por, criado_por_nome, criado_em, atualizado_por_nome, atualizado_em)
          values (v_novo.id, v_ins.id, v_novo.ordem, v_novo.numero, v_novo.descricao, v_novo.unidade, v_novo.quantidade_registrada, v_novo.situacao, v_novo.observacao,
                  a->>'email', v_autor, v_agora, v_autor, v_agora);
        v_novos := v_novos + 1;
        v_texto := 'item ' || v_rot || ' adicionado (' || public.licitacao_qtd_texto(v_novo.quantidade_registrada) || ' ' || v_novo.unidade || ')';
      else
        update public.licitacao_instrumento_itens t set ordem = v_novo.ordem, numero = v_novo.numero, descricao = v_novo.descricao, unidade = v_novo.unidade,
               quantidade_registrada = v_novo.quantidade_registrada, situacao = v_novo.situacao, observacao = v_novo.observacao, atualizado_em = v_agora, atualizado_por_nome = v_autor
         where t.id = v_novo.id;
        if v_novo.situacao is distinct from v_antes.situacao then
          if v_novo.situacao = 'retirado' then v_retirados := v_retirados + 1; else v_reativados := v_reativados + 1; end if;
        else
          v_alterados := v_alterados + 1;
        end if;
        v_texto := 'item ' || v_rot || ': ' || array_to_string(v_partes, ', ');
      end if;
      if v_ve and v_el ? 'valor_unitario' and (v_val_mudou or (v_id is null and v_val_novo is not null)) then
        insert into public.licitacao_instrumento_itens_valores (item_id, valor_unitario, atualizado_em) values (v_novo.id, v_val_novo, v_agora)
          on conflict (item_id) do update set valor_unitario = excluded.valor_unitario, atualizado_em = excluded.atualizado_em;
      end if;
      v_textos := array_append(v_textos, v_texto);
    end loop;

    if array_length(v_textos, 1) is null then return jsonb_build_object('ok', true, 'sem_mudanca', true); end if;
    -- o histórico do instrumento diz o que mudou SEM números de dinheiro (quem lê o histórico pode não ver valores)
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'itens',
      'texto', 'alterou os itens: ' || array_to_string(v_textos[1:6], '; ') || case when array_length(v_textos, 1) > 6 then '; e mais ' || (array_length(v_textos, 1) - 6) else '' end));
    return jsonb_build_object('ok', true, 'novos', v_novos, 'alterados', v_alterados, 'retirados', v_retirados, 'reativados', v_reativados);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LI101', 'LI104', 'LI105'));
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LI121', 'erro', 'Algum campo veio num formato que não entendi (número, data ou código). Confira e tente de novo.');
    when check_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LI122', 'erro', 'Algum valor está fora do que o cadastro aceita (quantidade, unidade ou situação). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_itens_gravar(uuid, jsonb) from public, anon;
grant execute on function public.licitacao_itens_gravar(uuid, jsonb) to authenticated;

-- 5) os empenhos ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
-- p_dados: {instrumento_id (só ao criar), numero_ne, forma, orgao, data_emissao, recebida_em, prazo_dias, prazo_unidade, data_limite, local_entrega, observacao, itens: [{item_id, quantidade}]}.
-- Ao ALTERAR, `itens` (se vier) é a lista inteira: as linhas que já existiam têm de continuar (para tirar um item, cancele o empenho e lance de novo); a quantidade pode subir (dentro do
-- saldo) ou descer, e item novo pode entrar. Devolve `avisos` (adesão acima do limite, ata parada, data fora da vigência): avisam e não impedem.
create or replace function public.licitacao_empenho_gravar(p_id uuid, p_dados jsonb, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  v_inserindo boolean := (p_id is null);
  v_instr uuid; v_ins public.licitacao_instrumentos%rowtype;
  v_antes public.licitacao_empenhos%rowtype; v_novo public.licitacao_empenhos%rowtype;
  v_agora timestamptz := now(); v_autor text; v_mudou text[] := '{}'; v_linhas text[] := '{}';
  v_el jsonb; v_item public.licitacao_instrumento_itens%rowtype; v_ja public.licitacao_empenho_itens%rowtype;
  v_item_id uuid; v_qtd numeric; v_n int; v_linha_id uuid; v_estouro text; v_orgao_norm text;
  v_avisos jsonb := '[]'::jsonb; v_l record; v_entrada jsonb; v_rot text; v_nitens int;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LE000', 'erro', 'Você não tem acesso às Licitações para gravar um empenho.'); end if;
  v_autor := a->>'autor';
  begin
    if v_inserindo then
      v_instr := nullif(btrim(d->>'instrumento_id'), '')::uuid;
    else
      select e.instrumento_id into v_instr from public.licitacao_empenhos e where e.id = p_id;
      if v_instr is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    end if;
    -- o instrumento é o que se trava: dois empenhos da mesma ata ao mesmo tempo esperam a vez e cada um confere o saldo de verdade
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    if v_ins.id is null then raise exception '%', 'LE001|Não achei a ata ou o contrato deste empenho (talvez a lista esteja antiga).'; end if;

    if v_inserindo then
      v_novo := null;
      v_novo.id := gen_random_uuid(); v_novo.instrumento_id := v_ins.id; v_novo.situacao := 'ativo';
    else
      select * into v_antes from public.licitacao_empenhos where id = p_id for update;
      if v_antes.id is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
      if v_antes.situacao = 'cancelado' then raise exception '%', 'LE004|Este empenho está cancelado e não se altera. Se precisar dele, lance um empenho novo.'; end if;
      if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
        raise exception '%', 'LE003|Outra pessoa mexeu neste empenho depois que você abriu. Releia e faça de novo.';
      end if;
      v_novo := v_antes;
    end if;

    if d ? 'numero_ne' then v_novo.numero_ne := btrim(coalesce(d->>'numero_ne', '')); end if;
    if d ? 'forma' then v_novo.forma := nullif(btrim(d->>'forma'), ''); end if;
    if d ? 'orgao' then v_novo.orgao := nullif(btrim(d->>'orgao'), ''); end if;
    if d ? 'data_emissao' then v_novo.data_emissao := nullif(btrim(d->>'data_emissao'), '')::date; end if;
    if d ? 'recebida_em' then v_novo.recebida_em := nullif(btrim(d->>'recebida_em'), '')::date; end if;
    if d ? 'prazo_dias' then v_novo.prazo_dias := nullif(btrim(d->>'prazo_dias'), '')::integer; end if;
    if d ? 'prazo_unidade' then v_novo.prazo_unidade := nullif(btrim(d->>'prazo_unidade'), ''); end if;
    if d ? 'data_limite' then v_novo.data_limite := nullif(btrim(d->>'data_limite'), '')::date; end if;
    if d ? 'local_entrega' then v_novo.local_entrega := nullif(btrim(d->>'local_entrega'), ''); end if;
    if d ? 'observacao' then v_novo.observacao := nullif(btrim(d->>'observacao'), ''); end if;
    if v_novo.prazo_dias is not null and v_novo.prazo_unidade is null then v_novo.prazo_unidade := 'corridos'; end if;

    -- as regras que a tela também confere (o banco não confia na tela)
    if v_novo.numero_ne is null or v_novo.numero_ne = '' then raise exception '%', 'LE010|O número do empenho (NE) é obrigatório.'; end if;
    if v_ins.tipo = 'ata_srp' then
      if v_novo.forma is null then raise exception '%', 'LE011|Diga a forma do empenho: do órgão gerenciador, de órgão participante ou de adesão (carona).'; end if;
      if v_novo.forma in ('participante', 'adesao') and coalesce(v_novo.orgao, '') = '' then
        raise exception '%', 'LE012|Diga o órgão ' || case when v_novo.forma = 'adesao' then 'que aderiu à ata' else 'participante' end || ': a conta da adesão e do participante é por órgão.';
      end if;
    else
      v_novo.forma := null;   -- contrato não tem forma: todo empenho gasta o saldo do contrato
    end if;
    if v_novo.data_limite is not null and v_novo.recebida_em is not null and v_novo.data_limite < v_novo.recebida_em then
      raise exception '%', 'LE018|A data limite de entrega é antes do dia em que recebemos o empenho.';
    end if;

    if not v_inserindo then
      if v_novo.numero_ne is distinct from v_antes.numero_ne then v_mudou := array_append(v_mudou, 'número do empenho'); end if;
      if v_novo.forma is distinct from v_antes.forma then v_mudou := array_append(v_mudou, 'forma'); end if;
      if v_novo.orgao is distinct from v_antes.orgao then v_mudou := array_append(v_mudou, 'órgão'); end if;
      if v_novo.data_emissao is distinct from v_antes.data_emissao then v_mudou := array_append(v_mudou, 'data de emissão'); end if;
      if v_novo.recebida_em is distinct from v_antes.recebida_em then v_mudou := array_append(v_mudou, 'dia em que recebemos o empenho'); end if;
      if v_novo.prazo_dias is distinct from v_antes.prazo_dias or v_novo.prazo_unidade is distinct from v_antes.prazo_unidade then v_mudou := array_append(v_mudou, 'prazo de entrega'); end if;
      if v_novo.data_limite is distinct from v_antes.data_limite then v_mudou := array_append(v_mudou, 'data limite de entrega'); end if;
      if v_novo.local_entrega is distinct from v_antes.local_entrega then v_mudou := array_append(v_mudou, 'local de entrega'); end if;
      if v_novo.observacao is distinct from v_antes.observacao then v_mudou := array_append(v_mudou, 'observação'); end if;
    end if;

    -- as linhas: o que o empenho pede de cada item
    if d ? 'itens' then
      if jsonb_typeof(d->'itens') <> 'array' or jsonb_array_length(d->'itens') = 0 then raise exception '%', 'LE013|Escolha ao menos um item para o empenho.'; end if;
      if jsonb_array_length(d->'itens') > 300 then raise exception '%', 'LE019|Itens demais num empenho só: no máximo 300.'; end if;
      select count(*) into v_n from (select e.value->>'item_id' from jsonb_array_elements(d->'itens') e group by 1 having count(*) > 1) q;
      if v_n > 0 then raise exception '%', 'LE016|O mesmo item veio duas vezes no empenho.'; end if;
      if not v_inserindo then
        -- nada se apaga: quem quer tirar um item cancela o empenho e lança de novo
        select count(*) into v_n from public.licitacao_empenho_itens ei where ei.empenho_id = v_novo.id
           and not exists (select 1 from jsonb_array_elements(d->'itens') e where nullif(btrim(e.value->>'item_id'), '')::uuid = ei.item_id);
        if v_n > 0 then raise exception '%', 'LE017|Para tirar um item do empenho, cancele o empenho e lance de novo (nada se apaga).'; end if;
      end if;
    elsif v_inserindo then
      raise exception '%', 'LE013|Escolha ao menos um item para o empenho.';
    end if;

    if v_inserindo then
      insert into public.licitacao_empenhos (id, instrumento_id, numero_ne, forma, orgao, data_emissao, recebida_em, prazo_dias, prazo_unidade, data_limite, local_entrega, observacao,
                                             situacao, historico, criado_por, criado_por_nome, criado_em, atualizado_por_nome, atualizado_em)
        values (v_novo.id, v_ins.id, v_novo.numero_ne, v_novo.forma, v_novo.orgao, v_novo.data_emissao, v_novo.recebida_em, v_novo.prazo_dias, v_novo.prazo_unidade, v_novo.data_limite,
                v_novo.local_entrega, v_novo.observacao, 'ativo', '[]'::jsonb, a->>'email', v_autor, v_agora, v_autor, v_agora);
    end if;

    if d ? 'itens' then
      for v_el in select e.value from jsonb_array_elements(d->'itens') e loop
        v_item_id := nullif(btrim(v_el->>'item_id'), '')::uuid;
        v_qtd := nullif(btrim(v_el->>'quantidade'), '')::numeric;
        if v_item_id is null then raise exception '%', 'LE014|Falta dizer qual é o item de uma das linhas do empenho.'; end if;
        select * into v_item from public.licitacao_instrumento_itens i where i.id = v_item_id and i.instrumento_id = v_ins.id;
        if v_item.id is null then raise exception '%', 'LE014|Um dos itens não é desta ata ou deste contrato (talvez a lista esteja antiga).'; end if;
        v_rot := coalesce(nullif(v_item.numero, ''), v_item.ordem::text);
        if v_qtd is null or v_qtd <= 0 then raise exception '%', 'LE015|A quantidade do item ' || v_rot || ' (' || left(v_item.descricao, 50) || ') tem de ser maior que zero.'; end if;
        select * into v_ja from public.licitacao_empenho_itens ei where ei.empenho_id = v_novo.id and ei.item_id = v_item_id;
        if v_ja.id is null then
          if v_item.situacao <> 'ativo' then raise exception '%', 'LE014|O item ' || v_rot || ' (' || left(v_item.descricao, 50) || ') foi retirado da lista e não aceita empenho.'; end if;
          v_linha_id := gen_random_uuid();
          insert into public.licitacao_empenho_itens (id, empenho_id, item_id, quantidade, criado_em, atualizado_em) values (v_linha_id, v_novo.id, v_item_id, v_qtd, v_agora, v_agora);
          -- a cópia do preço do item NESTA hora (o reajuste da ata não muda o empenho já emitido); feita pelo servidor, então vale até para quem não vê valores
          insert into public.licitacao_empenho_itens_valores (empenho_item_id, valor_unitario, atualizado_em)
            select v_linha_id, iv.valor_unitario, v_agora from public.licitacao_instrumento_itens_valores iv where iv.item_id = v_item_id and iv.valor_unitario is not null;
          v_linhas := array_append(v_linhas, 'item ' || v_rot || ': ' || public.licitacao_qtd_texto(v_qtd) || ' ' || v_item.unidade);
        elsif v_ja.quantidade <> v_qtd then
          update public.licitacao_empenho_itens set quantidade = v_qtd, atualizado_em = v_agora where id = v_ja.id;
          v_linhas := array_append(v_linhas, 'item ' || v_rot || ': ' || public.licitacao_qtd_texto(v_ja.quantidade) || ' → ' || public.licitacao_qtd_texto(v_qtd) || ' ' || v_item.unidade);
        end if;
      end loop;
    end if;

    -- o saldo: tudo, menos a adesão, gasta o saldo da ata (ou do contrato). Passou, o banco recusa e diz quanto falta (a tela mostrava um saldo que pode ter ficado velho).
    if coalesce(v_novo.forma, '') <> 'adesao' then
      select string_agg('Item ' || coalesce(nullif(z.numero, ''), z.ordem::text) || ' (' || left(z.descricao, 50) || '): você pede ' || public.licitacao_qtd_texto(z.pede) || ' ' || z.unidade
                        || ' e o saldo é ' || public.licitacao_qtd_texto(z.saldo) || ' ' || z.unidade || '.', ' ' order by z.ordem)
        into v_estouro
        from (select i.numero, i.ordem, i.descricao, i.unidade, ei.quantidade as pede,
                     greatest(i.quantidade_registrada - coalesce((select sum(x.quantidade) from public.licitacao_empenho_itens x join public.licitacao_empenhos e2 on e2.id = x.empenho_id
                                where x.item_id = ei.item_id and x.empenho_id <> ei.empenho_id and e2.situacao = 'ativo' and coalesce(e2.forma, '') <> 'adesao'), 0), 0) as saldo
                from public.licitacao_empenho_itens ei join public.licitacao_instrumento_itens i on i.id = ei.item_id
               where ei.empenho_id = v_novo.id) z
       where z.pede > z.saldo;
      if v_estouro is not null then raise exception '%', 'LE030|Passou do saldo ' || case when v_ins.tipo = 'ata_srp' then 'da ata' else 'do contrato' end || '. ' || v_estouro; end if;
    end if;

    if not v_inserindo and array_length(v_mudou, 1) is null and array_length(v_linhas, 1) is null then
      return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_antes.atualizado_em, 'sem_mudanca', true, 'avisos', '[]'::jsonb);
    end if;

    select count(*) into v_nitens from public.licitacao_empenho_itens ei where ei.empenho_id = v_novo.id;
    v_entrada := jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', case when v_inserindo then 'criado' else 'editado' end)
      || case when v_inserindo then '{}'::jsonb else jsonb_build_object('campos', to_jsonb(v_mudou)) end
      || case when array_length(v_linhas, 1) is null then '{}'::jsonb else jsonb_build_object('itens', to_jsonb(v_linhas)) end;
    if v_inserindo then
      update public.licitacao_empenhos set historico = jsonb_build_array(v_entrada) where id = v_novo.id;
    else
      update public.licitacao_empenhos t set numero_ne = v_novo.numero_ne, forma = v_novo.forma, orgao = v_novo.orgao, data_emissao = v_novo.data_emissao, recebida_em = v_novo.recebida_em,
             prazo_dias = v_novo.prazo_dias, prazo_unidade = v_novo.prazo_unidade, data_limite = v_novo.data_limite, local_entrega = v_novo.local_entrega, observacao = v_novo.observacao,
             historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(v_entrada), atualizado_em = v_agora, atualizado_por_nome = v_autor
       where t.id = v_novo.id;
    end if;
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor,
      'acao', case when v_inserindo then 'empenho_registrado' else 'empenho_alterado' end,
      'texto', case when v_inserindo then 'registrou o empenho ' || v_novo.numero_ne || ' (' || v_nitens || case when v_nitens = 1 then ' item)' else ' itens)' end
                    else 'alterou o empenho ' || v_novo.numero_ne || ': ' || array_to_string(v_mudou || coalesce(v_linhas, '{}'), '; ') end));

    -- avisos: a ata parada, a emissão fora da vigência e a adesão acima dos limites (só avisam)
    if v_ins.situacao <> 'em_vigor' then
      v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'instrumento_parado', 'texto',
        case when v_ins.tipo = 'ata_srp' then 'A ata está ' || case v_ins.situacao when 'suspenso' then 'suspensa' else 'encerrada' end
             else 'O contrato está ' || case v_ins.situacao when 'suspenso' then 'suspenso' else 'encerrado' end end || '; o empenho foi gravado mesmo assim.'));
    end if;
    if v_novo.data_emissao is not null and ((v_ins.vigencia_inicio is not null and v_novo.data_emissao < v_ins.vigencia_inicio) or v_novo.data_emissao > v_ins.vigencia_fim) then
      v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'fora_da_vigencia', 'texto', 'A data de emissão (' || to_char(v_novo.data_emissao, 'DD/MM/YYYY')
        || ') está fora da vigência (' || coalesce(to_char(v_ins.vigencia_inicio, 'DD/MM/YYYY'), 'sem início') || ' a ' || to_char(v_ins.vigencia_fim, 'DD/MM/YYYY') || ').'));
    end if;
    if v_novo.forma = 'adesao' then
      if not v_ins.aceita_adesao then
        v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'adesao_nao_aceita', 'texto', 'Esta ata está marcada como "não aceita adesão". Confira o cadastro da ata.'));
      end if;
      v_orgao_norm := regexp_replace(btrim(public.normalizar_busca(v_novo.orgao)), '\s+', ' ', 'g');
      for v_l in
        select i.ordem, i.numero, i.descricao, i.unidade, i.quantidade_registrada as reg,
               (select coalesce(sum(x.quantidade), 0) from public.licitacao_empenho_itens x join public.licitacao_empenhos e2 on e2.id = x.empenho_id
                 where x.item_id = i.id and e2.situacao = 'ativo' and e2.forma = 'adesao'
                   and regexp_replace(btrim(public.normalizar_busca(e2.orgao)), '\s+', ' ', 'g') = v_orgao_norm) as do_orgao,
               (select coalesce(sum(x.quantidade), 0) from public.licitacao_empenho_itens x join public.licitacao_empenhos e2 on e2.id = x.empenho_id
                 where x.item_id = i.id and e2.situacao = 'ativo' and e2.forma = 'adesao') as total
          from public.licitacao_empenho_itens ei join public.licitacao_instrumento_itens i on i.id = ei.item_id
         where ei.empenho_id = v_novo.id order by i.ordem
      loop
        if v_ins.limite_adesao_pct is not null and v_l.do_orgao > v_l.reg * v_ins.limite_adesao_pct / 100 then
          v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'adesao_orgao', 'texto', 'Adesão acima do limite por órgão: o item ' || coalesce(nullif(v_l.numero, ''), v_l.ordem::text)
            || ' (' || left(v_l.descricao, 50) || ') soma ' || public.licitacao_qtd_texto(v_l.do_orgao) || ' ' || v_l.unidade || ' para "' || v_novo.orgao || '", e o limite é '
            || public.licitacao_qtd_texto(v_ins.limite_adesao_pct) || '% de ' || public.licitacao_qtd_texto(v_l.reg) || ' = ' || public.licitacao_qtd_texto(v_l.reg * v_ins.limite_adesao_pct / 100) || ' ' || v_l.unidade || '.'));
        end if;
        if v_ins.limite_adesoes_total_x is not null and v_l.total > v_l.reg * v_ins.limite_adesoes_total_x then
          v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'adesao_total', 'texto', 'Adesões acima do limite total: o item ' || coalesce(nullif(v_l.numero, ''), v_l.ordem::text)
            || ' (' || left(v_l.descricao, 50) || ') soma ' || public.licitacao_qtd_texto(v_l.total) || ' ' || v_l.unidade || ', e o limite é ' || public.licitacao_qtd_texto(v_ins.limite_adesoes_total_x)
            || ' vezes ' || public.licitacao_qtd_texto(v_l.reg) || ' = ' || public.licitacao_qtd_texto(v_l.reg * v_ins.limite_adesoes_total_x) || ' ' || v_l.unidade || '.'));
        end if;
      end loop;
    end if;
    return jsonb_build_object('ok', true, 'id', v_novo.id, 'atualizado_em', v_agora, 'avisos', v_avisos);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LE001', 'LE002', 'LE003'));
    when unique_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LE020', 'erro', 'Já existe um empenho ativo com este número nesta ata ou contrato.');
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LE021', 'erro', 'Algum campo veio num formato que não entendi (data, número ou código). Confira e tente de novo.');
    when check_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LE022', 'erro', 'Algum valor está fora do que o cadastro aceita (forma, prazo ou quantidade). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_empenho_gravar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_empenho_gravar(uuid, jsonb, timestamptz) to authenticated;

-- cancelar um empenho: devolve o saldo; nada se apaga (a linha fica, com o motivo, quem e quando)
create or replace function public.licitacao_empenho_cancelar(p_id uuid, p_motivo text, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  v_instr uuid; v_ins public.licitacao_instrumentos%rowtype; v_antes public.licitacao_empenhos%rowtype;
  v_agora timestamptz := now(); v_autor text; v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LE000', 'erro', 'Você não tem acesso às Licitações para cancelar um empenho.'); end if;
  v_autor := a->>'autor';
  begin
    select e.instrumento_id into v_instr from public.licitacao_empenhos e where e.id = p_id;
    if v_instr is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    select * into v_antes from public.licitacao_empenhos where id = p_id for update;
    if v_antes.id is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    if v_antes.situacao = 'cancelado' then raise exception '%', 'LE041|Este empenho já está cancelado.'; end if;
    if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
      raise exception '%', 'LE003|Outra pessoa mexeu neste empenho depois que você abriu. Releia e faça de novo.';
    end if;
    if length(v_motivo) < 5 then raise exception '%', 'LE040|Diga o motivo do cancelamento (5 letras ou mais).'; end if;
    update public.licitacao_empenhos t set situacao = 'cancelado', motivo_cancelamento = v_motivo, cancelado_em = v_agora, cancelado_por_nome = v_autor,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'cancelado', 'motivo', v_motivo)),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'empenho_cancelado',
      'texto', 'cancelou o empenho ' || v_antes.numero_ne || ' (' || v_motivo || '); o saldo voltou para a ata'));
    return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_agora);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LE002', 'LE003'));
  end;
end
$f$;
revoke all on function public.licitacao_empenho_cancelar(uuid, text, timestamptz) from public, anon;
grant execute on function public.licitacao_empenho_cancelar(uuid, text, timestamptz) to authenticated;

-- 6) o resumo por instrumento (só quantidades) para a lista da aba Contratos e Atas ------------------------------------------------------------------------------------------------------
-- Roda com o direito de quem chama (as políticas valem): sem a aba Licitações volta vazio. A adesão aparece à parte porque não gasta o saldo.
create or replace function public.licitacao_instrumentos_saldos()
returns table(instrumento_id uuid, itens integer, esgotados integer, unidades integer, registrada numeric, empenhada numeric, adesao numeric, empenhos integer)
language sql stable set search_path to 'public', 'pg_temp' as $f$
  with ie as (
    select i.instrumento_id, i.id as item_id, lower(btrim(i.unidade)) as unidade, i.quantidade_registrada,
           coalesce(sum(ei.quantidade) filter (where e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao'), 0) as emp,
           coalesce(sum(ei.quantidade) filter (where e.situacao = 'ativo' and e.forma = 'adesao'), 0) as ade
      from public.licitacao_instrumento_itens i
      left join public.licitacao_empenho_itens ei on ei.item_id = i.id
      left join public.licitacao_empenhos e on e.id = ei.empenho_id
     where i.situacao = 'ativo'
     group by i.instrumento_id, i.id, lower(btrim(i.unidade)), i.quantidade_registrada
  ), em as (
    select e.instrumento_id, count(*)::integer as n from public.licitacao_empenhos e where e.situacao = 'ativo' group by e.instrumento_id
  )
  select ie.instrumento_id, count(*)::integer, (count(*) filter (where ie.emp >= ie.quantidade_registrada))::integer, count(distinct ie.unidade)::integer,
         sum(ie.quantidade_registrada), sum(ie.emp), sum(ie.ade), coalesce(max(em.n), 0)::integer
    from ie left join em on em.instrumento_id = ie.instrumento_id
   group by ie.instrumento_id
$f$;
revoke all on function public.licitacao_instrumentos_saldos() from public, anon;
grant execute on function public.licitacao_instrumentos_saldos() to authenticated;
