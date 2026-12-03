-- Pedido do usuário em 02/12/2026 (Compras e Minhas solicitações):
--  (1) o comprador DEVOLVE o PC ao solicitante, com motivo (quantidade errada, informação errada...); o PC sai da fila do Compras (status "Devolvida") e o solicitante o corrige;
--  (2) o solicitante corrige e DEVOLVE ao Compras: o PC volta para "Em Andamento" (ou "Pendente", se nunca tinha saído dela), com a marca "corrigido pelo solicitante",
--      mantendo as cotações e tudo o que já tinha sido feito (a escolha da cotação e as aprovações pendentes é que se desfazem, porque foram feitas sobre os dados antigos);
--  (3) o solicitante CANCELA um item da lista antes de comprar: o item sai da lista e das cotações (renumeradas), tudo ou nada.
-- Cancelar o pedido INTEIRO continua sendo o "Descartar" de sempre (ModalDescartar), que agora só o Compras faz depois de "Aprovado": a regra do solicitante está no front.
--
-- Só colunas novas (sem valor padrão, sem mexer em gatilho, política ou índice) e quatro funções. Compatível com o código antigo: nada do que existe muda.
-- Identidade por `uid_efetivo()` (o "Ver como" do Admin vale); as funções são security definer porque quem pede pode não ter a aba Compras (as cotações são `etapa17_abas`).
-- O dinheiro do pedido mora em `pcp_pedidos_compra_valores`: o gatilho `pedido_compra_desviar_valores` (já existente) realinha o preço de cada item pelo nome quando a lista muda
-- e zera o valor da compra quando a vencedora sai; por isso as funções só regravam `itens`, `vencedora_id` e `vencedoras` pela coluna do pedido, como o front sempre fez.
set local lock_timeout = '3s';

alter table public.pcp_pedidos_compra
  add column if not exists status_antes_devolucao text,
  add column if not exists motivo_devolucao text,
  add column if not exists devolvida_em timestamptz,
  add column if not exists corrigida_em timestamptz;
comment on column public.pcp_pedidos_compra.status_antes_devolucao is 'Etapa em que o pedido estava quando o Compras o devolveu ao solicitante (02/12/2026).';
comment on column public.pcp_pedidos_compra.motivo_devolucao is 'Motivo que o Compras deu ao devolver o pedido ao solicitante.';
comment on column public.pcp_pedidos_compra.devolvida_em is 'Quando o Compras devolveu o pedido ao solicitante.';
comment on column public.pcp_pedidos_compra.corrigida_em is 'Quando o solicitante corrigiu e devolveu ao Compras (marca "corrigido pelo solicitante"); a tela a mostra em Pendente e Em Andamento e o Compras a apaga ao avançar.';

-- quem está agindo (o "Ver como" vale) e se é do Compras, gerente ou Admin
create or replace function public.compras_ator() returns jsonb
language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select (
    select jsonb_build_object(
      'id', u.id, 'nome', u.nome, 'email', lower(btrim(coalesce(u.email, ''))), 'perfil', u.perfil,
      'gestor', coalesce(u.perfil in ('Admin', 'Compras') or u.perfil ilike 'gerente%', false),
      'autor', case when auth.uid() is distinct from public.uid_efetivo()
                    then coalesce((select r.nome from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), 'Admin') || ' (vendo como ' || u.nome || ')'
                    else u.nome end)
      from public.auth_usuarios u
     where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false)
     limit 1
  );
$f$;
revoke all on function public.compras_ator() from public, anon;
grant execute on function public.compras_ator() to authenticated;

-- (1) o Compras devolve o pedido ao solicitante
create or replace function public.compras_devolver(p_pedido_id uuid, p_motivo text) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.compras_ator();
  ped public.pcp_pedidos_compra%rowtype;
  motivo text := btrim(coalesce(p_motivo, ''));
  de text;
  desfaz boolean;
begin
  if a is null then raise exception 'Sem acesso.' using errcode = 'CD001'; end if;
  if not (a ->> 'gestor')::boolean then raise exception 'Só Compras, gerentes ou administradores devolvem uma solicitação.' using errcode = 'CD005'; end if;
  if length(motivo) < 5 then raise exception 'Diga o motivo da devolução (5 letras ou mais).' using errcode = 'CD002'; end if;
  select * into ped from public.pcp_pedidos_compra where id = p_pedido_id for update;
  if not found then raise exception 'Pedido não encontrado.' using errcode = 'CD003'; end if;
  de := ped.status_compra;
  if de not in ('Pendente', 'Em Andamento', 'Aguardando Aprovação', 'Aprovado') then
    raise exception 'Só dá para devolver antes da compra: o pedido está em "%".', de using errcode = 'CD004';
  end if;
  -- a escolha da cotação e as aprovações foram feitas sobre os dados que o solicitante vai corrigir: ficam sem efeito (as cotações em si continuam)
  desfaz := de in ('Aguardando Aprovação', 'Aprovado') or ped.vencedora_id is not null;
  update public.pcp_aprovacoes set status = 'cancelado', resposta = 'Devolvida ao solicitante: ' || motivo
   where pedido_id = ped.id and status = 'pendente';
  update public.pcp_pedidos_compra set
      status_compra = 'Devolvida', status_antes_devolucao = de, motivo_devolucao = motivo, devolvida_em = now(), corrigida_em = null,
      vencedora_id = case when desfaz then null else vencedora_id end,
      vencedoras = case when desfaz then null else vencedoras end,
      justificativa_vencedora = case when desfaz then null else justificativa_vencedora end
   where id = ped.id;
  insert into public.pcp_pedidos_compra_historico (pedido_id, tipo, status_de, status_para, motivo, dados, usuario_email, usuario_nome)
  values (ped.id, 'devolucao', de, 'Devolvida', motivo, jsonb_build_object('escolha_desfeita', desfaz), a ->> 'email', a ->> 'autor');
  return jsonb_build_object('numero', ped.numero_pedido, 'de', de, 'criado_por', ped.criado_por, 'escolha_desfeita', desfaz);
end $f$;
revoke all on function public.compras_devolver(uuid, text) from public, anon;
grant execute on function public.compras_devolver(uuid, text) to authenticated;

-- (2) o solicitante corrige e devolve ao Compras (o Compras também pode retomar sem a correção)
create or replace function public.compras_corrigir_devolucao(p_pedido_id uuid, p_resumo text) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.compras_ator();
  ped public.pcp_pedidos_compra%rowtype;
  resumo text := btrim(coalesce(p_resumo, ''));
  destino text;
  eh_criador boolean;
begin
  if a is null then raise exception 'Sem acesso.' using errcode = 'CD001'; end if;
  select * into ped from public.pcp_pedidos_compra where id = p_pedido_id for update;
  if not found then raise exception 'Pedido não encontrado.' using errcode = 'CD003'; end if;
  eh_criador := lower(btrim(coalesce(ped.criado_por, ''))) = (a ->> 'email');
  if not eh_criador and not (a ->> 'gestor')::boolean then
    raise exception 'Só quem solicitou, o Compras, gerentes ou administradores devolvem este pedido ao Compras.' using errcode = 'CD005';
  end if;
  if ped.status_compra <> 'Devolvida' then
    raise exception 'O pedido não está devolvido (está em "%"). Atualize a tela.', ped.status_compra using errcode = 'CD004';
  end if;
  if length(resumo) < 5 then raise exception 'Diga o que foi corrigido (5 letras ou mais).' using errcode = 'CD002'; end if;
  -- volta para Em Andamento mantendo as cotações; só o pedido que nunca tinha saído de Pendente volta a Pendente (não havia nada feito)
  destino := case when ped.status_antes_devolucao = 'Pendente' then 'Pendente' else 'Em Andamento' end;
  update public.pcp_pedidos_compra set status_compra = destino, corrigida_em = case when eh_criador then now() else null end where id = ped.id;
  insert into public.pcp_pedidos_compra_historico (pedido_id, tipo, status_de, status_para, motivo, dados, usuario_email, usuario_nome)
  values (ped.id, 'correcao', 'Devolvida', destino, resumo, jsonb_build_object('pelo_solicitante', eh_criador), a ->> 'email', a ->> 'autor');
  return jsonb_build_object('numero', ped.numero_pedido, 'destino', destino, 'criado_por', ped.criado_por, 'pelo_solicitante', eh_criador);
end $f$;
revoke all on function public.compras_corrigir_devolucao(uuid, text) from public, anon;
grant execute on function public.compras_corrigir_devolucao(uuid, text) to authenticated;

-- (3) cancelar UM item da lista do pedido (antes de comprar). A posição dos itens muda, e as cotações apontam para a posição: renumeradas junto, tudo ou nada.
create or replace function public.compras_cancelar_item(p_pedido_id uuid, p_indice integer, p_motivo text) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.compras_ator();
  ped public.pcp_pedidos_compra%rowtype;
  motivo text := btrim(coalesce(p_motivo, ''));
  eh_criador boolean;
  de text; para text;
  total int;
  item jsonb; novos jsonb; qtd numeric;
  linha text; todas text[]; nova_desc text;
  desfaz boolean;
  cot public.pcp_cotacoes_fornecedores%rowtype;
  novas jsonb; tirou numeric;
  apagadas jsonb := '[]'::jsonb; sem_itens int := 0; ajustadas int := 0;
begin
  if a is null then raise exception 'Sem acesso.' using errcode = 'CD001'; end if;
  if length(motivo) < 5 then raise exception 'Diga o motivo do cancelamento (5 letras ou mais).' using errcode = 'CD002'; end if;
  select * into ped from public.pcp_pedidos_compra where id = p_pedido_id for update;
  if not found then raise exception 'Pedido não encontrado.' using errcode = 'CD003'; end if;
  eh_criador := lower(btrim(coalesce(ped.criado_por, ''))) = (a ->> 'email');
  if not eh_criador and not (a ->> 'gestor')::boolean then
    raise exception 'Só quem solicitou, o Compras, gerentes ou administradores cancelam um item.' using errcode = 'CD005';
  end if;
  de := ped.status_compra;
  if de not in ('Pendente', 'Em Andamento', 'Aguardando Aprovação', 'Aprovado', 'Devolvida') then
    raise exception 'Só dá para cancelar um item antes da compra: o pedido está em "%". Depois de comprado, a correção é feita pelo Compras.', de using errcode = 'CD004';
  end if;
  if ped.itens is null or jsonb_typeof(ped.itens) <> 'array' then raise exception 'O pedido não tem lista de itens.' using errcode = 'CI001'; end if;
  total := jsonb_array_length(ped.itens);
  if p_indice is null or p_indice < 0 or p_indice >= total then raise exception 'Item inexistente no pedido. Atualize a tela.' using errcode = 'CI002'; end if;
  if total < 2 then raise exception 'Este é o único item do pedido: cancele a solicitação inteira.' using errcode = 'CI003'; end if;
  item := ped.itens -> p_indice;
  -- a cotação aponta para a posição: se a lista foi editada depois de cotar, a posição pode já não ser a do item que a pessoa viu
  if exists (select 1 from public.pcp_cotacoes_fornecedores c, jsonb_array_elements(case when jsonb_typeof(c.itens) = 'array' then c.itens else '[]'::jsonb end) x
              where c.pedido_id = ped.id and (x ->> 'indice') ~ '^[0-9]+$' and (x ->> 'indice')::int = p_indice
                and lower(btrim(coalesce(x ->> 'nome', ''))) <> lower(btrim(coalesce(item ->> 'nome', '')))) then
    raise exception 'A lista de itens foi alterada depois das cotações: peça ao Compras para conferir as cotações antes de cancelar este item.' using errcode = 'CI004';
  end if;

  select coalesce(jsonb_agg(e.value order by e.ord), '[]'::jsonb) into novos
    from jsonb_array_elements(ped.itens) with ordinality e(value, ord) where (e.ord - 1)::int <> p_indice;
  select coalesce(sum(case when (e.value ->> 'quantidade') ~ '^[0-9]+([.][0-9]+)?$' then (e.value ->> 'quantidade')::numeric else 0 end), 0) into qtd
    from jsonb_array_elements(novos) e;
  -- a descrição guarda uma linha "N× item" por item (como a criação monta): sai a do item cancelado
  linha := (case when coalesce(item ->> 'quantidade', '') in ('', '0') then '1' else item ->> 'quantidade' end)
        || '× ' || coalesce(item ->> 'nome', '')
        || case when coalesce(item ->> 'descricao', '') <> '' then ' (' || (item ->> 'descricao') || ')' else '' end;
  todas := regexp_split_to_array(coalesce(ped.descricao_material, ''), E'\n');
  nova_desc := coalesce((select string_agg(u.ln, E'\n' order by u.o)
                           from unnest(todas) with ordinality u(ln, o)
                          where u.o <> coalesce((select min(v.o) from unnest(todas) with ordinality v(ln, o) where v.ln = linha), -1)), '');

  desfaz := de in ('Aguardando Aprovação', 'Aprovado') or ped.vencedora_id is not null or ped.vencedoras is not null;
  para := case when de in ('Aguardando Aprovação', 'Aprovado') then 'Em Andamento' else de end;
  if desfaz then
    update public.pcp_aprovacoes set status = 'cancelado', resposta = 'Item cancelado pelo solicitante: ' || motivo
     where pedido_id = ped.id and status = 'pendente';
  end if;

  -- o pedido primeiro (a vencedora sai antes de qualquer cotação ser apagada: há chave estrangeira)
  update public.pcp_pedidos_compra set
      itens = novos, descricao_material = nova_desc, quantidade = greatest(1, qtd),
      status_compra = para,
      reprocessos = case when para <> de then coalesce(reprocessos, 0) + 1 else reprocessos end,
      vencedora_id = case when desfaz then null else vencedora_id end,
      vencedoras = case when desfaz then null else vencedoras end,
      justificativa_vencedora = case when desfaz then null else justificativa_vencedora end,
      corrigida_em = case when eh_criador and de <> 'Pendente' and de <> 'Devolvida' then now() else corrigida_em end
   where id = ped.id;

  -- as cotações: a linha do item sai, as de baixo sobem uma posição, e o total da cotação perde o valor da linha que saiu
  for cot in select * from public.pcp_cotacoes_fornecedores where pedido_id = ped.id for update loop
    if cot.itens is null or jsonb_typeof(cot.itens) <> 'array' or jsonb_array_length(cot.itens) = 0 then
      sem_itens := sem_itens + 1;   -- cotação do pedido inteiro, sem linhas: não dá para saber o que sai; o Compras confere
      continue;
    end if;
    select coalesce(jsonb_agg(case when (x ->> 'indice') ~ '^[0-9]+$' and (x ->> 'indice')::int > p_indice
                                   then jsonb_set(x, '{indice}', to_jsonb((x ->> 'indice')::int - 1)) else x end order by o), '[]'::jsonb)
      into novas
      from jsonb_array_elements(cot.itens) with ordinality t(x, o)
     where not ((x ->> 'indice') ~ '^[0-9]+$' and (x ->> 'indice')::int = p_indice);
    select coalesce(sum((case when (x ->> 'quantidade') ~ '^-?[0-9]+([.][0-9]+)?$' then (x ->> 'quantidade')::numeric else 0 end)
                      * (case when (x ->> 'valor_unitario') ~ '^-?[0-9]+([.][0-9]+)?$' then (x ->> 'valor_unitario')::numeric else 0 end)), 0)
      into tirou
      from jsonb_array_elements(cot.itens) x
     where (x ->> 'indice') ~ '^[0-9]+$' and (x ->> 'indice')::int = p_indice;
    if jsonb_array_length(novas) = jsonb_array_length(cot.itens) then
      -- a cotação não tinha linha deste item: só as posições mudam
      update public.pcp_cotacoes_fornecedores set itens = novas where id = cot.id;
    elsif jsonb_array_length(novas) = 0 then
      -- a cotação só cobria o item cancelado: a linha da cotação sairia vazia e seria lida como "cotação do pedido inteiro"; fica guardada no histórico e sai
      apagadas := apagadas || jsonb_build_array(to_jsonb(cot));
      delete from public.pcp_cotacoes_fornecedores where id = cot.id;
    else
      update public.pcp_cotacoes_fornecedores set itens = novas, atualizado_em = now(), atualizado_por_nome = a ->> 'nome',
             valor = case when valor is not null then greatest(0, valor - tirou) else valor end
       where id = cot.id;
      ajustadas := ajustadas + 1;
    end if;
  end loop;

  insert into public.pcp_pedidos_compra_historico (pedido_id, tipo, status_de, status_para, motivo, dados, usuario_email, usuario_nome)
  values (ped.id, 'cancelamento_item', de, para, motivo,
          jsonb_build_object('indice', p_indice, 'item', item, 'escolha_desfeita', desfaz, 'cotacoes_ajustadas', ajustadas, 'cotacoes_sem_linhas_para_ajustar', sem_itens,
                             'cotacoes_apagadas', apagadas),
          a ->> 'email', a ->> 'autor');
  return jsonb_build_object('numero', ped.numero_pedido, 'de', de, 'para', para, 'criado_por', ped.criado_por, 'item_nome', item ->> 'nome',
                            'restantes', jsonb_array_length(novos), 'escolha_desfeita', desfaz, 'cotacoes_sem_linhas', sem_itens, 'por_quem_solicitou', eh_criador);
end $f$;
revoke all on function public.compras_cancelar_item(uuid, integer, text) from public, anon;
grant execute on function public.compras_cancelar_item(uuid, integer, text) to authenticated;
