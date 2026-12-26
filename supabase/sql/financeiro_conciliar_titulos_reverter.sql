-- Desfaz o financeiro_conciliar_titulos.sql. As colunas pago_sem_aprovacao, pago_pelo_extrato e gerou_baixa FICAM (guardam o que foi feito; apagar coluna só com pedido).
-- A trava de "título pago tem comprovante" também fica aceitando pago_pelo_extrato: voltar a anterior só se NENHUM título tiver sido baixado pelo extrato.
drop function if exists public.financeiro_conciliar(jsonb);
drop trigger if exists financeiro_titulos_sem_aprovacao_limpa on public.financeiro_titulos;
drop function if exists public.financeiro_titulos_sem_aprovacao_limpa();
drop trigger if exists financeiro_receber_estorno_solta_extrato on public.financeiro_receber_baixas;
drop function if exists public.financeiro_receber_estorno_solta_extrato();

do $p$
declare
  d text; i int; alvos text[]; novos text[];
begin
  d := pg_get_functiondef('public.financeiro_titulo_gravar(jsonb)'::regprocedure);
  alvos := array[
    $a$if t.aprovado_em is null and coalesce(current_setting('financeiro.pelo_extrato', true), '') <> t.id::text then raise exception 'Este título ainda não foi aprovado$a$,
    $a$if v_comp not like 'privado:contas-a-pagar/' || t.id::text || '/%' and coalesce(current_setting('financeiro.pelo_extrato', true), '') <> t.id::text then$a$,
    $a$comprovante = nullif(v_comp, ''), comprovante_nome = case when v_comp = '' then null else coalesce(v_comp_nome, 'comprovante') end, pago_pelo_extrato = (coalesce(current_setting('financeiro.pelo_extrato', true), '') = t.id::text),$a$,
    $a$'texto', 'Pago em ' || to_char(v_d, fmt) || case when coalesce(current_setting('financeiro.pelo_extrato', true), '') = t.id::text then ' (pelo extrato)' else '' end || ' na conta '$a$];
  novos := array[
    $n$if t.aprovado_em is null then raise exception 'Este título ainda não foi aprovado$n$,
    $n$if v_comp not like 'privado:contas-a-pagar/' || t.id::text || '/%' then$n$,
    $n$comprovante = v_comp, comprovante_nome = coalesce(v_comp_nome, 'comprovante'),$n$,
    $n$'texto', 'Pago em ' || to_char(v_d, fmt) || ' na conta '$n$];
  for i in 1 .. array_length(alvos, 1) loop d := replace(d, alvos[i], novos[i]); end loop;
  execute d;
  d := pg_get_functiondef('public.financeiro_titulos_ler(uuid[])'::regprocedure);
  d := replace(d, $a$, 'pago_sem_aprovacao', t.pago_sem_aprovacao, 'pago_pelo_extrato', t.pago_pelo_extrato$a$, '');
  execute d;
end
$p$;
