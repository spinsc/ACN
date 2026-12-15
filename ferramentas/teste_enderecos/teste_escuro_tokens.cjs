// Teste da 13b (15/12/2026): as cores fixas do modo escuro viram token (o roxo do setor das pendências, o azul de link, a letra do evento do Calendário
// e o texto das famílias ok, erro e info sobre o fundo suave delas). Na tela REAL (conta ZZTESTE, TODA gravação bloqueada), no modo escuro, injeta as peças que o
// guarda de contraste (ContrasteEscuro.ts) mais corrigia e mede o contraste que o navegador desenha, SEM o guarda poder disfarçar: o guarda é desligado
// (ele só age com body.dark e o teste mede com o atributo de correção removido e as marcas ignoradas), e conta quantas peças ele teria corrigido.
//
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:
//   BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_escuro_tokens.cjs
// `ANTIGO=1` repõe os valores de antes da 13b por cima (para ver o "antes" na mesma tela).
const fs = require('fs');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
let falhas = 0;
const confere = (nome, cond, detalhe) => { if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };
const RAIZ = path.join(__dirname, '..', '..');
const ANTIGO = process.env.ANTIGO === '1';

// o que antes era escrito à mão em cada regra (valores da 12e109)
const CSS_ANTIGO = `
body.dark { --acn-ok: #3fb56a; --acn-bad: #f06a5f; --acn-info: #6b9be6; }
.acn-ats-link { color: #2563eb !important; }
.acn-pnd-setor { color: #7c3aed !important; }
body.dark .acn-pnd-setor { color: #a78bfa !important; }
.acn-cal-ev, .acn-cal-evsem { color: #fff !important; }`;

const PECAS = [
  ['acn-crm-resp (CRM, iniciais do responsável)', '<span class="acn-crm-resp">AB</span>'],
  ['acn-pnd-setor (PCP, setor da pendência)', '<span class="acn-pnd-setor">Serralheria</span>'],
  ['acn-ats-link (link da análise)', '<span class="acn-ats-link">Análise 12</span>'],
  ['acn-ajuda erro', '<div class="acn-ajuda" data-acn-familia="erro">Falta o contato</div>'],
  ['acn-ajuda ok', '<div class="acn-ajuda" data-acn-familia="ok">Tudo certo</div>'],
  ['acn-ajuda info', '<div class="acn-ajuda" data-acn-familia="info">Para saber</div>'],
  ['acn-dev-passo ok', '<span class="acn-dev-passo ok">Projeto</span>'],
  ['acn-dev-passo andamento', '<span class="acn-dev-passo andamento">Teste</span>'],
  ['acn-dev-anexo', '<a class="acn-dev-anexo">desenho.pdf</a>'],
  ['acn-sel-status erro (RH, situação)', '<select class="acn-sel-status" data-acn-familia="erro"><option>Falta</option></select>'],
  ['acn-sel-status ok (RH, situação)', '<select class="acn-sel-status" data-acn-familia="ok"><option>Presente</option></select>'],
  ['acn-sel-status info (RH, situação)', '<select class="acn-sel-status" data-acn-familia="info"><option>Férias</option></select>'],
  ['acn-cal-ev ok', '<div class="acn-cal-ev" data-acn-familia="ok">Entrega</div>'],
  ['acn-cal-ev atencao', '<div class="acn-cal-ev" data-acn-familia="atencao">Prazo</div>'],
  ['acn-cal-ev erro', '<div class="acn-cal-ev" data-acn-familia="erro">Atrasado</div>'],
  ['acn-cal-ev info', '<div class="acn-cal-ev" data-acn-familia="info">Reunião</div>'],
  ['acn-cal-ev neutro', '<div class="acn-cal-ev" data-acn-familia="neutro">Feriado</div>'],
  ['acn-cal-evsem (agenda da semana)', '<div class="acn-cal-evsem" data-acn-familia="info" style="position:static">Visita</div>'],
];

(async () => {
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ largura: 1500, altura: 900 });
  try {
    await page.goto(BASE + '#/calendario', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await espera(1500);
    const medir = async (escuro) => page.evaluate(async ({ escuro, pecas, antigo, cssAntigo }) => {
      const pausa = (ms) => new Promise(res => setTimeout(res, ms));
      const main = document.querySelector('.acn-main');
      const caixa = document.createElement('div'); caixa.id = 'zz-escuro'; caixa.style.cssText = 'padding:8px;background:var(--acn-surface)';   // em cima do cartão (a superfície), o pior caso dos fundos suaves
      main.appendChild(caixa);
      if (antigo) { const st = document.createElement('style'); st.id = 'zz-antigo'; st.textContent = cssAntigo; document.head.appendChild(st); }
      document.body.classList.toggle('dark', escuro);
      const els = pecas.map(([, html]) => { const w = document.createElement('div'); w.style.margin = '4px 0'; w.innerHTML = html; caixa.appendChild(w); return w.firstElementChild; });
      await pausa(900);
      const rgb = (c) => { const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null; };
      const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const ct = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      // o fundo que o navegador desenha, compondo as camadas de dentro para fora
      const fundo = (el) => { const cam = []; for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c && c[3] > 0) { cam.push(c); if (c[3] >= 1) break; } } let base = [255, 255, 255]; if (!cam.length || cam[cam.length - 1][3] < 1) base = escuro ? [15, 23, 42] : [255, 255, 255]; for (let i = cam.length - 1; i >= 0; i--) { const [r, g, b, a] = cam[i]; base = [r * a + base[0] * (1 - a), g * a + base[1] * (1 - a), b * a + base[2] * (1 - a)]; } return base; };
      const saida = els.map((el) => {
        const marcado = el.hasAttribute('data-acn-escuro-texto') || el.hasAttribute('data-acn-escuro-fundo');
        // mede a cor que o CSS dá, sem a correção do guarda: tira as marcas e lê de novo
        const guardaT = el.getAttribute('data-acn-escuro-texto'), guardaF = el.getAttribute('data-acn-escuro-fundo');
        el.removeAttribute('data-acn-escuro-texto'); el.removeAttribute('data-acn-escuro-fundo');
        const cs = getComputedStyle(el); const letra = rgb(cs.color);
        const r = ct(letra, fundo(el));
        if (guardaT != null) el.setAttribute('data-acn-escuro-texto', guardaT); if (guardaF != null) el.setAttribute('data-acn-escuro-fundo', guardaF);
        return { contraste: +r.toFixed(2), corrigidoPeloGuarda: marcado };
      });
      caixa.remove(); document.getElementById('zz-antigo')?.remove(); document.body.classList.remove('dark');
      return saida;
    }, { escuro, pecas: PECAS, antigo: ANTIGO, cssAntigo: CSS_ANTIGO });

    const esc = await medir(true);
    const cla = await medir(false);
    console.log(ANTIGO ? '\n[valores de ANTES da 13b repostos por cima]' : '\n[valores de agora]');
    let corrigidas = 0, baixas = 0;
    PECAS.forEach(([nome], i) => {
      const e = esc[i]; if (e.corrigidoPeloGuarda) corrigidas++; if (e.contraste < 4.5) baixas++;
      console.log(`  escuro ${String(e.contraste).padStart(5)}:1  guarda ${e.corrigidoPeloGuarda ? 'CORRIGIU' : '-       '}  claro ${String(cla[i].contraste).padStart(5)}:1   ${nome}`);
    });
    console.log(`  => no escuro, ${baixas} de ${PECAS.length} abaixo de 4,5:1 sem o guarda; o guarda mexeria em ${corrigidas}`);
    if (!ANTIGO) {
      confere('escuro: nenhuma das peças fica abaixo de 4,5:1 só pelo CSS (sem o guarda)', baixas === 0, JSON.stringify(esc.map((x, i) => [PECAS[i][0], x.contraste]).filter(([, c]) => c < 4.5)));
      confere('escuro: o guarda não precisa corrigir nenhuma delas', corrigidas === 0, PECAS.filter((_, i) => esc[i].corrigidoPeloGuarda).map(p => p[0]).join(' | '));
      // o claro não foi mexido por esta fatia (só o azul de link ficou mais forte): o 4,44 do verde sobre o fundo suave dele (dev-passo ok, dev-anexo) já era assim antes e é do token claro, fora da 13b
      confere('claro: nenhuma das peças ficou pior que antes (todas com 4,4:1 ou mais; o azul de link subiu de 4,73 para 5,64)', cla.every(x => x.contraste >= 4.4), JSON.stringify(cla.map((x, i) => [PECAS[i][0], x.contraste]).filter(([, c]) => c < 4.4)));
    }
    const gravou = gravacoes.filter(g => !/\/rpc\/ver_como_encerrar/.test(g.url));
    confere('nenhuma gravação (fora o ver_como_encerrar da abertura) nem erro de página', gravou.length === 0 && falhasDePagina.length === 0, JSON.stringify({ g: gravou.map(x => x.url), f: falhasDePagina }));
  } finally { await browser.close(); }

  if (!ANTIGO) {
    const css = fs.readFileSync(path.join(RAIZ, 'src', 'design.css'), 'utf8');
    confere('código: o roxo do setor e a letra do evento têm token (--acn-violet e --acn-on-f) com valor claro e escuro', /--acn-violet: #7c3aed/.test(css) && /--acn-violet: #a78bfa/.test(css) && /--acn-on-f: #ffffff/.test(css) && /--acn-on-f: #0f172a/.test(css));
    confere('código: .acn-pnd-setor, .acn-ats-link e os eventos do Calendário usam token, sem cor escrita nem regra de body.dark à parte', /\.acn-pnd-setor \{ font-weight: 800; color: var\(--acn-violet\); \}/.test(css) && !/body\.dark \.acn-pnd-setor/.test(css) && /\.acn-ats-link \{ color: var\(--acn-info\);/.test(css) && /\.acn-cal-ev \{[^}]*color: var\(--acn-on-f\)/.test(css) && /\.acn-cal-evsem \{[^}]*color: var\(--acn-on-f\)/.test(css));
  }
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
