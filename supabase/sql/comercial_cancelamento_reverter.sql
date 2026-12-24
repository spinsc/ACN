-- Desfaz comercial_cancelamento.sql. As funções saem; as colunas ficam (vazias ou com o histórico de um pedido em aberto) e só se apagam com o OK do usuário.
-- Antes de rodar: responder os pedidos em aberto (select opl from oples where cancel_pedido_em is not null and status_geral <> 'Cancelado') e publicar o código sem a tela.
drop trigger if exists oples_cancel_pendente_nao_fatura on public.oples;
drop function if exists public.oples_cancel_pendente_nao_fatura();
drop function if exists public.op_retirar_cancelamento(uuid[], text);
drop function if exists public.op_negar_cancelamento(uuid, text);
drop function if exists public.op_cancelar_venda(uuid, text, text);
drop function if exists public.op_cancelar_conferir(uuid);
drop function if exists public.op_pedir_cancelamento(uuid[], text);
drop function if exists public.op_pode_pedir_cancelamento(uuid);
drop function if exists public.op_cancelamento_autor();
drop function if exists public.op_eh_gerente();
