-- Ajuste da estrutura do Fastback 200 (planilha 312), por instrução do Matheus em 11/12/2026, depois de ver o que não entrava na BOM.
-- Vale para os DOIS veículos criados por fastback_200_estrutura_a1790.sql: o Fastback 200 (padrão) e o veículo à parte desativado.
--  * Rádio: o cabo de alimentação Motorola (1545, 3,40 m), o suporte de fixação do rádio (2400), o suporte do PTT (1598) e a antena
--    móvel descaracterizada (2736) entram na regra da INSTALAÇÃO DE RÁDIO (item 1843), junto da chapa 3199, 1 de cada por carro.
--    Regra, e não material do item, porque a instalação é serviço (categoria GENERICO) e o cálculo só lê material por item de quem não é
--    GENERICO. Códigos 1545, 2400 e 1598 = os que as 13 a 14 OPs de rádio anteriores usaram na BOM.
--  * Grade telada: 2739 (peça grade para Slimled4 G2) × 6 por carro, instalando o Slimled vermelho (244), quando a frente tem
--    4 vermelhos + 2 brancos (mesma condição do suporte de 4 luzes).
--  * Inversor 5093: a Tomada 12V (933) e o chicote auxiliar 116 viram material do inversor, 1 de cada.
--  * Sai a regra "Chicote auxiliar da tomada 12V (Tomada 12V vendida)", que o Matheus havia escolhido antes: agora o 116 vem pelo
--    inversor, e deixá-la faria o 116 entrar duas vezes se a tomada fosse vendida.
-- Para desfazer só isto, não há reverter próprio: fastback_200_estrutura_a1790_reverter.sql apaga tudo o que foi gravado nos dois veículos.

do $$
declare
  v_std constant uuid := '5a7e7d16-c149-4ee6-828c-4241a3d96c90';   -- Fastback 200
  v_marca constant text := 'Matheus Spinelli — planilha OPL A1790 (Fastback 200), 11/12/2026';
  v_marca_esp constant text := 'Matheus Spinelli — planilha OPL A1790 (Fastback, interled traseiro só 1790/1895), 11/12/2026';
  v_codigos constant text[] := array['244','243','5093','933','116','1545','2400','1598','2736','2739','3199'];
  v_esp uuid;
  v_n int;
  v_regra uuid;
  v_it jsonb;
  v_cod text;
  r record;
begin
  select id into v_esp from veiculos where criado_por_nome = v_marca_esp;
  if v_esp is null then raise exception 'O veículo à parte não existe: nada foi gravado'; end if;
  foreach v_cod in array v_codigos loop
    select count(*) into v_n from cadastro_itens where codigo = v_cod and ativo;
    if v_n <> 1 then raise exception 'Item de código % não confere com o cadastro (% ativos)', v_cod, v_n; end if;
  end loop;
  select jsonb_object_agg(codigo, id) into v_it from cadastro_itens where ativo and codigo = any (v_codigos);

  for r in select * from (values (v_std, v_marca, 28, 7), (v_esp, v_marca_esp, 34, 9)) as t(veic, marca, mats, regras) loop
    select count(*) into v_n from veiculo_item_materiais where veiculo_id = r.veic;
    if v_n <> r.mats then raise exception 'O veículo % tem % materiais (esperava %): nada foi gravado', r.veic, v_n, r.mats; end if;
    select count(*) into v_n from veiculo_regras where veiculo_id = r.veic;
    if v_n <> r.regras then raise exception 'O veículo % tem % regras (esperava %): nada foi gravado', r.veic, v_n, r.regras; end if;

    -- rádio: a regra da chapa da antena ganha o cabo, os suportes e a antena
    select id into v_regra from veiculo_regras where veiculo_id = r.veic and nome like 'Chapa de reforço da antena%';
    if v_regra is null then raise exception 'Regra da chapa da antena não achada no veículo %', r.veic; end if;
    update veiculo_regras set nome = 'Rádio: chapa da antena, cabo, suportes e antena (instalação de rádio vendida)' where id = v_regra;
    insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values
      (v_regra, (v_it->>'1545')::uuid, 1, 'adicionar', 1),
      (v_regra, (v_it->>'2400')::uuid, 1, 'adicionar', 2),
      (v_regra, (v_it->>'1598')::uuid, 1, 'adicionar', 3),
      (v_regra, (v_it->>'2736')::uuid, 1, 'adicionar', 4);

    -- sai a regra do 116 que dependia da Tomada 12V vendida
    select id into v_regra from veiculo_regras where veiculo_id = r.veic and nome like 'Chicote auxiliar da tomada 12V%';
    if v_regra is null then raise exception 'Regra do chicote 116 não achada no veículo %', r.veic; end if;
    delete from veiculo_regra_condicoes where regra_id = v_regra;
    delete from veiculo_regra_materiais where regra_id = v_regra;
    delete from veiculo_regras where id = v_regra;

    -- inversor: a tomada 12V e o chicote auxiliar 116
    insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome) values
      (r.veic, (v_it->>'5093')::uuid, (v_it->>'933')::uuid, 1, 'adicionar', 'Instrução do Matheus em 11/12/2026: a Tomada 12V da planilha entra pelo inversor', 1, r.marca),
      (r.veic, (v_it->>'5093')::uuid, (v_it->>'116')::uuid, 1, 'adicionar', 'Instrução do Matheus em 11/12/2026: o chicote da tomada entra pelo inversor', 2, r.marca);

    -- grade telada nos Slimleds da frente (4 vermelhos + 2 brancos), instalando o Slimled vermelho
    insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
    values (r.veic, 'Grade para os Slimleds da frente (4 vermelhos + 2 brancos na frente)', 3, r.marca) returning id into v_regra;
    insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'244')::uuid);
    insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico)
    select v_regra, 'quantidade', p.id, case p.item_id when (v_it->>'244')::uuid then 4 else 2 end from item_perguntas p
    where p.item_id in ((v_it->>'244')::uuid, (v_it->>'243')::uuid) and p.opcao_pai_id is null and p.texto = 'Quantos na frente?';
    get diagnostics v_n = row_count;
    if v_n <> 2 then raise exception 'Grade 2739: esperava 2 condições de quantidade e achei %', v_n; end if;
    insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, (v_it->>'2739')::uuid, 6, 'adicionar', 0);
  end loop;

  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_std;
  if v_n <> 30 then raise exception 'Padrão: esperava 30 materiais e ficou com %', v_n; end if;
  select count(*) into v_n from veiculo_regras where veiculo_id = v_std;
  if v_n <> 7 then raise exception 'Padrão: esperava 7 regras e ficou com %', v_n; end if;
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_esp;
  if v_n <> 36 then raise exception 'Veículo à parte: esperava 36 materiais e ficou com %', v_n; end if;
  select count(*) into v_n from veiculo_regras where veiculo_id = v_esp;
  if v_n <> 9 then raise exception 'Veículo à parte: esperava 9 regras e ficou com %', v_n; end if;
end $$;
