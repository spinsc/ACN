// Teste no navegador da DEVOLUÇÃO de compras e do cancelamento pelo solicitante (02/12/2026): a aba "Devolvidas" de Minhas solicitações, "Corrigir e devolver ao Compras",
// "Cancelar um item", "Cancelar solicitação" só até "Aprovado" e as demandas em que a pessoa é participante.
// O usuário do navegador tem perfil Producao (não é do Compras), para ver o que o SOLICITANTE vê. Mesmo método dos outros testes: conta ZZTESTE, TODA gravação bloqueada; as compras e a demanda são INVENTADAS (respostas simuladas), o resto vem do banco real só para leitura.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_devolucao_compras.cjs
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const EU = 'zzteste@teste.local';
const base = { descricao_material: 'COMPRA\n', quantidade: 1, comprador_nome: null, fornecedor: null, valor_compra: null, prazo_entrega: null, data_prevista_recebimento: null,
  ultima_movimentacao_em: '2026-12-01T12:00:00Z', vinculo_tipo: null, vinculo_descricao: null, opl: null, numero_oc: null, centro_custo: null, motivo_descarte: null, reprocessos: 0,
  observacoes_compra: null, criado_por: EU, criado_por_nome: 'ZZTESTE', criado_por_setor: 'Teste', link_url: null, observacoes: null, forma_recebimento: null, vencedoras: null, vencedora_id: null,
  status_antes_devolucao: null, motivo_devolucao: null, devolvida_em: null, corrigida_em: null };
const itens3 = [{ nome: 'ZZ Parafuso', quantidade: 10 }, { nome: 'ZZ Porca', quantidade: 5 }, { nome: 'ZZ Arruela', quantidade: 2 }];
const COMPRAS = [
  { ...base, id: 'aaaaaaaa-0000-0000-0000-000000000001', numero_pedido: 'PC-ZZ001', status_compra: 'Devolvida', status_antes_devolucao: 'Em Andamento', motivo_devolucao: 'A quantidade do parafuso está errada', devolvida_em: '2026-12-02T10:00:00Z', data_criacao: '2026-12-01T09:00:00Z', itens: itens3 },
  { ...base, id: 'aaaaaaaa-0000-0000-0000-000000000002', numero_pedido: 'PC-ZZ002', status_compra: 'Aprovado', data_criacao: '2026-12-01T08:00:00Z', itens: itens3 },
  { ...base, id: 'aaaaaaaa-0000-0000-0000-000000000003', numero_pedido: 'PC-ZZ003', status_compra: 'Comprado', data_criacao: '2026-11-30T08:00:00Z', itens: itens3 },
];
const DEMANDA_PARTICIPANTE = { id: 'bbbbbbbb-0000-0000-0000-000000000001', titulo: 'ZZ Demanda de outra pessoa', descricao: 'x', setor: 'Engenharia', status: 'Pendente', criado_em: '2026-12-01T07:00:00Z',
  atualizado_em: '2026-12-01T07:00:00Z', criado_por: 'outra@teste.local', criado_por_nome: 'Outra Pessoa', membros: [{ email: EU, nome: 'ZZTESTE' }] };

(async () => {
  const { browser, page, gravacoes } = await abrir({
    largura: 1500, altura: 950, usuario: { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: EU, perfil: 'Producao' },
    simular: (url) => {
      if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /id=eq\./.test(url)) { const id = (/id=eq\.([0-9a-f-]+)/.exec(url) || [])[1]; return { body: COMPRAS.find(c => c.id === id) || null }; }
      if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /criado_por=ilike/.test(url)) return { body: COMPRAS };
      if (/\/rest\/v1\/pcp_pedidos_compra_historico\?/.test(url)) return { body: [{ pedido_id: COMPRAS[0].id, usuario_nome: 'Comprador ZZ', criado_em: '2026-12-02T10:00:00Z' }] };
      // a consulta de participante tem de ir como JSON de verdade (cs.[{...}]): como lista do JavaScript o banco recusava ("invalid input syntax for type json"), e o teste não via porque simulava tudo
      if (/\/rest\/v1\/demandas_avulsas\?/.test(url)) return /membros=cs/.test(url) ? { body: /membros=cs\.\[\{"/.test(url) ? [DEMANDA_PARTICIPANTE] : { message: 'invalid input syntax for type json', code: '22P02' }, status: /membros=cs\.\[\{"/.test(url) ? 200 : 400 } : { body: [] };
      return null;
    },
    escritaSimulada: (url, metodo, corpo) => {
      if (/rpc\/compras_corrigir_devolucao/.test(url)) return { body: { numero: 'PC-ZZ001', destino: 'Em Andamento', criado_por: EU, pelo_solicitante: true } };
      if (/rpc\/compras_cancelar_item/.test(url)) return { body: { numero: 'PC-ZZ002', de: 'Aprovado', para: 'Em Andamento', criado_por: EU, item_nome: 'ZZ Porca', restantes: 2, escolha_desfeita: true, cotacoes_sem_linhas: 0 } };
      return { body: [] };
    },
  });
  const textoDe = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' | '), sel);
  const clicarTexto = (sel, texto) => page.evaluate((s, t) => { const b = [...document.querySelectorAll(s)].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t); if (b) b.click(); return !!b; }, sel, texto);
  try {
    await page.goto(BASE + '#/minhas-solicitacoes', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-tabela tbody tr', { timeout: 30000 });
    await espera(1200);

    const topo = await page.evaluate(() => ({
      hash: location.hash,
      abas: [...document.querySelectorAll('.acn-abas button, [role="tab"]')].map(b => b.innerText.replace(/\s+/g, ' ').trim()),
      faixa: [...document.querySelectorAll('.acn-faixa')].map(f => f.innerText.replace(/\s+/g, ' ').trim()),
      linhas: [...document.querySelectorAll('.acn-tabela tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim()),
    }));
    console.log(JSON.stringify(topo));
    confere('o endereço é #/minhas-solicitacoes e há duas abas: Solicitações e Devolvidas (1)', topo.hash === '#/minhas-solicitacoes' && topo.abas.some(a => /^Solicitações/.test(a)) && topo.abas.some(a => /^Devolvidas\s*1/.test(a)), JSON.stringify(topo.abas) + topo.hash);
    confere('uma faixa vermelha avisa que uma compra foi devolvida', topo.faixa.some(f => /compra sua foi devolvida/.test(f)), JSON.stringify(topo.faixa));
    confere('a demanda em que a pessoa é participante aparece com o selo "Você é participante" e quem abriu', topo.linhas.some(l => /ZZ Demanda de outra pessoa/.test(l) && /Você é participante · aberta por Outra Pessoa/.test(l)), JSON.stringify(topo.linhas));
    confere('as três compras aparecem (Devolvida, Aprovado e Comprado)', ['PC-ZZ001', 'PC-ZZ002', 'PC-ZZ003'].every(n => topo.linhas.some(l => l.includes(n))), JSON.stringify(topo.linhas));

    // ações da linha: só as compras que ainda dá para cancelar têm o menu
    const menus = await page.evaluate(() => [...document.querySelectorAll('.acn-tabela tbody tr')].map(tr => ({ t: tr.innerText.slice(0, 40).replace(/\s+/g, ' '), menu: !!tr.querySelector('button[aria-haspopup], .acn-menu-acoes button, button[aria-label="Corrigir ou cancelar"]') })));
    confere('a compra já Comprada não tem menu de cancelar; a Aprovada e a Devolvida têm', menus.find(m => /PC-ZZ003/.test(m.t))?.menu === false && menus.find(m => /PC-ZZ002/.test(m.t))?.menu === true && menus.find(m => /PC-ZZ001/.test(m.t))?.menu === true, JSON.stringify(menus));
    await page.screenshot({ path: path.join(SAIDA, 'devolucao_solicitacoes.png') });

    // ── aba Devolvidas ──
    await clicarTexto('.acn-abas button, [role="tab"]', (topo.abas.find(a => /^Devolvidas/.test(a)) || ''));
    // visual novo (etapa 26): cada devolvida é um item da lista, com a ficha e os botões ao lado
    await page.waitForSelector('.acn-vn-item-abrir', { timeout: 10000 });
    await page.click('.acn-vn-item-abrir');
    await page.waitForSelector('.acn-vn-detalhe', { timeout: 10000 });
    await espera(400);
    const dev = await page.evaluate(() => ({ hash: location.hash, texto: document.querySelector('.acn-vn-detalhe').innerText.replace(/\s+/g, ' '), n: document.querySelectorAll('.acn-vn-item-abrir').length }));
    confere('a aba Devolvidas vai para #/minhas-solicitacoes/devolvidas e mostra só a compra devolvida', dev.hash === '#/minhas-solicitacoes/devolvidas' && dev.n === 1 && /PC-ZZ001/.test(dev.texto), JSON.stringify(dev));
    confere('o cartão mostra o motivo, quem devolveu e os botões de corrigir e cancelar', /A quantidade do parafuso está errada/.test(dev.texto) && /Comprador ZZ/.test(dev.texto) && /Corrigir e devolver ao Compras/.test(dev.texto) && /Cancelar um item/.test(dev.texto) && /Cancelar solicitação/.test(dev.texto), dev.texto);
    await page.screenshot({ path: path.join(SAIDA, 'devolucao_devolvidas.png') });

    // ── corrigir e devolver: o resumo é obrigatório e a gravação sai pela função do banco ──
    await clicarTexto('.acn-vn-detalhe button', 'Corrigir e devolver ao Compras');
    await page.waitForSelector('.modal-box textarea', { timeout: 15000 });
    const jan = await page.evaluate(() => ({ titulo: document.querySelector('.modal-title, .acn-vn-janela-nome h1')?.innerText, texto: document.querySelector('.modal-box').innerText.replace(/\s+/g, ' ') }));
    confere('a janela pede o que foi corrigido e mostra o motivo da devolução', /Devolver ao Compras/.test(jan.titulo) && /A quantidade do parafuso está errada/.test(jan.texto), JSON.stringify(jan).slice(0, 300));
    await page.evaluate(() => [...document.querySelectorAll('.modal-box button')].find(b => /^Devolver ao Compras$/.test(b.innerText.trim())).click());
    await espera(500);
    confere('sem o resumo a janela não grava nada', gravacoes.filter(g => /compras_corrigir_devolucao/.test(g.url)).length === 0);
    await page.type('.modal-box textarea', 'Corrigi a quantidade do parafuso para 8');
    await page.evaluate(() => [...document.querySelectorAll('.modal-box button')].find(b => /^Devolver ao Compras$/.test(b.innerText.trim())).click());
    await espera(1500);
    const g1 = gravacoes.filter(g => /compras_corrigir_devolucao/.test(g.url));
    const c1 = g1.length ? JSON.parse(g1[g1.length - 1].corpo) : null;
    confere('a gravação saiu pela função do banco, com o pedido e o resumo', !!c1 && c1.p_pedido_id === COMPRAS[0].id && /parafuso para 8/.test(c1.p_resumo), JSON.stringify(c1));
    confere('depois de devolver a janela fecha', (await page.$('.modal-box textarea')) === null);

    // ── cancelar UM item de uma compra Aprovada ──
    await clicarTexto('.acn-abas button, [role="tab"]', 'Solicitações');
    await page.waitForSelector('.acn-tabela tbody tr', { timeout: 10000 });
    await espera(500);
    const aberto = await page.evaluate(() => {
      const tr = [...document.querySelectorAll('.acn-tabela tbody tr')].find(t => /PC-ZZ002/.test(t.innerText));
      const bt = [...tr.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Corrigir ou cancelar' || b.getAttribute('aria-haspopup'));
      bt.click(); return !!bt;
    });
    await espera(400);
    const itensMenu = await page.evaluate(() => [...document.querySelectorAll('[role="menu"] button, [role="menuitem"], .acn-menu-lista button')].map(b => b.innerText.trim()).filter(Boolean));
    confere('o menu da compra Aprovada oferece cancelar um item e cancelar a solicitação (mas não "Corrigir")', aberto && itensMenu.includes('Cancelar um item') && itensMenu.includes('Cancelar solicitação') && !itensMenu.includes('Corrigir e devolver ao Compras'), JSON.stringify(itensMenu));
    await page.evaluate(() => [...document.querySelectorAll('[role="menu"] button, [role="menuitem"], .acn-menu-lista button')].find(b => b.innerText.trim() === 'Cancelar um item').click());
    await page.waitForSelector('input[name="item-a-cancelar"]', { timeout: 15000 });
    const j2 = await page.evaluate(() => document.querySelector('.modal-box').innerText.replace(/\s+/g, ' '));
    confere('a janela lista os três itens e avisa que a escolha da cotação será desfeita', /ZZ Parafuso/.test(j2) && /ZZ Porca/.test(j2) && /ZZ Arruela/.test(j2) && /volta para "Em Andamento"/.test(j2), j2.slice(0, 300));
    await page.screenshot({ path: path.join(SAIDA, 'devolucao_cancelar_item.png') });
    await page.evaluate(() => [...document.querySelectorAll('.modal-box button')].find(b => /^Cancelar o item$/.test(b.innerText.trim())).click());
    await espera(400);
    confere('sem escolher o item e o motivo não grava nada', gravacoes.filter(g => /compras_cancelar_item/.test(g.url)).length === 0);
    await page.evaluate(() => document.querySelectorAll('input[name="item-a-cancelar"]')[1].click());
    await page.type('.modal-box textarea', 'Já temos no estoque');
    await page.evaluate(() => [...document.querySelectorAll('.modal-box button')].find(b => /^Cancelar o item$/.test(b.innerText.trim())).click());
    await espera(1500);
    const g2 = gravacoes.filter(g => /compras_cancelar_item/.test(g.url));
    const c2 = g2.length ? JSON.parse(g2[g2.length - 1].corpo) : null;
    confere('a gravação saiu pela função do banco com a POSIÇÃO do item escolhido (a Porca é a 2ª, índice 1)', !!c2 && c2.p_pedido_id === COMPRAS[1].id && c2.p_indice === 1 && /estoque/.test(c2.p_motivo), JSON.stringify(c2));

    // ── cancelar a solicitação inteira ──
    await page.evaluate(() => {
      const tr = [...document.querySelectorAll('.acn-tabela tbody tr')].find(t => /PC-ZZ002/.test(t.innerText));
      [...tr.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Corrigir ou cancelar' || b.getAttribute('aria-haspopup')).click();
    });
    await espera(400);
    await page.evaluate(() => [...document.querySelectorAll('[role="menu"] button, [role="menuitem"], .acn-menu-lista button')].find(b => b.innerText.trim() === 'Cancelar solicitação').click());
    await page.waitForSelector('.modal-box textarea', { timeout: 15000 });
    const j3 = await page.evaluate(() => ({ t: document.querySelector('.modal-title, .acn-vn-janela-nome h1')?.innerText, txt: document.querySelector('.modal-box').innerText.replace(/\s+/g, ' ') }));
    confere('quem solicitou vê "Cancelar solicitação de compra" (não "Descartar")', /Cancelar solicitação de compra/.test(j3.t) && !/Descartar/.test(j3.txt), JSON.stringify(j3).slice(0, 300));
    await page.screenshot({ path: path.join(SAIDA, 'devolucao_cancelar_pedido.png') });
  } catch (e) {
    falhas++; console.log('ERRO no teste: ' + (e && e.stack || e));
    try { await page.screenshot({ path: path.join(SAIDA, 'devolucao_erro.png') }); } catch (_) { /* sem imagem */ }
  } finally {
    await browser.close();
  }
  console.log(`\n${total - falhas} de ${total} conferências ok` + (falhas ? `, ${falhas} FALHA(S)` : ''));
  process.exit(falhas ? 1 : 0);
})();
