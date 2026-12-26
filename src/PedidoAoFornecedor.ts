// O pedido de compra que segue por e-mail ao fornecedor MARCADO, na hora de confirmar a compra (decisão do Matheus em 26/12/2026). Regras puras: quem recebe, o que
// cada um recebe (só os itens que venceu) e o texto. Nada do que é interno vai no e-mail (centro de custo, justificativa da vencedora, outras cotações, OP).
import { linhasDoPerfil, rotuloDaEmpresa, type PerfilDaEmpresa } from './Empresas';

export type VencedoraLida = { cotacao_id: string; itens?: number[] | null };
export type PedidoParaEnviar = {
  numero_pedido?: string | null; numero_oc?: string | null; empresa?: string | null; descricao_material?: string | null;
  quantidade?: number | string | null; quantidade_comprada?: number | string | null; itens?: unknown; vencedoras?: unknown; vencedora_id?: string | null; forma_recebimento?: string | null;
  data_prevista_recebimento?: string | null;
};
export type CotacaoVencedora = {
  id: string; fornecedor_id: string | null; fornecedor_nome?: string | null; condicao_pagamento?: string | null; prazo_entrega?: string | null;
  frete_tipo?: string | null; frete_valor?: number | string | null; desconto_valor?: number | string | null; outras_taxas?: number | string | null;
  servicos?: { descricao?: string | null; valor?: number | string | null }[] | null; valor_unitario?: number | string | null;
  itens?: { indice: number; valor_unitario?: number | string | null }[] | null; valor?: number | string | null;
};
export type FornecedorParaEnviar = { id: string; nome: string; email: string | null; recebe_pedido_automatico: boolean };
export type LinhaDoPedido = { nome: string; quantidade: number; unidade: string; valorUnitario: number | null };
export type DataCombinada = { cotacao_id?: string | null; fornecedor?: string | null; data_prevista?: string | null };
export type Envio = {
  fornecedor: FornecedorParaEnviar; email: string; linhas: LinhaDoPedido[]; cotacoes: CotacaoVencedora[];
  /** Venceu só uma parte do que cotou: frete, desconto e taxas da cotação não são somados (valem conforme a cotação). */
  parcial: boolean;
  /** A data combinada deste fornecedor (AAAA-MM-DD), quando há. */
  data: string | null;
};

const num = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; };

export const emailValido = (v: unknown): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v ?? '').trim());

/** As cotações vencedoras do pedido: a lista por item (`vencedoras`) e, sem ela, a vencedora única. */
export function vencedorasParaEnviar(p: PedidoParaEnviar): VencedoraLida[] {
  const lista = Array.isArray(p.vencedoras) ? (p.vencedoras as VencedoraLida[]).filter(v => v && v.cotacao_id) : [];
  if (lista.length) return lista;
  return p.vencedora_id ? [{ cotacao_id: p.vencedora_id, itens: null }] : [];
}

/** Os itens de UM fornecedor (as posições que ele venceu; sem posições = o pedido inteiro), na quantidade que foi comprada. */
export function linhasDoFornecedor(p: PedidoParaEnviar, posicoes: Set<number> | null, cotacoes: CotacaoVencedora[]): LinhaDoPedido[] {
  const lista = (Array.isArray(p.itens) ? p.itens : []) as Record<string, unknown>[];
  const valorCotado = (indice: number): number | null => {
    for (const c of cotacoes) { const x = (c.itens || []).find(i => i.indice === indice); const v = num(x?.valor_unitario); if (v != null) return v; }
    return null;
  };
  if (lista.length) {
    return lista.map((i, indice) => ({ i, indice })).filter(({ indice }) => !posicoes || posicoes.has(indice))
      .filter(({ i }) => String(i?.nome ?? '').trim())
      .map(({ i, indice }) => ({
        nome: String(i.nome).trim(), quantidade: num(i.quantidade_comprada) ?? num(i.quantidade) ?? 1, unidade: String(i.unidade ?? '').trim(),
        valorUnitario: valorCotado(indice) ?? num(i.valor_unitario),
      }));
  }
  const nome = String(p.descricao_material ?? '').trim();
  if (!nome) return [];
  return [{ nome, quantidade: num(p.quantidade_comprada) ?? num(p.quantidade) ?? 1, unidade: '', valorUnitario: num(cotacoes[0]?.valor_unitario) }];
}

/**
 * Para quem o pedido sai: um envio por FORNECEDOR marcado (mesmo que tenha vencido mais de um item em cotações diferentes).
 * Marcado sem e-mail válido não some: volta em `semEmail`, para a tela dizer.
 */
export function enviosDoPedido(
  p: PedidoParaEnviar, cotacoes: CotacaoVencedora[], fornecedores: FornecedorParaEnviar[], datas: DataCombinada[] = [],
): { envios: Envio[]; semEmail: string[]; semItens: string[] } {
  const grupos = new Map<string, { cotacoes: CotacaoVencedora[]; posicoes: Set<number> | null }>();
  for (const v of vencedorasParaEnviar(p)) {
    const c = cotacoes.find(x => x.id === v.cotacao_id);
    if (!c?.fornecedor_id) continue;   // cotação antiga, sem cadastro: não há marca para ler
    const g = grupos.get(c.fornecedor_id) ?? { cotacoes: [], posicoes: new Set<number>() };
    g.cotacoes.push(c);
    if (!v.itens?.length) g.posicoes = null;
    else if (g.posicoes) for (const i of v.itens) g.posicoes.add(i);
    grupos.set(c.fornecedor_id, g);
  }
  const envios: Envio[] = [], semEmail: string[] = [], semItens: string[] = [];
  for (const [id, g] of grupos) {
    const f = fornecedores.find(x => x.id === id);
    if (!f?.recebe_pedido_automatico) continue;
    if (!emailValido(f.email)) { semEmail.push(f.nome); continue; }
    const linhas = linhasDoFornecedor(p, g.posicoes, g.cotacoes);
    if (!linhas.length) { semItens.push(f.nome); continue; }
    const data = datas.find(d => g.cotacoes.some(c => c.id === d.cotacao_id) || d.fornecedor === f.nome)?.data_prevista ?? p.data_prevista_recebimento ?? null;
    const posicoes = g.posicoes;
    const parcial = !!posicoes && g.cotacoes.some(c => (c.itens || []).some(i => !posicoes.has(i.indice)));
    envios.push({ fornecedor: f, email: String(f.email).trim(), linhas, cotacoes: g.cotacoes, parcial, data: data ? String(data).slice(0, 10) : null });
  }
  return { envios, semEmail, semItens };
}

export const assuntoDoPedido = (p: PedidoParaEnviar, substitui = false): string =>
  `${substitui ? 'ATUALIZAÇÃO — ' : ''}Pedido de compra ${p.numero_oc || p.numero_pedido || ''} — ${rotuloDaEmpresa(p.empresa)}`.replace(/\s+/g, ' ').trim();

/** O texto que o histórico do pedido guarda quando o e-mail sai. É por ele que se sabe que o fornecedor já recebeu este pedido antes. */
export const textoDoEnvio = (nome: string, email: string): string => `Pedido enviado por e-mail a ${nome} (${email}).`;
export const jaEnviadoA = (historico: { motivo?: string | null }[], nome: string): boolean => historico.some(h => String(h.motivo || '').startsWith(`Pedido enviado por e-mail a ${nome} (`));

const esc = (v: unknown): string => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const reais = (v: number): string => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBR = (d: string): string => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${m[3]}/${m[2]}/${m[1]}` : d; };

/** O que o fornecedor lê. Os preços são os do próprio fornecedor; sem preço por item, o e-mail diz "conforme a cotação". */
export function corpoDoPedido(p: PedidoParaEnviar, e: Envio, perfil: PerfilDaEmpresa | null, quem: { nome?: string | null; email?: string | null }, substitui = false): string {
  const temValor = e.linhas.every(l => l.valorUnitario != null);
  const soma = temValor ? e.linhas.reduce((s, l) => s + (l.valorUnitario as number) * l.quantidade, 0) : 0;
  const extras: [string, number][] = [];
  for (const c of e.parcial ? [] : e.cotacoes) {
    if (c.frete_tipo === 'pago' && num(c.frete_valor)) extras.push(['Frete', num(c.frete_valor) as number]);
    for (const s of c.servicos || []) if (num(s.valor)) extras.push([String(s.descricao || 'Serviço'), num(s.valor) as number]);
    if (num(c.outras_taxas)) extras.push(['Outras taxas', num(c.outras_taxas) as number]);
    if (num(c.desconto_valor)) extras.push(['Desconto', -(num(c.desconto_valor) as number)]);
  }
  const total = soma + extras.reduce((s, [, v]) => s + v, 0);
  const condicoes = [...new Set(e.cotacoes.map(c => String(c.condicao_pagamento || '').trim()).filter(Boolean))];
  const coleta = p.forma_recebimento === 'coleta';
  const linha = (l: LinhaDoPedido) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #ddd">${esc(l.nome)}</td>`
    + `<td style="padding:6px 8px;border-bottom:1px solid #ddd;text-align:right">${esc(l.quantidade.toLocaleString('pt-BR'))}${l.unidade ? ' ' + esc(l.unidade) : ''}</td>`
    + (temValor ? `<td style="padding:6px 8px;border-bottom:1px solid #ddd;text-align:right">${reais(l.valorUnitario as number)}</td><td style="padding:6px 8px;border-bottom:1px solid #ddd;text-align:right">${reais((l.valorUnitario as number) * l.quantidade)}</td>` : '')
    + '</tr>';
  const comprador = linhasDoPerfil(perfil);
  return `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">
<p>Prezados,</p>
<p>Segue o nosso <strong>pedido de compra ${esc(p.numero_oc || p.numero_pedido)}</strong>.</p>
${substitui ? '<p><strong>Atenção: este pedido substitui o que foi enviado antes com o mesmo número.</strong> Vale só esta versão.</p>' : ''}
${comprador.length ? `<p><strong>Comprador (faturar para)</strong><br>${comprador.map(esc).join('<br>')}</p>` : ''}
<table style="border-collapse:collapse;width:100%">
<tr style="background:#f1f5f9"><th style="padding:6px 8px;text-align:left">Item</th><th style="padding:6px 8px;text-align:right">Quantidade</th>${temValor ? '<th style="padding:6px 8px;text-align:right">Valor unitário</th><th style="padding:6px 8px;text-align:right">Total</th>' : ''}</tr>
${e.linhas.map(linha).join('\n')}
</table>
${temValor ? `${extras.map(([nome, v]) => `<div style="text-align:right">${esc(nome)}: ${reais(v)}</div>`).join('')}<p style="text-align:right"><strong>${e.parcial ? 'Total dos itens' : 'Total do pedido'}: ${reais(total)}</strong></p>${e.parcial ? '<p>Frete, descontos e outras taxas conforme a cotação.</p>' : ''}` : '<p>Valores conforme a cotação aprovada.</p>'}
${condicoes.length ? `<p><strong>Condição de pagamento:</strong> ${esc(condicoes.join(' · '))}</p>` : ''}
<p><strong>${coleta ? 'Nosso comprador vai buscar' : 'Entrega combinada'}:</strong> ${e.data ? esc(dataBR(e.data)) : 'a combinar'}</p>
<p>Informe o número do pedido na nota fiscal. Dúvidas e confirmação de recebimento: ${esc(quem.nome || 'Compras')}${quem.email ? ` &lt;${esc(quem.email)}&gt;` : ''}.</p>
<p>Atenciosamente,<br>${esc(quem.nome || 'Compras')}</p>
</div>`;
}
