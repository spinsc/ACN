-- Desfaz pcp_medicao.sql: tira o gatilho (a tela antiga volta a ser a única a gravar o tempo_pcp_horas). As colunas novas ficam, com o que foi medido; apagá-las só com o OK do usuário:
--   alter table public.oples drop column pcp_entrou_em, drop column pcp_pausa_horas, drop column pcp_horas_ate_kiting, drop column pcp_kiting_em, drop column pcp_horas_ate_producao, drop column pcp_producao_em;
drop trigger if exists oples_medir_pcp on public.oples;
drop function if exists public.oples_medir_pcp();
