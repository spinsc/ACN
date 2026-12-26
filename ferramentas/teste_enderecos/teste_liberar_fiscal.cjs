// A conferência do "Liberar Fiscal" e o frete cobrado (09/12/2026), com OPs INVENTADAS e toda gravação bloqueada.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_liberar_fiscal.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };

const LIB = 'Aguardando Liberacao Comercial';
const base = { quantidade: 1, status_geral: LIB, data_entrada: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', itens_vendidos: [], numero_nf: null, numero_nf_servico: null, data_emissao_nf: null };
const ENVIO = { ...base, id: 'aaaaaaaa-2222-4000-8000-000000000001', opl: 'A9921.2612', cliente_nome: 'ZZTESTE Cliente Envio', cliente_documento: null, faturamento_empresa: 'ACN',
  tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material', frete_responsavel: 'CIF', somar_frete: true, destino_cidade: 'Palhoça', destino_uf: 'SC', destino_cep: '88130-000' };
const ADAPT = { ...base, id: 'bbbbbbbb-2222-4000-8000-000000000002', opl: 'A9922.2612', cliente_nome: 'ZZTESTE Cliente Adaptação', cliente_documento: '11222333000181', faturamento_empresa: 'DETECH',
  tipo_projeto: 'Sinalização', fluxo_entrega: 'adaptacao_matriz', somar_frete: null };
const OPS = [ENVIO, ADAPT];
const CARIMBO = '2026-12-09T10:00:00+00:00';
const VALORES = [
  { op_id: ENVIO.id, valor_total: 1260, frete_cotado: 200, frete_markup_pct: 30, frete_cobrado: 260, atualizado_em: CARIMBO, valor_mao_de_obra: null, valor_mao_de_obra_serralheria: null },
  { op_id: ADAPT.id, valor_total: 5000, frete_cotado: null, frete_markup_pct: null, frete_cobrado: 0, atualizado_em: CARIMBO, valor_mao_de_obra: 800, valor_mao_de_obra_serralheria: null },
];

const simular = (url) => {
  if (url.includes('/rest/v1/oples_valores')) return { body: VALORES.filter(v => url.includes(v.op_id)) };
  if (url.includes('/rest/v1/pcp_fretes') && url.includes('vinculo_id')) return { body: [{ vinculo_id: ENVIO.id, status: 'Em Trânsito', direcao: 'outbound', transportadora: 'ZZ Transportes' }] };
  if (!url.includes('/rest/v1/oples')) return null;
  const qual = OPS.filter(o => url.includes(o.id) || url.includes(o.opl));
  if (qual.length === 1 && (url.includes('id=eq.') || url.includes('limit=1'))) return { body: url.includes('limit=1') ? qual[0] : [qual[0]] };
  if (qual.length) return { body: qual };
  if (url.includes('not.in')) return { body: OPS };
  return { body: [] };
};
const escritaSimulada = (url, metodo) => {
  if (url.includes('/rpc/op_valores_faturamento_gravar')) return { body: '2026-12-10T12:00:00+00:00' };
  if (url.includes('/rest/v1/oples') && metodo === 'PATCH') return { body: OPS.filter(o => url.includes(o.id)).map(o => ({ id: o.id })) };
  return { status: 201, body: [] };
};

(async () => {
  for (const verValores of [true, false]) {
    const usuario = verValores ? USUARIO_ADMIN : { ...USUARIO_ADMIN, perfil: 'Comercial', ver_valores: false, abas_permitidas: ['crm'] };
    const t = await abrir({ largura: 1400, altura: 950, usuario, simular, escritaSimulada });
    const { page, browser, gravacoes } = t;
    const tag = verValores ? '[com valores]' : '[sem valores]';
    try {
      await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
      await page.waitForFunction(() => document.body.innerText.includes('A9921.2612') && document.body.innerText.includes('A9922.2612'), { timeout: 60000 });
      await espera(1500);
      // 1. o botão Liberar Fiscal da OP de envio abre a conferência, sem gravar nada
      gravacoes.length = 0;
      const clicou = await page.evaluate(() => {
        const linha = [...document.querySelectorAll('tr, .acn-crm-opl-card, .acn-cartao')].find(el => el.innerText.includes('A9921.2612') && [...el.querySelectorAll('button')].some(b => b.innerText.includes('Liberar Fiscal')));
        const b = linha && [...linha.querySelectorAll('button')].find(x => x.innerText.includes('Liberar Fiscal'));
        if (b) b.click(); return !!b;
      });
      confere(clicou, `${tag} a OP aguardando liberação tem o botão Liberar Fiscal`);
      await page.waitForSelector('[data-teste="liberar-fiscal"] [data-teste="lfi-op"]', { timeout: 30000 }); await espera(2500);
      confere(!gravacoes.some(g => g.url.includes('/rest/v1/oples') || g.url.includes('op_valores_faturamento')), `${tag} abrir a janela não grava nada`, gravacoes.map(g => g.url));
      const texto = await page.evaluate(() => document.querySelector('[data-teste="liberar-fiscal"]').innerText.replace(/\s/g, ' '));
      confere(['cliente e nota', 'empresa que fatura', 'frete', 'endereço de entrega', 'dados fiscais do cadastro'].every(p => texto.toLowerCase().includes(p)), `${tag} a janela tem as partes da conferência`);
      confere(texto.includes('Falta corrigir') && texto.includes('o CPF ou CNPJ para a nota'), `${tag} sem CPF/CNPJ diz o que falta`, texto.slice(0, 400));
      confere(texto.includes('ZZ Transportes'), `${tag} mostra o frete de saída da OP`);
      const liberarDesligado = () => page.evaluate(() => document.querySelector('[data-teste="lfi-liberar"]').disabled);
      confere(await liberarDesligado(), `${tag} sem CPF/CNPJ o Liberar fica desligado`);
      if (verValores) {
        const final = await page.evaluate(() => document.querySelector('[data-teste="lfi-final"]').innerText);
        confere(final.replace(/\s/g, ' ').includes('1.260,00'), `${tag} valor final = venda + frete cobrado`, final);
        const linhaTotal = await page.evaluate(() => document.querySelector('[data-teste="lfi-total"]').innerText.replace(/\s/g, ' '));
        confere(linhaTotal.includes('1.000,00') && linhaTotal.includes('260,00'), `${tag} a linha mostra a composição`, linhaTotal);
        confere(texto.includes('R$ 200,00') && texto.includes('+ 30%'), `${tag} mostra o frete cotado e o percentual`);
      } else {
        confere(!texto.includes('R$') && !(await page.$('[data-teste="lfi-valores"]')), `${tag} quem não vê valores não vê dinheiro`, texto.match(/R\$[^\n]*/g));
      }
      await page.screenshot({ path: path.join(FOTOS, `liberar-fiscal-1${verValores ? '' : '-sem-valores'}.png`) });

      // 2. completar o CPF e (com valores) corrigir a venda
      const campoCpf = await page.evaluateHandle(() => [...document.querySelectorAll('[data-teste="liberar-fiscal"] label')].find(l => l.innerText.toLowerCase().startsWith('cpf/cnpj do cliente')).querySelector('input'));
      await campoCpf.type('52998224725');
      if (verValores) {
        const campoVenda = await page.evaluateHandle(() => [...document.querySelectorAll('[data-teste="liberar-fiscal"] label')].find(l => l.innerText.toLowerCase().startsWith('valor da venda')).querySelector('input'));
        await campoVenda.focus(); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
        await campoVenda.type('1100');
        await espera(500);
        const final = await page.evaluate(() => document.querySelector('[data-teste="lfi-final"]').innerText);
        confere(final.includes('1.360,00'), `${tag} corrigir a venda refaz o valor final na hora`, final);
      }
      await espera(500);
      confere(!(await liberarDesligado()), `${tag} com o CPF válido o Liberar liga`);
      await page.screenshot({ path: path.join(FOTOS, `liberar-fiscal-2${verValores ? '' : '-sem-valores'}.png`) });
      gravacoes.length = 0;
      await page.click('[data-teste="lfi-liberar"]');
      await page.waitForSelector('.acn-dialogo', { timeout: 20000 });
      await page.click('.acn-dialogo-btn.primario'); await espera(3500);
      const patches = gravacoes.filter(g => g.metodo === 'PATCH' && g.url.includes('/rest/v1/oples'));
      const corr = patches.find(g => g.corpo.includes('cliente_documento'));
      confere(corr && JSON.parse(corr.corpo).cliente_documento === '52998224725' && decodeURIComponent(corr.url).includes('status_geral=eq.' + LIB), `${tag} grava o CPF só com os dígitos e conferindo a etapa`, corr && [corr.url, corr.corpo]);
      const lib = patches.find(g => g.corpo.includes('Aguarda Emissao NF'));
      confere(lib && decodeURIComponent(lib.url.replace(/\+/g, ' ')).includes('status_geral=eq.' + LIB), `${tag} libera ao Fiscal conferindo que ainda aguardava a liberação`, lib && lib.url);
      confere(patches.indexOf(corr) < patches.indexOf(lib), `${tag} corrige antes de liberar`);
      const rpc = gravacoes.find(g => g.url.includes('/rpc/op_valores_faturamento_gravar'));
      if (verValores) {
        const c = rpc ? JSON.parse(rpc.corpo) : {};
        confere(c.p_venda === 1100 && c.p_frete_cobrado === 260 && c.p_somar_frete === true && c.p_carimbo === CARIMBO && c.p_op === ENVIO.id, `${tag} a correção do valor vai pela função do banco, com o carimbo lido`, c);
      } else confere(!rpc, `${tag} sem valores não corrige valor`);
      const hist = gravacoes.filter(g => g.url.includes('logs_movimentacao_opl')).map(g => g.corpo).join(' ');
      confere(hist.includes('liberada para emissão de NF') && !/\d{3},\d{2}|1100|1360/.test(hist), `${tag} o histórico diz a liberação sem valores`, hist.slice(0, 300));

      // 3. o lote: as duas marcadas numa janela só
      if (verValores) {
        await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
        await page.waitForFunction(() => document.body.innerText.includes('A9922.2612'), { timeout: 60000 }); await espera(1500);
        const marcou = await page.evaluate(() => {
          let n = 0;
          for (const numero of ['A9921.2612', 'A9922.2612']) {
            const linha = [...document.querySelectorAll('tr')].find(el => el.innerText.includes(numero) && el.querySelector('input[type="checkbox"]'));
            const cx = linha && linha.querySelector('input[type="checkbox"]');
            if (cx) { cx.click(); n++; }
          }
          return n;
        });
        confere(marcou === 2, `${tag} marca as duas OPs na lista`, marcou);
        await espera(800);
        const abriuLote = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.innerText.includes('Liberar Fiscal em Lote')); if (b) b.click(); return !!b; });
        confere(abriuLote, `${tag} a barra das marcadas tem o Liberar Fiscal em Lote`);
        await page.waitForSelector('[data-teste="lfi-total-geral"]', { timeout: 30000 }); await espera(2500);
        const ops = await page.evaluate(() => [...document.querySelectorAll('[data-teste="lfi-op"]')].map(e => [e.getAttribute('data-op'), e.innerText.includes('Pronta para liberar'), e.innerText.includes('Falta corrigir')]));
        confere(JSON.stringify(ops) === JSON.stringify([['A9921.2612', false, true], ['A9922.2612', true, false]]), `${tag} uma linha por OP, cada uma com a sua situação`, ops);
        const geral = await page.evaluate(() => document.querySelector('[data-teste="lfi-total-geral"]').innerText.replace(/\s/g, ' '));
        confere(geral.includes('6.260,00'), `${tag} total geral do lote`, geral);
        const rotulo = await page.evaluate(() => document.querySelector('[data-teste="lfi-liberar"]').innerText.trim());
        confere(rotulo === 'Liberar 1 ao Fiscal', `${tag} libera só as prontas`, rotulo);
        const adaptSemFrete = await page.evaluate(() => { const e = [...document.querySelectorAll('[data-teste="lfi-op"]')].find(x => x.getAttribute('data-op') === 'A9922.2612'); e.querySelector('button').click(); return true; });
        await espera(800);
        const txtAdapt = await page.evaluate(() => [...document.querySelectorAll('[data-teste="lfi-op"]')].find(x => x.getAttribute('data-op') === 'A9922.2612').innerText);
        confere(adaptSemFrete && !txtAdapt.includes('Endereço de entrega') && !txtAdapt.includes('soma ao valor cobrado'), `${tag} a OP de adaptação (sem frete) não pergunta do frete nem do endereço`);
        await page.screenshot({ path: path.join(FOTOS, 'liberar-fiscal-3-lote.png'), fullPage: false });
        // celular: nada passa da janela
        await page.setViewport({ width: 390, height: 844 }); await espera(1200);
        const passa = await page.evaluate(() => { const j = document.querySelector('[data-teste="liberar-fiscal"]').getBoundingClientRect(); return [...document.querySelectorAll('[data-teste="liberar-fiscal"] input, [data-teste="liberar-fiscal"] select, [data-teste="liberar-fiscal"] button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > j.right + 1 || r.left < j.left - 1); }).length; });
        confere(passa === 0, `${tag} no celular nenhum campo passa da borda da janela`, passa);
        await page.screenshot({ path: path.join(FOTOS, 'liberar-fiscal-4-celular.png') });
      }
      confere(t.falhasDePagina.length === 0, `${tag} sem erro de página`, t.falhasDePagina);
    } finally { await browser.close(); }
  }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
