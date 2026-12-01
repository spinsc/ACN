-- Teste de licitacoes_instrumentos_l4a.sql (30/11/2026): TUDO DESFEITO no fim (o relatorio volta na mensagem de erro "TESTE INSTRUMENTOS L4A").
-- Roda como a conta de teste ZZTESTE; o perfil, as abas e o "Ver valores" dela sao trocados por instantes (desfeito junto) para provar quem pode e quem nao pode.
-- Qualquer linha com "<< FALHA" e defeito. As licitacoes, atas, itens, empenhos e aditivos usados sao criados aqui dentro e somem com o desfazer.
-- Dentro de UMA transacao o now() nao anda: para provar que um carimbo "mudou", o teste recua o carimbo da linha em 1 hora (como dono) antes de chamar a funcao e confere depois que ele voltou a ser o de agora.
-- A trava de linha da ata (select for update) e do proprio Postgres e nao se prova numa sessao so: o que se prova aqui e a CONTA sobre o estado real do banco, que e o que a trava protege.
do $teste$
declare
  r text := ''; n int; n2 int; j jsonb; j2 jsonb; txt text; t0 timestamptz; ms numeric; hist jsonb; det jsonb; ts_i timestamptz; ts_x timestamptz; ts_it timestamptz; ts_it3 timestamptz; q numeric; q3 numeric;
  lv uuid; iid uuid; iid2 uuid; iid3 uuid; iidc uuid; i1 uuid; i2 uuid; i3 uuid; i4 uuid; i5 uuid; x1 uuid; x2 uuid; x3 uuid; x4 uuid; x5 uuid; xc uuid; xe uuid; e2 uuid; e3 uuid; e9 uuid; ts_x1 timestamptz; ts_x2 timestamptz; ts_x4 timestamptz; ts_xe timestamptz;
  eu constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date; fim0 date; fim1 date; fim2 date; fim3 date; v_cod text; ok1 boolean; ok2 boolean; ok3 boolean; ok4 boolean; ok5 boolean; ok6 boolean; ok7 boolean; ok8 boolean;
begin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) values ('ZZTESTE PE 1/2026', 'ZZTESTE ORGAO', 'ZZTESTE portal', 'Vencida', 'ACN') returning id into lv;
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["licitacoes"]'::jsonb, ver_valores = true where id = eu;
  execute 'set local role authenticated';

  -- o preparo: uma ata (nao prorrogavel, aceita adesao), um contrato prorrogavel, itens e empenhos
  fim0 := hoje + 300;
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', 'PE 1/2026', 'empresa', 'ACN', 'vigencia_inicio', hoje - 30, 'vigencia_fim', fim0,
        'orgao_gerenciador', 'SENASP', 'esfera', 'federal', 'aceita_adesao', true, 'limite_adesao_pct', 50, 'limite_adesoes_total_x', 2));
  iid := (j->>'id')::uuid;
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'CT 7/2026', 'empresa', 'Detech', 'vigencia_fim', hoje + 20, 'prorrogavel', true));
  iid2 := (j->>'id')::uuid;
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'CT 9/2026', 'empresa', 'ACN', 'vigencia_fim', hoje + 60));
  iid3 := (j->>'id')::uuid;
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(
        jsonb_build_object('numero', '1', 'descricao', 'Carreta UTV', 'unidade', 'un', 'quantidade_registrada', 10, 'valor_unitario', 1000.5),
        jsonb_build_object('numero', '2', 'descricao', 'Carreta ATV', 'unidade', 'un', 'quantidade_registrada', 20, 'valor_unitario', 800),
        jsonb_build_object('numero', '3', 'descricao', 'Kit de pecas', 'unidade', 'cj', 'quantidade_registrada', 5),
        jsonb_build_object('numero', '4', 'descricao', 'Item que sai da lista', 'unidade', 'un', 'quantidade_registrada', 3)));
  j2 := public.licitacao_itens_gravar(iid2, jsonb_build_array(jsonb_build_object('numero', '1', 'descricao', 'Servico mensal', 'unidade', 'mes', 'quantidade_registrada', 5)));
  select id into i1 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '1';
  select id into i2 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '2';
  select id into i3 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '3';
  select id into i4 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '4';
  select id into i5 from public.licitacao_instrumento_itens where instrumento_id = iid2 and numero = '1';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i4, 'situacao', 'retirado')));
  ok1 := (j->>'ok')::boolean;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-1', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 6))));
  ok2 := (j->>'ok')::boolean;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-2', 'forma', 'adesao', 'orgao', 'PM de Santa Catarina', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 5))));
  ok3 := (j->>'ok')::boolean; e2 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-3', 'forma', 'participante', 'orgao', 'PMSC', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 8))));
  ok4 := (j->>'ok')::boolean; e3 := (j->>'id')::uuid;
  select count(*) into n from public.licitacao_instrumento_aditivos;
  r := r || (case when iid is not null and iid2 is not null and iid3 is not null and i1 is not null and i5 is not null and ok1 and ok2 and ok3 and ok4 and n = 0
             then 'OK    o preparo: uma ata (4 itens, um retirado, 3 empenhos) e dois contratos, sem nenhum aditivo' else '<< FALHA preparo: ' || coalesce(n::text, '-') || ' ' || coalesce(ok1::text, '-') || coalesce(ok2::text, '-') || coalesce(ok3::text, '-') || coalesce(ok4::text, '-') end) || E'\n';

  -- 1) o primeiro aditivo de prazo (prorrogacao) numa ata marcada como NAO prorrogavel: grava e AVISA
  execute 'reset role';
  update public.licitacao_instrumentos set atualizado_em = atualizado_em - interval '1 hour' where id = iid;
  select atualizado_em into ts_i from public.licitacao_instrumentos where id = iid;
  execute 'set local role authenticated';
  fim1 := fim0 + 180;
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'identificacao', '  1º Termo Aditivo ', 'data_assinatura', hoje - 1, 'observacao', 'prorroga por 6 meses', 'vigencia_fim_nova', fim1));
  x1 := (j->>'id')::uuid; ts_x1 := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean and x1 is not null and (j->>'numero')::int = 1 and (j->'avisos') @> '[{"codigo":"nao_prorrogavel"}]'::jsonb and jsonb_array_length(j->'avisos') = 1
             then 'OK    o aditivo de prazo 1 grava (numero 1) e avisa que a ata esta marcada como nao prorrogavel' else '<< FALHA aditivo de prazo 1: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_instrumento_aditivos where id = x1 and instrumento_id = iid and numero = 1 and tipo = 'prazo' and identificacao = '1º Termo Aditivo' and data_assinatura = hoje - 1
     and observacao = 'prorroga por 6 meses' and vigencia_fim_anterior = fim0 and vigencia_fim_nova = fim1 and situacao = 'ativo' and jsonb_array_length(historico) = 1 and historico->0->>'acao' = 'criado' and criado_por_pessoa_id = eu;
  r := r || (case when n = 1 then 'OK    dados do aditivo: identificacao sem espaco, a vigencia de antes e a nova, historico com a criacao e o ID da pessoa' else '<< FALHA dados do aditivo de prazo' end) || E'\n';
  select count(*) into n from public.licitacao_instrumentos where id = iid and vigencia_fim = fim1 and atualizado_em > ts_i;
  r := r || (case when n = 1 then 'OK    o fim da vigencia da ata passou a ser o do aditivo e o carimbo de edicao da ata foi renovado' else '<< FALHA vigencia da ata ou carimbo' end) || E'\n';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when hist->>'acao' = 'aditivo' and hist->>'texto' = 'registrou o aditivo 1 "1º Termo Aditivo" (prazo): a vigência passou de ' || to_char(fim0, 'DD/MM/YYYY') || ' para ' || to_char(fim1, 'DD/MM/YYYY')
             then 'OK    o historico da ata diz as duas datas do aditivo de prazo' else '<< FALHA historico do aditivo de prazo: ' || coalesce(hist::text, '-') end) || E'\n';

  -- 2) o que o banco recusa no aditivo de prazo (nada fica gravado)
  v_cod := '';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', fim1));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', fim1 - 1));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', (fim1 + interval '10 years')::date + 1));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo'));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'valor', 'vigencia_fim_nova', fim1 + 5));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'vigencia_fim_nova', fim1 + 5));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', fim1 + 5, 'data_assinatura', hoje + 1));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', fim1 + 5, 'identificacao', repeat('x', 121)));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', fim1 + 5, 'observacao', repeat('x', 2001)));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', 'ontem'));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', gen_random_uuid(), 'tipo', 'prazo', 'vigencia_fim_nova', fim1 + 5));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce((j->>'reler'), '?');
  select count(*) into n from public.licitacao_instrumento_aditivos where instrumento_id = iid;
  select count(*) into n2 from public.licitacao_instrumentos where id = iid and vigencia_fim = fim1;
  r := r || (case when v_cod = 'LA020 LA020 LA021 LA015 LA010 LA010 LA014 LA012 LA013 LA050 LA001/true' and n = 1 and n2 = 1
             then 'OK    recusados: mesma data e data anterior (LA020), mais de 10 anos (LA021), sem data (LA015), tipo errado ou ausente (LA010), assinatura no futuro (LA014), textos longos (LA012, LA013), data ilegivel (LA050), ata que nao existe (LA001 com "Ler de novo"); nada gravado'
             else '<< FALHA erros do aditivo de prazo: ' || v_cod || ' ' || n || '/' || n2 end) || E'\n';

  -- 3) com aditivo de prazo ativo o fim da vigencia nao se edita a mao (LI023); o resto da ata continua editavel
  select atualizado_em into ts_i from public.licitacao_instrumentos where id = iid;
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('vigencia_fim', fim1 - 5), ts_i);
  r := r || (case when j->>'codigo' = 'LI023' and j->>'erro' like '%' || to_char(fim1, 'DD/MM/YYYY') || '%' then 'OK    editar o fim da vigencia com aditivo de prazo ativo e recusado (LI023) e a mensagem diz ate quando vai' else '<< FALHA LI023: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('vigencia_fim', fim1, 'observacao', 'obs da ata'), ts_i);
  select count(*) into n from public.licitacao_instrumentos where id = iid and vigencia_fim = fim1 and observacao = 'obs da ata';
  r := r || (case when (j->>'ok')::boolean and n = 1 then 'OK    o resto da ata segue editavel com o fim da vigencia igual ao do aditivo (a edicao da L2 nao quebrou)' else '<< FALHA edicao da ata: ' || j::text end) || E'\n';

  -- 4) o segundo aditivo de prazo parte da vigencia do primeiro
  fim2 := fim1 + 185;
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', fim2));
  x2 := (j->>'id')::uuid; ts_x2 := (j->>'atualizado_em')::timestamptz;
  select count(*) into n from public.licitacao_instrumento_aditivos where id = x2 and numero = 2 and vigencia_fim_anterior = fim1 and vigencia_fim_nova = fim2 and identificacao is null;
  select count(*) into n2 from public.licitacao_instrumentos where id = iid and vigencia_fim = fim2;
  r := r || (case when (j->>'ok')::boolean and n = 1 and n2 = 1 then 'OK    o aditivo de prazo 2 parte da vigencia do 1 (numero 2, de ' || to_char(fim1, 'DD/MM/YYYY') || ' ate ' || to_char(fim2, 'DD/MM/YYYY') || ')' else '<< FALHA aditivo de prazo 2: ' || j::text end) || E'\n';

  -- 5) cancelar: so o ultimo aditivo de prazo; volta a vigencia; nada se apaga
  v_cod := '';
  j := public.licitacao_aditivo_cancelar(x1, 'motivo valido');
  v_cod := v_cod || coalesce(j->>'codigo', '?') || (case when j->>'erro' like '%aditivo 2%' then '+2' else '' end) || ' ';
  j := public.licitacao_aditivo_cancelar(x2, 'abc');
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_cancelar(x2, 'motivo valido', ts_x2 - interval '1 day');
  v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?');
  select count(*) into n from public.licitacao_instrumento_aditivos where instrumento_id = iid and situacao = 'ativo';
  r := r || (case when v_cod = 'LA042+2 LA040 LA003/true' and n = 2 then 'OK    recusado: cancelar o aditivo 1 com o 2 ativo (LA042, diz qual), motivo curto (LA040) e carimbo velho (LA003 com "Ler de novo"); nada mudou' else '<< FALHA cancelar recusado: ' || v_cod || ' ' || n end) || E'\n';
  j := public.licitacao_aditivo_cancelar(x2, 'cancelado por engano', ts_x2);
  select count(*) into n from public.licitacao_instrumento_aditivos where id = x2 and situacao = 'cancelado' and motivo_cancelamento = 'cancelado por engano' and cancelado_em is not null and jsonb_array_length(historico) = 2 and historico->1->>'acao' = 'cancelado';
  select count(*) into n2 from public.licitacao_instrumentos where id = iid and vigencia_fim = fim1;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and n = 1 and n2 = 1 and hist->>'acao' = 'aditivo_cancelado'
                  and hist->>'texto' = 'cancelou o aditivo 2 (prazo; cancelado por engano): a vigência voltou de ' || to_char(fim2, 'DD/MM/YYYY') || ' para ' || to_char(fim1, 'DD/MM/YYYY')
             then 'OK    cancelar o aditivo de prazo 2 devolve a vigencia ao aditivo 1, guarda motivo e quem, e o historico da ata diz de onde para onde' else '<< FALHA cancelar o aditivo 2: ' || j::text || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_aditivo_cancelar(x2, 'cancelado por engano');
  r := r || (case when j->>'codigo' = 'LA041' then 'OK    cancelar de novo o mesmo aditivo e recusado (LA041)' else '<< FALHA cancelar duas vezes: ' || j::text end) || E'\n';
  j := public.licitacao_aditivo_cancelar(x1, 'o prazo era outro', ts_x1);
  select count(*) into n from public.licitacao_instrumentos where id = iid and vigencia_fim = fim0;
  r := r || (case when (j->>'ok')::boolean and n = 1 then 'OK    cancelar o aditivo 1 devolve a vigencia original da ata' else '<< FALHA cancelar o aditivo 1: ' || j::text end) || E'\n';
  select atualizado_em into ts_i from public.licitacao_instrumentos where id = iid;
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('vigencia_fim', fim0 + 1), ts_i);
  select count(*) into n from public.licitacao_instrumentos where id = iid and vigencia_fim = fim0 + 1;
  j2 := public.licitacao_instrumento_gravar(iid, jsonb_build_object('vigencia_fim', fim0), ts_i);
  r := r || (case when (j->>'ok')::boolean and n = 1 and (j2->>'ok')::boolean then 'OK    sem aditivo de prazo ativo o fim da vigencia volta a ser editavel a mao' else '<< FALHA edicao liberada: ' || j::text || ' ' || j2::text end) || E'\n';

  -- 6) o Calendario acompanha: o aviso de vigencia vai para a data nova e volta quando o aditivo e cancelado
  fim3 := fim0 + 100;
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', fim3));
  x3 := (j->>'id')::uuid; ts_x := (j->>'atualizado_em')::timestamptz;
  execute 'reset role';
  select count(*) into n from public.calendario_eventos_contratos(hoje - 30, hoje + 1200) c where c.fonte = 'contrato_vigencia' and c.ref_id = iid::text and c.dia = fim3;
  select count(*) into n2 from public.calendario_eventos_contratos(hoje - 30, hoje + 1200) c where c.fonte = 'contrato_vigencia' and c.ref_id = iid::text and c.dia <> fim3;
  ok1 := (n = 1 and n2 = 0);
  execute 'set local role authenticated';
  j := public.licitacao_aditivo_cancelar(x3, 'teste do calendario', ts_x);
  execute 'reset role';
  select count(*) into n from public.calendario_eventos_contratos(hoje - 30, hoje + 1200) c where c.fonte = 'contrato_vigencia' and c.ref_id = iid::text and c.dia = fim0;
  execute 'set local role authenticated';
  r := r || (case when ok1 and n = 1 and (j->>'ok')::boolean then 'OK    o Calendario: o evento de fim de vigencia da ata vai para a data do aditivo (e so ela) e volta a data original quando o aditivo e cancelado' else '<< FALHA calendario: ' || ok1::text || ' ' || n || ' ' || j::text end) || E'\n';

  -- 7) o aditivo de quantidade (acrescimo no item 1, supressao no item 3), numero 4
  execute 'reset role';
  update public.licitacao_instrumento_itens set atualizado_em = atualizado_em - interval '1 hour' where instrumento_id = iid;
  update public.licitacao_instrumentos set atualizado_em = atualizado_em - interval '1 hour' where id = iid;
  select atualizado_em into ts_it from public.licitacao_instrumento_itens where id = i1;
  select atualizado_em into ts_it3 from public.licitacao_instrumento_itens where id = i3;
  select atualizado_em into ts_i from public.licitacao_instrumentos where id = iid;
  execute 'set local role authenticated';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'identificacao', '2º Termo Aditivo', 'itens', jsonb_build_array(
         jsonb_build_object('item_id', i1, 'variacao', 5, 'item_atualizado_em', ts_it), jsonb_build_object('item_id', i3, 'variacao', -3))));
  x4 := (j->>'id')::uuid; ts_x4 := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean and (j->>'numero')::int = 4 and (j->'avisos') @> '[{"codigo":"acrescimo_em_ata"}]'::jsonb and not ((j->'avisos') @> '[{"codigo":"nao_prorrogavel"}]'::jsonb)
             then 'OK    o aditivo de quantidade (numero 4: +5 no item 1, -3 no item 3) grava e avisa que em ata de registro de precos o acrescimo costuma ser vedado' else '<< FALHA aditivo de quantidade: ' || j::text end) || E'\n';
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i1;
  select i.quantidade_registrada into q3 from public.licitacao_instrumento_itens i where i.id = i3;
  select count(*) into n from public.licitacao_instrumento_itens i where i.id in (i1, i3) and i.atualizado_em > ts_it - interval '1 minute' and i.atualizado_em = now();
  r := r || (case when q = 15 and q3 = 2 and n = 2 then 'OK    as quantidades registradas passaram a 15 e 2 e o carimbo de cada item foi renovado' else '<< FALHA quantidades: ' || q || '/' || q3 || ' carimbos ' || n end) || E'\n';
  select count(*) into n from public.licitacao_aditivo_itens l where l.aditivo_id = x4 and ((l.item_id = i1 and l.variacao = 5 and l.quantidade_antes = 10 and l.quantidade_depois = 15) or (l.item_id = i3 and l.variacao = -3 and l.quantidade_antes = 5 and l.quantidade_depois = 2));
  select count(*) into n2 from public.licitacao_instrumentos where id = iid and atualizado_em = ts_i;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when n = 2 and n2 = 1 and hist->>'acao' = 'aditivo' and hist->>'texto' like 'registrou o aditivo 4 "2º Termo Aditivo" (quantidade): %' and hist->>'texto' like '%item 1: +5 un (10 → 15)%'
                  and hist->>'texto' like '%item 3: -3 cj (5 → 2)%' and hist->>'texto' not like '%1000%' and hist->>'texto' not like '%800%' and hist->>'texto' not like '%R$%'
             then 'OK    as linhas guardam antes e depois, o historico da ata diz item a item SEM numero de dinheiro e o carimbo de edicao da ata NAO muda' else '<< FALHA linhas e historico: ' || n || '/' || n2 || ' ' || coalesce(hist::text, '-') end) || E'\n';
  select atualizado_em into ts_i from public.licitacao_instrumentos where id = iid;
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('vigencia_fim', fim0 + 2), ts_i);
  -- a primeira gravacao renovou o carimbo da ata: a segunda tem de levar o carimbo novo (com o antigo o banco, certo, recusa)
  select atualizado_em into ts_i from public.licitacao_instrumentos where id = iid;
  j2 := public.licitacao_instrumento_gravar(iid, jsonb_build_object('vigencia_fim', fim0), ts_i);
  r := r || (case when (j->>'ok')::boolean and (j2->>'ok')::boolean then 'OK    aditivo de quantidade nao trava o fim da vigencia (so o de prazo trava)' else '<< FALHA vigencia com aditivo de quantidade: ' || j::text || ' ' || j2::text end) || E'\n';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid2, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i5, 'variacao', 1))));
  xc := (j->>'id')::uuid;
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i5;
  r := r || (case when (j->>'ok')::boolean and (j->>'numero')::int = 1 and jsonb_array_length(j->'avisos') = 0 and q = 6 then 'OK    num CONTRATO o acrescimo nao avisa (so ata de registro de precos avisa); a numeracao e por ata (numero 1 no contrato)' else '<< FALHA aditivo no contrato: ' || j::text || ' ' || q end) || E'\n';

  -- 8) o que o banco recusa no aditivo de quantidade (o item 1 segue 15, o 3 segue 2 e nada fica gravado)
  v_cod := '';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'variacao', 0))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i5, 'variacao', 1))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'variacao', 1))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'variacao', 1), jsonb_build_object('item_id', i1, 'variacao', 2))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i3, 'variacao', -2))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i3, 'variacao', -3))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'variacao', -10))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || (case when j->>'erro' like '%já tem 6 un empenhadas%' then '+6' else '' end) || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'variacao', 1, 'item_atualizado_em', ts_it - interval '2 hours'))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', '[]'::jsonb));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade'));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', (select jsonb_agg(jsonb_build_object('item_id', i1, 'variacao', 1)) from generate_series(1, 201))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'variacao', 0.0005))));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'variacao', 'abc'))));
  v_cod := v_cod || coalesce(j->>'codigo', '?');
  select count(*) into n from public.licitacao_instrumento_aditivos where instrumento_id = iid;
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i1;
  select i.quantidade_registrada into q3 from public.licitacao_instrumento_itens i where i.id = i3;
  r := r || (case when v_cod = 'LA030 LA030 LA031 LA032 LA033 LA034 LA034 LA035+6 LA036/true LA037 LA037 LA038 LA039 LA050' and n = 4 and q = 15 and q3 = 2
             then 'OK    recusados: variacao zero ou ausente (LA030), item de outra ata (LA031), item retirado (LA032), item repetido (LA033), quantidade zero ou negativa (LA034), abaixo do empenhado dizendo 6 (LA035), carimbo velho do item (LA036), lista vazia (LA037), mais de 200 (LA038), mais de 3 casas (LA039), numero ilegivel (LA050); nada gravado' else '<< FALHA erros de quantidade: ' || v_cod || ' ' || n || '/' || q || '/' || q3 end) || E'\n';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'variacao', 1), jsonb_build_object('item_id', i3, 'variacao', -50))));
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i1;
  select count(*) into n from public.licitacao_aditivo_itens l join public.licitacao_instrumento_aditivos a on a.id = l.aditivo_id where a.instrumento_id = iid;
  r := r || (case when j->>'codigo' = 'LA034' and q = 15 and n = 2 then 'OK    tudo ou nada: a segunda linha falhou e a primeira (item 1 +1) tambem nao ficou gravada' else '<< FALHA tudo ou nada: ' || j::text || ' ' || q || '/' || n end) || E'\n';
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('situacao', 'encerrado'), (select atualizado_em from public.licitacao_instrumentos where id = iid));
  j2 := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', fim0 + 400));
  v_cod := coalesce(j2->>'codigo', '?');
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('situacao', 'em_vigor'), (select atualizado_em from public.licitacao_instrumentos where id = iid));
  r := r || (case when v_cod = 'LA011' and (j->>'ok')::boolean then 'OK    ata encerrada nao recebe aditivo novo (LA011); reaberta, volta a receber' else '<< FALHA ata encerrada: ' || v_cod || ' ' || j::text end) || E'\n';

  -- 9) a adesao nao entra na conta do piso (item 2: 20 registradas, 8 empenhadas como participante, 5 em adesao)
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'variacao', -12))));
  x5 := (j->>'id')::uuid;
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i2;
  r := r || (case when (j->>'ok')::boolean and (j->>'numero')::int = 5 and jsonb_array_length(j->'avisos') = 0 and q = 8 then 'OK    suprimir 12 do item 2 (20 -> 8, igual ao empenhado como participante) grava: a adesao de 5 nao entra na conta do piso e supressao nao avisa' else '<< FALHA piso com adesao: ' || j::text || ' ' || q end) || E'\n';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'quantidade', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'variacao', -1))));
  r := r || (case when j->>'codigo' = 'LA035' and j->>'erro' like '%já tem 8 un empenhadas%' then 'OK    suprimir mais 1 (7 abaixo dos 8 empenhados) e recusado dizendo 8 (LA035)' else '<< FALHA piso: ' || j::text end) || E'\n';

  -- 10) o saldo da L3a passa a valer sobre a quantidade nova: item 1 com 15 registradas e 6 empenhadas
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-9', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 9))));
  e9 := (j->>'id')::uuid; ok1 := (j->>'ok')::boolean;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-10', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  r := r || (case when ok1 and j->>'codigo' = 'LE030' then 'OK    com o acrescimo o empenho de 9 (6 + 9 = 15) passa e mais 1 e recusado pelo saldo (LE030): o saldo ja vale sobre a quantidade do aditivo' else '<< FALHA saldo com aditivo: ' || ok1::text || ' ' || j::text end) || E'\n';

  -- 11) cancelar o aditivo de quantidade: nao deixa o item abaixo do empenhado; depois do empenho cancelado, desfaz
  j := public.licitacao_aditivo_cancelar(x4, 'engano no termo');
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i1;
  select i.quantidade_registrada into q3 from public.licitacao_instrumento_itens i where i.id = i3;
  select count(*) into n from public.licitacao_instrumento_aditivos where id = x4 and situacao = 'ativo';
  r := r || (case when j->>'codigo' = 'LA044' and j->>'erro' like '%já tem 15 un empenhadas%' and q = 15 and q3 = 2 and n = 1 then 'OK    cancelar o acrescimo com 15 empenhadas e recusado dizendo 15 (LA044) e nada volta pela metade' else '<< FALHA cancelar acrescimo recusado: ' || j::text || ' ' || q || '/' || q3 end) || E'\n';
  j := public.licitacao_empenho_cancelar(e9, 'cancelado no teste');
  execute 'reset role';
  update public.licitacao_instrumento_itens set atualizado_em = atualizado_em - interval '1 hour' where instrumento_id = iid;
  select atualizado_em into ts_it from public.licitacao_instrumento_itens where id = i1;
  execute 'set local role authenticated';
  j := public.licitacao_aditivo_cancelar(x4, 'engano no termo', ts_x4);
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i1;
  select i.quantidade_registrada into q3 from public.licitacao_instrumento_itens i where i.id = i3;
  select count(*) into n from public.licitacao_instrumento_itens i where i.id in (i1, i3) and i.atualizado_em > ts_it;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and q = 10 and q3 = 5 and n = 2 and hist->>'acao' = 'aditivo_cancelado' and hist->>'texto' like 'cancelou o aditivo 4 "2º Termo Aditivo" (quantidade; engano no termo): %'
                  and hist->>'texto' like '%item 1: -5 un (15 → 10)%' and hist->>'texto' like '%item 3: +3 cj (2 → 5)%'
             then 'OK    cancelado o empenho que passava, o aditivo 4 se cancela: item 1 volta a 10 e o 3 a 5, carimbos renovados e o historico da ata diz item a item' else '<< FALHA cancelar aditivo de quantidade: ' || j::text || ' ' || q || '/' || q3 || '/' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';

  -- 12) cancelar um acrescimo que deixaria o item zerado (a quantidade foi mexida a mao depois do aditivo)
  j := public.licitacao_itens_gravar(iid2, jsonb_build_array(jsonb_build_object('id', i5, 'quantidade_registrada', 1)));
  j2 := public.licitacao_aditivo_cancelar(xc, 'teste do zero');
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i5;
  r := r || (case when (j->>'ok')::boolean and j2->>'codigo' = 'LA045' and q = 1 then 'OK    cancelar o acrescimo de 1 num item que ficou com 1 (daria zero) e recusado (LA045)' else '<< FALHA LA045: ' || j2::text || ' ' || q end) || E'\n';
  j := public.licitacao_itens_gravar(iid2, jsonb_build_array(jsonb_build_object('id', i5, 'quantidade_registrada', 6)));
  j2 := public.licitacao_aditivo_cancelar(xc, 'teste do zero');
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i5;
  r := r || (case when (j2->>'ok')::boolean and q = 5 then 'OK    com a quantidade de volta a 6 o cancelamento desfaz o acrescimo (6 - 1 = 5)' else '<< FALHA cancelar no contrato: ' || j2::text || ' ' || q end) || E'\n';

  -- 13) editar um aditivo: so identificacao, data de assinatura e observacao (o que o aditivo FEZ nao se edita)
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid2, 'tipo', 'prazo', 'vigencia_fim_nova', hoje + 20 + 365));
  xe := (j->>'id')::uuid; ts_xe := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean and (j->>'numero')::int = 2 and jsonb_array_length(j->'avisos') = 0 then 'OK    prazo num contrato prorrogavel nao avisa (numero 2: o 1 era o de quantidade, ja cancelado, e a numeracao nao se reaproveita)' else '<< FALHA prazo no contrato: ' || j::text end) || E'\n';
  j := public.licitacao_aditivo_gravar(xe, jsonb_build_object('identificacao', 'TA 02/2027', 'observacao', 'texto novo', 'data_assinatura', hoje - 3, 'tipo', 'quantidade', 'vigencia_fim_nova', hoje + 999,
        'itens', jsonb_build_array(jsonb_build_object('item_id', i5, 'variacao', 100))), ts_xe);
  select count(*) into n from public.licitacao_instrumento_aditivos where id = xe and identificacao = 'TA 02/2027' and observacao = 'texto novo' and data_assinatura = hoje - 3
     and tipo = 'prazo' and vigencia_fim_nova = hoje + 20 + 365 and jsonb_array_length(historico) = 2 and historico->1->>'acao' = 'editado' and jsonb_array_length(historico->1->'campos') = 3;
  select count(*) into n2 from public.licitacao_aditivo_itens where aditivo_id = xe;
  select i.quantidade_registrada into q from public.licitacao_instrumento_itens i where i.id = i5;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid2;
  r := r || (case when (j->>'ok')::boolean and n = 1 and n2 = 0 and q = 5 and hist->>'acao' = 'aditivo_editado' and hist->>'texto' = 'editou o aditivo 2: identificação, data de assinatura, observação'
             then 'OK    editar muda so identificacao, data e observacao (tipo, vigencia e itens enviados junto sao ignorados) e o historico da ata registra' else '<< FALHA editar aditivo: ' || j::text || ' ' || n || '/' || n2 || '/' || q || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_aditivo_gravar(xe, jsonb_build_object('identificacao', 'TA 02/2027', 'observacao', 'texto novo'), ts_xe);
  r := r || (case when (j->>'ok')::boolean and coalesce((j->>'sem_mudanca')::boolean, false) then 'OK    editar com os mesmos valores nao grava nada (sem_mudanca)' else '<< FALHA sem mudanca: ' || j::text end) || E'\n';
  v_cod := '';
  j := public.licitacao_aditivo_gravar(xe, jsonb_build_object('observacao', 'x'), ts_xe - interval '1 hour');
  v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_aditivo_gravar(x1, jsonb_build_object('observacao', 'x'));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(xe, jsonb_build_object('identificacao', repeat('y', 121)), ts_xe);
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(xe, jsonb_build_object('data_assinatura', hoje + 2), ts_xe);
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_gravar(gen_random_uuid(), jsonb_build_object('observacao', 'x'));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?');
  r := r || (case when v_cod = 'LA003/true LA041 LA012 LA014 LA002/true' then 'OK    recusados na edicao: carimbo velho (LA003 com "Ler de novo"), aditivo cancelado (LA041), texto longo (LA012), assinatura no futuro (LA014), aditivo que nao existe (LA002)' else '<< FALHA erros da edicao: ' || v_cod end) || E'\n';

  -- 14) a leitura da pagina da ata traz os aditivos (com as linhas dos de quantidade), sem dinheiro
  det := public.licitacao_instrumento_detalhe(iid);
  select count(*) into n from jsonb_array_elements(det->'aditivos') a where (a.value->>'numero')::int in (1, 2, 3, 4, 5);
  select jsonb_array_length(a.value->'linhas') into n2 from jsonb_array_elements(det->'aditivos') a where (a.value->>'numero')::int = 4;
  r := r || (case when jsonb_array_length(det->'aditivos') = 5 and n = 5 and n2 = 2 and (det->'aditivos'->0->>'numero')::int = 1 and (det->'aditivos'->4->>'numero')::int = 5
                  and jsonb_array_length(det->'aditivos'->0->'linhas') = 0 and (det->'aditivos')::text not like '%valor%'
                  and jsonb_array_length(det->'itens') = 4 and (det->>'ve_valores')::boolean
             then 'OK    o detalhe da ata traz os 5 aditivos em ordem de numero, as linhas do de quantidade (2), nenhum numero de dinheiro neles, e os itens e empenhos de sempre' else '<< FALHA detalhe: ' || jsonb_array_length(det->'aditivos') || '/' || n || '/' || coalesce(n2::text, '-') end) || E'\n';

  -- 15) quem pode: sem a aba Licitacoes ninguem registra, cancela nem le; ninguem escreve direto nas tabelas; a chave publica nao executa
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["rh"]'::jsonb where id = eu;
  execute 'set local role authenticated';
  v_cod := '';
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', fim0 + 50));
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_aditivo_cancelar(x5, 'sem acesso nenhum');
  v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  select count(*) into n from public.licitacao_instrumento_aditivos;
  select count(*) into n2 from public.licitacao_aditivo_itens;
  det := public.licitacao_instrumento_detalhe(iid);
  r := r || (case when trim(v_cod) = 'LA000 LA000' and n = 0 and n2 = 0 and jsonb_array_length(det->'aditivos') = 0 then 'OK    sem a aba Licitacoes: registrar e cancelar dizem LA000 e as duas tabelas e o detalhe vem vazios (a politica de leitura vale)' else '<< FALHA sem a aba: ' || v_cod || ' ' || n || '/' || n2 end) || E'\n';
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["licitacoes"]'::jsonb where id = eu;
  execute 'set local role authenticated';
  n := 0;
  begin insert into public.licitacao_instrumento_aditivos (instrumento_id, numero, tipo, vigencia_fim_anterior, vigencia_fim_nova) values (iid, 99, 'prazo', hoje, hoje + 1); exception when insufficient_privilege then n := n + 1; end;
  begin update public.licitacao_instrumento_aditivos set observacao = 'direto' where id = x5; exception when insufficient_privilege then n := n + 1; end;
  begin delete from public.licitacao_instrumento_aditivos where id = x5; exception when insufficient_privilege then n := n + 1; end;
  begin insert into public.licitacao_aditivo_itens (aditivo_id, item_id, variacao, quantidade_antes, quantidade_depois) values (x5, i1, 1, 10, 11); exception when insufficient_privilege then n := n + 1; end;
  begin update public.licitacao_aditivo_itens set variacao = 9 where aditivo_id = x5; exception when insufficient_privilege then n := n + 1; end;
  begin delete from public.licitacao_aditivo_itens where aditivo_id = x5; exception when insufficient_privilege then n := n + 1; end;
  select count(*) into n2 from pg_policies where schemaname = 'public' and tablename in ('licitacao_instrumento_aditivos', 'licitacao_aditivo_itens') and policyname = 'etapa17_le' and cmd = 'SELECT';
  select count(*) into q from pg_policies where schemaname = 'public' and tablename in ('licitacao_instrumento_aditivos', 'licitacao_aditivo_itens');
  select count(*) into q3 from pg_class where oid in ('public.licitacao_instrumento_aditivos'::regclass, 'public.licitacao_aditivo_itens'::regclass) and relrowsecurity;
  r := r || (case when n = 6 and n2 = 2 and q = 2 and q3 = 2
                  and not has_function_privilege('anon', 'public.licitacao_aditivo_gravar(uuid,jsonb,timestamptz)', 'execute') and not has_function_privilege('anon', 'public.licitacao_aditivo_cancelar(uuid,text,timestamptz)', 'execute')
                  and has_function_privilege('authenticated', 'public.licitacao_aditivo_gravar(uuid,jsonb,timestamptz)', 'execute') and has_function_privilege('authenticated', 'public.licitacao_aditivo_cancelar(uuid,text,timestamptz)', 'execute')
                  and not has_table_privilege('anon', 'public.licitacao_instrumento_aditivos', 'select') and not has_table_privilege('anon', 'public.licitacao_aditivo_itens', 'select')
             then 'OK    escrever direto nas duas tabelas e recusado (6 tentativas), so ha a politica de leitura (2 tabelas com RLS ligada), a chave publica nao executa as funcoes nem le as tabelas' else '<< FALHA acessos: ' || n || '/' || n2 || '/' || q || '/' || q3 end) || E'\n';

  -- 16) as amarras do banco (como dono): a ata com aditivo nao se apaga, o numero nao se repete, a vigencia do aditivo de prazo tem de crescer
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid3, 'tipo', 'prazo', 'vigencia_fim_nova', hoje + 100));
  ok1 := (j->>'ok')::boolean;
  execute 'reset role';
  n := 0;
  begin delete from public.licitacao_instrumentos where id = iid3; exception when foreign_key_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_aditivos (instrumento_id, numero, tipo, vigencia_fim_anterior, vigencia_fim_nova) values (iid3, 1, 'prazo', hoje, hoje + 1); exception when unique_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_aditivos (instrumento_id, numero, tipo, vigencia_fim_anterior, vigencia_fim_nova) values (iid3, 77, 'prazo', hoje + 5, hoje + 1); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_aditivos (instrumento_id, numero, tipo) values (iid3, 78, 'prazo'); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_aditivos (instrumento_id, numero, tipo) values (iid3, 79, 'valor'); exception when check_violation then n := n + 1; end;
  begin delete from public.licitacao_instrumento_itens where id = i1; exception when foreign_key_violation then n := n + 1; end;
  r := r || (case when ok1 and n = 6 then 'OK    amarras: ata com aditivo nao se apaga, o numero nao se repete na ata, aditivo de prazo exige as duas datas e a nova maior que a anterior, tipo so prazo ou quantidade, item com linha de aditivo nao se apaga' else '<< FALHA amarras: ' || ok1::text || ' ' || n end) || E'\n';
  execute 'set local role authenticated';

  -- 17) a carga: uma ata de 10 itens com 12 aditivos de prazo e 6 de quantidade (10 linhas cada)
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', 'CARGA ZZTESTE', 'empresa', 'ACN', 'vigencia_fim', hoje + 100));
  iidc := (j->>'id')::uuid;
  j := public.licitacao_itens_gravar(iidc, (select jsonb_agg(jsonb_build_object('numero', g::text, 'descricao', 'Item de carga ' || g, 'unidade', 'un', 'quantidade_registrada', 1000)) from generate_series(1, 10) g));
  for n in 1..12 loop
    j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iidc, 'tipo', 'prazo', 'vigencia_fim_nova', hoje + 100 + n * 30));
  end loop;
  for n in 1..6 loop
    j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iidc, 'tipo', 'quantidade', 'itens',
           (select jsonb_agg(jsonb_build_object('item_id', it.id, 'variacao', 1)) from public.licitacao_instrumento_itens it where it.instrumento_id = iidc)));
  end loop;
  select count(*) into n from public.licitacao_instrumento_aditivos where instrumento_id = iidc;
  select count(*) into n2 from public.licitacao_aditivo_itens l join public.licitacao_instrumento_aditivos a on a.id = l.aditivo_id where a.instrumento_id = iidc;
  t0 := clock_timestamp(); det := public.licitacao_instrumento_detalhe(iidc); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when n = 18 and n2 = 60 and jsonb_array_length(det->'aditivos') = 18 and ms < 150 then 'OK    a pagina de uma ata de 10 itens com 18 aditivos (60 linhas) em ' || round(ms) || ' ms' else '<< FALHA pagina carregada: ' || n || '/' || n2 || ' em ' || round(ms) || ' ms' end) || E'\n';
  t0 := clock_timestamp();
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iidc, 'tipo', 'quantidade', 'itens', (select jsonb_agg(jsonb_build_object('item_id', it.id, 'variacao', 1)) from public.licitacao_instrumento_itens it where it.instrumento_id = iidc)));
  ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when (j->>'ok')::boolean and (j->>'numero')::int = 19 and ms < 150 then 'OK    registrar o aditivo 19 de quantidade (10 linhas) numa ata carregada em ' || round(ms) || ' ms' else '<< FALHA aditivo na ata carregada: ' || round(ms) || ' ms ' || j::text end) || E'\n';
  t0 := clock_timestamp();
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iidc, 'tipo', 'prazo', 'vigencia_fim_nova', hoje + 100 + 13 * 30));
  ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when (j->>'ok')::boolean and ms < 150 then 'OK    registrar o aditivo 20 de prazo numa ata carregada em ' || round(ms) || ' ms' else '<< FALHA aditivo de prazo na ata carregada: ' || round(ms) || ' ms ' || j::text end) || E'\n';

  raise exception 'TESTE INSTRUMENTOS L4A%', E'\n' || r;
end $teste$;
