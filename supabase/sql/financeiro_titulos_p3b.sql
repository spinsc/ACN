-- Contas a pagar, P3b (11/12/2026): o título AVULSO (conta a pagar sem nota: aluguel, imposto, tarifa) e as CONTAS FIXAS (o título do mês nasce sozinho),
-- com o centro de custo (rateio opcional) e o "referente a". Plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md.
--
-- Decisões de Matheus Spinelli em 11/12/2026 (janela, as quatro na opção recomendada):
--  1. o título avulso, ao ser PAGO, vira sozinho a despesa do centro de custo (uma linha por parte do rateio, ligada ao título por `titulo_id`); enquanto está
--     em aberto conta como COMPROMETIDO no centro. A "despesa avulsa" do centro fica só para o que já foi pago fora das contas a pagar (cartão, caixa);
--  2. as contas fixas moram nas contas a pagar e o título do mês nasce sozinho (rotina diária às 6h de Brasília: no dia 1 nasce o do mês, e a conta fixa nova
--     gera o do mês na hora). As "despesas recorrentes" do centro (nenhuma cadastrada) saem da tela;
--  3. a conta fixa de valor que muda (luz, água) nasce com o último valor confirmado e a marca "valor a confirmar": não se programa o pagamento sem confirmar;
--  4. o centro de custo é obrigatório (um, ou vários em porcentagem, somando 100%).
--
-- Suposições minhas (a confirmar com o Matheus):
--  • o título avulso vence de 01/12/2026 em diante (antes, quem pagava era o Focco);
--  • o avulso pode nascer em parcelas mensais (1 a 36), no mesmo dia do mês; a competência de cada parcela anda um mês por parcela;
--  • o "referente a" é UM só: OP, OS, PV ou licitação (a viagem tem a verba própria);
--  • a despesa que nasce no centro leva o valor PAGO (com juros e multa, menos o desconto), o dia do pagamento e a competência do título; o estorno da baixa a apaga
--    (ela é o registro do pagamento, e o pagamento foi desfeito; o histórico do título guarda tudo);
--  • mês dos centros FECHADO recusa lançar, mudar o valor, o rateio ou a competência e cancelar ou reabrir (pagar não muda o total do mês: só passa de
--    comprometido a realizado, como já vale para o pagamento de compra);
--  • editar o título avulso (valor, vencimento, rateio…) só enquanto ele não está programado; mudar o valor ou o vencimento já certos pede motivo.
--
-- O que este arquivo faz (tudo ou nada):
--   tabela financeiro_contas_fixas (CF-001…; só leitura pela política: só a função grava)
--   financeiro_titulos: origens 'avulso' e 'conta_fixa' e as colunas do avulso (descrição, categoria, competência, rateio, referente, conta fixa, valor a confirmar, anexo)
--   centro_custo_despesas.titulo_id (a despesa que nasceu da baixa de um título) + gatilho que não deixa mexer nela por fora
--   financeiro_rateio_partes / financeiro_rateio_validar / centro_custo_mes_fechado (internas)
--   gatilhos: guarda do avulso (mês fechado, valor a confirmar) e despesa da baixa
--   financeiro_titulo_avulso_gravar(p)       lançar (com parcelas) e editar o título avulso
--   financeiro_conta_fixa_gravar(p)          criar, editar, desativar e reativar a conta fixa
--   financeiro_contas_fixas_gerar(mês, id)   gera os títulos do mês (interna; rotina diária)
--   financeiro_contas_fixas_ler()            a lista das contas fixas
--   centro_custo_contas_a_pagar()            o que está em aberto por centro (o comprometido do painel)
--   financeiro_titulos_ler (refeita)         + os campos do avulso
--   centro_aviso_saldo (refeita)             + o comprometido das contas a pagar em aberto

-- ═══ As contas fixas ═══════════════════════════════════════════════════════════════════════
create sequence if not exists public.financeiro_contas_fixas_seq;

create table if not exists public.financeiro_contas_fixas (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('CF-' || lpad(nextval('public.financeiro_contas_fixas_seq')::text, 3, '0')),
  descricao text not null check (length(btrim(descricao)) >= 3),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,   -- quem paga: nunca ACN por padrão
  credor_nome text not null,
  credor_doc text,
  fornecedor_id uuid references public.compras_fornecedores(id) on delete set null,
  valor numeric(14, 2) not null check (valor > 0),         -- o valor do mês (ou, na conta que muda, o de partida)
  valor_muda boolean not null default false,               -- luz, água: o título nasce com o último valor confirmado e "valor a confirmar"
  dia_vencimento integer not null check (dia_vencimento between 1 and 31),   -- 31 num mês de 30 dias = o último dia
  inicio date not null check (extract(day from inicio) = 1),
  fim date check (fim is null or (extract(day from fim) = 1 and fim >= inicio)),
  rateio jsonb not null,                                   -- [{centro_custo_id, percentual}], somando 100
  categoria_id uuid references public.centro_custo_categorias(id) on delete set null,
  referente_tipo text check (referente_tipo is null or referente_tipo in ('op', 'os', 'pv', 'licitacao')),
  referente_id text,
  referente_descricao text,
  ativo boolean not null default true,
  historico jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null,
  atualizado_em timestamptz not null default now()
);
comment on table public.financeiro_contas_fixas is 'Contas fixas (P3b, 11/12/2026): aluguel, internet, contador… Cada uma gera o título do mês sozinha (financeiro_contas_fixas_gerar). Só a função financeiro_conta_fixa_gravar grava.';
alter table public.financeiro_contas_fixas enable row level security;
drop policy if exists financeiro_contas_fixas_le on public.financeiro_contas_fixas;
create policy financeiro_contas_fixas_le on public.financeiro_contas_fixas for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
revoke insert, update, delete, truncate, references, trigger on public.financeiro_contas_fixas from authenticated, anon, public;

-- ═══ O título avulso na mesma tabela dos títulos ══════════════════════════════════════════
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_origem_check
  check (origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida', 'avulso', 'conta_fixa'));
alter table public.financeiro_titulos
  add column if not exists descricao text,
  add column if not exists categoria_id uuid references public.centro_custo_categorias(id) on delete set null,
  add column if not exists competencia date,
  add column if not exists rateio jsonb,
  add column if not exists referente_tipo text,
  add column if not exists referente_id text,
  add column if not exists referente_descricao text,
  add column if not exists conta_fixa_id uuid references public.financeiro_contas_fixas(id) on delete restrict,
  add column if not exists valor_a_confirmar boolean not null default false,
  add column if not exists anexo text,
  add column if not exists anexo_nome text,
  add column if not exists criado_por_id uuid references public.auth_usuarios(id) on delete set null;
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_avulso_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_avulso_check
  check (origem not in ('avulso', 'conta_fixa') or (descricao is not null and competencia is not null and rateio is not null));
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_conta_fixa_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_conta_fixa_check check ((origem = 'conta_fixa') = (conta_fixa_id is not null));
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_referente_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_referente_check check (referente_tipo is null or referente_tipo in ('op', 'os', 'pv', 'licitacao'));
create index if not exists financeiro_titulos_conta_fixa_idx on public.financeiro_titulos (conta_fixa_id) where conta_fixa_id is not null;
create index if not exists financeiro_titulos_avulso_aberto_idx on public.financeiro_titulos (competencia) where origem in ('avulso', 'conta_fixa') and situacao = 'aberto';

-- ═══ A despesa do centro que nasce da baixa ═══════════════════════════════════════════════
alter table public.centro_custo_despesas add column if not exists titulo_id uuid references public.financeiro_titulos(id) on delete restrict;
create index if not exists centro_custo_despesas_titulo_idx on public.centro_custo_despesas (titulo_id) where titulo_id is not null;

-- ═══ Ajudantes (internos) ═════════════════════════════════════════════════════════════════
-- Divide o valor entre as partes do rateio, em centavos: cada parte leva o seu percentual (para baixo) e a SOBRA vai para a de maior percentual (a primeira, se
-- empatar). É a MESMA conta do `ratearValor` da tela dos centros (CentroCustoLancamento.tsx) e de `partesDoRateio` (ContasAPagarAvulso.ts).
create or replace function public.financeiro_rateio_partes(p_rateio jsonb, p_valor numeric)
returns table (centro_custo_id uuid, percentual numeric, valor numeric)
language plpgsql
immutable
set search_path to 'public', 'pg_temp'
as $$
declare
  v_cent bigint := round(coalesce(p_valor, 0) * 100);
  v_ids uuid[] := '{}'; v_pcts numeric[] := '{}'; v_bases bigint[] := '{}';
  v_maior int := 1; v_pmax numeric := -1; v_soma bigint := 0; i int := 0; r jsonb; v_p numeric;
begin
  for r in select x from jsonb_array_elements(coalesce(p_rateio, '[]'::jsonb)) x loop
    i := i + 1;
    v_p := (r ->> 'percentual')::numeric;
    v_ids := v_ids || (r ->> 'centro_custo_id')::uuid;
    v_pcts := v_pcts || v_p;
    v_bases := v_bases || floor(v_cent * v_p / 100 + 0.000000001)::bigint;
    v_soma := v_soma + floor(v_cent * v_p / 100 + 0.000000001)::bigint;
    if v_p > v_pmax then v_pmax := v_p; v_maior := i; end if;
  end loop;
  if i = 0 then return; end if;
  v_bases[v_maior] := v_bases[v_maior] + (v_cent - v_soma);
  for i in 1 .. array_length(v_ids, 1) loop
    centro_custo_id := v_ids[i]; percentual := v_pcts[i]; valor := round(v_bases[i]::numeric / 100, 2);   -- em centavos (sem isto saía 20.0100000000000000)
    return next;
  end loop;
end;
$$;
revoke all on function public.financeiro_rateio_partes(jsonb, numeric) from public, anon, authenticated;

-- Confere o rateio que veio da tela e devolve o rateio limpo ([{centro_custo_id, percentual}]). Centro: ativo, que recebe lançamento e dentro da vigência.
create or replace function public.financeiro_rateio_validar(p jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  r jsonb; v_id uuid; v_p numeric; v_soma numeric := 0; v_ids uuid[] := '{}'; v_saida jsonb := '[]'::jsonb; c record;
begin
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) = 0 then
    raise exception 'Escolha o centro de custo (um, ou vários em porcentagem).' using errcode = 'CP101';
  end if;
  if jsonb_array_length(p) > 10 then
    raise exception 'No máximo 10 centros de custo no rateio.' using errcode = 'CP102';
  end if;
  for r in select x from jsonb_array_elements(p) x loop
    begin
      v_id := (r ->> 'centro_custo_id')::uuid;
      v_p := (r ->> 'percentual')::numeric;
    exception when others then v_id := null; v_p := null;
    end;
    if v_id is null then raise exception 'Escolha o centro de custo de cada parte do rateio.' using errcode = 'CP103'; end if;
    if v_id = any (v_ids) then raise exception 'O mesmo centro de custo aparece duas vezes no rateio.' using errcode = 'CP104'; end if;
    if v_p is null or v_p <= 0 or v_p > 100 or v_p <> round(v_p, 3) then
      raise exception 'Informe o percentual de cada parte (maior que zero, até três casas).' using errcode = 'CP105';
    end if;
    select * into c from public.centros_custo cc where cc.id = v_id;
    if not found or c.ativo is false or c.recebe_lancamento is false
       or (c.vigencia_inicio is not null and c.vigencia_inicio > v_hoje) or (c.vigencia_fim is not null and c.vigencia_fim < v_hoje) then
      raise exception 'O centro de custo % não recebe lançamento (inativo, só agrupa ou fora da vigência). Escolha outro.', coalesce(c.codigo, 'escolhido') using errcode = 'CP106';
    end if;
    v_ids := v_ids || v_id;
    v_soma := v_soma + v_p;
    v_saida := v_saida || jsonb_build_array(jsonb_build_object('centro_custo_id', v_id, 'percentual', v_p));
  end loop;
  if abs(v_soma - 100) > 0.0005 then
    raise exception 'Os percentuais somam % (precisam somar 100%%).', replace(trim(to_char(v_soma, 'FM999990.999')), '.', ',') || '%' using errcode = 'CP107';
  end if;
  return v_saida;
end;
$$;
revoke all on function public.financeiro_rateio_validar(jsonb) from public, anon, authenticated;

-- O mês dos centros de custo está fechado (e não foi reaberto)?
create or replace function public.centro_custo_mes_fechado(p_mes date)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_mes is not null and exists (
    select 1 from public.centro_custo_fechamentos f
     where f.ano = extract(year from p_mes)::int and f.mes = extract(month from p_mes)::int and f.reaberto_em is null);
$$;
revoke all on function public.centro_custo_mes_fechado(date) from public, anon, authenticated;

-- ═══ Guarda do título avulso (antes de gravar) ════════════════════════════════════════════
create or replace function public.financeiro_titulos_avulso_guarda()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if new.origem not in ('avulso', 'conta_fixa') then return new; end if;
  if tg_op = 'INSERT' then
    if public.centro_custo_mes_fechado(new.competencia) then
      raise exception 'O mês %/% dos centros de custo está fechado: não se lança conta nele (só o Admin reabre o mês).',
        lpad(extract(month from new.competencia)::text, 2, '0'), extract(year from new.competencia) using errcode = 'CP130';
    end if;
    return new;
  end if;
  -- a conta de valor que muda nasce com o valor do mês anterior: não se programa antes de confirmar o valor da conta que chegou
  if new.valor_a_confirmar and new.programado_para is not null and old.programado_para is null then
    raise exception 'Confirme o valor desta conta antes de programar o pagamento (ela nasceu com o valor do último mês).' using errcode = 'CP131';
  end if;
  if (new.situacao = 'cancelado') is distinct from (old.situacao = 'cancelado') or new.valor <> old.valor
     or new.rateio is distinct from old.rateio or new.competencia is distinct from old.competencia then
    if public.centro_custo_mes_fechado(old.competencia) or public.centro_custo_mes_fechado(new.competencia) then
      raise exception 'O mês dos centros de custo desta conta está fechado: não se muda o valor, o rateio ou a competência, nem se cancela ou reabre (só o Admin reabre o mês).'
        using errcode = 'CP130';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.financeiro_titulos_avulso_guarda() from public, anon, authenticated;
drop trigger if exists financeiro_titulos_avulso_guarda on public.financeiro_titulos;
create trigger financeiro_titulos_avulso_guarda before insert or update on public.financeiro_titulos
  for each row execute function public.financeiro_titulos_avulso_guarda();

-- ═══ A baixa vira a despesa do centro (e o estorno a desfaz) ══════════════════════════════
create or replace function public.financeiro_titulos_despesa_da_baixa()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_nome text; v_email text; v_n int;
begin
  if new.origem not in ('avulso', 'conta_fixa') then return null; end if;
  if new.situacao = 'pago' and old.situacao is distinct from 'pago' then
    select u.nome, u.email into v_nome, v_email from public.auth_usuarios u where u.id = new.baixa_por_id;
    v_n := jsonb_array_length(coalesce(new.rateio, '[]'::jsonb));
    perform set_config('acn.despesa_do_titulo', '1', true);
    insert into public.centro_custo_despesas (centro_custo_id, valor, descricao, data, criado_por, criado_por_nome, parcelado, categoria_id, fornecedor,
                                              competencia, rateio_grupo_id, rateio_percentual, empresa, titulo_id)
    select pt.centro_custo_id, pt.valor, left(new.descricao, 200) || ' (' || new.numero || ')', new.pago_em, coalesce(v_email, 'contas-a-pagar'),
           coalesce(v_nome, 'Contas a pagar'), false, new.categoria_id, new.credor_nome, new.competencia,
           case when v_n > 1 then new.id end, case when v_n > 1 then pt.percentual end, new.empresa, new.id
      from public.financeiro_rateio_partes(new.rateio, new.valor_pago) pt
     where pt.valor > 0;
    perform set_config('acn.despesa_do_titulo', '', true);
  elsif old.situacao = 'pago' and new.situacao is distinct from 'pago' then
    perform set_config('acn.despesa_do_titulo', '1', true);
    delete from public.centro_custo_despesas d where d.titulo_id = new.id;
    perform set_config('acn.despesa_do_titulo', '', true);
  end if;
  return null;
end;
$$;
revoke all on function public.financeiro_titulos_despesa_da_baixa() from public, anon, authenticated;
drop trigger if exists financeiro_titulos_despesa_da_baixa on public.financeiro_titulos;
create trigger financeiro_titulos_despesa_da_baixa after update of situacao on public.financeiro_titulos
  for each row execute function public.financeiro_titulos_despesa_da_baixa();

-- A despesa que veio de uma conta a pagar só muda pela conta a pagar (a tela do centro edita e apaga despesa direto na tabela).
create or replace function public.centro_custo_despesa_do_titulo_guarda()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if coalesce(current_setting('acn.despesa_do_titulo', true), '') = '1' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if tg_op in ('UPDATE', 'DELETE') and old.titulo_id is not null then
    raise exception 'Esta despesa veio do pagamento de uma conta a pagar: para mudar, estorne a baixa do título em Financeiro › Contas a pagar.' using errcode = 'CP121';
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.titulo_id is not null then
    raise exception 'A despesa de uma conta a pagar nasce sozinha, no pagamento do título.' using errcode = 'CP120';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke all on function public.centro_custo_despesa_do_titulo_guarda() from public, anon, authenticated;
drop trigger if exists centro_custo_despesa_do_titulo_guarda on public.centro_custo_despesas;
create trigger centro_custo_despesa_do_titulo_guarda before insert or update or delete on public.centro_custo_despesas
  for each row execute function public.centro_custo_despesa_do_titulo_guarda();

-- ═══ Lançar e editar o título avulso ══════════════════════════════════════════════════════
-- p = { acao: 'lancar' | 'editar', id?, atualizado_em?, empresa, credor_nome, credor_doc?, fornecedor_id?, descricao, categoria_id?, valor, vencimento, competencia,
--       rateio: [{centro_custo_id, percentual}], referente_tipo?, referente_id?, referente_descricao?, anexo?, anexo_nome?, parcelas? (lançar, 1..36), motivo? }
create or replace function public.financeiro_titulo_avulso_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  fmt constant text := 'DD/MM/YYYY';
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_agora timestamptz := clock_timestamp();
  v_acao text := coalesce(p ->> 'acao', '');
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_ator uuid; v_nome text;
  v_id uuid; v_carimbo timestamptz; t public.financeiro_titulos%rowtype;
  v_empresa text; v_credor text; v_doc text; v_forn uuid; v_desc text; v_cat uuid; v_valor numeric; v_venc date; v_comp date; v_rateio jsonb;
  v_ref_tipo text; v_ref_id text; v_ref_desc text; v_anexo text; v_anexo_nome text; v_n int; v_chave text;
  v_cent bigint; v_cada bigint; i int; v_ids uuid[] := '{}'; v_nums text[] := '{}'; v_novo uuid; v_num text; v_mud text[] := '{}'; v_texto text;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CP001';
  end if;
  if v_acao not in ('lancar', 'editar') then
    raise exception 'Faltou dizer o que fazer com a conta. Atualize a tela e tente de novo.' using errcode = 'CP002';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor real, não o do "Ver como"
  v_nome := coalesce(v_nome, 'Usuário');

  -- ── os campos (os mesmos no lançar e no editar) ──
  v_empresa := nullif(btrim(coalesce(p ->> 'empresa', '')), '');
  v_credor := nullif(btrim(coalesce(p ->> 'credor_nome', '')), '');
  v_doc := nullif(regexp_replace(coalesce(p ->> 'credor_doc', ''), '\D', '', 'g'), '');
  v_desc := nullif(btrim(coalesce(p ->> 'descricao', '')), '');
  v_ref_tipo := nullif(btrim(coalesce(p ->> 'referente_tipo', '')), '');
  v_ref_id := nullif(btrim(coalesce(p ->> 'referente_id', '')), '');
  v_ref_desc := nullif(btrim(coalesce(p ->> 'referente_descricao', '')), '');
  v_anexo := nullif(btrim(coalesce(p ->> 'anexo', '')), '');
  v_anexo_nome := nullif(btrim(coalesce(p ->> 'anexo_nome', '')), '');
  begin
    v_forn := nullif(p ->> 'fornecedor_id', '')::uuid;
    v_cat := nullif(p ->> 'categoria_id', '')::uuid;
    v_valor := nullif(p ->> 'valor', '')::numeric;
    v_venc := nullif(p ->> 'vencimento', '')::date;
    v_comp := date_trunc('month', nullif(p ->> 'competencia', '')::date)::date;
    v_n := coalesce(nullif(p ->> 'parcelas', '')::int, 1);
  exception when others then
    raise exception 'Algum campo chegou num formato que não se lê (valor, datas ou parcelas). Confira e tente de novo.' using errcode = 'CP110';
  end;
  if v_empresa is null or not exists (select 1 from public.fiscal_emitentes e where e.codigo = v_empresa) then
    raise exception 'Escolha a empresa que paga a conta (ACN ou DETECH).' using errcode = 'CP111';
  end if;
  if v_credor is null or length(v_credor) < 2 then raise exception 'Informe a quem se paga (o credor).' using errcode = 'CP112'; end if;
  if v_doc is not null and length(v_doc) not in (11, 14) then
    raise exception 'O CPF tem 11 dígitos e o CNPJ, 14. Confira ou deixe em branco.' using errcode = 'CP113';
  end if;
  if v_forn is not null and not exists (select 1 from public.compras_fornecedores f where f.id = v_forn) then
    raise exception 'O fornecedor escolhido não está mais no cadastro. Escolha de novo.' using errcode = 'CP114';
  end if;
  if v_desc is null or length(v_desc) < 3 then raise exception 'Descreva a conta (3 letras ou mais): aluguel de dezembro, DAS, tarifa…' using errcode = 'CP115'; end if;
  if v_cat is not null and not exists (select 1 from public.centro_custo_categorias c where c.id = v_cat) then
    raise exception 'A categoria escolhida não existe mais. Escolha de novo.' using errcode = 'CP116';
  end if;
  if v_valor is null or v_valor <= 0 or v_valor <> round(v_valor, 2) or v_valor > 99999999 then
    raise exception 'Informe o valor da conta (maior que zero, com até dois centavos).' using errcode = 'CP117';
  end if;
  if v_venc is null or v_venc < date '2026-12-01' or v_venc > v_hoje + 1830 then
    raise exception 'O vencimento vai de 01/12/2026 (antes, quem pagava era o Focco) até 5 anos à frente.' using errcode = 'CP118';
  end if;
  if v_comp is null or v_comp < date '2020-01-01' or v_comp > (v_hoje + 1830) then
    raise exception 'Informe o mês de competência (o mês a que a conta pertence).' using errcode = 'CP119';
  end if;
  if (v_ref_tipo is null) <> (v_ref_id is null) or (v_ref_tipo is not null and v_ref_tipo not in ('op', 'os', 'pv', 'licitacao')) then
    raise exception 'O "referente a" é uma OP, uma OS, um PV ou uma licitação escolhida da lista.' using errcode = 'CP122';
  end if;
  if v_anexo is not null and v_anexo not like 'privado:contas-a-pagar/%' then
    raise exception 'O arquivo anexado não é da pasta das contas a pagar. Anexe de novo.' using errcode = 'CP123';
  end if;
  v_rateio := public.financeiro_rateio_validar(p -> 'rateio');

  if v_acao = 'lancar' then
    if v_n < 1 or v_n > 36 then raise exception 'As parcelas vão de 1 a 36.' using errcode = 'CP124'; end if;
    if (v_venc + make_interval(months => v_n - 1))::date > v_hoje + 1830 then
      raise exception 'A última parcela passaria de 5 anos à frente. Diminua as parcelas.' using errcode = 'CP125';
    end if;
    v_chave := 'avulso:' || gen_random_uuid()::text;
    v_cent := round(v_valor * 100);
    if v_cent < v_n then raise exception 'O valor é pequeno demais para tantas parcelas.' using errcode = 'CP126'; end if;
    v_cada := floor(v_cent::numeric / v_n);
    for i in 1 .. v_n loop
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, fornecedor_id, credor_nome, credor_doc, vencimento, vencimento_original, valor,
                                             descricao, categoria_id, competencia, rateio, referente_tipo, referente_id, referente_descricao, anexo, anexo_nome, criado_por_id, historico)
      values (v_empresa, 'avulso', v_chave, case when v_n > 1 then i else 0 end, case when v_n > 1 then v_n end, v_forn, v_credor, v_doc,
              (v_venc + make_interval(months => i - 1))::date, (v_venc + make_interval(months => i - 1))::date,
              (case when i = v_n then v_cent - v_cada * (v_n - 1) else v_cada end)::numeric / 100,
              v_desc, v_cat, (v_comp + make_interval(months => i - 1))::date, v_rateio, v_ref_tipo, v_ref_id, v_ref_desc, v_anexo, coalesce(v_anexo_nome, case when v_anexo is not null then 'anexo' end), v_ator,
              jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'lancado',
                'texto', 'Conta lançada à mão' || case when v_n > 1 then ' (parcela ' || i || ' de ' || v_n || ')' else '' end || '.')))
      returning id, numero into v_novo, v_num;
      v_ids := v_ids || v_novo; v_nums := v_nums || v_num;
    end loop;
    return jsonb_build_object('ok', true, 'ids', to_jsonb(v_ids), 'numeros', to_jsonb(v_nums));
  end if;

  -- ── editar ──
  begin
    v_id := nullif(p ->> 'id', '')::uuid;
    v_carimbo := nullif(p ->> 'atualizado_em', '')::timestamptz;
  exception when others then v_id := null;
  end;
  if v_id is null then raise exception 'Faltou o título. Atualize a tela e tente de novo.' using errcode = 'CP002'; end if;
  select * into t from public.financeiro_titulos where id = v_id for update;
  if not found then raise exception 'Não encontrei este título. Atualize a tela.' using errcode = 'CP003'; end if;
  if v_carimbo is null or t.atualizado_em <> v_carimbo then
    raise exception 'Este título mudou depois que você o abriu (outra pessoa, ou o sistema). Leia de novo e confira.' using errcode = 'CP004';
  end if;
  if t.origem not in ('avulso', 'conta_fixa') then
    raise exception 'Só se edita aqui a conta lançada à mão ou de conta fixa; o título de nota segue a nota.' using errcode = 'CP140';
  end if;
  if t.situacao <> 'aberto' then raise exception 'Só se edita conta em aberto.' using errcode = 'CP141'; end if;
  if t.programado_para is not null then
    raise exception 'Esta conta está programada para pagamento: tire da programação antes de editar.' using errcode = 'CP142';
  end if;
  if not t.valor_a_confirmar and v_valor <> t.valor and length(v_motivo) < 5 then
    raise exception 'Diga o motivo de mudar um valor que já estava certo (5 letras ou mais).' using errcode = 'CP143';
  end if;
  if v_venc <> t.vencimento and length(v_motivo) < 5 then
    raise exception 'Diga o motivo de mudar o vencimento (5 letras ou mais).' using errcode = 'CP143';
  end if;
  if t.empresa <> v_empresa then v_mud := v_mud || 'empresa (' || t.empresa || ' → ' || v_empresa || ')'; end if;
  if t.credor_nome is distinct from v_credor or t.credor_doc is distinct from v_doc or t.fornecedor_id is distinct from v_forn then v_mud := v_mud || 'credor'::text; end if;
  if t.descricao is distinct from v_desc then v_mud := v_mud || 'descrição'::text; end if;
  if t.categoria_id is distinct from v_cat then v_mud := v_mud || 'categoria'::text; end if;
  if t.valor_a_confirmar then
    v_mud := v_mud || ('valor confirmado: ' || public.financeiro_reais(v_valor) || case when v_valor <> t.valor then ' (nasceu com ' || public.financeiro_reais(t.valor) || ')' else '' end);
  elsif v_valor <> t.valor then
    v_mud := v_mud || ('valor de ' || public.financeiro_reais(t.valor) || ' para ' || public.financeiro_reais(v_valor));
  end if;
  if v_venc <> t.vencimento then v_mud := v_mud || ('vencimento de ' || to_char(t.vencimento, fmt) || ' para ' || to_char(v_venc, fmt)); end if;
  if t.competencia is distinct from v_comp then v_mud := v_mud || ('competência ' || to_char(v_comp, 'MM/YYYY')); end if;
  if t.rateio is distinct from v_rateio then v_mud := v_mud || 'centro de custo'::text; end if;
  if t.referente_tipo is distinct from v_ref_tipo or t.referente_id is distinct from v_ref_id then v_mud := v_mud || 'referente a'::text; end if;
  if t.anexo is distinct from v_anexo then v_mud := v_mud || 'anexo'::text; end if;
  if cardinality(v_mud) = 0 then
    raise exception 'Nada mudou.' using errcode = 'CP144';
  end if;
  v_texto := 'Conta editada: ' || array_to_string(v_mud, '; ') || '.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end;
  update public.financeiro_titulos
     set empresa = v_empresa, credor_nome = v_credor, credor_doc = v_doc, fornecedor_id = v_forn, descricao = v_desc, categoria_id = v_cat, valor = v_valor,
         valor_a_confirmar = false, vencimento = v_venc, competencia = v_comp, rateio = v_rateio, referente_tipo = v_ref_tipo, referente_id = v_ref_id,
         referente_descricao = case when v_ref_tipo is null then null else v_ref_desc end, anexo = v_anexo,
         anexo_nome = case when v_anexo is null then null else coalesce(v_anexo_nome, t.anexo_nome, 'anexo') end,
         ajustado_em = v_agora, ajustado_por_id = v_ator, atualizado_em = v_agora,
         historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'editado', 'texto', v_texto))
   where id = t.id;
  return jsonb_build_object('ok', true, 'ids', to_jsonb(array[t.id]), 'numeros', to_jsonb(array[t.numero]),
    'atualizado_em', (select x.atualizado_em from public.financeiro_titulos x where x.id = t.id));
end;
$$;
revoke all on function public.financeiro_titulo_avulso_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_titulo_avulso_gravar(jsonb) to authenticated;

-- ═══ Gerar os títulos do mês das contas fixas (interna; rotina diária) ═══════════════════
create or replace function public.financeiro_contas_fixas_gerar(p_mes date default null, p_conta uuid default null)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_mes date := date_trunc('month', coalesce(p_mes, v_hoje))::date;
  c record; v_venc date; v_valor numeric; v_ult int; v_chave text; v_n int := 0;
begin
  if public.centro_custo_mes_fechado(v_mes) then return 0; end if;   -- mês fechado: nada nasce nele
  v_ult := extract(day from (v_mes + interval '1 month' - interval '1 day'))::int;
  for c in select * from public.financeiro_contas_fixas f
            where f.ativo and f.inicio <= v_mes and (f.fim is null or f.fim >= v_mes) and (p_conta is null or f.id = p_conta)
            order by f.numero for update loop
    v_chave := 'fixa:' || c.id::text || ':' || to_char(v_mes, 'YYYY-MM');
    -- um título por conta e por mês, nunca de novo: o que uma pessoa cancelou não volta
    continue when exists (select 1 from public.financeiro_titulos t where t.chave = v_chave);
    v_venc := v_mes + (least(c.dia_vencimento, v_ult) - 1);
    continue when v_venc < date '2026-12-01';
    v_valor := c.valor;
    if c.valor_muda then
      select t.valor into v_valor from public.financeiro_titulos t
       where t.conta_fixa_id = c.id and t.situacao <> 'cancelado' and not t.valor_a_confirmar
       order by t.competencia desc, t.criado_em desc limit 1;
      v_valor := coalesce(v_valor, c.valor);
    end if;
    insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, fornecedor_id, credor_nome, credor_doc, vencimento, vencimento_original, valor, descricao,
                                           categoria_id, competencia, rateio, referente_tipo, referente_id, referente_descricao, conta_fixa_id, valor_a_confirmar, historico)
    values (c.empresa, 'conta_fixa', v_chave, 0, c.fornecedor_id, c.credor_nome, c.credor_doc, v_venc, v_venc, v_valor,
            c.descricao || ' — ' || to_char(v_mes, 'MM/YYYY'), c.categoria_id, v_mes, c.rateio, c.referente_tipo, c.referente_id, c.referente_descricao, c.id, c.valor_muda,
            jsonb_build_array(jsonb_build_object('em', clock_timestamp(), 'por', 'Sistema', 'acao', 'gerado',
              'texto', 'Gerado pela conta fixa ' || c.numero || ' para ' || to_char(v_mes, 'MM/YYYY')
                || case when c.valor_muda then ', com o último valor confirmado (' || public.financeiro_reais(v_valor) || '): confirme o valor da conta que chegou' else '' end || '.')));
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;
revoke all on function public.financeiro_contas_fixas_gerar(date, uuid) from public, anon, authenticated;

-- ═══ Criar, editar, desativar e reativar a conta fixa ═════════════════════════════════════
-- p = { acao: 'criar' | 'editar' | 'desativar' | 'reativar', id?, atualizado_em?, descricao, empresa, credor_nome, credor_doc?, fornecedor_id?, valor, valor_muda,
--       dia_vencimento, inicio, fim?, rateio, categoria_id?, referente_tipo?, referente_id?, referente_descricao?, motivo? }
create or replace function public.financeiro_conta_fixa_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_agora timestamptz := clock_timestamp();
  v_acao text := coalesce(p ->> 'acao', '');
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_ator uuid; v_nome text; v_id uuid; v_carimbo timestamptz; c public.financeiro_contas_fixas%rowtype;
  v_desc text; v_empresa text; v_credor text; v_doc text; v_forn uuid; v_valor numeric; v_muda boolean; v_dia int; v_ini date; v_fim date; v_rateio jsonb; v_cat uuid;
  v_ref_tipo text; v_ref_id text; v_ref_desc text; v_gerados int := 0; v_texto text; v_num text;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CP001';
  end if;
  if v_acao not in ('criar', 'editar', 'desativar', 'reativar') then
    raise exception 'Faltou dizer o que fazer com a conta fixa. Atualize a tela e tente de novo.' using errcode = 'CP002';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');

  if v_acao <> 'criar' then
    begin
      v_id := nullif(p ->> 'id', '')::uuid;
      v_carimbo := nullif(p ->> 'atualizado_em', '')::timestamptz;
    exception when others then v_id := null;
    end;
    if v_id is null then raise exception 'Faltou a conta fixa. Atualize a tela e tente de novo.' using errcode = 'CP002'; end if;
    select * into c from public.financeiro_contas_fixas where id = v_id for update;
    if not found then raise exception 'Não encontrei esta conta fixa. Atualize a tela.' using errcode = 'CP003'; end if;
    if v_carimbo is null or c.atualizado_em <> v_carimbo then
      raise exception 'Esta conta fixa mudou depois que você a abriu. Leia de novo e confira.' using errcode = 'CP004';
    end if;
  end if;

  if v_acao = 'desativar' then
    if not c.ativo then raise exception 'Esta conta fixa já está desativada.' using errcode = 'CP150'; end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de desativar (5 letras ou mais).' using errcode = 'CP151'; end if;
    update public.financeiro_contas_fixas
       set ativo = false, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'desativada',
             'texto', 'Desativada (os títulos já gerados continuam; nenhum novo nasce). Motivo: ' || v_motivo))
     where id = c.id;
    return jsonb_build_object('ok', true, 'id', c.id, 'numero', c.numero, 'gerados', 0);
  end if;
  if v_acao = 'reativar' then
    if c.ativo then raise exception 'Esta conta fixa já está ativa.' using errcode = 'CP150'; end if;
    update public.financeiro_contas_fixas
       set ativo = true, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'reativada',
             'texto', 'Reativada.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = c.id;
    v_gerados := public.financeiro_contas_fixas_gerar(null, c.id);
    return jsonb_build_object('ok', true, 'id', c.id, 'numero', c.numero, 'gerados', v_gerados);
  end if;

  -- ── criar e editar: os campos ──
  v_desc := nullif(btrim(coalesce(p ->> 'descricao', '')), '');
  v_empresa := nullif(btrim(coalesce(p ->> 'empresa', '')), '');
  v_credor := nullif(btrim(coalesce(p ->> 'credor_nome', '')), '');
  v_doc := nullif(regexp_replace(coalesce(p ->> 'credor_doc', ''), '\D', '', 'g'), '');
  v_ref_tipo := nullif(btrim(coalesce(p ->> 'referente_tipo', '')), '');
  v_ref_id := nullif(btrim(coalesce(p ->> 'referente_id', '')), '');
  v_ref_desc := nullif(btrim(coalesce(p ->> 'referente_descricao', '')), '');
  v_muda := coalesce((p ->> 'valor_muda')::boolean, false);
  begin
    v_forn := nullif(p ->> 'fornecedor_id', '')::uuid;
    v_cat := nullif(p ->> 'categoria_id', '')::uuid;
    v_valor := nullif(p ->> 'valor', '')::numeric;
    v_dia := nullif(p ->> 'dia_vencimento', '')::int;
    v_ini := date_trunc('month', nullif(p ->> 'inicio', '')::date)::date;
    v_fim := date_trunc('month', nullif(p ->> 'fim', '')::date)::date;
  exception when others then
    raise exception 'Algum campo chegou num formato que não se lê (valor, dia ou meses). Confira e tente de novo.' using errcode = 'CP110';
  end;
  if v_desc is null or length(v_desc) < 3 then raise exception 'Descreva a conta fixa (3 letras ou mais): aluguel, internet, contador…' using errcode = 'CP115'; end if;
  if v_empresa is null or not exists (select 1 from public.fiscal_emitentes e where e.codigo = v_empresa) then
    raise exception 'Escolha a empresa que paga a conta (ACN ou DETECH).' using errcode = 'CP111';
  end if;
  if v_credor is null or length(v_credor) < 2 then raise exception 'Informe a quem se paga (o credor).' using errcode = 'CP112'; end if;
  if v_doc is not null and length(v_doc) not in (11, 14) then raise exception 'O CPF tem 11 dígitos e o CNPJ, 14. Confira ou deixe em branco.' using errcode = 'CP113'; end if;
  if v_forn is not null and not exists (select 1 from public.compras_fornecedores f where f.id = v_forn) then
    raise exception 'O fornecedor escolhido não está mais no cadastro. Escolha de novo.' using errcode = 'CP114';
  end if;
  if v_cat is not null and not exists (select 1 from public.centro_custo_categorias k where k.id = v_cat) then
    raise exception 'A categoria escolhida não existe mais. Escolha de novo.' using errcode = 'CP116';
  end if;
  if v_valor is null or v_valor <= 0 or v_valor <> round(v_valor, 2) or v_valor > 99999999 then
    raise exception 'Informe o valor da conta (maior que zero, com até dois centavos; na conta que muda, um valor de partida).' using errcode = 'CP117';
  end if;
  if v_dia is null or v_dia < 1 or v_dia > 31 then raise exception 'O dia do vencimento vai de 1 a 31 (31 num mês de 30 dias = o último dia).' using errcode = 'CP152'; end if;
  if v_ini is null or v_ini < date '2026-12-01' or v_ini > v_hoje + 1830 then
    raise exception 'O primeiro mês vai de 12/2026 até 5 anos à frente.' using errcode = 'CP153';
  end if;
  if v_fim is not null and v_fim < v_ini then raise exception 'O último mês não pode vir antes do primeiro.' using errcode = 'CP154'; end if;
  if (v_ref_tipo is null) <> (v_ref_id is null) or (v_ref_tipo is not null and v_ref_tipo not in ('op', 'os', 'pv', 'licitacao')) then
    raise exception 'O "referente a" é uma OP, uma OS, um PV ou uma licitação escolhida da lista.' using errcode = 'CP122';
  end if;
  v_rateio := public.financeiro_rateio_validar(p -> 'rateio');

  if v_acao = 'criar' then
    insert into public.financeiro_contas_fixas (descricao, empresa, credor_nome, credor_doc, fornecedor_id, valor, valor_muda, dia_vencimento, inicio, fim, rateio, categoria_id,
                                                referente_tipo, referente_id, referente_descricao, criado_por_id, historico)
    values (v_desc, v_empresa, v_credor, v_doc, v_forn, v_valor, v_muda, v_dia, v_ini, v_fim, v_rateio, v_cat, v_ref_tipo, v_ref_id, case when v_ref_tipo is null then null else v_ref_desc end, v_ator,
            jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criada', 'texto', 'Conta fixa criada.')))
    returning id, numero into v_id, v_num;
    v_gerados := public.financeiro_contas_fixas_gerar(null, v_id);
    return jsonb_build_object('ok', true, 'id', v_id, 'numero', v_num, 'gerados', v_gerados);
  end if;

  -- editar: vale para os próximos meses; o título já gerado se corrige nele
  v_texto := 'Conta fixa editada (vale para os próximos meses; o título já gerado se corrige nele).';
  update public.financeiro_contas_fixas
     set descricao = v_desc, empresa = v_empresa, credor_nome = v_credor, credor_doc = v_doc, fornecedor_id = v_forn, valor = v_valor, valor_muda = v_muda,
         dia_vencimento = v_dia, inicio = v_ini, fim = v_fim, rateio = v_rateio, categoria_id = v_cat, referente_tipo = v_ref_tipo, referente_id = v_ref_id,
         referente_descricao = case when v_ref_tipo is null then null else v_ref_desc end, atualizado_em = v_agora,
         historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'editada',
           'texto', v_texto || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
   where id = c.id;
  -- se o primeiro mês passou a ser o atual (ou antes), o título deste mês nasce agora
  v_gerados := public.financeiro_contas_fixas_gerar(null, c.id);
  return jsonb_build_object('ok', true, 'id', c.id, 'numero', c.numero, 'gerados', v_gerados);
end;
$$;
revoke all on function public.financeiro_conta_fixa_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_conta_fixa_gravar(jsonb) to authenticated;

-- ═══ A lista das contas fixas ═════════════════════════════════════════════════════════════
create or replace function public.financeiro_contas_fixas_ler()
returns jsonb
language plpgsql
stable
set search_path to 'public', 'pg_temp'
as $$
begin
  return jsonb_build_object(
    'hoje', (now() at time zone 'America/Sao_Paulo')::date,
    'contas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'numero', f.numero, 'descricao', f.descricao, 'empresa', f.empresa, 'credor_nome', coalesce(nullif(btrim(fo.nome), ''), f.credor_nome),
        'credor_doc', f.credor_doc, 'fornecedor_id', f.fornecedor_id, 'valor', f.valor, 'valor_muda', f.valor_muda, 'dia_vencimento', f.dia_vencimento,
        'inicio', f.inicio, 'fim', f.fim, 'categoria_id', f.categoria_id, 'categoria', k.nome, 'ativo', f.ativo,
        'referente_tipo', f.referente_tipo, 'referente_id', f.referente_id, 'referente_descricao', f.referente_descricao,
        'rateio', (select coalesce(jsonb_agg(jsonb_build_object('centro_custo_id', r ->> 'centro_custo_id', 'percentual', (r ->> 'percentual')::numeric,
                                                                'codigo', cc.codigo, 'nome', cc.nome)), '[]'::jsonb)
                     from jsonb_array_elements(f.rateio) r left join public.centros_custo cc on cc.id = (r ->> 'centro_custo_id')::uuid),
        'ultimo', (select jsonb_build_object('numero', t.numero, 'competencia', t.competencia, 'situacao', t.situacao, 'valor', t.valor, 'valor_a_confirmar', t.valor_a_confirmar)
                     from public.financeiro_titulos t where t.conta_fixa_id = f.id order by t.competencia desc, t.criado_em desc limit 1),
        'titulos', (select count(*) from public.financeiro_titulos t where t.conta_fixa_id = f.id),
        'criado_em', f.criado_em, 'criado_por', uc.nome, 'atualizado_em', f.atualizado_em, 'historico', f.historico
      ) order by f.ativo desc, f.descricao)
      from public.financeiro_contas_fixas f
      left join public.compras_fornecedores fo on fo.id = f.fornecedor_id
      left join public.centro_custo_categorias k on k.id = f.categoria_id
      left join public.auth_usuarios uc on uc.id = f.criado_por_id), '[]'::jsonb));
end;
$$;
revoke all on function public.financeiro_contas_fixas_ler() from public, anon;
grant execute on function public.financeiro_contas_fixas_ler() to authenticated;

-- ═══ O que está em aberto por centro (o comprometido do painel) ═══════════════════════════
create or replace function public.centro_custo_contas_a_pagar()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_valores boolean := (select public.pode_ver_valores());
begin
  if not (select public.tem_alguma_aba(array['financeiro', 'relatorios', 'compras'])) then
    raise exception 'Sem permissão para ver os centros de custo.' using errcode = 'CP001';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('titulo_id', t.id, 'numero', t.numero, 'descricao', t.descricao, 'credor', t.credor_nome, 'empresa', t.empresa,
             'centro_custo_id', pt.centro_custo_id, 'percentual', pt.percentual, 'competencia', t.competencia, 'vencimento', t.vencimento,
             'valor', case when v_valores then pt.valor end, 'valor_a_confirmar', t.valor_a_confirmar, 'origem', t.origem, 'categoria_id', t.categoria_id) order by t.vencimento, t.numero)
      from public.financeiro_titulos t
     cross join lateral public.financeiro_rateio_partes(t.rateio, t.valor) pt
     where t.origem in ('avulso', 'conta_fixa') and t.situacao = 'aberto'), '[]'::jsonb);
end;
$$;
revoke all on function public.centro_custo_contas_a_pagar() from public, anon;
grant execute on function public.centro_custo_contas_a_pagar() to authenticated;

-- ═══ A leitura dos títulos, com os campos do avulso ═══════════════════════════════════════
create or replace function public.financeiro_titulos_ler(p_ids uuid[] default null::uuid[])
returns jsonb
language plpgsql
stable
set search_path to 'public', 'pg_temp'
as $$
declare
  v_tr jsonb;
begin
  v_tr := public.financeiro_titulos_travas(array(
    select distinct t.chave from public.financeiro_titulos t
     where t.situacao = 'aberto' and (p_ids is null or t.id = any (p_ids))
       and exists (select 1 from public.compras_entregas_notas l where l.chave = t.chave and l.desligada_em is null)));
  return (
    select jsonb_build_object(
      'hoje', (now() at time zone 'America/Sao_Paulo')::date,
      'inicio', date '2026-12-01',
      'eu', public.financeiro_meu_poder(),
      'titulos', coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'numero', t.numero, 'empresa', t.empresa, 'origem', t.origem, 'chave', t.chave, 'parcela_n', t.parcela_n, 'parcela_numero', t.parcela_numero,
        'parcelas_total', t.parcelas_total, 'fornecedor_id', t.fornecedor_id, 'credor_nome', coalesce(nullif(btrim(f.nome), ''), t.credor_nome), 'credor_doc', t.credor_doc,
        'entre_empresas', t.entre_empresas, 'nota_numero', t.nota_numero, 'nota_serie', t.nota_serie, 'emissao_dia', t.emissao_dia, 'vencimento', t.vencimento,
        'vencimento_original', t.vencimento_original, 'vencimento_a_confirmar', t.vencimento_a_confirmar, 'valor', t.valor, 'situacao', t.situacao,
        'antes_do_inicio', t.antes_do_inicio, 'ajustado_em', t.ajustado_em, 'cancelado_em', t.cancelado_em, 'cancelado_motivo', t.cancelado_motivo,
        'cancelado_origem', t.cancelado_origem, 'criado_em', t.criado_em, 'atualizado_em', t.atualizado_em, 'tipo_nota', ti.tipo,
        'programado_para', t.programado_para, 'programado_conta_id', t.programado_conta_id, 'programado_conta', cp.apelido, 'programado_em', t.programado_em,
        'programado_por_id', t.programado_por_id, 'programado_por', up.nome,
        'aprovado_em', t.aprovado_em, 'aprovado_por', ua.nome, 'aprovado_limite', t.aprovado_limite
      ) || jsonb_build_object(   -- dividido em partes: uma chamada só aceita 100 argumentos (50 campos)
        'travado', coalesce(v_tr ? t.chave and t.situacao = 'aberto' and t.trava_liberada_assinatura is distinct from (v_tr -> t.chave ->> 'assinatura'), false),
        'trava', case when v_tr ? t.chave and t.situacao = 'aberto' then jsonb_build_object(
                   'linhas', v_tr -> t.chave -> 'linhas',
                   'liberada', t.trava_liberada_assinatura is not distinct from (v_tr -> t.chave ->> 'assinatura'),
                   'liberada_em', t.trava_liberada_em, 'liberada_por', ul.nome, 'liberada_motivo', t.trava_liberada_motivo) end,
        'pago_em', t.pago_em, 'pago_conta_id', t.pago_conta_id, 'pago_conta', cg.apelido, 'valor_pago', t.valor_pago, 'juros', t.juros, 'multa', t.multa, 'desconto', t.desconto,
        'comprovante', t.comprovante, 'comprovante_nome', t.comprovante_nome, 'baixa_em', t.baixa_em, 'baixa_por', ub.nome,
        'pedidos', coalesce((select jsonb_agg(distinct jsonb_build_object('id', pc.id, 'numero', pc.numero_pedido))
                               from public.compras_entregas_notas l join public.pcp_pedidos_compra pc on pc.id = l.pedido_id
                              where l.chave = t.chave and l.desligada_em is null), '[]'::jsonb),
        'historico', case when p_ids is null then null else t.historico end,
        'nota', case when p_ids is null then null else (
          select jsonb_build_object('emitente_nome', n.emitente_nome, 'natureza', n.natureza, 'emissao_dia', n.emissao_dia, 'so_pdf', n.so_pdf, 'valor_nf', v.valor_nf)
            from public.fiscal_entradas n left join public.fiscal_entradas_valores v on v.chave = n.chave where n.chave = t.chave) end
      ) || jsonb_build_object(   -- P3b (11/12/2026): a conta lançada à mão e a de conta fixa
        'descricao', t.descricao, 'categoria_id', t.categoria_id, 'categoria', cat.nome, 'competencia', t.competencia,
        'rateio', case when t.rateio is null then null else (
          select coalesce(jsonb_agg(jsonb_build_object('centro_custo_id', r ->> 'centro_custo_id', 'percentual', (r ->> 'percentual')::numeric, 'codigo', cc.codigo, 'nome', cc.nome)), '[]'::jsonb)
            from jsonb_array_elements(t.rateio) r left join public.centros_custo cc on cc.id = (r ->> 'centro_custo_id')::uuid) end,
        'referente_tipo', t.referente_tipo, 'referente_id', t.referente_id, 'referente_descricao', t.referente_descricao,
        'conta_fixa_id', t.conta_fixa_id, 'conta_fixa_numero', cf.numero, 'valor_a_confirmar', t.valor_a_confirmar,
        'anexo', t.anexo, 'anexo_nome', t.anexo_nome, 'criado_por', uc.nome
      ) order by t.vencimento, t.numero), '[]'::jsonb))
    from public.financeiro_titulos t
    left join public.fiscal_entradas_tipos ti on ti.chave = t.chave
    left join public.compras_fornecedores f on f.id = t.fornecedor_id
    left join public.contas_bancarias cp on cp.id = t.programado_conta_id
    left join public.contas_bancarias cg on cg.id = t.pago_conta_id
    left join public.auth_usuarios up on up.id = t.programado_por_id
    left join public.auth_usuarios ua on ua.id = t.aprovado_por_id
    left join public.auth_usuarios ul on ul.id = t.trava_liberada_por_id
    left join public.auth_usuarios ub on ub.id = t.baixa_por_id
    left join public.auth_usuarios uc on uc.id = t.criado_por_id
    left join public.centro_custo_categorias cat on cat.id = t.categoria_id
    left join public.financeiro_contas_fixas cf on cf.id = t.conta_fixa_id
    where p_ids is null or t.id = any (p_ids));
end;
$$;

-- ═══ O aviso de saldo do centro conta também as contas a pagar em aberto ═══════════════════
create or replace function public.centro_aviso_saldo(p_centro uuid, p_ano integer default null::integer, p_mes integer default null::integer)
returns jsonb
language plpgsql
stable security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_ano int := coalesce(p_ano, extract(year from v_hoje)::int);
  v_mes int := coalesce(p_mes, extract(month from v_hoje)::int);
  v_codigo text;
  o_mes numeric; o_ano numeric; u_mes numeric; u_ano numeric;
  f_mes text; f_ano text; pct_mes numeric; pct_ano numeric;
begin
  select c.codigo into v_codigo from public.centros_custo c where c.id = p_centro;
  if not found then return null; end if;
  with recursive contrib(id, trilha) as (
    select c.id, array[c.id] from public.centros_custo c where c.id = p_centro
    union all
    select f.id, k.trilha || f.id
      from contrib k
      join public.centros_custo p on p.id = k.id and p.orcamento_modo = 'soma_filhos'
      join public.centros_custo f on f.parent_id = p.id and f.ativo is not false and not (f.id = any (k.trilha))
  ), proprio as (
    select distinct on (o.centro_id, o.mes) o.centro_id, o.mes, o.valor
      from public.centros_custo_orcamento o
     where o.ano = v_ano and o.mes between 1 and 12
     order by o.centro_id, o.mes, o.id desc
  )
  select coalesce(sum(p.valor) filter (where p.mes = v_mes), 0), coalesce(sum(p.valor), 0)
    into o_mes, o_ano
    from proprio p
    join contrib k on k.id = p.centro_id
    join public.centros_custo c on c.id = k.id
   where c.orcamento_modo is distinct from 'soma_filhos';
  with recursive sub(id) as (
    select c.id from public.centros_custo c where c.id = p_centro
    union
    select c.id from public.centros_custo c join sub s on c.parent_id = s.id
  ), pago as (
    select f.pedido_id, sum(coalesce(fv.valor, 0)) as pago
      from public.pcp_pedidos_faturamento f
      left join public.pcp_pedidos_faturamento_valores fv on fv.faturamento_id = f.id
     where f.data_pagamento is not null
     group by f.pedido_id
  ), medido as (
    select d.despesa_pai_id, sum(coalesce(d.valor, 0)) as medido
      from public.centro_custo_despesas d
     where d.despesa_pai_id is not null
     group by d.despesa_pai_id
  ), itens as (
    select extract(month from x.dt)::int as mes,
           case when x.st in ('Aprovado', 'Comprado', 'Recebido') then round(x.pg, 2) else 0 end as realizado,
           case when x.st in ('Aprovado', 'Comprado', 'Recebido') then round(greatest(0, x.val - x.pg), 2) else 0 end as comprometido
      from (select p.status_compra as st,
                   (p.data_criacao at time zone 'America/Sao_Paulo')::date as dt,
                   coalesce(v.valor_compra, 0) as val,
                   coalesce(g.pago, 0) as pg
              from public.pcp_pedidos_compra p
              left join public.pcp_pedidos_compra_valores v on v.pedido_id = p.id
              left join pago g on g.pedido_id = p.id
             where p.centro_custo_id in (select id from sub)
               and p.status_compra is distinct from 'Descartada') x
     where extract(year from x.dt) = v_ano
    union all
    select extract(month from y.ref)::int,
           case when y.parcelado then 0 else round(coalesce(y.valor, 0), 2) end,
           case when y.parcelado then round(greatest(0, coalesce(y.valor_total_negociado, 0) - coalesce(m.medido, 0)), 2) else 0 end
      from (select d.id, d.parcelado, d.valor, d.valor_total_negociado, coalesce(d.competencia, d.data) as ref
              from public.centro_custo_despesas d
             where d.centro_custo_id in (select id from sub)) y
      left join medido m on m.despesa_pai_id = y.id
     where extract(year from y.ref) = v_ano
    union all
    -- P3b (11/12/2026): a conta a pagar lançada à mão ou de conta fixa, em aberto, é comprometido no mês da competência (paga, ela vira a despesa acima)
    select extract(month from t.competencia)::int, 0, pt.valor
      from public.financeiro_titulos t
     cross join lateral public.financeiro_rateio_partes(t.rateio, t.valor) pt
     where t.origem in ('avulso', 'conta_fixa') and t.situacao = 'aberto'
       and extract(year from t.competencia) = v_ano
       and pt.centro_custo_id in (select id from sub)
  )
  select coalesce(sum(realizado + comprometido) filter (where mes = v_mes), 0), coalesce(sum(realizado + comprometido), 0)
    into u_mes, u_ano
    from itens;
  o_mes := round(o_mes, 2); o_ano := round(o_ano, 2); u_mes := round(u_mes, 2); u_ano := round(u_ano, 2);
  f_mes := case when round(o_mes * 100) <= 0 then 'sem' when round(u_mes * 100) >= round(o_mes * 100) then 'estouro'
                when round(u_mes * 100) * 100 >= round(o_mes * 100) * 80 then 'atencao' else 'ok' end;
  f_ano := case when round(o_ano * 100) <= 0 then 'sem' when round(u_ano * 100) >= round(o_ano * 100) then 'estouro'
                when round(u_ano * 100) * 100 >= round(o_ano * 100) * 80 then 'atencao' else 'ok' end;
  pct_mes := case when f_mes in ('atencao', 'estouro') then floor(u_mes / o_mes * 1000 + 0.000000001) / 10 end;
  pct_ano := case when f_ano in ('atencao', 'estouro') then floor(u_ano / o_ano * 1000 + 0.000000001) / 10 end;
  return jsonb_build_object('codigo', v_codigo, 'ano', v_ano, 'mes', v_mes,
                            'faixa_mes', f_mes, 'pct_mes', pct_mes, 'faixa_ano', f_ano, 'pct_ano', pct_ano);
end
$$;

-- ═══ A rotina diária das contas fixas (6h de Brasília = 9h UTC) ════════════════════════════
-- Para desligar: select cron.unschedule('financeiro-contas-fixas');
select cron.unschedule('financeiro-contas-fixas') where exists (select 1 from cron.job where jobname = 'financeiro-contas-fixas');
select cron.schedule('financeiro-contas-fixas', '0 9 * * *', $cron$select public.financeiro_contas_fixas_gerar()$cron$);
