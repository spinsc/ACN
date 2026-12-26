// Teste no navegador: a cotação aponta para a POSIÇÃO do item na lista do pedido (11/12/2026, PC-00354 e PC-00300).
// Cenas: M1 a Mesa mostra a cotação que aponta item fora da lista, em vermelho, sem "Aprovar"; M2 o lápis dela não abre a correção;
// M3 aprovar com a lista mudada no banco (outra pessoa, outra aba ou a divisão) é recusado depois da senha, sem gravar;
// M4 lançar cotação com a lista mudada no banco é recusado, sem gravar (o caso do PC-00354); M5 com a lista igual a cotação é gravada como sempre;
// M6 a edição da solicitação com cotação lançada não deixa mudar a lista e avisa antes; mudar só o valor do item continua valendo.
// Mesmo método dos outros testes: conta ZZTESTE, TODA gravação bloqueada; o pedido, as cotações e os fornecedores são INVENTADOS.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_cotacao_na_lista.cjs
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const PID = 'cccccccc-0000-4000-8000-000000000901';
const COT_BOA = 'eeeeeeee-0000-4000-8000-000000000911', COT_FANT = 'eeeeeeee-0000-4000-8000-000000000912';
const F_BOM = 'abababab-0000-4000-8000-000000000921', F_NOVO = 'abababab-0000-4000-8000-000000000922';
const LISTA = [
  { nome: 'ZZ RESISTOR 1K', quantidade: 10, descricao: '' },
  { nome: 'ZZ CAPACITOR 100UF', quantidade: 5, descricao: '' },
  { nome: 'ZZ LED VERMELHO', quantidade: 20, descricao: '' },
];
// a lista que outra pessoa deixou no banco com a Mesa aberta: o LED saiu (como na divisão do pedido)
const LISTA_MUDADA = LISTA.slice(0, 2);
let itensNoBanco = LISTA;
const PEDIDO = () => ({
  id: PID, numero_pedido: 'PC-ZZ901', codigo_antigo: null, numero_oc: null, status_compra: 'Aguardando Aprovação', status_execucao: 'Pendente', descricao_material: 'ZZ COMPONENTES PARA O TESTE',
  quantidade: 35, quantidade_comprada: null, fornecedor: null, valor_compra: null, vencedora_id: null, vencedoras: null, justificativa_vencedora: null, forma_recebimento: 'envio',
  criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, opl: null,
  data_criacao: '2026-12-08T10:00:00Z', ultima_movimentacao_em: '2026-12-08T11:00:00Z', reprocessos: 0, observacoes: null, link_url: null, comprador_nome: 'Comprador ZZ',
  departamento_id: null, centro_custo_id: null, centro_custo: null, empresa: null, prazo_entrega: null, data_prevista_recebimento: null, itens: itensNoBanco,
});
const cotacao = (id, forn, fid, itens, valor) => ({ id, pedido_id: PID, fornecedor_nome: forn, fornecedor_id: fid, itens, valor, valor_unitario: null, quantidade: null,
  condicao_pagamento: '30 dias', prazo_entrega: '10 dias', frete_tipo: 'gratis', frete_valor: null, servicos: [], desconto_valor: null, outras_taxas: null, observacoes: null,
  anexo_url: null, anexo_nome: null, area_livre: null, criado_em: '2026-12-08T11:00:00Z', criado_por: 'zz@teste.invalid', criado_por_nome: 'Comprador ZZ', atualizado_em: null });
const COTACOES = [
  cotacao(COT_BOA, 'ZZ FORNECEDOR BOM', F_BOM, LISTA.map((i, indice) => ({ indice, nome: i.nome, quantidade: i.quantidade, valor_unitario: 1 })), 35),
  // feita na Mesa aberta antes da divisão: aponta as posições 3 e 4, que já tinham saído do pedido
  cotacao(COT_FANT, 'ZZ FORNECEDOR FANTASMA', F_BOM, [{ indice: 3, nome: 'ZZ PLUG BANANA', quantidade: 4, valor_unitario: 3 }, { indice: 4, nome: 'ZZ GARRA JACARÉ', quantidade: 4, valor_unitario: 3.47 }], 25.88),
];
const FORNECEDORES = [
  { id: F_BOM, nome: 'ZZ FORNECEDOR BOM', razao_social: 'ZZ BOM LTDA', cnpj_cpf: null, cidade: null, ativo: true, condicao_pagamento: null },
  { id: F_NOVO, nome: 'ZZ FORNECEDOR NOVO', razao_social: 'ZZ NOVO LTDA', cnpj_cpf: null, cidade: null, ativo: true, condicao_pagamento: null },
];

const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));
const simular = (url, r) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    if (url.includes('id=eq.' + PID)) return { body: ehObjeto(r) ? PEDIDO() : [PEDIDO()] };
    // a lista da tela: só o pedido do teste (o resto do Compras não importa aqui)
    if (/select=\*/.test(url) && /order=data_criacao/.test(url)) return { body: [PEDIDO()] };
    return null;
  }
  if (/\/rest\/v1\/pcp_cotacoes_fornecedores\?/.test(url) && url.includes(PID)) {
    if (r.method() === 'HEAD' || /select=id&/.test(url)) return { body: [], headers: { 'content-range': `0-${COTACOES.length - 1}/${COTACOES.length}` } };
    return { body: COTACOES };
  }
  if (/\/rest\/v1\/compras_fornecedores\?/.test(url)) return { body: FORNECEDORES };
  if (/\/rest\/v1\/(pcp_aprovacoes|pcp_pedidos_compra_anexos|pcp_pedidos_compra_valores|pcp_pedidos_compra_historico|compras_entregas|pcp_cotacoes_fornecedores_valores)\?/.test(url) && url.includes('cccccccc')) return { body: [] };
  return null;
};
const escritaSimulada = (url) => {
  if (/rpc\/auth_confirmar_senha/.test(url)) return { body: true };
  return { status: 201, body: [] };
};
const deDado = (gravacoes) => gravacoes.filter(g => !/rpc\/(ver_como_|auth_confirmar_senha)/.test(g.url));
const gravouEm = (gravacoes, tabela, metodo) => gravacoes.filter(g => new RegExp('/rest/v1/' + tabela + '\\?').test(g.url) && g.metodo === metodo);
const textoDe = (page, sel) => page.evaluate((s) => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' ').trim(), sel);
const cartao = (page, fornecedor) => page.evaluate((f) => {
  const c = [...document.querySelectorAll('.acn-cmp-cot')].find(x => (x.querySelector('.acn-cmp-cot-info .acn-forte')?.innerText || '').includes(f));
  if (!c) return null;
  return { texto: c.innerText.replace(/\s+/g, ' ').trim(), botoes: [...c.querySelectorAll('button')].map(b => (b.innerText.trim() || b.getAttribute('aria-label') || '')),
    faixa: !!c.querySelector('[data-cotacao-fora-da-lista]'), selo: [...c.querySelectorAll('.acn-selo')].map(s => s.innerText.trim()) };
}, fornecedor);
const clicarNoCartao = (page, fornecedor, rotulo) => page.evaluate((f, t) => {
  const c = [...document.querySelectorAll('.acn-cmp-cot')].find(x => (x.querySelector('.acn-cmp-cot-info .acn-forte')?.innerText || '').includes(f));
  const b = c && [...c.querySelectorAll('button')].find(x => x.innerText.trim() === t || x.getAttribute('aria-label') === t); if (b) b.click(); return !!b;
}, fornecedor, rotulo);
async function abrirMesa(page) {
  await page.goto(BASE + '#/compras/pedido/' + PID, { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => /Mesa de Cotações — PC-ZZ901/.test(document.body.innerText) && document.querySelectorAll('.acn-cmp-cot').length >= 2, { timeout: 40000 });
  await espera(600);
}
async function preencherNovaCotacao(page, item) {
  await page.evaluate(() => { document.querySelector('.acn-cmp-largo')?.scrollIntoView(); });
  // o formulário da cotação nova é o último ComposicaoCotacao da Mesa
  const botoes = await page.$$('.modal-box .acn-cmp-comp .acn-selbusca-btn');
  await botoes[botoes.length - 1].evaluate(b => b.scrollIntoView({ block: 'center' })); await espera(200);   // o rodapé da janela é fixo
  await botoes[botoes.length - 1].click();
  await espera(300);
  await page.keyboard.type('ZZ FORNECEDOR NOVO');
  await espera(300);
  await page.keyboard.press('Enter');
  await espera(300);
  await page.evaluate((it) => {
    const comps = [...document.querySelectorAll('.modal-box .acn-cmp-comp')]; const ult = comps[comps.length - 1];
    const lab = [...ult.querySelectorAll('label.acn-cmp-comp-sdesc')].find(l => l.innerText.includes(it));
    const cx = lab && lab.querySelector('input[type=checkbox]'); if (cx && !cx.checked) cx.click();
  }, item);
  await espera(300);
  const valor = await page.$$('.modal-box .acn-cmp-comp input[aria-label="Valor unitário de ' + item + '"]');
  await valor[valor.length - 1].click();
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  await valor[valor.length - 1].type('2');
  await espera(300);
}
const clicarNaMesa = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.modal-box button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t); if (b) b.click(); return !!b; }, texto);

(async () => {
  let { browser, page, gravacoes } = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  try {
    // ═══ M1: a cotação que aponta item fora da lista aparece em vermelho e não se aprova ═══
    await abrirMesa(page);
    const fant = await cartao(page, 'ZZ FORNECEDOR FANTASMA'), boa = await cartao(page, 'ZZ FORNECEDOR BOM');
    confere('M1: a cotação feita na Mesa velha tem o selo "Itens fora da lista"', fant?.selo.includes('Itens fora da lista'), JSON.stringify(fant?.selo));
    confere('M1: a faixa diz quais itens não estão mais na lista e o que fazer', fant?.faixa && /o item 4 \('ZZ PLUG BANANA'\) não está mais na lista; o item 5 \('ZZ GARRA JACARÉ'\) não está mais na lista/.test(fant.texto) && /remova esta cotação na Mesa e lance de novo/.test(fant.texto), fant?.texto);
    confere('M1: a cotação fora da lista não tem o botão de aprovar', !fant?.botoes.some(b => /^Aprovar/.test(b)), JSON.stringify(fant?.botoes));
    confere('M1: a cotação certa segue com o botão de aprovar e sem selo', boa?.botoes.includes('Aprovar esta cotação para os itens dela') && !boa?.faixa && !boa?.selo.includes('Itens fora da lista'), JSON.stringify(boa));
    confere('M1: abrir a Mesa não grava nada', !deDado(gravacoes).length, JSON.stringify(deDado(gravacoes).map(g => g.metodo + ' ' + g.url)));

    // ═══ M2: o lápis da cotação fora da lista não abre a correção ═══
    await limparAlertas(page);
    await clicarNoCartao(page, 'ZZ FORNECEDOR FANTASMA', 'Corrigir valores desta cotação');
    await espera(500);
    const al2 = await lerAlertas(page);
    confere('M2: o lápis avisa que a cotação foi lançada para itens que não batem', al2.some(a => /foi lançada para itens que não batem com a lista do pedido/.test(a) && /remova esta cotação/.test(a)), JSON.stringify(al2));
    confere('M2: a correção não abre', !(await page.$('.acn-cmp-cot-edicao')));

    // ═══ M3: aprovar com a lista mudada no banco é recusado depois da senha ═══
    gravacoes.length = 0;
    itensNoBanco = LISTA_MUDADA;
    await clicarNoCartao(page, 'ZZ FORNECEDOR BOM', 'Aprovar esta cotação para os itens dela');
    await page.waitForSelector('.modal-box input[type=password]', { timeout: 15000 });
    await page.type('.modal-box input[type=password]', 'senha-de-mentira');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /A lista de itens deste pedido mudou desde que a Mesa de Cotações foi aberta/.test(document.body.innerText), { timeout: 20000 }).catch(() => {});
    const corpo3 = await textoDe(page, 'body');
    confere('M3: depois da senha a aprovação é recusada com a frase da Mesa velha', /A lista de itens deste pedido mudou desde que a Mesa de Cotações foi aberta .* Nada foi gravado: feche a Mesa e abra de novo\./.test(corpo3));
    confere('M3: a senha foi conferida (a recusa vem depois dela)', gravacoes.some(g => /rpc\/auth_confirmar_senha/.test(g.url)));
    confere('M3: nada foi gravado no pedido, nas aprovações nem no histórico', !deDado(gravacoes).length, JSON.stringify(deDado(gravacoes).map(g => g.metodo + ' ' + g.url)));

    // ═══ M4: lançar cotação com a lista mudada no banco (o PC-00354) é recusado ═══
    itensNoBanco = LISTA;
    await abrirMesa(page);   // a Mesa abre com a lista certa e o comprador preenche a cotação do LED…
    await preencherNovaCotacao(page, 'ZZ LED VERMELHO');
    itensNoBanco = LISTA_MUDADA; // …e, com ela aberta, outra pessoa divide o pedido (o LED sai)
    gravacoes.length = 0;
    await limparAlertas(page);
    await clicarNaMesa(page, 'Adicionar Cotação');
    await espera(1500);
    const al4 = await lerAlertas(page);
    confere('M4: lançar a cotação avisa que a lista mudou e que nada foi gravado', al4.some(a => /A lista de itens deste pedido mudou desde que a Mesa de Cotações foi aberta/.test(a)), JSON.stringify(al4));
    confere('M4: a cotação não foi gravada', !gravouEm(gravacoes, 'pcp_cotacoes_fornecedores', 'POST').length && !deDado(gravacoes).length, JSON.stringify(deDado(gravacoes).map(g => g.metodo + ' ' + g.url)));

    // ═══ M5: com a lista igual, a cotação é gravada como sempre ═══
    itensNoBanco = LISTA;
    await abrirMesa(page);
    await preencherNovaCotacao(page, 'ZZ RESISTOR 1K');
    gravacoes.length = 0;
    await limparAlertas(page);
    await clicarNaMesa(page, 'Adicionar Cotação');
    await page.waitForFunction(() => true, { timeout: 100 });
    const ini = Date.now(); while (!gravouEm(gravacoes, 'pcp_cotacoes_fornecedores', 'POST').length && Date.now() - ini < 10000) await espera(200);
    const post5 = gravouEm(gravacoes, 'pcp_cotacoes_fornecedores', 'POST')[0];
    const corpo5 = post5 ? [].concat(JSON.parse(post5.corpo))[0] : {};
    confere('M5: com a lista igual a cotação nova é gravada, para o item marcado e o fornecedor escolhido', corpo5.pedido_id === PID && corpo5.fornecedor_id === F_NOVO
      && JSON.stringify(corpo5.itens) === JSON.stringify([{ indice: 0, nome: 'ZZ RESISTOR 1K', quantidade: 10, valor_unitario: 2 }]), JSON.stringify(corpo5));
    confere('M5: nenhum aviso de lista mudada', !(await lerAlertas(page)).some(a => /mudou desde que a Mesa/.test(a)), JSON.stringify(await lerAlertas(page)));

    // ═══ M6: a edição da solicitação com cotação lançada não deixa mudar a lista ═══
    itensNoBanco = LISTA;
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => /PC-ZZ901/.test(document.querySelector('.acn-main')?.innerText || ''), { timeout: 40000 });
    await espera(800);
    const abriuMenu = await page.evaluate(() => {
      const b = [...document.querySelectorAll('.acn-main button')].find(x => /Etapa, edição e descarte/.test(x.getAttribute('aria-label') || x.title || '') && (x.closest('tr, .acn-cmp-card, [class*="card"], [class*="cartao"]')?.innerText || '').includes('PC-ZZ901'));
      if (b) b.click(); return !!b;
    });
    await espera(400);
    const abriuEdicao = await page.evaluate(() => { const i = [...document.querySelectorAll('[role="menuitem"], [role="menu"] button')].find(x => x.innerText.trim() === 'Editar solicitação'); if (i) i.click(); return !!i; });
    confere('M6: o menu do pedido abre a edição da solicitação', abriuMenu && abriuEdicao, JSON.stringify({ abriuMenu, abriuEdicao }));
    await page.waitForFunction(() => /Editar solicitação — PC-ZZ901/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    await page.waitForSelector('[data-lista-travada]', { timeout: 10000 }).catch(() => {});
    const faixa6 = await textoDe(page, '[data-lista-travada]');
    confere('M6: a janela avisa antes que a lista não pode mais mudar (2 cotações)', /Este pedido já tem 2 cotações: a lista de itens não pode mais mudar/.test(faixa6) && /Valor, fornecedor sugerido e link continuam editáveis/.test(faixa6), faixa6);
    // muda a quantidade do primeiro item e tenta salvar
    await page.evaluate(() => {
      const q = [...document.querySelectorAll('.modal-box input')].find(i => (i.getAttribute('aria-label') || i.placeholder || '').match(/^(Qtd|Quantidade)/) && i.value === '10');
      if (q) { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(q, '11'); q.dispatchEvent(new Event('input', { bubbles: true })); }
      window.__mudouQtd = !!q;
    });
    const mudouQtd = await page.evaluate(() => window.__mudouQtd);
    gravacoes.length = 0;
    await limparAlertas(page);
    await clicarNaMesa(page, 'Salvar alterações');
    await espera(1500);
    const al6 = await lerAlertas(page);
    confere('M6: mudar a quantidade de um item é recusado ao salvar, com o caminho', mudouQtd && al6.some(a => /já tem 2 cotações: a lista de itens não pode mais mudar/.test(a) && /Nada foi salvo/.test(a)), JSON.stringify({ mudouQtd, al6 }));
    confere('M6: nada foi gravado', !gravouEm(gravacoes, 'pcp_pedidos_compra', 'PATCH').length && !deDado(gravacoes).length, JSON.stringify(deDado(gravacoes).map(g => g.metodo + ' ' + g.url)));

    // M6b: com a lista de volta como estava, mudar só a descrição salva (a lista não vai na gravação)
    await page.evaluate(() => {
      const set = (el, v) => { const p = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(p, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
      const q = [...document.querySelectorAll('.modal-box input')].find(i => i.getAttribute('aria-label') === 'Quantidade' && i.value === '11'); if (q) set(q, '10');
      const d = document.querySelector('.modal-box textarea'); if (d) set(d, 'ZZ COMPONENTES PARA O TESTE (ajuste)');
    });
    gravacoes.length = 0;
    await limparAlertas(page);
    await clicarNaMesa(page, 'Salvar alterações');
    const ini6 = Date.now(); while (!gravouEm(gravacoes, 'pcp_pedidos_compra', 'PATCH').length && Date.now() - ini6 < 10000) await espera(200);
    const patch6 = gravouEm(gravacoes, 'pcp_pedidos_compra', 'PATCH')[0];
    const corpo6 = patch6 ? JSON.parse(patch6.corpo) : {};
    confere('M6b: mudar só a descrição salva, sem a lista de itens na gravação', corpo6.descricao_material === 'ZZ COMPONENTES PARA O TESTE (ajuste)' && !('itens' in corpo6), JSON.stringify(corpo6));
    confere('M6b: sem aviso de lista travada', !(await lerAlertas(page)).some(a => /não pode mais mudar/.test(a)), JSON.stringify(await lerAlertas(page)));
  } catch (e) {
    falhas++; console.log('ERRO   ' + (e && e.stack || e));
  } finally {
    await browser.close();
    console.log(`\n${total - falhas} de ${total} conferências passaram${falhas ? `; ${falhas} falha(s)` : ''}.`);
    process.exitCode = falhas ? 1 : 0;
  }
})();
