-- Teste de licitacoes_instrumentos_l3a_leitura.sql (30/11/2026): TUDO DESFEITO no fim (o relatorio volta na mensagem de erro "TESTE INSTRUMENTOS L3A LEITURA").
-- Roda como a conta de teste ZZTESTE; o perfil, as abas e o "Ver valores" dela sao trocados por instantes (desfeito junto) para provar quem le o que.
-- Qualquer linha com "<< FALHA" e defeito.
do $teste$
declare
  r text := ''; n int; j jsonb; a jsonb; b jsonb; lv uuid; iid uuid; i1 uuid; i2 uuid; e1 uuid; e2 uuid; ts1 timestamptz; ts2 timestamptz; t0 timestamptz; ms numeric; iid2 uuid;
  eu constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) values ('ZZTESTE PE 9/2026', 'ZZTESTE ORGAO', 'ZZTESTE portal', 'Vencida', 'ACN') returning id into lv;
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["licitacoes"]'::jsonb, ver_valores = true where id = eu;
  execute 'set local role authenticated';

  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', 'PE 9/2026', 'empresa', 'ACN', 'vigencia_fim', hoje + 300));
  iid := (j->>'id')::uuid;
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(
        jsonb_build_object('numero', '1', 'descricao', 'Carreta UTV', 'unidade', 'un', 'quantidade_registrada', 10.5, 'valor_unitario', 1000.5),
        jsonb_build_object('numero', '2', 'descricao', 'Kit de pecas', 'unidade', 'cj', 'quantidade_registrada', 5)));
  select id into i1 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '1';
  select id into i2 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '2';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-A', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 6.25), jsonb_build_object('item_id', i2, 'quantidade', 1))));
  e1 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-B', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 2))));
  e2 := (j->>'id')::uuid;
  select atualizado_em into ts2 from public.licitacao_empenhos where id = e2;
  j := public.licitacao_empenho_cancelar(e2, 'teste do cancelado na leitura', ts2);

  -- 1) quem ve valores: tudo, com os precos
  j := public.licitacao_instrumento_detalhe(iid);
  r := r || (case when (j->>'ve_valores')::boolean and jsonb_array_length(j->'itens') = 2 and jsonb_array_length(j->'empenhos') = 2 then 'OK    quem ve valores recebe os 2 itens e os 2 empenhos (o cancelado tambem)' else '<< FALHA leitura com valores: ' || left(j::text, 300) end) || E'\n';
  r := r || (case when j->'itens'->0->>'numero' = '1' and j->'itens'->1->>'numero' = '2' then 'OK    os itens vem na ordem da ata' else '<< FALHA ordem dos itens' end) || E'\n';
  r := r || (case when (j->'itens'->0->>'valor_unitario')::numeric = 1000.5 and (j->'itens'->0) ? 'valor_unitario' and (j->'itens'->1) ? 'valor_unitario' and jsonb_typeof(j->'itens'->1->'valor_unitario') = 'null'
             then 'OK    o preco do item vem (1000,5) e o item sem preco traz a chave com valor nulo ("ninguem informou")' else '<< FALHA preco do item: ' || (j->'itens')::text end) || E'\n';
  r := r || (case when jsonb_typeof(j->'itens'->0->'quantidade_registrada') = 'number' and (j->'itens'->0->>'quantidade_registrada')::numeric = 10.5 then 'OK    a quantidade registrada vem como numero (10,5)' else '<< FALHA tipo da quantidade' end) || E'\n';
  r := r || (case when j->'empenhos'->0->>'numero_ne' = 'NE-B' and j->'empenhos'->0->>'situacao' = 'cancelado' and j->'empenhos'->1->>'numero_ne' = 'NE-A' then 'OK    o mais novo vem primeiro (o cancelado continua na lista, com a situacao)' else '<< FALHA ordem dos empenhos' end) || E'\n';
  a := j->'empenhos'->1;
  r := r || (case when jsonb_array_length(a->'linhas') = 2 and jsonb_array_length(a->'historico') = 1 and a->>'forma' = 'gerenciador' then 'OK    o empenho vem com as 2 linhas e o historico dele' else '<< FALHA linhas ou historico: ' || a::text end) || E'\n';
  select x into b from jsonb_array_elements(a->'linhas') x where x->>'item_id' = i1::text;
  r := r || (case when (b->>'quantidade')::numeric = 6.25 and (b->>'valor_unitario')::numeric = 1000.5 then 'OK    a linha do item 1: 6,25 e a copia do preco (1000,5)' else '<< FALHA linha do item 1: ' || coalesce(b::text, '-') end) || E'\n';
  select x into b from jsonb_array_elements(a->'linhas') x where x->>'item_id' = i2::text;
  r := r || (case when (b->>'quantidade')::numeric = 1 and b ? 'valor_unitario' and jsonb_typeof(b->'valor_unitario') = 'null' then 'OK    a linha do item sem preco: chave presente e nula' else '<< FALHA linha do item 2: ' || coalesce(b::text, '-') end) || E'\n';
  select atualizado_em into ts1 from public.licitacao_empenhos where id = e1;
  r := r || (case when (a->>'atualizado_em')::timestamptz = ts1 then 'OK    o carimbo de edicao volta inteiro (com os microssegundos): serve para a trava de quem mexeu antes' else '<< FALHA carimbo: ' || (a->>'atualizado_em') || ' x ' || ts1 end) || E'\n';

  -- 2) quem nao ve valores: as chaves de preco nem existem
  execute 'reset role'; update public.auth_usuarios set ver_valores = false where id = eu; execute 'set local role authenticated';
  j := public.licitacao_instrumento_detalhe(iid);
  select count(*) into n from jsonb_array_elements(j->'itens') x where x ? 'valor_unitario';
  r := r || (case when not (j->>'ve_valores')::boolean and jsonb_array_length(j->'itens') = 2 and n = 0 then 'OK    sem "Ver valores": os itens vem sem a chave de preco e ve_valores diz falso' else '<< FALHA itens sem valores: ' || n || ' ' || left(j::text, 200) end) || E'\n';
  select count(*) into n from jsonb_array_elements(j->'empenhos') e, jsonb_array_elements(e->'linhas') x where x ? 'valor_unitario';
  r := r || (case when jsonb_array_length(j->'empenhos') = 2 and n = 0 then 'OK    sem "Ver valores": as linhas dos empenhos tambem vem sem preco' else '<< FALHA linhas sem valores: ' || n end) || E'\n';
  r := r || (case when (j->'itens'->0->>'quantidade_registrada')::numeric = 10.5 then 'OK    sem "Ver valores" as quantidades continuam' else '<< FALHA quantidade sem valores' end) || E'\n';

  -- 3) sem a aba Licitacoes: listas vazias (nao erro) e ve_valores falso
  execute 'reset role'; update public.auth_usuarios set abas_permitidas = '["rh"]'::jsonb, ver_valores = true where id = eu; execute 'set local role authenticated';
  j := public.licitacao_instrumento_detalhe(iid);
  r := r || (case when jsonb_array_length(j->'itens') = 0 and jsonb_array_length(j->'empenhos') = 0 then 'OK    sem a aba Licitacoes as listas voltam vazias' else '<< FALHA leu sem a aba: ' || left(j::text, 200) end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set abas_permitidas = '["licitacoes"]'::jsonb where id = eu; execute 'set local role authenticated';

  -- 4) instrumento que nao existe: listas vazias
  j := public.licitacao_instrumento_detalhe(gen_random_uuid());
  r := r || (case when jsonb_array_length(j->'itens') = 0 and jsonb_array_length(j->'empenhos') = 0 then 'OK    instrumento que nao existe: listas vazias' else '<< FALHA instrumento inexistente' end) || E'\n';

  -- 5) direitos de execucao
  execute 'reset role';
  r := r || (case when not has_function_privilege('anon', 'public.licitacao_instrumento_detalhe(uuid)', 'execute') and has_function_privilege('authenticated', 'public.licitacao_instrumento_detalhe(uuid)', 'execute')
             then 'OK    a chave publica nao executa a leitura; quem entrou executa' else '<< FALHA direito de execucao' end) || E'\n';

  -- 6) custo: uma ata com 300 itens e 100 empenhos de 10 linhas (1.000 linhas, com preco em tudo)
  insert into public.licitacao_instrumentos (licitacao_id, tipo, numero, empresa, vigencia_fim, criado_em, atualizado_em) values (lv, 'ata_srp', 'CARGA GRANDE', 'ACN', hoje + 100, now(), now()) returning id into iid2;
  insert into public.licitacao_instrumento_itens (instrumento_id, ordem, numero, descricao, unidade, quantidade_registrada) select iid2, g, g::text, 'Item ' || g, 'un', 1000 from generate_series(1, 300) g;
  insert into public.licitacao_instrumento_itens_valores (item_id, valor_unitario) select id, 10 from public.licitacao_instrumento_itens where instrumento_id = iid2;
  insert into public.licitacao_empenhos (instrumento_id, numero_ne, forma) select iid2, 'NE' || g, 'gerenciador' from generate_series(1, 100) g;
  insert into public.licitacao_empenho_itens (empenho_id, item_id, quantidade)
    select e.id, it.id, 1 from public.licitacao_empenhos e join public.licitacao_instrumento_itens it on it.instrumento_id = e.instrumento_id
     where e.instrumento_id = iid2 and it.ordem <= 10;
  insert into public.licitacao_empenho_itens_valores (empenho_item_id, valor_unitario) select ei.id, 10 from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id where e.instrumento_id = iid2;
  execute 'set local role authenticated';
  perform public.licitacao_instrumento_detalhe(iid2);
  t0 := clock_timestamp(); j := public.licitacao_instrumento_detalhe(iid2); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when jsonb_array_length(j->'itens') = 300 and jsonb_array_length(j->'empenhos') = 100 and ms < 300
             then 'OK    ata com 300 itens e 100 empenhos de 10 linhas (1.000 linhas) lida em ' || round(ms) || ' ms (' || round(length(j::text) / 1024.0) || ' KB de resposta)'
             else '<< FALHA leitura grande: ' || jsonb_array_length(j->'itens') || '/' || jsonb_array_length(j->'empenhos') || ' em ' || round(ms) || ' ms' end) || E'\n';

  raise exception 'TESTE INSTRUMENTOS L3A LEITURA%', E'\n' || r;
end $teste$;
