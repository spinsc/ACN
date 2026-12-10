-- Contas a pagar, fatia P1 (10/12/2026, plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md; decisões do Matheus Spinelli no mesmo dia, as quatro na opção recomendada):
--   1) A NOTA MANDA: cada parcela escrita no XML da nota de entrada vira um título a pagar, sozinha, quando a nota é guardada.
--   2) Nota SEM parcela no XML: nasce UM título com o valor total da nota, vencimento provisório no dia da emissão e a marca "vencimento a confirmar";
--      o Financeiro confirma o dia ou divide em parcelas.
--   3) Início: o que vence antes de 01/12/2026 fica "antes do início" (o Focco pagava), fora dos totais da tela.
--   4) Quem vê: o Financeiro (com "Ver valores") e o Admin.
-- Não paga nada (pagar, aprovar e travar é a P2). Remessa de cliente, nota cancelada na Fazenda e nota não autorizada não geram título, e cancelam o que estava aberto;
-- o título que o SISTEMA cancelou por causa da nota volta sozinho se a nota deixar de ser remessa (reclassificada). Nada se apaga.
--
-- Peças:
--   financeiro_titulos                      a tabela (uma linha por título; empresa obrigatória, regra dos dois CNPJ). Leitura: Financeiro com "Ver valores" e Admin. SEM política de gravação.
--   financeiro_titulos_motivo_da_nota(c)    por que uma nota não se paga (nulo = paga). Interna.
--   financeiro_titulos_sincronizar(c)       acerta os títulos de UMA nota (cria, cancela, reabre). Interna, idempotente.
--   gatilhos ADIADOS nas tabelas da nota     disparam o acerto no fim da gravação, quando a nota, os valores, as parcelas e os itens já estão todos lá.
--   financeiro_titulos_ler(ids)             a leitura da tela (com o tipo da nota e os pedidos ligados pela E7).
--   financeiro_titulo_gravar(p)             a ÚNICA porta das pessoas: vencimento, dividir, cancelar e reabrir (tudo ou nada, confere o carimbo, erros CP001 a CP044).
--   financeiro_titulos_refazer()            refaz o acerto de todas as notas (o botão "Conferir com as notas").
--
-- Também aqui (defeito da E7 achado ao desenhar esta fatia, 10/12/2026): a ligação nota × pedido (`compras_entregas_notas`) apontava para a nota com ON DELETE RESTRICT, e o XML que chega
-- depois de um registro "só PDF" APAGA e regrava a nota na mesma gravação: com a nota só-PDF ligada a um pedido, guardar o XML falharia inteiro. A chave passa a ser conferida no fim da
-- gravação (NO ACTION, adiada): apagar e regravar a mesma nota passa; apagar uma nota ligada sem regravar continua recusado. Em 10/12/2026 não havia nenhuma nota só-PDF.

-- ═══ A tabela ═══════════════════════════════════════════════════════════════════════════════
create sequence if not exists public.financeiro_titulos_seq;

create table if not exists public.financeiro_titulos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('TP-' || lpad(nextval('public.financeiro_titulos_seq')::text, 5, '0')),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,   -- quem deve: o CNPJ do destinatário da nota (nunca digitado, nunca ACN por padrão)
  origem text not null check (origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida')),
  -- a nota de entrada. Sem chave estrangeira DE PROPÓSITO: o XML que chega depois de um registro só-PDF apaga e regrava a nota, e o título tem de sobreviver a isso.
  chave text not null,
  parcela_n integer not null default 0,           -- nota_parcela: o número da parcela no XML; nota_sem_parcela: 0; nota_dividida: 1..k
  parcela_numero text,                            -- o número da duplicata como o XML escreve (ex.: "001")
  parcelas_total integer,                         -- quantas parcelas a nota (ou a divisão) tem, para "1 de 3"
  fornecedor_id uuid references public.compras_fornecedores(id) on delete set null,
  credor_nome text not null,
  credor_doc text,
  entre_empresas boolean not null default false,  -- a nota foi emitida pela outra empresa do grupo: entra no total de cada empresa, mas não no somado
  nota_numero bigint,
  nota_serie integer,
  emissao_dia date,
  vencimento date not null,
  vencimento_original date,                       -- o que a nota dizia (ou o provisório, na nota sem parcela)
  vencimento_a_confirmar boolean not null default false,
  valor numeric(14, 2) not null check (valor > 0),
  situacao text not null default 'aberto' check (situacao in ('aberto', 'cancelado')),
  antes_do_inicio boolean generated always as (vencimento < date '2026-12-01') stored,   -- decisão 3: antes de 01/12/2026 quem pagava era o Focco
  ajustado_em timestamptz,                        -- uma pessoa mudou o vencimento: a nota não regrava mais este título
  ajustado_por_id uuid references public.auth_usuarios(id) on delete set null,
  cancelado_em timestamptz,
  cancelado_por_id uuid references public.auth_usuarios(id) on delete set null,
  cancelado_motivo text,
  cancelado_origem text check (cancelado_origem in ('pessoa', 'nota', 'troca')),   -- pessoa; nota (cancelada, não autorizada, remessa); troca (a nota passou a ter parcelas)
  historico jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check ((situacao = 'cancelado') = (cancelado_em is not null))
);
comment on table public.financeiro_titulos is 'Contas a pagar (P1, 10/12/2026): um título por parcela da nota de entrada (ou um, a confirmar, pela nota sem parcela). Só as funções financeiro_* gravam.';

-- um título aberto por parcela (ou por nota sem parcela, ou por parcela da divisão)
create unique index if not exists financeiro_titulos_aberto_uk on public.financeiro_titulos (chave, origem, parcela_n) where situacao = 'aberto';
create index if not exists financeiro_titulos_chave_idx on public.financeiro_titulos (chave);
create index if not exists financeiro_titulos_vencimento_idx on public.financeiro_titulos (vencimento) where situacao = 'aberto';

alter table public.financeiro_titulos enable row level security;
drop policy if exists financeiro_titulos_le on public.financeiro_titulos;
create policy financeiro_titulos_le on public.financeiro_titulos for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
revoke all on public.financeiro_titulos from anon;
revoke insert, update, delete, truncate, references, trigger on public.financeiro_titulos from authenticated;
revoke all on sequence public.financeiro_titulos_seq from anon, authenticated;

-- ═══ Por que uma nota não se paga (nulo = paga) ══════════════════════════════════════════════
-- Cancelada: evento 110111 aceito pela Fazenda (135, 136, 155) ou sem situação no arquivo, a mesma conta de FiscalArquivo.ts e de compras_nota_valida.
-- Remessa: o tipo confirmado (E3) ou, enquanto ninguém classificou, a própria nota (todos os itens com CFOP 5901/6901, a mesma regra do documento da E3): assim a remessa não gera
-- título para depois ser cancelado.
create or replace function public.financeiro_titulos_motivo_da_nota(p_chave text)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case
    when exists (select 1 from public.fiscal_entradas_eventos v where v.chave = p_chave and v.tp_evento = '110111' and (v.cstat is null or v.cstat in ('135', '136', '155')))
      then 'A nota foi cancelada na Fazenda.'
    when e.autorizada is false then 'A nota não foi autorizada na Fazenda.'
    when t.tipo = 'remessa_cliente' then 'A nota é remessa de cliente: não se paga.'
    when t.tipo is null
     and exists (select 1 from public.fiscal_entradas_itens i where i.chave = p_chave)
     and not exists (select 1 from public.fiscal_entradas_itens i where i.chave = p_chave and coalesce(i.cfop, '') not in ('5901', '6901'))
      then 'A nota é remessa de cliente (CFOP 5901/6901): não se paga.'
  end
  from public.fiscal_entradas e
  left join public.fiscal_entradas_tipos t on t.chave = e.chave
  where e.chave = p_chave;
$$;
revoke all on function public.financeiro_titulos_motivo_da_nota(text) from public, anon, authenticated;

-- ═══ Acerta os títulos de UMA nota ════════════════════════════════════════════════════════════
create or replace function public.financeiro_titulos_sincronizar(p_chave text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  e record; v_motivo text; v_np int; v_valor numeric; v_credor text; v_entre boolean;
  v_criados int := 0; v_cancelados int := 0; v_reabertos int := 0; v_n int;
  v_agora timestamptz := clock_timestamp();
begin
  select * into e from public.fiscal_entradas where chave = p_chave;
  if not found or e.empresa is null then
    return jsonb_build_object('criados', 0, 'cancelados', 0, 'reabertos', 0);   -- a nota só-PDF que está sendo trocada pelo XML: o regravar dispara de novo
  end if;
  v_motivo := public.financeiro_titulos_motivo_da_nota(p_chave);
  v_credor := coalesce((select nullif(btrim(f.nome), '') from public.compras_fornecedores f where f.id = e.fornecedor_id), nullif(btrim(e.emitente_nome), ''), 'Fornecedor sem nome');
  v_entre := coalesce(e.emitente_cnpj, '') <> ''
    and exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = e.emitente_cnpj);

  if v_motivo is not null then
    update public.financeiro_titulos t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_motivo = v_motivo, cancelado_origem = 'nota', atualizado_em = v_agora,
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'Cancelado sozinho: ' || v_motivo))
     where t.chave = p_chave and t.situacao = 'aberto';
    get diagnostics v_cancelados = row_count;
    return jsonb_build_object('criados', 0, 'cancelados', v_cancelados, 'reabertos', 0);
  end if;

  select count(*) into v_np from public.fiscal_entradas_parcelas p where p.chave = p_chave and coalesce(p.valor, 0) > 0;

  -- o que o sistema cancelou por causa da nota e a nota deixou de justificar (reclassificada) volta a valer, no mesmo título
  update public.financeiro_titulos t
     set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
         historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'reaberto', 'texto', 'Reaberto sozinho: a nota voltou a ser paga (' || coalesce(t.cancelado_motivo, '') || ' deixou de valer).'))
   where t.chave = p_chave and t.situacao = 'cancelado' and t.cancelado_origem = 'nota'
     and (case when v_np > 0 then t.origem = 'nota_parcela' else t.origem <> 'nota_parcela' end)
     and not exists (select 1 from public.financeiro_titulos o where o.chave = t.chave and o.origem = t.origem and o.parcela_n = t.parcela_n and o.situacao = 'aberto');
  get diagnostics v_reabertos = row_count;

  if v_np > 0 then
    -- a nota tem as parcelas escritas (o XML chegou depois do só-PDF): o título provisório e a divisão dele deixam de valer
    update public.financeiro_titulos t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_origem = 'troca', atualizado_em = v_agora,
           cancelado_motivo = 'A nota tem as parcelas escritas no XML: este título foi trocado pelas parcelas.',
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'Trocado pelas parcelas escritas no XML da nota.'))
     where t.chave = p_chave and t.situacao = 'aberto' and t.origem in ('nota_sem_parcela', 'nota_dividida');
    get diagnostics v_n = row_count;
    v_cancelados := v_cancelados + v_n;

    insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcela_numero, parcelas_total, fornecedor_id, credor_nome, credor_doc, entre_empresas,
      nota_numero, nota_serie, emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, historico)
    select e.empresa, 'nota_parcela', p_chave, p.n, nullif(btrim(p.numero), ''), v_np, e.fornecedor_id, v_credor, nullif(e.emitente_cnpj, ''), v_entre,
           e.numero, e.serie, e.emissao_dia, coalesce(p.vencimento, e.emissao_dia, v_agora::date), coalesce(p.vencimento, e.emissao_dia, v_agora::date), p.vencimento is null, round(p.valor, 2),
           jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'criado',
             'texto', 'Nasceu da parcela ' || coalesce(nullif(btrim(p.numero), ''), p.n::text) || ' da nota ' || coalesce(e.numero::text, '') || '.'
               || case when p.vencimento is null then ' A nota não traz o vencimento desta parcela: confirme o dia.' else '' end))
      from public.fiscal_entradas_parcelas p
     where p.chave = p_chave and coalesce(p.valor, 0) > 0
       and not exists (select 1 from public.financeiro_titulos t where t.chave = p_chave and t.origem = 'nota_parcela' and t.parcela_n = p.n);
    get diagnostics v_criados = row_count;
    update public.financeiro_titulos t set parcelas_total = v_np where t.chave = p_chave and t.origem = 'nota_parcela' and t.parcelas_total is distinct from v_np;
  else
    select valor_nf into v_valor from public.fiscal_entradas_valores where chave = p_chave;
    if coalesce(v_valor, 0) > 0
       and not exists (select 1 from public.financeiro_titulos t where t.chave = p_chave and t.origem in ('nota_sem_parcela', 'nota_dividida')) then
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, fornecedor_id, credor_nome, credor_doc, entre_empresas,
        nota_numero, nota_serie, emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, historico)
      values (e.empresa, 'nota_sem_parcela', p_chave, 0, 1, e.fornecedor_id, v_credor, nullif(e.emitente_cnpj, ''), v_entre,
        e.numero, e.serie, e.emissao_dia, coalesce(e.emissao_dia, v_agora::date), coalesce(e.emissao_dia, v_agora::date), true, round(v_valor, 2),
        jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'criado',
          'texto', 'Nasceu da nota ' || coalesce(e.numero::text, '') || ', que não traz parcelas no XML: o vencimento é o dia da emissão até alguém confirmar.')));
      get diagnostics v_criados = row_count;
    elsif coalesce(v_valor, 0) > 0 then
      -- o valor da nota mudou (o XML chegou depois do só-PDF) e ninguém mexeu no título ainda
      update public.financeiro_titulos t set valor = round(v_valor, 2), atualizado_em = v_agora,
             historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'valor', 'texto', 'O valor acompanhou o da nota.'))
       where t.chave = p_chave and t.situacao = 'aberto' and t.origem = 'nota_sem_parcela' and t.ajustado_em is null and t.valor <> round(v_valor, 2);
    end if;
  end if;

  -- o credor acompanha a nota (o fornecedor pode ser ligado ao cadastro depois, E2)
  update public.financeiro_titulos t
     set fornecedor_id = e.fornecedor_id, credor_nome = v_credor, credor_doc = nullif(e.emitente_cnpj, ''), entre_empresas = v_entre, empresa = e.empresa,
         nota_numero = e.numero, nota_serie = e.serie, emissao_dia = e.emissao_dia
   where t.chave = p_chave and t.situacao = 'aberto'
     and (t.fornecedor_id is distinct from e.fornecedor_id or t.credor_nome is distinct from v_credor or t.credor_doc is distinct from nullif(e.emitente_cnpj, '')
          or t.entre_empresas is distinct from v_entre or t.empresa is distinct from e.empresa or t.nota_numero is distinct from e.numero
          or t.nota_serie is distinct from e.serie or t.emissao_dia is distinct from e.emissao_dia);

  return jsonb_build_object('criados', v_criados, 'cancelados', v_cancelados, 'reabertos', v_reabertos);
end;
$$;
revoke all on function public.financeiro_titulos_sincronizar(text) from public, anon, authenticated;

-- ═══ Os gatilhos: ADIADOS para o fim da gravação ══════════════════════════════════════════════
-- `fiscal_entrada_guardar` grava a nota, os valores, os itens e as parcelas em sequência; o acerto só faz sentido com tudo lá. Gatilho adiado (constraint trigger) dispara no fim da
-- gravação. O acerto nunca derruba a gravação da nota: se falhar, a nota é guardada e o título sai no botão "Conferir com as notas".
create or replace function public.financeiro_titulos_da_nota()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  begin
    perform public.financeiro_titulos_sincronizar(new.chave);
  exception when others then
    raise warning 'financeiro_titulos_sincronizar(%): %', new.chave, sqlerrm;
  end;
  return null;
end;
$$;
revoke all on function public.financeiro_titulos_da_nota() from public, anon, authenticated;

drop trigger if exists financeiro_titulos_nota on public.fiscal_entradas;
create constraint trigger financeiro_titulos_nota after insert or update of fornecedor_id, autorizada, empresa, emitente_nome on public.fiscal_entradas
  deferrable initially deferred for each row execute function public.financeiro_titulos_da_nota();
drop trigger if exists financeiro_titulos_parcela on public.fiscal_entradas_parcelas;
create constraint trigger financeiro_titulos_parcela after insert or update on public.fiscal_entradas_parcelas
  deferrable initially deferred for each row execute function public.financeiro_titulos_da_nota();
drop trigger if exists financeiro_titulos_valor on public.fiscal_entradas_valores;
create constraint trigger financeiro_titulos_valor after insert or update of valor_nf on public.fiscal_entradas_valores
  deferrable initially deferred for each row execute function public.financeiro_titulos_da_nota();
drop trigger if exists financeiro_titulos_tipo on public.fiscal_entradas_tipos;
create constraint trigger financeiro_titulos_tipo after insert or update of tipo on public.fiscal_entradas_tipos
  deferrable initially deferred for each row execute function public.financeiro_titulos_da_nota();
drop trigger if exists financeiro_titulos_evento on public.fiscal_entradas_eventos;
create constraint trigger financeiro_titulos_evento after insert on public.fiscal_entradas_eventos
  deferrable initially deferred for each row when (new.tp_evento = '110111') execute function public.financeiro_titulos_da_nota();

-- ═══ A leitura da tela ═══════════════════════════════════════════════════════════════════════
-- Com os poderes de quem chama (a política da tabela vale: só o Financeiro com "Ver valores" e o Admin recebem linhas). Com `p_ids` traz também o histórico e a nota (para a janela).
create or replace function public.financeiro_titulos_ler(p_ids uuid[] default null)
returns jsonb
language sql
stable
security invoker
set search_path to 'public', 'pg_temp'
as $$
  select jsonb_build_object(
    'hoje', (now() at time zone 'America/Sao_Paulo')::date,
    'inicio', date '2026-12-01',
    'titulos', coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id, 'numero', t.numero, 'empresa', t.empresa, 'origem', t.origem, 'chave', t.chave, 'parcela_n', t.parcela_n, 'parcela_numero', t.parcela_numero,
      'parcelas_total', t.parcelas_total, 'fornecedor_id', t.fornecedor_id, 'credor_nome', coalesce(nullif(btrim(f.nome), ''), t.credor_nome), 'credor_doc', t.credor_doc,
      'entre_empresas', t.entre_empresas, 'nota_numero', t.nota_numero, 'nota_serie', t.nota_serie, 'emissao_dia', t.emissao_dia, 'vencimento', t.vencimento,
      'vencimento_original', t.vencimento_original, 'vencimento_a_confirmar', t.vencimento_a_confirmar, 'valor', t.valor, 'situacao', t.situacao,
      'antes_do_inicio', t.antes_do_inicio, 'ajustado_em', t.ajustado_em, 'cancelado_em', t.cancelado_em, 'cancelado_motivo', t.cancelado_motivo,
      'cancelado_origem', t.cancelado_origem, 'criado_em', t.criado_em, 'atualizado_em', t.atualizado_em, 'tipo_nota', ti.tipo,
      'pedidos', coalesce((select jsonb_agg(distinct jsonb_build_object('id', pc.id, 'numero', pc.numero_pedido))
                             from public.compras_entregas_notas l join public.pcp_pedidos_compra pc on pc.id = l.pedido_id
                            where l.chave = t.chave and l.desligada_em is null), '[]'::jsonb),
      'historico', case when p_ids is null then null else t.historico end,
      'nota', case when p_ids is null then null else (
        select jsonb_build_object('emitente_nome', n.emitente_nome, 'natureza', n.natureza, 'emissao_dia', n.emissao_dia, 'so_pdf', n.so_pdf, 'valor_nf', v.valor_nf)
          from public.fiscal_entradas n left join public.fiscal_entradas_valores v on v.chave = n.chave where n.chave = t.chave) end
    ) order by t.vencimento, t.numero), '[]'::jsonb))
  from public.financeiro_titulos t
  left join public.fiscal_entradas_tipos ti on ti.chave = t.chave
  left join public.compras_fornecedores f on f.id = t.fornecedor_id
  where p_ids is null or t.id = any(p_ids);
$$;
revoke all on function public.financeiro_titulos_ler(uuid[]) from public, anon;
grant execute on function public.financeiro_titulos_ler(uuid[]) to authenticated;

-- ═══ A porta das pessoas ══════════════════════════════════════════════════════════════════════
-- acao: 'vencimento' (confirmar ou mudar o dia; mudar o que veio da nota pede motivo), 'dividir' (só o título da nota sem parcela, em 2 a 36 parcelas que somam o valor dele),
-- 'cancelar' (motivo) e 'reabrir' (motivo; só o que uma PESSOA cancelou). `atualizado_em` é o carimbo que a tela leu: se mudou, alguém mexeu antes (CP004).
create or replace function public.financeiro_titulo_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_acao text := btrim(coalesce(p ->> 'acao', ''));
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_id uuid; v_carimbo timestamptz; t public.financeiro_titulos%rowtype;
  v_ator uuid; v_nome text; v_agora timestamptz := clock_timestamp();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_venc date; v_texto text; v_parc jsonb; v_k int; v_i int; v_soma bigint := 0; v_val numeric; v_d date;
  v_nums text[] := '{}'; v_num text; v_conflito text; v_nota text;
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
  if v_id is null or v_acao not in ('vencimento', 'dividir', 'cancelar', 'reabrir') then
    raise exception 'Faltam o título ou o que fazer com ele. Atualize a tela e tente de novo.' using errcode = 'CP002';
  end if;
  select * into t from public.financeiro_titulos where id = v_id for update;
  if not found then
    raise exception 'Não encontrei este título. Atualize a tela.' using errcode = 'CP003';
  end if;
  if v_carimbo is null or t.atualizado_em <> v_carimbo then
    raise exception 'Este título mudou depois que você o abriu (outra pessoa, ou o sistema por causa da nota). Leia de novo e confira.' using errcode = 'CP004';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está de fato no computador, não a pessoa do "Ver como"
  v_nome := coalesce(v_nome, 'Usuário');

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
    if t.situacao <> 'aberto' or t.origem <> 'nota_sem_parcela' then
      raise exception 'Só se divide o título de uma nota sem parcelas, enquanto ele está aberto.' using errcode = 'CP020';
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
      raise exception 'A soma das parcelas (R$ %) não é o valor do título (R$ %).', translate(to_char(v_soma / 100.0, 'FM999,999,990.00'), ',.', '.,'), translate(to_char(t.valor, 'FM999,999,990.00'), ',.', '.,') using errcode = 'CP023';
    end if;
    for v_i in 1..v_k loop
      v_val := (v_parc -> (v_i - 1) ->> 'valor')::numeric;
      v_d := (v_parc -> (v_i - 1) ->> 'vencimento')::date;
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, fornecedor_id, credor_nome, credor_doc, entre_empresas, nota_numero, nota_serie,
        emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, ajustado_em, ajustado_por_id, historico)
      values (t.empresa, 'nota_dividida', t.chave, v_i, v_k, t.fornecedor_id, t.credor_nome, t.credor_doc, t.entre_empresas, t.nota_numero, t.nota_serie,
        t.emissao_dia, v_d, v_d, false, v_val, v_agora, v_ator,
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
    if t.situacao <> 'aberto' then raise exception 'Este título já está cancelado.' using errcode = 'CP030'; end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo do cancelamento (5 letras ou mais).' using errcode = 'CP031'; end if;
    update public.financeiro_titulos
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_motivo = v_motivo, cancelado_origem = 'pessoa', atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'cancelado', 'texto', 'Cancelado. Motivo: ' || v_motivo))
     where id = t.id;

  else   -- reabrir
    if t.situacao <> 'cancelado' then raise exception 'Este título está aberto.' using errcode = 'CP040'; end if;
    if t.cancelado_origem is distinct from 'pessoa' then
      raise exception 'Quem cancelou este título foi o sistema, por causa da nota (%). Ele volta sozinho se a nota mudar.', coalesce(t.cancelado_motivo, 'sem motivo') using errcode = 'CP041';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de reabrir (5 letras ou mais).' using errcode = 'CP042'; end if;
    v_nota := public.financeiro_titulos_motivo_da_nota(t.chave);
    if v_nota is not null then
      raise exception 'A nota deste título não se paga: %', v_nota using errcode = 'CP044';
    end if;
    select string_agg(o.numero, ', ' order by o.numero) into v_conflito
      from public.financeiro_titulos o
     where o.chave = t.chave and o.situacao = 'aberto' and o.id <> t.id
       and ((o.origem = t.origem and o.parcela_n = t.parcela_n)
         or (t.origem = 'nota_sem_parcela' and o.origem in ('nota_dividida', 'nota_parcela'))
         or (t.origem = 'nota_dividida' and o.origem in ('nota_sem_parcela', 'nota_parcela')));
    if v_conflito is not null then
      raise exception 'Já há título aberto para esta mesma dívida (%). Cancele aquele antes de reabrir este, para não pagar duas vezes.', v_conflito using errcode = 'CP043';
    end if;
    update public.financeiro_titulos
       set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'reaberto', 'texto', 'Reaberto. Motivo: ' || v_motivo))
     where id = t.id;
  end if;

  return jsonb_build_object('ok', true, 'id', t.id, 'numero', t.numero, 'numeros', to_jsonb(v_nums),
    'atualizado_em', (select x.atualizado_em from public.financeiro_titulos x where x.id = t.id));
end;
$$;
revoke all on function public.financeiro_titulo_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_titulo_gravar(jsonb) to authenticated;

-- ═══ Conferir com as notas (refaz o acerto de todas) ═════════════════════════════════════════
create or replace function public.financeiro_titulos_refazer()
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  k text; r jsonb; v_notas int := 0; v_criados int := 0; v_cancelados int := 0; v_reabertos int := 0;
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
  return jsonb_build_object('notas', v_notas, 'criados', v_criados, 'cancelados', v_cancelados, 'reabertos', v_reabertos);
end;
$$;
revoke all on function public.financeiro_titulos_refazer() from public, anon;
grant execute on function public.financeiro_titulos_refazer() to authenticated;

-- ═══ O defeito da E7: a ligação nota × pedido confere a nota no fim da gravação ══════════════
alter table public.compras_entregas_notas drop constraint if exists compras_entregas_notas_chave_fkey;
alter table public.compras_entregas_notas add constraint compras_entregas_notas_chave_fkey
  foreign key (chave) references public.fiscal_entradas(chave) on delete no action deferrable initially deferred;
