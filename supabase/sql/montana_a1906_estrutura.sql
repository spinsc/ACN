-- Montana LT (OP A1906.2612): primeira estrutura do carro, pedida pelo Matheus em 16/12/2026.
-- Barra 210, sirene D100S, chicote principal 66, interligação 61 e kit do relé 782 copiados da Strada Volcano CD (planilha OPL 1710).
-- O parafuso do amplificador (303 x4) já vem dentro da sirene, como na Strada: não há linha separada no item 1177.
-- Os dois suportes de rack da Strada (857 e 858) ficam de fora: só entram com rack alto e a Montana da OP é rack baixo.
-- Nucleon: material por luz pelas duas listas do Matheus (frente e atrás), para rubi, azul e branco. Terminal e selo "ITEM FANT" = 33 e 35.
-- Derivações: 41 (4 luzes na frente) e 49 (2 luzes atrás), pelo Nucleon rubi, que é o vendido nesta OP.
-- Nenhuma lista de material de OP é mexida.
do $$
declare
  v_montana constant uuid := '1960f579-0a8a-4fc2-81a2-4bdc6c97074e';  -- GM Montana LT
  v_strada  constant uuid := 'abedbd06-6ea4-4867-9a73-fc39fc11beff';  -- Fiat Strada Volcano CD
  v_marca   constant text := 'Matheus Spinelli — cópia da Strada e listas do Nucleon (OP A1906, Montana), 16/12/2026';
  r record;
  v_nova uuid;
  v_user uuid;
  v_n int;
begin
  select (select count(*) from veiculo_item_materiais where veiculo_id = v_montana)
       + (select count(*) from veiculo_regras where veiculo_id = v_montana) into v_n;
  if v_n <> 0 then raise exception 'A Montana já tem estrutura (% linhas e regras): nada foi gravado', v_n; end if;

  -- 1) barra 210 (sem os suportes de rack) e sirene 1287, iguais à Strada
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome)
  select v_montana, m.item_id, m.material_item_id, m.quantidade, m.acao, m.observacoes, m.ordem, v_marca
    from veiculo_item_materiais m
    join cadastro_itens i on i.id = m.item_id
   where m.veiculo_id = v_strada and i.codigo in ('210', '1287') and m.opcao_id is null and m.multiplicar_pergunta_id is null;
  get diagnostics v_n = row_count;
  if v_n <> 9 then raise exception 'Esperava 9 linhas de barra e sirene e copiei %', v_n; end if;

  -- 2) Nucleon: uma linha por luz, multiplicada pela resposta "Quantos na frente?" ou "Quantos atrás?"
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v_montana, n.id, c.id, l.qtd, 'adicionar', l.ordem, v_marca, p.id
    from (values
      ('Quantos na frente?', '760', 1, 0), ('Quantos na frente?', '33', 4, 1), ('Quantos na frente?', '35', 4, 2),
      ('Quantos na frente?', '5123', 1, 3), ('Quantos na frente?', '474', 2, 4), ('Quantos na frente?', '332', 2, 5),
      ('Quantos na frente?', '320', 2, 6), ('Quantos na frente?', '346', 2, 7),
      ('Quantos atrás?', '760', 1, 8), ('Quantos atrás?', '33', 4, 9), ('Quantos atrás?', '35', 4, 10), ('Quantos atrás?', '297', 2, 11)
    ) as l(pergunta, codigo, qtd, ordem)
    join cadastro_itens n on n.codigo in ('2911', '2912', '2913') and n.ativo is not false
    join item_perguntas p on p.item_id = n.id and p.texto = l.pergunta
    join cadastro_itens c on c.codigo = l.codigo and c.ativo is not false;
  get diagnostics v_n = row_count;
  if v_n <> 36 then raise exception 'Esperava 36 linhas de Nucleon e gravei %', v_n; end if;

  -- 3) regras iguais às da Strada: chicote principal (66), interligação da sirene (61) e kit do relé (782 + 303)
  v_n := 0;
  for r in
    select g.* from veiculo_regras g
     where g.veiculo_id = v_strada
       and exists (select 1 from veiculo_regra_materiais m join cadastro_itens i on i.id = m.material_item_id
                    where m.regra_id = g.id and i.codigo in ('66', '61', '782'))
     order by g.ordem
  loop
    insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome) values (v_montana, r.nome, r.ordem, v_marca) returning id into v_nova;
    insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id, item_id, pergunta_id, valor_numerico)
      select v_nova, tipo, opcao_id, item_id, pergunta_id, valor_numerico from veiculo_regra_condicoes where regra_id = r.id;
    insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
      select v_nova, material_item_id, quantidade, acao, ordem from veiculo_regra_materiais where regra_id = r.id;
    v_n := v_n + 1;
  end loop;
  if v_n <> 3 then raise exception 'Esperava 3 regras copiadas e copiei %', v_n; end if;

  -- 4) derivações desta montagem: 4 luzes na frente (41) e 2 atrás (49)
  for r in
    select * from (values
      ('Derivação frontal para 4 luzes (4 Nucleon rubi na frente)', 2, 'Quantos na frente?', 4, '41'),
      ('Derivação traseira para 2 luzes (2 Nucleon rubi atrás)', 3, 'Quantos atrás?', 2, '49')
    ) as d(nome, ordem, pergunta, valor, chicote)
  loop
    insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome) values (v_montana, r.nome, r.ordem, v_marca) returning id into v_nova;
    insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico)
      select v_nova, 'quantidade', p.id, r.valor from item_perguntas p join cadastro_itens i on i.id = p.item_id
       where i.codigo = '2911' and p.texto = r.pergunta;
    get diagnostics v_n = row_count;
    if v_n <> 1 then raise exception 'Condição da % não encontrada', r.nome; end if;
    insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
      select v_nova, id, 1, 'adicionar', 1 from cadastro_itens where codigo = r.chicote and ativo is not false;
    get diagnostics v_n = row_count;
    if v_n <> 1 then raise exception 'Chicote % não encontrado', r.chicote; end if;
  end loop;

  select id into v_user from auth_usuarios where nome = 'MATHEUS SPINELLI';
  if v_user is null then raise exception 'Usuário do histórico não encontrado'; end if;
  insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type, metadata)
  values (v_user, 'MATHEUS SPINELLI', 'estrutura', 'veiculo_item_materiais', v_montana::text, null, null, null, 'CREATE',
    jsonb_build_object('descricao', 'Montana LT (OP A1906): barra 210, sirene e chicotes copiados da Strada; material do Nucleon pelas listas de frente e atrás; derivações 41 e 49', 'veiculo', v_montana));
end $$;
