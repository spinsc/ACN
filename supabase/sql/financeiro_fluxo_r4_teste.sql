-- Teste de financeiro_fluxo_r4.sql (fluxo de caixa previsto, 24/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE FL"). Dados INVENTADOS
-- (OPs ZZFLX, notas 99…, instrumento ZZ); as contas bancárias são as cadastradas (só lidas). As gravações rodam como a conta de teste ZZTESTE. Qualquer linha "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; s text; j jsonb; antes int;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  acn text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  det text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'DETECH');
  cta_acn uuid := (select id from public.contas_bancarias where empresa = 'ACN' and ativo order by apelido limit 1);
  op1 uuid; op2a uuid; op2b uuid; op3 uuid; op4 uuid; op5 uuid; op6 uuid; op7 uuid;
  lic uuid; inst uuid; item uuid; emp uuid; emp2 uuid; inst2 uuid; lic2 uuid;
  k constant text := repeat('9', 40) || '0077';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when coalesce(ok, false) then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_g(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_fluxo_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_l() returns text language plpgsql as $b$ begin perform public.financeiro_fluxo_ler(); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_op(j jsonb, id uuid) returns jsonb language sql as $b$ select coalesce((select o from jsonb_array_elements(j->'ops') o where (o->>'id')::uuid = id), 'null'::jsonb) $b$ $f$;

  select count(*) into antes from public.financeiro_fluxo_saldos;

  -- ── OPs inventadas ──
  insert into public.oples (opl, status_geral, data_prevista_entrega, faturamento_empresa, cliente_nome, cliente_documento)
    values ('ZZFLX1.2612', 'Em Produção', hoje + 10, 'ACN', 'ZZ CLIENTE', '99999999000191') returning id into op1;
  insert into public.oples (opl, status_geral, data_prevista_entrega, faturamento_empresa, cliente_nome) values ('ZZFLX2.2612/01', 'Em Produção', hoje + 20, 'ACN', 'ZZ LOTE') returning id into op2a;
  insert into public.oples (opl, status_geral, data_prevista_entrega, faturamento_empresa, cliente_nome, data_emissao_nf, numero_nf)
    values ('ZZFLX2.2612/02', 'Faturado', hoje - 30, 'ACN', 'ZZ LOTE', '2026-11-10 12:00-03', '88001') returning id into op2b;   -- irmã antiga: entra só para o divisor do lote
  insert into public.oples (opl, status_geral, data_emissao_nf, numero_nf, faturamento_empresa, cliente_nome) values ('ZZFLX3.2612', 'Faturado', '2026-12-10 12:00-03', '99000077', 'ACN', 'ZZ COM XML') returning id into op3;
  insert into public.oples (opl, status_geral, data_emissao_nf, numero_nf, faturamento_empresa, cliente_nome) values ('ZZFLX4.2612', 'Faturado', '2026-12-10 12:00-03', '99000078 / 99000079', 'ACN', 'ZZ SEM XML') returning id into op4;
  insert into public.oples (opl, status_geral, faturamento_empresa, cliente_nome) values ('ZZFLX5.2612', 'Cancelado', 'ACN', 'ZZ CANCELADA') returning id into op5;
  insert into public.oples (opl, status_geral, data_emissao_nf, numero_nf, faturamento_empresa, cliente_nome) values ('ZZFLX7.2612', 'Faturado', '2026-12-10 12:00-03', '99000081', 'ACN', 'ZZ NOTA DE ATA') returning id into op7;
  insert into public.oples (opl, status_geral, faturamento_empresa, cliente_nome, cliente_documento) values ('ZZFLX6.2612', 'Aguardando Almox', 'DETECH', 'ZZ ENTRE', det) returning id into op6;
  insert into public.oples_valores (op_id, valor_total, frete_cobrado) values (op1, 1000, 30), (op2a, 500, null), (op2b, 500, null), (op3, 200, null), (op4, 300, null), (op6, 70, null)
    on conflict (op_id) do update set valor_total = excluded.valor_total, frete_cobrado = excluded.frete_cobrado;

  -- a nota 99000077 da ACN está guardada (a OP 3 está coberta)
  insert into public.fiscal_notas (chave, emitente_cnpj, emitente_nome, modelo, serie, numero, emissao_dia, autorizada) values (k, acn, 'ZZ EMITENTE', '55', 9, 99000077, '2026-12-10', true);

  -- ── Licitação: ata da ACN com um empenho; outra ata cuja licitação tem OP ──
  insert into public.licitacoes (numero, nome_projeto, orgao) values ('ZZ-FLX-1', 'ZZ PROJETO 1', 'ZZ ORGAO') returning id into lic;
  insert into public.licitacoes (numero, nome_projeto, orgao) values ('ZZ-FLX-2', 'ZZ PROJETO 2', 'ZZ ORGAO 2') returning id into lic2;
  insert into public.licitacao_instrumentos (licitacao_id, tipo, numero, orgao_gerenciador, empresa, vigencia_fim) values (lic, 'ata_srp', 'ZZ-ATA-1', 'ZZ ORGAO', 'ACN', hoje + 300) returning id into inst;
  insert into public.licitacao_instrumentos (licitacao_id, tipo, numero, orgao_gerenciador, empresa, vigencia_fim) values (lic2, 'ata_srp', 'ZZ-ATA-2', 'ZZ ORGAO 2', 'ACN', hoje + 300) returning id into inst2;
  insert into public.licitacao_instrumento_itens (instrumento_id, descricao, unidade, quantidade_registrada, ordem) values (inst, 'ZZ ITEM', 'un', 100, 1) returning id into item;
  insert into public.licitacao_empenhos (instrumento_id, numero_ne, data_limite, situacao) values (inst, 'ZZNE1', hoje + 15, 'ativo') returning id into emp;
  insert into public.licitacao_empenho_itens (empenho_id, item_id, quantidade) values (emp, item, 4);
  insert into public.licitacao_empenho_itens_valores (empenho_item_id, valor_unitario) select id, 250 from public.licitacao_empenho_itens where empenho_id = emp;
  insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, data_emissao, pagamento_previsto_em, situacao) values (inst, emp, 'ACN', '99000081', hoje - 2, hoje + 25, 'ativa');
  insert into public.licitacao_notas_valores (nota_id, valor_total) select id, 400 from public.licitacao_notas where numero = '99000081' and instrumento_id = inst;
  insert into public.licitacao_empenhos (instrumento_id, numero_ne, data_limite, situacao) values (inst2, 'ZZNE2', hoje + 15, 'ativo') returning id into emp2;
  update public.oples set licitacao_id = lic2 where id = op1;

  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  -- ═══ 1) gravar o saldo e o prazo ═══
  s := public.zz_g(jsonb_build_object('acao', 'saldo', 'conta_id', cta_acn, 'dia', hoje - 1, 'saldo', '1000.50'));
  r := r || public.zz_ok(s = 'ok', 'saldo informado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'saldo', 'conta_id', cta_acn, 'dia', hoje - 1, 'saldo', '-25', 'observacao', 'ZZ corrigido'));
  r := r || public.zz_ok(s = 'ok', 'saldo negativo e correção do mesmo dia (' || s || ')');
  -- no teste as duas gravações são da mesma transação (mesmo horário); no uso cada uma é a sua: afasta a primeira para "a última vale" ser conferível
  execute 'reset role';
  update public.financeiro_fluxo_saldos set criado_em = criado_em - interval '1 minute' where saldo = 1000.50;
  execute 'set local role authenticated';
  s := public.zz_g(jsonb_build_object('acao', 'saldo', 'conta_id', cta_acn, 'dia', hoje + 1, 'saldo', '1'));
  r := r || public.zz_ok(s = 'FL011', 'saldo de amanhã é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'saldo', 'conta_id', gen_random_uuid(), 'dia', hoje, 'saldo', '1'));
  r := r || public.zz_ok(s = 'FL010', 'conta que não existe é recusada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'saldo', 'conta_id', cta_acn, 'dia', hoje, 'saldo', ''));
  r := r || public.zz_ok(s = 'FL012', 'saldo vazio é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'dias', '45'));
  r := r || public.zz_ok(s = 'ok', 'prazo padrão gravado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'dias', '400'));
  r := r || public.zz_ok(s = 'FL013', 'prazo acima de 365 é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'apagar'));
  r := r || public.zz_ok(s = 'FL002', 'ação desconhecida é recusada (' || s || ')');
  begin
    insert into public.financeiro_fluxo_saldos (conta_id, empresa, dia, saldo) values (cta_acn, 'ACN', hoje, 1);
    r := r || public.zz_ok(false, 'gravar direto na tabela é recusado');
  exception when others then r := r || public.zz_ok(true, 'gravar direto na tabela é recusado (' || sqlstate || ')'); end;

  -- ═══ 2) a leitura ═══
  j := public.financeiro_fluxo_ler();
  r := r || public.zz_ok(j->>'hoje' = hoje::text and (j->'config'->>'prazo_padrao_dias') = '45', 'hoje e o prazo padrão');
  r := r || public.zz_ok((select count(*) from jsonb_array_elements(j->'saldos') x where (x->>'conta_id')::uuid = cta_acn) = 1
    and (select (x->>'saldo')::numeric from jsonb_array_elements(j->'saldos') x where (x->>'conta_id')::uuid = cta_acn) = -25, 'vale o último saldo informado do dia');
  r := r || public.zz_ok(public.zz_op(j, op1)->>'empresa' = 'ACN' and (public.zz_op(j, op1)->>'valor_total')::numeric = 1000 and (public.zz_op(j, op1)->>'frete_cobrado')::numeric = 30
    and public.zz_op(j, op1)->>'cliente_doc' = '99999999000191' and (public.zz_op(j, op1)->>'entre_empresas')::boolean = false, 'OP sem nota com valor, frete e cliente');
  r := r || public.zz_ok(public.zz_op(j, op2a) <> 'null'::jsonb and public.zz_op(j, op2b) <> 'null'::jsonb, 'as irmãs do lote vêm junto (para dividir o valor)');
  r := r || public.zz_ok((public.zz_op(j, op3)->'notas'->0->>'coberta')::boolean = true, 'nota com XML guardado conta como coberta');
  r := r || public.zz_ok(jsonb_array_length(public.zz_op(j, op4)->'notas') = 2 and (select bool_and((n->>'coberta')::boolean = false) from jsonb_array_elements(public.zz_op(j, op4)->'notas') n),
    'as duas notas sem XML aparecem como não cobertas');
  r := r || public.zz_ok(public.zz_op(j, op5) = 'null'::jsonb, 'cancelada fica de fora');
  r := r || public.zz_ok((public.zz_op(j, op7)->'notas'->0->>'coberta')::boolean = true, 'a nota lançada em Contratos e Atas não é prevista de novo pela OP');
  r := r || public.zz_ok((public.zz_op(j, op6)->>'entre_empresas')::boolean = true and public.zz_op(j, op6)->>'empresa' = 'DETECH', 'venda para a outra empresa é entre empresas');
  r := r || public.zz_ok((select (x->>'valor')::numeric from jsonb_array_elements(j->'notas_licitacao') x where x->>'numero' = '99000081') = 400, 'nota de licitação a receber');
  r := r || public.zz_ok((select (x->>'falta')::numeric from jsonb_array_elements(j->'empenhos') x where x->>'numero_ne' = 'ZZNE1') = 600, 'empenho: 4 × 250 menos a nota de 400');
  r := r || public.zz_ok((select (x->>'licitacao_com_op')::boolean from jsonb_array_elements(j->'empenhos') x where x->>'numero_ne' = 'ZZNE2') = true
    and (select (x->>'licitacao_com_op')::boolean from jsonb_array_elements(j->'empenhos') x where x->>'numero_ne' = 'ZZNE1') = false, 'empenho de licitação com OP é marcado');

  -- ═══ 3) sem a permissão ═══
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  s := public.zz_l();
  r := r || public.zz_ok(s = 'FL001', 'sem "Ver valores" não lê (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'dias', '10'));
  r := r || public.zz_ok(s = 'FL001', 'sem "Ver valores" não grava (' || s || ')');
  r := r || public.zz_ok((select count(*) from public.financeiro_fluxo_saldos) = 0, 'sem a permissão a tabela vem vazia');
  execute 'reset role';
  r := r || public.zz_ok(not has_function_privilege('anon', 'public.financeiro_fluxo_ler()', 'execute') and not has_function_privilege('anon', 'public.financeiro_fluxo_gravar(jsonb)', 'execute'), 'a chave pública não executa');
  r := r || public.zz_ok(antes = 0, 'antes do teste não havia saldo nenhum (' || antes || ')');

  raise exception E'TESTE FL\n%', r;
end
$teste$;
