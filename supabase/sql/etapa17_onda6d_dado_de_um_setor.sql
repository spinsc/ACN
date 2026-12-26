-- Etapa 17, onda 6d (25/12/2026, pedido do Matheus Spinelli): o dado que é de um setor só passa a ser LIDO e gravado só por quem tem a aba.
-- APLICADA em produção em 25/12/2026, com o OK dele.
-- Até aqui todos que entravam liam estas tabelas; nenhuma tela de outro setor as mostra. A conta é a da tem_alguma_aba: Admin, lista de abas vazia = todas, ou alguma das abas da linha.
-- Decisão do Matheus (25/12/2026): o histórico do CRM e os documentos das licitações lê quem tem CRM, Licitações ou Telecom; responder a uma Menção continua valendo para todos.
--   Por isso QUALQUER pessoa que entrou ainda INCLUI a observação no histórico do card e o andamento da licitação (Menção respondida e frete entregue), sem ler o resto.
-- crm_historico, alterar: CRM e Telecom, porque o gatilho que junta as duas linhas da mudança de etapa (crm_historico_junta_etapa) roda com o direito de quem grava.
-- centro_custo_fechamentos continua lido por todos: a tela que não lesse o fechamento acharia que o mês está aberto. Quem fecha e reabre segue no gatilho dela.
-- Tela nova que LEIA uma destas tabelas a partir de outra aba precisa entrar na linha dela aqui: sem isso a leitura vem VAZIA, sem erro. Na gravação, incluir é recusado e alterar ou apagar responde "ok, 0 linhas".
-- O portal do cliente, o Calendário, a troca do número da OP e a troca de nome de usuário leem por função com o poder do dono: não mudam.
-- Custo: uma conferência por comando, com (select ...). Ensaio: etapa17_ensaio_onda6d.sql. Desfazer: etapa17_onda6d_dado_de_um_setor_reverter.sql. Aplicar fora do horário: a troca da regra trava cada tabela por um instante.

set local lock_timeout = '3s';

do $mig$
declare r record; p text; v text[];
begin
  for r in
    select * from (values
      ('crm_historico',                 'crm licitacoes telecom',                          'crm licitacoes telecom',                          'crm telecom', 'admin',                                  'tipo = ''observacao'''),
      ('licitacao_documentos',          'crm licitacoes telecom',                          'crm licitacoes',                                  'licitacoes',  'crm licitacoes',                         'categoria = ''andamento'''),
      ('crm_vendas',                    'crm',                                             'crm',                                             'crm',         'admin',                                  ''),
      ('cotacoes_propostas',            'cotacoes telecom crm licitacoes formacao_precos', 'cotacoes telecom crm licitacoes formacao_precos', 'cotacoes',    'admin',                                  ''),
      ('cotacoes_precos_ordens_compra', 'compras telecom crm licitacoes formacao_precos',  'telecom crm licitacoes formacao_precos',          'admin',       'telecom crm licitacoes formacao_precos', ''),
      ('registro_leituras',             'licitacoes',                                      'licitacoes',                                      'licitacoes',  'admin',                                  ''),
      ('financeiro_tarefas',            'financeiro',                                      'financeiro',                                      'financeiro',  'financeiro',                             ''),
      ('centros_custo_alertas',         'financeiro',                                      'financeiro',                                      'financeiro',  'admin',                                  ''),
      ('centro_custo_fechamentos',      'todos',                                           'financeiro',                                      'financeiro',  'admin',                                  ''),
      ('veiculos_nfc',                  'nfc',                                             'nfc',                                             'nfc',         'nfc',                                    ''),
      ('servicos_executados_nfc',       'nfc',                                             'nfc',                                             'admin',       'nfc',                                    ''),
      ('chamados_suporte',              'nfc sac',                                         'admin',                                           'sac',         'nfc',                                    ''),
      ('vouchers_servico',              'producao',                                        'producao',                                        'admin',       'producao',                               ''),
      ('mkt_intervencoes',              'marketing',                                       'marketing',                                       'admin',       'admin',                                  ''),
      ('mkt_pedidos_registro',          'marketing',                                       'marketing',                                       'marketing',   'admin',                                  '')
    ) as t(tabela, le, inclui, altera, apaga, qualquer_um_inclui)
  loop
    -- 'admin' = só o Admin; 'todos' = quem entrou; senão, as abas da lista
    select array_agg(case q when 'admin' then '(select public.eh_admin())' when 'todos' then '(select public.esta_logado())'
                            else format('(select public.tem_alguma_aba(%L::text[]))', string_to_array(q, ' ')) end order by k) into v
      from unnest(array[r.le, r.inclui, r.altera, r.apaga]) with ordinality x(q, k);
    if r.qualquer_um_inclui <> '' then v[2] := v[2] || format(' or ((select public.esta_logado()) and %s)', r.qualquer_um_inclui); end if;
    foreach p in array array['etapa17_logado', 'etapa17_logado_i', 'etapa17_logado_u', 'etapa17_admin_d', 'etapa17_le',
      'etapa17_le_aba', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop
      execute format('drop policy if exists %I on public.%I', p, r.tabela);
    end loop;
    execute format('create policy %I on public.%I for select to authenticated using (%s)', case when r.le = 'todos' then 'etapa17_le' else 'etapa17_le_aba' end, r.tabela, v[1]);
    execute format('create policy etapa17_grava_aba_i on public.%I for insert to authenticated with check (%s)', r.tabela, v[2]);
    execute format('create policy etapa17_grava_aba_u on public.%I for update to authenticated using (%s) with check (%s)', r.tabela, v[3], v[3]);
    execute format('create policy etapa17_grava_aba_d on public.%I for delete to authenticated using (%s)', r.tabela, v[4]);
  end loop;
end $mig$;

-- "Últimas visualizadas" (CRM e Licitações) é de cada pessoa: ela lê e grava só o que ela mesma abriu
drop policy if exists etapa17_le on public.visualizacoes_recentes;
drop policy if exists etapa17_logado_i on public.visualizacoes_recentes;
drop policy if exists etapa17_logado_u on public.visualizacoes_recentes;
create policy etapa17_proprio_le on public.visualizacoes_recentes for select to authenticated using (usuario_id = (select public.usuario_atual_id()));
create policy etapa17_proprio_i on public.visualizacoes_recentes for insert to authenticated with check (usuario_id = (select public.usuario_atual_id()));
create policy etapa17_proprio_u on public.visualizacoes_recentes for update to authenticated using (usuario_id = (select public.usuario_atual_id())) with check (usuario_id = (select public.usuario_atual_id()));
