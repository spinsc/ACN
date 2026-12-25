// A fila do Almoxarifado por prazo (Onda 1, 14/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada. Espera um ciclo de 1 minuto.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_fila_por_prazo.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null, responsavel_almox: null,
  status_bom: 'BOM Liberado', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [], kit_conferencia: null, data_chegada_pcp: '2026-12-01T12:00:00Z', saida_conjunta_id: null, saida_conjunta_pronta_em: null, pausa_comercial_em: null };
const op = (n, extra) => ({ ...base, id: uuid(900 + n), opl: `A97${70 + n}.2612`, opl_norm: `a97${70 + n}.2612`, cliente_nome: `ZZCLIENTE ${n}`, data_entrada: dia(-20), data_liberacao_pcp: null, data_liberacao_almox: null, data_prevista_entrega: dia(30), ...extra });
const ATRASADA = op(1, { data_prevista_entrega: dia(-17), data_liberacao_almox: dia(-2) + 'T12:00:00Z' });
const HOJE = op(2, { data_prevista_entrega: dia(0), data_liberacao_pcp: dia(-9) + 'T12:00:00Z', obs_almox: 'ZZ observacao do kit', responsavel_almox: 'ZZ PESSOA' });
const FUTURA = op(3, { data_prevista_entrega: dia(40), data_entrada: dia(-30), bom_itens: [{ item_id: uuid(811), nome: 'ZZ SIRENE', codigo: 'ZZ1', unidade: 'UN', quantidade: 1 }, { item_id: uuid(812), nome: 'ZZ SINALIZADOR', codigo: 'ZZ2', unidade: 'UN', quantidade: 2 }] });
const PAUSADA = op(4, { data_prevista_entrega: dia(-60), pausa_comercial_em: dia(-5) + 'T12:00:00Z' });
const NOVA = op(5, { data_prevista_entrega: dia(-40) });
const PENDENCIA = { id: uuid(960), setor: 'Chicotes', titulo: 'ZZ CHICOTE PRINCIPAL', status: 'Pendente', vinculo_id: HOJE.id, vinculos: [], data_fim: null, atualizado_em: null };

const estado = { linhas: [ATRASADA, HOJE, FUTURA, PAUSADA] };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/demandas_avulsas\?/.test(url) && /setor=in\./.test(url) && !/estoque_creditado/.test(url)) return { body: [PENDENCIA] };
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(url)) return { body: [] };
    const um = url.match(/[?&]id=eq\.([^&]+)/);
    if (um) { const achou = estado.linhas.find(l => l.id === um[1]); return { body: obj ? achou || null : achou ? [achou] : [] }; }
    if (/status_geral=in\./.test(url) && /select=\*/.test(url)) return { body: estado.linhas };
    return { body: obj ? null : [] };
  }
  return null;
};
const escritaSimulada = (url, metodo) => (/\/rest\/v1\//.test(url) ? { status: metodo === 'POST' ? 201 : 200, body: [] } : null);
const fila = (page) => page.evaluate(() => [...document.querySelectorAll('table tbody tr')].filter(tr => /A977\d\.2612/.test(tr.innerText) && tr.getClientRects().length).map(tr => tr.innerText.replace(/\s+/g, ' ')));
const ordem = async (page) => (await fila(page)).map(t => t.match(/A977(\d)\.2612/)[1]).join('');
const chip = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.acn-alm-filtros button')].find(x => x.innerText.trim().toUpperCase().startsWith(t.toUpperCase())); if (!b) return false; b.click(); return true; }, texto);
const chips = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-alm-filtros button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
const naLinha = (page, n) => page.evaluate((o) => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes(o) && x.getClientRects().length); return tr && { botoes: [...tr.querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), texto: tr.innerText.replace(/\s+/g, ' '), porque: tr.querySelector('.acn-alm-porque')?.innerText || '' }; }, `A977${n}.2612`);

async function computador() {
  console.log('1) No computador');
  estado.linhas = [ATRASADA, HOJE, FUTURA, PAUSADA];
  const t = await abrir({ largura: 1366, altura: 768, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    confere('ordem por prazo: atrasada, vence hoje, futura e a pausada no fim', await ordem(page) === '1234', await ordem(page));
    const cab = await page.evaluate(() => [...document.querySelector('table thead tr').children].map(c => c.innerText.trim()).join('|'));
    // a primeira coluna, sem título, é a de marcar para imprimir (5.10, 16/12/2026)
    confere('as colunas novas, sem Data, Status Kit, Obs. e Responsável', /^\|Prazo\|Na fila há\|OP e cliente\|Veículo\|Qtd\|Tipo Projeto\|BOM\|Ações/i.test(cab), cab);
    let a = await naLinha(page, 1), h = await naLinha(page, 2), f = await naLinha(page, 3);
    confere('a atrasada diz há quantos dias e mostra o cliente; a espera conta da entrada desta vez', /atrasada 17 dias/i.test(a.texto) && /ZZCLIENTE 1/.test(a.texto) && / 2 dias /.test(a.texto), a.texto);
    confere('vence hoje, observação e responsável aparecem porque estão preenchidos', /vence hoje/i.test(h.texto) && /ZZ observacao do kit/.test(h.texto) && /Responsável: ZZ PESSOA/.test(h.texto) && / 9 dias /.test(h.texto), h.texto);
    confere('sem data do PCP, a espera conta da entrada da OP', / 30 dias /.test(f.texto), f.texto);
    confere('a linha tem uma ação e o menu', f.botoes.filter(b => !/A977|Copiar|Pausar/i.test(b)).join(',').startsWith('Kiting 100%') && f.botoes.some(b => /Mais ações da OP/.test(b)) && !f.botoes.some(b => /FALTA|DEVOLVER|PENDENCIA/i.test(b)), f.botoes);
    confere('o botão desligado diz o motivo na própria linha', /FALTA CHEGAR/.test(h.porque) && /ZZ CHICOTE PRINCIPAL/.test(h.porque) && h.botoes.some(b => /Kiting 100% \(1 p\/ chegar\)/.test(b)), h);
    await page.screenshot({ path: path.join(FOTOS, 'fila_computador.png') });
    await page.evaluate(() => [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes('A9773')).querySelector('button[aria-label^="Mais ações"]').click()); await espera(300);
    const itensMenu = await page.evaluate(() => [...document.querySelectorAll('.acn-menu-item')].map(x => x.innerText.trim()));
    confere('o menu tem falta, pendência, motivo da espera, devolver, imprimir e detalhes', itensMenu.join('|') === 'Falta material|Liberar com pendência|Motivo da espera|Devolver|Imprimir lista|Imprimir etiqueta da caixa|Ver detalhes', itensMenu);
    await page.keyboard.press('Escape'); await espera(300);

    const c = await chips(page);
    confere('os filtros mostram quantas OPs cada um tem', c.some(x => /^Todas 4$/i.test(x)) && c.some(x => /^Posso fechar agora 2$/i.test(x)) && c.some(x => /^Esperando material 1$/i.test(x)) && c.some(x => /^Com falta 0$/i.test(x)), c);
    await chip(page, 'Esperando'); await espera(500);
    confere('esperando material mostra só a que espera, e o filtro vai para o endereço', await ordem(page) === '2' && /fila=esperando/.test(page.url()), { o: await ordem(page), u: page.url() });
    await chip(page, 'Com falta'); await espera(500);
    confere('filtro sem nada diz isso e oferece voltar', await page.evaluate(() => /Nenhuma OP neste filtro/.test(document.body.innerText) && /Mostrar todas/i.test(document.body.innerText)));
    await chip(page, 'Todas'); await espera(500);
    await chip(page, 'Mais antigas'); await espera(500);
    confere('mais antigas: quem espera há mais tempo primeiro, pausada no fim', await ordem(page) === '3214' && /ordem=antigas/.test(page.url()), { o: await ordem(page), u: page.url() });
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    confere('o F5 mantém a ordem escolhida', await ordem(page) === '3214', await ordem(page));
    await chip(page, 'Por prazo'); await espera(500);

    // lista sem pulo: chega uma OP nova no ciclo de 1 minuto
    estado.linhas = [ATRASADA, HOJE, FUTURA, PAUSADA, NOVA];
    await espera(63000);
    const antes = await ordem(page), faixa = await page.evaluate(() => (document.body.innerText.match(/Chegou 1 OP nova na fila \([^)]+\)/) || [''])[0]);
    confere('a OP nova é avisada e a lista não mexe', antes === '1234' && /A9775/.test(faixa), { antes, faixa });
    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /Atualizar a lista/i.test(b.innerText)).click()); await espera(600);
    confere('ao clicar ela entra no lugar do prazo dela', await ordem(page) === '51234' && !await page.evaluate(() => /Chegou 1 OP nova/.test(document.body.innerText)), await ordem(page));

    // leitor de código de barras na conferência do kit
    await page.evaluate(() => [...[...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes('A9773')).querySelectorAll('button')].find(b => /KITING 100%/i.test(b.innerText)).click());
    await page.waitForSelector('.acn-alm-kiting .acn-opit-serial', { timeout: 20000 }); await espera(1500);
    const foco = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName);
    const primeiroVisivel = await page.evaluate(() => { const c = document.querySelector('.acn-alm-kiting input[data-enter="serial"]'); const r = c.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === c; });
    if (primeiroVisivel) confere('o cursor já vem no primeiro serial à vista', /Serial de ZZ SIRENE/.test(await foco()), await foco());
    else { console.log('  (o primeiro serial abre fora da vista neste tamanho)'); await page.click('.acn-alm-kiting input[data-enter="serial"]'); }
    await page.keyboard.type('ZZ111'); await page.keyboard.press('Enter'); await espera(300);
    confere('Enter leva ao serial seguinte', /Serial de ZZ SINALIZADOR/.test(await foco()), await foco());
    await page.keyboard.type('zz111'); await espera(400);
    const rep = await page.evaluate(() => [...document.querySelectorAll('.acn-alm-kiting .acn-serial-repetido')].map(x => x.innerText));
    confere('serial repetido aparece em vermelho na hora, nas duas linhas', rep.length === 2 && /ZZ111/i.test(rep[0]), rep);
    await page.screenshot({ path: path.join(FOTOS, 'kit_serial.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
    confere('nada foi gravado', !t.gravacoes.some(g => /\/rest\/v1\/(oples|logs_movimentacao_opl|estoque)/.test(g.url)), t.gravacoes.map(g => g.url.slice(-60)));
  } finally { await browser.close(); }
}

async function esperandoOGrupo() {
  console.log('2) Embalada, esperando a saída conjunta');
  estado.linhas = [op(6, { fluxo_entrega: 'envio_material', status_almox: 'Kit OK', frete_responsavel: 'FOB', saida_conjunta_id: uuid(970), saida_conjunta_pronta_em: dia(-1) + 'T12:00:00Z' })];
  const t = await abrir({ largura: 1366, altura: 768, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    const l = await naLinha(page, 6);
    confere('não oferece kit nem embalar de novo', !!l && /Embalada, espera o grupo/.test(l.texto) && !l.botoes.some(b => /KITING|EMBALAR/i.test(b)), l);
    await page.evaluate(() => document.querySelector('tbody button[aria-label^="Mais ações"]').click()); await espera(300);
    const itens = await page.evaluate(() => [...document.querySelectorAll('.acn-menu-item')].map(x => x.innerText.trim()));
    confere('o menu só tem motivo da espera, devolver, etiqueta e detalhes', itens.join('|') === 'Motivo da espera|Devolver|Imprimir etiqueta da caixa|Ver detalhes', itens);
  } finally { await browser.close(); }
}

(async () => {
  await computador();
  await esperandoOGrupo();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
