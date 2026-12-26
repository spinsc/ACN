// Fotos das telas de Contratos e Atas (aba das Licitações) para o manual (01/12/2026, L5 do plano de Licitações).
// DADOS INVENTADOS: as licitações, os órgãos e as pessoas das fotos são de exemplo (o manual vai para o repositório público; nada do banco real pode aparecer). Toda gravação é bloqueada
// (nada chega ao banco). O que é de `licitacao_*` (itens, empenhos, entregas, notas, documentos, aditivos, a configuração dos avisos) e a lista de licitações são SIMULADOS pelo mesmo
// "servidor de mentira" dos testes de navegador (ferramentas/teste_enderecos/teste_contratos_itens.cjs, que neste modo só entrega o servidor e os ajudantes a este arquivo); o resto do
// sistema (menu, cabeçalho) vem do banco real, só leitura, com o crachá da conta de teste (precisa do arquivo %USERPROFILE%\.acn-teste\zzteste.json, ver o CLAUDE.md).
//   BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules que tenha puppeteer-core> node MANUAIS/licitacoes/fotos.cjs [parte]
//   partes: lista, pagina, empenhos, notas, documentos, historico, avisos, valores   (sem argumento: todas)
// Saída: public/manuais/licitacoes/img (o manual cita as fotos por "img/NN-nome.jpg").
// O servidor de desenvolvimento precisa ser o DESTA pasta (a porta 5199 costuma ser de outra pasta de trabalho: confira).
const fs = require('fs');
const path = require('path');
const REPO = path.resolve(__dirname, '../..');
const TESTE = path.join(REPO, 'ferramentas/teste_enderecos/teste_contratos_itens.cjs');
const SAIDA = process.env.SAIDA || path.join(REPO, 'public/manuais/licitacoes/img');

{
  const PARTE = process.env.FOTOS_PARTE || process.argv[2] || 'tudo';
  const quer = (p) => PARTE === 'tudo' || PARTE === p;

  // ───────────────────────────── as licitações inventadas ─────────────────────────────
  const idDeLicitacao = (n) => `00000000-0000-4000-8000-0000000d${String(n).padStart(4, '0')}`;
  function licitacoesDeExemplo() {
    const hoje = new Date();
    const iso = (d) => d.toISOString();
    const somar = (n) => { const d = new Date(hoje); d.setDate(d.getDate() + n); return iso(d); };
    const lic = (n, numero, projeto, orgao, status, extra = {}) => ({
      id: idDeLicitacao(n), numero, nome_projeto: projeto, objeto_principal: projeto, orgao, classificacao: 'Direta', status, marcadores: [], prioridade: 'Média',
      data_registro: somar(-120 + n), data_limite_esclarecimentos: null, data_limite_proposta: null, data_disputa: somar(-100 + n), data_limite_analise_tecnica: null,
      analista_nome: 'Carlos Pereira', analista_email: 'carlos.pereira@exemplo.invalid', coordenador_nome: null, coordenador_email: null, obs_encerramento: null, historico: [],
      criado_por: null, criado_por_nome: 'Mariana Souza', criado_em: somar(-120 + n), atualizado_em: somar(-5 + n), faturamento_empresa: 'ACN', operador: 'Mariana Souza',
      valor_estimado: '250000', horario_sessao: '09:00', tipo_objeto: 'Equipamento', julgamento: ['Item'], forma_disputa: 'Aberto', fluxo_entrega: null, destino_cidade: null, destino_uf: null,
      destino_cep: null, prazo_entrega: null, epp: false, temperatura: null, areas_livres: '', ...extra,
    });
    return [
      lic(1, 'PE 058/2026', 'PREF. VILA EXEMPLO - SECRETARIA DE OBRAS (SC) - CARRETAS REBOQUE PARA UTV', 'Prefeitura Municipal de Vila Exemplo', 'Vencida'),
      lic(2, 'PE 031/2025', 'CÂMARA MUNICIPAL DE VILA EXEMPLO (SC) - MANUTENÇÃO MENSAL DE RÁDIOS', 'Câmara Municipal de Vila Exemplo', 'Vencida', { faturamento_empresa: 'Detech' }),
      lic(3, 'PE 112/2026', 'SECRETARIA DE SAÚDE DE CIDADE MODELO (PR) - FURGÕES ADAPTADOS', 'Secretaria Municipal de Saúde de Cidade Modelo', 'Vencida'),
      lic(4, 'DL 009/2026', 'DEFESA CIVIL DE VALE DO EXEMPLO (SC) - ADAPTAÇÃO DE VEÍCULOS', 'Defesa Civil de Vale do Exemplo', 'Vencida', { faturamento_empresa: 'Detech' }),
      lic(5, 'PE 144/2026', 'PREF. SÃO JOAQUIM DO EXEMPLO (RS) - SINALIZADORES ACÚSTICOS E VISUAIS', 'Prefeitura Municipal de São Joaquim do Exemplo', 'Vencida'),
      lic(6, 'PE 201/2026', 'PREF. RIO MODELO (SP) - KITS DE EMERGÊNCIA', 'Prefeitura Municipal de Rio Modelo', 'Aberta', { data_disputa: somar(12) }),
      lic(7, 'PE 220/2026', 'SECRETARIA DE SEGURANÇA DE ESTADO EXEMPLO - RÁDIOS PORTÁTEIS', 'Secretaria de Segurança de Estado Exemplo', 'Em Andamento', { data_disputa: somar(3) }),
      lic(8, 'PE 090/2025', 'PREF. MONTE EXEMPLO (MG) - BARRAS SINALIZADORAS', 'Prefeitura Municipal de Monte Exemplo', 'Perdida'),
      lic(9, 'PE 077/2025', 'PREF. LAGOA MODELO (SC) - ADAPTAÇÃO DE AMBULÂNCIAS', 'Prefeitura Municipal de Lagoa Modelo', 'Finalizada'),
    ];
  }

  // As licitações são lidas por `GET /rest/v1/licitacoes`: a lista inteira, ou uma só pelo código (as janelas e o endereço da licitação). Tudo vem da lista inventada.
  const comLicitacoes = (S, V) => (url, r) => {
    if (r.method() === 'GET') {
      const m = /\/rest\/v1\/licitacoes\?(.*)$/.exec(url);
      if (m) {
        const porId = /(?:^|&)id=eq\.([^&]+)/.exec(m[1]);
        if (!porId) return { status: 200, body: V };
        const l = V.find(x => x.id === porId[1]);
        return { status: 200, body: String(r.headers().accept || '').includes('pgrst.object+json') ? (l || null) : (l ? [l] : []) };
      }
    }
    return S.simular(url, r);
  };

  // O servidor de mentira com TUDO semeado (itens, empenhos, entregas, aditivos, notas, documentos) e os nomes de exemplo no lugar dos nomes de teste.
  const NOMES = [
    ['Fulano', 'Mariana Souza'], ['Beltrano', 'Carlos Pereira'], ['Outra pessoa', 'Joana Prado'],
    ['Órgão Alfa Teste', 'Prefeitura Municipal de Vila Exemplo'], ['Órgão Beta Teste', 'Câmara Municipal de Vila Exemplo'],
    ['Prefeitura de Teste', 'Prefeitura de Cidade Modelo'], ['Equipe do Órgão Carona', 'Equipe da Prefeitura de Vila Carona'], ['Órgão Carona', 'Prefeitura de Vila Carona'],
    ['Item retirado de teste', 'Item retirado da ata'],
  ];
  const trocarNomes = (v) => {
    if (typeof v === 'string') return NOMES.reduce((t, [de, para]) => t.split(de).join(para), v);
    if (Array.isArray(v)) return v.map(trocarNomes);
    if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = trocarNomes(v[k]); return v; }
    return v;
  };
  const servidorCompleto = (K, opcoes) => {
    const S = K.novoServidor(opcoes);
    K.semearEntregas(S); K.semearAditivos(S); K.semearNotas(S); K.semearDocumentos(S);
    for (const chave of ['instrumentos', 'itens', 'empenhos', 'entregas', 'aditivos', 'notas', 'documentos']) S[chave] = trocarNomes(S[chave]);
    return S;
  };

  // ───────────────────────────── ajudantes de tela ─────────────────────────────
  const esconderFlutuantes = (page) => page.evaluate(() => {
    document.querySelectorAll('body *').forEach(e => { const c = getComputedStyle(e); if (c.position === 'fixed' && e.offsetWidth > 0 && e.offsetWidth < 90 && e.offsetHeight < 90 && !e.closest('.modal-overlay')) e.style.display = 'none'; });
    // os números do alto da tela (Menções, Análise) vêm do banco de verdade: nenhum número real entra numa foto do manual
    document.querySelectorAll('.acn-toast, [role=alert].acn-toast, .acn-avisos, .acn-notif-contador').forEach(e => { e.style.display = 'none'; });
  });
  /** Quanto o elemento da foto ainda tem para rolar (por fora, nos pais, ou por dentro, no corpo de uma janela). 0 = tudo cabe na janela do navegador. Campo de texto não conta (não cresce com a janela). */
  const folgaDeRolagem = (page, seletor, qual) => page.evaluate((sel, q) => {
    const rola = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.tagName)) return false;
      const o = getComputedStyle(e).overflowY;
      return (o === 'auto' || o === 'scroll') && e.scrollHeight - e.clientHeight > 4;
    };
    const todos = [...document.querySelectorAll(sel)];
    const alvo = q === 'ultimo' ? todos[todos.length - 1] : todos[q];
    if (!alvo) return 0;
    let extra = 0;
    for (let p = alvo.parentElement; p; p = p.parentElement) if (rola(p)) extra = Math.max(extra, p.scrollHeight - p.clientHeight);
    for (const d of [alvo, ...alvo.querySelectorAll('*')]) if (rola(d)) extra = Math.max(extra, d.scrollHeight - d.clientHeight);
    return extra;
  }, seletor, qual);
  /** Onde o conteúdo de verdade termina (o pé do último texto ou botão, sem os espaços em branco que o quadro deixa por baixo); `raiz` vazio = o miolo da tela. */
  const fimDoConteudo = (page, raiz, qual) => page.evaluate((sel, q) => {
    let r;
    if (sel) { const todos = [...document.querySelectorAll(sel)]; r = q === 'ultimo' ? todos[todos.length - 1] : todos[q]; } else r = document.querySelector('.acn-main');
    if (!r) return null;
    let b = 0;
    for (const e of r.querySelectorAll('*')) {
      if (e.children.length > 0 || e.offsetHeight === 0 || getComputedStyle(e).position === 'fixed') continue;
      b = Math.max(b, e.getBoundingClientRect().bottom);
    }
    return b > 0 ? Math.ceil(b) : null;
  }, raiz, qual);
  /**
   * Tira a foto. Sem `el`, a tela de agora (cortada onde o conteúdo termina, sem o branco de baixo); com `el`, só aquele elemento (o primeiro, ou o `indice`/`ultimo`).
   * A janela do navegador CRESCE até caber tudo o que a foto mostra (a página rola dentro do `.acn-main` e o corpo de uma janela rola por dentro: sem isto o pé da foto saía cortado) e volta ao
   * tamanho de antes depois; `crescer: false` tira só o que cabe na janela de agora. `desde` = seletor de onde a foto começa (a faixa de abas da página, no lugar do alto repetido em toda aba);
   * `aparar` = corta o branco que sobra embaixo do último conteúdo (um painel que ocupa a altura toda).
   */
  const salvar = async (page, nome, opcoes = {}) => {
    await esconderFlutuantes(page);
    const arq = path.join(SAIDA, nome + '.jpg');
    const base = { path: arq, type: 'jpeg', quality: 84 };
    const vp0 = page.viewport() || { width: 1500, height: 1000 };
    const qual = opcoes.ultimo ? 'ultimo' : (opcoes.indice != null ? opcoes.indice : 0);
    try {
      if (opcoes.el) {
        if (opcoes.crescer !== false) {
          let anterior = Infinity;
          for (let v = 0; v < 6; v++) {
            const extra = await folgaDeRolagem(page, opcoes.el, qual);
            if (extra <= 4 || extra >= anterior) break;
            anterior = extra;
            await page.setViewport({ ...vp0, height: Math.min(3600, page.viewport().height + extra + 8) });
            await new Promise(r => setTimeout(r, 350));
          }
        }
        const todos = await page.$$(opcoes.el);
        const h = todos[opcoes.ultimo ? todos.length - 1 : (opcoes.indice != null ? opcoes.indice : 0)];
        if (!h) { console.log('SEM ELEMENTO para', nome, opcoes.el); return false; }
        await h.evaluate(e => e.scrollIntoView({ block: 'nearest' }));
        const caixa = await h.boundingBox();
        const { px, py } = await page.evaluate(() => ({ px: window.visualViewport ? window.visualViewport.pageLeft : 0, py: window.visualViewport ? window.visualViewport.pageTop : 0 }));
        let topo = caixa.y; let fim = caixa.y + caixa.height;
        if (opcoes.desde) {
          const t = await page.evaluate((sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect().top : null; }, opcoes.desde);
          if (t != null) topo = Math.max(topo, t - 10);
        }
        if (opcoes.aparar) {
          const b = await fimDoConteudo(page, opcoes.el, qual);
          if (b != null) fim = Math.min(fim, b + 22);
        }
        await page.screenshot({ ...base, clip: { x: caixa.x + px, y: topo + py, width: caixa.width, height: Math.max(40, fim - topo) } });
      } else {
        const b = opcoes.aparar === false ? null : await fimDoConteudo(page, null, 0);
        const alto = b != null ? Math.min(vp0.height, b + 22) : vp0.height;
        await page.screenshot({ ...base, clip: { x: 0, y: 0, width: vp0.width, height: alto } });
      }
    } finally {
      await page.setViewport(vp0);
    }
    console.log('foto', nome);
    return true;
  };
  const fotoDaJanela = (page, nome, aria) => salvar(page, nome, { el: aria ? `[role=dialog][aria-label="${aria}"]` : '[role=dialog]', ultimo: true });
  const definirData = (page, seletor, valor) => page.$eval(seletor, (el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, valor);
  const clicarChip = (page, grupo, rotulo, dentro = 'body') => page.evaluate((g, r, d) => {
    const raiz = document.querySelector(d) || document.body;
    const el = [...raiz.querySelectorAll('[role="group"]')].find(x => x.getAttribute('aria-label') === g);
    const b = el && [...el.querySelectorAll('button')].find(x => x.innerText.replace(/\s+/g, ' ').trim().startsWith(r));
    if (!b) throw new Error('chip não achado: ' + g + ' / ' + r);
    b.click();
  }, grupo, rotulo, dentro);
  const clicarNaJanela = (page, aria, texto) => page.evaluate((a, tx) => {
    const j = document.querySelector(`[role=dialog][aria-label="${a}"]`); if (!j) throw new Error('janela não achada: ' + a);
    const b = [...j.querySelectorAll('button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === tx && !x.disabled); if (!b) throw new Error('botão não achado: ' + tx);
    b.click();
  }, aria, texto);
  /** Fecha a janela da frente pelo "Cancelar" do rodapé (e responde "Sim, continuar" se a janela perguntar por causa do que foi digitado). */
  const fecharJanela = async (page, aria) => {
    await clicarNaJanela(page, aria, 'Cancelar').catch(() => clicarNaJanela(page, aria, 'Fechar'));
    await new Promise(r => setTimeout(r, 400));
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button')].find(x => x.innerText.trim() === 'Sim, continuar'); if (b) b.click(); });
    await new Promise(r => setTimeout(r, 500));
  };

  // ───────────────────────────── as cenas ─────────────────────────────
  async function rodar(K) {
    const V = K.getV();
    const EU = { ...K.USUARIO_ADMIN, nome: 'Mariana Souza', email: 'mariana.souza@exemplo.invalid' };
    const abrir = (nome, S, extra, fn) => K.cenario(nome, { usuario: EU, largura: 1500, altura: 1100, simular: comLicitacoes(S, V), escritaSimulada: S.escrita, ...extra }, fn);
    const esperarLista = async (page) => {
      await page.waitForSelector('.acn-ct-aba', { timeout: 40000 });
      await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 });
      await K.espera(1200);
    };

    // ───── lista ─────
    if (quer('lista')) {
      const S = servidorCompleto(K);
      await abrir('FOTOS lista: Contratos e Atas, a fila A cadastrar e a janela do cadastro', S, { altura: 1100, visaoDosContratos: 'lista' }, async ({ page }) => {
        await K.abrirLink(page, '#/licitacoes/contratos-atas'); await page.waitForSelector('.acn-ct-aba-lista .acn-vn-item-abrir', { timeout: 40000 }); await K.espera(2500);
        await salvar(page, '01-lista');
        await K.clicarBotao(page, 'A cadastrar 3'); await K.espera(500);
        await page.evaluate(() => document.querySelector('.acn-ct-aba-lista .acn-vn-item-abrir').click()); await K.espera(500);
        await salvar(page, '02-a-cadastrar');
        await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-ct-aba-lista button')].find(x => x.innerText.trim() === 'Cadastrar ata ou contrato'); if (!b) throw new Error('sem botão Cadastrar'); b.click(); });
        await page.waitForSelector('[role=dialog]', { timeout: 20000 }); await K.espera(600);
        await fotoDaJanela(page, '03-cadastro-da-ata');
      });
    }

    const NE = '2026NE000101';
    const DIALOGO_EMPENHO = '[role=dialog][aria-label="Registrar empenho"]';
    const JANELA_ENTREGAS = `[role=dialog][aria-label="Entregas do empenho ${NE}"]`;
    const FORM_ENTREGA = `[role=dialog][aria-label="Registrar entrega do empenho ${NE}"]`;
    const BARRA = '.acn-ct-painel .acn-ct-barra-acoes';

    // ───── página da ata: o alto, Itens e saldo, colar a lista e puxar da formação de preço ─────
    if (quer('pagina')) {
      const S = servidorCompleto(K);
      // 02/12/2026: a formação de preço de exemplo tem itens que a ata ainda NÃO tem (5, 6 e 7), para a conferência sair toda "Pronta" ao lado do aviso de que a ata já tem itens
      S.formacao.lista = [K.formacaoDeMentira({
        nome: 'PE 058/2026 - Carretas reboque para UTV', versao: 2,
        itens: [
          { lote_nome: 'Lote 1', grupo_nome: 'Item 5', produto: 'Lona de cobertura impermeável', qt: 1 },
          { lote_nome: 'Lote 1', grupo_nome: 'Item 5', produto: 'Kit de fixação com cintas', qt: 1 },
          { lote_nome: 'Lote 1', grupo_nome: 'Item 6', produto: 'Jogo de rodas aro 13', qt: 1 },
          { lote_nome: 'Lote 1', grupo_nome: 'Item 7', produto: 'Engate com tomada de 7 vias', qt: 1 },
        ],
        parametros_globais: { lote_por_grupo: { 'Lote 1::Item 5': 10, 'Lote 1::Item 6': 20, 'Lote 1::Item 7': 10 } },
      })];
      await abrir('FOTOS pagina: o alto da página, Itens e saldo, colar a lista de itens e puxar da formação de preço', S, { altura: 1000 }, async ({ page }) => {
        await K.abrirPagina(page, K.ATA);
        await K.clicarAbaDeDentro(page, 'Itens e saldo'); await K.espera(700);   // a aba em que a página abre (07/12/2026)
        await salvar(page, '04-pagina-da-ata');
        await salvar(page, '05-itens-e-saldo', { el: '.acn-ct-pagina', desde: '.acn-ct-pagina .acn-abas' });
        await K.clicarBotao(page, 'Colar lista de itens', '.acn-ct-painel');
        await page.waitForSelector('[role=dialog][aria-label="Colar lista de itens"]', { timeout: 20000 }); await K.espera(300);
        await K.colar(page, '[role=dialog] textarea', ['Item\tDescrição\tUn\tQtd\tValor unit.', '5\tMangueira hidráulica\tm\t12,5\t45,90', '6\tPneu aro 15\tun\t8\t', '7\tLinha sem quantidade\tun\t\t', '1\tCarreta reboque para UTV\tun\t10\t12.500,00'].join('\n'));
        await K.espera(500);
        await fotoDaJanela(page, '06-colar-itens');
        await fecharJanela(page, 'Colar lista de itens');
        await K.clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel');
        await page.waitForSelector('[role=dialog][aria-label="Puxar da formação de preço"]', { timeout: 20000 }); await K.espera(600);
        await fotoDaJanela(page, '26-puxar-da-formacao', 'Puxar da formação de preço');
      });
    }

    // ───── empenhos e entregas ─────
    if (quer('empenhos')) {
      const S = servidorCompleto(K);
      await abrir('FOTOS empenhos: a lista, registrar empenho (e passar do saldo), as entregas', S, { altura: 1000 }, async ({ page }) => {
        await K.abrirPagina(page, K.ATA);
        await salvar(page, '07-empenhos', { el: '.acn-ct-pagina', desde: '.acn-ct-pagina .acn-abas' });
        await K.clicarBotao(page, 'Registrar empenho', '.acn-ct-painel');
        await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await K.espera(400);
        await K.digitar(page, 'Número do empenho (NE) *', '2026NE000105');
        await K.escolher(page, 'Forma *', 'gerenciador');
        await K.quantidadeDoItem(page, 1, '2'); await K.quantidadeDoItem(page, 3, '50,5');
        await K.digitar(page, 'Prazo de entrega (dias)', '10'); await K.espera(500);
        await fotoDaJanela(page, '08-registrar-empenho', 'Registrar empenho');
        await K.quantidadeDoItem(page, 1, '4'); await K.espera(500);
        await fotoDaJanela(page, '09-empenho-passou-do-saldo', 'Registrar empenho');
        await fecharJanela(page, 'Registrar empenho');
        await K.abrirEntregas(page, NE);
        await fotoDaJanela(page, '10-entregas-do-empenho', `Entregas do empenho ${NE}`);
        await K.clicarBotao(page, 'Registrar entrega', JANELA_ENTREGAS);
        await page.waitForSelector(FORM_ENTREGA, { timeout: 20000 }); await K.espera(400);
        await K.clicarBotao(page, 'Entregou tudo o que faltava', FORM_ENTREGA); await K.espera(400);
        await K.digitar(page, 'Quem recebeu no órgão', 'Maria (almoxarifado)', FORM_ENTREGA);
        await fotoDaJanela(page, '11-registrar-entrega', `Registrar entrega do empenho ${NE}`);
      });
    }

    // ───── notas fiscais ─────
    if (quer('notas')) {
      const S = servidorCompleto(K);
      await abrir('FOTOS notas: a aba, lançar nota e registrar o pagamento', S, { altura: 1000 }, async ({ page }) => {
        await K.abrirPagina(page, K.ATA);
        await K.clicarAbaDeDentro(page, 'Notas fiscais'); await K.espera(800);
        await salvar(page, '12-notas-fiscais', { el: '.acn-ct-pagina', desde: '.acn-ct-pagina .acn-abas' });
        await K.clicarBotao(page, 'Lançar nota', BARRA);
        await page.waitForSelector(K.NOVA_NOTA, { timeout: 20000 }); await K.espera(450);
        await K.escolher(page, 'Empenho *', K.eid(1), K.NOVA_NOTA);
        await K.digitar(page, 'Número da nota *', '1003', K.NOVA_NOTA);
        await K.digitar(page, 'Série (opcional)', '1', K.NOVA_NOTA);
        await definirData(page, await K.campo(page, 'Dia da emissão *', K.NOVA_NOTA), K.dia(-2));
        await K.digitar(page, 'Valor da nota (R$) *', '4500', K.NOVA_NOTA);
        await definirData(page, await K.campo(page, 'Pagamento previsto até', K.NOVA_NOTA), K.dia(28));
        await K.espera(400);
        await fotoDaJanela(page, '13-lancar-nota', 'Lançar nota fiscal');
        await fecharJanela(page, 'Lançar nota fiscal');
        const JANELA = "[role=dialog][aria-label='Nota 1001 (série 1)']";
        await K.abrirNotaDaLista(page, '1001', JANELA, /^(Abrir|Ver)$/);
        await definirData(page, await K.campo(page, 'Pago em', JANELA), K.dia(0));
        await K.digitar(page, 'Valor recebido (R$)', '9800', JANELA); await K.espera(400);
        await fotoDaJanela(page, '14-registrar-pagamento', 'Nota 1001 (série 1)');
      });
    }

    // ───── documentos ─────
    if (quer('documentos')) {
      const S = servidorCompleto(K);
      await abrir('FOTOS documentos: a aba e anexar um documento', S, { altura: 1000 }, async ({ page }) => {
        await K.abrirPagina(page, K.ATA);
        await K.clicarAbaDeDentro(page, 'Documentos'); await K.espera(800);
        await salvar(page, '15-documentos', { el: '.acn-ct-pagina', desde: '.acn-ct-pagina .acn-abas' });
        await K.clicarBotao(page, 'Anexar documento', BARRA);
        await page.waitForSelector('[role=dialog][aria-label="Anexar documento"]', { timeout: 20000 }); await K.espera(450);
        await K.escolher(page, 'Tipo *', 'outro', '[role=dialog][aria-label="Anexar documento"]');
        await K.digitar(page, 'Título *', 'Planilha de preços do órgão', '[role=dialog][aria-label="Anexar documento"]'); await K.espera(400);
        await fotoDaJanela(page, '16-anexar-documento', 'Anexar documento');
      });
    }

    // ───── histórico, aditivos e a vigência vencida ─────
    if (quer('historico')) {
      const S = servidorCompleto(K);
      await abrir('FOTOS historico: a aba, a prorrogação e o aditivo de quantidade', S, { altura: 1000 }, async ({ page }) => {
        await K.abrirPagina(page, K.ATA);
        await K.clicarAbaDeDentro(page, 'Histórico'); await K.espera(800);
        await salvar(page, '17-historico', { el: '.acn-ct-pagina', desde: '.acn-ct-pagina .acn-abas' });
        await K.clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
        await page.waitForSelector(K.NOVO_ADITIVO, { timeout: 20000 }); await K.espera(500);
        await clicarChip(page, 'Tipo do aditivo', 'Prazo (prorrogação)', K.NOVO_ADITIVO); await K.espera(500);
        await fotoDaJanela(page, '18-aditivo-de-prazo', 'Registrar aditivo');
        await fecharJanela(page, 'Registrar aditivo');
        await K.clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
        await page.waitForSelector(K.NOVO_ADITIVO, { timeout: 20000 }); await K.espera(500);
        await clicarChip(page, 'Tipo do aditivo', 'Quantidade (acréscimo ou supressão)', K.NOVO_ADITIVO); await K.espera(600);
        await K.quantidadeDoItem(page, 1, '3', K.NOVO_ADITIVO); await K.quantidadeDoItem(page, 3, '20', K.NOVO_ADITIVO); await K.espera(500);
        await fotoDaJanela(page, '19-aditivo-de-quantidade', 'Registrar aditivo');
      });
      const S2 = servidorCompleto(K);
      S2.instrumentos.find(i => i.id === K.CONTRATO).vigencia_fim = K.dia(-3);
      await abrir('FOTOS vigencia vencida: a faixa vermelha e o botão Registrar prorrogação', S2, { altura: 900 }, async ({ page }) => {
        await K.abrirPagina(page, K.CONTRATO);
        await K.clicarAbaDeDentro(page, 'Itens e saldo');
        await K.espera(500);
        await salvar(page, '20-vigencia-vencida', { el: '.acn-ct-pagina' });
      });
    }

    // ───── os avisos ─────
    if (quer('avisos')) {
      const S = servidorCompleto(K);
      await abrir('FOTOS avisos: o cartão e a janela de ajuste', S, { altura: 1080 }, async ({ page }) => {
        await K.abrirLink(page, '#/licitacoes/contratos-atas');
        await page.waitForSelector('.acn-ct-avisos-cartao', { timeout: 40000 });
        await page.waitForFunction(() => !document.querySelector('.acn-ct-avisos-cartao').innerText.includes('Carregando'), { timeout: 40000 }); await K.espera(800);
        await salvar(page, '21-cartao-avisos', { el: '.acn-ct-avisos-cartao' });
        await K.clicarBotao(page, 'Ajustar os avisos');
        await page.waitForSelector('[role=dialog][aria-label="Ajustar os avisos das atas e dos contratos"]', { timeout: 20000 }); await K.espera(500);
        await fotoDaJanela(page, '22-ajustar-avisos', 'Ajustar os avisos das atas e dos contratos');
      });
      const S2 = servidorCompleto(K);
      const br = (iso) => iso.split('-').reverse().join('/');
      const AVISO = (n, chave, texto, extra = {}) => ({ id: K.uuid(9000 + n), mencionado_id: 'x', contexto: 'calendario', contexto_id: chave, texto_trecho: texto, mencionante_nome: 'Sistema', criado_em: new Date(Date.now() - n * 60000).toISOString(), resolvida: false, lida: false, aba_destino: 'licitacoes', ...extra });
      S2.simularMencoes = true;
      S2.mencoes = [
        AVISO(1, `contrato_vigencia:${K.ATA}#60:${K.dia(45)}`, `Ata 001/2026 vence em 45 dias (${br(K.dia(45))}). Confira a vigência: prorrogue ou encerre.`),
        AVISO(2, `contrato_vigencia:${K.CONTRATO}#7:${K.dia(1)}`, `Contrato 45/2025 vence em 1 dia (${br(K.dia(1))}). Confira a vigência: prorrogue ou encerre.`),
        AVISO(3, `contrato_vigencia:${K.CONTRATO}#7:${K.dia(-3)}`, `Contrato 45/2025 venceu em ${br(K.dia(-3))} (há 3 dias). Confira a vigência: prorrogue ou encerre.`),
        AVISO(4, `contrato_entrega:${K.ATA}#${K.eid(1)}#5:${K.dia(0)}`, `Ata 001/2026: o empenho 2026NE000101 tem a entrega marcada para hoje (${br(K.dia(0))}). Falta entregar 2 itens: registre a entrega ou corrija a data limite.`),
        AVISO(5, `contrato_entrega:${K.ATA}#${K.eid(2)}#5:${K.dia(-2)}`, `Ata 001/2026: o empenho 2026NE000102 está com a entrega atrasada (prazo ${br(K.dia(-2))}, há 2 dias). Falta entregar 1 item: registre a entrega ou corrija a data limite.`),
        AVISO(6, `contrato_sem_empenho:${K.CONTRATO}:${K.dia(20)}`, `Contrato 45/2025 vence em 20 dias (${br(K.dia(20))}) e ainda não tem nenhum empenho registrado. Registre o primeiro empenho ou, se não vai usar, encerre o contrato.`),
        AVISO(8, `contrato_pagamento:${K.ATA}:${K.dia(-3)}`, `Ata 001/2026: 2 notas fiscais estão com o pagamento atrasado (NF 1001, previsto ${br(K.dia(-6)).slice(0, 5)}; NF 1002, previsto ${br(K.dia(-3)).slice(0, 5)}). Confira com o órgão e registre o pagamento quando chegar.`),
      ];
      await abrir('FOTOS painel Avisos: as datas de atas e contratos com o selo de cada etapa', S2, { altura: 1100 }, async ({ page }) => {
        await K.abrirLink(page, '#/inicio'); await K.espera(1500);
        await page.evaluate(() => { const n = [...document.querySelectorAll('.acn-notif')].find(x => { const r = x.querySelector('.acn-rotulo'); return !!r && r.textContent.trim() === 'Avisos'; }); if (!n) throw new Error('não achei o botão Avisos'); n.click(); });
        await page.waitForSelector('.acn-gav-painel[aria-label="Avisos"]', { timeout: 20000 });
        await page.waitForFunction(() => { const p = document.querySelector('.acn-gav-painel'); return !!p && !p.innerText.includes('Carregando'); }, { timeout: 20000 });
        await K.espera(700);
        await salvar(page, '23-painel-avisos', { el: '.acn-gav-painel', aparar: true });
      });
    }

    // ───── quem vê valores e a janela da licitação ─────
    if (quer('valores')) {
      const S = servidorCompleto(K, { veValores: false });
      await abrir('FOTOS sem Ver valores: os documentos escondidos e a ata sem dinheiro', S, { altura: 1000, usuario: { ...EU, ver_valores: false } }, async ({ page }) => {
        await K.abrirPagina(page, K.ATA);
        await K.clicarAbaDeDentro(page, 'Documentos'); await K.espera(800);
        await salvar(page, '24-sem-ver-valores', { el: '.acn-ct-pagina' });
      });
      const S2 = servidorCompleto(K);
      await abrir('FOTOS janela da licitação: o quadro Atas e contratos', S2, { altura: 1100 }, async ({ page }) => {
        await K.abrirLink(page, `#/licitacoes/licitacao/${V[0].id}`);
        await page.waitForSelector('.acn-lic-cont', { timeout: 60000 }); await K.espera(2500);
        await salvar(page, '25-janela-da-licitacao', { el: '.acn-lic-cont', crescer: false });
      });
    }
  }

  module.exports = { licitacoesDeExemplo, comLicitacoes, servidorCompleto, rodar };
}

// ── a porta de entrada: chamado direto (`node MANUAIS/licitacoes/fotos.cjs [parte]`), este arquivo liga o modo das fotos e roda o arquivo de teste, que volta aqui por `require` e
// pede `licitacoesDeExemplo` e `rodar` (por isso o `module.exports` vem ANTES desta chamada) ──
if (require.main === module) {
  process.env.FOTOS_MANUAL = __filename;
  process.env.FOTOS_PARTE = process.argv[2] || 'tudo';
  process.argv.length = 2;   // o arquivo de teste lê o 3º argumento como filtro de cenário: aqui não há filtro
  process.env.BASE = process.env.BASE || 'http://localhost:5173/ACN/';
  fs.mkdirSync(SAIDA, { recursive: true });
  require(TESTE);
}
