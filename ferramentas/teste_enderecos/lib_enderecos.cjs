// Ferramenta de teste dos ENDEREÇOS (plano de endereços e rotas, Fase 1). Copia o padrão de ferramentas/auditoria_layout/lib.cjs
// (Chrome do Windows + puppeteer-core, TODA gravação externa abortada) e acrescenta o que o teste de endereço precisa:
//  - `usuario`: o usuário que fica guardado no navegador (permissões velhas, por exemplo) e `injetar: false` para abrir SEM sessão (teste de entrada);
//  - `toque`: celular de verdade (isMobile + hasTouch), para exercitar o responsivo.css;
//  - o `entrar` (POST da tela de entrada) só é respondido quando o teste devolve a resposta em `escritaSimulada`.
const puppeteer = require('puppeteer-core');
const { crachaDeTeste } = require('../auditoria_layout/cracha_teste.cjs');   // a conta de teste ZZTESTE e o crachá real (a senha fica fora do repositório)
const { vaiAoBancoOuParaFora } = require('../comum/rede_de_teste.cjs');     // 26/11/2026 (B5 do plano de migração): a trava de gravação olha também o caminho do banco

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.BASE || 'http://localhost:5199/ACN/';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, accept, accept-profile, content-profile, prefer, range, x-supabase-api-version',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  'Access-Control-Expose-Headers': 'content-range',   // 11/12/2026: a contagem (count: 'exact') vem neste cabeçalho
};
const ID_ZZTESTE = '00000000-0000-0000-0000-000000000000';
const USUARIO_ADMIN = { id: ID_ZZTESTE, nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Admin' };

let crachaReal = null;
const comCracha = (r) => { const h = { ...r.headers() }; if (crachaReal && /FAKE/.test(h.authorization || '')) { h.authorization = 'Bearer ' + crachaReal; return { headers: h }; } return {}; };

async function abrir({ largura = 1500, altura = 900, toque = false, usuario = USUARIO_ADMIN, injetar = true, simular = () => null, escritaSimulada = () => null, preflightLocal = null, visaoDoPcp = 'tabela', visaoDaProducao = 'tabela', visaoDaGarantia = 'tabela', visaoDoSac = 'quadro', visaoDoSetor = 'tabela', visaoDoCompras = 'tabela', visaoDasAbasDoCompras = 'tabela', visaoDoAlmox = 'tabela', visaoDoEstoque = 'tabela', visaoDasRetiradas = 'tabela', visaoDaLogistica = 'tabela', visaoDasVistorias = 'tabela', visaoDasLicitacoes = 'tabela', visaoDosContratos = 'tabela', visaoDosCadastros = 'tabela' } = {}) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: largura, height: altura, isMobile: toque, hasTouch: toque, deviceScaleFactor: toque ? 2 : 1 });
  const sessao = await crachaDeTeste();
  crachaReal = sessao.access_token;
  if (injetar) {
    await page.evaluateOnNewDocument(v => { if (!localStorage.getItem('acn-sac-visao-v3')) localStorage.setItem('acn-sac-visao-v3', v); }, visaoDoSac);   // etapa 23: o SAC lembra Quadro, Lista ou Tabela por navegador
    await page.evaluateOnNewDocument(v => { if (!localStorage.getItem('acn_garantia_visao')) localStorage.setItem('acn_garantia_visao', v); }, visaoDaGarantia);   // etapa 23: a Garantia abre na Lista; os testes de antes conferem a Tabela
    await page.evaluateOnNewDocument((s, u, visao, daProducao, doSetor, doAlmox, doEstoque, doCompras, dasAbasDoCompras, dasRetiradas, daLogistica, dasVistorias, dasLicitacoes, dosContratos, dosCadastros) => {
      localStorage.setItem('acn_sessao_banco', JSON.stringify({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at }));
      localStorage.setItem('user', JSON.stringify(u));
      // visual novo (etapa 3, 25/12/2026): o PCP abre em Lista; estes testes conferem a Tabela, que a tela lembra por navegador (`visaoDoPcp: 'lista'` testa a lista)
      if (!localStorage.getItem('acn_pcp_visao')) localStorage.setItem('acn_pcp_visao', visao);
      if (!localStorage.getItem('acn_producao_visao')) localStorage.setItem('acn_producao_visao', daProducao);   // etapa 5: a Adaptação abre no Quadro
      if (!localStorage.getItem('acn_setor_visao')) localStorage.setItem('acn_setor_visao', doSetor);   // etapa 7: Serralheria, Chicotes e Laboratório abrem na Lista
      for (const c of ['acn_almox_visao', 'acn_telecom_separacao_visao']) if (!localStorage.getItem(c)) localStorage.setItem(c, doAlmox);   // etapa 4: a fila do Almoxarifado e do Telecom abre na Lista
      if (!localStorage.getItem('acn_estoque_visao')) localStorage.setItem('acn_estoque_visao', doEstoque);   // etapa 4: a aba Estoque também
      if (!localStorage.getItem('acn:compras-visao')) localStorage.setItem('acn:compras-visao', doCompras);   // etapa 10: o Compras abre no Quadro
      for (const c of ['acn:compras-fornecedores', 'acn:compras-estoque']) if (!localStorage.getItem(c)) localStorage.setItem(c, dasAbasDoCompras);   // etapa 10: estas duas abas abrem na Lista
      if (!localStorage.getItem('acn_retiradas_visao')) localStorage.setItem('acn_retiradas_visao', dasRetiradas);   // etapa 12: as Retiradas da Logística abrem na Lista
      for (const c of ['acn_recebimento_visao', 'acn_logistica_historico']) if (!localStorage.getItem(c)) localStorage.setItem(c, daLogistica);   // etapa 12: o recebimento e o histórico abrem na Lista
      for (const c of ['acn:cotacoes-visao', 'acn:minhas_solicitacoes-solicitacoes-visao', 'acn:ajustes-visao', 'acn:financeiro-contas_a_pagar-visao', 'acn:financeiro-contas_a_receber-visao', 'acn:financeiro-fluxo_de_caixa-visao', 'acn:financeiro-custoop-visao', 'acn:financeiro-conciliacao-visao', 'acn:financeiro-pendencias-visao', 'acn:clientes-visao', 'acn:marketing-pedidos-visao', 'acn:cadastro_itens-visao', 'acn:cadastro_produtos-visao', 'acn:fiscal-faturamento-visao', 'acn:fiscal-arquivo-visao', 'acn:fiscal-veiculos-visao', 'acn:fiscal-cadastros-visao', 'acn:fiscal-conferidor-visao', 'acn:fiscal-estoque_empresa-visao', 'acn:fiscal-entrada-visao', 'acn:compras-entrada-visao', 'acn:financeiro-centros-visao', 'acn:financeiro-cartoes-visao', 'acn:financeiro-mercado_livre-visao', 'acn:compras-mercado_livre-visao', 'acn:financeiro-entrada-visao', 'acn:financeiro-veiculos-visao']) if (!localStorage.getItem(c)) localStorage.setItem(c, dosCadastros);   // etapas 17 e 19: Cotações, Clientes, os pedidos do Marketing, o Cadastro de itens e Produtos abrem na Lista
      if (!localStorage.getItem('acn_vistorias_visao')) localStorage.setItem('acn_vistorias_visao', dasVistorias); if (!localStorage.getItem('acn_licitacoes_visao')) localStorage.setItem('acn_licitacoes_visao', dasLicitacoes); if (!localStorage.getItem('acn_contratos_visao')) localStorage.setItem('acn_contratos_visao', dosContratos); /* etapa 16: Licitações abre na Lista */   // etapa 13: as Vistorias de pátio abrem na Lista
    }, sessao, usuario, visaoDoPcp, visaoDaProducao, visaoDoSetor, visaoDoAlmox, visaoDoEstoque, visaoDoCompras, visaoDasAbasDoCompras, visaoDasRetiradas, visaoDaLogistica, visaoDasVistorias, visaoDasLicitacoes, visaoDosContratos, visaoDosCadastros);
  }
  // O sistema troca window.alert por um aviso no canto da tela (main.tsx), então o evento "dialog" do navegador nunca vê os avisos. Este ouvinte fica ANTES do sistema:
  // guarda cada texto em sessionStorage (sobrevive ao F5) e repassa para a função que estiver valendo.
  await page.evaluateOnNewDocument(() => {
    const guardar = (t) => { try { const a = JSON.parse(sessionStorage.getItem('__alertas') || '[]'); a.push(String(t)); sessionStorage.setItem('__alertas', JSON.stringify(a)); } catch (e) {} };
    let atual = window.alert;
    Object.defineProperty(window, 'alert', { configurable: true, get() { return (t) => { guardar(t); return atual.call(window, t); }; }, set(v) { atual = v; } });
  });
  const gravacoes = [];   // o que SERIA gravado (nada chega ao banco)
  const alertas = [];     // alert() nativos
  const consoleErros = [];
  const falhasDePagina = [];
  page.on('dialog', async d => { alertas.push(d.message()); await d.accept(); });
  page.on('console', m => { if (m.type() === 'error') consoleErros.push(m.text()); });
  page.on('pageerror', e => falhasDePagina.push(String(e && e.message || e)));
  await page.setRequestInterception(true);
  // 14/12/2026: SEM_BANCO=1 = a leitura que o teste não inventou volta vazia, sem ir ao banco (os testes em horário de uso somavam milhares de pedidos ao banco da fábrica).
  // Só serve para o teste que inventa tudo o que confere; o que depende de dado real continua sem a variável. A gravação é bloqueada do mesmo jeito.
  const semBanco = !!process.env.SEM_BANCO;
  page.on('request', r => {
    const url = decodeURIComponent(r.url().replace(/\+/g, ' '));
    const metodo = r.method();
    const externo = vaiAoBancoOuParaFora(r.url());   // vai ao banco (em qualquer endereço) ou sai do computador
    const responder = (x) => r.respond({ status: x.status || 200, headers: { ...CORS, ...(x.headers || {}), 'content-type': x.tipo || 'application/json' }, body: x.bruto || JSON.stringify(x.body) });   // `bruto` + `tipo`: para simular um arquivo (foto de um anexo)
    // 23/12/2026: `preflightLocal` (uma expressão) responde aqui a pergunta prévia do navegador (OPTIONS) das funções de servidor que o teste SIMULA e que talvez ainda não existam no servidor:
    // sem isto o servidor recusa a pergunta, o navegador barra o pedido e a tela só vê "falha ao enviar" (o teste do emissor de notas, F1, chama uma função que ainda não foi publicada).
    if (preflightLocal && externo && metodo === 'OPTIONS' && preflightLocal.test(url)) return r.respond({ status: 204, headers: CORS, body: '' });
    const seguirParaOBanco = () => {
      // a pergunta prévia do navegador (OPTIONS) não toca o banco e vai para o servidor: respondida aqui, faltariam cabeçalhos e o envio de arquivo seria barrado
      if (!semBanco || !externo || metodo === 'OPTIONS' || !/\/(rest|storage)\/v1\//.test(url)) return r.continue(comCracha(r));
      if (metodo === 'HEAD') return r.respond({ status: 200, headers: { ...CORS, 'content-range': '*/0', 'content-type': 'application/json' }, body: '' });
      return responder({ body: /pgrst\.object/.test(String(r.headers().accept || '')) ? null : [] });
    };
    // Fila leve do Almoxarifado (6.1, 14/12/2026): sem simulação responde vazio (nulo), e a tela lê a fila inteira como antes (os testes que inventam as OPs seguem valendo)
    if (externo && metodo === 'POST' && /\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return responder(simular(url, r) || { body: null });
    // Sobra de OP (5.11, 16/12/2026): só lê; sem simulação responde "nenhuma" (um [] genérico viraria faixa de erro na aba A conferir de todo teste). `estoque_sobra_decidir` NÃO está aqui: é gravação.
    if (externo && metodo === 'POST' && /\/rest\/v1\/rpc\/estoque_sobras_de_op/.test(url)) return responder(simular(url, r) || { body: { ok: true, ops: [] } });
    // A marca de alteração não vista só lê; o teste que a inventa recebe a resposta dele, os outros seguem como antes (visual novo, etapa 10, 25/12/2026)
    if (externo && metodo === 'POST' && /\/rest\/v1\/rpc\/entidades_com_alteracao_nao_vista/.test(url)) { const x = simular(url, r); if (x && typeof x.then !== 'function') return responder(x); }
    // Seis itens (25/12/2026): `financeiro_fornecedores_das_notas` e `fiscal_cte_fretes_ler` só LÊEM; `financeiro_centro_do_fornecedor_gravar` e `fiscal_cte_frete_gravar` NÃO estão aqui: são gravação.
    // Fase 5, parte 4 (26/11/2026): as datas do Calendário podem ser simuladas (a leitura é POST e nunca passava pela simulação)
    // L3a (30/11/2026): o mesmo vale para as duas leituras da ata ou do contrato (itens e empenhos de uma ata; o resumo de saldo da lista): são POST, só leem, e os testes as simulam
    // (as tabelas são novas e estão vazias no banco). Sem simulação elas seguem para o banco, como as outras leituras por função, e nunca contam como gravação.
    // Roteiro de montagem (R2, 27/12/2026): `roteiro_marcas_da_op` só LÊ; `roteiro_marcar` e `roteiro_gravar` NÃO estão aqui de propósito: são gravação.
    // E7 (09/12/2026): `compras_conferencia`, `compras_notas_candidatas` e `compras_tolerancia_ler` só LEEM; `compras_nota_ligar`, `compras_notas_ligar_sozinhas` e `compras_tolerancia_gravar` NÃO estão aqui de propósito: são gravação.
    // Contas a pagar (P1, 10/12/2026): `financeiro_titulos_ler` só LÊ; `financeiro_titulo_gravar` e `financeiro_titulos_refazer` NÃO estão aqui de propósito: são gravação.
    // P2 (10/12/2026): `financeiro_alcada_ler` (a alçada da aprovação) também só LÊ; `financeiro_titulos_aprovar` e `financeiro_alcada_gravar` NÃO estão aqui de propósito: são gravação.
    // P3a (10/12/2026): `financeiro_previsoes_ler` (a previsão pelos pedidos sem nota) também só LÊ; `financeiro_previsao_dispensar` NÃO está aqui de propósito: é gravação.
    // Contas a pagar P5 (24/12/2026): `financeiro_notas_servico_ler` (a fila das notas de serviço) só LÊ; `financeiro_nota_servico_gravar` NÃO está aqui de propósito: é gravação.
    // P4 (11/12/2026): `viagem_titulos_da_verba` (o título da verba na janela da viagem) também só LÊ; o título nasce sozinho no banco ao liberar a verba.
    // P3b (11/12/2026): `financeiro_contas_fixas_ler` (as contas fixas) e `centro_custo_contas_a_pagar` (o comprometido do painel do centro) também só LEEM; `financeiro_titulo_avulso_gravar` e `financeiro_conta_fixa_gravar` NÃO estão aqui de propósito: são gravação.
    // Contas a receber (R1, 24/12/2026) e borderô (R3): `financeiro_receber_ler` e `financeiro_bordero_ler` só LÊEM; `financeiro_receber_gravar` e `financeiro_receber_refazer` NÃO estão aqui de propósito: são gravação.
    // Fluxo de caixa (R4, 24/12/2026): `financeiro_fluxo_ler` só LÊ; `financeiro_fluxo_gravar` (saldo e prazo) NÃO está aqui de propósito: é gravação.
    // Locação de rádios (L1, 26/12/2026): `locacao_ler` só LÊ; `locacao_radio_gravar`, `locacao_contrato_gravar` e `locacao_movimento_gravar` NÃO estão aqui de propósito: são gravação.
    // Formação de preços por setor (onda 6e, 25/12/2026): as quatro `formacao_*` da lista só LEEM (sem preço); `formacao_renomear_categoria` NÃO está aqui de propósito: é gravação.
    // Veículos (16/12/2026): `fiscal_veiculos_ler` só LÊ; `fiscal_veiculo_registrar` e `fiscal_veiculo_cancelar` NÃO estão aqui de propósito: são gravação.
    // Saída conjunta (11/12/2026): `op_saidas_conjuntas_ler` e `op_saida_conjunta_candidatas` só LEEM; `op_saida_conjunta_criar`, `_incluir`, `_tirar`, `_desfazer`, `_embalada` e `_registrar` NÃO estão aqui de propósito: são gravação.
    // L5 (01/12/2026): `licitacao_alertas_config_ler` (os dias dos avisos das atas e dos contratos, no cartão do fim da aba Contratos e Atas) também só LÊ; a gravação (`..._gravar`) NÃO está aqui de propósito: é gravação.
    if (externo && metodo === 'POST' && /\/rest\/v1\/rpc\/(roteiro_marcas_da_op|desde_quando_na_etapa|ponto_meu_rh_id|inicio_aniversariantes_do_mes|inicio_aniversariantes_cobertura|calendario_eventos|viagem_titulos_da_verba|licitacao_instrumento_detalhe|financeiro_fornecedores_das_notas|fiscal_cte_fretes_ler|fiscal_custo_das_entradas|licitacao_instrumentos_saldos|licitacao_alertas_config_ler|fiscal_entradas_cfops|fiscal_produtos_das_notas|fiscal_custo_das_entradas|fiscal_custo_aplicacoes_do_item|fiscal_item_em_ops_com_nota|compras_conferencia|compras_notas_candidatas|compras_tolerancia_ler|financeiro_titulos_ler|financeiro_alcada_ler|financeiro_previsoes_ler|financeiro_notas_servico_ler|financeiro_receber_ler|financeiro_bordero_ler|financeiro_fluxo_ler|financeiro_folha_prevista|financeiro_contas_fixas_ler|centro_custo_contas_a_pagar|op_saidas_conjuntas_ler|op_saida_conjunta_candidatas|fiscal_veiculos_ler|ml_ler|ml_notas_candidatas|pessoa_id_por_texto|pessoa_nome|formacao_itens_da_venda|formacao_fichas|formacao_buscar|formacao_que_usam_kit|locacao_ler|locacao_radio_historico|locacao_financeiro_ler)(\?|$)/.test(url)) {
      const resp = simular(url, r);
      if (resp && typeof resp.then === 'function') return resp.then(x => (x ? responder(x) : seguirParaOBanco()));
      if (resp) return responder(resp);
    }
    // leituras do banco que só LEEM (funções): passam para o banco real
    if (externo && metodo === 'POST' && /\/rest\/v1\/rpc\/(entidades_com_alteracao_nao_vista|viagem_titulos_da_verba|desde_quando_na_etapa|financeiro_fornecedores_das_notas|fiscal_cte_fretes_ler|fiscal_custo_das_entradas|calendario_eventos|inicio_aniversariantes_do_mes|inicio_aniversariantes_cobertura|ponto_meu_rh_id|licitacao_instrumento_detalhe|licitacao_instrumentos_saldos|licitacao_alertas_config_ler|fiscal_entradas_cfops|fiscal_produtos_das_notas|fiscal_custo_das_entradas|fiscal_custo_aplicacoes_do_item|fiscal_item_em_ops_com_nota|compras_conferencia|compras_notas_candidatas|compras_tolerancia_ler|financeiro_titulos_ler|financeiro_alcada_ler|financeiro_previsoes_ler|financeiro_notas_servico_ler|financeiro_receber_ler|financeiro_bordero_ler|financeiro_fluxo_ler|financeiro_folha_prevista|financeiro_contas_fixas_ler|centro_custo_contas_a_pagar|op_saidas_conjuntas_ler|op_saida_conjunta_candidatas|fiscal_veiculos_ler|ml_ler|ml_notas_candidatas|pessoa_id_por_texto|pessoa_nome|formacao_itens_da_venda|formacao_fichas|formacao_buscar|formacao_que_usam_kit|locacao_ler|locacao_radio_historico|locacao_financeiro_ler)/.test(url)) {
      return seguirParaOBanco();
    }
    if (externo && !['GET', 'HEAD', 'OPTIONS'].includes(metodo)) {
      gravacoes.push({ metodo, url, corpo: r.postData() });
      const resp = escritaSimulada(url, metodo, r.postData(), r.headers());
      if (resp && typeof resp.then === 'function') return resp.then(x => (x ? responder(x) : r.abort('failed')));
      return resp ? responder(resp) : r.abort('failed');
    }
    // 11/12/2026: a contagem (count: 'exact', head: true) é um HEAD; só é simulada quando a simulação devolve o cabeçalho dela (os outros testes seguem indo ao banco)
    if (metodo === 'HEAD' && externo) {
      const resp = simular(url, r);
      if (resp && typeof resp.then !== 'function' && resp.headers) return r.respond({ status: resp.status || 200, headers: { ...CORS, ...resp.headers, 'content-type': 'application/json' }, body: '' });
    }
    if (metodo === 'GET' && externo) {
      const resp = simular(url, r);
      if (resp && typeof resp.then === 'function') return resp.then(x => (x ? responder(x) : seguirParaOBanco()));
      if (resp) return responder(resp);
    }
    return seguirParaOBanco();
  });
  return { browser, page, gravacoes, alertas, consoleErros, falhasDePagina, sessao };
}

const espera = (ms) => new Promise(r => setTimeout(r, ms));

/** Os avisos (alert) que o sistema mostrou desde o último "limparAlertas" (valem também depois de um F5). */
const lerAlertas = (page) => page.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('__alertas') || '[]'); } catch (e) { return []; } });
const limparAlertas = (page) => page.evaluate(() => { try { sessionStorage.removeItem('__alertas'); } catch (e) {} });

/** Espera o sistema montar (cabeçalho com o botão do usuário) ou a tela de entrada. */
async function esperarSistema(page, { entrada = false, ms = 30000 } = {}) {
  if (entrada) await page.waitForSelector('.acn-login', { timeout: ms });
  else await page.waitForSelector('.acn-user-btn', { timeout: ms });
}

/** O estado que a pessoa vê agora: endereço, título da aba, aviso de endereço e a primeira linha do conteúdo. */
async function estado(page) {
  return page.evaluate(() => {
    const aviso = document.querySelector('.acn-endereco-aviso');
    const main = document.querySelector('.acn-main') || document.querySelector('main') || document.body;
    return {
      hash: window.location.hash,
      url: window.location.href,
      titulo: document.title,
      historico: window.history.length,
      marca: window.history.state && window.history.state.acn === 1,
      aviso: aviso ? aviso.innerText.replace(/\s+/g, ' ').trim() : null,
      avisoTipo: aviso ? (aviso.querySelector('.acn-faixa-erro, [class*="erro"]') ? 'erro' : 'info') : null,
      botaoDoAviso: aviso && aviso.querySelector('button') ? aviso.querySelector('button').innerText.trim() : null,
      texto: (main.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 240),
      larguraRolavel: document.documentElement.scrollWidth,
      larguraJanela: window.innerWidth,
    };
  });
}

/** Clica num item do menu lateral pelo texto (a gaveta pode estar escondida: clica por script, como o resto do projeto). */
async function clicarNoMenu(page, texto) {
  const ok = await page.evaluate((t) => {
    const itens = [...document.querySelectorAll('.sidebar-item')];
    const el = itens.find(i => { const r = i.querySelector('.sidebar-rotulo'); return r && r.textContent.trim() === t; });
    if (!el) return false;
    el.click(); return true;
  }, texto);
  if (!ok) throw new Error('item do menu não achado: ' + texto);
}

// 5.13: na janela de receber, a linha sem item do cadastro é respondida como "Não é de estoque" antes de confirmar
const responderEntradaNoEstoque = async (page) => { await page.evaluate(() => [...document.querySelectorAll('.modal-box .acn-rec-est')].filter(b => b.querySelector('input[placeholder="Qual item do cadastro é este?"]')).forEach(b => [...b.querySelectorAll('button')].find(x => x.innerText.trim() === 'Não é de estoque')?.click())); await espera(300); };

module.exports = { responderEntradaNoEstoque, abrir, espera, esperarSistema, estado, clicarNoMenu, lerAlertas, limparAlertas, BASE, CORS, ID_ZZTESTE, USUARIO_ADMIN };
