-- Estrutura de instalação da HONDA CRF 1000L AFRICA TWIN (OP A1794.2611, Município de Brusque), pela
-- planilha "310 - OPL 1794 - BRUSQUE - CRF 1000L AFRICA TWIN".
-- Pedido do Matheus em 14/12/2026. O veículo não tinha nenhuma estrutura antes.
-- Escolhas dele no mesmo dia:
--   * dos 6 Nucleon, 4 levam suporte (2 no retrovisor, 799; 2 na frente, 5123) e 2 são presos direto na
--     carenagem só com parafuso atarraxante (297, 2 por luz); os brancos são os da carenagem;
--   * a carenagem é perguntada como "lateral" ("Vai na lateral?" Sim, Frontal);
--   * chicote 78 (6D / 0T), o nome escrito na planilha (a coluna de código trazia 79, que é o 2D / 2T);
--   * o veículo estava cadastrado como carro: passa a moto (a pergunta do retrovisor só aparece em moto);
--   * o material dos Nucleon só vale quando a OP responde "Flash Engenharia".
-- Material por luz (a planilha traz o total):
--   frente: suporte 5123, 2 parafusos M3 320, 2 porcas M3 346, 1 ponta broca 303;
--   retrovisor: suporte 799 (ajustar furação) e os mesmos 320, 346 e 303;
--   carenagem: 2 atarraxantes 297.
-- Sirene LF40 (1278): 4 arruelas aba larga 141, 2 parafusos 276, 2 porcas 339 e 1 conector 3 vias 58.
-- Controlador M01 (2335): suporte 2931.
do $$
declare
  v uuid := 'e850f777-26bd-4a0b-862b-a44c87da5eb5';                  -- CRF 1000L AFRICA TWIN
  op uuid := 'cdefacac-b33a-47a5-8215-31b11b95a0e5';                 -- A1794.2611
  autor text := 'Matheus Spinelli — planilha OPL 1794 (Africa Twin), 14/12/2026';
  quem uuid := '7484361a-59db-493e-b670-160ec272a784';
  quem_nome text := 'MATHEUS SPINELLI';
  n int;
  r uuid;
  i_rubi uuid := '00f0881c-c52f-4e81-9070-2027fea401fc';             -- 2911
  i_branco uuid := '51618f3f-463b-4463-9950-4d1df54c768f';           -- 2913
begin
  if exists (select 1 from veiculo_item_materiais where veiculo_id = v) or exists (select 1 from veiculo_regras where veiculo_id = v) then
    raise exception 'A Africa Twin já tem estrutura gravada: nada foi feito.';
  end if;

  update veiculos set tipo = 'motos' where id = v and tipo = 'carros';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Veículo: esperava mudar 1 cadastro de carro para moto, mudaram %', n; end if;

  -- Nucleon frente e retrovisor: por posição, multiplicado pela resposta e só com "Flash Engenharia".
  insert into veiculo_item_materiais (veiculo_id, item_id, opcao_id, material_item_id, quantidade, acao, ordem, criado_por_nome, multiplicar_pergunta_id, observacoes)
  select v, i.id, fl.id, m.id, x.qtd, 'adicionar', x.ordem, autor, pq.id, x.obs
  from (values
    ('frente',     '5123', 1, 1, null),
    ('frente',     '320',  2, 2, null),
    ('frente',     '346',  2, 3, null),
    ('frente',     '303',  1, 4, null),
    ('retrovisor', '799',  1, 5, 'Ajustar a furação (planilha 310)'),
    ('retrovisor', '320',  2, 6, null),
    ('retrovisor', '346',  2, 7, null),
    ('retrovisor', '303',  1, 8, null)
  ) as x(pos, mat, qtd, ordem, obs)
  cross join (select id from cadastro_itens where id in (i_rubi, i_branco) and ativo) i
  join item_perguntas pq on pq.item_id = i.id and pq.opcao_pai_id is null and pq.texto = case x.pos
    when 'frente' then 'Quantos na frente?'
    else 'Quantos no retrovisor? (moto, total da OP)' end
  join item_perguntas pf on pf.item_id = i.id and pf.texto = 'A sinalização é da Detech ou da Flash Engenharia?'
  join item_pergunta_opcoes fl on fl.pergunta_id = pf.id and fl.rotulo = 'Flash Engenharia'
  join cadastro_itens m on m.codigo = x.mat and m.ativo;
  get diagnostics n = row_count;
  if n <> 16 then raise exception 'Nucleon com suporte: esperava 16 materiais (8 por cor), vieram %', n; end if;

  -- Nucleon preso direto na carenagem: perguntado como lateral frontal (as duas perguntas, "Frontal" e "Ambas").
  insert into veiculo_item_materiais (veiculo_id, item_id, opcao_id, material_item_id, quantidade, acao, ordem, criado_por_nome, multiplicar_pergunta_id, observacoes)
  select v, i.id, fl.id, m.id, 2, 'adicionar', 9, autor, pq.id, 'Preso direto na carenagem, sem suporte (planilha 310)'
  from (select id from cadastro_itens where id in (i_rubi, i_branco) and ativo) i
  join item_perguntas pq on pq.item_id = i.id and pq.texto = 'Quantos na lateral frontal?'
  join item_perguntas pf on pf.item_id = i.id and pf.texto = 'A sinalização é da Detech ou da Flash Engenharia?'
  join item_pergunta_opcoes fl on fl.pergunta_id = pf.id and fl.rotulo = 'Flash Engenharia'
  join cadastro_itens m on m.codigo = '297' and m.ativo;
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Nucleon na carenagem: esperava 4 materiais (2 perguntas por cor), vieram %', n; end if;

  -- Sirene LF40 e controlador M01: fixos no item.
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, ordem, criado_por_nome)
  select v, i.id, m.id, x.qtd, 'adicionar', x.ordem, autor
  from (values
    ('1278', '141',  4, 1),
    ('1278', '276',  2, 2),
    ('1278', '339',  2, 3),
    ('1278', '58',   1, 4),
    ('2335', '2931', 1, 1)
  ) as x(item, mat, qtd, ordem)
  join cadastro_itens i on i.codigo = x.item and i.ativo
  join cadastro_itens m on m.codigo = x.mat and m.ativo;
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Sirene e controlador: esperava 5 materiais, vieram %', n; end if;

  -- Chicote da moto: mesma condição das outras motos (XRE300, XRE 300 Sahara ADV, NX 500).
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v, 'Chicote da moto (Conjunto Elétrico vendido)', 0, autor) returning id into r;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id)
  select r, 'item', id from cadastro_itens where codigo = '1687' and ativo;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Conjunto Elétrico 1687: esperava 1 linha, vieram %', n; end if;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select r, 'resposta', o.id
  from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and (
       (p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Caracterizado')
    or (p.texto = 'A bateria é frontal ou traseira?' and o.rotulo = 'Frontal')
    or (p.texto = 'Onde as luzes serão ligadas?' and o.rotulo = 'Controladora Detech'));
  get diagnostics n = row_count;
  if n <> 3 then raise exception 'Condições do chicote: esperava 3 respostas, vieram %', n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  select r, id, 1, 'adicionar', 1 from cadastro_itens where codigo = '78' and ativo;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Chicote 78: esperava 1 linha, vieram %', n; end if;

  -- Respostas da A1794: rubi 2 na frente e 2 no retrovisor; brancos 2 na carenagem (lateral frontal).
  -- Só muda se as respostas ainda são as que foram lidas antes da escolha.
  update op_configuracao_respostas set valor_numerico = 2, automatica = false, respondido_em = now(), respondido_por = quem_nome
   where opl_id = op and pergunta_id = '13655e90-2b98-4ced-9765-282c10c069ce' and valor_numerico = 4;   -- rubi, na frente
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Resposta rubi na frente: esperava 4 antes, linhas mudadas %', n; end if;

  update op_configuracao_respostas set valor_numerico = 0, automatica = false, respondido_em = now(), respondido_por = quem_nome
   where opl_id = op and pergunta_id = 'd66a77fc-3575-48cd-b017-f57962c947d3' and valor_numerico = 2;   -- branco, na frente
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Resposta branco na frente: esperava 2 antes, linhas mudadas %', n; end if;

  update op_configuracao_respostas set opcao_id = 'b25aecb0-d597-44d5-945b-1f85609fcd2f', automatica = false, respondido_em = now(), respondido_por = quem_nome
   where opl_id = op and pergunta_id = 'd18bbc4b-7a15-49f1-9d8b-4e2cc3562057' and opcao_id = '2b10e213-64dd-4195-a51c-06cd20883ed2';   -- branco, vai na lateral: Não -> Sim
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Resposta branco na lateral: esperava "Não" antes, linhas mudadas %', n; end if;

  insert into op_configuracao_respostas (opl_id, item_id, pergunta_id, opcao_id, valor_numerico, automatica, respondido_por)
  values
    (op, i_rubi,   'fc85a976-e812-4823-a419-ff89b34a3963', null, 2, false, quem_nome),     -- rubi no retrovisor
    (op, i_branco, 'eee46cf6-6fa5-452c-849f-0d43785efe06', null, 0, false, quem_nome),     -- branco no retrovisor
    (op, i_branco, 'f012a65b-7480-480a-9007-c1aed2b6db68', 'a41b8836-63ed-4adb-a42c-58576ad0675b', null, false, quem_nome),  -- qual lateral: Frontal
    (op, i_branco, '753cc0c8-1126-4413-8d9d-62e832f21969', null, 2, false, quem_nome);     -- branco na lateral frontal

  insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type, metadata)
  values
    (quem, quem_nome, 'estrutura', 'veiculos', v::text, 'tipo', 'carros', 'motos', 'UPDATE',
      jsonb_build_object('descricao', 'CRF 1000L AFRICA TWIN passou de carro para moto')),
    (quem, quem_nome, 'estrutura', 'veiculos', v::text, 'estrutura', null, 'planilha 310 (OPL 1794)', 'CREATE',
      jsonb_build_object('descricao', 'Estrutura da CRF 1000L AFRICA TWIN gravada pela planilha 310: 25 materiais por item e a regra do chicote 78')),
    (quem, quem_nome, 'pcp', 'oples', op::text, 'respostas_do_veiculo',
      'Nucleon rubi: 4 na frente. Branco: 2 na frente.',
      'Nucleon rubi: 2 na frente e 2 no retrovisor. Branco: 2 na lateral frontal (carenagem).', 'UPDATE',
      jsonb_build_object('opl', 'A1794.2611'));
end $$;
