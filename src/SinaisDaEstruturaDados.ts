// A leitura do sinal da estrutura (3.1): uma base de cálculo por assinatura (carro + venda), guardada por 10 minutos, lida em fila (uma de cada vez, para não pesar no banco),
// e as respostas de todas as OPs numa consulta só. Leitura que falha diz que falhou: nunca vira "sem estrutura".
import { bancoOp as supabase } from './banco';
import { lerBaseDaEstrutura, calcularDaEstrutura, textoDaDiferenca } from './CalculoDaEstrutura';
import { mudancaDesdeAFoto, novaFoto, type FotoDaEstrutura } from './BomDefasada';
import { perguntasPendentes, valorSalvo } from './ConfigEstrutura';
import { explicarErroDoBanco } from './ErroDoBanco';
import { lerPaginado } from './LerPaginado';
import { assinaturaDaEstrutura, participaDoSinal, sinalDaBase, type OpDoSinal, type Sinal } from './SinaisDaEstrutura';
import type { Livre } from './LivreTipos';

const VALIDADE = 10 * 60 * 1000;
const bases = new Map<string, { em: number; base: Livre }>();   // livre-ok: a base do cálculo é a da estrutura (CalculoDaEstrutura)

/** Depois de cadastrar estrutura ou responder perguntas: a próxima leitura recalcula. */
export const esquecerSinaisDaEstrutura = (): void => bases.clear();

const doCarroEDaVenda = async (ops: readonly OpDoSinal[]) => {
  let lista = ops.filter(participaDoSinal);
  // quem chama sem os itens vendidos (a lista do Comercial) os lê aqui
  const semItens = lista.filter((o) => o.itens_vendidos === undefined).map((o) => String(o.id));
  if (semItens.length) {
    const { data, error } = await supabase.from('oples').select('id,itens_vendidos').in('id', semItens);
    if (error) throw error;
    const porId = new Map((data || []).map((x) => [String(x.id), x.itens_vendidos]));
    lista = lista.map((o) => (o.itens_vendidos === undefined ? { ...o, itens_vendidos: porId.get(String(o.id)) || [] } : o));
  }
  return lista.map((o) => ({ o, sig: assinaturaDaEstrutura(o) })).filter((x) => x.sig);
};

const respostasPorOp = async (ids: string[]) => {
  const respostas = await lerPaginado<{ opl_id: string; pergunta_id: string; opcao_id: string | null; valor_numerico: number | null }>(() =>
    supabase.from('op_configuracao_respostas').select('opl_id,pergunta_id,opcao_id,valor_numerico').in('opl_id', ids).order('opl_id').order('pergunta_id'));
  const porOp = new Map<string, Record<string, string>>();
  respostas.forEach((r) => { const m = porOp.get(String(r.opl_id)) || {}; m[r.pergunta_id] = valorSalvo(r); porOp.set(String(r.opl_id), m); });
  return porOp;
};

/**
 * PCP 3.4: a foto a gravar junto da lista de material, o que a estrutura pede AGORA para cada OP (lê sem a memória de 10 minutos).
 * OP sem estrutura que se aplique não tem foto. Se a leitura falhar, `erro` diz o motivo e quem chama grava sem foto, avisando.
 */
export async function fotografarEstrutura(ops: readonly OpDoSinal[]): Promise<{ fotos: Map<string, FotoDaEstrutura>; erro: string }> {
  const fotos = new Map<string, FotoDaEstrutura>();
  try {
    const comAssinatura = await doCarroEDaVenda(ops);
    if (!comAssinatura.length) return { fotos, erro: '' };
    const daqui = new Map<string, Livre>();   // livre-ok: a base do cálculo é a da estrutura (CalculoDaEstrutura)
    const porOp = await respostasPorOp(comAssinatura.map((x) => String(x.o.id)));
    for (const { o, sig } of comAssinatura) {
      if (!daqui.has(sig)) daqui.set(sig, await lerBaseDaEstrutura(o as Livre));   // livre-ok: a função recebe o pedaço da OP que usa
      const base = daqui.get(sig)!;
      if (base.aplicavel) fotos.set(String(o.id), novaFoto(o.veiculo_id, calcularDaEstrutura(base, porOp.get(String(o.id)) || {}).linhas));
    }
    return { fotos, erro: '' };
  } catch (e: unknown) {
    return { fotos: new Map(), erro: explicarErroDoBanco(e) };
  }
}

export async function lerSinaisDaEstrutura(ops: readonly OpDoSinal[]): Promise<{ sinais: Map<string, Sinal>; erro: string }> {
  const sinais = new Map<string, Sinal>();
  try {
    const comAssinatura = await doCarroEDaVenda(ops);
    if (!comAssinatura.length) return { sinais, erro: '' };
    for (const { o, sig } of comAssinatura) {
      const guardada = bases.get(sig);
      if (guardada && Date.now() - guardada.em < VALIDADE) continue;
      bases.set(sig, { em: Date.now(), base: await lerBaseDaEstrutura(o as Livre) });   // livre-ok: a função recebe o pedaço da OP que usa
    }
    const porOp = await respostasPorOp(comAssinatura.map((x) => String(x.o.id)));
    for (const { o, sig } of comAssinatura) {
      const base = bases.get(sig)!.base;
      let calculado = null, mudou = '';
      if (base.aplicavel) {
        const c = calcularDaEstrutura(base, porOp.get(String(o.id)) || {});
        const dif = mudancaDesdeAFoto(o.bom_estrutura, c.linhas, o.bom_itens as Parameters<typeof mudancaDesdeAFoto>[2]);
        if (dif.length) mudou = textoDaDiferenca(dif);
        const nunca = (base.vendidos as { item_id?: string }[]).filter((v) => (base.semEstrutura as string[]).includes(String(v.item_id)) && !c.doRegras.itensCobertos.has(String(v.item_id)));
        calculado = { pendentes: perguntasPendentes(base.perguntas!, c.respostas).length, nunca: nunca.length, semRegra: c.doRegras.semRegra.length };
      }
      const s = sinalDaBase(base as Parameters<typeof sinalDaBase>[0], calculado);
      if (s) sinais.set(String(o.id), mudou ? { ...s, mudou } : s);
    }
    return { sinais, erro: '' };
  } catch (e: unknown) {
    return { sinais, erro: explicarErroDoBanco(e) };
  }
}
