// Testa o Almoxarifado e o Telecom › Separação e envio no visual novo (etapa 4). Dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_almoxarifado.cjs      SO=iguais|acoes|lote|conferir|fechei|telecom|falha|vazio|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./almoxarifado_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 900) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const T = '.acn-almx ', ITEM = T + '.acn-vn-item-abrir', DET = T + '.acn-vn-detalhe ', VISAO = T + '.acn-vn-visao button', ABA = T + '.acn-vn-abas [role=tab]', MENU = '[role=menuitem]', LINHA = T + '.acn-alm-tabela tbody tr', J = n => `[role=dialog][aria-label="${n}"] `;
const ESCRITA = (u, m, corpo, cab) => { const x = { id: (u.match(/[?&]id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
async function abrirEm(rota, o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDoAlmox: 'lista', simular: dados.simular, escritaSimulada: ESCRITA, ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(`${ITEM}, ${LINHA}, ${T}.acn-empty, ${T}.acn-pcp-bloco`, { timeout: 40000 }); await espera(2200);
  // o aviso de pendência sanada (uma, inventada) cobre a tela até a pessoa clicar em Entendi
  const aviso = await p.evaluate(() => { const j = document.querySelector('[role=alertdialog]'); if (!j) return ''; const x = j.innerText; [...j.querySelectorAll('button')].pop().click(); return x; }); await espera(400);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(700); }
  return { ...t, p, aviso };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().includes(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); Object.getOwnPropertyDescriptor(i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); }, s, v);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'alm-' + n + '.png') }) : null);
const menuDe = async (p, raiz) => { await clicar(p, raiz + '[aria-label^="Mais ações d"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(200); return l; };
const item = async (p, raiz, r) => { await clicar(p, raiz + '[aria-label^="Mais ações d"]', '', 250); await clicar(p, MENU, r, 900); };
const semErro = t => confere('sem erro de página', !t.falhasDePagina.filter(x => !/SecurityError.*localStorage/.test(x)).length, t.falhasDePagina);
const gravou = (t, m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo || 'null') }));
/** marca a linha da Tabela de uma OP e devolve o seletor dela */
const marcarLinha = async (p, opl) => { await p.evaluate((s, q) => { document.querySelectorAll('[data-n=x]').forEach(e => { delete e.dataset.n; }); const e = [...document.querySelectorAll(s)].find(x => x.innerText.includes(q)); if (e) e.dataset.n = 'x'; }, LINHA, opl); return LINHA + '[data-n=x] '; };
const principal = async (p, raiz) => (await textos(p, raiz + '.acn-b-primario')).join('|');
const ligado = (p, raiz) => p.evaluate(s => { const b = document.querySelector(s); return b ? !b.disabled : null; }, raiz + '.acn-b-primario');
const selos = async (p, raiz) => (await textos(p, raiz + ':is(.acn-selo, .acn-alm-obs)')).map(x => x.toLowerCase()).sort();

const ESPERADO = { 'A901': 'Kiting 100%', 'A902': 'Kiting 100% (1 p/ chegar)', 'A903': 'Embalar e enviar', 'A904': 'Embalar e enviar', 'A905': 'Kiting 100%', 'A906': 'Kiting 100%', 'A908': 'Kiting 100% (1 p/ chegar)', 'A909': 'Kiting 100%' };
/** As duas visões oferecem o mesmo botão, o mesmo menu e os mesmos selos em cada OP. */
async function iguais() {
  const t = await abrirEm('/almoxarifado'), { p } = t; const daLista = {};
  try {
    confere('o aviso de pendência sanada, e o Entendi grava', /A pendência da OP A908\.2612 foi sanada/.test(t.aviso) && t.gravacoes.some(g => /almox_avisos_pendencia_sanada_vistos/.test(g.url)) && !(await p.$('[role=alertdialog]')), t.aviso);
    await foto(p, 'lista'); confere('cinco abas na moldura nova', (await textos(p, ABA)).map(x => x.replace(/ [\d!]+$/, '')).join('|') === 'Fila|A conferir|Estoque|Demandas|Histórico', await textos(p, ABA));
    confere('por prazo: a atrasada primeiro, a pausada no fim', /A901/.test((await textos(p, ITEM))[0]) && /A906/.test((await textos(p, ITEM)).pop()), await textos(p, ITEM));
    confere('a linha diz como está', /A901.*Atrasada 3 dias.*separando: 2 de 4 itens.*recado do PCP/.test(await texto(p, ITEM)) && /A902.*Vence hoje.*esperando material.*falta chegar/.test(await texto(p, ITEM)) && /A909.*Sem prazo.*aguarda a lista do PCP/.test(await texto(p, ITEM)) && /Lote de 3 · 2 a separar · 1 com falta/.test(await texto(p, ITEM)), await textos(p, ITEM));
    confere('os números do dia', /Na fila 12/.test(await texto(p, '[data-painel=hoje]')) && /Atrasadas 2/.test(await texto(p, '[data-painel=hoje]')) && /Kit fecha em 4 h/.test(await texto(p, '[data-painel=hoje]')), await texto(p, '[data-painel=hoje]'));
    for (const [c, b] of Object.entries(ESPERADO)) { await clicar(p, ITEM, c, 350); const x = { b: await principal(p, DET), l: await ligado(p, DET), m: await menuDe(p, DET), s: await selos(p, DET + '[data-teste=situacao] ') }; daLista[c] = x; confere('detalhe, próximo passo: ' + c, x.b === b, x.b); }
    await clicar(p, ITEM, 'A901'); await foto(p, 'detalhe'); const d = await texto(p, DET.trim());
    confere('detalhe: recado, dados, separação e itens vendidos', /Recado do PCP: Separar os dois carros/.test(d) && /Na fila há 3 dias/i.test(d) && /Separação · 1 de 4 itens/i.test(d) && /12,5 M/.test(d) && /Em parte/.test(d) && /Itens vendidos · 1 item/i.test(d), d);
    confere('detalhe: falta material e imprimir lista à vista', (await textos(p, DET + '.acn-vn-acoes .acn-b')).join('|').startsWith('Kiting 100%|Falta material|Imprimir lista'), await textos(p, DET + '.acn-vn-acoes .acn-b'));
    confere('estoque não cobre a barra', /não cobre/i.test(await texto(p, DET + '[data-teste=sinal-estoque]')));
    await clicar(p, ITEM, 'A902'); confere('por que o botão está desligado, escrito', /Chicote principal/.test(await texto(p, DET + '.acn-vn-faixa')) && daLista.A902.l === false, await texto(p, DET + '.acn-vn-faixa'));
    await clicar(p, DET + 'h1 button', '', 1500); confere('o número abre a OP inteira', /A902\.2612/.test(await texto(p, '.modal-overlay h1, .acn-opl-overlay h1, [role=dialog] h1'))); await clicar(p, '[role=dialog] button', 'Fechar', 600);
    await p.type('input[data-busca-fila]', 'exemplo 5'); await espera(400); confere('a busca filtra e o detalhe fica', (await textos(p, ITEM)).length === 1 && /A902/.test(await texto(p, DET + 'h1'))); await clicar(p, T + '[aria-label="Limpar a busca"]');
    await clicar(p, VISAO, 'Tabela', 700); await foto(p, 'tabela');
    confere('as colunas de sempre', (await p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.textContent.trim()).join('|'), T + '.acn-alm-tabela thead th')) === '|Prazo|Na fila há|OP e cliente|Veículo|Qtd|Tipo Projeto|BOM|Ações');
    for (const c of Object.keys(ESPERADO)) {
      const r = await marcarLinha(p, c), x = { b: await principal(p, r), l: await ligado(p, r), m: await menuDe(p, r), s: (await selos(p, r)).filter(s => !/^atrasad|^vence|recado do pcp|^pausada/.test(s)) }, y = { ...daLista[c], s: daLista[c].s };
      confere('Tabela e Lista iguais: ' + c, JSON.stringify(x) === JSON.stringify(y), { tabela: x, lista: y });
    }
    confere('a visão vai ao endereço e fica lembrada', /visao=tabela/.test(await p.evaluate(() => location.hash)) && await p.evaluate(() => localStorage.getItem('acn_almox_visao')) === 'tabela'); semErro(t);
  } finally { await t.browser.close(); }
}
async function acoes() {
  const t = await abrirEm('/almoxarifado'), { p } = t; const ops = () => gravou(t, 'PATCH', /\/oples\?/);
  try {
    await clicar(p, ITEM, 'A901'); await clicar(p, DET + '.acn-vn-acoes button', 'Falta material', 700); await foto(p, 'falta'); confere('falta: só o que ainda falta separar', (await textos(p, '[data-teste=lista-da-falta] tbody tr')).length === 3, await textos(p, '[data-teste=lista-da-falta] tbody tr'));
    await clicar(p, J('Apontar falta de material') + 'tbody input[type=checkbox]', ''); await por(p, '#alm-falta', 'prova do teste'); await clicar(p, J('Apontar falta de material') + 'button', 'Confirmar falta', 1800); confere('a falta grava na OP', /prova do teste/.test(ops()[0]?.corpo.obs_almox || '') && ops()[0]?.corpo.status_almox === 'Falta de Material' && /status_geral=eq\./.test(ops()[0].url), ops()[0]);
    await clicar(p, ITEM, 'A903'); await item(p, DET, 'Motivo da espera'); await foto(p, 'motivo'); await p.select('#alm-motivo', 'pcp'); await clicar(p, J('Motivo da espera') + 'button', 'Salvar motivo', 1800); confere('o motivo grava', ops()[1]?.corpo.almox_motivo_espera === 'pcp', ops()[1]);
    await clicar(p, ITEM, 'A901'); await clicar(p, DET + '.acn-vn-acoes button', 'Kiting 100%', 2000); confere('o kiting abre a janela do kit', !!(await p.$('.acn-alm-kiting, [role=dialog][aria-label*="iting"]')), await textos(p, '[role=dialog]')); await clicar(p, '[role=dialog] button', 'Cancelar', 700);
    await clicar(p, ITEM, 'A903'); await clicar(p, DET + '.acn-vn-acoes button', 'Embalar e enviar', 2000); confere('embalar abre a janela de embalar', !!(await p.$(J('Embalar e enviar').trim()))); await clicar(p, J('Embalar e enviar') + 'button', 'Cancelar', 700);
    await clicar(p, ITEM, 'A905'); await item(p, DET, 'Devolver'); confere('devolver abre a janela', /Devolver/.test(await texto(p, '[role=dialog]'))); await clicar(p, '[role=dialog] button', 'Cancelar', 700);
    await clicar(p, T + '.acn-alm-marcar-todas input', '', 400); confere('marcar todas mostra a barra', /12 OPs marcadas/.test(await texto(p, '[data-teste=barra-marcadas]')), await texto(p, '[data-teste=barra-marcadas]')); await foto(p, 'marcadas'); await clicar(p, '[data-teste=barra-marcadas] button', 'Limpar'); confere('limpar tira a barra', !(await p.$('[data-teste=barra-marcadas]')));
    await clicar(p, T + '.acn-pcp-topo button', 'Solicitar serviço de terceiro', 2500); confere('abre o pedido de serviço de terceiro', !!(await p.$('.modal-overlay'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function lote() {
  const t = await abrirEm('/almoxarifado'), { p } = t; const ops = () => gravou(t, 'PATCH', /\/oples\?/);
  try {
    await clicar(p, ITEM, 'A907'); await foto(p, 'lote'); const naLista = { b: await principal(p, DET), m: await menuDe(p, DET) }; confere('o lote: seriais em lote e o menu dele', naLista.b === 'Importar seriais em lote (3)' && naLista.m.join('|') === 'Falta material em lote|Com pendência em lote|Motivo da espera do lote', naLista);
    await clicar(p, DET + '[data-teste=unidades-do-lote] button', 'A907.2612/02'); confere('a unidade abre ao lado, na lista também, com a volta', /A907\.2612\/02/.test(await texto(p, DET + 'h1')) && (await textos(p, ITEM)).filter(x => /A907\.2612\//.test(x)).length === 3 && (await textos(p, DET + 'button')).includes('Ver o lote'));
    await clicar(p, T + '[aria-label^="Ocultar as unidades"]', ''); confere('recolher leva ao lote', (await textos(p, ITEM)).filter(x => /A907\.2612\//.test(x)).length === 0 && !!(await p.$(DET + '[data-teste=detalhe-lote]')));
    await p.type('input[data-busca-fila]', 'exemplo 5'); await espera(400); await clicar(p, DET + '[data-teste=unidades-do-lote] button', 'A907.2612/01', 700); confere('com a busca escondendo o lote, a unidade abre mesmo assim', /A907\.2612\/01/.test(await texto(p, DET + 'h1')) && (await textos(p, ITEM)).length > 9, await texto(p, DET.trim())); await clicar(p, DET + 'button', 'Ver o lote');
    await item(p, DET, 'Falta material em lote'); await foto(p, 'lote-falta'); await por(p, '#alm-lote-obs', 'falta de prova'); await clicar(p, J('Ação em lote') + 'button', 'Confirmar em lote', 2500); confere('falta em lote grava só em quem ainda não estava assim', ops().length === 2 && ops().every(g => g.corpo.status_almox === 'Falta de Material' && g.corpo.obs_almox === 'falta de prova'), ops());
    await clicar(p, VISAO, 'Tabela', 700); const r = await marcarLinha(p, 'Lote — 3 unidades'); confere('Tabela e Lista iguais no lote', await principal(p, r) === naLista.b && JSON.stringify(await menuDe(p, r)) === JSON.stringify(naLista.m)); await clicar(p, r + 'button', 'Ocultar unidades'); confere('a Tabela fecha as unidades', !(await textos(p, LINHA)).some(x => /A907\.2612\//.test(x))); await clicar(p, r + 'button', 'Ver 3 unidades'); confere('a Tabela abre as unidades', (await textos(p, LINHA)).filter(x => /A907\.2612\//.test(x)).length === 3);
    await clicar(p, r + 'button', 'Importar seriais em lote', 1500); await foto(p, 'lote-seriais'); confere('a janela dos seriais abre', !!(await p.$('[role=dialog]')), await textos(p, '[role=dialog]')); semErro(t);
  } finally { await t.browser.close(); }
}
async function conferir() {
  const t = await abrirEm('/almoxarifado/conferir'), { p } = t; const C = T + '.acn-alm-conferir ';
  try {
    await foto(p, 'conferir'); const c = await texto(p, C.trim()); confere('o que espera conferência', /Material de pendência aguardando recebimento \(1\)/.test(c) && /Fabricação pronta para conferir \(1\)/.test(c) && /produziu 4 un · pedido 5/.test(c) && /Material de OP cancelada ou devolvida \(1\)/.test(c), c);
    confere('o recebimento da pendência tem o botão', (await textos(p, C + 'button')).some(x => /material recebido/i.test(x)), await textos(p, C + 'button'));
    await clicar(p, C + 'h2 button', 'Fabricação pronta'); confere('o título recolhe o assunto', !/produziu 4/.test(await texto(p, C.trim()))); await clicar(p, C + 'h2 button', 'Fabricação pronta');
    await clicar(p, C + 'button', 'Conferir e dar entrada', 900); await foto(p, 'entrada'); confere('dar entrada: vem com o produzido', await p.$eval('#est-pf-chegou', e => e.value) === '4'); await clicar(p, J('Dar entrada no estoque') + 'button', 'Cancelar');
    await clicar(p, C + 'button', 'Conferir o que voltou', 900); await foto(p, 'sobra'); confere('sobra: as três respostas', (await textos(p, '[role=dialog] .acn-modal-rodape button')).join('|') === 'Devolver ao estoque|Nada voltou|Cancelar', await textos(p, '[role=dialog] .acn-modal-rodape button')); await clicar(p, '[role=dialog] button', 'Cancelar');
    for (const [a, x] of [['Demandas', /Demandas/], ['Histórico', /Hist|Moviment/], ['Estoque', /Estoque/]]) { await clicar(p, ABA, a, 1800); await foto(p, 'aba-' + a.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')); confere('aba ' + a, x.test(await texto(p, T + '.acn-vn-conteudo'))); }
    await clicar(p, ABA, 'Fila'); confere('de volta à fila', (await textos(p, ITEM)).length === 10); semErro(t);
  } finally { await t.browser.close(); }
}
async function fechei() {
  const t = await abrirEm('/almoxarifado?visao=fechados'), { p } = t; const F = T + '[data-teste=kits-fechados] ';
  try { await foto(p, 'fechei'); confere('já fechei: lê e mostra o kit', /A995\.2612/.test(await texto(p, F + 'table')) && /Reabrir meu kit/.test(await texto(p, F + 'table')), await texto(p, F.trim())); await clicar(p, F + 'button', 'Mostrar todos'); confere('mostra os antigos', /Só os últimos/.test(await texto(p, F.trim()))); semErro(t); } finally { await t.browser.close(); }
}
async function telecom() {
  const t = await abrirEm('/telecom/separacao'), { p } = t;
  try {
    await foto(p, 'telecom'); confere('a fila do Telecom em lista, sem as abas do Almoxarifado', (await textos(p, ITEM)).length === 2 && !(await textos(p, ABA)).length, await textos(p, ITEM));
    await clicar(p, ITEM, 'A931'); await foto(p, 'telecom-detalhe'); confere('rádio em envio: embalar', await principal(p, DET) === 'Embalar e enviar'); confere('sem imprimir da fila nem marcar', !(await p.$(T + '.acn-alm-marcar')) && !(await menuDe(p, DET)).some(x => /Imprimir/.test(x)));
    await clicar(p, ITEM, 'A932'); confere('rádio sem veículo: separar e liberar', await principal(p, DET) === 'Separar e liberar' && /não passa pelo PCP/.test(await texto(p, DET.trim())));
    await clicar(p, VISAO, 'Já fechei', 1500); confere('a parte já embalada espera o Almoxarifado', /Minha parte já embalada — aguardando o Almoxarifado \(1\)/.test(await texto(p, '[data-teste=aguardando-outro-setor]')) && /2 volume\(s\), 7 kg/.test(await texto(p, '[data-teste=aguardando-outro-setor]')), await texto(p, T.trim())); await foto(p, 'telecom-fechei');
    await clicar(p, VISAO, 'Tabela', 700); await foto(p, 'telecom-tabela'); confere('a Tabela tem os dois blocos embaixo', (await textos(p, LINHA)).length === 2 && !!(await p.$('[data-teste=aguardando-outro-setor]')) && /Reabrir um kit/.test(await texto(p, '[data-teste=kits-fechados]'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function sanadas() {   // Telecom com várias pendências sanadas: o bloco não espreme a fila
  const lista = [1, 2, 3, 4, 5].map(k => ({ ...dados.RADIO[0], id: dados.RADIO[0].id.replace(/..$/, '6' + k), opl: `A96${k}.2612`, status_geral: 'Em Producao', status_almox: 'Liberado com Pendencia', obs_almox: 'PCP: pendência sanada: peça entregue' }));
  const t = await abrirEm('/telecom/separacao', { simular: dados.simularCom(undefined, u => (/obs_almox=like\./.test(u) ? { body: lista } : null)) }), { p } = t;
  try { await foto(p, 'telecom-sanadas'); confere('sanadas no alto e a fila com altura para trabalhar', /fechar o kit \(5\)/.test(await texto(p, T + '.acn-alm-conferir')) && await p.$eval(T + '.acn-vn-ld', e => e.getBoundingClientRect().height > 280), await texto(p, T + '.acn-alm-conferir')); semErro(t); } finally { await t.browser.close(); }
}
async function falha() {
  const t = await abrirEm('/almoxarifado', { simular: dados.simularCom(undefined, u => (/\/oples\?/.test(u) && /status_geral=in\./.test(u) && /select=\*/.test(u) && !/status_almox=in/.test(u) ? { status: 500, body: { message: 'leitura de prova recusada' } } : null)) }), { p } = t;
  try { await foto(p, 'falha'); confere('diz que não leu, nunca que não há', /Não foi possível ler as OPs/.test(await texto(p, T + '.acn-pcp-faixas')) && !/Nenhuma OP aguardando/.test(await texto(p, T.trim())), await texto(p, T.trim())); } finally { await t.browser.close(); }
}
async function vazio() {
  const t = await abrirEm('/almoxarifado', { simular: dados.simularCom([]) }), { p } = t;
  try { await foto(p, 'vazio'); confere('fila vazia', /Nenhuma OP aguardando Almoxarifado/.test(await texto(p, T.trim()))); semErro(t); } finally { await t.browser.close(); }
}
/** A OP que muda de etapa com o detalhe aberto fica à vista, sem botão que grave. */
async function mudou() {
  const fila = dados.OPS.map(o => ({ ...o })); const t = await abrirEm('/almoxarifado', { simular: (u, r) => dados.simularCom(fila)(u, r) }), { p } = t;
  try { await clicar(p, ITEM, 'A903'); fila.splice(2, 1); await clicar(p, ITEM, 'A905'); await clicar(p, ITEM, 'A903'); await item(p, DET, 'Motivo da espera'); await p.select('#alm-motivo', 'lote'); await clicar(p, J('Motivo da espera') + 'button', 'Salvar motivo', 2500);
    confere('saiu da fila: avisa e fica sem botão', /saiu da fila/.test(await texto(p, DET.trim())) && !(await principal(p, DET)) && !(await p.$(DET + '[aria-label^="Mais ações da OP"]')), await texto(p, DET.trim())); semErro(t); } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 640, toque: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/almoxarifado', o), { p } = t, estreito = o.largura < 900;
  const mede = async (parte, raiz = T.trim()) => { await foto(p, nome + '-' + parte); const r = await medir(p, raiz); confere(nome + ': ' + parte + ' sem problema de leitura ou corte', !r.length, r.slice(0, 8)); };
  const voltar = async () => { if (estreito) await clicar(p, T + '.acn-vn-voltar', ''); };
  try {
    await mede('lista'); await clicar(p, ITEM, 'A901'); await mede('detalhe'); await clicar(p, DET + '.acn-vn-acoes button', 'Falta material', 700); await mede('falta', '[aria-label="Apontar falta de material"]'); await clicar(p, J('Apontar falta de material') + 'button', 'Cancelar'); await voltar();
    await clicar(p, ITEM, 'A905'); await mede('detalhe-falta'); await item(p, DET, 'Motivo da espera'); await mede('motivo', '[aria-label="Motivo da espera"]'); await clicar(p, J('Motivo da espera') + 'button', 'Cancelar'); await voltar();
    await clicar(p, ITEM, 'A907'); await mede('lote'); await voltar(); await clicar(p, T + '.acn-alm-marcar-todas input', '', 400); await mede('marcadas'); await clicar(p, '[data-teste=barra-marcadas] button', 'Limpar');
    await clicar(p, VISAO, 'Tabela', 900); await mede('tabela'); await clicar(p, VISAO, 'Já fechei', 1500); await mede('fechei'); await clicar(p, ABA, 'A conferir', 900); await mede('conferir'); await clicar(p, T + '.acn-alm-conferir button', 'Conferir o que voltou', 900); await mede('sobra', '[role=dialog]');
    confere(nome + ': a página não rola para o lado', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { iguais, acoes, lote, conferir, fechei, telecom, sanadas, falha, vazio, mudou, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: Number(process.env.JUNTOS) || 3 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
