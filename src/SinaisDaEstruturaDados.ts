// A leitura do sinal da estrutura (3.1): uma base de cálculo por assinatura (carro + venda), guardada por 10 minutos, lida em fila (uma de cada vez, para não pesar no banco),
// e as respostas de todas as OPs numa consulta só. Leitura que falha diz que falhou: nunca vira "sem estrutura".
import { bancoOp as supabase } from './banco';
import { lerBaseDaEstrutura, calcularDaEstrutura } from './CalculoDaEstrutura';
import { perguntasPendentes, valorSalvo } from './ConfigEstrutura';
import { explicarErroDoBanco } from './ErroDoBanco';
import { lerPaginado } from './LerPaginado';
import { assinaturaDaEstrutura, participaDoSinal, sinalDaBase, type OpDoSinal, type Sinal } from './SinaisDaEstrutura';
import type { Livre } from './LivreTipos';

const VALIDADE = 10 * 60 * 1000;
const bases = new Map<string, { em: number; base: Livre }>();   // livre-ok: a base do cálculo é a da estrutura (CalculoDaEstrutura)

/** Depois de cadastrar estrutura ou responder perguntas: a próxima leitura recalcula. */
export const esquecerSinaisDaEstrutura = (): void => bases.clear();

export async function lerSinaisDaEstrutura(ops: readonly OpDoSinal[]): Promise<{ sinais: Map<string, Sinal>; erro: string }> {
  const sinais = new Map<string, Sinal>();
  try {
    let lista = ops.filter(participaDoSinal);
    // quem chama sem os itens vendidos (a lista do Comercial) os lê aqui
    const semItens = lista.filter((o) => o.itens_vendidos === undefined).map((o) => String(o.id));
    if (semItens.length) {
      const { data, error } = await supabase.from('oples').select('id,itens_vendidos').in('id', semItens);
      if (error) throw error;
      const porId = new Map((data || []).map((x) => [String(x.id), x.itens_vendidos]));
      lista = lista.map((o) => (o.itens_vendidos === undefined ? { ...o, itens_vendidos: porId.get(String(o.id)) || [] } : o));
    }
    const comAssinatura = lista.map((o) => ({ o, sig: assinaturaDaEstrutura(o) })).filter((x) => x.sig);
    if (!comAssinatura.length) return { sinais, erro: '' };
    for (const { o, sig } of comAssinatura) {
      const guardada = bases.get(sig);
      if (guardada && Date.now() - guardada.em < VALIDADE) continue;
      bases.set(sig, { em: Date.now(), base: await lerBaseDaEstrutura(o as Livre) });   // livre-ok: a função recebe o pedaço da OP que usa
    }
    const ids = comAssinatura.map((x) => String(x.o.id));
    const respostas = await lerPaginado<{ opl_id: string; pergunta_id: string; opcao_id: string | null; valor_numerico: number | null }>(() =>
      supabase.from('op_configuracao_respostas').select('opl_id,pergunta_id,opcao_id,valor_numerico').in('opl_id', ids).order('opl_id').order('pergunta_id'));
    const porOp = new Map<string, Record<string, string>>();
    respostas.forEach((r) => { const m = porOp.get(String(r.opl_id)) || {}; m[r.pergunta_id] = valorSalvo(r); porOp.set(String(r.opl_id), m); });
    for (const { o, sig } of comAssinatura) {
      const base = bases.get(sig)!.base;
      let calculado = null;
      if (base.aplicavel) {
        const c = calcularDaEstrutura(base, porOp.get(String(o.id)) || {});
        const nunca = (base.vendidos as { item_id?: string }[]).filter((v) => (base.semEstrutura as string[]).includes(String(v.item_id)) && !c.doRegras.itensCobertos.has(String(v.item_id)));
        calculado = { pendentes: perguntasPendentes(base.perguntas!, c.respostas).length, nunca: nunca.length, semRegra: c.doRegras.semRegra.length };
      }
      const s = sinalDaBase(base as Parameters<typeof sinalDaBase>[0], calculado);
      if (s) sinais.set(String(o.id), s);
    }
    return { sinais, erro: '' };
  } catch (e: unknown) {
    return { sinais, erro: explicarErroDoBanco(e) };
  }
}
