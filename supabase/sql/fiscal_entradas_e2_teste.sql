-- Teste de fiscal_entradas_e2.sql (03/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE E2"). Roda como a conta de teste ZZTESTE, com notas e fornecedores INVENTADOS.
-- Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; n int; m text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  cnpj_acn text;
  cA constant text := '00000000000191'; cB constant text := '11222333000181'; cC constant text := '45997418000153';
  fA uuid; fB uuid; fInativo uuid; fC uuid; fDono uuid;
  k1 constant text := '42261100000000000191550010000000011123456781';
  k2 constant text := '42261100000000000191550010000000021123456782';
  k3 constant text := '42261111222333000181550010000000031123456783';
  k4 constant text := '42261145997418000153550010000000041123456784';
  base jsonb;
begin
  select regexp_replace(cnpj, '\D', '', 'g') into cnpj_acn from public.fiscal_emitentes where codigo = 'ACN';
  if cnpj_acn is null then raise exception 'ACN não está em fiscal_emitentes: o teste não tem como rodar'; end if;

  -- cadastros inventados (como dono do banco)
  insert into public.compras_fornecedores (nome, nome_norm, ativo, categorias) values ('FORN TESTE E2 A', 'forn teste e2 a', true, '{}') returning id into fA;
  insert into public.compras_fornecedores (nome, nome_norm, ativo, categorias, cnpj_cpf) values ('FORN TESTE E2 B', 'forn teste e2 b', true, '{}', '99999999000191') returning id into fB;
  insert into public.compras_fornecedores (nome, nome_norm, ativo, categorias) values ('FORN TESTE E2 INATIVO', 'forn teste e2 inativo', false, '{}') returning id into fInativo;
  insert into public.compras_fornecedores (nome, nome_norm, ativo, categorias) values ('FORN TESTE E2 C', 'forn teste e2 c', true, '{}') returning id into fC;
  insert into public.compras_fornecedores (nome, nome_norm, ativo, categorias, cnpj_cpf) values ('DONO DO CNPJ C', 'dono do cnpj c', true, '{}', cC) returning id into fDono;

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set ver_valores = true, abas_permitidas = '["financeiro"]'::jsonb where id = zz;
  execute 'set local role authenticated';

  base := jsonb_build_object('emitente_nome', 'EMITENTE INVENTADO', 'emitente_uf', 'SP', 'modelo', '55', 'serie', '1', 'emissao_dia', '2026-11-20', 'destinatario_doc', cnpj_acn,
    'natureza', 'VENDA', 'fin_nfe', '1', 'autorizada', true, 'cstat', '100', 'bloqueios', 0, 'alertas', 0, 'regras', '[]'::jsonb, 'arquivo', 'a.xml', 'valores', jsonb_build_object('valor_nf', '10.00'),
    'itens', '[]'::jsonb, 'parcelas', '[]'::jsonb, 'xml', '<x/>');
  j := public.fiscal_entrada_guardar(jsonb_build_array(
    base || jsonb_build_object('chave', k1, 'emitente_cnpj', cA, 'numero', 1),
    base || jsonb_build_object('chave', k2, 'emitente_cnpj', cA, 'numero', 2),
    base || jsonb_build_object('chave', k3, 'emitente_cnpj', cB, 'numero', 3),
    base || jsonb_build_object('chave', k4, 'emitente_cnpj', cC, 'numero', 4)), '[]'::jsonb);
  r := r || (case when (j->>'novas')::int = 4 then 'OK    4 notas inventadas guardadas (2 do CNPJ A, 1 do B, 1 do C)' else '<< FALHA preparo: ' || j::text end) || E'\n';

  -- ── erros de entrada ──
  begin perform public.fiscal_entrada_fornecedor_ligar('123', fA, null); r := r || '<< FALHA aceitou CNPJ curto' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF001%' then 'OK    CNPJ curto recusado (LF001)' else '<< FALHA CNPJ curto: ' || m end) || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_ligar(cA, null, null); r := r || '<< FALHA aceitou sem escolha' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF003%' then 'OK    sem escolha recusado (LF003)' else '<< FALHA sem escolha: ' || m end) || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_ligar(cA, fA, '{"nome":"X"}'::jsonb); r := r || '<< FALHA aceitou as duas escolhas' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF003%' then 'OK    as duas escolhas juntas recusadas (LF003)' else '<< FALHA duas escolhas: ' || m end) || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_ligar('55555555000155', fA, null); r := r || '<< FALHA ligou CNPJ sem nota' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF002%' then 'OK    CNPJ sem nota guardada recusado (LF002)' else '<< FALHA sem nota: ' || m end) || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_ligar(cA, fInativo, null); r := r || '<< FALHA ligou a cadastro inativo' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF011%' then 'OK    cadastro inativo recusado (LF011)' else '<< FALHA inativo: ' || m end) || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_ligar(cA, fB, null); r := r || '<< FALHA trocou o CNPJ de um cadastro' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF012%' then 'OK    cadastro que já tem outro CNPJ recusado (LF012)' else '<< FALHA outro CNPJ: ' || m end) || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_ligar(cC, fC, null); r := r || '<< FALHA gravou um CNPJ que outro cadastro já tem' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF013%' and m like '%DONO DO CNPJ C%' then 'OK    CNPJ que outro cadastro já tem recusado, dizendo qual (LF013)' else '<< FALHA CNPJ de outro: ' || m end) || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_ligar(cA, gen_random_uuid(), null); r := r || '<< FALHA ligou a cadastro que não existe' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF010%' then 'OK    cadastro que não existe recusado (LF010)' else '<< FALHA inexistente: ' || m end) || E'\n'; end;
  select count(*) into n from public.fiscal_entradas where fornecedor_id is not null;
  r := r || (case when n = 0 then 'OK    nenhuma recusa deixou nota ligada' else '<< FALHA recusa deixou ligação: ' || n end) || E'\n';

  -- ── ligar ao cadastro que existe (a conta só tem a aba Financeiro: a função roda com o poder de dono) ──
  j := public.fiscal_entrada_fornecedor_ligar(cA, fA, null);
  r := r || (case when (j->>'ligadas')::int = 2 and (j->>'cnpj_gravado')::boolean and not (j->>'criado')::boolean then 'OK    ligar: 2 notas do CNPJ A ligadas e o CNPJ gravado no cadastro vazio' else '<< FALHA ligar: ' || j::text end) || E'\n';
  select count(*) into n from public.fiscal_entradas where chave in (k1, k2) and fornecedor_id = fA and fornecedor_ligado_em is not null and fornecedor_ligado_por_id is not null;
  r := r || (case when n = 2 then 'OK    as notas guardam o fornecedor, quando e quem ligou' else '<< FALHA colunas da ligação: ' || n end) || E'\n';
  select count(*) into n from public.compras_fornecedores where id = fA and cnpj_cpf = cA and atualizado_por is not null;
  r := r || (case when n = 1 then 'OK    o cadastro ganhou o CNPJ e o "atualizado por"' else '<< FALHA cadastro: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas where chave = k3 and fornecedor_id is null;
  r := r || (case when n = 1 then 'OK    a nota de OUTRO CNPJ não foi ligada' else '<< FALHA ligou nota de outro CNPJ: ' || n end) || E'\n';

  j := public.fiscal_entrada_fornecedor_ligar(cA, fA, null);
  r := r || (case when (j->>'ligadas')::int = 0 and not (j->>'cnpj_gravado')::boolean then 'OK    ligar de novo é seguro (0 ligadas, CNPJ não regravado)' else '<< FALHA repetir: ' || j::text end) || E'\n';

  -- ── criar o cadastro a partir da nota ──
  begin perform public.fiscal_entrada_fornecedor_ligar(cB, null, '{"nome":"forn  teste e2 a"}'::jsonb); r := r || '<< FALHA criou fornecedor com nome repetido' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF021%' then 'OK    nome repetido (sem acento, caixa e espaços) recusado (LF021)' else '<< FALHA nome repetido: ' || m end) || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_ligar(cB, null, '{"nome":""}'::jsonb); r := r || '<< FALHA criou fornecedor sem nome' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF020%' then 'OK    fornecedor novo sem nome recusado (LF020)' else '<< FALHA sem nome: ' || m end) || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_ligar(cA, null, '{"nome":"OUTRO NOME QUALQUER"}'::jsonb); r := r || '<< FALHA criou fornecedor com CNPJ que já é de outro' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'LF013%' then 'OK    criar com CNPJ que já tem cadastro recusado (LF013)' else '<< FALHA criar com CNPJ existente: ' || m end) || E'\n'; end;
  j := public.fiscal_entrada_fornecedor_ligar(cB, null, '{"nome":"Fornecedor Novo E2 Ltda","razao_social":"FORNECEDOR NOVO E2 LTDA","cidade":"Palhoça","uf":"sc","cep":"88130-000","email":"ABC@X.COM"}'::jsonb);
  r := r || (case when (j->>'criado')::boolean and (j->>'ligadas')::int = 1 and (j->>'cnpj_gravado')::boolean then 'OK    criar: cadastro novo com o CNPJ e a nota ligada' else '<< FALHA criar: ' || j::text end) || E'\n';
  select count(*) into n from public.compras_fornecedores where id = (j->>'fornecedor_id')::uuid and cnpj_cpf = cB and nome_norm = 'fornecedor novo e2 ltda' and uf = 'SC' and email = 'abc@x.com' and ativo and observacao like 'Cadastrado a partir de uma nota de entrada%';
  r := r || (case when n = 1 then 'OK    o cadastro novo tem nome sem acento (nome_norm), UF em maiúscula, e-mail em minúscula e a observação de origem' else '<< FALHA dados do cadastro novo: ' || n end) || E'\n';

  -- ── nota nova de um CNPJ que uma pessoa já confirmou entra ligada; a de CNPJ nunca confirmado, não ──
  j := public.fiscal_entrada_guardar(jsonb_build_array(
    base || jsonb_build_object('chave', '42261111222333000181550010000000051123456785', 'emitente_cnpj', cB, 'numero', 5),
    base || jsonb_build_object('chave', '42261145997418000153550010000000061123456786', 'emitente_cnpj', cC, 'numero', 6)), '[]'::jsonb);
  r := r || (case when (j->>'novas')::int = 2 and (j->>'ligadas_auto')::int = 1 then 'OK    guardar: 2 notas novas, só 1 ligada sozinha (a do CNPJ já confirmado)' else '<< FALHA ligação automática: ' || j::text end) || E'\n';
  select count(*) into n from public.fiscal_entradas where chave = '42261111222333000181550010000000051123456785' and fornecedor_id is not null and fornecedor_ligado_em is not null and fornecedor_ligado_por_id is null;
  r := r || (case when n = 1 then 'OK    a ligada sozinha guarda o fornecedor e a data, e NÃO diz quem ligou (foi outra pessoa, antes)' else '<< FALHA nota ligada sozinha: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_entradas where chave = '42261145997418000153550010000000061123456786' and fornecedor_id is null;
  r := r || (case when n = 1 then 'OK    nota de CNPJ que ninguém confirmou continua sem fornecedor' else '<< FALHA ligou sem confirmação: ' || n end) || E'\n';
  j := public.fiscal_entrada_guardar(jsonb_build_array(base || jsonb_build_object('chave', '42261111222333000181550010000000051123456785', 'emitente_cnpj', cB, 'numero', 5)), '[]'::jsonb);
  r := r || (case when (j->>'novas')::int = 0 and (j->>'repetidas')::int = 1 and (j->>'ligadas_auto')::int = 0 then 'OK    guardar de novo a mesma nota não regrava nem religa' else '<< FALHA repetida: ' || j::text end) || E'\n';

  -- ── desligar ──
  j := public.fiscal_entrada_fornecedor_desligar(cA);
  r := r || (case when (j->>'desligadas')::int = 2 then 'OK    desligar: 2 notas voltam a ficar sem fornecedor' else '<< FALHA desligar: ' || j::text end) || E'\n';
  select count(*) into n from public.compras_fornecedores where id = fA and cnpj_cpf = cA;
  r := r || (case when n = 1 then 'OK    desligar NÃO apaga o CNPJ já gravado no cadastro (quem corrige é o Compras)' else '<< FALHA desligar mexeu no cadastro: ' || n end) || E'\n';

  -- depois de desligar, nota nova do mesmo CNPJ volta a ficar sem ligação (a confirmação foi desfeita)
  j := public.fiscal_entrada_guardar(jsonb_build_array(base || jsonb_build_object('chave', '42261100000000000191550010000000071123456787', 'emitente_cnpj', cA, 'numero', 7)), '[]'::jsonb);
  r := r || (case when (j->>'novas')::int = 1 and (j->>'ligadas_auto')::int = 0 then 'OK    depois de desligar, a nota nova do mesmo CNPJ não é ligada sozinha' else '<< FALHA nota depois de desligar: ' || j::text end) || E'\n';

  -- ── quem não pode ──
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  begin perform public.fiscal_entrada_fornecedor_ligar(cA, fA, null); r := r || '<< FALHA a Logística ligou fornecedor' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    a Logística não liga fornecedor' || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_desligar(cA); r := r || '<< FALHA a Logística desligou fornecedor' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    a Logística não desliga fornecedor' || E'\n'; end;

  execute 'set local role anon';
  begin perform public.fiscal_entrada_fornecedor_ligar(cA, fA, null); r := r || '<< FALHA a chave pública executou ligar' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não executa ligar' || E'\n'; end;
  begin perform public.fiscal_entrada_fornecedor_desligar(cA); r := r || '<< FALHA a chave pública executou desligar' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não executa desligar' || E'\n'; end;

  raise exception 'TESTE E2 (desfeito):%', E'\n' || r;
end
$teste$;
