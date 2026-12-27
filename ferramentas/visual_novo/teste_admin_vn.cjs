// Testa o Admin no visual novo (etapa 27): a lista dos painéis, Usuários e Perfis em Lista e Tabela, cada painel (gravação, recusa, leitura que falha), a pergunta de não salvo e o layout.
// Banco de mentira (admin_dados_inventados.cjs): guarda o que a tela grava e nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_admin_vn.cjs     SO=usuarios|perfis|…|layout-…   FOTOS=<pasta fora do repositório>
//   RETRATO=<arquivo.json>: em vez de testar, guarda botões, campos, colunas e gravações de cada painel (serve às duas versões; compare os arquivos com COMPARAR=<antes.json>,<depois.json>)
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO && !process.env.COMPARAR) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const D = require('./admin_dados_inventados.cjs');
const PAINEIS = ['usuarios', 'perfis', 'plataformas', 'alcadas_aprovacao', 'alcadas_aprovacao_fretes', 'departamentos_compras', 'contratos_padrao', 'email_cfg', 'cotacoes_cfg', 'markup_cfg', 'nfc_cfg', 'notificacoes', 'feriados', 'veiculos', 'fluxo_cfg', 'kpis', 'avisos', 'logs', 'dados', 'lixeira'];
const ESTADO = (p) => p.replace(/_/g, '-');
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };

if (process.env.COMPARAR) {
  const [a, b] = process.env.COMPARAR.split(',').map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
  // o que mudou de propósito: figurinhas tiradas dos rótulos, ✓ do WhatsApp, a busca e as visões novas, o X da janela e a ordem do Cancelar
  const limpo = l => l.map(x => x.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F\u23F1]/gu, '').replace(/\s+/g, ' ').trim().toLowerCase()).filter(Boolean);
  for (const p of Object.keys(a)) for (const k of Object.keys(a[p])) {
    const antes = limpo(a[p][k]), depois = limpo(b[p]?.[k] || []), falta = antes.filter(x => !depois.includes(x)), novo = depois.filter(x => !antes.includes(x));
    confere(`${p}/${k}: tudo o que havia continua`, !falta.length, falta);
    if (novo.length) console.log(`  novo em ${p}/${k}: ${[...new Set(novo)].join(' | ').slice(0, 400)}`);
  }
  erros.forEach(e => console.log('FALHA ' + e)); console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
}

const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const ate = async (f, ms = 6000) => { const fim = Date.now() + ms; for (;;) { const x = await f(); if (x || Date.now() > fim) return x; await espera(120); } };
const clicar = async (p, s, t, ms = 350) => {
  const ok = await ate(() => p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !b.disabled && (!q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').includes(q))); if (!e) return false; e.click(); return true; }, s, t || '', V));
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = async (p, s, v, ms = 250) => { await p.evaluate((x, val) => { const i = document.querySelector(x); if (!i) throw new Error('sem campo ' + x); i.focus(); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, v); await espera(ms); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'adm-' + n + '.png') }) : null);
const DIAL = '.acn-dialogo ', J = '.modal-overlay ', ITEM = '.acn-vn-item-abrir', DET = '.acn-vn-detalhe ', P = '[data-teste=painel-do-admin] ', VISAO = '.acn-vn-visao button';
const cena = async (painel, o, fazer) => {
  const b = D.criar(o.dados); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  try {
    await p.evaluateOnNewDocument((v) => { window.__papel = ''; window.open = () => ({ document: { write: h => { window.__papel = h; }, close() {} }, focus() {}, print() {} }); if (v) { localStorage.setItem('acn:admin-usuarios-visao', v); localStorage.setItem('acn:admin-perfis-visao', v); } }, o.visao || '');
    await p.goto(BASE + '#/admin' + (painel === 'usuarios' ? '' : '/' + ESTADO(painel)) + (o.resto || ''), { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-adm-abas', { timeout: 60000 }); await espera(1200);
    if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(300); }
    await fazer(p, b, t); confere(painel + ': sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
};
const abrirItem = async (p, t, ms = 400) => { if (!await ate(() => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); e?.click(); return !!e; }, ITEM, t))) throw new Error('sem ' + t); await espera(ms); };
const de = (b, tab) => b.gravacoes.filter(g => g.tab === tab);
const avisos = async p => (await lerAlertas(p)).join(' | ') + ' ' + await texto(p, '.acn-aviso');
const janelas = async p => (await p.$$('.modal-overlay')).length;
const menu = p => textos(p, '[role="menu"] button, [role="menuitem"]');
const tem = (t, l) => l.filter(x => !t.toLowerCase().includes(x.toLowerCase()));
/** a resposta que não é Cancelar */
const sim = async (p, ms) => { const ok = await p.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button')].filter(x => !/Cancelar/.test(x.innerText) && x.innerText.trim()).pop(); b?.click(); return !!b; }); if (!ok) throw new Error('sem pergunta'); await espera(ms); };
const hash = p => p.evaluate(() => location.hash);

// ── o retrato de um painel, igual para as duas versões ──
const RAIZ = '.acn-main';
const retratar = async (p, raiz) => p.evaluate((sel, v) => {
  const vis = eval(v), r = [...document.querySelectorAll(sel)].pop(), fora = e => e.closest('.acn-adm-abas, .acn-relv-trocar'), txt = e => (e.innerText.trim() || e.getAttribute('aria-label') || e.title || '').replace(/\s+/g, ' ');
  const q = s => [...r.querySelectorAll(s)].filter(e => vis(e) && !fora(e));
  return { botoes: q('button').map(txt), campos: q('input, select, textarea').map(e => (e.labels?.[0]?.innerText || e.getAttribute('aria-label') || e.placeholder || e.type).trim().replace(/\s+/g, ' ')), opcoes: q('select').flatMap(e => [...e.options].map(x => x.textContent)), colunas: q('th').map(txt), celulas: q('td').map(txt) };
}, raiz, V);
const NOVO = { usuarios: 'Novo usuário', perfis: 'Novo Perfil', plataformas: 'Nova Plataforma', alcadas_aprovacao: 'Novo Nível', alcadas_aprovacao_fretes: 'Novo Nível', departamentos_compras: 'Novo Departamento', contratos_padrao: 'Novo Contrato Padrão' };
const EDITAR = { usuarios: 'Editar', perfis: 'Editar Compras', plataformas: 'Editar Plataforma Exemplo', alcadas_aprovacao: 'Editar o nível 1', alcadas_aprovacao_fretes: 'Editar o nível 1', departamentos_compras: 'Editar Engenharia', contratos_padrao: 'Editar o contrato Comodato', feriados: 'Editar', veiculos: 'Editar', avisos: 'Editar o aviso' };
async function fazerRetrato() {
  const saida = {}, fila = [...PAINEIS];
  const um = async () => { for (let x; (x = fila.shift());) await cena(x, { visao: 'tabela' }, async p => {
    const s = saida[x] = {}; const por1 = (pre, r) => Object.entries(r).forEach(([k, l]) => { s[pre + '-' + k] = l; });
    por1('tela', await retratar(p, RAIZ)); if (x === 'usuarios') for (const [n, parte] of [['matriz', 'Matriz'], ['historico', 'Histórico de permissões']]) { await clicar(p, RAIZ + ' .acn-chips button', parte, 700); por1(n, await retratar(p, RAIZ)); }
    if (x === 'usuarios') await clicar(p, RAIZ + ' .acn-chips button', process.env.ANTES ? 'Lista' : 'Pessoas', 500);
    if (NOVO[x]) { await clicar(p, RAIZ + ' button', NOVO[x], 600); por1('novo', await retratar(p, await janelas(p) ? '.modal-overlay' : RAIZ)); await clicar(p, (await janelas(p) ? '.modal-overlay' : RAIZ) + ' button', 'Cancelar', 400); }
    if (EDITAR[x]) { await p.evaluate((r, t) => [...document.querySelectorAll(r + ' button')].find(e => (e.getAttribute('aria-label') || e.innerText).trim().startsWith(t)).click(), RAIZ, EDITAR[x]); await espera(600); por1('editar', await retratar(p, await janelas(p) ? '.modal-overlay' : RAIZ)); }
  }).catch(e => erros.push(x + ' parou: ' + String(e.stack || e).slice(0, 400))); };
  await Promise.all(Array.from({ length: 5 }, um));
  fs.writeFileSync(process.env.RETRATO, JSON.stringify(saida, null, 1));
}
const partes = {};
partes.casca = () => cena('usuarios', {}, async (p, b) => {
  await foto(p, 'casca'); const l = await textos(p, '.acn-adm-abas button'); confere('os 22 painéis, por assunto', l.length === 22 && (await textos(p, '.acn-adm-abas h3')).length === 5, l);
  confere('abre em Usuários', await texto(p, '.acn-adm-abas button.on') === 'Usuários' && await hash(p) === '#/admin');
  await clicar(p, '.acn-adm-abas button', 'Lixeira', 700); confere('trocar leva o endereço', await hash(p) === '#/admin/lixeira' && /Lixeira/.test(await texto(p, P + 'h1')));
  await p.goBack(); await espera(600); confere('Voltar traz Usuários', await texto(p, '.acn-adm-abas button.on') === 'Usuários');
  await p.evaluate(() => { location.hash = '#/admin/checklist'; }); await espera(700); confere('endereço de painel que não existe cai em Usuários, nunca em branco', /Usuários do Sistema/.test(await texto(p, P + 'h1')), await texto(p, P));
});
partes.usuarios = () => cena('usuarios', {}, async (p, b) => {
  confere('ativos e inativos em grupos', (await textos(p, '.acn-vn-grupo')).join('|').toUpperCase() === 'ATIVOS · 3|INATIVOS · 1', await textos(p, '.acn-vn-grupo')); await abrirItem(p, 'RUI EXEMPLO'); await foto(p, 'usuario');
  const d = await texto(p, DET); const falta = tem(d, ['RUI EXEMPLO', 'rui@exemplo.invalid', 'Ativo', 'não informado', 'MARINA EXEMPLO', '3 abas', 'Sem ver valores', 'Editar', 'Ver como']); confere('a ficha diz tudo', !falta.length, falta);
  confere('lista de telas vazia vale todas', /Todas as abas/.test((await textos(p, ITEM)).find(x => x.includes('LIA')))); await por(p, '.acn-vn-busca input', 'compras'); confere('a busca acha pelo perfil', (await textos(p, ITEM)).length === 1); await por(p, '.acn-vn-busca input', '');
  await por(p, DET + 'select', 'PCP', 500); confere('trocar o perfil pergunta', /Trocar o perfil de "RUI EXEMPLO"/.test(await texto(p, DIAL))); await clicar(p, DIAL + 'button', 'Cancelar'); confere('cancelar não grava', !de(b, 'auth_usuarios').length);
  await por(p, DET + 'select', 'PCP', 500); await sim(p, 900); confere('confirmar grava só o perfil', JSON.stringify(de(b, 'auth_usuarios').map(g => g.corpo)) === '[{"perfil":"PCP"}]', de(b, 'auth_usuarios'));
  confere('e a ficha acompanha', await p.$eval(DET + 'select', e => e.value) === 'PCP'); await clicar(p, DET + 'button', 'Mais ações'); confere('o menu', (await menu(p)).join('|') === 'Histórico de permissões|Desativar', await menu(p));
  await clicar(p, '[role="menuitem"], [role="menu"] button', 'Histórico', 900); confere('o histórico já vem na pessoa', /RUI EXEMPLO/.test(await p.$eval('.acn-hp select', e => e.selectedOptions[0].textContent)) && /Compras → Produção/.test(await texto(p, '.acn-hp-tab')), await texto(p, '.acn-hp')); await foto(p, 'historico');
  await clicar(p, '.acn-adm-barra .acn-chips button', 'Matriz', 600); confere('a matriz', (await textos(p, '.acn-mx-tab tbody tr')).length === 3 && /Pessoas com acesso/.test(await texto(p, '.acn-mx-tab tfoot'))); await foto(p, 'matriz');
  await clicar(p, '.acn-mx-acoes button', 'Imprimir'); confere('a matriz imprime', /Quem tem o quê/.test(await p.evaluate(() => window.__papel)));
});
partes.usuarioEditar = () => cena('usuarios', {}, async (p, b) => {
  await abrirItem(p, 'RUI EXEMPLO'); await clicar(p, DET + 'button', 'Editar', 600); await foto(p, 'usuario-editar'); confere('a janela', /Editar usuário/.test(await texto(p, J + 'h1')) && !await p.$('#acn-usr-senhaadmin'));
  await por(p, '#acn-usr-nome', 'RUI RENOMEADO'); confere('avisa o que renomear faz', /passa a ser RUI RENOMEADO em todos os registros/.test(await texto(p, J)));
  await p.mouse.click(8, 400); await espera(500); confere('clicar fora com algo digitado pergunta', /Continuar/.test(await texto(p, DIAL)) && await janelas(p) >= 1); await clicar(p, DIAL + 'button', 'Continuar');
  await por(p, '#acn-usr-senha', 'abc'); await clicar(p, J + '.acn-modal-rodape button', 'Salvar', 500); confere('senha curta recusa', /no mínimo 4/.test(await avisos(p)) && !b.gravacoes.length); await limparAlertas(p);
  await por(p, '#acn-usr-senha', 'nova1'); await por(p, '#acn-usr-senhaadmin', 'errada'); await clicar(p, J + '.acn-modal-rodape button', 'Salvar', 800); confere('senha do Admin errada não grava o cadastro', /não confere/.test(await avisos(p)) && !de(b, 'auth_usuarios').length); await limparAlertas(p);
  await por(p, '#acn-usr-senha', ''); b.falha['gravar:auth_usuarios'] = true; await clicar(p, J + '.acn-modal-rodape button', 'Salvar', 900); confere('recusada: a janela fica com o digitado', await janelas(p) === 1 && await p.$eval('#acn-usr-nome', e => e.value) === 'RUI RENOMEADO'); await limparAlertas(p);
  b.falha['gravar:auth_usuarios'] = false; b.gravacoes.length = 0; await clicar(p, J + '.acn-modal-rodape button', 'Salvar', 1100); const g = de(b, 'auth_usuarios'); confere('grava uma vez, com as permissões', g.length === 1 && g[0].corpo.nome === 'RUI RENOMEADO' && g[0].corpo.ver_valores === false && g[0].corpo.gestor_id === D.ID(1) && Object.keys(g[0].corpo).length === 24, g.map(x => Object.keys(x.corpo).length)); confere('e diz quantos acompanharam', /1\.234 registros/.test(await avisos(p)), await avisos(p));
  confere('fechou e a ficha acompanha', await janelas(p) === 0 && /RUI RENOMEADO/.test(await texto(p, DET + 'h1')));
});
partes.usuarioNovo = () => cena('usuarios', {}, async (p, b) => {
  await clicar(p, '.acn-adm-topo button', 'Novo usuário', 600); await foto(p, 'usuario-novo'); await clicar(p, J + '.acn-modal-rodape button', 'Criar', 400); confere('falta campo: não grava', !b.gravacoes.length && /Preencha nome/.test(await avisos(p))); await limparAlertas(p);
  await por(p, '#acn-usr-nome', 'Marina exemplo'); await por(p, '#acn-usr-email', 'x@exemplo.invalid'); await por(p, '#acn-usr-senha', 'abcd'); await por(p, '#acn-usr-senhaadmin', 'certa'); await clicar(p, J + '.acn-modal-rodape button', 'Criar', 500); confere('nome repetido recusa', /Já existe um usuário com o nome/.test(await avisos(p)) && !b.gravacoes.length); await limparAlertas(p);
  await por(p, '#acn-usr-nome', 'NOVA PESSOA'); await por(p, '#acn-usr-perfil', 'Perfil Inventado'); await clicar(p, J + 'button', 'Aplicar permissões', 400); confere('aplicar o perfil troca as telas', /3 de \d+ liberadas/.test(await texto(p, J + '.acn-perm')), await texto(p, J + '.acn-perm-sub')); await clicar(p, J + '.acn-modal-rodape button', 'Criar', 1200);
  confere('confere a senha, cria e só então define a senha', b.gravacoes.map(g => g.tab).join() === 'auth_confirmar_senha,auth_usuarios,auth_admin_definir_senha', b.gravacoes.map(g => g.tab)); const c = [de(b, 'auth_usuarios')[0].corpo].flat()[0]; confere('a senha nunca vai no cadastro', !('senha' in c) && c.nome === 'NOVA PESSOA' && c.pode_copiar_op === true && c.ativo === true, c);
});
partes.usuarioInativo = () => cena('usuarios', { visao: 'tabela' }, async (p, b) => {
  await foto(p, 'usuarios-tabela'); const linha = async (nome, t) => { await p.evaluate((n, x) => [...[...document.querySelectorAll('.acn-usr tr')].find(l => l.innerText.includes(n)).querySelectorAll('button')].find(e => (e.getAttribute('aria-label') || e.innerText).includes(x)).click(), nome, t); await espera(400); };
  await linha('CAIO', 'Mais ações'); confere('inativo pode ser excluído e reativado', (await menu(p)).join('|') === 'Histórico de permissões|Reativar|Excluir', await menu(p)); await clicar(p, '[role="menuitem"], [role="menu"] button', 'Reativar', 900); confere('reativar grava', JSON.stringify(de(b, 'auth_usuarios')[0]?.corpo) === '{"ativo":true}');
  b.gravacoes.length = 0; await linha('MARINA', 'Mais ações'); await clicar(p, '[role="menuitem"], [role="menu"] button', 'Desativar', 700); confere('o último Admin não se desativa', /último Admin ativo/.test(await avisos(p)) && !b.gravacoes.length, await avisos(p)); await limparAlertas(p);
  await linha('CAIO', 'Ver como'); confere('Ver como pergunta', /Acessar o sistema como "CAIO EXEMPLO"/.test(await texto(p, DIAL))); await clicar(p, DIAL + 'button', 'Cancelar');
});
partes.perfis = () => cena('perfis', {}, async (p, b) => {
  await abrirItem(p, 'Perfil Inventado'); await foto(p, 'perfil'); const d = await texto(p, DET); confere('a ficha do perfil', !tem(d, ['Perfil Inventado', 'Só para o teste', '3 abas', 'Autoriza', 'Excluir', 'Editar']).length, d); await clicar(p, DET + 'button', 'Editar', 500); await foto(p, 'perfil-editar'); await por(p, '#acn-perf-nome', 'Compras'); await clicar(p, J + '.acn-modal-rodape button', 'Salvar'); confere('nome repetido recusa', /Já existe um perfil/.test(await avisos(p)) && !b.gravacoes.length); await limparAlertas(p);
  await por(p, '#acn-perf-nome', 'Perfil Trocado'); await clicar(p, J + '.acn-modal-rodape button', 'Salvar', 700); confere('renomear perfil em uso avisa', /1 pessoa tem este perfil/.test(await texto(p, DIAL)), await texto(p, DIAL)); await sim(p, 900); const g = de(b, 'admin_perfis_sistema'); confere('grava', g.length === 1 && g[0].corpo.nome === 'Perfil Trocado' && g[0].corpo.extras.pode_copiar_op === true, g);
  await clicar(p, DET + 'button', 'Excluir', 600); confere('excluir pergunta', /Excluir o perfil "Perfil Trocado"/.test(await texto(p, DIAL))); await clicar(p, DIAL + 'button', 'Cancelar'); b.gravacoes.length = 0; await clicar(p, '.acn-adm-topo button', 'Importar', 500); await sim(p, 900); confere('importar cria só os que faltam', de(b, 'admin_perfis_sistema')[0]?.corpo.length === 21, de(b, 'admin_perfis_sistema')[0]?.corpo.length);
});
// painéis de tabela com janela: abrir, recusar o vazio, gravar, falhar sem perder o digitado
const tabela = (painel, novo, campos, tab, confereCorpo, falta) => () => cena(painel, {}, async (p, b) => {
  await foto(p, painel); await clicar(p, P + 'button', novo, 500); const R = await janelas(p) ? J : P; await clicar(p, R + 'button', 'Salvar', 400); confere(painel + ': vazio não grava', !b.gravacoes.length && falta.test(await avisos(p)), await avisos(p)); await limparAlertas(p); await foto(p, painel + '-novo');
  for (const [s, v] of campos) typeof v === 'string' ? await por(p, s, v) : await v(p); b.falha['gravar:' + tab] = true; await clicar(p, R + 'button', 'Salvar', 800); confere(painel + ': recusada mantém o digitado', await p.$eval(campos[0][0], e => e.value).catch(() => '') === campos[0][1], await avisos(p)); await limparAlertas(p);
  b.falha['gravar:' + tab] = false; b.gravacoes.length = 0; await clicar(p, R + 'button', 'Salvar', 1000); const g = de(b, tab); confere(painel + ': grava uma vez', g.length === 1 && confereCorpo([g[0].corpo].flat()[0]), g); confere(painel + ': fechou', await janelas(p) === 0);
});
const perfilNaJanela = ['', p => clicar(p, J + '.acn-chips button', 'Gerente Comercial')];
partes.plataformas = tabela('plataformas', 'Nova Plataforma', [['#acn-plat-nome', 'Outra'], ['#acn-plat-desc', '3.5']], 'plataformas_licitacao', c => c.nome === 'Outra' && c.desconto_pct === 3.5 && c.retencao_pct === 0, /Informe o nome/);
partes.alcadas = tabela('alcadas_aprovacao', 'Novo Nível', [['#acn-alc-nivel', '7'], ['#acn-alc-nome', 'Teste'], ['#acn-alc-valor', '1234,5'], perfilNaJanela], 'compras_alcadas_aprovacao', c => c.nivel === 7 && c.valor_minimo === 1234.5 && c.perfis_aprovadores.join() === 'Gerente Comercial' && c.ativo === true, /Informe o nível/);
partes.alcadasFrete = tabela('alcadas_aprovacao_fretes', 'Novo Nível', [['#acn-alc-nivel', '8'], ['#acn-alc-nome', 'Teste'], ['#acn-alc-valor', '10'], perfilNaJanela], 'fretes_alcadas_aprovacao', c => c.nivel === 8, /Informe o nível/);
partes.departamentos = tabela('departamentos_compras', 'Novo Departamento', [['#acn-dep-nome', 'Setor novo'], ['#acn-dep-gestor', D.ID(2)]], 'compras_departamentos', c => c.nome === 'Setor novo' && c.gestor_nome === 'RUI EXEMPLO', /Informe o nome e o gestor/);
partes.acoes = async () => {
  await cena('alcadas_aprovacao', {}, async (p, b) => { confere('avisa os níveis fora de ordem', /Níveis fora de ordem/.test(await texto(p, P))); await clicar(p, P + 'table button', 'Desativar', 700); confere('desativar conta as pendentes', /1 aprovação pendente/.test(await texto(p, DIAL)), await texto(p, DIAL)); await sim(p, 800); confere('grava', JSON.stringify(de(b, 'compras_alcadas_aprovacao')[0]?.corpo) === '{"ativo":false}'); });
  await cena('plataformas', {}, async (p, b) => { await clicar(p, P + 'table button', 'Excluir Plataforma Exemplo', 700); confere('excluir diz quantas formações usam', /1 formação de preço usa/.test(await texto(p, DIAL)), await texto(p, DIAL)); await sim(p, 800); confere('exclui', de(b, 'plataformas_licitacao')[0]?.metodo === 'DELETE' && !/Plataforma Exemplo/.test(await texto(p, P + 'table'))); });
  await cena('notificacoes', {}, async (p, b) => { await foto(p, 'notificacoes'); await por(p, '#acn-resp-perfil', 'Fiscal'); await por(p, '#acn-resp-pessoa', D.ID(1)); await clicar(p, P + 'button', 'Adicionar', 800); confere('adiciona', de(b, 'notificacoes_responsaveis')[0]?.corpo[0]?.perfil === 'Fiscal', b.gravacoes); await clicar(p, P + '.acn-resp-chip button', 'Remover RUI', 500); await sim(p, 800); confere('remove', de(b, 'notificacoes_responsaveis')[1]?.metodo === 'DELETE'); });
};
partes.contratos = () => cena('contratos_padrao', {}, async (p, b) => {
  await foto(p, 'contratos'); await clicar(p, P + '.acn-chips button', 'Serviço'); confere('filtra por tipo', (await textos(p, P + 'tbody tr')).length === 1); await clicar(p, P + '.acn-chips button', 'Todos'); await clicar(p, P + 'button', 'Novo Contrato', 500); await por(p, '#acn-ctr-tipo', 'Comodato'); await por(p, '#acn-ctr-nome', 'Novo modelo'); await clicar(p, J + 'button', 'Salvar', 400); confere('sem arquivo não grava', /Anexe o arquivo/.test(await avisos(p)) && !b.gravacoes.length); await limparAlertas(p);
  await clicar(p, J + '.acn-modal-rodape button', 'Cancelar'); await clicar(p, P + 'table button', 'Editar o contrato Comodato', 500); await foto(p, 'contrato-editar'); await por(p, '#acn-ctr-desc', 'Outra descrição'); await clicar(p, J + 'button', 'Salvar', 900); confere('edita sem trocar o arquivo', de(b, 'contratos_padrao').length === 1 && !('arquivo_url' in de(b, 'contratos_padrao')[0].corpo), b.gravacoes);
});
// configurações: gravar, recusar e a pergunta de não salvo ao trocar de painel (R15)
partes.config = async () => {
  await cena('cotacoes_cfg', {}, async (p, b) => { await foto(p, 'cotacoes'); await por(p, P + 'input[type=number]', '150'); await clicar(p, P + 'button', 'Salvar', 400); confere('desconto acima de 100 recusa', /0 a 100/.test(await avisos(p)) && !b.gravacoes.length); await limparAlertas(p);
    await por(p, P + 'input[type=number]', '12'); await clicar(p, '.acn-adm-abas button', 'Avisos', 500); confere('trocar de painel com algo digitado pergunta', /Continuar/.test(await texto(p, DIAL)) && await hash(p) === '#/admin/cotacoes-cfg', await texto(p, DIAL)); await clicar(p, DIAL + 'button', 'Continuar'); confere('continuar fica, com o digitado', await p.$eval(P + 'input[type=number]', e => e.value) === '12');
    await clicar(p, '.acn-adm-abas button', 'Avisos', 500); await clicar(p, DIAL + 'button', 'Salvar', 1200); const g = de(b, 'configuracoes_sistema'); confere('salvar e sair grava e troca', g.length === 1 && g[0].corpo.length === 4 && g[0].corpo[3].valor === '12' && await hash(p) === '#/admin/avisos', [g, await hash(p)]); });
  await cena('markup_cfg', {}, async (p, b) => { await foto(p, 'markup'); await por(p, '[data-teste=cfg-frete-cobrado] input', '25,5'); await clicar(p, '[data-teste=cfg-frete-cobrado] button', 'Salvar', 900); confere('o frete grava só o dele', de(b, 'configuracoes_sistema').length === 1 && de(b, 'configuracoes_sistema')[0].corpo[0].valor === '25.5', b.gravacoes); await clicar(p, '.acn-adm-abas button', 'Avisos', 600); confere('salvo não pergunta', await hash(p) === '#/admin/avisos', await texto(p, DIAL)); });
  await cena('nfc_cfg', {}, async (p, b) => { await foto(p, 'nfc'); b.falha['gravar:configuracoes_sistema'] = true; await por(p, '#nfc-nfc_nome_empresa', 'Outro nome'); await clicar(p, P + 'button', 'Salvar', 700); confere('recusada avisa', /Não foi possível salvar as configurações do NFC/.test(await avisos(p))); await limparAlertas(p); b.falha['gravar:configuracoes_sistema'] = false; await clicar(p, '.acn-adm-abas button', 'Avisos', 500); confere('e continua por salvar', /Continuar/.test(await texto(p, DIAL))); await clicar(p, DIAL + 'button', 'Fechar sem salvar', 600); confere('sair sem salvar', await hash(p) === '#/admin/avisos'); });
  await cena('email_cfg', {}, async (p, b) => { await foto(p, 'email'); await por(p, P + '.acn-adm-cfg-teste input', 'a@exemplo.invalid'); await clicar(p, P + 'button', 'Enviar Teste', 700); confere('envia o teste', de(b, 'send-email').length === 1, b.gravacoes.map(g => g.tab)); await clicar(p, '.acn-adm-abas button', 'Avisos', 600); confere('o e-mail do teste não conta como não salvo', await hash(p) === '#/admin/avisos', await texto(p, DIAL)); });
};
partes.avisos = () => cena('avisos', {}, async (p, b) => {
  await foto(p, 'avisos'); confere('só os ativos', (await textos(p, '.acn-avsa-item')).length === 1); await clicar(p, P + '.acn-chips button', 'Expirados'); confere('expirados', /Aviso vencido/.test(await texto(p, '.acn-avsa-itens'))); await clicar(p, P + '.acn-chips button', 'Todos');
  await por(p, '#acn-avsa-titulo', 'Aviso novo'); await por(p, '#acn-avsa-msg', 'Texto do aviso'); await clicar(p, '.acn-adm-abas button', 'Lixeira', 500); confere('aviso digitado: sair pergunta', /Continuar/.test(await texto(p, DIAL))); await clicar(p, DIAL + 'button', 'Continuar'); await clicar(p, P + '.acn-avsa-botoes button', 'Publicar', 1000); confere('publica', [de(b, 'avisos_sistema')[0]?.corpo].flat()[0]?.titulo === 'Aviso novo', b.gravacoes); await clicar(p, '.acn-adm-abas button', 'Lixeira', 600); confere('publicado não pergunta', await hash(p) === '#/admin/lixeira', await texto(p, DIAL));
});
partes.feriados = () => cena('feriados', {}, async (p, b) => {
  await foto(p, 'feriados'); confere('os do ano', (await textos(p, P + 'tbody tr')).length === 2); const I = P + '.acn-fer-form '; await por(p, I + 'input[type=date]', '2027-03-10'); await por(p, I + '.acn-fer-nome input', 'Ponte inventada'); await clicar(p, I + 'button', 'Adicionar feriado', 900); const g = de(b, 'feriados'); confere('grava um dia', g.length === 1 && [g[0].corpo].flat()[0].data === '2027-03-10' && [g[0].corpo].flat()[0].data_fim === null, g); await clicar(p, '.acn-adm-abas button', 'Lixeira', 600); confere('gravado não pergunta', await hash(p) === '#/admin/lixeira', await texto(p, DIAL));
});
partes.outros = async () => {
  await cena('fluxo_cfg', {}, async (p, b) => { await foto(p, 'fluxo'); await clicar(p, P + '.acn-fct-linha .acn-chips button', 'Não pergunta', 700); confere('grava na hora', [de(b, 'fluxo_config')[0]?.corpo].flat()[0]?.veiculo_modo === 'oculto', b.gravacoes); });
  await cena('veiculos', {}, async (p) => { await foto(p, 'veiculos'); confere('catálogo velho em destaque, e as fichas', /passou de \d+ dias sem atualizar/.test(await texto(p, P)) && /Modelo Exemplo/.test(await texto(p, P + 'table'))); await por(p, P + '.acn-vn-busca input', 'nada disso'); confere('busca de ficha', /Nenhum veículo encontrado/.test(await texto(p, P))); });
  await cena('kpis', {}, async (p) => { await foto(p, 'kpis'); confere('as metas', (await textos(p, P + 'tbody tr')).length >= 10); });
  await cena('logs', {}, async (p, b) => { await foto(p, 'logs'); await por(p, '#acn-log-op', '9999'); await clicar(p, P + 'form button', 'Filtrar', 600); confere('filtra por OP', /Nenhum log/.test(await texto(p, P)) && b.lidas.some(u => /numero_opl=ilike\.%9999%/.test(u))); });
  await cena('lixeira', {}, async (p, b) => { await foto(p, 'lixeira'); await clicar(p, P + 'table button', 'Restaurar', 500); await sim(p, 900); confere('restaura e marca', b.gravacoes.map(g => g.tab + g.metodo).join() === 'oplesPOST,lixeiraPATCH', b.gravacoes.map(g => g.tab + g.metodo)); });
  await cena('dados', {}, async (p, b) => { await foto(p, 'dados'); await clicar(p, P + 'tbody tr'); confere('clicar na linha marca', /1 selecionado/.test(await texto(p, P))); await clicar(p, P + 'button', 'Deletar 1', 500); await sim(p, 1000); confere('guarda a cópia antes de apagar', b.gravacoes.map(g => g.tab + g.metodo).join() === 'lixeiraPOST,oplesDELETE', b.gravacoes.map(g => g.tab + g.metodo)); });
};
partes.naoSalvo = async () => {
  const sair = async (p, nome, pergunta) => { await clicar(p, '.acn-adm-abas button', 'Lixeira', 600); const d = await texto(p, DIAL); confere(nome, pergunta ? /Continuar/.test(d) : !d && await hash(p) === '#/admin/lixeira', d || await hash(p)); };
  await cena('departamentos_compras', {}, async p => { await clicar(p, P + 'button', 'Novo Departamento', 400); await por(p, '#acn-dep-nome', 'Digitado'); await sair(p, 'departamento digitado pergunta', true); await clicar(p, DIAL + 'button', 'Continuar'); await clicar(p, P + 'button', 'Cancelar', 400); await sair(p, 'departamento cancelado não pergunta', false); });
  await cena('feriados', {}, async (p, b) => { await clicar(p, P + 'tbody button', 'Editar', 400); await sair(p, 'abrir um feriado para editar, sem mudar, não pergunta', false); });
  await cena('feriados', {}, async (p, b) => { await por(p, P + '.acn-fer-nome input', 'Digitado'); await clicar(p, '.acn-adm-abas button', 'Lixeira', 500); confere('feriado sem salvar pergunta', /Continuar/.test(await texto(p, DIAL))); await clicar(p, DIAL + 'button', 'Continuar'); await clicar(p, P + '.acn-fer-anos button', '2027', 400); confere('trocar o ano não apaga o digitado', await p.$eval(P + '.acn-fer-nome input', e => e.value) === 'Digitado'); });
  await cena('notificacoes', {}, async (p, b) => { await por(p, '#acn-resp-perfil', 'Fiscal'); await por(p, '#acn-resp-pessoa', D.ID(1)); await clicar(p, P + 'button', 'Adicionar', 800); await sair(p, 'responsável já adicionado não pergunta', false); });
  await cena('avisos', {}, async p => { await clicar(p, P + '.acn-chips button', 'Todos'); await clicar(p, P + '.acn-avsa-item button', 'Editar o aviso', 500); await por(p, '#acn-avsa-titulo', 'Mudado'); await clicar(p, P + '.acn-avsa-botoes button', 'Cancelar edição', 500); await sim(p, 500); await sair(p, 'edição de aviso descartada não pergunta de novo', false); });
  await cena('markup_cfg', {}, async (p, b) => { await por(p, P + '.acn-adm-mk-num', '50'); await por(p, '[data-teste=cfg-frete-cobrado] input', '40'); await clicar(p, '[data-teste=cfg-frete-cobrado] button', 'Salvar', 900); await sair(p, 'salvar o frete não dá as faixas por salvas', true); });
  await cena('feriados', {}, async (p, b) => { await clicar(p, P + 'tbody button', 'Editar', 400); await por(p, P + '.acn-fer-nome input', 'Outro nome'); await clicar(p, P + 'button', 'Salvar alteração', 900); confere('feriado corrigido grava', de(b, 'feriados')[0]?.metodo === 'PATCH'); await clicar(p, P + '.acn-fer-anos button', '2027', 300); await clicar(p, P + 'tbody button', 'Remover', 500); await clicar(p, DIAL + 'button', 'Cancelar'); await sair(p, 'feriado gravado, ano trocado e Remover cancelado: não pergunta', false); });
  await cena('feriados', {}, async (p, b) => { await por(p, P + 'input[type=date]', '2027-04-01'); await por(p, P + '.acn-fer-nome input', 'Ponte'); await por(p, P + '.acn-fer-form select', 'estadual'); await clicar(p, '.acn-adm-abas button', 'Lixeira', 500); await clicar(p, DIAL + 'button', 'Salvar e fechar', 1300); confere('feriado: salvar e sair grava e sai', de(b, 'feriados').length === 1 && await hash(p) === '#/admin/lixeira', [de(b, 'feriados').length, await hash(p)]); });
  await cena('notificacoes', {}, async (p) => { await clicar(p, P + '.acn-resp-chip button', 'Remover RUI', 500); await clicar(p, DIAL + 'button', 'Cancelar'); await sair(p, 'Remover cancelado não pergunta', false); });
  await cena('perfis', {}, async (p, b) => { await abrirItem(p, 'Compras'); await clicar(p, DET + 'button', 'Excluir', 500); await sim(p, 900); confere('excluído: a ficha fecha', !await p.$(DET) && de(b, 'admin_perfis_sistema')[0]?.metodo === 'DELETE'); await clicar(p, '.acn-adm-topo button', 'Novo Perfil', 500); await clicar(p, J + 'button', 'Marcar todas', 300); await p.mouse.click(8, 400); await espera(500); confere('marcar todas e clicar fora pergunta', /Continuar/.test(await texto(p, DIAL))); });
  await cena('usuarios', { largura: 880 }, async p => { await abrirItem(p, 'RUI EXEMPLO'); confere('880 px: com a ficha ao lado, a busca continua', (await textos(p, '.acn-adm-topo')).length === 1); });
  await cena('usuarios', {}, async (p, b) => { await por(p, '.acn-vn-busca input', 'rui'); await abrirItem(p, 'RUI EXEMPLO'); await clicar(p, '.acn-adm-barra .acn-chips button', 'Matriz', 400); await por(p, '.acn-mx-filtros input', 'lia'); await sair(p, 'busca e filtro não contam como não salvo', false); });
};
const LEITURA = { usuarios: 'auth_usuarios', perfis: 'admin_perfis_sistema', plataformas: 'plataformas_licitacao', alcadas_aprovacao: 'compras_alcadas_aprovacao', alcadas_aprovacao_fretes: 'fretes_alcadas_aprovacao', departamentos_compras: 'compras_departamentos', contratos_padrao: 'contratos_padrao', email_cfg: 'configuracoes_sistema', cotacoes_cfg: 'configuracoes_sistema', markup_cfg: 'configuracoes_sistema', nfc_cfg: 'configuracoes_sistema', notificacoes: 'notificacoes_responsaveis', kpis: 'oples', avisos: 'avisos_sistema', logs: 'logs_movimentacao_opl', dados: 'oples', lixeira: 'lixeira' };
for (const [painel, tab] of Object.entries(LEITURA)) partes['falha-' + painel] = () => cena(painel, { antes: b => { b.falha[tab] = true; } }, async (p, b) => {
  confere(painel + ': leitura recusada avisa e oferece tentar de novo', /Não foi possível (ler|contar)/.test(await texto(p, P)) && (await textos(p, P + 'button')).includes('Tentar de novo'), (await texto(p, P)).slice(0, 300)); confere(painel + ': e nunca diz que está vazio', !/Nenhum (usuário|perfil|nível|departamento|contrato|registro|log|aviso)|Nenhuma plataforma|Lixeira vazia|Nenhum responsável/.test(await texto(p, P)));
  b.falha[tab] = false; for (let n = (await textos(p, P + 'button')).filter(x => x === 'Tentar de novo').length; n--;) await clicar(p, P + 'button', 'Tentar de novo', 900); confere(painel + ': tentar de novo resolve', !/Não foi possível ler/.test(await texto(p, P)), (await texto(p, P)).slice(0, 300));
});
partes.naoAdmin = () => cena('avisos', { usuario: { perfil: 'Gerente', eh_dev: false } }, async p => { confere('quem não é Admin não publica aviso', !await p.$('#acn-avsa-titulo')); });
const TAM = { computador: { largura: 1440, altura: 900 }, notebook: { largura: 1280, altura: 720 }, escuro: { largura: 1440, altura: 900, escuro: true }, meia: { largura: 760, altura: 900 }, tablet: { largura: 820, altura: 1180, toque: true }, deitado: { largura: 1180, altura: 820, toque: true }, celular: { largura: 390, altura: 844, toque: true }, celularEscuro: { largura: 360, altura: 740, toque: true, escuro: true } };
for (const [n, o] of Object.entries(TAM)) {
  const m = async (p, parte, raiz = '.acn-admv') => { await foto(p, `${n}-${parte}`); const r = await medir(p, raiz); confere(`layout ${n} ${parte}`, !r.length, r); };
  const voltar = async p => { if ((await textos(p, '.acn-vn-voltar')).length) await clicar(p, '.acn-vn-voltar', ''); };
  partes[`layout-${n}-pessoas`] = () => cena('usuarios', { visao: 'lista', ...o }, async p => { await m(p, 'usuarios'); await abrirItem(p, 'MARINA'); await m(p, 'usuario'); await clicar(p, DET + 'button', 'Editar', 500); await m(p, 'usuario-janela', J); await p.$eval('.acn-modal-corpo', e => { e.scrollTop = 1e5; }); await m(p, 'usuario-janela-fim', J); await clicar(p, J + '.acn-modal-rodape button', 'Cancelar'); await voltar(p); await clicar(p, VISAO, 'Tabela', 500); await m(p, 'usuarios-tabela'); await clicar(p, '.acn-adm-barra .acn-chips button', 'Matriz', 500); await m(p, 'matriz'); await clicar(p, '.acn-adm-barra .acn-chips button', 'Histórico', 700); await m(p, 'historico'); if (o.largura < 900) { await clicar(p, '.acn-relv-trocar', ''); await m(p, 'escolher'); } });
  partes[`layout-${n}-paineis`] = () => cena('perfis', { visao: 'lista', ...o }, async p => { for (const x of PAINEIS.slice(1)) { await p.evaluate(h => { location.hash = h; }, '#/admin/' + ESTADO(x)); await espera(750); await m(p, x); if (x === 'perfis') { await abrirItem(p, 'Perfil Inventado'); await m(p, 'perfil'); await voltar(p); } if (NOVO[x]) { await clicar(p, P + 'button', NOVO[x], 450); await m(p, x + '-novo', await janelas(p) ? J : '.acn-admv'); await clicar(p, (await janelas(p) ? J : P) + 'button', 'Cancelar'); } await p.$eval('.acn-relv-painel', e => { e.scrollTop = 1e5; }); await m(p, x + '-fim'); } });
}
(async () => {
  if (process.env.RETRATO) { await fazerRetrato(); erros.forEach(e => console.log('FALHA ' + e)); console.log('retrato guardado'); process.exit(erros.length ? 1 : 0); }
  const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 500)}`); } } };
  await Promise.all(Array.from({ length: 5 }, roda));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
