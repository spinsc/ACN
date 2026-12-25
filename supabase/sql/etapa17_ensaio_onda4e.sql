-- ENSAIO da onda 4e (24/12/2026): aplica a trava dentro de um bloco que termina em erro de propósito (NADA fica gravado, nem as linhas ZZTESTE) e confere com o poder
-- de cada pessoa ativa de verdade (crachá simulado). Confere também: a brecha existe antes, pessoa inativa, chave pública, "Ver como", troca de autor, a reversão e o tempo de leitura.
-- Cole o arquivo TODO no SQL do banco; a mensagem de erro final é o resultado. Só fora do horário de uso (as duas tabelas ficam travadas por alguns segundos).
-- Os blocos $mig$ e $rev$ repetem os dois arquivos sem os comentários: mudou um, mudar o outro.
create function pg_temp.tenta(p_uid uuid, p_sql text, p_sid text default null) returns text language plpgsql as $f$
declare n bigint; m text;
begin
  if p_uid is null then perform set_config('request.jwt.claims', '', true); execute 'set local role anon';
  else perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated', 'session_id', p_sid)::text, true); execute 'set local role authenticated'; end if;
  begin
    if p_sql ~* '^(select count|with)' then execute p_sql into n; else execute p_sql; get diagnostics n = row_count; end if;
    m := 'ok:' || n;
    raise exception 'desfaz';
  exception when others then if sqlerrm <> 'desfaz' then m := 'ERRO ' || sqlstate; end if; end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  return m;
end $f$;
create function pg_temp.ms(p_uid uuid) returns numeric language plpgsql as $f$
declare t0 timestamptz; t1 timestamptz; j text; i int;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  for i in 1..3 loop
    t0 := clock_timestamp();
    execute 'select json_agg(t)::text from (select * from public.avisos_sistema where ativo order by criado_em desc) t' into j;
    execute 'select json_agg(t)::text from (select * from public.plataformas_licitacao where ativo order by nome) t' into j;
    t1 := clock_timestamp();
  end loop;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  return round(extract(epoch from (t1 - t0)) * 1000, 1);
end $f$;
create function pg_temp.regras() returns text language sql as $f$
  select string_agg(concat_ws('|', tablename, policyname, cmd, roles::text, qual, with_check), E'\n' order by tablename, policyname)
    from pg_policies where schemaname = 'public' and tablename in ('avisos_sistema', 'plataformas_licitacao') $f$;
do $ensaio$
declare achados text := ''; testes int := 0; falhas int := 0; pessoas int := 0; u record; c record; got text;
        dev record; adm record; adm2 record; comum record; inativo uuid; pid uuid; a_adm uuid; a_comum uuid; a_dev uuid;
        q_av bigint; q_pl bigint; antes text; ms0 numeric; ms1 numeric; ins text; pl_ins text; meu boolean;
begin
  set local lock_timeout = '3s';
  select id, auth_id, email into dev from public.auth_usuarios where ativo and auth_id is not null and perfil = 'Admin' and eh_dev order by nome limit 1;
  select id, auth_id, email into adm from public.auth_usuarios where ativo and auth_id is not null and perfil = 'Admin' and not coalesce(eh_dev, false) order by nome limit 1;
  select id, auth_id, email into adm2 from public.auth_usuarios where ativo and auth_id is not null and perfil = 'Admin' and not coalesce(eh_dev, false) order by nome offset 1 limit 1;
  select id, auth_id, email into comum from public.auth_usuarios where ativo and auth_id is not null and perfil <> 'Admin' order by nome limit 1;
  select auth_id into inativo from public.auth_usuarios where not coalesce(ativo, false) and auth_id is not null limit 1;
  if dev.id is null or adm.id is null or adm2.id is null or comum.id is null or inativo is null then raise exception 'ENSAIO 4e: faltou alguém para representar cada papel'; end if;

  ins := 'insert into public.avisos_sistema (titulo, mensagem, tipo, criticidade, permanente, ativo, criado_por) values (''ZZTESTE'', ''ZZTESTE'', ''info'', ''baixa'', false, false, %L)';
  pl_ins := 'insert into public.plataformas_licitacao (nome, desconto_pct, retencao_pct, ativo) values (''ZZTESTE'', 0, 0, false)';
  execute format(ins, adm.email) || ' returning id' into a_adm;
  execute format(ins, comum.email) || ' returning id' into a_comum;
  execute format(ins, dev.email) || ' returning id' into a_dev;
  execute pl_ins || ' returning id' into pid;
  select count(*) into q_av from public.avisos_sistema;
  select count(*) into q_pl from public.plataformas_licitacao;

  -- (0) antes da trava: a brecha existe (se este teste não passar, o ensaio não enxerga o problema)
  antes := pg_temp.regras();
  ms0 := pg_temp.ms(comum.auth_id);
  for c in select * from (values
      ('antes: pessoa comum altera plataforma', format('update public.plataformas_licitacao set desconto_pct = 9 where id = %L', pid)),
      ('antes: pessoa comum altera aviso de outro', format('update public.avisos_sistema set titulo = ''x'' where id = %L', a_dev))) t(nome, q) loop
    testes := testes + 1; got := pg_temp.tenta(comum.auth_id, c.q);
    if got <> 'ok:1' then falhas := falhas + 1; achados := achados || E'\n  ' || c.nome || ' veio ' || got; end if;
  end loop;

  execute $mig$
create or replace function public.eh_dev() returns boolean
language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select coalesce((select u.eh_dev from public.auth_usuarios u where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false) limit 1), false);
$f$;
revoke all on function public.eh_dev() from public, anon;
grant execute on function public.eh_dev() to authenticated;

drop policy if exists etapa17_logado on public.plataformas_licitacao;
create policy etapa17_le on public.plataformas_licitacao for select to authenticated using ((select public.esta_logado()));
create policy etapa17_admin_i on public.plataformas_licitacao for insert to authenticated with check ((select public.eh_admin()));
create policy etapa17_admin_u on public.plataformas_licitacao for update to authenticated using ((select public.eh_admin())) with check ((select public.eh_admin()));
create policy etapa17_admin_d on public.plataformas_licitacao for delete to authenticated using ((select public.eh_admin()));

drop policy if exists etapa17_logado on public.avisos_sistema;
create policy etapa17_le on public.avisos_sistema for select to authenticated using ((select public.esta_logado()));
create policy etapa17_autor_i on public.avisos_sistema for insert to authenticated
  with check ((select public.eh_admin()) and criado_por_pessoa_id = (select public.usuario_atual_id()));
create policy etapa17_autor_u on public.avisos_sistema for update to authenticated
  using ((select public.eh_admin()) and ((select public.eh_dev()) or criado_por_pessoa_id = (select public.usuario_atual_id())))
  with check ((select public.eh_admin()) and ((select public.eh_dev()) or criado_por_pessoa_id = (select public.usuario_atual_id())));
create policy etapa17_autor_d on public.avisos_sistema for delete to authenticated
  using ((select public.eh_admin()) and ((select public.eh_dev()) or criado_por_pessoa_id = (select public.usuario_atual_id())));
$mig$;
  ms1 := pg_temp.ms(comum.auth_id);

  -- (1) pessoa por pessoa: a conta de fora sai direto do cadastro
  for u in select id, auth_id, nome, email, perfil = 'Admin' as adm, coalesce(eh_dev, false) as dev from public.auth_usuarios where ativo and auth_id is not null loop
    pessoas := pessoas + 1;
    meu := u.adm and (u.dev or u.id = adm.id);
    for c in select * from (values
        ('ler avisos', 'select count(*) from public.avisos_sistema', 'ok:' || q_av),
        ('ler plataformas', 'select count(*) from public.plataformas_licitacao', 'ok:' || q_pl),
        ('criar plataforma', pl_ins, case when u.adm then 'ok:1' else 'ERRO 42501' end),
        ('alterar plataforma', format('with x as (update public.plataformas_licitacao set desconto_pct = 9 where id = %L returning id) select count(*) from x', pid), case when u.adm then 'ok:1' else 'ok:0' end),
        ('apagar plataforma', format('delete from public.plataformas_licitacao where id = %L', pid), case when u.adm then 'ok:1' else 'ok:0' end),
        ('publicar aviso seu', 'with x as (' || format(ins, u.email) || ' returning id) select count(*) from x', case when u.adm then 'ok:1' else 'ERRO 42501' end),
        ('publicar em nome de outro', format(ins, case when u.id = dev.id then adm.email else dev.email end), 'ERRO 42501'),
        ('alterar aviso do Admin sem DEV', format('update public.avisos_sistema set ativo = true where id = %L', a_adm), case when meu then 'ok:1' else 'ok:0' end),
        ('apagar aviso do Admin sem DEV', format('delete from public.avisos_sistema where id = %L', a_adm), case when meu then 'ok:1' else 'ok:0' end),
        ('alterar aviso de quem não é Admin', format('update public.avisos_sistema set titulo = ''x'' where id = %L', a_comum), case when u.adm and u.dev then 'ok:1' else 'ok:0' end),
        ('apagar aviso do DEV', format('delete from public.avisos_sistema where id = %L', a_dev), case when u.adm and u.dev then 'ok:1' else 'ok:0' end)
      ) t(nome, q, esp) loop
      testes := testes + 1; got := pg_temp.tenta(u.auth_id, c.q);
      if got <> c.esp then falhas := falhas + 1; achados := achados || E'\n  ' || c.nome || ' / ' || u.nome || ' veio ' || got || ' esperava ' || c.esp; end if;
    end loop;
  end loop;

  -- (2) atalhos para burlar, pessoa inativa, chave pública e "Ver como"
  insert into public.ver_como_sessoes (session_id, admin_auth_id, como_auth_id, expira_em) values ('zzteste-4e', dev.auth_id, comum.auth_id, now() + interval '1 hour');
  for c in select * from (values
      ('Admin passa o próprio aviso para outro autor', adm.auth_id, null, format('update public.avisos_sistema set criado_por = %L where id = %L', dev.email, a_adm), 'ERRO 42501'),
      ('DEV troca o autor', dev.auth_id, null, format('update public.avisos_sistema set criado_por = %L where id = %L', dev.email, a_adm), 'ok:1'),
      ('outro Admin toma o aviso pelo ID', adm2.auth_id, null, format('update public.avisos_sistema set criado_por_pessoa_id = %L where id = %L', adm2.id, a_adm), 'ok:0'),
      ('Admin publica com o e-mail de outro e o próprio ID', adm.auth_id, null, format('insert into public.avisos_sistema (titulo, mensagem, tipo, criticidade, permanente, ativo, criado_por, criado_por_pessoa_id) values (''ZZTESTE'', ''x'', ''info'', ''baixa'', false, false, %L, %L)', dev.email, adm.id), 'ERRO 42501'),
      ('inativo lê avisos', inativo, null, 'select count(*) from public.avisos_sistema', 'ok:0'),
      ('inativo altera plataforma', inativo, null, format('update public.plataformas_licitacao set desconto_pct = 9 where id = %L', pid), 'ok:0'),
      ('inativo cria plataforma', inativo, null, pl_ins, 'ERRO 42501'),
      ('chave pública lê avisos', null, null, 'select count(*) from public.avisos_sistema', 'ERRO 42501'),
      ('chave pública lê plataformas', null, null, 'select count(*) from public.plataformas_licitacao', 'ERRO 42501'),
      ('chave pública cria plataforma', null, null, pl_ins, 'ERRO 42501'),
      ('chave pública executa eh_dev', null, null, 'select count(public.eh_dev()::int)', 'ERRO 42501'),   -- count(*) nem chamaria a função e passaria sem conferir
      ('quem entrou executa eh_dev', comum.auth_id, null, 'select count(public.eh_dev()::int)', 'ok:1'),
      ('vendo como outra pessoa, altera plataforma', dev.auth_id, 'zzteste-4e', format('update public.plataformas_licitacao set desconto_pct = 9 where id = %L', pid), 'ok:0'),
      ('vendo como outra pessoa, altera aviso', dev.auth_id, 'zzteste-4e', format('update public.avisos_sistema set titulo = ''x'' where id = %L', a_dev), 'ok:0'),
      ('a mesma pessoa fora do Ver como', dev.auth_id, 'zzteste-outra', format('update public.plataformas_licitacao set desconto_pct = 9 where id = %L', pid), 'ok:1')
    ) t(nome, quem, sid, q, esp) loop
    testes := testes + 1; got := pg_temp.tenta(c.quem::uuid, c.q, c.sid);
    if got <> c.esp then falhas := falhas + 1; achados := achados || E'\n  ' || c.nome || ' veio ' || got || ' esperava ' || c.esp; end if;
  end loop;

  -- (3) a reversão devolve exatamente as regras de antes
  execute $rev$
drop policy if exists etapa17_le on public.plataformas_licitacao;
drop policy if exists etapa17_admin_i on public.plataformas_licitacao;
drop policy if exists etapa17_admin_u on public.plataformas_licitacao;
drop policy if exists etapa17_admin_d on public.plataformas_licitacao;
create policy etapa17_logado on public.plataformas_licitacao for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()));

drop policy if exists etapa17_le on public.avisos_sistema;
drop policy if exists etapa17_autor_i on public.avisos_sistema;
drop policy if exists etapa17_autor_u on public.avisos_sistema;
drop policy if exists etapa17_autor_d on public.avisos_sistema;
create policy etapa17_logado on public.avisos_sistema for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()));

drop function if exists public.eh_dev();
$rev$;
  testes := testes + 2;
  if pg_temp.regras() is distinct from antes then falhas := falhas + 1; achados := achados || E'\n  a reversão não devolveu as mesmas regras'; end if;
  if to_regprocedure('public.eh_dev()') is not null then falhas := falhas + 1; achados := achados || E'\n  a reversão deixou a função eh_dev'; end if;

  if ms1 > 50 then falhas := falhas + 1; achados := achados || E'\n  leitura passou de 50 ms'; end if;
  raise exception E'ENSAIO DA ONDA 4e (tudo desfeito): % pessoas, % conferências, % falhas; ler as duas tabelas: % ms antes, % ms depois %', pessoas, testes, falhas, ms0, ms1, achados;
end
$ensaio$;
