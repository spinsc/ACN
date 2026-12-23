// ─────────────────────────────────────────────────────────────────────────────
// PENDÊNCIAS DE FABRICAÇÃO E COMPRA — as regras (puras, sem banco e sem tela)
//
// Saiu de OpPendencias.tsx em 23/12/2026 (PLANO_PCP 7.1 e 7.3): a regra de quem segura a OP, em que etapa está cada pendência e o que trava cada tela passou a viver num
// arquivo só de regras, para o teste de regra (src/__tests__/regras/op_pendencias_regras.test.ts) a carregar sem a tela nem o banco. O texto da decisão e as datas ficaram como estavam.
// OpPendencias.tsx reexporta tudo daqui, então nenhuma tela que importava de lá mudou.
//
// Regra definida pelo usuário em 21/09/2026:
//   • o Almoxarifado NÃO fecha "Kit 100%" com demanda de Chicotes ou Compras em aberto — nesse caso ele usa "Liberar com pendência", que continua funcionando como sempre.
//     A SERRALHERIA saiu dessa trava em 17/11/2026 (pedido do usuário): ela só segura a conclusão da Produção;
//   • com kit liberado com pendência, o PCP libera a produção normalmente;
//   • a Produção NÃO conclui a sua etapa enquanto a pendência não fechar;
//   • e uma pendência só fecha em TRÊS etapas: 1. o setor responsável conclui a demanda; 2. o Almoxarifado confirma o recebimento do material; 3. o PCP libera aquela pendência para a produção.
// ─────────────────────────────────────────────────────────────────────────────
import type { Opl } from './OpTipo';

/** O que as regras leem de uma pendência (o vínculo que OpVinculos.ts e o índice montam). Tudo opcional: as telas passam o vínculo como ele vem. */
export type PendenciaLida = {
  id?: unknown; setor?: unknown; titulo?: unknown; aberto?: boolean; status?: unknown; statusBruto?: unknown; grupo?: unknown; tipo?: unknown; origem?: unknown; semRecebimento?: unknown;
};
type Lista<T> = readonly T[] | null | undefined;

/** Setores cuja demanda em aberto segura a OP. Engenharia e Laboratório ficam
 *  de fora de propósito: são apoio e nem sempre a OP depende deles para sair. */
export const SETORES_QUE_SEGURAM = ['Serralheria', 'Chicotes', 'Compras'];

const norm = (s: unknown) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Demanda/compra cancelada ou descartada não vai virar material nenhum —
 *  não é pendência, é trabalho que parou de existir. Achado em 23/09/2026:
 *  itens cancelados ficavam pedindo "recebimento pelo Almoxarifado" de algo
 *  que nunca seria fabricado, e a OP nunca mais fechava. */
const foiCancelada = (v: PendenciaLida) => /cancelad|descartad/.test(norm(v.status));

/** Pedido de desenvolvimento feito pelo PCP à Engenharia (Etapa 18c, 13/10/2026). Segura a OP como as demais pendências — decisão do usuário
 *  em 12/10/2026: a OP segue, o kit sai "com pendência" e a Produção só conclui quando a Engenharia entregar —, mas não tem material
 *  para o Almoxarifado receber: a etapa "almox recebeu" não se aplica e já vem cumprida. O desenvolvimento que a Engenharia abre por conta
 *  própria (outra origem) continua sendo só apoio, como sempre foi. */
export const ehDesenvolvimentoDoPcp = (v: PendenciaLida | null | undefined) => v?.tipo === 'engenharia_desenvolvimento' && v?.origem === 'pcp';

/** Compra com a OC já "Recebido" no Compras/Logística: quem conferiu e deu a entrada foi o próprio Almoxarifado, então a etapa "almox recebeu" já vem cumprida
 *  e não pede mais o clique em "Recebi" (decidido com o usuário em 27/10/2026, caso da OP D0793). Fabricação (Serralheria, Chicotes) continua pedindo o "Recebi". */
export const compraJaRecebida = (v: PendenciaLida | null | undefined) => (v?.setor === 'Compras' || v?.grupo === 'compra') && /^recebid/.test(norm(v?.statusBruto ?? v?.status));

/** Aviso "[COMPRA RECEBIDA]" que o Compras abre ao confirmar a compra (ComprasTab, criarDemandaComprasFinalizada): é só o acompanhamento do pedido, que já é
 *  uma pendência por conta própria (a compra). Como a demanda nasce "Pendente" e ninguém a fecha, ela segurava a conclusão da Produção para sempre — a OP D0793
 *  ficou travada com a OC já recebida (19/11/2026, relato do usuário). Não conta como pendência; o pedido de compra continua contando. */
const ehAvisoDeCompra = (v: PendenciaLida) => v?.grupo === 'demanda' && /^\s*\[COMPRA RECEBIDA\]/i.test(String(v?.titulo || ''));

/** Este vínculo segura a OP? (a pendência de fabricação ou compra que conta) */
export const seguraAOp = (v: PendenciaLida) => {
  if (foiCancelada(v)) return false;
  if (ehAvisoDeCompra(v)) return false;
  if (v.tipo === 'engenharia_desenvolvimento') return v.origem === 'pcp';
  if (v.grupo === 'compra') return true;
  if (v.grupo !== 'demanda') return false;
  return SETORES_QUE_SEGURAM.some(s => norm(v.setor) === norm(s));
};

const registroDaOp = (op: Opl | null | undefined, id: unknown) => (op?.pendencias_kit || {})[String(id)] || {};

/** Etapas de uma pendência. `op.pendencias_kit[id]` guarda as etapas 2 e 3. */
export function etapasDaPendencia(v: PendenciaLida, op: Opl) {
  const reg = registroDaOp(op, v.id);
  return {
    setor:    !v.aberto,                 // status da própria demanda
    recebido: ehDesenvolvimentoDoPcp(v) || compraJaRecebida(v) || !!reg.recebido,
    liberado: !!reg.liberado,
    quemRecebeu:  reg.recebido || null,
    quemLiberou:  reg.liberado || null,
  };
}
export const pendenciaFechada = (v: PendenciaLida, op: Opl) => {
  const e = etapasDaPendencia(v, op);
  return e.setor && e.recebido && e.liberado;
};

/** Pendências da OP: as demandas de fabricação/compra que ainda não fecharam
 *  as três etapas. Lista vazia = OP sem nada segurando. */
export function pendenciasDaOp<T extends PendenciaLida>(vinculos: Lista<T>, op: Opl): T[] {
  return (vinculos || []).filter(seguraAOp).filter((v) => !pendenciaFechada(v, op));
}

/** Quantas das 3 etapas já foram cumpridas, somando todas as pendências. */
export function progressoPendencias<T extends PendenciaLida>(vinculos: Lista<T>, op: Opl): { total: number; feitas: number; pct: number; pendentes: T[] } {
  const todas = (vinculos || []).filter(seguraAOp);
  if (!todas.length) return { total: 0, feitas: 0, pct: 100, pendentes: [] };
  // o pedido de desenvolvimento do PCP tem 2 etapas (a Engenharia entrega, o PCP libera): o recebimento do Almoxarifado não conta
  const feitas = todas.reduce((s: number, v) => {
    const e = etapasDaPendencia(v, op);
    return s + Number(e.setor) + (ehDesenvolvimentoDoPcp(v) ? 0 : Number(e.recebido)) + Number(e.liberado);
  }, 0);
  const total = todas.reduce((s: number, v) => s + (ehDesenvolvimentoDoPcp(v) ? 2 : 3), 0);
  return { total, feitas, pct: Math.round((feitas / total) * 100), pendentes: pendenciasDaOp(todas, op) };
}

/** A frase que as telas mostram quando a leitura das pendências foi recusada. */
export const frasePendenciasNaoLidas = (falhas: string[] | null | undefined) =>
  `Não foi possível conferir as pendências de fabricação e compra agora (não li: ${(falhas || []).join(', ')}). Por isso não dá para dizer que não há nenhuma — tente de novo.`;

/** Mensagem de bloqueio, ou '' quando pode seguir. */
export function motivoBloqueio(abertas: Lista<PendenciaLida>, acao: string) {
  if (!abertas?.length) return '';
  const lista = abertas.map((v) => `• ${v.setor || 'Setor'}: ${v.titulo}`).join('\n');
  return `${acao} com ${abertas.length} pendência(s) de fabricação/compra em aberto:\n\n${lista}`;
}

/** O registro das etapas 2 e 3 de uma pendência do índice. Para o pedido de desenvolvimento do PCP (`semRecebimento`) o "recebido" já vem cumprido. */
export const registroDaPendencia = (p: PendenciaLida, op: Opl) => {
  const reg = { ...registroDaOp(op, p.id) };
  if (p.semRecebimento && !reg.recebido) reg.recebido = { por: 'não se aplica', em: null };
  if (compraJaRecebida(p) && !reg.recebido) reg.recebido = { por: 'compra recebida', em: null };
  return reg;
};

/** A Serralheria NÃO trava o kit (pedido do usuário em 17/11/2026): a peça de serralheria é fabricada para a OP e chega à produção por conta
 *  própria, então o Almoxarifado fecha o Kit 100% (e embala o envio) com a demanda dela ainda aberta. Ela segue sendo pendência da OP: o
 *  checklist continua mostrando as três etapas e a Produção só conclui quando ela fechar (travaConclusaoProducao não foi mexida). */
export const naoTravaOKit = (p: PendenciaLida) => norm(p?.setor) === 'serralheria';

/** O Almoxarifado só fecha "Kit 100%" quando tem tudo em mãos: nenhuma demanda
 *  de Chicotes, Compras ou desenvolvimento do PCP pode estar em aberto nem esperando o recebimento. */
export function travaKit100<T extends PendenciaLida>(pendenciasDaOp: Lista<T>, op: Opl): T[] {
  return (pendenciasDaOp || []).filter((p) => {
    if (naoTravaOKit(p)) return false;
    const reg = registroDaPendencia(p, op);
    return p.aberto || !reg.recebido;
  });
}

/** Só os itens que o SETOR JÁ CONCLUIU e ainda esperam o Almoxarifado confirmar
 *  o recebimento — a etapa que só ele cumpre. Diferente de travaKit100 (que
 *  também lista o que o setor ainda nem terminou): aqui é só o que dá pra agir
 *  agora. Usado no painel de OPs que já saíram do kiting (ver AlmoxarifadoTab). */
export function travaRecebimento<T extends PendenciaLida>(pendenciasDaOp: Lista<T>, op: Opl): T[] {
  return (pendenciasDaOp || []).filter((p) => {
    const reg = registroDaPendencia(p, op);
    return !p.aberto && !reg.recebido;
  });
}

/** Só o que o PCP pode fazer AGORA: o setor já concluiu, o Almoxarifado já recebeu e falta o "PCP
 *  liberou". É a mesma condição do botão "✔ Liberar" do checklist, para a tela do PCP contar quantas
 *  OPs pedem ação dele e quantas só aguardam outro setor (Etapa 9 do plano de UX, 30/09/2026). */
export function liberaveisPeloPcp<T extends PendenciaLida>(pendenciasDaOp: Lista<T>, op: Opl): T[] {
  return (pendenciasDaOp || []).filter((p) => {
    const reg = registroDaPendencia(p, op);
    return !p.aberto && !!reg.recebido && !reg.liberado;
  });
}

/** A Produção só conclui com as três etapas cumpridas em todas as pendências. */
export function travaConclusaoProducao<T extends PendenciaLida>(pendenciasDaOp: Lista<T>, op: Opl): T[] {
  return (pendenciasDaOp || []).filter((p) => {
    const reg = registroDaPendencia(p, op);
    return p.aberto || !reg.recebido || !reg.liberado;
  });
}

export const textoFaltando = (faltando: Lista<PendenciaLida>) =>
  (faltando || []).map((p) => `• ${p.setor}: ${p.titulo}`).join('\n');

/** A frase que fica no histórico da OP quando alguém marca uma etapa (e o setor que aparece como autor dela). */
export function linhaDoHistorico(etapa: string, titulo: unknown, setor: unknown): { setor: string; evento: string } {
  return etapa === 'recebido'
    ? { setor: 'Almoxarifado', evento: `Almoxarifado confirmou o recebimento de "${titulo}" (${setor || '—'}).` }
    : { setor: 'PCP', evento: `PCP liberou a pendência "${titulo}" (${setor || '—'}) para a produção.` };
}
