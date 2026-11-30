-- Estrutura de instalação do veículo "TRACKER" (GM - Chevrolet), montada pela planilha 305 (OPL A1814, FUMPOM,
-- adaptação descaracterizada) em 27/11/2026, a pedido do usuário. O veículo não tinha estrutura nenhuma
-- (0 materiais, 0 regras), então nada é alterado: só se acrescentam linhas marcadas com o texto abaixo
-- (para desfazer: tracker_estrutura_a1814_reverter.sql).
--
-- Como a planilha foi lida (é a de UM carro: 4 Slimled na frente, 1 Interled8, 2 Interled2 atrás):
--  * Slimled4 G2 (vermelho 244 e branco 243, os itens vendidos; a planilha escreve 46 "fumê" e 145): material POR LUZ,
--    multiplicado por "Quantos na frente?" de cada um (mesmo padrão da Commander). Terminal e selo "-" da planilha
--    = terminal 33 e selo 35, 4 de cada por luz (regra do usuário de 28/10/2026).
--  * Interled2 (225): material por unidade, multiplicado por "Quantos atrás?" (a planilha traz o total das 2 luzes).
--  * Interled8 (220, o item vendido na OP; a planilha escreve 222 e o usuário disse que a estrutura é a mesma):
--    material por unidade, sempre (o 220 não tem a pergunta "Suporte oculto?"). Fita EVA 1454 = 0,05 (a planilha traz 0,8).
--    Foi gravado primeiro no 222 com a opção NÃO e movido para o 220 no mesmo dia, a pedido do usuário;
--    este arquivo mostra o estado final.
--  * Amplificador está na venda: material no item Amplificador (1177). Sirene D100S (1287): material do DRIVER.
--  * Chicotes viram REGRAS do veículo (nunca material no Conjunto Elétrico 1687, que é só o gatilho).
--    Derivação frontal: a planilha escreve o código 42 mas o nome é "4 luzes G2" = 41 (usei 41, como na Commander).

do $$
declare
  v_veiculo constant uuid := 'af10a188-735c-4084-93da-9a957e194b6a';
  v_marca constant text := 'Claude — planilha OPL A1814 (Tracker), 27/11/2026';
  v_n int;
  v_regra uuid;
  v_it jsonb;      -- código -> id do item
  v_cod text;
  r record;
  v_frente_243 constant uuid := '7cb611b3-1b74-4b37-90cd-4745463f4eee';   -- "Quantos na frente?" do 243
  v_frente_244 constant uuid := '2da581f6-0fbb-4e6b-a458-c250616a5069';   -- "Quantos na frente?" do 244
  v_atras_225 constant uuid := 'e1ffc377-39ea-4338-b8d2-b81cb84222a5';    -- "Quantos atrás?" do 225
begin
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_veiculo;
  if v_n <> 0 then raise exception 'O veículo já tem % materiais: nada foi gravado', v_n; end if;
  select count(*) into v_n from veiculo_regras where veiculo_id = v_veiculo;
  if v_n <> 0 then raise exception 'O veículo já tem % regras: nada foi gravado', v_n; end if;

  -- cada código tem de existir uma vez só, ativo
  select jsonb_object_agg(codigo, id) into v_it from cadastro_itens
  where ativo and codigo in ('243','244','225','220','1177','1287','1687','760','819','474','332','320','346','33','35',
    '893','1128','1132','1172','475','481','333','887','1130','1454','305','302','303','815','597','804','279','136','331',
    '64','41','114','782');
  for v_cod in select unnest(array['243','244','225','220','1177','1287','1687','760','819','474','332','320','346','33','35',
    '893','1128','1132','1172','475','481','333','887','1130','1454','305','302','303','815','597','804','279','136','331',
    '64','41','114','782']) loop
    select count(*) into v_n from cadastro_itens where codigo = v_cod and ativo;
    if v_n <> 1 then raise exception 'Item de código % não confere com o cadastro (% ativos)', v_cod, v_n; end if;
  end loop;
  -- os ids que a conferência dos itens vendidos da OP espera
  if v_it->>'244' <> '4aac14c3-b902-40d6-a328-212fb72ee7a3' or v_it->>'243' <> '8162203c-a568-40bb-abbb-d8a2618b758d'
     or v_it->>'1177' <> '56c49b3f-0e6b-452a-85e5-1153b1af7dfb' or v_it->>'1287' <> 'd92b6765-6097-488f-bf5b-3a16116b8d4c'
     or v_it->>'1687' <> '9639e126-3c06-4f5c-9ff0-7be2069e584f' then
    raise exception 'Os itens vendidos não conferem com o cadastro';
  end if;

  -- material por item vendido: (item, pergunta que multiplica, opção, código do material, quantidade, observação, ordem)
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id, opcao_id)
  select v_veiculo, (v_it->>x.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca, x.pergunta, x.opcao
  from (values
    -- Slimled4 G2 vermelho (244): 4 luzes na frente, em V na grade, por luz
    ('244', v_frente_244, null::uuid, '819', 1::numeric, 'Planilha 305: código 46 "fumê" = o Slimled 244 (fumê é só observação)', 1),
    ('244', v_frente_244, null, '474', 2, null, 2),
    ('244', v_frente_244, null, '332', 2, null, 3),
    ('244', v_frente_244, null, '320', 2, null, 4),
    ('244', v_frente_244, null, '346', 2, null, 5),
    ('244', v_frente_244, null, '760', 1, null, 6),
    ('244', v_frente_244, null, '33',  4, 'Planilha 305: terminal "-" = 33', 7),
    ('244', v_frente_244, null, '35',  4, 'Planilha 305: selo "-" = 35', 8),
    -- Slimled4 G2 branco (243)
    ('243', v_frente_243, null, '819', 1, 'Planilha 305: o código 145 é o azul; branco = 243', 1),
    ('243', v_frente_243, null, '474', 2, null, 2),
    ('243', v_frente_243, null, '332', 2, null, 3),
    ('243', v_frente_243, null, '320', 2, null, 4),
    ('243', v_frente_243, null, '346', 2, null, 5),
    ('243', v_frente_243, null, '760', 1, null, 6),
    ('243', v_frente_243, null, '33',  4, 'Planilha 305: terminal "-" = 33', 7),
    ('243', v_frente_243, null, '35',  4, 'Planilha 305: selo "-" = 35', 8),
    -- Interled2 vermelho (225) atrás, no vidro vigia: a planilha traz o total de 2 luzes, aqui vai por luz
    ('225', v_atras_225, null, '893',  1, null, 1),
    ('225', v_atras_225, null, '1128', 0.35, 'Planilha 305: 0,7 para as 2 luzes', 2),
    ('225', v_atras_225, null, '1132', 0.25, 'Planilha 305: 0,5 para as 2 luzes', 3),
    ('225', v_atras_225, null, '1172', 0.35, 'Planilha 305: 0,7 para as 2 luzes', 4),
    ('225', v_atras_225, null, '475',  1, null, 5),
    ('225', v_atras_225, null, '481',  1, null, 6),
    ('225', v_atras_225, null, '333',  1, null, 7),
    -- Interled8 (220, o vendido) no parabrisa, 1 unidade
    ('220', null::uuid, null::uuid, '887',  2, null, 1),
    ('220', null, null, '1130', 1, null, 2),
    ('220', null, null, '1454', 0.05, 'Planilha 305 traz 0,8; o usual é 0,05', 3),
    ('220', null, null, '1172', 1, null, 4),
    ('220', null, null, '305',  4, null, 5),
    -- Amplificador S100W (vendido): material no próprio item
    ('1177', null, null, '302', 4, null, 1),
    ('1177', null, null, '815', 1, null, 2),
    ('1177', null, null, '303', 4, null, 3),
    -- Sirene D100S: material do DRIVER da planilha
    ('1287', null, null, '597', 1, null, 1),
    ('1287', null, null, '33',  2, 'Planilha 305: terminal "-" = 33', 2),
    ('1287', null, null, '35',  2, 'Planilha 305: selo "-" = 35', 3),
    ('1287', null, null, '804', 1, null, 4),
    ('1287', null, null, '279', 2, null, 5),
    ('1287', null, null, '136', 2, null, 6),
    ('1287', null, null, '331', 2, null, 7)
  ) as x(item, pergunta, opcao, cod, qtd, obs, ordem);
  get diagnostics v_n = row_count;
  if v_n <> 38 then raise exception 'Esperava 38 materiais e gravei %', v_n; end if;

  -- regra 1: chicote principal, descaracterizado + bateria frontal
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Chicote principal: descaracterizado + bateria frontal', 0, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and ((p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado')
                            or (p.texto = 'A bateria é frontal ou traseira?' and o.rotulo = 'Frontal'));
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Esperava 2 condições de resposta e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'64')::uuid, 1, 'adicionar', 0);

  -- regra 2: derivação frontal para 4 luzes (2 brancos + 2 vermelhos na frente)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Derivação frontal para 4 luzes (2 brancos + 2 vermelhos na frente)', 1, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico) values
    (v_regra, 'quantidade', v_frente_243, 2),
    (v_regra, 'quantidade', v_frente_244, 2);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'41')::uuid, 1, 'adicionar', 0);

  -- regra 3: interligação da sirene com o amplificador S100W
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Interligação da sirene com o amplificador S100W', 2, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1177')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'114')::uuid, 1, 'adicionar', 0);

  -- regra 4: kit do chicote (Conjunto Elétrico vendido)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Kit do chicote: suporte do relé e porta-fusíveis (Conjunto Elétrico vendido)', 90, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1687')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values
    (v_regra, (v_it->>'782')::uuid, 1, 'adicionar', 0),
    (v_regra, (v_it->>'303')::uuid, 1, 'adicionar', 1);
end $$;
