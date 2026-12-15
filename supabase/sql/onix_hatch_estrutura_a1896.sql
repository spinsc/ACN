-- Estrutura de instalação do veículo "ONIX Hatch" (GM - Chevrolet), montada pela planilha
-- "311 - OPL 1896 - LUAN MARIN - ONIX" (OP A1896.2612, Venda para Envio com o veículo do catálogo), a pedido do
-- Matheus em 11/12/2026. O veículo não tinha estrutura nenhuma (0 materiais, 0 regras): só se acrescentam linhas
-- marcadas com o texto de autor abaixo (para desfazer: onix_hatch_estrutura_a1896_reverter.sql).
--
-- Como a planilha foi lida (é a de UM carro: 2 Nucleon rubi + 2 azuis na frente, 1 Interled8, 1 Interled2 vermelho
-- e 1 azul atrás, amplificador S100W e sirene D100S):
--  * Nucleon 2911 e 2912: material POR LUZ (a planilha traz o total das 4), multiplicado por "Quantos na frente?" de
--    cada um; é o mesmo conjunto da Tracker. Decisão do Matheus em 11/12/2026: SEM condição de Detech ou Flash
--    (a OP responde "Flash Engenharia", mas o 819 é o suporte genérico do Slimled4). Terminal e selo "ITEM FANT"
--    = terminal 33 e selo 35, 4 de cada por luz.
--  * Interled8 222: material ligado à resposta "Suporte oculto? NÃO" (como nos outros carros); EVA 1454 = 0,05.
--  * Interled2 225 e 226 (traseira): material por luz (a planilha traz o total das 2), multiplicado por
--    "Quantos atrás?" de cada um. 475 = 2 por luz e passa-fio 592 = 1 por luz, como na planilha (outros carros
--    usam 592 × 0,5).
--  * Amplificador 1177 (vendido): suporte 781 (S100W Onix), 302 × 4 e 3003 × 2 no próprio item. A "etiqueta serial"
--    sem código ficou de fora, por decisão do Matheus (nenhum carro leva etiqueta na estrutura).
--  * Sirene D100S 1287 (o "DRIVER" da planilha): 597, terminal 33 × 2, selo 35 × 2, suporte 811 (o desenho
--    DES0201.2023.REV0; o cadastro o chama "D100R - Onix"), 275, 141, 330 e 475 × 2.
--  * Chicotes viram REGRAS do veículo (nunca material no Conjunto Elétrico 1687, que é só o gatilho):
--    64 = Descaracterizado + bateria Frontal; 41 = 2911 e 2912 com 2 na frente; 114 = Descaracterizado + 1177
--    vendido; kit do chicote 782 + 303 = Conjunto Elétrico vendido.
--  * Respostas da OP A1896.2612 (o Matheus confirmou em 11/12/2026: "1 de cada atrás, pois na frente vai o
--    Interled8"): Interled2 225 e 226 com "Quantos na frente?" = 0, "Quantos atrás?" = 1 e "Vai na lateral?" = Não.

do $$
declare
  v_veiculo constant uuid := 'bca99b30-2631-4e30-a63f-7990440c764a';   -- ONIX Hatch
  v_op constant uuid := '86b1c755-2975-4cf8-9a49-8d68cddfbb9e';        -- A1896.2612
  v_marca constant text := 'Matheus Spinelli — planilha OPL 1896 (Onix Hatch), 11/12/2026';
  v_quem constant text := 'MATHEUS SPINELLI';
  v_codigos constant text[] := array['2911','2912','222','225','226','1177','1287','1687',
    '760','33','35','819','474','332','320','346','887','1130','1454','1172','305','893','1128','475','481','333','592','1132',
    '781','302','3003','597','811','275','141','330','64','41','114','782','303'];
  v_n int;
  v_regra uuid;
  v_it jsonb;      -- código -> id do item
  v_cod text;
begin
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_veiculo;
  if v_n <> 0 then raise exception 'O Onix Hatch já tem % materiais: nada foi gravado', v_n; end if;
  select count(*) into v_n from veiculo_regras where veiculo_id = v_veiculo;
  if v_n <> 0 then raise exception 'O Onix Hatch já tem % regras: nada foi gravado', v_n; end if;
  select count(*) into v_n from oples where id = v_op and veiculo_id = v_veiculo;
  if v_n <> 1 then raise exception 'A OP A1896.2612 não está ligada ao Onix Hatch: nada foi gravado'; end if;

  -- cada código tem de existir uma vez só, ativo
  foreach v_cod in array v_codigos loop
    select count(*) into v_n from cadastro_itens where codigo = v_cod and ativo;
    if v_n <> 1 then raise exception 'Item de código % não confere com o cadastro (% ativos)', v_cod, v_n; end if;
  end loop;
  select jsonb_object_agg(codigo, id) into v_it from cadastro_itens where ativo and codigo = any (v_codigos);

  -- material por item vendido: (item, pergunta que multiplica, opção, material, quantidade, observação, ordem)
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id, opcao_id)
  select v_veiculo, (v_it->>x.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca,
    case x.mult when 'frente' then pf.id when 'atras' then pa.id end,
    case when x.opcao_nao then onao.id end
  from (values
    -- Nucleon rubi (2911), na frente, por luz
    ('2911', 'frente', false, '819', 1::numeric, null::text, 1),
    ('2911', 'frente', false, '474', 2, null, 2),
    ('2911', 'frente', false, '332', 2, null, 3),
    ('2911', 'frente', false, '320', 2, null, 4),
    ('2911', 'frente', false, '346', 2, null, 5),
    ('2911', 'frente', false, '760', 1, null, 6),
    ('2911', 'frente', false, '33',  4, 'Planilha 311: terminal "ITEM FANT" = 33', 7),
    ('2911', 'frente', false, '35',  4, 'Planilha 311: selo "ITEM FANT" = 35', 8),
    -- Nucleon azul (2912), na frente, por luz
    ('2912', 'frente', false, '819', 1, null, 1),
    ('2912', 'frente', false, '474', 2, null, 2),
    ('2912', 'frente', false, '332', 2, null, 3),
    ('2912', 'frente', false, '320', 2, null, 4),
    ('2912', 'frente', false, '346', 2, null, 5),
    ('2912', 'frente', false, '760', 1, null, 6),
    ('2912', 'frente', false, '33',  4, 'Planilha 311: terminal "ITEM FANT" = 33', 7),
    ('2912', 'frente', false, '35',  4, 'Planilha 311: selo "ITEM FANT" = 35', 8),
    -- Interled8 (222), parabrisa, suporte aparente (resposta NÃO)
    ('222', null, true, '887',  2, null, 1),
    ('222', null, true, '1130', 1.5, null, 2),
    ('222', null, true, '1454', 0.05, null, 3),
    ('222', null, true, '1172', 1.2, null, 4),
    ('222', null, true, '305',  4, null, 5),
    -- Interled2 vermelho (225), atrás, por luz
    ('225', 'atras', false, '893',  1, null, 1),
    ('225', 'atras', false, '1128', 0.35, 'Planilha 311: 0,7 para as 2 luzes', 2),
    ('225', 'atras', false, '1454', 0.025, 'Planilha 311: 0,05 para as 2 luzes', 3),
    ('225', 'atras', false, '1172', 0.35, 'Planilha 311: 0,7 para as 2 luzes', 4),
    ('225', 'atras', false, '475',  2, null, 5),
    ('225', 'atras', false, '481',  1, null, 6),
    ('225', 'atras', false, '333',  1, null, 7),
    ('225', 'atras', false, '592',  1, 'Planilha 311: 2 para as 2 luzes', 8),
    ('225', 'atras', false, '1132', 0.15, 'Planilha 311: 0,3 para as 2 luzes', 9),
    -- Interled2 azul (226), atrás, por luz
    ('226', 'atras', false, '893',  1, null, 1),
    ('226', 'atras', false, '1128', 0.35, 'Planilha 311: 0,7 para as 2 luzes', 2),
    ('226', 'atras', false, '1454', 0.025, 'Planilha 311: 0,05 para as 2 luzes', 3),
    ('226', 'atras', false, '1172', 0.35, 'Planilha 311: 0,7 para as 2 luzes', 4),
    ('226', 'atras', false, '475',  2, null, 5),
    ('226', 'atras', false, '481',  1, null, 6),
    ('226', 'atras', false, '333',  1, null, 7),
    ('226', 'atras', false, '592',  1, 'Planilha 311: 2 para as 2 luzes', 8),
    ('226', 'atras', false, '1132', 0.15, 'Planilha 311: 0,3 para as 2 luzes', 9),
    -- Amplificador S100W (vendido): material no próprio item
    ('1177', null, false, '781',  1, null, 1),
    ('1177', null, false, '302',  4, null, 2),
    ('1177', null, false, '3003', 2, null, 3),
    -- Sirene D100S: material do DRIVER da planilha
    ('1287', null, false, '597', 1, null, 1),
    ('1287', null, false, '33',  2, 'Planilha 311: terminal "N" = 33', 2),
    ('1287', null, false, '35',  2, 'Planilha 311: selo "N" = 35', 3),
    ('1287', null, false, '811', 1, 'Planilha 311: suporte específico do veículo DES0201.2023.REV0', 4),
    ('1287', null, false, '275', 2, null, 5),
    ('1287', null, false, '141', 2, null, 6),
    ('1287', null, false, '330', 2, null, 7),
    ('1287', null, false, '475', 2, null, 8)
  ) as x(item, mult, opcao_nao, cod, qtd, obs, ordem)
  left join item_perguntas pf on x.mult = 'frente' and pf.item_id = (v_it->>x.item)::uuid and pf.opcao_pai_id is null and pf.texto = 'Quantos na frente?'
  left join item_perguntas pa on x.mult = 'atras'  and pa.item_id = (v_it->>x.item)::uuid and pa.opcao_pai_id is null and pa.texto = 'Quantos atrás?'
  left join item_perguntas ps on x.opcao_nao and ps.item_id = (v_it->>x.item)::uuid and ps.texto = 'Suporte oculto?'
  left join item_pergunta_opcoes onao on onao.pergunta_id = ps.id and onao.rotulo = 'NÃO';
  get diagnostics v_n = row_count;
  if v_n <> 50 then raise exception 'Esperava 50 materiais e gravei %', v_n; end if;
  -- toda linha que devia multiplicar ou depender de resposta achou a sua pergunta
  select count(*) into v_n from veiculo_item_materiais m join cadastro_itens i on i.id = m.item_id
  where m.veiculo_id = v_veiculo and (
       (i.codigo in ('2911','2912','225','226') and m.multiplicar_pergunta_id is null)
    or (i.codigo = '222' and m.opcao_id is null));
  if v_n <> 0 then raise exception '% materiais ficaram sem a pergunta ou a resposta: nada foi gravado', v_n; end if;

  -- regra 1: chicote principal, descaracterizado + bateria frontal
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Chicote principal: descaracterizado + bateria frontal', 0, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and ((p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado')
                            or (p.texto = 'A bateria é frontal ou traseira?' and o.rotulo = 'Frontal'));
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Chicote 64: esperava 2 condições de resposta e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'64')::uuid, 1, 'adicionar', 0);

  -- regra 2: derivação frontal para 4 luzes (2 Nucleon rubi + 2 azuis na frente)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Derivação frontal para 4 luzes (2 Nucleon rubi + 2 azuis na frente)', 1, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico)
  select v_regra, 'quantidade', p.id, 2 from item_perguntas p
  where p.item_id in ((v_it->>'2911')::uuid, (v_it->>'2912')::uuid) and p.opcao_pai_id is null and p.texto = 'Quantos na frente?';
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Derivação 41: esperava 2 condições de quantidade e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'41')::uuid, 1, 'adicionar', 0);

  -- regra 3: interligação da sirene com o amplificador S100W (descaracterizado + amplificador vendido)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Interligação da sirene com o amplificador S100W (descaracterizado)', 2, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1177')::uuid);
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Interligação 114: esperava 1 condição de resposta e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'114')::uuid, 1, 'adicionar', 0);

  -- regra 4: kit do chicote (Conjunto Elétrico vendido)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Kit do chicote: suporte do relé e porta-fusíveis (Conjunto Elétrico vendido)', 90, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1687')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values
    (v_regra, (v_it->>'782')::uuid, 1, 'adicionar', 0),
    (v_regra, (v_it->>'303')::uuid, 1, 'adicionar', 1);

  -- respostas dos Interled2 na OP A1896.2612 (só se ninguém respondeu antes)
  select count(*) into v_n from op_configuracao_respostas r join item_perguntas p on p.id = r.pergunta_id
  where r.opl_id = v_op and p.item_id in ((v_it->>'225')::uuid, (v_it->>'226')::uuid);
  if v_n <> 0 then raise exception 'A OP A1896.2612 já tem % respostas dos Interled2: nada foi gravado', v_n; end if;
  insert into op_configuracao_respostas (opl_id, item_id, pergunta_id, opcao_id, valor_numerico, automatica, respondido_por)
  select v_op, p.item_id, p.id,
    case when p.texto = 'Vai na lateral?' then (select o.id from item_pergunta_opcoes o where o.pergunta_id = p.id and o.rotulo = 'Não') end,
    case p.texto when 'Quantos na frente?' then 0 when 'Quantos atrás?' then 1 end,
    false, v_quem
  from item_perguntas p
  where p.item_id in ((v_it->>'225')::uuid, (v_it->>'226')::uuid) and p.opcao_pai_id is null
    and p.texto in ('Quantos na frente?', 'Quantos atrás?', 'Vai na lateral?');
  get diagnostics v_n = row_count;
  if v_n <> 6 then raise exception 'Respostas dos Interled2: esperava 6 e gravei %', v_n; end if;
end $$;
