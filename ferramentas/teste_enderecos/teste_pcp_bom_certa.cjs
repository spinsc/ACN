// PCP 3.5 (23/12/2026): "BOM certa de primeira", na tela, com tudo INVENTADO e toda gravação bloqueada:
//   A. Relatórios › BOM certa (#/relatorios/bomcerta): a taxa, o que fica fora da conta, mês a mês, por veículo e por item
//   B. leitura recusada vira faixa vermelha, nunca "100% certas" nem "nenhuma OP"
//   C. o cartão do Dashboard (30 dias), o botão "Ver o relatório" e a falha dele
//   D. a janela de devolver ao PCP pergunta os itens (só nas categorias de item), grava a lista e põe os itens ao lado do motivo
//   E. layout em celular e tablet
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_bom_certa.cjs [pasta das fotos]    (SO=A,B,C,D,E)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, limparAlertas, lerAlertas, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
const roda = (c) => !SO || SO.includes(c);
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const desc = (u) => { try { return decodeURIComponent(String(u).replace(/\+/g, ' ')); } catch { return String(u); } };
const carimbo = (diasAtras) => { const d = new Date(Date.now() - diasAtras * 86400000); d.setUTCHours(15, 0, 0, 0); return d.toISOString(); };   // meio-dia em Brasília
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const V1 = uuid(701), V2 = uuid(702), CABO = uuid(711), CONECTOR = uuid(712);
const lib = (n, opl, veiculo_id, modelo, diasAtras) => ({ id: uuid(720 + n), opl, veiculo_id, modelo, pcp_kiting_em: carimbo(diasAtras) });
const L1 = lib(1, 'A9801.2612', V1, 'ZZ HILUX', 3), L2 = lib(2, 'A9802.2612', V1, 'ZZ HILUX', 5), L3 = lib(3, 'A9803.2612', V2, 'ZZ STRADA', 8), L4 = lib(4, 'A9804.2612', V2, 'ZZ STRADA', 10), L5 = lib(5, 'A9805.2612', V2, 'ZZ STRADA', 12);
const L6 = lib(6, 'A9806.2612', V1, 'ZZ HILUX', 40);   // de outro período
const item = (id, nome, codigo) => ({ chave: `id:${id}`, item_id: id, nome, codigo });
const dev = (op, categoria, diasAtras, extra) => ({ opl_id: op.id, opl: op.opl, origem: 'Almoxarifado', destino: 'pcp', categoria, motivo: 'ZZ motivo', veiculo_id: op.veiculo_id, veiculo: op.modelo, criado_em: carimbo(diasAtras), criado_por_nome: 'ZZ Almoxarife', itens: null, ...extra });
const X9 = { id: uuid(729), opl: 'A9809.2612', veiculo_id: V2, modelo: 'ZZ STRADA' };   // devolvida sem liberação medida
const DEVOLUCOES = [
  dev(L1, 'quantidade', 2, { itens: [item(CABO, 'CABO', '12'), item(CONECTOR, 'CONECTOR', null)] }),
  dev(L2, 'item_faltando', 4, { itens: [item(CABO, 'CABO', '12')] }),
  dev(L3, 'venda', 6),                 // erro do Comercial: fora da conta
  dev(X9, 'chicote', 9),               // sem item informado
  dev(L6, 'quantidade', 38, { itens: [item(CABO, 'CABO', '12')] }),   // de outro período
];

const USUARIOS = [{ id: uuid(901), nome: 'ZZ RESPONSAVEL PCP', email: 'zz.pcp@teste.invalid', ativo: true, perfil: 'Gerente PCP', abas_permitidas: ['pcp'] }];
const RESPONSAVEIS = [{ perfil: 'PCP', usuario_id: uuid(901) }];

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null, responsavel_almox: null,
  status_bom: 'BOM Liberado', itens_vendidos: [], kit_conferencia: null, saida_conjunta_id: null, saida_conjunta_pronta_em: null, pausa_comercial_em: null, almox_motivo_espera: null, almox_motivo_obs: null,
  veiculo_id: V1, data_chegada_pcp: carimbo(10), partes_adaptacao: null, data_entrada: dia(-10), data_liberacao_pcp: null, data_liberacao_almox: null, data_prevista_entrega: dia(5), modelo: 'ZZ HILUX' };
const BOM = [{ item_id: CABO, nome: 'CABO', codigo: '12', unidade: 'UN', quantidade: 3 }, { item_id: CONECTOR, nome: 'CONECTOR', codigo: null, unidade: 'UN', quantidade: 2 }];
const OP_ALMOX = { ...base, id: uuid(790), opl: 'A9791.2612', opl_norm: 'a9791.2612', cliente_nome: 'ZZCLIENTE', bom_itens: BOM };

const estado = { liberadas: [], devolucoes: [], recusarOps: false, recusarDev: false, almox: [] };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/auth_usuarios\?/.test(u) && /abas_permitidas/.test(u) && /ativo=eq\.true/.test(u)) return { body: USUARIOS };
  if (/\/rest\/v1\/notificacoes_responsaveis\?/.test(u)) return { body: RESPONSAVEIS };
  if (/\/rest\/v1\/op_devolucoes\?/.test(u)) return estado.recusarDev ? { status: 500, body: { message: 'falha simulada' } } : { body: estado.devolucoes };
  if (/\/rest\/v1\/logs_movimentacao_opl\?/.test(u) && /Devolvida/.test(u)) return { body: [] };
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/select=id,opl,veiculo_id,modelo,pcp_kiting_em/.test(u)) return estado.recusarOps ? { status: 500, body: { message: 'falha simulada' } } : { body: estado.liberadas };
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    if (/status_almox=in\./.test(u) && !/select=\*/.test(u)) return { body: [] };
    if (/serralheria_status=in\./.test(u)) return { body: [] };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: estado.almox };
    return { body: obj ? null : [] };
  }
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: [{ id: (url.match(/[?&]id=eq\.([^&]+)/) || [])[1] }] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};
const texto = (page, seletor) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, seletor);
const linhas = (page, seletor) => page.evaluate((s) => [...document.querySelectorAll(`${s} tbody tr`)].map((x) => x.innerText.replace(/\s+/g, ' ').trim()), seletor);
const ir = async (page, hash) => { await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500); };
const cabe = (page) => page.evaluate(() => ({ larg: window.innerWidth, doc: document.documentElement.scrollWidth }));
const gravadas = (t, re) => t.gravacoes.filter((g) => re.test(g.url));
const corpo = (g) => { try { return JSON.parse(g.corpo || '{}'); } catch { return {}; } };
const tudoDe = (t, re) => gravadas(t, re).map(corpo).flatMap((c) => (Array.isArray(c) ? c : [c]));
const menuDaLinha = async (page, t, item) => {
  const abriu = await page.evaluate((x) => { const tr = [...document.querySelectorAll('tbody tr')].find((r) => r.innerText.includes(x) && r.getClientRects().length); const b = tr && tr.querySelector('button[aria-label^="Mais ações"]'); if (!b) return false; b.click(); return true; }, t);
  if (!abriu) return false;
  await espera(300);
  return page.evaluate((i) => { const b = [...document.querySelectorAll('.acn-menu-item')].find((x) => x.innerText.trim() === i); if (!b) return false; b.click(); return true; }, item);
};
const confirmar = (page) => page.evaluate(() => { const b = document.querySelector('.acn-dvo-confirma'); if (!b) return false; b.click(); return true; });
const abrirDevolver = async (page) => { const abriu = await menuDaLinha(page, 'A9791.2612', 'Devolver'); await espera(600); return abriu; };
const cancelarJanela = async (page) => { await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dvo-jan button')].find((x) => /Cancelar/.test(x.innerText)); if (b) b.click(); }); await espera(400); };
const itensNaJanela = (page) => page.evaluate(() => { const c = document.querySelector('[data-teste="dvo-itens"]'); return c ? { texto: c.innerText.replace(/\s+/g, ' ').trim(), tags: [...c.querySelectorAll('.acn-selmulti-tag')].map((x) => x.innerText.trim()) } : null; });
const escolherDaLista = async (page, rotulo) => {
  await page.evaluate(() => document.querySelector('[data-teste="dvo-itens"] .acn-selmulti-btn')?.click()); await espera(400);
  const achou = await page.evaluate((r) => { const o = [...document.querySelectorAll('.acn-selmulti-op')].find((x) => x.innerText.trim() === r); if (!o) return false; o.click(); return true; }, rotulo);
  await page.keyboard.press('Escape'); await espera(300);
  return achou;
};

(async () => {
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    estado.liberadas = [L1, L2, L3, L4, L5, L6];
    estado.devolucoes = DEVOLUCOES;

    // ── A. o relatório ──
    if (roda('A')) {
      console.log('A. Relatórios › BOM certa');
      await ir(page, '#/relatorios/bomcerta');
      confere('o relatório mora em #/relatorios/bomcerta', await page.evaluate(() => location.hash) === '#/relatorios/bomcerta' && !!(await texto(page, '[data-teste="rel-bom-certa"]')), await page.evaluate(() => location.hash));
      const todo = await texto(page, '[data-teste="rel-bom-certa"]') || '';
      confere('a taxa dos últimos 30 dias é 50,0% (6 OPs, 3 voltaram)', (await texto(page, '[data-teste="bom-certa-taxa"]')) === '50,0%' && /OPs liberadas 6/.test(todo) && /Voltaram ao PCP 3/.test(todo), todo.slice(0, 500));
      confere('conta 3 devoluções e diz que a de venda fica fora da conta', /Devoluções 3/.test(todo) && /não entram na conta/.test(todo) && /Venda \(itens vendidos\): 1/.test(todo), todo.slice(0, 800));
      confere('por categoria: quantidade, item faltando e chicote', /Quantidade errada: 1/.test(todo) && /Item faltando na lista: 1/.test(todo) && /Chicote: 1/.test(todo), todo.slice(0, 800));
      const meses = await linhas(page, '[data-teste="bom-certa-meses"]');
      confere('mês a mês: seis meses, o primeiro "até hoje"', meses.length === 6 && /\(até hoje\)/.test(meses[0] || ''), meses);
      const veic = await linhas(page, '[data-teste="bom-certa-veiculos"]');
      confere('por veículo: ZZ HILUX (2 liberadas, 2 voltaram, 0,0%) vem antes de ZZ STRADA (4, 1, 75,0%)', /^ZZ HILUX 2 2 0,0%/.test(veic[0] || '') && /^ZZ STRADA 4 1 75,0%/.test(veic[1] || ''), veic);
      const itens = await linhas(page, '[data-teste="bom-certa-itens"]');
      confere('por item: CABO (cód 12) 2 vezes em 2 OPs; CONECTOR 1', /^CABO \(cód 12\) 2 2 ZZ HILUX/.test(itens[0] || '') && /^CONECTOR 1 1/.test(itens[1] || ''), itens);
      confere('diz quantas devoluções não apontaram item', /^1 devolução\(ões\) deste período não apontaram item/.test(await texto(page, '[data-teste="bom-certa-sem-item"]') || ''), await texto(page, '[data-teste="bom-certa-sem-item"]'));
      await page.screenshot({ path: path.join(FOTOS, 'bom_certa_relatorio.png') });
      // troca de período: é só outra conta sobre os mesmos dados
      await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-chips button, [role="radio"], button')].find((x) => /dez\/|nov\/|jan\//.test(x.innerText) && x.closest('.acn-filtros')); if (b) b.click(); });
      await espera(600);
      const depois = await texto(page, '[data-teste="rel-bom-certa"]') || '';
      confere('trocar o período não derruba a tela nem mostra erro', /BOM certa de primeira/.test(depois) && !/Não foi possível ler/.test(depois), depois.slice(0, 300));
    }

    // ── B. leitura recusada ──
    if (roda('B')) {
      console.log('B. leitura recusada');
      estado.recusarOps = true;
      await ir(page, '#/relatorios/bomcerta');
      const todo = await texto(page, '[data-teste="rel-bom-certa"]') || '';
      confere('faixa vermelha, sem taxa nem "nenhuma OP"', /Não foi possível ler as OPs liberadas e as devoluções/.test(todo) && /NÃO quer dizer que todas estejam certas/.test(todo) && !(await texto(page, '[data-teste="bom-certa-taxa"]')) && !/Nenhuma OP/.test(todo), todo.slice(0, 400));
      estado.recusarOps = false; estado.recusarDev = true;
      await ir(page, '#/relatorios/bomcerta');
      const todo2 = await texto(page, '[data-teste="rel-bom-certa"]') || '';
      confere('devoluções recusadas: também faixa vermelha, sem taxa', /Não foi possível ler as OPs liberadas e as devoluções/.test(todo2) && !(await texto(page, '[data-teste="bom-certa-taxa"]')), todo2.slice(0, 300));
      estado.recusarDev = false;
    }

    // ── C. o Dashboard ──
    if (roda('C')) {
      console.log('C. cartão do Dashboard');
      await ir(page, '#/dashboard');
      const cartao = await texto(page, '[data-teste="dash-bom-certa"]') || '';
      confere('o cartão mostra 50,0% (84... 3 de 6) e "últimos 30 dias"', /últimos 30 dias/.test(cartao) && /50,0%/.test(cartao) && /OPs liberadas 6/.test(cartao), cartao.slice(0, 400));
      await page.screenshot({ path: path.join(FOTOS, 'bom_certa_dashboard.png') });
      const foi = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="dash-bom-certa"] button')].find((x) => /Ver o relatório/.test(x.innerText)); if (!b) return false; b.click(); return true; });
      await espera(2500);
      confere('"Ver o relatório" leva ao relatório', foi && (await page.evaluate(() => location.hash)) === '#/relatorios/bomcerta' && !!(await texto(page, '[data-teste="rel-bom-certa"]')), await page.evaluate(() => location.hash));
      estado.recusarOps = true;
      await ir(page, '#/dashboard');
      const falha = await texto(page, '[data-teste="dash-bom-certa"]') || '';
      confere('leitura recusada: faixa vermelha no cartão, sem porcentagem', /Não foi possível ler a BOM certa de primeira/.test(falha) && !/\d%/.test(falha), falha.slice(0, 300));
      estado.recusarOps = false;
    }

    // ── D. a janela de devolver ──
    if (roda('D')) {
      console.log('D. a janela de devolver pergunta os itens');
      estado.almox = [OP_ALMOX];
      await ir(page, '#/almoxarifado');
      confere('abre a janela de devolver', await abrirDevolver(page));
      confere('antes de escolher a categoria não há campo de itens', !(await itensNaJanela(page)));
      await page.select('#dvo-categoria', 'quantidade'); await espera(400);
      let campo = await itensNaJanela(page);
      confere('em "Quantidade errada" aparece "Quais itens? (opcional)"', !!campo && /Quais itens\?/i.test(campo.texto) && /opcional/i.test(campo.texto), campo);
      confere('escolhe CABO na lista da OP', await escolherDaLista(page, 'CABO (cód 12)'));
      campo = await itensNaJanela(page);
      confere('o item marcado aparece como etiqueta', !!campo && campo.tags.length === 1 && /CABO \(cód 12\)/.test(campo.tags[0]), campo);
      await page.select('#dvo-categoria', 'chicote'); await espera(400);
      campo = await itensNaJanela(page);
      confere('trocar a categoria limpa os itens marcados', !!campo && campo.tags.length === 0, campo);
      await page.select('#dvo-categoria', 'quantidade'); await espera(300);
      await escolherDaLista(page, 'CABO (cód 12)'); await escolherDaLista(page, 'CONECTOR');
      await page.screenshot({ path: path.join(FOTOS, 'bom_certa_janela_itens.png') });
      await page.type('textarea[aria-label="Motivo da devolução"]', 'ZZ faltou cabo na lista');
      await limparAlertas(page);
      await confirmar(page); await espera(2500);
      const reg = tudoDe(t, /\/rest\/v1\/op_devolucoes/)[0] || {};
      confere('grava a lista de itens na devolução, com o motivo como a pessoa escreveu', reg.categoria === 'quantidade' && Array.isArray(reg.itens) && reg.itens.length === 2 && reg.itens[0].nome === 'CABO' && reg.itens[0].codigo === '12' && reg.itens[0].item_id === CABO && reg.motivo === 'ZZ faltou cabo na lista', reg);
      const patch = gravadas(t, /\/rest\/v1\/oples\?/).find((g) => g.metodo === 'PATCH');
      const pc = patch ? corpo(patch) : {};
      confere('o motivo da OP leva os itens ao lado', /\[Quantidade errada\] ZZ faltou cabo na lista — itens: CABO \(cód 12\), CONECTOR/.test(pc.obs_devolucao_pcp || ''), pc);
      const men = tudoDe(t, /\/rest\/v1\/mencoes/);
      confere('o aviso ao PCP também diz os itens', men.length >= 1 && men.every((m) => /itens: CABO \(cód 12\), CONECTOR/.test(m.texto_trecho || '')), men);
      const hist = tudoDe(t, /logs_movimentacao_opl/)[0] || {};
      confere('e o histórico da OP', /Motivo: \[Quantidade errada\] ZZ faltou cabo na lista — itens: CABO/.test(hist.evento || ''), hist);

      // outra devolução: categoria que não é de item não pergunta e grava itens nulos
      estado.almox = [{ ...OP_ALMOX, id: uuid(791), opl: 'A9791.2612', opl_norm: 'a9791.2612' }];
      await ir(page, '#/almoxarifado');
      await abrirDevolver(page);
      await page.select('#dvo-categoria', 'venda'); await espera(400);
      confere('em "Venda" não pergunta os itens', !(await itensNaJanela(page)));
      await page.type('textarea[aria-label="Motivo da devolução"]', 'ZZ item vendido errado');
      const n0 = tudoDe(t, /\/rest\/v1\/op_devolucoes/).length;
      await confirmar(page); await espera(2500);
      const regs = tudoDe(t, /\/rest\/v1\/op_devolucoes/);
      const nova = regs[regs.length - 1] || {};
      confere('a devolução de venda grava itens nulos', regs.length === n0 + 1 && nova.categoria === 'venda' && nova.itens === null, nova);

      // item marcado e nenhuma outra coisa digitada: a devolução NÃO trava por causa dos itens (opcional)
      await ir(page, '#/almoxarifado');
      await abrirDevolver(page);
      await page.select('#dvo-categoria', 'item_faltando'); await espera(400);
      campo = await itensNaJanela(page);
      confere('em "Item faltando" há o campo de procurar no cadastro', !!campo && await page.evaluate(() => !!document.querySelector('[data-teste="dvo-itens"] input')), campo);
      await page.type('textarea[aria-label="Motivo da devolução"]', 'ZZ faltou o terminal');
      const n1 = tudoDe(t, /\/rest\/v1\/op_devolucoes/).length;
      await confirmar(page); await espera(2500);
      const regs2 = tudoDe(t, /\/rest\/v1\/op_devolucoes/);
      confere('sem marcar item, devolve igual (os itens são opcionais) e grava itens nulos', regs2.length === n1 + 1 && regs2[regs2.length - 1].categoria === 'item_faltando' && regs2[regs2.length - 1].itens === null, regs2[regs2.length - 1]);
    }

    // ── E. layout ──
    if (roda('E')) {
      console.log('E. layout');
      estado.almox = [OP_ALMOX];
      for (const [nome, larg, alt, toque] of [['celular', 390, 844, true], ['tablet', 768, 1024, false]]) {
        await page.setViewport({ width: larg, height: alt, isMobile: toque, hasTouch: toque, deviceScaleFactor: 1 });
        await ir(page, '#/relatorios/bomcerta');
        let c = await cabe(page);
        const temLinhas = await page.evaluate(() => !!document.querySelector('[data-teste="bom-certa-veiculos"] tbody tr'));
        confere('layout ' + nome + ': o relatório cabe na largura', temLinhas && c.doc <= c.larg + 1, c);
        await page.screenshot({ path: path.join(FOTOS, 'bom_certa_relatorio_' + nome + '.png') });
        await ir(page, '#/dashboard');
        c = await cabe(page);
        confere('layout ' + nome + ': o Dashboard com o cartão cabe na largura', !!(await texto(page, '[data-teste="dash-bom-certa"]')) && c.doc <= c.larg + 1, c);
        await ir(page, '#/almoxarifado');
        await abrirDevolver(page);
        await page.select('#dvo-categoria', 'quantidade'); await espera(500);
        c = await page.evaluate(() => { const j = document.querySelector('.acn-dvo-jan'); const filhos = j ? [...j.querySelectorAll('*')].filter((x) => x.getClientRects().length && x.getBoundingClientRect().right > j.getBoundingClientRect().right + 1).length : -1; return { larg: window.innerWidth, janelaDireita: j ? Math.round(j.getBoundingClientRect().right) : null, filhosForaDaJanela: filhos, doc: document.documentElement.scrollWidth }; });
        confere('layout ' + nome + ': a janela de devolver com os itens cabe', c.janelaDireita !== null && c.janelaDireita <= c.larg && c.filhosForaDaJanela === 0 && c.doc <= c.larg + 1, c);
        await page.screenshot({ path: path.join(FOTOS, 'bom_certa_janela_' + nome + '.png') });
        await cancelarJanela(page);
      }
    }

    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
