-- PCP, Onda 3, item 3.3 do PLANO_PCP.md (decisão D10 do Matheus, 16/12/2026): o pedido de desenvolvimento do PCP leva "preciso para", prioridade "OP parada" e o responsável escolhido na
-- Engenharia; a Engenharia anota a previsão de entrega. E o pedido passa a nascer numa função só (tudo ou nada): antes, se os itens falhavam, o navegador apagava o pedido recém-criado.
-- Só acrescenta colunas vazias e uma função; o site antigo continua gravando como antes.
alter table public.engenharia_desenvolvimento
  add column if not exists preciso_para date,
  add column if not exists prioridade text,
  add column if not exists responsavel_pedido_id uuid references public.auth_usuarios(id) on delete set null,
  add column if not exists previsao_entrega date;
alter table public.engenharia_desenvolvimento drop constraint if exists engenharia_desenvolvimento_prioridade_check;
alter table public.engenharia_desenvolvimento add constraint engenharia_desenvolvimento_prioridade_check check (prioridade is null or prioridade = 'OP parada');

create or replace function public.pcp_pedir_desenvolvimento(p_pedido jsonb, p_itens jsonb, p_eventos jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare v_id uuid;
begin
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'PD001: descreva pelo menos um item.';
  end if;
  insert into public.engenharia_desenvolvimento (opl_id, numero_opl, opl_ids, cliente_nome, veiculo_id, veiculo_nome, titulo, descricao, etapas, origem, solicitado_por_setor, criado_por, criado_por_nome,
    preciso_para, prioridade, responsavel_pedido_id)
  values ((p_pedido->>'opl_id')::uuid, p_pedido->>'numero_opl',
    coalesce((select array_agg(x::uuid) from jsonb_array_elements_text(p_pedido->'opl_ids') x), '{}'::uuid[]),
    p_pedido->>'cliente_nome', nullif(p_pedido->>'veiculo_id', '')::uuid, p_pedido->>'veiculo_nome', p_pedido->>'titulo', p_pedido->>'descricao',
    coalesce(p_pedido->'etapas', '[]'::jsonb), 'pcp', 'PCP', p_pedido->>'criado_por', p_pedido->>'criado_por_nome',
    nullif(p_pedido->>'preciso_para', '')::date, nullif(p_pedido->>'prioridade', ''), nullif(p_pedido->>'responsavel_pedido_id', '')::uuid)
  returning id into v_id;

  insert into public.engenharia_desenvolvimento_itens (desenvolvimento_id, tipo, descricao, item_vendido_id, item_vendido_nome, criado_por, criado_por_nome)
  select v_id, i->>'tipo', i->>'descricao', nullif(i->>'item_vendido_id', '')::uuid, i->>'item_vendido_nome', p_pedido->>'criado_por', p_pedido->>'criado_por_nome'
  from jsonb_array_elements(p_itens) i;

  insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  select (e->>'opl_id')::uuid, e->>'numero_opl', 'PCP', e->>'evento', e->>'status_anterior', e->>'status_novo', e->>'usuario_nome', coalesce((e->>'data_hora')::timestamptz, now())
  from jsonb_array_elements(coalesce(p_eventos, '[]'::jsonb)) e;
  return v_id;
end $$;

revoke all on function public.pcp_pedir_desenvolvimento(jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.pcp_pedir_desenvolvimento(jsonb, jsonb, jsonb) to authenticated;
