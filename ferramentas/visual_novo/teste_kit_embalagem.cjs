// Testa as janelas do kit e da embalagem no visual novo (etapa 4, fatia 2): kit, embalar, complemento de remessa, kit em lote e pedir item, no Almoxarifado e no Telecom. Dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_kit_embalagem.cjs      SO=kit|embalar|venda|complemento|lote|telecom|layout[-celular…]   JUNTOS=2   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./almoxarifado_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 900) : '')); };
let vez = Promise.resolve(); const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const T = '.acn-almx ', ITEM = T + '.acn-vn-item-abrir', DET = T + '.acn-vn-detalhe ', J = n => `[role=dialog][aria-label^="${n}"] `, KIT = J('Kiting'), EMB = J('Embalar e enviar'), COMP = J('Registrar complemento'), LOTE = J('Kiting 100% em lote'), PEDIR = J('Pedir este item');

// ── os dados: as OPs da fila e, por cima, as que só estas janelas pedem ──
const id = (g, n) => `00000000-0000-4000-${g}-${String(n).padStart(12, '0')}`, base = dados.OPS[2], SIRENE = base.bom_itens[1], CABO = base.bom_itens[2];
const END = { destino_cep: '88000-000', destino_cidade: 'Cidade Exemplo', destino_uf: 'SC', destino_logradouro: 'Rua de Exemplo', destino_numero: '10', destino_bairro: 'Centro', destino_complemento: 'Sala 1', destino_destinatario: 'Pessoa Exemplo', destino_telefone: '(48) 90000-0000' };
const NOVA = (n, x) => ({ ...base, id: id('8a00', n), opl: `A9${n}.2612`, opl_norm: `a9${n}.2612`, cliente_nome: `Prefeitura de Exemplo ${n}`, kit_conferencia: null, ...x });
const VENDA = { tipo_projeto: 'Venda para Envio', itens_vendidos: [{ item_id: SIRENE.item_id, nome: SIRENE.nome, codigo: SIRENE.codigo, quantidade: 1 }] };
const COMPLETA = NOVA(41, { ...END, frete_responsavel: 'CIF', obs_liberacao_bom: 'Embalar com plástico bolha.' }), SEM_CEP = NOVA(42, { ...END, destino_cep: '', frete_responsavel: null }), KITS = NOVA(43, { ...END, ...VENDA, quantidade: 5, itens_vendidos: [{ ...VENDA.itens_vendidos[0], quantidade: 5 }], frete_responsavel: 'FOB' });
const FALTOU = NOVA(44, { ...END, ...VENDA, quantidade: 2, frete_responsavel: 'FOB' }), UNIDADES = [1, 2].map(k => NOVA(450 + k, { ...VENDA, opl: `A945.2612/0${k}`, opl_norm: `a945.2612/0${k}`, cliente_nome: 'Consórcio de Envio Exemplo' }));
const REMESSA = { id: id('8b00', 1), opl_id: FALTOU.id, numero: 1, unidades: 2, cancelada: false, data_envio: dados.dia(-9), rastreio: 'EX123', frete_responsavel: 'FOB', itens: [], faltando: [{ item_id: CABO.item_id, nome: CABO.nome, codigo: CABO.codigo, por_kit: 2, unidades: 4 }] };
const FILA = [...dados.OPS, COMPLETA, SEM_CEP, KITS, FALTOU, ...UNIDADES, ...dados.RADIO];
const simularCom = (marcados = [SIRENE.item_id]) => dados.simularCom(FILA, u => {
  if (/\/op_remessas\?/.test(u)) return { body: u.includes(FALTOU.id) ? [REMESSA] : [] };
  if (/\/op_remessa_complementos\?/.test(u)) return { body: u.includes(FALTOU.id) ? [{ id: id('8b00', 2), opl_id: FALTOU.id, remessa_id: REMESSA.id, itens: [{ item_id: CABO.item_id, nome: CABO.nome, codigo: CABO.codigo, unidades: 1 }], data_envio: dados.dia(-2), rastreio: 'EX999', nf_numero: '123', cancelado: false }] : [] };
  if (/\/cadastro_itens\?/.test(u) && /tem_serial/.test(u)) return { body: FILA[0].bom_itens.filter(i => u.includes(i.item_id)).map(i => ({ id: i.item_id, tem_serial: marcados.includes(i.item_id), eh_conjunto_instalacao: false })) };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(u)) return { body: { cep: '88000-000', localidade: 'Cidade Exemplo', uf: 'SC', city: 'Cidade Exemplo', state: 'SC' } };
  return null;
});
const ESCRITA = (u, m, corpo, cab) => { if (/\/rpc\/estoque_baixar_kit/.test(u)) return { body: { ok: true, movimentados: [], negativos: [], nao_encontrados: [], ignorados: 0, sem_cadastro: 0, ja_estavam_certos: 0 } }; const x = { id: (u.match(/[?&]id=eq\.([0-9a-f-]+)/) || [])[1] || id('8f00', 1) }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
async function abrirEm(rota, o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDoAlmox: 'lista', simular: simularCom(o.marcados), escritaSimulada: ESCRITA, ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(ITEM, { timeout: 40000 }); await espera(1500);
  await p.evaluate(() => { const j = document.querySelector('[role=alertdialog]'); if (j) [...j.querySelectorAll('button')].pop().click(); }); await espera(400);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(700); }
  return { ...t, p };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s.trim())).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().includes(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); if (!i) throw new Error('sem campo ' + x); Object.getOwnPropertyDescriptor(i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); }, s, v);
const existe = async (p, s) => !!(await p.$(s.trim())), foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'kit-' + n + '.png') }) : null);
const sumiu = async (p, s) => { for (let k = 0; k < 40; k++) { if (!(await existe(p, s))) return true; await espera(200); } return false; };
const abrirOp = async (p, opl, botao, janela) => { await clicar(p, ITEM, opl, 400); await clicar(p, DET + '.acn-b-primario', botao, 300); await p.waitForSelector(janela.trim(), { timeout: 20000 }); await espera(900); };
const semErro = t => confere('sem erro de página', !t.falhasDePagina.filter(x => !/SecurityError.*localStorage/.test(x)).length, t.falhasDePagina);
const gravou = (t, m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url)).map(g => JSON.parse(g.corpo || 'null'));
const rodape = async (p, j) => (await textos(p, j + '.acn-modal-rodape .acn-b')).join('|');
const volume = async (p, n = 0) => { for (const [c, v] of [['peso', '12,5'], ['alt', '20'], ['larg', '30'], ['comp', '40']]) await por(p, `#alm-${c}-${n}`, v); await espera(200); };

async function kit() {
  const t = await abrirEm('/almoxarifado'), { p } = t;
  try {
    await abrirOp(p, 'A901', 'Kiting 100%', KIT); await foto(p, 'kit'); const j = await texto(p, KIT);
    confere('kit: título, cliente, recado e a separação de onde parou', /Kiting de seriais — OP A901\.2612|— OP A901\.2612/.test(j) && /Prefeitura de Exemplo 1/.test(j) && /Recado do PCP: Separar os dois carros/.test(j) && /1 de 4 itens separados/i.test(j), j);
    confere('kit: a moldura nova, com o X e os três botões', await existe(p, KIT.trim() + '.acn-vn-janela') && await existe(p, KIT + '.acn-fechar') && await rodape(p, KIT) === 'Confirmar kit com pendência|Salvar separação|Cancelar', await rodape(p, KIT));
    confere('kit: a cor do resumo (âmbar, tem item em parte)', await p.evaluate(s => { const e = document.querySelector(s + '.acn-opit-tit'), x = document.createElement('i'); x.style.color = 'var(--acn-vn-atencao)'; e.append(x); const ok = getComputedStyle(x).color === getComputedStyle(e).color; x.remove(); return ok; }, KIT)); confere('kit: serial obrigatório só no item marcado', (await textos(p, KIT + '.acn-opit-obrig')).length === 1 && /sem saldo|Imprimir lista/.test(j));
    await clicar(p, KIT + 'button', 'Cancelar', 400); confere('sem mexer, Cancelar fecha sem perguntar', await sumiu(p, KIT));
    await abrirOp(p, 'A901', 'Kiting 100%', KIT); await clicar(p, KIT + 'button', 'Pedir ', 900); await foto(p, 'pedir'); confere('pedir: quantidade, motivo e para onde vai', /Vai ao Compras, com a prioridade "OP parada"|Vai ao setor/.test(await texto(p, PEDIR)) && await rodape(p, PEDIR) === 'Pedir|Cancelar' && Number((await p.$eval('#alm-pedir-qtd', e => e.value)).replace(',', '.')) > 0, await texto(p, PEDIR));
    confere('pedir fica por cima do kit', await p.evaluate((a, b) => { const x = document.querySelector(a).getBoundingClientRect(); return !!document.elementFromPoint(x.left + x.width / 2, x.top + 20)?.closest(a) && !!document.querySelector(b); }, PEDIR.trim(), KIT.trim()));
    await clicar(p, PEDIR + 'button', 'Pedir', 500); confere('pedir sem motivo: diz o que falta e não grava', /motivo/i.test(await texto(p, PEDIR + '.acn-vn-faixa')) && !gravou(t, 'POST', /pcp_pedidos_compra/).length, await texto(p, PEDIR)); await clicar(p, PEDIR + 'button', 'Cancelar', 400);
    await clicar(p, KIT + 'button', 'marcar tudo', 300); await por(p, KIT + '.acn-opit-serial.acn-input', 'x'); await espera(200); await clicar(p, KIT + '.acn-fechar', '', 700); confere('com algo mexido, o X pergunta antes', /Fechar sem gravar/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo button', 'Cancelar', 500); confere('e a janela fica com o digitado', await existe(p, KIT));
    await clicar(p, KIT + 'button', 'Salvar separação', 2500); const ops = gravou(t, 'PATCH', /\/oples\?/); confere('salvar separação grava só a conferência, sem mudar a etapa', ops.length === 1 && !!ops[0].kit_conferencia && !ops[0].status_geral, ops); semErro(t);
  } finally { await t.browser.close(); }
}
async function embalar() {
  const t = await abrirEm('/almoxarifado'), { p } = t;
  try {
    await abrirOp(p, 'A941', 'Embalar e enviar', EMB); await foto(p, 'embalar'); const j = await texto(p, EMB);
    confere('embalar: os quatro passos, o recado e o rodapé', (await textos(p, EMB + '.acn-alm-passo-rot')).join('|') === 'Separar|Embalar|Fotos|Destino e frete' && /Embalar com plástico bolha/.test(j) && await rodape(p, EMB) === 'Finalizar e solicitar frete|Cancelar', [await textos(p, EMB + '.acn-alm-passo-rot'), await rodape(p, EMB)]);
    confere('destino completo vem recolhido e abre', /Ver o destino/i.test(j) && await existe(p, EMB + '[data-teste=destino-resumo]')); await clicar(p, EMB + '[data-teste=alternar-destino]', '', 300); confere('o endereço é só leitura', /Rua de Exemplo/.test(await texto(p, EMB + '.acn-alm-grade-end')) && !(await existe(p, EMB + '.acn-alm-grade-end input')));
    await clicar(p, EMB + '.acn-modal-rodape button', 'Finalizar', 900); await foto(p, 'embalar-falta'); confere('finalizar faltando: vermelho, leva ao campo e nada grava', await existe(p, EMB + '.acn-alm-falta-linha.acn-txt-erro') && !gravou(t, 'PATCH', /\/oples\?/).length, await texto(p, EMB + '.acn-alm-falta-linha'));
    await p.evaluate(s => document.querySelectorAll('.acn-dialogo button').forEach(b => b.click()), ''); await clicar(p, EMB + 'button', 'marcar tudo', 300);
    await por(p, EMB + '.acn-opit-serial.acn-input[aria-label*="Sirene"]', 'EX1, EX2'); await volume(p); await clicar(p, EMB + 'button', 'Adicionar volume', 300); confere('dois volumes', (await textos(p, EMB + '.acn-alm-grade5')).length === 2); await clicar(p, EMB + '[aria-label="Tirar o volume 2"]', '', 300);
    const resta = await texto(p, EMB + '.acn-alm-falta-linha'); await foto(p, 'embalar-cheia');
    if (!/Tudo pronto/.test(resta)) { for (const c of await p.$$(EMB + '.acn-opit-obs.falta')) await c.type('acabou'); }
    confere('nada mais falta', /Tudo pronto para finalizar/.test(await texto(p, EMB + '.acn-alm-falta-linha')), await texto(p, EMB + '.acn-alm-falta-linha'));
    await clicar(p, EMB + '.acn-modal-rodape button', 'Finalizar', 5000); const fretes = gravou(t, 'POST', /\/pcp_fretes/).flat(); confere('finalizar: abre um pedido de frete e a OP anda', fretes.length === 1 && gravou(t, 'PATCH', /\/oples\?/).some(o => o.status_geral === 'Aguardando Cotacao Frete') && await sumiu(p, EMB), [fretes, await texto(p, EMB), await texto(p, '.acn-aviso')]);
    await abrirOp(p, 'A942', 'Embalar e enviar', EMB); await foto(p, 'embalar-sem-cep'); confere('sem CEP e sem frete: diz o que falta e chama o Comercial', /endereço de entrega está incompleto/.test(await texto(p, EMB)) && /esta OP chegou sem resposta/i.test(await texto(p, EMB)) && !(await existe(p, EMB + '[data-teste=alternar-destino]')) && (await textos(p, EMB + 'button')).includes('Avisar o Comercial'));
    await clicar(p, EMB + '#alm-frete button', 'FOB', 400); confere('FOB: a retirada aparece e o botão muda', await existe(p, EMB + '[data-teste=retirada-do-fob]') && /Finalizar e liberar para o Comercial/.test(await rodape(p, EMB))); await foto(p, 'embalar-fob');
    await clicar(p, EMB + '.acn-fechar', '', 700); confere('mexida: pergunta antes de fechar', /Fechar sem gravar/.test(await texto(p, '.acn-dialogo'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function venda() {
  const t = await abrirEm('/almoxarifado'), { p } = t;
  try {
    await abrirOp(p, 'A943', 'Embalar e enviar', EMB); await foto(p, 'venda'); confere('venda: a remessa, a lista pronta de seriais e o que falta', /Remessa 1/i.test(await texto(p, EMB + '[data-teste=quadro-remessa]')) && (await textos(p, EMB + '.acn-alm-serial-linha')).length === 5 && /0 de 5 linha\(s\)/.test(await texto(p, EMB)), await textos(p, EMB + '.acn-alm-serial-linha'));
    await por(p, '#alm-unidades', '2'); await espera(300); confere('remessa parcial: a lista e o botão acompanham', (await textos(p, EMB + '.acn-alm-serial-linha')).length === 2 && /Registrar remessa/.test(await rodape(p, EMB)) && /sobram 3 unidade/.test(await texto(p, EMB)));
    await p.select(EMB + '[data-teste=faltando-escolha]', '__livre__'); await espera(300); confere('item faltando: total pelos kits e o aviso', /= 2 un\./.test(await texto(p, EMB + '[data-teste=linha-faltando]')) && /continua no Almoxarifado/.test(await texto(p, EMB + '[data-teste=quadro-faltando] .acn-vn-faixa')), await texto(p, EMB + '[data-teste=quadro-faltando]'));
    await clicar(p, EMB + '.acn-alm-serial-sem input', '', 300); confere('sem número pede o motivo', await existe(p, EMB + '[aria-label^="Motivo sem número"]')); await por(p, '#alm-data-envio', dados.dia(-1)); await espera(300); confere('data passada avisa', await existe(p, EMB + '[data-teste=aviso-ja-saiu]')); await foto(p, 'venda-parcial'); semErro(t);
  } finally { await t.browser.close(); }
}
async function complemento() {
  const t = await abrirEm('/almoxarifado'), { p } = t;
  try {
    await abrirOp(p, 'A944', 'Registrar complemento', COMP); await foto(p, 'complemento'); const j = await texto(p, COMP);
    confere('complemento: a remessa, o que falta e o já registrado', /Remessa 1 \(2 kit\(s\)/.test(j) && /de 3 un\./.test(j) && /Complementos já registrados/i.test(j) && /NF 123/.test(j) && await rodape(p, COMP) === 'Registrar complemento|Fechar', j);
    await clicar(p, COMP + 'button', 'Cancelar complemento', 700); confere('cancelar pede o motivo', /Motivo do cancelamento/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo button', 'Cancelar', 400);
    await clicar(p, COMP + '.acn-modal-rodape button', 'Registrar complemento', 2500); const g = gravou(t, 'POST', /\/op_remessa_complementos/).flat(); confere('registrar grava os 3 que faltam', g.length === 1 && g[0].itens[0].unidades === 3 && g[0].remessa_id === REMESSA.id, g); semErro(t);
  } finally { await t.browser.close(); }
}
async function lote() {
  const t = await abrirEm('/almoxarifado'), { p } = t;
  try {
    await abrirOp(p, 'A945', 'Kiting 100% em lote', LOTE); await foto(p, 'lote-envio'); confere('lote de envio: uma linha por peça, produto pronto', (await textos(p, LOTE + 'tbody tr')).length === 2 && /0\/2 preenchidas/.test(await texto(p, LOTE)) && await rodape(p, LOTE) === 'Kit 100% nas 2 unidades|Cancelar', await texto(p, LOTE));
    await por(p, LOTE + 'tr:nth-child(1) .acn-klt-serial', 'EX1'); await por(p, LOTE + 'tr:nth-child(2) .acn-klt-serial', 'EX1'); await espera(300); confere('serial repetido avisa na hora', (await textos(p, LOTE + '.acn-serial-repetido')).length === 2);
    await por(p, LOTE + 'tr:nth-child(2) .acn-klt-serial', 'EX2'); await espera(200); confere('2 de 2 preenchidas', /2\/2 preenchidas/.test(await texto(p, LOTE))); await clicar(p, LOTE + 'button', 'Kit 100% nas', 4000); const ops = gravou(t, 'PATCH', /\/oples\?/); confere('grava o kit nas duas', ops.length === 2 && ops.every(o => o.status_almox === 'Kit OK') && await sumiu(p, LOTE), ops);
    await clicar(p, ITEM, 'A907', 400); await clicar(p, DET + '.acn-b-primario', 'Importar seriais em lote', 1500); await foto(p, 'lote-seriais'); confere('kit em lote com item marcado: a grade (2 por unidade)', (await textos(p, LOTE + 'tbody tr')).length === 6 && /Só os itens que o PCP marcou/.test(await texto(p, LOTE)), await texto(p, LOTE)); await clicar(p, LOTE + '.acn-fechar', '', 600); confere('o X fecha', await sumiu(p, LOTE)); semErro(t);
  } finally { await t.browser.close(); }
}
async function telecom() {
  const t = await abrirEm('/telecom/separacao'), { p } = t;
  try {
    await abrirOp(p, 'A932', 'Separar e liberar', KIT); await foto(p, 'telecom-kit'); confere('Telecom: separar e liberar ao Comercial', /liberação do Comercial/.test(await texto(p, KIT + '[data-teste=telecom-segue-ao-comercial]')) && await rodape(p, KIT) === 'Confirmar e liberar ao Comercial|Cancelar', await rodape(p, KIT)); await clicar(p, KIT + 'button', 'Cancelar', 500);
    await abrirOp(p, 'A931', 'Embalar e enviar', EMB); await foto(p, 'telecom-embalar'); confere('Telecom: embalar, FOB', /Números de série \*/.test(await texto(p, EMB)) && /Finalizar e liberar para o Comercial/.test(await rodape(p, EMB)), await rodape(p, EMB)); semErro(t);
  } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, 'celular-escuro': { largura: 390, altura: 844, toque: true, escuro: true }, pequeno: { largura: 340, altura: 640, toque: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/almoxarifado', o), { p } = t, estreito = o.largura < 900;
  // mede a janela inteira, rolando o corpo; `rola` confere que o fim do corpo se alcança e que os botões ficam à vista
  const mede = async (parte, raiz) => {
    await foto(p, nome + '-' + parte); let r = await medir(p, raiz.trim());
    const fim = await p.evaluate(s => { const c = document.querySelector(s + ' .acn-modal-corpo'), b = document.querySelector(s + ' .acn-modal-rodape').getBoundingClientRect(); c.scrollTop = 1e6; const u = c.querySelector('.acn-alm-corpo')?.lastElementChild?.getBoundingClientRect(); return { altura: c.clientHeight, lado: c.scrollWidth - c.clientWidth, cabe: b.bottom <= innerHeight + 1, fim: !u || u.bottom <= c.getBoundingClientRect().bottom + 1 }; }, raiz.trim());
    await espera(150); if (await p.evaluate(s => document.querySelector(s + ' .acn-modal-corpo').scrollTop > 40, raiz.trim())) await foto(p, nome + '-' + parte + '-fim');
    // dois campos, botões ou textos de passo nunca se sobrepõem
    const juntos = await p.evaluate(s => { const l = [...document.querySelectorAll([' .acn-input', ' .acn-alm-corpo .acn-b', ' .acn-alm-passo-num', ' .acn-alm-passo-rot', ' .acn-alm-passo-info'].map(x => s + x).join())].map(e => [e, e.getBoundingClientRect()]).filter(([e, x]) => x.width && x.height && (!e.closest('.acn-alm-passos') || /passo/.test(e.className))), ruins = []; for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const [e, x] = l[i], [f, y] = l[k]; if (!!e.closest('.acn-alm-passos') === !!f.closest('.acn-alm-passos') && Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1.5 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1.5) ruins.push('sobrepostos: ' + (e.getAttribute('aria-label') || e.innerText || e.id).slice(0, 30) + ' × ' + (f.getAttribute('aria-label') || f.innerText || f.id).slice(0, 30)); } return ruins; }, raiz.trim());
    r = [...r, ...juntos, ...(fim.lado > 1 ? ['corpo rola para o lado ' + fim.lado] : []), ...(fim.cabe && fim.fim && fim.altura > 150 ? [] : [JSON.stringify(fim)])]; confere(nome + ': ' + parte + ' sem problema de leitura ou corte', !r.length, r.slice(0, 8));
  };
  const fechar = async raiz => { await clicar(p, raiz + '.acn-fechar', '', 500); if (await existe(p, '.acn-dialogo')) { await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].find(b => !/^cancelar/i.test(b.innerText.trim())).click()); await espera(500); } await sumiu(p, raiz); if (estreito) await clicar(p, T + '.acn-vn-voltar', ''); };
  try {
    await abrirOp(p, 'A901', 'Kiting 100%', KIT); await mede('kit', KIT); await clicar(p, KIT + 'button', 'Pedir ', 800); await mede('pedir', PEDIR); await clicar(p, PEDIR + 'button', 'Cancelar', 400); await clicar(p, KIT + '.acn-opit-semnum input', '', 200); await clicar(p, KIT + '.acn-modal-rodape button', 'Confirmar', 900); await p.evaluate(() => { const d = document.querySelector('.acn-dialogo button'); if (d) d.click(); }); await espera(300); if (await existe(p, KIT)) { await mede('kit-tentou', KIT); await fechar(KIT); }
    await abrirOp(p, 'A941', 'Embalar e enviar', EMB); await mede('embalar', EMB); await clicar(p, EMB + '.acn-modal-rodape button', 'Finalizar', 900); await mede('embalar-falta', EMB); confere(nome + ': os passos ficam presos no alto', await p.evaluate(s => { const n = document.querySelector(s + ' .acn-alm-passos').getBoundingClientRect(), c = document.querySelector(s + ' .acn-modal-corpo').getBoundingClientRect(); return Math.abs(n.top - c.top) <= 2 && n.left <= c.left + 1 && n.right >= c.right - 18; }, EMB.trim())); await fechar(EMB);
    await abrirOp(p, 'A942', 'Embalar e enviar', EMB); await clicar(p, EMB + '#alm-frete button', 'FOB', 300); await mede('sem-cep', EMB); await fechar(EMB);
    await abrirOp(p, 'A943', 'Embalar e enviar', EMB); await por(p, '#alm-unidades', '2'); await p.select(EMB + '[data-teste=faltando-escolha]', '__livre__'); await clicar(p, EMB + '.acn-alm-serial-sem input', '', 300); await mede('venda', EMB); await fechar(EMB);
    await abrirOp(p, 'A944', 'Registrar complemento', COMP); await mede('complemento', COMP); await fechar(COMP); await abrirOp(p, 'A945', 'Kiting 100% em lote', LOTE); await clicar(p, LOTE + '.acn-alm-serial-sem input', '', 200); await mede('lote', LOTE);
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { kit, embalar, venda, complemento, lote, telecom, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: Number(process.env.JUNTOS) || 2 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
