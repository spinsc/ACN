// Feriados no relógio de horas úteis, na tela (item 6.1 do PLANO_PCP.md, 15/12/2026), com leitura INVENTADA e nada gravado (SEM_BANCO=1: nenhuma leitura vai ao banco).
// Prova a ligação de ponta a ponta: quem entrou lê a tabela `feriados` e o módulo que TODAS as telas usam (utils/horasUteis.ts) passa a conhecer os dias; o período vira todos os dias;
// leitura recusada não derruba a tela, não apaga o que se sabia e deixa o aviso no console.
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_feriados_relogio.cjs
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const dois = (n) => String(n).padStart(2, '0');
const dia = (deslocamento) => { const d = new Date(); d.setDate(d.getDate() + deslocamento); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };

/** O que o módulo do relógio responde para os dias de ontem, hoje, amanhã e depois de amanhã (o mesmo módulo que as telas usam). */
const perguntarAoRelogio = (page) => page.evaluate(async () => {
  const m = await import('/ACN/src/utils/horasUteis.ts');
  const d = (k) => { const x = new Date(); x.setDate(x.getDate() + k); x.setHours(10, 0, 0, 0); return x; };
  return { ontem: m.ehFeriadoDoRelogio(d(-1)), hoje: m.ehFeriadoDoRelogio(d(0)), amanha: m.ehFeriadoDoRelogio(d(1)), depois: m.ehFeriadoDoRelogio(d(2)), expedienteHoje: m.dentroDoExpediente(d(0)) };
});

// Todo login chama `ver_como_encerrar` (rotina do sistema; aqui é barrada, não chega ao banco): não é gravação desta funcionalidade.
const gravadas = (c) => c.gravacoes.filter((g) => !/\/rpc\/ver_como_encerrar/.test(g.url));

async function cena(nome, resposta) {
  console.log('\n' + nome);
  const leituras = [];
  const avisos = [];
  const { browser, page, gravacoes, falhasDePagina } = await abrir({
    simular: (url) => {
      if (/\/rest\/v1\/feriados\?select=data,data_fim/.test(url)) { leituras.push(url); return resposta; }
      if (/\/rest\/v1\//.test(url)) return { body: [] };
      return null;
    },
  });
  page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'warn') avisos.push(m.text()); });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await espera(2500);
  return { browser, page, gravacoes, falhasDePagina, leituras, avisos };
}

(async () => {
  {
    const c = await cena('1) um feriado hoje', { body: [{ data: dia(0), data_fim: null }] });
    const r = await perguntarAoRelogio(c.page);
    confere('a tela leu a tabela de feriados ao entrar', c.leituras.length >= 1, c.leituras.length);
    confere('o relógio das telas passou a tratar hoje como feriado', r.hoje === true, r);
    confere('ontem e amanhã não são feriado', r.ontem === false && r.amanha === false, r);
    confere('no feriado não há expediente', r.expedienteHoje === false, r);
    confere('nada foi gravado além da rotina do login', gravadas(c).length === 0, gravadas(c));
    confere('nenhuma falha de página', c.falhasDePagina.length === 0, c.falhasDePagina);
    await c.browser.close();
  }
  {
    const c = await cena('2) férias coletivas em período (ontem a amanhã)', { body: [{ data: dia(-1), data_fim: dia(1) }] });
    const r = await perguntarAoRelogio(c.page);
    confere('o período vira todos os dias dele (ontem, hoje e amanhã)', r.ontem === true && r.hoje === true && r.amanha === true, r);
    confere('o dia depois do período continua normal', r.depois === false, r);
    await c.browser.close();
  }
  {
    const c = await cena('3) a leitura é recusada pelo banco', { status: 500, body: { message: 'falha simulada do banco' } });
    const r = await perguntarAoRelogio(c.page);
    confere('nenhum dia vira feriado por causa da falha', r.hoje === false && r.ontem === false, r);
    confere('a tela segue de pé', c.falhasDePagina.length === 0, c.falhasDePagina);
    confere('o motivo fica no console, não calado', c.avisos.some((a) => /feriados/i.test(a)), c.avisos);
    confere('nada foi gravado além da rotina do login', gravadas(c).length === 0, gravadas(c));
    await c.browser.close();
  }
  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
