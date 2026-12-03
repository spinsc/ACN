// ─────────────────────────────────────────────────────────────────────────────
// DESENVOLVIMENTO EM QUADRO (Engenharia > Desenvolvimento, 03/12/2026, pedido do usuário: "transformar a aba em Kanban para melhor visualização e organização")
//
// Regras puras do quadro: em que coluna cada demanda está, que selos o cartão leva, em que ordem ficam, quais colunas aparecem e o que dizer quando alguém solta um cartão em outra coluna.
// Nada aqui lê nem grava no banco.
//
// A COLUNA É DERIVADA, NÃO GRAVADA: ela sai do que a demanda já guarda (a etapa ativa, o tipo, a situação, o pedido do PCP), como nos quadros de Fretes e de Serviços de terceiros. Por isso
// SOLTAR UM CARTÃO NUMA COLUNA NUNCA GRAVA: cada etapa tem porta de decisão, entregáveis e responsável (DesenvolvimentoModelo.ts), e quem decide isso é a janela da demanda. O quadro só abre a janela
// e diz por que a etapa não muda com um arrastar.
// ─────────────────────────────────────────────────────────────────────────────
import type { DemandaDev } from './DesenvolvimentoDominio';
import { alertasDaDemanda } from './DesenvolvimentoModelo';

export type ColunaDev = 'a_definir' | 'e1' | 'e2' | 'e3' | 'e4' | 'e5' | 'e6' | 'e7' | 'e8' | 'pcp' | 'concluida' | 'cancelada';
export type AlertasDev = ReturnType<typeof alertasDaDemanda>;
export type FamiliaDeSelo = 'erro' | 'atencao' | 'info' | 'ok';
export type SeloDoCartao = { chave: string; familia: FamiliaDeSelo; texto: string; dica: string };
export type ColunaDoQuadro = { id: ColunaDev; rotulo: string; ajuda: string; vazia: string };
export type FiltroDeSituacao = 'todas' | 'andamento' | 'concluidas' | 'canceladas';

/** As oito etapas do desenvolvimento, na ordem em que a demanda anda (a mesma lista de ETAPAS_DEV em DesenvolvimentoPecasTab.tsx; repetida aqui para o quadro não depender da tela). */
export const NOMES_DAS_ETAPAS = ['Concepção', 'Criação', 'Desenvolvimento', 'Prototipagem', 'Validação', 'Produção', 'Acabamento', 'Entrega'] as const;

/** Concluída há mais tempo que isto sai do quadro (fica na Lista e no botão "Mostrar concluídas antigas"): senão a coluna cresce para sempre. */
export const DIAS_DAS_CONCLUIDAS_NO_QUADRO = 30;

export const COLUNAS_DEV: ColunaDoQuadro[] = [
  { id: 'a_definir', rotulo: 'A definir', ajuda: 'A demanda ainda não tem o tipo de desenvolvimento. Escolher o tipo é o primeiro passo, antes de iniciar a Concepção.', vazia: 'Nada esperando o tipo.' },
  ...NOMES_DAS_ETAPAS.map((nome, i): ColunaDoQuadro => ({
    id: ('e' + (i + 1)) as ColunaDev, rotulo: `${i + 1}. ${nome}`, ajuda: `Demandas em que a etapa ${nome} é a que está valendo agora (a primeira que ainda não foi concluída).`, vazia: 'Nenhuma nesta etapa.',
  })),
  { id: 'pcp', rotulo: 'Pedidos do PCP', ajuda: 'Pedidos que o PCP fez à Engenharia. Eles não têm as oito etapas: fecham pelos itens do pedido.', vazia: 'Nenhum pedido do PCP em aberto.' },
  { id: 'concluida', rotulo: 'Concluídas', ajuda: `Terminadas nos últimos ${DIAS_DAS_CONCLUIDAS_NO_QUADRO} dias (as mais antigas ficam na Lista ou no botão de mostrar antigas).`, vazia: 'Nenhuma concluída recentemente.' },
  { id: 'cancelada', rotulo: 'Canceladas', ajuda: 'Nada foi apagado: um gerente pode reabrir pelo menu da demanda.', vazia: 'Nenhuma cancelada.' },
];
export const COLUNA_POR_ID: Record<string, ColunaDoQuadro> = Object.fromEntries(COLUNAS_DEV.map(c => [c.id, c]));

// ── situação da demanda (as mesmas contas que a Lista sempre usou) ──────────────────────────────────────────────────
/** O pedido do PCP fecha pelos itens (campo `concluida`), não pelas oito etapas. */
export const ehPedidoDoPcp = (d: DemandaDev) => d.origem === 'pcp';
export const estaCancelada = (d: DemandaDev) => d.situacao === 'cancelada';
export const estaFinalizada = (d: DemandaDev): boolean => {
  const etapas = d.etapas || [];
  return ehPedidoDoPcp(d) ? !!d.concluida : etapas.length > 0 && etapas.every((e: { status?: string }) => e.status === 'concluida');
};

/** O índice (0 a 7) da etapa que está valendo: a primeira que não foi concluída. -1 = todas concluídas ou demanda sem etapas. */
export const indiceDaEtapaAtiva = (d: DemandaDev): number => (d.etapas || []).findIndex((e: { status?: string }) => e.status !== 'concluida');

/**
 * A coluna da demanda. Ordem de precedência: cancelada → pedido do PCP (aberto ou concluído) → finalizada → tipo a definir → a etapa que está valendo.
 * Demanda sem etapas (não deveria existir) cai em "A definir": ela nunca some do quadro.
 */
export function colunaDaDemanda(d: DemandaDev): ColunaDev {
  if (estaCancelada(d)) return 'cancelada';
  if (ehPedidoDoPcp(d)) return d.concluida ? 'concluida' : 'pcp';
  if (estaFinalizada(d)) return 'concluida';
  if (d.tipo_desenvolvimento === 'a_definir') return 'a_definir';
  const i = indiceDaEtapaAtiva(d);
  return i < 0 || i > 7 ? 'a_definir' : (('e' + (i + 1)) as ColunaDev);
}

// ── datas ───────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Dias inteiros entre dois instantes (agora − antes), nunca negativo; vazio ou ilegível = null. */
export function diasDesde(antes: string | null | undefined, agoraMs: number): number | null {
  if (!antes) return null;
  const t = Date.parse(String(antes));
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.floor((agoraMs - t) / 86400000));
}
export const dataBR = (iso: string | null | undefined): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '—';
};

// ── os selos do cartão ──────────────────────────────────────────────────────────────────────────────────────────────
// Vermelho = precisa de alguém agora (a mesma regra de alerta vermelho do sistema); âmbar = atenção; azul = só informação. A conta de cada alerta é a de alertasDaDemanda
// (a mesma do painel do alto e dos selos da Lista): o quadro só os diz com frases curtas.
const pl = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

export function selosDoCartao(d: DemandaDev, al: AlertasDev): SeloDoCartao[] {
  const r: SeloDoCartao[] = [];
  if (al.materialChegouDias !== null && al.materialChegouDias !== undefined)
    r.push({ chave: 'material', familia: 'erro', texto: al.materialChegouDias === 0 ? 'Material chegou hoje' : `Material chegou há ${pl(al.materialChegouDias, 'dia', 'dias')}`, dica: 'O material de uma compra chegou e o desenvolvimento ainda não começou.' });
  if (al.atrasadaEtapa > 0) r.push({ chave: 'atrasada', familia: 'erro', texto: `Etapa atrasada ${pl(al.atrasadaEtapa, 'dia', 'dias')}`, dica: 'A data prevista da etapa que está valendo já passou.' });
  if (al.prazoVencido > 0) r.push({ chave: 'prazo', familia: 'erro', texto: `Prazo vencido há ${pl(al.prazoVencido, 'dia', 'dias')}`, dica: 'O prazo do projeto (meta de custo e prazo) já passou.' });
  if (al.custoAcima) r.push({ chave: 'custo', familia: 'erro', texto: 'Custo acima da meta', dica: 'O custo estimado ou o real passou da meta do projeto.' });
  if (al.esperandoMinha) r.push({ chave: 'minha', familia: 'atencao', texto: 'Espera a sua decisão', dica: 'Uma porta de etapa ou um pedido de mudança espera a decisão de quem você representa nesta demanda.' });
  else if (al.esperandoDecisao) r.push({ chave: 'decisao', familia: 'info', texto: 'Espera decisão', dica: 'Uma porta de etapa ou um pedido de mudança espera a decisão de alguém.' });
  if (al.pausada) r.push({ chave: 'pausada', familia: 'atencao', texto: 'Pausada', dica: 'Nada avança até um gerente retomar.' });
  if (al.esperandoMaterial) r.push({ chave: 'espera', familia: 'atencao', texto: 'Aguardando material', dica: 'Nenhuma etapa inicia até chegar o material de uma compra.' });
  if (al.parada > 0) r.push({ chave: 'parada', familia: 'atencao', texto: `Parada há ${al.parada} dias`, dica: 'Ninguém mexeu nesta demanda.' });
  if (al.ressalvas > 0) r.push({ chave: 'ressalva', familia: 'atencao', texto: pl(al.ressalvas, 'ressalva aberta', 'ressalvas abertas'), dica: 'Porta aprovada com ressalva que ainda não foi resolvida.' });
  if (al.mudancaPendente && !al.esperandoDecisao) r.push({ chave: 'mudanca', familia: 'info', texto: 'Mudança aprovada', dica: 'Falta a nova revisão do desenho.' });
  return r;
}
export const pedeAcao = (selos: SeloDoCartao[]) => selos.some(s => s.familia === 'erro');

/** Quanto da jornada já foi feito: etapas concluídas e total. O pedido do PCP não tem etapas (devolve null). */
export function progressoDaDemanda(d: DemandaDev): { feitas: number; total: number; pct: number } | null {
  if (ehPedidoDoPcp(d)) return null;
  const etapas = d.etapas || [];
  if (!etapas.length) return null;
  const feitas = etapas.filter((e: { status?: string }) => e.status === 'concluida').length;
  return { feitas, total: etapas.length, pct: Math.round((feitas / etapas.length) * 100) };
}

/** Quem está com a etapa que está valendo e para quando ela está prevista (só quando a etapa já foi iniciada). */
export function responsavelDaEtapaAtiva(d: DemandaDev): { nome: string; previsao: string | null; iniciada: boolean } | null {
  if (ehPedidoDoPcp(d)) return null;
  const i = indiceDaEtapaAtiva(d);
  const e = i >= 0 ? (d.etapas || [])[i] : null;
  if (!e) return null;
  const iniciada = e.status === 'em_andamento';
  const nome = String(e.responsavel || '').trim();
  if (!iniciada && !nome) return null;
  return { nome, previsao: e.data_prevista ? String(e.data_prevista).slice(0, 10) : null, iniciada };
}

// ── a ordem dentro da coluna ────────────────────────────────────────────────────────────────────────────────────────
/** Quem pede ação (vermelho) vem primeiro; depois quem mexeu por último. Empate: o número da OP e o id, para a ordem nunca pular de um clique a outro. */
export function ordenarDaColuna<T extends { d: DemandaDev; al: AlertasDev }>(itens: T[]): T[] {
  const peso = (x: T) => selosDoCartao(x.d, x.al).filter(s => s.familia === 'erro').length;
  return [...itens].sort((a, b) =>
    peso(b) - peso(a)
    || String(b.d.atualizado_em || b.d.criado_em || '').localeCompare(String(a.d.atualizado_em || a.d.criado_em || ''))
    || String(a.d.id).localeCompare(String(b.d.id)));
}

// ── quais colunas aparecem ──────────────────────────────────────────────────────────────────────────────────────────
/**
 * O filtro de situação decide quais colunas existem: "Em andamento" esconde Concluídas e Canceladas; "Concluídas" e "Canceladas" mostram só a sua; "Todas" mostra tudo, mas a coluna de
 * canceladas só aparece quando há alguma (senão seria uma coluna vazia à direita o tempo todo). A coluna "Pedidos do PCP" só aparece se há pedido (ou se não há filtro de situação a restringir).
 */
export function colunasVisiveis(filtro: FiltroDeSituacao, haCanceladas: boolean, haPedidosDoPcp: boolean): ColunaDoQuadro[] {
  if (filtro === 'concluidas') return [COLUNA_POR_ID.concluida];
  if (filtro === 'canceladas') return [COLUNA_POR_ID.cancelada];
  const emAndamento = COLUNAS_DEV.filter(c => c.id !== 'concluida' && c.id !== 'cancelada' && (c.id !== 'pcp' || haPedidosDoPcp));
  if (filtro === 'andamento') return emAndamento;
  return [...emAndamento, COLUNA_POR_ID.concluida, ...(haCanceladas ? [COLUNA_POR_ID.cancelada] : [])];
}

/** A concluída que entra no quadro: a de até 30 dias (pela última gravação) ou todas, se a pessoa pediu. Sem data legível, entra (nunca some por falta de data). */
export function concluidaNaJanela(d: DemandaDev, agoraMs: number, mostrarAntigas: boolean): boolean {
  if (mostrarAntigas) return true;
  const dias = diasDesde(d.atualizado_em || d.criado_em, agoraMs);
  return dias === null || dias <= DIAS_DAS_CONCLUIDAS_NO_QUADRO;
}

// ── soltar o cartão em outra coluna ─────────────────────────────────────────────────────────────────────────────────
/** Pode começar a arrastar? Só a demanda em andamento de verdade: concluída e cancelada não andam, e o pedido do PCP não tem etapas. */
export const podeArrastar = (d: DemandaDev): boolean => {
  const c = colunaDaDemanda(d);
  return c !== 'concluida' && c !== 'cancelada' && c !== 'pcp';
};

/**
 * O que o quadro diz quando um cartão é solto numa coluna diferente da dele. NUNCA grava: a janela da demanda abre e a faixa explica o caminho. Devolve null quando soltou na própria coluna.
 * A frase diz o que falta para o cartão chegar lá, em linguagem de processo.
 */
export function avisoDeSolta(d: DemandaDev, destino: ColunaDev): string | null {
  const origem = colunaDaDemanda(d);
  if (origem === destino) return null;
  const nome = d.titulo || 'a demanda';
  const abre = `Abri “${nome}” para você.`;
  const iDestino = /^e[1-8]$/.test(destino) ? Number(destino.slice(1)) - 1 : -1;
  const iAtual = /^e[1-8]$/.test(origem) ? Number(origem.slice(1)) - 1 : -1;
  if (destino === 'cancelada') return `${abre} Cancelar é pelo menu ⋯ da demanda e pede o motivo; nada é apagado.`;
  if (destino === 'concluida') return `${abre} A demanda só conclui quando a última etapa (Entrega) é concluída; não dá para pular as etapas arrastando.`;
  if (destino === 'pcp') return `${abre} “Pedidos do PCP” é só dos pedidos que o PCP fez à Engenharia.`;
  if (destino === 'a_definir') return `${abre} O tipo de desenvolvimento pode ser trocado pelo botão “Alterar o tipo”; a demanda não volta a “A definir” arrastando.`;
  if (iDestino > iAtual && iAtual >= 0)
    return `${abre} Para chegar em ${NOMES_DAS_ETAPAS[iDestino]} é preciso concluir antes ${iDestino - iAtual === 1 ? 'a etapa' : 'as etapas'} ${NOMES_DAS_ETAPAS[iAtual]}${iDestino - iAtual > 1 ? ' e as seguintes' : ''}: cada uma tem os seus entregáveis e a sua porta de decisão, que se cumprem na própria demanda.`;
  if (iDestino >= 0 && iDestino < iAtual) return `${abre} Voltar de etapa é pelo menu ⋯ da demanda (“Voltar etapa”) e pede o motivo.`;
  if (origem === 'a_definir' && iDestino >= 0) return `${abre} Primeiro escolha o tipo de desenvolvimento; depois inicie a Concepção, que é onde toda demanda começa.`;
  return `${abre} A etapa da demanda muda dentro dela, quando a etapa atual é concluída.`;
}
