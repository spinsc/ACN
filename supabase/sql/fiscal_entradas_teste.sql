-- Teste de fiscal_entradas.sql (03/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE ENTRADAS"). Roda como a conta de teste ZZTESTE e grava só notas INVENTADAS.
-- A ZZTESTE não vê valores: o teste liga a marca por um instante (desfeito junto) e, perto do fim, limita as abas dela à Logística para provar que só ler não grava.
-- Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; n int;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  c1 constant text := '42261100000000000191550010000000011123456781';
  c2 constant text := '42261100000000000191550010000000021123456782';
  cnpj_acn text;
  nota jsonb; nota_sem_dono jsonb;
begin
  select regexp_replace(cnpj, '\D', '', 'g') into cnpj_acn from public.fiscal_emitentes where codigo = 'ACN';
  if cnpj_acn is null then raise exception 'ACN não está em fiscal_emitentes: o teste não tem como rodar'; end if;

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';

  begin
    perform public.fiscal_entrada_guardar('[{"chave":"x"}]'::jsonb, '[]'::jsonb);
    r := r || '<< FALHA quem não vê valores guardou nota' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    quem não vê valores não guarda notas' || E'\n'; end;

  execute 'reset role';
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';

  nota := jsonb_build_object('chave', c1, 'emitente_cnpj', '00000000000191', 'emitente_nome', 'FORNECEDOR INVENTADO', 'emitente_uf', 'SP', 'modelo', '55', 'serie', '1', 'numero', '1',
    'emissao_dia', '2026-11-20', 'destinatario_doc', cnpj_acn, 'destinatario_nome', 'ACN INVENTADA', 'natureza', 'VENDA', 'fin_nfe', '1', 'autorizada', null, 'cstat', '',
    'bloqueios', 0, 'alertas', 1, 'regras', '["E04"]'::jsonb, 'arquivo', 'a.xml', 'inf_adicional', 'chassi 9BW',
    'valores', jsonb_build_object('valor_nf', '300.50', 'valor_produtos', '300.50'),
    'itens', jsonb_build_array(
      jsonb_build_object('n', 1, 'codigo', 'P1', 'descricao', 'Item 1', 'ncm', '85258929', 'unidade', 'UN', 'quantidade', '2.0000', 'valor_unitario', '100.0000000000', 'valor_total', '200.00'),
      jsonb_build_object('n', 2, 'codigo', 'P2', 'descricao', 'Item 2', 'ncm', '85258929', 'unidade', 'UN', 'quantidade', '1', 'valor_unitario', '100.50', 'valor_total', '100.50')),
    'parcelas', jsonb_build_array(
      jsonb_build_object('n', 1, 'numero', '001', 'vencimento', '2026-12-20', 'valor', '150.25'),
      jsonb_build_object('n', 2, 'numero', '002', 'vencimento', '2027-01-20', 'valor', '150.25')),
    'xml', '<x>nota1</x>');

  j := public.fiscal_entrada_guardar(jsonb_build_array(nota), '[]'::jsonb);
  r := r || (case when (j->>'novas')::int = 1 and jsonb_array_length(j->'recusadas') = 0 then 'OK    1ª gravação: 1 nota nova' else '<< FALHA 1ª gravação: ' || j::text end) || E'\n';
  select count(*) into n from public.fiscal_entradas where chave = c1 and empresa = 'ACN' and qtd_itens = 2 and qtd_parcelas = 2;
  r := r || (case when n = 1 then 'OK    a empresa vem do CNPJ do destinatário (ACN) e as contagens batem' else '<< FALHA cabeçalho: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas_itens where chave = c1;
  r := r || (case when n = 2 then 'OK    2 itens guardados' else '<< FALHA itens: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas_itens_valores where chave = c1 and valor_unitario is not null;
  r := r || (case when n = 2 then 'OK    2 preços de item guardados' else '<< FALHA preços dos itens: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas_parcelas where chave = c1;
  r := r || (case when n = 2 then 'OK    2 parcelas guardadas' else '<< FALHA parcelas: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas_valores where chave = c1 and valor_nf = 300.50;
  r := r || (case when n = 1 then 'OK    o valor da nota foi guardado' else '<< FALHA valor da nota: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas_arquivos where ref = c1 and tipo = 'nota';
  r := r || (case when n = 1 then 'OK    o XML foi guardado' else '<< FALHA XML: ' || n end) || E'\n';

  j := public.fiscal_entrada_guardar(jsonb_build_array(nota), '[]'::jsonb);
  r := r || (case when (j->>'novas')::int = 0 and (j->>'repetidas')::int = 1 then 'OK    2ª gravação não regrava a nota' else '<< FALHA repetida: ' || j::text end) || E'\n';

  j := public.fiscal_entrada_guardar(jsonb_build_array(nota || jsonb_build_object('autorizada', true, 'cstat', '100', 'alertas', 0, 'regras', '[]'::jsonb)), '[]'::jsonb);
  r := r || (case when (j->>'atualizadas')::int = 1 and (j->>'novas')::int = 0 then 'OK    a nota guardada sem protocolo recebe o protocolo depois' else '<< FALHA protocolo: ' || j::text end) || E'\n';
  select count(*) into n from public.fiscal_entradas_itens where chave = c1;
  r := r || (case when n = 2 then 'OK    atualizar o protocolo não duplica os itens' else '<< FALHA itens depois do protocolo: ' || n end) || E'\n';

  nota_sem_dono := nota || jsonb_build_object('chave', c2, 'destinatario_doc', '05481897000136');
  j := public.fiscal_entrada_guardar(jsonb_build_array(nota_sem_dono), '[]'::jsonb);
  r := r || (case when (j->>'novas')::int = 0 and jsonb_array_length(j->'recusadas') = 1 and j->'recusadas'->0->>'motivo' = 'destinatario' then 'OK    nota que não é para uma das nossas empresas é recusada' else '<< FALHA destinatário alheio: ' || j::text end) || E'\n';
  select count(*) into n from public.fiscal_entradas where chave = c2;
  r := r || (case when n = 0 then 'OK    e não fica nenhuma linha dela' else '<< FALHA a nota alheia ficou: ' || n end) || E'\n';

  j := public.fiscal_entrada_guardar(jsonb_build_array(nota || jsonb_build_object('chave', '123')), '[]'::jsonb);
  r := r || (case when jsonb_array_length(j->'recusadas') = 1 and j->'recusadas'->0->>'motivo' = 'chave' then 'OK    chave que não tem 44 dígitos é recusada' else '<< FALHA chave curta: ' || j::text end) || E'\n';

  j := public.fiscal_entrada_guardar('[]'::jsonb, jsonb_build_array(
    jsonb_build_object('chave', c1, 'tp_evento', '110111', 'sequencia', '1', 'data_dia', '2026-11-21', 'texto', 'erro', 'cstat', '135', 'arquivo', 'ev.xml', 'xml', '<ev/>'),
    jsonb_build_object('chave', c2, 'tp_evento', '110111', 'sequencia', '1', 'xml', '<ev2/>')));
  r := r || (case when (j->>'eventos_novos')::int = 1 and (j->>'eventos_sem_nota')::int = 1 then 'OK    evento de nota guardada entra; evento de nota que não está guardada é ignorado' else '<< FALHA eventos: ' || j::text end) || E'\n';
  j := public.fiscal_entrada_guardar('[]'::jsonb, jsonb_build_array(jsonb_build_object('chave', c1, 'tp_evento', '110111', 'sequencia', '1', 'xml', '<ev/>')));
  r := r || (case when (j->>'eventos_repetidos')::int = 1 and (j->>'eventos_novos')::int = 0 then 'OK    o mesmo evento não entra duas vezes' else '<< FALHA evento repetido: ' || j::text end) || E'\n';

  -- só a Logística: lê o cabeçalho, não grava; sem "ver valores" não lê dinheiro nem XML
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_entradas;
  r := r || (case when n >= 1 then 'OK    a Logística lê as notas' else '<< FALHA a Logística não lê as notas: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas_parcelas;
  r := r || (case when n >= 2 then 'OK    a Logística com "ver valores" lê as parcelas' else '<< FALHA a Logística não leu as parcelas: ' || n end) || E'\n';
  begin
    perform public.fiscal_entrada_guardar('[]'::jsonb, '[]'::jsonb);
    r := r || '<< FALHA a Logística guardou nota' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    a Logística não guarda notas' || E'\n'; end;
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_entradas_valores;
  r := r || (case when n = 0 then 'OK    sem "ver valores" a Logística não lê o dinheiro' else '<< FALHA dinheiro lido sem ver valores: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas_arquivos;
  r := r || (case when n = 0 then 'OK    sem "ver valores" não lê o XML' else '<< FALHA XML lido sem ver valores: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas_itens;
  r := r || (case when n >= 2 then 'OK    sem "ver valores" ainda lê o que o item é (sem dinheiro)' else '<< FALHA itens sem dinheiro: ' || n end) || E'\n';

  execute 'set local role anon';
  begin
    perform count(*) from public.fiscal_entradas;
    r := r || '<< FALHA a chave pública leu fiscal_entradas' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não lê as notas' || E'\n'; end;
  begin
    perform public.fiscal_entrada_guardar('[]'::jsonb, '[]'::jsonb);
    r := r || '<< FALHA a chave pública executou fiscal_entrada_guardar' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não executa fiscal_entrada_guardar' || E'\n'; end;

  raise exception 'TESTE ENTRADAS (desfeito):%', E'\n' || r;
end
$teste$;
