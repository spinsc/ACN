// Regras PURAS do PDF de documento que chega (08/12/2026: "o que tiver o pdf e xml, lança os dois e guarda das duas formas, caso contrário, lança e guarda o que tem").
// O PDF (DANFE, DACTE) é ligado ao documento pela CHAVE DE ACESSO escrita nele. Sem importar nada, para o teste carregar direto no Node (o import abaixo é só de tipo e some).
import type { NfseLida } from './FiscalNfse';

const UFS = ['11', '12', '13', '14', '15', '16', '17', '21', '22', '23', '24', '25', '26', '27', '28', '29', '31', '32', '33', '35', '41', '42', '43', '50', '51', '52', '53'];
export type TipoDeChave = 'nota' | 'frete';

function digitoConfere(chave: string): boolean {
  let soma = 0, peso = 2;
  for (let i = 42; i >= 0; i--) { soma += Number(chave[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const r = soma % 11;
  return (r < 2 ? 0 : 11 - r) === Number(chave[43]);
}

/** 55 = NF-e; 57 e 67 = conhecimento de frete. O resto (NFC-e, MDF-e…) não é guardado aqui. */
export function tipoDaChave(chave: string): TipoDeChave | null {
  const modelo = String(chave || '').slice(20, 22);
  return modelo === '55' ? 'nota' : modelo === '57' || modelo === '67' ? 'frete' : null;
}

function cnpjConfere(c: string): boolean {
  const dv = (base: string) => {
    let soma = 0, peso = 2;
    for (let i = base.length - 1; i >= 0; i--) { soma += Number(base[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(c.slice(0, 12)) === Number(c[12]) && dv(c.slice(0, 13)) === Number(c[13]);
}

/** 44 dígitos com cara de chave: estado que existe, mês de verdade, CNPJ do emitente válido (ou CPF, com três zeros na frente), modelo conhecido e dígito verificador certo. */
export function chavePlausivel(c: string): boolean {
  if (!/^\d{44}$/.test(c)) return false;
  const mes = Number(c.slice(4, 6)), ano = Number(c.slice(2, 4));
  const emitente = c.slice(6, 20);
  return UFS.includes(c.slice(0, 2)) && mes >= 1 && mes <= 12 && ano >= 6 && ano <= 40 && (emitente.startsWith('000') || cnpjConfere(emitente)) && tipoDaChave(c) !== null && digitoConfere(c);
}

/** O módulo 11 da chave nacional de nota de serviço (a mesma conta de FiscalNfse.ts, repetida para este arquivo não importar nada). */
function chaveDeServico(d: string): boolean {
  let soma = 0, peso = 2;
  for (let i = 48; i >= 0; i--) { soma += Number(d[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const r = soma % 11;
  return (r < 2 ? 0 : 11 - r) === Number(d[49]);
}

/**
 * Todas as chaves escritas no texto do PDF, sem repetir, na ordem em que aparecem. A chave costuma vir em blocos de 4 ("4226 1105 …") e há transportadora que a escreve pontuada
 * ("42.2611.81.560.047/0001-01-57-002-…"), por isso espaço, ponto, traço e barra são ignorados.
 */
export function chavesNoTexto(texto: string): string[] {
  const achadas: string[] = [];
  for (const trecho of String(texto || '').match(/\d(?:[\d .\-/]*\d)?/g) || []) {
    const d = trecho.replace(/\D/g, '');
    // 50 dígitos com o verificador certo é a chave de uma nota de SERVIÇO: não se procura chave de 44 dentro dela
    if (d.length === 50 && chaveDeServico(d)) continue;
    // a chave pode vir colada em outro número (o protocolo, um CNPJ): anda pela sequência até achar uma que feche
    for (let i = 0; i + 44 <= d.length; i++) {
      const c = d.slice(i, i + 44);
      if (chavePlausivel(c)) { if (!achadas.includes(c)) achadas.push(c); i += 43; }
    }
  }
  return achadas;
}

/** É o documento auxiliar de verdade (DANFE ou DACTE), e não um boleto ou relatório que só cita a chave? */
export function ehDocumentoAuxiliar(texto: string, tipo: TipoDeChave): boolean {
  return tipo === 'frete' ? /DACTE|Conhecimento\s+de\s+Transporte/i.test(texto) : /DANFE|Documento\s+Auxiliar\s+da\s+Nota\s+Fiscal/i.test(texto);
}

/** O que o computador leu de um PDF. `chaves` = os documentos a que ele serve; `notasCitadas` = as notas que um DACTE diz ter transportado. */
export type PdfLido = { arquivo: string; hash: string; tamanho: number; tipo: TipoDeChave | null; chaves: string[]; notasCitadas: string[]; auxiliar: boolean; semTexto: boolean; erro: string;
  /** preenchido quando o PDF é o documento de uma nota de SERVIÇO: ele segue por outro caminho (FiscalNfse.ts) */
  nfse?: NfseLida | null };

export function pdfLido(arquivo: string, hash: string, tamanho: number, texto: string, erro = ''): PdfLido {
  const todas = chavesNoTexto(texto);
  const d = documentosDoPdf(todas);
  return {
    arquivo, hash, tamanho, tipo: d?.tipo || null, chaves: d?.chaves || [], notasCitadas: d?.tipo === 'frete' ? todas.filter(c => tipoDaChave(c) === 'nota') : [],
    auxiliar: d ? ehDocumentoAuxiliar(texto, d.tipo) : false, semTexto: String(texto || '').replace(/\s/g, '').length < 100, erro,
  };
}

export type SituacaoDoPdf = 'sem_chave' | 'nao_auxiliar' | 'vai' | 'ja_anexado' | 'sem_documento';
export type LinhaDoPdf = PdfLido & { destinos: { chave: string; temDocumento: boolean; jaAnexado: boolean }[]; situacao: SituacaoDoPdf };

/**
 * O que vai acontecer com cada PDF solto. `guardados` = chaves já no sistema; `noLote` = chaves de XML deste lote que vão ser guardados; `anexados` = "chave|hash" já ligados.
 * O mesmo arquivo solto duas vezes aparece uma vez só.
 */
export function planoDosPdfs(pdfs: PdfLido[], guardados: Set<string>, noLote: Set<string>, anexados: Set<string>): LinhaDoPdf[] {
  const vistos = new Set<string>();
  const linhas: LinhaDoPdf[] = [];
  for (const p of pdfs) {
    if (p.hash && vistos.has(p.hash)) continue;
    vistos.add(p.hash);
    const destinos = p.chaves.map(chave => ({ chave, temDocumento: guardados.has(chave) || noLote.has(chave), jaAnexado: anexados.has(`${chave}|${p.hash}`) }));
    const situacao: SituacaoDoPdf = !destinos.length ? 'sem_chave'
      : !p.auxiliar ? 'nao_auxiliar'
        : destinos.every(d => d.jaAnexado) ? 'ja_anexado'
          : destinos.some(d => d.temDocumento && !d.jaAnexado) ? 'vai' : 'sem_documento';
    linhas.push({ ...p, destinos, situacao });
  }
  return linhas;
}

/** As ligações que o "Guardar" faz: cada PDF a cada documento dele que existe e ainda não o tem. */
export function ligacoesDosPdfs(linhas: LinhaDoPdf[]): { chave: string; hash: string }[] {
  return linhas.filter(l => l.situacao === 'vai').flatMap(l => l.destinos.filter(d => d.temDocumento && !d.jaAnexado).map(d => ({ chave: d.chave, hash: l.hash })));
}

export type DocumentoSoEmPdf = { chave: string; tipo: TipoDeChave; numero: number; cnpj: string; mes: string; hashes: string[]; arquivos: string[]; notasCitadas: string[] };

/** Os documentos que os PDFs mostram e que não têm XML (nem guardado, nem no lote): são os que a pessoa pode registrar só pelo PDF. */
export function documentosSoEmPdf(linhas: LinhaDoPdf[]): DocumentoSoEmPdf[] {
  const por = new Map<string, DocumentoSoEmPdf>();
  for (const l of linhas) {
    if (!l.tipo || !l.auxiliar) continue;
    for (const d of l.destinos) {
      if (d.temDocumento) continue;
      let doc = por.get(d.chave);
      // um PDF com dois fretes não diz qual nota foi em qual: nesse caso nenhuma é preenchida
      if (!doc) { doc = { chave: d.chave, tipo: l.tipo, numero: Number(d.chave.slice(25, 34)), cnpj: d.chave.slice(6, 20), mes: `20${d.chave.slice(2, 4)}-${d.chave.slice(4, 6)}`, hashes: [], arquivos: [], notasCitadas: l.chaves.length === 1 ? l.notasCitadas : [] }; por.set(d.chave, doc); }
      doc.hashes.push(l.hash); doc.arquivos.push(l.arquivo);
    }
  }
  return [...por.values()];
}

/**
 * De que documento é este PDF. Um DACTE traz a chave do frete E as chaves das notas que transportou: vale a do FRETE. Um DANFE só traz a da própria nota.
 * `chaves` com mais de um item = o PDF tem mais de um documento (dois fretes no mesmo arquivo, por exemplo) e o mesmo arquivo serve a todos.
 */
export function documentosDoPdf(chaves: string[]): { tipo: TipoDeChave; chaves: string[] } | null {
  const fretes = chaves.filter(c => tipoDaChave(c) === 'frete');
  if (fretes.length) return { tipo: 'frete', chaves: fretes };
  const notas = chaves.filter(c => tipoDaChave(c) === 'nota');
  return notas.length ? { tipo: 'nota', chaves: notas } : null;
}
