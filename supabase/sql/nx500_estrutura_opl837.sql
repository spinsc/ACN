-- Estrutura de instalação da HONDA NX 500 2026 (OP D0837.2611, Prefeitura de Guaxupé), pela planilha
-- "309 - OPL 837 - GUAXUPE - NX 500", com a sinalização da Flash Engenharia.
-- Pedido do Matheus em 10/12/2026. O veículo não tinha nenhuma estrutura antes.
-- Escolhas dele no mesmo dia:
--   * o material dos Nucleon só vale quando a OP responde "Flash Engenharia" em
--     "A sinalização é da Detech ou da Flash Engenharia?" (a planilha é da sinalização Flash);
--   * o suporte das luzes do retrovisor é o 5124 (FLASH LINEAR RETROVISOR), como na XRE300:
--     a planilha traz 2931, que é o suporte do controlador M01;
--   * a regra do chicote segue a das outras motos (Conjunto Elétrico + Caracterizado + bateria Frontal
--     + Controladora Detech); a OP já responde isso.
-- Material por luz (a planilha traz o total de 4 luzes em cada bloco, dividido por luz):
--   frente (suporte 90° curto 5123) e retrovisor (5124): 2 parafusos M3 320, 2 porcas M3 346, 1 ponta broca 303
--     e 1 kit conector 1643 (o kit já traz terminais e selos, a planilha diz "deve compor o item 1643");
--   atrás (suporte 820): 4 parafusos 320, 4 porcas 346, 0,125 fita 594, 1 conector 760, 4 terminais 33,
--     4 selos 35 (os "Fant." da planilha), 1 parafuso M6x25 275, 1 porca 339 e 2 arruelas 140.
-- Sirene LF40 (1278): usa o suporte que vem com ela; 2 parafusos 276, 4 arruelas 140 e 2 porcas 339.
-- Controlador M01: suporte 2931 no item vendido (1323) e no da planilha (2335).
-- Chicote: 77 (G2 4D / 4T C CONN.), o nome exato da planilha.
do $$
declare
  v uuid := '78af53c5-1598-4b35-ae40-bc56444088c2';                  -- HONDA NX 500 2026
  autor text := 'Matheus Spinelli — planilha OPL 837 (NX 500), 10/12/2026';
  n int;
  r uuid;
begin
  if exists (select 1 from veiculo_item_materiais where veiculo_id = v) or exists (select 1 from veiculo_regras where veiculo_id = v) then
    raise exception 'A NX 500 já tem estrutura gravada: nada foi feito.';
  end if;

  -- Nucleon rubi (2911) e azul (2912): por posição, multiplicado pela resposta da posição e só com "Flash Engenharia".
  insert into veiculo_item_materiais (veiculo_id, item_id, opcao_id, material_item_id, quantidade, acao, ordem, criado_por_nome, multiplicar_pergunta_id, observacoes)
  select v, i.id, fl.id, m.id, x.qtd, 'adicionar', x.ordem, autor, pq.id, x.obs
  from (values
    ('frente',     '5123', 1,     1,  null),
    ('frente',     '320',  2,     2,  null),
    ('frente',     '346',  2,     3,  null),
    ('frente',     '303',  1,     4,  null),
    ('frente',     '1643', 1,     5,  'Kit: já traz terminais e selos (planilha 309)'),
    ('retrovisor', '5124', 1,     6,  'Planilha 309 traz 2931 (suporte do controlador M01); 5124 por escolha do Matheus, como na XRE300'),
    ('retrovisor', '320',  2,     7,  null),
    ('retrovisor', '346',  2,     8,  null),
    ('retrovisor', '303',  1,     9,  null),
    ('retrovisor', '1643', 1,     10, 'Kit: já traz terminais e selos (planilha 309)'),
    ('atras',      '820',  1,     11, null),
    ('atras',      '320',  4,     12, null),
    ('atras',      '346',  4,     13, null),
    ('atras',      '594',  0.125, 14, null),
    ('atras',      '760',  1,     15, null),
    ('atras',      '33',   4,     16, null),
    ('atras',      '35',   4,     17, null),
    ('atras',      '275',  1,     18, null),
    ('atras',      '339',  1,     19, null),
    ('atras',      '140',  2,     20, null)
  ) as x(pos, mat, qtd, ordem, obs)
  cross join (select id, codigo from cadastro_itens where codigo in ('2911', '2912') and ativo) i
  join item_perguntas pq on pq.item_id = i.id and pq.opcao_pai_id is null and pq.texto = case x.pos
    when 'frente' then 'Quantos na frente?'
    when 'atras' then 'Quantos atrás?'
    else 'Quantos no retrovisor? (moto, total da OP)' end
  join item_perguntas pf on pf.item_id = i.id and pf.texto = 'A sinalização é da Detech ou da Flash Engenharia?'
  join item_pergunta_opcoes fl on fl.pergunta_id = pf.id and fl.rotulo = 'Flash Engenharia'
  join cadastro_itens m on m.codigo = x.mat and m.ativo;
  get diagnostics n = row_count;
  if n <> 40 then raise exception 'Nucleon: esperava 40 materiais (20 por cor), vieram %', n; end if;

  -- Sirene LF40 e controlador M01: fixos no item.
  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, ordem, criado_por_nome, observacoes)
  select v, i.id, m.id, x.qtd, 'adicionar', x.ordem, autor, x.obs
  from (values
    ('1278', '276',  2, 1, 'Usar o suporte que acompanha a sirene (planilha 309)'),
    ('1278', '140',  4, 2, null),
    ('1278', '339',  2, 3, null),
    ('1323', '2931', 1, 1, 'Item vendido na OP D0837; a planilha 309 traz o controlador 2335'),
    ('2335', '2931', 1, 1, null)
  ) as x(item, mat, qtd, ordem, obs)
  join cadastro_itens i on i.codigo = x.item and i.ativo
  join cadastro_itens m on m.codigo = x.mat and m.ativo;
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Sirene e controlador: esperava 5 materiais, vieram %', n; end if;

  -- Chicote da moto: mesma condição das outras motos (XRE300, XRE 300 Sahara ADV, Shineray).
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
  select r, id, 1, 'adicionar', 1 from cadastro_itens where codigo = '77' and ativo;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Chicote 77: esperava 1 linha, vieram %', n; end if;
end $$;
