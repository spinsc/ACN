// Teste de NAVEGADOR da aba "Notas de entrada" do Fiscal (03/12/2026, E1 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md). TODA gravação é abortada pelo teste (padrão do projeto): só se confere o que
// SERIA gravado. As tabelas novas estão VAZIAS no banco, então a leitura delas é SIMULADA aqui; as empresas (ACN e DETECH) também. Só XML INVENTADO.
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };

const ACN = '73628307000105', DETECH = '33785289000150', FORNECEDOR = '00000000000191', OUTRO = '05481897000136';
const dv = (b) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, numero) => { const b = '42' + '2611' + cnpj + '55' + '001' + String(numero).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };
function nota({ numero = 10, dest = ACN, prot = '100', itens = 2 } = {}) {
  const chave = chaveDe(FORNECEDOR, numero);
  const det = (n) => `<det nItem="${n}"><prod><cProd>P${n}</cProd><cEAN>SEM GTIN</cEAN><xProd>Item ${n}</xProd><NCM>85258929</NCM><CFOP>5102</CFOP><uCom>UN</uCom><qCom>2.0000</qCom><vUnCom>50.0000000000</vUnCom><vProd>100.00</vProd></prod><imposto><ICMS><ICMS00><orig>0</orig><CST>00</CST></ICMS00></ICMS></imposto></det>`;
  const lista = Array.from({ length: itens }, (_, i) => det(i + 1)).join('');
  return `<?xml version="1.0"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${chave}" versao="4.00"><ide><mod>55</mod><serie>1</serie><nNF>${numero}</nNF><dhEmi>2026-11-20T10:00:00-03:00</dhEmi><natOp>VENDA</natOp><finNFe>1</finNFe></ide>`
    + `<emit><CNPJ>${FORNECEDOR}</CNPJ><xNome>ALFA PECAS INVENTADA</xNome><enderEmit><UF>SP</UF></enderEmit><CRT>3</CRT></emit><dest><CNPJ>${dest}</CNPJ><xNome>DESTINO</xNome></dest>${lista}`
    + `<total><ICMSTot><vProd>${itens * 100}.00</vProd><vNF>${itens * 100}.00</vNF></ICMSTot></total><cobr><dup><nDup>001</nDup><dVenc>2026-12-20</dVenc><vDup>${itens * 100}.00</vDup></dup></cobr></infNFe></NFe>`
    + (prot ? `<protNFe><infProt><cStat>${prot}</cStat><chNFe>${chave}</chNFe></infProt></protNFe>` : '') + `</nfeProc>`;
}

// ── o banco SIMULADO ──
let modoLista = 'vazia';        // 'vazia' | 'cheia' | 'erro'
let modoGravacao = 'ok';        // 'ok' | 'erro'
const cab = (numero, extra = {}) => ({ id: 'id' + numero, chave: chaveDe(FORNECEDOR, numero), emitente_cnpj: FORNECEDOR, emitente_nome: 'ALFA PECAS INVENTADA', emitente_uf: 'SP', modelo: '55', serie: 1, numero, emissao_dia: '2026-11-20',
  destinatario_doc: ACN, empresa: 'ACN', natureza: 'VENDA', fin_nfe: '1', autorizada: true, cstat: '100', qtd_itens: 2, qtd_parcelas: 1, bloqueios: 0, alertas: 0, regras: [], arquivo: 'n' + numero + '.xml', inf_adicional: 'Chassi 9BWZZZ377VT004251', ...extra });
const NOTAS = [cab(10), cab(11, { empresa: 'DETECH', destinatario_doc: DETECH, autorizada: null, cstat: '', alertas: 1, regras: ['E04'], emitente_nome: 'BETA ELETRICA INVENTADA' }), cab(12, { emissao_dia: '2026-11-05' })];
const simular = (url) => {
  const ok = (body) => ({ status: 200, body });
  if (/\/rest\/v1\/fiscal_emitentes\?/.test(url)) return ok([{ id: 'e1', codigo: 'ACN', razao_social: 'ACN', cnpj: ACN, crt: 3, ativo: true }, { id: 'e2', codigo: 'DETECH', razao_social: 'DETECH', cnpj: DETECH, crt: 1, ativo: true }]);
  if (/\/rest\/v1\/fiscal_entradas\?/.test(url)) return modoLista === 'erro' ? { status: 500, body: { message: 'boom', code: 'XX000' } } : ok(modoLista === 'cheia' ? NOTAS : []);
  if (/\/rest\/v1\/fiscal_entradas_eventos\?.*select=chave/.test(url) && !/chave=eq/.test(url)) return ok(modoLista === 'cheia' ? [{ chave: chaveDe(FORNECEDOR, 12), tp_evento: '110111', sequencia: 1, data_dia: '2026-11-21', texto: 'Erro', cstat: '135' }] : []);
  if (/\/rest\/v1\/fiscal_entradas_eventos\?/.test(url)) return ok([]);
  if (/\/rest\/v1\/fiscal_entradas_valores\?.*chave=eq/.test(url)) return ok({ chave: chaveDe(FORNECEDOR, 10), valor_nf: '200.00', valor_produtos: '200.00', valor_ipi: null });
  if (/\/rest\/v1\/fiscal_entradas_valores\?/.test(url)) return ok(modoLista === 'cheia' ? NOTAS.map((n, i) => ({ chave: n.chave, valor_nf: ['200.00', '1.15', '1.15'][i] })) : []);
  if (/\/rest\/v1\/fiscal_entradas_itens_valores\?/.test(url)) return ok([{ chave: 'x', n: 1, valor_unitario: '50.0000000000', valor_total: '100.00' }, { chave: 'x', n: 2, valor_unitario: '50.0000000000', valor_total: '100.00' }]);
  if (/\/rest\/v1\/fiscal_entradas_itens\?/.test(url)) return ok([{ chave: 'x', n: 1, codigo: 'P1', descricao: 'Item 1', ncm: '85258929', unidade: 'UN', quantidade: '2.0000' }, { chave: 'x', n: 2, codigo: 'P2', descricao: 'Item 2', ncm: '85258929', unidade: 'UN', quantidade: '2.0000' }]);
  if (/\/rest\/v1\/fiscal_entradas_parcelas\?/.test(url)) return ok([{ chave: 'x', n: 1, numero: '001', vencimento: '2026-12-20', valor: '200.00' }]);
  if (/\/rest\/v1\/fiscal_entradas_arquivos\?/.test(url)) return ok({ xml: nota({ numero: 10 }) });
  return null;
};
const respostaDaGravacao = (url, metodo, corpo) => {
  if (!/rpc\/fiscal_entrada_guardar/.test(url)) return null;
  if (modoGravacao === 'erro') return { status: 400, body: { message: 'Sem permissão: só quem tem a aba Fiscal, Financeiro ou Compras guarda notas de entrada.', code: '42501' } };
  const c = JSON.parse(corpo || '{}');
  return { status: 200, body: { novas: (c.p_notas || []).length, atualizadas: 0, repetidas: 0, recusadas: [], eventos_novos: (c.p_eventos || []).length, eventos_repetidos: 0, eventos_sem_nota: 0 } };
};

const clicarTexto = (page, seletor, texto) => page.evaluate((s, t) => { const el = [...document.querySelectorAll(s)].find(e => (e.innerText || e.textContent || '').trim() === t || (e.getAttribute('aria-label') || '') === t); if (el) { el.click(); return true; } return false; }, seletor, texto);
const textoDaTela = (page) => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const daLista = (t) => t.slice(Math.max(0, t.indexOf('Notas guardadas')), Math.max(0, t.indexOf('Notas guardadas')) + 700);
const fiscais = (lista) => lista.filter(g => /fiscal_entrada/.test(g.url));
// A tela só lê o banco ao montar: mudar só o '#' não a remonta, então recarrega a página para valer o modo simulado de agora.
const abrirAba = async (page) => { await page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForFunction(() => /Notas guardadas/.test(document.body.innerText), { timeout: 25000 }); };

(async () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'xml-entrada-'));
  const arq = (nome, texto) => { const p = path.join(pasta, nome); fs.writeFileSync(p, texto); return p; };
  const arqs = {
    acn: arq('acn.xml', nota({ numero: 10 })),
    detech: arq('detech.xml', nota({ numero: 11, dest: DETECH, prot: '' })),
    alheia: arq('alheia.xml', nota({ numero: 12, dest: OUTRO })),
    negada: arq('negada.xml', nota({ numero: 13, prot: '110' })),
    lixo: arq('lixo.xml', '<isto nao e uma nota>'),
  };

  const ctx = await abrir({ simular: (url) => simular(url), escritaSimulada: (url, metodo, corpo) => respostaDaGravacao(url, metodo, corpo) });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // ═══ S1: aba vazia ═══
    await abrirAba(page);
    await page.waitForFunction(() => /Nenhuma nota de entrada guardada ainda/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    let t = await textoDaTela(page);
    confere('S1: a aba "Notas de entrada" existe na casca do Fiscal e o endereço é #/fiscal/entrada', /Notas de entrada/.test(t) && (await page.evaluate(() => location.hash)) === '#/fiscal/entrada', t.slice(0, 200));
    confere('S1: sem nota guardada diz isso (leitura boa e vazia)', /Nenhuma nota de entrada guardada ainda/.test(t), t.slice(0, 400));
    confere('S1: diz que nada é gravado enquanto não clicar em Guardar', /nada é gravado enquanto você não clicar em "Guardar"/.test(t));
    confere('S1: a área de soltar XML existe para quem lança', !!(await page.$('input[type="file"][aria-label="Escolher arquivos XML"]')));

    // ═══ S2: soltar um mês de notas ═══
    const entrada = await page.$('input[type="file"][aria-label="Escolher arquivos XML"]');
    await entrada.uploadFile(arqs.acn, arqs.detech, arqs.alheia, arqs.negada, arqs.lixo);
    await page.waitForFunction(() => /Arquivos lidos\s*5/.test(document.body.innerText), { timeout: 20000 });
    t = await textoDaTela(page);
    confere('S2: conta as 5 leituras, 2 prontas e 2 barradas', /Prontas para guardar\s*2/.test(t) && /Barradas\s*2/.test(t), t.slice(0, 500));
    confere('S2: a nota de outro CNPJ aparece barrada, com o motivo (não é de nenhuma das nossas empresas)', /Barrada/.test(t) && /não é o CNPJ de nenhuma das empresas cadastradas/.test(t));
    confere('S2: a nota não autorizada aparece barrada, com o motivo', /não autorizou esta nota/.test(t));
    confere('S2: a nota sem protocolo fica pronta com alerta (e a empresa DETECH decidida pelo CNPJ)', /Alerta/.test(t) && /Arquivo sem o protocolo de autorização/.test(t) && /DETECH/.test(t));
    confere('S2: o arquivo que não é nota é apontado', /não foram lidos como nota ou evento/.test(t) && /lixo\.xml/.test(t));
    confere('S2: nada foi gravado só por ler', fiscais(gravacoes).length === 0, JSON.stringify(fiscais(gravacoes).map(g => g.url)));

    const antes = gravacoes.length;
    await clicarTexto(page, '.acn-fcad-guardar button', 'Guardar');
    await page.waitForFunction(() => /Guardado: /.test(document.body.innerText), { timeout: 15000 });
    const env = gravacoes.slice(antes).filter(x => /rpc\/fiscal_entrada_guardar/.test(x.url));
    confere('S2: UMA chamada à função fiscal_entrada_guardar', env.length === 1, JSON.stringify(gravacoes.slice(antes).map(x => x.url)));
    const corpo = JSON.parse(env[0].corpo || '{}');
    confere('S2: leva só as 2 notas prontas (as barradas não são enviadas)', corpo.p_notas.length === 2 && corpo.p_notas.every(n => /^\d{44}$/.test(n.chave) && n.xml && n.xml.includes('<nfeProc')), JSON.stringify((corpo.p_notas || []).map(n => n.numero)));
    const n10 = corpo.p_notas.find(n => n.numero === 10), n11 = corpo.p_notas.find(n => n.numero === 11);
    confere('S2: a empresa vai decidida pelo CNPJ do destinatário (ACN e DETECH)', n10 && n10.empresa === 'ACN' && n11 && n11.empresa === 'DETECH', JSON.stringify([n10 && n10.empresa, n11 && n11.empresa]));
    confere('S2: o dinheiro vai no objeto valores e os itens e as parcelas vão junto', n10 && n10.valores.valor_nf === 200 && n10.itens.length === 2 && n10.itens[0].quantidade === 2 && n10.itens[0].valor_unitario === 50 && n10.parcelas.length === 1 && n10.parcelas[0].vencimento === '2026-12-20', JSON.stringify(n10 && [n10.valores, n10.itens && n10.itens[0], n10.parcelas]));
    confere('S2: a nota sem protocolo vai com autorizada nula e o alerta contado', n11 && n11.autorizada === null && n11.alertas >= 1 && n11.regras.includes('E04'), JSON.stringify(n11 && [n11.autorizada, n11.alertas, n11.regras]));
    t = await textoDaTela(page);
    confere('S2: a resposta mostra o que entrou e o que foi barrado', /2 nota\(s\) nova\(s\)/.test(t) && /2 nota\(s\) barrada\(s\) pela conferência/.test(t), t.slice(0, 600));
    confere('S2: depois de guardar a área de leitura esvazia', !/Arquivos lidos/.test(t));

    // ═══ S3: o banco recusa ═══
    modoGravacao = 'erro';
    await abrirAba(page);
    const entrada3 = await page.$('input[type="file"][aria-label="Escolher arquivos XML"]');
    await entrada3.uploadFile(arqs.acn);
    await page.waitForFunction(() => /Arquivos lidos\s*1/.test(document.body.innerText), { timeout: 20000 });
    await clicarTexto(page, '.acn-fcad-guardar button', 'Guardar');
    await page.waitForFunction(() => /Falha ao guardar/.test(document.body.innerText), { timeout: 15000 });
    t = await textoDaTela(page);
    confere('S3: a falha do banco aparece em vermelho, em português, e não diz que guardou', !/Guardado: /.test(t) && /não tem permissão/.test(t) && await page.evaluate(() => !!document.querySelector('.acn-faixa.tom-erro')), t.slice(Math.max(0, t.indexOf('Falha')), t.indexOf('Falha') + 300));
    confere('S3: os arquivos continuam na tela para tentar de novo', /Arquivos lidos\s*1/.test(t));
    modoGravacao = 'ok';

    // ═══ S4: a lista guardada ═══
    modoLista = 'cheia';
    await abrirAba(page);
    await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 });
    t = await textoDaTela(page);
    confere('S4: lista as 3 notas com fornecedor, empresa e CNPJ formatado', /ALFA PECAS INVENTADA/.test(t) && /BETA ELETRICA INVENTADA/.test(t) && /00\.000\.000\/0001-91/.test(t) && /DETECH/.test(t), daLista(t));
    confere('S4: o cancelamento marca a nota 12 como Cancelada e o KPI conta 1', /Cancelada/.test(t) && /Notas na lista\s*3\s*1 cancelada/.test(t), daLista(t));
    confere('S4: a nota sem protocolo é sinalizada', /Sem protocolo/.test(t) && /1 alerta/.test(t));
    confere('S4: o valor da lista soma em centavos e sem as canceladas (200,00 + 1,15 = 201,15)', /Valor da lista\s*R\$\s*201,15/.test(t), (t.match(/Valor da lista[^A-Z]{0,40}/) || [''])[0]);
    // filtros
    await page.type('input[aria-label="Buscar nota"]', 'elétrica');
    await espera(300);
    t = await textoDaTela(page);
    confere('S4: a busca com acento acha o fornecedor sem acento e esconde os outros', /BETA ELETRICA/.test(t) && !/ALFA PECAS/.test(t) && /Notas na lista\s*1/.test(t), t.slice(0, 300));
    await page.evaluate(() => { const i = document.querySelector('input[aria-label="Buscar nota"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await clicarTexto(page, 'button', 'Canceladas');
    await espera(300);
    t = await textoDaTela(page);
    confere('S4: o chip Canceladas mostra só a cancelada', /Notas na lista\s*1\s*1 cancelada/.test(t), t.slice(0, 300));
    await clicarTexto(page, 'button', 'Todas');
    await page.evaluate(() => { const s = document.querySelector('select[aria-label="Empresa"]'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, 'DETECH'); s.dispatchEvent(new Event('change', { bubbles: true })); });
    await espera(300);
    t = await textoDaTela(page);
    confere('S4: o filtro de empresa mostra só a DETECH', /Notas na lista\s*1/.test(t) && /BETA ELETRICA/.test(t) && !/ALFA PECAS/.test(t), t.slice(0, 300));
    await page.evaluate(() => { const s = document.querySelector('select[aria-label="Empresa"]'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, 'todas'); s.dispatchEvent(new Event('change', { bubbles: true })); });
    // a janela da nota
    await clicarTexto(page, 'button', 'Abrir');
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    await page.waitForFunction(() => /Itens \(2\)/.test(document.querySelector('.acn-fcad-box').innerText), { timeout: 8000 });
    t = await page.evaluate(() => document.querySelector('.acn-fcad-box').innerText.replace(/\s+/g, ' '));
    confere('S4: a janela mostra os itens com código do fornecedor, unidade, quantidade e preço', /P1/.test(t) && /UN/.test(t) && /2/.test(t) && /R\$\s*50,00/.test(t) && /R\$\s*100,00/.test(t), t.slice(0, 600));
    confere('S4: a janela mostra a cobrança com o vencimento', /Cobrança \(1 parcela/.test(t) && /20\/12\/2026/.test(t));
    confere('S4: a janela mostra o texto livre da nota (chassi) e o botão de baixar o XML', /9BWZZZ377VT004251/.test(t) && /Baixar o XML/.test(t));
    await page.evaluate(() => document.querySelector('.acn-fcad-box button[aria-label="Fechar"]').click());

    // ═══ S5: leitura recusada ═══
    modoLista = 'erro';
    await page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => /Não foi possível ler/.test(document.body.innerText), { timeout: 25000 });
    t = await textoDaTela(page);
    confere('S5: leitura recusada avisa em vermelho e NUNCA diz que não há nota guardada', /Não foi possível ler as notas/.test(t) && !/Nenhuma nota de entrada guardada ainda/.test(t) && /Tentar de novo/.test(t), t.slice(0, 400));
    modoLista = 'cheia';

    // ═══ S6: layout estreito ═══
    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await abrirAba(page);
    await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 });
    confere('S6: em 390 px a página não ganha rolagem lateral', await semRolagemLateral(page));

    // ═══ S8: a mesma aba dentro de Compras e do Financeiro (03/12/2026) ═══
    await page.setViewport({ width: 1280, height: 900 });
    for (const [tela, rotulo] of [['compras', 'Notas de entrada'], ['financeiro', 'Notas de entrada']]) {
      await page.goto(BASE + '#/' + tela + '/entrada', { waitUntil: 'domcontentloaded' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await esperarSistema(page);
      await page.waitForFunction(() => /Notas guardadas/.test(document.body.innerText), { timeout: 30000 }).catch(() => {});
      await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
      t = await textoDaTela(page);
      const abaMarcada = await page.evaluate(() => [...document.querySelectorAll('.acn-main [role="tab"][aria-selected="true"]')].map(b => (b.innerText || '').trim()));
      confere(`S8: ${tela}: o endereço #/${tela}/entrada abre a aba com a lista e a aba "${rotulo}" fica marcada`, /ALFA PECAS INVENTADA/.test(t) && abaMarcada.some(x => x.startsWith(rotulo)), JSON.stringify(abaMarcada) + ' ' + daLista(t).slice(0, 200));
      confere(`S8: ${tela}: tem a área de soltar XML (quem vê valores lança)`, !!(await page.$('input[type="file"][aria-label="Escolher arquivos XML"]')));
    }

    confere('sem erro de console nem exceção de página', consoleErros.filter(e => !/Failed to load resource|net::ERR|status of 5\d\d|status of 4\d\d|Histórico de alterações NÃO gravado/.test(e)).length === 0 && falhasDePagina.length === 0, JSON.stringify([consoleErros.filter(e => !/Failed to load resource|net::ERR|status of 5\d\d|status of 4\d\d|Histórico de alterações NÃO gravado/.test(e)).slice(0, 3), falhasDePagina.slice(0, 3)]));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste): ' + (e && e.stack || e));
  } finally {
    await ctx.browser.close();
  }

  // ═══ S7: quem não vê valores (outra sessão) ═══
  const semValores = await abrir({ usuario: { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Admin', ver_valores: false }, simular: (url) => simular(url), escritaSimulada: (url, metodo, corpo) => respostaDaGravacao(url, metodo, corpo) });
  try {
    modoLista = 'cheia';
    await semValores.page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' });
    await semValores.page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(semValores.page);
    await semValores.page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 25000 });
    const t = await textoDaTela(semValores.page);
    confere('S7: quem não vê valores consulta a lista mas não tem a área de soltar XML (o XML traz valores)', !(await semValores.page.$('input[type="file"][aria-label="Escolher arquivos XML"]')) && /Carregar XML é só de quem tem a aba/.test(t), t.slice(0, 300));
    confere('S7: nenhum valor em reais aparece (sem coluna Valor nem KPI de valor)', !/Valor da lista/.test(t) && !/R\$\s*\d/.test(t) && !/<th>Valor<\/th>/.test(await semValores.page.content()), t.slice(0, 300));
    await clicarTexto(semValores.page, 'button', 'Abrir');
    await semValores.page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    await espera(600);
    const j = await semValores.page.evaluate(() => document.querySelector('.acn-fcad-box').innerText.replace(/\s+/g, ' '));
    confere('S7: a janela da nota sem valores não traz preço, cobrança nem o botão do XML', !/R\$/.test(j) && !/Cobrança/.test(j) && !/Baixar o XML/.test(j), j.slice(0, 300));
    confere('S7: nada foi gravado', fiscais(semValores.gravacoes).length === 0, JSON.stringify(fiscais(semValores.gravacoes).map(g => g.url)));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste S7): ' + (e && e.stack || e));
  } finally {
    await semValores.browser.close();
  }

  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exitCode = falhas ? 1 : 0;
})();
