// Teste de NAVEGADOR da aba "Mercado Livre" (17/12/2026), no Financeiro e no Compras. Compras, notas e cartões são INVENTADOS e toda gravação é respondida pelo próprio teste.
//   SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_fiscal/teste_mercado_livre_tela.cjs
// FOTOS=<pasta> guarda as fotos.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK     ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + String(extra).slice(0, 600) : '')); } };
const FOTOS = process.env.FOTOS || '';
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png'), fullPage: true }); };

// uma nota de produto inventada, com a chave certa
const dv = (b) => { let p = 2, s = 0; for (let i = b.length - 1; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = 11 - (s % 11); return String(r >= 10 ? 0 : r); };
const NOSSA = '11444777000161';
const VENDEDOR = '11222333000181';
const chaveDe = (numero) => { const b = '42' + '2612' + VENDEDOR + '55' + '001' + String(numero).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };
const xmlDaNota = (numero) => {
  const chave = chaveDe(numero);
  return `<?xml version="1.0"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${chave}" versao="4.00"><ide><mod>55</mod><serie>1</serie><nNF>${numero}</nNF><dhEmi>2026-12-03T10:00:00-03:00</dhEmi><natOp>VENDA</natOp><finNFe>1</finNFe></ide>`
    + `<emit><CNPJ>${VENDEDOR}</CNPJ><xNome>VENDEDOR INVENTADO LTDA</xNome></emit><dest><CNPJ>${NOSSA}</CNPJ><xNome>DESTINO</xNome></dest>`
    + `<det nItem="1"><prod><cProd>P1</cProd><cEAN>SEM GTIN</cEAN><xProd>Item inventado</xProd><NCM>85258929</NCM><CFOP>5102</CFOP><uCom>UN</uCom><qCom>1.0000</qCom><vUnCom>20.00</vUnCom><vProd>20.00</vProd></prod><imposto><ICMS><ICMS00><orig>0</orig><CST>00</CST></ICMS00></ICMS></imposto></det>`
    + `<total><ICMSTot><vProd>20.00</vProd><vNF>20.00</vNF></ICMSTot></total></infNFe></NFe><protNFe><infProt><cStat>100</cStat><chNFe>${chave}</chNFe></infProt></protNFe></nfeProc>`;
};

const compra = (n, x) => ({
  compra: 'p:' + n + ':c' + n, tipo: 'pedido', pagamento_id: 'g' + n, pedido_id: 'ped' + n, cotacao_id: 'c' + n, numero_pedido: 'PC-9000' + n, fornecedor: 'Mercado Livre', descricao: 'Material inventado ' + n,
  forma: 'credito', cartao_id: 'cart1', cartao: 'Cartão Inventado', parcelas: 1, dia: '2026-12-0' + n, empresa: 'ACN', empresa_compra: 'ACN', estorno: false, valor: 0, comprador: 'Comprador Inventado', fatura_mes: '2026-12-01',
  notas: [], sem_nota: null, cobranca: null, ...x,
});
const NOTA = (numero, x) => ({ chave: chaveDe(numero), numero, serie: 1, emitente_nome: 'VENDEDOR INVENTADO LTDA', emissao_dia: '2026-12-03', valor: 100, cancelada: false, titulos: [], ...x });
const inicial = () => [
  compra(1, { valor: 80, empresa: 'DETECH', empresa_compra: 'DETECH' }),
  compra(2, { valor: 20 }),
  compra(3, { valor: 50, forma: '', cartao_id: '', cartao: '', pagamento_id: '', fatura_mes: '' }),
  compra(4, { compra: 'g:g4', tipo: 'gasto', pedido_id: '', cotacao_id: '', numero_pedido: '', descricao: 'Estorno inventado Mercado Livre', valor: -5, estorno: true }),
  compra(5, { valor: 100, forma: 'pix', cartao_id: '', cartao: '', fatura_mes: '', notas: [NOTA(701, { titulos: [{ numero: 'TP-90001', situacao: 'aberto', no_cartao: false }] })] }),
];
let COMPRAS = inicial();
let modo = 'normal';
const acha = (k) => COMPRAS.find((c) => c.compra === k);

const simular = (url, r) => {
  if (/rpc\/ml_ler/.test(url)) return modo === 'erro' ? { status: 500, body: { code: 'XX000', message: 'falhou de propósito' } } : { body: { ver_valores: true, compras: COMPRAS } };
  if (/rpc\/ml_notas_candidatas/.test(url)) {
    const p = JSON.parse(r.postData() || '{}');
    const lista = [{ chave: chaveDe(801), numero: 801, serie: 1, emitente_nome: 'VENDEDOR INVENTADO LTDA', emissao_dia: '2026-12-02', empresa: 'ACN', valor: 80, pelo_numero: false, ja_ligada: false }];
    return { body: { candidatas: p.p_busca && !/801|inventado/i.test(p.p_busca) ? [] : lista.filter((n) => !(acha(p.p_compra)?.notas || []).some((x) => x.chave === n.chave)) } };
  }
  if (/\/rest\/v1\/cartoes\?/.test(url)) return { body: [{ id: 'cart1', empresa: 'ACN', apelido: 'Cartão Inventado', banco: null, final4: '1111', dia_fechamento: 31, dia_vencimento: 5, ativo: true }] };
  if (/\/rest\/v1\/fiscal_emitentes\?/.test(url)) return { body: [{ codigo: 'ACN', cnpj: NOSSA, ativo: true }] };
  return null;
};
const escrita = (url, metodo, corpo) => {
  const p = corpo && corpo.startsWith('{') ? JSON.parse(corpo) : {};
  if (/rpc\/ml_cobranca_juntar/.test(url)) { for (const k of p.p.compras) acha(k).cobranca = { id: 'cob1', identificacao: p.p.identificacao }; return { body: { id: 'cob1' } }; }
  if (/rpc\/ml_cobranca_desfazer/.test(url)) { for (const c of COMPRAS) c.cobranca = null; return { body: { ok: true } }; }
  if (/rpc\/ml_sem_nota_gravar/.test(url)) { acha(p.p_compra).sem_nota = p.p_motivo ? { motivo: p.p_motivo, por: 'ZZTESTE', em: '2026-12-17' } : null; return { body: { ok: true } }; }
  if (/rpc\/ml_nota_ligar/.test(url)) {
    const c = acha(p.p.compra);
    if ((p.p.acao || 'ligar') === 'desligar') c.notas = c.notas.filter((n) => n.chave !== p.p.chave);
    else c.notas.push(NOTA(p.p.chave === chaveDe(801) ? 801 : 901, { chave: p.p.chave }));
    return { body: { ok: true, avisos: [] } };
  }
  if (/rpc\/compra_pagamento_gravar/.test(url)) { const c = acha('p:3:c3'); c.forma = p.p.forma; return { body: { id: 'novo', corrigiu: false } }; }
  if (/rpc\/fiscal_entrada_guardar/.test(url)) return { body: { novas: p.p_notas.length, atualizadas: 0, repetidas: 0, eventos_novos: 0, eventos_repetidos: 0, eventos_sem_nota: 0, ligadas_auto: 0, recusadas: [] } };
  if (/audit_log|logs_/.test(url)) return { status: 201, body: [] };
  return null;
};

const porValor = (page, seletor, valor) => page.evaluate((s, v) => {
  const i = document.querySelector(s); if (!i) return false;
  const proto = i.tagName === 'SELECT' ? HTMLSelectElement.prototype : i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(i, v);
  i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, seletor, valor);
const clicar = (page, area, texto) => page.evaluate((s, t) => {
  const a = document.querySelector(s); if (!a) return false;
  const b = [...a.querySelectorAll('button')].find((x) => x.innerText.replace(/\s+/g, ' ').trim() === t);
  if (!b) return false; b.click(); return true;
}, area, texto);
const texto = (page, sel) => page.$eval(sel, (e) => e.innerText.replace(/\s+/g, ' ')).catch(() => '');
const linhaDe = (page, k) => texto(page, `tr[data-compra="${k}"]`);
const rpcs = (g, nome) => g.filter((x) => x.url.includes(nome)).map((x) => JSON.parse(x.corpo));
const confirmar = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Confirmar'); if (b) b.click(); return !!b; });
const marcar = (page, k) => page.click(`tr[data-compra="${k}"] input[type="checkbox"]`);

async function abrirAba(page, tela) {
  await page.goto(BASE + `#/${tela}/mercado-livre`, { waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForSelector('.acn-ml tr[data-compra]', { timeout: 30000 }).catch(() => {});
  await espera(800);
}

async function cenaFinanceiro() {
  console.log('\n── Financeiro: a aba Mercado Livre ──');
  COMPRAS = inicial();
  const s = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada: escrita });
  const { page, gravacoes, falhasDePagina } = s;
  try {
    await abrirAba(page, 'financeiro');
    let t = await texto(page, '.acn-ml');
    confere('avisa em vermelho quantas estão sem nota e quanto é (80 + 20 + 50; estorno e a que já tem nota ficam fora)', /3 compra\(s\) sem nota, R\$\s150,00/.test(t), t.slice(0, 400));
    confere('mostra as cinco compras, a forma que falta e o título em aberto da nota paga no Pix', (await page.$$('tr[data-compra]')).length === 5 && /não informada/.test(await linhaDe(page, 'p:3:c3')) && /TP-90001 em Contas a pagar: se já foi pago/.test(await linhaDe(page, 'p:5:c5')), t.slice(0, 600));
    const marcas = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('tr[data-compra]')].map((tr) => { const i = tr.querySelector('input[type="checkbox"]'); return [tr.dataset.compra, i ? i.disabled : null]; })));
    confere('sem forma de pagamento e estorno não se marcam para juntar', marcas['p:3:c3'] === true && marcas['g:g4'] === true && marcas['p:1:c1'] === false, JSON.stringify(marcas));
    confere('o estorno não pede nota (sem botão Nota)', !/Nota…|Sem nota/.test(await linhaDe(page, 'g:g4')), await linhaDe(page, 'g:g4'));
    await foto(page, 'ml-financeiro');
    const totais = await texto(page, '[data-teste="totais-por-empresa"]');
    confere('mostra o total comprado somado e o de cada empresa', /R\$\s245,00/.test(totais) && /ACN R\$\s165,00/.test(totais) && /DETECH R\$\s80,00/.test(totais), totais);
    const empresa = (v) => porValor(page, '.acn-ml select[aria-label="Empresa"]', v);
    await empresa('DETECH'); await espera(500);
    confere('o filtro DETECH vai ao endereço e mostra só a compra dela', /empresa=DETECH/.test(await page.evaluate(() => location.hash)) && (await page.$$('tr[data-compra]')).length === 1 && /1 compra\(s\) sem nota, R\$\s80,00/.test(await texto(page, '.acn-ml')), await texto(page, '.acn-ml'));
    await empresa('todas'); await espera(500);

    await clicar(page, '.acn-ml .acn-cart-barra', 'Sem nota3'); await espera(500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-ml .acn-chips button')].find((x) => /^Sem nota/.test(x.innerText.trim())); if (b) b.click(); });
    await espera(500);
    confere('o filtro "Sem nota" vai ao endereço e mostra as três', /mostrar=sem_nota/.test(await page.evaluate(() => location.hash)) && (await page.$$('tr[data-compra]')).length === 3, await page.evaluate(() => location.hash));
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-ml .acn-chips button')].find((x) => /^Todas/.test(x.innerText.trim())); if (b) b.click(); });
    await espera(400);
    await porValor(page, '.acn-ml > .acn-cart-barra input[type="search"]', 'PC-90005'); await espera(400);
    confere('a busca acha pelo número do pedido', (await page.$$('tr[data-compra]')).length === 1, await texto(page, '.acn-ml'));
    await porValor(page, '.acn-ml > .acn-cart-barra input[type="search"]', ''); await espera(400);

    // juntar
    await marcar(page, 'p:1:c1'); await marcar(page, 'p:2:c2'); await espera(300);
    const barra = await texto(page, '[data-teste="barra-juntar"]');
    confere('a barra mostra quantas e o total marcado', /2 marcada\(s\)/.test(barra) && /100,00/.test(barra), barra);
    await clicar(page, '[data-teste="barra-juntar"]', 'Juntar numa cobrança');
    await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 }).catch(() => {});
    await porValor(page, '.acn-dialogo-campo', 'ML 123'); await confirmar(page); await espera(1200);
    const j = rpcs(gravacoes, 'ml_cobranca_juntar')[0];
    const caixa = await texto(page, '[data-cobranca="cob1"]');
    confere('juntar manda as duas com a identificação e elas viram um bloco com o total', !!j && j.p.compras.sort().join() === 'p:1:c1,p:2:c2' && j.p.identificacao === 'ML 123' && /Cobrança ML 123/.test(caixa) && /total R\$\s100,00/.test(caixa), JSON.stringify(j) + ' | ' + caixa);
    await foto(page, 'ml-cobranca');
    await clicar(page, '[data-cobranca="cob1"] h3', 'Desfazer'); await espera(500); await confirmar(page); await espera(1200);
    confere('desfazer pede confirmação e separa de novo', rpcs(gravacoes, 'ml_cobranca_desfazer')[0]?.p_id === 'cob1' && !(await page.$('[data-cobranca]')), JSON.stringify(rpcs(gravacoes, 'ml_cobranca_desfazer')));

    // sem nota, com motivo
    await clicar(page, 'tr[data-compra="p:2:c2"]', 'Sem nota…');
    await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 }).catch(() => {});
    await porValor(page, '.acn-dialogo-campo', 'abc'); await confirmar(page); await espera(600);
    const al = await page.$$eval('.acn-aviso', (a) => a.map((e) => e.innerText));
    confere('motivo curto não grava e diz por quê', !rpcs(gravacoes, 'ml_sem_nota_gravar').length && al.some((a) => /5 letras/.test(a)), JSON.stringify(al));
    await clicar(page, 'tr[data-compra="p:2:c2"]', 'Sem nota…');
    await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 }).catch(() => {});
    await porValor(page, '.acn-dialogo-campo', 'pessoa física, não emite'); await confirmar(page); await espera(1200);
    const m = rpcs(gravacoes, 'ml_sem_nota_gravar')[0];
    confere('o motivo é gravado e a compra deixa de estar em vermelho', m?.p_compra === 'p:2:c2' && m?.p_motivo === 'pessoa física, não emite' && /Sem nota, justificada/.test(await linhaDe(page, 'p:2:c2')) && /2 compra\(s\) sem nota/.test(await texto(page, '.acn-ml')), await linhaDe(page, 'p:2:c2'));

    // a janela da nota: ligar e desligar
    await clicar(page, 'tr[data-compra="p:1:c1"]', 'Nota');
    await page.waitForSelector('.modal-box [data-candidata="801"]', { timeout: 10000 }).catch(() => {});
    await foto(page, 'ml-janela-nota');
    confere('a janela mostra a nota guardada que pode ser da compra', /NF 801/.test(await texto(page, '.modal-box')), await texto(page, '.modal-box'));
    await clicar(page, '.modal-box [data-candidata="801"]', 'Ligar'); await espera(1500);
    const l = rpcs(gravacoes, 'ml_nota_ligar')[0];
    confere('ligar manda a compra e a chave; a janela passa a mostrar como ligada', l?.p.acao === 'ligar' && l?.p.compra === 'p:1:c1' && l?.p.chave === chaveDe(801) && /Ligadas a esta compra/.test(await texto(page, '.modal-box')), JSON.stringify(l));
    await clicar(page, '.modal-box', 'Desligar');
    await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 }).catch(() => {});
    await porValor(page, '.acn-dialogo-campo', 'nota errada'); await confirmar(page); await espera(1500);
    const d = rpcs(gravacoes, 'ml_nota_ligar')[1];
    confere('desligar pede o motivo', d?.p.acao === 'desligar' && d?.p.motivo === 'nota errada' && !/Ligadas a esta compra/.test(await texto(page, '.modal-box')), JSON.stringify(d));

    // trazer o XML
    const arq = path.join(os.tmpdir(), 'zz-ml-901.xml'); fs.writeFileSync(arq, xmlDaNota(901));
    const campo = await page.$('.modal-box .acn-ml-arquivo input[type="file"]');
    if (campo) await campo.uploadFile(arq);
    await espera(3000);
    const g = rpcs(gravacoes, 'fiscal_entrada_guardar')[0];
    const lx = rpcs(gravacoes, 'ml_nota_ligar')[2];
    confere('o XML é guardado nas Notas de entrada e ligado a esta compra', !!g && g.p_notas.length === 1 && g.p_notas[0].chave === chaveDe(901) && lx?.p.compra === 'p:1:c1' && lx?.p.chave === chaveDe(901), JSON.stringify({ g: g && g.p_notas.map((n) => n.numero), lx, janela: await texto(page, '.modal-box') }));
    fs.unlinkSync(arq);
    await clicar(page, '.modal-box .acn-modal-rodape', 'Fechar'); await espera(500);

    // informar o pagamento de uma que não tem
    await clicar(page, 'tr[data-compra="p:3:c3"]', 'Informar pagamento'); await espera(800);
    const marcado = await page.evaluate(() => { const l = [...document.querySelectorAll('.modal-box label')].find((x) => /Compra no Mercado Livre/.test(x.innerText)); return l ? l.querySelector('input').checked : null; });
    await porValor(page, '.modal-box select', 'pix'); await espera(400);
    const aindaLa = await page.evaluate(() => { const l = [...document.querySelectorAll('.modal-box label')].find((x) => /Compra no Mercado Livre/.test(x.innerText)); return l ? l.querySelector('input').checked : null; });
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(1500);
    const pg = rpcs(gravacoes, 'compra_pagamento_gravar')[0];
    confere('no Pix a caixa "Mercado Livre" também existe, já marcada, e vai no lançamento', aindaLa === true && pg?.p.forma === 'pix' && pg?.p.mercado_livre === true && pg?.p.pedido_id === 'ped3', JSON.stringify({ marcado, aindaLa, pg }));

    modo = 'erro';
    await clicar(page, '.acn-ml > .acn-cart-barra', 'Atualizar'); await espera(1500);
    t = await texto(page, '.acn-ml');
    confere('leitura recusada vira faixa vermelha, sem dizer que não há compra', /Não foi possível ler as compras do Mercado Livre/.test(t) && !/Nenhuma compra/.test(t), t.slice(0, 300));
    modo = 'normal';
    confere('nenhum erro de tela', !falhasDePagina.length, falhasDePagina.join(' | '));
  } finally { await s.browser.close(); }
}

async function cenaCompras() {
  console.log('\n── Compras: a mesma aba ──');
  COMPRAS = inicial();
  const s = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada: escrita });
  try {
    await abrirAba(s.page, 'compras');
    await s.page.evaluate(() => { const b = [...document.querySelectorAll('.acn-ml .acn-chips button')].find((x) => /^Juntadas/.test(x.innerText.trim())); if (b) b.click(); });
    await espera(500);
    const hash = await s.page.evaluate(() => location.hash);
    confere('o Compras tem a aba e o filtro vai ao endereço dela', /^#\/compras\/mercado-livre\?mostrar=juntas/.test(hash) && /Nada neste filtro/.test(await texto(s.page, '.acn-ml')), hash);
    confere('nenhum erro de tela', !s.falhasDePagina.length, s.falhasDePagina.join(' | '));
  } finally { await s.browser.close(); }
}

async function cenaCelular() {
  console.log('\n── Celular e tablet ──');
  for (const [nome, largura, altura] of [['celular', 390, 844], ['tablet', 820, 1180]]) {
    COMPRAS = inicial();
    COMPRAS[0].cobranca = COMPRAS[1].cobranca = { id: 'cob1', identificacao: 'ML 123' };
    const s = await abrir({ largura, altura, toque: true, simular, escritaSimulada: escrita });
    try {
      await abrirAba(s.page, 'financeiro');
      const sobra = () => s.page.evaluate(() => {
        const area = document.querySelector('.modal-box') || document.querySelector('.acn-ml');
        const lim = area.getBoundingClientRect();
        const rola = (e) => { for (let p = e.parentElement; p && p !== area; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
        return [...area.querySelectorAll('button, input, select, td, h3, .acn-cart-linha')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > lim.right + 2 || r.left < lim.left - 2) && !rola(e); })
          .slice(0, 5).map((e) => e.tagName + ' ' + (e.innerText || e.getAttribute('aria-label') || '').slice(0, 30));
      });
      await foto(s.page, 'ml-' + nome);
      let fora = await sobra();
      confere(`${nome}: nada passa da borda na lista`, !fora.length, JSON.stringify(fora));
      await s.page.evaluate(() => { const tr = document.querySelector('tr[data-compra="p:1:c1"]'); const b = [...tr.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Nota'); b.click(); });
      await s.page.waitForSelector('.modal-box [data-candidata="801"]', { timeout: 10000 }).catch(() => {});
      await foto(s.page, 'ml-' + nome + '-janela');
      fora = await sobra();
      confere(`${nome}: nada passa da borda na janela da nota`, !fora.length, JSON.stringify(fora));
    } finally { await s.browser.close(); }
  }
}

(async () => {
  const cenas = { financeiro: cenaFinanceiro, compras: cenaCompras, celular: cenaCelular };
  const pedida = process.argv[2];
  for (const [nome, fn] of Object.entries(cenas)) if (!pedida || pedida === nome) await fn();
  console.log(`\n${ok} conferências certas, ${falhas} falha(s).`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
