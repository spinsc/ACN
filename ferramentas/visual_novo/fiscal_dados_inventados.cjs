// Dados INVENTADOS do Fiscal › Faturamento para os testes do visual novo (etapa 21). `criar()` devolve um banco de mentira que guarda o que a tela grava.
const ID = (n) => `eeeeeeee-0000-4000-8000-0000000021${String(n).padStart(2, '0')}`;
const abrirUrl = (u) => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const op = (n, opl, mais) => ({ id: ID(n), opl, opl_norm: opl.toLowerCase(), cliente_nome: 'Prefeitura Inventada', tipo_projeto: 'Sinalização', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguarda Emissao NF', quantidade: 1, veiculo: 'CARRO INVENTADO', modelo: 'Modelo X', chassi: 'CHASSI' + n, placa: 'AAA0A' + n,
  faturamento_empresa: 'ACN', data_liberacao_comercial: '2026-12-20T12:00:00Z', numero_nf: null, numero_nf_servico: null, data_emissao_nf: null, responsavel_fiscal: null, seriais_equipamentos: null, observacoes_faturamento: null, obs_fiscal: null, fat_antecipado_em: null, itens_vendidos: [], ...mais });
const os = (n, numero, mais) => ({ id: ID(n), numero_os: numero, cliente_nome: 'Cliente Inventado da OS', status: 'Aguardando Emissão NF', is_manutencao_veicular: true, modelo_veiculo: 'MOTO INVENTADA', chassi: 'CHASSIOS' + n, cnpj_faturamento: '11222333000181', valor_total: 350, data_envio_fiscal: '2026-12-21T12:00:00Z', numero_nf: null, numero_nf_servico: null, ...mais });

function criar({ vazio = false, muitos = 0 } = {}) {
  const T = {
    oples: vazio ? [] : [
      op(1, 'A9901.2612', { seriais_equipamentos: 'SIRENE: SN123, SN124', obs_fiscal: 'Mandar a nota por e-mail', valor_mao_de_obra: 100, quantidade: 3 }),
      op(2, 'D9902.2612', { cliente_nome: 'Outra Cliente Inventada', faturamento_empresa: 'DETECH', faturamento_empresa_servico: 'ACN' }),
      op(3, 'A9903.2612/01'), op(4, 'A9903.2612/02'), op(5, 'A9903.2612/03', { status_geral: 'Em Producao' }),
      op(6, 'A9904.2612', { cliente_nome: 'Cliente das Remessas' }),
      op(7, 'A9905.2612', { status_geral: 'Faturado e Disponivel para Entrega', numero_nf: '11217', numero_nf_servico: '1329', data_emissao_nf: '2026-12-22T15:00:00Z', responsavel_fiscal: 'Pessoa do Fiscal' }),
      op(8, 'A9906.2612', { status_geral: 'Em Producao', fat_antecipado_em: '2026-12-19T12:00:00Z', fat_antecipado_por: 'Pessoa do Comercial', fat_antecipado_motivo: 'O cliente pediu a nota ainda neste ano' }),
      ...Array.from({ length: muitos }, (_, i) => op(0, 'A8' + String(i).padStart(3, '0') + '.2612', { id: `eeeeeeee-0000-4000-8000-0000021${String(i).padStart(5, '0')}`, cliente_nome: 'ZZ Muitos ' + i })),
    ],
    sac_ordens_servico: vazio ? [] : [os(21, 'OS-9001/2026'), os(22, 'OS-9002/2026', { cnpj_faturamento: null, cpf_cnpj: null, chassi: null, modelo_veiculo: null }), os(23, 'OS-9003/2026', { status: 'Faturada - Aguardando Entrega', numero_nf_servico: '777', data_emissao_nf: '2026-12-22T15:00:00Z', responsavel_fiscal: 'Pessoa do Fiscal' })],
    op_remessas: [{ id: ID(31), opl_id: ID(6), numero: 1, unidades: 2, cancelada: false, nf_numero: null }, { id: ID(32), opl_id: ID(6), numero: 2, unidades: 1, cancelada: false, nf_numero: null }],
    oples_valores: [{ op_id: ID(1), valor_total: 1300, frete_cotado: 230, frete_markup_pct: 30, frete_cobrado: 300 }],
    responsaveis_producao: [], fiscal_nota_pdfs: [{ id: ID(41), opl_id: ID(7), tipo: 'nfe', numero: '11217', arquivo: 'privado:notas-emitidas/ACN/nfe-11217/x.pdf', nome: 'nota-inventada.pdf', anexado_em: '2026-12-22T15:00:00Z', anexado_por_nome: 'Pessoa do Fiscal' }],
    fiscal_emitentes: [{ codigo: 'ACN', razao_social: 'ACN Inventada', cnpj: '11222333000181' }, { codigo: 'DETECH', razao_social: 'Detech Inventada', cnpj: '22333444000172' }],
    clientes: [], fiscal_clientes: [], cadastro_itens: [], fiscal_itens: [], logs_movimentacao_opl: [], op_devolucoes: [], rh_comissoes_fechamento: [{ id: ID(51), mes_referencia: '2026-11-01', status: 'aprovado' }], auth_usuarios: [], mencoes: [], op_acompanhamentos: [], audit_log: [],
  };
  const falha = {}, gravacoes = [], lidas = [];
  const cab = (r) => String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || '');
  const erro = (m) => ({ status: 500, body: { message: m, code: 'XX000' } });
  const filtrar = (tab, url) => {
    const aberta = abrirUrl(url); let l = [...(T[tab] || [])];
    for (const par of aberta.split('?').slice(1).join('?').split('&')) {
      const i = par.indexOf('='), k = par.slice(0, i), m = /^(not\.)?(eq|neq|in|is|like)\.(.*)$/.exec(par.slice(i + 1)); if (!m || k.includes('.')) continue;
      const v = m[3], vale = { eq: (x) => String(x) === v, neq: (x) => String(x) !== v, is: (x) => (v === 'null' ? x == null : String(x) === v), in: (x) => v.replace(/[()"]/g, '').split(',').includes(String(x)), like: (x) => new RegExp('^' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%|\\\*/g, '.*') + '$').test(String(x)) }[m[2]];
      l = l.filter((x) => !(k in x) || (m[1] ? !vale(x[k]) : vale(x[k])));
    }
    const ou = /[?&]or=\((.*?)\)(&|$)/.exec(aberta); if (ou) { const t = (/(?:ilike|eq)\.[%*]*([^%*,)]+)/.exec(ou[1]) || [])[1]?.toLowerCase(); if (t) l = l.filter((x) => [x.opl, x.numero_nf, x.numero_nf_servico, x.cliente_nome].some((c) => String(c || '').toLowerCase().includes(t))); }
    return l;
  };
  const ler = (url, r) => {
    const tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(url) || [])[1]; if (!tab || !(tab in T)) return null;
    lidas.push(abrirUrl(url));
    if (falha[tab] || (falha.antecipado && tab === 'oples' && url.includes('fat_antecipado_em')) || (falha.lotes && tab === 'oples' && url.includes('opl=like'))) return erro('leitura recusada no teste');
    const l = filtrar(tab, url); if (r?.method?.() === 'HEAD') return { headers: { 'content-range': `*/${l.length}` }, body: '' };
    return { body: /pgrst\.object/.test(cab(r)) ? l[0] || null : l };
  };
  let novo = 60;
  const gravar = (url, metodo, dados, cabecalhos) => {
    if (/\/storage\/v1\/object\//.test(url)) { gravacoes.push({ tab: 'arquivo', metodo, url: abrirUrl(url) }); return falha.arquivo ? { status: 400, body: { statusCode: '400', error: 'x', message: 'falha de teste' } } : { body: { Key: 'acn-privado/x', Id: 'x' } }; }
    const tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (tab !== 'ver_como_encerrar') gravacoes.push({ tab: tab || url, metodo, corpo, url: abrirUrl(url) }); const uma = /pgrst\.object/.test(cab(cabecalhos));
    if (falha['gravar:' + tab]) return erro('gravação recusada no teste');
    if (tab in T) {
      if (metodo === 'PATCH') { const s = filtrar(tab, url); s.forEach((x) => Object.assign(x, corpo)); return { status: 200, body: uma ? s[0] : s }; }
      const l = (Array.isArray(corpo) ? corpo : [corpo]).map((c) => { const x = { id: ID(novo++), ...c }; T[tab].push(x); return x; }); return { status: 201, body: uma ? l[0] : l };
    }
    return { status: 201, body: uma ? {} : [{}] };
  };
  return { T, falha, gravacoes, lidas, ler, gravar };
}
const SEM_VALORES = { nome: 'Pessoa do Fiscal', perfil: 'Fiscal', abas_permitidas: ['fiscal'], ver_valores: false };
module.exports = { criar, ID, SEM_VALORES };
