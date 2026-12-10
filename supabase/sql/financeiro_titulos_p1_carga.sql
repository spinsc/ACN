-- Carga da P1 de Contas a pagar (10/12/2026): gera os títulos das notas de entrada que JÁ estavam guardadas (as novas geram sozinhas, pelos gatilhos).
-- Só CRIA linhas na tabela nova `financeiro_titulos`: nenhuma nota, parcela ou pagamento de compra é mexido. Rodar de novo não repete título (o acerto é o mesmo dos gatilhos).
-- O teste (financeiro_titulos_p1_teste.sql) gasta números TP- com os títulos inventados; com a tabela vazia, a sequência volta ao 1 antes da carga.
do $$
declare k text; r jsonb; v_criados int := 0; v_notas int := 0;
begin
  if not exists (select 1 from public.financeiro_titulos) then
    perform setval('public.financeiro_titulos_seq', 1, false);
  end if;
  for k in select chave from public.fiscal_entradas order by emissao_dia, numero, chave loop
    r := public.financeiro_titulos_sincronizar(k);
    v_notas := v_notas + 1;
    v_criados := v_criados + coalesce((r ->> 'criados')::int, 0);
  end loop;
  raise notice 'notas: %, títulos criados: %', v_notas, v_criados;
end $$;
