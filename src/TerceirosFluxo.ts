// Serviços de terceiros: as regras do PEDIDO e do QUADRO (fatia T2 do PLANO_SERVICOS_TERCEIROS.md, pedido do usuário em 22/11/2026).
// Tudo aqui é conta pura, sem tela e sem banco, no modelo de ViagemFluxo.ts (as colunas, os passos que cada pessoa pode dar e o porquê quando não pode).
// Quem confere de verdade é o banco: as funções `terceiros_*` repetem estas regras (`terceiros_pode_mexer` e `terceiros_pode_marcar_data`) e recusam o que a tela deixasse passar;
// a tela só deixa de oferecer o botão que o banco recusaria. Por isso `podeMexerNoServico` e `podeMarcarData` têm de andar juntos com o SQL (supabase/sql/terceiros_servicos_t1.sql).
import { ehAdminOuGerente, temPermissaoDeTerceiros } from './utils/permissoes';
import type { PermissaoDeTerceiros } from './utils/permissoes';
import { combinaBusca } from './SearchUtils';
import { lerValorDigitado } from './LerValor';
import type { TipoDeServico, PrestadorDeTerceiros, OndeSeFaz } from './TerceirosModelo';
import type { Livre } from './LivreTipos';

export type SituacaoDoServico = 'solicitado' | 'agendado' | 'realizado' | 'cancelado';
export type PeriodoDoServico = 'manha' | 'tarde' | 'dia_todo';
export type LigacaoDoServico = 'op' | 'os' | 'demanda' | 'projeto';
export type FamiliaDoSelo = 'ok' | 'atencao' | 'erro' | 'info' | 'neutro' | 'marca';

/** A situação da ordem de serviço em lote (T4, 23/11/2026): `montada` = aguardando a assinatura do prestador; `enviada` = as peças estão no prestador; `fechada` = voltaram e os serviços foram dados como realizados. */
export type SituacaoDaOrdem = 'montada' | 'enviada' | 'fechada' | 'cancelada';

export type PecaDoServico = { descricao: string; quantidade: number | null };
/** `caminho` é a chave no armazenamento (bucket acn-media, pasta terceiros/); o endereço de leitura sai dele, nada é guardado a mais. */
export type AnexoDoServico = { caminho: string; nome: string; tamanho?: number | null; por?: string | null; em?: string | null };
export type EventoDoServico = { em: string; por: string; acao: string; detalhe?: string };

export type ServicoDeTerceiro = {
  id: string; numero: string; tipo_id: string; descricao: string; status: SituacaoDoServico; status_desde: string;
  solicitante_id: string | null; solicitante_nome: string; solicitante_perfil: string | null;
  ligacao_tipo: LigacaoDoServico | null; ligacao_id: string | null; ligacao_rotulo: string | null; venda_base: string | null;
  prestador_id: string | null; onde: OndeSeFaz | null; valor_combinado: number | null; valor_final: number | null;
  data_desejada: string | null; data_agendada: string | null; periodo: PeriodoDoServico | null; data_realizada: string | null;
  conferido_por: string | null; conferido_em: string | null; pecas: PecaDoServico[]; anexos: AnexoDoServico[]; observacao: string | null;
  cancelado_motivo: string | null; cancelado_em: string | null; cancelado_por: string | null; historico?: EventoDoServico[];
  criado_em: string; criado_por: string | null; atualizado_em: string; atualizado_por: string | null;
  /** a ordem de serviço em lote em que o serviço está (a fechada continua apontada, para o rastro; a cancelada solta os serviços) */
  ordem_id?: string | null;
  /** os três abaixo NÃO vêm do banco: `anexarOrdens` (TerceirosOrdens.ts) os põe a partir da lista de ordens lida. 'desconhecida' = a ordem não foi lida (trata-se como ativa, por segurança) */
  ordem_numero?: string | null; ordem_status?: SituacaoDaOrdem | 'desconhecida' | null; ordem_previsao_retorno?: string | null;
  /** T5 (23/11/2026): o pedido de pagamento ao Financeiro (a demanda que nasceu do serviço) e a saída da vistoria de pátio ligada a ele; vêm do banco, junto das outras colunas do serviço */
  pagamento_demanda_id?: string | null; pagamento_pedido_em?: string | null; pagamento_pedido_por?: string | null;
  vistoria_id?: string | null; vistoria_ligada_em?: string | null; vistoria_ligada_por?: string | null;
  /** os campos abaixo também NÃO vêm do banco: `anexarPagamentos` (TerceirosPagamento.ts) e `anexarVistorias` (TerceirosVistoria.ts) os põem a partir da demanda e da saída lidas.
   *  'desconhecido' / 'desconhecida' = a leitura falhou: a tela não afirma nada (nem "a pagar", nem "no prestador") em cima do que não conseguiu ler */
  pagamento_situacao?: SituacaoDoPagamento;
  vistoria_status?: 'Saiu' | 'Retornou' | 'desconhecida' | null;
  vistoria_saida?: string | null; vistoria_retorno?: string | null; vistoria_previsao?: string | null; vistoria_destino?: string | null;
  /** O veículo (pedido do usuário em 26/11/2026): NÃO vem do serviço, que só guarda o número da OP ou da OS; `anexarVeiculos` (TerceirosServicos.ts) o põe a partir da OP/OS lida.
   *  `veiculo_nao_lido` = a leitura falhou: a tela diz "veículo não lido" e nunca "sem veículo". Serviço sem OP nem OS (avulso, de demanda ou projeto) não tem veículo a mostrar. */
  veiculo_modelo?: string | null; veiculo_placa?: string | null; veiculo_chassi?: string | null; veiculo_nao_lido?: boolean; veiculo_lido?: boolean;
};

// ── o veículo e o que será feito nele (pedido do usuário em 26/11/2026: "mostrar o veículo e o que será pintado") ─────────────────────────────────────
/** "Ranger XLS CD · RYJ3J41": o modelo e a placa (ou o chassi, se não há placa). Vazio quando o serviço não tem veículo a mostrar. */
export function textoDoVeiculo(s: Pick<ServicoDeTerceiro, 'veiculo_modelo' | 'veiculo_placa' | 'veiculo_chassi'>): string {
  const t = (v: unknown) => String(v ?? '').trim();
  return [t(s.veiculo_modelo), t(s.veiculo_placa) || t(s.veiculo_chassi)].filter(Boolean).join(' · ');
}
/** O veículo já com o aviso de leitura que falhou: é o que o cartão, a lista e a janela escrevem. Vazio = não há o que mostrar. */
export const veiculoParaMostrar = (s: ServicoDeTerceiro): string =>
  (s.veiculo_nao_lido ? 'Veículo não lido' : textoDoVeiculo(s) || (s.veiculo_lido ? 'Sem veículo informado na OP' : ''));
/** A OP/OS foi lida e não tem modelo, placa nem chassi (49 dos 232 serviços de OP em 26/11/2026, quase todos do lote 1583.2608): a tela diz isso em cinza, não em vermelho. */
export const veiculoSemDado = (s: ServicoDeTerceiro): boolean => !s.veiculo_nao_lido && !textoDoVeiculo(s) && !!s.veiculo_lido;
/** Para a busca: modelo, placa e chassi (a busca acha o serviço pela placa ou pelo chassi). */
export const textoDeBuscaDoVeiculo = (s: Pick<ServicoDeTerceiro, 'veiculo_modelo' | 'veiculo_placa' | 'veiculo_chassi'>): string =>
  [s.veiculo_modelo, s.veiculo_placa, s.veiculo_chassi].filter(Boolean).join(' ');

/** Os carros de um grupo em poucas palavras: "2 Ranger · 1 Hilux SW4". Carro cuja leitura falhou entra como "veículo não lido". Vazio quando nenhum carro tem veículo a mostrar. */
export function resumoDosVeiculos(servicos: ServicoDeTerceiro[]): string {
  const por = new Map<string, number>();
  for (const s of servicos) {
    const modelo = s.veiculo_nao_lido ? 'veículo não lido' : String(s.veiculo_modelo || '').trim() || (textoDoVeiculo(s) ? 'sem modelo' : (s.veiculo_lido ? 'sem veículo informado' : ''));
    if (modelo) por.set(modelo, (por.get(modelo) || 0) + 1);
  }
  return [...por.entries()].map(([m, n]) => `${n} ${m}`).join(' · ');
}

/** "2× Grade · Para-choque": as peças que vão ao prestador, em uma linha. Vazio quando nenhuma peça foi informada. */
export function textoDasPecas(s: Pick<ServicoDeTerceiro, 'pecas'>): string {
  return (s.pecas || []).filter(p => p && String(p.descricao || '').trim())
    .map(p => `${p.quantidade != null && Number(p.quantidade) > 1 ? `${p.quantidade}× ` : ''}${String(p.descricao).trim()}`).join(' · ');
}
/** O nome da lista de peças: nos serviços de pintura é "O que será pintado"; nos outros, "Peças". */
export const rotuloDasPecas = (tipo?: { nome?: string | null } | null): string => (/pint/i.test(String(tipo?.nome || '')) ? 'O que será pintado' : 'Peças');

/** `nenhum` = o pagamento não foi pedido (ou o pedido foi cancelado ou apagado no Financeiro: pode pedir de novo); `pedido` = a demanda está aberta no Financeiro; `pago` = o Financeiro a concluiu. */
export type SituacaoDoPagamento = 'nenhum' | 'pedido' | 'pago' | 'desconhecido';
export const situacaoDoPagamento = (s: Pick<ServicoDeTerceiro, 'pagamento_situacao'>): SituacaoDoPagamento => s.pagamento_situacao || 'nenhum';
/**
 * "A pagar": serviço realizado, com valor final maior que zero, cujo pagamento ainda não foi pedido. É a conta do contador do Quadro (só para quem vê valores) e do selo "A pagar".
 * A situação 'desconhecido' (a leitura da demanda falhou) NÃO conta: a tela não pode chamar de "a pagar" o que talvez já esteja no Financeiro.
 */
export const estaAPagar = (s: Pick<ServicoDeTerceiro, 'status' | 'valor_final' | 'pagamento_situacao'>): boolean =>
  s.status === 'realizado' && Number(s.valor_final) > 0 && situacaoDoPagamento(s) === 'nenhum';

/**
 * O serviço está numa ordem que ainda não terminou (montada ou enviada)? Então ele anda COM a ordem: o banco recusa agendar, realizar, voltar, cancelar e alterar o serviço sozinho,
 * e a tela some com esses botões e manda a pessoa para a ordem. Ordem fechada ou cancelada não prende ninguém. Ordem que a tela não conseguiu ler vale como ativa: o banco decide.
 */
export const estaEmOrdemAtiva = (s: Pick<ServicoDeTerceiro, 'ordem_id' | 'ordem_status'>): boolean =>
  !!s.ordem_id && s.ordem_status !== 'fechada' && s.ordem_status !== 'cancelada';

// ═══ AS COLUNAS ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Três colunas de andamento (decisão do usuário em 22/11/2026): "no prestador", atrasado, choque de data e a pagar são SELOS calculados, não colunas, para ninguém ter um passo a mais ao atualizar.
// Desde 01/12/2026 (pedido do usuário) o quadro tem mais duas colunas, "Pagamento solicitado" e "Pago": elas NÃO são situações do serviço (ele continua "realizado" no banco), são o
// que o pagamento diz — lido da demanda do Financeiro (`situacaoDoPagamento`) — e por isso o cartão não se arrasta PARA elas por um passo de andamento: arrastar o realizado para
// "Pagamento solicitado" abre o pedido de pagamento, e "Pago" só o Financeiro conclui. O Cancelado sai do quadro e fica no filtro "Cancelados".
export type ColunaDoQuadro = SituacaoDoServico | 'pagamento_pedido' | 'pago';
export const COLUNAS_TERCEIROS: { id: ColunaDoQuadro; rotulo: string; ajuda: string; familia: FamiliaDoSelo }[] = [
  { id: 'solicitado', rotulo: 'A definir', familia: 'atencao', ajuda: 'O serviço foi pedido; falta escolher o prestador e marcar o dia.' },
  { id: 'agendado', rotulo: 'Agendado', familia: 'info', ajuda: 'Prestador, dia e período marcados.' },
  { id: 'realizado', rotulo: 'Realizado', familia: 'ok', ajuda: 'O serviço foi feito e conferido, e o pagamento ainda não foi pedido ao Financeiro (ou não há o que pagar).' },
  { id: 'pagamento_pedido', rotulo: 'Pagamento solicitado', familia: 'info', ajuda: 'O pagamento foi pedido ao Financeiro e a demanda ainda não foi concluída.' },
  { id: 'pago', rotulo: 'Pago', familia: 'ok', ajuda: 'O Financeiro concluiu o pedido de pagamento.' },
];
export const COLUNA_CANCELADO: { id: SituacaoDoServico; rotulo: string; ajuda: string; familia: FamiliaDoSelo } =
  { id: 'cancelado', rotulo: 'Cancelado', familia: 'neutro', ajuda: 'Pedido cancelado, com o motivo no histórico. Nada se apaga.' };

const POR_COLUNA: Record<string, typeof COLUNAS_TERCEIROS[number]> = Object.fromEntries([...COLUNAS_TERCEIROS, COLUNA_CANCELADO].map(c => [c.id, c]));
export const rotuloDaSituacao = (s: string): string => POR_COLUNA[s]?.rotulo || String(s);
export const colunaDoServico = (s: Pick<ServicoDeTerceiro, 'status'>) => POR_COLUNA[s.status] || COLUNAS_TERCEIROS[0];
/**
 * A coluna do QUADRO em que o serviço aparece: a da situação dele, e o realizado se divide pelo pagamento. Pagamento "desconhecido" (a leitura da demanda falhou) fica em "Pagamento solicitado",
 * porque houve um pedido (só o serviço com `pagamento_demanda_id` pode estar nesse estado) e o selo do cartão diz "situação não lida"; nunca vai a "Pago" sem a leitura ter dito.
 */
export function colunaDoQuadro(s: Pick<ServicoDeTerceiro, 'status' | 'pagamento_situacao'>): ColunaDoQuadro {
  if (s.status !== 'realizado') return s.status;
  const p = situacaoDoPagamento(s);
  return p === 'pago' ? 'pago' : p === 'pedido' || p === 'desconhecido' ? 'pagamento_pedido' : 'realizado';
}
export const ehColunaDePagamento = (c: string): boolean => c === 'pagamento_pedido' || c === 'pago';

export const PERIODOS: { id: PeriodoDoServico; rotulo: string }[] = [
  { id: 'manha', rotulo: 'Manhã' }, { id: 'tarde', rotulo: 'Tarde' }, { id: 'dia_todo', rotulo: 'Dia todo' },
];
export const rotuloDoPeriodo = (p: string | null | undefined): string => PERIODOS.find(x => x.id === p)?.rotulo || '—';

export const ROTULO_DA_LIGACAO: Record<string, string> = { op: 'OP', os: 'OS', demanda: 'Demanda', projeto: 'Projeto' };
/** "OP A1673.2609/03", "OS 2611-021"… ou "Sem ligação" (o serviço avulso). */
export const rotuloDaLigacao = (s: Pick<ServicoDeTerceiro, 'ligacao_tipo' | 'ligacao_rotulo'>): string =>
  (s.ligacao_tipo ? `${ROTULO_DA_LIGACAO[s.ligacao_tipo] || s.ligacao_tipo}${s.ligacao_rotulo ? ' ' + s.ligacao_rotulo : ''}` : 'Sem ligação');

/** O título do cartão (pedido do usuário em 01/12/2026, para achar na hora de juntar vários serviços numa nota só): "TS-00290 - A1742.2611/01" (o número do serviço e o da OP ou da OS que ele atende). Serviço avulso fica só com o número. */
export const tituloDoServico = (s: Pick<ServicoDeTerceiro, 'numero' | 'ligacao_rotulo'>): string =>
  (s.ligacao_rotulo ? `${s.numero} - ${s.ligacao_rotulo}` : s.numero);

/** Os números dos serviços de um cartão de grupo: "TS-00290 a TS-00294" quando seguem um atrás do outro; senão os três primeiros e "+N". */
export function numerosDoGrupo(servicos: Pick<ServicoDeTerceiro, 'numero'>[]): string {
  const lista = servicos.map(s => String(s.numero || '')).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  if (lista.length === 0) return '';
  if (lista.length === 1) return lista[0];
  const n = (t: string) => Number((/(\d+)$/.exec(t) || [])[1]);
  const seguidos = lista.every((t, i) => i === 0 || n(t) === n(lista[i - 1]) + 1);
  if (seguidos) return `${lista[0]} ${lista.length === 2 ? 'e' : 'a'} ${lista[lista.length - 1]}`;
  return lista.length <= 3 ? lista.join(', ') : `${lista.slice(0, 3).join(', ')} +${lista.length - 3}`;
}

/** Uma cor fixa (0 a 11) para cada tipo de serviço que o módulo já tem, para o mesmo tipo ter a mesma cor em toda tela; tipo novo cai na cor 11. */
const COR_DOS_TIPOS: Record<string, number> = {
  pelicula: 0, plotagem: 1, pintura: 2, 'pintura eletrostatica': 3, lavagem: 4, funilaria: 5, mecanica: 6, 'corte e dobra': 7, blindagem: 8, outro: 9, 'adaptacao externa': 10,
};
export function corDoTipo(nome: string | null | undefined): number {
  const t = String(nome || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  return t in COR_DOS_TIPOS ? COR_DOS_TIPOS[t] : 11;   // tipo que o Admin criar depois: cinza azulado, até alguém escolher uma cor fixa para ele aqui
}

// ═══ DATAS (texto AAAA-MM-DD; nunca `new Date(texto)` para o dia: a meia-noite de Londres é o dia anterior no Brasil) ══════════════════════════════
const meioDia = (iso: string): number => new Date(`${String(iso).slice(0, 10)}T12:00:00`).getTime();
export const diasEntreDatas = (de: string, ate: string): number => Math.round((meioDia(ate) - meioDia(de)) / 86400000);
export function somarDiasISO(iso: string, dias: number): string {
  const d = new Date(meioDia(iso));
  d.setDate(d.getDate() + dias);
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}
/** Dias na coluna em que o cartão está (a partir de `status_desde`). */
export function diasNaColunaDoServico(s: Pick<ServicoDeTerceiro, 'status_desde' | 'atualizado_em' | 'criado_em'>, agora = new Date()): number {
  const t = new Date(s.status_desde || s.atualizado_em || s.criado_em || '').getTime();
  return Number.isFinite(t) ? Math.max(0, Math.floor((agora.getTime() - t) / 86400000)) : 0;
}

// ═══ QUEM PODE O QUÊ (espelho das funções do banco) ═══════════════════════════════════════════════════════════════════════════════════════════════
/** Diretoria = Admin e perfis "Gerente …", a mesma conta de `terceiros_ator()` no banco (a equipe do Comercial que só vale como gerente em outras telas NÃO conta aqui). */
export const ehDaDiretoria = (u: Livre): boolean => ehAdminOuGerente(u);
/** Adaptação = quem tem a aba `producao` (lista de abas vazia = todas), a conta de `tem_aba('producao')`. */
export function ehDaAdaptacao(u: Livre): boolean {
  const abas = u?.abas_permitidas;
  return !Array.isArray(abas) || abas.length === 0 || abas.includes('producao');
}
/** Valores (combinado e final) só para quem já vê valores no sistema: o campo vazio vale "vê" (decisão do usuário em 22/11/2026, o mesmo padrão do Compras). */
export const veValores = (u: Livre): boolean => u?.ver_valores !== false;

const foiPedidoPor = (u: { id?: unknown } | null | undefined, s: Pick<ServicoDeTerceiro, 'solicitante_id'>): boolean => !!(u?.id && s?.solicitante_id && String(s.solicitante_id) === String(u.id));

/** Altera os dados, dá como realizado, reabre e cancela: diretoria, quem pediu e, nos tipos da Adaptação, a Adaptação.
 *  02/12/2026: `acao` diz qual permissão fina (Admin → Usuários) também vale para esta conta: realizar (dar como realizado e reabrir), cancelar, editar (alterar dados e anexos),
 *  pagamento (pedir o pagamento) e saida (ligar a saída da Vistoria). Sem `acao` vale só a regra de sempre. O banco repete: `terceiros_pode_mexer(…, perm)`. */
export function podeMexerNoServico(u: unknown, s: Pick<ServicoDeTerceiro, 'solicitante_id'>, tipo: Pick<TipoDeServico, 'quem_marca_data'> | null | undefined, acao?: PermissaoDeTerceiros): boolean {
  if (!u) return false;
  if (ehDaDiretoria(u)) return true;
  if (foiPedidoPor(u, s)) return true;
  if (acao && temPermissaoDeTerceiros(u, acao)) return true;
  return tipo?.quem_marca_data === 'adaptacao' && ehDaAdaptacao(u);
}
/** Marca, muda e tira a data: nos tipos da Adaptação só ela (e a diretoria), mesmo que o Comercial tenha pedido; nos outros, quem pediu (e a diretoria). Mais quem recebeu a permissão "agendar" (02/12/2026). */
export function podeMarcarData(u: unknown, s: Pick<ServicoDeTerceiro, 'solicitante_id'>, tipo: Pick<TipoDeServico, 'quem_marca_data'> | null | undefined): boolean {
  if (!u) return false;
  if (ehDaDiretoria(u)) return true;
  if (temPermissaoDeTerceiros(u, 'agendar')) return true;
  if (tipo?.quem_marca_data === 'adaptacao') return ehDaAdaptacao(u);
  return foiPedidoPor(u, s);
}

/** A frase de quem marca o dia deste tipo, para a tela explicar por que o botão não aparece. */
export const explicacaoDeQuemMarcaOData = (tipo: Pick<TipoDeServico, 'quem_marca_data' | 'nome'> | null | undefined): string =>
  (tipo?.quem_marca_data === 'adaptacao'
    ? `Em ${String(tipo.nome || 'este tipo').toLowerCase()} quem marca o dia com o prestador é a Adaptação (ou um gerente). O pedido espera em "A definir" com a data que foi desejada.`
    : 'Só quem pediu o serviço, os gerentes, o Admin e quem recebeu a permissão de agendar serviços marcam o dia.');

// ═══ OS PASSOS (o modelo é movimentosDaViagem, de ViagemFluxo.ts) ═════════════════════════════════════════════════════════════════════════════════
export type AcaoDoServico = 'agendar' | 'reagendar' | 'realizar' | 'voltar_a_definir' | 'reabrir' | 'cancelar' | 'pedir_pagamento';
export type MovimentoDoServico = {
  acao: AcaoDoServico;
  para: SituacaoDoServico;
  rotulo: string;                       // o texto do botão ou do item de menu
  sentido: 'avanca' | 'volta' | 'lateral' | 'cancela';
  pedeMotivo: boolean;                  // voltar, reabrir e cancelar pedem motivo (o banco exige 5 letras ou mais)
  abreJanela: boolean;                  // agendar e dar como realizado pedem dados (janela própria)
  perigo?: boolean;
};

/** Os passos que ESTA pessoa pode dar a partir da situação em que o serviço está. */
export function movimentosDoServico(s: ServicoDeTerceiro, tipo: TipoDeServico | null | undefined, u: unknown): MovimentoDoServico[] {
  const l: MovimentoDoServico[] = [];
  if (!s) return l;
  // o serviço de uma ordem montada ou enviada anda com a ordem (T4): sem passo individual; quem mexe é a janela da ordem
  if (estaEmOrdemAtiva(s)) return l;
  const realiza = podeMexerNoServico(u, s, tipo, 'realizar');   // dar como realizado e reabrir
  const cancela = podeMexerNoServico(u, s, tipo, 'cancelar');
  const data = podeMarcarData(u, s, tipo);
  if (s.status === 'solicitado') {
    if (data) l.push({ acao: 'agendar', para: 'agendado', rotulo: 'Agendar (prestador, dia e período)', sentido: 'avanca', pedeMotivo: false, abreJanela: true });
    if (realiza) l.push({ acao: 'realizar', para: 'realizado', rotulo: 'Dar como realizado', sentido: 'avanca', pedeMotivo: false, abreJanela: true });
    if (cancela) l.push({ acao: 'cancelar', para: 'cancelado', rotulo: 'Cancelar o pedido', sentido: 'cancela', pedeMotivo: true, abreJanela: false, perigo: true });
  } else if (s.status === 'agendado') {
    if (realiza) l.push({ acao: 'realizar', para: 'realizado', rotulo: 'Dar como realizado', sentido: 'avanca', pedeMotivo: false, abreJanela: true });
    if (data) l.push({ acao: 'reagendar', para: 'agendado', rotulo: 'Reagendar (outro dia, período ou prestador)', sentido: 'lateral', pedeMotivo: false, abreJanela: true });
    if (data) l.push({ acao: 'voltar_a_definir', para: 'solicitado', rotulo: 'Voltar para A definir (tira o dia marcado)', sentido: 'volta', pedeMotivo: true, abreJanela: false });
    if (cancela) l.push({ acao: 'cancelar', para: 'cancelado', rotulo: 'Cancelar o serviço', sentido: 'cancela', pedeMotivo: true, abreJanela: false, perigo: true });
  } else if (s.status === 'realizado') {
    if (realiza) l.push({ acao: 'reabrir', para: 'agendado', rotulo: 'Reabrir (volta para Agendado)', sentido: 'volta', pedeMotivo: true, abreJanela: false });
  }
  return l;
}

/** Soltar o cartão numa coluna (arrastar): o passo que leva até ela, ou o porquê de não poder. */
export function movimentoParaAColuna(s: ServicoDeTerceiro, tipo: TipoDeServico | null | undefined, destino: string, u: unknown): { movimento?: MovimentoDoServico; porque?: string } {
  if (colunaDoQuadro(s) === destino) return {};
  // as duas colunas do pagamento (01/12/2026): o cartão entra em "Pagamento solicitado" pedindo o pagamento e não sai das duas por arrastar
  const aqui0 = colunaDoQuadro(s);
  if (aqui0 === 'pago') return { porque: 'O pagamento deste serviço já foi feito (o Financeiro concluiu a demanda): o cartão não sai da coluna "Pago".' };
  if (aqui0 === 'pagamento_pedido') return { porque: 'O pagamento deste serviço já foi pedido ao Financeiro. Quando a demanda for concluída lá, o cartão vai sozinho para "Pago"; se o pedido for cancelado, ele volta para "Realizado".' };
  if (destino === 'pago') return { porque: 'Quem põe o serviço em "Pago" é o Financeiro, ao concluir a demanda de pagamento. Aqui o cartão chega lá sozinho.' };
  if (destino === 'pagamento_pedido') {
    if (s.status !== 'realizado') return { porque: 'Só se pede o pagamento do serviço que já foi dado como realizado.' };
    return { movimento: { acao: 'pedir_pagamento', para: 'realizado', rotulo: 'Pedir o pagamento ao Financeiro', sentido: 'avanca', pedeMotivo: false, abreJanela: true } };
  }
  if (s.status === destino) return {};
  if (estaEmOrdemAtiva(s)) return { porque: `Este serviço anda junto com a ordem ${s.ordem_numero || 'de serviço'}: abra a ordem para enviar as peças, dar o retorno ou tirar o serviço dela.` };
  const todos = movimentosDoServico(s, tipo, u);
  const m = todos.find(x => x.para === destino && x.acao !== 'reagendar');
  if (m) return { movimento: m };
  const aqui = rotuloDaSituacao(s.status);
  const nome = rotuloDaSituacao(destino);
  if (s.status === 'cancelado') return { porque: 'O pedido cancelado não volta: peça o serviço de novo.' };
  if (destino === 'cancelado') return { porque: 'Só quem pediu o serviço, os gerentes, o Admin e quem recebeu a permissão de cancelar serviços cancelam o pedido.' };
  if (destino === 'agendado' && s.status === 'solicitado' && !podeMarcarData(u, s, tipo)) return { porque: explicacaoDeQuemMarcaOData(tipo) };
  if (destino === 'realizado' && !podeMexerNoServico(u, s, tipo, 'realizar')) return { porque: 'Só quem pediu, a Adaptação (nos tipos dela), os gerentes, o Admin e quem recebeu a permissão de dar serviços como realizados dão o serviço como realizado.' };
  if (s.status === 'realizado' && destino === 'solicitado') return { porque: 'Daqui o serviço volta primeiro para "Agendado" (reabrir); depois pode voltar para "A definir".' };
  if (!todos.length) return { porque: `Você não pode mexer num serviço em "${aqui}".` };
  return { porque: `Daqui ("${aqui}") o serviço não vai direto para "${nome}". Use: ${todos.map(x => x.rotulo).join('; ')}.` };
}

// ═══ O QUE FALTA / O QUE ESTÁ ERRADO (a janela confere antes de chamar o banco; o banco confere de novo) ═══════════════════════════════════════════
export function erroDoAgendamento(d: { prestadorId: string; data: string; periodo: string }, hoje: string): string | null {
  if (!d.prestadorId) return 'Escolha o prestador que vai fazer o serviço.';
  if (!d.data) return 'Informe o dia do serviço.';
  if (d.data < hoje) return 'O dia do agendamento não pode ser anterior a hoje. Se o serviço já foi feito, dê-o como realizado.';
  if (!PERIODOS.some(p => p.id === d.periodo)) return 'Escolha o período: manhã, tarde ou dia todo.';
  return null;
}

const pareceNegativo = (texto: unknown): boolean => /^\s*(R\$\s*)?-/i.test(String(texto ?? ''));

/** `valor` é o texto digitado; "0" vale (o serviço pode ter saído sem custo), vazio não. */
export function erroDaConclusao(d: { data: string; valor: string; temPrestador: boolean }, hoje: string): string | null {
  if (!d.temPrestador) return 'Defina o prestador antes de dar o serviço como realizado.';
  if (!d.data) return 'Informe o dia em que o serviço foi feito.';
  if (d.data > hoje) return 'O dia em que o serviço foi feito não pode ser no futuro.';
  if (d.data < somarDiasISO(hoje, -365)) return 'O dia em que o serviço foi feito está a mais de um ano: confira a data.';
  // `lerValorDigitado` recusa o negativo como "não é número"; a pessoa que digitou "-5" merece a frase certa.
  if (pareceNegativo(d.valor)) return 'O valor final não pode ser negativo.';
  const v = lerValorDigitado(d.valor);
  if (v.vazio) return 'Informe o valor final cobrado pelo prestador (pode ser zero).';
  if (v.invalido) return 'O valor final não parece um número (exemplo: 1.250,00).';
  return null;
}

export const motivoValido = (t: unknown): boolean => String(t ?? '').trim().length >= 5;

// ── o formulário do pedido ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export type FormDoPedido = {
  tipo_id: string; descricao: string; onde: '' | OndeSeFaz; data_desejada: string; prestador_id: string; valor_combinado: string; observacao: string;
  pecas: { descricao: string; quantidade: string }[];
};
export const FORM_PEDIDO_VAZIO: FormDoPedido = { tipo_id: '', descricao: '', onde: '', data_desejada: '', prestador_id: '', valor_combinado: '', observacao: '', pecas: [] };

/** Tira as linhas de peça sem descrição e põe a quantidade como número (vazia vale "sem quantidade"). */
export function pecasParaGravar(pecas: FormDoPedido['pecas']): PecaDoServico[] {
  return (pecas || []).map(p => ({ descricao: String(p.descricao || '').trim().replace(/\s+/g, ' '), q: String(p.quantidade ?? '').trim() }))
    .filter(p => p.descricao)
    .map(p => ({ descricao: p.descricao, quantidade: p.q ? Number.parseInt(p.q, 10) : null }));
}

export function erroDoPedido(f: FormDoPedido, hoje: string, opcoes: { veValor: boolean; quantidadeDeServicos: number }): string | null {
  if (!f.tipo_id) return 'Escolha o tipo de serviço.';
  if (f.descricao.trim().length < 3) return 'Descreva o serviço (pelo menos 3 letras).';
  if (f.data_desejada && f.data_desejada < hoje) return 'A data desejada já passou: informe hoje ou uma data futura.';
  if (opcoes.veValor && f.valor_combinado.trim()) {
    if (pareceNegativo(f.valor_combinado)) return 'O valor combinado não pode ser negativo.';
    if (lerValorDigitado(f.valor_combinado).invalido) return 'O valor combinado não parece um número (exemplo: 1.250,00).';
  }
  for (const p of f.pecas || []) {
    const q = String(p.quantidade ?? '').trim();
    if (q && !/^\d{1,5}$/.test(q)) return `A quantidade da peça "${String(p.descricao || '').trim() || '(sem nome)'}" deve ser um número inteiro (ou ficar em branco).`;
    if (q && Number.parseInt(q, 10) < 1) return `A quantidade da peça "${String(p.descricao || '').trim() || '(sem nome)'}" deve ser 1 ou mais.`;
    if (q && !String(p.descricao || '').trim()) return 'Uma peça tem quantidade mas não tem nome: escreva o nome ou tire a linha.';
  }
  if (opcoes.quantidadeDeServicos < 1) return 'Marque pelo menos uma unidade para pedir o serviço.';
  if (opcoes.quantidadeDeServicos > 100) return 'Peça no máximo 100 unidades de uma vez (marque menos unidades e peça o resto em seguida).';
  return null;
}

/** O valor combinado digitado como número (ou null se vazio); a janela só chama depois de `erroDoPedido`. */
export const valorDigitadoOuNulo = (texto: string): number | null => {
  const v = lerValorDigitado(texto);
  return v.valor != null ? v.valor : null;
};

// ═══ VALORES ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const reaisDoServico = (v: unknown): string => (v == null || v === '' || Number.isNaN(Number(v)) ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
/** Final menos combinado (positivo = cobrou a mais); null quando falta um dos dois. */
export function diferencaDeValor(s: Pick<ServicoDeTerceiro, 'valor_combinado' | 'valor_final'>): number | null {
  if (s.valor_combinado == null || s.valor_final == null) return null;
  return Math.round((Number(s.valor_final) - Number(s.valor_combinado)) * 100) / 100;
}
export function textoDaDiferenca(s: Pick<ServicoDeTerceiro, 'valor_combinado' | 'valor_final'>): string {
  const d = diferencaDeValor(s);
  if (d === null) return '';
  if (d === 0) return 'igual ao combinado';
  return `${d > 0 ? '+' : '−'}${reaisDoServico(Math.abs(d))} ${d > 0 ? 'acima' : 'abaixo'} do combinado`;
}

// ═══ SELOS CALCULADOS (o que o cartão mostra além da coluna) ═══════════════════════════════════════════════════════════════════════════════════════
export type SeloDoServico = { id: string; rotulo: string; familia: FamiliaDoSelo; title?: string };

/** "2026-11-25" → "25/11" ("—" se não for data); a mesma conta de `diaCurto` (TerceirosPecas.tsx), repetida aqui porque aquele arquivo importa este. */
const diaMes = (iso: unknown): string => { const m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${m[2]}/${m[1]}` : '—'; };

export const estaAtrasado = (s: Pick<ServicoDeTerceiro, 'status' | 'data_agendada'>, hoje: string): boolean => s.status === 'agendado' && !!s.data_agendada && s.data_agendada < hoje;
export const diasDeAtraso = (s: Pick<ServicoDeTerceiro, 'status' | 'data_agendada'>, hoje: string): number => (estaAtrasado(s, hoje) ? diasEntreDatas(s.data_agendada as string, hoje) : 0);

/** Os selos do serviço. `choques` vem de `choquesDeData` (calculado uma vez para a lista toda). */
export function selosDoServico(s: ServicoDeTerceiro, hoje: string, tipo: Pick<TipoDeServico, 'quem_marca_data'> | null | undefined, choques?: Map<string, string[]>, verValor = false): SeloDoServico[] {
  const l: SeloDoServico[] = [];
  if (s.status === 'solicitado') {
    if (!s.prestador_id) l.push({ id: 'sem_prestador', rotulo: 'Sem prestador', familia: 'atencao', title: 'Ainda não há prestador escolhido para este serviço.' });
    l.push({ id: 'sem_data', rotulo: 'Sem data', familia: 'atencao', title: tipo?.quem_marca_data === 'adaptacao' ? 'O dia é marcado pela Adaptação.' : 'Falta marcar o dia do serviço.' });
    if (s.data_desejada && s.data_desejada < hoje) l.push({ id: 'desejada_passou', rotulo: 'Data desejada passou', familia: 'atencao', title: 'O pedido queria o serviço para ' + s.data_desejada.split('-').reverse().join('/') + ' e ainda não foi agendado.' });
  } else if (s.status === 'agendado') {
    const atraso = diasDeAtraso(s, hoje);
    if (atraso > 0) l.push({ id: 'atrasado', rotulo: `Atrasado há ${atraso} dia${atraso > 1 ? 's' : ''}`, familia: 'erro', title: 'O dia marcado passou e o serviço não foi dado como realizado.' });
    else if (s.data_agendada === hoje) l.push({ id: 'hoje', rotulo: `Hoje · ${rotuloDoPeriodo(s.periodo).toLowerCase()}`, familia: 'marca', title: 'O serviço está marcado para hoje.' });
    const c = choques?.get(s.id);
    if (c?.length) l.push({ id: 'choque', rotulo: 'Choque de data', familia: 'erro', title: `O mesmo prestador já tem, neste dia e período: ${c.slice(0, 3).join('; ')}${c.length > 3 ? ` e mais ${c.length - 3}` : ''}.` });
  } else if (s.status === 'realizado') {
    if (verValor) {
      const d = diferencaDeValor(s);
      if (d !== null && d > 0) l.push({ id: 'acima_do_combinado', rotulo: 'Acima do combinado', familia: 'atencao', title: textoDaDiferenca(s) });
    }
    // T5 (23/11/2026): o pagamento. "Pedido" e "Pago" todos veem (não mostram valor); "A pagar" só para quem vê valores, a mesma regra do contador.
    const pag = situacaoDoPagamento(s);
    if (pag === 'pedido') l.push({ id: 'pagamento_pedido', rotulo: 'Pagamento pedido', familia: 'info', title: 'O pagamento foi pedido ao Financeiro e a demanda ainda não foi concluída.' });
    else if (pag === 'pago') l.push({ id: 'pago', rotulo: 'Pago', familia: 'ok', title: 'O Financeiro concluiu o pedido de pagamento deste serviço.' });
    // a leitura da demanda falhou: o selo diz o que se sabe (houve um pedido) e o que não se sabe (se ainda está aberto), como o da saída da vistoria; a faixa do topo da tela promete exatamente isto
    else if (pag === 'desconhecido') l.push({ id: 'pagamento_desconhecido', rotulo: 'Pagamento pedido, situação não lida', familia: 'neutro', title: 'O pagamento foi pedido ao Financeiro, mas não foi possível ler a situação da demanda agora: a próxima leitura que der certo mostra se foi pago.' });
    else if (verValor && estaAPagar(s)) l.push({ id: 'a_pagar', rotulo: 'A pagar', familia: 'atencao', title: 'O serviço foi feito e o pagamento ainda não foi pedido ao Financeiro.' });
  }
  // T5: a saída da vistoria de pátio ligada ao serviço (as peças ou o carro que foram ao prestador). Cancelado não mostra (o pedido morreu).
  if (s.vistoria_id && s.status !== 'cancelado') {
    if (s.vistoria_status === 'Saiu') {
      const atrasada = !!s.vistoria_previsao && s.vistoria_previsao < hoje;
      l.push({
        id: 'vistoria_saiu', rotulo: `No prestador desde ${diaMes(s.vistoria_saida)}${atrasada ? ' · retorno atrasado' : ''}`, familia: atrasada ? 'erro' : 'info',
        title: `A saída da vistoria de pátio está aberta${s.vistoria_destino ? ` (destino: ${s.vistoria_destino})` : ''}${s.vistoria_previsao ? `; retorno previsto para ${s.vistoria_previsao.split('-').reverse().join('/')}` : ''}.`,
      });
    } else if (s.vistoria_status === 'Retornou') l.push({ id: 'vistoria_voltou', rotulo: `Voltou em ${diaMes(s.vistoria_retorno)}`, familia: 'neutro', title: 'A saída da vistoria de pátio ligada a este serviço já teve o retorno registrado.' });
    else l.push({ id: 'vistoria_ligada', rotulo: 'Saída da vistoria ligada', familia: 'neutro', title: 'Este serviço está ligado a uma saída da vistoria de pátio (não foi possível ler a situação dela agora).' });
  }
  // a ordem de serviço em lote (T4): o número sempre aparece; a ordem que espera a assinatura chama a atenção (sem a cópia assinada as peças não saem)
  if (s.ordem_id && s.ordem_status !== 'cancelada') {
    const n = s.ordem_numero || 'Ordem';
    if (s.ordem_status === 'montada') l.push({ id: 'ordem_montada', rotulo: `${n} · aguardando assinatura`, familia: 'atencao', title: 'A ordem foi montada, mas as peças só saem depois que a cópia assinada pelo prestador for anexada.' });
    else if (s.ordem_status === 'enviada') l.push({ id: 'ordem_enviada', rotulo: `${n} · peças no prestador`, familia: 'info', title: `As peças já foram enviadas${s.ordem_previsao_retorno ? '; retorno previsto para ' + s.ordem_previsao_retorno.split('-').reverse().join('/') : ''}.` });
    else l.push({ id: 'ordem_feita', rotulo: n, familia: 'neutro', title: 'Este serviço foi feito dentro de uma ordem de serviço em lote.' });
  }
  return l;
}

// ── choque de data: o mesmo prestador, no mesmo dia, em períodos que se sobrepõem, em visitas diferentes ──────────────────────────────────────────
// Escolha minha, a confirmar: a MESMA venda (ou a mesma ligação) no mesmo dia e prestador é UMA visita, mesmo que em períodos diferentes (39 carros da mesma venda não "batem" entre si);
// só visitas diferentes batem, e só AVISA: nunca impede de gravar (o prestador pode atender duas coisas no mesmo período).
const sobrepoe = (a: string | null, b: string | null): boolean => !!a && !!b && (a === 'dia_todo' || b === 'dia_todo' || a === b);
// T4 (23/11/2026): os serviços de uma MESMA ordem de serviço em lote são uma visita só (as peças de várias vendas vão juntas ao prestador, no mesmo dia), mesmo que sejam de vendas diferentes;
// o banco agrupa igual (`calendario_eventos_terceiros`). A ordem cancelada solta os serviços, então não conta.
const daOrdem = (s: Pick<ServicoDeTerceiro, 'ordem_id' | 'ordem_status'>): boolean => !!s.ordem_id && s.ordem_status !== 'cancelada';
export const chaveDaVisita = (s: Pick<ServicoDeTerceiro, 'id' | 'venda_base' | 'ligacao_tipo' | 'ligacao_id' | 'ordem_id' | 'ordem_status'>): string =>
  (daOrdem(s) ? `ordem:${s.ordem_id}` : s.venda_base ? `venda:${s.venda_base}` : s.ligacao_id ? `${s.ligacao_tipo}:${s.ligacao_id}` : `servico:${s.id}`);
function rotuloDaVisita(grupo: ServicoDeTerceiro[]): string {
  const b = grupo[0];
  if (daOrdem(b) && b.ordem_numero) return grupo.length === 1 ? `${b.numero} · ordem ${b.ordem_numero}` : `ordem ${b.ordem_numero} · ${grupo.length} serviços`;
  if (grupo.length === 1) return `${b.numero}${b.ligacao_rotulo ? ' · ' + b.ligacao_rotulo : ''}`;
  return b.venda_base ? `venda ${b.venda_base} · ${grupo.length} serviços` : `${b.ligacao_rotulo || b.numero} · ${grupo.length} serviços`;
}

/** id do serviço → as visitas com que ele bate (vazio = sem choque). Só os agendados com prestador, dia e período entram na conta. */
export function choquesDeData(servicos: ServicoDeTerceiro[]): Map<string, string[]> {
  const saida = new Map<string, string[]>();
  const dias = new Map<string, ServicoDeTerceiro[]>();
  for (const s of servicos) {
    if (s.status !== 'agendado' || !s.prestador_id || !s.data_agendada || !s.periodo) continue;
    const k = `${s.prestador_id}|${s.data_agendada}`;
    const l = dias.get(k);
    if (l) l.push(s); else dias.set(k, [s]);
  }
  const guardar = (id: string, rotulo: string) => { const l = saida.get(id); if (!l) saida.set(id, [rotulo]); else if (!l.includes(rotulo)) l.push(rotulo); };
  for (const doDia of dias.values()) {
    if (doDia.length < 2) continue;
    const visitas = new Map<string, ServicoDeTerceiro[]>();
    for (const s of doDia) { const k = chaveDaVisita(s); const l = visitas.get(k); if (l) l.push(s); else visitas.set(k, [s]); }
    const lista = [...visitas.values()];
    for (let i = 0; i < lista.length; i++) {
      for (let j = i + 1; j < lista.length; j++) {
        if (!lista[i].some(a => lista[j].some(b => sobrepoe(a.periodo, b.periodo)))) continue;
        const ri = rotuloDaVisita(lista[i]); const rj = rotuloDaVisita(lista[j]);
        lista[i].forEach(s => guardar(s.id, rj));
        lista[j].forEach(s => guardar(s.id, ri));
      }
    }
  }
  return saida;
}

/** O que a janela de agendar mostra em vermelho ANTES de gravar: as visitas que já estão marcadas para o mesmo prestador, dia e período (fora as dos próprios serviços que estão sendo agendados). */
export function conflitosDoAgendamento(todos: ServicoDeTerceiro[], ids: string[], prestadorId: string, data: string, periodo: string): string[] {
  if (!prestadorId || !data || !periodo) return [];
  const escolhidos = todos.filter(s => ids.includes(s.id));
  const mesmas = new Set(escolhidos.map(chaveDaVisita));
  const visitas = new Map<string, ServicoDeTerceiro[]>();
  for (const s of todos) {
    if (ids.includes(s.id) || s.status !== 'agendado' || s.prestador_id !== prestadorId || s.data_agendada !== data || !sobrepoe(s.periodo, periodo)) continue;
    const k = chaveDaVisita(s);
    if (mesmas.has(k)) continue;
    const l = visitas.get(k);
    if (l) l.push(s); else visitas.set(k, [s]);
  }
  return [...visitas.values()].map(rotuloDaVisita);
}

// ═══ OS CARTÕES: um por serviço, ou um por venda (decisão 15 do plano: um serviço por carro, a tela agrupa) ═══════════════════════════════════════════
export type CartaoDoQuadro =
  | { tipo: 'um'; chave: string; servico: ServicoDeTerceiro }
  | { tipo: 'grupo'; chave: string; servicos: ServicoDeTerceiro[]; base: ServicoDeTerceiro };

const RANK_PERIODO: Record<string, number> = { manha: 0, dia_todo: 1, tarde: 2 };
const nulosPorUltimo = (a: string | null, b: string | null, desc = false): number => {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return desc ? (a < b ? 1 : a > b ? -1 : 0) : (a < b ? -1 : a > b ? 1 : 0);
};

/** A ordem dentro da coluna: A definir pela data desejada (a mais próxima primeiro); Agendado por dia e período; Realizado do mais recente ao mais antigo. */
export function ordenarServicos(lista: ServicoDeTerceiro[], situacao: SituacaoDoServico): ServicoDeTerceiro[] {
  const c = [...lista];
  c.sort((a, b) => {
    let r = 0;
    if (situacao === 'solicitado') r = nulosPorUltimo(a.data_desejada, b.data_desejada);
    else if (situacao === 'agendado') r = nulosPorUltimo(a.data_agendada, b.data_agendada) || (RANK_PERIODO[a.periodo || ''] ?? 9) - (RANK_PERIODO[b.periodo || ''] ?? 9);
    else if (situacao === 'realizado') r = nulosPorUltimo(a.data_realizada, b.data_realizada, true);
    else r = nulosPorUltimo(a.cancelado_em, b.cancelado_em, true);
    return r || a.numero.localeCompare(b.numero);
  });
  return c;
}

/**
 * A chave do grupo: mesma venda, mesmo tipo, mesma coluna e a MESMA situação do cartão (mesmo prestador e mesmo dia e período), para o carro que sai do padrão
 * (outra data, outro prestador) virar cartão próprio, como o plano pede. Serviço sem venda (OS, demanda, projeto, avulso) nunca agrupa.
 */
function chaveDoGrupo(s: ServicoDeTerceiro, porPagamento = false): string | null {
  // porPagamento (01/12/2026): no Quadro o realizado se divide em "Realizado", "Pagamento solicitado" e "Pago"; a Agenda, que também agrupa por aqui, segue agrupando só pela situação
  const sit = porPagamento ? colunaDoQuadro(s) : s.status;
  // T4: o serviço de uma ordem agrupa pela ORDEM (a venda não importa: a ordem junta peças de vendas diferentes); a situação entra na chave para o serviço reaberto não colar nos realizados
  if (daOrdem(s)) return ['ordem', s.ordem_id, sit, s.status === 'agendado' ? `${s.data_agendada}|${s.periodo}` : s.status === 'realizado' ? String(s.data_realizada || '') : ''].join('§');
  if (!s.venda_base) return null;
  const parte = s.status === 'agendado' ? `${s.data_agendada}|${s.periodo}` : s.status === 'realizado' ? String(s.data_realizada || '') : s.status === 'cancelado' ? String(s.cancelado_em || '') : String(s.data_desejada || '');
  return [sit, s.tipo_id, s.venda_base, s.prestador_id || '', parte].join('§');
}

/** Os cartões de UMA coluna, na ordem da coluna; dois ou mais da mesma venda e situação viram um cartão de grupo. */
export function cartoesDaColuna(servicos: ServicoDeTerceiro[], situacao: SituacaoDoServico, coluna?: ColunaDoQuadro): CartaoDoQuadro[] {
  // `coluna` (só o Quadro a passa): a divisão do realizado pelo pagamento; sem ela (Agenda e busca do aviso) vale só a situação, como sempre foi
  const porPagamento = !!coluna;
  const ordenados = ordenarServicos(servicos.filter(s => s.status === situacao && (!coluna || colunaDoQuadro(s) === coluna)), situacao);
  const grupos = new Map<string, ServicoDeTerceiro[]>();
  for (const s of ordenados) { const k = chaveDoGrupo(s, porPagamento); if (k) { const l = grupos.get(k); if (l) l.push(s); else grupos.set(k, [s]); } }
  const saida: CartaoDoQuadro[] = [];
  const jaFoi = new Set<string>();
  for (const s of ordenados) {
    const k = chaveDoGrupo(s, porPagamento);
    const doGrupo = k ? grupos.get(k) : null;
    if (k && doGrupo && doGrupo.length > 1) {
      if (jaFoi.has(k)) continue;
      jaFoi.add(k);
      saida.push({ tipo: 'grupo', chave: k, servicos: doGrupo, base: doGrupo[0] });
    } else saida.push({ tipo: 'um', chave: s.id, servico: s });
  }
  return saida;
}

/** Soma dos valores combinados de um conjunto de serviços e quantos ainda não têm valor. */
export function totalCombinado(servicos: ServicoDeTerceiro[]): { total: number; semValor: number } {
  let total = 0; let semValor = 0;
  for (const s of servicos) { if (s.valor_combinado == null) semValor++; else total += Number(s.valor_combinado); }
  return { total: Math.round(total * 100) / 100, semValor };
}

// ═══ CONTADORES E FILTROS (valem no Quadro e na Lista) ═══════════════════════════════════════════════════════════════════════════════════════════
// O contador "a pagar" nasceu na T5 (23/11/2026), junto do "Pedir pagamento": com o pedido ligado ao serviço dá para saber o que já foi pedido ao Financeiro. Só aparece para quem vê valores (`soValores`).
export type ContadorDeTerceiros = '' | 'sem_prestador' | 'sem_data' | 'atrasados' | 'choque' | 'a_pagar';
export const CONTADORES_DE_TERCEIROS: { id: Exclude<ContadorDeTerceiros, ''>; rotulo: string; ajuda: string; familia: FamiliaDoSelo; soValores?: boolean }[] = [
  { id: 'sem_prestador', rotulo: 'Sem prestador', familia: 'atencao', ajuda: 'Pedidos em "A definir" que ainda não têm prestador escolhido.' },
  { id: 'sem_data', rotulo: 'Sem data', familia: 'atencao', ajuda: 'Pedidos em "A definir": o dia ainda não foi marcado.' },
  { id: 'atrasados', rotulo: 'Atrasados', familia: 'erro', ajuda: 'Agendados cujo dia já passou e que não foram dados como realizados.' },
  { id: 'choque', rotulo: 'Choque de data', familia: 'erro', ajuda: 'Agendados em que o mesmo prestador tem outra visita no mesmo dia e período.' },
  { id: 'a_pagar', rotulo: 'A pagar', familia: 'atencao', soValores: true, ajuda: 'Serviços realizados, com valor final maior que zero, cujo pagamento ainda não foi pedido ao Financeiro.' },
];

export type FiltrosDeTerceiros = {
  contador: ContadorDeTerceiros; tipo_id: string; prestador_id: string;
  quem: string;      // '' = todos, 'meus' = os que eu pedi, ou o id de quem pediu
  setor: string;     // o perfil de quem pediu na hora do pedido ("pedido do Comercial")
  de: string; ate: string;   // período do dia do serviço (realizado > agendado > desejado)
  busca: string; ver: 'ativos' | 'cancelados' | 'todos';
};
export const FILTROS_VAZIOS: FiltrosDeTerceiros = { contador: '', tipo_id: '', prestador_id: '', quem: '', setor: '', de: '', ate: '', busca: '', ver: 'ativos' };

/** Quantos filtros (fora a busca) estão mexidos, para o botão "Limpar filtros". */
export const filtrosMexidos = (f: FiltrosDeTerceiros): number =>
  [f.contador, f.tipo_id, f.prestador_id, f.quem, f.setor, f.de, f.ate].filter(Boolean).length + (f.ver !== 'ativos' ? 1 : 0) + (f.busca.trim() ? 1 : 0);

export const dataDeReferencia = (s: ServicoDeTerceiro): string | null =>
  (s.status === 'realizado' ? s.data_realizada : s.status === 'agendado' ? s.data_agendada : s.data_desejada) || null;

export function passaNoContador(s: ServicoDeTerceiro, contador: ContadorDeTerceiros, hoje: string, choques?: Map<string, string[]>): boolean {
  if (!contador) return true;
  if (contador === 'sem_prestador') return s.status === 'solicitado' && !s.prestador_id;
  if (contador === 'sem_data') return s.status === 'solicitado';
  if (contador === 'atrasados') return estaAtrasado(s, hoje);
  if (contador === 'a_pagar') return estaAPagar(s);
  return s.status === 'agendado' && !!choques?.get(s.id)?.length;
}

/** O que a busca enxerga num serviço (valores ficam de fora: quem não vê valores não os acha pela busca). */
export function textoDeBuscaDoServico(s: ServicoDeTerceiro, tipo: TipoDeServico | undefined, prestador: PrestadorDeTerceiros | undefined): string {
  return [s.numero, s.descricao, tipo?.nome, prestador?.nome, prestador?.razao_social, s.ligacao_rotulo, s.venda_base, s.ordem_numero, s.solicitante_nome, s.solicitante_perfil, s.observacao,
    ...(s.pecas || []).map(p => p.descricao), textoDeBuscaDoVeiculo(s), rotuloDaSituacao(s.status), s.status === 'cancelado' ? s.cancelado_motivo : ''].filter(Boolean).join(' ');
}

export type ContextoDosFiltros = {
  u: unknown; hoje: string; tipos: Map<string, TipoDeServico>; prestadores: Map<string, PrestadorDeTerceiros>; choques?: Map<string, string[]>;
  /** true = não aplica o contador escolhido (para contar cada contador dentro dos outros filtros, como as Viagens fazem) */
  semContador?: boolean;
};

export function passaNosFiltros(s: ServicoDeTerceiro, f: FiltrosDeTerceiros, ctx: ContextoDosFiltros): boolean {
  if (f.ver === 'ativos' && s.status === 'cancelado') return false;
  if (f.ver === 'cancelados' && s.status !== 'cancelado') return false;
  if (!ctx.semContador && !passaNoContador(s, f.contador, ctx.hoje, ctx.choques)) return false;
  if (f.tipo_id && s.tipo_id !== f.tipo_id) return false;
  if (f.prestador_id && s.prestador_id !== f.prestador_id) return false;
  if (f.quem === 'meus') { if (!foiPedidoPor(ctx.u as { id?: unknown }, s)) return false; } else if (f.quem && String(s.solicitante_id || '') !== f.quem) return false;
  if (f.setor && (s.solicitante_perfil || '') !== f.setor) return false;
  if (f.de || f.ate) {
    const d = dataDeReferencia(s);
    if (!d) return false;
    if (f.de && d < f.de) return false;
    if (f.ate && d > f.ate) return false;
  }
  if (f.busca.trim() && !combinaBusca(textoDeBuscaDoServico(s, ctx.tipos.get(s.tipo_id), s.prestador_id ? ctx.prestadores.get(s.prestador_id) : undefined), f.busca)) return false;
  return true;
}

/** Quantos serviços cada contador mostra, dentro dos outros filtros (o filtro do próprio contador não entra na conta). */
export function contarPendencias(servicos: ServicoDeTerceiro[], f: FiltrosDeTerceiros, ctx: ContextoDosFiltros): Record<Exclude<ContadorDeTerceiros, ''>, number> {
  const r = { sem_prestador: 0, sem_data: 0, atrasados: 0, choque: 0, a_pagar: 0 };
  for (const s of servicos) {
    if (!passaNosFiltros(s, { ...f, ver: 'ativos' }, { ...ctx, semContador: true })) continue;
    (Object.keys(r) as (keyof typeof r)[]).forEach(k => { if (passaNoContador(s, k, ctx.hoje, ctx.choques)) r[k]++; });
  }
  return r;
}
