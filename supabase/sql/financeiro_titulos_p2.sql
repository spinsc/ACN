-- Contas a pagar, P2 (10/12/2026, pedido do Matheus: "Siga para a P2"): programar, aprovar por alçada, travar pela conferência nota × pedido e dar baixa.
-- Decisões dele (janela, 10/12/2026):
--   1. O caminho do título é A pagar → Programado (o Financeiro escolhe o dia e a conta) → Aprovado → Pago. Quem programou não aprova o próprio.
--   2. Quem aprova é por ALÇADA: até R$ 5.000 por título aprova o perfil "Gerente administrativo" (com a aba Financeiro e "Ver valores"); acima, só o Admin; o Admin aprova
--      qualquer valor. O valor e os perfis ficam em `financeiro_alcadas_pagamento`, que só se acrescenta (o histórico é a própria tabela) e que só o Admin muda.
--   3. Todo título passa pela aprovação, em lote.
--   4. Trava só o valor FORA da tolerância (a conferência da E7, 2%). Diferença só de quantidade e nota sem pedido não travam. Libera o Admin ou o gerente da alçada, com motivo;
--      a liberação vale enquanto a conferência mostrar a MESMA diferença (`trava_liberada_assinatura`): nota nova ligada ou valor diferente travam de novo.
--   5. A baixa exige conta bancária (da mesma empresa do título) E comprovante (pasta privada contas-a-pagar/<título>/, só Financeiro com "Ver valores").
-- Padrões meus (a confirmar): só se programa título com o vencimento confirmado e de antes do início não se programa; programar o dia de hoje em diante; mudar a programação
-- de um título aprovado obriga a tirá-lo da programação antes (o que desfaz a aprovação); dividir e cancelar também pedem tirar da programação antes; o valor pago tem de ser o valor
-- + juros + multa − desconto (pagamento em parte não existe: divida antes); estornar a baixa é do Admin e do gerente da alçada, com motivo, e devolve o título a "A pagar";
-- a baixa do título de uma nota ligada a pedido marca o pagamento da compra (`pcp_pedidos_faturamento`) como pago QUANDO todos os títulos de todas as notas de todos os
-- fornecedores do pedido estão pagos (o "realizado" dos centros de custo lê a data dele), com a marca `pago_por_titulos_em`; o estorno desfaz só o que ele marcou.
-- Sem tabela nova de dinheiro: `financeiro_titulos` já é só do Financeiro com "Ver valores" e do Admin. Reverter: financeiro_titulos_p2_reverter.sql. Teste: _teste.sql.

-- ═══ As colunas novas do título ═════════════════════════════════════════════════════════════
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_situacao_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_situacao_check check (situacao in ('aberto', 'cancelado', 'pago'));
alter table public.financeiro_titulos
  add column if not exists programado_para date,
  add column if not exists programado_conta_id uuid references public.contas_bancarias(id) on delete restrict,
  add column if not exists programado_em timestamptz,
  add column if not exists programado_por_id uuid references public.auth_usuarios(id) on delete set null,
  add column if not exists aprovado_em timestamptz,
  add column if not exists aprovado_por_id uuid references public.auth_usuarios(id) on delete set null,
  add column if not exists aprovado_limite numeric(14, 2),          -- a alçada de quem aprovou (nulo = o Admin, sem limite)
  add column if not exists trava_liberada_em timestamptz,
  add column if not exists trava_liberada_por_id uuid references public.auth_usuarios(id) on delete set null,
  add column if not exists trava_liberada_motivo text,
  add column if not exists trava_liberada_assinatura text,          -- a diferença que estava na tela quando liberaram: mudou, trava de novo
  add column if not exists pago_em date,
  add column if not exists pago_conta_id uuid references public.contas_bancarias(id) on delete restrict,
  add column if not exists valor_pago numeric(14, 2),
  add column if not exists juros numeric(14, 2),
  add column if not exists multa numeric(14, 2),
  add column if not exists desconto numeric(14, 2),
  add column if not exists comprovante text check (comprovante is null or comprovante like 'privado:contas-a-pagar/%'),
  add column if not exists comprovante_nome text,
  add column if not exists baixa_em timestamptz,
  add column if not exists baixa_por_id uuid references public.auth_usuarios(id) on delete set null;
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_pago_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_pago_check check ((situacao = 'pago') = (pago_em is not null and comprovante is not null and pago_conta_id is not null and valor_pago is not null));
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_aprovado_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_aprovado_check check (aprovado_em is null or programado_para is not null);

-- o pagamento da compra que a baixa dos títulos marcou (para o estorno desfazer só o que foi dele)
alter table public.pcp_pedidos_faturamento add column if not exists pago_por_titulos_em timestamptz;
comment on column public.pcp_pedidos_faturamento.pago_por_titulos_em is 'Contas a pagar (P2, 10/12/2026): o pagamento da compra foi marcado pela baixa dos títulos das notas do pedido. O estorno da baixa desfaz só o que tem esta marca.';

-- ═══ A alçada da aprovação (só se acrescenta: a linha mais nova vale) ═══════════════════════
create table if not exists public.financeiro_alcadas_pagamento (
  id bigint generated always as identity primary key,
  valor_limite numeric(14, 2) not null check (valor_limite >= 0),   -- até este valor POR TÍTULO aprova quem tem um dos perfis; acima, só o Admin
  perfis text[] not null check (cardinality(perfis) > 0),
  motivo text not null check (length(btrim(motivo)) >= 5),
  definida_em timestamptz not null default now(),
  definida_por_id uuid references public.auth_usuarios(id) on delete set null
);
comment on table public.financeiro_alcadas_pagamento is 'Alçada da aprovação do pagamento das contas a pagar (P2, 10/12/2026). Só se acrescenta; a linha mais nova vale. Só financeiro_alcada_gravar grava (Admin).';
alter table public.financeiro_alcadas_pagamento enable row level security;
drop policy if exists financeiro_alcadas_le on public.financeiro_alcadas_pagamento;
create policy financeiro_alcadas_le on public.financeiro_alcadas_pagamento for select to authenticated using ((select public.tem_alguma_aba(array['financeiro'])));
revoke all on public.financeiro_alcadas_pagamento from anon;
revoke insert, update, delete, truncate, references, trigger on public.financeiro_alcadas_pagamento from authenticated;
insert into public.financeiro_alcadas_pagamento (valor_limite, perfis, motivo, definida_em, definida_por_id)
select 5000, array['Gerente administrativo'], 'Decisão do Matheus em 10/12/2026 (P2 das contas a pagar): até R$ 5.000 por título aprova o Gerente administrativo; acima, só o Admin.',
       now(), (select id from public.auth_usuarios where nome = 'MATHEUS SPINELLI')
 where not exists (select 1 from public.financeiro_alcadas_pagamento);

-- ═══ A pasta privada dos comprovantes (restritiva: soma-se às políticas do bucket) ═══════════
drop policy if exists "acn-privado contas a pagar leitura" on storage.objects;
create policy "acn-privado contas a pagar leitura" on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'acn-privado' or name not like 'contas-a-pagar/%'
         or ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())));
drop policy if exists "acn-privado contas a pagar envio" on storage.objects;
create policy "acn-privado contas a pagar envio" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'acn-privado' or name not like 'contas-a-pagar/%'
              or ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())));

-- ═══ Quem pode o quê ═══════════════════════════════════════════════════════════════════════
-- O poder de quem chama: Admin, gerente da alçada (perfil da alçada + aba Financeiro + "Ver valores"), o limite e o id da pessoa REAL (a do "Ver como" decide o poder; o autor é a real).
create or replace function public.financeiro_meu_poder()
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with a as (select valor_limite, perfis from public.financeiro_alcadas_pagamento order by definida_em desc, id desc limit 1)
  select jsonb_build_object(
    'admin', coalesce((select public.eh_admin()), false),
    'gerente', coalesce((select public.perfil_atual()) = any (a.perfis) and (select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()), false),
    'limite', a.valor_limite,
    'perfis', to_jsonb(a.perfis),
    'eu_id', (select u.id from public.auth_usuarios u where u.auth_id = auth.uid()))
  from (select 1) x left join a on true;
$$;
revoke all on function public.financeiro_meu_poder() from public, anon;
grant execute on function public.financeiro_meu_poder() to authenticated;

create or replace function public.financeiro_pode_aprovar(p_valor numeric)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  -- coalesce no fim: sem alçada cadastrada o limite é nulo, e "nulo" num `if not …` deixaria passar
  select coalesce(coalesce((m ->> 'admin')::boolean, false)
      or (coalesce((m ->> 'gerente')::boolean, false) and p_valor <= (m ->> 'limite')::numeric), false)
    from (select public.financeiro_meu_poder() as m) x;
$$;
revoke all on function public.financeiro_pode_aprovar(numeric) from public, anon, authenticated;

create or replace function public.financeiro_pode_liberar()
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce((m ->> 'admin')::boolean, false) or coalesce((m ->> 'gerente')::boolean, false) from (select public.financeiro_meu_poder() as m) x;
$$;
revoke all on function public.financeiro_pode_liberar() from public, anon, authenticated;

create or replace function public.financeiro_reais(p numeric)
returns text
language sql
immutable
set search_path to 'public', 'pg_temp'
as $$ select 'R$ ' || translate(to_char(coalesce(p, 0), 'FM999,999,990.00'), ',.', '.,') $$;
revoke all on function public.financeiro_reais(numeric) from public, anon, authenticated;

-- ═══ A trava: as entregas FORA da tolerância que têm a nota do título ═══════════════════════
-- Devolve { chave: { linhas: [{pedido_id, numero_pedido, fornecedor, diferenca_pct, tolerancia_pct}], assinatura } } só das chaves travadas. A conta é a da E7 (compras_conferir_linhas).
create or replace function public.financeiro_titulos_travas(p_chaves text[])
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_peds uuid[]; v_linhas jsonb; r jsonb;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then return '{}'::jsonb; end if;
  if p_chaves is null or cardinality(p_chaves) = 0 then return '{}'::jsonb; end if;
  select array_agg(distinct l.pedido_id) into v_peds from public.compras_entregas_notas l where l.chave = any (p_chaves) and l.desligada_em is null;
  if v_peds is null then return '{}'::jsonb; end if;
  v_linhas := public.compras_conferir_linhas(v_peds, null);
  select coalesce(jsonb_object_agg(x.chave, jsonb_build_object('linhas', x.linhas, 'assinatura', x.assinatura)), '{}'::jsonb) into r
    from (
      select n ->> 'chave' as chave,
             jsonb_agg(jsonb_build_object('pedido_id', li ->> 'pedido_id', 'numero_pedido', li ->> 'numero_pedido', 'fornecedor', li ->> 'fornecedor',
                                          'diferenca_pct', (li ->> 'diferenca_pct')::numeric, 'tolerancia_pct', (li ->> 'tolerancia_pct')::numeric)
                       order by li ->> 'numero_pedido', li ->> 'fornecedor') as linhas,
             string_agg((li ->> 'pedido_id') || ':' || coalesce(li ->> 'cotacao_id', '') || ':' || coalesce(li ->> 'diferenca_pct', ''), '|'
                        order by li ->> 'pedido_id', li ->> 'cotacao_id') as assinatura
        from jsonb_array_elements(v_linhas) li
        cross join lateral jsonb_array_elements(coalesce(li -> 'notas', '[]'::jsonb)) n
       where li ->> 'situacao' = 'fora' and n ->> 'chave' = any (p_chaves) and not coalesce((n ->> 'cancelada')::boolean, false)
       group by n ->> 'chave'
    ) x;
  return r;
end;
$$;
revoke all on function public.financeiro_titulos_travas(text[]) from public, anon;
grant execute on function public.financeiro_titulos_travas(text[]) to authenticated;

-- ═══ O pagamento da compra acompanha a baixa dos títulos ═════════════════════════════════════
-- Para cada pedido ligado à nota: se TODA entrega (fornecedor) do pedido tem nota válida ligada e TODOS os títulos não cancelados dessas notas estão pagos, o pagamento da
-- compra vira "pago" (com o último dia pago); se deixou de estar tudo pago (estorno), desfaz só o que esta função marcou. Interna.
create or replace function public.financeiro_titulos_marcar_compras(p_chave text)
returns text[]
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_ped uuid; v_chaves text[]; v_ok boolean; v_dia date; v_nfs text; v_num text; v_marcados text[] := '{}';
begin
  for v_ped in select distinct l.pedido_id from public.compras_entregas_notas l where l.chave = p_chave and l.desligada_em is null loop
    select array_agg(distinct l.chave) into v_chaves from public.compras_entregas_notas l where l.pedido_id = v_ped and l.desligada_em is null and public.compras_nota_valida(l.chave);
    v_ok := v_chaves is not null
      and exists (select 1 from public.compras_entregas_base(array[v_ped], null))
      and not exists (select 1 from public.compras_entregas_base(array[v_ped], null) b
                       where not exists (select 1 from public.compras_entregas_notas l
                                          where l.pedido_id = v_ped and l.cotacao_id is not distinct from b.cotacao_id and l.desligada_em is null and l.chave = any (v_chaves)))
      and exists (select 1 from public.financeiro_titulos t where t.chave = any (v_chaves) and t.situacao <> 'cancelado')
      and not exists (select 1 from public.financeiro_titulos t where t.chave = any (v_chaves) and t.situacao = 'aberto');
    if v_ok then
      select max(t.pago_em) into v_dia from public.financeiro_titulos t where t.chave = any (v_chaves) and t.situacao = 'pago';
      select string_agg(distinct n.numero::text, ' / ') into v_nfs from public.fiscal_entradas n where n.chave = any (v_chaves);
      update public.pcp_pedidos_faturamento f
         set status_faturamento = 'pago', data_pagamento = v_dia, pago_por_titulos_em = clock_timestamp(),
             nf_fornecedor_numero = coalesce(nullif(btrim(f.nf_fornecedor_numero), ''), v_nfs)
       where f.pedido_id = v_ped and f.status_faturamento <> 'pago'
       returning f.numero_pedido into v_num;
      if found then v_marcados := v_marcados || coalesce(v_num, ''); end if;
    else
      update public.pcp_pedidos_faturamento f
         set status_faturamento = case when f.recebimento_confirmado then 'liberado' else 'aguardando_recebimento' end, data_pagamento = null, pago_por_titulos_em = null
       where f.pedido_id = v_ped and f.pago_por_titulos_em is not null;
    end if;
  end loop;
  return v_marcados;
end;
$$;
revoke all on function public.financeiro_titulos_marcar_compras(text) from public, anon, authenticated;

-- ═══ O acerto pela nota (P1) com o título pago: nunca é mexido, nunca vira dívida em dobro ══
create or replace function public.financeiro_titulos_sincronizar(p_chave text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  e record; v_motivo text; v_np int; v_valor numeric; v_credor text; v_entre boolean;
  v_criados int := 0; v_cancelados int := 0; v_reabertos int := 0; v_n int;
  v_agora timestamptz := clock_timestamp();
begin
  select * into e from public.fiscal_entradas where chave = p_chave;
  if not found or e.empresa is null then
    return jsonb_build_object('criados', 0, 'cancelados', 0, 'reabertos', 0);   -- a nota só-PDF que está sendo trocada pelo XML: o regravar dispara de novo
  end if;
  v_motivo := public.financeiro_titulos_motivo_da_nota(p_chave);
  v_credor := coalesce((select nullif(btrim(f.nome), '') from public.compras_fornecedores f where f.id = e.fornecedor_id), nullif(btrim(e.emitente_nome), ''), 'Fornecedor sem nome');
  v_entre := coalesce(e.emitente_cnpj, '') <> ''
    and exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = e.emitente_cnpj);

  if v_motivo is not null then
    -- só o ABERTO é cancelado; o título já PAGO fica como está (o que fazer com o pagamento é decisão do Financeiro)
    update public.financeiro_titulos t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_motivo = v_motivo, cancelado_origem = 'nota', atualizado_em = v_agora,
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'Cancelado sozinho: ' || v_motivo))
     where t.chave = p_chave and t.situacao = 'aberto';
    get diagnostics v_cancelados = row_count;
    return jsonb_build_object('criados', 0, 'cancelados', v_cancelados, 'reabertos', 0);
  end if;

  select count(*) into v_np from public.fiscal_entradas_parcelas p where p.chave = p_chave and coalesce(p.valor, 0) > 0;

  -- o que o sistema cancelou por causa da nota e a nota deixou de justificar volta a valer, no mesmo título (nunca ao lado de um aberto ou PAGO da mesma dívida)
  update public.financeiro_titulos t
     set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
         historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'reaberto', 'texto', 'Reaberto sozinho: a nota voltou a ser paga (' || coalesce(t.cancelado_motivo, '') || ' deixou de valer).'))
   where t.chave = p_chave and t.situacao = 'cancelado' and t.cancelado_origem = 'nota'
     and (case when v_np > 0 then t.origem = 'nota_parcela' else t.origem <> 'nota_parcela' end)
     and not exists (select 1 from public.financeiro_titulos o where o.chave = t.chave and o.origem = t.origem and o.parcela_n = t.parcela_n and o.situacao in ('aberto', 'pago'));
  get diagnostics v_reabertos = row_count;

  if v_np > 0 then
    update public.financeiro_titulos t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_origem = 'troca', atualizado_em = v_agora,
           cancelado_motivo = 'A nota tem as parcelas escritas no XML: este título foi trocado pelas parcelas.',
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'Trocado pelas parcelas escritas no XML da nota.'))
     where t.chave = p_chave and t.situacao = 'aberto' and t.origem in ('nota_sem_parcela', 'nota_dividida');
    get diagnostics v_n = row_count;
    v_cancelados := v_cancelados + v_n;

    -- já se pagou pelo título provisório (ou pela divisão dele): as parcelas do XML NÃO viram outra dívida
    if not exists (select 1 from public.financeiro_titulos t where t.chave = p_chave and t.situacao = 'pago' and t.origem in ('nota_sem_parcela', 'nota_dividida')) then
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcela_numero, parcelas_total, fornecedor_id, credor_nome, credor_doc, entre_empresas,
        nota_numero, nota_serie, emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, historico)
      select e.empresa, 'nota_parcela', p_chave, p.n, nullif(btrim(p.numero), ''), v_np, e.fornecedor_id, v_credor, nullif(e.emitente_cnpj, ''), v_entre,
             e.numero, e.serie, e.emissao_dia, coalesce(p.vencimento, e.emissao_dia, v_agora::date), coalesce(p.vencimento, e.emissao_dia, v_agora::date), p.vencimento is null, round(p.valor, 2),
             jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'criado',
               'texto', 'Nasceu da parcela ' || coalesce(nullif(btrim(p.numero), ''), p.n::text) || ' da nota ' || coalesce(e.numero::text, '') || '.'
                 || case when p.vencimento is null then ' A nota não traz o vencimento desta parcela: confirme o dia.' else '' end))
        from public.fiscal_entradas_parcelas p
       where p.chave = p_chave and coalesce(p.valor, 0) > 0
         and not exists (select 1 from public.financeiro_titulos t where t.chave = p_chave and t.origem = 'nota_parcela' and t.parcela_n = p.n);
      get diagnostics v_criados = row_count;
    end if;
    update public.financeiro_titulos t set parcelas_total = v_np where t.chave = p_chave and t.origem = 'nota_parcela' and t.parcelas_total is distinct from v_np;
  else
    select valor_nf into v_valor from public.fiscal_entradas_valores where chave = p_chave;
    if coalesce(v_valor, 0) > 0
       and not exists (select 1 from public.financeiro_titulos t where t.chave = p_chave and t.origem in ('nota_sem_parcela', 'nota_dividida')) then
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, fornecedor_id, credor_nome, credor_doc, entre_empresas,
        nota_numero, nota_serie, emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, historico)
      values (e.empresa, 'nota_sem_parcela', p_chave, 0, 1, e.fornecedor_id, v_credor, nullif(e.emitente_cnpj, ''), v_entre,
        e.numero, e.serie, e.emissao_dia, coalesce(e.emissao_dia, v_agora::date), coalesce(e.emissao_dia, v_agora::date), true, round(v_valor, 2),
        jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'criado',
          'texto', 'Nasceu da nota ' || coalesce(e.numero::text, '') || ', que não traz parcelas no XML: o vencimento é o dia da emissão até alguém confirmar.')));
      get diagnostics v_criados = row_count;
    elsif coalesce(v_valor, 0) > 0 then
      -- o valor da nota mudou (o XML chegou depois do só-PDF) e ninguém mexeu no título ainda: a aprovação, se havia, era de outro valor e é desfeita
      update public.financeiro_titulos t set valor = round(v_valor, 2), atualizado_em = v_agora,
             aprovado_em = null, aprovado_por_id = null, aprovado_limite = null,
             historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'valor',
               'texto', 'O valor acompanhou o da nota.' || case when t.aprovado_em is not null then ' A aprovação era do valor anterior e foi desfeita: aprove de novo.' else '' end))
       where t.chave = p_chave and t.situacao = 'aberto' and t.origem = 'nota_sem_parcela' and t.ajustado_em is null and t.valor <> round(v_valor, 2);
    end if;
  end if;

  update public.financeiro_titulos t
     set fornecedor_id = e.fornecedor_id, credor_nome = v_credor, credor_doc = nullif(e.emitente_cnpj, ''), entre_empresas = v_entre, empresa = e.empresa,
         nota_numero = e.numero, nota_serie = e.serie, emissao_dia = e.emissao_dia
   where t.chave = p_chave and t.situacao = 'aberto'
     and (t.fornecedor_id is distinct from e.fornecedor_id or t.credor_nome is distinct from v_credor or t.credor_doc is distinct from nullif(e.emitente_cnpj, '')
          or t.entre_empresas is distinct from v_entre or t.empresa is distinct from e.empresa or t.nota_numero is distinct from e.numero
          or t.nota_serie is distinct from e.serie or t.emissao_dia is distinct from e.emissao_dia);

  return jsonb_build_object('criados', v_criados, 'cancelados', v_cancelados, 'reabertos', v_reabertos);
end;
$$;
revoke all on function public.financeiro_titulos_sincronizar(text) from public, anon, authenticated;

-- ═══ A leitura da tela (com a programação, a aprovação, a trava, a baixa e o poder de quem lê) ═══
create or replace function public.financeiro_titulos_ler(p_ids uuid[] default null)
returns jsonb
language plpgsql
stable
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  v_tr jsonb;
begin
  v_tr := public.financeiro_titulos_travas(array(
    select distinct t.chave from public.financeiro_titulos t
     where t.situacao = 'aberto' and (p_ids is null or t.id = any (p_ids))
       and exists (select 1 from public.compras_entregas_notas l where l.chave = t.chave and l.desligada_em is null)));
  return (
    select jsonb_build_object(
      'hoje', (now() at time zone 'America/Sao_Paulo')::date,
      'inicio', date '2026-12-01',
      'eu', public.financeiro_meu_poder(),
      'titulos', coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'numero', t.numero, 'empresa', t.empresa, 'origem', t.origem, 'chave', t.chave, 'parcela_n', t.parcela_n, 'parcela_numero', t.parcela_numero,
        'parcelas_total', t.parcelas_total, 'fornecedor_id', t.fornecedor_id, 'credor_nome', coalesce(nullif(btrim(f.nome), ''), t.credor_nome), 'credor_doc', t.credor_doc,
        'entre_empresas', t.entre_empresas, 'nota_numero', t.nota_numero, 'nota_serie', t.nota_serie, 'emissao_dia', t.emissao_dia, 'vencimento', t.vencimento,
        'vencimento_original', t.vencimento_original, 'vencimento_a_confirmar', t.vencimento_a_confirmar, 'valor', t.valor, 'situacao', t.situacao,
        'antes_do_inicio', t.antes_do_inicio, 'ajustado_em', t.ajustado_em, 'cancelado_em', t.cancelado_em, 'cancelado_motivo', t.cancelado_motivo,
        'cancelado_origem', t.cancelado_origem, 'criado_em', t.criado_em, 'atualizado_em', t.atualizado_em, 'tipo_nota', ti.tipo,
        'programado_para', t.programado_para, 'programado_conta_id', t.programado_conta_id, 'programado_conta', cp.apelido, 'programado_em', t.programado_em,
        'programado_por_id', t.programado_por_id, 'programado_por', up.nome,
        'aprovado_em', t.aprovado_em, 'aprovado_por', ua.nome, 'aprovado_limite', t.aprovado_limite
      ) || jsonb_build_object(   -- dividido em dois: uma chamada só aceita 100 argumentos (50 campos)
        'travado', coalesce(v_tr ? t.chave and t.situacao = 'aberto' and t.trava_liberada_assinatura is distinct from (v_tr -> t.chave ->> 'assinatura'), false),
        'trava', case when v_tr ? t.chave and t.situacao = 'aberto' then jsonb_build_object(
                   'linhas', v_tr -> t.chave -> 'linhas',
                   'liberada', t.trava_liberada_assinatura is not distinct from (v_tr -> t.chave ->> 'assinatura'),
                   'liberada_em', t.trava_liberada_em, 'liberada_por', ul.nome, 'liberada_motivo', t.trava_liberada_motivo) end,
        'pago_em', t.pago_em, 'pago_conta_id', t.pago_conta_id, 'pago_conta', cg.apelido, 'valor_pago', t.valor_pago, 'juros', t.juros, 'multa', t.multa, 'desconto', t.desconto,
        'comprovante', t.comprovante, 'comprovante_nome', t.comprovante_nome, 'baixa_em', t.baixa_em, 'baixa_por', ub.nome,
        'pedidos', coalesce((select jsonb_agg(distinct jsonb_build_object('id', pc.id, 'numero', pc.numero_pedido))
                               from public.compras_entregas_notas l join public.pcp_pedidos_compra pc on pc.id = l.pedido_id
                              where l.chave = t.chave and l.desligada_em is null), '[]'::jsonb),
        'historico', case when p_ids is null then null else t.historico end,
        'nota', case when p_ids is null then null else (
          select jsonb_build_object('emitente_nome', n.emitente_nome, 'natureza', n.natureza, 'emissao_dia', n.emissao_dia, 'so_pdf', n.so_pdf, 'valor_nf', v.valor_nf)
            from public.fiscal_entradas n left join public.fiscal_entradas_valores v on v.chave = n.chave where n.chave = t.chave) end
      ) order by t.vencimento, t.numero), '[]'::jsonb))
    from public.financeiro_titulos t
    left join public.fiscal_entradas_tipos ti on ti.chave = t.chave
    left join public.compras_fornecedores f on f.id = t.fornecedor_id
    left join public.contas_bancarias cp on cp.id = t.programado_conta_id
    left join public.contas_bancarias cg on cg.id = t.pago_conta_id
    left join public.auth_usuarios up on up.id = t.programado_por_id
    left join public.auth_usuarios ua on ua.id = t.aprovado_por_id
    left join public.auth_usuarios ul on ul.id = t.trava_liberada_por_id
    left join public.auth_usuarios ub on ub.id = t.baixa_por_id
    where p_ids is null or t.id = any (p_ids));
end;
$$;
revoke all on function public.financeiro_titulos_ler(uuid[]) from public, anon;
grant execute on function public.financeiro_titulos_ler(uuid[]) to authenticated;

-- ═══ A porta das pessoas: as ações da P1 e as novas (programar, desprogramar, desaprovar, liberar, pagar, estornar) ═══
-- Aprovar é em lote, em financeiro_titulos_aprovar. Erros CP001 a CP092 em português; `atualizado_em` é o carimbo que a tela leu (CP004 = alguém mexeu antes).
create or replace function public.financeiro_titulo_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_acao text := btrim(coalesce(p ->> 'acao', ''));
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_id uuid; v_carimbo timestamptz; t public.financeiro_titulos%rowtype;
  v_ator uuid; v_nome text; v_agora timestamptz := clock_timestamp();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_venc date; v_texto text; v_parc jsonb; v_k int; v_i int; v_soma bigint := 0; v_val numeric; v_d date;
  v_nums text[] := '{}'; v_num text; v_conflito text; v_nota text;
  v_conta public.contas_bancarias%rowtype; v_conta_id uuid; v_tr jsonb; v_trava jsonb;
  v_juros numeric; v_multa numeric; v_desc numeric; v_pago numeric; v_esperado numeric; v_comp text; v_comp_nome text; v_compras text[] := '{}';
  fmt constant text := 'DD/MM/YYYY';
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CP001';
  end if;
  begin
    v_id := nullif(p ->> 'id', '')::uuid;
    v_carimbo := nullif(p ->> 'atualizado_em', '')::timestamptz;
  exception when others then v_id := null;
  end;
  if v_id is null or v_acao not in ('vencimento', 'dividir', 'cancelar', 'reabrir', 'programar', 'desprogramar', 'desaprovar', 'liberar', 'pagar', 'estornar') then
    raise exception 'Faltam o título ou o que fazer com ele. Atualize a tela e tente de novo.' using errcode = 'CP002';
  end if;
  select * into t from public.financeiro_titulos where id = v_id for update;
  if not found then
    raise exception 'Não encontrei este título. Atualize a tela.' using errcode = 'CP003';
  end if;
  if v_carimbo is null or t.atualizado_em <> v_carimbo then
    raise exception 'Este título mudou depois que você o abriu (outra pessoa, ou o sistema por causa da nota). Leia de novo e confira.' using errcode = 'CP004';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está de fato no computador, não a pessoa do "Ver como"
  v_nome := coalesce(v_nome, 'Usuário');

  -- a conta escolhida (programar e pagar): ativa e da MESMA empresa do título
  if v_acao in ('programar', 'pagar') then
    begin v_conta_id := nullif(p ->> 'conta_id', '')::uuid; exception when others then v_conta_id := null; end;
    select * into v_conta from public.contas_bancarias c where c.id = v_conta_id;
    if not found or not v_conta.ativo then
      raise exception 'Escolha uma conta bancária ativa (cadastro em Conciliação bancária › Contas bancárias).' using errcode = 'CP054';
    end if;
    if v_conta.empresa is distinct from t.empresa then
      raise exception 'A conta % é da %; o título é da %. Escolha uma conta da %.', v_conta.apelido, v_conta.empresa, t.empresa, t.empresa using errcode = 'CP053';
    end if;
  end if;
  -- a trava (liberar e pagar)
  if v_acao in ('liberar', 'pagar') then
    v_tr := public.financeiro_titulos_travas(array[t.chave]);
    v_trava := v_tr -> t.chave;
  end if;

  if v_acao = 'vencimento' then
    if t.situacao <> 'aberto' then raise exception 'Só se mexe no vencimento de título aberto.' using errcode = 'CP010'; end if;
    begin v_venc := nullif(p ->> 'vencimento', '')::date; exception when others then v_venc := null; end;
    if v_venc is null or v_venc < date '2020-01-01' or v_venc > v_hoje + 1830 then
      raise exception 'Informe um vencimento válido (de 2020 até 5 anos à frente).' using errcode = 'CP011';
    end if;
    if not t.vencimento_a_confirmar and v_venc = t.vencimento then
      raise exception 'O vencimento já é este dia. Nada mudou.' using errcode = 'CP012';
    end if;
    if not t.vencimento_a_confirmar and length(v_motivo) < 5 then
      raise exception 'Diga o motivo de mudar um vencimento que já estava certo (5 letras ou mais).' using errcode = 'CP013';
    end if;
    v_texto := case
      when t.vencimento_a_confirmar and v_venc = t.vencimento then 'Vencimento confirmado: ' || to_char(v_venc, fmt) || '.'
      when t.vencimento_a_confirmar then 'Vencimento confirmado: ' || to_char(v_venc, fmt) || ' (o provisório era ' || to_char(t.vencimento, fmt) || ').'
      else 'Vencimento mudado de ' || to_char(t.vencimento, fmt) || ' para ' || to_char(v_venc, fmt) || '.' end
      || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end;
    update public.financeiro_titulos
       set vencimento = v_venc, vencimento_a_confirmar = false, ajustado_em = v_agora, ajustado_por_id = v_ator, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'vencimento', 'texto', v_texto))
     where id = t.id;

  elsif v_acao = 'dividir' then
    if t.situacao <> 'aberto' or t.origem <> 'nota_sem_parcela' then
      raise exception 'Só se divide o título de uma nota sem parcelas, enquanto ele está aberto.' using errcode = 'CP020';
    end if;
    if t.programado_para is not null then
      raise exception 'Este título está programado para pagamento: tire da programação antes de dividir.' using errcode = 'CP024';
    end if;
    v_parc := p -> 'parcelas';
    if jsonb_typeof(v_parc) is distinct from 'array' or jsonb_array_length(v_parc) < 2 or jsonb_array_length(v_parc) > 36 then
      raise exception 'Divida em 2 a 36 parcelas.' using errcode = 'CP021';
    end if;
    v_k := jsonb_array_length(v_parc);
    for v_i in 1..v_k loop
      begin
        v_val := nullif(v_parc -> (v_i - 1) ->> 'valor', '')::numeric;
        v_d := nullif(v_parc -> (v_i - 1) ->> 'vencimento', '')::date;
      exception when others then v_val := null; v_d := null;
      end;
      if v_val is null or v_val <= 0 or v_val <> round(v_val, 2) then
        raise exception 'Parcela %: informe um valor maior que zero, com até dois centavos.', v_i using errcode = 'CP022';
      end if;
      if v_d is null or v_d < date '2020-01-01' or v_d > v_hoje + 1830 then
        raise exception 'Parcela %: informe um vencimento válido (de 2020 até 5 anos à frente).', v_i using errcode = 'CP022';
      end if;
      v_soma := v_soma + round(v_val * 100)::bigint;
    end loop;
    if v_soma <> round(t.valor * 100)::bigint then
      raise exception 'A soma das parcelas (%) não é o valor do título (%).', public.financeiro_reais(v_soma / 100.0), public.financeiro_reais(t.valor) using errcode = 'CP023';
    end if;
    for v_i in 1..v_k loop
      v_val := (v_parc -> (v_i - 1) ->> 'valor')::numeric;
      v_d := (v_parc -> (v_i - 1) ->> 'vencimento')::date;
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, fornecedor_id, credor_nome, credor_doc, entre_empresas, nota_numero, nota_serie,
        emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, ajustado_em, ajustado_por_id, historico)
      values (t.empresa, 'nota_dividida', t.chave, v_i, v_k, t.fornecedor_id, t.credor_nome, t.credor_doc, t.entre_empresas, t.nota_numero, t.nota_serie,
        t.emissao_dia, v_d, v_d, false, v_val, v_agora, v_ator,
        jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criado',
          'texto', 'Nasceu da divisão do título ' || t.numero || ' (parcela ' || v_i || ' de ' || v_k || ').')))
      returning numero into v_num;
      v_nums := v_nums || v_num;
    end loop;
    update public.financeiro_titulos
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_origem = 'pessoa', atualizado_em = v_agora,
           cancelado_motivo = 'Dividido em ' || v_k || ' parcelas: ' || array_to_string(v_nums, ', ') || '.' || case when v_motivo <> '' then ' ' || v_motivo else '' end,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'dividido',
             'texto', 'Dividido em ' || v_k || ' parcelas: ' || array_to_string(v_nums, ', ') || '.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = t.id;

  elsif v_acao = 'cancelar' then
    if t.situacao <> 'aberto' then raise exception 'Só se cancela título aberto.' using errcode = 'CP030'; end if;
    if t.programado_para is not null then
      raise exception 'Este título está programado para pagamento: tire da programação antes de cancelar.' using errcode = 'CP032';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo do cancelamento (5 letras ou mais).' using errcode = 'CP031'; end if;
    update public.financeiro_titulos
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_motivo = v_motivo, cancelado_origem = 'pessoa', atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'cancelado', 'texto', 'Cancelado. Motivo: ' || v_motivo))
     where id = t.id;

  elsif v_acao = 'reabrir' then
    if t.situacao <> 'cancelado' then raise exception 'Este título não está cancelado.' using errcode = 'CP040'; end if;
    if t.cancelado_origem is distinct from 'pessoa' then
      raise exception 'Quem cancelou este título foi o sistema, por causa da nota (%). Ele volta sozinho se a nota mudar.', coalesce(t.cancelado_motivo, 'sem motivo') using errcode = 'CP041';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de reabrir (5 letras ou mais).' using errcode = 'CP042'; end if;
    v_nota := public.financeiro_titulos_motivo_da_nota(t.chave);
    if v_nota is not null then
      raise exception 'A nota deste título não se paga: %', v_nota using errcode = 'CP044';
    end if;
    select string_agg(o.numero, ', ' order by o.numero) into v_conflito
      from public.financeiro_titulos o
     where o.chave = t.chave and o.situacao in ('aberto', 'pago') and o.id <> t.id
       and ((o.origem = t.origem and o.parcela_n = t.parcela_n)
         or (t.origem = 'nota_sem_parcela' and o.origem in ('nota_dividida', 'nota_parcela'))
         or (t.origem = 'nota_dividida' and o.origem in ('nota_sem_parcela', 'nota_parcela')));
    if v_conflito is not null then
      raise exception 'Já há título aberto ou pago para esta mesma dívida (%). Para não pagar duas vezes, este não se reabre.', v_conflito using errcode = 'CP043';
    end if;
    update public.financeiro_titulos
       set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
           programado_para = null, programado_conta_id = null, programado_em = null, programado_por_id = null, aprovado_em = null, aprovado_por_id = null, aprovado_limite = null,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'reaberto', 'texto', 'Reaberto. Motivo: ' || v_motivo))
     where id = t.id;

  elsif v_acao = 'programar' then
    if t.situacao <> 'aberto' then raise exception 'Só se programa título aberto.' using errcode = 'CP050'; end if;
    if t.antes_do_inicio then
      raise exception 'Este título vence antes de 01/12/2026 (quem pagava era o Focco): não se programa por aqui.' using errcode = 'CP055';
    end if;
    if t.vencimento_a_confirmar then
      raise exception 'Confirme o vencimento antes de programar o pagamento.' using errcode = 'CP051';
    end if;
    if t.aprovado_em is not null then
      raise exception 'Este título já está aprovado: para mudar o dia ou a conta, tire da programação antes (a aprovação é desfeita).' using errcode = 'CP052';
    end if;
    begin v_d := nullif(p ->> 'programado_para', '')::date; exception when others then v_d := null; end;
    if v_d is null or v_d < v_hoje or v_d > v_hoje + 1830 then
      raise exception 'Informe o dia do pagamento, de hoje em diante.' using errcode = 'CP056';
    end if;
    update public.financeiro_titulos
       set programado_para = v_d, programado_conta_id = v_conta.id, programado_em = v_agora, programado_por_id = v_ator, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'programado',
             'texto', case when t.programado_para is null then 'Programado para ' else 'Programação mudada para ' end || to_char(v_d, fmt) || ', na conta ' || v_conta.apelido || '.'))
     where id = t.id;

  elsif v_acao = 'desprogramar' then
    if t.situacao <> 'aberto' or t.programado_para is null then raise exception 'Este título não está programado.' using errcode = 'CP057'; end if;
    if t.aprovado_em is not null and length(v_motivo) < 5 then
      raise exception 'O título já está aprovado: diga o motivo de tirá-lo da programação (5 letras ou mais). A aprovação será desfeita.' using errcode = 'CP058';
    end if;
    update public.financeiro_titulos
       set programado_para = null, programado_conta_id = null, programado_em = null, programado_por_id = null, aprovado_em = null, aprovado_por_id = null, aprovado_limite = null,
           atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'desprogramado',
             'texto', 'Tirado da programação' || case when t.aprovado_em is not null then ' (a aprovação foi desfeita)' else '' end || '.'
               || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = t.id;

  elsif v_acao = 'desaprovar' then
    if t.situacao <> 'aberto' or t.aprovado_em is null then raise exception 'Este título não está aprovado.' using errcode = 'CP061'; end if;
    if not public.financeiro_pode_aprovar(t.valor) then
      raise exception 'Desfazer a aprovação é de quem aprova este valor (%).', public.financeiro_reais(t.valor) using errcode = 'CP062';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de desfazer a aprovação (5 letras ou mais).' using errcode = 'CP063'; end if;
    update public.financeiro_titulos
       set aprovado_em = null, aprovado_por_id = null, aprovado_limite = null, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'desaprovado', 'texto', 'Aprovação desfeita. Motivo: ' || v_motivo))
     where id = t.id;

  elsif v_acao = 'liberar' then
    if t.situacao <> 'aberto' then raise exception 'Só se libera título aberto.' using errcode = 'CP073'; end if;
    if not public.financeiro_pode_liberar() then
      raise exception 'Liberar o pagamento travado pela diferença é do Admin e do gerente da alçada.' using errcode = 'CP070';
    end if;
    if v_trava is null or t.trava_liberada_assinatura is not distinct from (v_trava ->> 'assinatura') then
      raise exception 'Este título não está travado pela conferência da nota com o pedido.' using errcode = 'CP071';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de liberar o pagamento apesar da diferença (5 letras ou mais).' using errcode = 'CP072'; end if;
    select string_agg((l ->> 'numero_pedido') || ': ' || replace(to_char((l ->> 'diferenca_pct')::numeric, 'FMS990.00'), '.', ',') || '%', '; ') into v_texto
      from jsonb_array_elements(v_trava -> 'linhas') l;
    update public.financeiro_titulos
       set trava_liberada_em = v_agora, trava_liberada_por_id = v_ator, trava_liberada_motivo = v_motivo, trava_liberada_assinatura = v_trava ->> 'assinatura', atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'liberado',
             'texto', 'Pagamento liberado apesar da diferença da nota com o pedido (' || coalesce(v_texto, '') || '). Motivo: ' || v_motivo))
     where id = t.id;

  elsif v_acao = 'pagar' then
    if t.situacao <> 'aberto' then raise exception 'Só se dá baixa em título aberto.' using errcode = 'CP080'; end if;
    if t.aprovado_em is null then raise exception 'Este título ainda não foi aprovado: só se paga título aprovado.' using errcode = 'CP081'; end if;
    if v_trava is not null and t.trava_liberada_assinatura is distinct from (v_trava ->> 'assinatura') then
      raise exception 'O pagamento está travado: o valor da nota foge da tolerância em relação ao pedido. Peça a liberação ao Admin ou ao gerente da alçada.' using errcode = 'CP082';
    end if;
    begin v_d := nullif(p ->> 'pago_em', '')::date; exception when others then v_d := null; end;
    if v_d is null or v_d < date '2020-01-01' or v_d > v_hoje then
      raise exception 'Informe o dia em que o pagamento foi feito (até hoje).' using errcode = 'CP083';
    end if;
    begin
      v_juros := coalesce(nullif(p ->> 'juros', '')::numeric, 0);
      v_multa := coalesce(nullif(p ->> 'multa', '')::numeric, 0);
      v_desc := coalesce(nullif(p ->> 'desconto', '')::numeric, 0);
      v_pago := nullif(p ->> 'valor_pago', '')::numeric;
    exception when others then v_pago := null;
    end;
    if v_juros < 0 or v_multa < 0 or v_desc < 0 or v_juros <> round(v_juros, 2) or v_multa <> round(v_multa, 2) or v_desc <> round(v_desc, 2) then
      raise exception 'Juros, multa e desconto: zero ou mais, com até dois centavos.' using errcode = 'CP084';
    end if;
    v_esperado := t.valor + v_juros + v_multa - v_desc;
    if v_pago is null or v_esperado <= 0 or v_pago <> v_esperado then
      raise exception 'O valor pago (%) tem de ser o valor do título mais juros e multa, menos o desconto (%). Pagamento em parte: divida o título antes.',
        public.financeiro_reais(v_pago), public.financeiro_reais(v_esperado) using errcode = 'CP085';
    end if;
    v_comp := btrim(coalesce(p ->> 'comprovante', ''));
    v_comp_nome := nullif(btrim(coalesce(p ->> 'comprovante_nome', '')), '');
    if v_comp not like 'privado:contas-a-pagar/' || t.id::text || '/%' then
      raise exception 'Anexe o comprovante do pagamento.' using errcode = 'CP086';
    end if;
    update public.financeiro_titulos
       set situacao = 'pago', pago_em = v_d, pago_conta_id = v_conta.id, valor_pago = v_pago, juros = nullif(v_juros, 0), multa = nullif(v_multa, 0), desconto = nullif(v_desc, 0),
           comprovante = v_comp, comprovante_nome = coalesce(v_comp_nome, 'comprovante'), baixa_em = v_agora, baixa_por_id = v_ator, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'pago',
             'texto', 'Pago em ' || to_char(v_d, fmt) || ' na conta ' || v_conta.apelido || ': ' || public.financeiro_reais(v_pago)
               || case when v_juros > 0 or v_multa > 0 or v_desc > 0 then ' (título ' || public.financeiro_reais(t.valor)
                    || case when v_juros > 0 then ', juros ' || public.financeiro_reais(v_juros) else '' end
                    || case when v_multa > 0 then ', multa ' || public.financeiro_reais(v_multa) else '' end
                    || case when v_desc > 0 then ', desconto ' || public.financeiro_reais(v_desc) else '' end || ')' else '' end || '.'))
     where id = t.id;
    v_compras := public.financeiro_titulos_marcar_compras(t.chave);

  else   -- estornar
    if t.situacao <> 'pago' then raise exception 'Este título não está pago.' using errcode = 'CP090'; end if;
    if not public.financeiro_pode_liberar() then
      raise exception 'Estornar a baixa é do Admin e do gerente da alçada.' using errcode = 'CP091';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo do estorno (5 letras ou mais).' using errcode = 'CP092'; end if;
    update public.financeiro_titulos
       set situacao = 'aberto', pago_em = null, pago_conta_id = null, valor_pago = null, juros = null, multa = null, desconto = null, comprovante = null, comprovante_nome = null,
           baixa_em = null, baixa_por_id = null, programado_para = null, programado_conta_id = null, programado_em = null, programado_por_id = null,
           aprovado_em = null, aprovado_por_id = null, aprovado_limite = null, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'estornado',
             'texto', 'Baixa estornada (era o pagamento de ' || to_char(t.pago_em, fmt) || ', ' || public.financeiro_reais(t.valor_pago) || '). O título voltou a "A pagar". Motivo: ' || v_motivo,
             'comprovante', t.comprovante, 'comprovante_nome', t.comprovante_nome))
     where id = t.id;
    perform public.financeiro_titulos_marcar_compras(t.chave);
    -- de volta a aberto, o título passa de novo pela regra da nota: se a nota foi cancelada (ou virou remessa) depois do pagamento, ele é cancelado pelo sistema, não fica como dívida
    perform public.financeiro_titulos_sincronizar(t.chave);
  end if;

  return jsonb_build_object('ok', true, 'id', t.id, 'numero', t.numero, 'numeros', to_jsonb(v_nums), 'compras_pagas', to_jsonb(v_compras),
    'atualizado_em', (select x.atualizado_em from public.financeiro_titulos x where x.id = t.id));
end;
$$;
revoke all on function public.financeiro_titulo_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_titulo_gravar(jsonb) to authenticated;

-- ═══ Aprovar em lote (tudo ou nada) ═══════════════════════════════════════════════════════════
-- p = { itens: [{ id, atualizado_em }] }, até 200. Cada um: aberto, programado, não aprovado, não programado por quem aprova, dentro da alçada e sem trava.
create or replace function public.financeiro_titulos_aprovar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_itens jsonb := p -> 'itens'; v_it jsonb; v_id uuid; v_carimbo timestamptz; t public.financeiro_titulos%rowtype;
  v_ator uuid; v_nome text; v_agora timestamptz := clock_timestamp(); v_poder jsonb := public.financeiro_meu_poder();
  v_admin boolean; v_limite numeric; v_tr jsonb; v_n int := 0; v_total numeric := 0; v_saida jsonb := '[]'::jsonb;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CP001';
  end if;
  v_admin := coalesce((v_poder ->> 'admin')::boolean, false);
  v_limite := (v_poder ->> 'limite')::numeric;
  if not v_admin and not coalesce((v_poder ->> 'gerente')::boolean, false) then
    raise exception 'Você não aprova pagamentos: aprovam o Admin e, até %, quem tem o perfil da alçada.', public.financeiro_reais(v_limite) using errcode = 'CP067';
  end if;
  if jsonb_typeof(v_itens) is distinct from 'array' or jsonb_array_length(v_itens) = 0 or jsonb_array_length(v_itens) > 200 then
    raise exception 'Marque de 1 a 200 títulos para aprovar.' using errcode = 'CP002';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');
  v_tr := public.financeiro_titulos_travas(array(
    select distinct ft.chave from public.financeiro_titulos ft
     where ft.id in (select (x ->> 'id')::uuid from jsonb_array_elements(v_itens) x where (x ->> 'id') ~ '^[0-9a-f-]{36}$')));

  for v_it in select * from jsonb_array_elements(v_itens) loop
    begin
      v_id := nullif(v_it ->> 'id', '')::uuid;
      v_carimbo := nullif(v_it ->> 'atualizado_em', '')::timestamptz;
    exception when others then v_id := null;
    end;
    if v_id is null then raise exception 'Um dos títulos marcados não foi reconhecido. Atualize a tela.' using errcode = 'CP002'; end if;
    select * into t from public.financeiro_titulos where id = v_id for update;
    if not found then raise exception 'Não encontrei um dos títulos marcados. Atualize a tela.' using errcode = 'CP003'; end if;
    if v_carimbo is null or t.atualizado_em <> v_carimbo then
      raise exception 'O título % mudou depois que você leu a lista. Leia de novo e confira. Nenhum foi aprovado.', t.numero using errcode = 'CP004';
    end if;
    if t.situacao <> 'aberto' then raise exception 'O título % não está aberto. Nenhum foi aprovado.', t.numero using errcode = 'CP060'; end if;
    if t.programado_para is null then raise exception 'O título % não está programado: o Financeiro programa o dia e a conta antes. Nenhum foi aprovado.', t.numero using errcode = 'CP064'; end if;
    if t.aprovado_em is not null then raise exception 'O título % já está aprovado. Nenhum foi aprovado.', t.numero using errcode = 'CP065'; end if;
    if t.programado_por_id = v_ator then
      raise exception 'Você programou o título %: quem programou não aprova o próprio. Nenhum foi aprovado.', t.numero using errcode = 'CP066';
    end if;
    if not v_admin and t.valor > v_limite then
      raise exception 'O título % (%) passa da sua alçada (até %): só o Admin aprova. Nenhum foi aprovado.', t.numero, public.financeiro_reais(t.valor), public.financeiro_reais(v_limite) using errcode = 'CP067';
    end if;
    if v_tr ? t.chave and t.trava_liberada_assinatura is distinct from (v_tr -> t.chave ->> 'assinatura') then
      raise exception 'O título % está travado pela diferença da nota com o pedido: libere antes. Nenhum foi aprovado.', t.numero using errcode = 'CP068';
    end if;
    update public.financeiro_titulos
       set aprovado_em = v_agora, aprovado_por_id = v_ator, aprovado_limite = case when v_admin then null else v_limite end, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'aprovado',
             'texto', 'Pagamento aprovado' || case when v_admin then ' (Admin).' else ' (alçada até ' || public.financeiro_reais(v_limite) || ').' end))
     where id = t.id;
    v_n := v_n + 1;
    v_total := v_total + t.valor;
    v_saida := v_saida || jsonb_build_array(jsonb_build_object('id', t.id, 'atualizado_em', v_agora));
  end loop;
  return jsonb_build_object('ok', true, 'aprovados', v_n, 'total', v_total, 'itens', v_saida);
end;
$$;
revoke all on function public.financeiro_titulos_aprovar(jsonb) from public, anon;
grant execute on function public.financeiro_titulos_aprovar(jsonb) to authenticated;

-- ═══ A alçada: ler (com o histórico) e mudar (só o Admin, com motivo) ═══════════════════════════
create or replace function public.financeiro_alcada_ler()
returns jsonb
language sql
stable
security invoker
set search_path to 'public', 'pg_temp'
as $$
  select jsonb_build_object(
    'pode_mudar', coalesce((select public.eh_admin()), false),
    'historico', coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'valor_limite', a.valor_limite, 'perfis', to_jsonb(a.perfis), 'motivo', a.motivo, 'definida_em', a.definida_em,
                                                       'definida_por', u.nome) order by a.definida_em desc, a.id desc), '[]'::jsonb))
    from public.financeiro_alcadas_pagamento a left join public.auth_usuarios u on u.id = a.definida_por_id;
$$;
revoke all on function public.financeiro_alcada_ler() from public, anon;
grant execute on function public.financeiro_alcada_ler() to authenticated;

create or replace function public.financeiro_alcada_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_valor numeric; v_perfis text[]; v_motivo text := btrim(coalesce(p ->> 'motivo', '')); v_ator uuid; v_ultimo bigint; v_id bigint;
begin
  if not coalesce((select public.eh_admin()), false) then
    raise exception 'Só o Admin muda a alçada da aprovação.' using errcode = 'CA001';
  end if;
  begin v_valor := nullif(p ->> 'valor_limite', '')::numeric; exception when others then v_valor := null; end;
  if v_valor is null or v_valor < 0 or v_valor <> round(v_valor, 2) then
    raise exception 'Informe o valor da alçada (zero ou mais, com até dois centavos).' using errcode = 'CA002';
  end if;
  select array_agg(distinct btrim(x)) into v_perfis from jsonb_array_elements_text(case when jsonb_typeof(p -> 'perfis') = 'array' then p -> 'perfis' else '[]'::jsonb end) x where btrim(x) <> '';
  if v_perfis is null then raise exception 'Escolha ao menos um perfil que aprova até esse valor.' using errcode = 'CA003'; end if;
  if length(v_motivo) < 5 then raise exception 'Diga o motivo da mudança (5 letras ou mais).' using errcode = 'CA004'; end if;
  begin v_ultimo := nullif(p ->> 'ultimo_id', '')::bigint; exception when others then v_ultimo := null; end;
  if v_ultimo is distinct from (select a.id from public.financeiro_alcadas_pagamento a order by a.definida_em desc, a.id desc limit 1) then
    raise exception 'A alçada mudou depois que você a abriu. Leia de novo.' using errcode = 'CA005';
  end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid();
  insert into public.financeiro_alcadas_pagamento (valor_limite, perfis, motivo, definida_por_id) values (v_valor, v_perfis, v_motivo, v_ator) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;
revoke all on function public.financeiro_alcada_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_alcada_gravar(jsonb) to authenticated;
