// Mede o layout da tela do PCP nos 7 tamanhos (PLANO_PCP.md, item 1.1 e a seção 10; 24/12/2026), com dados INVENTADOS (pcp_dados_inventados.cjs).
// Roda com SEM_BANCO=1: nenhuma leitura vai ao banco e toda gravação é barrada. Os botões de gravar nunca são clicados.
//
// Uso:  BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node pcp_medir.cjs [perfis…]
//       SAIDA=antes|depois para comparar;  SO=triagem,abas,… para rodar só algumas cenas.
// Saída (fora do git): auditoria/pcp/<SAIDA ou "agora">/<perfil>__<cena>__<parte>.jpg e <perfil>.json, com os achados da auditoria e os extras de crm_medir.cjs.
const fs = require('fs'), path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./pcp_dados_inventados.cjs');

if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este medidor usa só dados inventados'); process.exit(2); }

const PERFIS = {
  desktop: { largura: 1920, altura: 1080, toque: false },
  notebook: { largura: 1366, altura: 768, toque: false },
  'desktop-meia-tela': { largura: 960, altura: 900, toque: false },
  'tablet-paisagem': { largura: 1180, altura: 820, toque: true },
  tablet: { largura: 820, altura: 1180, toque: true },
  celular: { largura: 390, altura: 844, toque: true },
  'celular-pequeno': { largura: 360, altura: 740, toque: true },
};
const SAIDA = path.join(__dirname, 'auditoria', 'pcp', process.env.SAIDA || 'agora');
fs.mkdirSync(SAIDA, { recursive: true });
const SO = process.env.SO ? process.env.SO.split(',') : null;

// as medições extras moram em crm_medir.cjs (que roda sozinho ao ser carregado): pego o texto da função e a uso aqui
const fonteCrm = fs.readFileSync(path.join(__dirname, 'crm_medir.cjs'), 'utf8').replace(/\r\n/g, '\n');
const i0 = fonteCrm.indexOf('const EXTRAS = () => {');
const i1 = fonteCrm.indexOf('\n};\n', i0);
if (i0 < 0 || i1 < 0) { console.error('não achei a função EXTRAS em crm_medir.cjs'); process.exit(2); }
const EXTRAS = eval('(' + fonteCrm.slice(i0 + 'const EXTRAS = '.length, i1 + 2) + ')');
const DOM = fs.readFileSync(path.join(__dirname, 'auditoria_dom.js'), 'utf8');

const clicar = (page, raiz, texto) => page.evaluate((r, t) => {
  const alvo = [...document.querySelectorAll(`${r} button, ${r} [role="menuitem"]`)].find((b) => b.getBoundingClientRect().width && !b.disabled && b.innerText.replace(/\s+/g, ' ').trim().toUpperCase().startsWith(t.toUpperCase()));
  if (alvo) alvo.click(); return !!alvo;
}, raiz, texto);
const naLinha = (page, opl, seletor) => page.evaluate((o, s) => {
  const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => (x.querySelector('td')?.innerText || '').includes(o));
  const b = tr && [...tr.querySelectorAll('button')].find((x) => new RegExp(s, 'i').test(x.innerText.trim() || x.getAttribute('aria-label') || '') && !x.disabled);
  if (b) b.click(); return !!b;
}, opl, seletor);
const menuDaLinha = (page, opl) => naLinha(page, opl, '^$|Mais');
const fechar = async (page) => { await page.keyboard.press('Escape'); await espera(500); if (await page.$('.acn-dialogo')) { await page.evaluate(() => document.querySelector('.acn-dialogo-btn:not(.secundario)')?.click()); await espera(400); } };
// no celular a janela Configurar OP rola inteira (24/12/2026), então rola o corpo e também a caixa
const rolarCorpo = (page, sel) => page.evaluate((s) => { const c = document.querySelector(s); if (!c) return false; c.scrollTop = c.scrollHeight; const caixa = c.closest('.modal-box'); if (caixa) caixa.scrollTop = caixa.scrollHeight; return true; }, sel);

(async () => {
  const quais = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PERFIS);
  for (const perfil of quais) {
    const P = PERFIS[perfil]; if (!P) { console.error('perfil?', perfil); continue; }
    const achados = [], erros = new Set();
    const cena = async (nome, rota, pronto, conteudo) => {
      if (SO && !SO.includes(nome)) return;
      const t = await abrir({ largura: P.largura, altura: P.altura, toque: P.toque, simular: dados.simular });
      const { page, browser } = t;
      page.on('pageerror', (e) => erros.add(String(e.message || e).slice(0, 200)));
      await page.evaluateOnNewDocument(DOM);
      const medir = async (parte, cheia = false) => {
        await espera(700);
        const a = await page.evaluate((o) => window.__auditar(o), { toque: P.toque });
        const e = await page.evaluate(EXTRAS);
        await page.screenshot({ path: path.join(SAIDA, `${perfil}__${nome}__${parte}.jpg`), type: 'jpeg', quality: 72, fullPage: cheia });
        achados.push({ cena: nome, parte, main: e.main, auditoria: a.issues, extras: e.out });
      };
      try {
        await page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
        if (pronto) await page.waitForSelector(pronto, { timeout: 40000 });
        await espera(2500);
        await conteudo(page, medir);
      } catch (err) {
        achados.push({ cena: nome, erro: String(err.stack || err).slice(0, 500) });
        await page.screenshot({ path: path.join(SAIDA, `ERRO__${perfil}__${nome}.jpg`), type: 'jpeg', quality: 60 }).catch(() => {});
      }
      await browser.close();
    };

    await cena('triagem', '#/pcp', '#pcp-bloco-triagem tbody tr td', async (page, medir) => {
      await medir('todas', true);
      // a tabela rola para o lado em telas estreitas: leva até o fim para ver a coluna fixa de ações
      await page.evaluate(() => { const r = document.querySelector('#pcp-bloco-triagem .acn-rolagem'); if (r) r.scrollLeft = 1e5; });
      await medir('fim-direita');
      await page.evaluate(() => { const r = document.querySelector('#pcp-bloco-triagem .acn-rolagem'); if (r) r.scrollLeft = 0; });
      if (await menuDaLinha(page, 'A9002.2612')) { await espera(600); await medir('menu-da-op'); await page.keyboard.press('Escape'); await espera(400); }
      for (const [chip, parte] of [['O que voltou', 'voltou'], ['Pausadas', 'pausadas'], ['Aguardando o Comercial', 'comercial'], ['Acompanhando', 'acompanhando']]) {
        if (await clicar(page, '#pcp-bloco-triagem .acn-filtros', chip)) { await espera(1500); await medir(parte, true); } else achados.push({ cena: 'triagem', erro: 'chip não achado: ' + chip });
      }
    });

    for (const [aba, pronto] of [['pendencias', '#pcp-bloco-falta'], ['reposicao', '#pcp-bloco-reposicao'], ['envio', '#pcp-bloco-envio'], ['demandas', '.acn-main']]) {
      await cena('aba-' + aba, '#/pcp/' + aba, pronto, async (page, medir) => { await medir('tela', true); });
    }

    await cena('configurar', '#/pcp', '#pcp-bloco-triagem tbody tr td', async (page, medir) => {
      if (!(await naLinha(page, 'A9002.2612', 'CONFIGURAR|REVER'))) throw new Error('sem o botão de configurar na A9002');
      await page.waitForSelector('.acn-eng-bom', { timeout: 30000 }); await page.waitForFunction(() => !document.querySelector('[data-teste="montando-bom"]'), { timeout: 30000 }); await espera(2500);
      await medir('topo');
      await rolarCorpo(page, '.acn-eng-bom .acn-modal-corpo'); await medir('rolada');
      if (await page.$('[data-teste="ver-linhas"]')) { await page.evaluate(() => document.querySelector('[data-teste="ver-linhas"]').click()); await espera(500); await rolarCorpo(page, '.acn-eng-bom .acn-modal-corpo'); await medir('material-calculado'); }
      if (await clicar(page, '.acn-eng-bom', 'Colar lista')) {
        await espera(800);
        await page.evaluate(() => { const t = [...document.querySelectorAll('textarea')].pop(); if (!t) return; const s = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; s.call(t, '900;2\n901;1\n903;8\n9999;3\n225;4'); t.dispatchEvent(new Event('input', { bubbles: true })); });
        await espera(400); await clicar(page, 'body', 'Conferir'); await espera(800); await medir('colar-lista');
      }
    });

    await cena('configurar-lote', '#/pcp', '#pcp-bloco-triagem tbody tr td', async (page, medir) => {
      if (!(await naLinha(page, 'A9006.2612', 'CONFIGURAR'))) throw new Error('sem o botão de configurar do lote');
      await page.waitForSelector('.acn-eng-bom', { timeout: 30000 }); await espera(4000);
      await medir('topo');
      await rolarCorpo(page, '.acn-eng-bom .acn-modal-corpo'); await medir('rolada');
    });

    await cena('kiting', '#/pcp', '#pcp-bloco-triagem tbody tr td', async (page, medir) => {
      if (!(await naLinha(page, 'A9002.2612', '^LIBERAR KITING'))) throw new Error('sem o botão de liberar kiting na A9002');
      await page.waitForSelector('.acn-pcp-kiting', { timeout: 30000 }); await espera(3500);
      await medir('previa');
      await rolarCorpo(page, '.acn-pcp-kiting .acn-modal-corpo'); await medir('previa-rolada');
    });

    await cena('devolver', '#/pcp', '#pcp-bloco-triagem tbody tr td', async (page, medir) => {
      if (!(await menuDaLinha(page, 'A9002.2612'))) throw new Error('sem o menu da linha');
      await espera(500);
      if (!(await clicar(page, 'body', 'Devolver'))) throw new Error('sem "Devolver" no menu');
      await espera(1500); await medir('janela');
    });

    await cena('motivo', '#/pcp', '#pcp-bloco-triagem tbody tr td', async (page, medir) => {
      if (!(await menuDaLinha(page, 'A9002.2612'))) throw new Error('sem o menu da linha');
      await espera(500);
      if (!(await clicar(page, 'body', 'Motivo da espera'))) throw new Error('sem "Motivo da espera" no menu');
      await espera(1200); await medir('janela');
    });

    await cena('conferencia', '#/pcp', '#pcp-bloco-triagem tbody tr td', async (page, medir) => {
      if (!(await naLinha(page, 'A9003.2612', 'LIBERAR PRODU|LIBERAR C/'))) throw new Error('sem o botão de liberar produção na A9003');
      await espera(3000); await medir('pergunta');
    });

    for (const [rel, pronto] of [['bomcerta', '.acn-main'], ['cargapcp', '.acn-main'], ['devolucoes', '.acn-main']]) {
      await cena('relatorio-' + rel, '#/relatorios/' + rel, pronto, async (page, medir) => { await espera(2000); await medir('tela', true); });
    }

    fs.writeFileSync(path.join(SAIDA, `${perfil}.json`), JSON.stringify({ perfil, erros: [...erros], achados }, null, 1));
    const altas = achados.flatMap((a) => (a.auditoria || []).filter((i) => i.sev === 'alta'));
    const extras = achados.reduce((n, a) => n + (a.extras || []).length, 0);
    console.log(perfil, 'partes:', achados.filter((a) => a.parte).length, '· "alta":', altas.length, '· extras:', extras, '· erros de página:', erros.size, '· erros de cena:', achados.filter((a) => a.erro).length);
  }
})().catch((e) => { console.error('ERRO GERAL', e); process.exit(2); });
