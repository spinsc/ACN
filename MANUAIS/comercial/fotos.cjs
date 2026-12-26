// Fotos das telas do Comercial para o manual (26/12/2026). Dados INVENTADOS (os mesmos do teste do visual novo do CRM), nenhuma leitura nem gravação no banco: o banco é de mentira.
//   SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules do puppeteer-core> node MANUAIS/comercial/fotos.cjs [parte]
//   partes: quadro, card, ganhar, perder, passar, opls, devolvida, nota, prometida, liberar, relatorio (sem argumento, todas). O servidor de desenvolvimento tem de ser o DESTA pasta.
// Saída: public/manuais/comercial/img (o manual cita as fotos por "img/NN-nome.jpg").
const fs = require('fs');
const path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: as fotos são só de dados inventados'); process.exit(2); }
const L = require('../../ferramentas/teste_enderecos/lib_enderecos.cjs');
const D = require('../../ferramentas/visual_novo/comercial_dados_inventados.cjs');
const SAIDA = process.env.SAIDA || path.join(__dirname, '..', '..', 'public', 'manuais', 'comercial', 'img');
fs.mkdirSync(SAIDA, { recursive: true });
const PARTE = process.argv[2] || 'tudo';
const quer = (p) => PARTE === 'tudo' || PARTE === p;

const ADMIN = { ...L.USUARIO_ADMIN, nome: 'Pessoa de Exemplo', permissoes_crm: ['totais_vendas', 'painel_faturamentos', 'relatorio_vendedores'], ver_valores: true };
const VENDEDORA = { ...ADMIN, nome: 'Vendedora Exemplo', perfil: 'Comercial', abas_permitidas: ['crm'] };
const dias = (n) => new Date(Date.now() + n * 86400000).toISOString();

// o banco de mentira do teste, com o que falta para as fotos: motivos da lista, o histórico das etapas e os movimentos das OPs
function banco(antes) {
  const b = D.criar();
  const etapas = b.T.crm_estagios_funil, nome = (id) => etapas.find((e) => e.id === id).nome;
  const MOTIVOS = ['Preço — o concorrente ofereceu 12% abaixo', 'Prazo', 'Fechou com outro fornecedor', 'Sem retorno do cliente', 'Cliente desistiu ou sem verba'];
  let m = 0;
  for (const o of [...b.T.crm_oportunidades, ...(b.T.crm_oportunidades_basico || [])]) {
    if (o.estagio_id === 'e7') o.motivo_perda = MOTIVOS[m++ % MOTIVOS.length];
    if (o.estagio_id === 'e8') o.motivo_desistencia = MOTIVOS[4];
  }
  const semPv = b.T.crm_oportunidades.find((o) => o.estagio_id === 'e4'); semPv.numero_pv = null;
  // o caminho de cada card: Lead → Enviado → a etapa de hoje, com alguns dias entre uma e outra
  let h = 0;
  for (const o of b.T.crm_oportunidades) {
    if (['e1', 'e2'].includes(o.estagio_id)) continue;
    const t0 = -60 + (h % 20), passos = [['e2', 'e3', t0]];
    if (o.estagio_id !== 'e3') passos.push(['e3', o.estagio_id === 'e6' ? 'e5' : o.estagio_id, t0 + 6 + (h % 9)]);
    if (o.estagio_id === 'e6') passos.push(['e5', 'e6', t0 + 25]);
    for (const [de, para, d] of passos) b.T.crm_historico.push({ id: 'st' + (++h), oportunidade_id: o.id, tipo: 'status_change', estagio_anterior: nome(de), estagio_novo: nome(para), criado_em: dias(d), usuario_nome: 'Pessoa de Exemplo', conteudo: '' });
  }
  b.T.logs_movimentacao_opl = [];
  b.T.oples_valores = b.T.oples.map((o, i) => ({ op_id: o.id, valor_total: [48900.5, 12500, 33200, 8900][i % 4], frete_cobrado: 0, atualizado_em: dias(-3) }));
  const esperando = b.T.oples.filter((o) => o.status_geral === 'Aguardando Liberacao Comercial');
  esperando.forEach((o, i) => b.T.logs_movimentacao_opl.push({ id: 'le' + i, opl_id: o.id, opl: o.opl, status_anterior: 'Em Producao', status_novo: 'Aguardando Liberacao Comercial', data_hora: dias(-4 - i), setor: 'Produção', usuario_nome: 'Pessoa de Exemplo' }));
  b.T.oples.filter((o) => !esperando.includes(o)).slice(0, 8).forEach((o, i) => {
    b.T.logs_movimentacao_opl.push({ id: 'lg' + i, opl_id: o.id, opl: o.opl, status_anterior: 'Em Producao', status_novo: 'Aguardando Liberacao Comercial', data_hora: dias(-20 - i), setor: 'Produção', usuario_nome: 'Pessoa de Exemplo' });
    b.T.logs_movimentacao_opl.push({ id: 'lf' + i, opl_id: o.id, opl: o.opl, status_anterior: 'Aguardando Liberacao Comercial', status_novo: 'Aguarda Emissao NF', data_hora: dias(-18 - i + (i % 3)), setor: 'Comercial', usuario_nome: 'Pessoa de Exemplo' });
  });
  if (antes) antes(b);
  return b;
}

const ESCONDER = `.acn-cta-pilha, .acn-topo-contador, [class*="badge"] { display: none !important; } body * { scrollbar-width: none; }`;
async function preparar(page) {
  await page.addStyleTag({ content: ESCONDER });
  await page.evaluate(() => {
    for (const e of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      if (cs.position === 'fixed' && r.width < 120 && r.height < 120 && r.bottom > innerHeight - 140 && r.right > innerWidth - 140) e.style.display = 'none';
    }
    for (const e of document.querySelectorAll('header *, .acn-topbar *')) if (e.children.length === 0 && /^\d+$/.test((e.textContent || '').trim())) e.style.visibility = 'hidden';
  });
}
/** A foto da área de trabalho (sem a barra do alto) ou só da janela aberta. */
async function foto(page, nome, janela) {
  await preparar(page); await L.espera(300);
  const caixa = janela ? await page.evaluate((sel) => {
    const m = [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 100).pop();
    if (!m) return null;
    const r = m.getBoundingClientRect(), x = Math.max(0, r.x - 10), y = Math.max(0, r.y - 10);
    return { x, y, width: Math.min(r.width + 20, innerWidth - x), height: Math.min(r.height + 20, innerHeight - y) };
  }, janela) : { x: 0, y: 56, width: await page.evaluate(() => innerWidth), height: (await page.evaluate(() => innerHeight)) - 56 };
  if (!caixa) throw new Error('sem janela para a foto ' + nome);
  await page.screenshot({ path: path.join(SAIDA, nome), type: 'jpeg', quality: 86, clip: caixa });
  console.log('foto', nome);
}
const JANELA = '.acn-vn-janela, .modal-box';

async function com({ usuario = ADMIN, rota = 'crm', espera = '.acn-crm-card', antes, largura = 1360, altura = 860 }, fn) {
  const b = banco(antes);
  // a lista de pessoas inventadas (a pergunta por UMA pessoa fica com a biblioteca, senão a sessão trocaria de dono)
  const ler = (url, r) => (url.includes('/rest/v1/auth_usuarios') && !/(id|auth_id|email)=eq\./.test(url) ? { body: b.T.auth_usuarios } : b.ler(url, r));
  const t = await L.abrir({ largura, altura, usuario, simular: ler, escritaSimulada: b.gravar });
  try {
    const p = t.page;
    await p.goto(L.BASE + '#/' + rota, { waitUntil: 'domcontentloaded' }); await L.esperarSistema(p);
    await p.waitForSelector(espera, { timeout: 60000 }); await L.espera(1500);
    await p.evaluate(() => document.querySelectorAll('.acn-cta-pilha button[aria-label="Fechar"]').forEach((x) => x.click()));
    await L.espera(400);
    await fn(p, b);
    if (t.falhasDePagina.length) console.log('erro na página:', t.falhasDePagina.slice(0, 3));
  } finally { await t.browser.close(); }
}

const clicar = async (p, sel, texto) => {
  const ok = await p.evaluate((s, t) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0 && (x.innerText.trim() || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(t)); if (!e) return false; e.click(); return true; }, sel, texto);
  if (!ok) throw new Error('não achei ' + texto); await L.espera(900);
};
const arrastar = async (p, de, para) => {
  await p.evaluate((d) => document.querySelector(`.acn-crm-col[data-coluna="${d}"] .acn-crm-card`).dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: new DataTransfer() })), de);
  await L.espera(200);
  await p.evaluate((q) => { const c = document.querySelector(`.acn-crm-col[data-coluna="${q}"]`); for (const t of ['dragenter', 'dragover', 'drop']) c.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() })); }, para);
  await L.espera(1500);
};
const por = (p, sel, v) => p.evaluate((s, val) => { const i = document.querySelector(s); if (!i) throw new Error('sem ' + s); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, sel, v);
const menuDaOp = async (p, opl, item) => {
  await p.evaluate((n) => { const tr = [...document.querySelectorAll('.acn-crm-opls tbody tr')].find((x) => x.innerText.includes(n)); tr.querySelector('button[aria-label="Mais ações desta OP"]').click(); }, opl);
  await L.espera(500); await clicar(p, '[role=menuitem]', item);
};
const abrirEdicao = async (p, opl) => { await menuDaOp(p, opl, 'Editar a OP'); await p.waitForSelector('.acn-oe-trava', { timeout: 30000 }); await L.espera(2000); };

(async () => {
  if (quer('quadro')) await com({}, async (p) => {
    await foto(p, '01-quadro.jpg');
    await clicar(p, '.acn-crm-filtros button', 'Retorno atrasado'); await foto(p, '02-acompanhar.jpg');
  });
  if (quer('card')) await com({}, async (p) => {
    await arrastar(p, 'Lead', 'Enviado'); await foto(p, '03-enviar-proposta.jpg', JANELA); await clicar(p, JANELA.split(', ').map((x) => x + ' button').join(', '), 'Cancelar');
    await clicar(p, '.acn-crm-col[data-coluna="Enviado"] .acn-vn-kc-codigo', ''); await L.espera(1500); await foto(p, '04-card.jpg', '.acn-crm-ab-fundo');
  });
  if (quer('ganhar')) await com({}, async (p) => {
    await arrastar(p, 'Aguardando Empenho', 'Empenhado'); await foto(p, '05-venda-ganha.jpg', JANELA);
    await por(p, '#crm-venda-pv', '1838').catch(() => {});
    await clicar(p, '.acn-vn-janela button, .acn-vn-janela [role=radio]', 'ACN');
    await clicar(p, '.acn-vn-janela button', 'Confirmar').catch(() => {});
    await L.espera(4000); await foto(p, '06-nova-op.jpg', JANELA);
  });
  if (quer('perder')) await com({}, async (p) => {
    await arrastar(p, 'Lead', 'Perdido'); await p.evaluate(() => { const s = [...document.querySelectorAll('.acn-vn-janela select, .modal-box select')][0]; if (s) { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, s.options[1].value); s.dispatchEvent(new Event('change', { bubbles: true })); } });
    await L.espera(600); await foto(p, '07-perda.jpg', JANELA);
  });
  if (quer('passar')) await com({}, async (p) => {
    await clicar(p, '.acn-vn-barra button, button', 'Passar cards e OPs'); await L.espera(2500);
    await p.evaluate(() => { const [de, para] = [...document.querySelectorAll('.acn-vn-janela select, .modal-box select')]; const escolher = (s, i) => { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, s.options[i].value); s.dispatchEvent(new Event('change', { bubbles: true })); }; if (de) escolher(de, 1); if (para) escolher(para, 2); });
    await L.espera(1500); await foto(p, '08-passar.jpg', JANELA);
  });
  if (quer('opls')) await com({ rota: 'crm/opls', espera: '.acn-vn-item-abrir' }, async (p) => {
    await p.evaluate(() => [...document.querySelectorAll('.acn-vn-item-abrir')].find((i) => i.innerText.includes('A1814.2612'))?.click()); await L.espera(1200);
    await foto(p, '09-fila.jpg');
  });
  if (quer('devolvida')) await com({ rota: 'crm/opls?ver=tabela', espera: '.acn-crm-opls table' }, async (p) => {
    await abrirEdicao(p, 'A1813.2612'); await foto(p, '10-devolvida.jpg', JANELA);
  });
  if (quer('nota')) await com({
    usuario: VENDEDORA, rota: 'crm/opls?ver=tabela', espera: '.acn-crm-opls table',
    antes: (b) => { const o = b.T.oples.find((x) => x.opl === 'A1812.2612'); Object.assign(o, { numero_nf: '4521', data_emissao_nf: dias(-3), valor_total: 48900.5 }); b.T.oples_valores = b.T.oples.map((x) => ({ op_id: x.id, valor_total: x.opl === 'A1812.2612' ? 48900.5 : 12000, atualizado_em: dias(-3) })); },
  }, async (p) => {
    await abrirEdicao(p, 'A1812.2612');
    await p.evaluate(() => document.querySelector('[data-teste="nota-emitida"]')?.scrollIntoView({ block: 'start' })); await L.espera(600);
    await foto(p, '11-nota-emitida.jpg', JANELA);
  });
  if (quer('prometida')) await com({ rota: 'crm/opls?ver=tabela', espera: '.acn-crm-opls table' }, async (p) => {
    await p.evaluate(() => { location.hash = '#/op/A1812.2612'; }); await L.espera(5000);
    await clicar(p, 'button', 'Informar a data prometida').catch(() => clicar(p, 'button', 'Mudar a data prometida'));
    await L.espera(800); await foto(p, '12-data-prometida.jpg', '.modal-box');
  });
  if (quer('liberar')) await com({ rota: 'crm/opls?ver=tabela', espera: '.acn-crm-opls table' }, async (p) => {
    await clicar(p, '.acn-crm-opls button', 'Liberar Fiscal'); await L.espera(3000); await foto(p, '13-liberar-fiscal.jpg', JANELA);
  });
  if (quer('relatorio')) await com({ rota: 'crm/relatorio', espera: '.acn-crm-rel' }, async (p) => {
    await L.espera(2500); await foto(p, '14-indicadores.jpg');
    await p.evaluate(() => document.querySelector('[data-teste="crm-perdas"]')?.scrollIntoView({ block: 'center' })); await L.espera(600);
    await foto(p, '15-perdas.jpg');
  });
})().catch((e) => { console.error('erro:', (e && e.stack) || e); process.exit(1); });
