// Clicar fora fecha a janela (14/12/2026), no navegador, com TODA gravação bloqueada e sem ler o banco.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_janela_fechar_fora.cjs
// Parte 1: janelas inventadas dentro da página real (as regras do ouvinte, uma a uma). Parte 2: telas de verdade (Clientes, Nova Licitação, Prestadores).
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + extra); } };

// monta uma janela inventada no corpo da página. `fechar` e `salvar` registram o que foi clicado; o salvar pode dar certo, errar ou fechar sozinho.
const PREPARO = () => {
  window.__j = {};
  window.__montar = (id, { corpo = '', rodape = '', attrs = '', cab = '<button type="button" class="acn-fechar" data-x aria-label="Fechar">✕</button>' } = {}) => {
    document.getElementById(id)?.remove();
    const o = document.createElement('div');
    o.id = id; o.className = 'modal-overlay'; o.style.cssText = 'position:fixed;inset:0;z-index:5000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.4)';
    if (attrs) attrs.split(' ').forEach(a => o.setAttribute(a, ''));
    o.innerHTML = `<div class="modal-box" style="background:#fff;width:420px;padding:12px"><div class="acn-modal-cab">${cab}</div><div class="acn-modal-corpo">${corpo}</div><div class="acn-modal-rodape">${rodape}</div></div>`;
    document.body.appendChild(o);
    window.__j[id] = { fechou: 0, salvou: 0 };
    o.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', () => { window.__j[id].fechou++; o.remove(); }));
    return o;
  };
};

const conta = (page, id) => page.evaluate((i) => window.__j[i], id);
const existe = (page, sel) => page.evaluate((s) => !!document.querySelector(s), sel);
const dialogo = (page) => page.evaluate(() => {
  const d = document.querySelector('.acn-dialogo-saida');
  return d ? { titulo: d.querySelector('h4').textContent, texto: [...d.querySelectorAll('p')].map(p => p.textContent).join(' '), botoes: [...d.querySelectorAll('button')].map(b => ({ t: b.textContent, off: b.disabled })) } : null;
});
const responder = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.acn-dialogo-saida button')].find(x => x.textContent === t); if (b) b.click(); return !!b; }, texto);
/** Clique de mouse de verdade no canto do fundo da janela. */
async function clicarFora(page, sel) {
  const r = await page.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x + 8, y: b.y + 8, no: document.elementFromPoint(b.x + 8, b.y + 8) === el }; }, sel);
  if (!r) return false;
  await page.mouse.click(r.x, r.y); await espera(350);
  return r.no;
}
const digitar = async (page, sel, texto) => { await page.click(sel); await page.keyboard.type(texto); };
const apagar = async (page, sel, n) => { await page.click(sel); await page.keyboard.press('End'); for (let i = 0; i < n; i++) await page.keyboard.press('Backspace'); };
const rotulos = (d) => (d ? d.botoes.map(b => b.t + (b.off ? ' (desligado)' : '')).join(' | ') : 'sem pergunta');

(async () => {
  const t = await abrir({ largura: 1300, altura: 850 });
  const { page, browser, gravacoes, falhasDePagina } = t;
  try {
    await page.goto(BASE + '#/inicio', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500);
    await page.evaluate(PREPARO);
    const SALVAR = '<button type="button" id="s" class="acn-b acn-b-primario">Salvar</button><button type="button" class="acn-b" data-x>Cancelar</button>';
    const montar = (id, o) => page.evaluate((i, x) => { window.__montar(i, x); }, id, o || {});

    console.log('1. Sem mexer: fecha direto');
    await montar('j1', { corpo: '<input id="j1a" value="x">', rodape: SALVAR });
    confere('o clique acerta o fundo', await clicarFora(page, '#j1'));
    confere('fecha sem perguntar, pelo botão da janela', !(await existe(page, '#j1')) && (await conta(page, 'j1')).fechou === 1 && !(await dialogo(page)));

    console.log('2. Digitou: pergunta antes');
    await montar('j2', { corpo: '<input id="j2a" value="">', rodape: SALVAR });
    await digitar(page, '#j2a', 'abc');
    await clicarFora(page, '#j2');
    let d = await dialogo(page);
    confere('pergunta com os três botões', d && rotulos(d) === 'Continuar na janela | Fechar sem salvar | Salvar e fechar', rotulos(d));
    confere('a janela continua aberta enquanto pergunta', await existe(page, '#j2'));
    await responder(page, 'Continuar na janela'); await espera(200);
    confere('"Continuar" deixa a janela com o que foi digitado', (await page.$eval('#j2a', e => e.value)) === 'abc' && !(await dialogo(page)));
    await apagar(page, '#j2a', 3);
    await clicarFora(page, '#j2');
    confere('apagou o que digitou: fecha sem perguntar', !(await existe(page, '#j2')) && !(await dialogo(page)));

    console.log('3. Fechar sem salvar');
    await montar('j3', { corpo: '<input id="j3a">', rodape: SALVAR });
    await digitar(page, '#j3a', 'abc'); await clicarFora(page, '#j3'); await responder(page, 'Fechar sem salvar'); await espera(300);
    confere('fecha pelo botão da janela, sem salvar', !(await existe(page, '#j3')) && (await conta(page, 'j3')).fechou === 1);

    console.log('4. Salvar e fechar');
    await montar('j4', { corpo: '<input id="j4a">', rodape: SALVAR });
    await page.evaluate(() => document.querySelector('#j4 #s').addEventListener('click', () => { window.__j.j4.salvou++; setTimeout(() => document.getElementById('j4').remove(), 300); }));
    await digitar(page, '#j4a', 'abc'); await clicarFora(page, '#j4'); await responder(page, 'Salvar e fechar'); await espera(900);
    confere('clica no Salvar da própria janela e ela fecha sozinha', (await conta(page, 'j4')).salvou === 1 && !(await existe(page, '#j4')));
    await montar('j5', { corpo: '<input id="j5a">', rodape: SALVAR });
    await page.evaluate(() => document.querySelector('#j5 #s').addEventListener('click', () => { window.__j.j5.salvou++; alert('Salvo com sucesso!'); }));
    await digitar(page, '#j5a', 'abc'); await clicarFora(page, '#j5'); await responder(page, 'Salvar e fechar'); await espera(1500);
    confere('salvou com aviso verde e a janela não fecha sozinha: o sistema fecha', (await conta(page, 'j5')).salvou === 1 && !(await existe(page, '#j5')), JSON.stringify(await conta(page, 'j5')));
    await montar('j6', { corpo: '<input id="j6a">', rodape: SALVAR });
    await page.evaluate(() => document.querySelector('#j6 #s').addEventListener('click', () => { window.__j.j6.salvou++; alert('Erro ao salvar: nome repetido'); }));
    await digitar(page, '#j6a', 'abc'); await clicarFora(page, '#j6'); await responder(page, 'Salvar e fechar'); await espera(1200);
    confere('o salvar falhou: a janela fica aberta', (await conta(page, 'j6')).salvou === 1 && (await existe(page, '#j6')));
    await page.evaluate(() => document.getElementById('j6').remove());
    await montar('j7', { corpo: '<input id="j7a">', rodape: '<button type="button" id="s" class="acn-b acn-b-primario" disabled>Salvar</button><button type="button" data-x>Cancelar</button>' });
    await digitar(page, '#j7a', 'a'); await clicarFora(page, '#j7'); d = await dialogo(page);
    confere('salvar desligado: aparece desligado, com o aviso do que falta', d && /Salvar e fechar \(desligado\)/.test(rotulos(d)) && /falta preencher/i.test(d.texto), rotulos(d) + ' / ' + (d && d.texto));
    await responder(page, 'Fechar sem salvar'); await espera(200);

    console.log('5. Janela de ação (sem salvar)');
    await montar('j8', { corpo: '<input id="j8a">', rodape: '<button type="button" class="acn-b acn-b-primario" id="ac">Confirmar compra</button><button type="button" data-x>Cancelar</button>' });
    await page.evaluate(() => document.querySelector('#ac').addEventListener('click', () => { window.__j.j8.salvou++; }));
    await digitar(page, '#j8a', 'a'); await clicarFora(page, '#j8'); d = await dialogo(page);
    confere('só oferece continuar ou fechar sem salvar', d && rotulos(d) === 'Continuar na janela | Fechar sem salvar', rotulos(d));
    await responder(page, 'Fechar sem salvar'); await espera(200);
    confere('a ação não roda', (await conta(page, 'j8')).salvou === 0 && !(await existe(page, '#j8')));

    console.log('6. Outras mudanças e o que não conta');
    await montar('j9', { corpo: '<input id="j9b" type="search"><input id="j9c" placeholder="Buscar item">', rodape: SALVAR });
    await digitar(page, '#j9b', 'x'); await digitar(page, '#j9c', 'y'); await clicarFora(page, '#j9');
    confere('digitar na busca não pergunta', !(await existe(page, '#j9')) && !(await dialogo(page)));
    await montar('j10', { corpo: '<div><button type="button" aria-pressed="true" id="a">ACN</button><button type="button" aria-pressed="false" id="b">DETECH</button></div>', rodape: SALVAR });
    await page.evaluate(() => { const [a, b] = [document.getElementById('a'), document.getElementById('b')]; a.onclick = () => { a.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-pressed', 'false'); }; b.onclick = () => { b.setAttribute('aria-pressed', 'true'); a.setAttribute('aria-pressed', 'false'); }; });
    await page.click('#b'); await clicarFora(page, '#j10');
    confere('escolher outra opção de botão pergunta', !!(await dialogo(page)));
    await responder(page, 'Continuar na janela'); await espera(200); await page.click('#a'); await clicarFora(page, '#j10');
    confere('voltar à opção de antes fecha sem perguntar', !(await existe(page, '#j10')) && !(await dialogo(page)));
    await montar('j11', { corpo: '<ul><li><button type="button" aria-label="Tirar o anexo">x</button></li></ul>', rodape: SALVAR });
    await page.click('#j11 [aria-label="Tirar o anexo"]'); await clicarFora(page, '#j11');
    confere('tirar uma linha pergunta', !!(await dialogo(page)));
    await responder(page, 'Fechar sem salvar'); await espera(200);
    await montar('j12', { corpo: '<input type="file" id="j12a">', rodape: SALVAR });
    const arq = await page.$('#j12a'); const tmp = require('os').tmpdir() + '/zzteste_anexo.txt'; require('fs').writeFileSync(tmp, 'x');
    await arq.uploadFile(tmp); await clicarFora(page, '#j12');
    confere('escolher um arquivo pergunta', !!(await dialogo(page)));
    await responder(page, 'Fechar sem salvar'); await espera(200);
    await montar('j13', { corpo: '<div id="bloco"><input id="j13n"><button type="button">Registrar</button></div>', rodape: SALVAR });
    await digitar(page, '#j13n', 'nota'); await clicarFora(page, '#j13'); d = await dialogo(page);
    confere('o que foi escrito num bloco com botão próprio não é gravado pelo salvar: não oferece', d && !/Salvar e fechar/.test(rotulos(d)) && /Registrar/.test(d.texto), rotulos(d) + ' / ' + (d && d.texto));
    await responder(page, 'Fechar sem salvar'); await espera(200);

    await montar('j13b', { corpo: '<input id="j13c" placeholder="Buscar cliente"><div id="res" style="cursor:pointer">Cliente ZZTESTE</div><p id="txt">texto parado</p>', rodape: SALVAR });
    await page.evaluate(() => { document.getElementById('res').addEventListener('mousedown', () => document.getElementById('res').remove()); });
    await digitar(page, '#j13c', 'zz'); await page.click('#txt'); await clicarFora(page, '#j13b');
    confere('buscar e clicar num texto parado não conta', !(await existe(page, '#j13b')) && !(await dialogo(page)));
    await montar('j13d', { corpo: '<input id="j13e" placeholder="Buscar cliente"><div id="res2" style="cursor:pointer">Cliente ZZTESTE</div>', rodape: SALVAR });
    await page.evaluate(() => { document.getElementById('res2').addEventListener('mousedown', () => { document.getElementById('res2').remove(); document.getElementById('j13e').value = ''; }); });
    await digitar(page, '#j13e', 'zz'); await page.click('#res2'); await clicarFora(page, '#j13d');
    confere('buscar e escolher um resultado conta, mesmo se a busca é limpa', !!(await dialogo(page)));
    await responder(page, 'Fechar sem salvar'); await espera(200);

    console.log('7. Quando o clique fora não faz nada');
    await montar('j14', { attrs: 'data-acn-nao-fecha', corpo: '<input id="j14a">', rodape: '<button type="button">Entendi</button>' });
    await digitar(page, '#j14a', 'a'); await clicarFora(page, '#j14');
    confere('janela obrigatória ("Entendi") não fecha nem pergunta', (await existe(page, '#j14')) && !(await dialogo(page)));
    await montar('j15', { corpo: '', rodape: '<button type="button" disabled>Salvando…</button><button type="button" data-x>Cancelar</button>' });
    await clicarFora(page, '#j15');
    confere('gravando: não fecha', (await existe(page, '#j15')) && (await conta(page, 'j15')).fechou === 0);
    await montar('j16', { corpo: '<input id="j16a" value="abc">', rodape: SALVAR });
    const box = await page.$eval('#j16 .modal-box', e => { const r = e.getBoundingClientRect(); return { x: r.x + 100, y: r.y + 60 }; });
    await page.mouse.move(box.x, box.y); await page.mouse.down(); await page.mouse.move(8, 8); await page.mouse.up(); await espera(300);
    confere('arrastar de dentro para fora não fecha', await existe(page, '#j16'));
    await page.mouse.move(8, 8); await page.mouse.down(); await page.mouse.move(box.x, box.y); await page.mouse.up(); await espera(300);
    confere('arrastar de fora para dentro também não fecha', await existe(page, '#j16'));
    await page.evaluate(() => document.getElementById('j16').remove());

    console.log('8. Tela de verdade: Clientes');
    await page.evaluate(() => document.querySelectorAll('[id^="j"].modal-overlay').forEach(e => e.remove()));   // as inventadas não podem cobrir as de verdade
    await page.evaluate(() => { location.hash = '#/clientes'; });
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent.includes('+ Novo Cliente')), { timeout: 20000 });
    const novoCliente = () => page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('+ Novo Cliente')).click());
    await novoCliente(); await page.waitForSelector('.modal-overlay input', { timeout: 10000 }); await espera(600);
    await clicarFora(page, '.modal-overlay');
    confere('novo cliente sem mexer: fecha direto', !(await existe(page, '.modal-overlay')) && !(await dialogo(page)));
    await novoCliente(); await page.waitForSelector('.modal-overlay input', { timeout: 10000 }); await espera(600);
    const primeiro = await page.evaluateHandle(() => [...document.querySelectorAll('.modal-overlay input')].find(i => i.type === 'text' || !i.type));
    await primeiro.click(); await page.keyboard.type('ZZTESTE cliente'); await clicarFora(page, '.modal-overlay'); d = await dialogo(page);
    confere('com o nome digitado, pergunta', !!d, rotulos(d));
    confere('oferece salvar e fechar (o formulário tem Salvar)', d && /Salvar e fechar/.test(rotulos(d)), rotulos(d));
    await responder(page, 'Continuar na janela'); await espera(200);
    confere('continuar mantém o nome', (await primeiro.evaluate(e => e.value)) === 'ZZTESTE cliente');
    await clicarFora(page, '.modal-overlay'); await responder(page, 'Fechar sem salvar'); await espera(400);
    confere('fechar sem salvar fecha', !(await existe(page, '.modal-overlay')) && !(await dialogo(page)));

    console.log('9. Tela de verdade: Nova licitação (a janela tem pergunta própria ao fechar)');
    await page.evaluate(() => { location.hash = '#/licitacoes'; });
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent.includes('Nova licitação')), { timeout: 20000 });
    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Nova licitação')).click());
    await page.waitForSelector('.acn-lic-nova input', { timeout: 10000 }); await espera(800);
    const campo = await page.evaluateHandle(() => [...document.querySelectorAll('.acn-lic-nova input')].find(i => i.type === 'text' || !i.type));
    await campo.click(); await page.keyboard.type('ZZTESTE'); await clicarFora(page, '.acn-lic-ov-nova'); d = await dialogo(page);
    confere('pergunta, com salvar (Criar Licitação)', d && /Salvar e fechar/.test(rotulos(d)), rotulos(d));
    await responder(page, 'Fechar sem salvar'); await espera(600);
    confere('fecha sem perguntar de novo "Fechar mesmo assim?"', !(await existe(page, '.acn-lic-nova')) && !(await existe(page, '.acn-dialogo')));

    console.log('10. Tela de verdade: Prestadores de terceiros (salvar de verdade, com a gravação bloqueada)');
    await page.evaluate(() => { location.hash = '#/terceiros/prestadores'; });
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent.includes('Cadastrar prestador')), { timeout: 20000 });
    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Cadastrar prestador')).click());
    await page.waitForSelector('.acn-tcv[role=dialog] input', { timeout: 10000 }); await espera(600);
    const nome = await page.evaluateHandle(() => [...document.querySelectorAll('.acn-tcv[role=dialog] input')].find(i => i.type === 'text' || !i.type));
    await nome.click(); await page.keyboard.type('ZZTESTE prestador'); await clicarFora(page, '.modal-overlay'); d = await dialogo(page);
    confere('a janela que não fechava no clique fora agora pergunta', !!d && /Salvar e fechar/.test(rotulos(d)), rotulos(d));
    const antes = gravacoes.length;
    await responder(page, 'Salvar e fechar'); await espera(1500);
    confere('"Salvar e fechar" chama o salvar da tela (a gravação foi bloqueada)', gravacoes.slice(antes).some(g => /terceiros_prestadores/.test(g.url) && /ZZTESTE prestador/.test(g.corpo || '')), JSON.stringify(gravacoes.slice(antes).map(g => g.url)));
    confere('como o salvar não passou, a janela fica aberta', await existe(page, '.acn-tcv[role=dialog]'));

    console.log('11. Sem erro de página');
    confere('nenhum erro de página', falhasDePagina.length === 0, falhasDePagina.join(' | '));
  } finally { await browser.close(); }
  console.log(`\nclicar fora (navegador): ${ok} conferências ok, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
