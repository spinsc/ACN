// O texto do e-mail ao Fiscal quando OPs são liberadas para a nota (ou reenviadas depois de uma devolução). Um e-mail por liberação, com todas as OPs dela.
// Puro, sem banco: src/__tests__/regras/email_ao_fiscal.test.ts. O envio está em EmailAoFiscal.ts.
import { escHtml } from './EscaparHtml';

export type OpDoEmail = { opl: string; cliente_nome?: string | null; data_prevista_entrega?: string | null; seriais_equipamentos?: string | null; valor_total?: number | null };

const dia = (d: string | null | undefined) => (d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : '—');
const reais = (v: number | null | undefined) => (v != null ? `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '—');

export function assuntoDoEmailAoFiscal(ops: readonly OpDoEmail[], reenvio: boolean): string {
  const quais = ops.length === 1 ? `OP/OS ${ops[0].opl}` : `${ops.length} OPs (${ops.slice(0, 3).map(o => o.opl).join(', ')}${ops.length > 3 ? '…' : ''})`;
  return reenvio ? `${quais} reenviada${ops.length > 1 ? 's' : ''} ao Fiscal após correção` : `${quais} liberada${ops.length > 1 ? 's' : ''} para emissão de NF`;
}

export function corpoDoEmailAoFiscal(ops: readonly OpDoEmail[], quem: string, reenvio: boolean): string {
  const linhas = ops.map(o => `<tr>
      <td><strong>${escHtml(o.opl)}</strong></td>
      <td>${escHtml(o.cliente_nome || '—')}</td>
      <td>${dia(o.data_prevista_entrega)}</td>
      <td>${escHtml(o.seriais_equipamentos || '—').replace(/\n/g, '<br>')}</td>
      <td>${reais(o.valor_total)}</td>
    </tr>`).join('');
  return `<h2>${reenvio ? 'Reenviado ao Fiscal após a correção do Comercial' : 'Liberado para emissão de NF'}</h2>
    <table cellpadding="6" border="1" style="border-collapse:collapse">
      <tr><th>OP/OS</th><th>Cliente</th><th>Entrega prevista</th><th>Números de série</th><th>Valor total</th></tr>
      ${linhas}
    </table>
    <p>${reenvio ? 'Devolvida' : 'Liberada'} por ${escHtml(quem || '—')}.${ops.length > 1 ? ` ${ops.length} OPs prontas para a nota.` : ' Pronta para a emissão da Nota Fiscal.'}</p>`;
}
