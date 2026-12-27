// Fotos e vídeos nos compromissos (07/12/2026), no navegador, com TODA gravação bloqueada: o armazenamento e o banco são simulados.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_agenda_anexos.cjs [pasta-das-fotos]
const fs = require('fs');
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');

const fotos = process.argv[2] || os.tmpdir();
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'agenda-anexos-'));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNk+M/AwMDAxAADCJYCAwAfBAEDn1gKRgAAAABJRU5ErkJggg==', 'base64');
const criar = (nome, dados) => { const p = path.join(pasta, nome); fs.writeFileSync(p, dados); return p; };
const FOTO = criar('Foto do carro.png', PNG);
const VIDEO = criar('video curto.mp4', Buffer.alloc(2048, 1));
const PDF = criar('orcamento.pdf', Buffer.from('%PDF-1.4 teste'));
const GRANDE = criar('video grande.mp4', Buffer.alloc(50 * 1024 * 1024 + 10, 1));

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + extra); } };

const hoje = (() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
const ANEXOS = [
  { nome: 'frente.png', arquivo: 'privado:agenda/1_a/frente.png', tipo: 'image/png', tamanho: 100 },
  { nome: 'passeio.mp4', arquivo: 'privado:agenda/1_a/passeio.mp4', tipo: 'video/mp4', tamanho: 200 },
];
const COMPROMISSO = {
  id: '11111111-1111-1111-1111-111111111111', setor: 'sac', usuario_email: 'zzteste@teste.local', usuario_nome: 'ZZTESTE', titulo: 'ZZTESTE com anexos', descricao: 'descrição de teste',
  data_hora: hoje + 'T13:00:00+00:00', concluido: false, participantes: [], anexos: ANEXOS,
};
const simular = (url) => {
  if (/\/rpc\/calendario_eventos(\?|$)/.test(url)) return { body: [{ fonte: 'compromisso', ref_id: COMPROMISSO.id, dia: hoje, hora: '10:00:00', titulo: COMPROMISSO.titulo, detalhe: COMPROMISSO.descricao, responsavel: 'ZZTESTE', concluido: false, alerta: true, extra: COMPROMISSO }] };
  if (/\/rest\/v1\/agenda_compromissos\?/.test(url)) return { body: [COMPROMISSO] };
  if (/\/storage\/v1\/object\/sign\//.test(url)) return { tipo: 'image/png', bruto: PNG };
  return null;
};
let recusarEnvio = false;
const escritaSimulada = (url, metodo) => {
  const assina = url.match(/\/storage\/v1\/object\/sign\/(acn-privado\/[^?]+)/);
  if (assina) return { body: { signedURL: `/object/sign/${assina[1]}?token=teste` } };
  if (/\/storage\/v1\/object\/acn-privado\/agenda\//.test(url)) return recusarEnvio ? { status: 400, body: { statusCode: '413', message: 'The object exceeded the maximum allowed size' } } : { body: { Id: '1', Key: 'acn-privado/x' } };
  if (/\/rest\/v1\/agenda_compromissos/.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: { id: COMPROMISSO.id } };
  return null;
};

const clicar = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().includes(t));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const envios = g => g.filter(x => /\/storage\/v1\/object\/acn-privado\/agenda\//.test(x.url));
const gravados = g => g.filter(x => /\/rest\/v1\/agenda_compromissos/.test(x.url));
const medir = (page, sel) => page.evaluate((s) => {
  const caixa = document.querySelector(s); if (!caixa) return ['sem ' + s];
  const r = caixa.getBoundingClientRect();
  return [...caixa.querySelectorAll('.acn-agan-campo, .acn-agan-campo *, .acn-agan-lista, .acn-agan-lista > *')]
    .filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > r.right + 1 || b.left < r.left - 1); }).map(e => e.className || e.tagName);
}, sel);

async function calendario(largura, toque) {
  console.log(`Calendário, ${largura} px`);
  const t = await abrir({ largura, altura: 900, toque, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/calendario', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500);
    await clicar(page, 'body', '+ Novo Compromisso'); await page.waitForSelector('.acn-cal-lateral', { timeout: 10000 }); await espera(1500);
    const exibidos = await page.evaluate(() => ({ minis: [...document.querySelectorAll('.acn-cal-lateral .acn-agan-mini img')].map(i => i.complete && i.naturalWidth > 0), fichas: [...document.querySelectorAll('.acn-cal-lateral .acn-agan-ficha')].map(a => a.innerText.trim()) }));
    confere('o compromisso salvo mostra a miniatura da foto', exibidos.minis.length === 1 && exibidos.minis[0], JSON.stringify(exibidos));
    confere('e o vídeo pelo nome', exibidos.fichas.length === 1 && exibidos.fichas[0].includes('passeio.mp4'), JSON.stringify(exibidos));

    await clicar(page, '.acn-cal-lateral', '+ Novo compromisso'); await espera(600);
    const campo = await page.$('.acn-cal-lateral input[type=file]');
    confere('o formulário novo tem o campo de fotos e vídeos', !!campo);
    await campo.uploadFile(FOTO, VIDEO, PDF, GRANDE); await espera(800);
    const tela = await page.evaluate(() => ({ escolhidos: [...document.querySelectorAll('.acn-agan-escolhidos li')].map(l => l.innerText.replace(/\s+/g, ' ')), aviso: document.querySelector('.acn-agan-campo').innerText }));
    confere('entram só a foto e o vídeo', tela.escolhidos.length === 2, JSON.stringify(tela.escolhidos));
    confere('o PDF é recusado com o motivo', tela.aviso.includes('"orcamento.pdf" não é foto nem vídeo.'));
    confere('o vídeo acima de 50 MB é recusado com o motivo', tela.aviso.includes('limite é 50 MB'));
    confere('nada sobe antes de salvar', envios(gravacoes).length === 0);
    const fora = await medir(page, '.acn-cal-lateral-caixa');
    confere('nada passa da largura do painel', fora.length === 0, fora.join(', '));
    await page.type('.acn-cal-lateral .acn-quadro input.acn-input', 'ZZTESTE novo');

    recusarEnvio = true; await limparAlertas(page);
    await clicar(page, '.acn-cal-lateral .acn-quadro', 'Salvar'); await espera(1500);
    const avisos = await lerAlertas(page);
    confere('envio recusado: avisa e NÃO salva o compromisso', avisos.some(a => a.includes('Não foi possível enviar "Foto do carro.png"')) && gravados(gravacoes).length === 0, JSON.stringify(avisos));
    confere('o formulário continua aberto com os dois arquivos', await page.evaluate(() => document.querySelectorAll('.acn-agan-escolhidos li').length === 2));
    await (await page.$('.acn-cal-lateral .acn-agan-campo')).screenshot({ path: path.join(fotos, `agenda_campo_${largura}.png`) });

    recusarEnvio = false; const antes = envios(gravacoes).length;
    await clicar(page, '.acn-cal-lateral .acn-quadro', 'Salvar'); await espera(2000);
    confere('na segunda tentativa sobem os dois arquivos', envios(gravacoes).length - antes === 2);
    confere('o nome do arquivo sobe sem espaço', envios(gravacoes).slice(antes)[0].url.endsWith('/Foto_do_carro.png'), envios(gravacoes).slice(antes)[0].url);
    const g = gravados(gravacoes);
    const corpo = g.length ? JSON.parse(g[0].corpo) : null;
    const lista = corpo && (Array.isArray(corpo) ? corpo[0] : corpo).anexos;
    confere('o compromisso é gravado uma vez, com os dois anexos na pasta privada', g.length === 1 && lista && lista.length === 2 && lista.every(a => a.arquivo.startsWith('privado:agenda/')) && lista[0].nome === 'Foto do carro.png', g.length ? g[0].corpo : 'sem gravação');

    // editar: tirar um anexo
    await clicar(page, '.acn-cal-lateral .acn-cal-item', 'Editar'); await espera(800);
    confere('na edição aparecem os anexos já guardados', await page.evaluate(() => document.querySelectorAll('.acn-agan-escolhidos li').length === 2));
    await page.click('.acn-cal-lateral [aria-label="Tirar passeio.mp4"]'); await espera(300);
    const n = gravados(gravacoes).length;
    await clicar(page, '.acn-cal-lateral .acn-quadro', 'Salvar'); await espera(1500);
    const p = gravados(gravacoes)[n];
    const depois = p && JSON.parse(p.corpo).anexos;
    confere('tirar um anexo grava só o que ficou', p && p.metodo === 'PATCH' && depois.length === 1 && depois[0].nome === 'frente.png', p ? p.corpo : 'sem gravação');
    await page.screenshot({ path: path.join(fotos, `agenda_calendario_${largura}.png`) });
    confere('nenhuma falha de página', t.falhasDePagina.length === 0, t.falhasDePagina.join(' | '));
  } finally { await browser.close(); }
}

async function widget() {
  console.log('Agenda do topo do SAC');
  const t = await abrir({ largura: 1300, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/sac', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await espera(1500); if (!await page.evaluate(() => document.querySelector('.acn-vag-card')?.getBoundingClientRect().height)) await clicar(page, '.acn-main', 'Agenda');   // no Quadro do SAC a agenda fica atrás do botão (visual novo, etapa 23)
    await page.waitForSelector('.acn-vag-card', { timeout: 30000 }); await espera(1500);
    confere('o cartão da agenda mostra a foto e o vídeo', await page.evaluate(() => !!document.querySelector('.acn-vag-card .acn-agan-mini img') && !!document.querySelector('.acn-vag-card .acn-agan-ficha')));
    await clicar(page, '.acn-vag', 'Novo'); await espera(600);
    const campo = await page.$('.acn-vag-form input[type=file]');
    confere('o formulário da agenda do topo tem o campo', !!campo);
    await campo.uploadFile(FOTO); await espera(500);
    await page.type('.acn-vag-form input.acn-input', 'ZZTESTE topo');
    await page.$eval('.acn-vag-form input[type=datetime-local]', (e) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, '2027-01-07T09:00'); e.dispatchEvent(new Event('input', { bubbles: true })); });
    await (await page.$('.acn-vag')).screenshot({ path: path.join(fotos, 'agenda_topo.png') });
    await clicar(page, '.acn-vag-form', 'Salvar'); await espera(2000);
    const g = gravados(gravacoes);
    confere('grava o compromisso com o anexo', envios(gravacoes).length === 1 && g.length === 1 && JSON.parse(g[0].corpo)[0].anexos.length === 1, g.length ? g[0].corpo : 'sem gravação');
    confere('nenhuma falha de página', t.falhasDePagina.length === 0, t.falhasDePagina.join(' | '));
  } finally { await browser.close(); }
}

(async () => {
  try {
    await calendario(1300, false);
    await calendario(390, true);
    await widget();
  } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
