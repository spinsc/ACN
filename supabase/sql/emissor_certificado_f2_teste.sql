-- Teste da F2 do emissor (validade do certificado no Calendário). Roda DEPOIS da migração (emissor_certificado_f2.sql) e DESFAZ tudo no fim: o relatório vem na mensagem de erro
-- "TESTE EMISSOR F2 (desfeito)", com o total na frente. Para ensaiar a migração junto, cole o conteúdo dela antes deste bloco, na mesma chamada (tudo é desfeito).
-- Só dados da própria configuração do emissor e a conta de teste ZZTESTE (vira Admin dentro do teste e volta ao que era).
do $teste$
declare
  r text := ''; ok int := 0; falha int := 0; n int; m text; t0 timestamptz; ms numeric; j jsonb;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  hoje constant date := (now() at time zone 'America/Sao_Paulo')::date;
  destinatarios int;
  c text;
begin
  select count(*) into destinatarios from public.auth_usuarios u
   where coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid' and u.perfil in ('Admin', 'Fiscal', 'Gerente administrativo');

  -- ── os remendos estão no lugar
  c := pg_get_functiondef('public.calendario_alvos(date)'::regprocedure);
  if position('certificado_vencimento' in c) > 0 then ok := ok + 1; r := r || E'OK    calendario_alvos tem o ramo do certificado\n'; else falha := falha + 1; r := r || E'<< FALHA calendario_alvos sem o ramo\n'; end if;
  if position('contrato_pagamento' in c) > 0 and position('contrato_sem_empenho' in c) > 0 and position('contrato_entrega' in c) > 0 then ok := ok + 1; r := r || E'OK    os ramos antigos de calendario_alvos continuam lá\n'; else falha := falha + 1; r := r || E'<< FALHA o remendo apagou ramos antigos\n'; end if;
  c := pg_get_functiondef('public.calendario_eventos_base(date,date)'::regprocedure);
  if position('calendario_eventos_fiscal' in c) > 0 and position('calendario_eventos_pcp' in c) > 0 and position('calendario_eventos_contratos' in c) > 0 then ok := ok + 1; r := r || E'OK    a base do Calendário tem a fonte nova e as antigas\n'; else falha := falha + 1; r := r || E'<< FALHA base do Calendário\n'; end if;
  if not has_function_privilege('authenticated', 'public.calendario_eventos_fiscal(date,date)'::regprocedure, 'execute') and not has_function_privilege('anon', 'public.calendario_eventos_fiscal(date,date)'::regprocedure, 'execute')
    then ok := ok + 1; r := r || E'OK    quem entrou e a chave pública não executam a função do evento\n'; else falha := falha + 1; r := r || E'<< FALHA a função do evento está aberta\n'; end if;

  -- ── sem data informada, nada sai
  update public.emissor_empresas set certificado_valido_ate = null;
  select count(*) into n from public.calendario_alvos(hoje) where fonte = 'certificado_vencimento';
  if n = 0 then ok := ok + 1; r := r || E'OK    sem a validade informada nenhum aviso sai\n'; else falha := falha + 1; r := r || E'<< FALHA aviso sem data: ' || n || E'\n'; end if;
  select count(*) into n from public.calendario_eventos_base(hoje - 30, hoje + 400) where fonte = 'certificado_vencimento';
  if n = 0 then ok := ok + 1; r := r || E'OK    sem a validade informada nenhum evento aparece\n'; else falha := falha + 1; r := r || E'<< FALHA evento sem data: ' || n || E'\n'; end if;

  -- ── as etapas do aviso
  for m, c in select * from (values ('45', '60'), ('31', '60'), ('30', '30'), ('8', '30'), ('7', '7'), ('1', '7'), ('0', '7'), ('-3', '7'), ('-15', '7')) v(dias, etapa) loop
    update public.emissor_empresas set certificado_valido_ate = hoje + m::int where empresa = 'ACN';
    select count(*) into n from public.calendario_alvos(hoje) where fonte = 'certificado_vencimento' and ref_id = 'ACN#' || c and dia = hoje + m::int;
    if n = destinatarios and destinatarios > 0 then ok := ok + 1; r := r || E'OK    faltando ' || m || ' dia(s) o aviso é da etapa ' || c || ' e vai para ' || n || E' pessoa(s)\n';
    else falha := falha + 1; r := r || E'<< FALHA faltando ' || m || ' dia(s): esperava a etapa ' || c || ' para ' || destinatarios || ' pessoa(s), veio ' || n || E'\n'; end if;
  end loop;
  for m in select unnest(array['61', '-16', '400']) loop
    update public.emissor_empresas set certificado_valido_ate = hoje + m::int where empresa = 'ACN';
    select count(*) into n from public.calendario_alvos(hoje) where fonte = 'certificado_vencimento';
    if n = 0 then ok := ok + 1; r := r || E'OK    com ' || m || E' dia(s) de diferença ainda não há aviso\n'; else falha := falha + 1; r := r || E'<< FALHA aviso fora da janela (' || m || '): ' || n || E'\n'; end if;
  end loop;

  -- ── o texto do aviso e quem NÃO recebe
  update public.emissor_empresas set certificado_valido_ate = hoje + 45 where empresa = 'ACN';
  select min(texto_pronto) into m from public.calendario_alvos(hoje) where fonte = 'certificado_vencimento';
  if m like 'O certificado digital da ACN vence em 45 dias (%).%Sem ele a empresa não recebe nem emite notas%Fiscal › Notas de entrada.' then ok := ok + 1; r := r || E'OK    o texto do aviso diz a empresa, os dias e o que fazer\n'; else falha := falha + 1; r := r || E'<< FALHA texto: ' || coalesce(m, 'nulo') || E'\n'; end if;
  select count(*) into n from public.calendario_alvos(hoje) a join public.auth_usuarios u on u.id = a.usuario_id where a.fonte = 'certificado_vencimento' and (lower(u.email) like '%@teste.acn.invalid' or u.perfil not in ('Admin', 'Fiscal', 'Gerente administrativo') or not coalesce(u.ativo, false));
  if n = 0 then ok := ok + 1; r := r || E'OK    a conta de teste, o desativado e outros perfis não recebem\n'; else falha := falha + 1; r := r || E'<< FALHA quem não devia receber: ' || n || E'\n'; end if;
  update public.emissor_empresas set certificado_valido_ate = hoje - 2 where empresa = 'ACN';
  select min(texto_pronto) into m from public.calendario_alvos(hoje) where fonte = 'certificado_vencimento';
  if m like 'O certificado digital da ACN venceu em % (há 2 dias).%' then ok := ok + 1; r := r || E'OK    o texto do certificado vencido diz há quantos dias\n'; else falha := falha + 1; r := r || E'<< FALHA texto vencido: ' || coalesce(m, 'nulo') || E'\n'; end if;
  update public.emissor_empresas set certificado_valido_ate = hoje where empresa = 'ACN';
  select min(texto_pronto) into m from public.calendario_alvos(hoje) where fonte = 'certificado_vencimento';
  if m like 'O certificado digital da ACN vence hoje (%).%' then ok := ok + 1; r := r || E'OK    o texto de hoje diz "vence hoje"\n'; else falha := falha + 1; r := r || E'<< FALHA texto de hoje: ' || coalesce(m, 'nulo') || E'\n'; end if;

  -- ── duas empresas: uma linha por empresa e por pessoa
  update public.emissor_empresas set certificado_valido_ate = hoje + 20 where empresa = 'ACN';
  update public.emissor_empresas set certificado_valido_ate = hoje + 5 where empresa = 'DETECH';
  select count(*) into n from public.calendario_alvos(hoje) where fonte = 'certificado_vencimento';
  if n = 2 * destinatarios then ok := ok + 1; r := r || E'OK    cada empresa avisa por conta própria (' || n || E' avisos)\n'; else falha := falha + 1; r := r || E'<< FALHA duas empresas: ' || n || E'\n'; end if;
  select count(*) into n from public.calendario_alvos(hoje) where fonte = 'certificado_vencimento' and ref_id in ('ACN#30', 'DETECH#7');
  if n = 2 * destinatarios then ok := ok + 1; r := r || E'OK    cada uma na sua etapa (ACN em 30, DETECH em 7)\n'; else falha := falha + 1; r := r || E'<< FALHA etapas por empresa: ' || n || E'\n'; end if;

  -- ── o evento do Calendário
  select count(*) into n from public.calendario_eventos_base(hoje, hoje + 60) where fonte = 'certificado_vencimento' and not alerta and not concluido and aba_destino = 'fiscal' and 'Admin' = any(perfis);
  if n = 2 then ok := ok + 1; r := r || E'OK    o Calendário mostra um evento por empresa, sem alerta próprio (o aviso é em etapas)\n'; else falha := falha + 1; r := r || E'<< FALHA eventos: ' || n || E'\n'; end if;
  select count(*) into n from public.calendario_eventos_base(hoje + 100, hoje + 200) where fonte = 'certificado_vencimento';
  if n = 0 then ok := ok + 1; r := r || E'OK    fora da janela pedida o evento não aparece\n'; else falha := falha + 1; r := r || E'<< FALHA evento fora da janela: ' || n || E'\n'; end if;
  select count(*) into n from public.calendario_eventos_base(hoje - 30, hoje + 60) where fonte <> 'certificado_vencimento';
  if n > 0 then ok := ok + 1; r := r || E'OK    as outras fontes do Calendário seguem aparecendo (' || n || E')\n'; else falha := falha + 1; r := r || E'<< FALHA as outras fontes sumiram\n'; end if;

  -- ── o custo do Calendário (a base antes da migração: ~53 ms os eventos e ~54 ms os alvos)
  t0 := clock_timestamp(); perform count(*) from public.calendario_eventos_base(hoje - 30, hoje + 60); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  if ms < 400 then ok := ok + 1; r := r || E'OK    a base do Calendário leva ' || round(ms) || E' ms\n'; else falha := falha + 1; r := r || E'<< FALHA base lenta: ' || round(ms) || E' ms\n'; end if;
  t0 := clock_timestamp(); perform count(*) from public.calendario_alvos(hoje); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  if ms < 400 then ok := ok + 1; r := r || E'OK    os alvos do aviso levam ' || round(ms) || E' ms\n'; else falha := falha + 1; r := r || E'<< FALHA alvos lentos: ' || round(ms) || E' ms\n'; end if;

  -- ── a gravação da validade (como Admin)
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set perfil = 'Admin', abas_permitidas = '[]'::jsonb, ver_valores = true where id = zz;
  execute 'set local role authenticated';
  j := public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'certificado_valido_ate', to_char(hoje + 200, 'YYYY-MM-DD')));
  if j->>'certificado_valido_ate' = to_char(hoje + 200, 'YYYY-MM-DD') and j->>'atualizado_por_id' = zz::text then ok := ok + 1; r := r || E'OK    o Admin informa a validade e fica registrado quem\n'; else falha := falha + 1; r := r || E'<< FALHA gravar validade: ' || j::text || E'\n'; end if;
  j := public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'receber', false));
  if j->>'certificado_valido_ate' = to_char(hoje + 200, 'YYYY-MM-DD') then ok := ok + 1; r := r || E'OK    mudar outra coisa sem citar a validade não a apaga\n'; else falha := falha + 1; r := r || E'<< FALHA a validade sumiu: ' || j::text || E'\n'; end if;
  for m in select unnest(array['abc', '2026-02-31', '2019-12-31', '2099-01-01', '12/03/2027', '2027-3-5']) loop
    begin perform public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'certificado_valido_ate', m)); falha := falha + 1; r := r || E'<< FALHA aceitou a validade "' || m || E'"\n';
    exception when others then get stacked diagnostics c = message_text;
      if c like 'FE005%' then ok := ok + 1; r := r || E'OK    validade "' || m || E'" recusada (FE005)\n'; else falha := falha + 1; r := r || E'<< FALHA validade "' || m || '": ' || c || E'\n'; end if;
    end;
  end loop;
  j := public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'certificado_valido_ate', ''));
  if j->>'certificado_valido_ate' is null then ok := ok + 1; r := r || E'OK    vazio limpa a validade\n'; else falha := falha + 1; r := r || E'<< FALHA limpar: ' || j::text || E'\n'; end if;
  execute 'reset role';
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["fiscal"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  begin perform public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'certificado_valido_ate', to_char(hoje + 90, 'YYYY-MM-DD'))); falha := falha + 1; r := r || E'<< FALHA quem não é Admin mudou a validade\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FE001%' then ok := ok + 1; r := r || E'OK    quem não é Admin não muda a validade (FE001)\n'; else falha := falha + 1; r := r || E'<< FALHA FE001: ' || c || E'\n'; end if; end;
  execute 'reset role';

  raise exception 'TESTE EMISSOR F2 (desfeito): % OK, % FALHA%', ok, falha, E'\n' || r;
end
$teste$;
