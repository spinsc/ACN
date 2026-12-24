-- Desfaz pcp_pendencia_marcar.sql. Não mexe em dado: o que já foi marcado fica na coluna `oples.pendencias_kit`. Só voltar depois de a tela deixar de chamar a função (senão o botão falha).
drop function if exists public.op_pendencia_marcar(uuid, text, text, text);
