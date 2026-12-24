// Núcleo da EMISSÃO de nota em TESTE pelo emissor de notas (fatia F3 do plano da integração, 23/12/2026; plano local em MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md).
//
// PURO de propósito (como o da recepção): não usa Deno, banco nem rede. Quem fala com a rede (`Http`) e com o banco (`Repositorio`) entra por parâmetro, de modo que o teste
// (src/__tests__/regras/emissor_emitir.test.ts) roda uma rodada inteira contra um emissor de mentira e um banco na memória. O `index.ts` só liga as pontas de verdade.
//
// O que a rodada faz: (1) ENVIA os pedidos que alguém fez ("pedida"); (2) CONSULTA as que o emissor ainda está processando. O aviso do emissor (webhook) só diz QUAL referência mudou:
// o estado verdadeiro vem sempre da consulta, nunca do corpo do aviso (o aviso não tem assinatura que prove a origem).
//
// Regras que o teste confere (cada uma tem o seu defeito plantado em ferramentas/teste_fiscal/plantar_defeitos_emissor_emitir.cjs):
//   • SÓ o ambiente de teste: pedido de outro ambiente nunca é enviado (e o banco também só aceita teste);
//   • a referência é nossa e única: repetir o envio nunca cria duas notas. Antes de reenviar um pedido que já foi tentado, pergunta ao emissor se a nota já existe (consulta-antes-de-reenviar);
//   • o que o emissor devolve nunca vira "autorizada" por suposição: só o status conhecido e explícito; status desconhecido continua "processando", com a frase dizendo qual;
//   • resposta de erro de validação vira "rejeitada" COM os motivos do emissor (nunca uma frase genérica); só depois de perguntar se a nota já existia;
//   • token recusado, limite de pedidos e rede fora NÃO queimam as tentativas do pedido; cinco tentativas reais sem sucesso viram "erro", visível na tela;
//   • o corpo da nota vai ao emissor exatamente como está guardado (o servidor não o altera).

export type Ambiente = 'homologacao';
export type Situacao = 'pedida' | 'processando' | 'autorizada' | 'rejeitada' | 'denegada' | 'cancelada' | 'erro';

/** Quantas vezes se tenta ENVIAR um pedido antes de desistir e deixar o erro visível. */
export const TENTATIVAS_DE_ENVIO = 5;
/** Quantas consultas sem resposta final antes de desistir (a rotina consulta uma vez por minuto: bem mais de um dia). */
export const TENTATIVAS_DE_CONSULTA = 2000;
/** Teto de chamadas por rodada, bem abaixo dos 100 por minuto do emissor. */
export const CHAMADAS_POR_RODADA = 40;
export const PEDIDOS_POR_ETAPA = 10;

// ── A rede ─────────────────────────────────────────────────────────────────────────────────────────
export type PedidoHttp = { metodo: 'GET' | 'POST'; url: string; cabecalhos: Record<string, string>; corpo?: string };
export type RespostaHttp = { status: number; texto(): Promise<string> };
export type Http = (pedido: PedidoHttp) => Promise<RespostaHttp>;

/** O emissor autentica por HTTP Basic: o token da empresa é o usuário e a senha fica em branco. (Repetido aqui de propósito: cada função de servidor é um pacote à parte.) */
export function autorizacaoBasic(token: string): string {
  return 'Basic ' + btoa(token + ':');
}

// ── O banco ────────────────────────────────────────────────────────────────────────────────────────
export type PedidoParaEnviar = { id: string; empresa: string; ambiente: string; ref: string; tentativas_envio: number; payload: string };
export type EmissaoEmAndamento = { id: string; empresa: string; ambiente: string; ref: string; tentativas_consulta: number };
export type EmissaoPorRef = { id: string; empresa: string; ambiente: string; ref: string; situacao: string; tentativas_consulta: number };

export type RegistroDaEmissao = {
  situacao: Situacao;
  etapa: 'envio' | 'consulta';
  /** O emissor recebeu o pedido (a hora de envio só se marca nesse caso). */
  enviada?: boolean;
  /** Devolve a tentativa de envio que a reserva gastou: usado quando a falha não foi culpa do pedido (token, limite de pedidos, rede). */
  devolver_tentativa?: boolean;
  numero?: string; serie?: string; chave?: string; protocolo?: string;
  mensagem?: string; codigo_status?: string; xml_caminho?: string; danfe_caminho?: string;
  resposta?: unknown;
};

export interface Repositorio {
  /** Reserva os pedidos "pedida" (só de empresa com a emissão de teste ligada). Cada reserva gasta uma tentativa de envio. */
  reservarEnvios(limite: number): Promise<PedidoParaEnviar[]>;
  /** Reserva as emissões "processando" para perguntar a situação. */
  reservarConsultas(limite: number): Promise<EmissaoEmAndamento[]>;
  porRef(ref: string): Promise<EmissaoPorRef | null>;
  /** A única porta que muda a situação. O que já é final não volta atrás; só a autorizada pode virar cancelada. */
  registrar(id: string, r: RegistroDaEmissao): Promise<void>;
}

/** De onde vêm o endereço e o token de cada empresa e ambiente (segredos do servidor). Sem token ou sem https, devolve `null`: nada é chamado. */
export type Credenciais = (empresa: string, ambiente: string) => { baseDaApi: string; token: string } | null;

// ── Ler a resposta do emissor (sem confiar nela) ────────────────────────────────────────────────────
const objeto = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null);
const texto = (x: unknown): string | undefined => (typeof x === 'string' && x.trim() ? x.trim() : typeof x === 'number' ? String(x) : undefined);

export type NotaLida = Omit<RegistroDaEmissao, 'etapa' | 'enviada' | 'devolver_tentativa'>;

/** Os motivos que o emissor deu (campo `mensagem` e a lista `erros`), numa frase só. Vazio se nenhum veio. */
export function motivosDoEmissor(o: Record<string, unknown> | null): string {
  if (!o) return '';
  const partes: string[] = [];
  const m = texto(o.mensagem_sefaz) || texto(o.mensagem);
  if (m) partes.push(m);
  if (Array.isArray(o.erros)) {
    for (const e of o.erros) {
      const eo = objeto(e);
      const msg = eo ? (texto(eo.mensagem) || texto(eo.message)) : texto(e);
      const campo = eo ? texto(eo.campo) : undefined;
      if (msg) partes.push(campo ? `${campo}: ${msg}` : msg);
    }
  }
  return partes.join(' · ').slice(0, 1500);
}

/**
 * Lê o corpo de uma resposta de nota (envio ou consulta). Só os status que o emissor documenta mudam a situação; qualquer outro texto continua "processando" e a frase diz qual foi:
 * nunca se supõe que a nota foi autorizada. Corpo que não é JSON devolve `null` (o chamador decide).
 */
export function lerNota(corpo: string): NotaLida | null {
  let json: unknown;
  try { json = JSON.parse(corpo); } catch { return null; }
  const o = objeto(json);
  if (!o) return null;
  const st = texto(o.status) || '';
  const comum: NotaLida = {
    situacao: 'processando',
    numero: texto(o.numero), serie: texto(o.serie), chave: texto(o.chave_nfe) || texto(o.chave), protocolo: texto(o.protocolo),
    codigo_status: texto(o.status_sefaz) || st || undefined,
    xml_caminho: texto(o.caminho_xml_nota_fiscal), danfe_caminho: texto(o.caminho_danfe),
    mensagem: motivosDoEmissor(o) || undefined,
    resposta: o,
  };
  if (st === 'autorizado') return { ...comum, situacao: 'autorizada', mensagem: comum.mensagem ?? '' };   // '' limpa a frase de uma falha anterior
  if (st === 'processando_autorizacao') return { ...comum, situacao: 'processando', mensagem: comum.mensagem || 'O emissor está processando a nota.' };
  if (st === 'erro_autorizacao') return { ...comum, situacao: 'rejeitada', mensagem: comum.mensagem || 'A Fazenda rejeitou a nota (sem detalhe).' };
  if (st === 'denegado') return { ...comum, situacao: 'denegada', mensagem: comum.mensagem || 'A Fazenda denegou o uso da nota.' };
  if (st === 'cancelado') return { ...comum, situacao: 'cancelada', mensagem: comum.mensagem || 'Nota cancelada.' };
  return { ...comum, situacao: 'processando', mensagem: `Situação não reconhecida do emissor: ${st || '(sem status)'}. A nota continua sendo consultada.` };
}

// ── A rodada ───────────────────────────────────────────────────────────────────────────────────────
export type EntradaDaRodada = { credenciais: Credenciais; chamadasPorRodada?: number };

export type ResultadoDaRodada = {
  ok: boolean;
  /** A rodada parou antes de acabar (limite de pedidos ou teto de chamadas): o que faltar segue na rodada seguinte. */
  parcial: boolean;
  erro: string | null;
  enviadas: number;
  consultadas: number;
  autorizadas: number;
  rejeitadas: number;
  erros: number;
  chamadas: number;
};

/** A função de servidor tem tempo limitado: quando acaba, a rede lança isto e a rodada PARA (como no teto de chamadas): nenhum pedido gasta tentativa por culpa do relógio. */
export class SemTempo extends Error {}

class ParadaDaRodada extends Error {
  motivo: 'teto' | 'limite' | 'token';
  // sem "propriedade no construtor": o projeto liga `erasableSyntaxOnly`
  constructor(motivo: 'teto' | 'limite' | 'token', mensagem: string) { super(mensagem); this.motivo = motivo; }
}

export async function rodarEmissoes(ent: EntradaDaRodada, http: Http, repo: Repositorio): Promise<ResultadoDaRodada> {
  const r: ResultadoDaRodada = { ok: false, parcial: false, erro: null, enviadas: 0, consultadas: 0, autorizadas: 0, rejeitadas: 0, erros: 0, chamadas: 0 };
  const teto = ent.chamadasPorRodada ?? CHAMADAS_POR_RODADA;
  const contar = (s: Situacao) => { if (s === 'autorizada') r.autorizadas++; else if (s === 'rejeitada' || s === 'denegada') r.rejeitadas++; else if (s === 'erro') r.erros++; };

  const chamar = async (cred: { baseDaApi: string; token: string }, metodo: 'GET' | 'POST', caminho: string, corpo?: string): Promise<RespostaHttp> => {
    if (r.chamadas >= teto) throw new ParadaDaRodada('teto', 'Teto de chamadas da rodada atingido.');
    r.chamadas++;
    let resp: RespostaHttp;
    try { resp = await http({ metodo, url: `${cred.baseDaApi.replace(/\/+$/, '')}${caminho}`, cabecalhos: { Authorization: autorizacaoBasic(cred.token), Accept: 'application/json', ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}) }, corpo }); }
    catch (e) { if (e instanceof SemTempo) throw new ParadaDaRodada('teto', e.message); throw e; }
    if (resp.status === 401 || resp.status === 403) throw new ParadaDaRodada('token', 'O emissor recusou o token desta empresa (confira o token e o ambiente).');
    if (resp.status === 429) throw new ParadaDaRodada('limite', 'O emissor pediu para esperar (limite de pedidos por minuto).');
    return resp;
  };
  const credencialDe = (empresa: string, ambiente: string) => {
    if (ambiente !== 'homologacao') return null;
    const c = ent.credenciais(empresa, ambiente);
    return c && c.token.trim() && /^https:\/\/\S+$/.test(c.baseDaApi.trim()) ? { baseDaApi: c.baseDaApi.trim(), token: c.token } : null;
  };
  const caminhoDaNota = (ref: string) => `/nfe/${encodeURIComponent(ref)}`;

  /** Pergunta ao emissor pela nota da referência. `null` = o emissor não a conhece (404). Falha de rede ou resposta estranha LANÇA. */
  const perguntar = async (cred: { baseDaApi: string; token: string }, ref: string): Promise<NotaLida | null> => {
    const resp = await chamar(cred, 'GET', caminhoDaNota(ref));
    if (resp.status === 404) return null;
    if (resp.status !== 200) throw new Error(`o emissor respondeu ${resp.status} à consulta`);
    const nota = lerNota(await resp.texto());
    if (!nota) throw new Error('o emissor devolveu uma resposta que não é JSON');
    return nota;
  };

  /** Falha do ENVIO que pode ser passageira (rede, 5xx): conta a tentativa e, na quinta, vira erro visível. */
  async function falhaDoEnvio(p: PedidoParaEnviar, motivo: string, cred: { baseDaApi: string; token: string }): Promise<void> {
    if (p.tentativas_envio >= TENTATIVAS_DE_ENVIO) {
      // última chance: o pedido pode ter chegado e só a resposta ter se perdido. O "erro" é final, então antes de gravá-lo pergunta ao emissor se a nota existe.
      try {
        const existente = await perguntar(cred, p.ref);
        if (existente) { await repo.registrar(p.id, { ...existente, etapa: 'envio', enviada: true }); r.enviadas++; contar(existente.situacao); return; }
      } catch { /* sem resposta: segue para o erro visível */ } await repo.registrar(p.id, { situacao: 'erro', etapa: 'envio', mensagem: `O pedido não foi aceito depois de ${TENTATIVAS_DE_ENVIO} tentativas (${motivo}). Confira com o emissor e peça de novo.` }); r.erros++; }
    else await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', mensagem: `Falha ao enviar (${motivo}). Nova tentativa na próxima rodada.` });
  }
  /** A consulta não deu resposta útil: continua "processando"; passadas as consultas, vira erro visível. */
  async function semResposta(c: EmissaoEmAndamento, motivo: string): Promise<void> {
    if (c.tentativas_consulta + 1 >= TENTATIVAS_DE_CONSULTA) { await repo.registrar(c.id, { situacao: 'erro', etapa: 'consulta', mensagem: `O emissor não deu resposta final depois de ${TENTATIVAS_DE_CONSULTA} consultas (${motivo}). Confira no painel dele.` }); r.erros++; }
    else await repo.registrar(c.id, { situacao: 'processando', etapa: 'consulta', mensagem: `Consulta sem resposta útil (${motivo}).` });
  }

  // O token recusado é problema de UMA empresa: as outras seguem na mesma rodada.
  const semToken = new Map<string, string>();

  try {
    // 1) perguntar as que o emissor já está processando. Vem ANTES dos envios de propósito: a nota que acabou de ser enviada quase nunca está pronta, então só se consulta na rodada seguinte
    //    (consultar logo depois de enviar gastaria uma chamada à toa dentro do limite de 100 por minuto).
    for (const c of await repo.reservarConsultas(PEDIDOS_POR_ETAPA)) {
      if (semToken.has(c.empresa)) continue;   // a reserva da consulta vale 1 minuto e se solta sozinha
      const cred = credencialDe(c.empresa, c.ambiente);
      if (!cred) { await repo.registrar(c.id, { situacao: 'processando', etapa: 'consulta', mensagem: 'A empresa ainda não tem token ou endereço do emissor configurado no ambiente de teste.' }); continue; }
      try {
        const nota = await perguntar(cred, c.ref);
        r.consultadas++;
        if (nota && nota.situacao === 'processando' && c.tentativas_consulta + 1 >= TENTATIVAS_DE_CONSULTA) await semResposta(c, 'a nota segue processando no emissor');
        else if (nota) { await repo.registrar(c.id, { ...nota, etapa: 'consulta' }); contar(nota.situacao); }
        else await semResposta(c, 'o emissor ainda não conhece esta referência');
      } catch (e) {
        if (e instanceof ParadaDaRodada) {
          if (e.motivo === 'token') { semToken.set(c.empresa, `${e.message} (empresa ${c.empresa})`); continue; }
          throw e;
        }
        await semResposta(c, e instanceof Error ? e.message : 'falha de rede');
      }
    }
    // 2) enviar os pedidos que alguém fez
    const lote = await repo.reservarEnvios(PEDIDOS_POR_ETAPA);
    for (let i = 0; i < lote.length; i++) {
      const p = lote[i];
      if (semToken.has(p.empresa)) { await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', devolver_tentativa: true, mensagem: semToken.get(p.empresa) }); continue; }
      const cred = credencialDe(p.empresa, p.ambiente);
      if (p.ambiente !== 'homologacao') {
        await repo.registrar(p.id, { situacao: 'erro', etapa: 'envio', mensagem: 'A emissão em produção ainda não está liberada: só o ambiente de teste é aceito.' });
        r.erros++; continue;
      }
      if (!cred) {
        // sem token ou sem endereço configurado: o problema é nosso, não do pedido; devolve a tentativa e deixa a frase à vista
        await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', devolver_tentativa: true, mensagem: 'A empresa ainda não tem token ou endereço do emissor configurado no ambiente de teste.' });
        continue;
      }
      try {
        // se este pedido já foi tentado antes, o emissor pode já ter a nota (a resposta se perdeu): pergunta ANTES de reenviar
        let nota: NotaLida | null = null;
        if (p.tentativas_envio > 1) nota = await perguntar(cred, p.ref);
        if (nota) {
          await repo.registrar(p.id, { ...nota, etapa: 'envio', enviada: true });
          r.enviadas++; contar(nota.situacao); continue;
        }
        const resp = await chamar(cred, 'POST', `/nfe?ref=${encodeURIComponent(p.ref)}`, p.payload);
        const corpo = await resp.texto();
        if (resp.status >= 200 && resp.status < 300) {
          const lida = lerNota(corpo);
          const reg: RegistroDaEmissao = lida
            ? { ...lida, etapa: 'envio', enviada: true }
            : { situacao: 'processando', etapa: 'envio', enviada: true, mensagem: 'O emissor aceitou o pedido mas a resposta não foi reconhecida; a nota segue sendo consultada.' };
          await repo.registrar(p.id, reg);
          r.enviadas++; contar(reg.situacao);
        } else if (resp.status === 404 || resp.status === 408 || resp.status === 425) {
          // endereço errado ou emissor sem tempo: não é problema do pedido, então não o rejeita para sempre
          await falhaDoEnvio(p, `o emissor respondeu ${resp.status}`, cred);
        } else if (resp.status >= 400 && resp.status < 500) {
          // erro de validação (ou referência já usada): antes de dar a nota por rejeitada, pergunta se ela existe no emissor
          const existente = await perguntar(cred, p.ref);
          if (existente) {
            await repo.registrar(p.id, { ...existente, etapa: 'envio', enviada: true });
            r.enviadas++; contar(existente.situacao);
          } else {
            let motivo = '';
            try { motivo = motivosDoEmissor(objeto(JSON.parse(corpo))); } catch { /* corpo sem JSON */ }
            await repo.registrar(p.id, { situacao: 'rejeitada', etapa: 'envio', enviada: false, codigo_status: `http_${resp.status}`, mensagem: motivo || `O emissor recusou o pedido (resposta ${resp.status}) sem dizer o motivo.`, resposta: (() => { try { return JSON.parse(corpo); } catch { return { corpo: corpo.slice(0, 2000) }; } })() });
            r.rejeitadas++;
          }
        } else {
          await falhaDoEnvio(p, `o emissor respondeu ${resp.status}`, cred);
        }
      } catch (e) {
        if (e instanceof ParadaDaRodada) {
          // token recusado, limite de pedidos ou teto: a culpa não é do pedido, a tentativa volta
          await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', devolver_tentativa: true, ...(e.motivo !== 'teto' ? { mensagem: e.message } : {}) });   // no teto não houve chamada: só a tentativa volta
          if (e.motivo === 'token') { semToken.set(p.empresa, `${e.message} (empresa ${p.empresa})`); continue; }
          // os que a reserva pegou e esta rodada não alcançou também recebem a tentativa de volta
          for (const resto of lote.slice(i + 1)) await repo.registrar(resto.id, { situacao: 'pedida', etapa: 'envio', devolver_tentativa: true });
          throw e;
        }
        await falhaDoEnvio(p, e instanceof Error ? e.message : 'falha de rede', cred);
      }
    }

    r.ok = semToken.size === 0;
    if (semToken.size) { r.parcial = true; r.erro = [...new Set(semToken.values())].join(' '); }
  } catch (e) {
    if (e instanceof ParadaDaRodada) { r.parcial = true; r.ok = e.motivo === 'teto'; r.erro = e.motivo === 'teto' ? null : e.message; }
    else r.erro = e instanceof Error ? e.message : 'Falha desconhecida na rodada.';
  }
  return r;
}

/**
 * O aviso do emissor (webhook): traz a referência da nota que mudou. Aqui só se acha a emissão nossa pela referência e se CONSULTA (a verdade vem da consulta, nunca do corpo do aviso).
 * Referência desconhecida, ou de emissão que não é nossa, é ignorada sem erro (o emissor não deve reenviar por causa disso).
 */
export async function tratarAviso(refDoAviso: unknown, ent: EntradaDaRodada, http: Http, repo: Repositorio): Promise<{ achou: boolean; situacao: string | null; erro: string | null }> {
  const ref = typeof refDoAviso === 'string' ? refDoAviso.trim() : '';
  if (!/^[A-Za-z0-9_-]{8,60}$/.test(ref)) return { achou: false, situacao: null, erro: null };
  const e = await repo.porRef(ref);
  if (!e || e.ambiente !== 'homologacao') return { achou: false, situacao: null, erro: null };
  const c = ent.credenciais(e.empresa, e.ambiente);
  if (!c || !c.token.trim() || !/^https:\/\/\S+$/.test(c.baseDaApi.trim())) return { achou: true, situacao: e.situacao, erro: 'A empresa não tem token ou endereço do emissor configurado.' };
  try {
    const resp = await http({ metodo: 'GET', url: `${c.baseDaApi.trim().replace(/\/+$/, '')}/nfe/${encodeURIComponent(e.ref)}`, cabecalhos: { Authorization: autorizacaoBasic(c.token), Accept: 'application/json' } });
    if (resp.status !== 200) return { achou: true, situacao: e.situacao, erro: `O emissor respondeu ${resp.status} à consulta.` };
    const nota = lerNota(await resp.texto());
    if (!nota) return { achou: true, situacao: e.situacao, erro: 'O emissor devolveu uma resposta que não é JSON.' };
    await repo.registrar(e.id, { ...nota, etapa: 'consulta' });
    return { achou: true, situacao: nota.situacao, erro: null };
  } catch (err) {
    return { achou: true, situacao: e.situacao, erro: err instanceof Error ? err.message : 'Falha ao consultar o emissor.' };
  }
}

/** Uma frase para o registro da rodada (aparece na resposta da função e na tela). */
export function resumoDaRodada(r: ResultadoDaRodada): string {
  if (r.erro) return r.erro;
  const partes = [r.enviadas ? `${r.enviadas} enviada(s)` : '', r.consultadas ? `${r.consultadas} consultada(s)` : '', r.autorizadas ? `${r.autorizadas} autorizada(s)` : '', r.rejeitadas ? `${r.rejeitadas} rejeitada(s)` : '',
    r.erros ? `${r.erros} com erro` : '', r.parcial ? 'rodada parcial' : ''].filter(Boolean);
  return partes.length ? `Emissão de teste: ${partes.join(', ')}.` : 'Emissão de teste: nada a fazer agora.';
}

