-- Telecom (03/12/2026, pedido do usuário): marca "o atendimento em campo desta OS é do Telecom".
-- A OS do SAC não dizia de qual setor era o atendimento externo, então a aba Campo do Telecom não podia mostrá-la sem chutar. A marca é opcional: nula = ninguém marcou
-- (nenhuma OS existente foi mexida). Hoje só existe 'Telecom'; outro setor, se vier, acrescenta o valor no check.
-- Quem grava é a tela do SAC (Nova OS e o menu ⋯ da OS), pela política que a tabela já tem; coluna nova, sem gatilho, sem índice, sem política nova.
-- Reverter: alter table public.sac_ordens_servico drop column atendimento_setor;
set local lock_timeout = '3s';
alter table public.sac_ordens_servico add column if not exists atendimento_setor text;
alter table public.sac_ordens_servico drop constraint if exists sac_ordens_servico_atendimento_setor_check;
alter table public.sac_ordens_servico add constraint sac_ordens_servico_atendimento_setor_check check (atendimento_setor is null or atendimento_setor in ('Telecom'));
comment on column public.sac_ordens_servico.atendimento_setor is 'Setor que faz o atendimento em campo desta OS (hoje só ''Telecom''). Nulo = ninguém marcou.';
