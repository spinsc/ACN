// Teste no navegador do quadro de Fretes da Logística (02/12/2026): as colunas, os números do topo, o filtro de entrada e saída, a busca, a lista, as janelas de cada passo,
// o arrastar (que nunca grava sozinho), a conferência da etapa de antes em toda gravação, o cancelamento com motivo, a reprogramação, o frete novo e o celular.
// Método dos outros testes: conta ZZTESTE e TODA gravação bloqueada. Aqui as LEITURAS dos fretes também são simuladas (dados inventados, cobrindo cada coluna, entrada e saída),
// porque o banco real não tem frete em todas as situações; o resto do sistema (menus, avisos) lê o banco como sempre. Nenhum dado real é gravado.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_fretes_quadro.cjs
// (fora do horário de uso: cada rodada abre o sistema inteiro e lê o banco real; esta é curta)
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const SAIDA = path.join(__dirname, 'saida');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const dois = n => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const dia = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); return iso(d); };
const instante = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); return d.toISOString(); };
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const base = (n, extra) => ({
  id: uuid(n), direcao: 'outbound', status: 'Cotação', descricao: 'Frete ' + n, origem: 'Palhoça/SC', destino: 'São Paulo/SP', data_prevista: dia(10), data_coleta: null, data_entrega: null,
  transportadora: null, valor_frete: null, valor_nota: null, vencedora_id: null, justificativa_vencedora: null, numero_cte: null, codigo_rastreio: null, url_rastreio: null,
  canhoto_url: null, canhoto_nome: null, observacoes: null, grupo_envio_id: null, grupo_envio_obs: null, vinculo_tipo: null, vinculo_id: null, vinculo_desc: null,
  cep_origem: null, cep_destino: null, cnpj_cpf_pagador: null, cnpj_cpf_remetente: null, cnpj_cpf_destinatario: null, destino_endereco: null, destino_destinatario: null, destino_telefone: null,
  quantidade_volumes: 2, peso_total: 12.5, medida_altura: 30, medida_largura: 40, medida_comprimento: 50, pedido_compra_id: null,
  criado_em: instante(-3), criado_por: 'zzteste@teste.local', criado_por_nome: 'ZZTESTE', ...extra,
});
const FRETES = [
  base(1, { descricao: 'Kit sinalizador A1900', status: 'Cotação' }),                                                                                      // sem cotação
  base(2, { descricao: 'Compra de baterias', direcao: 'inbound', status: 'Cotação', data_prevista: dia(1), peso_total: null, origem: 'Curitiba/PR', destino: 'Palhoça/SC' }),   // prazo curto, sem peso, 2 cotações
  base(3, { descricao: 'Carga grande Y', status: 'Aguardando Aprovação', transportadora: 'Rápido XYZ', valor_frete: 6000, vencedora_id: uuid(902), justificativa_vencedora: 'Melhor prazo' }),
  base(4, { descricao: 'Frete parado na estrada', status: 'Em Trânsito', transportadora: 'Alfa Cargas', valor_frete: 1200, data_coleta: instante(-8), data_prevista: dia(-2), criado_em: instante(-12) }),   // sem entrega confirmada
  base(5, { descricao: 'Peças do fornecedor', direcao: 'inbound', status: 'Em Trânsito', transportadora: 'Beta Log', data_coleta: instante(0), data_prevista: dia(4), numero_cte: '35260812345678', origem: 'Joinville/SC', destino: 'Palhoça/SC' }),
  base(6, { descricao: 'Entrega concluída recente', status: 'Entregue', transportadora: 'Alfa Cargas', valor_frete: 800, data_coleta: instante(-6), data_entrega: instante(-3), data_prevista: dia(-5), canhoto_url: 'privado:x/canhoto.pdf', canhoto_nome: 'canhoto.pdf' }),
  base(7, { descricao: 'Entrega antiga', status: 'Entregue', transportadora: 'Beta Log', data_coleta: instante(-50), data_entrega: instante(-45), data_prevista: dia(-46), criado_em: instante(-55) }),
  base(8, { descricao: 'Frete cancelado', status: 'Cancelado', observacoes: 'Cancelado: cliente desistiu' }),
];
const VALORES = [{ frete_id: uuid(3), valor_frete: 6000, valor_nota: null }, { frete_id: uuid(4), valor_frete: 1200, valor_nota: null }, { frete_id: uuid(6), valor_frete: 800, valor_nota: null }];
const COTACOES = [
  { id: uuid(901), frete_id: uuid(2), transportadora_nome: 'Alfa Cargas', valor: null, condicao_pagamento: '30 dias', prazo_entrega: '3 dias úteis', anexo_url: null, anexo_nome: null, criado_em: instante(-1) },
  { id: uuid(902), frete_id: uuid(2), transportadora_nome: 'Beta Log', valor: null, condicao_pagamento: null, prazo_entrega: '2 dias úteis', anexo_url: null, anexo_nome: null, criado_em: instante(-1) },
];
const COTACOES_VALORES = [{ cotacao_id: uuid(901), valor: 350 }, { cotacao_id: uuid(902), valor: 280 }];
const APROVACOES = [{ id: uuid(801), frete_id: uuid(3), nivel: 1, nivel_nome: 'Diretoria', status: 'pendente', valor_no_momento: null, respondido_por_nome: null, resposta: null }];
const APROVACOES_VALORES = [{ aprovacao_id: uuid(801), valor_no_momento: 6000 }];
const ALCADAS = [{ id: uuid(701), nivel: 1, nome: 'Diretoria', valor_minimo: 5000, perfis_aprovadores: ['Admin'], ativo: true }];

(async () => {
  const { browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({
    largura: 1600, altura: 950,
    simular: (url) => {
      const u = url;
      if (/\/rest\/v1\/pcp_fretes\?/.test(u)) return { body: FRETES };
      if (/\/rest\/v1\/pcp_fretes_valores\?/.test(u)) return { body: VALORES };
      if (/\/rest\/v1\/pcp_cotacoes_fretes_valores\?/.test(u)) return { body: COTACOES_VALORES };
      if (/\/rest\/v1\/pcp_cotacoes_fretes\?/.test(u)) return { body: COTACOES.filter(c => /select=frete_id(&|$)/.test(u) ? u.includes(c.frete_id) : u.includes(c.frete_id)) };
      if (/\/rest\/v1\/pcp_aprovacoes_fretes_valores\?/.test(u)) return { body: APROVACOES_VALORES };
      if (/\/rest\/v1\/pcp_aprovacoes_fretes\?/.test(u)) return { body: APROVACOES.filter(a => u.includes(a.frete_id) && (!/status=eq\.pendente/.test(u) || a.status === 'pendente')) };
      if (/\/rest\/v1\/fretes_alcadas_aprovacao\?/.test(u)) return { body: ALCADAS };
      if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(u) && /status_compra=eq\.Comprado/.test(u)) return { body: [] };
      return null;
    },
    escritaSimulada: (url, metodo, corpo) => {
      const m = /[?&]id=eq\.([0-9a-f-]+)/.exec(url);
      if (/\/storage\/v1\/object\//.test(url)) return { body: { Key: 'acn-privado/teste', Id: 'x' } };
      if (/\/functions\/v1\//.test(url)) return { body: { ok: true } };
      if (metodo === 'PATCH' && /\/rest\/v1\/pcp_fretes\?/.test(url)) return { body: [{ id: m ? m[1] : uuid(1) }] };
      if (metodo === 'PATCH' && /\/rest\/v1\/pcp_aprovacoes_fretes\?/.test(url)) {
        try { const novo = JSON.parse(corpo).status; if (novo) APROVACOES[0].status = novo; } catch (e) { /* corpo sem JSON */ }   // a releitura acompanha o que foi gravado
        return { body: [{ id: uuid(801) }] };
      }
      if (metodo === 'DELETE' && /\/rest\/v1\/pcp_cotacoes_fretes\?/.test(url)) return { body: [{ id: uuid(901) }] };
      if (metodo === 'POST' && /\/rest\/v1\/(pcp_fretes|pcp_cotacoes_fretes|pcp_aprovacoes_fretes)(\?|$)/.test(url)) return { status: 201, body: [{ id: uuid(999) }] };
      if (/\/rest\/v1\/(mencoes|audit_log|op_acompanhamentos|rastro_alteracoes)/.test(url)) return { status: 201, body: [] };
      return null;
    },
  });
  const avisos = () => page.evaluate(() => [...document.querySelectorAll('.acn-aviso-texto')].map(a => a.innerText.replace(/\s+/g, ' ').trim()));
  const clicarBotao = (texto, escopo = 'body') => page.evaluate((t, esc) => {
    const b = [...document.querySelectorAll(esc + ' button, ' + esc + ' label')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t);
    if (!b) return false; b.click(); return true;
  }, texto, escopo);
  // o botão do chip leva a contagem ao lado do nome ("Outbound (saindo) 4"): a conferência é pelo começo do texto
  const clicarChip = (comeco) => page.evaluate((c) => { const b = [...document.querySelectorAll('.acn-fre-filtros button')].find(x => x.innerText.replace(/\s+/g, ' ').trim().startsWith(c)); if (!b) throw new Error('chip não achado: ' + c); b.click(); }, comeco);
  const arrastar = (id, coluna) => page.evaluate((i, col) => {
    const dt = new DataTransfer();
    const card = document.querySelector(`.acn-fre-card[data-frete="${i}"]`);
    card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    const alvo = document.querySelector(`.acn-fre-col[data-coluna="${col}"]`);
    alvo.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    alvo.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    card.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
  }, id, coluna);
  const escrever = (seletor, texto) => page.evaluate((s, t) => { const i = document.querySelector(s); const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set; set.call(i, t); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, seletor, texto);
  const gravacoesDe = (re) => gravacoes.filter(g => re.test(g.url));

  try {
    await page.goto(BASE + '#/logistica/fretes', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-fre-quadro', { timeout: 40000 });
    await espera(1500);

    // ── 1. o quadro ──
    const q = await page.evaluate(() => ({
      hash: location.hash,
      colunas: [...document.querySelectorAll('.acn-fre-col')].map(c => ({ id: c.getAttribute('data-coluna'), n: c.querySelectorAll('.acn-fre-card').length, cab: c.querySelector('.acn-terc-col-cab').innerText.replace(/\s+/g, ' ') })),
      kpis: [...document.querySelectorAll('.acn-fre-kpi')].map(k => ({ id: k.getAttribute('data-kpi'), v: k.querySelector('.val').innerText, sub: (k.querySelector('.sub') || {}).innerText || '' })),
      faixas: [...document.querySelectorAll('.acn-fre-quadro ~ .acn-faixa, .acn-fre > .acn-faixa')].map(f => f.innerText.replace(/\s+/g, ' ').trim()),
      sentidos: [...document.querySelectorAll('.acn-fre-card')].map(c => c.classList.contains('saida') ? 's' : 'e').join(''),
    }));
    console.log(JSON.stringify(q));
    confere('o quadro tem as 4 colunas na ordem (cotação, aprovação, trânsito, entregue)', q.colunas.map(c => c.id).join(',') === 'cotacao,aprovacao,transito,entregue', JSON.stringify(q.colunas));
    const n = id => q.colunas.find(c => c.id === id).n;
    confere('cada frete está na coluna do seu status (2 / 1 / 2 / 1; o entregue antigo e o cancelado ficam fora)', n('cotacao') === 2 && n('aprovacao') === 1 && n('transito') === 2 && n('entregue') === 1, JSON.stringify(q.colunas.map(c => c.n)));
    const kpi = id => q.kpis.find(k => k.id === id);
    confere('os números do topo batem (2 em cotação, 1 em aprovação, 2 em trânsito)', kpi('cotacao').v === '2' && kpi('aprovacao').v === '1' && kpi('transito').v === '2', JSON.stringify(q.kpis));
    confere('o número "Pedem ação" conta prazo curto, esperando você e sem entrega (3)', kpi('acao').v === '3', JSON.stringify(kpi('acao')));
    confere('a faixa vermelha avisa o frete em trânsito sem entrega confirmada', q.faixas.some(f => /1 frete em trânsito sem entrega confirmada/.test(f)), JSON.stringify(q.faixas));
    confere('os cartões trazem o sentido (entrada e saída)', /e/.test(q.sentidos) && /s/.test(q.sentidos), q.sentidos);
    await page.screenshot({ path: path.join(SAIDA, 'fretes_quadro.png') });

    // ── 2. os selos do cartão ──
    const selos = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-fre-card')].map(c => [c.getAttribute('data-frete'), [...c.querySelectorAll('.acn-selo')].map(s => s.innerText.replace(/\s+/g, ' ').trim()).join(' | ')])));
    confere('o frete sem cotação diz "Sem cotação"', /Sem cotação/.test(selos[uuid(1)]), selos[uuid(1)]);
    confere('o frete com prazo curto e sem peso diz os dois', /Entrega em 1 dia/.test(selos[uuid(2)]) && /Falta peso ou medidas/.test(selos[uuid(2)]) && /2 cotações/.test(selos[uuid(2)]), selos[uuid(2)]);
    confere('o frete que espera a minha aprovação diz "Aguardando você"', /Aguardando você/.test(selos[uuid(3)]), selos[uuid(3)]);
    confere('o frete parado na estrada diz "sem entrega há 8 dias"', /sem entrega há 8 dias/.test(selos[uuid(4)]), selos[uuid(4)]);
    confere('o frete entregue depois do prazo diz quantos dias', /Chegou 2 dias depois/.test(selos[uuid(6)]), selos[uuid(6)]);

    // ── 3. filtros no endereço ──
    await clicarChip('Outbound (saindo)');
    await espera(500);
    const out = await page.evaluate(() => ({ hash: location.hash, cartoes: document.querySelectorAll('.acn-fre-card').length, entrada: document.querySelectorAll('.acn-fre-card.entrada').length }));
    confere('o filtro de sentido vai para o endereço e esconde as entradas', /direcao=outbound/.test(out.hash) && out.entrada === 0 && out.cartoes === 4, JSON.stringify(out));
    await clicarChip('Inbound (chegando)');
    await espera(400);
    const ent = await page.evaluate(() => ({ hash: location.hash, cartoes: document.querySelectorAll('.acn-fre-card').length, saida: document.querySelectorAll('.acn-fre-card.saida').length }));
    confere('inbound mostra só as 2 entradas', /direcao=inbound/.test(ent.hash) && ent.saida === 0 && ent.cartoes === 2, JSON.stringify(ent));
    await clicarChip('Entrada e saída');
    await espera(300);
    await escrever('.acn-fre-busca', 'baterias');
    await espera(400);
    const bu = await page.evaluate(() => [...document.querySelectorAll('.acn-fre-card')].map(c => c.getAttribute('data-frete')));
    confere('a busca acha pelo texto da descrição', bu.length === 1 && bu[0] === uuid(2), JSON.stringify(bu));
    await escrever('.acn-fre-busca', '');
    await espera(300);
    await page.evaluate(() => [...document.querySelectorAll('.acn-fre-filtros button')].find(b => /^Pedem ação/.test(b.innerText.trim())).click());
    await espera(400);
    const acao = await page.evaluate(() => ({ hash: location.hash, ids: [...document.querySelectorAll('.acn-fre-card')].map(c => c.getAttribute('data-frete')) }));
    confere('o filtro "Pedem ação" deixa só os 3 que pedem (prazo curto, minha vez, sem entrega)', acao.ids.length === 3 && /filtro=atencao/.test(acao.hash), JSON.stringify(acao));
    await page.evaluate(() => [...document.querySelectorAll('.acn-fre-filtros button')].find(b => /^Todos/.test(b.innerText.trim())).click());
    await espera(300);
    await page.evaluate(() => [...document.querySelectorAll('.acn-fre-tudo input')][0].click());
    await espera(300);
    confere('"Mostrar entregues há mais de 30 dias" traz o frete antigo de volta', (await page.evaluate(() => document.querySelectorAll('.acn-fre-col[data-coluna="entregue"] .acn-fre-card').length)) === 2);
    await page.evaluate(() => [...document.querySelectorAll('.acn-fre-tudo input')][0].click());
    await espera(200);

    // ── 4. o arrastar nunca grava ──
    const antes = gravacoes.length;
    await arrastar(uuid(4), 'cotacao');
    await espera(500);
    confere('arrastar um frete que já saiu de volta para a cotação não grava e explica', gravacoes.length === antes && (await avisos()).some(a => /já saiu com a transportadora/.test(a)), JSON.stringify(await avisos()));
    await arrastar(uuid(1), 'entregue');
    await espera(500);
    confere('arrastar uma cotação direto para "Entregue" não grava e diz o que falta', gravacoes.length === antes && (await avisos()).some(a => /precisa ter a transportadora escolhida/.test(a)));
    await arrastar(uuid(1), 'transito');
    await page.waitForSelector('.acn-fre-jan', { timeout: 10000 });
    await espera(500);
    const dica = await page.evaluate(() => document.querySelector('.acn-fre-jan').innerText.replace(/\s+/g, ' '));
    confere('arrastar uma cotação para Em trânsito abre a janela com a dica do passo (sem gravar)', /Escolha a transportadora vencedora/.test(dica) && gravacoes.length === antes, dica.slice(0, 200));
    await page.screenshot({ path: path.join(SAIDA, 'fretes_janela_cotacao_vazia.png') });
    await clicarBotao('Fechar', '.acn-fre-jan');
    await espera(300);

    // ── 5. a janela da cotação: menor valor, confirmação e conferência da etapa de antes ──
    await page.evaluate(i => document.querySelector(`.acn-fre-card[data-frete="${i}"]`).click(), uuid(2));
    await page.waitForSelector('.acn-fre-jan .acn-cotacao', { timeout: 15000 });
    await espera(600);
    const jan = await page.evaluate(() => ({
      texto: document.querySelector('.acn-fre-jan').innerText.replace(/\s+/g, ' '),
      etapas: [...document.querySelectorAll('.acn-fre-etapa')].map(e => e.className.replace('acn-fre-etapa ', '') + ':' + e.querySelector('.acn-fre-etapa-nome').innerText).join(','),
      menor: [...document.querySelectorAll('.acn-cotacao')].map(c => /Menor valor/.test(c.innerText) ? c.querySelector('.acn-cotacao-nome').innerText.split('\n')[0].trim() : null).filter(Boolean),
      confirmar: (() => { const b = [...document.querySelectorAll('.acn-fre-jan .acn-modal-rodape button')].find(x => /Confirmar transportadora/.test(x.innerText)); return b ? b.disabled : null; })(),
    }));
    confere('a janela mostra as etapas com a Cotação como atual', /atual:Cotação/.test(jan.etapas), jan.etapas);
    confere('a cotação mais barata (Beta Log, R$ 280) ganha "Menor valor"', jan.menor.length === 1 && /Beta Log/.test(jan.menor[0]), JSON.stringify(jan.menor));
    confere('"Confirmar transportadora" fica desligado até escolher a vencedora e dar a justificativa', jan.confirmar === true, String(jan.confirmar));
    await page.screenshot({ path: path.join(SAIDA, 'fretes_janela_cotacao.png') });
    await page.evaluate(() => [...document.querySelectorAll('.acn-cotacao')].find(c => /Beta Log/.test(c.innerText)).querySelector('input').click());
    await escrever('.acn-fre-jan textarea', 'Menor valor e melhor prazo');
    await espera(300);
    const habil = await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fre-jan .acn-modal-rodape button')].find(x => /Confirmar transportadora/.test(x.innerText)); return b ? !b.disabled : false; });
    confere('com a vencedora e a justificativa o botão liga', habil);
    await page.evaluate(() => [...document.querySelectorAll('.acn-fre-jan .acn-modal-rodape button')].find(x => /Confirmar transportadora/.test(x.innerText)).click());
    await espera(1800);
    const g1 = gravacoesDe(/\/rest\/v1\/pcp_fretes\?/).filter(g => g.metodo === 'PATCH');
    const url1 = g1.length ? decodeURIComponent(g1[g1.length - 1].url) : '';
    const corpo1 = g1.length ? JSON.parse(g1[g1.length - 1].corpo) : null;
    confere('a gravação só vale se o frete ainda está em "Cotação" (status na própria atualização) e leva transportadora e justificativa', /id=eq\.[0-9a-f-]+/.test(url1) && /status=eq\.Cotação/.test(url1) && !!corpo1 && corpo1.status === 'Em Trânsito' && corpo1.transportadora === 'Beta Log' && corpo1.justificativa_vencedora === 'Menor valor e melhor prazo', url1 + ' ' + JSON.stringify(corpo1));
    confere('valor abaixo da alçada: vai direto para Em Trânsito, com o valor da cotação', !!corpo1 && Number(corpo1.valor_frete) === 280, JSON.stringify(corpo1));

    // ── 6. a janela de aprovação ──
    await page.evaluate(i => document.querySelector(`.acn-fre-card[data-frete="${i}"]`).click(), uuid(3));
    await page.waitForSelector('.acn-fre-jan .acn-lista-niveis', { timeout: 15000 });
    await espera(800);
    const ap = await page.evaluate(() => ({
      texto: document.querySelector('.acn-fre-jan').innerText.replace(/\s+/g, ' '),
      botoes: [...document.querySelectorAll('.acn-fre-jan .acn-modal-rodape button')].map(b => b.innerText.trim() + (b.disabled ? '[off]' : '')),
    }));
    confere('a aprovação mostra o nível pendente e que espera a minha resposta', /Nível 1 — Diretoria/.test(ap.texto) && /esperando a sua resposta/.test(ap.texto), ap.texto.slice(0, 300));
    confere('Aprovar e Rejeitar estão ligados para quem aprova', ap.botoes.includes('Aprovar') && ap.botoes.includes('Rejeitar'), JSON.stringify(ap.botoes));
    await clicarBotao('Aprovar', '.acn-fre-jan .acn-modal-rodape');
    await espera(1800);
    const ga = gravacoes.filter(g => g.metodo === 'PATCH');
    const uAprov = ga.map(g => decodeURIComponent(g.url)).find(u => /pcp_aprovacoes_fretes/.test(u)) || '';
    const uFrete = ga.map(g => decodeURIComponent(g.url)).filter(u => /pcp_fretes\?/.test(u)).pop() || '';
    confere('aprovar só vale se o nível ainda está pendente', /status=eq\.pendente/.test(uAprov), uAprov);
    confere('aprovado o último nível, o frete só passa se ainda está em "Aguardando Aprovação"', /status=eq\.Aguardando Aprovação/.test(uFrete), uFrete);

    // ── 7. cancelar com motivo ──
    await page.evaluate(i => { const c = document.querySelector(`.acn-fre-card[data-frete="${i}"]`); c.querySelector('button[aria-label="Mais ações do frete"]').click(); }, uuid(1));
    await espera(400);
    const itensMenu = await page.evaluate(() => [...document.querySelectorAll('.acn-menu [role="menuitem"]')].map(b => b.innerText.trim()));
    confere('o menu do cartão oferece Abrir, Copiar pedido de cotação e Cancelar frete', itensMenu.some(t => /Abrir e cotar/.test(t)) && itensMenu.some(t => /Copiar pedido de cotação/.test(t)) && itensMenu.some(t => /Cancelar frete/.test(t)), JSON.stringify(itensMenu));
    await page.evaluate(() => [...document.querySelectorAll('.acn-menu [role="menuitem"]')].find(b => /Cancelar frete/.test(b.innerText)).click());
    await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 });
    await escrever('.acn-dialogo-campo', 'abc');
    await page.evaluate(() => document.querySelector('.acn-dialogo-btn.primario, .acn-dialogo-btn.perigo').click());
    await espera(500);
    const antesCancel = gravacoesDe(/pcp_fretes\?/).filter(g => g.metodo === 'PATCH').length;
    confere('cancelar com motivo curto não grava e pede 5 letras', (await avisos()).some(a => /pelo menos 5 letras/.test(a)), JSON.stringify(await avisos()));
    await page.evaluate(i => { const c = document.querySelector(`.acn-fre-card[data-frete="${i}"]`); c.querySelector('button[aria-label="Mais ações do frete"]').click(); }, uuid(1));
    await espera(300);
    await page.evaluate(() => [...document.querySelectorAll('.acn-menu [role="menuitem"]')].find(b => /Cancelar frete/.test(b.innerText)).click());
    await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 });
    await escrever('.acn-dialogo-campo', 'Cliente desistiu da entrega');
    await page.evaluate(() => document.querySelector('.acn-dialogo-btn.primario, .acn-dialogo-btn.perigo').click());
    await espera(1500);
    const gc = gravacoesDe(/pcp_fretes\?/).filter(g => g.metodo === 'PATCH').slice(antesCancel);
    const corpoC = gc.length ? JSON.parse(gc[gc.length - 1].corpo) : null;
    const urlC = gc.length ? decodeURIComponent(gc[gc.length - 1].url) : '';
    confere('cancelar com motivo grava "Cancelado" + o motivo nas observações, conferindo o status de antes', !!corpoC && corpoC.status === 'Cancelado' && /Cliente desistiu da entrega/.test(corpoC.observacoes) && /status=eq\.Cotação/.test(urlC), urlC + ' ' + JSON.stringify(corpoC));

    // ── 8. reprogramar a entrega ──
    await page.evaluate(i => document.querySelector(`.acn-fre-card[data-frete="${i}"]`).click(), uuid(5));
    await page.waitForSelector('.acn-fre-jan .acn-fre-prev', { timeout: 15000 });
    await clicarBotao('Reprogramar', '.acn-fre-jan');
    await espera(300);
    await escrever('.acn-fre-prev-campo', dia(20));
    await clicarBotao('Salvar data', '.acn-fre-jan');
    await espera(1500);
    const gr = gravacoes.filter(g => g.metodo === 'PATCH' && /pcp_fretes\?/.test(g.url)).pop();
    confere('reprogramar grava só a data prevista', !!gr && JSON.parse(gr.corpo).data_prevista === dia(20) && Object.keys(JSON.parse(gr.corpo)).join() === 'data_prevista', gr && gr.corpo);
    const prevTela = await page.evaluate(() => document.querySelector('.acn-fre-prev').innerText.replace(/\s+/g, ' '));
    confere('a janela passa a mostrar a data nova', prevTela.includes(dia(20).split('-').reverse().join('/')), prevTela);
    await page.screenshot({ path: path.join(SAIDA, 'fretes_janela_transito.png') });
    await clicarBotao('Fechar', '.acn-fre-jan .acn-modal-rodape');
    await espera(300);

    // ── 9. frete novo ──
    await clicarBotao('Novo frete', '.acn-fre-barra');
    await page.waitForSelector('.acn-fre-jan-novo', { timeout: 10000 });
    await clicarBotao('Registrar frete', '.acn-fre-jan-novo');
    await espera(400);
    confere('registrar sem descrição não grava e avisa', (await page.evaluate(() => document.querySelector('.acn-fre-jan-novo').innerText)).includes('Descreva o que está sendo transportado'));
    await escrever('#nf-desc', 'Teste de frete novo');
    await clicarBotao('Registrar frete', '.acn-fre-jan-novo');
    await espera(1500);
    const gn = gravacoesDe(/\/rest\/v1\/pcp_fretes(\?|$)/).filter(g => g.metodo === 'POST').pop();
    confere('o frete novo é gravado com a descrição e a direção', !!gn && JSON.parse(gn.corpo)[0].descricao === 'Teste de frete novo' && ['inbound', 'outbound'].includes(JSON.parse(gn.corpo)[0].direcao), gn && gn.corpo);

    // ── 10. a lista ──
    await page.evaluate(() => [...document.querySelectorAll('.acn-fre-filtros button')].find(b => /^Lista/.test(b.innerText.trim())).click());
    await espera(600);
    const lista = await page.evaluate(() => ({ hash: location.hash, linhas: document.querySelectorAll('.acn-fre-lista tbody tr').length, cab: [...document.querySelectorAll('.acn-fre-lista thead th')].map(t => t.innerText) }));
    confere('a visão em lista vai para o endereço e mostra os fretes em abertos e entregues recentes (6)', /visao=lista/.test(lista.hash) && lista.linhas === 6 && lista.cab.map(x => x.toLowerCase()).includes('transportadora') && lista.cab.map(x => x.toLowerCase()).includes('valor'), JSON.stringify(lista));
    await page.screenshot({ path: path.join(SAIDA, 'fretes_lista.png') });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.acn-fre-lista', { timeout: 40000 });
    confere('o F5 volta na mesma visão (lista)', true);

    // ── 11. escuro e celular ──
    await page.evaluate(() => [...document.querySelectorAll('.acn-fre-filtros button')].find(b => /^Quadro/.test(b.innerText.trim())).click());
    await page.waitForSelector('.acn-fre-quadro');
    await page.evaluate(() => document.body.classList.add('dark'));
    await espera(300);
    await page.screenshot({ path: path.join(SAIDA, 'fretes_quadro_escuro.png') });
    await page.evaluate(() => document.body.classList.remove('dark'));
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.acn-fre-quadro', { timeout: 40000 });
    await espera(1200);
    const cel = await page.evaluate(() => { const k = document.querySelector('.acn-fre-kpis'); return { rol: document.documentElement.scrollWidth, jan: window.innerWidth, kpiAltura: Math.round(k.getBoundingClientRect().height), kpiRola: k.scrollWidth > k.clientWidth }; });
    confere('no celular a página não rola de lado e os números do topo viram uma faixa baixa que rola por dentro', cel.rol <= cel.jan + 1 && cel.kpiAltura < 120 && cel.kpiRola, JSON.stringify(cel));
    await page.screenshot({ path: path.join(SAIDA, 'fretes_celular.png') });
    await page.evaluate(i => document.querySelector(`.acn-fre-card[data-frete="${i}"]`).click(), uuid(2));
    await page.waitForSelector('.acn-fre-jan', { timeout: 15000 });
    await espera(800);
    const cj = await page.evaluate(() => { const j = document.querySelector('.acn-fre-jan').getBoundingClientRect(); return { l: Math.round(j.left), r: Math.round(j.right), w: window.innerWidth, rol: document.documentElement.scrollWidth }; });
    confere('a janela do frete cabe na tela do celular', cj.l >= 0 && cj.r <= cj.w + 1 && cj.rol <= cj.w + 1, JSON.stringify(cj));
    await page.screenshot({ path: path.join(SAIDA, 'fretes_janela_celular.png') });

    const ruidos = /Failed to load resource|net::ERR|favicon|ResizeObserver/i;
    const erros = [...consoleErros, ...falhasDePagina].filter(e => !ruidos.test(e));
    confere('nenhum erro de script na página', erros.length === 0, JSON.stringify(erros.slice(0, 5)));
  } catch (e) {
    falhas++; console.log('FALHA  o teste parou: ' + (e && e.stack || e));
    try { await page.screenshot({ path: path.join(SAIDA, 'fretes_falha.png') }); } catch (e2) { /* nada */ }
  } finally {
    await browser.close();
  }
  console.log(`\n${total} conferências, ${falhas} falha(s).`);
  process.exit(falhas ? 1 : 0);
})();
