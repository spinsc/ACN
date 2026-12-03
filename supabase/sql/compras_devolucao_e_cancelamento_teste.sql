-- TESTE DAS REGRAS DO BANCO — devolver o PC ao solicitante, corrigir e devolver ao Compras, cancelar um item (02/12/2026).
-- Mesmo método dos testes de Serviços de terceiros: roda inteiro no execute_sql; cada pessoa (Compras, um solicitante e um estranho, escolhidos entre os usuários REAIS por perfil) age pelo papel
-- "authenticated" com o crachá dela, como o navegador. O relatório vem NA MENSAGEM DE ERRO "TESTE ..." porque tudo é desfeito no fim: nada fica gravado
-- (o pedido de teste e as cotações são criados aqui dentro; a numeração PC-xxxxx não volta, mas isso só pula um número).
-- Para testar ANTES de aplicar a migração, cole compras_devolucao_e_cancelamento.sql no lugar marcado (vira parte da mesma transação e também é desfeita).
begin;

-- >>> MIGRAÇÃO EM ENSAIO (opcional): cole aqui o conteúdo de compras_devolucao_e_cancelamento.sql <<<

create function pg_temp.como(p_auth uuid, p_sql text, p_sessao text default 'teste-compras') returns text language plpgsql as $f$
declare v text;
begin
  perform set_config('request.jwt.claims', json_strip_nulls(json_build_object('sub', p_auth::text, 'role', 'authenticated', 'session_id', p_sessao))::text, true);
  execute 'set local role authenticated';
  begin
    execute p_sql into v;
  exception when others then
    v := 'ERRO ' || sqlstate || ': ' || sqlerrm;
  end;
  reset role;
  return v;
end $f$;

create function pg_temp.confere(p_nome text, p_cond boolean, p_detalhe text default null) returns void language plpgsql as $f$
begin
  perform set_config('compras_teste.total', (coalesce(nullif(current_setting('compras_teste.total', true), ''), '0')::int + 1)::text, true);
  if coalesce(p_cond, false) then
    perform set_config('compras_teste.rel', coalesce(current_setting('compras_teste.rel', true), '') || 'ok     ' || p_nome || E'\n', true);
  else
    perform set_config('compras_teste.falhas', (coalesce(nullif(current_setting('compras_teste.falhas', true), ''), '0')::int + 1)::text, true);
    perform set_config('compras_teste.rel', coalesce(current_setting('compras_teste.rel', true), '') || 'FALHA  ' || p_nome || coalesce('   >> ' || p_detalhe, '') || E'\n', true);
  end if;
end $f$;

create function pg_temp.recusou(v text, codigo text) returns boolean language sql as $f$
  select v like 'ERRO ' || codigo || '%'
$f$;

do $t$
declare
  comp record; sol record; outro record;
  ped uuid; c1 uuid; c2 uuid; r text; p public.pcp_pedidos_compra%rowtype; n int; v numeric; itens_c1 jsonb; hist int;
begin
  select id, auth_id, lower(email) email into comp from public.auth_usuarios where perfil = 'Compras' and coalesce(ativo, false) and auth_id is not null and email is not null order by email limit 1;
  select id, auth_id, lower(email) email into sol from public.auth_usuarios where perfil not in ('Admin', 'Compras') and perfil not ilike 'gerente%' and coalesce(ativo, false) and auth_id is not null and email is not null order by email limit 1;
  select id, auth_id, lower(email) email into outro from public.auth_usuarios where perfil not in ('Admin', 'Compras') and perfil not ilike 'gerente%' and coalesce(ativo, false) and auth_id is not null and email is not null and lower(email) <> sol.email order by email limit 1;
  perform pg_temp.confere('há um usuário do Compras, um solicitante e um estranho para o teste', comp.id is not null and sol.id is not null and outro.id is not null);

  insert into public.pcp_pedidos_compra (numero_pedido, descricao_material, quantidade, status_compra, itens, criado_por, criado_por_nome)
  values ('ZZTESTE', E'COMPRA DE TESTE\n2× A\n1× B (cor)\n3× C', 6, 'Em Andamento',
          '[{"nome":"A","quantidade":2},{"nome":"B","descricao":"cor","quantidade":1},{"nome":"C","quantidade":3}]', sol.email, 'Solicitante do teste')
  returning id into ped;
  insert into public.pcp_cotacoes_fornecedores (pedido_id, fornecedor_nome, valor, itens)
  values (ped, 'F1', 46, '[{"nome":"A","indice":0,"quantidade":2,"valor_unitario":10},{"nome":"B","indice":1,"quantidade":1,"valor_unitario":5},{"nome":"C","indice":2,"quantidade":3,"valor_unitario":7}]')
  returning id into c1;
  insert into public.pcp_cotacoes_fornecedores (pedido_id, fornecedor_nome, valor, itens)
  values (ped, 'F2', 5, '[{"nome":"B","indice":1,"quantidade":1,"valor_unitario":5}]')
  returning id into c2;
  update public.pcp_pedidos_compra set vencedora_id = c1 where id = ped;

  -- ── devolver ──
  r := pg_temp.como(outro.auth_id, format($q$select public.compras_devolver(%L, 'quantidade errada')::text$q$, ped));
  perform pg_temp.confere('devolver: um estranho não devolve', pg_temp.recusou(r, 'CD005'), r);
  r := pg_temp.como(sol.auth_id, format($q$select public.compras_devolver(%L, 'quantidade errada')::text$q$, ped));
  perform pg_temp.confere('devolver: o próprio solicitante não devolve ao Compras (só o Compras devolve)', pg_temp.recusou(r, 'CD005'), r);
  r := pg_temp.como(comp.auth_id, format($q$select public.compras_devolver(%L, 'ab')::text$q$, ped));
  perform pg_temp.confere('devolver: motivo curto é recusado', pg_temp.recusou(r, 'CD002'), r);
  r := pg_temp.como(comp.auth_id, format($q$select public.compras_devolver(%L, 'Quantidade do item A está errada')::text$q$, ped));
  select * into p from public.pcp_pedidos_compra where id = ped;
  perform pg_temp.confere('devolver: o Compras devolve', r not like 'ERRO%' and p.status_compra = 'Devolvida' and p.status_antes_devolucao = 'Em Andamento' and p.motivo_devolucao like 'Quantidade%' and p.devolvida_em is not null, r);
  perform pg_temp.confere('devolver: a escolha da cotação foi desfeita e as cotações ficaram', p.vencedora_id is null and (select count(*) from public.pcp_cotacoes_fornecedores where pedido_id = ped) = 2);
  select count(*) into hist from public.pcp_pedidos_compra_historico where pedido_id = ped and tipo = 'devolucao';
  perform pg_temp.confere('devolver: ficou no histórico', hist = 1);
  r := pg_temp.como(comp.auth_id, format($q$select public.compras_devolver(%L, 'de novo, outra vez')::text$q$, ped));
  perform pg_temp.confere('devolver: pedido já devolvido não devolve de novo', pg_temp.recusou(r, 'CD004'), r);

  -- ── corrigir e devolver ao Compras ──
  r := pg_temp.como(outro.auth_id, format($q$select public.compras_corrigir_devolucao(%L, 'corrigi a quantidade')::text$q$, ped));
  perform pg_temp.confere('corrigir: um estranho não devolve ao Compras', pg_temp.recusou(r, 'CD005'), r);
  r := pg_temp.como(sol.auth_id, format($q$select public.compras_corrigir_devolucao(%L, 'a')::text$q$, ped));
  perform pg_temp.confere('corrigir: o resumo curto é recusado', pg_temp.recusou(r, 'CD002'), r);
  r := pg_temp.como(sol.auth_id, format($q$select public.compras_corrigir_devolucao(%L, 'Corrigi a quantidade do item A')::text$q$, ped));
  select * into p from public.pcp_pedidos_compra where id = ped;
  perform pg_temp.confere('corrigir: o solicitante corrige e o pedido volta para Em Andamento com a marca', r not like 'ERRO%' and p.status_compra = 'Em Andamento' and p.corrigida_em is not null, r);
  r := pg_temp.como(sol.auth_id, format($q$select public.compras_corrigir_devolucao(%L, 'outra vez corrigido')::text$q$, ped));
  perform pg_temp.confere('corrigir: pedido que já voltou não volta de novo', pg_temp.recusou(r, 'CD004'), r);

  -- pedido que estava Pendente volta para Pendente
  update public.pcp_pedidos_compra set status_compra = 'Pendente', corrigida_em = null where id = ped;
  r := pg_temp.como(comp.auth_id, format($q$select public.compras_devolver(%L, 'faltou o centro de custo')::text$q$, ped));
  r := pg_temp.como(sol.auth_id, format($q$select public.compras_corrigir_devolucao(%L, 'Informei o centro de custo')::text$q$, ped));
  select * into p from public.pcp_pedidos_compra where id = ped;
  perform pg_temp.confere('corrigir: o que estava Pendente volta para Pendente', r not like 'ERRO%' and p.status_compra = 'Pendente', r);
  update public.pcp_pedidos_compra set status_compra = 'Em Andamento', corrigida_em = null, vencedora_id = c1 where id = ped;

  -- ── cancelar um item ──
  r := pg_temp.como(outro.auth_id, format($q$select public.compras_cancelar_item(%L, 1, 'não precisa mais')::text$q$, ped));
  perform pg_temp.confere('item: um estranho não cancela', pg_temp.recusou(r, 'CD005'), r);
  r := pg_temp.como(sol.auth_id, format($q$select public.compras_cancelar_item(%L, 9, 'não precisa mais')::text$q$, ped));
  perform pg_temp.confere('item: posição que não existe é recusada', pg_temp.recusou(r, 'CI002'), r);
  r := pg_temp.como(sol.auth_id, format($q$select public.compras_cancelar_item(%L, 1, 'x')::text$q$, ped));
  perform pg_temp.confere('item: motivo curto é recusado', pg_temp.recusou(r, 'CD002'), r);
  r := pg_temp.como(sol.auth_id, format($q$select public.compras_cancelar_item(%L, 1, 'Não precisa mais do item B')::text$q$, ped));
  select * into p from public.pcp_pedidos_compra where id = ped;
  perform pg_temp.confere('item: o solicitante cancela o item B', r not like 'ERRO%' and jsonb_array_length(p.itens) = 2 and p.itens -> 0 ->> 'nome' = 'A' and p.itens -> 1 ->> 'nome' = 'C', r || ' ' || p.itens::text);
  perform pg_temp.confere('item: a quantidade é a soma dos que ficaram (2 + 3)', p.quantidade = 5, p.quantidade::text);
  perform pg_temp.confere('item: a linha do item sai da descrição', p.descricao_material = E'COMPRA DE TESTE\n2× A\n3× C', p.descricao_material);
  perform pg_temp.confere('item: a escolha da cotação foi desfeita', p.vencedora_id is null);
  perform pg_temp.confere('item: o solicitante ganha a marca de corrigido', p.corrigida_em is not null);
  select itens, valor into itens_c1, v from public.pcp_cotacoes_fornecedores where id = c1;
  perform pg_temp.confere('item: a cotação F1 perdeu a linha B e subiu a C (índice 1)', jsonb_array_length(itens_c1) = 2 and itens_c1 -> 1 ->> 'nome' = 'C' and (itens_c1 -> 1 ->> 'indice')::int = 1, itens_c1::text);
  perform pg_temp.confere('item: o total da cotação F1 caiu o valor da linha (46 - 5)', v = 41, v::text);
  perform pg_temp.confere('item: a cotação F2 só cobria o item B e saiu, guardada no histórico',
    not exists (select 1 from public.pcp_cotacoes_fornecedores where id = c2)
    and exists (select 1 from public.pcp_pedidos_compra_historico where pedido_id = ped and tipo = 'cancelamento_item' and jsonb_array_length(dados -> 'cotacoes_apagadas') = 1));

  -- de Aprovado: volta para Em Andamento
  update public.pcp_pedidos_compra set status_compra = 'Aprovado', vencedora_id = c1 where id = ped;
  select reprocessos into n from public.pcp_pedidos_compra where id = ped;
  r := pg_temp.como(comp.auth_id, format($q$select public.compras_cancelar_item(%L, 0, 'Item A cancelado pelo Compras')::text$q$, ped));
  select * into p from public.pcp_pedidos_compra where id = ped;
  perform pg_temp.confere('item: de Aprovado o pedido volta a Em Andamento, conta o reprocesso e desfaz a escolha', r not like 'ERRO%' and p.status_compra = 'Em Andamento' and p.vencedora_id is null and coalesce(p.reprocessos, 0) = coalesce(n, 0) + 1, r);
  r := pg_temp.como(sol.auth_id, format($q$select public.compras_cancelar_item(%L, 0, 'tirar o último item')::text$q$, ped));
  perform pg_temp.confere('item: o único item que sobra não se cancela (cancela-se a solicitação inteira)', pg_temp.recusou(r, 'CI003'), r);

  -- depois de comprado, não
  update public.pcp_pedidos_compra set status_compra = 'Comprado' where id = ped;
  r := pg_temp.como(comp.auth_id, format($q$select public.compras_cancelar_item(%L, 0, 'tarde demais para cancelar')::text$q$, ped));
  perform pg_temp.confere('item: depois de comprado não se cancela', pg_temp.recusou(r, 'CD004'), r);
  update public.pcp_pedidos_compra set status_compra = 'Em Andamento' where id = ped;
  r := pg_temp.como(comp.auth_id, format($q$select public.compras_devolver(%L, 'tarde demais')::text$q$, ped));
  update public.pcp_pedidos_compra set status_compra = 'Recebido' where id = ped;
  r := pg_temp.como(comp.auth_id, format($q$select public.compras_devolver(%L, 'tarde demais')::text$q$, ped));
  perform pg_temp.confere('devolver: depois de recebido não se devolve', pg_temp.recusou(r, 'CD004'), r);

  raise exception E'TESTE compras devolução: % conferências, % falha(s)\n%', current_setting('compras_teste.total', true), coalesce(nullif(current_setting('compras_teste.falhas', true), ''), '0'), current_setting('compras_teste.rel', true);
end $t$;
rollback;
