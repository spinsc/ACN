// ─────────────────────────────────────────────────────────────────────────────
// QUADRO DA ENGENHARIA (aba Engenharia › Quadro, 11/12/2026). Pedido da Engenharia, levado pelo Matheus Spinelli: "um kanban parecido com o de Serviços de terceiros, com tudo que envolve a
// engenharia; tem muita coisa atropelando os prazos já definidos; a ideia é visualizar para planejar melhor o tempo".
//
// Decidido com o Matheus em 11/12/2026:
//  - entram os PROJETOS do Desenvolvimento (com a etapa que está valendo), as TAREFAS de Horas/Tarefas, as DEMANDAS gerais enviadas à Engenharia e as OPs esperando a Engenharia (liberação de BOM);
//  - as colunas são pela SITUAÇÃO (A fazer, Em andamento, Pausada ou aguardando, Concluída); o prazo é selo no cartão e a Agenda mostra as datas, por pessoa;
//  - ARRASTAR GRAVA a situação onde a regra do item deixa (tarefa e demanda simples: iniciar, pausar, retomar, concluir; projeto: iniciar a etapa atual, e pausar e retomar para quem é gerente);
//    o que não se faz arrastando (concluir uma etapa, que pede a porta de decisão; liberar a BOM, que pede a lista de material; a demanda com etapas) ABRE o item e diz o porquê;
//  - a tarefa ganhou o campo Prazo, opcional (`engenharia_horas_tarefas.prazo`).
//
// Tudo aqui é regra pura: nada lê nem grava o banco, e nada depende de tela. Datas de dia são texto AAAA-MM-DD (nunca `new Date(texto)` para o dia: a meia-noite de Londres é o dia anterior aqui).
// ─────────────────────────────────────────────────────────────────────────────
import type { DemandaDev } from './DesenvolvimentoDominio';
import type { AlertasDev } from './DesenvolvimentoQuadro';
import { colunaDaDemanda, ehPedidoDoPcp, estaCancelada, estaFinalizada, indiceDaEtapaAtiva, NOMES_DAS_ETAPAS, selosDoCartao } from './DesenvolvimentoQuadro';
import { esperaBloqueia, dadosDoEntregavel } from './DesenvolvimentoModelo';
import { situacaoDoRelogio } from './HorarioDemanda';

export type TipoEng = 'projeto' | 'tarefa' | 'demanda' | 'op';
export type SituacaoEng = 'a_fazer' | 'andamento' | 'pausada' | 'concluida';
export type FamiliaSelo = 'erro' | 'atencao' | 'info' | 'ok' | 'neutro';
export type SeloEng = { chave: string; familia: FamiliaSelo; texto: string; dica: string };
type Linha = Record<string, any>;   // any-ok: a linha do banco de quatro tabelas diferentes, lida coluna a coluna pelo nome

export type ItemEng = {
  chave: string;                 // "<tipo>:<id>", única no quadro
  tipo: TipoEng;
  id: string;
  titulo: string;
  detalhe: string;               // a linha de baixo do título: a etapa, o setor, a OP…
  situacao: SituacaoEng;
  porQuePausada: string | null;  // "pausa automática às 17:48", "aguardando material", "porta esperando decisão"…
  responsavel: string | null;
  prazo: string | null;          // AAAA-MM-DD
  rotuloDoPrazo: string;         // "Prazo", "Prev. da etapa"…
  op: string | null;             // número da OP ligada, se houver
  concluidaEm: string | null;    // AAAA-MM-DD (só a concluída)
  mexidaEm: string | null;       // a última gravação (ISO)
  temEtapas: boolean;            // demanda geral com etapas: não anda pelo quadro
  selosExtras: SeloEng[];        // os do Desenvolvimento (custo, porta, material…)
  bruto: Linha;                  // a linha lida, para as ações gravarem a partir dela
};

export const TIPOS_ENG: { id: TipoEng; rotulo: string; plural: string }[] = [
  { id: 'projeto', rotulo: 'Projeto', plural: 'Projetos do Desenvolvimento' },
  { id: 'tarefa', rotulo: 'Tarefa', plural: 'Tarefas (Horas/Tarefas)' },
  { id: 'demanda', rotulo: 'Demanda', plural: 'Demandas gerais' },
  { id: 'op', rotulo: 'OP', plural: 'OPs esperando a Engenharia' },
];
export const ROTULO_DO_TIPO: Record<TipoEng, string> = { projeto: 'Projeto', tarefa: 'Tarefa', demanda: 'Demanda', op: 'OP · BOM' };

export const COLUNAS_ENG: { id: SituacaoEng; rotulo: string; ajuda: string; vazia: string }[] = [
  { id: 'a_fazer', rotulo: 'A fazer', ajuda: 'Ainda não começou: tarefa não iniciada, demanda pendente, projeto com a etapa ainda por iniciar, OP esperando a análise.', vazia: 'Nada esperando para começar.' },
  { id: 'andamento', rotulo: 'Em andamento', ajuda: 'Alguém está trabalhando agora.', vazia: 'Nada em andamento.' },
  { id: 'pausada', rotulo: 'Pausada ou aguardando', ajuda: 'Começou e está parada: pausa (também a automática das 17:48), espera de material ou de decisão.', vazia: 'Nada parado.' },
  { id: 'concluida', rotulo: 'Concluída', ajuda: 'Terminadas nos últimos 30 dias.', vazia: 'Nada concluído nos últimos 30 dias.' },
];
export const DIAS_DAS_CONCLUIDAS = 30;
/** Até quantos dias antes do prazo o cartão ganha o selo "vence em N dias" (âmbar). */
export const DIAS_DE_AVISO_DO_PRAZO = 3;

// ── datas ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const DIA_SP = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** O dia (AAAA-MM-DD) de uma data. Texto que já é dia volta igual; instante (com hora) vira o dia em Brasília. Vazio ou ilegível = null. */
export function diaDe(valor: unknown): string | null {
  const s = String(valor ?? '').trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const t = Date.parse(s);
  if (!Number.isFinite(t)) return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
  return DIA_SP.format(new Date(t));
}
/** Dias de `de` até `ate` (AAAA-MM-DD), negativo se `ate` vem antes. */
export function diasEntre(de: string, ate: string): number {
  const a = Date.UTC(+de.slice(0, 4), +de.slice(5, 7) - 1, +de.slice(8, 10));
  const b = Date.UTC(+ate.slice(0, 4), +ate.slice(5, 7) - 1, +ate.slice(8, 10));
  return Math.round((b - a) / 86400000);
}
export const dataBR = (v: unknown): string => {
  const d = diaDe(v);
  return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—';
};
const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

/** O prazo digitado para uma tarefa: vazio vale (tira o prazo); senão uma data de verdade entre 2020 e daqui a 5 anos. Devolve a frase do erro ou ''. */
export function erroDoPrazoDaTarefa(valor: string, hoje?: string): string {
  const v = String(valor || '').trim();
  if (!v) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Informe o prazo como uma data.';
  const [a, m, d] = v.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return 'Esse dia não existe no calendário.';
  if (a < 2020) return 'O prazo não pode ser antes de 2020.';
  const base = hoje || DIA_SP.format(new Date());
  if (diasEntre(base, v) > 5 * 366) return 'O prazo está a mais de 5 anos daqui: confira o ano.';
  return '';
}

// ── de cada tabela para o cartão ──────────────────────────────────────────────────────────────────────────────────
const SITUACAO_DA_TAREFA: Record<string, SituacaoEng> = { nao_iniciada: 'a_fazer', em_andamento: 'andamento', pausada: 'pausada', concluida: 'concluida' };

/** Tarefa de Horas/Tarefas (`engenharia_horas_tarefas`). */
export function itemDaTarefa(t: Linha): ItemEng {
  const situacao = SITUACAO_DA_TAREFA[String(t.status || '')] || 'a_fazer';
  const pausas = Array.isArray(t.pausas) ? t.pausas : [];
  const ultima = pausas[pausas.length - 1];
  const porQue = situacao === 'pausada' && ultima && !ultima.retomado_em ? (ultima.automatica ? 'pausa automática (fim do horário)' : (String(ultima.motivo || '').trim() || 'pausada')) : null;
  return {
    chave: 'tarefa:' + t.id, tipo: 'tarefa', id: String(t.id), titulo: String(t.titulo || '(sem título)'),
    detalhe: 'Tarefa da Engenharia', situacao, porQuePausada: porQue,
    responsavel: String(t.responsavel_nome || '').trim() || null,
    prazo: diaDe(t.prazo), rotuloDoPrazo: 'Prazo',
    op: String(t.numero_opl || '').trim() || null,
    concluidaEm: situacao === 'concluida' ? diaDe(t.data_conclusao || t.atualizado_em) : null,
    mexidaEm: t.atualizado_em || t.criado_em || null, temEtapas: false, selosExtras: [], bruto: t,
  };
}

/** Demanda geral enviada à Engenharia (`demandas_avulsas`). A simples segue o relógio (pausada = relógio parado, inclusive a pausa automática das 17:48); a com etapas segue o status geral. */
export function itemDaDemanda(d: Linha, agora: Date): ItemEng {
  const etapas = Array.isArray(d.etapas) ? d.etapas : [];
  const temEtapas = etapas.length > 0;
  let situacao: SituacaoEng = 'a_fazer'; let porQue: string | null = null;
  if (d.status === 'Concluída') situacao = 'concluida';
  else if (d.status === 'Em Andamento') {
    if (temEtapas) situacao = 'andamento';
    else {
      const rel = situacaoDoRelogio(d, agora);
      if (rel === 'rodando' || rel === 'parada') situacao = 'andamento';   // 'parada' = em andamento sem relógio (iniciada antes da regra das horas úteis): vale como em andamento
      else { situacao = 'pausada'; porQue = rel === 'pausada-auto' ? 'pausa automática às 17:48' : 'relógio pausado'; }
    }
  }
  // prazo: o da demanda; na de etapas sem prazo geral, o mais próximo entre as etapas abertas
  let prazo = diaDe(d.prazo); let rotulo = 'Prazo';
  if (!prazo && temEtapas) {
    const abertos = etapas.filter((e: Linha) => e?.status !== 'Concluída').map((e: Linha) => diaDe(e?.prazo)).filter(Boolean) as string[];
    if (abertos.length) { prazo = abertos.sort()[0]; rotulo = 'Prazo da etapa'; }
  }
  const resp = String(d.responsavel_nome || '').trim()
    || (temEtapas ? String((etapas.find((e: Linha) => e?.status === 'Em Andamento') || etapas.find((e: Linha) => e?.status !== 'Concluída') || {}).responsavel_nome || '').trim() : '');
  const feitas = etapas.filter((e: Linha) => e?.status === 'Concluída').length;
  return {
    chave: 'demanda:' + d.id, tipo: 'demanda', id: String(d.id), titulo: String(d.titulo || '(sem título)'),
    detalhe: `Demanda geral${d.criado_por_nome ? ' · pedida por ' + d.criado_por_nome : ''}${temEtapas ? ` · ${feitas}/${etapas.length} etapas` : ''}`,
    situacao, porQuePausada: porQue, responsavel: resp || null, prazo, rotuloDoPrazo: rotulo,
    op: d.vinculo_tipo === 'op' ? (String(d.vinculo_descricao || '').trim() || null) : null,
    concluidaEm: situacao === 'concluida' ? diaDe(d.data_fim || d.atualizado_em) : null,
    mexidaEm: d.atualizado_em || d.criado_em || null, temEtapas, selosExtras: [], bruto: d,
  };
}

/** Projeto do Desenvolvimento (`engenharia_desenvolvimento`). `itensPcpIniciados` = o pedido do PCP tem algum item já começado. */
export function itemDoProjeto(d: DemandaDev, al: AlertasDev, itensPcpIniciados = false): ItemEng {
  const coluna = colunaDaDemanda(d);
  const pcp = ehPedidoDoPcp(d);
  const etapas = d.etapas || [];
  const i = indiceDaEtapaAtiva(d);
  const ativa = i >= 0 ? etapas[i] : null;
  let situacao: SituacaoEng; let porQue: string | null = null;
  if (estaFinalizada(d)) situacao = 'concluida';
  else if (pcp) situacao = itensPcpIniciados ? 'andamento' : 'a_fazer';
  else if (d.situacao === 'pausada') { situacao = 'pausada'; porQue = 'pausada por um gerente'; }
  else if (esperaBloqueia(d)) { situacao = 'pausada'; porQue = 'aguardando material de uma compra'; }
  else if (ativa?.porta?.pedida_em) { situacao = 'pausada'; porQue = 'a porta da etapa espera decisão'; }
  else if (ativa?.status === 'em_andamento') situacao = 'andamento';
  else situacao = 'a_fazer';
  const nomeEtapa = coluna === 'a_definir' ? 'tipo a definir' : pcp ? 'pedido do PCP' : (i >= 0 && i < 8 ? `etapa ${i + 1}. ${NOMES_DAS_ETAPAS[i]}` : '');
  // prazo: a data prevista da etapa que está valendo; sem ela, o prazo do projeto (meta de custo e prazo)
  const prevEtapa = ativa?.status === 'em_andamento' ? diaDe(ativa?.data_prevista) : null;
  const prazo = prevEtapa || diaDe(prazoDoProjeto(d));
  const resp = String(ativa?.responsavel || '').trim();   // quem está com a etapa; antes de a etapa ter responsável, o cartão diz "Sem responsável"
  return {
    chave: 'projeto:' + d.id, tipo: 'projeto', id: String(d.id), titulo: String(d.titulo || '(sem título)'),
    detalhe: ['Projeto', nomeEtapa, d.cliente_nome ? String(d.cliente_nome) : ''].filter(Boolean).join(' · '),
    situacao, porQuePausada: porQue, responsavel: resp || null,
    prazo, rotuloDoPrazo: prevEtapa ? 'Prev. da etapa' : 'Prazo do projeto',
    op: String(d.numero_opl || '').trim() || null,
    concluidaEm: situacao === 'concluida' ? diaDe(d.atualizado_em) : null,
    mexidaEm: d.atualizado_em || d.criado_em || null, temEtapas: false,
    // os selos do quadro do Desenvolvimento, menos os de prazo (o quadro da Engenharia diz o prazo do jeito dele) e o de pausa (já é a coluna)
    selosExtras: selosDoCartao(d, al).filter(s => !['atrasada', 'prazo', 'pausada'].includes(s.chave)).map(s => ({ ...s })),
    bruto: d,
  };
}
/** O prazo do projeto (entregável "meta de custo e prazo"), se foi preenchido: a mesma leitura do alerta "prazo vencido" do Desenvolvimento. */
export function prazoDoProjeto(d: DemandaDev): string | null {
  const p = dadosDoEntregavel(d, 'meta_custo')?.prazo;
  return p ? String(p) : null;
}

/** OP esperando a Engenharia (liberação da BOM). */
export function itemDaOp(o: Linha): ItemEng {
  const andamento = o.status_geral === 'Em Analise Engenharia';
  return {
    chave: 'op:' + o.id, tipo: 'op', id: String(o.id), titulo: `OP ${o.opl || '—'}${o.cliente_nome ? ' — ' + o.cliente_nome : ''}`,
    detalhe: `Liberação da BOM · ${o.status_geral === 'Devolvida para Engenharia' ? 'devolvida pelo PCP' : andamento ? 'em análise' : 'esperando a análise'}`,
    situacao: andamento ? 'andamento' : 'a_fazer', porQuePausada: null,
    responsavel: String(o.responsavel_engenharia || '').trim() || null,
    prazo: null, rotuloDoPrazo: 'Prazo', op: String(o.opl || '').trim() || null,
    concluidaEm: null, mexidaEm: o.updated_at || o.atualizado_em || o.created_at || null, temEtapas: false, selosExtras: [], bruto: o,
  };
}

/** Projetos cancelados não entram no quadro (a lista deles fica no Desenvolvimento). */
export const projetoEntraNoQuadro = (d: DemandaDev) => !estaCancelada(d);

// ── selos do cartão ───────────────────────────────────────────────────────────────────────────────────────────────
/** Os selos de prazo e de responsável (vermelho = alguém precisa agir: atrasada ou vence hoje), seguidos dos selos próprios do item. */
export function selosDoItem(it: ItemEng, hoje: string): SeloEng[] {
  const r: SeloEng[] = [];
  if (it.situacao !== 'concluida') {
    if (it.prazo) {
      const dias = diasEntre(hoje, it.prazo);
      if (dias < 0) r.push({ chave: 'atrasada', familia: 'erro', texto: `Atrasada ${plural(-dias, 'dia', 'dias')}`, dica: `${it.rotuloDoPrazo}: ${dataBR(it.prazo)}, já passou.` });
      else if (dias === 0) r.push({ chave: 'hoje', familia: 'erro', texto: 'Vence hoje', dica: `${it.rotuloDoPrazo}: hoje.` });
      else if (dias <= DIAS_DE_AVISO_DO_PRAZO) r.push({ chave: 'vence', familia: 'atencao', texto: dias === 1 ? 'Vence amanhã' : `Vence em ${dias} dias`, dica: `${it.rotuloDoPrazo}: ${dataBR(it.prazo)}.` });
    } else if (it.tipo !== 'op') {
      r.push({ chave: 'semprazo', familia: 'neutro', texto: 'Sem prazo', dica: it.tipo === 'tarefa' ? 'A tarefa não tem prazo: defina em Horas/Tarefas (menu ⋯ da tarefa) para ela entrar na Agenda.' : 'Sem prazo definido: não entra na Agenda.' });
    }
    if (!it.responsavel && it.tipo !== 'op') r.push({ chave: 'semresp', familia: 'atencao', texto: 'Sem responsável', dica: 'Ninguém foi designado.' });
  }
  return [...r, ...it.selosExtras];
}
export const itemPedeAcao = (it: ItemEng, hoje: string) => selosDoItem(it, hoje).some(s => s.familia === 'erro');

// ── a concluída que fica no quadro, a ordem e os filtros ──────────────────────────────────────────────────────────
export function concluidaRecente(it: ItemEng, hoje: string): boolean {
  if (it.situacao !== 'concluida') return true;
  if (!it.concluidaEm) return true;   // sem data legível, não some
  return diasEntre(it.concluidaEm, hoje) <= DIAS_DAS_CONCLUIDAS;
}

/** Dentro da coluna: quem pede ação primeiro, depois o prazo mais perto (sem prazo por último), depois o título. Na Concluída, a mais recente primeiro. */
export function ordenarItens(itens: ItemEng[], hoje: string): ItemEng[] {
  return [...itens].sort((a, b) => {
    if (a.situacao === 'concluida' && b.situacao === 'concluida') return String(b.concluidaEm || '').localeCompare(String(a.concluidaEm || '')) || a.chave.localeCompare(b.chave);
    const pa = itemPedeAcao(a, hoje) ? 0 : 1, pb = itemPedeAcao(b, hoje) ? 0 : 1;
    if (pa !== pb) return pa - pb;
    const da = a.prazo || '9999-99-99', db = b.prazo || '9999-99-99';
    return da.localeCompare(db) || a.titulo.localeCompare(b.titulo, 'pt-BR') || a.chave.localeCompare(b.chave);
  });
}

export type FocoEng = 'todos' | 'atrasados' | 'semana' | 'sem_prazo';
export const FOCOS_ENG: { id: FocoEng; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Tudo' },
  { id: 'atrasados', rotulo: 'Atrasados e vencem hoje' },
  { id: 'semana', rotulo: 'Vencem em 7 dias' },
  { id: 'sem_prazo', rotulo: 'Sem prazo' },
];
const tirarAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export type FiltrosEng = { tipo: 'todos' | TipoEng; pessoa: string; foco: FocoEng; busca: string };
/** `pessoa` = '' (todas), '__sem__' (sem responsável) ou o nome. */
export function passaNosFiltros(it: ItemEng, f: FiltrosEng, hoje: string): boolean {
  if (f.tipo !== 'todos' && it.tipo !== f.tipo) return false;
  if (f.pessoa === '__sem__' ? !!it.responsavel : (f.pessoa && tirarAcento(it.responsavel || '') !== tirarAcento(f.pessoa))) return false;
  if (f.foco !== 'todos') {
    if (it.situacao === 'concluida') return false;
    if (f.foco === 'sem_prazo') { if (it.prazo) return false; }
    else {
      if (!it.prazo) return false;
      const dias = diasEntre(hoje, it.prazo);
      if (f.foco === 'atrasados' && dias > 0) return false;
      if (f.foco === 'semana' && dias > 7) return false;
    }
  }
  const b = tirarAcento(f.busca.trim());
  if (b) {
    const texto = tirarAcento([it.titulo, it.detalhe, it.responsavel, it.op, ROTULO_DO_TIPO[it.tipo]].filter(Boolean).join(' '));
    if (!b.split(/\s+/).every(p => texto.includes(p))) return false;
  }
  return true;
}

/** Os números do alto, sobre o que está aberto (sem as concluídas). */
export function resumoDoQuadro(itens: ItemEng[], hoje: string) {
  const abertos = itens.filter(i => i.situacao !== 'concluida');
  const comPrazo = abertos.filter(i => i.prazo);
  return {
    abertos: abertos.length,
    atrasados: comPrazo.filter(i => diasEntre(hoje, i.prazo!) < 0).length,
    hoje: comPrazo.filter(i => diasEntre(hoje, i.prazo!) === 0).length,
    semana: comPrazo.filter(i => { const d = diasEntre(hoje, i.prazo!); return d >= 0 && d <= 7; }).length,
    semPrazo: abertos.filter(i => !i.prazo && i.tipo !== 'op').length,
    semResponsavel: abertos.filter(i => !i.responsavel && i.tipo !== 'op').length,
  };
}

/** As pessoas que aparecem como responsáveis (para o filtro e a Agenda), em ordem alfabética. */
export function pessoasDosItens(itens: ItemEng[]): string[] {
  const vistos = new Map<string, string>();
  for (const i of itens) if (i.responsavel) { const k = tirarAcento(i.responsavel); if (!vistos.has(k)) vistos.set(k, i.responsavel); }
  return [...vistos.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

// ── a Agenda por pessoa ───────────────────────────────────────────────────────────────────────────────────────────
export type LinhaDaAgendaEng = { chave: string; pessoa: string; semResponsavel: boolean; porDia: Map<string, ItemEng[]>; naJanela: number; abertos: number; atrasados: number; semPrazo: number; sobrecarga: boolean };
/** Quantos itens com prazo no MESMO dia, para a mesma pessoa, viram alerta de prazos atropelando. */
export const ITENS_NO_MESMO_DIA = 3;

/**
 * Uma linha por pessoa (e "Sem responsável" por último), com os itens abertos cujo prazo cai em cada dia da janela. Os números da linha contam tudo o que a pessoa tem aberto (não só a janela),
 * para mostrar a carga. Dia com 3 ou mais prazos da mesma pessoa = sobrecarga (a pergunta da Engenharia: "o que está atropelando").
 */
export function linhasDaAgenda(itens: ItemEng[], dias: string[], hoje: string): LinhaDaAgendaEng[] {
  const abertos = itens.filter(i => i.situacao !== 'concluida' && i.tipo !== 'op');
  const porPessoa = new Map<string, ItemEng[]>();
  for (const i of abertos) {
    const k = i.responsavel ? tirarAcento(i.responsavel) : '__sem__';
    (porPessoa.get(k) || porPessoa.set(k, []).get(k)!).push(i);
  }
  const noPeriodo = new Set(dias);
  const linhas: LinhaDaAgendaEng[] = [];
  for (const [k, lista] of porPessoa) {
    const porDia = new Map<string, ItemEng[]>();
    for (const i of lista) if (i.prazo && noPeriodo.has(i.prazo)) (porDia.get(i.prazo) || porDia.set(i.prazo, []).get(i.prazo)!).push(i);
    for (const [d, l] of porDia) porDia.set(d, ordenarItens(l, hoje));
    linhas.push({
      chave: k, pessoa: k === '__sem__' ? 'Sem responsável' : lista[0].responsavel!, semResponsavel: k === '__sem__', porDia,
      naJanela: [...porDia.values()].reduce((s, l) => s + l.length, 0),
      abertos: lista.length,
      atrasados: lista.filter(i => i.prazo && diasEntre(hoje, i.prazo) < 0).length,
      semPrazo: lista.filter(i => !i.prazo).length,
      sobrecarga: [...porDia.values()].some(l => l.length >= ITENS_NO_MESMO_DIA),
    });
  }
  return linhas.sort((a, b) => (a.semResponsavel ? 1 : 0) - (b.semResponsavel ? 1 : 0) || a.pessoa.localeCompare(b.pessoa, 'pt-BR'));
}

// ── arrastar: o que soltar numa coluna faz ────────────────────────────────────────────────────────────────────────
export type AcaoDoPasso = 'iniciar' | 'pausar' | 'retomar' | 'concluir' | 'iniciar_etapa' | 'pausar_projeto' | 'retomar_projeto';
export type Passo =
  | { tipo: 'grava'; acao: AcaoDoPasso }
  | { tipo: 'abre'; aviso: string; janela?: 'analise_op' | 'liberar_bom' };

/** Pode começar a arrastar? A concluída não anda pelo quadro (reabrir é dentro do item). */
export const podeArrastarItem = (it: ItemEng) => it.situacao !== 'concluida';

/**
 * O que acontece ao soltar o cartão na coluna `destino`. null = soltou na própria coluna. `gerente` = quem pode pausar e retomar projeto (Admin e gerentes).
 * Quando a regra do item não deixa gravar arrastando, o passo é ABRIR o item, com a frase do porquê (em linguagem de processo).
 */
export function passoAte(it: ItemEng, destino: SituacaoEng, gerente: boolean): Passo | null {
  const de = it.situacao;
  if (de === destino) return null;
  const nome = `“${it.titulo}”`;
  const abre = (frase: string, janela?: 'analise_op' | 'liberar_bom'): Passo => ({ tipo: 'abre', aviso: `Abri ${nome}. ${frase}`, ...(janela ? { janela } : {}) });
  if (de === 'concluida') return abre('Item concluído não volta pelo quadro: reabrir é dentro dele.');

  if (it.tipo === 'tarefa') {
    if (destino === 'a_fazer') return abre('Tarefa que já começou não volta para "A fazer".');
    if (destino === 'andamento') return { tipo: 'grava', acao: de === 'pausada' ? 'retomar' : 'iniciar' };
    if (destino === 'pausada') return de === 'andamento' ? { tipo: 'grava', acao: 'pausar' } : abre('Tarefa que ainda não começou não se pausa: inicie antes.');
    return de === 'a_fazer' ? abre('Para concluir, a tarefa precisa ter sido iniciada (o tempo dela é contado).') : { tipo: 'grava', acao: 'concluir' };
  }

  if (it.tipo === 'demanda') {
    if (it.temEtapas) return abre('Esta demanda tem etapas: cada etapa é iniciada, pausada e concluída dentro dela.');
    if (destino === 'a_fazer') return abre('Voltar para Pendente é pelo botão "Reabrir" da demanda, com motivo.');
    if (destino === 'andamento') return { tipo: 'grava', acao: de === 'pausada' ? 'retomar' : 'iniciar' };
    if (destino === 'pausada') return de === 'andamento' ? { tipo: 'grava', acao: 'pausar' } : abre('Demanda pendente não se pausa: inicie antes.');
    return { tipo: 'grava', acao: 'concluir' };
  }

  if (it.tipo === 'op') {
    if (destino === 'andamento' && de === 'a_fazer') return abre('Escolha o responsável para iniciar a análise.', 'analise_op');
    if (destino === 'concluida') return abre('A BOM se libera com a lista de material: confira e libere na janela.', 'liberar_bom');
    return abre('A OP anda pela aba Análise.');
  }

  // projeto do Desenvolvimento
  const d = it.bruto as DemandaDev;
  if (ehPedidoDoPcp(d)) return abre('O pedido do PCP anda pelos itens dele, dentro do pedido.');
  if (d.tipo_desenvolvimento === 'a_definir') return abre('Primeiro escolha o tipo de desenvolvimento; depois inicie a Concepção.');
  if (destino === 'concluida') return abre('A etapa só conclui com os entregáveis e a decisão da porta, dentro do projeto.');
  if (destino === 'a_fazer') return abre('Voltar etapa é pelo menu ⋯ do projeto ("Voltar etapa") e pede o motivo.');
  if (destino === 'pausada') {
    if (d.situacao === 'pausada') return null;
    return gerente ? { tipo: 'grava', acao: 'pausar_projeto' } : abre('Só um gerente pausa um projeto do Desenvolvimento.');
  }
  // destino: em andamento
  if (d.situacao === 'pausada') return gerente ? { tipo: 'grava', acao: 'retomar_projeto' } : abre('O projeto foi pausado por um gerente: só um gerente retoma.');
  if (esperaBloqueia(d)) return abre('O projeto espera o material de uma compra: quando chegar, a Engenharia é avisada; um gerente pode liberar antes, dentro do projeto.');
  const ativa = (d.etapas || [])[indiceDaEtapaAtiva(d)];
  if (ativa?.porta?.pedida_em) return abre('A etapa espera a decisão da porta: quem decide faz isso dentro do projeto.');
  if (ativa?.status === 'pendente') return { tipo: 'grava', acao: 'iniciar_etapa' };
  return abre('A etapa já está em andamento.');
}

export const ROTULO_DA_ACAO: Record<AcaoDoPasso, string> = {
  iniciar: 'iniciar', pausar: 'pausar', retomar: 'retomar', concluir: 'concluir',
  iniciar_etapa: 'iniciar a etapa', pausar_projeto: 'pausar o projeto', retomar_projeto: 'retomar o projeto',
};
