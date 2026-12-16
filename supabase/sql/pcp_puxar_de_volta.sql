-- PCP, Onda 4, item 4.1 do PLANO_PCP.md (decisão D3 do Matheus): o PCP puxa de volta a OP que está no Almoxarifado, enquanto o kit não começou.
-- Tudo ou nada: a OP volta a "Em Espera PCP" (BOM a rever), a reserva de estoque é solta, a devolução fica registrada na categoria "O PCP corrigiu" e o histórico da OP ganha a linha.
-- Se o kit já começou, nada muda: a função devolve o motivo e a tela oferece pedir a devolução ao setor que está separando.
-- 1) a categoria nova em op_devolucoes
alter table public.op_devolucoes drop constraint if exists op_devolucoes_categoria_check;
alter table public.op_devolucoes add constraint op_devolucoes_categoria_check
  check (categoria in ('quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro', 'pcp_corrigiu'));

-- 2) o kit já começou? (interna: só a função abaixo a chama). Devolve a razão, ou nulo.
create or replace function public.op_kit_comecou(p_opl uuid)
returns text language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare o record;
begin
  select id, kit_conferencia, status_almox, partes_adaptacao, envio_partes into o from public.oples where id = p_opl;
  if not found then return null; end if;
  if o.status_almox is not null then return 'o setor já apontou "' || o.status_almox || '"'; end if;
  if exists (select 1 from jsonb_array_elements(case when jsonb_typeof(o.kit_conferencia -> 'linhas') = 'array' then o.kit_conferencia -> 'linhas' else '[]'::jsonb end) l
              where coalesce(l ->> 'separado', '0') ~ '^[0-9]+(\.[0-9]+)?$' and (l ->> 'separado')::numeric > 0 or btrim(coalesce(l ->> 'seriais', '')) <> '')
     or btrim(coalesce(o.kit_conferencia ->> 'seriais_outros', '')) <> '' then
    return 'há itens separados e salvos';
  end if;
  if o.partes_adaptacao is not null and o.partes_adaptacao ? 'kit' then return 'um dos setores já separou a sua parte'; end if;
  if o.envio_partes is not null and o.envio_partes not in ('{}'::jsonb, '[]'::jsonb, 'null'::jsonb) then return 'já há parte embalada'; end if;
  if exists (select 1 from public.estoque_movimentos m where m.vinculo_tipo = 'op' and m.vinculo_id = p_opl::text
              group by m.item_id having sum(case when m.tipo = 'saida' then abs(m.quantidade) else -abs(m.quantidade) end) > 0) then
    return 'já saiu material do estoque para esta OP';
  end if;
  if exists (select 1 from public.estoque_reservas r where r.opl_id = p_opl and coalesce(r.quantidade_consumida, 0) > 0) then return 'já saiu material da reserva desta OP'; end if;
  return null;
end $$;

-- 3) puxar de volta
create or replace function public.op_puxar_para_o_pcp(p_opl uuid, p_motivo text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  o record; v_nome text; v_motivo text := btrim(coalesce(p_motivo, '')); v_comecou text;
begin
  if not public.esta_logado() or not (public.eh_admin() or public.tem_alguma_aba(array['pcp'])) then
    raise exception 'Só quem tem a aba PCP puxa a OP de volta.' using errcode = 'PX000';
  end if;
  if length(v_motivo) < 5 then raise exception 'Informe o motivo (pelo menos 5 letras).' using errcode = 'PX001'; end if;
  select * into o from public.oples where id = p_opl for update;
  if not found or o.excluida_em is not null then raise exception 'A OP não foi encontrada: atualize a tela.' using errcode = 'PX002'; end if;
  if o.status_geral is distinct from 'Aguardando Almox' then
    raise exception 'A OP não está mais esperando o kit (agora: %). Atualize a lista.', o.status_geral using errcode = 'PX003';
  end if;
  if o.pausa_comercial_em is not null then raise exception 'A OP está pausada pelo Comercial: retome antes.' using errcode = 'PX004'; end if;

  v_comecou := public.op_kit_comecou(p_opl);
  if v_comecou is not null then return jsonb_build_object('resultado', 'comecou', 'porque', v_comecou, 'opl', o.opl); end if;

  -- o autor é a pessoa real (no "Ver como" o nome é o de quem está mesmo no computador)
  select a.nome into v_nome from public.auth_usuarios a where a.auth_id = auth.uid() and coalesce(a.ativo, false) limit 1;
  v_nome := coalesce(v_nome, public.nome_do_usuario_atual());

  update public.oples set status_geral = 'Em Espera PCP', status_bom = null, status_almox = null, obs_almox = null, partes_adaptacao = null where id = p_opl;
  update public.estoque_reservas set situacao = 'liberada', encerrada_em = now(), encerrada_por = v_nome,
         motivo_encerramento = 'O PCP puxou a OP de volta: ' || v_motivo
   where opl_id = p_opl and situacao = 'reservada';
  insert into public.op_devolucoes (opl_id, opl, origem, destino, categoria, motivo, veiculo_id, veiculo, criado_por_nome)
  values (p_opl, o.opl, 'PCP', 'pcp', 'pcp_corrigiu', v_motivo, o.veiculo_id, nullif(btrim(coalesce(o.modelo, '')), ''), v_nome);
  insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  values (p_opl, o.opl, 'PCP', 'O PCP puxou a OP de volta do Almoxarifado para corrigir. Motivo: ' || v_motivo, 'Aguardando Almox', 'Em Espera PCP', v_nome, now());
  return jsonb_build_object('resultado', 'puxada', 'opl', o.opl);
end $$;

revoke all on function public.op_kit_comecou(uuid) from public, anon, authenticated;
revoke all on function public.op_puxar_para_o_pcp(uuid, text) from public, anon;
grant execute on function public.op_puxar_para_o_pcp(uuid, text) to authenticated;
