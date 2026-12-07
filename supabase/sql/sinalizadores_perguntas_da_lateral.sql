-- 07/12/2026 (pedido do Matheus): "Vai na lateral?" para os 9 sinalizadores que já perguntam frente e atrás (Interled2, Nucleon 3 leds e Slimled4 G2), carros e motos.
--   Vai na lateral? (Não / Sim) → se Sim: Em qual lateral? (Frontal / Traseira / Ambas) → quantos (na "Ambas", a frontal e a traseira separadas).
-- As perguntas ainda NÃO calculam material: nenhum veículo tem linha de estrutura ligada a elas.
-- Decidido com o Matheus: as OPs abertas (não canceladas, não faturadas, não excluídas) com esses itens ficam com "Não", para não aparecerem pendentes.
-- Idempotente: item que já tem a pergunta é pulado e resposta que já existe não é mexida.
do $$
declare
  v_item uuid; v_q1 uuid; v_sim uuid; v_q2 uuid; v_frontal uuid; v_traseira uuid; v_ambas uuid; v_itens int;
  v_autor constant text := 'Matheus Spinelli';
begin
  select count(distinct item_id) into v_itens from public.item_perguntas where texto = 'Quantos na frente?' and item_id is not null;
  if v_itens <> 9 then raise exception 'Esperava 9 itens com "Quantos na frente?", achei %', v_itens; end if;

  for v_item in select distinct item_id from public.item_perguntas where texto = 'Quantos na frente?' and item_id is not null loop
    if exists (select 1 from public.item_perguntas where item_id = v_item and texto = 'Vai na lateral?') then continue; end if;

    insert into public.item_perguntas (item_id, texto, tipo, ordem, criado_por_nome) values (v_item, 'Vai na lateral?', 'opcoes', 4, v_autor) returning id into v_q1;
    insert into public.item_pergunta_opcoes (pergunta_id, rotulo, ordem) values (v_q1, 'Não', 0);
    insert into public.item_pergunta_opcoes (pergunta_id, rotulo, ordem) values (v_q1, 'Sim', 1) returning id into v_sim;

    insert into public.item_perguntas (item_id, opcao_pai_id, texto, tipo, ordem, criado_por_nome) values (v_item, v_sim, 'Em qual lateral?', 'opcoes', 5, v_autor) returning id into v_q2;
    insert into public.item_pergunta_opcoes (pergunta_id, rotulo, ordem) values (v_q2, 'Frontal', 0) returning id into v_frontal;
    insert into public.item_pergunta_opcoes (pergunta_id, rotulo, ordem) values (v_q2, 'Traseira', 1) returning id into v_traseira;
    insert into public.item_pergunta_opcoes (pergunta_id, rotulo, ordem) values (v_q2, 'Ambas', 2) returning id into v_ambas;

    insert into public.item_perguntas (item_id, opcao_pai_id, texto, tipo, ordem, criado_por_nome) values
      (v_item, v_frontal,  'Quantos na lateral frontal?',  'quantidade', 6, v_autor),
      (v_item, v_traseira, 'Quantos na lateral traseira?', 'quantidade', 7, v_autor),
      (v_item, v_ambas,    'Quantos na lateral frontal?',  'quantidade', 6, v_autor),
      (v_item, v_ambas,    'Quantos na lateral traseira?', 'quantidade', 7, v_autor);
  end loop;

  insert into public.op_configuracao_respostas (opl_id, item_id, pergunta_id, opcao_id, automatica, respondido_por, respondido_em)
  select distinct o.id, q.item_id, q.id, nao.id, false, 'Matheus Spinelli (padrão "Não vai na lateral" nas OPs abertas, 07/12/2026)', now()
    from public.item_perguntas q
    join public.item_pergunta_opcoes nao on nao.pergunta_id = q.id and nao.rotulo = 'Não'
    join public.cadastro_itens ci on ci.id = q.item_id
    join public.oples o on o.excluida_em is null and o.status_geral not in ('Cancelado', 'Faturado') and jsonb_typeof(o.itens_vendidos) = 'array'
    cross join lateral jsonb_array_elements(o.itens_vendidos) v
   where q.texto = 'Vai na lateral?'
     and coalesce(v ->> 'sem_estrutura', 'false') <> 'true'
     and (v ->> 'item_id' = q.item_id::text or (coalesce(v ->> 'item_id', '') = '' and lower(trim(v ->> 'nome')) = lower(trim(ci.nome))))
  on conflict (opl_id, pergunta_id) do nothing;
end $$;
