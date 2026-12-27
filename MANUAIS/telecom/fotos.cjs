// Fotos das telas do Telecom para o manual (03/12/2026). Dados INVENTADOS (OPs, clientes, viagens e OS que não existem), toda gravação bloqueada: nada chega ao banco.
//   NODE_PATH=<node_modules do puppeteer-core> BASE=http://localhost:5199/ACN/ node MANUAIS/telecom/fotos.cjs [parte]
//   partes: visao, vendas, separacao, instalacao, campo, nova-os, avulsa, locacao (sem argumento, todas). O servidor de desenvolvimento tem de ser o DESTA pasta.
// O que não é inventado aqui vem do banco só em leitura, com a conta de teste (ver ferramentas/teste_enderecos/lib_enderecos.cjs); os contadores do topo e os botões flutuantes são escondidos
// para nenhum número real entrar na foto. Saída: public/manuais/telecom/img (o manual cita as fotos por "img/NN-nome.jpg").
const fs = require('fs');
const path = require('path');
const L = require('../../ferramentas/teste_enderecos/lib_enderecos.cjs');
const SAIDA = process.env.SAIDA || path.join(__dirname, '..', '..', 'public', 'manuais', 'telecom', 'img');
fs.mkdirSync(SAIDA, { recursive: true });
const PARTE = process.argv[2] || 'tudo';
const quer = (p) => PARTE === 'tudo' || PARTE === p;

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const emDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const agora = new Date().toISOString();
const horasAtras = (h) => new Date(Date.now() - h * 3600000).toISOString();
let seq = 0;
const op = (extra) => ({
  id: '00000000-0000-4000-8000-' + String(++seq).padStart(12, '0'), opl: 'A9' + String(seq).padStart(2, '0') + '.2612', cliente_nome: 'Cliente de Exemplo', modelo: 'Hilux', equipamento: 'Hilux',
  status_geral: 'Em Espera PCP', tipo_projeto: 'Radio', fluxo_entrega: 'adaptacao_matriz', veiculo_id: 'v-exemplo', data_chegada_pcp: horasAtras(30), data_entrada: horasAtras(60), data_prevista_entrega: emDias(12),
  itens_vendidos: [{ nome: 'Rádio de exemplo', quantidade: 1 }], envio_partes: null, partes_adaptacao: null, bom_itens: [], ...extra,
});
const OPS = [
  op({ opl: 'A901.2612', cliente_nome: 'Guarda Municipal de Exemplo', modelo: 'Spin', status_geral: 'Em Espera PCP', data_chegada_pcp: null }),
  op({ opl: 'A902.2612', cliente_nome: 'Concessionária Demonstração', modelo: 'Onix', status_geral: 'Aguardando Almox', status_almox: null }),
  op({ opl: 'A903.2612', cliente_nome: 'Prefeitura de Exemplo/SC', modelo: 'Ranger', status_geral: 'Aguardando Almox', status_almox: null, data_prevista_entrega: emDias(5) }),
  op({ opl: 'A904.2612', cliente_nome: 'Defesa Civil de Demonstração', modelo: null, veiculo_id: null, fluxo_entrega: 'envio_material', status_geral: 'Aguardando Embalagem', status_almox: 'Kit OK', data_chegada_pcp: null }),
  op({ opl: 'A905.2612', cliente_nome: 'Instalações Exemplo Ltda', modelo: 'Hilux', status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK' }),
  op({ opl: 'A906.2612', cliente_nome: 'Prefeitura de Demonstração/RS', modelo: 'S10', status_geral: 'Aguardando Inicio Producao', status_almox: 'Kit OK' }),
  op({ opl: 'A907.2612', cliente_nome: 'Guarda de Exemplo/PR', modelo: 'Amarok', status_geral: 'Em Producao', status_almox: 'Kit OK', data_inicio_producao: horasAtras(5), responsavel_producao: 'Técnico de Exemplo', pausado: false, tempo_pausado_horas: 0, boxes: ['BOX 03'] }),
  op({ opl: 'A908.2612', cliente_nome: 'Câmara Municipal de Exemplo', modelo: 'Strada', status_geral: 'Em Producao', status_almox: 'Kit OK', data_inicio_producao: horasAtras(40) }),
  op({ opl: 'A909.2612', cliente_nome: 'Transportes Demonstração', modelo: 'Master', status_geral: 'Aguardando CQ', status_almox: 'Kit OK', data_inicio_producao: horasAtras(30) }),
];
// a OP mista (adaptação + rádio): a Adaptação já começou a parte dela, o Telecom ainda não
const MISTA = op({
  opl: 'A950.2612', cliente_nome: 'Polícia de Exemplo/SC', modelo: 'Hilux', equipamento: 'Hilux', tipo_projeto: 'Transformacao Veicular Ostensiva', status_geral: 'Em Producao', status_almox: 'Kit OK',
  itens_vendidos: [{ nome: 'Barra sinalizadora de exemplo', quantidade: 1, setor: 'Almoxarifado' }, { nome: 'Rádio de exemplo', quantidade: 1, setor: 'Telecom' }],
  data_inicio_producao: horasAtras(3), responsavel_producao: 'Técnico de Exemplo', pausado: false, tempo_pausado_horas: 0, boxes: ['BOX 02'], data_prevista_entrega: emDias(9), chassi: null, placa: null,
  partes_adaptacao: { kit: { Almoxarifado: { concluida_em: horasAtras(20) }, Telecom: { concluida_em: horasAtras(19) } }, instalacao: { 'Adaptação': { data_inicio_producao: horasAtras(3), responsavel_producao: 'Técnico de Exemplo', pausado: false, tempo_pausado_horas: 0, modo_execucao: 'individual' } } },
});
const VIAGENS = [
  { id: '00000000-0000-4000-9000-000000000001', titulo: 'Instalação de rádios — Prefeitura de Exemplo/SC', status: 'provisionamento', data_saida: emDias(6), op_ids: [OPS[5].id], vinculos: [{ tipo: 'op', id: OPS[5].id, descricao: 'A906.2612 — Prefeitura de Demonstração/RS' }, { tipo: 'os', id: '00000000-0000-4000-a000-000000000001', descricao: 'OS-9001 — Hospital de Exemplo' }] },
  { id: '00000000-0000-4000-9000-000000000002', titulo: 'Atendimento em campo — Guarda de Exemplo/PR', status: 'em_aprovacao', data_saida: emDias(14), op_ids: [], vinculos: [{ tipo: 'os', id: '00000000-0000-4000-a000-000000000002', descricao: 'OS-9002 — Guarda de Exemplo/PR' }] },
];
// a visita avulsa: viagem marcada do Telecom, sem OP nem OS ligada
VIAGENS.push({ id: '00000000-0000-4000-9000-000000000003', titulo: 'Visita técnica — Shopping de Demonstração (sinal de rádio)', status: 'aberta', data_saida: emDias(9), op_ids: [], vinculos: [], atendimento_setor: 'Telecom' });
const OSS = [
  { id: '00000000-0000-4000-a000-000000000001', numero_os: 'OS-9001', cliente_nome: 'Hospital de Exemplo', status: 'Em Execução', viagem_id: null },
  { id: '00000000-0000-4000-a000-000000000002', numero_os: 'OS-9002', cliente_nome: 'Guarda de Exemplo/PR', status: 'Aprovado', viagem_id: null },
  { id: '00000000-0000-4000-a000-000000000003', numero_os: 'OS-9003', cliente_nome: 'Shopping de Demonstração', status: 'Aprovado', viagem_id: null },
  { id: '00000000-0000-4000-a000-000000000004', numero_os: 'OS-9004', cliente_nome: 'Condomínio Exemplo', status: 'Em Execução', viagem_id: null },
];
// OPs de instalação externa sem viagem (aparecem na lista "Sem viagem" do Campo)
const EXTERNAS = [
  op({ opl: 'A960.2612', cliente_nome: 'Polícia Rodoviária de Exemplo', modelo: 'Ranger', fluxo_entrega: 'adaptacao_externa', status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK' }),
  op({ opl: 'A961.2612', cliente_nome: 'Defesa Civil de Exemplo/SC', modelo: 'Hilux', fluxo_entrega: 'adaptacao_externa', status_geral: 'Aguardando Inicio Producao', status_almox: 'Kit OK' }),
];

// Locação de rádios (26/12/2026): contratos, rádios e movimentos inventados
const radioLoc = (n, extra) => ({ id: "rd" + n, serie: "RD-" + (1000 + n), modelo: "Rádio portátil de exemplo", item_id: null, observacao: null, ativo: true, fora_motivo: null, atualizado_em: agora,
  contrato_id: null, contrato_numero: null, cliente_nome: null, desde: null, ultima_volta: null, ...extra });
const comCliente = { contrato_id: "lc1", contrato_numero: "LC-0001", cliente_nome: "Shopping de Demonstração", desde: emDias(-60) };
const consertoLoc = (id, os, status) => ({ conserto: { id, os_numero: os, os_status: status, desde: emDias(-6), defeito: "não liga" } });
const RADIOS_LOC = [radioLoc(1, comCliente), radioLoc(2, comCliente), radioLoc(3, comCliente), radioLoc(4), radioLoc(5, { ultima_volta: emDias(-9) }), radioLoc(6, { ativo: false, fora_motivo: "botão de fala quebrado" }),
  radioLoc(7, consertoLoc("k1", "OS-0091/2026", "Em Execução")), radioLoc(8, consertoLoc("k2", "OS-0088/2026", "Concluído")), radioLoc(9, { perdido_em: emDias(-20), perdido_motivo: "extraviado num evento" })];
const contratoLoc = (id, numero, cliente, extra) => ({ id, numero, empresa: "ACN", cliente_id: "c-" + id, cliente_nome: cliente, preco_modo: "por_radio", tem_preco: true, valor: 100, dia_vencimento: 10, inicio: emDias(-75),
  fim_previsto: emDias(290), cobrar_desde: emDias(-26).slice(0, 7) + "-01", observacao: null, encerrado_em: null, cancelado_em: null, cancelado_motivo: null, atualizado_em: agora, radios_fora: 0, movimentos: 0, acessorios_fora: 0, ...extra });
const CONTRATOS_LOC = [
  contratoLoc("lc1", "LC-0001", "Shopping de Demonstração", { radios_fora: 3, movimentos: 4, acessorios_fora: 5, proximo_preco: { valor: 110, preco_modo: "por_radio", vale_desde: emDias(20) } }),
  contratoLoc("lc2", "LC-0002", "Condomínio de Exemplo", { fim_previsto: emDias(-12), preco_modo: "fixo", valor: 900 }),
  contratoLoc("lc3", "LC-0003", "Eventos de Demonstração", { tem_preco: false, valor: null, empresa: "DETECH" }),
  contratoLoc("lc4", "LC-0004", "Feira de Exemplo", { encerrado_em: emDias(-30) }),
  contratoLoc("lc5", "LC-0005", "Hotel de Demonstração", { inicio: emDias(-355), fim_previsto: emDias(18), reajuste_em: emDias(10), indice_reajuste: "IPCA" }),
];
const movLoc = (id, n, saida, volta) => ({ id, radio_id: "rd" + n, serie: "RD-" + (1000 + n), modelo: "Rádio portátil de exemplo", saida_dia: saida, volta_dia: volta, cancelado_em: null, cancelado_motivo: null });
const mesPassadoLoc = (() => { const [a, m] = emDias(0).split("-").map(Number); return m === 1 ? `${a - 1}-12-01` : `${a}-${String(m - 1).padStart(2, "0")}-01`; })();
const DETALHE_LOC = {
  precos: [{ id: "p1", preco_modo: "por_radio", valor: 100, motivo: null, em: horasAtras(24 * 70), por: "Pessoa de Exemplo", vale_desde: emDias(-75) }],
  cobrancas: [{ id: "k1", competencia: mesPassadoLoc, numero: "TR-00012", situacao: "aberto", valor: 400, conferir: false }],
  movimentos: [movLoc("m1", 1, emDias(-60), null), movLoc("m2", 2, emDias(-60), null), movLoc("m3", 3, emDias(-60), null), movLoc("m4", 5, emDias(-60), emDias(-9))],
  acessorios: [{ id: "a1", descricao: "Bateria reserva", tipo: "saida", quantidade: 6, dia: emDias(-60), cancelado_em: null, cancelado_motivo: null }, { id: "a2", descricao: "Bateria reserva", tipo: "volta", quantidade: 1, dia: emDias(-9), cancelado_em: null, cancelado_motivo: null }],
  historico: [{ em: horasAtras(24 * 60), por: "Pessoa de Exemplo", texto: "Contrato criado" }, { em: horasAtras(24 * 60 - 1), por: "Pessoa de Exemplo", texto: "Saíram 4 rádios" }, { em: horasAtras(24 * 9), por: "Pessoa de Exemplo", texto: "Voltou 1 rádio" }],
};
const leituraLoc = (contrato) => ({ hoje: emDias(0), pode_gravar: true, ver_valores: true, radios: RADIOS_LOC, contratos: CONTRATOS_LOC, detalhe: contrato ? (contrato === "lc1" ? DETALHE_LOC : { movimentos: [], acessorios: [], historico: [] }) : null });

const VENDAS = require('../../ferramentas/visual_novo/telecom_dados_inventados.cjs').simular;   // contatos inventados do teste do Telecom
const simular = (opsParaLer) => (url, r) => {
  if (/rpc\/locacao_ler/.test(url)) return { body: leituraLoc(JSON.parse((r && r.postData()) || "{}").p_contrato) };
  if (/\/(crm_[a-z_]+|cotacoes_precos_vinculos)\?/.test(url) || /crm_oportunidade_id=in/.test(url)) return VENDAS(url, r);
  if (/\/rest\/v1\/oples\?/.test(url) && /status_geral=in\./.test(url) && !/count/.test(url)) {
    // o banco de verdade já devolve só os status pedidos: a simulação faz o mesmo, senão a fila de cada tela mostraria OP que não é dela
    const pedidos = ((/status_geral=in\.\(([^)]*)\)/.exec(url) || [])[1] || '').split(',').map(x => x.replace(/^"|"$/g, '').trim());
    return { body: opsParaLer.filter(o => pedidos.includes(o.status_geral)) };
  }
  if (/\/rest\/v1\/viagens\?/.test(url) && /select=id,titulo,status,data_saida,op_ids,vinculos/.test(url)) return { body: VIAGENS };
  if (/\/rest\/v1\/sac_ordens_servico\?/.test(url) && /atendimento_setor=eq\.Telecom/.test(url)) return { body: OSS };
  // o resto do que a tela de Viagens e a do SAC leem vem simulado (sem nenhuma viagem ou OS de verdade nas fotos)
  if (/\/rest\/v1\/viagens\?/.test(url)) return { body: VIAGENS.map(v => ({ pessoas: 2, ida_e_volta: true, otimizar_ordem: false, custos: {}, paradas: [], rota: null, historico: [], origem: null, criado_em: agora, status_desde: agora, ...v })) };
  if (/\/rest\/v1\/sac_ordens_servico\?/.test(url)) return { body: [] };
  return null;
};

// esconde o que vem do banco de verdade e não é do exemplo: os contadores do topo e os botões flutuantes
const ESCONDER = `
  .acn-topo-contador, .acn-sel-menc, [class*="badge"], .acn-cabecalho .acn-num { display: none !important; }
  .acn-user-btn { visibility: hidden !important; }
  body * { scrollbar-width: none; }
`;
async function preparar(page) {
  await page.addStyleTag({ content: ESCONDER });
  await page.evaluate(() => {
    for (const e of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      // só os botões redondos (📌 e 💬): a camada de uma janela também é "fixa" no canto de baixo e não pode sumir
      if (cs.position === 'fixed' && r.width < 120 && r.height < 120 && r.bottom > innerHeight - 140 && r.right > innerWidth - 140) e.style.display = 'none';
    }
    // a contagem de Menções e Análise do cabeçalho (números do banco real)
    for (const e of document.querySelectorAll('header *, .acn-topbar *')) if (e.children.length === 0 && /^\d+$/.test((e.textContent || '').trim())) e.style.visibility = 'hidden';
  });
}
// recorta a foto na janela aberta (modal), com uma margem, sem passar da tela
const RECORTE_DA_JANELA = () => { const m = document.querySelector('.modal-box'); const r = m.getBoundingClientRect(); const x = Math.max(0, r.x - 12), y = Math.max(0, r.y - 12); return { x, y, width: Math.min(r.width + 24, innerWidth - x), height: Math.min(r.height + 24, innerHeight - y) }; };
async function foto(page, nome, { recorte } = {}) {
  await preparar(page);
  const caixa = recorte ? await page.evaluate(recorte) : null;
  const arq = path.join(SAIDA, nome);
  if (caixa) await page.screenshot({ path: arq, type: 'jpeg', quality: 86, clip: caixa });
  else await page.screenshot({ path: arq, type: 'jpeg', quality: 86, clip: { x: 0, y: 56, width: await page.evaluate(() => innerWidth), height: (await page.evaluate(() => innerHeight)) - 56 } });
  console.log('foto', nome);
}
async function ir(page, hash, esperaMs = 7000) { await page.goto(L.BASE + hash, { waitUntil: 'domcontentloaded' }); await L.esperarSistema(page); await L.espera(esperaMs); }

const escolher = async (page, nome) => { await page.evaluate(n => [...document.querySelectorAll('.acn-vn-item-abrir')].find(b => b.innerText.includes(n))?.click(), nome); await L.espera(800); };

(async () => {
  const todas = [...OPS, MISTA, ...EXTERNAS];
  const { browser, page, gravacoes } = await L.abrir({ largura: 1280, altura: 820, visaoDoAlmox: 'lista', simular: simular(todas), escritaSimulada: () => ({ body: [] }) });
  try {
    if (quer('visao')) { await ir(page, '#/telecom'); await escolher(page, 'A903.2612'); await foto(page, '01-visao-geral.jpg'); }
    if (quer('vendas')) {
      await ir(page, '#/telecom/vendas'); await foto(page, '10-vendas-quadro.jpg');
      await ir(page, '#/telecom/vendas/lista'); await escolher(page, 'Condomínio Atrasado'); await foto(page, '11-vendas-lista.jpg');
    }
    if (quer('separacao')) { await ir(page, '#/telecom/separacao'); await page.evaluate(() => document.querySelector('.acn-almx .acn-vn-item-abrir')?.click()); await L.espera(800); await foto(page, '02-separacao-e-envio.jpg'); }
    if (quer('instalacao')) {
      await ir(page, '#/telecom/instalacao');
      await foto(page, '03-instalacao-do-telecom.jpg');
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.innerText.trim() === 'Iniciar'); b && b.click(); });
      await L.espera(1500);
      await foto(page, '04-janela-iniciar.jpg');
      await ir(page, '#/producao');
      await foto(page, '05-adaptacao-ve-a-mesma-op.jpg');
    }
    if (quer('campo')) {
      await ir(page, '#/telecom/campo');
      await page.evaluate(() => { for (const n of ['OS-9003', 'A960.2612']) { const c = document.querySelector('input[type=checkbox][aria-label*="' + n + '"]'); c && c.click(); } });
      await L.espera(600);
      await escolher(page, 'Instalação de rádios'); await foto(page, '06-campo.jpg');
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Criar viagem com/.test(x.innerText)); b && b.click(); });
      await L.espera(5000);
      await foto(page, '07-nova-viagem-do-campo.jpg', { recorte: RECORTE_DA_JANELA });
    }
    if (quer('avulsa')) {
      await ir(page, '#/telecom/campo');
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Nova visita avulsa/.test(x.innerText)); b && b.click(); });
      await L.espera(10000);
      await page.evaluate(() => { const l = [...document.querySelectorAll('label')].find(x => /Atendimento do Telecom/.test(x.innerText)); l && l.scrollIntoView({ block: 'center' }); });
      await L.espera(500);
      await foto(page, '09-nova-visita-avulsa.jpg', { recorte: RECORTE_DA_JANELA });
    }
    if (quer('nova-os')) {
      await ir(page, '#/sac');
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(x => /Nova OS/i.test(x.innerText) && x.offsetParent !== null).pop(); b && b.click(); });
      await L.espera(3500);
      await page.evaluate(() => { const l = [...document.querySelectorAll('label')].find(x => /atendimento em campo é do Telecom/.test(x.innerText)); l && l.scrollIntoView({ block: 'center' }); });
      await L.espera(500);
      await foto(page, '08-nova-os-marca-do-telecom.jpg', { recorte: RECORTE_DA_JANELA });
    }
    if (quer("locacao")) {
      const clicarBotao = (r) => page.evaluate(x => { const b = [...document.querySelectorAll("button")].reverse().find(y => y.offsetParent && y.innerText.trim().startsWith(x)); b && b.click(); }, r);
      await ir(page, "#/telecom/locacao", 3000); await page.evaluate(() => [...document.querySelectorAll(".acn-vn-item-abrir")].find(b => b.innerText.includes("LC-0001"))?.click()); await L.espera(1500);
      await foto(page, "12-locacao-contratos.jpg");
      await clicarBotao("Registrar saída"); await L.espera(900); await foto(page, "13-locacao-saida.jpg", { recorte: RECORTE_DA_JANELA }); await clicarBotao("Cancelar"); await L.espera(600);
      await clicarBotao("Trocar"); await L.espera(900); await foto(page, "16-locacao-troca.jpg", { recorte: RECORTE_DA_JANELA }); await clicarBotao("Cancelar"); await L.espera(600);
      await clicarBotao("Mudar o preço"); await L.espera(900); await foto(page, "17-locacao-preco.jpg", { recorte: RECORTE_DA_JANELA }); await clicarBotao("Cancelar"); await L.espera(600);
      await clicarBotao("Novo contrato"); await L.espera(900); await foto(page, "14-locacao-novo-contrato.jpg", { recorte: RECORTE_DA_JANELA }); await clicarBotao("Cancelar"); await L.espera(600);
      await page.evaluate(() => [...document.querySelectorAll(".acn-vn-item-abrir")].find(b => b.innerText.includes("LC-0005"))?.click()); await L.espera(1200); await foto(page, "18-locacao-reajuste.jpg");
      await clicarBotao("Rádios"); await L.espera(900); await foto(page, "15-locacao-radios.jpg");
    }
  } catch (e) { console.error('erro:', e && e.stack || e); process.exitCode = 1; }
  const escritas = gravacoes.filter(g => !/ver_como_encerrar|entidades_com_alteracao/.test(g.url));
  console.log('gravações tentadas (todas bloqueadas):', escritas.length);
  await browser.close();
})();
