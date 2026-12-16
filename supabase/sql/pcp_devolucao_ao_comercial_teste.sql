-- Ensaio do 4.3 (tudo desfeito: o resultado vem na mensagem de erro do fim). Rodar depois de aplicar pcp_devolucao_ao_comercial.sql.
do $$
declare r text := ''; o uuid; ok int := 0; c text;
begin
  select id into o from public.oples where excluida_em is null limit 1;
  foreach c in array array['venda_errada', 'falta_veiculo', 'falta_prazo', 'outro'] loop
    insert into public.op_devolucoes (opl_id, opl, origem, destino, categoria, motivo, criado_por_nome) values (o, 'ZZTESTE', 'PCP', 'comercial', c, 'ZZTESTE ensaio', 'ZZTESTE');
    ok := ok + 1;
  end loop;
  begin
    insert into public.op_devolucoes (opl_id, opl, origem, destino, categoria, motivo, criado_por_nome) values (o, 'ZZTESTE', 'PCP', 'comercial', 'categoria_que_nao_existe', 'ZZTESTE ensaio', 'ZZTESTE');
    r := r || ' FALHA: aceitou categoria inventada;';
  exception when check_violation then ok := ok + 1;
  end;
  raise exception 'ENSAIO 4.3: % de 5 certas.%', ok, r;
end $$;
