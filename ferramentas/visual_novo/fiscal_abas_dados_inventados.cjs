// Dados INVENTADOS das outras abas do Fiscal (Notas emitidas, Veículos, Cadastros fiscais, Conferidor e Estoque por empresa) para os testes do visual novo (etapa 21, segunda fatia).
// Parte do banco de mentira do Faturamento (fiscal_dados_inventados.cjs) e acrescenta as tabelas e as funções destas abas.
const base = require('./fiscal_dados_inventados.cjs');
const ACN = '11222333000181', DETECH = '22333444000172', U = n => `ffffffff-0000-4000-8000-00000000${String(n).padStart(4, '0')}`;
const dv = b => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, serie, numero) => { const b = '422611' + cnpj + '55' + String(serie).padStart(3, '0') + String(numero).padStart(9, '0') + '112345678'; return b + dv(b); };
function xml({ cnpj = ACN, serie = 3, numero = 100, idDest = '1', cfop = '5102' } = {}) {
  const chave = chaveDe(cnpj, serie, numero);
  const det = n => `<det nItem="${n}"><prod><cProd>P${n}</cProd><xProd>Item ${n}</xProd><NCM>85258929</NCM><CFOP>${cfop}</CFOP><vProd>100.00</vProd></prod><imposto><ICMS><ICMS00><orig>0</orig><CST>00</CST><pICMS>17</pICMS></ICMS00></ICMS></imposto></det>`;
  return `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${chave}" versao="4.00"><ide><mod>55</mod><serie>${serie}</serie><nNF>${numero}</nNF><dhEmi>2026-11-20T10:00:00-03:00</dhEmi><natOp>VENDA INVENTADA</natOp><idDest>${idDest}</idDest><indFinal>0</indFinal><finNFe>1</finNFe></ide><emit><CNPJ>${cnpj}</CNPJ><xNome>EMPRESA INVENTADA</xNome><enderEmit><UF>SC</UF></enderEmit><CRT>3</CRT></emit><dest><CNPJ>05481897000136</CNPJ><xNome>CLIENTE DA NOTA</xNome><enderDest><UF>${idDest === '2' ? 'PR' : 'SC'}</UF></enderDest><indIEDest>9</indIEDest></dest>${det(1)}${det(2)}<total><ICMSTot><vNF>200.00</vNF></ICMSTot></total></infNFe></NFe><protNFe><infProt><chNFe>${chave}</chNFe><cStat>100</cStat><nProt>1</nProt></infProt></protNFe></nfeProc>`;
}
const nota = (cnpj, serie, numero, x = {}) => ({ id: U(numero), chave: chaveDe(cnpj, serie, numero), emitente_cnpj: cnpj, emitente_nome: 'EMPRESA INVENTADA', modelo: '55', serie, numero, emissao_dia: '2026-11-20', destinatario_doc: '05481897000136', destinatario_nome: 'CLIENTE DA NOTA', destinatario_uf: 'SC', natureza: 'VENDA INVENTADA', fin_nfe: '1', autorizada: true, cstat: '100', qtd_itens: 2, bloqueios: 0, alertas: 0, regras: [], arquivo: 'inventado.xml', ...x });
const CH = n => '9BWZZZ377VT00000' + n;
const remessa = (n, numero, emitente, x = {}) => ({ chave: chaveDe('11111111000111', 1, numero), chassi: CH(n), numero: String(numero), serie: '1', dia: '2026-11-10', emitente, emitente_cnpj: '11111111000111', empresa: 'ACN', autorizada: true, tipo_classificado: null, cfops: ['5901'], cancelada: false, ...x });
const opV = (id, opl, chassi, x = {}) => ({ id, opl, chassi, cliente: 'PREFEITURA INVENTADA', status: 'Em Producao', fluxo: 'adaptacao_matriz', empresa: 'ACN', numero_nf: '', ...x });
const mov = (n, tipo, quantidade, empresa, x = {}) => ({ id: U(900 + n), item_id: U(800), item_codigo: '77', item_nome: 'CABO INVENTADO', tipo, motivo: tipo === 'entrada' ? 'compra_recebida' : 'kiting', quantidade, saldo_anterior: 0, saldo_depois: 0, empresa, vinculo_id: null, vinculo_descricao: tipo === 'saida' ? 'OP D9002.2612' : null, criado_em: `2026-12-0${n}T12:00:00Z`, ...x });

function criar({ muitos = 0 } = {}) {
  const b = base.criar(), T = b.T, V = n => 'v' + n;
  T.oples.push({ id: U(1), opl: 'A9910.2612', numero_nf: '100', faturamento_empresa: 'ACN', data_emissao_nf: null, cliente_id: U(301), status_geral: 'Faturado' }, { id: U(2), opl: 'A9911.2612', numero_nf: '555', faturamento_empresa: 'ACN', data_emissao_nf: null, cliente_id: U(301), status_geral: 'Faturado' });
  for (const o of T.oples) { o.cliente_id ??= null; o.numero_nf ??= ''; }
  Object.assign(T, {
    fiscal_notas: [nota(ACN, 3, 100), nota(ACN, 3, 102, { bloqueios: 1, regras: ['cfop_destino'], destinatario_nome: 'CLIENTE DE OUTRO ESTADO', destinatario_uf: 'PR' }), nota(DETECH, 1, 1679, { autorizada: null, cstat: '', alertas: 2 }), nota(ACN, 3, 105),
      ...Array.from({ length: muitos }, (_, i) => nota(ACN, 4, 2000 + i, { destinatario_nome: 'ZZ MUITOS ' + i }))],
    fiscal_eventos: [{ id: U(51), chave: chaveDe(ACN, 3, 105), tp_evento: '110111', sequencia: 1, data_dia: '2026-11-21', texto: 'Erro de digitação', cstat: '135', arquivo: 'e.xml' }],
    fiscal_inutilizacoes: [{ id: U(52), cnpj: ACN, serie: 3, modelo: '55', de: 103, ate: 103, ano: '26', cstat: '102', arquivo: 'i.xml' }],
    fiscal_arquivos: [{ id: U(53), ref: chaveDe(ACN, 3, 102), xml: xml({ numero: 102, idDest: '2' }) }, { id: U(54), ref: chaveDe(ACN, 3, 100), xml: xml({ numero: 100 }) }],
    fiscal_emitentes: [{ id: U(61), codigo: 'ACN', razao_social: 'ACN INVENTADA LTDA', cnpj: ACN, inscricao_estadual: '255123456', crt: 3, inscricao_municipal: '123', cnae: '2710401', cep: '88132000', logradouro: 'RUA A', numero: '1', bairro: 'CENTRO', cidade: 'PALHOCA', uf: 'SC', codigo_ibge: '4211900', telefone: '(48) 3000-0000', email_fiscal: 'fiscal@inventada.invalid', serie_nfe: 3, ativo: true }, { id: U(62), codigo: 'DETECH', razao_social: 'DETECH INVENTADA', cnpj: DETECH, inscricao_estadual: null, crt: 1, serie_nfe: 1, ativo: true }],
    fiscal_transportadoras: [{ id: U(71), nome: 'RAPIDO INVENTADO', razao_social: 'RAPIDO INVENTADO LTDA', documento: '05481897000136', inscricao_estadual: '99', rntrc: '123', cidade: 'PALHOCA', uf: 'SC', telefone: '(48) 3111-1111', email: 'x@y.invalid', ativo: true }, { id: U(72), nome: 'SEM CNPJ INVENTADA', documento: null, ativo: true }, { id: U(73), nome: 'PARADA INVENTADA', documento: null, ativo: false }],
    clientes: [{ id: U(301), nome: 'PREFEITURA INVENTADA', tipo: 'PJ', documento: '11222333000181', cidade: 'Palhoca', estado: 'SC' }, { id: U(302), nome: 'CLIENTE COMPLETO', tipo: 'PF', documento: '52998224725', cidade: 'Biguacu', estado: 'SC' }, { id: U(303), nome: 'GEMEO', tipo: 'PJ', documento: null }, { id: U(304), nome: 'GEMEO', tipo: 'PJ', documento: null },
      ...Array.from({ length: muitos }, (_, i) => ({ id: U(5000 + i), nome: 'ZZ CLIENTE ' + i, tipo: 'PJ', documento: null, cidade: 'A', estado: 'SC' }))],
    fiscal_clientes: [{ id: U(81), cliente_id: U(302), indicador_ie: 'nao_contribuinte', tipo_orgao: 'nenhum', retem_ir: false, codigo_ibge: '4202305' }],
    cadastro_itens: [{ id: U(401), codigo: '225', nome: 'SINALIZADOR INVENTADO', unidade: 'un', ncm: '85122011', ipi_pct: 0, ativo: true }, { id: U(402), codigo: '305', nome: 'PARAFUSO INVENTADO', unidade: 'un', ncm: null, ipi_pct: 5, ativo: true }, { id: U(403), codigo: '9', nome: 'ITEM COMPLETO', unidade: 'un', ncm: '73181500', ipi_pct: 0, ativo: true },
      ...Array.from({ length: muitos }, (_, i) => ({ id: U(6000 + i), codigo: 'Z' + i, nome: 'ZZ ITEM ' + i, unidade: 'un', ncm: null, ipi_pct: 0, ativo: true }))],
    fiscal_itens: [{ id: U(91), item_id: U(403), origem_fiscal: 0, monofasico: false, cest_nao_se_aplica: true, cest: null, enquadramento_ipi: null }],
    fiscal_regras_versoes: [{ id: V(1), numero: 1, titulo: 'Versão 1 (rascunho)', situacao: 'rascunho', baseada_em: null, ultimo_editor_id: 'u-outro', atualizada_em: '2026-11-27T10:00:00Z', criada_em: '2026-11-27T10:00:00Z' }],
    fiscal_regras: [{ id: 'r1', versao_id: V(1), rotulo: 'Venda interna inventada', destino: 'dentro_uf', cfop: '5102', cst_csosn: '00', aliquota_icms_pct: '12.00', confirmada: true, fonte: 'parecer inventado' }, { id: 'r2', versao_id: V(1), rotulo: 'Venda interestadual inventada', destino: 'fora_uf', cfop: '6102', cst_csosn: '00', confirmada: false }],
    emissor_empresas: [{ empresa: 'ACN', emissao_teste: true, atualizado_em: '2026-12-23T10:00:00+00:00' }, { empresa: 'DETECH', emissao_teste: false, atualizado_em: '2026-12-23T10:00:00+00:00' }],
    fiscal_emissoes: [{ id: 'e1', empresa: 'ACN', ref: 'ACN-1', descricao: 'teste inventado', situacao: 'rejeitada', mensagem: 'natureza_operacao: campo obrigatório', pedida_em: '2026-12-23T10:00:00Z', tentativas_envio: 1, tentativas_consulta: 2 }],
    fiscal_emissoes_valores: [{ emissao_id: 'e1', payload: { natureza_operacao: 'X' }, resposta: null }],
    estoque_movimentos: [mov(1, 'entrada', 10, 'ACN'), mov(2, 'saida', 4, 'DETECH'), mov(3, 'entrada', 1, null, { item_id: U(801), item_nome: 'SEM DONO INVENTADO', item_codigo: '78' })],
  });
  T.fiscal_notas_valores = T.fiscal_notas.map(n => ({ chave: n.chave, valor_nf: '200.00' }));
  const veiculos = { entradas: [remessa(1, 101, 'CONCESSIONARIA ALFA'), remessa(2, 202, 'CONCESSIONARIA BETA', { emitente_cnpj: '22222222000122' }), remessa(3, 303, 'CONCESSIONARIA ALFA')], emitidas: [{ chave: chaveDe(ACN, 4, 900), numero: '900', serie: '4', dia: '2026-12-01', empresa: 'ACN', destinatario: 'ALFA', autorizada: true, chassis: [CH(3)], refs: [chaveDe('11111111000111', 1, 303)], cfops: ['5902'], cancelada: false }], registros: [],
    ops: [opV('o1', 'A9999.2612', CH(1), { status: 'Faturado', numero_nf: '555' }), opV('o3', 'A9997.2612', CH(3)), opV('o4', 'A9996.2612', CH(4))] };
  const ler0 = b.ler, gravar0 = b.gravar;
  b.ler = (url, r) => {
    if (/rpc\/fiscal_veiculos_ler/.test(url)) return b.falha.veiculos ? { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } } : { body: veiculos };
    if (/rpc\/fiscal_custo_das_entradas/.test(url)) return { body: { pode_ler: true, ver_valores: true, linhas: [] } };
    if (/rpc\/fiscal_custo_aplicacoes_do_item/.test(url)) return { body: { pode_ler: true, ver_valores: true, linhas: [] } };
    return ler0(url, r);
  };
  b.gravar = (url, metodo, dados, cab) => {
    const r = gravar0(url, metodo, dados, cab);
    if (/rpc\/fiscal_veiculo_/.test(url)) return { body: { id: 'novo', ja_existia: false, ok: true } };
    if (/rpc\/fiscal_guardar/.test(url)) return b.falha.guardar ? { status: 400, body: { message: 'canceling statement due to statement timeout', code: '57014' } } : { body: { novas: 1, atualizadas: 0, repetidas: 1, eventos_novos: 0, eventos_repetidos: 0, inutilizacoes_novas: 0, inutilizacoes_repetidas: 0 } };
    return r;
  };
  return { ...b, veiculos };
}
let auditado = null;
const simular = (url, r) => { auditado ??= criar({ muitos: 10 }); const x = auditado.ler(url, r); return x && { status: 200, ...x }; };   // para a auditoria de layout (DADOS=este arquivo)
module.exports = { ...base, criar, simular, U, CH, chaveDe, xml, ACN };
