-- Troca do PV A1731 (ACN) pelo PV D854 (Detech) nas 4 motos da venda (pedido de 17/12/2026).
-- Decisões: renumerar as 4 OPs para D0854.2612/01 a /04; as notas já emitidas são da Detech (as duas NF-e valem);
-- o que tem histórico é registrado em nome de Tatiana Rosa. Textos de histórico e comprovantes antigos ficam como foram escritos.
-- Para ensaiar (nada gravado): v_ensaio := true. O relatório volta na mensagem de erro.
do $$
declare
  v_ensaio boolean := false;  -- aplicado em 17/12/2026 (ensaiado antes com true)
  v_tati  uuid := 'b8864402-9d64-4465-9e5c-ed4a29ceed9f';
  v_email text; v_nome text; v_perfil text; v_auth uuid;
  v_velho text := 'A1731.2610';
  v_novo  text := 'D0854.2612';
  v_evento text := 'Empresa do faturamento alterada de ACN para Detech: o PV A1731 foi substituído pelo PV D854 (Detech). As notas já emitidas passam a constar como da Detech.';
  r record; n int; rel text := '';
begin
  set local lock_timeout = '3s';

  select email, nome, perfil, auth_id into v_email, v_nome, v_perfil, v_auth from auth_usuarios where id = v_tati and ativo;
  if v_nome is null then raise exception 'Usuária não encontrada'; end if;
  -- quem os gatilhos e funções do banco vão enxergar como autor
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_auth, 'role', 'authenticated', 'email', v_email)::text, true);

  select count(*) into n from oples where opl like v_velho || '/%' and faturamento_empresa = 'ACN' and excluida_em is null;
  if n <> 4 then raise exception 'Esperava 4 OPs ACN na %, achei %', v_velho, n; end if;
  if exists (select 1 from oples where opl like v_novo || '%') then raise exception 'Já existe OP com o número %', v_novo; end if;

  for r in select id, opl, status_geral from oples where opl like v_velho || '/%' order by opl loop
    perform renomear_opl(r.id, replace(r.opl, v_velho, v_novo), v_email, false);
    update oples set faturamento_empresa = 'Detech' where id = r.id;

    insert into logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, usuario_email, usuario_setor, data_hora)
    values (r.id, replace(r.opl, v_velho, v_novo), v_perfil, v_evento, r.status_geral, r.status_geral, v_nome, v_email, v_perfil, now());

    insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type) values
      (v_tati, v_nome, 'comercial', 'oples', r.id, 'opl', r.opl, replace(r.opl, v_velho, v_novo), 'UPDATE'),
      (v_tati, v_nome, 'comercial', 'oples', r.id, 'faturamento_empresa', 'ACN', 'Detech', 'UPDATE');
  end loop;

  update fiscal_nota_pdfs set empresa = 'DETECH' where empresa = 'ACN' and opl_id in (select id from oples where opl like v_novo || '/%');
  get diagnostics n = row_count; rel := rel || ' pdfs_nota=' || n;
  if n <> 7 then raise exception 'PDFs de nota: esperava 7, mudei %', n; end if;

  update pcp_pedidos_compra set opl = v_novo, vinculo_descricao = replace(vinculo_descricao, v_velho, v_novo), descricao_material = replace(descricao_material, v_velho, v_novo) where opl = v_velho;
  get diagnostics n = row_count; rel := rel || ' compras=' || n;
  if n <> 2 then raise exception 'Compras: esperava 2, mudei %', n; end if;

  update demandas_setoriais set numero_opl = v_novo, opl = case when opl = v_velho then v_novo else opl end where numero_opl = v_velho;
  get diagnostics n = row_count; rel := rel || ' demandas_setor=' || n;
  if n <> 2 then raise exception 'Demandas de setor: esperava 2, mudei %', n; end if;

  update engenharia_desenvolvimento set numero_opl = v_novo, titulo = replace(titulo, v_velho, v_novo) where numero_opl = v_velho;
  get diagnostics n = row_count; rel := rel || ' desenvolvimento=' || n;
  if n <> 1 then raise exception 'Desenvolvimento: esperava 1, mudei %', n; end if;

  update demandas_avulsas set vinculo_descricao = replace(vinculo_descricao, v_velho, v_novo), vinculos = replace(vinculos::text, v_velho, v_novo)::jsonb
   where vinculo_descricao like v_velho || '%';
  get diagnostics n = row_count; rel := rel || ' demandas=' || n;
  if n <> 2 then raise exception 'Demandas: esperava 2, mudei %', n; end if;

  update terceiros_servicos set venda_base = v_novo, ligacao_rotulo = replace(ligacao_rotulo, v_velho, v_novo), descricao = replace(descricao, v_velho, v_novo) where venda_base = v_velho;
  get diagnostics n = row_count; rel := rel || ' terceiros=' || n;
  if n <> 8 then raise exception 'Terceiros: esperava 8, mudei %', n; end if;

  -- conferência: o que ficou
  select rel || ' | OPs: ' || string_agg(o.opl || ' ' || o.faturamento_empresa || ' NF ' || coalesce(o.numero_nf, '-') || ' NFS ' || coalesce(o.numero_nf_servico, '-') || ' [' || o.status_geral || ']', '; ' order by o.opl)
    into rel from oples o where o.opl like v_novo || '/%';
  select rel || ' | sobrou A1731: oples=' || (select count(*) from oples where opl like v_velho || '%')
    || ' anexos=' || (select count(*) from opl_anexos where opl_numero like v_velho || '%')
    || ' horas_tarefas=' || (select count(*) from engenharia_horas_tarefas where numero_opl like v_velho || '%')
    || ' historico=' || (select count(*) from logs_movimentacao_opl where numero_opl like v_velho || '%')
    || ' | desenv_norm=' || coalesce((select numero_opl_norm from engenharia_desenvolvimento where numero_opl = v_novo limit 1), '?')
    || ' | autores das linhas novas: ' || (select string_agg(distinct usuario_nome, ', ') from logs_movimentacao_opl where numero_opl like v_novo || '/%' and data_hora >= now())
    into rel;

  if v_ensaio then raise exception 'ENSAIO OK (nada gravado):%', rel; end if;
  raise notice '%', rel;
end $$;
