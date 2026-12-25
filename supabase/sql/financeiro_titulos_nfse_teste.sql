-- Ensaio de financeiro_titulos_nfse.sql: rodar os DOIS juntos, numa chamada só (a migração e depois este arquivo). Tudo é desfeito pelo erro do fim; o relatório vem na
-- mensagem que começa com "TESTE NFSE (desfeito)". Dados inventados; a conta ZZTESTE ganha permissões só dentro da transação.
do $teste$
declare
  r text := ''; n int; m text; j jsonb; v numeric; num text; tid uuid; tid2 uuid; t public.financeiro_titulos%rowtype; ts timestamptz;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  a constant text := rpad('4211900', 50, '1'); b constant text := rpad('4211900', 50, '2'); c constant text := rpad('4211900', 50, '3'); d constant text := rpad('4211900', 50, '4');
  dia constant date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set ver_valores = true, abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado' where id = zz;

  insert into public.terceiros_prestadores (nome, nome_norm, cnpj_cpf) values ('ZZTESTE PRESTADOR B', 'zzteste prestador b', '22222222000122');
  insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, credor_nome, credor_doc, vencimento, valor, descricao, competencia, rateio)
  values ('ACN', 'avulso', 'avulso:zz-nfse-c', 0, 'ZZTESTE PRESTADOR C', '33333333000133', dia + 5, 500, 'ZZTESTE conta lançada', date_trunc('month', dia)::date, '[]'::jsonb) returning id into tid;

  insert into public.fiscal_servicos (chave, numero, emissao_dia, empresa, prestador_doc, prestador_nome) values
    (a, 91, dia, 'ACN', '11111111000111', 'ZZTESTE PRESTADOR A'), (b, 92, dia, 'ACN', '22222222000122', 'ZZTESTE PRESTADOR B'),
    (c, 93, dia, 'ACN', '33333333000133', 'ZZTESTE PRESTADOR C'), (d, 94, dia, 'ACN', '44444444000144', 'ZZTESTE PRESTADOR D');
  insert into public.fiscal_servicos_valores (chave, valor_servico, ret_iss, total_retencoes, valor_liquido) values
    (a, 1000, 100, 100, 900), (b, 700, 0, 0, 700), (c, 500, 0, 0, 500), (d, 250, 0, 0, null);
  set constraints all immediate;
  set constraints all deferred;

  select count(*) into n from public.financeiro_titulos x where x.chave = a and x.origem = 'nfse';
  select * into t from public.financeiro_titulos x where x.chave = a and x.origem = 'nfse';
  r := r || (case when n = 1 and t.valor = 900 and t.vencimento = dia and t.vencimento_a_confirmar and t.empresa = 'ACN' and t.credor_doc = '11111111000111'
                  then 'OK    a nota vira um título só, pelo líquido, com o vencimento a confirmar' else '<< FALHA A: ' || n || ' ' || coalesce(t.valor::text, '') end) || E'\n';
  r := r || (case when t.historico::text like '%ISS R$%' then 'OK    o imposto retido fica escrito no título' else '<< FALHA retido: ' || t.historico::text end) || E'\n';
  select * into t from public.financeiro_titulos x where x.chave = d and x.origem = 'nfse';
  r := r || (case when t.valor = 250 then 'OK    sem o líquido na nota, a conta é serviço menos retido' else '<< FALHA D: ' || coalesce(t.valor::text, 'sem título') end) || E'\n';
  select count(*) into n from public.financeiro_titulos x where x.chave in (b, c);
  r := r || (case when n = 0 then 'OK    prestador de terceiros e prestador com conta lançada não criam título' else '<< FALHA segurar: ' || n end) || E'\n';
  select motivo_segurada into m from public.financeiro_notas_servico where chave = b;
  r := r || (case when m like '%Serviços de terceiros%' then 'OK    a fila diz que é prestador de terceiros' else '<< FALHA motivo B: ' || coalesce(m, 'nada') end) || E'\n';
  select motivo_segurada into m from public.financeiro_notas_servico where chave = c;
  r := r || (case when m like 'Já há conta deste prestador%TP-%' then 'OK    a fila diz qual conta já existe' else '<< FALHA motivo C: ' || coalesce(m, 'nada') end) || E'\n';

  update public.fiscal_servicos_valores set valor_liquido = 950, total_retencoes = 50, ret_iss = 50 where chave = a;
  set constraints all immediate;
  set constraints all deferred;
  select count(*), max(x.valor) into n, v from public.financeiro_titulos x where x.chave = a and x.origem = 'nfse';
  r := r || (case when n = 1 and v = 950 then 'OK    o XML que corrige o líquido atualiza o título, sem duplicar' else '<< FALHA valor: ' || n || ' ' || v end) || E'\n';

  execute 'set local role authenticated';
  j := public.financeiro_notas_servico_ler();
  select count(*) into n from jsonb_array_elements(j -> 'notas') x where x ->> 'chave' in (b, c) and x ->> 'situacao' = 'segurada';
  r := r || (case when n = 2 then 'OK    o Financeiro lê a fila' else '<< FALHA fila: ' || n end) || E'\n';
  select count(*) into n from jsonb_array_elements(j -> 'notas') x, jsonb_array_elements(x -> 'contas') k where x ->> 'chave' = c and k ->> 'id' = tid::text;
  r := r || (case when n = 1 then 'OK    a conta do mesmo prestador aparece para ligar' else '<< FALHA candidata: ' || n end) || E'\n';

  begin perform public.financeiro_nota_servico_gravar(jsonb_build_object('acao', 'ligar', 'chave', b, 'situacao', 'segurada', 'titulo_id', tid)); r := r || E'<< FALHA ligou conta de outro fornecedor\n';
  exception when sqlstate 'NS014' then r := r || E'OK    não liga conta de outro fornecedor\n'; end;
  begin perform public.financeiro_nota_servico_gravar(jsonb_build_object('acao', 'ligar', 'chave', c, 'situacao', 'dispensada', 'titulo_id', tid)); r := r || E'<< FALHA aceitou tela velha\n';
  exception when sqlstate 'NS004' then r := r || E'OK    recusa quando a tela está velha\n'; end;
  j := public.financeiro_nota_servico_gravar(jsonb_build_object('acao', 'ligar', 'chave', c, 'situacao', 'segurada', 'titulo_id', tid));
  r := r || (case when j ->> 'situacao' = 'ligada' then 'OK    liga a nota à conta que já existe' else '<< FALHA ligar: ' || j::text end) || E'\n';
  j := public.financeiro_titulos_ler(array[tid]);
  r := r || (case when j -> 'titulos' -> 0 -> 'servico' ->> 'numero' = '93' and j -> 'titulos' -> 0 ->> 'historico' like '%Ligada à nota de serviço%'
                  then 'OK    a conta mostra a nota ligada' else '<< FALHA conta: ' || coalesce((j -> 'titulos' -> 0 -> 'servico')::text, 'sem serviço') end) || E'\n';
  select count(*) into n from public.financeiro_titulos x where x.chave = c;
  r := r || (case when n = 0 then 'OK    ligar não cria outro título' else '<< FALHA criou ao ligar' end) || E'\n';

  execute 'reset role';
  select atualizado_em into ts from public.financeiro_titulos where id = tid;
  execute 'set local role authenticated';
  perform public.financeiro_titulo_gravar(jsonb_build_object('acao', 'cancelar', 'id', tid, 'atualizado_em', ts, 'motivo', 'ZZTESTE cancelar'));
  execute 'reset role';
  select situacao into m from public.financeiro_notas_servico where chave = c;
  r := r || (case when m = 'segurada' then 'OK    cancelar a conta ligada devolve a nota para a fila' else '<< FALHA voltou: ' || coalesce(m, 'nada') end) || E'\n';

  execute 'set local role authenticated';
  begin perform public.financeiro_nota_servico_gravar(jsonb_build_object('acao', 'dispensar', 'chave', c, 'situacao', 'segurada', 'motivo', 'x')); r := r || E'<< FALHA dispensou sem motivo\n';
  exception when sqlstate 'NS020' then r := r || E'OK    dispensar pede motivo\n'; end;
  perform public.financeiro_nota_servico_gravar(jsonb_build_object('acao', 'dispensar', 'chave', c, 'situacao', 'segurada', 'motivo', 'pago no cartão'));
  j := public.financeiro_nota_servico_gravar(jsonb_build_object('acao', 'voltar', 'chave', c, 'situacao', 'dispensada'));
  r := r || (case when j ->> 'situacao' = 'segurada' then 'OK    dispensar e desfazer' else '<< FALHA voltar: ' || j::text end) || E'\n';
  j := public.financeiro_nota_servico_gravar(jsonb_build_object('acao', 'criar', 'chave', b, 'situacao', 'segurada'));
  execute 'reset role';
  select * into t from public.financeiro_titulos x where x.chave = b and x.origem = 'nfse';
  r := r || (case when j ->> 'numero' = t.numero and t.valor = 700 then 'OK    "é outra cobrança" cria o título' else '<< FALHA criar: ' || j::text end) || E'\n';
  execute 'set local role authenticated';
  begin perform public.financeiro_nota_servico_gravar(jsonb_build_object('acao', 'criar', 'chave', b, 'situacao', 'segurada')); r := r || E'<< FALHA criou duas vezes\n';
  exception when sqlstate 'NS004' then r := r || E'OK    não cria duas vezes\n'; end;

  j := public.financeiro_titulos_refazer();
  execute 'reset role';
  select count(*) into n from public.financeiro_titulos x where x.chave in (a, b, c, d) and x.origem = 'nfse';
  r := r || (case when (j ->> 'servicos')::int >= 4 and n = 3 then 'OK    "Conferir com as notas" passa pelas notas de serviço sem duplicar' else '<< FALHA refazer: ' || j::text || ' ' || n end) || E'\n';

  update public.fiscal_servicos set cancelada = true, cancelada_em = now() where chave = a;
  set constraints all immediate;
  set constraints all deferred;
  select * into t from public.financeiro_titulos x where x.chave = a and x.origem = 'nfse';
  r := r || (case when t.situacao = 'cancelado' and t.cancelado_origem = 'nota' then 'OK    nota cancelada cancela o título' else '<< FALHA cancelada: ' || t.situacao end) || E'\n';
  execute 'set local role authenticated';
  begin perform public.financeiro_titulo_gravar(jsonb_build_object('acao', 'reabrir', 'id', t.id, 'atualizado_em', t.atualizado_em, 'motivo', 'ZZTESTE reabrir')); r := r || E'<< FALHA reabriu\n';
  exception when sqlstate 'CP041' then r := r || E'OK    o título de nota cancelada não se reabre\n'; end;
  execute 'reset role';

  update public.auth_usuarios set abas_permitidas = '["fiscal"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  begin perform public.financeiro_nota_servico_gravar(jsonb_build_object('acao', 'criar', 'chave', c, 'situacao', 'segurada')); r := r || E'<< FALHA o Fiscal gravou\n';
  exception when sqlstate 'NS001' then r := r || E'OK    só o Financeiro com "Ver valores" mexe na fila\n'; end;
  j := public.financeiro_notas_servico_ler();
  r := r || (case when jsonb_array_length(j -> 'notas') = 0 then 'OK    quem não é do Financeiro não lê a fila' else '<< FALHA leu ' || jsonb_array_length(j -> 'notas') end) || E'\n';
  begin update public.financeiro_notas_servico set situacao = 'dispensada' where chave = c; r := r || E'<< FALHA gravou direto\n';
  exception when insufficient_privilege then r := r || E'OK    ninguém grava direto na fila\n'; end;
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '[]'::jsonb, perfil = 'Almoxarifado', ver_valores = false where id = zz;
  execute 'set local role authenticated';
  begin v := public.financeiro_nfse_valor(b); r := r || (case when v is null then E'OK    sem "Ver valores" a conta do líquido não devolve nada\n' else '<< FALHA vazou ' || v || E'\n' end);
  exception when insufficient_privilege then r := r || E'OK    sem "Ver valores" a conta do líquido não devolve nada\n'; end;
  execute 'reset role';

  raise exception 'TESTE NFSE (desfeito):%', E'\n' || r;
end
$teste$;
