-- Pagamentos de terceiros no Financeiro (pedido do usuário em 02/12/2026): o pedido de pagamento deixa de ser uma demanda avulsa e vira um CARTÃO de um quadro próprio do Financeiro
-- (aba "Pagamentos de terceiros"): Solicitado → Em análise → Programado → Pago, mais Devolvido (e Cancelado, que só o pedido ainda não analisado pode ser).
-- Motivo: o pedido que ia como demanda avulsa chegava ao Financeiro sem a nota fiscal (o anexo só existia depois de 01/12/2026) e o Financeiro não tinha como organizar os pagamentos.
-- Decidido com o usuário em 02/12/2026:
--   • a nota fiscal é OPCIONAL no pedido, com aviso vermelho "Sem nota fiscal" no cartão (a regra de obrigar fica para quando pedirem);
--   • a coluna "Pago" de Serviços de terceiros é DERIVADA do cartão: o Financeiro leva o cartão a "Pago" e o serviço passa a "Pago" sozinho (não se grava nada no serviço);
--   • "Devolvido" pede motivo e libera o serviço para ser pedido de novo (o cartão devolvido fica como registro); o pedido ainda não analisado pode ser cancelado por quem pediu;
--   • os 5 pedidos que já estavam como demanda (4 Pendente e 1 Em Andamento, nenhum com anexo) são COPIADOS para o quadro com o MESMO id da demanda, então o serviço continua ligado a eles
--     (`terceiros_servicos.pagamento_demanda_id` passa a apontar para `terceiros_pagamentos.id`; o nome da coluna ficou, para não mexer em tabela de muitas telas).
-- Quem grava é SÓ o banco, pelas funções (nada de insert ou update direto no cartão): `terceiros_pagamento_pedir` (refeita), `terceiros_pagamento_mover` e `terceiros_pagamento_cancelar`.
-- Quem mexe nos cartões do quadro: quem tem a aba Financeiro e o Admin (`tem_alguma_aba`). Quem pede continua sendo quem pode mexer no serviço (a mesma regra de antes).
-- O dinheiro do cartão (`valor`) segue o modelo de `terceiros_servicos.valor_final`: a tabela é lida por quem entrou e a TELA só mostra o valor a quem tem a caixa "Ver valores".
-- Reverter: terceiros_pagamentos_kanban_reverter.sql. As demandas antigas NÃO são apagadas nem mexidas aqui (o cancelamento delas é um passo à parte, depois do deploy).

-- ── a tabela do cartão ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
create sequence if not exists public.terceiros_pagamento_seq;

create table if not exists public.terceiros_pagamentos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('PT-' || lpad(nextval('public.terceiros_pagamento_seq')::text, 5, '0')),
  status text not null default 'solicitado' check (status in ('solicitado', 'em_analise', 'programado', 'pago', 'devolvido', 'cancelado')),
  status_desde timestamptz not null default now(),
  prestador_id uuid,
  favorecido text not null,
  documento text,
  tipo text not null default 'servico' check (tipo in ('servico', 'material', 'frete', 'diaria', 'outro')),
  forma text not null default 'pix' check (forma in ('pix', 'boleto', 'transferencia', 'outro')),
  valor numeric(14, 2) not null check (valor > 0),
  vencimento date,
  dados_pagamento text,
  nota_fiscal text,
  observacao text,
  resumo jsonb not null default '[]'::jsonb,        -- os serviços do pedido, como estavam na hora de pedir (numero, tipo, ligação e valor): o cartão mostra sem juntar tabelas
  solicitante_id uuid,
  solicitante_nome text,
  programado_para date,
  pago_em date,
  pago_por text,
  motivo_retorno text,                              -- o motivo da devolução (ou do cancelamento)
  historico jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now(),
  criado_por text,
  atualizado_em timestamptz not null default now(),
  atualizado_por text
);
create index if not exists terceiros_pagamentos_status_idx on public.terceiros_pagamentos (status);
create index if not exists terceiros_pagamentos_prestador_idx on public.terceiros_pagamentos (prestador_id);

create table if not exists public.terceiros_pagamento_anexos (
  id uuid primary key default gen_random_uuid(),
  pagamento_id uuid not null references public.terceiros_pagamentos (id),
  nome text not null,
  url text not null,
  tipo text not null default 'outro' check (tipo in ('nota_fiscal', 'comprovante', 'outro')),
  criado_em timestamptz not null default now(),
  criado_por text
);
create index if not exists terceiros_pagamento_anexos_pag_idx on public.terceiros_pagamento_anexos (pagamento_id);

alter table public.terceiros_pagamentos enable row level security;
alter table public.terceiros_pagamento_anexos enable row level security;
drop policy if exists etapa17_logado on public.terceiros_pagamentos;
drop policy if exists etapa17_logado on public.terceiros_pagamento_anexos;
-- o cartão só se LÊ (quem grava são as funções); o anexo é gravado direto, como o da demanda avulsa, por quem entrou
create policy etapa17_logado on public.terceiros_pagamentos for select to authenticated using ((select public.esta_logado()));
create policy etapa17_logado on public.terceiros_pagamento_anexos for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()));
revoke all on public.terceiros_pagamentos from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.terceiros_pagamentos from authenticated;
revoke all on public.terceiros_pagamento_anexos from anon, public;
revoke all on sequence public.terceiros_pagamento_seq from anon, public, authenticated;

-- ── pedir o pagamento (refeita: agora abre o CARTÃO, não uma demanda avulsa) ──────────────────────────────────────────────────────────────────────────
-- Mesmas regras de antes (realizado, valor final, UM prestador, quem pode, sem pedido em andamento). O valor continua sendo a soma dos valores finais gravados: a tela nunca o manda.
-- Devolve `pagamento_id` e também `demanda_id` (o mesmo id), para a tela publicada antes desta mudança não quebrar na hora da troca.
create or replace function public.terceiros_pagamento_pedir(p_ids uuid[], p_pagamento jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  a jsonb := public.terceiros_ator(); p jsonb := coalesce(p_pagamento, '{}'::jsonb);
  ids uuid[]; achados int; r record; v_prest uuid; v_prest_nome text;
  v_total numeric := 0; v_n int := 0; v_resumo jsonb := '[]'::jsonb;
  v_fav text; v_doc text; v_tipo text; v_forma text; v_venc date; v_dados text; v_obs text; v_nf text;
  v_id uuid := gen_random_uuid(); v_valor_txt text;
begin
  if a is null then raise exception 'Só quem entrou no sistema pode pedir um pagamento.' using errcode = '42501'; end if;
  ids := array(select distinct x from unnest(coalesce(p_ids, '{}'::uuid[])) x);
  if coalesce(array_length(ids, 1), 0) = 0 then raise exception 'Escolha pelo menos um serviço.'; end if;
  if array_length(ids, 1) > 100 then raise exception 'Peça o pagamento de no máximo 100 serviços de uma vez.'; end if;

  v_fav := nullif(btrim(coalesce(p->>'favorecido', '')), '');
  if v_fav is null then raise exception 'Diga quem vai receber o pagamento (o favorecido).'; end if;
  v_doc := nullif(regexp_replace(coalesce(p->>'documento', ''), '\D', '', 'g'), '');
  if v_doc is not null and length(v_doc) not in (11, 14) then raise exception 'O CPF tem 11 números e o CNPJ tem 14.'; end if;
  v_tipo := coalesce(nullif(btrim(coalesce(p->>'tipo', '')), ''), 'servico');
  if v_tipo not in ('servico', 'material', 'frete', 'diaria', 'outro') then raise exception 'O tipo de custo não é válido.'; end if;
  v_forma := coalesce(nullif(btrim(coalesce(p->>'forma', '')), ''), 'pix');
  if v_forma not in ('pix', 'boleto', 'transferencia', 'outro') then raise exception 'A forma de pagamento não é válida.'; end if;
  begin
    v_venc := nullif(btrim(coalesce(p->>'vencimento', '')), '')::date;
  exception when others then
    raise exception 'O vencimento não é uma data válida.';
  end;
  if v_venc is not null and v_venc < date '2020-01-01' then raise exception 'O vencimento não é uma data válida.'; end if;
  v_dados := nullif(btrim(coalesce(p->>'dados_pagamento', '')), '');
  v_obs := nullif(btrim(coalesce(p->>'observacao', '')), '');
  v_nf := nullif(btrim(coalesce(p->>'nota_fiscal', '')), '');
  if v_nf is not null and length(v_nf) > 40 then raise exception 'O número da nota fiscal passou de 40 letras: confira.'; end if;

  perform 1 from public.terceiros_servicos where id = any(ids) order by id for update;
  select count(*) into achados from public.terceiros_servicos where id = any(ids);
  if achados <> array_length(ids, 1) then raise exception 'Algum serviço escolhido não foi encontrado. Atualize a tela.'; end if;

  for r in select s.id, s.numero, s.status, s.valor_final, s.prestador_id, s.solicitante_id, s.ordem_id, s.pagamento_demanda_id, s.ligacao_tipo, s.ligacao_id, s.ligacao_rotulo,
                  t.nome as tipo_nome, t.quem_marca_data,
                  (select g.status from public.terceiros_pagamentos g where g.id = s.pagamento_demanda_id) as pag_status
             from public.terceiros_servicos s join public.terceiros_tipos t on t.id = s.tipo_id where s.id = any(ids) order by s.numero loop
    if r.status <> 'realizado' then raise exception 'O serviço % ainda não foi dado como realizado: só se pede o pagamento do que foi feito.', r.numero; end if;
    if coalesce(r.valor_final, 0) <= 0 then raise exception 'O serviço % não tem valor final maior que zero: não há o que pagar.', r.numero; end if;
    if r.prestador_id is null then raise exception 'O serviço % não tem prestador.', r.numero; end if;
    if v_prest is null then v_prest := r.prestador_id;
    elsif v_prest <> r.prestador_id then raise exception 'Um pedido de pagamento é de um prestador só: separe os serviços de prestadores diferentes.'; end if;
    if not (public.terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id) or (r.ordem_id is not null and public.terceiros_pode_ordem(a))) then
      raise exception 'Serviço %: só quem pediu, a Adaptação (nos tipos dela), gerentes e Admin pedem o pagamento.', r.numero using errcode = '42501';
    end if;
    -- pedido em andamento (ou já pago) trava; cancelado e devolvido deixam pedir de novo
    if r.pagamento_demanda_id is not null and r.pag_status is not null and r.pag_status not in ('cancelado', 'devolvido') then
      raise exception 'O pagamento do serviço % já foi pedido ao Financeiro (o pedido está "%").', r.numero,
        case r.pag_status when 'solicitado' then 'solicitado' when 'em_analise' then 'em análise' when 'programado' then 'programado' when 'pago' then 'pago' else r.pag_status end;
    end if;
    v_total := v_total + r.valor_final; v_n := v_n + 1;
    v_resumo := v_resumo || jsonb_build_array(jsonb_build_object('id', r.id, 'numero', r.numero, 'tipo', r.tipo_nome, 'ligacao_tipo', r.ligacao_tipo, 'ligacao_id', r.ligacao_id,
                                                                  'ligacao_rotulo', r.ligacao_rotulo, 'valor', r.valor_final));
  end loop;
  v_total := round(v_total, 2);
  v_valor_txt := replace(to_char(v_total, 'FM999999990.00'), '.', ',');
  select p2.nome into v_prest_nome from public.terceiros_prestadores p2 where p2.id = v_prest;

  insert into public.terceiros_pagamentos (id, status, prestador_id, favorecido, documento, tipo, forma, valor, vencimento, dados_pagamento, nota_fiscal, observacao, resumo,
                                           solicitante_id, solicitante_nome, criado_por, atualizado_por, historico)
  values (v_id, 'solicitado', v_prest, v_fav, v_doc, v_tipo, v_forma, v_total, v_venc, v_dados, v_nf, v_obs, v_resumo,
          (a->>'id')::uuid, a->>'nome', a->>'autor', a->>'autor',
          jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', 'solicitado',
            'detalhe', 'Pagamento pedido: ' || v_n || ' serviço' || case when v_n > 1 then 's' else '' end || ', total R$ ' || v_valor_txt
                       || case when v_venc is not null then ', vence em ' || to_char(v_venc, 'DD/MM/YYYY') else '' end)));

  update public.terceiros_servicos s set
         pagamento_demanda_id = v_id, pagamento_pedido_em = now(), pagamento_pedido_por = a->>'autor', atualizado_em = now(), atualizado_por = a->>'autor',
         historico = s.historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', 'pagamento_pedido',
           'detalhe', 'Pagamento pedido ao Financeiro: ' || v_n || ' serviço' || case when v_n > 1 then 's' else '' end || ', total R$ ' || v_valor_txt
              || case when v_venc is not null then ', vence em ' || to_char(v_venc, 'DD/MM/YYYY') else '' end))
   where s.id = any(ids);

  return jsonb_build_object('pagamento_id', v_id, 'demanda_id', v_id, 'numero', (select g.numero from public.terceiros_pagamentos g where g.id = v_id), 'total', v_total, 'quantidade', v_n,
                            'servicos', coalesce((select jsonb_agg(to_jsonb(s) order by s.numero) from public.terceiros_servicos s where s.id = any(ids)), '[]'::jsonb));
end $function$;
revoke all on function public.terceiros_pagamento_pedir(uuid[], jsonb) from public, anon;
grant execute on function public.terceiros_pagamento_pedir(uuid[], jsonb) to authenticated;

-- ── mover o cartão (só o Financeiro e o Admin) ───────────────────────────────────────────────────────────────────────────────────────────────────
-- Confere a coluna de ONDE o cartão estava na tela (p_de): se outra pessoa mexeu antes, recusa (TP002) e a tela relê. Programado pede o dia; Pago leva o dia do pagamento (padrão: hoje, nunca no futuro);
-- Devolvido pede motivo (5 letras ou mais); reabrir um pago (Pago → Programado) também pede motivo. Cartão devolvido ou cancelado não anda mais: o pedido novo é outro cartão.
create or replace function public.terceiros_pagamento_mover(p_id uuid, p_de text, p_para text, p_dados jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  a jsonb := public.terceiros_ator(); d jsonb := coalesce(p_dados, '{}'::jsonb); g public.terceiros_pagamentos%rowtype;
  v_motivo text := nullif(btrim(coalesce(d->>'motivo', '')), ''); v_prog date; v_pago date; v_hoje date := (now() at time zone 'America/Sao_Paulo')::date; v_texto text; v_prox text[];
begin
  if a is null then raise exception 'Só quem entrou no sistema mexe no pagamento.' using errcode = '42501'; end if;
  if not (select public.tem_alguma_aba(array['financeiro'])) then raise exception 'Só o Financeiro e o Admin movem os pagamentos de terceiros.' using errcode = '42501'; end if;
  select * into g from public.terceiros_pagamentos where id = p_id for update;
  if not found then raise exception 'Este pagamento não foi encontrado. Atualize a tela.' using errcode = 'TP001'; end if;
  if g.status is distinct from p_de then raise exception 'Alguém mexeu neste pagamento antes de você: ele está em "%". Atualize a tela.', g.status using errcode = 'TP002'; end if;
  if p_para = g.status then raise exception 'O pagamento já está nesta coluna.'; end if;
  v_prox := case g.status when 'solicitado' then array['em_analise', 'programado', 'pago', 'devolvido']
                          when 'em_analise' then array['solicitado', 'programado', 'pago', 'devolvido']
                          when 'programado' then array['em_analise', 'pago', 'devolvido']
                          when 'pago' then array['programado']
                          else '{}'::text[] end;
  if not (p_para = any(v_prox)) then
    raise exception 'Este pagamento não pode ir de "%" para "%".', g.status, p_para using errcode = 'TP003';
  end if;

  if p_para = 'devolvido' and (v_motivo is null or length(v_motivo) < 5) then raise exception 'Diga o motivo da devolução (pelo menos 5 letras): quem pediu vai ler.' using errcode = 'TP004'; end if;
  if g.status = 'pago' and (v_motivo is null or length(v_motivo) < 5) then raise exception 'Para reabrir um pagamento já pago, diga o motivo (pelo menos 5 letras).' using errcode = 'TP004'; end if;
  if p_para = 'programado' then
    begin v_prog := nullif(btrim(coalesce(d->>'programado_para', '')), '')::date;
    exception when others then raise exception 'O dia programado não é uma data válida.' using errcode = 'TP005'; end;
    if g.status <> 'pago' then
      if v_prog is null then raise exception 'Diga em que dia o pagamento está programado.' using errcode = 'TP005'; end if;
      if v_prog < date '2020-01-01' then raise exception 'O dia programado não é uma data válida.' using errcode = 'TP005'; end if;
    end if;
  end if;
  if p_para = 'pago' then
    begin v_pago := coalesce(nullif(btrim(coalesce(d->>'pago_em', '')), '')::date, v_hoje);
    exception when others then raise exception 'O dia do pagamento não é uma data válida.' using errcode = 'TP005'; end;
    if v_pago > v_hoje then raise exception 'O dia do pagamento não pode estar no futuro.' using errcode = 'TP005'; end if;
    if v_pago < date '2020-01-01' then raise exception 'O dia do pagamento não é uma data válida.' using errcode = 'TP005'; end if;
  end if;

  v_texto := case p_para
    when 'em_analise' then 'Em análise no Financeiro'
    when 'solicitado' then 'Voltou para Solicitado'
    when 'programado' then case when g.status = 'pago' then 'Pagamento reaberto. Motivo: ' || v_motivo else 'Programado para ' || to_char(v_prog, 'DD/MM/YYYY') end
    when 'pago' then 'Pago em ' || to_char(v_pago, 'DD/MM/YYYY')
    when 'devolvido' then 'Devolvido a quem pediu. Motivo: ' || v_motivo end;

  update public.terceiros_pagamentos set
         status = p_para, status_desde = now(), atualizado_em = now(), atualizado_por = a->>'autor',
         programado_para = case when p_para = 'programado' and g.status <> 'pago' then v_prog when p_para in ('solicitado', 'em_analise') then null else programado_para end,
         pago_em = case when p_para = 'pago' then v_pago else null end,
         pago_por = case when p_para = 'pago' then a->>'autor' else null end,
         motivo_retorno = case when p_para = 'devolvido' then v_motivo else motivo_retorno end,
         historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', p_para, 'detalhe', v_texto))
   where id = p_id;

  -- o serviço fica sabendo no próprio histórico (a coluna "Pago" dele é derivada do cartão, então nada mais precisa ser gravado)
  if p_para in ('pago', 'devolvido') or g.status = 'pago' then
    update public.terceiros_servicos s set
           historico = s.historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', 'pagamento_' || p_para,
             'detalhe', case p_para when 'pago' then 'Pagamento feito pelo Financeiro (' || g.numero || ') em ' || to_char(v_pago, 'DD/MM/YYYY')
                                    when 'devolvido' then 'Pagamento devolvido pelo Financeiro (' || g.numero || '). Motivo: ' || v_motivo || '. Dá para pedir de novo.'
                                    else 'Pagamento reaberto pelo Financeiro (' || g.numero || '). Motivo: ' || v_motivo end))
     where s.pagamento_demanda_id = p_id;
  end if;
  return (select to_jsonb(x) from public.terceiros_pagamentos x where x.id = p_id);
end $function$;
revoke all on function public.terceiros_pagamento_mover(uuid, text, text, jsonb) from public, anon;
grant execute on function public.terceiros_pagamento_mover(uuid, text, text, jsonb) to authenticated;

-- ── cancelar o pedido (quem pediu, ou o Financeiro, enquanto ainda está em Solicitado) ─────────────────────────────────────────────────────────────
create or replace function public.terceiros_pagamento_cancelar(p_id uuid, p_motivo text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  a jsonb := public.terceiros_ator(); g public.terceiros_pagamentos%rowtype; v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if a is null then raise exception 'Só quem entrou no sistema cancela um pedido de pagamento.' using errcode = '42501'; end if;
  select * into g from public.terceiros_pagamentos where id = p_id for update;
  if not found then raise exception 'Este pagamento não foi encontrado. Atualize a tela.' using errcode = 'TP001'; end if;
  if not (g.solicitante_id = (a->>'id')::uuid or coalesce((a->>'diretoria')::boolean, false) or (select public.tem_alguma_aba(array['financeiro']))) then
    raise exception 'Só quem pediu, o Financeiro e a direção cancelam este pedido.' using errcode = '42501';
  end if;
  if g.status <> 'solicitado' then raise exception 'Só dá para cancelar o pedido que ainda está em "Solicitado" (agora está em "%"). Peça ao Financeiro para devolver.', g.status using errcode = 'TP002'; end if;
  if length(v_motivo) < 5 then raise exception 'Diga o motivo (pelo menos 5 letras).' using errcode = 'TP004'; end if;
  update public.terceiros_pagamentos set status = 'cancelado', status_desde = now(), motivo_retorno = v_motivo, atualizado_em = now(), atualizado_por = a->>'autor',
         historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', 'cancelado', 'detalhe', 'Pedido cancelado. Motivo: ' || v_motivo))
   where id = p_id;
  update public.terceiros_servicos s set
         historico = s.historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', 'pagamento_cancelado',
           'detalhe', 'Pedido de pagamento ' || g.numero || ' cancelado. Motivo: ' || v_motivo || '. Dá para pedir de novo.'))
   where s.pagamento_demanda_id = p_id;
  return (select to_jsonb(x) from public.terceiros_pagamentos x where x.id = p_id);
end $function$;
revoke all on function public.terceiros_pagamento_cancelar(uuid, text) from public, anon;
grant execute on function public.terceiros_pagamento_cancelar(uuid, text) to authenticated;

-- ── copiar os 5 pedidos que já estavam como demanda (mesmo id; só entram os que ainda não estão no quadro) ──────────────────────────────────────────
-- Pendente → Solicitado, Em Andamento → Em análise, Concluída → Pago (nenhuma estava concluída em 02/12/2026), Cancelada → Cancelado. O valor é o do próprio pedido de pagamento da demanda.
insert into public.terceiros_pagamentos (id, status, status_desde, prestador_id, favorecido, documento, tipo, forma, valor, vencimento, dados_pagamento, nota_fiscal, observacao, resumo,
                                         solicitante_id, solicitante_nome, criado_em, criado_por, atualizado_em, atualizado_por, historico)
select d.id,
       case when d.status ilike 'conclu%' then 'pago' when d.status ilike 'cancel%' then 'cancelado' when d.status ilike 'em andamento%' then 'em_analise' else 'solicitado' end,
       coalesce(d.atualizado_em, d.criado_em),
       (select s.prestador_id from public.terceiros_servicos s where s.pagamento_demanda_id = d.id order by s.numero limit 1),
       coalesce(nullif(btrim(d.pagamento_terceiro->>'favorecido'), ''), 'Favorecido não informado'),
       nullif(regexp_replace(coalesce(d.pagamento_terceiro->>'documento', ''), '\D', '', 'g'), ''),
       coalesce(nullif(d.pagamento_terceiro->>'tipo', ''), 'servico'),
       coalesce(nullif(d.pagamento_terceiro->>'forma', ''), 'pix'),
       greatest(coalesce((d.pagamento_terceiro->>'valor')::numeric, 0), 0.01),
       nullif(d.pagamento_terceiro->>'vencimento', '')::date,
       nullif(btrim(d.pagamento_terceiro->>'dados_pagamento'), ''),
       substring((regexp_match(coalesce(d.pagamento_terceiro->>'observacao', ''), '^NF ([^·]+)'))[1] from 1 for 40),
       nullif(btrim(d.pagamento_terceiro->>'observacao'), ''),
       coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'numero', s.numero, 'tipo', t.nome, 'ligacao_tipo', s.ligacao_tipo, 'ligacao_id', s.ligacao_id, 'ligacao_rotulo', s.ligacao_rotulo, 'valor', s.valor_final) order by s.numero)
                   from public.terceiros_servicos s join public.terceiros_tipos t on t.id = s.tipo_id where s.pagamento_demanda_id = d.id), '[]'::jsonb),
       (select u.id from public.auth_usuarios u where lower(u.email) = lower(d.criado_por) limit 1),
       d.criado_por_nome, d.criado_em, d.criado_por_nome, coalesce(d.atualizado_em, d.criado_em), d.criado_por_nome,
       jsonb_build_array(jsonb_build_object('em', d.criado_em, 'por', d.criado_por_nome, 'acao', 'solicitado', 'detalhe', 'Pedido copiado da demanda do Financeiro (aba Demandas) para este quadro.'))
  from public.demandas_avulsas d
 where d.origem = 'terceiros_servicos' and d.pagamento_terceiro is not null
   and exists (select 1 from public.terceiros_servicos s where s.pagamento_demanda_id = d.id)
   and not exists (select 1 from public.terceiros_pagamentos g where g.id = d.id)
 order by d.criado_em;

-- as colunas de pessoa do cartão acompanham o renome do usuário (ver "Pessoa é o ID do usuário" no CLAUDE.md)
select public.pessoa_aplicar_lote(array['terceiros_pagamentos', 'terceiros_pagamento_anexos']);
