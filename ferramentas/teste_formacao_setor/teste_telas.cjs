// Formação de preços por setor (Etapa 17, onda 6e, 25/12/2026), nas telas: quem não vê a formação sabe que ela existe, sem preço; nunca "sem cotação". Tudo inventado, gravação bloqueada.
//   A. CRM: o selo e o filtro do quadro; a aba Cotações e a aba Formação de Preços do card (diz qual é e de quem); leitura recusada
//   B. Licitações: o selo e o filtro da lista; o quadro da formação dentro da licitação
//   C. Relatórios: "Markup Vendedor" só para Admin e gerentes, também pelo endereço
//   D. Cotações: o Admin marca o setor da formação inteira; gravação que não pega avisa; quem não é Admin não filtra por setor
//   E. Formação de Preços: renomear a categoria vai pela função do banco
//   F. Compras: o pedido diz qual formação está ligada, sem preço
//   H. O PDF que vai para a OP: sem custo, imposto, margem, lucro nem desconto
//   G. Desvincular a formação do card: o histórico entra antes; recusado, nada é desligado
// DIST=<pasta de um vite build> SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_formacao_setor/teste_telas.cjs [pasta das fotos]     (SO=A,B,…  PORTA=5198)
const fs = require('fs'), http = require('http'), os = require('os'), path = require('path');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
let servidor = null;
if (process.env.DIST) {
  const PORTA = Number(process.env.PORTA || 5198), RAIZ = path.resolve(process.env.DIST);
  servidor = http.createServer((q, r) => {
    const arq = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/^\/ACN\/?/, '') || 'index.html');
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || !fs.statSync(arq).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TIPOS[path.extname(arq)] || 'application/octet-stream' }); fs.createReadStream(arq).pipe(r);
  }).listen(PORTA, '127.0.0.1');
  process.env.BASE = `http://localhost:${PORTA}/ACN/`;
}
const { abrir: abrirNormal, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const CEL = !!process.env.CELULAR; const abrir = (o) => abrirNormal({ ...o, ...(CEL ? { largura: 390, altura: 844, toque: true } : {}) });   // CELULAR=1: só para olhar as fotos
const FOTOS = process.argv[2] || os.tmpdir(); const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('ok', nome); } else { falhas++; console.log('FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra).slice(0, 600)); } };
const cena = async (l, fazer) => { if (SO && !SO.includes(l)) return; const abertos = []; try { await fazer((t) => { abertos.push(t); return t; }); } catch (e) { falhas++; console.log('FALHA a cena ' + l + ' parou:', String(e && e.stack || e).slice(0, 500)); } for (const t of abertos) await t.browser.close().catch(() => {}); };
const uuid = (n) => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}`;
const pessoa = (perfil, abas) => ({ id: uuid(1), nome: 'ZZ Ana', email: 'zzteste@teste.local', ativo: true, perfil, abas_permitidas: abas, ver_valores: true });
const objeto = (r) => /pgrst\.object/.test(String(r.headers().accept || ''));
const dar = (r, l) => ({ body: objeto(r) ? l[0] || null : l });
const texto = (p, sel = 'body') => p.evaluate((s) => [...document.querySelectorAll(s)].map(x => x.innerText).join(' | ').replace(/\s+/g, ' '), sel);
const clicar = async (p, rotulo, dentro = 'body') => { const f = await p.evaluate((t, d) => { const b = [...document.querySelectorAll(d + ' button, ' + d + ' [role="tab"]')].find(x => x.offsetParent && x.innerText.replace(/\s+/g, ' ').trim().startsWith(t)); if (b) b.click(); return !!b; }, rotulo, dentro); await espera(700); return f; };
const opcoes = (p) => p.evaluate(() => [...document.querySelectorAll('select option')].map(o => o.textContent.trim()));
const alertas = (p) => p.evaluate(() => JSON.parse(sessionStorage.getItem('__alertas') || '[]').concat([...document.querySelectorAll('.acn-aviso')].map(a => a.innerText)).join(' | '));
const foto = (p, n) => p.screenshot({ path: path.join(FOTOS, `formacao_setor_${n}${CEL ? "_celular" : ""}.png`) }).catch(() => {});
const PRECO = /R\$\s*[1-9]|\d+,\d%/;

const LEAD = { id: uuid(10), funil: 'venda_direta', nome: 'Lead', tipo: 'lead', ordem: 2, cor: '#888', is_final: false };
const card = (n, titulo) => ({ id: uuid(n), titulo, estagio_id: LEAD.id, funil: 'venda_direta', tipo_licitacao: 'ordinaria', orgao: 'ZZ Órgão', participantes: [], nome_contato: 'ZZ', contato: '(48) 99999-0000', posicao: n, responsavel_nome: 'ZZ Ana', criado_em: '2026-12-01T12:00:00Z', atualizado_em: '2026-12-24T12:00:00Z' });
const CARDS = [card(21, 'ZZ Card de outro setor'), card(22, 'ZZ Card com a minha'), card(23, 'ZZ Card sem nenhuma')];
const formacao = (n, extra) => ({ id: uuid(n), nome: 'ZZ Formação ' + n, tipo: 'Pregão', empresa: 'ACN', status: 'ativa', versao: 1, versao_raiz_id: null, setor: null, parametros_globais: { lote_qtd: 1 }, desconto_maximo_pct: 0,
  itens: [{ produto: 'ZZ Sirene', qt: 1, custo_unit: 100, markup_pct: 100, tipo_calculo: 'CUSTO', moeda: 'REAL', grupo_nome: 'Item 1', lote_nome: 'Lote 1' }], criado_por: 'ZZ Ana', criado_em: '2026-12-20T12:00:00Z', atualizado_em: '2026-12-20T12:00:00Z', ...extra });
const MINHA = formacao(32, { crm_oportunidade_id: CARDS[1].id });
const ALHEIA = { id: uuid(31), nome: 'ZZ Proposta alheia', versao: 3, versao_raiz_id: null, status: 'ativa', vencedora: true, criado_em: '2026-12-20T12:00:00Z', criado_por: 'ZZ Bia', numero_cotacao: 'COT-1', orgao_cliente: 'ZZ Órgão' };
const LIC = (n, nome) => ({ id: uuid(n), numero: 'PE ' + n, nome_projeto: nome, orgao: 'ZZ Órgão', status: 'Em Andamento', tipo: 'Direta', data_disputa: '2027-01-10', criado_em: '2026-12-01T12:00:00Z', atualizado_em: '2026-12-24T12:00:00Z' });
const LICS = [LIC(41, 'ZZ Licitação de outro setor'), LIC(42, 'ZZ Licitação sem nenhuma')];
const VINCULOS = [{ id: 1, cotacao_id: ALHEIA.id, tipo: 'crm', processo_id: CARDS[0].id }, { id: 2, cotacao_id: MINHA.id, tipo: 'crm', processo_id: CARDS[1].id }, { id: 3, cotacao_id: ALHEIA.id, tipo: 'licitacao', processo_id: LICS[0].id }, { id: 4, cotacao_id: ALHEIA.id, tipo: 'crm', processo_id: CARDS[1].id }];
// o banco inventado faz o que a trava faz: a formação alheia tem vínculo e ficha, mas a linha dela NUNCA vem
const banco = (extra = () => null) => (url, r) => {
  const x = extra(url, r); if (x) return x;
  const eq = (c) => (new RegExp(`[?&]${c}=eq\\.([^&]+)`).exec(url) || [])[1]; const dentro = (c, v) => { const m = new RegExp(`[?&]${c}=in\\.\\(([^)]*)\\)`).exec(url); return !m || m[1].includes(v); };
  if (/\/rpc\/formacao_fichas/.test(url)) { const ids = JSON.parse(r.postData() || '{}').p_ids || []; return { body: [ALHEIA].filter(f => ids.includes(f.id)) }; }
  if (r.method() !== 'GET') return null;
  if (/\/rest\/v1\/cotacoes_precos_vinculos\?/.test(url)) return { body: VINCULOS.filter(v => (!eq('tipo') || v.tipo === eq('tipo')) && (!eq('processo_id') || v.processo_id === eq('processo_id')) && dentro('processo_id', v.processo_id)) };
  if (/\/rest\/v1\/cotacoes_precos\?/.test(url)) return dar(r, [MINHA].filter(f => (!eq('id') || f.id === eq('id')) && dentro('id', f.id) && (!eq('crm_oportunidade_id') || f.crm_oportunidade_id === eq('crm_oportunidade_id'))));
  if (/\/rest\/v1\/crm_estagios_funil/.test(url)) return { body: [LEAD] };
  if (/\/rest\/v1\/crm_oportunidades(_basico)?\?/.test(url)) return dar(r, CARDS.filter(c => !eq('id') || c.id === eq('id')));
  if (/\/rest\/v1\/licitacoes(_basico)?\?/.test(url)) return dar(r, LICS.filter(l => !eq('id') || l.id === eq('id')));
  return null;
};
const ir = async (t, destino, sel) => { await t.page.goto(BASE + destino, { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); if (sel) await t.page.waitForSelector(sel, { timeout: 30000 }); await espera(1500); };

(async () => {
  await cena('A', async (usar) => {
    const t = usar(await abrir({ usuario: pessoa('Licitações', ['crm', 'licitacoes']), simular: banco() })), p = t.page;
    await ir(t, '#/crm', '.acn-crm-card');
    const cartoes = await p.evaluate(() => [...document.querySelectorAll('.acn-crm-card')].map(c => c.innerText.replace(/\s+/g, ' ')));
    const de = (nome) => cartoes.find(c => c.includes(nome)) || '';
    confere('A quadro: o card com formação de outro setor diz que existe, sem número', /Tem preço, de outro setor/.test(de('ZZ Card de outro')) && !PRECO.test(de('ZZ Card de outro')), cartoes);
    confere('A quadro: o que a pessoa vê mostra o markup de sempre', /100,?\.?0%/.test(de('com a minha')) && !/outro setor/.test(de('com a minha')), cartoes);
    confere('A quadro: o card sem formação não ganha selo', !/outro setor|%/.test(de('sem nenhuma')), cartoes);
    const o = await opcoes(p);
    confere('A filtro: "De outro setor ou reservada (1)" e "Sem cotação (1)" contam separados', o.includes('De outro setor ou reservada (1)') && o.includes('Sem cotação (1)') && o.includes('Na meta (1)'), o);
    await foto(p, 'crm');
    await ir(t, '#/crm/card/' + CARDS[0].id, '.acn-crm-ab-abas'); await clicar(p, 'Cotações', '.acn-crm-ab-abas');
    confere('A aba Cotações: diz que tem, de outro setor', /Tem formação de preços, de outro setor/.test(await texto(p, '.acn-cot-vazio')) && !/Nenhuma cotação/.test(await texto(p, '.acn-cot-vazio')), await texto(p, '.acn-cot-vazio'));
    await clicar(p, 'Formação de Preços', '.acn-crm-ab-abas'); await p.waitForSelector('.acn-fp-corpo', { timeout: 20000 }); await espera(1200);
    const f = await texto(p, '.acn-fp-corpo');
    confere('A aba Formação: diz qual é, de quem e pede para não criar outra', /Tem formação de preços, de outro setor/.test(f) && /ZZ Proposta alheia v3 \(por ZZ Bia\)/.test(f) && /fica com duas/.test(f), f.slice(0, 500));
    confere('A abrir e olhar não grava nada (fora a lista das últimas vistas)', t.gravacoes.every(g => /visualizacoes_recentes/.test(g.url)), t.gravacoes.map(g => g.url));
    await foto(p, 'card_formacao');
    await ir(t, '#/crm/card/' + CARDS[2].id, '.acn-crm-ab-abas'); await clicar(p, 'Cotações', '.acn-crm-ab-abas');
    confere('A card sem formação continua "Nenhuma cotação"', /Nenhuma cotação vinculada a este card/.test(await texto(p, '.acn-cot-vazio')), await texto(p, '.acn-cot-vazio'));
    await ir(t, '#/crm/card/' + CARDS[1].id, '.acn-crm-ab-abas'); await clicar(p, 'Cotações', '.acn-crm-ab-abas');
    confere('A card com uma que vê e outra que não: mostra a dela e diz que há outra', /ZZ Formação 32/.test(await texto(p, '.acn-cot-cartao')) && /Além destas: Tem formação de preços/.test(await texto(p, '[data-teste="cotacoes-outro-setor"]')), await texto(p, '.acn-crm-ab-dir'));
    const ruins = await require('../visual_novo/medir.cjs').medir(p, '.acn-cot-cartao'); confere('A o cartão da cotação no card: contraste, letra e alvo', !ruins.length, ruins); await foto(p, 'card_cotacoes');
    await clicar(p, 'Gerar Proposta', '.acn-cot-cartao'); confere('A Gerar Proposta abre por cima do card', await p.evaluate(() => { const x = document.querySelector('#cot-prazo')?.getBoundingClientRect(); return !!x && document.elementFromPoint(x.left + 5, x.top + 5)?.id === 'cot-prazo'; })); await clicar(p, 'Cancelar', '.acn-cot-ov-desc');
    confere('A sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
    const u = usar(await abrir({ usuario: pessoa('Licitações', ['crm', 'licitacoes']), simular: banco((url) => (/\/rpc\/formacao_fichas/.test(url) ? { status: 500, body: { message: 'recusa inventada' } } : null)) }));
    await ir(u, '#/crm/card/' + CARDS[0].id, '.acn-crm-ab-abas'); await clicar(u.page, 'Formação de Preços', '.acn-crm-ab-abas'); await u.page.waitForSelector('.acn-fp-corpo', { timeout: 20000 }); await espera(1200);
    confere('A ficha recusada: diz que não leu, não que não existe', /Não foi possível ler as formações deste processo \(recusa inventada\)/.test(await texto(u.page, '.acn-fp-corpo')), (await texto(u.page, '.acn-fp-corpo')).slice(0, 300));
  });
  await cena('B', async (usar) => {
    const t = usar(await abrir({ usuario: pessoa('Licitações', ['licitacoes']), simular: banco() })), p = t.page;
    await ir(t, '#/licitacoes?status=todas&tipo=todos', '.acn-licv-linha');
    await foto(p, 'licitacoes'); const l = await p.evaluate(() => [...document.querySelectorAll('.acn-licv-linha')].map(c => c.innerText.replace(/\s+/g, ' ')));
    confere('B lista: o selo na que tem, nada na que não tem', l.some(x => /PE 41/.test(x) && /Tem preço, de outro setor/.test(x)) && l.some(x => /PE 42/.test(x) && !/Tem preço/.test(x)), l);
    const o = await opcoes(p); confere('B filtro: as duas faixas separadas', o.includes('De outro setor ou reservada (1)') && o.includes('Sem cotação (1)'), o);
    await ir(t, '#/licitacoes/licitacao/' + LICS[0].id, '.acn-lic-formacao');
    const q = await texto(p, '.acn-lic-formacao');
    confere('B janela: o quadro diz que tem, sem preço', /Formação de preços/i.test(q) && /Tem formação de preços, de outro setor/.test(q) && !PRECO.test(q), q);
    await foto(p, 'licitacao');
    await ir(t, '#/licitacoes/licitacao/' + LICS[1].id, '.acn-lic-linha-valor');
    confere('B janela sem formação: nenhum quadro', !(await p.$('.acn-lic-formacao')));
    confere('B sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  });
  await cena('C', async (usar) => {
    const t = usar(await abrir({ usuario: pessoa('Comercial', ['relatorios']), simular: banco() })), p = t.page;
    await ir(t, '#/relatorios/markup', '.acn-relv-lista');
    confere('C Comercial: sem o relatório na lista', !/Markup Vendedor/.test(await texto(p, '.acn-relv-lista')) && /Comissões/.test(await texto(p, '.acn-relv-lista')));
    confere('C Comercial: o endereço dele não abre', !/\/markup/.test(await p.evaluate(() => location.hash)), await p.evaluate(() => location.hash));
    const g = usar(await abrir({ usuario: pessoa('Gerente Comercial', ['relatorios']), simular: banco() }));
    await ir(g, '#/relatorios/markup', '.acn-relv-lista');
    confere('C gerente: o relatório continua', /Markup Vendedor/.test(await texto(g.page, '.acn-relv-lista')) && /\/markup/.test(await g.page.evaluate(() => location.hash)));
  });
  await cena('D', async (usar) => {
    const RAIZ = formacao(51, { nome: 'ZZ Família v1', setor: 'reservado' }), V2 = formacao(52, { nome: 'ZZ Família v2', versao: 2, versao_raiz_id: RAIZ.id }), OUTRA = formacao(53, { nome: 'ZZ Outra' });
    let pega = true; const lidas = [];
    const sim = banco((url, r) => (r.method() === 'GET' && /\/rest\/v1\/cotacoes_precos\?/.test(url) ? (lidas.push(url), { body: [V2, RAIZ, OUTRA] }) : null));
    const escrita = (url, m) => (m === 'PATCH' && /cotacoes_precos\?/.test(url) ? { body: pega ? [{ id: RAIZ.id }, { id: V2.id }] : [] } : { status: 201, body: [] });
    const t = usar(await abrir({ usuario: pessoa('Admin', []), simular: sim, escritaSimulada: escrita })), p = t.page;
    await ir(t, '#/cotacoes', '.acn-cot-setor');
    const linhas = () => p.evaluate(() => [...document.querySelectorAll('tr')].filter(x => x.querySelector('.acn-cot-setor')).map(x => ({ nome: x.innerText.match(/ZZ \S+( v\d)?/)[0], setor: x.querySelector('.acn-cot-setor').value, opcoes: [...x.querySelectorAll('.acn-cot-setor option')].map(o => o.textContent) })));
    const a = await linhas(); const de = (l, n) => l.find(x => x.nome === n);
    confere('D a versão mostra a marca da formação inteira', de(a, 'ZZ Família v1')?.setor === 'reservado' && de(a, 'ZZ Família v2')?.setor === 'reservado' && de(a, 'ZZ Outra')?.setor === '', a);
    confere('D as opções dizem a regra de agora', !!a[0] && a[0].opcoes[0] === '— setor de quem criou —' && /Admin, gerentes e quem criou/.test(a[0].opcoes[1]) && !/todo mundo/.test(a[0].opcoes.join()), a[0] && a[0].opcoes);
    const mudar = async (n, v) => { await p.evaluate((nome, valor) => { const tr = [...document.querySelectorAll('tr')].find(x => x.querySelector('.acn-cot-setor') && x.innerText.includes(nome)); const s = tr.querySelector('.acn-cot-setor'); s.value = valor; s.dispatchEvent(new Event('change', { bubbles: true })); }, n, v); await espera(900); };
    await mudar('ZZ Família v2', 'Licitações');
    const g = t.gravacoes.filter(x => x.metodo === 'PATCH' && /cotacoes_precos\?/.test(x.url)).pop();
    confere('D marcar pela versão grava na família toda', !!g && g.url.includes(`or=(id.eq.${RAIZ.id},versao_raiz_id.eq.${RAIZ.id})`) && JSON.parse(g.corpo).setor === 'Licitações', g);
    const b = await linhas(); confere('D as duas versões mudam na tela e a outra não', de(b, 'ZZ Família v1').setor === 'Licitações' && de(b, 'ZZ Família v2').setor === 'Licitações' && de(b, 'ZZ Outra').setor === '', b);
    await foto(p, 'cotacoes');
    pega = false; await mudar('ZZ Outra', 'Comercial');
    confere('D gravação que não pega nenhuma linha avisa e não finge', /Não foi possível alterar o setor/.test(await alertas(p)) && de(await linhas(), 'ZZ Outra').setor === '', await alertas(p));
    const c = usar(await abrir({ usuario: pessoa('Comercial', ['cotacoes']), simular: sim })); await ir(c, '#/cotacoes', '.acn-cot-tabela');
    confere('D a equipe do Comercial vê a lista e não marca o setor', /ZZ Outra/.test(await texto(c.page, '.acn-cot-tabela')) && !(await c.page.$('.acn-cot-setor')));
    const z = usar(await abrir({ usuario: pessoa('Compras', ['cotacoes', 'formacao_precos']), simular: banco((url) => (/\/cotacoes_precos\?/.test(url) ? { body: [] } : null)) })); await ir(z, '#/cotacoes', '.acn-cot-vazio');
    confere('D sem nenhuma que possa ver: "sua ou do seu setor", não "nenhuma"', /Nenhuma cotação sua ou do seu setor/.test(await texto(z.page, '.acn-cot-vazio')), await texto(z.page, '.acn-cot-vazio'));
    await ir(z, '#/formacao-precos/precos-formados', '.acn-fp-vazio'); confere('D o mesmo na Formação de Preços', /Nenhuma formação sua ou do seu setor/.test(await texto(z.page, '.acn-fp-vazio')), await texto(z.page, '.acn-fp-vazio'));
    lidas.length = 0; const v = usar(await abrir({ usuario: pessoa('Engenharia', ['cotacoes']), simular: sim }));
    await ir(v, '#/cotacoes', '.acn-cot-tabela');
    confere('D quem não é Admin: a tela não filtra por setor (quem decide é o banco) e segue sem rascunhos', lidas.some(u => /status=neq\.rascunho/.test(u)) && !lidas.some(u => /setor/.test(u)), lidas);
  });
  await cena('E', async (usar) => {
    const t = usar(await abrir({ usuario: pessoa('Comercial', ['formacao_precos']), simular: banco((url) => (/\/rest\/v1\/formacao_precos_tipos/.test(url) ? { body: [{ id: 7, nome: 'Pregão', ativo: true }] } : null)), escritaSimulada: (url) => (/formacao_renomear_categoria/.test(url) ? { body: 4 } : { body: [{ id: 7 }] }) })), p = t.page;
    await ir(t, '#/formacao-precos/precos-formados', '.acn-vn-item-abrir');
    await clicar(p, 'Gerenciar categorias') || await clicar(p, 'Categorias'); await p.waitForSelector('.acn-fp-cats', { timeout: 8000 });
    await p.evaluate(() => { const b = [...document.querySelectorAll('.acn-fp-cats button')].find(x => /renomear/i.test(x.innerText + x.title + (x.getAttribute('aria-label') || ''))); b.click(); }); await espera(500);
    await p.evaluate(() => { const i = [...document.querySelectorAll('.acn-dialogo input, .acn-dialogo textarea')].pop(); const s = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set; s.call(i, 'Pregão novo'); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button')].filter(x => !/cancelar/i.test(x.innerText)).pop(); b.click(); }); await espera(900);
    const g = t.gravacoes.find(x => /rpc\/formacao_renomear_categoria/.test(x.url));
    confere('E renomear a categoria leva todas as formações, pela função', !!g && JSON.stringify(JSON.parse(g.corpo)) === JSON.stringify({ p_de: 'Pregão', p_para: 'Pregão novo' }), t.gravacoes.map(x => x.metodo + ' ' + x.url));
    confere('E e nenhuma gravação direta na tabela das formações', !t.gravacoes.some(x => /\/rest\/v1\/cotacoes_precos\?/.test(x.url)));
  });
  await cena('F', async (usar) => {
    const pedido = { id: uuid(61), numero_pedido: 'PC-90061', numero_oc: 'OC-2026-9061', descricao_material: 'ZZ Pedido', status_compra: 'Comprado', itens: [{ nome: 'ZZ Item', quantidade: 1 }], vencedoras: [], data_criacao: '2026-12-20T12:00:00Z', atualizado_em: '2026-12-20T12:00:00Z' };
    const pedidas = [];
    const t = usar(await abrir({ usuario: pessoa('Compras', ['compras']), simular: banco((url, r) => {
      if (/\/rpc\/formacao_fichas/.test(url)) pedidas.push(JSON.parse(r.postData()));
      if (r.method() !== 'GET') return null;
      if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) return dar(r, [pedido]);
      if (/\/rest\/v1\/cotacoes_precos_ordens_compra\?/.test(url)) return { body: [{ raiz_id: ALHEIA.id, pedido_id: pedido.id }] };
      return null;
    }) })), p = t.page;
    await ir(t, '#/compras/pedido/' + pedido.id, '[data-teste="formacao-do-pedido"]');
    const x = await texto(p, '[data-teste="formacao-do-pedido"]');
    confere('F o pedido diz qual formação, a versão e o órgão, sem preço', /ZZ Proposta alheia · v3 · ZZ Órgão/.test(x) && !PRECO.test(x), x);
    confere('F pede a família inteira, para achar a última versão', pedidas.length > 0 && pedidas[0].p_com_versoes === true && pedidas[0].p_ids[0] === ALHEIA.id, pedidas);
  });
  await cena('G', async (usar) => {
    for (const recusa of [false, true]) {
      const t = usar(await abrir({ usuario: pessoa('Comercial', ['crm']), simular: banco(), escritaSimulada: (url, m) => (/cotacoes_precos_log/.test(url) && recusa ? { status: 403, body: { code: '42501', message: 'recusa inventada' } } : { status: m === 'POST' ? 201 : 200, body: [{ id: 1 }] }) })), p = t.page;
      await ir(t, '#/crm/card/' + CARDS[1].id, '.acn-crm-ab-abas'); await clicar(p, 'Formação de Preços', '.acn-crm-ab-abas'); await p.waitForSelector('.acn-fp-sel', { timeout: 20000 }); await espera(1500);
      await clicar(p, 'Desvincular', '.acn-fp-sel'); const pergunta = await texto(p, '.acn-dialogo');
      await p.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button')].filter(x => !/cancelar|voltar|não/i.test(x.innerText)).pop(); b.click(); }); await espera(1500);
      const g = t.gravacoes.filter(x => /cotacoes_precos/.test(x.url)).map(x => x.metodo + ' ' + /\/rest\/v1\/([a-z_]+)/.exec(x.url)[1]);
      if (recusa) confere('G histórico recusado: nada é desligado e a pessoa é avisada', g.join() === 'POST cotacoes_precos_log' && /Não foi possível desvincular/.test(await alertas(p)), [g, await alertas(p)]);
      else confere('G desvincular: avisa que pode deixar de ver, e o histórico entra antes de o acesso acabar', /deixa de vê-la/.test(pergunta) && g.join() === 'POST cotacoes_precos_log,PATCH cotacoes_precos,DELETE cotacoes_precos_vinculos', [g, pergunta]);
    }
  });
  await cena('H', async (usar) => {
    const OP = { id: uuid(71), opl: 'A9971.2612', opl_norm: 'a9971.2612', cliente_nome: 'ZZ Cliente', status_geral: 'Em Espera PCP' };
    const F = formacao(72, { opl_id: OP.id, opl_numero: OP.opl, desconto_maximo_pct: 7, parametros_globais: { lote_qtd: 1, difal_pct: 3, imposto_pct: 11 } });
    const t = usar(await abrir({ usuario: pessoa('Admin', []), simular: banco((url, r) => (r.method() !== 'GET' ? null : /\/rest\/v1\/cotacoes_precos\?/.test(url) ? dar(r, [F]) : /\/rest\/v1\/oples\?/.test(url) ? dar(r, [OP]) : null)), escritaSimulada: (url, m) => ({ status: m === 'POST' ? 200 : 200, body: /storage/.test(url) ? { Key: 'x', path: 'x', Id: '1' } : [{ id: 1 }] }) })), p = t.page;
    await p.evaluateOnNewDocument(() => { const B = window.Blob; window.Blob = class extends B { constructor(partes, o) { super(partes, o); if (o && /pdf/.test(o.type || '')) this.arrayBuffer().then(b => { window.__pdf = Array.from(new Uint8Array(b), c => String.fromCharCode(c)).join(''); }); } }; });
    await ir(t, '#/formacao-precos/precos-formados', '.acn-vn-item-abrir'); await p.click('.acn-vn-item-abrir'); await espera(500); await clicar(p, 'Editar', '.acn-vn-detalhe'); await espera(1200);
    await clicar(p, 'Finalizar & Anexar PDF'); const pergunta = await texto(p, '.acn-dialogo');
    await p.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button')].filter(x => !/cancelar|voltar|não/i.test(x.innerText)).pop(); b.click(); }); await espera(4000);
    const pdf = await p.evaluate(() => window.__pdf || ''); const falas = [...pdf.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)].map(m => m[1]).join(' | ');
    confere('H a pergunta diz o que o PDF leva', /sem custo, imposto, margem nem desconto máximo/.test(pergunta), pergunta);
    confere('H o PDF tem produto, quantidade e preço de venda', /ZZ Sirene/.test(falas) && /Valor Unit/.test(falas) && /Total de Vendas/.test(falas), falas);
    confere('H o PDF não tem custo, imposto, DIFAL, margem, lucro nem desconto', falas.length > 50 && !/custo|impost|difal|margem|lucro|desconto|reten/i.test(falas), falas);
    confere('H o anexo é registrado na OP', t.gravacoes.some(g => /\/opl_anexos/.test(g.url) && JSON.parse(g.corpo)[0].opl_id === OP.id), t.gravacoes.map(g => g.metodo + ' ' + g.url));
  });
  console.log(`${ok} certas, ${falhas} falhas`); if (servidor) servidor.close(); process.exit(falhas ? 1 : 0);
})();
