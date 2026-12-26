// Dados INVENTADOS da Logística (fretes, cotações, níveis de aprovação, retiradas e saídas conjuntas) para o teste e as fotos do visual novo (etapa 12). Um banco de mentira na memória: guarda o que
// a tela grava, para o teste ver o quadro acompanhar; nada chega ao banco de verdade.
//   const b = criar(); simular = b.ler; escritaSimulada = b.gravar; b.F (os fretes por nome), b.pedidos (o que a tela mandou gravar)
const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const dois = n => String(n).padStart(2, '0');
const dia = d => { const x = new Date(); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${dois(x.getMonth() + 1)}-${dois(x.getDate())}`; };
const instante = (d, h) => { const x = new Date(); x.setDate(x.getDate() + d); if (h != null) x.setHours(h, 0, 0, 0); return x.toISOString(); };
const LOGISTICA = { perfil: 'Logistica', nome: 'Operador Teste', abas_permitidas: ['logistica'], ver_valores: false, pode_ver_valores: false };

function criar() {
  const frete = (n, extra) => ({
    id: uuid(n), direcao: 'outbound', status: 'Cotação', descricao: 'Frete ' + n, origem: 'Palhoça/SC', destino: 'Campinas/SP', data_prevista: dia(9), data_coleta: null, data_entrega: null, transportadora: null, valor_frete: null, valor_nota: null,
    vencedora_id: null, justificativa_vencedora: null, numero_cte: null, codigo_rastreio: null, url_rastreio: null, canhoto_url: null, canhoto_nome: null, observacoes: null, grupo_envio_id: null, grupo_envio_obs: null, vinculo_tipo: null, vinculo_id: null,
    vinculo_desc: null, cep_origem: '88132-000', cep_destino: '13010-000', cnpj_cpf_pagador: null, cnpj_cpf_remetente: null, cnpj_cpf_destinatario: null, destino_endereco: null, destino_destinatario: null, destino_telefone: null, quantidade_volumes: 2,
    peso_total: 12.5, medida_altura: 30, medida_largura: 40, medida_comprimento: 50, pedido_compra_id: null, empresa: 'ACN', criado_em: instante(-3), criado_por: 'zzteste@teste.local', criado_por_nome: 'Lia Exemplo', ...extra,
  });
  const daOp = (n, opl, cliente) => ({ vinculo_tipo: 'op_os', vinculo_id: uuid(n), vinculo_desc: `${opl} — ${cliente}` });
  const F = {
    semCot: frete(1, { descricao: 'Sinalizadores de teto, 2 caixas', ...daOp(601, 'A9001.2612', 'Município Exemplo'), criado_em: instante(-6), destino_endereco: 'Rua das Acácias, 120, Centro', destino_destinatario: 'Almoxarifado municipal' }),
    entrada: frete(2, { descricao: 'Baterias do fornecedor', direcao: 'inbound', data_prevista: dia(1), peso_total: null, origem: 'Curitiba/PR', destino: 'Palhoça/SC' }),
    junto1: frete(3, { descricao: 'Kit de rádio, lote 1', destino: 'Campinas/SP', data_prevista: dia(10) }),
    aprov: frete(4, { descricao: 'Carretinha de sinalização', status: 'Aguardando Aprovação', transportadora: 'Rápido Modelo', valor_frete: 6000, vencedora_id: uuid(903), justificativa_vencedora: 'Melhor prazo' }),
    pronto: frete(5, { descricao: 'Barra sinalizadora, OP do grupo', status: 'Pronto para Sair', transportadora: 'Transportes Ágil', valor_frete: 420, ...daOp(605, 'A9005.2612', 'Prefeitura Modelo') }),
    parado: frete(6, { descricao: 'Kit de viatura para o litoral', status: 'Em Trânsito', transportadora: 'Alfa Cargas', valor_frete: 1200, data_coleta: instante(-8), data_prevista: dia(-2), criado_em: instante(-12), ...daOp(606, 'A9006.2612', 'Associação Exemplo') }),
    rastro: frete(7, { descricao: 'Peças compradas em Joinville', direcao: 'inbound', status: 'Em Trânsito', transportadora: 'Beta Log', valor_frete: 310, data_coleta: instante(0), data_prevista: dia(4), numero_cte: '35260812345678', codigo_rastreio: 'BR123', url_rastreio: 'https://rastreio.exemplo/BR123', origem: 'Joinville/SC', destino: 'Palhoça/SC' }),
    entregue: frete(8, { descricao: 'Giroflex para reposição', status: 'Entregue', transportadora: 'Alfa Cargas', valor_frete: 800, data_coleta: instante(-6), data_entrega: instante(-3), data_prevista: dia(-5), canhoto_url: 'privado:x/canhoto.pdf', canhoto_nome: 'canhoto.pdf' }),
    antigo: frete(9, { descricao: 'Entrega de outubro', status: 'Entregue', transportadora: 'Beta Log', data_coleta: instante(-50), data_entrega: instante(-45), data_prevista: dia(-46), criado_em: instante(-55) }),
    cancelado: frete(10, { descricao: 'Envio desistido', status: 'Cancelado', observacoes: 'Cancelado: cliente desistiu' }),
  };
  const fretes = Object.values(F);
  const cotacoes = [
    { id: uuid(901), frete_id: F.entrada.id, transportadora_nome: 'Alfa Cargas', valor: null, condicao_pagamento: '30 dias', prazo_entrega: '3 dias úteis', anexo_url: 'privado:x/alfa.pdf', anexo_nome: 'proposta-alfa.pdf', criado_em: instante(-1) },
    { id: uuid(902), frete_id: F.entrada.id, transportadora_nome: 'Beta Log', valor: null, condicao_pagamento: null, prazo_entrega: '2 dias úteis', anexo_url: null, anexo_nome: null, criado_em: instante(-1) },
  ];
  const cotValores = { [uuid(901)]: 350, [uuid(902)]: 280 };
  const aprovacoes = [{ id: uuid(801), frete_id: F.aprov.id, nivel: 1, nivel_nome: 'Diretoria', status: 'pendente', valor_no_momento: null, respondido_por_nome: null, resposta: null }];
  const alcadas = [{ id: uuid(701), nivel: 1, nome: 'Diretoria', valor_minimo: 5000, perfis_aprovadores: ['Admin'], ativo: true }];
  const op = (n, opl, cliente, extra) => ({ id: uuid(n), opl, cliente_nome: cliente, numero_nf: null, frete_responsavel: 'CIF', status_geral: 'Aguardando Cotacao Frete', destino_cidade: 'Campinas', destino_uf: 'SP', cliente_id: null, cliente_documento: null,
    cnpj_faturamento: null, faturamento_empresa: 'ACN', responsavel_comercial: 'Vera Modelo', vendedor: 'Vera Modelo', destino_cep: '13010-000', seriais_equipamentos: 'SIRENE: SN100', ...extra });
  const ops = [op(601, 'A9001.2612', 'Município Exemplo'), op(605, 'A9005.2612', 'Prefeitura Modelo'), op(606, 'A9006.2612', 'Associação Exemplo'), op(607, 'A9007.2612', 'Cliente do FOB', { frete_responsavel: 'FOB' }), op(608, 'A9008.2612', 'Outro cliente do FOB', { frete_responsavel: 'FOB', numero_nf: '4512' })];
  const ret = (n, o, extra) => ({ id: uuid(850 + n), opl_id: uuid(o), opl: ops.find(x => x.id === uuid(o)).opl, frete_id: null, remessa_id: null, combinada_para: null, quem_retira: null, volumes_embalados: null, retirada_em: null, retirou_nome: null, volumes_conferidos: null,
    observacao: null, criado_em: instante(-2), criado_por: 'Lia Exemplo', atualizado_em: instante(-2), atualizado_por: 'Lia Exemplo', cancelada_em: null, cancelada_por: null, cancelada_motivo: null, historico: [], ...extra });
  const retiradas = [ret(1, 607, { combinada_para: instante(-1, 9), quem_retira: 'Motorista do cliente', volumes_embalados: 2 }), ret(2, 608, { retirada_em: instante(-1, 10), retirou_nome: 'Zeca Modelo', volumes_embalados: 3, volumes_conferidos: 2, observacao: 'Levou em dois carros' })];
  const membro = (o, estado, pronta) => ({ id: o.id, opl: o.opl, cliente_nome: o.cliente_nome, status_geral: o.status_geral, frete_responsavel: o.frete_responsavel, destino_cidade: o.destino_cidade, destino_uf: o.destino_uf, pronta_em: pronta ? instante(-1) : null, no_grupo: true, pausa_motivo: null, excluida: false, estado, fretes: [] });
  const saidas = [{ id: uuid(101), numero: 'SC-00007', situacao: 'aberta', observacao: null, criado_em: instante(-2), criado_por: 'Vera Modelo', saiu_em: null, saiu_por: null, desfeita_em: null, desfeita_por: null, desfeita_motivo: null, historico: [], atualizado_em: instante(-2),
    membros: [membro(ops[1], 'pronta', true), membro(ops[4], 'pronta', true)] }];
  const pedidos = [], falha = {};   // falha.fretes, falha.retiradas = a leitura recusada
  const idDe = u => (/[?&]id=eq\.([0-9a-f-]+)/.exec(u) || [])[1];

  const ler = (url, r) => {
    let u = url; try { u = decodeURIComponent(url.replace(/\+/g, ' ')); } catch { /* % solto: vale a crua */ }
    const lista = (l, id) => { const x = id ? l.filter(i => i.id === id) : l; return /vnd\.pgrst\.object/.test((r?.headers() || {}).accept || '') ? (x[0] ? { body: x[0] } : { status: 406, body: { code: 'PGRST116', message: 'sem linha' } }) : { body: x }; };
    const t = (/\/rest\/v1\/(\w+)\?/.exec(u) || [])[1];
    if (/\/rpc\/op_saidas_conjuntas_ler/.test(u)) return { body: saidas };
    if (t === 'pcp_fretes') return falha.fretes ? { status: 500, body: { message: 'falha simulada dos fretes' } } : lista(fretes, idDe(u));
    if (t === 'pcp_fretes_valores') return { body: fretes.filter(f => f.valor_frete != null).map(f => ({ frete_id: f.id, valor_frete: f.valor_frete, valor_nota: null })) };
    if (t === 'pcp_cotacoes_fretes_valores') return { body: Object.entries(cotValores).map(([cotacao_id, valor]) => ({ cotacao_id, valor })) };
    if (t === 'pcp_cotacoes_fretes') return { body: cotacoes.filter(c => u.includes(c.frete_id)) };
    if (t === 'pcp_aprovacoes_fretes_valores') return { body: [{ aprovacao_id: uuid(801), valor_no_momento: 6000 }] };
    if (t === 'pcp_aprovacoes_fretes') return { body: aprovacoes.filter(a => u.includes(a.frete_id) && (!/status=eq\.pendente/.test(u) || a.status === 'pendente')) };
    if (t === 'fretes_alcadas_aprovacao') return { body: alcadas };
    if (t === 'op_retiradas') return falha.retiradas ? { status: 500, body: { message: 'falha simulada das retiradas' } } : { body: retiradas };
    if (t === 'oples') return lista(ops, idDe(u));
    if (t === 'pcp_pedidos_compra') return { body: [] };
    return null;
  };
  const gravar = (url, metodo, corpo) => {
    const u = decodeURIComponent(url), t = (/\/rest\/v1\/(\w+)/.exec(u) || [])[1], c = (() => { try { return JSON.parse(corpo); } catch { return null; } })();
    pedidos.push({ metodo, t: t === 'rpc' ? (/rpc\/(\w+)/.exec(u) || [])[1] : t, u, c });
    if (/\/storage\/v1\/object\//.test(u)) return { body: { Key: 'acn-privado/teste', Id: 'x' } };
    if (/\/functions\/v1\//.test(u)) return { body: { ok: true } };
    if (t === 'pcp_fretes' && metodo === 'PATCH') {
      const de = (/status=eq\.([^&]+)/.exec(u) || [])[1], alvos = fretes.filter(f => u.includes(f.id) && (!de || f.status === de));
      for (const f of alvos) Object.assign(f, c); return { body: alvos.map(f => ({ id: f.id })) };
    }
    if (t === 'pcp_fretes' && metodo === 'POST') { const f = frete(50 + pedidos.length, c[0]); fretes.push(f); return { status: 201, body: [{ id: f.id }] }; }
    if (t === 'pcp_cotacoes_fretes' && metodo === 'POST') { const id = uuid(950 + pedidos.length); cotacoes.push({ id, criado_em: instante(0), ...c[0], valor: null }); cotValores[id] = c[0].valor; return { status: 201, body: [{ id }] }; }
    if (t === 'pcp_cotacoes_fretes' && metodo === 'DELETE') { const i = cotacoes.findIndex(x => u.includes(x.id)); const [x] = cotacoes.splice(i, 1); return { body: [{ id: x.id }] }; }
    if (t === 'pcp_aprovacoes_fretes' && metodo === 'PATCH') { const a = aprovacoes.filter(x => (u.includes(x.id) || u.includes(x.frete_id)) && x.status === 'pendente'); for (const x of a) Object.assign(x, c); return { body: a.map(x => ({ id: x.id })) }; }
    if (/rpc\/op_retirada_registrar/.test(u)) { const x = retiradas.find(y => y.id === c.p.id); if (x) Object.assign(x, { retirada_em: c.p.retirada_em, retirou_nome: c.p.retirou_nome }); return { body: { ok: true, avisos: [] } }; }
    if (/rpc\/op_retirada_combinar/.test(u)) {
      let x = retiradas.find(y => (c.p.id && y.id === c.p.id) || (c.p.frete_id && y.frete_id === c.p.frete_id)); if (!x) retiradas.push(x = ret(20 + retiradas.length, Number(c.p.opl_id.slice(-3)), { frete_id: c.p.frete_id })); Object.assign(x, { combinada_para: c.p.combinada_para, quem_retira: c.p.quem_retira ?? null });
      return { body: { ok: true } };
    }
    if (/rpc\/op_retirada_cancelar/.test(u)) { const i = retiradas.findIndex(y => JSON.stringify(c).includes(y.id)); if (i >= 0) retiradas.splice(i, 1); return { body: { ok: true } }; }
    return { status: metodo === 'POST' ? 201 : 200, body: [] };
  };
  return { ler, gravar, F, fretes, cotacoes, aprovacoes, retiradas, saidas, ops, pedidos, falha, uuid, dia };
}
module.exports = { criar, LOGISTICA, simular: (() => { let b; return (u, r) => (b ??= criar()).ler(u, r); })() };
