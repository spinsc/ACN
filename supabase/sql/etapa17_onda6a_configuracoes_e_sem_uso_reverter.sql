-- Desfaz a onda 6a (etapa17_onda6a_configuracoes_e_sem_uso.sql).
set local lock_timeout = '3s';

do $rev$
declare t text; p text;
begin
  foreach t in array array[
    'configuracoes_sistema'] loop
    foreach p in array array['etapa17_le', 'etapa17_admin_i', 'etapa17_admin_u', 'etapa17_admin_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
end $rev$;

do $rev$
declare t text; p text;
begin
  foreach t in array array[
    'backup_18e_oples_status', 'cadastro_itens_conjunto_eletrico_apagados_20261021', 'categorias_servico', 'chicotes_especiais', 'compras_especiais',
    'compras_requisicoes', 'cq_checklist_itens', 'crm_config', 'demandas_diretas', 'entity_relations',
    'indices_medicao', 'kpi_metas', 'laboratorio_equipamentos', 'pcp_pedidos_serralheria', 'projetos_especiais',
    'qualidade_checklists', 'serralheria_especiais', 'tecnicos'] loop
    foreach p in array array['etapa17_so_admin'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
end $rev$;

grant execute on function public.licitacao_doc_touch_licitacao() to authenticated;
