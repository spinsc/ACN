// Os AVISOS das atas e dos contratos (L5, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md): as regras puras da configuração "Quando o sistema avisa".
// Quatro avisos chegam ao painel Avisos (botão Avisos do topo), todos por uma rotina do banco que roda de segunda a sexta às 8h: o fim da VIGÊNCIA de uma ata ou contrato (em etapas: 60, 30 e 7 dias antes),
// a data limite de ENTREGA de um empenho que ainda deve item (15 e 5 dias antes), a ata ou o contrato em vigor que está perto do fim SEM NENHUM empenho e a nota fiscal com o PAGAMENTO atrasado (um aviso por ata).
// Decisões do usuário em 01/12/2026: os quatro entram, a vigência avisa 60, 30 e 7 dias antes e os dias são editáveis pela tela (sem mexer em código). Quem ajusta: o Admin e o Gerente de Licitações
// (o banco confere o perfil de verdade; a tela só esconde o botão de quem não pode). Suposições minhas, a confirmar com a gerente (as perguntas 9 a 12 seguem sem resposta): os dias de partida, 15 dias de
// aviso depois da data, "sem empenho" a partir de 60 dias do fim e "pagamento atrasado" a partir do dia seguinte ao previsto.
// Aqui só mora o que não depende da tela nem do banco: ler os dias que a pessoa digita ("60, 30 e 7"), conferir (as MESMAS frases do banco, LC010 a LC013, para a tela dizer o erro antes de gravar),
// montar só o que mudou e escrever o resumo. O aviso nunca leva valor em reais (ele chega a quem não vê valores).

/** Quanto cada aviso antecipa e se está ligado, como o banco devolve (`licitacao_alertas_config_ler`). */
export type DadosDosAvisos = {
  vigencia_ativo: boolean;
  /** Quantos dias antes do fim da vigência cada aviso chega (de 1 a 4 números, em ordem decrescente). */
  vigencia_dias: number[];
  entrega_ativo: boolean;
  /** Quantos dias antes da data limite do empenho cada aviso chega. */
  entrega_dias: number[];
  /** Por quantos dias a vigência, a entrega e a ata sem empenho seguem avisando DEPOIS da data. */
  dias_apos: number;
  sem_empenho_ativo: boolean;
  /** A partir de quantos dias antes do fim avisa "vence sem nenhum empenho". */
  sem_empenho_dias: number;
  pagamento_ativo: boolean;
  /** Só avisa o pagamento depois de tantos dias do previsto (0 = no dia seguinte). */
  pagamento_tolerancia_dias: number;
};
export type ConfigDosAvisos = DadosDosAvisos & { atualizado_por_nome: string | null; atualizado_em: string };

/** Os limites do banco (a tabela e as funções os conferem de novo): a tela só os repete para dizer o erro antes de gravar. */
export const LIMITES_DOS_AVISOS = {
  maximoDeDias: 4,
  diasDaVigencia: 365,
  diasDaEntrega: 180,
  diasApos: { minimo: 0, maximo: 60 },
  diasSemEmpenho: { minimo: 1, maximo: 365 },
  tolerancia: { minimo: 0, maximo: 60 },
} as const;

/** Os dias com que a configuração nasceu (e o botão "Voltar aos padrões" os recoloca no formulário). */
export const PADRAO_DOS_AVISOS: DadosDosAvisos = {
  vigencia_ativo: true, vigencia_dias: [60, 30, 7],
  entrega_ativo: true, entrega_dias: [15, 5],
  dias_apos: 15,
  sem_empenho_ativo: true, sem_empenho_dias: 60,
  pagamento_ativo: true, pagamento_tolerancia_dias: 0,
};

const inteiro = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) ? v : null);
function listaDeDias(v: unknown): number[] | null {
  if (!Array.isArray(v) || !v.length) return null;
  const l = v.map(inteiro);
  return l.every((n): n is number => n !== null) ? l : null;
}

/**
 * A configuração como o banco a devolve (`config` de `licitacao_alertas_config_ler` e `_gravar`). Resposta que não tem o formato esperado (um dia que não é número, uma caixa que não é verdadeiro ou falso,
 * a lista de dias vazia) vale como leitura incompleta (`null`), nunca como "tudo desligado". Fica aqui, e não em `ContratosAvisosDados.ts`, porque é regra pura e o teste a lê sem abrir o banco.
 */
export function normalizarConfigDosAvisos(x: unknown): ConfigDosAvisos | null {
  const o = (x ?? null) as Record<string, unknown> | null;
  if (!o) return null;
  const vigenciaDias = listaDeDias(o.vigencia_dias);
  const entregaDias = listaDeDias(o.entrega_dias);
  const diasApos = inteiro(o.dias_apos);
  const semEmpenhoDias = inteiro(o.sem_empenho_dias);
  const tolerancia = inteiro(o.pagamento_tolerancia_dias);
  if (!vigenciaDias || !entregaDias || diasApos === null || semEmpenhoDias === null || tolerancia === null) return null;
  if (typeof o.vigencia_ativo !== 'boolean' || typeof o.entrega_ativo !== 'boolean' || typeof o.sem_empenho_ativo !== 'boolean' || typeof o.pagamento_ativo !== 'boolean') return null;
  return {
    vigencia_ativo: o.vigencia_ativo, vigencia_dias: [...vigenciaDias].sort((a, b) => b - a),
    entrega_ativo: o.entrega_ativo, entrega_dias: [...entregaDias].sort((a, b) => b - a),
    dias_apos: diasApos,
    sem_empenho_ativo: o.sem_empenho_ativo, sem_empenho_dias: semEmpenhoDias,
    pagamento_ativo: o.pagamento_ativo, pagamento_tolerancia_dias: tolerancia,
    atualizado_por_nome: typeof o.atualizado_por_nome === 'string' && o.atualizado_por_nome ? o.atualizado_por_nome : null,
    atualizado_em: String(o.atualizado_em ?? ''),
  };
}

/** Quem recebe os avisos e onde eles aparecem (o texto fixo do cartão e da janela). */
export const QUEM_RECEBE_OS_AVISOS = 'Os avisos vão ao perfil Licitações, ao Gerente de Licitações e ao responsável pela ata ou pelo contrato, no painel Avisos (botão Avisos do topo), de segunda a sexta às 8h. '
  + 'Eles não mostram valores em reais. O aviso some quando alguém marca "Já cuidei" ou quando o motivo deixa de existir (a ata foi encerrada, o empenho foi entregue, a nota foi paga).';

const RE_NUMERO = /^\d{1,3}$/;
const dia = (n: number): string => (n === 1 ? 'dia' : 'dias');

/** "60, 30 e 7": os dias em ordem decrescente, do jeito que se fala. */
export function diasParaTexto(dias: number[]): string {
  const l = [...dias].sort((a, b) => b - a).map(String);
  return l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`;
}

/**
 * Lê o que a pessoa digitou ("60, 30 e 7", "60 30 7", "60; 30; 7" ou "60 dias, 30 dias") e devolve os dias em ordem decrescente. As conferências e as frases são as do banco (LC010 a LC012):
 * de 1 a 4 números inteiros, entre 1 e o máximo, sem repetir. `rotulo` é o nome do aviso na frase ("vigência", "entrega").
 */
export function lerDiasDoAviso(texto: string, maximo: number, rotulo: string): { dias: number[]; erro: string } {
  const pedacos = String(texto ?? '').toLowerCase().replace(/\bdias?\b/g, ' ').replace(/\be\b/g, ' ').split(/[\s,;]+/).filter(Boolean);
  if (!pedacos.length) return { dias: [], erro: `Diga pelo menos um dia para o aviso de ${rotulo} (por exemplo, 60, 30 e 7).` };
  if (pedacos.length > LIMITES_DOS_AVISOS.maximoDeDias) return { dias: [], erro: `Use no máximo ${LIMITES_DOS_AVISOS.maximoDeDias} dias para o aviso de ${rotulo}.` };
  const dias: number[] = [];
  for (const p of pedacos) {
    if (!RE_NUMERO.test(p)) return { dias: [], erro: `Os dias do aviso de ${rotulo} são números inteiros (por exemplo, 60, 30 e 7).` };
    const n = Number(p);
    if (n < 1 || n > maximo) return { dias: [], erro: `Os dias do aviso de ${rotulo} ficam entre 1 e ${maximo}.` };
    if (dias.includes(n)) return { dias: [], erro: `O dia ${n} está repetido no aviso de ${rotulo}.` };
    dias.push(n);
  }
  return { dias: dias.sort((a, b) => b - a), erro: '' };
}

/** Um número inteiro avulso (dias depois da data, dias do "sem empenho", tolerância do pagamento): a mesma conferência e a mesma frase do banco (LC011). */
export function lerInteiroDoAviso(texto: string, minimo: number, maximo: number, rotulo: string): { valor: number | null; erro: string } {
  const t = String(texto ?? '').toLowerCase().replace(/\bdias?\b/g, ' ').trim();
  if (!RE_NUMERO.test(t) || Number(t) < minimo || Number(t) > maximo) return { valor: null, erro: `${rotulo} tem de ser um número inteiro entre ${minimo} e ${maximo}.` };
  return { valor: Number(t), erro: '' };
}

// os nomes que o banco usa nas frases de erro: a tela diz o mesmo que ele diria
const ROTULO_DIAS_APOS = 'A quantidade de dias de aviso depois da data';
const ROTULO_SEM_EMPENHO = 'A quantidade de dias do aviso de ata sem empenho';
const ROTULO_TOLERANCIA = 'A tolerância do aviso de pagamento atrasado (em dias)';

/** O formulário: os dias e os números ficam como TEXTO enquanto a pessoa digita; as caixas de ligar e desligar são verdadeiro ou falso. */
export type FormDosAvisos = {
  vigencia_ativo: boolean; vigencia_dias: string;
  entrega_ativo: boolean; entrega_dias: string;
  dias_apos: string;
  sem_empenho_ativo: boolean; sem_empenho_dias: string;
  pagamento_ativo: boolean; pagamento_tolerancia_dias: string;
};

export function formDosAvisos(c: DadosDosAvisos): FormDosAvisos {
  return {
    vigencia_ativo: c.vigencia_ativo, vigencia_dias: diasParaTexto(c.vigencia_dias),
    entrega_ativo: c.entrega_ativo, entrega_dias: diasParaTexto(c.entrega_dias),
    dias_apos: String(c.dias_apos),
    sem_empenho_ativo: c.sem_empenho_ativo, sem_empenho_dias: String(c.sem_empenho_dias),
    pagamento_ativo: c.pagamento_ativo, pagamento_tolerancia_dias: String(c.pagamento_tolerancia_dias),
  };
}

/** A primeira frase de erro do formulário (vazia = pode gravar). Vale também para um aviso desligado: o banco confere tudo o que vai, e os dias ficam prontos para quando ele for religado. */
export function erroDoFormDosAvisos(f: FormDosAvisos): string {
  return lerDiasDoAviso(f.vigencia_dias, LIMITES_DOS_AVISOS.diasDaVigencia, 'vigência').erro
    || lerDiasDoAviso(f.entrega_dias, LIMITES_DOS_AVISOS.diasDaEntrega, 'entrega').erro
    || lerInteiroDoAviso(f.dias_apos, LIMITES_DOS_AVISOS.diasApos.minimo, LIMITES_DOS_AVISOS.diasApos.maximo, ROTULO_DIAS_APOS).erro
    || lerInteiroDoAviso(f.sem_empenho_dias, LIMITES_DOS_AVISOS.diasSemEmpenho.minimo, LIMITES_DOS_AVISOS.diasSemEmpenho.maximo, ROTULO_SEM_EMPENHO).erro
    || lerInteiroDoAviso(f.pagamento_tolerancia_dias, LIMITES_DOS_AVISOS.tolerancia.minimo, LIMITES_DOS_AVISOS.tolerancia.maximo, ROTULO_TOLERANCIA).erro;
}

function mesmosDias(a: number[], b: number[]): boolean {
  const x = [...a].sort((p, q) => q - p);
  const y = [...b].sort((p, q) => q - p);
  return x.length === y.length && x.every((n, i) => n === y[i]);
}

/**
 * Só o que MUDOU em relação ao que a tela leu (o banco só mexe nas chaves que vêm, e a gravação sem mudança nem toca o carimbo). Pressupõe o formulário sem erro (`erroDoFormDosAvisos` vazio):
 * com erro, o dia ou o número ilegível vai como lista vazia ou nulo, e o banco recusa.
 */
export function payloadDosAvisos(f: FormDosAvisos, original: DadosDosAvisos): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  const vd = lerDiasDoAviso(f.vigencia_dias, LIMITES_DOS_AVISOS.diasDaVigencia, 'vigência').dias;
  const ed = lerDiasDoAviso(f.entrega_dias, LIMITES_DOS_AVISOS.diasDaEntrega, 'entrega').dias;
  const da = lerInteiroDoAviso(f.dias_apos, LIMITES_DOS_AVISOS.diasApos.minimo, LIMITES_DOS_AVISOS.diasApos.maximo, ROTULO_DIAS_APOS).valor;
  const se = lerInteiroDoAviso(f.sem_empenho_dias, LIMITES_DOS_AVISOS.diasSemEmpenho.minimo, LIMITES_DOS_AVISOS.diasSemEmpenho.maximo, ROTULO_SEM_EMPENHO).valor;
  const pt = lerInteiroDoAviso(f.pagamento_tolerancia_dias, LIMITES_DOS_AVISOS.tolerancia.minimo, LIMITES_DOS_AVISOS.tolerancia.maximo, ROTULO_TOLERANCIA).valor;
  if (f.vigencia_ativo !== original.vigencia_ativo) p.vigencia_ativo = f.vigencia_ativo;
  if (!mesmosDias(vd, original.vigencia_dias)) p.vigencia_dias = vd;
  if (f.entrega_ativo !== original.entrega_ativo) p.entrega_ativo = f.entrega_ativo;
  if (!mesmosDias(ed, original.entrega_dias)) p.entrega_dias = ed;
  if (da !== original.dias_apos) p.dias_apos = da;
  if (f.sem_empenho_ativo !== original.sem_empenho_ativo) p.sem_empenho_ativo = f.sem_empenho_ativo;
  if (se !== original.sem_empenho_dias) p.sem_empenho_dias = se;
  if (f.pagamento_ativo !== original.pagamento_ativo) p.pagamento_ativo = f.pagamento_ativo;
  if (pt !== original.pagamento_tolerancia_dias) p.pagamento_tolerancia_dias = pt;
  return p;
}

/** O formulário mexido em relação ao que a janela abriu (para a pergunta antes de fechar): compara o texto, então "60,30,7" no lugar de "60, 30 e 7" já conta como mexido. */
export function formDosAvisosMudou(f: FormDosAvisos, inicial: FormDosAvisos): boolean {
  return (Object.keys(inicial) as (keyof FormDosAvisos)[]).some(k => f[k] !== inicial[k]);
}

/** Os mesmos valores dos padrões (o botão "Voltar aos padrões" some quando o formulário já está nos padrões). */
export function formEstaNosPadroes(f: FormDosAvisos): boolean {
  const p = formDosAvisos(PADRAO_DOS_AVISOS);
  return (Object.keys(p) as (keyof FormDosAvisos)[]).every(k => f[k] === p[k]);
}

/** Qual botão a faixa vermelha oferece depois de uma recusa: LC002 = outra pessoa ajustou antes ("Ler os dados de novo", a janela fica aberta com o digitado). */
export function modoDeReleituraDosAvisos(codigo: string | undefined, reler: boolean | undefined): '' | 'atualizar' {
  return codigo === 'LC002' || reler ? 'atualizar' : '';
}

export type LinhaDoResumoDosAvisos = { id: 'vigencia' | 'entrega' | 'sem_empenho' | 'pagamento'; titulo: string; ativo: boolean; texto: string };

const antesDe = (dias: number[]): string => `${diasParaTexto(dias)} ${dias.length === 1 && dias[0] === 1 ? 'dia' : 'dias'} antes`;
const depoisDe = (n: number, de: string): string => (n > 0 ? ` e continua por mais ${n} ${dia(n)} depois ${de}` : ` (não avisa depois ${de})`);
const DESLIGADO = 'Desligado: este aviso não é enviado.';

/** As quatro linhas do cartão "Quando o sistema avisa": o que cada aviso faz com os dias de agora (ou que está desligado). */
export function resumoDosAvisos(c: DadosDosAvisos): LinhaDoResumoDosAvisos[] {
  return [
    {
      id: 'vigencia', titulo: 'Fim da vigência', ativo: c.vigencia_ativo,
      texto: c.vigencia_ativo ? `Avisa ${antesDe(c.vigencia_dias)} do fim da vigência${depoisDe(c.dias_apos, 'do fim')}. Cada etapa tem o seu "Já cuidei".` : DESLIGADO,
    },
    {
      id: 'entrega', titulo: 'Entrega dos empenhos', ativo: c.entrega_ativo,
      texto: c.entrega_ativo ? `Avisa ${antesDe(c.entrega_dias)} da data limite de cada empenho que ainda deve item${depoisDe(c.dias_apos, 'dela')}.` : DESLIGADO,
    },
    {
      id: 'sem_empenho', titulo: 'Sem nenhum empenho', ativo: c.sem_empenho_ativo,
      texto: c.sem_empenho_ativo ? `Avisa quando a ata ou o contrato em vigor chega a ${c.sem_empenho_dias} ${dia(c.sem_empenho_dias)} do fim sem nenhum empenho registrado${depoisDe(c.dias_apos, 'do fim')}.` : DESLIGADO,
    },
    {
      id: 'pagamento', titulo: 'Pagamento atrasado', ativo: c.pagamento_ativo,
      texto: c.pagamento_ativo
        ? `Avisa quando uma nota fiscal fica sem pagamento depois do dia previsto (${c.pagamento_tolerancia_dias > 0 ? `com ${c.pagamento_tolerancia_dias} ${dia(c.pagamento_tolerancia_dias)} de tolerância` : 'a partir do dia seguinte'}), num aviso só por ata ou contrato.`
        : DESLIGADO,
    },
  ];
}
