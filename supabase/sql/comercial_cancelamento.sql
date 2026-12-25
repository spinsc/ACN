-- Comercial, Onda 3 (PLANO_COMERCIAL 3.2; decisões D2, D23 e D24 do Matheus em 24/12/2026): a desistência (ou a perda) de um card com OP viva vira PEDIDO de cancelamento ao gerente.
--   * O pedido pausa a OP quando ela ainda pode ser pausada (a fábrica para de gastar) e fica no histórico. Com o pedido pendente, a OP não é liberada ao Fiscal nem faturada (gatilho).
--   * O card que volta de Perdido ou Desistência retira o pedido (op_retirar_cancelamento).
--   * Só Admin e gerentes confirmam ou negam. Negar tira o pedido e, se a pausa era a do pedido, retoma a OP (os dias parados somam ao prazo, como em toda retomada).
--   * Cancelar só é barrado por nota emitida ou carga que já saiu (D24); compra, baixa de material e o resto só são avisados.
-- Quem é a pessoa segue o "Ver como" (uid_efetivo); o nome gravado é o de quem está logado, com "(vendo como X)".
-- Reverter: comercial_cancelamento_reverter.sql. Teste (tudo desfeito): comercial_cancelamento_teste.sql.

set local lock_timeout = '3s';

alter table public.oples
  add column if not exists cancel_pedido_em timestamptz,
  add column if not exists cancel_pedido_por_id uuid references public.auth_usuarios(id) on delete set null,
  add column if not exists cancel_pedido_motivo text;
comment on column public.oples.cancel_pedido_em is 'Cancelamento pedido pelo Comercial e ainda não respondido pelo gerente; gravada pelas funções op_*_cancelamento e op_cancelar_venda.';

-- quem pode confirmar ou negar (a mesma regra de excluir uma OP)
create or replace function public.op_eh_gerente() returns boolean
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select exists (select 1 from public.auth_usuarios u where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false) and (u.perfil = 'Admin' or u.perfil ilike 'gerente%'));
$$;

-- o nome que vai para o histórico (o de quem está logado; "(vendo como X)" quando for o caso)
create or replace function public.op_cancelamento_autor() returns text
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(r.nome, 'Comercial') || case when v.nome is distinct from r.nome and v.nome is not null then ' (vendo como ' || v.nome || ')' else '' end
    from (select (select u.nome from public.auth_usuarios u where u.auth_id = auth.uid() limit 1) as nome) r,
         (select (select u.nome from public.auth_usuarios u where u.auth_id = public.uid_efetivo() limit 1) as nome) v;
$$;

-- quem perde um card pede o cancelamento: CRM, Comercial, gerentes, Admin e as Vendas do Telecom (estas só nas OPs dos cards delas)
create or replace function public.op_pode_pedir_cancelamento(p_card uuid) returns boolean
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select public.op_pode_pausar() or public.tem_alguma_aba(array['crm', 'comercial'])
    or (public.tem_aba('telecom') and exists (select 1 from public.crm_oportunidades c where c.id = p_card and c.setor_venda = 'telecom'));
$$;

create or replace function public.op_pedir_cancelamento(p_ids uuid[], p_motivo text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  quem uuid; autor text; o public.oples%rowtype; porque text; pedidos text[] := '{}'; sem_pausa text[] := '{}';
begin
  if length(btrim(coalesce(p_motivo, ''))) < 5 then raise exception 'Informe o motivo (pelo menos 5 letras).' using errcode = 'CA001'; end if;
  if coalesce(array_length(p_ids, 1), 0) not between 1 and 100 then raise exception 'Escolha de 1 a 100 OPs.' using errcode = 'CA002'; end if;
  select a.id into quem from public.auth_usuarios a where a.auth_id = auth.uid() and coalesce(a.ativo, false) limit 1;
  autor := public.op_cancelamento_autor();

  for o in select * from public.oples where id = any(p_ids) and excluida_em is null order by opl for update loop
    if not public.op_pode_pedir_cancelamento(o.crm_oportunidade_id) then raise exception 'Você não pode pedir o cancelamento da OP %: fale com o Comercial.', o.opl using errcode = 'CA000'; end if;
    continue when coalesce(o.status_geral, '') in ('Faturado', 'Faturado e Disponivel para Entrega', 'Cancelado') or o.cancel_pedido_em is not null;
    porque := public.op_motivo_nao_pausa(o);   -- nulo = pode pausar
    if porque is null then
      perform set_config('acn.pausa', '1', true);
      update public.oples set pausa_comercial_em = now(), pausa_comercial_motivo = 'Cancelamento pedido: ' || btrim(p_motivo), pausa_comercial_por = autor where id = o.id;
      perform set_config('acn.pausa', '', true);
    elsif o.pausa_comercial_em is null then
      sem_pausa := sem_pausa || (o.opl || ' (' || porque || ')');
    end if;
    update public.oples set cancel_pedido_em = now(), cancel_pedido_por_id = quem, cancel_pedido_motivo = btrim(p_motivo) where id = o.id;
    insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
    values (o.id, o.opl, 'Comercial', 'CANCELAMENTO PEDIDO, espera o gerente. Motivo: ' || btrim(p_motivo)
            || case when porque is null then ' A OP foi pausada.' when o.pausa_comercial_em is not null then ' A OP já estava pausada.' else ' A OP não foi pausada: ' || porque || '.' end,
            o.status_geral, o.status_geral, autor, now());
    pedidos := pedidos || o.opl;
  end loop;
  return jsonb_build_object('pedidos', to_jsonb(pedidos), 'sem_pausa', to_jsonb(sem_pausa));
end $$;

create or replace function public.op_cancelar_conferir(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare
  o record; bloq text[] := '{}'; desl text[] := '{}'; avis text[] := '{}'; n int; lista text;
begin
  -- lê tabelas restritas por aba (fretes): só quem responde ao pedido
  if not public.op_eh_gerente() then return jsonb_build_object('erro', 'Só Admin e gerentes conferem o cancelamento de uma OP.'); end if;
  select * into o from public.oples where id = p_id and excluida_em is null;
  if not found then return jsonb_build_object('erro', 'OP não encontrada (pode ter sido excluída).'); end if;

  if o.data_emissao_nf is not null or o.status_geral in ('Faturado', 'Faturado e Disponivel para Entrega') then
    bloq := bloq || 'Nota fiscal emitida: a OP já foi faturada.'::text;
  end if;
  select count(*) into n from public.op_remessas where opl_id = p_id and not coalesce(cancelada, false);
  if n > 0 then bloq := bloq || format('%s remessa(s) registrada(s): parte da carga já saiu. Cancele as remessas antes.', n); end if;
  select count(*), string_agg(coalesce(transportadora, 'frete'), ', ') into n, lista from public.pcp_fretes where vinculo_id = p_id and coalesce(direcao, 'outbound') <> 'inbound' and status in ('Em Trânsito', 'Entregue');
  if n > 0 then bloq := bloq || format('%s frete(s) já saiu/saíram (%s).', n, lista); end if;
  select count(*) into n from public.op_retiradas where opl_id = p_id and retirada_em is not null and cancelada_em is null;
  if n > 0 then bloq := bloq || 'A carga já foi retirada pelo cliente.'::text; end if;

  select count(*) into n from public.estoque_reservas where opl_id = p_id and situacao = 'reservada';
  if n > 0 then desl := desl || format('%s reserva(s) de estoque liberada(s)', n); end if;
  select count(*) into n from public.demandas_setoriais where (opl_id = p_id or (opl_id is null and numero_opl = o.opl)) and status in ('Pendente', 'Em Andamento');
  if n > 0 then desl := desl || format('%s demanda(s) de setor em aberto cancelada(s)', n); end if;
  select count(*) into n from public.pcp_fretes where vinculo_id = p_id and coalesce(direcao, 'outbound') <> 'inbound' and status in ('Cotação', 'Aguardando Aprovação', 'Pronto para Sair');
  if n > 0 then desl := desl || format('%s pedido(s) de frete cancelado(s)', n); end if;
  select count(*) into n from public.viagens where p_id = any(op_ids) and status not in ('finalizada', 'nao_aprovada');
  if n > 0 then desl := desl || format('%s viagem(ns) ligada(s): quem aprova viagens é avisado', n); end if;

  select count(*), string_agg(coalesce(numero_oc, numero_pedido), ', ') into n, lista from public.pcp_pedidos_compra
   where ((vinculo_tipo = 'op' and vinculo_id = p_id::text) or opl = o.opl) and status_compra not in ('Descartada', 'Recebido', 'Concluído');
  if n > 0 then avis := avis || format('%s compra(s) em andamento (%s): o Compras é avisado e decide se cancela', n, lista); end if;
  select count(*), string_agg(coalesce(numero_oc, numero_pedido), ', ') into n, lista from public.pcp_pedidos_compra
   where ((vinculo_tipo = 'op' and vinculo_id = p_id::text) or opl = o.opl) and status_compra in ('Recebido', 'Concluído');
  if n > 0 then avis := avis || format('%s compra(s) já recebida(s) (%s): o material fica', n, lista); end if;
  select count(*) into n from public.estoque_movimentos where vinculo_tipo = 'op' and vinculo_id = p_id::text and tipo = 'saida';
  if n > 0 then avis := avis || format('material já baixado do estoque (%s movimento(s)): o Almoxarifado confere a sobra na aba "A conferir"', n); end if;
  select count(*) into n from public.terceiros_servicos where ligacao_tipo = 'op' and ligacao_id = p_id and status in ('solicitado', 'agendado');
  if n > 0 then avis := avis || format('%s serviço(s) de terceiro em aberto: cancele no módulo, se for o caso', n); end if;
  select count(*) into n from public.pcp_pedidos_serralheria where opl = o.opl and data_conclusao is null;
  if n > 0 then avis := avis || format('%s pedido(s) de serralheria em aberto continuam na fila', n); end if;

  return jsonb_build_object('opl', o.opl, 'status', o.status_geral, 'bloqueios', to_jsonb(bloq), 'desligados', to_jsonb(desl), 'avisos', to_jsonb(avis));
end $$;

create or replace function public.op_cancelar_venda(p_id uuid, p_motivo text, p_status_esperado text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  perfil text; autor text; o record; c jsonb;
begin
  if not public.op_eh_gerente() then raise exception 'Só Admin e gerentes confirmam o cancelamento de uma OP.' using errcode = 'CA000'; end if;
  if length(btrim(coalesce(p_motivo, ''))) < 5 then raise exception 'Informe o motivo (pelo menos 5 letras).' using errcode = 'CA001'; end if;
  select a.perfil into perfil from public.auth_usuarios a where a.auth_id = auth.uid() and coalesce(a.ativo, false) limit 1;
  autor := public.op_cancelamento_autor();

  select * into o from public.oples where id = p_id and excluida_em is null for update;
  if not found then raise exception 'OP não encontrada (pode ter sido excluída). Atualize a tela.' using errcode = 'CA003'; end if;
  if o.cancel_pedido_em is null or o.status_geral = 'Cancelado' then raise exception 'Não há pedido de cancelamento nesta OP (alguém já respondeu). Atualize a tela.' using errcode = 'CA005'; end if;
  if o.status_geral is distinct from p_status_esperado then
    raise exception 'A OP mudou de etapa enquanto a janela estava aberta (agora: %). Atualize a tela e confira antes de cancelar.', o.status_geral using errcode = 'CA004';
  end if;
  c := public.op_cancelar_conferir(p_id);
  if jsonb_array_length(c->'bloqueios') > 0 then
    raise exception 'Esta OP não pode ser cancelada: %', (select string_agg(x, ' · ') from jsonb_array_elements_text(c->'bloqueios') x) using errcode = 'CA006';
  end if;

  update public.estoque_reservas set situacao = 'liberada', encerrada_em = now(), encerrada_por = autor, motivo_encerramento = 'OP ' || o.opl || ' cancelada: ' || btrim(p_motivo)
   where opl_id = p_id and situacao = 'reservada';
  update public.demandas_setoriais set status = 'Cancelada', updated_at = now(),
         observacoes_execucao = concat_ws(E'\n', nullif(observacoes_execucao, ''), 'Cancelada em ' || to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') || ': a OP ' || o.opl || ' foi cancelada por ' || autor || ' — ' || btrim(p_motivo))
   where (opl_id = p_id or (opl_id is null and numero_opl = o.opl)) and status in ('Pendente', 'Em Andamento');
  update public.pcp_aprovacoes_fretes set status = 'cancelado' where status = 'pendente'
     and frete_id in (select f.id from public.pcp_fretes f where f.vinculo_id = p_id and coalesce(f.direcao, 'outbound') <> 'inbound' and f.status in ('Cotação', 'Aguardando Aprovação', 'Pronto para Sair'));
  update public.pcp_fretes set status = 'Cancelado', observacoes = concat_ws(' · ', nullif(observacoes, ''), 'Cancelado: OP ' || o.opl || ' cancelada — ' || btrim(p_motivo))
   where vinculo_id = p_id and coalesce(direcao, 'outbound') <> 'inbound' and status in ('Cotação', 'Aguardando Aprovação', 'Pronto para Sair');

  insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  values (p_id, o.opl, coalesce(perfil, 'Gerente'), 'OP CANCELADA (desistência do cliente). Motivo: ' || btrim(p_motivo), o.status_geral, 'Cancelado', autor, now());

  -- por último: os gatilhos da OP (reservas, viagem, avisos) disparam com "Cancelado"
  perform set_config('acn.pausa', '1', true);
  update public.oples set status_geral = 'Cancelado', pausa_comercial_em = null, pausa_comercial_motivo = null, pausa_comercial_por = null where id = p_id;
  perform set_config('acn.pausa', '', true);
  return c;
end $$;

create or replace function public.op_negar_cancelamento(p_id uuid, p_motivo text)
returns void language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  perfil text; autor text; o record;
begin
  if not public.op_eh_gerente() then raise exception 'Só Admin e gerentes respondem a um pedido de cancelamento.' using errcode = 'CA000'; end if;
  if length(btrim(coalesce(p_motivo, ''))) < 5 then raise exception 'Informe o motivo (pelo menos 5 letras).' using errcode = 'CA001'; end if;
  select a.perfil into perfil from public.auth_usuarios a where a.auth_id = auth.uid() and coalesce(a.ativo, false) limit 1;
  autor := public.op_cancelamento_autor();
  select * into o from public.oples where id = p_id and excluida_em is null for update;
  if not found or o.cancel_pedido_em is null then raise exception 'Não há pedido de cancelamento nesta OP (alguém já respondeu). Atualize a tela.' using errcode = 'CA005'; end if;

  update public.oples set cancel_pedido_em = null, cancel_pedido_por_id = null, cancel_pedido_motivo = null where id = p_id;
  insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  values (p_id, o.opl, coalesce(perfil, 'Gerente'), 'Cancelamento NÃO aceito: ' || btrim(p_motivo), o.status_geral, o.status_geral, autor, now());
  if o.pausa_comercial_em is not null and o.pausa_comercial_motivo like 'Cancelamento pedido:%' then
    perform public.op_retomar(array[p_id], 'O cancelamento não foi aceito.');
  end if;
end $$;

-- o card voltou ao funil: o pedido sai; a pausa feita por ele é retomada por quem pode retomar (senão fica pausada e a tela avisa)
create or replace function public.op_retirar_cancelamento(p_ids uuid[], p_motivo text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  autor text; o record; retirados text[] := '{}'; sem_retomar text[] := '{}';
begin
  if coalesce(array_length(p_ids, 1), 0) not between 1 and 100 then raise exception 'Escolha de 1 a 100 OPs.' using errcode = 'CA002'; end if;
  autor := public.op_cancelamento_autor();
  for o in select * from public.oples where id = any(p_ids) and excluida_em is null and cancel_pedido_em is not null and status_geral <> 'Cancelado' order by opl for update loop
    if not public.op_pode_pedir_cancelamento(o.crm_oportunidade_id) then raise exception 'Você não pode retirar o pedido da OP %.', o.opl using errcode = 'CA000'; end if;
    update public.oples set cancel_pedido_em = null, cancel_pedido_por_id = null, cancel_pedido_motivo = null where id = o.id;
    insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
    values (o.id, o.opl, 'Comercial', 'Pedido de cancelamento RETIRADO: ' || btrim(coalesce(p_motivo, '')), o.status_geral, o.status_geral, autor, now());
    if o.pausa_comercial_em is not null and o.pausa_comercial_motivo like 'Cancelamento pedido:%' then
      if public.op_pode_pausar() then perform public.op_retomar(array[o.id], 'O pedido de cancelamento foi retirado.');
      else sem_retomar := sem_retomar || o.opl; end if;
    end if;
    retirados := retirados || o.opl;
  end loop;
  return jsonb_build_object('retirados', to_jsonb(retirados), 'sem_retomar', to_jsonb(sem_retomar));
end $$;

-- com o pedido pendente a OP não vai ao Fiscal nem é faturada (a nota barraria o cancelamento); só roda quando a gravação toca nessas duas colunas
create or replace function public.oples_cancel_pendente_nao_fatura() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if (new.data_emissao_nf is not null and old.data_emissao_nf is null)
     or (new.status_geral is distinct from old.status_geral and new.status_geral in ('Aguarda Emissao NF', 'Faturado', 'Faturado e Disponivel para Entrega')) then
    raise exception 'A OP % tem cancelamento pedido pelo Comercial, esperando o gerente: não libere nem fature.', old.opl using errcode = 'CA007';
  end if;
  return new;
end $$;
drop trigger if exists oples_cancel_pendente_nao_fatura on public.oples;
create trigger oples_cancel_pendente_nao_fatura before update of status_geral, data_emissao_nf on public.oples for each row
  when (old.cancel_pedido_em is not null and new.cancel_pedido_em is not null)
  execute function public.oples_cancel_pendente_nao_fatura();

revoke all on function public.op_eh_gerente(), public.op_cancelamento_autor(), public.op_pode_pedir_cancelamento(uuid), public.op_pedir_cancelamento(uuid[], text), public.op_cancelar_conferir(uuid), public.op_cancelar_venda(uuid, text, text), public.op_negar_cancelamento(uuid, text), public.op_retirar_cancelamento(uuid[], text), public.oples_cancel_pendente_nao_fatura() from public, anon;
revoke all on function public.op_cancelamento_autor(), public.op_pode_pedir_cancelamento(uuid), public.oples_cancel_pendente_nao_fatura() from authenticated;
grant execute on function public.op_eh_gerente(), public.op_pedir_cancelamento(uuid[], text), public.op_cancelar_conferir(uuid), public.op_cancelar_venda(uuid, text, text), public.op_negar_cancelamento(uuid, text), public.op_retirar_cancelamento(uuid[], text) to authenticated;
