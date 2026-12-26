// Testa a janela Nova OP / OS no visual novo (etapa 15, fatia 3): os campos de cada caso (OP, lote igual, lote customizável, fluxo misto, envio, rádio, reboque, serviço de terceiro, OS), o que falta, criar e anexar, a pergunta ao fechar e o layout.
// Banco de mentira (comercial_dados_inventados.cjs): nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_nova_op.cjs     SO=casos|criar|os|layout   FOTOS=<pasta fora do repositório>   RETRATO=1 imprime o que cada caso mostra
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./comercial_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS, retratos = {}; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 900) : '')); };
let vez = Promise.resolve();
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const RAIZ = process.env.VELHO ? '.acn-nop-modal' : '.acn-nop-vn', J = RAIZ + ' ';
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const limpo = t => t.replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF➕✕✓\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').includes(q)); if (!e) return false; e.click(); return true; }, s, t, V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
/** o campo (input, select ou textarea) que está debaixo do rótulo */
const campo = (p, rotulo, valor, ms = 350) => p.evaluate((raiz, r, val) => {
  const l = [...document.querySelectorAll(raiz + ' .acn-nop-rot, ' + raiz + ' .acn-nop-fluxo-tit')].find(e => e.innerText.replace(/^[^\p{L}]+/u, '').startsWith(r)); if (!l) throw new Error('sem o rótulo ' + r);
  const i = l.parentElement.querySelector('input:not([type=radio]):not([type=checkbox]), select, textarea'); if (!i) throw new Error('sem o campo ' + r);
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
}, RAIZ, rotulo, valor).then(() => espera(ms));
const rotulos = async p => (await textos(p, J + '.acn-nop-rot, ' + J + '.acn-nop-fluxo-tit, ' + J + '.acn-nop-rot-box, ' + J + '.acn-nop-lote-tit, ' + J + '.acn-nop-st-tit')).map(limpo);
const retrato = async (p, nome) => { retratos[nome] = { rotulos: await rotulos(p), campos: await p.evaluate((r, v) => [...document.querySelectorAll(r + ' input:not([type=radio]), ' + r + ' select, ' + r + ' textarea')].filter(eval(v)).map(e => e.tagName[0] + ':' + (e.type || '') + ':' + (e.placeholder || '') + (e.disabled ? ' travado' : '') + (e.readOnly ? ' só leitura' : '')), RAIZ, V), botoes: (await textos(p, J + 'button')).map(limpo).sort() }; return retratos[nome]; };
const tem = (nome, r, lista, fora = []) => confere(nome, lista.every(x => r.rotulos.some(y => y.startsWith(x))) && fora.every(x => !r.rotulos.some(y => y.startsWith(x))), { faltou: lista.filter(x => !r.rotulos.some(y => y.startsWith(x))), sobrou: fora.filter(x => r.rotulos.some(y => y.startsWith(x))), r: r.rotulos });
async function abrirEm(o = {}) {
  const b = D.criar(), t = await entrar({ largura: 1440, altura: 900, simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, permissoes_crm: ['totais_vendas'], ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-crm-card', { timeout: 60000 }); await espera(1200);
  await p.evaluate(() => document.querySelectorAll('.acn-cta-pilha button[aria-label="Fechar"], .acn-cta-banner-x').forEach(x => x.click())); if (o.escuro) await p.evaluate(() => document.body.classList.add('dark'));
  await clicar(p, 'button', 'Nova OP / OS', 300); await p.waitForSelector(RAIZ, { timeout: 20000 }); await espera(900);
  return { ...t, p, b };
}
const daTab = (b, tab) => b.gravacoes.filter(g => g.tab === tab), semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const BASE_OP = ['Tipo de Documento', 'Empresa', 'Cliente', 'CPF/CNPJ do cliente', 'O que foi vendido', 'N° Pedido de Venda', 'Número OP gerado', 'Origem da venda', 'Tipo de Projeto', 'Cidade de Entrega', 'UF', 'CEP', 'Valor Total', 'Data de Entrada', 'Prazo de Garantia', 'Responsável', 'Observações'].map(x => process.env.VELHO && x === 'O que foi vendido' ? '1 · O QUE FOI VENDIDO' : x);

async function casos() {
  const t = await abrirEm(), { p } = t;
  try {
    let r = await retrato(p, 'op'); tem('OP: os campos', r, [...BASE_OP, 'Qtd. Veículos', 'Fluxo de Entrega', 'Placa', 'Chassi', 'Modelo', 'Valor M.O. (R$)', 'Valor M.O. Serralheria', 'Previsão de chegada do veículo', 'Necessita Serviço de Terceiro', 'Resumo dos Serviços']); confere('OP: diz o que falta, sem vermelho', /^Falta: /.test(await texto(p, '[data-teste=falta-nova-op]')) && !(await p.$('[data-teste=falta-nova-op][role=alert]')), await texto(p, '[data-teste=falta-nova-op]'));
    await campo(p, 'Fluxo de Entrega', 'adaptacao_matriz'); r = await retrato(p, 'adaptacao'); tem('adaptação: o prazo é em dias, sem frete', r, ['Prazo após a chegada do veículo'], ['Frete', 'Prazo de Entrega *']);
    await campo(p, 'Fluxo de Entrega', 'envio_material'); r = await retrato(p, 'envio de material'); tem('envio: frete, prazo por data', r, ['Frete', 'Prazo de Entrega'], ['Prazo após a chegada']); await clicar(p, J + 'button', 'CIF'); r = await retrato(p, 'envio CIF'); tem('CIF: o endereço inteiro', r, ['Endereço de entrega', 'Rua', 'Número *', 'Bairro', 'Complemento', 'Quem recebe', 'Telefone de quem recebe', 'O frete cotado soma'].filter(x => x !== 'O frete cotado soma')); confere('CIF: pergunta do frete cobrado', /soma ao valor cobrado do cliente/.test(await texto(p, RAIZ)));
    await clicar(p, J + 'button', 'FOB'); confere('FOB: não vai para cotação', /não vai para cotação da Logística/.test(await texto(p, RAIZ)));
    await campo(p, 'Quantidade', '3').catch(() => campo(p, 'Qtd.', '3')); confere('envio com quantidade: uma OP só', /1 OP com quantidade 3/.test(await texto(p, RAIZ)) && !(await p.$('.acn-nop-lote')));
    await campo(p, 'Fluxo de Entrega', 'adaptacao_matriz'); r = await retrato(p, 'lote igual'); confere('lote: uma linha por carro', (await textos(p, '.acn-nop-un')).length === 3 && (await textos(p, '.acn-nop-lote button')).slice(0, 2).join('|') === 'Lote igual|Lote customizável', await textos(p, '.acn-nop-lote button'));
    await clicar(p, '.acn-nop-lote button', 'Lote customizável'); await retrato(p, 'lote customizável'); confere('customizável: o grupo, a soma e + Grupo', (await textos(p, '.acn-lot-grupo')).length === 1 && /3 de 3 veículos/.test(await texto(p, '.acn-lot-rodape')) && (await textos(p, '.acn-lot-rodape button')).join() === 'Grupo', await texto(p, '.acn-lot')); confere('customizável: o resumo sai para o grupo', !(await rotulos(p)).some(x => x.startsWith('Resumo dos Serviços')) && /vêm do seu grupo/.test(await texto(p, RAIZ)));
    await clicar(p, '.acn-lot-rodape button', 'Grupo'); confere('grupo novo desfaz a soma', /Soma 4 de 3|Soma \d+ de 3/.test(await texto(p, '.acn-lot-rodape')) && (await p.$$('.acn-lot-grupo')).length === 2, await texto(p, '.acn-lot-rodape'));
    const mistoVal = await p.evaluate(r => [...document.querySelectorAll(r + ' select option')].find(o => /Misto/.test(o.textContent)).value, RAIZ); await campo(p, 'Fluxo de Entrega', mistoVal); await retrato(p, 'misto'); confere('misto: cada grupo escolhe o fluxo', (await p.$$('[data-teste^=fluxo-do-grupo-]')).length === 2); await p.select('[data-teste=fluxo-do-grupo-B] select', 'envio_material'); await espera(500); confere('misto: a unidade de envio sem chassi nem placa, e o destino do grupo', (await p.$$('.acn-nop-un')).length === 3 && /Frete do grupo B/.test(await texto(p, '[data-teste=fluxo-do-grupo-B]'))); tem('misto: os dois prazos', await retrato(p, 'misto com envio'), ['Prazo de Entrega das unidades de envio', 'Prazo após a chegada do veículo (dias) — unidades da adaptação']);
    await campo(p, 'Qtd.', '1'); await campo(p, 'Fluxo de Entrega', 'adaptacao_matriz'); await campo(p, 'Tipo de Projeto', 'Radio'); confere('rádio sem veículo: diz para onde vai', (await p.$eval('[data-teste=radio-sem-veiculo]', e => e.dataset.rota)) === 'adaptacao'); await campo(p, 'Fluxo de Entrega', 'envio_material'); confere('rádio em envio: Telecom embala', (await p.$eval('[data-teste=radio-sem-veiculo]', e => e.dataset.rota)) === 'envio');
    await campo(p, 'Tipo de Projeto', 'Venda para Envio'); r = await retrato(p, 'venda para envio'); tem('venda para envio: sem carro, sem escolher fluxo', r, ['Quantidade', 'Frete', 'Valor Total', 'Prazo de Entrega'], ['Placa', 'Chassi', 'Valor M.O.', 'Fluxo de Entrega *', 'Necessita Serviço']); confere('venda para envio: diz o fluxo', /Envio de material \(automático/.test(await texto(p, RAIZ)));
    await campo(p, 'Tipo de Projeto', 'Reboque'); confere('reboque: escolhe ou cria o modelo', await p.evaluate(r => [...document.querySelectorAll(r + ' select option')].some(o => /Novo modelo/.test(o.textContent)), RAIZ)); await campo(p, 'Modelo', '___NOVO___'); confere('reboque: campo do modelo novo', !!(await p.$(RAIZ + ' input[placeholder="Nome do novo modelo"]'))); await clicar(p, J + '.acn-nop-mod-x', ''); confere('reboque: desistir volta', !(await p.$(RAIZ + ' input[placeholder="Nome do novo modelo"]')));
    await campo(p, 'Tipo de Projeto', 'Transformacao Veicular Ostensiva'); await campo(p, 'Fluxo de Entrega', 'somente_servico_terceiro'); r = await retrato(p, 'só terceiro'); tem('só serviço de terceiro: sem mão de obra nem chegada', r, ['Serviço de Terceiro desta OP'], ['Valor M.O.', 'Previsão de chegada']); confere('os tipos de serviço', (await textos(p, '.acn-nop-st-tipo')).join('|') === 'Película|Blindagem|Plotagem|Pintura|Outro'); await clicar(p, '.acn-nop-st-tipo', 'Outro'); confere('Outro pede a descrição', !!(await p.$(RAIZ + ' input[placeholder^="Descreva o(s) serviço(s)"]')));
    await p.evaluate(r => [...document.querySelectorAll(r + ' .acn-nop-chk input')][0].click(), RAIZ); await espera(400); tem('sem pedido de venda: digita o número da OP', await retrato(p, 'sem pv'), ['Número da OP * (sem pedido de venda)'], ['N° Pedido de Venda']); semErro(t);
  } finally { await t.browser.close(); }
}
async function criar() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await clicar(p, J + '.acn-modal-rodape button, ' + J + '.acn-nop-rodape button', 'Criar OP', 900); confere('criar vazia: recusa, diz o porquê e a falta fica vermelha', (await texto(p, '.acn-nop-erro')).length > 5 && !!(await p.$('[data-teste=falta-nova-op][role=alert]')) && !daTab(b, 'oples').length, await texto(p, '.acn-nop-erro'));
    await p.evaluate(r => { document.querySelector(r + ' input[name=empresa][value=ACN]').click(); }, RAIZ); await campo(p, 'Cliente', 'Cliente Inventado'); await campo(p, 'Tipo de Projeto', 'Venda para Envio'); await campo(p, 'N° Pedido de Venda', '9876', 1500); confere('o número nasce do pedido de venda', /A9876\.\d{4}/.test(await texto(p, '.acn-nop-opl')), await texto(p, '.acn-nop-opl')); confere('PV sem card avisa', /PV 9876 não encontrado no CRM/.test(await texto(p, RAIZ)));
    await clicar(p, J + 'button', 'Licitação').catch(() => {}); const pendentes = await p.$eval('[data-teste=falta-nova-op]', e => Number(e.dataset.total)); confere('preencher diminui o que falta', pendentes > 0 && pendentes < 12, pendentes);
    // fechar com algo digitado pergunta; continuar mantém
    await clicar(p, J + '.acn-nop-fechar', '', 700); confere('o X pergunta quando há algo digitado', /salvar/i.test(await texto(p, '.acn-dialogo')), await texto(p, '.acn-dialogo')); await clicar(p, '.acn-dialogo button', 'Continuar'); confere('continuar mantém o que foi digitado', /A9876/.test(await texto(p, '.acn-nop-opl')));
    await clicar(p, J + '.acn-modal-rodape button, ' + J + '.acn-nop-rodape button', 'Cancelar', 700); await clicar(p, '.acn-dialogo button', 'Fechar sem salvar', 700); confere('fecha sem salvar', !(await p.$(RAIZ)) && !daTab(b, 'oples').length); semErro(t);
  } finally { await t.browser.close(); }
}
async function os() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await p.evaluate(r => document.querySelector(r + ' input[name=tipo][value=OS]').click(), RAIZ); await espera(500); const r = await retrato(p, 'os'); tem('OS: os campos', r, ['Tipo de Documento', 'Empresa', 'Cliente', 'Tipo de Serviço', 'Equipamento', 'Descrição do problema', 'Valor Total', 'Quem executa', 'Resumo dos Serviços', 'Data de Entrada', 'Responsável', 'Observações'], ['Fluxo de Entrega', 'Placa', 'Prazo de Garantia', 'CPF/CNPJ']); confere('OS: o botão diz Criar OS', (await textos(p, J + 'button')).some(x => /Criar OS/.test(x)));
    await p.select(RAIZ + ' select[aria-label="Quem executa a OS"]', 'sac'); await espera(300); confere('OS do SAC: nasce em execução', /nasce Em Execução/.test(await texto(p, RAIZ)));
    await p.evaluate(x => document.querySelector(x + ' input[name=empresa][value=ACN]').click(), RAIZ); await campo(p, 'Cliente', 'Cliente Inventado'); await campo(p, 'Descrição do problema', 'Reparo inventado'); b.gravacoes.length = 0; await clicar(p, J + '.acn-modal-rodape button, ' + J + '.acn-nop-rodape button', 'Criar OS', 2500); const g = daTab(b, 'sac_ordens_servico')[0]?.corpo; confere('a OS grava ou diz o que falta', !!g || (await texto(p, '.acn-nop-erro')).length > 5, [b.gravacoes.map(x => x.tab), await texto(p, '.acn-nop-erro')]); semErro(t);
  } finally { await t.browser.close(); }
}
async function doCard() {
  const id = D.doEst('e3')[0].id, b = D.criar(), t = await entrar({ largura: 1440, altura: 900, simular: b.ler, escritaSimulada: b.gravar, usuario: { ...USUARIO_ADMIN } }), p = t.page;
  try {
    await p.goto(BASE + '#/crm/card/' + id, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-crm-ab-fundo', { timeout: 60000 }); await espera(1500);
    await clicar(p, '.acn-crm-ab-rodape button', 'Nova OP / OS', 1500); if (await p.$('.acn-dialogo')) { await clicar(p, '.acn-dialogo button', 'Confirmar', 1500); }
    await p.waitForSelector(RAIZ, { timeout: 20000 }); await espera(600);
    confere('aberta do card, fica por cima dele', await p.evaluate(r => { const j = document.querySelector(r), q = j.getBoundingClientRect(); return j.contains(document.elementFromPoint(q.left + q.width / 2, q.top + 40)); }, RAIZ)); confere('e diz a que card pertence', /Vinculad[oa]/i.test(await texto(p, RAIZ)), (await texto(p, RAIZ)).slice(0, 200)); semErro(t);
  } finally { await t.browser.close(); }
}
const TAM = { pc: { largura: 1440, altura: 900 }, note: { largura: 1280, altura: 720, escuro: true }, tablet: { largura: 820, altura: 1180, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 700, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAM).map(([n, o]) => [`layout-${n}`, async () => {
  const t = await abrirEm(o), { p } = t;
  const mede = async parte => { const alto = await p.$eval(RAIZ + ' .acn-vn-janela-corpo', e => e.scrollHeight + 260); if (FOTOS) { const v = p.viewport(); await p.setViewport({ ...v, height: Math.min(alto, 4200) }); await espera(500); await p.screenshot({ path: path.join(FOTOS, `n-${n}-${parte}.png`) }); await p.setViewport(v); await espera(300); } const r = await medir(p, RAIZ); confere(`layout ${n} ${parte}`, !r.length, r); };
  try {
    await mede('op'); await campo(p, 'Fluxo de Entrega', 'adaptacao_matriz'); await campo(p, 'Qtd.', '3'); await mede('lote'); const m = await p.evaluate(r => [...document.querySelectorAll(r + ' select option')].find(x => /Misto/.test(x.textContent)).value, RAIZ); await campo(p, 'Fluxo de Entrega', m); await clicar(p, '.acn-lot-rodape button', 'Grupo'); await p.select('[data-teste=fluxo-do-grupo-B] select', 'envio_material'); await espera(400); await mede('misto');
    await campo(p, 'Qtd.', '1'); await campo(p, 'Fluxo de Entrega', 'envio_material'); await clicar(p, J + 'button', 'CIF'); await clicar(p, '.acn-nop-st-lbl', ''); await clicar(p, J + '.acn-modal-rodape button', 'Criar OP', 700); await mede('envio'); await p.evaluate(r => document.querySelector(r + ' input[name=tipo][value=OS]').click(), RAIZ); await espera(400); await mede('os'); semErro(t);
  } finally { await t.browser.close(); }
}]));
(async () => {
  const partes = { casos, criar, os, doCard, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 600)}`); } } };
  await Promise.all([roda(), roda(), roda(), roda()]);
  if (process.env.RETRATO) for (const k in retratos) console.log('RETRATO ' + k + ' ' + JSON.stringify(retratos[k]));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
