// Telecom (09/12/2026): as análises e demandas moram na Visão geral, sem aba própria. Gravações bloqueadas; leituras do banco real (conta ZZTESTE).
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_telecom_demandas_na_visao.cjs [pasta-das-fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const fotos = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + extra); } };

(async () => {
  for (const [largura, toque] of [[1500, false], [390, true]]) {
    console.log(`Telecom, ${largura} px`);
    const { page, gravacoes, browser } = await abrir({ largura, altura: 1000, toque });
    try {
      await page.goto(BASE + '#/telecom', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(6000);
      const tela = await page.evaluate(() => ({
        abas: [...(document.querySelector('.acn-set-abas')?.querySelectorAll('[role=tab], button') || [])].map(b => b.innerText.replace(/\s+\d+$/, '').trim()),
        titulo: !!document.querySelector('.acn-tel-titulo-demandas'),
        kpis: document.querySelectorAll('.acn-tel-kpi').length,
        texto: document.body.innerText,
        endereco: location.hash,
      }));
      confere('a aba "Análises e demandas" não existe mais', !tela.abas.includes('Análises e demandas'), tela.abas.join(' | '));
      confere('as abas são as cinco', ['Visão geral', 'Vendas', 'Separação e envio', 'Instalação', 'Campo'].every(a => tela.abas.includes(a)) && tela.abas.length === 5, tela.abas.join(' | '));
      // sete desde 16/12/2026: sem Controle de Qualidade sai o cartão do CQ, e o de Retrabalho só aparece se houver OP nele
      confere('a Visão geral mostra os cartões das etapas', tela.kpis === 7, String(tela.kpis));
      confere('o título "Análises e demandas" aparece abaixo da lista', tela.titulo);
      confere('o painel de demandas do setor foi desenhado', /Demanda|Análise|análise/i.test(tela.texto.split('Análises e demandas').slice(1).join(' ')), tela.texto.slice(-300));
      const ordem = await page.evaluate(() => { const l = document.querySelector('.acn-tel-kpis'); const t = document.querySelector('.acn-tel-titulo-demandas'); return l && t ? (l.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 : false; });
      confere('o painel fica depois da lista', ordem);
      const largo = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      confere('a página não estoura na largura', largo <= 2, String(largo));
      await page.screenshot({ path: path.join(fotos, `telecom_visao_${largura}.png`), fullPage: true });
      // endereço antigo
      await page.goto(BASE + '#/telecom/demandas', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000);
      const antigo = await page.evaluate(() => ({ hash: location.hash, ativa: document.querySelector('.acn-set-abas')?.querySelector('[aria-selected=true]')?.innerText.replace(/\s+\d+$/, '').trim(), titulo: !!document.querySelector('.acn-tel-titulo-demandas') }));
      confere('o endereço antigo #/telecom/demandas abre a Visão geral', antigo.ativa === 'Visão geral' && antigo.titulo, JSON.stringify(antigo));
      confere('nenhuma gravação saiu', gravacoes.filter(g => !/ver_como_encerrar/.test(g.url)).length === 0, JSON.stringify(gravacoes.map(g => g.metodo + ' ' + g.url).slice(0, 3)));
    } finally { await browser.close(); }
  }
  console.log(`\n${ok} conferências ok, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})();
