// Teste no navegador de Admin › Feriados com período (02/12/2026): o formulário, a conferência de choque, a linha do período, o chip do ano, editar e remover.
// Mesmo método dos outros testes: conta ZZTESTE, leitura do banco REAL e TODA gravação bloqueada (o corpo do que seria gravado é conferido);
// a lista ganha, só na tela, um período inventado (férias coletivas de 21/12/2026 a 02/01/2027), porque o banco real ainda não tem nenhum.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_feriados_periodo.cjs
const path = require('path');
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
let falhas = 0;
const confere = (nome, cond, detalhe) => { if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const PERIODO = { id: 'aaaaaaaa-0000-0000-0000-000000000001', data: '2026-12-21', data_fim: '2027-01-02', nome: 'Férias coletivas ZZ', abrangencia: 'ferias', criado_por_nome: 'ZZTESTE', criado_em: '2026-12-02T10:00:00Z', criado_por_nome_pessoa_id: null };

(async () => {
  const { browser, page, gravacoes } = await abrir({
    largura: 1500, altura: 900,
    escritaSimulada: (url, metodo, corpo) => (/\/rest\/v1\/feriados/.test(url) ? { status: 200, body: [] } : null),
  });
  try {
    // injeta o período na resposta da lista, sem tocar no banco
    await page.evaluateOnNewDocument((p) => {
      const original = window.fetch;
      window.fetch = async (...a) => {
        const res = await original(...a);
        const u = String(a[0] && a[0].url || a[0]);
        if (/\/rest\/v1\/feriados\?/.test(u) && (!a[1] || !a[1].method || a[1].method === 'GET')) {
          const lista = await res.clone().json();
          if (Array.isArray(lista) && !lista.some(x => x.id === p.id)) lista.push(p);
          lista.sort((x, y) => String(x.data).localeCompare(String(y.data)));
          return new Response(JSON.stringify(lista), { status: 200, headers: res.headers });
        }
        return res;
      };
    }, PERIODO);
    await page.goto(BASE + '#/admin/feriados', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-fer-tabela table', { timeout: 30000 });
    await espera(800);

    const ler = () => page.evaluate(() => ({
      linhas: [...document.querySelectorAll('.acn-fer-tabela tbody tr')].map(tr => [...tr.children].slice(0, 3).map(td => td.innerText.replace(/\s+/g, ' ').trim()).join(' | ')),
      chips: [...document.querySelectorAll('.acn-fer-anos button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()).filter(t => /^20\d\d/.test(t)),
      botao: [...document.querySelectorAll('.acn-fer-form button')].map(b => b.innerText.trim()),
      rotuloData: document.querySelector('.acn-fer-form label').innerText,
    }));
    const antes = await ler();
    confere('o período aparece numa linha só, com as duas datas e a contagem de dias', antes.linhas.some(l => /Férias coletivas ZZ/.test(l) && /21\/12\/2026 a 02\/01\/2027 \(13 dias\)/.test(l) && /Férias coletivas/.test(l.split('|')[2])), JSON.stringify(antes.linhas));
    confere('o feriado de um dia segue com o dia da semana', antes.linhas.some(l => /^\w+\., 25\/12\/2026 \| Natal/.test(l)), JSON.stringify(antes.linhas));
    confere('o período de dezembro a janeiro conta nos dois anos', antes.chips.some(c => /^2027\s*[1-9]/.test(c)), JSON.stringify(antes.chips));
    await page.screenshot({ path: path.join(SAIDA, 'feriados_lista.png') });

    // ── choque com o Natal (período engole 25/12) ──
    const digitar = async (seletor, valor) => { await page.$eval(seletor, (el) => { el.value = ''; }); await page.focus(seletor); await page.type(seletor, valor); };
    const preencher = async ({ data, fim, nome, tipo }) => {
      await page.evaluate((d, f, n, t) => {
        const set = (el, v) => { const s = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
        const campos = document.querySelectorAll('.acn-fer-form input, .acn-fer-form select');
        set(campos[0], d); set(campos[1], f); set(campos[2], n); set(campos[3], t);
      }, data, fim, nome, tipo);
    };
    const clicarBotao = (texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.acn-fer-form button')].find(x => x.innerText.trim() === t); if (!b) return false; b.click(); return true; }, texto);

    await limparAlertas(page);
    await preencher({ data: '2026-04-21', fim: '2026-04-24', nome: 'Ponte de Tiradentes', tipo: 'ponte' });
    await espera(200);
    confere('com a data final o botão vira "Adicionar período"', (await ler()).botao.includes('Adicionar período'));
    await clicarBotao('Adicionar período');
    await espera(600);
    const alertaChoque = (await lerAlertas(page)).join(' ');
    confere('feriado que começa no mesmo dia de outro é recusado, dizendo qual e mandando usar Editar', /Já existe um feriado começando nesse dia: Tiradentes \(21\/04\/2026\).*Editar/.test(alertaChoque), alertaChoque);
    confere('e nada foi gravado', gravacoes.filter(g => /feriados/.test(g.url)).length === 0, JSON.stringify(gravacoes));

    // ── período que atravessa feriados: permitido, com aviso ──
    await preencher({ data: '2026-12-21', fim: '2027-01-02', nome: 'x', tipo: 'ferias' });
    await espera(200);
    const aviso = await page.evaluate(() => [...document.querySelectorAll('.acn-fer-ajuda')].map(e => e.innerText.replace(/\s+/g, ' ')).find(t => /Este período passa por/.test(t)) || '');
    confere('o período que passa pelo Natal avisa quais feriados pega', /Natal \(25\/12\/2026\)/.test(aviso) && /Eles continuam cadastrados/.test(aviso), aviso);

    // ── data final antes da inicial ──
    await limparAlertas(page);
    await preencher({ data: '2026-07-20', fim: '2026-07-10', nome: 'Teste', tipo: 'ponte' });
    await clicarBotao('Adicionar período');
    await espera(400);
    confere('data final antes da inicial é recusada', /antes da data inicial/.test((await lerAlertas(page)).join(' ')));

    // ── período novo válido ──
    await limparAlertas(page);
    await preencher({ data: '2026-07-20', fim: '2026-07-24', nome: 'Semana de manutenção ZZ', tipo: 'ponte' });
    await clicarBotao('Adicionar período');
    await espera(800);
    const grav = gravacoes.find(g => g.metodo === 'POST' && /feriados/.test(g.url));
    const corpo = grav && JSON.parse(grav.corpo);
    confere('período válido grava data, data_fim, nome, tipo e quem criou', corpo && corpo.data === '2026-07-20' && corpo.data_fim === '2026-07-24' && corpo.nome === 'Semana de manutenção ZZ' && corpo.abrangencia === 'ponte' && corpo.criado_por_nome === 'ZZTESTE', JSON.stringify(corpo));
    confere('feriado de um dia grava data_fim nula', await (async () => {
      await preencher({ data: '2026-07-30', fim: '', nome: 'Dia solto ZZ', tipo: 'municipal' });
      await clicarBotao('Adicionar feriado');
      await espera(700);
      const g = gravacoes.filter(x => x.metodo === 'POST' && /feriados/.test(x.url)).pop();
      const c = g && JSON.parse(g.corpo);
      return c && c.data === '2026-07-30' && c.data_fim === null;
    })());

    // ── editar o período ──
    await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-fer-tabela tbody tr')].find(t => /Férias coletivas ZZ/.test(t.innerText)); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Editar').click(); });
    await espera(300);
    const emEdicao = await page.evaluate(() => ({ campos: [...document.querySelectorAll('.acn-fer-form input, .acn-fer-form select')].map(e => e.value), botoes: [...document.querySelectorAll('.acn-fer-form button')].map(b => b.innerText.trim()) }));
    confere('Editar leva o período inteiro para o formulário, com Salvar alteração e Cancelar', emEdicao.campos.join('|') === '2026-12-21|2027-01-02|Férias coletivas ZZ|ferias' && emEdicao.botoes.includes('Salvar alteração') && emEdicao.botoes.includes('Cancelar'), JSON.stringify(emEdicao));
    await page.screenshot({ path: path.join(SAIDA, 'feriados_edicao.png') });
    await preencher({ data: '2026-12-22', fim: '2027-01-04', nome: 'Férias coletivas ZZ', tipo: 'ferias' });
    await clicarBotao('Salvar alteração');
    await espera(800);
    const patch = gravacoes.find(g => g.metodo === 'PATCH' && /feriados/.test(g.url));
    const cp = patch && JSON.parse(patch.corpo);
    confere('editar manda PATCH só desse feriado, sem trocar quem criou, e o período que atravessa o Natal e o Ano Novo é aceito', patch && /id=eq\.aaaaaaaa/.test(patch.url) && cp.data === '2026-12-22' && cp.data_fim === '2027-01-04' && !('criado_por_nome' in cp), JSON.stringify(patch));

    // ── layout estreito ──
    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await espera(500);
    const largura = await page.evaluate(() => ({ r: document.documentElement.scrollWidth, j: window.innerWidth }));
    confere('no celular a página não passa da largura da tela', largura.r <= largura.j + 1, JSON.stringify(largura));
    await page.screenshot({ path: path.join(SAIDA, 'feriados_celular.png') });
  } catch (e) {
    falhas++; console.log('ERRO   ' + e.message);
  } finally {
    await browser.close();
  }
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\ntudo certo');
  process.exit(falhas ? 1 : 0);
})();
