// Dados INVENTADOS de Cartões e Mercado Livre (etapa 20 do visual novo, sexta fatia): um banco de mentira que guarda o que a tela grava. Nada é real.
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }, HOJE = dia(0), agora = () => new Date().toISOString();
const mes = n => { const d = new Date(+HOJE.slice(0, 4), +HOJE.slice(5, 7) - 1 + n, 1); return d.toLocaleDateString('sv-SE'); }, MES = mes(0);
const certo = body => ({ status: 200, body }), recusa = (message, code = 'P0001') => ({ status: 400, body: { message, code } });
const id = n => '0000000c-0000-4000-8000-' + String(n).padStart(12, '0');
const CARTOES = () => [
  { id: id(1), empresa: 'ACN', apelido: 'Compras Inventado', banco: 'Banco Falso', final4: '1111', dia_fechamento: 31, dia_vencimento: 5, ativo: true },
  { id: id(2), empresa: 'DETECH', apelido: 'Outro Inventado', banco: null, final4: '2222', dia_fechamento: 1, dia_vencimento: 17, ativo: true },
  { id: id(3), empresa: 'ACN', apelido: 'Velho Inventado', banco: null, final4: '3333', dia_fechamento: 5, dia_vencimento: 12, ativo: false }];
const pg = (n, valor, o = {}) => ({ id: id(100 + n), estorno: false, pedido_id: null, cotacao_id: null, descricao: null, fornecedor: 'Fornecedor Inventado ' + n, forma: 'credito', cartao_id: id(1), mercado_livre: false, parcelas: 1, dia_compra: HOJE,
  empresa: 'ACN', empresa_compra: 'ACN', conta_fixa_id: null, cancelado_em: null, _valor: valor, _mes: MES, ...o });
const PAGAMENTOS = () => [pg(1, 100, { pedido_id: id(10), mercado_livre: true }), pg(2, 50.5, { descricao: 'Seguro inventado', empresa_compra: null }), pg(3, 30, { pedido_id: id(11), cartao_id: id(2), empresa: 'DETECH' }),
  pg(4, 52.1, { descricao: 'Assinatura inventada', conta_fixa_id: 'f1' }), pg(5, -80, { estorno: true, descricao: 'Crédito livre inventado' }), pg(6, -60, { estorno: true, descricao: 'Crédito ligado inventado' }), pg(7, 12, { descricao: 'Gasto do mês passado', _mes: mes(-1) })];
const es = (n, o = {}) => ({ id: id(500 + n), numero: 'ES-900' + n, cartao_id: id(1), empresa: 'ACN', pagamento_id: null, descricao: 'Devolução inventada ' + n, fornecedor: 'Fornecedor Inventado', dia_compra: HOJE, fatura_ref: MES, valor: 80, data_esperada: null,
  situacao: 'esperado', credito_id: null, valor_recebido: null, recebido_em: null, cancelado_motivo: null, atualizado_em: agora(), criado_em: agora(), historico: [], ...o });
const ESTORNOS = () => [es(1, { dia_compra: mes(-6), fatura_ref: mes(-6), valor: 100 }), es(2, { data_esperada: dia(10) }), es(3, { valor: 60, situacao: 'recebido', credito_id: id(106), valor_recebido: 60 }), es(4, { situacao: 'cancelado', cancelado_motivo: 'trocou o produto' })];
const nota = (numero, o = {}) => ({ chave: String(numero).padStart(44, '4'), numero, serie: 1, emitente_nome: 'VENDEDOR INVENTADO LTDA', emissao_dia: HOJE, valor: 100, cancelada: false, titulos: [], ...o });
const ml = (n, valor, o = {}) => ({ compra: 'c' + n, tipo: 'pedido', pagamento_id: 'g' + n, pedido_id: id(700 + n), cotacao_id: 'k' + n, numero_pedido: 'PC-9000' + n, fornecedor: 'Mercado Livre', descricao: 'Material inventado ' + n, forma: 'credito', cartao_id: id(1), cartao: 'Compras Inventado',
  parcelas: 1, dia: dia(-n), empresa: 'ACN', empresa_compra: 'ACN', estorno: false, valor, comprador: 'Pessoa Inventada', fatura_mes: MES, notas: [], sem_nota: null, cobranca: null, ...o });
const COMPRAS = () => [ml(1, 80, { empresa: 'DETECH', empresa_compra: 'ACN' }), ml(2, 20), ml(3, 50, { forma: '', cartao_id: '', cartao: '', pagamento_id: '', fatura_mes: '' }), ml(4, -5, { tipo: 'gasto', pedido_id: '', cotacao_id: '', numero_pedido: '', descricao: 'Estorno inventado', estorno: true }),
  ml(5, 100, { forma: 'pix', cartao_id: '', cartao: '', fatura_mes: '', notas: [nota(701, { titulos: [{ numero: 'TP-90001', situacao: 'aberto', no_cartao: false }] })] }), ml(6, 40, { sem_nota: { motivo: 'pessoa física', por: 'Pessoa Dois', em: HOJE } }),
  ml(7, 11, { cobranca: { id: 'cob7', identificacao: 'ML 777' } }), ml(8, 22, { cobranca: { id: 'cob7', identificacao: 'ML 777' } })];
const TITULO = { id: 'tf', numero: 'TP-90100', chave: `cartao:${id(2)}:${MES}`, situacao: 'aberto', valor: 30, origem: 'cartao_fatura' };

function criar({ verValores = true } = {}) {
  const b = { cartoes: CARTOES(), pagamentos: PAGAMENTOS(), estornos: ESTORNOS(), compras: COMPRAS(), titulos: [], falha: {}, gravacoes: [], verValores };
  const vivos = () => b.pagamentos.filter(p => !p.cancelado_em);
  b.ler = (url, r) => {
    const falhou = n => b.falha[n] && { status: 500, body: { code: 'XX000', message: 'falhou de propósito' } };
    if (/rpc\/ml_ler/.test(url)) return falhou('ml') || certo({ ver_valores: b.verValores, compras: b.compras.map(c => ({ ...c, valor: b.verValores ? c.valor : null })) });
    if (/rpc\/ml_notas_candidatas/.test(url)) { const p = JSON.parse(r.postData() || '{}'); return falhou('candidatas') || certo({ candidatas: p.p_busca && !/801/.test(p.p_busca) ? [] : [{ ...nota(801), empresa: 'ACN', valor: 80, pelo_numero: true, ja_ligada: true }] }); }
    if (/\/rest\/v1\/cartoes\?/.test(url)) return falhou('cartoes') || certo(b.cartoes);
    if (/\/rest\/v1\/cartao_estornos\?/.test(url)) return falhou('estornos') || certo(b.estornos);
    if (/\/rest\/v1\/compras_pagamentos_valores\?/.test(url)) return certo(b.verValores ? vivos().map(p => ({ pagamento_id: p.id, valor: p._valor, parcelas_valores: [p._valor] })) : []);
    if (/\/rest\/v1\/compras_pagamentos_parcelas\?/.test(url)) return certo(vivos().map(p => ({ pagamento_id: p.id, n: 1, fatura_mes: p._mes, vencimento: p._mes.slice(0, 8) + '17' })));
    if (/\/rest\/v1\/compras_pagamentos\?/.test(url)) return falhou('cartoes') || certo(vivos());
    if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) return certo([{ id: id(10), numero_pedido: 'PC-9910', status_compra: 'Comprado' }, { id: id(11), numero_pedido: 'PC-9911', status_compra: 'Comprado' }]);
    if (/\/rest\/v1\/financeiro_titulos\?/.test(url)) return falhou('titulos') || certo(b.titulos);
    if (/\/rest\/v1\/centros_custo(\?|$)/.test(url)) return certo([{ id: 'cc-adm', codigo: '1.01', nome: 'ADMINISTRATIVO INVENTADO', parent_id: null, ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null, empresa: null }]);
    return null;
  };
  b.gravar = (url, metodo, corpo) => {
    const nome = (url.match(/\/rpc\/(\w+)/) || url.match(/\/v1\/(\w+)/) || [])[1] || '', p = corpo && /^[[{]/.test(corpo) ? JSON.parse(corpo) : {};
    if (!/audit_log|logs_|ver_como|token|auth/.test(nome)) b.gravacoes.push({ nome, metodo, p });
    if (b.falha.gravar && !/audit_log/.test(nome)) { const [code, m] = b.falha.gravar; return recusa(m, code); }
    const q = p.p || p;
    if (nome === 'cartao_fatura_fechar') { b.titulos = [{ ...TITULO, chave: `cartao:${p.p_cartao}:${p.p_mes}` }]; return certo({ id: 'tf', numero: 'TP-90100' }); }
    if (nome === 'compra_pagamento_cancelar') { b.pagamentos.find(x => x.id === p.p_id).cancelado_em = agora(); return certo({ ok: true }); }
    if (nome === 'compra_pagamento_gravar') { if (q.pedido_id) { const c = b.compras.find(x => x.pedido_id === q.pedido_id); if (c) c.forma = q.forma; } else b.pagamentos.push(pg(200 + b.gravacoes.length, q.estorno ? -q.valor : +q.valor, { descricao: q.descricao, cartao_id: q.cartao_id, estorno: q.estorno })); return certo({ id: 'novo', corrigiu: false }); }
    if (nome === 'cartao_linha_valor') { const x = b.pagamentos.find(y => y.id === p.p_id); const antes = x._valor; x._valor = p.p_valor; return certo({ ok: true, antes }); }
    if (nome === 'cartao_estorno_gravar') {
      let x = b.estornos.find(y => y.id === q.id); if (q.acao === 'esperar') { x = es(9, { descricao: q.descricao, valor: +q.valor, cartao_id: q.cartao_id }); b.estornos.push(x); }
      if (q.acao === 'editar') Object.assign(x, { valor: +q.valor, descricao: q.descricao }); if (q.acao === 'cancelar') Object.assign(x, { situacao: 'cancelado', cancelado_motivo: q.motivo }); if (q.acao === 'desligar') Object.assign(x, { situacao: 'esperado', credito_id: null, valor_recebido: null });
      if (q.acao === 'ligar') Object.assign(x, { situacao: 'recebido', credito_id: q.credito_id, valor_recebido: -b.pagamentos.find(y => y.id === q.credito_id)._valor });
      return certo({ ok: true, id: x.id, numero: x.numero, avisos: q.acao === 'ligar' && x.valor !== x.valor_recebido ? ['valor_diferente'] : [] });
    }
    if (nome === 'ml_cobranca_juntar') { for (const c of b.compras) if (q.compras.includes(c.compra)) c.cobranca = { id: 'cob1', identificacao: q.identificacao }; return certo({ id: 'cob1' }); }
    if (nome === 'ml_cobranca_desfazer') { for (const c of b.compras) if (c.cobranca?.id === p.p_id) c.cobranca = null; return certo({ ok: true }); }
    if (nome === 'ml_sem_nota_gravar') { b.compras.find(c => c.compra === p.p_compra).sem_nota = p.p_motivo ? { motivo: p.p_motivo, por: 'ZZTESTE', em: HOJE } : null; return certo({ ok: true }); }
    if (nome === 'ml_nota_ligar') { const c = b.compras.find(x => x.compra === q.compra); if (q.acao === 'desligar') c.notas = c.notas.filter(n => n.chave !== q.chave); else c.notas.push(nota(801, { chave: q.chave })); return certo({ ok: true, avisos: [] }); }
    if (nome === 'cartoes') { if (metodo === 'POST') b.cartoes.push({ ...CARTOES()[0], ...(Array.isArray(p) ? p[0] : p), id: id(4) }); else { const alvo = b.cartoes.find(c => url.includes(c.id)); if (alvo) Object.assign(alvo, p); } return { status: metodo === 'POST' ? 201 : 200, body: [{ id: id(4) }] }; }
    return { status: metodo === 'POST' ? 201 : 200, body: [] };
  };
  return b;
}
module.exports = { criar, id, dia, mes, MES };
