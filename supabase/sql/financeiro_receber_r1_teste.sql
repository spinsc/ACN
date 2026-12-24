-- Teste de financeiro_receber_r1.sql (Contas a receber, R1, 24/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE CR1"). Notas e cliente INVENTADOS (chaves 7777…),
-- emitidas pelo CNPJ da ACN; as contas bancárias são as cadastradas (só lidas). As gravações das pessoas rodam como a conta de teste ZZTESTE. Qualquer linha "<< FALHA" é defeito.
-- Os gatilhos são ADIADOS: cada leva de notas é gravada inteira e só então eles disparam ("set constraints all immediate").
do $teste$
declare
  r text := ''; s text; n int; j jsonb; j2 jsonb; idt uuid; id2 uuid; id3 uuid; bx uuid; v numeric; v_emp text; v_num bigint;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  acn text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  det text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'DETECH');
  cta_acn uuid := (select id from public.contas_bancarias where empresa = 'ACN' and ativo limit 1);
  cta_det uuid := (select id from public.contas_bancarias where empresa = 'DETECH' and ativo limit 1);
  cli constant text := '99999999000191';
  cli2 constant text := '99999999000272';
  k text[] := array[]::text[]; i int; antes int;
begin
  for i in 1..20 loop k := k || (repeat('7', 40) || lpad(i::text, 4, '0')); end loop;

  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when coalesce(ok, false) then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_t(sql text) returns text language plpgsql as $b$ begin execute sql; return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_g(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_receber_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_c(t uuid) returns text language sql as $b$ select atualizado_em::text from public.financeiro_receber where id = t $b$ $f$;
  -- o XML como o Focco escreve: nfeProc, namespace da Fazenda e nome com & escapado
  execute $f$ create function public.zz_xml(tpnf text, fin text, dest text, nome text, itens jsonb, dups jsonb, vnf numeric) returns text language sql as $b$
    select '<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe><ide><tpNF>' || tpnf || '</tpNF><finNFe>' || fin || '</finNFe></ide>'
      || '<dest><CNPJ>' || dest || '</CNPJ><xNome>' || nome || '</xNome></dest>'
      || coalesce((select string_agg('<det nItem="' || x.ord || '"><prod><CFOP>' || (x.value ->> 'cfop') || '</CFOP><vProd>' || (x.value ->> 'vprod') || '</vProd>' || coalesce('<vDesc>' || (x.value ->> 'vdesc') || '</vDesc>', '') || '</prod></det>', '' order by x.ord) from jsonb_array_elements(itens) with ordinality x(value, ord)), '')
      || '<total><ICMSTot><vNF>' || vnf || '</vNF></ICMSTot></total>'
      || case when jsonb_array_length(dups) > 0 then '<cobr>' || (select string_agg('<dup><nDup>' || (x ->> 'n') || '</nDup>' || coalesce('<dVenc>' || (x ->> 'venc') || '</dVenc>', '') || '<vDup>' || (x ->> 'valor') || '</vDup></dup>', '') from jsonb_array_elements(dups) x) || '</cobr>' else '' end
      || '<pag><detPag><tPag>15</tPag></detPag></pag></infNFe></NFe></nfeProc>' $b$ $f$;
  execute $f$ create function public.zz_nota(chave text, emit text, num int, dia date, aut boolean, xmltxt text) returns void language sql as $b$
    insert into public.fiscal_notas (chave, emitente_cnpj, emitente_nome, modelo, serie, numero, emissao_dia, autorizada) values (chave, emit, 'ZZ EMITENTE', '55', 9, num, dia, aut);
    insert into public.fiscal_arquivos (ref, tipo, xml, tamanho) values (chave, 'nota', xmltxt, length(xmltxt)) $b$ $f$;

  insert into public.clientes (nome, documento) values ('ZZ CR CLIENTE CADASTRADO', '99.999.999/0001-91');

  -- ═══ 1) as contas que nascem sozinhas ═══
  perform public.zz_nota(k[1], acn, 80001, '2026-12-05', true, public.zz_xml('1', '1', cli, 'A &amp; B LTDA', '[{"cfop":"5102","vprod":"300.50"}]', '[{"n":"001","venc":"2026-12-20","valor":"100.00"},{"n":"002","venc":"2027-01-20","valor":"200.50"}]', 300.50));
  perform public.zz_nota(k[2], acn, 80002, '2026-12-06', true, public.zz_xml('1', '1', cli2, 'ORGAO ZZ', '[{"cfop":"6102","vprod":"500.00"}]', '[]', 500));
  perform public.zz_nota(k[3], acn, 80003, '2026-12-06', true, public.zz_xml('1', '1', cli, 'CLIENTE', '[{"cfop":"5901","vprod":"900.00"}]', '[]', 900));
  perform public.zz_nota(k[4], acn, 80004, '2026-12-07', true, public.zz_xml('1', '1', cli2, 'ORGAO ZZ', '[{"cfop":"5902","vprod":"700.00"},{"cfop":"5124","vprod":"310.00","vdesc":"10.00"}]', '[]', 1000));
  perform public.zz_nota(k[5], acn, 80005, '2026-12-07', true, public.zz_xml('1', '4', cli, 'CLIENTE', '[{"cfop":"5102","vprod":"10.00"}]', '[]', 10));
  perform public.zz_nota(k[6], acn, 80006, '2026-12-07', true, public.zz_xml('0', '1', cli, 'CLIENTE', '[{"cfop":"5102","vprod":"10.00"}]', '[]', 10));
  perform public.zz_nota(k[7], acn, 80007, '2026-12-08', true, public.zz_xml('1', '1', det, 'DETECH', '[{"cfop":"5102","vprod":"50.00"}]', '[{"n":"001","venc":"2026-12-28","valor":"50.00"}]', 50));
  perform public.zz_nota(k[8], acn, 80008, '2026-12-08', true, public.zz_xml('1', '1', cli2, 'ORGAO ZZ', '[{"cfop":"5102","vprod":"80.00"}]', '[{"n":"001","valor":"80.00"}]', 80));
  perform public.zz_nota(k[9], '11111111000191', 80009, '2026-12-08', true, public.zz_xml('1', '1', cli, 'CLIENTE', '[{"cfop":"5102","vprod":"10.00"}]', '[]', 10));
  perform public.zz_nota(k[10], acn, 80010, '2026-12-08', false, public.zz_xml('1', '1', cli, 'CLIENTE', '[{"cfop":"5102","vprod":"10.00"}]', '[]', 10));
  insert into public.fiscal_eventos (chave, tp_evento, sequencia, cstat) values (k[11], '110111', 1, '135');
  perform public.zz_nota(k[11], acn, 80011, '2026-12-08', true, public.zz_xml('1', '1', cli, 'CLIENTE', '[{"cfop":"5102","vprod":"10.00"}]', '[]', 10));
  perform public.zz_nota(k[14], acn, 80014, '2026-12-09', true, '<NFe><infNFe><quebrado></infNFe></NFe>');
  perform public.zz_nota(k[15], acn, 80015, '2026-11-09', true, public.zz_xml('1', '1', cli, 'CLIENTE', '[{"cfop":"5102","vprod":"40.00"}]', '[{"n":"001","venc":"2026-11-20","valor":"40.00"}]', 40));
  set constraints all immediate; set constraints all deferred;

  select count(*) into n from public.financeiro_receber where chave = k[1] and origem = 'nota_parcela' and parcelas_total = 2 and situacao = 'aberto' and empresa = 'ACN';
  r := r || public.zz_ok(n = 2, 'nota com 2 parcelas gera 2 contas da ACN (' || n || ')');
  r := r || public.zz_ok((select cliente_nome from public.financeiro_receber where chave = k[1] limit 1) = 'ZZ CR CLIENTE CADASTRADO', 'o cliente é achado no cadastro pelo CNPJ (o nome é o do cadastro)');
  r := r || public.zz_ok((select sum(valor) from public.financeiro_receber where chave = k[1]) = 300.50 and (select bool_and(not vencimento_a_confirmar) from public.financeiro_receber where chave = k[1]), 'valores e datas como a nota escreve');
  r := r || public.zz_ok((select valor = 500 and vencimento is null and vencimento_a_confirmar and origem = 'nota_sem_parcela' from public.financeiro_receber where chave = k[2]), 'sem parcela e cliente sem prazo: uma conta sem data, a confirmar');
  r := r || public.zz_ok((select count(*) from public.financeiro_receber where chave = k[3]) = 0, 'remessa (5901) não gera conta');
  r := r || public.zz_ok((select valor = 300 and valor_a_confirmar from public.financeiro_receber where chave = k[4]), 'retorno + industrialização: cobra só o item 5124 (310 - 10), a confirmar');
  r := r || public.zz_ok((select count(*) from public.financeiro_receber where chave in (k[5], k[6], k[9], k[10], k[11])) = 0, 'devolução, nota de entrada, de outro CNPJ, não autorizada e cancelada antes: nada');
  r := r || public.zz_ok((select entre_empresas from public.financeiro_receber where chave = k[7]), 'nota para a DETECH fica "entre as empresas"');
  r := r || public.zz_ok((select vencimento is null and vencimento_a_confirmar from public.financeiro_receber where chave = k[8]), 'parcela sem dVenc e cliente sem prazo: sem data');
  r := r || public.zz_ok((select count(*) from public.financeiro_receber where chave = k[14]) = 0, 'XML quebrado não cria conta nem derruba a gravação da nota');
  r := r || public.zz_ok((select antes_do_inicio from public.financeiro_receber where chave = k[15]) and not (select antes_do_inicio from public.financeiro_receber where chave = k[1] and parcela_n = 1), 'o que vence antes de 01/12 fica "antes do início"');
  r := r || public.zz_ok((select numero from public.financeiro_receber where chave = k[2]) ~ '^TR-[0-9]{5}$', 'a conta ganha número TR-00000');

  -- ═══ 2) cancelamento depois ═══
  perform public.zz_nota(k[12], acn, 80012, '2026-12-09', true, public.zz_xml('1', '1', cli, 'CLIENTE', '[{"cfop":"5102","vprod":"10.00"}]', '[{"n":"001","venc":"2026-12-30","valor":"10.00"}]', 10));
  perform public.zz_nota(k[13], acn, 80013, '2026-12-09', true, public.zz_xml('1', '1', cli, 'CLIENTE', '[{"cfop":"5102","vprod":"60.00"}]', '[{"n":"001","venc":"2026-12-30","valor":"60.00"}]', 60));
  set constraints all immediate; set constraints all deferred;
  select id into id3 from public.financeiro_receber where chave = k[13];
  insert into public.financeiro_receber_baixas (titulo_id, dia, conta_id, recebido) values (id3, '2026-12-20', cta_acn, 5);
  insert into public.fiscal_eventos (chave, tp_evento, sequencia, cstat) values (k[12], '110111', 1, '135'), (k[13], '110111', 1, '135');
  set constraints all immediate; set constraints all deferred;
  r := r || public.zz_ok((select situacao = 'cancelado' and cancelado_origem = 'nota' from public.financeiro_receber where chave = k[12]), 'nota cancelada cancela a conta sem recebimento');
  r := r || public.zz_ok((select situacao = 'aberto' and nota_cancelada_com_recebimento from public.financeiro_receber where id = id3), 'com recebimento não cancela: fica o alerta');

  -- ═══ 3) as pessoas (ZZTESTE com a aba Financeiro e "Ver valores") ═══
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  j := public.financeiro_receber_ler();
  r := r || public.zz_ok((select count(*) from jsonb_array_elements(j -> 'titulos') x where x ->> 'chave' = any(k)) >= 8, 'a leitura traz as contas inventadas');
  r := r || public.zz_ok((select bool_and(x -> 'historico' = 'null'::jsonb) from jsonb_array_elements(j -> 'titulos') x), 'a lista não carrega o histórico');

  -- prazo do cliente
  select id into idt from public.financeiro_receber where chave = k[2];
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'documento', '123', 'prazo_dias', 30));
  r := r || public.zz_ok(s = 'CR060', 'prazo sem CNPJ/CPF é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'documento', cli2, 'prazo_dias', 400));
  r := r || public.zz_ok(s = 'CR061', 'prazo fora de 0 a 365 é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'documento', cli2, 'cliente_nome', 'ORGAO ZZ', 'prazo_dias', 30));
  r := r || public.zz_ok(s = 'ok' and (select vencimento = date '2027-01-05' and vencimento_a_confirmar from public.financeiro_receber where id = idt), 'definir o prazo calcula a data a partir da emissão (06/12 + 30) (' || s || ')');
  r := r || public.zz_ok((select vencimento = date '2027-01-07' from public.financeiro_receber where chave = k[8]), 'e também a parcela sem data do mesmo cliente');
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'documento', cli, 'prazo_dias', 45));
  r := r || public.zz_ok(s = 'ok' and (select vencimento = date '2026-12-20' from public.financeiro_receber where chave = k[1] and parcela_n = 1), 'sem "vale sobre a nota", a data que a nota escreve fica');
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'documento', cli, 'prazo_dias', 45, 'sobrepoe_nota', true));
  r := r || public.zz_ok(s = 'ok' and (select vencimento = date '2027-01-19' and vencimento_a_confirmar from public.financeiro_receber where chave = k[1] and parcela_n = 1), 'órgão público: o prazo vale sobre a data da nota (05/12 + 45) (' || s || ')');

  -- vencimento e valor
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', idt, 'atualizado_em', '2020-01-01T00:00:00Z', 'vencimento', '2027-01-10'));
  r := r || public.zz_ok(s = 'CR004', 'carimbo antigo é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', idt, 'atualizado_em', public.zz_c(idt), 'vencimento', '2027-01-10'));
  r := r || public.zz_ok(s = 'ok' and (select not vencimento_a_confirmar and ajustado_em is not null from public.financeiro_receber where id = idt), 'confirmar a data não pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', idt, 'atualizado_em', public.zz_c(idt), 'vencimento', '2027-01-11'));
  r := r || public.zz_ok(s = 'CR023', 'mudar uma data confirmada pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'documento', cli2, 'prazo_dias', 10));
  r := r || public.zz_ok((select vencimento = date '2027-01-10' from public.financeiro_receber where id = idt), 'o prazo novo não mexe no que uma pessoa confirmou');
  select id into id2 from public.financeiro_receber where chave = k[4];
  s := public.zz_g(jsonb_build_object('acao', 'valor', 'id', id2, 'atualizado_em', public.zz_c(id2), 'valor', 320));
  r := r || public.zz_ok(s = 'ok' and (select valor = 320 and not valor_a_confirmar from public.financeiro_receber where id = id2), 'confirmar o valor a confirmar não pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'valor', 'id', id2, 'atualizado_em', public.zz_c(id2), 'valor', 330));
  r := r || public.zz_ok(s = 'CR029', 'mudar valor certo pede motivo (' || s || ')');

  -- receber: parcial, retenção, demais, total, estorno
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', (current_date + 2)::text, 'conta_id', cta_acn, 'recebido', 100));
  r := r || public.zz_ok(s = 'CR041', 'recebimento no futuro é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', '2026-12-20', 'conta_id', cta_det, 'recebido', 100));
  r := r || public.zz_ok(s = 'CR042', 'conta bancária de outra empresa é recusada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', '2026-12-20', 'conta_id', cta_acn, 'recebido', 400, 'retido', 45.50));
  r := r || public.zz_ok(s = 'ok' and (select situacao = 'aberto' from public.financeiro_receber where id = idt), 'parcial com retenção: a conta segue aberta (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', '2026-12-21', 'conta_id', cta_acn, 'recebido', 60));
  r := r || public.zz_ok(s = 'CR045', 'receber mais que o que falta (54,50) é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', idt, 'atualizado_em', public.zz_c(idt), 'motivo', 'quero cancelar'));
  r := r || public.zz_ok(s = 'CR056', 'com dinheiro recebido não se cancela (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', '2026-12-22', 'conta_id', cta_acn, 'recebido', 56.00, 'juros', 1.50));
  r := r || public.zz_ok(s = 'ok' and (select situacao = 'recebido' from public.financeiro_receber where id = idt), 'o resto com juros quita: recebida (' || s || ')');
  select (x ->> 'recebido')::numeric into v from jsonb_array_elements(public.financeiro_receber_ler() -> 'titulos') x where x ->> 'id' = idt::text;
  r := r || public.zz_ok(v = 456.00, 'a leitura soma o recebido (400 + 56) (' || v || ')');
  select x.id into bx from public.financeiro_receber_baixas x where x.titulo_id = idt and x.juros > 0;
  s := public.zz_g(jsonb_build_object('acao', 'estornar', 'id', idt, 'atualizado_em', public.zz_c(idt), 'baixa_id', bx));
  r := r || public.zz_ok(s = 'CR050', 'estorno pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'estornar', 'id', idt, 'atualizado_em', public.zz_c(idt), 'baixa_id', bx, 'motivo', 'caiu errado'));
  r := r || public.zz_ok(s = 'ok' and (select situacao = 'aberto' from public.financeiro_receber where id = idt) and (select estornada_em is not null from public.financeiro_receber_baixas where id = bx), 'estorno reabre a conta e marca a linha (' || s || ')');
  j := public.financeiro_receber_ler(array[idt]);
  r := r || public.zz_ok(jsonb_array_length(j -> 'titulos') = 1 and jsonb_array_length(j -> 'titulos' -> 0 -> 'baixas') = 2 and (j -> 'titulos' -> 0 -> 'historico') <> 'null'::jsonb, 'a janela traz as baixas e o histórico');

  -- onde está
  select id into id3 from public.financeiro_receber where chave = k[7];
  s := public.zz_g(jsonb_build_object('acao', 'onde', 'id', id3, 'atualizado_em', public.zz_c(id3), 'onde', 'cobranca'));
  r := r || public.zz_ok(s = 'CR032', 'cobrança pede a conta do banco (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'onde', 'id', id3, 'atualizado_em', public.zz_c(id3), 'onde', 'antecipado', 'conta_id', cta_acn, 'antecipado_em', '2026-12-15', 'liquido', 60));
  r := r || public.zz_ok(s = 'CR034', 'líquido maior que o que falta é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'onde', 'id', id3, 'atualizado_em', public.zz_c(id3), 'onde', 'antecipado', 'conta_id', cta_acn, 'antecipado_em', '2026-12-15', 'liquido', 48.25));
  r := r || public.zz_ok(s = 'ok' and (select antecipacao_taxa = 1.75 and onde = 'antecipado' from public.financeiro_receber where id = id3), 'antecipada: a taxa sai da diferença (50 - 48,25) (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', id3, 'atualizado_em', public.zz_c(id3), 'motivo', 'quero cancelar'));
  r := r || public.zz_ok(s = 'CR056', 'antecipada não se cancela (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'onde', 'id', id3, 'atualizado_em', public.zz_c(id3), 'onde', 'carteira'));
  r := r || public.zz_ok(s = 'CR036', 'voltar da antecipação pede o que aconteceu (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'onde', 'id', id3, 'atualizado_em', public.zz_c(id3), 'onde', 'carteira', 'motivo', 'banco cobrou de volta'));
  r := r || public.zz_ok(s = 'ok' and (select conta_id is null and antecipado_em is null from public.financeiro_receber where id = id3), 'volta para a carteira limpa a antecipação (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', id3, 'atualizado_em', public.zz_c(id3), 'motivo', 'nota substituída'));
  r := r || public.zz_ok(s = 'ok', 'cancelar com motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'reabrir', 'id', id3, 'atualizado_em', public.zz_c(id3), 'motivo', 'cancelei errado'));
  r := r || public.zz_ok(s = 'ok', 'reabrir o que a pessoa cancelou (' || s || ')');
  select id into id2 from public.financeiro_receber where chave = k[12];
  s := public.zz_g(jsonb_build_object('acao', 'reabrir', 'id', id2, 'atualizado_em', public.zz_c(id2), 'motivo', 'quero cobrar'));
  r := r || public.zz_ok(s = 'CR059', 'o que a nota cancelou não se reabre à mão (' || s || ')');

  -- lançada à mão
  s := public.zz_g(jsonb_build_object('acao', 'manual', 'empresa', '', 'cliente_nome', 'X ZZ', 'valor', 10, 'vencimento', '2026-12-30'));
  r := r || public.zz_ok(s = 'CR010', 'lançar à mão pede a empresa (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'manual', 'empresa', 'DETECH', 'cliente_nome', 'PREFEITURA ZZ', 'cliente_doc', cli2, 'valor', 90.10, 'vencimento', '2026-12-30', 'nota_numero', '555', 'servico', true, 'descricao', 'NFS-e de manutenção'));
  r := r || public.zz_ok(s = 'ok' and (select nota_de_servico and empresa = 'DETECH' and origem = 'manual' from public.financeiro_receber where cliente_nome = 'PREFEITURA ZZ'), 'conta de serviço da DETECH (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'manual', 'empresa', 'DETECH', 'cliente_nome', 'PREFEITURA ZZ', 'valor', 90.10, 'vencimento', '2026-12-30', 'nota_numero', '555', 'servico', true));
  r := r || public.zz_ok(s = 'CR015', 'a mesma nota não entra duas vezes (' || s || ')');

  -- a nota lançada à mão antes do XML não nasce em dobro
  s := public.zz_g(jsonb_build_object('acao', 'manual', 'empresa', 'ACN', 'cliente_nome', 'ZZ CR CLIENTE', 'cliente_doc', cli, 'valor', 40, 'vencimento', '2026-12-30', 'nota_numero', '80017', 'servico', false));
  r := r || public.zz_ok(s = 'ok', 'lançada à mão a nota 80017 (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'manual', 'empresa', 'ACN', 'cliente_nome', 'ZZ CR CLIENTE', 'cliente_doc', cli, 'valor', 40, 'vencimento', '2026-12-30', 'nota_numero', '80001', 'servico', true));
  r := r || public.zz_ok(s = 'CR015', 'a nota que já nasceu do XML não se lança à mão, mesmo marcada como serviço (' || s || ')');
  execute 'reset role';
  perform public.zz_nota(k[17], acn, 80017, '2026-12-09', true, public.zz_xml('1', '1', cli, 'CLIENTE', '[{"cfop":"5102","vprod":"40.00"}]', '[{"n":"001","venc":"2026-12-29","valor":"40.00"}]', 40));
  set constraints all immediate; set constraints all deferred;
  r := r || public.zz_ok((select count(*) from public.financeiro_receber where chave = k[17]) = 0, 'o XML da nota lançada à mão não cria segunda conta');
  select id into id3 from public.financeiro_receber where origem = 'manual' and nota_numero = 80017;
  r := r || public.zz_ok((select count(*) from public.financeiro_receber t, jsonb_array_elements(t.historico) h where t.id = id3 and h ->> 'acao' = 'xml') = 1, 'a lançada à mão ganha a linha no histórico');
  execute 'set local role authenticated';
  perform public.financeiro_receber_refazer();
  r := r || public.zz_ok((select count(*) from public.financeiro_receber t, jsonb_array_elements(t.historico) h where t.id = id3 and h ->> 'acao' = 'xml') = 1, 'conferir de novo não repete a linha');
  j := public.financeiro_receber_ler(array[id3]);
  r := r || public.zz_ok((j -> 'titulos' -> 0 ->> 'xml_guardado')::boolean, 'a leitura avisa que o XML já está guardado');
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', id3, 'atualizado_em', public.zz_c(id3), 'motivo', 'usar a do XML'));
  perform public.financeiro_receber_refazer();
  r := r || public.zz_ok(s = 'ok' and (select count(*) from public.financeiro_receber where chave = k[17] and situacao = 'aberto') = 1, 'cancelada a lançada à mão, "Conferir com as notas" cria a do XML (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'reabrir', 'id', id3, 'atualizado_em', public.zz_c(id3), 'motivo', 'quero de volta'));
  r := r || public.zz_ok(s = 'CR062', 'a lançada à mão não volta por cima da do XML (' || s || ')');
  -- conta que a pessoa cancelou e cuja nota foi cancelada depois não se reabre
  select id into id2 from public.financeiro_receber where chave = k[17] and situacao = 'aberto';
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', id2, 'atualizado_em', public.zz_c(id2), 'motivo', 'por enquanto'));
  execute 'reset role';
  insert into public.fiscal_eventos (chave, tp_evento, sequencia, cstat) values (k[17], '110111', 1, '135');
  set constraints all immediate; set constraints all deferred;
  execute 'set local role authenticated';
  s := public.zz_g(jsonb_build_object('acao', 'reabrir', 'id', id2, 'atualizado_em', public.zz_c(id2), 'motivo', 'quero cobrar'));
  r := r || public.zz_ok(s = 'CR063', 'de nota cancelada não se reabre (' || s || ')');

  -- ninguém grava direto
  s := public.zz_t('insert into public.financeiro_receber (empresa, origem, cliente_nome, valor) values (''ACN'', ''manual'', ''x'', 1)');
  r := r || public.zz_ok(s = '42501', 'ninguém grava conta direto na tabela (' || s || ')');
  s := public.zz_t('insert into public.financeiro_receber_baixas (titulo_id, dia, conta_id, recebido) values (''' || idt || ''', current_date, ''' || cta_acn || ''', 1)');
  r := r || public.zz_ok(s = '42501', 'ninguém grava recebimento direto (' || s || ')');
  s := public.zz_t('select public.financeiro_receber_sincronizar(''x'')');
  r := r || public.zz_ok(s = '42501', 'o acerto da nota é interno (' || s || ')');
  s := public.zz_t('select public.financeiro_receber_refazer()');
  r := r || public.zz_ok(s = 'ok', '"Conferir com as notas" roda (' || s || ')');

  -- a lista do que falta XML: uma nota com o número de uma OP tira uma linha
  j := public.financeiro_receber_ler();
  antes := (j -> 'sem_xml' ->> 'total')::int;
  select x ->> 'empresa', (x ->> 'numero')::bigint into v_emp, v_num from jsonb_array_elements(j -> 'sem_xml' -> 'linhas') x where x ->> 'servico' = 'false' and x ->> 'empresa' <> '' limit 1;
  r := r || public.zz_ok(antes > 0 and v_num is not null, 'há notas informadas nas OPs sem XML guardado (' || antes || ')');
  execute 'reset role';
  if v_num is not null then
    insert into public.fiscal_notas (chave, emitente_cnpj, modelo, serie, numero, emissao_dia, autorizada)
    values (k[16], (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = v_emp), '55', 9, v_num, current_date, true);
  end if;
  execute 'set local role authenticated';
  j2 := public.financeiro_receber_ler();
  r := r || public.zz_ok((j2 -> 'sem_xml' ->> 'total')::int = antes - 1, 'com o XML guardado a nota sai da lista (' || antes || ' → ' || (j2 -> 'sem_xml' ->> 'total') || ')');

  -- ═══ 4) quem não pode ═══
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  s := public.zz_t('select public.financeiro_receber_ler()');
  r := r || public.zz_ok(s = 'CR001', 'sem "Ver valores" não lê (' || s || ')');
  select count(*) into n from public.financeiro_receber;
  r := r || public.zz_ok(n = 0, 'nem pela tabela (' || n || ')');
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', idt, 'atualizado_em', now()::text, 'motivo', 'sem valores'));
  r := r || public.zz_ok(s = 'CR001', 'nem grava (' || s || ')');
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["fiscal"]'::jsonb, ver_valores = true where id = zz;
  execute 'set local role authenticated';
  s := public.zz_t('select public.financeiro_receber_ler()');
  r := r || public.zz_ok(s = 'CR001', 'sem a aba Financeiro não lê (' || s || ')');
  select count(*) into n from public.financeiro_receber;
  r := r || public.zz_ok(n = 0, 'nem pela tabela (' || n || ')');
  execute 'reset role';
  r := r || public.zz_ok(not has_function_privilege('anon', 'public.financeiro_receber_ler(uuid[])', 'execute') and not has_function_privilege('anon', 'public.financeiro_receber_gravar(jsonb)', 'execute'),
    'a chave pública não executa a leitura nem a gravação');

  -- o total e as falhas na frente: a mensagem comprida é cortada no fim (armadilha de 15/12)
  raise exception E'TESTE CR1 (tudo desfeito): % OK, % FALHA\n%\n--\n%',
    (select count(*) from regexp_split_to_table(r, E'\n') l where l like 'OK %'),
    (select count(*) from regexp_split_to_table(r, E'\n') l where l like '<< FALHA%'),
    (select coalesce(string_agg(l, E'\n'), '(nenhuma falha)') from regexp_split_to_table(r, E'\n') l where l like '<< FALHA%'),
    r;
end $teste$;
