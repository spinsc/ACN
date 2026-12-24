// O e-mail automático ao Fiscal (Onda 0 do PLANO_COMERCIAL.md, 0.6; decisão do Matheus em 24/12/2026: sai em TODO caminho de liberação). Antes só saía pela janela da OP:
// pela lista, pelo lote e pelo reenvio o Fiscal não era avisado. A falha não desfaz a liberação, mas nunca é calada: quem chama mostra a frase em vermelho.
import { bancoOp as supabase } from './banco';
import { anexarValoresDasOps } from './OpValores';
import { assuntoDoEmailAoFiscal, corpoDoEmailAoFiscal, type OpDoEmail } from './EmailAoFiscalTexto';

const DESTINO_PADRAO = 'fiscal@acn.com.br';

/** Devolve '' quando o e-mail saiu (ou não havia o que avisar), ou a frase do que não saiu. */
export async function enviarEmailAoFiscal({ ids, quem, reenvio = false }: { ids: readonly string[]; quem: string; reenvio?: boolean }): Promise<string> {
  if (!ids.length) return '';
  try {
    const { data: lidas, error } = await supabase.from('oples')
      .select('id,opl,cliente_nome,data_prevista_entrega,seriais_equipamentos').in('id', [...ids]);
    if (error || !lidas?.length) return `não consegui ler as OPs (${error?.message || 'não encontradas'})`;
    const comValor = await anexarValoresDasOps(lidas.map(o => ({ ...o, id: String(o.id) })));
    const ops = comValor.ops as unknown as OpDoEmail[];
    const { data: cfg } = await supabase.from('configuracoes_sistema').select('valor').eq('chave', 'email_fiscal_destino').maybeSingle();
    const { data, error: erroEnvio } = await supabase.functions.invoke('send-email', {
      body: { to: cfg?.valor || DESTINO_PADRAO, subject: assuntoDoEmailAoFiscal(ops, reenvio), html: corpoDoEmailAoFiscal(ops, quem, reenvio) },
    });
    if (erroEnvio || data?.error) return String(erroEnvio?.message || data?.error);
    return '';
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return String(e?.message || e);
  }
}
