// Teste no navegador do SERIAL OBRIGATÓRIO nos itens que o PCP marcou (16/12/2026), com OPs INVENTADAS e toda gravação SIMULADA (nada chega ao banco):
//   A. kit: a linha marcada diz "serial obrigatório"; sem o número não fecha; um por unidade; "sem número" só vale com motivo; o motivo vai gravado junto dos seriais
//   B. OP sem item marcado: fecha sem serial nenhum
//   C. kit em lote com item marcado: grade com uma linha por peça de cada unidade
//   D. embalar (envio de material): o rodapé diz que falta o serial dos itens marcados
//   E. a marca não se consegue ler: nada é gravado e a tela diz por quê
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_serial_obrigatorio.cjs   (SO=A,B,C,D,E roda só alguns)
process.env.SEM_BANCO = process.env.SEM_BANCO ?? '1';
const path = require('path');
const fs = require('fs');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const SAIDA = path.join(__dirname, 'saida');
fs.mkdirSync(SAIDA, { recursive: true });
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const SIRENE = { item_id: uuid(821), nome: 'ZZ SIRENE', codigo: 'Z123', unidade: 'un', quantidade: 2 };
const CABO = { item_id: uuid(822), nome: 'ZZ CABO', codigo: 'Z456', unidade: 'm', quantidade: 5 };
const MARCADOS = [SIRENE.item_id];
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', frete_responsavel: 'CIF', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null,
  kit_conferencia: null, seriais_equipamentos: null, seriais_itens: null, pausa_comercial_em: null, veiculo_id: null, almox_motivo_espera: null, almox_motivo_obs: null };
const envio = { fluxo_entrega: 'envio_material', frete_responsavel: 'CIF', destino_logradouro: 'Rua A', destino_numero: '10', destino_bairro: 'Centro', destino_complemento: 'Sala 1', destino_destinatario: 'ZZ Fulano', destino_telefone: '(48) 99999-0000' };
const op = (n, opl, extra) => ({ ...base, id: uuid(970 + n), opl, opl_norm: opl.toLowerCase(), ...extra });
const OP_KIT = op(1, 'A9831.2612', { bom_itens: [SIRENE, CABO] });
const OP_SEM = op(2, 'A9832.2612', { bom_itens: [CABO] });
const LOTE1 = op(3, 'A9833.2612/01', { bom_itens: [{ ...SIRENE, quantidade: 1 }] });
const LOTE2 = op(4, 'A9833.2612/02', { bom_itens: [{ ...SIRENE, quantidade: 1 }] });
const OP_ENVIO = op(5, 'A9834.2612', { ...envio, bom_itens: [{ ...SIRENE, quantidade: 1 }] });
const TODAS = [OP_KIT, OP_SEM, LOTE1, LOTE2, OP_ENVIO];

const estado = { fila: [], falharMarca: false };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  const u = String(url);
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    const alvo = TODAS.find(o => u.includes(`id=eq.${o.id}`));
    if (alvo) {
      if (/select=status_geral(&|$)/.test(u)) return { body: obj ? { status_geral: alvo.status_geral } : [{ status_geral: alvo.status_geral }] };
      return { body: obj ? alvo : [alvo] };
    }
    if (/status_geral=in\./.test(u)) return { body: estado.fila };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(u) && /tem_serial/.test(u)) {
    if (estado.falharMarca) return { status: 500, body: { message: 'falha inventada' } };
    const ids = (/id=in\.\(([^)]*)\)/.exec(u)?.[1] || '').split(',').map(s => s.replace(/"/g, ''));
    return { body: ids.map(id => ({ id, tem_serial: MARCADOS.includes(id), eh_conjunto_instalacao: false })) };
  }
  if (/\/rest\/v1\/(pcp_fretes|op_remessas|op_remessa_complementos|opl_anexos|estoque_movimentos)\?/.test(u)) return { body: [] };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(u)) return { body: { cep: '88701-402', localidade: 'Tubarão', uf: 'SC', city: 'Tubarão', state: 'SC' } };
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: objeto(headers) ? { id: 'x' } : [{ id: 'x' }] };
  if (/\/rest\/v1\/rpc\/estoque_baixar_kit/.test(url)) return { body: { ok: true, movimentados: [], negativos: [], nao_encontrados: [], ignorados: 0, sem_cadastro: 0, ja_estavam_certos: 0 } };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

const clicarNaLinha = (page, opl, texto) => page.evaluate((o, t) => {
  const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o));
  const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, opl, texto);
const clicarEm = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const textoDe = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' | '), sel);
const alertasDaTela = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__alertas') || '[]'));
const limparAlertas = (page) => page.evaluate(() => sessionStorage.removeItem('__alertas'));
const corpo = (g) => { try { return JSON.parse(g.corpo); } catch (e) { return {}; } };
const patchesDaOp = (gravacoes) => gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(decodeURIComponent(g.url)));
const limparEDigitar = async (page, sel, valor) => {
  await page.focus(sel); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  if (valor !== '') await page.type(sel, valor);
};
const abrirAlmox = async (ops, opcoes = {}) => {
  estado.fila = ops;
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada, ...opcoes });
  await t.page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4500);
  return t;
};
const marcarTudo = (page, dentro) => clicarEm(page, dentro, 'marcar tudo');

async function cena(letra, nome, ops, corpoDaCena, opcoes) {
  if (SO && !SO.includes(letra)) return;
  console.log(`${letra}) ${nome}`);
  const t = await abrirAlmox(ops, opcoes);
  try { await corpoDaCena(t); confere('sem erro de JavaScript na página', t.falhasDePagina.length === 0, t.falhasDePagina.join(' | ')); }
  catch (e) { falhas++; console.log('  FALHA a cena parou:', e.message); await t.page.screenshot({ path: path.join(SAIDA, `obrig_${letra}_falha.png`) }); }
  finally { await t.browser.close(); }
}

(async () => {
  await cena('A', 'Kit com item marcado', [OP_KIT], async ({ page, gravacoes }) => {
    confere('abre o KITING 100%', await clicarNaLinha(page, OP_KIT.opl, 'KITING 100%'));
    await page.waitForSelector('.acn-alm-kiting .acn-opit-tabela', { timeout: 20000 }); await espera(1200);
    const rotulos = await page.evaluate(() => [...document.querySelectorAll('.acn-alm-kiting .acn-opit-tabela tbody tr')].map(tr => [tr.innerText.replace(/\s+/g, ' ').slice(0, 12), !!tr.querySelector('.acn-opit-obrig')]));
    confere('só a linha da sirene diz "serial obrigatório"', JSON.stringify(rotulos.map(x => x[1])) === '[true,false]', rotulos);
    await marcarTudo(page, '.acn-alm-kiting'); await espera(300);
    await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KITING'); await espera(1500);
    let al = await alertasDaTela(page);
    confere('sem serial: não fecha e diz o item e quanto falta', al.some(a => /ZZ SIRENE: 0 de 2/.test(a)), al);
    confere('nada gravado na OP', patchesDaOp(gravacoes).length === 0);
    confere('o campo do serial fica vermelho', !!(await page.$('.acn-alm-kiting input[aria-label="Serial de ZZ SIRENE"].falta')));
    await page.screenshot({ path: path.join(SAIDA, 'obrig_A_falta.png') });

    await limparEDigitar(page, '.acn-alm-kiting input[aria-label="Serial de ZZ SIRENE"]', 'SN1');
    await limparAlertas(page); await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KITING'); await espera(1500);
    al = await alertasDaTela(page);
    confere('um serial para duas peças: continua barrado (1 de 2)', al.some(a => /ZZ SIRENE: 1 de 2/.test(a)), al);

    await page.click('.acn-alm-kiting input[aria-label="Sem número de série: ZZ SIRENE"]'); await espera(300);
    await page.type('.acn-alm-kiting input[aria-label="Por que ZZ SIRENE está sem número de série"]', 'abc');
    await limparAlertas(page); await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KITING'); await espera(1500);
    confere('motivo curto não vale', (await alertasDaTela(page)).some(a => /1 de 2/.test(a)) && patchesDaOp(gravacoes).length === 0);

    await limparEDigitar(page, '.acn-alm-kiting input[aria-label="Por que ZZ SIRENE está sem número de série"]', 'etiqueta apagada');
    await page.screenshot({ path: path.join(SAIDA, 'obrig_A_sem_numero.png') });
    await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KITING'); await espera(2500);
    const p = patchesDaOp(gravacoes).map(corpo).find(c => c.status_almox);
    confere('com o motivo escrito o kit fecha', p?.status_almox === 'Kit OK', p);
    confere('os seriais gravados levam o número e o motivo', p?.seriais_equipamentos === 'ZZ SIRENE: SN1 (sem número: etiqueta apagada)', p?.seriais_equipamentos);
    confere('a separação guarda o motivo na linha', p?.kit_conferencia?.linhas?.find(l => l.nome === 'ZZ SIRENE')?.sem_serial === 'etiqueta apagada', p?.kit_conferencia?.linhas);
  });

  await cena('B', 'OP sem item marcado fecha sem serial', [OP_SEM], async ({ page, gravacoes }) => {
    await clicarNaLinha(page, OP_SEM.opl, 'KITING 100%');
    await page.waitForSelector('.acn-alm-kiting .acn-opit-tabela', { timeout: 20000 }); await espera(1000);
    confere('nenhuma linha pede serial', !(await page.$('.acn-alm-kiting .acn-opit-obrig')));
    await marcarTudo(page, '.acn-alm-kiting'); await espera(300);
    await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KITING'); await espera(2500);
    const p = patchesDaOp(gravacoes).map(corpo).find(c => c.status_almox);
    confere('fecha o kit sem nenhum serial', p?.status_almox === 'Kit OK' && !p.seriais_equipamentos, p);
    confere('nenhum aviso de serial', !(await alertasDaTela(page)).some(a => /número de série/.test(a)));
  });

  await cena('C', 'Kit em lote com item marcado', [LOTE1, LOTE2], async ({ page, gravacoes }) => {
    const abriu = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /IMPORTAR SERIAIS EM LOTE/i.test(x.innerText)); if (!b) return false; b.click(); return true; });
    confere('abre o lote', abriu);
    await page.waitForSelector('[aria-label^="Kiting 100% em lote"]', { timeout: 20000 }); await espera(600);
    const linhas = await page.$$eval('[aria-label^="Kiting 100% em lote"] tbody tr', trs => trs.map(tr => tr.innerText.replace(/\s+/g, ' ')));
    confere('a grade tem uma linha por peça de cada unidade', linhas.length === 2, linhas);
    await clicarEm(page, '[aria-label^="Kiting 100% em lote"]', 'Kit 100% nas'); await espera(1200);
    confere('grade vazia não fecha', (await alertasDaTela(page)).some(a => /Faltam produto ou serial em 2/.test(a)) && patchesDaOp(gravacoes).length === 0, await alertasDaTela(page));
    await page.type(`input[aria-label="Serial ${LOTE1.opl} linha 1"]`, 'L1');
    await page.click(`input[aria-label="Sem número de série ${LOTE2.opl} linha 2"]`); await espera(200);
    await page.type(`input[aria-label="Motivo sem número ${LOTE2.opl} linha 2"]`, 'peça antiga');
    await page.screenshot({ path: path.join(SAIDA, 'obrig_C_lote.png') });
    await clicarEm(page, '[aria-label^="Kiting 100% em lote"]', 'Kit 100% nas'); await espera(3000);
    const ps = patchesDaOp(gravacoes).map(corpo).filter(c => c.status_almox);
    confere('cada unidade grava o seu', ps.length === 2 && ps[0].seriais_equipamentos === 'ZZ SIRENE: L1' && ps[1].seriais_equipamentos === 'ZZ SIRENE: sem número — peça antiga', ps.map(p => p.seriais_equipamentos));
    confere('a separação de cada unidade leva o serial na linha do item', ps[0]?.kit_conferencia?.linhas?.[0]?.seriais === 'L1' && ps[1]?.kit_conferencia?.linhas?.[0]?.sem_serial === 'peça antiga', ps.map(p => p.kit_conferencia?.linhas));
  });

  await cena('D', 'Embalar e enviar', [OP_ENVIO], async ({ page }) => {
    await clicarNaLinha(page, OP_ENVIO.opl, 'EMBALAR E ENVIAR');
    await page.waitForSelector('#alm-bloco-separacao .acn-opit-tabela', { timeout: 20000 }); await espera(1200);
    await marcarTudo(page, '#alm-bloco-separacao'); await espera(600);
    let linha = await textoDe(page, '.acn-alm-faltas, [data-teste="faltas-da-embalagem"]');
    if (!linha) linha = await page.evaluate(() => [...document.querySelectorAll('div,p,span')].map(e => e.innerText || '').find(t => /^Falta:/.test(t.trim())) || '');
    confere('o rodapé diz que falta o serial dos itens marcados', /serial dos itens marcados/.test(linha), linha);
    await limparEDigitar(page, '#alm-bloco-separacao input[aria-label="Serial de ZZ SIRENE"]', 'E1'); await espera(600);
    const depois = await page.evaluate(() => [...document.querySelectorAll('div,p,span')].map(e => e.innerText || '').find(t => /^Falta:/.test(t.trim())) || '');
    confere('com o serial, essa falta some', !/serial dos itens marcados/.test(depois), depois);
    await page.screenshot({ path: path.join(SAIDA, 'obrig_D_embalar.png') });
  });

  await cena('E', 'A marca não se consegue ler', [OP_KIT], async ({ page, gravacoes }) => {
    estado.falharMarca = true;
    try {
      await clicarNaLinha(page, OP_KIT.opl, 'KITING 100%');
      await page.waitForSelector('.acn-alm-kiting .acn-opit-tabela', { timeout: 20000 }); await espera(1500);
      confere('a janela avisa em vermelho', /Não foi possível conferir quais itens exigem número de série/.test(await textoDe(page, '.acn-alm-kiting')));
      await marcarTudo(page, '.acn-alm-kiting'); await espera(300);
      await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KITING'); await espera(1500);
      confere('confirmar não grava nada', patchesDaOp(gravacoes).length === 0);
    } finally { estado.falharMarca = false; }
  });

  console.log(`\n${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
