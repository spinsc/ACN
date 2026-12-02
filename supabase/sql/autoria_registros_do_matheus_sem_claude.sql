-- Aplicado em 02/12/2026 (migração `autoria_registros_do_matheus_sem_claude`), pedido do Matheus Spinelli:
-- o que ele pediu ao Claude é dele, não "Claude fez". Só mudou o NOME do autor; nada mais foi mexido.
--
-- Entraram só as linhas ligadas ao trabalho dele: estrutura de veículos por planilha (materiais, regras, perguntas,
-- veículos), cadastro de itens, kit do chicote e as que já diziam "MATHEUS SPINELLI (... por Claude ...)" ou
-- "a pedido de Matheus Spinelli". Linhas mexidas: veiculo_item_materiais 1.127, veiculo_regras 148, veiculos 2,
-- item_perguntas 49, cadastro_itens 2, estoque_reservas 43, op_configuracao_respostas 64,
-- logs_movimentacao_opl 2 e 13 entradas do histórico de demandas_setoriais (total 1.450).
--
-- FICARAM COMO ESTAVAM, de propósito (não dá para saber quem pediu, ou a decisão foi não mexer):
-- "a pedido do Admin", "via Luciano", as de Thiago, "a pedido do usuário" sem contexto, o padrão da Controladora
-- Detech (127), o backfill de agosto (51), audit_log (248), tabelas de cópia (*_antes_*) e licitacao_documentos.
--
-- Não tem reverter: o texto de antes é o que está na lista acima ("Claude — planilha …" etc.).
set local session_replication_role = replica;

create or replace function pg_temp.sem_claude(v text) returns text language sql immutable as $f$
  select case
    when v ~ '^Claude — a pedido do usuário \((.*)\)$'        then regexp_replace(v, '^Claude — a pedido do usuário \((.*)\)$', 'Matheus Spinelli — \1')
    when v ~ '^Claude \(a pedido do usuário\) — (.*)$'        then regexp_replace(v, '^Claude \(a pedido do usuário\) — (.*)$', 'Matheus Spinelli — \1')
    when v ~ '^Claude \(a pedido do usuário\)$'                then 'Matheus Spinelli'
    when v ~ '^Claude \(a pedido do usuário\) (\d.*)$'         then regexp_replace(v, '^Claude \(a pedido do usuário\) (\d.*)$', 'Matheus Spinelli \1')
    when v ~ '^Claude — a pedido \((.*)\)$'                    then regexp_replace(v, '^Claude — a pedido \((.*)\)$', 'Matheus Spinelli (\1)')
    when v ~ '^Claude \(pedido do usuário, (.*)\)$'            then regexp_replace(v, '^Claude \(pedido do usuário, (.*)\)$', 'Matheus Spinelli (\1)')
    when v ~ '^Claude — (.*)$'                                 then regexp_replace(v, '^Claude — (.*)$', 'Matheus Spinelli — \1')
    else v end
$f$;

update public.veiculo_item_materiais set criado_por_nome = pg_temp.sem_claude(criado_por_nome) where criado_por_nome ~ '^Claude';
update public.veiculo_regras        set criado_por_nome = pg_temp.sem_claude(criado_por_nome) where criado_por_nome ~ '^Claude';
update public.veiculos              set criado_por_nome = pg_temp.sem_claude(criado_por_nome) where criado_por_nome ~ '^Claude';
update public.item_perguntas        set criado_por_nome = pg_temp.sem_claude(criado_por_nome) where criado_por_nome ~ '^Claude';
update public.cadastro_itens        set criado_por      = pg_temp.sem_claude(criado_por)      where criado_por ~ '^Claude';
update public.estoque_reservas      set criado_por_nome = pg_temp.sem_claude(criado_por_nome) where criado_por_nome ~ '^Claude — kit do chicote';

update public.op_configuracao_respostas set respondido_por = case respondido_por
  when 'MATHEUS SPINELLI (copiado da A1736 e multiplicado pelas 6 motos, por Claude em 29/10/2026)' then 'Matheus Spinelli (copiado da A1736 e multiplicado pelas 6 motos, em 29/10/2026)'
  when 'MATHEUS SPINELLI (corrigido de 12 para 2, quantidade de UMA moto, por Claude em 05/11/2026)' then 'Matheus Spinelli (corrigido de 12 para 2, quantidade de UMA moto, em 05/11/2026)'
  when 'MATHEUS SPINELLI (gravado por Claude a pedido)' then 'Matheus Spinelli'
  when 'MATHEUS SPINELLI (sinalização é Flash Engenharia, a pedido, gravado por Claude em 23/11/2026)' then 'Matheus Spinelli (sinalização é Flash Engenharia, em 23/11/2026)'
  when 'MATHEUS SPINELLI (corrigido por Claude a pedido, 27/10/2026)' then 'Matheus Spinelli (corrigido em 27/10/2026)'
  else respondido_por end
where respondido_por in (
  'MATHEUS SPINELLI (copiado da A1736 e multiplicado pelas 6 motos, por Claude em 29/10/2026)',
  'MATHEUS SPINELLI (corrigido de 12 para 2, quantidade de UMA moto, por Claude em 05/11/2026)',
  'MATHEUS SPINELLI (gravado por Claude a pedido)',
  'MATHEUS SPINELLI (sinalização é Flash Engenharia, a pedido, gravado por Claude em 23/11/2026)',
  'MATHEUS SPINELLI (corrigido por Claude a pedido, 27/10/2026)');

update public.logs_movimentacao_opl set usuario_nome = 'Matheus Spinelli'
where usuario_nome = 'MATHEUS SPINELLI (a pedido, gravado por Claude)';

update public.demandas_setoriais d set logs_demanda = (
  select jsonb_agg(case when e->>'usuario' = 'Claude (a pedido de Matheus Spinelli)'
                        then jsonb_set(e, '{usuario}', '"Matheus Spinelli"') else e end order by n)
  from jsonb_array_elements(d.logs_demanda) with ordinality as t(e, n))
where jsonb_typeof(d.logs_demanda) = 'array'
  and exists (select 1 from jsonb_array_elements(d.logs_demanda) x where x->>'usuario' = 'Claude (a pedido de Matheus Spinelli)');
