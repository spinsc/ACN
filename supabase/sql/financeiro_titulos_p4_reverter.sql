-- Desfaz financeiro_titulos_p4.sql (P4 das contas a pagar, 11/12/2026). SÓ antes de o Financeiro usar a P4: recusa se houver título das origens novas além dos que a
-- própria P4 criou ao passar os pedidos programados (e esses, só se ninguém mexeu neles). Os pedidos que a P4 passou voltam a "Programado", com o dia que tinham.
-- As funções voltam EXATAMENTE ao texto que estava no banco antes da P4 (guardado em financeiro_p4_funcoes_antes no momento da migração).
do $$
begin
  if not exists (select 1 from public.financeiro_p4_funcoes_antes) then
    raise exception 'Não há a cópia das funções de antes da P4: este arquivo não desfaz.';
  end if;
  if exists (select 1 from public.financeiro_titulos where origem in ('cte_parcela', 'cte_sem_parcela', 'cte_dividida', 'viagem_verba')) then
    raise exception 'Já há título de conhecimento de frete ou de verba de viagem: este arquivo não desfaz (perderia dados).';
  end if;
  if exists (select 1 from public.financeiro_titulos t where t.origem = 'terceiro'
              and (t.situacao <> 'aberto' or t.programado_para is not null or t.ajustado_em is not null or jsonb_array_length(t.historico) <> 1
                   or coalesce((t.historico -> 0 ->> 'migracao_p4')::boolean, false) is false)) then
    raise exception 'Já há título de pagamento de terceiro aceito, programado, pago ou mexido depois da P4: este arquivo não desfaz (perderia dados).';
  end if;
  if exists (select 1 from public.terceiros_pagamentos g where g.status = 'aceito'
              and not exists (select 1 from public.financeiro_titulos t where t.id = g.titulo_id and coalesce((t.historico -> 0 ->> 'migracao_p4')::boolean, false))) then
    raise exception 'Há pedido de terceiro aceito depois da P4: este arquivo não desfaz.';
  end if;
end $$;

-- os pedidos que a P4 passou voltam a "Programado", com o dia de antes; os títulos criados por ela saem (ninguém mexeu neles, conferido acima)
update public.terceiros_pagamentos g
   set status = 'programado', status_desde = now(), programado_para = nullif(t.historico -> 0 ->> 'programado_antes', '')::date, titulo_id = null, titulo_numero = null,
       atualizado_em = now(), atualizado_por = 'MATHEUS SPINELLI',
       historico = g.historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', 'MATHEUS SPINELLI', 'acao', 'programado',
         'detalhe', 'Voltou das Contas a pagar para o quadro (a P4 foi desfeita): o título ' || t.numero || ' saiu.'))
  from public.financeiro_titulos t
 where t.id = g.titulo_id and t.origem = 'terceiro';
delete from public.financeiro_titulos where origem = 'terceiro';

drop trigger if exists financeiro_titulos_pedido_de_terceiro on public.financeiro_titulos;
drop trigger if exists financeiro_titulos_viagem on public.viagens;
drop trigger if exists financeiro_titulos_cte on public.fiscal_ctes;
drop trigger if exists financeiro_titulos_cte_valor on public.fiscal_ctes_valores;
drop trigger if exists financeiro_titulos_cte_parcela on public.fiscal_ctes_parcelas;
drop trigger if exists financeiro_titulos_cte_evento on public.fiscal_ctes_eventos;

-- as funções refeitas voltam ao texto de antes
do $$
declare f record;
begin
  for f in select nome, definicao from public.financeiro_p4_funcoes_antes loop
    execute f.definicao;
  end loop;
end $$;

drop function if exists public.financeiro_titulos_para_o_pedido_de_terceiro();
drop function if exists public.financeiro_titulos_viagem_gatilho();
drop function if exists public.financeiro_titulos_sincronizar_viagem(uuid, boolean);
drop function if exists public.viagem_titulos_da_verba(uuid);
drop function if exists public.financeiro_titulos_do_cte();
drop function if exists public.financeiro_titulos_sincronizar_cte(text);
drop function if exists public.financeiro_titulos_motivo_do_cte(text);

-- as parcelas do CT-e: a tabela sai só se estiver vazia (o XML guardado continua tendo as parcelas)
do $$
begin
  if not exists (select 1 from public.fiscal_ctes_parcelas) then
    drop table public.fiscal_ctes_parcelas;
    drop function if exists public.financeiro_dia_ou_nulo(text);
  else
    raise notice 'fiscal_ctes_parcelas tem linhas: a tabela ficou (sem gatilho). Apague à mão se quiser.';
  end if;
end $$;

drop index if exists public.terceiros_pagamentos_titulo_uk;
alter table public.terceiros_pagamentos drop column if exists titulo_numero;
alter table public.terceiros_pagamentos drop column if exists titulo_id;
alter table public.terceiros_pagamentos drop constraint if exists terceiros_pagamentos_status_check;
alter table public.terceiros_pagamentos add constraint terceiros_pagamentos_status_check check (status = any (array['solicitado', 'em_analise', 'programado', 'pago', 'devolvido', 'cancelado']));

alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_origem_check check (origem = any (array['nota_parcela', 'nota_sem_parcela', 'nota_dividida', 'avulso', 'conta_fixa']));
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_cancelado_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_cancelado_origem_check check (cancelado_origem = any (array['pessoa', 'nota', 'troca']));

drop table if exists public.financeiro_p4_funcoes_antes;
