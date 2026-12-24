// A triagem do PCP por prazo (Onda 1 do PLANO_PCP.md, itens 1.1, 1.2, 1.3 e 1.6, 15/12/2026), com OPs INVENTADAS (SEM_BANCO=1: nenhuma leitura vai ao banco; toda gravação barrada):
// 1) as 8 colunas, a ordem (vencidas primeiro, depois por prazo, sem prazo e pausada no fim), o cliente sob a OP, o tempo no PCP em vermelho, o carro e o "sem chassi" só quando o carro já devia ter chegado;
// 2) "Mais antigas no PCP" e o endereço (#/pcp?ordem=antigas), que sobrevive ao F5;
// 3) os filtros novos (Pedem ação sem a pausada, Pausadas, O que voltou, Envio direto) com a contagem e o endereço;
// 4) a barra "/" leva à busca e o número da OP abre com Enter;
// 5) o motivo da espera pelo menu (PATCH com a conferência da etapa e a linha no histórico) e o "BOM por/em".
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_fila.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const dois = (n) => String(n).padStart(2, '0');
const dia = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };
const ddmm = (k) => `${dia(k).slice(8, 10)}/${dia(k).slice(5, 7)}`;
const carimbo = (k, h = 8) => { const d = new Date(); d.setDate(d.getDate() + k); d.setHours(h, 0, 0, 0); return d.toISOString(); };

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', status_almox: null, status_bom: null, bom_itens: [],
  frete_responsavel: 'CIF', itens_vendidos: [{ nome: 'ITEM DE TESTE', quantidade: 1 }], almox_horas_na_fila: 0, modelo: 'ZZ MODELO', chassi: null, placa: null, pausa_comercial_em: null,
  data_chegada_veiculo: null, veiculo_chegou_em: null, data_entrada: carimbo(-3), data_liberacao_bom: null, data_liberacao_almox: null, data_recebimento_almox: null };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, data_chegada_pcp: carimbo(-3), ...extra });

const OP_VENC = op(11, { data_prevista_entrega: dia(-5), data_chegada_pcp: carimbo(-20), data_chegada_veiculo: dia(-2) });   // vencida, há muito no PCP, carro previsto e não veio
const OP_HOJE = op(12, { data_prevista_entrega: dia(0), data_chegada_pcp: carimbo(-1) });
const OP_LONGE = op(13, { data_prevista_entrega: dia(40), data_chegada_pcp: carimbo(-10), data_chegada_veiculo: dia(12),
  status_bom: 'BOM Liberado', usuario_liberacao_bom: 'ZZ Fulano', data_liberacao_bom: carimbo(-9), bom_liberada_em: carimbo(-1) });   // carro ainda não devia ter chegado
const OP_SEM = op(14, { data_prevista_entrega: null, data_chegada_pcp: carimbo(-30), veiculo_chegou_em: carimbo(-6), chassi: null });
const OP_PAUSA = op(15, { data_prevista_entrega: dia(-30), data_chegada_pcp: carimbo(-40), pausa_comercial_em: carimbo(-2), pausa_comercial_motivo: 'ZZ pausa' });
const OP_DEV = op(16, { data_prevista_entrega: dia(60), data_chegada_pcp: carimbo(-4), status_geral: 'Devolvida PCP' });
const OP_ENVIO = op(17, { data_prevista_entrega: dia(20), tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material' });
const TODAS = [OP_HOJE, OP_SEM, OP_LONGE, OP_PAUSA, OP_DEV, OP_ENVIO, OP_VENC];   // fora de ordem de propósito

const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/status_geral=in\./.test(url) && /select=\*/.test(url) && !/pausa_comercial_em=not/.test(url)) return { body: TODAS };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;   // 15/12/2026 (Onda 1.4): sem marcas o PCP lê a fila inteira, como antes
  if (/\/rest\/v1\/op_devolucoes\?/.test(url)) return { body: [{ opl_id: OP_DEV.id, opl: OP_DEV.opl, origem: 'Almoxarifado', destino: 'pcp', categoria: 'bom_errada', motivo: 'ZZ falta o conector', criado_em: carimbo(-1), criado_por_nome: 'ZZ' }] };
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};

const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].map(tr => (tr.querySelector('td')?.innerText || '').split('\n')[0].trim()));
const colunas = (page) => page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem thead th')].map(th => th.innerText.trim().toUpperCase()));
const textoDaLinha = (page, numero) => page.evaluate((n) => ([...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find(tr => tr.querySelector('td')?.innerText.split('\n')[0].trim() === n)?.innerText || ''), numero);
const classeDoTempo = (page, numero) => page.evaluate((n) => {
  const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find(x => x.querySelector('td')?.innerText.split('\n')[0].trim() === n);
  return tr?.querySelector('[data-teste="no-pcp"] span')?.className || '';
}, numero);
const clicarChip = (page, rotulo) => page.evaluate((r) => {
  const b = [...document.querySelectorAll('#pcp-bloco-triagem .acn-filtros button, #pcp-bloco-triagem .acn-filtros [role="button"]')].find(x => x.innerText.trim().startsWith(r));
  if (!b) return false; b.click(); return true;
}, rotulo);
const chips = (page) => page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem .acn-filtros button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));

const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: [{ id: OP_HOJE.id }] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

async function abrirNoPcp(sufixo) {
  const amb = await abrir({ simular, escritaSimulada, largura: 1600 });
  await amb.page.goto(BASE + '#/pcp' + (sufixo || ''), { waitUntil: 'domcontentloaded' });
  await esperarSistema(amb.page);
  await amb.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 });
  await espera(800);
  return amb;
}

(async () => {
  console.log('\n1) colunas, ordem por prazo, tempo no PCP e carro');
  {
    const { browser, page, gravacoes, falhasDePagina } = await abrirNoPcp('');
    confere('as 8 colunas', JSON.stringify(await colunas(page)) === JSON.stringify(['OP / CLIENTE', 'VEÍCULO', 'QTD', 'TIPO PROJETO', 'SITUAÇÃO', 'PRAZO', 'NO PCP', 'AÇÕES']), await colunas(page));
    const l = await linhas(page);
    confere('vencida, hoje, envio (20 d), longe, devolvida, sem prazo e a pausada no fim', JSON.stringify(l) === JSON.stringify([OP_VENC.opl, OP_HOJE.opl, OP_ENVIO.opl, OP_LONGE.opl, OP_DEV.opl, OP_SEM.opl, OP_PAUSA.opl]), l);
    const venc = await textoDaLinha(page, OP_VENC.opl);
    confere('o cliente sob a OP', /ZZ Cliente 11/.test(venc), venc);
    confere('prazo vencido com o selo vermelho "atrasada"', /atrasada 5 dias/.test(venc), venc);
    confere('o carro previsto e que não veio', venc.includes(`Carro previsto para ${ddmm(-2)} e não chegou`), venc);
    confere('tempo no PCP alto em vermelho', /dias úteis/.test(venc) && (await classeDoTempo(page, OP_VENC.opl)).includes('acn-txt-erro'), await classeDoTempo(page, OP_VENC.opl));
    confere('o carro já devia ter chegado: cobra chassi e placa', /sem chassi/.test(venc) && /sem placa/.test(venc), venc);
    const longe = await textoDaLinha(page, OP_LONGE.opl);
    confere('o carro só chega em 12 dias: não cobra chassi nem placa', !/sem chassi|sem placa/.test(longe) && longe.includes(`Carro chega em ${ddmm(12)}`), longe);
    const sem = await textoDaLinha(page, OP_SEM.opl);
    confere('sem prazo dito na linha, e o carro que chegou', /sem prazo/.test(sem) && sem.includes(`Carro chegou em ${ddmm(-6)}`) && /sem chassi/.test(sem), sem);
    const dev = await textoDaLinha(page, OP_DEV.opl);
    confere('a devolvida mostra o "Devolvida 1×" e o motivo na Situação', /Devolvida 1/.test(dev) && /falta o conector/.test(dev), dev);
    confere('nada de "Pendente" de kit nem "BOM OK" sobrando', !/\bPendente\b/.test(dev) && !/BOM OK/.test(dev), dev);
    await page.screenshot({ path: path.join(FOTOS, 'pcp_fila_1.png'), fullPage: false });
    confere('nada gravado além da rotina do login', gravacoes.filter(g => !/ver_como_encerrar/.test(g.url)).length === 0, gravacoes.map(g => g.url));
    confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);

    console.log('\n2) mais antigas no PCP, no endereço e depois do F5');
    confere('o chip de ordem existe', await clicarChip(page, 'Mais antigas no PCP'), await chips(page));
    await espera(600);
    const a = await linhas(page);
    confere('a ordem passa a ser por tempo no PCP (a pausada continua no fim)', a[0] === OP_SEM.opl && a[1] === OP_VENC.opl && a[a.length - 1] === OP_PAUSA.opl, a);
    confere('o endereço leva a ordem', /ordem=antigas/.test(page.url()), page.url());
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 });
    await espera(800);
    confere('depois do F5 a ordem continua', (await linhas(page))[0] === OP_SEM.opl, await linhas(page));

    console.log('\n3) os filtros');
    await clicarChip(page, 'Por prazo');
    const rotulos = await chips(page);
    confere('os filtros novos aparecem com contagem', ['Pedem ação', 'O que voltou', 'Pausadas', 'Envio direto'].every(r => rotulos.some(x => x.startsWith(r))), rotulos);
    confere('"Pedem ação" conta 5: a pausada e a "Devolvida PCP" (sem botão do PCP na linha) ficam de fora', rotulos.some(x => /^Pedem ação\s*5$/.test(x)), rotulos);
    await clicarChip(page, 'Pausadas'); await espera(400);
    confere('"Pausadas" mostra só a pausada', JSON.stringify(await linhas(page)) === JSON.stringify([OP_PAUSA.opl]), await linhas(page));
    confere('o endereço leva o filtro', /fila=pausadas/.test(page.url()), page.url());
    await clicarChip(page, 'O que voltou'); await espera(400);
    confere('"O que voltou" mostra só a que voltou', JSON.stringify(await linhas(page)) === JSON.stringify([OP_DEV.opl]), await linhas(page));
    await clicarChip(page, 'Envio direto'); await espera(400);
    confere('"Envio direto" mostra só o envio', JSON.stringify(await linhas(page)) === JSON.stringify([OP_ENVIO.opl]), await linhas(page));
    await clicarChip(page, 'Pedem ação'); await espera(400);
    confere('"Pedem ação" não traz a pausada', !(await linhas(page)).includes(OP_PAUSA.opl) && (await linhas(page)).length > 0, await linhas(page));
    await clicarChip(page, 'Todas'); await espera(400);
    confere('"Todas" tira o filtro do endereço', !/fila=/.test(page.url()), page.url());

    console.log('\n4) a barra "/" e o número da OP pelo teclado');
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('/');
    confere('a barra leva o cursor à busca', await page.evaluate(() => document.activeElement?.matches('input[data-busca-fila]')), await page.evaluate(() => document.activeElement?.outerHTML?.slice(0, 80)));
    await page.evaluate(() => document.activeElement?.blur());
    const focou = await page.evaluate(() => { const s = document.querySelector('#pcp-bloco-triagem tbody .acn-ats-link'); if (!s) return false; s.focus(); return document.activeElement === s; });
    confere('o número da OP recebe o foco', focou);
    await page.keyboard.press('Enter');
    await espera(1500);
    confere('Enter abre a janela da OP', /#\/op\//.test(page.url()) || await page.evaluate(() => !!document.querySelector('.modal-overlay')), page.url());
    await browser.close();
  }
  console.log('\n5) o motivo da espera e o "BOM por/em"');
  {
    const { browser, page, gravacoes, falhasDePagina } = await abrirNoPcp('');
    const longe = await textoDaLinha(page, OP_LONGE.opl);
    confere('"BOM por/em" com quem e a última liberação', longe.includes(`BOM por ZZ Fulano em ${ddmm(-1)}`), longe);
    const abriu = await page.evaluate((n) => {
      const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find(x => x.querySelector('td')?.innerText.split('\n')[0].trim() === n);
      const b = tr?.querySelector('[aria-label="Mais ações da OP"]'); if (!b) return false; b.click(); return true;
    }, OP_HOJE.opl);
    await espera(400);
    const escolheu = await page.evaluate(() => { const i = [...document.querySelectorAll('[role="menu"] button, [role="menuitem"]')].find(x => x.innerText.trim() === 'Motivo da espera'); if (!i) return false; i.click(); return true; });
    confere('o menu da linha tem "Motivo da espera"', abriu && escolheu);
    await page.waitForSelector('#pcp-motivo', { timeout: 8000 });
    await page.select('#pcp-motivo', 'comercial');
    await page.type('#pcp-motivo-obs', 'ZZ sem retorno');
    await page.evaluate(() => [...document.querySelectorAll('.modal-box button')].find(b => b.innerText.trim() === 'Salvar motivo').click());
    await espera(1500);
    const patch = gravacoes.find(g => g.metodo === 'PATCH' && /\/oples\?/.test(g.url));
    confere('grava o motivo só se a OP ainda está na etapa da tela', !!patch && /status_geral=eq\.Em Espera PCP/.test(patch.url) && patch.url.includes(OP_HOJE.id), patch && patch.url);
    confere('o corpo leva o motivo e o detalhe', !!patch && JSON.parse(patch.corpo).pcp_motivo_espera === 'comercial' && JSON.parse(patch.corpo).pcp_motivo_obs === 'ZZ sem retorno', patch && patch.corpo);
    const hist = gravacoes.find(g => g.metodo === 'POST' && /logs_movimentacao_opl/.test(g.url));
    confere('e a escolha vai ao histórico da OP', !!hist && /Aguardando o Comercial responder: ZZ sem retorno/.test(hist.corpo), hist && hist.corpo);
    confere('a janela fecha', await page.evaluate(() => !document.querySelector('#pcp-motivo')));
    confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
    await browser.close();
  }
  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
