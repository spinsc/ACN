// Fotos da mercadoria enviada (07/12/2026), no navegador, com uma OP inventada e TODA gravação bloqueada (banco e armazenamento simulados).
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_fotos_do_envio.cjs [pasta-das-fotos]
const fs = require('fs');
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');

const fotos = process.argv[2] || os.tmpdir();
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-envio-'));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNk+M/AwMDAxAADCJYCAwAfBAEDn1gKRgAAAABJRU5ErkJggg==', 'base64');
const criar = (nome, dados) => { const p = path.join(pasta, nome); fs.writeFileSync(p, dados); return p; };
const FOTO1 = criar('caixa fechada.png', PNG);
const FOTO2 = criar('itens.png', PNG);
const VIDEO = criar('video.mp4', Buffer.alloc(100, 1));

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + extra); } };

const OP = {
  id: '22222222-2222-2222-2222-222222222222', opl: 'A9999.2612', opl_norm: 'a9999.2612', status_geral: 'Aguardando Almox', status_almox: null, fluxo_entrega: 'envio_material',
  tipo_projeto: 'Adaptação', cliente_nome: 'ZZTESTE CLIENTE', frete_responsavel: 'FOB', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC',
  itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [], quantidade: 1, criado_em: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z',
};
const FOTO_GUARDADA = { id: '33333333-3333-3333-3333-333333333333', opl_id: OP.id, opl_numero: OP.opl, setor: 'Almoxarifado', tipo: 'foto_envio', nome: 'Remessa 1 — carga.png', url: 'privado:opl-anexos/A9999_2612/1_carga.png', criado_por: 'ZZTESTE', criado_em: '2026-12-07T12:00:00Z' };

// venda para envio com todas as unidades já enviadas e um item faltando: a fila oferece REGISTRAR COMPLEMENTO
const REMESSA = { id: '44444444-4444-4444-4444-444444444444', opl_id: OP.id, numero: 1, unidades: 1, cancelada: false, data_envio: '2026-12-01', itens: [], faltando: [{ item_id: null, nome: 'ITEM FALTANTE', codigo: null, por_kit: 1, unidades: 1 }] };
let modoComplemento = false;

const objeto = (headers) => /vnd\.pgrst\.object/.test(headers.accept || '');
const simular = (url, r) => {
  const op = modoComplemento ? { ...OP, tipo_projeto: 'Venda para Envio' } : OP;
  if (/\/rest\/v1\/oples\?/.test(url)) return { body: objeto(r.headers()) ? op : [op] };
  if (modoComplemento && /\/rest\/v1\/op_remessas\?/.test(url)) return { body: [REMESSA] };
  if (modoComplemento && /\/rest\/v1\/op_remessa_complementos\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/opl_anexos\?/.test(url)) return { body: [FOTO_GUARDADA] };
  if (/\/storage\/v1\/object\/sign\//.test(url)) return { tipo: 'image/png', bruto: PNG };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(url)) return { body: { cep: '88701-402', localidade: 'Tubarão', uf: 'SC', city: 'Tubarão', state: 'SC' } };
  return null;
};
let recusarFoto = false;
const escritaSimulada = (url, metodo, corpo, headers) => {
  const assina = url.match(/\/storage\/v1\/object\/sign\/(acn-privado\/[^?]+)/);
  if (assina) return { body: { signedURL: `/object/sign/${assina[1]}?token=teste` } };
  if (/\/storage\/v1\/object\/acn-privado\//.test(url)) return recusarFoto ? { status: 400, body: { statusCode: '500', message: 'internal server error' } } : { body: { Id: '1', Key: 'acn-privado/x' } };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) { const linha = { id: OP.id }; return { status: metodo === 'POST' ? 201 : 200, body: objeto(headers) ? linha : [linha] }; }
  return null;
};

const clicar = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const envios = g => g.filter(x => /\/storage\/v1\/object\/acn-privado\/opl-anexos\//.test(x.url));
const registros = g => g.filter(x => /\/rest\/v1\/opl_anexos/.test(x.url) && x.metodo === 'POST');
const naOp = g => g.findIndex(x => /\/rest\/v1\/oples/.test(x.url) && x.metodo === 'PATCH');
const foraDaCaixa = (page, sel) => page.evaluate((s) => {
  const caixa = document.querySelector(s); if (!caixa) return ['sem ' + s];
  const r = caixa.getBoundingClientRect();
  return [...caixa.querySelectorAll('.acn-fenv, .acn-fenv *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > r.right + 1 || b.left < r.left - 1); }).map(e => e.className || e.tagName);
}, sel);

async function embalar(largura, toque, comFalha) {
  console.log(`Embalagem, ${largura} px${comFalha ? ', com o envio da foto recusado' : ''}`);
  recusarFoto = comFalha;
  const t = await abrir({ largura, altura: 900, toque, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000);
    confere('abre a janela Embalar e enviar', await clicar(page, 'body', 'EMBALAR E ENVIAR'));
    await page.waitForSelector('.acn-alm-emb [data-teste="fotos-do-envio"]', { timeout: 20000 }); await espera(800);
    const campo = await page.$('.acn-alm-emb [data-teste="fotos-do-envio"] input[type=file]');
    await campo.uploadFile(FOTO1, FOTO2, VIDEO); await espera(800);
    const tela = await page.evaluate(() => { const c = document.querySelector('[data-teste="fotos-do-envio"]'); return { n: c.querySelectorAll('.acn-fenv-item').length, texto: c.innerText }; });
    confere('entram as duas fotos, com miniatura', tela.n === 2, JSON.stringify(tela));
    confere('o vídeo é recusado com o motivo', tela.texto.includes('"video.mp4" não é uma foto.'));
    confere('nada sobe antes de finalizar', envios(gravacoes).length === 0);
    const fora = await foraDaCaixa(page, '.acn-alm-emb');
    confere('nada passa da largura da janela', fora.length === 0, fora.join(', '));
    await (await page.$('.acn-alm-emb [data-teste="fotos-do-envio"]')).screenshot({ path: path.join(fotos, `envio_campo_${largura}.png`) });
    // volume e serial obrigatórios
    const campos = await page.$$('.acn-alm-emb input:not([type=file]):not([readonly])');
    for (const c of campos) {
      const rot = await c.evaluate(e => (e.getAttribute('aria-label') || (e.id && document.querySelector(`label[for="${e.id}"]`)?.innerText) || e.closest('.form-group, label, div')?.innerText || '').toLowerCase());
      if (/peso|altura|largura|comprimento/.test(rot) && !(await c.evaluate(e => e.value))) await c.type('10');
    }
    const serial = await page.$('#alm-seriais');
    if (serial) await serial.type('ZZSERIAL1');
    else { const area = await page.$('.acn-alm-emb textarea'); if (area) await area.type('ZZSERIAL1'); }
    await limparAlertas(page);
    await clicar(page, '.acn-alm-emb .acn-modal-rodape', 'liberar'); await espera(4000);
    const avisos = await lerAlertas(page);
    confere('a OP é atualizada (o envio é registrado)', naOp(gravacoes) >= 0, JSON.stringify(avisos));
    confere('as duas fotos sobem', envios(gravacoes).length === 2, envios(gravacoes).length + ' · ' + JSON.stringify(avisos));
    const iFoto = gravacoes.findIndex(x => /\/storage\/v1\/object\/acn-privado\//.test(x.url));
    confere('as fotos sobem DEPOIS de o envio estar gravado', iFoto > naOp(gravacoes));
    if (comFalha) {
      confere('a falha da foto é avisada, sem desfazer o envio', avisos.some(a => a.includes('Não foi possível anexar 2 foto(s)')) && registros(gravacoes).length === 0, JSON.stringify(avisos));
    } else {
      const linhas = registros(gravacoes).map(x => { const j = JSON.parse(x.corpo); return Array.isArray(j) ? j[0] : j; });
      confere('cada foto é registrada na OP como foto do envio, na pasta privada', linhas.length === 2 && linhas.every(l => l.tipo === 'foto_envio' && l.opl_id === OP.id && l.url.startsWith('privado:opl-anexos/A9999_2612/')) && linhas[0].nome === 'caixa fechada.png', JSON.stringify(linhas));
    }
    confere('nenhuma falha de página', t.falhasDePagina.length === 0, t.falhasDePagina.join(' | '));
  } finally { await browser.close(); }
}

async function complemento() {
  console.log('Complemento de remessa, 1300 px');
  recusarFoto = false; modoComplemento = true;
  const t = await abrir({ largura: 1300, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000);
    confere('abre o Complemento de remessa', await clicar(page, 'body', 'REGISTRAR COMPLEMENTO'));
    await page.waitForSelector('[data-teste="modal-complemento"] [data-teste="fotos-do-envio"] input[type=file]', { timeout: 20000 }); await espera(800);
    await (await page.$('[data-teste="modal-complemento"] [data-teste="fotos-do-envio"] input[type=file]')).uploadFile(FOTO1); await espera(500);
    await clicar(page, '[data-teste="modal-complemento"] .acn-modal-rodape', 'Registrar complemento'); await espera(3500);
    const linhas = registros(gravacoes).map(x => { const j = JSON.parse(x.corpo); return Array.isArray(j) ? j[0] : j; });
    const iComp = gravacoes.findIndex(x => /\/rest\/v1\/op_remessa_complementos/.test(x.url) && x.metodo === 'POST');
    const iFoto = gravacoes.findIndex(x => /\/storage\/v1\/object\/acn-privado\//.test(x.url));
    confere('o complemento é gravado e a foto sobe depois dele', iComp >= 0 && iFoto > iComp, iComp + '/' + iFoto + ' ' + JSON.stringify(await lerAlertas(page)));
    confere('a foto leva o nome do complemento', linhas.length === 1 && linhas[0].nome === 'Complemento da remessa 1 — caixa fechada.png' && linhas[0].tipo === 'foto_envio', JSON.stringify(linhas));
    confere('nenhuma falha de página', t.falhasDePagina.length === 0, t.falhasDePagina.join(' | '));
  } finally { await browser.close(); modoComplemento = false; }
}

async function naJanelaDaOp(largura, toque) {
  console.log(`Janela da OP, ${largura} px`);
  recusarFoto = false;
  const t = await abrir({ largura, altura: 900, toque, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/op/A9999.2612', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste="fotos-do-envio-op"] .acn-fenv-mini img', { timeout: 40000 }); await espera(800);
    const q = await page.$('[data-teste="fotos-do-envio-op"]');
    await q.evaluate(e => e.scrollIntoView({ block: 'center' })); await espera(300);
    confere('o quadro Fotos do envio mostra a foto guardada, com o nome da remessa', await q.evaluate(e => e.innerText.includes('Remessa 1 — carga.png')));
    await (await q.$('input[type=file]')).uploadFile(FOTO2); await espera(2500);
    const linhas = registros(gravacoes).map(x => { const j = JSON.parse(x.corpo); return Array.isArray(j) ? j[0] : j; });
    confere('"Incluir fotos" sobe e registra na hora', envios(gravacoes).length === 1 && linhas.length === 1 && linhas[0].tipo === 'foto_envio', JSON.stringify(linhas));
    await (await page.$('[data-teste="fotos-do-envio-op"]')).screenshot({ path: path.join(fotos, `envio_op_${largura}.png`) });
    confere('nenhuma falha de página', t.falhasDePagina.length === 0, t.falhasDePagina.join(' | '));
  } finally { await browser.close(); }
}

(async () => {
  try {
    await embalar(1300, false, false);
    await embalar(390, true, true);
    await complemento();
    await naJanelaDaOp(390, true);
  } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
