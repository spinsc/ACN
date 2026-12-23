-- PCP, item 0.6 do PLANO_PCP.md: marcar uma etapa de pendência da OP ("Confirmar: material recebido" do Almoxarifado e "Liberar pendência para a produção" do PCP) SEM perder a marcação de outra pessoa.
-- Antes: a tela lia `oples.pendencias_kit` inteiro, mudava a cópia e gravava a coluna toda; duas pessoas marcando pendências diferentes da mesma OP ao mesmo tempo faziam a segunda apagar a da primeira.
-- Agora: a função trava a linha da OP, troca só a chave da pendência e devolve a coluna inteira como ficou. O FORMATO da coluna não muda: { "<id da pendência>": { "recebido": {por, em}, "liberado": {por, em} } }.
-- Regras: só quem entrou; etapa só "recebido" ou "liberado"; a etapa que já estava marcada NÃO é regravada (continua valendo quem marcou primeiro) e a função diz isso ("ja_marcada").
-- Quem pode marcar cada etapa continua sendo decidido pela tela, como era (a gravação direta em `oples` era liberada a quem entrou); a função não acrescenta restrição nova. Nenhum dado existente é mexido.
create or replace function public.op_pendencia_marcar(p_op uuid, p_pendencia text, p_etapa text, p_por text default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  o record; v_pend text := btrim(coalesce(p_pendencia, '')); v_por text; v_atual jsonb; v_reg jsonb; v_marca jsonb;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema para registrar a etapa.' using errcode = 'PM000'; end if;
  if p_etapa is null or p_etapa not in ('recebido', 'liberado') then raise exception 'Etapa desconhecida (use recebido ou liberado).' using errcode = 'PM001'; end if;
  if v_pend = '' then raise exception 'Informe qual pendência.' using errcode = 'PM002'; end if;

  select id, opl, excluida_em, pendencias_kit into o from public.oples where id = p_op for update;
  if not found or o.excluida_em is not null then raise exception 'A OP não foi encontrada: atualize a tela.' using errcode = 'PM003'; end if;

  v_atual := case when jsonb_typeof(o.pendencias_kit) = 'object' then o.pendencias_kit else '{}'::jsonb end;
  v_reg := case when jsonb_typeof(v_atual -> v_pend) = 'object' then v_atual -> v_pend else '{}'::jsonb end;

  -- quem marcou primeiro continua valendo (a segunda pessoa só descobre que já estava registrada)
  if v_reg ? p_etapa and jsonb_typeof(v_reg -> p_etapa) = 'object' then
    return jsonb_build_object('ok', true, 'ja_marcada', true, 'marca', v_reg -> p_etapa, 'pendencias_kit', v_atual, 'opl', o.opl);
  end if;

  v_por := coalesce(nullif(btrim(coalesce(p_por, '')), ''), (select public.nome_do_usuario_atual()), '—');
  v_marca := jsonb_build_object('por', v_por, 'em', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
  v_atual := jsonb_set(v_atual, array[v_pend], v_reg || jsonb_build_object(p_etapa, v_marca), true);
  update public.oples set pendencias_kit = v_atual where id = p_op;
  return jsonb_build_object('ok', true, 'ja_marcada', false, 'marca', v_marca, 'pendencias_kit', v_atual, 'opl', o.opl);
end $$;

revoke all on function public.op_pendencia_marcar(uuid, text, text, text) from public, anon;
grant execute on function public.op_pendencia_marcar(uuid, text, text, text) to authenticated;
