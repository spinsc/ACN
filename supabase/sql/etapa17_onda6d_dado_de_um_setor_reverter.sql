-- Desfaz a onda 6d (etapa17_onda6d_dado_de_um_setor.sql): cada tabela volta à regra que tinha.
set local lock_timeout = '3s';

do $rev$
declare t text; p text;
begin
  -- estas voltam ao "quem entrou faz tudo"
  foreach t in array array['crm_historico', 'licitacao_documentos', 'cotacoes_precos_ordens_compra', 'financeiro_tarefas',
      'veiculos_nfc', 'servicos_executados_nfc', 'chamados_suporte', 'vouchers_servico'] loop
    foreach p in array array['etapa17_le', 'etapa17_le_aba', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d',
      'etapa17_admin_d', 'etapa17_proprio_le', 'etapa17_proprio_i', 'etapa17_proprio_u'] loop
      execute format('drop policy if exists %I on public.%I', p, t);
    end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
  -- estas voltam ao que a onda 6b deixou (apagar só o Admin)
  foreach t in array array['crm_vendas', 'cotacoes_propostas', 'registro_leituras', 'centros_custo_alertas',
      'centro_custo_fechamentos', 'mkt_intervencoes', 'mkt_pedidos_registro', 'visualizacoes_recentes'] loop
    foreach p in array array['etapa17_le', 'etapa17_le_aba', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d',
      'etapa17_admin_d', 'etapa17_proprio_le', 'etapa17_proprio_i', 'etapa17_proprio_u'] loop
      execute format('drop policy if exists %I on public.%I', p, t);
    end loop;
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_u on public.%I for update to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $rev$;
