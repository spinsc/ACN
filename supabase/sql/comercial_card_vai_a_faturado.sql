-- Comercial: o card vai sozinho a "Faturado" quando a última OP dele é entregue (27/12/2026, decisão do Matheus: "mover os 37 e automatizar").
--
-- Por quê: a passagem era só à mão, e em 27/12 havia 37 cards em "Empenhado" com todas as OPs já faturadas e entregues, somados pelo CRM como
-- "aguardando faturamento".
--
-- A regra é a mesma da porta da tela (CrmTab, porta 'faturado'): há OP viva e todas as vivas estão em "Faturado" (nota emitida e entrega
-- confirmada); a OP cancelada não segura nem conta. O card ligado a uma licitação espera também as OPs dela. Só move de "Empenhado" (tipo
-- 'ganho'), nunca volta um card, e nunca impede a OP de andar: qualquer falha vira só um aviso no registro do banco.
-- O histórico do card sai do gatilho de sempre (tg_crm_audit_estagio), em nome de quem confirmou a entrega.
-- Gatilho com poder de dono porque quem confirma a entrega (Fiscal, por exemplo) pode não ter a aba do CRM.

create or replace function public.oples_card_vai_a_faturado()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  r record;
begin
  begin
    for r in
      select c.id, c.licitacao_processo_id, e.funil
        from public.crm_oportunidades c
        join public.crm_estagios_funil e on e.id = c.estagio_id and e.tipo = 'ganho'
       where c.id = new.crm_oportunidade_id
          or (new.licitacao_id is not null and c.licitacao_processo_id = new.licitacao_id)
       order by c.id
    loop
      -- duas unidades da mesma venda entregues ao mesmo tempo: uma de cada vez, para a segunda enxergar a primeira
      perform pg_advisory_xact_lock(hashtextextended('card_faturado:' || r.id::text, 0));
      if exists (select 1 from public.oples o
                  where o.crm_oportunidade_id = r.id and o.excluida_em is null and o.status_geral = 'Faturado')
         and not exists (select 1 from public.oples o
                          where (o.crm_oportunidade_id = r.id or (r.licitacao_processo_id is not null and o.licitacao_id = r.licitacao_processo_id))
                            and o.excluida_em is null and coalesce(o.status_geral, '') not in ('Faturado', 'Cancelado'))
      then
        update public.crm_oportunidades c
           set estagio_id = (select s.id from public.crm_estagios_funil s where s.funil = r.funil and s.tipo = 'faturado' order by s.ordem limit 1),
               atualizado_em = now()
         where c.id = r.id
           and exists (select 1 from public.crm_estagios_funil s where s.funil = r.funil and s.tipo = 'faturado')
           and exists (select 1 from public.crm_estagios_funil s where s.id = c.estagio_id and s.tipo = 'ganho');
      end if;
    end loop;
  exception when others then
    raise warning 'oples_card_vai_a_faturado (OP %): %', new.opl, sqlerrm;
  end;
  return new;
end $$;

revoke all on function public.oples_card_vai_a_faturado() from public, anon, authenticated;

drop trigger if exists oples_card_vai_a_faturado on public.oples;
create trigger oples_card_vai_a_faturado
  after update of status_geral, crm_oportunidade_id on public.oples
  for each row
  when (new.status_geral in ('Faturado', 'Cancelado')
        and (old.status_geral is distinct from new.status_geral or old.crm_oportunidade_id is distinct from new.crm_oportunidade_id)
        and (new.crm_oportunidade_id is not null or new.licitacao_id is not null))
  execute function public.oples_card_vai_a_faturado();
