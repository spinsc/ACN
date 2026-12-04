-- Uma operação, dois CNPJ: o dono de cada documento de dinheiro (04/12/2026, pedido do Matheus; regra no CLAUDE.md, plano local MODULO_FISCAL/PLANO_DOIS_CNPJ.md).
--
-- O que esta migração prepara (TODAS as colunas novas nascem VAZIAS: nenhum dado existente é regravado; "vazio" = ninguém respondeu):
--   1. pcp_pedidos_compra.empresa            quem COMPRA (o comprador escolhe na janela "Confirmar compra")
--   2. terceiros_pagamentos.empresa          quem PAGA o prestador (o Financeiro diz ao programar ou ao pagar)
--   3. pcp_fretes.empresa                    a nossa empresa no frete (DERIVADA da OP, da OS ou do pedido de compra ligado; ninguém digita)
--   4. centro_custo_despesas.empresa e centro_custo_recorrencias.empresa   quem pagou a despesa (a despesa fixa leva a empresa para as despesas que gera)
--   5. viagens.verba_empresa                 quem libera a verba da viagem (o Financeiro diz ao liberar)
--   6. contas_bancarias (tabela nova)        cada conta com a empresa dona; conciliacao_extratos e conciliacao_lancamentos ganham conta_id
--   7. estoque_movimentos.empresa            de quem é o material do movimento (DERIVADA: saída ou devolução de OP = quem fatura a OP; entrada de compra = quem comprou).
--                                            O saldo, a reserva e as telas do Almoxarifado NÃO mudam: o estoque continua um só.
--   8. oples.faturamento_empresa_servico     a empresa da nota de SERVIÇO quando ela não é a mesma da nota de material (vazio = a mesma de faturamento_empresa)
--
-- Toda coluna de empresa aponta para o perfil único: references public.fiscal_emitentes(codigo) on update cascade.
-- Os dois gatilhos de derivação só rodam na INCLUSÃO, nunca travam a gravação (qualquer falha deixa a empresa vazia) e têm poder de dono para ler a OP e o pedido.
-- Compatível com o código que já está no ar: nada do que as telas atuais gravam ou leem muda de comportamento.

set local lock_timeout = '4s';

-- ── 1. Compras ─────────────────────────────────────────────────────────────────────────────────
alter table public.pcp_pedidos_compra add column if not exists empresa text references public.fiscal_emitentes(codigo) on update cascade;
comment on column public.pcp_pedidos_compra.empresa is 'Qual CNPJ compra (ACN ou DETECH). Escolhida pelo comprador ao confirmar a compra; vazia = pedido de antes de 04/12/2026 ou ainda não comprado.';

-- ── 2. Pagamentos de terceiros ─────────────────────────────────────────────────────────────────
alter table public.terceiros_pagamentos add column if not exists empresa text references public.fiscal_emitentes(codigo) on update cascade;
comment on column public.terceiros_pagamentos.empresa is 'Qual CNPJ paga o prestador. Dita pelo Financeiro ao programar ou ao pagar (função terceiros_pagamento_mover).';

-- ── 3. Fretes ──────────────────────────────────────────────────────────────────────────────────
alter table public.pcp_fretes add column if not exists empresa text references public.fiscal_emitentes(codigo) on update cascade;
comment on column public.pcp_fretes.empresa is 'A nossa empresa neste frete (quem contrata e para quem sai o CT-e). Derivada na inclusão: OP ou OS ligada, ou o pedido de compra.';

-- ── 4. Despesas dos centros de custo ───────────────────────────────────────────────────────────
alter table public.centro_custo_despesas add column if not exists empresa text references public.fiscal_emitentes(codigo) on update cascade;
alter table public.centro_custo_recorrencias add column if not exists empresa text references public.fiscal_emitentes(codigo) on update cascade;
comment on column public.centro_custo_despesas.empresa is 'Qual CNPJ pagou a despesa. O centro de custo é visão de gestão e pode cruzar as duas empresas; quem paga é do documento.';
comment on column public.centro_custo_recorrencias.empresa is 'Qual CNPJ paga a despesa fixa; as despesas geradas por ela herdam.';

-- ── 5. Viagens ─────────────────────────────────────────────────────────────────────────────────
alter table public.viagens add column if not exists verba_empresa text references public.fiscal_emitentes(codigo) on update cascade;
comment on column public.viagens.verba_empresa is 'Qual CNPJ libera a verba da viagem. Dita pelo Financeiro ao liberar a verba.';

-- ── 6. Contas bancárias ────────────────────────────────────────────────────────────────────────
create table if not exists public.contas_bancarias (
  id uuid primary key default gen_random_uuid(),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  apelido text not null check (btrim(apelido) <> ''),
  banco_codigo text check (banco_codigo is null or banco_codigo ~ '^[0-9]{3}$'),
  banco_nome text not null check (btrim(banco_nome) <> ''),
  agencia text,
  conta text,
  tipo text not null default 'corrente' check (tipo in ('corrente', 'poupanca', 'aplicacao', 'caixa', 'outra')),
  chave_pix text,
  observacao text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  criado_por_id uuid,
  atualizado_em timestamptz not null default now(),
  atualizado_por_id uuid
);
comment on table public.contas_bancarias is 'Contas bancárias da ACN e da DETECH (04/12/2026). Cada conta é de UM CNPJ: extrato, conciliação e borderô herdam a empresa da conta. Nada se apaga: desativa.';
create unique index if not exists contas_bancarias_apelido_key on public.contas_bancarias (lower(btrim(apelido)));
create unique index if not exists contas_bancarias_conta_key on public.contas_bancarias (empresa, coalesce(banco_codigo, lower(btrim(banco_nome))), coalesce(agencia, ''), coalesce(conta, ''));
alter table public.contas_bancarias enable row level security;
drop policy if exists etapa17_abas on public.contas_bancarias;
-- só o Financeiro (e o Admin) lê e grava: é a mesma regra das tabelas da conciliação
create policy etapa17_abas on public.contas_bancarias for all to authenticated
  using ((select public.tem_alguma_aba(array['financeiro']))) with check ((select public.tem_alguma_aba(array['financeiro'])));
-- o padrão do Supabase dá TODOS os direitos a quem entrou em tabela nova: tira tudo e devolve só ler, incluir e alterar (conta não se apaga, desativa)
revoke all on public.contas_bancarias from anon, public, authenticated;
grant select, insert, update on public.contas_bancarias to authenticated;

alter table public.conciliacao_extratos add column if not exists conta_id uuid references public.contas_bancarias(id);
alter table public.conciliacao_lancamentos add column if not exists conta_id uuid references public.contas_bancarias(id);
comment on column public.conciliacao_extratos.conta_id is 'A conta cadastrada (contas_bancarias) do extrato. O texto "conta" continua sendo gravado, com o apelido da conta, para o que já lia o texto.';

-- ── 7. Estoque: de quem é o material de cada movimento ────────────────────────────────────────
alter table public.estoque_movimentos add column if not exists empresa text references public.fiscal_emitentes(codigo) on update cascade;
comment on column public.estoque_movimentos.empresa is 'De qual CNPJ é o material deste movimento. Derivada na inclusão (OP = quem fatura; compra = quem comprou); vazia = não dá para saber (fabricação interna, contagem, saída avulsa, movimento antigo). O saldo continua um só.';

create or replace function public.estoque_movimento_empresa() returns trigger
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  if new.empresa is null and new.vinculo_id ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    begin
      if new.vinculo_tipo = 'op' then
        select public.empresa_codigo(o.faturamento_empresa) into new.empresa from public.oples o where o.id = new.vinculo_id::uuid;
      elsif new.vinculo_tipo = 'compra' then
        select p.empresa into new.empresa from public.pcp_pedidos_compra p where p.id = new.vinculo_id::uuid;
      end if;
    exception when others then new.empresa := null;   -- o dono do material nunca trava o estoque
    end;
  end if;
  return new;
end $$;
revoke all on function public.estoque_movimento_empresa() from public, anon, authenticated;
drop trigger if exists estoque_movimento_empresa on public.estoque_movimentos;
create trigger estoque_movimento_empresa before insert on public.estoque_movimentos for each row execute function public.estoque_movimento_empresa();

-- ── 3b. Frete: a empresa vem do que o frete está ligado ───────────────────────────────────────
create or replace function public.frete_empresa() returns trigger
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  if new.empresa is null then
    begin
      if new.vinculo_id is not null then
        select public.empresa_codigo(o.faturamento_empresa) into new.empresa from public.oples o where o.id = new.vinculo_id;
        if new.empresa is null then
          select public.empresa_codigo(s.empresa) into new.empresa from public.sac_ordens_servico s where s.id = new.vinculo_id;
        end if;
      end if;
      if new.empresa is null and new.pedido_compra_id is not null then
        select p.empresa into new.empresa from public.pcp_pedidos_compra p where p.id = new.pedido_compra_id;
      end if;
    exception when others then new.empresa := null;   -- a empresa do frete nunca trava o frete
    end;
  end if;
  return new;
end $$;
revoke all on function public.frete_empresa() from public, anon, authenticated;
drop trigger if exists frete_empresa on public.pcp_fretes;
create trigger frete_empresa before insert on public.pcp_fretes for each row execute function public.frete_empresa();

-- ── 8. OP: a nota de serviço pode ser de outra empresa ────────────────────────────────────────
alter table public.oples add column if not exists faturamento_empresa_servico text references public.fiscal_emitentes(codigo) on update cascade;
comment on column public.oples.faturamento_empresa_servico is 'A empresa da nota de SERVIÇO quando não é a mesma da nota de material (ex.: material pela ACN e serviço pela DETECH). Vazio = a mesma de faturamento_empresa.';

-- ── 2b. O Financeiro diz quem paga ao programar ou ao pagar ───────────────────────────────────
-- A função é a mesma de 02/12/2026, com a empresa. Compatível com a tela que já está no ar: a empresa só é EXIGIDA quando a tela manda a chave "empresa"
-- (a tela nova manda sempre; a antiga não manda e segue como era até a publicação).
create or replace function public.terceiros_pagamento_mover(p_id uuid, p_de text, p_para text, p_dados jsonb default '{}'::jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  a jsonb := public.terceiros_ator(); d jsonb := coalesce(p_dados, '{}'::jsonb); g public.terceiros_pagamentos%rowtype;
  v_motivo text := nullif(btrim(coalesce(d->>'motivo', '')), ''); v_prog date; v_pago date; v_hoje date := (now() at time zone 'America/Sao_Paulo')::date; v_texto text; v_prox text[];
  v_emp text;
begin
  if a is null then raise exception 'Só quem entrou no sistema mexe no pagamento.' using errcode = '42501'; end if;
  if not (select public.tem_alguma_aba(array['financeiro'])) then raise exception 'Só o Financeiro e o Admin movem os pagamentos de terceiros.' using errcode = '42501'; end if;
  select * into g from public.terceiros_pagamentos where id = p_id for update;
  if not found then raise exception 'Este pagamento não foi encontrado. Atualize a tela.' using errcode = 'TP001'; end if;
  if g.status is distinct from p_de then raise exception 'Alguém mexeu neste pagamento antes de você: ele está em "%". Atualize a tela.', g.status using errcode = 'TP002'; end if;
  if p_para = g.status then raise exception 'O pagamento já está nesta coluna.'; end if;
  v_prox := case g.status when 'solicitado' then array['em_analise', 'programado', 'pago', 'devolvido']
                          when 'em_analise' then array['solicitado', 'programado', 'pago', 'devolvido']
                          when 'programado' then array['em_analise', 'pago', 'devolvido']
                          when 'pago' then array['programado']
                          else '{}'::text[] end;
  if not (p_para = any(v_prox)) then
    raise exception 'Este pagamento não pode ir de "%" para "%".', g.status, p_para using errcode = 'TP003';
  end if;
  if p_para = 'devolvido' and (v_motivo is null or length(v_motivo) < 5) then raise exception 'Diga o motivo da devolução (pelo menos 5 letras): quem pediu vai ler.' using errcode = 'TP004'; end if;
  if g.status = 'pago' and (v_motivo is null or length(v_motivo) < 5) then raise exception 'Para reabrir um pagamento já pago, diga o motivo (pelo menos 5 letras).' using errcode = 'TP004'; end if;
  if p_para = 'programado' then
    begin v_prog := nullif(btrim(coalesce(d->>'programado_para', '')), '')::date;
    exception when others then raise exception 'O dia programado não é uma data válida.' using errcode = 'TP005'; end;
    if g.status <> 'pago' then
      if v_prog is null then raise exception 'Diga em que dia o pagamento está programado.' using errcode = 'TP005'; end if;
      if v_prog < date '2020-01-01' then raise exception 'O dia programado não é uma data válida.' using errcode = 'TP005'; end if;
    end if;
  end if;
  if p_para = 'pago' then
    begin v_pago := coalesce(nullif(btrim(coalesce(d->>'pago_em', '')), '')::date, v_hoje);
    exception when others then raise exception 'O dia do pagamento não é uma data válida.' using errcode = 'TP005'; end;
    if v_pago > v_hoje then raise exception 'O dia do pagamento não pode estar no futuro.' using errcode = 'TP005'; end if;
    if v_pago < date '2020-01-01' then raise exception 'O dia do pagamento não é uma data válida.' using errcode = 'TP005'; end if;
  end if;
  -- 04/12/2026: quem paga (ACN ou DETECH). Só quando a tela manda a chave; reabrir um pago não pergunta de novo.
  if d ? 'empresa' and p_para in ('programado', 'pago') and g.status <> 'pago' then
    v_emp := nullif(btrim(coalesce(d->>'empresa', '')), '');
    if v_emp is not null and not exists (select 1 from public.fiscal_emitentes e where e.codigo = v_emp and e.ativo) then
      raise exception 'A empresa que paga não é válida: escolha ACN ou DETECH.' using errcode = 'TP006';
    end if;
    v_emp := coalesce(v_emp, g.empresa);
    if v_emp is null then raise exception 'Diga qual empresa paga: ACN ou DETECH.' using errcode = 'TP006'; end if;
  end if;
  v_texto := case p_para
    when 'em_analise' then 'Em análise no Financeiro'
    when 'solicitado' then 'Voltou para Solicitado'
    when 'programado' then case when g.status = 'pago' then 'Pagamento reaberto. Motivo: ' || v_motivo else 'Programado para ' || to_char(v_prog, 'DD/MM/YYYY') end
    when 'pago' then 'Pago em ' || to_char(v_pago, 'DD/MM/YYYY')
    when 'devolvido' then 'Devolvido a quem pediu. Motivo: ' || v_motivo end;
  if v_emp is not null then v_texto := v_texto || ' · quem paga: ' || v_emp; end if;
  update public.terceiros_pagamentos set
         status = p_para, status_desde = now(), atualizado_em = now(), atualizado_por = a->>'autor',
         empresa = coalesce(v_emp, empresa),
         programado_para = case when p_para = 'programado' and g.status <> 'pago' then v_prog when p_para in ('solicitado', 'em_analise') then null else programado_para end,
         pago_em = case when p_para = 'pago' then v_pago else null end,
         pago_por = case when p_para = 'pago' then a->>'autor' else null end,
         motivo_retorno = case when p_para = 'devolvido' then v_motivo else motivo_retorno end,
         historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', p_para, 'detalhe', v_texto))
   where id = p_id;
  if p_para in ('pago', 'devolvido') or g.status = 'pago' then
    update public.terceiros_servicos s set
           historico = s.historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', 'pagamento_' || p_para,
             'detalhe', case p_para when 'pago' then 'Pagamento feito pelo Financeiro (' || g.numero || ') em ' || to_char(v_pago, 'DD/MM/YYYY')
                                    when 'devolvido' then 'Pagamento devolvido pelo Financeiro (' || g.numero || '). Motivo: ' || v_motivo || '. Dá para pedir de novo.'
                                    else 'Pagamento reaberto pelo Financeiro (' || g.numero || '). Motivo: ' || v_motivo end))
     where s.pagamento_demanda_id = p_id;
  end if;
  return (select to_jsonb(x) from public.terceiros_pagamentos x where x.id = p_id);
end $function$;

-- ── 10. Conta renomeada: o nome gravado no extrato acompanha (migração conta_bancaria_renomeada, aplicada em 04/12/2026) ─────────────────
-- O extrato e os lançamentos guardam o NOME da conta em texto (a chave que evita repetir lançamento é conta + chave). Sem isto, um extrato
-- reimportado depois de a conta ser renomeada entraria de novo, duplicado.
create or replace function public.conta_bancaria_renomeada() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if btrim(new.apelido) is distinct from btrim(old.apelido) then
    update public.conciliacao_extratos set conta = btrim(new.apelido) where conta_id = new.id;
    update public.conciliacao_lancamentos set conta = btrim(new.apelido) where conta_id = new.id;
  end if;
  return new;
end $$;
revoke all on function public.conta_bancaria_renomeada() from public, anon, authenticated;
drop trigger if exists conta_bancaria_renomeada on public.contas_bancarias;
create trigger conta_bancaria_renomeada after update of apelido on public.contas_bancarias
  for each row execute function public.conta_bancaria_renomeada();
create index if not exists conciliacao_lancamentos_conta_id_idx on public.conciliacao_lancamentos (conta_id) where conta_id is not null;
create index if not exists conciliacao_extratos_conta_id_idx on public.conciliacao_extratos (conta_id) where conta_id is not null;
