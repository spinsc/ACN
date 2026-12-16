-- Desfaz cartoes_c2.sql. Só ANTES de haver fatura fechada (título 'cartao_fatura') ou gasto com estorno: senão recusa.
-- A função compra_pagamento_gravar volta à da fatia C1: rode em seguida o trecho dela em cartoes_c1.sql (create or replace function public.compra_pagamento_gravar).
-- Os títulos de nota cancelados pelo cartão voltam a aberto antes de tirar as regras.
set local lock_timeout = '3s';
do $$ begin
  if exists (select 1 from public.financeiro_titulos where origem = 'cartao_fatura') then raise exception 'Há fatura fechada: não dá para desfazer sem perder o título.'; end if;
  if exists (select 1 from public.compras_pagamentos_valores where valor < 0) then raise exception 'Há estorno lançado: não dá para desfazer.'; end if;
end $$;
drop trigger if exists cartao_fatura_paga on public.financeiro_titulos;
drop trigger if exists cartao_titulo_guarda on public.financeiro_titulos;
drop trigger if exists cartao_sincroniza_nota_ligada on public.compras_entregas_notas;
drop trigger if exists cartao_sincroniza_pagamento on public.compras_pagamentos;
drop trigger if exists cartao_fatura_fechada_parcelas on public.compras_pagamentos_parcelas;
drop trigger if exists cartao_fatura_fechada_pagamentos on public.compras_pagamentos;
update public.financeiro_titulos set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null where cancelado_origem = 'cartao';
drop function if exists public.cartao_fatura_paga();
drop function if exists public.cartao_marcar_pedido(uuid, date);
drop function if exists public.cartao_titulo_guarda();
drop function if exists public.cartao_gatilho_das_notas();
drop function if exists public.cartao_sincronizar_nota(text);
drop function if exists public.cartao_nota_coberta(text);
drop function if exists public.cartao_pagou(uuid, uuid);
drop function if exists public.cartao_fatura_fechar(uuid, date);
drop function if exists public.cartao_protege_fatura_fechada();
drop function if exists public.cartao_fatura_fechada(uuid, date);
alter table public.financeiro_titulos drop constraint financeiro_titulos_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_origem_check
  check (origem = any (array['nota_parcela', 'nota_sem_parcela', 'nota_dividida', 'avulso', 'conta_fixa', 'terceiro', 'cte_parcela', 'cte_sem_parcela', 'cte_dividida', 'viagem_verba']));
alter table public.financeiro_titulos drop constraint financeiro_titulos_cancelado_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_cancelado_origem_check check (cancelado_origem = any (array['pessoa', 'nota', 'troca', 'cte', 'viagem']));
alter table public.compras_pagamentos drop column if exists rateio;
alter table public.compras_pagamentos drop column if exists estorno;
