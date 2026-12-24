-- Reverte a F3 do emissor (emissão de nota em TESTE; 23/12/2026). APAGA as emissões de teste guardadas (fiscal_emissoes e os corpos e respostas em fiscal_emissoes_valores):
-- só com o OK do usuário. Nenhuma nota de entrada, título ou cadastro depende delas (a F3 só grava nas próprias tabelas). A coluna emissor_empresas.emissao_teste FICA (como as colunas das outras fatias).
-- ORDEM: esta reversão vem ANTES da da F2 (emissor_certificado_f2_reverter.sql) e da F1 (emissor_recebidas_reverter.sql): a função emissor_empresa_gravar abaixo é devolvida ao texto da F2.
-- Se a rotina (emissor_emissao_f3_rotina.sql) foi agendada: select cron.unschedule('emissor-emitir'); e a função emissor_emissao_disparar_rotina abaixo também sai.
do $$ begin
  if exists (select 1 from cron.job where jobname = 'emissor-emitir') then perform cron.unschedule('emissor-emitir'); end if;
end $$;
drop function if exists public.emissor_emissao_disparar_rotina();
drop function if exists public.fiscal_emissao_encerrar(uuid, text);
drop function if exists public.fiscal_emissao_registrar(uuid, jsonb);
drop function if exists public.fiscal_emissao_por_ref(text);
drop function if exists public.fiscal_emissao_reservar_consultas(integer);
drop function if exists public.fiscal_emissao_reservar_envios(integer);
drop function if exists public.fiscal_emissao_pedir(jsonb);
drop function if exists public.fiscal_emissao_pode_emitir();
drop table if exists public.fiscal_emissoes_valores;
drop table if exists public.fiscal_emissoes;
-- emissor_empresa_gravar: devolva ao texto de emissor_certificado_f2.sql (a versão sem a chave emissao_teste). Reaplicar aquele arquivo (só a função) basta.
