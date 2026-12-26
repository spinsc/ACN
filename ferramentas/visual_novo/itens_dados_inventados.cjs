// Dados INVENTADOS do Cadastro de itens e de Produtos para os testes do visual novo (etapa 19). `criar()` devolve um banco de mentira que guarda o que a tela grava.
const ID = (n) => `eeeeeeee-0000-4000-8000-0000000019${String(n).padStart(2, '0')}`;
const abrirUrl = (u) => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const item = (n, codigo, nome, mais) => ({ id: ID(n), codigo, nome, nome_norm: nome.toLowerCase(), codigo_norm: String(codigo || '').toLowerCase(), descricao: null, unidade: 'UN', categoria: 'Elétrico', ncm: '85122011', marca: 'Marca Inventada', fornecedor: 'Fornecedor Inventado', moeda: 'REAL', compra_multiplo: 1,
  ipi_pct: 0, st_pct: 0, difal_pct: 0, imposto_pct: 16, ativo: true, origem_producao: 'externa', setor_fabricante: null, setor_separacao: null, tem_serial: false, eh_conjunto_instalacao: false, controla_estoque: false, estoque_atual: 0, estoque_minimo: null, estoque_ideal: null, local_estoque: null,
  tem_inacabado: false, estoque_inacabado: 0, inacabado_minimo: null, inacabado_ideal: null, servico_acabamento: null, servico_bruto: null, criado_por: 'zz@teste.invalid', ...mais });
const produto = (n, codigo, nome, mais) => ({ id: ID(n), codigo, nome, descricao: null, categoria: 'Kit Instalação', unidade: 'UN', ncm: '85122011', markup_pct: 100, custo_fixo_pct: 3, imposto_pct: 16, difal_pct: 0, garantia_meses: 12, preco_manual: false, preco_venda: 440, observacoes: null, ativo: true, fotos: [], catalogo_url: null, criado_por: 'zz@teste.invalid', ...mais });
const FOTO = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80"%3E%3Crect width="80" height="80" fill="%230f5f78"/%3E%3C/svg%3E';

function criar({ muitos = 0 } = {}) {
  const itens = [
    item(1, '1001', 'SIRENE INVENTADA 100W', { descricao: 'Sirene de teste com corneta', ipi_pct: 10, tem_serial: true, controla_estoque: true, estoque_atual: 7, estoque_minimo: 5, estoque_ideal: 20, local_estoque: 'A-03-02' }),
    item(2, '1002', 'RADIO MOVEL INVENTADO', { categoria: 'Eletrônico', moeda: 'USD', compra_multiplo: 2, setor_separacao: 'Telecom', st_pct: 5 }),
    item(3, '1003', 'CHICOTE INVENTADO DIANTEIRO', { categoria: 'Chicote', origem_producao: 'interna', setor_fabricante: 'Chicotes', marca: '', fornecedor: '' }),
    item(4, '1004', 'SUPORTE INVENTADO', { categoria: 'Mecânico', origem_producao: 'interna', setor_fabricante: 'Serralheria', controla_estoque: true, estoque_atual: 2, estoque_minimo: 4, estoque_ideal: 10, tem_inacabado: true, estoque_inacabado: 9, inacabado_minimo: 3, inacabado_ideal: 30, servico_acabamento: 'pintura preta', servico_bruto: 'corte e dobra' }),
    item(5, '1005', 'ITEM INVENTADO PARADO', { ativo: false }), item(6, '1687', 'CONJUNTO ELETRICO', { eh_conjunto_instalacao: true, tem_serial: true, ncm: null }),
    ...Array.from({ length: muitos }, (_, i) => item(0, 'M' + String(i).padStart(3, '0'), 'ZZ MUITOS ' + String(i).padStart(3, '0'), { id: `eeeeeeee-0000-4000-8000-0000019${String(i).padStart(5, '0')}` })),
  ];
  const valor = (n, custo, mais) => ({ item_id: ID(n), custo_unit: custo, custo_embalagem: null, custo_fixo_pct: 3, markup_pct: 30, ...mais });
  const T = {
    cadastro_itens: itens,
    cadastro_itens_valores: [valor(1, 100), valor(2, 250.5, { custo_embalagem: 501 }), valor(3, 40), valor(4, 12.3456)],
    itens_unificacoes: [{ codigo_duplicado: 'DUP1' }],
    fiscal_itens: [], fiscal_custo_aplicacoes: [],
    chicote_materiais: [], cadastro_itens_materiais: [],
    cadastro_produtos: [
      produto(21, 'P21', 'KIT INVENTADO COMPLETO', { descricao: 'Kit de teste', observacoes: 'Conferir o suporte', fotos: [FOTO], catalogo_url: 'https://exemplo.invalid/catalogo.pdf' }),
      produto(22, 'P22', 'KIT INVENTADO MENOR', { preco_manual: true, preco_venda: 999.9, categoria: 'Chicote' }), produto(23, null, 'KIT INVENTADO VAZIO', { preco_venda: 0, ativo: false, categoria: null }),
    ],
    cadastro_produtos_itens: [
      { id: ID(31), produto_id: ID(21), item_id: ID(1), item_nome: 'SIRENE INVENTADA 100W', item_codigo: '1001', quantidade: 2, unidade: 'UN', observacoes: 'na frente', ordem: 0, produto_filho_id: null },
      { id: ID(32), produto_id: ID(21), item_id: null, item_nome: 'KIT INVENTADO MENOR', item_codigo: 'P22', quantidade: 1, unidade: 'KIT', observacoes: null, ordem: 1, produto_filho_id: ID(22) },
      { id: ID(33), produto_id: ID(22), item_id: ID(3), item_nome: 'CHICOTE INVENTADO DIANTEIRO', item_codigo: '1003', quantidade: 1, unidade: 'UN', observacoes: null, ordem: 0, produto_filho_id: null },
    ],
    cadastro_produtos_anexos: [{ id: ID(41), produto_id: ID(21), nome: 'desenho-inventado.pdf', url: 'privado:produtos/x/projeto/desenho.pdf', criado_por: 'Pessoa Inventada', criado_em: '2026-12-01T12:00:00Z' }],
    cotacoes_precos: [],
  };
  const falha = {}, gravacoes = [], lidas = [];
  const cab = (r) => String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || '');
  const erro = (m) => ({ status: 500, body: { message: m, code: 'XX000' } });
  const simples = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const filtrar = (tab, url) => {
    const aberta = abrirUrl(url), q = new Map(aberta.split('?').slice(1).join('?').split('&').map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; })); let l = [...(T[tab] || [])];
    for (const [k, v] of q) { const m = /^(eq|neq|in)\.(.*)$/.exec(v); if (!m || k.includes('.')) continue;
      const vale = { eq: (x) => String(x) === m[2], neq: (x) => String(x) !== m[2], in: (x) => m[2].replace(/[()"]/g, '').split(',').includes(k.endsWith('_norm') ? simples(x) : String(x)) }[m[1]]; l = l.filter((x) => !(k in x) || vale(x[k])); }
    const palavras = [...aberta.matchAll(/nome_norm\.ilike\.[%*"]*([^%*",)]+)/g)].map((m) => simples(m[1])); if (palavras.length) l = l.filter((x) => palavras.every((p) => simples(x.nome + ' ' + x.codigo).includes(p)));
    const o = /order=([a-z_]+)\.(asc|desc)/.exec(aberta); if (o) l.sort((a, b) => (a[o[1]] === b[o[1]] ? 0 : (typeof a[o[1]] === 'number' ? a[o[1]] - b[o[1]] : String(a[o[1]] ?? '').localeCompare(String(b[o[1]] ?? '')))) * (o[2] === 'desc' ? -1 : 1));
    return l;
  };
  const embutir = (tab, l) => (tab !== 'cadastro_produtos_itens' ? l : l.map((x) => ({ ...x, cadastro_itens: T.cadastro_itens.find((i) => i.id === x.item_id) || null, filho: T.cadastro_produtos.find((p) => p.id === x.produto_filho_id) || null, pai: T.cadastro_produtos.find((p) => p.id === x.produto_id) || null })));
  const ler = (url, r) => {
    const tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(url) || [])[1]; if (!tab || !(tab in T)) return null;
    lidas.push(abrirUrl(url)); if (falha[tab]) return erro('leitura recusada no teste');
    let l = filtrar(tab, url); const h = typeof r?.headers === 'function' ? r.headers() : {}, faixa = /(\d+)-(\d+)/.exec(h.range || ''), de = Number(/offset=(\d+)/.exec(url)?.[1] || (faixa ? faixa[1] : 0)), n = Number(/limit=(\d+)/.exec(url)?.[1] || (faixa ? faixa[2] - faixa[1] + 1 : 1000));
    if (r?.method?.() === 'HEAD') return { headers: { 'content-range': `*/${l.length}` }, body: '' };
    l = embutir(tab, l.slice(de, de + n)); return { body: /pgrst\.object/.test(cab(r)) ? l[0] || null : l };
  };
  let novo = 60;
  const gravar = (url, metodo, dados, cabecalhos) => {
    const tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (tab !== 'ver_como_encerrar') gravacoes.push({ tab: tab || url, metodo, corpo, url: abrirUrl(url) }); const uma = /pgrst\.object/.test(cab(cabecalhos));
    if (falha['gravar:' + tab]) return erro('gravação recusada no teste');
    if (tab in T) {
      if (metodo === 'DELETE') { const sai = filtrar(tab, url); T[tab] = T[tab].filter((x) => !sai.includes(x)); return { status: 200, body: sai }; }
      if (metodo === 'PATCH') { const s = filtrar(tab, url); s.forEach((x) => Object.assign(x, corpo)); return { status: 200, body: uma ? s[0] : s }; }
      const chave = tab === 'cadastro_itens_valores' ? 'item_id' : /on_conflict=codigo/.test(url) ? 'codigo' : 'id';
      const l = (Array.isArray(corpo) ? corpo : [corpo]).map((c) => { const velho = c[chave] && T[tab].find((x) => x[chave] === c[chave]); if (velho) return Object.assign(velho, c); const x = { ...(tab === 'cadastro_itens' ? item(novo, String(9000 + novo), '') : {}), id: ID(novo++), ...c }; if (tab === 'cadastro_itens' && !x.codigo) x.codigo = String(9000 + novo); T[tab].push(x); return x; });
      return { status: 201, body: uma ? l[0] : l };
    }
    return { status: 201, body: uma ? {} : [{}] };
  };
  return { T, falha, gravacoes, lidas, ler, gravar };
}
const VENDEDOR = { nome: 'Vendedor Inventado', perfil: 'Comercial', abas_permitidas: ['cadastro_itens', 'cadastro_produtos'], ver_valores: false };
module.exports = { criar, ID, VENDEDOR };
