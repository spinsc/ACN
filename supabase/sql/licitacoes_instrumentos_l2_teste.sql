-- Teste de licitacoes_instrumentos_l2.sql (30/11/2026): TUDO DESFEITO no fim (o relatorio volta na mensagem de erro "TESTE INSTRUMENTOS L2").
-- Roda como a conta de teste ZZTESTE; o perfil e as abas dela sao trocados por instantes (desfeito junto) para provar quem pode e quem nao pode.
-- Qualquer linha com "<< FALHA" e defeito. As licitacoes usadas sao criadas aqui dentro e somem com o desfazer.
do $teste$
declare
  r text := ''; n int; n2 int; j jsonb; lv uuid; la uuid; iid uuid; i2 uuid; ts timestamptz; t0 timestamptz; ms numeric;
  eu constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  lic_user record; resp record; txt text;
begin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  -- as licitacoes de mentira (uma Vencida, uma Aberta), criadas como dono do banco
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) values ('ZZTESTE PE 1/2026', 'ZZTESTE ORGAO', 'ZZTESTE portal', 'Vencida', 'ACN') returning id into lv;
  insert into public.licitacoes (numero, nome_projeto, orgao, status, faturamento_empresa) values ('ZZTESTE PE 2/2026', 'ZZTESTE ORGAO 2', 'ZZTESTE portal', 'Aberta', 'ACN') returning id into la;
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["licitacoes"]'::jsonb, ver_valores = true where id = eu;
  execute 'set local role authenticated';

  -- 1) cadastrar
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', ' PE 90017/2025 ', 'empresa', 'acn', 'vigencia_inicio', hoje, 'vigencia_fim', hoje + 365,
        'orgao_gerenciador', 'SENASP', 'esfera', 'federal', 'aceita_adesao', true, 'prazo_entrega_dias', 30, 'destino_uf', 'sc', 'valor_global', '12500.50', 'responsavel_nome', 'ZZTESTE (conta de teste)'));
  iid := (j->>'id')::uuid; ts := (j->>'atualizado_em')::timestamptz;
  r := r || (case when (j->>'ok')::boolean and iid is not null then 'OK    instrumento cadastrado' else '<< FALHA cadastro: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_instrumentos where id = iid and numero = 'PE 90017/2025' and empresa = 'ACN' and destino_uf = 'SC' and prazo_entrega_unidade = 'corridos' and jsonb_array_length(historico) = 1 and criado_por_nome is not null;
  r := r || (case when n = 1 then 'OK    numero sem espaco, empresa e UF normalizadas, prazo corrido por padrao, historico com a criacao' else '<< FALHA dados gravados' end) || E'\n';
  select count(*) into n from public.licitacao_instrumentos where id = iid and criado_por_pessoa_id = eu and responsavel_nome_pessoa_id = eu;
  r := r || (case when n = 1 then 'OK    o gatilho de pessoa ligou criado_por e responsavel ao ID' else '<< FALHA ID da pessoa' end) || E'\n';
  select count(*) into n from public.licitacao_instrumentos_valores where instrumento_id = iid and valor_global = 12500.50;
  r := r || (case when n = 1 then 'OK    valor global gravado na tabela-irma (quem ve valores)' else '<< FALHA valor global' end) || E'\n';

  -- 2) o que o banco recusa
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', '  ', 'empresa', 'ACN', 'vigencia_fim', hoje + 10));
  r := r || (case when j->>'codigo' = 'LI011' then 'OK    numero vazio recusado' else '<< FALHA numero vazio: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'outro', 'numero', 'X1', 'empresa', 'ACN', 'vigencia_fim', hoje + 10));
  r := r || (case when j->>'codigo' = 'LI010' then 'OK    tipo invalido recusado' else '<< FALHA tipo: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'X2', 'empresa', 'Outra', 'vigencia_fim', hoje + 10));
  r := r || (case when j->>'codigo' = 'LI012' then 'OK    empresa que nao e ACN nem Detech recusada' else '<< FALHA empresa: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'X3', 'empresa', 'ACN'));
  r := r || (case when j->>'codigo' = 'LI013' then 'OK    sem fim de vigencia recusado' else '<< FALHA vigencia: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'X4', 'empresa', 'ACN', 'vigencia_inicio', hoje, 'vigencia_fim', hoje - 1));
  r := r || (case when j->>'codigo' = 'LI014' then 'OK    fim antes do inicio recusado' else '<< FALHA fim antes do inicio: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'X5', 'empresa', 'ACN', 'vigencia_fim', hoje + 5, 'destino_uf', 'SCX'));
  r := r || (case when j->>'codigo' = 'LI015' then 'OK    UF com mais de duas letras recusada' else '<< FALHA UF: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'X6', 'empresa', 'ACN', 'vigencia_fim', hoje + 5, 'esfera', 'galactica'));
  r := r || (case when j->>'codigo' = 'LI022' then 'OK    esfera fora da lista recusada' else '<< FALHA esfera: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'X7', 'empresa', 'ACN', 'vigencia_fim', 'nao-e-data'));
  r := r || (case when j->>'codigo' = 'LI021' then 'OK    data ilegivel recusada com mensagem' else '<< FALHA data ilegivel: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', la, 'tipo', 'contrato', 'numero', 'X8', 'empresa', 'ACN', 'vigencia_fim', hoje + 5));
  r := r || (case when j->>'codigo' = 'LI003' then 'OK    licitacao que nao e Vencida nao tem instrumento' else '<< FALHA licitacao aberta: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', gen_random_uuid(), 'tipo', 'contrato', 'numero', 'X9', 'empresa', 'ACN', 'vigencia_fim', hoje + 5));
  r := r || (case when j->>'codigo' = 'LI001' then 'OK    licitacao que nao existe recusada' else '<< FALHA licitacao inexistente: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'contrato', 'numero', 'pe 90017/2025', 'empresa', 'ACN', 'vigencia_fim', hoje + 5));
  r := r || (case when j->>'codigo' = 'LI020' then 'OK    numero repetido (sem diferenca de maiuscula) recusado' else '<< FALHA numero repetido: ' || j::text end) || E'\n';
  select count(*) into n from public.licitacao_instrumentos where licitacao_id = lv;
  r := r || (case when n = 1 then 'OK    nenhuma recusa deixou linha para tras' else '<< FALHA ficaram ' || n || ' linhas' end) || E'\n';

  -- 3) varios instrumentos na mesma licitacao (decisao do usuario)
  j := public.licitacao_instrumento_gravar(null, jsonb_build_object('licitacao_id', lv, 'tipo', 'ata_srp', 'numero', 'PE 90017/2025 ATV', 'empresa', 'Detech', 'vigencia_fim', hoje + 400));
  i2 := (j->>'id')::uuid;
  select count(*) into n from public.licitacao_instrumentos where licitacao_id = lv;
  r := r || (case when n = 2 and i2 is not null then 'OK    a mesma licitacao aceita dois instrumentos' else '<< FALHA segundo instrumento: ' || j::text end) || E'\n';

  -- 4) editar: a trava por atualizado_em, o historico e a edicao sem mudanca
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('situacao', 'suspenso', 'observacao', 'teste'), ts - interval '1 second');
  r := r || (case when j->>'codigo' = 'LI002' and (j->>'reler')::boolean then 'OK    quem abriu a ata antes de outra pessoa mexer e avisado (nao grava por cima)' else '<< FALHA trava: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('situacao', 'suspenso', 'observacao', 'teste', 'vigencia_fim', hoje + 400), ts);
  select count(*) into n from public.licitacao_instrumentos where id = iid and situacao = 'suspenso' and jsonb_array_length(historico) = 2
     and historico->1->>'situacao_de' = 'em_vigor' and historico->1->>'situacao_para' = 'suspenso' and (historico->1->'campos') @> '["situação","fim da vigência","observação"]'::jsonb;
  r := r || (case when (j->>'ok')::boolean and n = 1 then 'OK    edicao grava, e o historico diz quem, quando, o que mudou e a situacao de antes e de depois' else '<< FALHA edicao: ' || j::text end) || E'\n';
  ts := (j->>'atualizado_em')::timestamptz;
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('situacao', 'suspenso'), ts);
  r := r || (case when (j->>'ok')::boolean and (j->>'sem_mudanca')::boolean then 'OK    gravar sem mudar nada nao mexe na linha nem no historico' else '<< FALHA sem mudanca: ' || j::text end) || E'\n';
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('situacao', 'em_vigor'), ts);
  ts := (j->>'atualizado_em')::timestamptz;
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('licitacao_id', la, 'numero', 'PE 90017/2025'), ts);
  select count(*) into n from public.licitacao_instrumentos where id = iid and licitacao_id = lv;
  r := r || (case when n = 1 then 'OK    a licitacao do instrumento nunca muda na edicao' else '<< FALHA mudou de licitacao' end) || E'\n';
  j := public.licitacao_instrumento_gravar(gen_random_uuid(), jsonb_build_object('situacao', 'encerrado'), null);
  r := r || (case when j->>'codigo' = 'LI001' then 'OK    editar o que nao existe diz que nao achou' else '<< FALHA editar inexistente: ' || j::text end) || E'\n';

  -- 5) dinheiro: quem nao ve valores nao le nem altera
  execute 'reset role'; update public.auth_usuarios set ver_valores = false where id = eu; execute 'set local role authenticated';
  select count(*) into n from public.licitacao_instrumentos_valores where instrumento_id = iid;
  r := r || (case when n = 0 then 'OK    sem "Ver valores" a tabela de valores vem vazia' else '<< FALHA ve valores sem permissao' end) || E'\n';
  select atualizado_em into ts from public.licitacao_instrumentos where id = iid;
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('valor_global', '999999', 'observacao', 'sem valores'), ts);
  execute 'reset role';
  select count(*) into n from public.licitacao_instrumentos_valores where instrumento_id = iid and valor_global = 12500.50;
  r := r || (case when (j->>'ok')::boolean and n = 1 then 'OK    sem "Ver valores" o valor global nao e alterado (o resto grava)' else '<< FALHA valor alterado sem permissao: ' || j::text end) || E'\n';
  update public.auth_usuarios set ver_valores = true where id = eu; execute 'set local role authenticated';

  -- 6) quem nao tem a aba Licitacoes nao le nem grava; direto na tabela ninguem escreve
  execute 'reset role'; update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["rh"]'::jsonb where id = eu; execute 'set local role authenticated';
  select count(*) into n from public.licitacao_instrumentos;
  r := r || (case when n = 0 then 'OK    sem a aba Licitacoes a lista vem vazia' else '<< FALHA leu sem a aba' end) || E'\n';
  j := public.licitacao_instrumento_gravar(iid, jsonb_build_object('observacao', 'invasor'));
  r := r || (case when j->>'codigo' = 'LI000' then 'OK    sem a aba Licitacoes a funcao recusa' else '<< FALHA gravou sem a aba: ' || j::text end) || E'\n';
  execute 'reset role'; update public.auth_usuarios set abas_permitidas = '["licitacoes"]'::jsonb where id = eu; execute 'set local role authenticated';
  begin insert into public.licitacao_instrumentos (licitacao_id, tipo, numero, empresa, vigencia_fim) values (lv, 'contrato', 'DIRETO', 'ACN', hoje); r := r || '<< FALHA insert direto passou' || E'\n';
  exception when others then r := r || 'OK    insert direto na tabela recusado' || E'\n'; end;
  begin update public.licitacao_instrumentos set observacao = 'direto' where id = iid; get diagnostics n = row_count;
    r := r || (case when n = 0 then 'OK    update direto na tabela nao pega nenhuma linha' else '<< FALHA update direto gravou' end) || E'\n';
  exception when others then r := r || 'OK    update direto na tabela recusado' || E'\n'; end;
  begin delete from public.licitacao_instrumentos where id = iid; get diagnostics n = row_count;
    r := r || (case when n = 0 then 'OK    delete direto na tabela nao apaga nada' else '<< FALHA delete direto apagou' end) || E'\n';
  exception when others then r := r || 'OK    delete direto na tabela recusado' || E'\n'; end;

  -- 7) nada se apaga: a licitacao com instrumento nao pode ser excluida; a chave publica nao tem direito nenhum
  execute 'reset role';
  begin delete from public.licitacoes where id = lv; r := r || '<< FALHA apagou a licitacao com instrumento' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    a licitacao com instrumento nao pode ser apagada (chave restritiva)' || E'\n'; end;
  r := r || (case when not has_table_privilege('anon', 'public.licitacao_instrumentos', 'select') and not has_table_privilege('anon', 'public.licitacao_instrumentos_valores', 'select')
                   and not has_function_privilege('anon', 'public.licitacao_instrumento_gravar(uuid,jsonb,timestamptz)', 'execute')
                   and not has_function_privilege('anon', 'public.calendario_eventos_contratos(date,date)', 'execute')
             then 'OK    a chave publica nao le nem executa nada' else '<< FALHA a chave publica tem direito' end) || E'\n';
  r := r || (case when not has_table_privilege('authenticated', 'public.licitacao_instrumentos', 'insert') and not has_table_privilege('authenticated', 'public.licitacao_instrumentos', 'update')
                   and not has_table_privilege('authenticated', 'public.licitacao_instrumentos', 'delete') and not has_function_privilege('authenticated', 'public.calendario_eventos_contratos(date,date)', 'execute')
             then 'OK    quem entrou nao tem escrita direta nem a funcao do calendario' else '<< FALHA direito demais para quem entrou' end) || E'\n';

  -- 8) Calendario: a data aparece no calendario e o aviso nasce na janela certa (de 60 dias antes a 15 dias depois), so para instrumento em vigor
  update public.licitacao_instrumentos set vigencia_fim = hoje + 30, situacao = 'em_vigor', responsavel_nome = null, responsavel_nome_pessoa_id = null where id = iid;
  select count(*) into n from public.calendario_eventos_base(hoje, hoje + 40) where fonte = 'contrato_vigencia' and ref_id = iid::text and dia = hoje + 30 and not alerta and 'Licitações' = any (perfis);
  r := r || (case when n = 1 then 'OK    o fim da vigencia aparece no calendario (sem alerta de base), com o perfil Licitacoes' else '<< FALHA evento do calendario' end) || E'\n';
  select u.id, u.nome into lic_user from public.auth_usuarios u where coalesce(u.ativo, false) and u.perfil = 'Licitações' and lower(u.email) not like '%@teste.acn.invalid' limit 1;
  if lic_user.id is null then
    r := r || 'AVISO nao ha usuario ativo com o perfil Licitacoes: o aviso por perfil nao foi provado' || E'\n';
  else
    select count(*), max(texto_pronto) into n, txt from public.calendario_alvos(hoje) where fonte = 'contrato_vigencia' and ref_id like iid::text || '#%' and usuario_id = lic_user.id;
    r := r || (case when n = 1 and txt like '%vence em 30 dias%' then 'OK    faltando 30 dias, o perfil Licitacoes recebe UM aviso com o texto certo' else '<< FALHA aviso a 30 dias: ' || n || ' / ' || coalesce(txt, '-') end) || E'\n';
    update public.licitacao_instrumentos set vigencia_fim = hoje + 60 where id = iid;
    select count(*) into n from public.calendario_alvos(hoje) where fonte = 'contrato_vigencia' and ref_id like iid::text || '#%' and usuario_id = lic_user.id;
    r := r || (case when n = 1 then 'OK    exatamente 60 dias antes ja avisa' else '<< FALHA a 60 dias' end) || E'\n';
    update public.licitacao_instrumentos set vigencia_fim = hoje + 61 where id = iid;
    select count(*) into n from public.calendario_alvos(hoje) where fonte = 'contrato_vigencia' and ref_id like iid::text || '#%';
    r := r || (case when n = 0 then 'OK    com 61 dias ainda nao avisa' else '<< FALHA avisou cedo demais' end) || E'\n';
    update public.licitacao_instrumentos set vigencia_fim = hoje - 5 where id = iid;
    select count(*), max(texto_pronto) into n, txt from public.calendario_alvos(hoje) where fonte = 'contrato_vigencia' and ref_id like iid::text || '#%' and usuario_id = lic_user.id;
    r := r || (case when n = 1 and txt like '%venceu em%há 5 dias%' then 'OK    vencida ha 5 dias continua avisando, dizendo que venceu' else '<< FALHA vencida: ' || n || ' / ' || coalesce(txt, '-') end) || E'\n';
    update public.licitacao_instrumentos set vigencia_fim = hoje - 16 where id = iid;
    select count(*) into n from public.calendario_alvos(hoje) where fonte = 'contrato_vigencia' and ref_id like iid::text || '#%';
    r := r || (case when n = 0 then 'OK    vencida ha mais de 15 dias sai do aviso (o mesmo limite das outras datas)' else '<< FALHA aviso eterno' end) || E'\n';
    update public.licitacao_instrumentos set vigencia_fim = hoje + 10, situacao = 'suspenso' where id = iid;
    select count(*) into n from public.calendario_alvos(hoje) where fonte = 'contrato_vigencia' and ref_id like iid::text || '#%';
    update public.licitacao_instrumentos set situacao = 'encerrado' where id = iid;
    select count(*) into n2 from public.calendario_alvos(hoje) where fonte = 'contrato_vigencia' and ref_id like iid::text || '#%';
    r := r || (case when n = 0 and n2 = 0 then 'OK    suspenso ou encerrado nao avisa' else '<< FALHA avisou instrumento parado' end) || E'\n';
    -- a pessoa responsavel (qualquer perfil) tambem recebe
    select u.id, u.nome into resp from public.auth_usuarios u where coalesce(u.ativo, false) and u.perfil not in ('Licitações', 'Gerente de Licitações') and lower(u.email) not like '%@teste.acn.invalid' limit 1;
    update public.licitacao_instrumentos set situacao = 'em_vigor', vigencia_fim = hoje + 20, responsavel_nome = resp.nome, responsavel_nome_pessoa_id = resp.id where id = iid;
    select count(*) into n from public.calendario_alvos(hoje) where fonte = 'contrato_vigencia' and ref_id like iid::text || '#%' and usuario_id = resp.id;
    r := r || (case when n = 1 then 'OK    a pessoa responsavel recebe o aviso mesmo de outro perfil' else '<< FALHA responsavel sem aviso' end) || E'\n';
  end if;
  -- a rotina antiga continua igual: as datas das licitacoes seguem entrando
  select count(*) into n from public.calendario_alvos(hoje) where fonte = 'licitacao';
  r := r || 'INFO  avisos de licitacao que a rotina antiga ainda gera: ' || n || E'\n';

  -- 9) custo: a rotina do calendario nao pode ter ficado mais cara (antes da L2: ~37 ms com 200 linhas)
  perform count(*) from public.calendario_alvos(hoje);
  t0 := clock_timestamp(); perform count(*) from public.calendario_alvos(hoje); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  r := r || (case when ms < 150 then 'OK    calendario_alvos em ' || round(ms) || ' ms' else '<< FALHA calendario_alvos demorou ' || round(ms) || ' ms' end) || E'\n';

  raise exception 'TESTE INSTRUMENTOS L2%', E'\n' || r;
end $teste$;
