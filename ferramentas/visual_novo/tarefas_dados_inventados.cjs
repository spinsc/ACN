// Dados INVENTADOS de Financeiro › Pagamentos de terceiros, Tarefas e Pendências (etapa 20 do visual novo, quinta fatia): um banco de mentira que guarda o que a tela grava. Nada é real.
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }, agora = () => new Date().toISOString();
const certo = body => ({ status: 200, body }), recusa = (message, code = 'P0001') => ({ status: 400, body: { message, code } });
const id = n => '0000000d-0000-4000-8000-' + String(n).padStart(12, '0');
const pg = (n, status, o = {}) => ({ id: id(n), numero: 'PT-9000' + n, status, favorecido: 'PRESTADOR INVENTADO ' + n, documento: '00000000000191', valor: 100 * n, vencimento: dia(20), forma: 'pix', tipo: 'servico', dados_pagamento: 'chave pix inventada', nota_fiscal: '7' + n,
  empresa: null, programado_para: null, pago_em: null, pago_por: null, motivo_retorno: null, observacao: null, solicitante_nome: 'Pessoa Inventada', criado_em: dia(-5) + 'T12:00:00Z', status_desde: dia(-2) + 'T12:00:00Z', atualizado_em: agora(),
  historico: [{ em: dia(-5) + 'T12:00:00Z', por: 'Pessoa Inventada', detalhe: 'pediu o pagamento' }], titulo_id: null, titulo_numero: null, prestador_id: id(500),
  resumo: [{ id: id(600 + n), numero: 'TS-9000' + n, tipo: 'Plotagem', ligacao_tipo: 'op', ligacao_rotulo: `A900${n}.2612/01`, valor: 100 * n }], ...o });
const PAGAMENTOS = () => [pg(1, 'solicitado', { vencimento: dia(-3), observacao: 'Observação inventada' }), pg(2, 'solicitado', { vencimento: dia(2) }), pg(3, 'em_analise'), pg(4, 'aceito', { empresa: 'ACN', titulo_id: id(704), titulo_numero: 'TP-90004' }),
  pg(5, 'programado', { empresa: 'DETECH', titulo_id: id(705), titulo_numero: 'TP-90005', programado_para: dia(4) }), pg(6, 'pago', { empresa: 'ACN', pago_em: dia(-1), pago_por: 'Pessoa Dois' }), pg(7, 'devolvido', { motivo_retorno: 'falta a nota inventada' }),
  pg(8, 'cancelado', { motivo_retorno: 'pedido repetido' }), pg(9, 'pago', { empresa: 'ACN', pago_em: dia(-60), status_desde: dia(-60) + 'T12:00:00Z' })];
const ANEXOS = () => PAGAMENTOS().filter(p => p.numero !== 'PT-90001').map((p, i) => ({ id: 'an' + i, pagamento_id: p.id, nome: 'nota_inventada.pdf', url: 'privado:terceiros/pagamentos/x/nota.pdf', tipo: 'nota_fiscal', criado_em: agora(), criado_por: 'Pessoa Inventada' }));
const EU = 'ZZTESTE';
const tf = (n, etapa, vence, o = {}) => ({ id: id(800 + n), titulo: 'Tarefa inventada ' + n, descricao: null, etapa, data_vencimento: vence, responsavel_nome: EU, responsavel_email: 'zzteste@teste.local', tipo_id: null, recorrencia: null, recorrencia_ativa: true, participantes: [], observacoes: [],
  criado_por: 'zzteste@teste.local', criado_por_nome: EU, criado_em: agora(), atualizado_em: agora(), concluido_em: null, atraso_motivo: null, atraso_registrado_em: null, gerada_de_id: null, ...o });
const TAREFAS = vencidasMinhas => [tf(1, 'A Fazer', dia(0), { descricao: 'Descrição inventada', tipo_id: 'tp1', recorrencia: 'mensal', observacoes: [{ texto: 'Anotação inventada', usuario: 'Pessoa Dois', hora: agora() }] }), tf(2, 'Em Andamento', dia(1)), tf(3, 'Concluído', dia(-9)), tf(4, 'A Fazer', null),
  tf(5, 'A Fazer', dia(-2), { responsavel_nome: vencidasMinhas ? EU : 'Pessoa Dois' }), ...(vencidasMinhas ? [tf(6, 'Em Andamento', dia(-1))] : [])];
const vg = (n, status, o = {}) => ({ id: id(900 + n), titulo: 'Viagem inventada ' + n, status, data_saida: dia(1), saida: 'ACN', paradas: [{ texto: 'Cidade Inventada - SC' }], equipe: [{ nome: 'Pessoa Um' }, { nome: 'Pessoa Dois' }], veiculo_nome: 'Van inventada', veiculo_placa: 'ZZZ0Z00', vinculos: [{ tipo: 'op', id: 'x', descricao: 'A9001.2612 — inventada' }],
  total_orcamento: 1400, verba_total: null, verba_liberada_em: null, verba_liberada_valor: null, verba_empresa: null, custo_real: null, comprovantes: [], custos: { hora_saida: '07:00' }, historico: [], status_desde: dia(-10) + 'T12:00:00Z', criado_em: dia(-15) + 'T12:00:00Z', atualizado_em: dia(-10) + 'T12:00:00Z', ...o });
const VIAGENS = () => { const paga = { verba_total: 500, verba_liberada_em: dia(-12) + 'T12:00:00Z', verba_liberada_valor: 500 }; return [vg(1, 'provisionamento', { verba_total: 800 }), vg(2, 'provisionamento', { data_saida: dia(12) }), vg(3, 'finalizada', paga), vg(4, 'finalizada', { ...paga, custo_real: { combustivel: 180 } }), vg(5, 'provisionamento', { ...paga })]; };
function criar(o = {}) {
  const b = { gravacoes: [], falha: {}, veTudo: true, pagamentos: PAGAMENTOS(), anexos: ANEXOS(), tarefas: TAREFAS(o.vencidas), tipos: [{ id: 'tp1', nome: 'Guia inventada', ativo: true, cor: null }], anexosDaTarefa: [{ id: 'at1', tarefa_id: id(801), nome: 'guia_inventada.pdf', url: 'privado:x', tamanho: 2048, criado_por: 'zzteste@teste.local', criado_por_nome: EU, criado_em: agora() }], viagens: VIAGENS() };
  const cai = n => (b.falha[n] ? { status: 500, body: { message: 'leitura inventada recusada' } } : null);
  b.ler = url => {
    let u = url; try { u = decodeURIComponent(url); } catch { /* segue como veio */ }
    if (/auth_usuarios\?/.test(u) && /ve_todas_tarefas_financeiro/.test(u)) return cai('permissao') || certo([{ ve_todas_tarefas_financeiro: b.veTudo, perfil: 'Financeiro' }]);
    const t = /\/rest\/v1\/([a-z_]+)\?/.exec(u)?.[1], de = campo => new RegExp(campo + '=eq\\.([\\w-]+)').exec(u)?.[1];
    if (t === 'terceiros_pagamentos') return cai('pagamentos') || certo(b.pagamentos);
    if (t === 'terceiros_pagamento_anexos') return cai('anexos') || certo(de('pagamento_id') ? b.anexos.filter(a => a.pagamento_id === de('pagamento_id')) : b.anexos);
    if (t === 'financeiro_tarefas') return cai('tarefas') || certo(de('id') ? b.tarefas.filter(x => x.id === de('id')) : b.tarefas);
    if (t === 'financeiro_tipos_tarefa') return certo(b.tipos.filter(x => x.ativo));
    if (t === 'financeiro_tarefa_anexos') return cai('anexosDaTarefa') || certo(b.anexosDaTarefa.filter(a => a.tarefa_id === de('tarefa_id')));
    if (t === 'viagens') return cai('viagens') || certo(b.viagens);
    return null;
  };
  b.gravar = (url, metodo, corpo) => {
    const u = decodeURIComponent(url), p = (() => { try { return JSON.parse(corpo || '{}'); } catch { return {}; } })(), nome = /\/rpc\/([a-z_]+)/.exec(u)?.[1] || /\/rest\/v1\/([a-z_]+)/.exec(u)?.[1] || (/\/storage\//.test(u) ? 'arquivo' : u), alvo = /[?&]id=eq\.([\w-]+)/.exec(u)?.[1];
    if (nome === 'audit_log') return { status: 201, body: [] };
    if (!/^(terceiros_|financeiro_t|arquivo|mencoes)/.test(nome)) return null;
    b.gravacoes.push({ nome, metodo, p, alvo });
    if (b.falha.gravar) return recusa(b.falha.gravar);
    if (nome === 'arquivo') return certo({ Key: 'x', path: 'x', id: 'x' });
    if (nome === 'terceiros_pagamento_mover' || nome === 'terceiros_pagamento_cancelar') {
      const x = b.pagamentos.find(k => k.id === p.p_id), para = p.p_para || 'cancelado', d = p.p_dados || {};
      if (p.p_de && x.status !== p.p_de) return recusa('Alguém mexeu neste pagamento antes de você. Atualize a tela.', 'TP002');
      Object.assign(x, { status: para, status_desde: agora() }, para === 'aceito' ? { empresa: d.empresa, titulo_id: id(799), titulo_numero: 'TP-90799' } : {}, d.motivo || p.p_motivo ? { motivo_retorno: d.motivo || p.p_motivo } : {}); return certo({ ...x });
    }
    const mexe = l => { if (metodo === 'POST') { const novos = (Array.isArray(p) ? p : [p]).map((k, i) => ({ ...k, id: id(950 + l.length + i), ativo: true })); l.push(...novos); return { status: 201, body: /limit|object/.test(u) ? novos[0] : novos.length === 1 && nome === 'financeiro_tarefas' ? novos[0] : novos }; }
      const i = l.findIndex(k => k.id === alvo); if (metodo === 'DELETE') l.splice(i, 1); else if (i >= 0) l[i] = { ...l[i], ...p }; return certo([]); };
    if (nome === 'terceiros_pagamento_anexos') return mexe(b.anexos);
    if (nome === 'financeiro_tarefas') return mexe(b.tarefas); if (nome === 'financeiro_tipos_tarefa') return mexe(b.tipos); if (nome === 'financeiro_tarefa_anexos') return mexe(b.anexosDaTarefa);
    return certo([]);
  };
  return b;
}
module.exports = { criar, dia, id };
