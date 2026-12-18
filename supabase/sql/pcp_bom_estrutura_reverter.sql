-- Desfaz o PCP 3.4. ATENÇÃO: apaga o que foi guardado na coluna (CLAUDE.md, regra 5: só com o OK do usuário) e só pode rodar DEPOIS de
-- voltar o código, que grava nela (com o código no ar, salvar a lista no PCP falharia).
set local lock_timeout = '3s';
alter table public.oples drop column if exists bom_estrutura;
