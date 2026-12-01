-- Estrutura de instalação do veículo "Ram 2500 H.duty SLT TDI CS 4x4" (Dodge), montada pela planilha 152 (OPL 1394,
-- MR Telecomunicações, kit de sinalização Ram, aba "OK"), reaproveitada para a OP A1824.2611 por ser o mesmo kit
-- (confirmado pelo usuário em 01/12/2026). O veículo não tinha estrutura nenhuma (0 materiais, 0 regras), então nada é
-- alterado: só se acrescentam linhas marcadas com o texto abaixo (para desfazer: ram_2500_estrutura_a1824_reverter.sql).
--
-- Como a planilha foi lida (é a de UM carro: 6 Slimled4 na grade, 2 Interled2 na frente e 2 atrás):
--  * Slimled4 G2 vermelho (244) e azul (245), 3 de cada na frente, nenhum atrás: material POR LUZ, multiplicado por
--    "Quantos na frente?" de cada um (mesmo padrão do Tracker). A planilha traz o total das 6 luzes; aqui vai por luz:
--    suporte 819 ×1, parafuso 474 ×2 + porca 332 ×2, parafuso 320 ×2 + porca 346 ×2, conector 760 ×1, terminal "-" = 33 ×4
--    e selo "-" = 35 ×4 (regra do usuário de 28/10/2026).
--  * Interled2 vermelho (225) e azul (226), 1 na frente e 1 atrás de cada: a planilha traz o total de 2 luzes por posição
--    (1 vermelho + 1 azul), então cada material vai pela metade, por luz, multiplicado por "Quantos na frente?" ou
--    "Quantos atrás?" (padrão da Titano, Kardian e L200). Fita EVA 1454 = 0,025 por luz (0,05 para 2; a planilha traz 0,5,
--    engano conhecido). Passa-fio 592 = 0,5 por luz (1 para 2 luzes).
--  * Amplificador está na venda: material no item Amplificador (1177). Sirene D100S (1287): material do DRIVER da planilha.
--  * Chicotes viram REGRAS do veículo (nunca material no Conjunto Elétrico 1687, que é só o gatilho): principal 64
--    (descaracterizado + bateria frontal), interligação 114 (descaracterizado + amplificador vendido, como Ranger, L200,
--    Hilux e Titano Ranch), kit do chicote 782 + 303 (Conjunto Elétrico vendido). Derivação frontal = código 42 (6 luzes G2),
--    só vale com 3 vermelhos + 3 azuis na frente (como Creta Comfort, Kardian, Toro Freedom e Trailblazer).

do $$
declare
  v_veiculo constant uuid := 'c7270641-9fbb-4b05-a4de-81ee3c9c4faa';
  v_marca constant text := 'Claude — planilha OPL 1394 (Ram 2500, OP A1824), 01/12/2026';
  v_n int;
  v_regra uuid;
  v_it jsonb;      -- código -> id do item
  v_cod text;
  v_frente_244 constant uuid := '2da581f6-0fbb-4e6b-a458-c250616a5069';   -- "Quantos na frente?" do 244
  v_frente_245 constant uuid := 'c6923f36-01b0-4bf8-bc05-c4d17c64170b';   -- "Quantos na frente?" do 245
begin
  select count(*) into v_n from veiculos where id = v_veiculo and ativo;
  if v_n <> 1 then raise exception 'O veículo Ram 2500 não foi encontrado: nada foi gravado'; end if;
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_veiculo;
  if v_n <> 0 then raise exception 'O veículo já tem % materiais: nada foi gravado', v_n; end if;
  select count(*) into v_n from veiculo_regras where veiculo_id = v_veiculo;
  if v_n <> 0 then raise exception 'O veículo já tem % regras: nada foi gravado', v_n; end if;

  -- cada código tem de existir uma vez só, ativo
  select jsonb_object_agg(codigo, id) into v_it from cadastro_itens
  where ativo and codigo in ('244','245','225','226','1177','1287','1687','819','474','332','320','346','760','33','35',
    '894','821','1130','1128','1132','1454','1172','305','481','333','592','330','341','139','291','597','303',
    '64','42','114','782');
  for v_cod in select unnest(array['244','245','225','226','1177','1287','1687','819','474','332','320','346','760','33','35',
    '894','821','1130','1128','1132','1454','1172','305','481','333','592','330','341','139','291','597','303',
    '64','42','114','782']) loop
    select count(*) into v_n from cadastro_itens where codigo = v_cod and ativo;
    if v_n <> 1 then raise exception 'Item de código % não confere com o cadastro (% ativos)', v_cod, v_n; end if;
  end loop;
  -- os ids que a conferência dos itens vendidos da OP A1824 espera
  if v_it->>'244' <> '4aac14c3-b902-40d6-a328-212fb72ee7a3' or v_it->>'245' <> 'cea70c42-1a5e-4de4-a7c2-5d8de66b5e02'
     or v_it->>'225' <> '6f753c5e-ffb8-42f4-a005-0e08779d5878' or v_it->>'226' <> '5bdbb66f-3fbd-47f2-b458-bb10746c1e65'
     or v_it->>'1177' <> '56c49b3f-0e6b-452a-85e5-1153b1af7dfb' or v_it->>'1287' <> 'd92b6765-6097-488f-bf5b-3a16116b8d4c'
     or v_it->>'1687' <> '9639e126-3c06-4f5c-9ff0-7be2069e584f' then
    raise exception 'Os itens vendidos não conferem com o cadastro';
  end if;
  -- as seis perguntas de quantidade usadas abaixo existem e são do item certo
  select count(*) into v_n from item_perguntas p join cadastro_itens i on i.id = p.item_id
  where (p.id, i.codigo, p.texto) in (
    ('2da581f6-0fbb-4e6b-a458-c250616a5069'::uuid, '244', 'Quantos na frente?'),
    ('c6923f36-01b0-4bf8-bc05-c4d17c64170b', '245', 'Quantos na frente?'),
    ('cce5cc99-d033-478e-b9d3-7dcb3b10b6b8', '225', 'Quantos na frente?'),
    ('e1ffc377-39ea-4338-b8d2-b81cb84222a5', '225', 'Quantos atrás?'),
    ('6e05142d-1ff2-4377-acc8-a10727ba863f', '226', 'Quantos na frente?'),
    ('8dd47f2a-a045-4e03-9260-921e81a263b0', '226', 'Quantos atrás?'));
  if v_n <> 6 then raise exception 'As perguntas de quantidade não conferem (achei % de 6)', v_n; end if;

  -- Slimled4 G2 vermelho (244) e azul (245): 3 na frente, na grade, por luz
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v_veiculo, (v_it->>i.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca, i.pergunta
  from (values ('244', v_frente_244), ('245', v_frente_245)) as i(item, pergunta)
  cross join (values
    ('819', 1::numeric, 'Planilha OPL 1394: suporte Slimled4 G2 90° curto, 6 para as 6 luzes'::text, 1),
    ('474', 2, null, 2),
    ('332', 2, null, 3),
    ('320', 2, null, 4),
    ('346', 2, null, 5),
    ('760', 1, null, 6),
    ('33',  4, 'Planilha OPL 1394: terminal "-" = 33 (24 para as 6 luzes)', 7),
    ('35',  4, 'Planilha OPL 1394: selo "-" = 35 (24 para as 6 luzes)', 8)
  ) as x(cod, qtd, obs, ordem);
  get diagnostics v_n = row_count;
  if v_n <> 16 then raise exception 'Esperava 16 materiais de Slimled e gravei %', v_n; end if;

  -- Interled2 vermelho (225) e azul (226): 1 na frente e 1 atrás de cada; a planilha traz o total das 2 luzes de cada posição
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v_veiculo, (v_it->>i.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca,
         case when x.lado = 'f' then i.p_frente else i.p_atras end
  from (values
    ('225', 'cce5cc99-d033-478e-b9d3-7dcb3b10b6b8'::uuid, 'e1ffc377-39ea-4338-b8d2-b81cb84222a5'::uuid),
    ('226', '6e05142d-1ff2-4377-acc8-a10727ba863f'::uuid, '8dd47f2a-a045-4e03-9260-921e81a263b0'::uuid)
  ) as i(item, p_frente, p_atras)
  cross join (values
    -- frente (planilha "LUZES VELADAS DIANTEIRAS": total de 2 luzes)
    ('f', '894',  1::numeric, null::text, 1),
    ('f', '1130', 0.75, 'Planilha OPL 1394: 1,5 m para as 2 luzes', 2),
    ('f', '1454', 0.025, 'Planilha OPL 1394 traz 0,5; o usual é 0,05 para as 2 luzes', 3),
    ('f', '1172', 0.6, 'Planilha OPL 1394: 1,2 m para as 2 luzes', 4),
    ('f', '305',  2, null, 5),
    ('f', '1132', 0.15, 'Planilha OPL 1394: 0,3 m para as 2 luzes', 6),
    ('f', '481',  1, 'Planilha OPL 1394 escreve 1/4" x 1" mas o código é o 481 (1/4" x 1/2")', 7),
    ('f', '333',  1, null, 8),
    -- atrás (planilha "LUZES VELADAS TRASEIRAS": total de 2 luzes)
    ('a', '821',  1, 'Planilha OPL 1394: suporte traseiro universal pickup', 11),
    ('a', '1128', 0.35, 'Planilha OPL 1394: 0,7 m para as 2 luzes', 12),
    ('a', '1454', 0.025, 'Planilha OPL 1394 traz 0,5; o usual é 0,05 para as 2 luzes', 13),
    ('a', '1172', 0.35, 'Planilha OPL 1394: 0,7 m para as 2 luzes', 14),
    ('a', '305',  2, null, 15),
    ('a', '481',  1, null, 16),
    ('a', '333',  1, null, 17),
    ('a', '592',  0.5, 'Planilha OPL 1394: 1 passa-fio para as 2 luzes', 18),
    ('a', '1132', 0.15, 'Planilha OPL 1394: 0,3 m para as 2 luzes', 19),
    ('a', '330',  1, 'Planilha OPL 1394: 2 rebites M6 para as 2 luzes', 20)
  ) as x(lado, cod, qtd, obs, ordem);
  get diagnostics v_n = row_count;
  if v_n <> 36 then raise exception 'Esperava 36 materiais de Interled2 e gravei %', v_n; end if;

  -- Amplificador S100W (vendido) e sirene D100S: material no próprio item
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome)
  select v_veiculo, (v_it->>x.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca
  from (values
    ('1177', '303', 4::numeric, null::text, 1),
    ('1287', '341', 2, null, 1),
    ('1287', '139', 4, null, 2),
    ('1287', '291', 2, null, 3),
    ('1287', '597', 1, null, 4),
    ('1287', '33',  4, 'Planilha OPL 1394: terminal superseal macho "-" = 33', 5),
    ('1287', '35',  4, 'Planilha OPL 1394: selo superseal "-" = 35', 6)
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

  -- regra 2: derivação frontal para 6 luzes (3 vermelhos + 3 azuis na frente)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Derivação frontal para 6 luzes (3 vermelhos + 3 azuis na frente)', 1, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico) values
    (v_regra, 'quantidade', v_frente_244, 3),
    (v_regra, 'quantidade', v_frente_245, 3);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'42')::uuid, 1, 'adicionar', 0);

  -- regra 3: interligação da sirene com o amplificador S100W, só no descaracterizado (o mesmo da Ranger, L200, Hilux e
  -- Titano Ranch: no caracterizado a interligação é a da barra G2)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Interligação da sirene com o amplificador S100W (sirene + descaracterizado)', 2, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Esperava 1 condição de descaracterizado e achei %', v_n; end if;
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
