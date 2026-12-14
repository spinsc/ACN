-- Reservas que fecham (Almoxarifado, 5.6 do PLANO_ALMOXARIFADO.md), pedido do Matheus Spinelli em 14/12/2026, antes da contagem de 2027.
-- A reserva da OP passa a acompanhar a própria OP, por um gatilho, qualquer que seja a tela que a mexa:
--   1) kit fechado (status_almox = 'Kit OK'): o que não foi baixado deixa de ficar reservado;
--   2) OP faturada ou cancelada: idem;
--   3) a lista de material muda enquanto a OP espera o kit: a reserva é ajustada pela diferença (só para OP que já reservou).
-- A parte já baixada continua registrada como consumida (a devolução do kit ainda a encontra).
-- O gatilho só dispara quando status_geral, status_almox ou bom_itens MUDAM. Não pede compra: quem pede é a liberação do PCP e o "Conferir mínimos".
set local lock_timeout = '1500ms';

create or replace function public.estoque_reservas_acompanhar_op()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $funcao$
declare
  v_motivo text;
  r record;
  v_consumido numeric;
  v_falta numeric;
  v_aberta record;
  v_uuid text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
begin
  if new.status_geral is distinct from old.status_geral and new.status_geral in ('Faturado', 'Faturado e Disponivel para Entrega', 'Cancelado') then
    v_motivo := case when new.status_geral = 'Cancelado' then 'OP cancelada' else 'OP faturada' end;
  elsif new.status_almox = 'Kit OK' and old.status_almox is distinct from 'Kit OK' then
    v_motivo := 'Kit fechado: o que não foi baixado deixa de ficar reservado';
  end if;

  if v_motivo is not null then
    update public.estoque_reservas
       set quantidade = quantidade_consumida, situacao = 'consumida', encerrada_em = now(), encerrada_por = 'Sistema', motivo_encerramento = v_motivo
     where opl_id = new.id and situacao = 'reservada' and quantidade_consumida > 0;
    update public.estoque_reservas
       set situacao = 'liberada', encerrada_em = now(), encerrada_por = 'Sistema', motivo_encerramento = v_motivo
     where opl_id = new.id and situacao = 'reservada';
    return new;
  end if;

  -- a lista de material mudou enquanto a OP espera o kit (a liberação do PCP NÃO entra aqui: lá a etapa muda, e quem reserva é a tela)
  if new.bom_itens is distinct from old.bom_itens
     and old.status_geral = 'Aguardando Almox' and new.status_geral = 'Aguardando Almox' and coalesce(new.status_almox, '') <> 'Kit OK'
     and exists (select 1 from public.estoque_reservas where opl_id = new.id) then
    for r in
      with lista as (
        select (l ->> 'item_id')::uuid as item_id,
               sum(case when replace(btrim(l ->> 'quantidade'), ',', '.') ~ '^[0-9]+(\.[0-9]+)?$' then replace(btrim(l ->> 'quantidade'), ',', '.')::numeric else 0 end) as qtd
          from jsonb_array_elements(case when jsonb_typeof(new.bom_itens) = 'array' then new.bom_itens else '[]'::jsonb end) l
         where (l ->> 'item_id') ~ v_uuid
         group by 1),
      abertas as (select item_id from public.estoque_reservas where opl_id = new.id and situacao = 'reservada')
      select x.item_id, coalesce(lista.qtd, 0) as qtd
        from (select item_id from lista union select item_id from abertas) x
        left join lista on lista.item_id = x.item_id
       order by 1
    loop
      select coalesce(sum(quantidade_consumida), 0) into v_consumido from public.estoque_reservas
       where opl_id = new.id and item_id = r.item_id and situacao in ('reservada', 'consumida');
      v_falta := r.qtd - v_consumido;
      select id, quantidade_consumida into v_aberta from public.estoque_reservas
       where opl_id = new.id and item_id = r.item_id and situacao = 'reservada' for update;
      if found then
        if v_falta > 0 then
          update public.estoque_reservas set quantidade = v_aberta.quantidade_consumida + v_falta
           where id = v_aberta.id and quantidade <> v_aberta.quantidade_consumida + v_falta;
        elsif v_aberta.quantidade_consumida > 0 then
          update public.estoque_reservas set quantidade = quantidade_consumida, situacao = 'consumida', encerrada_em = now(), encerrada_por = 'Sistema',
                 motivo_encerramento = 'A lista de material mudou' where id = v_aberta.id;
        else
          update public.estoque_reservas set situacao = 'liberada', encerrada_em = now(), encerrada_por = 'Sistema', motivo_encerramento = 'A lista de material mudou'
           where id = v_aberta.id;
        end if;
      elsif v_falta > 0 and exists (select 1 from public.cadastro_itens where id = r.item_id and controla_estoque) then
        insert into public.estoque_reservas (item_id, opl_id, numero_opl, quantidade, situacao, criado_por_nome)
        values (r.item_id, new.id, new.opl, v_falta, 'reservada', 'Sistema');
      end if;
    end loop;
  end if;
  return new;
end;
$funcao$;

revoke all on function public.estoque_reservas_acompanhar_op() from public, anon, authenticated;
comment on function public.estoque_reservas_acompanhar_op() is 'A reserva de estoque acompanha a OP: kit fechado, faturada, cancelada ou lista de material mudada (Almoxarifado 5.6, 14/12/2026).';

drop trigger if exists oples_reservas_acompanhar on public.oples;
create trigger oples_reservas_acompanhar
  after update of status_geral, status_almox, bom_itens on public.oples
  for each row
  when (old.status_geral is distinct from new.status_geral or old.status_almox is distinct from new.status_almox or old.bom_itens is distinct from new.bom_itens)
  execute function public.estoque_reservas_acompanhar_op();
