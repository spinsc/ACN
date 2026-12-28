// O cursor volta ao campo depois de uma pergunta do sistema (28/12/2026, src/VoltaDoCursor.ts): em cada cena responde a pergunta com o mouse e o teclado de verdade
// e digita UMA letra; ela tem de cair no lugar em que a pessoa parou. Dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_volta_do_cursor.cjs      SO=pecas|regras|card|atras|lista|novo|licit|paineis|excluir|toque   (as cenas são independentes: rode duas ou três ao mesmo tempo)
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const COM = require('./comercial_dados_inventados.cjs'), LIC = require('./licitacoes_dados_inventados.cjs'), FP = require('./formacao_dados_inventados.cjs'), PAI = require('./paineis_dados_inventados.cjs');
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 400) : '')); };

const PERGUNTA = '.acn-dialogo';
/** Clica com o mouse de verdade (aperta e solta), no meio do primeiro elemento à vista cujo texto ou nome começa com `texto`. */
async function mouse(p, seletor, texto = '', ms = 350) {
  const c = await p.evaluate((s, t) => {
    const e = [...document.querySelectorAll(s)].filter(x => x.getClientRects().length).find(x => !t || (x.innerText.trim() || x.getAttribute('aria-label') || '').startsWith(t));
    if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];
  }, seletor, texto);
  if (!c) throw new Error(`não achei ${seletor} ${texto}`);
  await p.mouse.click(c[0], c[1]); await espera(ms);
}
const perguntou = p => p.waitForSelector(PERGUNTA, { timeout: 4000 }).then(() => espera(120)).then(() => true, () => false);
/** `como`: ficar (o botão secundário), esc, fora (clica fora da pergunta) ou sim (o botão principal). */
async function responder(p, como) {
  if (como === 'esc') await p.keyboard.press('Escape');
  else if (como === 'fora') await p.mouse.click(6, 6);
  else await mouse(p, PERGUNTA + (como === 'ficar' ? ' .acn-dialogo-btn.secundario' : ' .acn-dialogo-btn:not(.secundario)'), '', 0);
  await espera(180);
}

// ── a bancada: um campo de cada tipo, na tela de entrada (não precisa de dado nenhum) ─────────────────────────────────
async function bancada(opcoes = {}) {
  const t = await abrir({ injetar: false, largura: 1300, altura: 850, ...opcoes }), p = t.page;
  await p.goto(BASE, { waitUntil: 'domcontentloaded' }); await esperarSistema(p, { entrada: true }); await espera(500);
  await p.evaluate(async () => {
    const m = await import(performance.getEntriesByType('resource').map(r => r.name).find(n => /\/Feedback\.tsx/.test(n)));   // o mesmo arquivo que a tela carregou
    const b = document.createElement('div'); b.style.cssText = 'position:fixed;top:60px;left:60px;width:300px;background:#fff;z-index:50;padding:12px;display:grid;gap:6px';
    b.innerHTML = `<input id="i"><textarea id="t"></textarea><input id="n" type="number"><div id="r" contenteditable="true" style="border:1px solid"></div><input id="busca" placeholder="Buscar item"><span data-acn-nao-suja=""><input id="marcado"></span><input id="d" type="date"><input id="ler" readonly>
      <select id="s"><option>um</option><option>dois</option></select><input id="c" type="checkbox"><button id="x" type="button">Fechar</button><button id="m" type="button">⋯</button><div id="menu" role="menu" hidden><button id="mi" type="button">Excluir</button></div>`;
    document.body.appendChild(b);
    const q = id => document.getElementById(id);
    window.perguntar = tipo => {
      window.resp = undefined;
      const r = tipo === 'saida' ? m.perguntarSaida({ podeSalvar: false, salvarDesligado: false }) : tipo === 'texto' ? m.pedirTexto('Motivo?') : tipo === 'escolha' ? m.escolher('Qual?', [{ id: 'a', rotulo: 'A' }]) : m.confirmar('Confirma?');
      return r.then(v => { window.resp = v; return v; });
    };
    window.aoClicar = () => window.perguntar(window.tipo);
    q('x').onclick = () => window.aoClicar(); q('c').onchange = () => window.perguntar(window.tipo);
    q('m').onclick = () => { q('menu').hidden = false; }; q('mi').onclick = () => { q('menu').hidden = true; window.perguntar(window.tipo); };
    window.zerar = () => { ['i', 't', 'busca', 'marcado', 'ler'].forEach(k => { q(k).value = 'abcdef'; }); q('n').value = '1234'; q('d').value = ''; q('r').textContent = 'abcdef'; q('i').disabled = false; window.tipo = 'confirmar'; window.aoClicar = () => window.perguntar(window.tipo); };
  });
  const por = async (id, de = 3, ate = de) => {   // zera, clica no campo e põe o cursor no lugar
    await p.evaluate(() => window.zerar()); await p.click('#' + id);
    await p.evaluate((k, a, z) => { const e = document.getElementById(k); if (e.isContentEditable) getSelection().setBaseAndExtent(e.firstChild, a, e.firstChild, z); else if (e.type !== 'number') e.setSelectionRange(a, z); }, id, de, ate);
  };
  const letra = async (id, k = '5') => { await p.keyboard.type(k); await espera(40); return p.evaluate(x => { const e = document.getElementById(x); return { valor: e.isContentEditable ? e.innerHTML : e.value, foco: document.activeElement.id || document.activeElement.tagName }; }, id); };
  return { t, p, por, letra };
}

const CENAS = {
  // cada campo × cada jeito de a pergunta chegar × cada resposta
  async pecas() {
    const { t, p, por, letra } = await bancada();
    for (const id of ['i', 't', 'n', 'r']) {
      const certo = id === 'n' ? '12345' : 'abc5def';
      for (const como of ['ficar', 'esc', 'fora', 'sim']) {
        await por(id); await p.evaluate(() => { void window.perguntar('confirmar'); }); await perguntou(p); await responder(p, como);
        const v = await letra(id); confere(`pergunta no meio da digitação, campo ${id}, resposta ${como}`, v.valor === certo, v);
      }
      for (const como of ['ficar', 'esc', 'fora']) {
        await por(id); await p.click('#x'); await perguntou(p); await responder(p, como);
        const v = await letra(id); confere(`clicou num botão, campo ${id}, resposta ${como}`, v.valor === certo, v);
      }
    }
    for (const [tipo, como] of [['saida', 'ficar'], ['saida', 'esc'], ['saida', 'fora'], ['escolha', 'ficar'], ['escolha', 'fora'], ['texto', 'ficar'], ['texto', 'fora']]) {
      await por('i'); await p.evaluate(x => { window.tipo = x; }, tipo); await p.click('#x'); await perguntou(p); await responder(p, como);
      const v = await letra('i'); confere(`pergunta "${tipo}", resposta ${como}`, v.valor === 'abc5def', v);
    }
    confere('bancada: sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); await t.browser.close();
  },
  // o que NÃO deve mudar, e os cantos
  async regras() {
    const { t, p, por, letra } = await bancada();
    const foco = () => p.evaluate(() => document.activeElement.id || document.activeElement.tagName);
    await por('i'); await p.click('#x'); await perguntou(p); await responder(p, 'sim'); confere('no "sim" a ação segue: o cursor não é puxado para o campo', await foco() === 'x', await foco());
    await por('i'); await p.focus('#x'); await p.keyboard.press('Enter'); await perguntou(p); await responder(p, 'esc'); confere('quem usa o teclado (Enter no botão) continua no botão', await foco() === 'x', await foco());
    await por('i'); await p.mouse.click(700, 700); await p.focus('#c'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await perguntou(p); await responder(p, 'esc'); confere('clicou para sair do campo e seguiu pelo teclado: continua no botão', await foco() === 'x', await foco());
    await por('i'); await p.click('#c'); await perguntou(p); await responder(p, 'ficar'); confere('caixinha: volta para ela', await foco() === 'c', await foco());
    for (const id of ['busca', 'ler']) { await por(id); await p.click('#x'); await perguntou(p); await responder(p, 'ficar'); confere(`campo ${id} não é digitação: o foco fica no botão`, await foco() === 'x', await foco()); }
    await por('marcado'); await p.click('#x'); await perguntou(p); await responder(p, 'ficar'); let m = await letra('marcado'); confere('texto que a tela marcou para não contar como por salvar (Menções, Análises) também recebe o cursor', m.valor === 'abc5def', m);
    await por('i'); await p.click('#m'); await p.click('#mi'); await perguntou(p); await responder(p, 'esc'); m = await letra('i'); confere('pergunta que vem de um item do menu ⋯: volta ao campo', m.valor === 'abc5def', m);
    await por('i'); await p.focus('#d'); await p.keyboard.type('28'); await p.click('#x'); await perguntou(p); await responder(p, 'ficar'); confere('data pela metade: o foco fica no botão e a data não muda', await foco() === 'x', await foco());
    await por('r'); await p.focus('#x'); await p.keyboard.press('Enter'); await perguntou(p); await responder(p, 'esc'); confere('teclado, com texto num editor: continua no botão', await foco() === 'x', await foco());
    // duas perguntas que chegam juntas
    for (const como of ['ficar', 'sim']) {
      await por('i'); await p.evaluate(() => { void window.perguntar('confirmar'); setTimeout(() => void window.perguntar('confirmar'), 200); }); await perguntou(p); await espera(250); await responder(p, como); await perguntou(p); await responder(p, como);
      m = await letra('i'); confere(`duas perguntas juntas, resposta ${como}: volta ao campo`, m.valor === 'abc5def', m);
    }
    // clique duplo no botão da pergunta: o segundo não pode apertar o que estava atrás
    await por('i'); await p.click('#x'); await perguntou(p);
    const atras = await p.evaluate(() => { const r = document.querySelector('.acn-dialogo-btn.secundario').getBoundingClientRect(), b = document.createElement('button'); window.atingido = 0; b.id = 'atras'; b.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:40`; ['mousedown', 'click', 'dblclick'].forEach(k => b.addEventListener(k, () => { window.atingido++; })); document.body.appendChild(b); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.mouse.click(atras[0], atras[1], { count: 2 }); await espera(250); m = await letra('i'); confere('clique duplo no botão da pergunta: o segundo não atinge o que está atrás, e o cursor volta', !await p.evaluate(() => window.atingido) && m.valor === 'abc5def', [m, await p.evaluate(() => window.atingido)]);
    await espera(600); await p.mouse.click(atras[0], atras[1], { count: 2 }); confere('passado o instante da resposta, o clique duplo volta a valer', await p.evaluate(() => window.atingido) >= 3, await p.evaluate(() => window.atingido)); await p.evaluate(() => document.getElementById('atras').remove());
    // ...o segundo clique lento (aperta logo, solta depois) também não passa pela metade
    await por('i'); await p.click('#x'); await perguntou(p); await p.evaluate(([x, y]) => { const b = document.createElement('button'); window.atingido = 0; b.id = 'atras'; b.style.cssText = `position:fixed;left:${x - 20}px;top:${y - 12}px;width:40px;height:24px;z-index:40`; ['mousedown', 'mouseup', 'click'].forEach(k => b.addEventListener(k, () => { window.atingido++; })); document.body.appendChild(b); }, atras);
    await p.mouse.move(atras[0], atras[1]); await p.mouse.down(); await p.mouse.up(); await espera(300); await p.mouse.down({ clickCount: 2 }); await espera(260); await p.mouse.up({ clickCount: 2 }); await espera(120);
    confere('segundo clique lento: não atinge o que está atrás', !await p.evaluate(() => window.atingido), await p.evaluate(() => window.atingido)); await p.evaluate(() => document.getElementById('atras').remove());
    // clique duplo no botão que ABRE a pergunta: ela fica na tela
    await por('i'); await espera(600); const xis = await p.$eval('#x', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.mouse.click(xis[0], xis[1], { count: 2 }); await espera(400);
    confere('clique duplo no botão que pergunta: a pergunta fica na tela', !!await p.$(PERGUNTA)); await responder(p, 'ficar'); m = await letra('i'); confere('clique duplo no botão que pergunta: depois o cursor volta', m.valor === 'abc5def', m);
    // um aviso do canto por cima do campo, dentro de uma janela, não é outra janela
    await p.evaluate(() => { const b = document.getElementById('i').parentElement; b.classList.add('modal-overlay'); const a = document.createElement('div'); a.id = 'aviso'; const r = document.getElementById('i').getBoundingClientRect(); a.style.cssText = `position:fixed;left:${r.left + 60}px;top:${r.top}px;width:${r.width - 60}px;height:${r.height}px;z-index:90;background:#fcc`; document.body.appendChild(a); });
    await p.evaluate(() => window.zerar()); const cx = await p.$eval('#i', e => { const r = e.getBoundingClientRect(); return [r.left + 8, r.top + r.height / 2]; }); await p.mouse.click(cx[0], cx[1]); await p.evaluate(() => document.getElementById('i').setSelectionRange(3, 3)); await p.click('#x'); await perguntou(p); await responder(p, 'ficar'); m = await letra('i');
    confere('aviso por cima do campo não impede a volta', m.valor === 'abc5def', m); await p.evaluate(() => { document.getElementById('aviso').remove(); document.getElementById('i').parentElement.classList.remove('modal-overlay'); });
    await por('busca'); await p.evaluate(() => { void window.perguntar('confirmar'); }); await perguntou(p); await responder(p, 'esc'); let v = await letra('busca'); confere('pergunta no meio da busca: a busca continua', v.valor === 'abc5def', v);
    await por('i', 1, 4); await p.click('#x'); await perguntou(p); await responder(p, 'ficar'); v = await letra('i'); confere('trecho selecionado continua selecionado (a letra o troca)', v.valor === 'a5ef', v);
    await por('r', 1, 4); await p.evaluate(() => { void window.perguntar('texto'); }); await perguntou(p); await p.keyboard.type('ok'); await p.keyboard.press('Enter'); await espera(180);
    v = await p.evaluate(() => ({ resp: window.resp, html: document.getElementById('r').innerHTML, sel: getSelection().toString() })); confere('Enter na pergunta de texto não abre linha no editor e o trecho segue selecionado', v.resp === 'ok' && v.html === 'abcdef' && v.sel === 'bcd', v);
    await por('t'); await p.evaluate(() => { void window.perguntar('texto'); }); await perguntou(p); await p.keyboard.type('ok'); await p.keyboard.press('Enter'); await espera(180); v = await letra('t'); confere('Enter na pergunta de texto não abre linha na caixa de trás', v.valor === 'abc5def', v);
    // duas perguntas seguidas: "sim" na primeira e "ficar" na segunda
    await por('i'); await p.evaluate(() => { window.aoClicar = async () => { if (await window.perguntar('confirmar')) await window.perguntar('saida'); }; }); await p.click('#x'); await perguntou(p); await responder(p, 'sim'); await perguntou(p); await responder(p, 'ficar');
    v = await letra('i'); confere('duas perguntas seguidas: volta ao campo na segunda', v.valor === 'abc5def', v);
    // a pergunta só vem depois de uma leitura demorada
    await por('i'); await p.evaluate(() => { window.aoClicar = () => setTimeout(() => window.perguntar('confirmar'), 500); }); await p.click('#x'); await perguntou(p); await responder(p, 'ficar'); v = await letra('i'); confere('pergunta que demora a vir: volta ao campo', v.valor === 'abc5def', v);
    // ...e a pessoa já foi para outro campo
    await por('i'); await p.evaluate(() => { window.aoClicar = () => setTimeout(() => window.perguntar('confirmar'), 500); }); await p.click('#x'); await p.click('#t'); await p.evaluate(() => document.getElementById('t').setSelectionRange(3, 3)); await perguntou(p); await responder(p, 'ficar');
    v = await letra('t'); confere('se a pessoa já foi para outro campo, é nele que ela continua', v.valor === 'abc5def' && v.foco === 't', v);
    // o campo se desligou ou sumiu enquanto se respondia
    for (const [nome, js] of [['desligado', 'document.getElementById("i").disabled = true'], ['escondido', 'document.getElementById("i").style.display = "none"']]) {
      await por('i'); await p.click('#x'); await perguntou(p); await p.evaluate(js); await responder(p, 'ficar'); confere(`campo ${nome}: o foco vai para o botão, sem erro`, await foco() === 'x', await foco());
      await p.evaluate(() => { const e = document.getElementById('i'); e.disabled = false; e.style.display = ''; });
    }
    await por('i'); await p.click('#x'); await perguntou(p); await p.evaluate(() => document.getElementById('i').remove()); await responder(p, 'ficar'); confere('campo que saiu da tela: o foco vai para o botão, sem erro', await foco() === 'x', await foco());
    confere('regras: sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); await t.browser.close();
  },
  async card() {
    const b = COM.criar(), JANELA = '.acn-crm-ab-fundo', AB = '.acn-crm-ab-raiz', X = AB + ' .acn-crm-ab-acoes button[aria-label="Fechar"]';
    const { t, p } = await abrirEm(b, 'crm', '.acn-crm-card');
    // chega ao card por um passo do histórico, para o Voltar ter de onde voltar
    await p.evaluate(id => { window.location.hash = '#/crm/card/' + id; }, COM.doEst('e3')[0].id); await p.waitForSelector(JANELA, { timeout: 30000 }); await espera(1500);
    const TITULO = AB + ' .acn-crm-ab-esq input', valor = s => p.$eval(s, e => e.value);
    await p.click(TITULO); await p.keyboard.press('Home'); await p.keyboard.type('AB'); await espera(250);
    for (const [nome, como, resposta] of [['✕', () => mouse(p, X), 'ficar'], ['✕', () => mouse(p, X), 'esc'], ['✕', () => mouse(p, X), 'fora'], ['Voltar do navegador', () => p.evaluate(() => window.history.back()), 'ficar'], ['Fechar do pé', () => mouse(p, AB + ' .acn-crm-ab-rodape button', 'Fechar'), 'ficar']]) {
      const antes = await valor(TITULO), lugar = await p.$eval(TITULO, e => e.selectionStart);
      await como(); confere(`card, ${nome}: perguntou`, await perguntou(p)); await responder(p, resposta); await espera(400);
      await p.keyboard.type('Z'); await espera(150);
      const agora = await valor(TITULO); confere(`card, ${nome} (${resposta}): continua escrevendo o título de onde parou`, agora === antes.slice(0, lugar) + 'Z' + antes.slice(lugar), { antes, lugar, agora });
    }
    const ANOTA = AB + ' .acn-crm-ab-dir-corpo textarea'; await p.click(ANOTA); await p.keyboard.type('Ligar'); await espera(200);
    await mouse(p, X); await perguntou(p); await responder(p, 'ficar'); await p.keyboard.type('!'); await espera(150); confere('card, andamento: continua escrevendo o andamento, e não o título', await valor(ANOTA) === 'Ligar!', await valor(ANOTA));
    // a nota da Área Livre é texto formatado e é a única que pergunta ao trocar de aba
    const NOTA = '.acn-crm-nota-editor'; await p.$eval(NOTA, e => e.scrollIntoView({ block: 'center' })); await p.click(NOTA); await p.keyboard.type('Nota'); await espera(300); const nota = () => p.$eval(NOTA, e => e.innerText.trim()), escrita = await nota();
    await mouse(p, AB + ' .acn-crm-ab-abas [role=tab]', 'Informações'); confere('card, trocar de aba: perguntou', await perguntou(p)); await responder(p, 'ficar'); await p.keyboard.type('Z'); await espera(150);
    confere('card, trocar de aba (ficar): continua escrevendo a nota', (await nota()).length === escrita.length + 1 && (await nota()).includes('NotaZ'), [escrita, await nota()]);
    confere('card: sem erro de página e nada gravado', !t.falhasDePagina.length && !b.gravacoes.some(g => g.tab === 'crm_oportunidades'), [t.falhasDePagina, b.gravacoes]); await t.browser.close();
  },
  // o Voltar com a Nova OP aberta por cima do card: o cursor não pode ir para o título, escondido atrás dela
  async atras() {
    const b = COM.criar(), AB = '.acn-crm-ab-raiz', T = AB + ' .acn-crm-ab-esq input', { t, p } = await abrirEm(b, 'crm', '.acn-crm-card');
    await p.evaluate(id => { window.location.hash = '#/crm/card/' + id; }, COM.doEst('e3')[0].id); await p.waitForSelector('.acn-crm-ab-fundo', { timeout: 30000 }); await espera(1200);
    await p.click(T); await p.keyboard.type('AB'); await espera(200); await mouse(p, AB + ' .acn-crm-ab-rodape button', 'Nova OP / OS', 1200); if (await p.$(PERGUNTA)) { await responder(p, 'sim'); await espera(1000); }
    confere('a Nova OP abriu por cima do card', !!await p.$('.acn-nop-vn')); const antes = await p.$eval(T, e => e.value);
    await p.evaluate(() => window.history.back()); confere('Voltar com a Nova OP por cima: perguntou', await perguntou(p)); await responder(p, 'ficar'); await p.keyboard.type('ZZZ'); await espera(200);
    confere('o que se digita não entra no título escondido', await p.$eval(T, e => e.value) === antes, await p.$eval(T, e => e.value)); confere('atrás: sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); await t.browser.close();
  },
  // a lista de itens reabre com o cursor: o clique duplo em "Continuar" não pode escolher um item dela
  async lista() {
    const b = COM.criar(), C = '.acn-nop-vn .acn-dmi-busca input';
    const ler = (url, r) => (/\/rest\/v1\/cadastro_itens\?/.test(url) && /nome_norm/.test(url) ? { body: [1, 2, 3, 4, 5, 6].map(n => ({ id: 'i' + n, codigo: '90' + n, nome: 'FAROL INVENTADO ' + n, unidade: 'UN', setor_separacao: null })) } : b.ler(url, r));
    const { t, p } = await abrirEm({ ler, gravar: b.gravar }, 'crm', '.acn-crm-card');
    await mouse(p, 'button', 'Nova OP / OS', 900); await p.waitForSelector(C, { timeout: 15000 }); await p.$eval(C, e => e.scrollIntoView({ block: 'center' })); await p.click(C); await p.keyboard.type('farol'); await p.waitForSelector('.acn-dmi-sugestoes', { timeout: 6000 });
    await mouse(p, '.acn-nop-vn button[aria-label="Fechar"]'); confere('item sendo digitado, ✕: perguntou', await perguntou(p));
    const c = await p.$eval(PERGUNTA + ' .acn-dialogo-btn.secundario', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.mouse.click(c[0], c[1], { count: 2 }); await espera(400); confere('clique duplo em "Continuar": o que foi digitado fica', await p.$eval(C, e => e.value) === 'farol', await p.$eval(C, e => e.value));
    confere('lista: sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); await t.browser.close();
  },
  async paineis() {
    const t = await abrir({ largura: 1440, altura: 900, simular: PAI.banco() }), p = t.page; await p.goto(BASE + '#/marketing', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await espera(1800);
    const prova = async (nome, campo, sair) => {
      await p.$eval(campo, e => { e.focus(); e.select(); }); await p.keyboard.type('Quase pront'); await espera(150); await sair(); confere(nome + ': perguntou', await perguntou(p)); await responder(p, 'ficar'); await p.keyboard.type('a'); await espera(150);
      confere(nome + ': continua escrevendo', await p.$eval(campo, e => e.value) === 'Quase pronta', await p.$eval(campo, e => e.value));
    };
    const X = () => mouse(p, '.acn-gav .acn-fechar'), MEN = '.acn-men-resposta textarea', ANA = '.acn-ain-obs textarea';
    await mouse(p, '.acn-notif', 'Menções', 900); await mouse(p, '.acn-men-card button', 'Responder', 400); await prova('Menções, ✕', MEN, X); await prova('Menções, clique fora', MEN, () => p.mouse.click(12, 500));
    await p.$eval(MEN, e => { e.focus(); e.select(); }); await p.keyboard.press('Backspace'); await espera(200); await X(); await espera(500);
    await mouse(p, '.acn-notif', 'Análise', 900); await prova('Análises, ✕', ANA, X); await prova('Análises, Concluir este setor', ANA, () => mouse(p, '.acn-ain-obs button', 'Concluir'));
    confere('painéis: sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); await t.browser.close();
  },
  async excluir() {
    const b = FP.criar(), { t, p } = await abrirEm(b, 'formacao-precos/precos-formados', '.acn-vn-item-abrir');
    await p.evaluate(() => [...document.querySelectorAll('.acn-vn-item-abrir')].find(i => i.innerText.includes('Viatura')).click()); await espera(900); await mouse(p, '.acn-vn-detalhe button', 'Excluir', 900); await p.waitForSelector('#exf-motivo', { timeout: 8000 });
    await p.click('#exf-motivo'); await p.keyboard.type('Teste inventdo'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); b.gravacoes.length = 0;
    await mouse(p, '[data-teste=botao-excluir-formacao]'); confere('excluir formação: perguntou', await perguntou(p)); await responder(p, 'ficar'); await p.keyboard.type('a'); await espera(150);
    confere('excluir formação, Cancelar: volta ao motivo, no lugar', await p.$eval('#exf-motivo', e => e.value) === 'Teste inventado', await p.$eval('#exf-motivo', e => e.value)); confere('excluir formação: nada gravado e sem erro de página', !b.gravacoes.length && !t.falhasDePagina.length, [b.gravacoes, t.falhasDePagina]); await t.browser.close();
  },
  // janela comum (clicar fora dela) e o campo de dinheiro, que se reescreve quando o cursor sai
  async novo() {
    const { t, p } = await abrirEm(COM.criar(), 'crm', '.acn-crm-card'), NV = '.acn-crm-ov-op';
    await mouse(p, 'button', 'Nova venda direta', 900); await p.click(NV + ' .modal-box input'); await p.keyboard.type('Prova'); await espera(250);
    const titulo = () => p.$eval(NV + ' .modal-box input', e => e.value);
    for (const resposta of ['ficar', 'fora', 'esc']) { const antes = await titulo(); await p.mouse.click(5, 400); confere('janela comum, clique fora dela: perguntou', await perguntou(p)); await responder(p, resposta); await p.keyboard.type('Z'); await espera(120); confere(`janela comum, clique fora dela (${resposta}): continua no campo`, await titulo() === antes + 'Z', await titulo()); }
    const MOEDA = NV + ' .modal-box input[inputmode="decimal"]';
    if (!await p.$(MOEDA)) confere('achei o campo de dinheiro', false);
    else {
      const reais = () => p.$eval(MOEDA, e => e.value);
      await p.click(MOEDA); await p.keyboard.type('1234'); await espera(200);
      await mouse(p, NV + ' button[aria-label="Fechar"]'); confere('dinheiro: perguntou', await perguntou(p)); const parado = await reais(); await responder(p, 'ficar'); await p.keyboard.type('5'); await espera(200);
      confere('dinheiro: o próximo algarismo entra depois do último digitado', parado === '1.234,00' && /^12\.345(,00)?$/.test(await reais()), { parado, agora: await reais() });
    }
    confere('janela comum: sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); await t.browser.close();
  },
  async licit() {
    const b = LIC.criar({ comAndamento: true }), LC = '.acn-lic-cont';
    const { t, p } = await abrirEm(b, 'licitacoes/licitacao/' + b.L.andamento.id, LC);
    await p.evaluate(s => { const l = [...document.querySelectorAll(s + ' label')].find(e => /^nome do projeto/i.test(e.textContent.trim())); (l.control || l.parentElement.querySelector('input,textarea')).id = 'prova-nome'; }, LC);
    const valor = () => p.$eval('#prova-nome', e => e.value);
    await p.click('#prova-nome'); await p.keyboard.press('Home'); await p.keyboard.type('AB'); await espera(250);
    for (const [nome, como, resposta] of [['✕', () => mouse(p, LC + ' button[aria-label="Fechar"]'), 'ficar'], ['✕', () => mouse(p, LC + ' button[aria-label="Fechar"]'), 'fora'], ['Esc', () => p.keyboard.press('Escape'), 'esc']]) {
      const antes = await valor(), lugar = await p.$eval('#prova-nome', e => e.selectionStart);
      await como(); confere(`licitação, ${nome}: perguntou`, await perguntou(p)); await responder(p, resposta); await espera(300); await p.keyboard.type('Z'); await espera(150);
      confere(`licitação, ${nome} (${resposta}): continua escrevendo de onde parou`, await valor() === antes.slice(0, lugar) + 'Z' + antes.slice(lugar), { antes, lugar, agora: await valor() });
    }
    confere('licitação: sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); await t.browser.close();
  },
  // celular: o toque vira aperto e soltura do mouse
  async toque() {
    const { t, p, por, letra } = await bancada({ largura: 390, altura: 800, toque: true });
    for (const como of ['ficar', 'fora']) {
      await por('i'); await p.tap('#x'); await perguntou(p);
      if (como === 'fora') await p.touchscreen.tap(6, 6); else await p.tap(PERGUNTA + ' .acn-dialogo-btn.secundario'); await espera(300);
      const v = await letra('i'); confere(`celular, resposta ${como}: volta ao campo`, v.valor === 'abc5def', v);
    }
    confere('celular: sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); await t.browser.close();
  },
};

async function abrirEm(banco, rota, pronto) {
  const t = await abrir({ largura: 1440, altura: 900, simular: banco.ler, escritaSimulada: banco.gravar, usuario: { ...USUARIO_ADMIN, permissoes_crm: ['totais_vendas'] } }), p = t.page;
  await p.goto(BASE + '#/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(pronto, { timeout: 90000 }); await espera(1500);
  await p.evaluate(() => document.querySelectorAll('.acn-cta-pilha button[aria-label="Fechar"], .acn-cta-banner-x').forEach(x => x.click())); await espera(300);
  return { t, p };
}

(async () => {
  const quais = process.env.SO ? process.env.SO.split(',') : Object.keys(CENAS);
  for (const nome of quais) await CENAS[nome]().catch(e => confere(nome, false, e.message));
  erros.forEach(e => console.log('FALHA ' + e));
  console.log(`${quais.join(', ')}: ${certos} conferências certas, ${erros.length} falha(s)`);
  process.exit(erros.length ? 1 : 0);
})();
