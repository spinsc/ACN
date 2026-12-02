// Teste no navegador do lado do COMPRAS da devolução (02/12/2026): a coluna "Devolvida" no quadro, o menu "Devolver ao solicitante" / "Retomar sem correção" e a marca "Corrigido pelo solicitante".
// Conta ZZTESTE como Admin, TODA gravação bloqueada; os pedidos são inventados (respostas simuladas).
// Rodar:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_devolucao_compras_lado_compras.cjs
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };
const base = { descricao_material: 'ZZ pedido\n', quantidade: 1, criado_por: 'solicitante@teste.local', criado_por_nome: 'Solicitante ZZ', reprocessos: 0, data_criacao: '2026-12-01T09:00:00Z', ultima_movimentacao_em: '2026-12-01T09:00:00Z',
  itens: [{ nome: 'ZZ item A', quantidade: 1 }, { nome: 'ZZ item B', quantidade: 2 }], vencedoras: null, vencedora_id: null, corrigida_em: null, motivo_devolucao: null };
const PEDIDOS = [
  { ...base, id: 'cccccccc-0000-0000-0000-000000000001', numero_pedido: 'PC-ZZ101', status_compra: 'Devolvida', status_antes_devolucao: 'Em Andamento', motivo_devolucao: 'Quantidade errada' },
  { ...base, id: 'cccccccc-0000-0000-0000-000000000002', numero_pedido: 'PC-ZZ102', status_compra: 'Em Andamento', corrigida_em: '2026-12-02T11:00:00Z' },
  { ...base, id: 'cccccccc-0000-0000-0000-000000000003', numero_pedido: 'PC-ZZ103', status_compra: 'Comprado' },
];
(async () => {
  const { browser, page, gravacoes } = await abrir({
    largura: 1500, altura: 950,
    simular: (url) => { if (/\/rest\/v1\/pcp_pedidos_compra\?select=\*/.test(url) && !/head=true/.test(url) && !/id=eq\./.test(url)) return { body: PEDIDOS }; return null; },
    escritaSimulada: () => ({ body: [] }),
  });
  try {
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-cmp-card, .acn-tabela tbody tr', { timeout: 40000 });
    await espera(1500);
    const quadro = await page.evaluate(() => ({
      cols: [...document.querySelectorAll('.acn-cmp-col, [data-acn-familia]')].map(c => c.innerText.slice(0, 40).replace(/\s+/g, ' ')).filter(t => /Devolvida/.test(t)),
      cartoes: [...document.querySelectorAll('.acn-tabela tbody tr')].map(c => c.innerText.replace(/\s+/g, ' ').slice(0, 300)).filter(t => /PC-ZZ/.test(t)),
      kpis: document.body.innerText.match(/Devolvida/g)?.length || 0,
    }));
    console.log(JSON.stringify(quadro));
    confere('a coluna / indicador "Devolvida" existe', quadro.kpis >= 1);
    confere('o pedido corrigido mostra a marca "Corrigido pelo solicitante"', quadro.cartoes.some(c => /PC-ZZ102/.test(c) && /Corrigido/.test(c)), JSON.stringify(quadro.cartoes));
    confere('o pedido devolvido mostra o motivo no cartão', quadro.cartoes.some(c => /PC-ZZ101/.test(c) && /Quantidade errada/.test(c)), JSON.stringify(quadro.cartoes));
    await page.screenshot({ path: path.join(SAIDA, 'devolucao_lado_compras.png') });
    // menu de um pedido Em Andamento: devolver ao solicitante
    const menu = async (num) => page.evaluate(async (n) => {
      const card = [...document.querySelectorAll('.acn-tabela tbody tr')].find(c => c.innerText.includes(n));
      const bt = [...card.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Etapa, edição e descarte' || b.getAttribute('aria-haspopup'));
      const sel = '[role="menu"] button, [role="menuitem"], .acn-menu-lista button';
      const antes = document.querySelectorAll(sel).length;   // os menus anteriores seguem no DOM: só vale o que apareceu agora
      bt.click(); await new Promise(r => setTimeout(r, 400));
      const itens = [...document.querySelectorAll(sel)].slice(antes).map(b => b.innerText.trim());
      document.body.click(); return itens;
    }, num);
    const mEm = await menu('PC-ZZ102');
    confere('Em Andamento: o menu tem "Devolver ao solicitante" e "Cancelar um item"', mEm.includes('Devolver ao solicitante') && mEm.includes('Cancelar um item'), JSON.stringify(mEm));
    await espera(400);
    const mDev = await menu('PC-ZZ101');
    confere('Devolvida: o menu tem "Retomar sem correção" e NÃO tem "Devolver ao solicitante"', mDev.includes('Retomar sem correção') && !mDev.includes('Devolver ao solicitante'), JSON.stringify(mDev));
    await espera(400);
    const mCom = await menu('PC-ZZ103');
    confere('Comprado: não há devolver nem cancelar item', !mCom.includes('Devolver ao solicitante') && !mCom.includes('Cancelar um item'), JSON.stringify(mCom));
    confere('nada foi gravado', gravacoes.filter(g => /pcp_pedidos_compra|compras_/.test(g.url)).length === 0, JSON.stringify(gravacoes.map(g => g.url)));
  } catch (e) { falhas++; console.log('ERRO: ' + (e && e.stack || e)); try { await page.screenshot({ path: path.join(SAIDA, 'devolucao_lado_compras_erro.png') }); } catch (_) {} }
  finally { await browser.close(); }
  console.log(`\n${total - falhas} de ${total} conferências ok` + (falhas ? `, ${falhas} FALHA(S)` : ''));
  process.exit(falhas ? 1 : 0);
})();
