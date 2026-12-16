// Onda 5, item 5.1 do PLANO_PCP.md (16/12/2026, decisão D5 do Matheus): a conferência à vista ao liberar a produção. Regras puras.
// SÓ AVISA: o clique continua do PCP. Hoje o desencontro (carro que não chegou, viagem sem aprovar, serviço de terceiro marcado e não pedido, pendência aberta)
// faz a OP sumir da vista do PCP e da Produção sem ninguém saber por quê.
import { fluxoEfetivo } from './FluxoEntrega';
import { viagemSeguraAOp, rotuloDoStatus, statusDaViagem } from './ViagemFluxo';
import { diaDe } from './AlmoxFila';

export type OpDaConferencia = {
  id?: unknown; opl?: unknown; tipo_projeto?: string | null; fluxo_entrega?: string | null;
  veiculo_chegou_em?: string | null; data_chegada_veiculo?: string | null; servico_terceiro?: boolean | null;
};
export type PendenciaAberta = { setor?: string | null; titulo?: string | null };

/** O carro só vem à fábrica na adaptação na matriz (na externa é a equipe que vai). */
export const esperaCarroNaFabrica = (op: OpDaConferencia): boolean => fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === 'adaptacao_matriz';
const ddmm = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

/** O que há para avisar numa OP. Lista vazia = nada a dizer. */
export function pontosDaOp(op: OpDaConferencia, fatos: { pendencias?: PendenciaAberta[]; viagem?: { status?: string | null } | null; temServicoPedido?: boolean | null }): string[] {
  const pontos: string[] = [];
  if (esperaCarroNaFabrica(op) && !diaDe(op.veiculo_chegou_em)) {
    const previsto = diaDe(op.data_chegada_veiculo);   // sem a chegada registrada não se diz "não chegou": pode só não ter sido anotada
    pontos.push(`chegada do carro não registrada (${previsto ? `previsão ${ddmm(previsto)}` : 'sem previsão'})`);
  }
  if (fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === 'adaptacao_externa' && fatos.viagem && viagemSeguraAOp(fatos.viagem as Parameters<typeof viagemSeguraAOp>[0])) {
    pontos.push(`viagem aguardando aprovação (${rotuloDoStatus(statusDaViagem(fatos.viagem as Parameters<typeof statusDaViagem>[0]))}): a OP só aparece na Adaptação depois de aprovada`);
  }
  // temServicoPedido null/undefined = não foi possível conferir (quem chama diz isso à parte)
  if (op.servico_terceiro && fatos.temServicoPedido === false) pontos.push('serviço de terceiro marcado e sem pedido');
  const abertas = fatos.pendencias || [];
  if (abertas.length) {
    const nomes = abertas.slice(0, 3).map((p) => `${p.setor || 'Setor'}: ${p.titulo || 'sem título'}`).join('; ');
    pontos.push(`${abertas.length === 1 ? 'pendência aberta' : `${abertas.length} pendências abertas`} (${nomes}${abertas.length > 3 ? `; e mais ${abertas.length - 3}` : ''})`);
  }
  return pontos;
}

/** O aviso inteiro, para a pergunta de confirmação. Vazio = nada a avisar. `naoConferido` = o que não se conseguiu ler (nunca vale como "tudo certo"). */
export function fraseDaConferencia(itens: { opl: string; pontos: string[] }[], naoConferido: string[] = []): string {
  const comPonto = itens.filter((i) => i.pontos.length);
  if (!comPonto.length && !naoConferido.length) return '';
  const linhas = comPonto.map((i) => `• OP ${i.opl}: ${i.pontos.join('; ')}`);
  if (naoConferido.length) linhas.push(`• não foi possível conferir: ${naoConferido.join('; ')}`);
  return `Antes de liberar a Produção, confira:\n${linhas.join('\n')}`;
}
