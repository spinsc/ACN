// Testa a tela de entrada no visual novo (etapa 28). A resposta do servidor é INVENTADA: nenhuma senha de verdade é digitada e nada sai do computador.
//   PARTE=funcao | claro | escuro roda só uma parte (as três podem ir juntas); sem ela, tudo
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_entrada_vn.cjs      FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 500) : '')); };
const PARTE = process.env.PARTE || '', faz = x => !PARTE || PARTE === x;
const SEGURANCA = 'Não foi possível concluir a entrada com segurança. Tente de novo em instantes.';

(async () => {
  let resposta = null, esperar = 0; const pedidos = [];
  const t = await abrir({ injetar: false, preflightLocal: /\/functions\/v1\/entrar/, escritaSimulada: (url, m, corpo) => {
    if (!/\/functions\/v1\/entrar/.test(url)) return null;
    pedidos.push(JSON.parse(corpo)); const r = resposta;
    return esperar ? espera(esperar).then(() => r) : r;
  } });
  const { page: p } = t;
  const ir = async () => { await p.goto('about:blank'); await p.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' }); await esperarSistema(p, { entrada: true }); await espera(300); };
  const texto = () => p.evaluate(() => document.querySelector('.acn-login').innerText.replace(/\s+/g, ' '));
  const preencher = async (e, s) => { for (const [id, v] of [['#login-email', e], ['#login-senha', s]]) { await p.focus(id); await p.evaluate(i => document.querySelector(i).select(), id); await p.keyboard.press('Backspace'); if (v) await p.type(id, v); } };
  const alerta = () => p.evaluate(() => { const a = document.querySelector('.acn-entrada-caixa [role=alert]'); return a ? a.innerText.trim() : null; });
  const tentar = async (r) => { resposta = r; await preencher('exemplo@teste.local', 'inventada'); await p.click('.acn-login-btn'); await espera(500); return alerta(); };

  const compilado = await (async () => { await ir(); return !(await p.evaluate(() => !!document.querySelector('script[src*="@vite/client"]'))); })();
  if (faz('funcao')) {
  // ── o que a tela mostra ──
  let x = await texto();
  for (const parte of ['Sistema Operacional Unificado', 'Entrar', 'E-mail', 'Senha', 'Esqueceu a senha? Peça ao administrador do sistema para redefini-la.', 'Ambiente de Produção | v24.0', '© 2025 ACN Sistemas']) confere('mostra: ' + parte, x.includes(parte), x);
  confere('a logo carregou', await p.evaluate(() => { const i = document.querySelector('.acn-login img'); return i.alt === 'ACN Sinal Verde' && i.naturalWidth > 0; }));
  const campos = await p.evaluate(() => ['login-email', 'login-senha'].map(id => { const c = document.getElementById(id); return [c.type, c.name, c.autocomplete, c.labels.length && c.labels[0].innerText, c.disabled]; }));
  confere('e-mail: tipo, nome, preenchimento automático e rótulo', JSON.stringify(campos[0]) === '["email","email","username","E-mail",false]', campos[0]);
  confere('senha: tipo, nome, preenchimento automático e rótulo', JSON.stringify(campos[1]) === '["password","password","current-password","Senha",false]', campos[1]);
  confere('sem recado nem erro ao abrir', !(await p.$('.acn-login-aviso')) && (await alerta()) === null);

  // ── mostrar a senha não envia nem troca o valor ──
  await preencher('exemplo@teste.local', 'inventada');
  const olho = () => p.evaluate(() => { const b = document.querySelector('.acn-entrada-senha button'), c = document.getElementById('login-senha'); return [b.type, b.getAttribute('aria-label'), c.type, c.value]; });
  await p.click('.acn-entrada-senha button'); confere('o olho mostra a senha', JSON.stringify(await olho()) === '["button","Esconder a senha","text","inventada"]', await olho());
  await p.click('.acn-entrada-senha button'); confere('o olho esconde de novo', JSON.stringify(await olho()) === '["button","Mostrar a senha","password","inventada"]', await olho());
  confere('o olho não envia o formulário', pedidos.length === 0);

  // ── teclado: o foco aparece no olho e no Entrar ──
  await p.focus('#login-senha');
  for (const nome of ['olho', 'Entrar']) { await p.keyboard.press('Tab'); await espera(250); confere('foco à vista: ' + nome, await p.evaluate(() => document.activeElement.matches('.acn-b') && getComputedStyle(document.activeElement).boxShadow !== 'none')); }
  // ── tela baixa no toque: uma coluna só, e o Entrar se alcança rolando ──
  await p.setViewport({ width: 360, height: 300, isMobile: true, hasTouch: true }); await ir();
  confere('celular em pé com o teclado aberto: a marca fica em cima', await p.evaluate(() => document.querySelector('.acn-entrada-marca').offsetWidth === innerWidth));
  confere('tela baixa: rola até o fim', await p.evaluate(() => { const e = document.querySelector('.acn-entrada'); e.scrollTop = 9999; return e.scrollTop > 0 && document.querySelector('.acn-entrada-rodape').getBoundingClientRect().bottom <= innerHeight + 1; }));
  await p.setViewport({ width: 1500, height: 900 }); await ir();

  // ── recusas ──
  confere('senha errada', (await tentar({ body: { ok: false, erro: 'senha' } })) === 'E-mail ou senha incorretos', await alerta());
  confere('o que foi digitado continua na tela', JSON.stringify(await p.evaluate(() => [document.getElementById('login-email').value, document.getElementById('login-senha').value])) === '["exemplo@teste.local","inventada"]');
  confere('e-mail que não existe: a mesma frase', (await tentar({ body: { ok: false, erro: 'nao_encontrado' } })) === 'E-mail ou senha incorretos', await alerta());
  confere('usuário inativo', (await tentar({ body: { ok: false, erro: 'inativo' } })) === 'Usuário inativo', await alerta());
  confere('servidor com erro', (await tentar({ status: 500, body: { erro: 'x' } })) === SEGURANCA, await alerta());
  confere('entrada sem crachá não vale', (await tentar({ body: { ok: true, usuario: USUARIO_ADMIN } })) === SEGURANCA, await alerta());
  confere('nada ficou guardado no navegador', await p.evaluate(() => !localStorage.getItem('user') && !localStorage.getItem('acn_sessao_banco')));
  confere('o pedido leva só e-mail e senha', JSON.stringify(pedidos[0]) === '{"email":"exemplo@teste.local","senha":"inventada"}', pedidos[0]);

  // ── enquanto entra; Enter envia ──
  esperar = 1200; resposta = { body: { ok: false, erro: 'senha' } }; const antes = pedidos.length;
  await p.click('.acn-entrada-senha button'); await p.focus('#login-senha'); await p.keyboard.press('Enter'); await espera(350);
  const indo = await p.evaluate(() => [document.querySelector('.acn-login-btn').innerText.trim(), document.querySelector('.acn-login-btn').disabled, document.getElementById('login-email').disabled, document.getElementById('login-senha').disabled, !!document.querySelector('.acn-entrada-caixa [role=alert]')]);
  confere('Enter entra; trava os campos e o botão e some o erro de antes', JSON.stringify(indo) === '["Entrando…",true,true,true,false]', indo);
  confere('ao enviar, a senha volta a ficar escondida', await p.evaluate(() => document.getElementById('login-senha').type === 'password'));
  await p.evaluate(() => document.querySelector('.acn-login-btn').click()); await espera(1300);
  confere('clicar de novo enquanto entra não manda outro pedido', pedidos.length === antes + 1, pedidos.length - antes); esperar = 0;

  // ── recado do sistema, uma vez só, e o erro no lugar dele ──
  await p.evaluate(() => sessionStorage.setItem('acn_aviso_login', 'Por segurança, entre de novo.')); 
  await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p, { entrada: true }); await espera(300);
  const recado = () => p.evaluate(() => { const a = document.querySelector('.acn-login-aviso'); return a && a.innerText.trim(); });
  // no modo de desenvolvimento o React monta a tela duas vezes e a segunda leitura já acha o recado apagado (era assim antes); no pacote compilado aparece
  if (compilado) { confere('o recado aparece', (await recado()) === 'Por segurança, entre de novo.', await recado()); await tentar({ body: { ok: false } }); confere('com erro, o recado sai', (await recado()) === null); }
  confere('o recado foi apagado do navegador', await p.evaluate(() => sessionStorage.getItem('acn_aviso_login') === null));

  }

  // ── aparência: oito tamanhos, claro e escuro, com o erro à vista; o escuro é o que a pessoa escolheu neste computador ──
  const TAMANHOS = { computador: [1440, 900], notebook: [1280, 680], 'meia-tela': [760, 900], 'tablet-deitado': [1180, 820, 1], tablet: [820, 1180, 1], celular: [390, 844, 1], 'celular-pequeno': [320, 568, 1], 'celular-deitado': [844, 390, 1] };
  for (const escuro of [false, true].filter(e => faz(e ? 'escuro' : 'claro'))) {
    await p.evaluate(v => localStorage.setItem('acn-dark', v), escuro ? '1' : '0');
    for (const [nome, [width, height, toque]] of Object.entries(TAMANHOS)) {
      await p.setViewport({ width, height, isMobile: !!toque, hasTouch: !!toque, deviceScaleFactor: 1 });
      await ir(); const onde = nome + (escuro ? ' escuro' : '');
      confere(onde + ': tema', (await p.evaluate(() => document.body.classList.contains('dark'))) === escuro);
      if (FOTOS) await p.screenshot({ path: path.join(FOTOS, onde.replace(' ', '-') + '.png') });
      confere(onde + ': medidas', (await medir(p, '.acn-login')).length === 0, await medir(p, '.acn-login'));
      if (!/pequeno|deitado/.test(nome)) confere(onde + ': cabe sem rolar', await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1));
      confere(onde + ': o botão Entrar está à vista ao abrir', await p.evaluate(() => document.querySelector('.acn-login-btn').getBoundingClientRect().bottom <= innerHeight));
      confere(onde + ': o erro aparece', (await tentar({ body: { ok: false } })) === 'E-mail ou senha incorretos', await alerta());
      if (FOTOS) await p.screenshot({ path: path.join(FOTOS, onde.replace(' ', '-') + '-erro.png') });
      confere(onde + ' com erro: medidas', (await medir(p, '.acn-login')).length === 0, await medir(p, '.acn-login'));
    }
  }
  if (faz('funcao')) {
  // ── sem internet ──
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await ir();
  await p.evaluate(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false }); window.dispatchEvent(new Event('offline')); }); await espera(500);
  confere('sem internet: a faixa aparece', /Sem internet neste aparelho/.test(await texto()));
  confere('sem internet: medidas', (await medir(p, '.acn-login')).length === 0, await medir(p, '.acn-login'));
  if (FOTOS) await p.screenshot({ path: path.join(FOTOS, 'sem-internet.png') });

  // ── entrada aceita: guarda e abre o endereço do link ──
  await p.evaluate(() => localStorage.setItem('acn-dark', '0')); await p.setViewport({ width: 1440, height: 900 }); await ir();
  resposta = { body: { ok: true, sessao: t.sessao, usuario: USUARIO_ADMIN } }; await preencher('  exemplo@teste.local', 'inventada');
  await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 }), p.click('.acn-login-btn')]); await esperarSistema(p); await espera(1000);
  confere('entrou no endereço do link, com usuário e crachá guardados', await p.evaluate(() => location.hash === '#/compras' && !!localStorage.getItem('user') && !!localStorage.getItem('acn_sessao_banco')));
  }
  confere('nenhum erro de JavaScript na página', t.falhasDePagina.length === 0, t.falhasDePagina);
  await t.browser.close();
  console.log(`${certos} de ${certos + erros.length} conferências passaram${compilado ? '' : ' (servidor de desenvolvimento: 2 do recado só no pacote compilado)'}`); erros.forEach(e => console.log('FALHOU ' + e));
  process.exit(erros.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
