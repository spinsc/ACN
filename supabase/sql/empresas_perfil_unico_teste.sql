-- Teste de empresas_perfil_unico.sql (04/12/2026): SÓ LÊ (nada é gravado; o relatório volta na mensagem de erro "TESTE EMPRESAS"). Qualquer linha com "<< FALHA" é defeito.
-- A última parte confere que TODO texto de empresa que existe hoje no banco é entendido pelas funções (nenhuma grafia fica de fora).
do $teste$
declare
  r text := ''; n int; t text;
begin
  r := r || (case when public.empresa_codigo('ACN') = 'ACN' and public.empresa_codigo('  acn ') = 'ACN' then 'OK    ACN, com espaço e em minúscula' else '<< FALHA ACN' end) || E'\n';
  r := r || (case when public.empresa_codigo('Detech') = 'DETECH' and public.empresa_codigo('DETECH') = 'DETECH' and public.empresa_codigo('Détech') = 'DETECH' then 'OK    Detech, DETECH e com acento são a mesma empresa' else '<< FALHA Detech' end) || E'\n';
  r := r || (case when public.empresa_codigo('LEDFLEX') = 'DETECH' and public.empresa_codigo('ACN Sinal Verde') = 'ACN' then 'OK    os apelidos do perfil valem' else '<< FALHA apelidos' end) || E'\n';
  r := r || (case when public.empresa_codigo('ACN e Detech') is null and public.empresas_do_texto('ACN e Detech') = array['ACN', 'DETECH'] and public.empresas_do_texto('DETECH e ACN') = array['ACN', 'DETECH']
    then 'OK    "ACN e Detech" não é UMA empresa (nulo) e a lista traz as duas, em qualquer ordem' else '<< FALHA as duas' end) || E'\n';
  r := r || (case when public.empresa_codigo('') is null and public.empresa_codigo(null) is null and public.empresas_do_texto(null) = '{}'::text[] then 'OK    vazio e nulo não são empresa nenhuma' else '<< FALHA vazio' end) || E'\n';
  r := r || (case when public.empresa_codigo('ACNE') is null and public.empresa_codigo('DETECHX') is null and public.empresa_codigo('Outra Empresa Ltda') is null then 'OK    só palavra inteira vale (ACNE não é ACN) e nome desconhecido é nulo' else '<< FALHA palavra inteira' end) || E'\n';
  r := r || (case when public.empresa_do_cnpj((select cnpj from public.fiscal_emitentes where codigo = 'ACN')) = 'ACN' and public.empresa_do_cnpj('33.785.289/0001-50') = 'DETECH'
    then 'OK    o CNPJ diz a empresa, com ou sem pontuação' else '<< FALHA CNPJ' end) || E'\n';
  r := r || (case when public.empresa_do_cnpj('') is null and public.empresa_do_cnpj('123') is null and public.empresa_do_cnpj('00000000000191') is null then 'OK    CNPJ vazio, curto ou de fora não é de nenhuma' else '<< FALHA CNPJ de fora' end) || E'\n';
  select count(*) into n from public.fiscal_emitentes where letra_op is not null;
  r := r || (case when n = 2 and (select letra_op from public.fiscal_emitentes where codigo = 'ACN') = 'A' and (select letra_op from public.fiscal_emitentes where codigo = 'DETECH') = 'D' then 'OK    a letra da OP está no perfil (A e D)' else '<< FALHA letra da OP' end) || E'\n';

  -- todo texto de empresa que existe hoje é entendido (vazio conta à parte)
  select count(*), string_agg(distinct v, ' | ') into n, t from (
    select faturamento_empresa v from public.oples union all select faturamento_empresa from public.crm_oportunidades union all select empresa_vencedora from public.crm_oportunidades
    union all select faturamento_empresa from public.licitacoes union all select empresa from public.cotacoes_precos union all select empresa from public.sac_ordens_servico
    union all select empresa from public.rh_funcionarios union all select empresa from public.centros_custo union all select empresa from public.licitacao_instrumentos
    union all select empresa from public.licitacao_notas union all select empresa from public.fiscal_entradas) x
  where coalesce(trim(v), '') <> '' and cardinality(public.empresas_do_texto(v)) = 0;
  r := r || (case when n = 0 then 'OK    todo texto de empresa gravado hoje (OP, CRM, licitação, cotação, OS, RH, centro, ata, notas) é entendido' else '<< FALHA ' || n || ' texto(s) de empresa não entendidos: ' || coalesce(t, '') end) || E'\n';

  -- a chave pública não executa
  execute 'set local role anon';
  begin perform public.empresa_codigo('ACN'); r := r || '<< FALHA a chave pública executou empresa_codigo' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não executa as funções' || E'\n'; end;
  execute 'reset role';

  raise exception 'TESTE EMPRESAS (nada gravado):%', E'\n' || r;
end
$teste$;
