// Pendências de fabricação e compra no PCP (item 4.5 do PLANO_PCP.md, 23/12/2026), com OPs e pedidos INVENTADOS (SEM_BANCO=1: nenhuma leitura vai ao banco; toda gravação barrada):
// 1) cada pendência diz de quem é a vez ("esperando a compra chegar", "esperando os Chicotes concluírem", "esperando o Almoxarifado receber");
// 2) a compra que não chegou mostra a previsão, e a atrasada fica em vermelho;
// 3) o botão do PCP chama "Liberar pendência para a produção" (e aparece só quando o PCP pode agir);
// 4) no celular e no tablet a linha cabe na tela.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_pendencias.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const dois = (n) => String(n).padStart(2, '0');
const dia = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };
const diaMes = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

const op = (n, extra) => ({ id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, modelo: 'ZZ MODELO', chassi: null, placa: null, status_geral: 'Aguardando Almox', status_almox: null,
  pendencias_kit: {}, quantidade: 1, fluxo_entrega: 'adaptacao_matriz', tipo_projeto: 'Adaptação', itens_vendidos: [{ nome: 'ITEM DE TESTE', quantidade: 1 }], envio_partes: null, ...extra });

// uma pendência por OP
const OP_CHEGOU = op(51);       // a compra chegou (OC recebida): o PCP já pode liberar
const OP_ATRASADA = op(52);     // a compra não chegou e a previsão passou
const OP_FUTURA = op(53);       // a compra não chegou, previsão daqui a cinco dias
const OP_CHICOTES = op(54);     // o setor ainda não concluiu
const OP_SERRALHERIA = op(55);  // o setor concluiu, falta o Almoxarifado receber
const idChicotesPronto = uuid(260);
const OP_PRONTA = op(56, { pendencias_kit: { [idChicotesPronto]: { recebido: { por: 'ZZ Almox', em: new Date().toISOString() } } } });   // o Almoxarifado já recebeu: falta só o PCP
const OPS = [OP_CHEGOU, OP_ATRASADA, OP_FUTURA, OP_CHICOTES, OP_SERRALHERIA, OP_PRONTA];

const compra = (n, opId, extra) => ({ id: uuid(n), vinculo_id: opId, vinculo_tipo: 'op', numero_pedido: 'PC-ZZ' + n, numero_oc: 'OC-ZZ-' + n, descricao_material: 'ZZ material ' + n, status_compra: 'Comprado',
  data_prevista_recebimento: null, data_recebimento_real: null, data_conclusao: null, fornecedor: 'FORNECEDOR ZZ', vencedoras: null, vencedora_id: null, tem_divergencia: false, ...extra });
const COMPRAS = [
  compra(61, OP_CHEGOU.id, { status_compra: 'Recebido', data_recebimento_real: dia(-1), data_conclusao: dia(-1) }),
  compra(62, OP_ATRASADA.id, { data_prevista_recebimento: dia(-3) }),
  compra(63, OP_FUTURA.id, { data_prevista_recebimento: dia(5) }),
];
const demanda = (id, opId, setor, status, extra) => ({ id, opl_id: opId, setor_destino: setor, descricao: `ZZ ${setor} da OP`, status, data_conclusao: null, ...extra });
const DEMANDAS = [
  demanda(uuid(250), OP_CHICOTES.id, 'Chicotes', 'Em andamento'),
  demanda(uuid(251), OP_SERRALHERIA.id, 'Serralheria', 'Concluída', { data_conclusao: dia(-1) }),
  demanda(idChicotesPronto, OP_PRONTA.id, 'Chicotes', 'Concluída', { data_conclusao: dia(-2) }),
];

const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/[?&]id=in\./.test(url)) return { body: OPS };   // as OPs que o índice de pendências citou
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/demandas_setoriais\?/.test(url) && /opl_id=not\.is\.null/.test(url)) return { body: DEMANDAS };
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /vinculo_id=not\.is\.null/.test(url)) return { body: COMPRAS };
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};

const linhaDaOp = (page, numero) => page.evaluate((n) => {
  const bloco = document.querySelector('#pcp-bloco-pendencias');
  const t = [...(bloco?.querySelectorAll('.acn-alm-pend') || [])].find(d => d.querySelector('.acn-alm-pend-titulo')?.innerText.includes(n));
  if (!t) return null;
  return {
    texto: t.innerText.replace(/\s+/g, ' ').trim(),
    botoes: [...t.querySelectorAll('button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()),
    espera: t.querySelector('[data-teste="pnd-espera"]')?.innerText.replace(/\s+/g, ' ').trim() || null,
    quem: t.querySelector('[data-teste="pnd-espera"]')?.getAttribute('data-quem') || null,
    previsao: t.querySelector('[data-teste="pnd-previsao"]')?.innerText.replace(/\s+/g, ' ').trim() || null,
    atrasada: t.querySelector('[data-teste="pnd-previsao"]')?.getAttribute('data-atrasada') || null,
    corDaPrevisao: t.querySelector('[data-teste="pnd-previsao"]') ? getComputedStyle(t.querySelector('[data-teste="pnd-previsao"]')).color : null,
  };
}, numero);

async function abrirNoPcp(largura = 1600) {
  const amb = await abrir({ simular, largura, toque: largura < 700 });
  await amb.page.goto(BASE + '#/pcp/pendencias', { waitUntil: 'domcontentloaded' });
  await esperarSistema(amb.page);
  await amb.page.waitForFunction(() => document.querySelector('#pcp-bloco-pendencias .acn-alm-pend'), { timeout: 30000 });
  await espera(800);
  return amb;
}

(async () => {
  console.log('\n1) de quem é a vez, em cada pendência');
  {
    const { browser, page, gravacoes, falhasDePagina } = await abrirNoPcp();
    const nOps = await page.evaluate(() => document.querySelectorAll('#pcp-bloco-pendencias .acn-alm-pend').length);
    confere('o bloco mostra as seis OPs com pendência', nOps === 6, nOps);

    const chegou = await linhaDaOp(page, OP_CHEGOU.opl);
    confere('compra que chegou: o PCP tem o botão com o nome novo e nenhuma frase de espera', chegou?.botoes.includes('Liberar pendência para a produção') && chegou.espera === null, chegou);
    const atrasada = await linhaDaOp(page, OP_ATRASADA.opl);
    confere('compra atrasada: "esperando a compra chegar" e a previsão com "atrasada"', atrasada?.quem === 'setor' && /esperando a compra chegar/.test(atrasada.espera || '') && atrasada.previsao === `previsão ${diaMes(dia(-3))}, atrasada`, atrasada);
    confere('a previsão atrasada fica em vermelho (não na cor da espera)', atrasada?.atrasada === 'sim' && /^rgb\(/.test(atrasada.corDaPrevisao || '') && atrasada.corDaPrevisao !== (await page.evaluate(() => getComputedStyle(document.querySelector('[data-teste="pnd-espera"]')).color)), atrasada?.corDaPrevisao);
    const futura = await linhaDaOp(page, OP_FUTURA.opl);
    confere('compra no prazo: "previsão dd/mm" sem "atrasada" e sem vermelho', futura?.previsao === `previsão ${diaMes(dia(5))}` && futura.atrasada === null, futura);
    const chicotes = await linhaDaOp(page, OP_CHICOTES.opl);
    confere('Chicotes ainda não concluiu: diz de quem é a vez e não inventa previsão', chicotes?.quem === 'setor' && /esperando os Chicotes concluírem/.test(chicotes.espera || '') && chicotes.previsao === null, chicotes);
    const serr = await linhaDaOp(page, OP_SERRALHERIA.opl);
    confere('Serralheria concluiu: falta o Almoxarifado receber', serr?.quem === 'almoxarifado' && /esperando o Almoxarifado receber/.test(serr.espera || ''), serr);
    const pronta = await linhaDaOp(page, OP_PRONTA.opl);
    confere('o Almoxarifado já recebeu: o PCP tem o botão para liberar', pronta?.botoes.includes('Liberar pendência para a produção') && pronta.espera === null, pronta);

    console.log('\n2) os nomes antigos saíram');
    const todos = await page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-pendencias button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
    confere('nenhum botão do bloco se chama só "Liberar" ou "Recebi"', !todos.some(t => t === 'Liberar' || t === 'Recebi'), todos);
    confere('só há botões "Liberar pendência para a produção" onde o PCP pode agir (duas OPs)', todos.filter(t => t === 'Liberar pendência para a produção').length === 2, todos);
    await page.screenshot({ path: path.join(FOTOS, 'pcp_pendencias_1.png'), fullPage: false });

    console.log('\n3) nada foi gravado');
    confere('nenhuma gravação além da rotina do login', gravacoes.filter(g => !/ver_como_encerrar/.test(g.url)).length === 0, gravacoes.map(g => g.url));
    confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
    await browser.close();
  }

  console.log('\n4) o layout: nada passa da borda da tela');
  for (const [nome, largura] of [['celular', 390], ['tablet', 820]]) {
    const { browser, page } = await abrirNoPcp(largura);
    const medida = await page.evaluate(() => {
      const janela = window.innerWidth;
      const fora = [...document.querySelectorAll('#pcp-bloco-pendencias [data-teste="pnd-espera"], #pcp-bloco-pendencias .acn-pnd-linha, #pcp-bloco-pendencias button')]
        .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > janela + 1 || r.left < -1); })
        .map(e => e.getAttribute('data-teste') || e.className || e.tagName);
      return { janela, fora, rolagemDaPagina: document.documentElement.scrollWidth - janela };
    });
    confere(`${nome} (${largura}px): as pendências cabem na largura`, medida.fora.length === 0, medida);
    await page.screenshot({ path: path.join(FOTOS, `pcp_pendencias_${nome}.png`), fullPage: false });
    await browser.close();
  }

  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
