// Dados INVENTADOS do Dossiê NFC para os testes do visual novo (etapa 23). `criar()` devolve um banco de mentira que guarda o que a tela grava.
const ID = (n) => `eeeeeeee-0000-4000-8000-0000000023${String(n).padStart(2, '0')}`;
const abrirUrl = (u) => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const DIA = (n) => new Date(Date.now() - n * 864e5).toISOString();
const DATA = (n) => DIA(n).slice(0, 10);
const veiculo = (n, mais) => ({ id: ID(n), chassi: '9ZZINVENTADO0000' + n, placa: 'ZZZ1A0' + n, modelo: null, orgao_cliente: null, opl_numero: null, opl_id: null, data_entrega: null, data_fim_garantia: null, manual_pdf_url: null, pin_acesso: '123456', portal_token: 'token-inventado-' + n, produtos_instalados: [], ativo: true, criado_em: DIA(n), atualizado_em: DIA(n), ...mais });

function criar({ enderecos = true, muitos = 0 } = {}) {
  const T = {
    veiculos_nfc: [
      veiculo(1, { modelo: 'Viatura inventada', orgao_cliente: 'Polícia Inventada', opl_numero: 'A901.2612', opl_id: ID(61), data_entrega: '2026-06-10', data_fim_garantia: DATA(-200), manual_pdf_url: 'https://exemplo.invalid/manual.pdf', pin_acesso: '998877',
        produtos_instalados: [{ produto_id: ID(71), produto_nome: 'Sirene inventada', garantia_meses: 12, data_fim_garantia: DATA(-150) }, { produto_id: ID(72), produto_nome: 'Barra inventada', garantia_meses: 6, data_fim_garantia: DATA(20) }, { produto_nome: 'Rádio sem data', garantia_meses: 24, data_fim_garantia: '' }] }),
      veiculo(2, { modelo: 'Ambulância inventada', orgao_cliente: 'Prefeitura Inventada', data_entrega: '2024-01-10', data_fim_garantia: '2025-01-10' }),
      veiculo(3, { placa: null, portal_token: null }),
      ...Array.from({ length: muitos }, (_, i) => veiculo(4, { id: `eeeeeeee-0000-4000-8000-0000024${String(i).padStart(5, '0')}`, chassi: 'ZZMUITOS' + i })),
    ],
    servicos_executados_nfc: [
      { id: ID(11), veiculo_id: ID(1), item_servico: 'Instalação da sirene', categoria: 'Elétrica', descricao_tecnica: 'Fixada no cofre do motor', ordem: 1, criado_em: DIA(9) },
      { id: ID(12), veiculo_id: ID(1), item_servico: 'Barra no teto', categoria: null, descricao_tecnica: null, ordem: 2, criado_em: DIA(8) }],
    chamados_suporte: [
      { id: ID(21), veiculo_id: ID(1), nome_solicitante: 'Solicitante Inventada', contato_telefone: '(48) 3000-0000', descricao_defeito: 'A sirene parou de tocar. ' + 'x'.repeat(130), status: 'Aberto', created_at: DIA(1) },
      { id: ID(22), veiculo_id: ID(1), nome_solicitante: null, contato_telefone: null, descricao_defeito: 'Luz queimada', status: 'Em Atendimento', created_at: DIA(3) },
      { id: ID(23), veiculo_id: ID(1), nome_solicitante: 'Outra Pessoa', contato_telefone: null, descricao_defeito: null, status: 'Concluído', created_at: DIA(5) }],
    configuracoes_sistema: enderecos ? [{ chave: 'nfc_base_url', valor: 'https://exemplo.invalid/veiculo.html' }, { chave: 'nfc_portal_url', valor: 'https://exemplo.invalid/portal.html' }] : [],
    oples: [{ id: ID(61), opl: 'A901.2612', cliente_nome: 'Polícia Inventada', status_geral: 'Em Producao', chassi: '9ZZDAOP', modelo: 'Picape da OP', data_prevista_entrega: '2026-03-31' }, { id: ID(62), opl: 'A902.2612', cliente_nome: 'Prefeitura Inventada', status_geral: 'Faturado', chassi: null, modelo: null, data_prevista_entrega: null }],
    cadastro_produtos: [{ id: ID(71), nome: 'Sirene inventada', garantia_meses: 24, codigo: 'P71', ativo: true }, { id: ID(73), nome: 'Giroflex inventado', garantia_meses: null, codigo: 'P73', ativo: true }],
  };
  const falha = {}, gravacoes = [], lidas = [];
  const erro = (m, code = 'XX000') => ({ status: code === '23505' ? 409 : 500, body: { message: m, code } });
  const filtrar = (tab, url) => (T[tab] || []).filter((x) => [...url.matchAll(/[?&]([a-z_]+)=eq\.([^&]*)/g)].every(([, k, v]) => !(k in x) || String(x[k]) === v));
  const ler = (url) => {
    const tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(url) || [])[1]; if (!tab || !(tab in T)) return null;
    lidas.push(abrirUrl(url)); if (falha[tab]) return erro('leitura recusada no teste');
    let l = filtrar(tab, abrirUrl(url)); const q = /opl\.ilike\.%?([^%,]+)/.exec(abrirUrl(url)); if (tab === 'oples' && q) l = l.filter((o) => (o.opl + ' ' + o.cliente_nome).toLowerCase().includes(q[1].toLowerCase()));
    return { body: l };
  };
  let novo = 95;
  const gravar = (url, metodo, dados) => {
    const tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (tab !== 'ver_como_encerrar') gravacoes.push({ tab, metodo, corpo: Array.isArray(corpo) ? corpo[0] : corpo, url: abrirUrl(url) });
    if (falha['gravar:' + tab]) return erro('gravação recusada no teste', falha['gravar:' + tab] === true ? undefined : falha['gravar:' + tab]);
    if (falha['zero:' + tab]) return { status: 200, body: [] };
    if (!(tab in T)) return { status: 201, body: [{}] };
    if (metodo === 'DELETE') { const sai = filtrar(tab, abrirUrl(url)); T[tab] = T[tab].filter((x) => !sai.includes(x)); return { status: 200, body: sai }; }
    if (metodo === 'PATCH') { const s = filtrar(tab, abrirUrl(url)); s.forEach((x) => Object.assign(x, corpo)); return { status: 200, body: s }; }
    const l = (Array.isArray(corpo) ? corpo : [corpo]).map((c) => ({ id: ID(novo++), ativo: true, criado_em: DIA(0), portal_token: 'token-novo', ordem: 9, ...c })); T[tab].unshift(...l); return { status: 201, body: l };
  };
  return { T, falha, gravacoes, lidas, ler, gravar };
}
const OPERADORA = { nome: 'Operadora Inventada', perfil: 'SAC', abas_permitidas: ['nfc', 'sac'], ver_valores: false };
module.exports = { criar, ID, OPERADORA };
