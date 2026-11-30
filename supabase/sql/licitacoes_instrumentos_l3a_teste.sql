-- Teste de licitacoes_instrumentos_l3a.sql (30/11/2026): TUDO DESFEITO no fim (o relatorio volta na mensagem de erro "TESTE INSTRUMENTOS L3A").
-- Roda como a conta de teste ZZTESTE; o perfil, as abas e o "Ver valores" dela sao trocados por instantes (desfeito junto) para provar quem pode e quem nao pode.
-- Qualquer linha com "<< FALHA" e defeito. As licitacoes, atas e empenhos usados sao criados aqui dentro e somem com o desfazer.
-- A trava de linha do instrumento (select for update) e do proprio Postgres e nao se prova numa sessao so: o que se prova aqui e a CONTA sobre o estado real do banco, que e o que a trava
-- protege (duas telas com o mesmo saldo antigo: a segunda a gravar e recusada dizendo o saldo de verdade).
do $teste$
declare
  r text := ''; n int; n2 int; j jsonb; val numeric; val2 numeric; txt text; ts timestamptz; ts_ins timestamptz; ts_ins2 timestamptz; t0 timestamptz; ms numeric;
  lv uuid; iid uuid; cid uuid; i1 uuid; i2 uuid; i3 uuid; i4 uuid; i5 uuid; ci1 uuid; e1 uuid; e2 uuid; e4 uuid; e5 uuid; e6 uuid; e7 uuid; e8 uuid; e9 uuid; e10 uuid; e11 uuid; ec uuid;
  ts1 timestamptz; ts2 timestamptz; hist jsonb; iid2 uuid; tabela text;
  eu constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) values ('ZZTESTE PE 1/2026', 'ZZTESTE ORGAO', 'ZZTESTE portal', 'Vencida', 'ACN') returning id into lv;
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["licitacoes"]'::jsonb, ver_valores = true where id = eu;
  execute 'set local role authenticated';

  -- a ata (com os limites de adesao) e o contrato
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', 'PE 1/2026', 'empresa', 'ACN', 'vigencia_inicio', hoje - 30, 'vigencia_fim', hoje + 300,
        'orgao_gerenciador', 'SENASP', 'esfera', 'federal', 'aceita_adesao', true, 'limite_adesao_pct', 50, 'limite_adesoes_total_x', 2));
  iid := (j->>'id')::uuid;
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'CT 7/2026', 'empresa', 'Detech', 'vigencia_fim', hoje + 100));
  cid := (j->>'id')::uuid;
  select atualizado_em into ts_ins from public.licitacao_instrumentos where id = iid;

  -- 1) itens: gravar varios de uma vez, com preco para quem ve valores
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(
        jsonb_build_object('numero', '1', 'descricao', 'Carreta UTV', 'unidade', 'un', 'quantidade_registrada', 10, 'valor_unitario', 1000.5),
        jsonb_build_object('numero', '2', 'descricao', 'Carreta ATV', 'unidade', 'un', 'quantidade_registrada', 20, 'valor_unitario', 800),
        jsonb_build_object('numero', '3', 'descricao', 'Kit de pecas', 'unidade', 'cj', 'quantidade_registrada', 5)));
  r := r || (case when (j->>'ok')::boolean and (j->>'novos')::int = 3 then 'OK    tres itens gravados de uma vez' else '<< FALHA itens: ' || j::text end) || E'\n';
  select id into i1 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '1';
  select id into i2 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '2';
  select id into i3 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '3';
  select count(*) into n from public.licitacao_instrumento_itens where instrumento_id = iid and situacao = 'ativo' and criado_por_nome is not null and criado_por_pessoa_id = eu;
  r := r || (case when n = 3 then 'OK    os itens nascem ativos, com quem criou e o ID da pessoa' else '<< FALHA dados dos itens: ' || n end) || E'\n';
  select count(*) into n from public.licitacao_instrumento_itens_valores where item_id in (i1, i2, i3) and ((item_id = i1 and valor_unitario = 1000.5) or (item_id = i2 and valor_unitario = 800));
  select count(*) into n2 from public.licitacao_instrumento_itens_valores where item_id in (i1, i2, i3);
  r := r || (case when n = 2 and n2 = 2 then 'OK    o preco de quem ve valores foi para a tabela-irma (o item sem preco nao ganhou linha)' else '<< FALHA precos: ' || n || '/' || n2 end) || E'\n';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when hist->>'acao' = 'itens' and hist->>'texto' like '%item 1 adicionado (10 un)%' and hist->>'texto' not like '%1000%' and hist->>'texto' not like '%800%'
             then 'OK    o historico do instrumento diz o que entrou, sem numero de dinheiro' else '<< FALHA historico dos itens: ' || coalesce(hist::text, '-') end) || E'\n';
  select atualizado_em into ts_ins2 from public.licitacao_instrumentos where id = iid;
  r := r || (case when ts_ins2 = ts_ins then 'OK    gravar itens nao mexe no carimbo de edicao dos dados da ata (ninguem "mexeu na ata")' else '<< FALHA o carimbo da ata mudou' end) || E'\n';

  -- 2) o que o banco recusa nos itens (e que nada fica pela metade)
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('descricao', '', 'quantidade_registrada', 3)));
  r := r || (case when j->>'codigo' = 'LI110' then 'OK    item sem descricao recusado' else '<< FALHA descricao vazia: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('descricao', 'X', 'quantidade_registrada', 0)));
  r := r || (case when j->>'codigo' = 'LI111' then 'OK    quantidade zero recusada' else '<< FALHA quantidade zero: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('descricao', 'X', 'quantidade_registrada', -2)));
  r := r || (case when j->>'codigo' = 'LI111' then 'OK    quantidade negativa recusada' else '<< FALHA quantidade negativa: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('descricao', 'X', 'quantidade_registrada', 3, 'situacao', 'sumido')));
  r := r || (case when j->>'codigo' = 'LI112' then 'OK    situacao fora da lista recusada' else '<< FALHA situacao: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'descricao', 'X')));
  r := r || (case when j->>'codigo' = 'LI104' and coalesce((j->>'reler')::boolean, false) then 'OK    item que nao existe mais pede para reler' else '<< FALHA item inexistente: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('descricao', 'X', 'quantidade_registrada', 'abc')));
  r := r || (case when j->>'codigo' = 'LI121' then 'OK    numero ilegivel recusado com mensagem' else '<< FALHA numero ilegivel: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, '[]'::jsonb);
  r := r || (case when j->>'codigo' = 'LI102' then 'OK    lista vazia recusada' else '<< FALHA lista vazia: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(gen_random_uuid(), jsonb_build_array(jsonb_build_object('descricao', 'X', 'quantidade_registrada', 1)));
  r := r || (case when j->>'codigo' = 'LI101' and coalesce((j->>'reler')::boolean, false) then 'OK    ata que nao existe recusada' else '<< FALHA ata inexistente: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i1, 'descricao', 'A'), jsonb_build_object('id', i1, 'descricao', 'B')));
  r := r || (case when j->>'codigo' = 'LI123' then 'OK    o mesmo item duas vezes no envio recusado' else '<< FALHA item duplicado: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i1, 'valor_unitario', -1)));
  r := r || (case when j->>'codigo' = 'LI120' then 'OK    valor unitario negativo recusado' else '<< FALHA valor negativo: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('descricao', 'Bom', 'quantidade_registrada', 1), jsonb_build_object('descricao', '', 'quantidade_registrada', 1)));
  select count(*) into n from public.licitacao_instrumento_itens where instrumento_id = iid;
  r := r || (case when j->>'codigo' = 'LI110' and n = 3 then 'OK    tudo ou nada: um item ruim no envio desfaz o item bom que vinha antes' else '<< FALHA itens pela metade: ' || n || ' / ' || j::text end) || E'\n';

  -- 3) empenho do gerenciador: baixa o saldo e copia o preco
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', ' 2026NE000001 ', 'forma', 'gerenciador', 'data_emissao', hoje - 10, 'recebida_em', hoje - 8,
        'prazo_dias', 30, 'prazo_unidade', 'corridos', 'data_limite', hoje + 22, 'local_entrega', 'Florianopolis/SC', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 6))));
  e1 := (j->>'id')::uuid; ts1 := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean and e1 is not null and jsonb_array_length(j->'avisos') = 0 then 'OK    empenho do gerenciador gravado, sem avisos' else '<< FALHA empenho 1: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_empenhos where id = e1 and numero_ne = '2026NE000001' and situacao = 'ativo' and forma = 'gerenciador' and jsonb_array_length(historico) = 1
     and criado_por_pessoa_id = eu and data_limite = hoje + 22;
  r := r || (case when n = 1 then 'OK    numero sem espaco, historico com a criacao, ID da pessoa e data limite digitada guardada' else '<< FALHA dados do empenho' end) || E'\n';
  select iv.valor_unitario into val from public.licitacao_empenho_itens_valores iv join public.licitacao_empenho_itens ei on ei.id = iv.empenho_item_id where ei.empenho_id = e1 and ei.item_id = i1;
  r := r || (case when val = 1000.5 then 'OK    a linha do empenho guardou a copia do preco do item' else '<< FALHA copia do preco: ' || coalesce(val::text, '-') end) || E'\n';
  select i.quantidade_registrada - coalesce((select sum(ei.quantidade) from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
         where ei.item_id = i.id and e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao'), 0) into val from public.licitacao_instrumento_itens i where i.id = i1;
  r := r || (case when val = 4 then 'OK    saldo do item 1: 10 registradas - 6 empenhadas = 4' else '<< FALHA saldo apos o 1o empenho: ' || val end) || E'\n';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when hist->>'acao' = 'empenho_registrado' and hist->>'texto' like '%2026NE000001%' then 'OK    o historico da ata registra o empenho' else '<< FALHA historico do empenho: ' || coalesce(hist::text, '-') end) || E'\n';

  -- 4) passou do saldo: recusa e diz quanto falta; nada fica gravado
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', '2026NE000002', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5))));
  select count(*) into n from public.licitacao_empenhos where instrumento_id = iid;
  select count(*) into n2 from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id where e.instrumento_id = iid;
  r := r || (case when j->>'codigo' = 'LE030' and j->>'erro' like '%você pede 5 un e o saldo é 4 un%' and n = 1 and n2 = 1
             then 'OK    empenho que passa do saldo e recusado dizendo "saldo e 4" e nao deixa nada gravado' else '<< FALHA estouro: ' || n || '/' || n2 || ' ' || j::text end) || E'\n';

  -- 5) duas telas com o mesmo saldo antigo (4): a primeira grava, a segunda e recusada com o saldo de verdade
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', '2026NE000002', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 3))));
  e2 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean then 'OK    a primeira tela grava 3 (saldo 4 -> 1)' else '<< FALHA 1a tela: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', '2026NE000003', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 3))));
  r := r || (case when j->>'codigo' = 'LE030' and j->>'erro' like '%saldo é 1 un%' then 'OK    a segunda tela, com o saldo antigo, e recusada: "o saldo e 1"' else '<< FALHA 2a tela: ' || j::text end) || E'\n';

  -- 6) o que o empenho exige
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'forma', 'participante', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 8))));
  r := r || (case when j->>'codigo' = 'LE012' then 'OK    participante sem orgao recusado' else '<< FALHA participante sem orgao: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 8))));
  r := r || (case when j->>'codigo' = 'LE011' then 'OK    ata sem forma recusada' else '<< FALHA ata sem forma: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'forma', 'xyz', 'orgao', 'X', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 8))));
  r := r || (case when j->>'codigo' = 'LE022' then 'OK    forma fora da lista recusada' else '<< FALHA forma invalida: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', '   ', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 8))));
  r := r || (case when j->>'codigo' = 'LE010' then 'OK    numero da NE vazio recusado' else '<< FALHA NE vazia: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'forma', 'gerenciador'));
  r := r || (case when j->>'codigo' = 'LE013' then 'OK    empenho sem item recusado' else '<< FALHA sem item: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 0))));
  r := r || (case when j->>'codigo' = 'LE015' then 'OK    quantidade zero no empenho recusada' else '<< FALHA quantidade zero: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', gen_random_uuid(), 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LE014' then 'OK    item que nao e desta ata recusado' else '<< FALHA item de fora: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'forma', 'gerenciador',
        'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1), jsonb_build_object('item_id', i2, 'quantidade', 2))));
  r := r || (case when j->>'codigo' = 'LE016' then 'OK    o mesmo item duas vezes no empenho recusado' else '<< FALHA item repetido: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'forma', 'gerenciador', 'recebida_em', hoje, 'data_limite', hoje - 1,
        'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LE018' then 'OK    data limite antes do dia em que recebemos recusada' else '<< FALHA data limite: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', '2026ne000001', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LE020' then 'OK    numero de NE repetido (sem diferenca de maiuscula) recusado' else '<< FALHA NE repetida: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', gen_random_uuid(), 'numero_ne', 'NE-X', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LE001' and coalesce((j->>'reler')::boolean, false) then 'OK    ata que nao existe recusada' else '<< FALHA ata inexistente no empenho: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'forma', 'gerenciador', 'data_emissao', 'nao-e-data', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LE021' then 'OK    data ilegivel recusada com mensagem' else '<< FALHA data ilegivel: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_empenhos where instrumento_id = iid;
  r := r || (case when n = 2 then 'OK    nenhuma recusa deixou empenho para tras (so os dois bons)' else '<< FALHA ficaram ' || n || ' empenhos' end) || E'\n';

  -- 7) participante gasta o saldo; adesao tem conta propria e so avisa
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', '2026NE000004', 'forma', 'participante', 'orgao', 'PMSC', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 8))));
  e4 := (j->>'id')::uuid;
  select i.quantidade_registrada - coalesce((select sum(ei.quantidade) from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
         where ei.item_id = i.id and e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao'), 0) into val from public.licitacao_instrumento_itens i where i.id = i2;
  r := r || (case when (j->>'ok')::boolean and val = 12 then 'OK    o empenho do participante gasta o saldo da ata (item 2: 20 - 8 = 12)' else '<< FALHA participante: ' || coalesce(val::text, '-') || ' ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-A1', 'forma', 'adesao', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5))));
  r := r || (case when j->>'codigo' = 'LE012' then 'OK    adesao sem orgao recusada (a conta da adesao e por orgao)' else '<< FALHA adesao sem orgao: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-A1', 'forma', 'adesao', 'orgao', 'PM de Santa Catarina', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5))));
  e5 := (j->>'id')::uuid;
  select i.quantidade_registrada - coalesce((select sum(ei.quantidade) from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
         where ei.item_id = i.id and e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao'), 0) into val from public.licitacao_instrumento_itens i where i.id = i1;
  r := r || (case when (j->>'ok')::boolean and val = 1 and jsonb_array_length(j->'avisos') = 0
             then 'OK    adesao de 5 num item com saldo 1 e gravada sem tocar no saldo e sem aviso (5 = 50% de 10)' else '<< FALHA adesao 1: ' || coalesce(val::text, '-') || ' ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-A2', 'forma', 'adesao', 'orgao', 'pm de  santa catarína ', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  e6 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and (j->'avisos') @> '[{"codigo":"adesao_orgao"}]'::jsonb and not ((j->'avisos') @> '[{"codigo":"adesao_total"}]'::jsonb)
             then 'OK    o mesmo orgao escrito de outro jeito (sem acento, caixa e espaco) soma na conta: 6 > 5, avisa e grava' else '<< FALHA adesao do mesmo orgao: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-A3', 'forma', 'adesao', 'orgao', 'Exercito', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 15))));
  e7 := (j->>'id')::uuid;
  r := r || (case when (j->>'ok')::boolean and (j->'avisos') @> '[{"codigo":"adesao_orgao"}]'::jsonb and (j->'avisos') @> '[{"codigo":"adesao_total"}]'::jsonb
             then 'OK    adesoes somando 21 num item de 10 (limite 2x = 20) avisam pelo orgao e pelo total, e gravam (limite so avisa)' else '<< FALHA adesao acima do total: ' || j::text end) || E'\n';

  -- 8) alterar o empenho: trava de edicao, saldo, historico, sem mudanca
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('observacao', 'x'), ts1 - interval '1 second');
  r := r || (case when j->>'codigo' = 'LE003' and coalesce((j->>'reler')::boolean, false) then 'OK    quem abriu o empenho antes de outra pessoa mexer e avisado (nao grava por cima)' else '<< FALHA trava: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 8))), ts1);
  r := r || (case when j->>'codigo' = 'LE030' and j->>'erro' like '%saldo é 7 un%' then 'OK    subir a quantidade alem do saldo e recusado (os 3 do outro empenho ficam de fora da conta deste)' else '<< FALHA subir alem do saldo: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 7))), ts1);
  ts1 := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean then 'OK    subir 6 para 7 (dentro do saldo) grava' else '<< FALHA 6 para 7: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5))), ts1);
  ts1 := (j->>'atualizado_em')::timestamptz;
  select historico into hist from public.licitacao_empenhos where id = e1;
  r := r || (case when (j->>'ok')::boolean and jsonb_array_length(hist) = 3 and (hist->2->'itens')::text like '%7 → 5 un%' and hist->2->>'acao' = 'editado'
             then 'OK    descer 7 para 5 grava e o historico do empenho diz "7 → 5"' else '<< FALHA 7 para 5: ' || j::text || ' ' || hist::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('observacao', 'ajustado', 'orgao', 'SENASP'), ts1);
  ts1 := (j->>'atualizado_em')::timestamptz;
  select historico into hist from public.licitacao_empenhos where id = e1;
  r := r || (case when (j->>'ok')::boolean and (hist->3->'campos') @> '["observação","órgão"]'::jsonb then 'OK    editar so o cabecalho grava e o historico diz quais campos' else '<< FALHA cabecalho: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('observacao', 'ajustado', 'orgao', 'SENASP'), ts1);
  r := r || (case when (j->>'ok')::boolean and coalesce((j->>'sem_mudanca')::boolean, false) and (j->>'atualizado_em')::timestamptz = ts1 then 'OK    gravar sem mudar nada nao mexe na linha nem no historico' else '<< FALHA sem mudanca: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5), jsonb_build_object('item_id', i3, 'quantidade', 2))), ts1);
  ts1 := (j->>'atualizado_em')::timestamptz;
  select count(*) into n from public.licitacao_empenho_itens ei where ei.empenho_id = e1;
  select count(*) into n2 from public.licitacao_empenho_itens_valores iv join public.licitacao_empenho_itens ei on ei.id = iv.empenho_item_id where ei.empenho_id = e1;
  r := r || (case when (j->>'ok')::boolean and n = 2 and n2 = 1 then 'OK    um item novo entra num empenho existente (e o item sem preco nao ganha copia de preco)' else '<< FALHA item novo no empenho: ' || n || '/' || n2 || ' ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e1, jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5))), ts1);
  select count(*) into n from public.licitacao_empenho_itens ei where ei.empenho_id = e1;
  r := r || (case when j->>'codigo' = 'LE017' and n = 2 then 'OK    tirar uma linha do empenho e recusado (nada se apaga: cancela e lanca de novo)' else '<< FALHA tirar linha: ' || n || ' ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e2, jsonb_build_object('numero_ne', '2026NE000001'));
  r := r || (case when j->>'codigo' = 'LE020' then 'OK    mudar o numero para o de outro empenho vivo e recusado' else '<< FALHA numero duplicado na edicao: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e2, jsonb_build_object('recebida_em', hoje, 'data_limite', hoje - 3));
  r := r || (case when j->>'codigo' = 'LE018' then 'OK    data limite antes do recebimento recusada tambem na edicao' else '<< FALHA data limite na edicao: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(gen_random_uuid(), jsonb_build_object('observacao', 'x'));
  r := r || (case when j->>'codigo' = 'LE002' and coalesce((j->>'reler')::boolean, false) then 'OK    editar o que nao existe pede para reler' else '<< FALHA editar inexistente: ' || j::text end) || E'\n';

  -- 9) mudar a forma muda a conta: adesao libera o saldo, e voltar exige saldo
  select atualizado_em into ts2 from public.licitacao_empenhos where id = e2;
  j := public.licitacao_empenho_gravar(e2, jsonb_build_object('forma', 'adesao', 'orgao', 'Orgao Z'), ts2);
  ts2 := (j->>'atualizado_em')::timestamptz;
  select i.quantidade_registrada - coalesce((select sum(ei.quantidade) from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
         where ei.item_id = i.id and e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao'), 0) into val from public.licitacao_instrumento_itens i where i.id = i1;
  r := r || (case when (j->>'ok')::boolean and val = 5 then 'OK    passar um empenho para adesao tira ele da conta do saldo (item 1: 10 - 5 = 5)' else '<< FALHA para adesao: ' || coalesce(val::text, '-') || ' ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-8', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5))));
  e8 := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(e2, jsonb_build_object('forma', 'gerenciador'), ts2);
  r := r || (case when j->>'codigo' = 'LE030' and j->>'erro' like '%saldo é 0 un%' then 'OK    voltar a adesao para gerenciador sem saldo e recusado' else '<< FALHA voltar sem saldo: ' || j::text end) || E'\n';
  select atualizado_em into ts from public.licitacao_empenhos where id = e8;
  j := public.licitacao_empenho_cancelar(e8, 'erro', ts);
  r := r || (case when j->>'codigo' = 'LE040' then 'OK    cancelar sem motivo de verdade (menos de 5 letras) e recusado' else '<< FALHA motivo curto: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_cancelar(e8, 'lancado por engano', ts - interval '1 second');
  r := r || (case when j->>'codigo' = 'LE003' then 'OK    cancelar com a tela antiga pede para reler' else '<< FALHA cancelar tela antiga: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_cancelar(e8, 'lancado por engano', ts);
  select count(*) into n from public.licitacao_empenhos where id = e8 and situacao = 'cancelado' and motivo_cancelamento = 'lancado por engano' and cancelado_em is not null and cancelado_por_nome is not null
     and (historico->(jsonb_array_length(historico) - 1))->>'acao' = 'cancelado';
  r := r || (case when (j->>'ok')::boolean and n = 1 then 'OK    empenho cancelado: fica na tabela com motivo, quem e quando (nada se apaga)' else '<< FALHA cancelar: ' || j::text end) || E'\n';
  select historico->(jsonb_array_length(historico) - 1) into hist from public.licitacao_instrumentos where id = iid;
  r := r || (case when hist->>'acao' = 'empenho_cancelado' and hist->>'texto' like '%NE-8%' then 'OK    o historico da ata registra o cancelamento' else '<< FALHA historico do cancelamento: ' || coalesce(hist::text, '-') end) || E'\n';
  select i.quantidade_registrada - coalesce((select sum(ei.quantidade) from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
         where ei.item_id = i.id and e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao'), 0) into val from public.licitacao_instrumento_itens i where i.id = i1;
  r := r || (case when val = 5 then 'OK    o cancelamento devolve o saldo (volta a 5)' else '<< FALHA saldo apos cancelar: ' || val end) || E'\n';
  j := public.licitacao_empenho_cancelar(e8, 'cancelando de novo', null);
  r := r || (case when j->>'codigo' = 'LE041' then 'OK    cancelar duas vezes e recusado' else '<< FALHA cancelar de novo: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e8, jsonb_build_object('observacao', 'reabrindo'));
  r := r || (case when j->>'codigo' = 'LE004' then 'OK    empenho cancelado nao se altera' else '<< FALHA editar cancelado: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(e2, jsonb_build_object('forma', 'gerenciador'), ts2);
  select i.quantidade_registrada - coalesce((select sum(ei.quantidade) from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
         where ei.item_id = i.id and e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao'), 0) into val from public.licitacao_instrumento_itens i where i.id = i1;
  r := r || (case when (j->>'ok')::boolean and val = 2 then 'OK    com o saldo devolvido, voltar para gerenciador funciona (10 - 5 - 3 = 2)' else '<< FALHA voltar com saldo: ' || coalesce(val::text, '-') || ' ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'ne-8', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  r := r || (case when (j->>'ok')::boolean then 'OK    o numero de um empenho CANCELADO pode ser lancado de novo' else '<< FALHA reusar o numero cancelado: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-8', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LE020' then 'OK    ja com o numero vivo, repetir e recusado' else '<< FALHA repetir numero vivo: ' || j::text end) || E'\n';

  -- 10) o preco do empenho nao acompanha o reajuste do item; quem nao ve valores nao le nem altera o dinheiro, mas o empenho dele tambem copia o preco
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i2, 'valor_unitario', 900)));
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-9', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  e9 := (j->>'id')::uuid;
  select iv.valor_unitario into val from public.licitacao_empenho_itens_valores iv join public.licitacao_empenho_itens ei on ei.id = iv.empenho_item_id where ei.empenho_id = e4 and ei.item_id = i2;
  select iv.valor_unitario into val2 from public.licitacao_empenho_itens_valores iv join public.licitacao_empenho_itens ei on ei.id = iv.empenho_item_id where ei.empenho_id = e9 and ei.item_id = i2;
  r := r || (case when val = 800 and val2 = 900 then 'OK    reajuste do item: o empenho antigo ficou com 800 e o novo copiou 900' else '<< FALHA preco do empenho: ' || coalesce(val::text, '-') || '/' || coalesce(val2::text, '-') end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set ver_valores = false where id = eu; execute 'set local role authenticated';
  select count(*) into n from public.licitacao_instrumento_itens_valores;
  select count(*) into n2 from public.licitacao_empenho_itens_valores;
  r := r || (case when n = 0 and n2 = 0 then 'OK    sem "Ver valores" as tabelas de preco vem vazias' else '<< FALHA le preco sem permissao: ' || n || '/' || n2 end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i2, 'valor_unitario', 1, 'observacao', 'sem valores')));
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-10', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  e10 := (j->>'id')::uuid;
  execute 'reset role';
  select valor_unitario into val from public.licitacao_instrumento_itens_valores where item_id = i2;
  select iv.valor_unitario into val2 from public.licitacao_empenho_itens_valores iv join public.licitacao_empenho_itens ei on ei.id = iv.empenho_item_id where ei.empenho_id = e10;
  r := r || (case when val = 900 and val2 = 900 then 'OK    sem "Ver valores" o preco do item nao muda (o resto grava) e o empenho dessa pessoa copia o preco certo' else '<< FALHA preco sem permissao: ' || coalesce(val::text, '-') || '/' || coalesce(val2::text, '-') end) || E'\n';
  update public.auth_usuarios set ver_valores = true where id = eu; execute 'set local role authenticated';

  -- 11) regras dos itens depois dos empenhos
  select atualizado_em into ts from public.licitacao_instrumento_itens where id = i1;
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i1, 'quantidade_registrada', 8)));
  r := r || (case when j->>'codigo' = 'LI107' and j->>'erro' like '%já tem 9 un empenhadas%' then 'OK    baixar a quantidade registrada abaixo do empenhado (9) e recusado; a adesao nao entra na conta' else '<< FALHA baixar abaixo do empenhado: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i1, 'quantidade_registrada', 9)));
  r := r || (case when (j->>'ok')::boolean and (j->>'alterados')::int = 1 then 'OK    baixar ate o empenhado (9, com 9 empenhadas) e aceito' else '<< FALHA baixar para 9: ' || j::text end) || E'\n';
  -- numa transação só o now() não anda, então a "tela antiga" é simulada com um carimbo de 1 segundo atrás (como no teste do empenho; em produção cada chamada é uma transação)
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i1, 'quantidade_registrada', 10, 'atualizado_em', ts - interval '1 second')));
  r := r || (case when j->>'codigo' = 'LI105' and coalesce((j->>'reler')::boolean, false) then 'OK    item mexido por outra pessoa depois que a tela abriu pede para reler' else '<< FALHA item velho: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i1, 'quantidade_registrada', 10)));
  r := r || (case when (j->>'ok')::boolean then 'OK    voltar a quantidade para 10 grava' else '<< FALHA voltar para 10: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i1, 'situacao', 'retirado')));
  r := r || (case when j->>'codigo' = 'LI106' and j->>'erro' like '%2026NE000001%' then 'OK    retirar um item que esta em empenho ativo e recusado, dizendo qual NE' else '<< FALHA retirar item em uso: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('numero', '4', 'descricao', 'Item sem uso', 'quantidade_registrada', 2)));
  select id into i4 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '4';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i4, 'situacao', 'retirado')));
  r := r || (case when (j->>'ok')::boolean and (j->>'retirados')::int = 1 then 'OK    retirar um item sem uso grava' else '<< FALHA retirar item sem uso: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-R', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LE014' and j->>'erro' like '%retirado da lista%' then 'OK    item retirado nao aceita empenho novo' else '<< FALHA empenho de item retirado: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i4, 'situacao', 'ativo')));
  r := r || (case when (j->>'ok')::boolean and (j->>'reativados')::int = 1 then 'OK    o item retirado volta para a lista' else '<< FALHA reativar: ' || j::text end) || E'\n';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('numero', '5', 'descricao', 'Item de empenho cancelado', 'quantidade_registrada', 4)));
  select id into i5 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '5';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-11', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i5, 'quantidade', 1))));
  e11 := (j->>'id')::uuid;
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i5, 'situacao', 'retirado')));
  r := r || (case when j->>'codigo' = 'LI106' then 'OK    enquanto o empenho esta vivo o item nao sai' else '<< FALHA retirar com empenho vivo: ' || j::text end) || E'\n';
  select atualizado_em into ts from public.licitacao_empenhos where id = e11;
  j := public.licitacao_empenho_cancelar(e11, 'teste do item solto', ts);
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i5, 'situacao', 'retirado')));
  r := r || (case when (j->>'ok')::boolean then 'OK    depois de cancelar o unico empenho que usava o item, ele pode sair' else '<< FALHA retirar apos cancelar: ' || j::text end) || E'\n';

  -- 12) contrato: nao tem forma; todo empenho gasta o saldo
  j := public.licitacao_itens_gravar(cid, jsonb_build_array(jsonb_build_object('numero', '1', 'descricao', 'Servico mensal', 'unidade', 'mes', 'quantidade_registrada', 5)));
  select id into ci1 from public.licitacao_instrumento_itens where instrumento_id = cid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', cid, 'numero_ne', 'NE-C1', 'forma', 'adesao', 'orgao', 'Qualquer', 'itens', jsonb_build_array(jsonb_build_object('item_id', ci1, 'quantidade', 3))));
  ec := (j->>'id')::uuid;
  select count(*) into n from public.licitacao_empenhos where id = ec and forma is null;
  r := r || (case when (j->>'ok')::boolean and n = 1 then 'OK    no contrato a forma e ignorada e fica vazia' else '<< FALHA contrato com forma: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', cid, 'numero_ne', 'NE-C2', 'itens', jsonb_build_array(jsonb_build_object('item_id', ci1, 'quantidade', 3))));
  r := r || (case when j->>'codigo' = 'LE030' and j->>'erro' like 'Passou do saldo do contrato.%saldo é 2 mes%' then 'OK    o contrato tambem recusa passar do saldo, falando "do contrato"' else '<< FALHA estouro no contrato: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', cid, 'numero_ne', 'NE-C3', 'itens', jsonb_build_array(jsonb_build_object('item_id', ci1, 'quantidade', 2))));
  r := r || (case when (j->>'ok')::boolean then 'OK    o contrato aceita empenhar exatamente o saldo que sobra (2)' else '<< FALHA empenhar o saldo exato: ' || j::text end) || E'\n';

  -- 13) avisos: ata parada e emissao fora da vigencia
  execute 'reset role'; update public.licitacao_instrumentos set situacao = 'suspenso' where id = iid; execute 'set local role authenticated';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-V', 'forma', 'gerenciador', 'data_emissao', hoje - 90, 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  r := r || (case when (j->>'ok')::boolean and (j->'avisos') @> '[{"codigo":"instrumento_parado"}]'::jsonb and (j->'avisos') @> '[{"codigo":"fora_da_vigencia"}]'::jsonb
             then 'OK    ata suspensa e emissao antes da vigencia: grava e avisa as duas coisas' else '<< FALHA avisos de ata parada: ' || j::text end) || E'\n';
  execute 'reset role'; update public.licitacao_instrumentos set situacao = 'em_vigor' where id = iid; execute 'set local role authenticated';

  -- 14) o resumo por instrumento (so quantidades) bate com a conta feita a mao: 4 itens ativos (10+20+5+2 = 37 registradas; o 5o foi retirado), 22 empenhadas fora a adesao
  -- (item 1: 5+3+1 = 9; item 2: 8+1+1 = 10; item 3: 2; item 4: 1), 21 de adesao (5+1+15) e 10 empenhos ativos; as unidades "un" e "cj" sao 2
  select count(*) into n from public.licitacao_instrumentos_saldos() s where s.instrumento_id = iid and s.itens = 4 and s.esgotados = 0 and s.unidades = 2 and s.registrada = 37
     and s.empenhada = 22 and s.adesao = 21 and s.empenhos = 10;
  r := r || (case when n = 1 then 'OK    o resumo da ata: 4 itens, 0 esgotados, 2 unidades, 37 registradas, 22 empenhadas, 21 de adesao, 10 empenhos' else '<< FALHA resumo da ata' end) || E'\n';
  select count(*) into n from public.licitacao_instrumentos_saldos() s where s.instrumento_id = cid and s.itens = 1 and s.registrada = 5 and s.empenhada = 5 and s.esgotados = 1 and s.empenhos = 2;
  r := r || (case when n = 1 then 'OK    o resumo do contrato: item esgotado (5 de 5) e 2 empenhos' else '<< FALHA resumo do contrato' end) || E'\n';

  -- 15) quem nao tem a aba nao le nem grava; direto nas tabelas ninguem escreve; a chave publica nao tem direito nenhum
  execute 'reset role'; update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["rh"]'::jsonb where id = eu; execute 'set local role authenticated';
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('id', i1, 'observacao', 'invasor')));
  r := r || (case when j->>'codigo' = 'LI100' then 'OK    sem a aba Licitacoes a funcao dos itens recusa' else '<< FALHA itens sem a aba: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-INV', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i4, 'quantidade', 1))));
  r := r || (case when j->>'codigo' = 'LE000' then 'OK    sem a aba Licitacoes a funcao do empenho recusa' else '<< FALHA empenho sem a aba: ' || j::text end) || E'\n';
  j := public.licitacao_empenho_cancelar(e1, 'invasor querendo cancelar', null);
  r := r || (case when j->>'codigo' = 'LE000' then 'OK    sem a aba Licitacoes cancelar recusa' else '<< FALHA cancelar sem a aba: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_instrumentos_saldos();
  select (select count(*) from public.licitacao_instrumento_itens) + (select count(*) from public.licitacao_empenhos) + (select count(*) from public.licitacao_empenho_itens) into n2;
  r := r || (case when n = 0 and n2 = 0 then 'OK    sem a aba Licitacoes o resumo e as tabelas vem vazios' else '<< FALHA leu sem a aba: ' || n || '/' || n2 end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set abas_permitidas = '["licitacoes"]'::jsonb where id = eu; execute 'set local role authenticated';
  begin insert into public.licitacao_empenhos (instrumento_id, numero_ne) values (iid, 'DIRETO'); r := r || '<< FALHA insert direto passou' || E'\n';
  exception when others then r := r || 'OK    insert direto na tabela de empenhos recusado' || E'\n'; end;
  begin update public.licitacao_instrumento_itens set quantidade_registrada = 999 where id = i1; get diagnostics n = row_count;
    r := r || (case when n = 0 then 'OK    update direto num item nao pega nenhuma linha' else '<< FALHA update direto gravou' end) || E'\n';
  exception when others then r := r || 'OK    update direto num item recusado' || E'\n'; end;
  begin delete from public.licitacao_empenhos where id = e1; get diagnostics n = row_count;
    r := r || (case when n = 0 then 'OK    delete direto nao apaga nada' else '<< FALHA delete direto apagou' end) || E'\n';
  exception when others then r := r || 'OK    delete direto recusado' || E'\n'; end;
  execute 'reset role';
  n := 0; n2 := 0;
  foreach tabela in array array['licitacao_instrumento_itens', 'licitacao_instrumento_itens_valores', 'licitacao_empenhos', 'licitacao_empenho_itens', 'licitacao_empenho_itens_valores'] loop
    if has_table_privilege('anon', 'public.' || tabela, 'select') or has_table_privilege('anon', 'public.' || tabela, 'insert') then n := n + 1; end if;
    if has_table_privilege('authenticated', 'public.' || tabela, 'insert') or has_table_privilege('authenticated', 'public.' || tabela, 'update') or has_table_privilege('authenticated', 'public.' || tabela, 'delete') then n2 := n2 + 1; end if;
  end loop;
  r := r || (case when n = 0 then 'OK    a chave publica nao le nem escreve em nenhuma das cinco tabelas' else '<< FALHA a chave publica tem direito em ' || n || ' tabela(s)' end) || E'\n';
  r := r || (case when n2 = 0 then 'OK    quem entrou nao tem escrita direta em nenhuma das cinco tabelas' else '<< FALHA escrita direta em ' || n2 || ' tabela(s)' end) || E'\n';
  r := r || (case when not has_function_privilege('anon', 'public.licitacao_itens_gravar(uuid,jsonb)', 'execute') and not has_function_privilege('anon', 'public.licitacao_empenho_gravar(uuid,jsonb,timestamptz)', 'execute')
                   and not has_function_privilege('anon', 'public.licitacao_empenho_cancelar(uuid,text,timestamptz)', 'execute') and not has_function_privilege('anon', 'public.licitacao_instrumentos_saldos()', 'execute')
                   and has_function_privilege('authenticated', 'public.licitacao_empenho_gravar(uuid,jsonb,timestamptz)', 'execute')
             then 'OK    as quatro funcoes: so quem entrou executa' else '<< FALHA direito de execucao' end) || E'\n';
  r := r || (case when not has_function_privilege('authenticated', 'public.licitacao_contrato_ator()', 'execute') and not has_function_privilege('authenticated', 'public.licitacao_instrumento_anotar(uuid,jsonb)', 'execute')
                   and not has_function_privilege('authenticated', 'public.licitacao_qtd_texto(numeric)', 'execute') and not has_function_privilege('anon', 'public.licitacao_contrato_ator()', 'execute')
             then 'OK    os ajudantes internos nao sao chamados de fora' else '<< FALHA ajudante exposto' end) || E'\n';

  -- 16) nada se apaga: as chaves sao restritivas
  begin delete from public.licitacao_empenhos where id = e1; r := r || '<< FALHA apagou empenho com itens' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    empenho com itens nao pode ser apagado (chave restritiva)' || E'\n'; end;
  begin delete from public.licitacao_instrumento_itens where id = i1; r := r || '<< FALHA apagou item usado em empenho' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    item usado em empenho nao pode ser apagado (chave restritiva)' || E'\n'; end;
  begin delete from public.licitacao_instrumentos where id = iid; r := r || '<< FALHA apagou ata com itens' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    ata com itens nao pode ser apagada (chave restritiva)' || E'\n'; end;

  -- 17) custo: 30 atas de carga (10 itens e 10 empenhos de 10 linhas cada = 3.000 linhas) e a medida da lista e de um empenho de 10 linhas
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) select 'ZZTESTE CARGA ' || g, 'ZZTESTE', 'ZZTESTE', 'Vencida', 'ACN' from generate_series(1, 30) g;
  insert into public.licitacao_instrumentos (licitacao_id, tipo, numero, empresa, vigencia_fim, criado_em, atualizado_em)
    select l.id, 'ata_srp', 'CARGA ' || l.numero, 'ACN', hoje + 100, now(), now() from public.licitacoes l where l.numero like 'ZZTESTE CARGA %';
  insert into public.licitacao_instrumento_itens (instrumento_id, ordem, numero, descricao, unidade, quantidade_registrada)
    select i.id, g, g::text, 'Item ' || g, 'un', 1000 from public.licitacao_instrumentos i cross join generate_series(1, 10) g where i.numero like 'CARGA ZZTESTE CARGA %';
  insert into public.licitacao_empenhos (instrumento_id, numero_ne, forma, orgao)
    select i.id, 'NE' || g, 'gerenciador', 'X' from public.licitacao_instrumentos i cross join generate_series(1, 10) g where i.numero like 'CARGA ZZTESTE CARGA %';
  insert into public.licitacao_empenho_itens (empenho_id, item_id, quantidade)
    select e.id, it.id, 1 from public.licitacao_empenhos e join public.licitacao_instrumento_itens it on it.instrumento_id = e.instrumento_id join public.licitacao_instrumentos i on i.id = e.instrumento_id
     where i.numero like 'CARGA ZZTESTE CARGA %';
  execute 'set local role authenticated';
  perform count(*) from public.licitacao_instrumentos_saldos();
  t0 := clock_timestamp(); select count(*) into n from public.licitacao_instrumentos_saldos(); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when n = 32 and ms < 150 then 'OK    o resumo de 32 instrumentos (30 de carga com 3.000 linhas de empenho, mais os 2 do teste) em ' || round(ms) || ' ms' else '<< FALHA resumo: ' || n || ' instrumentos em ' || round(ms) || ' ms' end) || E'\n';
  select id into iid2 from public.licitacao_instrumentos where numero like 'CARGA ZZTESTE CARGA %' limit 1;
  t0 := clock_timestamp();
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid2, 'numero_ne', 'NE-NOVA', 'forma', 'gerenciador',
        'itens', (select jsonb_agg(jsonb_build_object('item_id', it.id, 'quantidade', 1)) from public.licitacao_instrumento_itens it where it.instrumento_id = iid2)));
  ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when (j->>'ok')::boolean and ms < 150 then 'OK    registrar um empenho de 10 linhas numa ata com 100 linhas em ' || round(ms) || ' ms' else '<< FALHA empenho na ata carregada: ' || round(ms) || ' ms ' || j::text end) || E'\n';
  execute 'reset role';
  t0 := clock_timestamp(); perform count(*) from public.licitacao_instrumentos_saldos(); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || 'INFO  o mesmo resumo como dono do banco (sem as politicas): ' || round(ms) || ' ms' || E'\n';

  raise exception 'TESTE INSTRUMENTOS L3A%', E'\n' || r;
end $teste$;
