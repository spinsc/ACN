-- Desliga a proteção ligada em 08/12/2026: volta a função pessoa_sincronizar como estava antes (o nome digitado fica
-- como foi escrito; só o ID é achado). Não regrava nada.
set local lock_timeout = '5s';

create or replace function public.pessoa_sincronizar(p_ins boolean, p_old_txt text, p_new_txt text, p_old_id uuid, p_new_id uuid, p_kind text)
 returns table(txt text, pid uuid)
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare r uuid; c uuid;
begin
  txt := p_new_txt; pid := p_new_id;
  if not p_ins and p_new_txt is not distinct from p_old_txt and p_new_id is not distinct from p_old_id then return next; return; end if;
  if not p_ins and p_new_txt is not distinct from p_old_txt then
    c := public.pessoa_canonica(p_new_id);
    if c is not null then
      pid := c;
      if p_kind = 'nome' and p_new_txt is not null then txt := public.pessoa_nome(c); end if;
    else
      pid := public.pessoa_id_por_texto(p_new_txt);
    end if;
    return next; return;
  end if;
  if p_new_txt is not null and btrim(p_new_txt) <> '' then
    r := public.pessoa_id_por_texto(p_new_txt);
    if r is not null then pid := r;
    elsif p_new_id is not null and (p_ins or p_new_id is distinct from p_old_id) and public.pessoa_canonica(p_new_id) is not null then pid := public.pessoa_canonica(p_new_id);
    else pid := null; end if;
  else
    c := public.pessoa_canonica(p_new_id);
    if c is not null then
      pid := c;
      if p_kind = 'nome' then txt := public.pessoa_nome(c); end if;
    else
      pid := null;
    end if;
  end if;
  return next;
end $function$;
