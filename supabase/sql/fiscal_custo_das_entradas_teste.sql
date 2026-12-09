-- Teste de fiscal_custo_das_entradas.sql (09/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE CUSTO"). Roda como a conta de teste ZZTESTE com notas, fornecedor e
-- ligações INVENTADOS; o item usado é um qualquer do cadastro, só como alvo da ligação. Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; x jsonb; n int;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  cnpj constant text := '99999999000199';
  cnpj2 constant text := '99999999000299';
  k1 constant text := '99999999999999999999999999999999999999999921';
  k2 constant text := '99999999999999999999999999999999999999999922';
  k3 constant text := '99999999999999999999999999999999999999999923';
  k4 constant text := '99999999999999999999999999999999999999999924';
  k5 constant text := '99999999999999999999999999999999999999999925';
  k6 constant text := '99999999999999999999999999999999999999999926';
  item uuid; item2 uuid;
begin
  select id into item from public.cadastro_itens where coalesce(ativo, true) and not coalesce(eh_conjunto_instalacao, false) order by codigo limit 1;
  select id into item2 from public.cadastro_itens where coalesce(ativo, true) and not coalesce(eh_conjunto_instalacao, false) and id <> item order by codigo limit 1;

  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, emissao_dia, destinatario_doc, empresa) values
    (k1, cnpj, 'ZZ FORNECEDOR', 88001, '2026-11-01', '00000000000191', 'ACN'),
    (k2, cnpj, 'ZZ FORNECEDOR', 88002, '2026-11-20', '00000000000191', 'ACN'),
    (k3, cnpj, 'ZZ FORNECEDOR', 88003, '2026-11-25', '00000000000191', 'ACN'),
    (k4, cnpj, 'ZZ FORNECEDOR', 88004, '2026-11-22', '00000000000272', 'DETECH'),
    (k5, cnpj, 'ZZ FORNECEDOR', 88005, '2026-11-26', '00000000000191', 'ACN'),
    (k6, cnpj2, 'ZZ OUTRO FORNECEDOR', 99001, '2026-11-27', '00000000000191', 'ACN');
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, ncm, cest, cfop, origem) values
    (k1, 1, 'ZZ1', 'PARAFUSO', 'CE', 2, '73181500', null, '5102', '0'),
    (k2, 1, ' ZZ1 ', 'PARAFUSO', 'ce ', 3, '73181500', null, '5102', '0'),
    (k2, 2, 'ZZ2', 'ESTOPA', 'KG', 5, '63071000', null, '5102', '0'),
    (k3, 1, 'ZZ1', 'PARAFUSO CANCELADO', 'CE', 99, '73181500', null, '5102', '0'),
    (k4, 1, 'ZZ1', 'PARAFUSO', 'CE', 1, '73181500', null, '5102', '0'),
    (k5, 1, 'ZZ1', 'PARAFUSO NA REMESSA', 'CE', 7, '73181500', null, '5901', '0'),
    (k6, 1, 'ZZ1', 'PRODUTO DE OUTRO FORNECEDOR', 'CE', 4, '73181500', null, '5102', '0');
  insert into public.fiscal_entradas_itens_valores (chave, n, valor_unitario, valor_total, valor_frete, valor_desconto, valor_outras, valor_ipi, valor_st) values
    (k1, 1, 100, 200, 5, 15, 0, 10, 0),
    (k2, 1, 110, 330, 0, 0, 0, 33, 0),
    (k2, 2, 3, 15, 0, 0, 0, 0, 0),
    (k3, 1, 100, 9900, 0, 0, 0, 0, 0),
    (k4, 1, 120, 120, 0, 0, 0, 0, 0),
    (k5, 1, 100, 700, 0, 0, 0, 0, 0),
    (k6, 1, 50, 200, 0, 0, 0, 0, 0);
  insert into public.fiscal_entradas_eventos (chave, tp_evento, cstat) values (k3, '110111', '135');
  insert into public.fiscal_entradas_tipos (chave, tipo, origem) values (k1, 'industrializacao', 'pessoa'), (k2, 'industrializacao', 'pessoa'), (k4, 'revenda', 'pessoa'), (k5, 'remessa_cliente', 'pessoa');

  -- ligações: ZZ1 em cento vira 100 do nosso item; a estopa é de outro item; o outro fornecedor está desfeito; ZZ1 em CX não existe
  insert into public.fiscal_produtos_fornecedor (emitente_cnpj, codigo, unidade, situacao, item_id, fator) values
    (cnpj, 'ZZ1', 'CE', 'ligado', item, 100),
    (cnpj, 'ZZ2', 'KG', 'ligado', item2, 1),
    (cnpj2, 'ZZ1', 'CE', 'nao_e_item', null, null);

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);

  -- 1) quem só tem a Logística não lê o histórico
  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  execute 'set local role authenticated';
  j := public.fiscal_custo_das_entradas(array[item]);
  r := r || case when (j->>'pode_ler')::boolean is false and jsonb_array_length(j->'linhas') = 0
    then 'OK    quem só tem a Logística não lê o histórico (pode_ler falso, nenhuma linha)' else '<< FALHA a Logística leu ' || j::text end || E'\n';
  execute 'reset role';

  -- 2) Compras, SEM "Ver valores": a tela sabe o motivo e não recebe linha
  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb, ver_valores = false where id = zz;
  execute 'set local role authenticated';
  j := public.fiscal_custo_das_entradas(array[item]);
  r := r || case when (j->>'pode_ler')::boolean and (j->>'ver_valores')::boolean is false and jsonb_array_length(j->'linhas') = 0
    then 'OK    sem "Ver valores" não vem linha, e a resposta diz o motivo' else '<< FALHA sem ver valores ' || j::text end || E'\n';
  execute 'reset role';

  -- 3) Compras com "Ver valores": as linhas do item, sem a cancelada, sem a remessa de cliente, sem o produto desligado
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';
  j := public.fiscal_custo_das_entradas(array[item]);
  select count(*) into n from jsonb_array_elements(j->'linhas');
  r := r || case when (j->>'ver_valores')::boolean and n = 3 then 'OK    o item tem 3 entradas (cancelada, remessa e outro fornecedor ficam de fora)' else '<< FALHA ' || n || ' linhas: ' || (j->'linhas')::text end || E'\n';
  -- a ordem é pelo DIA da nota (22/11, 20/11, 01/11), não pelo número: a nota 88004 é da outra empresa e saiu depois da 88002
  r := r || case when (j->'linhas'->0->>'numero') = '88004' and (j->'linhas'->1->>'numero') = '88002' and (j->'linhas'->2->>'numero') = '88001'
    then 'OK    em ordem da mais nova para a mais antiga' else '<< FALHA ordem ' || (j->'linhas')::text end || E'\n';
  select e into x from jsonb_array_elements(j->'linhas') e where e->>'numero' = '88001';
  r := r || case when x is not null and (x->>'fator')::numeric = 100 and (x->>'quantidade')::numeric = 2 and (x->>'valor_total')::numeric = 200
      and (x->>'valor_frete')::numeric = 5 and (x->>'valor_desconto')::numeric = 15 and (x->>'valor_ipi')::numeric = 10 and x->>'empresa' = 'ACN'
      and x->>'tipo' = 'industrializacao' and x->>'ncm' = '73181500' and x->>'cfop' = '5102' and x->>'fornecedor' = 'ZZ FORNECEDOR'
    then 'OK    a linha leva o fator, a quantidade e tudo o que a nota cobrou, com a empresa e o tipo' else '<< FALHA linha ' || coalesce(x::text, 'nada') end || E'\n';
  select e into x from jsonb_array_elements(j->'linhas') e where e->>'numero' = '88002';
  r := r || case when x is not null and btrim(x->>'codigo') = 'ZZ1' and x->>'unidade' = 'CE' then 'OK    código e unidade casam sem espaço e sem maiúscula' else '<< FALHA casamento ' || coalesce(x::text, 'nada') end || E'\n';
  select e into x from jsonb_array_elements(j->'linhas') e where e->>'numero' = '88004';
  r := r || case when x is not null and x->>'empresa' = 'DETECH' then 'OK    a nota da outra empresa vem com a empresa dela' else '<< FALHA empresa ' || coalesce(x::text, 'nada') end || E'\n';

  -- 4) só as N mais novas de cada item em cada empresa
  j := public.fiscal_custo_das_entradas(array[item], 1);
  select count(*) into n from jsonb_array_elements(j->'linhas');
  r := r || case when n = 2 and (select count(*) from jsonb_array_elements(j->'linhas') e where e->>'numero' in ('88002', '88004')) = 2
    then 'OK    por empresa só a mais nova (ACN 88002, DETECH 88004)' else '<< FALHA por item ' || (j->'linhas')::text end || E'\n';

  -- 5) dois itens de uma vez, e lista vazia ou nula
  j := public.fiscal_custo_das_entradas(array[item, item2]);
  select count(*) into n from jsonb_array_elements(j->'linhas') e where e->>'item_id' = item2::text;
  r := r || case when n = 1 and (select (e->>'fator')::numeric from jsonb_array_elements(j->'linhas') e where e->>'item_id' = item2::text) = 1
    then 'OK    dois itens numa chamada só' else '<< FALHA dois itens ' || n end || E'\n';
  j := public.fiscal_custo_das_entradas(null);
  r := r || case when jsonb_array_length(j->'linhas') = 0 then 'OK    lista nula não devolve nada' else '<< FALHA lista nula' end || E'\n';
  j := public.fiscal_custo_das_entradas('{}'::uuid[]);
  r := r || case when jsonb_array_length(j->'linhas') = 0 then 'OK    lista vazia não devolve nada' else '<< FALHA lista vazia' end || E'\n';
  execute 'reset role';

  -- 6) produto desligado deixa o item sem histórico (a leitura acompanha a ligação)
  update public.fiscal_produtos_fornecedor set situacao = 'desligado', item_id = null, fator = null where emitente_cnpj = cnpj and codigo = 'ZZ1';
  execute 'set local role authenticated';
  j := public.fiscal_custo_das_entradas(array[item]);
  r := r || case when jsonb_array_length(j->'linhas') = 0 then 'OK    desfeita a ligação, o histórico do item some' else '<< FALHA ligação desfeita' end || E'\n';
  execute 'reset role';

  -- 7) a chave pública não executa
  execute 'set local role anon';
  begin
    perform public.fiscal_custo_das_entradas(array[item]);
    r := r || '<< FALHA a chave pública leu' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não lê' || E'\n'; end;
  execute 'reset role';
  raise exception E'TESTE CUSTO (tudo desfeito)\n%', r;
end $teste$;
