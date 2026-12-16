-- Ensaio do 3.3 (tudo desfeito: o resultado vem na mensagem de erro do fim). Rodar depois de aplicar pcp_pedido_de_desenvolvimento.sql.
do $$
declare o record; v uuid; d record; n int; ok int := 0; r text := ''; antes int;
begin
  select id, opl into o from public.oples where excluida_em is null limit 1;
  v := public.pcp_pedir_desenvolvimento(
    jsonb_build_object('opl_id', o.id, 'numero_opl', 'ZZTESTE', 'opl_ids', jsonb_build_array(o.id), 'cliente_nome', 'ZZTESTE', 'veiculo_id', '', 'titulo', 'ZZTESTE', 'descricao', 'ZZTESTE',
      'etapas', '[]'::jsonb, 'criado_por', 'zz@acn.invalid', 'criado_por_nome', 'ZZTESTE', 'preciso_para', '2026-12-30', 'prioridade', 'OP parada', 'responsavel_pedido_id', ''),
    '[{"tipo":"suporte","descricao":"ZZ a"},{"tipo":"outro","descricao":"ZZ b"}]'::jsonb,
    jsonb_build_array(jsonb_build_object('opl_id', o.id, 'numero_opl', 'ZZTESTE', 'evento', 'ZZTESTE pedido', 'usuario_nome', 'ZZTESTE')));
  select * into d from public.engenharia_desenvolvimento where id = v;
  if d.origem = 'pcp' and d.preciso_para = date '2026-12-30' and d.prioridade = 'OP parada' and d.situacao = 'ativa' and d.opl_ids = array[o.id] then ok := ok + 1; else r := r || ' FALHA pedido;'; end if;
  select count(*) into n from public.engenharia_desenvolvimento_itens where desenvolvimento_id = v and situacao = 'pendente';
  if n = 2 then ok := ok + 1; else r := r || ' FALHA itens ' || n || ';'; end if;
  select count(*) into n from public.logs_movimentacao_opl where opl_id = o.id and evento = 'ZZTESTE pedido';
  if n = 1 then ok := ok + 1; else r := r || ' FALHA histórico;'; end if;

  select count(*) into antes from public.engenharia_desenvolvimento;
  begin
    perform public.pcp_pedir_desenvolvimento(jsonb_build_object('opl_id', o.id, 'titulo', 'ZZ sem item', 'opl_ids', '[]'::jsonb), '[]'::jsonb, '[]'::jsonb);
    r := r || ' FALHA aceitou pedido sem item;';
  exception when others then if sqlerrm like 'PD001%' then ok := ok + 1; else r := r || ' FALHA erro ' || sqlerrm || ';'; end if;
  end;
  begin
    perform public.pcp_pedir_desenvolvimento(jsonb_build_object('opl_id', o.id, 'numero_opl', 'ZZ', 'titulo', 'ZZ item ruim', 'opl_ids', '[]'::jsonb), '[{"tipo":null,"descricao":null}]'::jsonb, '[]'::jsonb);
    r := r || ' FALHA aceitou item vazio;';
  exception when others then
    select count(*) into n from public.engenharia_desenvolvimento;
    if n = antes then ok := ok + 1; else r := r || ' FALHA ficou pedido sem itens;'; end if;
  end;
  raise exception 'ENSAIO 3.3: % de 5 certas.%', ok, r;
end $$;
