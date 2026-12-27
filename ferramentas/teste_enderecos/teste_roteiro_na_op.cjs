// Teste de NAVEGADOR do roteiro na OP (PLANO_ROTEIRO_MONTAGEM.md, fatia R2, 27/12/2026): a Adaptação vê, marca e conclui com o aviso. Dados INVENTADOS; a marcação e toda gravação são
// respondidas pelo próprio teste (só se confere o que SERIA gravado). Rode com SEM_BANCO=1, BASE e NODE_PATH com puppeteer-core. FOTOS=<pasta> guarda as fotos da tela.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const dados = require('../visual_novo/adaptacao_dados_inventados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK     ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra !== undefined ? '  → ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); } };
const certo = body => ({ status: 200, body });
const uid = n => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const V1 = uid(1), SIRENE = uid(11);

const OP = dados.O.hoje;   // em produção
OP.veiculo_id = V1;
OP.itens_vendidos = [{ item_id: SIRENE, nome: 'SIRENE INVENTADA', quantidade: 2 }, { item_id: uid(12), nome: 'BARRA INVENTADA', quantidade: 1 }];
const SEM_INICIAR = dados.O.atrasada;   // aguardando: vê, mas não marca
SEM_INICIAR.veiculo_id = V1; SEM_INICIAR.itens_vendidos = OP.itens_vendidos;

const etapa = (n, ordem, texto, extra = {}) => ({ id: uid(30 + n), veiculo_id: V1, item_id: SIRENE, ordem, texto, foto: null, materiais: [], tempo_min: null, atualizado_em: '2026-12-27T10:00:00+00:00', ...extra });
const ETAPAS = [
  etapa(1, 1, 'Passar o chicote pela coluna', { tempo_min: 20, materiais: [{ item_id: uid(21), codigo: '900', nome: 'CHICOTE INVENTADO', unidade: 'un' }] }),
  etapa(2, 2, 'Fixar a sirene no para-choque', { tempo_min: 45 }),
  etapa(3, 3, 'Testar o som'),
];
let marcas = [{ etapa_id: uid(31), em: '2026-12-27T12:00:00+00:00', por: 'Técnico Exemplo Um' }];
let estado = { falha: false, recusa: null };

const simular = (url, r) => {
  let u = url; try { u = decodeURIComponent(url); } catch { /* segue */ }
  if (/\/rest\/v1\/roteiro_etapas\?/.test(u)) return estado.falha ? { status: 500, body: { message: 'connection reset', code: 'XX000' } } : certo(ETAPAS);
  if (/rpc\/roteiro_marcas_da_op/.test(u)) { const op = JSON.parse((r && r.postData()) || '{}').p_opl; return certo(op === OP.id ? marcas : []); }
  if (/\/rest\/v1\/cadastro_itens\?/.test(u)) return certo([]);
  return dados.simular(url, r);
};
const gravar = (url, metodo, corpo) => {
  if (/rpc\/roteiro_marcar/.test(url)) {
    if (estado.recusa) { const x = estado.recusa; estado.recusa = null; return { status: 400, body: x }; }
    const p = JSON.parse(corpo).p;
    marcas = marcas.filter(m => m.etapa_id !== p.etapa_id);
    if (p.marcar) marcas.push({ etapa_id: p.etapa_id, em: '2026-12-27T13:00:00+00:00', por: 'ZZTESTE' });
    return certo({ ok: true });
  }
  return { status: metodo === 'POST' ? 201 : 200, body: [{ id: (url.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }] };
};

const texto = (page, s) => page.evaluate(x => [...document.querySelectorAll(x)].map(e => e.innerText).join(' ‖ ').replace(/\s+/g, ' '), s);
const clicar = (page, rotulo, dentro) => page.evaluate((r, d) => {
  const raiz = d ? [...document.querySelectorAll(d)].pop() : document;
  if (!raiz) return false;
  const b = [...raiz.querySelectorAll('button,[role=menuitem]')].find(x => x.offsetParent !== null && ((x.innerText || '').trim().startsWith(r) || (x.getAttribute('aria-label') || '').startsWith(r)));
  if (b && !b.disabled) { b.click(); return true; } return false;
}, rotulo, dentro || null);
const foto = async (page, nome) => { if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, nome + '.png') }); };
const caixas = page => page.$$eval('[data-teste="roteiro-da-op"] input[type="checkbox"], .modal-overlay input[type="checkbox"]', l => l.map(c => [c.checked, c.disabled]));
const abrirItem = (page, codigo) => page.evaluate(c => [...document.querySelectorAll('.acn-adp .acn-vn-item-abrir')].find(x => x.innerText.includes(c))?.click(), codigo);

(async () => {
  const ctx = await abrir({ largura: 1440, altura: 900, visaoDaProducao: 'lista', simular, escritaSimulada: gravar });
  const { page, gravacoes, falhasDePagina, alertas } = ctx;
  try {
    await page.goto(BASE + '#/producao?ver=lista', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('.acn-adp .acn-vn-item', { timeout: 90000 }); await espera(1500);
    await abrirItem(page, OP.opl); await espera(2000);
    let t = await texto(page, '[data-teste="roteiro-no-detalhe"]');
    confere('N1: o detalhe conta as etapas e o tempo previsto', /1 de 3 etapa\(s\) marcada\(s\) · previsto 1 h 05 min/.test(t), t);
    await clicar(page, 'Abrir o roteiro', '[data-teste="roteiro-no-detalhe"]'); await espera(1200);
    t = await texto(page, '.modal-overlay');
    confere('N2: a janela mostra o item (×2), as etapas em ordem, quem marcou e o que não tem roteiro', /SIRENE INVENTADA ×2/i.test(t) && t.indexOf('Passar o chicote') < t.indexOf('Fixar a sirene') && /Técnico Exemplo Um em/.test(t) && /Sem roteiro neste carro: BARRA INVENTADA/.test(t) && /previsto 1 h 05 min \(\+ 1 sem tempo\)/.test(t), t);
    let c = await caixas(page);
    confere('N3: a marcada vem marcada e todas podem ser marcadas', JSON.stringify(c) === '[[true,false],[false,false],[false,false]]', c);
    await foto(page, 'roteiro_op');
    await page.evaluate(() => [...document.querySelectorAll('.modal-overlay input[type="checkbox"]')][1].click()); await espera(1500);
    const g = gravacoes.filter(x => /rpc\/roteiro_marcar/.test(x.url)).map(x => JSON.parse(x.corpo).p);
    confere('N4: marcar manda a OP e a etapa certas', g.length === 1 && g[0].opl_id === OP.id && g[0].etapa_id === uid(32) && g[0].marcar === true, g);
    t = await texto(page, '.modal-overlay');
    confere('N4: a janela relê e mostra quem marcou', /2 de 3 etapa\(s\) marcada\(s\)/.test(t) && /ZZTESTE em/.test(t), t);
    confere('N4: o detalhe atrás também', /2 de 3/.test(await texto(page, '[data-teste="roteiro-no-detalhe"]')));
    estado.recusa = { code: 'RM022', message: 'As etapas se marcam com a produção iniciada (a OP não está em produção agora).' };
    await page.evaluate(() => [...document.querySelectorAll('.modal-overlay input[type="checkbox"]')][2].click()); await espera(1200);
    confere('N5: a recusa do banco aparece em português e a caixa volta', /produção iniciada/.test(await page.evaluate(() => document.body.innerText)) && !(await caixas(page))[2][0]);
    await clicar(page, 'Fechar', '.modal-overlay'); await espera(800);
    confere('N5: fechar não pergunta se salva', !(await page.$('.modal-overlay')), await texto(page, '.modal-overlay, .acn-dialogo'));

    // concluir: a pergunta diz o que falta e não trava
    await clicar(page, 'Concluir', '.acn-adp .acn-vn-detalhe'); await espera(2000);
    const pergunta = await texto(page, '.acn-dialogo, [role="alertdialog"]');
    confere('N6: a pergunta de concluir avisa a etapa sem marcar', /Roteiro de montagem: falta marcar 1 de 3 etapa\(s\)\./.test(pergunta), pergunta);
    await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo-btn')].find(b => /Confirmar|Sim/.test(b.innerText))?.click()); await espera(2500);
    const logs = gravacoes.filter(x => /logs_movimentacao_opl/.test(x.url)).map(x => x.corpo).join(' ');
    confere('N6: concluiu mesmo assim e o histórico guarda quantas ficaram', gravacoes.some(x => x.metodo === 'PATCH' && /\/oples\?/.test(x.url)) && /Roteiro: 2 de 3 etapa\(s\) marcada\(s\)\./.test(logs), logs);

    // sem iniciar: vê, mas não marca
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForSelector('.acn-adp .acn-vn-item', { timeout: 90000 }); await espera(1500);
    await abrirItem(page, SEM_INICIAR.opl); await espera(1500);
    await clicar(page, 'Mais ações', '.acn-adp .acn-vn-detalhe'); await espera(300);
    await clicar(page, 'Roteiro de montagem'); await espera(1500);
    t = await texto(page, '.modal-overlay'); c = await caixas(page);
    confere('N7: antes de iniciar, o roteiro abre pelo menu mas não se marca', /inicie a produção/.test(t) && c.length === 3 && c.every(x => x[1]), { t, c });
    await clicar(page, 'Fechar', '.modal-overlay'); await espera(500);

    estado.falha = true;
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForSelector('.acn-adp .acn-vn-item', { timeout: 90000 }); await espera(1500);
    await abrirItem(page, OP.opl); await espera(2000);
    t = await texto(page, '[data-teste="roteiro-no-detalhe"]');
    confere('N8: leitura que falha é faixa vermelha e nunca "sem roteiro"', /Não foi possível ler o roteiro/.test(t) && !/Sem roteiro escrito/.test(t), t);
    estado.falha = false;

    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForSelector('.acn-adp .acn-vn-item', { timeout: 90000 }); await espera(1500);
    await abrirItem(page, OP.opl); await espera(2000);
    await clicar(page, 'Abrir o roteiro'); await espera(1500);
    const sobra = await page.evaluate(() => { const j = document.querySelector('.modal-overlay [data-teste="roteiro-da-op"]') || document.querySelector('.modal-overlay'); return j ? Math.max(j.scrollWidth - j.clientWidth, document.documentElement.scrollWidth - window.innerWidth) : -1; });
    confere('N9: no celular a janela não rola para o lado', sobra >= 0 && sobra <= 1, sobra);
    await foto(page, 'roteiro_op_celular');
    confere('Sem erro de página', falhasDePagina.length === 0, falhasDePagina);
    if (alertas.length) console.log('avisos vistos:', alertas.join(' | ').slice(0, 300));
  } catch (e) { falhas++; console.log('FALHOU com erro: ' + e.message); await foto(page, 'roteiro_op_erro').catch(() => {}); }
  finally {
    await ctx.browser.close();
    console.log(`\n${ok} OK, ${falhas} falha(s)`);
    process.exit(falhas ? 1 : 0);
  }
})();
