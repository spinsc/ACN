-- Desfaz comercial_historico_de_etapa.sql: volta o gatilho antigo (autor = responsável do card) e tira o que junta as linhas. Nenhuma linha é mudada.
drop trigger if exists crm_historico_junta_etapa on public.crm_historico;
drop function if exists public.crm_historico_junta_etapa();

create or replace function public.fn_crm_audit_estagio()
 returns trigger
 language plpgsql
as $function$
BEGIN
  IF OLD.estagio_id IS DISTINCT FROM NEW.estagio_id THEN
    INSERT INTO crm_historico
      (oportunidade_id, tipo, estagio_anterior, estagio_novo, usuario_nome)
    VALUES (
      NEW.id,
      'status_change',
      (SELECT nome FROM crm_estagios_funil WHERE id = OLD.estagio_id),
      (SELECT nome FROM crm_estagios_funil WHERE id = NEW.estagio_id),
      NEW.responsavel_nome
    );
  END IF;
  RETURN NEW;
END;
$function$;
