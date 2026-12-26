-- Conciliação com as contas a pagar e a receber (decisões do Matheus de 26/12/2026). Rodar DEPOIS do financeiro_ver_saldos.sql (usa pode_ver_saldos).
-- Confirmar um lançamento do extrato dá a baixa (conta a pagar) ou o recebimento (conta a receber), tudo ou nada, REAPROVEITANDO as funções que já gravam
-- (financeiro_titulo_gravar e financeiro_receber_gravar): assim o mês fechado, a despesa do centro, o pedido pago e o pedido de terceiro continuam iguais.
-- Título não aprovado: só o Admin ou o gerente da alçada confirma, e ele fica marcado "pago sem aprovação". A baixa pelo extrato dispensa o comprovante (o extrato é a prova) e fica
-- marcada (pago_pelo_extrato): a trava do banco de "título pago tem comprovante" passa a aceitar também essa marca.
-- As funções que já existem são alteradas por remendo do texto que está no banco (âncora conferida uma única vez), nunca recriadas do zero.

alter table public.financeiro_titulos add column if not exists pago_sem_aprovacao boolean not null default false;
alter table public.financeiro_titulos add column if not exists pago_pelo_extrato boolean not null default false;
alter table public.financeiro_titulos drop constraint financeiro_titulos_pago_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_pago_check
  check ((situacao = 'pago') = ((pago_em is not null) and (pago_conta_id is not null) and (valor_pago is not null) and ((comprovante is not null) or (pago_fora_motivo is not null) or pago_pelo_extrato)));
alter table public.conciliacao_lancamentos add column if not exists gerou_baixa boolean not null default false;

-- ── o que voltou a "A pagar" perde a marca e o lançamento volta a pendente ─────────────────────────────────────────
create or replace function public.financeiro_titulos_sem_aprovacao_limpa()
 returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp'
as $f$
begin
  if new.situacao <> 'pago' then new.pago_sem_aprovacao := false; new.pago_pelo_extrato := false; end if;
  if old.situacao = 'pago' and new.situacao <> 'pago' then
    update public.conciliacao_lancamentos l
       set status = 'pendente', vinculo_tipo = null, vinculo_id = null, vinculo_descricao = null, gerou_baixa = false, conciliado_por = null, conciliado_em = null,
           observacao = concat_ws(' · ', nullif(l.observacao, ''), 'a baixa do título foi estornada: o lançamento voltou a pendente')
     where l.vinculo_tipo = 'titulo' and l.vinculo_id = new.id::text and l.status = 'conciliado';
  end if;
  return new;
end
$f$;
revoke all on function public.financeiro_titulos_sem_aprovacao_limpa() from public, anon, authenticated;
drop trigger if exists financeiro_titulos_sem_aprovacao_limpa on public.financeiro_titulos;
create trigger financeiro_titulos_sem_aprovacao_limpa before update of situacao on public.financeiro_titulos
  for each row execute function public.financeiro_titulos_sem_aprovacao_limpa();

create or replace function public.financeiro_receber_estorno_solta_extrato()
 returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp'
as $f$
begin
  if old.estornada_em is null and new.estornada_em is not null then
    update public.conciliacao_lancamentos l
       set status = 'pendente', vinculo_tipo = null, vinculo_id = null, vinculo_descricao = null, gerou_baixa = false, conciliado_por = null, conciliado_em = null,
           observacao = concat_ws(' · ', nullif(l.observacao, ''), 'o recebimento foi estornado: o lançamento voltou a pendente')
     where l.id in (select x.id from public.conciliacao_lancamentos x
                     where x.vinculo_tipo = 'receber' and x.vinculo_id = new.titulo_id::text and x.status = 'conciliado'
                       and abs(abs(x.valor) - new.recebido) <= 0.004 and x.data = new.dia
                     order by x.conciliado_em desc limit 1);
  end if;
  return new;
end
$f$;
revoke all on function public.financeiro_receber_estorno_solta_extrato() from public, anon, authenticated;
drop trigger if exists financeiro_receber_estorno_solta_extrato on public.financeiro_receber_baixas;
create trigger financeiro_receber_estorno_solta_extrato after update of estornada_em on public.financeiro_receber_baixas
  for each row execute function public.financeiro_receber_estorno_solta_extrato();

-- ── remendos nas funções que já existem ─────────────────────────────────────────────────────────────────────────────
do $p$
declare
  d text; alvo text; novo text; i int; alvos text[]; novos text[];
begin
  -- financeiro_titulo_gravar: a baixa pelo extrato (marca que só vale nesta transação, para ESTE título) dispensa a aprovação e o comprovante
  d := pg_get_functiondef('public.financeiro_titulo_gravar(jsonb)'::regprocedure);
  alvos := array[
    $a$if t.aprovado_em is null then raise exception 'Este título ainda não foi aprovado$a$,
    $a$if v_comp not like 'privado:contas-a-pagar/' || t.id::text || '/%' then$a$,
    $a$comprovante = v_comp, comprovante_nome = coalesce(v_comp_nome, 'comprovante'),$a$,
    $a$'texto', 'Pago em ' || to_char(v_d, fmt) || ' na conta '$a$];
  novos := array[
    $n$if t.aprovado_em is null and coalesce(current_setting('financeiro.pelo_extrato', true), '') <> t.id::text then raise exception 'Este título ainda não foi aprovado$n$,
    $n$if v_comp not like 'privado:contas-a-pagar/' || t.id::text || '/%' and coalesce(current_setting('financeiro.pelo_extrato', true), '') <> t.id::text then$n$,
    $n$comprovante = nullif(v_comp, ''), comprovante_nome = case when v_comp = '' then null else coalesce(v_comp_nome, 'comprovante') end, pago_pelo_extrato = (coalesce(current_setting('financeiro.pelo_extrato', true), '') = t.id::text),$n$,
    $n$'texto', 'Pago em ' || to_char(v_d, fmt) || case when coalesce(current_setting('financeiro.pelo_extrato', true), '') = t.id::text then ' (pelo extrato)' else '' end || ' na conta '$n$];
  for i in 1 .. array_length(alvos, 1) loop
    alvo := alvos[i];
    if (length(d) - length(replace(d, alvo, ''))) / length(alvo) <> 1 then raise exception 'titulo_gravar: âncora % não está uma única vez', i; end if;
    d := replace(d, alvo, novos[i]);
  end loop;
  execute d;

  -- a leitura dos títulos devolve a marca
  d := pg_get_functiondef('public.financeiro_titulos_ler(uuid[])'::regprocedure);
  alvo := $a$'pago_fora', t.pago_fora_motivo, 'criado_por', uc.nome$a$;
  if (length(d) - length(replace(d, alvo, ''))) / length(alvo) <> 1 then raise exception 'titulos_ler: âncora não está uma única vez'; end if;
  d := replace(d, alvo, $n$'pago_fora', t.pago_fora_motivo, 'criado_por', uc.nome, 'pago_sem_aprovacao', t.pago_sem_aprovacao, 'pago_pelo_extrato', t.pago_pelo_extrato$n$);
  execute d;
end
$p$;

-- ── a única porta: confirmar um lançamento contra uma conta a pagar ou a receber ───────────────────────────────────
create or replace function public.financeiro_conciliar(p jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $f$
declare
  v_lanc public.conciliacao_lancamentos%rowtype;
  t public.financeiro_titulos%rowtype;
  r public.financeiro_receber%rowtype;
  v_tipo text := coalesce(p ->> 'tipo', '');
  v_carimbo text := p ->> 'atualizado_em';
  v_alvo uuid; v_lanc_id uuid; v_ator uuid; v_nome text; v_poder jsonb; v_descricao text;
  v_valor numeric; v_juros numeric; v_multa numeric; v_desc numeric; v_ret numeric;
  v_sem_aprov boolean := false; v_baixa boolean := false;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()) and (select public.pode_ver_saldos())) then
    raise exception 'Sem permissão: conciliar é de quem tem o Financeiro, "Ver valores" e "Ver saldos e extratos".' using errcode = 'CB001';
  end if;
  begin v_alvo := nullif(p ->> 'alvo_id', '')::uuid; v_lanc_id := nullif(p ->> 'lancamento_id', '')::uuid; exception when others then v_alvo := null; end;
  if v_tipo not in ('titulo', 'receber') or v_alvo is null or v_lanc_id is null then
    raise exception 'Falta o registro a conciliar. Atualize a tela.' using errcode = 'CB002';
  end if;
  select * into v_lanc from public.conciliacao_lancamentos where id = v_lanc_id for update;
  if not found then raise exception 'Lançamento não encontrado. Atualize a tela.' using errcode = 'CB003'; end if;
  if v_lanc.status <> 'pendente' then raise exception 'Este lançamento já foi tratado. Atualize a tela.' using errcode = 'CB004'; end if;
  if v_lanc.conta_id is null then
    raise exception 'Este lançamento foi importado sem conta cadastrada: importe o extrato de novo escolhendo a conta.' using errcode = 'CB005';
  end if;
  v_valor := abs(v_lanc.valor);
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está no computador
  v_nome := coalesce(v_nome, 'Usuário');

  if v_tipo = 'titulo' then
    if v_lanc.valor >= 0 then raise exception 'Conta a pagar só se concilia com saída de dinheiro.' using errcode = 'CB006'; end if;
    select * into t from public.financeiro_titulos where id = v_alvo for update;
    if not found then raise exception 'Não encontrei este título. Atualize a tela.' using errcode = 'CB007'; end if;
    if exists (select 1 from public.conciliacao_lancamentos x where x.vinculo_tipo = 'titulo' and x.vinculo_id = t.id::text and x.status = 'conciliado') then
      raise exception 'Este título já está ligado a outro lançamento do extrato.' using errcode = 'CB008';
    end if;
    v_descricao := 'Conta a pagar ' || t.numero || ' — ' || t.credor_nome;
    if t.situacao = 'pago' then
      if t.pago_conta_id is distinct from v_lanc.conta_id then raise exception 'Este título foi pago por outra conta.' using errcode = 'CB009'; end if;
      if abs(coalesce(t.valor_pago, 0) - v_valor) > 0.004 then
        raise exception 'O valor pago no título (%) não é o do lançamento (%).', public.financeiro_reais(t.valor_pago), public.financeiro_reais(v_valor) using errcode = 'CB010';
      end if;
    elsif t.situacao = 'aberto' then
      if t.valor_a_confirmar then raise exception 'O valor desta conta ainda é estimado: confirme o valor antes.' using errcode = 'CB011'; end if;
      if t.aprovado_em is null then
        v_poder := public.financeiro_meu_poder();
        if not (coalesce((v_poder ->> 'admin')::boolean, false) or coalesce((v_poder ->> 'gerente')::boolean, false)) then
          raise exception 'Este título não foi aprovado: só o Admin ou o gerente dá a baixa dele pelo extrato.' using errcode = 'CB012';
        end if;
        v_sem_aprov := true;
      end if;
      begin
        v_juros := coalesce(nullif(p ->> 'juros', '')::numeric, 0);
        v_multa := coalesce(nullif(p ->> 'multa', '')::numeric, 0);
        v_desc := coalesce(nullif(p ->> 'desconto', '')::numeric, 0);
      exception when others then raise exception 'Informe juros, multa e desconto em reais.' using errcode = 'CB017';
      end;
      perform set_config('financeiro.pelo_extrato', t.id::text, true);
      perform public.financeiro_titulo_gravar(jsonb_build_object('acao', 'pagar', 'id', t.id, 'atualizado_em', v_carimbo, 'conta_id', v_lanc.conta_id,
        'pago_em', v_lanc.data, 'valor_pago', v_valor, 'juros', v_juros, 'multa', v_multa, 'desconto', v_desc, 'comprovante', '', 'comprovante_nome', ''));
      perform set_config('financeiro.pelo_extrato', '', true);
      if v_sem_aprov then
        update public.financeiro_titulos
           set pago_sem_aprovacao = true, atualizado_em = clock_timestamp(),
               historico = historico || jsonb_build_array(jsonb_build_object('em', clock_timestamp(), 'por', v_nome, 'por_id', v_ator, 'acao', 'sem_aprovacao',
                 'texto', 'Pago SEM aprovação: a baixa foi confirmada pelo extrato.'))
         where id = t.id;
      end if;
      v_baixa := true;
    else
      raise exception 'Este título está cancelado.' using errcode = 'CB013';
    end if;
  else
    if v_lanc.valor <= 0 then raise exception 'Conta a receber só se concilia com entrada de dinheiro.' using errcode = 'CB014'; end if;
    select * into r from public.financeiro_receber where id = v_alvo for update;
    if not found then raise exception 'Não encontrei esta conta. Atualize a tela.' using errcode = 'CB007'; end if;
    v_descricao := 'Conta a receber ' || r.numero || ' — ' || r.cliente_nome;
    if r.situacao = 'aberto' then
      begin
        v_ret := coalesce(nullif(p ->> 'retido', '')::numeric, 0);
        v_desc := coalesce(nullif(p ->> 'desconto', '')::numeric, 0);
        v_juros := coalesce(nullif(p ->> 'juros', '')::numeric, 0);
      exception when others then raise exception 'Informe retido, desconto e juros em reais.' using errcode = 'CB017';
      end;
      perform public.financeiro_receber_gravar(jsonb_build_object('acao', 'receber', 'id', r.id, 'atualizado_em', v_carimbo, 'dia', v_lanc.data, 'conta_id', v_lanc.conta_id,
        'recebido', v_valor, 'retido', v_ret, 'desconto', v_desc, 'juros', v_juros, 'observacao', 'Pelo extrato'));
      v_baixa := true;
    elsif r.situacao = 'recebido' then
      if not exists (select 1 from public.financeiro_receber_baixas b where b.titulo_id = r.id and b.estornada_em is null and b.conta_id = v_lanc.conta_id and abs(b.recebido - v_valor) <= 0.004) then
        raise exception 'Esta conta não tem um recebimento deste valor nesta conta bancária.' using errcode = 'CB015';
      end if;
    else
      raise exception 'Esta conta está cancelada.' using errcode = 'CB016';
    end if;
  end if;

  update public.conciliacao_lancamentos
     set status = 'conciliado', vinculo_tipo = v_tipo, vinculo_id = v_alvo::text, vinculo_descricao = v_descricao,
         centro_custo_id = nullif(p ->> 'centro_custo_id', '')::uuid, observacao = nullif(btrim(coalesce(p ->> 'observacao', '')), ''),
         conciliado_por = v_nome, conciliado_em = clock_timestamp(), gerou_baixa = v_baixa
   where id = v_lanc.id;
  return jsonb_build_object('ok', true, 'baixa', v_baixa, 'sem_aprovacao', v_sem_aprov);
end
$f$;
revoke all on function public.financeiro_conciliar(jsonb) from public, anon;
grant execute on function public.financeiro_conciliar(jsonb) to authenticated;
