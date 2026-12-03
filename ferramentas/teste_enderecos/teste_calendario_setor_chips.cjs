// Teste no navegador da 12e109 (03/12/2026): o filtro de setor do Calendário deixou de ser botões crus e passou a ser o `Chips` do guia (com a propriedade nova `marca`, o ponto na cor do setor).
// Método: a tela REAL (conta ZZTESTE, leitura do banco real, TODA gravação bloqueada) + a equivalência, no mesmo contêiner, entre o desenho ANTIGO (escrito como era) e o NOVO (o que a tela desenhou),
// nas quatro cenas de sempre: computador claro e escuro, tablet e celular com toque.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_calendario_setor_chips.cjs
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
let falhas = 0;
const confere = (nome, cond, detalhe) => { if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const SETORES = [['geral', 'Geral', 'neutro'], ['comercial', 'Comercial', 'info'], ['licitacoes', 'Licitações', 'marca'], ['engenharia', 'Engenharia', 'ok'], ['sac', 'SAC', 'erro']];

// As propriedades medidas (as que desenham o botão e o ponto) — qualquer diferença entre o antigo e o novo aparece aqui.
const PROPS = ['display', 'position', 'flexDirection', 'alignItems', 'justifyContent', 'gap', 'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'borderTopLeftRadius', 'backgroundColor', 'color', 'fontFamily', 'fontSize', 'fontWeight',
  'lineHeight', 'letterSpacing', 'textTransform', 'whiteSpace', 'cursor', 'opacity', 'boxShadow', 'flexShrink', 'flexWrap', 'overflowX'];

async function cena(nome, opcoes, escuro) {
  const { browser, page, gravacoes, alertas, consoleErros, falhasDePagina } = await abrir(opcoes);
  try {
    await page.goto(BASE + '#/calendario', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-cal-setores', { timeout: 30000 });
    await espera(800);
    if (escuro) { await page.evaluate(() => document.body.classList.add('dark')); await espera(300); }
    const T = (t) => nome + ': ' + t;

    // ── a estrutura que a pessoa e o leitor de tela encontram ──
    const est = await page.evaluate(() => {
      const g = document.querySelector('.acn-cal-setores');
      return {
        classe: g.className, papel: g.getAttribute('role'), rotulo: g.getAttribute('aria-label'), tag: g.tagName,
        botoes: [...g.children].map(b => ({
          tag: b.tagName, tipo: b.getAttribute('type'), texto: b.innerText.trim(), pressionado: b.getAttribute('aria-pressed'), classe: b.className,
          titulo: b.getAttribute('title'), desativado: b.disabled,
          ponto: b.querySelector('i.acn-cal-ponto') ? b.querySelector('i.acn-cal-ponto').getAttribute('data-acn-familia') : null,
          pontoAntes: b.firstElementChild ? b.firstElementChild.matches('i.acn-cal-ponto') : false,
          filhos: b.childElementCount,
        })),
      };
    });
    confere(T('é um grupo "Setor" do Chips (acn-chips acn-cal-setores)'), est.tag === 'DIV' && est.classe === 'acn-chips acn-cal-setores' && est.papel === 'group' && est.rotulo === 'Setor', JSON.stringify(est));
    confere(T('seis botões: Todos + os cinco setores, na ordem'), est.botoes.map(b => b.texto).join('|') === ['Todos', ...SETORES.map(s => s[1])].join('|'), JSON.stringify(est.botoes.map(b => b.texto)));
    confere(T('todos são button type=button, sem título nem trava'), est.botoes.every(b => b.tag === 'BUTTON' && b.tipo === 'button' && b.titulo === null && !b.desativado));
    confere(T('"Todos" começa ligado (aria-pressed e classe "on") e os outros desligados'), est.botoes[0].pressionado === 'true' && est.botoes[0].classe === 'on' && est.botoes.slice(1).every(b => b.pressionado === 'false' && b.classe === ''), JSON.stringify(est.botoes.map(b => [b.pressionado, b.classe])));
    confere(T('"Todos" não tem ponto; cada setor tem o seu, ANTES do texto, na família certa'), est.botoes[0].ponto === null && SETORES.every((s, i) => est.botoes[i + 1].ponto === s[2] && est.botoes[i + 1].pontoAntes && est.botoes[i + 1].filhos === 1), JSON.stringify(est.botoes.map(b => b.ponto)));

    // ── equivalência com o desenho ANTIGO, no mesmo contêiner ──
    const eq = await page.evaluate((PROPS, SETORES) => {
      const novo = document.querySelector('.acn-cal-setores');
      const velho = document.createElement('div');
      velho.className = 'acn-chips acn-cal-setores'; velho.setAttribute('role', 'group'); velho.setAttribute('aria-label', 'Setor');
      velho.innerHTML = '<button type="button" class="on" aria-pressed="true">Todos</button>' + SETORES.map(s => `<button type="button" class="" aria-pressed="false"><i class="acn-cal-ponto" data-acn-familia="${s[2]}"></i>${s[1]}</button>`).join('');
      novo.parentNode.insertBefore(velho, novo.nextSibling);
      const medir = (el) => { const cs = getComputedStyle(el); const o = {}; PROPS.forEach(p => { o[p] = cs[p]; }); const r = el.getBoundingClientRect(); o.__larg = Math.round(r.width * 100) / 100; o.__alt = Math.round(r.height * 100) / 100; return o; };
      const dif = [];
      const par = (a, b, onde) => { const ma = medir(a), mb = medir(b); Object.keys(ma).forEach(k => { if (ma[k] !== mb[k]) dif.push(onde + ' ' + k + ': antigo ' + ma[k] + ' × novo ' + mb[k]); }); };
      par(velho, novo, 'grupo');
      const bn = [...novo.children], bv = [...velho.children];
      bn.forEach((b, i) => { par(bv[i], b, 'botão ' + i); const pn = b.querySelector('i'), pv = bv[i].querySelector('i'); if (pn && pv) par(pv, pn, 'ponto ' + i); });
      // parado e com o mouse em cima não dá para simular daqui; o :hover vem da mesma regra `.acn-chips button`, igual nos dois (conferido pela classe).
      const rolagem = [novo.scrollWidth, novo.clientWidth, velho.scrollWidth, velho.clientWidth];
      velho.remove();
      return { dif, rolagem, n: bn.length };
    }, PROPS, SETORES);
    confere(T('mesmo desenho do antigo: nenhuma propriedade nem tamanho muda (' + eq.n + ' botões + pontos)'), eq.dif.length === 0, eq.dif.slice(0, 6).join(' ;; '));
    confere(T('o grupo não rola para o lado'), eq.rolagem[0] <= eq.rolagem[1] + 1, JSON.stringify(eq.rolagem));

    // ── comportamento: escolher um setor liga só ele, escreve o endereço e filtra ──
    await page.evaluate(() => { [...document.querySelectorAll('.acn-cal-setores button')].find(b => b.innerText.trim() === 'SAC').click(); });
    await espera(500);
    const dep = await page.evaluate(() => ({ hash: location.hash, pressionados: [...document.querySelectorAll('.acn-cal-setores button')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.innerText.trim()), on: [...document.querySelectorAll('.acn-cal-setores button.on')].map(b => b.innerText.trim()) }));
    confere(T('clicar em "SAC" liga só o SAC e escreve ?setor=sac no endereço'), /#\/calendario\?setor=sac$/.test(dep.hash) && dep.pressionados.join() === 'SAC' && dep.on.join() === 'SAC', JSON.stringify(dep));
    await page.evaluate(() => { [...document.querySelectorAll('.acn-cal-setores button')].find(b => b.innerText.trim() === 'Todos').click(); });
    await espera(500);
    const dep2 = await page.evaluate(() => ({ hash: location.hash, pressionados: [...document.querySelectorAll('.acn-cal-setores button')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.innerText.trim()) }));
    confere(T('voltar a "Todos" tira o filtro do endereço'), /#\/calendario$/.test(dep2.hash) && dep2.pressionados.join() === 'Todos', JSON.stringify(dep2));
    // Enter e Espaço (é um botão de verdade)
    await page.focus('.acn-cal-setores button:nth-child(3)');
    await page.keyboard.press('Enter'); await espera(400);
    const viaTeclado = await page.evaluate(() => [...document.querySelectorAll('.acn-cal-setores button')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.innerText.trim()).join());
    confere(T('o teclado (Enter no botão focado) escolhe o setor'), viaTeclado === 'Comercial', viaTeclado);

    await page.screenshot({ path: path.join(SAIDA, 'calendario_setor_' + nome.replace(/\W+/g, '_') + '.png') });
    // `ver_como_encerrar` é o próprio sistema, ao abrir (limpa um "ver como" esquecido; acontece em qualquer tela, até no Início): bloqueada, não é do filtro.
    const gravou = gravacoes.filter(g => !/\/rpc\/ver_como_encerrar/.test(g.url));
    confere(T('nenhuma gravação (fora o ver_como_encerrar da abertura), alerta nem erro de página'), gravou.length === 0 && alertas.length === 0 && falhasDePagina.length === 0, JSON.stringify({ g: gravou.map(g => g.url), a: alertas, f: falhasDePagina }));
    const erroDeConsole = consoleErros.filter(t => !/Failed to load resource|net::ERR/.test(t));
    confere(T('console sem erro'), erroDeConsole.length === 0, erroDeConsole.join(' | ').slice(0, 300));
  } finally { await browser.close(); }
}

(async () => {
  await cena('computador claro', { largura: 1500, altura: 900 }, false);
  if (!process.env.SO_UMA_CENA) {   // o plantador de defeitos roda só a primeira cena, para ser rápido
    await cena('computador escuro', { largura: 1500, altura: 900 }, true);
    await cena('tablet', { largura: 820, altura: 1100, toque: true }, false);
    await cena('celular', { largura: 390, altura: 800, toque: true }, false);
  }

  // a varredura do código: a tela não tem mais botão cru de setor e o guia tem a peça
  const fs = require('fs');
  const cal = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'CalendarioTab.tsx'), 'utf8');
  const guia = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'Interface.tsx'), 'utf8');
  confere('código: o Calendário não tem mais <button> cru', !/<button\b/.test(cal));
  confere('código: o Calendário usa Chips com marca e a classe acn-cal-setores', /<Chips className="acn-cal-setores"[^>]*rotulo="Setor"/.test(cal) && /marca: <i className="acn-cal-ponto"/.test(cal));
  confere('código: o Chips do guia desenha a marca antes do ícone e o tipo aceita marca', /\{it\.marca\}\s*\r?\n\s*\{it\.icone && <Icone path=\{it\.icone\} size=\{15\} \/>\}/.test(guia) && /marca\?: React\.ReactNode/.test(guia));
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
