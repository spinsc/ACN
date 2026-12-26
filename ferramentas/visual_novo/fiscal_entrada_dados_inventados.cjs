// Dados INVENTADOS das Notas de entrada (Fiscal, Compras e Financeiro) para o teste do visual novo (etapa 21, terceira fatia): notas, fretes, serviços, fornecedores, produtos, pedidos e o emissor.
// Parte do banco de mentira das outras abas do Fiscal e acrescenta o que estas visões leem e gravam.
const base = require('./fiscal_abas_dados_inventados.cjs');
const ACN = base.ACN, DETECH = '22333444000172', ALFA = '00000000000191', BETA = '05481897000136', TRANSP = '11222333000262';
const dv = b => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, numero, modelo = '55') => { const b = '422611' + cnpj + modelo + '001' + String(numero).padStart(9, '0') + '112345678'; return b + dv(b); };
const chaveServico = n => '42119001' + String(n).padStart(42, '0');
function xml({ numero = 20, dest = ACN, prot = '100', cnpj = ALFA } = {}) {
  const chave = chaveDe(cnpj, numero), det = n => `<det nItem="${n}"><prod><cProd>P${n}</cProd><xProd>Item ${n}</xProd><NCM>85258929</NCM><CFOP>5102</CFOP><uCom>UN</uCom><qCom>2.0000</qCom><vUnCom>50.00</vUnCom><vProd>100.00</vProd></prod><imposto><ICMS><ICMS00><orig>0</orig><CST>00</CST></ICMS00></ICMS></imposto></det>`;
  return `<?xml version="1.0"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${chave}" versao="4.00"><ide><mod>55</mod><serie>1</serie><nNF>${numero}</nNF><dhEmi>2026-12-10T10:00:00-03:00</dhEmi><natOp>VENDA</natOp><finNFe>1</finNFe></ide>`
    + `<emit><CNPJ>${cnpj}</CNPJ><xNome>ALFA PECAS INVENTADA LTDA</xNome><xFant>Alfa Inventada</xFant><enderEmit><xLgr>Rua Inventada</xLgr><nro>100</nro><xMun>Cidade Inventada</xMun><UF>SP</UF><CEP>01001000</CEP></enderEmit><CRT>3</CRT></emit><dest><CNPJ>${dest}</CNPJ><xNome>DESTINO</xNome><enderDest><UF>SC</UF></enderDest></dest>${det(1)}${det(2)}`
    + `<total><ICMSTot><vProd>200.00</vProd><vNF>200.00</vNF></ICMSTot></total></infNFe></NFe><protNFe><infProt><cStat>${prot}</cStat><chNFe>${chave}</chNFe></infProt></protNFe></nfeProc>`;
}
const nota = (numero, x = {}) => ({ id: 'n' + numero, chave: chaveDe(x.emitente_cnpj || ALFA, numero), emitente_cnpj: ALFA, emitente_nome: 'ALFA PECAS INVENTADA', emitente_uf: 'SP', modelo: '55', serie: 1, numero, emissao_dia: '2026-12-10', destinatario_doc: ACN, empresa: 'ACN', natureza: 'VENDA', fin_nfe: '1',
  autorizada: true, cstat: '100', qtd_itens: 2, qtd_parcelas: 1, bloqueios: 0, alertas: 0, regras: [], arquivo: `n${numero}.xml`, inf_adicional: '', so_pdf: false, fornecedor_id: null, ...x });
const cte = (numero, x = {}) => ({ id: 'c' + numero, chave: chaveDe(TRANSP, numero, '57'), emitente_cnpj: TRANSP, emitente_nome: 'TRANSPORTES INVENTADOS', emitente_uf: 'SC', modelo: '57', serie: 1, numero, emissao_dia: '2026-12-12', natureza: 'TRANSPORTE', cfop: '5353', empresa: 'ACN', pago_por_nos: true, tomador_nome: 'ACN', tomador_papel: 'destinatario',
  remetente_nome: 'ALFA PECAS INVENTADA', destinatario_nome: 'ACN', origem: 'BIGUACU/SC', destino: 'PALHOCA/SC', nfe_chaves: [chaveDe(ALFA, 10)], autorizada: true, cstat: '100', so_pdf: false, regras: [], arquivo: `c${numero}.xml`, observacao: null, ...x });
const servico = (numero, x = {}) => ({ chave: chaveServico(numero), numero, emissao_dia: '2026-12-05', competencia: '2026-12-05', empresa: 'ACN', prestador_doc: BETA, prestador_nome: 'OFICINA INVENTADA LTDA', prestador_municipio: 'Palhoça / SC', codigo_servico: '141201', local_prestacao: 'Palhoça / SC', simples: 'Optante', cancelada: false, so_pdf: false, arquivo: `s${numero}.xml`, ...x });
const prod = (cnpj, fornecedor, codigo, descricao, valor, x = {}) => ({ cnpj, codigo, unidade: 'UN', fornecedor, descricao, ncm: '85122011', ultima_quantidade: 3, notas: 1, numeros: [10], quantidade: 3, valor, ultima: '2026-12-10', grupo: 'material', ...x });
const notaDoPedido = (numero, x = {}) => ({ chave: 'K' + numero, numero, serie: 1, emissao_dia: '2026-12-10', emitente_nome: 'ALFA PECAS INVENTADA', empresa: 'ACN', origem: 'automatica', ligada_em: '2026-12-11T10:00:00Z', ligada_por: null, cancelada: false, compartilhada: false, valor_nf: 1000, ...x });
const pedido = (n, x = {}) => ({ pedido_id: 'p' + n, numero_pedido: 'PC-00' + (100 + n), numero_oc: 'OC-2026-00' + (100 + n), status_compra: 'Recebido', empresa: 'ACN', descricao: 'PECA INVENTADA ' + n, cotacao_id: 'q' + n, fornecedor: 'ALFA PECAS INVENTADA', fornecedor_cadastro_id: 'f1', tem_cadastro: true, nf_digitada: '1234', nf_numero: 1234,
  data_recebimento: '2026-12-12', situacao_entrega: 'recebida', situacao: 'dentro', diferenca_pct: 0, tolerancia_pct: 2, valor_pedido: 1000, valor_nota: 1000, qtd_itens: 1, qtd_esperada: 10, qtd_nota: 10, qtd_situacao: 'igual', empresa_diferente: false, notas: [notaDoPedido(1000 + n)], ...x });

function criar({ muitos = 0, vazio = false } = {}) {
  const b = base.criar(), T = b.T, dia = n => new Date(Date.now() - 3 * 3600000 + n * 86400000).toISOString().slice(0, 10);
  Object.assign(T, {
    fiscal_entradas: vazio ? [] : [nota(10, { inf_adicional: 'Chassi 9BWZZZ377VT004251' }), nota(11, { emitente_cnpj: BETA, emitente_nome: 'BETA ELETRICA INVENTADA', empresa: 'DETECH', destinatario_doc: DETECH, autorizada: null, cstat: '', alertas: 1, regras: ['E04'] }), nota(12, { emissao_dia: '2026-12-05', fornecedor_id: 'f1' }), nota(13, { so_pdf: true, autorizada: null, bloqueios: 1, emissao_dia: '2026-12-04' }),
      ...Array.from({ length: muitos }, (_, i) => nota(500 + i, { emitente_nome: 'ZZ MUITOS INVENTADA ' + i }))],
    fiscal_entradas_eventos: [{ chave: chaveDe(ALFA, 12), tp_evento: '110111', sequencia: 1, data_dia: '2026-12-06', texto: 'Erro de digitação', cstat: '135' }],
    fiscal_entradas_itens: [10, 11, 12].flatMap(n => [1, 2].map(i => ({ chave: chaveDe(n === 11 ? BETA : ALFA, n), n: i, codigo: 'R' + i, descricao: 'PECA INVENTADA ' + i, ncm: '85122011', unidade: 'UN', quantidade: '2.0000' }))),
    fiscal_entradas_itens_valores: [10, 11, 12].flatMap(n => [1, 2].map(i => ({ chave: chaveDe(n === 11 ? BETA : ALFA, n), n: i, valor_unitario: '50.00', valor_total: '100.00' }))),
    fiscal_entradas_parcelas: [{ chave: chaveDe(ALFA, 10), n: 1, numero: '001', vencimento: '2027-01-10', valor: '200.00' }],
    fiscal_entradas_arquivos: [{ chave: chaveDe(ALFA, 10), xml: xml({ numero: 10 }) }],
    fiscal_entradas_pdfs: [{ chave: chaveDe(ALFA, 10), tipo: 'nota', arquivo: 'privado:notas-entrada/x/n10.pdf', nome: 'danfe-inventada.pdf', hash: 'h10', anexado_em: '2026-12-11T10:00:00Z' }],
    fiscal_entradas_tipos: [{ chave: chaveDe(ALFA, 12), tipo: 'uso_consumo', detalhe: 'combustivel', itens: {}, cfop_planilha: null, origem: 'pessoa', confirmado_em: '2026-12-07T15:30:00.123456+00:00', confirmado_por_id: null }],
    fiscal_entradas_veiculos: [{ chave: chaveDe(ALFA, 10), chassi: '9BWZZZ377VT004251' }],
    fiscal_produtos_fornecedor: [{ cnpj: ALFA, codigo: 'R1', unidade: 'UN', situacao: 'ligado', fator: '1', item_id: 'i1' }],
    fiscal_ctes: vazio ? [] : [cte(700), cte(701, { pago_por_nos: false, tomador_nome: 'ALFA PECAS INVENTADA', tomador_papel: 'remetente', nfe_chaves: [chaveDe(BETA, 99)] }), cte(702)],
    fiscal_ctes_eventos: [{ chave: chaveDe(TRANSP, 702, '57'), tp_evento: '110111', sequencia: 1, data_dia: '2026-12-13', texto: 'Emitido errado', cstat: '135' }],
    fiscal_servicos: vazio ? [] : [servico(15), servico(16), servico(17, { cancelada: true, so_pdf: true })],
    fiscal_servicos_valores: [15, 16, 17].map(n => ({ chave: chaveServico(n), valor_servico: n === 17 ? '9000' : '390', total_retencoes: n === 16 ? '7.80' : null, ret_iss: n === 16 ? '7.80' : null, ret_irrf: null, ret_inss: null, ret_sociais: null, valor_liquido: n === 16 ? '382.20' : '390', descricao: 'Serviço inventado ' + n, informacoes: null })),
    fiscal_servicos_arquivos: [{ chave: chaveServico(15), tipo: 'xml', hash: 'x15', nome: 's15.xml', arquivo: null, anexado_em: '2026-12-08T12:00:00Z' }, { chave: chaveServico(16), tipo: 'pdf', hash: 'p16', nome: 'servico-inventado.pdf', arquivo: 'privado:notas-servico/x/p16.pdf', anexado_em: '2026-12-08T12:00:00Z' }],
    compras_fornecedores: [{ id: 'f1', nome: 'Alfa Pecas', razao_social: null, cnpj_cpf: null, ativo: true, categorias: [] }, { id: 'f2', nome: 'Beta Distribuidora', razao_social: 'Beta Eletrica Inventada Ltda', cnpj_cpf: BETA, ativo: true, categorias: [] }],
    cadastro_itens: [{ id: 'i1', codigo: '9001', nome: 'RACK DE TETO INVENTADO PRETO', unidade: 'UN', ncm: null, ativo: true, eh_conjunto_instalacao: false }, { id: 'i2', codigo: '9005', nome: 'PANO DE LIMPEZA INVENTADO', unidade: 'UN', ncm: null, ativo: true, eh_conjunto_instalacao: false }],
    emissor_empresas: [{ empresa: 'ACN', ambiente: 'producao', receber: true, receber_cte: true, receber_nfse: false, ciencia_automatica: true, versao_lida: 12, certificado_valido_ate: dia(12), ultima_leitura_em: new Date(Date.now() - 20 * 60000).toISOString(), ultima_leitura_ok: true, ultima_leitura_erro: null, ultima_leitura_resumo: 'ACN: 2 nota(s) lida(s).', rodando_desde: null, atualizado_em: '2026-12-23T10:00:00+00:00' },
      { empresa: 'DETECH', ambiente: 'homologacao', receber: false, receber_cte: false, receber_nfse: false, ciencia_automatica: false, versao_lida: 0, certificado_valido_ate: null, ultima_leitura_em: null, ultima_leitura_ok: null, ultima_leitura_erro: null, ultima_leitura_resumo: null, rodando_desde: null, atualizado_em: '2026-12-23T10:00:00+00:00' }],
    emissor_documentos: [31, 32].map(n => ({ id: 'd' + n, empresa: 'ACN', ambiente: 'producao', tipo: 'nfe', chave: chaveDe(ALFA, n), situacao: 'autorizada', manifestacao: 'ciencia', estado: 'recebida', xml_em: '2026-12-23T10:00:00+00:00', ciencia_em: '2026-12-23T09:00:00+00:00', ciencia_definitiva: false, ciencia_erro: null, ciencia_tentativas: 0, xml_erro: null, xml_tentativas: 0, recebida_em: '2026-12-23T09:00:00+00:00', trazida_em: null, resumo: {} })),
    emissor_documentos_xml: [31, 32].map(n => ({ documento_id: 'd' + n, xml: xml({ numero: n }) })),
  });
  T.fiscal_entradas_valores = T.fiscal_entradas.map(n => ({ chave: n.chave, valor_nf: '200.00', valor_produtos: '200.00', valor_ipi: null }));
  T.fiscal_ctes_valores = T.fiscal_ctes.map(c => ({ chave: c.chave, valor_prestacao: '235.61', valor_receber: '235.61', valor_icms: '28.27', valor_carga: '200.00' }));
  const E = {   // o que as funções do banco devolvem: o teste muda à vontade
    produtos: vazio ? [] : [prod(ALFA, 'ALFA PECAS INVENTADA', 'R1', 'RACK DE TETO INVENTADO PRETO', 5000), prod(ALFA, 'ALFA PECAS INVENTADA', 'V1', 'PECA QUE NINGUEM CONHECE', 400), prod(BETA, 'BETA ELETRICA INVENTADA', 'C2', 'PANO DE LIMPEZA INVENTADO', 100), prod(BETA, 'BETA ELETRICA INVENTADA', 'S1', 'PRODUTO DE NOTA SEM TIPO', 20, { grupo: 'sem_tipo' })],
    ligacoes: [{ cnpj: BETA, codigo: 'C2', unidade: 'UN', situacao: 'ligado', item_id: 'i2', fator: '1.000000', descricao: 'PANO DE LIMPEZA INVENTADO', ligado_em: '2026-12-08T15:00:00.123456+00:00', quem: 'PESSOA INVENTADA', item_codigo: '9005', item_nome: 'PANO DE LIMPEZA INVENTADO', item_unidade: 'UN', item_ativo: true }],
    linhas: vazio ? [] : [pedido(1, { situacao: 'fora', diferenca_pct: -9.41, valor_nota: 905.9, notas: [notaDoPedido(15311, { origem: 'manual', ligada_por: 'PESSOA INVENTADA', valor_nf: 905.9 })] }), pedido(2, { situacao: 'atencao', qtd_situacao: 'diferente', qtd_nota: 99, qtd_esperada: 1 }),
      pedido(4, { situacao: 'sem_nota', status_compra: 'Comprado', empresa: 'DETECH', fornecedor: 'BETA ELETRICA INVENTADA', tem_cadastro: false, nf_digitada: '88005', nf_numero: 88005, data_recebimento: null, diferenca_pct: null, valor_nota: null, notas: [] }), pedido(5, { diferenca_pct: 0.5 })],
    fretes: { tolerancia: 2, ligacoes: [], fretes: [{ id: 'fr1', status: 'Entregue', direcao: 'inbound', descricao: null, destino: 'Palhoca/SC', origem: null, transportadora: 'Transportes Inventados', numero_cte: null, data_coleta: '2026-12-11', data_entrega: null, criado_em: '2026-12-11T00:00:00Z', referente: 'PC-00101', valor: 200 }] },
  };
  const ler0 = b.ler, gravar0 = b.gravar, boom = { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
  b.ler = (url, r) => {
    const rpc = (/rpc\/([a-z_]+)/.exec(url) || [])[1];
    if (rpc && b.falha[rpc]) return boom;
    if (rpc === 'fiscal_entradas_cfops') return { body: Object.fromEntries(T.fiscal_entradas.map(n => [n.chave, [n.numero === 10 ? '5901' : '5102']])) };
    if (rpc === 'fiscal_produtos_das_notas') return { body: { produtos: E.produtos, ligacoes: E.ligacoes, pedidos: [] } };
    if (rpc === 'compras_conferencia') return { body: { tolerancia_pct: 2, ver_valores: true, linhas: E.linhas } };
    if (rpc === 'compras_notas_candidatas') return { body: { entrega: { numero_pedido: 'PC-00104', fornecedor: 'BETA ELETRICA INVENTADA', nf_digitada: '88005', nf_numero: 88005, valor_pedido: 1000 }, tolerancia_pct: 2, candidatas: [{ chave: 'K88005', numero: 88005, serie: 1, emissao_dia: '2026-12-11', emitente_nome: 'BETA ELETRICA INVENTADA', empresa: 'DETECH', valor_nf: 1000, pelo_numero: true, prova_do_fornecedor: true, diferenca_pct: 0, situacao_se_ligar: 'dentro', ja_ligada_em: [] }] } };
    if (rpc === 'compras_tolerancia_ler') return { body: { atual: { pct: 2, motivo: 'Valor de partida', em: '2026-12-09T14:00:00Z', por: 'PESSOA INVENTADA' }, historico: [], pode_alterar: true } };
    if (rpc === 'fiscal_cte_fretes_ler') return { body: E.fretes };
    return ler0(url, r);
  };
  b.gravar = (url, metodo, dados, cab) => {
    const r = gravar0(url, metodo, dados, cab), rpc = (/rpc\/([a-z_]+)/.exec(url) || [])[1], c = typeof dados === 'string' ? JSON.parse(dados || '{}') : dados || {};
    if (rpc && b.falha[rpc]) return { status: 400, body: { message: 'Outra pessoa mexeu antes. Leia de novo.', code: b.falha[rpc] === true ? 'P0001' : b.falha[rpc] } };
    if (rpc === 'fiscal_entrada_guardar') { for (const n of c.p_notas || []) T.fiscal_entradas.push(nota(n.numero, { chave: n.chave, empresa: n.empresa })); return { body: { novas: (c.p_notas || []).length, atualizadas: 0, repetidas: 0, eventos_novos: 0, eventos_repetidos: 0, eventos_sem_nota: 0, ligadas_auto: 0, recusadas: [] } }; }
    if (rpc === 'compras_notas_ligar_sozinhas') return { body: { ligadas: 0, ambiguas: 0, avaliadas: 1 } };
    if (rpc === 'emissor_marcar_trazidas') return { body: 2 };
    if (rpc === 'fiscal_entrada_classificar') { for (const x of c.p || c.p_linhas || []) T.fiscal_entradas_tipos.push({ chave: x.chave, tipo: x.tipo, detalhe: x.detalhe ?? null, itens: x.itens || {}, cfop_planilha: null, origem: 'pessoa', confirmado_em: '2026-12-26T12:00:00.000001+00:00', confirmado_por_id: null }); return { body: { gravadas: 1, ignoradas: 0 } }; }
    if (rpc === 'fiscal_entrada_fornecedor_ligar') { for (const n of T.fiscal_entradas) if (n.emitente_cnpj === c.p_cnpj) n.fornecedor_id = c.p_fornecedor_id; return { body: { fornecedor_id: c.p_fornecedor_id, fornecedor_nome: 'Beta Distribuidora', criado: false, cnpj_gravado: false, ligadas: 1, ja_ligadas_a_outro: 0 } }; }
    if (rpc === 'fiscal_entrada_fornecedor_desligar') { for (const n of T.fiscal_entradas) if (n.emitente_cnpj === c.p_cnpj) n.fornecedor_id = null; return { body: { desligadas: 1 } }; }
    if (rpc === 'fiscal_produto_ligar') { const p = c.p || c, i = E.ligacoes.findIndex(l => l.cnpj === p.cnpj && l.codigo === p.codigo); if (i >= 0) E.ligacoes.splice(i, 1); if (p.situacao !== 'desligado') E.ligacoes.push({ cnpj: p.cnpj, codigo: p.codigo, unidade: 'UN', situacao: p.situacao, item_id: p.item_id || null, fator: '1', descricao: p.descricao, ligado_em: '2026-12-26T12:00:00Z', quem: 'PESSOA INVENTADA', item_codigo: '9001', item_nome: 'RACK DE TETO INVENTADO PRETO', item_unidade: 'UN', item_ativo: true }); return { body: { situacao: 'ok' } }; }
    if (rpc === 'compras_nota_ligar') { const p = c.p, l = E.linhas.find(x => x.pedido_id === p.pedido_id); if (l) Object.assign(l, p.acao === 'ligar' ? { situacao: 'dentro', diferenca_pct: 0, valor_nota: 1000, notas: [notaDoPedido(88005, { chave: p.chave, origem: 'manual' })] } : { situacao: 'sem_nota', diferenca_pct: null, valor_nota: null, notas: [] }); return { body: { ok: true, acao: p.acao, avisos: [], situacao: 'dentro', diferenca_pct: 0, tolerancia_pct: 2 } }; }
    if (rpc === 'fiscal_cte_frete_gravar') { const p = c.p; E.fretes.ligacoes = p.acao === 'ligar' ? [{ chave: p.chave, frete_id: p.frete_id, ligado_em: '2026-12-26T12:00:00Z', por: 'PESSOA INVENTADA' }] : []; return { body: { ok: true } }; }
    if (/fiscal_entrada_pdf_anexar/.test(url)) return { body: { anexados: 1, repetidos: 0, sem_documento: [] } };
    return r;
  };
  return Object.assign(b, { E });
}
let auditado = null;
const simular = (url, r) => { auditado ??= criar({ muitos: 10 }); const x = auditado.ler(url, r); return x && { status: 200, ...x }; };   // para a auditoria de layout (DADOS=este arquivo)
module.exports = { ...base, criar, simular, xml, chaveDe, ALFA, BETA, TRANSP };
