// Teste no navegador dos SERIAIS NAS JANELAS (16/12/2026). Decidido com o usuário: o serial do Almoxarifado aparece quando se ABRE algo (janela da OP, do frete,
// da retirada, liberar ao Fiscal, configurar no PCP, iniciar a produção, confirmar a entrega) e NUNCA na linha de uma lista nem no cartão do kanban.
// Dados INVENTADOS e toda gravação bloqueada; com SEM_BANCO=1 (padrão aqui) o que o teste não inventa volta vazio e o banco real não é lido.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_seriais.cjs
process.env.SEM_BANCO = process.env.SEM_BANCO ?? '1';
const path = require('path');
const fs = require('fs');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
fs.mkdirSync(SAIDA, { recursive: true });
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const agora = new Date().toISOString();
const SERIAIS_LONGOS = 'RÁDIO HT: SN001, SN002, SN003, SN004, SN005\nAMPLIFICADOR: AA:BB:CC:01\nSIRENE: X9';
const opDe = (n, extra) => ({
  id: uuid(n), opl: 'A' + (9000 + n) + '.2612', opl_norm: ('a' + (9000 + n) + '.2612'), cliente_nome: 'Cliente Inventado ' + n, modelo: 'Toro', tipo_projeto: 'Adaptação', fluxo_entrega: 'envio_material',
  quantidade: 2, data_entrada: '2026-12-01', data_prevista_entrega: null, itens_vendidos: [], bom_itens: [], envio_partes: null, faturamento_empresa: 'ACN', seriais_equipamentos: null, numero_nf: null, ...extra,
});
const OPS = [
  opDe(1, { status_geral: 'Aguardando Cotacao Frete', seriais_equipamentos: SERIAIS_LONGOS }),
  opDe(2, { status_geral: 'Em Espera PCP', fluxo_entrega: 'adaptacao_matriz', seriais_equipamentos: 'RÁDIO: 777' }),
  opDe(3, { status_geral: 'Faturado e Disponivel para Entrega', numero_nf: '123', seriais_equipamentos: 'RÁDIO: 888' }),
  opDe(4, { status_geral: 'Aguardando Liberacao Comercial', fluxo_entrega: 'adaptacao_matriz', seriais_equipamentos: 'CONTROLE: 999' }),
  opDe(5, { status_geral: 'Aguardando Cotacao Frete', seriais_equipamentos: 'RÁDIO: SERIAL-DA-OP-INTEIRA' }),
  opDe(6, { status_geral: 'Aguardando Inicio Producao', fluxo_entrega: 'adaptacao_matriz', seriais_equipamentos: 'RÁDIO: PRODUCAO-555' }),
];
const frete = (n, extra) => ({
  id: uuid(100 + n), direcao: 'outbound', status: 'Cotação', descricao: 'Frete inventado ' + n, origem: 'Palhoça/SC', destino: 'São Paulo/SP', data_prevista: null, data_coleta: null, data_entrega: null,
  transportadora: null, valor_frete: null, valor_nota: null, vencedora_id: null, observacoes: null, grupo_envio_id: null, vinculo_tipo: 'op_os', vinculo_id: uuid(n), vinculo_desc: 'OP A' + (9000 + n) + '.2612',
  quantidade_volumes: 2, peso_total: 12.5, medida_altura: 30, medida_largura: 40, medida_comprimento: 50, criado_em: agora, criado_por_nome: 'ZZTESTE', ...extra,
});
const FRETES = [frete(1, {}), frete(5, { status: 'Em Trânsito', transportadora: 'Alfa Cargas', data_coleta: agora, descricao: 'Remessa 2 inventada' })];
const REMESSAS = [{ id: uuid(501), opl_id: uuid(5), frete_id: uuid(105), cancelada: false, numero: 2, itens: [{ produto: 'RÁDIO', serial: 'REMESSA-2-ABC' }] }];
const RETIRADAS = [
  { id: uuid(601), opl_id: uuid(3), opl: 'A9003.2612', frete_id: null, remessa_id: null, combinada_para: agora, quem_retira: 'Cliente', volumes_embalados: 1, retirada_em: null, retirou_nome: null, criado_em: agora, criado_por: 'x', atualizado_em: agora, atualizado_por: null },
];

const lista = (url, coluna) => { const m = new RegExp('[?&]' + coluna + '=in\\.\\(([^)]*)\\)').exec(url); return m ? m[1].split(',').map(s => s.replace(/"/g, '')) : null; };
const um = (url, coluna) => { const m = new RegExp('[?&]' + coluna + '=eq\\.([^&]*)').exec(url); return m ? m[1] : null; };
let falharRemessa = false;

function oples(url, r) {
  let l = OPS.slice();
  const ids = lista(url, 'id'); if (ids) l = l.filter(o => ids.includes(o.id));
  const id = um(url, 'id'); if (id) l = l.filter(o => o.id === id);
  const st = lista(url, 'status_geral'); if (st) l = l.filter(o => st.includes(o.status_geral));
  const eqSt = um(url, 'status_geral'); if (eqSt) l = l.filter(o => o.status_geral === eqSt);
  if (/pgrst\.object/.test(String(r.headers().accept || ''))) return { body: l[0] ?? null };
  return { body: l };
}

(async () => {
  const { browser, page, gravacoes, falhasDePagina } = await abrir({
    largura: 1600, altura: 950,
    simular: (url, r) => {
      if (/\/rest\/v1\/oples\?/.test(url)) return oples(url, r);
      if (/\/rest\/v1\/pcp_fretes\?/.test(url)) { const id = um(url, 'id'); return { body: id ? FRETES.filter(f => f.id === id)[0] ?? null : FRETES }; }
      if (/\/rest\/v1\/op_remessas\?/.test(url)) {
        if (falharRemessa) return { status: 500, body: { message: 'falha inventada' } };
        const f = um(url, 'frete_id'); if (f) return { body: REMESSAS.filter(x => x.frete_id === f) };
        const id = um(url, 'id'); if (id) return { body: REMESSAS.filter(x => x.id === id) };
        return { body: REMESSAS };
      }
      if (/\/rest\/v1\/op_retiradas\?/.test(url)) return { body: RETIRADAS };
      return null;
    },
  });

  const textoDe = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()), sel);
  const CHIPS = '[data-teste="seriais-da-op"]';
  let cena = 0;
  // recarrega de verdade: trocar só o que vem depois do # deixaria a janela da cena anterior aberta por cima
  const ir = async (hash) => { await page.goto(BASE + '?cena=' + (++cena) + '#' + hash, { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500); };
  const clicar = (rotulo, escopo = 'body') => page.evaluate((t, e) => {
    const b = [...document.querySelectorAll(e + ' button, ' + e + ' [role="menuitem"]')].find(x => x.innerText.replace(/\s+/g, ' ').trim().toUpperCase() === t.toUpperCase());
    if (!b) return false; b.click(); return true;
  }, rotulo, escopo);
  const semChips = async (tela) => { const l = await textoDe(CHIPS); confere(`${tela}: nenhum serial nas linhas nem nos cartões`, l.length === 0, JSON.stringify(l)); };

  try {
    // ── 1. Logística: quadro, lista e a janela do frete ──
    await ir('/logistica/fretes');
    await page.waitForSelector('.acn-fre-quadro', { timeout: 40000 });
    await espera(1000);
    await semChips('quadro de fretes');
    await page.screenshot({ path: path.join(SAIDA, 'seriais_fretes_quadro.png') });
    await page.evaluate((id) => document.querySelector(`.acn-fre-card[data-frete="${id}"] .acn-fre-card-titulo`).click(), uuid(101));
    await page.waitForSelector('.acn-fre-jan ' + CHIPS, { timeout: 15000 });
    const j1 = (await textoDe('.acn-fre-jan ' + CHIPS))[0] || '';
    confere('a janela do frete (onde se cota) traz todos os seriais da OP', /Seriais dos equipamentos/.test(j1) && j1.includes('SN005') && j1.includes('X9'), j1);
    await page.screenshot({ path: path.join(SAIDA, 'seriais_frete_janela.png') });
    await ir('/logistica/fretes?visao=tabela');
    await page.waitForSelector('.acn-fre-lista', { timeout: 40000 });
    await semChips('lista de fretes');
    await page.evaluate((id) => document.querySelector(`.acn-fre-lista tr[data-frete="${id}"] button`).click(), uuid(105));
    await page.waitForSelector('.acn-fre-jan ' + CHIPS, { timeout: 15000 });
    const j5 = (await textoDe('.acn-fre-jan ' + CHIPS))[0] || '';
    confere('o frete de uma remessa mostra SÓ os da remessa', /desta remessa/.test(j5) && j5.includes('REMESSA-2-ABC') && !j5.includes('SERIAL-DA-OP-INTEIRA'), j5);

    // ── 2. Retiradas: a linha não mostra; a janela de registrar mostra ──
    await ir('/logistica/fretes?visao=retiradas');
    await page.waitForSelector('[data-teste="retiradas"]', { timeout: 40000 });
    await espera(800);
    await semChips('visão Retiradas');
    confere('achei o botão "Carga retirada" da linha', await clicar('Carga retirada', '[data-teste="retiradas"]'));
    await page.waitForSelector('[data-teste="janela-registrar-retirada"] ' + CHIPS, { timeout: 15000 });
    const jr = (await textoDe('[data-teste="janela-registrar-retirada"] ' + CHIPS))[0] || '';
    confere('a janela de registrar a carga retirada traz os seriais para conferir', jr.includes('888') && /confira o que sai/.test(jr), jr);
    await page.screenshot({ path: path.join(SAIDA, 'seriais_retirada_janela.png') });

    // ── 3. remessa que não se consegue ler: não mostra os da OP como se fossem da carga ──
    falharRemessa = true;
    await ir('/logistica/fretes');
    await page.waitForSelector('.acn-fre-quadro', { timeout: 40000 });
    await page.evaluate((id) => document.querySelector(`.acn-fre-card[data-frete="${id}"] .acn-fre-card-titulo`).click(), uuid(105));
    await page.waitForSelector('.acn-fre-jan', { timeout: 15000 });
    await espera(1500);
    const falha = await page.evaluate(() => document.querySelector('.acn-fre-jan').innerText.replace(/\s+/g, ' '));
    confere('falha ao ler a remessa: faixa vermelha e nenhum serial da OP inteira', /Não foi possível ler os seriais/.test(falha) && !falha.includes('SERIAL-DA-OP-INTEIRA'), falha.slice(0, 300));
    falharRemessa = false;

    // ── 4. a janela da OP ──
    await ir('/op/' + uuid(4));
    await page.waitForSelector('.acn-opl ' + CHIPS, { timeout: 40000 });
    const naOp = await textoDe('.acn-jop-situacao ' + CHIPS);
    confere('a janela da OP mostra os seriais no alto', naOp.length === 1 && naOp[0].includes('999'), JSON.stringify(naOp));
    await page.screenshot({ path: path.join(SAIDA, 'seriais_op_janela.png') });

    // ── 5. PCP: a triagem não mostra; Configurar OP mostra ──
    await ir('/pcp');
    await espera(1500);
    await semChips('triagem do PCP');
    await page.screenshot({ path: path.join(SAIDA, 'seriais_pcp.png') });
    confere('achei o botão CONFIGURAR', await clicar('Configurar'));
    await page.waitForSelector('[aria-label="Configurar OP"] ' + CHIPS, { timeout: 20000 });
    const cfg = (await textoDe('[aria-label="Configurar OP"] ' + CHIPS))[0] || '';
    confere('a janela Configurar OP do PCP mostra os seriais', cfg.includes('777'), cfg);

    // ── 6. Adaptação: a linha não mostra; Iniciar produção mostra ──
    await ir('/producao');
    await espera(2000);
    await semChips('fila da Adaptação');
    confere('achei o botão Iniciar', await clicar('Iniciar'));
    await page.waitForSelector('[aria-label="Iniciar produção"] ' + CHIPS, { timeout: 20000 });
    const ini = (await textoDe('[aria-label="Iniciar produção"] ' + CHIPS))[0] || '';
    confere('a janela Iniciar produção mostra os seriais', ini.includes('PRODUCAO-555'), ini);

    // ── 7. Comercial: a lista não mostra; Liberar ao Fiscal (OP aberta na conferência) mostra ──
    await ir('/crm/opls?ver=tabela');
    await espera(2000);
    await semChips('lista "OPs em aberto" do Comercial');
    await page.screenshot({ path: path.join(SAIDA, 'seriais_comercial.png') });
    confere('achei o botão Liberar Fiscal', await clicar('Liberar Fiscal'));
    await page.waitForSelector('[data-teste="lfi-op"] ' + CHIPS, { timeout: 30000 });
    const lfi = await textoDe('[data-teste="lfi-op"] .acn-lfi-corpo ' + CHIPS);
    confere('a conferência de Liberar ao Fiscal mostra os seriais dentro da OP aberta', lfi.some(t => t.includes('999')), JSON.stringify(lfi));
    await page.screenshot({ path: path.join(SAIDA, 'seriais_liberar_fiscal.png') });

    // ── 8. Fiscal: confirmar a entrega ──
    await ir('/fiscal');
    await espera(2500);
    confere('achei o botão Confirmar entrega', await clicar('Confirmar entrega'));
    await page.waitForSelector('.modal-box ' + CHIPS, { timeout: 15000 });
    const ent = (await textoDe('.modal-box ' + CHIPS))[0] || '';
    confere('a janela Confirmar entrega mostra os seriais', ent.includes('888'), ent);
    await page.screenshot({ path: path.join(SAIDA, 'seriais_entrega.png') });

    // ── 9. celular: a janela da OP não estoura a largura ──
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await ir('/op/' + uuid(1));
    await page.waitForSelector('.acn-opl ' + CHIPS, { timeout: 40000 });
    const cel = await page.evaluate(() => [...document.querySelectorAll('.acn-opl [data-teste="seriais-da-op"]')].map(e => Math.round(e.getBoundingClientRect().right)));
    confere('no celular o quadro dos seriais cabe na tela', cel.length > 0 && cel.every(x => x <= 390), JSON.stringify(cel));
    await page.screenshot({ path: path.join(SAIDA, 'seriais_celular.png') });

    confere('nenhuma falha de página (erro de JavaScript)', falhasDePagina.length === 0, falhasDePagina.join(' | '));
    confere('nada foi gravado no banco', gravacoes.filter(g => /\/rest\/v1\/(oples|pcp_fretes|op_remessas|op_retiradas)/.test(g.url)).length === 0, gravacoes.map(g => g.metodo + ' ' + g.url.split('/rest/v1/')[1]).join(' | '));
  } catch (e) {
    falhas++; console.log('FALHA  o teste parou: ' + e.stack);
    await page.screenshot({ path: path.join(SAIDA, 'seriais_falha.png') });
  } finally {
    await browser.close();
  }
  console.log(`\n${total} conferências, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
