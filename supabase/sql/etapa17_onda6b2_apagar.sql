-- Etapa 17, onda 6b (25/12/2026, pedido do Matheus Spinelli): apagar passa a ser só do Admin onde nenhuma tela apaga, e o histórico só recebe linha nova.
-- Decisão dele em 25/12/2026: "só o Admin" (o Painel de dados do Admin continua funcionando). LER, INCLUIR e ALTERAR continuam de quem entrou; no histórico, alterar também é só do Admin.
-- O que as telas já deixam excluir (documento, anexo, viagem, compromisso, cadastros) NÃO está nestas listas. Tela nova com botão de excluir numa destas tabelas precisa de regra nova aqui:
--   sem isso o banco responde "ok, 0 linhas".
-- PARTE 2 de 2: cadastros e apontamentos. Ensaio: etapa17_ensaio_onda6b2.sql. Desfazer: etapa17_onda6b2_apagar_reverter.sql.
-- APLICADA em produção em 25/12/2026, com o OK do Matheus (ensaio de 26 pessoas, 0 falhas).

set local lock_timeout = '3s';

do $mig$
declare t text;
begin
  foreach t in array array[
    'almox_avisos_pendencia_sanada_vistos', 'almoxarifado_solicitacoes_reposicao', 'centro_custo_categorias', 'centro_custo_fechamentos', 'centros_custo_alertas',
    'crm_estagios_funil', 'engenharia_desenvolvimento_itens', 'entity_views', 'fiscal_clientes', 'fiscal_itens',
    'frota_reservas', 'frota_veiculos', 'horas_extras', 'mkt_intervencoes', 'mkt_pedidos_registro',
    'ofis', 'oples_reboque_modelos', 'producao_equipes', 'registro_leituras', 'sac_categorias',
    'sac_equipamentos', 'sac_tipos_servico', 'terceiros_pagamento_anexos', 'veiculos_fipe_anos', 'veiculos_fipe_marcas',
    'veiculos_fipe_modelos', 'veiculos_fipe_sync', 'visualizacoes_recentes'] loop
    execute format('drop policy if exists etapa17_logado on public.%I', t);
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_u on public.%I for update to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $mig$;
