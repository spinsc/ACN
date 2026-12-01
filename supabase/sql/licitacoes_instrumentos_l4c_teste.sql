-- Teste de licitacoes_instrumentos_l4c.sql (01/12/2026): TUDO DESFEITO no fim (o relatorio volta na mensagem de erro "TESTE INSTRUMENTOS L4C").
-- Roda como a conta de teste ZZTESTE; o perfil, as abas e o "Ver valores" dela sao trocados por instantes (desfeito junto) para provar quem pode e quem nao pode.
-- Qualquer linha com "<< FALHA" e defeito. As licitacoes, atas, itens, empenhos, entregas, aditivos, notas e documentos usados sao criados aqui dentro e somem com o desfazer.
-- Dentro de UMA transacao o now() nao anda: o carimbo "velho" do teste e o carimbo da linha menos 1 dia (a funcao compara por igualdade).
-- A trava de linha da ata (select for update) e do proprio Postgres e nao se prova numa sessao so: o que se prova aqui e a CONTA sobre o estado real do banco, que e o que a trava protege.
do $teste$
declare
  r text := ''; n int; n2 int; n3 int; j jsonb; j2 jsonb; hist jsonb; det jsonb; txt text; v_cod text; t0 timestamptz; ms numeric; ts_x timestamptz;
  lv uuid; iid uuid; iid2 uuid; iid3 uuid; i1 uuid; i2 uuid; i5 uuid; e1 uuid; e2 uuid; e3 uuid; e9 uuid; g1 uuid; g2 uuid; ad1 uuid; ad2 uuid; nt1 uuid; nt2 uuid; nt3 uuid;
  d1 uuid; d2 uuid; d3 uuid; d4 uuid; d5 uuid; d6 uuid; d7 uuid; m1 uuid; m2 uuid; m3 uuid; v1 uuid; v2 uuid; x1 uuid;
  eu constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date; pref text; pref2 text; prefn text; prefc text; base jsonb; base2 jsonb; ok1 boolean := true;
begin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) values ('ZZTESTE PE 1/2026', 'ZZTESTE ORGAO', 'ZZTESTE portal', 'Vencida', 'ACN') returning id into lv;
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["licitacoes"]'::jsonb, ver_valores = true where id = eu;
  execute 'set local role authenticated';

  -- o preparo: uma ata ACN e um contrato Detech, itens, empenhos (um cancelado), entregas (uma cancelada), dois aditivos de prazo (o ultimo cancelado) e duas notas (uma cancelada)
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
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-9', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  e9 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje - 5, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 2))));
  g1 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje - 3, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  g2 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', hoje + 400));
  ad1 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_aditivo_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'prazo', 'vigencia_fim_nova', hoje + 500));
  ad2 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e1, 'numero', '1234', 'data_emissao', hoje - 10, 'valor_total', 5000.50));
  nt1 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e1, 'numero', '2001', 'data_emissao', hoje - 9, 'valor_total', 100));
  nt2 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_entrega_cancelar(g2, 'entrega de teste cancelada'); ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_empenho_cancelar(e9, 'empenho de teste cancelado'); ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_aditivo_cancelar(ad2, 'aditivo de teste cancelado'); ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_nota_cancelar(nt2, 'nota de teste cancelada'); ok1 := ok1 and (j->>'ok')::boolean;
  pref := 'privado:licitacoes/' || lv || '/instrumentos/' || iid || '/documentos/';
  pref2 := 'privado:licitacoes/' || lv || '/instrumentos/' || iid2 || '/documentos/';
  prefn := 'privado:licitacoes/' || lv || '/instrumentos/' || iid || '/notas/';
  base := jsonb_build_object('instrumento_id', iid, 'tipo', 'outro', 'titulo', 'Base', 'mostra_valores', false, 'arquivo', pref || '1700000000000_base.pdf');
  base2 := jsonb_build_object('instrumento_id', iid2, 'tipo', 'outro', 'titulo', 'Base 2', 'mostra_valores', false, 'arquivo', pref2 || '1700000000000_base2.pdf');
  select count(*) into n from public.licitacao_instrumento_documentos;
  r := r || (case when ok1 and iid is not null and iid2 is not null and e1 is not null and e3 is not null and g1 is not null and ad1 is not null and nt1 is not null and n = 0
             then 'OK    o preparo: uma ata ACN e um contrato Detech, empenhos (um cancelado), entregas (uma cancelada), aditivos (um cancelado) e notas (uma cancelada), sem nenhum documento'
             else '<< FALHA preparo: ' || ok1::text || ' ' || n end) || E'\n';

  -- 1) o primeiro documento: um oficio (nao mostra valores); tipo com maiuscula e espaco, titulo e observacao sem espaco, o nome do arquivo sai do caminho, o ID da pessoa, a ata diz o titulo
  j := public.licitacao_documento_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', ' Oficio ', 'titulo', '  Oficio 123  ', 'observacao', ' autoriza a compra ', 'mostra_valores', false,
        'arquivo', pref || '1700000000000_oficio-123.pdf'));
  d1 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and d1 is not null and jsonb_array_length(j->'avisos') = 0 then 'OK    o primeiro documento (um oficio) grava e nao avisa nada' else '<< FALHA documento 1: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_instrumento_documentos where id = d1 and instrumento_id = iid and tipo = 'oficio' and titulo = 'Oficio 123' and observacao = 'autoriza a compra' and not mostra_valores
     and arquivo = pref || '1700000000000_oficio-123.pdf' and arquivo_nome = 'oficio-123.pdf' and situacao = 'ativo' and jsonb_array_length(historico) = 1 and historico->0->>'acao' = 'anexado'
     and historico->0->>'texto' = 'anexou o documento' and criado_por_pessoa_id = eu and empenho_id is null and entrega_id is null and aditivo_id is null and nota_id is null;
  r := r || (case when n = 1 then 'OK    dados do documento: tipo em minuscula, titulo e observacao sem espaco, o nome do arquivo sai do caminho sem o prefixo de envio, historico com o anexo e o ID da pessoa, sem ligacao'
             else '<< FALHA dados do documento 1: ' || n end) || E'\n';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when hist->>'acao' = 'documento_anexado' and hist->>'texto' = 'anexou o documento «Oficio 123» (Ofício ou autorização)'
             then 'OK    o historico da ata diz o titulo e o tipo de um documento que nao mostra valores' else '<< FALHA historico do documento 1: ' || coalesce(hist::text, '-') end) || E'\n';

  -- 2) um tipo que sempre traz valor (ata ou contrato assinado) fica escondido mesmo que a tela mande "false"; a ata nao diz o titulo; o segundo documento do mesmo tipo avisa
  j := public.licitacao_documento_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'ata_contrato', 'titulo', 'Contrato R$ 99.999,00 assinado', 'mostra_valores', false,
        'arquivo', pref || '1700000000001_contrato.pdf', 'arquivo_nome', 'Contrato assinado.pdf'));
  d2 := (j->>'id')::uuid;
  select count(*) into n from public.licitacao_instrumento_documentos where id = d2 and mostra_valores and tipo = 'ata_contrato' and arquivo_nome = 'Contrato assinado.pdf';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and jsonb_array_length(j->'avisos') = 0 and n = 1 and hist->>'texto' = 'anexou um documento (Ata ou contrato assinado)' and hist::text !~ '99\.999'
             then 'OK    a ata ou contrato assinado fica marcada "mostra valores" mesmo com "false" na chamada, o nome dito pela tela vale e a ata nao diz o titulo (que tem valor)'
             else '<< FALHA ata assinada: ' || j::text || ' ' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_documento_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'ata_contrato', 'titulo', 'Contrato revisado', 'mostra_valores', true, 'arquivo', pref || '1700000000002_contrato2.pdf'));
  d3 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and d3 is not null and jsonb_array_length(j->'avisos') = 1 and j->'avisos'->0->>'codigo' = 'outra_ata_ativa' and j->'avisos'->0->>'texto' like '%cancele o antigo%'
             then 'OK    o segundo documento do tipo ata ou contrato assinado grava e avisa (outra_ata_ativa)' else '<< FALHA aviso da segunda ata: ' || j::text end) || E'\n';

  -- 3) a ligacao opcional: um empenho, uma entrega, um aditivo ou uma nota da MESMA ata (um so por documento)
  txt := '';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('titulo', 'NE-1 PDF', 'ligacao_tipo', 'empenho', 'ligacao_id', e1, 'arquivo', pref || '1700000000010_ne1.pdf'));
  d4 := (j->>'id')::uuid; ok1 := (j->>'ok')::boolean;
  select historico->(jsonb_array_length(historico) - 1)->>'texto' into v_cod from public.licitacao_instrumentos where id = iid; txt := txt || v_cod || ' | ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('titulo', 'Entrega 1', 'ligacao_tipo', 'entrega', 'ligacao_id', g1, 'arquivo', pref || '1700000000011_entrega1.pdf'));
  d5 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  select historico->(jsonb_array_length(historico) - 1)->>'texto' into v_cod from public.licitacao_instrumentos where id = iid; txt := txt || v_cod || ' | ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('titulo', 'Termo 1', 'ligacao_tipo', 'aditivo', 'ligacao_id', ad1, 'arquivo', pref || '1700000000012_termo1.pdf'));
  d6 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  select historico->(jsonb_array_length(historico) - 1)->>'texto' into v_cod from public.licitacao_instrumentos where id = iid; txt := txt || v_cod || ' | ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('titulo', 'NF 1234', 'ligacao_tipo', 'nota', 'ligacao_id', nt1, 'arquivo', pref || '1700000000013_nf1234.pdf'));
  d7 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  select historico->(jsonb_array_length(historico) - 1)->>'texto' into v_cod from public.licitacao_instrumentos where id = iid; txt := txt || v_cod;
  select count(*) into n from public.licitacao_instrumento_documentos
   where (id = d4 and empenho_id = e1 and num_nonnulls(empenho_id, entrega_id, aditivo_id, nota_id) = 1)
      or (id = d5 and entrega_id = g1 and num_nonnulls(empenho_id, entrega_id, aditivo_id, nota_id) = 1)
      or (id = d6 and aditivo_id = ad1 and num_nonnulls(empenho_id, entrega_id, aditivo_id, nota_id) = 1)
      or (id = d7 and nota_id = nt1 and num_nonnulls(empenho_id, entrega_id, aditivo_id, nota_id) = 1);
  r := r || (case when ok1 and n = 4 and txt = 'anexou o documento «NE-1 PDF» (Outro), ligado ao empenho NE-1 | anexou o documento «Entrega 1» (Outro), ligado à entrega 1 do empenho NE-1 | anexou o documento «Termo 1» (Outro), ligado ao aditivo 1 | anexou o documento «NF 1234» (Outro), ligado à nota 1234'
             then 'OK    ligar a um empenho, a uma entrega, a um aditivo e a uma nota da mesma ata: cada documento guarda UMA ligacao e a ata diz qual' else '<< FALHA ligacoes: ' || ok1::text || ' ' || n || ' ' || txt end) || E'\n';
  select count(*) into n from public.licitacao_instrumento_documentos;
  v_cod := '';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_tipo', 'empenho')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_id', e1)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_tipo', 'cliente', 'ligacao_id', e1)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_tipo', 'empenho', 'ligacao_id', e3)); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_tipo', 'empenho', 'ligacao_id', gen_random_uuid())); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base2 || jsonb_build_object('ligacao_tipo', 'entrega', 'ligacao_id', g1)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base2 || jsonb_build_object('ligacao_tipo', 'aditivo', 'ligacao_id', ad1)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base2 || jsonb_build_object('ligacao_tipo', 'nota', 'ligacao_id', nt1)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_tipo', 'empenho', 'ligacao_id', e9)); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_tipo', 'entrega', 'ligacao_id', g2)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_tipo', 'aditivo', 'ligacao_id', ad2)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_tipo', 'nota', 'ligacao_id', nt2)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('ligacao_tipo', 'empenho', 'ligacao_id', 'nao-e-um-codigo')); v_cod := v_cod || coalesce(j->>'codigo', '?');
  select count(*) into n2 from public.licitacao_instrumento_documentos;
  r := r || (case when v_cod = 'LD020 LD020 LD020 LD021/true LD021 LD021 LD021 LD021 LD022/true LD022 LD022 LD022 LD050' and n = n2
             then 'OK    ligacao recusada e nada gravado: tipo sem registro, registro sem tipo e tipo que nao existe (LD020 x3), registro de OUTRA ata ou que nao existe (LD021 x5, com "Ler de novo"), registro cancelado (LD022 x4, empenho com "Ler de novo") e codigo ilegivel (LD050)'
             else '<< FALHA ligacao recusada: ' || v_cod || ' ' || n || '/' || n2 end) || E'\n';

  -- 4) o que o banco recusa ao anexar (nada fica gravado)
  select count(*) into n from public.licitacao_instrumento_documentos;
  v_cod := '';
  j := public.licitacao_documento_gravar(null, base - 'tipo'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('tipo', 'carta')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base - 'titulo'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('titulo', '   ')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('titulo', repeat('t', 121))); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('observacao', repeat('x', 2001))); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base - 'arquivo'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('arquivo', pref2 || '1700000000000_x.pdf')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('arquivo', pref || 'a..b.pdf')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('arquivo', pref || 'meu arquivo.pdf')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('arquivo', pref)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('arquivo', 'privado:outra/pasta/a.pdf')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('arquivo_nome', repeat('n', 201))); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('mostra_valores', 'talvez')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base - 'instrumento_id'); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('instrumento_id', gen_random_uuid())); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?');
  select count(*) into n2 from public.licitacao_instrumento_documentos;
  r := r || (case when v_cod = 'LD012 LD012 LD010 LD010 LD011 LD013 LD024 LD023 LD023 LD023 LD023 LD023 LD014 LD050 LD001/true LD001/true' and n = n2
             then 'OK    recusados e nada gravado: sem tipo ou tipo que nao existe (LD012 x2), sem titulo ou so espaco (LD010 x2), titulo e observacao longos (LD011, LD013), sem arquivo (LD024), arquivo da pasta de outra ata, com .., com espaco, so o prefixo ou em outra pasta (LD023 x5), nome de arquivo longo (LD014), marca ilegivel (LD050), ata que nao existe ou nao dita (LD001 x2, com "Ler de novo")'
             else '<< FALHA recusas: ' || v_cod || ' ' || n || '/' || n2 end) || E'\n';

  -- 5) editar: so o que vem na chave muda; a ata do documento nunca muda; sem mudanca nao grava; carimbo velho e recusado; o arquivo nao se troca
  select atualizado_em into ts_x from public.licitacao_instrumento_documentos where id = d1;
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('titulo', 'Oficio 123 revisado', 'observacao', 'nova observacao', 'ligacao_tipo', 'empenho', 'ligacao_id', e2, 'instrumento_id', iid2), ts_x);
  select count(*) into n from public.licitacao_instrumento_documentos where id = d1 and titulo = 'Oficio 123 revisado' and observacao = 'nova observacao' and empenho_id = e2 and instrumento_id = iid
     and jsonb_array_length(historico) = 2 and historico->1->>'acao' = 'editado' and jsonb_array_length(historico->1->'campos') = 3 and arquivo_nome = 'oficio-123.pdf';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and n = 1 and hist->>'acao' = 'documento_editado' and hist->>'texto' = 'editou o documento «Oficio 123» (Ofício ou autorização): título, observação, ligado ao empenho NE-2'
             then 'OK    editar muda so o que veio (a ata mandada junto e ignorada), historico do documento com os campos e o da ata com a frase' else '<< FALHA editar documento: ' || j::text || ' ' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('titulo', 'Oficio 123 revisado', 'observacao', 'nova observacao', 'ligacao_tipo', 'empenho', 'ligacao_id', e2));
  select count(*) into n from public.licitacao_instrumento_documentos where id = d1 and jsonb_array_length(historico) = 2;
  r := r || (case when (j->>'ok')::boolean and coalesce((j->>'sem_mudanca')::boolean, false) and n = 1 then 'OK    editar com os mesmos valores nao grava nada (sem_mudanca)' else '<< FALHA sem mudanca: ' || j::text end) || E'\n';
  select atualizado_em into ts_x from public.licitacao_instrumento_documentos where id = d1;
  v_cod := '';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('observacao', 'x'), ts_x - interval '1 day'); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_documento_gravar(gen_random_uuid(), jsonb_build_object('observacao', 'x')); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('tipo', 'zzz')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('titulo', '')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('arquivo', pref || '1700000000099_novo.pdf')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('arquivo_nome', 'novo.pdf')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('ligacao_tipo', 'empenho')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('ligacao_tipo', 'empenho', 'ligacao_id', e3)); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('mostra_valores', 'sim')); v_cod := v_cod || coalesce(j->>'codigo', '?');
  r := r || (case when v_cod = 'LD003/true LD002/true LD012 LD010 LD026 LD026 LD020 LD021/true LD050'
             then 'OK    recusados na edicao: carimbo velho (LD003 com "Ler de novo"), documento que nao existe (LD002), tipo errado, titulo apagado, trocar o arquivo ou o nome dele (LD026 x2), ligacao pela metade, registro de outra ata e marca ilegivel'
             else '<< FALHA erros da edicao: ' || v_cod end) || E'\n';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('ligacao_tipo', null, 'ligacao_id', null));
  select count(*) into n from public.licitacao_instrumento_documentos where id = d1 and empenho_id is null and entrega_id is null and aditivo_id is null and nota_id is null;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and n = 1 and hist->>'texto' = 'editou o documento «Oficio 123 revisado» (Ofício ou autorização): ligação retirada' then 'OK    mandar a ligacao vazia tira a ligacao do documento' else '<< FALHA tirar ligacao: ' || j::text || ' ' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';
  -- mudar o tipo para um que traz valor esconde o documento e a ata deixa de dizer o titulo
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('tipo', 'garantia'));
  select count(*) into n from public.licitacao_instrumento_documentos where id = d1 and tipo = 'garantia' and mostra_valores;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and n = 1 and hist->>'texto' = 'editou um documento (Ofício ou autorização): tipo, marca "mostra valores"' and hist::text !~ 'Oficio 123'
             then 'OK    mudar o tipo para garantia contratual marca "mostra valores" sozinho e a ata passa a nao dizer o titulo' else '<< FALHA mudar tipo: ' || j::text || ' ' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_documento_gravar(d1, jsonb_build_object('tipo', 'oficio', 'mostra_valores', false));
  select count(*) into n from public.licitacao_instrumento_documentos where id = d1 and tipo = 'oficio' and not mostra_valores;
  r := r || (case when (j->>'ok')::boolean and n = 1 then 'OK    voltar para um tipo que nao traz valor e desmarcar a marca (quem ve valores) funciona' else '<< FALHA desmarcar: ' || j::text || ' ' || n end) || E'\n';

  -- 6) cancelar: motivo de 5 letras, nada se apaga, o documento cancelado nao se cancela de novo nem se edita
  select atualizado_em into ts_x from public.licitacao_instrumento_documentos where id = d4;
  v_cod := '';
  j := public.licitacao_documento_cancelar(d4, 'abc'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_cancelar(d4, 'motivo valido', ts_x - interval '1 day'); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_documento_cancelar(gen_random_uuid(), 'motivo valido'); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?');
  select count(*) into n from public.licitacao_instrumento_documentos where id = d4 and situacao = 'ativo';
  r := r || (case when v_cod = 'LD040 LD003/true LD002/true' and n = 1 then 'OK    recusados: motivo curto (LD040), carimbo velho (LD003) e documento que nao existe (LD002); nada mudou' else '<< FALHA cancelar recusado: ' || v_cod || ' ' || n end) || E'\n';
  j := public.licitacao_documento_cancelar(d4, 'enviado por engano', ts_x);
  select count(*) into n from public.licitacao_instrumento_documentos where id = d4 and situacao = 'cancelado' and motivo_cancelamento = 'enviado por engano' and cancelado_em is not null and jsonb_array_length(historico) = 2 and historico->1->>'acao' = 'cancelado'
     and arquivo = pref || '1700000000010_ne1.pdf';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and n = 1 and hist->>'acao' = 'documento_cancelado' and hist->>'texto' = 'cancelou o documento «NE-1 PDF» (Outro) (enviado por engano)'
             then 'OK    cancelar deixa a linha e o arquivo, o motivo, quem e quando; a ata diz qual documento e o motivo' else '<< FALHA cancelar documento: ' || j::text || ' ' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_documento_cancelar(d4, 'de novo outra vez'); j2 := public.licitacao_documento_gravar(d4, jsonb_build_object('observacao', 'tentando editar'));
  r := r || (case when j->>'codigo' = 'LD041' and j2->>'codigo' = 'LD004' and (j2->>'reler')::boolean then 'OK    documento cancelado nao se cancela de novo (LD041) nem se edita (LD004)' else '<< FALHA documento cancelado: ' || j::text || ' ' || j2::text end) || E'\n';
  j := public.licitacao_documento_cancelar(d3, 'segunda ata cancelada');
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when (j->>'ok')::boolean and hist->>'texto' = 'cancelou um documento (Ata ou contrato assinado) (segunda ata cancelada)' and hist::text !~ 'Contrato revisado'
             then 'OK    cancelar um documento que mostra valores: a ata diz o tipo e o motivo, sem o titulo' else '<< FALHA cancelar documento com valor: ' || j::text || ' ' || coalesce(hist::text, '-') end) || E'\n';

  -- 7) documento ligado NAO impede cancelar o registro a que ele se liga (so as notas e as entregas impedem, como na L4b)
  j := public.licitacao_empenho_cancelar(e2, 'cancelar com documento ligado');
  select count(*) into n from public.licitacao_instrumento_documentos where id = d1 and situacao = 'ativo' and empenho_id is null;
  j2 := public.licitacao_documento_gravar(null, base || jsonb_build_object('titulo', 'Liga ao e2', 'ligacao_tipo', 'entrega', 'ligacao_id', g1, 'arquivo', pref || '1700000000020_liga.pdf'));
  x1 := (j2->>'id')::uuid;
  j2 := public.licitacao_entrega_cancelar(g1, 'cancelar com documento ligado');
  select count(*) into n2 from public.licitacao_instrumento_documentos where id in (d5, x1) and entrega_id = g1 and situacao = 'ativo';
  r := r || (case when (j->>'ok')::boolean and (j2->>'ok')::boolean and n2 = 2 then 'OK    o empenho e a entrega cancelam mesmo com documento ligado (o documento fica ligado e ativo)' else '<< FALHA cancelar com documento: ' || j::text || ' ' || j2::text || ' ' || n || '/' || n2 end) || E'\n';

  -- 8) sem "Ver valores": nao ve os documentos que mostram valores, so ve o numero deles, nao anexa nem mexe neles; o documento escondido "nao existe" para ele
  j := public.licitacao_documento_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'nota_empenho', 'titulo', 'NE assinada', 'arquivo', pref || '1700000000030_ne.pdf'));
  m1 := (j->>'id')::uuid; ok1 := (j->>'ok')::boolean;
  j := public.licitacao_documento_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'outro', 'titulo', 'Planilha de precos', 'mostra_valores', true, 'arquivo', pref || '1700000000031_planilha.pdf'));
  m2 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_documento_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'comprovante_entrega', 'titulo', 'Recebimento', 'mostra_valores', false, 'arquivo', pref || '1700000000032_recebimento.pdf'));
  v1 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  j := public.licitacao_documento_gravar(null, jsonb_build_object('instrumento_id', iid, 'tipo', 'oficio', 'titulo', 'Oficio de abertura', 'mostra_valores', false, 'arquivo', pref || '1700000000033_abertura.pdf'));
  v2 := (j->>'id')::uuid; ok1 := ok1 and (j->>'ok')::boolean;
  execute 'reset role';
  select count(*) into n from public.licitacao_instrumento_documentos where instrumento_id = iid and mostra_valores and situacao = 'ativo';
  select count(*) into n2 from public.licitacao_instrumento_documentos where instrumento_id = iid and not mostra_valores;
  update public.auth_usuarios set ver_valores = false where id = eu;
  execute 'set local role authenticated';
  select count(*) into n3 from public.licitacao_instrumento_documentos where instrumento_id = iid;
  det := public.licitacao_instrumento_detalhe(iid);
  r := r || (case when ok1 and n > 0 and n3 = n2 and jsonb_array_length(det->'documentos') = n2 and (det->>'documentos_ocultos')::int = n and not (det->>'ve_valores')::boolean
                  and not exists (select 1 from jsonb_array_elements(det->'documentos') x where (x.value->>'mostra_valores')::boolean)
             then 'OK    sem "Ver valores": a leitura da tabela e o detalhe trazem so os ' || n2 || ' documentos que nao mostram valores e o detalhe diz que ' || n || ' ficam ocultos (so o numero)'
             else '<< FALHA leitura sem Ver valores: ' || ok1::text || ' ' || n || '/' || n2 || '/' || n3 || ' ' || jsonb_array_length(det->'documentos') || ' ' || coalesce(det->>'documentos_ocultos', '-') end) || E'\n';
  v_cod := '';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('tipo', 'ata_contrato', 'titulo', 'Tentando a ata')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('mostra_valores', true, 'titulo', 'Tentando mostrar valores')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(null, base || jsonb_build_object('titulo', 'Sem valores', 'arquivo', pref || '1700000000040_semvalores.pdf')); v_cod := v_cod || coalesce(j->>'codigo', 'ok') || ' ';
  j := public.licitacao_documento_gravar(v1, jsonb_build_object('tipo', 'garantia')); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(v1, jsonb_build_object('mostra_valores', true)); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_gravar(m1, jsonb_build_object('observacao', 'x')); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_documento_cancelar(m2, 'motivo valido'); v_cod := v_cod || coalesce(j->>'codigo', '?') || '/' || coalesce(j->>'reler', '?') || ' ';
  j := public.licitacao_documento_gravar(v2, jsonb_build_object('observacao', 'editado sem ver valores')); v_cod := v_cod || coalesce(j->>'codigo', 'ok') || ' ';
  j := public.licitacao_documento_cancelar(v2, 'cancelado sem ver valores'); v_cod := v_cod || coalesce(j->>'codigo', 'ok');
  execute 'reset role';
  select count(*) into n2 from public.licitacao_instrumento_documentos where instrumento_id = iid and mostra_valores and situacao = 'ativo';
  select count(*) into n3 from public.licitacao_instrumento_documentos where id in (m1, m2) and situacao = 'ativo' and observacao is null;
  execute 'set local role authenticated';
  r := r || (case when v_cod = 'LD031 LD031 ok LD031 LD031 LD002/true LD002/true ok ok' and n2 = n and n3 = 2
             then 'OK    sem "Ver valores": nao anexa ata, empenho, aditivo ou garantia nem marca "mostra valores" (LD031), nao muda o tipo de um documento visivel para um desses (LD031), nao ve, edita nem cancela o escondido (LD002), e anexa, edita e cancela os que nao mostram valores'
             else '<< FALHA sem Ver valores: ' || v_cod || ' ' || n || '/' || n2 || '/' || n3 end) || E'\n';
  -- as notas: o PDF e o XML tambem somem para quem nao ve valores e ele nao os anexa nem retira
  j := public.licitacao_nota_gravar(nt1, jsonb_build_object('pdf_arquivo', prefn || '1700000000000_pdf_x.pdf'));
  j2 := public.licitacao_nota_gravar(nt1, jsonb_build_object('xml_nome', 'x.xml'));
  v_cod := coalesce(j->>'codigo', '?') || ' ' || coalesce(j2->>'codigo', '?');
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', e1, 'numero', '3003', 'data_emissao', hoje - 3));
  nt3 := (j->>'id')::uuid;
  det := public.licitacao_instrumento_detalhe(iid);
  select count(*) into n from public.licitacao_notas_valores;
  r := r || (case when v_cod = 'LN031 LN031' and (j->>'ok')::boolean and nt3 is not null and det->'notas'::text is not null and (det->'notas')::text !~ 'pdf_arquivo' and (det->'notas')::text !~ 'xml_arquivo' and n = 0
             then 'OK    sem "Ver valores": anexar ou retirar o PDF e o XML da nota e recusado (LN031 x2), a nota sem arquivo grava e o detalhe traz as notas sem nenhuma chave de arquivo' else '<< FALHA arquivos da nota sem valores: ' || v_cod || ' ' || n end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set ver_valores = true where id = eu; execute 'set local role authenticated';

  -- 9) o PDF e o XML das notas moram na tabela do dinheiro: com "Ver valores" anexa, troca e retira como antes; a nota que nasceu sem valor ganha a linha da tabela quando alguem anexa um arquivo
  j := public.licitacao_nota_gravar(nt1, jsonb_build_object('pdf_arquivo', prefn || '1700000000000_pdf_nota-1234.pdf', 'xml_arquivo', prefn || '1700000000001_xml_nota-1234.xml'));
  execute 'reset role';
  select count(*) into n from public.licitacao_notas_valores where nota_id = nt1 and pdf_arquivo = prefn || '1700000000000_pdf_nota-1234.pdf' and pdf_nome = 'nota-1234.pdf'
     and xml_arquivo = prefn || '1700000000001_xml_nota-1234.xml' and xml_nome = 'nota-1234.xml' and valor_total = 5000.50;
  select count(*) into n2 from information_schema.columns where table_schema = 'public' and table_name = 'licitacao_notas' and column_name in ('pdf_arquivo', 'pdf_nome', 'xml_arquivo', 'xml_nome');
  select count(*) into n3 from information_schema.columns where table_schema = 'public' and table_name = 'licitacao_notas_valores' and column_name in ('pdf_arquivo', 'pdf_nome', 'xml_arquivo', 'xml_nome');
  execute 'set local role authenticated';
  det := public.licitacao_instrumento_detalhe(iid);
  select count(*) into ms from jsonb_array_elements(det->'notas') x where x.value->>'id' = nt1::text and x.value->>'pdf_nome' = 'nota-1234.pdf' and x.value->>'xml_nome' = 'nota-1234.xml';
  r := r || (case when (j->>'ok')::boolean and n = 1 and n2 = 0 and n3 = 4 and ms = 1
             then 'OK    com "Ver valores" o PDF e o XML da nota gravam na tabela do dinheiro (o nome sai do caminho), a tabela da nota nao tem mais as quatro colunas e o detalhe traz os arquivos' else '<< FALHA arquivos da nota: ' || j::text || ' ' || n || '/' || n2 || '/' || n3 || '/' || ms end) || E'\n';
  j := public.licitacao_nota_gravar(nt1, jsonb_build_object('pdf_arquivo', prefn || '1700000000009_pdf_novo.pdf', 'xml_arquivo', null));
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  execute 'reset role';
  select count(*) into n from public.licitacao_notas_valores where nota_id = nt1 and pdf_nome = 'novo.pdf' and xml_arquivo is null and xml_nome is null and valor_total = 5000.50;
  execute 'set local role authenticated';
  r := r || (case when (j->>'ok')::boolean and n = 1 and hist->>'texto' = 'editou a nota 1234: PDF, XML retirado' then 'OK    trocar o PDF e retirar o XML: o nome sai junto, o valor da nota fica e a ata diz "PDF, XML retirado"' else '<< FALHA trocar arquivos: ' || j::text || ' ' || n || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_nota_gravar(nt3, jsonb_build_object('pdf_arquivo', prefn || '1700000000050_pdf_nota-3003.pdf'));
  execute 'reset role';
  select count(*) into n from public.licitacao_notas_valores where nota_id = nt3 and pdf_nome = 'nota-3003.pdf' and valor_total is null and valor_pago is null;
  execute 'set local role authenticated';
  j2 := public.licitacao_nota_gravar(nt1, jsonb_build_object('pdf_arquivo', 'privado:licitacoes/' || lv || '/instrumentos/' || iid2 || '/notas/1700000000000_pdf_x.pdf'));
  r := r || (case when (j->>'ok')::boolean and n = 1 and j2->>'codigo' = 'LN024' then 'OK    a nota lancada sem valor ganha a linha da tabela do dinheiro (so com o arquivo) e o arquivo de outra ata continua recusado (LN024)' else '<< FALHA nota sem valor: ' || j::text || ' ' || n || ' ' || j2::text end) || E'\n';

  -- 10) quem pode: sem a aba Licitacoes ninguem anexa, cancela nem le; ninguem escreve direto na tabela; a chave publica nao executa
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["rh"]'::jsonb where id = eu;
  execute 'set local role authenticated';
  v_cod := '';
  j := public.licitacao_documento_gravar(null, base); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  j := public.licitacao_documento_cancelar(v1, 'sem acesso nenhum'); v_cod := v_cod || coalesce(j->>'codigo', '?') || ' ';
  select count(*) into n from public.licitacao_instrumento_documentos;
  det := public.licitacao_instrumento_detalhe(iid);
  r := r || (case when trim(v_cod) = 'LD000 LD000' and n = 0 and jsonb_array_length(det->'documentos') = 0 and (det->>'documentos_ocultos')::int = 0
             then 'OK    sem a aba Licitacoes: anexar e cancelar dizem LD000 e a tabela, o detalhe e o numero de ocultos vem vazios (a politica de leitura vale)' else '<< FALHA sem a aba: ' || v_cod || ' ' || n || ' ' || coalesce(det->>'documentos_ocultos', '-') end) || E'\n';
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["licitacoes"]'::jsonb where id = eu;
  execute 'set local role authenticated';
  n := 0;
  begin insert into public.licitacao_instrumento_documentos (instrumento_id, tipo, titulo, arquivo, arquivo_nome) values (iid, 'outro', 'direto', 'privado:x', 'x'); exception when insufficient_privilege then n := n + 1; end;
  begin update public.licitacao_instrumento_documentos set titulo = 'direto' where id = d1; exception when insufficient_privilege then n := n + 1; end;
  begin delete from public.licitacao_instrumento_documentos where id = d1; exception when insufficient_privilege then n := n + 1; end;
  select count(*) into n2 from pg_policies where schemaname = 'public' and tablename = 'licitacao_instrumento_documentos' and cmd = 'SELECT' and policyname = 'etapa17_le';
  select count(*) into n3 from pg_policies where schemaname = 'public' and tablename = 'licitacao_instrumento_documentos';
  r := r || (case when n = 3 and n2 = 1 and n3 = 1
                  and (select relrowsecurity from pg_class where oid = 'public.licitacao_instrumento_documentos'::regclass)
                  and not has_function_privilege('anon', 'public.licitacao_documento_gravar(uuid,jsonb,timestamptz)', 'execute') and not has_function_privilege('anon', 'public.licitacao_documento_cancelar(uuid,text,timestamptz)', 'execute')
                  and not has_function_privilege('anon', 'public.licitacao_documentos_ocultos(uuid)', 'execute')
                  and has_function_privilege('authenticated', 'public.licitacao_documento_gravar(uuid,jsonb,timestamptz)', 'execute') and has_function_privilege('authenticated', 'public.licitacao_documento_cancelar(uuid,text,timestamptz)', 'execute')
                  and has_function_privilege('authenticated', 'public.licitacao_documentos_ocultos(uuid)', 'execute')
                  and not has_function_privilege('authenticated', 'public.licitacao_documento_tipo_rotulo(text)', 'execute') and not has_function_privilege('anon', 'public.licitacao_documento_tipo_rotulo(text)', 'execute')
                  and not has_table_privilege('anon', 'public.licitacao_instrumento_documentos', 'select')
             then 'OK    escrever direto na tabela e recusado (3 tentativas), so ha a politica de leitura (RLS ligada), a chave publica nao executa as funcoes nem le a tabela e a funcao interna do nome do tipo nao e de ninguem de fora' else '<< FALHA acessos: ' || n || '/' || n2 || '/' || n3 end) || E'\n';

  -- 11) as amarras do banco (como dono)
  execute 'reset role';
  n := 0;
  begin insert into public.licitacao_instrumento_documentos (instrumento_id, tipo, titulo, arquivo, arquivo_nome, empenho_id, nota_id) values (iid, 'outro', 'duas ligacoes', 'privado:x', 'x', e1, nt1); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_documentos (instrumento_id, tipo, titulo, arquivo, arquivo_nome, mostra_valores) values (iid, 'ata_contrato', 'ata sem marca', 'privado:x', 'x', false); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_documentos (instrumento_id, tipo, titulo, arquivo, arquivo_nome, situacao) values (iid, 'outro', 'cancelado sem motivo', 'privado:x', 'x', 'cancelado'); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_documentos (instrumento_id, tipo, titulo, arquivo, arquivo_nome) values (iid, 'carta', 'tipo que nao existe', 'privado:x', 'x'); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_documentos (instrumento_id, tipo, titulo, arquivo, arquivo_nome) values (iid, 'outro', '   ', 'privado:x', 'x'); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_documentos (instrumento_id, tipo, titulo, arquivo, arquivo_nome) values (iid, 'outro', 'sem nome do arquivo', 'privado:x', ''); exception when check_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_documentos (instrumento_id, tipo, titulo, arquivo, arquivo_nome) values (iid, 'outro', 'sem arquivo', null, 'x'); exception when not_null_violation then n := n + 1; end;
  begin insert into public.licitacao_instrumento_documentos (instrumento_id, tipo, titulo, arquivo, arquivo_nome, situacao) values (iid, 'outro', 'situacao ruim', 'privado:x', 'x', 'apagado'); exception when check_violation then n := n + 1; end;
  begin delete from public.licitacao_instrumentos where id = iid; exception when foreign_key_violation then n := n + 1; end;
  select count(*) into n2 from pg_constraint where conrelid = 'public.licitacao_instrumento_documentos'::regclass and contype = 'f' and confdeltype = 'r';
  select count(*) into n3 from public.licitacao_instrumento_documentos where tipo in ('ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia') and not mostra_valores;
  r := r || (case when n = 9 and n2 = 5 and n3 = 0
             then 'OK    amarras: duas ligacoes, ata sem a marca, cancelado sem motivo, tipo que nao existe, titulo em branco, nome de arquivo vazio, sem arquivo e situacao ruim sao recusados; a ata com documento nao se apaga; as cinco chaves (ata, empenho, entrega, aditivo, nota) sao "restrict"; nenhum documento de tipo com valor ficou sem a marca'
             else '<< FALHA amarras: ' || n || '/' || n2 || '/' || n3 end) || E'\n';
  execute 'set local role authenticated';

  -- 12) a carga: uma ata com 150 documentos (metade mostra valores); a leitura da ata fica rapida e quem nao ve valores ve 75 e ouve falar de 75 escondidos
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'CARGA ZZTESTE', 'empresa', 'ACN', 'vigencia_fim', hoje + 100));
  iid3 := (j->>'id')::uuid;
  prefc := 'privado:licitacoes/' || lv || '/instrumentos/' || iid3 || '/documentos/';
  n := 0;
  for k in 1..150 loop
    j := public.licitacao_documento_gravar(null, jsonb_build_object('instrumento_id', iid3, 'tipo', 'outro', 'titulo', 'Documento ' || k, 'mostra_valores', (k % 2 = 0),
          'arquivo', prefc || '17000000' || lpad(k::text, 5, '0') || '_doc.pdf'));
    if (j->>'ok')::boolean then n := n + 1; end if;
  end loop;
  t0 := clock_timestamp();
  det := public.licitacao_instrumento_detalhe(iid3);
  ms := extract(epoch from clock_timestamp() - t0) * 1000;
  execute 'reset role'; update public.auth_usuarios set ver_valores = false where id = eu; execute 'set local role authenticated';
  t0 := clock_timestamp();
  j := public.licitacao_instrumento_detalhe(iid3);
  r := r || (case when n = 150 and jsonb_array_length(det->'documentos') = 150 and ms < 500 and jsonb_array_length(j->'documentos') = 75 and (j->>'documentos_ocultos')::int = 75 and extract(epoch from clock_timestamp() - t0) * 1000 < 500
             then 'OK    carga: 150 documentos anexados, o detalhe da ata com eles leu em ' || round(ms) || ' ms e, sem "Ver valores", a pessoa ve 75 e a tela diz 75 ocultos'
             else '<< FALHA carga: ' || n || ' ' || jsonb_array_length(det->'documentos') || ' ' || round(ms) || 'ms ' || jsonb_array_length(j->'documentos') || ' ' || coalesce(j->>'documentos_ocultos', '-') end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set ver_valores = true where id = eu; execute 'set local role authenticated';

  -- 13) o historico nunca leva numero de dinheiro nem o titulo de um documento que mostra valores
  select count(*) into n from public.licitacao_instrumentos i, jsonb_array_elements(i.historico) h
   where i.id = iid and h.value->>'acao' like 'documento_%' and h.value->>'texto' ~ '(R\$|99\.999|5000|[0-9]+,[0-9]{2}|Planilha de precos|NE assinada|Contrato revisado|Tentando)';
  select count(*) into n2 from public.licitacao_instrumentos i, jsonb_array_elements(i.historico) h where i.id = iid and h.value->>'acao' like 'documento_%';
  r := r || (case when n = 0 and n2 >= 15 then 'OK    nenhuma das ' || n2 || ' linhas de documento no historico da ata tem numero de dinheiro nem o titulo de um documento que mostra valores' else '<< FALHA historico da ata: ' || n || '/' || n2 end) || E'\n';
  select count(*) into n from public.licitacao_instrumento_documentos, jsonb_array_elements(historico) h where instrumento_id = iid and h.value->>'texto' ~ '(R\$|99\.999|5000|[0-9]+,[0-9]{2})';
  r := r || (case when n = 0 then 'OK    o historico de cada documento tambem nao tem dinheiro' else '<< FALHA dinheiro no historico dos documentos: ' || n end) || E'\n';

  raise exception 'TESTE INSTRUMENTOS L4C%', E'\n' || r;
end
$teste$;
