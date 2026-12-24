// Fotos das telas do SAC para o manual. Dados inventados (dados.cjs), toda gravação bloqueada. Saída: public/manuais/sac/img.
//   NODE_PATH=<node_modules com puppeteer-core> BASE=http://localhost:5173/ACN/ node MANUAIS/sac/fotos.cjs [parte]
// 24/12/2026: o roteiro morava fora do projeto e se perdeu; foi recuperado e passou a morar aqui, junto dos dados (dados.cjs).
const fs = require('fs');
const path = require('path');
const { abrir, espera, BASE } = require('../../ferramentas/auditoria_layout/lib.cjs');
const D = require('./dados.cjs');
const SAIDA = process.env.SAIDA || path.join(__dirname, '..', '..', 'public', 'manuais', 'sac', 'img');
fs.mkdirSync(SAIDA, { recursive: true });
const PARTE = process.argv[2] || 'tudo';
const quer = (p) => PARTE === 'tudo' || PARTE === p;
// só na parte "entrega": uma OS de veículo sem cobrança "Concluído" (A5, 03/11/2026), para fotografar a janela de entrega do veículo sem mexer nas outras fotos
if (PARTE === 'entrega') D.OSS.push({ ...D.OSS.find(o => o.numero_os === 'OS-0113/2026'), id: 'd5000000-0000-4000-8000-000000000190', numero_os: 'OS-0190/2026', status: 'Concluído', cobranca: 'garantia', tipo_servico: 'Garantia', veiculo_modelo: 'Hilux 2.8 SRX 2024', veiculo_placa: 'ABC1D23', cliente_nome: 'TRANSPORTES DEMONSTRAÇÃO LTDA' });

const sim = (u) => {
  const R = (body) => ({ body });
  if (!/\/rest\/v1\//.test(u)) return null;
  if (/auth_usuarios\?select=perfil,eh_dev/.test(u)) return null;
  if (/sac_ordens_servico\?select=id,numero_os,status,cobranca.*garantia_id=eq\.([0-9a-z-]+)/.test(u)) { const g = /garantia_id=eq\.([0-9a-z-]+)/.exec(u)[1]; return R(D.OSS.filter(o => o.garantia_id === g)); }
  if (/sac_ordens_servico\?select=\*&order=data_abertura/.test(u)) return R(D.OSS);
  if (/sac_tipos_servico/.test(u)) return R(D.TIPOS);
  if (/sac_equipamentos/.test(u)) return R(D.EQUIPS);
  if (/sac_categorias/.test(u)) return R(D.CATS);
  if (/chamados_suporte\?select=id&status=eq\.Aberto/.test(u)) return R(D.CHAMADOS.filter(c => c.status === 'Aberto').map(c => ({ id: c.id })));
  if (/chamados_suporte/.test(u)) { const m = /status=eq\.([^&]+)/.exec(u); return R(m ? D.CHAMADOS.filter(c => c.status === m[1]) : D.CHAMADOS); }
  if (/garantia_atendimentos\?select=id,numero/.test(u)) return R(D.GARANTIAS.map(g => ({ id: g.id, numero: g.numero })));
  if (/garantia_atendimentos\?select=\*.*situacao=eq\.aberto/.test(u)) return R(D.GARANTIAS.filter(g => g.situacao === 'aberto' && g.avaliacao));
  if (/garantia_atendimentos/.test(u)) return R(D.GARANTIAS);
  if (/auth_usuarios/.test(u) && !/gestor_id/.test(u)) return R(D.USUARIOS);
  if (/\/clientes\?/.test(u)) return R(D.CLIENTES);
  if (/crm_oportunidades\?select=id,titulo,orgao,funil/.test(u)) return R(D.CRM);
  return R([]);
};
const escrita = () => ({ status: 200, body: [{ id: 'x' }] });

const esconderFlutuantes = (page) => page.evaluate(() => {
  document.querySelectorAll('body *').forEach(e => { const c = getComputedStyle(e); if (c.position === 'fixed' && e.offsetWidth > 0 && e.offsetWidth < 90 && e.offsetHeight < 90 && !e.closest('.modal-overlay')) e.style.display = 'none'; });
});
const foto = async (page, nome, opcoes = {}) => {
  await esconderFlutuantes(page);
  const arq = path.join(SAIDA, nome + '.jpg');
  const base = { path: arq, type: 'jpeg', quality: 84 };
  if (opcoes.el) { const todos = await page.$$(opcoes.el); const h = opcoes.el === '.modal-box' ? todos[todos.length - 1] : todos[0]; if (!h) { console.log('SEM ELEMENTO para', nome, opcoes.el); return false; } await h.screenshot(base); }
  else if (opcoes.clip) await page.screenshot({ ...base, clip: opcoes.clip, captureBeyondViewport: false });
  else await page.screenshot(base);
  console.log('foto', nome);
  return true;
};
const clicaTexto = (page, sel, re, dentro) => page.evaluate((sel, re, dentro) => {
  const raiz = dentro ? document.querySelector(dentro) : document;
  if (!raiz) return false;
  const r = new RegExp(re, 'i');
  const el = [...raiz.querySelectorAll(sel)].find(x => r.test((x.innerText || x.getAttribute('aria-label') || '').trim()) && x.offsetParent !== null);
  if (el) { el.click(); return true; } return false;
}, sel, re, dentro);
const cartao = (page, numero) => page.evaluate((numero) => {
  const k = [...document.querySelectorAll('.acn-kb-lote-os')].find(x => x.innerText.includes(numero)) || [...document.querySelectorAll('.acn-kb-card:not(.acn-kb-lote)')].find(x => x.innerText.includes(numero));
  if (!k) return null; k.setAttribute('data-foto-alvo', '1'); return true;
}, numero);
const noCartao = (page, numero, sel, re) => page.evaluate((numero, sel, re) => {
  const k = [...document.querySelectorAll('.acn-kb-lote-os')].find(x => x.innerText.includes(numero)) || [...document.querySelectorAll('.acn-kb-card:not(.acn-kb-lote)')].find(x => x.innerText.includes(numero));
  if (!k) return 'sem cartão';
  const r = new RegExp(re, 'i');
  const b = [...k.querySelectorAll(sel)].find(x => r.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
  if (!b) return 'sem botão: ' + [...k.querySelectorAll(sel)].map(x => (x.innerText || x.getAttribute('aria-label') || '').trim()).join(' | ');
  b.click(); return 'ok';
}, numero, sel, re);
const fecha = async (page) => {
  for (let i = 0; i < 5; i++) {
    // o resumo da OS passou a ter o desenho da janela da OP (01/12/2026): fecha pelo X dela
    if (await page.evaluate(() => { const x = document.querySelector('.acn-opl-overlay .acn-opl-cab-acoes button[aria-label="Fechar"]'); if (x) x.click(); return !!x; })) { await espera(350); continue; }
    const aberto = await page.evaluate(() => !!document.querySelector('.modal-overlay, .acn-dialogo'));
    if (!aberto) break;
    await page.evaluate(() => {
      const dlg = document.querySelector('.acn-dialogo');
      if (dlg) { const b = [...dlg.querySelectorAll('.acn-dialogo-btn')].find(x => /^(cancelar|não|nao|fechar)$/i.test(x.innerText.trim())) || dlg.querySelector('.acn-dialogo-btn'); if (b) b.click(); return; }
      const ov = [...document.querySelectorAll('.modal-overlay')].pop();
      const bs = [...ov.querySelectorAll('button')];
      const b = bs.find(x => /^(cancelar|fechar)$/i.test(x.innerText.trim())) || bs.find(x => /^fechar$/i.test(x.getAttribute('aria-label') || ''));
      if (b) b.click();
    });
    await espera(350);
  }
};
const alturaTotal = async (page, h) => { await page.setViewport({ width: 1500, height: h, deviceScaleFactor: 1.25 }); await espera(400); };
const rolaPara = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (e) e.scrollIntoView({ block: 'start' }); }, sel);
const defineCampo = (page, sel, v) => page.evaluate((sel, v) => { const el = document.querySelector(sel); if (!el) return false; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; }, sel, v);
// recorte (sem o navegador redimensionar a página): bom para o que fica dentro de coluna que rola ou de menu que fecha ao rolar
const recorte = async (page, nome, calcula, arg) => {
  await esconderFlutuantes(page);
  const clip = await page.evaluate(calcula, arg);
  if (!clip) { console.log('SEM RECORTE para', nome); return false; }
  await page.screenshot({ path: path.join(SAIDA, nome + '.jpg'), type: 'jpeg', quality: 84, clip, captureBeyondViewport: false });
  console.log('foto', nome); return true;
};
// o bloco (.acn-quadro) da janela aberta cujo título tem o texto
const blocoDaJanela = async (page, nome, titulo) => {
  const ok = await page.evaluate((titulo) => {
    document.querySelectorAll('[data-foto-alvo]').forEach(x => x.removeAttribute('data-foto-alvo'));
    const q = [...document.querySelectorAll('.modal-box .acn-quadro')].find(x => (x.querySelector('.acn-quadro-titulo') || {}).innerText && x.querySelector('.acn-quadro-titulo').innerText.toLowerCase().includes(titulo.toLowerCase()));
    if (!q) return false; q.setAttribute('data-foto-alvo', '1'); return true;
  }, titulo);
  if (!ok) { console.log('SEM BLOCO', titulo); return false; }
  return foto(page, nome, { el: '[data-foto-alvo]' });
};
const selecionaOpcao = (page, rotuloContem, valor) => page.evaluate((contem, valor) => {
  const sel = [...document.querySelectorAll('.modal-box select')].find(x => [...x.options].some(o => o.value === valor || o.text.includes(valor)));
  if (!sel) return false; const o = [...sel.options].find(o => o.value === valor || o.text.includes(valor));
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, o.value); sel.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, rotuloContem, valor);
const modalFoto = async (page, nome, altura = 1300, seletor = '.modal-box') => { await alturaTotal(page, altura); await espera(300); const ok = await foto(page, nome, { el: seletor }); await alturaTotal(page, 950); return ok; };

(async () => {
  const s = await abrir({ largura: 1500, altura: 950, simular: sim, escritaSimulada: escrita });
  const page = s.page;
  await page.setViewport({ width: 1500, height: 950, deviceScaleFactor: 1.25 });
  await page.evaluateOnNewDocument(() => { localStorage.setItem('user', JSON.stringify({ id: '00000000-0000-0000-0000-000000000000', nome: 'Marina Souza', email: 'marina@exemplo.invalid', perfil: 'Admin' })); });
  await page.goto(BASE, { waitUntil: 'networkidle2' });
  await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 40000 });
  await espera(1200);
  const clica = () => page.evaluate(() => { const el = [...document.querySelectorAll('.sidebar-item')].find(e => (e.querySelector('.sidebar-rotulo') || {}).textContent?.trim() === 'SAC'); if (!el) return false; el.click(); return true; });
  let achou = await clica();
  const nSec = await page.evaluate(() => document.querySelectorAll('.sidebar-section').length);
  for (let i = 0; !achou && i < nSec; i++) { await page.evaluate((k) => { const e = document.querySelectorAll('.sidebar-section')[k]; if (e) e.click(); }, i); await espera(250); achou = await clica(); }
  await espera(3500);
  console.log('SAC aberto:', achou);

  if (quer('entrega')) {
    await clicaTexto(page, 'button, [role=radio], label', '^Lista$'); await espera(900);
    console.log('entrega do veículo:', await page.evaluate(() => {
      const tr = [...document.querySelectorAll('table.acn-tabela tbody tr')].find(t => t.innerText.includes('OS-0190') && t.querySelector('.acn-acoes-linha'));
      if (!tr) return 'sem linha';
      const b = [...tr.querySelectorAll('button')].find(x => /^Entrega — assinatura e fotos$/.test(x.innerText.trim()));
      if (!b) return 'sem botão: ' + [...tr.querySelectorAll('button')].map(x => x.innerText.trim()).join(' | ') + ' // linha: ' + tr.innerText.replace(/\s+/g, ' ').slice(0, 200);
      b.click(); return 'ok';
    }));
    await espera(700);
    await modalFoto(page, '20b-entrega-do-veiculo');
    await fecha(page);
  }

  if (quer('os')) {
    // visão geral (quadro)
    await clicaTexto(page, 'button, [role=radio], label', '^Kanban$'); await espera(700);
    await page.evaluate(() => window.scrollTo(0, 0));
    await foto(page, '01-tela-inicial', { clip: { x: 0, y: 70, width: 1500, height: 880 } });
    await foto(page, '02-abas', { el: '.acn-sac-abas' });
    await clicaTexto(page, 'button', '^Como a OS caminha$'); await espera(400);
    await foto(page, '03-legenda-de-fluxo', { el: '.acn-sac-legenda' });
    await clicaTexto(page, 'button', '^Como a OS caminha$'); await espera(300);
    await foto(page, '04-painel-quem-age', { el: '.acn-sac-painel' });
    await foto(page, '05-filtros', { el: '.acn-sac-filtros' });
    await alturaTotal(page, 1900);
    await foto(page, '06-quadro', { el: '.acn-kb' });
    await alturaTotal(page, 950);

    // cartão com o menu ⋯
    await page.evaluate(() => document.querySelector('.acn-kb').scrollIntoView({ block: 'start' }));
    await cartao(page, 'OS-0103');
    await foto(page, '07-cartao-da-os', { el: '[data-foto-alvo]' });
    console.log('menu:', await noCartao(page, 'OS-0103', 'button', 'Mais ações da OS'));
    await espera(500);
    const clipMenu = await page.evaluate(() => {
      const k = document.querySelector('[data-foto-alvo]'); const m = document.querySelector('[role=menu]');
      if (!k || !m) return null; const a = k.getBoundingClientRect(), b = m.getBoundingClientRect();
      const x = Math.max(0, Math.min(a.left, b.left) - 10 ), y = Math.max(0, Math.min(a.top, b.top) - 10);
      return { x, y, width: Math.min(1000, Math.max(a.right, b.right) - x + 10), height: Math.min(900, Math.max(a.bottom, b.bottom) - y + 10) };
    });
    if (clipMenu) await foto(page, '08-menu-mais-acoes', { clip: clipMenu });
    await page.keyboard.press('Escape'); await espera(300);

    // lote
    await page.evaluate(() => { const c = document.querySelector('.acn-kb-lote'); if (c) c.scrollIntoView({ block: 'center' }); });
    await clicaTexto(page, '.acn-kb-lote > button', '^Abrir o lote$'); await espera(500);
    await page.addStyleTag({ content: '.acn-kb-corpo{max-height:none!important;overflow:visible!important}' });
    await espera(300);
    // alta o bastante para o cartão caber sem passar por baixo da barra do alto
    await alturaTotal(page, 1800);
    await page.evaluate(() => { const c = document.querySelector('.acn-kb-lote'); if (c) c.scrollIntoView({ block: 'center' }); });
    await espera(300);
    await foto(page, '09-cartao-do-lote', { el: '.acn-kb-lote' });
    await alturaTotal(page, 950);
    await recorte(page, '09b-lote-aberto-botoes', () => { const o = [...document.querySelectorAll('.acn-kb-lote-os')][0]; if (!o) return null; o.scrollIntoView({ block: 'center' }); const r = o.getBoundingClientRect(); return { x: Math.max(0, r.left - 10), y: Math.max(0, r.top - 10), width: r.width + 20, height: r.height + 20 }; });
    await page.evaluate(() => { const s = [...document.querySelectorAll('style')].find(x => x.textContent.includes('acn-kb-corpo{max-height:none')); if (s) s.remove(); });
    await clicaTexto(page, '.acn-kb-lote > button', '^Fechar o lote$'); await espera(300);

    // resumo da OS
    await page.evaluate(() => { const k = [...document.querySelectorAll('.acn-kb-card:not(.acn-kb-lote)')].find(x => x.innerText.includes('OS-0112')); if (k) k.querySelector('.acn-kb-equip').click(); });
    await espera(700);
    await modalFoto(page, '10-resumo-da-os', 1120, '.acn-opl');
    await alturaTotal(page, 1500);
    await recorte(page, '10b-resumo-topo', () => { const m = [...document.querySelectorAll('.acn-opl')].pop(); if (!m) return null; const r = m.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: Math.min(1000, r.height) }; });
    await alturaTotal(page, 950);
    await fecha(page);

    // lista
    await clicaTexto(page, 'button, [role=radio], label', '^Lista$'); await espera(700);
    await page.evaluate(() => document.querySelector('table.acn-tabela:not([aria-label])').scrollIntoView({ block: 'start' }));
    await espera(300);
    await foto(page, '11-lista', { clip: { x: 0, y: 70, width: 1500, height: 880 } });
    await clicaTexto(page, 'button, [role=radio], label', '^Kanban$'); await espera(500);

    // janelas de cada passo
    const janela = async (numero, botao, nome, seletor = 'button') => {
      await page.evaluate(() => document.querySelector('.acn-kb').scrollIntoView({ block: 'start' }));
      const r = await noCartao(page, numero, seletor, botao); console.log(nome, r);
      await espera(700);
      await modalFoto(page, nome);
    };
    await janela('OS-0103', '^Enviar$', '12-enviar-orcamento'); await fecha(page);
    await janela('OS-0104', '^Aprovar$', '13-aprovacao-do-orcamento');
    await clicaTexto(page, '.modal-box button', '^REPROVAR$'); await espera(500); await modalFoto(page, '14-reprovacao'); await fecha(page);
    await janela('OS-0111', '^Itens$', '15-itens-da-cotacao'); await fecha(page);
    await janela('OS-0112', '^Aprovado$', '16-aprovacao-da-cotacao'); await fecha(page);
    await janela('OS-0114', 'Aceite SAC', '17-aceite-sac'); await fecha(page);
    await janela('OS-0117', 'Enviar ao Fiscal — informar seriais', '18-enviar-para-fiscal-seriais'); await fecha(page);
    await janela('OS-0107', 'Enviar ao Fiscal', '19-enviar-ao-fiscal'); await fecha(page);
    await janela('OS-0109', '^Entrega — assinatura e fotos$', '20-entrega'); await fecha(page);
    await janela('OS-0101', 'Acomp', '21-acompanhamento'); await fecha(page);

    // itens do menu ⋯
    const menuItem = async (numero, item, nome, altura, seletor) => {
      await page.evaluate(() => document.querySelector('.acn-kb').scrollIntoView({ block: 'start' }));
      await noCartao(page, numero, 'button', 'Mais ações da OS'); await espera(400);
      const ok = await page.evaluate((item) => { const b = [...document.querySelectorAll('[role=menu] [role=menuitem]')].find(x => x.innerText.trim() === item); if (b) b.click(); return !!b; }, item);
      console.log(nome, ok); await espera(700);
      await modalFoto(page, nome, altura || 1300, seletor || '.modal-box');
    };
    await menuItem('OS-0106', 'Responsável', '22-responsavel'); await fecha(page);
    await menuItem('OS-0107', 'Financeiro', '23-financeiro'); await fecha(page);
    await menuItem('OS-0106', 'Compras', '24-compras-da-os', 1500); await fecha(page);
    await menuItem('OS-0106', 'Anexar', '25-anexar-arquivos'); await fecha(page);
    await menuItem('OS-0105', 'Mover para Em Execução', '26-mover-iniciar-execucao'); await fecha(page);
    await menuItem('OS-0107', 'Entregar sem nota (cortesia)', '27-cortesia-sem-nota-pergunta', 700, '.acn-dialogo');
    await fecha(page);
    await menuItem('OS-0102', 'Cancelar OS', '28-cancelar-os-motivo', 700, '.acn-dialogo'); await fecha(page);

    // registrar atendimento já realizado (lote)
    await page.evaluate(() => { const c = document.querySelector('.acn-kb-lote'); if (c) c.scrollIntoView({ block: 'center' }); });
    await clicaTexto(page, '.acn-kb-lote > button', 'Registrar atendimento já realizado'); await espera(700);
    await defineCampo(page, '#registro-executor', 'Técnico Exemplo (oficina parceira)');
    await defineCampo(page, '#registro-observacao', 'Revisão da prussiana feita no pátio da Defesa Civil; nenhuma peça trocada.');
    await espera(300);
    await modalFoto(page, '29-registrar-atendimento-ja-realizado', 1100);
    await fecha(page);
    // passagens em lote (M4, 03/11/2026): a mesma passagem para as OS marcadas do lote
    await page.evaluate(() => { const c = document.querySelector('.acn-kb-lote'); if (c) c.scrollIntoView({ block: 'center' }); });
    await clicaTexto(page, '.acn-kb-lote > button', 'Passar as OS do lote'); await espera(700);
    await modalFoto(page, '29b-passar-as-os-do-lote', 1100);
    await fecha(page);
    // registrar pelo menu de uma OS só
    await menuItem('OS-0111', 'Registrar atendimento já realizado', '30-registrar-atendimento-uma-os', 900); await fecha(page);

    // arrastar o cartão para outra coluna (janela de escolha)
    const arrastou = await page.evaluate(async () => {
      const k = [...document.querySelectorAll('.acn-kb-card:not(.acn-kb-lote)')].find(x => x.innerText.includes('OS-0104'));
      const col = [...document.querySelectorAll('.acn-kb-col')].find(c => /EM ANDAMENTO/i.test(c.innerText.slice(0, 40)));
      if (!k || !col) return false;
      const dt = new DataTransfer();
      k.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
      await new Promise(r => setTimeout(r, 200));
      col.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      col.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      return true;
    });
    console.log('arrastou', arrastou); await espera(700);
    await modalFoto(page, '31-mover-escolher-o-passo', 800); await fecha(page);
    // o quadro com a coluna destacada durante o arraste
    await page.evaluate(() => document.querySelector('.acn-kb').scrollIntoView({ block: 'start' }));
    await page.evaluate(() => { const k = [...document.querySelectorAll('.acn-kb-card:not(.acn-kb-lote)')].find(x => x.innerText.includes('OS-0104')); k.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: new DataTransfer() })); });
    await espera(400);
    await alturaTotal(page, 1900); await foto(page, '32-arrastando-o-cartao', { el: '.acn-kb' }); await alturaTotal(page, 950);
    await page.evaluate(() => { const k = [...document.querySelectorAll('.acn-kb-card')].find(x => x.innerText.includes('OS-0104')); if (k) k.dispatchEvent(new DragEvent('dragend', { bubbles: true })); });

    // Nova OS
    await page.evaluate(() => window.scrollTo(0, 0));
    await clicaTexto(page, 'button', '^Nova OS$'); await espera(900);
    await alturaTotal(page, 2400);
    await foto(page, '33-nova-os-janela-inteira', { el: '.modal-box' });
    await blocoDaJanela(page, '34a-nova-os-classificacao', 'Classificação');
    await blocoDaJanela(page, '34b-nova-os-equipamentos', 'Equipamento');
    await blocoDaJanela(page, '34c-nova-os-observacoes', 'Observações Gerais');
    await blocoDaJanela(page, '34d-nova-os-cliente', 'Dados do Cliente');
    await blocoDaJanela(page, '34e-nova-os-prazos', 'Prazos');
    // M1 (03/11/2026): "Mais dados" recolhido e o "Falta:" perto do botão; depois abre para fotografar os blocos de dentro
    await foto(page, '34f0-nova-os-mais-dados-recolhido', { el: 'details.acn-mais-dados' });
    await foto(page, '34m-nova-os-rodape-falta', { el: '.modal-box .acn-modal-rodape' });
    await page.evaluate(() => { const d = document.querySelector('details.acn-mais-dados'); if (d && !d.open) d.querySelector('summary').click(); }); await espera(500);
    await alturaTotal(page, 3000);
    await blocoDaJanela(page, '34f-nova-os-acessorios', 'Acessórios');
    await blocoDaJanela(page, '34g-nova-os-fotos-e-arquivos', 'Fotos e Arquivos');
    await blocoDaJanela(page, '34h-nova-os-faturamento', 'Faturamento');
    await blocoDaJanela(page, '34i-nova-os-valores', 'Valores Financeiros');
    await blocoDaJanela(page, '34j-nova-os-vinculo-crm', 'Vínculo Comercial');
    // vários equipamentos: o quadro mostra a opção de criar uma OS para cada um (lote)
    await page.evaluate(() => { const q = [...document.querySelectorAll('.modal-box input[type=number]')].find(x => x.max === '20'); if (q) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(q, '3'); q.dispatchEvent(new Event('input', { bubbles: true })); q.dispatchEvent(new Event('change', { bubbles: true })); } });
    await espera(600);
    await blocoDaJanela(page, '34k-nova-os-varios-equipamentos-lote', 'Equipamentos');
    await page.evaluate(() => { const q = [...document.querySelectorAll('.modal-box input[type=number]')].find(x => x.max === '20'); if (q) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(q, '1'); q.dispatchEvent(new Event('input', { bubbles: true })); q.dispatchEvent(new Event('change', { bubbles: true })); } });
    // categoria com despesas de campo
    await selecionaOpcao(page, 'Categoria', 'Serviço Externo'); await espera(500);
    await blocoDaJanela(page, '34l-nova-os-despesas-de-campo', 'Despesas de Campo');
    // OS de veículo
    await page.evaluate(() => { const l = [...document.querySelectorAll('.acn-sac-opcao')].find(x => /OS de Veículo/i.test(x.innerText)); if (l) l.querySelector('input').click(); });
    await espera(600);
    await blocoDaJanela(page, '35a-nova-os-classificacao-veiculo', 'Classificação');
    await blocoDaJanela(page, '35b-nova-os-manutencao-veicular', 'Manutenção Veicular');
    // Garantia: a ficha é a porta de entrada
    await selecionaOpcao(page, 'Tipo', 'Garantia'); await espera(900);
    await blocoDaJanela(page, '35c-nova-os-garantia-escolher-ficha', 'Atendimento de garantia');
    await page.evaluate(() => { const sel = [...document.querySelectorAll('.modal-box select')].find(x => x.getAttribute('aria-label') === 'Atendimento de garantia'); if (sel && sel.options.length > 1) { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, sel.options[1].value); sel.dispatchEvent(new Event('change', { bubbles: true })); } });
    await espera(900);
    await blocoDaJanela(page, '35d-nova-os-garantia-ficha-escolhida', 'Atendimento de garantia');
    await blocoDaJanela(page, '35e-nova-os-classificacao-garantia', 'Classificação');
    await alturaTotal(page, 950);
    await fecha(page);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => x.getAttribute('aria-label') === 'Fechar'); if (b) b.click(); });
    await espera(400);
  }

  if (quer('nfc')) {
    await clicaTexto(page, 'button, [role=tab]', '^Chamados NFC$'); await espera(1500);
    await page.evaluate(() => { const a = document.querySelector('.acn-sac-abas'); if (a) a.scrollIntoView({ block: 'start' }); });
    await (async (page, nome) => recorte(page, nome, () => { const a = document.querySelector('.acn-sac-abas'); if (!a) return null; const ra = a.getBoundingClientRect(); let fim = ra.bottom; for (let n = a.nextElementSibling; n; n = n.nextElementSibling) fim = Math.max(fim, n.getBoundingClientRect().bottom); return { x: 0, y: Math.max(0, ra.top - 8), width: 1500, height: Math.min(window.innerHeight - Math.max(0, ra.top - 8) - 4, fim - ra.top + 16) }; }))(page, '40-chamados-nfc');
    await clicaTexto(page, '.acn-nfc-card button', '^Notas$'); await espera(600);
    await modalFoto(page, '41-chamado-nfc-notas', 800); await fecha(page);
  }

  if (quer('garantia')) {
    await clicaTexto(page, 'button, [role=tab]', '^Garantia$'); await espera(1800);
    await page.evaluate(() => { const a = document.querySelector('.acn-sac-abas'); if (a) a.scrollIntoView({ block: 'start' }); });
    await (async (page, nome) => recorte(page, nome, () => { const a = document.querySelector('.acn-sac-abas'); if (!a) return null; const ra = a.getBoundingClientRect(); let fim = ra.bottom; for (let n = a.nextElementSibling; n; n = n.nextElementSibling) fim = Math.max(fim, n.getBoundingClientRect().bottom); return { x: 0, y: Math.max(0, ra.top - 8), width: 1500, height: Math.min(window.innerHeight - Math.max(0, ra.top - 8) - 4, fim - ra.top + 16) }; }))(page, '50-garantia-lista');
    // nova ficha
    await clicaTexto(page, 'button', 'Novo atendimento'); await espera(800);
    await modalFoto(page, '51-garantia-nova-ficha', 1500);
    await clicaTexto(page, '.modal-box button', '^Cancelar$'); await espera(400);
    // detalhe GAR-0002 (sem avaliação) com o formulário da avaliação aberto
    const abre = async (numero) => { await page.evaluate((numero) => { const l = [...document.querySelectorAll('.acn-gar-linha')].find(x => x.innerText.includes(numero)); if (l) l.click(); }, numero); await espera(900); };
    await abre('GAR-0002');
    await alturaTotal(page, 1700);
    await foto(page, '52-garantia-ficha-sem-avaliacao', { el: '.modal-box' });
    await recorte(page, '52b-garantia-ficha-topo', () => { const m = [...document.querySelectorAll('.modal-box')].pop(); const s = m && m.querySelector('.acn-gar-secao'); if (!m || !s) return null; const a = m.getBoundingClientRect(), b = s.getBoundingClientRect(); return { x: a.left, y: a.top, width: a.width, height: b.top - a.top }; });
    await clicaTexto(page, '[data-secao=avaliacao] button', 'Registrar avaliação'); await espera(700);
    await foto(page, '53-garantia-registrar-avaliacao', { el: '[data-secao=avaliacao]' });
    await alturaTotal(page, 950);
    await fecha(page); await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => /^Fechar$/.test(x.innerText.trim())); if (b) b.click(); }); await espera(500);
    // detalhe GAR-0001 completo
    await abre('GAR-0001');
    await alturaTotal(page, 4200);
    await foto(page, '54-garantia-ficha-completa', { el: '.modal-box' });
    for (const [sec, nome] of [['projeto', '55-garantia-projeto-de-origem'], ['avaliacao', '56-garantia-avaliacao'], ['fornecedor', '57-garantia-fornecedor'], ['custos', '58-garantia-custos'], ['cliente', '59-garantia-alinhamento'], ['direcao', '60-garantia-direcao'], ['execucao', '61-garantia-quem-executa'], ['ordens', '62-garantia-ordens'], ['pecas', '63-garantia-pecas-compras'], ['pecasgar', '64-garantia-pecas-envio-retorno'], ['apontamentos', '65-garantia-apontamentos']]) {
      await foto(page, nome, { el: `[data-secao=${sec}]` });
    }
    await foto(page, '66-garantia-historico', { el: '.modal-box .acn-modal-corpo > details.acn-dev-historico' });
    await foto(page, '67-garantia-rodape', { el: '.modal-box .acn-modal-rodape' });
    await alturaTotal(page, 950);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => /^Fechar$/.test(x.innerText.trim())); if (b) b.click(); }); await espera(500);
    // GAR-0004: fora da garantia, autorização esperando a direção
    await abre('GAR-0004');
    await alturaTotal(page, 2600);
    await foto(page, '68-garantia-fora-da-garantia', { el: '.modal-box' });
    await alturaTotal(page, 950);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => /^Fechar$/.test(x.innerText.trim())); if (b) b.click(); }); await espera(500);
    // filtros e busca
    await foto(page, '69-garantia-filtros', { el: '.acn-filtros' });
    // relatório semanal
    await clicaTexto(page, 'button', 'Relatório semanal'); await espera(1000);
    await modalFoto(page, '70-garantia-relatorio-semanal', 1500); await fecha(page);
  }

  if (quer('cad')) {
    await clicaTexto(page, 'button, [role=tab]', '^Cadastros$'); await espera(1200);
    await page.evaluate(() => { const a = document.querySelector('.acn-sac-abas'); if (a) a.scrollIntoView({ block: 'start' }); });
    await (async (page, nome) => recorte(page, nome, () => { const a = document.querySelector('.acn-sac-abas'); if (!a) return null; const ra = a.getBoundingClientRect(); let fim = ra.bottom; for (let n = a.nextElementSibling; n; n = n.nextElementSibling) fim = Math.max(fim, n.getBoundingClientRect().bottom); return { x: 0, y: Math.max(0, ra.top - 8), width: 1500, height: Math.min(window.innerHeight - Math.max(0, ra.top - 8) - 4, fim - ra.top + 16) }; }))(page, '80-cadastros-equipamentos');
    await clicaTexto(page, 'button, label, [role=radio]', 'Categorias'); await espera(700);
    await (async (page, nome) => recorte(page, nome, () => { const a = document.querySelector('.acn-sac-abas'); if (!a) return null; const ra = a.getBoundingClientRect(); let fim = ra.bottom; for (let n = a.nextElementSibling; n; n = n.nextElementSibling) fim = Math.max(fim, n.getBoundingClientRect().bottom); return { x: 0, y: Math.max(0, ra.top - 8), width: 1500, height: Math.min(window.innerHeight - Math.max(0, ra.top - 8) - 4, fim - ra.top + 16) }; }))(page, '81-cadastros-categorias');
    await clicaTexto(page, 'button, label, [role=radio]', 'Tipos de Serviço'); await espera(700);
    await (async (page, nome) => recorte(page, nome, () => { const a = document.querySelector('.acn-sac-abas'); if (!a) return null; const ra = a.getBoundingClientRect(); let fim = ra.bottom; for (let n = a.nextElementSibling; n; n = n.nextElementSibling) fim = Math.max(fim, n.getBoundingClientRect().bottom); return { x: 0, y: Math.max(0, ra.top - 8), width: 1500, height: Math.min(window.innerHeight - Math.max(0, ra.top - 8) - 4, fim - ra.top + 16) }; }))(page, '82-cadastros-tipos-de-servico');
  }

  console.log('gravações bloqueadas/simuladas:', s.gravacoes.length, '| erros de console:', s.consoleErros.length);
  if (s.consoleErros.length) console.log(s.consoleErros.slice(0, 5));
  await s.browser.close();
})().catch(e => { console.error('FALHOU', e); process.exit(1); });
