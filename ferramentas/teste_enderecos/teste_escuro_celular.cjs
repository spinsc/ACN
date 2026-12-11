// Celular + modo escuro (11/12/2026): a página não pode travar nas telas de tabela grande, o guarda de contraste do modo escuro não pode se
// realimentar e continua consertando fundo e letra sem contraste. Só leitura: toda gravação fica bloqueada.
// Uso (fora do horário de uso: lê o banco de produção, 3 telas, uma por vez):
//   BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_escuro_celular.cjs
// Causa do defeito original (ver a linha "Modo escuro: guarda de contraste…" do CLAUDE.md): `body:has(… [style*=…])` no responsivo.css fazia cada escrita
// de estilo custar ~170 ms; o guarda escrevia estilo em centenas de peças e ainda se realimentava (~13 rodadas por segundo).
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };
const comPrazo = (p, ms, valor) => Promise.race([p, new Promise(r => setTimeout(() => r(valor), ms))]);

const TELAS = ['#/logistica/historico', '#/logistica/relatorio', '#/compras'];
const RODADAS_EM_REPOUSO_MAXIMO = 25;   // em 6 s: o laço antigo fazia ~80 (13 por segundo); a tela do Compras tem relógios que mexem 1 vez por segundo

// as peças de prova: fundo claro com letra clara e letra escura sobre fundo escuro, que o guarda tem de consertar
const PROVA = [
  '<div id="zz1" style="background:#fef3c7;color:#92400e;padding:8px;width:240px">Aviso amarelo claro</div>',
  '<div id="zz2" style="background:#fee2e2;color:#fca5a5;padding:8px;width:240px">Vermelho claro, letra clara</div>',
  '<div id="zz3" style="background:#0f172a;color:#1f2937;padding:8px;width:240px">Escuro, letra escura</div>',
].join('');

(async () => {
  for (const tela of TELAS) {
    const { browser, page } = await abrir({ largura: 390, altura: 844, toque: true });
    const matar = setTimeout(() => { try { browser.process().kill('SIGKILL'); } catch (e) { /* já foi */ } console.log('FALHA tempo esgotado em ' + tela); process.exit(3); }, 120000);
    try {
      await page.evaluateOnNewDocument(() => {
        try { localStorage.setItem('acn-dark', '1'); } catch (e) { /* nada */ }
        // conta as rodadas do guarda (o setTimeout de 60 ms é dele)
        window.__rodadas = 0;
        const st = window.setTimeout.bind(window);
        window.setTimeout = (fn, ms, ...r) => ((ms === 60 && typeof fn === 'function') ? st(() => { window.__rodadas++; fn(...r); }, ms, ...r) : st(fn, ms, ...r));
      });
      await page.goto(BASE + tela, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await esperarSistema(page);
      await espera(6000);

      // 1) a página responde (antes da correção, o JavaScript ficava preso por minutos)
      const resposta = await comPrazo(page.evaluate(() => ({ nos: document.getElementsByTagName('*').length, escuro: document.body.classList.contains('dark') })), 8000, 'TRAVADA');
      confere(resposta !== 'TRAVADA', tela + ': a página responde em celular + escuro');
      if (resposta === 'TRAVADA') continue;
      confere(resposta.escuro, tela + ': o modo escuro está ligado', resposta);
      confere(resposta.nos > 1000, tela + ': a tela tem tabela grande (' + resposta.nos + ' peças)', resposta.nos);

      // 2) o guarda não se realimenta: em repouso quase não há rodada
      const antes = await page.evaluate(() => window.__rodadas);
      await espera(6000);
      const depois = await comPrazo(page.evaluate(() => window.__rodadas), 8000, -1);
      confere(depois >= 0 && depois - antes <= RODADAS_EM_REPOUSO_MAXIMO, tela + ': o guarda quase não roda em repouso (' + (depois - antes) + ' rodadas em 6 s)', { antes, depois });

      // 3) nenhuma regra de CSS com atributo dentro de :has() (cada mudança de estilo de qualquer peça refazia a conferência da página inteira)
      const ruins = await page.evaluate(() => {
        const achados = [];
        // o argumento inteiro de cada :has( ... ), com os parênteses de dentro casados
        const argumentosDeHas = (seletor) => {
          const lista = []; let i = seletor.indexOf(':has(');
          while (i >= 0) {
            let prof = 0, fim = -1;
            for (let k = i + 5 - 1; k < seletor.length; k++) { if (seletor[k] === '(') prof++; else if (seletor[k] === ')') { prof--; if (prof === 0) { fim = k; break; } } }
            lista.push(seletor.slice(i + 5, fim < 0 ? seletor.length : fim));
            i = seletor.indexOf(':has(', i + 5);
          }
          return lista;
        };
        const varrer = (regras) => {
          for (const r of Array.from(regras)) {
            if (r.selectorText && argumentosDeHas(r.selectorText).some(a => /\[/.test(a))) achados.push(r.selectorText.slice(0, 120));
            if (r.cssRules) varrer(r.cssRules);
          }
        };
        for (const f of Array.from(document.styleSheets)) { try { varrer(f.cssRules); } catch (e) { /* folha de outro endereço */ } }
        return achados;
      });
      confere(ruins.length === 0, tela + ': nenhuma regra com atributo dentro de :has()', ruins);

      // 4) o guarda continua consertando: peças de prova soltas na tela
      const prova = await comPrazo(page.evaluate(async (html) => {
        const lerRGBA = (c) => { const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/); return m ? [+m[1], +m[2], +m[3]] : null; };
        const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const contr = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
        const d = document.createElement('div'); d.innerHTML = html;
        (document.querySelector('.acn-main') || document.body).appendChild(d);
        await new Promise(r => setTimeout(r, 2500));
        const ler = (id) => { const cs = getComputedStyle(document.getElementById(id)); const bg = lerRGBA(cs.backgroundColor), fg = lerRGBA(cs.color); return { fundoClaro: lum(bg) >= 0.45, contraste: Math.round(contr(fg, bg) * 100) / 100 }; };
        return { zz1: ler('zz1'), zz2: ler('zz2'), zz3: ler('zz3') };
      }, PROVA), 15000, 'TRAVADA');
      confere(prova !== 'TRAVADA', tela + ': a página responde depois de soltar peças novas');
      if (prova !== 'TRAVADA') {
        for (const id of ['zz1', 'zz2', 'zz3']) {
          confere(!prova[id].fundoClaro, tela + ': ' + id + ' deixou de ter fundo claro no escuro', prova[id]);
          confere(prova[id].contraste >= 4.5, tela + ': ' + id + ' tem contraste de letra de pelo menos 4,5', prova[id]);
        }
      }
    } catch (e) {
      confere(false, tela + ': erro inesperado', String(e && e.message).slice(0, 200));
    } finally {
      clearTimeout(matar);
      try { await comPrazo(browser.close(), 8000); } catch (e) { /* já foi */ }
      try { browser.process().kill('SIGKILL'); } catch (e) { /* já foi */ }
    }
  }
  console.log(falhas ? `${falhas} FALHA(S), ${ok} conferências ok` : `ok: ${ok} conferências`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('ERRO', String(e && e.message).slice(0, 200)); process.exit(2); });
