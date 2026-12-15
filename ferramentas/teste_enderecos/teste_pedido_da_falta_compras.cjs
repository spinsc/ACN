// O pedido da falta de uma OP no quadro do Compras (Onda 2 do Almoxarifado, item 2.3, 15/12/2026): o selo "Falta para a OP" (vermelho) no cartão e a prioridade "OP parada" no quadro "O que foi pedido".
// Conta ZZTESTE como Admin, TODA gravação bloqueada; os pedidos são inventados.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pedido_da_falta_compras.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const base = { quantidade: 1, criado_por: 'estoque@teste.local', criado_por_nome: 'ZZ Estoque', reprocessos: 0, data_criacao: '2026-12-15T09:00:00Z', ultima_movimentacao: '2026-12-15T09:00:00Z', vencedoras: null, vencedora_id: null, vinculo_tipo: 'estoque', vinculo_id: 'cccccccc-0000-0000-0000-0000000000a1', vinculo_descricao: '9002 · ZZ CONECTOR', status_compra: 'Pendente', criado_por_setor: 'Estoque (automático)' };
const PEDIDOS = [
  { ...base, id: 'cccccccc-0000-0000-0000-000000000011', numero_pedido: 'PC-ZZ201', opl: 'A9841.2612', descricao_material: 'Falta para a OP A9841.2612 — ZZ CONECTOR\nSaldo chegou a 3 UN.', itens: [{ nome: 'ZZ CONECTOR', quantidade: 6 }], prazo_entrega: '2026-12-30', observacoes_compra: 'Prioridade: OP parada\nRequisição aberta automaticamente pelo controle de estoque — ninguém digitou.\nÉ o que falta para a OP A9841.2612 (ZZCLIENTE): tem carro esperando.' },
  { ...base, id: 'cccccccc-0000-0000-0000-000000000012', numero_pedido: 'PC-ZZ202', opl: null, descricao_material: 'Reposição de estoque — ZZ PARAFUSO\nSaldo chegou a 2 UN.', itens: [{ nome: 'ZZ PARAFUSO', quantidade: 20 }], prazo_entrega: null, observacoes_compra: 'Requisição aberta automaticamente pelo controle de estoque — ninguém digitou.' },
];
(async () => {
  const t = await abrir({ largura: 1500, altura: 950,
    simular: (url) => { if (/\/rest\/v1\/pcp_pedidos_compra\?select=\*/.test(url) && !/head=true/.test(url) && !/id=eq\./.test(url)) return { body: PEDIDOS }; return null; },
    escritaSimulada: () => ({ body: [] }) });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-cmp-origem', { timeout: 40000 });
    await espera(1500);
    const selos = await page.evaluate(() => [...document.querySelectorAll('.acn-cmp-origem')].map(e => ({ texto: e.innerText.replace(/\s+/g, ' ').trim(), familia: e.getAttribute('data-acn-familia'), linha: (e.closest('tr, .acn-cmp-card') || {}).innerText ? e.closest('tr, .acn-cmp-card').innerText.replace(/\s+/g, ' ').slice(0, 160) : '' })));
    const falta = selos.find(s => /PC-ZZ201/.test(s.linha)), repos = selos.find(s => /PC-ZZ202/.test(s.linha));
    confere('o pedido da falta de OP tem o selo "Falta para a OP", vermelho', falta && /Falta para a OP/.test(falta.texto) && falta.familia === 'erro', falta);
    confere('a reposição da prateleira segue "Reposição de estoque", verde', repos && /Reposição de estoque/.test(repos.texto) && repos.familia === 'ok', repos);
    await page.screenshot({ path: path.join(FOTOS, 'pedido_falta_compras_quadro.png') });
    // abre o pedido da falta: o quadro "O que foi pedido" mostra a prioridade "OP parada" e o prazo, sem repetir a linha da prioridade nas observações
    await page.evaluate(() => { const tr = [...document.querySelectorAll('tbody tr, .acn-cmp-card')].find(x => x.innerText.includes('PC-ZZ201')); const a = tr && [...tr.querySelectorAll('button')].find(b => /^\s*Resumo\s*$/i.test(b.innerText)); a.click(); });
    await espera(2500);
    const detalhe = await page.evaluate(() => { const q = document.querySelector('[data-solicitacao]'); return q ? q.innerText.replace(/\s+/g, ' ') : ''; });
    confere('o quadro "O que foi pedido" mostra a prioridade "OP parada"', /Prioridade\s*OP parada/i.test(detalhe), detalhe.slice(0, 300));
    confere('...e as observações não repetem a linha "Prioridade:"', !/Prioridade:/.test(detalhe) && /tem carro esperando/.test(detalhe), detalhe.slice(0, 400));
    await page.screenshot({ path: path.join(FOTOS, 'pedido_falta_compras_detalhe.png') });
    confere('nada foi gravado', t.gravacoes.filter(g => /pcp_pedidos_compra|compras_/.test(g.url)).length === 0, t.gravacoes.map(g => g.url));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } catch (e) { falhas++; console.log('ERRO: ' + (e && e.stack || e)); try { await page.screenshot({ path: path.join(FOTOS, 'pedido_falta_compras_erro.png') }); } catch (_) {} }
  finally { await browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
