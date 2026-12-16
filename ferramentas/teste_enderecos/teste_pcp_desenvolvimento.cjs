// PCP 3.3 (D10, 16/12/2026): o pedido de desenvolvimento com "preciso para", responsável e aviso; a linha na triagem; a previsão e a entrega pela Engenharia. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_desenvolvimento.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const ENG = { id: uuid(101), nome: 'ZZ ENGENHEIRO', email: 'zze@acn.invalid', ativo: true, perfil: 'Engenharia', abas_permitidas: ['engenharia'] };
const DO_PCP = { id: uuid(102), nome: 'ZZ DO PCP', email: 'zzp@acn.invalid', ativo: true, perfil: 'PCP', abas_permitidas: ['pcp'] };
const NOVO = uuid(103), PEDIDO = uuid(104), IT1 = uuid(105), IT2 = uuid(106);
const OP = { id: uuid(107), opl: 'ZZ107', opl_norm: 'zz107', cliente_nome: 'ZZ Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP',
  data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: null, itens_vendidos: [{ nome: 'ZZ SUPORTE', quantidade: 1 }], bom_itens: [] };
const DEMANDA = { id: PEDIDO, opl_id: OP.id, opl_ids: [OP.id], numero_opl: 'ZZ107', titulo: 'Desenvolvimento — ZZ107', origem: 'pcp', concluida: false, situacao: 'ativa', etapas: [], anexos: [], historico: [], mudancas: [],
  solicitado_por_setor: 'PCP', criado_por_nome: 'ZZ DO PCP', criado_em: '2026-12-15T12:00:00Z', atualizado_em: '2026-12-15T12:00:00Z', preciso_para: '2026-12-22', previsao_entrega: null, prioridade: 'OP parada', responsavel_pedido_id: ENG.id };
let itens = [
  { id: IT1, desenvolvimento_id: PEDIDO, tipo: 'suporte', descricao: 'ZZ suporte do rack', situacao: 'entregue', atualizado_em: '2026-12-15T12:00:00Z', criado_em: '2026-12-15T12:00:00Z' },
  { id: IT2, desenvolvimento_id: PEDIDO, tipo: 'chicote', descricao: 'ZZ chicote do teto', situacao: 'em_andamento', atualizado_em: '2026-12-15T12:00:00Z', criado_em: '2026-12-15T12:01:00Z' },
];

const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: [OP] };
    if (u.includes('id=eq.' + OP.id)) return { body: obj ? OP : [OP] };
    if (u.includes('id=in.')) return { body: u.includes(OP.id) ? [OP] : [] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/auth_usuarios\?/.test(url) && /ativo=eq\.true/.test(u)) return { body: [ENG, DO_PCP] };
  if (/\/rest\/v1\/notificacoes_responsaveis\?/.test(url)) return { body: [{ perfil: 'PCP', usuario_id: DO_PCP.id }] };
  if (/\/rest\/v1\/engenharia_desenvolvimento_itens\?/.test(url)) return { body: itens };
  if (/\/rest\/v1\/engenharia_desenvolvimento\?/.test(url)) {
    if (u.includes('id=eq.' + PEDIDO)) return { body: obj ? DEMANDA : [DEMANDA] };
    return { body: [DEMANDA] };
  }
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/rpc\/pcp_pedir_desenvolvimento/.test(url)) return { body: NOVO };
  if (/\/rest\/v1\/rpc\//.test(url)) return null;
  if (/\/rest\/v1\/engenharia_desenvolvimento_itens\?/.test(url) && metodo === 'PATCH') { itens = itens.map((i) => (i.id === IT2 ? { ...i, situacao: 'entregue' } : i)); return { body: [{ id: IT2 }] }; }
  if (/\/rest\/v1\/engenharia_desenvolvimento\?/.test(url) && metodo === 'PATCH') return { body: [{ id: PEDIDO }] };
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};
const corpos = (gravacoes, re) => gravacoes.filter((g) => re.test(g.url) && g.metodo !== 'GET').map((g) => String(g.corpo || ''));
const clicar = (page, re, raiz = 'body') => page.evaluate((s, r) => { const b = [...document.querySelectorAll(`${r} button, ${r} [role="menuitem"]`)].find((x) => new RegExp(s, 'i').test(x.innerText.trim())); if (!b) return false; b.click(); return true; }, re, raiz);

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1500, altura: 950 });
  page.on('dialog', (d) => d.accept());

  console.log('\n1) a triagem mostra quantos de quantos e a previsão');
  await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => document.querySelector('[data-teste="desenv-pcp"]'), { timeout: 30000 }).catch(() => {}); await espera(1500);
  const linha = await page.evaluate(() => document.querySelector('[data-teste="desenv-pcp"]')?.innerText || '');
  confere('"Desenv.: 1 de 2 · preciso 22/12"', /Desenv\.: 1 de 2 · preciso 22\/12/.test(linha), linha);

  console.log('\n2) o PCP pede desenvolvimento: prazo pronto, responsável, função do banco e aviso');
  await page.evaluate(() => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.innerText.includes('ZZ107')); [...tr.querySelectorAll('button')].pop().click(); }); await espera(800);
  confere('o menu abre o pedido', await clicar(page, '^Solicitar desenvolvimento à Engenharia$')); await espera(2000);
  confere('o "preciso para" vem com o prazo da OP', (await page.$eval('#pcp-preciso', (e) => e.value)) === '2027-01-15');
  confere('"OP parada" começa desmarcada sem o carro aqui', !(await page.$eval('.acn-sdv-parada input', (e) => e.checked)));
  const opcoes = await page.evaluate(() => [...document.querySelectorAll('#pcp-responsavel option')].map((o) => o.textContent));
  confere('os responsáveis são da Engenharia', JSON.stringify(opcoes) === JSON.stringify(['— avisar toda a Engenharia —', 'ZZ ENGENHEIRO']), opcoes);
  await page.type('.acn-sdv-desc', 'ZZ suporte novo');
  await page.click('.acn-sdv-parada input'); await page.select('#pcp-responsavel', ENG.id);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'desenv_1_pedido.png') });
  await clicar(page, '^ENVIAR PEDIDO À ENGENHARIA$', '.modal-overlay'); await espera(4000);
  const rpc = corpos(gravacoes, /rpc\/pcp_pedir_desenvolvimento/)[0] || '';
  confere('grava pela função, com prazo, prioridade, responsável, item e histórico', /"preciso_para":"2027-01-15"/.test(rpc) && /"prioridade":"OP parada"/.test(rpc) && rpc.includes(`"responsavel_pedido_id":"${ENG.id}"`) && /"descricao":"ZZ suporte novo"/.test(rpc) && /preciso para 15\/01\/2027/.test(rpc), rpc);
  confere('e nada de insert direto', corpos(gravacoes, /\/rest\/v1\/engenharia_desenvolvimento(\?|$)/).length === 0);
  const mencao = corpos(gravacoes, /\/rest\/v1\/mencoes/).join(' ');
  confere('o responsável é avisado, e o aviso abre o pedido', mencao.includes(ENG.id) && mencao.includes('"contexto":"desenvolvimento"') && mencao.includes(NOVO) && /preciso para 15\/01\/2027 — OP parada/.test(mencao), mencao);

  console.log('\n3) a Engenharia: prazo, previsão e entrega avisando o PCP');
  await page.goto(BASE + '#/engenharia/projeto/' + PEDIDO, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForSelector('[data-teste="pedido-prazo"]', { timeout: 30000 }); await espera(2500);
  const topo = await page.evaluate(() => document.querySelector('[data-teste="pedido-prazo"]').innerText);
  confere('a janela diz o "preciso para", a "OP parada" e o responsável', /Preciso para 22\/12\/2026/.test(topo) && /OP parada/.test(topo) && /Responsável: ZZ ENGENHEIRO/.test(topo), topo);
  await page.$eval('[data-teste="pedido-prazo"] input[type="date"]', (e) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(e, '2026-12-20'); e.dispatchEvent(new Event('input', { bubbles: true })); });
  await espera(600);
  confere('mudou a previsão: aparece "Salvar previsão"', await clicar(page, '^Salvar previsão$', '[data-teste="pedido-prazo"]')); await espera(2000);
  confere('salvo, o botão some', !(await page.evaluate(() => [...document.querySelectorAll('[data-teste="pedido-prazo"] button')].some((b) => /Salvar previsão/i.test(b.innerText)))));
  confere('a previsão é gravada no pedido', corpos(gravacoes, /\/rest\/v1\/engenharia_desenvolvimento\?/).some((c) => /"previsao_entrega":"2026-12-20"/.test(c)), corpos(gravacoes, /engenharia_desenvolvimento/));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'desenv_2_engenharia.png') });
  const antes = gravacoes.length;
  confere('entregar o item em andamento', await clicar(page, '^Entregar$', '.acn-pdp')); await espera(5000);
  const aviso = corpos(gravacoes.slice(antes), /\/rest\/v1\/mencoes/).join(' ');
  confere('o PCP é avisado: 2 de 2 e pode liberar', aviso.includes(DO_PCP.id) && /Engenharia entregou/.test(aviso) && /ZZ chicote do teto/.test(aviso) && /2 de 2/.test(aviso) && /pode liberar a pendência/.test(aviso), aviso);

  confere('sem erro de tela', falhasDePagina.length === 0, falhasDePagina);
  await browser.close();
  console.log(`\n${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
