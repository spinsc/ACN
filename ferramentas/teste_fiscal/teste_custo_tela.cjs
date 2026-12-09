// Teste de NAVEGADOR do histórico de custo pelas notas de entrada, dentro da ficha do item (09/12/2026, E5). TODA gravação é abortada pelo teste (padrão do projeto): como a peça só LÊ,
// o teste também confere que NENHUMA gravação foi tentada. Itens, notas, fornecedores e custos são INVENTADOS e as respostas de leitura são simuladas.
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';
// a seção fica no fim da janela do item: rola até ela antes da foto
const foto = async (page, nome) => { if (!FOTOS) return; await page.evaluate(() => document.querySelector('[data-testid="custo-entradas"]')?.scrollIntoView({ block: 'start' })); await espera(300); await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const ITEM = { id: 'i1', codigo: '9001', nome: 'PARAFUSO INVENTADO SEXTAVADO', unidade: 'UN', ncm: '73182200', ipi_pct: 0, st_pct: 0, moeda: 'REAL', ativo: true, categoria: 'MERCADORIA PARA REVENDA', compra_multiplo: 1, tipo_calculo: 'CUSTO' };
const ITEM_2 = { ...ITEM, id: 'i2', codigo: '9002', nome: 'ABRACADEIRA INVENTADA' };
const linha = (o = {}) => ({
  item_id: 'i1', fator: '100.000000', chave: 'K1', n: 1, numero: 88001, serie: 1, emissao_dia: '2026-11-01', empresa: 'ACN', fornecedor: 'ALFA PECAS INVENTADA', cnpj: '00000000000191',
  tipo: 'industrializacao', codigo: 'F1', unidade: 'CE', descricao: 'PARAFUSO', quantidade: '2.0000', ncm: '73181500', cest: null, cfop: '5102', origem: '0',
  valor_total: '200.00', valor_desconto: '15.00', valor_frete: '5.00', valor_outras: '0.00', valor_ipi: '10.00', valor_st: '0.00', ...o,
});
const LINHAS = [
  linha(),
  linha({ chave: 'K2', numero: 88002, emissao_dia: '2026-11-20', quantidade: '3.0000', valor_total: '330.00', valor_desconto: '0.00', valor_frete: '0.00', valor_ipi: '33.00' }),
  linha({ chave: 'K3', numero: 88004, emissao_dia: '2026-11-22', empresa: 'DETECH', fornecedor: 'BETA ELETRICA INVENTADA', cnpj: '05481897000136', quantidade: '1.0000', valor_total: '120.00', valor_desconto: '0.00', valor_frete: '0.00', valor_ipi: '0.00', origem: '1' }),
  linha({ chave: 'K4', numero: 88006, emissao_dia: '2026-11-26', valor_total: null, valor_ipi: null }),
];
const MUITAS = Array.from({ length: 11 }, (_, i) => linha({ chave: 'M' + i, numero: 70000 + i, emissao_dia: `2026-10-${String(i + 1).padStart(2, '0')}`, quantidade: '1.0000', valor_total: String(100 + i), valor_desconto: '0', valor_frete: '0', valor_ipi: '0' }));

let modo = 'ok';            // 'ok' | 'sem_aba' | 'sem_valores' | 'vazio' | 'erro' | 'muitas' | 'torta'
let custoDoCadastro = 1;
const simular = (url) => {
  const certo = (body) => ({ status: 200, body });
  const boom = { status: 500, body: { message: 'boom', code: 'XX000' } };
  if (/rpc\/fiscal_custo_das_entradas/.test(url)) {
    if (modo === 'erro') return boom;
    if (modo === 'torta') return certo({ qualquer: 'coisa' });
    if (modo === 'sem_aba') return certo({ pode_ler: false, ver_valores: true, linhas: [] });
    if (modo === 'sem_valores') return certo({ pode_ler: true, ver_valores: false, linhas: [] });
    if (modo === 'vazio') return certo({ pode_ler: true, ver_valores: true, linhas: [] });
    return certo({ pode_ler: true, ver_valores: true, linhas: modo === 'muitas' ? MUITAS : LINHAS });
  }
  if (/\/rest\/v1\/cadastro_itens_valores\?/.test(url)) return certo([{ item_id: 'i1', custo_unit: custoDoCadastro, custo_embalagem: null, custo_fixo_pct: 3, markup_pct: 30, atualizado_em: '2026-11-01T00:00:00Z' }]);
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) return certo([ITEM, ITEM_2]);
  if (/\/rest\/v1\/fiscal_itens\?/.test(url)) return certo([{ item_id: 'i1', origem_fiscal: 0, monofasico: false, cest: null, cest_nao_se_aplica: false }]);
  return null;
};

const texto = (page) => page.evaluate(() => (document.querySelector('[data-testid="custo-entradas"]')?.innerText || '').replace(/\s+/g, ' ').trim());
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const abrirFicha = async (page, nomeDoItem = 'PARAFUSO INVENTADO') => {
  await page.goto(BASE + '#/cadastro-itens', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 30000 }, nomeDoItem);
  await page.evaluate((n) => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes(n)); const b = tr && [...tr.querySelectorAll('button')].find(x => x.getAttribute('title') === 'Editar'); if (b) b.click(); }, nomeDoItem);
  await page.waitForFunction(() => !!document.querySelector('[data-testid="custo-entradas"]') || /Dados fiscais/.test(document.body.innerText), { timeout: 20000 }).catch(() => {});
  await espera(600);
};
const clicarNaFicha = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('[data-testid="custo-entradas"] button')].find(x => (x.innerText || '').trim() === r); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo);

(async () => {
  const ctx = await abrir({ simular: (url) => simular(url), escritaSimulada: () => null });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // ═══ C1: o histórico com tudo ═══
    await abrirFicha(page);
    let t = await texto(page);
    confere('C1: a seção "Custo pelas notas de entrada" aparece na ficha, com 3 entradas (a linha sem valor fica de fora)', /Custo pelas notas de entrada/.test(t) && /3 entradas/.test(t), t.slice(0, 300));
    confere('C1: a última da ACN é R$ 1,2100 por unidade (330 + IPI 33 ÷ 300 unidades)', /ACN · última entrada R\$ 1,2100 por unidade/.test(t), t.slice(0, 400));
    confere('C1: o preço e o IPI aparecem separados', /preço R\$ 1,1000 \+ IPI R\$ 0,1100 \+ ST R\$ 0,0000/.test(t));
    confere('C1: a variação sobre a entrada anterior da mesma empresa (+21,0%)', /\+21,0% sobre a entrada anterior/.test(t));
    confere('C1: a DETECH tem a sua última entrada, R$ 1,2000, sem variação (só tem uma)', /DETECH · última entrada R\$ 1,2000 por unidade/.test(t));
    confere('C1: compara com o cadastro (custo 1,00): diferença de +21,0% e de +20,0%', /Difere do cadastro: \+21,0% \(cadastro R\$ 1,0000\)/.test(t) && /Difere do cadastro: \+20,0% \(cadastro R\$ 1,0000\)/.test(t), t);
    const nLinhas = await page.evaluate(() => document.querySelectorAll('[data-testid="custo-tabela"] tbody tr').length);
    confere('C1: a tabela tem as 3 entradas, da mais nova para a mais velha', nLinhas === 3 && await page.evaluate(() => [...document.querySelectorAll('[data-testid="custo-tabela"] tbody tr')].map(r => (/nota (\S+)/.exec(r.cells[0].innerText) || [])[1]).join(',') === '88004/1,88002/1,88001/1'));
    confere('C1: a entrada mais antiga mostra o desconto e o frete dentro do preço (R$ 0,9500) e o IPI (R$ 0,0500)', await page.evaluate(() => { const r = [...document.querySelectorAll('[data-testid="custo-tabela"] tbody tr')].find(x => x.innerText.includes('88001')); return !!r && /0,9500/.test(r.innerText) && /0,0500/.test(r.innerText) && /1,0000/.test(r.innerText); }));
    confere('C1: avisa o NCM e a origem que divergem da última nota (cadastro 7318.22.00 × nota 7318.15.00; origem 0 × 1)', /NCM 7318\.15\.00 e o cadastro tem 7318\.22\.00/.test(t) && /origem 1 e o cadastro fiscal tem 0/.test(t), t);
    confere('C1: conta a linha que não entra e resume o intervalo', /1 linha ligada não entra/.test(t) && /o custo foi de R\$ 1,0000 a R\$ 1,2100/.test(t));
    confere('C1: diz que é só consulta e que não abate crédito', /Só consulta: o cadastro não é alterado por aqui/.test(t) && /Não abate crédito de ICMS, PIS e COFINS/.test(t));
    confere('C1: o aviso do cadastro é de atenção (âmbar), não vermelho', await page.evaluate(() => { const s = [...document.querySelectorAll('[data-testid="custo-ultima-ACN"] .acn-selo')].find(x => /Difere do cadastro/.test(x.innerText)); return s?.getAttribute('data-acn-familia') === 'atencao'; }));
    await foto(page, 'c1-historico');

    // ═══ C2: mais de 30% de diferença ═══
    custoDoCadastro = 0.5;
    await abrirFicha(page);
    t = await texto(page);
    confere('C2: com o cadastro em R$ 0,50 a diferença passa de 30% e vem em VERMELHO', /Mais de 30% de diferença do cadastro: \+142,0% \(cadastro R\$ 0,5000\)/.test(t) && await page.evaluate(() => { const s = [...document.querySelectorAll('[data-testid="custo-ultima-ACN"] .acn-selo')].find(x => /Mais de 30%/.test(x.innerText)); return s?.getAttribute('data-acn-familia') === 'erro'; }), t);
    await foto(page, 'c2-trava');

    // ═══ C3: cadastro sem custo ═══
    custoDoCadastro = 0;
    await abrirFicha(page);
    t = await texto(page);
    confere('C3: cadastro sem custo não se compara (diz isso, sem inventar diferença)', /Cadastro sem custo/.test(t) && !/Difere do cadastro/.test(t) && !/Mais de 30%/.test(t));
    custoDoCadastro = 1;

    // ═══ C4: quem não pode não recebe a seção ═══
    for (const m of ['sem_aba', 'sem_valores']) {
      modo = m; await abrirFicha(page);
      confere(`C4: ${m === 'sem_aba' ? 'quem não é do Fiscal, Financeiro ou Compras' : 'quem não vê valores'} não recebe a seção (a ficha segue como sempre foi)`, !(await page.evaluate(() => !!document.querySelector('[data-testid="custo-entradas"]'))));
    }

    // ═══ C5: item sem nenhuma nota ligada ═══
    modo = 'vazio'; await abrirFicha(page);
    t = await texto(page);
    confere('C5: item sem ligação diz como o custo aparece, em vez de mostrar tabela vazia', /Nenhuma nota de entrada está ligada a este item ainda/.test(t) && !(await page.evaluate(() => !!document.querySelector('[data-testid="custo-tabela"]'))), t);

    // ═══ C6: leitura recusada NUNCA vale como "sem compras" ═══
    modo = 'erro'; await abrirFicha(page);
    t = await texto(page);
    confere('C6: a leitura recusada vira faixa VERMELHA com "Tentar de novo" e diz que não quer dizer "sem compras"', /Não foi possível ler o histórico de custo deste item/.test(t) && /Isso não quer dizer que não haja compras dele/.test(t) && !/Nenhuma nota de entrada está ligada/.test(t), t);
    confere('C6: a faixa é de erro (vermelha)', await page.evaluate(() => !!document.querySelector('[data-testid="custo-entradas"] .acn-faixa.tom-erro')));
    modo = 'ok';
    confere('C6: "Tentar de novo" existe e funciona', await clicarNaFicha(page, 'Tentar de novo'));
    await page.waitForFunction(() => /3 entradas/.test(document.querySelector('[data-testid="custo-entradas"]')?.innerText || ''), { timeout: 10000 }).catch(() => {});
    confere('C6: depois de tentar de novo o histórico aparece', /3 entradas/.test(await texto(page)));
    modo = 'torta'; await abrirFicha(page);
    confere('C6: resposta fora do formato também é erro, nunca "sem compras"', /O banco não respondeu o que era esperado/.test(await texto(page)));

    // ═══ C7: muitas entradas ═══
    modo = 'muitas'; await abrirFicha(page);
    t = await texto(page);
    let n = await page.evaluate(() => document.querySelectorAll('[data-testid="custo-tabela"] tbody tr').length);
    confere('C7: com 11 entradas mostra as 8 mais novas e o botão para ver todas', n === 8 && /Mostrar as 11 entradas/.test(t), `${n} linhas`);
    await clicarNaFicha(page, 'Mostrar as 11 entradas'); await espera(300);
    n = await page.evaluate(() => document.querySelectorAll('[data-testid="custo-tabela"] tbody tr').length);
    confere('C7: o botão traz as 11', n === 11);
    modo = 'ok';

    // ═══ C8: a janela dos Cadastros fiscais (não sabe o custo do cadastro: não compara) ═══
    await page.goto(BASE + '#/fiscal/cadastros/itens', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => /PARAFUSO INVENTADO/.test(document.body.innerText), { timeout: 30000 }).catch(() => {});
    await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-main table tbody tr')].find(x => x.innerText.includes('PARAFUSO INVENTADO')); const b = tr && [...tr.querySelectorAll('button')].find(x => /Preencher|Ver/.test(x.innerText)); b && b.click(); });
    await page.waitForFunction(() => /Custo pelas notas de entrada/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    await espera(500);
    t = await texto(page);
    confere('C8: no Cadastros fiscais o histórico aparece, sem comparar o custo (essa lista não traz o custo do cadastro)', /3 entradas/.test(t) && !/Cadastro sem custo|Difere do cadastro|Mais de 30%/.test(t), t.slice(0, 400));
    confere('C8: ainda confere NCM e origem', /NCM 7318\.15\.00/.test(t) || /origem 1/.test(t), t);
    await foto(page, 'c8-cadastros-fiscais');

    // ═══ C9: layout em larguras de computador, tablet e celular ═══
    custoDoCadastro = 1;
    for (const [w, h] of [[1280, 900], [820, 1000], [390, 800]]) {
      await page.setViewport({ width: w, height: h });
      await abrirFicha(page);
      const m = await page.evaluate(() => {
        const sec = document.querySelector('[data-testid="custo-entradas"]');
        if (!sec) return { sem: true };
        const cartoes = [...sec.querySelectorAll('.acn-fcus-card')];
        const passaDoCartao = cartoes.some(c => c.scrollWidth > c.clientWidth + 1 || [...c.querySelectorAll('.acn-selo')].some(s => s.getBoundingClientRect().right > c.getBoundingClientRect().right + 1));
        const rolagem = sec.querySelector('.acn-rolagem');
        const mae = sec.parentElement;
        return { cartoes: cartoes.length, passaDoCartao, secaoLarga: sec.scrollWidth > sec.clientWidth + 1, tabelaNaRolagem: !!rolagem, tabelaCortada: !!rolagem && rolagem.scrollWidth > rolagem.clientWidth + 1, maeLarga: mae ? mae.scrollWidth > mae.clientWidth + 1 : false };
      });
      confere(`C9: ${w}px: dois cartões, nada passa do cartão nem da seção`, !m.sem && m.cartoes === 2 && !m.passaDoCartao && !m.secaoLarga, JSON.stringify(m));
      confere(`C9: ${w}px: a tabela está dentro da rolagem e a janela não ganha barra lateral`, !m.sem && m.tabelaNaRolagem && !m.maeLarga && await semRolagemLateral(page), JSON.stringify(m));
      if (w === 1280) confere('C9: 1280px: a tabela cabe inteira na janela do item, com a coluna do custo total e a da variação à vista', !m.sem && !m.tabelaCortada, JSON.stringify(m));
      await foto(page, `c9-${w}`);
    }
    await page.setViewport({ width: 1500, height: 900 });

    // ═══ C10: só leitura ═══
    // o sistema chama sozinho o ver_como_encerrar ao abrir a página (limpa o 'ver como' do banco: não é gravação desta peça)
    const escritas = gravacoes.filter(g => !/audit_log|rpc\/ver_como_encerrar/.test(g.url));
    confere('C10: nenhuma gravação foi tentada (a peça só consulta)', escritas.length === 0, JSON.stringify(escritas.map(g => g.url)));
    confere('C10: sem erro de console nem de página', consoleErros.filter(e => !/Failed to load resource|net::ERR|status of 5\d\d|status of 4\d\d/.test(e)).length === 0 && falhasDePagina.length === 0, JSON.stringify([consoleErros.slice(0, 3), falhasDePagina.slice(0, 3)]));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção) ' + e.message);
  } finally {
    await ctx.browser.close();
    console.log(`\n${ok} conferências ok, ${falhas} falharam.`);
    process.exit(falhas ? 1 : 0);
  }
})();
