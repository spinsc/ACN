-- 08/12/2026 (relato do Matheus Spinelli: "o PV 1838 sumiu, aparece só a OP").
-- Nada tinha sumido: o card existia, mas com o número do PV em branco — ele só era pedido ao "Enviar proposta", e o card que vai direto
-- de Estimativa a Empenhado (a OP nasce com o número digitado na Nova OP) nunca o recebia. Escolha do usuário: "Completar e automatizar".
--   1) gatilho: quando uma OP é ligada a um card SEM PV, o card recebe o número da OP (A1838.2612 -> 1838), se nenhum outro card o tem;
--   2) preenche os cards antigos nessa situação, só onde não há dúvida (um único PV nas OPs do card e nenhum outro card com ele).
-- Reverter: crm_pv_do_card_pela_op_reverter.sql
set local lock_timeout = '3s';

create or replace function public.oples_preencher_pv_do_card()
returns trigger language plpgsql security definer set search_path = public as $f$
declare
  v_pv text := lpad(substring(new.opl from '^[AD]([0-9]{3,4})\.[0-9]{4}'), 4, '0');
begin
  if v_pv is null or v_pv = '0000' then return new; end if;
  begin
    update public.crm_oportunidades c set numero_pv = v_pv
     where c.id = new.crm_oportunidade_id and coalesce(btrim(c.numero_pv), '') = ''
       and not exists (select 1 from public.crm_oportunidades x where x.id <> c.id and x.numero_pv = v_pv);
    if found then
      insert into public.crm_historico (oportunidade_id, tipo, conteudo, usuario_nome)
      values (new.crm_oportunidade_id, 'conversao_op', format('Número do PV %s preenchido pelo número da OP %s.', v_pv, new.opl),
              coalesce((select public.nome_do_usuario_atual()), 'Sistema'));
    end if;
  exception when others then
    -- o PV do card nunca pode impedir a OP de ser gravada
    raise warning 'PV do card não preenchido (OP %): %', new.opl, sqlerrm;
  end;
  return new;
end $f$;

revoke all on function public.oples_preencher_pv_do_card() from public, anon, authenticated;

drop trigger if exists oples_preencher_pv_do_card on public.oples;
create trigger oples_preencher_pv_do_card
  after insert or update of crm_oportunidade_id, opl on public.oples
  for each row when (new.crm_oportunidade_id is not null and new.excluida_em is null)
  execute function public.oples_preencher_pv_do_card();

-- Cards antigos: guarda o que foi preenchido (é o que o reverter usa); sem política = ninguém lê pelo sistema
create table if not exists public.crm_pv_preenchido_20261208 (
  card_id uuid primary key, pv text not null, opl text not null, preenchido_em timestamptz not null default now()
);
alter table public.crm_pv_preenchido_20261208 enable row level security;
revoke all on public.crm_pv_preenchido_20261208 from anon, authenticated;

with ops as (
  select o.crm_oportunidade_id as card, o.opl, lpad(substring(o.opl from '^[AD]0*([0-9]{3,4})\.'), 4, '0') as pv
    from public.oples o
   where o.excluida_em is null and o.status_geral <> 'Cancelado' and o.crm_oportunidade_id is not null
), g as (
  select c.id, count(distinct ops.pv) as n_pv, min(ops.pv) as pv, min(ops.opl) as opl
    from ops join public.crm_oportunidades c on c.id = ops.card
   where ops.pv is not null and ops.pv <> '0000' and coalesce(btrim(c.numero_pv), '') = ''
   group by c.id
), h as (
  select g.*, count(*) over (partition by g.pv) as iguais,
         exists (select 1 from public.crm_oportunidades x where x.id <> g.id and x.numero_pv = g.pv) as usado
    from g
)
insert into public.crm_pv_preenchido_20261208 (card_id, pv, opl)
select id, pv, opl from h where n_pv = 1 and iguais = 1 and not usado
on conflict (card_id) do nothing;

with feitos as (
  update public.crm_oportunidades c set numero_pv = p.pv
    from public.crm_pv_preenchido_20261208 p
   where c.id = p.card_id and coalesce(btrim(c.numero_pv), '') = ''
   returning c.id, p.pv, p.opl
)
insert into public.crm_historico (oportunidade_id, tipo, conteudo, usuario_nome)
select id, 'conversao_op', format('Número do PV %s preenchido pelo número da OP %s.', pv, opl), 'MATHEUS SPINELLI' from feitos;
