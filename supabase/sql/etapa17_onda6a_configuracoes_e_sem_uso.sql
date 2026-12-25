-- Etapa 17, onda 6a (25/12/2026, pedido do Matheus Spinelli): configurações do sistema com a mesma regra do painel do Admin, e tabelas que nenhuma tela usa.
-- Por que: a tela só deixa o Admin mudar as configurações (cotações, réguas de markup, percentual do frete cobrado, portal NFC e "centro obrigatório", que também só ele liga:
--   CentroCustoFicha.tsx, podeMudarRegra); o banco passa a conferir o mesmo. LER continua de quem entrou, menos o PIN global do portal, que só o painel do Admin mostra.
--   A regra da chave pública (portal_le_config, quatro chaves de exibição) não muda; a área restrita do portal confere o PIN por função própria.
-- As tabelas da lista não são lidas nem gravadas por tela, função de servidor ou portal (conferido em 25/12/2026); só o Painel de dados do Admin mostra uma delas.
-- Custo: configurações têm poucas linhas; as conferências são uma por consulta, com (select ...).
-- Ensaio: etapa17_ensaio_onda6a.sql. Desfazer: etapa17_onda6a_configuracoes_e_sem_uso_reverter.sql.
-- APLICADA em produção em 25/12/2026, com o OK do Matheus (ensaio de 26 pessoas, 0 falhas).

set local lock_timeout = '3s';

drop policy if exists etapa17_logado on public.configuracoes_sistema;
create policy etapa17_le on public.configuracoes_sistema for select to authenticated using ((select public.esta_logado()) and (chave <> 'nfc_pin_global' or (select public.eh_admin())));
create policy etapa17_admin_i on public.configuracoes_sistema for insert to authenticated with check ((select public.eh_admin()));
create policy etapa17_admin_u on public.configuracoes_sistema for update to authenticated using ((select public.eh_admin())) with check ((select public.eh_admin()));
create policy etapa17_admin_d on public.configuracoes_sistema for delete to authenticated using ((select public.eh_admin()));

do $mig$
declare t text;
begin
  foreach t in array array[
    'backup_18e_oples_status', 'cadastro_itens_conjunto_eletrico_apagados_20261021', 'categorias_servico', 'chicotes_especiais', 'compras_especiais',
    'compras_requisicoes', 'cq_checklist_itens', 'crm_config', 'demandas_diretas', 'entity_relations',
    'indices_medicao', 'kpi_metas', 'laboratorio_equipamentos', 'pcp_pedidos_serralheria', 'projetos_especiais',
    'qualidade_checklists', 'serralheria_especiais', 'tecnicos'] loop
    execute format('drop policy if exists etapa17_logado on public.%I', t);
    execute format('create policy etapa17_so_admin on public.%I for all to authenticated using ((select public.eh_admin())) with check ((select public.eh_admin()))', t);
  end loop;
end $mig$;

revoke all on function public.licitacao_doc_touch_licitacao() from public, anon, authenticated;
