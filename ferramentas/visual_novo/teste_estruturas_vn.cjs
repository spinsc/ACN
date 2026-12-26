// Estrutura de instalação no visual novo (etapa 9, fatia 4): Engenharia › Estruturas e Admin › Estruturas. Só dados INVENTADOS; toda gravação é barrada e lida do corpo do pedido.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_estruturas_vn.cjs     SO=perguntas|material|regras|cobertura|falha|leitura|admin|layout     FOTOS=<pasta>
// As partes perguntas, material, regras, cobertura, falha e leitura rodam igual na tela de antes (sem as partes, elas não trocam de lugar): serve para comparar antes e depois.
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 900) : '')); };
let vez = Promise.resolve(); const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };

// ── os dados ─────────────────────────────────────────────────────────────────
const U = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const item = (n, codigo, nome, x = {}) => ({ id: U(n), codigo, nome, unidade: 'un', controla_estoque: false, eh_conjunto_instalacao: false, ativo: true, categoria: 'EXEMPLO', ...x });
const ITENS = [item(1, '1687', 'CONJUNTO ELÉTRICO', { eh_conjunto_instalacao: true }), item(2, '9001', 'BARRA DE EXEMPLO'), item(3, '9002', 'SIRENE DE EXEMPLO'), item(4, '9101', 'SUPORTE DE TETO DE EXEMPLO', { controla_estoque: true }),
  item(5, '9102', 'CHICOTE PRINCIPAL DE EXEMPLO COM UM NOME BEM COMPRIDO PARA CONFERIR A QUEBRA DE LINHA'), item(6, '9103', 'PARAFUSO DE EXEMPLO'), item(7, '9003', 'ITEM SEM ESTRUTURA')];
const curto = id => { const i = ITENS.find(x => x.id === id); return i && { id: i.id, codigo: i.codigo, nome: i.nome, unidade: i.unidade, controla_estoque: i.controla_estoque }; };
const VEICULOS = [{ id: U(50), marca: 'MARCA', modelo: 'MODELO UM', nome_exibicao: 'MARCA MODELO UM', tipo: 'carros', ativo: true }, { id: U(51), marca: 'MARCA', modelo: 'MODELO DOIS', nome_exibicao: 'MARCA MODELO DOIS', tipo: 'motos', ativo: true }];
const perg = (n, item_id, texto, x = {}) => ({ id: U(n), item_id, texto, tipo: 'opcoes', ordem: n, opcao_pai_id: null, quando_itens: null, quando_veiculo_tipo: null, quando_algum_item: null, quando_tambem_algum_item: null, cadastro_itens: item_id ? curto(item_id) : null, ...x });
const PERGUNTAS = [perg(100, null, 'O veículo é caracterizado?'), perg(101, null, 'Bateria frontal ou traseira?'), perg(102, U(2), 'Tem rack de teto?'), perg(103, U(2), 'O rack é alto?', { opcao_pai_id: U(204) }),
  perg(104, U(2), 'Quantos na frente?', { tipo: 'quantidade', quando_veiculo_tipo: ['motos'] }), perg(105, U(2), 'Vai na lateral?', { quando_itens: [U(3)] })];
const op = (n, p, rotulo, x = {}) => ({ id: U(n), pergunta_id: U(p), rotulo, ordem: n, auto_quando_itens: null, ...x });
const OPCOES = [op(200, 100, 'Caracterizado'), op(201, 100, 'Descaracterizado'), op(202, 101, 'Frontal'), op(203, 101, 'Traseira'), op(204, 102, 'Tem'), op(205, 102, 'Não tem', { auto_quando_itens: [U(3)] }), op(206, 103, 'Alto'), op(207, 103, 'Baixo')];
const mat = (n, x) => ({ id: U(n), veiculo_id: U(50), item_id: U(2), opcao_id: null, multiplicar_pergunta_id: null, quantidade: 1, acao: 'adicionar', ordem: n, ...x, material: curto(x.material_item_id) });
const MATERIAIS = [mat(300, { material_item_id: U(6), quantidade: 4 }), mat(301, { material_item_id: U(4), opcao_id: U(204) }), mat(302, { material_item_id: U(6), quantidade: 2, opcao_id: U(205), acao: 'remover' }), mat(303, { material_item_id: U(6), multiplicar_pergunta_id: U(104) })];
const REGRAS = [{ id: U(400), veiculo_id: U(50), nome: 'Chicote principal caracterizado', ordem: 0 }, { id: U(401), veiculo_id: U(50), nome: 'Suporte da sirene', ordem: 1 }];
const CONDICOES = [{ id: U(410), regra_id: U(400), tipo: 'resposta', opcao_id: U(200) }, { id: U(411), regra_id: U(400), tipo: 'resposta', opcao_id: U(202) }, { id: U(412), regra_id: U(401), tipo: 'item', item_id: U(3) }];
const RMAT = [{ id: U(420), regra_id: U(400), material_item_id: U(5), quantidade: 1, acao: 'adicionar', ordem: 0, material: curto(U(5)) }, { id: U(421), regra_id: U(401), material_item_id: U(6), quantidade: 2, acao: 'remover', ordem: 0, material: curto(U(6)) }];
const HIST = [{ id: U(500), module: 'estrutura', created_at: new Date().toISOString(), user_nome: 'PESSOA EXEMPLO', entity_type: 'veiculo_regras', entity_id: U(400), change_type: 'CREATE', field_name: null, old_value: null, new_value: null, metadata: { descricao: 'Criou a regra "Chicote principal caracterizado"', veiculo_id: U(50) } }];
const TABELAS = { cadastro_itens: ITENS, veiculos: VEICULOS, item_perguntas: PERGUNTAS, item_pergunta_opcoes: OPCOES, veiculo_item_materiais: MATERIAIS, veiculo_regras: REGRAS, veiculo_regra_condicoes: CONDICOES, veiculo_regra_materiais: RMAT, audit_log: HIST };
const ler = u => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const simular = (u, r, m) => {
  const t = (/\/rest\/v1\/(\w+)\?/.exec(u) || [])[1];
  if (/\/rpc\/estrutura_onde_item_e_usado/.test(u)) return { body: { perguntas_do_item: 4, regras_que_exigem_o_item: 0, material_por_carro_do_item: 4 } };
  if (!TABELAS[t]) return null;
  let l = TABELAS[t];
  for (const [k, v] of new URLSearchParams(u.split('?')[1])) {
    if (/^(select|order|limit|offset)$/.test(k)) continue;
    const x = ler(v), de = l0 => String(l0[k] ?? '');
    if (x.startsWith('eq.')) l = l.filter(i => de(i) === x.slice(3));
    else if (x.startsWith('in.(')) { const s = x.slice(4, -1).split(',').map(y => y.replace(/"/g, '')); l = l.filter(i => s.includes(de(i))); }
    else if (x === 'is.null') l = l.filter(i => i[k] == null); else if (x === 'not.is.null') l = l.filter(i => i[k] != null);
  }
  const off = +(/[?&]offset=(\d+)/.exec(u) || [])[1] || 0; l = l.slice(off);
  const cab = { 'content-range': `0-${Math.max(0, l.length - 1)}/${l.length}` };
  return { body: /object\+json/.test((r && r.headers && r.headers().accept) || '') ? l[0] || null : m === 'HEAD' ? [] : l, headers: cab };
};
const ESCRITA = (u, m, corpo, cab) => { const x = { id: U(900 + Math.floor(Math.random() * 90)) }; return /\/rpc\/estrutura_gravar_regra/.test(u) ? { body: U(999) } : { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };

// ── os gestos ────────────────────────────────────────────────────────────────
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, s, t, V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const escolher = async (p, onde, qual, busca) => {   // SelectBusca: rola antes (a rolagem fecha a lista), abre, digita e escolhe a primeira
  await p.evaluate((x, q, v) => [...document.querySelectorAll(x)].filter(eval(v)).find(b => b.innerText.trim().startsWith(q))?.scrollIntoView({ block: 'center' }), onde + ' .acn-selbusca-btn', qual, V); await espera(400);
  await clicar(p, onde + ' .acn-selbusca-btn', qual, 300); await p.type('.acn-selbusca-campo', busca); await espera(350); await p.keyboard.press('Enter'); await espera(700);
};
const parte = async (p, nome) => { if (await p.$('.acn-cet-partes')) await clicar(p, '.acn-cet-partes button', nome, 400); };
const campo = (p, s, v) => p.evaluate((x, val, vis) => { const e = [...document.querySelectorAll(x)].filter(eval(vis))[0]; const set = Object.getOwnPropertyDescriptor(e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set; set.call(e, val); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, v, V).then(() => espera(300));
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'est-' + n + '.png') }) : null);
const SIM = '.acn-dialogo-rodape .acn-dialogo-btn:not(.secundario)', NAO = '.acn-dialogo-rodape .acn-dialogo-btn.secundario', DIAL = '.acn-dialogo-campo';
const gravou = (t, m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo || 'null') }));
const semErro = t => confere('sem erro de página', !t.falhasDePagina.filter(x => !/SecurityError.*localStorage/.test(x)).length, t.falhasDePagina);
async function abrirEm(rota, o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, simular, escritaSimulada: ESCRITA, ...o }), p = t.page;
  if (o.escuro) await p.evaluateOnNewDocument(() => { localStorage.setItem('acn_dark', '1'); localStorage.setItem('darkMode', 'true'); });
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); if (o.escuro) await p.evaluate(() => document.body.classList.add('dark'));
  await p.waitForSelector('.acn-cet', { timeout: 40000 }); await espera(1200); return { ...t, p };
}
const veiculoUm = p => escolher(p, '.acn-cet', 'Procure o veículo', 'MODELO UM'), itemBarra = p => escolher(p, '.acn-cet', 'Procure o item', 'BARRA');

// ── as conferências ──────────────────────────────────────────────────────────
async function perguntas() {
  const t = await abrirEm('/engenharia/estruturas'), { p } = t, I = await p.$('[data-parte=item]') ? '[data-parte=item] ' : '#acn-cet-item ~ .acn-cet-perguntas ';   // na tela de antes as perguntas da OP ficavam em cima das do item
  try {
    confere('diz para que serve e onde fica cada coisa', /A pergunta fica no item e vale em qualquer carro/.test(await texto(p, '.acn-cet')));
    await parte(p, 'Perguntas da OP'); await foto(p, 'op'); confere('as perguntas da OP, com o uso de cada resposta', /O veículo é caracterizado\?/.test(await texto(p, '.acn-cet')) && /Caracterizado · 1 uso/.test(await texto(p, '.acn-cet')) && /Descaracterizado · sem uso/.test(await texto(p, '.acn-cet')), await texto(p, '.acn-cet'));
    await parte(p, 'Item vendido'); await itemBarra(p); await foto(p, 'item'); let x = await texto(p, '.acn-cet');
    confere('escolhe o item: perguntas dele e onde é usado', /Tem rack de teto\?/.test(x) && /Este item aparece em:/.test(x) && /O rack é alto\?/.test(x), x);
    confere('selos: numérica, só com e só em', /resposta numérica/.test(x) && /só com: 9002/.test(x) && /só em: Moto/.test(x), x); confere('sem veículo: pede o veículo para o material', /Escolha o veículo no alto da tela para ver e cadastrar o material/.test(x));
    await clicar(p, '.acn-cet button', 'abrir todas'); x = await texto(p, '.acn-cet'); confere('abrir todas mostra as respostas com os botões', /automática com 1 item/.test(x) && (await textos(p, '.acn-cet button')).filter(b => /^automática se/.test(b)).length >= 4, await textos(p, '.acn-cet button'));
    await clicar(p, '.acn-cet button', 'recolher todas'); confere('recolher todas', !(await textos(p, '.acn-cet button')).some(b => /^automática se/.test(b)));
    await clicar(p, I + '.acn-cet-perg-cab button', 'aparece só com', 500); confere('abre o editor "aparece só com"', /Aparece só quando estes itens forem vendidos juntos/.test(await texto(p, I + '.acn-cet-editor')));
    await escolher(p, I + '.acn-cet-editor', 'Acrescentar item', 'SIRENE'); await clicar(p, I + '.acn-cet-editor button', 'Salvar', 1200);
    let g = gravou(t, 'PATCH', /item_perguntas/)[0]; confere('grava os itens da condição', g && JSON.stringify(g.corpo.quando_itens) === JSON.stringify([U(3)]) && g.url.includes(U(102)), g);
    await clicar(p, I + '.acn-cet-perg-cab button', 'só para', 500); await clicar(p, I + '.acn-cet-editor button', 'Moto', 200); await foto(p, 'editor'); await clicar(p, I + '.acn-cet-editor button', 'Salvar', 1200); g = gravou(t, 'PATCH', /item_perguntas/)[1]; confere('grava o tipo de veículo', g && JSON.stringify(g.corpo.quando_veiculo_tipo) === '["motos"]', g);
    await clicar(p, I + '.acn-cet-perg-cab button', 'resposta', 700); await p.type(DIAL, 'Tem, baixo'); await clicar(p, SIM, '', 1200); g = gravou(t, 'POST', /item_pergunta_opcoes/)[0]; confere('cria a resposta', g && [].concat(g.corpo)[0].rotulo === 'Tem, baixo', g);
    await clicar(p, I + '.acn-cet-nova', 'pergunta de quantidade', 700); await p.type(DIAL, 'Quantos atrás?'); await clicar(p, SIM, '', 1200); g = gravou(t, 'POST', /item_perguntas/)[0]; confere('cria a pergunta de quantidade no item', g && [].concat(g.corpo)[0].tipo === 'quantidade' && [].concat(g.corpo)[0].item_id === U(2), g);
    await clicar(p, I + '.acn-cet-perg-cab button', 'Apagar a pergunta "Tem rack', 1200); confere('apagar diz o que leva junto', /Isto também apaga:.*2 linha|Isto também apaga/.test(await texto(p, '.acn-dialogo, .acn-dialogo-caixa, [role=alertdialog], [role=dialog]')), await texto(p, '[role=alertdialog], [role=dialog]')); await clicar(p, NAO, '', 500); confere('cancelar não apaga', !gravou(t, 'DELETE', /item_perguntas/).length);
    await clicar(p, '.acn-cet button', 'abrir todas'); await clicar(p, I + '.acn-cet-opcao button', 'automática se', 500); await escolher(p, I + '.acn-cet-editor', 'Acrescentar item', 'SIRENE'); await clicar(p, I + '.acn-cet-editor button', 'Salvar', 1200); g = gravou(t, 'PATCH', /item_pergunta_opcoes/)[0]; confere('grava a resposta automática', g && g.corpo.auto_quando_itens[0] === U(3), g);
    confere('cada mudança vai ao histórico', gravou(t, 'POST', /audit_log/).length >= 5, gravou(t, 'POST', /audit_log/).length);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function material() {
  const t = await abrirEm('/engenharia/estruturas'), { p } = t;
  try {
    await veiculoUm(p); await itemBarra(p); await foto(p, 'material'); let x = await texto(p, '.acn-cet');
    confere('material fixo e por resposta', /Sempre, neste carro \(2\)/i.test(x) && /Conforme a resposta \(2\)/i.test(x) && /Tem rack de teto\? → Tem/.test(x), x); confere('tira, usa e multiplica pela resposta', /− tira 2/.test(x) && /\+ usa 4/.test(x) && /× "Quantos na frente\?"/.test(x), x);
    await clicar(p, '.acn-cet-mat button', 'Adicionar', 600); confere('sem material não grava', !gravou(t, 'POST', /veiculo_item_materiais/).length);
    await escolher(p, '.acn-cet-mat', 'Material', 'SUPORTE'); await campo(p, '.acn-cet-mat input[placeholder=Qtd]', '3'); await clicar(p, '.acn-cet-mat button', 'Adicionar', 1300);
    let g = gravou(t, 'POST', /veiculo_item_materiais/)[0], c = g && [].concat(g.corpo)[0]; confere('grava a linha do veículo e do item', c && c.material_item_id === U(4) && c.quantidade === 3 && c.veiculo_id === U(50) && c.item_id === U(2), g);
    await clicar(p, '.acn-cet-mat button', 'Apagar esta linha', 700); await clicar(p, SIM, '', 1200); confere('apaga a linha depois de perguntar', gravou(t, 'DELETE', /veiculo_item_materiais/).length === 1);
    await escolher(p, '.acn-cet-copiar', 'Item de origem', 'SIRENE'); await espera(700); await foto(p, 'copiar'); confere('copiar de outro item: mostra o que há e pergunta', /Perguntas e respostas/.test(await texto(p, '.acn-cet-copiar'))); await clicar(p, '.acn-cet-copiar button', 'Copiar para este item', 700); confere('pergunta antes de copiar', (await p.$$(SIM)).length > 0); await clicar(p, NAO, '', 500); confere('cancelar não copia', !gravou(t, 'POST', /estrutura_copiar_item/).length);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function regras() {
  const t = await abrirEm('/engenharia/estruturas'), { p } = t, F = '.acn-cet-form', R = '.acn-cet-regra';
  try {
    await parte(p, 'Regras'); confere('sem veículo: pede o veículo', /Escolha o veículo no alto da tela para ver e cadastrar as regras/.test(await texto(p, '.acn-cet')));
    await veiculoUm(p); await parte(p, 'Regras'); await foto(p, 'regras'); let x = await texto(p, R); confere('a regra em uma frase', /SE O veículo é caracterizado\? → Caracterizado \(da OP\) E Bateria.*ENTÃO usa 1 · 9102/.test(x) && /tira 2/.test(x), x);
    confere('material por item do veículo', /9001 — BARRA DE EXEMPLO · 2 sempre, 2 conforme a resposta/.test(await texto(p, '.acn-cet')), (await texto(p, '.acn-cet')).slice(-900));
    await clicar(p, F + ' button', 'Salvar regra', 400); confere('sem condição não grava', /precisa de pelo menos uma condição/.test(await texto(p, F)) && !gravou(t, 'POST', /estrutura_gravar_regra/).length);
    await campo(p, F + ' select[aria-label="Resposta"]', U(201)); await clicar(p, F + ' button', 'Adicionar condição'); await escolher(p, F, 'Material (chicote', 'CHICOTE'); await clicar(p, F + ' button', 'Adicionar material');
    await foto(p, 'regra-nova'); confere('mostra como a regra vai ficar', /como a regra vai ficar/i.test(await texto(p, F)) && /Descaracterizado/.test(await texto(p, F)));
    await parte(p, 'Item vendido'); await parte(p, 'Regras'); confere('trocar de parte não perde o que está digitado', /Descaracterizado/.test(await texto(p, F))); await clicar(p, F + ' button', 'Salvar regra', 1500);
    let g = gravou(t, 'POST', /estrutura_gravar_regra/)[0]; confere('grava a regra inteira numa chamada', g && g.corpo.p_veiculo_id === U(50) && g.corpo.p_condicoes[0].opcao_id === U(201) && g.corpo.p_materiais[0].material_item_id === U(5) && !g.corpo.p_substitui_id, g);
    await clicar(p, R + ' button', 'Editar a regra Chicote', 700); await foto(p, 'regra-editar'); confere('editar leva a regra ao formulário e marca', /em edição/.test(await texto(p, R)) && /Editando a regra "Chicote principal caracterizado"/i.test(await texto(p, F))); await clicar(p, F + ' button', 'Salvar alterações', 1500);
    g = gravou(t, 'POST', /estrutura_gravar_regra/)[1]; confere('editar troca a regra antiga', g && g.corpo.p_substitui_id === U(400), g);
    await clicar(p, R + ' button', 'Duplicar a regra Suporte', 600); confere('duplicar começa uma cópia', await p.$eval(F + ' input[placeholder^="Nome (opcional)"]', e => e.value) === 'Suporte da sirene (cópia)'); await clicar(p, F + ' button', 'Limpar', 400);
    await clicar(p, R + ' button', 'Apagar a regra Suporte', 700); await clicar(p, SIM, '', 1200); confere('apaga a regra depois de perguntar', gravou(t, 'DELETE', /veiculo_regras/)[0]?.url.includes(U(401)));
    await clicar(p, '.acn-cet button', 'Abrir o item', 1300); confere('abre o item do material', /Tem rack de teto\?/.test(await texto(p, '.acn-cet')));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function cobertura() {
  const t = await abrirEm('/engenharia/estruturas'), { p } = t, L = '.acn-cet-cob-linha:not(.cab)';
  try {
    await veiculoUm(p); await parte(p, 'Cobertura'); await foto(p, 'cobertura'); confere('todas as combinações, com o que falta', (await textos(p, L)).length === 4 && /3 de 4 combinações sem regra/.test(await texto(p, '.acn-cet-cob')), await texto(p, '.acn-cet-cob'));
    confere('Criar regra só onde falta', (await textos(p, L + ' button')).filter(x => x === 'Criar regra').length === 3); await clicar(p, L + ' button', 'Simular', 1500); await foto(p, 'simulador');
    let s = await texto(p, '.acn-cet-sim'); confere('o simulador mostra o material da combinação', /9102 — CHICOTE PRINCIPAL/.test(s) && /Regras do veículo que valeram: Chicote principal/.test(s), s);
    await escolher(p, '.acn-cet-sim', 'Acrescentar item vendido', 'BARRA'); await espera(900); s = await texto(p, '.acn-cet-sim'); confere('com a barra vendida, as perguntas dela entram', /Tem rack de teto\?/.test(s) && /9103/.test(s), s);
    await clicar(p, L + ' button', 'Criar regra', 900); confere('Criar regra leva a combinação ao formulário', /como a regra vai ficar/i.test(await texto(p, '.acn-cet-form')) && /Caracterizado|Descaracterizado/.test(await texto(p, '.acn-cet-previa')), await texto(p, '.acn-cet-form')); if (await p.$('.acn-cet-partes')) { await parte(p, 'Cobertura'); await clicar(p, L + ' button', 'Criar regra', 700); confere('com uma regra começada, pergunta antes de jogar fora', /regra começada/.test(await texto(p, '[role=dialog], [role=alertdialog]'))); await clicar(p, NAO, '', 600); confere('continuar mantém a regra começada', /Caracterizado/.test(await texto(p, '.acn-cet-previa'))); }
    confere('nada foi gravado', !t.gravacoes.filter(g => /item_|veiculo_|estrutura_gravar|estrutura_copiar/.test(g.url)).length); semErro(t);
  } finally { await t.browser.close(); }
}
async function falha() {
  const negar = { status: 500, body: { message: 'leitura de prova recusada' } };
  const t = await abrirEm('/engenharia/estruturas', { simular: (u, r, m) => (/\/(item_perguntas|veiculo_regras|veiculo_item_materiais|veiculo_regra_condicoes|audit_log)\?/.test(u) ? negar : simular(u, r, m)) }), { p } = t;
  try {
    if (await p.$('.acn-cet-partes')) confere('a falha de outra parte aparece logo ao abrir', /Não foi possível ler as perguntas da OP/.test(await texto(p, '.acn-cet > .acn-faixa')), await texto(p, '.acn-cet > .acn-faixa'));
    await parte(p, 'Perguntas da OP'); confere('perguntas da OP não lidas: diz, e não oferece cadastrar', /Não foi possível ler as perguntas da OP/.test(await texto(p, '.acn-cet'))); await veiculoUm(p); await parte(p, 'Regras'); confere('regras não lidas: diz', /recusada/.test(await texto(p, '.acn-cet .acn-faixa')), await texto(p, '.acn-cet .acn-faixa'));
    confere('não afirma que não há regra', !/Nenhuma regra ainda: nenhum chicote/.test(await texto(p, '.acn-cet'))); await parte(p, 'Cobertura'); confere('cobertura: não é confiável', /a cobertura não é confiável/.test(await texto(p, '.acn-cet')));
    await clicar(p, '.acn-cet button', 'Histórico', 1000); confere('histórico não lido: diz que não quer dizer que nada mudou', /NÃO quer dizer que nada mudou/.test(await texto(p, '[data-teste=historico-da-estrutura]')));
  } finally { await t.browser.close(); }
}
async function leitura() {   // quem não mexe na estrutura só lê
  const t = await abrirEm('/engenharia/estruturas', { usuario: { id: U(990), email: 'leitor@exemplo.invalid', nome: 'LEITOR EXEMPLO', perfil: 'Almoxarifado', ativo: true, abas_permitidas: ['engenharia'] } }), { p } = t;
  try {
    await veiculoUm(p); await itemBarra(p); const b = await textos(p, '.acn-cet button'); confere('sem botões de mudar', !b.some(x => /^(aparece só com|só para|resposta|pergunta|Adicionar|Copiar|Apagar)/.test(x)), b); await parte(p, 'Regras'); confere('regras só para ler', /SE O veículo/.test(await texto(p, '.acn-cet-regra')) && !(await p.$('.acn-cet-form')) && !(await textos(p, '.acn-cet-regra button')).length);
    await clicar(p, '.acn-cet button', 'Histórico', 1200); await foto(p, 'historico'); confere('abre o histórico', /PESSOA EXEMPLO/.test(await texto(p, '[data-teste=historico-da-estrutura]')), await texto(p, '[data-teste=historico-da-estrutura]')); await clicar(p, '[data-teste=historico-da-estrutura] button', 'Fechar', 500); confere('fecha o histórico', !(await p.$('[data-teste=historico-da-estrutura]'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function admin() {
  const t = await abrirEm('/admin/estruturas'), { p } = t;
  try { await veiculoUm(p); await itemBarra(p); await foto(p, 'admin'); confere('Admin: a mesma tela', /Tem rack de teto\?/.test(await texto(p, '.acn-cet')) && /Sempre, neste carro/i.test(await texto(p, '.acn-cet'))); const r = await medir(p, '.acn-cet'); confere('Admin: sem problema de leitura ou corte', !r.length, r.slice(0, 8)); semErro(t); } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, pequeno: { largura: 340, altura: 660, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/engenharia/estruturas', o), { p } = t, mede = async (n, raiz = '.acn-eng') => { await foto(p, `${nome}-${n}`); const r = await medir(p, raiz); confere(`${nome}: ${n} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  try {
    await veiculoUm(p); await itemBarra(p); await clicar(p, '.acn-cet button', 'abrir todas'); await clicar(p, '.acn-cet-perg-cab button', 'aparece só com', 400); await mede('item'); await parte(p, 'Perguntas da OP'); await mede('op'); await parte(p, 'Regras'); await clicar(p, '.acn-cet-regra button', 'Editar a regra Chicote', 600); await mede('regras');
    await parte(p, 'Cobertura'); await clicar(p, '.acn-cet-cob-linha button', 'Simular', 1300); await mede('cobertura'); await clicar(p, '.acn-cet button', 'Histórico', 1000); await mede('historico', '[data-teste=historico-da-estrutura]'); semErro(t);
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { perguntas, material, regras, cobertura, falha, leitura, admin, ...layout }, so = (process.env.SO || '').split(',').filter(Boolean);
  const fila = Object.entries(partes).filter(([n]) => !so.length || so.some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
