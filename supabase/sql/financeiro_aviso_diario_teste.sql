-- Teste de financeiro_aviso_diario.sql (24/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE AV"). Só dentro do ensaio, os títulos abertos de verdade são
-- empurrados para 2030 e um saldo, contas e um responsável INVENTADOS são postos; nada disso fica. Qualquer linha "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; s record; d record; n int; t text; h date := (now() at time zone 'America/Sao_Paulo')::date; dest uuid[]; adm uuid; cta uuid;
begin
  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when coalesce(ok, false) then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_tp(k text, emp text, venc date, v numeric) returns void language sql as $b$
    insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, credor_nome, vencimento, valor) values (emp, 'nota_parcela', k, 1, 'ZZ AV', venc, v) $b$ $f$;
  r := r || 'O aviso com os dados de verdade de hoje: ' || coalesce((select texto from public.financeiro_resumo_do_dia(h)), '(nada a avisar)') || E'\n';
  r := r || public.zz_ok(not exists (select 1 from public.financeiro_resumo_do_dia(h) x where x.texto like '%R$%'), 'o aviso nunca leva valor');
  r := r || public.zz_ok(not has_function_privilege('authenticated', 'public.financeiro_resumo_do_dia(date)', 'execute') and not has_function_privilege('anon', 'public.financeiro_saldo_lancado(text,date)', 'execute'), 'as contas internas ninguem executa de fora');
  r := r || public.zz_ok((select count(*) from public.financeiro_resumo_do_dia(date '2020-01-01')) = 0, 'dia sem nada a avisar: nenhum aviso');
  select count(*), string_agg(distinct u.perfil, ', ') into n, t from public.financeiro_resumo_destinatarios() x join public.auth_usuarios u on u.id = x;
  r := r || public.zz_ok(n > 0 and t = 'Gerente administrativo', 'sem responsável escolhido vai ao Gerente administrativo com a aba (' || n || ' · ' || coalesce(t, '') || ')');

  update public.financeiro_titulos set vencimento = '2030-01-01', programado_para = null, programado_conta_id = null, programado_em = null, aprovado_em = null, aprovado_por_id = null, aprovado_limite = null where situacao = 'aberto';
  update public.financeiro_receber set vencimento = '2030-01-01' where situacao = 'aberto';
  r := r || public.zz_ok((select count(*) from public.financeiro_resumo_do_dia(h)) = 0, 'sem conta perto: nenhum aviso');
  select id into cta from public.contas_bancarias where empresa = 'ACN' and ativo order by apelido limit 1;
  r := r || public.zz_ok((select count(*) from public.contas_bancarias where empresa = 'ACN' and ativo) = 1, 'há uma conta ativa da ACN para o ensaio');
  insert into public.financeiro_fluxo_saldos (conta_id, empresa, dia, saldo) values (cta, 'ACN', h - 1, 1000);
  perform public.zz_tp('zz-av-c', 'ACN', h - 3, 100);
  perform public.zz_tp('zz-av-a', 'ACN', h + 2, 600);
  perform public.zz_tp('zz-av-b', 'ACN', h + 5, 500);
  perform public.zz_tp('zz-av-d', 'ACN', h, 1);
  insert into public.financeiro_receber (empresa, origem, cliente_nome, vencimento, valor) values ('ACN', 'manual', 'ZZ AV', h, 50);
  select * into s from public.financeiro_saldo_lancado('ACN', h);
  r := r || public.zz_ok(not s.sem_saldo and s.tem_saida and s.dia_negativo = h + 5, 'o saldo (1000, menos o vencido e o de hoje, mais o que entra) fica negativo no dia certo: ' || coalesce(s.dia_negativo::text, 'nunca'));
  select * into d from public.financeiro_resumo_do_dia(h);
  r := r || public.zz_ok(d.ref = 'alerta' and d.texto like '%A pagar: 1 vence hoje, 1 nos próximos 3 dias, 1 vencida.%' and d.texto like '%A receber: 1 vence hoje.%' and d.texto like '%O saldo lançado da ACN fica negativo em ' || to_char(h + 5, 'DD/MM') || '.%', 'o texto: ' || d.texto);
  perform public.zz_tp('zz-av-e', 'DETECH', h + 1, 10);
  select texto into t from public.financeiro_resumo_do_dia(h);
  r := r || public.zz_ok(t like '%Saldo não conferido (DETECH)%', 'sem saldo informado diz que não conferiu (não diz que está tudo bem)');
  update public.financeiro_fluxo_saldos set saldo = 100000 where conta_id = cta and dia = h - 1;
  select texto into t from public.financeiro_resumo_do_dia(h);
  r := r || public.zz_ok(t not like '%fica negativo%', 'com saldo folgado não fala em negativo');
  select id into adm from public.auth_usuarios where perfil = 'Admin' and ativo and lower(email) not like '%@teste.acn.invalid' limit 1;
  insert into public.notificacoes_responsaveis (perfil, usuario_id) values ('Financeiro', adm);
  select array_agg(x) into dest from public.financeiro_resumo_destinatarios() x;
  r := r || public.zz_ok(dest = array[adm], 'com responsável escolhido, só ele recebe');
  r := r || public.zz_ok((select count(*) = 1 and bool_and(usuario_id = adm and aba_destino = 'financeiro' and texto_pronto like 'Contas de %' and dia = h) from public.calendario_alvos(h) where fonte = 'financeiro_resumo'), 'entra no calendário como um aviso, para quem foi escolhido');
  perform public.calendario_avisar();
  r := r || public.zz_ok((select count(*) from public.mencoes where contexto = 'calendario' and contexto_id like 'financeiro_resumo:%' and mencionado_id = adm::text and not resolvida and aba_destino = 'financeiro') = 1, 'a rotina das 8h cria o aviso no painel Avisos');
  raise exception E'TESTE AV (tudo desfeito): % OK, % FALHA\n%', (length(r) - length(replace(r, 'OK    ', ''))) / 6, (length(r) - length(replace(r, '<< FALHA', ''))) / 8, r;
end
$teste$;
