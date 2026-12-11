-- Baixa do kit de uma OP numa operação só, tudo ou nada (PLANO_ALMOXARIFADO.md, item 6.2, 11/12/2026).
--
-- POR QUÊ: hoje a baixa do kit é feita pela tela, item por item (`baixarKitDaOp`, Estoque.tsx): para cada linha da BOM lê o que a OP já baixou, chama `estoque_movimentar`,
-- lê e atualiza a reserva e, se o item passou do mínimo, abre a reposição. São ~5 idas ao banco por item e NENHUMA transação por trás: se a rede cai no meio, metade do kit
-- baixou e a outra metade não; dois cliques ou duas pessoas leem o mesmo "já baixado" e baixam em dobro; um lote de 27 OPs gera ~500 idas seriais (foi aí que o tempo
-- esgotou em 24/11/2026). Com a contagem de 2027 (todos os itens sob controle) cada kit passa a mexer em ~19 itens de verdade: sem esta função o lote não fecha.
--
-- O QUE FAZ: `estoque_baixar_kit(p_opl_id, p_opl_numero, p_linhas, p_criado_por, p_criado_por_nome)`.
--   1) trava a OP (advisory lock por transação): a segunda chamada para a mesma OP espera a primeira e DEPOIS enxerga o que ela baixou (clique duplo, dois computadores);
--   2) junta as linhas por item (a mesma regra da tela: uma linha por item), ignora o que não tem cadastro e o item SEM controle de estoque (controle progressivo, 24/09/2026);
--   3) por item, em ordem fixa (nunca há deadlock entre duas OPs): lê o que a OP JÁ baixou DENTRO da transação (motivo 'kiting', saída conta +, entrada conta -) e baixa só a
--      DIFERENÇA, pelo mesmo `estoque_movimentar` de sempre (que trava o item e grava o extrato); a conferência que diminuiu devolve ao estoque;
--   4) consome a reserva da OP na medida do que saiu (ou devolve à reserva o que voltou): a mesma regra que era de `consumirReserva` e `devolverReserva` na tela (que saíram de lá quando a tela passou a chamar esta função);
--   5) devolve o que aconteceu (saldos, negativos, abaixo do mínimo) para a tela decidir a reposição, que continua sendo da tela (garantirRequisicaoReposicao).
-- Qualquer falha de gravação desfaz a baixa INTEIRA (é uma função só, uma transação só). Repetir é seguro: a segunda vez acha a diferença zerada e não faz nada.
--
-- O QUE NÃO MUDA: `estoque_movimentar` (o único caminho que mexe no saldo), a regra "baixa por diferença", a trava do Kit 100% pelo saldo físico (feita antes, na tela),
-- a reposição automática e a reserva. É função de INVOKER (como `estoque_movimentar`): vale a permissão de quem chama; a chave pública não executa.
-- Item que não existe mais no cadastro NÃO derruba o kit: vai na lista `nao_encontrados` e o resto baixa (a tela avisa).
-- Nenhuma tabela, política, gatilho ou índice é tocado; nenhum dado existente é mexido.

create or replace function public.estoque_baixar_kit(
  p_opl_id uuid,
  p_opl_numero text,
  p_linhas jsonb,
  p_criado_por text default null,
  p_criado_por_nome text default null
) returns jsonb
language plpgsql
set search_path to 'public'
as $f$
declare
  r record;
  rv record;
  v_item cadastro_itens%rowtype;
  v_ja numeric;
  v_delta numeric;
  v_resta numeric;
  v_aberto numeric;
  v_leva numeric;
  v_consumida numeric;
  v_mov jsonb;
  v_movimentados jsonb := '[]'::jsonb;
  v_negativos jsonb := '[]'::jsonb;
  v_nao_encontrados jsonb := '[]'::jsonb;
  v_ignorados int := 0;
  v_sem_cadastro int := 0;
  v_certos int := 0;
  v_uuid text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
begin
  if p_opl_id is null then return jsonb_build_object('erro', 'Informe a OP.'); end if;
  if p_linhas is null or jsonb_typeof(p_linhas) <> 'array' then return jsonb_build_object('erro', 'A lista de itens do kit não veio no formato esperado.'); end if;
  if jsonb_array_length(p_linhas) > 500 then return jsonb_build_object('erro', 'Lista de itens grande demais (limite de 500 linhas).'); end if;
  -- quantidade que não é número ou é negativa: nada é feito (melhor recusar tudo do que baixar metade)
  if exists (select 1 from jsonb_array_elements(p_linhas) e
              where case when jsonb_typeof(e -> 'separado') = 'number' then (e ->> 'separado')::numeric < 0 else true end) then
    return jsonb_build_object('erro', 'Há linha com quantidade separada que não é um número válido (zero ou mais).');
  end if;

  -- 1) a mesma OP não é baixada por duas chamadas ao mesmo tempo
  perform pg_advisory_xact_lock(hashtextextended('estoque_baixar_kit:' || p_opl_id::text, 0));

  -- 2) uma linha por item, em ordem fixa (ordem fixa = nunca dois kits esperando um ao outro)
  for r in
    select (l ->> 'item_id') as item_id, min(coalesce(l ->> 'nome', '')) as nome, sum((l ->> 'separado')::numeric) as separado
      from jsonb_array_elements(p_linhas) l
     group by (l ->> 'item_id')
     order by (l ->> 'item_id')
  loop
    if r.item_id is null or r.item_id !~ v_uuid then v_sem_cadastro := v_sem_cadastro + 1; continue; end if;

    select * into v_item from cadastro_itens where id = r.item_id::uuid;
    if not found then
      v_nao_encontrados := v_nao_encontrados || jsonb_build_object('item_id', r.item_id, 'nome', r.nome);
      continue;
    end if;
    -- o coração do controle progressivo: item sem controle passa batido
    if not v_item.controla_estoque then v_ignorados := v_ignorados + 1; continue; end if;

    -- 3) o que a OP já baixou deste item (a mesma conta da tela, agora dentro da trava e da transação)
    select coalesce(sum(case m.tipo when 'saida' then m.quantidade else -m.quantidade end), 0) into v_ja
      from estoque_movimentos m
     where m.vinculo_tipo = 'op' and m.vinculo_id = p_opl_id::text and m.motivo = 'kiting' and m.item_id = v_item.id;
    v_delta := r.separado - v_ja;
    if v_delta = 0 then v_certos := v_certos + 1; continue; end if;

    v_mov := estoque_movimentar(
      v_item.id, case when v_delta > 0 then 'saida' else 'entrada' end, abs(v_delta), 'kiting',
      case when v_delta < 0 then 'Devolução: a conferência do kit diminuiu.' else null end,
      'op', p_opl_id::text, 'OP ' || coalesce(p_opl_numero, ''), null, p_criado_por, p_criado_por_nome, 'acabado');
    -- `estoque_movimentar` só devolve erro por dado impossível aqui (já filtrado); se vier, a baixa inteira é desfeita
    if v_mov ? 'erro' then
      raise exception 'estoque_baixar_kit: % (item %)', v_mov ->> 'erro', coalesce(nullif(r.nome, ''), v_item.nome) using errcode = 'EB001';
    end if;
    if v_mov ? 'ignorado' then v_ignorados := v_ignorados + 1; continue; end if;

    -- 4) a reserva da OP acompanha o que saiu (ou voltou)
    if v_delta > 0 then
      v_resta := v_delta;
      for rv in select id, quantidade, quantidade_consumida from estoque_reservas
                 where opl_id = p_opl_id and item_id = v_item.id and situacao = 'reservada' order by criado_em for update loop
        exit when v_resta <= 0;
        v_aberto := rv.quantidade - rv.quantidade_consumida;
        continue when v_aberto <= 0;
        v_leva := least(v_aberto, v_resta);
        v_consumida := rv.quantidade_consumida + v_leva;
        if v_consumida >= rv.quantidade - 0.0001 then
          update estoque_reservas set quantidade_consumida = v_consumida, situacao = 'consumida', encerrada_em = now(),
                 encerrada_por = coalesce(p_criado_por_nome, '—'), motivo_encerramento = 'Baixa no kiting' where id = rv.id;
        else
          update estoque_reservas set quantidade_consumida = v_consumida where id = rv.id;
        end if;
        v_resta := v_resta - v_leva;
      end loop;
    else
      v_resta := -v_delta;
      for rv in select id, quantidade, quantidade_consumida from estoque_reservas
                 where opl_id = p_opl_id and item_id = v_item.id and situacao in ('reservada', 'consumida') and quantidade_consumida > 0 order by criado_em desc for update loop
        exit when v_resta <= 0;
        v_leva := least(rv.quantidade_consumida, v_resta);
        update estoque_reservas set quantidade_consumida = rv.quantidade_consumida - v_leva, situacao = 'reservada',
               encerrada_em = null, encerrada_por = null, motivo_encerramento = null where id = rv.id;
        v_resta := v_resta - v_leva;
      end loop;
    end if;

    v_movimentados := v_movimentados || jsonb_build_object(
      'item_id', v_item.id, 'nome', coalesce(nullif(r.nome, ''), v_item.nome), 'delta', v_delta,
      'tipo', case when v_delta > 0 then 'saida' else 'entrada' end,
      'saldo_anterior', v_mov -> 'saldo_anterior', 'saldo_depois', v_mov -> 'saldo_depois', 'negativo', coalesce((v_mov ->> 'negativo')::boolean, false),
      'estoque_minimo', v_mov -> 'estoque_minimo', 'estoque_ideal', v_mov -> 'estoque_ideal', 'abaixo_do_minimo', coalesce((v_mov ->> 'abaixo_do_minimo')::boolean, false),
      'tem_inacabado', coalesce((v_mov ->> 'tem_inacabado')::boolean, false));
    if coalesce((v_mov ->> 'negativo')::boolean, false) then
      v_negativos := v_negativos || jsonb_build_object('nome', coalesce(nullif(r.nome, ''), v_item.nome), 'saldo', v_mov -> 'saldo_depois');
    end if;
  end loop;

  return jsonb_build_object('ok', true, 'movimentados', v_movimentados, 'negativos', v_negativos, 'nao_encontrados', v_nao_encontrados,
                            'ignorados', v_ignorados, 'sem_cadastro', v_sem_cadastro, 'ja_estavam_certos', v_certos);
end;
$f$;

comment on function public.estoque_baixar_kit(uuid, text, jsonb, text, text) is
  'Baixa o kit de uma OP no estoque numa transação só (tudo ou nada), só a diferença do que a OP já baixou, e acompanha a reserva. 11/12/2026, PLANO_ALMOXARIFADO 6.2.';

-- quem entrou executa; a chave pública não (regra da Etapa 17)
revoke all on function public.estoque_baixar_kit(uuid, text, jsonb, text, text) from public, anon;
grant execute on function public.estoque_baixar_kit(uuid, text, jsonb, text, text) to authenticated;
