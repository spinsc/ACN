-- Teste de fiscal_custo_aplicar.sql (09/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE APLICAR"). Roda como a conta de teste ZZTESTE com notas, fornecedor e ligações
-- INVENTADOS; o item usado é um qualquer do cadastro, que o teste põe num estado conhecido e a transação inteira desfaz. Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; s text; n int; x record; j jsonb;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  cnpj constant text := '99999999000199';
  cnpj2 constant text := '99999999000299';
  k1 constant text := '99999999999999999999999999999999999999999931';
  k2 constant text := '99999999999999999999999999999999999999999932';
  k3 constant text := '99999999999999999999999999999999999999999933';
  k4 constant text := '99999999999999999999999999999999999999999934';
  k5 constant text := '99999999999999999999999999999999999999999935';
  k6 constant text := '99999999999999999999999999999999999999999936';
  k7 constant text := '99999999999999999999999999999999999999999937';
  item uuid; item2 uuid; prep text;
begin
  select id into item from public.cadastro_itens where coalesce(ativo, true) and not coalesce(eh_conjunto_instalacao, false) and nome !~* 'conjunto' order by codigo limit 1;
  select id into item2 from public.cadastro_itens where coalesce(ativo, true) and not coalesce(eh_conjunto_instalacao, false) and nome !~* 'conjunto' and id <> item order by codigo limit 1;
  -- o estado de partida do item: custo 100, sem IPI nem ST, NCM 11111111, real, sem embalagem; sem linha fiscal
  prep := format($p$
    update public.cadastro_itens set ipi_pct = 0, st_pct = 0, ncm = '11111111', compra_multiplo = 1, custo_embalagem = null, moeda = 'REAL', ativo = true where id = %L;
    insert into public.cadastro_itens_valores (item_id, custo_unit) values (%L, 100) on conflict (item_id) do update set custo_unit = 100;
  $p$, item, item);
  execute prep;
  delete from public.fiscal_itens where item_id = item;

  -- ajudante: tenta a gravação e devolve "ok" ou o código do erro (SQLSTATE), para o teste conferir a recusa certa
  execute $f$ create function public.zz_tenta(p jsonb) returns text language plpgsql as $b$ begin perform public.fiscal_custo_aplicar(p); return 'ok'; exception when others then return sqlstate || ': ' || sqlerrm; end $b$ $f$;

  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, emissao_dia, destinatario_doc, empresa) values
    (k1, cnpj, 'ZZ FORNECEDOR', 88001, '2026-11-01', '00000000000191', 'ACN'),
    (k2, cnpj, 'ZZ FORNECEDOR', 88002, '2026-11-20', '00000000000191', 'ACN'),
    (k3, cnpj, 'ZZ FORNECEDOR', 88003, '2026-11-25', '00000000000191', 'ACN'),
    (k4, cnpj, 'ZZ FORNECEDOR', 88004, '2026-11-22', '00000000000272', 'DETECH'),
    (k5, cnpj, 'ZZ FORNECEDOR', 88005, '2026-11-26', '00000000000191', 'ACN'),
    (k6, cnpj2, 'ZZ OUTRO FORNECEDOR', 99001, '2026-11-27', '00000000000191', 'ACN'),
    (k7, cnpj, 'ZZ FORNECEDOR', 88007, '2026-11-28', '00000000000191', 'ACN');
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, ncm, cest, cfop, origem) values
    (k1, 1, 'ZZ1', 'PARAFUSO', 'CE', 2, '73181500', '1000100', '5102', '1'),
    (k2, 1, ' ZZ1 ', 'PARAFUSO', 'ce ', 3, '73181500', null, '5102', '0'),
    (k3, 1, 'ZZ1', 'PARAFUSO CANCELADO', 'CE', 99, '73181500', null, '5102', '0'),
    (k4, 1, 'ZZ1', 'PARAFUSO SEM DADO FISCAL', 'CE', 1, null, null, '5102', null),
    (k5, 1, 'ZZ1', 'PARAFUSO NA REMESSA', 'CE', 7, '73181500', null, '5901', '0'),
    (k6, 1, 'ZZ1', 'PRODUTO DE OUTRO FORNECEDOR', 'CE', 4, '73181500', null, '5102', '0'),
    (k7, 1, 'ZZ3', 'LINHA SEM QUANTIDADE', 'UN', 0, '73181500', null, '5102', '0');
  insert into public.fiscal_entradas_itens_valores (chave, n, valor_unitario, valor_total, valor_frete, valor_desconto, valor_outras, valor_ipi, valor_st) values
    (k1, 1, 100, 200, 5, 15, 0, 10, 0),       -- líquido 190, 2 unidades: R$ 95,00 + IPI de R$ 5,00 = R$ 100,00 por unidade
    (k2, 1, 110, 330, 0, 0, 0, 33, 0),        -- 3 unidades: R$ 110,00 + IPI de 10% = R$ 121,00
    (k3, 1, 100, 9900, 0, 0, 0, 0, 0),
    (k4, 1, 150, 150, 0, 0, 0, 0, 0),         -- R$ 150,00: 50% acima do cadastro (a trava de 30%)
    (k5, 1, 100, 700, 0, 0, 0, 0, 0),
    (k6, 1, 50, 200, 0, 0, 0, 0, 0),
    (k7, 1, 10, 0, 0, 0, 0, 0, 0);
  insert into public.fiscal_entradas_eventos (chave, tp_evento, cstat) values (k3, '110111', '135');
  insert into public.fiscal_entradas_tipos (chave, tipo, origem) values (k1, 'industrializacao', 'pessoa'), (k2, 'industrializacao', 'pessoa'), (k4, 'revenda', 'pessoa'), (k5, 'remessa_cliente', 'pessoa');
  insert into public.fiscal_produtos_fornecedor (emitente_cnpj, codigo, unidade, situacao, item_id, fator) values
    (cnpj, 'ZZ1', 'CE', 'ligado', item, 1),
    (cnpj, 'ZZ3', 'UN', 'ligado', item, 1),
    (cnpj2, 'ZZ1', 'CE', 'nao_e_item', null, null);

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);

  -- 1) só a Logística: não entra
  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('cest'), 'antes', jsonb_build_object('cest', null)));
  r := r || case when s like '42501%' then 'OK    quem só tem a Logística não aplica nada' else '<< FALHA Logística: ' || s end || E'\n';
  execute 'reset role';

  -- 2) Compras SEM "Ver valores": não entra
  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb, ver_valores = false where id = zz;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('cest'), 'antes', jsonb_build_object('cest', null)));
  r := r || case when s like '42501%' then 'OK    sem "Ver valores" não aplica' else '<< FALHA sem ver valores: ' || s end || E'\n';
  execute 'reset role';

  -- 3) Fiscal (não é Admin): custo, IPI, ST e NCM são do item e só o Admin altera; CEST e origem são dele
  update public.auth_usuarios set abas_permitidas = '["fiscal"]'::jsonb, ver_valores = true where id = zz;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('custo'), 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  r := r || case when s like 'LC010%' then 'OK    o Fiscal não altera o custo (é do item: só o Admin)' else '<< FALHA custo pelo Fiscal: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('ncm'), 'antes', jsonb_build_object('ncm', '11111111')));
  r := r || case when s like 'LC010%' then 'OK    o Fiscal não altera o NCM do item' else '<< FALHA NCM pelo Fiscal: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('cest'), 'antes', jsonb_build_object('cest', null)));
  r := r || case when s = 'ok' then 'OK    o Fiscal aplica o CEST da nota' else '<< FALHA CEST pelo Fiscal: ' || s end || E'\n';
  execute 'reset role';
  select * into x from public.fiscal_itens where item_id = item;
  r := r || case when x.cest = '1000100' and x.cest_nao_se_aplica is false and x.origem_fiscal is null then 'OK    o CEST ficou no cadastro fiscal e nada mais mudou' else '<< FALHA CEST gravado: ' || coalesce(row_to_json(x)::text, 'nada') end || E'\n';
  -- o "antes" velho (outra pessoa já mudou o CEST) é recusado
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('cest'), 'antes', jsonb_build_object('cest', null)));
  r := r || case when s like 'LC013%' then 'OK    se o CEST já mudou, a tela velha é recusada (ninguém sobrescreve o que não viu)' else '<< FALHA antes velho: ' || s end || E'\n';
  -- a origem 1 da nota entra como 2 (importada comprada no mercado interno); o CEST não é tocado
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('origem'), 'antes', jsonb_build_object('origem_fiscal', null)));
  r := r || case when s = 'ok' then 'OK    o Fiscal aplica a origem' else '<< FALHA origem: ' || s end || E'\n';
  execute 'reset role';
  select * into x from public.fiscal_itens where item_id = item;
  r := r || case when x.origem_fiscal = 2 and x.cest = '1000100' then 'OK    origem 1 da nota entrou como 2 e o CEST ficou como estava' else '<< FALHA origem gravada: ' || coalesce(row_to_json(x)::text, 'nada') end || E'\n';

  -- 4) Admin: o custo da nota na nossa unidade (a mesma conta de FiscalCusto.ts)
  update public.auth_usuarios set abas_permitidas = '[]'::jsonb, perfil = 'Admin' where id = zz;
  execute 'set local role authenticated';
  j := public.fiscal_custo_aplicar(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('custo'), 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  execute 'reset role';
  select v.custo_unit, i.ipi_pct, i.st_pct into x from public.cadastro_itens i join public.cadastro_itens_valores v on v.item_id = i.id where i.id = item;
  r := r || case when (j->>'ok')::boolean and x.custo_unit = 95.0000 and x.ipi_pct = 5.2632 and x.st_pct = 0 and (j->>'diferenca_pct')::numeric = 0 and j->>'empresa' = 'ACN'
    then 'OK    custo da nota (R$ 95,00 + IPI 5,2632%) gravado no cadastro, diferença 0% e empresa ACN' else '<< FALHA custo gravado: ' || x::text || ' ' || j::text end || E'\n';
  select * into x from public.fiscal_custo_aplicacoes where item_id = item and 'custo' = any (campos);
  r := r || case when x.empresa = 'ACN' and x.numero = 88001 and x.fornecedor = 'ZZ FORNECEDOR' and x.motivo is null and (x.antes->>'custo_unit')::numeric = 100 and (x.depois->>'custo_unit')::numeric = 95
      and x.aplicado_por_id = zz and x.diferenca_pct = 0
    then 'OK    o histórico guarda a empresa, a nota, o antes e o depois, e quem aplicou' else '<< FALHA histórico: ' || coalesce(row_to_json(x)::text, 'nada') end || E'\n';

  -- 5) +21% (k2) aplica sem motivo; o ST sem valor fica 0
  execute prep;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k2, 'n', 1, 'campos', jsonb_build_array('custo'), 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  execute 'reset role';
  select v.custo_unit, i.ipi_pct, i.st_pct into x from public.cadastro_itens i join public.cadastro_itens_valores v on v.item_id = i.id where i.id = item;
  r := r || case when s = 'ok' and x.custo_unit = 110.0000 and x.ipi_pct = 10.0000 then 'OK    +21% aplica sem pedir motivo (a linha tem espaço no código e minúscula na unidade)' else '<< FALHA +21%: ' || s || ' ' || x::text end || E'\n';

  -- 6) a trava de 30%: sem motivo (ou com motivo curto) recusa; com motivo aplica; a empresa é a da nota (DETECH)
  execute prep;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k4, 'n', 1, 'campos', jsonb_build_array('custo'), 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  r := r || case when s like 'LC030%' then 'OK    +50% sem motivo é recusado' else '<< FALHA trava sem motivo: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k4, 'n', 1, 'campos', jsonb_build_array('custo'), 'motivo', 'ok', 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  r := r || case when s like 'LC030%' then 'OK    motivo de 2 letras não vale' else '<< FALHA motivo curto: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k4, 'n', 1, 'campos', jsonb_build_array('custo'), 'motivo', 'fornecedor reajustou o preço em novembro', 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  execute 'reset role';
  select * into x from public.fiscal_custo_aplicacoes where item_id = item and numero = 88004;
  r := r || case when s = 'ok' and x.empresa = 'DETECH' and x.diferenca_pct = 50 and x.motivo = 'fornecedor reajustou o preço em novembro' and (select custo_unit from public.cadastro_itens_valores where item_id = item) = 150
    then 'OK    com motivo aplica; a empresa é a da nota (DETECH), a diferença e o motivo ficam no histórico' else '<< FALHA com motivo: ' || s || ' ' || coalesce(row_to_json(x)::text, 'nada') end || E'\n';

  -- 7) a tela velha: o custo mudou enquanto a janela estava aberta (agora é 150, a tela leu 100)
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k2, 'n', 1, 'campos', jsonb_build_array('custo'), 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  r := r || case when s like 'LC013%' then 'OK    custo que mudou depois da leitura da tela é recusado' else '<< FALHA custo velho: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k2, 'n', 1, 'campos', jsonb_build_array('custo'), 'antes', '{}'::jsonb));
  r := r || case when s like 'LC013%' then 'OK    sem o "antes" a gravação não passa' else '<< FALHA sem antes: ' || s end || E'\n';
  execute 'reset role';

  -- 8) NCM: grava o da nota (só dígitos) e confere o antes; nota sem NCM, sem CEST ou sem origem recusa
  execute prep;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('ncm'), 'antes', jsonb_build_object('ncm', '99999999')));
  r := r || case when s like 'LC013%' then 'OK    NCM que mudou depois da leitura é recusado' else '<< FALHA ncm velho: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('ncm'), 'antes', jsonb_build_object('ncm', '1111.11.11')));
  execute 'reset role';
  r := r || case when s = 'ok' and (select ncm from public.cadastro_itens where id = item) = '73181500' and (select custo_unit from public.cadastro_itens_valores where item_id = item) = 100
    then 'OK    NCM da nota aplicado (o antes casa sem pontuação) e o custo não foi tocado' else '<< FALHA ncm: ' || s end || E'\n';
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k4, 'n', 1, 'campos', jsonb_build_array('ncm'), 'antes', jsonb_build_object('ncm', '73181500')));
  r := r || case when s like 'LC040%' then 'OK    nota sem NCM de 8 dígitos recusa' else '<< FALHA sem ncm: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k4, 'n', 1, 'campos', jsonb_build_array('cest'), 'antes', jsonb_build_object('cest', '1000100')));
  r := r || case when s like 'LC041%' then 'OK    nota sem CEST recusa' else '<< FALHA sem cest: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k4, 'n', 1, 'campos', jsonb_build_array('origem'), 'antes', jsonb_build_object('origem_fiscal', 2)));
  r := r || case when s like 'LC043%' then 'OK    nota sem origem recusa' else '<< FALHA sem origem: ' || s end || E'\n';
  execute 'reset role';
  update public.fiscal_itens set cest_nao_se_aplica = true where item_id = item;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('cest'), 'antes', jsonb_build_object('cest', '1000100')));
  r := r || case when s like 'LC042%' then 'OK    CEST não se aplica (marca do cadastro fiscal): recusa até desmarcar' else '<< FALHA cest nao se aplica: ' || s end || E'\n';
  execute 'reset role';
  update public.fiscal_itens set cest_nao_se_aplica = false where item_id = item;

  -- 9) a linha da nota precisa valer agora
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k3, 'n', 1, 'campos', jsonb_build_array('ncm'), 'antes', jsonb_build_object('ncm', '73181500')));
  r := r || case when s like 'LC020%' then 'OK    nota cancelada não vale' else '<< FALHA cancelada: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k5, 'n', 1, 'campos', jsonb_build_array('ncm'), 'antes', jsonb_build_object('ncm', '73181500')));
  r := r || case when s like 'LC020%' then 'OK    remessa de cliente não vale' else '<< FALHA remessa: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k6, 'n', 1, 'campos', jsonb_build_array('ncm'), 'antes', jsonb_build_object('ncm', '73181500')));
  r := r || case when s like 'LC020%' then 'OK    produto que não é item nosso não vale' else '<< FALHA nao_e_item: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item2, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('ncm'), 'antes', jsonb_build_object('ncm', '1')));
  r := r || case when s like 'LC020%' then 'OK    produto ligado a OUTRO item não vale para este' else '<< FALHA outro item: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k7, 'n', 1, 'campos', jsonb_build_array('custo'), 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  r := r || case when s like 'LC021%' then 'OK    linha sem quantidade não permite calcular o custo' else '<< FALHA sem quantidade: ' || s end || E'\n';
  execute 'reset role';

  -- 10) o item que o custo não se aplica por aqui
  update public.cadastro_itens set compra_multiplo = 2, custo_embalagem = 10 where id = item;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('custo'), 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  r := r || case when s like 'LC012%' then 'OK    item comprado em embalagem: o custo se ajusta pela ficha' else '<< FALHA embalagem: ' || s end || E'\n';
  execute 'reset role';
  execute prep;
  update public.cadastro_itens set moeda = 'USD' where id = item;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('custo'), 'antes', jsonb_build_object('custo_unit', 100, 'ipi_pct', 0, 'st_pct', 0)));
  r := r || case when s like 'LC012%' then 'OK    item com custo em dólar: o custo se ajusta pela ficha' else '<< FALHA moeda: ' || s end || E'\n';
  execute 'reset role';
  execute prep;
  update public.cadastro_itens set ativo = false where id = item;
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('ncm'), 'antes', jsonb_build_object('ncm', '11111111')));
  r := r || case when s like 'LC011%' then 'OK    item desativado não recebe nada' else '<< FALHA desativado: ' || s end || E'\n';
  execute 'reset role';
  execute prep;

  -- 11) pedido malformado
  execute 'set local role authenticated';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', '[]'::jsonb, 'antes', '{}'::jsonb));
  r := r || case when s like 'LC001%' then 'OK    sem campo marcado recusa' else '<< FALHA sem campo: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'chave', k1, 'n', 1, 'campos', jsonb_build_array('preco_de_venda'), 'antes', '{}'::jsonb));
  r := r || case when s like 'LC001%' then 'OK    campo desconhecido recusa (a janela não escolhe o que gravar)' else '<< FALHA campo desconhecido: ' || s end || E'\n';
  s := public.zz_tenta(jsonb_build_object('item_id', item, 'campos', jsonb_build_array('ncm'), 'antes', '{}'::jsonb));
  r := r || case when s like 'LC001%' then 'OK    sem a nota recusa' else '<< FALHA sem nota: ' || s end || E'\n';

  -- 12) o histórico do item e a contagem das OPs com nota
  select count(*) into n from public.fiscal_custo_aplicacoes where item_id = item;
  j := public.fiscal_custo_aplicacoes_do_item(item);
  r := r || case when jsonb_array_length(j) = n and n = 6 and (j->0->>'aplicado_por') is not null then 'OK    a leitura do histórico devolve as ' || n || ' aplicações, com o nome de quem aplicou' else '<< FALHA histórico do item: ' || n || ' ' || left(j::text, 200) end || E'\n';
  r := r || case when public.fiscal_item_em_ops_com_nota(item) = 0 then 'OK    nenhuma OP com nota usa o item de teste' else '<< FALHA ops com nota' end || E'\n';
  execute 'reset role';

  -- 13) Compras sem "Ver valores" não lê o histórico; a chave pública não executa nenhuma das funções
  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb, perfil = 'Almoxarifado', ver_valores = false where id = zz;
  execute 'set local role authenticated';
  j := public.fiscal_custo_aplicacoes_do_item(item);
  r := r || case when jsonb_array_length(j) = 0 then 'OK    sem "Ver valores" o histórico vem vazio' else '<< FALHA histórico sem valores' end || E'\n';
  execute 'reset role';
  execute 'set local role anon';
  begin
    perform public.fiscal_custo_aplicar(jsonb_build_object('item_id', item));
    r := r || '<< FALHA a chave pública aplicou' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não aplica' || E'\n'; end;
  execute 'reset role';
  raise exception E'TESTE APLICAR (tudo desfeito)\n%', r;
end $teste$;
