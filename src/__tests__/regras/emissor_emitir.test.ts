// Emissão de nota em TESTE pelo emissor de notas (fatia F3, 23/12/2026). Uma rodada inteira contra um emissor de mentira (que entende o envio com referência, a consulta, a validação
// e a referência repetida) e um banco na memória; dados inventados. Plano local: MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md.
// O banco repete a regra do `registrar` em supabase/sql/emissor_emissao_f3.sql (o que é final não volta atrás; só a autorizada vira cancelada): mudou uma, mudar a outra.
import { describe, it, expect } from 'vitest';
import {
  autorizacaoBasic, SemTempo, lerNota, motivosDoEmissor, rodarEmissoes, tratarAviso, resumoDaRodada, TENTATIVAS_DE_ENVIO, TENTATIVAS_DE_CONSULTA,
  type Http, type PedidoHttp, type RespostaHttp, type Repositorio, type PedidoParaEnviar, type EmissaoEmAndamento, type EmissaoPorRef, type RegistroDaEmissao, type Credenciais, type Situacao,
} from '../../../supabase/functions/emissor-emitir/nucleo';

const BASE = 'https://emissor.exemplo/v2';
const TOKEN = 'token-de-teste';
const CORPO = JSON.stringify({ natureza_operacao: 'VENDA TESTE', items: [{ numero_item: 1, descricao: 'ITEM INVENTADO' }] });
const FINAIS: Situacao[] = ['autorizada', 'rejeitada', 'denegada', 'cancelada', 'erro'];

type NotaNoEmissor = { status: string; consultas: number; corpo: string };

class EmissorDeMentira {
  notas = new Map<string, NotaNoEmissor>();
  pedidos: PedidoHttp[] = [];
  /** Quantas consultas até a nota ser autorizada (1 = já na primeira consulta). */
  processaAte = 1;
  /** Erros de validação que o emissor devolve no envio (nada é guardado). */
  validar: ((corpo: string) => { mensagem?: string; erros?: { mensagem: string; campo?: string }[] } | null) | null = null;
  statusFinal = 'autorizado';
  forcadas: { quando: (p: PedidoHttp) => boolean; status: number; corpo: string; usos: number }[] = [];
  quedaNaRede: ((p: PedidoHttp) => boolean) | null = null;
  usosDaQueda = 0;

  forcar(quando: (p: PedidoHttp) => boolean, status: number, corpo = '{}', usos = Infinity) { this.forcadas.push({ quando, status, corpo, usos }); }
  private r(status: number, corpo: unknown): RespostaHttp { const s = typeof corpo === 'string' ? corpo : JSON.stringify(corpo); return { status, texto: async () => s }; }

  http: Http = async (p) => {
    this.pedidos.push(p);
    if (this.quedaNaRede && this.usosDaQueda > 0 && this.quedaNaRede(p)) { this.usosDaQueda--; throw new Error('rede caída'); }
    const f = this.forcadas.find(x => x.usos > 0 && x.quando(p));
    if (f) { f.usos--; return this.r(f.status, f.corpo); }
    if (p.cabecalhos.Authorization !== autorizacaoBasic(TOKEN)) return this.r(401, 'HTTP Basic: Access denied');
    const url = new URL(p.url);
    const caminho = url.pathname.replace(/^\/v2/, '');
    if (p.metodo === 'POST' && caminho === '/nfe') {
      const ref = url.searchParams.get('ref') ?? '';
      if (this.notas.has(ref)) return this.r(422, { codigo: 'requisicao_invalida', mensagem: `Já existe uma nota com a referência ${ref}` });
      const v = this.validar?.(p.corpo ?? '');
      if (v) return this.r(422, { codigo: 'requisicao_invalida', mensagem: v.mensagem ?? 'Requisição inválida', erros: v.erros });
      this.notas.set(ref, { status: 'processando_autorizacao', consultas: 0, corpo: p.corpo ?? '' });
      return this.r(202, { status: 'processando_autorizacao', cnpj_emitente: '11222333000181', ref });
    }
    const m = caminho.match(/^\/nfe\/([^/]+)$/);
    if (p.metodo === 'GET' && m) {
      const ref = decodeURIComponent(m[1]);
      const n = this.notas.get(ref);
      if (!n) return this.r(404, { codigo: 'nao_encontrado', mensagem: 'Nota fiscal não encontrada' });
      n.consultas++;
      if (n.status === 'processando_autorizacao' && n.consultas >= this.processaAte) n.status = this.statusFinal;
      if (n.status === 'processando_autorizacao') return this.r(200, { status: 'processando_autorizacao', ref });
      return this.r(200, { status: n.status, ref, numero: '1234', serie: '1', chave_nfe: 'NFe' + '3'.repeat(44), protocolo: '999888', status_sefaz: '100', mensagem_sefaz: 'Autorizado o uso da NF-e',
        caminho_xml_nota_fiscal: `/arquivos/${ref}.xml`, caminho_danfe: `/arquivos/${ref}.pdf` });
    }
    return this.r(404, {});
  };
  chamadas(metodo: 'GET' | 'POST') { return this.pedidos.filter(p => p.metodo === metodo); }
}

type Linha = { id: string; empresa: string; ambiente: string; ref: string; situacao: Situacao; tentativas_envio: number; tentativas_consulta: number; payload: string; mensagem?: string; numero?: string; serie?: string; chave?: string; protocolo?: string;
  codigo_status?: string; xml_caminho?: string; danfe_caminho?: string; enviada: boolean; concluida: boolean; resposta?: unknown; reservaEnvio: boolean; reservaConsulta: boolean };

/** O banco na memória. Repete o que as funções do banco fazem (reserva uma vez, final não volta, só a autorizada vira cancelada, a tentativa devolvida). */
class BancoNaMemoria implements Repositorio {
  linhas = new Map<string, Linha>();
  falhar: Partial<Record<keyof Repositorio, string>> = {};
  private seq = 0;
  private falha(m: keyof Repositorio) { if (this.falhar[m]) throw new Error(this.falhar[m]); }

  pedir(extra: Partial<Linha> = {}): Linha {
    const id = `id-${++this.seq}`;
    const l: Linha = { id, empresa: 'ACN', ambiente: 'homologacao', ref: `ACN-${String(this.seq).padStart(8, '0')}abc`, situacao: 'pedida', tentativas_envio: 0, tentativas_consulta: 0, payload: CORPO, enviada: false, concluida: false, reservaEnvio: false, reservaConsulta: false, ...extra };
    this.linhas.set(id, l); return l;
  }
  async reservarEnvios(limite: number): Promise<PedidoParaEnviar[]> {
    this.falha('reservarEnvios');
    const alvo = [...this.linhas.values()].filter(l => l.situacao === 'pedida' && !l.reservaEnvio).slice(0, limite);
    for (const l of alvo) { l.reservaEnvio = true; l.tentativas_envio++; }
    return alvo.map(l => ({ id: l.id, empresa: l.empresa, ambiente: l.ambiente, ref: l.ref, tentativas_envio: l.tentativas_envio, payload: l.payload }));
  }
  async reservarConsultas(limite: number): Promise<EmissaoEmAndamento[]> {
    this.falha('reservarConsultas');
    const alvo = [...this.linhas.values()].filter(l => l.situacao === 'processando' && !l.reservaConsulta).slice(0, limite);
    for (const l of alvo) l.reservaConsulta = true;
    return alvo.map(l => ({ id: l.id, empresa: l.empresa, ambiente: l.ambiente, ref: l.ref, tentativas_consulta: l.tentativas_consulta }));
  }
  async porRef(ref: string): Promise<EmissaoPorRef | null> {
    this.falha('porRef');
    const l = [...this.linhas.values()].find(x => x.ref === ref);
    return l ? { id: l.id, empresa: l.empresa, ambiente: l.ambiente, ref: l.ref, situacao: l.situacao, tentativas_consulta: l.tentativas_consulta } : null;
  }
  async registrar(id: string, r: RegistroDaEmissao): Promise<void> {
    this.falha('registrar');
    const l = this.linhas.get(id)!;
    l.reservaEnvio = false; l.reservaConsulta = false;
    if (FINAIS.includes(l.situacao) && !(l.situacao === 'autorizada' && r.situacao === 'cancelada')) return;
    if (r.devolver_tentativa) l.tentativas_envio = Math.max(0, l.tentativas_envio - 1);
    l.situacao = r.situacao;
    if (r.etapa === 'consulta') l.tentativas_consulta++;
    for (const k of ['numero', 'serie', 'chave', 'protocolo', 'codigo_status', 'xml_caminho', 'danfe_caminho'] as const) if (r[k]) l[k] = r[k];
    if ('mensagem' in r) l.mensagem = r.mensagem;
    if (r.enviada) l.enviada = true;
    if (FINAIS.includes(r.situacao)) l.concluida = true;
    if ('resposta' in r) l.resposta = r.resposta;
  }
}

const credenciais: Credenciais = (empresa, ambiente) => (empresa === 'ACN' && ambiente === 'homologacao' ? { baseDaApi: BASE, token: TOKEN } : null);
const entrada = (extra: { chamadasPorRodada?: number; credenciais?: Credenciais } = {}) => ({ credenciais, ...extra });
const cenario = () => ({ emissor: new EmissorDeMentira(), banco: new BancoNaMemoria() });

describe('os números e a autorização (conta feita à mão)', () => {
  it('Basic = usuário:senha em branco, em base64 (o token é o usuário)', () => {
    expect(autorizacaoBasic('abc')).toBe('Basic YWJjOg==');
    expect(atob(autorizacaoBasic('token-x').slice(6))).toBe('token-x:');
  });
  it('cinco tentativas de envio e duas mil consultas antes de desistir', () => {
    expect(TENTATIVAS_DE_ENVIO).toBe(5);
    expect(TENTATIVAS_DE_CONSULTA).toBe(2000);
  });
});

describe('lerNota: só o status que o emissor documenta muda a situação', () => {
  it('traduz os cinco status conhecidos, com número, série, chave, protocolo e caminhos', () => {
    const base = { numero: 12, serie: 1, chave_nfe: 'C'.repeat(44), protocolo: '77', caminho_xml_nota_fiscal: '/x.xml', caminho_danfe: '/x.pdf', status_sefaz: '100', mensagem_sefaz: 'Autorizado' };
    const a = lerNota(JSON.stringify({ ...base, status: 'autorizado' }))!;
    expect(a).toMatchObject({ situacao: 'autorizada', numero: '12', serie: '1', chave: 'C'.repeat(44), protocolo: '77', xml_caminho: '/x.xml', danfe_caminho: '/x.pdf', codigo_status: '100', mensagem: 'Autorizado' });
    expect(lerNota(JSON.stringify({ status: 'processando_autorizacao' }))!.situacao).toBe('processando');
    expect(lerNota(JSON.stringify({ status: 'erro_autorizacao', mensagem_sefaz: 'Rejeição 225' }))).toMatchObject({ situacao: 'rejeitada', mensagem: 'Rejeição 225' });
    expect(lerNota(JSON.stringify({ status: 'denegado' }))!.situacao).toBe('denegada');
    expect(lerNota(JSON.stringify({ status: 'cancelado' }))!.situacao).toBe('cancelada');
  });
  it('status que não conhece NUNCA vira autorizada: continua processando e a frase diz qual foi', () => {
    for (const status of ['autorizada', 'AUTORIZADO', 'ok', 'sucesso', '']) {
      const n = lerNota(JSON.stringify({ status }))!;
      expect(n.situacao, status).toBe('processando');
      expect(n.mensagem).toContain('Situação não reconhecida');
    }
    expect(lerNota(JSON.stringify({}))!.situacao).toBe('processando');
  });
  it('corpo que não é JSON ou não é objeto devolve nulo (o chamador decide), nunca uma nota inventada', () => {
    for (const c of ['', 'texto', '[]', '12', 'null']) expect(lerNota(c), c).toBeNull();
  });
  it('rejeitada sem mensagem ganha uma frase, para a tela nunca mostrar vazio', () => {
    expect(lerNota(JSON.stringify({ status: 'erro_autorizacao' }))!.mensagem).toContain('rejeitou');
  });
});

describe('motivosDoEmissor', () => {
  it('junta a mensagem e cada erro, com o campo na frente', () => {
    expect(motivosDoEmissor({ mensagem: 'Requisição inválida', erros: [{ mensagem: 'obrigatório', campo: 'natureza_operacao' }, { mensagem: 'inválido' }, 'texto solto'] }))
      .toBe('Requisição inválida · natureza_operacao: obrigatório · inválido · texto solto');
  });
  it('sem nada devolve vazio, e o texto enorme é cortado', () => {
    expect(motivosDoEmissor(null)).toBe(''); expect(motivosDoEmissor({})).toBe('');
    expect(motivosDoEmissor({ mensagem: 'x'.repeat(5000) }).length).toBe(1500);
  });
});

describe('enviar e consultar', () => {
  it('o pedido vai com a referência, em Basic, e o corpo EXATAMENTE como está guardado', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    const r = await rodarEmissoes(entrada(), emissor.http, banco);
    expect(r.ok).toBe(true); expect(r.enviadas).toBe(1);
    const post = emissor.chamadas('POST')[0];
    expect(post.url).toBe(`${BASE}/nfe?ref=${encodeURIComponent(l.ref)}`);
    expect(post.corpo).toBe(CORPO);
    expect(post.cabecalhos.Authorization).toBe(autorizacaoBasic(TOKEN));
    expect(post.cabecalhos['Content-Type']).toBe('application/json');
    expect(l.situacao).toBe('processando'); expect(l.enviada).toBe(true); expect(l.concluida).toBe(false);
  });
  it('na rodada seguinte consulta e a nota fica autorizada, com tudo o que o emissor devolveu', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    await rodarEmissoes(entrada(), emissor.http, banco);
    const r = await rodarEmissoes(entrada(), emissor.http, banco);
    expect(r.consultadas).toBe(1); expect(r.autorizadas).toBe(1);
    expect(l).toMatchObject({ situacao: 'autorizada', numero: '1234', serie: '1', protocolo: '999888', codigo_status: '100', concluida: true });
    expect(l.xml_caminho).toBe(`/arquivos/${l.ref}.xml`); expect(l.danfe_caminho).toBe(`/arquivos/${l.ref}.pdf`);
    expect(emissor.chamadas('GET')[0].url).toBe(`${BASE}/nfe/${encodeURIComponent(l.ref)}`);
  });
  it('enquanto o emissor processa, continua "processando" e consulta de novo na rodada seguinte', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    emissor.processaAte = 3;
    await rodarEmissoes(entrada(), emissor.http, banco);
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('processando');
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('processando');
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('autorizada');
    expect(l.tentativas_consulta).toBe(3);
  });
  it('uma nota já final não é consultada nem enviada de novo', async () => {
    const { emissor, banco } = cenario(); banco.pedir();
    for (let i = 0; i < 3; i++) await rodarEmissoes(entrada(), emissor.http, banco);
    expect(emissor.chamadas('POST')).toHaveLength(1);
    expect(emissor.chamadas('GET')).toHaveLength(1);
  });
  it('o pedido de OUTRA empresa sem token fica "pedida", sem gastar a tentativa e sem chamar o emissor', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ empresa: 'DETECH' });
    const r = await rodarEmissoes(entrada(), emissor.http, banco);
    expect(r.ok).toBe(true);
    expect(emissor.pedidos).toHaveLength(0);
    expect(l.situacao).toBe('pedida'); expect(l.tentativas_envio).toBe(0); expect(l.mensagem).toContain('ainda não tem token');
  });
  it('endereço do emissor que não é https é tratado como "sem configuração"', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    await rodarEmissoes({ credenciais: () => ({ baseDaApi: 'http://emissor.exemplo/v2', token: TOKEN }) }, emissor.http, banco);
    expect(emissor.pedidos).toHaveLength(0); expect(l.tentativas_envio).toBe(0);
  });
  it('pedido de outro ambiente (produção) NUNCA é enviado: vira erro visível, sem nenhuma chamada', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ ambiente: 'producao' });
    await rodarEmissoes({ credenciais: () => ({ baseDaApi: BASE, token: TOKEN }) }, emissor.http, banco);
    expect(emissor.pedidos).toHaveLength(0);
    expect(l.situacao).toBe('erro'); expect(l.mensagem).toContain('produção ainda não está liberada');
  });
});

describe('a validação do emissor vira "rejeitada" com os motivos dele', () => {
  it('erro de validação: rejeitada, com cada motivo, sem hora de envio e depois de perguntar se a nota já existia', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    emissor.validar = () => ({ mensagem: 'Requisição inválida', erros: [{ mensagem: 'campo obrigatório', campo: 'natureza_operacao' }, { mensagem: 'NCM inválido', campo: 'items[0].codigo_ncm' }] });
    const r = await rodarEmissoes(entrada(), emissor.http, banco);
    expect(r.rejeitadas).toBe(1);
    expect(l.situacao).toBe('rejeitada'); expect(l.enviada).toBe(false); expect(l.concluida).toBe(true);
    expect(l.mensagem).toBe('Requisição inválida · natureza_operacao: campo obrigatório · items[0].codigo_ncm: NCM inválido');
    expect(l.codigo_status).toBe('http_422');
    expect(emissor.chamadas('GET')).toHaveLength(1);   // perguntou antes de desistir
  });
  it('recusa sem corpo explicativo ainda diz o código da resposta (nunca uma frase vazia)', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    emissor.forcar(p => p.metodo === 'POST', 400, 'Bad request', 1);
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('rejeitada'); expect(l.mensagem).toContain('resposta 400');
  });
  it('a recusa por "referência já usada" adota a situação que o emissor já tem em vez de dar a nota por rejeitada', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    emissor.notas.set(l.ref, { status: 'autorizado', consultas: 0, corpo: CORPO });   // a nota já existe lá (um envio anterior chegou)
    const r = await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('autorizada'); expect(l.enviada).toBe(true);
    expect(r.autorizadas).toBe(1);
  });
});

describe('falha do envio: consulta antes de reenviar, e nunca cria duas notas', () => {
  it('a resposta se perdeu mas o emissor recebeu: na tentativa seguinte pergunta primeiro e NÃO envia de novo', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    emissor.quedaNaRede = p => p.metodo === 'POST'; emissor.usosDaQueda = 1;
    // o POST chega ao emissor (a nota nasce lá), mas a resposta se perde: simula guardando a nota e lançando
    const original = emissor.http;
    emissor.http = async (p) => { const resp = await original(p).catch(() => null); if (!resp) { emissor.notas.set(l.ref, { status: 'processando_autorizacao', consultas: 0, corpo: CORPO }); throw new Error('rede caída'); } return resp; };
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('pedida'); expect(l.tentativas_envio).toBe(1); expect(l.mensagem).toContain('Falha ao enviar');
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(emissor.chamadas('POST')).toHaveLength(1);   // continua UM só
    expect(l.situacao).not.toBe('pedida'); expect(l.enviada).toBe(true);
  });
  it('se a primeira tentativa de fato não chegou (404 na pergunta), a segunda envia', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    emissor.quedaNaRede = p => p.metodo === 'POST'; emissor.usosDaQueda = 1;
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('pedida');
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(emissor.chamadas('GET').length).toBeGreaterThanOrEqual(1);
    expect(emissor.chamadas('POST')).toHaveLength(2);
    expect(l.situacao).toBe('processando');
  });
  it('resposta 5xx também conta tentativa, e na quinta o pedido vira erro visível (nunca fica para sempre)', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    emissor.forcar(p => p.metodo === 'POST', 500, 'erro interno');
    for (let i = 0; i < TENTATIVAS_DE_ENVIO; i++) await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('erro');
    expect(l.mensagem).toContain(`depois de ${TENTATIVAS_DE_ENVIO} tentativas`);
    expect(l.tentativas_envio).toBe(TENTATIVAS_DE_ENVIO);
  });
  it('resposta de sucesso que não dá para ler continua "processando" (será consultada), nunca autorizada', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    emissor.forcar(p => p.metodo === 'POST', 202, '<html>ok</html>', 1);
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('processando'); expect(l.enviada).toBe(true); expect(l.mensagem).toContain('não foi reconhecida');
  });
});

describe('credencial e ambiente: nada sai sem token, sem https ou fora do teste', () => {
  it('a emissão de PRODUÇÃO que já estava processando nunca é consultada (nem com credencial para qualquer ambiente)', async () => {
    const { emissor, banco } = cenario();
    banco.pedir({ ambiente: 'producao', situacao: 'processando', enviada: true });
    const qualquer: Credenciais = () => ({ baseDaApi: BASE, token: TOKEN });
    await rodarEmissoes({ credenciais: qualquer }, emissor.http, banco);
    expect(emissor.pedidos).toHaveLength(0);
  });
  it('token em branco ou só espaços vale como "sem token": nada é chamado e a tentativa volta', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    await rodarEmissoes({ credenciais: () => ({ baseDaApi: BASE, token: '   ' }) }, emissor.http, banco);
    expect(emissor.pedidos).toHaveLength(0); expect(l.tentativas_envio).toBe(0); expect(l.mensagem).toContain('ainda não tem token');
  });
  it('token recusado vem como 401 OU 403 (os dois param a rodada com a frase do token)', async () => {
    for (const status of [401, 403]) {
      const { emissor, banco } = cenario(); const l = banco.pedir();
      emissor.forcar(() => true, status, 'negado');
      const r = await rodarEmissoes(entrada(), emissor.http, banco);
      expect(r.erro, String(status)).toContain('recusou o token'); expect(l.tentativas_envio).toBe(0);
    }
  });
  it('a consulta que o emissor responde com erro (500) NUNCA vale como nota, mesmo que o corpo diga "autorizado"', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ situacao: 'processando', enviada: true });
    emissor.forcar(p => p.metodo === 'GET', 500, JSON.stringify({ status: 'autorizado', numero: '999' }), 1);
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('processando'); expect(l.numero).toBeUndefined(); expect(l.mensagem).toContain('Consulta sem resposta útil');
  });
});

describe('revisão independente de 23/12/2026', () => {
  it('o tempo da função acabando para a rodada e devolve a tentativa: o pedido NÃO gasta tentativa por culpa do relógio', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir(); const l2 = banco.pedir();
    const semTempo: Http = async () => { throw new SemTempo('o tempo da função acabou'); };
    const r = await rodarEmissoes(entrada(), semTempo, banco);
    expect(r.parcial).toBe(true); expect(r.erro).toBeNull();
    expect(l.situacao).toBe('pedida'); expect(l.tentativas_envio).toBe(0); expect(l2.tentativas_envio).toBe(0);
    expect(emissor.pedidos).toHaveLength(0);
  });
  it('na ÚLTIMA tentativa o núcleo pergunta ao emissor antes de gravar "erro": a nota que chegou e só perdeu a resposta é adotada', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ tentativas_envio: TENTATIVAS_DE_ENVIO - 1 });
    emissor.notas.set(l.ref, { status: 'processando_autorizacao', consultas: 0, corpo: CORPO });   // o pedido chegou lá, só a resposta se perdeu
    emissor.forcar(p => p.metodo === 'GET', 404, '{}', 1);   // a pergunta de antes do envio não a achou (ainda)
    emissor.forcar(p => p.metodo === 'POST', 500, 'x');
    const r = await rodarEmissoes(entrada(), emissor.http, banco);
    expect(r.erros).toBe(0); expect(l.situacao).not.toBe('erro'); expect(l.enviada).toBe(true);
  });
  it('na quinta tentativa sem nota no emissor o pedido vira erro (e só depois de perguntar)', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ tentativas_envio: TENTATIVAS_DE_ENVIO - 1 });
    emissor.forcar(p => p.metodo === 'POST', 500, 'x');
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('erro'); expect(emissor.chamadas('GET').length).toBeGreaterThanOrEqual(1);
  });
  it('404, 408 e 425 no ENVIO são falha passageira (endereço errado, emissor sem tempo): o pedido continua "pedida", nunca vira rejeitada', async () => {
    for (const status of [404, 408, 425]) {
      const { emissor, banco } = cenario(); const l = banco.pedir();
      emissor.forcar(p => p.metodo === 'POST', status, '{}', 1);
      await rodarEmissoes(entrada(), emissor.http, banco);
      expect(l.situacao, String(status)).toBe('pedida'); expect(l.mensagem).toContain('Falha ao enviar');
    }
  });
  it('a nota que o emissor deixa "processando" para sempre chega a um erro visível depois de ' + TENTATIVAS_DE_CONSULTA + ' consultas', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ situacao: 'processando', enviada: true, tentativas_consulta: TENTATIVAS_DE_CONSULTA - 1 });
    emissor.notas.set(l.ref, { status: 'processando_autorizacao', consultas: 0, corpo: CORPO }); emissor.processaAte = 999999;
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('erro'); expect(l.mensagem).toContain('não deu resposta final');
  });
  it('uma nota autorizada SEM texto limpa a frase velha ("Falha ao enviar…") em vez de herdá-la', () => {
    const n = lerNota(JSON.stringify({ status: 'autorizado', numero: 7 }))!;
    expect(n.situacao).toBe('autorizada'); expect(n.mensagem).toBe('');
    expect('mensagem' in JSON.parse(JSON.stringify(n))).toBe(true);
  });
});

describe('o que NÃO queima as tentativas do pedido (token, limite e teto)', () => {
  it('token recusado: a rodada para com a frase, o pedido volta a "pedida" e a tentativa volta', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir(); const l2 = banco.pedir();
    emissor.forcar(() => true, 401, 'Access denied');
    const r = await rodarEmissoes(entrada(), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toContain('recusou o token');
    expect(l.situacao).toBe('pedida'); expect(l.tentativas_envio).toBe(0); expect(l.mensagem).toContain('recusou o token');
    expect(l2.tentativas_envio).toBe(0);   // o resto do lote que a reserva pegou também recebe a tentativa de volta
    expect(emissor.chamadas('POST')).toHaveLength(1);
  });
  it('o token recusado de UMA empresa não derruba a outra na mesma rodada', async () => {
    const { emissor, banco } = cenario();
    const a = banco.pedir({ empresa: 'DETECH' }); const b = banco.pedir({ empresa: 'ACN' }); const a2 = banco.pedir({ empresa: 'DETECH' });
    const duas: Credenciais = (empresa, ambiente) => (ambiente !== 'homologacao' ? null : empresa === 'ACN' ? { baseDaApi: BASE, token: TOKEN } : { baseDaApi: BASE, token: 'token-errado' });
    const r = await rodarEmissoes({ credenciais: duas }, emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.parcial).toBe(true); expect(r.erro).toContain('recusou o token'); expect(r.erro).toContain('empresa DETECH');
    expect(b.situacao).toBe('processando');   // a ACN foi enviada
    expect(a.situacao).toBe('pedida'); expect(a.tentativas_envio).toBe(0);
    expect(a2.situacao).toBe('pedida'); expect(a2.tentativas_envio).toBe(0);   // o outro pedido da DETECH nem foi tentado e a tentativa volta
    expect(emissor.chamadas('POST').filter(p => p.cabecalhos.Authorization !== autorizacaoBasic(TOKEN))).toHaveLength(1);
  });
  it('limite de pedidos por minuto (429): para, e as tentativas voltam', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir(); const l2 = banco.pedir();
    emissor.forcar(() => true, 429, 'limite');
    const r = await rodarEmissoes(entrada(), emissor.http, banco);
    expect(r.parcial).toBe(true); expect(r.erro).toContain('pediu para esperar');
    expect(l.tentativas_envio).toBe(0); expect(l2.tentativas_envio).toBe(0); expect(l.situacao).toBe('pedida');
  });
  it('o teto de chamadas da rodada para sem erro e devolve a tentativa dos pedidos que não foram alcançados', async () => {
    const { emissor, banco } = cenario(); const ls = [banco.pedir(), banco.pedir(), banco.pedir()];
    const r = await rodarEmissoes(entrada({ chamadasPorRodada: 1 }), emissor.http, banco);
    expect(r.ok).toBe(true); expect(r.parcial).toBe(true); expect(r.erro).toBeNull();
    expect(emissor.chamadas('POST')).toHaveLength(1);
    expect(ls.map(l => l.situacao)).toEqual(['processando', 'pedida', 'pedida']);
    expect(ls[1].tentativas_envio).toBe(0); expect(ls[2].tentativas_envio).toBe(0);
  });
});

describe('o que o emissor diz na consulta', () => {
  it('rejeitada pela Fazenda: guarda o motivo; denegada e cancelada também', async () => {
    for (const [statusFinal, situacao] of [['erro_autorizacao', 'rejeitada'], ['denegado', 'denegada'], ['cancelado', 'cancelada']] as const) {
      const { emissor, banco } = cenario(); const l = banco.pedir();
      emissor.statusFinal = statusFinal;
      await rodarEmissoes(entrada(), emissor.http, banco); await rodarEmissoes(entrada(), emissor.http, banco);
      expect(l.situacao, statusFinal).toBe(situacao);
      expect(l.concluida).toBe(true);
    }
  });
  it('a autorizada pode virar cancelada, mas a cancelada nunca volta, e nada final volta a "processando"', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    await rodarEmissoes(entrada(), emissor.http, banco); await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('autorizada');
    await banco.registrar(l.id, { situacao: 'processando', etapa: 'consulta' });
    expect(l.situacao).toBe('autorizada');
    await banco.registrar(l.id, { situacao: 'cancelada', etapa: 'consulta', mensagem: 'cancelada' });
    expect(l.situacao).toBe('cancelada');
    await banco.registrar(l.id, { situacao: 'autorizada', etapa: 'consulta' });
    expect(l.situacao).toBe('cancelada');
  });
  it('status que o núcleo não conhece continua processando e diz qual', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    await rodarEmissoes(entrada(), emissor.http, banco);
    emissor.forcar(p => p.metodo === 'GET', 200, JSON.stringify({ status: 'status_novo_do_emissor' }), 1);
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('processando'); expect(l.mensagem).toContain('status_novo_do_emissor');
  });
  it('consulta que não dá resposta útil (404, 5xx, rede) NÃO muda a situação: continua processando com a frase', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir();
    await rodarEmissoes(entrada(), emissor.http, banco);
    for (const [status, corpo] of [[404, '{}'], [500, 'x'], [200, 'não é json']] as const) {
      emissor.forcar(p => p.metodo === 'GET', status, corpo, 1);
      await rodarEmissoes(entrada(), emissor.http, banco);
      expect(l.situacao, String(status)).toBe('processando');
      expect(l.mensagem).toContain('Consulta sem resposta útil');
    }
    emissor.quedaNaRede = p => p.metodo === 'GET'; emissor.usosDaQueda = 1;
    await rodarEmissoes(entrada(), emissor.http, banco);
    expect(l.situacao).toBe('processando');
  });
  it('depois de ' + TENTATIVAS_DE_CONSULTA + ' consultas sem resposta final vira erro visível', async () => {
    const { emissor, banco } = cenario(); banco.pedir({ situacao: 'processando', tentativas_consulta: TENTATIVAS_DE_CONSULTA - 1, enviada: true });
    emissor.forcar(p => p.metodo === 'GET', 404, '{}');
    await rodarEmissoes(entrada(), emissor.http, banco);
    const l = [...banco.linhas.values()][0];
    expect(l.situacao).toBe('erro'); expect(l.mensagem).toContain('não deu resposta final');
  });
});

describe('o aviso do emissor (webhook): só a referência conta, a verdade vem da consulta', () => {
  it('acha a emissão pela referência, CONSULTA e registra o que o emissor disse', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ situacao: 'processando', enviada: true });
    emissor.notas.set(l.ref, { status: 'autorizado', consultas: 0, corpo: CORPO });
    const r = await tratarAviso(l.ref, entrada(), emissor.http, banco);
    expect(r).toEqual({ achou: true, situacao: 'autorizada', erro: null });
    expect(l.situacao).toBe('autorizada');
    expect(emissor.chamadas('GET')).toHaveLength(1);
  });
  it('o aviso NÃO é a fonte: com o emissor dizendo "processando" a nota não vira autorizada nem por aviso que afirme isso', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ situacao: 'processando', enviada: true });
    emissor.notas.set(l.ref, { status: 'processando_autorizacao', consultas: 0, corpo: CORPO });
    emissor.processaAte = 99;
    const r = await tratarAviso(l.ref, entrada(), emissor.http, banco);
    expect(r.situacao).toBe('processando'); expect(l.situacao).toBe('processando');
  });
  it('referência desconhecida, torta ou de outro ambiente é ignorada sem erro e sem chamar o emissor', async () => {
    const { emissor, banco } = cenario(); banco.pedir({ ambiente: 'producao', ref: 'ACN-producao0001' });
    for (const ref of ['ACN-naoexiste0001', '', 'curta', 'tem espaço e símbolo!', null, undefined, 123, { a: 1 }, 'ACN-producao0001']) {
      const r = await tratarAviso(ref, entrada(), emissor.http, banco);
      expect(r, String(ref)).toEqual({ achou: false, situacao: null, erro: null });
    }
    expect(emissor.pedidos).toHaveLength(0);
  });
  it('emissor que responde mal ao aviso: o erro volta e a situação NÃO muda', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ situacao: 'processando', enviada: true });
    emissor.forcar(() => true, 500, 'x');
    const r = await tratarAviso(l.ref, entrada(), emissor.http, banco);
    expect(r.erro).toContain('500'); expect(l.situacao).toBe('processando');
    const r2 = await tratarAviso(l.ref, entrada({ credenciais: () => null }), emissor.http, banco);
    expect(r2.erro).toContain('não tem token'); expect(l.situacao).toBe('processando');
  });
  it('referência torta nem chega a ser procurada no banco', async () => {
    const { emissor, banco } = cenario(); let procuras = 0;
    const original = banco.porRef.bind(banco); banco.porRef = async (ref: string) => { procuras++; return original(ref); };
    for (const ref of ["a'; drop table x; --", 'tem espaço aqui', 'curta', '../../etc/passwd', 'x'.repeat(61)]) await tratarAviso(ref, entrada(), emissor.http, banco);
    expect(procuras).toBe(0);
  });
  it('falha de rede na consulta do aviso volta como erro, sem lançar', async () => {
    const { emissor, banco } = cenario(); const l = banco.pedir({ situacao: 'processando', enviada: true });
    emissor.quedaNaRede = () => true; emissor.usosDaQueda = 1;
    const r = await tratarAviso(l.ref, entrada(), emissor.http, banco);
    expect(r.erro).toContain('rede caída'); expect(l.situacao).toBe('processando');
  });
});

describe('quando o banco falha', () => {
  it('banco que recusa reservar: a rodada acaba com o erro e nenhuma chamada ao emissor', async () => {
    const { emissor, banco } = cenario(); banco.pedir(); banco.falhar.reservarEnvios = 'banco fora';
    const r = await rodarEmissoes(entrada(), emissor.http, banco);
    expect(r.ok).toBe(false); expect(r.erro).toBe('banco fora'); expect(emissor.pedidos).toHaveLength(0);
  });
});

describe('resumoDaRodada', () => {
  it('diz o que aconteceu, e "nada a fazer" quando não há nada', () => {
    const base = { ok: true, parcial: false, erro: null, enviadas: 0, consultadas: 0, autorizadas: 0, rejeitadas: 0, erros: 0, chamadas: 0 };
    expect(resumoDaRodada(base)).toBe('Emissão de teste: nada a fazer agora.');
    expect(resumoDaRodada({ ...base, enviadas: 2, autorizadas: 1, rejeitadas: 1, parcial: true })).toBe('Emissão de teste: 2 enviada(s), 1 autorizada(s), 1 rejeitada(s), rodada parcial.');
    expect(resumoDaRodada({ ...base, ok: false, erro: 'O emissor recusou o token desta empresa (confira o token e o ambiente).' })).toContain('recusou o token');
  });
});
