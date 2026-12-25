-- Ensaio de comercial_historico_de_etapa.sql: cole o SQL da migração no lugar marcado e rode tudo junto. Nada fica gravado: o bloco final SEMPRE levanta erro com o relatório
-- ("ENSAIO ..."), o que desfaz a transação inteira. Usa um card qualquer (e desfaz) e a conta ZZTESTE.
set local lock_timeout = '2s';
-- >>> MIGRAÇÃO EM ENSAIO <<<

do $t$
declare
  r text := '';
  card record;
  e1 record; e2 record;
  quem text := 'ZZTESTE (conta de teste)';
  uid uuid;
  n0 int; n1 int;
  linha record;
begin
  select auth_id into uid from public.auth_usuarios where email = 'zzteste@teste.acn.invalid';
  select id, estagio_id, funil into card from public.crm_oportunidades where funil = 'venda_direta' and estagio_id is not null order by criado_em desc limit 1;
  select id, nome into e1 from public.crm_estagios_funil where id <> card.estagio_id and funil = card.funil order by ordem limit 1;
  select id, nome into e2 from public.crm_estagios_funil where id not in (card.estagio_id, e1.id) and funil = card.funil order by ordem limit 1;
  delete from public.crm_historico where oportunidade_id = card.id;   -- só para contar limpo (desfeito no fim)

  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;

  update public.crm_oportunidades set estagio_id = e1.id where id = card.id;
  select count(*) into n0 from public.crm_historico where oportunidade_id = card.id;
  select * into linha from public.crm_historico where oportunidade_id = card.id order by criado_em desc limit 1;
  r := r || format(E'\n1 mover: linhas=%s (esperado 1), autor=%s (esperado %s), de/para=%s', n0, linha.usuario_nome, quem, (linha.estagio_anterior is not null and linha.estagio_novo = e1.nome));

  insert into public.crm_historico (oportunidade_id, tipo, estagio_novo, conteudo, usuario_nome) values (card.id, 'status_change', e1.nome, 'motivo de ensaio', quem);
  select count(*) into n1 from public.crm_historico where oportunidade_id = card.id;
  select * into linha from public.crm_historico where oportunidade_id = card.id order by criado_em desc limit 1;
  r := r || format(E'\n2 linha da tela junta: linhas=%s (esperado 1), texto=%s', n1, linha.conteudo);

  insert into public.crm_historico (oportunidade_id, tipo, estagio_novo, conteudo, usuario_nome) values (card.id, 'status_change', e2.nome, 'outra etapa', quem);
  select count(*) into n1 from public.crm_historico where oportunidade_id = card.id;
  r := r || format(E'\n3 etapa que nao casa entra: linhas=%s (esperado 2)', n1);

  insert into public.crm_historico (oportunidade_id, tipo, conteudo, usuario_nome) values (card.id, 'observacao', 'observacao solta', quem);
  select count(*) into n1 from public.crm_historico where oportunidade_id = card.id;
  r := r || format(E'\n4 observacao entra: linhas=%s (esperado 3)', n1);

  -- segunda mudanca: o texto seguinte entra na linha nova, nao na antiga que já tem texto
  update public.crm_oportunidades set estagio_id = e2.id where id = card.id;
  insert into public.crm_historico (oportunidade_id, tipo, estagio_novo, conteudo, usuario_nome) values (card.id, 'status_change', e2.nome, 'segundo motivo', quem);
  select count(*) into n1 from public.crm_historico where oportunidade_id = card.id and tipo = 'status_change' and estagio_anterior is not null and conteudo is not null;
  r := r || format(E'\n5 duas mudancas, cada uma com o seu texto: %s linhas do gatilho com texto (esperado 2)', n1);

  reset role;
  perform set_config('request.jwt.claims', '', true);
  update public.crm_oportunidades set estagio_id = e1.id where id = card.id;
  -- dentro da transação todo horário é o mesmo: procura a linha pela mudança (e2 -> e1)
  select * into linha from public.crm_historico where oportunidade_id = card.id and estagio_anterior = e2.nome and estagio_novo = e1.nome;
  r := r || format(E'\n6 sem ninguem logado: autor=%s (esperado Sistema)', linha.usuario_nome);

  raise exception 'ENSAIO DO HISTORICO DE ETAPA%', r;
end $t$;
