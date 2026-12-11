// Teste no navegador do quadro da Engenharia (aba Engenharia › Quadro, 11/12/2026): as colunas, os cartões e os selos de prazo, os números do alto, os filtros no endereço, o arrastar que GRAVA
// (demanda e tarefa) e o que ABRE o item (projeto), a janela de iniciar a etapa, a Agenda por pessoa com o aviso de prazos atropelando, a Lista, o campo Prazo da tarefa e o filtro "Engenharia"
// do Calendário com as demandas da Engenharia.
// Método dos outros testes: conta ZZTESTE e TODA gravação bloqueada; as leituras das quatro fontes são simuladas (dados inventados) e as gravações do arrastar recebem uma resposta de mentira,
// para conferir o que SERIA gravado. Nenhum dado real é gravado.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_engenharia_quadro.cjs
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const dia = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const instante = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); return d.toISOString(); };
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NOMES = ['Concepção', 'Criação', 'Desenvolvimento', 'Prototipagem', 'Validação', 'Produção', 'Acabamento', 'Entrega'];
// a segunda-feira desta semana (a Agenda abre na semana de hoje)
const segunda = (() => { const d = new Date(); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return d; })();
const diaDaSemana = (i) => { const d = new Date(segunda); d.setDate(d.getDate() + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const projeto = (n, { feitas = 0, andando = true, ...extra } = {}) => ({
  id: uuid(n), opl_id: null, numero_opl: null, cliente_nome: null, titulo: 'Projeto ' + n, descricao: null, origem: 'manual', situacao: 'ativa', tipo_desenvolvimento: 'produto_novo',
  solicitante_nome: 'Solicitante Teste', criado_por_nome: 'ZZTESTE', criado_em: instante(-20), atualizado_em: instante(-1), anexos: [], area_livre: null, historico: [], mudancas: [], espera_material: null, concluida: false,
  etapas: NOMES.map((nome, i) => ({ nome, status: i < feitas ? 'concluida' : (i === feitas && andando ? 'em_andamento' : 'pendente'), responsavel: i === feitas && andando ? 'Ana Projetista' : '', data_prevista: i === feitas && andando ? dia(10) : null, observacoes: [] })),
  ...extra,
});
const PROJETOS = [
  projeto(1, { feitas: 0, andando: false, titulo: 'Rack lateral (etapa por iniciar)' }),
  projeto(2, { feitas: 2, titulo: 'Barra sinalizadora' }),
  projeto(3, { feitas: 1, titulo: 'Pausado pela gerência', situacao: 'pausada' }),
  projeto(4, { feitas: 8, titulo: 'Kit concluído', atualizado_em: instante(-3) }),
];
PROJETOS[1].etapas[2].data_prevista = diaDaSemana(9);   // na Agenda: quarta-feira da PRÓXIMA semana, da Ana (no futuro: não conta como atrasado)

const tarefa = (n, extra) => ({ id: uuid(100 + n), titulo: 'Tarefa ' + n, status: 'nao_iniciada', responsavel_nome: 'Ana Projetista', prazo: null, pausas: [], participantes: [], criado_em: instante(-5), atualizado_em: instante(-1), data_inicio: null, tempo_pausado_segundos: 0, ...extra });
const TAREFAS = [
  tarefa(1, { titulo: 'Desenho atrasado', prazo: dia(-3) }),
  tarefa(2, { titulo: 'Revisar BOM em andamento', status: 'em_andamento', data_inicio: instante(-0.1), prazo: diaDaSemana(9) }),
  tarefa(3, { titulo: 'Sem prazo nenhum', responsavel_nome: 'Bruno Desenhista' }),
  tarefa(4, { titulo: 'Pausada no almoço', status: 'pausada', data_inicio: instante(-1), pausas: [{ motivo: 'almoço', pausado_em: instante(-0.05), retomado_em: null }], prazo: diaDaSemana(9) }),
];
const demanda = (n, extra) => ({ id: uuid(200 + n), setor: 'Engenharia', titulo: 'Demanda ' + n, status: 'Pendente', responsavel_nome: 'Bruno Desenhista', prazo: null, trechos: [], etapas: [], informacoes: [], criado_por_nome: 'Comercial Teste', criado_em: instante(-4), atualizado_em: instante(-1), ...extra });
const DEMANDAS = [
  demanda(1, { titulo: 'Medir o carro do cliente', prazo: `${dia(0)}T15:00:00.000Z` }),
  demanda(2, { titulo: 'Desenho do gabinete', status: 'Em Andamento', data_inicio: instante(-0.05), trechos: [{ de: new Date(Date.now() - 30 * 60000).toISOString(), ate: null }], prazo: `${dia(5)}T15:00:00.000Z` }),
  demanda(3, { titulo: 'Demanda com etapas', etapas: [{ num: 1, status: 'Pendente', prazo: `${dia(9)}T15:00:00.000Z` }] }),
];
const OPS = [{ id: uuid(301), opl: 'A9901.2612', cliente_nome: 'Cliente OP', status_geral: 'Em Espera Engenharia', responsavel_engenharia: null, updated_at: instante(-1), created_at: instante(-2) }];

(async () => {
  const { browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({
    largura: 1500, altura: 950,
    simular: (url) => {
      const umId = (lista) => { const m = /[?&]id=eq\.([0-9a-f-]+)/.exec(url); return m ? lista.filter(x => x.id === m[1]) : lista; };
      if (/\/rest\/v1\/engenharia_desenvolvimento\?/.test(url)) return { body: umId(PROJETOS) };
      if (/\/rest\/v1\/engenharia_desenvolvimento_itens\?/.test(url)) return { body: [] };
      if (/\/rest\/v1\/engenharia_horas_tarefas\?/.test(url)) return { body: umId(TAREFAS) };
      if (/\/rest\/v1\/demandas_avulsas\?/.test(url) && (/setor=eq\.Engenharia/.test(decodeURIComponent(url)) || /[?&]id=eq\./.test(url))) { const l = umId(DEMANDAS); return { body: /[?&]id=eq\./.test(url) ? (l[0] || null) : l }; }   // a janela da demanda lê com .single(): o banco devolve UM objeto, não uma lista
      if (/\/rest\/v1\/oples\?/.test(url) && /Engenharia/.test(decodeURIComponent(url.replace(/\+/g, ' ')))) return { body: OPS };
      if (/\/rest\/v1\/rpc\/calendario_eventos/.test(url)) return { body: [
        { fonte: 'demanda_avulsa', ref_id: uuid(201), dia: dia(0), hora: null, titulo: 'Demanda da Engenharia no Calendário', detalhe: 'Demanda · Engenharia · Pendente', responsavel: 'Bruno Desenhista', aba_destino: 'demandas', concluido: false, alerta: true, extra: null },
        { fonte: 'demanda_avulsa', ref_id: uuid(299), dia: dia(0), hora: null, titulo: 'Demanda do Compras no Calendário', detalhe: 'Demanda · Compras · Pendente', responsavel: 'Outra', aba_destino: 'demandas', concluido: false, alerta: true, extra: null },
      ] };
      return null;
    },
    escritaSimulada: (url, metodo, corpo) => {
      // a resposta de mentira devolve a linha inteira com o que seria gravado (a janela da demanda troca a demanda pela resposta: só o id a quebraria)
      if (metodo === 'PATCH' && /\/rest\/v1\/(demandas_avulsas|engenharia_horas_tarefas|engenharia_desenvolvimento)\?/.test(url)) {
        const m = /id=eq\.([0-9a-f-]+)/.exec(url); const id = m ? m[1] : 'x';
        const base = [...PROJETOS, ...TAREFAS, ...DEMANDAS].find(x => x.id === id) || { id };
        let mud = {}; try { mud = JSON.parse(corpo || '{}'); } catch { /* corpo ilegível */ }
        return { status: 200, body: [{ ...base, ...mud }] };
      }
      if (/\/rest\/v1\/(mencoes|audit_log|rpc\/mencoes_resolver_todos)/.test(url)) return { status: 200, body: [] };
      return null;
    },
  });
  const colunas = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-eq-quadro .acn-terc-col')].map(c => [c.getAttribute('data-coluna'), [...c.querySelectorAll('.acn-eq-card')].map(x => x.getAttribute('data-item'))])));
  const arrastar = (chave, coluna) => page.evaluate((k, col) => {
    const dt = new DataTransfer();
    document.querySelector(`.acn-eq-card[data-item="${k}"]`).dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    const alvo = document.querySelector(`.acn-eq-quadro .acn-terc-col[data-coluna="${col}"]`);
    alvo.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    alvo.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
  }, chave, coluna);
  const responderDialogo = async (texto) => {
    await page.waitForSelector('.acn-dialogo', { timeout: 8000 });
    if (texto !== undefined) { await espera(500); await page.click('.acn-dialogo-campo'); await page.type('.acn-dialogo-campo', texto, { delay: 20 }); }
    await page.click('.acn-dialogo-rodape .acn-dialogo-btn:not(.secundario)');
    await espera(800);
  };
  const faixas = () => page.evaluate(() => [...document.querySelectorAll('.acn-eq .acn-faixa, .acn-eq [class*="faixa"]')].map(f => f.innerText.replace(/\s+/g, ' ').trim()).join(' | '));
  const ultimaGravacao = (re) => [...gravacoes].reverse().find(g => re.test(g.url));

  try {
    await page.goto(BASE + '#/engenharia/quadro', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-eq-card', { timeout: 40000 });
    await espera(800);

    // ── 1. a aba e as colunas ──
    const abaAtiva = await page.evaluate(() => [...document.querySelectorAll('.acn-eng-abas [aria-selected="true"], .acn-eng-abas .ativa, .acn-eng-abas .ativo')].map(x => x.innerText.trim()).join('|'));
    confere('a aba "Quadro" abre pelo endereço #/engenharia/quadro', /Quadro/.test(abaAtiva), abaAtiva);
    const c = await colunas();
    confere('quatro colunas: A fazer, Em andamento, Pausada ou aguardando, Concluída', JSON.stringify(Object.keys(c)) === JSON.stringify(['a_fazer', 'andamento', 'pausada', 'concluida']), JSON.stringify(Object.keys(c)));
    const em = (col, chave) => (c[col] || []).includes(chave);
    confere('A fazer: projeto com etapa por iniciar, tarefas não iniciadas, demandas pendentes e a OP', em('a_fazer', 'projeto:' + uuid(1)) && em('a_fazer', 'tarefa:' + uuid(101)) && em('a_fazer', 'demanda:' + uuid(201)) && em('a_fazer', 'op:' + uuid(301)), JSON.stringify(c.a_fazer));
    confere('Em andamento: projeto com etapa em andamento, tarefa em andamento e demanda com relógio rodando', em('andamento', 'projeto:' + uuid(2)) && em('andamento', 'tarefa:' + uuid(102)) && em('andamento', 'demanda:' + uuid(202)), JSON.stringify(c.andamento));
    confere('Pausada: projeto pausado pela gerência e tarefa pausada', em('pausada', 'projeto:' + uuid(3)) && em('pausada', 'tarefa:' + uuid(104)), JSON.stringify(c.pausada));
    confere('Concluída: o projeto concluído há 3 dias', em('concluida', 'projeto:' + uuid(4)), JSON.stringify(c.concluida));
    confere('na coluna, quem pede ação vem primeiro (tarefa atrasada e demanda que vence hoje antes do resto)', ['tarefa:' + uuid(101), 'demanda:' + uuid(201)].every(k => c.a_fazer.indexOf(k) < c.a_fazer.indexOf('projeto:' + uuid(1))), JSON.stringify(c.a_fazer));

    // ── 2. selos e números ──
    const cartao = (k) => page.evaluate((x) => { const e = document.querySelector(`.acn-eq-card[data-item="${x}"]`); return e ? { txt: e.innerText.replace(/\s+/g, ' '), critico: e.classList.contains('critico') } : null; }, k);
    const t1 = await cartao('tarefa:' + uuid(101));
    confere('tarefa atrasada: selo "Atrasada 3 dias" e borda vermelha', t1 && /Atrasada 3 dias/.test(t1.txt) && t1.critico, JSON.stringify(t1));
    const d1 = await cartao('demanda:' + uuid(201));
    confere('demanda que vence hoje: selo "Vence hoje" e borda vermelha', d1 && /Vence hoje/.test(d1.txt) && d1.critico, JSON.stringify(d1));
    const t3 = await cartao('tarefa:' + uuid(103));
    confere('tarefa sem prazo: selo "Sem prazo"', t3 && /Sem prazo/.test(t3.txt), JSON.stringify(t3));
    const t4 = await cartao('tarefa:' + uuid(104));
    confere('tarefa pausada mostra o motivo da pausa', t4 && /almoço/.test(t4.txt), JSON.stringify(t4));
    const nums = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-eq-num')].map(b => [b.getAttribute('data-foco'), b.querySelector('strong').innerText])));
    confere('números do alto: 2 atrasados ou vencem hoje', nums.atrasados === '2', JSON.stringify(nums));

    // ── 3. filtros no endereço ──
    await page.select('select[aria-label="Filtrar por tipo"]', 'tarefa'); await espera(500);
    let h = await page.evaluate(() => location.hash);
    let c2 = await colunas();
    confere('filtro de tipo vai ao endereço e deixa só as tarefas', /tipo=tarefa/.test(h) && Object.values(c2).flat().every(k => k.startsWith('tarefa:')), h);
    await page.select('select[aria-label="Filtrar por tipo"]', 'todos'); await espera(400);
    await page.click('.acn-eq-num[data-foco="atrasados"]'); await espera(500);
    h = await page.evaluate(() => location.hash); c2 = await colunas();
    confere('clicar em "Atrasados" liga o foco no endereço e só sobram os dois', /foco=atrasados/.test(h) && Object.values(c2).flat().length === 2, JSON.stringify({ h, n: Object.values(c2).flat() }));
    await page.click('.acn-eq-num[data-foco="atrasados"]'); await espera(400);

    // ── 4. arrastar que grava ──
    const hora = new Date().getHours();
    gravacoes.length = 0;
    await arrastar('demanda:' + uuid(201), 'andamento');
    if (hora >= 22) { console.log('(pulado: depois das 22:00 a demanda não inicia)'); }
    else {
      await responderDialogo();
      const g = ultimaGravacao(/demandas_avulsas/);
      confere('arrastar a demanda pendente para Em andamento grava "Em Andamento" com o relógio aberto, só se ela ainda está Pendente', g && /"status":"Em Andamento"/.test(g.corpo) && /"trechos"/.test(g.corpo) && /status=eq\.Pendente/.test(decodeURIComponent(g.url)), g && (g.url + ' ' + g.corpo));
    }
    gravacoes.length = 0;
    await arrastar('demanda:' + uuid(202), 'concluida');
    await responderDialogo();
    let g = ultimaGravacao(/demandas_avulsas/);
    confere('arrastar a demanda em andamento para Concluída grava "Concluída" e fecha o relógio', g && /"status":"Concluída"/.test(g.corpo) && /"data_fim"/.test(g.corpo), g && g.corpo);
    gravacoes.length = 0;
    await arrastar('tarefa:' + uuid(102), 'pausada');
    await responderDialogo('reunião com o cliente');
    g = ultimaGravacao(/engenharia_horas_tarefas/);
    confere('arrastar a tarefa em andamento para Pausada pede o motivo e grava a pausa com ele', g && /"status":"pausada"/.test(g.corpo) && /reunião com o cliente/.test(g.corpo) && /status=eq\.em_andamento/.test(g.url), g && g.corpo);
    gravacoes.length = 0;
    await arrastar('tarefa:' + uuid(102), 'pausada');
    await page.waitForSelector('.acn-dialogo', { timeout: 8000 });
    await page.click('.acn-dialogo-rodape .acn-dialogo-btn.secundario'); await espera(600);
    confere('cancelar o motivo da pausa não grava nada', !ultimaGravacao(/engenharia_horas_tarefas/), JSON.stringify(gravacoes.map(x => x.url)));

    // ── 5. o que abre em vez de gravar ──
    gravacoes.length = 0;
    await arrastar('demanda:' + uuid(203), 'andamento'); await espera(1200);
    h = await page.evaluate(() => location.hash);
    confere('demanda com etapas: não grava, abre a demanda e explica', !ultimaGravacao(/demandas_avulsas\?/) && /#\/demanda\//.test(h) && /tem etapas/.test(await faixas()), JSON.stringify({ h, f: await faixas() }));
    await page.goto(BASE + '#/engenharia/quadro', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForSelector('.acn-eq-card', { timeout: 40000 }); await espera(600);
    await arrastar('projeto:' + uuid(2), 'concluida'); await espera(1200);
    h = await page.evaluate(() => location.hash);
    confere('projeto arrastado para Concluída abre o projeto pelo endereço dele, sem gravar', /#\/engenharia\/projeto\//.test(h) && !ultimaGravacao(/engenharia_desenvolvimento\?/), h);
    await page.goto(BASE + '#/engenharia/quadro', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForSelector('.acn-eq-card', { timeout: 40000 }); await espera(600);

    // ── 6. iniciar a etapa do projeto pela janela ──
    gravacoes.length = 0;
    await arrastar('projeto:' + uuid(1), 'andamento');
    await page.waitForSelector('.acn-eq-modal', { timeout: 8000 });
    const titulo = await page.evaluate(() => document.querySelector('.acn-eq-modal .modal-title').innerText);
    confere('arrastar o projeto com etapa por iniciar abre a janela "Iniciar a etapa 1. Concepção"', /Iniciar a etapa 1\. Concepção/.test(titulo), titulo);
    await page.evaluate(() => { const i = document.querySelector('.acn-eq-modal input[type="date"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '2026-12-30'); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => [...document.querySelectorAll('.acn-eq-modal button')].find(b => /Iniciar a etapa/.test(b.innerText)).click());
    await espera(1500);
    g = ultimaGravacao(/engenharia_desenvolvimento\?/);
    confere('a etapa é gravada em andamento, com o responsável e a data prevista, só se ninguém mexeu antes (atualizado_em)', g && /"status":"em_andamento"/.test(g.corpo) && /2026-12-30/.test(g.corpo) && /atualizado_em=eq/.test(decodeURIComponent(g.url)), g && (decodeURIComponent(g.url) + ' ' + g.corpo.slice(0, 300)));

    // ── 7. Agenda por pessoa ──
    await page.evaluate(() => [...document.querySelectorAll('.acn-eq-topo button')].find(b => /Agenda por pessoa/.test(b.innerText)).click());
    await page.waitForSelector('.acn-eq-agenda', { timeout: 8000 }); await espera(400);
    await page.evaluate(() => [...document.querySelectorAll('.acn-eq-agenda button')].find(b => /Próxima semana/.test(b.innerText)).click()); await espera(500);
    h = await page.evaluate(() => location.hash);
    const ag = await page.evaluate(() => ({ linhas: [...document.querySelectorAll('.acn-eq-agenda .acn-terc-ag-linha')].map(l => l.querySelector('.acn-terc-ag-rot strong').innerText), faixa: (document.querySelector('.acn-eq-agenda .acn-faixa') || {}).innerText || '' }));
    confere('Agenda no endereço (?visao=agenda) e uma linha por pessoa', /visao=agenda/.test(h) && ag.linhas.includes('Ana Projetista') && ag.linhas.includes('Bruno Desenhista'), JSON.stringify({ h, ag }));
    confere('três prazos da Ana na quarta-feira da próxima semana = aviso vermelho de prazos atropelando', /Prazos atropelando/.test(ag.faixa) && /Ana Projetista/.test(ag.faixa), ag.faixa);

    // ── 8. Lista ──
    await page.evaluate(() => [...document.querySelectorAll('.acn-eq-topo button')].find(b => /^Lista$/.test(b.innerText.trim())).click());
    await page.waitForSelector('.acn-eq-tabela', { timeout: 8000 });
    const linhasLista = await page.evaluate(() => document.querySelectorAll('.acn-eq-tabela tbody tr[data-item]').length);
    confere('Lista mostra todos os itens (11 abertos + 1 concluído)', linhasLista === 12, String(linhasLista));

    // ── 9. o campo Prazo da tarefa (Horas/Tarefas) ──
    await page.goto(BASE + '#/engenharia/horas', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500);
    const temPrazoNaLinha = await page.evaluate(() => [...document.querySelectorAll('[data-teste="prazo-tarefa"]')].map(x => x.innerText));
    confere('Horas/Tarefas: a tarefa com prazo mostra "Prazo dd/mm/aaaa" e a atrasada diz "atrasada"', temPrazoNaLinha.some(t => /atrasada/.test(t)), JSON.stringify(temPrazoNaLinha));
    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /Nova Tarefa/.test(b.innerText)).click()); await espera(800);
    confere('a janela Nova Tarefa tem o campo "Prazo (opcional)"', await page.evaluate(() => !!document.querySelector('#acn-ht-prazo-nova')));

    // ── 10. Calendário: o filtro Engenharia traz a demanda da Engenharia e deixa a do Compras de fora ──
    await page.goto(BASE + '#/calendario?setor=engenharia', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(3000);
    const cal = await page.evaluate(() => document.body.innerText);
    confere('Calendário › Engenharia mostra a demanda enviada à Engenharia', /Demanda da Engenharia no Calendário/.test(cal));
    confere('Calendário › Engenharia não mostra a demanda do Compras', !/Demanda do Compras no Calendário/.test(cal));

    // ── 11. celular ──
    await page.setViewport({ width: 390, height: 844 });
    await page.goto(BASE + '#/engenharia/quadro', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForSelector('.acn-eq-card', { timeout: 40000 }); await espera(800);
    const vaza = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    confere('no celular a página não vaza para o lado (só o quadro rola)', vaza <= 8, String(vaza));
    await page.screenshot({ path: path.join(SAIDA, 'eng_quadro_celular.png') });
    await page.setViewport({ width: 1500, height: 950 });
    await page.goto(BASE + '#/engenharia/quadro', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForSelector('.acn-eq-card', { timeout: 40000 }); await espera(800);
    await page.screenshot({ path: path.join(SAIDA, 'eng_quadro.png') });

    const erros = consoleErros.filter(e => !/favicon|Failed to load resource|net::ERR|ResizeObserver/.test(e));
    confere('sem erro de JavaScript na página', !falhasDePagina.length && !erros.length, JSON.stringify([...falhasDePagina, ...erros]).slice(0, 600));
  } catch (e) {
    falhas++; console.log('FALHA  o teste parou: ' + e.message);
  } finally {
    console.log(`\n${total - falhas + (falhas && total < falhas ? 0 : 0)} de ${total} ok${falhas ? ` — ${falhas} FALHA(S)` : ''}`);
    await browser.close();
    process.exitCode = falhas ? 1 : 0;
  }
})();
