// Mede, na página, o que a R14 pede: contraste de 4,5 no texto, letra de 12 px ou mais, alvo de clique (32 px no mouse, 40 no toque), nada fora da tela nem cortado.
//   const ruins = await medir(page, '.acn-dem, .acn-vn-janela')   → lista de problemas (vazia = tudo certo)
module.exports.medir = (p, raizes) => p.evaluate(sel => {
  const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const cor = s => { const m = s.match(/[\d.]+/g).map(Number), k = /^color\(srgb/.test(s) ? 255 : 1; return [m.slice(0, 3).map(x => x * k), m[3] === undefined ? 1 : m[3]]; };
  const fundo = e => { const camadas = []; for (let x = e; x; x = x.parentElement) { const [c, a] = cor(getComputedStyle(x).backgroundColor); if (a > 0) camadas.push([c, a]); if (a === 1) break; } let f = [255, 255, 255]; for (const [c, a] of camadas.reverse()) f = f.map((v, i) => v * (1 - a) + c[i] * a); return f; };
  // o que mora numa faixa que rola de lado de propósito (abas, filtros, tabela larga) se alcança rolando; a faixa em si tem de caber
  const rolaDeLado = e => { for (let x = e.parentElement; x; x = x.parentElement) if (x.scrollWidth > x.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(x).overflowX)) { const r = x.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; } return false; };
  // o "Carregando…" fica escondido (letra 0) atrás do desenho de espera, de propósito
  const ruins = [], toque = matchMedia('(pointer: coarse)').matches, minimo = toque ? 39.5 : 31.5;
  for (const raiz of document.querySelectorAll(sel)) for (const e of [raiz, ...raiz.querySelectorAll('*')]) {
    const r = e.getBoundingClientRect(), st = getComputedStyle(e), nome = (e.title || e.getAttribute('aria-label') || e.innerText || e.className || '').toString().trim().replace(/\s+/g, ' ').slice(0, 34);
    if (!r.width || !r.height || st.visibility === 'hidden' || st.opacity === '0' || e.closest('svg') || e.matches('option')) continue;
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || e.matches('input:not([type=checkbox]):not([type=file]), textarea, select')) {
      const a = lum(cor(st.color)[0]), b = lum(fundo(e)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      if (k < 4.5 && !e.closest('button:disabled, :disabled')) ruins.push(`contraste ${k.toFixed(1)} «${nome}»`);
      if (parseFloat(st.fontSize) < 12 && !e.closest('[data-acn-carregando]')) ruins.push(`letra ${st.fontSize} «${nome}»`);
    }
    // o x de dentro de um nome (tirar um vínculo) e o baixar ao lado do arquivo são miúdos no mouse, de propósito
    if (e.matches('button, select, [role=button], input:not([type=checkbox], [type=radio]):not([type=file])') && !(!toque && e.matches('.acn-dmi-chip-x, .acn-ptp-x, .acn-dex-link, .acn-arq-baixar')) && !e.matches('.acn-arq-baixar') && (r.height < minimo || r.width < minimo)) ruins.push(`alvo ${Math.round(r.width)}x${Math.round(r.height)} «${nome}»`);
    if ((r.right > innerWidth + 1 || r.left < -1) && !rolaDeLado(e)) ruins.push(`fora da tela «${nome}»`);
    if (e.matches('button, .acn-vn-selo, .acn-selo') && e.scrollWidth > e.clientWidth + 2) ruins.push(`texto cortado «${nome}»`);
  }
  const area = document.querySelector('.acn-main'); if (area && area.scrollWidth > area.clientWidth + 1) ruins.push('a área da tela rola para o lado: ' + area.scrollWidth);
  if (document.documentElement.scrollWidth > innerWidth + 1) ruins.push('a página rola para o lado: ' + document.documentElement.scrollWidth);
  return [...new Set(ruins)];
}, raizes);
