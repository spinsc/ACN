-- Ponto: horário de entrada e saída DIFERENTE DO PADRÃO por colaborador (pedido do RH, levado pelo usuário em 30/11/2026).
--
-- Por quê: o Relógio Ponto tratava todo CLT da Detech com o mesmo expediente. A estagiária que entra à tarde aparecia de manhã como "Falta" / "Ainda não bateu"
-- (a Secullum escreve a marca FALTA no dia corrente até a pessoa bater; achado no dado real de 30/11/2026). Com o horário próprio o sistema sabe que ainda não é a hora dela.
--
-- O que muda (nenhum dado existente é alterado):
--   1) rh_funcionarios.jornada_entrada e jornada_saida (time, nulas): nulas = vale o padrão do sistema (08:00 às 17:48, no código). Só valem as duas juntas, saída depois da entrada.
--   2) a visão rh_funcionarios_basico ganha as duas colunas NO FIM (a tela Ponto da equipe, que lê pela visão, precisa do horário de cada pessoa). Só leitura, como já era.
-- Para desfazer: ponto_horario_por_pessoa_reverter.sql.

set lock_timeout = '3s';

alter table public.rh_funcionarios add column if not exists jornada_entrada time without time zone;
alter table public.rh_funcionarios add column if not exists jornada_saida time without time zone;

alter table public.rh_funcionarios drop constraint if exists rh_funcionarios_jornada_confere;
alter table public.rh_funcionarios add constraint rh_funcionarios_jornada_confere
  check ((jornada_entrada is null and jornada_saida is null) or (jornada_entrada is not null and jornada_saida is not null and jornada_saida > jornada_entrada));

create or replace view public.rh_funcionarios_basico as
  select id, nome, email, usuario_id, cargo, departamento, ativo, status_presenca, tipo_colaborador, recebe_comissao, percentual_comissao, percentuais_por_tipo, incide_em,
         jornada_entrada, jornada_saida
    from public.rh_funcionarios;
