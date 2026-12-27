// Testa o que mudou na etapa 31 (primeira fatia): as janelas que ainda eram antigas, as perguntas, os avisos, o menu ⋯. Vitrine com dados inventados: nada sai para o banco.
//   BASE=http://localhost:5230/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/visual_novo/teste_sobras.cjs     SO=funcao|layout   FOTOS=<pasta>
const fs = require('fs'), path = require('path'), puppeteer = require('puppeteer-core');
const { medir } = require('./medir.cjs');
const URL_ = (process.env.BASE || 'http://localhost:5230/ACN/') + 'ferramentas/visual_novo/vitrine/sobras.html';
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (n, ok, x) => { if (ok) certos++; else erros.push(n + (x !== undefined ? ' → ' + JSON.stringify(x).slice(0, 400) : '')); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const unidade = (id, opl, x) => ({ id, opl, status_geral: 'Em Espera PCP', fluxo_entrega: 'adaptacao_matriz', tipo_projeto: 'Viatura', excluida_em: null, veiculo_chegou_em: null, modelo: 'Carro Inventado', placa: 'TST1A2' + id.slice(-1), chassi: '', cliente_nome: 'PREFEITURA INVENTADA', ...x });
const DADOS = {
  oples: [unidade('op1', 'A9001.2612/01'), unidade('op2', 'A9001.2612/02'), unidade('op3', 'A9001.2612/03')],
  clientes: [{ id: 'c1', nome: 'PREFEITURA INVENTADA', tipo: 'PJ', documento: '00.000.000/0001-00', empresa: 'Secretaria', telefones: [{ numero: '(48) 3000-0000' }], emails: [{ email: 'compras@teste.invalid' }], cidade: 'Cidade Modelo' }, { id: 'c2', nome: 'Pessoa de Exemplo', tipo: 'PF', telefones: [], emails: [] }],
  logs_movimentacao_opl: [{ data_hora: '2026-12-20T13:00:00Z', setor: 'Comercial', evento: 'OP excluída', usuario_nome: 'Pessoa Inventada' }],
  pcp_pedidos_compra: [{ id: 'p1', numero_pedido: 'PC-00001', status: 'Em Andamento', descricao_material: 'Compra inventada', criado_em: '2026-12-20T13:00:00Z', itens: [], vencedoras: [] }],
  fipe_marcas: [{ id: 'm1', nome: 'Marca Inventada' }],
};
async function pagina(browser, qual, { l = 1366, a = 820, toque = false, escuro = false, falha = null } = {}) {
  const p = await (await browser.createBrowserContext()).newPage(); p.falhas = []; p.gravou = [];
  await p.setViewport({ width: l, height: a, isMobile: toque, hasTouch: toque });
  p.on('pageerror', e => p.falhas.push(String(e.message || e)));
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = new URL(r.url()); if (u.hostname === 'localhost') return r.continue();
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, authorization, apikey, content-type, prefer, x-client-info, accept-profile, content-profile', 'Access-Control-Allow-Methods': '*', 'Access-Control-Expose-Headers': '*' };
    if (r.method() === 'OPTIONS') return r.respond({ status: 200, headers: cors });
    const tab = u.pathname.split('/').pop(), um = /vnd\.pgrst\.object/.test(r.headers().accept || '');
    if (!/^(GET|HEAD)$/.test(r.method())) { p.gravou.push({ tab, m: r.method(), corpo: r.postData() }); const c = JSON.parse(r.postData() || 'null'), linha = { id: 'novo', ...(Array.isArray(c) ? c[0] : c) }; return r.respond({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(um ? linha : /\/rpc\//.test(u.pathname) ? {} : [linha]) }); }
    if (falha && falha.test(tab)) return r.respond({ status: 400, headers: cors, contentType: 'application/json', body: '{"message":"falha de prova"}' });
    const d = DADOS[tab] || []; return r.respond({ status: 200, headers: { ...cors, 'Content-Range': `0-${d.length}/${d.length}` }, contentType: 'application/json', body: JSON.stringify(um ? d[0] || {} : d) });
  });
  await p.goto(URL_ + (escuro ? '?escuro' : '') + '#' + qual, { waitUntil: 'load' });
  await p.waitForSelector('#tela', { timeout: 40000 }).catch(() => { throw new Error('não montou: ' + p.falhas.join(' | ')); });
  await p.evaluate(() => document.fonts.ready); await espera(500);
  const porta = { cancelamentos: 'Responder', chegada: 'Chegaram outros', prometida: 'Mudar' }[qual];
  if (porta) await clicar(p, '#tela button', porta);
  await espera(300); return p;
}
const clicar = async (p, s, t, ms = 250) => { const ok = await p.evaluate((x, q) => { const e = [...document.querySelectorAll(x)].filter(b => b.getClientRects().length).find(b => b.innerText.trim().startsWith(q) || b.getAttribute('aria-label') === q); e?.click(); return !!e; }, s, t); if (!ok) throw new Error(`não achei ${s} ${t}: ` + await p.evaluate(x => [...document.querySelectorAll(x)].map(b => b.innerText).join('|').slice(0, 300), s)); await espera(ms); };
const por = (p, s, v) => p.evaluate((x, t) => { const c = document.querySelector(x), P = c.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(c, t); c.dispatchEvent(new Event('input', { bubbles: true })); }, s, v);
const txt = (p, s) => p.evaluate(x => [...document.querySelectorAll(x)].map(e => e.innerText).join(' ‖ ').replace(/\s+/g, ' '), s);
const ha = (p, s) => p.evaluate(x => !!document.querySelector(x), s);
const fora = async p => { await p.mouse.click(3, 300); await espera(400); };
const J = '.acn-vn-janela', D = '.acn-dialogo';
const JANELAS = ['cancelamentos', 'chegada', 'prometida', 'excluida', 'comprasos', 'cliente', 'buscacliente', 'compra', 'veiculo', 'veiculoeditar'];

const FUNCAO = {
  async abreEFecha(b) { await Promise.all([JANELAS.slice(0, 5), JANELAS.slice(5)].map(async l => { for (const q of l) {
    const p = await pagina(b, q);
    confere(q + ': é a janela nova, uma só', await p.evaluate(() => document.querySelectorAll('.modal-overlay').length === 1 && !!document.querySelector('.modal-overlay.acn-vn > .acn-vn-janela[role=dialog]')));
    confere(q + ': tem nome para o leitor de tela', await p.evaluate(() => { const j = document.querySelector('.acn-vn-janela'); return !!(j.getAttribute('aria-label') || document.getElementById(j.getAttribute('aria-labelledby'))?.innerText); }));
    await clicar(p, J + ' .acn-fechar', 'Fechar'); confere(q + ': o X fecha', !(await ha(p, J)));
    const r = await pagina(b, q); await fora(r); confere(q + ': clicar fora sem mexer fecha sem perguntar', !(await ha(r, J)) && !(await ha(r, D)), await txt(r, D));
    confere(q + ': sem erro de página', !p.falhas.length && !r.falhas.length, [...p.falhas, ...r.falhas]);
    await p.browserContext().close(); await r.browserContext().close();
  } })); },
  async prometida(b) {
    const p = await pagina(b, 'prometida'); await por(p, '#prometida-data', '2027-02-10'); await por(p, '#prometida-motivo', 'oi'); await clicar(p, J + ' button', 'Gravar');
    confere('prometida: motivo curto não grava', !p.gravou.length && /5 letras/.test(await txt(p, J)), await txt(p, J));
    await fora(p); confere('prometida: com algo digitado pergunta', /Salvar e fechar/.test(await txt(p, D)), await txt(p, D)); await clicar(p, D + ' button', 'Continuar');
    await clicar(p, J + ' label', 'Dias depois'); confere('prometida: troca para dias', await ha(p, '#prometida-dias') && !(await ha(p, '#prometida-data'))); await por(p, '#prometida-dias', '30x'); confere('prometida: só dígitos', await p.$eval('#prometida-dias', e => e.value) === '30');
    await por(p, '#prometida-motivo', 'combinado com o cliente'); await clicar(p, J + ' button', 'Gravar', 700); confere('prometida: grava pela função do banco e fecha', p.gravou.some(g => g.tab === 'op_prometida_gravar') && !(await ha(p, J)), p.gravou);
  },
  async chegada(b) {
    const p = await pagina(b, 'chegada'); const n = () => p.evaluate(() => document.querySelectorAll('.acn-vn-janela input[type=checkbox]').length);
    confere('chegada: lista as unidades', await n() === 3, await n()); confere('chegada: sem marcar, Registrar fica desligado', await p.evaluate(() => [...document.querySelectorAll('.acn-vn-janela .acn-modal-rodape button')].find(x => /Registrar/.test(x.innerText)).disabled));
    await clicar(p, J + ' button', 'Marcar todas'); confere('chegada: marca todas e conta', /Registrar a chegada de 3/.test(await txt(p, J)), await txt(p, J));
    const f = await pagina(b, 'chegada', { falha: /^oples$/ }); confere('chegada: leitura recusada avisa', /Não foi possível ler as unidades/.test(await txt(f, J)), await txt(f, J));
  },
  async cancelamentos(b) {
    const p = await pagina(b, 'cancelamentos'); confere('cancelamentos: um cartão por OP, com quem pediu e por quê', await p.evaluate(() => document.querySelectorAll('[data-op]').length) === 2 && /Pedido por Outra Pessoa.*o cliente desistiu/.test(await txt(p, J)));
    await clicar(p, J + ' button', 'Não cancelar'); confere('cancelamentos: pede o motivo por cima', /Por que NÃO cancelar/.test(await txt(p, D))); await clicar(p, D + ' button', 'Cancelar'); confere('cancelamentos: desistir não grava', !p.gravou.length && await ha(p, J));
    await clicar(p, J + ' button', 'Não cancelar'); await por(p, D + ' input', 'segue a venda normal'); await clicar(p, D + ' button', 'Confirmar', 700); confere('cancelamentos: responde pela função do banco', p.gravou.some(g => g.tab === 'op_negar_cancelamento'), p.gravou);
  },
  async cliente(b) {
    const p = await pagina(b, 'cliente'); confere('cliente: PF mostra a empresa vinculada', /Empresa Vinculada/i.test(await txt(p, J))); await clicar(p, J + ' button', 'Pessoa Jurídica'); confere('cliente: PJ mostra o nome fantasia', /Nome Fantasia/i.test(await txt(p, J)) && !/Empresa Vinculada/i.test(await txt(p, J)));
    await clicar(p, J + ' button', 'Criar e Selecionar', 700); confere('cliente: grava e escolhe', p.gravou.some(g => g.tab === 'clientes' && /Cliente Novo/i.test(g.corpo)) && await p.evaluate(() => !!window.escolheu && window.fechou), p.gravou);
    const q = await pagina(b, 'buscacliente'); confere('buscar: a tabela com os clientes', await q.evaluate(() => document.querySelectorAll('.acn-vn-janela tbody tr').length) === 2); confere('buscar: o campo fica à vista ao rolar', await q.evaluate(() => { const c = document.querySelector('.acn-vn-janela-corpo'), l = c.querySelector('tbody'); for (let i = 0; i < 40; i++) l.append(l.rows[0].cloneNode(true)); c.scrollTop = 900; const r = c.querySelector('input').getBoundingClientRect(), e = document.elementFromPoint(r.x + 20, r.y + 10); return c.scrollTop > 300 && e === c.querySelector('input'); })); await q.evaluate(() => { document.querySelector('.acn-vn-janela-corpo').scrollTop = 0; });
    await clicar(q, J + ' button', 'Selecionar'); confere('buscar: escolhe', await q.evaluate(() => window.escolheu?.id) === 'c1'); await clicar(q, J + ' button', 'Criar novo'); confere('buscar: criar novo', await q.evaluate(() => window.criar === true));
  },
  async compra(b) {
    const p = await pagina(b, 'compra'); confere('compra: a caixa do lote', /vale para o lote inteiro \(10 veículos\)/.test(await txt(p, J)) && /Sugerir pelo que foi vendido/.test(await txt(p, J)));
    await clicar(p, J + ' button', 'Enviar para Compras'); confere('compra: vazia não envia e diz o que falta', !p.gravou.length && await ha(p, J + ' .acn-faixa'), await txt(p, J + ' .acn-faixa'));
    await p.click(J + ' .acn-check input'); await espera(200); confere('compra: marcar o lote muda a explicação', /cada quantidade é multiplicada por 10/.test(await txt(p, J))); await fora(p); confere('compra: clicar fora com mudança pergunta, sem salvar (é ação)', /Fechar sem salvar/.test(await txt(p, D)) && !/Salvar e fechar/.test(await txt(p, D)), await txt(p, D));
  },
  async veiculo(b) {
    const p = await pagina(b, 'veiculo'); await clicar(p, J + ' button', 'Cadastrar'); confere('veículo: sem nome avisa e não grava', !p.gravou.length && /Informe a marca e o nome/.test(await txt(p, '.acn-aviso')));
    await clicar(p, J + ' button', 'não está na FIPE'); await por(p, J + ' input[placeholder^="Ex.: Yamaha"]', 'Marca'); await por(p, J + ' input[placeholder^="Ex.: Nivus"]', 'Carro Novo'); await clicar(p, J + ' .acn-modal-rodape button', 'Cadastrar', 700); confere('veículo: à mão grava', p.gravou.some(g => g.tab === 'veiculos' && /Carro Novo/.test(g.corpo)), p.gravou);
    confere('veículo: o ano escolhido fica marcado', await p.evaluate(() => { const t = document.querySelector('#tela'), h = c => { const x = document.createElement('button'); x.className = 'acn-b acn-b-secundario acn-vcd-ano' + c; t.append(x); const s = getComputedStyle(x), v = s.backgroundColor + s.color; x.remove(); return v; }; return h('') !== h(' on'); }));
    const e = await pagina(b, 'veiculoeditar'); confere('veículo: a edição diz quantas OPs usam', /OP\(s\) ligada\(s\)/.test(await txt(e, J)) && /Salvar/.test(await txt(e, J + ' .acn-modal-rodape')), await txt(e, J));
  },
  async perguntas(b) {
    const p = await pagina(b, 'nada'), pedir = async (f, ...a) => { await p.evaluate((g, x) => { window.r = 'esperando'; window[g](...x).then(v => { window.r = v; }); }, f, a); await espera(150); }, r = () => p.evaluate(() => window.r);
    await pedir('confirmar', 'Gravar a data?'); confere('confirmar: foco no Confirmar', await p.evaluate(() => document.activeElement.innerText) === 'Confirmar'); await p.keyboard.press('Enter'); await espera(100); confere('confirmar: Enter responde sim', await r() === true);
    await pedir('confirmar', 'Excluir a linha?'); confere('confirmar: perigo diz Sim, continuar', /Sim, continuar/.test(await txt(p, D))); await p.keyboard.press('Escape'); await espera(100); confere('confirmar: Esc responde não', await r() === false);
    await pedir('confirmar', 'Seguir?'); await p.mouse.click(5, 5); await espera(150); confere('confirmar: clique fora responde não', await r() === false);
    await pedir('pedirTexto', 'Qual o motivo?', 'antes'); await p.keyboard.type('novo'); await p.keyboard.press('Enter'); await espera(100); confere('texto: substitui o que vinha e Enter grava', await r() === 'novo', await r());
    await pedir('escolher', 'Para onde?', [{ id: 'a', rotulo: 'Caminho A', principal: true }, { id: 'b', rotulo: 'Caminho B' }]); await clicar(p, D + ' button', 'Caminho B'); confere('escolher: devolve o escolhido', await r() === 'b');
    await pedir('escolher', 'Para onde?', [{ id: 'a', rotulo: 'Caminho A' }]); await clicar(p, D + ' button', 'Voltar sem gravar'); confere('escolher: voltar devolve nada', await r() === null);
    await pedir('perguntarSaida', { podeSalvar: true, salvarDesligado: true }); confere('saída: Salvar desligado se falta algo', await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].find(x => /Salvar e fechar/.test(x.innerText)).disabled)); await clicar(p, D + ' button', 'Fechar sem salvar'); confere('saída: descartar', await r() === 'descartar');
    await p.evaluate(() => { window.mostrarAviso('Não foi possível gravar'); window.mostrarAviso('Não foi possível gravar'); window.mostrarAviso('Informe o motivo'); window.mostrarAviso('Data gravada', 'ok'); window.mostrarAviso('Só um recado', 'info'); }); await espera(250);
    confere('avisos: o erro repetido aparece uma vez', await p.evaluate(() => document.querySelectorAll('.acn-aviso').length) === 4); confere('avisos: Fechar todos conta', /Fechar todos \(4\)/.test(await txt(p, '.acn-avisos')));
    await clicar(p, '.acn-aviso.tom-erro button', 'Fechar aviso'); confere('avisos: o X fecha só aquele', await p.evaluate(() => document.querySelectorAll('.acn-aviso').length) === 3); await clicar(p, '.acn-avisos button', 'Fechar todos'); confere('avisos: Fechar todos', !(await ha(p, '.acn-aviso')));
  },
};
const PERFIS = [['computador', {}], ['escuro', { escuro: true }], ['tablet', { l: 820, a: 1180, toque: true }], ['celular', { l: 390, a: 844, toque: true }], ['celular-escuro', { l: 360, a: 740, toque: true, escuro: true }]];
async function layout(b, [nome, o]) {
  for (const q of [...JANELAS, 'avisos', 'confirma', 'saida', 'menu']) {
    const p = await pagina(b, JANELAS.includes(q) ? q : 'nada', o); let raiz = J;
    if (q === 'avisos') { raiz = '.acn-aviso, .acn-avisos-limpar'; await p.evaluate(() => { window.mostrarAviso('Não foi possível gravar a data prometida.\nO banco respondeu que outra pessoa mudou a OP antes.'); window.mostrarAviso('Informe o motivo'); window.mostrarAviso('Data gravada', 'ok'); window.mostrarAviso('Só um recado', 'info'); }); }
    if (q === 'confirma') { raiz = D; await p.evaluate(() => { window.confirmar('Excluir a formação de preços inteira, com todas as versões que ela tem?\nEsta ação fica no histórico.'); }); }
    if (q === 'saida') { raiz = D; await p.evaluate(() => { window.perguntarSaida({ podeSalvar: true, salvarDesligado: false }); }); }
    if (q === 'menu') { raiz = '.acn-menu'; await clicar(p, '#tela button', 'Mais ações'); }
    await espera(700); if (FOTOS) await p.screenshot({ path: path.join(FOTOS, `${q}-${nome}.png`) });
    confere(`${q} ${nome}: aparece`, await ha(p, raiz.split(',')[0])); const r = await medir(p, raiz); confere(`${q} ${nome}: contraste, letra, alvo e corte`, !r.length, r); await p.browserContext().close();
  }
}
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox'] });
  const tarefas = [...(process.env.SO === 'layout' ? [] : Object.entries(FUNCAO).map(([n, f]) => [n, () => f(b)])), ...(process.env.SO === 'funcao' ? [] : PERFIS.map(x => ['layout ' + x[0], () => layout(b, x)]))];
  const fila = [...tarefas];
  await Promise.all(Array.from({ length: 5 }, async () => { for (let t; (t = fila.shift());) await t[1]().catch(e => erros.push(t[0] + ': ' + String(e.message || e).slice(0, 400))); }));
  await b.close(); for (const e of erros) console.log('ERRO ' + e); console.log(`${certos} conferências certas, ${erros.length} erradas`); process.exit(erros.length ? 1 : 0);
})();
