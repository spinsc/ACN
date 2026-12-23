-- A compra recebida entra no saldo (PLANO_ALMOXARIFADO 5.13, decisões do Matheus em 23/12/2026).
-- Antes só a reposição de estoque somava ao receber, mas o kit desconta qualquer item controlado: o saldo caía a cada compra de OP, geral ou manual.
-- A tela manda o TOTAL que já chegou de cada linha (na unidade da compra) e quantas unidades do estoque valem cada uma. Entra só o que ainda não tinha entrado,
-- então clicar duas vezes, lote parcial + recebimento final e divergência recebida de novo não somam em dobro. Tudo ou nada.
set local lock_timeout = '2s';

create table if not exists public.compras_entradas_estoque (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pcp_pedidos_compra(id) on delete cascade,
  parte text not null default '',                 -- '' = pedido com lista de itens; senão, a cotação do fornecedor
  indice integer not null,                        -- posição da linha na lista do pedido
  item_id uuid references public.cadastro_itens(id) on delete set null,   -- nulo = "não é item de estoque"
  total_compra numeric not null,                  -- o total que já chegou, na unidade da compra
  fator numeric not null default 1 check (fator > 0),
  quantidade numeric not null,                    -- o que esta linha do registro pôs na conta (unidade do estoque)
  criado_em timestamptz not null default now(),
  criado_por_nome text
);
create index if not exists compras_entradas_estoque_pedido on public.compras_entradas_estoque (pedido_id, parte, indice);
create index if not exists compras_entradas_estoque_item on public.compras_entradas_estoque (item_id, id desc);
alter table public.compras_entradas_estoque enable row level security;
drop policy if exists etapa17_logado on public.compras_entradas_estoque;
create policy etapa17_logado on public.compras_entradas_estoque for select to authenticated using ((select public.esta_logado()));
revoke all on public.compras_entradas_estoque from anon, public;
revoke insert, update, delete, truncate on public.compras_entradas_estoque from authenticated;

create or replace function public.estoque_receber_compra(p_pedido uuid, p_parte text, p_linhas jsonb, p_criado_por text default null, p_criado_por_nome text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $funcao$
declare
  v_ped pcp_pedidos_compra%rowtype;
  l jsonb;
  v_indice int;
  v_item uuid;
  v_total numeric;
  v_fator numeric;
  v_ja numeric;
  v_entra numeric;
  v_precisa numeric;
  v_estado text;
  v_r jsonb;
  v_saida jsonb := '[]'::jsonb;
  v_opl public.oples%rowtype;
  v_parte text := coalesce(p_parte, '');
  v_obs text;
begin
  if coalesce(auth.role(), '') = 'authenticated' and not (select public.esta_logado()) then
    return jsonb_build_object('erro', 'Sua sessão expirou. Entre de novo no sistema e repita.');
  end if;
  if p_linhas is null or jsonb_typeof(p_linhas) <> 'array' or jsonb_array_length(p_linhas) > 300 then
    return jsonb_build_object('erro', 'Lista de linhas inválida.');
  end if;
  -- trava o pedido: dois recebimentos ao mesmo tempo esperam um pelo outro
  select * into v_ped from pcp_pedidos_compra where id = p_pedido for update;
  if not found then return jsonb_build_object('erro', 'Pedido de compra não encontrado.'); end if;
  v_obs := 'Recebimento do pedido ' || coalesce(v_ped.numero_pedido, v_ped.numero_oc, '—');

  if v_ped.vinculo_tipo = 'op' and v_ped.vinculo_id ~ '^[0-9a-f-]{36}$' then
    select * into v_opl from oples where id = v_ped.vinculo_id::uuid;
  elsif v_ped.vinculo_tipo = 'estoque' and nullif(btrim(v_ped.opl), '') is not null then
    select * into v_opl from oples where opl = v_ped.opl limit 1;
  end if;

  for l in select value from jsonb_array_elements(p_linhas) loop
    v_indice := (l ->> 'indice')::int;
    v_item := nullif(l ->> 'item_id', '')::uuid;
    v_total := (l ->> 'total_compra')::numeric;
    v_fator := coalesce((l ->> 'fator')::numeric, 1);
    if v_indice is null or v_total is null or v_total < 0 or v_fator <= 0 then
      raise exception 'Quantidade ou fator inválido no recebimento.' using errcode = 'CR001';
    end if;

    select coalesce(sum(quantidade), 0) into v_ja from compras_entradas_estoque where pedido_id = p_pedido and parte = v_parte and indice = v_indice;
    v_entra := case when v_item is null then 0 else greatest(round(v_total * v_fator, 3) - v_ja, 0) end;

    v_r := null;
    if v_entra > 0 then
      v_estado := case when v_ped.vinculo_tipo = 'estoque_bruto' and v_item::text = v_ped.vinculo_id then 'inacabado' else 'acabado' end;
      -- acabamento: a peça é a mesma, só mudou de estado; sai da bruta antes de entrar na pronta
      if v_ped.vinculo_tipo = 'estoque_acabamento' and v_item::text = v_ped.vinculo_id then
        v_r := estoque_movimentar(p_item_id => v_item, p_tipo => 'saida', p_quantidade => v_entra, p_motivo => 'compra_recebida',
          p_observacoes => v_obs || ' — peça bruta que foi para o acabamento.', p_vinculo_tipo => 'compra', p_vinculo_id => p_pedido::text,
          p_vinculo_descricao => v_ped.numero_pedido, p_criado_por => p_criado_por, p_criado_por_nome => p_criado_por_nome, p_estado => 'inacabado');
        if v_r ? 'erro' then raise exception '%', v_r ->> 'erro' using errcode = 'CR002'; end if;
      end if;
      v_r := estoque_movimentar(p_item_id => v_item, p_tipo => 'entrada', p_quantidade => v_entra, p_motivo => 'compra_recebida',
        p_observacoes => v_obs || case when v_fator <> 1 then ' (' || v_total || ' x ' || v_fator || ')' else '' end,
        p_vinculo_tipo => 'compra', p_vinculo_id => p_pedido::text, p_vinculo_descricao => v_ped.numero_pedido,
        p_criado_por => p_criado_por, p_criado_por_nome => p_criado_por_nome, p_estado => v_estado);
      if v_r ? 'erro' then raise exception '%', v_r ->> 'erro' using errcode = 'CR002'; end if;

      -- compra de OP que já está na fila do Almoxarifado e ainda não tem reserva deste item: fica reservada para ela.
      -- Antes da fila, quem reserva é a liberação do PCP (pela lista de material inteira); depois do kit, não há o que reservar.
      if v_opl.id is not null and v_opl.status_geral = 'Aguardando Almox' and coalesce((v_r ->> 'ok')::boolean, false)
         and not exists (select 1 from estoque_reservas where opl_id = v_opl.id and item_id = v_item and situacao = 'reservada') then
        -- só o que a lista de material da OP pede: a sobra da embalagem fica livre para as outras
        select coalesce(sum(case when replace(btrim(b ->> 'quantidade'), ',', '.') ~ '^[0-9]+(\.[0-9]+)?$' then replace(btrim(b ->> 'quantidade'), ',', '.')::numeric else 0 end), 0) into v_precisa
          from jsonb_array_elements(case when jsonb_typeof(v_opl.bom_itens) = 'array' then v_opl.bom_itens else '[]'::jsonb end) b where b ->> 'item_id' = v_item::text;
        insert into estoque_reservas (item_id, opl_id, numero_opl, quantidade, situacao, criado_por_nome)
        values (v_item, v_opl.id, v_opl.opl, case when v_precisa > 0 then least(v_entra, v_precisa) else v_entra end, 'reservada', coalesce(p_criado_por_nome, '—'));
      end if;
    end if;

    -- guarda o que já foi contado, mesmo de item sem controle: ligar o controle depois não soma o passado
    if v_item is null or v_entra > 0 or v_ja = 0 then
      insert into compras_entradas_estoque (pedido_id, parte, indice, item_id, total_compra, fator, quantidade, criado_por_nome)
      values (p_pedido, v_parte, v_indice, v_item, v_total, v_fator, v_entra, p_criado_por_nome);
    end if;

    v_saida := v_saida || jsonb_build_array(jsonb_build_object('indice', v_indice, 'item_id', v_item, 'entrou', v_entra, 'ja_tinha', v_ja, 'movimento', v_r));
  end loop;

  return jsonb_build_object('ok', true, 'linhas', v_saida);
end;
$funcao$;

revoke all on function public.estoque_receber_compra(uuid, text, jsonb, text, text) from public, anon;
grant execute on function public.estoque_receber_compra(uuid, text, jsonb, text, text) to authenticated;
comment on function public.estoque_receber_compra(uuid, text, jsonb, text, text) is 'A compra recebida entra no saldo (Almoxarifado 5.13, 23/12/2026): soma só o que ainda não entrou; tudo ou nada.';
