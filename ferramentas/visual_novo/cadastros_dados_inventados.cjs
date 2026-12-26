// Dados INVENTADOS de Cotações, Clientes e Marketing para os testes do visual novo (etapa 17). `criar()` devolve um banco de mentira que guarda o que a tela grava.
const ID = (n) => `eeeeeeee-0000-4000-8000-0000000017${String(n).padStart(2, '0')}`;
const abrirUrl = (u) => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const DIA = (n) => new Date(Date.now() - n * 864e5).toISOString();
const item = (nome, mais) => ({ produto: nome, qt: 1, unidade: 'UN', custo_unit: 100, ipi_pct: 0, st_pct: 0, markup_pct: 100, difal_pct: 0, imposto_pct: 10, custo_fixo_pct: 0, moeda: 'REAL', tipo_calculo: 'CUSTO', grupo_nome: 'Item 1', lote_nome: 'Lote 1', fornecedor: 'Fornecedor Inventado', marca: 'Marca Inventada', ...mais });
const cotacao = (n, mais) => ({ id: ID(n), nome: 'Formação inventada ' + n, numero_cotacao: 'COT-2026-00' + n, tipo: 'Pregão', empresa: 'ACN', status: 'ativa', versao: 1, versao_raiz_id: null, setor: null, parametros_globais: { lote_qtd: 1 }, desconto_maximo_pct: 0, crm_oportunidade_id: null, opl_id: null, opl_numero: null,
  orgao_cliente: 'Prefeitura Inventada', itens: [item('Sirene inventada')], criado_por: 'Vendedora Inventada', criado_em: DIA(n), atualizado_em: DIA(n), ...mais });
const cliente = (n, nome, mais) => ({ id: ID(n), nome, tipo: 'PF', documento: null, nome_contato: null, cargo_contato: null, empresa: null, empresa_id: null, empresa_vinculada: null, telefones: [], emails: [], endereco: null, numero: null, complemento: null, bairro: null, cidade: null, estado: null, cep: null, observacoes: null, criado_em: DIA(9), atualizado_em: DIA(9), ...mais });
const op = (n, numero, mais) => ({ id: ID(n), opl: numero, cliente_nome: 'Cliente Inventado ' + n, status_geral: 'Em Producao', status_bom: 'BOM Liberado', status_almox: 'Kit OK', tipo_projeto: 'Viatura', modelo: 'Picape inventada', chassi: '9ZZINVENTADO00' + n, placa: 'ZZZ1A' + n, item_envio: false, liberado_divulgacao: true, data_entrada: DIA(n), quantidade: 1, ...mais });
const pedido = (n, mais) => ({ id: ID(n), numero_opl: 'A901.2612', local_registro: 'Pátio inventado', hora_turno: 'Tarde (14h-22h)', tipo: 'Foto', categoria: 'Entrega ao Cliente', observacoes: 'Pegar a lateral', status: 'Pendente', criado_por: 'zz@teste.invalid', criado_por_nome: 'Pessoa Inventada', created_at: DIA(1), ...mais });

function criar({ custos = true, muitos = 0 } = {}) {
  const EMPRESA = cliente(41, 'EMPRESA INVENTADA LTDA', { tipo: 'PJ', documento: '11.222.333/0001-44', nome_contato: 'Contato Inventado', cargo_contato: 'Compradora', empresa: 'Inventada', telefones: [{ numero: '(48) 3000-0000', tipo: 'Comercial' }], emails: [{ email: 'compras@inventada.invalid', tipo: 'NFe' }], endereco: 'Rua Inventada', numero: '10', bairro: 'Centro', cidade: 'Palhoça', estado: 'SC', cep: '88130-000', observacoes: '<b>Paga em dia</b>' });
  const T = {
    cotacoes_precos: [
      cotacao(1, { nome: 'Viatura da Prefeitura Inventada', crm_oportunidade_id: ID(90), itens: [item('Sirene inventada', { qt: 2 }), item('Barra inventada', { custo_unit: 500, markup_pct: 50 })] }),
      cotacao(2, { status: 'proposta_gerada', opl_id: ID(61), opl_numero: 'A901.2612', nome: 'Rádio móvel inventado' }), cotacao(3, { status: 'rascunho' }), cotacao(4, { status: 'cancelada', setor: 'reservado' }), cotacao(5, { status: 'aprovada', itens: [], nome: 'Formação sem itens' }),
    ],
    cotacoes_propostas: [{ id: ID(21), cotacao_id: ID(1), desconto_pct: 5, valor_total: 1150, valor_com_desconto: 1092.5, prazo_entrega: '15 dias úteis', observacoes: 'Entrega na sede', criado_por: 'vendas@teste.invalid', criado_em: DIA(2) }],
    cotacoes_aprovacoes: [{ id: ID(31), cotacao_id: ID(1), cotacao_nome: 'Viatura da Prefeitura Inventada', numero_cotacao: 'COT-2026-001', solicitado_por: 'vendas@teste.invalid', solicitado_em: DIA(1), desconto_pct: 12, motivo: 'Cliente antigo', status: 'pendente', resposta: null },
      { id: ID(32), cotacao_id: ID(1), solicitado_por: 'vendas@teste.invalid', solicitado_em: DIA(5), desconto_pct: 30, motivo: 'Tentativa', status: 'rejeitado', resposta: 'Alto demais', aprovado_por: 'gerente@teste.invalid' }],
    configuracoes_sistema: ['cotacoes_ver_custos_margens', 'cotacoes_ver_fornecedores', 'cotacoes_ver_markup'].map((chave) => ({ chave, valor: String(custos) })),
    cadastro_produtos: [{ id: ID(71), codigo: 'P71', nome: 'Kit inventado', unidade: 'UN', preco_venda: 1000, markup_pct: 40, difal_pct: 10, imposto_pct: 12, custo_fixo_pct: 3, fotos: ['x'], catalogo_url: 'https://exemplo.invalid/c', garantia_meses: 12, ativo: true }],
    cadastro_produtos_itens: [{ quantidade: 2, cadastro_itens: { id: 7101, ipi_pct: 10, st_pct: 0 } }], cadastro_itens_valores: [{ item_id: 7101, custo_unit: 100, custo_embalagem: null, custo_fixo_pct: null, markup_pct: null }],
    clientes: [EMPRESA, cliente(42, 'PESSOA INVENTADA', { documento: '111.222.333-44', empresa: 'Inventada', empresa_id: EMPRESA.id, empresa_vinculada: { id: EMPRESA.id, nome: EMPRESA.nome }, cargo_contato: 'Diretora', telefones: [{ numero: '(48) 99999-0000', tipo: 'Celular' }] }), cliente(43, 'SEM NADA INVENTADO'),
      ...Array.from({ length: muitos }, (_, i) => cliente(44, 'ZZ MUITOS ' + i, { id: `eeeeeeee-0000-4000-8000-0000001${String(i).padStart(5, '0')}` }))],
    fiscal_clientes: [{ cliente_id: EMPRESA.id, indicador_ie: 'contribuinte', inscricao_estadual: '123456789', codigo_ibge: '4211900', tipo_orgao: null, retem_ir: false }],
    oples: [op(61, 'A901.2612'), op(62, 'A902.2612', { status_geral: 'Em Espera PCP', status_bom: null, status_almox: null, item_envio: true }), op(63, 'A903.2612', { status_geral: 'Faturado e Disponivel para Entrega' })],
    mkt_intervencoes: [{ id: ID(81), opl_id: ID(61), numero_opl: 'A901.2612', observacoes: 'Fotos da montagem https://exemplo.invalid/fotos', criado_por: 'mkt@teste.invalid', criado_por_nome: 'Marketing Inventado', created_at: DIA(1) }],
    mkt_pedidos_registro: [pedido(51), pedido(52, { status: 'Realizado', tipo: 'Video', local_registro: 'Linha inventada' }), pedido(53, { status: 'Cancelado', tipo: 'Foto e Video', local_registro: 'Feira inventada', numero_opl: '' })],
  };
  const falha = {}, gravacoes = [], naoVistas = [], lidas = [];
  const cab = (r) => String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || '');
  const erro = (m) => ({ status: 500, body: { message: m, code: 'XX000' } });
  const filtrar = (tab, url) => {
    const q = new Map(url.split('?')[1].split('&').map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }));   /* a biblioteca de teste já entrega o endereço decodificado */ let l = [...(T[tab] || [])];
    for (const [k, v] of q) { const m = /^(eq|neq|in|ilike|is)\.(.*)$/.exec(v); if (!m || k.includes('.')) continue;
      const vale = { eq: (x) => String(x) === m[2], neq: (x) => String(x) !== m[2], in: (x) => m[2].replace(/[()"]/g, '').split(',').includes(String(x)), ilike: (x) => String(x || '').toLowerCase().includes(m[2].replace(/[%*]/g, '').toLowerCase()), is: (x) => String(x) === m[2] }[m[1]];
      if (/_norm$/.test(k)) continue; l = l.filter((x) => !(k in x) || vale(x[k])); }
    const norm = [...abrirUrl(url).matchAll(/nome_norm\.ilike\.[%*"]*([^%*",)]+)/g)].map((m) => m[1].toLowerCase());
    if (norm.length) l = l.filter((x) => norm.every((p) => [x.nome, x.codigo, x.documento, x.empresa, x.cidade].join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(p)));
    const lim = Number(q.get('limit')); return lim ? l.slice(0, lim) : l;
  };
  const ler = (url, r) => {
    if (/rpc\/entidades_com_alteracao_nao_vista/.test(url)) return { body: naoVistas };
    const tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(url) || [])[1]; if (!tab || !(tab in T)) return null;
    lidas.push(abrirUrl(url)); if (falha[tab]) return erro('leitura recusada no teste');
    const l = filtrar(tab, url);
    if (r?.method?.() === 'HEAD') return { headers: { 'content-range': `*/${l.length}` }, body: '' };
    return { body: /pgrst\.object/.test(cab(r)) ? l[0] || null : l };
  };
  let novo = 95;
  const gravar = (url, metodo, dados, cabecalhos) => {
    const tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (tab !== 'ver_como_encerrar') gravacoes.push({   /* a casca o chama ao abrir */ tab: tab || url, metodo, corpo, url: abrirUrl(url) }); const uma = /pgrst\.object/.test(cab(cabecalhos));
    if (falha['gravar:' + tab]) return falha['gravar:' + tab] === '23503' ? { status: 409, body: { message: 'fk', code: '23503' } } : erro('gravação recusada no teste');
    if (tab in T) {
      if (metodo === 'DELETE') { const sai = filtrar(tab, url); T[tab] = T[tab].filter((x) => !sai.includes(x)); return { status: 200, body: sai }; }
      if (metodo === 'PATCH') { const raiz = /or=\(id\.eq\.([^,]+),/.exec(abrirUrl(url)); const s = raiz ? T[tab].filter((x) => x.id === raiz[1] || x.versao_raiz_id === raiz[1]) : filtrar(tab, url); s.forEach((x) => Object.assign(x, corpo)); return { status: 200, body: uma ? s[0] : s }; }
      const l = (Array.isArray(corpo) ? corpo : [corpo]).map((c) => ({ ...(tab === 'mkt_pedidos_registro' ? { status: 'Pendente' } : {}), id: ID(novo++), created_at: DIA(0), criado_em: DIA(0), ...c })); T[tab].unshift(...l); return { status: 201, body: uma ? l[0] : l };
    }
    return { status: 201, body: uma ? {} : [{}] };
  };
  return { T, falha, gravacoes, naoVistas, lidas, ler, gravar };
}
const VENDEDORA = { nome: 'Vendedora Inventada', perfil: 'Compras', abas_permitidas: ['cotacoes', 'clientes', 'marketing'], ver_valores: false };
const GERENTE = { nome: 'Gerente Inventado', perfil: 'Gerente Comercial', abas_permitidas: ['cotacoes', 'clientes', 'marketing'], ver_valores: true };
module.exports = { criar, ID, VENDEDORA, GERENTE };
