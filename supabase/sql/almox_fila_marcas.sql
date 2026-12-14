-- Almoxarifado 6.1, fila leve (14/12/2026, escolha do Matheus). A tela do Almoxarifado (e a do Telecom) baixava todas as OPs da fila inteiras a cada 30 s, uns 700 KB
-- quase sempre iguais. Esta função devolve, para cada OP nas etapas pedidas, a impressão digital da linha inteira: a tela só baixa de novo as que mudaram.
-- Só leitura. Segurança de quem chama (invoker): valem as regras de acesso de oples (só quem entrou; OP excluída não aparece). Sem gatilho e sem coluna nova.
create or replace function public.almox_fila_marcas(p_status text[])
returns table (id uuid, marca text)
language sql
stable
security invoker
set search_path = public
as $$
  select o.id, md5(o::text) from public.oples o where o.status_geral = any (p_status)
$$;

revoke all on function public.almox_fila_marcas(text[]) from public, anon;
grant execute on function public.almox_fila_marcas(text[]) to authenticated;

comment on function public.almox_fila_marcas(text[]) is 'Almoxarifado: impressão digital das OPs da fila, para a tela baixar só o que mudou (14/12/2026).';
