-- Carga do saldo inicial por planilha (Almoxarifado, 5.3 do PLANO_ALMOXARIFADO.md), pedido do Matheus Spinelli em 14/12/2026 para a contagem de 2027.
-- Só cria uma função: nenhuma tabela, política, gatilho ou índice é tocado, e nenhum dado muda ao aplicar.
-- Um bloco de linhas por chamada, TUDO OU NADA: coloca o item sob controle, anota o endereço (se veio) e grava o saldo como "contagem" pela própria
-- estoque_movimentar (um movimento por item, com o saldo de antes). NÃO pede compra: a reposição fica para o "Conferir mínimos" da tela.
-- Linha: {item_id, quantidade, local (vazio = não muda), saldo_visto (o saldo que a tela mostrou; se mudou depois, o bloco é recusado)}.
-- Roda com o poder de quem chama (as regras da tabela continuam valendo); a chave pública não executa.
create or replace function public.estoque_carregar_saldo(p_linhas jsonb, p_criado_por text default null, p_criado_por_nome text default null)
returns jsonb
language plpgsql
set search_path to 'public'
as $funcao$
declare
  l jsonb;
  v_item public.cadastro_itens%rowtype;
  v_qtd numeric;
  v_visto numeric;
  v_local text;
  v_entrou boolean;
  v_r jsonb;
  v_saida jsonb := '[]'::jsonb;
begin
  if p_linhas is null or jsonb_typeof(p_linhas) <> 'array' or jsonb_array_length(p_linhas) = 0 then
    return jsonb_build_object('erro', 'Nenhuma linha para gravar.');
  end if;
  if jsonb_array_length(p_linhas) > 500 then
    return jsonb_build_object('erro', 'Envie no máximo 500 linhas por vez.');
  end if;
  if (select count(*) <> count(distinct x ->> 'item_id') from jsonb_array_elements(p_linhas) x) then
    return jsonb_build_object('erro', 'O mesmo item veio em duas linhas.');
  end if;

  -- trava todos de uma vez e sempre na mesma ordem, para duas gravações ao mesmo tempo não se travarem uma à outra
  perform 1 from public.cadastro_itens
    where id in (select (x ->> 'item_id')::uuid from jsonb_array_elements(p_linhas) x)
    order by id for update;

  for l in select value from jsonb_array_elements(p_linhas) loop
    select * into v_item from public.cadastro_itens where id = (l ->> 'item_id')::uuid;
    if not found then
      raise exception 'Um dos itens não existe mais no cadastro. Confira a planilha de novo.' using errcode = 'CS001';
    end if;
    if not coalesce(v_item.ativo, false) then
      raise exception 'O item % (%) está desativado no cadastro.', v_item.codigo, v_item.nome using errcode = 'CS002';
    end if;
    v_qtd := (l ->> 'quantidade')::numeric;
    if v_qtd is null or v_qtd < 0 then
      raise exception 'Quantidade inválida no item % (%).', v_item.codigo, v_item.nome using errcode = 'CS003';
    end if;
    v_visto := (l ->> 'saldo_visto')::numeric;
    if v_visto is not null and coalesce(v_item.estoque_atual, 0) <> v_visto then
      raise exception 'O saldo do item % (%) mudou depois da conferência. Confira a planilha de novo.', v_item.codigo, v_item.nome using errcode = 'CS004';
    end if;

    v_local := nullif(upper(left(btrim(regexp_replace(coalesce(l ->> 'local', ''), '\s+', ' ', 'g')), 20)), '');
    v_entrou := not coalesce(v_item.controla_estoque, false);
    if v_entrou or v_local is not null then
      update public.cadastro_itens
         set controla_estoque = true, local_estoque = coalesce(v_local, local_estoque), atualizado_em = now()
       where id = v_item.id;
    end if;

    v_r := public.estoque_movimentar(
      p_item_id => v_item.id, p_tipo => 'contagem', p_quantidade => v_qtd, p_motivo => 'contagem',
      p_observacoes => 'Carga do saldo por planilha', p_criado_por => p_criado_por, p_criado_por_nome => p_criado_por_nome);
    if not coalesce((v_r ->> 'ok')::boolean, false) then
      raise exception 'Não foi possível gravar o item % (%): %', v_item.codigo, v_item.nome, coalesce(v_r ->> 'erro', v_r ->> 'motivo', 'sem resposta') using errcode = 'CS005';
    end if;

    v_saida := v_saida || jsonb_build_array(jsonb_build_object(
      'item_id', v_item.id, 'saldo_anterior', v_r -> 'saldo_anterior', 'saldo_depois', v_r -> 'saldo_depois',
      'entrou', v_entrou, 'no_minimo', coalesce((v_r ->> 'abaixo_do_minimo')::boolean, false)));
  end loop;

  return jsonb_build_object('ok', true, 'linhas', v_saida);
end;
$funcao$;

revoke all on function public.estoque_carregar_saldo(jsonb, text, text) from public, anon;
grant execute on function public.estoque_carregar_saldo(jsonb, text, text) to authenticated;
comment on function public.estoque_carregar_saldo(jsonb, text, text) is 'Carga do saldo por planilha (Almoxarifado 5.3, 14/12/2026): tudo ou nada por bloco; não pede compra.';
