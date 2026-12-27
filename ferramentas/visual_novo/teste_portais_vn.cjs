// Aparência dos dois portais do cliente (etapa 29), com veículo, chamados e PIN INVENTADOS; nenhum pedido sai do computador. O que cada página pede e como responde: ferramentas/teste_portais.
//   BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_portais_vn.cjs      FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path'), puppeteer = require('puppeteer-core'), { medir } = require('./medir.cjs');
const BASE = process.env.BASE || 'http://localhost:5230/ACN/', FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = []; const confere = (n, ok, x) => { if (ok) certos++; else erros.push(n + (x !== undefined ? ' → ' + JSON.stringify(x).slice(0, 500) : '')); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
const V = { chassi: '9BWZZZ377VT004251', placa: 'ABC1D23', modelo: 'Caminhonete de Exemplo Cabine Dupla 4x4 com nome bem comprido', orgao_cliente: 'Prefeitura Municipal de Exemplo do Vale Azul', opl_numero: 'A9999.2612', data_entrega: '2026-01-10', data_fim_garantia: '2099-01-01', manual_pdf_url: 'https://exemplo.invalid/manual.pdf' };
const CH = ['Aberto', 'Em Atendimento', 'Concluído', 'Cancelado'].map((status, i) => ({ created_at: '2026-11-0' + (i + 1) + 'T10:00:00Z', nome_solicitante: i ? 'Pessoa de Exemplo ' + i : null, status, contato_telefone: '(48) 99999-0000', descricao_defeito: 'A luz da barra não acende quando a sirene está ligada. '.repeat(i + 1), notas_atendimento: i === 2 ? 'Chicote trocado.' : null, atendido_por: i === 2 ? 'Técnico Exemplo' : null }));
const SERV = [{ item_servico: 'Barra sinalizadora de exemplo', categoria: 'Sinalização', descricao_tecnica: 'Ligada no positivo da chave.' }, { item_servico: 'Sirene', categoria: null, descricao_tecnica: null }];
const TAM = { computador: [1280, 800], tablet: [820, 1180, 1], celular: [390, 844, 1], pequeno: [320, 568, 1] };
async function rodar(nome, [width, height, toque]) {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox'] });
  const p = await b.newPage(), falhas = []; let v = V, chamados = CH, envio = { ok: true };
  p.on('pageerror', e => falhas.push(String(e))); p.on('dialog', d => d.accept());
  await p.setViewport({ width, height, isMobile: !!toque, hasTouch: !!toque }); await p.setRequestInterception(true);
  p.on('request', q => { const u = q.url(); if (!u.includes('supabase.co')) return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') ? q.continue() : q.abort(); if (q.method() === 'OPTIONS') return q.respond({ status: 204, headers: CORS });
    const f = (u.match(/rpc\/([a-z_]+)/) || [])[1], c = q.postData() ? JSON.parse(q.postData()) : {};
    const r = { portal_veiculo_por_token: v && { veiculo: v, chamados }, nfc_veiculo_por_chassi: v && { veiculo: v }, portal_abrir_chamado: envio, nfc_area_restrita: c.p_pin === '1234' ? { ok: true, opl_numero: V.opl_numero, servicos: SERV, chamados } : { ok: false, motivo: 'pin', restantes: 4 } }[f];
    q.respond({ status: 200, headers: CORS, body: JSON.stringify(f ? r : [{ chave: 'nfc_nome_empresa', valor: 'ACN Sinal Verde' }]) }); });
  const ver = async (cena, raiz = 'body') => { await espera(320); const n = nome + ' ' + cena; if (FOTOS) await p.screenshot({ path: path.join(FOTOS, n.replace(/ /g, '-') + '.png'), fullPage: !/janela|pin/.test(cena) }); const m = await medir(p, raiz); confere(n + ': medidas', !m.length, m); };
  const abre = u => p.goto(BASE + u, { waitUntil: 'networkidle0' }), estilo = (s, k) => p.$eval(s, (e, k) => getComputedStyle(e)[k], k);
  // portal
  await abre('portal.html?token=x'); await ver('portal');
  confere(nome + ' portal: garantia, placa, os três botões e os quatro chamados', await p.evaluate(() => /Garantia Ativa/.test(document.getElementById('badge-garantia').textContent) && /ABC1D23/.test(document.getElementById('v-placa').textContent) && [...document.querySelectorAll('.btn-acao')].filter(e => e.offsetWidth).length === 3 && document.querySelectorAll('.chamado-card').length === 4));
  await p.click('.btn-acao.principal'); await ver('portal janela', '.modal'); confere(nome + ' portal: o rótulo leva ao campo', await p.evaluate(() => { document.querySelector('label[for=f-desc]').click(); return document.activeElement.id === 'f-desc'; }));
  await p.click('#btn-enviar'); await ver('portal janela falta', '.modal'); confere(nome + ' portal: o aviso fica à vista', await p.evaluate(() => { const r = document.getElementById('msg-form').getBoundingClientRect(), m = document.querySelector('.modal').getBoundingClientRect(); return r.height > 0 && r.bottom <= m.bottom && r.top >= m.top; })); confere(nome + ' portal: cobra os campos', /obrigatórios/.test(await p.$eval('#msg-form', e => e.textContent)));
  await p.type('#f-nome', 'Pessoa'); await p.type('#f-tel', '48999998888'); await p.type('#f-desc', 'Exemplo'); await p.click('#btn-enviar'); await ver('portal janela ok', '.modal'); confere(nome + ' portal: diz que enviou', /Chamado enviado/.test(await p.$eval('#msg-form', e => e.textContent)));
  await abre('portal.html?token=x'); await p.click('.btn-acao.principal'); await p.click('.btn-fechar'); confere(nome + ' portal: o X fecha', (await estilo('#modal-overlay', 'display')) === 'none');
  await p.click('.btn-acao.principal'); await p.mouse.click(4, 4); confere(nome + ' portal: clicar fora fecha', (await estilo('#modal-overlay', 'display')) === 'none');
  v = { ...V, manual_pdf_url: null, data_fim_garantia: '2020-01-01', placa: null }; chamados = []; await abre('portal.html?token=x'); await ver('portal vencida');
  confere(nome + ' portal: vencida, sem manual e sem chamado', await p.evaluate(() => /Expirada/.test(document.body.innerText) && !document.getElementById('btn-manual').offsetWidth && /Nenhum chamado registrado/.test(document.body.innerText)));
  v = null; await abre('portal.html?token=x'); await ver('portal invalido'); confere(nome + ' portal: link inválido', /Link inválido/.test(await p.evaluate(() => document.body.innerText)));
  // veículo
  v = V; chamados = CH; await abre('veiculo.html?chassi=x'); await ver('veiculo'); confere(nome + ' veículo: a área restrita começa escondida', (await estilo('#area-restrita', 'display')) === 'none');
  await p.click('.btn-chamado'); await ver('veiculo janela', '#modal-chamado .modal-box'); await p.click('#modal-chamado .btn-cancel'); confere(nome + ' veículo: Cancelar fecha', (await estilo('#modal-chamado', 'display')) === 'none');
  await p.click('.btn-restrita'); await p.type('#inp-pin', '9'); await p.click('#modal-pin .btn-submit'); await ver('veiculo pin', '#modal-pin .modal-box'); confere(nome + ' veículo: PIN errado', /Restam 4 tentativas/.test(await p.$eval('#pin-erro', e => e.textContent)));
  await p.type('#inp-pin', '1234'); await p.keyboard.press('Enter'); await ver('veiculo restrita'); confere(nome + ' veículo: PIN certo abre serviços, chamados e dados', await p.evaluate(() => /Barra sinalizadora/.test(document.body.innerText) && document.querySelectorAll('.chamado-item').length === 4 && /A9999\.2612/.test(document.body.innerText)));
  v = { ...V, manual_pdf_url: null, data_fim_garantia: null }; await abre('veiculo.html?chassi=x'); await ver('veiculo sem manual'); confere(nome + ' veículo: sem manual e sem garantia', /Não disponível/.test(await p.evaluate(() => document.body.innerText)) && /Sem Informação de Garantia/.test(await p.evaluate(() => document.body.innerText)));
  v = null; await abre('veiculo.html?chassi=x'); await ver('veiculo nao achado'); await abre('veiculo.html'); await ver('veiculo sem codigo');
  confere(nome + ': nenhum erro de JavaScript', !falhas.length, falhas); await b.close();
}
Promise.all(Object.entries(TAM).map(([n, t]) => rodar(n, t))).then(() => { console.log(`${certos} de ${certos + erros.length} conferências passaram`); erros.forEach(e => console.log('FALHOU ' + e)); process.exit(erros.length ? 1 : 0); }).catch(e => { console.error(e); process.exit(2); });
