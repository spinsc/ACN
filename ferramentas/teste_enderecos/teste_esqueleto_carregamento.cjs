// Teste da 13a (03/12/2026): o TonsVisuais foi aposentado e só ficou o esqueleto do "Carregando…" (src/EsqueletoDeCarregamento.ts).
// Na tela REAL (conta ZZTESTE, leitura do banco real, TODA gravação bloqueada), injeta elementos de mentira na área da tela e confere o que o esqueleto marca e o que NÃO marca;
// e confere no código que o arquivo antigo e as marcas antigas sumiram, e que o cabeçalho de quadro de Engenharia ganhou classe própria.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_esqueleto_carregamento.cjs
const fs = require('fs');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
let falhas = 0;
const confere = (nome, cond, detalhe) => { if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };
const RAIZ = path.join(__dirname, '..', '..');

(async () => {
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ largura: 1500, altura: 900 });
  try {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await espera(1500);
    const r = await page.evaluate(async () => {
      const main = document.querySelector('.acn-main');
      const pausa = (ms) => new Promise(res => setTimeout(res, ms));
      const caixa = document.createElement('div'); caixa.id = 'zz-teste-esqueleto'; main.appendChild(caixa);
      const novo = (html, onde = caixa) => { const w = document.createElement('div'); w.innerHTML = html; const el = w.firstElementChild; onde.appendChild(el); return el; };
      const a = novo('<div>Carregando…</div>');
      const b = novo('<div>⏳ Carregando dados...</div>');
      const c = novo('<p>Carregando</p>');
      const d = novo('<table><tbody><tr><td>Carregando lista…</td></tr></tbody></table>').querySelector('td');
      const e = novo('<div>Carregando as ordens de serviço da OP A1234 e todas as outras que dependem delas agora mesmo</div>');   // texto longo: é uma frase, não o aviso
      const f = novo('<div>Todos os dados foram carregados</div>');                                                            // não começa por "Carregando"
      const g = novo('<div><b>Carregando…</b></div>');                                                                         // tem elemento filho: não é texto solto
      const h = novo('<span>Carregando…</span>');                                                                              // span não vira esqueleto (só div, td e p)
      const j = novo('<div>Carregando…</div>');
      const cab = document.querySelector('.acn-header'); const i = document.createElement('div'); i.textContent = 'Carregando…'; cab.appendChild(i);   // área de fora
      await pausa(300);
      const marcado = (el) => el.hasAttribute('data-acn-carregando');
      const antes = { a: marcado(a), b: marcado(b), c: marcado(c), d: marcado(d), e: marcado(e), f: marcado(f), g: marcado(g), h: marcado(h), i: marcado(i), aria: a.getAttribute('aria-busy'), alturaA: Math.round(a.getBoundingClientRect().height), corA: getComputedStyle(a).color };
      const jAntes = marcado(j); j.firstChild.nodeValue = 'Pronto: 3 itens'; await pausa(300); const jDepois = marcado(j);   // o texto muda NO MESMO nó (characterData)
      // quando o texto muda, o esqueleto sai (e volta se o texto voltar)
      a.textContent = 'Pronto: 12 itens'; await pausa(300);
      const depoisTexto = { a: marcado(a), aria: a.getAttribute('aria-busy') };
      a.firstChild.nodeValue = 'Carregando…'; await pausa(300);   // como o React repõe o texto: no mesmo nó (trocar o elemento inteiro nunca remarcou, nem antes)
      const voltou = marcado(a);
      // nenhuma outra marca do antigo TonsVisuais aparece, nem num botão nem num span pintados à mão
      const bt = novo('<button style="background:#2563eb;color:#fff;border:0;padding:4px 8px">Salvar</button>');
      const sp = novo('<span style="background:#fde68a;color:#92400e;border-radius:9px;padding:1px 6px;font-size:10px">Atenção</span>');
      const sc = novo('<div class="sec-hdr" style="background:#2563eb;color:#fff">Quadro</div>');
      const num = novo('<div style="background:#e0f2fe;border:1px solid #38bdf8;border-radius:6px"><b style="font-size:22px;color:#0284c7">12</b></div>');
      await pausa(400);
      const marcasAntigas = [bt, sp, sc, num].map(x => ['data-acn-tom', 'data-acn-grupo', 'data-acn-cab', 'data-acn-numero', 'data-acn-familia', 'data-acn-borda'].filter(at => x.hasAttribute(at)).join(','));
      const bg = { bt: getComputedStyle(bt).backgroundColor, sp: getComputedStyle(sp).backgroundColor, sc: getComputedStyle(sc).backgroundColor };
      caixa.remove(); i.remove();
      return { antes, depoisTexto, voltou, marcasAntigas, bg, jAntes, jDepois };
    });
    confere('"Carregando…" solto num div vira esqueleto (marca e aria-busy)', r.antes.a && r.antes.aria === 'true', JSON.stringify(r.antes));
    confere('com ⏳ na frente e com reticências em três pontos também', r.antes.b, JSON.stringify(r.antes));
    confere('em parágrafo e em célula de tabela também', r.antes.c && r.antes.d, JSON.stringify(r.antes));
    confere('o esqueleto esconde o texto (letra transparente) e reserva a altura de 74 px', r.antes.corA === 'rgba(0, 0, 0, 0)' && r.antes.alturaA >= 74, r.antes.corA + ' · ' + r.antes.alturaA);
    confere('texto longo, texto que não começa por "Carregando", elemento com filho, span e a área de fora NÃO viram esqueleto', !r.antes.e && !r.antes.f && !r.antes.g && !r.antes.h && !r.antes.i, JSON.stringify(r.antes));
    confere('quando o texto muda o esqueleto sai (e aria-busy também) e, se o texto volta no mesmo nó, ele volta', !r.depoisTexto.a && r.depoisTexto.aria === null && r.voltou, JSON.stringify([r.depoisTexto, r.voltou]));
    confere('o texto trocado no mesmo nó (sem trocar o elemento) também tira o esqueleto', r.jAntes && !r.jDepois, JSON.stringify([r.jAntes, r.jDepois]));
    confere('botão, etiqueta, cabeçalho e cartão pintados à mão NÃO ganham mais nenhuma marca do TonsVisuais', r.marcasAntigas.every(m => m === ''), JSON.stringify(r.marcasAntigas));
    confere('e ficam com as cores que a tela escreveu (azul, âmbar, azul)', r.bg.bt === 'rgb(37, 99, 235)' && r.bg.sp === 'rgb(253, 230, 138)' && r.bg.sc === 'rgb(37, 99, 235)', JSON.stringify(r.bg));
    // o cabeçalho de quadro com a cor do setor (demandas do setor): desde 27/12/2026 mede o do visual novo (acn-dse-cab); a classe antiga acn-cab-ponto saiu do design.css, sem uso
    const cab = async (escuro) => page.evaluate(async (escuro) => {
      const main = document.querySelector('.acn-main'); const w = document.createElement('div'); w.id = 'zz-cab';
      w.innerHTML = '<section class="acn-vn"><header class="acn-dse-cab" style="--acn-cab-cor: #2563eb"><h3>Demandas / Ajustes</h3></header></section>';
      main.appendChild(w);
      if (escuro) document.body.classList.add('dark');
      await new Promise(r => setTimeout(r, 500));
      const h = w.querySelector('.acn-dse-cab > h3'); const cs = getComputedStyle(h); const pb = getComputedStyle(h, '::before');
      const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x = x / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const prova = document.createElement('i'); prova.style.cssText = 'color: var(--acn-vn-tinta)'; h.parentElement.appendChild(prova);
      const o = { cor: cs.color, tinta: getComputedStyle(prova).color, lum: lum(cs.color), disp: cs.display, tam: cs.fontSize, peso: cs.fontWeight, ponto: pb.backgroundColor, pontoLarg: pb.width, pontoAlt: pb.height, pontoForma: pb.borderTopLeftRadius, fundo: getComputedStyle(h.parentElement).backgroundColor, linhaH: getComputedStyle(h.parentElement).display };
      document.body.classList.remove('dark'); w.remove();
      return o;
    }, escuro);
    const cabClaro = await cab(false), cabEscuro = await cab(true);
    const pontoCerto = c => c.ponto === 'rgb(37, 99, 235)' && c.pontoLarg === '10px' && c.pontoAlt === '10px' && c.pontoForma.startsWith('50') && c.disp === 'flex' && c.linhaH === 'flex' && c.tam === '16px' && c.peso === '700' && c.fundo === 'rgba(0, 0, 0, 0)' && c.cor === c.tinta;
    confere('cabeçalho de quadro com a cor do setor, no claro: letra escura, sem fundo pintado, ponto azul de 10 px', pontoCerto(cabClaro) && cabClaro.lum < .05, JSON.stringify(cabClaro));
    confere('e no escuro: letra clara, sem fundo pintado, ponto azul', pontoCerto(cabEscuro) && cabEscuro.lum > .6, JSON.stringify(cabEscuro));
    const gravou = gravacoes.filter(g => !/\/rpc\/ver_como_encerrar/.test(g.url));
    confere('nenhuma gravação (fora o ver_como_encerrar da abertura) nem erro de página', gravou.length === 0 && falhasDePagina.length === 0, JSON.stringify({ g: gravou.map(x => x.url), f: falhasDePagina }));
  } finally { await browser.close(); }

  // o código: o arquivo antigo saiu, nenhuma marca antiga sobrou e o cabeçalho de Engenharia tem classe própria
  const le = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
  const css = le('src/design.css'), cssOp = le('src/visual-novo-op.css'), main = le('src/main.tsx'), shared = le('src/AcnTabShared.tsx'), contraste = le('src/ContrasteEscuro.ts'), esq = le('src/EsqueletoDeCarregamento.ts');
  confere('código: src/TonsVisuais.ts não existe mais', !fs.existsSync(path.join(RAIZ, 'src', 'TonsVisuais.ts')));
  confere('código: o design.css não tem mais regra de data-acn-tom, -grupo, -ativa, -numero nem -borda', !/data-acn-(tom|grupo|ativa|numero|borda)\b/.test(css));
  confere('código: o design.css mantém as famílias de cor do guia e o esqueleto (as pílulas antigas saíram em 27/12/2026, sem uso)', /\[data-acn-familia=ok\]/.test(css) && /\[data-acn-carregando\]::before/.test(css));
  confere('código: o cabeçalho de quadro tem classe própria (acn-dse-cab) e a cor só vai na variável', /\.acn-dse-cab > h3::before/.test(cssOp) && /className="acn-dse-cab" style=\{\{ \['--acn-cab-cor' as string\]/.test(shared) && !/data-acn-cab\b/.test(css));
  confere('código: o main.tsx liga o esqueleto e não liga mais o TonsVisuais', /iniciarEsqueletoDeCarregamento\(\);/.test(main) && !/iniciarTonsVisuais/.test(main));
  confere('código: o ContrasteEscuro não observa mais as marcas antigas', !/data-acn-(tom|ativa|cab|numero)'/.test(contraste));
  confere('código: o esqueleto só olha texto (observa lista de filhos e texto, não atributo)', /childList: true, subtree: true, characterData: true/.test(esq) && !/attributes: true/.test(esq));
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
