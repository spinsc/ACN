-- Contas a receber, fatia R1 (24/12/2026, plano local MODULO_FISCAL/PLANO_CONTAS_A_RECEBER.md; decisões do Matheus Spinelli no mesmo dia, as quatro na opção recomendada):
--   1) A CONTA NASCE DO XML da nota emitida guardado no arquivo (o Focco hoje, o emissor depois). Nota sem XML aparece numa lista do que falta.
--   2) Vencimento: o que a nota escreve; sem ele (ou órgão público), pelo PRAZO DO CLIENTE, definido uma vez pelo Financeiro; a data calculada fica "a confirmar".
--   3) Antecipação nesta fatia: só ONDE a conta está (carteira, cobrança no banco, antecipada no banco, com taxa e valor que caiu).
--   4) Baixa com RETENÇÃO e PARCIAL: o que entrou, o que foi retido; se faltar, a conta segue aberta com o resto.
-- Quem vê e grava: aba Financeiro com "Ver valores", e o Admin (como nas contas a pagar). Começa em 01/12/2026 (antes disso fica "antes do início", fora dos totais).
-- Nada se apaga. Nenhuma tabela existente muda; três gatilhos novos nas tabelas do arquivo de notas emitidas (que hoje está vazio).
--
-- Peças:
--   financeiro_receber            uma linha por parcela (ou uma pela nota sem parcela, ou lançada à mão). Só leitura pela política; SEM política de gravação.
--   financeiro_receber_baixas     cada recebimento (parcial ou total); estorno marca a linha, nunca apaga.
--   financeiro_prazos_clientes    o prazo de cada cliente pelo CNPJ/CPF (e se vale mesmo quando a nota traz data).
--   financeiro_receber_sincronizar(chave)  cria as contas de UMA nota lendo o XML; cancela quando a nota é cancelada. Interna, idempotente.
--   financeiro_receber_ler(ids)   a leitura da tela (com as baixas, os prazos e as notas informadas nas OPs que ainda não têm XML).
--   financeiro_receber_gravar(p)  a ÚNICA porta das pessoas (erros CR001 a CR069).
--   financeiro_receber_refazer()  "Conferir com as notas": passa por todas as notas guardadas.
-- Desfazer: financeiro_receber_r1_reverter.sql (só antes de o Financeiro usar).

set local lock_timeout = '3s';

create sequence if not exists public.financeiro_receber_seq;

create table if not exists public.financeiro_receber (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('TR-' || lpad(nextval('public.financeiro_receber_seq')::text, 5, '0')),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,   -- quem recebe: o CNPJ do emitente da nota
  origem text not null check (origem in ('nota_parcela', 'nota_sem_parcela', 'manual')),
  chave text,                                     -- a nota emitida (fiscal_notas.chave); nulo na conta lançada à mão. Sem chave estrangeira: a nota pode ser regravada.
  parcela_n integer not null default 0,
  parcela_numero text,
  parcelas_total integer,
  cliente_id uuid references public.clientes(id) on delete set null,
  cliente_nome text not null,
  cliente_doc text,                               -- só dígitos
  entre_empresas boolean not null default false,  -- o cliente é a outra empresa do grupo: entra no total de cada empresa, não no somado
  nota_numero bigint,
  nota_serie integer,
  nota_de_servico boolean not null default false,
  emissao_dia date,
  descricao text,
  vencimento date,                                -- nulo = o cliente ainda não tem prazo
  vencimento_a_confirmar boolean not null default false,
  valor numeric(14, 2) not null check (valor > 0),
  valor_a_confirmar boolean not null default false,
  situacao text not null default 'aberto' check (situacao in ('aberto', 'recebido', 'cancelado')),
  antes_do_inicio boolean generated always as (coalesce(vencimento, emissao_dia, date '2100-01-01') < date '2026-12-01') stored,
  onde text not null default 'carteira' check (onde in ('carteira', 'cobranca', 'antecipado')),
  conta_id uuid references public.contas_bancarias(id),
  antecipado_em date,
  antecipacao_taxa numeric(14, 2) check (antecipacao_taxa is null or antecipacao_taxa >= 0),
  antecipacao_liquido numeric(14, 2) check (antecipacao_liquido is null or antecipacao_liquido > 0),
  nota_cancelada_com_recebimento boolean not null default false,
  ajustado_em timestamptz,                        -- uma pessoa escolheu o vencimento: o prazo do cliente não mexe mais
  ajustado_por_id uuid references public.auth_usuarios(id) on delete set null,
  cancelado_em timestamptz,
  cancelado_por_id uuid references public.auth_usuarios(id) on delete set null,
  cancelado_motivo text,
  cancelado_origem text check (cancelado_origem in ('pessoa', 'nota')),
  historico jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check ((situacao = 'cancelado') = (cancelado_em is not null)),
  check (onde = 'carteira' or conta_id is not null)
);
comment on table public.financeiro_receber is 'Contas a receber (R1, 24/12/2026): uma linha por parcela da nota emitida, ou pela nota sem parcela, ou lançada à mão. Só as funções financeiro_receber_* gravam.';

create unique index if not exists financeiro_receber_nota_uk on public.financeiro_receber (chave, origem, parcela_n) where chave is not null and situacao <> 'cancelado';
create index if not exists financeiro_receber_chave_idx on public.financeiro_receber (chave);
create index if not exists financeiro_receber_venc_idx on public.financeiro_receber (vencimento) where situacao = 'aberto';
create index if not exists financeiro_receber_doc_idx on public.financeiro_receber (cliente_doc);

create table if not exists public.financeiro_receber_baixas (
  id uuid primary key default gen_random_uuid(),
  titulo_id uuid not null references public.financeiro_receber(id),
  dia date not null,
  conta_id uuid not null references public.contas_bancarias(id),
  recebido numeric(14, 2) not null default 0 check (recebido >= 0),
  retido numeric(14, 2) not null default 0 check (retido >= 0),       -- imposto retido pelo cliente
  desconto numeric(14, 2) not null default 0 check (desconto >= 0),
  juros numeric(14, 2) not null default 0 check (juros >= 0),
  observacao text,
  criado_em timestamptz not null default now(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null,
  criado_por_nome text,
  estornada_em timestamptz,
  estornada_por_id uuid references public.auth_usuarios(id) on delete set null,
  estorno_motivo text,
  check (recebido + retido + desconto > 0)
);
create index if not exists financeiro_receber_baixas_titulo_idx on public.financeiro_receber_baixas (titulo_id);

create table if not exists public.financeiro_prazos_clientes (
  documento text primary key check (documento ~ '^([0-9]{11}|[0-9]{14})$'),
  cliente_nome text,
  prazo_dias integer not null check (prazo_dias between 0 and 365),
  sobrepoe_nota boolean not null default false,   -- órgão público: a data escrita na nota não vale, vale o prazo
  atualizado_em timestamptz not null default now(),
  atualizado_por_id uuid references public.auth_usuarios(id) on delete set null
);

alter table public.financeiro_receber enable row level security;
alter table public.financeiro_receber_baixas enable row level security;
alter table public.financeiro_prazos_clientes enable row level security;
revoke all on public.financeiro_receber, public.financeiro_receber_baixas, public.financeiro_prazos_clientes from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.financeiro_receber, public.financeiro_receber_baixas, public.financeiro_prazos_clientes from authenticated;
revoke all on sequence public.financeiro_receber_seq from anon, authenticated;

drop policy if exists financeiro_receber_le on public.financeiro_receber;
create policy financeiro_receber_le on public.financeiro_receber for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
drop policy if exists financeiro_receber_baixas_le on public.financeiro_receber_baixas;
create policy financeiro_receber_baixas_le on public.financeiro_receber_baixas for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
drop policy if exists financeiro_prazos_clientes_le on public.financeiro_prazos_clientes;
create policy financeiro_prazos_clientes_le on public.financeiro_prazos_clientes for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));

-- ═══ Ler a nota do próprio XML ═══════════════════════════════════════════════════════════════
create or replace function public.financeiro_xml_texto(p xml[])
returns text language sql immutable set search_path to 'public', 'pg_temp' as $$
  select replace(replace(replace(replace(replace(nullif(btrim((p[1])::text), ''), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&apos;', ''''), '&amp;', '&')
$$;
revoke all on function public.financeiro_xml_texto(xml[]) from public, anon, authenticated;

create or replace function public.financeiro_xml_numero(p xml[])
returns numeric language sql immutable set search_path to 'public', 'pg_temp' as $$
  select case when btrim((p[1])::text) ~ '^-?[0-9]+(\.[0-9]+)?$' then btrim((p[1])::text)::numeric end
$$;
revoke all on function public.financeiro_xml_numero(xml[]) from public, anon, authenticated;

-- CFOP que gera cobrança: venda (5/6/7). Ficam fora devolução, remessa, retorno, transferência e a entrega futura (5116/5117, já cobrada no 5922).
create or replace function public.financeiro_receber_cfop_de_venda(p text)
returns boolean language sql immutable set search_path to 'public', 'pg_temp' as $$
  select coalesce(p ~ '^[567][0-9]{3}$' and substr(p, 2) in ('101','102','103','104','105','106','107','108','109','110','111','112','113','114','115','118','119','120',
    '122','123','124','125','401','402','403','404','405','551','651','652','653','654','655','656','922','933'), false)
$$;
revoke all on function public.financeiro_receber_cfop_de_venda(text) from public, anon, authenticated;

-- Devolve o que a conta precisa, lido do XML guardado; nulo = o arquivo não se deixou ler.
create or replace function public.financeiro_receber_ler_nota(p_chave text)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_txt text; d xml; v_dups jsonb := '[]'::jsonb; v_itens jsonb := '[]'::jsonb; x xml; v_i int := 0; v_venc text;
begin
  select xml into v_txt from public.fiscal_arquivos where ref = p_chave and tipo = 'nota';
  if v_txt is null then return null; end if;
  begin
    d := ltrim(v_txt, E' \t\r\n' || chr(65279))::xml;
  exception when others then
    return null;
  end;
  foreach x in array xpath('//*[local-name()="cobr"]/*[local-name()="dup"]', d) loop
    v_i := v_i + 1;
    v_venc := public.financeiro_xml_texto(xpath('//*[local-name()="dVenc"]/text()', x));
    v_dups := v_dups || jsonb_build_array(jsonb_build_object('n', v_i,
      'numero', public.financeiro_xml_texto(xpath('//*[local-name()="nDup"]/text()', x)),
      'vencimento', case when v_venc ~ '^\d{4}-\d{2}-\d{2}' then substr(v_venc, 1, 10) end,
      'valor', public.financeiro_xml_numero(xpath('//*[local-name()="vDup"]/text()', x))));
  end loop;
  foreach x in array xpath('//*[local-name()="det"]', d) loop
    v_itens := v_itens || jsonb_build_array(jsonb_build_object(
      'cfop', public.financeiro_xml_texto(xpath('//*[local-name()="CFOP"]/text()', x)),
      'valor', coalesce(public.financeiro_xml_numero(xpath('//*[local-name()="prod"]/*[local-name()="vProd"]/text()', x)), 0)
             - coalesce(public.financeiro_xml_numero(xpath('//*[local-name()="prod"]/*[local-name()="vDesc"]/text()', x)), 0)
             + coalesce(public.financeiro_xml_numero(xpath('//*[local-name()="prod"]/*[local-name()="vFrete"]/text()', x)), 0)
             + coalesce(public.financeiro_xml_numero(xpath('//*[local-name()="prod"]/*[local-name()="vOutro"]/text()', x)), 0)
             + coalesce(public.financeiro_xml_numero(xpath('//*[local-name()="IPI"]//*[local-name()="vIPI"]/text()', x)), 0)));
  end loop;
  return jsonb_build_object(
    'tpnf', public.financeiro_xml_texto(xpath('//*[local-name()="ide"]/*[local-name()="tpNF"]/text()', d)),
    'finnfe', public.financeiro_xml_texto(xpath('//*[local-name()="ide"]/*[local-name()="finNFe"]/text()', d)),
    'dest_doc', coalesce(public.financeiro_xml_texto(xpath('//*[local-name()="dest"]/*[local-name()="CNPJ"]/text()', d)),
                         public.financeiro_xml_texto(xpath('//*[local-name()="dest"]/*[local-name()="CPF"]/text()', d))),
    'dest_nome', public.financeiro_xml_texto(xpath('//*[local-name()="dest"]/*[local-name()="xNome"]/text()', d)),
    'vnf', public.financeiro_xml_numero(xpath('//*[local-name()="ICMSTot"]/*[local-name()="vNF"]/text()', d)),
    'dups', v_dups, 'itens', v_itens);
end;
$$;
revoke all on function public.financeiro_receber_ler_nota(text) from public, anon, authenticated;

-- ═══ Cria (ou cancela) as contas de UMA nota ═════════════════════════════════════════════════
create or replace function public.financeiro_receber_sincronizar(p_chave text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  n record; j jsonb; v_empresa text; v_motivo text; v_doc text; v_nome text; v_cli uuid; v_entre boolean;
  v_np int; v_vendas int; v_itens int; v_valor numeric; v_conf_valor boolean := false;
  v_prazo int; v_sobrepoe boolean; v_venc date; v_conf boolean; d jsonb; v_base date;
  v_criados int := 0; v_cancelados int := 0; v_marcados int := 0;
  v_agora timestamptz := clock_timestamp();
  nada constant jsonb := jsonb_build_object('criados', 0, 'cancelados', 0, 'nao_lidas', 0);
begin
  select * into n from public.fiscal_notas where chave = p_chave;
  if not found then return nada; end if;
  select m.codigo into v_empresa from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = n.emitente_cnpj limit 1;
  if v_empresa is null then return nada; end if;

  if exists (select 1 from public.fiscal_eventos v where v.chave = p_chave and v.tp_evento = '110111' and (v.cstat is null or v.cstat in ('135', '136', '155'))) then
    v_motivo := 'A nota foi cancelada na Fazenda.';
  elsif n.autorizada is false then
    v_motivo := 'A nota não foi autorizada na Fazenda.';
  end if;
  if v_motivo is not null then
    update public.financeiro_receber t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_motivo = v_motivo, cancelado_origem = 'nota', atualizado_em = v_agora,
           onde = 'carteira', conta_id = null,
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'Cancelada sozinha: ' || v_motivo))
     where t.chave = p_chave and t.situacao = 'aberto' and t.onde <> 'antecipado'
       and not exists (select 1 from public.financeiro_receber_baixas b where b.titulo_id = t.id and b.estornada_em is null);
    get diagnostics v_cancelados = row_count;
    -- com dinheiro recebido ou antecipado não se cancela sozinho: fica o alerta para o Financeiro resolver
    update public.financeiro_receber t
       set nota_cancelada_com_recebimento = true, atualizado_em = v_agora,
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'alerta', 'texto', v_motivo || ' Há dinheiro recebido ou antecipado nesta conta: confira.'))
     where t.chave = p_chave and t.situacao <> 'cancelado' and not t.nota_cancelada_com_recebimento
       and (t.onde = 'antecipado' or exists (select 1 from public.financeiro_receber_baixas b where b.titulo_id = t.id and b.estornada_em is null));
    get diagnostics v_marcados = row_count;
    return jsonb_build_object('criados', 0, 'cancelados', v_cancelados, 'nao_lidas', 0);
  end if;

  if exists (select 1 from public.financeiro_receber t where t.chave = p_chave) then return nada; end if;
  if coalesce(n.modelo, '55') <> '55' then return nada; end if;
  j := public.financeiro_receber_ler_nota(p_chave);
  if j is null then return jsonb_build_object('criados', 0, 'cancelados', 0, 'nao_lidas', 1); end if;
  if coalesce(j ->> 'tpnf', '1') <> '1' or coalesce(j ->> 'finnfe', n.fin_nfe, '1') not in ('1', '2') then return nada; end if;

  select count(*) into v_np from jsonb_array_elements(j -> 'dups') x where coalesce((x ->> 'valor')::numeric, 0) > 0;
  select count(*), count(*) filter (where public.financeiro_receber_cfop_de_venda(x ->> 'cfop')) into v_itens, v_vendas from jsonb_array_elements(j -> 'itens') x;
  if v_np = 0 and v_vendas = 0 then return nada; end if;

  v_doc := nullif(regexp_replace(coalesce(j ->> 'dest_doc', n.destinatario_doc, ''), '\D', '', 'g'), '');
  if v_doc is not null then
    select c.id, nullif(btrim(c.nome), '') into v_cli, v_nome from public.clientes c where regexp_replace(coalesce(c.documento, ''), '\D', '', 'g') = v_doc order by c.criado_em limit 1;
  end if;
  v_nome := coalesce(v_nome, nullif(btrim(j ->> 'dest_nome'), ''), nullif(btrim(n.destinatario_nome), ''), 'Cliente sem nome');
  v_entre := v_doc is not null and exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = v_doc);
  select p.prazo_dias, p.sobrepoe_nota into v_prazo, v_sobrepoe from public.financeiro_prazos_clientes p where p.documento = v_doc;
  v_base := coalesce(n.emissao_dia, v_agora::date);

  -- a mesma nota já lançada à mão (antes de o XML chegar) não nasce em dobro: quem decide trocar é a pessoa (cancela a lançada à mão e usa "Conferir com as notas")
  if exists (select 1 from public.financeiro_receber t where t.origem = 'manual' and t.situacao <> 'cancelado' and t.empresa = v_empresa and t.nota_numero = n.numero
              and (t.cliente_doc = v_doc or (not t.nota_de_servico and (t.cliente_doc is null or v_doc is null)))) then
    update public.financeiro_receber t set atualizado_em = v_agora,
      historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'xml', 'texto',
        'O XML desta nota foi guardado. Como esta conta foi lançada à mão, o sistema não criou outra. Para usar as parcelas do XML, cancele esta e use "Conferir com as notas".'))
     where t.origem = 'manual' and t.situacao <> 'cancelado' and t.empresa = v_empresa and t.nota_numero = n.numero
       and (t.cliente_doc = v_doc or (not t.nota_de_servico and (t.cliente_doc is null or v_doc is null)))
       and not exists (select 1 from jsonb_array_elements(t.historico) h where h ->> 'acao' = 'xml');
    return nada;
  end if;

  if v_np > 0 then
    for d in select x from jsonb_array_elements(j -> 'dups') x where coalesce((x ->> 'valor')::numeric, 0) > 0 loop
      v_venc := nullif(d ->> 'vencimento', '')::date;
      v_conf := false;
      if v_venc is null or coalesce(v_sobrepoe, false) then
        v_venc := case when v_prazo is not null then v_base + v_prazo end;
        v_conf := true;
      end if;
      insert into public.financeiro_receber (empresa, origem, chave, parcela_n, parcela_numero, parcelas_total, cliente_id, cliente_nome, cliente_doc, entre_empresas,
        nota_numero, nota_serie, emissao_dia, vencimento, vencimento_a_confirmar, valor, historico)
      values (v_empresa, 'nota_parcela', p_chave, (d ->> 'n')::int, nullif(btrim(d ->> 'numero'), ''), v_np, v_cli, v_nome, v_doc, v_entre,
        n.numero, n.serie, n.emissao_dia, v_venc, v_conf, round((d ->> 'valor')::numeric, 2),
        jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'criado',
          'texto', 'Nasceu da parcela ' || coalesce(nullif(btrim(d ->> 'numero'), ''), d ->> 'n') || ' da nota ' || n.numero || '.'
            || case when v_venc is null then ' Sem data: o cliente ainda não tem prazo definido.' when v_conf then ' Data calculada pelo prazo do cliente: confirme.' else '' end)));
      v_criados := v_criados + 1;
    end loop;
  else
    if v_vendas = v_itens then
      v_valor := (j ->> 'vnf')::numeric;
    else
      select sum((x ->> 'valor')::numeric) into v_valor from jsonb_array_elements(j -> 'itens') x where public.financeiro_receber_cfop_de_venda(x ->> 'cfop');
      v_conf_valor := true;
    end if;
    if coalesce(round(v_valor, 2), 0) <= 0 then return nada; end if;
    v_venc := case when v_prazo is not null then v_base + v_prazo end;
    insert into public.financeiro_receber (empresa, origem, chave, parcela_n, parcelas_total, cliente_id, cliente_nome, cliente_doc, entre_empresas,
      nota_numero, nota_serie, emissao_dia, vencimento, vencimento_a_confirmar, valor, valor_a_confirmar, historico)
    values (v_empresa, 'nota_sem_parcela', p_chave, 0, 1, v_cli, v_nome, v_doc, v_entre, n.numero, n.serie, n.emissao_dia, v_venc, true, round(v_valor, 2), v_conf_valor,
      jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'criado',
        'texto', 'Nasceu da nota ' || n.numero || ', que não traz parcelas.'
          || case when v_venc is null then ' Sem data: o cliente ainda não tem prazo definido.' else ' Data calculada pelo prazo do cliente: confirme.' end
          || case when v_conf_valor then ' A nota mistura venda com remessa ou retorno: o valor é só o dos itens de venda, confirme.' else '' end)));
    v_criados := 1;
  end if;
  return jsonb_build_object('criados', v_criados, 'cancelados', 0, 'nao_lidas', 0);
end;
$$;
revoke all on function public.financeiro_receber_sincronizar(text) from public, anon, authenticated;

-- ═══ Os gatilhos: ADIADOS para o fim da gravação; nunca derrubam o "Guardar" da nota ═════════
create or replace function public.financeiro_receber_da_nota()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare k text;
begin
  k := case when tg_table_name = 'fiscal_arquivos' then to_jsonb(new) ->> 'ref' else to_jsonb(new) ->> 'chave' end;
  begin
    perform public.financeiro_receber_sincronizar(k);
  exception when others then
    raise warning 'financeiro_receber_sincronizar(%): %', k, sqlerrm;
  end;
  return null;
end;
$$;
revoke all on function public.financeiro_receber_da_nota() from public, anon, authenticated;

drop trigger if exists financeiro_receber_arquivo on public.fiscal_arquivos;
create constraint trigger financeiro_receber_arquivo after insert or update on public.fiscal_arquivos
  deferrable initially deferred for each row when (new.tipo = 'nota') execute function public.financeiro_receber_da_nota();
drop trigger if exists financeiro_receber_nota on public.fiscal_notas;
create constraint trigger financeiro_receber_nota after update of autorizada on public.fiscal_notas
  deferrable initially deferred for each row execute function public.financeiro_receber_da_nota();
drop trigger if exists financeiro_receber_evento on public.fiscal_eventos;
create constraint trigger financeiro_receber_evento after insert on public.fiscal_eventos
  deferrable initially deferred for each row when (new.tp_evento = '110111') execute function public.financeiro_receber_da_nota();

-- ═══ A leitura da tela ═══════════════════════════════════════════════════════════════════════
create or replace function public.financeiro_receber_ler(p_ids uuid[] default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_titulos jsonb; v_prazos jsonb; v_sem jsonb;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a receber são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CR001';
  end if;

  with b as (
    select titulo_id, sum(recebido) as recebido, sum(retido) as retido, sum(desconto) as desconto, sum(juros) as juros
      from public.financeiro_receber_baixas where estornada_em is null group by titulo_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', t.id, 'numero', t.numero, 'empresa', t.empresa, 'origem', t.origem, 'chave', t.chave, 'parcela_n', t.parcela_n, 'parcela_numero', t.parcela_numero,
      'parcelas_total', t.parcelas_total, 'cliente_id', t.cliente_id, 'cliente_nome', coalesce(nullif(btrim(c.nome), ''), t.cliente_nome), 'cliente_doc', t.cliente_doc,
      'entre_empresas', t.entre_empresas, 'nota_numero', t.nota_numero, 'nota_serie', t.nota_serie, 'nota_de_servico', t.nota_de_servico, 'emissao_dia', t.emissao_dia,
      'descricao', t.descricao, 'vencimento', t.vencimento, 'vencimento_a_confirmar', t.vencimento_a_confirmar, 'valor', t.valor, 'valor_a_confirmar', t.valor_a_confirmar,
      'situacao', t.situacao, 'antes_do_inicio', t.antes_do_inicio)
    || jsonb_build_object(
      'onde', t.onde, 'conta_id', t.conta_id, 'antecipado_em', t.antecipado_em, 'antecipacao_taxa', t.antecipacao_taxa, 'antecipacao_liquido', t.antecipacao_liquido,
      'nota_cancelada_com_recebimento', t.nota_cancelada_com_recebimento, 'cancelado_motivo', t.cancelado_motivo, 'cancelado_origem', t.cancelado_origem,
      'recebido', coalesce(b.recebido, 0), 'retido', coalesce(b.retido, 0), 'desconto', coalesce(b.desconto, 0), 'juros', coalesce(b.juros, 0),
      'atualizado_em', t.atualizado_em,
      'xml_guardado', t.origem = 'manual' and not t.nota_de_servico and t.nota_numero is not null and exists (select 1 from public.fiscal_notas f
          join public.fiscal_emitentes m on regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = f.emitente_cnpj where m.codigo = t.empresa and f.numero = t.nota_numero),
      'historico', case when p_ids is null then null else t.historico end,
      'baixas', case when p_ids is null then null else coalesce((
        select jsonb_agg(jsonb_build_object('id', x.id, 'dia', x.dia, 'conta_id', x.conta_id, 'recebido', x.recebido, 'retido', x.retido, 'desconto', x.desconto, 'juros', x.juros,
          'observacao', x.observacao, 'por', x.criado_por_nome, 'estornada_em', x.estornada_em, 'estorno_motivo', x.estorno_motivo) order by x.dia, x.criado_em)
        from public.financeiro_receber_baixas x where x.titulo_id = t.id), '[]'::jsonb) end)
    order by t.vencimento nulls first, t.numero), '[]'::jsonb)
  into v_titulos
  from public.financeiro_receber t
  left join public.clientes c on c.id = t.cliente_id
  left join b on b.titulo_id = t.id
  where p_ids is null or t.id = any(p_ids);

  select coalesce(jsonb_agg(jsonb_build_object('documento', p.documento, 'cliente_nome', p.cliente_nome, 'prazo_dias', p.prazo_dias, 'sobrepoe_nota', p.sobrepoe_nota) order by p.cliente_nome, p.documento), '[]'::jsonb)
    into v_prazos from public.financeiro_prazos_clientes p;

  -- as notas informadas nas OPs desde o início que ainda não têm XML guardado (nem conta lançada à mão)
  with ops as (
    select o.opl, coalesce(public.empresa_codigo(o.faturamento_empresa), '') as empresa, (o.data_emissao_nf at time zone 'America/Sao_Paulo')::date as dia, x.num, x.servico
      from public.oples o
      cross join lateral (
        select (m)[1]::numeric as num, false as servico from regexp_matches(coalesce(o.numero_nf, ''), '\d{1,15}', 'g') m
        union all
        select (m)[1]::numeric, true from regexp_matches(coalesce(o.numero_nf_servico, ''), '\d{1,15}', 'g') m
      ) x
     where p_ids is null and o.data_emissao_nf >= timestamptz '2026-12-01 00:00-03' and o.excluida_em is null and coalesce(o.status_geral, '') <> 'Cancelado' and x.num > 0
  ), faltam as (
    select q.empresa, q.num, q.servico, min(q.dia) as dia, string_agg(distinct q.opl, ', ' order by q.opl) as ops
      from ops q
     where not (not q.servico and exists (select 1 from public.fiscal_notas f join public.fiscal_emitentes m on regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = f.emitente_cnpj
                                          where f.numero = q.num and (q.empresa = '' or m.codigo = q.empresa)))
       and not exists (select 1 from public.financeiro_receber r where r.origem = 'manual' and r.situacao <> 'cancelado' and r.nota_numero = q.num and r.nota_de_servico = q.servico
                        and (q.empresa = '' or r.empresa = q.empresa))
     group by q.empresa, q.num, q.servico
  )
  select jsonb_build_object('total', count(*),
    'linhas', coalesce((select jsonb_agg(jsonb_build_object('empresa', y.empresa, 'numero', y.num, 'servico', y.servico, 'dia', y.dia, 'ops', y.ops) order by y.dia desc, y.num desc)
                          from (select * from faltam order by dia desc, num desc limit 300) y), '[]'::jsonb))
    into v_sem from faltam;

  return jsonb_build_object('hoje', (now() at time zone 'America/Sao_Paulo')::date, 'inicio', date '2026-12-01', 'titulos', v_titulos, 'prazos', v_prazos, 'sem_xml', v_sem);
end;
$$;
revoke all on function public.financeiro_receber_ler(uuid[]) from public, anon;
grant execute on function public.financeiro_receber_ler(uuid[]) to authenticated;

-- ═══ A porta das pessoas ══════════════════════════════════════════════════════════════════════
-- acao: manual | vencimento | valor | onde | receber | estornar | cancelar | reabrir | prazo
create or replace function public.financeiro_receber_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_acao text := btrim(coalesce(p ->> 'acao', ''));
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_id uuid; v_carimbo timestamptz; t public.financeiro_receber%rowtype;
  v_ator uuid; v_nome text; v_agora timestamptz := clock_timestamp();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_venc date; v_valor numeric; v_empresa text; v_cli uuid; v_cliente text; v_doc text; v_num bigint; v_servico boolean;
  v_onde text; v_conta uuid; v_dia date; v_taxa numeric; v_liq numeric; v_texto text;
  v_rec numeric; v_ret numeric; v_des numeric; v_jur numeric; v_saldo numeric; v_baixa uuid; v_prazo int; v_sobre boolean; v_n int := 0;
  fmt constant text := 'DD/MM/YYYY';
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a receber são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CR001';
  end if;
  if v_acao not in ('manual', 'vencimento', 'valor', 'onde', 'receber', 'estornar', 'cancelar', 'reabrir', 'prazo') then
    raise exception 'Falta o que fazer. Atualize a tela e tente de novo.' using errcode = 'CR002';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está no computador, não a pessoa do "Ver como"
  v_nome := coalesce(v_nome, 'Usuário');

  if v_acao = 'prazo' then
    v_doc := regexp_replace(coalesce(p ->> 'documento', ''), '\D', '', 'g');
    begin v_prazo := nullif(btrim(p ->> 'prazo_dias'), '')::int; exception when others then v_prazo := null; end;
    v_sobre := coalesce((p ->> 'sobrepoe_nota')::boolean, false);
    if length(v_doc) not in (11, 14) then raise exception 'O prazo é por CNPJ ou CPF: este cliente não tem documento na nota.' using errcode = 'CR060'; end if;
    if v_prazo is null or v_prazo < 0 or v_prazo > 365 then raise exception 'Informe o prazo em dias, de 0 a 365.' using errcode = 'CR061'; end if;
    v_cliente := nullif(btrim(p ->> 'cliente_nome'), '');
    insert into public.financeiro_prazos_clientes (documento, cliente_nome, prazo_dias, sobrepoe_nota, atualizado_em, atualizado_por_id)
    values (v_doc, v_cliente, v_prazo, v_sobre, v_agora, v_ator)
    on conflict (documento) do update set cliente_nome = coalesce(excluded.cliente_nome, public.financeiro_prazos_clientes.cliente_nome), prazo_dias = excluded.prazo_dias,
      sobrepoe_nota = excluded.sobrepoe_nota, atualizado_em = v_agora, atualizado_por_id = v_ator;
    -- recalcula as contas abertas deste cliente que ninguém ajustou à mão (a data da nota só é trocada quando o prazo vale sobre ela)
    update public.financeiro_receber r
       set vencimento = coalesce(r.emissao_dia, r.criado_em::date) + v_prazo, vencimento_a_confirmar = true, atualizado_em = v_agora,
           historico = r.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'vencimento',
             'texto', 'Vencimento calculado pelo prazo do cliente (' || v_prazo || ' dias): ' || to_char(coalesce(r.emissao_dia, r.criado_em::date) + v_prazo, fmt) || '.'))
     where r.cliente_doc = v_doc and r.situacao = 'aberto' and r.ajustado_em is null and r.origem <> 'manual' and (r.vencimento_a_confirmar or v_sobre)
       and r.vencimento is distinct from coalesce(r.emissao_dia, r.criado_em::date) + v_prazo;
    get diagnostics v_n = row_count;
    return jsonb_build_object('ok', true, 'recalculadas', v_n);
  end if;

  if v_acao = 'manual' then
    v_empresa := btrim(coalesce(p ->> 'empresa', ''));
    v_cliente := btrim(coalesce(p ->> 'cliente_nome', ''));
    v_doc := nullif(regexp_replace(coalesce(p ->> 'cliente_doc', ''), '\D', '', 'g'), '');
    begin v_valor := nullif(p ->> 'valor', '')::numeric; v_venc := nullif(p ->> 'vencimento', '')::date; v_num := nullif(btrim(p ->> 'nota_numero'), '')::bigint;
    exception when others then v_valor := null; v_venc := null; end;
    v_servico := coalesce((p ->> 'servico')::boolean, false);
    if not exists (select 1 from public.fiscal_emitentes m where m.codigo = v_empresa) then raise exception 'Escolha a empresa que vai receber.' using errcode = 'CR010'; end if;
    if length(v_cliente) < 3 then raise exception 'Informe o cliente.' using errcode = 'CR011'; end if;
    if v_doc is not null and length(v_doc) not in (11, 14) then raise exception 'O CNPJ ou CPF está incompleto.' using errcode = 'CR012'; end if;
    if v_valor is null or v_valor <= 0 or v_valor <> round(v_valor, 2) then raise exception 'Informe o valor, maior que zero.' using errcode = 'CR013'; end if;
    if v_venc is null or v_venc < date '2020-01-01' or v_venc > v_hoje + 1830 then raise exception 'Informe um vencimento válido.' using errcode = 'CR014'; end if;
    if v_num is not null and exists (select 1 from public.financeiro_receber r where r.empresa = v_empresa and r.nota_numero = v_num and r.situacao <> 'cancelado'
                                    and (r.nota_de_servico = v_servico or (v_doc is not null and r.cliente_doc = v_doc))) then
      raise exception 'Já existe conta a receber da nota % desta empresa. Confira antes de lançar outra.', v_num using errcode = 'CR015';
    end if;
    if v_doc is not null then select c.id into v_cli from public.clientes c where regexp_replace(coalesce(c.documento, ''), '\D', '', 'g') = v_doc order by c.criado_em limit 1; end if;
    insert into public.financeiro_receber (empresa, origem, cliente_id, cliente_nome, cliente_doc, entre_empresas, nota_numero, nota_de_servico, emissao_dia, descricao, vencimento, valor, ajustado_em, ajustado_por_id, historico)
    values (v_empresa, 'manual', v_cli, v_cliente, v_doc,
      v_doc is not null and exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = v_doc),
      v_num, v_servico, v_hoje, nullif(btrim(p ->> 'descricao'), ''), v_venc, v_valor, v_agora, v_ator,
      jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criado', 'texto', 'Lançada à mão.')))
    returning * into t;
    return jsonb_build_object('ok', true, 'id', t.id, 'numero', t.numero);
  end if;

  -- as demais mexem numa conta que já existe
  begin v_id := nullif(p ->> 'id', '')::uuid; v_carimbo := nullif(p ->> 'atualizado_em', '')::timestamptz; exception when others then v_id := null; end;
  if v_id is null then raise exception 'Falta a conta. Atualize a tela e tente de novo.' using errcode = 'CR002'; end if;
  select * into t from public.financeiro_receber where id = v_id for update;
  if not found then raise exception 'Não encontrei esta conta. Atualize a tela.' using errcode = 'CR003'; end if;
  if v_carimbo is null or t.atualizado_em <> v_carimbo then
    raise exception 'Esta conta mudou depois que você a abriu (outra pessoa, ou o sistema por causa da nota). Leia de novo e confira.' using errcode = 'CR004';
  end if;
  select coalesce(t.valor + sum(juros) - sum(recebido + retido + desconto), t.valor) into v_saldo from public.financeiro_receber_baixas where titulo_id = t.id and estornada_em is null;

  if v_acao = 'vencimento' then
    if t.situacao <> 'aberto' then raise exception 'Só se mexe no vencimento de conta aberta.' using errcode = 'CR020'; end if;
    begin v_venc := nullif(p ->> 'vencimento', '')::date; exception when others then v_venc := null; end;
    if v_venc is null or v_venc < date '2020-01-01' or v_venc > v_hoje + 1830 then raise exception 'Informe um vencimento válido.' using errcode = 'CR021'; end if;
    if not t.vencimento_a_confirmar and v_venc = t.vencimento then raise exception 'O vencimento já é este dia. Nada mudou.' using errcode = 'CR022'; end if;
    if not t.vencimento_a_confirmar and length(v_motivo) < 5 then raise exception 'Diga o motivo de mudar um vencimento que já estava certo (5 letras ou mais).' using errcode = 'CR023'; end if;
    update public.financeiro_receber set vencimento = v_venc, vencimento_a_confirmar = false, ajustado_em = v_agora, ajustado_por_id = v_ator, atualizado_em = v_agora,
      historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'vencimento',
        'texto', 'Vencimento ' || case when t.vencimento is null then 'definido: ' else 'de ' || to_char(t.vencimento, fmt) || ' para ' end || to_char(v_venc, fmt) || '.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = t.id;

  elsif v_acao = 'valor' then
    if t.situacao <> 'aberto' then raise exception 'Só se mexe no valor de conta aberta.' using errcode = 'CR025'; end if;
    begin v_valor := nullif(p ->> 'valor', '')::numeric; exception when others then v_valor := null; end;
    if v_valor is null or v_valor <= 0 or v_valor <> round(v_valor, 2) then raise exception 'Informe o valor, maior que zero.' using errcode = 'CR026'; end if;
    if v_valor <= t.valor - v_saldo then raise exception 'Já entrou R$ % nesta conta: o valor precisa ser maior.', replace(to_char(t.valor - v_saldo, 'FM999999990.00'), '.', ',') using errcode = 'CR027'; end if;
    if not t.valor_a_confirmar and v_valor = t.valor then raise exception 'O valor já é este. Nada mudou.' using errcode = 'CR028'; end if;
    if not t.valor_a_confirmar and length(v_motivo) < 5 then raise exception 'Diga o motivo de mudar o valor (5 letras ou mais).' using errcode = 'CR029'; end if;
    update public.financeiro_receber set valor = v_valor, valor_a_confirmar = false, atualizado_em = v_agora,
      historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'valor',
        'texto', 'Valor de R$ ' || replace(to_char(t.valor, 'FM999999990.00'), '.', ',') || ' para R$ ' || replace(to_char(v_valor, 'FM999999990.00'), '.', ',') || '.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = t.id;

  elsif v_acao = 'onde' then
    if t.situacao <> 'aberto' then raise exception 'Só se muda onde está uma conta aberta.' using errcode = 'CR030'; end if;
    v_onde := btrim(coalesce(p ->> 'onde', ''));
    if v_onde not in ('carteira', 'cobranca', 'antecipado') then raise exception 'Escolha onde a conta está.' using errcode = 'CR031'; end if;
    begin v_conta := nullif(p ->> 'conta_id', '')::uuid; v_dia := nullif(p ->> 'antecipado_em', '')::date;
      v_taxa := nullif(p ->> 'taxa', '')::numeric; v_liq := nullif(p ->> 'liquido', '')::numeric;
    exception when others then v_conta := null; v_dia := null; v_taxa := null; v_liq := null; end;
    if v_onde <> 'carteira' and not exists (select 1 from public.contas_bancarias c where c.id = v_conta and c.empresa = t.empresa and c.ativo) then
      raise exception 'Escolha uma conta bancária ativa da %.', t.empresa using errcode = 'CR032';
    end if;
    if v_onde = 'antecipado' then
      if v_dia is null or v_dia > v_hoje or v_dia < date '2020-01-01' then raise exception 'Informe o dia da antecipação (até hoje).' using errcode = 'CR033'; end if;
      if v_liq is null or v_liq <= 0 or v_liq > v_saldo then raise exception 'Informe o valor que caiu na conta (maior que zero e até o que falta receber).' using errcode = 'CR034'; end if;
      if v_taxa is null then v_taxa := v_saldo - v_liq; end if;
      if v_taxa < 0 then raise exception 'A taxa não pode ser negativa.' using errcode = 'CR035'; end if;
    end if;
    if t.onde = 'antecipado' and v_onde <> 'antecipado' and length(v_motivo) < 5 then
      raise exception 'Diga o que aconteceu com a antecipação (ex.: o banco cobrou de volta), 5 letras ou mais.' using errcode = 'CR036';
    end if;
    v_texto := case v_onde
      when 'carteira' then 'Voltou para a carteira.'
      when 'cobranca' then 'Em cobrança no banco (' || (select apelido from public.contas_bancarias where id = v_conta) || ').'
      else 'Antecipada em ' || to_char(v_dia, fmt) || ' (' || (select apelido from public.contas_bancarias where id = v_conta) || '): caiu R$ ' || replace(to_char(v_liq, 'FM999999990.00'), '.', ',') || ', taxa R$ ' || replace(to_char(v_taxa, 'FM999999990.00'), '.', ',') || '.' end
      || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end;
    update public.financeiro_receber set onde = v_onde, conta_id = case when v_onde = 'carteira' then null else v_conta end,
      antecipado_em = case when v_onde = 'antecipado' then v_dia end, antecipacao_taxa = case when v_onde = 'antecipado' then v_taxa end,
      antecipacao_liquido = case when v_onde = 'antecipado' then v_liq end, atualizado_em = v_agora,
      historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'onde', 'texto', v_texto))
     where id = t.id;

  elsif v_acao = 'receber' then
    if t.situacao <> 'aberto' then raise exception 'Esta conta não está aberta.' using errcode = 'CR040'; end if;
    begin v_dia := nullif(p ->> 'dia', '')::date; v_conta := nullif(p ->> 'conta_id', '')::uuid;
      v_rec := coalesce(nullif(p ->> 'recebido', '')::numeric, 0); v_ret := coalesce(nullif(p ->> 'retido', '')::numeric, 0);
      v_des := coalesce(nullif(p ->> 'desconto', '')::numeric, 0); v_jur := coalesce(nullif(p ->> 'juros', '')::numeric, 0);
    exception when others then v_dia := null; end;
    if v_dia is null or v_dia > v_hoje or v_dia < date '2020-01-01' then raise exception 'Informe o dia em que o dinheiro entrou (até hoje).' using errcode = 'CR041'; end if;
    if not exists (select 1 from public.contas_bancarias c where c.id = v_conta and c.empresa = t.empresa and c.ativo) then
      raise exception 'Escolha uma conta bancária ativa da %.', t.empresa using errcode = 'CR042';
    end if;
    if v_rec < 0 or v_ret < 0 or v_des < 0 or v_jur < 0 or v_rec <> round(v_rec, 2) or v_ret <> round(v_ret, 2) or v_des <> round(v_des, 2) or v_jur <> round(v_jur, 2) then
      raise exception 'Informe valores em reais, sem número negativo.' using errcode = 'CR043';
    end if;
    if v_rec + v_ret + v_des <= 0 then raise exception 'Informe o que entrou, o que foi retido ou o desconto.' using errcode = 'CR044'; end if;
    if v_rec + v_ret + v_des > v_saldo + v_jur then
      raise exception 'A soma passa do que falta receber (R$ %). Se entrou a mais, informe a diferença em Juros.', replace(to_char(v_saldo, 'FM999999990.00'), '.', ',') using errcode = 'CR045';
    end if;
    insert into public.financeiro_receber_baixas (titulo_id, dia, conta_id, recebido, retido, desconto, juros, observacao, criado_por_id, criado_por_nome)
    values (t.id, v_dia, v_conta, v_rec, v_ret, v_des, v_jur, nullif(btrim(p ->> 'observacao'), ''), v_ator, v_nome);
    v_saldo := v_saldo + v_jur - v_rec - v_ret - v_des;
    update public.financeiro_receber set situacao = case when v_saldo <= 0 then 'recebido' else 'aberto' end, atualizado_em = v_agora,
      historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'recebido',
        'texto', 'Recebido em ' || to_char(v_dia, fmt) || ': R$ ' || replace(to_char(v_rec, 'FM999999990.00'), '.', ',')
          || case when v_ret > 0 then ', retido R$ ' || replace(to_char(v_ret, 'FM999999990.00'), '.', ',') else '' end
          || case when v_des > 0 then ', desconto R$ ' || replace(to_char(v_des, 'FM999999990.00'), '.', ',') else '' end
          || case when v_jur > 0 then ', juros R$ ' || replace(to_char(v_jur, 'FM999999990.00'), '.', ',') else '' end
          || case when v_saldo > 0 then '. Falta R$ ' || replace(to_char(v_saldo, 'FM999999990.00'), '.', ',') || '.' else '. Conta recebida.' end))
     where id = t.id;

  elsif v_acao = 'estornar' then
    begin v_baixa := nullif(p ->> 'baixa_id', '')::uuid; exception when others then v_baixa := null; end;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo do estorno (5 letras ou mais).' using errcode = 'CR050'; end if;
    update public.financeiro_receber_baixas set estornada_em = v_agora, estornada_por_id = v_ator, estorno_motivo = v_motivo
     where id = v_baixa and titulo_id = t.id and estornada_em is null;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'Este recebimento não existe ou já foi estornado. Leia de novo.' using errcode = 'CR051'; end if;
    update public.financeiro_receber set situacao = 'aberto', atualizado_em = v_agora,
      historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'estorno', 'texto', 'Recebimento estornado. Motivo: ' || v_motivo))
     where id = t.id;

  elsif v_acao = 'cancelar' then
    if t.situacao <> 'aberto' then raise exception 'Só se cancela conta aberta.' using errcode = 'CR055'; end if;
    if exists (select 1 from public.financeiro_receber_baixas b where b.titulo_id = t.id and b.estornada_em is null) or t.onde = 'antecipado' then
      raise exception 'Há dinheiro recebido ou antecipado nesta conta: estorne o recebimento ou desfaça a antecipação antes.' using errcode = 'CR056';
    end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo do cancelamento (5 letras ou mais).' using errcode = 'CR057'; end if;
    update public.financeiro_receber set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_motivo = v_motivo, cancelado_origem = 'pessoa',
      onde = 'carteira', conta_id = null, atualizado_em = v_agora,
      historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'cancelado', 'texto', 'Cancelada. Motivo: ' || v_motivo))
     where id = t.id;

  else   -- reabrir
    if t.situacao <> 'cancelado' then raise exception 'Esta conta não está cancelada.' using errcode = 'CR058'; end if;
    if t.cancelado_origem is distinct from 'pessoa' then raise exception 'Quem cancelou foi o sistema, por causa da nota: %', coalesce(t.cancelado_motivo, '') using errcode = 'CR059'; end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de reabrir (5 letras ou mais).' using errcode = 'CR057'; end if;
    if t.chave is not null and exists (select 1 from public.financeiro_receber o where o.chave = t.chave and o.origem = t.origem and o.parcela_n = t.parcela_n and o.situacao <> 'cancelado') then
      raise exception 'Já há outra conta aberta para esta mesma parcela.' using errcode = 'CR062';
    end if;
    if t.origem = 'manual' and t.nota_numero is not null and exists (select 1 from public.financeiro_receber o where o.id <> t.id and o.situacao <> 'cancelado' and o.empresa = t.empresa and o.nota_numero = t.nota_numero
         and (o.nota_de_servico = t.nota_de_servico or (t.cliente_doc is not null and o.cliente_doc = t.cliente_doc))) then
      raise exception 'Já há outra conta para a nota % desta empresa.', t.nota_numero using errcode = 'CR062';
    end if;
    if t.chave is not null and (exists (select 1 from public.fiscal_eventos v where v.chave = t.chave and v.tp_evento = '110111' and (v.cstat is null or v.cstat in ('135', '136', '155')))
         or exists (select 1 from public.fiscal_notas f where f.chave = t.chave and f.autorizada is false)) then
      raise exception 'A nota foi cancelada ou não foi autorizada na Fazenda: esta conta não se reabre.' using errcode = 'CR063';
    end if;
    update public.financeiro_receber set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
      historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'reaberto', 'texto', 'Reaberta. Motivo: ' || v_motivo))
     where id = t.id;
  end if;

  return jsonb_build_object('ok', true, 'id', t.id, 'numero', t.numero);
end;
$$;
revoke all on function public.financeiro_receber_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_receber_gravar(jsonb) to authenticated;

-- ═══ Conferir com as notas ═══════════════════════════════════════════════════════════════════
create or replace function public.financeiro_receber_refazer()
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare k text; r jsonb; v_notas int := 0; v_criados int := 0; v_cancelados int := 0; v_nao int := 0;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a receber são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CR001';
  end if;
  for k in select chave from public.fiscal_notas order by emissao_dia, chave loop
    r := public.financeiro_receber_sincronizar(k);
    v_notas := v_notas + 1;
    v_criados := v_criados + coalesce((r ->> 'criados')::int, 0);
    v_cancelados := v_cancelados + coalesce((r ->> 'cancelados')::int, 0);
    v_nao := v_nao + coalesce((r ->> 'nao_lidas')::int, 0);
  end loop;
  return jsonb_build_object('notas', v_notas, 'criados', v_criados, 'cancelados', v_cancelados, 'nao_lidas', v_nao);
end;
$$;
revoke all on function public.financeiro_receber_refazer() from public, anon;
grant execute on function public.financeiro_receber_refazer() to authenticated;
