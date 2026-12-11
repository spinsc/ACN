-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- CONTAS A PAGAR, P4 (11/12/2026): juntar nas contas a pagar o que hoje se paga por fora.
-- Decisões do Matheus em 11/12/2026 (janela, as quatro na opção recomendada):
--  1. PAGAMENTO DE TERCEIRO: "ao aceitar, vira título". O quadro de pagamentos de terceiros fica só com a triagem (Solicitado, Em análise, Devolvido); o Financeiro ACEITA o
--     pedido escolhendo a empresa que paga e nasce o título (origem 'terceiro'). Programar, aprovar pela alçada e pagar acontecem só nas Contas a pagar; as colunas Programado e
--     Pago do quadro acompanham o título sozinhas (gatilho no título). Cancelar o título (nas Contas a pagar) devolve o pedido a quem pediu, com o motivo.
--     Os pedidos programados com empresa viram título "A pagar" (programa-se de novo nas Contas a pagar, com a conta bancária); os 7 pagos ficam como estão.
--     Em 11/12/2026 à tarde eram 3: PT-00009 (DETECH), PT-00010 e PT-00011 (ACN; o PT-00011 era "Solicitado" de manhã e o Financeiro o programou às 12h22).
--     Pedido em aberto sem empresa continua onde está: o título não nasce sem a empresa (nunca vira ACN por padrão); o Financeiro o aceita escolhendo quem paga.
--  2. FRETE (CT-e): "um título por CT-e". Nasce sozinho quando o conhecimento de frete PAGO POR NÓS é guardado, como a nota (vencimento a partir de 01/12/2026 conta;
--     antes disso fica "antes do início"). Com as parcelas (cobr/dup) no XML, um título por parcela; sem elas, um título com "vencimento a confirmar". Credor = a transportadora.
--     O CT-e cancelado na Fazenda, não autorizado ou que deixou de ser pago por nós cancela o título aberto (o sistema reabre se voltar a valer). Sem a trava da E7.
--  3. VERBA DE VIAGEM: "liberar gera o título". Quando o Financeiro libera a verba nasce o título (origem 'viagem_verba'): empresa = quem paga a verba, vencimento = dia da
--     saída, credor = a equipe. Segue o caminho normal (programar, aprovar pela alçada, pagar com comprovante). Mudar a verba depois cancela o título e pede nova liberação;
--     a viagem que sai do provisionamento também cancela. As 4 viagens já liberadas antes desta fatia NÃO ganham título.
--  4. PAGAMENTO DE COMPRA DE ANTES: "vira consulta". Sai o botão "Pago" da seção "Faturamento de Compras — NF do Fornecedor" (só a tela); nada aqui no banco.
-- Suposições minhas, a confirmar: aceitar exige "Ver valores" (quem aceita é quem cuida do título depois); o vencimento do pedido de terceiro que falta ou é de antes de 01/12/2026
-- vira hoje, "a confirmar"; o título da verba não se cancela à mão (acompanha a viagem); o título do terceiro cancelado por uma pessoa não se reabre (o pedido foi devolvido:
-- pede-se de novo); o valor do CT-e é o "valor a receber" e, sem ele, o valor da prestação.
-- Nada se apaga: o título que deixa de valer é cancelado, com o motivo, e fica no histórico. Desfaz: financeiro_titulos_p4_reverter.sql (só antes de o Financeiro usar).
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

-- ── 0. Cópia das funções que esta fatia refaz, para o reverter devolver exatamente o que estava no banco ──
create table if not exists public.financeiro_p4_funcoes_antes (
  nome text primary key,
  definicao text not null,
  guardado_em timestamptz not null default now()
);
comment on table public.financeiro_p4_funcoes_antes is 'P4 das contas a pagar (11/12/2026): o texto das funções como estavam antes da P4, para o financeiro_titulos_p4_reverter.sql. Ninguém lê pela tela.';
alter table public.financeiro_p4_funcoes_antes enable row level security;
revoke all on public.financeiro_p4_funcoes_antes from anon, authenticated;
insert into public.financeiro_p4_funcoes_antes (nome, definicao)
select f, pg_get_functiondef(f::regprocedure) from unnest(array[
  'public.financeiro_titulo_gravar(jsonb)', 'public.financeiro_titulos_ler(uuid[])', 'public.terceiros_pagamento_mover(uuid,text,text,jsonb)',
  'public.fiscal_cte_guardar(jsonb,jsonb)', 'public.financeiro_titulos_refazer()']) f
on conflict (nome) do nothing;

-- ── 1. As origens novas do título e os motivos novos de cancelamento pelo sistema ──
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_origem_check check (origem = any (array[
  'nota_parcela', 'nota_sem_parcela', 'nota_dividida', 'avulso', 'conta_fixa', 'terceiro', 'cte_parcela', 'cte_sem_parcela', 'cte_dividida', 'viagem_verba']));
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_cancelado_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_cancelado_origem_check check (cancelado_origem = any (array['pessoa', 'nota', 'troca', 'cte', 'viagem']));
comment on column public.financeiro_titulos.origem is 'De onde o título nasceu: nota_parcela/nota_sem_parcela/nota_dividida (nota de entrada, P1), avulso/conta_fixa (P3b), terceiro (pedido de pagamento de terceiro aceito, chave terceiro:<pedido>), cte_parcela/cte_sem_parcela/cte_dividida (conhecimento de frete pago por nós, chave = a do CT-e), viagem_verba (verba de viagem liberada, chave viagem:<viagem>).';

-- ── 2. O pedido de pagamento de terceiro ganha a etapa "aceito" (nas Contas a pagar) e a ligação com o título ──
alter table public.terceiros_pagamentos drop constraint if exists terceiros_pagamentos_status_check;
alter table public.terceiros_pagamentos add constraint terceiros_pagamentos_status_check check (status = any (array['solicitado', 'em_analise', 'aceito', 'programado', 'pago', 'devolvido', 'cancelado']));
alter table public.terceiros_pagamentos add column if not exists titulo_id uuid references public.financeiro_titulos(id);
alter table public.terceiros_pagamentos add column if not exists titulo_numero text;
create unique index if not exists terceiros_pagamentos_titulo_uk on public.terceiros_pagamentos (titulo_id) where titulo_id is not null;
comment on column public.terceiros_pagamentos.titulo_id is 'P4 (11/12/2026): o título das Contas a pagar que nasceu quando o Financeiro aceitou o pedido. Com ele, o quadro só acompanha: programar, aprovar e pagar é no título.';
comment on column public.terceiros_pagamentos.titulo_numero is 'O número do título (TP-xxxxx), para o quadro mostrar sem ler a tabela de títulos (que é só do Financeiro com "Ver valores").';

-- ── 3. As parcelas do CT-e (cobr/dup do XML) ──
create table if not exists public.fiscal_ctes_parcelas (
  chave text not null references public.fiscal_ctes(chave) on delete cascade,
  n int not null,
  numero text,
  vencimento date,
  valor numeric(14, 2),
  primary key (chave, n)
);
comment on table public.fiscal_ctes_parcelas is 'P4 das contas a pagar (11/12/2026): as duplicatas (cobr/dup) escritas no XML do conhecimento de frete. Cada uma vira um título quando o frete é pago por nós.';
alter table public.fiscal_ctes_parcelas enable row level security;
revoke all on public.fiscal_ctes_parcelas from anon;
drop policy if exists etapa17_le on public.fiscal_ctes_parcelas;
create policy etapa17_le on public.fiscal_ctes_parcelas for select to authenticated
  using ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras', 'logistica'])) and (select public.pode_ver_valores()));
drop policy if exists etapa17_grava_i on public.fiscal_ctes_parcelas;
create policy etapa17_grava_i on public.fiscal_ctes_parcelas for insert to authenticated
  with check ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores()));
drop policy if exists etapa17_grava_u on public.fiscal_ctes_parcelas;
create policy etapa17_grava_u on public.fiscal_ctes_parcelas for update to authenticated
  using ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores()))
  with check ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores()));
drop policy if exists etapa17_grava_d on public.fiscal_ctes_parcelas;
create policy etapa17_grava_d on public.fiscal_ctes_parcelas for delete to authenticated
  using ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores()));

-- dia escrito no XML (AAAA-MM-DD) ou nulo: um dia inválido não derruba a gravação do frete inteiro
create or replace function public.financeiro_dia_ou_nulo(p text)
returns date language plpgsql immutable set search_path to 'public', 'pg_temp' as $$
begin
  if p is null or p !~ '^\d{4}-\d{2}-\d{2}' then return null; end if;
  return left(p, 10)::date;
exception when others then
  return null;
end $$;
revoke all on function public.financeiro_dia_ou_nulo(text) from public, anon;
grant execute on function public.financeiro_dia_ou_nulo(text) to authenticated;

-- fiscal_cte_guardar passa a guardar as parcelas: muda só o trecho do insert dos valores, sobre o texto que está no banco (como fez fiscal_entrada_pdfs.sql), para não perder o que outra fatia mudou
do $$
declare
  d text; ancora constant text := 'nullif(v->>''valor_carga'', '''')::numeric);'; n int;
begin
  d := pg_get_functiondef('public.fiscal_cte_guardar(jsonb,jsonb)'::regprocedure);
  if position('fiscal_ctes_parcelas' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, ancora, ''))) / length(ancora);
  if n <> 1 then raise exception 'P4: o trecho do insert dos valores do CT-e aparece % vez(es) em fiscal_cte_guardar (esperado 1): a função mudou, refaça a P4.', n; end if;
  d := replace(d, ancora, ancora || '
      insert into public.fiscal_ctes_parcelas (chave, n, numero, vencimento, valor)
      select v_chave, x.ord::int, nullif(btrim(x.p->>''numero''), ''''), public.financeiro_dia_ou_nulo(x.p->>''vencimento''), round(nullif(x.p->>''valor'', '''')::numeric, 2)
        from jsonb_array_elements(case when jsonb_typeof(e->''parcelas'') = ''array'' then e->''parcelas'' else ''[]''::jsonb end) with ordinality as x(p, ord)
       where coalesce(nullif(x.p->>''valor'', '''')::numeric, 0) > 0
      on conflict (chave, n) do nothing;');
  execute d;
end $$;

-- ── 4. O título do CT-e ──
create or replace function public.financeiro_titulos_motivo_do_cte(p_chave text)
returns text language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select case
    when exists (select 1 from public.fiscal_ctes_eventos v where v.chave = p_chave and v.tp_evento = '110111' and (v.cstat is null or v.cstat in ('134', '135', '136', '155')))
      then 'O conhecimento de frete foi cancelado na Fazenda.'
    when c.autorizada is false then 'O conhecimento de frete não foi autorizado na Fazenda.'
    when not c.pago_por_nos then 'Quem paga este frete não é uma das nossas empresas.'
  end
  from public.fiscal_ctes c where c.chave = p_chave;
$$;
revoke all on function public.financeiro_titulos_motivo_do_cte(text) from public, anon, authenticated;

-- Acerta os títulos de UM conhecimento de frete com o que ele diz agora (a mesma lógica da nota, financeiro_titulos_sincronizar): cria o que falta, cancela o que deixou de
-- valer e reabre o que o sistema cancelou e voltou a valer. O que uma PESSOA fez (vencimento confirmado, divisão, cancelamento) nunca é desfeito, e título pago nunca é mexido.
create or replace function public.financeiro_titulos_sincronizar_cte(p_chave text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  c record; v_motivo text; v_np int; v_valor numeric; v_credor text; v_entre boolean;
  v_criados int := 0; v_cancelados int := 0; v_reabertos int := 0; v_n int;
  v_agora timestamptz := clock_timestamp();
begin
  select x.chave, x.empresa, x.numero, x.serie, x.emissao_dia, x.emitente_cnpj, x.emitente_nome, cv.valor_prestacao, cv.valor_receber into c
    from public.fiscal_ctes x left join public.fiscal_ctes_valores cv on cv.chave = x.chave where x.chave = p_chave;
  if not found or c.empresa is null then
    return jsonb_build_object('criados', 0, 'cancelados', 0, 'reabertos', 0);
  end if;
  v_motivo := public.financeiro_titulos_motivo_do_cte(p_chave);
  v_credor := coalesce(nullif(btrim(c.emitente_nome), ''), 'Transportadora sem nome');
  v_entre := coalesce(c.emitente_cnpj, '') <> ''
    and exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = c.emitente_cnpj);

  if v_motivo is not null then
    update public.financeiro_titulos t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_motivo = v_motivo, cancelado_origem = 'cte', atualizado_em = v_agora,
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'Cancelado sozinho: ' || v_motivo))
     where t.chave = p_chave and t.situacao = 'aberto' and t.origem in ('cte_parcela', 'cte_sem_parcela', 'cte_dividida');
    get diagnostics v_cancelados = row_count;
    return jsonb_build_object('criados', 0, 'cancelados', v_cancelados, 'reabertos', 0);
  end if;

  select count(*) into v_np from public.fiscal_ctes_parcelas p where p.chave = p_chave and coalesce(p.valor, 0) > 0;

  update public.financeiro_titulos t
     set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
         historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'reaberto',
           'texto', 'Reaberto sozinho: o conhecimento de frete voltou a ser pago por nós (' || coalesce(t.cancelado_motivo, '') || ' deixou de valer).'))
   where t.chave = p_chave and t.situacao = 'cancelado' and t.cancelado_origem = 'cte'
     and (case when v_np > 0 then t.origem = 'cte_parcela' else t.origem in ('cte_sem_parcela', 'cte_dividida') end)
     and not exists (select 1 from public.financeiro_titulos o where o.chave = t.chave and o.origem = t.origem and o.parcela_n = t.parcela_n and o.situacao in ('aberto', 'pago'));
  get diagnostics v_reabertos = row_count;

  if v_np > 0 then
    update public.financeiro_titulos t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_origem = 'troca', atualizado_em = v_agora,
           cancelado_motivo = 'O conhecimento de frete tem as parcelas escritas no XML: este título foi trocado pelas parcelas.',
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'Trocado pelas parcelas escritas no XML do conhecimento de frete.'))
     where t.chave = p_chave and t.situacao = 'aberto' and t.origem in ('cte_sem_parcela', 'cte_dividida');
    get diagnostics v_n = row_count;
    v_cancelados := v_cancelados + v_n;

    if not exists (select 1 from public.financeiro_titulos t where t.chave = p_chave and t.situacao = 'pago' and t.origem in ('cte_sem_parcela', 'cte_dividida')) then
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcela_numero, parcelas_total, credor_nome, credor_doc, entre_empresas,
        nota_numero, nota_serie, emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, historico)
      select c.empresa, 'cte_parcela', p_chave, p.n, nullif(btrim(p.numero), ''), v_np, v_credor, nullif(c.emitente_cnpj, ''), v_entre,
             c.numero, c.serie, c.emissao_dia, coalesce(p.vencimento, c.emissao_dia, v_agora::date), coalesce(p.vencimento, c.emissao_dia, v_agora::date), p.vencimento is null, round(p.valor, 2),
             jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'criado',
               'texto', 'Nasceu da parcela ' || coalesce(nullif(btrim(p.numero), ''), p.n::text) || ' do conhecimento de frete ' || coalesce(c.numero::text, '') || '.'
                 || case when p.vencimento is null then ' O XML não traz o vencimento desta parcela: confirme o dia.' else '' end))
        from public.fiscal_ctes_parcelas p
       where p.chave = p_chave and coalesce(p.valor, 0) > 0
         and not exists (select 1 from public.financeiro_titulos t where t.chave = p_chave and t.origem = 'cte_parcela' and t.parcela_n = p.n);
      get diagnostics v_criados = row_count;
    end if;
    update public.financeiro_titulos t set parcelas_total = v_np where t.chave = p_chave and t.origem = 'cte_parcela' and t.parcelas_total is distinct from v_np;
  else
    v_valor := coalesce(nullif(c.valor_receber, 0), c.valor_prestacao);
    if coalesce(v_valor, 0) > 0
       and not exists (select 1 from public.financeiro_titulos t where t.chave = p_chave and t.origem in ('cte_sem_parcela', 'cte_dividida')) then
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, credor_nome, credor_doc, entre_empresas,
        nota_numero, nota_serie, emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, historico)
      values (c.empresa, 'cte_sem_parcela', p_chave, 0, 1, v_credor, nullif(c.emitente_cnpj, ''), v_entre,
        c.numero, c.serie, c.emissao_dia, coalesce(c.emissao_dia, v_agora::date), coalesce(c.emissao_dia, v_agora::date), true, round(v_valor, 2),
        jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'criado',
          'texto', 'Nasceu do conhecimento de frete ' || coalesce(c.numero::text, '') || ', que não traz parcelas no XML: o vencimento é o dia da emissão até alguém confirmar.')));
      get diagnostics v_criados = row_count;
    elsif coalesce(v_valor, 0) > 0 then
      update public.financeiro_titulos t set valor = round(v_valor, 2), atualizado_em = v_agora,
             aprovado_em = null, aprovado_por_id = null, aprovado_limite = null,
             historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'valor',
               'texto', 'O valor acompanhou o do conhecimento de frete.' || case when t.aprovado_em is not null then ' A aprovação era do valor anterior e foi desfeita: aprove de novo.' else '' end))
       where t.chave = p_chave and t.situacao = 'aberto' and t.origem = 'cte_sem_parcela' and t.ajustado_em is null and t.valor <> round(v_valor, 2);
    end if;
  end if;

  update public.financeiro_titulos t
     set credor_nome = v_credor, credor_doc = nullif(c.emitente_cnpj, ''), entre_empresas = v_entre, empresa = c.empresa,
         nota_numero = c.numero, nota_serie = c.serie, emissao_dia = c.emissao_dia
   where t.chave = p_chave and t.situacao = 'aberto' and t.origem in ('cte_parcela', 'cte_sem_parcela', 'cte_dividida')
     and (t.credor_nome is distinct from v_credor or t.credor_doc is distinct from nullif(c.emitente_cnpj, '') or t.entre_empresas is distinct from v_entre
          or t.empresa is distinct from c.empresa or t.nota_numero is distinct from c.numero or t.nota_serie is distinct from c.serie or t.emissao_dia is distinct from c.emissao_dia);

  return jsonb_build_object('criados', v_criados, 'cancelados', v_cancelados, 'reabertos', v_reabertos);
end $$;
revoke all on function public.financeiro_titulos_sincronizar_cte(text) from public, anon, authenticated;

-- o gatilho nunca derruba a gravação do frete: se o acerto falhar, o frete fica guardado e o "Conferir com as notas" refaz depois
create or replace function public.financeiro_titulos_do_cte()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  begin
    perform public.financeiro_titulos_sincronizar_cte(case when tg_op = 'DELETE' then old.chave else new.chave end);
  exception when others then
    raise warning 'financeiro_titulos_sincronizar_cte(%): %', case when tg_op = 'DELETE' then old.chave else new.chave end, sqlerrm;
  end;
  return null;
end $$;
revoke all on function public.financeiro_titulos_do_cte() from public, anon, authenticated;

-- adiados: rodam no fim da gravação, com o frete inteiro (cabeçalho, valores e parcelas) já lá
drop trigger if exists financeiro_titulos_cte on public.fiscal_ctes;
create constraint trigger financeiro_titulos_cte after insert or update of pago_por_nos, autorizada, empresa, emitente_nome on public.fiscal_ctes
  deferrable initially deferred for each row execute function public.financeiro_titulos_do_cte();
drop trigger if exists financeiro_titulos_cte_valor on public.fiscal_ctes_valores;
create constraint trigger financeiro_titulos_cte_valor after insert or update of valor_prestacao, valor_receber on public.fiscal_ctes_valores
  deferrable initially deferred for each row execute function public.financeiro_titulos_do_cte();
drop trigger if exists financeiro_titulos_cte_parcela on public.fiscal_ctes_parcelas;
create constraint trigger financeiro_titulos_cte_parcela after insert or update or delete on public.fiscal_ctes_parcelas
  deferrable initially deferred for each row execute function public.financeiro_titulos_do_cte();
drop trigger if exists financeiro_titulos_cte_evento on public.fiscal_ctes_eventos;
create constraint trigger financeiro_titulos_cte_evento after insert on public.fiscal_ctes_eventos
  deferrable initially deferred for each row when (new.tp_evento = '110111') execute function public.financeiro_titulos_do_cte();

-- ── 5. O título da verba de viagem ──
-- Acerta o título da verba de UMA viagem: devido = verba liberada − o que já foi pago desta viagem, enquanto a liberação vale (verba total = valor liberado) e a viagem está
-- no provisionamento ou depois. `p_nova_liberacao` = esta gravação liberou a verba agora: só então nasce o primeiro título (as 4 viagens liberadas antes da P4 ficam sem título,
-- decisão do Matheus, e um acerto qualquer delas depois não o cria).
create or replace function public.financeiro_titulos_sincronizar_viagem(p_viagem uuid, p_nova_liberacao boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  v record; o public.financeiro_titulos%rowtype; v_chave text := 'viagem:' || p_viagem::text; v_motivo text; v_pago numeric; v_devido numeric;
  v_credor text; v_desc text; v_venc date; v_conf boolean; v_tem_aberto boolean := false; v_reab uuid;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date; v_agora timestamptz := clock_timestamp();
  v_criados int := 0; v_cancelados int := 0; v_reabertos int := 0;
begin
  select * into v from public.viagens where id = p_viagem;
  if not found then return jsonb_build_object('criados', 0, 'cancelados', 0, 'reabertos', 0); end if;
  v_motivo := case
    when coalesce(v.status, '') not in ('provisionamento', 'aprovada', 'andamento', 'finalizada') then 'A viagem saiu do provisionamento (está em «' || coalesce(v.status, '?') || '»).'
    when v.verba_liberada_em is null then 'A liberação da verba foi desfeita.'
    when coalesce(v.verba_total, 0) <= 0 then 'A viagem ficou sem verba.'
    when v.verba_liberada_valor is distinct from v.verba_total then
      'A verba mudou depois da liberação (liberada: ' || public.financeiro_reais(v.verba_liberada_valor) || ', agora: ' || public.financeiro_reais(v.verba_total) || '): o Financeiro libera de novo.'
    when v.verba_empresa is null or not exists (select 1 from public.fiscal_emitentes e where e.codigo = v.verba_empresa) then 'A viagem não diz qual empresa paga a verba.'
  end;
  select coalesce(sum(t.valor), 0) into v_pago from public.financeiro_titulos t where t.chave = v_chave and t.situacao = 'pago';
  v_devido := case when v_motivo is null then round(v.verba_liberada_valor - v_pago, 2) else 0 end;
  select left(string_agg(x ->> 'nome', ', ' order by ord), 200) into v_credor
    from jsonb_array_elements(case when jsonb_typeof(v.equipe) = 'array' then v.equipe else '[]'::jsonb end) with ordinality as e(x, ord)
   where btrim(coalesce(x ->> 'nome', '')) <> '';
  v_credor := coalesce(nullif(v_credor, ''), 'Equipe da viagem (a definir)');
  v_desc := 'Verba da viagem «' || coalesce(nullif(btrim(v.titulo), ''), 'sem título') || '»';
  v_venc := v.data_saida; v_conf := false;
  if v_venc is null or v_venc < date '2026-12-01' then v_venc := v_hoje; v_conf := true; end if;

  select * into o from public.financeiro_titulos t where t.chave = v_chave and t.situacao = 'aberto' for update;
  if found then
    if v_devido <= 0 or o.valor <> v_devido or o.empresa is distinct from v.verba_empresa then
      update public.financeiro_titulos t
         set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_origem = 'viagem', atualizado_em = v_agora,
             cancelado_motivo = coalesce(v_motivo, case when o.empresa is distinct from v.verba_empresa then 'A empresa que paga a verba mudou: o título foi refeito.'
                                                        else 'A verba liberada mudou (' || public.financeiro_reais(o.valor) || ' → ' || public.financeiro_reais(v_devido) || '): o título foi refeito.' end),
             historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado',
               'texto', 'Cancelado sozinho: ' || coalesce(v_motivo, 'a verba liberada ou a empresa que paga mudou; o título foi refeito.')))
       where t.id = o.id;
      v_cancelados := 1;
    else
      v_tem_aberto := true;
      update public.financeiro_titulos t
         set credor_nome = v_credor, descricao = v_desc,
             vencimento = case when t.ajustado_em is null and t.programado_para is null then v_venc else t.vencimento end,
             vencimento_original = case when t.ajustado_em is null and t.programado_para is null then v_venc else t.vencimento_original end,
             vencimento_a_confirmar = case when t.ajustado_em is null and t.programado_para is null then v_conf else t.vencimento_a_confirmar end,
             atualizado_em = v_agora
       where t.id = o.id
         and (t.credor_nome is distinct from v_credor or t.descricao is distinct from v_desc
              or (t.ajustado_em is null and t.programado_para is null and (t.vencimento <> v_venc or t.vencimento_a_confirmar <> v_conf)));
    end if;
  end if;

  if not v_tem_aberto and v_devido > 0 then
    if not p_nova_liberacao and not exists (select 1 from public.financeiro_titulos t where t.chave = v_chave) then
      return jsonb_build_object('criados', 0, 'cancelados', v_cancelados, 'reabertos', 0);   -- verba liberada antes da P4: sem título
    end if;
    if not p_nova_liberacao then
      select t.id into v_reab from public.financeiro_titulos t
       where t.chave = v_chave and t.situacao = 'cancelado' and t.cancelado_origem = 'viagem' and t.valor = v_devido and t.empresa = v.verba_empresa
       order by t.cancelado_em desc limit 1;
    end if;
    if v_reab is not null then
      update public.financeiro_titulos t
         set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
             programado_para = null, programado_conta_id = null, programado_em = null, programado_por_id = null, aprovado_em = null, aprovado_por_id = null, aprovado_limite = null,
             credor_nome = v_credor, descricao = v_desc,
             historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'reaberto', 'texto', 'Reaberto sozinho: a verba da viagem voltou a valer.'))
       where t.id = v_reab;
      v_reabertos := 1;
    else
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, credor_nome, entre_empresas, vencimento, vencimento_original, vencimento_a_confirmar, valor, descricao, historico)
      values (v.verba_empresa, 'viagem_verba', v_chave, 0, v_credor, false, v_venc, v_venc, v_conf, v_devido, v_desc,
        jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'criado',
          'texto', 'Nasceu da liberação da verba da viagem (' || public.financeiro_reais(v.verba_liberada_valor) || ', liberada por ' || coalesce(nullif(btrim(v.verba_liberada_por), ''), '—') || ')'
            || case when v_pago > 0 then ', menos ' || public.financeiro_reais(v_pago) || ' já pago desta viagem' else '' end || '. O vencimento é o dia da saída.'
            || case when v_conf then ' A viagem não tem dia de saída válido: confirme o vencimento.' else '' end)));
      v_criados := 1;
    end if;
  end if;
  return jsonb_build_object('criados', v_criados, 'cancelados', v_cancelados, 'reabertos', v_reabertos);
end $$;
revoke all on function public.financeiro_titulos_sincronizar_viagem(uuid, boolean) from public, anon, authenticated;

create or replace function public.financeiro_titulos_viagem_gatilho()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  begin
    perform public.financeiro_titulos_sincronizar_viagem(new.id, new.verba_liberada_em is not null and new.verba_liberada_em is distinct from old.verba_liberada_em);
  exception when others then
    raise warning 'financeiro_titulos_sincronizar_viagem(%): %', new.id, sqlerrm;
  end;
  return null;
end $$;
revoke all on function public.financeiro_titulos_viagem_gatilho() from public, anon, authenticated;
drop trigger if exists financeiro_titulos_viagem on public.viagens;
create trigger financeiro_titulos_viagem after update of verba_liberada_em, verba_liberada_valor, verba_total, verba_empresa, data_saida, status, titulo, equipe on public.viagens
  for each row when (old.verba_liberada_em is distinct from new.verba_liberada_em or old.verba_liberada_valor is distinct from new.verba_liberada_valor
    or old.verba_total is distinct from new.verba_total or old.verba_empresa is distinct from new.verba_empresa or old.data_saida is distinct from new.data_saida
    or old.status is distinct from new.status or old.titulo is distinct from new.titulo or old.equipe is distinct from new.equipe)
  execute function public.financeiro_titulos_viagem_gatilho();

-- a janela da viagem mostra o título da verba (número e situação; o valor só para quem vê valores)
create or replace function public.viagem_titulos_da_verba(p_viagem uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare v_valores boolean := (select public.pode_ver_valores());
begin
  if not (select public.esta_logado()) then raise exception 'Sem permissão.' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('numero', t.numero, 'situacao', t.situacao, 'vencimento', t.vencimento, 'programado_para', t.programado_para,
             'aprovado', t.aprovado_em is not null, 'pago_em', t.pago_em, 'cancelado_motivo', t.cancelado_motivo, 'criado_em', t.criado_em,
             'valor', case when v_valores then t.valor end) order by t.criado_em desc)
      from public.financeiro_titulos t where t.chave = 'viagem:' || p_viagem::text), '[]'::jsonb);
end $$;
revoke all on function public.viagem_titulos_da_verba(uuid) from public, anon;
grant execute on function public.viagem_titulos_da_verba(uuid) to authenticated;

-- ── 6. O pedido de terceiro acompanha o título ──
-- Programar, tirar da programação, pagar, estornar e cancelar acontecem no título; este gatilho leva o resultado ao pedido (e ao histórico dos serviços, como o quadro fazia).
create or replace function public.financeiro_titulos_para_o_pedido_de_terceiro()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  g public.terceiros_pagamentos%rowtype; v_status text; v_texto text; v_quem text; v_pago_por text; v_prog date; v_pago date;
begin
  select * into g from public.terceiros_pagamentos where titulo_id = new.id for update;
  if not found then return null; end if;
  v_status := case when new.situacao = 'pago' then 'pago'
                   when new.situacao = 'cancelado' then case when new.cancelado_origem = 'pessoa' then 'devolvido' else g.status end
                   when new.programado_para is not null then 'programado'
                   else 'aceito' end;
  v_prog := case when v_status in ('programado', 'pago') then new.programado_para end;
  v_pago := case when v_status = 'pago' then new.pago_em end;
  if g.status = v_status and g.programado_para is not distinct from v_prog and g.pago_em is not distinct from v_pago and g.empresa is not distinct from new.empresa then
    return null;
  end if;
  select u.nome into v_quem from public.auth_usuarios u where u.auth_id = auth.uid();
  v_quem := coalesce(v_quem, 'Sistema');
  if v_status = 'pago' then select u.nome into v_pago_por from public.auth_usuarios u where u.id = new.baixa_por_id; end if;
  v_texto := case
    when v_status = 'pago' and g.status <> 'pago' then 'Pago pelas Contas a pagar (título ' || new.numero || ') em ' || to_char(new.pago_em, 'DD/MM/YYYY') || '.'
    when v_status = 'devolvido' then 'Devolvido a quem pediu (o título ' || new.numero || ' foi cancelado). Motivo: ' || coalesce(new.cancelado_motivo, '—') || '. Dá para pedir de novo.'
    when v_status = 'programado' then 'Programado nas Contas a pagar para ' || to_char(new.programado_para, 'DD/MM/YYYY') || ' (título ' || new.numero || ').'
    when g.status = 'pago' then 'A baixa do título ' || new.numero || ' foi estornada nas Contas a pagar: o pagamento voltou a "Nas contas a pagar".'
    when g.status = 'programado' then 'Tirado da programação nas Contas a pagar (título ' || new.numero || ').'
    else 'Acompanhou o título ' || new.numero || ' das Contas a pagar.' end;
  update public.terceiros_pagamentos
     set status = v_status, status_desde = case when status is distinct from v_status then now() else status_desde end,
         programado_para = v_prog, pago_em = v_pago, pago_por = case when v_status = 'pago' then v_pago_por end,
         motivo_retorno = case when v_status = 'devolvido' then new.cancelado_motivo else motivo_retorno end,
         empresa = new.empresa, atualizado_em = now(), atualizado_por = v_quem,
         historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', v_quem, 'acao', v_status, 'detalhe', v_texto))
   where id = g.id;
  if (v_status in ('pago', 'devolvido') and g.status is distinct from v_status) or (g.status = 'pago' and v_status <> 'pago') then
    update public.terceiros_servicos s
       set historico = s.historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', v_quem,
             'acao', 'pagamento_' || case when v_status in ('pago', 'devolvido') then v_status else 'reaberto' end,
             'detalhe', case when v_status = 'pago' then 'Pagamento feito pelo Financeiro (' || g.numero || ', título ' || new.numero || ') em ' || to_char(new.pago_em, 'DD/MM/YYYY')
                             when v_status = 'devolvido' then 'Pagamento devolvido pelo Financeiro (' || g.numero || '). Motivo: ' || coalesce(new.cancelado_motivo, '—') || '. Dá para pedir de novo.'
                             else 'Pagamento reaberto pelo Financeiro (' || g.numero || '): a baixa do título ' || new.numero || ' foi estornada.' end))
     where s.pagamento_demanda_id = g.id;
  end if;
  return null;
end $$;
revoke all on function public.financeiro_titulos_para_o_pedido_de_terceiro() from public, anon, authenticated;
drop trigger if exists financeiro_titulos_pedido_de_terceiro on public.financeiro_titulos;
create trigger financeiro_titulos_pedido_de_terceiro after update of situacao, programado_para, empresa, pago_em on public.financeiro_titulos
  for each row when (new.origem = 'terceiro') execute function public.financeiro_titulos_para_o_pedido_de_terceiro();

-- O quadro de pagamentos de terceiros passa a ser só a triagem. Passos que valem (decisão do Matheus, 11/12/2026):
--   Solicitado ↔ Em análise; Solicitado/Em análise → Aceito (escolhe a empresa: nasce o título) ou → Devolvido (motivo);
--   Aceito → Devolvido (motivo; só com o título aberto e fora da programação: cancela o título e o gatilho devolve o pedido).
--   Com título, Programado e Pago só mudam pelo título (TP008). O pedido de antes da P4 sem título: o pago reabre para Em análise (motivo); o programado vai a Aceito ou Devolvido.
create or replace function public.terceiros_pagamento_mover(p_id uuid, p_de text, p_para text, p_dados jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  a jsonb := public.terceiros_ator(); d jsonb := coalesce(p_dados, '{}'::jsonb); g public.terceiros_pagamentos%rowtype; t public.financeiro_titulos%rowtype;
  v_motivo text := nullif(btrim(coalesce(d->>'motivo', '')), ''); v_hoje date := (now() at time zone 'America/Sao_Paulo')::date; v_texto text; v_prox text[];
  v_emp text; v_venc date; v_conf boolean := false; v_aviso text := ''; v_ator uuid; v_nome text; v_tid uuid; v_tnum text; v_entre boolean;
  v_agora timestamptz := clock_timestamp();
begin
  if a is null then raise exception 'Só quem entrou no sistema mexe no pagamento.' using errcode = '42501'; end if;
  if not (select public.tem_alguma_aba(array['financeiro'])) then raise exception 'Só o Financeiro e o Admin movem os pagamentos de terceiros.' using errcode = '42501'; end if;
  select * into g from public.terceiros_pagamentos where id = p_id for update;
  if not found then raise exception 'Este pagamento não foi encontrado. Atualize a tela.' using errcode = 'TP001'; end if;
  if g.status is distinct from p_de then raise exception 'Alguém mexeu neste pagamento antes de você: ele está em "%". Atualize a tela.', g.status using errcode = 'TP002'; end if;
  if p_para = g.status then raise exception 'O pagamento já está nesta coluna.' using errcode = 'TP003'; end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();

  -- com título: só se devolve, e só enquanto o título está aberto e fora da programação
  if g.titulo_id is not null then
    if p_para <> 'devolvido' then
      raise exception 'O pagamento deste pedido anda nas Contas a pagar (título %): programe, aprove, pague ou estorne lá; o quadro acompanha sozinho.', coalesce(g.titulo_numero, '?') using errcode = 'TP008';
    end if;
    if v_motivo is null or length(v_motivo) < 5 then raise exception 'Diga o motivo da devolução (pelo menos 5 letras): quem pediu vai ler.' using errcode = 'TP004'; end if;
    select * into t from public.financeiro_titulos where id = g.titulo_id for update;
    if t.situacao = 'pago' then
      raise exception 'O título % já foi pago: para devolver, estorne a baixa nas Contas a pagar antes.', t.numero using errcode = 'TP007';
    end if;
    if t.situacao = 'aberto' and t.programado_para is not null then
      raise exception 'O título % está programado para pagamento: tire da programação nas Contas a pagar antes de devolver.', t.numero using errcode = 'TP007';
    end if;
    if t.situacao = 'aberto' then
      update public.financeiro_titulos
         set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_motivo = v_motivo, cancelado_origem = 'pessoa', atualizado_em = v_agora,
             historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', coalesce(v_nome, a->>'autor'), 'por_id', v_ator, 'acao', 'cancelado',
               'texto', 'Cancelado: o pedido ' || g.numero || ' foi devolvido a quem pediu, pelo quadro de pagamentos de terceiros. Motivo: ' || v_motivo))
       where id = t.id;
      -- o gatilho do título passa o pedido a "Devolvido", com o motivo, e escreve no histórico dos serviços
      return (select to_jsonb(x) from public.terceiros_pagamentos x where x.id = p_id);
    end if;
    -- título já cancelado e o pedido ainda não devolvido (não deveria acontecer): segue e devolve o pedido abaixo
  end if;

  v_prox := case g.status
    when 'solicitado' then array['em_analise', 'aceito', 'devolvido']
    when 'em_analise' then array['solicitado', 'aceito', 'devolvido']
    when 'aceito' then array['devolvido']
    when 'programado' then array['aceito', 'devolvido']   -- pedido programado de antes da P4, sem título
    when 'pago' then array['em_analise']                   -- pedido pago de antes da P4, sem título: reabrir pede o motivo
    else '{}'::text[] end;
  if not (p_para = any(v_prox)) then
    raise exception 'Este pagamento não pode ir de "%" para "%".', g.status, p_para using errcode = 'TP003';
  end if;
  if p_para = 'devolvido' and (v_motivo is null or length(v_motivo) < 5) then raise exception 'Diga o motivo da devolução (pelo menos 5 letras): quem pediu vai ler.' using errcode = 'TP004'; end if;
  if g.status = 'pago' and (v_motivo is null or length(v_motivo) < 5) then raise exception 'Para reabrir um pagamento já pago, diga o motivo (pelo menos 5 letras).' using errcode = 'TP004'; end if;

  if p_para = 'aceito' then
    if not (select public.pode_ver_valores()) then
      raise exception 'Aceitar o pedido cria o título nas Contas a pagar: é de quem tem a aba Financeiro e "Ver valores".' using errcode = 'TP009';
    end if;
    v_emp := nullif(btrim(coalesce(d->>'empresa', '')), '');
    if v_emp is not null and not exists (select 1 from public.fiscal_emitentes e where e.codigo = v_emp and e.ativo) then
      raise exception 'A empresa que paga não é válida: escolha ACN ou DETECH.' using errcode = 'TP006';
    end if;
    v_emp := coalesce(v_emp, g.empresa);
    if v_emp is null then raise exception 'Diga qual empresa paga: ACN ou DETECH.' using errcode = 'TP006'; end if;
    v_venc := g.vencimento;
    if v_venc is null then
      v_venc := v_hoje; v_conf := true; v_aviso := ' O pedido não diz o vencimento: confirme o dia nas Contas a pagar.';
    elsif v_venc < date '2026-12-01' then
      v_aviso := ' O vencimento do pedido (' || to_char(v_venc, 'DD/MM/YYYY') || ') é de antes do início das contas a pagar: confirme o dia.'; v_venc := v_hoje; v_conf := true;
    end if;
    v_entre := coalesce(g.documento, '') <> ''
      and exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = g.documento);
    insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, credor_nome, credor_doc, entre_empresas, vencimento, vencimento_original, vencimento_a_confirmar,
      valor, descricao, criado_por_id, historico)
    values (v_emp, 'terceiro', 'terceiro:' || g.id::text, 0, g.favorecido, g.documento, v_entre, v_venc, coalesce(g.vencimento, v_venc), v_conf,
      g.valor, 'Pagamento de terceiro ' || g.numero || case when nullif(btrim(g.nota_fiscal), '') is not null then ' · NF ' || btrim(g.nota_fiscal) else '' end, v_ator,
      jsonb_build_array(jsonb_build_object('em', v_agora, 'por', coalesce(v_nome, a->>'autor'), 'por_id', v_ator, 'acao', 'criado',
        'texto', 'Nasceu do pedido de pagamento de terceiro ' || g.numero || ', aceito pelo Financeiro.' || v_aviso)))
    returning id, numero into v_tid, v_tnum;
    v_texto := 'Aceito pelo Financeiro: virou o título ' || v_tnum || ' nas Contas a pagar (quem paga: ' || v_emp || '). Programar, aprovar e pagar é lá.' || v_aviso;
    update public.terceiros_pagamentos
       set status = 'aceito', status_desde = now(), atualizado_em = now(), atualizado_por = a->>'autor', empresa = v_emp, titulo_id = v_tid, titulo_numero = v_tnum,
           programado_para = null, pago_em = null, pago_por = null,
           historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', 'aceito', 'detalhe', v_texto))
     where id = p_id;
    return (select to_jsonb(x) from public.terceiros_pagamentos x where x.id = p_id);
  end if;

  v_texto := case p_para
    when 'em_analise' then case when g.status = 'pago' then 'Pagamento reaberto (era um pagamento de antes das Contas a pagar). Motivo: ' || v_motivo else 'Em análise no Financeiro' end
    when 'solicitado' then 'Voltou para Solicitado'
    when 'devolvido' then 'Devolvido a quem pediu. Motivo: ' || v_motivo end;
  update public.terceiros_pagamentos
     set status = p_para, status_desde = now(), atualizado_em = now(), atualizado_por = a->>'autor',
         programado_para = null, pago_em = null, pago_por = null,
         motivo_retorno = case when p_para = 'devolvido' then v_motivo else motivo_retorno end,
         historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', p_para, 'detalhe', v_texto))
   where id = p_id;
  if p_para = 'devolvido' or g.status = 'pago' then
    update public.terceiros_servicos s
       set historico = s.historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', 'pagamento_' || case when p_para = 'devolvido' then 'devolvido' else 'reaberto' end,
             'detalhe', case when p_para = 'devolvido' then 'Pagamento devolvido pelo Financeiro (' || g.numero || '). Motivo: ' || v_motivo || '. Dá para pedir de novo.'
                             else 'Pagamento reaberto pelo Financeiro (' || g.numero || '). Motivo: ' || v_motivo end))
     where s.pagamento_demanda_id = p_id;
  end if;
  return (select to_jsonb(x) from public.terceiros_pagamentos x where x.id = p_id);
end $function$;

-- ── 7. A porta única de gravação dos títulos (P2), com as origens novas ──
-- O que mudou em relação à P2: dividir vale também para o CT-e sem parcelas; o título da verba de viagem não se cancela à mão (CP033: acompanha a viagem); o do terceiro
-- cancelado por uma pessoa não se reabre (CP045: o pedido foi devolvido, pede-se de novo); a conferência de "este documento não se paga" (CP044) olha também o CT-e;
-- e o estorno refaz o acerto pela origem certa (nota, CT-e ou viagem). O resto é o texto da P2.
create or replace function public.financeiro_titulo_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_acao text := btrim(coalesce(p ->> 'acao', ''));
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_id uuid; v_carimbo timestamptz; t public.financeiro_titulos%rowtype;
  v_ator uuid; v_nome text; v_agora timestamptz := clock_timestamp();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_venc date; v_texto text; v_parc jsonb; v_k int; v_i int; v_soma bigint := 0; v_val numeric; v_d date;
  v_nums text[] := '{}'; v_num text; v_conflito text; v_nota text;
  v_conta public.contas_bancarias%rowtype; v_conta_id uuid; v_tr jsonb; v_trava jsonb;
  v_juros numeric; v_multa numeric; v_desc numeric; v_pago numeric; v_esperado numeric; v_comp text; v_comp_nome text; v_compras text[] := '{}';
  fmt constant text := 'DD/MM/YYYY';
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CP001';
  end if;
  begin
    v_id := nullif(p ->> 'id', '')::uuid;
    v_carimbo := nullif(p ->> 'atualizado_em', '')::timestamptz;
  exception when others then v_id := null;
  end;
  if v_id is null or v_acao not in ('vencimento', 'dividir', 'cancelar', 'reabrir', 'programar', 'desprogramar', 'desaprovar', 'liberar', 'pagar', 'estornar') then
    raise exception 'Faltam o título ou o que fazer com ele. Atualize a tela e tente de novo.' using errcode = 'CP002';
  end if;
  select * into t from public.financeiro_titulos where id = v_id for update;
  if not found then
    raise exception 'Não encontrei este título. Atualize a tela.' using errcode = 'CP003';
  end if;
  if v_carimbo is null or t.atualizado_em <> v_carimbo then
    raise exception 'Este título mudou depois que você o abriu (outra pessoa, ou o sistema por causa da nota). Leia de novo e confira.' using errcode = 'CP004';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');

  if v_acao in ('programar', 'pagar') then
    begin v_conta_id := nullif(p ->> 'conta_id', '')::uuid; exception when others then v_conta_id := null; end;
    select * into v_conta from public.contas_bancarias c where c.id = v_conta_id;
    if not found or not v_conta.ativo then
      raise exception 'Escolha uma conta bancária ativa (cadastro em Conciliação bancária › Contas bancárias).' using errcode = 'CP054';
    end if;
    if v_conta.empresa is distinct from t.empresa then
      raise exception 'A conta % é da %; o título é da %. Escolha uma conta da %.', v_conta.apelido, v_conta.empresa, t.empresa, t.empresa using errcode = 'CP053';
    end if;
  end if;
  if v_acao in ('liberar', 'pagar') then
    v_tr := public.financeiro_titulos_travas(array[t.chave]);
    v_trava := v_tr -> t.chave;
  end if;

  if v_acao = 'vencimento' then
    if t.situacao <> 'aberto' then raise exception 'Só se mexe no vencimento de título aberto.' using errcode = 'CP010'; end if;
    begin v_venc := nullif(p ->> 'vencimento', '')::date; exception when others then v_venc := null; end;
    if v_venc is null or v_venc < date '2020-01-01' or v_venc > v_hoje + 1830 then
      raise exception 'Informe um vencimento válido (de 2020 até 5 anos à frente).' using errcode = 'CP011';
    end if;
    if not t.vencimento_a_confirmar and v_venc = t.vencimento then
      raise exception 'O vencimento já é este dia. Nada mudou.' using errcode = 'CP012';
    end if;
    if not t.vencimento_a_confirmar and length(v_motivo) < 5 then
      raise exception 'Diga o motivo de mudar um vencimento que já estava certo (5 letras ou mais).' using errcode = 'CP013';
    end if;
    v_texto := case
      when t.vencimento_a_confirmar and v_venc = t.vencimento then 'Vencimento confirmado: ' || to_char(v_venc, fmt) || '.'
      when t.vencimento_a_confirmar then 'Vencimento confirmado: ' || to_char(v_venc, fmt) || ' (o provisório era ' || to_char(t.vencimento, fmt) || ').'
      else 'Vencimento mudado de ' || to_char(t.vencimento, fmt) || ' para ' || to_char(v_venc, fmt) || '.' end
      || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end;
    update public.financeiro_titulos
       set vencimento = v_venc, vencimento_a_confirmar = false, ajustado_em = v_agora, ajustado_por_id = v_ator, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'vencimento', 'texto', v_texto))
     where id = t.id;

  elsif v_acao = 'dividir' then
    if t.situacao <> 'aberto' or t.origem not in ('nota_sem_parcela', 'cte_sem_parcela') then
      raise exception 'Só se divide o título de uma nota ou de um conhecimento de frete sem parcelas, enquanto ele está aberto.' using errcode = 'CP020';
    end if;
    if t.programado_para is not null then
      raise exception 'Este título está programado para pagamento: tire da programação antes de dividir.' using errcode = 'CP024';
    end if;
    v_parc := p -> 'parcelas';
    if jsonb_typeof(v_parc) is distinct from 'array' or jsonb_array_length(v_parc) < 2 or jsonb_array_length(v_parc) > 36 then
      raise exception 'Divida em 2 a 36 parcelas.' using errcode = 'CP021';
    end if;
    v_k := jsonb_array_length(v_parc);
    for v_i in 1..v_k loop
      begin
        v_val := nullif(v_parc -> (v_i - 1) ->> 'valor', '')::numeric;
        v_d := nullif(v_parc -> (v_i - 1) ->> 'vencimento', '')::date;
      exception when others then v_val := null; v_d := null;
      end;
      if v_val is null or v_val <= 0 or v_val <> round(v_val, 2) then
        raise exception 'Parcela %: informe um valor maior que zero, com até dois centavos.', v_i using errcode = 'CP022';
      end if;
      if v_d is null or v_d < date '2020-01-01' or v_d > v_hoje + 1830 then
        raise exception 'Parcela %: informe um vencimento válido (de 2020 até 5 anos à frente).', v_i using errcode = 'CP022';
      end if;
      v_soma := v_soma + round(v_val * 100)::bigint;
    end loop;
    if v_soma <> round(t.valor * 100)::bigint then
      raise exception 'A soma das parcelas (%) não é o valor do título (%).', public.financeiro_reais(v_soma / 100.0), public.financeiro_reais(t.valor) using errcode = 'CP023';
    end if;
    for v_i in 1..v_k loop
      v_val := (v_parc -> (v_i - 1) ->> 'valor')::numeric;
      v_d := (v_parc -> (v_i - 1) ->> 'vencimento')::date;
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, fornecedor_id, credor_nome, credor_doc, entre_empresas, nota_numero, nota_serie,
        emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, ajustado_em, ajustado_por_id, historico)
      values (t.empresa, case when t.origem = 'cte_sem_parcela' then 'cte_dividida' else 'nota_dividida' end, t.chave, v_i, v_k, t.fornecedor_id, t.credor_nome, t.credor_doc, t.entre_empresas,
        t.nota_numero, t.nota_serie, t.emissao_dia, v_d, v_d, false, v_val, v_agora, v_ator,
        jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criado',
          'texto', 'Nasceu da divisão do título ' || t.numero || ' (parcela ' || v_i || ' de ' || v_k || ').')))
      returning numero into v_num;
      v_nums := v_nums || v_num;
    end loop;
    update public.financeiro_titulos
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_origem = 'pessoa', atualizado_em = v_agora,
           cancelado_motivo = 'Dividido em ' || v_k || ' parcelas: ' || array_to_string(v_nums, ', ') || '.' || case when v_motivo <> '' then ' ' || v_motivo else '' end,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'dividido',
             'texto', 'Dividido em ' || v_k || ' parcelas: ' || array_to_string(v_nums, ', ') || '.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = t.id;

  elsif v_acao = 'cancelar' then
    if t.situacao <> 'aberto' then raise exception 'Só se cancela título aberto.' using errcode = 'CP030'; end if;
    if t.origem = 'viagem_verba' then
      raise exception 'O título da verba de viagem acompanha a viagem: ele se cancela sozinho quando a verba muda ou a viagem sai do provisionamento.' using errcode = 'CP033';
    end if;
    if t.programado_para is not null then
      raise exception 'Este título está programado para pagamento: tire da programação antes de cancelar.' using errcode = 'CP032';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo do cancelamento (5 letras ou mais).' using errcode = 'CP031'; end if;
    update public.financeiro_titulos
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_motivo = v_motivo, cancelado_origem = 'pessoa', atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'cancelado',
             'texto', case when t.origem = 'terceiro' then 'Cancelado (o pedido de pagamento volta a quem pediu, como devolvido). Motivo: ' else 'Cancelado. Motivo: ' end || v_motivo))
     where id = t.id;

  elsif v_acao = 'reabrir' then
    if t.situacao <> 'cancelado' then raise exception 'Este título não está cancelado.' using errcode = 'CP040'; end if;
    if t.cancelado_origem is distinct from 'pessoa' then
      raise exception 'Quem cancelou este título foi o sistema, por causa do documento de origem (%). Ele volta sozinho se o documento mudar.', coalesce(t.cancelado_motivo, 'sem motivo') using errcode = 'CP041';
    end if;
    if t.origem = 'terceiro' then
      raise exception 'Este título veio de um pedido de pagamento de terceiro, e cancelá-lo devolveu o pedido a quem pediu: para pagar, quem pediu pede de novo.' using errcode = 'CP045';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de reabrir (5 letras ou mais).' using errcode = 'CP042'; end if;
    v_nota := coalesce(public.financeiro_titulos_motivo_da_nota(t.chave), public.financeiro_titulos_motivo_do_cte(t.chave));
    if v_nota is not null then
      raise exception 'O documento deste título não se paga: %', v_nota using errcode = 'CP044';
    end if;
    select string_agg(o.numero, ', ' order by o.numero) into v_conflito
      from public.financeiro_titulos o
     where o.chave = t.chave and o.situacao in ('aberto', 'pago') and o.id <> t.id
       and ((o.origem = t.origem and o.parcela_n = t.parcela_n)
         or (t.origem in ('nota_sem_parcela', 'cte_sem_parcela') and o.origem in ('nota_dividida', 'nota_parcela', 'cte_dividida', 'cte_parcela'))
         or (t.origem in ('nota_dividida', 'cte_dividida') and o.origem in ('nota_sem_parcela', 'nota_parcela', 'cte_sem_parcela', 'cte_parcela')));
    if v_conflito is not null then
      raise exception 'Já há título aberto ou pago para esta mesma dívida (%). Para não pagar duas vezes, este não se reabre.', v_conflito using errcode = 'CP043';
    end if;
    update public.financeiro_titulos
       set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
           programado_para = null, programado_conta_id = null, programado_em = null, programado_por_id = null, aprovado_em = null, aprovado_por_id = null, aprovado_limite = null,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'reaberto', 'texto', 'Reaberto. Motivo: ' || v_motivo))
     where id = t.id;

  elsif v_acao = 'programar' then
    if t.situacao <> 'aberto' then raise exception 'Só se programa título aberto.' using errcode = 'CP050'; end if;
    if t.antes_do_inicio then
      raise exception 'Este título vence antes de 01/12/2026 (quem pagava era o Focco): não se programa por aqui.' using errcode = 'CP055';
    end if;
    if t.vencimento_a_confirmar then
      raise exception 'Confirme o vencimento antes de programar o pagamento.' using errcode = 'CP051';
    end if;
    if t.aprovado_em is not null then
      raise exception 'Este título já está aprovado: para mudar o dia ou a conta, tire da programação antes (a aprovação é desfeita).' using errcode = 'CP052';
    end if;
    begin v_d := nullif(p ->> 'programado_para', '')::date; exception when others then v_d := null; end;
    if v_d is null or v_d < v_hoje or v_d > v_hoje + 1830 then
      raise exception 'Informe o dia do pagamento, de hoje em diante.' using errcode = 'CP056';
    end if;
    update public.financeiro_titulos
       set programado_para = v_d, programado_conta_id = v_conta.id, programado_em = v_agora, programado_por_id = v_ator, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'programado',
             'texto', case when t.programado_para is null then 'Programado para ' else 'Programação mudada para ' end || to_char(v_d, fmt) || ', na conta ' || v_conta.apelido || '.'))
     where id = t.id;

  elsif v_acao = 'desprogramar' then
    if t.situacao <> 'aberto' or t.programado_para is null then raise exception 'Este título não está programado.' using errcode = 'CP057'; end if;
    if t.aprovado_em is not null and length(v_motivo) < 5 then
      raise exception 'O título já está aprovado: diga o motivo de tirá-lo da programação (5 letras ou mais). A aprovação será desfeita.' using errcode = 'CP058';
    end if;
    update public.financeiro_titulos
       set programado_para = null, programado_conta_id = null, programado_em = null, programado_por_id = null, aprovado_em = null, aprovado_por_id = null, aprovado_limite = null,
           atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'desprogramado',
             'texto', 'Tirado da programação' || case when t.aprovado_em is not null then ' (a aprovação foi desfeita)' else '' end || '.'
               || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = t.id;

  elsif v_acao = 'desaprovar' then
    if t.situacao <> 'aberto' or t.aprovado_em is null then raise exception 'Este título não está aprovado.' using errcode = 'CP061'; end if;
    if not public.financeiro_pode_aprovar(t.valor) then
      raise exception 'Desfazer a aprovação é de quem aprova este valor (%).', public.financeiro_reais(t.valor) using errcode = 'CP062';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de desfazer a aprovação (5 letras ou mais).' using errcode = 'CP063'; end if;
    update public.financeiro_titulos
       set aprovado_em = null, aprovado_por_id = null, aprovado_limite = null, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'desaprovado', 'texto', 'Aprovação desfeita. Motivo: ' || v_motivo))
     where id = t.id;

  elsif v_acao = 'liberar' then
    if t.situacao <> 'aberto' then raise exception 'Só se libera título aberto.' using errcode = 'CP073'; end if;
    if not public.financeiro_pode_liberar() then
      raise exception 'Liberar o pagamento travado pela diferença é do Admin e do gerente da alçada.' using errcode = 'CP070';
    end if;
    if v_trava is null or t.trava_liberada_assinatura is not distinct from (v_trava ->> 'assinatura') then
      raise exception 'Este título não está travado pela conferência da nota com o pedido.' using errcode = 'CP071';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de liberar o pagamento apesar da diferença (5 letras ou mais).' using errcode = 'CP072'; end if;
    select string_agg((l ->> 'numero_pedido') || ': ' || replace(to_char((l ->> 'diferenca_pct')::numeric, 'FMS990.00'), '.', ',') || '%', '; ') into v_texto
      from jsonb_array_elements(v_trava -> 'linhas') l;
    update public.financeiro_titulos
       set trava_liberada_em = v_agora, trava_liberada_por_id = v_ator, trava_liberada_motivo = v_motivo, trava_liberada_assinatura = v_trava ->> 'assinatura', atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'liberado',
             'texto', 'Pagamento liberado apesar da diferença da nota com o pedido (' || coalesce(v_texto, '') || '). Motivo: ' || v_motivo))
     where id = t.id;

  elsif v_acao = 'pagar' then
    if t.situacao <> 'aberto' then raise exception 'Só se dá baixa em título aberto.' using errcode = 'CP080'; end if;
    if t.aprovado_em is null then raise exception 'Este título ainda não foi aprovado: só se paga título aprovado.' using errcode = 'CP081'; end if;
    if v_trava is not null and t.trava_liberada_assinatura is distinct from (v_trava ->> 'assinatura') then
      raise exception 'O pagamento está travado: o valor da nota foge da tolerância em relação ao pedido. Peça a liberação ao Admin ou ao gerente da alçada.' using errcode = 'CP082';
    end if;
    begin v_d := nullif(p ->> 'pago_em', '')::date; exception when others then v_d := null; end;
    if v_d is null or v_d < date '2020-01-01' or v_d > v_hoje then
      raise exception 'Informe o dia em que o pagamento foi feito (até hoje).' using errcode = 'CP083';
    end if;
    begin
      v_juros := coalesce(nullif(p ->> 'juros', '')::numeric, 0);
      v_multa := coalesce(nullif(p ->> 'multa', '')::numeric, 0);
      v_desc := coalesce(nullif(p ->> 'desconto', '')::numeric, 0);
      v_pago := nullif(p ->> 'valor_pago', '')::numeric;
    exception when others then v_pago := null;
    end;
    if v_juros < 0 or v_multa < 0 or v_desc < 0 or v_juros <> round(v_juros, 2) or v_multa <> round(v_multa, 2) or v_desc <> round(v_desc, 2) then
      raise exception 'Juros, multa e desconto: zero ou mais, com até dois centavos.' using errcode = 'CP084';
    end if;
    v_esperado := t.valor + v_juros + v_multa - v_desc;
    if v_pago is null or v_esperado <= 0 or v_pago <> v_esperado then
      raise exception 'O valor pago (%) tem de ser o valor do título mais juros e multa, menos o desconto (%). Pagamento em parte: divida o título antes.',
        public.financeiro_reais(v_pago), public.financeiro_reais(v_esperado) using errcode = 'CP085';
    end if;
    v_comp := btrim(coalesce(p ->> 'comprovante', ''));
    v_comp_nome := nullif(btrim(coalesce(p ->> 'comprovante_nome', '')), '');
    if v_comp not like 'privado:contas-a-pagar/' || t.id::text || '/%' then
      raise exception 'Anexe o comprovante do pagamento.' using errcode = 'CP086';
    end if;
    update public.financeiro_titulos
       set situacao = 'pago', pago_em = v_d, pago_conta_id = v_conta.id, valor_pago = v_pago, juros = nullif(v_juros, 0), multa = nullif(v_multa, 0), desconto = nullif(v_desc, 0),
           comprovante = v_comp, comprovante_nome = coalesce(v_comp_nome, 'comprovante'), baixa_em = v_agora, baixa_por_id = v_ator, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'pago',
             'texto', 'Pago em ' || to_char(v_d, fmt) || ' na conta ' || v_conta.apelido || ': ' || public.financeiro_reais(v_pago)
               || case when v_juros > 0 or v_multa > 0 or v_desc > 0 then ' (título ' || public.financeiro_reais(t.valor)
                    || case when v_juros > 0 then ', juros ' || public.financeiro_reais(v_juros) else '' end
                    || case when v_multa > 0 then ', multa ' || public.financeiro_reais(v_multa) else '' end
                    || case when v_desc > 0 then ', desconto ' || public.financeiro_reais(v_desc) else '' end || ')' else '' end || '.'))
     where id = t.id;
    v_compras := public.financeiro_titulos_marcar_compras(t.chave);

  else
    if t.situacao <> 'pago' then raise exception 'Este título não está pago.' using errcode = 'CP090'; end if;
    if not public.financeiro_pode_liberar() then
      raise exception 'Estornar a baixa é do Admin e do gerente da alçada.' using errcode = 'CP091';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo do estorno (5 letras ou mais).' using errcode = 'CP092'; end if;
    update public.financeiro_titulos
       set situacao = 'aberto', pago_em = null, pago_conta_id = null, valor_pago = null, juros = null, multa = null, desconto = null, comprovante = null, comprovante_nome = null,
           baixa_em = null, baixa_por_id = null, programado_para = null, programado_conta_id = null, programado_em = null, programado_por_id = null,
           aprovado_em = null, aprovado_por_id = null, aprovado_limite = null, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'estornado',
             'texto', 'Baixa estornada (era o pagamento de ' || to_char(t.pago_em, fmt) || ', ' || public.financeiro_reais(t.valor_pago) || '). O título voltou a "A pagar". Motivo: ' || v_motivo,
             'comprovante', t.comprovante, 'comprovante_nome', t.comprovante_nome))
     where id = t.id;
    perform public.financeiro_titulos_marcar_compras(t.chave);
    -- de volta a aberto, o título passa de novo pela regra da origem: se o documento deixou de valer depois do pagamento, ele é cancelado pelo sistema, não fica como dívida
    if t.origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida') then
      perform public.financeiro_titulos_sincronizar(t.chave);
    elsif t.origem in ('cte_parcela', 'cte_sem_parcela', 'cte_dividida') then
      perform public.financeiro_titulos_sincronizar_cte(t.chave);
    elsif t.origem = 'viagem_verba' then
      perform public.financeiro_titulos_sincronizar_viagem(split_part(t.chave, ':', 2)::uuid, false);
    end if;
  end if;

  return jsonb_build_object('ok', true, 'id', t.id, 'numero', t.numero, 'numeros', to_jsonb(v_nums), 'compras_pagas', to_jsonb(v_compras),
    'atualizado_em', (select x.atualizado_em from public.financeiro_titulos x where x.id = t.id));
end;
$function$;

-- ── 8. "Conferir com as notas" passa também pelos conhecimentos de frete e pelas viagens que já têm título ──
create or replace function public.financeiro_titulos_refazer()
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  k text; r jsonb; v_notas int := 0; v_ctes int := 0; v_viagens int := 0; v_criados int := 0; v_cancelados int := 0; v_reabertos int := 0; vid uuid;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CP001';
  end if;
  for k in select chave from public.fiscal_entradas order by emissao_dia, chave loop
    r := public.financeiro_titulos_sincronizar(k);
    v_notas := v_notas + 1;
    v_criados := v_criados + coalesce((r ->> 'criados')::int, 0);
    v_cancelados := v_cancelados + coalesce((r ->> 'cancelados')::int, 0);
    v_reabertos := v_reabertos + coalesce((r ->> 'reabertos')::int, 0);
  end loop;
  for k in select chave from public.fiscal_ctes order by emissao_dia, chave loop
    r := public.financeiro_titulos_sincronizar_cte(k);
    v_ctes := v_ctes + 1;
    v_criados := v_criados + coalesce((r ->> 'criados')::int, 0);
    v_cancelados := v_cancelados + coalesce((r ->> 'cancelados')::int, 0);
    v_reabertos := v_reabertos + coalesce((r ->> 'reabertos')::int, 0);
  end loop;
  for vid in select distinct split_part(chave, ':', 2)::uuid from public.financeiro_titulos where origem = 'viagem_verba' loop
    r := public.financeiro_titulos_sincronizar_viagem(vid, false);
    v_viagens := v_viagens + 1;
    v_criados := v_criados + coalesce((r ->> 'criados')::int, 0);
    v_cancelados := v_cancelados + coalesce((r ->> 'cancelados')::int, 0);
    v_reabertos := v_reabertos + coalesce((r ->> 'reabertos')::int, 0);
  end loop;
  return jsonb_build_object('notas', v_notas, 'ctes', v_ctes, 'viagens', v_viagens, 'criados', v_criados, 'cancelados', v_cancelados, 'reabertos', v_reabertos);
end;
$function$;

-- ── 9. A leitura dos títulos traz também a origem: o pedido de terceiro, o conhecimento de frete e a viagem ──
-- Mantida em quatro partes juntadas com || (jsonb_build_object aceita no máximo 100 argumentos: lição de 10/12/2026).
create or replace function public.financeiro_titulos_ler(p_ids uuid[] default null::uuid[])
returns jsonb
language plpgsql
stable
set search_path to 'public', 'pg_temp'
as $function$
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
      ) || jsonb_build_object(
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
      ) || jsonb_build_object(
        'descricao', t.descricao, 'categoria_id', t.categoria_id, 'categoria', cat.nome, 'competencia', t.competencia,
        'rateio', case when t.rateio is null then null else (
          select coalesce(jsonb_agg(jsonb_build_object('centro_custo_id', r ->> 'centro_custo_id', 'percentual', (r ->> 'percentual')::numeric, 'codigo', cc.codigo, 'nome', cc.nome)), '[]'::jsonb)
            from jsonb_array_elements(t.rateio) r left join public.centros_custo cc on cc.id = (r ->> 'centro_custo_id')::uuid) end,
        'referente_tipo', t.referente_tipo, 'referente_id', t.referente_id, 'referente_descricao', t.referente_descricao,
        'conta_fixa_id', t.conta_fixa_id, 'conta_fixa_numero', cf.numero, 'valor_a_confirmar', t.valor_a_confirmar,
        'anexo', t.anexo, 'anexo_nome', t.anexo_nome, 'criado_por', uc.nome
      ) || jsonb_build_object(
        'pedido_terceiro', case when t.origem = 'terceiro' then (
          select jsonb_build_object('id', g.id, 'numero', g.numero, 'status', g.status, 'nota_fiscal', g.nota_fiscal, 'forma', g.forma, 'tipo', g.tipo,
                   'dados_pagamento', g.dados_pagamento, 'solicitante', g.solicitante_nome, 'documento', g.documento,
                   'servicos', case when p_ids is null then null else g.resumo end, 'observacao', case when p_ids is null then null else g.observacao end)
            from public.terceiros_pagamentos g where g.titulo_id = t.id) end,
        'cte', case when t.origem in ('cte_parcela', 'cte_sem_parcela', 'cte_dividida') then (
          select jsonb_build_object('chave', c.chave, 'numero', c.numero, 'origem', c.origem, 'destino', c.destino, 'remetente', c.remetente_nome, 'destinatario', c.destinatario_nome,
                   'tomador', c.tomador_nome, 'notas', to_jsonb(c.nfe_chaves), 'so_pdf', c.so_pdf, 'valor_prestacao', cv.valor_prestacao, 'valor_receber', cv.valor_receber)
            from public.fiscal_ctes c left join public.fiscal_ctes_valores cv on cv.chave = c.chave where c.chave = t.chave) end,
        'viagem', case when t.origem = 'viagem_verba' then (
          select jsonb_build_object('id', vg.id, 'titulo', vg.titulo, 'data_saida', vg.data_saida, 'status', vg.status, 'verba_total', vg.verba_total,
                   'verba_liberada_valor', vg.verba_liberada_valor, 'verba_liberada_por', vg.verba_liberada_por)
            from public.viagens vg where vg.id::text = split_part(t.chave, ':', 2)) end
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
$function$;

-- ── 10. Os pedidos de terceiro que estavam PROGRAMADOS no quadro passam para as Contas a pagar (decisão do Matheus: viram título "A pagar") ──
-- Só os que dizem a empresa (o título não nasce sem ela). Ficam "A pagar", sem a programação: no título, programar pede a conta bancária. Em nome do Matheus (regra de autoria).
do $$
declare
  g record; v_tid uuid; v_tnum text; v_ator uuid; v_nome text; v_venc date; v_conf boolean; v_texto text; v_n int := 0;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date; v_agora timestamptz := clock_timestamp();
begin
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.nome ilike 'matheus spinelli%' order by u.nome limit 1;
  v_nome := coalesce(v_nome, 'MATHEUS SPINELLI');
  for g in select * from public.terceiros_pagamentos where status = 'programado' and titulo_id is null and empresa is not null order by numero for update loop
    v_venc := coalesce(g.vencimento, g.programado_para); v_conf := false;
    if v_venc is null or v_venc < date '2026-12-01' then v_venc := v_hoje; v_conf := true; end if;
    v_texto := 'Passou do quadro de pagamentos de terceiros para as Contas a pagar em 11/12/2026: o pedido ' || g.numero || ' estava programado'
      || case when g.programado_para is not null then ' para ' || to_char(g.programado_para, 'DD/MM/YYYY') else '' end
      || ' no quadro. Programe de novo nas Contas a pagar, escolhendo a conta bancária.';
    insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, credor_nome, credor_doc, entre_empresas, vencimento, vencimento_original, vencimento_a_confirmar,
      valor, descricao, criado_por_id, historico)
    values (g.empresa, 'terceiro', 'terceiro:' || g.id::text, 0, g.favorecido, g.documento,
      coalesce(g.documento, '') <> '' and exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = g.documento),
      v_venc, coalesce(g.vencimento, v_venc), v_conf, g.valor,
      'Pagamento de terceiro ' || g.numero || case when nullif(btrim(g.nota_fiscal), '') is not null then ' · NF ' || btrim(g.nota_fiscal) else '' end, v_ator,
      jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criado', 'texto', v_texto, 'programado_antes', g.programado_para, 'migracao_p4', true)))
    returning id, numero into v_tid, v_tnum;
    update public.terceiros_pagamentos
       set status = 'aceito', status_desde = now(), atualizado_em = now(), atualizado_por = v_nome, titulo_id = v_tid, titulo_numero = v_tnum, programado_para = null,
           historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', v_nome, 'acao', 'aceito', 'detalhe', v_texto || ' Título ' || v_tnum || '.'))
     where id = g.id;
    v_n := v_n + 1;
  end loop;
  raise notice 'P4: % pedido(s) de terceiro programado(s) passaram para as Contas a pagar.', v_n;
end $$;
