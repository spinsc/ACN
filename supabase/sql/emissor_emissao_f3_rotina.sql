-- A rotina da EMISSÃO DE TESTE pelo emissor (fatia F3, 23/12/2026). SÓ SE APLICA NO DIA DE LIGAR: depende de emissor_emissao_f3.sql e de emissor_recebidas_rotina.sql (que cria o segredo da rotina)
-- já aplicados, da função de servidor `emissor-emitir` já publicada e dos tokens de TESTE já criados como segredo. Mesmo molde da recepção: o banco chama a função de servidor com o segredo
-- `emissor_rotina_segredo` (só o servidor o lê); a "chave" do cabeçalho Authorization é a chave PÚBLICA do projeto, a mesma do navegador (não é segredo).
-- O agendamento está COMENTADO de propósito: ligar a rotina é uma decisão (e a empresa precisa estar com a emissão de teste ligada em emissor_empresas).
-- A rotina é a REDE DE SEGURANÇA do aviso do emissor (webhook): consulta o que ficou "processando" e envia o que alguém pediu. De minuto em minuto, MAS só quando há alguma emissão esperando:
-- a função abaixo confere isso no banco antes de chamar a função de servidor (sem nada esperando, não chama nada). Para desligar: select cron.unschedule('emissor-emitir');
-- APLICADO em 24/12/2026 SEM o agendamento (migração emissor_rotina_preparada_sem_agendar). No dia de ligar, basta rodar a linha cron.schedule do fim.
set local lock_timeout = '3s';

create extension if not exists pg_net with schema extensions;

create or replace function public.emissor_emissao_disparar_rotina() returns bigint
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare seg text; pedido bigint;
begin
  if not exists (select 1 from public.fiscal_emissoes e where e.situacao in ('pedida', 'processando')) then return null; end if;
  select segredo into seg from public.emissor_rotina_segredo where id = 1;
  select net.http_post(
    url := 'https://qgemelnuqdilnggxmrdw.supabase.co/functions/v1/emissor-emitir',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFnZW1lbG51cWRpbG5nZ3htcmR3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0ODMyNzQsImV4cCI6MjA5ODA1OTI3NH0.vX-BpSSubai0adZCn_pMQBNPCn4KHOSl91E_Dte8g5k', 'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFnZW1lbG51cWRpbG5nZ3htcmR3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0ODMyNzQsImV4cCI6MjA5ODA1OTI3NH0.vX-BpSSubai0adZCn_pMQBNPCn4KHOSl91E_Dte8g5k', 'x-emissor-rotina', seg),
    body := jsonb_build_object('acao', 'rodar', 'origem', 'rotina'),
    timeout_milliseconds := 130000
  ) into pedido;
  return pedido;
end $$;
revoke all on function public.emissor_emissao_disparar_rotina() from public, anon, authenticated;

-- select cron.schedule('emissor-emitir', '* * * * *', 'select public.emissor_emissao_disparar_rotina()');
