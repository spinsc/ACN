// Teste de NAVEGADOR (18/12/2026): a tela de demandas do setor só lê o valor da compra quando a pessoa abre, conclui ou imprime UMA demanda, e nunca na lista.
// Demandas, valores e centros de custo são INVENTADOS; nenhuma gravação é feita.
//   SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_demandas_setor_valores.cjs
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK     ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + String(extra).slice(0, 600) : '')); } };

const demanda = (n, x) => ({
  id: 'dem-' + n, setor_destino: 'Compras', status: 'Em Andamento', descricao: 'Demanda inventada ' + n, data_abertura: '2026-12-17T10:00:00Z',
  data_inicio: '2026-12-17T11:00:00Z', numero_opl: 'A0000.2612', tipo_solicitacao: 'compra', responsavel_nome: 'Comprador Inventado', valor_compra: null,
  data_prevista_recebimento: '2026-12-30', centro_custo_id: 'cc1', logs_demanda: [], anexos: [], ...x,
});

let lidas = 0, lidasValor = [], modo = 'normal';
const simular = (url) => {
  if (/\/rest\/v1\/demandas_setoriais_valores\?/.test(url)) {
    lidasValor.push(url);
    return modo === 'erro' ? { status: 500, body: { code: 'XX000', message: 'falhou de propósito' } } : { body: [{ demanda_id: 'dem-1', valor_compra: 1234.5 }] };
  }
  if (/\/rest\/v1\/demandas_setoriais\?select=\*&setor_destino=eq\.Compras&order/.test(url)) { lidas++; return { body: [demanda(1), demanda(2, { status: 'Concluido' })] }; }
  if (/\/rest\/v1\/demandas_setoriais\?select=\*&setor_destino=eq\.Chicotes&order/.test(url)) return { body: [demanda(3, { setor_destino: 'Chicotes', tipo_solicitacao: null })] };
  if (/\/rest\/v1\/centros_custo\?/.test(url)) return { body: [{ id: 'cc1', codigo: '1', nome: 'Centro inventado', ativo: true, pai_id: null }] };
  return null;
};

const linha = (page, texto, botao) => page.evaluate((t, b) => {
  const tr = [...document.querySelectorAll('tr')].find((x) => x.innerText.includes(t));
  if (!tr) return false;
  const el = [...tr.querySelectorAll('button')].find((x) => (b === 'imprimir' ? x.title === 'Imprimir demanda' : x.innerText.replace(/\s+/g, ' ').trim() === b));
  if (!el) return false; el.click(); return true;
}, texto, botao);
const fechar = (page, texto) => page.evaluate((t) => {
  const b = [...document.querySelectorAll('.modal-box button')].find((x) => x.innerText.trim() === t);
  if (!b) return false; b.click(); return true;
}, texto);
const temModal = (page) => page.evaluate(() => (document.querySelector('.modal-box') || {}).innerText || '');

(async () => {
  const s = await abrir({ largura: 1500, altura: 950, simular });
  const { browser, page, gravacoes, falhasDePagina } = s;
  try {
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('Demanda inventada 1'), { timeout: 30000 }).catch(() => {});
    await espera(1500);
    const lidasNaAbertura = lidas;   // em desenvolvimento o React abre a tela duas vezes, então conta a partir daqui
    confere('a lista aparece e NÃO lê o valor de ninguém', /Demanda inventada 1/.test(await page.evaluate(() => document.body.innerText)) && lidasValor.length === 0, lidasValor.length + ' leituras');

    await linha(page, 'Demanda inventada 1', 'RESUMO');
    await page.waitForFunction(() => /1\.234,50/.test(document.body.innerText), { timeout: 10000 }).catch(() => {});
    let t = await temModal(page);
    confere('abrir o Resumo lê o valor UMA vez e mostra', /R\$\s*1\.234,50/.test(t) && lidasValor.length === 1, lidasValor.length + ' | ' + t.slice(0, 300));
    confere('a leitura é só da demanda aberta', /in\.\(dem-1\)/.test(lidasValor[0] || ''), lidasValor[0]);
    await fechar(page, 'Fechar');
    await espera(500);

    await linha(page, 'Demanda inventada 1', 'CONCLUIR');
    await page.waitForSelector('#cc-valor', { timeout: 10000 }).catch(() => {});
    const valorNaJanela = await page.evaluate(() => (document.querySelector('#cc-valor') || {}).value || '');
    confere('concluir a compra lê o valor uma vez e já vem preenchido', /1\.234,50/.test(valorNaJanela) && lidasValor.length === 2, valorNaJanela + ' | ' + lidasValor.length);
    await fechar(page, 'Cancelar');
    await espera(500);

    // a folha é escrita na janela que o sistema abre: guardamos essa janela e lemos o texto dela
    await page.evaluate(() => { const abrirDeVerdade = window.open.bind(window); window.__abertas = []; window.open = (...a) => { const w = abrirDeVerdade(...a); if (w) w.print = () => {}; window.__abertas.push(w); return w; }; });
    await linha(page, 'Demanda inventada 1', 'imprimir');
    await page.waitForFunction(() => window.__abertas && window.__abertas[0] && /1\.234,50/.test(window.__abertas[0].document.body.innerText), { timeout: 8000 }).catch(() => {});
    const textoFolha = await page.evaluate(() => { const w = window.__abertas[0]; return w ? w.document.body.innerText.replace(/\s+/g, ' ') : ''; });
    confere('a impressão abre a folha com o valor', /R\$\s*1\.234,50/.test(textoFolha) && lidasValor.length === 3, textoFolha.slice(0, 300) + ' | ' + lidasValor.length);

    modo = 'erro';
    await limparAlertas(page);
    await linha(page, 'Demanda inventada 1', 'RESUMO');
    await espera(1500);
    const avisos = (await lerAlertas(page)).join(' | ');
    confere('leitura recusada avisa e não finge que não há valor', /Não foi possível ler o valor da compra/.test(avisos), avisos);
    await fechar(page, 'Fechar');
    modo = 'normal';

    await espera(35000);
    confere('35 s depois a lista não foi relida (antes relia a cada 30 s)', lidas === lidasNaAbertura, lidas + ' leituras, na abertura ' + lidasNaAbertura);

    lidasValor = [];
    await page.goto(BASE + '#/chicotes', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('Demanda inventada 3'), { timeout: 30000 }).catch(() => {});
    await espera(800);
    await linha(page, 'Demanda inventada 3', 'RESUMO');
    await espera(1500);
    confere('outro setor não lê valor nenhum, nem ao abrir o Resumo', /Demanda inventada 3/.test(await temModal(page)) && lidasValor.length === 0, lidasValor.length + ' leituras');

    confere('nenhuma gravação de demanda', !gravacoes.some((g) => /demandas_setoriais/.test(g.url)), JSON.stringify(gravacoes.slice(0, 3)));
    confere('nenhum erro de página', falhasDePagina.length === 0, falhasDePagina.join(' | '));
  } catch (e) {
    falhas++; console.log('FALHOU o teste parou: ' + (e && e.stack || e));
  } finally {
    await browser.close();
    console.log(`\n${ok} conferências, ${falhas} falhas`);
    process.exit(falhas ? 1 : 0);
  }
})();
