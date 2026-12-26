// Teste no navegador do quadro do Desenvolvimento (Engenharia > Desenvolvimento, 03/12/2026): as colunas, os cartões, os selos, o arrastar (que nunca grava), as visões Quadro e Lista no endereço,
// os filtros de situação, as concluídas antigas e o celular.
// Método dos outros testes: conta ZZTESTE e TODA gravação bloqueada. As LEITURAS das demandas são simuladas (dados inventados, uma ou mais por coluna), porque o banco real não tem demanda em todas as etapas;
// o resto do sistema lê o banco como sempre. Nenhum dado real é gravado.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_desenvolvimento_quadro.cjs
// (fora do horário de uso: a rodada abre o sistema inteiro e lê o banco real; esta é curta)
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const dia = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const instante = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); return d.toISOString(); };
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NOMES = ['Concepção', 'Criação', 'Desenvolvimento', 'Prototipagem', 'Validação', 'Produção', 'Acabamento', 'Entrega'];

const demanda = (n, { feitas = 0, andando = true, tipo = 'produto_novo', ...extra } = {}) => ({
  id: uuid(n), opl_id: null, numero_opl: null, cliente_nome: null, titulo: 'Demanda ' + n, descricao: null, origem: 'manual', situacao: 'ativa', tipo_desenvolvimento: tipo,
  solicitante_nome: 'Solicitante Teste', criado_por_nome: 'ZZTESTE', criado_em: instante(-20), atualizado_em: instante(-1), anexos: [], area_livre: null, historico: [], mudancas: [], espera_material: null, concluida: false,
  etapas: NOMES.map((nome, i) => ({ nome, status: i < feitas ? 'concluida' : (i === feitas && andando ? 'em_andamento' : 'pendente'), responsavel: i === feitas && andando ? 'Ana Projetista' : '', data_prevista: i === feitas && andando ? dia(10) : null, observacoes: [] })),
  ...extra,
});
const aDefinir = (n, extra) => demanda(n, { tipo: 'a_definir', andando: false, ...extra });
const DEMANDAS = [
  aDefinir(1, { titulo: 'Suporte novo sem tipo', numero_opl: 'A1900.2612', cliente_nome: 'Cliente Um' }),
  demanda(2, { feitas: 0, andando: false, titulo: 'Rack lateral' }),
  demanda(3, { feitas: 2, titulo: 'Barra sinalizadora atrasada', cliente_nome: 'Cliente Três' }),                                  // vira "atrasada" abaixo
  demanda(4, { feitas: 2, titulo: 'Gabinete do rádio' }),
  demanda(5, { feitas: 4, titulo: 'Defletor de ar', atualizado_em: instante(-12) }),                                                 // parada há 12 dias
  demanda(6, { feitas: 7, titulo: 'Kit final em entrega' }),
  { ...demanda(7, { feitas: 0, andando: false, titulo: 'Pedido do PCP: gabarito', origem: 'pcp', tipo_desenvolvimento: null, etapas: [] }) },
  demanda(8, { feitas: 8, titulo: 'Concluída recente', atualizado_em: instante(-5) }),
  demanda(9, { feitas: 8, titulo: 'Concluída antiga', atualizado_em: instante(-80), criado_em: instante(-120) }),
  demanda(10, { feitas: 3, titulo: 'Cancelada no meio', situacao: 'cancelada' }),
  demanda(11, { feitas: 1, titulo: 'Pausada na criação', situacao: 'pausada' }),
];
DEMANDAS[2].etapas[2].data_prevista = dia(-4);   // a etapa em andamento passou da data prevista

(async () => {
  const { browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({
    largura: 1600, altura: 950,
    simular: (url) => {
      if (/\/rest\/v1\/engenharia_desenvolvimento\?/.test(url)) {
        const m = /[?&]id=eq\.([0-9a-f-]+)/.exec(url);
        return { body: m ? DEMANDAS.filter(d => d.id === m[1]) : DEMANDAS };
      }
      return null;
    },
    escritaSimulada: (url) => {
      if (/\/rest\/v1\/(mencoes|audit_log|op_acompanhamentos|rastro_alteracoes)/.test(url)) return { status: 201, body: [] };
      return null;
    },
  });
  const colunas = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-dq-col')].map(c => [c.getAttribute('data-coluna'), [...c.querySelectorAll('.acn-dq-card')].map(x => x.getAttribute('data-demanda'))])));
  const chip = (comeco) => page.evaluate((c) => { const b = [...document.querySelectorAll('.acn-filtros button, .acn-dsv .acn-vn-visao button')].find(x => x.innerText.replace(/\s+/g, ' ').trim().startsWith(c)); if (!b) throw new Error('chip não achado: ' + c); b.click(); }, comeco);
  const arrastar = (id, coluna) => page.evaluate((i, col) => {
    const dt = new DataTransfer();
    document.querySelector(`.acn-dq-card[data-demanda="${i}"]`).dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    const alvo = document.querySelector(`.acn-dq-col[data-coluna="${col}"]`);
    alvo.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    alvo.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
  }, id, coluna);

  try {
    await page.goto(BASE + '#/engenharia', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-dq-card', { timeout: 40000 });
    await espera(600);

    // ── 1. as colunas ──
    const c = await colunas();
    const ids = (...ns) => JSON.stringify(ns.map(uuid));
    confere('o quadro abre por padrão e o endereço não ganha chave de visão', !/visao=/.test(await page.evaluate(() => location.hash)));
    confere('colunas em ordem: A definir, 8 etapas, PCP, Concluídas, Canceladas',
      JSON.stringify(Object.keys(c)) === JSON.stringify(['a_definir', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'pcp', 'concluida', 'cancelada']), JSON.stringify(Object.keys(c)));
    confere('A definir tem a demanda sem tipo', JSON.stringify(c.a_definir) === ids(1), JSON.stringify(c.a_definir));
    confere('Concepção tem só a nova; a pausada (1 etapa feita) fica na Criação: a pausa é selo, não coluna', JSON.stringify(c.e1) === ids(2) && JSON.stringify(c.e2) === ids(11), JSON.stringify({ e1: c.e1, e2: c.e2 }));
    confere('Desenvolvimento tem as duas da etapa 3, a atrasada primeiro (vermelho antes)', JSON.stringify(c.e3) === ids(3, 4), JSON.stringify(c.e3));
    confere('Validação (etapa 5) tem a parada', JSON.stringify(c.e5) === ids(5), JSON.stringify(c.e5));
    confere('Entrega (etapa 8) tem a que concluiu 7 etapas', JSON.stringify(c.e8) === ids(6), JSON.stringify(c.e8));
    confere('Pedidos do PCP tem o pedido', JSON.stringify(c.pcp) === ids(7), JSON.stringify(c.pcp));
    confere('Concluídas só tem a recente (a de 80 dias fica de fora)', JSON.stringify(c.concluida) === ids(8), JSON.stringify(c.concluida));
    confere('Canceladas tem a cancelada', JSON.stringify(c.cancelada) === ids(10), JSON.stringify(c.cancelada));
    const cont = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-dq-col')].map(x => [x.getAttribute('data-coluna'), x.querySelector('header em').innerText])));
    confere('o número do cabeçalho de cada coluna é o de cartões', cont.e3 === '2' && cont.e1 === '1' && cont.e2 === '1' && cont.e4 === '0' && cont.a_definir === '1' && cont.concluida === '1', JSON.stringify(cont));
    await page.screenshot({ path: path.join(SAIDA, 'dev_quadro.png') });

    // ── 2. o cartão ──
    const cartao = (id) => page.evaluate((i) => {
      const el = document.querySelector(`.acn-dq-card[data-demanda="${i}"]`);
      return el ? { texto: el.innerText.replace(/\s+/g, ' ').trim(), critico: el.classList.contains('critico'), arrasta: el.getAttribute('draggable') === 'true', prog: el.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') ?? null } : null;
    }, id);
    const c3 = await cartao(uuid(3));
    confere('a atrasada mostra o selo vermelho, a borda crítica, o responsável e o progresso 25%', /Etapa atrasada 4 dias/.test(c3.texto) && c3.critico && /Ana Projetista/.test(c3.texto) && c3.prog === '25', JSON.stringify(c3));
    confere('o cartão traz o cliente e o tipo', /Cliente Três/.test(c3.texto) && /Produto novo/.test(c3.texto), c3.texto);
    const c5 = await cartao(uuid(5));
    confere('a parada diz "Parada há 12 dias" e NÃO é crítica (é âmbar)', /Parada há 12 dias/.test(c5.texto) && !c5.critico, JSON.stringify(c5));
    const c11 = await cartao(uuid(11));
    confere('a pausada leva o selo "Pausada"', /Pausada/.test(c11.texto), c11.texto);
    const c7 = await cartao(uuid(7));
    confere('o pedido do PCP leva a etiqueta e não leva barra de etapas nem arrasta', /Pedido do PCP/.test(c7.texto) && c7.prog === null && !c7.arrasta, JSON.stringify(c7));
    const c8 = await cartao(uuid(8)), c10 = await cartao(uuid(10));
    confere('concluída e cancelada não arrastam; a em andamento arrasta', !c8.arrasta && !c10.arrasta && c3.arrasta, JSON.stringify({ c8, c10 }));
    confere('o cartão do projeto com OP escreve "OP número — título"', /OP A1900\.2612 — Suporte novo sem tipo/.test((await cartao(uuid(1))).texto));

    // ── 3. arrastar nunca grava: abre a janela com a explicação ──
    const g0 = gravacoes.filter(g => !/ver_como_encerrar/.test(g.url)).length;
    await arrastar(uuid(3), 'e5');
    await page.waitForSelector('.acn-dev-jan', { timeout: 15000 });
    await espera(500);
    const j = await page.evaluate(() => ({ hash: location.hash, faixa: document.querySelector('.acn-dev-jan .acn-faixa')?.innerText.replace(/\s+/g, ' ').trim() || '', titulo: document.querySelector('.acn-dev-jan h1')?.innerText || '' }));
    confere('soltar adiante abre a janela da demanda, com endereço próprio', /engenharia\/projeto\//.test(j.hash) && /Barra sinalizadora atrasada/.test(j.titulo), JSON.stringify(j));
    confere('a faixa diz o que falta para chegar em Validação (nunca grava)', /Para chegar em Validação é preciso concluir antes as etapas Desenvolvimento/.test(j.faixa), j.faixa);
    confere('NADA foi gravado ao soltar', gravacoes.filter(g => !/ver_como_encerrar/.test(g.url)).length === g0, JSON.stringify(gravacoes.slice(g0)));
    await page.evaluate(() => [...document.querySelectorAll('.acn-dev-jan .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Fechar').click());
    await espera(500);
    confere('Fechar tira a janela e o endereço volta à aba', !(await page.$('.acn-dev-jan')) && !/projeto\//.test(await page.evaluate(() => location.hash)));
    await arrastar(uuid(4), 'e1');
    await page.waitForSelector('.acn-dev-jan');
    confere('soltar para trás manda para "Voltar etapa"', /Voltar etapa/.test(await page.evaluate(() => document.querySelector('.acn-dev-jan .acn-faixa')?.innerText || '')));
    await page.evaluate(() => [...document.querySelectorAll('.acn-dev-jan .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Fechar').click());
    await espera(400);
    await page.evaluate((i) => document.querySelector(`.acn-dq-card[data-demanda="${i}"]`).click(), uuid(4));
    await page.waitForSelector('.acn-dev-jan');
    confere('clicar no cartão abre a janela SEM faixa de explicação', (await page.evaluate(() => !document.querySelector('.acn-dev-jan .acn-faixa.tom-info'))), 'a faixa de soltar ficou de uma abertura anterior');
    await page.evaluate(() => [...document.querySelectorAll('.acn-dev-jan .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Fechar').click());
    await espera(400);

    // ── 4. a visão Lista no endereço ──
    await chip('Lista');
    await espera(600);
    const l = await page.evaluate(() => ({ hash: location.hash, quadro: !!document.querySelector('.acn-dq'), cartoes: document.querySelectorAll('.acn-dsv .acn-vn-item').length }));
    confere('a Lista vai ao endereço (?visao=lista) e troca o quadro pelos cartões de sempre', /visao=lista/.test(l.hash) && !l.quadro && l.cartoes > 5, JSON.stringify(l));
    await chip('Quadro');
    await espera(500);
    confere('voltar ao Quadro tira a chave do endereço', !/visao=/.test(await page.evaluate(() => location.hash)) && !!(await page.$('.acn-dq')));

    // ── 5. os filtros de situação mexem nas colunas ──
    await chip('Em andamento');
    await espera(500);
    const andamento = Object.keys(await colunas());
    confere('Em andamento esconde Concluídas e Canceladas', !andamento.includes('concluida') && !andamento.includes('cancelada') && andamento.includes('pcp'), JSON.stringify(andamento));
    await chip('Concluídas');
    await espera(500);
    confere('Concluídas mostra só a coluna Concluídas', JSON.stringify(Object.keys(await colunas())) === JSON.stringify(['concluida']));
    await page.evaluate(() => document.querySelector('.acn-dq-tudo input').click());
    await espera(400);
    confere('"Mostrar concluídas há mais de 30 dias" traz a antiga de volta', (await colunas()).concluida.length === 2);
    await chip('Canceladas');
    await espera(500);
    const cc = await colunas();
    confere('Canceladas mostra só a cancelada', JSON.stringify(cc) === JSON.stringify({ cancelada: [uuid(10)] }), JSON.stringify(cc));
    await chip('Todas');
    await espera(400);

    // ── 6. os cartões do painel e a busca valem no quadro ──
    await page.evaluate(() => document.querySelector('[data-alerta="atrasada"]').click());
    await espera(500);
    const so = await colunas();
    confere('o cartão "Atrasadas" do painel filtra o quadro (só a demanda 3)', Object.values(so).flat().length === 1 && so.e3 && so.e3[0] === uuid(3), JSON.stringify(so));
    await page.evaluate(() => document.querySelector('[data-alerta="atrasada"]').click());
    await espera(300);
    await page.type('.acn-dev-busca input', 'defletor');
    await espera(500);
    const bu = await colunas();
    confere('a busca vale no quadro (acha pelo título)', Object.values(bu).flat().length === 1 && bu.e5 && bu.e5[0] === uuid(5), JSON.stringify(bu));
    await page.evaluate(() => { const i = document.querySelector('.acn-dev-busca input'); i.focus(); });
    await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
    await espera(400);

    // ── 7. celular ──
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await espera(800); await page.waitForSelector('.acn-dq-card', { timeout: 30000 }); await espera(500);   // virar celular recarrega a página
    const m = await page.evaluate(() => {
      const q = document.querySelector('.acn-dq-quadro');
      const col = document.querySelector('.acn-dq-col');
      return { paginaLarga: document.documentElement.scrollWidth - document.documentElement.clientWidth, quadroRola: q.scrollWidth > q.clientWidth, colLargura: Math.round(col.getBoundingClientRect().width), tela: window.innerWidth };
    });
    confere('no celular a página não estoura de lado; só o quadro rola', m.paginaLarga <= 2 && m.quadroRola, JSON.stringify(m));
    confere('no celular a coluna cabe quase inteira na tela', m.colLargura <= m.tela && m.colLargura >= 250, JSON.stringify(m));
    await page.screenshot({ path: path.join(SAIDA, 'dev_quadro_celular.png') });
    const vazou = await page.evaluate(() => [...document.querySelectorAll('.acn-dq-card')].filter(c => c.scrollWidth > c.clientWidth + 1).map(c => c.getAttribute('data-demanda')));
    confere('nenhum cartão tem conteúdo que vaza da borda no celular', vazou.length === 0, JSON.stringify(vazou));

    const grav = gravacoes.filter(g => !/ver_como_encerrar/.test(g.url));   // o sistema encerra o 'ver como' ao abrir: é do sistema, não da tela
    confere('nenhuma gravação da tela foi tentada na rodada inteira', grav.length === 0, JSON.stringify(grav.slice(0, 3)));
    const ruins = consoleErros.filter(e => !/Failed to load resource|net::ERR|favicon/i.test(e));
    confere('sem erro de console nem falha de página', ruins.length === 0 && falhasDePagina.length === 0, JSON.stringify({ ruins: ruins.slice(0, 3), falhasDePagina: falhasDePagina.slice(0, 3) }));
  } catch (e) {
    falhas++; console.log('FALHA  exceção no teste: ' + (e && e.stack || e));
    try { await page.screenshot({ path: path.join(SAIDA, 'dev_quadro_erro.png') }); } catch (x) { /* sem foto */ }
  }
  await browser.close();
  console.log(`\n${total - falhas} de ${total} conferências ok` + (falhas ? ` — ${falhas} FALHA(S)` : ''));
  process.exit(falhas ? 1 : 0);
})();
