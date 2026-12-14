-- Contas a pagar: "Registrar como já pago" (14/12/2026, pedido do Matheus: o sistema tinha 58 títulos vencidos sem nenhum registro de pagamento; o que foi pago fora dele
-- precisaria ser programado, aprovado e baixado um por um). Decisões dele (janela, 14/12/2026):
--   1. Um botão que marca vários e registra de uma vez, direto em "Pago", sem programar nem aprovar separados.
--   2. Quem usa é quem aprova hoje: o Admin e, até o limite da alçada por título, o perfil da alçada (Gerente administrativo).
--   3. O comprovante é opcional (um arquivo vale para o lote).
--   4. Vale até 31/12/2026; em janeiro o atalho deixa de valer.
-- Suposições minhas (a confirmar): a conta bancária continua obrigatória (da empresa do título); o motivo é obrigatório; fica de fora o que está programado (dá-se a baixa
-- normal ou tira-se da programação), o que venceu antes do início, a conta de valor a confirmar e o título travado pela conferência nota × pedido; tudo ou nada, até 200.
-- O título fica marcado em `pago_fora_motivo` e o estorno (o de sempre) o devolve a "A pagar". Reverter: _reverter.sql. Teste: _teste.sql.

-- ═══ A data até quando o atalho vale (um lugar só) ═════════════════════════════════════════
create or replace function public.financeiro_pagos_fora_ate()
returns date
language sql
stable
set search_path to 'public', 'pg_temp'
as $$ select date '2026-12-31' $$;
revoke all on function public.financeiro_pagos_fora_ate() from public, anon, authenticated;

-- ═══ A marca do pago fora do sistema ═══════════════════════════════════════════════════════
alter table public.financeiro_titulos add column if not exists pago_fora_motivo text;
comment on column public.financeiro_titulos.pago_fora_motivo is 'Contas a pagar (14/12/2026): preenchido quando o título foi registrado como já pago fora do sistema (o motivo). Vazio = baixa normal.';

-- o comprovante passa a ser dispensado só nesse caso
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_pago_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_pago_check
  check ((situacao = 'pago') = (pago_em is not null and pago_conta_id is not null and valor_pago is not null and (comprovante is not null or pago_fora_motivo is not null)));

-- quem sai de "pago" (estorno) perde a marca: a próxima baixa começa do zero
create or replace function public.financeiro_titulos_pago_fora_limpa()
returns trigger
language plpgsql
set search_path to 'public', 'pg_temp'
as $$
begin
  if new.situacao is distinct from 'pago' then new.pago_fora_motivo := null; end if;
  return new;
end;
$$;
revoke all on function public.financeiro_titulos_pago_fora_limpa() from public, anon, authenticated;
drop trigger if exists financeiro_titulos_pago_fora_limpa on public.financeiro_titulos;
create trigger financeiro_titulos_pago_fora_limpa before update on public.financeiro_titulos
  for each row execute function public.financeiro_titulos_pago_fora_limpa();

-- ═══ O poder de quem lê passa a dizer até quando o atalho vale ═════════════════════════════
create or replace function public.financeiro_meu_poder()
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with a as (select valor_limite, perfis from public.financeiro_alcadas_pagamento order by definida_em desc, id desc limit 1)
  select jsonb_build_object(
    'admin', coalesce((select public.eh_admin()), false),
    'gerente', coalesce((select public.perfil_atual()) = any (a.perfis) and (select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()), false),
    'limite', a.valor_limite,
    'perfis', to_jsonb(a.perfis),
    'eu_id', (select u.id from public.auth_usuarios u where u.auth_id = auth.uid()),
    'pagos_fora_ate', public.financeiro_pagos_fora_ate())
  from (select 1) x left join a on true;
$$;
revoke all on function public.financeiro_meu_poder() from public, anon;
grant execute on function public.financeiro_meu_poder() to authenticated;

-- ═══ Registrar como já pago (tudo ou nada) ════════════════════════════════════════════════
-- p = { motivo, comprovante, comprovante_nome, itens: [{ id, atualizado_em, conta_id, pago_em, juros, desconto, valor_pago }] }, até 200. "juros" é juros e multa juntos.
-- Erros CP160 a CP174 em português (CP001 a CP004, CP053 e CP054 como na baixa normal).
create or replace function public.financeiro_titulos_registrar_pagos(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_itens jsonb := p -> 'itens'; v_it jsonb; v_id uuid; v_carimbo timestamptz; t public.financeiro_titulos%rowtype;
  v_conta public.contas_bancarias%rowtype; v_conta_id uuid;
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_comp text := nullif(btrim(coalesce(p ->> 'comprovante', '')), '');
  v_comp_nome text := nullif(btrim(coalesce(p ->> 'comprovante_nome', '')), '');
  v_ator uuid; v_nome text; v_agora timestamptz := clock_timestamp(); v_poder jsonb := public.financeiro_meu_poder();
  v_admin boolean; v_limite numeric; v_tr jsonb; v_ids uuid[] := '{}';
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_ate date := public.financeiro_pagos_fora_ate();
  v_d date; v_juros numeric; v_desc numeric; v_pago numeric; v_esperado numeric;
  v_n int := 0; v_total numeric := 0; v_compras text[] := '{}';
  fmt constant text := 'DD/MM/YYYY';
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CP001';
  end if;
  v_admin := coalesce((v_poder ->> 'admin')::boolean, false);
  v_limite := (v_poder ->> 'limite')::numeric;
  if not v_admin and not coalesce((v_poder ->> 'gerente')::boolean, false) then
    raise exception 'Registrar como já pago é de quem aprova: o Admin e, até %, quem tem o perfil da alçada.', public.financeiro_reais(v_limite) using errcode = 'CP160';
  end if;
  if v_hoje > v_ate then
    raise exception 'O registro do que foi pago fora do sistema valia até %. Agora o caminho é programar, aprovar e dar baixa.', to_char(v_ate, fmt) using errcode = 'CP161';
  end if;
  if jsonb_typeof(v_itens) is distinct from 'array' or jsonb_array_length(v_itens) = 0 or jsonb_array_length(v_itens) > 200 then
    raise exception 'Marque de 1 a 200 títulos para registrar.' using errcode = 'CP162';
  end if;
  if length(v_motivo) < 5 then
    raise exception 'Diga o motivo de registrar como já pago (5 letras ou mais).' using errcode = 'CP163';
  end if;
  if v_comp is not null and v_comp not like 'privado:contas-a-pagar/pagos-fora/%' then
    raise exception 'O comprovante anexado não é válido. Anexe de novo.' using errcode = 'CP164';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');
  v_tr := public.financeiro_titulos_travas(array(
    select distinct ft.chave from public.financeiro_titulos ft
     where ft.id in (select (x ->> 'id')::uuid from jsonb_array_elements(v_itens) x where (x ->> 'id') ~ '^[0-9a-f-]{36}$')));

  for v_it in select * from jsonb_array_elements(v_itens) loop
    begin
      v_id := nullif(v_it ->> 'id', '')::uuid;
      v_carimbo := nullif(v_it ->> 'atualizado_em', '')::timestamptz;
    exception when others then v_id := null;
    end;
    if v_id is null then raise exception 'Um dos títulos marcados não foi reconhecido. Atualize a tela.' using errcode = 'CP002'; end if;
    if v_id = any (v_ids) then raise exception 'O mesmo título veio duas vezes. Atualize a tela.' using errcode = 'CP165'; end if;
    v_ids := v_ids || v_id;
    select * into t from public.financeiro_titulos where id = v_id for update;
    if not found then raise exception 'Não encontrei um dos títulos marcados. Atualize a tela.' using errcode = 'CP003'; end if;
    if v_carimbo is null or t.atualizado_em <> v_carimbo then
      raise exception 'O título % mudou depois que você leu a lista. Leia de novo e confira. Nenhum foi registrado.', t.numero using errcode = 'CP004';
    end if;
    if t.situacao <> 'aberto' then raise exception 'O título % não está aberto. Nenhum foi registrado.', t.numero using errcode = 'CP166'; end if;
    if t.programado_para is not null then
      raise exception 'O título % está programado: dê a baixa normal ou tire da programação antes. Nenhum foi registrado.', t.numero using errcode = 'CP167';
    end if;
    if t.antes_do_inicio then
      raise exception 'O título % vence antes de 01/12/2026 (quem pagava era o Focco): não se registra por aqui. Nenhum foi registrado.', t.numero using errcode = 'CP168';
    end if;
    if t.valor_a_confirmar then
      raise exception 'Confirme o valor do título % antes (a conta nasceu com o valor do último mês). Nenhum foi registrado.', t.numero using errcode = 'CP169';
    end if;
    if v_tr ? t.chave and t.trava_liberada_assinatura is distinct from (v_tr -> t.chave ->> 'assinatura') then
      raise exception 'O título % está travado pela diferença da nota com o pedido: libere antes. Nenhum foi registrado.', t.numero using errcode = 'CP170';
    end if;
    if not v_admin and t.valor > v_limite then
      raise exception 'O título % (%) passa da sua alçada (até %): só o Admin registra. Nenhum foi registrado.', t.numero, public.financeiro_reais(t.valor), public.financeiro_reais(v_limite) using errcode = 'CP171';
    end if;
    begin v_conta_id := nullif(v_it ->> 'conta_id', '')::uuid; exception when others then v_conta_id := null; end;
    select * into v_conta from public.contas_bancarias c where c.id = v_conta_id;
    if not found or not v_conta.ativo then
      raise exception 'Escolha uma conta bancária ativa (cadastro em Conciliação bancária › Contas bancárias).' using errcode = 'CP054';
    end if;
    if v_conta.empresa is distinct from t.empresa then
      raise exception 'A conta % é da %; o título % é da %. Escolha uma conta da %.', v_conta.apelido, v_conta.empresa, t.numero, t.empresa, t.empresa using errcode = 'CP053';
    end if;
    begin v_d := nullif(v_it ->> 'pago_em', '')::date; exception when others then v_d := null; end;
    if v_d is null or v_d < date '2020-01-01' or v_d > v_hoje or v_d > v_ate then
      raise exception 'Título %: informe o dia em que o pagamento foi feito (até hoje). Nenhum foi registrado.', t.numero using errcode = 'CP172';
    end if;
    begin
      v_juros := coalesce(nullif(v_it ->> 'juros', '')::numeric, 0);
      v_desc := coalesce(nullif(v_it ->> 'desconto', '')::numeric, 0);
      v_pago := nullif(v_it ->> 'valor_pago', '')::numeric;
    exception when others then v_pago := null; v_juros := 0; v_desc := 0;
    end;
    if v_juros < 0 or v_desc < 0 or v_juros <> round(v_juros, 2) or v_desc <> round(v_desc, 2) then
      raise exception 'Título %: juros e desconto são zero ou mais, com até dois centavos. Nenhum foi registrado.', t.numero using errcode = 'CP173';
    end if;
    v_esperado := t.valor + v_juros - v_desc;
    if v_pago is null or v_esperado <= 0 or v_pago <> v_esperado then
      raise exception 'Título %: o valor pago (%) tem de ser o valor do título mais juros, menos o desconto (%). Nenhum foi registrado.', t.numero,
        public.financeiro_reais(v_pago), public.financeiro_reais(v_esperado) using errcode = 'CP174';
    end if;

    update public.financeiro_titulos
       set situacao = 'pago', pago_em = v_d, pago_conta_id = v_conta.id, valor_pago = v_pago, juros = nullif(v_juros, 0), multa = null, desconto = nullif(v_desc, 0),
           comprovante = v_comp, comprovante_nome = case when v_comp is not null then coalesce(v_comp_nome, 'comprovante') end,
           pago_fora_motivo = v_motivo, baixa_em = v_agora, baixa_por_id = v_ator, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'pago',
             'texto', 'Registrado como já pago fora do sistema (sem programação nem aprovação): pago em ' || to_char(v_d, fmt) || ' na conta ' || v_conta.apelido || ': '
               || public.financeiro_reais(v_pago)
               || case when v_juros > 0 or v_desc > 0 then ' (título ' || public.financeiro_reais(t.valor)
                    || case when v_juros > 0 then ', juros e multa ' || public.financeiro_reais(v_juros) else '' end
                    || case when v_desc > 0 then ', desconto ' || public.financeiro_reais(v_desc) else '' end || ')' else '' end
               || '. Motivo: ' || v_motivo,
             'comprovante', v_comp, 'comprovante_nome', case when v_comp is not null then coalesce(v_comp_nome, 'comprovante') end))
     where id = t.id;
    v_compras := v_compras || public.financeiro_titulos_marcar_compras(t.chave);
    v_n := v_n + 1;
    v_total := v_total + v_pago;
  end loop;

  return jsonb_build_object('ok', true, 'registrados', v_n, 'total', v_total, 'compras_pagas', to_jsonb(v_compras));
end;
$$;
revoke all on function public.financeiro_titulos_registrar_pagos(jsonb) from public, anon;
grant execute on function public.financeiro_titulos_registrar_pagos(jsonb) to authenticated;

-- ═══ A leitura traz a marca (só acrescenta um campo à função que está no banco) ═══════════
do $$
declare
  d text := pg_get_functiondef('public.financeiro_titulos_ler(uuid[])'::regprocedure);
  a constant text := '''anexo_nome'', t.anexo_nome,';
begin
  if position('''pago_fora''' in d) > 0 then return; end if;
  if position(a in d) = 0 then raise exception 'financeiro_titulos_ler mudou: não achei onde acrescentar o campo pago_fora.'; end if;
  execute replace(d, a, a || ' ''pago_fora'', t.pago_fora_motivo,');
end $$;
