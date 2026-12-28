// O ✕ e o "Fechar/Cancelar" do card do Comercial, do card novo, da licitação e da nova licitação (27/12/2026): perguntam quando há algo digitado e não salvo,
// e fecham direto quando não há. Dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_fechar_janelas.cjs      SO=card|novo|licit|nova
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const COM = require('./comercial_dados_inventados.cjs'), LIC = require('./licitacoes_dados_inventados.cjs');
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 500) : '')); };

const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const clicar = async (p, s, t, ms = 600) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q)); if (!e) return false; e.click(); return true; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}`); await espera(ms);
};
const existe = (p, s) => p.$(s).then(x => !!x);
const pergunta = p => p.evaluate(() => { const d = [...document.querySelectorAll('.acn-dialogo')].pop(); return d ? d.innerText.replace(/\s+/g, ' ').trim() : ''; });
const quantas = p => p.evaluate(() => document.querySelectorAll('.acn-dialogo').length);
const responder = (p, q) => clicar(p, '.acn-dialogo button', q, 700);
const NAO_SALVO = /não foram salvas|não foi salvo|ainda não foi criada|se perde/;
// digita de verdade (foco e teclado), como a pessoa faz; `rotulo` = o texto do rótulo do campo
const digitar = async (p, raiz, rotulo, texto) => {
  const ok = await p.evaluate((x, r) => { const l = [...document.querySelectorAll(x + ' label')].find(e => e.textContent.replace(/\s+/g, ' ').trim().toLowerCase().startsWith(r.toLowerCase())); const c = l && (l.control || l.parentElement.querySelector('input,textarea')); if (!c) return false; c.setAttribute('data-prova', '1'); return true; }, raiz, rotulo);
  if (!ok) throw new Error('sem campo ' + rotulo);
  await p.focus('[data-prova]'); await p.keyboard.press('End'); await p.keyboard.type(texto); await p.$eval('[data-prova]', e => e.removeAttribute('data-prova')); await espera(300);
};
const digitarEm = async (p, seletor, texto) => { await p.focus(seletor); await p.keyboard.type(texto); await espera(300); };

async function abrirEm(banco, rota, pronto) {
  const t = await abrir({ largura: 1440, altura: 900, simular: banco.ler, escritaSimulada: banco.gravar, usuario: { ...USUARIO_ADMIN, permissoes_crm: ['totais_vendas'] } }), p = t.page;
  await p.goto(BASE + '#/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p);
  await p.waitForSelector(pronto, { timeout: 90000 }); await espera(1800);
  await p.evaluate(() => document.querySelectorAll('.acn-cta-pilha button[aria-label="Fechar"], .acn-cta-banner-x').forEach(x => x.click()));
  await espera(400);
  return { ...t, p, b: banco };
}

// o card e a licitação ocupam a tela inteira: neles não existe "clicar fora"
// uma cena por vez, num navegador só dela
const cena = async (nome, abre, fazer) => {
  let t;
  try { t = await abre(); await fazer(t.p, t.b); confere(nome + ': sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); }
  catch (e) { confere(nome, false, e.message); }
  finally { if (t) await t.browser.close(); }
};

// ── o card aberto ────────────────────────────────────────────────────────────
const AB = '.acn-crm-ab-raiz', JANELA_CARD = '.acn-crm-ab-fundo', X = AB + ' .acn-crm-ab-acoes button[aria-label="Fechar"]';
// o card não usa <label>: o título é o primeiro campo da coluna dos dados
const titulo = async (p, texto) => { const s = AB + ' .acn-crm-ab-esq input'; await p.focus(s); await p.keyboard.press('End'); await p.keyboard.type(texto); await espera(300); };
const card = () => { const b = COM.criar(); return abrirEm(b, 'crm/card/' + COM.doEst('e3')[0].id, JANELA_CARD); };
const aberto = p => existe(p, JANELA_CARD);
const CARD = {
  async limpo() { await cena('card sem mudança', card, async p => { await clicar(p, X); confere('card sem mudança: o ✕ fecha direto', !await aberto(p) && !await quantas(p), await pergunta(p)); }); },
  async abas() { await cena('card só olhando', card, async p => { for (const a of ['Arquivos', 'Informações', 'Andamento']) await clicar(p, AB + ' .acn-crm-ab-abas [role=tab]', a, 700).catch(() => {}); await clicar(p, X); confere('card só olhando as abas: o ✕ fecha direto', !await aberto(p) && !await quantas(p), await pergunta(p)); }); },
  async campo() { await cena('card mudado', card, async (p, b) => {
    b.gravacoes.length = 0; await titulo(p, ' mudado');
    await clicar(p, X); confere('card mudado: o ✕ pergunta', NAO_SALVO.test(await pergunta(p)), await pergunta(p)); await responder(p, 'Continuar na janela'); confere('card mudado: Cancelar deixa aberto, com o texto', await aberto(p) && /mudado/.test(await p.evaluate(() => [...document.querySelectorAll('.acn-crm-ab-raiz input')].map(i => i.value).join('|'))));
    await clicar(p, AB + ' .acn-crm-ab-rodape button', 'Fechar'); confere('card mudado: o Fechar do pé pergunta', NAO_SALVO.test(await pergunta(p)), await pergunta(p)); await responder(p, 'Fechar sem salvar'); confere('card mudado: confirmando, fecha sem gravar', !await aberto(p) && !b.gravacoes.some(g => g.tab === 'crm_oportunidades'), b.gravacoes);
  }); },
  async salvar() { await cena('card salvo', card, async (p, b) => {
    b.gravacoes.length = 0; await titulo(p, ' novo'); await clicar(p, AB + ' .acn-crm-ab-salvar', '', 2500); confere('card salvo: gravou', b.gravacoes.some(g => g.tab === 'crm_oportunidades'), b.gravacoes);
    await clicar(p, X); confere('card salvo: o ✕ fecha sem perguntar', !await aberto(p) && !await quantas(p), await pergunta(p));
  }); },
  async andamento() { await cena('card com andamento escrito', card, async p => {
    await digitarEm(p, AB + ' .acn-crm-ab-dir-corpo textarea', 'Ligar amanhã'); await clicar(p, X); confere('andamento escrito e não registrado: o ✕ pergunta', !!await quantas(p), await pergunta(p)); confere('andamento: o card segue aberto', await aberto(p));
  }); },
  async minimizado() { await cena('card minimizado', card, async p => {
    await titulo(p, ' min'); await clicar(p, AB + ' button[aria-label="Minimizar"]'); await clicar(p, '.acn-crm-ab-min button[aria-label="Fechar"]');
    confere('minimizado com mudança: o ✕ da barra pergunta', NAO_SALVO.test(await pergunta(p)), await pergunta(p)); await responder(p, 'Continuar na janela'); confere('a barra continua', await existe(p, '.acn-crm-ab-min'));
    await clicar(p, '.acn-crm-ab-min button', 'Restaurar', 900); await clicar(p, X); confere('restaurado, o ✕ ainda pergunta', NAO_SALVO.test(await pergunta(p)), await pergunta(p)); await responder(p, 'Continuar na janela');
  }); },
  async minimizadoLimpo() { await cena('card minimizado sem mudança', card, async p => {
    await clicar(p, AB + ' button[aria-label="Minimizar"]'); await clicar(p, '.acn-crm-ab-min button[aria-label="Fechar"]'); confere('minimizado sem mudança: fecha direto', !await existe(p, '.acn-crm-ab-min') && !await quantas(p), await pergunta(p));
  }); },
};

// ── o card novo ──────────────────────────────────────────────────────────────
const NV = '.acn-crm-ov-op';
const novo = () => abrirEm(COM.criar(), 'crm', '.acn-crm-card');
const NOVO = {
  async limpo() { await cena('card novo vazio', novo, async p => { await clicar(p, 'button', 'Nova venda direta', 900); await clicar(p, NV + ' button[aria-label="Fechar"]'); confere('card novo vazio: o ✕ fecha direto', !await existe(p, NV) && !await quantas(p), await pergunta(p)); }); },
  async digitado() { await cena('card novo digitado', novo, async p => {
    await clicar(p, 'button', 'Nova venda direta', 900); await digitarEm(p, NV + ' .modal-box input', 'Venda de prova');
    await clicar(p, NV + ' button[aria-label="Fechar"]'); confere('card novo digitado: o ✕ pergunta', await quantas(p) === 1, await pergunta(p)); await responder(p, 'Continuar'); confere('continuar deixa aberto', await existe(p, NV));
    await clicar(p, NV + ' .acn-modal-rodape button', 'Cancelar'); confere('card novo digitado: o Cancelar pergunta', await quantas(p) === 1, await pergunta(p)); await responder(p, 'Fechar sem salvar'); confere('descartando, fecha', !await existe(p, NV) && !await quantas(p), await pergunta(p));
  }); },
};

// ── a licitação aberta ───────────────────────────────────────────────────────
const LC = '.acn-lic-cont', LX = LC + ' button[aria-label="Fechar"]';
const licit = () => {
  const b = LIC.criar({ comAndamento: true });
  // o contato do cliente é obrigatório para salvar; a de exemplo não tem
  b.T.licitacao_contatos.push({ ...b.T.licitacao_contatos[0], id: '99999999-0000-4000-8000-000000000001', licitacao_id: b.L.andamento.id });
  return abrirEm(b, 'licitacoes/licitacao/' + b.L.andamento.id, LC);
};
const LICIT = {
  async limpo() { await cena('licitação sem mudança', licit, async p => { await clicar(p, LX); confere('licitação sem mudança: o ✕ fecha direto', !await existe(p, LC) && !await quantas(p), await pergunta(p)); }); },
  async abas() { await cena('licitação só olhando', licit, async p => {
    const abas = await p.evaluate(s => [...document.querySelectorAll(s + ' .acn-lic-abas [role=tab]')].map(e => e.innerText.trim()), LC);
    for (const a of abas.slice(0, 5)) await clicar(p, LC + ' .acn-lic-abas [role=tab]', a, 600).catch(() => {});
    await clicar(p, LX); confere('licitação só olhando as abas: o ✕ fecha direto', !await existe(p, LC) && !await quantas(p), await pergunta(p));
  }); },
  async campo() { await cena('licitação mudada', licit, async (p, b) => {
    b.gravacoes.length = 0; await digitar(p, LC, 'Nome do Projeto', ' mudado');
    await clicar(p, LX); confere('licitação mudada: o ✕ pergunta', NAO_SALVO.test(await pergunta(p)), await pergunta(p)); await responder(p, 'Continuar na janela'); confere('Cancelar deixa aberta', await existe(p, LC));
    await clicar(p, LX); await responder(p, 'Fechar sem salvar'); confere('confirmando, fecha sem gravar', !await existe(p, LC) && !b.gravacoes.some(g => g.tab === 'licitacoes'), b.gravacoes);
  }); },
  async salvar() { await cena('licitação salva', licit, async (p, b) => {
    b.gravacoes.length = 0; await digitar(p, LC, 'Nome do Projeto', ' novo'); await clicar(p, LC + ' .acn-lic-rodape button', 'Salvar Alterações', 2500); confere('licitação salva: gravou', b.gravacoes.some(g => g.tab === 'licitacoes'), b.gravacoes);
    await clicar(p, LX); confere('licitação salva: o ✕ fecha sem perguntar', !await existe(p, LC) && !await quantas(p), await pergunta(p));
  }); },
  async minimizada() { await cena('licitação minimizada', licit, async p => {
    await digitar(p, LC, 'Nome do Projeto', ' min'); await clicar(p, LC + ' button[aria-label="Minimizar"]'); await clicar(p, '.acn-lic-min button[aria-label="Fechar"]');
    confere('minimizada com mudança: o ✕ da barra pergunta', NAO_SALVO.test(await pergunta(p)), await pergunta(p)); await responder(p, 'Continuar na janela');
    await clicar(p, '.acn-lic-min button', 'Restaurar', 900); await clicar(p, LX); confere('restaurada, o ✕ ainda pergunta', NAO_SALVO.test(await pergunta(p)), await pergunta(p));
  }); },
  async epp() { await cena('licitação: botão que grava na hora', licit, async (p, b) => {
    b.gravacoes.length = 0;
    const achou = await p.evaluate(() => { const e = [...document.querySelectorAll('.acn-lic-cont button')].find(x => /^(ME\/EPP|EPP)/i.test(x.innerText.trim())); if (e) e.click(); return !!e; });
    if (!achou) return confere('licitação: achei o botão ME/EPP', false);
    await espera(1500); await clicar(p, LX); confere('depois de um botão que grava na hora, o ✕ fecha sem perguntar', !await existe(p, LC) && !await quantas(p), await pergunta(p));
  }); },
};

// ── a nova licitação ─────────────────────────────────────────────────────────
const NL = '.acn-lic-ov-nova';
const nova = () => abrirEm(LIC.criar(), 'licitacoes', '.acn-licv-topo');
const NOVA = {
  async limpo() { await cena('nova licitação vazia', nova, async p => { await clicar(p, 'button', 'Nova licitação', 900); await clicar(p, NL + ' button[aria-label="Fechar"]'); confere('nova licitação vazia: o ✕ fecha direto', !await existe(p, NL) && !await quantas(p), await pergunta(p)); }); },
  async digitada() { await cena('nova licitação digitada', nova, async p => {
    await clicar(p, 'button', 'Nova licitação', 900); await digitar(p, NL, 'Nome do Projeto', 'Licitação de prova').catch(async () => { await digitarEm(p, NL + ' input', 'Licitação de prova'); });
    await clicar(p, NL + ' button[aria-label="Fechar"]'); confere('nova licitação digitada: o ✕ pergunta', await quantas(p) === 1, await pergunta(p)); await responder(p, 'Cancelar'); confere('continua aberta', await existe(p, NL));
    await clicar(p, NL + ' .acn-modal-rodape button', 'Cancelar'); confere('nova licitação digitada: o Cancelar pergunta', await quantas(p) === 1, await pergunta(p)); await responder(p, 'Sim, continuar'); confere('confirmando, fecha', !await existe(p, NL) && !await quantas(p), await pergunta(p));
  }); },
};

(async () => {
  const todas = { card: CARD, novo: NOVO, licit: LICIT, nova: NOVA };
  for (const [nome, partes] of Object.entries(todas)) {
    if (process.env.SO && process.env.SO !== nome) continue;
    for (const fn of Object.values(partes)) await fn();
  }
  erros.forEach(e => console.log('FALHA ' + e));
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`);
  process.exit(erros.length ? 1 : 0);
})();
