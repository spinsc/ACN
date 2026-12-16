-- Contas a pagar: baixa de vários títulos de uma vez e observação opcional no "Registrar como já pago" (15/12/2026).
-- Pedido da Bruna (Financeiro), aprovado por Matheus Spinelli: (1) o motivo do "já pago" deixa de ser obrigatório (é só para observação ou ressalva); (2) a baixa normal
-- (título aprovado) passa a aceitar vários títulos de uma vez, tudo ou nada. O comprovante anexado no cartão do pagamento de terceiro é copiado pela tela para a pasta do
-- título: não muda nenhuma regra de comprovante da baixa. Só funções; nenhuma tabela, política, gatilho ou dado é tocado. Compatível com a tela publicada antes.
-- Reverter: financeiro_titulos_baixa_em_lote_reverter.sql. Teste: financeiro_titulos_baixa_em_lote_teste.sql.

-- ═══ 1) Registrar como já pago: observação opcional e comprovante por linha ═══════════════
create or replace function public.financeiro_titulos_registrar_pagos(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_itens jsonb := p -> 'itens'; v_it jsonb; v_id uuid; v_carimbo timestamptz; t public.financeiro_titulos%rowtype;
  v_conta public.contas_bancarias%rowtype; v_conta_id uuid;
  v_obs text := nullif(btrim(coalesce(p ->> 'motivo', '')), '');   -- a observação da pessoa (15/12/2026: opcional)
  v_item_comp text; v_item_comp_nome text; v_c text; v_cn text;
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

    -- o comprovante da linha (o do cartão do pagamento de terceiro, copiado para a pasta) vale sobre o do lote
    v_item_comp := nullif(btrim(coalesce(v_it ->> 'comprovante', '')), '');
    v_item_comp_nome := nullif(btrim(coalesce(v_it ->> 'comprovante_nome', '')), '');
    if v_item_comp is not null and v_item_comp not like 'privado:contas-a-pagar/pagos-fora/%' then
      raise exception 'O comprovante anexado no título % não é válido. Anexe de novo. Nenhum foi registrado.', t.numero using errcode = 'CP164';
    end if;
    v_c := coalesce(v_item_comp, v_comp);
    v_cn := case when v_item_comp is not null then coalesce(v_item_comp_nome, 'comprovante') when v_comp is not null then coalesce(v_comp_nome, 'comprovante') end;

    update public.financeiro_titulos
       set situacao = 'pago', pago_em = v_d, pago_conta_id = v_conta.id, valor_pago = v_pago, juros = nullif(v_juros, 0), multa = null, desconto = nullif(v_desc, 0),
           comprovante = v_c, comprovante_nome = v_cn,
           -- a marca de "pago fora" é este campo preenchido (trava do banco e selo da tela): sem observação, fica o texto fixo
           pago_fora_motivo = coalesce(v_obs, 'Sem observação'), baixa_em = v_agora, baixa_por_id = v_ator, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'pago',
             'texto', 'Registrado como já pago fora do sistema (sem programação nem aprovação): pago em ' || to_char(v_d, fmt) || ' na conta ' || v_conta.apelido || ': '
               || public.financeiro_reais(v_pago)
               || case when v_juros > 0 or v_desc > 0 then ' (título ' || public.financeiro_reais(t.valor)
                    || case when v_juros > 0 then ', juros e multa ' || public.financeiro_reais(v_juros) else '' end
                    || case when v_desc > 0 then ', desconto ' || public.financeiro_reais(v_desc) else '' end || ')' else '' end
               || '.' || case when v_obs is not null then ' Observação: ' || v_obs else '' end,
             'comprovante', v_c, 'comprovante_nome', v_cn))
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

-- ═══ 2) Dar baixa em vários títulos (tudo ou nada) ═════════════════════════════════════════
-- p = { itens: [{ id, atualizado_em, conta_id, pago_em, juros, multa, desconto, valor_pago, comprovante, comprovante_nome }] }, até 50.
-- Cada item passa pela MESMA função da baixa individual (financeiro_titulo_gravar): mesmas permissões, travas, conferências e histórico. A primeira recusa desfaz todos.
-- Não é "security definer": quem confere quem pode é a função de dentro.
create or replace function public.financeiro_titulos_pagar_lote(p jsonb)
returns jsonb
language plpgsql
set search_path to 'public', 'pg_temp'
as $$
declare
  v_itens jsonb := p -> 'itens'; v_it jsonb; v_r jsonb; v_numero text; v_ids text[] := '{}';
  v_n int := 0; v_total numeric := 0; v_compras jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(v_itens) is distinct from 'array' or jsonb_array_length(v_itens) = 0 or jsonb_array_length(v_itens) > 50 then
    raise exception 'Marque de 1 a 50 títulos para dar baixa.' using errcode = 'CP180';
  end if;
  for v_it in select * from jsonb_array_elements(v_itens) loop
    if coalesce(v_it ->> 'id', '') !~ '^[0-9a-f-]{36}$' then
      raise exception 'Um dos títulos marcados não foi reconhecido. Atualize a tela.' using errcode = 'CP002';
    end if;
    if (v_it ->> 'id') = any (v_ids) then raise exception 'O mesmo título veio duas vezes. Atualize a tela.' using errcode = 'CP181'; end if;
    v_ids := v_ids || (v_it ->> 'id');
    select t.numero into v_numero from public.financeiro_titulos t where t.id = (v_it ->> 'id')::uuid;
    begin
      v_r := public.financeiro_titulo_gravar(v_it || jsonb_build_object('acao', 'pagar'));
    exception when others then
      raise exception '%: % Nenhum título recebeu baixa.', coalesce(v_numero, 'Título'), sqlerrm using errcode = sqlstate;
    end;
    v_n := v_n + 1;
    v_total := v_total + coalesce((v_it ->> 'valor_pago')::numeric, 0);
    if jsonb_typeof(v_r -> 'compras_pagas') = 'array' then v_compras := v_compras || (v_r -> 'compras_pagas'); end if;
  end loop;
  return jsonb_build_object('ok', true, 'pagos', v_n, 'total', v_total, 'compras_pagas', v_compras);
end;
$$;
revoke all on function public.financeiro_titulos_pagar_lote(jsonb) from public, anon;
grant execute on function public.financeiro_titulos_pagar_lote(jsonb) to authenticated;
