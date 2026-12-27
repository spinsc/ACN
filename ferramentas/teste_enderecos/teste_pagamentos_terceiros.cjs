// Teste no navegador da aba "Pagamentos de terceiros" do Financeiro, refeito na P4 das contas a pagar (11/12/2026, decisão do Matheus: "ao aceitar, vira título"):
// o quadro é só a TRIAGEM. Aceitar (escolhendo quem paga) cria o título nas Contas a pagar; programar e pagar saíram do quadro; com título o cartão só se devolve.
// Os cartões e os arquivos são INVENTADOS (o banco real tem poucos pedidos e eles mudam): a leitura de `terceiros_pagamentos` e `terceiros_pagamento_anexos` é simulada, o resto
// da tela lê o banco real com a conta ZZTESTE, e TODA gravação é bloqueada; a resposta de `terceiros_pagamento_mover` é simulada como o banco a daria.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_pagamentos_terceiros.cjs
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const agora = new Date().toISOString();
const cartao = (id, numero, status, o = {}) => ({
  id, numero, status, favorecido: 'PRESTADOR INVENTADO ' + numero, documento: '12345678000190', valor: 500, vencimento: '2027-01-20', forma: 'pix', tipo: 'servico',
  dados_pagamento: 'chave pix inventada', nota_fiscal: '77', empresa: null, programado_para: null, pago_em: null, pago_por: null, motivo_retorno: null, observacao: null,
  solicitante_nome: 'ZZTESTE', criado_em: '2026-12-10T10:00:00Z', status_desde: agora, atualizado_em: agora, historico: [], titulo_id: null, titulo_numero: null,
  resumo: [{ id: 'S-' + id, numero: 'TS-0' + id.slice(-3), tipo: 'Plotagem', ligacao_tipo: 'op', ligacao_rotulo: 'A9999.2612/01', valor: 500 }], ...o,
});
const ESTADO = [
  cartao('zz-pg-001', 'ZZ-PT-1', 'solicitado'),                                                                                        // sem arquivo de nota
  cartao('zz-pg-002', 'ZZ-PT-2', 'em_analise'),
  cartao('zz-pg-003', 'ZZ-PT-3', 'aceito', { empresa: 'ACN', titulo_id: 'zz-tit-3', titulo_numero: 'TP-90003' }),
  cartao('zz-pg-004', 'ZZ-PT-4', 'programado', { empresa: 'DETECH', titulo_id: 'zz-tit-4', titulo_numero: 'TP-90004', programado_para: '2027-01-15' }),
  cartao('zz-pg-005', 'ZZ-PT-5', 'pago', { empresa: 'ACN', titulo_id: 'zz-tit-5', titulo_numero: 'TP-90005', pago_em: '2026-12-10' }),
  cartao('zz-pg-006', 'ZZ-PT-6', 'pago', { empresa: 'ACN', pago_em: '2026-12-05' }),                                                    // pago antes da P4, sem título
  cartao('zz-pg-007', 'ZZ-PT-7', 'devolvido', { motivo_retorno: 'falta a nota' }),
];
const ANEXOS = ESTADO.filter(p => p.id !== 'zz-pg-001').map((p, i) => ({ id: 'zz-an-' + i, pagamento_id: p.id, nome: 'nota.pdf', url: 'privado:terceiros/pagamentos/x/nota.pdf', tipo: 'nota_fiscal', criado_em: '2026-12-10T10:00:00Z', criado_por: 'ZZTESTE' }));

(async () => {
  const { browser, page, gravacoes } = await abrir({
    largura: 1600, altura: 950,
    simular: (url) => {
      if (/\/rest\/v1\/terceiros_pagamentos\?/.test(url)) return { body: ESTADO };
      if (/\/rest\/v1\/terceiros_pagamento_anexos\?/.test(url)) {
        const m = /pagamento_id=eq\.([\w-]+)/.exec(url);
        return { body: m ? ANEXOS.filter(a => a.pagamento_id === m[1]) : ANEXOS };
      }
      return null;
    },
    escritaSimulada: (url, metodo, corpo) => {
      if (!/rpc\/terceiros_pagamento_mover/.test(url)) return null;
      const a = JSON.parse(corpo);
      const i = ESTADO.findIndex(p => p.id === a.p_id);
      if (i < 0) return { status: 400, body: { message: 'cartão não lido', code: 'TP001' } };
      const base = ESTADO[i];
      if (base.status !== a.p_de) return { status: 400, body: { message: 'Alguém mexeu neste pagamento antes de você: ele está em "' + base.status + '".', code: 'TP002' } };
      const d = a.p_dados || {};
      const novo = { ...base, status: a.p_para, status_desde: new Date().toISOString() };
      if (a.p_para === 'aceito') Object.assign(novo, { empresa: d.empresa, titulo_id: 'zz-tit-novo', titulo_numero: 'TP-90777' });
      if (a.p_para === 'devolvido') novo.motivo_retorno = d.motivo;
      ESTADO[i] = novo;
      return { body: novo };
    },
  });
  const arrastar = (i, coluna) => page.evaluate((idc, col) => {
    const dt = new DataTransfer();
    const card = document.querySelector(`.acn-terc-card[data-pagamento="${idc}"]`);
    card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    const alvo = document.querySelector(`[data-coluna="${col}"]`);
    alvo.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    alvo.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    card.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
  }, i, coluna);
  const colunaDe = (i) => page.evaluate(idc => { const c = document.querySelector(`.acn-terc-card[data-pagamento="${idc}"]`); return c ? c.closest('[data-coluna]').getAttribute('data-coluna') : null; }, i);
  const abrirCartao = async (i) => { await page.evaluate(idc => document.querySelector(`.acn-terc-card[data-pagamento="${idc}"]`).click(), i); await page.waitForSelector('.acn-pgt-jan', { timeout: 10000 }); await espera(500); };
  const janela = () => page.evaluate(() => ({ texto: document.querySelector('.acn-pgt-jan').innerText.replace(/\s+/g, ' '), botoes: [...document.querySelectorAll('.acn-pgt-jan .acn-modal-rodape button')].map(b => b.innerText.trim()) }));
  const fecharJanela = () => page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Fechar').click());
  const avisos = () => page.evaluate(() => [...document.querySelectorAll('.acn-aviso, .acn-toast, [role="status"], [role="alert"]')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
  const movimentos = () => gravacoes.filter(g => /terceiros_pagamento_mover/.test(g.url));
  try {
    await page.goto(BASE + '#/financeiro/pagamentos', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-terc-quadro', { timeout: 30000 });
    await espera(1500);

    // ── o quadro ──
    const quadro = await page.evaluate(() => ({
      hash: location.hash,
      classe: document.querySelector('.acn-terc-quadro').className,
      desenho: document.querySelector(".acn-terc-quadro").getAttribute("data-colunas"),
      colunas: [...document.querySelectorAll('.acn-terc-quadro [data-coluna]')].map(c => ({ id: c.getAttribute('data-coluna'), n: c.querySelectorAll('.acn-terc-card').length, cab: c.querySelector('header').innerText.replace(/\s+/g, ' ') })),
      ajuda: (document.querySelector('[data-ajuda-p4]') || {}).innerText || '',
      faixa: [...document.querySelectorAll('.acn-faixa')].map(f => f.innerText.replace(/\s+/g, ' ').trim()),
      seloTitulo: [...document.querySelectorAll('.acn-terc-card[data-pagamento="zz-pg-003"] .acn-vn-kc-selos *')].some(e => e.innerText.trim() === 'TP-90003'),
      arrastavelProg: document.querySelector('.acn-terc-card[data-pagamento="zz-pg-004"]').classList.contains('arrastavel'),
      arrastavelAceito: document.querySelector('.acn-terc-card[data-pagamento="zz-pg-003"]').classList.contains('arrastavel'),
    }));
    console.log(JSON.stringify(quadro.colunas));
    confere('o endereço é #/financeiro/pagamentos', quadro.hash === '#/financeiro/pagamentos', quadro.hash);
    confere('o quadro tem 6 colunas na ordem (Solicitado, Em análise, Nas contas a pagar, Programado, Pago, Devolvido) e o desenho de 6', quadro.colunas.map(c => c.id).join(',') === 'solicitado,em_analise,aceito,programado,pago,devolvido' && quadro.desenho === "6", JSON.stringify(quadro.colunas.map(c => c.cab)) + ' ' + quadro.classe);
    confere('cada cartão inventado está na sua coluna', JSON.stringify(quadro.colunas.map(c => c.n)) === '[1,1,1,1,2,1]', JSON.stringify(quadro.colunas.map(c => c.n)));
    confere('a coluna nova se chama "Nas contas a pagar"', /Nas contas a pagar/i.test(quadro.colunas[2].cab), quadro.colunas[2].cab);
    confere('a tela explica que aceitar cria o título e que programar e pagar é nas Contas a pagar', /aceita/.test(quadro.ajuda) && /Contas a pagar/.test(quadro.ajuda), quadro.ajuda);
    confere('o cartão com título mostra o número do título', quadro.seloTitulo);
    confere('o cartão com título programado não se arrasta; o aceito se arrasta (para devolver)', !quadro.arrastavelProg && quadro.arrastavelAceito, JSON.stringify([quadro.arrastavelProg, quadro.arrastavelAceito]));
    confere('o cartão sem arquivo de nota continua com o aviso vermelho', quadro.faixa.some(f => /sem o arquivo da nota fiscal/.test(f)), JSON.stringify(quadro.faixa));
    await page.screenshot({ path: path.join(SAIDA, 'pagamentos_quadro.png') });

    // ── a janela do Solicitado: aceitar, analisar, devolver; nada de programar nem pagar ──
    await abrirCartao('zz-pg-001');
    let jan = await janela();
    confere('a janela do Solicitado oferece Em análise, Aceitar (vira título), Devolver e Cancelar o pedido', ['Levar para Em análise', 'Aceitar (vira título)', 'Devolver', 'Cancelar o pedido'].every(b => jan.botoes.includes(b)), JSON.stringify(jan.botoes));
    confere('a janela não oferece mais Programar nem Marcar como pago', !jan.botoes.some(b => /Programar|Marcar como pago/.test(b)), JSON.stringify(jan.botoes));
    confere('"Quem paga" diz que a empresa é pedida ao aceitar', /pedido ao aceitar/.test(jan.texto), jan.texto.slice(0, 300));
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Aceitar (vira título)').click());
    await page.waitForSelector('.acn-pgt-jan-passo', { timeout: 10000 });
    const passo = await page.evaluate(() => ({ titulo: document.querySelector('.acn-pgt-jan-passo h1').innerText, texto: document.querySelector('.acn-pgt-jan-passo').innerText.replace(/\s+/g, ' '), campos: document.querySelectorAll('.acn-pgt-jan-passo input[type="date"], .acn-pgt-jan-passo input[type="file"]').length }));
    confere('o passo de aceitar explica o título, mostra o vencimento que ele terá e não pede dia nem comprovante', /vira título nas Contas a pagar/.test(passo.titulo) && /20\/01\/2027/.test(passo.texto) && passo.campos === 0, JSON.stringify(passo));
    const antesSemEmpresa = movimentos().length;
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan-passo .acn-modal-rodape button')].find(b => /Aceitar e criar o título/.test(b.innerText)).click());
    await espera(400);
    const erroEmp = await page.evaluate(() => (document.querySelector('.acn-pgt-jan-passo .acn-faixa') || {}).innerText || '');
    confere('aceitar sem a empresa que paga não grava e diz por quê', /empresa/i.test(erroEmp) && movimentos().length === antesSemEmpresa, erroEmp);
    await page.evaluate(() => { const e = document.querySelector('.acn-pgt-jan-passo [data-escolha-empresa]'); [...e.querySelectorAll('button')].find(b => b.innerText.trim() === 'DETECH').click(); });
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan-passo .acn-modal-rodape button')].find(b => /Aceitar e criar o título/.test(b.innerText)).click());
    await espera(1500);
    const g1 = movimentos(); const c1 = g1.length ? JSON.parse(g1[g1.length - 1].corpo) : null;
    confere('aceitar grava pela função do banco: de Solicitado para "aceito", só com a empresa', !!c1 && c1.p_id === 'zz-pg-001' && c1.p_de === 'solicitado' && c1.p_para === 'aceito' && JSON.stringify(c1.p_dados) === '{"empresa":"DETECH"}', JSON.stringify(c1));
    const depoisDeAceitar = await page.evaluate(() => ({ col: document.querySelector('.acn-terc-card[data-pagamento="zz-pg-001"]').closest('[data-coluna]').getAttribute('data-coluna'),
      selos: [...document.querySelectorAll('.acn-terc-card[data-pagamento="zz-pg-001"] .acn-vn-kc-selos *')].map(e => e.innerText.trim()), passoAberto: !!document.querySelector('.acn-pgt-jan-passo') }));
    const av1 = await avisos();
    confere('depois do que o banco confirmou, o cartão está em "Nas contas a pagar" com o número do título', depoisDeAceitar.col === 'aceito' && depoisDeAceitar.selos.includes('TP-90777') && !depoisDeAceitar.passoAberto, JSON.stringify(depoisDeAceitar));
    confere('o aviso diz que virou título nas Contas a pagar', av1.some(a => /virou o título TP-90777/.test(a)), JSON.stringify(av1));
    await page.screenshot({ path: path.join(SAIDA, 'pagamentos_aceito.png') });

    // ── o quadro não programa nem paga ──
    const antesArr = movimentos().length;
    await arrastar('zz-pg-002', 'programado'); await espera(500);
    const semPassoProg = !(await page.$('.acn-pgt-jan-passo'));
    const avProg = await avisos();
    await arrastar('zz-pg-002', 'pago'); await espera(500);
    confere('arrastar para Programado ou Pago não grava, não abre passo e diz que é nas Contas a pagar', movimentos().length === antesArr && semPassoProg && !(await page.$('.acn-pgt-jan-passo')) && avProg.some(a => /Contas a pagar/.test(a)), JSON.stringify(avProg));
    confere('o cartão continua em Em análise', (await colunaDe('zz-pg-002')) === 'em_analise');

    // ── com título: só devolver (e só fora da programação) ──
    await abrirCartao('zz-pg-003');
    jan = await janela();
    confere('a janela do aceito diz que o pagamento anda nas Contas a pagar e só oferece Devolver', /anda nas Contas a pagar/.test(jan.texto) && /Título TP-90003/.test(jan.texto) && JSON.stringify(jan.botoes) === '["Devolver","Fechar"]', JSON.stringify(jan.botoes));
    const temBotaoTitulo = await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan button')].some(b => b.innerText.trim() === 'Abrir o título TP-90003'));
    confere('a janela leva ao título nas Contas a pagar', temBotaoTitulo);
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Devolver').click());
    await page.waitForSelector('.acn-pgt-jan-passo', { timeout: 10000 });
    const passoDev = await page.evaluate(() => document.querySelector('.acn-pgt-jan-passo').innerText.replace(/\s+/g, ' '));
    confere('devolver um pedido com título avisa que o título é cancelado junto', /O título TP-90003 das Contas a pagar é cancelado junto/.test(passoDev), passoDev.slice(0, 300));
    const antesDev = movimentos().length;
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan-passo .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Devolver').click());
    await espera(300);
    const erroDev = await page.evaluate(() => (document.querySelector('.acn-pgt-jan-passo .acn-faixa') || {}).innerText || '');
    confere('devolver sem motivo não grava e diz por quê', /motivo/i.test(erroDev) && movimentos().length === antesDev, erroDev);
    await page.type('#pgt-motivo', 'a nota veio com o CNPJ errado');
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan-passo .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Devolver').click());
    await espera(1800);
    const g2 = movimentos(); const c2 = g2.length ? JSON.parse(g2[g2.length - 1].corpo) : null;
    confere('a devolução grava de "aceito" para "devolvido" com o motivo (o banco cancela o título)', !!c2 && c2.p_id === 'zz-pg-003' && c2.p_de === 'aceito' && c2.p_para === 'devolvido' && c2.p_dados.motivo === 'a nota veio com o CNPJ errado', JSON.stringify(c2));
    confere('o cartão devolvido está em Devolvido depois de reler', (await colunaDe('zz-pg-003')) === 'devolvido');

    // o título programado não se devolve pelo quadro
    const antesProg = movimentos().length;
    await arrastar('zz-pg-004', 'devolvido'); await espera(500);
    const avTit = await avisos();
    confere('o pedido com título programado não se devolve pelo quadro (tire da programação nas Contas a pagar)', movimentos().length === antesProg && !(await page.$('.acn-pgt-jan-passo')) && avTit.some(a => /tire da programação/.test(a)), JSON.stringify(avTit));
    await abrirCartao('zz-pg-004');
    jan = await janela();
    confere('a janela do programado com título não oferece nenhum passo', JSON.stringify(jan.botoes) === '["Fechar"]', JSON.stringify(jan.botoes));
    await fecharJanela(); await espera(300);

    // o pago antigo (sem título) só reabre para Em análise
    await abrirCartao('zz-pg-006');
    jan = await janela();
    confere('o pago de antes das Contas a pagar só oferece "Reabrir o pagamento"', JSON.stringify(jan.botoes) === '["Reabrir o pagamento","Fechar"]', JSON.stringify(jan.botoes));
    await fecharJanela(); await espera(300);

    // soltar na mesma coluna não grava
    const antesMesma = movimentos().length;
    await arrastar('zz-pg-002', 'em_analise'); await espera(400);
    confere('soltar o cartão na coluna em que ele já está não grava nada', movimentos().length === antesMesma && !(await page.$('.acn-pgt-jan-passo')));

    // "Abrir o título" leva às Contas a pagar com a janela do título pedida no endereço
    await abrirCartao('zz-pg-005');
    await page.evaluate(() => [...document.querySelectorAll('.acn-pgt-jan button')].find(b => b.innerText.trim() === 'Abrir o título TP-90005').click());
    await espera(1500);
    const hashTitulo = await page.evaluate(() => location.hash);
    confere('"Abrir o título" vai para #/financeiro/contas-a-pagar?titulo=TP-90005', hashTitulo === '#/financeiro/contas-a-pagar?titulo=TP-90005', hashTitulo);

    // ── o filtro no endereço ──
    await page.goto(BASE + '#/financeiro/pagamentos', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.acn-terc-quadro', { timeout: 30000 });
    await espera(1000);
    await page.evaluate(() => [...document.querySelectorAll('.acn-chips button, [role="radio"], button')].find(b => b.innerText.trim() === 'Sem nota fiscal').click());
    await espera(500);
    const filtro = await page.evaluate(() => ({ hash: location.hash, cartoes: [...document.querySelectorAll('.acn-terc-card')].map(c => c.getAttribute('data-pagamento')) }));
    confere('o filtro "Sem nota fiscal" vai para o endereço e mostra só o pedido sem nota', /pagamento=sem-nota/.test(filtro.hash) && JSON.stringify(filtro.cartoes) === '["zz-pg-001"]', JSON.stringify(filtro));

    // ── celular: sem rolagem lateral da página ──
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await page.goto(BASE + '#/financeiro/pagamentos', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.acn-terc-quadro', { timeout: 30000 });
    await espera(1200);
    const cel = await page.evaluate(() => ({ rol: document.documentElement.scrollWidth, jan: window.innerWidth }));
    confere('no celular a página não rola de lado', cel.rol <= cel.jan + 1, JSON.stringify(cel));
    await page.screenshot({ path: path.join(SAIDA, 'pagamentos_celular.png'), fullPage: false });
    // o `ver_como_encerrar` é o sistema conferindo, ao abrir, que ninguém está "vendo como" (vale para toda tela; bloqueado como toda gravação)
    confere('nenhuma gravação além das duas simuladas saiu da tela', gravacoes.filter(g => !/terceiros_pagamento_mover|ver_como_encerrar/.test(g.url)).length === 0, JSON.stringify(gravacoes.map(g => g.metodo + ' ' + g.url.slice(0, 120))));
  } catch (e) {
    falhas++; console.log('FALHA  o teste parou: ' + (e && e.stack || e));
  } finally {
    await browser.close();
  }
  console.log(`\n${total} conferências, ${falhas} falha(s).`);
  process.exit(falhas ? 1 : 0);
})();
