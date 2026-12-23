// "O que voltou" na triagem do PCP (item 4.4 do PLANO_PCP.md, 23/12/2026), com OPs INVENTADAS (SEM_BANCO=1: nenhuma leitura vai ao banco; toda gravação barrada):
// 1) o chip "O que voltou" (no lugar do antigo "Devolvidas") conta e mostra só o que voltou: devolvida, "o carro não chegou", falta, pendência, kit reaberto e o Almoxarifado esperando o PCP;
// 2) cada linha diz o que é, o motivo escrito e há quanto tempo voltou, e a observação do Almoxarifado não aparece duas vezes; a observação solta (que não é de nenhuma marca) continua aparecendo;
// 3) o endereço leva o filtro (#/pcp?fila=voltou), e o endereço do chip antigo (fila=devolvidas) abre a triagem inteira;
// 4) no celular e no tablet o que voltou cabe na tela.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_voltou.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const dois = (n) => String(n).padStart(2, '0');
const dia = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };
const carimbo = (k, h = 8) => { const d = new Date(); d.setDate(d.getDate() + k); d.setHours(h, 0, 0, 0); return d.toISOString(); };

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', status_almox: null, status_bom: null, bom_itens: [],
  frete_responsavel: 'CIF', itens_vendidos: [{ nome: 'ITEM DE TESTE', quantidade: 1 }], almox_horas_na_fila: 0, modelo: 'ZZ MODELO', chassi: null, placa: null, pausa_comercial_em: null,
  data_chegada_veiculo: null, veiculo_chegou_em: null, data_entrada: carimbo(-12), data_liberacao_bom: null, data_liberacao_almox: null, data_recebimento_almox: null, data_kiting: null, obs_almox: null,
  almox_motivo_espera: null, almox_motivo_obs: null };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, data_chegada_pcp: carimbo(-12), data_prevista_entrega: dia(10 + n), ...extra });

const OP_DEVOLVIDA = op(31, { status_geral: 'Devolvida PCP' });
const OP_CARRO = op(32, { status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK', status_bom: 'BOM Liberado' });
const OP_FALTA = op(33, { status_geral: 'Aguardando Almox', status_almox: 'Falta de Material', obs_almox: 'ZZ faltam 5 m de cabo', data_kiting: carimbo(-3), status_bom: 'BOM Liberado' });
const OP_PENDENCIA = op(34, { status_geral: 'Aguardando Almox', status_almox: 'Liberado com Pendencia', obs_almox: 'ZZ falta o conector', data_kiting: carimbo(-1), status_bom: 'BOM Liberado' });
const OP_REABERTA = op(35, { status_geral: 'Aguardando Almox', status_almox: null, obs_almox: 'Kit reaberto por ZZ Ana: serial trocado', data_kiting: carimbo(-6), status_bom: 'BOM Liberado' });
const OP_ESPERA = op(36, { status_geral: 'Aguardando Almox', almox_motivo_espera: 'pcp', almox_motivo_obs: 'ZZ lista sem o suporte', data_liberacao_almox: carimbo(-8), status_bom: 'BOM Liberado' });
const OP_NORMAL = op(37, {});
const OP_OBS_SOLTA = op(38, { status_geral: 'Aguardando Almox', status_almox: null, obs_almox: 'ZZ recado solto do almoxarife', status_bom: 'BOM Liberado' });
const OP_JA_SEGUIU = op(39, { status_geral: 'Aguardando Almox', status_almox: null, status_bom: 'BOM Liberado' });   // já foi devolvida antes, mas agora está com o Almoxarifado: não conta
const TODAS = [OP_NORMAL, OP_DEVOLVIDA, OP_CARRO, OP_FALTA, OP_PENDENCIA, OP_REABERTA, OP_ESPERA, OP_OBS_SOLTA, OP_JA_SEGUIU];
const QUE_VOLTARAM = [OP_DEVOLVIDA, OP_CARRO, OP_FALTA, OP_PENDENCIA, OP_REABERTA, OP_ESPERA].map((o) => o.opl).sort();

const DEVOLUCOES = [
  { opl_id: OP_DEVOLVIDA.id, opl: OP_DEVOLVIDA.opl, origem: 'Almoxarifado', destino: 'pcp', categoria: 'item_faltando', motivo: 'ZZ falta o suporte na lista', criado_em: carimbo(-4), criado_por_nome: 'ZZ' },
  { opl_id: OP_DEVOLVIDA.id, opl: OP_DEVOLVIDA.opl, origem: 'Almoxarifado', destino: 'pcp', categoria: 'chicote', motivo: 'ZZ chicote 64 errado', criado_em: carimbo(-2), criado_por_nome: 'ZZ' },
  { opl_id: OP_CARRO.id, opl: OP_CARRO.opl, origem: 'Produção', destino: 'pcp', categoria: 'carro_nao_chegou', motivo: 'ZZ o carro nao veio', criado_em: carimbo(-5), criado_por_nome: 'ZZ' },
  { opl_id: OP_JA_SEGUIU.id, opl: OP_JA_SEGUIU.opl, origem: 'Almoxarifado', destino: 'pcp', categoria: 'quantidade', motivo: 'ZZ quantidade antiga', criado_em: carimbo(-9), criado_por_nome: 'ZZ' },
];

const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/status_geral=in\./.test(url) && /select=\*/.test(url) && !/pausa_comercial_em=not/.test(url)) return { body: TODAS };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;   // sem marcas o PCP lê a fila inteira, como antes
  if (/\/rest\/v1\/op_devolucoes\?/.test(url)) return { body: DEVOLUCOES };
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};

const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].map(tr => (tr.querySelector('td')?.innerText || '').split('\n')[0].trim()));
const textoDaLinha = (page, numero) => page.evaluate((n) => ([...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find(tr => tr.querySelector('td')?.innerText.split('\n')[0].trim() === n)?.innerText || '').replace(/\s+/g, ' ').trim(), numero);
const clicarChip = (page, rotulo) => page.evaluate((r) => {
  const b = [...document.querySelectorAll('#pcp-bloco-triagem .acn-filtros button, #pcp-bloco-triagem .acn-filtros [role="button"]')].find(x => x.innerText.trim().startsWith(r));
  if (!b) return false; b.click(); return true;
}, rotulo);
const chips = (page) => page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem .acn-filtros button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
const ocorrencias = (texto, trecho) => texto.split(trecho).length - 1;

async function abrirNoPcp(sufixo, largura = 1600) {
  const amb = await abrir({ simular, largura, toque: largura < 700 });
  await amb.page.goto(BASE + '#/pcp' + (sufixo || ''), { waitUntil: 'domcontentloaded' });
  await esperarSistema(amb.page);
  await amb.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 });
  await espera(800);
  return amb;
}

(async () => {
  console.log('\n1) o chip "O que voltou" e o que ele mostra');
  {
    const { browser, page, gravacoes, falhasDePagina } = await abrirNoPcp('');
    const rotulos = await chips(page);
    confere('o chip antigo "Devolvidas" saiu e "O que voltou" entrou', !rotulos.some(x => x.startsWith('Devolvidas')) && rotulos.some(x => x.startsWith('O que voltou')), rotulos);
    confere('a contagem é de seis OPs', rotulos.some(x => /^O que voltou\s*6$/.test(x)), rotulos);
    await clicarChip(page, 'O que voltou'); await espera(500);
    const l = await linhas(page);
    confere('mostra as seis que voltaram, e só elas (a já seguiu, a normal e a observação solta ficam de fora)', JSON.stringify([...l].sort()) === JSON.stringify(QUE_VOLTARAM), l);
    confere('o endereço leva o filtro', /fila=voltou/.test(page.url()), page.url());

    console.log('\n2) cada linha: o que é, o motivo e há quanto tempo voltou');
    const dev = await textoDaLinha(page, OP_DEVOLVIDA.opl);
    confere('devolvida: "Devolvida 2×", o motivo mais recente e a idade', /Devolvida 2×/.test(dev) && /Chicote: ZZ chicote 64 errado \(Almoxarifado\)/.test(dev) && /voltou há/.test(dev), dev);
    const carro = await textoDaLinha(page, OP_CARRO.opl);
    confere('o carro não chegou (kit pronto): conta, com o motivo e a idade', /Devolvida 1×/.test(carro) && /O carro não chegou: ZZ o carro nao veio/.test(carro) && /voltou há/.test(carro), carro);
    const falta = await textoDaLinha(page, OP_FALTA.opl);
    confere('falta: o selo, o que o almoxarife escreveu uma vez só e a idade', /Falta de material/.test(falta) && ocorrencias(falta, 'ZZ faltam 5 m de cabo') === 1 && /voltou há/.test(falta), falta);
    const pend = await textoDaLinha(page, OP_PENDENCIA.opl);
    confere('pendência: o selo, o motivo uma vez só e a idade', /Liberado com pendência/.test(pend) && ocorrencias(pend, 'ZZ falta o conector') === 1 && /voltou há/.test(pend), pend);
    const reab = await textoDaLinha(page, OP_REABERTA.opl);
    confere('kit reaberto: o selo, quem reabriu e por quê, uma vez só', /Kit reaberto/.test(reab) && ocorrencias(reab, 'Kit reaberto por ZZ Ana: serial trocado') === 1 && /voltou há/.test(reab), reab);
    const aEspera = await textoDaLinha(page, OP_ESPERA.opl);
    confere('o Almoxarifado espera o PCP: o selo, o motivo da espera e a idade', /Almoxarifado espera o PCP/.test(aEspera) && /Aguardando o PCP \(BOM\) — ZZ lista sem o suporte/.test(aEspera) && /voltou há/.test(aEspera), aEspera);
    await page.screenshot({ path: path.join(FOTOS, 'pcp_voltou_1.png'), fullPage: false });

    console.log('\n3) o que não voltou continua como era');
    await clicarChip(page, 'Todas'); await espera(500);
    const solta = await textoDaLinha(page, OP_OBS_SOLTA.opl);
    confere('a observação solta do Almoxarifado continua aparecendo, sem selo de "voltou"', /ZZ recado solto do almoxarife/.test(solta) && !/voltou há/.test(solta), solta);
    const seguiu = await textoDaLinha(page, OP_JA_SEGUIU.opl);
    confere('a OP devolvida que já seguiu mostra só o selo de contagem, sem motivo nem idade', /Devolvida 1×/.test(seguiu) && !/ZZ quantidade antiga/.test(seguiu) && !/voltou há/.test(seguiu), seguiu);
    const normal = await textoDaLinha(page, OP_NORMAL.opl);
    confere('a OP que nada mandou de volta não leva nada', !/voltou há|Devolvida|Falta de material|reaberto/.test(normal), normal);
    confere('nada gravado além da rotina do login', gravacoes.filter(g => !/ver_como_encerrar/.test(g.url)).length === 0, gravacoes.map(g => g.url));
    confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
    await browser.close();
  }

  console.log('\n4) o endereço do chip antigo abre a triagem inteira, e o novo sobrevive ao F5');
  {
    const { browser, page } = await abrirNoPcp('?fila=devolvidas');
    const l = await linhas(page);
    confere('"fila=devolvidas" já não filtra: todas as OPs aparecem', l.length === TODAS.length, l);
    confere('e a barra deixa de levar o valor que não existe', !/fila=devolvidas/.test(page.url()), page.url());
    await browser.close();
  }
  {
    const { browser, page } = await abrirNoPcp('?fila=voltou');
    const l = await linhas(page);
    confere('"fila=voltou" abre já filtrado', JSON.stringify([...l].sort()) === JSON.stringify(QUE_VOLTARAM), l);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 });
    await espera(800);
    confere('depois do F5 o filtro continua', (await linhas(page)).length === QUE_VOLTARAM.length, await linhas(page));
    await browser.close();
  }

  console.log('\n5) o layout: nada passa da borda da tela');
  for (const [nome, largura] of [['celular', 390], ['tablet', 820]]) {
    const { browser, page } = await abrirNoPcp('?fila=voltou', largura);
    const medida = await page.evaluate(() => {
      const janela = window.innerWidth;
      const fora = [...document.querySelectorAll('#pcp-bloco-triagem [data-teste^="voltou-"], #pcp-bloco-triagem [data-teste="devolucao-da-op"]')]
        .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > janela + 1 || r.left < -1); })
        .map(e => e.getAttribute('data-teste'));
      return { janela, fora, rolagemDaPagina: document.documentElement.scrollWidth - janela };
    });
    confere(`${nome} (${largura}px): o que voltou cabe na largura`, medida.fora.length === 0, medida);
    await page.screenshot({ path: path.join(FOTOS, `pcp_voltou_${nome}.png`), fullPage: false });
    await browser.close();
  }

  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
