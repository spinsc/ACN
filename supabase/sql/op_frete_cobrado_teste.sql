-- Teste do frete cobrado somado ao valor da OP (op_frete_cobrado.sql). Roda depois da migração; tudo é desfeito no fim (a exceção final desfaz).
-- O relatório volta na mensagem do erro: "TESTE OK (n conferências)" ou a primeira conferência que falhou.
do $$
declare
  op uuid; f1 uuid; f2 uuid; v record; n int := 0; logs int;
  procedure_ok boolean;
begin
  insert into public.oples (opl, status_geral, cliente_nome, somar_frete, fluxo_entrega)
  values ('ZZTESTE-FRETE.0001', 'Aguardando Liberacao Comercial', 'ZZTESTE cliente', true, 'envio_material') returning id into op;
  update public.oples set valor_total = 1000 where id = op;   -- o gatilho de desvio leva a oples_valores
  select * into v from public.oples_valores where op_id = op;
  if v.valor_total <> 1000 then raise exception 'FALHA 1: venda inicial %', v.valor_total; end if; n := n + 1;

  insert into public.pcp_fretes (descricao, direcao, status, vinculo_tipo, vinculo_id, valor_frete)
  values ('ZZTESTE frete 1', 'outbound', 'Cotação', 'opl', op, 100) returning id into f1;
  select * into v from public.oples_valores where op_id = op;
  if v.frete_cotado <> 100 or v.frete_cobrado <> 130 or v.valor_total <> 1130 or v.frete_markup_pct <> 30 then
    raise exception 'FALHA 2: cotado % cobrado % total % pct %', v.frete_cotado, v.frete_cobrado, v.valor_total, v.frete_markup_pct; end if; n := n + 1;

  update public.pcp_fretes set valor_frete = 200, status = 'Em Trânsito' where id = f1;   -- recotação
  select * into v from public.oples_valores where op_id = op;
  if v.frete_cobrado <> 260 or v.valor_total <> 1260 then raise exception 'FALHA 3: cobrado % total %', v.frete_cobrado, v.valor_total; end if; n := n + 1;

  insert into public.pcp_fretes (descricao, direcao, status, vinculo_tipo, vinculo_id, valor_frete)
  values ('ZZTESTE frete 2 (remessa)', 'outbound', 'Cotação', 'opl', op, 50) returning id into f2;
  select * into v from public.oples_valores where op_id = op;
  if v.frete_cotado <> 250 or v.frete_cobrado <> 325 or v.valor_total <> 1325 then raise exception 'FALHA 4: cotado % cobrado % total %', v.frete_cotado, v.frete_cobrado, v.valor_total; end if; n := n + 1;

  update public.pcp_fretes set status = 'Cancelado' where id = f2;
  select * into v from public.oples_valores where op_id = op;
  if v.frete_cobrado <> 260 or v.valor_total <> 1260 then raise exception 'FALHA 5: cobrado % total %', v.frete_cobrado, v.valor_total; end if; n := n + 1;

  insert into public.pcp_fretes (descricao, direcao, status, vinculo_tipo, vinculo_id, valor_frete)
  values ('ZZTESTE frete de compra (inbound não conta)', 'inbound', 'Cotação', 'opl', op, 999);
  select * into v from public.oples_valores where op_id = op;
  if v.frete_cobrado <> 260 then raise exception 'FALHA 6: inbound entrou: %', v.frete_cobrado; end if; n := n + 1;

  update public.oples set somar_frete = false where id = op;
  select * into v from public.oples_valores where op_id = op;
  if v.frete_cobrado <> 0 or v.valor_total <> 1000 or v.frete_cotado <> 200 then raise exception 'FALHA 7: cobrado % total % cotado %', v.frete_cobrado, v.valor_total, v.frete_cotado; end if; n := n + 1;

  update public.configuracoes_sistema set valor = '40' where chave = 'frete_markup_pct';
  update public.oples set somar_frete = true where id = op;
  select * into v from public.oples_valores where op_id = op;
  -- o percentual da OP ficou congelado em 30 na primeira soma
  if v.frete_cobrado <> 260 or v.valor_total <> 1260 or v.frete_markup_pct <> 30 then raise exception 'FALHA 8: cobrado % total % pct %', v.frete_cobrado, v.valor_total, v.frete_markup_pct; end if; n := n + 1;

  update public.configuracoes_sistema set valor = 'abc' where chave = 'frete_markup_pct';
  if public.frete_markup_pct_atual() <> 30 then raise exception 'FALHA 9: texto ilegível não voltou a 30'; end if; n := n + 1;

  update public.oples set numero_nf = '999999' where id = op;
  update public.pcp_fretes set valor_frete = 500 where id = f1;
  select * into v from public.oples_valores where op_id = op;
  if v.frete_cobrado <> 260 or v.valor_total <> 1260 then raise exception 'FALHA 10: mudou depois da nota: cobrado % total %', v.frete_cobrado, v.valor_total; end if; n := n + 1;

  select count(*) into logs from public.logs_movimentacao_opl where opl_id = op and setor = 'Logística' and evento ilike 'Frete%';
  if logs < 5 then raise exception 'FALHA 11: histórico com % linhas', logs; end if; n := n + 1;
  if exists (select 1 from public.logs_movimentacao_opl where opl_id = op and evento ~ '\d{3}') then raise exception 'FALHA 12: histórico com número de dinheiro'; end if; n := n + 1;

  -- OP sem resposta (nula): frete não soma
  insert into public.oples (opl, status_geral) values ('ZZTESTE-FRETE.0002', 'Aguardando Cotacao Frete') returning id into op;
  insert into public.pcp_fretes (descricao, direcao, status, vinculo_tipo, vinculo_id, valor_frete) values ('ZZTESTE frete 3', 'outbound', 'Cotação', 'op_os', op, 80);
  select * into v from public.oples_valores where op_id = op;
  if v.frete_cotado <> 80 or v.frete_cobrado <> 0 or v.valor_total is not null then raise exception 'FALHA 13: cotado % cobrado % total %', v.frete_cotado, v.frete_cobrado, v.valor_total; end if; n := n + 1;

  -- a correção do resumo recusa quem não entrou
  begin
    perform public.op_valores_faturamento_gravar(op, 10, 0, false, null);
    raise exception 'FALHA 14: gravou sem estar logado';
  exception when sqlstate 'LF000' then n := n + 1;
  end;

  raise exception 'TESTE OK (% conferências)', n;
end $$;
