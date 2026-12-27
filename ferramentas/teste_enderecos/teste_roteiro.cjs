// Teste de NAVEGADOR do roteiro de montagem (PLANO_ROTEIRO_MONTAGEM.md, fatia R1, 27/12/2026). Dados INVENTADOS; a leitura e toda gravação são respondidas pelo próprio teste
// (só se confere o que SERIA gravado). Rode com SEM_BANCO=1, BASE e NODE_PATH com puppeteer-core. FOTOS=<pasta> guarda as fotos da tela.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK     ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + String(extra).slice(0, 500) : '')); } };
const certo = body => ({ status: 200, body });
const uid = n => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const [V1, V2, SIRENE, BARRA, CAMERA, CHICOTE] = [1, 2, 11, 12, 13, 21].map(uid);
const VEICULOS = [
  { id: V1, marca: 'INVENTADA', modelo: 'PICAPE', nome_exibicao: 'PICAPE INVENTADA 4X4', ativo: true, tipo: 'carros' },
  { id: V2, marca: 'INVENTADA', modelo: 'SEDA', nome_exibicao: 'SEDA INVENTADO', ativo: true, tipo: 'carros' },
];
const ITENS = [
  { id: SIRENE, codigo: '100', nome: 'SIRENE INVENTADA', unidade: 'un', ativo: true },
  { id: BARRA, codigo: '200', nome: 'BARRA INVENTADA', unidade: 'un', ativo: true },
  { id: CAMERA, codigo: '300', nome: 'CAMERA INVENTADA', unidade: 'un', ativo: true },
  { id: CHICOTE, codigo: '900', nome: 'CHICOTE INVENTADO', unidade: 'un', ativo: true },
];
const etapa = (n, veiculo_id, item_id, ordem, texto, extra = {}) => ({ id: uid(30 + n), veiculo_id, item_id, ordem, texto, foto: null, materiais: [], tempo_min: null, atualizado_em: '2026-12-27T10:00:00.5+00:00', ...extra });
const ETAPAS = [
  etapa(1, V1, SIRENE, 1, 'Passar o chicote pela coluna', { tempo_min: 20, materiais: [{ item_id: CHICOTE, codigo: '900', nome: 'CHICOTE INVENTADO', unidade: 'un' }] }),
  etapa(2, V1, SIRENE, 2, 'Fixar a sirene no para-choque', { tempo_min: 45 }),
  etapa(3, V2, BARRA, 1, 'Soltar o teto', { tempo_min: 10 }),
];
let estado = { falha: false, recusa: null };
const simular = (url) => {
  let u = url; try { u = decodeURIComponent(url); } catch { /* segue */ }
  if (/\/rest\/v1\/veiculos\?/.test(u)) { const m = /[?&]id=eq\.([\w-]+)/.exec(u); const ins = /[?&]id=in\.\(([^)]*)\)/.exec(u)?.[1]; return certo(m ? VEICULOS.filter(v => v.id === m[1]) : ins ? VEICULOS.filter(v => ins.includes(v.id)) : VEICULOS); }
  if (/\/rest\/v1\/cadastro_itens\?/.test(u)) return certo(ITENS);
  if (/\/rest\/v1\/veiculo_item_materiais\?/.test(u)) {
    if (/material:/.test(u)) return certo(/item_id=in\.\([^)]*000011/.test(u) ? [{ id: 'm1', veiculo_id: V1, item_id: SIRENE, material_item_id: CHICOTE, ordem: 1, material: { id: CHICOTE, codigo: '900', nome: 'CHICOTE INVENTADO', unidade: 'un', controla_estoque: false } }] : []);
    if (/select=item_id/.test(u)) return certo(/veiculo_id=eq\.[\w-]*000001/.test(u) ? [{ item_id: SIRENE, opcao_id: null }, { item_id: BARRA, opcao_id: null }] : []);
    return certo([]);
  }
  if (/\/rest\/v1\/roteiro_etapas\?/.test(u)) {
    if (estado.falha) return { status: 500, body: { message: 'connection reset', code: 'XX000' } };
    if (/select=veiculo_id,item_id(&|$)/.test(u)) return certo(ETAPAS.map(e => ({ veiculo_id: e.veiculo_id, item_id: e.item_id })));
    const m = /veiculo_id=eq\.([\w-]+)/.exec(u);
    return certo(ETAPAS.filter(e => !m || e.veiculo_id === m[1]));
  }
  return null;
};
const gravar = (url) => {
  if (/\/storage\/v1\/object\/acn-privado\/roteiros\//.test(url)) return certo({ Key: 'acn-privado/roteiros/x', Id: 'x' });
  if (/\/rest\/v1\/(audit_log|mencoes)/.test(url)) return { status: 201, body: [] };
  if (/rpc\/roteiro_gravar/.test(url)) {
    if (estado.recusa) { const r = estado.recusa; estado.recusa = null; return { status: 400, body: r }; }
    return certo({ ok: true, id: uid(99), incluidas: 3 });
  }
  return null;
};

const clicar = (page, rotulo, dentro) => page.evaluate((r, d) => {
  const raiz = d ? [...document.querySelectorAll(d)].pop() : document;
  if (!raiz) return false;
  const b = [...raiz.querySelectorAll('button')].reverse().find(x => x.offsetParent && ((x.innerText || '').trim().startsWith(r) || x.getAttribute('aria-label') === r));
  if (b && !b.disabled) { b.click(); return true; } return false;
}, rotulo, dentro || null);
const preencher = (page, seletor, valor, n = 0) => page.evaluate((s, v, i) => {
  const el = [...document.querySelectorAll(s)][i];
  if (!el) return false;
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}, seletor, valor, n);
const texto = page => page.evaluate(() => (document.querySelector('[data-parte="roteiro"]') || document.body).innerText.replace(/\s+/g, ' '));
const corpos = gravacoes => gravacoes.filter(g => /rpc\/roteiro_gravar/.test(g.url)).map(g => JSON.parse(g.corpo).p);
const ultimo = gravacoes => corpos(gravacoes).pop() || {};
const foto = async (page, nome) => { if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, nome + '.png') }); };
const abrirRoteiro = async (page) => {
  await page.goto(BASE + '#/engenharia/estruturas', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForSelector('.acn-cet-topo', { timeout: 90000 }); await espera(1500);
  await clicar(page, 'Roteiro de montagem'); await espera(500);
};
// escolhe na lista com busca: abre a caixa dentro de "dentro" e clica a opção que tem o texto
const escolherNaLista = async (page, dentro, alvo) => {
  await page.evaluate(d => { const c = [...document.querySelectorAll(d)].pop(); (c.querySelector('.acn-selbusca button') || c.querySelector('.acn-selbusca input') || c.querySelector('.acn-selbusca')).click(); }, dentro); await espera(500);
  const achou = await page.evaluate(a => { const o = [...document.querySelectorAll('.acn-selbusca-op')].find(x => x.innerText.includes(a)); if (!o) return false; o.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); return true; }, alvo);
  await espera(800); return achou;
};
const escolherCarro = async (page) => {
  await escolherNaLista(page, '.acn-cet-topo', 'PICAPE INVENTADA');
  await clicar(page, 'Roteiro de montagem');
  await page.waitForFunction(() => /item\(ns\) com roteiro|Não foi possível ler o roteiro/.test(document.body.innerText) && !/Lendo…/.test(document.body.innerText), { timeout: 30000 });
  await espera(600);
};

(async () => {
  const png = path.join(os.tmpdir(), 'zz_etapa.png');
  fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFhAJ/wlseKgAAAABJRU5ErkJggg==', 'base64'));
  const ctx = await abrir({ simular, escritaSimulada: gravar });
  const { page, gravacoes, falhasDePagina } = ctx;
  try {
    await abrirRoteiro(page);
    confere('R1: sem veículo, a parte pede para escolher o carro', /Escolha o veículo/.test(await texto(page)), await texto(page));
    await escolherCarro(page);
    let t = await texto(page);
    confere('R2: o carro diz quantos itens têm roteiro, e o sem roteiro vem primeiro', /1 de 2 item\(ns\) com roteiro/.test(t) && t.indexOf('BARRA INVENTADA') < t.indexOf('SIRENE INVENTADA') && /Sem roteiro/.test(t), t);
    await page.evaluate(() => [...document.querySelectorAll('.acn-rot-item')].find(b => b.innerText.includes('SIRENE')).click()); await espera(600);
    t = await texto(page);
    confere('R3: as etapas em ordem, com material e o tempo somado', t.indexOf('Passar o chicote') < t.indexOf('Fixar a sirene') && /tempo previsto 1 h 05 min/.test(t) && /900 — CHICOTE INVENTADO/.test(t), t);
    await foto(page, 'roteiro_lista');

    await clicar(page, 'Nova etapa'); await espera(700);
    await preencher(page, '.modal-overlay textarea', 'Testar o som');
    await preencher(page, '.modal-overlay input[placeholder="opcional"]', '7,5');
    await page.evaluate(() => document.querySelector('.modal-overlay .acn-rot-marcar input[type="checkbox"]').click());
    const campo = await page.$('.modal-overlay input[type="file"]');
    await campo.uploadFile(png); await espera(600);
    await foto(page, 'roteiro_etapa');
    await clicar(page, 'Salvar etapa', '.modal-overlay'); await espera(1500);
    let p = ultimo(gravacoes);
    const enviou = gravacoes.find(g => /\/storage\/v1\/object\/acn-privado\/roteiros\//.test(g.url));
    confere('R4: a foto sobe para a pasta privada do carro e item', !!enviou && enviou.url.includes(`/roteiros/${V1}/${SIRENE}/`), enviou && enviou.url);
    confere('R4: grava a etapa com texto, tempo 7,5, o material e a foto', p.acao === 'salvar' && !p.id && p.veiculo_id === V1 && p.item_id === SIRENE && p.texto === 'Testar o som' && p.tempo_min === 7.5 && JSON.stringify(p.materiais) === JSON.stringify([CHICOTE]) && /^privado:roteiros\//.test(p.foto), JSON.stringify(p));

    await clicar(page, 'Descer a etapa 1'); await espera(1200);
    p = ultimo(gravacoes);
    confere('R5: descer manda mover para baixo', p.acao === 'mover' && p.para === 'baixo' && p.id === uid(31), JSON.stringify(p));

    await page.evaluate(() => [...document.querySelectorAll('[data-teste="roteiro-etapa"] button')].filter(b => b.innerText.trim() === 'Editar')[0].click()); await espera(700);
    await preencher(page, '.modal-overlay textarea', 'Passar o chicote pela coluna A');
    await clicar(page, 'Salvar etapa', '.modal-overlay'); await espera(1200);
    p = ultimo(gravacoes);
    confere('R6: editar leva o id e o carimbo da etapa', p.acao === 'salvar' && p.id === uid(31) && p.atualizado_em === '2026-12-27T10:00:00.5+00:00' && p.tempo_min === 20 && p.texto === 'Passar o chicote pela coluna A', JSON.stringify(p));

    await page.evaluate(() => [...document.querySelectorAll('[data-teste="roteiro-etapa"] button')].filter(b => b.innerText.trim() === 'Tirar')[1].click()); await espera(600);
    await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo-btn')].find(b => /Confirmar|Sim, continuar/.test(b.innerText))?.click()); await espera(1200);
    p = ultimo(gravacoes);
    confere('R7: tirar pergunta e manda a etapa certa', p.acao === 'remover' && p.id === uid(32), JSON.stringify(p));

    await clicar(page, 'Colar passos'); await espera(700);
    await preencher(page, '.modal-overlay textarea', '1. Limpar\n2) Testar\n- Entregar');
    await clicar(page, 'Criar 3 etapa(s)', '.modal-overlay'); await espera(1200);
    p = ultimo(gravacoes);
    confere('R8: colar passos manda as três sem os números', p.acao === 'varias' && JSON.stringify(p.etapas) === JSON.stringify([{ texto: 'Limpar' }, { texto: 'Testar' }, { texto: 'Entregar' }]), JSON.stringify(p));

    await clicar(page, 'Copiar de outro carro ou item'); await espera(1200);
    t = await page.evaluate(() => document.querySelector('.modal-overlay').innerText);
    confere('R9: a cópia avisa que o item já tem etapas', /já tem 2 etapa/.test(t), t);
    await escolherNaLista(page, '.modal-overlay', 'BARRA INVENTADA');
    await clicar(page, 'Copiar as etapas', '.modal-overlay'); await espera(1200);
    p = ultimo(gravacoes);
    confere('R9: copiar manda a origem (barra no sedã) e o destino', p.acao === 'copiar' && p.de_veiculo_id === V2 && p.de_item_id === BARRA && p.veiculo_id === V1 && p.item_id === SIRENE, JSON.stringify(p));

    estado.recusa = { code: 'RM004', message: 'Outra pessoa mudou esta etapa. Leia de novo.' };
    await clicar(page, 'Descer a etapa 1'); await espera(1500);
    confere('R10: a recusa do banco aparece em português', /Outra pessoa mudou esta etapa/.test(await page.evaluate(() => document.body.innerText)));

    // R13: conflito ao salvar a etapa: a janela fica aberta com o que foi digitado, mostra o texto da outra pessoa e o segundo salvar vai com o carimbo de agora
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="roteiro-etapa"] button')].filter(b => b.innerText.trim() === 'Editar')[0].click()); await espera(700);
    await preencher(page, '.modal-overlay textarea', 'Meu texto longo digitado');
    ETAPAS[0].atualizado_em = '2026-12-27T11:11:11+00:00'; ETAPAS[0].texto = 'Texto da outra pessoa';
    estado.recusa = { code: 'RM004', message: 'Outra pessoa mudou esta etapa. Leia de novo.' };
    await clicar(page, 'Salvar etapa', '.modal-overlay'); await espera(2000);
    const janela = await page.evaluate(() => { const j = document.querySelector('.modal-overlay'); return j ? { texto: j.querySelector('textarea')?.value, aviso: j.innerText } : null; });
    confere('R13: no conflito a janela fica aberta com o meu texto e mostra o da outra pessoa', janela && janela.texto === 'Meu texto longo digitado' && /Texto da outra pessoa/.test(janela.aviso), JSON.stringify(janela));
    await clicar(page, 'Salvar etapa', '.modal-overlay'); await espera(1500);
    p = ultimo(gravacoes);
    confere('R13: salvar de novo vai com o carimbo de agora e fecha', p.texto === 'Meu texto longo digitado' && p.atualizado_em === '2026-12-27T11:11:11+00:00' && !(await page.$('.modal-overlay')), JSON.stringify(p));

    estado.falha = true;
    await abrirRoteiro(page);
    await escolherNaLista(page, '.acn-cet-topo', 'PICAPE INVENTADA');
    await clicar(page, 'Roteiro de montagem'); await espera(2500);
    t = await texto(page);
    confere('R11: leitura que falha é faixa vermelha e nunca "sem roteiro"', /Não foi possível ler o roteiro deste carro/.test(t) && !/Sem roteiro|0 de 2/.test(t), t);
    estado.falha = false;

    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await abrirRoteiro(page); await escolherCarro(page);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    confere('R12: no celular a página não rola para o lado', sobra <= 1, String(sobra));
    await foto(page, 'roteiro_celular');
    confere('Sem erro de página', falhasDePagina.length === 0, falhasDePagina.join(' | '));
  } catch (e) { falhas++; console.log('FALHOU com erro: ' + e.message); await foto(page, 'roteiro_erro').catch(() => {}); }
  finally {
    await ctx.browser.close();
    console.log(`\n${ok} OK, ${falhas} falha(s)`);
    process.exit(falhas ? 1 : 0);
  }
})();
