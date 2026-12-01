// Os aditivos da ata ou do contrato (L4a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): as regras, todas puras (sem banco e sem tela).
// Dois tipos, escolha do usuário em 30/11/2026: PRAZO (a prorrogação: troca o fim da vigência) e QUANTIDADE (acréscimo ou supressão por item). O aditivo de quantidade MEXE na quantidade
// registrada do item, então o saldo, o limite do empenho e as entregas da L3 seguem valendo sem mudar uma linha; o registro do aditivo guarda o antes e o depois de cada item.
// O reajuste de preço fica para depois (a pergunta 8 da gerente só foi respondida em parte); a prorrogação NUNCA passa o instrumento a "Finalizada" sozinha (resposta 7).
// As regras de gravação repetem as das funções do banco `licitacao_aditivo_gravar` (códigos LA010 a LA039) e `licitacao_aditivo_cancelar` (LA040 a LA045): o banco não confia na tela,
// e a tela avisa antes de ir ao banco. O que a tela mostra (saldo, quantidade de agora) é conta de leitura e pode estar velho; quem decide é o banco, na hora de gravar.
// Nada se apaga: o aditivo errado se cancela, com motivo, e o efeito dele se desfaz. Só o ÚLTIMO aditivo de prazo ativo se cancela (cada um parte da vigência do anterior).
// Datas sempre como texto AAAA-MM-DD (nunca `new Date(texto)` para o dia: devolve o dia de Londres).
import { dataBR, diaExiste, type Instrumento } from './ContratosAtas';
import { deMilesimos, emMilesimos, lerQuantidade, nomeDoItem, qtdBR, rotuloDoItem, type ContaDoItem, type ItemDoInstrumento } from './ContratosItens';

// ── os tipos (o que as leituras do banco devolvem, já com os números como número) ──
export type TipoDeAditivo = 'prazo' | 'quantidade';
export type SituacaoDoAditivo = 'ativo' | 'cancelado';
export type EntradaDoHistoricoDoAditivo = { em: string; por: string; acao: 'criado' | 'editado' | 'cancelado'; campos?: string[]; motivo?: string };
/** Uma linha de aditivo de quantidade: o que se acrescentou (+) ou suprimiu (−) de UM item, com a quantidade registrada de antes e a de depois. Sem dinheiro. */
export type LinhaDoAditivo = { id: string; aditivo_id: string; item_id: string; variacao: number; quantidade_antes: number; quantidade_depois: number; criado_em: string };
export type Aditivo = {
  id: string; instrumento_id: string;
  /** 1, 2, 3… dentro da ata ou do contrato (para a conversa: "o aditivo 2"); nunca se reaproveita, nem o do aditivo cancelado. */
  numero: number;
  tipo: TipoDeAditivo;
  /** Como o papel se chama ("1º Termo Aditivo"); opcional. */
  identificacao: string | null; data_assinatura: string | null; observacao: string | null;
  /** Só no aditivo de prazo: o fim da vigência que valia antes e o que passou a valer. */
  vigencia_fim_anterior: string | null; vigencia_fim_nova: string | null;
  situacao: SituacaoDoAditivo; motivo_cancelamento: string | null; cancelado_em: string | null; cancelado_por_nome: string | null;
  historico: EntradaDoHistoricoDoAditivo[] | null;
  criado_por_nome: string | null; criado_em: string; atualizado_por_nome: string | null; atualizado_em: string;
  /** Só no aditivo de quantidade; vazia no de prazo. */
  linhas: LinhaDoAditivo[];
};
/** O que a pessoa precisa ver depois que o banco gravou: o aditivo de prazo numa ata "não prorrogável" e o acréscimo numa ata de registro de preços (avisam e não impedem). */
export type AvisoDoAditivo = { codigo: string; texto: string };

const t = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

export const TIPOS_DE_ADITIVO: { valor: TipoDeAditivo; rotulo: string; ajuda: string }[] = [
  { valor: 'prazo', rotulo: 'Prazo (prorrogação)', ajuda: 'Muda o fim da vigência da ata ou do contrato.' },
  { valor: 'quantidade', rotulo: 'Quantidade (acréscimo ou supressão)', ajuda: 'Aumenta ou diminui a quantidade registrada de itens. O saldo passa a valer sobre a quantidade nova.' },
];
export const rotuloDoTipoDeAditivo = (x: string | null | undefined): string => TIPOS_DE_ADITIVO.find(a => a.valor === x)?.rotulo ?? '—';
export const rotuloCurtoDoTipoDeAditivo = (x: string | null | undefined): string => (x === 'prazo' ? 'Prazo' : x === 'quantidade' ? 'Quantidade' : '—');
/** "Aditivo 2" ou `Aditivo 2 "2º Termo Aditivo"`: como a equipe fala do aditivo (o banco escreve do mesmo jeito no histórico da ata). */
export const nomeDoAditivo = (a: Pick<Aditivo, 'numero' | 'identificacao'>): string => `Aditivo ${a.numero}${a.identificacao ? ` "${a.identificacao}"` : ''}`;

// ── os aditivos da ata, juntos ──
/** O mais novo primeiro: é o que a equipe procura (e o único que se cancela, no caso do prazo). */
export const ordenarAditivos = (lista: Aditivo[]): Aditivo[] => [...lista].sort((a, b) => b.numero - a.numero);
export const aditivosAtivos = (lista: Aditivo[]): Aditivo[] => lista.filter(a => a.situacao === 'ativo');

/** O aditivo de prazo ATIVO de maior número: o fim da vigência da ata é o dele, e só ele pode ser cancelado (LA042). `null` se não há. */
export function ultimoAditivoDePrazo(lista: Pick<Aditivo, 'tipo' | 'situacao' | 'numero'>[]): number | null {
  let maior: number | null = null;
  for (const a of lista) if (a.tipo === 'prazo' && a.situacao === 'ativo' && (maior === null || a.numero > maior)) maior = a.numero;
  return maior;
}

export type ResumoDosAditivos = {
  ativos: number; cancelados: number;
  /** As prorrogações em vigor (aditivos de prazo ativos). */
  prorrogacoes: number; deQuantidade: number;
  /** O fim da vigência de ANTES da primeira prorrogação ativa (o que o edital ou o contrato dizia); `null` se a ata nunca foi prorrogada. */
  vigenciaOriginal: string | null;
};
export function resumoDosAditivos(lista: Pick<Aditivo, 'tipo' | 'situacao' | 'numero' | 'vigencia_fim_anterior'>[]): ResumoDosAditivos {
  const r: ResumoDosAditivos = { ativos: 0, cancelados: 0, prorrogacoes: 0, deQuantidade: 0, vigenciaOriginal: null };
  let menor: number | null = null;
  for (const a of lista) {
    if (a.situacao === 'cancelado') { r.cancelados++; continue; }
    r.ativos++;
    if (a.tipo === 'quantidade') r.deQuantidade++;
    else {
      r.prorrogacoes++;
      if (menor === null || a.numero < menor) { menor = a.numero; r.vigenciaOriginal = a.vigencia_fim_anterior; }
    }
  }
  return r;
}
/** "2 prorrogações · 1 de quantidade" / "Nenhum aditivo". */
export function textoDoResumoDeAditivos(r: ResumoDosAditivos): string {
  if (r.ativos <= 0) return 'Nenhum aditivo';
  const partes: string[] = [];
  if (r.prorrogacoes) partes.push(`${r.prorrogacoes} ${r.prorrogacoes === 1 ? 'prorrogação' : 'prorrogações'}`);
  if (r.deQuantidade) partes.push(`${r.deQuantidade} de quantidade`);
  return partes.join(' · ');
}

// ── o fim da vigência: com aditivo de prazo ativo ele vem dos aditivos ──
/**
 * Com aditivo de prazo ATIVO o fim da vigência da ata vem dos aditivos e não se edita à mão (LI023 do banco): para mudar, registra-se outro aditivo ou cancela-se o último.
 * Sem aditivo de prazo ativo o campo segue livre, como na L2. `texto` é a frase que a janela de edição mostra ao lado do campo travado.
 */
export function travaDaVigencia(aditivos: Pick<Aditivo, 'tipo' | 'situacao'>[], vigenciaFim: string): { travada: boolean; texto: string } {
  if (!aditivos.some(a => a.tipo === 'prazo' && a.situacao === 'ativo')) return { travada: false, texto: '' };
  return { travada: true, texto: `O fim da vigência vem dos aditivos de prazo (hoje vai até ${dataBR(vigenciaFim)}). Para mudar, registre um novo aditivo ou cancele o último.` };
}

/** O banco só recusa aditivo novo na ata ou contrato ENCERRADO (LA011); suspenso e em vigor recebem. Vazio = pode. */
export function motivoQueNaoRegistraAditivo(i: Pick<Instrumento, 'situacao'>): string {
  return i.situacao === 'encerrado' ? 'Esta ata ou contrato está encerrado. Mude a situação para "em vigor" antes de registrar um aditivo.' : '';
}

// ── datas ──
const RE_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;
/**
 * `meses` meses depois do dia, como o Postgres soma (`date + interval 'N months'`): quem está no dia 31 e cai num mês mais curto vai para o último dia dele. Vazio se o texto não é um dia.
 * Serve à sugestão "mais 12 meses" ao lado do campo e ao limite de 10 anos do banco (LA021).
 */
export function somarMeses(dia: string, meses: number): string {
  const m = RE_DIA.exec(String(dia || ''));
  if (!m || !Number.isInteger(meses) || !diaExiste(dia)) return '';
  const total = +m[1] * 12 + (+m[2] - 1) + meses;
  const ano = Math.floor(total / 12), mes = total - ano * 12;
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  return `${String(ano).padStart(4, '0')}-${String(mes + 1).padStart(2, '0')}-${String(Math.min(+m[3], ultimo)).padStart(2, '0')}`;
}

// ── o que os aditivos de quantidade fizeram em cada item ──
export type AditivosDoItem = {
  /** A soma de todos os aditivos ATIVOS do item (acréscimos − supressões). */
  variacao: number;
  /** Quantos aditivos ativos mexeram no item. */
  quantos: number;
};
/** Por item (código do item), o que os aditivos de quantidade ATIVOS fizeram: o cancelado não conta (o efeito dele já foi desfeito). Somado em milésimos inteiros. */
export function aditivosPorItem(aditivos: Pick<Aditivo, 'tipo' | 'situacao' | 'linhas'>[]): Record<string, AditivosDoItem> {
  const soma: Record<string, { m: number; quantos: number }> = {};
  for (const a of aditivos) {
    if (a.tipo !== 'quantidade' || a.situacao !== 'ativo') continue;
    for (const l of a.linhas) {
      const s = soma[l.item_id] || (soma[l.item_id] = { m: 0, quantos: 0 });
      s.m += emMilesimos(l.variacao); s.quantos++;
    }
  }
  const saida: Record<string, AditivosDoItem> = {};
  for (const id of Object.keys(soma)) saida[id] = { variacao: deMilesimos(soma[id].m), quantos: soma[id].quantos };
  return saida;
}
/** A quantidade que o item tinha antes dos aditivos ativos (a do edital, se ninguém a editou à mão): a registrada de agora menos a variação líquida deles. */
export const quantidadeAntesDosAditivos = (registrada: number, variacao: number): number => deMilesimos(emMilesimos(registrada) - emMilesimos(variacao));
/** "+5" ou "-3": a variação com sinal, no mesmo jeito que o banco escreve no histórico da ata (hífen comum, sem unidade). */
export const variacaoEmTexto = (v: number): string => `${v > 0 ? '+' : v < 0 ? '-' : ''}${qtdBR(Math.abs(v))}`;
/** "edital 10 · aditivos +5" (ou "-3"): a frase curta que a aba Itens e saldo põe embaixo da quantidade registrada. Vazia se nenhum aditivo ativo mexeu no item. */
export function textoDosAditivosDoItem(registrada: number, d: AditivosDoItem | undefined): string {
  if (!d || d.quantos <= 0 || emMilesimos(d.variacao) === 0) return '';
  return `edital ${qtdBR(quantidadeAntesDosAditivos(registrada, d.variacao))} · aditivos ${variacaoEmTexto(d.variacao)}`;
}

/** Os itens que podem receber aditivo de quantidade (o retirado da lista não recebe: LA032), na ordem da ata. */
export const itensDeAditivo = (itens: ItemDoInstrumento[]): ItemDoInstrumento[] =>
  itens.filter(i => i.situacao === 'ativo').sort((a, b) => a.ordem - b.ordem || rotuloDoItem(a).localeCompare(rotuloDoItem(b), 'pt-BR', { numeric: true }));

// ── o formulário de aditivo novo ──
export type SentidoDaVariacao = 'acrescimo' | 'supressao';
export const SENTIDOS_DA_VARIACAO: { valor: SentidoDaVariacao; rotulo: string }[] = [{ valor: 'acrescimo', rotulo: 'Acrescentar' }, { valor: 'supressao', rotulo: 'Suprimir' }];
/** O que se digita para um item: quanto e em que sentido. A linha sem quantidade não entra no aditivo. */
export type LinhaDoFormAditivo = { sentido: SentidoDaVariacao; quantidade: string };
/** Tudo como texto, como a tela digita; `payloadDoAditivo` converte. */
export type FormAditivo = {
  tipo: '' | TipoDeAditivo; identificacao: string; data_assinatura: string; observacao: string;
  /** Só no de prazo. */
  vigencia_fim_nova: string;
  /** Só no de quantidade: o código do item → o que se digitou para ele. */
  itens: Record<string, LinhaDoFormAditivo>;
};
export const formDoNovoAditivo = (tipo: '' | TipoDeAditivo = ''): FormAditivo => ({ tipo, identificacao: '', data_assinatura: '', observacao: '', vigencia_fim_nova: '', itens: {} });
export const formDoAditivoMudou = (a: FormAditivo, b: FormAditivo): boolean => JSON.stringify(a) !== JSON.stringify(b);

export type ContextoDoAditivo = {
  instrumento: Pick<Instrumento, 'tipo' | 'situacao' | 'vigencia_fim' | 'prorrogavel'>;
  /** Os itens que recebem aditivo (`itensDeAditivo`): os ATIVOS da ata. */
  itens: ItemDoInstrumento[];
  /** As contas de agora (`contasDosItens`): a supressão não deixa o item abaixo do que já foi empenhado (LA035; a adesão não entra, tem conta própria). */
  contas: ContaDoItem[];
  hoje: string;
};

export type LinhaLidaDoAditivo = { item: ItemDoInstrumento; texto: string; sentido: SentidoDaVariacao; quantidade: number | null; variacao: number | null; invalido: boolean };
/** As linhas digitadas, na ordem dos itens: o que cada uma faz (com sinal) e se a quantidade é legível. Linha sem quantidade não entra. */
export function linhasDoFormAditivo(f: FormAditivo, itens: ItemDoInstrumento[]): LinhaLidaDoAditivo[] {
  const saida: LinhaLidaDoAditivo[] = [];
  for (const item of itens) {
    const l = f.itens[item.id];
    const texto = (l?.quantidade ?? '').trim();
    if (!l || !texto) continue;
    const q = lerQuantidade(texto);
    const quantidade = q.valor !== undefined ? q.valor : null;
    saida.push({ item, texto, sentido: l.sentido, quantidade, variacao: quantidade === null ? null : (l.sentido === 'supressao' ? -quantidade : quantidade), invalido: quantidade === null });
  }
  return saida;
}

/** Os textos que o aditivo aceita (identificação, observação, data de assinatura): vale para o aditivo novo e para a edição. Espelha LA012 a LA014. */
export function erroDosDadosDoAditivo(f: Pick<FormAditivo, 'identificacao' | 'observacao' | 'data_assinatura'>, hoje: string): string {
  if (f.identificacao.trim().length > 120) return 'A identificação do aditivo aceita até 120 letras.';
  if (f.observacao.trim().length > 2000) return 'A observação do aditivo aceita até 2.000 letras.';
  const dia = f.data_assinatura.trim();
  if (dia && !diaExiste(dia)) return 'A data de assinatura não é uma data válida.';
  if (dia && dia > hoje) return 'A data de assinatura do aditivo é no futuro. Confira o dia.';
  return '';
}

/** O que impede de gravar o aditivo novo (a primeira coisa, em português); vazio = pode ir ao banco. Espelha LA010 a LA021 e LA030 a LA039 do banco. */
export function erroDoAditivo(f: FormAditivo, ctx: ContextoDoAditivo): string {
  if (f.tipo !== 'prazo' && f.tipo !== 'quantidade') return 'Diga se o aditivo é de prazo ou de quantidade.';
  const encerrado = motivoQueNaoRegistraAditivo(ctx.instrumento);
  if (encerrado) return encerrado;
  const dados = erroDosDadosDoAditivo(f, ctx.hoje);
  if (dados) return dados;

  if (f.tipo === 'prazo') {
    const nova = f.vigencia_fim_nova.trim();
    if (!nova) return 'Diga até quando vai a nova vigência.';
    if (!diaExiste(nova)) return 'A nova vigência não é uma data válida.';
    const atual = ctx.instrumento.vigencia_fim;
    if (nova <= atual) return `A nova vigência (${dataBR(nova)}) tem de ser depois da atual (${dataBR(atual)}).`;
    const limite = somarMeses(atual, 120);
    if (limite && nova > limite) return `A nova vigência (${dataBR(nova)}) está a mais de 10 anos da atual: confira o ano.`;
    return '';
  }

  const linhas = linhasDoFormAditivo(f, ctx.itens);
  if (!linhas.length) return 'Escolha ao menos um item e diga quanto acrescentar ou suprimir.';
  if (linhas.length > 200) return 'Itens demais de uma vez: registre no máximo 200 por aditivo.';
  const empenhadaDe = new Map(ctx.contas.map(c => [c.item.id, c.empenhada]));
  for (const l of linhas) {
    if (l.invalido) return `A quantidade "${l.texto}" do ${nomeDoItem(l.item)} não é um número válido. Use a vírgula para as casas (2,5) e no máximo 3 casas.`;
    if (l.variacao === null || l.variacao === 0) return `Diga quanto acrescentar ou suprimir do ${nomeDoItem(l.item)} (não pode ser zero).`;
    const nova = emMilesimos(l.item.quantidade_registrada) + emMilesimos(l.variacao);
    if (nova <= 0) return `O ${nomeDoItem(l.item)} ficaria com quantidade zero ou negativa. Para tirar um item da ata, retire-o na aba Itens e saldo.`;
    const empenhada = empenhadaDe.get(l.item.id) ?? 0;
    if (l.variacao < 0 && nova < emMilesimos(empenhada)) {
      return `O ${nomeDoItem(l.item)} já tem ${qtdBR(empenhada)} ${l.item.unidade} empenhadas, então a supressão não pode deixar a quantidade registrada abaixo disso.`;
    }
  }
  return '';
}

/** O que a tela avisa ANTES de gravar (e o banco repete ao gravar, em `avisos`): só avisa, nunca impede. */
export function avisosDoAditivoNoForm(f: FormAditivo, ctx: Pick<ContextoDoAditivo, 'instrumento' | 'itens'>): AvisoDoAditivo[] {
  const saida: AvisoDoAditivo[] = [];
  if (f.tipo === 'prazo' && !ctx.instrumento.prorrogavel) {
    saida.push({ codigo: 'nao_prorrogavel', texto: 'Esta ata ou contrato está marcado como NÃO prorrogável. O aditivo pode ser registrado mesmo assim, mas confira se a prorrogação é cabível.' });
  }
  if (f.tipo === 'quantidade' && ctx.instrumento.tipo === 'ata_srp' && linhasDoFormAditivo(f, ctx.itens).some(l => l.variacao !== null && l.variacao > 0)) {
    saida.push({ codigo: 'acrescimo_em_ata', texto: 'Numa ata de registro de preços o acréscimo de quantidade costuma ser vedado: confira se este aditivo é cabível. Ele pode ser registrado.' });
  }
  return saida;
}

export type LinhaDaPreviaDoAditivo = {
  item: ItemDoInstrumento; registrada: number; empenhada: number;
  /** O que se pede para o item (com sinal); `null` se o item não entra ou a quantidade não vale. */
  variacao: number | null; depois: number | null;
  invalido: boolean; zerado: boolean; abaixoDoEmpenhado: boolean;
};
/** Cada item com a quantidade de agora, o que se pede e a quantidade que sobra se o aditivo for gravado como está (`zerado` e `abaixoDoEmpenhado` são o que o banco recusaria). */
export function previaDoAditivo(f: FormAditivo, itens: ItemDoInstrumento[], contas: ContaDoItem[]): LinhaDaPreviaDoAditivo[] {
  const empenhadaDe = new Map(contas.map(c => [c.item.id, c.empenhada]));
  return itens.map(item => {
    const empenhada = empenhadaDe.get(item.id) ?? 0;
    const base: LinhaDaPreviaDoAditivo = { item, registrada: item.quantidade_registrada, empenhada, variacao: null, depois: null, invalido: false, zerado: false, abaixoDoEmpenhado: false };
    const l = f.itens[item.id];
    const texto = (l?.quantidade ?? '').trim();
    if (!l || !texto) return base;
    const q = lerQuantidade(texto);
    if (q.valor === undefined || !(q.valor > 0)) return { ...base, invalido: true };
    const variacao = l.sentido === 'supressao' ? -q.valor : q.valor;
    const depois = emMilesimos(item.quantidade_registrada) + emMilesimos(variacao);
    return { ...base, variacao, depois: deMilesimos(depois), zerado: depois <= 0, abaixoDoEmpenhado: variacao < 0 && depois > 0 && depois < emMilesimos(empenhada) };
  });
}

/**
 * O que a prévia já mostra que o banco recusaria (a frase de cada item, na ordem da lista): a janela põe numa faixa vermelha enquanto se digita, antes de qualquer gravação.
 * São as mesmas contas de `erroDoAditivo` (LA034 e LA035), só que listando todos os itens e não apenas o primeiro.
 */
export function problemasDaPreviaDoAditivo(previa: LinhaDaPreviaDoAditivo[]): string[] {
  const saida: string[] = [];
  for (const p of previa) {
    if (p.zerado) saida.push(`O ${nomeDoItem(p.item)} ficaria com quantidade zero ou negativa.`);
    else if (p.abaixoDoEmpenhado) saida.push(`O ${nomeDoItem(p.item)} já tem ${qtdBR(p.empenhada)} ${p.item.unidade} empenhadas: a supressão não pode deixar a quantidade registrada abaixo disso.`);
  }
  return saida;
}

/**
 * O que fazer com a tela quando o banco recusa: `atualizar` = a tela estava velha (o item mudou, o saldo mudou, outro aditivo entrou) mas o que foi digitado vale, então a janela fica aberta e a
 * página é lida de novo; `fechar` = o aditivo em si mudou (ou sumiu) e a janela tem de fechar para ler de novo; vazio = o erro é do que foi digitado, a pessoa corrige e grava outra vez.
 * LA036 (item mexido depois), LA052 (outro aditivo ao mesmo tempo), LA035/LA044/LA045 (saldo de empenho) e LA042/LA043 (a ordem dos aditivos de prazo) se resolvem relendo a página.
 */
export function modoDeReleituraDoAditivo(codigo: string | undefined, reler: boolean | undefined): '' | 'atualizar' | 'fechar' {
  if (codigo && ['LA035', 'LA036', 'LA052', 'LA042', 'LA043', 'LA044', 'LA045'].includes(codigo)) return 'atualizar';
  return reler ? 'fechar' : '';
}

/**
 * O aditivo como a função do banco o recebe. No de prazo só vai a vigência nova; no de quantidade, as linhas com a variação COM SINAL (texto canônico, "5" ou "-3") e o carimbo que a tela leu de cada
 * item (`item_atualizado_em`): se outra pessoa mexeu no item depois, o banco recusa e `reler` diz para reler (LA036).
 */
export function payloadDoAditivo(f: FormAditivo, instrumentoId: string, itens: ItemDoInstrumento[]): Record<string, unknown> {
  const p: Record<string, unknown> = {
    instrumento_id: instrumentoId, tipo: f.tipo, identificacao: f.identificacao.trim(), data_assinatura: f.data_assinatura.trim(), observacao: f.observacao.trim(),
  };
  if (f.tipo === 'prazo') p.vigencia_fim_nova = f.vigencia_fim_nova.trim();
  else p.itens = linhasDoFormAditivo(f, itens).map(l => ({ item_id: l.item.id, variacao: l.variacao === null ? l.texto : String(l.variacao), item_atualizado_em: l.item.atualizado_em }));
  return p;
}

// ── a edição: só os textos (o que o aditivo FEZ não se edita: cancela-se e registra-se de novo) ──
export type FormEdicaoDoAditivo = { identificacao: string; data_assinatura: string; observacao: string };
export const formDaEdicaoDoAditivo = (a: Pick<Aditivo, 'identificacao' | 'data_assinatura' | 'observacao'>): FormEdicaoDoAditivo => ({ identificacao: t(a.identificacao), data_assinatura: t(a.data_assinatura), observacao: t(a.observacao) });
export const edicaoDoAditivoMudou = (a: FormEdicaoDoAditivo, b: FormEdicaoDoAditivo): boolean => JSON.stringify(a) !== JSON.stringify(b);
export const erroDaEdicaoDoAditivo = (f: FormEdicaoDoAditivo, hoje: string): string => erroDosDadosDoAditivo(f, hoje);
export const payloadDaEdicaoDoAditivo = (f: FormEdicaoDoAditivo): Record<string, unknown> => ({ identificacao: f.identificacao.trim(), data_assinatura: f.data_assinatura.trim(), observacao: f.observacao.trim() });

// ── cancelar ──
/** O motivo do cancelamento: 5 letras ou mais (LA040). */
export const erroDoMotivoDoCancelamento = (motivo: string): string => (motivo.trim().length < 5 ? 'Diga o motivo do cancelamento (5 letras ou mais).' : '');

export type ContextoDoCancelamento = {
  /** Todos os aditivos da ata (ativos e cancelados). */
  aditivos: Pick<Aditivo, 'tipo' | 'situacao' | 'numero'>[];
  instrumento: Pick<Instrumento, 'vigencia_fim'>;
  /** TODOS os itens da ata (o retirado também: o cancelamento devolve a quantidade mesmo assim) e as contas de agora. */
  itens: ItemDoInstrumento[];
  contas: ContaDoItem[];
};
/**
 * Por que o aditivo não se cancela agora (a mesma conta do banco, LA041 a LA045, para o botão dizer o porquê antes do clique); vazio = pode ir ao banco, que confere de novo.
 * Prazo: só o último ativo (cada um parte da vigência do anterior) e só se o fim da vigência da ata ainda é o que ele gravou. Quantidade: a quantidade que sobraria
 * (a registrada de agora menos a variação) não pode ser zero nem ficar abaixo do que já foi empenhado (só vale para o acréscimo: cancelar uma supressão devolve quantidade).
 */
export function motivoQueNaoCancelaOAditivo(a: Pick<Aditivo, 'tipo' | 'situacao' | 'numero' | 'vigencia_fim_nova' | 'linhas'>, ctx: ContextoDoCancelamento): string {
  if (a.situacao === 'cancelado') return 'Este aditivo já está cancelado.';
  if (a.tipo === 'prazo') {
    const mais = ctx.aditivos.filter(x => x.tipo === 'prazo' && x.situacao === 'ativo' && x.numero > a.numero).map(x => x.numero).sort((x, y) => x - y)[0];
    if (mais !== undefined) return `Há um aditivo de prazo mais novo (o aditivo ${mais}) que parte da vigência deste. Cancele primeiro o mais novo.`;
    if (ctx.instrumento.vigencia_fim !== a.vigencia_fim_nova) {
      return `O fim da vigência da ata (${dataBR(ctx.instrumento.vigencia_fim)}) não é o que este aditivo gravou (${dataBR(a.vigencia_fim_nova)}). Confira o fim da vigência antes de cancelar.`;
    }
    return '';
  }
  const itemDe = new Map(ctx.itens.map(i => [i.id, i]));
  const empenhadaDe = new Map(ctx.contas.map(c => [c.item.id, c.empenhada]));
  for (const l of a.linhas) {
    const item = itemDe.get(l.item_id);
    if (!item) continue;
    const nova = emMilesimos(item.quantidade_registrada) - emMilesimos(l.variacao);
    if (nova <= 0) return `O ${nomeDoItem(item)} ficaria com quantidade zero ou negativa se este aditivo fosse cancelado. Confira a quantidade registrada na aba Itens e saldo.`;
    const empenhada = empenhadaDe.get(item.id) ?? 0;
    if (l.variacao > 0 && nova < emMilesimos(empenhada)) {
      return `O ${nomeDoItem(item)} já tem ${qtdBR(empenhada)} ${item.unidade} empenhadas, então cancelar este acréscimo deixaria a quantidade registrada abaixo disso. Cancele antes o empenho que passa do que sobraria.`;
    }
  }
  return '';
}

// ── o que mostrar de cada aditivo ──
/** `Item 3 (Kit de peças): -3 cj (5 → 2)`: uma linha de aditivo de quantidade, com a quantidade de antes e a de depois. */
export function textoDaLinhaDoAditivo(l: Pick<LinhaDoAditivo, 'variacao' | 'quantidade_antes' | 'quantidade_depois'>, item: Pick<ItemDoInstrumento, 'numero' | 'ordem' | 'descricao' | 'unidade'> | undefined): string {
  const nome = item ? nomeDoItem(item) : 'Item que não está mais na lista';
  return `${nome}: ${variacaoEmTexto(l.variacao)} ${item?.unidade ?? ''} (${qtdBR(l.quantidade_antes)} → ${qtdBR(l.quantidade_depois)})`.replace(/\s{2,}/g, ' ');
}
/** O que o aditivo fez, numa linha só: "Vigência: 16/11/2027 → 16/11/2028" ou "3 itens: item 1 +5, item 3 -3". */
export function resumoDoAditivo(a: Pick<Aditivo, 'tipo' | 'vigencia_fim_anterior' | 'vigencia_fim_nova' | 'linhas'>, itens: Pick<ItemDoInstrumento, 'id' | 'numero' | 'ordem'>[], max = 3): string {
  if (a.tipo === 'prazo') return `Vigência: ${dataBR(a.vigencia_fim_anterior)} → ${dataBR(a.vigencia_fim_nova)}`;
  const porId = new Map(itens.map(i => [i.id, i]));
  const partes = a.linhas.map(l => { const i = porId.get(l.item_id); return `item ${i ? rotuloDoItem(i) : '?'} ${variacaoEmTexto(l.variacao)}`; });
  const n = a.linhas.length;
  const lista = partes.length <= max ? partes.join(', ') : `${partes.slice(0, max).join(', ')} e mais ${partes.length - max}`;
  return `${n} ${n === 1 ? 'item' : 'itens'}: ${lista}`;
}

/** A frase de uma entrada do histórico do próprio aditivo ("registrou o aditivo", "alterou: observação", "cancelou o aditivo (motivo)"). */
export function textoDaEntradaDoAditivo(h: EntradaDoHistoricoDoAditivo): string {
  if (h.acao === 'criado') return 'registrou o aditivo';
  if (h.acao === 'cancelado') return `cancelou o aditivo (${h.motivo || 'sem motivo informado'})`;
  return `alterou: ${(h.campos || []).join(', ') || 'dados'}`;
}
