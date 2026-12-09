// Notas de serviço INVENTADAS para os testes (08/12/2026): a folha nos dois modelos nacionais (v2.0 e v1.0), o XML e o XML de cancelamento. Nenhum dado real.
export const ACN = '73628307000105', DETECH = '33785289000150', PRESTADOR = '00000000000191', FORA = '05481897000136';

const dv = (b) => { let s = 0, p = 2; for (let i = 48; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
export const chaveNfse = (cnpj, numero, mes = '2611') => { const b = '4211900' + '2' + '2' + cnpj.padStart(14, '0') + String(numero).padStart(13, '0') + mes + '123456789'; return b + dv(b); };

const cnpjBR = (c) => (c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : `${c.slice(0, 3)}.${c.slice(3, 6)}.${c.slice(6, 9)}-${c.slice(9)}`);
const moeda = (v) => (v == null ? '-' : `R$ ${v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`);

const PADRAO = {
  numero: 15, emissao: '05/11/2026', toma: ACN, tomaNome: 'ACN COMERCIO INVENTADO LTDA', prest: PRESTADOR, prestNome: 'OFICINA INVENTADA LTDA',
  valor: 1234.5, liquido: null, iss: null, descricao: ['Serviço de pintura de peças', 'conforme pedido inventado.'], cancelada: false, nomeQuebrado: false,
};

/** As linhas do documento auxiliar v2.0, como o leitor de PDF as entrega: [[{x, s}]]. `partido` imita o PDF que quebra o CNPJ; `abaixo` o valor que sai um fio abaixo. */
export function folhaV2(o = {}) {
  const d = { ...PADRAO, ...o };
  const chave = d.chave || chaveNfse(d.prest, d.numero);
  const liquido = d.liquido ?? d.valor;
  const L = (...pares) => pares.map(([x, s]) => ({ x, s }));
  const doc = cnpjBR(d.prest);
  const linhaDoPrestador = d.partido ? [L([156, doc.slice(0, -2)], [235, doc.slice(-2)], [301, '-'], [446, '(48) 0000-0000'])]
    : d.abaixo ? [L([301, '-'], [446, '(48) 0000-0000']), L([156, doc])]
      : [L([156, doc], [301, '-'], [446, '-'])];
  return [
    L([270, 'DANFSe v2.0'], [446, 'Ambiente Gerador: 2']), L([234, 'Documento Auxiliar da NFS-e']),
    L([12, 'CHAVE DE ACESSO DA NFS-e']), L([12, chave]),
    L([12, 'NÚMERO DA NFS-e'], [156, 'COMPETÊNCIA DA NFS-e'], [301, 'DATA E HORA DA EMISSÃO DA NFS-e']), L([12, String(d.numero)], [156, d.emissao], [301, `${d.emissao} 10:00:00`]),
    L([12, 'EMITENTE DA NFS-e'], [156, 'SITUAÇÃO DA NFS-e'], [301, 'FINALIDADE']), L([12, 'Prestador'], [156, 'NFS-e Gerada'], [301, '-']),
    L([12, 'PRESTADOR / FORNECEDOR'], [156, 'CNPJ / CPF / NIF'], [301, 'Indicador Municipal (Inscrição)'], [446, 'Telefone']), ...linhaDoPrestador,
    L([12, 'Nome / Nome Empresarial'], [301, 'Município / Sigla UF'], [446, 'Código IBGE / CEP']), L([12, d.prestNome], [301, 'Palhoça / SC'], [446, '42.11900 / 88.000-000']),
    L([12, 'Endereço'], [301, 'E-mail']), L([12, 'RUA INVENTADA, 1'], [301, '-']),
    L([12, 'Simples Nacional na Data de Competência'], [156, 'Regime de Apuração Tributária pelo SN']), L([12, 'Optante - Microempreendedor Individua...'], [156, '-']),
    L([12, 'TOMADOR / ADQUIRENTE'], [156, 'CNPJ / CPF / NIF'], [301, 'Indicador Municipal (Inscrição)'], [446, 'Telefone']), L([156, cnpjBR(d.toma)], [301, '-'], [446, '-']),
    L([12, 'Nome / Nome Empresarial'], [301, 'Município / Sigla UF'], [446, 'Código IBGE / CEP']), L([12, d.tomaNome], [301, 'Palhoça / SC'], [446, '42.11900 / 88.000-000']),
    ...(d.nomeQuebrado ? [L([12, 'SEGUNDA LINHA DO NOME'])] : []),
    L([12, 'Endereço'], [301, 'E-mail']), L([12, 'RUA DO TOMADOR, 2'], [301, '-']),
    L([12, 'SERVIÇO PRESTADO'], [156, 'Código de Tributação Nacional/Municipal'], [301, 'Código da NBS'], [446, 'Local da Prestação / Sigla UF / País']), L([156, '14.12.01 / -'], [301, '-'], [446, 'Palhoça / SC / -']),
    L([12, 'Funilaria e lanternagem.']), L([12, 'Descrição do Serviço']), ...d.descricao.map(t => L([12, t])),
    L([12, 'TRIBUTAÇÃO MUNICIPAL (ISSQN)'], [156, 'Tipo de Tributação do ISSQN']), L([156, 'Operação Tributável']),
    L([12, 'BC ISSQN'], [156, 'Alíquota Aplicada'], [301, 'Retenção do ISSQN'], [446, 'ISSQN Apurado']), L([12, '-'], [156, '-'], [301, d.iss ? 'Retido pelo Tomador' : 'Não Retido'], [446, moeda(d.iss)]),
    L([12, 'TRIBUTAÇÃO FEDERAL (EXCETO CBS)'], [156, 'IRRF'], [301, 'Contribuição Previdenciária - Retida'], [446, 'Contribuições Sociais - Retidas']), L([156, moeda(d.irrf)], [301, moeda(d.inss)], [446, moeda(d.sociais)]),
    L([12, 'VALOR TOTAL DA NFS-e'], [156, 'VALOR DA OPERAÇÃO / SERVIÇO'], [301, 'Desconto Incondicionado'], [446, 'Desconto Condicionado']), L([156, moeda(d.valor)], [301, '-'], [446, '-']),
    L([12, 'Total das Retenções (ISSQN / Federais)'], [156, 'VALOR LÍQUIDO DA NFS-e'], [301, 'Total do IBS/CBS']), L([12, moeda(d.iss)], [156, moeda(liquido)], [301, 'R$ 0,00']),
    L([12, 'INFORMAÇÕES COMPLEMENTARES']), L([12, 'Inf. Cont.: veículo inventado']), L([12, 'Totais aproximados dos Tributos cfe. Lei n° 12.741/2012: Federais: -']),
    ...(d.cancelada ? [L([159, 'CANCELADA'])] : []),
    L([13, 'DATA CIENTIFICAÇÃO:'], [157, 'IDENTIFICAÇÃO E ASSINATURA']), L([302, `${d.numero} / ${chave}`]),
  ];
}

/** O modelo antigo (v1.0), com outros rótulos para os mesmos campos. */
export function folhaV1(o = {}) {
  const d = { ...PADRAO, ...o };
  const chave = d.chave || chaveNfse(d.prest, d.numero);
  const L = (...pares) => pares.map(([x, s]) => ({ x, s }));
  return [
    L([223, 'DANFSe v1.0']), L([190, 'Documento Auxiliar da NFS-e']),
    L([14, 'Chave de Acesso da NFS-e']), L([14, chave]),
    L([14, 'Número da NFS-e'], [156, 'Competência da NFS-e'], [298, 'Data e Hora da emissão da NFS-e']), L([14, String(d.numero)], [156, d.emissao], [298, `${d.emissao} 20:00:00`]),
    L([14, 'EMITENTE DA NFS-e'], [156, 'CNPJ / CPF / NIF'], [298, 'Inscrição Municipal'], [439, 'Telefone']), L([14, 'Prestador do Serviço'], [156, cnpjBR(d.prest)], [298, '-'], [439, '-']),
    L([14, 'Nome / Nome Empresarial'], [298, 'E-mail']), L([14, d.prestNome], [298, 'x@exemplo.invalid']),
    L([14, 'Endereço'], [298, 'Município'], [439, 'CEP']), L([14, 'RUA INVENTADA, 1'], [298, 'Palhoça - SC'], [439, '88000-000']),
    L([14, 'Simples Nacional na Data de Competência']), L([14, 'Optante - Microempreendedor Individual (MEI)']),
    L([14, 'TOMADOR DO SERVIÇO'], [156, 'CNPJ / CPF / NIF'], [298, 'Inscrição Municipal'], [439, 'Telefone']), L([156, cnpjBR(d.toma)], [298, '-'], [439, '-']),
    L([14, 'Nome / Nome Empresarial'], [298, 'E-mail']), L([14, d.tomaNome], [298, '-']),
    L([14, 'Endereço'], [298, 'Município'], [439, 'CEP']), L([14, 'RUA DO TOMADOR, 2'], [298, 'Palhoça - SC'], [439, '88000-000']),
    L([14, 'Código de Tributação Nacional'], [156, 'Código de Tributação Municipal'], [298, 'Local da Prestação'], [439, 'País da Prestação']), L([14, '16.02.01 - Outros serviços de'], [156, '-'], [298, 'Palhoça - SC'], [439, '-']),
    L([14, 'Descrição do Serviço']), L([14, 'SERVIÇO DE ENTREGA INVENTADO']),
    L([14, 'TRIBUTAÇÃO MUNICIPAL']), L([14, 'Valor do Serviço'], [156, 'Desconto Incondicionado'], [298, 'Total Deduções/Reduções']), L([14, moeda(d.valor)], [156, '-'], [298, '-']),
    L([14, 'BC ISSQN'], [156, 'Alíquota Aplicada'], [298, 'Retenção do ISSQN'], [439, 'ISSQN Apurado']), L([14, '-'], [156, '-'], [298, 'Não Retido'], [439, '-']),
    L([14, 'IRRF'], [156, 'CP'], [298, 'CSLL']), L([14, '-'], [156, moeda(d.inss)], [298, '-']),
    L([14, 'VALOR TOTAL DA NFS-E']), L([14, 'Valor do Serviço'], [156, 'Desconto Condicionado']), L([14, moeda(d.valor)], [156, 'R$']),
    L([14, 'IRRF, CP,CSLL - Retidos'], [439, 'Valor Líquido da NFS-e']), L([14, 'R$ 0,00'], [439, moeda(d.liquido ?? d.valor)]),
  ];
}

export function xmlNfse(o = {}) {
  const d = { numero: 15, toma: ACN, prest: PRESTADOR, valor: '1234.50', retido: '1', ...o };
  const chave = d.chave || chaveNfse(d.prest, d.numero);
  return `<?xml version="1.0" encoding="utf-8"?><NFSe versao="1.01" xmlns="http://www.sped.fazenda.gov.br/nfse"><infNFSe Id="NFS${chave}"><xLocEmi>Palhoça</xLocEmi><xLocPrestacao>Palhoça</xLocPrestacao><nNFSe>${d.numero}</nNFSe><cStat>100</cStat><dhProc>2026-11-05T10:00:00-03:00</dhProc>`
    + `<emit><CNPJ>${d.prest}</CNPJ><xNome>OFICINA INVENTADA LTDA</xNome><enderNac><UF>SC</UF></enderNac></emit>`
    + `<valores>${d.retido !== '1' ? '<vISSQN>30.00</vISSQN><vTotalRet>30.00</vTotalRet>' : '<vISSQN>30.00</vISSQN>'}<vLiq>${d.retido !== '1' ? '1204.50' : d.valor}</vLiq></valores>`
    + `<DPS versao="1.01"><infDPS Id="DPS1"><dhEmi>2026-11-05T09:59:00-03:00</dhEmi><dCompet>2026-11-04</dCompet><prest><CNPJ>${d.prest}</CNPJ><regTrib><opSimpNac>3</opSimpNac></regTrib></prest>`
    + `<toma><CNPJ>${d.toma}</CNPJ><xNome>ACN COMERCIO INVENTADO LTDA</xNome></toma><serv><cServ><cTribNac>141201</cTribNac><xDescServ>Pintura &amp;amp; solda inventadas</xDescServ></cServ><infoCompl><xInfComp>veículo inventado</xInfComp></infoCompl></serv>`
    + `<valores><vServPrest><vServ>${d.valor}</vServ></vServPrest><trib><tribMun><tribISSQN>1</tribISSQN><tpRetISSQN>${d.retido}</tpRetISSQN></tribMun></trib></valores></infDPS></DPS></infNFSe></NFSe>`;
}

export const xmlCancelamento = (chave, evento = 'e101101') => `<?xml version="1.0"?><evento xmlns="http://www.sped.fazenda.gov.br/nfse"><infEvento Id="EVT1"><pedRegEvento><infPedReg Id="PRE1"><chNFSe>${chave}</chNFSe><${evento}><xDesc>Cancelamento de NFS-e</xDesc><xMotivo>emitida com erro</xMotivo></${evento}></infPedReg></pedRegEvento></infEvento></evento>`;

/** Um PDF de verdade, mínimo, com os pedaços nas posições dadas: para o teste de tela soltar uma nota inventada. */
export function pdfDasLinhas(linhas) {
  const texto = (t) => [...t].map(c => { const n = c.charCodeAt(0); return c === '\\' || c === '(' || c === ')' ? '\\' + c : n > 126 ? '\\' + (n < 256 ? n : 63).toString(8).padStart(3, '0') : c; }).join('');
  let corpo = '';
  linhas.forEach((l, i) => { for (const p of l) corpo += `BT /F1 5 Tf ${p.x} ${820 - i * 10} Td (${texto(p.s)}) Tj ET\n`; });
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 840] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', `<< /Length ${corpo.length} >>\nstream\n${corpo}endstream`];
  let pdf = '%PDF-1.4\n'; const posicoes = [];
  objs.forEach((o, i) => { posicoes.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${posicoes.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}
