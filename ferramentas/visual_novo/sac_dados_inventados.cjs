// Dados INVENTADOS do SAC para os testes do visual novo (etapa 23): os mesmos das fotos do manual (MANUAIS/sac/dados.cjs). `criar()` devolve um banco de mentira que guarda o que a tela grava.
const D = require('../../MANUAIS/sac/dados.cjs');
const ID = (n) => 'd5000000-0000-4000-8000-' + String(n).padStart(12, '0');
const abrirUrl = (u) => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const FICHA = 'd6000000-0000-4000-8000-000000000003';
/** As OS do manual, mais as situações que só o teste precisa. */
const ordens = () => {
  const l = JSON.parse(JSON.stringify(D.OSS)).map(o => ({ ...o, id: ID(Number(o.numero_os.slice(3, 7))), garantia_id: o.garantia_id ? FICHA : null }));
  const de = n => l.find(o => o.numero_os === `OS-0${n}/2026`);
  Object.assign(de(107), { numero_pv: '1801', atendimento_setor: 'Telecom' });
  Object.assign(de(115), { revisao_pendente: true, valor_orcamento_revisado: 1310, itens_revisados: [{ codigo: 'X', descricao: 'Item revisto', quantidade: 1, valor_unitario: 1310 }] });
  Object.assign(de(110), { empresa: null, horas_cobradas_cotacao: 4, kpi_execucao_horas: 2.5, kpi_orcamento_horas: 1.2, tipo_avaliacao: 'Remota', modelo: null, numero_serie: null });
  Object.assign(de(103), { acessorios: [{ descricao: 'Carregador', presente: true }, { descricao: 'Manual', presente: false }], observacoes: 'Cliente pede contato pela manhã. '.repeat(4), arquivos_os: [{ nome: 'laudo.pdf', url: 'privado:sac/x/laudo.pdf', tipo: 'application/pdf' }],
    materiais_utilizados: [{ descricao: 'Fusível', quantidade: 2 }], tecnico_responsavel: 'Técnico Exemplo', endereco: 'Rua Exemplo, 100', numero_nf: '900' });
  return [...l, { ...de(104), id: ID(140), numero_os: 'OS-0140/2026', status: 'Cancelada', motivo_cancelamento: 'Aberta em dobro' },
    { ...de(106), id: ID(141), numero_os: 'OS-0141/2026', quem_executa: 'sac', cliente_nome: 'CLIENTE DO CARD' }];
};
function criar() {
  const T = {
    sac_ordens_servico: ordens(), sac_tipos_servico: structuredClone(D.TIPOS), sac_equipamentos: structuredClone(D.EQUIPS), sac_categorias: structuredClone(D.CATS), chamados_suporte: structuredClone(D.CHAMADOS),
    garantia_atendimentos: [{ ...structuredClone(D.GARANTIAS[2]), id: FICHA, responsavel: { email: 'zz@teste.invalid', nome: 'ZZ' } }], auth_usuarios: D.USUARIOS, clientes: D.CLIENTES, crm_oportunidades_basico: D.CRM,
    demandas_setoriais: [{ id: 'dm1', setor_destino: 'Laboratorio', status: 'Pendente', sac_os_id: ID(102), logs_demanda: [] }], mencoes: [], op_acompanhamentos: [], agenda_compromissos: [], pcp_pedidos_compra: [], terceiros_servicos: [], viagens: [], veiculos: [],
  };
  const falha = {}, gravacoes = [], lidas = [], naoLidas = [ID(112)];
  const erro = m => ({ status: 500, body: { message: m, code: 'XX000' } });
  const cab = r => String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || '');
  const filtrar = (tab, u) => {
    let l = (T[tab] || []).filter(x => [...u.matchAll(/[?&]([a-z_]+)=eq\.([^&]*)/g)].every(([, k, v]) => !(k in x) || String(x[k]) === v));
    for (const [, k, v] of u.matchAll(/[?&]([a-z_]+)=in\.\(([^)]*)\)/g)) l = l.filter(x => v.replace(/"/g, '').split(',').includes(String(x[k])));
    return l;
  };
  const ler = (url, r) => {
    if (/entidades_com_alteracao_nao_vista/.test(url)) return { body: /sac_ordens_servico/.test(r?.postData?.() || '') ? naoLidas : [] };
    const tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(url) || [])[1]; if (!tab || !(tab in T)) return null;
    const u = abrirUrl(url); lidas.push(u); if (falha[tab]) return erro('leitura recusada no teste');
    const l = filtrar(tab, u); return { body: /pgrst\.object/.test(cab(r)) ? l[0] || null : l };
  };
  const gravar = (url, metodo, dados, cabecalhos) => {
    const rpc = /\/rpc\//.test(url), tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ } corpo = Array.isArray(corpo) ? corpo[0] : corpo;
    if (tab === 'proximo_numero_os') return { status: 200, body: `OS-0${900 + (criar.n = (criar.n || 0) + 1)}/2026` };
    if (/\/storage\/v1\//.test(url)) { gravacoes.push({ tab: 'arquivo', metodo, corpo: {}, url: abrirUrl(url) }); return falha.arquivo ? erro('arquivo recusado no teste') : { status: 200, body: { Key: 'x' } }; }
    if (!['ver_como_encerrar', 'audit_log', 'entity_views'].includes(tab)) gravacoes.push({ tab, metodo, corpo, url: abrirUrl(url) });
    if (tab === 'audit_log') gravacoes.push({ tab, metodo, corpo, url: '' });
    if (falha['gravar:' + tab]) return erro('gravação recusada no teste');
    if (falha['zero:' + tab]) return { status: 200, body: [] };
    if (!rpc && tab in T && metodo === 'PATCH') { const s = filtrar(tab, abrirUrl(url)); s.forEach(x => Object.assign(x, corpo)); return { status: 200, body: s }; }
    if (!rpc && tab in T && metodo === 'POST') { const novo = { id: ID(800 + T[tab].length), ativo: true, ...corpo }; T[tab].unshift(novo); return { status: 201, body: /pgrst\.object/.test(cab(cabecalhos)) ? novo : [novo] }; }
    return { status: 201, body: /pgrst\.object/.test(cab(cabecalhos)) ? { id: ID(999), ...corpo } : [{ id: ID(999), ...corpo }] };
  };
  return { T, falha, gravacoes, lidas, naoLidas, ler, gravar };
}
// a auditoria de layout (DADOS=este arquivo) só pede as leituras
let deLeitura;
module.exports = { criar, ordens, ID, FICHA, simular: (url, r) => (deLeitura ||= criar()).ler(url, r) };
