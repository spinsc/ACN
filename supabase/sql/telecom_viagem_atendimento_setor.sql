-- Telecom (03/12/2026, pedido do usuário): marca "esta viagem é um atendimento do Telecom".
-- A aba Campo do Telecom lista as viagens que levam OP ou OS do Telecom; a visita avulsa (viagem sem OP nem OS) não tinha como ser reconhecida como do Telecom sem chutar.
-- A marca é opcional: nula = ninguém marcou (nenhuma viagem existente foi mexida). Hoje só existe 'Telecom'; outro setor, se vier, acrescenta o valor no check.
-- Quem grava é a tela de Viagens (caixa "Atendimento do Telecom" e o botão "Nova visita avulsa" do Campo), pela política que a tabela já tem; coluna nova, sem gatilho, sem índice, sem política nova.
-- Reverter: alter table public.viagens drop column atendimento_setor;
set local lock_timeout = '3s';
alter table public.viagens add column if not exists atendimento_setor text;
alter table public.viagens drop constraint if exists viagens_atendimento_setor_check;
alter table public.viagens add constraint viagens_atendimento_setor_check check (atendimento_setor is null or atendimento_setor in ('Telecom'));
comment on column public.viagens.atendimento_setor is 'Setor dono do atendimento em campo desta viagem (hoje só ''Telecom''). Nulo = ninguém marcou.';
