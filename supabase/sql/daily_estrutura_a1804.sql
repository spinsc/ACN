-- Estrutura de instalação do veículo "DAILY CD" (Iveco, 2025/2026), montada pela planilha 306 (OPL A1804, JK Auto Mecânica,
-- Daily chassi 45-160 curto 3.0 2026) para a OP A1804.2611. O veículo já foi escolhido na OP pelo usuário (03/12/2026) e não
-- tinha estrutura nenhuma (0 materiais, 0 regras), então nada é alterado: só se acrescentam linhas marcadas com o texto abaixo
-- (para desfazer: daily_estrutura_a1804_reverter.sql).
--
-- Como a planilha foi lida (é a de UM carro; a OP vende 1 Interled2 de cada cor, 2 Nucleon vermelho, 2 Nucleon azul, 1 Slimled4
-- vermelho e 1 azul, amplificador, sirene D100S e o Conjunto Elétrico):
--  * Slimled4 vermelho (234) e azul (235), SÓ atrás (aba "LUZES VELADAS TRASEIRAS": 1 de cada): material por luz = a metade da
--    planilha, sem pergunta (esses itens não têm "Quantos…?"; o material é multiplicado pela quantidade vendida). Terminal 33 e
--    selo 36 (vermelho): é o código que a planilha escreve (a regra do "-" = 35 é só para as linhas sem código).
--  * Nucleon vermelho (4623) e azul (2912) (abas "LUZES AUX. DIANT." e "LUZES AUX. TRASEIRO": 1 de cada na frente e 1 de cada atrás):
--    o 4623 não tem as perguntas "Quantos na frente/atrás?", então cada luz leva a MÉDIA das duas posições (soma da planilha ÷ 4
--    luzes). Exato para 1+1 na frente e 1+1 atrás, como nesta OP. O "Suporte ... FLASH" com código ADAPTAR vira o suporte de uso
--    corrente 819 (Slimled4 G2 90° curto), por decisão do usuário (03/12/2026): ×0,5 por luz = 2 no total. Terminal e selo
--    "fantasma do 760" viram 33 e 35 (regra dos "-").
--  * Interled2 vermelho (225) e azul (226), só na frente (aba "LUZES VELADAS DIANTEIRAS": 1 de cada): metade da planilha por
--    luz, multiplicada por "Quantos na frente?" (padrão da Titano, Kardian, L200 e Ram). Fita EVA 1454 = 0,025 por luz (a planilha
--    traz 0,5 para as 2, engano conhecido; o usual é 0,05).
--  * Amplificador está na venda: material no item Amplificador (1177). Sirene D100S (1287): material da aba DRIVER.
--  * Chicotes viram REGRAS do veículo (nunca material no Conjunto Elétrico 1687, que é só o gatilho): principal 64 (descaracterizado
--    + bateria frontal, as respostas da OP), interligação 114 (descaracterizado + amplificador vendido, como Ram, Ranger, L200 e
--    Hilux), derivação frontal 40 ×1 (Nucleon azul na frente = 1), derivação traseira 49 ×2 (Nucleon azul atrás = 1: uma para os
--    2 Nucleon e outra para os 2 Slimled4) e kit do chicote 782 + 303 (Conjunto Elétrico vendido).

do $$
declare
  v_veiculo constant uuid := 'd13a041a-7530-4a6c-8c3e-d958b8ca6ffb';
  v_marca constant text := 'Matheus Spinelli — planilha OPL A1804 (Daily CD), 03/12/2026';
  v_n int;
  v_regra uuid;
  v_it jsonb;      -- código -> id do item
  v_cod text;
  v_lista constant text[] := array['234','235','4623','2912','225','226','1177','1287','1687',
    '2452','320','346','760','33','35','36','820','303','1172','1454','1131','819','474','332',
    '894','1128','305','481','333','1132','341','139','291','597','64','40','49','114','782'];
  v_nuc_az_frente constant uuid := 'b02ac4ba-7f96-4b01-8b68-2e72035c9b6f';   -- "Quantos na frente?" do Nucleon azul (2912)
  v_nuc_az_atras  constant uuid := 'ffbd8fc9-7184-4698-aa24-79aaffc31548';   -- "Quantos atrás?" do Nucleon azul (2912)
  v_i225_frente   constant uuid := 'cce5cc99-d033-478e-b9d3-7dcb3b10b6b8';
  v_i226_frente   constant uuid := '6e05142d-1ff2-4377-acc8-a10727ba863f';
begin
  select count(*) into v_n from veiculos where id = v_veiculo and ativo;
  if v_n <> 1 then raise exception 'O veículo Daily CD não foi encontrado: nada foi gravado'; end if;
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_veiculo;
  if v_n <> 0 then raise exception 'O veículo já tem % materiais: nada foi gravado', v_n; end if;
  select count(*) into v_n from veiculo_regras where veiculo_id = v_veiculo;
  if v_n <> 0 then raise exception 'O veículo já tem % regras: nada foi gravado', v_n; end if;

  -- cada código tem de existir uma vez só, ativo
  select jsonb_object_agg(codigo, id) into v_it from cadastro_itens where ativo and codigo = any (v_lista);
  foreach v_cod in array v_lista loop
    select count(*) into v_n from cadastro_itens where codigo = v_cod and ativo;
    if v_n <> 1 then raise exception 'Item de código % não confere com o cadastro (% ativos)', v_cod, v_n; end if;
  end loop;
  -- os ids que a conferência dos itens vendidos da OP A1804 espera
  if v_it->>'234' <> 'c685b4dd-b4f5-4110-ae9a-beec22fc6711' or v_it->>'235' <> '2ef59515-88f1-4c8d-a307-35a3858aad50'
     or v_it->>'4623' <> 'a7006b8b-f278-4930-b723-a4436c779be5' or v_it->>'2912' <> '6fa16a2a-6991-4064-b8e6-4fa75686b43f'
     or v_it->>'225' <> '6f753c5e-ffb8-42f4-a005-0e08779d5878' or v_it->>'226' <> '5bdbb66f-3fbd-47f2-b458-bb10746c1e65'
     or v_it->>'1177' <> '56c49b3f-0e6b-452a-85e5-1153b1af7dfb' or v_it->>'1287' <> 'd92b6765-6097-488f-bf5b-3a16116b8d4c'
     or v_it->>'1687' <> '9639e126-3c06-4f5c-9ff0-7be2069e584f' then
    raise exception 'Os itens vendidos não conferem com o cadastro';
  end if;
  -- as quatro perguntas de quantidade usadas abaixo existem e são do item certo
  select count(*) into v_n from item_perguntas p join cadastro_itens i on i.id = p.item_id
  where (p.id, i.codigo, p.texto) in (
    (v_nuc_az_frente, '2912', 'Quantos na frente?'),
    (v_nuc_az_atras,  '2912', 'Quantos atrás?'),
    (v_i225_frente,   '225',  'Quantos na frente?'),
    (v_i226_frente,   '226',  'Quantos na frente?'));
  if v_n <> 4 then raise exception 'As perguntas de quantidade não conferem (achei % de 4)', v_n; end if;

  -- Slimled4 vermelho (234) e azul (235), só atrás: material por luz (metade da planilha), sem pergunta
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome)
  select v_veiculo, (v_it->>i.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca
  from (values ('234'), ('235')) as i(item)
  cross join (values
    ('2452', 1::numeric, 'Planilha OPL A1804: bandeja Slimled4, 2 para as 2 luzes traseiras'::text, 1),
    ('820',  1, 'Planilha OPL A1804: suporte 90º longo, 2 para as 2 luzes', 2),
    ('320',  2, null, 3),
    ('346',  2, null, 4),
    ('760',  1, null, 5),
    ('33',   4, 'Planilha OPL A1804: terminal superseal macho, código 33 (8 para as 2 luzes)', 6),
    ('36',   4, 'Planilha OPL A1804: selo de vedação, código 36 (vermelho; 8 para as 2 luzes)', 7),
    ('303',  4, 'Planilha OPL A1804: parafuso ponta broca 4,2x16, 8 para as 2 luzes', 8),
    ('1172', 0.35, 'Planilha OPL A1804: 0,7 m para as 2 luzes', 9),
    ('1454', 0.05, 'Planilha OPL A1804: 0,1 m para as 2 luzes', 10),
    ('1131', 0.25, 'Planilha OPL A1804: 0,5 m para as 2 luzes', 11)
  ) as x(cod, qtd, obs, ordem);
  get diagnostics v_n = row_count;
  if v_n <> 22 then raise exception 'Esperava 22 materiais de Slimled e gravei %', v_n; end if;

  -- Nucleon vermelho (4623) e azul (2912): média por luz das posições frente e atrás (4 luzes na planilha)
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome)
  select v_veiculo, (v_it->>i.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca
  from (values ('4623'), ('2912')) as i(item)
  cross join (values
    ('819', 0.5::numeric, 'Planilha OPL A1804: suporte "ADAPTAR" da frente = suporte de uso corrente 819 (decisão do usuário, 03/12/2026); 2 para as 2 luzes da frente = 0,5 por luz na média das 4'::text, 1),
    ('760', 1, 'Média das 4 luzes: 2 na frente + 2 atrás na planilha', 2),
    ('320', 2, 'Média das 4 luzes: 4 na frente + 4 atrás na planilha', 3),
    ('346', 2, 'Média das 4 luzes: 4 na frente + 4 atrás na planilha', 4),
    ('33',  4, 'Planilha OPL A1804: terminal "fantasma do 760" = 33 (regra dos "-")', 5),
    ('35',  4, 'Planilha OPL A1804: selo "fantasma do 760" = 35 (regra dos "-")', 6),
    ('474', 1, 'Planilha OPL A1804: 4 só na frente = 1 por luz na média das 4', 7),
    ('332', 1, 'Planilha OPL A1804: 4 só na frente = 1 por luz na média das 4', 8)
  ) as x(cod, qtd, obs, ordem);
  get diagnostics v_n = row_count;
  if v_n <> 16 then raise exception 'Esperava 16 materiais de Nucleon e gravei %', v_n; end if;

  -- Interled2 vermelho (225) e azul (226), só na frente: metade da planilha por luz, multiplicada por "Quantos na frente?"
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v_veiculo, (v_it->>i.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca, i.pergunta
  from (values ('225', v_i225_frente), ('226', v_i226_frente)) as i(item, pergunta)
  cross join (values
    ('894',  1::numeric, null::text, 1),
    ('1128', 0.35, 'Planilha OPL A1804: 0,7 m para as 2 luzes', 2),
    ('1454', 0.025, 'Planilha OPL A1804 traz 0,5; o usual é 0,05 para as 2 luzes', 3),
    ('1172', 0.35, 'Planilha OPL A1804: 0,7 m para as 2 luzes', 4),
    ('305',  2, null, 5),
    ('481',  2, null, 6),
    ('333',  2, null, 7),
    ('1132', 0.15, 'Planilha OPL A1804: 0,3 m para as 2 luzes', 8)
  ) as x(cod, qtd, obs, ordem);
  get diagnostics v_n = row_count;
  if v_n <> 16 then raise exception 'Esperava 16 materiais de Interled2 e gravei %', v_n; end if;

  -- Amplificador S100W (vendido) e sirene D100S: material no próprio item
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome)
  select v_veiculo, (v_it->>x.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca
  from (values
    ('1177', '303', 4::numeric, null::text, 1),
    ('1287', '341', 2, null, 1),
    ('1287', '139', 4, null, 2),
    ('1287', '291', 2, null, 3),
    ('1287', '597', 1, null, 4),
    ('1287', '33',  4, 'Planilha OPL A1804: terminal superseal macho "-" = 33', 5),
    ('1287', '35',  4, 'Planilha OPL A1804: selo superseal "-" = 35', 6)
  ) as x(item, cod, qtd, obs, ordem);
  get diagnostics v_n = row_count;
  if v_n <> 7 then raise exception 'Esperava 7 materiais de amplificador e sirene e gravei %', v_n; end if;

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

  -- regra 2: derivação frontal para 2 luzes (Nucleon vermelho + azul na frente)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Derivação frontal para 2 luzes (1 Nucleon vermelho + 1 azul na frente)', 1, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico) values (v_regra, 'quantidade', v_nuc_az_frente, 1);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'40')::uuid, 1, 'adicionar', 0);

  -- regra 3: derivação traseira, 2 unidades (uma para os 2 Nucleon e outra para os 2 Slimled4 de trás)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Derivação traseira para 4 luzes (2 Nucleon + 2 Slimled4 atrás: 2 derivações de 2 luzes)', 2, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico) values (v_regra, 'quantidade', v_nuc_az_atras, 1);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'49')::uuid, 2, 'adicionar', 0);

  -- regra 4: interligação da sirene com o amplificador S100W, só no descaracterizado (o mesmo da Ram, Ranger, L200 e Hilux)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Interligação da sirene com o amplificador S100W (sirene + descaracterizado)', 3, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Esperava 1 condição de descaracterizado e achei %', v_n; end if;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1177')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'114')::uuid, 1, 'adicionar', 0);

  -- regra 5: kit do chicote (Conjunto Elétrico vendido)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Kit do chicote: suporte do relé e porta-fusíveis (Conjunto Elétrico vendido)', 90, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1687')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values
    (v_regra, (v_it->>'782')::uuid, 1, 'adicionar', 0),
    (v_regra, (v_it->>'303')::uuid, 1, 'adicionar', 1);
end $$;
