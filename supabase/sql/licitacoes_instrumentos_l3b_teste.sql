-- Teste de licitacoes_instrumentos_l3b.sql (30/11/2026): TUDO DESFEITO no fim (o relatorio volta na mensagem de erro "TESTE INSTRUMENTOS L3B").
-- Roda como a conta de teste ZZTESTE; o perfil, as abas e o "Ver valores" dela sao trocados por instantes (desfeito junto) para provar quem pode e quem nao pode.
-- Qualquer linha com "<< FALHA" e defeito. As licitacoes, atas, empenhos e entregas usados sao criados aqui dentro e somem com o desfazer.
-- O Calendario e provado com pessoas REAIS do banco (uma do perfil Licitacoes e uma de outro perfil, que so recebe o aviso se for o responsavel da ata): nada delas e gravado, so lido.
-- A trava de linha do instrumento (select for update) e do proprio Postgres e nao se prova numa sessao so: o que se prova aqui e a CONTA sobre o estado real do banco, que e o que a trava
-- protege (duas telas com o mesmo "falta entregar" antigo: a segunda a gravar e recusada dizendo o que falta de verdade).
do $teste$
declare
  r text := ''; n int; n2 int; j jsonb; val numeric; txt text; ts_ins timestamptz; ts_ins2 timestamptz; t0 timestamptz; ms numeric; hist jsonb;
  lv uuid; iid uuid; iid2 uuid; iidc uuid; i1 uuid; i2 uuid; i3 uuid; i4 uuid; e1 uuid; e2 uuid; e3 uuid; e4 uuid; e5 uuid; e6 uuid; e7 uuid; e8 uuid; e9 uuid; ec uuid;
  g1 uuid; g2 uuid; g3 uuid; g4 uuid; ge2 uuid; ge4 uuid; ge7 uuid; ts_g1 timestamptz; ts_g2 timestamptz; ts_e1 timestamptz; ts_x timestamptz;
  u_lic uuid; u_resp uuid; u_resp_nome text; u_chk uuid; v_tab text;
  eu constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) values ('ZZTESTE PE 1/2026', 'ZZTESTE ORGAO', 'ZZTESTE portal', 'Vencida', 'ACN') returning id into lv;
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["licitacoes"]'::jsonb, ver_valores = true where id = eu;
  select id into u_lic from public.auth_usuarios where coalesce(ativo, false) and lower(email) not like '%@teste.acn.invalid' and perfil in ('Licitações', 'Gerente de Licitações') order by id limit 1;
  select id, nome into u_resp, u_resp_nome from public.auth_usuarios
   where coalesce(ativo, false) and lower(email) not like '%@teste.acn.invalid' and perfil not in ('Licitações', 'Gerente de Licitações') and auth_id is not null order by id limit 1;
  r := r || (case when u_lic is not null and u_resp is not null then 'OK    achei uma pessoa real do perfil Licitacoes e outra de outro perfil para provar quem recebe o aviso (so leitura)' else '<< FALHA nao achei as duas pessoas reais do teste do Calendario' end) || E'\n';
  execute 'set local role authenticated';

  -- a ata, os itens e os empenhos (as datas limite escolhidas cobrem todos os casos do Calendario)
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', 'PE 1/2026', 'empresa', 'ACN', 'vigencia_inicio', hoje - 30, 'vigencia_fim', hoje + 300,
        'orgao_gerenciador', 'SENASP', 'esfera', 'federal', 'aceita_adesao', true));
  iid := (j->>'id')::uuid;
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'CT 7/2026', 'empresa', 'Detech', 'vigencia_fim', hoje + 20));
  iid2 := (j->>'id')::uuid;
  j := public.licitacao_itens_gravar(iid2, jsonb_build_array(jsonb_build_object('numero', '1', 'descricao', 'Servico mensal', 'unidade', 'mes', 'quantidade_registrada', 5)));
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(
        jsonb_build_object('numero', '1', 'descricao', 'Carreta UTV', 'unidade', 'un', 'quantidade_registrada', 10, 'valor_unitario', 1000.5),
        jsonb_build_object('numero', '2', 'descricao', 'Carreta ATV', 'unidade', 'un', 'quantidade_registrada', 20, 'valor_unitario', 800),
        jsonb_build_object('numero', '3', 'descricao', 'Kit de pecas', 'unidade', 'cj', 'quantidade_registrada', 5),
        jsonb_build_object('numero', '4', 'descricao', 'Item do calendario', 'unidade', 'un', 'quantidade_registrada', 50)));
  select id into i1 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '1';
  select id into i2 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '2';
  select id into i3 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '3';
  select id into i4 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '4';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-1', 'forma', 'gerenciador', 'data_emissao', hoje - 10, 'recebida_em', hoje - 8, 'prazo_dias', 30,
        'prazo_unidade', 'corridos', 'data_limite', hoje + 22, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 6), jsonb_build_object('item_id', i3, 'quantidade', 2))));
  e1 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-2', 'forma', 'participante', 'orgao', 'PMSC', 'recebida_em', hoje - 3, 'data_limite', hoje + 5,
        'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 8))));
  e2 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-3', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 3))));
  e3 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-4', 'forma', 'gerenciador', 'recebida_em', hoje - 20, 'data_limite', hoje - 6,
        'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 2))));
  e4 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-5', 'forma', 'gerenciador', 'data_limite', hoje + 10, 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  e5 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-6', 'forma', 'gerenciador', 'data_limite', hoje + 30, 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  e6 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-7', 'forma', 'gerenciador', 'data_limite', hoje + 4, 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  e7 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-8', 'forma', 'gerenciador', 'data_limite', hoje + 3, 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  e8 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-9', 'forma', 'gerenciador', 'recebida_em', hoje - 40, 'data_limite', hoje - 20,
        'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  e9 := (j->>'id')::uuid;
  select count(*) into n from public.licitacao_empenhos where instrumento_id = iid and situacao = 'ativo';
  r := r || (case when n = 9 and e1 is not null and e9 is not null and iid2 is not null then 'OK    o preparo: uma ata com 4 itens e 9 empenhos, e um contrato' else '<< FALHA preparo: ' || n end) || E'\n';
  select atualizado_em into ts_ins from public.licitacao_instrumentos where id = iid;

  -- 1) a primeira entrega (parcial): 4 das 6 carretas do empenho
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje - 2, 'quem_recebeu', '  Sgt. Silva ', 'observacao', 'primeira leva',
        'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 4))));
  g1 := (j->>'id')::uuid; ts_g1 := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean and g1 is not null and (j->>'numero')::int = 1 and jsonb_array_length(j->'avisos') = 0 and not (j->>'completa')::boolean
             then 'OK    a primeira entrega (4 de 6 carretas) grava: numero 1, sem avisos, empenho ainda nao completo' else '<< FALHA 1a entrega: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_entregas where id = g1 and instrumento_id = iid and empenho_id = e1 and numero = 1 and situacao = 'ativa' and quem_recebeu = 'Sgt. Silva'
     and observacao = 'primeira leva' and data_entrega = hoje - 2 and jsonb_array_length(historico) = 1 and historico->0->>'acao' = 'criada' and criado_por_pessoa_id = eu;
  r := r || (case when n = 1 then 'OK    dados da entrega: quem recebeu sem espaco, historico com a criacao e o ID da pessoa' else '<< FALHA dados da entrega' end) || E'\n';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when hist->>'acao' = 'entrega_registrada' and hist->>'texto' like '%entrega 1 do empenho NE-1%' and hist->>'texto' not like '%1000%' and hist->>'texto' not like '%R$%'
             then 'OK    o historico da ata registra a entrega, sem numero de dinheiro' else '<< FALHA historico da entrega: ' || coalesce(hist::text, '-') end) || E'\n';
  select atualizado_em into ts_ins2 from public.licitacao_instrumentos where id = iid;
  r := r || (case when ts_ins2 = ts_ins then 'OK    registrar a entrega nao mexe no carimbo de edicao dos dados da ata' else '<< FALHA o carimbo da ata mudou' end) || E'\n';

  -- 2) passou do que falta entregar: recusa e diz quanto falta; nada fica gravado
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje - 1, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 3))));
  select count(*) into n from public.licitacao_entregas where empenho_id = e1;
  select count(*) into n2 from public.licitacao_entrega_itens gi join public.licitacao_entregas g on g.id = gi.entrega_id where g.empenho_id = e1;
  r := r || (case when j->>'codigo' = 'LG030' and j->>'erro' like '%você entrega 3 un e faltam 2 un%' and n = 1 and n2 = 1
             then 'OK    entrega que passa do que falta e recusada dizendo "faltam 2" e nao deixa nada gravado (a tela mostrava 6)' else '<< FALHA estouro: ' || n || '/' || n2 || ' ' || j::text end) || E'\n';

  -- 3) a segunda entrega leva dois itens: o que sobra do primeiro e metade do segundo
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje - 1, 'quem_recebeu', 'Cb. Souza',
        'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 2), jsonb_build_object('item_id', i3, 'quantidade', 1))));
  g2 := (j->>'id')::uuid; ts_g2 := (j->>'atualizado_em')::timestamptz;
  select count(*) into n from public.licitacao_entrega_itens where entrega_id = g2;
  r := r || (case when (j->>'ok')::boolean and (j->>'numero')::int = 2 and not (j->>'completa')::boolean and n = 2
             then 'OK    a segunda entrega leva dois itens (2 carretas e 1 de 2 kits): numero 2, o kit ainda falta' else '<< FALHA 2a entrega: ' || n || ' ' || j::text end) || E'\n';

  -- 4) o que a entrega exige (nenhuma recusa deixa entrega ou linha para tras)
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LG010' then 'OK    entrega sem data recusada' else '<< FALHA sem data: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje + 1, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LG011' then 'OK    entrega com data de amanha recusada (registra-se no dia em que acontece)' else '<< FALHA data futura: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', '1999-12-31', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LG012' then 'OK    entrega com ano de antes de 2000 recusada' else '<< FALHA ano antigo: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje));
  r := r || (case when j->>'codigo' = 'LG013' then 'OK    entrega sem lista de itens recusada' else '<< FALHA sem itens: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje, 'itens', '[]'::jsonb));
  r := r || (case when j->>'codigo' = 'LG013' then 'OK    entrega com lista de itens vazia recusada' else '<< FALHA lista vazia: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LG014' then 'OK    item que nao esta no empenho recusado' else '<< FALHA item de fora: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 0))));
  r := r || (case when j->>'codigo' = 'LG015' then 'OK    quantidade zero recusada' else '<< FALHA quantidade zero: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1), jsonb_build_object('item_id', i2, 'quantidade', 2))));
  r := r || (case when j->>'codigo' = 'LG016' then 'OK    o mesmo item duas vezes na entrega recusado' else '<< FALHA item repetido: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje, 'itens', (select jsonb_agg(jsonb_build_object('item_id', gen_random_uuid(), 'quantidade', 1)) from generate_series(1, 301))));
  r := r || (case when j->>'codigo' = 'LG019' then 'OK    entrega com mais de 300 itens recusada' else '<< FALHA itens demais: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', gen_random_uuid(), 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LG002' and coalesce((j->>'reler')::boolean, false) then 'OK    empenho que nao existe pede para reler' else '<< FALHA empenho inexistente: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LG002' then 'OK    entrega sem dizer o empenho recusada' else '<< FALHA sem empenho: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', 'nao-e-data', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LG021' then 'OK    data ilegivel recusada com mensagem' else '<< FALHA data ilegivel: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 'abc'))));
  r := r || (case when j->>'codigo' = 'LG021' then 'OK    quantidade ilegivel recusada com mensagem' else '<< FALHA quantidade ilegivel: ' || j::text end) || E'\n';
  select atualizado_em into ts_x from public.licitacao_empenhos where id = e8;
  j := public.licitacao_empenho_cancelar(e8, 'empenho lancado por engano', ts_x);
  r := r || (case when (j->>'ok')::boolean then 'OK    o empenho sem entrega se cancela normalmente (NE-8)' else '<< FALHA cancelar empenho sem entrega: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e8, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LG005' then 'OK    empenho cancelado nao recebe entrega' else '<< FALHA entrega em empenho cancelado: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_entregas where empenho_id in (e2, e8);
  select count(*) into n2 from public.licitacao_entrega_itens gi join public.licitacao_entregas g on g.id = gi.entrega_id where g.empenho_id in (e2, e8);
  r := r || (case when n = 0 and n2 = 0 then 'OK    nenhuma recusa deixou entrega nem linha para tras' else '<< FALHA ficaram ' || n || ' entregas e ' || n2 || ' linhas' end) || E'\n';

  -- 5) avisos: so avisam, e a entrega grava
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje - 4, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  ge2 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and (j->'avisos') @> '[{"codigo":"antes_do_empenho"}]'::jsonb and not ((j->'avisos') @> '[{"codigo":"depois_do_prazo"}]'::jsonb)
             then 'OK    entrega de ANTES do dia em que recebemos o empenho: grava e avisa' else '<< FALHA aviso antes do empenho: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e4, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  ge4 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and (j->'avisos') @> '[{"codigo":"depois_do_prazo"}]'::jsonb and j->'avisos'->0->>'texto' like '%6 dias de atraso%'
             then 'OK    entrega DEPOIS da data limite: grava e avisa "6 dias de atraso"' else '<< FALHA aviso depois do prazo: ' || j::text end) || E'\n';

  -- 6) alterar a entrega: trava de edicao, quantidades, historico, sem mudanca
  j := public.licitacao_entrega_gravar(g2, jsonb_build_object('observacao', 'x'), ts_g2 - interval '1 second');
  r := r || (case when j->>'codigo' = 'LG003' and coalesce((j->>'reler')::boolean, false) then 'OK    quem abriu a entrega antes de outra pessoa mexer e avisado (nao grava por cima)' else '<< FALHA trava: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(g2, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 2), jsonb_build_object('item_id', i3, 'quantidade', 3))), ts_g2);
  select quantidade into val from public.licitacao_entrega_itens where entrega_id = g2 and item_id = i3;
  r := r || (case when j->>'codigo' = 'LG030' and j->>'erro' like '%você entrega 3 cj e faltam 2 cj%' and val = 1 then 'OK    subir o kit de 1 para 3 passa do que falta (2) e e recusado, sem mexer na linha' else '<< FALHA subir alem do que falta: ' || coalesce(val::text, '-') || ' ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(g2, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 2), jsonb_build_object('item_id', i3, 'quantidade', 2))), ts_g2);
  ts_g2 := (j->>'atualizado_em')::timestamptz;
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_entregas where id = g2;
  r := r || (case when (j->>'ok')::boolean and coalesce((j->>'completa')::boolean, false) and hist->>'acao' = 'editada' and (hist->'itens')::text like '%1 → 2 cj%'
             then 'OK    subir o kit de 1 para 2 (o que faltava) grava, o historico diz "1 → 2" e o empenho fica COMPLETO' else '<< FALHA 1 para 2: ' || j::text || ' ' || coalesce(hist::text, '-') end) || E'\n';
  j := public.licitacao_entrega_gravar(g2, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 2), jsonb_build_object('item_id', i3, 'quantidade', 1))), ts_g2);
  ts_g2 := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean and not coalesce((j->>'completa')::boolean, true) then 'OK    descer o kit de 2 para 1 grava e o empenho volta a faltar' else '<< FALHA 2 para 1: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(g2, jsonb_build_object('observacao', 'conferido', 'quem_recebeu', 'Cb. Souza Jr'), ts_g2);
  ts_g2 := (j->>'atualizado_em')::timestamptz;
  select historico into hist from public.licitacao_entregas where id = g2;
  r := r || (case when (j->>'ok')::boolean and (hist->(jsonb_array_length(hist) - 1)->'campos') @> '["observação","quem recebeu"]'::jsonb then 'OK    editar so o cabecalho grava e o historico diz quais campos' else '<< FALHA cabecalho: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(g2, jsonb_build_object('observacao', 'conferido', 'quem_recebeu', 'Cb. Souza Jr'), ts_g2);
  r := r || (case when (j->>'ok')::boolean and coalesce((j->>'sem_mudanca')::boolean, false) and (j->>'atualizado_em')::timestamptz = ts_g2 then 'OK    gravar sem mudar nada nao mexe na linha nem no historico' else '<< FALHA sem mudanca: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(g2, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 2))), ts_g2);
  select count(*) into n from public.licitacao_entrega_itens where entrega_id = g2;
  r := r || (case when j->>'codigo' = 'LG017' and n = 2 then 'OK    tirar uma linha da entrega e recusado (nada se apaga: cancela e registra de novo)' else '<< FALHA tirar linha: ' || n || ' ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(g1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 4), jsonb_build_object('item_id', i3, 'quantidade', 1))), ts_g1);
  ts_g1 := (j->>'atualizado_em')::timestamptz;
  select count(*) into n from public.licitacao_entrega_itens where entrega_id = g1;
  r := r || (case when (j->>'ok')::boolean and n = 2 and coalesce((j->>'completa')::boolean, false) then 'OK    um item novo entra numa entrega existente (e o empenho fica completo: 6 carretas e 2 kits)' else '<< FALHA item novo na entrega: ' || n || ' ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(g1, jsonb_build_object('data_entrega', hoje + 3), ts_g1);
  r := r || (case when j->>'codigo' = 'LG011' then 'OK    mudar a data para o futuro e recusado tambem na edicao' else '<< FALHA data futura na edicao: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(gen_random_uuid(), jsonb_build_object('observacao', 'x'));
  r := r || (case when j->>'codigo' = 'LG002' and coalesce((j->>'reler')::boolean, false) then 'OK    editar a entrega que nao existe pede para reler' else '<< FALHA editar inexistente: ' || j::text end) || E'\n';

  -- 7) cancelar a entrega: o que ela tinha entregue volta a faltar; nada se apaga; o numero nao se reaproveita
  -- (NE-1 aqui: entrega 1 = 4 carretas + 1 kit; entrega 2 = 2 carretas + 1 kit; o empenho pede 6 carretas e 2 kits)
  j := public.licitacao_entrega_cancelar(g2, 'erro', ts_g2);
  r := r || (case when j->>'codigo' = 'LG040' then 'OK    cancelar com motivo de menos de 5 letras e recusado' else '<< FALHA motivo curto: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_cancelar(g2, 'lancada por engano', ts_g2 - interval '1 second');
  r := r || (case when j->>'codigo' = 'LG003' and coalesce((j->>'reler')::boolean, false) then 'OK    cancelar com a tela antiga pede para reler' else '<< FALHA cancelar tela antiga: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_cancelar(g2, 'lancada por engano', ts_g2);
  select count(*) into n from public.licitacao_entregas where id = g2 and situacao = 'cancelada' and motivo_cancelamento = 'lancada por engano' and cancelado_em is not null and cancelado_por_nome is not null
     and (historico->(jsonb_array_length(historico) - 1))->>'acao' = 'cancelada';
  r := r || (case when (j->>'ok')::boolean and n = 1 then 'OK    entrega cancelada: fica na tabela com motivo, quem e quando (nada se apaga)' else '<< FALHA cancelar: ' || j::text end) || E'\n';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when hist->>'acao' = 'entrega_cancelada' and hist->>'texto' like '%entrega 2 do empenho NE-1%' and hist->>'texto' like '%voltou a faltar%' then 'OK    o historico da ata registra o cancelamento da entrega' else '<< FALHA historico do cancelamento: ' || coalesce(hist::text, '-') end) || E'\n';
  execute 'reset role';
  n := public.licitacao_empenho_itens_a_entregar(e1);
  execute 'set local role authenticated';
  r := r || (case when n = 2 then 'OK    com a entrega 2 cancelada, o que ela levou volta a faltar: os dois itens do NE-1 (2 carretas e 1 kit) voltam a ter o que entregar' else '<< FALHA itens a entregar apos cancelar: ' || n end) || E'\n';
  j := public.licitacao_entrega_cancelar(g2, 'cancelando de novo', null);
  r := r || (case when j->>'codigo' = 'LG041' then 'OK    cancelar duas vezes e recusado' else '<< FALHA cancelar de novo: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(g2, jsonb_build_object('observacao', 'reabrindo'));
  r := r || (case when j->>'codigo' = 'LG004' then 'OK    entrega cancelada nao se altera' else '<< FALHA editar cancelada: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_cancelar(gen_random_uuid(), 'nao existe nenhuma', null);
  r := r || (case when j->>'codigo' = 'LG002' and coalesce((j->>'reler')::boolean, false) then 'OK    cancelar a entrega que nao existe pede para reler' else '<< FALHA cancelar inexistente: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 2))));
  g3 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and (j->>'numero')::int = 3 and not (j->>'completa')::boolean then 'OK    a entrega nova depois de uma cancelada e a 3 (o numero 2 nao se reaproveita) e ainda falta 1 kit' else '<< FALHA numeracao: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e1, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i3, 'quantidade', 1))));
  g4 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and (j->>'numero')::int = 4 and coalesce((j->>'completa')::boolean, false) then 'OK    a entrega 4 leva o ultimo kit e o empenho fica completo' else '<< FALHA entrega completa: ' || j::text end) || E'\n';

  -- 8) o empenho conhece as entregas: nao pede menos do que ja foi entregue e nao se cancela com entrega ativa
  -- (NE-1 aqui: entregue 6 de 6 carretas e 2 de 2 kits)
  select atualizado_em into ts_e1 from public.licitacao_empenhos where id = e1;
  -- (o empenho tem duas linhas: quem edita manda sempre as duas, porque tirar uma linha e recusado)
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5), jsonb_build_object('item_id', i3, 'quantidade', 2))), ts_e1);
  r := r || (case when j->>'codigo' = 'LE043' and j->>'erro' like '%já teve 6 un entregues%' then 'OK    baixar o empenho para 5 carretas, com 6 ja entregues, e recusado (LE043)' else '<< FALHA baixar abaixo do entregue: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 6), jsonb_build_object('item_id', i3, 'quantidade', 1))), ts_e1);
  r := r || (case when j->>'codigo' = 'LE043' and j->>'erro' like '%já teve 2 cj entregues%' then 'OK    o mesmo para o kit (1 abaixo dos 2 entregues)' else '<< FALHA baixar o kit: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 6), jsonb_build_object('item_id', i3, 'quantidade', 2))), ts_e1);
  r := r || (case when (j->>'ok')::boolean and coalesce((j->>'sem_mudanca')::boolean, false) then 'OK    mandar as mesmas quantidades nao muda nada e nao e recusado' else '<< FALHA mesmas quantidades: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 7), jsonb_build_object('item_id', i3, 'quantidade', 2))), ts_e1);
  ts_e1 := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean then 'OK    subir o empenho para 7 carretas (dentro do saldo da ata) grava' else '<< FALHA subir o empenho: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 6), jsonb_build_object('item_id', i3, 'quantidade', 2))), ts_e1);
  ts_e1 := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean then 'OK    baixar de volta para 6, que e exatamente o ja entregue, e aceito' else '<< FALHA baixar ate o entregue: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_cancelar(e1, 'cancelando com entrega', null);
  select count(*) into n from public.licitacao_empenhos where id = e1 and situacao = 'ativo';
  r := r || (case when j->>'codigo' = 'LE042' and coalesce((j->>'reler')::boolean, false) and n = 1 and j->>'erro' like '%NE-1%entrega registrada%' then 'OK    cancelar o empenho que tem entrega ativa e recusado (LE042), dizendo para cancelar as entregas antes' else '<< FALHA cancelar com entrega: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_cancelar(g1, 'refazendo a entrega toda', null);
  j := public.licitacao_entrega_cancelar(g3, 'refazendo a entrega toda', null);
  j := public.licitacao_entrega_cancelar(g4, 'refazendo a entrega toda', null);
  j := public.licitacao_empenho_cancelar(e1, 'empenho refeito no orgao', null);
  select count(*) into n from public.licitacao_empenhos where id = e1 and situacao = 'cancelado';
  select count(*) into n2 from public.licitacao_entregas where empenho_id = e1 and situacao = 'cancelada';
  r := r || (case when (j->>'ok')::boolean and n = 1 and n2 = 4 then 'OK    com as 4 entregas canceladas (cada uma com o seu motivo) o empenho se cancela' else '<< FALHA cancelar depois das entregas: ' || n || '/' || n2 || ' ' || j::text end) || E'\n';

  -- 9) uma entrega que completa o empenho (NE-7) e a leitura da pagina do instrumento
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e7, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  ge7 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and coalesce((j->>'completa')::boolean, false) and jsonb_array_length(j->'avisos') = 0 then 'OK    a entrega que leva tudo do NE-7 diz que o empenho ficou completo' else '<< FALHA entrega completa do NE-7: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_detalhe(iid);
  select string_agg(g.value->>'numero', ',' order by g.ord) into txt from jsonb_array_elements(j->'empenhos') e, jsonb_array_elements(e.value->'entregas') with ordinality as g(value, ord) where e.value->>'numero_ne' = 'NE-1';
  select count(*) into n from jsonb_array_elements(j->'empenhos') e, jsonb_array_elements(e.value->'entregas') g where e.value->>'numero_ne' = 'NE-2' and jsonb_array_length(g.value->'linhas') = 1 and g.value->>'situacao' = 'ativa';
  select count(*) into n2 from jsonb_array_elements(j->'empenhos') e, jsonb_array_elements(e.value->'entregas') g where e.value->>'numero_ne' = 'NE-1' and g.value->>'situacao' = 'cancelada';
  r := r || (case when jsonb_array_length(j->'empenhos') = 9 and txt = '1,2,3,4' and n = 1 and n2 = 4 then 'OK    a leitura da pagina traz as entregas de cada empenho, em ordem de numero, com as linhas e a situacao' else '<< FALHA leitura das entregas: ' || coalesce(txt, '-') || ' ' || n || '/' || n2 end) || E'\n';
  r := r || (case when not exists (select 1 from jsonb_array_elements(j->'empenhos') e, jsonb_array_elements(e.value->'entregas') g where g.value::text like '%valor_unitario%')
             then 'OK    as entregas nao carregam dinheiro nenhum' else '<< FALHA dinheiro na entrega' end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set ver_valores = false where id = eu; execute 'set local role authenticated';
  j := public.licitacao_instrumento_detalhe(iid);
  select count(*) into n from jsonb_array_elements(j->'empenhos') e, jsonb_array_elements(e.value->'entregas') g where e.value->>'numero_ne' in ('NE-1', 'NE-2');
  r := r || (case when n = 5 then 'OK    sem "Ver valores" a pessoa ve as mesmas entregas (quantidade nao e dinheiro)' else '<< FALHA entregas sem Ver valores: ' || n end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set ver_valores = true where id = eu; execute 'set local role authenticated';

  -- 10) o resumo por instrumento: 7 empenhos ativos (NE-1 e NE-8 cancelados), 6 com entrega em aberto (so o NE-7 esta completo), 2 atrasados (NE-4 e NE-9), o prazo mais antigo e o do NE-9
  select count(*) into n from public.licitacao_instrumentos_saldos() s where s.instrumento_id = iid and s.empenhos = 7 and s.entregas_abertas = 6 and s.entregas_atrasadas = 2 and s.proxima_entrega = hoje - 20;
  r := r || (case when n = 1 then 'OK    o resumo da ata: 7 empenhos, 6 com entrega em aberto, 2 atrasados e o prazo mais antigo e o de 20 dias atras' else '<< FALHA resumo das entregas' end) || E'\n';
  select count(*) into n from public.licitacao_instrumentos_saldos() s where s.instrumento_id = iid2 and s.entregas_abertas = 0 and s.entregas_atrasadas = 0 and s.proxima_entrega is null;
  r := r || (case when n = 1 then 'OK    o resumo do contrato sem empenho: nenhuma entrega em aberto e sem prazo' else '<< FALHA resumo do contrato' end) || E'\n';

  -- 11) Calendario: o evento de cada empenho ativo com data limite (como dono do banco: as funcoes do Calendario nao sao chamadas de fora)
  execute 'reset role';
  select count(*) into n from public.calendario_eventos_contratos(hoje - 30, hoje + 40) c where c.fonte = 'contrato_entrega' and c.ref_id like iid::text || '#%';
  r := r || (case when n = 6 then 'OK    seis eventos de entrega: NE-2, 4, 5, 6, 7 e 9 (o cancelado, o sem data e o NE-1 cancelado nao aparecem)' else '<< FALHA eventos de entrega: ' || n end) || E'\n';
  select count(*) into n from public.calendario_eventos_contratos(hoje - 30, hoje + 40) c where c.ref_id = iid::text || '#' || e7::text and c.concluido and not c.alerta and c.dia = hoje + 4
     and c.detalhe like '%tudo entregue%' and c.aba_destino = 'licitacoes' and c.perfis @> array['Licitações'] and c.titulo = 'Entrega do empenho NE-7 — ata PE 1/2026';
  r := r || (case when n = 1 then 'OK    o evento do empenho todo entregue vem como concluido, sem alerta no proprio evento, na aba Licitacoes' else '<< FALHA evento concluido' end) || E'\n';
  select count(*) into n from public.calendario_eventos_contratos(hoje - 30, hoje + 40) c where c.ref_id = iid::text || '#' || e2::text and not c.concluido and not c.alerta and c.dia = hoje + 5
     and c.detalhe = 'PMSC · falta entregar 1 item' and c.titulo = 'Entrega do empenho NE-2 — ata PE 1/2026' and (c.extra->>'numero_ne') = 'NE-2' and (c.extra->>'empenho_id')::uuid = e2;
  r := r || (case when n = 1 then 'OK    o evento do empenho em aberto: orgao, "falta entregar 1 item" e o codigo do empenho no extra' else '<< FALHA evento em aberto' end) || E'\n';
  select count(*) into n from public.calendario_eventos_contratos(hoje, hoje + 7) c where c.fonte = 'contrato_entrega' and c.ref_id like iid::text || '#%';
  r := r || (case when n = 2 then 'OK    a janela de datas filtra: de hoje a 7 dias so o NE-2 (dia 5) e o NE-7 (dia 4)' else '<< FALHA janela de datas: ' || n end) || E'\n';
  select count(*) into n from public.calendario_eventos_contratos(hoje, hoje + 30) c where c.fonte = 'contrato_vigencia' and c.ref_id = iid2::text;
  r := r || (case when n = 1 then 'OK    o fim da vigencia continua vindo no mesmo calendario (nada do que existia foi tirado)' else '<< FALHA vigencia sumiu: ' || n end) || E'\n';
  select count(*) into n from public.calendario_eventos_base(hoje - 30, hoje + 40) c where c.fonte = 'contrato_entrega' and c.ref_id like iid::text || '#%';
  r := r || (case when n = 6 then 'OK    a base do Calendario (a que a tela e a rotina leem) inclui os seis eventos' else '<< FALHA base do calendario: ' || n end) || E'\n';

  -- 12) o aviso: dois degraus (15 e 5 dias antes), so enquanto falta entregar, ate 15 dias de atraso, ao perfil Licitacoes (nunca a conta de teste)
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_entrega' and a.ref_id like iid::text || '#%';
  r := r || (case when n = 3 then 'OK    a pessoa do perfil Licitacoes recebe 3 avisos de entrega: NE-2 (dia 5), NE-4 (atrasado) e NE-5 (dia 10); NE-6 (30 dias), NE-9 (20 de atraso) e NE-7 (completo) ficam de fora' else '<< FALHA avisos da pessoa de Licitacoes: ' || n end) || E'\n';
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = eu and a.fonte = 'contrato_entrega';
  r := r || (case when n = 0 then 'OK    a conta de teste nunca recebe aviso' else '<< FALHA a conta de teste recebeu aviso: ' || n end) || E'\n';
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid::text || '#' || e2::text || '#5' and a.dia = hoje + 5 and a.dias_atraso = -5
     and a.titulo = 'Entrega do empenho NE-2' and a.aba_destino = 'licitacoes' and a.texto_pronto like '%daqui a 5 dias%' and a.texto_pronto like '%Falta entregar 1 item%';
  r := r || (case when n = 1 then 'OK    o aviso do NE-2 e do degrau "5 dias" (chave #5), com o texto "daqui a 5 dias"' else '<< FALHA aviso do NE-2' end) || E'\n';
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid::text || '#' || e5::text || '#15' and a.dia = hoje + 10 and a.dias_atraso = -10 and a.texto_pronto like '%daqui a 10 dias%';
  r := r || (case when n = 1 then 'OK    o aviso do NE-5 (faltam 10 dias) e do degrau "15 dias" (chave #15)' else '<< FALHA aviso do NE-5' end) || E'\n';
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid::text || '#' || e4::text || '#5' and a.dia = hoje - 6 and a.dias_atraso = 6
     and a.texto_pronto like '%entrega atrasada%há 6 dias%';
  r := r || (case when n = 1 then 'OK    o aviso do NE-4 diz que a entrega esta atrasada ha 6 dias' else '<< FALHA aviso do atrasado' end) || E'\n';
  execute 'set local role authenticated';
  j := public.licitacao_entrega_cancelar(ge7, 'entrega lancada no empenho errado', null);
  execute 'reset role';
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_entrega' and a.ref_id like iid::text || '#%';
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid::text || '#' || e7::text || '#5';
  r := r || (case when (j->>'ok')::boolean and n = 4 and n2 = 1 then 'OK    cancelar a entrega que completava o NE-7 faz o aviso dele nascer (4 avisos agora)' else '<< FALHA aviso apos cancelar entrega: ' || n || '/' || n2 || ' ' || j::text end) || E'\n';
  update public.licitacao_instrumentos set responsavel_nome = u_resp_nome where id = iid;
  select responsavel_nome_pessoa_id into u_chk from public.licitacao_instrumentos where id = iid;
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_resp and a.fonte = 'contrato_entrega' and a.ref_id like iid::text || '#%';
  r := r || (case when u_chk = u_resp and n = 4 then 'OK    o responsavel da ata (de qualquer perfil) recebe os mesmos 4 avisos' else '<< FALHA aviso do responsavel: ' || coalesce(u_chk::text, '-') || ' ' || n end) || E'\n';
  update public.licitacao_instrumentos set responsavel_nome = null, responsavel_nome_pessoa_id = null where id = iid;
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_resp and a.fonte = 'contrato_entrega' and a.ref_id like iid::text || '#%';
  r := r || (case when n = 0 then 'OK    sem o responsavel, quem nao e de Licitacoes deixa de receber' else '<< FALHA aviso sem responsavel: ' || n end) || E'\n';
  update public.licitacao_empenhos set data_limite = hoje + 6 where id = e5;
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid::text || '#' || e5::text || '#15';
  update public.licitacao_empenhos set data_limite = hoje + 5 where id = e5;
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid::text || '#' || e5::text || '#5';
  r := r || (case when n = 1 and n2 = 1 then 'OK    a virada dos degraus: faltando 6 dias a chave e #15, faltando 5 passa a #5 (quem marcou "Ja cuidei" no primeiro volta a ser avisado)' else '<< FALHA virada dos degraus: ' || n || '/' || n2 end) || E'\n';
  update public.licitacao_empenhos set data_limite = hoje + 10 where id = e5;

  -- 13) quem ve o evento na tela do Calendario: so o perfil Licitacoes (ou o responsavel)
  update public.auth_usuarios set perfil = 'Licitações' where id = eu;
  execute 'set local role authenticated';
  select count(*) into n from public.calendario_eventos(hoje - 30, hoje + 40, false, null) c where c.fonte = 'contrato_entrega' and c.ref_id like iid::text || '#%';
  r := r || (case when n = 6 then 'OK    a pessoa do perfil Licitacoes ve os 6 eventos de entrega na tela do Calendario' else '<< FALHA calendario do perfil Licitacoes: ' || n end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set perfil = 'Almoxarifado' where id = eu; execute 'set local role authenticated';
  select count(*) into n from public.calendario_eventos(hoje - 30, hoje + 40, false, null) c where c.fonte = 'contrato_entrega' and c.ref_id like iid::text || '#%';
  r := r || (case when n = 0 then 'OK    quem e de outro perfil nao ve nenhum evento de entrega' else '<< FALHA calendario de outro perfil: ' || n end) || E'\n';

  -- 14) quem nao tem a aba nao le nem grava; direto nas tabelas ninguem escreve; a chave publica nao tem direito nenhum
  execute 'reset role'; update public.auth_usuarios set abas_permitidas = '["rh"]'::jsonb where id = eu; execute 'set local role authenticated';
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', e2, 'data_entrega', hoje, 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LG000' then 'OK    sem a aba Licitacoes a funcao da entrega recusa' else '<< FALHA entrega sem a aba: ' || j::text end) || E'\n';
  j := public.licitacao_entrega_cancelar(ge2, 'invasor querendo cancelar', null);
  r := r || (case when j->>'codigo' = 'LG000' then 'OK    sem a aba Licitacoes cancelar a entrega recusa' else '<< FALHA cancelar sem a aba: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_instrumentos_saldos();
  select (select count(*) from public.licitacao_entregas) + (select count(*) from public.licitacao_entrega_itens) into n2;
  j := public.licitacao_instrumento_detalhe(iid);
  r := r || (case when n = 0 and n2 = 0 and jsonb_array_length(j->'empenhos') = 0 then 'OK    sem a aba Licitacoes o resumo, as tabelas de entrega e a leitura da pagina vem vazios' else '<< FALHA leu sem a aba: ' || n || '/' || n2 end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set abas_permitidas = '["licitacoes"]'::jsonb where id = eu; execute 'set local role authenticated';
  begin insert into public.licitacao_entregas (instrumento_id, empenho_id, numero, data_entrega) values (iid, e2, 99, hoje); r := r || '<< FALHA insert direto passou' || E'\n';
  exception when others then r := r || 'OK    insert direto na tabela de entregas recusado' || E'\n'; end;
  begin update public.licitacao_entrega_itens set quantidade = 999 where entrega_id = ge2; get diagnostics n = row_count;
    r := r || (case when n = 0 then 'OK    update direto numa linha de entrega nao pega nenhuma linha' else '<< FALHA update direto gravou' end) || E'\n';
  exception when others then r := r || 'OK    update direto numa linha de entrega recusado' || E'\n'; end;
  begin delete from public.licitacao_entregas where id = ge2; get diagnostics n = row_count;
    r := r || (case when n = 0 then 'OK    delete direto nao apaga nada' else '<< FALHA delete direto apagou' end) || E'\n';
  exception when others then r := r || 'OK    delete direto recusado' || E'\n'; end;
  execute 'reset role';
  n := 0; n2 := 0;
  -- (a variavel NAO pode se chamar "tabela": a consulta de pessoa_colunas logo abaixo tem uma coluna com esse nome e o banco recusa a ambiguidade)
  foreach v_tab in array array['licitacao_entregas', 'licitacao_entrega_itens'] loop
    if has_table_privilege('anon', 'public.' || v_tab, 'select') or has_table_privilege('anon', 'public.' || v_tab, 'insert') then n := n + 1; end if;
    if has_table_privilege('authenticated', 'public.' || v_tab, 'insert') or has_table_privilege('authenticated', 'public.' || v_tab, 'update') or has_table_privilege('authenticated', 'public.' || v_tab, 'delete') then n2 := n2 + 1; end if;
  end loop;
  r := r || (case when n = 0 then 'OK    a chave publica nao le nem escreve em nenhuma das duas tabelas de entrega' else '<< FALHA a chave publica tem direito em ' || n || ' tabela(s)' end) || E'\n';
  r := r || (case when n2 = 0 then 'OK    quem entrou nao tem escrita direta em nenhuma das duas tabelas de entrega' else '<< FALHA escrita direta em ' || n2 || ' tabela(s)' end) || E'\n';
  r := r || (case when has_function_privilege('authenticated', 'public.licitacao_entrega_gravar(uuid,jsonb,timestamptz)', 'execute') and has_function_privilege('authenticated', 'public.licitacao_entrega_cancelar(uuid,text,timestamptz)', 'execute')
                   and not has_function_privilege('anon', 'public.licitacao_entrega_gravar(uuid,jsonb,timestamptz)', 'execute') and not has_function_privilege('anon', 'public.licitacao_entrega_cancelar(uuid,text,timestamptz)', 'execute')
                   and not has_function_privilege('anon', 'public.licitacao_instrumento_detalhe(uuid)', 'execute') and not has_function_privilege('anon', 'public.licitacao_instrumentos_saldos()', 'execute')
             then 'OK    as duas funcoes da entrega, a leitura e o resumo: so quem entrou executa' else '<< FALHA direito de execucao' end) || E'\n';
  r := r || (case when not has_function_privilege('authenticated', 'public.licitacao_empenho_itens_a_entregar(uuid)', 'execute') and not has_function_privilege('anon', 'public.licitacao_empenho_itens_a_entregar(uuid)', 'execute')
                   and not has_function_privilege('authenticated', 'public.calendario_alvos(date)', 'execute') and not has_function_privilege('authenticated', 'public.calendario_eventos_contratos(date,date)', 'execute')
                   and not has_function_privilege('anon', 'public.calendario_alvos(date)', 'execute') and not has_function_privilege('anon', 'public.calendario_eventos_contratos(date,date)', 'execute')
             then 'OK    o ajudante e as funcoes do Calendario que mexemos continuam fechados para quem entrou e para a chave publica' else '<< FALHA ajudante ou calendario exposto' end) || E'\n';

  -- 15) nada se apaga: as chaves sao restritivas; e a coluna "quem recebeu" nao e tomada por usuario do sistema
  begin delete from public.licitacao_empenhos where id = e2; r := r || '<< FALHA apagou empenho com entrega' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    empenho com entrega nao pode ser apagado (chave restritiva)' || E'\n'; end;
  begin delete from public.licitacao_entregas where id = ge2; r := r || '<< FALHA apagou entrega com linhas' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    entrega com linhas nao pode ser apagada (chave restritiva)' || E'\n'; end;
  begin delete from public.licitacao_instrumento_itens where id = i2; r := r || '<< FALHA apagou item usado em entrega' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    item usado em entrega nao pode ser apagado (chave restritiva)' || E'\n'; end;
  select string_agg(coluna, ',' order by coluna) into txt from public.pessoa_colunas where tabela = 'licitacao_entregas';
  r := r || (case when txt = 'atualizado_por_nome,cancelado_por_nome,criado_por,criado_por_nome' then 'OK    as colunas de pessoa da entrega sao as quatro de sempre; "quem_recebeu" (gente do orgao) nao e tomada por usuario do sistema' else '<< FALHA colunas de pessoa: ' || coalesce(txt, '-') end) || E'\n';

  -- 16) custo: 30 atas de carga (10 itens e 10 empenhos de 10 linhas cada; em metade deles uma entrega completa = 150 entregas e 1.500 linhas) e a medida das leituras e do Calendario
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) select 'ZZTESTE CARGA ' || g, 'ZZTESTE', 'ZZTESTE', 'Vencida', 'ACN' from generate_series(1, 30) g;
  insert into public.licitacao_instrumentos (licitacao_id, tipo, numero, empresa, vigencia_fim, criado_em, atualizado_em)
    select l.id, 'ata_srp', 'CARGA ' || l.numero, 'ACN', hoje + 100, now(), now() from public.licitacoes l where l.numero like 'ZZTESTE CARGA %';
  insert into public.licitacao_instrumento_itens (instrumento_id, ordem, numero, descricao, unidade, quantidade_registrada)
    select i.id, g, g::text, 'Item ' || g, 'un', 1000 from public.licitacao_instrumentos i cross join generate_series(1, 10) g where i.numero like 'CARGA ZZTESTE CARGA %';
  insert into public.licitacao_empenhos (instrumento_id, numero_ne, forma, orgao, data_limite)
    select i.id, 'NE' || g, 'gerenciador', 'X', hoje + g - 6 from public.licitacao_instrumentos i cross join generate_series(1, 10) g where i.numero like 'CARGA ZZTESTE CARGA %';
  insert into public.licitacao_empenho_itens (empenho_id, item_id, quantidade)
    select e.id, it.id, 1 from public.licitacao_empenhos e join public.licitacao_instrumento_itens it on it.instrumento_id = e.instrumento_id join public.licitacao_instrumentos i on i.id = e.instrumento_id
     where i.numero like 'CARGA ZZTESTE CARGA %';
  insert into public.licitacao_entregas (instrumento_id, empenho_id, numero, data_entrega)
    select e.instrumento_id, e.id, 1, hoje - 1 from public.licitacao_empenhos e join public.licitacao_instrumentos i on i.id = e.instrumento_id
     where i.numero like 'CARGA ZZTESTE CARGA %' and substr(e.numero_ne, 3)::int % 2 = 0;
  insert into public.licitacao_entrega_itens (entrega_id, item_id, quantidade)
    select g.id, ei.item_id, 1 from public.licitacao_entregas g join public.licitacao_empenhos e on e.id = g.empenho_id join public.licitacao_instrumentos i on i.id = e.instrumento_id
      join public.licitacao_empenho_itens ei on ei.empenho_id = e.id where i.numero like 'CARGA ZZTESTE CARGA %';
  execute 'set local role authenticated';
  perform count(*) from public.licitacao_instrumentos_saldos();
  t0 := clock_timestamp(); select count(*) into n from public.licitacao_instrumentos_saldos(); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when n >= 32 and ms < 200 then 'OK    o resumo de 32 instrumentos (30 de carga com 300 empenhos e 150 entregas, mais os 2 do teste) em ' || round(ms) || ' ms' else '<< FALHA resumo: ' || n || ' instrumentos em ' || round(ms) || ' ms' end) || E'\n';
  select id into iidc from public.licitacao_instrumentos where numero like 'CARGA ZZTESTE CARGA %' limit 1;
  t0 := clock_timestamp(); j := public.licitacao_instrumento_detalhe(iidc); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  select count(*) into n from jsonb_array_elements(j->'empenhos') e, jsonb_array_elements(e.value->'entregas') g;
  r := r || (case when jsonb_array_length(j->'empenhos') = 10 and n = 5 and ms < 150 then 'OK    a pagina de uma ata de 10 itens, 10 empenhos e 5 entregas de 10 linhas em ' || round(ms) || ' ms' else '<< FALHA pagina carregada: ' || jsonb_array_length(j->'empenhos') || '/' || n || ' em ' || round(ms) || ' ms' end) || E'\n';
  select e.id into ec from public.licitacao_empenhos e where e.instrumento_id = iidc and substr(e.numero_ne, 3)::int = 1;
  t0 := clock_timestamp();
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', ec, 'data_entrega', hoje, 'itens',
        (select jsonb_agg(jsonb_build_object('item_id', ei.item_id, 'quantidade', 1)) from public.licitacao_empenho_itens ei where ei.empenho_id = ec)));
  ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when (j->>'ok')::boolean and coalesce((j->>'completa')::boolean, false) and ms < 150 then 'OK    registrar uma entrega de 10 linhas numa ata carregada em ' || round(ms) || ' ms' else '<< FALHA entrega na ata carregada: ' || round(ms) || ' ms ' || j::text end) || E'\n';
  execute 'reset role';
  t0 := clock_timestamp(); select count(*) into n from public.calendario_eventos_contratos(hoje - 30, hoje + 40) c where c.fonte = 'contrato_entrega'; ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when n >= 306 and ms < 150 then 'OK    os eventos de entrega do Calendario (' || n || ' eventos de 31 atas) em ' || round(ms) || ' ms' else '<< FALHA eventos do calendario: ' || n || ' em ' || round(ms) || ' ms' end) || E'\n';
  t0 := clock_timestamp(); select count(*) into n from public.calendario_alvos(hoje) a where a.fonte = 'contrato_entrega'; ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when n >= 149 and ms < 3000 then 'OK    a rotina de avisos (todas as fontes do sistema) com ' || n || ' avisos de entrega a decidir em ' || round(ms) || ' ms' else '<< FALHA rotina de avisos: ' || n || ' em ' || round(ms) || ' ms' end) || E'\n';
  t0 := clock_timestamp(); select count(*) into n from public.calendario_eventos_base(hoje - 30, hoje + 40); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || 'INFO  a base inteira do Calendario (' || n || ' eventos de todas as fontes) em ' || round(ms) || ' ms' || E'\n';

  raise exception 'TESTE INSTRUMENTOS L3B%', E'\n' || r;
end $teste$;
