// Testa a JANELA DA OP no visual novo (etapa 2), com OPs INVENTADAS e toda gravação bloqueada: o que ela mostra, quem vê cada botão, o que abre, as leituras recusadas, o contraste e o tamanho.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_janela_op.cjs
//   SO=cheia|situacoes|permissoes|acoes|equipe|falhas|layout roda uma parte;  FOTOS=<pasta fora do repositório> guarda as fotos. As partes rodam cinco ao mesmo tempo.
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const { banco, uuid } = require('./op_dados_inventados.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 500) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const J = '.acn-jop ', LADO = J + '.acn-vn-janela-lado ', CAB = J + '> .acn-modal-cab ';
async function janela(numero, { falha, naoLidos, dica, ...o } = {}) {
  const t = await entrar({ largura: 1440, altura: 900, simular: banco({ falha, naoLidos }), ...o });
  await ir(t.page, numero); return { ...t, p: t.page };
}
async function ir(p, numero) {
  await p.goto(BASE + '?n=' + Math.random().toString(36).slice(2) + '#/op/' + numero.replace('/', '%2F'), { waitUntil: 'domcontentloaded' }); await esperarSistema(p);
  await p.waitForSelector('.acn-jop[role=dialog]', { timeout: 40000 }); await espera(1800);
}
const visivel = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, visivel);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || b.getAttribute('aria-label') === q); if (e) e.click(); return !!e; }, s, t, visivel);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, n + '.png') }) : null);
/** A janela inteira numa foto: a página cresce até caber. */
const fotoInteira = async (p, n) => { if (!FOTOS) return; const v = p.viewport(); const h = await p.evaluate(() => { const c = document.querySelector('.acn-jop > .acn-modal-corpo'); return c.scrollHeight + 160; }); await p.setViewport({ ...v, height: Math.min(6000, Math.max(v.height, h)) }); await espera(300); await foto(p, n); await p.setViewport(v); await espera(200); };
const menu = async p => { await clicar(p, CAB + 'button', 'Mais ações da OP', 300); const l = await textos(p, '.acn-menu [role=menuitem]'); await p.keyboard.press('Escape'); await espera(200); return l; };
const pessoa = (perfil, x) => ({ ...USUARIO_ADMIN, perfil, abas_permitidas: null, ver_valores: true, ...x });

async function cheia() {
  const t = await janela('A9001.2612'), { p } = t;
  try {
    await fotoInteira(p, 'cheia');
    const cab = await texto(p, CAB);
    for (const [n, re] of [['número', /OP A9001\.2612/], ['atrasada', /Atrasada 3 dias/], ['situação', /Em Espera PCP/i], ['origem', /Licitação/], ['cliente, carro e quantidade', /Prefeitura de Vale Azul · Carro de teste · 1 veíc\./], ['empresa e tipo', /ACN · Adaptação/], ['entrega em vermelho', /entrega \d\d\/\d\d\/\d{4} \(atrasada\)/]]) confere('cabeçalho: ' + n, re.test(cab), cab);
    confere('nome da janela e título da aba', await p.evaluate(() => document.querySelector('.acn-jop').getAttribute('aria-label') === 'OP A9001.2612' && /^OP A9001\.2612/.test(document.title)));
    const sit = await texto(p, J + '.acn-jop-situacao');
    for (const [n, re] of [['onde está', /Onde está agora/i], ['desde quando', /desde/], ['seriais e copiar', /SN-4471.*copiar/], ['progresso', /Progresso — Aguardando PCP · 35%/], ['terceiro', /Necessita serviço de terceiro.*Plotagem · Película.*Faixas nas duas laterais.*Solicitar o serviço/]]) confere('situação: ' + n, re.test(sit), sit);
    confere('passos, com o PCP agora', (await textos(p, J + '.acn-vn-passos li span')).join('|') === 'Comercial|PCP|Almoxarifado|Adaptação|Liberação|Fiscal|Entrega' && /PCP/.test(await texto(p, J + '.acn-vn-passos li[data-passo=agora]')));
    const meio = await texto(p, J + '.acn-vn-janela-meio');
    for (const [n, re] of [
      ['vendido', /Vendido \(2\).*Barra sinalizadora de teste.*na grade/], ['BOM e separado, com a diferença', /BOM × separado no kit.*com diferença.*Chicote da sirene de teste.*sem saldo na prateleira/], ['conferido por', /Conferido por Otávio Exemplo/], ['serial do item', /Serial: SN-4471/],
      ['fotos do carro', /Como o carro chegou \(1\)/i], ['editar itens', /Editar itens vendidos/], ['seriais do CQ', /Seriais dos itens instalados \(CQ · Lia Exemplo.*Barra de teste.*sem serial — etiqueta ilegível/i],
      ['compras: quantas', /Compras vinculadas \(4\)/i], ['compra atrasada', /PC-90002.*\(atrasada\)/], ['compra sem previsão', /PC-90004 Silicone sem previsão/], ['valor da compra', /R\$ 320,40/], ['solicitar compra', /Solicitar compra/],
      ['atenção', /Atenção Não furar o teto/], ['resumo dos serviços', /Resumo dos serviços a serem executados Instalar a barra/], ['especificações', /Especificações Barra no teto/], ['observações', /Observações comerciais Cliente pediu foto.*Observações gerais Chave reserva/],
      ['documentos', /pedido do cliente\.pdf.*Comercial.*Rui Exemplo.*foto da grade\.jpg/], ['baixar todos', /Baixar todos \(2\)/], ['andamento', /Atualizações do andamento \(3\).*Marina Exemplo \(Comercial\).*O cliente confirmou a faixa.*Ver todas e registrar/i], ['histórico', /Histórico de movimentações \(7\).*Ver todas \(7\)/i]]) confere('meio: ' + n, re.test(meio), meio.slice(0, 200));
    confere('compra recebida não mostra previsão', !/PC-90003 Abraçadeiras (Chega|sem)/.test(meio));
    confere('links das observações abrem', await p.evaluate(() => !!document.querySelector('.acn-jop-texto a[href="https://exemplo.invalid/desenho"]')));
    confere('histórico: 5 à vista', (await textos(p, J + '.acn-jop-hist > li')).length === 5);
    await clicar(p, J + 'button', 'Ver todas (7)'); confere('histórico: todas', (await textos(p, J + '.acn-jop-hist > li')).length === 7 && /Mostrar só as últimas 5/.test(await texto(p, J + 'button')));
    const lado = await texto(p, LADO);
    for (const [n, re] of [
      ['identificação', /Número OP A9001\.2612.*Empresa ACN.*Tipo de projeto Adaptação.*Cliente Prefeitura de Vale Azul/], ['documento', /CPF\/CNPJ do cliente 11\.222\.333\/0001-81/], ['venda', /Cliente final Guarda de Vale Azul.*Vendedor Rui Exemplo.*Canal de venda Licitação direta.*Edital PE 900\/2026.*Nº da proposta P-9001.*Proposta CRM/], ['criado', /Criado por Marina Exemplo.*Cadastrado em \d/],
      ['prazos', /Data de entrada.*Previsão de chegada do veículo.*Chegada do veículo à matriz.*Prazo após a chegada 5 dia\(s\).*Aceite do cliente.*Prazo entrega produção.*Prazo entrega comercial.*Previsão de entrega [\d/]+ · atrasada.*Prazo de garantia 12 meses/], ['chegada registrada', /Chegou em .*registrado por Lia Exemplo/], ['nota de remessa', /Nota de remessa do carro/],
      ['veículo', /Veículo \(catálogo\).*CARRO DE TESTE.*Chassi 9BTESTE0000000001.*Placa TST0A00.*Equipamento \/ veículo Viatura de teste.*Local de instalação Matriz.*Qtd\. de veículos 1.*Fluxo de entrega Adaptação na matriz.*Cidade \/ UF de entrega Vale Azul \/ SC.*CEP de entrega 88000-000.*Observações do envio Avisar a portaria/],
      ['responsáveis', /Comercial Rui Exemplo.*Engenharia Lia Exemplo.*Almoxarifado Otávio Exemplo.*Produção Rui Exemplo/], ['situação por setor', /Situação geral Em Espera PCP Situação da BOM BOM Liberado Situação no Almoxarifado Separando/], ['equipe', /Adaptação — responsáveis Rui Exemplo Adaptação — apoios Lia Exemplo Serralheria — .*Editar equipe/], ['BOX', /BOX do carro.*BOX 03/],
      ['valores', /Valor total R\$ 45\.210,50 Valor M\.O\. R\$ 3\.200,00 Valor M\.O\. Serralheria R\$ 800,00 Faturamento ACN/], ['faturamento', /CNPJ \/ CPF de faturamento.*Razão social de faturamento Município de Vale Azul.*Centro de custo PROD-900.*Observações de faturamento Uma nota por carro/]]) confere('lado: ' + n, re.test(lado), lado.slice(0, 200));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function situacoes() {
  const t = await janela('A9002.2612'), { p } = t;
  try {
    await foto(p, 'liberacao');
    let s = await texto(p, J + '.acn-jop-situacao');
    confere('liberação: aprovado, sem serial e o botão', /Aprovado pelo CQ\. Aguardando liberação comercial.*Números de série ainda não informados.*Liberar para Fiscal/.test(s), s);
    confere('origem não informada pede resposta', await p.evaluate(() => { const e = document.querySelector('.acn-jop-origem'); return e.classList.contains('pendente') && e.value === ''; }));
    confere('sem itens nem BOM; sem compra; sem andamento; sem histórico; sem prazo além da entrada', /Sem itens vendidos nem BOM registrados.*Nenhuma compra pedida.*Nenhum documento anexado.*Nenhuma atualização registrada.*Nenhum registro de movimentação/.test(await texto(p, J + '.acn-vn-janela-meio')), await texto(p, J + '.acn-vn-janela-meio'));
    await clicar(p, J + 'button', 'Liberar para Fiscal', 1500); confere('Liberar para Fiscal abre a conferência por cima', await p.evaluate(() => { const j = [...document.querySelectorAll('[role=dialog]')].filter(d => d.getClientRects().length); const c = j[j.length - 1].getBoundingClientRect(); const e = document.elementFromPoint(c.left + c.width / 2, c.top + 20); return j.length === 2 && j[1].contains(e); }));
    await ir(p, 'A9003.2612'); await foto(p, 'garantia'); s = await texto(p, J + '.acn-jop-situacao');
    confere('garantia: aviso, passos sem Comercial nem Liberação', /OP de GARANTIA.*não passa pela liberação do Comercial/.test(s) && (await textos(p, J + '.acn-vn-passos li span')).join('|') === 'Almoxarifado|Frete|Fiscal|Entrega', s);
    confere('envio: selo do frete, fotos do envio e nome do cartão', /CIF — a empresa paga o frete/.test(await texto(p, LADO)) && /Fotos do envio.*Incluir fotos/i.test(await texto(p, J)) && /Envio/i.test(await texto(p, LADO + 'h3')));
    await ir(p, 'A9004.2612'); s = await texto(p, J);
    confere('cancelada: sem passos, sem progresso, sem pedir compra nem terceiro', /OP cancelada/.test(s) && !/Progresso —/.test(s) && !(await textos(p, J + '.acn-vn-passos')).length && !/Solicitar compra/.test(s) && !(await menu(p)).includes('Solicitar serviço de terceiro'), s.slice(0, 200));
    await ir(p, 'A9007.2612'); await foto(p, 'faturada'); s = await texto(p, J);
    confere('faturada: concluída, notas, entregue, equipe travada, tudo feito', /Concluída/.test(s) && /NF 9007/.test(s) && /NFS-e 77/.test(s) && /Entregue em/.test(s) && /Equipe travada/.test(s) && (await textos(p, J + '.acn-vn-passos li[data-passo=feito]')).length === 7, s.slice(0, 300));
    await ir(p, 'A9008.2612'); await foto(p, 'pausada'); s = await texto(p, J + '.acn-jop-situacao');
    confere('pausada e devolvida: faixa, retomar e progresso em atenção', /OP PAUSADA pelo Comercial.*cliente vai trocar o carro.*Retomar OP/.test(s) && await p.evaluate(() => document.querySelector('.acn-jop-andamento p').dataset.tom === 'atencao'), s);
    await ir(p, 'A9009.2612'); s = await texto(p, J);
    confere('envio com frete do cliente: diz FOB e não tem passo de frete', /Frete por conta do cliente \(FOB\)/.test(s) && !(await textos(p, J + '.acn-vn-passos li span')).includes('Frete'), s.slice(0, 200));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function permissoes() {
  let t = await janela('A9005.2612/01');
  try {
    const m = await menu(t.p); confere('Admin na unidade de lote: menu completo', ['Editar OP', 'Editar lote', 'Abrir o lote (2)', 'Resumo do lote (2)', 'Alterar o número da OP', 'Copiar OP', 'Trocar o fluxo desta unidade', 'Solicitar serviço de terceiro', 'Excluir OP'].every(x => m.includes(x)), m);
    confere('Admin: pausar no cabeçalho', (await textos(t.p, CAB + 'button')).join('|') === 'Dossiê|Pausar|Copiar link|Mais ações da OP|Fechar', await textos(t.p, CAB + 'button'));
  } finally { await t.browser.close(); }
  t = await janela('A9001.2612', { usuario: pessoa('Produção', { ver_valores: false, nome: 'Operador Exemplo', abas_permitidas: ['producao'] }) });
  try {
    await fotoInteira(t.p, 'operador');
    const m = await menu(t.p), tudo = await texto(t.p, J);
    confere('operador: menu só com o que é de todos', m.join() === 'Solicitar serviço de terceiro', m);
    confere('operador: sem pausar, sem editar itens, sem mudar a origem', !(await textos(t.p, CAB + 'button')).includes('Pausar') && !/Editar itens vendidos/.test(tudo) && !(await textos(t.p, '.acn-jop-origem')).length);
    confere('sem "Ver valores": nenhum valor em reais', !/R\$/.test(tudo) && /Valores financeiros restritos/.test(tudo));
    confere('quem tem a Adaptação corrige a equipe e registra a chegada', /Editar equipe/.test(tudo));
  } finally { await t.browser.close(); }
}

async function acoes() {
  const t = await janela('A9001.2612', { naoLidos: ['chassi', 'data_prevista_entrega'], escritaSimulada: (u, m) => ({ status: m === 'POST' ? 201 : 200, body: [] }) }), { p } = t;
  const abertas = () => p.evaluate(() => [...document.querySelectorAll('.modal-overlay, .acn-opl-overlay, .acn-dos-fundo')].filter(e => e.getClientRects().length).length);
  const porCima = () => p.evaluate(() => { const l = [...document.querySelectorAll('.modal-overlay, .acn-opl-overlay, .acn-dos-fundo')].filter(e => e.getClientRects().length); const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return l.length > 1 && !(e.closest('[role=dialog]') || document.body).matches('.acn-jop'); });
  try {
    confere('campo mudado por outra pessoa em destaque', (await textos(p, LADO + '[data-novo]')).length === 2 && /Chassi/.test(await texto(p, LADO + '[data-novo]')), await textos(p, LADO + '[data-novo]'));
    for (const [nome, sel, rot] of [['Dossiê', CAB + 'button', 'Dossiê'], ['Pausar', CAB + 'button', 'Pausar'], ['Solicitar compra', J + 'button', 'Solicitar compra'], ['Solicitar o serviço', J + 'button', 'Solicitar o serviço'], ['Registrar andamento', J + 'button', 'Ver todas e registrar'], ['Editar equipe', J + 'button', 'Editar equipe']]) {
      await clicar(p, sel, rot, 1600); confere(nome + ' abre por cima da janela da OP', await porCima(), await abertas()); await foto(p, 'abre-' + nome.replace(/\W/g, ''));
      await ir(p, 'A9001.2612');
    }
    for (const it of ['Editar OP', 'Copiar OP']) { await clicar(p, CAB + 'button', 'Mais ações da OP', 300); await clicar(p, '.acn-menu [role=menuitem]', it, 1300); confere('menu: ' + it + ' abre por cima', await porCima()); await ir(p, 'A9001.2612'); }
    // as respostas sobre o carro abrem direto na página, a partir do Dossiê: têm de ficar por cima dele
    await clicar(p, CAB + 'button', 'Dossiê', 1600);
    confere('janela aberta pelo Dossiê fica por cima dele', await p.evaluate(() => { const d = document.createElement('div'); d.className = 'modal-overlay acn-rpl-ov'; document.body.appendChild(d); const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); d.remove(); return e === d && !!document.querySelector('.acn-dos-fundo'); }));
    await ir(p, 'A9001.2612');
    // itens vendidos: a edição fica na janela; clicar fora com algo mudado pergunta
    await clicar(p, J + 'button', 'Editar itens vendidos', 700);
    confere('editar itens: campos, salvar e cancelar', /Salvar itens vendidos.*Cancelar/.test(await texto(p, J + '.acn-opl-botoes')), await texto(p, J + '.acn-opl-botoes'));
    await foto(p, 'editar-itens');
    await p.evaluate(() => { const i = document.querySelector('.acn-jop input[type=number], .acn-jop .acn-dmi-item input:not([type=checkbox])'); i.focus(); }); await p.keyboard.type('9'); await espera(200);
    await p.mouse.click(8, 450); await espera(600);
    confere('clicar fora com itens mudados pergunta', /sem salvar/i.test(await texto(p, '.acn-dialogo, [role=alertdialog]')), await texto(p, '.acn-dialogo, [role=alertdialog]'));
    await clicar(p, '.acn-dialogo button, [role=alertdialog] button', 'Continuar', 500);
    await clicar(p, J + '.acn-opl-botoes button', 'Cancelar', 500); confere('Cancelar volta ao quadro', /Vendido \(2\)/.test(await texto(p, J)));
    await ir(p, 'A9001.2612'); await p.mouse.click(8, 450); await espera(900);
    confere('clicar fora sem mudança fecha', !(await textos(p, '.acn-jop')).length && !/op\/A9001/.test(await p.evaluate(() => location.hash)));
    // origem da venda
    await ir(p, 'A9001.2612'); await p.select('.acn-jop-origem', 'venda_direta'); await espera(900);
    confere('trocar a origem grava só a origem', t.gravacoes.some(g => g.metodo === 'PATCH' && /\/oples\?/.test(g.url) && g.corpo === '{"origem_venda":"venda_direta"}'), t.gravacoes.filter(g => /oples/.test(g.url)).map(g => g.corpo));
    await clicar(p, J + '.acn-jop-compra', 'PC-90001', 1500); confere('clicar na compra leva ao pedido', /compras/.test(await p.evaluate(() => location.hash)), await p.evaluate(() => location.hash));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function equipe() {
  const t = await janela('A9001.2612', { escritaSimulada: (u, m) => ({ status: m === 'POST' ? 201 : 200, body: [{ id: uuid(700), referencia_id: uuid(1) }] }) }), { p } = t;
  try {
    await clicar(p, J + 'button', 'Editar equipe', 1500); const E = '[role=dialog][aria-label="Equipe da OP"] '; await foto(p, 'equipe');
    const s = await texto(p, E);
    confere('equipe: três papéis, quem está, sem percentual, falta na serralheria', /Adaptação — responsáveis.*Rui Exemplo.*Adaptação — apoios.*0,1% fixo.*Lia Exemplo.*Serralheria — quem trabalhou.*Ninguém apontado/i.test(s) && /ninguém apontado na serralheria\. Sem isso não sai comissão/.test(s), s);
    confere('Adicionar só liga com a pessoa escolhida', await p.evaluate(e => [...document.querySelectorAll(e + 'button')].filter(b => /Adicionar/.test(b.innerText)).every(b => b.disabled), E));
    await clicar(p, E + 'button', 'Remover Lia Exemplo', 500); confere('remover pergunta antes', /Remover Lia Exemplo \(Apoio\)/.test(await texto(p, '.acn-dialogo, [role=alertdialog]')), await texto(p, '.acn-dialogo, [role=alertdialog]'));
    await p.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button, [role=alertdialog] button')]; b[b.length - 1].click(); }); await espera(900);
    confere('remover apaga só o papel dela nesta OP e anota no histórico', t.gravacoes.some(g => g.metodo === 'DELETE' && /responsaveis_producao/.test(g.url) && /papel=eq\.apoio/.test(g.url)) && t.gravacoes.some(g => /logs_movimentacao_opl/.test(g.url) && /Apoio removido: Lia Exemplo/.test(g.corpo || '')), t.gravacoes.map(g => g.metodo + ' ' + g.url.slice(-120)));
    await clicar(p, E + '.acn-modal-rodape button', 'Fechar', 500); confere('fecha só a equipe', !(await textos(p, E)).length && (await textos(p, '.acn-jop')).length === 1);
    // pausar
    await clicar(p, CAB + 'button', 'Pausar', 1200); const P = '[data-teste=pausar-op] ';
    confere('pausar: desligado sem justificativa', await p.evaluate(x => [...document.querySelectorAll(x + 'button')].find(b => /Pausar OP/.test(b.innerText)).disabled, P));
    await p.type('#pausa-motivo', 'aguardando o cliente'); await espera(300);
    confere('pausar: liga com a justificativa', await p.evaluate(x => !([...document.querySelectorAll(x + 'button')].find(b => /Pausar OP/.test(b.innerText)).disabled), P), await texto(p, P));
    await p.mouse.click(8, 450); await espera(500); confere('pausar: clicar fora com texto pergunta', /sem salvar/i.test(await texto(p, '.acn-dialogo, [role=alertdialog]')));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function falhas() {
  const t = await janela('A9001.2612', { falha: /\/(logs_movimentacao_opl|pcp_pedidos_compra|opl_anexos|op_acompanhamentos|cq_auditorias)\?/ }), { p } = t;
  try {
    await fotoInteira(p, 'falhas'); const s = await texto(p, J);
    for (const [n, re] of [['compras', /Não foi possível ler as compras vinculadas/], ['documentos', /Não foi possível ler os documentos anexados/], ['andamento', /Não foi possível ler as atualizações do andamento/], ['histórico', /Não foi possível ler o histórico de movimentações/], ['seriais do CQ', /Não foi possível ler os seriais do CQ/], ['onde está', /Não foi possível ler: .*quando entrou na etapa/]]) confere('leitura recusada: ' + n, re.test(s), s.slice(0, 300));
    confere('nada disso vira "nenhum"', !/Nenhuma compra pedida|Nenhum documento anexado|Nenhuma atualização registrada|Nenhum registro de movimentação/.test(s));
  } finally { await t.browser.close(); }
}

const TAMANHOS = [['computador', 1440, 900, false], ['notebook', 1180, 720, false], ['tablet-deitado', 1180, 820, true], ['tablet', 820, 1180, true], ['celular', 390, 844, true], ['celular-pequeno', 360, 640, true]];
const layout = Object.fromEntries(TAMANHOS.map(([nome, largura, altura, toque]) => ['layout-' + nome, async () => {
    const t = await janela('A9001.2612', { largura, altura, toque, naoLidos: ['chassi'] }), { p } = t;
    try {
      await foto(p, 'jan-' + nome); if (nome === 'celular' || nome === 'tablet') await fotoInteira(p, 'jan-inteira-' + nome);
      for (const tema of ['claro', 'escuro']) {
        if (tema === 'escuro') { await p.evaluate(() => document.body.classList.add('dark')); await espera(900); if (nome === 'computador' || nome === 'celular') await fotoInteira(p, 'jan-escuro-' + nome); }
        const r = await medir(p, '.acn-jop'); confere(`medida ${nome} ${tema}`, !r.length, r);
      }
      if (nome !== 'notebook') { await clicar(p, J + 'button', 'Editar equipe', 1300); const r = await medir(p, '.acn-jop-form'); confere(`equipe ${nome} escuro`, !r.length, r); await foto(p, 'equipe-' + nome); }
    } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { cheia, situacoes, permissoes, acoes, equipe, falhas, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
