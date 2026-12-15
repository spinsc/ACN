-- Estrutura de instalação do FASTBACK 200 (Fiat), montada pela planilha "312 - OPL A1790 - CORDIAL - FASTBACK 200"
-- (OP A1790.2611 e as 9 unidades da OP 1895.2612, mesma venda e mesmas respostas), a pedido do Matheus em 11/12/2026.
-- O veículo não tinha estrutura nenhuma (0 materiais, 0 regras) e só essas 10 OPs o usam.
--
-- DECISÃO DO MATHEUS (11/12/2026): nesse carro metade dos Slimleds (4 vermelhos + 2 brancos) forma um "Interled personalizado"
-- na traseira (bandejas Interled3). Esse caso NÃO pode virar o padrão do Fastback: vale só para a A1790 e a 1895. Por isso:
--  1. o Fastback 200 recebe só o PADRÃO (frente, Interled4, chicotes, amplificador, sirene, chave geral, rádio);
--  2. cria-se o veículo "Fastback 200 — Interled traseiro de Slimled (OPs 1790 e 1895)", DESATIVADO (não aparece para OP nova),
--     com uma cópia do padrão + o traseiro personalizado, e as 10 OPs passam para ele. O texto "Fastback 200" do campo Modelo
--     das OPs não muda. Um Fastback futuro cai no padrão e, se tiver Slimled atrás, a tela avisa "chicote a definir".
--
-- Como a planilha foi lida:
--  * Slimled 244 (vermelho) e 243 (branco): material POR LUZ (a planilha traz o total das 6 da frente), multiplicado por
--    "Quantos na frente?" de cada um: conector 760 × 1, terminal 33 × 4, selo 35 × 4 ("sem código" na planilha), parafuso 320 × 2 e
--    porca 346 × 2. O suporte 5238 (4 luzes, só descaracterizado) vira REGRA: 2 por carro com 4 vermelhos + 2 brancos na frente.
--  * Interled 4 vermelho vendido (4983): a planilha chama de "Interled4 VM LD, 222" mas 222 é o Interled8 vermelho e azul; vale o
--    item vendido. Material = coluna "Qtde metade" (a coluna "comum" é o Interled8). EVA 1454 = 0,025 pela regra do usuário
--    (0,05 por Interled8; a planilha traz 0,25 para o meio).
--  * Amplificador 1177 (vendido): 303 × 4 no próprio item. Sirene D100S 1287 (o "DRIVER"): 597, terminal 33 × 2, selo 35 × 2, 330, 275,
--    141 e 3157 × 2 (a planilha não traz suporte do driver: usa só o próprio item).
--  * Chave geral 3596 (vendida): gangorra 2327 × 2, suporte 4360 e parafuso 313 × 4 (as peças "ACN" da aba acessórios).
--  * Chicotes viram REGRAS (nunca material no Conjunto Elétrico 1687): 2738 = descaracterizado + bateria frontal + chave geral vendida;
--    1772 = descaracterizado + amplificador 1177 vendido; 42 = 4 vermelhos + 2 brancos na frente; 116 = Tomada 12V vendida (como no
--    Pulse; a venda das 10 OPs NÃO tem a tomada, decisão do Matheus); kit do chicote 782 + 303 = Conjunto Elétrico vendido; chapa de
--    reforço da antena 3199 = instalação de rádio (1843) vendida.
--  * SÓ no veículo à parte: ligação dos 6 Slimleds de trás (conector 760, terminal 33 × 4, selo 35 × 4 por luz × "Quantos atrás?",
--    e o chicote 85 de 6 luzes traseiras; escolha do Matheus, a planilha não traz) e a regra do Interled traseiro de Slimled com os
--    15 materiais da aba "LUZES VELADAS TRAS." (EVA 1454 = 0,05 pela regra do usuário; a planilha traz 0,5).
-- Para desfazer: fastback_200_estrutura_a1790_reverter.sql (devolve as OPs ao Fastback 200 e apaga só o que foi gravado aqui).

do $$
declare
  v_std constant uuid := '5a7e7d16-c149-4ee6-828c-4241a3d96c90';   -- Fastback 200
  v_marca constant text := 'Matheus Spinelli — planilha OPL A1790 (Fastback 200), 11/12/2026';
  v_marca_esp constant text := 'Matheus Spinelli — planilha OPL A1790 (Fastback, interled traseiro só 1790/1895), 11/12/2026';
  v_nome_esp constant text := 'Fastback 200 — Interled traseiro de Slimled (OPs 1790 e 1895)';
  v_opls constant text[] := array['A1790.2611','1895.2612/1','1895.2612/2','1895.2612/3','1895.2612/4','1895.2612/5','1895.2612/6','1895.2612/7','1895.2612/8','1895.2612/9'];
  v_codigos constant text[] := array['243','244','4983','1177','1287','3596','933','1687','1843',
    '760','33','35','320','346','887','1130','1454','1172','305','330','312','303','597','275','141','3157',
    '2327','4360','313','2738','1772','42','85','5238','116','3199','782',
    '5239','5240','5241','5242','1128','474','332','3527','2253'];
  v_n int;
  v_esp uuid;
  v_regra uuid;
  v_it jsonb;      -- código -> id do item
  v_cod text;
  v_ops uuid[];
  v_user uuid;
  r record;
begin
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_std;
  if v_n <> 0 then raise exception 'O Fastback 200 já tem % materiais: nada foi gravado', v_n; end if;
  select count(*) into v_n from veiculo_regras where veiculo_id = v_std;
  if v_n <> 0 then raise exception 'O Fastback 200 já tem % regras: nada foi gravado', v_n; end if;
  select count(*) into v_n from veiculos where criado_por_nome = v_marca_esp;
  if v_n <> 0 then raise exception 'O veículo à parte já existe: nada foi gravado'; end if;

  select array_agg(id order by opl) into v_ops from oples where opl = any (v_opls) and veiculo_id = v_std;
  if coalesce(array_length(v_ops, 1), 0) <> 10 then raise exception 'Esperava as 10 OPs no Fastback 200 e achei %: nada foi gravado', coalesce(array_length(v_ops, 1), 0); end if;
  select id into v_user from auth_usuarios where nome = 'MATHEUS SPINELLI';
  if v_user is null then raise exception 'Usuário MATHEUS SPINELLI não achado: nada foi gravado'; end if;

  -- cada código tem de existir uma vez só, ativo
  foreach v_cod in array v_codigos loop
    select count(*) into v_n from cadastro_itens where codigo = v_cod and ativo;
    if v_n <> 1 then raise exception 'Item de código % não confere com o cadastro (% ativos)', v_cod, v_n; end if;
  end loop;
  select jsonb_object_agg(codigo, id) into v_it from cadastro_itens where ativo and codigo = any (v_codigos);

  -- ── 1. PADRÃO no Fastback 200: material por item vendido ──────────────────
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v_std, (v_it->>x.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca,
    case x.mult when 'frente' then pf.id end
  from (values
    -- Slimled vermelho (244), na frente, por luz
    ('244', 'frente', '760', 1::numeric, null::text, 1),
    ('244', 'frente', '33',  4, 'Planilha 312: terminal sem código = 33', 2),
    ('244', 'frente', '35',  4, 'Planilha 312: selo sem código = 35', 3),
    ('244', 'frente', '320', 2, null, 4),
    ('244', 'frente', '346', 2, null, 5),
    -- Slimled branco (243), na frente, por luz
    ('243', 'frente', '760', 1, null, 1),
    ('243', 'frente', '33',  4, 'Planilha 312: terminal sem código = 33', 2),
    ('243', 'frente', '35',  4, 'Planilha 312: selo sem código = 35', 3),
    ('243', 'frente', '320', 2, null, 4),
    ('243', 'frente', '346', 2, null, 5),
    -- Interled4 vermelho vendido (4983): a coluna "Qtde metade" da planilha (meio Interled8)
    ('4983', null, '887',  1, null, 1),
    ('4983', null, '1130', 0.5, null, 2),
    ('4983', null, '1454', 0.025, 'Planilha 312: 0,25; pela regra do EVA (0,05 por Interled8) ficou 0,025', 3),
    ('4983', null, '1172', 0.6, null, 4),
    ('4983', null, '305',  2, null, 5),
    ('4983', null, '330',  2, null, 6),
    ('4983', null, '312',  2, null, 7),
    -- Amplificador S100W (vendido): material no próprio item
    ('1177', null, '303', 4, null, 1),
    -- Sirene D100S: material do DRIVER da planilha
    ('1287', null, '597', 1, null, 1),
    ('1287', null, '33',  2, 'Planilha 312: terminal sem código = 33', 2),
    ('1287', null, '35',  2, 'Planilha 312: selo sem código = 35', 3),
    ('1287', null, '330', 2, null, 4),
    ('1287', null, '275', 2, null, 5),
    ('1287', null, '141', 2, null, 6),
    ('1287', null, '3157', 2, null, 7),
    -- Chave geral para adaptação PP (vendida): as peças "ACN" da aba acessórios
    ('3596', null, '2327', 2, 'Planilha 312: chave gangorra com retenção e led (imprimir etiqueta "Chave Geral")', 1),
    ('3596', null, '4360', 1, null, 2),
    ('3596', null, '313',  4, null, 3)
  ) as x(item, mult, cod, qtd, obs, ordem)
  left join item_perguntas pf on x.mult = 'frente' and pf.item_id = (v_it->>x.item)::uuid and pf.opcao_pai_id is null and pf.texto = 'Quantos na frente?';
  get diagnostics v_n = row_count;
  if v_n <> 28 then raise exception 'Esperava 28 materiais e gravei %', v_n; end if;
  select count(*) into v_n from veiculo_item_materiais m join cadastro_itens i on i.id = m.item_id
  where m.veiculo_id = v_std and i.codigo in ('243','244') and m.multiplicar_pergunta_id is null;
  if v_n <> 0 then raise exception '% materiais do Slimled ficaram sem a pergunta de quantidade: nada foi gravado', v_n; end if;

  -- regra 1: chicote principal (descaracterizado + bateria frontal + chave geral vendida)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_std, 'Chicote principal com chave geral: descaracterizado + bateria frontal', 0, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and ((p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado')
                            or (p.texto = 'A bateria é frontal ou traseira?' and o.rotulo = 'Frontal'));
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Chicote 2738: esperava 2 condições de resposta e achei %', v_n; end if;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'3596')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'2738')::uuid, 1, 'adicionar', 0);

  -- regra 2: interligação da sirene com o amplificador (descaracterizado + amplificador vendido)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_std, 'Interligação da sirene com o amplificador S100W (descaracterizado)', 1, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1177')::uuid);
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Interligação 1772: esperava 1 condição de resposta e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'1772')::uuid, 1, 'adicionar', 0);

  -- regra 3: derivação frontal para 6 luzes (4 vermelhos + 2 brancos na frente)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_std, 'Derivação frontal para 6 luzes (4 vermelhos + 2 brancos na frente)', 2, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico)
  select v_regra, 'quantidade', p.id, case p.item_id when (v_it->>'244')::uuid then 4 else 2 end from item_perguntas p
  where p.item_id in ((v_it->>'244')::uuid, (v_it->>'243')::uuid) and p.opcao_pai_id is null and p.texto = 'Quantos na frente?';
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Derivação 42: esperava 2 condições de quantidade e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'42')::uuid, 1, 'adicionar', 0);

  -- regra 4: suporte dianteiro de 4 luzes do Fastback (só descaracterizado; 2 suportes = 8 posições para as 6 luzes)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_std, 'Suporte dianteiro de 4 luzes do Fastback (descaracterizado, 4 vermelhos + 2 brancos na frente)', 3, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'244')::uuid);
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico)
  select v_regra, 'quantidade', p.id, case p.item_id when (v_it->>'244')::uuid then 4 else 2 end from item_perguntas p
  where p.item_id in ((v_it->>'244')::uuid, (v_it->>'243')::uuid) and p.opcao_pai_id is null and p.texto = 'Quantos na frente?';
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Suporte 5238: esperava 2 condições de quantidade e achei %', v_n; end if;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Suporte 5238: esperava 1 condição de resposta e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'5238')::uuid, 2, 'adicionar', 0);

  -- regra 5: chicote auxiliar da tomada 12V (como no Pulse: só com a Tomada 12V vendida)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_std, 'Chicote auxiliar da tomada 12V (Tomada 12V vendida)', 4, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'933')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'116')::uuid, 1, 'adicionar', 0);

  -- regra 6: chapa de reforço da antena (instalação de rádio vendida)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_std, 'Chapa de reforço da antena (instalação de rádio vendida)', 5, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1843')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'3199')::uuid, 1, 'adicionar', 0);

  -- regra 7: kit do chicote (Conjunto Elétrico vendido)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_std, 'Kit do chicote: suporte do relé e porta-fusíveis (Conjunto Elétrico vendido)', 90, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1687')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values
    (v_regra, (v_it->>'782')::uuid, 1, 'adicionar', 0),
    (v_regra, (v_it->>'303')::uuid, 1, 'adicionar', 1);

  select count(*) into v_n from veiculo_regras where veiculo_id = v_std;
  if v_n <> 7 then raise exception 'Esperava 7 regras no padrão e gravei %', v_n; end if;

  -- ── 2. VEÍCULO À PARTE (desativado): cópia do padrão + traseiro personalizado ──
  insert into veiculos (tipo, marca, modelo, nome_exibicao, nome_norm, ano_de, ano_ate, fipe_modelo_id, fipe_codigo, observacoes, ativo, criado_por_nome)
  select tipo, marca, v_nome_esp, v_nome_esp, 'fiat fastback 200 interled traseiro de slimled ops 1790 e 1895', ano_de, ano_ate, fipe_modelo_id, fipe_codigo,
    'Só para a OP A1790.2611 e as 9 unidades da 1895.2612 (Interled personalizado na traseira, feito com metade dos Slimleds). NÃO é o padrão do Fastback: não ativar para OP nova. Decisão do Matheus em 11/12/2026.',
    false, v_marca_esp
  from veiculos where id = v_std returning id into v_esp;

  insert into veiculo_item_materiais (veiculo_id, item_id, opcao_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v_esp, item_id, opcao_id, material_item_id, quantidade, acao, observacoes, ordem, v_marca_esp, multiplicar_pergunta_id
  from veiculo_item_materiais where veiculo_id = v_std;
  get diagnostics v_n = row_count;
  if v_n <> 28 then raise exception 'Copiei % materiais para o veículo à parte (esperava 28)', v_n; end if;

  for r in select * from veiculo_regras where veiculo_id = v_std order by ordem, criado_em, id loop
    insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome) values (v_esp, r.nome, r.ordem, v_marca_esp) returning id into v_regra;
    insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id, item_id, pergunta_id, valor_numerico)
    select v_regra, tipo, opcao_id, item_id, pergunta_id, valor_numerico from veiculo_regra_condicoes where regra_id = r.id;
    insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
    select v_regra, material_item_id, quantidade, acao, ordem from veiculo_regra_materiais where regra_id = r.id;
  end loop;

  -- ligação dos 6 Slimleds de trás: por luz, multiplicado por "Quantos atrás?" (escolha do Matheus; a planilha não traz)
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v_esp, (v_it->>x.item)::uuid, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.obs, x.ordem, v_marca_esp, pa.id
  from (values
    ('244', '760', 1::numeric, 'Escolha do Matheus em 11/12/2026: a planilha não traz a ligação dos Slimleds de trás', 20),
    ('244', '33',  4, 'Escolha do Matheus em 11/12/2026 (como o Pulse faz atrás)', 21),
    ('244', '35',  4, 'Escolha do Matheus em 11/12/2026 (como o Pulse faz atrás)', 22),
    ('243', '760', 1, 'Escolha do Matheus em 11/12/2026: a planilha não traz a ligação dos Slimleds de trás', 20),
    ('243', '33',  4, 'Escolha do Matheus em 11/12/2026 (como o Pulse faz atrás)', 21),
    ('243', '35',  4, 'Escolha do Matheus em 11/12/2026 (como o Pulse faz atrás)', 22)
  ) as x(item, cod, qtd, obs, ordem)
  join item_perguntas pa on pa.item_id = (v_it->>x.item)::uuid and pa.opcao_pai_id is null and pa.texto = 'Quantos atrás?';
  get diagnostics v_n = row_count;
  if v_n <> 6 then raise exception 'Esperava 6 materiais da ligação traseira e gravei %', v_n; end if;

  -- regra 8 (só no veículo à parte): derivação traseira para 6 luzes (4 vermelhos + 2 brancos atrás)
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_esp, 'Derivação traseira para 6 luzes (4 vermelhos + 2 brancos atrás)', 6, v_marca_esp) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico)
  select v_regra, 'quantidade', p.id, case p.item_id when (v_it->>'244')::uuid then 4 else 2 end from item_perguntas p
  where p.item_id in ((v_it->>'244')::uuid, (v_it->>'243')::uuid) and p.opcao_pai_id is null and p.texto = 'Quantos atrás?';
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Derivação 85: esperava 2 condições de quantidade e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'85')::uuid, 1, 'adicionar', 0);

  -- regra 9 (só no veículo à parte): Interled traseiro de Slimled, as bandejas Interled3 (aba "LUZES VELADAS TRAS.")
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_esp, 'Interled traseiro de Slimled — bandejas Interled3 (só OPs 1790 e 1895; 4 vermelhos + 2 brancos atrás)', 7, v_marca_esp) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'244')::uuid);
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico)
  select v_regra, 'quantidade', p.id, case p.item_id when (v_it->>'244')::uuid then 4 else 2 end from item_perguntas p
  where p.item_id in ((v_it->>'244')::uuid, (v_it->>'243')::uuid) and p.opcao_pai_id is null and p.texto = 'Quantos atrás?';
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Interled traseiro: esperava 2 condições de quantidade e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  select v_regra, (v_it->>x.cod)::uuid, x.qtd, 'adicionar', x.ordem
  from (values
    ('5239', 1::numeric, 0), ('5240', 1, 1), ('5241', 2, 2), ('5242', 4, 3),
    ('1128', 0.7, 4), ('1454', 0.05, 5), ('1172', 0.7, 6),
    ('320', 12, 7), ('474', 4, 8), ('332', 16, 9), ('330', 4, 10), ('3527', 4, 11),
    ('141', 4, 12), ('3157', 4, 13), ('2253', 8, 14)
  ) as x(cod, qtd, ordem);
  get diagnostics v_n = row_count;
  if v_n <> 15 then raise exception 'Interled traseiro: esperava 15 materiais e gravei %', v_n; end if;

  select count(*) into v_n from veiculo_regras where veiculo_id = v_esp;
  if v_n <> 9 then raise exception 'Esperava 9 regras no veículo à parte e gravei %', v_n; end if;

  -- ── 3. As 10 OPs passam para o veículo à parte (com histórico) ──────────────
  update oples set veiculo_id = v_esp where id = any (v_ops) and veiculo_id = v_std;
  get diagnostics v_n = row_count;
  if v_n <> 10 then raise exception 'Esperava mudar 10 OPs e mudei %', v_n; end if;

  insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type, metadata)
  select v_user, 'MATHEUS SPINELLI', 'oples', 'oples', id::text, 'veiculo_id', v_std::text, v_esp::text, 'UPDATE',
    jsonb_build_object('motivo', 'Interled traseiro de Slimled só para a A1790 e a 1895: veículo à parte, não é o padrão do Fastback')
  from oples where id = any (v_ops);

  insert into logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  select id, opl, 'Engenharia',
    'Estrutura do veículo: a OP passou para "' || v_nome_esp || '" (Interled traseiro feito com metade dos Slimleds, só para a A1790 e a 1895; planilha 312). O texto do Modelo não mudou.',
    status_geral, status_geral, 'MATHEUS SPINELLI', now()
  from oples where id = any (v_ops);
end $$;
