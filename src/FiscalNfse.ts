// Regras PURAS da nota de serviço TOMADO (NFS-e) que chega (08/12/2026, "o que o sistema ainda não guarda... vamos desenvolver"; MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md).
// Só GUARDA e CONFERE: não cria conta a pagar. Sem importar nada, para o teste carregar direto no Node.
// O documento auxiliar do padrão nacional (DANFSe) traz TODOS os dados em lugar fixo, então o PDF sozinho basta; quando há XML, o XML manda.
// A empresa vem do próprio documento: o CNPJ do TOMADOR. Nota em que o prestador somos nós não é nota recebida e é recusada.

/** Um pedaço de texto do PDF com a distância da margem; o PDF chega aqui já separado em linhas, de cima para baixo. */
export type Pedaco = { x: number; s: string };

export type NfseLida = {
  origem: 'xml' | 'pdf'; arquivo: string; chave: string; numero: string; emissao: string; competencia: string; situacaoTexto: string; cancelada: boolean;
  prestDoc: string; prestNome: string; prestMunicipio: string; tomaDoc: string; tomaNome: string;
  codigoServico: string; localPrestacao: string; descricao: string; simples: string; issRetido: boolean | null;
  valorServico: number | null; desconto: number | null; retencaoISS: number | null; retencaoIRRF: number | null; retencaoINSS: number | null; retencaoSociais: number | null;
  totalRetencoes: number | null; valorLiquido: number | null; informacoes: string;
};

const soDigitos = (s: unknown): string => String(s ?? '').replace(/\D/g, '');
const semAcento = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** A chave nacional tem 50 dígitos: município (7), ambiente (1), tipo de inscrição (1), inscrição (14), número (13), ano e mês (4), código (9) e dígito (1). */
export function partesDaChaveNfse(chave: string) {
  const k = soDigitos(chave);
  if (k.length !== 50) return null;
  return { municipio: k.slice(0, 7), inscricao: k.slice(9, 23), numero: Number(k.slice(23, 36)), mes: `20${k.slice(36, 38)}-${k.slice(38, 40)}` };
}

export function chaveDeNfsePlausivel(chave: string): boolean {
  const p = partesDaChaveNfse(chave);
  if (!p) return false;
  const mes = Number(p.mes.slice(5));
  return /^\d{50}$/.test(chave) && mes >= 1 && mes <= 12 && p.numero > 0 && digitoDaNfseConfere(chave);
}

/** O último dígito é o módulo 11 (pesos de 2 a 9) dos 49 anteriores: conferido nas 65 notas de novembro. */
export function digitoDaNfseConfere(chave: string): boolean {
  let soma = 0, peso = 2;
  for (let i = 48; i >= 0; i--) { soma += Number(chave[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const r = soma % 11;
  return (r < 2 ? 0 : 11 - r) === Number(chave[49]);
}

/** Os pedaços de uma página do PDF (como a biblioteca entrega) agrupados em linhas, de cima para baixo e da esquerda para a direita. */
export function emLinhas(itens: { str?: string; transform?: number[] }[]): Pedaco[][] {
  const linhas: { y: number; itens: Pedaco[] }[] = [];
  for (const i of itens) {
    const s = String(i.str || '').trim();
    if (!s || !i.transform) continue;
    const x = i.transform[4], y = i.transform[5];
    let linha = linhas.find(l => Math.abs(l.y - y) < 2);
    if (!linha) linhas.push(linha = { y, itens: [] });
    linha.itens.push({ x, s });
  }
  return linhas.sort((a, b) => b.y - a.y).map(l => l.itens.sort((a, b) => a.x - b.x));
}

/** "R$ 1.234,56" vira 1234.56; "-" ou vazio vira nulo (ninguém informou), nunca zero. */
export function valorDoDanfse(s: string): number | null {
  const m = /^R\$\s*(-?[\d.]+,\d{2})$/.exec(String(s || '').trim());
  return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : null;
}
const diaBR = (s: string): string => { const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(String(s || '').trim()); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
const vazio = (s: string) => (s.trim() === '-' ? '' : s.trim());

export const ehDanfse = (linhas: Pedaco[][]): boolean => linhas.slice(0, 12).some(l => l.some(p => /DANFSe|Documento Auxiliar da NFS-e/i.test(p.s)));

const MARGEM_DA_COLUNA = 8;

/**
 * A folha é uma grade: o valor fica EMBAIXO do rótulo, na mesma coluna. A coluna vai do rótulo até o rótulo seguinte da mesma linha (há PDF que parte o CNPJ em dois pedaços),
 * e há PDF em que um valor sai um fio abaixo dos vizinhos: se a linha de baixo não tem NADA na coluna (campo sem informação vem como "-"), olha a seguinte.
 * `desde` evita pegar o rótulo repetido de outro quadro (prestador × tomador).
 */
function leitor(linhas: Pedaco[][]) {
  const achar = (rotulo: RegExp, desde = 0): { i: number; x: number; ate: number } | null => {
    for (let i = desde; i < linhas.length; i++) {
      const p = linhas[i].find(q => rotulo.test(semAcento(q.s)));
      if (p) return { i, x: p.x, ate: Math.min(...linhas[i].filter(q => q.x > p.x).map(q => q.x), Infinity) };
    }
    return null;
  };
  const naColuna = (linha: Pedaco[] | undefined, c: { x: number; ate: number }) =>
    (linha || []).filter(p => p.x >= c.x - MARGEM_DA_COLUNA && p.x < c.ate - MARGEM_DA_COLUNA).map(p => p.s.trim()).join(' ');
  const valor = (rotulo: RegExp, desde = 0): string => {
    const r = achar(rotulo, desde);
    return r ? vazio(naColuna(linhas[r.i + 1], r) || naColuna(linhas[r.i + 2], r)) : '';
  };
  /** várias linhas na mesma coluna (nome comprido quebra), até a linha em que `ate` aparece */
  const bloco = (rotulo: RegExp, ate: RegExp, desde = 0): string => {
    const r = achar(rotulo, desde);
    if (!r) return '';
    const partes: string[] = [];
    for (let i = r.i + 1; i < linhas.length && !linhas[i].some(p => ate.test(semAcento(p.s))); i++) { const t = naColuna(linhas[i], r); if (t) partes.push(t); }
    return vazio(partes.join(' '));
  };
  return { achar, valor, bloco };
}

/** Lê o documento auxiliar nacional. `null` quando o PDF não é um DANFSe ou não traz a chave. */
export function lerDanfse(arquivo: string, linhas: Pedaco[][]): NfseLida | null {
  if (!ehDanfse(linhas)) return null;
  const l = leitor(linhas);
  const chave = soDigitos(l.valor(/^chave de acesso da nfs-e$/));
  if (!chaveDeNfsePlausivel(chave)) return null;
  const prestador = l.achar(/^(prestador \/ fornecedor|emitente da nfs-e)$/)?.i ?? 0;
  const tomador = l.achar(/^(tomador \/ adquirente|tomador do servico)$/)?.i ?? linhas.length;
  const primeiro = (...rotulos: RegExp[]) => rotulos.map(r => l.valor(r)).find(Boolean) || '';
  const doc = (desde: number) => soDigitos(l.valor(/^cnpj \/ cpf \/ nif$/, desde));
  // o carimbo de cancelada é um texto solto no meio da folha, sozinho
  const carimbo = linhas.flat().find(p => /^(cancelada|substituida)$/.test(semAcento(p.s)));
  const retISS = semAcento(l.valor(/^retencao do issqn$/));
  const descricao: string[] = [];
  const inicio = l.achar(/^descricao do servico$/);
  if (inicio) for (let i = inicio.i + 1; i < linhas.length && !linhas[i].some(p => /^tributacao municipal/.test(semAcento(p.s))); i++) descricao.push(linhas[i].map(p => p.s.trim()).join(' '));
  const info: string[] = [];
  const compl = l.achar(/^informacoes complementares$/);
  if (compl) for (let i = compl.i + 1; i < linhas.length; i++) {
    const t = linhas[i].map(p => p.s.trim()).join(' ');
    if (/^(data cientificacao|totais aproximados|cancelada|substituida)/.test(semAcento(t))) { if (/^data cientificacao/.test(semAcento(t))) break; continue; }
    info.push(t);
  }
  return {
    origem: 'pdf', arquivo, chave,
    numero: l.valor(/^numero da nfs-e$/), emissao: diaBR(l.valor(/^data e hora da emissao da nfs-e$/)), competencia: diaBR(l.valor(/^competencia da nfs-e$/)),
    situacaoTexto: carimbo ? carimbo.s.trim() : l.valor(/^situacao da nfs-e$/), cancelada: !!carimbo,
    prestDoc: doc(prestador), prestNome: l.bloco(/^nome \/ nome empresarial$/, /^endereco$/, prestador), prestMunicipio: l.valor(/^municipio( \/ sigla uf)?$/, prestador),
    tomaDoc: doc(tomador), tomaNome: l.bloco(/^nome \/ nome empresarial$/, /^endereco$/, tomador),
    codigoServico: soDigitos(primeiro(/^codigo de tributacao nacional\/municipal$/, /^codigo de tributacao nacional$/).split(/[/-]/)[0]), localPrestacao: l.valor(/^local da prestacao/).replace(/\s*\/\s*-$/, ''),
    descricao: descricao.join(' ').trim(), simples: l.valor(/^simples nacional na data de competencia$/),
    issRetido: !retISS ? null : !/^nao retido/.test(retISS),
    valorServico: valorDoDanfse(primeiro(/^valor da operacao \/ servico$/, /^valor do servico$/)), desconto: valorDoDanfse(l.valor(/^desconto incondicionado$/)),
    retencaoISS: /^nao retido/.test(retISS) ? null : valorDoDanfse(l.valor(/^issqn apurado$/)),
    retencaoIRRF: valorDoDanfse(l.valor(/^irrf$/)), retencaoINSS: valorDoDanfse(primeiro(/^contribuicao previdenciaria - retida$/, /^cp$/)), retencaoSociais: valorDoDanfse(l.valor(/^contribuicoes sociais - retidas$/)),
    totalRetencoes: valorDoDanfse(l.valor(/^total das retencoes/)), valorLiquido: valorDoDanfse(l.valor(/^valor liquido da nfs-e$/)),
    informacoes: info.join(' ').trim(),
  };
}

// ── O lote solto na tela ──
export type EmpresaDoServico = { cnpj: string; codigo: string };
/** Uma nota do lote, já com tudo o que veio dela: o XML (se houver), os PDFs e o cancelamento (carimbo no PDF ou evento). */
export type ServicoDoLote = { chave: string; nota: NfseLida; xml: string; cancelada: boolean; arquivos: string[]; hashes: string[] };

/** Junta pela chave. O XML manda nos dados; o carimbo de cancelada de QUALQUER PDF e o evento de cancelamento valem sempre. */
export function juntarServicos(xmls: (NfseLida & { xml: string })[], pdfs: { hash: string; arquivo: string; nfse: NfseLida }[], eventos: { chave: string }[]): ServicoDoLote[] {
  const por = new Map<string, ServicoDoLote>();
  for (const x of xmls) if (!por.has(x.chave)) por.set(x.chave, { chave: x.chave, nota: x, xml: x.xml, cancelada: false, arquivos: [x.arquivo], hashes: [] });
  for (const p of pdfs) {
    let s = por.get(p.nfse.chave);
    if (!s) por.set(p.nfse.chave, s = { chave: p.nfse.chave, nota: p.nfse, xml: '', cancelada: false, arquivos: [p.arquivo], hashes: [] });
    if (!s.hashes.includes(p.hash)) s.hashes.push(p.hash);
    if (p.nfse.cancelada) s.cancelada = true;
  }
  const canceladas = new Set(eventos.map(e => e.chave));
  for (const s of por.values()) if (s.nota.cancelada || canceladas.has(s.chave)) s.cancelada = true;
  return [...por.values()];
}

export type AchadoDoServico = { regra: string; nivel: 'bloqueia' | 'alerta'; texto: string };
export const NOMES_DAS_REGRAS_DO_SERVICO: Record<string, string> = {
  S01: 'Chave de acesso inválida',
  S02: 'A nota não é para a ACN nem para a DETECH',
  S03: 'Faltam dados da nota',
  S04: 'Sem o valor do serviço',
  S05: 'Nota cancelada',
  S06: 'Com imposto retido',
  S07: 'Data de emissão no futuro',
};

const nossaPorDoc = (doc: string, empresas: EmpresaDoServico[]) => { const d = soDigitos(doc); return d.length === 14 ? empresas.find(e => soDigitos(e.cnpj) === d) : undefined; };
/** A dona é quem TOMOU o serviço. */
export const empresaDoServico = (n: { tomaDoc: string }, empresas: EmpresaDoServico[]): string | null => nossaPorDoc(n.tomaDoc, empresas)?.codigo || null;

export const temRetencao = (v: { valorServico?: number | null; desconto?: number | null; totalRetencoes?: number | null; retencaoISS?: number | null; retencaoIRRF?: number | null; retencaoINSS?: number | null; retencaoSociais?: number | null }): boolean =>
  [v.totalRetencoes, v.retencaoISS, v.retencaoIRRF, v.retencaoINSS, v.retencaoSociais].some(x => Number(x) > 0);

export function conferirServico(s: ServicoDoLote, empresas: EmpresaDoServico[], hoje: string): AchadoDoServico[] {
  const a: AchadoDoServico[] = [];
  const ach = (regra: string, nivel: AchadoDoServico['nivel'], texto: string) => a.push({ regra, nivel, texto });
  const n = s.nota;
  if (!chaveDeNfsePlausivel(n.chave)) ach('S01', 'bloqueia', 'A chave não tem 50 dígitos ou o dígito verificador não confere.');
  if (!empresaDoServico(n, empresas)) {
    ach('S02', 'bloqueia', nossaPorDoc(n.prestDoc, empresas) ? 'Esta é uma nota que NÓS emitimos, não uma que recebemos.' : `Quem tomou o serviço é ${n.tomaNome || soDigitos(n.tomaDoc) || 'outra empresa'}, não uma das nossas.`);
  }
  const doc = soDigitos(n.prestDoc);
  const faltam = [!Number(soDigitos(n.numero)) && 'o número', !n.prestNome.trim() && 'o nome de quem prestou', doc.length !== 11 && doc.length !== 14 && 'o CPF ou CNPJ de quem prestou'].filter(Boolean);
  if (faltam.length) ach('S03', 'bloqueia', `Não foi possível ler ${faltam.join(', ')}.`);
  if (n.valorServico == null || n.valorServico <= 0) ach('S04', 'alerta', 'Não foi possível ler o valor do serviço.');
  if (s.cancelada) ach('S05', 'alerta', 'É guardada como cancelada: não pague.');
  if (temRetencao(n)) ach('S06', 'alerta', 'Há imposto retido: o que se paga a quem prestou é o valor líquido.');
  if (n.emissao && hoje && n.emissao > hoje) ach('S07', 'alerta', `A data de emissão (${n.emissao}) é depois de hoje.`);
  return a;
}

/** O que vai ao banco. `null` quando não pode ser guardada. */
export function registroDoServico(s: ServicoDoLote, empresas: EmpresaDoServico[], achados: AchadoDoServico[]) {
  const n = s.nota;
  if (achados.some(x => x.nivel === 'bloqueia') || !empresaDoServico(n, empresas)) return null;
  return {
    chave: n.chave, origem: s.xml ? 'xml' : 'pdf', numero: soDigitos(n.numero), tomador_doc: soDigitos(n.tomaDoc), prestador_doc: soDigitos(n.prestDoc), prestador_nome: n.prestNome.trim(),
    prestador_municipio: n.prestMunicipio || null, emissao_dia: n.emissao || null, competencia: n.competencia || null, codigo_servico: n.codigoServico || null,
    local_prestacao: n.localPrestacao || null, simples: n.simples || null, iss_retido: n.issRetido, cancelada: s.cancelada, regras: [...new Set(achados.map(x => x.regra))], arquivo: n.arquivo || null,
    valores: {
      valor_servico: n.valorServico, desconto: n.desconto, ret_iss: n.retencaoISS, ret_irrf: n.retencaoIRRF, ret_inss: n.retencaoINSS, ret_sociais: n.retencaoSociais,
      total_retencoes: n.totalRetencoes, valor_liquido: n.valorLiquido, descricao: n.descricao || null, informacoes: n.informacoes || null,
    },
    xml: s.xml || null,
  };
}

// ── A lista guardada ──
export type LinhaDoServico = { chave: string; numero: number; emissao_dia: string | null; empresa: string; prestador_doc: string; prestador_nome: string; cancelada: boolean };
export type ValoresDoServico = { valor_servico: number | null; total_retencoes: number | null; ret_iss: number | null; ret_irrf: number | null; ret_inss: number | null; ret_sociais: number | null; valor_liquido: number | null };

export const retidoDe = (v: ValoresDoServico | undefined): number => {
  if (!v) return 0;
  const total = Number(v.total_retencoes) || 0;
  return total || [v.ret_iss, v.ret_irrf, v.ret_inss, v.ret_sociais].reduce((s: number, x) => s + (Number(x) || 0), 0);
};

export type FiltroDoServico = { busca: string; empresa: string; de: string; ate: string; situacao: 'todas' | 'validas' | 'canceladas' | 'retencao' };
export const FILTRO_VAZIO_DO_SERVICO: FiltroDoServico = { busca: '', empresa: 'todas', de: '', ate: '', situacao: 'todas' };

export function filtrarServicos<L extends LinhaDoServico>(linhas: L[], f: FiltroDoServico, valores: Map<string, ValoresDoServico>): L[] {
  const busca = semAcento(f.busca); const digitos = soDigitos(f.busca);
  return linhas.filter(l => {
    if (f.empresa !== 'todas' && l.empresa !== f.empresa) return false;
    if (f.de && (!l.emissao_dia || l.emissao_dia < f.de)) return false;
    if (f.ate && (!l.emissao_dia || l.emissao_dia > f.ate)) return false;
    if (f.situacao === 'validas' && l.cancelada) return false;
    if (f.situacao === 'canceladas' && !l.cancelada) return false;
    if (f.situacao === 'retencao' && !(retidoDe(valores.get(l.chave)) > 0)) return false;
    if (!busca) return true;
    if (digitos && (String(l.numero) === digitos || (digitos.length >= 4 && (l.prestador_doc.includes(digitos) || l.chave.includes(digitos))))) return true;
    return semAcento(l.prestador_nome).includes(busca);
  });
}

/**
 * Somas em centavos, sem as canceladas. Serviço de uma das nossas empresas para a outra não entra no total das duas juntas (regra "uma operação, dois CNPJ").
 * `valores` nulo (não vê valores) = totais nulos.
 */
export function resumoDosServicos(linhas: LinhaDoServico[], valores: Map<string, ValoresDoServico> | null, empresas: EmpresaDoServico[], filtroEmpresa: string) {
  let servico = 0, retido = 0, liquido = 0, semValor = 0, canceladas = 0, entreNos = 0;
  for (const l of linhas) {
    if (l.cancelada) { canceladas++; continue; }
    if (filtroEmpresa === 'todas' && nossaPorDoc(l.prestador_doc, empresas)) { entreNos++; continue; }
    if (!valores) continue;
    const v = valores.get(l.chave);
    if (v?.valor_servico == null) { semValor++; continue; }
    const centavos = (x: number | null | undefined) => Math.round((Number(x) || 0) * 100);
    servico += centavos(v.valor_servico); retido += centavos(retidoDe(v)); liquido += centavos(v.valor_liquido ?? v.valor_servico);
  }
  return { notas: linhas.length, canceladas, semValor, entreNos, servico: valores ? servico / 100 : null, retido: valores ? retido / 100 : null, liquido: valores ? liquido / 100 : null };
}

