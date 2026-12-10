-- ─────────────────────────────────────────────────────────────────────────────
-- FRETE COBRADO DO CLIENTE SOMADO AO VALOR DA OP (pedido do Matheus Spinelli em 09/12/2026)
--
-- "No formulário de abertura da OP, uma resposta obrigatória: a cotação do frete que será feita deve ser somada ao valor total da OP ou não; se sim, somar o valor cotado
--  + 30% do valor do frete como markup sobre o frete."
-- Decisões do Matheus (09 e 10/12/2026):
--   1. o frete cobrado ENTRA no valor total da OP (oples_valores.valor_total) — os relatórios de faturamento contam o frete; a comissão NÃO (correção dele em 10/12/2026: o front tira o frete_cobrado da base, OpValores.valorSemFrete);
--   2. o percentual é editável pelo Admin (configuracoes_sistema, chave frete_markup_pct, 30 de partida) e cada OP guarda o percentual usado (frete_markup_pct);
--   3. a pergunta aparece em toda OP com frete (CIF ou FOB): o Comercial decide; nula = ninguém respondeu (nenhuma OP existente é mexida);
--   4. o frete entra na OP quando a Logística escolhe a cotação (gatilhos abaixo) e acompanha a recotação até a nota ser emitida; depois, congela.
--
-- Como fica o dinheiro (só em oples_valores, que só quem vê valores lê):
--   frete_cotado     = soma do valor_frete de todos os fretes de saída da OP que não foram cancelados (remessas somam);
--   frete_markup_pct = o percentual usado (congelado na primeira vez que o frete é somado);
--   frete_cobrado    = frete_cotado × (1 + percentual) se somar_frete, senão 0;
--   valor_total      = (valor_total − frete_cobrado antigo) + frete_cobrado novo → o "valor da venda" é valor_total − frete_cobrado.
-- O histórico da OP diz o que aconteceu, SEM valores em reais (o histórico é lido por quem não vê valores).
-- ─────────────────────────────────────────────────────────────────────────────
set lock_timeout = '3s';

alter table public.oples add column if not exists somar_frete boolean;
comment on column public.oples.somar_frete is
  'O Comercial respondeu se o frete cotado pela Logística soma ao valor cobrado do cliente (cotação + percentual do Admin). Nulo = ninguém respondeu. Não é dinheiro.';

alter table public.oples_valores add column if not exists frete_cotado numeric;
alter table public.oples_valores add column if not exists frete_markup_pct numeric;
alter table public.oples_valores add column if not exists frete_cobrado numeric;
alter table public.oples_valores add column if not exists frete_calculado_em timestamptz;
comment on column public.oples_valores.frete_cobrado is
  'Parte do valor_total que é frete cobrado do cliente (cotação × (1 + frete_markup_pct/100)). O valor da venda é valor_total − frete_cobrado.';

insert into public.configuracoes_sistema (chave, valor, descricao, atualizado_por, atualizado_em)
values ('frete_markup_pct', '30', 'Percentual somado sobre o frete cotado quando a OP soma o frete ao valor cobrado do cliente', 'Matheus Spinelli', now())
on conflict (chave) do nothing;

-- O percentual guardado na configuração; texto ilegível vale 30 (nunca derruba a gravação do frete).
create or replace function public.frete_markup_pct_atual() returns numeric
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select case when btrim(valor) ~ '^\d{1,3}([.,]\d{1,2})?$' then replace(btrim(valor), ',', '.')::numeric end
                     from public.configuracoes_sistema where chave = 'frete_markup_pct'), 30);
$$;
revoke all on function public.frete_markup_pct_atual() from public, anon;
grant execute on function public.frete_markup_pct_atual() to authenticated;

-- A nota já saiu (ou a OP fechou): o valor da OP não muda mais por causa do frete.
create or replace function public.op_valor_congelado(p_op public.oples) returns boolean
language sql immutable set search_path = public, pg_temp as $$
  select nullif(btrim(coalesce(p_op.numero_nf, '')), '') is not null
      or nullif(btrim(coalesce(p_op.numero_nf_servico, '')), '') is not null
      or p_op.data_emissao_nf is not null
      or coalesce(p_op.status_geral, '') in ('Faturado', 'Faturado e Disponivel para Entrega', 'Cancelado')
      or p_op.excluida_em is not null;
$$;
revoke all on function public.op_valor_congelado(public.oples) from public, anon, authenticated;

-- Recalcula o frete cobrado de UMA OP. Devolve o que fez: 'sem_op', 'congelada', 'igual' ou 'recalculado'.
create or replace function public.op_frete_recalcular(p_op uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  o public.oples; v public.oples_valores; soma numeric; n int; pct numeric; novo numeric; antigo numeric; cotado numeric; frase text; autor text;
begin
  if p_op is null then return 'sem_op'; end if;
  select * into o from public.oples where id = p_op;
  if not found then return 'sem_op'; end if;
  if public.op_valor_congelado(o) then return 'congelada'; end if;

  select coalesce(sum(fv.valor_frete), 0), count(fv.valor_frete) into soma, n
    from public.pcp_fretes f join public.pcp_fretes_valores fv on fv.frete_id = f.id
   where f.vinculo_id = p_op and f.vinculo_tipo in ('op_os', 'opl')
     and coalesce(f.direcao, 'outbound') = 'outbound' and coalesce(f.status, '') <> 'Cancelado';
  cotado := case when n > 0 then soma end;

  select * into v from public.oples_valores where op_id = p_op for update;
  pct := coalesce(v.frete_markup_pct, public.frete_markup_pct_atual());
  novo := case when coalesce(o.somar_frete, false) and n > 0 then round(soma * (1 + pct / 100), 2) else 0 end;
  antigo := coalesce(v.frete_cobrado, 0);
  if novo = antigo and cotado is not distinct from v.frete_cotado then return 'igual'; end if;

  if v.op_id is null then
    insert into public.oples_valores (op_id, valor_total, frete_cotado, frete_markup_pct, frete_cobrado, frete_calculado_em, atualizado_em)
    values (p_op, nullif(novo, 0), cotado, case when novo > 0 then pct end, novo, now(), now());
  else
    update public.oples_valores set
      valor_total = case when valor_total is null and novo = 0 then null else coalesce(valor_total, 0) - antigo + novo end,
      frete_cotado = cotado,
      frete_markup_pct = case when novo > 0 then pct else frete_markup_pct end,
      frete_cobrado = novo,
      frete_calculado_em = now(),
      atualizado_em = now()
    where op_id = p_op;
  end if;

  if novo <> antigo then
    frase := case
      when novo = 0 and not coalesce(o.somar_frete, false) then 'Frete deixou de ser somado ao valor da OP (o Comercial marcou "não somar").'
      when novo = 0 then 'Frete cobrado do cliente saiu do valor da OP (nenhum frete de saída cotado).'
      when antigo = 0 then 'Frete cobrado do cliente somado ao valor da OP: cotação da Logística + ' || trim(to_char(pct, 'FM990D##')) || '%.'
      else 'Frete cobrado do cliente recalculado pela nova cotação da Logística (cotação + ' || trim(to_char(pct, 'FM990D##')) || '%).'
    end;
    autor := coalesce(public.nome_do_usuario_atual(), 'Sistema');
    insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
    values (o.id, o.opl, 'Logística', left(frase, 200), o.status_geral, o.status_geral, autor, now());
  end if;
  return 'recalculado';
end $$;
revoke all on function public.op_frete_recalcular(uuid) from public, anon, authenticated;

-- Gatilho do frete: ao criar, cancelar, religar ou mudar o valor (a Logística escolhe a cotação), recalcula a OP de antes e a de agora.
create or replace function public.frete_recalcular_op() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  -- o frete saiu de uma OP (apagado ou religado a outra): a de antes perde o frete
  if tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.vinculo_id is distinct from new.vinculo_id) then
    if old.vinculo_tipo in ('op_os', 'opl') and old.vinculo_id is not null then perform public.op_frete_recalcular(old.vinculo_id); end if;
  end if;
  if tg_op <> 'DELETE' and new.vinculo_tipo in ('op_os', 'opl') and new.vinculo_id is not null then
    perform public.op_frete_recalcular(new.vinculo_id);
  end if;
  return null;
end $$;
revoke all on function public.frete_recalcular_op() from public, anon, authenticated;

drop trigger if exists frete_recalcular_op on public.pcp_fretes;
create trigger frete_recalcular_op after insert or update of status, vinculo_id, vinculo_tipo, direcao, valor_frete or delete on public.pcp_fretes
  for each row execute function public.frete_recalcular_op();

-- Gatilho do valor do frete (a tabela de valores é onde o dinheiro mora desde a V4d).
create or replace function public.frete_valor_recalcular_op() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare f record;
begin
  select vinculo_tipo, vinculo_id into f from public.pcp_fretes where id = new.frete_id;
  if found and f.vinculo_tipo in ('op_os', 'opl') and f.vinculo_id is not null then perform public.op_frete_recalcular(f.vinculo_id); end if;
  return null;
end $$;
revoke all on function public.frete_valor_recalcular_op() from public, anon, authenticated;

drop trigger if exists frete_valor_recalcular_op on public.pcp_fretes_valores;
create trigger frete_valor_recalcular_op after insert or update of valor_frete on public.pcp_fretes_valores
  for each row execute function public.frete_valor_recalcular_op();

-- Gatilho da resposta do Comercial: mudou "somar o frete", recalcula (só quando muda de fato: a oples é a tabela mais lida e gravada).
create or replace function public.oples_somar_frete_recalcular() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.op_frete_recalcular(new.id);
  return null;
end $$;
revoke all on function public.oples_somar_frete_recalcular() from public, anon, authenticated;

drop trigger if exists oples_somar_frete_recalcular on public.oples;
create trigger oples_somar_frete_recalcular after update of somar_frete on public.oples
  for each row when (old.somar_frete is distinct from new.somar_frete) execute function public.oples_somar_frete_recalcular();

-- ─────────────────────────────────────────────────────────────────────────────
-- CORREÇÃO NO RESUMO DO "LIBERAR FISCAL" (pedido do Matheus em 09/12/2026): quem vê valores corrige o valor da venda e o frete cobrado, e pode trocar a resposta "somar o frete".
-- Tudo ou nada; confere o carimbo (atualizado_em de oples_valores que a tela leu: nulo = a tela leu "sem linha"); só antes da nota. Erros LF000 a LF006.
-- O histórico da OP não leva valores.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.op_valores_faturamento_gravar(p_op uuid, p_venda numeric, p_frete_cobrado numeric, p_somar_frete boolean, p_carimbo timestamptz)
returns timestamptz
language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.oples; v public.oples_valores; autor text; visto text; agora timestamptz := now();
begin
  if not (select public.esta_logado()) or not (select public.pode_ver_valores()) then
    raise exception 'Só quem tem a permissão "Ver valores" corrige os valores da OP.' using errcode = 'LF000';
  end if;
  if not (select public.tem_alguma_aba(array['crm', 'comercial', 'licitacoes', 'telecom', 'fiscal'])) then
    raise exception 'Só o Comercial, as Licitações, o Telecom e o Fiscal corrigem os valores da OP para faturar.' using errcode = 'LF001';
  end if;
  if p_venda is null or p_venda < 0 then raise exception 'O valor da venda tem de ser um número igual ou maior que zero.' using errcode = 'LF002'; end if;
  if p_frete_cobrado is null or p_frete_cobrado < 0 then raise exception 'O frete cobrado tem de ser um número igual ou maior que zero.' using errcode = 'LF003'; end if;
  if not coalesce(p_somar_frete, false) and p_frete_cobrado > 0 then
    raise exception 'O frete cobrado só entra no valor da OP quando a resposta é "somar o frete".' using errcode = 'LF003';
  end if;

  select * into o from public.oples where id = p_op for update;
  if not found then raise exception 'A OP não foi encontrada.' using errcode = 'LF004'; end if;
  if public.op_valor_congelado(o) then raise exception 'A nota desta OP já foi emitida (ou a OP fechou): os valores não mudam mais por aqui.' using errcode = 'LF005'; end if;

  select * into v from public.oples_valores where op_id = p_op for update;
  if v.atualizado_em is distinct from p_carimbo then
    raise exception 'Outra pessoa (ou a cotação do frete) mudou os valores desta OP depois que a tela os leu. Leia de novo.' using errcode = 'LF006';
  end if;

  select u.nome into autor from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  select u.nome into visto from public.auth_usuarios u where u.auth_id = public.uid_efetivo() limit 1;
  if visto is distinct from autor then autor := coalesce(autor, '') || ' (vendo como ' || coalesce(visto, '') || ')'; end if;

  -- a resposta primeiro (o gatilho recalcula o frete pela cotação); a correção de quem conferiu vem por cima
  if o.somar_frete is distinct from p_somar_frete then
    update public.oples set somar_frete = p_somar_frete where id = p_op;
    select * into v from public.oples_valores where op_id = p_op;
  end if;

  if v.op_id is null then
    insert into public.oples_valores (op_id, valor_total, frete_cobrado, frete_markup_pct, atualizado_em)
    values (p_op, p_venda + p_frete_cobrado, p_frete_cobrado, case when p_frete_cobrado > 0 then public.frete_markup_pct_atual() end, agora);
  else
    update public.oples_valores set valor_total = p_venda + p_frete_cobrado, frete_cobrado = p_frete_cobrado, atualizado_em = agora where op_id = p_op;
  end if;

  insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  values (o.id, o.opl, 'Comercial', 'Valores conferidos e corrigidos no resumo do Liberar Fiscal (venda e frete cobrado).', o.status_geral, o.status_geral, autor, agora);
  return agora;
end $$;
revoke all on function public.op_valores_faturamento_gravar(uuid, numeric, numeric, boolean, timestamptz) from public, anon;
grant execute on function public.op_valores_faturamento_gravar(uuid, numeric, numeric, boolean, timestamptz) to authenticated;
