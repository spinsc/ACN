// Dados INVENTADOS do Recebimento e do Histórico da Logística para os testes do visual novo (etapa 12). `criar()` devolve um banco de mentira que guarda o que a tela grava.
const diaMais = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hoje = () => new Date().toISOString();
const PID = (n) => `cccccccc-0000-4000-8000-000000000e${String(n).padStart(2, '0')}`, ITEM = (n) => `dddddddd-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`, COT = (n) => `bbbbbbbb-0000-4000-8000-0000000002${String(n).padStart(2, '0')}`;
const item = (nome, q, n) => ({ nome, quantidade: q, quantidade_comprada: q, descricao: '', ...(n ? { produto_codigo: '9' + n, item_id: ITEM(n) } : {}) });
const pedido = (n, forn, descricao, dia, itens, mais) => ({
  id: PID(n), numero_pedido: 'PC-0090' + n, numero_oc: 'OC-2026-090' + n, codigo_antigo: null, descricao_material: descricao, fornecedor: forn, itens, quantidade: itens.reduce((s, i) => s + i.quantidade, 0), quantidade_comprada: itens.reduce((s, i) => s + i.quantidade, 0),
  data_prevista_recebimento: dia, valor_compra: 1500 + n, status_compra: 'Comprado', status_execucao: 'Pendente', forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null, criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa Inventada',
  criado_por_setor: 'Compras', vinculo_id: null, vinculo_tipo: 'estoque', vinculo_descricao: null, opl: null, data_criacao: '2026-11-18T10:00:00Z', ultima_movimentacao_em: '2026-11-19T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: null,
  data_recebimento_real: null, quantidade_recebida: null, observacoes: null, observacoes_compra: null, link_url: null, comprador_nome: 'Compradora Inventada', empresa: 'ACN', centro_custo: 'CENTRO INVENTADO', prazo_entrega: diaMais(5), vencedora_id: null, vencedoras: null, ...mais,
});
function criar() {
  const P = {
    atrasado: pedido(1, 'Parafusos Aurora Inventada', 'Parafusos e arruelas', diaMais(-4), [item('Parafuso sextavado M8 x 40', 200), item('Arruela lisa M8', 200)]),
    coletado: pedido(2, 'Chapas do Vale Inventada', 'Chapas de aço', diaMais(-1), [item('Chapa de aço 2 mm', 6)], { forma_recebimento: 'coleta', coletado_em: hoje(), coletado_por_nome: 'Compradora Inventada' }),
    hoje: pedido(3, 'Eletrônica Inventada', 'Rádios e antenas', diaMais(0), [item('Rádio digital portátil', 4, 1), item('Antena magnética', 4, 2)]),
    varios: pedido(4, 'Racks Inventados', 'Rack e barras', diaMais(3), [item('Rack de teto', 2, 3), item('Barra transversal', 4), item('Kit de fixação', 2)], {
      vencedoras: [{ cotacao_id: COT(1), itens: [0], fornecedor: 'Racks Inventados' }, { cotacao_id: COT(2), itens: [1, 2], fornecedor: 'Barras Inventadas' }] }),
    parcial: pedido(5, 'Cabos Inventados', 'Cabos', diaMais(20), [item('Cabo flexível 2,5 mm²', 10), item('Terminal olhal', 50)]),
  };
  const linha = (n, forn, itens, dia) => ({ id: `aaaaaaaa-0000-4000-8000-0000000003${String(n).padStart(2, '0')}`, pedido_id: P.varios.id, cotacao_id: COT(n), fornecedor: forn, itens, data_prevista: dia, situacao: 'aguardando', numero_nf: null, data_recebimento_real: null, quantidade_recebida: null, divergencia: null, posicao_em: null, alerta_mencionado_em: null });
  const T = {
    pedidos: Object.values(P),
    entregas: [linha(1, 'Racks Inventados', [0], diaMais(3)), linha(2, 'Barras Inventadas', [1, 2], diaMais(6))],
    lotes: [{ id: 'ffffffff-0000-4000-8000-000000000f11', pedido_id: P.parcial.id, cotacao_id: null, fornecedor: P.parcial.fornecedor, numero_nf: '4000', dia: diaMais(-1), quantidade: 24, observacoes: null, fotos: [], encerrado_em: null, itens: [{ posicao: 0, nome: 'Cabo flexível 2,5 mm²', recebido: 4 }, { posicao: 1, nome: 'Terminal olhal', recebido: 20 }] }],
    esperas: [{ id: 'eeeeeeee-0000-4000-8000-000000000e01', titulo: 'Suporte inventado da barra', numero_opl: null, situacao: 'Em Andamento', espera_material: { itens: [{ pedido_id: P.varios.id, chave: 'i0', nome: 'Rack de teto', numero_oc: P.varios.numero_oc }], chegou_em: null, liberada: null } }],
    manifestos: [
      { id: 'a1a1a1a1-0000-4000-8000-000000000001', tipo: 'Recebimento', data: diaMais(0), data_criacao: hoje(), remetente: 'Tintas Inventadas', destinatario: 'ACN', tipo_mercadoria: 'Material de Producao', descricao: '3× Tinta spray', quantidade: 3, peso: null, nf_referencia: '7001', veiculo_placa: null, observacoes: 'Caixa amassada, conteúdo certo', criado_por_nome: 'Pessoa Inventada', pedido_compra_id: PID(9), fotos: ['privado:logistica/recebimento/foto-inventada.jpg'], seriais: null, recebimento_confere: true, divergencia_descricao: null },
      { id: 'a1a1a1a1-0000-4000-8000-000000000002', tipo: 'Envio', data: diaMais(-6), data_criacao: hoje(), remetente: 'ACN', destinatario: 'Cliente Inventado', tipo_mercadoria: 'Equipamento', descricao: 'Kit inventado', quantidade: 2, peso: 14.5, nf_referencia: null, veiculo_placa: 'ABC1D23', observacoes: null, criado_por_nome: 'Pessoa Inventada', pedido_compra_id: null, fotos: [], seriais: 'KIT: S1, S2' },
    ],
    saidas: [-4, 2].map((d, i) => ({ id: `eeeeeeee-0000-4000-8000-0000000001${i}0`, status: 'Saiu', tipo_servico: 'Funilaria/Pintura', tipo_documento: 'OP', numero_documento: 'A900' + i + '.2612', veiculo_placa: 'ABC1D2' + i, veiculo_modelo: 'Caminhonete inventada', destino: 'Oficina Inventada', data_saida: diaMais(-6) + 'T12:00:00Z', previsao_retorno: diaMais(d), responsavel_envio: 'Pessoa Inventada', solicitante: 'Pessoa Inventada' })),
  };
  const falha = {}, gravacoes = [];
  const erro = { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
  const ids = (url, c) => { const m = new RegExp('[?&]' + c + '=(?:in\\.\\(([^)]*)\\)|eq\\.([^&]+))').exec(url); return m ? (m[1] ?? m[2]).split(',').map((s) => s.replace(/"/g, '')) : null; };
  const uma = (r) => /pgrst\.object/.test(String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || ''));
  const ler = (url, r) => {
    const tab = (/\/rest\/v1\/([a-z_]+)/.exec(url) || [])[1];
    if (/rpc\/compras_notas_candidatas/.test(url)) return { body: { entrega: { numero_pedido: 'PC', fornecedor: '', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [] } };
    if (tab === 'pcp_pedidos_compra') { if (falha.pedidos) return erro; const i = ids(url, 'id'), s = T.pedidos.filter((p) => i ? i.includes(p.id) : /status_compra=eq\.Comprado/.test(url) ? p.status_compra === 'Comprado' : true); return { body: uma(r) ? s[0] || null : s }; }
    if (tab === 'pcp_pedidos_compra_valores') return { body: T.pedidos.map((p) => ({ pedido_id: p.id, valor_compra: p.valor_compra, vencedoras_valores: {}, itens_valores: {} })) };
    if (tab === 'compras_entregas') return falha.entregas ? erro : { body: T.entregas.filter((e) => (ids(url, 'pedido_id') || []).includes(e.pedido_id)) };
    if (tab === 'compras_recebimentos_parciais') return { body: T.lotes.filter((l) => (ids(url, 'pedido_id') || []).includes(l.pedido_id)) };
    if (tab === 'engenharia_desenvolvimento' && /espera_material/.test(url)) return { body: T.esperas };
    if (tab === 'logistica_manifestos') { if (falha.manifestos) return erro; return { body: /tipo=eq\.Recebimento/.test(url) ? T.manifestos.filter((m) => m.tipo === 'Recebimento') : T.manifestos }; }
    if (tab === 'vistorias_patio') return falha.patio ? erro : { body: T.saidas };
    if (tab === 'cadastro_itens' && /unidade/.test(url)) return { body: (ids(url, 'id') || []).map((id) => ({ id, unidade: 'un' })) };
    return null;
  };
  const gravar = (url, metodo, dados, cab) => {
    const tab = (/\/rest\/v1\/([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    gravacoes.push({ tab: tab || url, metodo, corpo });
    if (tab === 'pcp_pedidos_compra' && metodo === 'PATCH') { const s = T.pedidos.filter((p) => (ids(url, 'id') || []).includes(p.id)); s.forEach((p) => Object.assign(p, corpo)); return { status: 200, body: uma(cab) ? s[0] || null : s }; }
    if (tab === 'logistica_manifestos' && metodo === 'POST') { const novo = { ...(Array.isArray(corpo) ? corpo[0] : corpo), id: 'a1a1a1a1-0000-4000-8000-0000000000' + (10 + T.manifestos.length), data_criacao: hoje() }; T.manifestos.unshift(novo); return { status: 201, body: uma(cab) ? novo : [novo] }; }
    const linhaNova = { id: '99999999-0000-4000-8000-000000000001', ...(Array.isArray(corpo) ? corpo[0] : corpo) };
    return { status: 201, body: uma(cab) ? linhaNova : [linhaNova] };
  };
  return { P, T, falha, gravacoes, ler, gravar };
}
const LOGISTICA = { nome: 'Pessoa da Logística Inventada', perfil: 'Logística', abas_permitidas: ['logistica'], ver_valores: false };
module.exports = { criar, LOGISTICA, diaMais };
