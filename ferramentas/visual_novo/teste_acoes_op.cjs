// Testa as JANELAS DE AÇÃO DA OP no visual novo (etapa 2, terceira fatia): edição completa, em lote e do Comercial, copiar, trocar fluxo, liberar ao Fiscal, saída conjunta, andamento e arquivos.
// Dados INVENTADOS e toda gravação bloqueada: o que cada janela mostra, o que grava, as leituras recusadas, o contraste e o tamanho.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_acoes_op.cjs
//   SO=editar|lote|comercial|copiar|trocar|liberar|saida|andamento|arquivos|layout roda uma parte;  FOTOS=<pasta fora do repositório> guarda as fotos.
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const { banco, uuid } = require('./op_dados_inventados.cjs');
const saida = require('../teste_enderecos/saida_conjunta_dados.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 500) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };

const NOTAS = [
  { id: uuid(800), texto: 'O carro chega na sexta. Ver https://exemplo.invalid/rota', usuario_nome: 'Marina Exemplo', usuario_id: 'outra-pessoa', setor: 'Comercial', criado_em: '2026-12-20T13:00:00Z' },
  { id: uuid(801), texto: 'Suporte refeito.\nSegunda linha da nota.', usuario_nome: 'Lia Exemplo', usuario_id: 'outra-pessoa', setor: 'Producao', criado_em: '2026-12-19T13:00:00Z', editado_em: '2026-12-19T15:00:00Z', texto_original: 'Suporte.' },
];
const simular = ({ falha, notas = NOTAS } = {}) => { const base = banco({ falha }); return (url, r) => {
  if (falha && falha.test(url)) return { status: 500, body: { message: 'falha de prova' } };
  if (/\/op_acompanhamentos\?/.test(url) && r.method() === 'GET') return { body: notas, headers: { 'Content-Range': `0-${notas.length - 1}/${notas.length}` } };
  if (/\/rpc\/op_saida/.test(url) || /A992\d\.2612|a992\d\.2612|00000000-0000-4000-8000-0000000000(1[1-7]|5[12])/.test(url)) { const s = saida.simular(url, r); if (s) return s; }
  if (r.method() === 'HEAD' && /\/oples\?/.test(url)) return { body: [], headers: { 'Content-Range': '*/2' } };   // o tamanho do lote
  return base(url, r);
}; };
const abrirSistema = ({ falha, notas, ...o } = {}) => entrar({ largura: 1440, altura: 900, simular: simular({ falha, notas }), escritaSimulada: (u, m, corpo) => ({ status: m === 'POST' ? 201 : 200, body: m === 'GET' ? [] : [{ id: uuid(1) }] }), ...o }).then(t => ({ ...t, p: t.page }));
async function ir(p, numero) {
  await p.goto(BASE + '?n=' + Math.random().toString(36).slice(2) + '#/op/' + numero.replace('/', '%2F'), { waitUntil: 'domcontentloaded' }); await esperarSistema(p);
  await p.waitForSelector('.acn-jop[role=dialog]', { timeout: 40000 }); await espera(1500);
}
const visivel = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, visivel);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || b.getAttribute('aria-label') === q); if (e) e.click(); return !!e; }, s, t, visivel);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const desligado = (p, s, t) => p.evaluate((x, q) => { const b = [...document.querySelectorAll(x)].find(e => e.innerText.trim().startsWith(q)); return b ? b.disabled : 'não achei'; }, s, t);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, n + '.png') }) : null);
/** A janela de cima inteira numa foto: a página cresce até caber. */
const fotoInteira = async (p, n) => { if (!FOTOS) return; const v = p.viewport(); const h = await p.evaluate(() => { const c = [...document.querySelectorAll('.acn-vn-janela > .acn-modal-corpo')].pop(); return c.scrollHeight + 260; }); await p.setViewport({ ...v, height: Math.min(Math.max(h, v.height), 3600) }); await espera(400); await foto(p, n); await p.setViewport(v); await espera(200); };
const digitar = (p, s, valor) => p.evaluate((x, t) => { const c = document.querySelector(x); const P = c.tagName === 'TEXTAREA' ? HTMLTextAreaElement : c.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement; c.focus(); Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(c, t); c.dispatchEvent(new Event(c.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, valor).then(() => espera(250));
const pelaOp = async (p, numero, item) => { await ir(p, numero); await clicar(p, '.acn-jop > .acn-modal-cab button', 'Mais ações da OP', 400); await clicar(p, '.acn-menu [role=menuitem]', item, 1500); };
const pessoa = (perfil, x) => ({ ...USUARIO_ADMIN, perfil, abas_permitidas: null, ver_valores: true, ...x });
const avisos = p => texto(p, '.acn-aviso'), dialogo = p => texto(p, '.acn-dialogo, [role=alertdialog]');
const clicarFora = async p => { await p.mouse.click(4, 450); await espera(700); };
const gravou = (t, metodo, tabela) => t.gravacoes.filter(g => g.metodo === metodo && new RegExp(`/${tabela}(\\?|$)`).test(g.url)).map(g => g.corpo);
const naoEncosta = nome => p => p.evaluate(n => { const l = [...document.querySelectorAll('.modal-overlay')].filter(e => e.getClientRects().length); const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return l.length > 1 && (e.closest('[role=dialog]') || document.body).getAttribute('aria-label') === n; }, nome);
const comErroDePagina = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);

const EDITAR = '[role=dialog][aria-label^="Editar OP"] ';
async function editar() {
  const t = await abrirSistema(), { p } = t;
  try {
    await pelaOp(p, 'A9001.2612', 'Editar OP'); await fotoInteira(p, 'editar');
    confere('editar: abre por cima da janela da OP', await naoEncosta('Editar OP A9001.2612')(p));
    const s = await texto(p, EDITAR);
    confere('editar: os oito grupos', ['Identificação', 'Veículo / envio', 'Datas e prazos', 'Valores', 'Status', 'Responsáveis', 'Textos'].every(g => s.toLowerCase().includes(g.toLowerCase())), s.slice(0, 300));
    confere('editar: os 46 campos', (await textos(p, EDITAR + '.acn-oe-rot')).length === 46, (await textos(p, EDITAR + '.acn-oe-rot')));
    confere('editar: explica o status e o histórico', /O status muda a fase da OP sem passar pelos botões do fluxo.*fica no histórico/.test(s));
    await clicar(p, EDITAR + '.acn-modal-rodape button', 'Salvar alterações'); confere('editar: sem mudança avisa', /Nenhum campo foi alterado/.test(await avisos(p)), await avisos(p));
    await digitar(p, EDITAR + '[aria-label="Chassi"]', '9BTESTE0000000099');
    confere('editar: marca o campo e conta', /Chassi alterado/i.test(await texto(p, EDITAR + '.acn-oe-rot[data-mudou]')) && /\(1 campo alterado\)/.test(await texto(p, EDITAR + '.acn-modal-rodape')), await texto(p, EDITAR + '.acn-modal-rodape'));
    await clicar(p, EDITAR + '.acn-modal-rodape button', 'Salvar alterações'); confere('editar: sem motivo não grava', /Informe o motivo/.test(await avisos(p)) && !gravou(t, 'PATCH', 'oples').length);
    await clicarFora(p); confere('editar: clicar fora pergunta e oferece salvar', /Salvar e fechar.*Fechar sem salvar|Fechar sem salvar.*Salvar e fechar/.test(await dialogo(p)), await dialogo(p));
    await clicar(p, '.acn-dialogo button', 'Continuar', 400);
    await digitar(p, EDITAR + '[aria-label="Motivo da alteração"]', 'chassi trocado pela montadora'); await clicar(p, EDITAR + '.acn-modal-rodape button', 'Salvar alterações', 2500);
    confere('editar: grava só o que mudou', gravou(t, 'PATCH', 'oples')[0] === '{"chassi":"9BTESTE0000000099"}', gravou(t, 'PATCH', 'oples'));
    confere('editar: histórico com antes, depois e motivo', gravou(t, 'POST', 'logs_movimentacao_opl').some(c => /Chassi: 9BTESTE0000000001 → 9BTESTE0000000099\. Motivo: chassi trocado/.test(c)), gravou(t, 'POST', 'logs_movimentacao_opl'));
    confere('editar: fecha ao salvar', !(await textos(p, EDITAR)).length);
    await pelaOp(p, 'A9001.2612', 'Editar OP'); await clicarFora(p); confere('editar: clicar fora sem mudança fecha só ela', !(await textos(p, EDITAR)).length && (await textos(p, '.acn-jop')).length === 1);
    await pelaOp(p, 'A9005.2612/01', 'Editar OP'); confere('editar: unidade de lote escolhe a quem vale', /Esta alteração vale para.*Só esta unidade \(\/01\).*O lote inteiro \(2 unidades\)/i.test(await texto(p, EDITAR)), (await texto(p, EDITAR)).slice(0, 300));
    comErroDePagina(t);
  } finally { await t.browser.close(); }
}

const LOTE = '[role=dialog][aria-label^="Editar 2 OPs"] ';
async function lote() {
  const t = await abrirSistema(), { p } = t;
  try {
    await pelaOp(p, 'A9005.2612/01', 'Editar lote'); await foto(p, 'editar-lote');
    confere('lote: quais OPs e quantas mudam', /A9005\.2612\/01 · A9005\.2612\/02/.test(await texto(p, LOTE)) && /Aplicar em \d OPs?/.test(await texto(p, LOTE + '.acn-modal-rodape')), await texto(p, LOTE));
    confere('lote: todos os campos na lista', await p.evaluate(s => document.querySelector(s + '[aria-label="Campo a alterar"]').options.length === 46, LOTE));
    await digitar(p, LOTE + '[aria-label="Campo a alterar"]', 'status_geral'); confere('lote: avisa que o status pula o fluxo', /Mudar o status tira as OPs da fase atual/.test(await texto(p, LOTE)));
    await digitar(p, LOTE + '[aria-label="Campo a alterar"]', 'local_instalacao'); await digitar(p, LOTE + '[aria-label="Local de instalação"]', 'Matriz');
    await clicar(p, LOTE + '.acn-modal-rodape button', 'Aplicar em 2 OPs'); confere('lote: pede o motivo', /Informe o motivo/.test(await avisos(p)));
    await digitar(p, LOTE + '[aria-label="Motivo da alteração em lote"]', 'prova'); await clicar(p, LOTE + '.acn-modal-rodape button', 'Aplicar em 2 OPs', 2500);
    confere('lote: grava nas duas', gravou(t, 'PATCH', 'oples').filter(c => c === '{"local_instalacao":"Matriz"}').length === 2, gravou(t, 'PATCH', 'oples'));
    confere('lote: fecha', !(await textos(p, LOTE)).length); comErroDePagina(t);
  } finally { await t.browser.close(); }
}

const listaDoCrm = async (p, numero) => {
  await p.goto(BASE + '?n=' + Math.random().toString(36).slice(2) + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(p);
  await p.waitForFunction(n => document.body.innerText.includes(n), { timeout: 60000 }, numero); await espera(1200);
};
const naLinha = async (p, numero, seletor, ms = 700) => {
  const ok = await p.evaluate((n, s) => { const tr = [...document.querySelectorAll('tr')].filter(x => x.innerText.includes(n) && x.querySelector(s)).pop(); const b = tr && tr.querySelector(s); if (b) b.click(); return !!b; }, numero, seletor);
  if (!ok) throw new Error('não achei ' + seletor + ' na linha de ' + numero); await espera(ms);
};
const editarNoCrm = async (p, numero) => { await listaDoCrm(p, numero); await naLinha(p, numero, 'button[aria-label="Mais ações desta OP"]'); await clicar(p, '.acn-menu [role=menuitem]', 'Editar a OP', 1500); };
async function comercial() {
  let t = await abrirSistema(), { p } = t;
  try {
    await editarNoCrm(p, 'A9001.2612'); await fotoInteira(p, 'comercial'); let s = await texto(p, EDITAR);
    confere('comercial: quem é e em que etapa', /Editar OP A9001\.2612.*Prefeitura de Vale Azul · Em Espera PCP/.test(s), s.slice(0, 200));
    confere('comercial: os grupos', ['Identificação', 'Veículo / envio', 'Datas e prazos', 'Faturamento', 'Valores', 'Responsáveis', 'Serviço de terceiro', 'Textos e observações'].every(g => s.toLowerCase().includes(g.toLowerCase())), s.slice(0, 300));
    confere('comercial: sem figurinhas nos nomes', !/[\u{1F300}-\u{1FAFF}⚠]/u.test((await textos(p, EDITAR + '.acn-oe-rot')).join(' ')) && (await textos(p, EDITAR + '.acn-oe-rot')).some(x => x === 'Fluxo de entrega'), await textos(p, EDITAR + '.acn-oe-rot'));
    confere('comercial: o modelo só se lê; as dicas aparecem', await p.evaluate(x => document.querySelector(x + '[aria-label="Modelo"]').readOnly, EDITAR) && /a entrega prevista é a chegada do veículo/.test(s) && /Alterar nº/.test(s));
    confere('comercial: caixa e tipos do serviço de terceiro', /Precisa de serviço de terceiro/.test(s) && (await textos(p, EDITAR + '.acn-oe-multi label[data-sel]')).join() === 'Película,Plotagem' || (await textos(p, EDITAR + '.acn-oe-multi label[data-sel]')).sort().join() === 'Película,Plotagem', await textos(p, EDITAR + '.acn-oe-multi label'));
    confere('comercial: OP com CPF/CNPJ do cliente abre sem nada alterado', /Nada alterado ainda/.test(await texto(p, EDITAR + '.acn-oe-rodape')) && !(await textos(p, EDITAR + '.acn-oe-rot[data-mudou]')).length, [await texto(p, EDITAR + '.acn-oe-rodape'), await textos(p, EDITAR + '.acn-oe-rot[data-mudou]')]);
    await digitar(p, EDITAR + '[aria-label="Placa"]', 'TST1B11'); confere('comercial: marca e conta o que mudou', /Placa alterado/.test(await texto(p, EDITAR + '.acn-oe-rot[data-mudou]')) && /\(?1 campo alterado/.test(await texto(p, EDITAR + '.acn-oe-rodape')), await texto(p, EDITAR + '.acn-oe-rodape'));
    await clicar(p, EDITAR + '.acn-oe-rodape button', 'Salvar alterações', 2500); confere('comercial: grava', gravou(t, 'PATCH', 'oples').some(c => /"placa":"TST1B11"/.test(c)), gravou(t, 'PATCH', 'oples'));
    await editarNoCrm(p, 'A9009.2612'); s = (await textos(p, EDITAR + '.acn-oe-rot')).join('|');
    confere('comercial: começa sem nada alterado', /Nada alterado ainda/.test(await texto(p, EDITAR + '.acn-oe-rodape')), await texto(p, EDITAR + '.acn-oe-rodape'));
    confere('comercial: OP de envio pede frete e endereço, sem chassi', /Frete \(CIF\/FOB\)/.test(s) && /Rua de entrega/.test(s) && /Observações do envio/.test(s) && /Somar o frete cotado/.test(s) && !/Chassi/.test(s), s); comErroDePagina(t);
  } finally { await t.browser.close(); }
  t = await abrirSistema({ usuario: pessoa('Comercial', { ver_valores: false, nome: 'Vendedora Exemplo', abas_permitidas: ['crm'] }) }); p = t.p;
  try {
    await editarNoCrm(p, 'A9001.2612'); const s = await texto(p, EDITAR); await foto(p, 'comercial-sem-valores');
    confere('comercial sem "Ver valores": nenhum valor, e diz por quê', !/Valor total|Valor M\.O\./.test(s) && /valores estão ocultos para o seu acesso/.test(s), s.slice(0, 300));
  } finally { await t.browser.close(); }
}

const COPIAR = '[role=dialog][aria-label="Copiar OP"] ';
async function copiar() {
  const t = await abrirSistema(), { p } = t;
  try {
    await pelaOp(p, 'A9001.2612', 'Copiar OP');
    confere('copiar: começa desligado', await desligado(p, COPIAR + 'button', 'Criar a cópia') === true);
    await digitar(p, '#cop-numeros', '9101\n9102\n@@@'); await clicar(p, COPIAR + '[data-teste=copiar-itens-vendidos] button', 'Copiar os 2', 900); await fotoInteira(p, 'copiar');
    const s = await texto(p, COPIAR);
    confere('copiar: uma linha por número, com o errado dito', /A9101\.2612.*A9102\.2612/.test(await texto(p, COPIAR + '[data-teste=numeros-das-copias]')) && (await textos(p, COPIAR + 'td.acn-txt-erro')).length === 1, await texto(p, COPIAR + 'table'));
    confere('copiar: o que leva e o que não leva', /A cópia leva.*A cópia NÃO leva/i.test(s) && (await textos(p, COPIAR + '.acn-jop-leva li')).length > 6);
    confere('copiar: com número errado não cria', await desligado(p, COPIAR + '.acn-modal-rodape button', 'Criar') === true);
    await digitar(p, '#cop-numeros', '9101\n9102'); await espera(500); confere('copiar: liga e diz quantas', await desligado(p, COPIAR + '.acn-modal-rodape button', 'Criar 2 cópias') === false, await texto(p, COPIAR + '.acn-modal-rodape'));
    await clicar(p, COPIAR + '[data-teste=copiar-itens-vendidos] button', 'Não copiar', 500); confere('copiar: sem itens avisa', /sem itens vendidos, sem lista de material/.test(await texto(p, COPIAR)));
    await clicarFora(p); confere('copiar: clicar fora pergunta', /Fechar sem salvar/.test(await dialogo(p))); comErroDePagina(t);
  } finally { await t.browser.close(); }
}

const TROCAR = '[data-teste=trocar-fluxo] ';
async function trocar() {
  const t = await abrirSistema(), { p } = t;
  try {
    await pelaOp(p, 'A9005.2612/01', 'Trocar o fluxo desta unidade'); await espera(1200);
    confere('trocar: a situação de hoje', /Hoje: Adaptação na matriz · etapa "Em Espera PCP" · Prefeitura de Vale Azul/.test(await texto(p, TROCAR)), (await texto(p, TROCAR)).slice(0, 300));
    await digitar(p, TROCAR + 'select', 'envio_material'); await espera(700); await clicar(p, TROCAR + 'button', 'CIF', 600); await fotoInteira(p, 'trocar');
    const s = await texto(p, TROCAR); confere('trocar: CIF pede o endereço completo e diz o que falta', /Rua \*.*Número \*.*Bairro \*.*Quem recebe \*/.test(s) && (await textos(p, TROCAR + '[data-teste=falta-na-troca]')).length === 1, s.slice(0, 500));
    confere('trocar: desligado enquanto falta', await desligado(p, TROCAR + '.acn-modal-rodape button', 'Trocar o fluxo') === true);
    await ir(p, 'A9001.2612'); comErroDePagina(t);
  } finally { await t.browser.close(); }
}

const FISCAL = '[data-teste=liberar-fiscal] ';
async function liberar() {
  let t = await abrirSistema(), { p } = t;
  try {
    await ir(p, 'A9002.2612'); await clicar(p, '.acn-jop button', 'Liberar para Fiscal', 2500); await fotoInteira(p, 'liberar');
    const s = await texto(p, FISCAL);
    confere('liberar: por cima, com as partes', ['Cliente e nota', 'Empresa que fatura', 'O que compõe o valor cobrado', 'Dados fiscais do cadastro', 'Itens vendidos', 'Recado ao Fiscal'].every(x => s.toLowerCase().includes(x.toLowerCase())), s.slice(0, 500));
    confere('liberar: diz o que falta e não libera', /Falta corrigir \(\d\)/.test(s) && /Para liberar falta:/.test(s) && await desligado(p, FISCAL + 'button', 'Liberar ao Fiscal') === true);
    confere('liberar: salvar só liga com mudança', await desligado(p, FISCAL + 'button', 'Salvar correções') === true);
    await digitar(p, FISCAL + 'textarea', 'Nota só depois do dia 5'); confere('liberar: correção não salva', /Correção não salva/.test(await texto(p, FISCAL)) && await desligado(p, FISCAL + 'button', 'Salvar correções') === false);
    await clicar(p, FISCAL + '.acn-fechar', '', 700); confere('liberar: o X pergunta', /correções não salvas/.test(await dialogo(p)), await dialogo(p)); comErroDePagina(t);
  } finally { await t.browser.close(); }
  t = await abrirSistema({ usuario: pessoa('Comercial', { ver_valores: false, nome: 'Vendedora Exemplo', abas_permitidas: ['crm'] }) }); p = t.p;
  try { await ir(p, 'A9002.2612'); await clicar(p, '.acn-jop button', 'Liberar para Fiscal', 2500); const s = await texto(p, FISCAL); confere('liberar sem "Ver valores": nenhum real e diz por quê', !/R\$/.test(s) && /só aparecem para quem tem a permissão/.test(s), s.slice(0, 300)); } finally { await t.browser.close(); }
}

const SAIDA = '[data-teste=janela-saida-conjunta] ';
async function saidaConjunta() {
  const t = await abrirSistema(), { p } = t;
  try {
    await pelaOp(p, 'A9926.2612', 'Sair no mesmo dia'); await foto(p, 'saida-pedir');
    confere('saída: a própria OP marcada e travada', await p.evaluate(s => { const c = document.querySelector(s + '[data-candidata="A9926.2612"] input'); return c.checked && c.disabled; }, SAIDA));
    confere('saída: com uma só não pede', await desligado(p, SAIDA + '.acn-modal-rodape button', 'Sair no mesmo dia') === true);
    await clicar(p, SAIDA + '[data-candidata="A9927.2612"]', '', 400); confere('saída: clicar na linha marca e avisa a mistura', /2 marcadas/i.test(await texto(p, SAIDA)) && /diferentes/.test(await texto(p, SAIDA + '.acn-vn-faixa')), await texto(p, SAIDA));
    await clicarFora(p); confere('saída: marcar OPs não pergunta ao fechar', !(await textos(p, SAIDA)).length && !(await dialogo(p)), await dialogo(p));
    await ir(p, 'A9924.2612'); const f = await texto(p, '[data-teste=faixa-saida-conjunta]'); confere('saída: a faixa na janela da OP', /Saída conjunta SC-00008/.test(f) && /A9923\.2612/.test(f), f);
    await clicar(p, '[data-teste=faixa-saida-conjunta] button', 'Ver a saída conjunta', 900); await foto(p, 'saida-grupo'); const s = await texto(p, SAIDA);
    confere('saída: o grupo, a situação de cada uma e tirar', (await textos(p, SAIDA + '[data-membro]')).length === 3 && (await textos(p, SAIDA + '[data-membro] button')).every(x => x === 'Tirar') && /Pedida por ZZTESTE Comercial/.test(s), s.slice(0, 400));
    confere('saída: rodapé', ['Registrar a saída do grupo', 'Incluir OPs', 'Fechar', 'Desfazer o grupo'].every(x => s.includes(x)) && await desligado(p, SAIDA + '.acn-modal-rodape button', 'Registrar a saída') === true, await textos(p, SAIDA + '.acn-modal-rodape button'));
    await clicar(p, SAIDA + '.acn-modal-rodape button', 'Incluir OPs', 900); confere('saída: incluir mostra a lista e o cancelar da inclusão', /Incluir OPs no grupo/i.test(await texto(p, SAIDA)) && /Cancelar a inclusão/.test(await texto(p, SAIDA + '.acn-modal-rodape')));
    await clicar(p, SAIDA + '.acn-modal-rodape button', 'Cancelar a inclusão', 400); await clicar(p, SAIDA + '.acn-modal-rodape button', 'Desfazer o grupo', 600); confere('saída: desfazer pede o motivo', /Diga o motivo/.test(await dialogo(p)), await dialogo(p)); comErroDePagina(t);
  } finally { await t.browser.close(); }
}

const ANDA = '[role=dialog][aria-label="Acompanhamentos"] ';
async function andamento() {
  let t = await abrirSistema(), { p } = t;
  try {
    await ir(p, 'A9005.2612/01'); await clicar(p, '.acn-jop button', 'Ver todas e registrar', 1500); await foto(p, 'andamento'); const s = await texto(p, ANDA);
    confere('andamento: quantos, de que OP, notas com setor e hora', /Acompanhamentos.*2 registro\(s\).*OP A9005\.2612\/01 — Prefeitura/.test(s) && /Marina Exemplo Comercial 20\/12\/2026/.test(s) && /editada em/.test(s), s.slice(0, 500));
    confere('andamento: link da nota abre', await p.evaluate(x => !!document.querySelector(x + 'a[href="https://exemplo.invalid/rota"]'), ANDA));
    confere('andamento: registrar só com texto', await desligado(p, ANDA + '.acn-modal-rodape button', 'Registrar') === true);
    confere('andamento: a outra OP do lote', /0 de 1 marcada/.test(s)); await clicar(p, ANDA + 'button', 'Marcar todas', 300); confere('andamento: marcar todas', /1 de 1 marcada/.test(await texto(p, ANDA)));
    await digitar(p, ANDA + 'textarea', 'Carro lavado'); await clicarFora(p); confere('andamento: clicar fora com texto pergunta', /Fechar sem salvar/.test(await dialogo(p))); await clicar(p, '.acn-dialogo button', 'Continuar', 400);
    await clicar(p, ANDA + '.acn-modal-rodape button', 'Registrar', 1800); const g = JSON.parse(gravou(t, 'POST', 'op_acompanhamentos')[0] || '[]');
    confere('andamento: grava nas duas OPs numa vez', g.length === 2 && g.every(x => x.texto === 'Carro lavado' && x.referencia_tipo === 'op') && g.map(x => x.referencia_id).join() === 'A9005.2612/01,A9005.2612/02', g);
    await clicar(p, ANDA + '[data-nota] button', 'Editar', 400); confere('andamento: editar a nota ali mesmo', (await textos(p, ANDA + '[data-edicao-nota]')).length === 1);
    await digitar(p, ANDA + '[data-edicao-nota] textarea', 'O carro chega na segunda.'); await clicarFora(p); confere('andamento: clicar fora editando a nota oferece salvar', /Salvar e fechar/.test(await dialogo(p)), await dialogo(p)); await clicar(p, '.acn-dialogo button', 'Continuar', 400);
    await clicar(p, ANDA + '[data-edicao-nota] button', 'Salvar', 1500);
    confere('andamento: a edição guarda o texto de antes', gravou(t, 'PATCH', 'op_acompanhamentos').some(c => /chega na segunda/.test(c) && /"texto_original":"O carro chega na sexta/.test(c)), gravou(t, 'PATCH', 'op_acompanhamentos'));
    await clicar(p, ANDA + '[data-nota] button', 'Apagar', 500); confere('andamento: apagar pergunta', /Apagar esta nota/.test(await dialogo(p))); comErroDePagina(t);
  } finally { await t.browser.close(); }
  t = await abrirSistema({ usuario: pessoa('Produção', { nome: 'Operador Exemplo', abas_permitidas: ['producao'] }), falha: /\/op_acompanhamentos\?/ }); p = t.p;
  try { await ir(p, 'A9001.2612'); await clicar(p, '.acn-jop button', 'Ver todas e registrar', 1500).catch(() => clicar(p, '.acn-jop button', 'Registrar', 1500)); const s = await texto(p, ANDA); await foto(p, 'andamento-nao-leu'); confere('andamento não lido: diz, e nunca "nenhum"', /Não foi possível ler os acompanhamentos.*Tentar de novo/.test(s) && !/Nenhum acompanhamento/.test(s), s); } finally { await t.browser.close(); }
  t = await abrirSistema({ usuario: pessoa('Produção', { nome: 'Operador Exemplo', abas_permitidas: ['producao'] }) }); p = t.p;
  try { await ir(p, 'A9001.2612'); await clicar(p, '.acn-jop button', 'Ver todas e registrar', 1500); confere('andamento: quem não escreveu não edita nem apaga', !(await textos(p, ANDA + '[data-nota] button')).length && (await textos(p, ANDA + '[data-nota]')).length === 2); } finally { await t.browser.close(); }
}

const ARQ = '[role=dialog][aria-label="Arquivos"] ';
const abrirArquivos = async (p, ms = 1300) => { await listaDoCrm(p, 'A9001.2612'); await naLinha(p, 'A9001.2612', '.acn-anx-ver', ms); };
async function arquivos() {
  let t = await abrirSistema(), { p } = t;
  try {
    await abrirArquivos(p); await foto(p, 'arquivos'); const s = await texto(p, ARQ);
    confere('arquivos: de quem, quantos, tipos', /Arquivos — A9001\.2612.*2 arquivos.*Chassi: 9BTESTE0000000001 · Adaptação/.test(s) && /Proposta \(1\).*Foto \(1\)/.test(s), s.slice(0, 400));
    confere('arquivos: nome, quem, abrir, baixar, tirar e baixar todos', /pedido do cliente\.pdf.*Comercial · Rui Exemplo/.test(s) && (await textos(p, ARQ + '[data-anexo]')).every(x => /Abrir.*Baixar/.test(x)) && (await textos(p, ARQ + '[aria-label="Remover arquivo"]')).length === 2 && /Baixar todos \(2\)/.test(s), s);
    const arrastar = (tipo, nomes) => p.evaluate((x, y, n) => { const d = new DataTransfer(); n.forEach(k => d.items.add(new File(['x'], k))); document.querySelector(x).dispatchEvent(new DragEvent(y, { bubbles: true, cancelable: true, dataTransfer: d })); }, ARQ.trim(), tipo, nomes).then(() => espera(600));
    await arrastar('dragenter', ['a.pdf']); confere('arquivos: arrastar acende e diz solte', /Solte os arquivos para anexar/.test(await texto(p, ARQ)) && await p.evaluate(() => !!document.querySelector('.acn-anx-vn.arrastando'))); await foto(p, 'arquivos-arrastando');
    await arrastar('drop', ['programa.exe']); confere('arquivos: tipo recusado é dito', (t.alertas || []).concat(await avisos(p)).some(a => /programa\.exe \(tipo de arquivo não aceito/.test(a)), t.alertas); confere('arquivos: nada enviado', !t.gravacoes.some(g => /storage|opl_anexos/.test(g.url)));
    await arrastar('drop', ['planta.pdf']); await espera(1200); confere('arquivos: o aceito sobe', t.gravacoes.some(g => /\/storage\/v1\/object\//.test(g.url) && /planta\.pdf/.test(g.url)), t.gravacoes.map(g => g.url.slice(-90)));
    await clicar(p, ARQ + '[aria-label="Remover arquivo"]', '', 500); confere('arquivos: tirar pergunta', /Remover este arquivo/.test(await dialogo(p)), await dialogo(p)); comErroDePagina(t);
    await clicar(p, '.acn-dialogo button', 'Cancelar', 500); await clicarFora(p); confere('arquivos: desistir de tirar não faz a janela perguntar', !(await textos(p, ARQ)).length && !(await dialogo(p)), await dialogo(p));
  } finally { await t.browser.close(); }
  t = await abrirSistema({ falha: /\/opl_anexos\?select=\*/ }); p = t.p;
  try { await abrirArquivos(p); const s = await texto(p, ARQ); confere('arquivos não lidos: diz, e nunca "nenhum"', /Não foi possível ler os arquivos.*Tentar de novo/.test(s) && !/Nenhum arquivo anexado/.test(s), s); } finally { await t.browser.close(); }
}

const TAMANHOS = [['computador', 1440, 900, false], ['notebook', 1180, 720, false], ['tablet-deitado', 1180, 820, true], ['tablet', 820, 1180, true], ['celular', 390, 844, true], ['celular-pequeno', 360, 640, true]];
const layout = Object.fromEntries(TAMANHOS.map(([nome, largura, altura, toque]) => ['layout-' + nome, async () => {
  const t = await abrirSistema({ largura, altura, toque }), { p } = t;
  const passo = async (janela, abre) => { try { await p.evaluate(() => document.body.classList.remove('dark')); await abre();
    for (const tema of ['claro', 'escuro']) { if (tema === 'escuro') { await p.evaluate(() => document.body.classList.add('dark')); await espera(700); } const r = await medir(p, `[role=dialog][aria-label^="${janela}"]`); confere(`medida ${janela} ${nome} ${tema}`, !r.length, r); if (nome === 'celular' || nome === 'tablet' || tema === 'escuro' && nome === 'computador') await fotoInteira(p, `${nome}-${tema}-${janela.replace(/\W+/g, '')}`); }
  } catch (e) { erros.push(`medida ${janela} ${nome} parou: ${String(e.message).slice(0, 300)}`); } };
  try {
    await passo('Editar OP', () => pelaOp(p, 'A9005.2612/01', 'Editar OP').then(() => digitar(p, EDITAR + '[aria-label="Chassi"]', 'X')));
    await passo('Editar 2 OPs', () => pelaOp(p, 'A9005.2612/01', 'Editar lote'));
    await passo('Copiar OP', () => pelaOp(p, 'A9001.2612', 'Copiar OP').then(() => digitar(p, '#cop-numeros', '9101\n@@@')).then(() => clicar(p, COPIAR + '[data-teste=copiar-itens-vendidos] button', 'Não copiar', 700)));
    await passo('Trocar o fluxo', () => pelaOp(p, 'A9005.2612/01', 'Trocar o fluxo desta unidade').then(() => espera(900)).then(() => digitar(p, TROCAR + 'select', 'envio_material')).then(() => espera(500)).then(() => clicar(p, TROCAR + 'button', 'CIF', 500)));
    await passo('Liberar ao Fiscal', () => ir(p, 'A9002.2612').then(() => clicar(p, '.acn-jop button', 'Liberar para Fiscal', 2200)));
    await passo('Sair no mesmo dia', () => pelaOp(p, 'A9926.2612', 'Sair no mesmo dia').then(() => clicar(p, SAIDA + '[data-candidata="A9927.2612"] input', '', 300)));
    await passo('Saída conjunta', () => ir(p, 'A9924.2612').then(() => clicar(p, '[data-teste=faixa-saida-conjunta] button', 'Ver a saída conjunta', 900)));
    await passo('Acompanhamentos', () => ir(p, 'A9005.2612/01').then(() => clicar(p, '.acn-jop button', 'Ver todas e registrar', 1300)));
    await passo('Arquivos', () => abrirArquivos(p));
    if (nome !== 'notebook') await passo('Editar OP A9009', () => editarNoCrm(p, 'A9009.2612'));
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { editar, lote, comercial, copiar, trocar, liberar, saida: saidaConjunta, andamento, arquivos, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
