-- Desfaz ponto_horario_por_pessoa.sql. ATENÇÃO: apagar as colunas apaga os horários que o RH tiver cadastrado.
-- A visão volta ao desenho anterior (sem as duas colunas) ANTES de as colunas saírem.
set lock_timeout = '3s';

drop view if exists public.rh_funcionarios_basico;
create view public.rh_funcionarios_basico as
  select id, nome, email, usuario_id, cargo, departamento, ativo, status_presenca, tipo_colaborador, recebe_comissao, percentual_comissao, percentuais_por_tipo, incide_em
    from public.rh_funcionarios;
revoke all on public.rh_funcionarios_basico from anon, public, authenticated;
grant select on public.rh_funcionarios_basico to authenticated;   -- como estava: só quem entrou lê, ninguém escreve

alter table public.rh_funcionarios drop constraint if exists rh_funcionarios_jornada_confere;
alter table public.rh_funcionarios drop column if exists jornada_entrada;
alter table public.rh_funcionarios drop column if exists jornada_saida;
