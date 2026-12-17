// ─────────────────────────────────────────────────────────────────────────────
// AS REGRAS DO KIT (Almoxarifado e Telecom) FORA DA TELA (plano do Almoxarifado, 6.7, 17/12/2026)
//
// O que barra o fechamento do kit, o que a OP grava quando ele fecha, o que o kit em lote faz com cada unidade e as frases que a pessoa lê. Sem banco, sem React e sem janela:
// a tela (`AlmoxarifadoTab.tsx`) decide QUANDO perguntar e gravar; o QUE dizer e gravar sai daqui, para o teste fazer a conta à mão.
// Nenhuma regra mudou ao sair da tela: os comentários com data são os que estavam lá.
// ─────────────────────────────────────────────────────────────────────────────
import { ehFluxoDeAdaptacao, ehVendaComposta, parteConcluida, seriaisDasPartes, SETORES_DE_SEPARACAO, outroSetor } from './SeparacaoEnvio';
import { etapaAoFecharOKit, foraDaFilaDoKit } from './PendenciaSanadaPeloPcp';
import { statusDepoisDoKit } from './RadioSemVeiculo';
import { seriaisPrecisos, textoDaLinhaDeSerial } from './SerialObrigatorio';
import type { ModeloSerial } from './SerialDosItens';
import type { SerialDoLote } from './KitingLoteEnvio';
import type { Opl } from './OpTipo';

// ── A OP mista (adaptação + rádio): o kit em duas partes (03/12/2026) ──

/** Venda composta em adaptação: cada setor separa a sua parte. */
export const ehKitDividido = (o: Opl | null | undefined): boolean => ehFluxoDeAdaptacao(o) && ehVendaComposta(o);

/** A lista de material (BOM) e a espera por fabricação ou compra são de quem cuida do material: na OP dividida, o Telecom (só o rádio) não confere lista nem espera nada. */
export const setorConfereMaterial = (o: Opl, cuidaDoMaterial: boolean): boolean => !(ehKitDividido(o) && !cuidaDoMaterial);

/** A OP dividida que ainda está na fila fecha em partes; fora da fila (pendência sanada) fecha direto. */
export const fechaEmPartes = (o: Opl | null | undefined): boolean => ehKitDividido(o) && !foraDaFilaDoKit(o);

/** As partes já gravadas na OP, lidas depois de gravar a minha: se o outro setor já concluiu, o kit fecha agora, com os seriais dos dois. */
export function juncaoDasPartes(partes: unknown, setor: string): { outro: string; outroConcluiu: boolean; seriaisJuntos: string } {
  const kit: Record<string, { concluida_em?: string; seriais?: string }> = (partes as { kit?: Record<string, { concluida_em?: string; seriais?: string }> } | null | undefined)?.kit || {};
  const outro = outroSetor(setor);
  return { outro, outroConcluiu: !!kit[outro]?.concluida_em, seriaisJuntos: SETORES_DE_SEPARACAO.map(s => kit[s]?.seriais).filter(Boolean).join('\n') };
}

export const avisoDaParteNaoGravada = (setor: string, numeroDaOp: string, erro: string) =>
  `Não foi possível gravar a parte do ${setor} da OP ${numeroDaOp}: ${erro}\n\nO kit não foi fechado; tente de novo (o estoque já baixado não baixa duas vezes).`;
export const avisoDosDadosDaParte = (setor: string, numeroDaOp: string, erro: string) =>
  `A parte do ${setor} foi gravada, mas os dados da OP ${numeroDaOp} não foram atualizados: ${erro}\n\nUse "Refazer a parte" se quiser separar de novo.`;
export const eventoDaPrimeiraParte = (setor: string, outro: string) => `Parte do ${setor} separada (OP mista) — a OP espera o ${outro}; o kit fecha quando ele terminar`;
export const avisoDaPrimeiraParte = (setor: string, numeroDaOp: string, outro: string) =>
  `Parte do ${setor} registrada. A OP ${numeroDaOp} sai da sua fila e espera o ${outro}; o kit fecha quando ele terminar.`;

// ── O que barra o Kit 100% ──

/** A regra de antes (pelo menos um serial) ficou só para o Telecom: o rádio não passa pela marca do PCP. Devolve a frase que barra, ou vazio. */
export function faltaDoSerialDoRadio(telecom: boolean, textoDosSeriaisDoKit: string, linhasDaConferencia: number): string {
  if (textoDosSeriaisDoKit || !telecom) return '';
  return linhasDaConferencia ? 'Informe o número de série de pelo menos um item do kit (coluna Serial) ou em "Outros números de série".' : 'Informe os números de série dos equipamentos deste kit.';
}

export const avisoDeMaterialQueNaoChegou = (quantos: number, lista: string) =>
  `Não dá para fechar o Kit 100%: ${quantos} item(ns) de fabricação/compra ainda não chegaram.\n\n${lista}\n\nUse LIBERAR C/ PENDÊNCIA e confirme o recebimento no checklist quando o material chegar.`;

export const avisoDeMaterialQueNaoChegouNoLote = (unidades: string[]) =>
  `Não dá para fechar o Kit 100% em lote: ${unidades.length} unidade(s) ainda esperam material de fabricação/compra (${unidades.join(', ')}).\n\nUse C/ PENDÊNCIA EM LOTE.`;

/** Item sob controle sem saldo (24/09/2026). `podeContar`: quem gere o estoque conta na própria linha. */
export const avisoDeItemSemSaldo = (quantos: number, lista: string, podeContar: boolean) =>
  `Não dá para fechar o Kit 100%: ${quantos} item(ns) sob controle sem saldo no estoque.\n\n${lista}\n\nConfira a prateleira ${podeContar ? 'e, se o material estiver lá, use "Contar agora" na linha do item' : '— se o material estiver lá, faça uma contagem no painel de estoque'}. Se não estiver, use LIBERAR C/ PENDÊNCIA.`;

export const perguntaDaReservaDeOutraOp = (lista: string) =>
  `Atenção: este kit usa material que outra OP já tinha reservado.\n\n${lista}\n\nPode seguir — a outra OP vira falta e entra na fila de compra ou fabricação. Fechar o kit assim mesmo?`;

// ── O que a OP grava quando o kit fecha ──

/** O campo de seriais da OP. Vazio = não mexer; `null` = apagar o que estava. */
export function camposDeSerialDoKit(e: { op: Opl; setor: string; textoSeriais: string; temConferencia: boolean; telecom: boolean }): { seriais_equipamentos?: string | null } {
  const dividido = ehKitDividido(e.op);
  // OP mista: o kit também fecha fora da fila (pendência sanada) e sai com diferença, sem passar pela junção das partes: o serial que o outro setor gravou não pode ser apagado
  const doKit = dividido ? seriaisDasPartes(e.op, e.setor, e.textoSeriais) : e.textoSeriais;
  if (doKit) return { seriais_equipamentos: doKit };
  // sem a regra do "pelo menos um", o Almoxarifado pode apagar tudo: o serial velho não pode continuar aparecendo nas janelas
  return e.temConferencia && !e.telecom && !dividido && e.op.seriais_equipamentos ? { seriais_equipamentos: null } : {};
}

export type Fechamento = { statusAlmox: 'Kit OK' | 'Liberado com Pendencia'; etapa: string; obs: string };

/**
 * Como o kit fecha. `diferencas` é o resumo do separado diferente da BOM (vazio = bate): o kit segue, mas com pendência visível para PCP e Engenharia.
 * A OP que já saiu da fila (pendência sanada com o carro na produção) fecha o kit sem mudar de etapa. O Rádio sem veículo em adaptação vai do Telecom à liberação do Comercial.
 */
export function fechamentoDoKit(e: { op: Opl; diferencas: string; recado: string }): Fechamento {
  if (e.diferencas) {
    return { statusAlmox: 'Liberado com Pendencia', etapa: etapaAoFecharOKit(e.op, 'Aguardando Almox'), obs: [`Diferença com a BOM — ${e.diferencas}`, e.recado].filter(Boolean).join(' · ') };
  }
  return { statusAlmox: 'Kit OK', etapa: etapaAoFecharOKit(e.op, statusDepoisDoKit(e.op)), obs: [e.op._pendenciaSanada ? 'Pendencia sanada' : '', e.recado].filter(Boolean).join(' · ') };
}

export type SaldoNegativo = { nome?: unknown; saldo?: unknown };

export const avisoDeEstoqueNegativo = (abertura: 'Kit confirmado' | 'Kit liberado com pendência' | 'Separação salva', negativos: readonly SaldoNegativo[]) =>
  `${abertura}, mas o estoque ficou negativo em:\n${negativos.map(n => `• ${n.nome} (saldo ${n.saldo})`).join('\n')}\n\nVale conferir a prateleira e fazer uma contagem.`;

// ── Separação salva pela metade (28/09/2026) ──

type LinhaSeparada = { separado?: unknown; planejado?: unknown };

export const temItemSeparado = (linhas: readonly LinhaSeparada[]): boolean => linhas.some(l => Number(l.separado) > 0);

export const itensProntos = (linhas: readonly LinhaSeparada[]): number => linhas.filter(l => Number(l.separado) >= Number(l.planejado)).length;

export const eventoDaSeparacaoSalva = (prontos: number, total: number, recado: string) => `Separação salva: ${prontos} de ${total} item(ns)${recado ? ' — ' + recado : ''}`;

export const avisoDaSeparacaoSalva = (prontos: number, total: number, recado: string, setor: string) =>
  `Separação salva: ${prontos} de ${total} item(ns).${recado ? '\n\n' + recado : ''}\n\nA OP continua no ${setor}, esperando o resto.`;

export const avisoDaSeparacaoNaoEncontrada = (temEstoque: boolean, numeroDaOp: string) =>
  `${temEstoque ? 'O material já deu baixa no estoque, mas não' : 'Não'} foi possível gravar a separação: a OP ${numeroDaOp} não foi encontrada (foi excluída ou mudou). A lista foi atualizada.`;

export const avisoDaSeparacaoNaoGravada = (temEstoque: boolean, erro: string) => temEstoque
  ? `O material já deu baixa no estoque, mas a separação não foi gravada na OP: ${erro}\n\nClique em SALVAR SEPARAÇÃO de novo (o estoque não baixa duas vezes).`
  : `Não foi possível gravar a separação na OP: ${erro}\n\nClique em SALVAR SEPARAÇÃO de novo.`;

// ── Kit em lote ──

/** As unidades do lote que ainda têm kit a fechar: na OP mista, a parte que o meu setor já concluiu não conta. */
export const unidadesSemKit = (irmaos: readonly Opl[], setor: string): Opl[] => irmaos.filter(o => o.status_almox !== 'Kit OK' && !(ehKitDividido(o) && parteConcluida(o, setor)));

type LinhaDoLote = { nome?: unknown; chave?: unknown; item_id?: unknown; unidade?: unknown; separado?: unknown };

/**
 * A grade do kit em lote (16/12/2026): uma linha por item marcado de cada unidade. `temMarcado` falso = o lote segue pela colagem de seriais de sempre.
 * O Telecom mantém a regra de antes: a unidade sem item marcado pede um serial.
 */
export function gradeDeSeriaisDoLote(e: { unidades: readonly Opl[]; separacaoDe: (o: Opl) => readonly LinhaDoLote[]; marcados: ReadonlySet<string>; telecom: boolean }): { modelos: Record<string, ModeloSerial[]>; temMarcado: boolean } {
  const modelos: Record<string, ModeloSerial[]> = Object.fromEntries(e.unidades.map(o => [String(o.id),
    e.separacaoDe(o).filter(l => seriaisPrecisos(l, e.marcados) > 0).map(l => ({ produto: String(l.nome), qtd: seriaisPrecisos(l, e.marcados), item: String(l.chave) }))]));
  const temMarcado = Object.values(modelos).some(m => m.length);
  if (temMarcado && e.telecom) for (const o of e.unidades) if (!modelos[String(o.id)].length) modelos[String(o.id)] = [{ produto: 'Equipamento', qtd: 1 }];
  return { modelos, temMarcado };
}

/** Cada serial digitado na grade volta para a linha da separação da sua unidade. */
export function separacaoComOsSeriaisDoLote<T extends { chave?: unknown }>(linhas: readonly T[], digitados: readonly SerialDoLote[]): (T & { seriais?: unknown; sem_serial?: unknown })[] {
  return linhas.map(l => {
    const dele = digitados.filter(d => d.item && d.item === String(l.chave));
    if (!dele.length) return l;
    const motivos = [...new Set(dele.map(d => d.sem_serial).filter(Boolean))].join(' / ');
    return { ...l, seriais: dele.map(d => d.serial).filter(Boolean).join(', '), ...(motivos ? { sem_serial: motivos } : {}) };
  });
}

/** As linhas da grade que não são de um item da separação (o equipamento que o Telecom digita): vão como texto em "outros seriais". */
export const seriaisForaDaSeparacao = (digitados: readonly SerialDoLote[]): string =>
  digitados.filter(d => !d.item).map(d => textoDaLinhaDeSerial(d.produto, d.serial, d.sem_serial)).join('\n');

/** OP mista no Almoxarifado (03/12/2026): o serial é do rádio, que é do Telecom; um lote só de mistas pode fechar a parte do Almoxarifado sem nenhuma linha colada. */
export const loteSoDeMistaDoMaterial = (irmaos: readonly Opl[], cuidaDoMaterial: boolean): boolean => cuidaDoMaterial && irmaos.every(o => ehKitDividido(o));

/** Cada linha colada é uma unidade, na ordem; sem nenhuma linha (ou lote só de mistas no Almoxarifado) entram todas. */
export const quantasRecebemOKit = (linhasColadas: number, unidades: number, soDeMista: boolean): number =>
  (soDeMista || !linhasColadas ? unidades : Math.min(linhasColadas, unidades));

export const obsDoKitEmLote = (unidadesDoLote: number, base: string, recado: string) => [`Kit 100% em lote (${unidadesDoLote} unidades de ${base})`, recado].filter(Boolean).join(' · ');

export const linhaNegativaDoLote = (numeroDaOp: string, negativos: readonly SaldoNegativo[]) => `${numeroDaOp}: ${negativos.map(n => n.nome).join(', ')}`;

export const avisoDeEstoqueNegativoNoLote = (linhas: readonly string[]) => `Kit fechado em lote, mas o estoque ficou negativo em:\n${linhas.join('\n')}\n\nVale conferir a prateleira e fazer uma contagem.`;

// ── Falta de material e liberar com pendência em lote ──

/** As unidades que a ação em lote ainda muda (a que já está naquela situação fica como está). */
export const unidadesDaAcaoEmLote = (irmaos: readonly Opl[], tipo: string): Opl[] =>
  irmaos.filter(o => (tipo === 'falta' ? o.status_almox !== 'Falta de Material' : o.status_almox !== 'Liberado com Pendencia'));

export const avisoDoLoteQueParou = (numeroDaOp: string, aplicadas: number) =>
  `O lote parou na OP ${numeroDaOp}: ${aplicadas} unidade(s) foram marcadas e as demais continuam como estavam. Confira a lista e repita para as que faltam.`;
