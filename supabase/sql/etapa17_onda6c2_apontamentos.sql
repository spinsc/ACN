-- Etapa 17, onda 6c, parte 2 de 2 (25/12/2026, pedido do Matheus Spinelli): apontamentos da Engenharia e listas de cada setor: todos continuam lendo, só a aba dona grava.
-- APLICADA em produção em 25/12/2026, com o OK dele.
-- Modelo da onda 4b (etapa17_onda4b_gravacao_por_aba.sql). A conta é a da tem_alguma_aba: Admin, lista de abas vazia = todas, ou alguma das abas da linha. Quem grava em cada tabela foi
--   conferido no código (toda gravação de tela, função e gatilho) e na auditoria: ninguém ativo que já gravou nelas fica de fora.
-- Tela nova que grave numa destas tabelas a partir de outra aba precisa entrar na linha dela aqui: sem isso, incluir é recusado e alterar ou apagar responde "ok, 0 linhas".
-- Custo: a regra de LER não muda; as de gravar são uma conferência por comando, com (select ...).
-- Ensaio: etapa17_ensaio_onda6c.sql (as duas partes). Desfazer: etapa17_onda6c2_apontamentos_reverter.sql. Aplicar fora do horário: a troca da regra trava cada tabela por um instante.

set local lock_timeout = '3s';

do $mig$
declare r record; v_i text; v_u text; v_d text;
begin
  for r in
    select * from (values
      ('fiscal_clientes',                  'fiscal +gerente',      'fiscal +gerente',      'admin'),
      ('engenharia_horas_tarefas',         'engenharia',           'engenharia',           'admin'),
      ('engenharia_tarefas_anexos',        'engenharia',           'engenharia',           'engenharia'),
      ('engenharia_desenvolvimento_itens', 'pcp',                  'engenharia',           'admin'),
      ('horas_extras',                     'engenharia',           'engenharia',           'admin'),
      ('op_remessa_complementos',          'almoxarifado telecom', 'almoxarifado telecom', 'admin'),
      ('producao_equipes',                 'producao',             'producao',             'admin'),
      ('tipos_servico_voucher',            'producao',             'producao',             'producao'),
      ('sac_categorias',                   'sac',                  'sac',                  'admin'),
      ('sac_equipamentos',                 'sac',                  'sac',                  'admin'),
      ('sac_tipos_servico',                'sac',                  'sac',                  'admin'),
      ('frota_veiculos',                   'viagens',              'viagens',              'admin'),
      ('frota_manutencoes',                'viagens',              'viagens',              'viagens'),
      ('centro_custo_categorias',          'financeiro compras',   'financeiro compras',   'admin'),
      ('licitacao_pedidos',                'licitacoes',           'licitacoes',           'licitacoes'),
      ('crm_estagios_funil',               'admin',                'admin',                'admin'),
      ('veiculos_fipe_marcas',             'admin',                'admin',                'admin'),
      ('veiculos_fipe_modelos',            'admin',                'admin',                'admin'),
      ('veiculos_fipe_sync',               'admin',                'admin',                'admin')
    ) as t(tabela, inclui, altera, apaga)
  loop
    -- 'admin' = só o Admin; senão, as abas da lista; '+gerente' = também o perfil de gerente
    select max(x.regra) filter (where x.k = 1), max(x.regra) filter (where x.k = 2), max(x.regra) filter (where x.k = 3) into v_i, v_u, v_d
      from (select k, case when q = 'admin' then '(select public.eh_admin())'
                           else format('(select public.tem_alguma_aba(%L::text[]))', array_remove(string_to_array(q, ' '), '+gerente')) || case when q like '%+gerente%' then ' or (select public.op_eh_gerente())' else '' end end as regra
              from (values (1, r.inclui), (2, r.altera), (3, r.apaga)) v(k, q)) x;
    execute format('drop policy if exists etapa17_logado on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_logado_i on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_logado_u on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_admin_d on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_le on public.%I', r.tabela);
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', r.tabela);
    execute format('create policy etapa17_grava_aba_i on public.%I for insert to authenticated with check (%s)', r.tabela, v_i);
    execute format('create policy etapa17_grava_aba_u on public.%I for update to authenticated using (%s) with check (%s)', r.tabela, v_u, v_u);
    execute format('create policy etapa17_grava_aba_d on public.%I for delete to authenticated using (%s)', r.tabela, v_d);
  end loop;
end $mig$;
