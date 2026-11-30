-- Estrutura da Fiat Toro Volcano 4x4 para a OP A1805.2611 (30/11/2026).
--
-- Decisão do usuário: usar a Toro Freedom (planilha OPL 793, gravada em 23/10/2026) como base e
-- copiar SÓ o que a A1805 vende: amplificador (1177), sirene D100S (1287), Slimled4 vermelho (244),
-- Slimled4 azul (245) e o Conjunto Elétrico (kit do chicote). Entre as versões da Toro o que muda é só
-- a estrutura da barra sinalizadora (o rack de teto original), e a A1805 não vende barra: nada da
-- barra (211) nem as regras que dependem dela (chicote 66 e interligação 61) foi copiado.
-- Os 2 Slimled de TRÁS são um caso específico: o usuário monta a estrutura deles à mão, então as
-- linhas "Quantos atrás?" (conector 760 x0,5 em 244 e 245) também ficaram de fora.
--
-- Tudo entra marcado com o texto abaixo em criado_por_nome, para dar para desfazer
-- (toro_volcano_estrutura_a1805_reverter.sql). Só roda se a Volcano ainda não tem estrutura.

do $$
declare
  v_freedom constant uuid := '1e237a54-75ad-46c6-a865-54de73e30e2e';
  v_volcano constant uuid := '9a8d66bb-36e2-4265-a5bd-656ff7c807cc';
  v_marca   constant text := 'Claude — planilha OPL 793 (Toro Freedom) copiada p/ Volcano 4x4, OP A1805, 30/11/2026';
  v_item_ids constant uuid[] := array[
    '56c49b3f-0e6b-452a-85e5-1153b1af7dfb',  -- 1177 amplificador S100W
    'd92b6765-6097-488f-bf5b-3a16116b8d4c',  -- 1287 sirene D100S
    '4aac14c3-b902-40d6-a328-212fb72ee7a3',  -- 244 Slimled4 vermelho
    'cea70c42-1a5e-4de4-a7c2-5d8de66b5e02'   -- 245 Slimled4 azul
  ]::uuid[];
  v_n_mat int; v_n_regras int; v_regra record; v_nova uuid;
begin
  if exists (select 1 from public.veiculo_item_materiais where veiculo_id = v_volcano)
     or exists (select 1 from public.veiculo_regras where veiculo_id = v_volcano) then
    raise exception 'A Toro Volcano 4x4 já tem estrutura; nada foi copiado.';
  end if;

  -- 1) Materiais por item vendido (sem as linhas multiplicadas por "Quantos atrás?").
  insert into public.veiculo_item_materiais
    (id, veiculo_id, item_id, opcao_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id)
  select gen_random_uuid(), v_volcano, m.item_id, m.opcao_id, m.material_item_id, m.quantidade, m.acao, m.observacoes, m.ordem, v_marca, m.multiplicar_pergunta_id
    from public.veiculo_item_materiais m
    left join public.item_perguntas p on p.id = m.multiplicar_pergunta_id
   where m.veiculo_id = v_freedom
     and m.item_id = any (v_item_ids)
     and coalesce(p.texto, '') <> 'Quantos atrás?';
  get diagnostics v_n_mat = row_count;

  -- 2) Regras do veículo que só dependem do que a OP vende: derivação frontal (2, 4, 6 e 8 luzes)
  --    e o kit do chicote (Conjunto Elétrico vendido). Chicote 66 e interligação 61 dependem da barra.
  v_n_regras := 0;
  for v_regra in
    select r.id, r.nome, r.ordem from public.veiculo_regras r
     where r.veiculo_id = v_freedom
       and (r.nome like 'Slimled — % na frente: Chicote Der. Fr.%' or r.nome like 'Kit do chicote:%')
     order by r.ordem
  loop
    v_nova := gen_random_uuid();
    insert into public.veiculo_regras (id, veiculo_id, nome, ordem, criado_por_nome)
      values (v_nova, v_volcano, v_regra.nome, v_regra.ordem, v_marca);
    insert into public.veiculo_regra_condicoes (id, regra_id, tipo, opcao_id, item_id, pergunta_id, valor_numerico)
      select gen_random_uuid(), v_nova, c.tipo, c.opcao_id, c.item_id, c.pergunta_id, c.valor_numerico
        from public.veiculo_regra_condicoes c where c.regra_id = v_regra.id;
    insert into public.veiculo_regra_materiais (id, regra_id, material_item_id, quantidade, acao, ordem)
      select gen_random_uuid(), v_nova, rm.material_item_id, rm.quantidade, rm.acao, rm.ordem
        from public.veiculo_regra_materiais rm where rm.regra_id = v_regra.id;
    v_n_regras := v_n_regras + 1;
  end loop;

  raise notice 'Volcano 4x4: % materiais e % regras copiados da Freedom.', v_n_mat, v_n_regras;
end $$;
