-- Desfaz a parte 2 da onda 6b (etapa17_onda6b2_apagar.sql).
set local lock_timeout = '3s';

do $rev$
declare t text; p text;
begin
  foreach t in array array[
    'almox_avisos_pendencia_sanada_vistos', 'almoxarifado_solicitacoes_reposicao', 'centro_custo_categorias', 'centro_custo_fechamentos', 'centros_custo_alertas',
    'crm_estagios_funil', 'engenharia_desenvolvimento_itens', 'entity_views', 'fiscal_clientes', 'fiscal_itens',
    'frota_reservas', 'frota_veiculos', 'horas_extras', 'mkt_intervencoes', 'mkt_pedidos_registro',
    'ofis', 'oples_reboque_modelos', 'producao_equipes', 'registro_leituras', 'sac_categorias',
    'sac_equipamentos', 'sac_tipos_servico', 'terceiros_pagamento_anexos', 'veiculos_fipe_anos', 'veiculos_fipe_marcas',
    'veiculos_fipe_modelos', 'veiculos_fipe_sync', 'visualizacoes_recentes'] loop
    foreach p in array array['etapa17_le', 'etapa17_logado_i', 'etapa17_logado_u', 'etapa17_admin_u', 'etapa17_admin_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
end $rev$;
