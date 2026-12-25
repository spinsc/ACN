-- Fechamento do mês no financeiro (25/12/2026, decisões do Matheus Spinelli em 25/12/2026).
-- É o MESMO fechamento dos centros de custo (`centro_custo_fechamentos`): com o mês fechado, também as contas a pagar e a receber param. Não se lança, muda nem cancela conta do mês,
-- e não se dá baixa nem recebimento (nem estorno) com data dentro dele. Pagar hoje uma conta antiga continua valendo.
-- O que o sistema faz sozinho pelos documentos continua valendo (nota cancelada na Fazenda, conta que nasce de um XML atrasado): guardar XML nunca trava; a tela marca o que chegou depois.
-- Fechar: Admin e gerentes. Reabrir: só o Admin. (A regra já valia na tela; agora o banco também confere, porque o fechamento passou a travar gravações.)

-- ═══ Quem fecha e quem reabre ═══════════════════════════════════════════════════════════════
create or replace function public.centro_custo_fechamentos_quem()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if tg_op = 'INSERT' then
    if not (public.eh_admin() or btrim(coalesce(public.perfil_atual(), '')) ilike 'gerente%') then
      raise exception 'Só o Admin e os gerentes fecham o mês.' using errcode = 'FM010';
    end if;
    return new;
  end if;
  if tg_op = 'DELETE' then
    raise exception 'Um fechamento não se apaga: o Admin reabre o mês, com o motivo.' using errcode = 'FM011';
  end if;
  if (new.reaberto_em is distinct from old.reaberto_em or new.ano <> old.ano or new.mes <> old.mes or new.fechado_em is distinct from old.fechado_em) and not public.eh_admin() then
    raise exception 'Só o Admin reabre o mês.' using errcode = 'FM012';
  end if;
  return new;
end;
$$;
revoke all on function public.centro_custo_fechamentos_quem() from public, anon, authenticated;
drop trigger if exists centro_custo_fechamentos_quem on public.centro_custo_fechamentos;
create trigger centro_custo_fechamentos_quem before insert or update or delete on public.centro_custo_fechamentos
  for each row execute function public.centro_custo_fechamentos_quem();

-- ═══ Contas a pagar ═════════════════════════════════════════════════════════════════════════
create or replace function public.financeiro_titulos_fechamento()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_mes date;
  v_mm text;
begin
  if tg_op = 'INSERT' then
    -- só o que uma pessoa LANÇA: a carga do Focco (as contas sem nota e as fixas já têm a trava delas, CP130)
    v_mes := coalesce(new.competencia, new.emissao_dia, new.vencimento);
    if new.origem = 'carga_focco' and public.centro_custo_mes_fechado(v_mes) then
      raise exception 'O mês % está fechado: não se lança conta nele (só o Admin reabre o mês, em Centros de custo).', to_char(v_mes, 'MM/YYYY') using errcode = 'FM004';
    end if;
    return new;
  end if;

  v_mes := coalesce(old.competencia, old.emissao_dia, old.vencimento);
  v_mm := to_char(v_mes, 'MM/YYYY');
  -- o dinheiro: a data da baixa (ou a da baixa que se estorna) não pode cair em mês fechado
  if new.situacao = 'pago' and old.situacao is distinct from 'pago' and public.centro_custo_mes_fechado(new.pago_em) then
    raise exception '%: o mês % está fechado, a baixa não pode ter data dentro dele (só o Admin reabre o mês, em Centros de custo).', old.numero, to_char(new.pago_em, 'MM/YYYY') using errcode = 'FM001';
  end if;
  if old.situacao = 'pago' and new.situacao is distinct from 'pago' and public.centro_custo_mes_fechado(old.pago_em) then
    raise exception '%: o pagamento é de %, mês fechado: não se estorna (só o Admin reabre o mês, em Centros de custo).', old.numero, to_char(old.pago_em, 'MM/YYYY') using errcode = 'FM002';
  end if;
  -- a conta do mês: o que uma PESSOA muda, cancela ou reabre
  if (old.situacao <> 'cancelado' and new.situacao = 'cancelado' and new.cancelado_origem = 'pessoa')
     or (old.situacao = 'cancelado' and new.situacao <> 'cancelado' and coalesce(old.cancelado_origem, 'pessoa') = 'pessoa')
     or (new.ajustado_em is not null and new.ajustado_em is distinct from old.ajustado_em
         and (new.valor is distinct from old.valor or new.vencimento is distinct from old.vencimento or new.empresa is distinct from old.empresa
              or new.competencia is distinct from old.competencia or new.rateio is distinct from old.rateio)) then
    if public.centro_custo_mes_fechado(v_mes) or public.centro_custo_mes_fechado(coalesce(new.competencia, new.emissao_dia, new.vencimento)) then
      raise exception '%: o mês % está fechado, a conta dele não muda nem é cancelada ou reaberta (só o Admin reabre o mês, em Centros de custo).', old.numero, v_mm using errcode = 'FM003';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.financeiro_titulos_fechamento() from public, anon, authenticated;
drop trigger if exists financeiro_titulos_fechamento on public.financeiro_titulos;
create trigger financeiro_titulos_fechamento before insert or update on public.financeiro_titulos
  for each row execute function public.financeiro_titulos_fechamento();

-- ═══ Contas a receber ═══════════════════════════════════════════════════════════════════════
create or replace function public.financeiro_receber_fechamento()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_mes date;
begin
  if tg_op = 'INSERT' then
    v_mes := coalesce(new.emissao_dia, new.vencimento);
    if new.origem = 'manual' and public.centro_custo_mes_fechado(v_mes) then
      raise exception 'O mês % está fechado: não se lança conta nele (só o Admin reabre o mês, em Centros de custo).', to_char(v_mes, 'MM/YYYY') using errcode = 'FM004';
    end if;
    return new;
  end if;

  v_mes := coalesce(old.emissao_dia, old.vencimento);
  -- antecipação é dinheiro que entra: a data dela também conta
  if new.antecipado_em is distinct from old.antecipado_em and (public.centro_custo_mes_fechado(new.antecipado_em) or public.centro_custo_mes_fechado(old.antecipado_em)) then
    raise exception '%: a antecipação cai num mês fechado (só o Admin reabre o mês, em Centros de custo).', old.numero using errcode = 'FM006';
  end if;
  if (old.situacao <> 'cancelado' and new.situacao = 'cancelado' and new.cancelado_origem = 'pessoa')
     or (old.situacao = 'cancelado' and new.situacao <> 'cancelado' and coalesce(old.cancelado_origem, 'pessoa') = 'pessoa')
     or new.valor is distinct from old.valor
     or (new.ajustado_em is not null and new.ajustado_em is distinct from old.ajustado_em and new.vencimento is distinct from old.vencimento) then
    if public.centro_custo_mes_fechado(v_mes) then
      raise exception '%: o mês % está fechado, a conta dele não muda nem é cancelada ou reaberta (só o Admin reabre o mês, em Centros de custo).', old.numero, to_char(v_mes, 'MM/YYYY') using errcode = 'FM003';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.financeiro_receber_fechamento() from public, anon, authenticated;
drop trigger if exists financeiro_receber_fechamento on public.financeiro_receber;
create trigger financeiro_receber_fechamento before insert or update on public.financeiro_receber
  for each row execute function public.financeiro_receber_fechamento();

create or replace function public.financeiro_receber_baixas_fechamento()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if tg_op = 'INSERT' and public.centro_custo_mes_fechado(new.dia) then
    raise exception 'O mês % está fechado: o recebimento não pode ter data dentro dele (só o Admin reabre o mês, em Centros de custo).', to_char(new.dia, 'MM/YYYY') using errcode = 'FM005';
  end if;
  if tg_op = 'UPDATE' and old.estornada_em is null and new.estornada_em is not null and public.centro_custo_mes_fechado(old.dia) then
    raise exception 'Este recebimento é de %, mês fechado: não se estorna (só o Admin reabre o mês, em Centros de custo).', to_char(old.dia, 'MM/YYYY') using errcode = 'FM006';
  end if;
  return new;
end;
$$;
revoke all on function public.financeiro_receber_baixas_fechamento() from public, anon, authenticated;
drop trigger if exists financeiro_receber_baixas_fechamento on public.financeiro_receber_baixas;
create trigger financeiro_receber_baixas_fechamento before insert or update on public.financeiro_receber_baixas
  for each row execute function public.financeiro_receber_baixas_fechamento();

-- ═══ O "a receber" passa a dizer quando a conta nasceu ══════════════════════════════════════
-- Para a tela marcar em vermelho a conta que chegou com o mês já fechado (o XML atrasado). Remendo por âncora conferida: não recria a função inteira.
do $remendo$
declare
  v_def text := pg_get_functiondef('public.financeiro_receber_ler(uuid[])'::regprocedure);
  v_ancora text := $a$'atualizado_em', t.atualizado_em,$a$;
begin
  if position('''criado_em'', t.criado_em' in v_def) > 0 then return; end if;
  if (length(v_def) - length(replace(v_def, v_ancora, ''))) / length(v_ancora) <> 1 then
    raise exception 'financeiro_receber_ler mudou: a âncora não aparece exatamente uma vez.';
  end if;
  execute replace(v_def, v_ancora, v_ancora || $n$ 'criado_em', t.criado_em,$n$);
end $remendo$;
