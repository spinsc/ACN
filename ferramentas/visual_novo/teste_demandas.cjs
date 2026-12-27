// Testa as DEMANDAS GERAIS (etapa 2b): o painel, a janela da demanda, a Nova Demanda e as peças de campo, com dados INVENTADOS e um banco de mentira que guarda o que a tela grava.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_demandas.cjs
//   SO=painel|simples|formularios|etapas|encerradas|compras|financeiro|nova|participantes|permissoes|falhas|layout roda uma parte;  FOTOS=<pasta fora do repositório> guarda as fotos.
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const { banco, uuid, emDias, pararRelogio } = require('./demandas_dados_inventados.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 500) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
async function sistema(tela = 'serralheria', { falha, falhaGravar, mexer, ...o } = {}) {
  const b = banco({ falha, falhaGravar, usuario: o.usuario || USUARIO_ADMIN }); if (mexer) mexer(b);
  const t = await entrar({ largura: 1440, altura: 900, simular: b.simular, escritaSimulada: b.escrita, ...o });
  await pararRelogio(t.page); await t.page.goto(BASE + '#/' + tela, { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
  await t.page.waitForFunction(() => document.querySelector('.acn-dem-card, .acn-dem-jan') || /Não foi possível/.test((document.querySelector('.acn-dem-lista') || {}).innerText || ''), { timeout: 45000 }).catch(() => {}); await espera(1200);
  return { ...t, b, p: t.page };
}
const VISIVEL = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, VISIVEL);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const ver = async (p, s) => (await textos(p, s)).length > 0;
const clicar = async (p, s, t, ms = 350) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || b.getAttribute('aria-label') === q || b.title === q); if (e) e.click(); return !!e; }, s, t, VISIVEL);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 200)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, y) => { const e = document.querySelector(x); if (!e) throw new Error('não achei o campo ' + x); const proto = e.tagName === 'SELECT' ? HTMLSelectElement : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; e.focus(); Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(e, y); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, v).then(() => espera(150));
/** O campo pelo nome escrito em cima dele. */
const campo = (p, nome, v, onde = '.acn-vn-janela') => p.evaluate((o, n) => { document.querySelectorAll('[data-prova-campo]').forEach(e => e.removeAttribute('data-prova-campo')); const l = [...document.querySelectorAll(o + ' .acn-dem-campo')].filter(e => e.querySelector('.acn-label').innerText.trim().startsWith(n)).pop(); const c = l && l.querySelector('input, select, textarea'); if (!c) throw new Error('sem o campo ' + n); c.setAttribute('data-prova-campo', ''); }, onde, nome).then(() => por(p, '[data-prova-campo]', v));
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, n + '.png') }) : null);
const gravou = (t, re, corpo) => t.gravacoes.some(g => re.test(g.metodo + ' ' + g.url) && (!corpo || corpo.test(g.corpo || '')));
const ultima = (t, re) => { const g = t.gravacoes.filter(x => re.test(x.metodo + ' ' + x.url)).pop(); try { return JSON.parse(g.corpo); } catch { return g || null; } };
const abrirDemanda = async (p, titulo) => { await clicar(p, '.acn-dem-card', titulo, 0); await p.waitForSelector('.acn-dem-jan', { timeout: 15000 }); await espera(900); };
const fechar = p => clicar(p, '.acn-dem-jan .acn-fechar', null, 600);
const confirmar = async (p, sim = true) => { await espera(200); await p.evaluate(s => { const b = [...document.querySelectorAll('.acn-dialogo button, [role=alertdialog] button')].filter(x => x.getClientRects().length); const e = s ? b[b.length - 1] : b[0]; if (!e) throw new Error('sem pergunta aberta'); e.click(); }, sim); await espera(700); };
const J = '.acn-dem-jan ', RODAPE = '.acn-dem-jan > .acn-modal-rodape button', LADO = '.acn-dem-jan .acn-vn-janela-lado ';
const hash = p => p.evaluate(() => location.hash);

async function painel() {
  const t = await sistema(), { p } = t;
  try {
    await foto(p, 'painel');
    confere('painel: título com o setor', /Demandas Avulsas — Serralheria/.test(await texto(p, '.acn-dem-cab')), await texto(p, '.acn-dem-cab'));
    confere('painel: vencidas e urgentes no cabeçalho', /2 vencidas/.test(await texto(p, '.acn-dem-cab')) && /1 urgente/.test(await texto(p, '.acn-dem-cab')), await texto(p, '.acn-dem-cab'));
    confere('painel: abre nas ativas', (await textos(p, '.acn-dem-card')).length === 5 && /5 demandas/.test(await texto(p, '.acn-dem-quantas')), await textos(p, '.acn-dem-card b'));
    const c = (await textos(p, '.acn-dem-card')).find(x => x.startsWith('Suporte da sirene')) || '';
    for (const [n, re] of [['vencida', /Vencida/], ['situação', /Pendente/], ['prioridade', /Prioridade alta/], ['descrição', /Fazer dois suportes/], ['responsável', /Otávio Exemplo/], ['prazo', /\d\d\/\d\d\/\d{4}/], ['vínculo e quantos mais', /OP: A9001\.2612\/01 — Prefeitura de Vale Azul \+1/], ['itens', /1 item/]]) confere('cartão: ' + n, re.test(c), c);
    confere('cartão: envolvidos com os nomes na dica; quantas informações', await p.evaluate(() => { const c = document.querySelector('.acn-dem-card'); const m = c.querySelector('[title^="Envolvidos: Lia Exemplo, Rui Exemplo"]'); return m && m.innerText.trim() === '2' && c.querySelector('[title="Informações no histórico"]').innerText.trim() === '2'; }));
    const andamento = (await textos(p, '.acn-dem-card')).find(x => x.startsWith('Base do rádio')) || '', pausada = (await textos(p, '.acn-dem-card')).find(x => x.startsWith('Reforço')) || '';
    confere('cartão: tempo rodando; tempo pausado', /1h ?30/.test(andamento) && !/pausada/.test(andamento) && /pausada/.test(pausada), { andamento, pausada });
    confere('cartão: vence em N dias', /Vence amanhã/.test(andamento), andamento);
    const et = (await textos(p, '.acn-dem-card')).find(x => x.startsWith('Protótipo')) || '';
    confere('cartão: etapas, vencida e barra', /1\/3 etapas/.test(et) && /1 etapa\(s\) vencida\(s\)/.test(et) && await ver(p, '.acn-dem-card .acn-dem-prog'), et);
    confere('cartão: setores da composta', /1\/2 setores/.test((await textos(p, '.acn-dem-card')).find(x => x.startsWith('Suportes para o lote')) || ''));
    await clicar(p, '.acn-dem-vencidas'); confere('vencidas do cabeçalho liga o filtro', (await textos(p, '.acn-dem-card')).length === 2 && !/urgente/.test(await texto(p, '.acn-dem-cab')));
    await clicar(p, '.acn-dem-vencidas'); confere('e desliga', (await textos(p, '.acn-dem-card')).length === 5);
    await clicar(p, '.acn-dem-filtros button', 'Encerradas'); confere('filtro Encerradas', (await textos(p, '.acn-dem-card b')).sort().join() === 'Chapa de proteção,Pedido repetido', await textos(p, '.acn-dem-card b'));
    await clicar(p, '.acn-dem-filtros button', 'Todas'); confere('filtro Todas', (await textos(p, '.acn-dem-card')).length === 7);
    const S = 'select[aria-label="Filtrar por status"]', R = 'select[aria-label="Filtrar por responsável"]';
    await por(p, S, 'Cancelada'); confere('status encerrado leva a Encerradas', await texto(p, '.acn-dem-filtros .on') === 'Encerradas' && (await textos(p, '.acn-dem-card')).length === 1, await texto(p, '.acn-dem-filtros .on'));
    await por(p, S, 'Pendente'); confere('status aberto volta às Ativas', await texto(p, '.acn-dem-filtros .on') === 'Ativas' && (await textos(p, '.acn-dem-card')).length === 2);
    confere('responsáveis da lista, em ordem', (await p.evaluate(s => [...document.querySelectorAll(s + ' option')].map(o => o.textContent).join(), R)) === 'Responsável: Todos,Otávio Exemplo,Rui Exemplo');
    await por(p, R, 'Rui Exemplo'); confere('vazio diz a frase', /Nenhuma demanda ativa/.test(await texto(p, '.acn-dem-lista')), await texto(p, '.acn-dem-lista'));
    await clicar(p, '.acn-dem-filtros button', 'Limpar filtros'); confere('Limpar filtros', (await textos(p, '.acn-dem-card')).length === 5 && !(await textos(p, '.acn-dem-filtros button')).includes('Limpar filtros'));
    await clicar(p, '.acn-dem-cab h2'); confere('clicar no cabeçalho recolhe', !await ver(p, '.acn-dem-lista')); await clicar(p, '.acn-dem-cab h2'); confere('e abre de novo', await ver(p, '.acn-dem-lista'));
    await p.evaluate(() => document.querySelector('.acn-dem-card').focus()); await p.keyboard.press('Enter'); await p.waitForSelector('.acn-dem-jan', { timeout: 15000 }); await espera(500);
    confere('o cartão abre pelo teclado, com o endereço da demanda', await hash(p) === '#/demanda/' + uuid(1), await hash(p));
    await p.goBack(); await espera(900); confere('o Voltar fecha a janela', !await ver(p, '.acn-dem-jan'));
    confere('painel: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function simples() {
  const t = await sistema(), { p, b } = t, d = b.linhas.find(x => x.id === uuid(1));
  try {
    await abrirDemanda(p, 'Suporte da sirene'); await foto(p, 'demanda');
    confere('janela: título, situação, prioridade, setor e responsável', /^Suporte da sirene para o teto alto/.test(await texto(p, J + '.acn-modal-cab')) && /Pendente/.test(await texto(p, J + '.acn-modal-cab')) && /Prioridade alta/.test(await texto(p, J + '.acn-modal-cab')) && /Serralheria · Otávio Exemplo/.test(await texto(p, J + '.acn-modal-cab')), await texto(p, J + '.acn-modal-cab'));
    confere('janela: vencida, com a data', /Demanda vencida Prazo: \d\d\/\d\d\/\d{4}/.test(await texto(p, J + '.acn-vn-faixa')), await texto(p, J + '.acn-vn-faixa'));
    confere('janela: as ações da pendente, para o Admin', (await textos(p, RODAPE)).join() === 'Iniciar Execução,Reatribuir,Reprogramar,Editar,Cancelar demanda', await textos(p, RODAPE));
    const corpo = await texto(p, J + '.acn-vn-janela-corpo');
    for (const [n, re] of [['descrição', /Fazer dois suportes/], ['observações', /Combinar a furação/], ['itens', /Itens \(1\).*2× Suporte dobrado 3 mm.*preto fosco/], ['criado por', /Marina Exemplo · /], ['envolvidos', /Lia Exemplo.*Rui Exemplo/], ['histórico, o mais novo em cima', /Histórico \(2\).*Reprogramação · Marina.*Prazo reprogramado.*O material chegou/i], ['reserva do veículo', /Van de teste.*Buscar material · Rui Exemplo.*Reservado/], ['arquivos', /Arquivos \(2\).*desenho do suporte\.pdf.*Medidas finais/i]]) confere('janela: ' + n, re.test(corpo), corpo.slice(0, 700));
    confere('janela: o link da descrição é clicável', await ver(p, J + '.acn-dem-texto a[href="https://exemplo.invalid/desenho"]'));
    confere('janela: vínculos clicáveis e Baixar todos', (await textos(p, LADO + '.acn-dmi-chip.link')).length === 2 && /Baixar todos \(2\)/.test(await texto(p, LADO)), await textos(p, LADO + 'button'));
    // copiar o link
    await p.evaluate(() => { window.__copiado = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async x => { window.__copiado.push(x); } } }); });
    await clicar(p, J + 'button', 'Copiar o link desta demanda'); confere('copiar o link', (await p.evaluate(() => window.__copiado))[0] === BASE + '#/demanda/' + uuid(1), await p.evaluate(() => window.__copiado));
    // informação nova
    confere('Adicionar começa desligado', await p.evaluate(() => [...document.querySelectorAll('.acn-dem-nota button')].find(x => x.innerText.trim() === 'Adicionar').disabled));
    await por(p, '.acn-dem-nota textarea', 'Falta a pintura'); await clicar(p, '.acn-dem-nota button', 'Adicionar', 900);
    confere('informação entra no histórico e limpa a caixa', /Falta a pintura/.test(await texto(p, '.acn-dem-hist')) && await p.evaluate(() => document.querySelector('.acn-dem-nota textarea').value) === '' && d.informacoes.length === 3, d.informacoes);
    // @menção: a lista abre com o visual novo e escreve o nome
    await p.focus('.acn-dem-nota textarea'); await p.type('.acn-dem-nota textarea', 'Ver com @Li'); await espera(400);
    confere('menção: lista com quem casa', /@Lia Exemplo/.test(await texto(p, '.acn-sug.acn-vn')), await texto(p, '.acn-sug'));
    await p.evaluate(() => document.querySelector('.acn-sug-item').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))); await espera(300);
    confere('menção: o nome entra no texto', await p.evaluate(() => document.querySelector('.acn-dem-nota textarea').value) === 'Ver com @Lia Exemplo ');
    await p.mouse.click(5, 450); await espera(500); confere('clicar fora com texto escrito pergunta', await ver(p, '.acn-dialogo-saida')); await clicar(p, '.acn-dialogo-saida button', 'Continuar na janela');
    await clicar(p, '.acn-dem-nota button', 'Adicionar', 1200); confere('menção: avisa a pessoa', gravou(t, /POST .*\/mencoes/, /Lia Exemplo/));
    // arquivos
    const [escolha] = await Promise.all([p.waitForFileChooser({ timeout: 8000 }), p.evaluate(() => document.querySelector('.acn-dem-anexar input').click())]);
    const arq = path.join(require('os').tmpdir(), 'desenho çom acento (v2).txt'); fs.writeFileSync(arq, 'teste'); await escolha.accept([arq]); await espera(1500);
    confere('anexar grava com o nome original', gravou(t, /POST .*\/demanda_avulsa_anexos/, /desenho çom acento \(v2\)\.txt/) && /Arquivos \(3\)/i.test(await texto(p, LADO)), await texto(p, LADO + 'h3'));
    await clicar(p, LADO + 'button', 'Excluir o arquivo foto da peca.jpg'); confere('excluir arquivo pergunta', /Remover este arquivo/.test(await p.evaluate(() => document.body.innerText))); await confirmar(p);
    confere('excluir arquivo apaga só ele', gravou(t, new RegExp('DELETE .*id=eq.' + uuid(901))) && /Arquivos \(2\)/i.test(await texto(p, LADO)), await texto(p, LADO + 'h3'));
    await clicar(p, LADO + '.acn-dex-link', 'editar descrição'); await por(p, LADO + '.acn-dex-edita-campo', 'Medidas revistas'); await clicar(p, LADO + '.acn-dex-edita button', 'Salvar', 900); confere('descrição do anexo', /Medidas revistas/.test(await texto(p, LADO)));
    // formação de preço
    await clicar(p, LADO + 'button', 'Vincular formação de preço'); await por(p, LADO + '.acn-vcp-busca', 'Vale'); await espera(900);
    confere('formação: a busca acha', /C-9001 — Proposta de Vale Azul · v2/.test(await texto(p, '.acn-vcp-lista')), await texto(p, '.acn-vcp-lista'));
    await p.evaluate(() => document.querySelector('.acn-vcp-item').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))); await espera(1200);
    confere('formação: vincula na hora, com histórico', d.vinculos.some(v => v.tipo === 'formacao') && /Formação de preço vinculada/.test(JSON.stringify(d.informacoes)));
    await clicar(p, LADO + '.acn-fdd .acn-dmi-chip-x'); await confirmar(p); await espera(500); confere('formação: tira com pergunta', !d.vinculos.some(v => v.tipo === 'formacao') && d.vinculos.length === 2, d.vinculos);
    // veículo
    await clicar(p, LADO + 'button', 'Reservar veículo', 900); confere('reservar veículo abre a janela', await ver(p, '[aria-label="Veículo da reserva"]')); await p.evaluate(() => { const j = [...document.querySelectorAll('.modal-overlay')].pop(); [...j.querySelectorAll('button')].find(x => /^(Fechar|Cancelar)$/.test(x.innerText.trim()) || x.getAttribute('aria-label') === 'Fechar').click(); }); await espera(500);
    await clicar(p, LADO + '.acn-dem-reserva', null, 900); confere('clicar na reserva abre a que existe', await p.evaluate(() => (document.querySelector('[aria-label="Observação da reserva"]') || {}).tagName === 'INPUT' || !!document.querySelector('[aria-label="Veículo da reserva"]')));
    confere('simples: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function formularios() {
  const t = await sistema(), { p, b } = t, d = b.linhas.find(x => x.id === uuid(1));
  try {
    await abrirDemanda(p, 'Suporte da sirene');
    // iniciar, pausar, retomar e concluir
    await clicar(p, RODAPE, 'Iniciar Execução'); confere('iniciar pergunta', /Marcar início da execução agora/.test(await p.evaluate(() => document.body.innerText))); await confirmar(p);
    confere('iniciar abre o relógio', d.status === 'Em Andamento' && d.trechos.length === 1 && /Em execução\. Pausa sozinha às 17:48/.test(await texto(p, J + '.acn-vn-faixa')), await texto(p, J + '.acn-vn-faixa'));
    confere('ações em andamento', (await textos(p, RODAPE)).join() === 'Pausar,Concluir,Reatribuir,Reprogramar,Editar,Cancelar demanda', await textos(p, RODAPE));
    await clicar(p, RODAPE, 'Pausar', 900); confere('pausar fecha o trecho, sem pedir motivo', !!d.trechos[0].ate && /Pausada\. O tempo não está contando/.test(await texto(p, J + '.acn-vn-faixa')) && /Pausada/.test(await texto(p, J + '.acn-modal-cab')), d.trechos);
    await clicar(p, RODAPE, 'Retomar'); await confirmar(p); confere('retomar abre outro trecho', d.trechos.length === 2 && !d.trechos[1].ate, d.trechos);
    // reatribuir
    await clicar(p, RODAPE, 'Reatribuir'); await campo(p, 'Nome *', ''); await clicar(p, J + '.acn-dem-form button', 'Salvar'); confere('designar sem nome avisa', (await lerAlertas(p)).includes('Informe o responsável!'), await lerAlertas(p));
    await campo(p, 'Nome *', 'Rui Exemplo'); await campo(p, 'E-mail', 'rui@exemplo.invalid'); await campo(p, 'Prazo *', '2030-03-05'); await foto(p, 'designar'); await clicar(p, J + '.acn-dem-form button', 'Salvar', 900);
    confere('reatribuir grava e fecha o formulário', d.responsavel_nome === 'Rui Exemplo' && d.prazo.startsWith('2030-03-05') && !await ver(p, J + '.acn-dem-form'), [d.responsavel_nome, d.prazo]);
    // reprogramar
    await clicar(p, RODAPE, 'Reprogramar'); await clicar(p, J + '.acn-dem-form button', 'Confirmar'); confere('reprogramar sem data avisa', (await lerAlertas(p)).includes('Informe a nova data!'));
    confere('reprogramar mostra o prazo atual', /Prazo atual: 05\/03\/2030/.test(await texto(p, J + '.acn-dem-form')), await texto(p, J + '.acn-dem-form'));
    await campo(p, 'Nova data *', '2030-04-10'); await campo(p, 'Motivo', 'o cliente pediu'); await clicar(p, J + '.acn-dem-form button', 'Confirmar', 900);
    confere('reprogramar grava a data e o histórico', d.prazo.startsWith('2030-04-10') && /05\/03\/2030 → 10\/04\/2030 — Motivo: o cliente pediu/.test(JSON.stringify(d.informacoes)), d.informacoes.slice(-1));
    // editar
    await p.evaluate(() => { const c = document.querySelector('.acn-vn-janela-corpo'); c.scrollTop = c.scrollHeight; }); await clicar(p, RODAPE, 'Editar', 700); await foto(p, 'editar');
    confere('editar com a janela rolada mostra o começo do formulário', await p.evaluate(() => { const f = document.querySelector('.acn-dem-forms > *').getBoundingClientRect(), c = document.querySelector('.acn-vn-janela-corpo').getBoundingClientRect(); return f.top >= c.top - 1 && f.top < c.bottom - 40; }));
    confere('editar esconde os dados e mostra os campos', !await ver(p, LADO + '.acn-fdd') && (await textos(p, J + '.acn-dem-form .acn-label')).join().includes('Título,Descrição,Prioridade'), await textos(p, J + '.acn-dem-form .acn-label'));
    await campo(p, 'Título', ' '); await clicar(p, J + '.acn-dem-form > .acn-dem-bts button', 'Salvar'); confere('título vazio avisa', (await lerAlertas(p)).includes('Informe o título!'));
    await campo(p, 'Título', 'Suporte novo'); await clicar(p, J + '.acn-dem-form .acn-chips button', 'Baixa');
    await clicar(p, J + '.acn-dmi-mais'); await p.evaluate(() => { const i = [...document.querySelectorAll('.acn-dem-jan .acn-dmi-busca input')].pop(); i.setAttribute('data-prova-item', ''); }); await por(p, '[data-prova-item]', 'Parafuso M6');
    await p.evaluate(() => { const c = [...document.querySelectorAll('.acn-dem-jan .acn-vcp-tipos button')].find(x => x.innerText.trim() === 'OP'); c.click(); }); await espera(300); await por(p, J + '.acn-dem-form .acn-vcp-busca', 'A9001'); await espera(900);
    await p.evaluate(() => [...document.querySelectorAll('.acn-vcp-item')].pop().dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))); await espera(700);
    await clicar(p, J + '.acn-dem-form > .acn-dem-bts button', 'Salvar', 1200);
    confere('editar grava título, prioridade, itens e vínculos', d.titulo === 'Suporte novo' && d.prioridade === 'Baixa' && d.itens.length === 2 && d.itens[1].nome === 'Parafuso M6' && d.vinculos.length === 3 && /Suporte novo/.test(await texto(p, J + 'h1')), { t: d.titulo, p: d.prioridade, i: d.itens, v: d.vinculos.length });
    // cancelar a demanda
    await clicar(p, RODAPE, 'Cancelar demanda'); await clicar(p, J + '.acn-dem-form button', 'Confirmar cancelamento'); confere('cancelar pede o motivo', (await lerAlertas(p)).includes('Informe o motivo do cancelamento.'));
    await clicar(p, RODAPE, 'Editar'); await clicar(p, J + '.acn-dem-form button', 'Voltar'); await clicar(p, RODAPE, 'Editar');
    await clicar(p, RODAPE, 'Concluir'); confere('concluir pergunta', /Concluir a demanda "Suporte novo"/.test(await p.evaluate(() => document.body.innerText))); await confirmar(p); await espera(500);
    confere('concluir grava, resolve as menções e troca as ações', d.status === 'Concluída' && !!d.data_fim && gravou(t, /rpc\/mencoes_resolver_todos/) && (await textos(p, RODAPE)).join() === 'Reatribuir,Editar,Reabrir', await textos(p, RODAPE));
    await clicar(p, RODAPE, 'Reabrir'); await clicar(p, J + '.acn-dem-form button', 'Confirmar reabertura'); confere('reabrir pede o motivo', (await lerAlertas(p)).includes('Informe o motivo da reabertura.'));
    await campo(p, 'Voltar para', 'Em Andamento'); await campo(p, 'Motivo da reabertura', 'foi sem querer'); await clicar(p, J + '.acn-dem-form button', 'Confirmar reabertura', 900); confere('reabrir volta com o tempo guardado', d.status === 'Em Andamento' && d.trechos.length === 2 && d.data_fim === null, d.trechos);
    await clicar(p, RODAPE, 'Cancelar demanda'); await campo(p, 'Motivo do cancelamento', 'não precisa mais'); await clicar(p, J + '.acn-dem-form button', 'Confirmar cancelamento', 1000);
    confere('cancelar grava quem e por quê', d.status === 'Cancelada' && d.motivo_cancelamento === 'não precisa mais' && /Cancelada por ZZTESTE em .* não precisa mais/.test(await texto(p, J + '.acn-vn-faixa')), await texto(p, J + '.acn-vn-faixa'));
    confere('cancelada: o Admin só reabre', (await textos(p, RODAPE)).join() === 'Reabrir', await textos(p, RODAPE));
    await fechar(p); confere('fechar volta ao endereço da tela', /^#\/serralheria/.test(await hash(p)) && !await ver(p, '.acn-dem-jan'), await hash(p));
    confere('formulários: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function etapas() {
  const t = await sistema(), { p, b } = t, d = b.linhas.find(x => x.id === uuid(4));
  try {
    await abrirDemanda(p, 'Protótipo do rack'); await foto(p, 'etapas');
    confere('etapas: resumo', /Serralheria · 1\/3 etapas concluídas/.test(await texto(p, J + '.acn-modal-cab')) && /33%/.test(await texto(p, J + '.acn-vn-parte > h3')) && /trabalhadas nas etapas/.test(await texto(p, J + '.acn-vn-parte > h3')), await texto(p, J + '.acn-vn-parte > h3'));
    confere('etapas: sem prazo da demanda, a linha Prazo não aparece', !/Prazo/.test(await texto(p, LADO)), await texto(p, LADO));
    confere('etapas: a demanda com etapas não se inicia nem designa pelo topo', (await textos(p, RODAPE)).join() === 'Reprogramar,Editar,Cancelar demanda', await textos(p, RODAPE));
    const e = await textos(p, '.acn-dem-etapa');
    confere('etapa concluída: só leitura', /Etapa 1 de 3 Concluída/.test(e[0]) && /Desenho aprovado/.test(e[0]) && !(await textos(p, '.acn-dem-etapa:nth-of-type(1) .acn-dem-etapa-bts button')).length, e[0]);
    confere('etapa em andamento: vencida, vínculo, reprogramação e observação', /Vencida/.test(e[1]) && /OP A9001\.2612\/01/.test(e[1]) && /faltou chapa/.test(e[1]) && /Cortadas as duas laterais/.test(e[1]), e[1]);
    const E = n => `.acn-dem-etapa[aria-label="Etapa ${n}"] `;
    confere('etapa em andamento: botões', (await textos(p, E(2) + '.acn-dem-etapa-bts button')).join() === 'Concluir,Pausar,Reprogramar', await textos(p, E(2) + '.acn-dem-etapa-bts button'));
    await clicar(p, E(2) + 'button', 'Pausar', 900); confere('pausar a etapa', !!d.etapas[1].trechos[0].ate && /Pausada/.test(await texto(p, E(2))));
    await clicar(p, E(2) + 'button', 'Retomar'); await confirmar(p); confere('retomar a etapa', d.etapas[1].trechos.length === 2);
    await clicar(p, E(3) + 'button', 'Iniciar'); await confirmar(p); confere('iniciar a etapa 3', d.etapas[2].status === 'Em Andamento' && d.etapas[2].trechos.length === 1);
    await clicar(p, E(3) + 'button', 'Reprogramar'); await clicar(p, E(3) + '.acn-dem-form button', 'Confirmar'); confere('reprogramar etapa pede a data', (await lerAlertas(p)).includes('Informe a nova data!'));
    await campo(p, 'Novo prazo *', '2030-05-06', E(3)); await clicar(p, E(3) + '.acn-dem-form button', 'Confirmar'); confere('e o motivo', (await lerAlertas(p)).includes('Informe o motivo da reprogramação!'));
    await campo(p, 'Motivo da reprogramação *', 'férias', E(3)); await clicar(p, E(3) + '.acn-dem-form button', 'Confirmar', 900); confere('reprogramar etapa grava', d.etapas[2].prazo.startsWith('2030-05-06') && d.etapas[2].reprogramacoes.length === 1 && /férias/.test(await texto(p, E(3))));
    await por(p, E(3) + '.acn-dem-anotar textarea', 'Separei o material'); await clicar(p, E(3) + '.acn-dem-anotar button', 'Adicionar', 1000); confere('observação da etapa', d.etapas[2].obs_execucao[0].texto === 'Separei o material' && /Separei o material/.test(await texto(p, E(3) + '.acn-dem-hist')));
    await clicar(p, E(3) + 'button', 'Vincular a um processo'); confere('vincular a etapa mostra os tipos', (await textos(p, E(3) + '.acn-vcp-tipos button')).join() === 'OP,OS,PV,Compra,OFI', await textos(p, E(3) + '.acn-vcp-tipos button')); await clicar(p, E(3) + '.acn-dem-form button', 'Cancelar');
    await clicar(p, E(2) + '.acn-dem-liga button', 'Editar'); await clicar(p, E(2) + 'button', 'Remover vínculo', 900); confere('tirar o vínculo da etapa', d.etapas[1].vinculo_id === null, d.etapas[1]);
    await clicar(p, E(2) + 'button', 'Concluir'); await confirmar(p); await clicar(p, E(3) + 'button', 'Concluir'); await confirmar(p); await espera(500);
    confere('concluir a última conclui a demanda', d.status === 'Concluída' && !!d.data_fim && gravou(t, /rpc\/mencoes_resolver_todos/) && /100%/.test(await texto(p, J + '.acn-vn-parte > h3')), d.status);
    confere('etapas: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function encerradas() {
  const t = await sistema(), { p } = t;
  try {
    await clicar(p, '.acn-dem-filtros button', 'Encerradas');
    await abrirDemanda(p, 'Pedido repetido'); confere('cancelada: quem, quando e por quê', /Cancelada por Marina Exemplo em .* aberta em duplicidade/.test(await texto(p, J + '.acn-vn-faixa')), await texto(p, J + '.acn-vn-faixa')); await fechar(p);
    await abrirDemanda(p, 'Chapa de proteção'); confere('pintura em leitura', await p.evaluate(() => { const c = document.querySelector('.acn-dem-jan .acn-pin input'); return c.checked && c.disabled; }) && /Tempo trabalhado/.test(await texto(p, LADO))); await fechar(p);
    await clicar(p, '.acn-dem-filtros button', 'Ativas'); await abrirDemanda(p, 'Suportes para o lote'); const g = await texto(p, LADO);
    confere('composta: a parte de cada setor', /1 de 2 setores concluíram/.test(g) && /Chicotes Lia Exemplo Concluída/.test(g) && /Serralheria \(esta\) ?sem responsável ainda Pendente/.test(g), g); confere('sem responsável: o botão é Designar', (await textos(p, RODAPE)).includes('Designar'));
    confere('encerradas: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function compras() {
  const t = await sistema('demanda/' + uuid(30)), { p, b } = t, d = b.linhas.find(x => x.id === uuid(30));
  try {
    await p.waitForSelector('.acn-dem-jan', { timeout: 20000 }); await espera(1200); await foto(p, 'compras');
    confere('demanda pelo endereço, por cima do Início', await hash(p) === '#/demanda/' + uuid(30));
    confere('comprador: gerar pedido, centro de custo e valores', (await textos(p, RODAPE)).includes('Gerar pedido de compra') && await ver(p, LADO + 'select.acn-dem-cheio') && (await textos(p, J + '.acn-dmi-view button')).includes('Preencher valores'), await textos(p, RODAPE));
    await por(p, LADO + 'select.acn-dem-cheio', uuid(650)); await espera(900); confere('centro de custo grava ao escolher', d.centro_custo === '10 — Bancada de teste' && /10 — Bancada de teste/.test(await texto(p, LADO)), d.centro_custo);
    await clicar(p, J + '.acn-dmi-view button', 'Preencher valores'); await por(p, J + '.acn-dmi-valedit', '12,50'); await clicar(p, J + '.acn-dmi-view button', 'Salvar valores', 900); confere('valores dos itens', Number(d.itens[0].valor_unitario) === 12.5 && /total R\$ ?125,00/.test(await texto(p, J + '.acn-dmi-view')), [d.itens, await texto(p, J + '.acn-dmi-view')]);
    await clicar(p, RODAPE, 'Gerar pedido de compra'); await confirmar(p); await espera(700);
    confere('gerar pedido liga a demanda', d.pedido_compra_id === uuid(660) && /PC-90010 · OC-2026-9010 · Fornecedor Exemplo/.test(await texto(p, '.acn-dem-pedido')) && !(await textos(p, RODAPE)).includes('Gerar pedido de compra'), await texto(p, '.acn-dem-pedido'));
    await clicar(p, '.acn-dem-pedido', null, 900); confere('o pedido abre no Compras', await avisou(p, /pedido/i) || /compras/.test(await hash(p)), await hash(p));
    confere('compras: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}
const avisou = async (p, re) => { for (let i = 0; i < 24; i++) { if ((await lerAlertas(p)).some(x => re.test(x))) return true; await espera(250); } return false; };

async function financeiro() {
  const t = await sistema('financeiro/demandas'), { p } = t;
  try {
    confere('financeiro: resumo do pagamento no cartão', await ver(p, '[data-teste="cartao-pagamento"]') && /Plotagem Exemplo/.test(await texto(p, '[data-teste="cartao-pagamento"]')), await texto(p, '.acn-dem-card'));
    await abrirDemanda(p, 'Pagar a plotagem'); confere('financeiro: o quadro do pagamento', /Favorecido Plotagem Exemplo/.test(await texto(p, '[data-teste="pagamento-detalhe"]')) && (await textos(p, '[data-teste="pagamento-detalhe"] button')).join() === 'Corrigir');
    confere('financeiro: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

/** 27/12/2026: o prazo é um DIA. Venceu ontem já é vencida desde a manhã de hoje (antes só depois do meio-dia seguinte), e o de hoje ainda não venceu, a qualquer hora. */
async function prazos() {
  const quando = { 'Suporte da sirene': 0, 'Base do rádio': -1, 'Reforço': 2, 'Suportes para o lote': 3 };
  const t = await sistema('serralheria', { mexer: b => { for (const [nome, dias] of Object.entries(quando)) b.linhas.find(l => l.titulo.startsWith(nome)).prazo = emDias(dias); } }), { p } = t;
  try {
    await foto(p, 'prazos'); const c = async nome => (await textos(p, '.acn-dem-card')).find(x => x.startsWith(nome)) || '';
    confere('prazo de hoje: vence hoje, sem estar vencida', /Vence hoje/.test(await c('Suporte da sirene')) && !/Vencida/.test(await c('Suporte da sirene')), await c('Suporte da sirene'));
    confere('prazo de ontem: vencida', /Vencida/.test(await c('Base do rádio')), await c('Base do rádio'));
    confere('prazo em 2 dias: avisa; em 3, não', /Vence em 2 dias/.test(await c('Reforço')) && !/Vence|Vencida/.test(await c('Suportes para o lote')), [await c('Reforço'), await c('Suportes para o lote')]);
    confere('prazos: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}
/** 27/12/2026: pôr uma pessoa na lista de envolvidos conta como mudança para quem sai da janela. */
async function envolvidos() {
  const t = await sistema('pcp/demandas'), { p } = t, SAIDA = '.acn-dialogo-saida', fora = async () => { await p.mouse.click(4, 450); await espera(600); };
  try {
    await clicar(p, '.acn-dem-cab button', 'Nova Demanda', 700); await fora(); confere('envolvidos: janela intacta fecha direto', !await ver(p, '.acn-dem-nova') && !await ver(p, SAIDA));
    await clicar(p, '.acn-dem-cab button', 'Nova Demanda', 700); await clicar(p, '.acn-dem-nova .acn-participantes button', 'Selecionar todos', 500); await espera(400); await fora(); confere('envolvidos: com alguém na lista, pergunta', await ver(p, SAIDA) && await ver(p, '.acn-dem-nova'), await textos(p, '.acn-dem-nova .acn-participantes'));
    confere('envolvidos: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

const NOVA = '.acn-dem-nova ', CRIAR = '.acn-dem-nova > .acn-modal-rodape button';
async function nova() {
  const t = await sistema('pcp/demandas'), { p, b } = t;
  try {
    await clicar(p, '.acn-dem-cab button', 'Nova Demanda', 700); await foto(p, 'nova');
    confere('nova: setores do PCP', (await textos(p, NOVA + '[aria-label="Setores de destino"] button')).length >= 6 && /^PCP$/.test(await texto(p, NOVA + '[aria-label="Setores de destino"] .on')), await textos(p, NOVA + '[aria-label="Setores de destino"] button'));
    await clicar(p, CRIAR, 'Criar'); confere('nova: pede o título', (await lerAlertas(p)).includes('Informe o título!'));
    const setor = s => clicar(p, NOVA + '[aria-label="Setores de destino"] button', s);
    await setor('Serralheria'); confere('nova: dois setores = composta', /Demanda composta para 2 setores \(PCP, Serralheria\)/.test(await texto(p, NOVA + '.acn-vn-faixa')) && (await textos(p, CRIAR)).includes('Criar para 2 setores') && !await ver(p, '.acn-dem-qtd') && !(await textos(p, NOVA + '.acn-label')).includes('Responsável'), await textos(p, CRIAR));
    await setor('PCP'); confere('nova: Serralheria pergunta da pintura', await ver(p, NOVA + '.acn-pin') && (await textos(p, NOVA + '.acn-label')).includes('Modelos e quantidades'), await textos(p, NOVA + '.acn-label'));
    await campo(p, 'Título *', 'Demanda criada no teste'); await campo(p, 'Descrição', 'Com @Lia Exemplo');
    await clicar(p, NOVA + '.acn-pin input'); await por(p, NOVA + '.acn-pin textarea', 'preta fosca');
    await clicar(p, NOVA + '.acn-chips[aria-label="Prioridade"] button', 'Alta');
    await por(p, NOVA + '.acn-ptp-sel', uuid(603)); confere('nova: envolvido entra', /Rui Exemplo/.test(await texto(p, NOVA + '.acn-participantes-chips')));
    await clicar(p, '.acn-dem-qtd button', 'Uma etapa a mais'); confere('nova: duas etapas', (await textos(p, NOVA + 'h4')).join() === 'Etapa 1 de 2,Etapa 2 de 2' && (await textos(p, CRIAR)).includes('Criar (2 etapas)'), await textos(p, CRIAR)); await foto(p, 'nova-etapas');
    await clicar(p, CRIAR, 'Criar'); confere('nova: etapa pede o responsável', (await lerAlertas(p)).includes('Informe o responsável da Etapa 1!'));
    await clicar(p, '.acn-dem-qtd button', 'Uma etapa a menos'); await campo(p, 'Responsável', 'Otávio Exemplo', NOVA); await campo(p, 'Prazo', '2030-01-02', NOVA);
    await clicar(p, CRIAR, 'Criar', 1800); const c = b.linhas[0];
    confere('nova: grava tudo e fecha', c.titulo === 'Demanda criada no teste' && c.setor === 'Serralheria' && c.prioridade === 'Alta' && c.pintura === true && c.pintura_tipo === 'preta fosca' && c.responsavel_nome === 'Otávio Exemplo' && c.responsavel_email === 'otavio@exemplo.invalid' && c.prazo.startsWith('2030-01-02') && c.membros.length === 1 && !await ver(p, '.acn-dem-nova'), c);
    confere('nova: avisa a mencionada e o envolvido', gravou(t, /POST .*\/mencoes/, /Lia Exemplo/) && gravou(t, /POST .*\/mencoes/, /Rui Exemplo/));
    // composta: uma parte por setor, com o mesmo grupo
    await clicar(p, '.acn-dem-cab button', 'Nova Demanda', 700); await setor('Chicotes'); await campo(p, 'Título *', 'Para dois'); await clicar(p, CRIAR, 'Criar para 2 setores', 1800);
    confere('composta: uma parte por setor', b.linhas[0].grupo_id && b.linhas[0].grupo_id === b.linhas[1].grupo_id && [b.linhas[0].setor, b.linhas[1].setor].sort().join() === 'Chicotes,PCP', [b.linhas[0].setor, b.linhas[1].setor]);
    // Compras fica sozinho, com o formulário da solicitação
    await clicar(p, '.acn-dem-cab button', 'Nova Demanda', 700);
    if ((await textos(p, NOVA + '[aria-label="Setores de destino"] button')).includes('Compras')) { await setor('Compras'); confere('Compras: formulário da solicitação', /Nova solicitação de compra/.test(await texto(p, NOVA + 'h1')) && (await textos(p, CRIAR)).join() === 'Enviar para Compras,Cancelar', await textos(p, CRIAR)); await clicar(p, CRIAR, 'Enviar para Compras'); confere('Compras: confere antes de enviar', (await lerAlertas(p)).some(x => /Informe o título/.test(x))); await setor('PCP'); }
    await p.mouse.click(5, 450); await espera(600); await p.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo-saida button')].find(x => /Fechar sem salvar/.test(x.innerText)); if (b) b.click(); }); await espera(500);
    confere('nova: clicar fora fecha', !await ver(p, '.acn-dem-nova'));
    await clicar(p, '.acn-dem-cab button', 'Nova Demanda', 700); await campo(p, 'Título *', 'Meio escrito'); await p.mouse.click(5, 450); await espera(600);
    confere('nova: com algo escrito, pergunta e oferece salvar', (await textos(p, '.acn-dialogo-saida button')).some(x => /Salvar e fechar/.test(x)) && (await textos(p, '.acn-dialogo-saida button')).some(x => /Fechar sem salvar/.test(x)), await textos(p, '.acn-dialogo-saida button'));
    confere('nova: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function participantes() {
  const t = await sistema(), { p, b } = t, d = b.linhas.find(x => x.id === uuid(1));
  try {
    await abrirDemanda(p, 'Suporte da sirene'); await clicar(p, LADO + 'button', 'Editar os envolvidos', 700); await foto(p, 'participantes');
    confere('participantes: quem já está e as ações', (await textos(p, '.acn-ptp-jan .acn-participante-chip')).join() === 'Lia Exemplo,Rui Exemplo' && (await textos(p, '.acn-ptp-jan .acn-modal-rodape button')).join() === 'Salvar,Cancelar', await textos(p, '.acn-ptp-jan button'));
    await clicar(p, '.acn-ptp-jan button', 'Tirar Lia Exemplo dos participantes'); await confirmar(p);
    await por(p, '.acn-ptp-jan .acn-ptp-sel', uuid(601)); await clicar(p, '.acn-ptp-jan .acn-modal-rodape button', 'Salvar', 1200);
    confere('participantes: grava, avisa só quem entrou e fecha', d.membros.map(m => m.nome).join() === 'Rui Exemplo,Otávio Exemplo' && t.gravacoes.filter(g => /\/mencoes/.test(g.url) && g.metodo === 'POST').length === 1 && !await ver(p, '.acn-ptp-jan') && await ver(p, '.acn-dem-jan'), d.membros);
  } finally { await t.browser.close(); }
}

/** Achado da revisão: a lista gravou e só o aviso falhou; a janela fecha (não há o que salvar) e a falha é dita. */
async function avisoQueFalha() {
  const t = await sistema('serralheria', { falhaGravar: /\/mencoes/ }), { p, b } = t, d = b.linhas.find(x => x.id === uuid(1));
  try {
    await abrirDemanda(p, 'Suporte da sirene'); await clicar(p, LADO + 'button', 'Editar os envolvidos', 700); await por(p, '.acn-ptp-jan .acn-ptp-sel', uuid(601)); await clicar(p, '.acn-ptp-jan .acn-modal-rodape button', 'Salvar', 1500);
    const a = (await lerAlertas(p)).join() + await texto(p, '.acn-aviso, .acn-toast'); confere('envolvidos: gravou e o aviso falhou: fecha e diz', d.membros.length === 3 && !await ver(p, '.acn-ptp-jan') && /Gravado, mas não consegui avisar/.test(a), [d.membros.length, a]);
  } finally { await t.browser.close(); }
}

async function permissoes() {
  const olhar = async (usuario, titulo) => { const t = await sistema('serralheria', { usuario: { ...USUARIO_ADMIN, abas_permitidas: ['serralheria'], ...usuario } }); await abrirDemanda(t.p, titulo); return t; };
  let t = await olhar({ perfil: 'Serralheria', nome: 'Lia Exemplo', email: 'lia@exemplo.invalid' }, 'Suporte da sirene');
  try { confere('envolvida: mexe nos envolvidos, não cancela nem reabre', (await textos(t.p, LADO + 'button')).includes('Editar os envolvidos') || (await texto(t.p, LADO)).includes('Editar'), await textos(t.p, LADO + 'button')); confere('envolvida: sem Cancelar demanda', (await textos(t.p, RODAPE)).join() === 'Iniciar Execução,Reatribuir,Reprogramar,Editar', await textos(t.p, RODAPE)); confere('envolvida: descreve os anexos', (await textos(t.p, LADO + '.acn-dex-link')).length === 2); } finally { await t.browser.close(); }
  t = await olhar({ perfil: 'Serralheria', nome: 'Outra Pessoa', email: 'outra@exemplo.invalid' }, 'Suporte da sirene');
  try { confere('de fora: não mexe nos envolvidos nem na descrição dos anexos', !/Envolvidos ?Editar/i.test(await texto(t.p, LADO)) && !(await textos(t.p, LADO + '.acn-dex-link')).length, await texto(t.p, LADO)); await fechar(t.p); await clicar(t.p, '.acn-dem-filtros button', 'Encerradas'); await abrirDemanda(t.p, 'Pedido repetido'); confere('de fora: a cancelada não tem ação nenhuma', !(await textos(t.p, RODAPE)).length); } finally { await t.browser.close(); }
  t = await olhar({ perfil: 'Serralheria', nome: 'Marina Exemplo', email: 'marina@exemplo.invalid' }, 'Suporte da sirene');
  try { confere('quem abriu cancela a demanda', (await textos(t.p, RODAPE)).includes('Cancelar demanda'), await textos(t.p, RODAPE)); } finally { await t.browser.close(); }
  t = await sistema('demanda/' + uuid(30), { usuario: { ...USUARIO_ADMIN, perfil: 'Serralheria', nome: 'Outra Pessoa', email: 'outra@exemplo.invalid', abas_permitidas: ['serralheria'] } });
  try { await t.p.waitForSelector('.acn-dem-jan', { timeout: 20000 }); await espera(900); confere('quem não compra: nem pedido, nem valores, nem centro de custo', !(await textos(t.p, RODAPE)).includes('Gerar pedido de compra') && !(await textos(t.p, J + '.acn-dmi-view button')).length && /não informado O comprador pode completar/.test(await texto(t.p, LADO)), await texto(t.p, LADO)); } finally { await t.browser.close(); }
}

async function falhas() {
  { const u = await sistema('serralheria'); try { await abrirDemanda(u.p, 'Suporte da sirene'); const c = await u.p.evaluate(() => { const e = document.createElement('div'); e.className = 'acn-ajuda acn-txt-erro'; document.querySelector('.acn-dem-jan .acn-vn-janela-meio').append(e); const x = getComputedStyle(e).color; e.remove(); return x; }); const [r, g, b] = c.match(/[\d.]+/g).map(Number); confere('mensagem de erro miúda continua vermelha', r > 2 * g && r > 2 * b, c); } finally { await u.browser.close(); } }
  let t = await sistema('serralheria', { falha: /\/demandas_avulsas\?select=\*&setor/ });
  try { confere('lista não lida: faixa vermelha, nunca "nenhuma demanda"', /Não foi possível ler as demandas/.test(await texto(t.p, '.acn-dem-lista')) && !/Nenhuma demanda/.test(await texto(t.p, '.acn-dem-lista')), await texto(t.p, '.acn-dem-lista')); await foto(t.p, 'lista-nao-lida'); } finally { await t.browser.close(); }
  t = await sistema('serralheria', { falha: /\/demanda_avulsa_anexos/, falhaGravar: /\/demandas_avulsas/ });
  try {
    await abrirDemanda(t.p, 'Suporte da sirene'); confere('demanda lida pela metade avisa', /Não foi possível atualizar esta demanda/.test(await texto(t.p, J + '.acn-vn-faixa')), await texto(t.p, J + '.acn-vn-faixa'));
    await por(t.p, '.acn-dem-nota textarea', 'Não vai gravar'); await clicar(t.p, '.acn-dem-nota button', 'Adicionar', 900); confere('gravação recusada: avisa e o texto fica', (await lerAlertas(t.p)).some(x => /Não foi possível registrar a informação/.test(x)) && await t.p.evaluate(() => document.querySelector('.acn-dem-nota textarea').value) === 'Não vai gravar', await lerAlertas(t.p));
    await clicar(t.p, RODAPE, 'Reprogramar'); await campo(t.p, 'Nova data *', '2030-04-10'); await clicar(t.p, J + '.acn-dem-form button', 'Confirmar', 900); confere('formulário recusado continua aberto', await ver(t.p, J + '.acn-dem-form'));
  } finally { await t.browser.close(); }
}

const PERFIS = { desktop: [1920, 1080, false], notebook: [1366, 650, false], 'meia-tela': [960, 900, false], 'tablet-deitado': [1180, 820, true], tablet: [820, 1180, true], celular: [390, 844, true], 'celular-pequeno': [360, 640, true] };
async function layout(nome) {
  const [largura, altura, toque] = PERFIS[nome], t = await sistema('serralheria', { largura, altura, toque }), { p } = t;
  const cena = async n => { for (const escuro of [false, true]) { await p.evaluate(e => document.body.classList.toggle('dark', e), escuro); await espera(450); const r = await medir(p, '.acn-dem, .acn-vn-janela'); confere(`layout ${nome}${escuro ? ' escuro' : ''}, ${n}`, !r.length, r.slice(0, 8)); await foto(p, `${nome}-${n}${escuro ? '-escuro' : ''}`); } await p.evaluate(() => document.body.classList.remove('dark')); };
  const rolar = f => p.evaluate(x => { const c = document.querySelector('.acn-vn-janela-corpo'); c.scrollTop = c.scrollHeight * x; }, f);
  try {
    await p.evaluate(() => document.querySelector('.acn-dem').scrollIntoView()); await cena('painel');
    await abrirDemanda(p, 'Suporte da sirene'); await cena('demanda'); await rolar(1); await cena('demanda-fim'); await clicar(p, RODAPE, 'Editar', 600); await cena('editar'); await clicar(p, RODAPE, 'Editar'); await clicar(p, RODAPE, 'Reatribuir'); await cena('designar'); await fechar(p);
    await abrirDemanda(p, 'Protótipo do rack'); await clicar(p, '.acn-dem-etapa button', 'Reprogramar'); await rolar(.4); await cena('etapas'); await fechar(p);
    await clicar(p, '.acn-dem-cab button', 'Nova Demanda', 600); await clicar(p, '.acn-dem-qtd button', 'Uma etapa a mais'); await cena('nova'); await rolar(1); await cena('nova-fim');
  } finally { await t.browser.close(); }
}

(async () => {
  const partes = { painel, prazos, envolvidos, simples, formularios, etapas, encerradas, compras, financeiro, nova, participantes, avisoQueFalha, permissoes, falhas };
  for (const n of Object.keys(PERFIS)) partes['layout-' + n] = () => layout(n);
  const so = (process.env.SO || '').split(',').filter(Boolean);
  const fila = Object.keys(partes).filter(k => !so.length || so.includes(k) || so.includes(k.split('-')[0]));
  const trabalhar = async () => { for (let k; (k = fila.shift());) { try { await partes[k](); } catch (e) { erros.push(`${k} parou: ${String(e && e.stack || e).slice(0, 420)}`); } } };
  await Promise.all([...Array(6)].map(trabalhar));   // seis navegadores por vez
  erros.forEach(e => console.log('FALHOU: ' + e));
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`);
  process.exit(erros.length ? 1 : 0);
})();
