-- ORDEM: reverta ANTES as fatias que dependem desta (emissor_emissao_f3_reverter.sql e emissor_certificado_f2_reverter.sql, nesta ordem): a F2 usa emissor_empresas no Calendário e a F3 tem chave estrangeira para o perfil; apagar a base primeiro quebra o Calendário em tempo de execução.
-- Desfaz emissor_recebidas.sql, emissor_recebidas_ajustes.sql e emissor_recebidas_rotina.sql (23/12/2026). APAGA a espera das notas (emissor_documentos e o XML), a configuração e o histórico das rodadas:
-- só com o OK do usuário e, de preferência, antes de o sistema ter usado a recepção. Nenhuma nota de entrada guardada (fiscal_entradas) é mexida: a espera é só a fila de onde a tela as leva.
do $$ begin
  if exists (select 1 from cron.job where jobname = 'emissor-recebidas') then perform cron.unschedule('emissor-recebidas'); end if;
end $$;
drop function if exists public.emissor_disparar_rotina();
drop table if exists public.emissor_rotina_segredo;
drop function if exists public.emissor_marcar_trazidas(text[]);
drop function if exists public.emissor_empresa_gravar(jsonb);
drop function if exists public.emissor_pode_rodar();
drop function if exists public.emissor_registrar_leitura(text, text, boolean, text, bigint, text, integer);
drop function if exists public.emissor_registrar_tentativa_xml(text, text, text, text);
drop function if exists public.emissor_gravar_xml(text, text, text, text);
drop function if exists public.emissor_sem_xml(text, text, integer);
drop function if exists public.emissor_registrar_ciencia(text, text, text, boolean, text, boolean);
drop function if exists public.emissor_sem_ciencia(text, text, integer);
drop function if exists public.emissor_versao_avancar(text, text, bigint);
drop function if exists public.emissor_rodada_iniciar(text);
drop function if exists public.emissor_documentos_gravar(text, jsonb);
drop function if exists public.emissor_data_segura(text);
drop table if exists public.emissor_rodadas;
drop table if exists public.emissor_documentos_xml;
drop table if exists public.emissor_documentos;
drop table if exists public.emissor_empresas;
