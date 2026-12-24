// Teste de NAVEGADOR da tela "Emissão de teste" (Fiscal › Cadastros fiscais › Emissão de teste; fatia F3, 23/12/2026). TODA gravação é abortada ou respondida pelo próprio teste (padrão do projeto):
// só se confere o que SERIA gravado. Empresas, emissões e corpos são INVENTADOS (as tabelas novas estão vazias no banco). Rode com SEM_BANCO=1.
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';

const agora = Date.now();
const iso = (minAtras) => new Date(agora - minAtras * 60000).toISOString();
const emissao = (id, situacao, extra = {}) => ({ id, empresa: 'ACN', ref: 'ACN-' + id.padEnd(32, '0'), descricao: null, situacao, numero: null, serie: null, chave: null, protocolo: null, mensagem: null, codigo_status: null, xml_caminho: null, danfe_caminho: null, tentativas_envio: 1, tentativas_consulta: 0, pedida_em: iso(30), enviada_em: iso(29), concluida_em: null, ...extra });
const EMISSOES = [
  emissao('e1', 'autorizada', { descricao: 'teste da conexão', numero: '1234', serie: '1', chave: '4'.repeat(44), protocolo: '999888', codigo_status: '100', mensagem: 'Autorizado o uso da NF-e', xml_caminho: '/arquivos/e1.xml', danfe_caminho: '/arquivos/e1.pdf', pedida_em: iso(60), concluida_em: iso(58) }),
  emissao('e2', 'rejeitada', { descricao: 'sem natureza', mensagem: 'Requisição inválida · natureza_operacao: campo obrigatório', codigo_status: 'http_422', enviada_em: null, pedida_em: iso(45), concluida_em: iso(45) }),
  emissao('e3', 'processando', { pedida_em: iso(5) }),
  emissao('e4', 'pedida', { pedida_em: iso(1), enviada_em: null, tentativas_envio: 0 }),
];
const EMPRESA_ACN = { empresa: 'ACN', emissao_teste: true, atualizado_em: '2026-12-23T10:00:00+00:00' };
const EMPRESA_DETECH = { empresa: 'DETECH', emissao_teste: false, atualizado_em: '2026-12-23T10:00:00+00:00' };

let empresas = [EMPRESA_ACN, EMPRESA_DETECH];
let emissoes = EMISSOES;
let modoLeitura = 'ok';        // 'ok' | 'erro'
let modoValores = 'ok';        // 'ok' | 'sem'
let respostaDaFuncao = { status: 200, body: { ok: true, parcial: false, erro: null, resumo: 'Emissão de teste: 1 enviada(s).' } };
let modoPedir = 'ok';          // 'ok' | 'limite'
const CORPO = { natureza_operacao: 'VENDA TESTE', items: [{ numero_item: 1, descricao: 'ITEM INVENTADO' }] };

const simular = (url) => {
  const certo = (body) => ({ status: 200, body });
  const boom = { status: 500, body: { message: 'boom', code: 'XX000' } };
  if (/\/rest\/v1\/emissor_empresas\?/.test(url)) return modoLeitura === 'erro' ? boom : certo(empresas);
  if (/\/rest\/v1\/fiscal_emissoes_valores\?/.test(url)) return modoValores === 'sem' ? certo([]) : certo([{ payload: CORPO, resposta: { status: 'autorizado', numero: '1234' } }]);
  if (/\/rest\/v1\/fiscal_emissoes\?/.test(url)) return modoLeitura === 'erro' ? boom : certo(emissoes);
  return null;
};
const gravar = (url) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/fiscal_emissao_pedir/.test(url)) return modoPedir === 'limite' ? { status: 400, body: { message: 'FX006: Já há 20 emissões desta empresa esperando o emissor. Espere terminarem.', code: 'P0001' } } : { status: 200, body: { id: 'novo', ref: 'ACN-novo00000000000000000000000000', situacao: 'pedida' } };
  if (/rpc\/emissor_empresa_gravar/.test(url)) return { status: 200, body: EMPRESA_DETECH };
  if (/rpc\/fiscal_emissao_encerrar/.test(url)) return { status: 200, body: { mudou: true, situacao: 'erro' } };
  if (/functions\/v1\/emissor-emitir/.test(url)) return respostaDaFuncao;
  return null;
};

const texto = (page) => page.evaluate(() => (document.querySelector('[data-teste="emissao-de-teste"]')?.innerText || '').replace(/\s+/g, ' ').trim());
const dialogo = (page) => page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].map(d => d.innerText.replace(/\s+/g, ' ').trim()).join(' || '));
const clicar = (page, rotulo, dentro = '[data-teste="emissao-de-teste"]') => page.evaluate((r, d) => { const raiz = document.querySelector(d) || document; const b = [...raiz.querySelectorAll('button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) b.click(); return !!b && !b.disabled; }, rotulo, dentro);
const clicarNaJanela = (page, rotulo) => page.evaluate((r) => { const bs = [...document.querySelectorAll('.modal-box button')]; const b = bs.find(x => (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) b.click(); return !!b && !b.disabled; }, rotulo);
const preencher = (page, seletor, valor) => page.evaluate((s, v) => { const el = document.querySelector(s); const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : (el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype); Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, seletor, valor);
const responderPergunta = async (page, aceitar) => { await page.waitForSelector('.acn-confirm-ok, .acn-dialogo button', { timeout: 5000 }).catch(() => {}); return page.evaluate((a) => { const bs = [...document.querySelectorAll('.acn-dialogo button, .acn-confirm button')]; const b = bs.find(x => a ? /^(ok|sim(, continuar)?|confirmar|continuar)$/i.test(x.innerText.trim()) : /^(cancelar|não|nao)$/i.test(x.innerText.trim())); if (b) b.click(); return !!b; }, aceitar); };
const digitarNaJanela = async (page, texto) => { await page.waitForSelector('.acn-dialogo-campo', { timeout: 5000 }); await page.focus('.acn-dialogo-campo'); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (texto) await page.type('.acn-dialogo-campo', texto); await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo-btn')].find(x => (x.innerText || '').trim() === 'Confirmar'); b && b.click(); }); };
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };
const gravacoesDe = (gravacoes, padrao, desde = 0) => gravacoes.slice(desde).filter(g => padrao.test(g.url));

const abrirTela = async (page) => {
  await page.goto(BASE + '#/fiscal/cadastros/emissao', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForSelector('[data-teste="emissao-de-teste"]', { timeout: 30000 });
  await page.waitForFunction(() => !/Lendo as emissões/.test(document.querySelector('[data-teste="emissao-de-teste"]')?.innerText || ''), { timeout: 20000 });
  await espera(400);
};
const opcoes = (extra = {}) => ({ simular: (url) => simular(url), escritaSimulada: (url) => gravar(url), preflightLocal: /\/functions\/v1\/emissor-emitir/, ...extra });

(async () => {
  const ctx = await abrir(opcoes());
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  const novas = (desde = 0) => gravacoes.slice(desde).filter(g => !/rpc\/ver_como_encerrar/.test(g.url));
  const seus = () => novas(0);
  try {
    // ═══ G1: a tela e a lista ═══
    await abrirTela(page);
    let t = await texto(page);
    confere('G1: a tela abre no endereço #/fiscal/cadastros/emissao, com o título e o aviso de TESTE', /Emissão de teste/.test(t) && /só se emite em TESTE/.test(t) && /não vale como nota fiscal|nenhuma nota gerada aqui vale como nota fiscal/i.test(t), t.slice(0, 400));
    confere('G1: a frase do topo conta o que espera, o que deu certo e o que tem problema', /2 esperando o emissor · 1 autorizada\(s\) em teste · 1 com problema/.test(t), t.slice(0, 500));
    confere('G1: as duas empresas aparecem, a ACN ligada e a DETECH desligada', /ACN Ligada/.test(t) && /DETECH Desligada/.test(t), t.slice(0, 600));
    const linhas = await page.evaluate(() => [...document.querySelectorAll('[data-teste="linha-da-emissao"]')].map(l => l.innerText.replace(/\s+/g, ' ')));
    confere('G1: quatro emissões, a mais nova primeiro', linhas.length === 4 && /Na fila para enviar/.test(linhas[0]) && /Processando no emissor/.test(linhas[1]) && /Rejeitada/.test(linhas[2]) && /Autorizada \(teste\)/.test(linhas[3]), JSON.stringify(linhas));
    confere('G1: a rejeitada mostra o motivo do emissor e a autorizada o número', /natureza_operacao: campo obrigatório/.test(linhas[2]) && /1234 \/ 1/.test(linhas[3]), JSON.stringify(linhas));
    confere('G1: a faixa vermelha avisa da emissão com problema', /1 emissão\(ões\) de teste com problema/.test(t));
    confere('G1: quem é Admin vê "Nova emissão de teste" e "Atualizar agora"', /Nova emissão de teste/.test(t) && /Atualizar agora/.test(t));
    confere('G1: só olhar não grava nada', seus().length === 0, JSON.stringify(seus().map(g => g.url)));
    confere('G1: sem rolagem lateral', await semRolagemLateral(page));
    await foto(page, 'g1-lista');

    // ═══ G2: os detalhes (com "Ver valores") ═══
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="linha-da-emissao"]')][3].querySelector('button'); b.click(); });
    await page.waitForSelector('[data-teste="corpo-enviado"]', { timeout: 8000 });
    let d = await dialogo(page);
    confere('G2: a janela mostra a referência, o protocolo, a chave e os caminhos no emissor', /Referência/i.test(d) && /999888/.test(d) && /4{44}/.test(d) && /\/arquivos\/e1\.xml/.test(d), d.slice(0, 600));
    confere('G2: mostra o corpo enviado e a resposta do emissor', await page.evaluate(() => /natureza_operacao/.test(document.querySelector('[data-teste="corpo-enviado"]').innerText)) && /autorizado/.test(d), d.slice(0, 900));
    await foto(page, 'g2-detalhe');
    await clicarNaJanela(page, 'Fechar'); await espera(300);
    modoValores = 'sem';
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="linha-da-emissao"]')][3].querySelector('button'); b.click(); });
    await espera(900);
    d = await dialogo(page);
    confere('G2: sem "Ver valores" o corpo não aparece e a janela diz por quê', !/natureza_operacao/.test(d) && /só aparecem para quem tem/.test(d), d.slice(0, 700));
    await clicarNaJanela(page, 'Fechar'); await espera(300);
    modoValores = 'ok';

    // ═══ G3: nova emissão — as recusas antes de enviar ═══
    let antes = gravacoes.length;
    await clicar(page, 'Nova emissão de teste'); await page.waitForSelector('#emis-corpo', { timeout: 8000 });
    d = await dialogo(page);
    confere('G3: a janela diz que é teste e que nenhum campo é trocado; com uma empresa ligada ela já vem escolhida', /ambiente de TESTE/i.test(d) && /não acrescenta, tira nem troca nenhum campo/.test(d) && await page.evaluate(() => document.querySelector('#emis-empresa').value === 'ACN'));
    confere('G3: só a empresa ligada aparece na lista', await page.evaluate(() => [...document.querySelectorAll('#emis-empresa option')].map(o => o.value).join(',') === ',ACN'));
    await clicarNaJanela(page, 'Enviar ao emissor'); await espera(400);
    d = await dialogo(page);
    confere('G3: corpo vazio é recusado com a frase', /Cole o corpo da nota/.test(d));
    await preencher(page, '#emis-corpo', '{ torto');
    await clicarNaJanela(page, 'Enviar ao emissor'); await espera(400);
    confere('G3: texto que não é JSON é recusado', /não é um JSON válido/.test(await dialogo(page)));
    await preencher(page, '#emis-corpo', '[1,2]');
    await clicarNaJanela(page, 'Enviar ao emissor'); await espera(400);
    confere('G3: lista no lugar de objeto é recusada', /precisa ser um objeto JSON/.test(await dialogo(page)));
    confere('G3: nada foi gravado nas recusas', novas(antes).length === 0, JSON.stringify(novas(antes).map(g => g.url)));

    // ═══ G4: nova emissão — enviar de verdade (gravações simuladas) ═══
    await preencher(page, '#emis-descricao', 'teste da tela');
    await preencher(page, '#emis-corpo', JSON.stringify(CORPO));
    await clicarNaJanela(page, 'Enviar ao emissor'); await espera(300);
    await responderPergunta(page, false); await espera(500);
    confere('G4: dizer "Cancelar" na pergunta não grava nada', novas(antes).length === 0, JSON.stringify(novas(antes).map(g => g.url)));
    await clicarNaJanela(page, 'Enviar ao emissor'); await espera(300);
    await responderPergunta(page, true); await espera(1800);
    const pedidos = gravacoesDe(gravacoes, /rpc\/fiscal_emissao_pedir/, antes);
    const corpoPedido = pedidos[0] ? JSON.parse(pedidos[0].corpo) : null;
    confere('G4: pede UMA emissão, com a empresa, a descrição e o corpo exatamente como colado', pedidos.length === 1 && corpoPedido?.p?.empresa === 'ACN' && corpoPedido.p.descricao === 'teste da tela' && JSON.stringify(corpoPedido.p.payload) === JSON.stringify(CORPO), JSON.stringify(pedidos.map(g => g.corpo)));
    const rodadas = gravacoesDe(gravacoes, /functions\/v1\/emissor-emitir/, antes);
    confere('G4: depois de guardar, chama a função de envio com a ação "rodar"', rodadas.length === 1 && JSON.parse(rodadas[0].corpo).acao === 'rodar', JSON.stringify(rodadas.map(g => g.corpo)));
    confere('G4: não grava mais nada além desses dois pedidos', novas(antes).length === 2, JSON.stringify(novas(antes).map(g => g.url)));
    t = await texto(page);
    confere('G4: a janela fecha e a tela mostra o resumo da rodada', !(await page.$('#emis-corpo')) && /Emissão de teste: 1 enviada\(s\)\./.test(t), t.slice(0, 500));

    // ═══ G5: o pedido recusado pelo banco, e a função ainda não publicada ═══
    antes = gravacoes.length;
    modoPedir = 'limite';
    await clicar(page, 'Nova emissão de teste'); await page.waitForSelector('#emis-corpo', { timeout: 8000 });
    await preencher(page, '#emis-corpo', JSON.stringify(CORPO));
    await clicarNaJanela(page, 'Enviar ao emissor'); await espera(300); await responderPergunta(page, true); await espera(1200);
    d = await dialogo(page);
    confere('G5: o banco recusa (20 esperando): a janela fica aberta e mostra o motivo, sem o código', /Não foi possível pedir a emissão: Já há 20 emissões/.test(d) && !/FX006/.test(d), d.slice(0, 500));
    confere('G5: recusado pelo banco NÃO chama a função de envio', gravacoesDe(gravacoes, /functions\/v1\/emissor-emitir/, antes).length === 0);
    await clicarNaJanela(page, 'Cancelar'); await espera(300);
    modoPedir = 'ok';
    respostaDaFuncao = { status: 404, body: { code: 'NOT_FOUND', message: 'Requested function was not found' } };
    await clicar(page, 'Nova emissão de teste'); await page.waitForSelector('#emis-corpo', { timeout: 8000 });
    await preencher(page, '#emis-corpo', JSON.stringify(CORPO));
    await clicarNaJanela(page, 'Enviar ao emissor'); await espera(300); await responderPergunta(page, true); await espera(1800);
    t = await texto(page);
    confere('G5: com a função ainda não publicada o pedido fica guardado e a tela explica', /O pedido foi guardado e entra na fila de envio/.test(t) && /ainda não foi publicado/.test(t), t.slice(0, 600));
    respostaDaFuncao = { status: 200, body: { ok: true, parcial: false, erro: null, resumo: 'Emissão de teste: 1 enviada(s).' } };

    // ═══ G6: "Atualizar agora" com erro dentro da rodada, e ligar/desligar ═══
    antes = gravacoes.length;
    respostaDaFuncao = { status: 200, body: { ok: false, parcial: true, erro: 'O emissor recusou o token desta empresa (confira o token e o ambiente). (empresa ACN)', resumo: 'O emissor recusou o token desta empresa (confira o token e o ambiente). (empresa ACN)' } };
    await clicar(page, 'Atualizar agora'); await espera(1500);
    t = await texto(page);
    confere('G6: "Atualizar agora" com o token recusado mostra a falha em vermelho com o motivo', /Falha ao falar com o emissor: O emissor recusou o token/.test(t), t.slice(0, 500));
    respostaDaFuncao = { status: 200, body: { ok: true, parcial: false, erro: null, resumo: 'x' } };
    antes = gravacoes.length;
    await page.evaluate(() => { const tr = [...document.querySelectorAll('[data-teste="emissao-de-teste"] tbody tr')].find(x => x.querySelector('td strong')?.innerText === 'DETECH'); const b = tr && [...tr.querySelectorAll('button')].find(x => /Ligar/.test(x.innerText)); b && b.click(); });
    await espera(300); await responderPergunta(page, true); await espera(1500);
    const cfg = gravacoesDe(gravacoes, /rpc\/emissor_empresa_gravar/, antes);
    confere('G6: ligar a DETECH manda só a empresa, o carimbo lido e a chave emissao_teste', cfg.length === 1 && JSON.stringify(JSON.parse(cfg[0].corpo).p) === JSON.stringify({ empresa: 'DETECH', atualizado_em: EMPRESA_DETECH.atualizado_em, emissao_teste: true }), JSON.stringify(cfg.map(g => g.corpo)));

    // ═══ G6b: o Admin encerra a emissão que ficou esperando ═══
    antes = gravacoes.length;
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="linha-da-emissao"]')][1].querySelector('button'); b.click(); });   // a "processando"
    await page.waitForSelector('.modal-box', { timeout: 8000 }); await espera(500);
    confere('G6b: a emissão que espera tem o botão "Encerrar esta emissão"', await page.evaluate(() => [...document.querySelectorAll('.modal-box button')].some(b => /Encerrar esta emissão/.test(b.innerText))));
    await clicarNaJanela(page, 'Encerrar esta emissão'); await espera(300);
    await digitarNaJanela(page, 'x'); await espera(1500);
    const enc = gravacoesDe(gravacoes, /rpc\/fiscal_emissao_encerrar/, antes);
    confere('G6b: encerra UMA emissão, com a id e o motivo escrito', enc.length === 1 && JSON.parse(enc[0].corpo).p_id === 'e3' && JSON.parse(enc[0].corpo).p_motivo === 'x', JSON.stringify(enc.map(g => g.corpo)));
    t = await texto(page);
    confere('G6b: a tela diz que encerrou e fecha o detalhe', /Emissão encerrada\./.test(t) && !(await page.$('.modal-box')), t.slice(0, 400));
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="linha-da-emissao"]')][3].querySelector('button'); b.click(); });   // a autorizada
    await page.waitForSelector('.modal-box', { timeout: 8000 }); await espera(500);
    confere('G6b: a emissão que já terminou NÃO tem o botão de encerrar', await page.evaluate(() => ![...document.querySelectorAll('.modal-box button')].some(b => /Encerrar esta emissão/.test(b.innerText))));
    await clicarNaJanela(page, 'Fechar'); await espera(300);

    // ═══ G7: a leitura que falha não vira "nenhuma emissão" ═══
    modoLeitura = 'erro';
    await abrirTela(page);
    t = await texto(page);
    confere('G7: leitura recusada vira faixa vermelha, nunca "Nenhuma emissão de teste ainda"', /Não foi possível ler as emissões/.test(t) && !/Nenhuma emissão de teste ainda/.test(t), t.slice(0, 500));
    modoLeitura = 'ok';

    // ═══ G8: quem não é Admin só olha ═══
    const ctx2 = await abrir(opcoes({ usuario: { id: 'u-fiscal', nome: 'PESSOA INVENTADA', email: 'p@teste.local', perfil: 'Almoxarifado', abas_permitidas: ['fiscal'], ver_valores: false } }));
    try {
      await abrirTela(ctx2.page);
      const t2 = await texto(ctx2.page);
      confere('G8: sem ser Admin: vê a lista, mas não os botões de pedir, atualizar nem configurar', /Autorizada \(teste\)/.test(t2) && !/Nova emissão de teste/.test(t2) && !/Atualizar agora/.test(t2) && !/Configurar/.test(t2), t2.slice(0, 500));
      await ctx2.page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="linha-da-emissao"]')][1].querySelector('button'); b.click(); });
      await ctx2.page.waitForSelector('.modal-box', { timeout: 8000 }); await espera(500);
      confere('G8: sem ser Admin: o detalhe da emissão que espera não tem o botão de encerrar', await ctx2.page.evaluate(() => ![...document.querySelectorAll('.modal-box button')].some(b => /Encerrar esta emissão/.test(b.innerText))));
    } finally { await ctx2.browser.close(); }

    // ═══ G9: celular ═══
    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await abrirTela(page);
    confere('G9: no celular a tela cabe, sem rolagem lateral', await semRolagemLateral(page));
    await foto(page, 'g9-celular');

    confere('sem erros no console nem exceções na página', consoleErros.filter(e => !/Failed to load resource|net::ERR/.test(e)).length === 0 && falhasDePagina.length === 0, JSON.stringify({ consoleErros, falhasDePagina }).slice(0, 400));
  } catch (e) { falhas++; console.log('FALHOU  exceção no teste: ' + (e && e.stack || e)); }
  finally { await ctx.browser.close(); }
  console.log(`\n${ok} conferências ok, ${falhas} falha(s).`);
  process.exitCode = falhas ? 1 : 0;
})();
