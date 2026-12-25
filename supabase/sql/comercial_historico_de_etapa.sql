-- PLANO_COMERCIAL, Onda 6, item 6.3 (25/12/2026): a mudança de etapa do card vira UMA linha no histórico, com o autor certo.
-- Antes: o gatilho tg_crm_audit_estagio gravava o RESPONSÁVEL do card como autor, e a tela gravava uma segunda linha (com o motivo, o PV...). Em 90 dias: 147 linhas em dobro.
-- Agora: (1) o autor é quem está logado de verdade (com "(vendo como X)" no "Ver como"), ou "Sistema" quando é o banco que move;
--        (2) a linha que a tela grava à parte (sem etapa anterior) junta o texto dela na linha do gatilho e não é inserida.
-- Vale também para a tela antiga, que continua mandando as duas. Nenhuma linha existente é mudada. Reverter: comercial_historico_de_etapa_reverter.sql.

create or replace function public.fn_crm_audit_estagio()
 returns trigger
 language plpgsql
 set search_path to 'public'
as $function$
declare
  autor text;
  visto text;
begin
  if old.estagio_id is distinct from new.estagio_id then
    select a.nome into autor from public.auth_usuarios a where a.auth_id = auth.uid();
    if autor is not null then
      visto := public.nome_do_usuario_atual();   -- a pessoa vista no "Ver como"; a mesma de sempre fora dele
      if visto is not null and visto is distinct from autor then autor := autor || ' (vendo como ' || visto || ')'; end if;
    end if;
    insert into public.crm_historico (oportunidade_id, tipo, estagio_anterior, estagio_novo, usuario_nome)
    values (new.id, 'status_change',
      (select nome from public.crm_estagios_funil where id = old.estagio_id),
      (select nome from public.crm_estagios_funil where id = new.estagio_id),
      coalesce(autor, 'Sistema'));
  end if;
  return new;
end;
$function$;

create or replace function public.crm_historico_junta_etapa()
 returns trigger
 language plpgsql
 set search_path to 'public'
as $function$
declare
  alvo uuid;
begin
  -- só a linha que a tela grava à parte: mudança de etapa sem "etapa anterior"
  if new.tipo = 'status_change' and new.estagio_anterior is null and new.estagio_novo is not null then
    select h.id into alvo
      from public.crm_historico h
     where h.oportunidade_id = new.oportunidade_id and h.tipo = 'status_change' and h.estagio_anterior is not null
       and h.estagio_novo = new.estagio_novo and h.conteudo is null and h.criado_em > now() - interval '2 minutes'
     order by h.criado_em desc
     limit 1
       for update;
    if alvo is not null then
      update public.crm_historico set conteudo = new.conteudo where id = alvo;
      return null;   -- não insere a segunda linha
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function public.crm_historico_junta_etapa() from public, anon, authenticated;

drop trigger if exists crm_historico_junta_etapa on public.crm_historico;
create trigger crm_historico_junta_etapa before insert on public.crm_historico
  for each row execute function public.crm_historico_junta_etapa();
