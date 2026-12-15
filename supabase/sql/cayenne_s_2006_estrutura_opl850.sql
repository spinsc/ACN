-- Estrutura de instalação do Porsche Cayenne S 2006 (OP D0850.2612), pela planilha "308 - OPL 850 - SIEGERT - CAYENNE S 2006".
-- Pedido do Matheus em 08/12/2026. O veículo não tinha nenhuma estrutura antes.
-- Escolhas dele no mesmo dia: o material dos Nucleon vai como está na planilha (2 conectores e 2 suportes por luz) e não entra chicote de derivação.
-- Lidos pelo nome: "Nucleon branco" (a planilha traz 243, que é o Slimled4) = 2913; terminal e selo "-" = 33 e 35; "suporte 90º curvo" = 819;
-- M8x40 = 291; arruela lisa M8 inox = 139; porca M8 = 341.
do $$
declare
  v uuid := 'cbaacd30-43ac-4006-ada3-2b3fe69d1007';                  -- Porsche Cayenne S 2006
  autor text := 'Matheus Spinelli — planilha OPL 850 (Cayenne S), 08/12/2026';
  frente uuid := 'd66a77fc-3575-48cd-b017-f57962c947d3';             -- "Quantos na frente?" do Nucleon branco
  descaracterizado uuid := 'cb52f4ce-cdf5-458f-b645-336bac34b78f';
  bateria_traseira uuid := 'cd6166ae-f206-46da-96e8-1930bb9cf49f';
  n int;
  r uuid;
begin
  if exists (select 1 from veiculo_item_materiais where veiculo_id = v) or exists (select 1 from veiculo_regras where veiculo_id = v) then
    raise exception 'A Cayenne S já tem estrutura gravada: nada foi feito.';
  end if;

  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v, i.id, m.id, x.qtd, 'adicionar', x.ordem, autor, case when x.item = '2913' then frente end
  from (values
    ('2913', '760', 2, 1), ('2913', '33', 8, 2), ('2913', '35', 8, 3), ('2913', '819', 2, 4),
    ('2913', '474', 4, 5), ('2913', '320', 4, 6), ('2913', '332', 8, 7),
    ('1177', '302', 4, 1),
    ('1287', '291', 2, 1), ('1287', '139', 4, 2), ('1287', '341', 2, 3)
  ) as x(item, mat, qtd, ordem)
  join cadastro_itens i on i.codigo = x.item and i.ativo
  join cadastro_itens m on m.codigo = x.mat and m.ativo;
  get diagnostics n = row_count;
  if n <> 11 then raise exception 'Esperava 11 materiais por item, vieram %', n; end if;

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v, 'Chicote principal: descaracterizado + bateria traseira', 0, autor) returning id into r;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id) values (r, 'resposta', descaracterizado), (r, 'resposta', bateria_traseira);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  select r, id, 1, 'adicionar', 1 from cadastro_itens where codigo = '4515' and ativo;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Chicote 4515: esperava 1 linha, vieram %', n; end if;

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v, 'Interligação da sirene com o amplificador S100W (sirene + descaracterizado)', 1, autor) returning id into r;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id)
  select r, 'item', id from cadastro_itens where codigo = '1177' and ativo;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id) values (r, 'resposta', descaracterizado);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  select r, id, 1, 'adicionar', 1 from cadastro_itens where codigo = '1772' and ativo;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Chicote 1772: esperava 1 linha, vieram %', n; end if;

  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v, 'Kit do chicote: suporte do relé e porta-fusíveis (Conjunto Elétrico vendido)', 90, autor) returning id into r;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id)
  select r, 'item', id from cadastro_itens where codigo = '1687' and ativo;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  select r, id, 1, 'adicionar', case codigo when '782' then 1 else 2 end from cadastro_itens where codigo in ('782', '303') and ativo;
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'Kit do chicote: esperava 2 linhas, vieram %', n; end if;
end $$;
