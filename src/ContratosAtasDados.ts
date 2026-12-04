// Leitura e gravação das atas e contratos (L2, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md). As regras estão em `ContratosAtas.ts`.
// Leitura recusada devolve `erro`, nunca "nenhum instrumento": a lista vazia e a lista que não carregou são coisas diferentes (a aba diz qual).
// A GRAVAÇÃO só passa pela função do banco `licitacao_instrumento_gravar` (tudo ou nada, confere a licitação, a trava por `atualizado_em` e o "Ver valores"): a tabela não tem política de escrita.
// O valor global mora numa tabela-irmã de acesso restrito (`licitacao_instrumentos_valores`); quem não vê valores recebe a lista sem ele e `valor_global` fica `undefined`.
import { useCallback, useEffect, useState } from 'react';
import { bancoLicitacoes as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { lerPorCodigo, type LeituraDoRegistro } from './RegistroNoEndereco';
import type { Instrumento } from './ContratosAtas';
import type { Json } from './banco/tipos.licitacoes';
import type { Livre } from './LivreTipos';

export type LeituraDosInstrumentos = { lista: Instrumento[]; erro: string; erroValores: string };

/** Junta o valor global (quando a pessoa o lê) em cada instrumento. `valores` = null: quem chama não pediu o valor; o campo fica `undefined`. */
function juntarValores(lista: Livre[], valores: Livre[] | null): Instrumento[] {
  if (!valores) return lista as Instrumento[];
  const porId = new Map(valores.map(v => [v.instrumento_id, v.valor_global === null || v.valor_global === undefined ? null : Number(v.valor_global)]));
  return lista.map(i => ({ ...i, valor_global: porId.has(i.id) ? porId.get(i.id) : null })) as Instrumento[];
}

/** Todos os instrumentos (a tabela é pequena: uma linha por ata ou contrato). `comValores`: a pessoa vê valores e pede o valor global também. */
export async function lerInstrumentos(comValores: boolean): Promise<LeituraDosInstrumentos> {
  try {
    const lista = await lerPaginado(() => supabase.from('licitacao_instrumentos').select('*').order('criado_em', { ascending: false }).order('id'));
    if (!comValores) return { lista: juntarValores(lista, null), erro: '', erroValores: '' };
    try {
      const valores = await lerPaginado(() => supabase.from('licitacao_instrumentos_valores').select('instrumento_id, valor_global').order('instrumento_id'));
      return { lista: juntarValores(lista, valores), erro: '', erroValores: '' };
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) {
      // a lista veio e os valores não: mostra a lista SEM o dinheiro e diz que o dinheiro não foi lido (nunca "valor zero")
      return { lista: juntarValores(lista, null), erro: '', erroValores: String(e?.message || 'sem resposta') };
    }
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { lista: [], erro: String(e?.message || 'sem resposta'), erroValores: '' };
  }
}

/** Um instrumento pelo código (o endereço `#/licitacoes/contrato/<código>` e o aviso do Calendário entram por aqui). */
export async function lerInstrumentoPorCodigo(id: string, comValores: boolean): Promise<LeituraDoRegistro> {
  const r = await lerPorCodigo(supabase.from('licitacao_instrumentos').select('*').eq('id', id).maybeSingle());
  if (!r.registro || !comValores) return r;
  const v = await lerPorCodigo(supabase.from('licitacao_instrumentos_valores').select('valor_global').eq('instrumento_id', id).maybeSingle());
  // o instrumento abre mesmo se o valor falhar: sem o valor global (undefined), e a tela não finge que é zero
  if (v.erro) return r;
  const reg = { ...r.registro, valor_global: v.registro && v.registro.valor_global !== null && v.registro.valor_global !== undefined ? Number(v.registro.valor_global) : null };
  return { registro: reg, erro: '' };
}

// um tipo só (e não duas formas): o projeto não liga o `strictNullChecks`, e sem ele o TypeScript não separa as duas formas pelo `ok`
export type ResultadoDaGravacao = { ok: boolean; id?: string; atualizado_em?: string; semMudanca?: boolean; erro?: string; codigo?: string; reler?: boolean };

/**
 * Grava (id vazio = cria; com o código da licitação dentro de `dados.licitacao_id`) pela função do banco. `atualizadoEm` é o carimbo que a tela leu: se outra
 * pessoa mexeu depois, o banco recusa (LI002) e `reler` diz para a tela reler antes de tentar de novo.
 */
export async function gravarInstrumento(id: string | null, dados: Record<string, unknown>, atualizadoEm: string | null): Promise<ResultadoDaGravacao> {
  const { data, error } = await supabase.rpc('licitacao_instrumento_gravar', { p_id: id as string, p_dados: dados as Json, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  const r: Livre = data;
  if (!r || r.ok !== true) return { ok: false, erro: String(r?.erro || 'O banco não respondeu o que era esperado.'), codigo: r?.codigo, reler: !!r?.reler };
  return { ok: true, id: String(r.id), atualizado_em: String(r.atualizado_em), semMudanca: !!r.sem_mudanca };
}

/**
 * Os instrumentos na casca de Licitações, lidos UMA vez (a tabela é pequena) e partilhados pela aba, pela página do instrumento e pela janela da licitação.
 * `substituir` põe na lista a linha que acabou de ser gravada (ou a relida), sem reler a tabela toda.
 */
export function useInstrumentos(comValores: boolean) {
  const [lista, setLista] = useState<Instrumento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [erroValores, setErroValores] = useState('');

  const recarregar = useCallback(async () => {
    setCarregando(true);
    const r = await lerInstrumentos(comValores);
    if (r.erro) setErro(r.erro);                       // mantém a lista que já estava na tela e diz que a leitura falhou
    else { setErro(''); setLista(r.lista); }
    setErroValores(r.erroValores);
    setCarregando(false);
  }, [comValores]);
  useEffect(() => { recarregar(); }, [recarregar]);

  const substituir = useCallback((linha: Instrumento) => {
    setLista(l => l.some(x => x.id === linha.id) ? l.map(x => x.id === linha.id ? { ...x, ...linha } : x) : [linha, ...l]);
  }, []);

  return { instrumentos: lista, carregando, erro, erroValores, recarregar, substituir };
}
