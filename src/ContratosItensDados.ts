// Leitura e gravação dos itens, dos empenhos e das entregas da ata ou do contrato (L3a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md; as entregas são da L3b, no mesmo dia). As regras estão em
// `ContratosItens.ts` (itens e empenhos) e `ContratosEntregas.ts` (entregas).
// Leitura recusada devolve `erro`, nunca "nenhum item", "nenhum empenho" ou "nenhuma entrega": a lista vazia e a lista que não carregou são coisas diferentes (a tela diz qual).
// A LEITURA da página é uma função do banco só (`licitacao_instrumento_detalhe`): itens, empenhos (com as entregas e as linhas de cada um) e aditivos (L4a, com as linhas dos de quantidade)
// de uma vez, com o preço só para quem vê valores. Os aditivos são gravados por `ContratosAditivosDados.ts`.
// L4b (01/12/2026): a mesma leitura traz as notas fiscais da ata (`notas`; o valor da nota e o recebido só para quem vê valores); resposta sem a lista de notas vale como leitura incompleta, nunca como
// "nenhuma nota". As notas são gravadas por `ContratosNotasDados.ts` (`licitacao_nota_gravar` e `licitacao_nota_cancelar`).
// L4c (01/12/2026): a mesma leitura traz os documentos da ata (`documentos`: só os que a pessoa pode ver) e QUANTOS ela não vê (`documentos_ocultos`: os que mostram valores, para quem não tem a caixa
// "Ver valores"); resposta sem a lista de documentos ou sem esse número vale como leitura incompleta, nunca como "nenhum documento". O PDF e o XML da nota (`pdf_arquivo`, `xml_arquivo`…) agora
// também só vêm para quem vê valores. Os documentos são gravados por `ContratosDocumentosDados.ts` (`licitacao_documento_gravar` e `licitacao_documento_cancelar`).
// A GRAVAÇÃO só passa pelas funções do banco `licitacao_itens_gravar`, `licitacao_empenho_gravar`, `licitacao_empenho_cancelar`, `licitacao_entrega_gravar` e `licitacao_entrega_cancelar`
// (tudo ou nada, travam o instrumento, conferem o saldo e o que falta entregar, a trava por `atualizado_em` e o "Ver valores"): as tabelas não têm política de escrita.
import { useCallback, useEffect, useRef, useState } from 'react';
import { bancoLicitacoes as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { quantidadesDosItens } from './FormacaoCalculo';
import { formacaoDaLicitacao } from './FormacaoDaLicitacao';
import { origemDaFormacao, textoDaColagemDaFormacao } from './ContratosItens';
import type {
  AvisoDoEmpenho, Empenho, Entrega, EntradaDoHistoricoDaEntrega, EntradaDoHistoricoDoEmpenho, ItemDoInstrumento, LinhaDaEntrega, LinhaDoEmpenho, ResumoDeEntregas, ResumoDeSaldo,
} from './ContratosItens';
import type { AvisoDaEntrega } from './ContratosEntregas';
import type { Aditivo } from './ContratosAditivos';
import { normalizarAditivo } from './ContratosAditivosDados';
import type { Nota } from './ContratosNotas';
import { normalizarNota } from './ContratosNotasDados';
import type { DocumentoDaAta } from './ContratosDocumentos';
import { normalizarDocumento } from './ContratosDocumentosDados';
import type { Json } from './banco/tipos.licitacoes';
import type { Livre } from './LivreTipos';

const numeroOuNulo = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : Number(v));
// texto que o banco devolve (ou nulo): o mesmo `?? null` de sempre, só dito em tipo para a normalização das entregas não precisar de `any` (a trava do `any` explícito, 30/11/2026)
const txt = (v: unknown): string | null => (v ?? null) as string | null;

/** O item como o banco o devolve, com os números como número (o preço só existe para quem vê valores: a chave não vem para os outros). */
export function normalizarItem(x: Livre): ItemDoInstrumento {
  const item: ItemDoInstrumento = {
    id: String(x.id), instrumento_id: String(x.instrumento_id), ordem: Number(x.ordem) || 0, numero: x.numero ?? null, descricao: String(x.descricao ?? ''), unidade: String(x.unidade ?? 'un'),
    quantidade_registrada: Number(x.quantidade_registrada), situacao: x.situacao === 'retirado' ? 'retirado' : 'ativo', observacao: x.observacao ?? null,
    criado_por_nome: x.criado_por_nome ?? null, criado_em: String(x.criado_em ?? ''), atualizado_por_nome: x.atualizado_por_nome ?? null, atualizado_em: String(x.atualizado_em ?? ''),
  };
  if ('valor_unitario' in x) item.valor_unitario = numeroOuNulo(x.valor_unitario);
  return item;
}
export function normalizarLinha(x: Livre): LinhaDoEmpenho {
  const linha: LinhaDoEmpenho = { id: String(x.id), empenho_id: String(x.empenho_id), item_id: String(x.item_id), quantidade: Number(x.quantidade) };
  if ('valor_unitario' in x) linha.valor_unitario = numeroOuNulo(x.valor_unitario);
  return linha;
}
export function normalizarLinhaDaEntrega(x: Record<string, unknown>): LinhaDaEntrega {
  return { id: String(x.id), entrega_id: String(x.entrega_id), item_id: String(x.item_id), quantidade: Number(x.quantidade) };
}
export function normalizarEntrega(x: Record<string, unknown>): Entrega {
  return {
    id: String(x.id), instrumento_id: String(x.instrumento_id), empenho_id: String(x.empenho_id), numero: Number(x.numero) || 0, data_entrega: String(x.data_entrega ?? ''),
    quem_recebeu: txt(x.quem_recebeu), observacao: txt(x.observacao),
    situacao: x.situacao === 'cancelada' ? 'cancelada' : 'ativa', motivo_cancelamento: txt(x.motivo_cancelamento), cancelado_em: txt(x.cancelado_em), cancelado_por_nome: txt(x.cancelado_por_nome),
    historico: Array.isArray(x.historico) ? (x.historico as EntradaDoHistoricoDaEntrega[]) : null,
    criado_por_nome: txt(x.criado_por_nome), criado_em: String(x.criado_em ?? ''), atualizado_por_nome: txt(x.atualizado_por_nome), atualizado_em: String(x.atualizado_em ?? ''),
    linhas: Array.isArray(x.linhas) ? x.linhas.map(normalizarLinhaDaEntrega) : [],
  };
}
export function normalizarEmpenho(x: Livre): Empenho {
  return {
    id: String(x.id), instrumento_id: String(x.instrumento_id), numero_ne: String(x.numero_ne ?? ''), forma: x.forma ?? null, orgao: x.orgao ?? null,
    data_emissao: x.data_emissao ?? null, recebida_em: x.recebida_em ?? null, prazo_dias: numeroOuNulo(x.prazo_dias), prazo_unidade: x.prazo_unidade ?? null, data_limite: x.data_limite ?? null,
    local_entrega: x.local_entrega ?? null, observacao: x.observacao ?? null,
    situacao: x.situacao === 'cancelado' ? 'cancelado' : 'ativo', motivo_cancelamento: x.motivo_cancelamento ?? null, cancelado_em: x.cancelado_em ?? null, cancelado_por_nome: x.cancelado_por_nome ?? null,
    historico: Array.isArray(x.historico) ? (x.historico as EntradaDoHistoricoDoEmpenho[]) : null,
    criado_por_nome: x.criado_por_nome ?? null, criado_em: String(x.criado_em ?? ''), atualizado_por_nome: x.atualizado_por_nome ?? null, atualizado_em: String(x.atualizado_em ?? ''),
    linhas: Array.isArray(x.linhas) ? x.linhas.map(normalizarLinha) : [],
    entregas: Array.isArray(x.entregas) ? x.entregas.map(normalizarEntrega) : [],
  };
}

export type DetalheDoInstrumento = {
  itens: ItemDoInstrumento[]; empenhos: Empenho[];
  /** Os aditivos da ata (ativos e cancelados), em ordem de número. L4a. */
  aditivos: Aditivo[];
  /** As notas fiscais da ata (ativas e canceladas), a mais nova primeiro; o valor da nota e o recebido só vêm para quem vê valores. L4b. */
  notas: Nota[];
  /** Os documentos da ata (ativos e cancelados) que esta pessoa pode ver, o mais novo primeiro. L4c. */
  documentos: DocumentoDaAta[];
  /** Quantos documentos ATIVOS esta pessoa não vê (mostram valores e ela não tem a caixa "Ver valores"); 0 para quem vê valores. A tela diz só "N documentos ocultos". L4c. */
  documentosOcultos: number;
  /** O banco diz se esta pessoa vê valores (quem não vê recebe tudo sem a chave de preço). */
  veValores: boolean;
};
export type LeituraDoDetalhe = { detalhe: DetalheDoInstrumento | null; erro: string };

/** Os itens, os empenhos (com as linhas), os aditivos, as notas fiscais e os documentos de uma ata ou de um contrato, numa chamada só. Resposta sem a lista de aditivos, de notas ou de documentos é leitura incompleta (nunca "nenhum aditivo", "nenhuma nota" ou "nenhum documento"). */
export async function lerDetalheDoInstrumento(instrumentoId: string): Promise<LeituraDoDetalhe> {
  try {
    const { data, error } = await supabase.rpc('licitacao_instrumento_detalhe', { p_id: instrumentoId });
    if (error) return { detalhe: null, erro: explicarErroDoBanco(error) };
    const d: Livre = data;
    if (!d || !Array.isArray(d.itens) || !Array.isArray(d.empenhos) || !Array.isArray(d.aditivos) || !Array.isArray(d.notas) || !Array.isArray(d.documentos) || typeof d.documentos_ocultos !== 'number') {
      return { detalhe: null, erro: 'O banco não respondeu o que era esperado.' };
    }
    return {
      detalhe: {
        itens: d.itens.map(normalizarItem), empenhos: d.empenhos.map(normalizarEmpenho), aditivos: d.aditivos.map(normalizarAditivo), notas: d.notas.map(normalizarNota),
        documentos: d.documentos.map(normalizarDocumento), documentosOcultos: Math.max(0, Math.floor(d.documentos_ocultos)), veValores: d.ve_valores === true,
      },
      erro: '',
    };
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { detalhe: null, erro: String(e?.message || 'sem resposta') };
  }
}

/**
 * Os itens, os empenhos e os aditivos da página do instrumento, lidos quando ela abre e de novo depois de cada gravação (`recarregar`). A leitura que falha mantém o que já estava na tela e
 * diz que falhou (`erro`); a resposta de uma leitura antiga que chega depois da de agora é descartada. Com `null` (a janela do cadastro de uma ata NOVA) não lê nada.
 */
export function useDetalheDoInstrumento(instrumentoId: string | null) {
  const [detalhe, setDetalhe] = useState<DetalheDoInstrumento | null>(null);
  const [carregando, setCarregando] = useState(!!instrumentoId);
  const [erro, setErro] = useState('');
  const sequencia = useRef(0);

  const recarregar = useCallback(async () => {
    // sem ata (a janela do cadastro de uma ata NOVA usa o mesmo gancho) não há o que ler
    if (!instrumentoId) return;
    const minha = ++sequencia.current;
    setCarregando(true);
    const r = await lerDetalheDoInstrumento(instrumentoId);
    if (minha !== sequencia.current) return;
    if (r.detalhe) { setDetalhe(r.detalhe); setErro(''); } else setErro(r.erro);
    setCarregando(false);
  }, [instrumentoId]);
  // outra ata na mesma página: o que estava na tela era da anterior, não se mostra enquanto a nova não chega
  useEffect(() => { setDetalhe(null); setErro(''); if (instrumentoId) recarregar(); else setCarregando(false); }, [recarregar, instrumentoId]);

  return { detalhe, carregando, erro, recarregar };
}

// um tipo só (e não duas formas): o TypeScript não separa as duas formas pelo `ok` neste projeto (o mesmo motivo de `ResultadoDaGravacao` em ContratosAtasDados.ts)
export type ResultadoDosItens = { ok: boolean; novos?: number; alterados?: number; retirados?: number; reativados?: number; semMudanca?: boolean; erro?: string; codigo?: string; reler?: boolean };
export type ResultadoDoEmpenho = { ok: boolean; id?: string; atualizado_em?: string; semMudanca?: boolean; avisos?: AvisoDoEmpenho[]; erro?: string; codigo?: string; reler?: boolean };

const semResposta = 'O banco não respondeu o que era esperado.';

/** Grava itens (novos, alterados, retirados ou de volta à lista) de uma vez: tudo ou nada. Item com `id` é alterado e, se leva `atualizado_em`, só se ninguém mexeu nele depois. */
export async function gravarItens(instrumentoId: string, itens: Record<string, unknown>[]): Promise<ResultadoDosItens> {
  const { data, error } = await supabase.rpc('licitacao_itens_gravar', { p_instrumento_id: instrumentoId, p_itens: itens as Json });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  const r: Livre = data;
  if (!r || r.ok !== true) return { ok: false, erro: String(r?.erro || semResposta), codigo: r?.codigo, reler: !!r?.reler };
  return { ok: true, semMudanca: !!r.sem_mudanca, novos: Number(r.novos) || 0, alterados: Number(r.alterados) || 0, retirados: Number(r.retirados) || 0, reativados: Number(r.reativados) || 0 };
}

/** O que a leitura da formação de preço devolve para a janela: as linhas prontas para conferir, ou o motivo de não haver (`tom` diz se foi erro de leitura ou só falta de formação com itens). */
export type LeituraDaFormacao =
  | { ok: true; texto: string; total: number; origem: string }
  | { ok: false; tom: 'erro' | 'atencao'; erro: string };

/**
 * Lê a formação de preço da licitação e monta as linhas do edital para a janela "Puxar da formação de preço" (as regras estão em `ContratosItens.ts`; a escolha da formação, em `FormacaoDaLicitacao.ts`).
 * Só lê: nada é gravado aqui; quem grava é a janela, pelo mesmo `gravarItens` da colagem. Leitura recusada diz que foi recusada, nunca "sem formação".
 */
export async function lerItensDaFormacao(licitacaoId: string): Promise<LeituraDaFormacao> {
  try {
    const { formacao, erro } = await formacaoDaLicitacao(licitacaoId);
    if (erro) return { ok: false, tom: 'erro', erro: `Não foi possível ler a Formação de Preço: ${explicarErroDoBanco(erro)}` };
    if (!formacao || formacao.itens.length === 0) {
      return { ok: false, tom: 'atencao', erro: 'Esta licitação não tem Formação de Preço com itens para puxar. Cadastre os itens com "Colar lista de itens" ou "Adicionar item".' };
    }
    const { texto, total } = textoDaColagemDaFormacao(quantidadesDosItens(formacao.itens, formacao.parametros_globais));
    return { ok: true, texto, total, origem: origemDaFormacao(formacao) };
  } catch (e) {
    return { ok: false, tom: 'erro', erro: `Não foi possível ler a Formação de Preço: ${explicarErroDoBanco(e)}` };
  }
}

function lerResultadoDoEmpenho(data: unknown): ResultadoDoEmpenho {
  const r = data as Livre;
  if (!r || r.ok !== true) return { ok: false, erro: String(r?.erro || semResposta), codigo: r?.codigo, reler: !!r?.reler };
  const avisos: AvisoDoEmpenho[] = Array.isArray(r.avisos) ? r.avisos.map((a: Livre) => ({ codigo: String(a?.codigo ?? ''), texto: String(a?.texto ?? '') })).filter((a: AvisoDoEmpenho) => a.texto) : [];
  return { ok: true, id: r.id ? String(r.id) : undefined, atualizado_em: r.atualizado_em ? String(r.atualizado_em) : undefined, semMudanca: !!r.sem_mudanca, avisos };
}

/**
 * Registra (id vazio, com `instrumento_id` dentro de `dados`) ou altera um empenho. O banco trava a ata, confere o saldo de verdade (a tela pode estar velha) e devolve `avisos`
 * (adesão acima do limite, ata parada, data fora da vigência), que avisam e não impedem. `atualizadoEm` é o carimbo que a tela leu: se outra pessoa mexeu depois, o banco recusa e `reler` diz para reler.
 */
export async function gravarEmpenho(id: string | null, dados: Record<string, unknown>, atualizadoEm: string | null): Promise<ResultadoDoEmpenho> {
  // `id` nulo = empenho novo e `atualizadoEm` nulo = sem carimbo para conferir: a função aceita os dois (os tipos gerados só dizem `string`), por isso a anotação
  const { data, error } = await supabase.rpc('licitacao_empenho_gravar', { p_id: id as string, p_dados: dados as Json, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDoEmpenho(data);
}

/** Cancela o empenho (devolve o saldo; nada se apaga). O motivo é obrigatório (5 letras ou mais). O banco recusa o empenho que já tem entrega ativa (LE042): cancele as entregas antes. */
export async function cancelarEmpenho(id: string, motivo: string, atualizadoEm: string | null): Promise<ResultadoDoEmpenho> {
  const { data, error } = await supabase.rpc('licitacao_empenho_cancelar', { p_id: id, p_motivo: motivo, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDoEmpenho(data);
}

// ── as entregas (L3b) ──
// `completa` = o empenho ficou todo entregue com esta entrega; `avisos` = o dia fora do esperado (antes de recebermos o empenho, depois da data limite): avisam e não impedem.
export type ResultadoDaEntrega = { ok: boolean; id?: string; numero?: number; atualizado_em?: string; semMudanca?: boolean; avisos?: AvisoDaEntrega[]; completa?: boolean; erro?: string; codigo?: string; reler?: boolean };

function lerResultadoDaEntrega(data: unknown): ResultadoDaEntrega {
  const r = (data ?? null) as Record<string, unknown> | null;
  if (!r || r.ok !== true) return { ok: false, erro: String(r?.erro || semResposta), codigo: r?.codigo as string | undefined, reler: !!r?.reler };
  const avisos: AvisoDaEntrega[] = Array.isArray(r.avisos) ? r.avisos.map(a => ({ codigo: String(a?.codigo ?? ''), texto: String(a?.texto ?? '') })).filter((a: AvisoDaEntrega) => a.texto) : [];
  return { ok: true, id: r.id ? String(r.id) : undefined, numero: r.numero !== undefined && r.numero !== null ? Number(r.numero) : undefined, atualizado_em: r.atualizado_em ? String(r.atualizado_em) : undefined, semMudanca: !!r.sem_mudanca, avisos, completa: r.completa === true };
}

/**
 * Registra (id vazio, com `empenho_id` dentro de `dados`) ou corrige uma entrega de um empenho. O banco trava a ata, confere o que falta entregar de verdade (a tela pode estar velha: LG030) e devolve
 * `avisos` e `completa`. `atualizadoEm` é o carimbo que a tela leu da entrega: se outra pessoa mexeu depois, o banco recusa e `reler` diz para reler.
 */
export async function gravarEntrega(id: string | null, dados: Record<string, unknown>, atualizadoEm: string | null): Promise<ResultadoDaEntrega> {
  // `id` nulo = entrega nova e `atualizadoEm` nulo = sem carimbo para conferir: a função aceita os dois (os tipos gerados só dizem `string`), por isso a anotação
  const { data, error } = await supabase.rpc('licitacao_entrega_gravar', { p_id: id as string, p_dados: dados as Json, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDaEntrega(data);
}

/** Cancela a entrega (o que ela tinha entregue volta a faltar; nada se apaga). O motivo é obrigatório (5 letras ou mais). */
export async function cancelarEntrega(id: string, motivo: string, atualizadoEm: string | null): Promise<ResultadoDaEntrega> {
  const { data, error } = await supabase.rpc('licitacao_entrega_cancelar', { p_id: id, p_motivo: motivo, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDaEntrega(data);
}

// ── o resumo para a lista da aba Contratos e Atas (só quantidades) ──
export type LeituraDosSaldos = { saldos: Record<string, ResumoDeSaldo>; entregas: Record<string, ResumoDeEntregas>; erro: string };
export async function lerSaldosDosInstrumentos(): Promise<LeituraDosSaldos> {
  try {
    const { data, error } = await supabase.rpc('licitacao_instrumentos_saldos');
    if (error) return { saldos: {}, entregas: {}, erro: explicarErroDoBanco(error) };
    if (!Array.isArray(data)) return { saldos: {}, entregas: {}, erro: 'O banco não respondeu o que era esperado.' };
    const saldos: Record<string, ResumoDeSaldo> = {};
    const entregas: Record<string, ResumoDeEntregas> = {};
    for (const x of data as Livre[]) {
      const id = String(x.instrumento_id);
      saldos[id] = {
        itens: Number(x.itens) || 0, esgotados: Number(x.esgotados) || 0, unidades: Number(x.unidades) || 0, registrada: Number(x.registrada) || 0,
        empenhada: Number(x.empenhada) || 0, adesao: Number(x.adesao) || 0, empenhos: Number(x.empenhos) || 0,
      };
      // L3b: os empenhos ativos com item por entregar, os que já passaram da data limite e o prazo mais antigo deles (pode já ter passado)
      entregas[id] = { abertas: Number(x.entregas_abertas) || 0, atrasadas: Number(x.entregas_atrasadas) || 0, proxima: x.proxima_entrega ? String(x.proxima_entrega) : null };
    }
    return { saldos, entregas, erro: '' };
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { saldos: {}, entregas: {}, erro: String(e?.message || 'sem resposta') };
  }
}

/** O resumo de saldo e de entregas de cada instrumento, lido uma vez quando a lista abre (`ativo`). Instrumento sem item não aparece nos mapas: a lista diz "sem itens". */
export function useSaldosDosInstrumentos(ativo: boolean) {
  const [saldos, setSaldos] = useState<Record<string, ResumoDeSaldo>>({});
  const [entregas, setEntregas] = useState<Record<string, ResumoDeEntregas>>({});
  const [erro, setErro] = useState('');
  const [lido, setLido] = useState(false);
  useEffect(() => {
    if (!ativo) return;
    let vivo = true;
    lerSaldosDosInstrumentos().then(r => {
      if (!vivo) return;
      if (r.erro) setErro(r.erro); else { setSaldos(r.saldos); setEntregas(r.entregas); setErro(''); setLido(true); }
    });
    return () => { vivo = false; };
  }, [ativo]);
  return { saldos, entregas, erro, lido };
}
