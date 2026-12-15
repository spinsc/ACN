// "Reabrir meu kit" (Onda 2 do Almoxarifado, item 2.6, 15/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada:
//   A. o bloco lista só os kits do setor que ainda se reabrem (últimos 7 dias; "todos" traz os antigos)
//   B. o motivo é obrigatório; a gravação confere a etapa e o kit de antes; grava o histórico e avisa o PCP
//   C. a OP que mudou de etapa: avisa em vermelho e não grava mais nada
//   D. leitura recusada vira faixa vermelha, nunca "nenhum kit"
//   E. o aviso ao PCP que não sai fica em vermelho (a OP já voltou à fila)
//   F. layout em celular e tablet
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_reabrir_kit.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const desc = (url) => { try { return decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { return String(url); } };
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const haDias = (n) => new Date(Date.now() - n * 86400000).toISOString();

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Inicio Producao', status_almox: 'Kit OK', obs_almox: null,
  responsavel_almox: 'ZZ ALMOX', status_bom: 'BOM Liberado', itens_vendidos: [], bom_itens: [], kit_conferencia: null, saida_conjunta_id: null, pausa_comercial_em: null, veiculo_id: null,
  data_chegada_pcp: '2026-11-02T12:00:00.000Z', partes_adaptacao: null, excluida_em: null };
const op = (n, opl, extra) => ({ ...base, id: uuid(940 + n), opl, opl_norm: opl.toLowerCase(), cliente_nome: `ZZCLIENTE ${n}`, data_entrada: dia(-12), data_prevista_entrega: dia(9), modelo: 'ZZ RANGER', data_kiting: haDias(0.1), ...extra });
const OP1 = op(1, 'A9821.2612');
const OP2 = op(2, 'A9822.2612', { status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Liberado com Pendencia', data_kiting: haDias(3), obs_almox: 'Diferença com a BOM — ZZ parafuso' });
const OP3 = op(3, 'A9823.2612', { data_kiting: haDias(20) });
const OP4 = op(4, 'A9824.2612', { tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', itens_vendidos: [{ nome: 'ZZ RADIO', quantidade: 1, setor: 'Telecom' }], data_kiting: haDias(1) });   // é do Telecom: não aparece no Almoxarifado

const USUARIOS = [{ id: uuid(901), nome: 'ZZ RESPONSAVEL PCP', ativo: true, perfil: 'Admin', abas_permitidas: [] }, { id: uuid(902), nome: 'ZZ COM ABA PCP', ativo: true, perfil: 'Gerente', abas_permitidas: ['pcp'] }];
const RESPONSAVEIS = [{ perfil: 'PCP', usuario_id: uuid(901) }];

const estado = { lerRecusada: false, patchVazio: false, semUsuarios: false, lidas: [] };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  const u = desc(url);
  if (/\/rest\/v1\/auth_usuarios\?/.test(u) && /abas_permitidas/.test(u) && /ativo=eq\.true/.test(u)) return estado.semUsuarios ? { status: 500, body: { message: 'falha simulada' } } : { body: USUARIOS };
  if (/\/rest\/v1\/notificacoes_responsaveis\?/.test(u)) return { body: RESPONSAVEIS };
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    // o bloco de kits fechados: etapas do PCP/Produção E kit fechado
    if (/status_almox=in\./.test(u) && /Kit OK - Aguardando PCP/.test(u) && /select=\*/.test(u) && /Liberado com Pendencia/.test(u)) {
      estado.lidas.push(u);
      if (estado.lerRecusada) return { status: 500, body: { message: 'falha simulada' } };
      return { body: /data_kiting=gte\./.test(u) ? [OP1, OP2, OP4] : [OP1, OP2, OP3, OP4] };
    }
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: [] };
    return { body: obj ? null : [] };
  }
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return estado.patchVazio ? { body: [] } : { body: [{ id: (url.match(/[?&]id=eq\.([^&]+)/) || [])[1] }] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};
const corpo = (g) => { try { return JSON.parse(g.corpo || '{}'); } catch (e) { return {}; } };
const tudoDe = (t, re) => t.gravacoes.filter(g => re.test(g.url)).map(corpo).flatMap(c => (Array.isArray(c) ? c : [c]));
const patches = (t) => t.gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(g.url));
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => a.innerText.replace(/\s+/g, ' ')).join(' | '));
const bloco = (page) => page.evaluate(() => { const b = document.querySelector('[data-teste="kits-fechados"]'); return b ? { texto: b.innerText.replace(/\s+/g, ' ').trim(), linhas: [...b.querySelectorAll('tbody tr')].map(x => x.innerText.replace(/\s+/g, ' ').trim()) } : null; });
const clicarNoBloco = (page, re) => page.evaluate((s) => { const b = [...document.querySelectorAll('[data-teste="kits-fechados"] button')].find(x => new RegExp(s, 'i').test(x.innerText) && !x.disabled); if (!b) return false; b.click(); return true; }, re);
const dialogo = async (page) => { await page.waitForSelector('.acn-dialogo', { timeout: 8000 }); return page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' ')); };
// o campo ganha o foco 30 ms depois de a janela abrir (Feedback.tsx): sem esperar, as primeiras letras se perdem
const digitarNoDialogo = async (page, texto) => { await espera(300); await page.click('.acn-dialogo-campo'); await page.type('.acn-dialogo-campo', texto); };
const okDoDialogo = async (page) => { await page.click('.acn-dialogo-btn.primario'); await espera(400); };
const reabrirOp = async (page, linhaTexto, motivo) => {
  const clicou = await page.evaluate((t) => { const tr = [...document.querySelectorAll('[data-teste="kits-fechados"] tbody tr')].find(x => x.innerText.includes(t)); const b = tr && [...tr.querySelectorAll('button')].find(x => /Reabrir meu kit/.test(x.innerText)); if (!b) return false; b.click(); return true; }, linhaTexto);
  if (!clicou) return false;
  await dialogo(page);
  await digitarNoDialogo(page, motivo);
  await okDoDialogo(page);
  return true;
};

(async () => {
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    confere('o bloco existe, fechado, e não lê nada enquanto fechado', !!(await bloco(page)) && estado.lidas.length === 0 && (await bloco(page)).linhas.length === 0, estado.lidas.length);
    confere('abre o bloco', await clicarNoBloco(page, 'Reabrir um kit que já fechei')); await espera(1500);
    let b = await bloco(page);
    confere('lista só os kits do Almoxarifado dos últimos 7 dias (o do Telecom e o antigo não)', b && b.linhas.length === 2 && /A9821\.2612/.test(b.linhas[0]) && /A9822\.2612/.test(b.linhas[1]) && !/A9824|A9823/.test(b.texto), b);
    confere('cada linha diz onde a OP está e há quantos dias o kit fechou', b && /esperando a Produção começar/.test(b.linhas[0]) && /hoje/.test(b.linhas[0]) && /esperando o PCP liberar/.test(b.linhas[1]) && /há 3 dia\(s\) · com pendência/.test(b.linhas[1]), b && b.linhas);
    confere('a leitura foi pelas etapas e pelo kit fechado, só dos últimos 7 dias', estado.lidas.length === 1 && /data_kiting=gte\./.test(estado.lidas[0]), estado.lidas);
    await page.screenshot({ path: path.join(FOTOS, 'reabrir_bloco_desktop.png') });
    confere('"Mostrar todos" traz também o antigo', await clicarNoBloco(page, 'Mostrar todos')); await espera(1500);
    b = await bloco(page);
    confere('com todos: o antigo entra (20 dias), o do Telecom continua de fora', b && b.linhas.length === 3 && /A9823\.2612/.test(b.linhas[2]) && !/A9824/.test(b.texto), b && b.linhas);
    await clicarNoBloco(page, 'Só os últimos 7 dias'); await espera(1200);

    // ── B. reabrir ──
    t.gravacoes.length = 0;
    confere('"Reabrir meu kit" abre o pedido do motivo', await page.evaluate(() => { const tr = [...document.querySelectorAll('[data-teste="kits-fechados"] tbody tr')].find(x => x.innerText.includes('A9821.2612')); const b = tr && [...tr.querySelectorAll('button')].find(x => /Reabrir meu kit/.test(x.innerText)); if (!b) return false; b.click(); return true; }));
    const d1 = await dialogo(page);
    confere('o pedido diz a OP e o que acontece', /A9821\.2612/.test(d1) && /separação como estava/.test(d1) && /PCP é avisado/.test(d1), d1);
    await digitarNoDialogo(page, 'ab'); await okDoDialogo(page); await espera(400);
    confere('motivo curto: avisa e não grava', /Escreva o motivo/.test(await avisos(page)) && t.gravacoes.length === 0, await avisos(page));
    confere('com o motivo, ainda pede a confirmação (e mostra o motivo)', await reabrirOp(page, 'A9821.2612', 'serial trocado na unidade 2'));
    const d2 = await dialogo(page);
    confere('a confirmação repete o motivo', /Reabrir o kit da OP A9821\.2612/.test(d2) && /serial trocado na unidade 2/.test(d2), d2);
    await okDoDialogo(page); await espera(3000);
    const p = patches(t);
    const pc = p.length ? corpo(p[0]) : {};
    const urlP = p.length ? desc(p[0].url) : '';
    confere('grava na OP: volta à fila, kit aberto, observação com quem e por quê', p.length === 1 && pc.status_geral === 'Aguardando Almox' && pc.status_almox === null && /^Kit reaberto por ZZTESTE: serial trocado na unidade 2$/.test(pc.obs_almox || ''), pc);
    confere('a gravação confere a etapa e o kit de antes e que a OP não está pausada', /id=eq\./.test(urlP) && /status_geral=eq\.Aguardando Inicio Producao/.test(urlP) && /status_almox=eq\.Kit OK/.test(urlP) && /pausa_comercial_em=is\.null/.test(urlP), urlP);
    const hist = tudoDe(t, /logs_movimentacao_opl/)[0] || {};
    confere('o histórico diz a etapa em que a OP estava e o motivo', /Kit reaberto pelo Almoxarifado \(ZZTESTE\), que estava em "Aguardando Inicio Producao"\. Motivo: serial trocado na unidade 2/.test(hist.evento || '') && hist.status_novo === 'Aguardando Almox', hist);
    const men = tudoDe(t, /\/rest\/v1\/mencoes/);
    confere('avisa o PCP (responsável e quem tem a aba), na aba do PCP', men.length === 2 && men.map(m => m.mencionado_nome).sort().join('|') === 'ZZ COM ABA PCP|ZZ RESPONSAVEL PCP' && men.every(m => m.aba_destino === 'pcp' && m.contexto_id === 'A9821.2612' && /Kit reaberto pelo Almoxarifado/.test(m.texto_trecho)), men.map(m => [m.mencionado_nome, m.aba_destino]));
    confere('deixa no andamento da OP', tudoDe(t, /\/rest\/v1\/op_acompanhamentos/).length === 1);
    confere('o aviso verde diz que voltou à fila', /reaberto: ela voltou para a fila/.test(await avisos(page)), await avisos(page));

    // ── C. a OP mudou de etapa ──
    estado.patchVazio = true; t.gravacoes.length = 0;
    await reabrirOp(page, 'A9822.2612', 'item errado'); await dialogo(page); await okDoDialogo(page); await espera(2500);
    confere('OP que mudou: avisa em vermelho que nada foi gravado e não grava histórico nem aviso', /mudou de etapa/.test(await avisos(page)) && /Nada foi gravado/.test(await avisos(page)) && t.gravacoes.every(g => g.metodo === 'PATCH'), { av: await avisos(page), g: t.gravacoes.map(g => g.url) });
    estado.patchVazio = false;

    // ── E. o aviso ao PCP que não sai ──
    estado.semUsuarios = true; t.gravacoes.length = 0;
    await reabrirOp(page, 'A9822.2612', 'item errado de novo'); await dialogo(page); await okDoDialogo(page); await espera(3000);
    const corpoTela = await page.evaluate(() => document.body.innerText);
    confere('a OP voltou, mas o aviso ao PCP que não saiu aparece em vermelho', patches(t).length === 1 && /aviso ao PCP NÃO saiu/.test(corpoTela) && tudoDe(t, /\/rest\/v1\/mencoes/).length === 0, corpoTela.slice(0, 200));
    estado.semUsuarios = false;

    // ── D. leitura recusada ──
    estado.lerRecusada = true;
    await clicarNoBloco(page, 'Atualizar'); await espera(1800);
    b = await bloco(page);
    confere('leitura recusada: faixa vermelha e nenhuma frase de "nenhum kit"', b && /Não foi possível ler os kits fechados/.test(b.texto) && /NÃO quer dizer/.test(b.texto) && !/Nenhum kit fechado/.test(b.texto) && b.linhas.length === 0, b && b.texto);
    estado.lerRecusada = false;
    await clicarNoBloco(page, 'Tentar de novo'); await espera(1800);
    confere('"Tentar de novo" traz a lista de volta (os 2 dos últimos 7 dias)', (await bloco(page)).linhas.length === 2);

    // ── F. layout ──
    for (const [nome, larg, alt, toque] of [['celular', 390, 844, true], ['tablet', 768, 1024, false]]) {
      await page.setViewport({ width: larg, height: alt, isMobile: toque, hasTouch: toque, deviceScaleFactor: 1 });
      await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
      await clicarNoBloco(page, 'Reabrir um kit que já fechei'); await espera(1500);
      await page.evaluate(() => document.querySelector('[data-teste="kits-fechados"]').scrollIntoView());
      const c = await page.evaluate(() => { const b = document.querySelector('[data-teste="kits-fechados"]'); const larg = window.innerWidth; const r = b ? b.getBoundingClientRect() : null; return r ? { larg, doc: document.documentElement.scrollWidth, direita: Math.round(r.right), esquerda: Math.round(r.left), linhas: b.querySelectorAll('tbody tr').length } : null; });
      confere('layout ' + nome + ': o bloco abre, mostra as linhas e cabe na largura', c && c.linhas === 2 && c.direita <= c.larg + 1 && c.esquerda >= -1 && c.doc <= c.larg + 1, c);
      await page.screenshot({ path: path.join(FOTOS, 'reabrir_bloco_' + nome + '.png') });
    }
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
