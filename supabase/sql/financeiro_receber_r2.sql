-- Contas a receber, fatia R2 (24/12/2026, decisões do Matheus Spinelli no mesmo dia): o órgão público.
--   1) Etapas: nota emitida, ACEITE do órgão, LIQUIDAÇÃO e pagamento, cada uma com o seu dia.
--   2) Com o aceite, o vencimento passa a contar do aceite pelo prazo do cliente (antes dele é só previsão pela emissão).
--   3) Só o Financeiro anota (a mesma regra da tela). O prazo médio real de cada cliente sai das contas já recebidas.
--   4) O comprovante do recebimento entra, opcional, na pasta privada contas-a-receber/.
-- Órgão público = marcado no prazo do cliente, ou o "tipo de órgão" do cadastro fiscal. Nada se apaga; nenhuma conta existente muda.
-- Erros novos: CR046, CR047 (comprovante), CR070 a CR076 (aceite) e CR080 a CR084 (liquidação). Desfazer: financeiro_receber_r2_reverter.sql (só antes de o Financeiro usar).

set local lock_timeout = '3s';

alter table public.financeiro_receber add column if not exists aceite_dia date, add column if not exists liquidacao_dia date;
alter table public.financeiro_receber drop constraint if exists financeiro_receber_liquidacao_ck;
alter table public.financeiro_receber add constraint financeiro_receber_liquidacao_ck check (liquidacao_dia is null or (aceite_dia is not null and liquidacao_dia >= aceite_dia));
alter table public.financeiro_prazos_clientes add column if not exists orgao_publico boolean not null default false;
alter table public.financeiro_receber_baixas add column if not exists comprovante text check (comprovante is null or comprovante like 'privado:contas-a-receber/%'),
  add column if not exists comprovante_nome text;

-- a pasta privada dos comprovantes: só o Financeiro com "Ver valores" (e o Admin), como a das contas a pagar
drop policy if exists "acn-privado contas a receber leitura" on storage.objects;
create policy "acn-privado contas a receber leitura" on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'acn-privado' or name not like 'contas-a-receber/%' or ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())));
drop policy if exists "acn-privado contas a receber envio" on storage.objects;
create policy "acn-privado contas a receber envio" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'acn-privado' or name not like 'contas-a-receber/%' or ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())));

-- ═══ A leitura da tela (com o órgão, as etapas, o comprovante e o prazo médio) ═══
create or replace function public.financeiro_receber_ler(p_ids uuid[] default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_titulos jsonb; v_prazos jsonb; v_sem jsonb; v_medias jsonb;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a receber são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CR001';
  end if;

  with orgaos as materialized (
    -- órgão público: marcado no prazo do cliente, ou o "tipo de órgão" do cadastro fiscal
    select documento as doc from public.financeiro_prazos_clientes where orgao_publico
    union
    select regexp_replace(coalesce(c.documento, ''), '\D', '', 'g') from public.fiscal_clientes f join public.clientes c on c.id = f.cliente_id where f.tipo_orgao is not null and f.tipo_orgao <> 'nenhum'
  ), b as (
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
      'aceite_dia', t.aceite_dia, 'liquidacao_dia', t.liquidacao_dia, 'orgao', coalesce(t.cliente_doc in (select doc from orgaos), false),
      'onde', t.onde, 'conta_id', t.conta_id, 'antecipado_em', t.antecipado_em, 'antecipacao_taxa', t.antecipacao_taxa, 'antecipacao_liquido', t.antecipacao_liquido,
      'nota_cancelada_com_recebimento', t.nota_cancelada_com_recebimento, 'cancelado_motivo', t.cancelado_motivo, 'cancelado_origem', t.cancelado_origem,
      'recebido', coalesce(b.recebido, 0), 'retido', coalesce(b.retido, 0), 'desconto', coalesce(b.desconto, 0), 'juros', coalesce(b.juros, 0),
      'atualizado_em', t.atualizado_em,
      'xml_guardado', t.origem = 'manual' and not t.nota_de_servico and t.nota_numero is not null and exists (select 1 from public.fiscal_notas f
          join public.fiscal_emitentes m on regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = f.emitente_cnpj where m.codigo = t.empresa and f.numero = t.nota_numero),
      'historico', case when p_ids is null then null else t.historico end,
      'baixas', case when p_ids is null then null else coalesce((
        select jsonb_agg(jsonb_build_object('id', x.id, 'dia', x.dia, 'conta_id', x.conta_id, 'recebido', x.recebido, 'retido', x.retido, 'desconto', x.desconto, 'juros', x.juros,
          'observacao', x.observacao, 'por', x.criado_por_nome, 'comprovante', x.comprovante, 'comprovante_nome', x.comprovante_nome, 'estornada_em', x.estornada_em, 'estorno_motivo', x.estorno_motivo) order by x.dia, x.criado_em)
        from public.financeiro_receber_baixas x where x.titulo_id = t.id), '[]'::jsonb) end)
    order by t.vencimento nulls first, t.numero), '[]'::jsonb)
  into v_titulos
  from public.financeiro_receber t
  left join public.clientes c on c.id = t.cliente_id
  left join b on b.titulo_id = t.id
  where p_ids is null or t.id = any(p_ids);

  select coalesce(jsonb_agg(jsonb_build_object('documento', p.documento, 'cliente_nome', p.cliente_nome, 'prazo_dias', p.prazo_dias, 'sobrepoe_nota', p.sobrepoe_nota, 'orgao_publico', p.orgao_publico) order by p.cliente_nome, p.documento), '[]'::jsonb)
    into v_prazos from public.financeiro_prazos_clientes p;

  -- quantos dias cada cliente leva para pagar (contas já recebidas): da emissão e, no órgão, do aceite. A lançada à mão não diz a emissão e fica fora da conta da emissão.
  with pagas as (
    select r.cliente_doc, max(r.cliente_nome) as nome, r.id, r.origem, r.emissao_dia, r.aceite_dia, max(x.dia) as dia
      from public.financeiro_receber r join public.financeiro_receber_baixas x on x.titulo_id = r.id and x.estornada_em is null
     where p_ids is null and r.situacao = 'recebido' and r.cliente_doc is not null
     group by r.cliente_doc, r.id
  )
  select coalesce(jsonb_agg(jsonb_build_object('documento', m.cliente_doc, 'cliente_nome', m.nome, 'contas', m.contas, 'dias_emissao', m.de, 'dias_aceite', m.da) order by m.nome), '[]'::jsonb)
    into v_medias
    from (select cliente_doc, max(nome) as nome, count(*) as contas,
                 round(avg(dia - emissao_dia) filter (where origem <> 'manual' and emissao_dia is not null)) as de,
                 round(avg(dia - aceite_dia) filter (where aceite_dia is not null)) as da
            from pagas group by cliente_doc) m;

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

  return jsonb_build_object('hoje', (now() at time zone 'America/Sao_Paulo')::date, 'inicio', date '2026-12-01', 'titulos', v_titulos, 'prazos', v_prazos, 'sem_xml', v_sem, 'medias', v_medias);
end;
$$;

-- ═══ A porta das pessoas (com aceite, liquidação e comprovante) ═══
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
  v_orgao boolean; v_comp text; v_comp_nome text;
  fmt constant text := 'DD/MM/YYYY';
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a receber são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CR001';
  end if;
  if v_acao not in ('manual', 'vencimento', 'valor', 'onde', 'receber', 'estornar', 'cancelar', 'reabrir', 'prazo', 'aceite', 'liquidacao', 'anexar') then
    raise exception 'Falta o que fazer. Atualize a tela e tente de novo.' using errcode = 'CR002';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está no computador, não a pessoa do "Ver como"
  v_nome := coalesce(v_nome, 'Usuário');

  if v_acao = 'prazo' then
    v_doc := regexp_replace(coalesce(p ->> 'documento', ''), '\D', '', 'g');
    begin v_prazo := nullif(btrim(p ->> 'prazo_dias'), '')::int; exception when others then v_prazo := null; end;
    v_orgao := coalesce((p ->> 'orgao_publico')::boolean, false);
    v_sobre := coalesce((p ->> 'sobrepoe_nota')::boolean, false) or v_orgao;   -- órgão público: a data escrita na nota não vale (vale o aceite e, antes dele, o prazo)
    if length(v_doc) not in (11, 14) then raise exception 'O prazo é por CNPJ ou CPF: este cliente não tem documento na nota.' using errcode = 'CR060'; end if;
    if v_prazo is null or v_prazo < 0 or v_prazo > 365 then raise exception 'Informe o prazo em dias, de 0 a 365.' using errcode = 'CR061'; end if;
    v_cliente := nullif(btrim(p ->> 'cliente_nome'), '');
    insert into public.financeiro_prazos_clientes (documento, cliente_nome, prazo_dias, sobrepoe_nota, orgao_publico, atualizado_em, atualizado_por_id)
    values (v_doc, v_cliente, v_prazo, v_sobre, v_orgao, v_agora, v_ator)
    on conflict (documento) do update set cliente_nome = coalesce(excluded.cliente_nome, public.financeiro_prazos_clientes.cliente_nome), prazo_dias = excluded.prazo_dias,
      sobrepoe_nota = excluded.sobrepoe_nota, orgao_publico = excluded.orgao_publico, atualizado_em = v_agora, atualizado_por_id = v_ator;
    -- recalcula as contas abertas deste cliente que ninguém ajustou à mão (a data da nota só é trocada quando o prazo vale sobre ela); com aceite, o prazo conta do aceite
    update public.financeiro_receber r
       set vencimento = coalesce(r.aceite_dia, r.emissao_dia, r.criado_em::date) + v_prazo, vencimento_a_confirmar = (r.aceite_dia is null), atualizado_em = v_agora,
           historico = r.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'vencimento',
             'texto', 'Vencimento calculado pelo prazo do cliente (' || v_prazo || ' dias' || case when r.aceite_dia is not null then ' a contar do aceite' else '' end || '): '
               || to_char(coalesce(r.aceite_dia, r.emissao_dia, r.criado_em::date) + v_prazo, fmt) || '.'))
     where r.cliente_doc = v_doc and r.situacao = 'aberto' and r.ajustado_em is null and (r.origem <> 'manual' or r.aceite_dia is not null)
       and (r.vencimento_a_confirmar or v_sobre or r.aceite_dia is not null)
       and r.vencimento is distinct from coalesce(r.aceite_dia, r.emissao_dia, r.criado_em::date) + v_prazo;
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
    v_comp := nullif(btrim(p ->> 'comprovante'), '');
    v_comp_nome := nullif(btrim(p ->> 'comprovante_nome'), '');
    if v_comp is not null and v_comp not like 'privado:contas-a-receber/' || t.id::text || '/%' then
      raise exception 'O comprovante não é desta conta. Anexe de novo.' using errcode = 'CR046';
    end if;
    if v_rec + v_ret + v_des > v_saldo + v_jur then
      raise exception 'A soma passa do que falta receber (R$ %). Se entrou a mais, informe a diferença em Juros.', replace(to_char(v_saldo, 'FM999999990.00'), '.', ',') using errcode = 'CR045';
    end if;
    insert into public.financeiro_receber_baixas (titulo_id, dia, conta_id, recebido, retido, desconto, juros, observacao, criado_por_id, criado_por_nome, comprovante, comprovante_nome)
    values (t.id, v_dia, v_conta, v_rec, v_ret, v_des, v_jur, nullif(btrim(p ->> 'observacao'), ''), v_ator, v_nome, v_comp, v_comp_nome);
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

  elsif v_acao = 'aceite' then
    if t.situacao = 'cancelado' then raise exception 'Conta cancelada: não se anota o aceite.' using errcode = 'CR070'; end if;
    begin v_dia := nullif(p ->> 'dia', '')::date; exception when others then raise exception 'Informe o dia do aceite.' using errcode = 'CR074'; end;
    select q.prazo_dias into v_prazo from public.financeiro_prazos_clientes q where q.documento = t.cliente_doc;
    if v_dia is null then
      if t.aceite_dia is null then raise exception 'Esta conta não tem aceite anotado.' using errcode = 'CR071'; end if;
      if t.liquidacao_dia is not null then raise exception 'Desfaça a liquidação antes de desfazer o aceite.' using errcode = 'CR072'; end if;
      if length(v_motivo) < 5 then raise exception 'Diga o motivo (5 letras ou mais).' using errcode = 'CR073'; end if;
      v_venc := case when t.situacao = 'aberto' and v_prazo is not null then coalesce(t.emissao_dia, t.criado_em::date) + v_prazo else t.vencimento end;
      update public.financeiro_receber set aceite_dia = null, vencimento = v_venc, vencimento_a_confirmar = vencimento_a_confirmar or t.situacao = 'aberto', atualizado_em = v_agora,
        historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'aceite', 'texto', 'Aceite desfeito. Motivo: ' || v_motivo))
       where id = t.id;
    else
      if v_dia > v_hoje or v_dia < (case when t.origem = 'manual' then date '2020-01-01' else coalesce(t.emissao_dia, date '2020-01-01') end) then
        raise exception 'O aceite é de hoje para trás, e não antes da emissão da nota.' using errcode = 'CR074';
      end if;
      if t.liquidacao_dia is not null and v_dia > t.liquidacao_dia then raise exception 'O aceite não pode ser depois da liquidação.' using errcode = 'CR075'; end if;
      if t.aceite_dia = v_dia then raise exception 'O aceite já é deste dia. Nada mudou.' using errcode = 'CR076'; end if;
      if t.aceite_dia is not null and length(v_motivo) < 5 then raise exception 'Diga o motivo de mudar o dia do aceite (5 letras ou mais).' using errcode = 'CR073'; end if;
      v_venc := case when t.situacao = 'aberto' and v_prazo is not null then v_dia + v_prazo end;
      update public.financeiro_receber set aceite_dia = v_dia, atualizado_em = v_agora,
        vencimento = coalesce(v_venc, vencimento),
        vencimento_a_confirmar = case when v_venc is not null then false else vencimento_a_confirmar end,
        ajustado_em = case when v_venc is not null then null else ajustado_em end,
        ajustado_por_id = case when v_venc is not null then null else ajustado_por_id end,
        historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'aceite', 'texto',
          'Aceite do órgão em ' || to_char(v_dia, fmt) || '.'
          || case when v_venc is not null then ' Vencimento pelo aceite: ' || to_char(v_venc, fmt) || ' (' || v_prazo || ' dias).'
                  when t.situacao = 'aberto' then ' O cliente ainda não tem prazo: defina para o vencimento contar do aceite.' else '' end
          || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
       where id = t.id;
    end if;

  elsif v_acao = 'liquidacao' then
    if t.situacao = 'cancelado' then raise exception 'Conta cancelada: não se anota a liquidação.' using errcode = 'CR080'; end if;
    begin v_dia := nullif(p ->> 'dia', '')::date; exception when others then raise exception 'Informe o dia da liquidação.' using errcode = 'CR083'; end;
    if v_dia is null then
      if t.liquidacao_dia is null then raise exception 'Esta conta não tem liquidação anotada.' using errcode = 'CR081'; end if;
      if length(v_motivo) < 5 then raise exception 'Diga o motivo (5 letras ou mais).' using errcode = 'CR073'; end if;
    else
      if t.aceite_dia is null then raise exception 'Anote o aceite antes da liquidação.' using errcode = 'CR082'; end if;
      if v_dia > v_hoje or v_dia < t.aceite_dia then raise exception 'A liquidação é entre o dia do aceite e hoje.' using errcode = 'CR083'; end if;
      if t.liquidacao_dia = v_dia then raise exception 'A liquidação já é deste dia. Nada mudou.' using errcode = 'CR084'; end if;
      if t.liquidacao_dia is not null and length(v_motivo) < 5 then raise exception 'Diga o motivo de mudar o dia da liquidação (5 letras ou mais).' using errcode = 'CR073'; end if;
    end if;
    update public.financeiro_receber set liquidacao_dia = v_dia, atualizado_em = v_agora,
      historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'liquidacao', 'texto',
        case when v_dia is null then 'Liquidação desfeita.' else 'Liquidada pelo órgão em ' || to_char(v_dia, fmt) || '.' end || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = t.id;

  elsif v_acao = 'anexar' then
    begin v_baixa := nullif(p ->> 'baixa_id', '')::uuid; exception when others then v_baixa := null; end;
    v_comp := nullif(btrim(p ->> 'comprovante'), '');
    v_comp_nome := nullif(btrim(p ->> 'comprovante_nome'), '');
    if v_comp is null or v_comp not like 'privado:contas-a-receber/' || t.id::text || '/%' then raise exception 'O comprovante não é desta conta. Anexe de novo.' using errcode = 'CR046'; end if;
    update public.financeiro_receber_baixas set comprovante = v_comp, comprovante_nome = v_comp_nome where id = v_baixa and titulo_id = t.id and estornada_em is null and comprovante is null;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'Este recebimento não existe, foi estornado ou já tem comprovante. Leia de novo.' using errcode = 'CR047'; end if;
    update public.financeiro_receber set atualizado_em = v_agora,
      historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'comprovante', 'texto', 'Comprovante anexado: ' || coalesce(v_comp_nome, 'arquivo') || '.'))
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
