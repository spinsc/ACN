// Atas de registro de preços e contratos das licitações vencidas (L2, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): as regras, todas puras (sem banco e sem tela).
// O instrumento é a ata ou o contrato que nasce de uma licitação Vencida; uma licitação pode ter vários. O que vence, os selos e as faixas são CALCULADOS na leitura
// (a vigência é o único dado gravado), como o prazo da OP e o aviso do frete: nada de "situação vencida" gravada que fique velha na manhã seguinte.
// As regras de gravação repetem as da função do banco `licitacao_instrumento_gravar` (códigos LI010 a LI016): o banco não confia na tela, e a tela avisa antes de ir ao banco.
// Datas sempre como texto AAAA-MM-DD (nunca `new Date(texto)` para o dia: devolve o dia de Londres).
import type { Familia } from './Interface';
import type { Livre } from './LivreTipos';
import type { Licitacao } from './DominioTipos';

export type Instrumento = {
  id: string; licitacao_id: string;
  tipo: 'ata_srp' | 'contrato'; numero: string;
  orgao_gerenciador: string | null; esfera: 'federal' | 'estadual' | 'municipal' | null; aceita_adesao: boolean;
  empresa: 'ACN' | 'Detech';
  data_assinatura: string | null; vigencia_inicio: string | null; vigencia_fim: string; prorrogavel: boolean;
  prazo_entrega_dias: number | null; prazo_entrega_unidade: 'corridos' | 'uteis' | null; prazo_entrega_regra: string | null;
  fluxo_entrega: string | null; destino_cidade: string | null; destino_uf: string | null; destino_cep: string | null;
  limite_adesao_pct: number | null; limite_adesoes_total_x: number | null;
  situacao: 'em_vigor' | 'suspenso' | 'encerrado';
  responsavel_nome: string | null; observacao: string | null;
  historico: EntradaDoHistorico[] | null;
  criado_por_nome: string | null; criado_em: string; atualizado_por_nome: string | null; atualizado_em: string;
  /** Só vem para quem vê valores (tabela-irmã de acesso restrito); `undefined` = esta pessoa não lê o valor, `null` = ninguém informou. */
  valor_global?: number | null;
};

/**
 * O que aconteceu com o instrumento. `criado` e `editado` são os dados da ata (campos e situação); a L3a (30/11/2026) acrescentou os fatos dos itens e dos empenhos, e a L4a os dos aditivos
 * (`aditivo`, `aditivo_editado`, `aditivo_cancelado`), a L4b os das notas (`nota_*`) e a L4c os dos documentos (`documento_*`), que o banco escreve já como frase em `texto` (sem número de dinheiro: quem lê
 * o histórico pode não ver valores; e o documento que mostra valores nem diz o título: "um documento (Ata ou contrato assinado)").
 */
export type EntradaDoHistorico = {
  em: string; por: string; acao: 'criado' | 'editado' | 'itens' | 'empenho_registrado' | 'empenho_alterado' | 'empenho_cancelado' | 'aditivo' | 'aditivo_editado' | 'aditivo_cancelado' | 'nota_lancada' | 'nota_editada' | 'nota_cancelada' | 'documento_anexado' | 'documento_editado' | 'documento_cancelado';
  campos?: string[]; situacao_de?: string | null; situacao_para?: string | null; texto?: string;
};

export const TIPOS_DE_INSTRUMENTO: { valor: Instrumento['tipo']; rotulo: string; curto: string }[] = [
  { valor: 'ata_srp', rotulo: 'Ata de registro de preços', curto: 'Ata' },
  { valor: 'contrato', rotulo: 'Contrato', curto: 'Contrato' },
];
export const SITUACOES_DO_INSTRUMENTO: { valor: Instrumento['situacao']; rotulo: string; familia: Familia }[] = [
  { valor: 'em_vigor', rotulo: 'Em vigor', familia: 'ok' },
  { valor: 'suspenso', rotulo: 'Suspenso', familia: 'atencao' },
  { valor: 'encerrado', rotulo: 'Encerrado', familia: 'neutro' },
];
export const ESFERAS = [{ valor: 'federal', rotulo: 'Federal' }, { valor: 'estadual', rotulo: 'Estadual' }, { valor: 'municipal', rotulo: 'Municipal' }] as const;
export const EMPRESAS_DO_INSTRUMENTO = ['ACN', 'Detech'] as const;

export const rotuloDoTipo = (t: string | null | undefined): string => TIPOS_DE_INSTRUMENTO.find(x => x.valor === t)?.rotulo ?? '—';
export const rotuloCurtoDoTipo = (t: string | null | undefined): string => TIPOS_DE_INSTRUMENTO.find(x => x.valor === t)?.curto ?? '—';
export const rotuloDaSituacao = (s: string | null | undefined): string => SITUACOES_DO_INSTRUMENTO.find(x => x.valor === s)?.rotulo ?? '—';
export const familiaDaSituacao = (s: string | null | undefined): Familia => SITUACOES_DO_INSTRUMENTO.find(x => x.valor === s)?.familia ?? 'neutro';
/** "Ata 12/2026" / "Contrato 45/2025": o nome que a equipe usa para falar do instrumento. */
export const nomeDoInstrumento = (i: Pick<Instrumento, 'tipo' | 'numero'>): string => `${rotuloCurtoDoTipo(i.tipo)} ${i.numero}`.trim();

// ── datas ──
const RE_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;
/** Dias de calendário de `de` até `ate` (AAAA-MM-DD): positivo se `ate` é depois. `null` se algum dos dois não é uma data. */
export function diasEntre(de: string | null | undefined, ate: string | null | undefined): number | null {
  const a = RE_DIA.exec(String(de || '')), b = RE_DIA.exec(String(ate || ''));
  if (!a || !b) return null;
  const ta = Date.UTC(+a[1], +a[2] - 1, +a[3]), tb = Date.UTC(+b[1], +b[2] - 1, +b[3]);
  return Math.round((tb - ta) / 86400000);
}
/** O texto é um dia que existe (31/02 não existe)? */
export function diaExiste(texto: string | null | undefined): boolean {
  const m = RE_DIA.exec(String(texto || ''));
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
export function dataBR(dia: string | null | undefined): string {
  const m = RE_DIA.exec(String(dia || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '—';
}

// ── vigência e faixas de vencimento ──
/** Dias até o fim da vigência (negativo = já venceu). */
export const diasAteOFim = (i: Pick<Instrumento, 'vigencia_fim'>, hoje: string): number | null => diasEntre(hoje, i.vigencia_fim);

export type FaixaDeVencimento = 'vencido' | 'ate30' | 'de31a60' | 'de61a90' | 'mais90';
export const FAIXAS_DE_VENCIMENTO: { id: FaixaDeVencimento; rotulo: string; familia: Familia; ajuda: string }[] = [
  { id: 'vencido', rotulo: 'Vencidos', familia: 'erro', ajuda: 'A vigência acabou e o instrumento continua "em vigor": prorrogue ou encerre.' },
  { id: 'ate30', rotulo: 'Até 30 dias', familia: 'erro', ajuda: 'Vencem nos próximos 30 dias.' },
  { id: 'de31a60', rotulo: '31 a 60 dias', familia: 'atencao', ajuda: 'Vencem entre 31 e 60 dias.' },
  { id: 'de61a90', rotulo: '61 a 90 dias', familia: 'info', ajuda: 'Vencem entre 61 e 90 dias.' },
  { id: 'mais90', rotulo: 'Mais de 90 dias', familia: 'ok', ajuda: 'Vencem daqui a mais de 90 dias.' },
];

/** A faixa de vencimento do instrumento; `null` para o que não está "em vigor" (suspenso e encerrado não entram na conta do que vence). */
export function faixaDeVencimento(i: Pick<Instrumento, 'situacao' | 'vigencia_fim'>, hoje: string): FaixaDeVencimento | null {
  if (i.situacao !== 'em_vigor') return null;
  const d = diasEntre(hoje, i.vigencia_fim);
  if (d === null) return null;
  if (d < 0) return 'vencido';
  if (d <= 30) return 'ate30';
  if (d <= 60) return 'de31a60';
  if (d <= 90) return 'de61a90';
  return 'mais90';
}
export function contarFaixas(lista: Pick<Instrumento, 'situacao' | 'vigencia_fim'>[], hoje: string): Record<FaixaDeVencimento, number> {
  const c: Record<FaixaDeVencimento, number> = { vencido: 0, ate30: 0, de31a60: 0, de61a90: 0, mais90: 0 };
  lista.forEach(i => { const f = faixaDeVencimento(i, hoje); if (f) c[f]++; });
  return c;
}
/** Quantos pedem atenção já: vencidos (ainda "em vigor") e os que vencem em até 30 dias. É o número do selo da aba. */
export function contarVencendo(lista: Pick<Instrumento, 'situacao' | 'vigencia_fim'>[], hoje: string): number {
  const c = contarFaixas(lista, hoje);
  return c.vencido + c.ate30;
}

/** "vence hoje", "vence em 12 dias", "venceu há 3 dias": o texto do selo ao lado da data. */
export function textoDosDias(dias: number | null): string {
  if (dias === null) return 'sem data';
  if (dias === 0) return 'vence hoje';
  if (dias === 1) return 'vence amanhã';
  if (dias > 1) return `vence em ${dias} dias`;
  return dias === -1 ? 'venceu ontem' : `venceu há ${-dias} dias`;
}
/** A cor do selo de vigência: só o que está em vigor pede cor de alerta (vermelho: vencido ou até 30 dias; âmbar: até 60). */
export function familiaDaVigencia(i: Pick<Instrumento, 'situacao' | 'vigencia_fim'>, hoje: string): Familia {
  const f = faixaDeVencimento(i, hoje);
  if (f === 'vencido' || f === 'ate30') return 'erro';
  if (f === 'de31a60') return 'atencao';
  if (f === 'de61a90') return 'info';
  return f === 'mais90' ? 'ok' : 'neutro';
}

// ── o formulário ──
/** Tudo como texto, como a tela digita; `payloadDoFormulario` converte. */
export type FormInstrumento = {
  tipo: string; numero: string; orgao_gerenciador: string; esfera: string; aceita_adesao: boolean; empresa: string;
  data_assinatura: string; vigencia_inicio: string; vigencia_fim: string; prorrogavel: boolean;
  prazo_entrega_dias: string; prazo_entrega_unidade: string; prazo_entrega_regra: string;
  fluxo_entrega: string; destino_cidade: string; destino_uf: string; destino_cep: string;
  limite_adesao_pct: string; limite_adesoes_total_x: string;
  situacao: string; responsavel_nome: string; observacao: string; valor_global: string;
};

export const FORM_VAZIO: FormInstrumento = {
  tipo: '', numero: '', orgao_gerenciador: '', esfera: '', aceita_adesao: false, empresa: '',
  data_assinatura: '', vigencia_inicio: '', vigencia_fim: '', prorrogavel: false,
  prazo_entrega_dias: '', prazo_entrega_unidade: 'corridos', prazo_entrega_regra: '',
  fluxo_entrega: '', destino_cidade: '', destino_uf: '', destino_cep: '',
  limite_adesao_pct: '', limite_adesoes_total_x: '',
  situacao: 'em_vigor', responsavel_nome: '', observacao: '', valor_global: '',
};

const t = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

/** O formulário de um instrumento que já existe. */
export function formDoInstrumento(i: Instrumento): FormInstrumento {
  return {
    tipo: t(i.tipo), numero: t(i.numero), orgao_gerenciador: t(i.orgao_gerenciador), esfera: t(i.esfera), aceita_adesao: !!i.aceita_adesao, empresa: t(i.empresa),
    data_assinatura: t(i.data_assinatura), vigencia_inicio: t(i.vigencia_inicio), vigencia_fim: t(i.vigencia_fim), prorrogavel: !!i.prorrogavel,
    prazo_entrega_dias: t(i.prazo_entrega_dias), prazo_entrega_unidade: t(i.prazo_entrega_unidade) || 'corridos', prazo_entrega_regra: t(i.prazo_entrega_regra),
    fluxo_entrega: t(i.fluxo_entrega), destino_cidade: t(i.destino_cidade), destino_uf: t(i.destino_uf), destino_cep: t(i.destino_cep),
    limite_adesao_pct: t(i.limite_adesao_pct), limite_adesoes_total_x: t(i.limite_adesoes_total_x),
    situacao: t(i.situacao) || 'em_vigor', responsavel_nome: t(i.responsavel_nome), observacao: t(i.observacao), valor_global: t(i.valor_global),
  };
}

/**
 * O formulário de um instrumento NOVO, já com o que a licitação sabe (decisão de 30/11/2026: o instrumento herda da licitação UMA vez e passa a mandar):
 * a empresa que fatura (só se a licitação diz ACN ou Detech: "ACN e Detech" não diz qual, a pessoa escolhe), o tipo (Registro de Preços = ata; Contrato = contrato),
 * o fluxo de entrega e o destino. O prazo da licitação é texto livre ("30 dias após o empenho"), não vira número: vai para a regra do prazo, que é texto.
 * O número do instrumento NÃO vem da licitação (o `numero` dela é o nome do projeto): quem cadastra digita.
 */
export function formDaLicitacao(l: Livre): FormInstrumento {
  const empresa = String(l?.faturamento_empresa || '');
  const tipoObjeto = String(l?.tipo_objeto || '');
  return {
    ...FORM_VAZIO,
    tipo: tipoObjeto === 'Registro de Preços' ? 'ata_srp' : tipoObjeto === 'Contrato' ? 'contrato' : '',
    empresa: empresa === 'ACN' || empresa === 'Detech' ? empresa : '',
    orgao_gerenciador: t(l?.nome_projeto),
    fluxo_entrega: t(l?.fluxo_entrega),
    destino_cidade: t(l?.destino_cidade), destino_uf: t(l?.destino_uf), destino_cep: t(l?.destino_cep),
    prazo_entrega_regra: t(l?.prazo_entrega),
  };
}

/** O que impede de gravar (a primeira coisa, em português); vazio = pode ir ao banco. Espelha LI010 a LI016 do banco. */
export function erroDoFormulario(f: FormInstrumento): string {
  if (f.tipo !== 'ata_srp' && f.tipo !== 'contrato') return 'Diga se é ata de registro de preços ou contrato.';
  if (!f.numero.trim()) return 'O número da ata ou do contrato é obrigatório.';
  if (f.empresa !== 'ACN' && f.empresa !== 'Detech') return 'Diga qual empresa fatura: ACN ou Detech.';
  if (!f.vigencia_fim.trim()) return 'O fim da vigência é obrigatório: é com ele que o sistema avisa o vencimento.';
  if (!diaExiste(f.vigencia_fim)) return 'O fim da vigência não é uma data válida.';
  if (f.vigencia_inicio.trim() && !diaExiste(f.vigencia_inicio)) return 'O início da vigência não é uma data válida.';
  if (f.data_assinatura.trim() && !diaExiste(f.data_assinatura)) return 'A data de assinatura não é uma data válida.';
  const ini = f.vigencia_inicio.trim(), fim = f.vigencia_fim.trim();
  if (ini && fim && fim < ini) return 'O fim da vigência é antes do início.';
  if (f.destino_uf.trim() && !/^[A-Za-z]{2}$/.test(f.destino_uf.trim())) return 'A UF do destino tem duas letras.';
  if (f.prazo_entrega_dias.trim() && !/^\d{1,5}$/.test(f.prazo_entrega_dias.trim())) return 'O prazo de entrega é um número inteiro de dias.';
  for (const [campo, rotulo] of [['limite_adesao_pct', 'O limite de adesão (%)'], ['limite_adesoes_total_x', 'O limite total das adesões (vezes)']] as const) {
    const v = f[campo].trim();
    if (v && !(Number(v) >= 0)) return `${rotulo} não pode ser negativo nem texto.`;
  }
  if (f.valor_global.trim() && !(Number(f.valor_global) >= 0)) return 'O valor global não pode ser negativo.';
  return '';
}

/**
 * O que vai ao banco. `valor_global` só vai se a pessoa vê valores (o banco também ignora): quem não vê não altera o dinheiro nem sabe que ele existe.
 * Campo vazio vai como texto vazio, que o banco grava como "sem valor" (apagar um campo é uma ação válida).
 */
export function payloadDoFormulario(f: FormInstrumento, comValor: boolean, licitacaoId?: string): Record<string, unknown> {
  const p: Record<string, unknown> = {
    tipo: f.tipo, numero: f.numero.trim(), orgao_gerenciador: f.orgao_gerenciador.trim(), esfera: f.esfera, aceita_adesao: f.aceita_adesao && f.tipo === 'ata_srp',
    empresa: f.empresa, data_assinatura: f.data_assinatura.trim(), vigencia_inicio: f.vigencia_inicio.trim(), vigencia_fim: f.vigencia_fim.trim(), prorrogavel: f.prorrogavel,
    prazo_entrega_dias: f.prazo_entrega_dias.trim(), prazo_entrega_unidade: f.prazo_entrega_dias.trim() ? f.prazo_entrega_unidade : '', prazo_entrega_regra: f.prazo_entrega_regra.trim(),
    fluxo_entrega: f.fluxo_entrega, destino_cidade: f.destino_cidade.trim(), destino_uf: f.destino_uf.trim().toUpperCase(), destino_cep: f.destino_cep.trim(),
    limite_adesao_pct: f.limite_adesao_pct.trim(), limite_adesoes_total_x: f.limite_adesoes_total_x.trim(),
    situacao: f.situacao, responsavel_nome: f.responsavel_nome.trim(), observacao: f.observacao.trim(),
  };
  if (comValor) p.valor_global = f.valor_global.trim();
  if (licitacaoId) p.licitacao_id = licitacaoId;
  return p;
}

/** O formulário mudou em relação ao de partida? (para o Esc perguntar antes de perder o que foi digitado) */
export const formMudou = (a: FormInstrumento, b: FormInstrumento): boolean => JSON.stringify(a) !== JSON.stringify(b);

// ── a lista ──
export type FiltrosDosInstrumentos = { faixa: FaixaDeVencimento | 'todas'; tipo: string; empresa: string; situacao: 'ativos' | 'todas' | Instrumento['situacao']; busca: string };
export const FILTROS_PADRAO: FiltrosDosInstrumentos = { faixa: 'todas', tipo: 'todos', empresa: 'todas', situacao: 'ativos', busca: '' };

export type OrdemDosInstrumentos = 'vencimento' | 'numero' | 'orgao' | 'recentes';
export const ORDENS_DOS_INSTRUMENTOS: { valor: OrdemDosInstrumentos; rotulo: string }[] = [
  { valor: 'vencimento', rotulo: 'Vence primeiro' }, { valor: 'recentes', rotulo: 'Cadastrados há menos tempo' },
  { valor: 'numero', rotulo: 'Número' }, { valor: 'orgao', rotulo: 'Órgão' },
];

const semAcento = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** O texto que a busca percorre: número, órgão, responsável, destino e o nome e o órgão da licitação de origem. */
export function textoDeBusca(i: Instrumento, licitacao?: { numero?: string; nome_projeto?: string; orgao?: string } | null): string {
  return semAcento([i.numero, i.orgao_gerenciador, i.responsavel_nome, i.destino_cidade, i.destino_uf, licitacao?.numero, licitacao?.nome_projeto, licitacao?.orgao, rotuloDoTipo(i.tipo)].filter(Boolean).join(' '));
}

export function filtrarInstrumentos(lista: Instrumento[], f: FiltrosDosInstrumentos, hoje: string, licitacoesPorId: Record<string, Livre>): Instrumento[] {
  const termos = semAcento(f.busca).split(/\s+/).filter(Boolean);
  return lista.filter(i => {
    if (f.faixa !== 'todas' && faixaDeVencimento(i, hoje) !== f.faixa) return false;
    if (f.tipo !== 'todos' && i.tipo !== f.tipo) return false;
    if (f.empresa !== 'todas' && i.empresa !== f.empresa) return false;
    if (f.situacao === 'ativos' ? i.situacao === 'encerrado' : f.situacao !== 'todas' && i.situacao !== f.situacao) return false;
    if (termos.length) { const texto = textoDeBusca(i, licitacoesPorId[i.licitacao_id]); if (!termos.every(x => texto.includes(x))) return false; }
    return true;
  });
}

export function ordenarInstrumentos(lista: Instrumento[], ordem: OrdemDosInstrumentos): Instrumento[] {
  const copia = [...lista];
  const porTexto = (a: string | null, b: string | null) => String(a || '').localeCompare(String(b || ''), 'pt-BR', { numeric: true });
  if (ordem === 'numero') return copia.sort((a, b) => porTexto(a.numero, b.numero));
  if (ordem === 'orgao') return copia.sort((a, b) => porTexto(a.orgao_gerenciador, b.orgao_gerenciador) || porTexto(a.numero, b.numero));
  if (ordem === 'recentes') return copia.sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
  // quem vence primeiro vem primeiro; o que não está em vigor (suspenso, encerrado) vai para o fim, e dentro dele também por data
  return copia.sort((a, b) => (a.situacao === 'em_vigor' ? 0 : 1) - (b.situacao === 'em_vigor' ? 0 : 1) || String(a.vigencia_fim).localeCompare(String(b.vigencia_fim)));
}

/**
 * A fila "A cadastrar": as licitações Vencidas que ainda não têm nenhum instrumento (as 25 de 30/11/2026 começam aqui). Finalizada não entra na fila (já foi
 * encerrada pelo setor), mas pode ter instrumento cadastrado pela janela da licitação, e o banco aceita.
 */
export function licitacoesACadastrar<L extends Pick<Licitacao, 'id' | 'status' | 'atualizado_em'>>(licitacoes: L[], instrumentos: Pick<Instrumento, 'licitacao_id'>[]): L[] {
  const comInstrumento = new Set(instrumentos.map(i => i.licitacao_id));
  return licitacoes.filter(l => l.status === 'Vencida' && !comInstrumento.has(l.id))
    .sort((a, b) => String(b.atualizado_em || '').localeCompare(String(a.atualizado_em || '')));
}

/** Os instrumentos de uma licitação (para a janela dela e para o bloqueio de voltar fase e excluir). */
export const instrumentosDaLicitacao = (instrumentos: Instrumento[], licitacaoId: string): Instrumento[] => instrumentos.filter(i => i.licitacao_id === licitacaoId);

/** Por que a licitação não volta de fase nem se exclui: tem ata ou contrato cadastrado. Vazio = pode. */
export function motivoQueTravaALicitacao(qtd: number): string {
  if (qtd <= 0) return '';
  return `Esta licitação tem ${qtd === 1 ? '1 ata ou contrato cadastrado' : `${qtd} atas ou contratos cadastrados`}. Ela não volta de fase nem é excluída: o instrumento nasceu do resultado dela. Para corrigir, encerre o instrumento ou peça ao Admin.`;
}

/** O dinheiro em reais, para a tela. */
export const fmtReais = (n: number | null | undefined): string => (n === null || n === undefined || !isFinite(Number(n)) ? '—' : Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));

/** A frase do prazo de entrega ("180 dias corridos · a regra do edital"), ou "—". */
export function textoDoPrazoDeEntrega(i: Pick<Instrumento, 'prazo_entrega_dias' | 'prazo_entrega_unidade' | 'prazo_entrega_regra'>): string {
  const dias = i.prazo_entrega_dias !== null && i.prazo_entrega_dias !== undefined ? `${i.prazo_entrega_dias} ${i.prazo_entrega_dias === 1 ? 'dia' : 'dias'} ${i.prazo_entrega_unidade === 'uteis' ? 'úteis' : 'corridos'}` : '';
  return [dias, String(i.prazo_entrega_regra || '').trim()].filter(Boolean).join(' · ') || '—';
}

/** O número digitado no campo (limites) para mostrar sem casas inúteis: "30,00" vira "30". */
export const numeroLimpo = (n: number | string | null | undefined): string => (n === null || n === undefined || n === '' ? '—' : String(Number(n)).replace('.', ','));

/**
 * A frase de uma entrada do histórico do instrumento ("cadastrou o instrumento", "alterou: prazo de entrega", "registrou o empenho 2026NE000001 (2 itens)").
 * Os fatos dos itens e dos empenhos (L3a) já vêm do banco como frase em `texto`; os dados da ata vêm como lista de campos e, se mudou, a situação de antes e a de depois.
 */
export function textoDaEntradaDoHistorico(h: EntradaDoHistorico): string {
  if (h.texto) return h.texto;
  if (h.acao === 'criado') return 'cadastrou o instrumento';
  const campos = `alterou: ${(h.campos || []).join(', ') || 'dados'}`;
  return h.situacao_de && h.situacao_para && h.situacao_de !== h.situacao_para ? `${campos} (situação: ${rotuloDaSituacao(h.situacao_de)} → ${rotuloDaSituacao(h.situacao_para)})` : campos;
}
