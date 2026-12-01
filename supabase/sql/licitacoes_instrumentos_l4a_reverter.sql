-- Reverter a L4a (30/11/2026): devolve a ata e a leitura da página ao que eram na L3b e tira as tabelas de aditivo.
-- SÓ vale enquanto NÃO há aditivo registrado: o reverter recusa e para (apagar aditivo seria apagar dado do usuário, e o aditivo de quantidade já mexeu na quantidade registrada dos itens).
-- As duas funções voltam com o MESMO texto de antes (conferido por md5 do corpo no ensaio de 30/11/2026: licitacao_instrumento_gravar 101a08b3a1e7f9e88c37896baecd482c, licitacao_instrumento_detalhe 526c314c236750b3637afa10397c2bef).
set local lock_timeout = '3s';

do $$
begin
  if exists (select 1 from public.licitacao_instrumento_aditivos) then
    raise exception 'Já existem aditivos registrados: reverter a L4a apagaria dado do usuário. Não reverta; converse antes.';
  end if;
end $$;

create or replace function public.licitacao_instrumento_gravar(p_id uuid, p_dados jsonb, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  u record; antes public.licitacao_instrumentos%rowtype; novo public.licitacao_instrumentos%rowtype; lic record;
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  autor text; mudou text[] := '{}'; agora timestamptz := now(); inserindo boolean := (p_id is null);
  ve_valores boolean; valor_antes numeric; valor_novo numeric; valor_mudou boolean := false; entrada jsonb;
begin
  select u2.id, u2.nome, u2.email, u2.perfil into u from public.auth_usuarios u2 where u2.auth_id = public.uid_efetivo() and coalesce(u2.ativo, false) limit 1;
  if u.id is null or not (select public.tem_alguma_aba(array['licitacoes'])) then
    return jsonb_build_object('ok', false, 'codigo', 'LI000', 'erro', 'Você não tem acesso às Licitações para gravar uma ata ou contrato.');
  end if;
  autor := case when auth.uid() is distinct from public.uid_efetivo()
                then coalesce((select r.nome from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), 'Admin') || ' (vendo como ' || u.nome || ')'
                else u.nome end;
  ve_valores := (select public.pode_ver_valores());

  if inserindo then
    select l.id, l.status, l.faturamento_empresa into lic from public.licitacoes l where l.id = nullif(d->>'licitacao_id', '')::uuid;
    if lic.id is null then return jsonb_build_object('ok', false, 'codigo', 'LI001', 'erro', 'Não achei a licitação deste instrumento.'); end if;
    if lic.status not in ('Vencida', 'Finalizada') then
      return jsonb_build_object('ok', false, 'codigo', 'LI003', 'erro', 'Só uma licitação Vencida (ou Finalizada) tem ata ou contrato; esta está "' || lic.status || '".');
    end if;
    novo.id := gen_random_uuid(); novo.licitacao_id := lic.id; novo.situacao := 'em_vigor'; novo.aceita_adesao := false; novo.prorrogavel := false;
    novo.historico := '[]'::jsonb; novo.criado_em := agora;
  else
    select * into antes from public.licitacao_instrumentos where id = p_id for update;
    if antes.id is null then return jsonb_build_object('ok', false, 'codigo', 'LI001', 'erro', 'Não achei esta ata ou contrato (talvez a lista esteja antiga).', 'reler', true); end if;
    if p_atualizado_em is not null and antes.atualizado_em <> p_atualizado_em then
      return jsonb_build_object('ok', false, 'codigo', 'LI002', 'erro', 'Outra pessoa mexeu nesta ata ou contrato depois que você abriu. Releia e faça de novo.', 'reler', true);
    end if;
    novo := antes;
  end if;

  begin
    if d ? 'tipo' then novo.tipo := nullif(btrim(d->>'tipo'), ''); end if;
    if d ? 'numero' then novo.numero := btrim(coalesce(d->>'numero', '')); end if;
    if d ? 'orgao_gerenciador' then novo.orgao_gerenciador := nullif(btrim(d->>'orgao_gerenciador'), ''); end if;
    if d ? 'esfera' then novo.esfera := nullif(btrim(d->>'esfera'), ''); end if;
    if d ? 'aceita_adesao' then novo.aceita_adesao := coalesce((d->>'aceita_adesao')::boolean, false); end if;
    if d ? 'empresa' then novo.empresa := case lower(btrim(coalesce(d->>'empresa', ''))) when 'acn' then 'ACN' when 'detech' then 'Detech' else null end; end if;
    if d ? 'data_assinatura' then novo.data_assinatura := nullif(btrim(d->>'data_assinatura'), '')::date; end if;
    if d ? 'vigencia_inicio' then novo.vigencia_inicio := nullif(btrim(d->>'vigencia_inicio'), '')::date; end if;
    if d ? 'vigencia_fim' then novo.vigencia_fim := nullif(btrim(d->>'vigencia_fim'), '')::date; end if;
    if d ? 'prorrogavel' then novo.prorrogavel := coalesce((d->>'prorrogavel')::boolean, false); end if;
    if d ? 'prazo_entrega_dias' then novo.prazo_entrega_dias := nullif(btrim(d->>'prazo_entrega_dias'), '')::integer; end if;
    if d ? 'prazo_entrega_unidade' then novo.prazo_entrega_unidade := nullif(btrim(d->>'prazo_entrega_unidade'), ''); end if;
    if d ? 'prazo_entrega_regra' then novo.prazo_entrega_regra := nullif(btrim(d->>'prazo_entrega_regra'), ''); end if;
    if d ? 'fluxo_entrega' then novo.fluxo_entrega := nullif(btrim(d->>'fluxo_entrega'), ''); end if;
    if d ? 'destino_cidade' then novo.destino_cidade := nullif(btrim(d->>'destino_cidade'), ''); end if;
    if d ? 'destino_uf' then novo.destino_uf := upper(nullif(btrim(d->>'destino_uf'), '')); end if;
    if d ? 'destino_cep' then novo.destino_cep := nullif(btrim(d->>'destino_cep'), ''); end if;
    if d ? 'limite_adesao_pct' then novo.limite_adesao_pct := nullif(btrim(d->>'limite_adesao_pct'), '')::numeric; end if;
    if d ? 'limite_adesoes_total_x' then novo.limite_adesoes_total_x := nullif(btrim(d->>'limite_adesoes_total_x'), '')::numeric; end if;
    if d ? 'situacao' then novo.situacao := nullif(btrim(d->>'situacao'), ''); end if;
    if d ? 'responsavel_nome' then novo.responsavel_nome := nullif(btrim(d->>'responsavel_nome'), ''); end if;
    if d ? 'observacao' then novo.observacao := nullif(btrim(d->>'observacao'), ''); end if;

    if novo.tipo is null or novo.tipo not in ('ata_srp', 'contrato') then return jsonb_build_object('ok', false, 'codigo', 'LI010', 'erro', 'Diga se é ata de registro de preços ou contrato.'); end if;
    if novo.numero is null or novo.numero = '' then return jsonb_build_object('ok', false, 'codigo', 'LI011', 'erro', 'O número da ata ou do contrato é obrigatório.'); end if;
    if novo.empresa is null then return jsonb_build_object('ok', false, 'codigo', 'LI012', 'erro', 'Diga qual empresa fatura: ACN ou Detech.'); end if;
    if novo.vigencia_fim is null then return jsonb_build_object('ok', false, 'codigo', 'LI013', 'erro', 'O fim da vigência é obrigatório: é com ele que o sistema avisa o vencimento.'); end if;
    if novo.vigencia_inicio is not null and novo.vigencia_fim < novo.vigencia_inicio then return jsonb_build_object('ok', false, 'codigo', 'LI014', 'erro', 'O fim da vigência é antes do início.'); end if;
    if novo.destino_uf is not null and novo.destino_uf !~ '^[A-Z]{2}$' then return jsonb_build_object('ok', false, 'codigo', 'LI015', 'erro', 'A UF do destino tem duas letras.'); end if;
    if novo.prazo_entrega_dias is not null and novo.prazo_entrega_unidade is null then novo.prazo_entrega_unidade := 'corridos'; end if;

    if d ? 'valor_global' and ve_valores then
      valor_novo := nullif(btrim(d->>'valor_global'), '')::numeric;
      if valor_novo is not null and valor_novo < 0 then return jsonb_build_object('ok', false, 'codigo', 'LI016', 'erro', 'O valor global não pode ser negativo.'); end if;
      select v.valor_global into valor_antes from public.licitacao_instrumentos_valores v where v.instrumento_id = coalesce(p_id, novo.id);
      valor_mudou := valor_novo is distinct from valor_antes;
    end if;

    if not inserindo then
      if novo.tipo is distinct from antes.tipo then mudou := array_append(mudou, 'tipo'); end if;
      if novo.numero is distinct from antes.numero then mudou := array_append(mudou, 'número'); end if;
      if novo.orgao_gerenciador is distinct from antes.orgao_gerenciador then mudou := array_append(mudou, 'órgão gerenciador'); end if;
      if novo.esfera is distinct from antes.esfera then mudou := array_append(mudou, 'esfera'); end if;
      if novo.aceita_adesao is distinct from antes.aceita_adesao then mudou := array_append(mudou, 'aceita adesão'); end if;
      if novo.empresa is distinct from antes.empresa then mudou := array_append(mudou, 'empresa que fatura'); end if;
      if novo.data_assinatura is distinct from antes.data_assinatura then mudou := array_append(mudou, 'data de assinatura'); end if;
      if novo.vigencia_inicio is distinct from antes.vigencia_inicio then mudou := array_append(mudou, 'início da vigência'); end if;
      if novo.vigencia_fim is distinct from antes.vigencia_fim then mudou := array_append(mudou, 'fim da vigência'); end if;
      if novo.prorrogavel is distinct from antes.prorrogavel then mudou := array_append(mudou, 'prorrogável'); end if;
      if novo.prazo_entrega_dias is distinct from antes.prazo_entrega_dias or novo.prazo_entrega_unidade is distinct from antes.prazo_entrega_unidade
         or novo.prazo_entrega_regra is distinct from antes.prazo_entrega_regra then mudou := array_append(mudou, 'prazo de entrega'); end if;
      if novo.fluxo_entrega is distinct from antes.fluxo_entrega then mudou := array_append(mudou, 'fluxo de entrega'); end if;
      if novo.destino_cidade is distinct from antes.destino_cidade or novo.destino_uf is distinct from antes.destino_uf or novo.destino_cep is distinct from antes.destino_cep then mudou := array_append(mudou, 'destino'); end if;
      if novo.limite_adesao_pct is distinct from antes.limite_adesao_pct or novo.limite_adesoes_total_x is distinct from antes.limite_adesoes_total_x then mudou := array_append(mudou, 'limites de adesão'); end if;
      if novo.situacao is distinct from antes.situacao then mudou := array_append(mudou, 'situação'); end if;
      if novo.responsavel_nome is distinct from antes.responsavel_nome then mudou := array_append(mudou, 'responsável'); end if;
      if novo.observacao is distinct from antes.observacao then mudou := array_append(mudou, 'observação'); end if;
      if valor_mudou then mudou := array_append(mudou, 'valor global'); end if;
      if array_length(mudou, 1) is null then
        return jsonb_build_object('ok', true, 'id', antes.id, 'atualizado_em', antes.atualizado_em, 'sem_mudanca', true);
      end if;
    end if;

    entrada := jsonb_build_object('em', agora, 'por', autor, 'acao', case when inserindo then 'criado' else 'editado' end)
      || case when inserindo then '{}'::jsonb else jsonb_build_object('campos', to_jsonb(mudou)) end
      || case when not inserindo and novo.situacao is distinct from antes.situacao then jsonb_build_object('situacao_de', antes.situacao, 'situacao_para', novo.situacao) else '{}'::jsonb end;
    novo.historico := coalesce(novo.historico, '[]'::jsonb) || jsonb_build_array(entrada);
    novo.atualizado_em := agora;
    novo.atualizado_por_nome := autor;

    if inserindo then
      novo.criado_por := u.email; novo.criado_por_nome := autor;
      insert into public.licitacao_instrumentos select novo.*;
    else
      update public.licitacao_instrumentos t set
        tipo = novo.tipo, numero = novo.numero, orgao_gerenciador = novo.orgao_gerenciador, esfera = novo.esfera, aceita_adesao = novo.aceita_adesao, empresa = novo.empresa,
        data_assinatura = novo.data_assinatura, vigencia_inicio = novo.vigencia_inicio, vigencia_fim = novo.vigencia_fim, prorrogavel = novo.prorrogavel,
        prazo_entrega_dias = novo.prazo_entrega_dias, prazo_entrega_unidade = novo.prazo_entrega_unidade, prazo_entrega_regra = novo.prazo_entrega_regra,
        fluxo_entrega = novo.fluxo_entrega, destino_cidade = novo.destino_cidade, destino_uf = novo.destino_uf, destino_cep = novo.destino_cep,
        limite_adesao_pct = novo.limite_adesao_pct, limite_adesoes_total_x = novo.limite_adesoes_total_x, situacao = novo.situacao,
        responsavel_nome = novo.responsavel_nome, observacao = novo.observacao, historico = novo.historico, atualizado_em = novo.atualizado_em, atualizado_por_nome = novo.atualizado_por_nome
       where t.id = antes.id;
    end if;
    if d ? 'valor_global' and ve_valores and (inserindo or valor_mudou) then
      insert into public.licitacao_instrumentos_valores (instrumento_id, valor_global, atualizado_em) values (novo.id, valor_novo, agora)
        on conflict (instrumento_id) do update set valor_global = excluded.valor_global, atualizado_em = excluded.atualizado_em;
    end if;
    return jsonb_build_object('ok', true, 'id', novo.id, 'atualizado_em', agora);
  exception
    when unique_violation then return jsonb_build_object('ok', false, 'codigo', 'LI020', 'erro', 'Já existe uma ata ou contrato com este número nesta licitação.');
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LI021', 'erro', 'Algum campo veio num formato que não entendi (data, número ou tipo). Confira e tente de novo.');
    when check_violation then return jsonb_build_object('ok', false, 'codigo', 'LI022', 'erro', 'Algum valor está fora do que o cadastro aceita (esfera, prazo, limite ou situação). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_instrumento_gravar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_instrumento_gravar(uuid, jsonb, timestamptz) to authenticated;

create or replace function public.licitacao_instrumento_detalhe(p_id uuid)
returns jsonb language sql stable set search_path to 'public', 'pg_temp' as $f$
  with ve as materialized (select (select public.pode_ver_valores()) as v)
  select jsonb_build_object(
    've_valores', (select v from ve),
    'itens', coalesce((
      select jsonb_agg(to_jsonb(i) || case when (select v from ve)
                                           then jsonb_build_object('valor_unitario', (select iv.valor_unitario from public.licitacao_instrumento_itens_valores iv where iv.item_id = i.id))
                                           else '{}'::jsonb end
                       order by i.ordem, i.id)
        from public.licitacao_instrumento_itens i where i.instrumento_id = p_id), '[]'::jsonb),
    'empenhos', coalesce((
      select jsonb_agg(to_jsonb(e) || jsonb_build_object('linhas', coalesce((
                         select jsonb_agg(to_jsonb(x) || case when (select v from ve)
                                                              then jsonb_build_object('valor_unitario', (select ev.valor_unitario from public.licitacao_empenho_itens_valores ev where ev.empenho_item_id = x.id))
                                                              else '{}'::jsonb end
                                          order by x.criado_em, x.id)
                           from public.licitacao_empenho_itens x where x.empenho_id = e.id), '[]'::jsonb),
                       'entregas', coalesce((
                         select jsonb_agg(to_jsonb(g) || jsonb_build_object('linhas', coalesce((
                                           select jsonb_agg(to_jsonb(y) order by y.criado_em, y.id) from public.licitacao_entrega_itens y where y.entrega_id = g.id), '[]'::jsonb))
                                          order by g.numero)
                           from public.licitacao_entregas g where g.empenho_id = e.id), '[]'::jsonb))
                       order by e.criado_em desc, e.id)
        from public.licitacao_empenhos e where e.instrumento_id = p_id), '[]'::jsonb)
  )
$f$;
revoke all on function public.licitacao_instrumento_detalhe(uuid) from public, anon;
grant execute on function public.licitacao_instrumento_detalhe(uuid) to authenticated;

drop function if exists public.licitacao_aditivo_gravar(uuid, jsonb, timestamptz);
drop function if exists public.licitacao_aditivo_cancelar(uuid, text, timestamptz);
drop table if exists public.licitacao_aditivo_itens;
drop table if exists public.licitacao_instrumento_aditivos;
-- as colunas de pessoa dessa tabela ficam registradas em `pessoa_colunas`; sem a tabela elas não fazem nada, mas dá para limpar:
delete from public.pessoa_colunas where tabela = 'licitacao_instrumento_aditivos';
