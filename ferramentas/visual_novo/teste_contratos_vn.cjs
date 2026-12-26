// Testa Contratos e Atas no visual novo (etapa 16, fatia 3): a Lista com a ata ao lado, a Tabela, Números e avisos, a fila A cadastrar, a página do instrumento, as janelas, quem não vê valores, leitura recusada e o layout.
// Usa o servidor de mentira dos testes de contratos (teste_contratos_itens.cjs, no modo das fotos) e as licitações inventadas do manual: nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_contratos_vn.cjs     SO=lista,fila,tabela,numeros,pagina,falha,semvalores,teclado,layout-0…layout-6   FOTOS=<pasta fora do repositório>
//   SO=retrato RETRATO=<arquivo.json>: os botões, campos e textos de cada tela e janela; rode com a BASE de antes e com a de agora e compare com SO=comparar ANTES=<a.json> AGORA=<b.json>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const M = require('../../MANUAIS/licitacoes/fotos.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) { certos++; console.log('ok ' + nome); } else { erros.push(nome); console.log('FALHA ' + nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); } };
const JAN = '.modal-overlay [role=dialog]', ITEM = '.acn-ct-aba-lista .acn-vn-item-abrir', DET = '[data-teste=detalhe-do-instrumento]', VISAO = '.acn-licv .acn-vn-visao button';
const BP = '.acn-ct-painel button:not(:disabled):not(.acn-chips button)';   // os botões da aba, fora os filtros
const limpo = `(x => (x || '').replace(/\\s+/g, ' ').trim())`;
const VE = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v, l) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => eval(l)(e.innerText) || e.getAttribute('aria-label') || e.title || ''), s, VE, limpo);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');

async function rodar(K) {
  const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'ct-' + n + '.png') }) : null);
  const clicar = async (p, s, t, ms = 450) => {
    const ok = await p.evaluate((x, q, v, l) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (eval(l)(b.innerText) || b.getAttribute('aria-label') || b.title || '').startsWith(q)); if (!e || e.disabled) return false; e.click(); return true; }, s, t || '', VE, limpo);
    if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await K.espera(ms);
  };
  const por = async (p, s, v) => { await p.evaluate((x, val) => { const i = document.querySelector(x); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v); await K.espera(350); };
  const campo = (p, rot, dentro) => p.evaluate((r, d) => { const l = [...document.querySelector(d).querySelectorAll('label')].find(e => e.textContent.trim() === r); return l && '#' + CSS.escape(l.htmlFor); }, rot, dentro || '.acn-licv');
  const hash = p => p.evaluate(() => location.hash);
  const EU = { ...K.USUARIO_ADMIN, nome: 'Mariana Souza', email: 'mariana.souza@exemplo.invalid' }, V = K.getV();
  const { abrir } = require('../teste_enderecos/lib_enderecos.cjs');
  async function em(h, o = {}) {
    const S = M.servidorCompleto(K, o.servidor); if (o.antes) o.antes(S);
    const sim = M.comLicitacoes(S, V);
    const t = await abrir({ largura: 1440, altura: 900, visaoDosContratos: 'lista', simular: (u, r) => (o.recusa && o.recusa.test(u) ? { status: 500, body: { message: 'recusado de propósito' } } : sim(u, r)), escritaSimulada: S.escrita, ...o, usuario: { ...EU, ...(o.usuario || {}) } });
    const p = t.page; await K.abrirLink(p, h);
    await p.waitForSelector('.acn-ct-aba, .acn-ct-aba-lista, .acn-ct-pagina', { timeout: 60000 });
    await p.waitForFunction(() => !/Carregando/.test(document.querySelector('.acn-ct-aba, .acn-ct-aba-lista, .acn-ct-pagina').innerText), { timeout: 40000 }); await K.espera(900);
    if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await K.espera(500); }
    return { ...t, p, S };
  }
  const LISTA = '#/licitacoes/contratos-atas', PAG = '#/licitacoes/contrato/';
  const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  const fechar = async p => { for (let i = 0; i < 3 && await p.$(JAN); i++) { await p.evaluate(s => { const j = [...document.querySelectorAll(s)].at(-1); [...j.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Fechar' || /^(Fechar|Cancelar)$/.test(b.innerText.trim())).click(); }, JAN); await K.espera(350); await p.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button')].find(x => /Sim, continuar/.test(x.innerText)); if (b) b.click(); }); await K.espera(350); } };
  const ABAS = ['Itens e saldo', 'Documentos', 'Empenhos e entregas', 'Notas fiscais', 'Histórico'];

  /** Tudo o que se aciona, se preenche e se lê num pedaço da tela, sem a aparência. */
  const retrato = (p, raiz) => p.evaluate(sel => {
    const limpa = x => (x || '').replace(/\s+/g, ' ').trim().toLowerCase(), ve = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const palavras = e => { const w = document.createTreeWalker(e, 4), t = []; while (w.nextNode()) t.push(w.currentNode.data); return t.join(' '); };
    const r = [...document.querySelectorAll(sel)].at(-1), nome = e => limpa(e.innerText) || limpa(e.getAttribute('aria-label')) || limpa(e.title);
    return { acoes: [...r.querySelectorAll('button, a[href], [role=tab]')].filter(ve).map(e => nome(e) + (e.disabled ? ' (desligado)' : '')).sort(),
      campos: [...r.querySelectorAll('input, select, textarea')].filter(e => ve(e) || e.type === 'file').map(e => [e.tagName, e.type, limpa(e.placeholder), e.type === 'checkbox' ? e.checked : e.value, e.disabled || e.readOnly ? 'travado' : '', e.tagName === 'SELECT' ? [...e.options].map(o => limpa(o.text)).join('/') : ''].join('|')).sort(),
      rotulos: [...r.querySelectorAll('label, legend, th, .rot')].filter(ve).map(e => limpa(e.textContent)).sort(),
      texto: [...new Set(limpa(palavras(r)).split(/[^\p{L}\p{N}/$.,:%-]+/u).filter(x => x.length > 2))].sort() };
  }, raiz);

  const CENAS = {
    async retrato() {
      const tudo = {};
      for (const [quem, o] of [['admin', {}], ['sem valores', { usuario: { ver_valores: false }, servidor: { veValores: false } }]]) {
        const t = await em(LISTA, { visaoDosContratos: 'tabela', ...o }), { p } = t;
        try {
          tudo[quem + ' lista'] = await retrato(p, '.acn-ct-aba');
          await clicar(p, '.acn-ct-aba .acn-chips button', 'A cadastrar'); tudo[quem + ' a cadastrar'] = await retrato(p, '.acn-ct-aba');
          await clicar(p, '.acn-ct-aba button', 'Cadastrar ata', 900); tudo[quem + ' cadastro'] = await retrato(p, JAN); await fechar(p);
          await clicar(p, '.acn-ct-aba .acn-chips button', 'Cadastrados'); if ((await textos(p, '.acn-ct-aba button')).includes('Ajustar os avisos')) { await clicar(p, '.acn-ct-aba button', 'Ajustar os avisos', 700); tudo[quem + ' ajustar avisos'] = await retrato(p, JAN); await fechar(p); }
          for (const id of [K.ATA, K.CONTRATO]) {
            const n = quem + (id === K.ATA ? ' ata' : ' contrato');
            await p.evaluate(h => { location.hash = h; }, PAG + id); await p.waitForSelector('.acn-ct-pagina', { timeout: 30000 }); await K.esperarPainel(p); await K.espera(500);
            await clicar(p, '.acn-ct-cab-acoes button', 'Editar', 900); tudo[n + ' editar'] = await retrato(p, JAN); await fechar(p);
            for (const a of ABAS) {
              await K.clicarAbaDeDentro(p, a); await K.espera(600); tudo[`${n} ${a}`] = await retrato(p, '.acn-ct-pagina');
              for (const b of [...new Set(await textos(p, BP))]) {
                if (/^Limpar|^Notas \(|^Baixar/.test(b)) continue;
                await K.clicarAbaDeDentro(p, a); await K.espera(150); await clicar(p, BP, b, 650).catch(() => {});
                if (!await p.$(JAN)) continue;
                tudo[`${n} ${a} › ${b}`] = await retrato(p, JAN);
                if (/^Entregas/.test(b)) for (const c of [...new Set(await textos(p, JAN + ' button:not(:disabled)'))].filter(x => /^(Registrar|Abrir|Ver)/.test(x))) {
                  await clicar(p, JAN + ' button:not(:disabled)', c, 650); tudo[`${n} ${a} › ${b} › ${c}`] = await retrato(p, JAN); await fechar(p); await clicar(p, BP, b, 650);
                }
                if (b === 'Registrar aditivo') for (const c of ['Prazo', 'Quantidade']) { await clicar(p, JAN + ' .acn-chips button', c, 600); tudo[`${n} ${a} › ${b} › ${c}`] = await retrato(p, JAN); }
                await fechar(p);
              }
            }
          }
          semErro(t);
        } finally { await t.browser.close(); }
      }
      fs.writeFileSync(process.env.RETRATO, JSON.stringify(tudo, null, 1)); confere('retrato de ' + Object.keys(tudo).length + ' cenas', true);
    },
    async comparar() {
      const a = JSON.parse(fs.readFileSync(process.env.ANTES)), b = JSON.parse(fs.readFileSync(process.env.AGORA));
      confere('as mesmas cenas', Object.keys(a).join() === Object.keys(b).join(), [Object.keys(a).filter(x => !b[x]), Object.keys(b).filter(x => !a[x])]);
      for (const c of Object.keys(a)) for (const k of Object.keys(a[c])) { const resto = [...(b[c] || {})[k] || []], falta = a[c][k].filter(x => { const i = resto.indexOf(x); if (i < 0) return true; resto.splice(i, 1); return false; }); confere(`${c}: ${k}`, !falta.length, { falta, sobra: resto }); }
    },
    async lista() {
      const t = await em(LISTA), { p, S } = t;
      try {
        const linhas = await textos(p, ITEM); await foto(p, 'lista'); confere('a Lista mostra as atas e os contratos', linhas.length === S.instrumentos.filter(i => i.situacao !== 'encerrado').length, linhas);
        const inicio = await texto(p, '.acn-ct-inicio'); confere('sem escolha, os números e os avisos ficam ao lado', /Em vigor/i.test(inicio) && /Valor global em vigor/i.test(inicio) && /Quando o sistema avisa/.test(inicio) && /Ajustar os avisos/.test(inicio), inicio);
        await clicar(p, ITEM, 'Ata', 500); await foto(p, 'detalhe'); let d = await texto(p, DET);
        confere('o detalhe diz vigência, saldo, entregas, valor e responsável', ['Fim da vigência', 'Saldo', 'Entregas', 'Valor global', 'Responsável', 'Licitação', 'Prazo de entrega'].every(x => d.includes(x)), d);
        const i = S.instrumentos.find(x => x.id === K.ATA); confere('com os dados da ata escolhida', d.includes(i.numero) && d.includes(K.br(i.vigencia_fim)), d);
        await clicar(p, DET + ' button', 'Abrir a página', 1500); confere('Abrir a página leva ao endereço da ata', (await hash(p)).includes('/contrato/' + K.ATA) && !!await p.$('.acn-ct-pagina'), await hash(p));
        await clicar(p, '.acn-ct-cab button', 'Voltar', 900); confere('ao voltar, a ata continua escolhida', !!await p.$(DET + `[data-instrumento="${K.ATA}"]`));
        await clicar(p, DET + ' button', 'Abrir a licitação', 1500); confere('Abrir a licitação abre a janela dela', !!await p.$('.acn-lic-cont')); await p.keyboard.press('Escape'); await K.espera(700);
        const F = '.acn-ct-aba-lista .acn-vn-ferramentas '; const busca = F + 'input[type=search]';
        await por(p, busca, 'nada que exista'); confere('busca sem resultado avisa e a ata ao lado continua', /Nenhuma ata ou contrato com os filtros/.test(await texto(p, '.acn-vn-itens')) && /não está mais/.test(await texto(p, '.acn-vn-detalhe')), await texto(p, '.acn-vn-itens'));
        await clicar(p, F + 'button', 'Limpar filtros'); confere('Limpar filtros traz tudo de volta', (await textos(p, ITEM)).length === linhas.length);
        await por(p, await campo(p, 'Vence em', F), 'ate30'); confere('o vencimento filtra e vai ao endereço', /vence=ate30/.test(await hash(p)) && (await textos(p, ITEM)).length < linhas.length, [await hash(p), await textos(p, ITEM)]);
        await por(p, await campo(p, 'Vence em', F), 'todas'); await por(p, await campo(p, 'Entrega', F), 'atrasadas'); confere('a entrega filtra e vai ao endereço', /entrega=atrasadas/.test(await hash(p)), await hash(p)); await clicar(p, F + 'button', 'Limpar filtros');
        await clicar(p, F + 'button', 'Mais filtros'); for (const [r, v, h] of [['Tipo', 'contrato', 'instrumento=contrato'], ['Empresa', 'Detech', 'empresa=Detech'], ['Situação', 'todas', 'situacao=todas'], ['Ordenar por', 'numero', 'ordem=']]) { const c = await campo(p, r, F); const ops = await p.evaluate(s => [...document.querySelector(s).options].map(o => o.value), c); await por(p, c, ops.includes(v) ? v : ops[1]); confere('Mais filtros: ' + r + ' vai ao endereço', (await hash(p)).toLowerCase().includes(h.toLowerCase().split('=')[0] + '='), await hash(p)); }
        await foto(p, 'filtros'); await clicar(p, F + 'button', 'Menos filtros'); confere('escondidos, os filtros ligados são contados', /Mais filtros \(4\)/.test(await texto(p, F + 'button')), await texto(p, F + 'button'));
        await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector(F, { timeout: 60000 }); await K.espera(1500); confere('o F5 traz os mesmos filtros, à vista', !!await campo(p, 'Situação', F) && /empresa=/i.test(await hash(p)));
        semErro(t);
      } finally { await t.browser.close(); }
    },
    async fila() {
      const t = await em(LISTA + '?visao=a_cadastrar'), { p, S } = t;
      try {
        const l = await textos(p, ITEM); await foto(p, 'fila'); confere('a fila tem as licitações vencidas sem ata nem contrato', l.length === V.filter(x => x.status === 'Vencida' && !S.instrumentos.some(i => i.licitacao_id === x.id)).length, l);
        await clicar(p, ITEM, l[0].slice(0, 8)); const d = await texto(p, '[data-teste=detalhe-a-cadastrar]'); await foto(p, 'fila-detalhe'); confere('ao lado, o órgão, a empresa, a classificação e quando mexeram', /Empresa/.test(d) && /Classificação/.test(d) && /Mexida em/.test(d), d);
        await clicar(p, '[data-teste=detalhe-a-cadastrar] button', 'Cadastrar ata', 900); await foto(p, 'cadastro'); confere('Cadastrar abre a janela', /ata ou contrato/i.test(await p.$eval(JAN, e => e.getAttribute('aria-label') || e.innerText.slice(0, 80)))); await fechar(p);
        await clicar(p, '[data-teste=detalhe-a-cadastrar] button', 'Abrir a licitação', 1500); confere('Abrir a licitação abre a janela dela', !!await p.$('.acn-lic-cont')); await p.keyboard.press('Escape'); await K.espera(700);
        await clicar(p, '.acn-ct-aba-lista .acn-chips button', 'Cadastrados'); confere('Cadastrados troca a lista e esquece a escolha', !(await hash(p)).includes('a_cadastrar') && !!await p.$('.acn-ct-inicio'), await hash(p)); semErro(t);
      } finally { await t.browser.close(); }
    },
    async tabela() {
      const t = await em(LISTA), { p, S } = t;
      try {
        await clicar(p, VISAO, 'Tabela', 700); await foto(p, 'tabela'); confere('a Tabela tem as nove colunas', (await textos(p, '.acn-ct-aba table.acn-tabela thead th')).length === 9, await textos(p, '.acn-ct-aba th'));
        await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('.acn-ct-aba table', { timeout: 60000 }); confere('a escolha fica lembrada', true);
        const a = S.instrumentos.find(i => i.id === K.ATA); await clicar(p, '.acn-ct-aba td button', 'Ata ' + a.numero, 1500); confere('o número abre a página', (await hash(p)).includes(K.ATA)); await clicar(p, '.acn-licv [role=tab]', 'Contratos e Atas', 900); confere('clicar na aba volta à lista', !!await p.$('.acn-ct-aba table')); semErro(t);
      } finally { await t.browser.close(); }
    },
    async numeros() {
      const t = await em(LISTA, { largura: 390, altura: 844, toque: true }), { p } = t;
      try { confere('no celular a Lista ocupa a tela', !await p.evaluate(v => { const e = document.querySelector('.acn-ct-inicio'); return !!e && eval(v)(e); }, VE)); await clicar(p, VISAO, 'Números', 700); const x = await texto(p, '.acn-ct-aba'); await foto(p, 'numeros'); confere('Números e avisos mostra os dois', /Em vigor/i.test(x) && /Quando o sistema avisa/.test(x), x);
        await clicar(p, '.acn-ct-aba button', 'Ajustar os avisos', 700); confere('e ajusta os avisos', !!await p.$(JAN)); await fechar(p); await clicar(p, VISAO, 'Lista', 600); await clicar(p, ITEM, 'Ata', 600); confere('escolher abre o detalhe em tela cheia, com Voltar', !!await p.$('.acn-vn-voltar') && !!await p.$(DET)); await clicar(p, '.acn-vn-voltar', '', 500); confere('Voltar mostra a lista', (await textos(p, ITEM)).length > 0); semErro(t); } finally { await t.browser.close(); }
    },
    async pagina() {
      const t = await em(PAG + K.ATA), { p } = t;
      try {
        for (const a of ABAS) { await K.clicarAbaDeDentro(p, a); await K.espera(700); await foto(p, 'pagina-' + a.split(' ')[0]); confere(`aba ${a}: não falhou`, !/Não foi possível/.test(await texto(p, '.acn-ct-pagina'))); }
        for (const [a, b] of [['Itens e saldo', 'Colar lista'], ['Itens e saldo', 'Adicionar item'], ['Documentos', 'Anexar documento'], ['Empenhos e entregas', 'Registrar empenho'], ['Notas fiscais', 'Lançar nota'], ['Histórico', 'Registrar aditivo']]) {
          await K.clicarAbaDeDentro(p, a); await K.espera(500); const bt = (await textos(p, '.acn-ct-painel button')).find(x => x.startsWith(b)) || (await textos(p, '.acn-ct-painel button')).find(x => /item/i.test(x)); await clicar(p, '.acn-ct-painel button', bt, 700); await foto(p, 'jan-' + b.replace(/ /g, '-'));
          const j = await p.evaluate(s => { const e = document.querySelector(s), c = e.querySelector('.acn-modal-corpo'), r = e.querySelector('.acn-modal-rodape').getBoundingClientRect(), q = e.getBoundingClientRect(); return { cabe: q.top >= 0 && q.bottom <= innerHeight + 1, rodape: r.bottom <= q.bottom + 1 && r.height > 20, foco: e.contains(document.activeElement), corpo: c.clientHeight > 80, primeiro: e.querySelector('.acn-modal-rodape button').innerText.trim() }; }, JAN);
          confere(`janela ${bt}: cabe na tela, com o rodapé à vista e o foco dentro`, j.cabe && j.rodape && j.foco && j.corpo, j); await p.keyboard.press('Escape'); await K.espera(500); confere(`janela ${bt}: Esc fecha`, !await p.$(JAN)); await fechar(p);
        }
        semErro(t);
      } finally { await t.browser.close(); }
    },
    async falha() {
      let t = await em(LISTA, { recusa: /licitacao_instrumentos(\?|_saldos)|licitacao_alertas_config_ler/ }), { p } = t;
      try { const x = await texto(p, '.acn-ct-aba-lista'); await foto(p, 'falha'); confere('leitura recusada: diz que não leu, nunca "nenhuma ata"', /Não foi possível ler as atas e os contratos/.test(x) && /Não foi possível ler o saldo/.test(x) && /não quer dizer que os avisos estejam desligados/.test(x) && !/Nenhuma ata ou contrato cadastrado/.test(x), x); semErro(t); } finally { await t.browser.close(); }
      t = await em(LISTA, { recusa: /licitacao_instrumentos_saldos/ }); p = t.p;
      try { await clicar(p, ITEM, 'Ata', 500); const d = await texto(p, DET); confere('sem o saldo, o detalhe mostra traço e não afirma nada', /—/.test(d) && !/Sem empenho|Tudo entregue|Sem itens/.test(d), d); } finally { await t.browser.close(); }
    },
    async semvalores() {
      const t = await em(LISTA, { usuario: { ver_valores: false }, servidor: { veValores: false } }), { p } = t;
      try { await clicar(p, ITEM, 'Ata', 500); const tela = async () => texto(p, '.acn-licv'); confere('sem Ver valores: a Lista não traz dinheiro', !/R\$|Valor global/i.test(await tela()), await tela()); await clicar(p, VISAO, 'Tabela', 600); confere('nem a Tabela', !/R\$|Valor global/i.test(await tela()) && (await textos(p, '.acn-ct-aba th')).length === 8); semErro(t); } finally { await t.browser.close(); }
    },
    async escolha() {
      let t = await em(LISTA + '?visao=a_cadastrar'), { p } = t;
      const vai = async a => { await clicar(p, '.acn-licv .acn-vn-abas [role=tab]', a, 900); };
      try {
        await clicar(p, ITEM, '', 500); await vai('Processos'); await vai('Contratos e Atas'); confere('trocar de aba com uma licitação da fila escolhida volta à lista, sem quadro vazio', !!await p.$('.acn-ct-inicio') && !/não está na lista/.test(await texto(p, '.acn-ct-aba-lista')), await texto(p, '.acn-vn-painel')); semErro(t);
      } finally { await t.browser.close(); }
      t = await em(LISTA + '?entrega=atrasadas', { largura: 390, altura: 844, toque: true }); p = t.p;
      try {
        await clicar(p, ITEM, 'Ata', 600); confere('no celular, com a ata aberta, a barra do alto sai do caminho', !(await textos(p, '.acn-licv-topo button')).length, await textos(p, '.acn-licv-topo button'));
        await clicar(p, DET + ' button', 'Abrir a página', 1500); await clicar(p, '.acn-ct-cab button', 'Voltar', 1500); confere('voltar da página com o filtro de entrega ligado mantém a ata', !!await p.$(DET)); await clicar(p, '.acn-vn-voltar', '', 500); confere('e a barra volta com a lista', (await textos(p, '.acn-licv-topo button')).length > 2); semErro(t);
      } finally { await t.browser.close(); }
      t = await em(LISTA, { largura: 740, altura: 360, toque: true }); p = t.p;
      try {
        const alcanca = await p.evaluate(s => { const e = [...document.querySelectorAll(s)].at(-1); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), a = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e.contains(a) && r.bottom <= innerHeight + 1; }, ITEM); await foto(p, 'deitado'); confere('celular deitado: a última ata se alcança inteira', alcanca);
        const r = await medir(p, '.acn-licv'); confere('celular deitado: layout', !r.length, r); await clicar(p, ITEM, 'Ata', 600); await foto(p, 'deitado-detalhe'); semErro(t);
      } finally { await t.browser.close(); }
      t = await em(LISTA, { largura: 1180, altura: 820, toque: true }); p = t.p;
      try { await clicar(p, '.acn-ct-inicio button', 'Ajustar os avisos', 700); await p.setViewport({ width: 700, height: 1180, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); await K.espera(700); confere('girar o tablet não esconde a janela dos avisos', (await textos(p, JAN + ' button')).length > 2); semErro(t); } finally { await t.browser.close(); }
    },
    async teclado() {
      const t = await em(LISTA), { p } = t;
      try { await p.focus(ITEM); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await K.espera(500); confere('seta e Enter escolhem pelo teclado', !!await p.$(DET)); semErro(t); } finally { await t.browser.close(); }
    },
  };
  [[1920, 1080], [1440, 900], [1024, 768, true], [820, 1180, true], [768, 1024, true], [390, 844, true], [360, 740, true]].forEach(([largura, altura, toque], i) => {
    CENAS['layout-' + i] = async () => {
      for (const escuro of [false, true]) {
        const o = { largura, altura, toque, escuro }, nome = `${largura}${escuro ? ' escuro' : ''}`; let t = await em(LISTA, o), p = t.p;
        const mede = async (oque, raiz) => { const r = await medir(p, raiz); await foto(p, `${largura}${escuro ? '-escuro' : ''}-${oque.replace(/ /g, '-')}`); confere(`${nome}: ${oque}`, !r.length, r); };
        try {
          await mede('lista', '.acn-licv'); await clicar(p, ITEM, 'Ata', 500); await mede('detalhe', '.acn-licv'); if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', '', 500); await clicar(p, VISAO, 'Tabela', 600); await mede('tabela', '.acn-licv'); await clicar(p, VISAO, 'Números', 600); await mede('números', '.acn-licv');
          await clicar(p, '.acn-ct-aba button', 'Ajustar os avisos', 700); await mede('janela dos avisos', '.modal-overlay'); await fechar(p);
          await p.evaluate(h => { location.hash = h; }, PAG + K.ATA); await p.waitForSelector('.acn-ct-pagina', { timeout: 30000 }); await K.esperarPainel(p); await clicar(p, '.acn-ct-cab-acoes button', 'Editar', 900); await mede('janela do cadastro', '.modal-overlay'); await fechar(p);
          for (const [a, b] of [['Itens e saldo', 'Colar lista'], ['Documentos', 'Anexar documento'], ['Empenhos e entregas', 'Registrar empenho'], ['Notas fiscais', 'Lançar nota'], ['Histórico', 'Registrar aditivo']]) {
            await K.clicarAbaDeDentro(p, a); await K.espera(500); await mede('aba ' + a, '.acn-licv'); await clicar(p, '.acn-ct-painel button', b, 700); await mede('janela ' + b, '.modal-overlay'); await fechar(p);
          }
          semErro(t);
        } finally { await t.browser.close(); }
      }
    };
  });
  const so = process.env.SO ? process.env.SO.split(',') : Object.keys(CENAS).filter(c => c !== 'retrato' && c !== 'comparar');
  for (const c of so) { try { await CENAS[c](); } catch (e) { confere('a cena ' + c + ' terminou', false, String(e.stack || e).slice(0, 700)); } }
  console.log(`${certos} certas, ${erros.length} falhas`); process.exit(erros.length ? 1 : 0);
}
module.exports = { licitacoesDeExemplo: M.licitacoesDeExemplo, rodar };
if (require.main === module) { process.env.FOTOS_MANUAL = __filename; process.argv.length = 2; require('../teste_enderecos/teste_contratos_itens.cjs'); }
