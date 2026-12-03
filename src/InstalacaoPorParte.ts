// ─────────────────────────────────────────────────────────────────────────────
// INSTALAÇÃO POR PARTE — o relógio e o responsável de cada setor na OP mista (pedido do usuário em 03/12/2026)
//
// Na OP mista (adaptação + rádio) a Adaptação e o Telecom instalam, cada um, a sua parte. Cada setor tem o SEU relógio (início, pausa, tempo) e o SEU responsável; a OP, que tem uma coluna
// só para cada coisa, guarda o relógio e o responsável de QUEM COMEÇOU PRIMEIRO (é o que o resto do sistema lê: KPIs, comissão, painel). O que é de cada parte mora em
// `oples.partes_adaptacao.instalacao[setor]`, com os MESMOS nomes das colunas da OP (`data_inicio_producao`, `pausado`, `data_pausa`, `tempo_pausado_horas`, `responsavel_producao`…).
// Regras puras (nada de banco aqui): `visaoDaParte` põe, por cima da OP, o que é da parte do setor que está olhando (o resto da tela segue lendo `o.pausado`, `o.data_inicio_producao`
// etc. como sempre), `separarCampos` diz o que de uma gravação é da parte e o que é da OP, e `tempoDaParte` / `tempoDaInstalacao` fazem as contas de tempo.
// ─────────────────────────────────────────────────────────────────────────────

/** As colunas que, na OP mista, são de cada parte (e não da OP inteira). */
export const CAMPOS_DA_PARTE = [
  'data_inicio_producao', 'pausado', 'data_pausa', 'tempo_pausado_horas',
  'responsavel_producao', 'tecnico_producao_id', 'tecnico_producao_2_nome', 'tecnico_producao_2_id', 'equipe_id', 'equipe_nome', 'modo_execucao',
] as const;
export type CampoDaParte = typeof CAMPOS_DA_PARTE[number];

type Livre = Record<string, unknown>;
const objeto = (v: unknown): Livre => (v && typeof v === 'object' && !Array.isArray(v) ? v as Livre : {});

/** A parte de instalação deste setor, como está gravada (vazia se ainda não começou). */
export const parteDaInstalacao = (o: unknown, setor: string): Livre => objeto(objeto(objeto(objeto(o).partes_adaptacao).instalacao)[setor]);

/** A parte deste setor já começou (tem o dia do início)? */
export const parteIniciada = (o: unknown, setor: string): boolean => !!parteDaInstalacao(o, setor).data_inicio_producao;

const ZERADA: Livre = {
  data_inicio_producao: null, pausado: false, data_pausa: null, tempo_pausado_horas: 0,
  responsavel_producao: null, tecnico_producao_id: null, tecnico_producao_2_nome: null, tecnico_producao_2_id: null, equipe_id: null, equipe_nome: null, modo_execucao: null,
};

/** A OP como o setor a vê na fila de instalação: por cima da OP, o relógio e o responsável da SUA parte. Parte que ainda não começou aparece "Aguardando Início" (mesmo que o outro setor
 * já tenha começado a OP) e parte em andamento aparece "Em Produção". Guarda o status e a parte de verdade em `_statusReal` e `_parte` (a gravação precisa deles). Só vale para a OP mista em
 * "Aguardando Inicio Producao" ou "Em Producao"; no retrabalho (que é da OP inteira) e em qualquer outra OP devolve a própria OP. */
export function visaoDaParte<T extends Livre>(o: T, setor: string, ehMista: boolean): T & { _statusReal?: string; _parte?: Livre } {
  const status = String(o?.status_geral ?? '');
  if (!ehMista || !['Aguardando Inicio Producao', 'Em Producao'].includes(status)) return o;
  const parte = parteDaInstalacao(o, setor);
  if (parte.concluida_em) return o;   // quem concluiu não está mais na fila (a regra de quem instala o tira)
  if (!parte.data_inicio_producao) return { ...o, ...ZERADA, status_geral: 'Aguardando Inicio Producao', _statusReal: status, _parte: parte } as T & { _statusReal?: string; _parte?: Livre };
  const doSetor: Livre = {};
  for (const c of CAMPOS_DA_PARTE) if (c in parte) doSetor[c] = parte[c];
  return { ...o, ...ZERADA, ...doSetor, status_geral: 'Em Producao', _statusReal: status, _parte: parte } as T & { _statusReal?: string; _parte?: Livre };
}

/** Divide uma gravação (o que se mandaria para `oples.update`) em o que é da parte do setor e o que é da OP. */
export function separarCampos(upd: Livre): { daParte: Livre; daOp: Livre } {
  const daParte: Livre = {}; const daOp: Livre = {};
  for (const [k, v] of Object.entries(upd || {})) ((CAMPOS_DA_PARTE as readonly string[]).includes(k) ? daParte : daOp)[k] = v;
  return { daParte, daOp };
}

/** O que se grava na OP ao mexer na parte de um setor da OP mista.
 *  • `parte`: a parte inteira do setor (a de antes com os campos novos por cima) — vai para `partes_adaptacao.instalacao[setor]` pela função do banco;
 *  • `op`: o que vai para a coluna da OP — tudo o que não é da parte (BOX etc.) e, SÓ no primeiro início da OP, também o status, o relógio e o responsável (a OP passa a "Em Producao" com
 *    os dados de quem começou primeiro). Quem começa depois não troca o status nem o relógio da OP. */
export function gravacaoDaParte(opl: Livre, upd: Livre, por: string | null): { parte: Livre; op: Livre } {
  const { daParte, daOp } = separarCampos(upd);
  const statusReal = String(opl?._statusReal ?? opl?.status_geral ?? '');
  const primeiroInicio = statusReal === 'Aguardando Inicio Producao' && (upd.status_geral === 'Em Producao' || !!daParte.data_inicio_producao);
  const op: Livre = { ...daOp };
  delete op.status_geral;   // o status só muda no primeiro início, abaixo
  if (primeiroInicio) { Object.assign(op, daParte); op.status_geral = 'Em Producao'; if (!op.data_inicio_producao) op.data_inicio_producao = daParte.data_inicio_producao ?? upd.data_inicio_producao ?? null; }
  const parte: Livre = { ...objeto(opl?._parte), ...daParte, ...(por ? { por } : {}) };
  return { parte, op };
}

const SEM_PAUSA = 0;
/** O tempo da parte em horas úteis: do início até agora (ou até a conclusão), menos o que ficou pausado. `horasUteis(de, ate)` vem de quem chama (utils/horasUteis), para esta regra rodar sem o resto. */
export function tempoDaParte(parte: unknown, agora: Date, horasUteis: (de: Date, ate: Date) => number): number | null {
  const p = objeto(parte);
  if (!p.data_inicio_producao) return null;
  const fim = p.concluida_em ? new Date(String(p.concluida_em)) : agora;
  const pausadoHoras = Number(p.tempo_pausado_horas) || SEM_PAUSA;
  return Math.max(0, horasUteis(new Date(String(p.data_inicio_producao)), fim) - pausadoHoras);
}

/** O tempo de produção da OP mista = a soma do trabalho das partes (cada setor trabalhou o seu tempo); `null` se nenhuma parte tem tempo. */
export function tempoDaInstalacao(partes: unknown): number | null {
  const instalacao = objeto(objeto(partes).instalacao);
  const tempos = Object.values(instalacao).map(p => objeto(p).tempo_horas).filter(t => typeof t === 'number' && Number.isFinite(t)) as number[];
  return tempos.length ? tempos.reduce((a, b) => a + b, 0) : null;
}

/** A parte pausada: marca o instante da pausa. */
export const parteComPausa = (parte: unknown, agora: Date): Livre => ({ ...objeto(parte), pausado: true, data_pausa: agora.toISOString() });
/** A parte retomada: soma ao acumulado o que ficou pausado desde `data_pausa` e libera o relógio. */
export function parteSemPausa(parte: unknown, agora: Date, horasUteis: (de: Date, ate: Date) => number): Livre {
  const p = objeto(parte);
  const acumulado = (Number(p.tempo_pausado_horas) || 0) + (p.data_pausa ? horasUteis(new Date(String(p.data_pausa)), agora) : 0);
  return { ...p, pausado: false, data_pausa: null, tempo_pausado_horas: acumulado };
}
