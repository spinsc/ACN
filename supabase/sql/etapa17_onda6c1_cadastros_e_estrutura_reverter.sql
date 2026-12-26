-- Desfaz a parte 1 da onda 6c (etapa17_onda6c1_cadastros_e_estrutura.sql): cada tabela volta à regra que tinha.
set local lock_timeout = '3s';

do $rev$
declare t text; p text;
begin
  -- estas voltam ao "quem entrou faz tudo"
  foreach t in array array[
    'veiculo_item_materiais', 'veiculo_regras', 'veiculo_regra_condicoes', 'veiculo_regra_materiais', 'item_perguntas',
    'item_pergunta_opcoes', 'cadastro_itens', 'chicote_materiais', 'cadastro_produtos', 'cadastro_produtos_itens',
    'estoque_categorias']::text[] loop
    foreach p in array array['etapa17_le', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
  -- estas voltam ao que a onda 6b deixou (apagar só o Admin)
  foreach t in array array[
    'estoque_reservas', 'almoxarifado_solicitacoes_reposicao', 'fiscal_itens']::text[] loop
    foreach p in array array['etapa17_le', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_u on public.%I for update to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $rev$;

drop trigger if exists cadastro_itens_colunas_do_admin on public.cadastro_itens;
drop function if exists public.cadastro_itens_colunas_do_admin();
grant execute on function public.unificar_item(uuid, uuid, text, boolean) to authenticated;
