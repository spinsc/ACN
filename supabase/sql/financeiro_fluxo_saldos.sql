-- Fluxo de caixa previsto (R4, 24/12/2026, decisões do Matheus Spinelli no mesmo dia): o saldo de uma conta bancária INFORMADO À MÃO, para quando o último extrato importado é velho.
-- É a única coisa nova que o fluxo grava; todo o resto é lido das contas a pagar, a receber, fixas, dos pedidos e dos cartões.
-- Só se acrescenta (quem informou e quando fica guardado; o saldo errado se corrige informando outro). Ver e informar: aba Financeiro E "Ver valores" (o Admin passa).
-- A empresa é a da conta (preenchida pelo banco, ninguém digita). Nenhum dado existente muda. Desfazer: financeiro_fluxo_saldos_reverter.sql.

set local lock_timeout = '3s';

create table if not exists public.financeiro_saldos_informados (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references public.contas_bancarias(id),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  dia date not null,
  saldo numeric(14, 2) not null,
  observacao text,
  criado_em timestamptz not null default clock_timestamp(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null,
  criado_por_nome text
);
comment on table public.financeiro_saldos_informados is 'Saldo de conta bancária informado à mão para o fluxo de caixa (R4, 24/12/2026). Só se acrescenta.';
create index if not exists financeiro_saldos_informados_conta_idx on public.financeiro_saldos_informados (conta_id, dia desc, criado_em desc);

create or replace function public.financeiro_saldo_informado_preparar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select c.empresa into new.empresa from public.contas_bancarias c where c.id = new.conta_id;
  if new.empresa is null then raise exception 'Conta bancária não encontrada.' using errcode = 'FS001'; end if;
  if new.dia > (now() at time zone 'America/Sao_Paulo')::date then raise exception 'O dia do saldo não pode ser no futuro.' using errcode = 'FS002'; end if;
  new.criado_em := clock_timestamp();
  new.criado_por_id := public.usuario_atual_id();
  new.criado_por_nome := public.nome_do_usuario_atual();
  return new;
end $$;
revoke all on function public.financeiro_saldo_informado_preparar() from public, anon, authenticated;
drop trigger if exists financeiro_saldo_informado_preparar on public.financeiro_saldos_informados;
create trigger financeiro_saldo_informado_preparar before insert on public.financeiro_saldos_informados
  for each row execute function public.financeiro_saldo_informado_preparar();

alter table public.financeiro_saldos_informados enable row level security;
revoke all on public.financeiro_saldos_informados from anon, public;
revoke update, delete, truncate, references, trigger on public.financeiro_saldos_informados from authenticated;
grant select, insert on public.financeiro_saldos_informados to authenticated;
drop policy if exists financeiro_saldos_informados_le on public.financeiro_saldos_informados;
create policy financeiro_saldos_informados_le on public.financeiro_saldos_informados for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
drop policy if exists financeiro_saldos_informados_grava on public.financeiro_saldos_informados;
create policy financeiro_saldos_informados_grava on public.financeiro_saldos_informados for insert to authenticated
  with check ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));

-- o nome de quem informou acompanha o renome do usuário (regra "pessoa é o ID")
insert into public.pessoa_colunas (tabela, coluna, id_coluna, tipo)
select 'financeiro_saldos_informados', 'criado_por_nome', 'criado_por_nome_pessoa_id', 'nome'
where not exists (select 1 from public.pessoa_colunas where tabela = 'financeiro_saldos_informados' and coluna = 'criado_por_nome');
select public.pessoa_aplicar_lote(array['financeiro_saldos_informados'], 100);
