// Dados INVENTADOS de Financeiro › Contas a receber e Borderôs (etapa 20 do visual novo, terceira fatia): um banco de mentira que guarda o que a tela grava. Nenhum cliente, nota ou valor é real.
const HOJE = '2026-12-24';
const certo = body => ({ status: 200, body }), recusa = (message, code) => ({ status: 400, body: { message, code } });
const conta = (n, o) => ({
  id: 'id-' + n, numero: 'TR-9' + String(n).padStart(4, '0'), empresa: 'ACN', origem: 'nota_parcela', chave: 'K' + n, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, cliente_id: null, cliente_nome: 'PREFEITURA INVENTADA',
  cliente_doc: '11222333000181', entre_empresas: false, nota_numero: 1600 + n, nota_serie: 1, nota_de_servico: false, emissao_dia: '2026-12-12', descricao: null, vencimento: '2027-01-15', vencimento_a_confirmar: false, valor: 1000,
  valor_a_confirmar: false, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira', conta_id: null, antecipado_em: null, antecipacao_taxa: null, antecipacao_liquido: null, nota_cancelada_com_recebimento: false, cancelado_motivo: null,
  cancelado_origem: null, recebido: 0, retido: 0, desconto: 0, juros: 0, atualizado_em: `2026-12-24T10:00:00.${1000 + n}+00:00`, criado_em: '2026-12-12T10:00:00Z', orgao: false, aceite_dia: null, liquidacao_dia: null, bordero_id: null, bordero: null,
  bordero_situacao: null, ...o,
});
const contas = () => [
  conta(1, { cliente_nome: 'ALFA SEGURANCA INVENTADA', cliente_doc: '10111222000133', vencimento: '2026-12-20', valor: 1000 }),
  conta(2, { cliente_nome: 'BETA TELECOM INVENTADA', cliente_doc: '99888777000166', empresa: 'DETECH', vencimento: '2026-12-28', valor: 500 }),
  conta(3, { cliente_nome: 'GAMA COMERCIO INVENTADO', cliente_doc: '20111222000133', vencimento: null, vencimento_a_confirmar: true, origem: 'nota_sem_parcela', parcela_n: 0, parcela_numero: null, valor: 700 }),
  conta(4, { cliente_nome: 'DELTA VIATURAS INVENTADA', cliente_doc: '30111222000133', vencimento: '2027-02-10', valor: 3000, onde: 'antecipado', conta_id: 'C-ACN1', antecipado_em: '2026-12-10', antecipacao_taxa: 90, antecipacao_liquido: 2910, bordero_id: 'bo2', bordero: 'BA-90002', bordero_situacao: 'creditado' }),
  conta(5, { cliente_nome: 'EPSILON OBRAS INVENTADA', cliente_doc: '40111222000133', vencimento: '2027-01-05', valor: 2000, recebido: 600, retido: 117.3 }),
  conta(6, { cliente_nome: 'ZETA ANTIGA INVENTADA', vencimento: '2026-11-20', valor: 80, antes_do_inicio: true }),
  conta(7, { cliente_nome: 'DETECH (outra empresa do grupo)', cliente_doc: '22333444000155', vencimento: '2027-01-20', valor: 70, entre_empresas: true }),
  conta(8, { cliente_nome: 'ETA RECEBIDA INVENTADA', situacao: 'recebido', valor: 50, recebido: 50 }),
  conta(9, { cliente_nome: 'TETA CANCELADA INVENTADA', situacao: 'cancelado', valor: 60, cancelado_origem: 'pessoa', cancelado_motivo: 'lançada em dobro' }),
  conta(10, { cliente_nome: 'PREFEITURA INVENTADA DE CIDADE A', orgao: true, emissao_dia: '2026-12-02', vencimento: '2027-01-01', vencimento_a_confirmar: true, origem: 'nota_sem_parcela', valor: 1500 }),
  conta(11, { cliente_nome: 'PREFEITURA INVENTADA DE CIDADE A', orgao: true, emissao_dia: '2026-12-05', aceite_dia: '2026-12-15', vencimento: '2027-01-14', valor: 900, recebido: 100 }),
  conta(12, { cliente_nome: 'IOTA NO BORDERO INVENTADA', cliente_doc: '50111222000133', vencimento: '2027-01-25', valor: 800, bordero_id: 'bo1', bordero: 'BA-90001', bordero_situacao: 'montado' }),
  conta(13, { cliente_nome: 'KAPA SERVICOS INVENTADA', cliente_doc: '60111222000133', origem: 'manual', nota_de_servico: true, descricao: 'Manutenção inventada', vencimento: '2027-02-20', valor: 350, xml_guardado: true, valor_a_confirmar: true }),
  conta(14, { cliente_nome: 'LAMBDA NOTA CANCELADA INVENTADA', cliente_doc: '70111222000133', vencimento: '2027-01-08', valor: 400, recebido: 40, nota_cancelada_com_recebimento: true }),
];
const PRAZOS = [{ documento: '10111222000133', cliente_nome: 'ALFA SEGURANCA INVENTADA', prazo_dias: 45, sobrepoe_nota: true, orgao_publico: false }, { documento: '11222333000181', cliente_nome: 'PREFEITURA INVENTADA DE CIDADE A', prazo_dias: 30, sobrepoe_nota: true, orgao_publico: true }];
const MEDIAS = [{ documento: '11222333000181', cliente_nome: 'PREFEITURA INVENTADA DE CIDADE A', contas: 2, dias_emissao: 41, dias_aceite: 28 }];
const baixa = (id, o) => ({ id, dia: '2026-12-20', conta_id: 'C-ACN1', recebido: 100, retido: 0, desconto: 0, juros: 0, observacao: null, por: 'Pessoa Um', estornada_em: null, estorno_motivo: null, comprovante: null, comprovante_nome: null, ...o });
const baixas = () => ({ 'id-5': [baixa('b1', { recebido: 600, retido: 117.3, observacao: 'imposto na fonte' }), baixa('b2', { recebido: 10, estornada_em: '2026-12-21T10:00:00Z', estorno_motivo: 'valor errado' })], 'id-11': [baixa('b3', { comprovante: 'privado:contas-a-receber/id-11/recibo-inventado.pdf', comprovante_nome: 'recibo-inventado.pdf' })], 'id-14': [baixa('b4', { recebido: 40 })] });
const SEM_XML = { total: 2, linhas: [{ empresa: 'ACN', numero: 4321, servico: false, dia: '2026-12-05', ops: 'A9999.2612/01' }, { empresa: 'ACN', numero: 77, servico: true, dia: '2026-12-09', ops: 'A9998.2612' }] };
const banco = (id, empresa, apelido, ativo = true) => ({ id, empresa, apelido, banco_codigo: '000', banco_nome: 'BANCO INVENTADO', agencia: '1', conta: '1', tipo: 'corrente', chave_pix: null, observacao: null, ativo });
const BANCOS = [banco('C-ACN1', 'ACN', 'Banco A ACN'), banco('C-ACN2', 'ACN', 'Banco B ACN'), banco('C-DET', 'DETECH', 'Banco A DETECH'), banco('C-OFF', 'ACN', 'Conta antiga', false)];
const bordero = (id, numero, o) => ({ id, numero, empresa: 'ACN', conta_id: 'C-ACN1', situacao: 'montado', observacao: null, creditado_dia: null, bruto: null, liquido: null, cancelado_motivo: null, criado_em: '2026-12-24T10:00:00Z', por: 'Pessoa Um', atualizado_em: `2026-12-24T10:00:00.${id.length}${id.slice(-1)}+00:00`, qtd: 1, a_creditar: 800, historico: null, ...o });
const item = (id, numero, saldo, o) => ({ titulo_id: id, numero, cliente_nome: 'IOTA NO BORDERO INVENTADA', cliente_doc: '50111222000133', nota_numero: 1612, nota_de_servico: false, parcela_n: 1, parcelas_total: 1, chave: '42261200000000000000000000000000000000000001', vencimento: '2027-01-25', situacao: 'aberto', onde: 'carteira', neste: true, saldo, bruto: null, liquido: null, ...o });
const borderos = () => ({
  lista: [bordero('bo1', 'BA-90001', { observacao: 'antecipação inventada' }), bordero('bo2', 'BA-90002', { situacao: 'creditado', creditado_dia: '2026-12-10', bruto: 3000, liquido: 2910, a_creditar: null }), bordero('bo3', 'BA-90003', { situacao: 'cancelado', cancelado_motivo: 'banco recusou', a_creditar: null, qtd: 0 })],
  itens: { bo1: [item('id-12', 'TR-90012', 800)], bo2: [item('id-4', 'TR-90004', 3000, { cliente_nome: 'DELTA VIATURAS INVENTADA', onde: 'antecipado', bruto: 3000, liquido: 2910 })], bo3: [] },
});

function criar({ poucas = false } = {}) {
  const b = { gravacoes: [], falha: {}, recusar: {}, contas: poucas ? [] : contas(), baixas: baixas(), borderos: borderos(), semXml: SEM_XML };
  const corpoDe = r => { try { return JSON.parse(r.postData() || '{}'); } catch { return {}; } };
  const ruim = { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
  b.ler = (url, r) => {
    if (/rpc\/financeiro_bordero_ler/.test(url)) {
      if (b.falha.borderos) return ruim;
      const id = corpoDe(r).p_id; if (!id) return certo({ borderos: b.borderos.lista, itens: null });
      return certo({ borderos: b.borderos.lista.filter(x => x.id === id).map(x => ({ ...x, historico: [{ em: '2026-12-24T10:00:00Z', por: 'Pessoa Um', texto: 'Borderô montado.' }] })), itens: b.borderos.itens[id] || [] });
    }
    if (/rpc\/financeiro_receber_ler/.test(url)) {
      const ids = corpoDe(r).p_ids, base = { hoje: HOJE, inicio: '2026-12-01', prazos: PRAZOS, medias: MEDIAS, sem_xml: b.semXml };
      if (ids && ids.length) return b.falha.detalhe ? ruim : certo({ ...base, titulos: b.contas.filter(t => ids.includes(t.id)).map(t => ({ ...t, historico: [{ em: '2026-12-12T10:00:00Z', por: 'Sistema', acao: 'criado', texto: 'Nasceu da nota inventada.' }, ...(t.feitos || [])], baixas: b.baixas[t.id] || [] })) });
      return b.falha.contas ? ruim : certo({ ...base, titulos: b.contas });
    }
    if (/\/rest\/v1\/contas_bancarias/.test(url)) return b.falha.bancos ? ruim : certo(BANCOS);
    if (/centro_custo_fechamentos/.test(url)) return b.falha.fechamentos ? ruim : certo([]);
    if (/\/rest\/v1\/financeiro_receber/.test(url)) return { status: 200, headers: { 'content-range': '0-0/1' }, body: [] };
    return null;
  };
  const mexe = (id, m, texto) => { const t = b.contas.find(x => x.id === id); if (t) Object.assign(t, m, { atualizado_em: `2026-12-24T12:00:00.${1000 + b.gravacoes.length}+00:00`, feitos: [...(t.feitos || []), { em: '2026-12-24T12:00:00Z', por: 'Pessoa Um', acao: 'x', texto }] }); return t; };
  b.gravar = (url, metodo, corpo) => {
    const nome = (/rpc\/(\w+)/.exec(url) || /rest\/v1\/(\w+)/.exec(url) || [])[1]; let p = {}; try { p = JSON.parse(corpo || '{}'); } catch { /* arquivo */ } p = p.p ?? p;
    if (nome) b.gravacoes.push({ nome, p }); if (/audit_log/.test(url)) return { status: 201, body: [] };
    if (b.recusar[nome]) { const x = b.recusar[nome]; delete b.recusar[nome]; return recusa(...x); }
    if (nome === 'financeiro_receber_gravar') {
      const t0 = b.contas.find(x => x.id === p.id);
      if (p.acao === 'receber') { (b.baixas[p.id] ??= []).push(baixa('bn' + b.gravacoes.length, { dia: p.dia, conta_id: p.conta_id, recebido: Number(p.recebido), retido: Number(p.retido || 0) })); }
      const nova = p.acao === 'receber' ? { recebido: t0.recebido + Number(p.recebido), retido: t0.retido + Number(p.retido || 0), ...(t0.recebido + Number(p.recebido) + t0.retido + Number(p.retido || 0) >= t0.valor ? { situacao: 'recebido' } : {}) }
        : p.acao === 'vencimento' ? { vencimento: p.vencimento, vencimento_a_confirmar: false } : p.acao === 'cancelar' ? { situacao: 'cancelado', cancelado_origem: 'pessoa', cancelado_motivo: p.motivo } : p.acao === 'reabrir' ? { situacao: 'aberto', cancelado_origem: null, cancelado_motivo: null }
          : p.acao === 'aceite' ? { aceite_dia: p.dia || null } : p.acao === 'liquidacao' ? { liquidacao_dia: p.dia || null } : p.acao === 'valor' ? { valor: Number(p.valor), valor_a_confirmar: false } : p.acao === 'onde' ? { onde: p.onde, conta_id: p.conta_id || null } : {};
      const t = mexe(p.id, nova, `Ação ${p.acao} inventada.`); return certo({ ok: true, id: p.id || 'novo', numero: t?.numero || 'TR-99999', recalculadas: p.acao === 'prazo' ? 3 : 0 });
    }
    if (nome === 'financeiro_receber_refazer') return certo({ notas: 12, criados: 2, cancelados: 0, nao_lidas: 0 });
    if (nome === 'financeiro_bordero_gravar') {
      const x = b.borderos.lista.find(v => v.id === p.id);
      if (p.acao === 'montar') { b.borderos.lista.unshift(bordero('bo9', 'BA-90009', { qtd: p.titulos.length, a_creditar: 2000 })); b.borderos.itens.bo9 = p.titulos.map(id => { const t = b.contas.find(c => c.id === id); mexe(id, { bordero_id: 'bo9', bordero: 'BA-90009', bordero_situacao: 'montado' }, 'Entrou no borderô.'); return item(id, t.numero, t.valor, { cliente_nome: t.cliente_nome }); }); return certo({ ok: true, id: 'bo9', numero: 'BA-90009' }); }
      if (p.acao === 'creditar') Object.assign(x, { situacao: 'creditado', creditado_dia: p.dia, bruto: x.a_creditar, liquido: Number(p.liquido) });
      if (p.acao === 'cancelar') Object.assign(x, { situacao: 'cancelado', cancelado_motivo: p.motivo });
      if (p.acao === 'tirar') { b.borderos.itens[p.id] = b.borderos.itens[p.id].filter(i => i.titulo_id !== p.titulo_id); mexe(p.titulo_id, { bordero_id: null, bordero: null, bordero_situacao: null }, 'Saiu do borderô.'); }
      return certo({ ok: true, id: p.id, numero: x?.numero });
    }
    if (/\/storage\/v1\/object\/sign\//.test(url)) return certo({ signedURL: '/object/sign/x?token=zz' });
    if (/\/storage\/v1\/object\//.test(url)) return certo({ Key: 'x', Id: 'inventado' });
    return null;
  };
  return b;
}
module.exports = { criar, HOJE, simular: criar().ler };
