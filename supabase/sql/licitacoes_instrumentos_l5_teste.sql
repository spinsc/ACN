-- Teste de licitacoes_instrumentos_l5.sql (01/12/2026): TUDO DESFEITO no fim (o relatorio volta na mensagem de erro "TESTE INSTRUMENTOS L5").
-- Roda como a conta de teste ZZTESTE; o perfil, as abas e o "Ver valores" dela sao trocados por instantes (desfeito junto) para provar quem pode e quem nao pode.
-- Qualquer linha com "<< FALHA" e defeito. As licitacoes, atas, empenhos, entregas e notas usados sao criados aqui dentro e somem com o desfazer.
-- O Calendario e provado com pessoas REAIS do banco (uma do perfil Licitacoes e uma de outro perfil, que so recebe o aviso se for o responsavel da ata): nada delas e gravado, so lido.
-- A prova de ponta a ponta chama a rotina das 8h (`calendario_avisar`) DENTRO da transacao: os avisos que ela cria (e os que ela renova) somem no desfazer; ela nao roda em fim de semana.
-- Os dias dos avisos sao trocados aqui dentro (UPDATE direto como dono do banco) para provar cada etapa; no fim tudo volta sozinho com o desfazer.
do $teste$
declare
  r text := ''; n int; n2 int; n3 int; j jsonb; txt text; mal text; ts_cfg timestamptz; ts_cfg2 timestamptz; t0 timestamptz; ms numeric; nfalhas int;
  lv uuid; iid uuid; iid2 uuid; i1 uuid; i2 uuid; ep uuid; ee uuid; ex uuid; nt1 uuid; nt2 uuid; nt3 uuid; nt4 uuid; nt5 uuid; u_lic uuid; u_resp uuid; u_resp_nome text; menc uuid;
  eu constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  caso record;
begin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) values ('ZZTESTE PE 1/2026', 'ZZTESTE ORGAO', 'ZZTESTE portal', 'Vencida', 'ACN') returning id into lv;
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["licitacoes"]'::jsonb, ver_valores = true where id = eu;
  select id into u_lic from public.auth_usuarios where coalesce(ativo, false) and lower(email) not like '%@teste.acn.invalid' and perfil in ('Licitações', 'Gerente de Licitações') order by id limit 1;
  select id, nome into u_resp, u_resp_nome from public.auth_usuarios
   where coalesce(ativo, false) and lower(email) not like '%@teste.acn.invalid' and perfil not in ('Licitações', 'Gerente de Licitações') and auth_id is not null order by id limit 1;
  r := r || (case when u_lic is not null and u_resp is not null then 'OK    achei uma pessoa real do perfil Licitacoes e outra de outro perfil para provar quem recebe o aviso (so leitura)' else '<< FALHA nao achei as duas pessoas reais do teste do Calendario' end) || E'\n';

  -- 1) a tabela de configuracao: uma linha so, nasce com os padroes, o banco recusa dia estranho e nao deixa apagar
  select count(*) into n from public.licitacao_alertas_config;
  update public.licitacao_alertas_config set vigencia_ativo = default, vigencia_dias = default, entrega_ativo = default, entrega_dias = default, dias_apos = default,
         sem_empenho_ativo = default, sem_empenho_dias = default, pagamento_ativo = default, pagamento_tolerancia_dias = default, anterior = null;
  select count(*) into n2 from public.licitacao_alertas_config where unica and vigencia_ativo and vigencia_dias = '{60,30,7}' and entrega_ativo and entrega_dias = '{15,5}' and dias_apos = 15
     and sem_empenho_ativo and sem_empenho_dias = 60 and pagamento_ativo and pagamento_tolerancia_dias = 0;
  r := r || (case when n = 1 and n2 = 1 then 'OK    a configuracao e uma linha so e os padroes sao: vigencia 60/30/7, entrega 15/5, 15 dias depois da data, sem empenho a partir de 60 dias, pagamento sem tolerancia' else '<< FALHA configuracao inicial: ' || n || '/' || n2 end) || E'\n';
  n := 0; n2 := 0;
  foreach txt in array array['vigencia_dias = ''{}''', 'vigencia_dias = ''{60,60}''', 'vigencia_dias = ''{0}''', 'vigencia_dias = ''{366}''', 'vigencia_dias = ''{1,2,3,4,5}''',
                             'entrega_dias = ''{181}''', 'entrega_dias = ''{15,15}''', 'dias_apos = 61', 'sem_empenho_dias = 0', 'pagamento_tolerancia_dias = 61'] loop
    begin execute 'update public.licitacao_alertas_config set ' || txt; n2 := n2 + 1;
    exception when check_violation then n := n + 1; end;
  end loop;
  r := r || (case when n = 10 and n2 = 0 then 'OK    o proprio banco recusa lista de dias vazia, repetida, com zero, acima do maximo ou com mais de 4 numeros, e numero avulso fora da faixa (10 de 10)' else '<< FALHA restricoes da tabela: recusou ' || n || ', deixou passar ' || n2 end) || E'\n';
  begin delete from public.licitacao_alertas_config; r := r || '<< FALHA a linha unica foi apagada' || E'\n';
  exception when raise_exception then r := r || 'OK    a linha unica da configuracao nao se apaga (gatilho)' || E'\n'; end;
  begin insert into public.licitacao_alertas_config (unica) values (true); r := r || '<< FALHA entrou uma segunda linha' || E'\n';
  exception when unique_violation then r := r || 'OK    nao existe segunda linha de configuracao' || E'\n'; end;
  r := r || (case when has_table_privilege('authenticated', 'public.licitacao_alertas_config', 'select')
                   and not has_table_privilege('authenticated', 'public.licitacao_alertas_config', 'insert') and not has_table_privilege('authenticated', 'public.licitacao_alertas_config', 'update')
                   and not has_table_privilege('authenticated', 'public.licitacao_alertas_config', 'delete') and not has_table_privilege('authenticated', 'public.licitacao_alertas_config', 'truncate')
                   and not has_table_privilege('anon', 'public.licitacao_alertas_config', 'select') and not has_table_privilege('anon', 'public.licitacao_alertas_config', 'insert')
             then 'OK    quem entrou so le a tabela de configuracao (sem escrita direta) e a chave publica nao tem direito nenhum' else '<< FALHA direitos da tabela' end) || E'\n';
  r := r || (case when has_function_privilege('authenticated', 'public.licitacao_alertas_config_ler()', 'execute') and has_function_privilege('authenticated', 'public.licitacao_alertas_config_gravar(jsonb,timestamptz)', 'execute')
                   and not has_function_privilege('anon', 'public.licitacao_alertas_config_ler()', 'execute') and not has_function_privilege('anon', 'public.licitacao_alertas_config_gravar(jsonb,timestamptz)', 'execute')
             then 'OK    ler e ajustar os dias: so quem entrou executa' else '<< FALHA direito de execucao de ler/gravar' end) || E'\n';
  r := r || (case when not has_function_privilege('authenticated', 'public.calendario_alvos(date)', 'execute') and not has_function_privilege('anon', 'public.calendario_alvos(date)', 'execute')
                   and not has_function_privilege('authenticated', 'public.licitacao_dias_do_json(jsonb,integer,text)', 'execute') and not has_function_privilege('anon', 'public.licitacao_dias_do_json(jsonb,integer,text)', 'execute')
                   and not has_function_privilege('authenticated', 'public.licitacao_inteiro_do_json(jsonb,integer,integer,text)', 'execute') and not has_function_privilege('authenticated', 'public.licitacao_marca_do_json(jsonb,text)', 'execute')
                   and not has_function_privilege('authenticated', 'public.licitacao_dias_validos(integer[],integer)', 'execute') and not has_function_privilege('authenticated', 'public.licitacao_alertas_config_json(public.licitacao_alertas_config)', 'execute')
                   and not has_function_privilege('authenticated', 'public.licitacao_alertas_config_nao_apaga()', 'execute')
             then 'OK    a rotina dos avisos e os ajudantes continuam fechados para quem entrou e para a chave publica' else '<< FALHA ajudante ou rotina exposta' end) || E'\n';
  select string_agg(coluna, ',' order by coluna) into txt from public.pessoa_colunas where pessoa_colunas.tabela = 'licitacao_alertas_config';
  select count(*) into n from information_schema.columns where table_schema = 'public' and table_name = 'licitacao_alertas_config' and column_name = 'atualizado_por_nome_pessoa_id';
  r := r || (case when txt = 'atualizado_por_nome' and n = 1 then 'OK    a coluna de pessoa da configuracao tem o ID ao lado (renomear o usuario acompanha)' else '<< FALHA coluna de pessoa: ' || coalesce(txt, '-') || '/' || n end) || E'\n';

  -- 2) ler: quem tem a aba le; sem a aba nao le; so Admin e Gerente de Licitacoes ajustam
  execute 'set local role authenticated';
  j := public.licitacao_alertas_config_ler();
  r := r || (case when (j->>'ok')::boolean and not (j->>'pode_ajustar')::boolean and j->'config'->'vigencia_dias' = '[60,30,7]'::jsonb and j->'config'->'entrega_dias' = '[15,5]'::jsonb
                   and not (j->'config' ? 'unica') and not (j->'config' ? 'anterior') and (j->'config'->>'dias_apos')::int = 15 and (j->'config'->>'sem_empenho_dias')::int = 60
                   and (j->'config'->>'pagamento_tolerancia_dias')::int = 0 and (j->'config'->>'atualizado_em') is not null
             then 'OK    quem tem a aba Licitacoes le a configuracao (sem os campos internos) e a tela sabe que ele nao pode ajustar' else '<< FALHA ler: ' || j::text end) || E'\n';
  ts_cfg := (j->'config'->>'atualizado_em')::timestamptz;
  execute 'reset role'; update public.auth_usuarios set abas_permitidas = '["rh"]'::jsonb where id = eu; execute 'set local role authenticated';
  j := public.licitacao_alertas_config_ler();
  select count(*) into n from public.licitacao_alertas_config;
  r := r || (case when j->>'codigo' = 'LC000' and n = 0 then 'OK    sem a aba Licitacoes a funcao recusa e a tabela vem vazia' else '<< FALHA sem a aba: ' || j::text || '/' || n end) || E'\n';
  j := public.licitacao_alertas_config_gravar('{"dias_apos": 7}'::jsonb, null);
  r := r || (case when j->>'codigo' = 'LC000' then 'OK    sem a aba Licitacoes ajustar tambem recusa' else '<< FALHA ajustar sem a aba: ' || j::text end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set abas_permitidas = '["licitacoes"]'::jsonb where id = eu; execute 'set local role authenticated';
  mal := '';
  for caso in select * from (values ('Almoxarifado', false), ('Licitações', false), ('Gerente de Licitações', true), ('Admin', true)) v(perfil, pode) loop
    execute 'reset role'; update public.auth_usuarios set perfil = caso.perfil where id = eu; execute 'set local role authenticated';
    j := public.licitacao_alertas_config_ler();
    if not (j->>'ok')::boolean or (j->>'pode_ajustar')::boolean is distinct from caso.pode then mal := mal || ' [ler ' || caso.perfil || ': ' || j::text || ']'; end if;
    j := public.licitacao_alertas_config_gravar('{"dias_apos": 15}'::jsonb, null);
    if caso.pode and not ((j->>'ok')::boolean and (j->>'sem_mudanca')::boolean) then mal := mal || ' [ajustar ' || caso.perfil || ': ' || j::text || ']'; end if;
    if not caso.pode and (j->>'codigo' is distinct from 'LC001') then mal := mal || ' [ajustar ' || caso.perfil || ' devia recusar: ' || j::text || ']'; end if;
  end loop;
  r := r || (case when mal = '' then 'OK    so o Admin e o Gerente de Licitacoes ajustam (Almoxarifado e Licitacoes recebem LC001); os quatro leem' else '<< FALHA quem pode ajustar:' || mal end) || E'\n';

  -- 3) ajustar: o que o banco recusa (e que nada grava quando algo esta errado), o que grava, a trava de quem abriu antes
  execute 'reset role'; update public.auth_usuarios set perfil = 'Gerente de Licitações' where id = eu; execute 'set local role authenticated';
  mal := '';
  for caso in select * from (values
      ('{"vigencia_dias": []}'::jsonb, 'LC010'), ('{"vigencia_dias": [1,2,3,4,5]}'::jsonb, 'LC010'), ('{"vigencia_dias": "60"}'::jsonb, 'LC010'), ('{"vigencia_dias": null}'::jsonb, 'LC010'),
      ('{"vigencia_dias": ["abc"]}'::jsonb, 'LC011'), ('{"vigencia_dias": [0]}'::jsonb, 'LC011'), ('{"vigencia_dias": [366]}'::jsonb, 'LC011'), ('{"vigencia_dias": [30.5]}'::jsonb, 'LC011'),
      ('{"vigencia_dias": [60, 60]}'::jsonb, 'LC012'), ('{"entrega_dias": [181]}'::jsonb, 'LC011'), ('{"dias_apos": 61}'::jsonb, 'LC011'), ('{"dias_apos": -1}'::jsonb, 'LC011'),
      ('{"sem_empenho_dias": 0}'::jsonb, 'LC011'), ('{"pagamento_tolerancia_dias": 61}'::jsonb, 'LC011'),
      ('{"vigencia_ativo": "sim"}'::jsonb, 'LC013'), ('{"pagamento_ativo": null}'::jsonb, 'LC013'),
      ('{"vigencia_dias": [90, 45], "dias_apos": 99}'::jsonb, 'LC011')) v(dados, codigo) loop
    j := public.licitacao_alertas_config_gravar(caso.dados, ts_cfg);
    if (j->>'ok')::boolean or j->>'codigo' is distinct from caso.codigo then mal := mal || ' [' || caso.dados::text || ' -> ' || j::text || ']'; end if;
  end loop;
  select count(*) into n from public.licitacao_alertas_config where vigencia_dias = '{60,30,7}' and dias_apos = 15 and anterior is null and atualizado_em = ts_cfg;
  r := r || (case when mal = '' and n = 1 then 'OK    17 pedidos errados recusados com o codigo certo (lista vazia, grande, repetida, texto, zero, acima do maximo, decimal, marca que nao e verdadeiro ou falso) e nada foi gravado, nem o lado bom do ultimo' else '<< FALHA recusas:' || mal || ' / intacta: ' || n end) || E'\n';
  j := public.licitacao_alertas_config_gravar('{"vigencia_dias": [7, 90, 30], "entrega_dias": ["20", 10], "dias_apos": 10, "sem_empenho_dias": "45", "pagamento_tolerancia_dias": 2, "pagamento_ativo": false}'::jsonb, ts_cfg);
  r := r || (case when (j->>'ok')::boolean and j->'config'->'vigencia_dias' = '[90,30,7]'::jsonb and j->'config'->'entrega_dias' = '[20,10]'::jsonb and (j->'config'->>'dias_apos')::int = 10
                   and (j->'config'->>'sem_empenho_dias')::int = 45 and (j->'config'->>'pagamento_tolerancia_dias')::int = 2 and not (j->'config'->>'pagamento_ativo')::boolean and (j->>'sem_mudanca') is null
             then 'OK    ajustar grava, ordena os dias do maior para o menor e aceita numero escrito como texto' else '<< FALHA ajustar: ' || j::text end) || E'\n';
  ts_cfg2 := (j->'config'->>'atualizado_em')::timestamptz;
  execute 'reset role';
  select count(*) into n from public.licitacao_alertas_config where anterior->'vigencia_dias' = '[60,30,7]'::jsonb and (anterior->>'dias_apos')::int = 15 and (anterior->>'pagamento_ativo')::boolean
     and atualizado_por_nome = (select nome from public.auth_usuarios where id = eu) and atualizado_por_nome_pessoa_id = eu and atualizado_em = ts_cfg2 and ts_cfg2 > ts_cfg;
  r := r || (case when n = 1 then 'OK    a linha guarda o que valia antes, quem ajustou (com o ID) e o novo carimbo' else '<< FALHA historico do ajuste: ' || n end) || E'\n';
  execute 'set local role authenticated';
  j := public.licitacao_alertas_config_gravar('{"vigencia_dias": [30, 90, 7], "dias_apos": "10"}'::jsonb, ts_cfg2);
  r := r || (case when (j->>'ok')::boolean and (j->>'sem_mudanca')::boolean and (j->'config'->>'atualizado_em')::timestamptz = ts_cfg2 then 'OK    pedir o mesmo que ja vale nao muda nada nem renova o carimbo' else '<< FALHA sem mudanca: ' || j::text end) || E'\n';
  j := public.licitacao_alertas_config_gravar('{"dias_apos": 20}'::jsonb, ts_cfg);
  r := r || (case when not (j->>'ok')::boolean and j->>'codigo' = 'LC002' and (j->>'reler')::boolean then 'OK    quem abriu a janela antes de outra pessoa ajustar recebe LC002 e a ordem de reler' else '<< FALHA trava do carimbo: ' || j::text end) || E'\n';
  j := public.licitacao_alertas_config_gravar('{"dias_apos": 20}'::jsonb, ts_cfg2);
  r := r || (case when (j->>'ok')::boolean and (j->'config'->>'dias_apos')::int = 20 then 'OK    com o carimbo certo o ajuste passa' else '<< FALHA ajuste com carimbo certo: ' || j::text end) || E'\n';
  execute 'reset role';
  update public.licitacao_alertas_config set vigencia_ativo = default, vigencia_dias = default, entrega_ativo = default, entrega_dias = default, dias_apos = default,
         sem_empenho_ativo = default, sem_empenho_dias = default, pagamento_ativo = default, pagamento_tolerancia_dias = default, anterior = null;

  -- 4) os dados do Calendario: uma ata (um empenho pendente, outro todo entregue) e um contrato sem empenho, como a conta de teste
  update public.auth_usuarios set perfil = 'Almoxarifado' where id = eu; execute 'set local role authenticated';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', 'PE 1/2026', 'empresa', 'ACN', 'vigencia_inicio', hoje - 30, 'vigencia_fim', hoje + 300,
        'orgao_gerenciador', 'SENASP', 'esfera', 'federal', 'aceita_adesao', true));
  iid := (j->>'id')::uuid;
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'CT 7/2026', 'empresa', 'Detech', 'vigencia_fim', hoje + 300));
  iid2 := (j->>'id')::uuid;
  j := public.licitacao_itens_gravar(iid, jsonb_build_array(jsonb_build_object('numero', '1', 'descricao', 'Carreta UTV', 'unidade', 'un', 'quantidade_registrada', 1000, 'valor_unitario', 10)));
  j := public.licitacao_itens_gravar(iid2, jsonb_build_array(jsonb_build_object('numero', '1', 'descricao', 'Servico mensal', 'unidade', 'mes', 'quantidade_registrada', 100)));
  select id into i1 from public.licitacao_instrumento_itens where instrumento_id = iid and numero = '1';
  select id into i2 from public.licitacao_instrumento_itens where instrumento_id = iid2 and numero = '1';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-P', 'forma', 'gerenciador', 'data_limite', hoje + 10,
        'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 10))));
  ep := (j->>'id')::uuid;
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid, 'numero_ne', 'NE-E', 'forma', 'gerenciador', 'data_limite', hoje + 10,
        'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5))));
  ee := (j->>'id')::uuid;
  j := public.licitacao_entrega_gravar(null, jsonb_build_object('empenho_id', ee, 'data_entrega', hoje - 1, 'itens', jsonb_build_array(jsonb_build_object('item_id', i1, 'quantidade', 5))));
  r := r || (case when iid is not null and iid2 is not null and i1 is not null and i2 is not null and ep is not null and ee is not null and (j->>'ok')::boolean and (j->>'completa')::boolean
             then 'OK    o preparo: uma ata com 2 empenhos (um pendente e outro todo entregue) e um contrato sem empenho' else '<< FALHA preparo: ' || coalesce(j::text, '-') end) || E'\n';
  execute 'reset role';

  -- 5) VIGENCIA em etapas (padrao 60/30/7): cada data cai na etapa certa e a chave leva a etapa
  mal := '';
  for caso in select * from (values (61, null), (60, '60'), (45, '60'), (31, '60'), (30, '30'), (29, '30'), (8, '30'), (7, '7'), (1, '7'), (0, '7'), (-1, '7'), (-15, '7'), (-16, null)) v(dias, etapa) loop
    update public.licitacao_instrumentos set vigencia_fim = hoje + caso.dias where id = iid2;
    select count(*), string_agg(split_part(a.ref_id, '#', 2), ',') into n, txt from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_vigencia' and a.ref_id like iid2::text || '#%';
    if not ((caso.etapa is null and n = 0) or (caso.etapa is not null and n = 1 and txt = caso.etapa)) then mal := mal || ' [' || caso.dias || ' dias: veio ' || n || '/' || coalesce(txt, '-') || ']'; end if;
  end loop;
  r := r || (case when mal = '' then 'OK    a vigencia cai na etapa certa nas 13 datas (61 dias antes e 16 depois ficam de fora; 60, 45 e 31 -> etapa 60; 30, 29 e 8 -> 30; 7, 1, 0, -1 e -15 -> 7)' else '<< FALHA etapas da vigencia:' || mal end) || E'\n';
  update public.licitacao_instrumentos set vigencia_fim = hoje + 45 where id = iid2;
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid2::text || '#60' and a.dia = hoje + 45 and a.dias_atraso = -45 and a.titulo = 'Contrato CT 7/2026' and a.aba_destino = 'licitacoes'
     and a.texto_pronto = 'Contrato CT 7/2026 vence em 45 dias (' || to_char(hoje + 45, 'DD/MM/YYYY') || '). Confira a vigência: prorrogue ou encerre.';
  r := r || (case when n = 1 then 'OK    o aviso de 45 dias: chave #60, texto "vence em 45 dias" e a aba Licitacoes' else '<< FALHA aviso de 45 dias' end) || E'\n';
  update public.licitacao_instrumentos set vigencia_fim = hoje where id = iid2;
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid2::text || '#7' and a.dias_atraso = 0
     and a.texto_pronto = 'Contrato CT 7/2026 vence hoje (' || to_char(hoje, 'DD/MM/YYYY') || '). Confira a vigência: prorrogue ou encerre.';
  update public.licitacao_instrumentos set vigencia_fim = hoje - 1 where id = iid2;
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid2::text || '#7' and a.dias_atraso = 1
     and a.texto_pronto = 'Contrato CT 7/2026 venceu em ' || to_char(hoje - 1, 'DD/MM/YYYY') || ' (há 1 dia). Confira a vigência: prorrogue ou encerre.';
  r := r || (case when n = 1 and n2 = 1 then 'OK    "vence hoje" e "venceu ... (ha 1 dia)" dizem a verdade na etapa dos 7 dias' else '<< FALHA textos de hoje e de ontem: ' || n || '/' || n2 end) || E'\n';
  -- a chave de cada etapa e DIFERENTE: dispensar ("Ja cuidei") uma nao cala as outras (a rotina compara a chave inteira)
  update public.licitacao_instrumentos set vigencia_fim = hoje + 45 where id = iid2;
  select count(distinct a.fonte || ':' || a.ref_id || ':' || a.dia::text), count(*) into n, n2
    from (select 0 as k union all select 20 union all select 40) q cross join lateral public.calendario_alvos(hoje + q.k) a
   where a.usuario_id = u_lic and a.fonte = 'contrato_vigencia' and a.ref_id like iid2::text || '#%';
  r := r || (case when n = 3 and n2 = 3 then 'OK    com 45, 25 e 5 dias para o fim a mesma ata gera TRES chaves diferentes (#60, #30 e #7): o "Ja cuidei" de uma nao cala as outras' else '<< FALHA chaves por etapa: ' || n || '/' || n2 end) || E'\n';
  -- situacao parada nao avisa; ata com o aviso desligado nao avisa
  update public.licitacao_instrumentos set situacao = 'suspenso' where id = iid2;
  select count(*) into n from public.calendario_alvos(hoje) a where a.fonte = 'contrato_vigencia' and a.ref_id like iid2::text || '#%';
  update public.licitacao_instrumentos set situacao = 'encerrado' where id = iid2;
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.fonte = 'contrato_vigencia' and a.ref_id like iid2::text || '#%';
  update public.licitacao_instrumentos set situacao = 'em_vigor' where id = iid2;
  r := r || (case when n = 0 and n2 = 0 then 'OK    contrato suspenso ou encerrado nao avisa a vigencia' else '<< FALHA avisou instrumento parado: ' || n || '/' || n2 end) || E'\n';
  -- os dias editados mandam: 90 e 10 antes, 3 dias depois
  update public.licitacao_alertas_config set vigencia_dias = '{90,10}';
  mal := '';
  for caso in select * from (values (91, null), (90, '90'), (80, '90'), (11, '90'), (10, '10'), (0, '10'), (-15, '10'), (-16, null)) v(dias, etapa) loop
    update public.licitacao_instrumentos set vigencia_fim = hoje + caso.dias where id = iid2;
    select count(*), string_agg(split_part(a.ref_id, '#', 2), ',') into n, txt from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_vigencia' and a.ref_id like iid2::text || '#%';
    if not ((caso.etapa is null and n = 0) or (caso.etapa is not null and n = 1 and txt = caso.etapa)) then mal := mal || ' [' || caso.dias || ' dias: veio ' || n || '/' || coalesce(txt, '-') || ']'; end if;
  end loop;
  update public.licitacao_alertas_config set dias_apos = 3;
  for caso in select * from (values (-3, '10'), (-4, null)) v(dias, etapa) loop
    update public.licitacao_instrumentos set vigencia_fim = hoje + caso.dias where id = iid2;
    select count(*), string_agg(split_part(a.ref_id, '#', 2), ',') into n, txt from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_vigencia' and a.ref_id like iid2::text || '#%';
    if not ((caso.etapa is null and n = 0) or (caso.etapa is not null and n = 1 and txt = caso.etapa)) then mal := mal || ' [depois, ' || caso.dias || ' dias: veio ' || n || '/' || coalesce(txt, '-') || ']'; end if;
  end loop;
  update public.licitacao_alertas_config set vigencia_ativo = false;
  update public.licitacao_instrumentos set vigencia_fim = hoje + 5 where id = iid2;
  select count(*) into n from public.calendario_alvos(hoje) a where a.fonte = 'contrato_vigencia' and a.ref_id like iid2::text || '#%';
  if n <> 0 then mal := mal || ' [desligado ainda avisou ' || n || ']'; end if;
  r := r || (case when mal = '' then 'OK    os dias editados mandam (90 e 10 antes, 3 depois) e a vigencia desligada nao avisa' else '<< FALHA vigencia com os dias editados:' || mal end) || E'\n';
  update public.licitacao_alertas_config set vigencia_ativo = default, vigencia_dias = default, dias_apos = default;
  update public.licitacao_instrumentos set vigencia_fim = hoje + 300 where id = iid2;

  -- 6) ENTREGA em etapas (padrao 15/5, as mesmas chaves de antes) e o empenho todo entregue nunca avisa
  mal := '';
  for caso in select * from (values (16, null), (15, '15'), (6, '15'), (5, '5'), (0, '5'), (-15, '5'), (-16, null)) v(dias, etapa) loop
    update public.licitacao_empenhos set data_limite = hoje + caso.dias where id = ep;
    select count(*), string_agg(split_part(a.ref_id, '#', 3), ',') into n, txt from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_entrega' and a.ref_id like iid::text || '#' || ep::text || '#%';
    if not ((caso.etapa is null and n = 0) or (caso.etapa is not null and n = 1 and txt = caso.etapa)) then mal := mal || ' [' || caso.dias || ' dias: veio ' || n || '/' || coalesce(txt, '-') || ']'; end if;
  end loop;
  r := r || (case when mal = '' then 'OK    a entrega cai na etapa certa nas 7 datas e as chaves continuam #15 e #5, como antes (16 dias antes e 16 depois ficam de fora)' else '<< FALHA etapas da entrega:' || mal end) || E'\n';
  select count(*) into n from public.calendario_alvos(hoje) a where a.fonte = 'contrato_entrega' and a.ref_id like iid::text || '#' || ee::text || '#%';
  r := r || (case when n = 0 then 'OK    o empenho todo entregue nao gera aviso' else '<< FALHA avisou empenho entregue: ' || n end) || E'\n';
  update public.licitacao_alertas_config set entrega_dias = '{20,10,3}';
  mal := '';
  for caso in select * from (values (21, null), (20, '20'), (11, '20'), (10, '10'), (4, '10'), (3, '3'), (0, '3'), (-15, '3'), (-16, null)) v(dias, etapa) loop
    update public.licitacao_empenhos set data_limite = hoje + caso.dias where id = ep;
    select count(*), string_agg(split_part(a.ref_id, '#', 3), ',') into n, txt from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_entrega' and a.ref_id like iid::text || '#' || ep::text || '#%';
    if not ((caso.etapa is null and n = 0) or (caso.etapa is not null and n = 1 and txt = caso.etapa)) then mal := mal || ' [' || caso.dias || ' dias: veio ' || n || '/' || coalesce(txt, '-') || ']'; end if;
  end loop;
  update public.licitacao_alertas_config set dias_apos = 5;
  for caso in select * from (values (-5, '3'), (-6, null)) v(dias, etapa) loop
    update public.licitacao_empenhos set data_limite = hoje + caso.dias where id = ep;
    select count(*), string_agg(split_part(a.ref_id, '#', 3), ',') into n, txt from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_entrega' and a.ref_id like iid::text || '#' || ep::text || '#%';
    if not ((caso.etapa is null and n = 0) or (caso.etapa is not null and n = 1 and txt = caso.etapa)) then mal := mal || ' [depois, ' || caso.dias || ' dias: veio ' || n || '/' || coalesce(txt, '-') || ']'; end if;
  end loop;
  update public.licitacao_alertas_config set entrega_ativo = false;
  update public.licitacao_empenhos set data_limite = hoje + 2 where id = ep;
  select count(*) into n from public.calendario_alvos(hoje) a where a.fonte = 'contrato_entrega' and a.ref_id like iid::text || '#' || ep::text || '#%';
  if n <> 0 then mal := mal || ' [desligado ainda avisou ' || n || ']'; end if;
  r := r || (case when mal = '' then 'OK    os dias editados mandam na entrega (20, 10 e 3 antes; 5 depois) e a entrega desligada nao avisa' else '<< FALHA entrega com os dias editados:' || mal end) || E'\n';
  update public.licitacao_alertas_config set entrega_ativo = default, entrega_dias = default, dias_apos = default;
  update public.licitacao_empenhos set data_limite = hoje + 10 where id = ep;

  -- 7) ATA OU CONTRATO SEM EMPENHO: vence nos proximos 60 dias (ou venceu ha ate 15) em vigor e sem nenhum empenho ativo
  mal := '';
  for caso in select * from (values (61, null), (60, 'x'), (30, 'x'), (0, 'x'), (-1, 'x'), (-15, 'x'), (-16, null)) v(dias, etapa) loop
    update public.licitacao_instrumentos set vigencia_fim = hoje + caso.dias where id = iid2;
    select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_sem_empenho' and a.ref_id = iid2::text;
    if not ((caso.etapa is null and n = 0) or (caso.etapa is not null and n = 1)) then mal := mal || ' [' || caso.dias || ' dias: veio ' || n || ']'; end if;
  end loop;
  r := r || (case when mal = '' then 'OK    o aviso "sem empenho" nasce de 60 dias antes do fim ate 15 depois, uma vez por contrato (chave sem etapa)' else '<< FALHA aviso sem empenho:' || mal end) || E'\n';
  update public.licitacao_instrumentos set vigencia_fim = hoje + 30 where id = iid2;
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid2::text and a.fonte = 'contrato_sem_empenho' and a.dia = hoje + 30 and a.dias_atraso = -30
     and a.titulo = 'Contrato CT 7/2026 sem empenho' and a.aba_destino = 'licitacoes'
     and a.texto_pronto = 'Contrato CT 7/2026 vence em 30 dias (' || to_char(hoje + 30, 'DD/MM/YYYY') || ') e ainda não tem nenhum empenho registrado. Registre o primeiro empenho ou, se não vai usar, encerre o contrato.';
  update public.licitacao_instrumentos set vigencia_fim = hoje where id = iid2;
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid2::text and a.fonte = 'contrato_sem_empenho'
     and a.texto_pronto = 'Contrato CT 7/2026 vence hoje (' || to_char(hoje, 'DD/MM/YYYY') || ') e não tem nenhum empenho registrado. Registre o primeiro empenho ou, se não vai usar, encerre o contrato.';
  update public.licitacao_instrumentos set vigencia_fim = hoje - 3, tipo = 'ata_srp' where id = iid2;
  select count(*) into n3 from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.ref_id = iid2::text and a.fonte = 'contrato_sem_empenho' and a.titulo = 'Ata CT 7/2026 sem empenho'
     and a.texto_pronto = 'Ata CT 7/2026 venceu em ' || to_char(hoje - 3, 'DD/MM/YYYY') || ' (há 3 dias) sem nenhum empenho registrado. Registre o primeiro empenho ou, se não vai usar, encerre a ata.';
  update public.licitacao_instrumentos set tipo = 'contrato' where id = iid2;
  r := r || (case when n = 1 and n2 = 1 and n3 = 1 then 'OK    os textos do aviso "sem empenho": vence em 30 dias, vence hoje, e a ata que venceu ha 3 dias ("encerre a ata")' else '<< FALHA textos sem empenho: ' || n || '/' || n2 || '/' || n3 end) || E'\n';
  -- so em vigor, so sem empenho ativo, e os dias e a marca da configuracao mandam
  update public.licitacao_instrumentos set vigencia_fim = hoje + 20, situacao = 'suspenso' where id = iid2;
  select count(*) into n from public.calendario_alvos(hoje) a where a.fonte = 'contrato_sem_empenho' and a.ref_id = iid2::text;
  update public.licitacao_instrumentos set situacao = 'encerrado' where id = iid2;
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.fonte = 'contrato_sem_empenho' and a.ref_id = iid2::text;
  update public.licitacao_instrumentos set situacao = 'em_vigor' where id = iid2;
  update public.licitacao_instrumentos set vigencia_fim = hoje + 20 where id = iid;
  select count(*) into n3 from public.calendario_alvos(hoje) a where a.fonte = 'contrato_sem_empenho' and a.ref_id = iid::text;
  update public.licitacao_instrumentos set vigencia_fim = hoje + 300 where id = iid;
  r := r || (case when n = 0 and n2 = 0 and n3 = 0 then 'OK    suspenso, encerrado e a ata que ja tem empenho ativo nao geram o aviso "sem empenho"' else '<< FALHA sem empenho indevido: ' || n || '/' || n2 || '/' || n3 end) || E'\n';
  update public.licitacao_alertas_config set sem_empenho_dias = 30;
  update public.licitacao_instrumentos set vigencia_fim = hoje + 31 where id = iid2;
  select count(*) into n from public.calendario_alvos(hoje) a where a.fonte = 'contrato_sem_empenho' and a.ref_id = iid2::text;
  update public.licitacao_instrumentos set vigencia_fim = hoje + 30 where id = iid2;
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_sem_empenho' and a.ref_id = iid2::text;
  update public.licitacao_alertas_config set sem_empenho_ativo = false;
  select count(*) into n3 from public.calendario_alvos(hoje) a where a.fonte = 'contrato_sem_empenho' and a.ref_id = iid2::text;
  r := r || (case when n = 0 and n2 = 1 and n3 = 0 then 'OK    o dia editado manda (30: 31 dias fica de fora, 30 avisa) e o aviso desligado nao avisa' else '<< FALHA sem empenho com a configuracao: ' || n || '/' || n2 || '/' || n3 end) || E'\n';
  update public.licitacao_alertas_config set sem_empenho_ativo = default, sem_empenho_dias = default;
  -- o primeiro empenho tira o aviso; cancelar esse empenho o traz de volta
  update public.licitacao_instrumentos set vigencia_fim = hoje + 20 where id = iid2;
  execute 'set local role authenticated';
  j := public.licitacao_empenho_gravar(null, jsonb_build_object('instrumento_id', iid2, 'numero_ne', 'NE-Z', 'forma', 'gerenciador', 'itens', jsonb_build_array(jsonb_build_object('item_id', i2, 'quantidade', 1))));
  ex := (j->>'id')::uuid;
  execute 'reset role';
  select count(*) into n from public.calendario_alvos(hoje) a where a.fonte = 'contrato_sem_empenho' and a.ref_id = iid2::text;
  execute 'set local role authenticated';
  j := public.licitacao_empenho_cancelar(ex, 'cancelado no teste', null);
  execute 'reset role';
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_sem_empenho' and a.ref_id = iid2::text;
  r := r || (case when ex is not null and (j->>'ok')::boolean and n = 0 and n2 = 1 then 'OK    com um empenho ativo o aviso some; cancelado o empenho (so o cancelado nao conta) o aviso volta' else '<< FALHA empenho x aviso: ' || coalesce(ex::text, '-') || ' ' || coalesce(j::text, '-') || ' ' || n || '/' || n2 end) || E'\n';
  update public.licitacao_instrumentos set vigencia_fim = hoje + 300 where id = iid2;

  -- 8) PAGAMENTO ATRASADO: um aviso por ata com as notas ativas, sem pagamento, de previsto vencido (sem valor em reais no texto)
  execute 'set local role authenticated';
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', ep, 'numero', '1001', 'data_emissao', hoje - 40, 'pagamento_previsto_em', hoje - 5, 'valor_total', 12345.67)); nt1 := (j->>'id')::uuid;
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', ep, 'numero', '1002', 'data_emissao', hoje - 30, 'pagamento_previsto_em', hoje - 3, 'valor_total', 777.77)); nt2 := (j->>'id')::uuid;
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', ep, 'numero', '1003', 'data_emissao', hoje - 10, 'pagamento_previsto_em', hoje + 2, 'valor_total', 500)); nt3 := (j->>'id')::uuid;
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', ep, 'numero', '1004', 'data_emissao', hoje - 50, 'pagamento_previsto_em', hoje - 10, 'pago_em', hoje - 8, 'valor_total', 900, 'valor_pago', 900)); nt4 := (j->>'id')::uuid;
  j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', ep, 'numero', '1005', 'data_emissao', hoje - 60, 'pagamento_previsto_em', hoje - 20, 'valor_total', 300)); nt5 := (j->>'id')::uuid;
  j := public.licitacao_nota_cancelar(nt5, 'lancada por engano no teste', null);
  execute 'reset role';
  select count(*) into n from public.licitacao_notas where instrumento_id = iid and situacao = 'ativa';
  r := r || (case when nt1 is not null and nt2 is not null and nt3 is not null and nt4 is not null and nt5 is not null and (j->>'ok')::boolean and n = 4 then 'OK    o preparo das notas: duas atrasadas, uma que ainda nao venceu, uma ja paga e uma cancelada' else '<< FALHA preparo das notas: ' || n || ' ' || coalesce(j::text, '-') end) || E'\n';
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_pagamento' and a.ref_id = iid::text and a.dia = hoje - 3 and a.dias_atraso = 3
     and a.titulo = 'Pagamento atrasado — ata PE 1/2026' and a.aba_destino = 'licitacoes'
     and a.texto_pronto = 'Ata PE 1/2026: 2 notas fiscais estão com o pagamento atrasado (NF 1001, previsto ' || to_char(hoje - 5, 'DD/MM') || '; NF 1002, previsto ' || to_char(hoje - 3, 'DD/MM')
                          || '). Confira com o órgão e registre o pagamento quando chegar.';
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.fonte = 'contrato_pagamento' and a.ref_id = iid::text and a.usuario_id = u_lic;
  select count(*) into n3 from public.calendario_alvos(hoje) a where a.fonte = 'contrato_pagamento' and a.texto_pronto ~ 'R\$|12345|12\.345|777|900';
  r := r || (case when n = 1 and n2 = 1 and n3 = 0 then 'OK    UM aviso por ata: so as notas ativas, sem pagamento e de previsto vencido (a que ainda nao venceu, a paga e a cancelada ficam de fora); a chave leva o ultimo previsto vencido e o texto nao traz valor em reais' else '<< FALHA aviso de pagamento: ' || n || '/' || n2 || '/' || n3 end) || E'\n';
  update public.licitacao_alertas_config set pagamento_tolerancia_dias = 3;
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_pagamento' and a.ref_id = iid::text and a.dia = hoje - 5
     and a.texto_pronto = 'Ata PE 1/2026: 1 nota fiscal está com o pagamento atrasado (NF 1001, previsto ' || to_char(hoje - 5, 'DD/MM') || '). Confira com o órgão e registre o pagamento quando chegar.';
  update public.licitacao_alertas_config set pagamento_tolerancia_dias = 5;
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.fonte = 'contrato_pagamento' and a.ref_id = iid::text;
  update public.licitacao_alertas_config set pagamento_tolerancia_dias = 0, pagamento_ativo = false;
  select count(*) into n3 from public.calendario_alvos(hoje) a where a.fonte = 'contrato_pagamento' and a.ref_id = iid::text;
  r := r || (case when n = 1 and n2 = 0 and n3 = 0 then 'OK    a tolerancia manda (3 dias: so a nota de 5 dias atras; 5 dias: nenhuma) e o aviso desligado nao avisa' else '<< FALHA tolerancia e desligar: ' || n || '/' || n2 || '/' || n3 end) || E'\n';
  update public.licitacao_alertas_config set pagamento_ativo = default, pagamento_tolerancia_dias = default;
  -- registrar o pagamento tira a nota do aviso; a ata encerrada continua avisando (o pagamento costuma vir depois do fim)
  update public.licitacao_notas set pago_em = hoje where id in (nt1, nt2);
  select count(*) into n from public.calendario_alvos(hoje) a where a.fonte = 'contrato_pagamento' and a.ref_id = iid::text;
  update public.licitacao_notas set pago_em = null where id in (nt1, nt2);
  update public.licitacao_instrumentos set situacao = 'encerrado' where id = iid;
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_pagamento' and a.ref_id = iid::text;
  update public.licitacao_instrumentos set situacao = 'em_vigor' where id = iid;
  r := r || (case when n = 0 and n2 = 1 then 'OK    com as duas notas pagas o aviso some; a ata encerrada com nota atrasada continua avisando' else '<< FALHA pagamento registrado/encerrada: ' || n || '/' || n2 end) || E'\n';
  -- mais de quatro notas: lista as quatro mais antigas e diz quantas faltam
  execute 'set local role authenticated';
  for caso in select * from (values ('1006', 20), ('1007', 19), ('1008', 18), ('1009', 17)) v(numero, atras) loop
    j := public.licitacao_nota_gravar(null, jsonb_build_object('empenho_id', ep, 'numero', caso.numero, 'data_emissao', hoje - 80, 'pagamento_previsto_em', hoje - caso.atras, 'valor_total', 100));
  end loop;
  execute 'reset role';
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_lic and a.fonte = 'contrato_pagamento' and a.ref_id = iid::text and a.dia = hoje - 3
     and a.texto_pronto = 'Ata PE 1/2026: 6 notas fiscais estão com o pagamento atrasado (NF 1006, previsto ' || to_char(hoje - 20, 'DD/MM') || '; NF 1007, previsto ' || to_char(hoje - 19, 'DD/MM')
                          || '; NF 1008, previsto ' || to_char(hoje - 18, 'DD/MM') || '; NF 1009, previsto ' || to_char(hoje - 17, 'DD/MM') || '; e mais 2). Confira com o órgão e registre o pagamento quando chegar.';
  r := r || (case when n = 1 then 'OK    com 6 notas atrasadas o aviso lista as 4 mais antigas e diz "e mais 2"' else '<< FALHA lista de notas: ' || n end) || E'\n';

  -- 9) quem recebe: o perfil Licitacoes e o responsavel da ata (de qualquer perfil); a conta de teste nunca
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = eu and a.fonte in ('contrato_vigencia', 'contrato_entrega', 'contrato_sem_empenho', 'contrato_pagamento');
  r := r || (case when n = 0 then 'OK    a conta de teste nunca recebe aviso de ata ou contrato' else '<< FALHA a conta de teste recebeu aviso: ' || n end) || E'\n';
  select count(*) into n from public.calendario_alvos(hoje) a where a.usuario_id = u_resp and a.fonte = 'contrato_pagamento' and a.ref_id = iid::text;
  update public.licitacao_instrumentos set responsavel_nome = u_resp_nome where id = iid;
  select count(*) into n2 from public.calendario_alvos(hoje) a where a.usuario_id = u_resp and a.fonte = 'contrato_pagamento' and a.ref_id = iid::text;
  update public.licitacao_instrumentos set responsavel_nome = null, responsavel_nome_pessoa_id = null where id = iid;
  select count(*) into n3 from public.calendario_alvos(hoje) a where a.usuario_id = u_resp and a.fonte = 'contrato_pagamento' and a.ref_id = iid::text;
  r := r || (case when n = 0 and n2 = 1 and n3 = 0 then 'OK    quem nao e de Licitacoes so recebe o aviso de pagamento se for o responsavel da ata (e deixa de receber quando sai)' else '<< FALHA responsavel: ' || n || '/' || n2 || '/' || n3 end) || E'\n';

  -- 10) ponta a ponta pela rotina das 8h: o aviso de uma etapa, dispensado ("Ja cuidei"), nao volta; a etapa seguinte avisa de novo
  if extract(isodow from hoje) > 5 then
    r := r || 'AVISO hoje e fim de semana: a rotina das 8h nao roda e a prova de ponta a ponta foi pulada' || E'\n';
  else
    update public.licitacao_instrumentos set vigencia_fim = hoje + 45 where id = iid2;
    j := public.calendario_avisar();
    select m.id into menc from public.mencoes m where m.mencionado_id = u_lic::text and m.contexto = 'calendario' and not m.resolvida and m.contexto_id = 'contrato_vigencia:' || iid2::text || '#60:' || (hoje + 45)::text;
    r := r || (case when menc is not null and (j->>'novos')::int >= 1 then 'OK    a rotina das 8h cria o aviso da etapa 60 (chave contrato_vigencia:<ata>#60:<fim>) na caixa da pessoa de Licitacoes' else '<< FALHA a rotina nao criou o aviso da etapa 60: ' || j::text end) || E'\n';
    update public.mencoes set resolvida = true, resolvida_em = now(), resolvida_por = 'Pessoa do teste' where id = menc;
    j := public.calendario_avisar();
    select count(*) into n from public.mencoes m where m.mencionado_id = u_lic::text and m.contexto = 'calendario' and not m.resolvida and m.contexto_id like 'contrato_vigencia:' || iid2::text || '%';
    r := r || (case when n = 0 and (j->>'dispensados_que_nao_voltam')::int >= 1 then 'OK    o "Ja cuidei" da etapa 60 vale: na rodada seguinte o aviso nao volta' else '<< FALHA o aviso dispensado voltou: ' || n || ' ' || j::text end) || E'\n';
    update public.licitacao_alertas_config set vigencia_dias = '{50,30,7}';
    j := public.calendario_avisar();
    select count(*) into n from public.mencoes m where m.mencionado_id = u_lic::text and m.contexto = 'calendario' and not m.resolvida and m.contexto_id = 'contrato_vigencia:' || iid2::text || '#50:' || (hoje + 45)::text;
    select count(*) into n2 from public.mencoes m where m.id = menc and m.resolvida and m.resolvida_por = 'Pessoa do teste';
    r := r || (case when n = 1 and n2 = 1 then 'OK    ja na etapa seguinte (aqui #50, pela configuracao) a pessoa e avisada de novo, e o "Ja cuidei" da etapa anterior continua dela' else '<< FALHA etapa seguinte: ' || n || '/' || n2 end) || E'\n';
    update public.licitacao_alertas_config set vigencia_dias = default;
    update public.licitacao_instrumentos set vigencia_fim = hoje + 300 where id = iid2;
  end if;

  -- 11) custo: a rotina das 8h nao pode ter ficado mais cara (antes da L5: ~40 ms)
  perform count(*) from public.calendario_alvos(hoje);
  t0 := clock_timestamp(); perform count(*) from public.calendario_alvos(hoje); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when ms < 250 then 'OK    calendario_alvos em ' || round(ms) || ' ms' else '<< FALHA calendario_alvos demorou ' || round(ms) || ' ms' end) || E'\n';

  nfalhas := (length(r) - length(replace(r, '<< FALHA', ''))) / length('<< FALHA');
  raise exception 'TESTE INSTRUMENTOS L5 — % falha(s)%', nfalhas, E'\n' || r;
end $teste$;
