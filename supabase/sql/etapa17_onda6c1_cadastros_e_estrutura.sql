-- Etapa 17, onda 6c, parte 1 de 2 (25/12/2026, pedido do Matheus Spinelli): cadastro de itens e produtos, estrutura de instalação e estoque: todos continuam lendo, só a aba dona grava.
-- APLICADA em produção em 25/12/2026, com o OK dele.
-- Modelo da onda 4b (etapa17_onda4b_gravacao_por_aba.sql). A conta é a da tem_alguma_aba: Admin, lista de abas vazia = todas, ou alguma das abas da linha. Quem grava em cada tabela foi
--   conferido no código (toda gravação de tela, função e gatilho) e na auditoria: ninguém ativo que já gravou nelas fica de fora.
-- Tela nova que grave numa destas tabelas a partir de outra aba precisa entrar na linha dela aqui: sem isso, incluir é recusado e alterar ou apagar responde "ok, 0 linhas".
-- Custo: a regra de LER não muda; as de gravar são uma conferência por comando, com (select ...).
-- Ensaio: etapa17_ensaio_onda6c.sql (as duas partes). Desfazer: etapa17_onda6c1_cadastros_e_estrutura_reverter.sql. Aplicar fora do horário: a troca da regra trava cada tabela por um instante.

set local lock_timeout = '3s';

do $mig$
declare r record; v_i text; v_u text; v_d text;
begin
  for r in
    select * from (values
      ('veiculo_item_materiais',              'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('veiculo_regras',                      'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('veiculo_regra_condicoes',             'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('veiculo_regra_materiais',             'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('item_perguntas',                      'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('item_pergunta_opcoes',                'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('cadastro_itens',                      'admin',             'almoxarifado pcp sac',                     'admin'),
      ('chicote_materiais',                   'admin',             'admin',                                    'admin'),
      ('cadastro_produtos',                   'cadastro_produtos', 'cadastro_produtos',                        'cadastro_produtos'),
      ('cadastro_produtos_itens',             'cadastro_produtos', 'cadastro_produtos',                        'cadastro_produtos'),
      ('estoque_categorias',                  'almoxarifado',      'almoxarifado',                             'almoxarifado'),
      ('estoque_reservas',                    'pcp',               'almoxarifado telecom pcp producao fiscal', 'admin'),
      ('almoxarifado_solicitacoes_reposicao', 'almoxarifado',      'pcp',                                      'admin'),
      ('fiscal_itens',                        'fiscal +gerente',   'fiscal +gerente',                          'admin')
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

-- A regra por linha não enxerga coluna: Almoxarifado, PCP e SAC alteram o item, mas só no que as telas deles mudam. O resto (nome, código, unidade, NCM, impostos…) é do Admin.
-- O saldo (estoque_atual, estoque_inacabado) está na lista porque já tem o seu próprio gatilho, com a mensagem dele (cadastro_itens_protege_saldo).
-- Função que roda com o poder do dono (movimento de estoque, aplicar o custo da nota) não passa por aqui: ela mesma confere quem chama.
create or replace function public.cadastro_itens_colunas_do_admin()
returns trigger language plpgsql set search_path to 'public', 'pg_temp' as $function$
declare v_livres text[] := array['controla_estoque', 'estoque_minimo', 'estoque_ideal', 'categoria_estoque_id', 'local_estoque', 'tem_serial', 'atualizado_em', 'estoque_atual', 'estoque_inacabado'];
begin
  if current_user = 'authenticated' and (to_jsonb(new) - v_livres) is distinct from (to_jsonb(old) - v_livres) and not (select public.eh_admin()) then
    raise exception 'Só o Admin altera o cadastro do item. O seu setor muda o controle de estoque, o mínimo, o ideal, a categoria, o endereço e a marca de serial.';
  end if;
  return new;
end;
$function$;
revoke all on function public.cadastro_itens_colunas_do_admin() from public, anon, authenticated;
drop trigger if exists cadastro_itens_colunas_do_admin on public.cadastro_itens;
create trigger cadastro_itens_colunas_do_admin before update on public.cadastro_itens for each row execute function public.cadastro_itens_colunas_do_admin();

-- Juntar dois itens repetidos mexe em onze tabelas com o direito de quem chama, nenhuma tela usa e qualquer pessoa que entrou podia chamar: sai de quem entrou (as sessões de manutenção rodam como dono).
revoke all on function public.unificar_item(uuid, uuid, text, boolean) from public, anon, authenticated;
