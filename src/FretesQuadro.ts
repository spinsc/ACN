// ─────────────────────────────────────────────────────────────────────────────
// O QUADRO DE FRETES DA LOGÍSTICA (pedido do usuário em 02/12/2026)
//
// A aba Fretes era uma tabela: cada frete (de ENTRADA = inbound, que chega na ACN, ou de SAÍDA = outbound, que sai dela) passava por Cotação → Aguardando aprovação → Em trânsito → Entregue,
// e quem cuidava da fila tinha de abrir linha por linha para saber onde cada um estava e o que faltava. Agora é um quadro em colunas, uma por etapa. NADA MUDA NO BANCO: a coluna do
// cartão é o `status` que o frete sempre teve, então todo o resto do sistema (a OP que espera o frete, o aviso de frete sem entrega, o Almoxarifado que abre o frete) segue lendo igual.
//
// Este arquivo só tem as REGRAS, todas puras (sem tela, sem banco): a coluna de cada frete, para onde ele pode ir, os selos que dizem o que falta, os filtros, a ordem e os números do
// topo. Quem grava é a tela (`FretesPanel.tsx`), que continua usando as funções de sempre (escolher a transportadora, aprovar por nível, confirmar o canhoto).
//
// Regra de arrastar: soltar um cartão numa coluna NUNCA grava sozinho. Abre a janela do passo certo (a das cotações, a da aprovação ou a do canhoto), porque cada passo pede um dado
// (a transportadora vencedora e a justificativa, o aceite do nível, o canhoto) e tem consequência fora daqui (a OP segue para o Comercial quando o frete sai).
// Os alertas são vermelhos (pedido do usuário em 27/10/2026); âmbar é atenção leve e verde só quando deu certo.
// ─────────────────────────────────────────────────────────────────────────────
import { combinaBusca } from './SearchUtils';
import type { FreteLog } from './LogisticaTipos';
import type { Familia } from './Interface';

// ═══ A COLUNA DO FRETE ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 11/12/2026 (saída conjunta, SaidaConjunta.ts): 'pronto' = a transportadora foi escolhida (e aprovada), mas o frete sai junto com o das outras OPs do grupo.
export type SituacaoDoFrete = 'cotacao' | 'aprovacao' | 'pronto' | 'transito' | 'entregue' | 'cancelado';

/** O texto que fica gravado em `pcp_fretes.status` para cada coluna (não mudou desde a Fase 4 da Logística). */
export const STATUS_DO_BANCO: Record<SituacaoDoFrete, string> = {
  cotacao: 'Cotação', aprovacao: 'Aguardando Aprovação', pronto: 'Pronto para Sair', transito: 'Em Trânsito', entregue: 'Entregue', cancelado: 'Cancelado',
};

export const DIAS_DO_QUADRO = 30;   // entregue sai do quadro depois disto (continua na lista, em "Mostrar encerrados antigos")
/** Frete em cotação há esta quantidade de dias ou mais: o "o mais antigo há N dias" do topo fica vermelho (suposição minha, a confirmar com a Logística). */
export const PRAZO_COTACAO_LONGA_DIAS = 3;
export const PRAZO_CURTO_DIAS = 2;   // frete que ainda não saiu e tem a entrega prevista em até 2 dias ganha o selo vermelho "Prazo curto" (suposição minha, a confirmar com a Logística)

export type ColunaDoFrete = { id: SituacaoDoFrete; rotulo: string; ajuda: string; vazia: string };
export const COLUNAS_DOS_FRETES: ColunaDoFrete[] = [
  { id: 'cotacao', rotulo: 'Em cotação', ajuda: 'Pedidos de frete esperando as transportadoras: registre as cotações e escolha a vencedora.', vazia: 'Nenhum frete esperando cotação.' },
  { id: 'aprovacao', rotulo: 'Aguardando aprovação', ajuda: 'A cotação vencedora passou da alçada e espera o aceite de cada nível.', vazia: 'Nenhum frete esperando aprovação.' },
  { id: 'transito', rotulo: 'Em trânsito', ajuda: 'A transportadora já coletou. Falta confirmar a entrega com o canhoto.', vazia: 'Nenhum frete em trânsito.' },
  { id: 'entregue', rotulo: 'Entregue', ajuda: 'Entrega confirmada com o canhoto. Fica no quadro por 30 dias.', vazia: 'Nenhuma entrega nos últimos 30 dias.' },
];
/** A coluna "Pronto para sair" só aparece quando algum frete está nela (saída conjunta, 11/12/2026): sem grupo em uso, o quadro fica como sempre foi. */
export const COLUNA_PRONTO_PARA_SAIR: ColunaDoFrete = { id: 'pronto', rotulo: 'Pronto para sair', ajuda: 'A transportadora já foi escolhida, mas a OP sai no mesmo dia que outras (saída conjunta): o frete sai quando a Logística registrar a saída do grupo.', vazia: 'Nenhum frete esperando a saída do grupo.' };
export function colunasDoQuadro(temPronto: boolean): ColunaDoFrete[] {
  if (!temPronto) return COLUNAS_DOS_FRETES;
  const i = COLUNAS_DOS_FRETES.findIndex(c => c.id === 'transito');
  return [...COLUNAS_DOS_FRETES.slice(0, i), COLUNA_PRONTO_PARA_SAIR, ...COLUNAS_DOS_FRETES.slice(i)];
}
export const COLUNA_DOS_CANCELADOS: ColunaDoFrete = { id: 'cancelado', rotulo: 'Cancelados', ajuda: 'Fretes cancelados, com o motivo nas observações.', vazia: 'Nenhum frete cancelado.' };
export const FRASE_DA_SITUACAO: Record<SituacaoDoFrete, string> = { cotacao: 'Em cotação', aprovacao: 'Aguardando aprovação', pronto: 'Pronto para sair', transito: 'Em trânsito', entregue: 'Entregue', cancelado: 'Cancelado' };

const POR_STATUS: Record<string, SituacaoDoFrete> = {
  'Cotação': 'cotacao', 'Aguardando Aprovação': 'aprovacao', 'Pronto para Sair': 'pronto', 'Em Trânsito': 'transito', 'Entregue': 'entregue', 'Cancelado': 'cancelado',
};
/** A coluna do frete. Status que o quadro não conhece (ou vazio) cai em "Em cotação": o frete nunca some do quadro por causa de um texto estranho. */
export const situacaoDoFrete = (f: Pick<FreteLog, 'status'>): SituacaoDoFrete => POR_STATUS[String(f?.status ?? '')] ?? 'cotacao';
/** O frete ainda não terminou (não foi entregue nem cancelado). */
export const estaEmAberto = (f: Pick<FreteLog, 'status'>): boolean => { const s = situacaoDoFrete(f); return s !== 'entregue' && s !== 'cancelado'; };
export const ehDeSaida = (f: Pick<FreteLog, 'direcao'>): boolean => f?.direcao === 'outbound';

// ═══ DATAS (sem `new Date` para o dia, que anda com o fuso) ═════════════════════════════════════════════════════════════════════════════════════
const SO_DIA = /^(\d{4})-(\d{2})-(\d{2})/;
/** AAAA-MM-DD de uma coluna *date* ou do começo do texto. */
export const diaDe = (t: unknown): string | null => { const m = SO_DIA.exec(String(t ?? '')); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
/** O dia, no fuso de quem usa a tela, de um instante (coluna timestamptz). */
export function diaLocal(t: unknown): string | null {
  if (t == null || t === '') return null;
  const d = new Date(String(t));
  if (Number.isNaN(d.getTime())) return null;
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}
export const dataBR = (t: unknown): string => { const d = diaDe(t); return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—'; };
const numeroDoDia = (iso: string): number => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;
/** Dias de `de` até `ate` (positivo = `ate` é depois). */
export const diasEntre = (de: string, ate: string): number => Math.round(numeroDoDia(ate) - numeroDoDia(de));
const pluralDias = (n: number): string => `${n} dia${Math.abs(n) === 1 ? '' : 's'}`;

/** Há quanto tempo o frete está onde está: aberto (cotação e aprovação), saiu (em trânsito) ou entregue. `null` quando a data não existe. */
export function idadeDoFrete(f: FreteLog, hoje: string): { dias: number; frase: string } | null {
  const s = situacaoDoFrete(f);
  const base = s === 'transito' ? (diaLocal(f.data_coleta) ?? diaLocal(f.criado_em))
    : s === 'entregue' ? (diaLocal(f.data_entrega) ?? diaLocal(f.criado_em))
    : diaLocal(f.criado_em);
  if (!base) return null;
  const dias = Math.max(0, diasEntre(base, hoje));
  const verbo = s === 'transito' ? 'saiu' : s === 'entregue' ? 'entregue' : 'aberto';
  return { dias, frase: dias === 0 ? `${verbo} hoje` : `${verbo} há ${pluralDias(dias)}` };
}

// ═══ PARA ONDE O CARTÃO PODE IR ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** A janela que o passo abre. Nenhum passo grava ao soltar o cartão: a janela pede o dado e quem grava é a tela. */
export type JanelaDoPasso = 'cotacoes' | 'aprovacao' | 'saida' | 'canhoto';
export type PassoDoFrete = { pode: true; abre: JanelaDoPasso; dica: string } | { pode: false; porque: string };

export function passoAte(de: SituacaoDoFrete, para: SituacaoDoFrete): PassoDoFrete {
  if (de === para) return { pode: false, porque: 'O frete já está nesta coluna.' };
  if (de === 'cancelado') return { pode: false, porque: 'Este frete foi cancelado. Abra um novo frete se a carga ainda precisa ir.' };
  if (de === 'entregue') return { pode: false, porque: 'Este frete já foi entregue e está encerrado.' };
  if (para === 'cancelado') return { pode: false, porque: 'Para cancelar um frete use "Cancelar frete" no menu do cartão: o motivo é obrigatório.' };
  if (de === 'cotacao') {
    if (para === 'aprovacao' || para === 'transito' || para === 'pronto') return { pode: true, abre: 'cotacoes', dica: 'Escolha a transportadora vencedora e confirme. Se o valor passar da alçada, o frete vai para "Aguardando aprovação"; senão já sai em trânsito (ou fica "pronto para sair", se a OP sai junto com outras).' };
    return { pode: false, porque: 'Antes de entregar, o frete precisa ter a transportadora escolhida e sair em trânsito.' };
  }
  if (de === 'aprovacao') {
    if (para === 'transito' || para === 'pronto') return { pode: true, abre: 'aprovacao', dica: 'Aprovar o último nível libera o frete para sair em trânsito (ou o deixa "pronto para sair", se a OP sai junto com outras).' };
    if (para === 'cotacao') return { pode: true, abre: 'aprovacao', dica: 'Rejeitar a aprovação devolve o frete para a cotação, com o motivo.' };
    return { pode: false, porque: 'O frete ainda precisa ser aprovado e sair em trânsito antes de ser entregue.' };
  }
  if (de === 'pronto') {
    if (para === 'transito') return { pode: true, abre: 'saida', dica: 'Registre a saída: na saída conjunta, todos os fretes do grupo saem juntos, quando todas as OPs estiverem prontas.' };
    return { pode: false, porque: 'O frete já tem a transportadora e espera a saída do grupo. Para trocar a transportadora, cancele o frete (com o motivo) e abra outro.' };
  }
  // de === 'transito'
  if (para === 'entregue') return { pode: true, abre: 'canhoto', dica: 'Anexe o canhoto para marcar o frete como entregue.' };
  return { pode: false, porque: 'Este frete já saiu com a transportadora. Se precisar cotar de novo, cancele-o (com o motivo) e abra outro.' };
}

/** O botão principal do cartão em cada coluna. */
export function acaoPrincipalDoFrete(s: SituacaoDoFrete, euAprovo: boolean): { rotulo: string; abre: JanelaDoPasso | 'ver' } {
  if (s === 'cotacao') return { rotulo: 'Cotar', abre: 'cotacoes' };
  if (s === 'aprovacao') return { rotulo: euAprovo ? 'Aprovar' : 'Ver aprovação', abre: 'aprovacao' };
  if (s === 'pronto') return { rotulo: 'Registrar saída', abre: 'saida' };
  if (s === 'transito') return { rotulo: 'Canhoto', abre: 'canhoto' };
  return { rotulo: 'Ver', abre: 'ver' };
}

// ═══ O QUE A TELA LEU ALÉM DO FRETE ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** Quantas cotações cada frete tem. `null` = a leitura foi recusada: o cartão diz "não conferidas" (nunca "sem cotação"). */
export type ContagemDeCotacoes = Map<string, number> | null;
/** O nível de aprovação que está esperando, por frete. `null` = leitura recusada. */
export type NivelPendente = { nivel: number; nome: string; perfis: string[] };
export type PendenciasDeAprovacao = Map<string, NivelPendente> | null;
export type SemEntrega = { texto: string; dica: string } | null;

export type ContextoDoFrete = {
  hoje: string;
  cotacoes: ContagemDeCotacoes;
  aprovacoes: PendenciasDeAprovacao;
  /** O perfil de quem está na tela é aprovador do nível pendente deste frete (a tela decide; Admin conta). */
  euAprovo: (f: FreteLog) => boolean;
  /** O frete saiu e a entrega ninguém confirmou (`freteSemEntrega`, FreteDaOp.ts): a tela passa o texto pronto. */
  semEntrega: (f: FreteLog) => SemEntrega;
  /** O frete é de uma OP que está numa saída conjunta aberta (11/12/2026): o selo pronto, ou null. A tela passa a conta (SaidaConjunta.ts). */
  saidaConjunta?: (f: FreteLog) => SeloDoFrete | null;
  /** Os selos da retirada da carga (4.6, 15/12/2026): coleta combinada, carga retirada e retirada sem NF. A tela passa a conta (Retiradas.ts); sem ela o frete não mostra nada disso. */
  retirada?: (f: FreteLog) => SeloDoFrete[];
};

const temNumero = (v: unknown): boolean => v != null && v !== '' && Number(v) > 0;
/** Falta peso, volumes ou alguma das três medidas: é por elas que a transportadora cota. */
export const faltaEmbalagem = (f: FreteLog): boolean =>
  !(temNumero(f.quantidade_volumes) && temNumero(f.peso_total) && temNumero(f.medida_altura) && temNumero(f.medida_largura) && temNumero(f.medida_comprimento));

export const semCotacaoNenhuma = (f: FreteLog, ctx: Pick<ContextoDoFrete, 'cotacoes'>): boolean =>
  situacaoDoFrete(f) === 'cotacao' && ctx.cotacoes != null && (ctx.cotacoes.get(String(f.id)) ?? 0) === 0;

/** Dias até a entrega prevista (negativo = já passou). `null` = sem data. */
export const diasParaAPrevista = (f: FreteLog, hoje: string): number | null => { const d = diaDe(f.data_prevista); return d ? diasEntre(hoje, d) : null; };

// ═══ SELOS ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export type SeloDoFrete = { chave: string; texto: string; familia: Familia; dica?: string };

export function selosDoFrete(f: FreteLog, ctx: ContextoDoFrete): SeloDoFrete[] {
  const s = situacaoDoFrete(f);
  const selos: SeloDoFrete[] = [];
  const dp = diasParaAPrevista(f, ctx.hoje);

  if (s === 'cotacao' || s === 'aprovacao' || s === 'pronto') {
    if (dp != null && dp < 0) selos.push({ chave: 'prazo', texto: `Prazo vencido há ${pluralDias(-dp)}`, familia: 'erro', dica: `A entrega estava prevista para ${dataBR(f.data_prevista)} e o frete ainda não saiu.` });
    else if (dp != null && dp <= PRAZO_CURTO_DIAS) selos.push({ chave: 'prazo', texto: dp === 0 ? 'Entrega prevista hoje' : `Entrega em ${pluralDias(dp)}`, familia: 'erro', dica: `A entrega está prevista para ${dataBR(f.data_prevista)} e o frete ainda não saiu: feche a transportadora logo.` });
    else if (dp == null) selos.push({ chave: 'sem-previsao', texto: 'Sem data prevista', familia: 'atencao', dica: 'Sem a data prevista não dá para saber a urgência nem juntar este envio com outros (aproveitamento de frete).' });
  }
  if (s === 'cotacao') {
    if (ctx.cotacoes == null) selos.push({ chave: 'cotacoes', texto: 'Cotações não conferidas', familia: 'atencao', dica: 'Não foi possível ler as cotações deste frete. Atualize o quadro.' });
    else {
      const n = ctx.cotacoes.get(String(f.id)) ?? 0;
      selos.push(n === 0
        ? { chave: 'cotacoes', texto: 'Sem cotação', familia: 'atencao', dica: 'Nenhuma transportadora cotou ainda. Recomendado: 3 cotações, mas dá para fechar com menos quando não há 3 disponíveis.' }
        : { chave: 'cotacoes', texto: `${n} cotaç${n === 1 ? 'ão' : 'ões'}`, familia: 'info', dica: 'Abra o frete para comparar e escolher a vencedora.' });
    }
    if (faltaEmbalagem(f)) selos.push({ chave: 'embalagem', texto: 'Falta peso ou medidas', familia: 'atencao', dica: 'A transportadora cota pelo peso, pelos volumes e pelas três medidas. Complete antes de pedir cotação.' });
  }
  if (s === 'aprovacao') {
    const p = ctx.aprovacoes?.get(String(f.id)) ?? null;
    if (ctx.aprovacoes == null) selos.push({ chave: 'aprovacao', texto: 'Aprovação não conferida', familia: 'atencao', dica: 'Não foi possível ler os níveis de aprovação. Atualize o quadro.' });
    else if (p) selos.push({ chave: 'aprovacao', texto: `Nível ${p.nivel} — ${p.nome}`, familia: 'atencao', dica: p.perfis.length ? `Aguardando o aceite de: ${p.perfis.join(', ')}.` : 'Aguardando o aceite deste nível.' });
    if (ctx.euAprovo(f)) selos.push({ chave: 'minha-vez', texto: 'Aguardando você', familia: 'erro', dica: 'O nível pendente deste frete é seu: abra e aprove ou rejeite.' });
  }
  if (s === 'transito') {
    const se = ctx.semEntrega(f);
    if (se) selos.push({ chave: 'sem-entrega', texto: se.texto, familia: 'erro', dica: se.dica });
    if (!String(f.numero_cte ?? '').trim() && !String(f.codigo_rastreio ?? '').trim()) selos.push({ chave: 'sem-rastreio', texto: 'Sem CT-e nem rastreio', familia: 'atencao', dica: 'Registre o CT-e ou o código de rastreio para acompanhar a carga.' });
  }
  if (s === 'entregue') {
    const entregou = diaLocal(f.data_entrega);
    const prevista = diaDe(f.data_prevista);
    if (entregou && prevista) {
      const atraso = diasEntre(prevista, entregou);
      selos.push(atraso > 0
        ? { chave: 'prazo', texto: `Chegou ${pluralDias(atraso)} depois`, familia: 'atencao', dica: `Previsto para ${dataBR(prevista)}, entregue em ${dataBR(entregou)}.` }
        : { chave: 'prazo', texto: 'No prazo', familia: 'ok', dica: `Previsto para ${dataBR(prevista)}, entregue em ${dataBR(entregou)}.` });
    }
  }
  const sc = s !== 'entregue' && s !== 'cancelado' && s !== 'transito' ? ctx.saidaConjunta?.(f) ?? null : null;
  if (sc) selos.push(sc);
  if (s === 'transito' || s === 'pronto') selos.push(...(ctx.retirada?.(f) ?? []));
  if (f.grupo_envio_id) selos.push({ chave: 'carga', texto: 'Carga agrupada', familia: 'info', dica: String(f.grupo_envio_obs || 'Agrupado com outros envios: cote uma vez só para a carga inteira.') });
  return selos;
}

/** Algum selo vermelho: o frete pede ação agora. */
export const pedeAtencao = (f: FreteLog, ctx: ContextoDoFrete): boolean => selosDoFrete(f, ctx).some(s => s.familia === 'erro');

// ═══ FILTROS, BUSCA E ORDEM ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export type FiltroDoQuadro = 'todos' | 'atencao' | 'sem-cotacao' | 'sem-embalagem' | 'sem-entrega' | 'para-mim' | 'cancelados';
export const FILTROS_DO_QUADRO: { id: FiltroDoQuadro; rotulo: string; dica: string }[] = [
  { id: 'todos', rotulo: 'Todos', dica: 'Todos os fretes do quadro.' },
  { id: 'atencao', rotulo: 'Pedem ação', dica: 'Fretes com algum alerta vermelho: prazo vencido ou curto, sem entrega confirmada ou esperando você.' },
  { id: 'sem-cotacao', rotulo: 'Sem cotação', dica: 'Fretes em cotação que nenhuma transportadora cotou ainda.' },
  { id: 'sem-embalagem', rotulo: 'Sem peso ou medidas', dica: 'Fretes em cotação sem peso, volumes ou alguma medida: a transportadora não consegue cotar.' },
  { id: 'sem-entrega', rotulo: 'Sem entrega confirmada', dica: 'Fretes que saíram e a entrega ninguém confirmou (5 dias ou a data prevista que passou).' },
  { id: 'para-mim', rotulo: 'Esperando você', dica: 'Fretes esperando a SUA aprovação.' },
  { id: 'cancelados', rotulo: 'Cancelados', dica: 'Mostra só os fretes cancelados.' },
];
export const FILTROS_VALIDOS: string[] = FILTROS_DO_QUADRO.map(f => f.id);

export type DirecaoDoQuadro = 'todas' | 'inbound' | 'outbound';
export const DIRECOES: { id: DirecaoDoQuadro; rotulo: string; dica: string }[] = [
  { id: 'todas', rotulo: 'Entrada e saída', dica: 'Todos os fretes.' },
  { id: 'inbound', rotulo: 'Inbound (chegando)', dica: 'Fretes de entrada: o que chega na ACN (compras, devoluções).' },
  { id: 'outbound', rotulo: 'Outbound (saindo)', dica: 'Fretes de saída: o que a ACN envia (vendas, remessas).' },
];
export const DIRECOES_VALIDAS: string[] = DIRECOES.map(d => d.id);
export const passaNaDirecao = (f: FreteLog, d: DirecaoDoQuadro | string): boolean => d === 'inbound' ? f.direcao === 'inbound' : d === 'outbound' ? f.direcao === 'outbound' : true;

export function passaNoFiltro(f: FreteLog, filtro: FiltroDoQuadro | string, ctx: ContextoDoFrete): boolean {
  const s = situacaoDoFrete(f);
  switch (filtro) {
    case 'cancelados': return s === 'cancelado';
    case 'atencao': return s !== 'cancelado' && pedeAtencao(f, ctx);
    case 'sem-cotacao': return semCotacaoNenhuma(f, ctx);
    case 'sem-embalagem': return s === 'cotacao' && faltaEmbalagem(f);
    case 'sem-entrega': return s === 'transito' && ctx.semEntrega(f) != null;
    case 'para-mim': return s === 'aprovacao' && ctx.euAprovo(f);
    default: return s !== 'cancelado';   // "Todos" não traz os cancelados (têm filtro próprio), como o quadro de Pagamentos de terceiros
  }
}

/** Entregue sai do quadro depois de 30 dias (e volta com "Mostrar encerrados antigos"); os demais ficam sempre. */
export function estaNaJanelaDoQuadro(f: FreteLog, hoje: string, mostrarTudo: boolean): boolean {
  if (mostrarTudo || situacaoDoFrete(f) !== 'entregue') return true;
  const dia = diaLocal(f.data_entrega) ?? diaLocal(f.criado_em);
  return !dia || diasEntre(dia, hoje) <= DIAS_DO_QUADRO;
}

/** A busca olha o que a pessoa lembra do frete: a descrição, a OP ou a licitação, o destino, a transportadora, o CT-e e o rastreio. Mesma regra de palavras do resto do sistema. */
export function freteCombinaComABusca(f: FreteLog, busca: string): boolean {
  if (!String(busca || '').trim()) return true;
  return combinaBusca([f.descricao, f.vinculo_desc, f.origem, f.destino, f.cep_origem, f.cep_destino, f.transportadora, f.numero_cte, f.codigo_rastreio, f.destino_destinatario, f.destino_endereco, f.criado_por_nome, f.observacoes], busca);
}

const porPrevista = (a: FreteLog, b: FreteLog): number => {
  const da = diaDe(a.data_prevista), db = diaDe(b.data_prevista);
  if (da && db && da !== db) return da < db ? -1 : 1;
  if (da && !db) return -1;
  if (!da && db) return 1;
  return String(a.criado_em ?? '').localeCompare(String(b.criado_em ?? ''));
};
/** Dentro da coluna: o que tem pressa vem primeiro. Cotação e aprovação por data prevista (sem data por último); em trânsito os atrasados antes; entregue, o mais recente primeiro. */
export function ordenarDaColuna(lista: FreteLog[], coluna: SituacaoDoFrete, ctx: ContextoDoFrete): FreteLog[] {
  const l = [...lista];
  if (coluna === 'entregue') return l.sort((a, b) => String(b.data_entrega ?? b.criado_em ?? '').localeCompare(String(a.data_entrega ?? a.criado_em ?? '')));
  if (coluna === 'cancelado') return l.sort((a, b) => String(b.criado_em ?? '').localeCompare(String(a.criado_em ?? '')));
  if (coluna === 'transito') return l.sort((a, b) => (Number(ctx.semEntrega(b) != null) - Number(ctx.semEntrega(a) != null)) || porPrevista(a, b));
  return l.sort(porPrevista);
}

// ═══ NÚMEROS DO TOPO ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const numeroOuNulo = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
/** A soma do valor do frete; `null` quando nenhum cartão tem valor (quem não vê valores recebe nulo: nunca mostrar "R$ 0"). */
export function somaDoValor(lista: FreteLog[]): number | null {
  let achou = false, total = 0;
  for (const f of lista) { const v = numeroOuNulo(f.valor_frete); if (v != null) { achou = true; total += v; } }
  return achou ? total : null;
}

export type ResumoDoQuadro = {
  emCotacao: number; semCotacao: number; naoConferidas: boolean;
  /** Há quantos dias está aberto o frete mais antigo que ainda espera cotação (`null` = nenhum em cotação). */
  maisAntigoEmCotacao: number | null;
  emAprovacao: number; minhaVez: number;
  emTransito: number; semEntrega: number;
  entreguesNoMes: number; entreguesNoPrazo: number; entreguesComPrevisao: number;
  pedemAcao: number;
};

/** Os números do topo, sobre TODOS os fretes em aberto (o filtro e a busca da tela não mexem neles) e as entregas dos últimos 30 dias. */
export function resumoDoQuadro(fretes: FreteLog[], ctx: ContextoDoFrete): ResumoDoQuadro {
  const r: ResumoDoQuadro = { emCotacao: 0, semCotacao: 0, naoConferidas: ctx.cotacoes == null, maisAntigoEmCotacao: null, emAprovacao: 0, minhaVez: 0, emTransito: 0, semEntrega: 0, entreguesNoMes: 0, entreguesNoPrazo: 0, entreguesComPrevisao: 0, pedemAcao: 0 };
  for (const f of fretes) {
    const s = situacaoDoFrete(f);
    if (s === 'cotacao') {
      r.emCotacao++; if (semCotacaoNenhuma(f, ctx)) r.semCotacao++;
      const idade = idadeDoFrete(f, ctx.hoje);
      if (idade && (r.maisAntigoEmCotacao == null || idade.dias > r.maisAntigoEmCotacao)) r.maisAntigoEmCotacao = idade.dias;
    }
    else if (s === 'aprovacao') { r.emAprovacao++; if (ctx.euAprovo(f)) r.minhaVez++; }
    else if (s === 'transito') { r.emTransito++; if (ctx.semEntrega(f)) r.semEntrega++; }
    else if (s === 'entregue') {
      const dia = diaLocal(f.data_entrega);
      if (dia && diasEntre(dia, ctx.hoje) <= DIAS_DO_QUADRO) {
        r.entreguesNoMes++;
        const prev = diaDe(f.data_prevista);
        if (prev) { r.entreguesComPrevisao++; if (dia <= prev) r.entreguesNoPrazo++; }
      }
    }
    if (s !== 'entregue' && s !== 'cancelado' && pedeAtencao(f, ctx)) r.pedemAcao++;
  }
  return r;
}

/** "o mais antigo há 54 dias" (ou "o mais antigo aberto hoje"): a frase do contador de fretes em cotação. */
export const fraseDoMaisAntigo = (dias: number): string => `o mais antigo ${dias <= 0 ? 'aberto hoje' : `há ${pluralDias(dias)}`}`;

// ═══ COTAÇÕES ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** O id da cotação de MENOR valor (só entre as que têm valor maior que zero); `null` se nenhuma tem ou se há empate no menor (não há "a mais barata"). Quem não vê valores recebe tudo nulo: então nenhuma é destacada. */
export function idDaCotacaoMaisBarata(cotacoes: { id: string; valor?: unknown }[]): string | null {
  const com = cotacoes.map(c => ({ id: c.id, v: numeroOuNulo(c.valor) })).filter((c): c is { id: string; v: number } => c.v != null && c.v > 0);
  if (com.length < 2) return null;
  const menor = Math.min(...com.map(c => c.v));
  const empatadas = com.filter(c => c.v === menor);
  return empatadas.length === 1 ? empatadas[0].id : null;
}

// ═══ TEXTO PARA PEDIR COTAÇÃO ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** Os volumes de uma embalagem de mais de um volume, um por linha, como a embalagem os descreveu nas observações do frete ("Volume 1: 40 × 30 × 20 cm, 5 kg · Volume 2: …"; na venda composta cada setor traz os seus, e o que é de caixa única vem como "Caixa Telecom: …"). Vazio com menos de dois: as colunas do frete já dizem tudo. */
export function volumesDoFrete(observacoes: unknown): string[] {
  const RE = /Volume\s+\d+:\s*([^·]+?)\s*(?=·|$)|Caixa\s+([^:·]+):\s*(?=[\d.,]+\s*×)([^·]+?)\s*(?=·|$)/g;
  const linhas: string[] = [];
  let k = 0;
  for (const m of String(observacoes ?? '').matchAll(RE)) linhas.push(m[1] != null ? `Volume ${++k}: ${m[1].trim()}` : `Caixa ${String(m[2]).trim()}: ${String(m[3]).trim()}`);
  return linhas.length >= 2 ? linhas : [];
}

export type DadosParaCotar = { frete: FreteLog; documentoDoCliente?: string | null; valorDaNota?: string | null };
const medida = (v: unknown): string => { const n = numeroOuNulo(v); return n != null && n > 0 ? String(n).replace('.', ',') : '—'; };

/** O pedido de cotação pronto para colar no e-mail, no WhatsApp pessoal ou no portal da transportadora. Só leva o que o frete tem: nada é inventado. */
export function textoParaPedirCotacao({ frete: f, documentoDoCliente, valorDaNota }: DadosParaCotar): string {
  const linhas: string[] = [`Pedido de cotação de frete — ${String(f.descricao || '').trim() || 'sem descrição'}`];
  const rota = (rotulo: string, lugar: unknown, cep: unknown) => {
    const l = String(lugar ?? '').trim(), c = String(cep ?? '').trim();
    if (l || c) linhas.push(`${rotulo}: ${[l, c && `CEP ${c}`].filter(Boolean).join(' — ')}`);
  };
  rota('Origem', f.origem, f.cep_origem);
  rota('Destino', f.destino, f.cep_destino);
  if (String(f.destino_endereco ?? '').trim()) linhas.push(`Endereço de entrega: ${String(f.destino_endereco).trim()}`);
  if (String(f.destino_destinatario ?? '').trim() || String(f.destino_telefone ?? '').trim()) linhas.push(`Quem recebe: ${[f.destino_destinatario, f.destino_telefone].map(x => String(x ?? '').trim()).filter(Boolean).join(' · ')}`);
  const n = numeroOuNulo(f.quantidade_volumes), peso = numeroOuNulo(f.peso_total);
  if ((n != null && n > 0) || (peso != null && peso > 0)) linhas.push(`Carga: ${n != null && n > 0 ? `${n} volume${n === 1 ? '' : 's'}` : 'volumes não informados'} · ${peso != null && peso > 0 ? `${medida(peso)} kg` : 'peso não informado'}`);
  const volumes = volumesDoFrete(f.observacoes);   // 15/12/2026 (4.5): com mais de um volume, cada um vai descrito; as medidas de cima passam a ser as do maior
  if (volumes.length) { linhas.push('Detalhe dos volumes:'); for (const v of volumes) linhas.push(`  ${v}`); }
  if (numeroOuNulo(f.medida_altura) || numeroOuNulo(f.medida_largura) || numeroOuNulo(f.medida_comprimento)) linhas.push(`Medidas ${volumes.length ? 'do maior volume ' : ''}(A x L x C): ${medida(f.medida_altura)} x ${medida(f.medida_largura)} x ${medida(f.medida_comprimento)} cm`);
  if (valorDaNota) linhas.push(`Valor da nota: ${valorDaNota}`);
  if (String(documentoDoCliente ?? '').trim()) linhas.push(`CPF/CNPJ do destinatário: ${String(documentoDoCliente).trim()}`);
  else if (String(f.cnpj_cpf_destinatario ?? '').trim()) linhas.push(`CPF/CNPJ do destinatário: ${String(f.cnpj_cpf_destinatario).trim()}`);
  if (String(f.cnpj_cpf_remetente ?? '').trim()) linhas.push(`CPF/CNPJ do remetente: ${String(f.cnpj_cpf_remetente).trim()}`);
  if (String(f.cnpj_cpf_pagador ?? '').trim()) linhas.push(`CPF/CNPJ do pagador do frete: ${String(f.cnpj_cpf_pagador).trim()}`);
  const prev = diaDe(f.data_prevista);
  if (prev) linhas.push(`Entrega desejada até: ${dataBR(prev)}`);
  linhas.push('', 'Peço o valor do frete, o prazo de entrega e a condição de pagamento. Obrigado!');
  return linhas.join('\n');
}
