-- Teste de fiscal_produtos_fornecedor.sql (09/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE PRODUTOS"). Roda como a conta de teste ZZTESTE com notas e fornecedor
-- INVENTADOS; o item usado é um qualquer do cadastro, só como alvo da ligação. Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; x jsonb; t timestamptz; t2 timestamptz; n int;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  cnpj constant text := '99999999000199';
  k1 constant text := '99999999999999999999999999999999999999999911';
  k2 constant text := '99999999999999999999999999999999999999999912';
  k3 constant text := '99999999999999999999999999999999999999999913';
  item uuid; item2 uuid; inativo uuid; conjunto uuid; forn uuid; pedido uuid;
begin
  select id into item from public.cadastro_itens where coalesce(ativo, true) and not coalesce(eh_conjunto_instalacao, false) order by codigo limit 1;
  select id into item2 from public.cadastro_itens where coalesce(ativo, true) and not coalesce(eh_conjunto_instalacao, false) and id <> item order by codigo limit 1;
  select id into inativo from public.cadastro_itens where ativo = false limit 1;
  select id into conjunto from public.cadastro_itens where eh_conjunto_instalacao limit 1;

  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, emissao_dia, destinatario_doc, empresa) values
    (k1, cnpj, 'ZZ FORNECEDOR VELHO', 77001, '2026-11-01', '00000000000191', 'ACN'),
    (k2, cnpj, 'ZZ FORNECEDOR', 77002, '2026-11-20', '00000000000191', 'ACN'),
    (k3, cnpj, 'ZZ FORNECEDOR', 77003, '2026-11-25', '00000000000191', 'ACN');
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, ncm) values
    (k1, 1, 'ZZ1', 'PARAFUSO VELHO', 'ce', 2, '73181500'),
    (k2, 1, ' ZZ1 ', 'PARAFUSO NOVO', 'CE ', 3, '73181500'),
    (k2, 2, 'ZZ1', 'PARAFUSO CAIXA', 'CX', 1, '73181500'),
    (k2, 3, 'ZZ2', 'ESTOPA', 'KG', 5, '63071000'),
    (k3, 1, 'ZZ1', 'PARAFUSO CANCELADO', 'CE', 99, '73181500');
  insert into public.fiscal_entradas_itens_valores (chave, n, valor_total) values (k1, 1, 10), (k2, 1, 30), (k2, 2, 5), (k2, 3, 7), (k3, 1, 1000);
  insert into public.fiscal_entradas_eventos (chave, tp_evento, cstat) values (k3, '110111', '135');
  insert into public.fiscal_entradas_tipos (chave, tipo, origem, itens) values (k2, 'industrializacao', 'pessoa', '{"3":{"tipo":"uso_consumo"}}'::jsonb);

  insert into public.compras_fornecedores (nome, nome_norm, cnpj_cpf) values ('ZZ Forn De Para', 'zz forn de para', '99.999.999/0001-99') returning id into forn;
  insert into public.pcp_pedidos_compra (descricao_material, fornecedor, numero_nf, status_compra, itens)
  values ('ZZ', 'zz forn de para', '077002', 'Comprado', jsonb_build_array(jsonb_build_object('nome', 'a', 'item_id', item), jsonb_build_object('nome', 'b', 'item_id', item2)))
  returning id into pedido;

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb, perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  begin
    perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'ligado', 'item_id', item, 'fator', 100));
    r := r || '<< FALHA a Logística ligou' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    quem só tem a Logística não liga' || E'\n'; end;
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb where id = zz;
  execute 'set local role authenticated';

  j := public.fiscal_produtos_das_notas();
  select e into x from jsonb_array_elements(j->'produtos') e where e->>'cnpj' = cnpj and e->>'codigo' = 'ZZ1' and e->>'unidade' = 'CE';
  r := r || case when x is not null and (x->>'notas')::int = 2 and (x->>'quantidade')::numeric = 5 and x->>'descricao' = 'PARAFUSO NOVO' and x->>'fornecedor' = 'ZZ FORNECEDOR' and x->>'grupo' = 'material'
    and x->'numeros' = '[77002, 77001]'::jsonb then 'OK    o produto junta as notas (sem a cancelada), com o nome e a descrição mais novos' else '<< FALHA produto ' || coalesce(x::text, 'nada') end || E'\n';
  r := r || case when (public.pode_ver_valores() and (x->>'valor')::numeric = 40) or (not public.pode_ver_valores() and x->>'valor' is null)
    then 'OK    o valor só vai para quem vê valores (' || public.pode_ver_valores()::text || ')' else '<< FALHA valor ' || coalesce(x->>'valor', 'nulo') end || E'\n';
  select count(*) into n from jsonb_array_elements(j->'produtos') e where e->>'cnpj' = cnpj;
  select e into x from jsonb_array_elements(j->'produtos') e where e->>'cnpj' = cnpj and e->>'codigo' = 'ZZ2';
  r := r || case when n = 3 and x->>'grupo' = 'outros' then 'OK    outra unidade é outro produto, e o item de outro tipo segue o tipo dele' else '<< FALHA ' || n || ' ' || coalesce(x->>'grupo', '') end || E'\n';
  select count(*) into n from jsonb_array_elements(j->'pedidos') e where e->>'cnpj' = cnpj and e->'nfs' = '["77002"]'::jsonb;
  r := r || case when n = 2 then 'OK    o que já se comprou dele vem com o pedido e a nota' else '<< FALHA pedidos ' || n end || E'\n';

  begin
    perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'NAOHA', 'unidade', 'CE', 'situacao', 'nao_e_item'));
    r := r || '<< FALHA produto inventado' || E'\n';
  exception when sqlstate 'LP003' then r := r || 'OK    produto que nota nenhuma traz é recusado' || E'\n'; end;
  begin
    perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'talvez'));
    r := r || '<< FALHA situação inventada' || E'\n';
  exception when sqlstate 'LP004' then r := r || 'OK    resposta fora da lista é recusada' || E'\n'; end;
  begin
    perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'ligado', 'item_id', gen_random_uuid(), 'fator', 100));
    r := r || '<< FALHA item inexistente' || E'\n';
  exception when sqlstate 'LP005' then r := r || 'OK    item que não existe é recusado' || E'\n'; end;
  if inativo is not null then
    begin
      perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'ligado', 'item_id', inativo, 'fator', 100));
      r := r || '<< FALHA item inativo' || E'\n';
    exception when sqlstate 'LP005' then r := r || 'OK    item desativado é recusado' || E'\n'; end;
  end if;
  if conjunto is not null then
    begin
      perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'ligado', 'item_id', conjunto, 'fator', 1));
      r := r || '<< FALHA conjunto elétrico' || E'\n';
    exception when sqlstate 'LP005' then r := r || 'OK    o Conjunto Elétrico é recusado' || E'\n'; end;
  end if;
  begin
    perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'ligado', 'item_id', item, 'fator', 0));
    r := r || '<< FALHA fator zero' || E'\n';
  exception when sqlstate 'LP006' then r := r || 'OK    fator zero é recusado' || E'\n'; end;
  begin
    perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'ligado', 'item_id', item));
    r := r || '<< FALHA sem fator' || E'\n';
  exception when sqlstate 'LP006' then r := r || 'OK    ligar sem fator é recusado' || E'\n'; end;

  j := public.fiscal_produto_ligar(jsonb_build_object('cnpj', '99.999.999/0001-99', 'codigo', ' ZZ1', 'unidade', 'ce', 'situacao', 'ligado', 'item_id', item, 'fator', 100));
  select ligado_em into t from public.fiscal_produtos_fornecedor where emitente_cnpj = cnpj and codigo = 'ZZ1' and unidade = 'CE' and situacao = 'ligado' and item_id = item and fator = 100 and descricao = 'PARAFUSO NOVO' and ligado_por_id = zz;
  r := r || case when t is not null and t = (j->>'ligado_em')::timestamptz then 'OK    o Compras liga, com o fator, a descrição da nota que vale e quem fez' else '<< FALHA ligar' end || E'\n';
  begin
    perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'ligado', 'item_id', item2, 'fator', 1));
    r := r || '<< FALHA gravou por cima sem ter lido' || E'\n';
  exception when sqlstate 'LP002' then r := r || 'OK    quem não leu a resposta de agora não grava por cima' || E'\n'; end;
  j := public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'ligado', 'item_id', item2, 'fator', 0.5, 'antes', t));
  select ligado_em into t2 from public.fiscal_produtos_fornecedor where emitente_cnpj = cnpj and codigo = 'ZZ1' and unidade = 'CE' and item_id = item2 and fator = 0.5
    and jsonb_array_length(historico) = 1 and historico->0->>'item_id' = item::text and (historico->0->>'fator')::numeric = 100;
  r := r || case when t2 is not null and t2 > t then 'OK    mudar guarda o que havia antes' else '<< FALHA mudança' end || E'\n';
  begin
    perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'desligado', 'antes', t));
    r := r || '<< FALHA horário velho' || E'\n';
  exception when sqlstate 'LP002' then r := r || 'OK    horário velho é recusado' || E'\n'; end;
  j := public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CE', 'situacao', 'desligado', 'antes', t2, 'item_id', item, 'fator', 9));
  r := r || case when exists (select 1 from public.fiscal_produtos_fornecedor where emitente_cnpj = cnpj and codigo = 'ZZ1' and unidade = 'CE' and situacao = 'desligado' and item_id is null and fator is null and jsonb_array_length(historico) = 2)
    then 'OK    desfazer não apaga a linha' else '<< FALHA desligar' end || E'\n';
  j := public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ2', 'unidade', 'KG', 'situacao', 'nao_e_item', 'item_id', item, 'fator', 3));
  r := r || case when exists (select 1 from public.fiscal_produtos_fornecedor where emitente_cnpj = cnpj and codigo = 'ZZ2' and situacao = 'nao_e_item' and item_id is null and fator is null)
    then 'OK    "não é item nosso" não guarda item nem fator' else '<< FALHA nao_e_item' end || E'\n';
  begin
    perform public.fiscal_produto_ligar(jsonb_build_object('cnpj', cnpj, 'codigo', 'ZZ1', 'unidade', 'CX', 'situacao', 'desligado'));
    r := r || '<< FALHA desfez o que não havia' || E'\n';
  exception when sqlstate 'LP002' then r := r || 'OK    não há o que desfazer sem resposta' || E'\n'; end;
  j := public.fiscal_produtos_das_notas();
  select count(*) into n from jsonb_array_elements(j->'ligacoes') e where e->>'cnpj' = cnpj and e->>'quem' is not null;
  r := r || case when n = 2 then 'OK    as respostas voltam na leitura, com o nome de quem fez' else '<< FALHA ligacoes ' || n end || E'\n';
  begin
    insert into public.fiscal_produtos_fornecedor (emitente_cnpj, codigo, situacao) values (cnpj, 'DIRETO', 'nao_e_item');
    r := r || '<< FALHA gravou direto na tabela' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    ninguém grava direto na tabela' || E'\n'; end;
  begin
    delete from public.fiscal_produtos_fornecedor where emitente_cnpj = cnpj;
    r := r || '<< FALHA apagou' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    ninguém apaga' || E'\n'; end;
  execute 'reset role';
  execute 'set local role anon';
  begin
    perform public.fiscal_produtos_das_notas();
    r := r || '<< FALHA a chave pública leu' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não lê' || E'\n'; end;
  begin
    perform public.fiscal_produto_ligar('{}'::jsonb);
    r := r || '<< FALHA a chave pública gravou' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    nem grava' || E'\n'; end;
  execute 'reset role';
  raise exception E'TESTE PRODUTOS (tudo desfeito)\n%', r;
end $teste$;
