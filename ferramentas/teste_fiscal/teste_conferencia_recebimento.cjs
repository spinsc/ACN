// Teste de NAVEGADOR do quadro "Notas deste fornecedor já guardadas" dentro da janela de recebimento da Logística (09/12/2026, E7). Só confere o que aparece e o que se preenche: NENHUM recebimento é confirmado
// (toda gravação é abortada). A tela lê o banco de verdade, só leitura, com a conta ZZTESTE, e as notas candidatas vêm de um servidor de mentira (inventadas). O que acontece DEPOIS de confirmar o
// recebimento (ligar a nota escolhida, procurar sozinho) é conferido pelo teste do banco e pelo teste da tela de Pedidos; aqui não se grava recebimento em produção, nem de mentira.
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const cand = (o = {}) => ({ chave: 'K88005', numero: 88005, serie: 1, emissao_dia: '2026-11-22', emitente_nome: 'FORNECEDOR INVENTADO', empresa: 'ACN', valor_nf: null, pelo_numero: false, prova_do_fornecedor: true, diferenca_pct: 0, situacao_se_ligar: 'dentro', ja_ligada_em: [], ...o });
let modo = 'ok';   // 'ok' | 'vazio' | 'erro'
let chamadas = 0;
const LINHA_DO_PEDIDO = { pedido_id: 'p1', numero_pedido: 'PC-00101', numero_oc: 'OC-2026-00101', status_compra: 'Recebido', empresa: 'ACN', descricao: 'PECA INVENTADA', cotacao_id: 'c1', fornecedor: 'FORNECEDOR INVENTADO', fornecedor_cadastro_id: 'f1', tem_cadastro: true,
  nf_digitada: '1234', nf_numero: 1234, data_recebimento: '2026-12-02', situacao_entrega: 'recebida', situacao: 'fora', diferenca_pct: -9.41, tolerancia_pct: 2, valor_pedido: 2764.07, valor_nota: 2503.97, qtd_itens: 1, qtd_esperada: 10, qtd_nota: 10, qtd_situacao: 'nao_conferida',
  empresa_diferente: false, notas: [{ chave: 'K15311', numero: 15311, serie: 1, emissao_dia: '2026-11-03', emitente_nome: 'FORNECEDOR INVENTADO', empresa: 'ACN', origem: 'manual', ligada_em: '2026-12-05T10:00:00Z', ligada_por: 'PESSOA INVENTADA', cancelada: false, compartilhada: false, valor_nf: 2503.97 }] };
let modoResumo = 'ok';   // 'ok' | 'sem_linhas' | 'erro'
const simular = (url) => {
  if (/rpc\/compras_conferencia(\?|$)/.test(url)) {
    if (modoResumo === 'erro') return { status: 500, body: { message: 'boom', code: 'XX000' } };
    return { status: 200, body: { tolerancia_pct: 2, ver_valores: true, linhas: modoResumo === 'sem_linhas' ? [] : [LINHA_DO_PEDIDO] } };
  }
  if (!/rpc\/compras_notas_candidatas/.test(url)) return null;
  chamadas++;
  if (modo === 'erro') return { status: 500, body: { message: 'boom', code: 'XX000' } };
  const candidatas = modo === 'vazio' ? [] : [cand(), cand({ chave: 'K99001', numero: 99001, diferenca_pct: 12, situacao_se_ligar: 'fora' }), cand({ chave: 'KOUTRO', numero: 12, prova_do_fornecedor: false }), cand({ chave: 'KJA', numero: 13, ja_ligada_em: ['PC-00555'] })];
  return { status: 200, body: { entrega: { numero_pedido: 'PC-X', fornecedor: 'F', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas } };
};

const abrirRecebimento = async (page) => {
  await page.goto(BASE + '#/logistica/recebimento', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => [...document.querySelectorAll('.acn-main button')].some(x => (x.innerText || '').trim() === 'Receber'), { timeout: 40000 });
};
const abrirJanelaDeReceber = async (page) => {
  await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Receber'); b.click(); });
  await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
  await espera(800);
};
const caixa = (page) => page.evaluate(() => { const q = document.querySelector('[data-notas-do-recebimento]'); return q ? q.innerText.replace(/\s+/g, ' ') : null; });
const textoDaJanela = (page) => page.evaluate(() => (document.querySelector('.modal-box')?.innerText || '').replace(/\s+/g, ' '));

(async () => {
  const ctx = await abrir({ simular: (url) => simular(url), escritaSimulada: () => null });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // ═══ R1: o quadro aparece com as notas livres do fornecedor ═══
    await abrirRecebimento(page);
    await abrirJanelaDeReceber(page);
    let c = await caixa(page);
    confere('R1: a janela de receber traz o quadro das notas já guardadas do fornecedor', !!c && /Notas deste fornecedor já guardadas/i.test(c), String(c).slice(0, 300) + ' | ' + (await textoDaJanela(page)).slice(0, 300));
    confere('R1: só as notas com prova do fornecedor e livres entram (88005 e 99001; não a de outro fornecedor nem a já ligada a outro pedido)', !!c && /Nota 88005\/1/.test(c) && /Nota 99001\/1/.test(c) && !/Nota 12\/1/.test(c) && !/Nota 13\/1/.test(c), String(c));
    confere('R1: cada nota diz a diferença do valor e a que está fora da tolerância aparece em vermelho', !!c && /o valor da nota é igual ao do pedido/.test(c) && /a nota está 12% acima do pedido/.test(c) && /fora da tolerância/.test(c), String(c));
    confere('R1: a janela diz que escolher é opcional e que digitar continua valendo', !!c && /opcional/.test(c) && /Número da NF/i.test(await textoDaJanela(page)));
    await foto(page, 'r1-quadro');

    // ═══ R2: escolher uma nota preenche o número; digitar por cima desfaz a escolha ═══
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-notas-do-recebimento] .acn-fent-sug')].find(x => x.innerText.includes('Nota 99001/1')); b.click(); });
    await espera(300);
    let estado = await page.evaluate(() => ({ nf: document.querySelector('input[placeholder="Ex: 004821"]')?.value, marcada: [...document.querySelectorAll('[data-notas-do-recebimento] .acn-fent-sug[aria-pressed="true"]')].map(x => x.innerText.slice(0, 20)) }));
    confere('R2: escolher a nota 99001 coloca o número dela no campo e a marca', estado.nf === '99001' && estado.marcada.length === 1 && /99001/.test(estado.marcada[0]), JSON.stringify(estado));
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-notas-do-recebimento] .acn-fent-sug')].find(x => x.innerText.includes('Nota 99001/1')); b.click(); });
    await espera(300);
    estado = await page.evaluate(() => ({ marcada: document.querySelectorAll('[data-notas-do-recebimento] .acn-fent-sug[aria-pressed="true"]').length, nf: document.querySelector('input[placeholder="Ex: 004821"]')?.value }));
    confere('R2: clicar de novo desmarca a nota (o número que já estava no campo fica)', estado.marcada === 0 && estado.nf === '99001', JSON.stringify(estado));
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-notas-do-recebimento] .acn-fent-sug')].find(x => x.innerText.includes('Nota 88005/1')); b.click(); });
    await espera(200);
    await page.focus('input[placeholder="Ex: 004821"]'); await page.keyboard.press('End'); await page.keyboard.type('9'); await espera(200);
    estado = await page.evaluate(() => ({ marcada: document.querySelectorAll('[data-notas-do-recebimento] .acn-fent-sug[aria-pressed="true"]').length, nf: document.querySelector('input[placeholder="Ex: 004821"]')?.value }));
    confere('R2: digitar por cima do número desfaz a escolha da nota (vale o que foi digitado)', estado.marcada === 0 && estado.nf === '880059', JSON.stringify(estado));
    confere('R2: escolher e digitar não gravam nada', gravacoes.filter(g => !/ver_como_encerrar|audit_log/.test(g.url)).length === 0, JSON.stringify(gravacoes.map(g => g.url)));

    // ═══ R3: sem nota guardada a janela diz que o sistema liga depois ═══
    modo = 'vazio';
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => (x.innerText || '').trim() === 'Cancelar'); b.click(); });
    await espera(400);
    await abrirJanelaDeReceber(page);
    c = await page.evaluate(() => (document.querySelector('.modal-box')?.innerText || '').replace(/\s+/g, ' '));
    confere('R3: sem nota livre, a janela explica que se digita o número e o sistema liga quando a nota for guardada', /Nenhuma nota deste fornecedor guardada e livre/.test(c) && /o sistema a liga sozinho/.test(c), c.slice(0, 500));
    confere('R3: sem notas não há quadro de escolha', (await caixa(page)) === null);

    // ═══ R4: a leitura falha: o recebimento segue normal, sem travar ═══
    modo = 'erro';
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => (x.innerText || '').trim() === 'Cancelar'); b.click(); });
    await espera(400);
    await abrirJanelaDeReceber(page);
    c = await textoDaJanela(page);
    const confirmar = await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => /Confirmar Recebimento|Registrar Divergência/.test(x.innerText || '')); return b ? { existe: true, desligado: b.disabled } : { existe: false }; });
    confere('R4: leitura recusada avisa e diz que o recebimento segue normal', /Não foi possível procurar as notas já guardadas/.test(c) && /O recebimento segue normal: digite o número da NF/.test(c), c.slice(0, 500));
    confere('R4: e o botão de confirmar o recebimento continua ligado', confirmar.existe && confirmar.desligado === false, JSON.stringify(confirmar));
    await foto(page, 'r4-leitura-falhou');

    // ═══ R5: no Resumo do pedido do Compras ═══
    modo = 'ok';
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.querySelectorAll('button[aria-label="Abrir resumo"], button[title="Resumo da solicitação"]').length > 0, { timeout: 40000 });
    let achou = false, tentativas = 0;
    const total = await page.evaluate(() => document.querySelectorAll('button[aria-label="Abrir resumo"], button[title="Resumo da solicitação"]').length);
    for (let i = 0; i < Math.min(total, 30) && !achou; i++) {
      tentativas++;
      await page.evaluate((n) => document.querySelectorAll('button[aria-label="Abrir resumo"], button[title="Resumo da solicitação"]')[n].click(), i);
      await page.waitForSelector('[aria-label="Resumo da solicitação"]', { timeout: 10000 });
      try { await page.waitForSelector('[data-conferencia-da-nota]', { timeout: 2500 }); achou = true; } catch { /* este pedido não é comprado nem recebido: fecha e tenta o próximo */ }
      if (!achou) { await page.evaluate(() => { const b = [...document.querySelectorAll('[aria-label="Resumo da solicitação"] button')].find(x => (x.innerText || '').trim() === 'Fechar'); if (b) b.click(); }); await espera(300); }
    }
    confere('R5: o Resumo de um pedido comprado ou recebido traz o quadro "Nota de entrada × pedido"', achou, 'tentativas: ' + tentativas + ' de ' + total);
    if (achou) {
      const q = await page.evaluate(() => (document.querySelector('[data-conferencia-da-nota]')?.innerText || '').replace(/\s+/g, ' '));
      confere('R5: o quadro diz o fornecedor, o selo curto com a diferença, a frase e a nota ligada', /FORNECEDOR INVENTADO/.test(q) && /Fora −9,41%/.test(q) && /Fora da tolerância de 2%: a nota está 9,41% abaixo do pedido/.test(q) && /Nota 15311\/1/.test(q), q);
      await foto(page, 'r5-resumo');
      await page.evaluate(() => { const b = [...document.querySelectorAll('[data-conferencia-da-nota] button')].find(x => (x.innerText || '').trim().startsWith('Notas')); b.click(); });
      await page.waitForSelector('.acn-fcad-box', { timeout: 10000 }); await espera(500);
      const j = await page.evaluate(() => (document.querySelector('.acn-fcad-box')?.innerText || '').replace(/\s+/g, ' '));
      confere('R5: "Notas…" abre a janela das notas do fornecedor, por cima do Resumo', /Notas do pedido PC-00101 — FORNECEDOR INVENTADO/.test(j) && /ligada à mão por PESSOA INVENTADA/.test(j), j.slice(0, 300));
      await page.evaluate(() => { const b = document.querySelector('.acn-fcad-box button[aria-label="Fechar"]'); if (b) b.click(); }); await espera(400);
      // pedido sem nenhuma linha na conferência: nada de quadro
      modoResumo = 'sem_linhas';
      await page.evaluate(() => { const b = [...document.querySelectorAll('[aria-label="Resumo da solicitação"] button')].find(x => (x.innerText || '').trim() === 'Fechar'); if (b) b.click(); }); await espera(300);
      await page.evaluate((n) => document.querySelectorAll('button[aria-label="Abrir resumo"], button[title="Resumo da solicitação"]')[n].click(), tentativas - 1);
      await page.waitForSelector('[aria-label="Resumo da solicitação"]', { timeout: 10000 }); await espera(1500);
      confere('R5: sem linhas na conferência o Resumo não ganha o quadro', (await page.$('[data-conferencia-da-nota]')) === null);
      modoResumo = 'erro';
      await page.evaluate(() => { const b = [...document.querySelectorAll('[aria-label="Resumo da solicitação"] button')].find(x => (x.innerText || '').trim() === 'Fechar'); if (b) b.click(); }); await espera(300);
      await page.evaluate((n) => document.querySelectorAll('button[aria-label="Abrir resumo"], button[title="Resumo da solicitação"]')[n].click(), tentativas - 1);
      await page.waitForSelector('[aria-label="Resumo da solicitação"]', { timeout: 10000 }); await espera(1500);
      const r = await page.evaluate(() => (document.querySelector('[aria-label="Resumo da solicitação"]')?.innerText || '').replace(/\s+/g, ' '));
      confere('R5: leitura recusada avisa que não conferiu (e não diz "tudo certo")', /Não foi possível conferir a nota deste pedido/.test(r) && /Tentar de novo/.test(r), r.slice(0, 300));
      modoResumo = 'ok';
    }

    const graves = consoleErros.filter(e => !/Failed to load resource|net::ERR|status of [45]\d\d|Histórico de alterações NÃO gravado/.test(e));
    confere('sem erro de console nem exceção de página', graves.length === 0 && falhasDePagina.length === 0, JSON.stringify([graves.slice(0, 3), falhasDePagina.slice(0, 3)]));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste): ' + (e && e.stack || e));
    await foto(page, 'excecao').catch(() => {});
  } finally {
    await ctx.browser.close();
  }
  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exitCode = falhas ? 1 : 0;
})();
