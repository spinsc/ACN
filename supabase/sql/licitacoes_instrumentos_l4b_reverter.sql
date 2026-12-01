-- Reverter a L4b (01/12/2026): devolve o cancelamento do empenho, o da entrega e a leitura da página ao que eram na L4a e tira as tabelas e as funções das notas.
-- SÓ vale enquanto NÃO há nota lançada: o reverter recusa e para (apagar nota seria apagar dado do usuário).
-- As três funções voltam com o MESMO texto de antes (conferido por md5 do corpo no ensaio de 01/12/2026: licitacao_empenho_cancelar eaa0c77b060d788115062f542e17fc39,
-- licitacao_entrega_cancelar 7b97f707713e14ec2bbe4468b977c72b, licitacao_instrumento_detalhe 7cdd2a2df0ba0ac16fb07a3536097c86).
set local lock_timeout = '3s';

do $$
begin
  if exists (select 1 from public.licitacao_notas) then
    raise exception 'Já existem notas fiscais lançadas: reverter a L4b apagaria dado do usuário. Não reverta; converse antes.';
  end if;
end $$;

create or replace function public.licitacao_empenho_cancelar(p_id uuid, p_motivo text, p_atualizado_em timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  a jsonb := public.licitacao_contrato_ator();
  v_instr uuid; v_ins public.licitacao_instrumentos%rowtype; v_antes public.licitacao_empenhos%rowtype;
  v_agora timestamptz := now(); v_autor text; v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LE000', 'erro', 'Você não tem acesso às Licitações para cancelar um empenho.'); end if;
  v_autor := a->>'autor';
  begin
    select e.instrumento_id into v_instr from public.licitacao_empenhos e where e.id = p_id;
    if v_instr is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    select * into v_antes from public.licitacao_empenhos where id = p_id for update;
    if v_antes.id is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    if v_antes.situacao = 'cancelado' then raise exception '%', 'LE041|Este empenho já está cancelado.'; end if;
    if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
      raise exception '%', 'LE003|Outra pessoa mexeu neste empenho depois que você abriu. Releia e faça de novo.';
    end if;
    if length(v_motivo) < 5 then raise exception '%', 'LE040|Diga o motivo do cancelamento (5 letras ou mais).'; end if;
    -- LE042 (L3b, 30/11/2026): o empenho que já tem entrega ativa não se cancela; cancele as entregas antes (cada uma com o seu motivo), para o que foi entregue nunca ficar solto
    if exists (select 1 from public.licitacao_entregas g where g.empenho_id = v_antes.id and g.situacao = 'ativa') then
      raise exception '%', 'LE042|O empenho ' || v_antes.numero_ne || ' já tem entrega registrada. Cancele as entregas dele primeiro (cada uma com o motivo) e depois cancele o empenho.';
    end if;
    update public.licitacao_empenhos t set situacao = 'cancelado', motivo_cancelamento = v_motivo, cancelado_em = v_agora, cancelado_por_nome = v_autor,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'cancelado', 'motivo', v_motivo)),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'empenho_cancelado',
      'texto', 'cancelou o empenho ' || v_antes.numero_ne || ' (' || v_motivo || '); o saldo voltou para a ata'));
    return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_agora);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LE002', 'LE003', 'LE042'));
  end;
end
$function$;
revoke all on function public.licitacao_empenho_cancelar(uuid, text, timestamptz) from public, anon;
grant execute on function public.licitacao_empenho_cancelar(uuid, text, timestamptz) to authenticated;

create or replace function public.licitacao_entrega_cancelar(p_id uuid, p_motivo text, p_atualizado_em timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  a jsonb := public.licitacao_contrato_ator();
  v_instr uuid; v_ins public.licitacao_instrumentos%rowtype; v_emp public.licitacao_empenhos%rowtype; v_antes public.licitacao_entregas%rowtype;
  v_agora timestamptz := now(); v_autor text; v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LG000', 'erro', 'Você não tem acesso às Licitações para cancelar uma entrega.'); end if;
  v_autor := a->>'autor';
  begin
    select g.instrumento_id into v_instr from public.licitacao_entregas g where g.id = p_id;
    if v_instr is null then raise exception '%', 'LG002|Não achei esta entrega (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    select * into v_antes from public.licitacao_entregas where id = p_id for update;
    if v_antes.id is null then raise exception '%', 'LG002|Não achei esta entrega (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    if v_antes.situacao = 'cancelada' then raise exception '%', 'LG041|Esta entrega já está cancelada.'; end if;
    if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
      raise exception '%', 'LG003|Outra pessoa mexeu nesta entrega depois que você abriu. Releia e faça de novo.';
    end if;
    if length(v_motivo) < 5 then raise exception '%', 'LG040|Diga o motivo do cancelamento (5 letras ou mais).'; end if;
    select * into v_emp from public.licitacao_empenhos where id = v_antes.empenho_id;
    update public.licitacao_entregas t set situacao = 'cancelada', motivo_cancelamento = v_motivo, cancelado_em = v_agora, cancelado_por_nome = v_autor,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'cancelada', 'motivo', v_motivo)),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'entrega_cancelada',
      'texto', 'cancelou a entrega ' || v_antes.numero || ' do empenho ' || coalesce(v_emp.numero_ne, '?') || ' (' || v_motivo || '); o que ela tinha entregue voltou a faltar'));
    return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_agora);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LG002', 'LG003'));
  end;
end
$function$;
revoke all on function public.licitacao_entrega_cancelar(uuid, text, timestamptz) from public, anon;
grant execute on function public.licitacao_entrega_cancelar(uuid, text, timestamptz) to authenticated;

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
        from public.licitacao_empenhos e where e.instrumento_id = p_id), '[]'::jsonb),
    'aditivos', coalesce((
      select jsonb_agg(to_jsonb(ad) || jsonb_build_object('linhas', coalesce((
                         select jsonb_agg(to_jsonb(l) order by l.criado_em, l.id) from public.licitacao_aditivo_itens l where l.aditivo_id = ad.id), '[]'::jsonb))
                       order by ad.numero)
        from public.licitacao_instrumento_aditivos ad where ad.instrumento_id = p_id), '[]'::jsonb)
  )
$f$;
revoke all on function public.licitacao_instrumento_detalhe(uuid) from public, anon;
grant execute on function public.licitacao_instrumento_detalhe(uuid) to authenticated;

-- só agora, sem nenhuma função apontando para as notas, saem as funções e as tabelas
drop function if exists public.licitacao_nota_gravar(uuid, jsonb, timestamptz);
drop function if exists public.licitacao_nota_cancelar(uuid, text, timestamptz);
drop table if exists public.licitacao_notas_valores;
drop table if exists public.licitacao_notas;
drop function if exists public.licitacao_nota_arquivo_ok(text, text);
drop function if exists public.licitacao_nota_chave(text);
-- as colunas de pessoa dessa tabela ficam registradas em `pessoa_colunas`; sem a tabela elas não fazem nada, mas dá para limpar:
delete from public.pessoa_colunas where tabela = 'licitacao_notas';
