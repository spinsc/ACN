// Levantamento dos itens para a contagem do estoque de 2027 (PLANO_ALMOXARIFADO.md, item 5.1, 11/12/2026). SÓ LEITURA: nada é gravado, nada é desativado.
// Para cada item ATIVO do cadastro diz se há algum sinal de uso (BOM, venda, movimento de estoque, reserva, demanda, reposição, pedido de compra, estrutura de instalação),
// em que fontes, quantas linhas de BOM e quantas OPs, e junta tudo numa planilha (CSV com ponto e vírgula e marca UTF-8, que o Excel abre direto).
// "Sem sinal" NÃO quer dizer "nunca será usado": a BOM só existe desde 09/09/2026 e o estoque só se move desde 24/09/2026; o PCP e o Almoxarifado decidem em cima da lista.
// A planilha traz nomes e códigos da empresa: fica em ESTOQUE_2027/ (fora do git, o repositório é público) e nunca deve ser commitada.
// Como rodar (a conta de teste ZZTESTE precisa da senha em %USERPROFILE%\.acn-teste\zzteste.json):  node ferramentas/estoque_2027/levantar_itens.cjs [pasta de saída]
const fs = require('fs');
const path = require('path');
const { crachaDeTeste, URL_BASE, ANON } = require('../auditoria_layout/cracha_teste.cjs');

const SAIDA = process.argv[2] || path.join(__dirname, '..', '..', 'ESTOQUE_2027');
const TAM = 1000;   // o banco corta cada leitura em 1.000 linhas

async function lerTudo(token, tabela, colunas, ordem = 'id') {
  const linhas = [];
  for (let de = 0; ; de += TAM) {
    const url = `${URL_BASE}/rest/v1/${tabela}?select=${encodeURIComponent(colunas)}&order=${ordem}.asc`;
    const r = await fetch(url, { headers: { apikey: ANON, Authorization: 'Bearer ' + token, Range: `${de}-${de + TAM - 1}`, 'Range-Unit': 'items' } });
    if (!r.ok) throw new Error(`${tabela}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    const parte = await r.json();
    linhas.push(...parte);
    if (parte.length < TAM) break;
  }
  return linhas;
}

const contar = (mapa, chave, n = 1) => { if (chave) mapa.set(String(chave), (mapa.get(String(chave)) || 0) + n); };
const lista = (v) => (Array.isArray(v) ? v : []);
const csv = (v) => { const t = String(v ?? ''); return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };

(async () => {
  const token = (await crachaDeTeste()).access_token;
  const le = (t, c, o) => lerTudo(token, t, c, o);
  const [itens, ops, pedidos, movs, reservas, demandas, repos, vim, vrm, chic] = await Promise.all([
    le('cadastro_itens', 'id,codigo,nome,categoria,unidade,ativo,controla_estoque,estoque_atual,estoque_minimo,origem_producao,tem_serial,criado_em'),
    le('oples', 'id,opl,data_entrada,bom_itens,itens_vendidos,excluida_em'),
    le('pcp_pedidos_compra', 'id,itens'),
    le('estoque_movimentos', 'id,item_id'),
    le('estoque_reservas', 'id,item_id'),
    le('demandas_setoriais', 'id,item_id'),
    le('almoxarifado_solicitacoes_reposicao', 'id,item_id'),
    le('veiculo_item_materiais', 'id,item_id,material_item_id'),
    le('veiculo_regra_materiais', 'id,material_item_id'),
    le('chicote_materiais', 'chicote_item_id,material_item_id', 'chicote_item_id'),
  ]);

  const bomLinhas = new Map(), bomOps = new Map(), vendas = new Map(), compras = new Map(), mov = new Map(), res = new Map(), dem = new Map(), rep = new Map(), estr = new Map();
  const ultimaOp = new Map();   // a data mais nova da OP em que o item entrou na BOM
  let opsComBom = 0;
  for (const o of ops) {
    if (o.excluida_em) continue;
    const vistos = new Set(); let temBom = false;
    for (const b of lista(o.bom_itens)) {
      if (!b?.item_id) continue;
      temBom = true; contar(bomLinhas, b.item_id);
      if (!vistos.has(b.item_id)) { vistos.add(b.item_id); contar(bomOps, b.item_id); }
      if (o.data_entrada && (!ultimaOp.get(b.item_id) || o.data_entrada > ultimaOp.get(b.item_id))) ultimaOp.set(b.item_id, o.data_entrada);
    }
    if (temBom) opsComBom++;
    for (const v of lista(o.itens_vendidos)) contar(vendas, v?.item_id);
  }
  for (const p of pedidos) for (const x of lista(p.itens)) contar(compras, x?.item_id);
  movs.forEach(m => contar(mov, m.item_id)); reservas.forEach(m => contar(res, m.item_id)); demandas.forEach(m => contar(dem, m.item_id)); repos.forEach(m => contar(rep, m.item_id));
  vim.forEach(m => { contar(estr, m.item_id); contar(estr, m.material_item_id); }); vrm.forEach(m => contar(estr, m.material_item_id)); chic.forEach(m => { contar(estr, m.chicote_item_id); contar(estr, m.material_item_id); });

  const ativos = itens.filter(i => i.ativo);
  const linhas = ativos.map(i => {
    const id = String(i.id);
    const fontes = [['BOM', bomLinhas], ['venda', vendas], ['movimento', mov], ['reserva', res], ['demanda', dem], ['reposição', rep], ['compra', compras], ['estrutura', estr]].filter(([, m]) => m.has(id)).map(([n]) => n);
    const usoReal = ['BOM', 'venda', 'movimento', 'reserva', 'demanda', 'reposição'].some(f => fontes.includes(f));
    const grupo = usoReal ? '1 - uso real na fábrica' : fontes.length ? '2 - só compra ou estrutura' : '3 - sem sinal nenhum';
    return { i, fontes, grupo, bom: bomLinhas.get(id) || 0, nOps: bomOps.get(id) || 0, compras: compras.get(id) || 0, ultima: ultimaOp.get(id) || '' };
  }).sort((a, b) => a.grupo.localeCompare(b.grupo) || b.bom - a.bom || String(a.i.nome).localeCompare(String(b.i.nome), 'pt-BR'));

  const cab = ['Grupo', 'Código', 'Nome', 'Categoria', 'Unidade', 'Controlado hoje', 'Saldo gravado', 'Mínimo', 'Onde aparece', 'Linhas de BOM', 'OPs com BOM', 'Pedidos de compra', 'Última OP (entrada)', 'Cadastrado em', 'Tem serial', 'Origem'];
  const corpo = linhas.map(({ i, fontes, grupo, bom, nOps, compras: c, ultima }) => [grupo, i.codigo, i.nome, i.categoria || '(sem categoria)', i.unidade, i.controla_estoque ? 'sim' : '', i.estoque_atual ?? '', i.estoque_minimo ?? '', fontes.join(' + '), bom || '', nOps || '', c || '', ultima ? String(ultima).slice(0, 10) : '', String(i.criado_em || '').slice(0, 10), i.tem_serial ? 'sim' : '', i.origem_producao || '']);
  fs.mkdirSync(SAIDA, { recursive: true });
  const arq = path.join(SAIDA, 'itens_para_a_contagem_2027.csv');
  fs.writeFileSync(arq, '﻿' + [cab, ...corpo].map(l => l.map(csv).join(';')).join('\r\n') + '\r\n');

  const por = (g) => linhas.filter(l => l.grupo === g).length;
  const porCat = {};
  for (const l of linhas) { const c = l.i.categoria || '(sem categoria)'; (porCat[c] ||= { total: 0, g1: 0, g2: 0, g3: 0 }); porCat[c].total++; porCat[c]['g' + l.grupo[0]]++; }
  console.log(JSON.stringify({
    itensAtivos: ativos.length, opsComBom, grupo1_usoReal: por('1 - uso real na fábrica'), grupo2_soCompraOuEstrutura: por('2 - só compra ou estrutura'), grupo3_semSinal: por('3 - sem sinal nenhum'),
    controladosHoje: ativos.filter(i => i.controla_estoque).length, porCategoria: porCat, arquivo: arq,
  }, null, 1));
})().catch(e => { console.error('ERRO', e.message); process.exit(1); });
