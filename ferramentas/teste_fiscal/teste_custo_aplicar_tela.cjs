// Teste de NAVEGADOR de "aplicar ao cadastro o custo e o dado fiscal da última nota" (09/12/2026, E6), na ficha do item e na janela dos Cadastros fiscais. TODA gravação é abortada pelo teste
// (padrão do projeto): a única que ele simula é a função `fiscal_custo_aplicar`, só para ver o que a tela mandaria e como reage à resposta. Itens, notas e custos são INVENTADOS.
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';
const foto = async (page, nome) => { if (!FOTOS) return; await espera(300); await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const ITEM = { id: 'i1', codigo: '9001', nome: 'PARAFUSO INVENTADO SEXTAVADO', unidade: 'UN', ncm: '73182200', ipi_pct: 0, st_pct: 0, moeda: 'REAL', ativo: true, categoria: 'MERCADORIA PARA REVENDA', compra_multiplo: 1, tipo_calculo: 'CUSTO' };
const linha = (o = {}) => ({
  item_id: 'i1', fator: '100.000000', chave: 'K1', n: 1, numero: 88001, serie: 1, emissao_dia: '2026-11-01', empresa: 'ACN', fornecedor: 'ALFA PECAS INVENTADA', cnpj: '00000000000191',
  tipo: 'industrializacao', codigo: 'F1', unidade: 'CE', descricao: 'PARAFUSO', quantidade: '2.0000', ncm: '73181500', cest: null, cfop: '5102', origem: '0',
  valor_total: '200.00', valor_desconto: '15.00', valor_frete: '5.00', valor_outras: '0.00', valor_ipi: '10.00', valor_st: '0.00', ...o,
});
const LINHAS = [
  linha(),
  // a última da ACN: 3 cento = 300 unidades, R$ 1,10 + IPI R$ 0,11 = R$ 1,21; traz CEST e a origem 1
  linha({ chave: 'K2', numero: 88002, emissao_dia: '2026-11-20', quantidade: '3.0000', valor_total: '330.00', valor_desconto: '0.00', valor_frete: '0.00', valor_ipi: '33.00', cest: '1000100', origem: '1' }),
  linha({ chave: 'K3', numero: 88004, emissao_dia: '2026-11-22', empresa: 'DETECH', fornecedor: 'BETA ELETRICA INVENTADA', cnpj: '05481897000136', quantidade: '1.0000', valor_total: '120.00', valor_desconto: '0.00', valor_frete: '0.00', valor_ipi: '0.00', ncm: '73182200' }),
];

// ── o que o "banco" de mentira responde (muda de cenário em cenário)
let custoDoCadastro, cadAtual, fiscalAtual, opsComNota, aplicacoes, falhaDoCadastro, respostaDaAplicacao;
const zerar = () => {
  custoDoCadastro = 1; cadAtual = { codigo: '9001', nome: 'PARAFUSO INVENTADO SEXTAVADO', ativo: true, moeda: 'REAL', compra_multiplo: 1, ipi_pct: 0, st_pct: 0, ncm: '73182200' };
  fiscalAtual = { item_id: 'i1', origem_fiscal: 0, monofasico: false, cest: null, cest_nao_se_aplica: false }; opsComNota = 3; aplicacoes = []; falhaDoCadastro = false;
  respostaDaAplicacao = null;
};
zerar();
const certo = (body) => ({ status: 200, body });
const boom = { status: 500, body: { message: 'boom', code: 'XX000' } };
const simular = (url) => {
  if (/rpc\/fiscal_custo_das_entradas/.test(url)) return certo({ pode_ler: true, ver_valores: true, linhas: LINHAS });
  if (/rpc\/fiscal_custo_aplicacoes_do_item/.test(url)) return aplicacoes === 'erro' ? boom : certo(aplicacoes);
  if (/rpc\/fiscal_item_em_ops_com_nota/.test(url)) return opsComNota === 'erro' ? boom : certo(opsComNota);
  if (/\/rest\/v1\/cadastro_itens_valores\?/.test(url)) return falhaDoCadastro ? boom : certo([{ item_id: 'i1', custo_unit: custoDoCadastro, custo_embalagem: null, custo_fixo_pct: 3, markup_pct: 30, atualizado_em: '2026-11-01T00:00:00Z' }]);
  if (/\/rest\/v1\/cadastro_itens\?.*id=eq\.i1/.test(url)) return falhaDoCadastro ? boom : certo([cadAtual]);
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) return certo([ITEM, { ...ITEM, id: 'i2', codigo: '9002', nome: 'ABRACADEIRA INVENTADA' }]);
  if (/\/rest\/v1\/fiscal_itens\?/.test(url)) return certo([fiscalAtual]);
  return null;
};
// a única gravação que o teste responde: a função de aplicar. O corpo que a tela mandou fica em `pedidos`.
const pedidos = [];
const escritaSimulada = (url, metodo, corpo) => {
  if (/rpc\/fiscal_custo_aplicar(\?|$)/.test(url)) {
    const p = JSON.parse(corpo || '{}').p; pedidos.push(p);
    if (respostaDaAplicacao) return respostaDaAplicacao;
    const depois = {}; const antes = {};
    if (p.campos.includes('custo')) { Object.assign(antes, p.antes); Object.assign(depois, { custo_unit: 1.1, ipi_pct: 10, st_pct: 0 }); custoDoCadastro = 1.1; cadAtual.ipi_pct = 10; }
    if (p.campos.includes('ncm')) { depois.ncm = '73181500'; cadAtual.ncm = '73181500'; }
    if (p.campos.includes('cest')) { depois.cest = '1000100'; fiscalAtual.cest = '1000100'; }
    if (p.campos.includes('origem')) { depois.origem_fiscal = 2; depois.origem_na_nota = 1; fiscalAtual.origem_fiscal = 2; }
    aplicacoes = [{ id: 'a' + pedidos.length, aplicado_em: '2026-12-09T15:00:00Z', aplicado_por: 'ZZTESTE', empresa: 'ACN', numero: 88002, emissao_dia: '2026-11-20', fornecedor: 'ALFA PECAS INVENTADA', campos: p.campos, antes, depois, diferenca_pct: 21, motivo: p.motivo || null }, ...(Array.isArray(aplicacoes) ? aplicacoes : [])];
    return certo({ ok: true, id: 'a' + pedidos.length, antes, depois, diferenca_pct: 21, empresa: 'ACN' });
  }
  return null;
};

const secao = (page) => page.evaluate(() => (document.querySelector('[data-testid="custo-entradas"]')?.innerText || '').replace(/\s+/g, ' ').trim());
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const irParaACadastro = async (page, endereco) => {
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try { await page.goto(BASE + endereco, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); return; }
    catch (e) { if (!/detached|Navigation|Execution context/i.test(e.message) || tentativa === 2) throw e; await espera(1500); }
  }
};
const abrirFicha = async (page) => {
  await irParaACadastro(page, '#/cadastro-itens');
  await page.waitForFunction(() => document.body.innerText.includes('PARAFUSO INVENTADO'), { timeout: 30000 });
  await page.evaluate(() => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes('PARAFUSO INVENTADO')); const b = tr && [...tr.querySelectorAll('button')].find(x => x.getAttribute('title') === 'Editar'); if (b) b.click(); });
  await page.waitForFunction(() => !!document.querySelector('[data-testid="custo-entradas"] .acn-fcus-card'), { timeout: 20000 }).catch(() => {});
  await espera(500);
};
const abrirJanelaFiscal = async (page) => {
  await irParaACadastro(page, '#/fiscal/cadastros/itens');
  await page.waitForFunction(() => /PARAFUSO INVENTADO/.test(document.body.innerText), { timeout: 30000 }).catch(() => {});
  await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-main table tbody tr')].find(x => x.innerText.includes('PARAFUSO INVENTADO')); const b = tr && [...tr.querySelectorAll('button')].find(x => /Preencher|Ver/.test(x.innerText)); if (b) b.click(); });
  await page.waitForFunction(() => !!document.querySelector('[data-testid="custo-entradas"] .acn-fcus-card'), { timeout: 20000 }).catch(() => {});
  await espera(500);
};
const abrirModal = async (page, emp = 'ACN') => {
  const clicou = await page.evaluate((e) => { const b = document.querySelector(`[data-testid="aplicar-abrir-${e}"]`); if (b && !b.disabled) { b.click(); return true; } return false; }, emp);
  if (clicou) await page.waitForFunction(() => !!document.querySelector('[data-testid="aplicar-tabela"]') || /Tentar de novo|desativado/.test(document.querySelector('[data-testid="aplicar-janela"]')?.innerText || ''), { timeout: 15000 }).catch(() => {});
  await espera(300);
  return clicou;
};
const marcar = (page, campo) => page.evaluate((c) => { const i = document.querySelector(`[data-testid="aplicar-${c}"] input[type=checkbox]`); if (i && !i.disabled) { i.click(); return true; } return false; }, campo);
const modal = (page) => page.evaluate(() => {
  const j = document.querySelector('[data-testid="aplicar-janela"]'); if (!j) return null;
  const linhas = {};
  for (const c of ['custo', 'ncm', 'cest', 'origem']) {
    const tr = j.querySelector(`[data-testid="aplicar-${c}"]`); const i = tr?.querySelector('input[type=checkbox]');
    linhas[c] = tr ? { marcado: !!i?.checked, desabilitado: !!i?.disabled, texto: tr.innerText.replace(/\s+/g, ' ').trim() } : null;
  }
  const conf = document.querySelector('[data-testid="aplicar-confirmar"]');
  return { texto: j.innerText.replace(/\s+/g, ' ').trim(), linhas, confirmarDesabilitado: !conf || conf.disabled, motivo: !!j.querySelector('[data-testid="aplicar-motivo"]'), erro: j.querySelector('[data-testid="aplicar-erro"]')?.innerText || '',
    impedimento: j.querySelector('[data-testid="aplicar-impedimento"]')?.innerText || '' };
});
const clicarNoModal = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('.modal-box button')].find(x => (x.innerText || '').trim() === r); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo);
const fecharModal = async (page) => { await clicarNoModal(page, 'Cancelar'); await espera(300); };

(async () => {
  const ctx = await abrir({ simular: (url) => simular(url), escritaSimulada });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // ═══ A1: o botão e a janela, com tudo desmarcado ═══
    await abrirFicha(page);
    let t = await secao(page);
    confere('A1: com a permissão de Admin o botão "Aplicar ao cadastro…" aparece nos dois cartões (ACN e DETECH)', await page.evaluate(() => !!document.querySelector('[data-testid="aplicar-abrir-ACN"]') && !!document.querySelector('[data-testid="aplicar-abrir-DETECH"]')), t.slice(0, 300));
    confere('A1: a frase final diz que o cadastro só muda se a pessoa marcar e clicar', /O cadastro só muda se você clicar em "Aplicar ao cadastro" e marcar o que quer: nada é aplicado sozinho/.test(t));
    confere('A1: ainda não há histórico de aplicações', !(await page.evaluate(() => !!document.querySelector('[data-testid="aplicar-historico"]'))));
    await abrirModal(page, 'ACN');
    let m = await modal(page);
    confere('A1: a janela abre com o item e a nota (88002, ACN)', !!m && /9001 — PARAFUSO INVENTADO SEXTAVADO/.test(m.texto) && /88002/.test(m.texto) && /ACN/.test(m.texto), m && m.texto.slice(0, 300));
    confere('A1: as quatro linhas (custo, NCM, CEST, origem) estão lá e NADA vem marcado', !!m && Object.values(m.linhas).every(l => l && !l.marcado), JSON.stringify(m && m.linhas));
    confere('A1: o botão Aplicar começa desligado (nada marcado)', m.confirmarDesabilitado);
    confere('A1: custo: cadastro R$ 1,0000 × nota R$ 1,1000 + IPI 10,00%, e a diferença de +21,0%', /R\$ 1,0000 \+ IPI 0,00% \+ ST 0,00%/.test(m.linhas.custo.texto) && /R\$ 1,1000 \+ IPI 10,00% \+ ST 0,00%/.test(m.linhas.custo.texto) && /\+21,0%/.test(m.linhas.custo.texto), m.linhas.custo.texto);
    confere('A1: NCM do cadastro 7318.22.00 e o da nota 7318.15.00', /7318\.22\.00/.test(m.linhas.ncm.texto) && /7318\.15\.00/.test(m.linhas.ncm.texto), m.linhas.ncm.texto);
    confere('A1: CEST vazio no cadastro e 10.001.00 na nota', /\(vazio\)/.test(m.linhas.cest.texto) && /10\.001\.00/.test(m.linhas.cest.texto), m.linhas.cest.texto);
    confere('A1: origem 0 no cadastro e a da nota 1 entrando como 2, dizendo o que a nota diz', /0 — Nacional/.test(m.linhas.origem.texto) && /2 —/.test(m.linhas.origem.texto) && /a nota diz 1/.test(m.linhas.origem.texto), m.linhas.origem.texto);
    confere('A1: avisa que o cadastro tem um custo só e que nada vem marcado', /O cadastro tem um custo só/.test(m.texto) && /Nada vem marcado/.test(m.texto));
    await foto(page, 'a1-janela');

    // ═══ A2: aplicar só o custo (+21%, sem motivo) ═══
    await marcar(page, 'custo'); m = await modal(page);
    confere('A2: marcado o custo, o botão liga e NÃO pede motivo (+21% não passa de 30%)', !m.confirmarDesabilitado && !m.motivo, JSON.stringify({ d: m.confirmarDesabilitado, mo: m.motivo }));
    const antesDeAplicar = pedidos.length;
    await clicarNoModal(page, 'Aplicar ao cadastro');
    await page.waitForFunction(() => !document.querySelector('[data-testid="aplicar-janela"]'), { timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => !!document.querySelector('[data-testid="aplicar-resumo"]'), { timeout: 10000 }).catch(() => {});
    confere('A2: a tela mandou UM pedido ao banco, com a nota (K2, linha 1), o item, o campo e o "antes" que leu', pedidos.length === antesDeAplicar + 1 && JSON.stringify(pedidos.at(-1)) === JSON.stringify({ item_id: 'i1', chave: 'K2', n: 1, campos: ['custo'], antes: { custo_unit: 1, ipi_pct: 0, st_pct: 0 } }), JSON.stringify(pedidos.at(-1)));
    t = await secao(page);
    confere('A2: a janela fecha e a seção mostra a faixa verde dizendo o que foi aplicado', /Aplicado ao cadastro \(nota 88002 da ACN\): custo, ipi e st\./.test(t), t.slice(0, 300));
    confere('A2: o histórico "Já aplicado ao cadastro" aparece, com quem, a nota e de quê para quê', /Já aplicado ao cadastro/.test(t) && /ZZTESTE/.test(t) && /nota 88002 da ACN/.test(t) && /Custo R\$ 1,0000 → R\$ 1,1000/.test(t) && /IPI 0,00% → 10,00%/.test(t), t.slice(-500));
    confere('A2: a seção leu de novo: o cadastro agora tem R$ 1,10 e IPI 10% e o cartão da ACN diz "Igual ao cadastro"', /Igual ao cadastro/.test(t), t.slice(0, 500));
    const ipiDaFicha = await page.evaluate(() => { const f = [...document.querySelectorAll('.acn-cit-campo')].find(x => /^IPI \(%\)/.test((x.querySelector('.acn-cit-lbl')?.innerText || '').trim())); const i = f && f.querySelector('input'); return i ? i.value : null; });
    confere('A2: a ficha passou a mostrar o IPI aplicado (10), sem ter sido digitado', ipiDaFicha === '10', String(ipiDaFicha));
    confere('A2: o botão da seção segue ligado (a ficha não ficou "alterada" por causa da aplicação)', !(await page.evaluate(() => !!document.querySelector('[data-testid="aplicar-bloqueio"]'))) && await page.evaluate(() => { const b = document.querySelector('[data-testid="aplicar-abrir-ACN"]'); return !!b && !b.disabled; }));
    await foto(page, 'a2-aplicado');

    // ═══ A3: acima de 30% pede o motivo ═══
    zerar(); custoDoCadastro = 0.5; await abrirFicha(page); await abrirModal(page, 'ACN');
    await marcar(page, 'custo'); m = await modal(page);
    confere('A3: com o cadastro em R$ 0,50 a diferença passa de 30%: o motivo aparece e o botão fica desligado', m.motivo && m.confirmarDesabilitado, JSON.stringify({ mo: m.motivo, d: m.confirmarDesabilitado }));
    confere('A3: a diferença vem em vermelho no selo (Mais de 30%) e a janela diz o que falta', /Mais de 30%: \+142,0%/.test(m.linhas.custo.texto) && /Escreva o motivo/.test(m.impedimento), m.impedimento + ' | ' + m.linhas.custo.texto);
    await page.type('#apl-motivo', 'ab'); m = await modal(page);
    confere('A3: motivo de 2 letras não liga o botão', m.confirmarDesabilitado);
    await page.type('#apl-motivo', 'cde'); m = await modal(page);
    confere('A3: com 5 letras o botão liga', !m.confirmarDesabilitado);
    await page.type('#apl-motivo', ' o fornecedor reajustou');
    await foto(page, 'a3-trava');
    const n3 = pedidos.length;
    await clicarNoModal(page, 'Aplicar ao cadastro');
    await page.waitForFunction(() => !document.querySelector('[data-testid="aplicar-janela"]'), { timeout: 10000 }).catch(() => {});
    confere('A3: o pedido leva o motivo escrito', pedidos.length === n3 + 1 && pedidos.at(-1).motivo === 'abcde o fornecedor reajustou' && pedidos.at(-1).antes.custo_unit === 0.5, JSON.stringify(pedidos.at(-1)));

    // ═══ A4: NCM, CEST e origem juntos, e o aviso das OPs já faturadas ═══
    zerar(); await abrirFicha(page); await abrirModal(page, 'ACN');
    await marcar(page, 'origem'); await marcar(page, 'ncm'); await marcar(page, 'cest'); m = await modal(page);
    confere('A4: marcados os três dados fiscais, o aviso diz que 3 OPs já têm nota com o item e que o dado novo só vale daqui para a frente', /3 OPs já têm nota emitida com este item/.test(m.texto) && /só para as próximas notas/.test(m.texto), m.texto.slice(0, 500));
    const n4 = pedidos.length;
    await clicarNoModal(page, 'Aplicar ao cadastro');
    await page.waitForFunction(() => !document.querySelector('[data-testid="aplicar-janela"]'), { timeout: 10000 }).catch(() => {});
    confere('A4: os campos vão na ordem de sempre (NCM, CEST, origem) com o "antes" de cada um', pedidos.length === n4 + 1 && JSON.stringify(pedidos.at(-1).campos) === '["ncm","cest","origem"]' && JSON.stringify(pedidos.at(-1).antes) === JSON.stringify({ ncm: '73182200', cest: null, origem_fiscal: 0 }), JSON.stringify(pedidos.at(-1)));
    // marcar só o custo não mostra o aviso das OPs
    zerar(); await abrirFicha(page); await abrirModal(page, 'ACN'); await marcar(page, 'custo'); m = await modal(page);
    confere('A4: aplicar só o custo não fala das OPs já faturadas', !/OPs? já têm? nota emitida/.test(m.texto));
    await fecharModal(page);
    // a leitura das OPs falhou: não vira "nenhuma OP"
    zerar(); opsComNota = 'erro'; await abrirFicha(page); await abrirModal(page, 'ACN'); await marcar(page, 'ncm'); m = await modal(page);
    confere('A4: se não deu para conferir as OPs com nota, a janela diz isso (nunca "nenhuma")', /Não foi possível conferir se há OPs já faturadas/.test(m.texto), m.texto.slice(0, 400));
    await fecharModal(page);

    // ═══ A5: o banco recusa ═══
    zerar(); await abrirFicha(page); await abrirModal(page, 'ACN'); await marcar(page, 'custo');
    respostaDaAplicacao = { status: 400, body: { message: 'Outra pessoa mudou o custo, o IPI ou o ST deste item enquanto a janela estava aberta. Atualize e confira.', code: 'LC013' } };
    await clicarNoModal(page, 'Aplicar ao cadastro'); await espera(800); m = await modal(page);
    confere('A5: LC013 (alguém mexeu antes): a janela fica aberta, mostra a frase do banco, diz "Nada foi alterado" e oferece "Fechar e ler de novo"', !!m && /Outra pessoa mudou o custo/.test(m.erro) && /Nada foi alterado/.test(m.texto) && /Fechar e ler de novo/.test(m.texto), m && m.texto.slice(0, 500));
    confere('A5: a faixa de erro é vermelha', await page.evaluate(() => !!document.querySelector('[data-testid="aplicar-janela"] .acn-faixa.tom-erro')));
    await clicarNoModal(page, 'Fechar e ler de novo'); await espera(600);
    confere('A5: "Fechar e ler de novo" fecha a janela e a seção continua na tela', !(await modal(page)) && /Custo pelas notas de entrada/.test(await secao(page)));
    await abrirModal(page, 'ACN'); await marcar(page, 'custo');
    respostaDaAplicacao = { status: 400, body: { message: 'O custo da nota difere 50,0 % do cadastro. Escreva o motivo (5 letras ou mais) para aplicar.', code: 'LC030' } };
    await clicarNoModal(page, 'Aplicar ao cadastro'); await espera(800); m = await modal(page);
    confere('A5: LC030 mostra a frase do banco, sem oferecer "ler de novo" (a pessoa só precisa do motivo)', !!m && /Escreva o motivo/.test(m.erro) && !/Fechar e ler de novo/.test(m.texto), m && m.texto.slice(0, 400));
    respostaDaAplicacao = { status: 200, body: { qualquer: 'coisa' } };
    await clicarNoModal(page, 'Aplicar ao cadastro'); await espera(800); m = await modal(page);
    confere('A5: resposta sem "ok" do banco NÃO vira "aplicado": a janela fica aberta e manda conferir o cadastro', !!m && /não confirmou a aplicação/.test(m.erro), m && m.erro);
    respostaDaAplicacao = null; await fecharModal(page);
    confere('A5: nenhuma aplicação foi mostrada como feita nas recusas', !(await page.evaluate(() => !!document.querySelector('[data-testid="aplicar-resumo"]'))));

    // ═══ A6: a ficha com alteração por salvar bloqueia o botão ═══
    zerar(); await abrirFicha(page);
    await page.evaluate(() => { const f = [...document.querySelectorAll('.acn-cit-campo')].find(x => /^IPI \(%\)/.test((x.querySelector('.acn-cit-lbl')?.innerText || '').trim())); const i = f && f.querySelector('input'); if (i) { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '7'); i.dispatchEvent(new Event('input', { bubbles: true })); } });
    await espera(400);
    t = await secao(page);
    confere('A6: com alteração por salvar na ficha o botão fica DESLIGADO e a seção diz por quê', await page.evaluate(() => { const b = document.querySelector('[data-testid="aplicar-abrir-ACN"]'); return !!b && b.disabled; }) && /A ficha tem alteração por salvar/.test(t), t.slice(0, 400));
    await page.keyboard.press('Escape');

    // ═══ A7: a leitura do cadastro falha ═══
    zerar(); await abrirFicha(page); falhaDoCadastro = true; await abrirModal(page, 'ACN'); m = await modal(page);
    confere('A7: leitura do cadastro recusada: faixa vermelha com "Tentar de novo", sem tabela e sem botão ligado (nunca "item sem custo")', !!m && /Tentar de novo/.test(m.texto) && /Nada foi alterado/.test(m.texto) && !m.linhas.custo && m.confirmarDesabilitado, m && m.texto.slice(0, 400));
    falhaDoCadastro = false; await clicarNoModal(page, 'Tentar de novo'); await page.waitForFunction(() => !!document.querySelector('[data-testid="aplicar-tabela"]'), { timeout: 10000 }).catch(() => {});
    m = await modal(page);
    confere('A7: "Tentar de novo" traz a tabela de volta', !!m && !!m.linhas.custo);
    await fecharModal(page);

    // ═══ A8: item desativado, e leitura do histórico recusada ═══
    zerar(); cadAtual.ativo = false; await abrirFicha(page); await abrirModal(page, 'ACN'); m = await modal(page);
    confere('A8: item desativado: a janela diz isso e não deixa aplicar nada', !!m && /Este item está desativado: nada se aplica a ele/.test(m.texto) && !m.linhas.custo && m.confirmarDesabilitado, m && m.texto.slice(0, 300));
    await fecharModal(page);
    zerar(); aplicacoes = 'erro'; await abrirFicha(page); t = await secao(page);
    confere('A8: histórico de aplicações recusado: faixa vermelha com "Tentar de novo" (e o resto da seção segue)', /Não foi possível ler o que já foi aplicado ao cadastro deste item/.test(t) && /Tentar de novo/.test(t) && /Custo pelas notas de entrada/.test(t) && /3 entradas|2 entradas/.test(t), t.slice(0, 300));

    // ═══ A9: custo bloqueado por embalagem e o "já está igual" ═══
    zerar(); cadAtual.compra_multiplo = 5; await abrirFicha(page); await abrirModal(page, 'ACN'); m = await modal(page);
    confere('A9: item comprado em embalagem: o custo vem "Não se aplica por aqui", sem caixa para marcar, e diz o porquê', !!m && m.linhas.custo.desabilitado && /Não se aplica por aqui/.test(m.linhas.custo.texto) && /embalagem/.test(m.linhas.custo.texto), m && m.linhas.custo.texto);
    await fecharModal(page);
    zerar(); cadAtual.ncm = '73181500'; fiscalAtual.origem_fiscal = 2; await abrirFicha(page); await abrirModal(page, 'ACN'); m = await modal(page);
    confere('A9: NCM e origem que o cadastro já tem aparecem como "Já está igual", sem caixa para marcar', m.linhas.ncm.desabilitado && /Já está igual/.test(m.linhas.ncm.texto) && m.linhas.origem.desabilitado && /Já está igual/.test(m.linhas.origem.texto), JSON.stringify(m.linhas));
    await fecharModal(page);
    // DETECH: a nota não traz CEST
    zerar(); await abrirFicha(page); await abrirModal(page, 'DETECH'); m = await modal(page);
    confere('A9: a última nota da DETECH não traz CEST: "A nota não traz", sem caixa para marcar', m.linhas.cest.desabilitado && /A nota não traz/.test(m.linhas.cest.texto) && /DETECH/.test(m.texto), m.linhas.cest.texto);
    await fecharModal(page);

    // ═══ A10: layout em computador, tablet e celular ═══
    zerar();
    for (const [w, h] of [[1280, 900], [820, 1000], [390, 800]]) {
      await page.setViewport({ width: w, height: h });
      await abrirFicha(page); await abrirModal(page, 'ACN'); await marcar(page, 'custo'); await marcar(page, 'ncm');
      const g = await page.evaluate(() => {
        const j = document.querySelector('[data-testid="aplicar-janela"]'); const box = j?.closest('.modal-box'); if (!j || !box) return { sem: true };
        const b = box.getBoundingClientRect(); const rol = j.querySelector('.acn-rolagem'); const conf = document.querySelector('[data-testid="aplicar-confirmar"]');
        return { dentro: b.left >= -1 && b.right <= window.innerWidth + 1, rolagemDaTabela: !!rol, botaoVisivel: !!conf && conf.getBoundingClientRect().right <= window.innerWidth + 1 && conf.getBoundingClientRect().bottom <= window.innerHeight + 1, larguraDaJanela: Math.round(b.width) };
      });
      confere(`A10: ${w}px: a janela cabe na tela, a tabela rola por dentro e o botão Aplicar está à vista`, !g.sem && g.dentro && g.rolagemDaTabela && g.botaoVisivel && await semRolagemLateral(page), JSON.stringify(g));
      await foto(page, `a10-${w}`);
      await fecharModal(page);
    }
    await page.setViewport({ width: 1500, height: 900 });

    // ═══ A11: a janela dos Cadastros fiscais também tem o botão ═══
    zerar(); await abrirJanelaFiscal(page);
    confere('A11: a janela do item nos Cadastros fiscais tem o botão para a ACN e para a DETECH', await page.evaluate(() => !!document.querySelector('[data-testid="aplicar-abrir-ACN"]') && !!document.querySelector('[data-testid="aplicar-abrir-DETECH"]')));
    await abrirModal(page, 'ACN'); m = await modal(page);
    confere('A11: a janela de aplicar abre por cima da janela do item e lê o cadastro (NCM 7318.22.00)', !!m && /7318\.22\.00/.test(m.linhas.ncm.texto), m && m.texto.slice(0, 200));
    await foto(page, 'a11-cadastros-fiscais');
    await fecharModal(page);

    // ═══ A12: só uma gravação tentada em todo o teste: a função de aplicar (e a auditoria dela) ═══
    const escritas = gravacoes.filter(g => !/audit_log|rpc\/ver_como_encerrar|rpc\/fiscal_custo_aplicar/.test(g.url));
    confere('A12: nenhuma outra gravação foi tentada (nada de update direto no cadastro, no fiscal nem no histórico)', escritas.length === 0, JSON.stringify(escritas.map(g => g.url)));
    confere('A12: toda aplicação passou pela função do banco', gravacoes.filter(g => /rpc\/fiscal_custo_aplicar/.test(g.url)).length === pedidos.length && pedidos.length >= 6, String(pedidos.length));
    confere('A12: sem erro de console nem de página', consoleErros.filter(e => !/Failed to load resource|net::ERR|status of 5\d\d|status of 4\d\d|Histórico de alterações NÃO gravado/.test(e)).length === 0 && falhasDePagina.length === 0, JSON.stringify([consoleErros.slice(0, 3), falhasDePagina.slice(0, 3)]));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção) ' + e.message);
  } finally {
    await ctx.browser.close();
  }

  // ═══ B: quem é do Fiscal e NÃO é Admin (outro navegador, com o usuário trocado). Quem não é Admin só chega a esta janela pelos Cadastros fiscais: a ficha do item é do Admin ═══
  const FISCAL = { id: 'c399c9dc-db94-47c4-8943-5ef20aa2125d', nome: 'ZZ Fiscal', email: 'zzteste@teste.local', perfil: 'Fiscal', abas_permitidas: ['fiscal', 'dashboard'] };
  zerar();
  const c2 = await abrir({ simular: (url) => simular(url), escritaSimulada, usuario: FISCAL });
  try {
    await abrirJanelaFiscal(c2.page);
    confere('B: o Fiscal vê o botão na janela dos Cadastros fiscais', await c2.page.evaluate(() => !!document.querySelector('[data-testid="aplicar-abrir-ACN"]')));
    await abrirModal(c2.page, 'ACN'); const m2 = await modal(c2.page);
    confere('B: custo e NCM vêm "Sem permissão" (só o Admin altera o item), sem caixa para marcar e com o motivo à mostra', !!m2 && m2.linhas.custo.desabilitado && /Sem permissão/.test(m2.linhas.custo.texto) && /Só o Admin altera o custo/.test(m2.linhas.custo.texto) && m2.linhas.ncm.desabilitado && /Só o Admin altera o NCM/.test(m2.linhas.ncm.texto), m2 && JSON.stringify(m2.linhas));
    confere('B: CEST e origem (dado fiscal) o Fiscal pode marcar', !!m2 && !m2.linhas.cest.desabilitado && !m2.linhas.origem.desabilitado);
    await marcar(c2.page, 'cest'); await marcar(c2.page, 'origem');
    const n = pedidos.length; await clicarNoModal(c2.page, 'Aplicar ao cadastro');
    await c2.page.waitForFunction(() => !document.querySelector('[data-testid="aplicar-janela"]'), { timeout: 10000 }).catch(() => {});
    confere('B: o pedido do Fiscal leva só CEST e origem', pedidos.length === n + 1 && JSON.stringify(pedidos.at(-1).campos) === '["cest","origem"]', JSON.stringify(pedidos.at(-1)));
    const t2 = await secao(c2.page);
    confere('B: a faixa verde diz o que o Fiscal aplicou (cest e origem da mercadoria)', /Aplicado ao cadastro \(nota 88002 da ACN\): cest, origem da mercadoria\./.test(t2), t2.slice(0, 300));
    await foto(c2.page, 'b-fiscal');
  } catch (e) { falhas++; console.log('FALHOU (exceção em B) ' + e.message); }
  await c2.browser.close();
  console.log(`\n${ok} conferências ok, ${falhas} falharam.`);
  process.exit(falhas ? 1 : 0);
})();
