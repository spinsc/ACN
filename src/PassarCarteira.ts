// Passar os cards e as OPs de uma pessoa para outra, nas férias ou na saída (Onda 7 do PLANO_COMERCIAL.md, 7.3; decisões D38 a D40 do Matheus em 25/12/2026): vão os cards
// em aberto e as OPs ainda não entregues; o que foi ganho, perdido ou concluído fica com quem fez. A passagem é definitiva (para devolver, passa-se de novo marcando card a
// card) e quem faz é o Admin ou o Gerente Comercial. Aqui só as regras; leitura e gravação em PassarCarteiraDados.ts.
import { emAberto } from './FocoDoQuadro';

export const SEM_RESPONSAVEL = '(sem responsável)';

export interface CardDaCarteira { id: string; titulo?: string | null; numero_pv?: string | null; estagio_id?: string | null; responsavel_nome?: string | null }
export interface OpDaCarteira { id: string; opl: string; cliente_nome?: string | null; status_geral?: string | null; responsavel_comercial?: string | null; vendedor?: string | null }
export interface EtapaDaCarteira { id: string; tipo?: string | null; funil?: string | null }

const semAcento = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

/** A chave que junta grafias do mesmo nome ("Ana" e "ANA "). Vazio = sem responsável. */
export const chaveDaPessoa = (nome: unknown): string => semAcento(nome) || SEM_RESPONSAVEL;

/** O card é de venda direta ainda em aberto? Card preso em etapa de outro funil conta (tem de ir junto), mas é marcado: ele não aparece no quadro. */
export function cardEmAberto(card: CardDaCarteira, etapas: readonly EtapaDaCarteira[]): boolean {
  return emAberto(etapas.find(e => e.id === card.estagio_id)?.tipo);
}
export const foraDoQuadro = (card: CardDaCarteira, etapas: readonly EtapaDaCarteira[]): boolean => etapas.find(e => e.id === card.estagio_id)?.funil !== 'venda_direta';

/** A OP é da pessoa se ela é o responsável comercial ou o vendedor. OP sem nenhum dos dois não é de ninguém e não entra. */
export const opDaPessoa = (op: OpDaCarteira, chave: string): boolean =>
  chave !== SEM_RESPONSAVEL && (chaveDaPessoa(op.responsavel_comercial) === chave || chaveDaPessoa(op.vendedor) === chave);

export const cardsDaPessoa = <T extends CardDaCarteira>(cards: readonly T[], chave: string): T[] => cards.filter(c => chaveDaPessoa(c.responsavel_nome) === chave);
export const opsDaPessoa = <T extends OpDaCarteira>(ops: readonly T[], chave: string): T[] => ops.filter(o => opDaPessoa(o, chave));

export interface PessoaComCarteira { chave: string; nome: string; cards: number; ops: number }

/** Quem tem o que passar, por ordem de nome; "sem responsável" (só cards) no fim. `cards` já são só os em aberto. */
export function pessoasComCarteira(cards: readonly CardDaCarteira[], ops: readonly OpDaCarteira[]): PessoaComCarteira[] {
  const mapa = new Map<string, PessoaComCarteira>();
  const da = (nome: unknown): PessoaComCarteira => {
    const chave = chaveDaPessoa(nome);
    let p = mapa.get(chave);
    if (!p) { p = { chave, nome: chave === SEM_RESPONSAVEL ? SEM_RESPONSAVEL : String(nome).trim(), cards: 0, ops: 0 }; mapa.set(chave, p); }
    return p;
  };
  for (const c of cards) da(c.responsavel_nome).cards++;
  for (const o of ops) {
    const chaves = new Set([o.responsavel_comercial, o.vendedor].filter(n => semAcento(n)).map(n => chaveDaPessoa(n)));
    for (const chave of chaves) da(chave === chaveDaPessoa(o.responsavel_comercial) ? o.responsavel_comercial : o.vendedor).ops++;
  }
  return [...mapa.values()].sort((a, b) => Number(a.chave === SEM_RESPONSAVEL) - Number(b.chave === SEM_RESPONSAVEL) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

/** Por que o botão está desligado; vazio = pode passar. */
export function motivoQueNaoPassa({ de, para, nCards, nOps }: { de: string; para: string; nCards: number; nOps: number }): string {
  if (!de) return 'Escolha de quem é o trabalho.';
  if (!para) return 'Escolha para quem passar.';
  if (chaveDaPessoa(para) === de) return 'Escolha uma pessoa diferente.';
  if (!nCards && !nOps) return 'Marque pelo menos um card ou uma OP.';
  return '';
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
export const oQueVai = (nCards: number, nOps: number): string => [nCards ? plural(nCards, 'card', 'cards') : '', nOps ? plural(nOps, 'OP', 'OPs') : ''].filter(Boolean).join(' e ');

export const perguntaDaPassagem = (de: string, para: string, nCards: number, nOps: number): string =>
  `Passar ${oQueVai(nCards, nOps)} de ${de} para ${para}?\n\nO nome muda em todos os marcados (na OP, onde a pessoa estiver: responsável comercial ou vendedor) e ${para} recebe um aviso. Para devolver, passe de novo.`;

export type CampoDaPassagem = 'responsavel' | 'responsavel_comercial' | 'vendedor';

/** A linha do histórico diz o que mudou de fato: na OP, responsável comercial, vendedor ou os dois. */
export function eventoNoHistorico(de: string, para: string, campos: readonly CampoDaPassagem[] = ['responsavel']): string {
  const comercial = campos.includes('responsavel_comercial'), vendedor = campos.includes('vendedor');
  const oQue = comercial && vendedor ? 'Responsável comercial e vendedor passaram' : comercial ? 'Responsável comercial passou' : vendedor ? 'Vendedor passou' : 'Responsável passou';
  return `${oQue} de ${de} para ${para} (passagem de cards e OPs).`;
}

/** Em quais campos da OP a pessoa está (o que tem de mudar). */
export const camposDaOp = (op: OpDaCarteira, chave: string): ('responsavel_comercial' | 'vendedor')[] =>
  (['responsavel_comercial', 'vendedor'] as const).filter(c => chave !== SEM_RESPONSAVEL && chaveDaPessoa(op[c]) === chave);

export const textoDaMencaoDaPassagem = (de: string, nCards: number, nOps: number, quem: string): string =>
  `${quem} passou para você ${oQueVai(nCards, nOps)} que ${nCards + nOps === 1 ? 'era' : 'eram'} de ${de}. Veja no Comercial.`;
