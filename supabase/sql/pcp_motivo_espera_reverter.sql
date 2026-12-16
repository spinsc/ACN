-- Desfaz pcp_motivo_espera.sql: tira o gatilho e a função. As colunas ficam (apagar coluna é apagar dado: CLAUDE.md, regra 5); a tela anterior não as lê.
set local lock_timeout = '3s';

drop trigger if exists oples_pcp_motivo_limpa on public.oples;
drop function if exists public.oples_limpar_motivo_pcp();
