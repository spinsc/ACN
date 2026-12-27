// Testa o Início, a janela de quem posta e o Calendário no visual novo (etapa 25), só com dados inventados (inicio_dados_inventados.cjs); o que a tela gravaria fica na memória do teste.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_inicio_vn.cjs     SO=inicio|falhas|…|layout-…   FOTOS=<pasta fora do repositório>
const fs = require('fs'), os = require('os'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./inicio_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 900) : '')); };
let vez = Promise.resolve(); const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const cena = async (rota, o, fazer) => {
  const b = D.criar(); if (o.antes) o.antes(b);
  const ler = (url, r) => (o.mencoes && /\/mencoes\?/.test(url) && r.method() === 'HEAD' ? { headers: { 'content-range': '*/' + o.mencoes } } : b.ler(url, r));
  const t = await entrar({ largura: 1440, altura: 900, escritaSimulada: b.escrever, ...o, simular: ler, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  try {
    await p.goto(BASE + '#/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(rota === 'inicio' ? '.acn-ini' : '.acn-calv', { timeout: 60000 }); await espera(1500);
    if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(400); }
    await fazer(p, b, t); confere(rota + ': sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
};
const nomeDe = "((b.getAttribute('aria-label')||'')+' '+b.innerText).replace(/\\s+/g,' ').trim()";
const clicar = async (p, s, q, ms = 450) => { const ok = await p.evaluate(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(s)})].find(b => b.getBoundingClientRect().height && !b.disabled && ${nomeDe}.includes(${JSON.stringify(q || '')})); if (b) b.click(); return !!b; })()`); if (!ok) throw new Error('não achei ' + s + ' ' + (q || '')); await espera(ms); };
const tem = (p, s, q) => p.evaluate(`[...document.querySelectorAll(${JSON.stringify(s)})].some(b => b.getBoundingClientRect().height && ${nomeDe}.includes(${JSON.stringify(q || '')}))`);
const texto = (p, s) => p.evaluate(x => [...document.querySelectorAll(x)].filter(e => e.getBoundingClientRect().height).map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' ‖ '), s);
const por = async (p, s, v) => { await p.evaluate((x, y) => { const i = document.querySelector(x), P = i.tagName === 'SELECT' ? HTMLSelectElement : i.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; i.focus(); Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(i, y); i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, v); await espera(120); };
const hash = p => p.evaluate(() => location.hash);
const responder = async (p, q) => { await clicar(p, '.acn-dialogo-btn', q, 600); };
const PNG = path.join(os.tmpdir(), 'acn-inicio-imagem.png'); fs.writeFileSync(PNG, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNk+M/AwMDAxAADCJYCAwAfBAEDn1gKRgAAAABJRU5ErkJggg==', 'base64'));

/* ── o Início ── */
const inicio = () => cena('inicio', { mencoes: 3 }, async (p, b) => {
  const cartoes = () => p.evaluate(() => [...document.querySelectorAll('.acn-ini-linha-botao')].map(e => ({ t: e.innerText.replace(/\s+/g, ' ').trim(), tom: e.dataset.tom || '' })));
  let l = await cartoes(); confere('o pendente vem na frente e o resto apagado', /^Menções pendentes para você 3$/.test(l[0].t) && !l[0].tom && l.every((x, i) => (x.tom === 'zero') === / nada pendente 0$/.test(x.t) && (!i || x.tom || !l[i - 1].tom)) && ['Análises', 'Avisos'].every(n => l.some(x => x.t.startsWith(n))), l);
  confere('o que resolver vem antes do carrossel', await p.evaluate(() => document.querySelector('.acn-ini-primeiro').getBoundingClientRect().bottom < document.querySelector('.acn-ini-carrossel').getBoundingClientRect().top));
  const cont = () => texto(p, '.acn-ini-contador'), pe = () => texto(p, '.acn-ini-rodape');
  confere('só os três no ar', /de 3$/.test(await cont()), await cont());
  await p.evaluate(() => document.querySelector('.acn-ini-contador').click()); await clicar(p, '.acn-ini-ponto', 'slide 1'); confere('o ponto leva ao slide', /^1 de 3/.test(await cont()) && /RH Parabéns a quem faz aniversário.*no ar até/.test(await pe()), await pe());
  await espera(7600); confere('parado pelo botão, não passa sozinho', /^1 de 3/.test(await cont()));
  await clicar(p, '.acn-ini-seta', 'Próximo'); confere('a seta passa', /^2 de 3/.test(await cont())); await clicar(p, '.acn-ini-seta', 'anterior'); await clicar(p, '.acn-ini-seta', 'anterior'); confere('e dá a volta', /^3 de 3/.test(await cont()));
  await p.focus('.acn-ini-carrossel'); await p.keyboard.press('ArrowRight'); await espera(300); confere('a tecla também passa', /^1 de 3/.test(await cont()));
  await p.evaluate(() => { document.activeElement.blur(); document.querySelector('.acn-ini-contador').click(); }); await p.mouse.move(700, 80); await espera(8000); confere('solto, passa sozinho', !/^1 de 3/.test(await cont()), await cont());
  await p.evaluate(() => { window.__aberto = ''; window.open = u => { window.__aberto = u; return null; }; }); await clicar(p, '.acn-ini-ponto', 'slide 3'); await p.evaluate(() => document.querySelector('.acn-ini-slide[aria-hidden=false] .acn-ini-slide-link').click()); confere('o slide abre o link', await p.evaluate(() => window.__aberto) === 'https://exemplo.invalid/');
  const cartao = await texto(p, '.acn-vn-cartao'); confere('próximos dias, com a data da empresa e o feriado', /29|Reunião inventada de resultados 15h · sala de treinamento/.test(cartao) && /feriado nacional|ponto facultativo/.test(cartao), cartao);
  confere('o tempo', /24° Parcialmente nublado máx 28° · mín 19° chuva 40% · vento 11 km\/h/.test(cartao) && await p.evaluate(() => document.querySelectorAll('.acn-ini-dias > div').length) === 5, cartao);
  confere('os aniversariantes do mês inteiro', /Ana Inventada de Souza.*Bruno Modelo.*ontem.*Carla Exemplo da Silva hoje.*Davi Fictício.*amanhã.*Elisa/.test(cartao), cartao); confere('quem edita vê a falta das datas', /Faltam as datas de nascimento de 2 das 10/.test(cartao));
  await clicar(p, '.acn-ini-linha-botao', 'Menções', 900); confere('Menções abre o painel', await tem(p, '.acn-gav-painel', 'Minhas menções')); await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('.acn-gav .acn-fechar')?.click()); await espera(400);
  confere('os seis atalhos', await p.evaluate(() => [...document.querySelectorAll('.acn-ini-atalho')].map(e => e.innerText.trim()).join('|')) === 'Nova demanda|Minhas solicitações|Calendário|Manuais|Buscar OP, OS, cliente|Dashboard geral');
  await clicar(p, '.acn-ini-ponto', 'slide 2'); await p.evaluate(() => document.querySelector('.acn-ini-slide[aria-hidden=false] .acn-ini-slide-link').click()); await espera(1200); confere('o slide abre a tela', await hash(p) === '#/manuais', await hash(p));
  await p.goBack(); await espera(1200); await clicar(p, '.acn-ini-atalho', 'Calendário', 1200); confere('o atalho leva à tela', await hash(p) === '#/calendario'); confere('nada foi gravado', !b.gravou.length, b.gravou);
});
const permissao = async () => {
  await cena('inicio', { usuario: { perfil: 'Produção', abas_permitidas: ['producao'], pode_postar_inicio: false } }, async (p, b) => {
    confere('quem não posta não vê o Gerenciar, nem o aviso do RH', !await tem(p, 'button', 'Gerenciar slides') && !/Faltam as datas/.test(await texto(p, '.acn-ini')) && !b.pedidos.includes('inicio_aniversariantes_cobertura'), b.pedidos);
    confere('Compras e PCP só para quem cuida deles', !/PCP|Compras/.test(await texto(p, '.acn-ini-primeiro')), await texto(p, '.acn-ini-primeiro'));
  });
  await cena('inicio', { usuario: { perfil: 'RH', abas_permitidas: ['rh'], pode_postar_inicio: true } }, async p => confere('quem tem a marca posta', await tem(p, 'button', 'Gerenciar slides')));
  await cena('calendario', { usuario: { perfil: 'Produção', abas_permitidas: ['producao'] } }, async (p, b) => {
    confere('quem não é gerente não vê o botão de todos', !await tem(p, 'button', 'Meus compromissos') && b.periodo.p_todos === false, b.periodo); await p.click('.acn-cal-dia.hoje'); await espera(500);
    const acoes = await p.evaluate(() => [...document.querySelectorAll('.acn-cal-item')].map(i => i.querySelector('.acn-cal-item-titulo').innerText.replace(/\s+/g, ' ') + ': ' + [...i.querySelectorAll('button')].map(x => x.innerText.trim())));
    confere('o compromisso de outra pessoa não se mexe', acoes.includes('09:15 Outra no mesmo horário: ') && acoes.includes('09:00 Visita inventada: Concluir,Editar,Excluir'), acoes);
  });
};
const falhas = async () => {
  await cena('inicio', { antes: b => { b.falha = { inicio_slides: 1, inicio_datas: 1, inicio_aniversariantes_do_mes: 1 }; b.clima = null; } }, async (p, b) => {
    const t = await texto(p, '.acn-ini'); confere('cada leitura recusada é dita', /Não foi possível ler o carrossel/.test(t) && /Não foi possível ler as datas da empresa.*feriados continuam/.test(t) && /Não foi possível ler os aniversariantes/.test(t) && /previsão do tempo está indisponível/.test(t), t);
    confere('e não vira "não há"', !/Ninguém faz aniversário|Ainda não há nenhuma imagem|Quando houver comunicados/.test(t) && !await tem(p, 'button', 'Postar um slide'), t); confere('os feriados seguem', /feriado nacional|ponto facultativo/.test(t));
    b.falha = {}; await clicar(p, '.acn-ini-col .acn-faixa button', 'Tentar de novo', 1200); confere('tentar de novo lê o carrossel', /de 3/.test(await texto(p, '.acn-ini-contador')));
    b.clima = D.CLIMA; await clicar(p, '.acn-faixa button', 'Tentar de novo', 1000); confere('e o tempo', /24°/.test(await texto(p, '.acn-ini-clima-topo')));
  });
  await cena('inicio', { antes: b => { b.falha = { oples: 1 }; } }, async p => { const l = await p.evaluate(() => { const e = document.querySelector('.acn-ini-linha-botao'); return e.innerText.replace(/\s+/g, ' ') + '|' + e.dataset.tom; }); confere('as vendas que não se pôde contar vêm primeiro, em vermelho', /Liberar ao Fiscal não foi possível contar !\|ruim/.test(l), l); });
  await cena('inicio', { antes: b => { b.slides = []; b.aniv = []; } }, async p => { const t = await texto(p, '.acn-ini'); confere('vazio: convida a postar', /Ainda não há nenhuma imagem no ar/.test(t) && /Ninguém faz aniversário/.test(t)); await clicar(p, 'button', 'Postar um slide', 900); confere('e abre a janela', await tem(p, '.acn-ini-gerenciar', 'Gerenciar a tela Início')); });
  await cena('calendario', { antes: b => { b.falha = { calendario_eventos: 1 }; } }, async (p, b) => {
    confere('Calendário: leitura recusada', /Não foi possível ler as datas do calendário.*incompleto/.test(await texto(p, '.acn-faixa'))); await p.click('.acn-cal-dia.hoje'); await espera(400); confere('o dia não diz que está vazio', /Não foi possível ler os eventos/.test(await texto(p, '.acn-cal-lateral')) && !/Nenhum evento/.test(await texto(p, '.acn-cal-lateral')));
    b.falha = {}; await clicar(p, '.acn-faixa button', 'Tentar de novo', 900); confere('Calendário: tentar de novo lê', /Visita inventada/.test(await texto(p, '.acn-cal-lateral')));
  });
};

/* ── a janela de quem posta ── */
const G = '.acn-ini-gerenciar ', FORM = G + '.acn-vn-detalhe ';
const gerenciar = () => cena('inicio', {}, async (p, b) => {
  await clicar(p, 'button', 'Gerenciar slides', 1000); const nomes = () => p.evaluate(() => [...document.querySelectorAll('.acn-ini-gerenciar .acn-ini-linha-slide')].map(e => e.querySelector('b').innerText + ':' + e.querySelector('.acn-selo')?.innerText.trim()).join('|'));
  confere('os seis, na ordem, com a situação', await nomes() === 'Aniversariantes inventados:No ar|Aviso com tela:No ar|Aviso com link:No ar|Campanha futura:Agendado|Campanha velha:Encerrado|Rascunho guardado:Rascunho', await nomes());
  await clicar(p, G + '.acn-chips button', 'Agendados'); confere('o filtro filtra', await nomes() === 'Campanha futura:Agendado'); await clicar(p, G + '.acn-chips button', 'Todos');
  confere('o primeiro não sobe e o último não desce', await p.evaluate(() => { const l = [...document.querySelectorAll('.acn-ini-gerenciar .acn-ini-linha-slide')]; return l[0].querySelector('[title^=Subir]').disabled && l.at(-1).querySelector('[title^=Descer]').disabled && !l[0].querySelector('[title^=Descer]').disabled; }));
  await clicar(p, G + 'button', 'Descer «Aniversariantes', 1000); confere('descer grava só as duas posições', (await nomes()).startsWith('Aviso com tela') && b.gravou.filter(g => g.metodo === 'PATCH' && 'ordem' in g.corpo).length >= 2, b.gravou);
  b.gravou.length = 0; await clicar(p, G + 'button', 'Tirar «Aviso com link» do ar', 1000); confere('tirar do ar vira rascunho', /Aviso com link:Rascunho/.test(await nomes()) && b.gravou[0].corpo.rascunho === true); await clicar(p, G + 'button', 'Pôr «Aviso com link» no ar', 1000); confere('e volta', /Aviso com link:No ar/.test(await nomes()));
  await clicar(p, G + 'button', 'Publicar slide'); confere('sem título não publica', !b.gravou.some(g => g.metodo === 'POST'));
  await por(p, FORM + '[aria-label="Título do slide"]', 'Slide novo'); await clicar(p, G + 'button', 'Editar «Aviso com tela»'); confere('trocar com algo digitado pergunta', await tem(p, 'button', 'Continuar na janela')); await responder(p, 'Continuar na janela'); confere('e fica', await p.$eval(FORM + '[aria-label="Título do slide"]', e => e.value) === 'Slide novo');
  await clicar(p, G + '[role=tab]', 'Datas'); confere('trocar de aba também pergunta', await tem(p, 'button', 'Continuar na janela')); await responder(p, 'Continuar na janela'); await clicar(p, G + '.acn-fechar', ''); confere('e fechar também', await tem(p, 'button', 'Continuar na janela') && await tem(p, '.acn-ini-gerenciar', '')); await responder(p, 'Continuar na janela');
  await (await p.$(FORM + 'input[type=file]')).uploadFile(PNG); await espera(700); confere('a prévia e o aviso de proporção', await p.$(FORM + '.acn-ini-previa img') && /não está na proporção/.test(await texto(p, FORM)) && /2 × 2 px/.test(await texto(p, FORM)), await texto(p, FORM));
  await por(p, FORM + '[aria-label="O que o slide abre"]', 'url'); await por(p, FORM + '[aria-label="Endereço do link"]', 'exemplo.invalid'); b.gravou.length = 0; b.recusa = true; await clicar(p, G + 'button', 'Publicar slide', 1200); confere('recusado: a imagem volta e o digitado fica', b.gravou.some(g => g.t === 'imagem' && g.metodo === 'DELETE') && await p.$eval(FORM + '[aria-label="Título do slide"]', e => e.value) === 'Slide novo', b.gravou);
  b.recusa = false; b.gravou.length = 0; await clicar(p, G + 'button', 'Salvar como rascunho', 1300); const g = b.gravou.find(x => x.t === 'inicio_slides'); confere('o rascunho grava o que foi preenchido', g && g.metodo === 'POST' && [g.corpo].flat()[0].rascunho === true && [g.corpo].flat()[0].link_destino === 'https://exemplo.invalid/' && [g.corpo].flat()[0].titulo === 'Slide novo', b.gravou);
  confere('o formulário esvazia e o novo está na lista', await p.$eval(FORM + '[aria-label="Título do slide"]', e => e.value) === '' && /Slide novo:Rascunho/.test(await nomes()));
  await clicar(p, G + 'button', 'Editar «Aviso com tela»'); confere('editar abre preenchido, sem perguntar', await p.$eval(FORM + '[aria-label="Tela que o slide abre"]', e => e.value) === 'manuais' && /Editar slide/.test(await texto(p, FORM)));
  await por(p, FORM + '[aria-label="Legenda do slide"]', 'Legenda nova'); b.gravou.length = 0; await clicar(p, G + 'button', 'Salvar alterações', 1100); confere('salvar a edição grava só aquele', b.gravou.length === 1 && b.gravou[0].metodo === 'PATCH' && b.gravou[0].alvo === D.id(2) && b.gravou[0].corpo.legenda === 'Legenda nova' && !('imagem_path' in b.gravou[0].corpo), b.gravou);
  await clicar(p, G + 'button', 'Apagar «Campanha velha»', 700); confere('apagar pergunta', /não dá para desfazer/.test(await texto(p, 'body'))); b.gravou.length = 0; await responder(p, 'Cancelar'); confere('cancelar não apaga', !b.gravou.length && /Campanha velha/.test(await nomes()));
  await clicar(p, G + 'button', 'Apagar «Campanha velha»', 700); await responder(p, 'Sim, continuar'); await espera(1000); confere('confirmar apaga a linha e a imagem', !/Campanha velha/.test(await nomes()) && b.gravou.some(x => x.metodo === 'DELETE' && x.t === 'inicio_slides') && b.gravou.some(x => x.t === 'imagem'), b.gravou);
  // as datas da empresa
  await clicar(p, G + '[role=tab]', 'Datas', 900); confere('as datas, com a que passou', /Reunião inventada.*15h · sala de treinamento/.test(await texto(p, G)) && /Data que já passou.*já passou/.test(await texto(p, G)));
  await clicar(p, G + 'button', 'Gravar data'); b.gravou.length = 0; await por(p, FORM + '[aria-label="O que acontece"]', 'Data nova'); await por(p, FORM + '[aria-label="Dia"]', D.dia(5)); await por(p, FORM + '[aria-label="Hora"]', '08:30'); await clicar(p, G + 'button', 'Gravar data', 1000); confere('grava a data', b.gravou.length === 1 && [b.gravou[0].corpo].flat()[0].titulo === 'Data nova' && [b.gravou[0].corpo].flat()[0].hora === '08:30' && /Data nova/.test(await texto(p, G + '.acn-ini-linha-slide')), b.gravou);
  await clicar(p, G + 'button', 'Editar «Reunião'); await por(p, FORM + '[aria-label="Onde"]', 'auditório'); await clicar(p, G + 'button', 'Editar «Data nova»'); confere('datas: trocar com algo digitado pergunta', await tem(p, 'button', 'Continuar na janela')); await responder(p, 'Salvar'); await espera(1200); confere('e o Salvar da pergunta grava e segue', b.gravou.some(x => x.metodo === 'PATCH' && x.corpo.local === 'auditório') && await p.$eval(FORM + '[aria-label="O que acontece"]', e => e.value) === 'Data nova', b.gravou);
  await p.keyboard.press('Escape'); await espera(600); confere('o Esc fecha quando não há nada por salvar', !await tem(p, '.acn-ini-gerenciar', ''), await texto(p, '.acn-dialogo, .acn-aviso')); confere('o Início mostra a data nova', /Data nova/.test(await texto(p, '.acn-ini')));
});

/* ── o Calendário ── */
const L = '.acn-cal-lateral ';
const calendario = () => cena('calendario', {}, async (p, b, t) => {
  confere('lê o mês inteiro da grade, só os meus', b.periodo.p_todos === false && (new Date(b.periodo.p_fim) - new Date(b.periodo.p_inicio)) / 864e5 === 41, b.periodo); confere('o título e a contagem', /^[A-Z][a-zç]+ de \d{4}$/.test(await texto(p, '.acn-cal-titulo')) && /^1\d eventos$/.test(await texto(p, '.acn-cal-conta')), await texto(p, '.acn-vn-barra'));
  const hoje = await p.evaluate(() => ({ ev: [...document.querySelectorAll('.acn-cal-dia.hoje .acn-cal-ev')].map(e => e.innerText.trim() + '|' + e.dataset.acnFamilia + '|' + (e.dataset.alerta || '')), mais: document.querySelector('.acn-cal-dia.hoje .acn-cal-mais').innerText, nome: document.querySelector('.acn-cal-dia.hoje').getAttribute('aria-label') }));
  confere('o dia de hoje: três na ordem da hora e o resto contado', JSON.stringify(hoje.ev) === JSON.stringify(['09:00 Visita inventada|info|', '09:15 Outra no mesmo horário · Vera|erro|', '10:00 Disputa do pregão inventado|erro|true']) && hoje.mais === '+2 mais' && /, 5 eventos$/.test(hoje.nome), hoje);
  const cor = s => p.evaluate(x => getComputedStyle(document.querySelector(x)).color, s); confere('o SAC não usa o vermelho do alerta', await cor('.acn-cal-dia.hoje .acn-cal-ev[data-acn-familia=erro]:not([data-alerta])') !== await cor('.acn-cal-dia.hoje .acn-cal-ev[data-alerta]'));
  await p.focus('.acn-cal-dia.hoje'); await p.keyboard.press('Enter'); await espera(500); const itens = () => p.evaluate(() => [...document.querySelectorAll('.acn-cal-item')].map(i => i.innerText.replace(/\s+/g, ' ').trim()));
  let l = await itens(); confere('o dia abre pelo teclado, com os cinco', l.length === 5 && /Levar a amostra.*Comercial · Criado por você.*Nina Inventada.*Concluir Editar Excluir/.test(l[0]) && /Criado por Vera Vendedora/.test(l[1]) && /Vence hoje.*Licitação · Prefeitura de Cidade Modelo Abrir$/.test(l[2]) && /Concluído.*Editar Excluir$/.test(l[3]) && !/Concluir/.test(l[3]), l);
  // novo compromisso
  await clicar(p, L + 'button', 'Novo compromisso'); confere('o formulário aparece à vista', await p.evaluate(() => { const r = document.querySelector('.acn-cal-form').getBoundingClientRect(), c = document.querySelector('.acn-cal-lateral-corpo').getBoundingClientRect(); return r.top < c.bottom - 100; })); confere('sem título não salva', await p.evaluate(() => [...document.querySelectorAll('.acn-cal-form button')].find(x => x.innerText.trim() === 'Salvar').disabled));
  await por(p, L + '.acn-cal-campo input.acn-input', 'Compromisso novo'); await por(p, L + 'input[type=time]', '16:45'); await por(p, L + 'select', 'sac');
  await p.evaluate(() => document.querySelectorAll('.acn-cal-dia')[8].click()); await espera(500); confere('trocar de dia com algo digitado pergunta', await tem(p, 'button', 'Continuar na janela')); await responder(p, 'Continuar na janela'); confere('e fica no dia', await p.$eval(L + '.acn-cal-campo input.acn-input', e => e.value) === 'Compromisso novo');
  await clicar(p, '.acn-vn-visao button', 'Semana'); confere('mudar de visão também pergunta', await tem(p, 'button', 'Continuar na janela')); await responder(p, 'Continuar na janela'); await clicar(p, L + '.acn-fechar', ''); confere('e fechar o dia', await tem(p, 'button', 'Continuar na janela')); await responder(p, 'Continuar na janela'); await clicar(p, L + 'button', 'Editar'); confere('e editar outro', await tem(p, 'button', 'Continuar na janela')); await responder(p, 'Continuar na janela');
  b.recusa = true; await limparAlertas(p); await clicar(p, L + 'button', 'Salvar', 900); confere('recusado: avisa e mantém o digitado', (await lerAlertas(p)).some(a => /Não foi possível salvar o compromisso/.test(a)) && await p.$eval(L + '.acn-cal-campo input.acn-input', e => e.value) === 'Compromisso novo', await lerAlertas(p));
  b.recusa = false; b.gravou.length = 0; await clicar(p, L + 'button', 'Salvar', 1200); const g = [b.gravou.find(x => x.t === 'agenda_compromissos')?.corpo].flat()[0]; confere('salva com a hora, o setor e quem criou', g && g.titulo === 'Compromisso novo' && g.setor === 'sac' && g.usuario_email === 'zzteste@teste.local' && new Date(g.data_hora).getHours() === 16 && new Date(g.data_hora).getMinutes() === 45 && g.anexos === null, g);
  confere('o formulário fecha e o novo aparece', !await tem(p, '.acn-cal-form', '') && (await itens()).some(x => /Compromisso novo/.test(x)));
  // editar, concluir e excluir
  await clicar(p, L + 'button', 'Editar'); confere('editar traz tudo', await p.$eval(L + '.acn-cal-campo input.acn-input', e => e.value) === 'Visita inventada' && await p.$eval(L + 'input[type=date]', e => e.value) === D.HOJE && await p.$eval(L + 'input[type=time]', e => e.value) === '09:00' && await p.$eval(L + 'select', e => e.value) === 'comercial');
  await por(p, L + 'input[type=date]', ''); await limparAlertas(p); b.gravou.length = 0; await clicar(p, L + '.acn-cal-form button', 'Salvar', 700); confere('data vazia não grava', !b.gravou.length && (await lerAlertas(p)).some(a => /data válida/.test(a))); await por(p, L + 'input[type=date]', D.dia(1)); await clicar(p, L + '.acn-cal-form button', 'Salvar', 1200); const e = b.gravou.find(x => x.t === 'agenda_compromissos'); confere('mudar o dia grava no compromisso', e?.metodo === 'PATCH' && e.alvo === D.id(31) && new Date(e.corpo.data_hora).getDate() === +D.dia(1).slice(8), e);
  const sim = async () => { await clicar(p, '.acn-dialogo-btn:not(.secundario)', '', 1000); };
  b.gravou.length = 0; await clicar(p, L + 'button', 'Concluir', 600); await sim(); confere('concluir pergunta e grava', b.gravou.length === 1 && b.gravou[0].corpo.concluido === true && !!b.gravou[0].corpo.concluido_em, b.gravou); b.gravou.length = 0; await clicar(p, L + 'button', 'Excluir', 600); await sim(); confere('excluir pergunta e grava', b.gravou.length === 1 && b.gravou[0].metodo === 'DELETE', b.gravou);
  // navegar
  await clicar(p, 'button', 'Meus compromissos', 800); confere('todos os usuários', b.periodo.p_todos === true && await tem(p, 'button', 'Todos os usuários')); await clicar(p, '.acn-cal-setores button', 'Engenharia', 600); confere('o setor filtra, com a demanda da Engenharia, e vai ao endereço', await hash(p) === '#/calendario?setor=engenharia' && /^2 eventos$/.test(await texto(p, '.acn-cal-conta')), [await hash(p), await texto(p, '.acn-cal-conta')]); await clicar(p, '.acn-cal-setores button', 'Todos', 500);
  const ini = b.periodo.p_inicio; for (const k of [1, 2]) { await clicar(p, 'button', 'Próximo mês', 700); if (k === 2) confere('o dia aberto fora do período não diz que está vazio', /não está no período/.test(await texto(p, L)), await texto(p, L)); } confere('o próximo mês lê outro período', b.periodo.p_inicio > ini); await clicar(p, 'button', 'Hoje', 800); confere('Hoje volta', b.periodo.p_inicio === ini);
  await clicar(p, L + '.acn-fechar', ''); confere('fechar tira o dia', !await tem(p, '.acn-cal-lateral', '')); await clicar(p, 'button', '+ Novo Compromisso'); confere('Novo Compromisso abre hoje', /Compromissos de/.test(await p.$eval('.acn-cal-lateral', x => x.getAttribute('aria-label'))) && (await itens()).length >= 4); await p.evaluate(() => { window.__foi = []; const f = history.pushState; history.pushState = function (a, b, u) { window.__foi.push(String(u)); return f.apply(this, arguments); }; }); await clicar(p, L + 'button', 'Abrir', 1500); const foi = await p.evaluate(() => window.__foi); confere('Abrir leva ao registro (que, inventado, não existe: a tela volta)', foi.some(u => /licitacoes\/licitacao\/0{6}25/.test(u)), foi);
});
const semana = () => cena('calendario', {}, async (p, b) => {
  await clicar(p, '.acn-vn-visao button', 'Semana', 900); confere('lê os sete dias', (new Date(b.periodo.p_fim) - new Date(b.periodo.p_inicio)) / 864e5 === 6);
  const e = await p.evaluate(() => { const r = q => { const x = [...document.querySelectorAll('.acn-cal-evsem')].find(z => z.innerText.includes(q)); return x && x.getBoundingClientRect().toJSON(); }; const n = document.querySelectorAll('.acn-cal-slot')[3].getBoundingClientRect(); return { a: r('Visita'), b: r('Outra'), slot: n.top, cima: [...document.querySelectorAll('.acn-cal-sem-diainteiro .acn-cal-ev')].map(x => x.innerText.trim()) }; });
  confere('o das 9h está na linha das 9h', Math.abs(e.a.top - e.slot) < 2, e); confere('os do mesmo horário ficam lado a lado', e.b.left >= e.a.right - 1, e); confere('o das 22h30 aparece em cima, com a hora', e.cima.includes('22:30 Fora da grade'), e.cima);
  await p.evaluate(() => { const c = [...document.querySelectorAll('.acn-cal-col')].findIndex(x => /Visita/.test(x.innerText)); document.querySelectorAll('.acn-cal-col')[c].querySelectorAll('.acn-cal-slot')[9].click(); }); await espera(500); confere('clicar numa hora de um dia com eventos mostra a lista', /Visita inventada/.test(await texto(p, L)) && !await tem(p, '.acn-cal-form', '')); await clicar(p, L + 'button', 'Novo compromisso'); confere('e o novo já vem com a hora', await p.$eval(L + 'input[type=time]', x => x.value) === '15:00'); await clicar(p, L + '.acn-cal-form button', 'Cancelar');
  b.eventos = []; await clicar(p, 'button', 'Próxima semana', 900); await clicar(p, 'button', 'Hoje', 900); await p.evaluate(() => document.querySelectorAll('.acn-cal-col')[2].querySelectorAll('.acn-cal-slot')[1].click()); await espera(500); confere('num dia vazio, a hora abre direto o formulário', await p.$eval(L + 'input[type=time]', x => x.value) === '07:00'); confere('nada foi gravado', !b.gravou.length);
});

const TAM = { pc: { largura: 1440 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960 }, tabdeitado: { largura: 1180, altura: 820, toque: true, escuro: true }, tablet: { largura: 820, altura: 1180, toque: true }, celular: { largura: 390, altura: 844, toque: true, escuro: true }, pequeno: { largura: 360, altura: 640, toque: true } };
const layout = {};
for (const [n, o] of Object.entries(TAM)) {
  const m = async (p, parte, raiz) => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, n + '-' + parte + '.png') }); const r = (await medir(p, raiz)).filter(x => !/^fora da tela «(\d de 3|Aviso com (tela|link): abrir|)»$/.test(x) && !(o.toque && /^alvo (2[4-9]|3\d)x40 «Ir para o slide/.test(x))); confere('layout ' + n + ' ' + parte, !r.length, r); };   // o ponto do carrossel no dedo: 40 de altura, a largura se divide; e os slides que esperam a vez, fora da janela do carrossel
  layout['layout-inicio-' + n] = () => cena('inicio', { ...o, mencoes: 12 }, async p => {
    await m(p, 'inicio', '.acn-ini'); await p.evaluate(() => { const a = document.querySelector('.acn-main'); a.scrollTop = a.scrollHeight; }); await espera(300); if (FOTOS) await p.screenshot({ path: path.join(FOTOS, n + '-inicio-fim.png') });
    await clicar(p, 'button', 'Gerenciar slides', 1000); await m(p, 'gerenciar', '.acn-ini-gerenciar'); await clicar(p, G + 'button', 'Editar «Aviso com tela»'); await p.evaluate(() => document.querySelector('.acn-ini-gerenciar .acn-vn-detalhe').scrollIntoView()); await espera(200); await m(p, 'editar', '.acn-ini-gerenciar'); await clicar(p, G + '[role=tab]', 'Datas', 800); await m(p, 'datas', '.acn-ini-gerenciar');
  });
  layout['layout-calendario-' + n] = () => cena('calendario', o, async p => {
    await m(p, 'mes', '.acn-calv'); await p.click('.acn-cal-dia.hoje'); await espera(500); await m(p, 'dia', '.acn-cal-lateral'); await clicar(p, L + 'button', 'Editar', 700); await m(p, 'form', '.acn-cal-lateral'); await clicar(p, L + '.acn-cal-form button', 'Cancelar'); await clicar(p, L + '.acn-fechar', ''); await clicar(p, '.acn-vn-visao button', 'Semana', 900); await m(p, 'semana', '.acn-calv');
  });
}
(async () => {
  const partes = { inicio, permissao, falhas, gerenciar, calendario, semana, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  await Promise.all(Array.from({ length: +process.env.JUNTOS || 5 }, async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(x[0] + ' parou: ' + e.message.slice(0, 300)); } }));
  for (const e of erros) console.log('FALHA', e); console.log(certos + ' conferências certas, ' + erros.length + ' falha(s)'); process.exit(erros.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
