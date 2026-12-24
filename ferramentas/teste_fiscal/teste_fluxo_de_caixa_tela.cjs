// Teste de NAVEGADOR da aba "Fluxo de caixa" do Financeiro (R4, 24/12/2026). TODA gravação é respondida pelo próprio teste: só se confere o que SERIA gravado.
// Tudo é INVENTADO (a leitura vem de um servidor de mentira). Rode com SEM_BANCO=1, BASE e NODE_PATH com puppeteer-core. FOTOS=<pasta> guarda as fotos.
// Os dias são contados a partir de hoje: a tela usa a data do computador.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';
const agora = new Date();
const dia = n => { const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const titulo = (id, extra) => ({ id, numero: 'TP-' + id, empresa: 'ACN', origem: 'nota_parcela', chave: id, parcela_n: 1, credor_nome: 'FORNECEDOR INVENTADO', entre_empresas: false, vencimento: dia(5), valor: 800,
  situacao: 'aberto', antes_do_inicio: false, vencimento_a_confirmar: false, valor_a_confirmar: false, pedidos: [], historico: null, atualizado_em: dia(0), ...extra });
const receber = (id, extra) => ({ id, numero: 'TR-' + id, empresa: 'ACN', origem: 'manual', chave: id, parcela_n: 1, cliente_nome: 'CLIENTE INVENTADO', entre_empresas: false, vencimento: dia(10), valor: 300, recebido: 0, retido: 0,
  desconto: 0, juros: 0, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira', vencimento_a_confirmar: false, valor_a_confirmar: false, ...extra });
const TITULOS = [titulo('1', {}), titulo('2', { vencimento: dia(-3), valor: 100 })];
const RECEBER = [receber('1', {}), receber('2', { vencimento: dia(-2), valor: 999 })];
const BANCOS = [{ id: 'C1', empresa: 'ACN', apelido: 'BB ACN', banco_codigo: '000', banco_nome: 'BANCO INVENTADO', agencia: '1', conta: '1', tipo: 'corrente', chave_pix: null, observacao: null, ativo: true }];

let saldos = [];
let falhaReceber = false;
const gravacoes = [];
const simular = (url) => {
  const certo = body => ({ status: 200, body });
  if (/rpc\/financeiro_titulos_ler/.test(url)) return certo({ titulos: TITULOS, hoje: dia(0), inicio: '2026-12-01', eu: { admin: true, gerente: true, limite: null, perfis: [], eu_id: null, pagos_fora_ate: null } });
  if (/rpc\/financeiro_receber_ler/.test(url)) return falhaReceber ? { status: 500, body: { message: 'boom', code: 'XX000' } } : certo({ hoje: dia(0), inicio: '2026-12-01', titulos: RECEBER, prazos: [], medias: [], sem_xml: { total: 0, linhas: [] } });
  if (/rpc\/financeiro_previsoes_ler/.test(url)) return certo({ pode: true, hoje: dia(0), inicio: '2026-12-01', previsoes: [] });
  if (/rpc\/financeiro_contas_fixas_ler/.test(url)) return certo({ hoje: dia(0), contas: [] });
  if (/\/rest\/v1\/contas_bancarias/.test(url)) return certo(BANCOS);
  if (/\/rest\/v1\/financeiro_saldos_informados/.test(url)) return certo(saldos);
  return null;
};
const escrita = (url, metodo, corpo) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/\/rest\/v1\/financeiro_saldos_informados/.test(url)) {
    const linha = JSON.parse(corpo)[0];
    gravacoes.push(linha);
    saldos = [...saldos, { id: 's' + gravacoes.length, criado_em: new Date().toISOString(), criado_por_nome: 'Pessoa do Financeiro', ...linha }];
    return { status: 201, body: [{ id: 's' + gravacoes.length }] };
  }
  return null;
};

(async () => {
  const { browser, page, falhasDePagina } = await abrir({ largura: 1400, altura: 950, simular, escritaSimulada: escrita });
  const texto = () => page.evaluate(() => (document.querySelector('[data-fluxo-de-caixa]') || document.body).innerText.replace(/\s+/g, ' '));
  const numero = r => page.evaluate(x => (document.querySelector(`[data-numero="${x}"] .val`) || {}).textContent || '', r);
  const limpo = s => s.replace(/\s/g, ' ');
  const clicar = rotulo => page.evaluate(r => { const b = [...document.querySelectorAll('[data-fluxo-de-caixa] button, .modal-box button')].find(x => x.textContent.trim().startsWith(r)); if (b) b.click(); return !!b; }, rotulo);
  try {
    await page.goto(BASE + '#/financeiro/fluxo-de-caixa', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('[data-fluxo-de-caixa] [data-numero]', { timeout: 40000 });
    await espera(600);
    let t = await texto();
    confere('a aba abre pelo endereço', /Saldo de partida/.test(t));
    confere('sem saldo: avisa e não diz que vai faltar', /Sem saldo: BB ACN/.test(t) && !/fica negativo/.test(t));
    confere('saldo de partida vazio', limpo(await numero('Saldo de partida')) === '—');
    confere('entra só o que não venceu (300)', /300,00/.test(await numero('Entra')), await numero('Entra'));
    confere('sai o a pagar, com o vencido (900)', /900,00/.test(await numero('Sai')), await numero('Sai'));
    confere('a receber vencida avisada à parte', /999,00 a receber já venceu/.test(t));

    await clicar('Informar saldo');
    await page.waitForSelector('#fdc-valor', { timeout: 8000 });
    await page.type('#fdc-valor', '200');
    await clicar('Salvar o saldo');
    await espera(2500);
    confere('grava o saldo informado', gravacoes.length === 1 && gravacoes[0].saldo === 200 && gravacoes[0].conta_id === 'C1' && gravacoes[0].dia === dia(0), JSON.stringify(gravacoes));
    t = await texto();
    confere('com o saldo, diz o dia em que fica negativo', /O saldo fica negativo em/.test(t));
    confere('saldo no fim: 200 + 300 - 900 = -400', /-\s?R\$\s?400,00/.test(limpo(await numero('Saldo no fim'))), await numero('Saldo no fim'));

    await clicar('Ver ');
    await espera(500);
    confere('a linha do período abre os lançamentos', (await page.$$('[data-movimento]')).length > 0);
    if (FOTOS) await page.screenshot({ path: path.join(FOTOS, 'fluxo_computador.png'), fullPage: true });

    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true });
    await espera(1200);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    confere('no celular a página não vaza para o lado', sobra <= 1, String(sobra));
    if (FOTOS) await page.screenshot({ path: path.join(FOTOS, 'fluxo_celular.png'), fullPage: true });
    await page.setViewport({ width: 1400, height: 950 });

    falhaReceber = true;
    await clicar('Atualizar');
    await espera(3000);
    t = await texto();
    confere('leitura recusada é dita e nada se afirma sobre o saldo', /Não foi possível ler as contas a receber/.test(t) && !/fica negativo/.test(t));
    confere('sem erro de JavaScript na página', falhasDePagina.length === 0, falhasDePagina.join(' | '));
  } catch (e) { falhas++; console.log('FALHOU o teste parou: ' + e.message); }
  finally { await browser.close(); }
  console.log(`\n${ok} de ${ok + falhas} ok`);
  process.exit(falhas ? 1 : 0);
})();
