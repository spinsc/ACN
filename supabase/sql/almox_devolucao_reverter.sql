-- Desfaz almox_devolucao.sql: volta a regra da medição para a de almox_medicao.sql (rode-o depois deste) e deixa de usar a tabela. A tabela e a coluna FICAM com o que foi
-- gravado (apagar dado só com pedido).
-- 1) \i supabase/sql/almox_medicao.sql   (recria a função oples_medir_almoxarifado sem o acumulado)
revoke insert on public.op_devolucoes from authenticated;
