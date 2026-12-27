// O roteiro de montagem de UMA OP (PLANO_ROTEIRO_MONTAGEM.md, fatia R2, 27/12/2026): o que foi vendido, no carro dela, agrupado por item, com o que já foi marcado. Só regra, sem tela e sem banco.
// Decisão D2 do Matheus: marca SEM travar — a OP conclui mesmo com etapa sem marcar, e o sistema avisa quantas ficaram.
import { ordenarEtapas, type EtapaDoRoteiro } from './RoteiroMontagem';
import { SETOR_ALMOXARIFADO, SETOR_TELECOM, ehInstalacaoDividida, setorDaLinha } from './SeparacaoEnvio';

/** Marcar só com a produção iniciada (a mesma lista da função do banco `roteiro_marcar`). */
export const ETAPAS_QUE_MARCAM = ['Em Producao', 'Em Retrabalho'];

export type LinhaDoRoteiro = { item_id?: unknown; nome?: unknown; quantidade?: unknown };
export type MarcaDoRoteiro = { etapa_id: string; em: string; por: string };
export type EtapaMarcavel = EtapaDoRoteiro & { marca: MarcaDoRoteiro | null };
export type ItemDoRoteiroDaOp = { item_id: string; nome: string; quantidade: number; etapas: EtapaMarcavel[] };
export type RoteiroDaOp = {
  itens: ItemDoRoteiroDaOp[];
  /** itens vendidos (nomes) sem etapa escrita neste carro, inclusive os sem cadastro */
  semRoteiro: string[];
  total: number; marcadas: number; minutos: number; semTempo: number;
};

/** Na OP mista cada setor vê só a sua parte: o Telecom, as linhas dele; a Adaptação, as que o Almoxarifado separa. Fora da mista, todas. */
export function linhasDoRoteiroNoSetor<T extends Record<string, unknown>>(linhas: T[], op: Parameters<typeof ehInstalacaoDividida>[0], setor: string): T[] {
  if (!ehInstalacaoDividida(op)) return linhas;
  const meu = setor === SETOR_TELECOM ? SETOR_TELECOM : SETOR_ALMOXARIFADO;
  return linhas.filter(l => setorDaLinha(l, op) === meu);
}

const quantidadeDe = (l: LinhaDoRoteiro) => Number(l.quantidade) > 0 ? Number(l.quantidade) : 1;

/** As linhas vendidas viram itens (repetido soma a quantidade) com as etapas do carro em ordem. A linha em branco não conta. O tempo é o da etapa escrita (não multiplica pela quantidade). */
export function montarRoteiroDaOp(linhas: LinhaDoRoteiro[], etapas: EtapaDoRoteiro[], marcas: MarcaDoRoteiro[]): RoteiroDaOp {
  const itens = new Map<string, { nome: string; quantidade: number }>();
  const semCadastro: string[] = [];
  for (const l of linhas || []) {
    const nome = String(l?.nome ?? '').trim(), id = l?.item_id ? String(l.item_id) : '';
    if (!id) { if (nome && !semCadastro.includes(nome)) semCadastro.push(nome); continue; }
    const atual = itens.get(id);
    if (atual) atual.quantidade += quantidadeDe(l);
    else itens.set(id, { nome: nome || 'item sem nome', quantidade: quantidadeDe(l) });
  }
  const marcaDe = new Map((marcas || []).map(m => [m.etapa_id, m]));
  const saida: RoteiroDaOp = { itens: [], semRoteiro: [], total: 0, marcadas: 0, minutos: 0, semTempo: 0 };
  for (const [item_id, { nome, quantidade }] of itens) {
    const doItem = ordenarEtapas((etapas || []).filter(e => e.item_id === item_id)).map(e => ({ ...e, marca: marcaDe.get(e.id) || null }));
    if (!doItem.length) { saida.semRoteiro.push(nome); continue; }
    saida.itens.push({ item_id, nome, quantidade, etapas: doItem });
    for (const e of doItem) {
      saida.total += 1;
      if (e.marca) saida.marcadas += 1;
      if (e.tempo_min == null) saida.semTempo += 1; else saida.minutos = Math.round((saida.minutos + e.tempo_min) * 10) / 10;
    }
  }
  saida.semRoteiro.push(...semCadastro);
  return saida;
}

/** O que dizer antes de concluir: vazio quando não há roteiro ou está tudo marcado. */
export function avisoDaConclusao(r: RoteiroDaOp | null): string {
  const faltam = r ? r.total - r.marcadas : 0;
  if (!r || faltam <= 0) return '';
  return `Roteiro de montagem: ${faltam === 1 ? 'falta marcar 1' : `faltam marcar ${faltam}`} de ${r.total} etapa(s).`;
}

/** O que entra no histórico da OP ao concluir: vazio quando não há roteiro. */
export function textoDoRoteiroNoHistorico(r: RoteiroDaOp | null): string {
  return r && r.total > 0 ? `Roteiro: ${r.marcadas} de ${r.total} etapa(s) marcada(s).` : '';
}
