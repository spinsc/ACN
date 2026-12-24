-- A rotina da recepção das notas pelo emissor (fatia F1, 23/12/2026). SÓ SE APLICA NO DIA DE LIGAR: depende de emissor_recebidas.sql já aplicado, da função de servidor
-- `emissor-recebidas` já publicada e dos tokens já criados como segredo. O molde é o do ponto da Secullum (ponto_secullum.sql): o banco chama a função de servidor com um
-- segredo próprio (`emissor_rotina_segredo`, que só o servidor lê); a "chave" do cabeçalho Authorization é a chave PÚBLICA do projeto, a mesma do navegador (não é segredo).
-- O agendamento está COMENTADO de propósito: ligar a rotina é uma decisão (a empresa precisa estar ligada na configuração, em emissor_empresas, para ela ler alguma coisa).
-- Horário: de hora em hora, das 7h às 20h de Brasília (10h às 23h em UTC), todos os dias. Para desligar: select cron.unschedule('emissor-recebidas');
-- APLICADO em 24/12/2026 SEM o agendamento (migração emissor_rotina_preparada_sem_agendar). No dia de ligar, basta rodar a linha cron.schedule do fim.
set local lock_timeout = '3s';

create extension if not exists pg_net with schema extensions;

create table if not exists public.emissor_rotina_segredo (
  id integer primary key check (id = 1),
  segredo text not null
);
insert into public.emissor_rotina_segredo (id, segredo) values (1, encode(extensions.gen_random_bytes(32), 'hex')) on conflict (id) do nothing;
alter table public.emissor_rotina_segredo enable row level security;
revoke all on public.emissor_rotina_segredo from anon, public, authenticated;

create or replace function public.emissor_disparar_rotina() returns bigint
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare seg text; pedido bigint;
begin
  select segredo into seg from public.emissor_rotina_segredo where id = 1;
  select net.http_post(
    url := 'https://qgemelnuqdilnggxmrdw.supabase.co/functions/v1/emissor-recebidas',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFnZW1lbG51cWRpbG5nZ3htcmR3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0ODMyNzQsImV4cCI6MjA5ODA1OTI3NH0.vX-BpSSubai0adZCn_pMQBNPCn4KHOSl91E_Dte8g5k', 'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFnZW1lbG51cWRpbG5nZ3htcmR3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0ODMyNzQsImV4cCI6MjA5ODA1OTI3NH0.vX-BpSSubai0adZCn_pMQBNPCn4KHOSl91E_Dte8g5k', 'x-emissor-rotina', seg),
    body := jsonb_build_object('acao', 'rodar', 'origem', 'rotina'),
    timeout_milliseconds := 130000
  ) into pedido;
  return pedido;
end $$;
revoke all on function public.emissor_disparar_rotina() from public, anon, authenticated;

-- select cron.schedule('emissor-recebidas', '7 10-23 * * *', 'select public.emissor_disparar_rotina()');
