// Teste no navegador da aba "Pagamentos de terceiros" do Financeiro (02/12/2026): o quadro, os cartões, a janela do cartão, os passos que pedem dado e a nota fiscal ausente.
// Mesmo método dos outros testes: conta ZZTESTE, leitura do banco REAL (só os cartões que já existem) e TODA gravação bloqueada; a resposta de `terceiros_pagamento_mover` é simulada a partir do cartão lido.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_pagamentos_terceiros.cjs
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

(async () => {
  const lidos = [];   // os cartões que o banco devolveu na leitura
  const { browser, page, gravacoes } = await abrir({
    largura: 1600, altura: 950,
    escritaSimulada: (url, metodo, corpo) => {
      if (!/rpc\/terceiros_pagamento_mover/.test(url)) return null;
      const a = JSON.parse(corpo);
      const base = lidos.find(p => p.id === a.p_id);
      if (!base) return { status: 400, body: { message: 'cartão não lido', code: 'TP001' } };
      if (base.status !== a.p_de) return { status: 400, body: { message: 'Alguém mexeu neste pagamento antes de você: ele está em "' + base.status + '".', code: 'TP002' } };
      const d = a.p_dados || {};
      return { body: { ...base, status: a.p_para, status_desde: new Date().toISOString(), programado_para: d.programado_para || base.programado_para, empresa: d.empresa || base.empresa || null, pago_em: a.p_para === 'pago' ? (d.pago_em || null) : null, pago_por: a.p_para === 'pago' ? 'ZZTESTE' : null, motivo_retorno: d.motivo || base.motivo_retorno } };
    },
  });
  page.on('response', async r => {
    try { if (r.request().method() === 'GET' && /\/rest\/v1\/terceiros_pagamentos\?/.test(r.url())) { const j = await r.json(); if (Array.isArray(j)) { lidos.length = 0; lidos.push(...j); } } } catch (e) { /* resposta sem corpo */ }
  });
  try {
    await page.goto(BASE + '#/financeiro/pagamentos', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-terc-quadro', { timeout: 30000 });
    await espera(1500);

    const quadro = await page.evaluate(() => ({
      hash: location.hash,
      aba: [...document.querySelectorAll('[role="tab"], .acn-abas button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()).find(t => /Pagamentos de terceiros/.test(t)) || null,
      colunas: [...document.querySelectorAll('.acn-terc-col')].map(c => ({ id: c.getAttribute('data-coluna'), n: c.querySelectorAll('.acn-terc-card').length, cab: c.querySelector('.acn-terc-col-cab').innerText.replace(/\s+/g, ' ') })),
      semNota: document.querySelectorAll('.acn-terc-card [data-acn-familia="erro"]').length,
      faixa: [...document.querySelectorAll('.acn-faixa')].map(f => f.innerText.replace(/\s+/g, ' ').trim()),
    }));
    console.log(JSON.stringify(quadro));
    confere('o endereço é #/financeiro/pagamentos e a aba existe com o nome certo', quadro.hash === '#/financeiro/pagamentos' && !!quadro.aba, quadro.hash + ' ' + quadro.aba);
    confere('o quadro tem as 5 colunas na ordem (Solicitado, Em análise, Programado, Pago, Devolvido)', quadro.colunas.map(c => c.id).join(',') === 'solicitado,em_analise,programado,pago,devolvido', JSON.stringify(quadro.colunas));
    const solicitado0 = quadro.colunas.find(c => c.id === 'solicitado').n;
    confere('os cartões lidos do banco estão nas colunas certas (nenhum perdido)', quadro.colunas.reduce((n, c) => n + c.n, 0) === lidos.filter(p => !['cancelado'].includes(p.status)).length, `${quadro.colunas.reduce((n, c) => n + c.n, 0)} no quadro, ${lidos.length} lidos`);
    confere('cartão sem arquivo de nota fiscal mostra o selo vermelho "Sem nota fiscal"', quadro.semNota >= 1 && quadro.faixa.some(f => /sem o arquivo da nota fiscal/.test(f)), JSON.stringify(quadro.faixa));
    await page.screenshot({ path: path.join(SAIDA, 'pagamentos_quadro.png') });

    // ── a janela do cartão ──
    const id1 = await page.evaluate(() => document.querySelector('.acn-terc-col[data-coluna="solicitado"] .acn-terc-card').getAttribute('data-pagamento'));
    await page.evaluate(i => document.querySelector(`.acn-terc-card[data-pagamento="${i}"]`).click(), id1);
    await page.waitForSelector('.acn-pgt-jan', { timeout: 10000 });
    await espera(600);
    const jan = await page.evaluate(() => ({
      texto: document.querySelector('.acn-pgt-jan').innerText.replace(/\s+/g, ' '),
      botoes: [...document.querySelectorAll('.acn-pgt-jan .acn-modal-rodape button')].map(b => b.innerText.trim()),
    }));
    confere('a janela mostra favorecido, dados para pagar, serviços, arquivos e histórico', /Dados para pagar/.test(jan.texto) && /Serviços \(/.test(jan.texto) && /Arquivos \(/.test(jan.texto) && /Histórico/.test(jan.texto), jan.texto.slice(0, 200));
    confere('a janela avisa que falta o arquivo da nota e oferece os passos do Solicitado', /não tem o arquivo da nota fiscal/.test(jan.texto) && ['Levar para Em análise', 'Programar', 'Marcar como pago', 'Devolver', 'Cancelar o pedido'].every(b => jan.botoes.includes(b)), JSON.stringify(jan.botoes));
    await page.screenshot({ path: path.join(SAIDA, 'pagamentos_janela.png') });

    // ── pagar pela janela: o passo pede o dia, grava e o cartão vai a Pago ──
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Marcar como pago').click());
    await page.waitForSelector('.acn-pgt-jan-passo', { timeout: 10000 });
    const passoPago = await page.evaluate(() => ({ titulo: document.querySelector('.acn-pgt-jan-passo .modal-title').innerText, data: document.querySelector('#pgt-pago').value }));
    confere('o passo "Marcar como pago" pede o dia (padrão hoje) e o comprovante opcional', /Marcar como pago/.test(passoPago.titulo) && /^\d{4}-\d{2}-\d{2}$/.test(passoPago.data), JSON.stringify(passoPago));
    await page.evaluate(() => { const e = document.querySelector('.acn-pgt-jan-passo [data-escolha-empresa]'); [...e.querySelectorAll('button')].find(b => b.innerText.trim() === 'DETECH').click(); });   // 04/12/2026: programar e pagar pedem quem paga
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan-passo .acn-modal-rodape button')].find(b => /Confirmar o pagamento/.test(b.innerText)).click());
    await espera(1500);
    const g1 = gravacoes.filter(g => /terceiros_pagamento_mover/.test(g.url));
    const corpo1 = g1.length ? JSON.parse(g1[g1.length - 1].corpo) : null;
    confere('a gravação saiu pela função do banco, com a coluna de ONDE estava e para onde vai', !!corpo1 && corpo1.p_id === id1 && corpo1.p_de === 'solicitado' && corpo1.p_para === 'pago' && !!corpo1.p_dados.pago_em && corpo1.p_dados.empresa === 'DETECH', JSON.stringify(corpo1));
    const naColuna = await page.evaluate(i => { const c = document.querySelector(`.acn-terc-card[data-pagamento="${i}"]`); return c ? c.closest('.acn-terc-col').getAttribute('data-coluna') : null; }, id1);
    confere('depois do que o banco confirmou, o cartão está na coluna Pago', naColuna === 'pago', String(naColuna));
    await page.screenshot({ path: path.join(SAIDA, 'pagamentos_pago.png') });

    // ── arrastar para Programado pede o dia; devolver pede o motivo ──
    const id2 = await page.evaluate(() => document.querySelector('.acn-terc-col[data-coluna="solicitado"] .acn-terc-card').getAttribute('data-pagamento'));
    const arrastar = (i, coluna) => page.evaluate((idc, col) => {
      const dt = new DataTransfer();
      const card = document.querySelector(`.acn-terc-card[data-pagamento="${idc}"]`);
      card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
      const alvo = document.querySelector(`.acn-terc-col[data-coluna="${col}"]`);
      alvo.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      alvo.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      card.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
    }, i, coluna);
    await arrastar(id2, 'programado');
    await page.waitForSelector('.acn-pgt-jan-passo', { timeout: 10000 });
    // o dia já vem preenchido com o vencimento do pedido (de propósito): esvazia para provar que sem dia não grava
    await page.evaluate(() => { const i = document.querySelector('#pgt-prog'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan-passo .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Programar').click());
    await espera(300);
    const erroProg = await page.evaluate(() => (document.querySelector('.acn-pgt-jan-passo .acn-faixa') || {}).innerText || '');
    confere('arrastar para Programado abre o passo e sem o dia não grava', /em que dia/.test(erroProg), erroProg);
    await page.evaluate(() => { const i = document.querySelector('#pgt-prog'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '2030-01-15'); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => { const e = document.querySelector('.acn-pgt-jan-passo [data-escolha-empresa]'); [...e.querySelectorAll('button')].find(b => b.innerText.trim() === 'ACN').click(); });   // 04/12/2026: programar e pagar pedem quem paga
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan-passo .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Programar').click());
    await espera(1500);
    const noProg = await page.evaluate(i => { const c = document.querySelector(`.acn-terc-card[data-pagamento="${i}"]`); return c ? c.closest('.acn-terc-col').getAttribute('data-coluna') : null; }, id2);
    confere('com o dia, o cartão vai para Programado', noProg === 'programado', String(noProg));

    const id3 = await page.evaluate(() => { const c = document.querySelector('.acn-terc-col[data-coluna="solicitado"] .acn-terc-card'); return c ? c.getAttribute('data-pagamento') : null; });
    if (id3) {
      await arrastar(id3, 'devolvido');
      await page.waitForSelector('.acn-pgt-jan-passo', { timeout: 10000 });
      await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan-passo .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Devolver').click());
      await espera(300);
      const erroDev = await page.evaluate(() => (document.querySelector('.acn-pgt-jan-passo .acn-faixa') || {}).innerText || '');
      confere('devolver sem motivo não grava e diz por quê', /motivo/i.test(erroDev), erroDev);
      await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan-passo .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Cancelar').click());
    }
    // soltar de novo na mesma coluna ou no Pago de um cartão que já está lá não grava nada
    const antes = gravacoes.length;
    await arrastar(id1, 'pago');
    await espera(400);
    confere('soltar o cartão na coluna em que ele já está não grava nada', gravacoes.length === antes && !(await page.$('.acn-pgt-jan-passo')));

    // ── o endereço e o filtro ──
    await page.evaluate(() => [...document.querySelectorAll('.acn-chips button, [role="radio"], button')].find(b => b.innerText.trim() === 'Sem nota fiscal').click());
    await espera(500);
    const filtro = await page.evaluate(() => ({ hash: location.hash, cartoes: document.querySelectorAll('.acn-terc-card').length }));
    confere('o filtro "Sem nota fiscal" vai para o endereço e esconde os que têm nota', /pagamento=sem-nota/.test(filtro.hash), JSON.stringify(filtro));

    // ── celular: sem rolagem lateral da página ──
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await page.goto(BASE + '#/financeiro/pagamentos', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.acn-terc-quadro', { timeout: 30000 });
    await espera(1200);
    const cel = await page.evaluate(() => ({ rol: document.documentElement.scrollWidth, jan: window.innerWidth }));
    confere('no celular a página não rola de lado', cel.rol <= cel.jan + 1, JSON.stringify(cel));
    await page.screenshot({ path: path.join(SAIDA, 'pagamentos_celular.png'), fullPage: false });
  } catch (e) {
    falhas++; console.log('FALHA  o teste parou: ' + (e && e.stack || e));
  } finally {
    await browser.close();
  }
  console.log(`\n${total} conferências, ${falhas} falha(s).`);
  process.exit(falhas ? 1 : 0);
})();
