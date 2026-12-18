// O que a janela "Embalar e enviar" GRAVA, calculado sem tocar no banco nem na tela (plano do Almoxarifado, 6.7, 16/12/2026): para onde a OP vai, a linha da remessa,
// o pedido de frete, a parte de cada setor na venda composta, o recado do andamento e o registro do endereço ajustado.
// Antes tudo isso morava dentro de AlmoxarifadoTab.tsx; o resultado é o mesmo, letra por letra. A tela continua decidindo QUANDO gravar e o que fazer se falhar.
import { formatarCep } from './Cep';
import { CAMPOS_ENDERECO, enderecoEmLinha } from './EnderecoEntrega';
import { ehOpDeGarantia, fluxoLabel, statusDeLiberacaoComercial } from './FluxoEntrega';
import { descricaoDaRemessa, mesclarSeriais, statusDepoisDaUltimaRemessa, textoDoPendente, textoDoQueFalta, unidadesDaOp, type ItemFaltando, type PendenteDaRemessa } from './Remessas';
import { fraseDaCombinacao } from './Retiradas';
import { SETORES_DE_SEPARACAO } from './SeparacaoEnvio';
import { caixasDoForm, descricaoDasCaixas, type Caixa } from './VolumesDaEmbalagem';
import type { Opl } from './OpTipo';
import { textoDaLinhaDeSerial, type ItemSerial } from './SerialObrigatorio';
import type { UsuarioLogado } from './UsuarioLogado';

/** Um número de série de um produto vendido (Venda para Envio); a linha sem número leva o motivo (SerialObrigatorio.ts). */
export type { ItemSerial };

/** O que se lê do formulário da janela, já com os totais das caixas (peso_total, volumes e as medidas do maior volume). */
export type FormDaEmbalagem = {
  destino_cidade?: string; destino_uf?: string; destino_cep?: string;
  destino_logradouro?: string | null; destino_numero?: string | null; destino_bairro?: string | null; destino_complemento?: string | null;
  destino_destinatario?: string | null; destino_telefone?: string | null;
  frete_responsavel?: string; observacoes?: string | null;
  peso_total?: string; volumes?: string; altura?: string; largura?: string; comprimento?: string;
  caixas?: Caixa[];
  retirada_combinada_para?: string; retirada_quem_retira?: string;
};

export const COTACAO_DE_FRETE = 'Aguardando Cotacao Frete';

const numero = (v: unknown): number | null => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));
const volumes = (v: unknown): number | null => (v === '' ? null : parseInt(String(v), 10));
export const emDuasCasas = (v: unknown): string => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const destinoCurto = (f: FormDaEmbalagem): string => [f.destino_cidade, f.destino_uf].filter(Boolean).join('/');
const observacoesDaCarga = (f: FormDaEmbalagem): string | null => [f.observacoes, descricaoDasCaixas(caixasDoForm(f))].filter(Boolean).join(' · ') || null;   // com mais de um volume, cada um vai descrito para a transportadora cotar
const fraseDaRetirada = (f: FormDaEmbalagem): string => fraseDaCombinacao({ combinada_para: String(f.retirada_combinada_para || ''), quem_retira: String(f.retirada_quem_retira || '') });

export const textoDosItensSeriais = (itens: ItemSerial[]): string => itens.map(x => x.sem_serial && !x.serial ? textoDaLinhaDeSerial(x.produto, '', x.sem_serial) : `${x.produto}: ${x.serial}`).join('\n');

/** As colunas de destino que a embalagem grava na OP (iguais nos dois caminhos: venda simples e venda composta). */
export function destinoNaOp(f: FormDaEmbalagem) {
  return {
    destino_cidade: f.destino_cidade!.trim(), destino_uf: f.destino_uf, destino_cep: formatarCep(f.destino_cep),
    destino_logradouro: f.destino_logradouro?.trim() || null, destino_numero: f.destino_numero?.trim() || null, destino_bairro: f.destino_bairro?.trim() || null,
    destino_complemento: f.destino_complemento?.trim() || null, destino_destinatario: f.destino_destinatario?.trim() || null, destino_telefone: f.destino_telefone?.trim() || null,
    // a resposta dada (ou corrigida) na janela fica na OP: da próxima vez que alguém abrir esta OP, o selo mostra quem paga o frete
    frete_responsavel: f.frete_responsavel,
  };
}

/** O registro do ajuste de endereço no histórico da OP (quem informou foi o vendedor; na embalagem só se confere e corrige). Vazio = nada mudou. */
export function eventoDoEnderecoAjustado(op: Opl, f: FormDaEmbalagem, quem: string | null | undefined): string {
  const chaves = ['destino_cep', 'destino_cidade', 'destino_uf', ...CAMPOS_ENDERECO.map(c => c.campo)];
  const norm = (k: string, v: unknown) => (k === 'destino_cep' ? String(v ?? '').replace(/\D/g, '') : String(v ?? '').trim());
  const novo = f as Record<string, unknown>;
  const mudou = chaves.filter(k => norm(k, op[k]) !== norm(k, novo[k]));
  if (!mudou.length) return '';
  const rotulo = (k: string) => k === 'destino_cep' ? 'CEP' : k === 'destino_cidade' ? 'cidade' : k === 'destino_uf' ? 'UF' : (CAMPOS_ENDERECO.find(c => c.campo === k)?.rotulo.split(' (')[0] || k);
  const texto = mudou.map(k => `${rotulo(k)}: ${String(op[k] ?? '').trim() || '—'} → ${String(novo[k] ?? '').trim() || '—'}`).join('; ');
  return `Endereço de entrega conferido/ajustado na embalagem por ${quem || '—'} — ${texto}`;
}

/**
 * Para onde a OP vai depois de embalada: para a cotação de frete (a empresa paga) ou já para a liberação comercial (o cliente paga, ou a remessa já saiu).
 * Na saída conjunta com frete do cliente a etapa não muda (o banco solta o grupo). A remessa parcial também não muda a etapa; quem decide isso é a tela.
 */
export function statusDepoisDaEmbalagem(op: Opl, d: { seguraNoGrupo: boolean; comRemessa: boolean; segura: boolean; semPedidoDeFrete: boolean; fretesAbertos: number }): string {
  if (d.seguraNoGrupo) return String(op.status_geral);
  if (d.comRemessa && !d.segura) return statusDepoisDaUltimaRemessa({ freteComCliente: d.semPedidoDeFrete, fretesAbertos: d.fretesAbertos, statusLiberacao: statusDeLiberacaoComercial(op) });
  return d.semPedidoDeFrete ? statusDeLiberacaoComercial(op) : COTACAO_DE_FRETE;
}

/** A linha de `op_remessas`: é ela que diz quantas unidades já saíram. */
export function linhaDaRemessa(d: {
  op: Opl; f: FormDaEmbalagem; usuario: UsuarioLogado; numero: number; unidades: number; itens: ItemSerial[]; dataEnvio: string | null; rastreio: string; faltando: ItemFaltando[];
}) {
  const { op, f, usuario } = d;
  return {
    opl_id: op.id, numero: d.numero, unidades: d.unidades, itens: d.itens,
    peso_total: numero(f.peso_total), volumes: volumes(f.volumes),
    medida_altura: numero(f.altura), medida_largura: numero(f.largura), medida_comprimento: numero(f.comprimento),
    destino_cep: formatarCep(f.destino_cep), destino_cidade: f.destino_cidade!.trim(), destino_uf: f.destino_uf,
    frete_responsavel: f.frete_responsavel, observacoes: observacoesDaCarga(f),
    data_envio: d.dataEnvio, rastreio: d.rastreio || null, faltando: d.faltando,
    criado_por: usuario?.email, criado_por_nome: usuario?.nome,
  };
}

/** A frase da remessa que não gravou (6.7, sexta parte). `codigo` 23505 = o número da remessa já existe: outra pessoa embalou ao mesmo tempo ou a janela ficou desatualizada. `erro` nulo = o banco não respondeu. */
export const fraseDaRemessaNaoGravada = (d: { numero: number; codigo: string | null | undefined; erro: string | null }): string =>
  d.codigo === '23505'
    ? `A remessa ${d.numero} desta OP já foi gravada (outra pessoa embalou ao mesmo tempo, ou esta janela ficou aberta). Feche a janela e abra "EMBALAR" de novo.`
    : 'Não foi possível gravar a remessa: ' + (d.erro ?? 'sem resposta') + '\n\nNada foi enviado; tente de novo.';

/** O último complemento fecha a OP (E3). Não nasce frete novo (cada remessa já tem o seu): se algum frete ainda não saiu a OP espera por ele, senão vai para a liberação comercial. */
export const statusDepoisDoComplemento = (op: Opl, fretesAbertos: number): string => (fretesAbertos > 0 ? COTACAO_DE_FRETE : statusDeLiberacaoComercial(op));
export const fraseDoComplementoConcluido = (numeroOp: string, fretesAbertos: number): string =>
  `Não falta mais nada da OP ${numeroOp}: ` + (fretesAbertos > 0 ? 'ela espera os fretes das remessas saírem para seguir para o Comercial.' : 'ela segue para a liberação comercial.');

/**
 * O que impede de cancelar a remessa antes de pedir o motivo: a leitura dos complementos que falhou (nunca vale como "sem complemento") ou um complemento ainda ativo dela.
 * Devolve '' quando pode cancelar.
 */
export function motivoQueNaoCancelaARemessa(complementos: { complementos: Record<string, unknown>[]; erro: string | null }, remessaId: unknown, numero: unknown): string {
  if (complementos.erro) return `Não consegui conferir os complementos desta remessa (${complementos.erro}). Nada foi cancelado.`;
  if (complementos.complementos.some(c => !c.cancelado && c.remessa_id === remessaId)) return `A remessa ${numero} tem complemento registrado: cancele o complemento antes (botão REGISTRAR COMPLEMENTO na fila).`;
  return '';
}

/** O endereço do pedido de frete, tirado do que está na janela no momento da embalagem: é o que a Logística lê na cotação. */
function destinoNoFrete(f: FormDaEmbalagem) {
  return {
    destino: [f.destino_cidade!.trim(), f.destino_uf].filter(Boolean).join(' / '),
    cep_destino: formatarCep(f.destino_cep),
    destino_endereco: enderecoEmLinha(f) || null,
    destino_destinatario: f.destino_destinatario?.trim() || null,
    destino_telefone: f.destino_telefone?.trim() || null,
  };
}

/** O pedido de frete (`pcp_fretes`) da venda simples; com remessa, um pedido por remessa. */
export function pedidoDeFrete(d: { op: Opl; f: FormDaEmbalagem; usuario: UsuarioLogado; remessa: { numero: number; unidades: number } | null }) {
  const { op, f, usuario, remessa } = d;
  return {
    direcao: 'outbound',
    // 11/12/2026: o frete da OP de garantia já nasce dizendo isso, para a Logística ver no quadro que não é venda
    descricao: (ehOpDeGarantia(op) ? 'GARANTIA — ' : '') + `OP ${op.opl} — ${op.cliente_nome || ''} (${fluxoLabel(op.fluxo_entrega)})`.trim() + (remessa ? ` — ${descricaoDaRemessa(op, remessa.numero, remessa.unidades)}` : ''),
    ...destinoNoFrete(f),
    data_prevista: op.data_prevista_entrega || null,
    quantidade_volumes: volumes(f.volumes),
    peso_total:         numero(f.peso_total),
    medida_altura:      numero(f.altura),
    medida_largura:     numero(f.largura),
    medida_comprimento: numero(f.comprimento),
    // 'op_os' (não 'opl') é o valor que o resto do sistema espera pra "isto pertence a uma OP": é o que o formulário manual de frete usa (LogisticaTab.tsx) e o único que
    // postarAndamentoVinculo reconhece pra avisar a OP quando o frete é entregue (bug achado em 29/09/2026: com 'opl' aqui, a entrega não avisava ninguém nem avançava a etapa).
    vinculo_tipo: 'op_os', vinculo_id: op.id, vinculo_desc: `OP ${op.opl}` + (remessa ? ` · remessa ${remessa.numero}` : ''),
    observacoes: observacoesDaCarga(f),
    criado_por: usuario?.email, criado_por_nome: usuario?.nome,
  };
}

/** O que diz sobre o frete no recado e no aviso de fim da venda simples. `jaSaiuEm` é o dia (dd/mm/aaaa) da remessa que já tinha saído; vazio = ainda vai sair. */
export const textoDoFrete = (d: { jaSaiuEm: string; freteComCliente: boolean }): string =>
  d.jaSaiuEm ? `Remessa que já saiu em ${d.jaSaiuEm}: sem pedido de frete à Logística.` : d.freteComCliente ? 'Frete por conta do cliente (FOB).' : 'Solicitação de frete aberta para a Logística cotar.';

/** O recado do andamento da OP (o vendedor lê aqui) da venda simples, com ou sem remessa. */
export function recadoDaEmbalagem(d: {
  op: Opl; f: FormDaEmbalagem; setor: string; freteComCliente: boolean; jaSaiuEm: string; seguraNoGrupo: boolean;
  remessa: null | { numero: number; unidades: number; saldo: number; parcial: boolean; segura: boolean; rastreio: string; faltando: ItemFaltando[]; pendenteAntes: PendenteDaRemessa[] };
}): string {
  const { op, f, setor, remessa: r } = d;
  const carga = `${f.volumes || 1} volume(s), ${f.peso_total} kg, destino ${destinoCurto(f)}`;
  const recado = r
    ? `Remessa ${r.numero} embalada (${r.unidades} de ${unidadesDaOp(op)} unidade(s)): ${carga}. `
      + (r.parcial ? `Faltam ${r.saldo - r.unidades} unidade(s): a OP continua no ${setor}. `
        : r.segura ? `Todas as unidades saíram, mas faltam itens (${textoDoPendente([...r.pendenteAntes, ...r.faltando.map(i => ({ ...i, remessa_id: '', remessa_numero: r.numero }))])}): a OP continua no ${setor} até o complemento. `
          : 'Foi a última remessa: a OP segue. ')
      + textoDoFrete(d)
      + (r.rastreio ? ` Rastreio: ${r.rastreio}.` : '')
      + (r.faltando.length ? ` Faltam em cada kit: ${textoDoQueFalta(r.faltando)}.` : '')
    : d.seguraNoGrupo
      ? `Embalado: ${carga}. Frete por conta do cliente (FOB). Saída conjunta: a OP espera as outras OPs do grupo e segue junto com elas.`
      : d.freteComCliente
        ? `Embalado: ${carga}. Frete por conta do cliente (FOB) — liberado direto para o Comercial.`
        : `Embalado: ${carga}. Solicitação de frete aberta para a Logística cotar.`;
  // 4.6: o Comercial lê no andamento que a retirada foi combinada
  return recado + (d.freteComCliente && !d.jaSaiuEm && fraseDaRetirada(f) ? ' ' + fraseDaRetirada(f) : '');
}

// ── Venda composta (uma OP, duas separações, um só frete) ────────────────────────────────────────────────────────────────────────────────────────────────

/** A parte de um setor, como vai para `oples.envio_partes` pela função do banco. */
export function parteDaEmbalagem(d: { f: FormDaEmbalagem; usuario: UsuarioLogado; agora: string; vendaEnvio: boolean; itens: ItemSerial[]; seriaisDigitados: string }) {
  const { f, usuario } = d;
  return {
    concluida_em: d.agora, por: usuario?.nome || null,
    seriais: d.vendaEnvio ? textoDosItensSeriais(d.itens) : d.seriaisDigitados,
    ...(d.vendaEnvio ? { seriais_itens: d.itens } : {}),
    peso_total: numero(f.peso_total), volumes: volumes(f.volumes),
    altura: numero(f.altura), largura: numero(f.largura), comprimento: numero(f.comprimento),
    caixas: caixasDoForm(f),   // cada volume com o seu peso e as suas medidas (o total e as medidas do maior seguem nas colunas de cima)
    observacoes: f.observacoes || null,
  };
}

export const textoDaPrimeiraParte = (setor: string, outro: string, f: FormDaEmbalagem) => ({
  historico: `Parte do ${setor} embalada (${f.volumes || 1} volume(s), ${f.peso_total} kg) — a OP espera o ${outro}; o frete único abre quando ele terminar`,
  recado: `Parte do ${setor} embalada: ${f.volumes || 1} volume(s), ${f.peso_total} kg. A OP espera o ${outro} para abrir o frete único.`,
});

export type ParteGravada = {
  concluida_em?: string | null; por?: string | null;   // quando e quem fechou a parte: é por `concluida_em` que se sabe se o outro setor já terminou
  seriais?: string | null; seriais_itens?: ItemSerial[]; peso_total?: number | null; volumes?: number | null;
  altura?: number | null; largura?: number | null; comprimento?: number | null; caixas?: Caixa[]; observacoes?: string | null;
};

/** As duas partes prontas viram uma carga só: peso e volumes somados, as medidas de cada caixa descritas (nas três colunas do frete vão as da caixa maior) e os seriais juntos. */
export function juntarPartes(partes: Record<string, ParteGravada | undefined>) {
  const caixas = SETORES_DE_SEPARACAO.map(s => ({ s, p: partes[s] })).filter((c): c is { s: typeof SETORES_DE_SEPARACAO[number]; p: ParteGravada } => !!c.p);
  const soma = (k: 'peso_total' | 'volumes') => caixas.reduce((t, c) => t + (Number(c.p[k]) || 0), 0);
  const volumeCm3 = (p: ParteGravada) => (Number(p.altura) || 0) * (Number(p.largura) || 0) * (Number(p.comprimento) || 0);
  const descricao = caixas.map(c => (Array.isArray(c.p.caixas) && c.p.caixas.length > 1
    ? `Caixas ${c.s} (${c.p.caixas.length} volumes): ${descricaoDasCaixas(c.p.caixas)}`   // 03/11/2026: cada volume com as suas medidas
    : `Caixa ${c.s}: ${emDuasCasas(c.p.altura)} × ${emDuasCasas(c.p.largura)} × ${emDuasCasas(c.p.comprimento)} cm, ${emDuasCasas(c.p.peso_total)} kg, ${c.p.volumes || 1} volume(s)`)).join(' · ');
  return {
    seriaisTexto: SETORES_DE_SEPARACAO.map(s => partes[s]?.seriais).filter(Boolean).join('\n'),
    seriaisItens: SETORES_DE_SEPARACAO.reduce((acc, s) => mesclarSeriais(acc, partes[s]?.seriais_itens || []), [] as ItemSerial[]),
    pesoTotal: soma('peso_total'),
    volumesTotal: soma('volumes') || null,
    maior: [...caixas].sort((a, b) => volumeCm3(b.p) - volumeCm3(a.p))[0]?.p ?? ({} as ParteGravada),
    descricao,
    observacoes: [descricao, ...caixas.map(c => c.p.observacoes && `${c.s}: ${c.p.observacoes}`)].filter(Boolean).join(' · '),
  };
}

export type CargaJunta = ReturnType<typeof juntarPartes>;

/** O pedido de frete já montado, de qualquer um dos dois caminhos (é o que a faixa "Tentar de novo" guarda). */
export type PedidoDeFreteMontado = ReturnType<typeof pedidoDeFrete> | ReturnType<typeof pedidoDeFreteDaVendaComposta>;

/** O pedido de frete único da venda composta. */
export function pedidoDeFreteDaVendaComposta(d: { op: Opl; f: FormDaEmbalagem; usuario: UsuarioLogado; carga: CargaJunta }) {
  const { op, f, usuario, carga } = d;
  return {
    direcao: 'outbound',
    descricao: `OP ${op.opl} — ${op.cliente_nome || ''} (${fluxoLabel(op.fluxo_entrega)}) — venda composta: ${SETORES_DE_SEPARACAO.join(' + ')}`.trim(),
    ...destinoNoFrete(f),
    data_prevista: op.data_prevista_entrega || null,
    quantidade_volumes: carga.volumesTotal, peso_total: carga.pesoTotal,
    medida_altura: numero(carga.maior.altura), medida_largura: numero(carga.maior.largura), medida_comprimento: numero(carga.maior.comprimento),
    vinculo_tipo: 'op_os', vinculo_id: op.id, vinculo_desc: `OP ${op.opl}`,
    observacoes: carga.observacoes || null,
    criado_por: usuario?.email, criado_por_nome: usuario?.nome,
  };
}

/** O recado do andamento quando a segunda parte fecha a venda composta. */
export function recadoDaUltimaParte(d: { setor: string; f: FormDaEmbalagem; carga: CargaJunta; freteComCliente: boolean }): string {
  const { f, carga } = d;
  return `Última parte embalada (${d.setor}): ${carga.volumesTotal || 1} volume(s) no total, ${emDuasCasas(carga.pesoTotal)} kg, destino ${destinoCurto(f)}. ${carga.descricao}. `
    + (d.freteComCliente ? 'Frete por conta do cliente (FOB) — liberado direto para o Comercial.' + (fraseDaRetirada(f) ? ' ' + fraseDaRetirada(f) : '') : 'Solicitação de frete único aberta para a Logística cotar.');
}
