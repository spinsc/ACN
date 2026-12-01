-- Teste de licitacoes_instrumentos_l4b.sql (01/12/2026): TUDO DESFEITO no fim (o relatorio volta na mensagem de erro "TESTE INSTRUMENTOS L4B").
-- Roda como a conta de teste ZZTESTE; o perfil, as abas e o "Ver valores" dela sao trocados por instantes (desfeito junto) para provar quem pode e quem nao pode.
-- Qualquer linha com "<< FALHA" e defeito. As licitacoes, atas, itens, empenhos, entregas e notas usados sao criados aqui dentro e somem com o desfazer.
-- Dentro de UMA transacao o now() nao anda: o carimbo "velho" do teste e o carimbo da linha menos 1 dia (a funcao compara por igualdade).
-- A trava de linha da ata (select for update) e do proprio Postgres e nao se prova numa sessao so: o que se prova aqui e a CONTA sobre o estado real do banco, que e o que a trava protege.
do $teste$
declare
  r text := ''; n int; n2 int; j jsonb; j2 jsonb; hist jsonb; det jsonb; txt text; v_cod text; q numeric; q2 numeric; t0 timestamptz; ms numeric; ts_x timestamptz;
  lv uuid; iid uuid; iid2 uuid; iid3 uuid; i1 uuid; i2 uuid; i5 uuid; i9 uuid; e1 uuid; e2 uuid; e3 uuid; e5 uuid; e6 uuid; e9 uuid; g1 uuid; g2 uuid; g3 uuid; g4 uuid; g5 uuid;
  nt1 uuid; nt2 uuid; nt3 uuid; nt4 uuid; nt5 uuid; nt6 uuid; nt7 uuid; nt8 uuid; nt9 uuid; nt10 uuid; ntx uuid;
  eu constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date; pref text; pref2 text; base jsonb; ok1 boolean := true;
begin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) values ('ZZTESTE PE 1/2026', 'ZZTESTE ORGAO', 'ZZTESTE portal', 'Vencida', 'ACN') returning id into lv;
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["licitacoes"]'::jsonb, ver_valores = true where id = eu;
  execute 'set local role authenticated';

  -- o preparo: uma ata ACN e um contrato Detech, itens, seis empenhos (um cancelado), quatro entregas (uma cancelada)
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', 'PE 1/2026', 'empresa', 'ACN', 'vigencia_inicio', hoje - 30, 'vigencia_fim', hoje + 300));
  iid := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'CT 7/2026', 'empresa', 'Detech', 'vigencia_fim', hoje + 60));
  iid2 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(
        jsonb_build_object('numero', '1', 'descricao', 'Carreta UTV', 'unidade', 'un', 'quantidade_registrada', 10, 'valor_unitario', 1000.5),
        jsonb_build_object('numero', '2', 'descricao', 'Carreta ATV', 'unidade', 'un', 'quantidade_registrada', 20, 'valor_unitario', 800)));
  ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_itens_gravar(iid2, jsonb_build_array(jsonb_build_object('numero', '1', 'descricao', 'Servico mensal', 'unidade', 'mes', 'quantidade_registrada', 5)));
  ok1 := ok1 and (j->>'ok')::boolean;
  select id into i1 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '1';
  select id into i2 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '2';
  select id into i5 from public.licitacao_instrumento_itens where instrumento_id = iid2 and numero = '1';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-1', 'forma', 'gerenciador', 'data_emissao', hoje - 20, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 6))));
  e1 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-2', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 5))));
  e2 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid2, 'numero_ne', 'NE-C1', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i5, 'quantidade', 2))));
  e3 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-6', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 2))));
  e6 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-9', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  e9 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje - 5, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 2))));
  g1 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje - 3, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  g2 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje - 4, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  g3 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje - 2, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  g4 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e6, 'data_entrega', hoje - 1, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  g5 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_entrega_cancelar(g4, 'entrega de teste cancelada'); ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_empenho_cancelar(e9, 'empenho de teste cancelado'); ok1 := ok1 and (j->>'ok')::boolean;
  pref := 'privado:licitacoes/' || lv || '/instrumentos/' || iid || '/notas/';
  pref2 := 'privado:licitacoes/' || lv || '/instrumentos/' || iid2 || '/notas/';
  base := jsonb_build_object('empenho_id', e1, 'numero', '9001', 'data_emissao', hoje - 5, 'valor_total', 10);
  select count(*) into n from public.licitacao_notas;
  select count(*) into n2 from public.licitacao_notas_valores;
  r := r || (case when ok1 and iid is not null and iid2 is not null and i1 is not null and i5 is not null and e1 is not null and e3 is not null and e6 is not null and g1 is not null and g5 is not null and n = 0 and n2 = 0
             then 'OK    o preparo: uma ata ACN e um contrato Detech, empenhos (um cancelado) e entregas (uma cancelada), sem nenhuma nota' else '<< FALHA preparo: ' || ok1::text || ' ' || n || '/' || n2 end) || E'\n';

  -- 1) a primeira nota: numero e serie sem espaco, empresa = a da ata, entrega do mesmo empenho, valor na tabela-irma, historico sem dinheiro
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e1, 'numero', '  1234 ', 'serie', ' 1 ', 'data_emissao', hoje - 10, 'pagamento_previsto_em', hoje + 20,
        'observacao', ' primeira nota ', 'valor_total', 5000.50, 'entrega_id', g1));
  nt1 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and nt1 is not null and jsonb_array_length(j->'avisos') = 0 then 'OK    a primeira nota grava e nao avisa nada' else '<< FALHA nota 1: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_notas where id = nt1 and instrumento_id = iid and empenho_id = e1 and entrega_id = g1 and empresa = 'ACN' and numero = '1234' and serie = '1'
     and data_emissao = hoje - 10 and pagamento_previsto_em = hoje + 20 and pago_em is null and observacao = 'primeira nota' and situacao = 'ativa' and jsonb_array_length(historico) = 1
     and historico->0->>'acao' = 'criada' and criado_por_pessoa_id = eu;
  -- (L4c, 01/12/2026) o PDF e o XML da nota moram na tabela-irma do dinheiro: a nota nova nasce sem arquivo nenhum
  select count(*) into n2 from public.licitacao_notas_valores where nota_id = nt1 and valor_total = 5000.50 and valor_pago is null and pdf_arquivo is null and xml_arquivo is null;
  r := r || (case when n = 1 and n2 = 1 then 'OK    dados da nota: numero e serie sem espaco, empresa igual a da ata (ACN), empenho, entrega e dias, observacao sem espaco, historico com a criacao e o ID da pessoa; o valor na tabela-irma'
             else '<< FALHA dados da nota 1: ' || n || '/' || n2 end) || E'\n';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when hist->>'acao' = 'nota_lancada' and hist->>'texto' = 'lançou a nota 1234 (série 1) do empenho NE-1, entrega 1' and hist::text !~ '5000'
             then 'OK    o historico da ata diz a nota, o empenho e a entrega, sem o valor' else '<< FALHA historico da nota 1: ' || coalesce(hist::text, '-') end) || E'\n';

  -- 2) uma nota anterior ao empenho grava e AVISA
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e1, 'numero', '2001', 'data_emissao', hoje - 25, 'valor_total', 100));
  nt2 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and nt2 is not null and jsonb_array_length(j->'avisos') = 1 and j->'avisos'->0->>'codigo' = 'emissao_antes_do_empenho' and j->'avisos'->0->>'texto' like '%NE-1%'
             then 'OK    nota emitida antes do empenho (25 dias atras, o empenho tem 20) grava e avisa' else '<< FALHA nota antes do empenho: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_notas where id = nt2 and serie is null and pagamento_previsto_em is null and entrega_id is null and observacao is null;
  r := r || (case when n = 1 then 'OK    a serie, o pagamento previsto, a entrega e a observacao podem ficar vazios' else '<< FALHA campos vazios da nota 2' end) || E'\n';

  -- 3) o que o banco recusa ao lancar (nada fica gravado)
  v_cod := '';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('empenho_id', gen_random_uuid())); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base - 'numero'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('numero', repeat('9', 21))); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('serie', repeat('s', 11))); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('empresa', 'xyz')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base - 'data_emissao'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('data_emissao', hoje + 1)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('data_emissao', '1999-12-31')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('pagamento_previsto_em', hoje - 6)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('pagamento_previsto_em', ((hoje - 5) + interval '3 years')::date + 1)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('pago_em', hoje - 6)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('pago_em', hoje + 1)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('observacao', repeat('x', 2001))); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('pdf_arquivo', pref || 'a.pdf', 'pdf_nome', repeat('n', 201))); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('entrega_id', g3)); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('entrega_id', g4)); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('pdf_arquivo', pref2 || 'a.pdf')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('pdf_arquivo', pref || 'a..b.pdf')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('pdf_arquivo', pref || 'nota fiscal.pdf')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('pdf_arquivo', pref)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('xml_arquivo', 'privado:outra/pasta/a.xml')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base - 'valor_total'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('valor_total', 0)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('valor_total', -5)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('valor_total', 10.123)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('valor_pago', 5)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('valor_pago', -1, 'pago_em', hoje - 1)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('data_emissao', 'ontem')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('empenho_id', e9)); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('numero', '1234', 'serie', '1')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  txt := j->>'erro';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('numero', '001234', 'serie', '01')); v_cod := v_cod || coalesce(j->>'codigo', '?');
  select count(*) into n from public.licitacao_notas;
  select count(*) into n2 from public.licitacao_notas_valores;
  r := r || (case when v_cod = 'LN001/true LN010 LN011 LN012 LN017 LN013 LN014 LN014 LN015 LN016 LN018 LN019 LN025 LN028 LN022/true LN023/true LN024 LN024 LN024 LN024 LN024 LN020 LN026 LN026 LN030 LN027 LN029 LN050 LN005/true LN021 LN021'
                  and n = 2 and n2 = 2
             then 'OK    recusados e nada gravado: empenho que nao existe (LN001 com "Ler de novo"), sem numero (LN010), numero e serie longos (LN011, LN012), empresa errada (LN017), sem dia ou dia no futuro ou antes de 2000 (LN013, LN014), pagamento previsto antes da emissao ou a mais de 3 anos (LN015, LN016), pago antes da emissao ou no futuro (LN018, LN019), textos longos (LN025, LN028), entrega de outro empenho ou cancelada (LN022, LN023), arquivo fora da pasta da ata, com .., com espaco, sem nome ou xml em outra pasta (LN024 x5), sem valor, valor zero ou negativo, 3 casas (LN020, LN026, LN030), valor recebido sem dia ou negativo (LN027, LN029), dia ilegivel (LN050), empenho cancelado (LN005), nota repetida e nota repetida com zeros (LN021 x2)'
             else '<< FALHA recusas: ' || v_cod || ' ' || n || '/' || n2 end) || E'\n';
  r := r || (case when txt like '%1234%' and txt like '%ACN%' and txt like '%PE 1/2026%' and txt like '%NE-1%' then 'OK    a mensagem da nota repetida diz a nota, a empresa, a ata e o empenho em que ela ja esta' else '<< FALHA mensagem da nota repetida: ' || coalesce(txt, '-') end) || E'\n';

  -- 4) o que NAO e repeticao: outra serie e outra empresa
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('numero', '1234', 'serie', '2'));
  nt3 := (j->>'id')::uuid; ok1 := (j->>'ok')::boolean;
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('numero', '1234', 'serie', '1', 'empresa', 'Detech'));
  nt4 := (j->>'id')::uuid;
  select count(*) into n from public.licitacao_notas where id = nt4 and empresa = 'Detech' and instrumento_id = iid;
  r := r || (case when ok1 and nt3 is not null and (j->>'ok')::boolean and n = 1 then 'OK    o mesmo numero em outra serie e a mesma nota da outra empresa (Detech, numa ata ACN) gravam: a repeticao e empresa + serie + numero' else '<< FALHA outra serie ou empresa: ' || j::text end) || E'\n';

  -- 5) editar: so o que vem na chave muda; o empenho nunca muda; sem mudanca nao grava; carimbo velho e recusado
  select atualizado_em into ts_x from public.licitacao_notas where id = nt3;
  j := public.licitacao_nota_gravar(nt3, jsonb_build_object('observacao', 'texto novo', 'pagamento_previsto_em', hoje + 15, 'empenho_id', e2), ts_x);
  select count(*) into n from public.licitacao_notas where id = nt3 and observacao = 'texto novo' and pagamento_previsto_em = hoje + 15 and empenho_id = e1 and jsonb_array_length(historico) = 2
     and historico->1->>'acao' = 'editada' and jsonb_array_length(historico->1->'campos') = 2 and numero = '1234' and serie = '2';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and n = 1 and hist->>'acao' = 'nota_editada' and hist->>'texto' = 'editou a nota 1234 (série 2): pagamento previsto, observação'
             then 'OK    editar muda so o que veio (o empenho mandado junto e ignorado), historico da nota com os campos e o da ata com a frase' else '<< FALHA editar nota: ' || j::text || ' ' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_nota_gravar(nt3, jsonb_build_object('observacao', 'texto novo', 'pagamento_previsto_em', hoje + 15));
  select count(*) into n from public.licitacao_notas where id = nt3 and jsonb_array_length(historico) = 2;
  r := r || (case when (j->>'ok')::boolean and coalesce((j->>'sem_mudanca')::boolean, false) and n = 1 then 'OK    editar com os mesmos valores nao grava nada (sem_mudanca)' else '<< FALHA sem mudanca: ' || j::text end) || E'\n';
  v_cod := '';
  j := public.licitacao_nota_gravar(nt3, jsonb_build_object('observacao', 'x'), ts_x - interval '1 day'); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_nota_gravar(nt3, jsonb_build_object('numero', '1234', 'serie', '1')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(gen_random_uuid(), jsonb_build_object('observacao', 'x')); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_nota_gravar(nt3, jsonb_build_object('empresa', 'zzz')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(nt3, jsonb_build_object('numero', '')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(nt3, jsonb_build_object('data_emissao', null)); v_cod := v_cod || coalesce(j->>'codigo', '?');
  r := r || (case when v_cod = 'LN003/true LN021 LN002/true LN017 LN010 LN013' then 'OK    recusados na edicao: carimbo velho (LN003 com "Ler de novo"), numero e serie de outra nota (LN021), nota que nao existe (LN002), empresa errada, numero apagado e dia apagado'
             else '<< FALHA erros da edicao: ' || v_cod end) || E'\n';
  j := public.licitacao_nota_gravar(nt3, jsonb_build_object('serie', '3'));
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and hist->>'texto' = 'editou a nota 1234 (série 2): série' then 'OK    mudar a serie grava e o historico da ata cita a serie de antes' else '<< FALHA mudar serie: ' || j::text || ' ' || coalesce(hist::text, '-') end) || E'\n';

  -- 6) o pagamento: o mesmo gravar, so com os campos do pagamento
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('pago_em', hoje - 2, 'valor_pago', 90));
  select count(*) into n from public.licitacao_notas where id = nt2 and pago_em = hoje - 2;
  select count(*) into n2 from public.licitacao_notas_valores where nota_id = nt2 and valor_total = 100 and valor_pago = 90;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and jsonb_array_length(j->'avisos') = 0 and n = 1 and n2 = 1 and hist->>'texto' = 'editou a nota 2001: pagamento registrado em ' || to_char(hoje - 2, 'DD/MM/YYYY') || ', valor recebido'
             then 'OK    registrar o pagamento (dia e valor recebido menor que o da nota, por retencao): grava, nao avisa e a ata diz so o dia' else '<< FALHA pagamento: ' || j::text || ' ' || n || '/' || n2 || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('valor_pago', 150));
  r := r || (case when (j->>'ok')::boolean and jsonb_array_length(j->'avisos') = 1 and j->'avisos'->0->>'codigo' = 'recebido_acima_da_nota' then 'OK    valor recebido maior que o da nota grava e avisa' else '<< FALHA recebido acima: ' || j::text end) || E'\n';
  v_cod := '';
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('pago_em', hoje - 30)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('pago_em', hoje + 3)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('valor_pago', -3)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('valor_total', 0)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('valor_total', '')); v_cod := v_cod || coalesce(j->>'codigo', '?');
  r := r || (case when v_cod = 'LN018 LN019 LN029 LN026 LN020' then 'OK    recusados no pagamento: dia antes da emissao ou no futuro (LN018, LN019), recebido negativo (LN029), valor da nota zero ou apagado (LN026, LN020)' else '<< FALHA erros do pagamento: ' || v_cod end) || E'\n';
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('pago_em', null));
  select count(*) into n from public.licitacao_notas where id = nt2 and pago_em is null;
  select count(*) into n2 from public.licitacao_notas_valores where nota_id = nt2 and valor_total = 100 and valor_pago is null;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and n = 1 and n2 = 1 and hist->>'texto' = 'editou a nota 2001: pagamento retirado' then 'OK    tirar o pagamento (pago_em vazio) tira o valor recebido junto e deixa o valor da nota' else '<< FALHA tirar pagamento: ' || j::text || ' ' || n || '/' || n2 || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('valor_pago', 10));
  r := r || (case when j->>'codigo' = 'LN027' then 'OK    valor recebido sem o dia do pagamento e recusado (LN027)' else '<< FALHA LN027: ' || j::text end) || E'\n';
  j := public.licitacao_nota_gravar(nt2, jsonb_build_object('pago_em', hoje - 1));
  j2 := public.licitacao_nota_gravar(nt2, jsonb_build_object('pago_em', hoje - 4));
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  select count(*) into n2 from public.licitacao_notas_valores where nota_id = nt2 and valor_total = 100 and valor_pago is null;
  r := r || (case when (j->>'ok')::boolean and (j2->>'ok')::boolean and n2 = 1 and hist->>'texto' = 'editou a nota 2001: dia do pagamento mudou para ' || to_char(hoje - 4, 'DD/MM/YYYY')
             then 'OK    pagamento sem valor recebido (vazio = pagou o valor da nota) e correcao do dia do pagamento' else '<< FALHA dia do pagamento: ' || j2::text || ' ' || n2 || ' ' || coalesce(hist::text, '-') end) || E'\n';

  -- 7) cancelar: motivo de 5 letras, nota paga nao se cancela, nada se apaga, o numero fica livre
  select atualizado_em into ts_x from public.licitacao_notas where id = nt3;
  v_cod := '';
  j := public.licitacao_nota_cancelar(nt3, 'abc'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_cancelar(nt2, 'nota paga nao cancela'); v_cod := v_cod || coalesce(j->>'codigo', '?') || (case when j->>'erro' like '%Tire o pagamento%' then '+' else '' end) || ' ';
  j := public.licitacao_nota_cancelar(nt3, 'motivo valido', ts_x - interval '1 day'); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_nota_cancelar(gen_random_uuid(), 'motivo valido'); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?');
  select count(*) into n from public.licitacao_notas where id in (nt2, nt3) and situacao = 'ativa';
  r := r || (case when v_cod = 'LN040 LN042+ LN003/true LN002/true' and n = 2 then 'OK    recusados: motivo curto (LN040), nota paga (LN042, manda tirar o pagamento), carimbo velho (LN003) e nota que nao existe (LN002); nada mudou' else '<< FALHA cancelar recusado: ' || v_cod || ' ' || n end) || E'\n';
  j := public.licitacao_nota_cancelar(nt3, 'lancada por engano', ts_x);
  select count(*) into n from public.licitacao_notas where id = nt3 and situacao = 'cancelada' and motivo_cancelamento = 'lancada por engano' and cancelado_em is not null and jsonb_array_length(historico) = 4 and historico->3->>'acao' = 'cancelada';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and n = 1 and hist->>'acao' = 'nota_cancelada' and hist->>'texto' = 'cancelou a nota 1234 (série 3) do empenho NE-1 (lancada por engano)'
             then 'OK    cancelar a nota deixa a linha, o motivo, quem e quando; a ata diz qual nota e o motivo' else '<< FALHA cancelar nota: ' || j::text || ' ' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_nota_cancelar(nt3, 'de novo outra vez'); j2 := public.licitacao_nota_gravar(nt3, jsonb_build_object('observacao', 'tentando editar'));
  r := r || (case when j->>'codigo' = 'LN041' and j2->>'codigo' = 'LN004' and (j2->>'reler')::boolean then 'OK    nota cancelada nao se cancela de novo (LN041) nem se edita (LN004)' else '<< FALHA nota cancelada: ' || j::text || ' ' || j2::text end) || E'\n';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('numero', '1234', 'serie', '3'));
  nt5 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and nt5 is not null then 'OK    a nota cancelada devolve o numero: a mesma empresa, serie e numero podem ser lancados de novo' else '<< FALHA reuso do numero: ' || j::text end) || E'\n';

  -- 8) os arquivos: PDF e XML so valem na pasta desta ata; o nome vem do caminho quando nao e dito; retirar leva o nome junto
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('numero', '5001', 'pdf_arquivo', pref || '1700000000000_pdf_nota-5001.pdf', 'xml_arquivo', pref || '1700000000001_xml_nota-5001.xml'));
  nt6 := (j->>'id')::uuid;
  -- (L4c, 01/12/2026) os quatro campos de arquivo da nota passaram para licitacao_notas_valores (so quem ve valores le e grava)
  select count(*) into n from public.licitacao_notas_valores where nota_id = nt6 and pdf_arquivo = pref || '1700000000000_pdf_nota-5001.pdf' and pdf_nome = 'nota-5001.pdf' and xml_arquivo = pref || '1700000000001_xml_nota-5001.xml' and xml_nome = 'nota-5001.xml';
  j2 := public.licitacao_nota_gravar(null, base || jsonb_build_object('numero', '5002', 'pdf_arquivo', pref || '1700000000002_pdf_x.pdf', 'pdf_nome', 'Nota Fiscal 5002.pdf'));
  nt7 := (j2->>'id')::uuid;
  select count(*) into n2 from public.licitacao_notas_valores where nota_id = nt7 and pdf_nome = 'Nota Fiscal 5002.pdf' and xml_arquivo is null and xml_nome is null;
  r := r || (case when (j->>'ok')::boolean and n = 1 and (j2->>'ok')::boolean and n2 = 1 then 'OK    nota com PDF e XML da pasta da ata grava (o nome sai do caminho sem o prefixo de envio) e o nome dito pela tela vale' else '<< FALHA arquivos: ' || j::text || ' ' || n || '/' || n2 end) || E'\n';
  j := public.licitacao_nota_gravar(nt6, jsonb_build_object('pdf_arquivo', pref || '1700000000009_pdf_novo.pdf', 'xml_arquivo', null));
  select count(*) into n from public.licitacao_notas_valores where nota_id = nt6 and pdf_nome = 'novo.pdf' and xml_arquivo is null and xml_nome is null;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and n = 1 and hist->>'texto' = 'editou a nota 5001: PDF, XML retirado' then 'OK    trocar o PDF e retirar o XML: o nome sai junto e o historico diz "PDF, XML retirado"' else '<< FALHA trocar arquivos: ' || j::text || ' ' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_nota_gravar(nt6, jsonb_build_object('pdf_arquivo', pref2 || '1700000000009_pdf_novo.pdf'));
  r := r || (case when j->>'codigo' = 'LN024' then 'OK    na edicao tambem: arquivo da pasta de outra ata e recusado (LN024)' else '<< FALHA LN024 na edicao: ' || j::text end) || E'\n';

  -- 9) a empresa vem da ata (o contrato Detech lanca como Detech) e a nota repetida diz onde esta, mesmo em outra ata
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e3, 'numero', '777', 'data_emissao', hoje - 3, 'valor_total', 50));
  nt8 := (j->>'id')::uuid;
  select count(*) into n from public.licitacao_notas where id = nt8 and empresa = 'Detech' and instrumento_id = iid2;
  j2 := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e3, 'numero', '1234', 'serie', '1', 'empresa', 'ACN', 'data_emissao', hoje - 3, 'valor_total', 50));
  r := r || (case when (j->>'ok')::boolean and n = 1 and j2->>'codigo' = 'LN021' and j2->>'erro' like '%PE 1/2026%' and j2->>'erro' like '%NE-1%'
             then 'OK    sem dizer a empresa a nota sai com a da ata (Detech no contrato); a mesma nota ACN lancada em OUTRA ata e recusada dizendo em qual ata e empenho ela ja esta' else '<< FALHA empresa da ata: ' || j::text || ' ' || n || ' ' || j2::text end) || E'\n';
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e3, 'numero', '778', 'data_emissao', hoje - 3, 'valor_total', 50, 'entrega_id', g1));
  r := r || (case when j->>'codigo' = 'LN022' then 'OK    entrega de outro empenho (e de outra ata) e recusada (LN022)' else '<< FALHA LN022 em outra ata: ' || j::text end) || E'\n';

  -- 10) o empenho e a entrega com nota nao se cancelam (a ordem de desfazer e a inversa: nota, entrega, empenho)
  j := public.licitacao_empenho_cancelar(e1, 'tentando cancelar o empenho');
  r := r || (case when j->>'codigo' = 'LE044' and (j->>'reler')::boolean and j->>'erro' like '%tem 6 notas fiscais lançadas (1234, 1234, 1234, 2001, 5001 e mais 1)%' then 'OK    cancelar o empenho com 6 notas ativas e recusado (LE044) e a mensagem diz quantas, lista cinco numeros e conta o resto' else '<< FALHA LE044: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_cancelar(g1, 'tentando cancelar a entrega');
  r := r || (case when j->>'codigo' = 'LG042' and (j->>'reler')::boolean and j->>'erro' like '%está ligada à nota fiscal 1234.%' then 'OK    cancelar a entrega ligada a uma nota ativa e recusado (LG042) e a mensagem diz qual nota' else '<< FALHA LG042: ' || j::text end) || E'\n';
  j := public.licitacao_nota_gravar(nt1, jsonb_build_object('entrega_id', null));
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  j2 := public.licitacao_entrega_cancelar(g1, 'agora sem nota ligada');
  r := r || (case when (j->>'ok')::boolean and hist->>'texto' = 'editou a nota 1234 (série 1): ligação com a entrega retirada' and (j2->>'ok')::boolean then 'OK    tirar a ligacao da nota libera o cancelamento da entrega' else '<< FALHA desligar entrega: ' || j::text || ' ' || j2::text end) || E'\n';
  j := public.licitacao_nota_gravar(nt1, jsonb_build_object('entrega_id', g1));
  j2 := public.licitacao_nota_gravar(nt1, jsonb_build_object('entrega_id', g3));
  r := r || (case when j->>'codigo' = 'LN023' and (j->>'reler')::boolean and j2->>'codigo' = 'LN022' then 'OK    ligar a nota a uma entrega cancelada (LN023) ou de outro empenho (LN022) e recusado' else '<< FALHA ligar entrega: ' || j::text || ' ' || j2::text end) || E'\n';
  j := public.licitacao_nota_gravar(nt1, jsonb_build_object('entrega_id', g2));
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and hist->>'texto' = 'editou a nota 1234 (série 1): entrega 2 ligada' then 'OK    ligar a nota a outra entrega do mesmo empenho' else '<< FALHA ligar g2: ' || j::text || ' ' || coalesce(hist::text, '-') end) || E'\n';
  -- a cadeia completa num empenho so: nota, entrega e empenho
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e6, 'numero', '6001', 'data_emissao', hoje - 1, 'valor_total', 20, 'entrega_id', g5));
  ntx := (j->>'id')::uuid;
  v_cod := '';
  j := public.licitacao_empenho_cancelar(e6, 'cadeia do teste'); v_cod := v_cod || coalesce(j->>'codigo', '?') || (case when j->>'erro' like '%tem uma nota fiscal lançada (6001)%' then '+' else '' end) || ' ';
  j := public.licitacao_entrega_cancelar(g5, 'cadeia do teste'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_cancelar(ntx, 'cadeia do teste'); v_cod := v_cod || coalesce(j->>'codigo', 'ok') || ' ';
  j := public.licitacao_empenho_cancelar(e6, 'cadeia do teste'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_entrega_cancelar(g5, 'cadeia do teste'); v_cod := v_cod || coalesce(j->>'codigo', 'ok') || ' ';
  j := public.licitacao_empenho_cancelar(e6, 'cadeia do teste'); v_cod := v_cod || coalesce(j->>'codigo', 'ok');
  select count(*) into n from public.licitacao_empenhos where id = e6 and situacao = 'cancelado';
  r := r || (case when v_cod = 'LE044+ LG042 ok LE042 ok ok' and n = 1 then 'OK    a cadeia de desfazer: empenho recusa por causa da nota (LE044), entrega recusa por causa da nota (LG042), cancelada a nota o empenho recusa por causa da entrega (LE042), cancelada a entrega o empenho cancela' else '<< FALHA cadeia: ' || v_cod || ' ' || n end) || E'\n';

  -- 11) sem "Ver valores": lanca sem dinheiro, nao ve nem mexe no valor, mas tira o pagamento (e o valor recebido sai junto)
  j := public.licitacao_nota_gravar(nt1, jsonb_build_object('pago_em', hoje - 1, 'valor_pago', 4000));
  select count(*) into n from public.licitacao_notas_valores where nota_id = nt1 and valor_total = 5000.50 and valor_pago = 4000;
  ok1 := (j->>'ok')::boolean and n = 1;
  execute 'reset role'; update public.auth_usuarios set ver_valores = false where id = eu; execute 'set local role authenticated';
  j := public.licitacao_nota_gravar(null, base || jsonb_build_object('numero', '8001', 'valor_total', 999));
  nt9 := (j->>'id')::uuid;
  select count(*) into n from public.licitacao_notas_valores;
  select count(*) into n2 from public.licitacao_notas where id = nt9;
  det := public.licitacao_instrumento_detalhe(iid);
  r := r || (case when (j->>'ok')::boolean and n = 0 and n2 = 1 and not (det->>'ve_valores')::boolean and det::text not like '%valor_total%' and det::text not like '%valor_pago%' and jsonb_array_length(det->'notas') >= 8
             then 'OK    sem "Ver valores": lanca a nota sem dinheiro (o valor enviado e ignorado), a tabela de valores vem vazia e o detalhe traz as notas sem nenhuma chave de dinheiro' else '<< FALHA sem Ver valores: ' || j::text || ' ' || n || '/' || n2 end) || E'\n';
  j := public.licitacao_nota_gravar(nt1, jsonb_build_object('pago_em', null, 'valor_total', 1));
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  execute 'reset role';
  select count(*) into n from public.licitacao_notas_valores where nota_id = nt1 and valor_total = 5000.50 and valor_pago is null;
  select count(*) into n2 from public.licitacao_notas where id = nt1 and pago_em is null;
  r := r || (case when ok1 and (j->>'ok')::boolean and n = 1 and n2 = 1 and hist->>'texto' = 'editou a nota 1234 (série 1): pagamento retirado'
             then 'OK    quem nao ve valores tira o pagamento: o valor recebido sai junto, o valor da nota (enviado de novo) continua o de antes' else '<< FALHA tirar pagamento sem valores: ' || j::text || ' ' || n || '/' || n2 || ' ' || coalesce(hist::text, '-') end) || E'\n';
  update public.auth_usuarios set ver_valores = true where id = eu; execute 'set local role authenticated';
  j := public.licitacao_nota_gravar(nt9, jsonb_build_object('observacao', 'nota antiga sem valor'));
  j2 := public.licitacao_nota_gravar(nt9, jsonb_build_object('valor_total', ''));
  v_cod := coalesce(j2->>'codigo', '?') || ' ';
  j2 := public.licitacao_nota_gravar(nt9, jsonb_build_object('valor_total', 777));
  select count(*) into n from public.licitacao_notas_valores where nota_id = nt9 and valor_total = 777 and valor_pago is null;
  r := r || (case when (j->>'ok')::boolean and v_cod = 'LN020 ' and (j2->>'ok')::boolean and n = 1 then 'OK    com "Ver valores" a nota lancada sem valor edita outros campos sem exigir o valor; mexer no valor exige (LN020) e o valor entra' else '<< FALHA nota sem valor: ' || j::text || ' ' || v_cod || ' ' || j2::text || ' ' || n end) || E'\n';

  -- 12) a leitura da pagina da ata traz as notas em ordem de emissao (a mais nova primeiro) com o dinheiro so de quem ve
  det := public.licitacao_instrumento_detalhe(iid);
  select count(*) into n from public.licitacao_notas where instrumento_id = iid;
  select (x.value->>'valor_total')::numeric into q from jsonb_array_elements(det->'notas') x where x.value->>'id' = nt1::text;
  select count(*) into n2 from jsonb_array_elements(det->'notas') x where (x.value->>'situacao') = 'cancelada';
  r := r || (case when jsonb_array_length(det->'notas') = n and n2 = 2 and q = 5000.50 and (det->'notas'->0->>'data_emissao')::date = (select max(data_emissao) from public.licitacao_notas where instrumento_id = iid)
                  and jsonb_array_length(det->'itens') = 2 and jsonb_array_length(det->'empenhos') = 4 and (det->>'ve_valores')::boolean and (det->'notas'->0 ? 'historico')
             then 'OK    o detalhe da ata traz todas as notas (' || n || ', duas canceladas), a mais nova primeiro, com o valor da nota para quem ve valores, e os itens e empenhos de sempre' else '<< FALHA detalhe: ' || jsonb_array_length(det->'notas') || '/' || n || '/' || n2 || '/' || coalesce(q::text, '-') end) || E'\n';
  det := public.licitacao_instrumento_detalhe(iid2);
  r := r || (case when jsonb_array_length(det->'notas') = 1 and det->'notas'->0->>'numero' = '777' then 'OK    a ata ao lado traz so as notas dela' else '<< FALHA detalhe da outra ata: ' || jsonb_array_length(det->'notas') end) || E'\n';

  -- 13) quem pode: sem a aba Licitacoes ninguem lanca, cancela nem le; ninguem escreve direto nas tabelas; a chave publica nao executa
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["rh"]'::jsonb where id = eu;
  execute 'set local role authenticated';
  v_cod := '';
  j := public.licitacao_nota_gravar(null, base); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_nota_cancelar(nt5, 'sem acesso nenhum'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  select count(*) into n from public.licitacao_notas;
  select count(*) into n2 from public.licitacao_notas_valores;
  det := public.licitacao_instrumento_detalhe(iid);
  r := r || (case when trim(v_cod) = 'LN000 LN000' and n = 0 and n2 = 0 and jsonb_array_length(det->'notas') = 0 then 'OK    sem a aba Licitacoes: lancar e cancelar dizem LN000 e as duas tabelas e o detalhe vem vazios (a politica de leitura vale)' else '<< FALHA sem a aba: ' || v_cod || ' ' || n || '/' || n2 end) || E'\n';
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["licitacoes"]'::jsonb where id = eu;
  execute 'set local role authenticated';
  n := 0;
  begin insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, data_emissao) values (iid, e1, 'ACN', '99999', hoje - 1); exception when insufficient_privilege then n := n + 1; end;
  begin update public.licitacao_notas set observacao = 'direto' where id = nt5; exception when insufficient_privilege then n := n + 1; end;
  begin delete from public.licitacao_notas where id = nt5; exception when insufficient_privilege then n := n + 1; end;
  begin insert into public.licitacao_notas_valores (nota_id, valor_total) values (nt5, 1); exception when insufficient_privilege then n := n + 1; end;
  begin update public.licitacao_notas_valores set valor_total = 2 where nota_id = nt1; exception when insufficient_privilege then n := n + 1; end;
  begin delete from public.licitacao_notas_valores where nota_id = nt1; exception when insufficient_privilege then n := n + 1; end;
  select count(*) into n2 from pg_policies where schemaname = 'public' and tablename in ('licitacao_notas', 'licitacao_notas_valores') and cmd = 'SELECT' and policyname in ('etapa17_le', 'etapa17_valores');
  select count(*) into q from pg_policies where schemaname = 'public' and tablename in ('licitacao_notas', 'licitacao_notas_valores');
  select count(*) into q2 from pg_class where oid in ('public.licitacao_notas'::regclass, 'public.licitacao_notas_valores'::regclass) and relrowsecurity;
  r := r || (case when n = 6 and n2 = 2 and q = 2 and q2 = 2
                  and not has_function_privilege('anon', 'public.licitacao_nota_gravar(uuid,jsonb,timestamptz)', 'execute') and not has_function_privilege('anon', 'public.licitacao_nota_cancelar(uuid,text,timestamptz)', 'execute')
                  and not has_function_privilege('anon', 'public.licitacao_nota_chave(text)', 'execute') and not has_function_privilege('anon', 'public.licitacao_nota_arquivo_ok(text,text)', 'execute')
                  and has_function_privilege('authenticated', 'public.licitacao_nota_gravar(uuid,jsonb,timestamptz)', 'execute') and has_function_privilege('authenticated', 'public.licitacao_nota_cancelar(uuid,text,timestamptz)', 'execute')
                  and not has_table_privilege('anon', 'public.licitacao_notas', 'select') and not has_table_privilege('anon', 'public.licitacao_notas_valores', 'select')
             then 'OK    escrever direto nas duas tabelas e recusado (6 tentativas), so ha as politicas de leitura (2 tabelas com RLS ligada), a chave publica nao executa as funcoes nem le as tabelas' else '<< FALHA acessos: ' || n || '/' || n2 || '/' || q || '/' || q2 end) || E'\n';

  -- 14) as amarras do banco (como dono)
  execute 'reset role';
  n := 0;
  begin delete from public.licitacao_empenhos where id = e1; exception when foreign_key_violation then n := n + 1; end;
  begin delete from public.licitacao_instrumentos where id = iid; exception when foreign_key_violation then n := n + 1; end;
  begin delete from public.licitacao_entregas where id = g2; exception when foreign_key_violation then n := n + 1; end;
  begin delete from public.licitacao_notas where id = nt1; exception when foreign_key_violation then n := n + 1; end;
  begin insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, serie, data_emissao) values (iid, e1, 'ACN', '01234', '3', hoje - 1); exception when unique_violation then n := n + 1; end;
  begin insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, data_emissao, pago_em) values (iid, e1, 'ACN', 'X1', hoje - 1, hoje - 3); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, data_emissao, situacao) values (iid, e1, 'ACN', 'X2', hoje - 1, 'cancelada'); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, data_emissao) values (iid, e1, 'XYZ', 'X3', hoje - 1); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, data_emissao) values (iid, e1, 'ACN', '   ', hoje - 1); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, data_emissao, pagamento_previsto_em) values (iid, e1, 'ACN', 'X4', hoje - 1, hoje - 2); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, data_emissao) values (iid, e1, 'ACN', 'X5', date '1999-01-01'); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, serie, data_emissao) values (iid, e1, 'ACN', 'X6', repeat('s', 11), hoje - 1); exception when check_violation then n := n + 1; end;
  begin update public.licitacao_notas_valores set valor_total = 0 where nota_id = nt1; exception when check_violation then n := n + 1; end;
  begin update public.licitacao_notas_valores set valor_pago = -1 where nota_id = nt1; exception when check_violation then n := n + 1; end;
  insert into public.licitacao_notas (instrumento_id, empenho_id, empresa, numero, serie, data_emissao, situacao, motivo_cancelamento, cancelado_em) values (iid, e1, 'ACN', '1234', '3', hoje - 1, 'cancelada', 'duplicada cancelada', now());
  select count(*) into n2 from public.licitacao_notas where instrumento_id = iid and numero = '1234' and serie = '3';
  r := r || (case when n = 14 and n2 = 3 then 'OK    amarras: empenho, ata, entrega e nota com ligacao nao se apagam; a nota repetida (inclusive com zeros a esquerda) nao entra; os checks recusam pago antes da emissao, cancelada sem motivo, empresa errada, numero vazio, previsto antes da emissao, ano antes de 2000, serie longa, valor zero e recebido negativo; a duplicada CANCELADA entra' else '<< FALHA amarras: ' || n || '/' || n2 end) || E'\n';
  execute 'set local role authenticated';

  -- 15) a carga: um empenho com 150 notas; a leitura da ata e o bloqueio do cancelamento ficam rapidos e a mensagem lista so 5 numeros
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'CARGA ZZTESTE', 'empresa', 'ACN', 'vigencia_fim', hoje + 100));
  iid3 := (j->>'id')::uuid;
  j := public.licitacao_itens_gravar(iid3, jsonb_build_array(jsonb_build_object('numero', '1', 'descricao', 'Item da carga', 'unidade', 'un', 'quantidade_registrada', 10)));
  select id into i9 from public.licitacao_instrumento_itens where instrumento_id = iid3 and numero = '1';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid3, 'numero_ne', 'NE-CARGA', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i9, 'quantidade', 1))));
  e5 := (j->>'id')::uuid;
  n := 0;
  for k in 1..150 loop
    j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e5, 'numero', 'C' || k, 'data_emissao', hoje - 3, 'valor_total', 10 + k));
    if (j->>'ok')::boolean then n := n + 1; end if;
  end loop;
  t0 := clock_timestamp();
  det := public.licitacao_instrumento_detalhe(iid3);
  ms := extract(epoch from clock_timestamp() - t0) * 1000;
  j := public.licitacao_empenho_cancelar(e5, 'cancelar com 150 notas');
  r := r || (case when n = 150 and jsonb_array_length(det->'notas') = 150 and ms < 500 and j->>'codigo' = 'LE044' and j->>'erro' like '%tem 150 notas fiscais lançadas (C1, C10, C100, C101, C102 e mais 145)%'
             then 'OK    carga: 150 notas lancadas, o detalhe da ata com elas leu em ' || round(ms) || ' ms e o cancelamento do empenho diz "150 notas ... e mais 145"' else '<< FALHA carga: ' || n || ' ' || jsonb_array_length(det->'notas') || ' ' || round(ms) || 'ms ' || coalesce(j->>'erro', '-') end) || E'\n';

  -- 16) o historico da ata nunca leva numero de dinheiro (quem le o historico pode nao ver valores)
  select count(*) into n from public.licitacao_instrumentos i, jsonb_array_elements(i.historico) h
   where i.id = iid and h.value->>'acao' like 'nota_%' and h.value->>'texto' ~ '(R\$|[0-9]+,[0-9]{2}|5000|4000)';
  select count(*) into n2 from public.licitacao_instrumentos i, jsonb_array_elements(i.historico) h where i.id = iid and h.value->>'acao' like 'nota_%';
  r := r || (case when n = 0 and n2 >= 15 then 'OK    nenhuma das ' || n2 || ' linhas de nota no historico da ata tem numero de dinheiro' else '<< FALHA dinheiro no historico: ' || n || '/' || n2 end) || E'\n';
  select count(*) into n from public.licitacao_notas, jsonb_array_elements(historico) h where instrumento_id = iid and h.value->>'texto' ~ '(R\$|[0-9]+,[0-9]{2}|5000|4000)';
  r := r || (case when n = 0 then 'OK    o historico de cada nota tambem nao tem dinheiro' else '<< FALHA dinheiro no historico das notas: ' || n end) || E'\n';

  raise exception 'TESTE INSTRUMENTOS L4B%', E'\n' || r;
end
$teste$;
