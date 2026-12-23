-- Ensaio da estoque_receber_compra: rode DEPOIS do conteúdo de estoque_receber_compra.sql, no mesmo execute_sql (ou já com a função aplicada).
-- Usa um pedido recebido e itens reais só dentro da transação: o erro do fim desfaz TUDO (nada é gravado). O relatório vem na mensagem de erro.
do $$
declare
  p uuid; i1 uuid; i2 uuid; s0 numeric; r jsonb; rel text := ''; falhas int := 0; n int := 0;
  procedure_nome text;
begin
  select id into p from pcp_pedidos_compra where status_compra = 'Recebido' order by data_criacao desc limit 1;
  select id, coalesce(estoque_atual, 0) into i1, s0 from cadastro_itens where controla_estoque and ativo limit 1;
  select id into i2 from cadastro_itens where not controla_estoque and ativo limit 1;
  update pcp_pedidos_compra set vinculo_tipo = null, vinculo_id = null, opl = null where id = p;

  -- 1) lote de 2 centos (fator 100) entra 200
  r := estoque_receber_compra(p, '', jsonb_build_array(jsonb_build_object('indice', 0, 'item_id', i1, 'total_compra', 2, 'fator', 100)), 'x', 'ZZTESTE');
  n := n + 1; if (select estoque_atual from cadastro_itens where id = i1) <> s0 + 200 then falhas := falhas + 1; rel := rel || ' [1 lote]'; end if;
  -- 2) clicar de novo com o mesmo total não soma
  r := estoque_receber_compra(p, '', jsonb_build_array(jsonb_build_object('indice', 0, 'item_id', i1, 'total_compra', 2, 'fator', 100)), 'x', 'ZZTESTE');
  n := n + 1; if (select estoque_atual from cadastro_itens where id = i1) <> s0 + 200 then falhas := falhas + 1; rel := rel || ' [2 dobro]'; end if;
  -- 3) o resto chega: total 3 centos entra só 100
  r := estoque_receber_compra(p, '', jsonb_build_array(jsonb_build_object('indice', 0, 'item_id', i1, 'total_compra', 3, 'fator', 100)), 'x', 'ZZTESTE');
  n := n + 1; if (select estoque_atual from cadastro_itens where id = i1) <> s0 + 300 or (r -> 'linhas' -> 0 ->> 'entrou')::numeric <> 100 then falhas := falhas + 1; rel := rel || ' [3 resto]'; end if;
  -- 4) recontagem a menor não tira do saldo
  r := estoque_receber_compra(p, '', jsonb_build_array(jsonb_build_object('indice', 0, 'item_id', i1, 'total_compra', 1, 'fator', 100)), 'x', 'ZZTESTE');
  n := n + 1; if (select estoque_atual from cadastro_itens where id = i1) <> s0 + 300 then falhas := falhas + 1; rel := rel || ' [4 menor]'; end if;
  -- 5) linha "não é de estoque" e item sem controle não mexem em saldo
  r := estoque_receber_compra(p, '', jsonb_build_array(jsonb_build_object('indice', 1, 'item_id', null, 'total_compra', 5, 'fator', 1), jsonb_build_object('indice', 2, 'item_id', i2, 'total_compra', 5, 'fator', 1)), 'x', 'ZZTESTE');
  n := n + 1; if not (r ? 'ok') or (select coalesce(estoque_atual, 0) from cadastro_itens where id = i2) <> coalesce((select sum(saldo_anterior) from estoque_movimentos where item_id = i2 and vinculo_id = p::text), (select coalesce(estoque_atual, 0) from cadastro_itens where id = i2)) then falhas := falhas + 1; rel := rel || ' [5 fora]'; end if;
  -- 6) linha inválida desfaz tudo da chamada
  begin
    perform estoque_receber_compra(p, '', jsonb_build_array(jsonb_build_object('indice', 3, 'item_id', i1, 'total_compra', 1, 'fator', 1), jsonb_build_object('indice', 4, 'item_id', i1, 'total_compra', 1, 'fator', 0)), 'x', 'ZZTESTE');
    n := n + 1; falhas := falhas + 1; rel := rel || ' [6 aceitou]';
  exception when others then
    n := n + 1; if (select estoque_atual from cadastro_itens where id = i1) <> s0 + 300 then falhas := falhas + 1; rel := rel || ' [6 sobrou]'; end if;
  end;
  -- 7) a chave pública não executa e quem entrou não grava na tabela direto
  n := n + 1; if has_function_privilege('anon', 'public.estoque_receber_compra(uuid,text,jsonb,text,text)', 'execute') or has_table_privilege('authenticated', 'public.compras_entradas_estoque', 'insert') then falhas := falhas + 1; rel := rel || ' [7 direito]'; end if;

  -- 8) compra de OP na fila do Almoxarifado: reserva só o que a lista pede, o resto da embalagem fica livre
  declare o uuid;
  begin
    select id into o from oples where not exists (select 1 from estoque_reservas r where r.opl_id = oples.id) and excluida_em is null order by id limit 1;
    update oples set status_geral = 'Aguardando Almox', bom_itens = jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', '4')) where id = o;
    update pcp_pedidos_compra set vinculo_tipo = 'op', vinculo_id = o::text where id = p;
    r := estoque_receber_compra(p, 'zz-op', jsonb_build_array(jsonb_build_object('indice', 0, 'item_id', i1, 'total_compra', 1, 'fator', 100)), 'x', 'ZZTESTE');
    n := n + 1; if coalesce((select sum(quantidade) from estoque_reservas where opl_id = o and item_id = i1), 0) <> 4 then falhas := falhas + 1; rel := rel || ' [8 reserva]'; end if;
  end;

  raise exception 'ENSAIO 5.13 (desfeito): % conferências, % falhas %', n, falhas, rel;
end $$;
