-- Teste de compras_conferencia_de_notas.sql (E7, 09/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE E7"). Roda como a conta de teste ZZTESTE, com fornecedores, notas,
-- pedidos e cotações INVENTADOS (números PC-999xx, para não gastar a sequência dos pedidos de verdade). Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; s text; n int; j jsonb; x jsonb;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  cnpjA constant text := '99999999000199';
  cnpjB constant text := '99999999000299';
  fa uuid := gen_random_uuid(); fb uuid := gen_random_uuid();
  k text[] := array[]::text[];
  p uuid[] := array[]::uuid[]; c uuid[] := array[]::uuid[];
  i int;
begin
  for i in 1..20 loop
    k := k || (repeat('9', 40) || lpad(i::text, 4, '0'));
    p := p || gen_random_uuid(); c := c || gen_random_uuid();
  end loop;

  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when ok then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_lig(p jsonb) returns text language plpgsql as $b$ declare j jsonb; begin j := public.compras_nota_ligar(p); return 'ok:' || coalesce(j->>'situacao', '') || ':' || coalesce(j->>'avisos', ''); exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_linha(ped uuid, cot uuid) returns jsonb language sql as $b$ select x from jsonb_array_elements(public.compras_conferencia(array[ped])->'linhas') x where nullif(x->>'cotacao_id', '') is not distinct from cot::text limit 1 $b$ $f$;
  execute $f$ create function public.zz_t(sql text) returns text language plpgsql as $b$ begin execute sql; return 'ok'; exception when others then return sqlstate; end $b$ $f$;

  -- ═══ fornecedores e notas de mentira ═══
  insert into public.compras_fornecedores (id, nome, nome_norm, cnpj_cpf) values (fa, 'ZZ E7 FORNECEDOR A', 'zz e7 fornecedor a', cnpjA), (fb, 'ZZ E7 FORNECEDOR B', 'zz e7 fornecedor b', cnpjB);
  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, serie, emissao_dia, destinatario_doc, empresa, fornecedor_id, qtd_itens) values
    (k[1],  cnpjA, 'ZZ E7 FORNECEDOR A', 7320,   1, '2026-11-12', '00000000000191', 'ACN', fa, 1),   -- 3000,00, 15 un
    (k[2],  cnpjA, 'ZZ E7 FORNECEDOR A', 276306, 1, '2026-11-25', '00000000000191', 'ACN', fa, 1),   -- 919,80, 4 un
    (k[3],  cnpjA, 'ZZ E7 FORNECEDOR A', 15311,  1, '2026-11-03', '00000000000191', 'ACN', fa, 2),   -- 2503,97, duas linhas
    (k[4],  cnpjA, 'ZZ E7 FORNECEDOR A', 88004,  1, '2026-11-22', '00000000000191', 'ACN', fa, 1),   -- 1030,00 com 30,00 de frete, 10 un
    (k[5],  cnpjA, 'ZZ E7 FORNECEDOR A', 88005,  1, '2026-11-22', '00000000000191', 'ACN', fa, 1),   -- mesmo número, série 1
    (k[6],  cnpjA, 'ZZ E7 FORNECEDOR A', 88005,  2, '2026-11-23', '00000000000191', 'ACN', fa, 1),   -- mesmo número, série 2 (ambígua)
    (k[7],  cnpjB, 'ZZ E7 FORNECEDOR B', 99001,  1, '2026-11-27', '00000000000191', 'ACN', fb, 1),   -- de outro fornecedor
    (k[8],  cnpjA, 'ZZ E7 FORNECEDOR A', 88007,  1, '2026-11-28', '00000000000191', 'ACN', fa, 1),   -- cancelada
    (k[9],  cnpjA, 'ZZ E7 FORNECEDOR A', 88008,  1, '2026-11-28', '00000000000191', 'ACN', fa, 1),   -- remessa de cliente
    (k[10], cnpjA, 'ZZ E7 FORNECEDOR A', 88009,  1, '2026-11-29', '00000000000191', 'ACN', fa, 1),   -- 102,00
    (k[11], cnpjA, 'ZZ E7 FORNECEDOR A', 88010,  1, '2026-11-29', '00000000000191', 'ACN', fa, 1),   -- 102,01
    (k[12], cnpjA, 'ZZ E7 FORNECEDOR A', 88011,  1, '2026-11-30', '00000000000191', 'ACN', fa, 1),   -- 3000,00 (para o pedido de dois fornecedores)
    (k[13], cnpjA, 'ZZ E7 FORNECEDOR A', 88012,  1, '2026-11-30', '00000000000191', 'ACN', fa, 1),   -- 200,00 (empresa diferente do pedido)
    (k[14], cnpjA, 'ZZ E7 FORNECEDOR A', 88013,  1, '2026-11-30', '00000000000191', 'ACN', fa, 1);   -- 15,00 com 99 unidades
  insert into public.fiscal_entradas_valores (chave, valor_nf, valor_frete) values
    (k[1], 3000.00, 0), (k[2], 919.80, 0), (k[3], 2503.97, 0), (k[4], 1030.00, 30), (k[5], 500, 0), (k[6], 500, 0), (k[7], 500, 0), (k[8], 100, 0), (k[9], 100, 0),
    (k[10], 102.00, 0), (k[11], 102.01, 0), (k[12], 3000.00, 0), (k[13], 200.00, 0), (k[14], 15.00, 0);
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade) values
    (k[1], 1, 'A1', 'CHAPA', 'UN', 15), (k[2], 1, 'A2', 'VENTILADOR', 'PC', 4), (k[3], 1, 'A3', 'CABO', 'UN', 1), (k[3], 2, 'A4', 'CAMERA', 'PC', 6),
    (k[4], 1, 'A5', 'PECA', 'UN', 10), (k[5], 1, 'A6', 'X', 'UN', 1), (k[6], 1, 'A6', 'X', 'UN', 1), (k[7], 1, 'B1', 'Y', 'UN', 1), (k[8], 1, 'A7', 'Z', 'UN', 1),
    (k[9], 1, 'A8', 'W', 'UN', 1), (k[10], 1, 'A9', 'V', 'UN', 1), (k[11], 1, 'A9', 'V', 'UN', 1), (k[12], 1, 'A1', 'CHAPA', 'UN', 15), (k[13], 1, 'A10', 'U', 'UN', 1), (k[14], 1, 'A11', 'T', 'UN', 99);
  insert into public.fiscal_entradas_eventos (chave, tp_evento, cstat) values (k[8], '110111', '135');
  insert into public.fiscal_entradas_tipos (chave, tipo, origem) values (k[9], 'remessa_cliente', 'pessoa');

  -- ═══ pedidos e cotações de mentira (o id da vencedora já vem no pedido: nenhuma atualização, para não gastar número de OC) ═══
  execute $f$ create function public.zz_ped(ped uuid, cot uuid, num text, st text, emp text, forn uuid, valor numeric, q numeric, nf text, fr numeric default null) returns void language plpgsql as $b$
    begin
      insert into public.pcp_pedidos_compra (id, numero_pedido, numero_oc, status_compra, empresa, fornecedor, descricao_material, itens, numero_nf, data_recebimento_real)
        values (ped, num, case when st <> 'Pendente' then 'OC-ZZ-' || num end, st, emp, 'ZZ E7 FORNECEDOR A', 'ZZ pedido de teste', jsonb_build_array(jsonb_build_object('nome', 'ITEM ZZ', 'quantidade', q, 'quantidade_comprada', q)), nf, case when st = 'Recebido' then '2026-12-01'::timestamptz end);
      insert into public.pcp_cotacoes_fornecedores (id, pedido_id, fornecedor_nome, fornecedor_id, valor, frete_tipo, frete_valor)
        values (cot, ped, 'ZZ E7 FORNECEDOR A', forn, valor, case when fr is not null then 'pago' else 'gratis' end, fr);
      update public.pcp_pedidos_compra set vencedora_id = cot where id = ped;
    end $b$ $f$;
  perform public.zz_ped(p[1],  c[1],  'PC-99901', 'Recebido', 'ACN', fa, 3000.00, 15, '007.320');
  perform public.zz_ped(p[2],  c[2],  'PC-99902', 'Recebido', 'ACN', fa, 919.84, 4, '276306');
  perform public.zz_ped(p[4],  c[4],  'PC-99904', 'Recebido', 'ACN', fa, 1050.00, 10, '88004', 50);              -- cotação de 1050 com 50 de frete pago à parte: o pedido vale 1000
  perform public.zz_ped(p[5],  c[5],  'PC-99905', 'Recebido', 'ACN', fa, 500, 1, '88005 serie 1');              -- número em duas séries: ambígua
  perform public.zz_ped(p[6],  c[6],  'PC-99906', 'Recebido', 'ACN', fa, 500, 1, '99001');                       -- o número é de uma nota de OUTRO fornecedor
  perform public.zz_ped(p[7],  c[7],  'PC-99907', 'Recebido', 'ACN', fa, 500, 1, '0000');                        -- a Logística digitou zeros
  perform public.zz_ped(p[8],  c[8],  'PC-99908', 'Recebido', 'ACN', fa, 100, 1, '88007');                       -- nota cancelada
  perform public.zz_ped(p[9],  c[9],  'PC-99909', 'Comprado', 'ACN', fa, 100.00, 1, null);                       -- 102,00: dentro dos 2%
  perform public.zz_ped(p[10], c[10], 'PC-99910', 'Comprado', 'ACN', fa, 100.00, 1, null);                       -- 102,01: fora
  perform public.zz_ped(p[12], c[12], 'PC-99912', 'Pendente', 'ACN', fa, 100, 1, null);                          -- ainda não foi comprado
  perform public.zz_ped(p[13], c[13], 'PC-99913', 'Comprado', 'DETECH', fa, 200.00, 1, null);                    -- empresa do pedido diferente da nota
  perform public.zz_ped(p[14], c[14], 'PC-99914', 'Comprado', 'ACN', fa, 3000.00, 15, null);                     -- vai dividir a nota k1 com o pedido 1
  perform public.zz_ped(p[15], c[15], 'PC-99915', 'Comprado', 'ACN', fa, 500, 1, null);                          -- para ligar à nota de outro fornecedor
  perform public.zz_ped(p[16], c[16], 'PC-99916', 'Comprado', 'ACN', fa, 15.00, 1, null);                        -- 1 unidade no pedido × 99 na nota: quantidade diferente
  -- pedido 3: dois itens (6 + 1), valor 2764,07, sem número digitado
  insert into public.pcp_pedidos_compra (id, numero_pedido, numero_oc, status_compra, empresa, fornecedor, descricao_material, itens, numero_nf, data_recebimento_real) values
    (p[3], 'PC-99903', 'OC-ZZ-99903', 'Recebido', 'ACN', 'ZZ E7 FORNECEDOR A', 'ZZ dois itens', '[{"nome":"CAMERA","quantidade":6,"quantidade_comprada":6},{"nome":"CABO","quantidade":1,"quantidade_comprada":1}]'::jsonb, '0000', '2026-12-02'::timestamptz);
  insert into public.pcp_cotacoes_fornecedores (id, pedido_id, fornecedor_nome, fornecedor_id, valor) values (c[3], p[3], 'ZZ E7 FORNECEDOR A', fa, 2764.07);
  update public.pcp_pedidos_compra set vencedora_id = c[3] where id = p[3];
  -- pedido 11: DOIS fornecedores (A com o item 0, B com o item 1), cada um com a sua entrega
  insert into public.pcp_pedidos_compra (id, numero_pedido, numero_oc, status_compra, empresa, fornecedor, descricao_material, itens, vencedoras, numero_nf, data_recebimento_real) values
    (p[11], 'PC-99911', 'OC-ZZ-99911', 'Recebido', 'ACN', 'ZZ E7 FORNECEDOR A + ZZ E7 FORNECEDOR B', 'ZZ dois fornecedores',
     '[{"nome":"CHAPA","quantidade":15,"quantidade_comprada":15},{"nome":"TUBO","quantidade":2,"quantidade_comprada":2}]'::jsonb,
     jsonb_build_array(jsonb_build_object('cotacao_id', c[11], 'fornecedor', 'ZZ E7 FORNECEDOR A', 'itens', jsonb_build_array(0)), jsonb_build_object('cotacao_id', c[17], 'fornecedor', 'ZZ E7 FORNECEDOR B', 'itens', jsonb_build_array(1))),
     '0000 / 00000', '2026-12-03'::timestamptz);
  insert into public.pcp_cotacoes_fornecedores (id, pedido_id, fornecedor_nome, fornecedor_id, valor) values (c[11], p[11], 'ZZ E7 FORNECEDOR A', fa, 3000.00), (c[17], p[11], 'ZZ E7 FORNECEDOR B', fb, 500.00);
  insert into public.compras_entregas (pedido_id, cotacao_id, fornecedor, itens, data_prevista, situacao, numero_nf, data_recebimento_real) values
    (p[11], c[11], 'ZZ E7 FORNECEDOR A', '[0]'::jsonb, '2026-12-01', 'recebida', '88011', '2026-12-03'),
    (p[11], c[17], 'ZZ E7 FORNECEDOR B', '[1]'::jsonb, '2026-12-01', 'aguardando', null, null);

  -- ═══ a pessoa: ZZTESTE só com a aba Logística e sem "Ver valores" ═══
  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb, perfil = 'Almoxarifado', ver_valores = false where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);

  -- 1) o número digitado
  r := r || public.zz_ok(public.compras_nf_numero('000.086.313') = 86313, 'número "000.086.313" vira 86313');
  r := r || public.zz_ok(public.compras_nf_numero('219.745 serie 4') = 219745, 'número "219.745 serie 4" vira 219745 (a série fica de fora)');
  r := r || public.zz_ok(public.compras_nf_numero('229 série 1') = 229, 'número "229 série 1" (com acento) vira 229');
  r := r || public.zz_ok(public.compras_nf_numero('000.005.302 serie 01') = 5302, 'número "000.005.302 serie 01" vira 5302');
  r := r || public.zz_ok(public.compras_nf_numero('NF 15311') = 15311, 'número "NF 15311" vira 15311');
  r := r || public.zz_ok(public.compras_nf_numero('12 / 34') = 12, 'com várias notas vale a primeira');
  r := r || public.zz_ok(public.compras_nf_numero('0000') is null and public.compras_nf_numero('000') is null and public.compras_nf_numero('0000 / 00000') is null, 'zeros ("0000", "000") não são número');
  r := r || public.zz_ok(public.compras_nf_numero(null) is null and public.compras_nf_numero('  ') is null and public.compras_nf_numero('sem nota') is null, 'vazio, espaços e texto sem número dão nulo');
  r := r || public.zz_ok(public.compras_nf_numero('1234567890123') is null, 'mais de 9 dígitos não é número de nota (não estoura)');

  -- 2) quem usa
  execute 'set local role authenticated';
  r := r || public.zz_ok(public.compras_conferencia_pode(), 'a Logística pode usar a conferência');
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["rh"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  s := public.zz_t('select public.compras_conferencia()');
  r := r || public.zz_ok(s = '42501', 'quem não é do Compras, Financeiro, Fiscal ou Logística não lê a conferência (' || s || ')');
  s := public.zz_t('select public.compras_notas_ligar_sozinhas()');
  r := r || public.zz_ok(s = '42501', 'nem liga notas sozinho (' || s || ')');
  s := public.zz_t('select public.compras_tolerancia_ler()');
  r := r || public.zz_ok(s = '42501', 'nem lê a tolerância (' || s || ')');
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb where id = zz;

  -- 3) a ligação sozinha: pedidos 1 a 8 (os de 1, 2, 3, 4 e 5 a 8 têm o que avaliar)
  execute 'set local role authenticated';
  j := public.compras_notas_ligar_sozinhas(p[1:8], null);
  r := r || public.zz_ok((j->>'ligadas')::int = 3, 'ligou sozinho as 3 que batem (7320, 276306 e 88004): ' || j::text);
  r := r || public.zz_ok((j->>'ambiguas')::int = 1, 'a de número repetido em duas séries ficou ambígua, sem ligar nenhuma');
  r := r || public.zz_ok((j->>'avaliadas')::int = 6, 'avaliou só os que têm número digitado (zeros não contam): ' || j::text);
  execute 'reset role';
  select count(*) into n from public.compras_entregas_notas where desligada_em is null and pedido_id = any (p[1:8]);
  r := r || public.zz_ok(n = 3, 'só 3 ligações gravadas');
  select count(*) into n from public.compras_entregas_notas where pedido_id = p[6];
  r := r || public.zz_ok(n = 0, 'o pedido cujo número é de OUTRO fornecedor não foi ligado');
  select count(*) into n from public.compras_entregas_notas where pedido_id = p[8];
  r := r || public.zz_ok(n = 0, 'a nota cancelada não foi ligada');
  execute 'set local role authenticated';
  j := public.compras_notas_ligar_sozinhas(p[1:8], null);
  r := r || public.zz_ok((j->>'ligadas')::int = 0, 'rodar de novo não liga nada a mais (idempotente)');

  -- 4) o veredito, sem "Ver valores"
  x := public.zz_linha(p[1], c[1]);
  r := r || public.zz_ok(x->>'situacao' = 'dentro' and (x->>'diferenca_pct')::numeric = 0 and x->>'qtd_situacao' = 'igual', 'pedido 1: R$ 3.000,00 × R$ 3.000,00 e 15 × 15 = dentro (' || (x->>'situacao') || ', qtd ' || (x->>'qtd_situacao') || ')');
  r := r || public.zz_ok(x->'valor_pedido' = 'null'::jsonb and x->'valor_nota' = 'null'::jsonb and (x->'notas'->0->'valor_nf') = 'null'::jsonb, 'sem "Ver valores" nenhum valor em reais vem, mas o veredito vem');
  r := r || public.zz_ok((x->'notas'->0->>'origem') = 'automatica' and (x->'notas'->0->>'numero')::int = 7320, 'a ligação diz que foi automática e qual é a nota');
  x := public.zz_linha(p[2], c[2]);
  r := r || public.zz_ok(x->>'situacao' = 'dentro' and abs((x->>'diferenca_pct')::numeric) < 0.01, 'pedido 2: R$ 919,84 × R$ 919,80 = dentro, diferença ' || (x->>'diferenca_pct') || '%');
  x := public.zz_linha(p[4], c[4]);
  r := r || public.zz_ok(x->>'situacao' = 'dentro' and (x->>'diferenca_pct')::numeric = 0 and x->>'qtd_situacao' = 'igual', 'pedido 4: o frete pago à parte (50) sai do pedido e o frete da nota (30) sai da nota: 1000 × 1000 = dentro');
  x := public.zz_linha(p[5], c[5]);
  r := r || public.zz_ok(x->>'situacao' = 'sem_nota' and x->>'nf_digitada' = '88005 serie 1', 'pedido 5 (número em duas séries): continua sem nota e diz o que foi digitado');
  x := public.zz_linha(p[7], c[7]);
  r := r || public.zz_ok(x->>'situacao' = 'sem_nota' and x->'nf_numero' = 'null'::jsonb, 'pedido 7 (zeros): sem nota e sem número');
  r := r || public.zz_ok(x->>'empresa' = 'ACN' and x->>'numero_pedido' = 'PC-99907' and x->>'tem_cadastro' = 'true', 'a linha traz o pedido, a empresa e se o fornecedor tem cadastro');

  -- 5) ligar à mão: pedido 3 (Discfone: 9,41% a menos), com a nota escolhida da lista
  j := public.compras_notas_candidatas(p[3], c[3]);
  x := (select e from jsonb_array_elements(j->'candidatas') e where (e->>'numero')::int = 15311);
  r := r || public.zz_ok(x is not null and (x->>'prova_do_fornecedor')::boolean and not (x->>'pelo_numero')::boolean and (x->>'diferenca_pct')::numeric = -9.41 and x->>'situacao_se_ligar' = 'fora', 'a nota 15311 é candidata do pedido 3: fornecedor certo, −9,41%, "fora"');
  r := r || public.zz_ok(x->'valor_nf' = 'null'::jsonb, 'a candidata não mostra o valor em reais a quem não vê valores');
  r := r || public.zz_ok(abs((j->'candidatas'->0->>'diferenca_pct')::numeric) <= abs((j->'candidatas'->1->>'diferenca_pct')::numeric), 'as candidatas vêm da mais perto do valor do pedido para a mais longe');
  x := (select e from jsonb_array_elements(j->'candidatas') e where (e->>'numero')::int = 7320);
  r := r || public.zz_ok(x->'ja_ligada_em' = jsonb_build_array('PC-99901'), 'a nota 7320 aparece dizendo que já está ligada ao PC-99901');
  r := r || public.zz_ok(not exists (select 1 from jsonb_array_elements(j->'candidatas') e where e->>'chave' = k[7]), 'a nota de OUTRO fornecedor, de outro número, não aparece');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[3], 'cotacao_id', c[3], 'chave', k[3]));
  r := r || public.zz_ok(s = 'ok:fora:[]', 'ligar a nota 15311 ao pedido 3 devolve "fora" e nenhum aviso (' || s || ')');
  x := public.zz_linha(p[3], c[3]);
  r := r || public.zz_ok(x->>'situacao' = 'fora' and (x->>'diferenca_pct')::numeric = -9.41 and x->>'qtd_situacao' = 'nao_conferida', 'pedido 3: fora da tolerância (−9,41%) e a quantidade não se confere com dois itens');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[3], 'cotacao_id', c[3], 'chave', k[3]));
  r := r || public.zz_ok(s = 'CN021', 'ligar de novo a mesma nota é recusado (' || s || ')');
  -- pedido 6: o número digitado é o de uma nota de outro fornecedor: aparece, marcada só pelo número
  j := public.compras_notas_candidatas(p[6], c[6]);
  r := r || public.zz_ok((j->'candidatas'->0->>'numero')::int = 99001 and (j->'candidatas'->0->>'pelo_numero')::boolean and not (j->'candidatas'->0->>'prova_do_fornecedor')::boolean, 'o número digitado acha a nota de outro fornecedor e a marca como "só pelo número"');

  -- 6) a tolerância é a de agora: 102,00 dentro e 102,01 fora de 2%
  s := public.zz_lig(jsonb_build_object('pedido_id', p[9], 'cotacao_id', c[9], 'chave', k[10]));
  r := r || public.zz_ok(s = 'ok:dentro:[]', 'R$ 102,00 sobre R$ 100,00 (2,00%) está dentro (' || s || ')');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[10], 'cotacao_id', c[10], 'chave', k[11]));
  r := r || public.zz_ok(s = 'ok:fora:[]', 'R$ 102,01 sobre R$ 100,00 (2,01%) está fora (' || s || ')');

  -- 7) recusas da ligação
  s := public.zz_lig(jsonb_build_object('pedido_id', p[12], 'cotacao_id', c[12], 'chave', k[10]));
  r := r || public.zz_ok(s = 'CN012', 'pedido que ainda não foi comprado não recebe nota (' || s || ')');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[9], 'cotacao_id', c[1], 'chave', k[10]));
  r := r || public.zz_ok(s = 'CN011', 'fornecedor que não é deste pedido é recusado (' || s || ')');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[9], 'cotacao_id', c[9], 'chave', k[8]));
  r := r || public.zz_ok(s = 'CN020', 'nota cancelada não liga (' || s || ')');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[9], 'cotacao_id', c[9], 'chave', k[9]));
  r := r || public.zz_ok(s = 'CN020', 'remessa de cliente não liga (' || s || ')');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[9], 'cotacao_id', c[9], 'chave', repeat('1', 44)));
  r := r || public.zz_ok(s = 'CN020', 'chave que não está guardada não liga (' || s || ')');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[9], 'cotacao_id', c[9]));
  r := r || public.zz_ok(s = 'CN010', 'sem a chave da nota: faltam dados (' || s || ')');
  j := public.compras_notas_candidatas(p[9], c[9]);
  r := r || public.zz_ok(not exists (select 1 from jsonb_array_elements(j->'candidatas') e where e->>'chave' in (k[8], k[9])), 'nota cancelada e remessa de cliente não aparecem entre as candidatas');
  r := r || public.zz_ok(not exists (select 1 from jsonb_array_elements(j->'candidatas') e where e->>'chave' = k[10]), 'a nota que já está ligada a ESTE fornecedor do pedido não volta como candidata');

  -- 8) avisos: nota de outro fornecedor, de outra empresa e usada em dois pedidos
  s := public.zz_lig(jsonb_build_object('pedido_id', p[15], 'cotacao_id', c[15], 'chave', k[7]));
  r := r || public.zz_ok(s like 'ok:%fornecedor_nao_confere%', 'nota de outro fornecedor liga, mas avisa (' || s || ')');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[13], 'cotacao_id', c[13], 'chave', k[13]));
  r := r || public.zz_ok(s like 'ok:%empresa_diferente%', 'pedido da DETECH × nota da ACN liga, mas avisa (' || s || ')');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[14], 'cotacao_id', c[14], 'chave', k[1]));
  r := r || public.zz_ok(s like 'ok:nao_conferivel:%nota_em_outro_pedido%', 'a nota 7320 já era do pedido 1: liga ao 14, avisa e o veredito vira "não conferível" (' || s || ')');
  x := public.zz_linha(p[1], c[1]);
  r := r || public.zz_ok(x->>'situacao' = 'nao_conferivel' and (x->'notas'->0->>'compartilhada')::boolean, 'e o pedido 1 também passa a "não conferível": o valor da nota não é só dele');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[16], 'cotacao_id', c[16], 'chave', k[14]));
  r := r || public.zz_ok(s = 'ok:atencao:[]', 'valor igual e quantidade diferente (1 × 99): "atenção" (' || s || ')');

  -- 9) desligar: motivo, histórico, e o sistema não religa o que uma pessoa desligou
  s := public.zz_lig(jsonb_build_object('acao', 'desligar', 'pedido_id', p[14], 'cotacao_id', c[14], 'chave', k[1], 'motivo', 'não'));
  r := r || public.zz_ok(s = 'CN031', 'desligar sem motivo de 5 letras é recusado (' || s || ')');
  s := public.zz_lig(jsonb_build_object('acao', 'desligar', 'pedido_id', p[14], 'cotacao_id', c[14], 'chave', k[1], 'motivo', 'nota era do outro pedido'));
  r := r || public.zz_ok(s like 'ok:%', 'desligar com motivo vale (' || s || ')');
  s := public.zz_lig(jsonb_build_object('acao', 'desligar', 'pedido_id', p[14], 'cotacao_id', c[14], 'chave', k[1], 'motivo', 'nota era do outro pedido'));
  r := r || public.zz_ok(s = 'CN030', 'desligar o que já está desligado é recusado (' || s || ')');
  x := public.zz_linha(p[1], c[1]);
  r := r || public.zz_ok(x->>'situacao' = 'dentro', 'o pedido 1 volta a "dentro" quando a nota deixa de ser dividida');
  execute 'reset role';
  select count(*) into n from public.compras_entregas_notas where pedido_id = p[14] and chave = k[1] and desligada_em is not null and desligada_motivo = 'nota era do outro pedido' and desligada_por_id is not null;
  r := r || public.zz_ok(n = 1, 'a ligação desligada continua guardada, com quem, quando e o motivo (nada se apaga)');
  s := public.zz_t(format('insert into public.compras_entregas_notas (pedido_id, cotacao_id, chave, origem) values (%L, %L, %L, ''manual'')', p[1], c[1], k[1]));
  r := r || public.zz_ok(s = '23505', 'a mesma nota não fica ligada duas vezes ao mesmo fornecedor do pedido (índice único: ' || s || ')');
  execute 'set local role authenticated';
  s := public.zz_lig(jsonb_build_object('acao', 'desligar', 'pedido_id', p[2], 'cotacao_id', c[2], 'chave', k[2], 'motivo', 'a nota é de outro pedido'));
  j := public.compras_notas_ligar_sozinhas(p[1:8], null);
  r := r || public.zz_ok((j->>'ligadas')::int = 0, 'o sistema não religa sozinho o que uma pessoa desligou');
  x := public.zz_linha(p[2], c[2]);
  r := r || public.zz_ok(x->>'situacao' = 'sem_nota', 'o pedido 2 fica sem nota depois do desligamento');
  s := public.zz_lig(jsonb_build_object('pedido_id', p[2], 'cotacao_id', c[2], 'chave', k[2]));
  r := r || public.zz_ok(s like 'ok:dentro:%', 'mas uma pessoa pode ligar de novo à mão (' || s || ')');
  -- nota cancelada depois de ligada
  s := public.zz_lig(jsonb_build_object('pedido_id', p[5], 'cotacao_id', c[5], 'chave', k[5]));
  execute 'reset role';
  insert into public.fiscal_entradas_eventos (chave, tp_evento, cstat) values (k[5], '110111', '135');
  execute 'set local role authenticated';
  x := public.zz_linha(p[5], c[5]);
  r := r || public.zz_ok(x->>'situacao' = 'nota_cancelada' and (x->'notas'->0->>'cancelada')::boolean, 'nota ligada e cancelada depois: o pedido diz "nota cancelada"');

  -- 10) o pedido de dois fornecedores: cada um com a sua entrega e a sua nota
  j := public.compras_conferencia(array[p[11]]);
  r := r || public.zz_ok(jsonb_array_length(j->'linhas') = 2, 'o pedido de dois fornecedores dá duas linhas (uma por fornecedor)');
  j := public.compras_notas_ligar_sozinhas(array[p[11]], null);
  r := r || public.zz_ok((j->>'ligadas')::int = 1, 'o fornecedor A tem NF 88011 na entrega dele e a nota é dele: ligou; o B (sem número) não');
  x := public.zz_linha(p[11], c[11]);
  r := r || public.zz_ok(x->>'situacao' = 'dentro' and x->>'qtd_situacao' = 'igual' and (x->>'qtd_esperada')::numeric = 15, 'fornecedor A: R$ 3.000,00 × R$ 3.000,00 e 15 × 15 (só os itens dele contam)');
  x := public.zz_linha(p[11], c[17]);
  r := r || public.zz_ok(x->>'situacao' = 'sem_nota' and (x->>'qtd_esperada')::numeric = 2, 'fornecedor B: sem nota (e a quantidade esperada é só a dele, 2)');

  -- 11) a janela: sem p_pedido_ids vale todo "Comprado" e o "Recebido" dos últimos 90 dias
  j := public.compras_conferencia();
  r := r || public.zz_ok(exists (select 1 from jsonb_array_elements(j->'linhas') e where e->>'numero_pedido' = 'PC-99901') and exists (select 1 from jsonb_array_elements(j->'linhas') e where e->>'numero_pedido' = 'PC-99909'), 'sem filtro a leitura traz o recebido recente e o comprado');
  r := r || public.zz_ok(not exists (select 1 from jsonb_array_elements(j->'linhas') e where e->>'numero_pedido' = 'PC-99912'), 'pedido que ainda não foi comprado não entra');
  r := r || public.zz_ok((j->>'tolerancia_pct')::numeric = 2 and not (j->>'ver_valores')::boolean, 'a resposta diz a tolerância (2) e que esta pessoa não vê valores');

  -- 12) "Ver valores": o veredito é o mesmo, e os valores aparecem
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';
  x := public.zz_linha(p[3], c[3]);
  r := r || public.zz_ok((x->>'valor_pedido')::numeric = 2764.07 and (x->>'valor_nota')::numeric = 2503.97 and (x->'notas'->0->>'valor_nf')::numeric = 2503.97, 'com "Ver valores": R$ 2.764,07 do pedido e R$ 2.503,97 da nota');
  x := public.zz_linha(p[4], c[4]);
  r := r || public.zz_ok((x->>'valor_pedido')::numeric = 1000 and (x->>'valor_nota')::numeric = 1000, 'e o frete fica fora dos dois lados (1000 × 1000)');
  j := public.compras_notas_candidatas(p[3], c[3]);
  r := r || public.zz_ok((select (e->>'valor_nf')::numeric from jsonb_array_elements(j->'candidatas') e where (e->>'numero')::int = 7320) = 3000, 'a candidata mostra o valor da nota a quem vê valores');
  execute 'reset role';

  -- 13) a tolerância: ler, quem muda, motivo, limites e histórico (cada mudança vale na hora)
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  j := public.compras_tolerancia_ler();
  r := r || public.zz_ok((j->'atual'->>'pct')::numeric = 2 and not (j->>'pode_alterar')::boolean and jsonb_array_length(j->'historico') = 1, 'a tolerância de partida é 2% e a Logística não a altera');
  r := r || public.zz_ok(j->'atual'->>'por' = 'MATHEUS SPINELLI', 'o valor de partida está no nome de quem decidiu (' || (j->'atual'->>'por') || ')');
  s := public.zz_t('select public.compras_tolerancia_gravar(3, ''quero mudar o valor'')');
  r := r || public.zz_ok(s = '42501', 'a Logística não muda a tolerância (' || s || ')');
  execute 'reset role';
  update public.auth_usuarios set perfil = 'Gerente administrativo', abas_permitidas = '["financeiro"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  j := public.compras_tolerancia_ler();
  r := r || public.zz_ok((j->>'pode_alterar')::boolean, 'o gerente com a aba Financeiro pode alterar');
  s := public.zz_t('select public.compras_tolerancia_gravar(3, ''não'')');
  r := r || public.zz_ok(s = 'CT003', 'sem motivo de 5 letras é recusado (' || s || ')');
  s := public.zz_t('select public.compras_tolerancia_gravar(60, ''motivo válido aqui'')');
  r := r || public.zz_ok(s = 'CT001', 'acima de 50% é recusado (' || s || ')');
  s := public.zz_t('select public.compras_tolerancia_gravar(-1, ''motivo válido aqui'')');
  r := r || public.zz_ok(s = 'CT001', 'negativa é recusada (' || s || ')');
  s := public.zz_t('select public.compras_tolerancia_gravar(2, ''motivo válido aqui'')');
  r := r || public.zz_ok(s = 'CT002', 'o mesmo valor de agora é recusado (' || s || ')');
  s := public.zz_t('select public.compras_tolerancia_gravar(3, ''o Financeiro aceita 3 por cento'')');
  r := r || public.zz_ok(s = 'ok', 'com motivo, vale (' || s || ')');
  j := public.compras_tolerancia_ler();
  r := r || public.zz_ok((j->'atual'->>'pct')::numeric = 3 and jsonb_array_length(j->'historico') = 2 and j->'historico'->1->>'pct' = '2.00', 'o histórico guarda a de antes e a de agora');
  r := r || public.zz_ok(j->'atual'->>'motivo' = 'o Financeiro aceita 3 por cento' and (j->'atual'->>'por') is not null, 'e o motivo e quem mudou');
  x := public.zz_linha(p[10], c[10]);
  r := r || public.zz_ok(x->>'situacao' = 'dentro' and (x->>'tolerancia_pct')::numeric = 3, 'com 3% a nota de R$ 102,01 (2,01%) passa a ficar dentro');
  x := public.zz_linha(p[3], c[3]);
  r := r || public.zz_ok(x->>'situacao' = 'fora', 'e a de −9,41% continua fora');
  execute 'reset role';
  update public.auth_usuarios set perfil = 'Admin' where id = zz;
  execute 'set local role authenticated';
  s := public.zz_t('select public.compras_tolerancia_gravar(2, ''volta ao valor de partida'')');
  r := r || public.zz_ok(s = 'ok', 'o Admin também altera (' || s || ')');
  x := public.zz_linha(p[10], c[10]);
  r := r || public.zz_ok(x->>'situacao' = 'fora', 'e de volta a 2% a de R$ 102,01 fica fora de novo');
  execute 'reset role';

  -- 14) direitos: a chave pública e a escrita direta
  execute 'set local role anon';
  s := public.zz_t('select public.compras_conferencia()');
  r := r || public.zz_ok(s = '42501', 'a chave pública não executa a conferência (' || s || ')');
  execute 'reset role';
  execute 'set local role authenticated';
  s := public.zz_t('select * from public.compras_entregas_base(null, null)');
  r := r || public.zz_ok(s = '42501', 'a função de base é interna: nem quem entrou a executa (' || s || ')');
  s := public.zz_t('select public.compras_nota_valida(''x'')');
  r := r || public.zz_ok(s = '42501', 'a conferência de validade da nota também é interna (' || s || ')');
  s := public.zz_t('insert into public.compras_entregas_notas (pedido_id, chave, origem) values (gen_random_uuid(), ''x'', ''manual'')');
  r := r || public.zz_ok(s = '42501', 'ninguém grava ligação direto na tabela (' || s || ')');
  s := public.zz_t('update public.compras_conferencia_tolerancias set tolerancia_pct = 50');
  r := r || public.zz_ok(s = '42501', 'ninguém muda a tolerância direto na tabela (' || s || ')');
  s := public.zz_t('select count(*) from public.compras_entregas_notas');
  r := r || public.zz_ok(s = 'ok', 'quem entrou lê as ligações');
  execute 'reset role';

  raise exception E'TESTE E7 (tudo desfeito)\n%', r;
end $teste$;
