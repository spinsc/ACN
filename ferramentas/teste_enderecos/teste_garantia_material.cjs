// OP de garantia (11/12/2026), no navegador, com TODA gravação bloqueada: a ficha GAR-0002/2026 é lida do banco (só leitura); a OP gravada, o histórico e a ficha são simulados.
// Confere: a seção "Material enviado ao cliente" e a trava do encerramento na ficha, a janela (número sugerido, empresa da origem, as recusas, a lista pelo cadastro),
// o que SERIA gravado (a OP de garantia e a linha da ficha), o selo GARANTIA no Almoxarifado e o aviso na janela da OP, e a janela sem nada vazando em 1500 e 390 px.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_garantia_material.cjs
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');

const FICHA = 'be739d54-0b46-41c7-9c88-e8fbd4d1e51c';   // GAR-0002/2026 (real, só leitura)
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + extra); } };

const OP_FALSA = { id: '22222222-2222-2222-2222-222222222222', opl: 'A1562.2610-G0002', status_geral: 'Aguardando Almox' };
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'POST') return { status: 201, body: OP_FALSA };
  if (/\/rest\/v1\/logs_movimentacao_opl/.test(url)) return { status: 201, body: [] };
  if (/\/rest\/v1\/garantia_atendimentos/.test(url) && metodo === 'PATCH') return { body: [{ id: FICHA }] };
  if (/\/rest\/v1\/(audit_log|mencoes)/.test(url)) return { status: 201, body: [] };
  return null;
};
// A ficha é real, mas as OPs de garantia dela não: desde 13/12/2026 existe uma de verdade (A1562.2610-G0002), e o teste parte da ficha ainda sem nenhuma
const SEM_OP_DE_GARANTIA = (url) => (/\/rest\/v1\/oples\?/.test(url) && (url.includes('garantia_id=eq.') || /opl=(like|eq)\.A1562\.2610-G/.test(url)) ? { body: [] } : null);
const texto = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const clicarBotao = (page, dentro, t) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().includes(t));
  if (!b || b.disabled) return false; b.click(); return true;
}, dentro, t);
// limpa com Ctrl+A (o clique triplo não seleciona tudo num campo com máscara, como o telefone) e digita
const digitar = async (page, sel, valor) => { await page.focus(sel); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); await page.type(sel, valor); };
const JANELA = '[data-teste="janela-material-garantia"]';
const vazando = (page) => page.evaluate((s) => {
  const caixa = document.querySelector(s); if (!caixa) return ['sem janela'];
  const r = caixa.getBoundingClientRect();
  return [...caixa.querySelectorAll('input, select, textarea, button, .acn-label')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > r.right + 1 || b.left < r.left - 1); }).map(e => e.id || e.className || e.tagName).slice(0, 6);
}, JANELA);

async function ficha() {
  console.log('Ficha GAR-0002 e a janela, 1500 px');
  const t = await abrir({ largura: 1500, altura: 950, usuario: USUARIO_ADMIN, simular: SEM_OP_DE_GARANTIA, escritaSimulada });
  const { page, gravacoes } = t;
  try {
    await page.goto(BASE + '#/sac/ficha/' + FICHA, { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('[aria-label="Atendimento GAR-0002/2026"]', { timeout: 40000 });
    await page.waitForFunction(() => { const s = document.querySelector('[data-secao="material"]'); return s && !s.innerText.includes('…'); }, { timeout: 20000 });
    const secao = await texto(page, '[data-secao="material"]');
    confere('a ficha tem a seção "Material enviado ao cliente"', !!secao && /material enviado ao cliente/i.test(secao), secao);
    confere('sem OP ainda, a seção diz que nada foi enviado', /Nenhum material enviado/.test(secao || ''), secao);
    const encerrar = await texto(page, '[data-encerrar]');
    confere('o encerramento cobra a conclusão da OS-0075', /OS-0075/.test(encerrar || ''), encerrar);

    confere('o botão abre a janela', await clicarBotao(page, '[data-secao="material"]', 'Enviar material ao cliente'));
    await page.waitForSelector(JANELA + ' #gm-numero', { timeout: 20000 });
    const numero = await page.$eval(JANELA + ' #gm-numero', e => e.value);
    confere('número sugerido A1562.2610-G0002', numero === 'A1562.2610-G0002', numero);
    const empresa = await page.$eval(JANELA + ' [data-escolha-empresa]', e => e.getAttribute('data-escolha-empresa'));
    confere('a empresa vem da OP de origem (ACN)', empresa === 'ACN', empresa);
    confere('as peças da ficha aparecem para lembrar', /VALVULA SOLENOIDE/.test(await texto(page, JANELA + ' [data-teste="pecas-da-ficha"]') || ''));
    confere('a previsão da chegada do veículo não aparece aqui (é material)', !(await texto(page, JANELA) || '').includes('Previsão de chegada'));

    await clicarBotao(page, JANELA + ' .acn-modal-rodape', 'Gerar OP de garantia');
    await espera(300);
    confere('lista vazia é recusada', /Monte a lista do material/.test(await texto(page, JANELA) || ''));

    // um item do cadastro de verdade (só leitura)
    await page.type(JANELA + ' .acn-dmi-busca input', 'superseal macho');
    await page.waitForSelector(JANELA + ' .acn-dmi-sug .acn-dmi-tipo.item', { timeout: 20000 });
    await page.evaluate((j) => { const s = [...document.querySelectorAll(j + ' .acn-dmi-sug')].find(x => x.querySelector('.acn-dmi-tipo.item')); s.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); }, JANELA);
    await espera(300);
    await digitar(page, JANELA + ' .acn-opit-qtd', '300');
    const codigo = await texto(page, JANELA + ' .acn-opit-cod');
    confere('o item escolhido tem código do cadastro', !!codigo, codigo);

    await clicarBotao(page, JANELA + ' .acn-modal-rodape', 'Gerar OP de garantia');
    await espera(300);
    confere('sem CPF/CNPJ é recusado', /CPF ou CNPJ de quem recebe/.test(await texto(page, JANELA) || ''));

    await digitar(page, JANELA + ' #gm-doc', '52998224725');
    await digitar(page, JANELA + ' [aria-label="Telefone de quem recebe"]', '51980456646');
    await digitar(page, JANELA + ' input[placeholder="00000-000"]', '93950000');
    await digitar(page, JANELA + ' #gm-cidade', 'Dois Irmãos');
    await page.select(JANELA + ' #gm-uf', 'RS');
    await digitar(page, JANELA + ' #gm-rua', 'Rua Rolante');
    await digitar(page, JANELA + ' #gm-num', '115');
    await digitar(page, JANELA + ' #gm-bairro', 'Floresta');
    await clicarBotao(page, JANELA + ' .acn-modal-rodape', 'Gerar OP de garantia');
    await espera(300);
    confere('sem complemento é recusado (a regra de endereço de sempre)', /complemento/.test(await texto(page, JANELA + ' .acn-faixa.tom-erro') || ''));
    await digitar(page, JANELA + ' #gm-compl', 'Loja 1');
    console.log('  campos:', JSON.stringify(await page.evaluate(j => [...document.querySelectorAll(j + ' input, ' + j + ' select')].map(e => (e.id || e.getAttribute('aria-label') || e.placeholder) + '=' + e.value), JANELA)));
    console.log('  vazando em 1500 px:', JSON.stringify(await vazando(page)));
    confere('nada vaza da janela em 1500 px', (await vazando(page)).length === 0);

    await clicarBotao(page, JANELA + ' .acn-modal-rodape', 'Gerar OP de garantia');
    await page.waitForSelector('.acn-dialogo', { timeout: 15000 }).catch(async () => { throw new Error('sem a pergunta; a janela diz: ' + ((await texto(page, JANELA + ' .acn-faixa-erro, ' + JANELA + ' [class*="erro"]')) || (await texto(page, JANELA)).slice(-400))); });
    const pergunta = await texto(page, '.acn-dialogo-texto');
    confere('pergunta antes de gravar, dizendo o caminho', /Almoxarifado/.test(pergunta || '') && /remessa em garantia/.test(pergunta || ''), pergunta);
    await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo-rodape button')].find(b => !b.classList.contains('secundario')).click());
    await page.waitForFunction(() => [...document.querySelectorAll('.acn-aviso-texto')].some(a => /OP de garantia/.test(a.innerText)), { timeout: 30000 });
    const aviso = await page.evaluate(() => [...document.querySelectorAll('.acn-aviso-texto')].map(a => a.innerText).join(' | '));
    confere('aviso de sucesso', /OP de garantia A1562.2610-G0002 criada/.test(aviso), aviso);
    confere('a janela fecha', !(await page.$(JANELA)));

    const postOp = gravacoes.find(g => g.metodo === 'POST' && /\/rest\/v1\/oples\?/.test(g.url));
    const corpo = postOp ? JSON.parse(postOp.corpo)[0] : {};
    confere('a OP seria gravada', !!postOp);
    confere('tipo Garantia, valor zero, direto no Almoxarifado, sem PCP', corpo.tipo_projeto === 'Garantia' && corpo.valor_total === 0 && corpo.status_geral === 'Aguardando Almox' && corpo.data_chegada_pcp === null, JSON.stringify({ t: corpo.tipo_projeto, v: corpo.valor_total, s: corpo.status_geral }));
    confere('ligada à ficha, envio de material, frete CIF que não soma', corpo.garantia_id === FICHA && corpo.fluxo_entrega === 'envio_material' && corpo.frete_responsavel === 'CIF' && corpo.somar_frete === false);
    confere('BOM pronta com o item e a quantidade', corpo.status_bom === 'BOM Liberado' && Array.isArray(corpo.bom_itens) && corpo.bom_itens.length === 1 && corpo.bom_itens[0].quantidade === 300 && !!corpo.bom_itens[0].item_id);
    confere('endereço, CEP e documento no formato de sempre', corpo.destino_cep === '93950-000' && corpo.cliente_documento === '52998224725' && corpo.destino_uf === 'RS', JSON.stringify({ c: corpo.destino_cep, d: corpo.cliente_documento }));
    confere('recado ao Fiscal: remessa em garantia', /REMESSA EM GARANTIA/.test(corpo.obs_fiscal || ''));
    confere('empresa ACN no texto da coluna antiga', corpo.faturamento_empresa === 'ACN');
    const log = gravacoes.find(g => /logs_movimentacao_opl/.test(g.url));
    confere('histórico da OP diz que não passou pelo PCP', !!log && /sem passar pelo PCP/.test(log.corpo || ''));
    const patch = gravacoes.find(g => g.metodo === 'PATCH' && /garantia_atendimentos/.test(g.url));
    confere('a ficha ganharia a linha "op_garantia" no histórico', !!patch && /op_garantia/.test(patch.corpo || '') && /A1562.2610-G0002/.test(patch.corpo || ''));
    // ver_como_encerrar: o sistema a chama sozinho ao abrir como Admin (não é desta tela; a trava a bloqueia)
    const outras = gravacoes.filter(g => !/oples\?|logs_movimentacao_opl|garantia_atendimentos|audit_log|mencoes|rpc\/ver_como_encerrar/.test(g.url));
    confere('nenhuma outra gravação tentada', outras.length === 0, JSON.stringify(outras.map(g => g.metodo + ' ' + g.url.slice(0, 90))));
  } finally { await t.browser.close(); }
}

async function celular() {
  console.log('Janela no celular, 390 px');
  const t = await abrir({ largura: 390, altura: 844, toque: true, usuario: USUARIO_ADMIN, simular: SEM_OP_DE_GARANTIA, escritaSimulada });
  const { page } = t;
  try {
    await page.goto(BASE + '#/sac/ficha/' + FICHA, { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('[aria-label="Atendimento GAR-0002/2026"]', { timeout: 40000 });
    await page.waitForFunction(() => { const s = document.querySelector('[data-secao="material"]'); return s && /Enviar material/.test(s.innerText); }, { timeout: 20000 });
    await clicarBotao(page, '[data-secao="material"]', 'Enviar material ao cliente');
    await page.waitForSelector(JANELA + ' #gm-numero', { timeout: 20000 });
    const v = await vazando(page);
    confere('nada vaza da janela em 390 px', v.length === 0, JSON.stringify(v));
    const largura = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    confere('a página não rola de lado', largura);
  } finally { await t.browser.close(); }
}

async function selo() {
  console.log('Selo GARANTIA no Almoxarifado e aviso na janela da OP');
  const OP = { id: OP_FALSA.id, opl: 'A1562.2610-G0002', status_geral: 'Aguardando Almox', tipo_projeto: 'Garantia', fluxo_entrega: 'envio_material', quantidade: 1, cliente_nome: 'MOTOMECANICA',
    data_entrada: '2026-12-11', status_bom: 'BOM Liberado', bom_itens: [{ item_id: 'x', codigo: '33', nome: 'TERMINAL SUPERSEAL MACHO', unidade: 'UN', quantidade: 300 }], itens_vendidos: [], frete_responsavel: 'CIF', garantia_id: FICHA };
  const simular = (url, r) => {
    if (/\/rest\/v1\/oples\?select=\*&status_geral=in\./.test(url)) return { body: [OP] };
    if (/\/rest\/v1\/oples\?select=\*&id=eq\.2222/.test(url)) return { body: (r.headers().accept || '').includes('vnd.pgrst.object') ? OP : [OP] };
    return null;
  };
  const t = await abrir({ largura: 1500, altura: 900, usuario: USUARIO_ADMIN, simular, escritaSimulada });
  const { page } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A1562.2610-G0002'), { timeout: 40000 });
    confere('o selo GARANTIA aparece ao lado do número na fila', !!(await page.$('[data-teste="selo-garantia"]')));
    confere('a fila oferece EMBALAR E ENVIAR (sem PCP, sem kiting)', /Embalar e enviar/.test(await page.evaluate(() => document.body.innerText)));
    await page.evaluate(() => { const l = [...document.querySelectorAll('.acn-ats-link')].find(x => x.innerText.includes('A1562.2610-G0002')); l && l.click(); });
    await page.waitForSelector('[data-teste="faixa-op-de-garantia"]', { timeout: 20000 }).catch(() => null);
    const faixa = await texto(page, '[data-teste="faixa-op-de-garantia"]');
    confere('a janela da OP avisa que é garantia e vai ao Fiscal sem o Comercial', /OP de GARANTIA/.test(faixa || '') && /Fiscal/.test(faixa || ''), faixa);
  } finally { await t.browser.close(); }
}

async function osDaFicha() {
  console.log('Nova OS gerada pela ficha (quem executa é um terceiro)');
  const t = await abrir({ largura: 1500, altura: 950, usuario: USUARIO_ADMIN, escritaSimulada });
  const { page } = t;
  try {
    await page.goto(BASE + '#/sac/ficha/' + FICHA, { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('[aria-label="Atendimento GAR-0002/2026"]', { timeout: 40000 });
    await page.waitForFunction(() => { const s = document.querySelector('[data-secao="ordens"]'); return s && /Gerar OS de execução/.test(s.innerText); }, { timeout: 20000 });
    await clicarBotao(page, '[data-secao="ordens"]', 'Gerar OS de execução');
    await page.waitForSelector('[data-teste="ficha-da-garantia"]', { timeout: 20000 });
    await espera(500);
    const quadro = await texto(page, '[data-teste="ficha-da-garantia"]');
    confere('a Nova OS diz que quem executa é o terceiro (TIAGO) e que fica com o SAC', /terceiro/.test(quadro || '') && /TIAGO/.test(quadro || '') && /Adaptação/.test(quadro || ''), quadro);
    const temPrevisao = await page.evaluate(() => [...document.querySelectorAll('.acn-label')].some(l => /Previsão de chegada do veículo/.test(l.innerText)));
    confere('a Nova OS não pede a previsão de chegada do veículo', !temPrevisao);
  } finally { await t.browser.close(); }
}

(async () => {
  for (const f of [ficha, celular, selo, osDaFicha]) {
    try { await f(); } catch (e) { falhas++; console.log('  FALHA (erro)', e.message); }
  }
  console.log(`\n${ok} conferências ok, ${falhas} falha(s).`);
  process.exitCode = falhas ? 1 : 0;
})();
