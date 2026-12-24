// Recepção de notas pelo emissor de notas (fatia F1, 23/12/2026). Uma rodada inteira contra um emissor de mentira (que entende a lista por versão, a ciência e o XML) e um
// banco na memória; dados inventados. Plano local: MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md.
// O banco repete duas contas do núcleo em supabase/sql/emissor_recebidas.sql (quem precisa de ciência e quem espera o XML): mudou uma, mudar a outra.
import { describe, it, expect } from 'vitest';
import {
  autorizacaoBasic, lerListaDeRecebidas, impressaoDoItem, precisaDeCiencia, xmlEhDaNota, lerRespostaDaCiencia, rodarEmpresa, resumoDaRodada, lerVersao,
  POR_PAGINA, CHAMADAS_POR_RODADA, TENTATIVAS_DE_CIENCIA, TENTATIVAS_DE_XML, FALHAS_SEGUIDAS_PARA_PARAR, CAMPOS_DO_RESUMO,
  type Http, type PedidoHttp, type RespostaHttp, type Repositorio, type DocumentoParaGravar, type ResultadoDaCiencia, type EntradaDaRodada,
} from '../../../supabase/functions/emissor-recebidas/nucleo';

// ── Os dados inventados ──
const BASE = 'https://emissor.exemplo/v2';
const CNPJ_ACN = '11222333000181';
const CNPJ_DETECH = '44555666000199';
const chave = (n: number) => String(n).padStart(44, '0');

type NotaDoEmissor = { chave: string; versao: number; situacao: 'autorizada' | 'cancelada' | 'denegada'; manifestacao: 'nulo' | 'ciencia' | 'confirmacao'; destinatario: string; valor: string };
const nota = (n: number, extra: Partial<NotaDoEmissor> = {}): NotaDoEmissor => ({ chave: chave(n), versao: n, situacao: 'autorizada', manifestacao: 'nulo', destinatario: CNPJ_ACN, valor: '1234.56', ...extra });

type Extra = { chave: string; versao: number; situacao: string; destinatario?: string };
const chaveCte = (n: number) => `4226129988877700016657001000000${String(n).padStart(3, '0')}1${String(n).padStart(9, '0')}`.slice(0, 44);
const chaveNfse = (n: number) => `4211900212345678000199000000000${String(n).padStart(4, '0')}2612${String(n).padStart(10, '0')}`.padEnd(50, '7').slice(0, 50);

/** O emissor de mentira: a lista é por versão (só devolve o que for MAIOR que o pedido, até 100), a ciência sobe a versão da nota, e o XML só existe depois da ciência. */
class EmissorDeMentira {
  notas: NotaDoEmissor[] = [];
  ctes: Extra[] = [];
  nfses: Extra[] = [];
  pedidos: PedidoHttp[] = [];
  /** Respostas forçadas: o primeiro item cujo teste bate (e que ainda tem usos) responde no lugar do emissor. */
  forcadas: { quando: (p: PedidoHttp) => boolean; status: number; corpo: string; usos: number }[] = [];
  xmlsDeOutraNota = new Set<string>();
  semXmlAinda = new Set<string>();
  /** Revisão de 23/12/2026: o cabeçalho X-Max-Version pode ser o máximo do SERVIDOR, não o da página; o núcleo não pode pular notas por causa dele. */
  cabecalhoGlobal = false;
  /** Chaves cujo pedido LANÇA (rede caída ou tempo esgotado) em vez de responder. */
  quedaNasChaves = new Set<string>();
  quedaTotal = false;
  token: string;
  // sem "propriedade no construtor": o projeto liga `erasableSyntaxOnly`
  constructor(token = 'token-da-acn') { this.token = token; }

  forcar(quando: (p: PedidoHttp) => boolean, status: number, corpo = '{}', usos = Infinity) { this.forcadas.push({ quando, status, corpo, usos }); }
  private resposta(status: number, corpo: string, cab: Record<string, string> = {}): RespostaHttp {
    const baixos = Object.fromEntries(Object.entries(cab).map(([k, v]) => [k.toLowerCase(), v]));
    return { status, cabecalho: n => baixos[n.toLowerCase()] ?? null, texto: async () => corpo };
  }
  private maiorVersao() { return Math.max(0, ...this.notas.map(n => n.versao)); }

  http: Http = async (p) => {
    this.pedidos.push(p);
    if (this.quedaTotal) throw new Error('rede caída');
    const cm = p.url.match(/nfes_recebidas\/(\d{44})/);
    if (cm && this.quedaNasChaves.has(cm[1])) throw new Error('tempo esgotado');
    const f = this.forcadas.find(x => x.usos > 0 && x.quando(p));
    if (f) { f.usos--; return this.resposta(f.status, f.corpo); }
    if (p.cabecalhos.Authorization !== autorizacaoBasic(this.token)) return this.resposta(401, 'HTTP Basic: Access denied');
    const url = new URL(p.url);
    const caminho = url.pathname.replace(/^\/v2/, '');
    if (p.metodo === 'GET' && caminho === '/nfes_recebidas') {
      const depoisDe = Number(url.searchParams.get('versao') ?? '0');
      const todas = this.notas.filter(n => n.versao > depoisDe).sort((a, b) => a.versao - b.versao);
      const pagina = todas.slice(0, 100);
      const itens = pagina.map(n => ({
        nome_emitente: `Fornecedor ${n.chave.slice(-3)}`, documento_emitente: '99888777000166', cnpj_destinatario: n.destinatario, chave_nfe: n.chave, valor_total: n.valor,
        data_emissao: '2026-12-10T10:00:00-03:00', situacao: n.situacao, manifestacao_destinatario: n.manifestacao, nfe_completa: false, tipo_nfe: '0', versao: n.versao,
      }));
      return this.resposta(200, JSON.stringify(itens), { 'X-Total-Count': String(todas.length), 'X-Max-Version': String(this.cabecalhoGlobal ? this.maiorVersao() : pagina.length ? pagina[pagina.length - 1].versao : 0) });
    }
    const extra = caminho.match(/^\/(ctes|nfsens)_recebidas(?:\/(\d+)\.xml)?$/);
    if (p.metodo === 'GET' && extra) {
      const cte = extra[1] === 'ctes';
      const lista = cte ? this.ctes : this.nfses;
      if (extra[2]) {
        const d = lista.find(x => x.chave === extra[2]);
        if (!d) return this.resposta(404, '{}');
        const dona = this.xmlsDeOutraNota.has(d.chave) ? chave(999) : d.chave;
        return this.resposta(200, cte ? `<cteProc><CTe><infCte Id="CTe${dona}"/></CTe></cteProc>` : `<NFSe><infNFSe Id="NFS${dona}"/></NFSe>`);
      }
      const depoisDe = Number(url.searchParams.get('versao') ?? '0');
      const itens = lista.filter(x => x.versao > depoisDe).sort((a, b) => a.versao - b.versao).slice(0, 100).map(x => cte
        ? { nome_emitente: 'Transportadora X', documento_emitente: '99888777000166', cnpj_destinatario: x.destinatario, chave_cte: x.chave, valor_total: '295.66', data_emissao: '2026-12-10T10:00:00-03:00', situacao: x.situacao, versao: x.versao }
        : { nome_prestador: 'Prestador Y', documento_prestador: '11222333000144', chave_nfse: x.chave, valor_total: '91.95', data_emissao: '2026-12-11T10:00:00-03:00', situacao: x.situacao, versao: x.versao,
            ...(x.situacao === 'cancelado' ? { data_cancelamento: '2026-12-12T10:00:00-03:00', motivo_cancelamento: 'Lançada errada' } : {}) });
      return this.resposta(200, JSON.stringify(itens), { 'X-Total-Count': String(itens.length), 'X-Max-Version': String(itens.length ? itens[itens.length - 1].versao : 0) });
    }
    const m = caminho.match(/^\/nfes_recebidas\/(\d{44})(\/manifesto|\.xml)$/);
    if (m) {
      const n = this.notas.find(x => x.chave === m[1]);
      if (!n) return this.resposta(404, JSON.stringify({ codigo: 'nao_encontrada' }));
      if (m[2] === '/manifesto' && p.metodo === 'POST') {
        n.manifestacao = 'ciencia'; n.versao = this.maiorVersao() + 1;
        return this.resposta(200, JSON.stringify({ status: 'evento_registrado', status_sefaz: '135', mensagem_sefaz: 'Evento registrado e vinculado a NF-e', protocolo: '1', data_manifesto: '2026-12-23T10:00:00-03:00' }));
      }
      if (m[2] === '.xml' && p.metodo === 'GET') {
        if (n.manifestacao === 'nulo' || this.semXmlAinda.has(n.chave)) return this.resposta(404, JSON.stringify({ codigo: 'nao_encontrada' }));
        const dona = this.xmlsDeOutraNota.has(n.chave) ? chave(999) : n.chave;
        return this.resposta(200, `<?xml version="1.0"?><nfeProc><NFe><infNFe Id="NFe${dona}"><emit><CNPJ>99888777000166</CNPJ></emit></infNFe></NFe></nfeProc>`);
      }
    }
    return this.resposta(404, '{}');
  };
  chamadas(metodo: 'GET' | 'POST', trecho: string) { return this.pedidos.filter(p => p.metodo === metodo && p.url.includes(trecho)); }
}

type DocGuardado = DocumentoParaGravar & { ciencia: boolean; cienciaTentativas: number; cienciaDefinitiva: boolean; xml: string | null; xmlTentativas: number; xmlErro: string | null };

/** O banco na memória. Repete o que as funções do banco fazem (nunca baixa a versão, não apaga o XML, a ciência só vale uma vez). */
class BancoNaMemoria implements Repositorio {
  docs = new Map<string, DocGuardado>();
  versoes = new Map<string, number>();
  leituras: { empresa: string; ok: boolean; erro: string | null; versao: number; resumo: string; chamadas: number }[] = [];
  falhar: Partial<Record<keyof Repositorio, string>> = {};
  gravacoes = 0;
  private chaveDe = (empresa: string, c: string) => `${empresa}|${c}`;
  private falha(m: keyof Repositorio) { if (this.falhar[m]) throw new Error(this.falhar[m]); }

  async gravarDocumentos(docs: DocumentoParaGravar[]) {
    this.falha('gravarDocumentos'); this.gravacoes++;
    for (const d of docs) {
      const k = this.chaveDe(d.empresa, d.chave); const atual = this.docs.get(k);
      if (atual && d.versao < atual.versao) continue;
      this.docs.set(k, { ...(atual ?? { ciencia: false, cienciaTentativas: 0, cienciaDefinitiva: false, xml: null, xmlTentativas: 0, xmlErro: null }), ...d });
    }
  }
  async avancarVersao(empresa: string, versao: number) { this.falha('avancarVersao'); this.versoes.set(empresa, Math.max(this.versoes.get(empresa) ?? 0, versao)); }
  async semCiencia(empresa: string, limite: number) {
    this.falha('semCiencia');
    return [...this.docs.values()].filter(d => d.empresa === empresa && d.tipo === 'nfe' && precisaDeCiencia(d) && !d.ciencia && !d.cienciaDefinitiva && d.cienciaTentativas < TENTATIVAS_DE_CIENCIA).slice(0, limite).map(d => d.chave);
  }
  async registrarCiencia(empresa: string, c: string, r: ResultadoDaCiencia) {
    this.falha('registrarCiencia');
    const d = this.docs.get(this.chaveDe(empresa, c))!;
    if (r.ok) { d.ciencia = true; if (d.manifestacao === 'nenhuma') d.manifestacao = 'ciencia'; } else { d.cienciaTentativas++; if (r.definitivo) d.cienciaDefinitiva = true; }
  }
  async semXml(empresa: string, limite: number) {
    this.falha('semXml');
    return [...this.docs.values()].filter(d => d.empresa === empresa && d.tipo === 'nfe' && d.estado === 'recebida' && d.situacao === 'autorizada' && d.manifestacao !== 'nenhuma' && d.xml === null && d.xmlTentativas < TENTATIVAS_DE_XML).slice(0, limite).map(d => d.chave);
  }
  recusarXmlDe = new Set<string>();
  async gravarXml(empresa: string, c: string, xml: string) { this.falha('gravarXml'); if (this.recusarXmlDe.has(c)) throw new Error('FO030: O XML recebido é inválido.'); this.docs.get(this.chaveDe(empresa, c))!.xml = xml; }
  async registrarTentativaDeXml(empresa: string, c: string, erro: string | null) { const d = this.docs.get(this.chaveDe(empresa, c))!; d.xmlTentativas++; d.xmlErro = erro; }
  versoesDoTipo = new Map<string, number>();
  async avancarVersaoDoTipo(empresa: string, tipo: string, versao: number) { this.falha('avancarVersaoDoTipo'); const k = `${empresa}|${tipo}`; this.versoesDoTipo.set(k, Math.max(this.versoesDoTipo.get(k) ?? 0, versao)); }
  async semXmlDoTipo(empresa: string, tipo: string, limite: number) {
    this.falha('semXmlDoTipo');
    return [...this.docs.values()].filter(d => d.empresa === empresa && d.tipo === tipo && d.estado === 'recebida' && d.situacao === 'autorizada' && d.xml === null && d.xmlTentativas < TENTATIVAS_DE_XML).slice(0, limite).map(d => d.chave);
  }
  async registrarLeitura(empresa: string, r: { ok: boolean; erro: string | null; versao: number; resumo: string; chamadas: number }) {
    this.falha('registrarLeitura'); this.leituras.push({ empresa, ...r });
  }
  doc(c: string, empresa = 'ACN') { return this.docs.get(this.chaveDe(empresa, c)); }
}

const entrada = (extra: Partial<EntradaDaRodada> = {}): EntradaDaRodada => ({ empresa: 'ACN', cnpj: CNPJ_ACN, baseDaApi: BASE, token: 'token-da-acn', cienciaAutomatica: true, versaoAtual: 0, ...extra });
const cenario = (n: number, ...extras: Partial<NotaDoEmissor>[]) => {
  const emissor = new EmissorDeMentira(); const banco = new BancoNaMemoria();
  for (let i = 1; i <= n; i++) emissor.notas.push(nota(i, extras[i - 1] ?? {}));
  return { emissor, banco };
};

// ── Ler a lista ──
describe('autorização', () => {
  it('Basic com o token como usuário e a senha em branco', () => {
    expect(autorizacaoBasic('abc123')).toBe('Basic ' + btoa('abc123:'));
  });
});

describe('lerVersao (D1 da revisão de 23/12/2026)', () => {
  it('aceita inteiro de 0 para cima, em número ou texto', () => {
    expect(lerVersao(0)).toBe(0); expect(lerVersao(7)).toBe(7); expect(lerVersao('7')).toBe(7); expect(lerVersao(2 ** 40)).toBe(2 ** 40);
  });
  it('recusa o que não é versão: nulo, vazio, ausente, com casas, negativo, texto, lógico e fora do inteiro seguro', () => {
    for (const ruim of [null, undefined, '', 12.5, '12.5', -1, 'abc', true, false, NaN, Infinity, 2 ** 60, {}, []]) expect(lerVersao(ruim), String(ruim)).toBeNull();
  });
});

describe('lerListaDeRecebidas', () => {
  const cab = (m: Record<string, string>) => (n: string) => m[n] ?? null;
  const item = (n: number, extra: Record<string, unknown> = {}) => ({
    nome_emitente: 'Forn', documento_emitente: '99.888.777/0001-66', cnpj_destinatario: CNPJ_ACN, chave_nfe: chave(n), valor_total: '10.00', data_emissao: '2026-12-10T10:00:00-03:00',
    situacao: 'autorizada', manifestacao_destinatario: 'nulo', versao: n, ...extra,
  });

  it('uma lista normal vira notas legíveis, sem o valor, com o CNPJ do emitente só em dígitos', () => {
    const r = lerListaDeRecebidas(JSON.stringify([item(1), item(2)]), cab({}));
    if (!r.ok) throw new Error('devia ler');
    expect(r.docs).toHaveLength(2);
    expect(r.docs[0]).toMatchObject({ chave: chave(1), versao: 1, situacao: 'autorizada', manifestacao: 'nenhuma', emitente_documento: '99888777000166', estado: 'recebida' });
    expect(JSON.stringify(r.docs)).not.toContain('valor_total');
    expect(JSON.stringify(r.docs)).not.toContain('10.00');
    expect(r.maiorVersao).toBe(2);
  });
  it('"nulo" do emissor é "nenhuma"; ciência e confirmação passam como vieram', () => {
    const r = lerListaDeRecebidas(JSON.stringify([item(1), item(2, { manifestacao_destinatario: 'ciencia' }), item(3, { manifestacao_destinatario: 'confirmacao' }), item(4, { manifestacao_destinatario: null })]), cab({}));
    if (!r.ok) throw new Error('devia ler');
    expect(r.docs.map(d => d.manifestacao)).toEqual(['nenhuma', 'ciencia', 'confirmacao', 'nenhuma']);
  });
  it('versão nula, vazia ou com casas vira item ilegível (nunca versão 0 nem uma gravação que derruba a página)', () => {
    for (const versao of [null, '', 12.5, -3, 'x']) {
      const r = lerListaDeRecebidas(JSON.stringify([item(5, { versao })]), cab({}));
      if (!r.ok) throw new Error('devia ler');
      expect(r.docs[0].estado, String(versao)).toBe('ilegivel');
      expect(r.maiorVersao, String(versao)).toBeNull();
    }
  });
  it('o resumo guardado leva SÓ os campos permitidos: valor de imposto, de produtos ou qualquer campo novo não vai para a tabela de espera', () => {
    const r = lerListaDeRecebidas(JSON.stringify([item(5, { valor_icms: '99.99', valor_produtos: '500.00', valor_total: '600.00', campo_novo_com_dinheiro: '1', numero: 55, serie: 1 })]), cab({}));
    if (!r.ok) throw new Error('devia ler');
    const bruto = r.docs[0].bruto;
    expect(Object.keys(bruto).every(k => (CAMPOS_DO_RESUMO as readonly string[]).includes(k))).toBe(true);
    expect(bruto).not.toHaveProperty('valor_icms'); expect(bruto).not.toHaveProperty('valor_produtos'); expect(bruto).not.toHaveProperty('valor_total'); expect(bruto).not.toHaveProperty('campo_novo_com_dinheiro');
    expect(bruto).toMatchObject({ chave_nfe: chave(5), cnpj_destinatario: CNPJ_ACN, numero: 55, serie: 1 });
  });
  it('o item ilegível também guarda só o resumo permitido, e dois itens que diferem só num campo não permitido continuam em linhas diferentes', () => {
    const r = lerListaDeRecebidas(JSON.stringify([{ chave_nfe: 'torta', valor_icms: '1', x: 'a' }, { chave_nfe: 'torta', valor_icms: '1', x: 'b' }]), cab({}));
    if (!r.ok) throw new Error('devia ler');
    expect(r.docs[0].estado).toBe('ilegivel');
    expect(r.docs[0].bruto).not.toHaveProperty('valor_icms'); expect(r.docs[0].bruto).not.toHaveProperty('x');
    expect(r.docs[0].chave).not.toBe(r.docs[1].chave);
  });
  it('o cabeçalho X-Max-Version NÃO move o cursor (só os itens contam); o total vem do X-Total-Count', () => {
    const r = lerListaDeRecebidas(JSON.stringify([item(1)]), cab({ 'X-Max-Version': '40', 'X-Total-Count': '350' }));
    if (!r.ok) throw new Error('devia ler');
    expect(r.maiorVersao).toBe(1);
    expect(r.totalNoServidor).toBe(350);
  });
  it('lista vazia é lista vazia, sem versão nova', () => {
    const r = lerListaDeRecebidas('[]', cab({}));
    expect(r).toMatchObject({ ok: true, docs: [], maiorVersao: null, quantos: 0 });
  });
  it('corpo que não é JSON, ou que não é uma lista, é ERRO e nunca "nenhuma nota"', () => {
    expect(lerListaDeRecebidas('<html>erro</html>', cab({}))).toMatchObject({ ok: false });
    expect(lerListaDeRecebidas('{"codigo":"requisicao_invalida"}', cab({}))).toMatchObject({ ok: false });
    expect(lerListaDeRecebidas('null', cab({}))).toMatchObject({ ok: false });
    expect(lerListaDeRecebidas('"[]"', cab({}))).toMatchObject({ ok: false });
  });
  it('item sem chave, com chave curta, sem versão ou que não é objeto vira ILEGÍVEL (não some e não trava a lista)', () => {
    const r = lerListaDeRecebidas(JSON.stringify([item(1), item(2, { chave_nfe: '123' }), item(3, { chave_nfe: undefined }), item(4, { versao: 'x' }), item(5, { versao: -1 }), 'lixo', null, item(6)]), cab({}));
    if (!r.ok) throw new Error('devia ler');
    expect(r.docs.filter(d => d.estado === 'recebida').map(d => d.chave)).toEqual([chave(1), chave(6)]);
    expect(r.docs.filter(d => d.estado === 'ilegivel')).toHaveLength(6);
    expect(r.docs.filter(d => d.estado === 'ilegivel').every(d => d.motivo_estado)).toBe(true);
    expect(r.quantos).toBe(8);
  });
  it('o item ilegível nunca leva o valor, e a mesma sujeira relida cai na MESMA chave', () => {
    const sujo = item(2, { chave_nfe: '123', valor_total: '999.99' });
    const a = lerListaDeRecebidas(JSON.stringify([sujo]), cab({}));
    const b = lerListaDeRecebidas(JSON.stringify([sujo]), cab({}));
    if (!a.ok || !b.ok) throw new Error('devia ler');
    expect(JSON.stringify(a.docs)).not.toContain('999.99');
    expect(a.docs[0].chave).toBe(b.docs[0].chave);
    expect(a.docs[0].chave.startsWith('ilegivel-')).toBe(true);
  });
  it('a impressão do item muda quando o conteúdo muda', () => {
    expect(impressaoDoItem({ a: 1 })).toBe(impressaoDoItem({ a: 1 }));
    expect(impressaoDoItem({ a: 1 })).not.toBe(impressaoDoItem({ a: 2 }));
  });
  it('sujeiras diferentes NÃO caem na mesma chave', () => {
    const r = lerListaDeRecebidas(JSON.stringify([item(2, { chave_nfe: '123' }), item(3, { chave_nfe: '123' })]), cab({}));
    if (!r.ok) throw new Error('devia ler');
    expect(new Set(r.docs.map(d => d.chave)).size).toBe(2);
  });
  it('situação, cancelamento e carta de correção do resumo seguem para a espera', () => {
    const r = lerListaDeRecebidas(JSON.stringify([item(1, { situacao: 'cancelada', data_cancelamento: '2026-12-11T09:00:00-03:00', justificativa_cancelamento: 'Erro de digitação do pedido', data_carta_correcao: '2026-12-12T09:00:00-03:00' })]), cab({}));
    if (!r.ok) throw new Error('devia ler');
    expect(r.docs[0]).toMatchObject({ situacao: 'cancelada', cancelada_em: '2026-12-11T09:00:00-03:00', cancelamento_motivo: 'Erro de digitação do pedido', carta_correcao_em: '2026-12-12T09:00:00-03:00' });
  });
});

describe('quem precisa de ciência, XML e resposta da ciência', () => {
  const base = { estado: 'recebida' as const, situacao: 'autorizada', manifestacao: 'nenhuma' };
  it('só a nota autorizada, legível e sem manifestação precisa de ciência', () => {
    expect(precisaDeCiencia(base)).toBe(true);
    expect(precisaDeCiencia({ ...base, situacao: 'cancelada' })).toBe(false);
    expect(precisaDeCiencia({ ...base, situacao: 'denegada' })).toBe(false);
    expect(precisaDeCiencia({ ...base, situacao: null })).toBe(false);
    expect(precisaDeCiencia({ ...base, manifestacao: 'ciencia' })).toBe(false);
    expect(precisaDeCiencia({ ...base, manifestacao: 'confirmacao' })).toBe(false);
    expect(precisaDeCiencia({ ...base, estado: 'ignorada' })).toBe(false);
    expect(precisaDeCiencia({ ...base, estado: 'ilegivel' })).toBe(false);
  });
  it('o XML tem de ser o da nota pedida e ter a raiz da NF-e', () => {
    const ok = `<nfeProc><NFe><infNFe Id="NFe${chave(1)}"></infNFe></NFe></nfeProc>`;
    expect(xmlEhDaNota(ok, chave(1))).toBe(true);
    expect(xmlEhDaNota(ok, chave(2))).toBe(false);
    expect(xmlEhDaNota('<html>Bad gateway</html>', chave(1))).toBe(false);
    expect(xmlEhDaNota(`<resumo Id="NFe${chave(1)}"/>`, chave(1))).toBe(false);
    expect(xmlEhDaNota('', chave(1))).toBe(false);
  });
  it('ciência registrada (135 ou evento_registrado) vale; duplicidade (573) também, porque já estava feita', () => {
    expect(lerRespostaDaCiencia(200, JSON.stringify({ status: 'evento_registrado', status_sefaz: '135' }))).toMatchObject({ ok: true });
    expect(lerRespostaDaCiencia(200, JSON.stringify({ status_sefaz: '135' }))).toMatchObject({ ok: true });
    expect(lerRespostaDaCiencia(200, JSON.stringify({ status: 'erro', status_sefaz: '573', mensagem_sefaz: 'Rejeicao: Duplicidade de evento' }))).toMatchObject({ ok: true });
  });
  it('200 com outro status, ou sem JSON, não é ciência registrada', () => {
    expect(lerRespostaDaCiencia(200, JSON.stringify({ status: 'erro', status_sefaz: '580', mensagem_sefaz: 'Rejeicao qualquer' }))).toMatchObject({ ok: false, definitivo: false });
    expect(lerRespostaDaCiencia(200, '<html>')).toMatchObject({ ok: false });
    expect(lerRespostaDaCiencia(200, '[]')).toMatchObject({ ok: false });
  });
  it('400, 404 e 415 são recusas definitivas; 500 e 502 pedem outra tentativa', () => {
    expect(lerRespostaDaCiencia(400, JSON.stringify({ codigo: 'requisicao_invalida', mensagem: 'Tipo de manifestação não permitida para esta Nota Fiscal.' }))).toMatchObject({ ok: false, definitivo: true });
    expect(lerRespostaDaCiencia(404, '{}')).toMatchObject({ ok: false, definitivo: true });
    expect(lerRespostaDaCiencia(415, '{}')).toMatchObject({ ok: false, definitivo: true });
    expect(lerRespostaDaCiencia(500, '')).toMatchObject({ ok: false, definitivo: false });
    expect(lerRespostaDaCiencia(502, 'bad gateway')).toMatchObject({ ok: false, definitivo: false });
  });
  it('a recusa traz o motivo em português, não o corpo cru', () => {
    const r = lerRespostaDaCiencia(400, JSON.stringify({ codigo: 'requisicao_invalida', mensagem: 'Tipo de manifestação não permitida para esta Nota Fiscal.' }));
    expect(r.erro).toContain('Tipo de manifestação não permitida');
  });
});

// ── A rodada ──
describe('rodarEmpresa: o caminho feliz', () => {
  it('lê, guarda, dá ciência, busca o XML e avança a versão', async () => {
    const { emissor, banco } = cenario(3);
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, parcial: false, erro: null, lidas: 3, ciencias: 3, xmls: 3, falhasDeCiencia: 0 });
    expect(banco.docs.size).toBe(3);
    expect([...banco.docs.values()].every(d => d.xml !== null && d.ciencia)).toBe(true);
    expect(banco.versoes.get('ACN')).toBe(3);
    expect(banco.leituras).toHaveLength(1);
    expect(banco.leituras[0]).toMatchObject({ ok: true, erro: null, versao: 3, chamadas: r.chamadas });
    expect(banco.leituras[0].resumo).toContain('3 nota(s) lida(s)');
    expect(r.versaoFinal).toBe(3);
  });
  it('a ciência de cada nota sobe a versão no emissor: a rodada seguinte atualiza a manifestação e não duplica nada', async () => {
    const { emissor, banco } = cenario(3);
    await rodarEmpresa(entrada(), emissor.http, banco);
    const antes = banco.docs.size;
    const r2 = await rodarEmpresa(entrada({ versaoAtual: banco.versoes.get('ACN')! }), emissor.http, banco);
    expect(r2.ok).toBe(true);
    expect(banco.docs.size).toBe(antes);
    expect(r2.ciencias).toBe(0);                    // já deram ciência
    expect([...banco.docs.values()].every(d => d.manifestacao === 'ciencia')).toBe(true);
    expect(banco.versoes.get('ACN')).toBe(6);       // a ciência de 3 notas gerou 3 versões novas
  });
  it('usa o endereço recebido (sem a barra do fim), o token em Basic e só os dígitos do CNPJ', async () => {
    const { emissor, banco } = cenario(1);
    await rodarEmpresa(entrada({ cnpj: '11.222.333/0001-81' }), emissor.http, banco);
    const lista = emissor.pedidos[0];
    expect(lista.url).toBe(`${BASE}/nfes_recebidas?cnpj=${CNPJ_ACN}&versao=0`);
    expect(lista.cabecalhos.Authorization).toBe(autorizacaoBasic('token-da-acn'));
    const f2 = cenario(1); await rodarEmpresa(entrada({ baseDaApi: 'https://outro.exemplo/v2/' }), f2.emissor.http, f2.banco);
    expect(f2.emissor.pedidos[0].url.startsWith('https://outro.exemplo/v2/nfes_recebidas?')).toBe(true);
  });
  it('sem ciência automática nenhum pedido de manifestação sai, e sem ciência não há XML', async () => {
    const { emissor, banco } = cenario(2);
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, lidas: 2, ciencias: 0, xmls: 0 });
    expect(emissor.chamadas('POST', '/manifesto')).toHaveLength(0);
    expect(emissor.chamadas('GET', '.xml')).toHaveLength(0);
  });
  it('a nota que já vem com ciência de outro caminho não leva ciência de novo, mas leva o XML', async () => {
    const { emissor, banco } = cenario(1, { manifestacao: 'ciencia' });
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, ciencias: 0, xmls: 1 });
    expect(emissor.chamadas('POST', '/manifesto')).toHaveLength(0);
  });
  it('retoma de onde parou: só pede as versões maiores que a guardada', async () => {
    const { emissor, banco } = cenario(5);
    await rodarEmpresa(entrada({ cienciaAutomatica: false, versaoAtual: 3 }), emissor.http, banco);
    expect([...banco.docs.keys()].sort()).toEqual([`ACN|${chave(4)}`, `ACN|${chave(5)}`]);
    expect(emissor.pedidos[0].url).toContain('versao=3');
  });
});

describe('rodarEmpresa: leitura que falha NUNCA vira "nenhuma nota nova" nem avança a versão', () => {
  it('sem token não chama nada e diz o motivo', async () => {
    const { emissor, banco } = cenario(2);
    const r = await rodarEmpresa(entrada({ token: '  ' }), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toMatch(/token/i);
    expect(emissor.pedidos).toHaveLength(0);
    expect(banco.docs.size).toBe(0);
    expect(banco.leituras).toHaveLength(1);       // o painel precisa dizer por que não leu (e o banco libera a trava de "rodando")
    expect(banco.leituras[0]).toMatchObject({ ok: false, chamadas: 0 });
    expect(banco.leituras[0].erro).toMatch(/token/i);
  });
  it('sem o endereço do emissor (ou sem https) não chama nada e o painel diz o motivo', async () => {
    for (const baseDaApi of ['', '  ', 'http://emissor.exemplo/v2', 'emissor.exemplo']) {
      const { emissor, banco } = cenario(1);
      const r = await rodarEmpresa(entrada({ baseDaApi }), emissor.http, banco);
      expect(r.ok).toBe(false); expect(r.erro).toMatch(/endereço do emissor/);
      expect(emissor.pedidos).toHaveLength(0);
      expect(banco.leituras[0]).toMatchObject({ ok: false });
    }
  });
  it('CNPJ do perfil fora do formato não chama nada', async () => {
    const { emissor, banco } = cenario(2);
    const r = await rodarEmpresa(entrada({ cnpj: '123' }), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toMatch(/CNPJ/);
    expect(emissor.pedidos).toHaveLength(0);
    expect(banco.leituras[0]).toMatchObject({ ok: false });
  });
  it('token recusado (401): erro em português, nada guardado, versão parada, leitura registrada como falha', async () => {
    const { emissor, banco } = cenario(2);
    const r = await rodarEmpresa(entrada({ token: 'errado' }), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toMatch(/recusou o token/);
    expect(banco.docs.size).toBe(0);
    expect(banco.versoes.has('ACN')).toBe(false);
    expect(banco.leituras[0]).toMatchObject({ ok: false });
  });
  it('403 também é token recusado', async () => {
    const { emissor, banco } = cenario(1);
    emissor.forcar(p => p.url.includes('/nfes_recebidas?'), 403);
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toMatch(/recusou o token/);
  });
  it('erro 500 na lista: falha, nada guardado e versão parada', async () => {
    const { emissor, banco } = cenario(2);
    emissor.forcar(p => p.url.includes('/nfes_recebidas?'), 500, 'Internal error');
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toMatch(/500/);
    expect(banco.docs.size).toBe(0); expect(banco.versoes.size).toBe(0);
  });
  it('200 com uma página de erro no lugar da lista também é falha', async () => {
    const { emissor, banco } = cenario(2);
    emissor.forcar(p => p.url.includes('/nfes_recebidas?'), 200, '<html>Manutenção</html>');
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toMatch(/JSON/);
    expect(banco.versoes.size).toBe(0);
  });
  it('se o banco recusar a gravação das notas, a versão NÃO avança (a página seria perdida)', async () => {
    const { emissor, banco } = cenario(2);
    banco.falhar.gravarDocumentos = 'o banco recusou';
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toBe('o banco recusou');
    expect(banco.versoes.has('ACN')).toBe(false);
    expect(banco.leituras[0].ok).toBe(false);
  });
  it('429 na lista: a rodada para, avisa e mantém só o que já foi guardado', async () => {
    const { emissor, banco } = cenario(250);
    emissor.forcar(p => p.url.includes('/nfes_recebidas?') && p.url.includes('versao=100'), 429);
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r.parcial).toBe(true); expect(r.ok).toBe(false); expect(r.erro).toMatch(/esperar/);
    expect(banco.docs.size).toBe(100);
    expect(banco.versoes.get('ACN')).toBe(100);     // a primeira página foi guardada e a versão avançou só até ela
  });
  it('429 no meio das ciências: para sem perder o que já registrou', async () => {
    const { emissor, banco } = cenario(4);
    emissor.forcar(p => p.metodo === 'POST' && p.url.includes(chave(3)), 429);
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.parcial).toBe(true); expect(r.ok).toBe(false);
    expect(r.ciencias).toBe(2);
    expect(banco.doc(chave(1))!.ciencia && banco.doc(chave(2))!.ciencia).toBe(true);
    expect(banco.doc(chave(3))!.ciencia).toBe(false);
  });
  it('a falha ao registrar a leitura no banco derruba o resultado (o painel não pode mentir)', async () => {
    const { emissor, banco } = cenario(1);
    banco.falhar.registrarLeitura = 'sem banco';
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toBe('sem banco');
  });
});

describe('rodarEmpresa: páginas, teto de chamadas e paradas', () => {
  it(`${POR_PAGINA + 150} notas: três páginas, todas guardadas, versão final certa`, async () => {
    const { emissor, banco } = cenario(250);
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, lidas: 250 });
    expect(banco.docs.size).toBe(250);
    expect(emissor.chamadas('GET', '/nfes_recebidas?')).toHaveLength(3);
    expect(banco.versoes.get('ACN')).toBe(250);
  });
  it('exatamente 100 notas pedem uma segunda leitura para confirmar que acabou', async () => {
    const { emissor, banco } = cenario(100);
    await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(emissor.chamadas('GET', '/nfes_recebidas?')).toHaveLength(2);
  });
  it('página cheia que não avança a versão para a leitura em vez de repetir sem fim', async () => {
    const { emissor, banco } = cenario(0);
    const cheia = JSON.stringify(Array.from({ length: 100 }, (_, i) => ({ chave_nfe: chave(i + 1), versao: 0, situacao: 'autorizada', manifestacao_destinatario: null, cnpj_destinatario: CNPJ_ACN })));
    emissor.forcar(p => p.url.includes('/nfes_recebidas?'), 200, cheia);
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toMatch(/sem avançar/);
    expect(emissor.chamadas('GET', '/nfes_recebidas?')).toHaveLength(1);
  });
  it('o teto de chamadas deixa a rodada parcial (e sem erro); a rodada seguinte continua', async () => {
    const { emissor, banco } = cenario(40);
    const r1 = await rodarEmpresa(entrada({ chamadasPorRodada: 25 }), emissor.http, banco);
    expect(r1.parcial).toBe(true); expect(r1.ok).toBe(true); expect(r1.erro).toBeNull();
    expect(r1.chamadas).toBe(25);
    expect(banco.docs.size).toBe(40);
    const r2 = await rodarEmpresa(entrada({ chamadasPorRodada: 25, versaoAtual: banco.versoes.get('ACN')! }), emissor.http, banco);
    expect([...banco.docs.values()].filter(d => d.ciencia).length).toBeGreaterThan(r1.ciencias);
    expect(r2.chamadas).toBeLessThanOrEqual(25);
  });
  it('o teto padrão é bem menor que os 100 pedidos por minuto do emissor', () => {
    expect(CHAMADAS_POR_RODADA).toBeLessThanOrEqual(60);
  });
  it('os números que a regra fixa: 100 por página, 60 pedidos por rodada, 3 tentativas de ciência e 24 de XML', () => {
    expect(POR_PAGINA).toBe(100); expect(CHAMADAS_POR_RODADA).toBe(60); expect(TENTATIVAS_DE_CIENCIA).toBe(3); expect(TENTATIVAS_DE_XML).toBe(24);
  });
});

describe('rodarEmpresa: o que não entra e o que não leva ciência', () => {
  it('nota de outro destinatário fica de lado: sem ciência e sem XML (regra dos dois CNPJ)', async () => {
    const { emissor, banco } = cenario(2, {}, { destinatario: CNPJ_DETECH });
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, lidas: 1, ignoradas: 1, ciencias: 1 });
    expect(banco.doc(chave(2))).toMatchObject({ estado: 'ignorada', ciencia: false, xml: null });
    expect(banco.doc(chave(2))!.motivo_estado).toMatch(/destinat/);
    expect(emissor.chamadas('POST', chave(2))).toHaveLength(0);
  });
  it('nota sem o destinatário no resumo não é descartada por isso (a conferência da entrada barra o que não for nosso)', async () => {
    const { emissor, banco } = cenario(0);
    emissor.forcar(p => p.url.includes('/nfes_recebidas?'), 200, JSON.stringify([{ chave_nfe: chave(1), versao: 1, situacao: 'autorizada', manifestacao_destinatario: null }]), 1);
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, lidas: 1, ignoradas: 0 });
    expect(banco.doc(chave(1))!.estado).toBe('recebida');
  });
  it('as duas empresas lidas na mesma rodada não se misturam', async () => {
    const { emissor, banco } = cenario(2, { destinatario: CNPJ_ACN }, { destinatario: CNPJ_DETECH });
    await rodarEmpresa(entrada(), emissor.http, banco);
    await rodarEmpresa(entrada({ empresa: 'DETECH', cnpj: CNPJ_DETECH, token: 'token-da-acn' }), emissor.http, banco);
    expect(banco.doc(chave(1), 'ACN')!.estado).toBe('recebida');
    expect(banco.doc(chave(2), 'ACN')!.estado).toBe('ignorada');
    expect(banco.doc(chave(2), 'DETECH')!.estado).toBe('recebida');
    expect(banco.doc(chave(1), 'DETECH')!.estado).toBe('ignorada');
  });
  it('nota cancelada ou denegada é guardada, mas não leva ciência', async () => {
    const { emissor, banco } = cenario(3, {}, { situacao: 'cancelada' }, { situacao: 'denegada' });
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, lidas: 3, ciencias: 1, xmls: 1 });
    expect(emissor.chamadas('POST', chave(2))).toHaveLength(0);
    expect(emissor.chamadas('POST', chave(3))).toHaveLength(0);
  });
  it('o valor da nota nunca chega ao banco', async () => {
    const { emissor, banco } = cenario(2);
    await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(JSON.stringify([...banco.docs.values()])).not.toContain('1234.56');
  });
  it('item ilegível é contado e guardado sem derrubar a rodada, e a versão avança sem ele', async () => {
    const { emissor, banco } = cenario(0);
    emissor.forcar(p => p.url.includes('/nfes_recebidas?versao') || p.url.includes('/nfes_recebidas?cnpj'), 200, JSON.stringify([
      { chave_nfe: chave(1), versao: 5, situacao: 'autorizada', manifestacao_destinatario: null, cnpj_destinatario: CNPJ_ACN },
      { chave_nfe: 'curta', versao: 6 },
    ]), 1);
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, lidas: 1, ilegiveis: 1 });
    expect(banco.versoes.get('ACN')).toBe(5);
  });
});

describe('rodarEmpresa: ciência e XML que falham', () => {
  it('recusa definitiva da ciência fica registrada, conta como falha e não é repetida', async () => {
    const { emissor, banco } = cenario(1);
    emissor.forcar(p => p.metodo === 'POST', 400, JSON.stringify({ codigo: 'requisicao_invalida', mensagem: 'Tipo de manifestação não permitida para esta Nota Fiscal.' }));
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, ciencias: 0, falhasDeCiencia: 1, xmls: 0 });
    expect(banco.doc(chave(1))!.cienciaDefinitiva).toBe(true);
    const r2 = await rodarEmpresa(entrada({ versaoAtual: banco.versoes.get('ACN')! }), emissor.http, banco);
    expect(r2.falhasDeCiencia).toBe(0);
    expect(emissor.chamadas('POST', '/manifesto')).toHaveLength(1);
  });
  it(`erro passageiro da ciência é repetido, mas só ${TENTATIVAS_DE_CIENCIA} vezes`, async () => {
    const { emissor, banco } = cenario(1);
    emissor.forcar(p => p.metodo === 'POST', 500, '');
    for (let i = 0; i < TENTATIVAS_DE_CIENCIA + 2; i++) await rodarEmpresa(entrada({ versaoAtual: banco.versoes.get('ACN') ?? 0 }), emissor.http, banco);
    expect(emissor.chamadas('POST', '/manifesto')).toHaveLength(TENTATIVAS_DE_CIENCIA);
  });
  it('XML que ainda não existe (404) vira "tente de novo na próxima rodada", sem erro', async () => {
    const { emissor, banco } = cenario(1);
    emissor.semXmlAinda.add(chave(1));
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r).toMatchObject({ ok: true, ciencias: 1, xmls: 0 });
    expect(banco.doc(chave(1))).toMatchObject({ xml: null, xmlTentativas: 1, xmlErro: null });
    emissor.semXmlAinda.clear();
    const r2 = await rodarEmpresa(entrada({ versaoAtual: banco.versoes.get('ACN')! }), emissor.http, banco);
    expect(r2.xmls).toBe(1);
  });
  it(`desiste do XML depois de ${TENTATIVAS_DE_XML} rodadas sem ele`, async () => {
    const { emissor, banco } = cenario(1);
    emissor.semXmlAinda.add(chave(1));
    for (let i = 0; i < TENTATIVAS_DE_XML + 3; i++) await rodarEmpresa(entrada({ versaoAtual: banco.versoes.get('ACN') ?? 0 }), emissor.http, banco);
    expect(emissor.chamadas('GET', '.xml')).toHaveLength(TENTATIVAS_DE_XML);
  });
  it('XML de OUTRA nota não é guardado e a tentativa leva o motivo', async () => {
    const { emissor, banco } = cenario(1);
    emissor.xmlsDeOutraNota.add(chave(1));
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.xmls).toBe(0);
    expect(banco.doc(chave(1))!.xml).toBeNull();
    expect(banco.doc(chave(1))!.xmlErro).toMatch(/não é desta nota/);
  });
  it('página de erro no lugar do XML não é guardada', async () => {
    const { emissor, banco } = cenario(1);
    emissor.forcar(p => p.url.endsWith('.xml'), 200, '<html>Bad gateway</html>');
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.xmls).toBe(0);
    expect(banco.doc(chave(1))!.xml).toBeNull();
  });
  it('erro 500 no XML é registrado com o código e a nota segue para a próxima rodada', async () => {
    const { emissor, banco } = cenario(1);
    emissor.forcar(p => p.url.endsWith('.xml'), 500, '');
    await rodarEmpresa(entrada(), emissor.http, banco);
    expect(banco.doc(chave(1))!.xmlErro).toBe('resposta 500');
  });
});

describe('o banco na memória e o emissor de mentira se comportam como as funções reais', () => {
  it('uma versão menor nunca sobrescreve uma maior', async () => {
    const banco = new BancoNaMemoria();
    const d = (versao: number, manifestacao: string): DocumentoParaGravar => ({ empresa: 'ACN', tipo: 'nfe', chave: chave(1), versao, situacao: 'autorizada', manifestacao, emitente_nome: null, emitente_documento: null, data_emissao: null, cancelada_em: null, cancelamento_motivo: null, carta_correcao_em: null, estado: 'recebida', motivo_estado: null, bruto: {} });
    await banco.gravarDocumentos([d(5, 'ciencia')]);
    await banco.gravarDocumentos([d(3, 'nenhuma')]);
    expect(banco.doc(chave(1))!.manifestacao).toBe('ciencia');
  });
});

describe('resumoDaRodada', () => {
  const base = { empresa: 'ACN', ok: true, parcial: false, erro: null, lidas: 0, ilegiveis: 0, ignoradas: 0, ciencias: 0, falhasDeCiencia: 0, xmls: 0, chamadas: 1, versaoFinal: 0 };
  it('a rodada com erro diz o erro; a boa conta o que fez', () => {
    expect(resumoDaRodada({ ...base, ok: false, erro: 'O emissor recusou o token desta empresa.' })).toBe('ACN: O emissor recusou o token desta empresa.');
    expect(resumoDaRodada({ ...base, lidas: 3, ciencias: 2, xmls: 1 })).toBe('ACN: 3 nota(s) lida(s), 2 ciência(s), 1 XML(s).');
    expect(resumoDaRodada({ ...base, lidas: 1, parcial: true, ilegiveis: 1 })).toContain('rodada parcial');
  });
});

// ── Revisão independente de 23/12/2026 ──
describe('o cursor da versão (B1)', () => {
  it('com o cabeçalho dizendo o máximo do SERVIDOR (350) a leitura NÃO pula notas: as 350 são lidas, página por página', async () => {
    const { emissor, banco } = cenario(350);
    emissor.cabecalhoGlobal = true;
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r.ok).toBe(true);
    expect(banco.docs.size).toBe(350);
    expect(banco.versoes.get('ACN')).toBe(350);
    expect(r.lidas).toBe(350);
    expect(emissor.chamadas('GET', '/nfes_recebidas?')).toHaveLength(4);   // 100 + 100 + 100 + 50
  });
});

describe('uma nota que falha não trava as outras (I1 e I2)', () => {
  it('rede caída SÓ no XML da primeira nota: ela ganha a tentativa e as outras seguem na mesma rodada', async () => {
    const { emissor, banco } = cenario(4, { manifestacao: 'ciencia' }, { manifestacao: 'ciencia' }, { manifestacao: 'ciencia' }, { manifestacao: 'ciencia' });
    emissor.quedaNasChaves.add(chave(1));
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r.ok).toBe(true);
    expect(banco.doc(chave(1))!.xml).toBeNull();
    expect(banco.doc(chave(1))!.xmlTentativas).toBe(1);
    expect(banco.doc(chave(1))!.xmlErro).toContain('falha de rede');
    for (const n of [2, 3, 4]) expect(banco.doc(chave(n))!.xml, 'nota ' + n).not.toBeNull();
    expect(r.xmls).toBe(3);
  });
  it('a mesma nota que cai todas as vezes desiste depois das tentativas e deixa de ocupar a frente da fila', async () => {
    const { emissor, banco } = cenario(2, { manifestacao: 'ciencia' }, { manifestacao: 'ciencia' });
    emissor.quedaNasChaves.add(chave(1));
    for (let i = 0; i < TENTATIVAS_DE_XML + 2; i++) await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(banco.doc(chave(1))!.xmlTentativas).toBe(TENTATIVAS_DE_XML);
    expect(banco.doc(chave(2))!.xml).not.toBeNull();
  });
  it('rede caída na ciência de uma nota conta a tentativa DELA e a rodada segue', async () => {
    const { emissor, banco } = cenario(3);
    emissor.quedaNasChaves.add(chave(1));
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.ok).toBe(true);
    expect(banco.doc(chave(1))!.cienciaTentativas).toBe(1);
    expect(banco.doc(chave(1))!.ciencia).toBe(false);
    expect(banco.doc(chave(2))!.ciencia).toBe(true);
    expect(banco.doc(chave(3))!.ciencia).toBe(true);
    expect(r.falhasDeCiencia).toBe(1);
  });
  it('se o emissor para de responder, a rodada para depois de ' + FALHAS_SEGUIDAS_PARA_PARAR + ' notas seguidas e NÃO gasta a tentativa das outras', async () => {
    const { emissor, banco } = cenario(10, ...Array.from({ length: 10 }, () => ({ manifestacao: 'ciencia' as const })));
    for (let n = 1; n <= 10; n++) emissor.quedaNasChaves.add(chave(n));
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r.ok).toBe(false);
    expect(r.erro).toContain('parou de responder');
    const gastas = [...banco.docs.values()].filter(d => d.xmlTentativas > 0).length;
    expect(gastas).toBe(FALHAS_SEGUIDAS_PARA_PARAR);
  });
  it('na ciência também: com o emissor sem responder a rodada para depois de ' + FALHAS_SEGUIDAS_PARA_PARAR + ' notas e as outras ficam com a tentativa intacta', async () => {
    const { emissor, banco } = cenario(10);
    for (let n = 1; n <= 10; n++) emissor.quedaNasChaves.add(chave(n));
    const r = await rodarEmpresa(entrada(), emissor.http, banco);
    expect(r.ok).toBe(false);
    expect(r.erro).toContain('parou de responder');
    expect([...banco.docs.values()].filter(d => d.cienciaTentativas > 0)).toHaveLength(FALHAS_SEGUIDAS_PARA_PARAR);
  });
  it('uma resposta boa no meio zera a contagem de falhas seguidas', async () => {
    const { emissor, banco } = cenario(6, ...Array.from({ length: 6 }, () => ({ manifestacao: 'ciencia' as const })));
    for (const n of [1, 2, 4, 5]) emissor.quedaNasChaves.add(chave(n));   // falham 1 e 2, responde 3, falham 4 e 5, responde 6
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r.ok).toBe(true);
    expect(r.xmls).toBe(2);
  });
  it('o banco recusar o XML de uma nota (XML curto ou grande demais, FO030) conta como tentativa dessa nota e as outras seguem', async () => {
    const { emissor, banco } = cenario(3, { manifestacao: 'ciencia' }, { manifestacao: 'ciencia' }, { manifestacao: 'ciencia' });
    banco.recusarXmlDe.add(chave(1));
    const r = await rodarEmpresa(entrada({ cienciaAutomatica: false }), emissor.http, banco);
    expect(r.ok).toBe(true);
    expect(banco.doc(chave(1))!.xml).toBeNull();
    expect(banco.doc(chave(1))!.xmlTentativas).toBe(1);
    expect(banco.doc(chave(1))!.xmlErro).toContain('FO030');
    expect(banco.doc(chave(2))!.xml).not.toBeNull();
    expect(r.xmls).toBe(2);
  });
});

// ── Frete (CT-e) e serviço (NFS-e), 24/12/2026 ──
describe('frete e nota de serviço', () => {
  const comExtras = (extras: EntradaDaRodada['extras'] = { cte: 0, nfse: 0 }) => {
    const { emissor, banco } = cenario(1);
    emissor.ctes.push({ chave: chaveCte(1), versao: 40, situacao: 'autorizado', destinatario: '00000000000191' });
    emissor.nfses.push({ chave: chaveNfse(1), versao: 7, situacao: 'autorizado' }, { chave: chaveNfse(2), versao: 9, situacao: 'cancelado' });
    return { emissor, banco, ent: entrada({ extras }) };
  };
  it('lê cada um com o seu cursor, sem ciência, guarda na situação da NF-e e busca o XML', async () => {
    const { emissor, banco, ent } = comExtras();
    const r = await rodarEmpresa(ent, emissor.http, banco);
    expect(r.erro).toBeNull();
    expect([r.ok, r.lidas, r.ctes, r.servicos, r.xmls]).toEqual([true, 1, 1, 2, 3]);
    expect(banco.doc(chaveCte(1))).toMatchObject({ tipo: 'cte', situacao: 'autorizada', manifestacao: 'nenhuma', emitente_nome: 'Transportadora X', estado: 'recebida' });
    expect(banco.doc(chaveNfse(2))).toMatchObject({ tipo: 'nfse', situacao: 'cancelada', cancelamento_motivo: 'Lançada errada', emitente_nome: 'Prestador Y', xml: null });
    expect(banco.doc(chaveNfse(1))!.xml).toContain('NFS' + chaveNfse(1));
    expect([banco.versoesDoTipo.get('ACN|cte'), banco.versoesDoTipo.get('ACN|nfse')]).toEqual([40, 9]);
    expect(emissor.chamadas('POST', 'ctes_recebidas').length + emissor.chamadas('POST', 'nfsens_recebidas').length).toBe(0);
    for (const d of [banco.doc(chaveCte(1))!, banco.doc(chaveNfse(1))!]) expect(Object.keys(d.bruto)).not.toContain('valor_total');
    expect(resumoDaRodada(r)).toBe('ACN: 1 nota(s) lida(s), 1 conhecimento(s) de frete, 2 nota(s) de serviço, 1 ciência(s), 3 XML(s).');
  });
  it('o frete de outro destinatário não fica de lado: quem paga só o XML diz', async () => {
    const { emissor, banco, ent } = comExtras();
    await rodarEmpresa(ent, emissor.http, banco);
    expect(banco.doc(chaveCte(1))!.estado).toBe('recebida');
  });
  it('sem a chave ligada, não pergunta nada de frete nem de serviço', async () => {
    const { emissor, banco, ent } = comExtras({ nfse: 0 });
    await rodarEmpresa(ent, emissor.http, banco);
    expect(emissor.chamadas('GET', 'ctes_recebidas')).toHaveLength(0);
    expect(emissor.chamadas('GET', 'nfsens_recebidas').length).toBeGreaterThan(0);
  });
  it('parte do cursor guardado de cada tipo', async () => {
    const { emissor, banco } = comExtras();
    const r = await rodarEmpresa(entrada({ extras: { cte: 40, nfse: 7 } }), emissor.http, banco);
    expect([r.ctes, r.servicos]).toEqual([0, 1]);
    expect(emissor.chamadas('GET', 'ctes_recebidas')[0].url).toContain('versao=40');
  });
  it('recusa no frete não derruba o serviço nem a nota, e o cursor do frete não anda', async () => {
    const { emissor, banco, ent } = comExtras();
    emissor.forcar(p => p.url.includes('ctes_recebidas'), 403);
    const r = await rodarEmpresa(ent, emissor.http, banco);
    expect(r.ok).toBe(false);
    expect(r.erro).toContain('conhecimentos de frete (CT-e)');
    expect(r.erro).toContain('habilitado no emissor');
    expect([r.lidas, r.servicos]).toEqual([1, 2]);
    expect(banco.versoesDoTipo.has('ACN|cte')).toBe(false);
    expect(banco.versoesDoTipo.get('ACN|nfse')).toBe(9);
    expect(banco.leituras[0].ok).toBe(false);
  });
  it('pedido para esperar no frete para a rodada inteira (o serviço fica para a próxima)', async () => {
    const { emissor, banco, ent } = comExtras();
    emissor.forcar(p => p.url.includes('ctes_recebidas'), 429);
    const r = await rodarEmpresa(ent, emissor.http, banco);
    expect([r.ok, r.parcial]).toEqual([false, true]);
    expect(emissor.chamadas('GET', 'nfsens_recebidas')).toHaveLength(0);
  });
  it('lista que não é lista é falha, nunca "nenhum frete"', async () => {
    const { emissor, banco, ent } = comExtras();
    emissor.forcar(p => p.url.includes('ctes_recebidas?'), 200, '{"erro":1}');
    const r = await rodarEmpresa(ent, emissor.http, banco);
    expect(r.erro).toContain('não devolveu uma lista');
    expect(banco.versoesDoTipo.has('ACN|cte')).toBe(false);
  });
  it('XML de outro documento conta tentativa; chave de serviço com 44 dígitos é ilegível', async () => {
    const { emissor, banco, ent } = comExtras();
    emissor.xmlsDeOutraNota.add(chaveCte(1));
    emissor.nfses.push({ chave: chaveCte(5), versao: 11, situacao: 'autorizado' });
    const r = await rodarEmpresa(ent, emissor.http, banco);
    expect(banco.doc(chaveCte(1))).toMatchObject({ xml: null, xmlTentativas: 1 });
    expect(r.ilegiveis).toBe(1);
  });
  it('o identificador do XML é o de cada tipo', () => {
    const c = chaveCte(1), n = chaveNfse(1);
    expect(xmlEhDaNota(`<cteProc><CTe><infCte Id="CTe${c}"/></CTe></cteProc>`, c, 'cte')).toBe(true);
    expect(xmlEhDaNota(`<NFSe><infNFSe Id="NFS${n}"/></NFSe>`, n, 'nfse')).toBe(true);
    expect(xmlEhDaNota(`<cteProc><CTe><infCte Id="CTe${c}"/></CTe></cteProc>`, c, 'nfe')).toBe(false);
    expect(xmlEhDaNota(`<NFSe><infNFSe Id="NFS${chaveNfse(2)}"/></NFSe>`, n, 'nfse')).toBe(false);
  });
});
