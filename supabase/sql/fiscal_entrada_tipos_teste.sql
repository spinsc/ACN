-- Teste de fiscal_entrada_tipos.sql (08/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE TIPOS"). Roda como a conta de teste ZZTESTE com notas INVENTADAS.
-- Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; n int; t timestamptz; t2 timestamptz;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  k1 constant text := '99999999999999999999999999999999999999999901';
  k2 constant text := '99999999999999999999999999999999999999999902';
  abas_antes jsonb;
begin
  insert into public.fiscal_entradas (chave, emitente_cnpj, numero, destinatario_doc, empresa) values (k1, '00000000000191', 1, '00000000000191', 'ACN'), (k2, '00000000000191', 2, '00000000000191', 'ACN');
  insert into public.fiscal_entradas_itens (chave, n, cfop) values (k1, 1, '5901'), (k1, 2, '5901'), (k1, 3, '5102');
  insert into public.fiscal_entradas_arquivos (ref, tipo, xml, tamanho) values
    (k1, 'nota', '<veicProd><chassi>9bwzzz377vt004251</chassi></veicProd><infAdProd>CHASSI: 9BWZZZ377VT004251 RENAVAN 1</infAdProd><xProd>carro - Chassi - 9BD11122233344455 - MOTOR</xProd><chassi></chassi><xProd>CHASSI 123456789012345678</xProd>', 10),
    ('99999999999999999999999999999999999999999903', 'nota', '<chassi>9BWZZZ377VT004251</chassi>', 10),
    ('ev:' || k2 || ':110111:1', 'evento', '<chassi>9BWZZZ377VT004251</chassi>', 10);
  select count(*) into n from public.fiscal_entradas_veiculos where chave in (k1, k2) or chave like '999%';
  r := r || case when n = 2 and exists (select 1 from public.fiscal_entradas_veiculos where chave = k1 and chassi = '9BWZZZ377VT004251') and exists (select 1 from public.fiscal_entradas_veiculos where chave = k1 and chassi = '9BD11122233344455')
    then 'OK    o chassi sai do XML (etiqueta e texto), sem repetir; evento, nota que não está guardada e número de 18 não contam' else '<< FALHA chassis ' || n end || E'\n';

  select abas_permitidas into abas_antes from public.auth_usuarios where id = zz;
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb, perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  begin
    perform public.fiscal_entrada_classificar(jsonb_build_array(jsonb_build_object('chave', k1, 'tipo', 'revenda')));
    r := r || '<< FALHA o Compras classificou' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    o Compras não classifica' || E'\n'; end;
  begin
    insert into public.fiscal_entradas_tipos (chave, tipo, origem) values (k1, 'revenda', 'pessoa');
    r := r || '<< FALHA o Compras gravou direto na tabela' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    nem direto na tabela' || E'\n'; end;
  j := public.fiscal_entradas_cfops();
  r := r || case when jsonb_array_length(j->k1) = 2 and (j->k1) @> '["5901","5102"]'::jsonb then 'OK    os CFOPs da nota, sem repetir' else '<< FALHA cfops ' || coalesce(j->>k1, 'nada') end || E'\n';
  select count(*) into n from public.fiscal_entradas_veiculos where chave = k1;
  r := r || case when n = 2 then 'OK    o Compras vê os chassis' else '<< FALHA compras não vê chassis' end || E'\n';
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb where id = zz;
  execute 'set local role authenticated';

  j := public.fiscal_entrada_classificar(jsonb_build_array(
    jsonb_build_object('chave', k1, 'tipo', 'uso_consumo', 'detalhe', 'combustivel', 'itens', '{"3":{"tipo":"revenda"}}'::jsonb)));
  select confirmado_em into t from public.fiscal_entradas_tipos where chave = k1 and tipo = 'uso_consumo' and detalhe = 'combustivel' and origem = 'pessoa' and confirmado_por_id = zz and itens->'3'->>'tipo' = 'revenda';
  r := r || case when (j->>'gravadas')::int = 1 and t is not null then 'OK    o Financeiro classifica, com o item diferente e quem fez' else '<< FALHA ' || j::text end || E'\n';

  begin
    perform public.fiscal_entrada_classificar(jsonb_build_array(jsonb_build_object('chave', k1, 'tipo', 'revenda')));
    r := r || '<< FALHA gravou por cima sem ter lido' || E'\n';
  exception when sqlstate 'LT002' then r := r || 'OK    quem não leu a classificação de agora não grava por cima' || E'\n'; end;
  j := public.fiscal_entrada_classificar(jsonb_build_array(jsonb_build_object('chave', k1, 'tipo', 'revenda', 'antes', t)));
  select confirmado_em into t2 from public.fiscal_entradas_tipos where chave = k1 and tipo = 'revenda' and detalhe is null and itens = '{}'::jsonb;
  r := r || case when t2 is not null and t2 > t then 'OK    quem leu muda, e o horário anda' else '<< FALHA mudança' end || E'\n';
  begin
    perform public.fiscal_entrada_classificar(jsonb_build_array(jsonb_build_object('chave', k1, 'tipo', 'ativo', 'antes', t)));
    r := r || '<< FALHA aceitou horário velho' || E'\n';
  exception when sqlstate 'LT002' then r := r || 'OK    horário velho é recusado' || E'\n'; end;
  begin
    perform public.fiscal_entrada_classificar(jsonb_build_array(jsonb_build_object('chave', k2, 'tipo', 'ativo', 'antes', t)));
    r := r || '<< FALHA gravou como se existisse' || E'\n';
  exception when sqlstate 'LT002' then r := r || 'OK    dizer que leu o que não existe é recusado' || E'\n'; end;

  j := public.fiscal_entrada_classificar(jsonb_build_array(
    jsonb_build_object('chave', k1, 'tipo', 'ativo', 'origem', 'planilha', 'cfop_planilha', '1551'),
    jsonb_build_object('chave', k2, 'tipo', 'industrializacao', 'origem', 'planilha', 'cfop_planilha', '1101')));
  r := r || case when (j->>'gravadas')::int = 1 and (j->>'ignoradas')::int = 1 and exists (select 1 from public.fiscal_entradas_tipos where chave = k1 and tipo = 'revenda')
    and exists (select 1 from public.fiscal_entradas_tipos where chave = k2 and origem = 'planilha' and cfop_planilha = '1101')
    then 'OK    a planilha só preenche o que ninguém classificou' else '<< FALHA planilha ' || j::text end || E'\n';

  begin
    perform public.fiscal_entrada_classificar(jsonb_build_array(jsonb_build_object('chave', k2, 'tipo', 'revenda', 'antes', (select confirmado_em from public.fiscal_entradas_tipos where chave = k2)), jsonb_build_object('chave', k1, 'tipo', 'doce')));
    r := r || '<< FALHA tipo inventado' || E'\n';
  exception when sqlstate 'LT004' then
    r := r || case when exists (select 1 from public.fiscal_entradas_tipos where chave = k2 and tipo = 'industrializacao') then 'OK    tipo fora da lista é recusado e nada do lote fica' else '<< FALHA ficou metade' end || E'\n';
  end;
  begin
    perform public.fiscal_entrada_classificar(jsonb_build_array(jsonb_build_object('chave', k1, 'tipo', 'revenda', 'antes', t2, 'itens', '{"1":{"tipo":"doce"}}'::jsonb)));
    r := r || '<< FALHA tipo inventado no item' || E'\n';
  exception when sqlstate 'LT004' then r := r || 'OK    tipo de item fora da lista é recusado' || E'\n'; end;
  begin
    perform public.fiscal_entrada_classificar(jsonb_build_array(jsonb_build_object('chave', '123', 'tipo', 'revenda')));
    r := r || '<< FALHA nota que não existe' || E'\n';
  exception when sqlstate 'LT003' then r := r || 'OK    nota que não está guardada é recusada' || E'\n'; end;
  begin
    delete from public.fiscal_entradas_tipos where chave = k1;
    r := r || '<< FALHA apagou' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    ninguém apaga a classificação' || E'\n'; end;
  begin
    insert into public.fiscal_entradas_veiculos (chave, chassi) values (k2, '9BWZZZ377VT004251');
    r := r || '<< FALHA gravou chassi à mão' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    o chassi só vem do XML' || E'\n'; end;
  execute 'reset role';
  execute 'set local role anon';
  begin
    perform public.fiscal_entradas_cfops();
    r := r || '<< FALHA a chave pública executou' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não executa' || E'\n'; end;
  execute 'reset role';
  raise exception E'TESTE TIPOS (tudo desfeito)\n%', r;
end $teste$;
