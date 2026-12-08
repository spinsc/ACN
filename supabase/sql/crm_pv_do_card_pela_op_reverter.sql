-- Desfaz crm_pv_do_card_pela_op.sql: tira o gatilho e esvazia o PV só dos cards preenchidos pela migração que ainda têm o mesmo número.
-- A tabela crm_pv_preenchido_20261208 e as linhas de histórico ficam (nada se apaga).
set local lock_timeout = '3s';

drop trigger if exists oples_preencher_pv_do_card on public.oples;
drop function if exists public.oples_preencher_pv_do_card();

update public.crm_oportunidades c set numero_pv = null
  from public.crm_pv_preenchido_20261208 p
 where c.id = p.card_id and c.numero_pv = p.pv;
