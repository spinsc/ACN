-- Etapa 17, onda 6b (25/12/2026, pedido do Matheus Spinelli): apagar passa a ser só do Admin onde nenhuma tela apaga, e o histórico só recebe linha nova.
-- Decisão dele em 25/12/2026: "só o Admin" (o Painel de dados do Admin continua funcionando). LER, INCLUIR e ALTERAR continuam de quem entrou; no histórico, alterar também é só do Admin.
-- O que as telas já deixam excluir (documento, anexo, viagem, compromisso, cadastros) NÃO está nestas listas. Tela nova com botão de excluir numa destas tabelas precisa de regra nova aqui:
--   sem isso o banco responde "ok, 0 linhas".
-- PARTE 1 de 2: tabelas de trabalho e histórico, mais a troca do número da OP (renomear_opl), que alterava o histórico com o direito de quem chama e passaria a falhar CALADA:
--   agora roda com o poder do dono e acha a pessoa pelo crachá. Quem pode trocar o número não mudou (Admin, gerentes, Comercial, CRM, Licitações e quem tem a permissão).
-- Aplicar fora do horário: a troca da regra trava cada tabela por um instante. Ensaio: etapa17_ensaio_onda6b1.sql. Desfazer: etapa17_onda6b1_apagar_e_historico_reverter.sql.
-- APLICADA em produção em 25/12/2026, com o OK do Matheus (ensaio de 26 pessoas, 0 falhas).

set local lock_timeout = '3s';

create or replace function public.renomear_opl(p_opl_id uuid, p_novo text, p_email text, p_incluir_desmembradas boolean default true)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  refs constant text[] := array[
    'agendamentos_manutencao.numero_opl', 'ajustes_trabalhos.opl', 'ajustes_trabalhos.opl_referencia',
    'compras_requisicoes.opl', 'cotacoes_precos.opl_numero',
    'cotacoes_propostas.opl_numero', 'cq_auditorias.numero_opl', 'cq_auditorias.opl',
    'crm_vendas.numero_op', 'demandas_setoriais.numero_opl', 'demandas_setoriais.opl',
    'engenharia_desenvolvimento.numero_opl', 'engenharia_horas_tarefas.numero_opl',
    'laboratorio_equipamentos.opl',
    'licitacao_pedidos.opl', 'logs_movimentacao_opl.numero_opl', 'mkt_intervencoes.numero_opl',
    'mkt_pedidos_registro.numero_opl', 'opl_anexos.opl_numero',
    'pcp_pedidos_compra.opl', 'pcp_pedidos_serralheria.opl', 'qualidade_checklists.opl',
    'veiculos_nfc.opl_numero',
    'vistorias_patio.opl', 'vouchers_servico.numero_pvop'
  ];
  v_perfil text; v_nome text; v_flag boolean; v_email text; v_real text;
  v_antigo text;
  v_novo text := trim(coalesce(p_novo, ''));
  v_ref text; v_n int; v_refs int := 0; v_ops int := 0; v_colisao text;
  r record;
begin
  -- quem é a pessoa vem do crachá (uid_efetivo, com o "Ver como"); o p_email segue na assinatura só porque a tela o manda
  select a.perfil, a.nome, coalesce(a.pode_alterar_numero_op, false), a.email into v_perfil, v_nome, v_flag, v_email
    from auth_usuarios a where a.auth_id = public.uid_efetivo() and coalesce(a.ativo, false) limit 1;
  if v_perfil is null or not (v_perfil = 'Admin' or v_perfil ilike 'gerente%' or v_perfil in ('Comercial', 'CRM', 'Licitações') or v_flag) then
    raise exception 'Somente administradores, gerentes e as equipes de Comercial e Licitações e quem recebeu essa permissão podem alterar o número da OP.';
  end if;

  if auth.uid() is distinct from public.uid_efetivo() then
    select a.nome, a.email into v_real, v_email from auth_usuarios a where a.auth_id = auth.uid() limit 1;
    v_nome := coalesce(v_real, 'Admin') || ' (vendo como ' || v_nome || ')';
  end if;

  -- a função roda com o poder do dono e não passa pela regra que esconde a OP excluída: o filtro vai escrito
  select opl into v_antigo from oples where id = p_opl_id and excluida_em is null for update;
  if v_antigo is null then raise exception 'OP não encontrada.'; end if;
  if v_novo = '' then raise exception 'Informe o novo número da OP.'; end if;
  if v_novo = trim(v_antigo) then raise exception 'O número novo é igual ao atual.'; end if;

  create temp table if not exists _renomear_opl (id uuid, antigo text, novo text) on commit drop;
  truncate _renomear_opl;
  insert into _renomear_opl values (p_opl_id, v_antigo, v_novo);
  if p_incluir_desmembradas and v_antigo !~ '/[0-9]+$' then
    insert into _renomear_opl
      select id, opl, v_novo || substring(opl from length(v_antigo) + 1)
        from oples
       where id <> p_opl_id and excluida_em is null
         and left(opl, length(v_antigo)) = v_antigo
         and substring(opl from length(v_antigo) + 1) ~ '^/[0-9]+$';
  end if;

  select x.novo into v_colisao
    from _renomear_opl x join oples o on trim(o.opl) = trim(x.novo)
   where o.id not in (select id from _renomear_opl) limit 1;
  if v_colisao is not null then
    raise exception 'Já existe uma OP com o número %.', v_colisao;
  end if;

  for r in select * from _renomear_opl loop
    update oples set opl = r.novo, data_atualizacao = now() where id = r.id;
    v_ops := v_ops + 1;
    foreach v_ref in array refs loop
      execute format('update public.%I set %I = $1 where trim(%I::text) = trim($2)',
                     split_part(v_ref, '.', 1), split_part(v_ref, '.', 2), split_part(v_ref, '.', 2))
        using r.novo, r.antigo;
      get diagnostics v_n = row_count;
      v_refs := v_refs + v_n;
    end loop;
    update pcp_fretes set vinculo_desc = replace(vinculo_desc, trim(r.antigo), r.novo)
     where vinculo_id = r.id and vinculo_desc like '%' || trim(r.antigo) || '%';
    get diagnostics v_n = row_count;
    v_refs := v_refs + v_n;

    insert into logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo,
                                       usuario_nome, usuario_email, usuario_setor, data_hora)
    select r.id, r.novo, v_perfil,
           'Número da OP alterado de ' || trim(r.antigo) || ' para ' || r.novo || ' por ' || coalesce(v_nome, v_email) || '.',
           o.status_geral, o.status_geral, coalesce(v_nome, v_email), v_email, v_perfil, now()
      from oples o where o.id = r.id;
  end loop;

  return jsonb_build_object('antigo', trim(v_antigo), 'novo', v_novo, 'ops', v_ops, 'referencias', v_refs);
end $function$;
revoke all on function public.renomear_opl(uuid, text, text, boolean) from public, anon;
grant execute on function public.renomear_opl(uuid, text, text, boolean) to authenticated;

do $mig$
declare t text;
begin
  foreach t in array array[
    'logs_movimentacao_opl', 'pcp_pedidos_compra_historico', 'analise_logs', 'logistica_manifestos', 'cq_auditorias',
    'ajustes_trabalhos'] loop
    execute format('drop policy if exists etapa17_logado on public.%I', t);
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_u on public.%I for update to authenticated using ((select public.eh_admin())) with check ((select public.eh_admin()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $mig$;

do $mig$
declare t text;
begin
  foreach t in array array[
    'oples', 'pcp_pedidos_compra', 'demandas_avulsas', 'demandas_setoriais', 'sac_ordens_servico',
    'pcp_fretes', 'pcp_pedidos_faturamento', 'pcp_aprovacoes', 'analise_solicitacoes', 'analise_setores',
    'analise_anexos', 'cotacoes_precos', 'cotacoes_propostas', 'crm_vendas', 'engenharia_desenvolvimento',
    'engenharia_horas_tarefas', 'estoque_reservas', 'op_remessas', 'op_remessa_complementos', 'garantia_atendimentos',
    'vistorias_patio', 'veiculos'] loop
    execute format('drop policy if exists etapa17_logado on public.%I', t);
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_u on public.%I for update to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $mig$;
