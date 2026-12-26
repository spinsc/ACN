// Teste de NAVEGADOR dos documentos que passaram a dizer a empresa (04/12/2026, regra "Uma operação, dois CNPJ"): quem compra (pedido e ordem de compra impressa),
// quem paga (pagamento de terceiro, despesa do centro de custo, verba da viagem) e a conta bancária da conciliação.
// Padrão do projeto: conta ZZTESTE, TODA gravação abortada ou simulada (só se confere o que SERIA gravado) e as leituras destes documentos SIMULADAS com dados inventados.
// Como rodar (servidor de desenvolvimento DESTA pasta de pé, fora do horário de uso: cada cena abre o sistema e lê o banco real para o resto da casca):
//   BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_fiscal/teste_dois_cnpj_tela.cjs [cena]     cenas: pagamentos compras conciliacao despesa viagem
const fs = require('fs');
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK     ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + String(extra).slice(0, 400) : '')); } };
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const dois = n => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const dia = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); return iso(d); };
const agora = () => new Date().toISOString();

// os perfis das empresas (inventados: nenhum dado real entra no teste)
const PERFIS = [
  { codigo: 'ACN', razao_social: 'ALFA INVENTADA COMERCIO LTDA', nome_fantasia: 'Alfa', cnpj: '11222333000144', inscricao_estadual: '250000001', logradouro: 'Rua Um', numero: '10', complemento: null, bairro: 'Centro', cidade: 'Cidade Falsa', uf: 'SC', cep: '88000000', telefone: null, email_fiscal: null },
  { codigo: 'DETECH', razao_social: 'BETA INVENTADA MONTAGEM LTDA', nome_fantasia: 'Beta', cnpj: '55666777000188', inscricao_estadual: null, logradouro: 'Rua Dois', numero: '20', complemento: null, bairro: 'Bairro Falso', cidade: 'Cidade Falsa', uf: 'SC', cep: '88000001', telefone: null, email_fiscal: null },
];

const clicarTexto = (page, seletorDaArea, texto) => page.evaluate((s, t) => {
  const area = document.querySelector(s); if (!area) return false;
  const b = [...area.querySelectorAll('button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t);
  if (!b) return false; b.click(); return true;
}, seletorDaArea, texto);
const escolha = (page, seletorDaArea) => page.evaluate((s) => {
  const area = document.querySelector(s); const e = area && area.querySelector('[data-escolha-empresa]');
  if (!e) return null;
  return { valor: e.getAttribute('data-escolha-empresa'), rotulo: e.querySelector('.acn-label').innerText, botoes: [...e.querySelectorAll('button')].map(b => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')), texto: e.innerText.replace(/\s+/g, ' ') };
}, seletorDaArea);
const escolherEmpresa = (page, seletorDaArea, codigo) => page.evaluate((s, c) => {
  const area = document.querySelector(s); const e = area && area.querySelector('[data-escolha-empresa]');
  const b = e && [...e.querySelectorAll('button')].find(x => x.innerText.trim() === c);
  if (!b) return false; b.click(); return true;
}, seletorDaArea, codigo);
const porValor = (page, seletor, valor) => page.evaluate((s, v) => {
  const i = document.querySelector(s); if (!i) return false;
  const proto = i.tagName === 'SELECT' ? HTMLSelectElement.prototype : i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(i, v);
  i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, seletor, valor);

// ═══ CENA 1: PAGAMENTOS DE TERCEIROS ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
async function cenaPagamentos() {
  console.log('\n── Pagamentos de terceiros: quem paga ──');
  const pg = (n, extra) => ({
    id: uuid(n), numero: 'PT-9' + dois(n), prestador_id: uuid(500), favorecido: 'Prestador Inventado ' + n, documento: '00000000000191', valor: 100 * n, vencimento: dia(10), forma: 'pix', tipo: 'servico',
    dados_pagamento: 'pix inventado', nota_fiscal: '1' + n, observacao: null, status: 'solicitado', status_desde: agora(), criado_em: agora(), solicitante_nome: 'ZZTESTE', solicitante_id: null,
    programado_para: null, pago_em: null, pago_por: null, motivo_retorno: null, resumo: [{ id: uuid(600 + n), numero: 'TS-9' + dois(n), tipo: 'Plotagem', ligacao_tipo: 'op', ligacao_rotulo: 'A9999.2612', valor: 100 * n }],
    historico: [], empresa: null, atualizado_em: agora(), ...extra,
  });
  const lista = [pg(1), pg(2, { status: 'programado', programado_para: dia(3) }), pg(3, { status: 'pago', pago_em: dia(-1), pago_por: 'ZZTESTE', empresa: 'DETECH' }), pg(4, { status: 'programado', programado_para: dia(4), empresa: 'ACN' }), pg(5)];
  const { browser, page, gravacoes } = await abrir({
    largura: 1600, altura: 950,
    simular: (url) => {
      if (/\/rest\/v1\/terceiros_pagamentos\?/.test(url)) return { body: lista };
      if (/\/rest\/v1\/terceiros_pagamento_anexos\?/.test(url)) return { body: [] };
      return null;
    },
    escritaSimulada: (url, metodo, corpo) => {
      if (!/rpc\/terceiros_pagamento_mover/.test(url)) return null;
      const a = JSON.parse(corpo); const d = a.p_dados || {};
      const i = lista.findIndex(p => p.id === a.p_id);
      if (i < 0) return { status: 400, body: { message: 'cartão não lido', code: 'TP001' } };
      // a mesma regra do banco: a chave `empresa` enviada vazia é recusada (TP006)
      if ('empresa' in d && !['ACN', 'DETECH'].includes(d.empresa)) return { status: 400, body: { message: 'Diga quem paga: ACN ou DETECH.', code: 'TP006' } };
      lista[i] = { ...lista[i], status: a.p_para, status_desde: agora(), programado_para: d.programado_para || lista[i].programado_para, pago_em: a.p_para === 'pago' ? d.pago_em : null, empresa: d.empresa || lista[i].empresa };
      return { body: lista[i] };
    },
  });
  try {
    await page.goto(BASE + '#/financeiro/pagamentos', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-terc-quadro .acn-terc-card', { timeout: 30000 });
    await espera(800);
    const selos = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-terc-card')].map(c => [c.getAttribute('data-pagamento').slice(-2), [...c.querySelectorAll('.acn-selo')].map(s => s.innerText.trim())])));
    confere('cartão pago pela DETECH mostra o selo DETECH e o programado pela ACN mostra ACN', (selos['03'] || []).includes('DETECH') && (selos['04'] || []).includes('ACN'), JSON.stringify(selos));
    confere('cartão programado antes da regra (sem empresa) leva o aviso "Sem empresa", e o solicitado não leva nada', (selos['02'] || []).includes('Sem empresa') && !(selos['01'] || []).some(s => /ACN|DETECH|Sem empresa/.test(s)), JSON.stringify(selos));

    // pagar o cartão 1: sem empresa não grava
    await page.evaluate(i => document.querySelector(`.acn-terc-card[data-pagamento="${i}"]`).click(), uuid(1));
    await page.waitForSelector('.acn-pgt-jan', { timeout: 10000 });
    const jan = await page.evaluate(() => document.querySelector('.acn-pgt-jan').innerText.replace(/\s+/g, ' '));
    confere('a janela do cartão diz que quem paga ainda não foi informado', /Quem paga\s*Ainda não informado/.test(jan), jan.slice(0, 300));
    await clicarTexto(page, '.acn-pgt-jan .acn-modal-rodape', 'Marcar como pago');
    await page.waitForSelector('.acn-pgt-jan-passo', { timeout: 10000 });
    const e1 = await escolha(page, '.acn-pgt-jan-passo');
    confere('o passo "Marcar como pago" pede a empresa que paga, sem nenhuma marcada', !!e1 && /Empresa que paga \*/i.test(e1.rotulo) && e1.valor === '' && e1.botoes.join(',') === 'ACN,DETECH', JSON.stringify(e1));
    await clicarTexto(page, '.acn-pgt-jan-passo .acn-modal-rodape', 'Confirmar o pagamento');
    await espera(400);
    const erro1 = await page.evaluate(() => (document.querySelector('.acn-pgt-jan-passo .acn-faixa') || {}).innerText || '');
    confere('sem a empresa o pagamento NÃO é gravado e a janela diz o que falta', /Escolha a empresa que paga: ACN ou DETECH/.test(erro1) && !gravacoes.some(g => /terceiros_pagamento_mover/.test(g.url)), erro1);
    await escolherEmpresa(page, '.acn-pgt-jan-passo', 'DETECH');
    await clicarTexto(page, '.acn-pgt-jan-passo .acn-modal-rodape', 'Confirmar o pagamento');
    await espera(1200);
    const g1 = gravacoes.filter(g => /terceiros_pagamento_mover/.test(g.url)).map(g => JSON.parse(g.corpo));
    confere('com a empresa escolhida, a gravação leva a chave empresa = DETECH', g1.length === 1 && g1[0].p_para === 'pago' && g1[0].p_dados.empresa === 'DETECH' && !!g1[0].p_dados.pago_em, JSON.stringify(g1));
    const depois = await page.evaluate(i => { const c = document.querySelector(`.acn-terc-card[data-pagamento="${i}"]`); return c ? { col: c.closest('.acn-terc-col').getAttribute('data-coluna'), selos: [...c.querySelectorAll('.acn-selo')].map(s => s.innerText.trim()) } : null; }, uuid(1));
    confere('o cartão foi a Pago e passou a mostrar o selo DETECH', !!depois && depois.col === 'pago' && depois.selos.includes('DETECH'), JSON.stringify(depois));

    // o cartão 4 (programado pela ACN) já vem com a ACN marcada ao pagar
    await page.evaluate(i => document.querySelector(`.acn-terc-card[data-pagamento="${i}"]`).click(), uuid(4));
    await page.waitForSelector('.acn-pgt-jan', { timeout: 10000 });
    await clicarTexto(page, '.acn-pgt-jan .acn-modal-rodape', 'Marcar como pago');
    await page.waitForSelector('.acn-pgt-jan-passo', { timeout: 10000 });
    const e4 = await escolha(page, '.acn-pgt-jan-passo');
    confere('o cartão que já diz a empresa vem com ela marcada (ninguém escolhe de novo)', !!e4 && e4.valor === 'ACN' && e4.botoes.join(',') === 'ACN*,DETECH', JSON.stringify(e4));
    await clicarTexto(page, '.acn-pgt-jan-passo .acn-modal-rodape', 'Cancelar');
    await espera(300);

    // devolver não pede empresa e não manda a chave
    await page.evaluate(i => document.querySelector(`.acn-terc-card[data-pagamento="${i}"]`).click(), uuid(5));
    await page.waitForSelector('.acn-pgt-jan', { timeout: 10000 });
    await clicarTexto(page, '.acn-pgt-jan .acn-modal-rodape', 'Devolver');
    await page.waitForSelector('.acn-pgt-jan-passo', { timeout: 10000 });
    const e5 = await escolha(page, '.acn-pgt-jan-passo');
    await porValor(page, '#pgt-motivo', 'falta a nota fiscal inventada');
    await clicarTexto(page, '.acn-pgt-jan-passo .acn-modal-rodape', 'Devolver');
    await espera(1000);
    const g5 = gravacoes.filter(g => /terceiros_pagamento_mover/.test(g.url)).map(g => JSON.parse(g.corpo)).find(c => c.p_para === 'devolvido');
    confere('devolver não pede a empresa e a gravação não leva a chave empresa', e5 === null && !!g5 && !('empresa' in g5.p_dados), JSON.stringify({ e5, g5 }));

    // o filtro por empresa vai ao endereço
    const chip = (t) => page.evaluate((txt) => { const g = [...document.querySelectorAll('.acn-chips')].find(x => x.getAttribute('aria-label') === 'Empresa que paga'); const b = g && [...g.querySelectorAll('button')].find(x => x.innerText.trim() === txt); if (b) b.click(); return !!b; }, t);
    await chip('DETECH'); await espera(500);
    const fD = await page.evaluate(() => ({ hash: location.hash, ids: [...document.querySelectorAll('.acn-terc-card')].map(c => c.getAttribute('data-pagamento').slice(-2)).sort() }));
    confere('o filtro DETECH vai ao endereço e mostra só os cartões da DETECH', /empresa=DETECH/.test(fD.hash) && fD.ids.join(',') === '01,03', JSON.stringify(fD));
    await chip('ACN'); await espera(400);
    const fA = await page.evaluate(() => [...document.querySelectorAll('.acn-terc-card')].map(c => c.getAttribute('data-pagamento').slice(-2)).sort().join(','));
    confere('o filtro ACN mostra só os da ACN; o que não diz empresa fica de fora', fA === '04', fA);
    await chip('Todas'); await espera(400);
    const fT = await page.evaluate(() => ({ hash: location.hash, n: document.querySelectorAll('.acn-terc-card').length }));
    confere('"Todas" mostra tudo de novo (também o que não diz empresa) e a chave sai do endereço', fT.n === 5 && !/empresa=/.test(fT.hash), JSON.stringify(fT));
  } finally { await browser.close(); }
}

// ═══ CENA 2: COMPRAS (quem compra) E A ORDEM DE COMPRA IMPRESSA ═══════════════════════════════════════════════════════════════════════════════════
async function cenaCompras() {
  console.log('\n── Compras: quem compra e a ordem de compra impressa ──');
  const pc = (n, extra) => ({
    id: uuid(n), numero_pedido: 'PC-99' + dois(n), codigo_antigo: null, descricao_material: 'Material inventado ' + n, quantidade: 2, quantidade_comprada: null, status_compra: 'Aprovado', opl: null,
    fornecedor: 'Fornecedor Inventado', vencedora_id: null, vencedoras: null, itens: [{ nome: 'Item inventado ' + n, quantidade: 2, unidade: 'un' }], numero_oc: null, data_criacao: agora(), atualizado_em: agora(),
    criado_por: 'zzteste@teste.local', criado_por_nome: 'ZZTESTE', forma_recebimento: null, coletado_em: null, data_prevista_recebimento: null, reprocessos: 0, vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null,
    centro_custo: null, centro_custo_id: null, departamento_id: null, observacoes_compra: null, justificativa_vencedora: null, empresa: null, historico: [], ...extra,
  });
  const PEDIDOS = [
    pc(1), pc(2, { opl: 'D0001.2612' }),
    pc(3, { status_compra: 'Comprado', empresa: 'DETECH', numero_oc: 'OC-2026-9003', data_prevista_recebimento: dia(5), quantidade_comprada: 2 }),
    pc(4, { status_compra: 'Comprado', empresa: null, numero_oc: 'OC-2026-9004', data_prevista_recebimento: dia(6), quantidade_comprada: 2 }),
  ];
  let perfisComErro = true;
  const { browser, page, gravacoes } = await abrir({
    largura: 1700, altura: 1000,
    simular: (url) => {
      if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /order=data_criacao/.test(url)) return { body: PEDIDOS };
      if (/\/rest\/v1\/fiscal_emitentes\?/.test(url)) return perfisComErro ? { status: 500, body: { message: 'erro simulado', code: 'XX000' } } : { body: PERFIS };
      return null;
    },
    escritaSimulada: (url, metodo) => (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && metodo === 'PATCH' ? { body: [] }
      : /rpc\/compra_pagamento_gravar/.test(url) ? { body: { id: uuid(900) } } : null),   // 16/12/2026: a compra também diz como será paga (cartões)
  });
  // o papel impresso: a janela do navegador é trocada por uma que guarda o que seria escrito nela
  await page.evaluateOnNewDocument(() => {
    window.__impressos = []; window.__fechadas = 0;
    window.open = () => ({ document: { write: (h) => window.__impressos.push(String(h)), close: () => {} }, close: () => { window.__fechadas++; } });
  });
  const botaoDoPedido = (numero, teste) => page.evaluate((num, fonte) => {
    const casa = new Function('b', 'return (' + fonte + ')(b)');
    for (const b of document.querySelectorAll('button')) {
      if (!casa(b)) continue;
      let p = b.parentElement;
      for (let i = 0; i < 8 && p; i++, p = p.parentElement) { if ((p.innerText || '').includes(num) && !(p.innerText || '').includes(num.slice(0, 5) + (num.endsWith('1') ? '02' : '01'))) { b.click(); return true; } }
    }
    return false;
  }, numero, teste.toString());
  try {
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('PC-9901'), { timeout: 40000 });
    await espera(1000);

    // ── confirmar a compra sem OP: nada vem marcado e sem a empresa não grava ──
    const abriu1 = await botaoDoPedido('PC-9901', (b) => /^Confirmar/.test(b.innerText.trim()));
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Confirmar compra'), { timeout: 10000 }).catch(() => {});
    const area = await page.evaluate(() => { const e = document.querySelector('[data-escolha-empresa]'); if (!e) return null; let p = e; while (p && !/modal-box/.test(p.className || '')) p = p.parentElement; if (p) p.setAttribute('data-area-teste', '1'); return !!p; });
    const c1 = await escolha(page, '[data-area-teste]');
    confere('a janela "Confirmar compra" pede a empresa que compra; sem OP nada vem marcado nem sugerido', abriu1 && !!area && !!c1 && /Empresa que compra \*/i.test(c1.rotulo) && c1.valor === '' && !/A OP ligada/.test(c1.texto), JSON.stringify({ abriu1, area, c1 }));
    await page.evaluate(() => { const i = document.querySelector('[data-area-teste] input[type="date"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '2030-01-15'); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
    await limparAlertas(page);
    await clicarTexto(page, '[data-area-teste]', 'Confirmar compra');
    await espera(600);
    const al1 = await lerAlertas(page);
    confere('sem a empresa a compra NÃO é confirmada e o aviso diz o que falta', al1.some(a => /Escolha a empresa que compra: ACN ou DETECH/.test(a)) && !gravacoes.some(g => g.metodo === 'PATCH' && /pcp_pedidos_compra/.test(g.url)), JSON.stringify(al1));
    await clicarTexto(page, '[data-area-teste]', 'Cancelar');
    await espera(400);

    // ── pedido de OP: a empresa da OP vem só como dica; quem compra confirma (e pode ser a outra) ──
    await botaoDoPedido('PC-9902', (b) => /^Confirmar/.test(b.innerText.trim()));
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Confirmar compra'), { timeout: 10000 }).catch(() => {});
    await page.evaluate(() => { const e = document.querySelector('[data-escolha-empresa]'); let p = e; while (p && !/modal-box/.test(p.className || '')) p = p.parentElement; if (p) p.setAttribute('data-area-teste', '1'); });
    const c2 = await escolha(page, '[data-area-teste]');
    confere('pedido ligado a uma OP da DETECH: a dica diz a empresa da OP, mas nada vem marcado', !!c2 && c2.valor === '' && /A OP ligada é da DETECH/.test(c2.texto), JSON.stringify(c2));
    await escolherEmpresa(page, '[data-area-teste]', 'ACN');
    await porValor(page, '[data-area-teste] .acn-cart-pag select', 'pix');
    await page.evaluate(() => { const i = document.querySelector('[data-area-teste] input[type="date"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '2030-01-15'); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
    await clicarTexto(page, '[data-area-teste]', 'Confirmar compra');
    await espera(1500);
    const patch = gravacoes.filter(g => g.metodo === 'PATCH' && /pcp_pedidos_compra/.test(g.url) && g.url.includes(uuid(2))).map(g => JSON.parse(g.corpo))[0];
    confere('a compra confirmada grava a empresa escolhida (ACN) junto de "Comprado"', !!patch && patch.status_compra === 'Comprado' && patch.empresa === 'ACN', JSON.stringify(patch));

    // ── a ordem de compra impressa ──
    await page.evaluate(() => { for (const m of document.querySelectorAll('.modal-overlay')) { const b = [...m.querySelectorAll('button')].find(x => /^(Cancelar|Fechar)$/.test(x.innerText.trim())); if (b) b.click(); } });
    await espera(600);
    await limparAlertas(page);
    // a lista recarrega depois da compra confirmada: espera o botão da OC voltar à tela
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(x => x.getAttribute('title') === 'Imprimir OC-2026-9003'), { timeout: 20000 }).catch(() => {});
    const clicouOc = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.getAttribute('title') === 'Imprimir OC-2026-9003'); if (b) b.click(); return !!b; });
    await espera(1200);
    const r1 = await page.evaluate(() => ({ n: window.__impressos.length, fechadas: window.__fechadas }));
    const alOc = await lerAlertas(page);
    confere('se o perfil da empresa não pode ser lido, NADA é impresso e o aviso diz por quê', clicouOc && r1.n === 0 && r1.fechadas === 1 && alOc.some(a => /dados da empresa que compra/.test(a)), JSON.stringify({ clicouOc, r1, alOc }));
    perfisComErro = false;
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.getAttribute('title') === 'Imprimir OC-2026-9003'); if (b) b.click(); });
    await espera(1200);
    const oc3 = await page.evaluate(() => window.__impressos[window.__impressos.length - 1] || '');
    confere('a ordem de compra sai com a razão social, o CNPJ e o endereço da empresa que COMPROU (DETECH)', /data-comprador/.test(oc3) && oc3.includes('BETA INVENTADA MONTAGEM LTDA') && oc3.includes('CNPJ 55.666.777/0001-88') && oc3.includes('Rua Dois, 20'), oc3.slice(oc3.indexOf('<body'), oc3.indexOf('<body') + 500));
    confere('e não leva nenhum dado da outra empresa', !oc3.includes('ALFA INVENTADA') && !oc3.includes('11.222.333'), '');
    const antes4 = await page.evaluate(() => window.__impressos.length);
    const clicou4 = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.getAttribute('title') === 'Imprimir OC-2026-9004'); if (b) b.click(); return !!b; });
    await page.waitForFunction((n) => window.__impressos.length > n, { timeout: 8000 }, antes4).catch(() => {});
    const oc4 = await page.evaluate((n) => (window.__impressos.length > n ? window.__impressos[window.__impressos.length - 1] : 'NADA IMPRESSO'), antes4) + (clicou4 ? '' : ' (botão não achado)');
    confere('a ordem de compra de um pedido anterior à regra (sem empresa) imprime como sempre, sem o quadro do comprador', oc4.includes('OC-2026-9004') && !/data-comprador/.test(oc4) && !oc4.includes('INVENTADA COMERCIO') && !oc4.includes('INVENTADA MONTAGEM'), oc4.slice(0, 200));
    const seloCartao = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.getAttribute('title') === 'Imprimir OC-2026-9003'); let p = b && b.parentElement; for (let i = 0; i < 8 && p; i++, p = p.parentElement) { if ((p.innerText || '').includes('PC-9903')) return [...p.querySelectorAll('.acn-selo')].map(s => s.innerText.trim()); } return null; });
    confere('o cartão do pedido comprado mostra o selo da empresa que comprou', Array.isArray(seloCartao) && seloCartao.includes('DETECH'), JSON.stringify(seloCartao));
  } finally { await browser.close(); }
}

// ═══ CENA 3: CONCILIAÇÃO E CONTAS BANCÁRIAS ═══════════════════════════════════════════════════════════════════════════════════════════════════════
async function cenaConciliacao() {
  console.log('\n── Conciliação: a conta cadastrada diz a empresa ──');
  const conta = (n, extra) => ({ id: uuid(n), empresa: 'ACN', apelido: 'Banco Alfa ACN', banco_codigo: '001', banco_nome: 'Banco Alfa', agencia: '1234', conta: '56789-0', tipo: 'corrente', chave_pix: null, observacao: null, ativo: true, ...extra });
  const CONTAS = [conta(1), conta(2, { empresa: 'DETECH', apelido: 'Banco Beta DETECH', banco_codigo: '237', banco_nome: 'Banco Beta', agencia: '4321', conta: '11111-1' })];
  const mes = iso(new Date()).slice(0, 7);
  const lanc = (n, extra) => ({ id: uuid(100 + n), conta: 'Banco Alfa ACN', conta_id: uuid(1), data: mes + '-02', descricao: 'Lancamento inventado ' + n, valor: -100 * n, documento: null, status: 'pendente', chave: 'k' + n, extrato_id: uuid(900), vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, centro_custo_id: null, ...extra });
  const LANCS = [lanc(1), lanc(2, { conta: 'Banco Beta DETECH', conta_id: uuid(2) }), lanc(3, { conta: 'Conta antiga digitada', conta_id: null })];
  let modo = 'vazia';   // 'vazia' | 'duas' | 'erro'
  const { browser, page, gravacoes } = await abrir({
    largura: 1600, altura: 950,
    simular: (url) => {
      if (/\/rest\/v1\/contas_bancarias\?/.test(url)) return modo === 'erro' ? { status: 500, body: { message: 'erro simulado', code: 'XX000' } } : { body: modo === 'duas' ? CONTAS : [] };
      if (/\/rest\/v1\/conciliacao_lancamentos\?/.test(url)) return { body: /select=\*/.test(url) && modo === 'duas' ? LANCS : [] };
      if (/\/rest\/v1\/conciliacao_extratos\?/.test(url)) return { body: [] };
      return null;
    },
    escritaSimulada: (url, metodo, corpo) => {
      if (/\/rest\/v1\/contas_bancarias/.test(url) && metodo === 'POST') { const l = JSON.parse(corpo); return { status: 201, body: [{ id: uuid(3), ativo: true, ...l[0] }] }; }
      if (/\/rest\/v1\/conciliacao_extratos/.test(url) && metodo === 'POST') return { status: 201, body: { id: uuid(901) } };
      if (/\/rest\/v1\/conciliacao_lancamentos/.test(url) && metodo === 'POST') return { status: 201, body: JSON.parse(corpo).map((x, i) => ({ id: uuid(950 + i) })) };
      return null;
    },
  });
  const abrirTela = async () => {
    await page.goto(BASE + '#/financeiro/conciliacao', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Importar extrato'), { timeout: 40000 });
    await espera(1200);
  };
  const marcarJanela = (titulo) => page.evaluate((t) => { const m = [...document.querySelectorAll('.modal-box')].find(x => (x.querySelector('.modal-title, .acn-modal-cab h1') || {}).innerText && x.querySelector('.modal-title, .acn-modal-cab h1').innerText.includes(t)); document.querySelectorAll('[data-area-teste]').forEach(x => x.removeAttribute('data-area-teste')); if (m) m.setAttribute('data-area-teste', '1'); return !!m; }, titulo);
  try {
    // ── sem conta cadastrada: não se importa extrato ──
    await abrirTela();
    await clicarTexto(page, 'body', 'Importar extrato');
    await espera(500);
    await marcarJanela('Importar extrato');
    const semConta = await page.evaluate(() => { const m = document.querySelector('[data-area-teste]'); return { texto: m.innerText.replace(/\s+/g, ' '), importar: [...m.querySelectorAll('button')].find(b => b.innerText.trim() === 'Importar').disabled, campoLivre: !!m.querySelector('input[placeholder*="Banco do Brasil"]') }; });
    confere('sem conta cadastrada a janela de importar avisa, o botão Importar fica desligado e não há mais campo de conta digitada', /Nenhuma conta bancária cadastrada/.test(semConta.texto) && semConta.importar && !semConta.campoLivre, JSON.stringify(semConta).slice(0, 300));
    await clicarTexto(page, '[data-area-teste]', 'Cadastrar conta');
    await espera(600);
    const abriuContas = await marcarJanela('Contas bancárias');
    confere('o aviso leva à janela "Contas bancárias", que abre por cima', abriuContas, '');
    await clicarTexto(page, '[data-area-teste]', 'Cadastrar conta');
    await espera(400);
    const eC = await escolha(page, '[data-area-teste]');
    confere('a conta nova nasce sem empresa marcada (ninguém vira ACN por padrão)', !!eC && eC.valor === '' && /Empresa dona da conta \*/i.test(eC.rotulo), JSON.stringify(eC));
    await porValor(page, '#cb-apelido', 'Banco Gama DETECH'); await porValor(page, '#cb-banco', 'Banco Gama');
    await page.evaluate(() => { const f = document.querySelector('[data-conta-form]'); [...f.querySelectorAll('button')].find(b => b.innerText.trim() === 'Cadastrar conta').click(); });
    await espera(400);
    const erroC = await page.evaluate(() => (document.querySelector('[data-conta-form] .acn-faixa') || {}).innerText || '');
    confere('sem a empresa a conta NÃO é gravada e a janela diz o que falta', /Escolha a empresa dona da conta/.test(erroC) && !gravacoes.some(g => /contas_bancarias/.test(g.url)), erroC);
    await escolherEmpresa(page, '[data-conta-form]', 'DETECH');
    await porValor(page, '#cb-codigo', '12');
    await page.evaluate(() => { const f = document.querySelector('[data-conta-form]'); [...f.querySelectorAll('button')].find(b => b.innerText.trim() === 'Cadastrar conta').click(); });
    await espera(400);
    const erroCod = await page.evaluate(() => (document.querySelector('[data-conta-form] .acn-faixa') || {}).innerText || '');
    confere('código do banco com menos de 3 números é recusado', /3 números/.test(erroCod), erroCod);
    await porValor(page, '#cb-codigo', '341'); await porValor(page, '#cb-agencia', '0001'); await porValor(page, '#cb-conta', '22222-2');
    await page.evaluate(() => { const f = document.querySelector('[data-conta-form]'); [...f.querySelectorAll('button')].find(b => b.innerText.trim() === 'Cadastrar conta').click(); });
    await espera(1000);
    const gConta = gravacoes.filter(g => /\/rest\/v1\/contas_bancarias/.test(g.url) && g.metodo === 'POST').map(g => JSON.parse(g.corpo)[0])[0];
    confere('a conta é gravada com a empresa (código), o banco, a agência e o número', !!gConta && gConta.empresa === 'DETECH' && gConta.apelido === 'Banco Gama DETECH' && gConta.banco_codigo === '341' && gConta.agencia === '0001' && gConta.conta === '22222-2' && gConta.tipo === 'corrente', JSON.stringify(gConta));
    const naLista = await page.evaluate(() => [...document.querySelectorAll('[data-area-teste] .acn-cb-item')].map(i => i.innerText.replace(/\s+/g, ' ')));
    confere('a conta cadastrada aparece na lista com o selo da empresa', naLista.length === 1 && /Banco Gama DETECH/.test(naLista[0]) && /DETECH/.test(naLista[0]) && /341 Banco Gama/.test(naLista[0]), JSON.stringify(naLista));

    // ── com duas contas: a conta é escolhida, o arquivo ajuda, e o extrato leva a conta ──
    modo = 'duas';
    await abrirTela();
    await page.waitForFunction(() => document.body.innerText.includes('Lancamento inventado'), { timeout: 40000 }).catch(() => {});
    await espera(500);
    const tela = await page.evaluate(() => ({ faixas: [...document.querySelectorAll('.acn-faixa')].map(f => f.innerText.replace(/\s+/g, ' ')), linhas: [...document.querySelectorAll('table tbody tr')].map(t => t.innerText.replace(/\s+/g, ' ')).filter(t => /Lancamento inventado/.test(t)) }));
    confere('cada lançamento mostra a empresa da conta dele, e o que não tem conta cadastrada não mostra empresa', tela.linhas.length === 3 && tela.linhas.some(l => /inventado 1/.test(l) && /Banco Alfa ACN · ACN/.test(l)) && tela.linhas.some(l => /inventado 2/.test(l) && /Banco Beta DETECH · DETECH/.test(l)) && tela.linhas.some(l => /inventado 3/.test(l) && !/· ACN|· DETECH/.test(l)), JSON.stringify(tela.linhas));
    confere('a tela avisa quantos lançamentos não dizem de qual empresa são', tela.faixas.some(f => /1 lançamento\(s\) deste mês não dizem de qual empresa/.test(f)), JSON.stringify(tela.faixas));
    await page.evaluate(() => { const s = document.querySelector('select[aria-label="Empresa"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, 'DETECH'); s.dispatchEvent(new Event('change', { bubbles: true })); });
    await espera(400);
    const soDetech = await page.evaluate(() => [...document.querySelectorAll('table tbody tr')].map(t => t.innerText.replace(/\s+/g, ' ')).filter(t => /Lancamento inventado/.test(t)));
    confere('o filtro de empresa DETECH mostra só o lançamento da conta da DETECH (o sem conta fica de fora)', soDetech.length === 1 && /inventado 2/.test(soDetech[0]), JSON.stringify(soDetech));

    await clicarTexto(page, 'body', 'Importar extrato');
    await espera(500);
    await marcarJanela('Importar extrato');
    await page.waitForSelector('#cb-importar-conta', { timeout: 10000 }).catch(() => {});
    const opcoes = await page.evaluate(() => { const s = document.querySelector('#cb-importar-conta'); return s ? { valor: s.value, itens: [...s.options].map(o => o.innerText) } : null; });
    confere('a janela de importar oferece as contas cadastradas (com a empresa no nome) e não escolhe sozinha entre duas', !!opcoes && opcoes.valor === '' && opcoes.itens.length === 3 && opcoes.itens.some(o => /Banco Alfa ACN · ACN/.test(o)) && opcoes.itens.some(o => /Banco Beta DETECH · DETECH/.test(o)), JSON.stringify(opcoes));
    const ofx = path.join(os.tmpdir(), 'extrato_inventado_' + Date.now() + '.ofx');
    fs.writeFileSync(ofx, `OFXHEADER:100\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKACCTFROM><BANKID>237<ACCTID>4321/11111-1<ACCTTYPE>CHECKING</BANKACCTFROM><BANKTRANLIST>`
      + `<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>${mes.replace('-', '')}05<TRNAMT>-150.00<FITID>F1<MEMO>PAGAMENTO INVENTADO</STMTTRN>`
      + `<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>${mes.replace('-', '')}06<TRNAMT>900.00<FITID>F2<MEMO>RECEBIMENTO INVENTADO</STMTTRN>`
      + `</BANKTRANLIST><LEDGERBAL><BALAMT>750.00</LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`);
    const campo = await page.$('[data-area-teste] input[type="file"]');
    await campo.uploadFile(ofx);
    await espera(900);
    const aposArquivo = await page.evaluate(() => ({ valor: document.querySelector('#cb-importar-conta').value, texto: document.querySelector('[data-area-teste]').innerText.replace(/\s+/g, ' ') }));
    confere('o número da conta que vem no arquivo escolhe a conta cadastrada que bate (a da DETECH) e a janela diz de quem ficam os lançamentos', aposArquivo.valor === uuid(2) && /ficam como da DETECH/.test(aposArquivo.texto) && /2 lançamentos/.test(aposArquivo.texto), JSON.stringify(aposArquivo).slice(0, 400));
    await clicarTexto(page, '[data-area-teste]', 'Importar');
    await espera(1500);
    const gExt = gravacoes.filter(g => /\/rest\/v1\/conciliacao_extratos/.test(g.url) && g.metodo === 'POST').map(g => JSON.parse(g.corpo)[0])[0];
    const gLan = gravacoes.filter(g => /\/rest\/v1\/conciliacao_lancamentos/.test(g.url) && g.metodo === 'POST').map(g => JSON.parse(g.corpo))[0];
    confere('o extrato é gravado com a conta cadastrada (conta_id) e o nome dela', !!gExt && gExt.conta_id === uuid(2) && gExt.conta === 'Banco Beta DETECH', JSON.stringify(gExt));
    confere('cada lançamento importado leva a conta cadastrada', Array.isArray(gLan) && gLan.length === 2 && gLan.every(l => l.conta_id === uuid(2) && l.conta === 'Banco Beta DETECH'), JSON.stringify(gLan).slice(0, 300));
    fs.unlinkSync(ofx);

    // ── a leitura das contas falha: a tela diz, não finge que não há conta ──
    modo = 'erro';
    await abrirTela();
    await page.waitForFunction(() => [...document.querySelectorAll('.acn-faixa')].some(f => /contas bancárias cadastradas/.test(f.innerText)), { timeout: 40000 }).catch(() => {});
    const fErro = await page.evaluate(() => [...document.querySelectorAll('.acn-faixa')].map(f => f.innerText.replace(/\s+/g, ' ')));
    confere('se as contas não puderem ser lidas, a tela avisa em vermelho (não diz "nenhuma conta")', fErro.some(f => /Não foi possível ler as contas bancárias cadastradas/.test(f)), JSON.stringify(fErro));
    await clicarTexto(page, 'body', 'Contas bancárias');
    await espera(700);
    await marcarJanela('Contas bancárias');
    const jErro = await page.evaluate(() => document.querySelector('[data-area-teste]').innerText.replace(/\s+/g, ' '));
    confere('a janela das contas também diz que a leitura falhou e não mostra "Nenhuma conta cadastrada" nem o botão de cadastrar', /Não foi possível ler as contas/.test(jErro) && !/Nenhuma conta cadastrada/.test(jErro) && !/Cadastrar conta/.test(jErro), jErro.slice(0, 300));
  } finally { await browser.close(); }
}

// ═══ CENA 4: DESPESA DO CENTRO DE CUSTO ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
async function cenaDespesa() {
  console.log('\n── Despesa do centro de custo: quem paga ──');
  const cc = (n, extra) => ({ id: uuid(n), codigo: 'ZZT-90' + n, nome: 'Centro inventado ' + n, ativo: true, empresa: null, tipo: null, pai_id: null, criado_em: agora(), orcamento_anual: null, responsavel: null, descricao: null, status: 'ativo', ...extra });
  const CENTROS = [cc(1, { empresa: 'DETECH' }), cc(2, { empresa: 'ACN e Detech' })];
  const { browser, page, gravacoes } = await abrir({
    largura: 1600, altura: 950,
    simular: (url) => {
      if (/\/rest\/v1\/centros_custo\?/.test(url)) return { body: CENTROS };
      if (/\/rest\/v1\/(centro_custo_despesas|centros_custo_orcamento|centro_custo_recorrencias|centros_custo_alertas)\?/.test(url)) return { body: [] };
      return null;
    },
    escritaSimulada: (url, metodo, corpo) => (/\/rest\/v1\/centro_custo_despesas/.test(url) && metodo === 'POST' ? { status: 201, body: JSON.parse(corpo).map((x, i) => ({ id: uuid(800 + i), centro_custo_id: x.centro_custo_id })) } : null),
  });
  const abrirDespesa = async (codigo) => {
    const achou = await page.evaluate((c) => { const b = document.querySelector(`button[aria-label="Lançar despesa avulsa no centro ${c}"]`); if (b) b.click(); return !!b; }, codigo);
    await espera(700);
    await page.evaluate(() => { document.querySelectorAll('[data-area-teste]').forEach(x => x.removeAttribute('data-area-teste')); const m = document.querySelector('.acn-cc-desp'); if (m) m.setAttribute('data-area-teste', '1'); });
    return achou;
  };
  try {
    await page.goto(BASE + '#/financeiro/centros', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Gerenciar Centros'), { timeout: 40000 });
    await clicarTexto(page, 'body', 'Gerenciar Centros');
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="Lançar despesa avulsa no centro ZZT-901"]'), { timeout: 40000 });
    await espera(600);
    const a1 = await abrirDespesa('ZZT-901');
    const e1 = await escolha(page, '[data-area-teste]');
    confere('centro de custo de UMA empresa: a despesa já vem com ela marcada (ninguém digita o que o centro já diz)', a1 && !!e1 && e1.valor === 'DETECH' && /Empresa que paga a despesa \*/i.test(e1.rotulo) && /Veio do centro de custo/.test(e1.texto), JSON.stringify({ a1, e1 }));
    await clicarTexto(page, '[data-area-teste]', 'Cancelar');
    await espera(400);
    const a2 = await abrirDespesa('ZZT-902');
    const e2 = await escolha(page, '[data-area-teste]');
    confere('centro de custo das duas empresas: nada vem marcado (não vira ACN)', a2 && !!e2 && e2.valor === '', JSON.stringify(e2));
    await page.focus('#dp-valor'); await page.keyboard.type('15000');
    await porValor(page, '#dp-desc', 'Despesa inventada do teste');
    const rotuloSalvar = await page.evaluate(() => [...document.querySelectorAll('[data-area-teste] .acn-modal-rodape button')].map(b => b.innerText.trim()));
    const salvar = rotuloSalvar.find(t => /Lançar|Salvar|Criar/.test(t));
    await clicarTexto(page, '[data-area-teste]', salvar);
    await espera(800);
    const erroD = await page.evaluate(() => [...document.querySelectorAll('[data-area-teste] .acn-faixa, [data-area-teste] .acn-txt-erro')].map(f => f.innerText).join(' | '));
    confere('sem a empresa a despesa NÃO é lançada e a janela diz o que falta', /Escolha a empresa que paga a despesa: ACN ou DETECH/.test(erroD) && !gravacoes.some(g => /centro_custo_despesas/.test(g.url) && g.metodo === 'POST'), erroD + ' ' + JSON.stringify(rotuloSalvar));
    await escolherEmpresa(page, '[data-area-teste]', 'ACN');
    await clicarTexto(page, '[data-area-teste]', salvar);
    await espera(1500);
    const gD = gravacoes.filter(g => /\/rest\/v1\/centro_custo_despesas/.test(g.url) && g.metodo === 'POST').map(g => JSON.parse(g.corpo))[0];
    confere('a despesa é gravada com a empresa escolhida (ACN), no centro certo e com o valor digitado', Array.isArray(gD) && gD.length === 1 && gD[0].empresa === 'ACN' && gD[0].centro_custo_id === uuid(2) && Number(gD[0].valor) === 15000, JSON.stringify(gD));
  } finally { await browser.close(); }
}

// ═══ CENA 5: VERBA DA VIAGEM ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
async function cenaViagem() {
  console.log('\n── Viagem: quem paga a verba ──');
  const ponto = (id, texto, lat, lng, dias) => ({ id, texto, lat, lng, ...(dias ? { dias } : {}) });
  const vg = (n, extra) => ({
    id: uuid(n), titulo: 'Viagem inventada ' + n, status: 'provisionamento', data_saida: dia(20), pessoas: 1, vinculo: null,
    origem: ponto('o1', 'Cidade Falsa, SC', -27.6, -48.6), paradas: [ponto('p1', 'Destino Falso, RS', -30.0, -51.2, 2)], ida_e_volta: true, otimizar_ordem: false,
    rota: { km: 800, horas: 10, ordem: ['p1'], pernas: [], provedor: 'OSRM', otimizada: false, assinatura: '-27.60000,-48.60000|-30.00000,-51.20000|iv|fixa', calculada_em: agora() },
    custos: { noites: null, outros: [], quartos: 1, pedagios: [], hora_saida: '08:00', margem_pct: 0, consumo_km_l: 10, diaria_quarto: 100, horas_por_dia: 8, valor_km_rodado: null, custo_km_desgaste: 0, preco_combustivel: 6, alimentacao_pessoa_dia: 100 },
    km_total: 800, horas_viagem: 10, total_custo: 900, total_orcamento: 900, criado_em: agora(), criado_por_nome: 'ZZTESTE', atualizado_em: agora(), atualizado_por_nome: 'ZZTESTE', status_desde: agora(), historico: [],
    op_ids: [], chave_origem: null, sugestao_destino: null, equipe: [], frota_id: null, veiculo_nome: null, veiculo_placa: null, km_saida: null, servico_descricao: null, contrato_obs: null, contrato_anexos: [],
    verba_total: 1000, verba_empresa: null, pedagio_modo: null, hotel: null, vinculos: [], km_volta: null, custo_real: null, comprovantes: [], aviso_saida_em: null,
    verba_liberada_em: null, verba_liberada_por: null, verba_liberada_valor: null, atendimento_setor: null, ...extra,
  });
  const VIAGENS = [vg(1), vg(2, { verba_empresa: 'DETECH' })];
  const { browser, page, gravacoes } = await abrir({
    largura: 1600, altura: 1000,
    simular: (url) => (/\/rest\/v1\/viagens\?/.test(url) ? { body: /id=eq\./.test(url) ? VIAGENS.filter(v => url.includes(v.id)) : VIAGENS } : null),
  });
  const abrirViagem = async (titulo) => {
    await page.evaluate((t) => { const alvo = [...document.querySelectorAll('.acn-main *')].filter(e => e.children.length === 0 && e.innerText && e.innerText.trim() === t)[0]; if (alvo) alvo.click(); }, titulo);
    await page.waitForSelector('[data-escolha-empresa]', { timeout: 15000 });
    await espera(600);
    await page.evaluate(() => { document.querySelectorAll('[data-area-teste]').forEach(x => x.removeAttribute('data-area-teste')); let p = document.querySelector('[data-escolha-empresa]'); while (p && !/modal-box|acn-vgn-jan/.test(p.className || '')) p = p.parentElement; if (p) p.setAttribute('data-area-teste', '1'); });
  };
  const avisos = () => page.evaluate(() => [...document.querySelectorAll('.acn-aviso, .acn-dialogo')].map(a => a.innerText.replace(/\s+/g, ' ')).join(' | ') + ' || ' + [...document.querySelectorAll('.modal-box')].map(m => m.innerText.replace(/\s+/g, ' ').slice(0, 200)).join(' ## '));
  try {
    await page.goto(BASE + '#/viagens', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('Viagem inventada 1'), { timeout: 40000 });
    await espera(1000);
    await abrirViagem('Viagem inventada 1');
    const e1 = await escolha(page, '[data-area-teste]');
    confere('a parte do Financeiro da viagem pede a empresa que paga a verba, sem nenhuma marcada', !!e1 && /Empresa que paga a verba \*/i.test(e1.rotulo) && e1.valor === '', JSON.stringify(e1));
    await clicarTexto(page, '[data-area-teste]', 'Liberar verba');
    await espera(700);
    const av1 = await avisos();
    confere('sem a empresa gravada a verba NÃO é liberada e o aviso diz o que falta', /Escolha a empresa que paga a verba/.test(av1) && !gravacoes.some(g => /\/rest\/v1\/viagens/.test(g.url)), av1.slice(0, 400));
    // escolher a empresa e salvar: o que o Financeiro grava leva a empresa
    await escolherEmpresa(page, '[data-area-teste]', 'ACN');
    const rotulos = await page.evaluate(() => [...document.querySelectorAll('[data-area-teste] button')].map(b => b.innerText.trim()).filter(Boolean));
    const salvar = rotulos.find(t => /^Salvar/.test(t));
    if (salvar) await clicarTexto(page, '[data-area-teste]', salvar);
    await espera(1200);
    const gV = gravacoes.filter(g => /\/rest\/v1\/viagens/.test(g.url) && g.metodo === 'PATCH').map(g => JSON.parse(g.corpo))[0];
    confere('ao salvar, a parte do Financeiro grava a empresa que paga a verba (ACN)', !!gV && gV.verba_empresa === 'ACN', JSON.stringify(gV || rotulos).slice(0, 300));

    // a viagem que já diz a empresa: a pergunta de liberar diz quem paga
    await page.goto(BASE + '#/viagens', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('Viagem inventada 2'), { timeout: 40000 });
    await espera(1000);
    await abrirViagem('Viagem inventada 2');
    const e2 = await escolha(page, '[data-area-teste]');
    confere('a viagem que já tem a empresa gravada vem com ela marcada', !!e2 && e2.valor === 'DETECH', JSON.stringify(e2));
    await clicarTexto(page, '[data-area-teste]', 'Liberar verba');
    await espera(700);
    const av2 = await avisos();
    confere('a pergunta de liberar a verba diz quem paga (DETECH)', /paga pela DETECH/.test(av2), av2.slice(0, 400));
  } finally { await browser.close(); }
}

(async () => {
  const cenas = { pagamentos: cenaPagamentos, compras: cenaCompras, conciliacao: cenaConciliacao, despesa: cenaDespesa, viagem: cenaViagem };
  const pedida = process.argv[2];
  for (const [nome, cena] of Object.entries(cenas)) {
    if (pedida && pedida !== nome) continue;
    try { await cena(); } catch (e) { falhas++; console.log('FALHOU a cena ' + nome + ' parou: ' + (e && e.message)); }
  }
  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exitCode = falhas ? 1 : 0;
})();
