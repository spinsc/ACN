// ─────────────────────────────────────────────────────────────────────────────
// VIAGENS — o Simulador de orçamento (pedido do usuário em 09/12/2026: "uma aba de simulador das viagens para os orçamentos")
//
// Só regra, sem tela nem internet. O Simulador é a mesma conta do orçamento da viagem (ViagemCalculo.ts) sem criar viagem nenhuma: a pessoa informa saída, paradas, dias no local,
// pessoas e os custos, e vê o orçado. NADA é gravado no banco (decidido com o usuário em 09/12/2026): a simulação vale só enquanto a tela está aberta; para aproveitar há "Criar a
// viagem a partir desta simulação" (abre a Nova viagem preenchida, como a cópia da viagem, sem gravar até a pessoa salvar), "Copiar texto" e "Imprimir".
//
// Decisões do usuário em 09/12/2026:
//   • Quem usa: quem tem a aba Viagens E também o Comercial, o CRM e as Licitações sem a aba Viagens (para esses a tela Viagens abre só com o Simulador: `soSimuladorDeViagens`).
//   • Valores de partida: digitados, e o navegador lembra os últimos usados (combustível, consumo, diária, alimentação…). A frota não guarda consumo; o carro escolhido só consta no texto.
//   • Um cenário só, com margem e valor do km rodado (a mesma conta do orçamento da viagem).
// ─────────────────────────────────────────────────────────────────────────────
import { CUSTOS_PADRAO, textoDoOrcamento } from './ViagemCalculo';
import { assinaturaDoRoteiro } from './ViagemRota';
import type { Ponto } from './ViagemRota';
import type { ResultadoViagem } from './ViagemCalculo';
import type { Livre } from './LivreTipos';

/** Onde o navegador guarda os últimos valores digitados (só no aparelho; não vai ao banco). */
export const CHAVE_DOS_VALORES_LEMBRADOS = 'acn_viagem_simulador_valores';

/** Os custos que valem de uma simulação para a próxima. Fora ficam o que é de UMA viagem só: pedágios, outros custos e as noites digitadas. */
export const CAMPOS_LEMBRADOS = [
  'consumo_km_l', 'preco_combustivel', 'custo_km_desgaste', 'horas_por_dia', 'diaria_quarto', 'quartos', 'alimentacao_pessoa_dia', 'valor_km_rodado', 'margem_pct',
] as const;

/** Os valores guardados voltam só se forem número finito e não negativo (o `valor_km_rodado` pode ser nulo = custo real); texto estragado nunca derruba a tela. */
export function lerValoresLembrados(texto: string | null | undefined): Record<string, number | string | null> {
  if (!texto) return {};
  let bruto: Livre;
  try { bruto = JSON.parse(texto); } catch { return {}; }
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return {};
  const saida: Record<string, number | string | null> = {};
  for (const k of CAMPOS_LEMBRADOS) {
    const x = bruto[k];
    if (k === 'valor_km_rodado' && x === null) { saida[k] = null; continue; }
    if (typeof x === 'number' && Number.isFinite(x) && x >= 0) saida[k] = x;
  }
  if (typeof bruto.hora_saida === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(bruto.hora_saida)) saida.hora_saida = bruto.hora_saida;
  return saida;
}

/** O que guardar: só os campos lembrados do `custos` da simulação (devolve o texto pronto para gravar). */
export function valoresParaLembrar(custos: Livre): string {
  const s: Record<string, unknown> = {};
  for (const k of CAMPOS_LEMBRADOS) if (custos && k in custos) s[k] = custos[k];
  if (custos && typeof custos.hora_saida === 'string') s.hora_saida = custos.hora_saida;
  return JSON.stringify(s);
}

/** A simulação em branco: os custos de partida são os padrões do sistema com os últimos valores lembrados por cima. */
export function simulacaoVazia(lembrados: Record<string, number | string | null> = {}): Livre {
  return {
    titulo: '', data_saida: '', pessoas: 1, origem: null, paradas: [] as Livre[], ida_e_volta: true, otimizar_ordem: true, rota: null,
    custos: { ...CUSTOS_PADRAO, ...lembrados, pedagios: [], outros: [], noites: null },
  };
}

/** A rota guardada já não corresponde ao roteiro da tela (o roteiro mudou depois do cálculo)? */
export function rotaDesatualizada(v: Livre): boolean {
  return !!v?.rota && v.rota.assinatura !== assinaturaDoRoteiro(v.origem, (v.paradas || []) as Ponto[], !!v.ida_e_volta, !!v.otimizar_ordem);
}

/** O que falta para o orçamento ter km, tempo, combustível, noites e alimentação. Vazio = pode confiar nos números. */
export function faltaParaSimular(v: Livre): string[] {
  const falta: string[] = [];
  if (!v?.origem) falta.push('o ponto de saída');
  if (!(v?.paradas || []).length) falta.push('ao menos uma parada');
  if (v?.origem && (v?.paradas || []).length) {
    if (!v?.rota) falta.push('calcular a rota');
    else if (rotaDesatualizada(v)) falta.push('recalcular a rota (o roteiro mudou depois do último cálculo)');
  }
  return falta;
}

/** Aplica a rota calculada à simulação; com a melhor ordem, as paradas passam para a ordem que o serviço achou. */
export function comRotaCalculada(v: Livre, rota: Livre): Livre {
  let paradas: Livre[] = v.paradas || [];
  if (rota.otimizada) {
    const porId = new Map(paradas.map((p: Livre) => [p.id, p]));
    paradas = (rota.ordem as string[]).map(id => porId.get(id)).filter(Boolean) as Livre[];
  }
  return { ...v, paradas, rota: { ...rota, assinatura: assinaturaDoRoteiro(v.origem, paradas as Ponto[], !!v.ida_e_volta, !!v.otimizar_ordem) } };
}

const clonar = <T,>(x: T): T => (x === null || x === undefined ? x : JSON.parse(JSON.stringify(x)));

/**
 * Os dados da Nova viagem a partir da simulação: roteiro, rota já calculada, custos, pessoas, título e data de saída (a viagem real vai à aprovação, então título e data de saída entram).
 * Fica de fora o carro da simulação (a frota da viagem real é escolhida pela Adaptação em Provisionamento).
 */
export function dadosParaCriarViagem(v: Livre): Livre {
  return {
    titulo: String(v?.titulo || '').trim(),
    data_saida: v?.data_saida || '',
    pessoas: Math.max(1, Math.floor(Number(v?.pessoas) || 1)),
    origem: clonar(v?.origem) || null,
    paradas: clonar(v?.paradas) || [],
    ida_e_volta: !!v?.ida_e_volta,
    otimizar_ordem: !!v?.otimizar_ordem,
    rota: clonar(v?.rota) || null,
    custos: clonar(v?.custos) || {},
  };
}

/** O orçamento da simulação em texto, para colar numa mensagem ou num e-mail (a mesma conta e as mesmas linhas do orçamento da viagem, com o aviso de que é simulação). */
export function textoDaSimulacao(v: Livre, r: ResultadoViagem, veiculo?: string): string {
  const base = textoDoOrcamento({ ...v, titulo: v?.titulo || 'simulação sem título' }, r).split('\n');
  base[0] = base[0].replace('ORÇAMENTO DE VIAGEM', 'SIMULAÇÃO DE ORÇAMENTO DE VIAGEM');
  const i = base.findIndex(l => l.startsWith('Pessoas:'));
  if (veiculo && i >= 0) base.splice(i + 1, 0, `Veículo: ${veiculo}`);
  base.push('', 'Valores estimados, sem pedágio automático: confira antes de fechar com o cliente.');
  return base.join('\n');
}

/** O título que a impressão e a cópia usam. */
export const TITULO_DA_IMPRESSAO = 'Simulação de orçamento de viagem';
