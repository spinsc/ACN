// Teste no navegador: o recebimento de um pedido de compra entra no HISTÓRICO DA REQUISIÇÃO com quem recebeu (pedido do Matheus em 10/12/2026:
// "Quem recebeu deve aparecer no Histórico da requisição em Compras para podermos ter controle"; antes, pela Logística, nada entrava).
// Cenas: H1 a Logística recebe e confere (o pedido fecha); H2 a Logística registra uma divergência; H3 o Compras abre o recebimento pelo menu do cartão
// (a mesma janela) e a linha sai UMA vez só; H4 o histórico do Compras mostra as linhas, com quem recebeu.
// Mesmo método dos outros testes: conta ZZTESTE, TODA gravação bloqueada (as respostas das gravações são de mentira); o pedido é INVENTADO, o resto vem do banco real só para leitura.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_recebimento_no_historico.cjs
const path = require('path');
const { responderEntradaNoEstoque, abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const FOTOS = process.env.FOTOS || '';
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const PID = 'cccccccc-0000-4000-8000-000000000274';
const PEDIDO = {
  id: PID, numero_pedido: 'PC-ZZ274', numero_oc: 'OC-ZZ-0274', codigo_antigo: null, descricao_material: 'ZZ PEÇA INVENTADA', fornecedor: 'FORNECEDOR ZZ', quantidade: 6, quantidade_comprada: 6,
  valor_compra: null, status_compra: 'Comprado', status_execucao: 'Pendente', data_prevista_recebimento: '2026-12-05', vencedora_id: null, vencedoras: null, itens: [{ nome: 'ZZ PEÇA INVENTADA', quantidade: 6 }],
  forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null, criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_tipo: null, vinculo_id: null,
  vinculo_descricao: null, opl: null, data_criacao: '2026-11-18T10:00:00Z', ultima_movimentacao_em: '2026-11-19T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: null,
  data_recebimento_real: null, quantidade_recebida: null, alerta_entrega_mencionado_em: null, centro_custo: null, observacoes: null, link_url: null, comprador_nome: 'Comprador ZZ', empresa: 'ACN',
};
const HIST = [];   // o que SERIA gravado no histórico; a leitura do histórico devolve isto
let contador = 0;

const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));
const simular = (url, r) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    if (/id=eq\./.test(url)) return /id=eq\.cccccccc/.test(url) ? { body: ehObjeto(r) ? PEDIDO : [PEDIDO] } : null;
    if (/id=in\./.test(url) && !/cccccccc/.test(url)) return null;
    return { body: [PEDIDO] };
  }
  if (/\/rest\/v1\/compras_entregas\?/.test(url)) return { body: [] };   // pedido de um fornecedor só, sem linhas (como o PC-00274 antes de receber)
  if (/\/rest\/v1\/pcp_pedidos_compra_historico\?/.test(url)) return /cccccccc/.test(url) ? { body: [...HIST].reverse() } : null;
  if (/rpc\/compras_notas_candidatas/.test(url)) return { body: { entrega: { numero_pedido: 'PC-ZZ274', fornecedor: 'FORNECEDOR ZZ', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [] } };
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/pcp_pedidos_compra_historico/.test(url) && metodo === 'POST') {
    const linhas = [].concat(JSON.parse(corpo));
    for (const l of linhas) HIST.push({ id: 'h' + (++contador), criado_em: new Date(Date.UTC(2026, 11, 10, 15, contador)).toISOString(), ...l });
    return { status: 201, body: [] };
  }
  if (/pcp_pedidos_compra\?/.test(url) && metodo === 'PATCH') return { body: [{ id: PID }] };
  if (/rpc\/compras_notas_ligar_sozinhas/.test(url)) return { body: { ligadas: 0, ambiguas: 0, avaliadas: 1 } };
  return { status: 201, body: [] };
};

const historicoGravado = (gravacoes) => gravacoes.filter(g => /pcp_pedidos_compra_historico/.test(g.url) && g.metodo === 'POST').map(g => [].concat(JSON.parse(g.corpo))).flat();
const textoDaJanela = (page) => page.evaluate(() => (document.querySelector('.modal-box')?.innerText || '').replace(/\s+/g, ' '));

async function abrirJanelaDaLogistica(page) {
  await page.goto(BASE + '#/logistica/recebimento', { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => [...document.querySelectorAll('.acn-main tr')].some(tr => /PC-ZZ274/.test(tr.innerText) && [...tr.querySelectorAll('button')].some(b => b.innerText.trim() === 'Receber')), { timeout: 40000 });
  await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-main tr')].find(t => /PC-ZZ274/.test(t.innerText)); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Receber').click(); });
  await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
  await espera(600);
}
async function digitarNf(page, nf) {
  const campo = await page.$('.modal-box input[placeholder="Ex: 004821"]');
  await campo.click({ clickCount: 3 });
  await campo.type(nf);
}
const clicarBotaoDaJanela = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.modal-box button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t); if (b) b.click(); return !!b; }, texto);
const esperarHistorico = (gravacoes, n) => new Promise((ok) => { const ini = Date.now(); const v = () => (historicoGravado(gravacoes).length >= n || Date.now() - ini > 20000) ? ok() : setTimeout(v, 200); v(); });

(async () => {
  const { browser, page, gravacoes, alertas, consoleErros } = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  try {
    // ═══ H1: a Logística recebe e confere ═══
    await abrirJanelaDaLogistica(page);
    await digitarNf(page, '229 serie 1');
    await foto(page, 'h1-janela');
    confere('H1: a janela de recebimento abriu com o pedido inventado', /PC-ZZ274/.test(await textoDaJanela(page)));
    await responderEntradaNoEstoque(page);
    await clicarBotaoDaJanela(page, 'Confirmar Recebimento');
    await esperarHistorico(gravacoes, 1);
    await espera(800);
    let h = historicoGravado(gravacoes);
    confere('H1: UMA linha entrou no histórico da requisição', h.length === 1, JSON.stringify(h));
    const l1 = h[0] || {};
    confere('H1: a linha é do pedido, diz Comprado → Recebido e quem a gravou é quem recebeu', l1.pedido_id === PID && l1.tipo === 'avanco' && l1.status_de === 'Comprado' && l1.status_para === 'Recebido' && l1.usuario_nome === 'ZZTESTE', JSON.stringify(l1));
    confere('H1: o texto diz quem recebeu, o fornecedor, a NF, o dia e a quantidade', /^Recebido por ZZTESTE — fornecedor FORNECEDOR ZZ, NF 229 serie 1, chegada em \d{2}\/\d{2}\/\d{4}, quantidade 6\. Conferido\.$/.test(l1.motivo || ''), l1.motivo);
    confere('H1: os dados guardam quem recebeu e o caminho (a janela)', l1.dados?.recebido_por === 'ZZTESTE' && l1.dados?.recebido_por_email === 'zzteste@teste.local' && l1.dados?.caminho === 'janela' && l1.dados?.conferido === true, JSON.stringify(l1.dados));
    const ordem = gravacoes.filter(g => g.metodo !== 'GET').map(g => (/rest\/v1\/([a-z_]+)/.exec(g.url) || [])[1] + ':' + g.metodo);
    const iPedido = ordem.indexOf('pcp_pedidos_compra:PATCH'), iHist = ordem.indexOf('pcp_pedidos_compra_historico:POST');
    confere('H1: o histórico só é gravado DEPOIS de o pedido virar Recebido', iPedido >= 0 && iHist > iPedido, ordem.join(' > '));
    const avisos = [...alertas, ...await page.evaluate(() => JSON.parse(sessionStorage.getItem('__alertas') || '[]'))];
    confere('H1: nenhum aviso de falha do histórico apareceu', !avisos.some(a => /NÃO entrou no histórico/.test(a)), JSON.stringify(avisos));

    // ═══ H2: a Logística registra uma divergência ═══
    gravacoes.length = 0;
    await abrirJanelaDaLogistica(page);
    await digitarNf(page, '555');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button, .modal-box [role="radio"], .modal-box [role="tab"]')].find(x => x.innerText.trim() === 'Tem divergência'); b?.click(); });
    await espera(300);
    // 11/12/2026: a quantidade vai no campo do item (divergência só no texto, com o item como comprado, conta como avaria e pede foto)
    const campoH2 = await page.$('.modal-box input[aria-label="Quantidade que chegou de ZZ PEÇA INVENTADA"]');
    await campoH2.focus(); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await campoH2.type('5'); await espera(300);
    await page.type('.modal-box textarea', 'Vieram 5 unidades, não 6');
    await responderEntradaNoEstoque(page);
    await clicarBotaoDaJanela(page, 'Registrar Divergência');
    await esperarHistorico(gravacoes, 1);
    await espera(800);
    h = historicoGravado(gravacoes);
    const l2 = h[0] || {};
    confere('H2: UMA linha de divergência, que deixa a compra em Comprado', h.length === 1 && l2.tipo === 'recebimento_divergencia' && l2.status_de === 'Comprado' && l2.status_para === 'Comprado', JSON.stringify(h));
    confere('H2: o texto diz quem recebeu, a NF e a divergência, e não diz "Conferido"', /^Recebido por ZZTESTE com divergência — fornecedor FORNECEDOR ZZ, NF 555,/.test(l2.motivo || '') && /Divergência: ZZ PEÇA INVENTADA: chegaram 5 de 6 \(faltam 1\) — Vieram 5 unidades, não 6\./.test(l2.motivo || '') && !/Conferido/.test(l2.motivo || ''), l2.motivo);

    // ═══ H3: o Compras abre o recebimento pelo menu do cartão: a mesma janela, e a linha sai UMA vez só ═══
    gravacoes.length = 0;
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => /PC-ZZ274/.test(document.querySelector('.acn-main')?.innerText || ''), { timeout: 40000 });
    await espera(1200);
    const abriuMenu = await page.evaluate(() => {
      const cartoes = [...document.querySelectorAll('.acn-main *')].filter(e => e.children.length && /PC-ZZ274/.test(e.innerText) && e.querySelector('button[aria-haspopup]'));
      const cartao = cartoes.sort((a, b) => a.innerText.length - b.innerText.length)[0];
      const b = cartao?.querySelector('button[aria-haspopup]'); b?.click(); return !!b;
    });
    await espera(500);
    const clicouAvancar = await page.evaluate(() => { const it = [...document.querySelectorAll('[role="menuitem"], [role="menu"] button, .acn-menu button')].find(x => /Avançar para Recebido/.test(x.innerText)); it?.click(); return !!it; });
    confere('H3: o menu do cartão do Compras tem "Avançar para Recebido"', abriuMenu && clicouAvancar, `menu=${abriuMenu} item=${clicouAvancar}`);
    if (clicouAvancar) {
      await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
      await espera(600);
      await digitarNf(page, '777');
      await responderEntradaNoEstoque(page);
      await clicarBotaoDaJanela(page, 'Confirmar Recebimento');
      await esperarHistorico(gravacoes, 1);
      await espera(2500);   // dá tempo para uma segunda linha (a do Compras, que não deve mais existir)
      h = historicoGravado(gravacoes);
      confere('H3: pelo Compras sai UMA linha só (antes a tela do Compras escrevia a sua)', h.length === 1 && h[0].tipo === 'avanco' && /^Recebido por ZZTESTE — fornecedor FORNECEDOR ZZ, NF 777,/.test(h[0].motivo || ''), JSON.stringify(h));
    }

    // ═══ H4: o histórico do Compras mostra as linhas, com quem recebeu ═══
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => /PC-ZZ274/.test(document.querySelector('.acn-main')?.innerText || ''), { timeout: 40000 });
    await espera(1200);
    const abriuResumo = await page.evaluate(() => {
      const cartoes = [...document.querySelectorAll('.acn-main *')].filter(e => e.children.length && /PC-ZZ274/.test(e.innerText) && e.querySelector('button[title="Resumo"], button[title="Resumo da solicitação"], button[aria-label="Abrir resumo"]'));
      const cartao = cartoes.sort((a, b) => a.innerText.length - b.innerText.length)[0];
      const b = cartao?.querySelector('button[title="Resumo"], button[title="Resumo da solicitação"], button[aria-label="Abrir resumo"]'); b?.click(); return !!b;
    });
    confere('H4: o resumo do pedido abriu', abriuResumo);
    await page.waitForFunction(() => /Histórico da requisição/.test(document.body.innerText) && document.querySelectorAll('.acn-flx-hist-item').length > 0, { timeout: 20000 }).catch(() => {});
    await espera(600);
    const itens = await page.evaluate(() => [...document.querySelectorAll('.acn-flx-hist-item')].map(e => e.innerText.replace(/\s+/g, ' ').trim()));
    console.log(JSON.stringify(itens, null, 1));
    confere('H4: o histórico mostra as três linhas do recebimento', itens.length === 3, String(itens.length));
    confere('H4: a linha da divergência tem o selo "Recebimento com divergência" e o nome de quem recebeu', itens.some(t => /^Recebimento com divergência Comprado → Comprado ZZTESTE/.test(t) && /Recebido por ZZTESTE com divergência/.test(t)), JSON.stringify(itens));
    confere('H4: a linha que fecha o pedido diz Comprado → Recebido e quem recebeu', itens.some(t => /^Avançou Comprado → Recebido ZZTESTE/.test(t) && /Recebido por ZZTESTE — fornecedor FORNECEDOR ZZ, NF 229 serie 1/.test(t)), JSON.stringify(itens));
    const cor = await page.evaluate(() => { const s = [...document.querySelectorAll('.acn-flx-hist-item')].find(e => /Recebimento com divergência/.test(e.innerText))?.querySelector('.acn-selo'); return s ? (s.getAttribute('data-acn-familia') || '') + ' ' + getComputedStyle(s).color : ''; });
    confere('H4: o selo da divergência é vermelho (família de erro)', /^erro /.test(cor), cor);
    await foto(page, 'h4-historico');

    confere('nenhum erro de página no console', !consoleErros.some(e => /TypeError|ReferenceError|is not a function/.test(e)), consoleErros.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('ERRO   ' + (e && e.stack || e));
    await foto(page, 'erro');
  } finally {
    console.log(`\n${total - falhas} de ${total} conferências ok${falhas ? ` — ${falhas} FALHA(S)` : ''}`);
    await browser.close();
    process.exitCode = falhas ? 1 : 0;
  }
})();
