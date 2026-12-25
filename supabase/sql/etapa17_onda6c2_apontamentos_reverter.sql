-- Desfaz a parte 2 da onda 6c (etapa17_onda6c2_apontamentos.sql): cada tabela volta à regra que tinha.
set local lock_timeout = '3s';

do $rev$
declare t text; p text;
begin
  -- estas voltam ao "quem entrou faz tudo"
  foreach t in array array[
    'engenharia_tarefas_anexos', 'tipos_servico_voucher', 'frota_manutencoes', 'licitacao_pedidos']::text[] loop
    foreach p in array array['etapa17_le', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
  -- estas voltam ao que a onda 6b deixou (apagar só o Admin)
  foreach t in array array[
    'fiscal_clientes', 'engenharia_horas_tarefas', 'engenharia_desenvolvimento_itens', 'horas_extras', 'op_remessa_complementos',
    'producao_equipes', 'sac_categorias', 'sac_equipamentos', 'sac_tipos_servico', 'frota_veiculos',
    'centro_custo_categorias', 'crm_estagios_funil', 'veiculos_fipe_marcas', 'veiculos_fipe_modelos', 'veiculos_fipe_sync']::text[] loop
    foreach p in array array['etapa17_le', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_u on public.%I for update to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $rev$;
