-- Desfaz financeiro_titulos_p2.sql (Contas a pagar, P2, 10/12/2026). SÓ ANTES de haver título pago: a volta da regra da situação recusa a linha "pago".
-- Depois de rodar isto, rode de novo, de financeiro_titulos_p1.sql, as funções financeiro_titulos_sincronizar, financeiro_titulos_ler e financeiro_titulo_gravar (as da P1).
-- A alçada guardada e o histórico das aprovações nos títulos se perdem; o arquivo dos comprovantes fica no armazenamento, sem ligação.

drop function if exists public.financeiro_titulos_aprovar(jsonb);
drop function if exists public.financeiro_alcada_gravar(jsonb);
drop function if exists public.financeiro_alcada_ler();
drop function if exists public.financeiro_titulos_marcar_compras(text);
drop function if exists public.financeiro_titulos_travas(text[]);
drop function if exists public.financeiro_pode_aprovar(numeric);
drop function if exists public.financeiro_pode_liberar();
drop function if exists public.financeiro_reais(numeric);
drop function if exists public.financeiro_meu_poder();
drop table if exists public.financeiro_alcadas_pagamento;

drop policy if exists "acn-privado contas a pagar leitura" on storage.objects;
drop policy if exists "acn-privado contas a pagar envio" on storage.objects;

-- o pagamento da compra que a baixa marcou volta ao que era
update public.pcp_pedidos_faturamento
   set status_faturamento = case when recebimento_confirmado then 'liberado' else 'aguardando_recebimento' end, data_pagamento = null
 where pago_por_titulos_em is not null;
alter table public.pcp_pedidos_faturamento drop column if exists pago_por_titulos_em;

alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_pago_check;
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_aprovado_check;
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_situacao_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_situacao_check check (situacao in ('aberto', 'cancelado'));
alter table public.financeiro_titulos
  drop column if exists programado_para, drop column if exists programado_conta_id, drop column if exists programado_em, drop column if exists programado_por_id,
  drop column if exists aprovado_em, drop column if exists aprovado_por_id, drop column if exists aprovado_limite,
  drop column if exists trava_liberada_em, drop column if exists trava_liberada_por_id, drop column if exists trava_liberada_motivo, drop column if exists trava_liberada_assinatura,
  drop column if exists pago_em, drop column if exists pago_conta_id, drop column if exists valor_pago, drop column if exists juros, drop column if exists multa,
  drop column if exists desconto, drop column if exists comprovante, drop column if exists comprovante_nome, drop column if exists baixa_em, drop column if exists baixa_por_id;
