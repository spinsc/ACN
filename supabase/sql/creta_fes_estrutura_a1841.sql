-- Estrutura de instalação da CRETA COMFORT do FUNDO ESTADUAL DE SAÚDE (OP A1841.2612), montada pela planilha
-- "313 - OPL A1841 - FES - CRETA COMFORT", a pedido do Matheus em 14/12/2026: "não é adaptação padrão".
--
-- Como o Fastback em 11/12/2026: o caso que não é do carro todo vira um veículo À PARTE, DESATIVADO (não aparece para OP nova), e só a
-- A1841 passa para ele. A "Creta Comfort" e as outras OPs dela não mudam. O texto "Creta Comfort" do campo Modelo da OP não muda.
--
-- Decisões do Matheus (14/12/2026):
--  * barra: a padrão (210, já vendida); "é a mesma coisa da U200W, o que muda só é a ligação". A venda não muda e o amplificador que vem
--    junto com a barra (1177) continua; o material do amplificador (303 x 4) fica nele;
--  * suporte de unha da barra: 3921 (a planilha escreve 925, que é o "Unha New Creta");
--  * chicotes exatamente os da planilha: 69, 89, 782, 2159, 48, 49;
--  * traseira e laterais como está na planilha: 6 conectores, 24 terminais, 24 selos e 12 parafusos 297 em cada uma (4 Nucleon rubi).
--
-- Como a planilha foi lida:
--  * frente (4 Nucleon rubi 2911 + 2 brancos 2913): material por luz, multiplicado por "Quantos na frente?";
--  * traseira e laterais: regras com quantidade fixa por carro (os totais da planilha não dividem por luz);
--  * terminais e selos "ITEM FANT" / "-" = 33 e 35;
--  * driver (2 sirenes D100S): 282 x 2, 340 x 2, 136 x 2, 597 x 1, 33 x 2, 35 x 2 e 882 x 1 por sirene; sem o suporte de amplificador
--    da Creta padrão (3903, 3527, 339, 138), que a planilha não traz.
-- Para desfazer: creta_fes_estrutura_a1841_reverter.sql.

do $$
declare
  v_creta constant uuid := '4819e790-0405-42b1-b81a-51a55e010938';   -- Creta Comfort
  v_marca constant text := 'Matheus Spinelli — planilha OPL A1841 (Creta FES), 14/12/2026';
  v_nome constant text := 'Creta Comfort — FES (OP A1841)';
  v_codigos constant text[] := array['210','1287','2911','2913','1177','1687',
    '139','760','33','35','328','1454','587','3921','282','340','136','597','882',
    '819','474','332','320','346','297','303','69','89','782','2159','48','49'];
  v_it jsonb;
  v_cod text;
  v_n int;
  v_novo uuid;
  v_op uuid;
  v_user uuid;
  v_carac uuid;
  v_frontal uuid;
  v_atras uuid;
  v_regra uuid;
begin
  select count(*) into v_n from veiculos where criado_por_nome = v_marca;
  if v_n <> 0 then raise exception 'O veículo à parte já existe: nada foi gravado'; end if;
  select id into v_op from oples where opl = 'A1841.2612' and veiculo_id = v_creta;
  if v_op is null then raise exception 'A OP A1841.2612 não está na Creta Comfort: nada foi gravado'; end if;
  select id into v_user from auth_usuarios where nome = 'MATHEUS SPINELLI';
  if v_user is null then raise exception 'Usuário MATHEUS SPINELLI não achado: nada foi gravado'; end if;

  foreach v_cod in array v_codigos loop
    select count(*) into v_n from cadastro_itens where codigo = v_cod and ativo;
    if v_n <> 1 then raise exception 'Item de código % não confere com o cadastro (% ativos)', v_cod, v_n; end if;
  end loop;
  select jsonb_object_agg(codigo, id) into v_it from cadastro_itens where ativo and codigo = any (v_codigos);

  -- respostas "Caracterizado" e "Frontal": as mesmas da regra do chicote principal da Creta Comfort
  select c.opcao_id into v_carac from veiculo_regras r join veiculo_regra_condicoes c on c.regra_id = r.id
    join item_pergunta_opcoes o on o.id = c.opcao_id
   where r.veiculo_id = v_creta and r.ordem = 0 and o.rotulo = 'Caracterizado';
  select c.opcao_id into v_frontal from veiculo_regras r join veiculo_regra_condicoes c on c.regra_id = r.id
    join item_pergunta_opcoes o on o.id = c.opcao_id
   where r.veiculo_id = v_creta and r.ordem = 0 and o.rotulo = 'Frontal';
  select id into v_atras from item_perguntas where item_id = (v_it->>'2911')::uuid and opcao_pai_id is null and texto = 'Quantos atrás?';
  if v_carac is null or v_frontal is null or v_atras is null then raise exception 'Pergunta ou resposta não achada: nada foi gravado'; end if;

  insert into veiculos (tipo, marca, modelo, nome_exibicao, nome_norm, ano_de, ano_ate, fipe_modelo_id, fipe_codigo, observacoes, ativo, criado_por_nome)
  select tipo, marca, v_nome, v_nome, 'hyundai creta comfort fes op a1841', ano_de, ano_ate, fipe_modelo_id, fipe_codigo,
    'Só para a OP A1841.2612 (Fundo Estadual de Saúde). NÃO é o padrão da Creta: não ativar para OP nova. Planilha 313, 14/12/2026.',
    false, v_marca
  from veiculos where id = v_creta returning id into v_novo;

  -- ── material por item vendido ────────────────────────────────────────────
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v_novo, (v_it->>x.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca, pf.id
  from (values
    -- barra G2 (210)
    ('210', false, '139',  2::numeric, null::text, 1),
    ('210', false, '760',  1,   null, 2),
    ('210', false, '33',   4,   'Planilha 313: terminal "-" = 33', 3),
    ('210', false, '35',   4,   'Planilha 313: selo "-" = 35', 4),
    ('210', false, '328',  6,   null, 5),
    ('210', false, '1454', 0.3, null, 6),
    ('210', false, '587',  1,   null, 7),
    ('210', false, '3921', 2,   'Planilha 313 escreve 925; o Matheus escolheu o 3921 em 14/12/2026', 8),
    -- driver, por sirene D100S (1287)
    ('1287', false, '282', 2, null, 1),
    ('1287', false, '340', 2, null, 2),
    ('1287', false, '136', 2, null, 3),
    ('1287', false, '597', 1, null, 4),
    ('1287', false, '33',  2, 'Planilha 313: terminal "-" = 33', 5),
    ('1287', false, '35',  2, 'Planilha 313: selo "-" = 35', 6),
    ('1287', false, '882', 1, null, 7),
    -- amplificador que vem com a barra (1177)
    ('1177', false, '303', 4, null, 1),
    -- Nucleon rubi da frente, por luz
    ('2911', true, '760', 1, null, 1),
    ('2911', true, '33',  4, 'Planilha 313: terminal sem código = 33', 2),
    ('2911', true, '35',  4, 'Planilha 313: selo sem código = 35', 3),
    ('2911', true, '819', 1, null, 4),
    ('2911', true, '474', 2, null, 5),
    ('2911', true, '332', 2, null, 6),
    ('2911', true, '320', 2, null, 7),
    ('2911', true, '346', 2, null, 8),
    -- Nucleon branco da frente, por luz
    ('2913', true, '760', 1, null, 1),
    ('2913', true, '33',  4, 'Planilha 313: terminal sem código = 33', 2),
    ('2913', true, '35',  4, 'Planilha 313: selo sem código = 35', 3),
    ('2913', true, '819', 1, null, 4),
    ('2913', true, '474', 2, null, 5),
    ('2913', true, '332', 2, null, 6),
    ('2913', true, '320', 2, null, 7),
    ('2913', true, '346', 2, null, 8)
  ) as x(item, por_frente, cod, qtd, obs, ordem)
  left join item_perguntas pf on x.por_frente and pf.item_id = (v_it->>x.item)::uuid and pf.opcao_pai_id is null and pf.texto = 'Quantos na frente?';
  get diagnostics v_n = row_count;
  if v_n <> 32 then raise exception 'Esperava 32 materiais e gravei %', v_n; end if;
  select count(*) into v_n from veiculo_item_materiais m join cadastro_itens i on i.id = m.item_id
   where m.veiculo_id = v_novo and i.codigo in ('2911','2913') and m.multiplicar_pergunta_id is null;
  if v_n <> 0 then raise exception '% materiais do Nucleon ficaram sem a pergunta de quantidade: nada foi gravado', v_n; end if;

  -- ── regras (quantidade por carro) ────────────────────────────────────────
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_novo, 'Chicote principal: caracterizado + bateria frontal + barra (ligação U200W)', 0, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'210')::uuid);
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id) values (v_regra, 'resposta', v_carac), (v_regra, 'resposta', v_frontal);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'69')::uuid, 1, 'adicionar', 1);

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_novo, 'Interligação da sirene com a barra G2 (U200W)', 1, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1287')::uuid), (v_regra, 'item', (v_it->>'210')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'89')::uuid, 1, 'adicionar', 1);

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_novo, 'Derivação frontal para 8 luzes', 2, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1687')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'2159')::uuid, 1, 'adicionar', 1);

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_novo, 'Derivação traseira para 4 luzes', 3, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1687')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'48')::uuid, 1, 'adicionar', 1);

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_novo, 'Derivação traseira para 2 luzes', 4, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1687')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'49')::uuid, 1, 'adicionar', 1);

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_novo, 'Nucleon atrás (4 rubi), como na planilha', 5, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'2911')::uuid);
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico) values (v_regra, 'quantidade', v_atras, 4);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values
    (v_regra, (v_it->>'760')::uuid, 6, 'adicionar', 1), (v_regra, (v_it->>'33')::uuid, 24, 'adicionar', 2),
    (v_regra, (v_it->>'35')::uuid, 24, 'adicionar', 3), (v_regra, (v_it->>'297')::uuid, 12, 'adicionar', 4);

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_novo, 'Nucleon nas laterais (4 rubi), como na planilha', 6, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'2911')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values
    (v_regra, (v_it->>'760')::uuid, 6, 'adicionar', 1), (v_regra, (v_it->>'33')::uuid, 24, 'adicionar', 2),
    (v_regra, (v_it->>'35')::uuid, 24, 'adicionar', 3), (v_regra, (v_it->>'297')::uuid, 12, 'adicionar', 4);

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_novo, 'Kit do chicote: suporte do relé e porta-fusíveis (Conjunto Elétrico vendido)', 90, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1687')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values
    (v_regra, (v_it->>'782')::uuid, 1, 'adicionar', 1), (v_regra, (v_it->>'303')::uuid, 1, 'adicionar', 2);

  select count(*) into v_n from veiculo_regra_materiais m join veiculo_regras r on r.id = m.regra_id where r.veiculo_id = v_novo;
  if v_n <> 15 then raise exception 'Esperava 15 materiais de regra e gravei %', v_n; end if;

  -- ── a OP passa para o veículo à parte ────────────────────────────────────
  update oples set veiculo_id = v_novo where id = v_op and veiculo_id = v_creta;
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Esperava mudar 1 OP e mudei %', v_n; end if;

  insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type, metadata)
  values (v_user, 'MATHEUS SPINELLI', 'oples', 'oples', v_op::text, 'veiculo_id', v_creta::text, v_novo::text, 'UPDATE',
    jsonb_build_object('motivo', 'Adaptação não padrão do Fundo Estadual de Saúde: veículo à parte (planilha 313)'));

  insert into logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  select id, opl, 'Engenharia',
    'Estrutura do veículo: a OP passou para "' || v_nome || '" (adaptação não padrão do Fundo Estadual de Saúde, planilha 313). O texto do Modelo não mudou.',
    status_geral, status_geral, 'MATHEUS SPINELLI', now()
  from oples where id = v_op;
end $$;
