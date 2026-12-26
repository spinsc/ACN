// Testa as Vistorias de pátio no visual novo (etapa 13): Lista com a vistoria ao lado, Tabela, a ficha, Novo envio, Registrar retorno, os recados da Logística e dos Serviços de terceiros, leitura e gravação recusadas e o layout.
// Banco de mentira (vistorias_dados_inventados.cjs): guarda o que a tela grava e nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_vistorias_vn.cjs     SO=lista|tabela|envio|retorno|recados|falha|operador|muitas|layout-…   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path'), os = require('os');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./vistorias_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 600) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 450) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q)); if (!e) return false; e.click(); return true; }, s, t, V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'vis-' + n + '.png') }) : null);
async function abrirEm(o = {}) {
  const b = D.criar(o.dados); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, visaoDasVistorias: 'lista', simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/' + (o.rota || 'vistorias'), { waitUntil: 'domcontentloaded' }); await esperarSistema(p); if (!o.rota) { await p.waitForSelector('.acn-vis .acn-vn-item, .acn-vis table, .acn-vis .acn-faixa', { timeout: 60000 }); } await espera(900);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
  return { ...t, p, b };
}
const J = '.acn-vn-janela ', ITEM = '.acn-vn-item-abrir', DET = '[data-teste=detalhe-da-vistoria] ', VISAO = '.acn-vis .acn-vn-visao button', FILTRO = '.acn-vis [aria-label="Situação"] button', PERGUNTA = '.acn-dialogo ';
const abrirItem = (p, t) => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); if (!e) throw new Error('sem ' + x); e.click(); }, ITEM, t).then(() => espera(450));
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const hash = p => p.evaluate(() => location.hash), daTela = b => b.gravacoes.filter(g => g.tab === 'vistorias_patio');
const assinar = async (p, i) => { const c = (await p.$$('.acn-vis-canvas'))[i]; await c.scrollIntoView(); const r = await c.boundingBox(); await p.mouse.move(r.x + 20, r.y + 20); await p.mouse.down(); await p.mouse.move(r.x + 90, r.y + 50, { steps: 4 }); await p.mouse.up(); await espera(200); };

async function lista() {
  const t = await abrirEm({ antes: b => b.naoVistas.push(b.V.campo.id) }), { p, b } = t;
  try {
    confere('abre na Lista, com a Tabela no botão', (await textos(p, VISAO)).join('|') === 'Lista|Tabela', await textos(p, VISAO));
    confere('os filtros com as contagens', (await textos(p, FILTRO)).join('|').replace(/[()]/g, '') === 'Todas 6|Em campo 4|Atrasadas 1|Retornadas 2', await textos(p, FILTRO));
    confere('os grupos na ordem da urgência', /ATRASADO · 1.*HOJE · 1.*CAMPO · 1.*PREVISÃO DE RETORNO · 1.*RETORNADOS · 2/i.test(await texto(p, '.acn-vn-grupo')), await textos(p, '.acn-vn-grupo'));
    confere('os retornados começam recolhidos', (await textos(p, ITEM)).length === 4);
    confere('a linha com alteração não vista diz isso', /Alterada desde/.test((await textos(p, ITEM)).find(x => x.includes('ZZT3A23')) || '') && !(await textos(p, ITEM)).filter(x => !x.includes('ZZT3A23')).some(x => /Alterada/.test(x)), await textos(p, ITEM));
    await abrirItem(p, 'ZZT1A23'); await foto(p, 'lista'); const d = await texto(p, DET);
    confere('o detalhe tem tudo da ficha', ['Retorno atrasado', 'Funilaria/Pintura', 'Caminhonete inventada', 'A901.2612', 'Solicitante Inventado', 'Oficina Inventada', '1200', 'Pessoa Inventada', 'Porta direita amassada', 'Assinatura Envio'].every(x => d.includes(x)) && /FOTOS DE SAÍDA \(2\)/i.test(d), d);
    confere('os botões: retorno primeiro', (await textos(p, DET + '.acn-vn-acoes button')).join('|') === 'Registrar retorno|Gerar PDF|Abrir numa janela|Copiar o link', await textos(p, DET + '.acn-vn-acoes button'));
    confere('baixar todas as fotos e cada assinatura', (await textos(p, DET + 'button')).some(x => /Baixar todos \(2\)/.test(x)) && (await p.$$(DET + '.acn-vis-sigs .acn-arq-baixar')).length === 1, await textos(p, DET + 'button'));
    confere('escolher ao lado não muda o endereço', await hash(p) === '#/vistorias', await hash(p));
    await abrirItem(p, 'ZZT3A23'); await espera(700); confere('o campo alterado vem realçado', /Destino/.test(await texto(p, DET + '[data-novo]')), await textos(p, DET + '[data-novo]')); await foto(p, 'alterado');
    b.gravacoes.length = 0; await abrirItem(p, 'ZZT2A23'); await espera(400); confere('sair do detalhe conta como visto', b.gravacoes.some(g => g.tab === 'entity_views' && JSON.stringify(g.corpo).includes(b.V.campo.id)), b.gravacoes);
    b.gravacoes.length = 0; await abrirItem(p, 'ZZT4A23'); await abrirItem(p, 'ZZT2A23'); confere('sem novidade, percorrer a lista não grava nada', !b.gravacoes.some(g => g.tab === 'entity_views'), b.gravacoes);
    await clicar(p, DET + 'button', 'Abrir numa janela', 700); confere('a janela tem endereço', await hash(p) === '#/vistorias/vistoria/' + b.V.hoje.id && /Vistoria — ZZT2A23/.test(await texto(p, J + 'h1')), await hash(p));
    await clicar(p, J + '.acn-modal-rodape button', 'Fechar'); confere('fechar volta ao detalhe', await hash(p) === '#/vistorias' && /ZZT2A23/.test(await texto(p, DET)));
    await clicar(p, '.acn-vn-grupo', 'RETORNADOS').catch(() => clicar(p, '.acn-vn-grupo', 'Retornados')); await abrirItem(p, 'RET0000'); const r = await texto(p, DET);
    confere('a retornada: dados do retorno, sem o botão de retorno', /1260/.test(r) && /Recebedora Inventada/.test(r) && /Voltou limpo/.test(r) && /Assinatura Retorno/.test(r) && !(await textos(p, DET + 'button')).includes('Registrar retorno'), r); await foto(p, 'retornada');
    await clicar(p, '.acn-vn-grupo', 'RETORNADOS').catch(() => clicar(p, '.acn-vn-grupo', 'Retornados'));   // recolhe à mão: a busca abre mesmo assim
    await por(p, '.acn-vis .acn-vn-busca input', 'lavacao'); await espera(400); confere('a busca acha sem acento', (await textos(p, ITEM)).length === 1 && /ZZT2A23/.test(await texto(p, ITEM)), await textos(p, ITEM));
    await por(p, '.acn-vis .acn-vn-busca input', 'RET0001'); await espera(400); confere('a busca abre o grupo dos retornados', (await textos(p, ITEM)).length === 1 && /RET0001/.test(await texto(p, ITEM)));
    await por(p, '.acn-vis .acn-vn-busca input', 'zzz nada'); await espera(400); confere('busca sem resultado diz isso', /Nenhuma vistoria com esta busca/.test(await texto(p, '.acn-vn-itens'))); await por(p, '.acn-vis .acn-vn-busca input', ''); await espera(400);
    await clicar(p, FILTRO, 'Atrasadas'); confere('o filtro vai ao endereço', await hash(p) === '#/vistorias?situacao=atrasadas' && (await textos(p, ITEM)).length === 1, await hash(p));
    await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(ITEM); await espera(600); confere('o F5 mantém o filtro', (await textos(p, ITEM)).length === 1);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function tabela() {
  const t = await abrirEm({ visaoDasVistorias: 'tabela', antes: b => b.naoVistas.push(b.V.campo.id) }), { p, b } = t;
  try {
    await foto(p, 'tabela'); const col = s => textos(p, `[data-teste=${s}] thead th`).then(x => x.join('|').toUpperCase());
    confere('em campo: as dez colunas de sempre', await col('vistorias-em-campo') === 'TIPO DE SERVIÇO|DOCUMENTO|SOLICITANTE|PLACA|MODELO|DESTINO|SAÍDA|PREV. RETORNO|SITUAÇÃO|AÇÕES', await col('vistorias-em-campo'));
    confere('retornados: as oito de sempre', await col('vistorias-retornadas') === 'TIPO DE SERVIÇO|PLACA|MODELO|DESTINO|SAÍDA|RETORNO|RESP. RETORNO|AÇÕES', await col('vistorias-retornadas'));
    confere('os botões de cada linha', (await textos(p, '[data-teste=vistorias-em-campo] tbody tr:first-child button')).join('|') === 'Retorno|Ver|PDF' && (await textos(p, '[data-teste=vistorias-retornadas] tbody tr:first-child button')).join('|') === 'Ver|PDF');
    confere('só a atrasada em vermelho', (await p.$$('[data-teste=vistorias-em-campo] .acn-txt-erro')).length === 1); confere('a linha com novidade marcada', (await p.$$('.acn-linha-nova')).length === 1);
    confere('o texto do setor continua', /Demandas Recebidas — Vistorias de Patio/.test(await texto(p, '.acn-footer-setor')));
    await clicar(p, '[data-teste=vistorias-em-campo] button', 'Ver', 700); confere('Ver abre a ficha com PDF e Fechar', (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Gerar PDF|Fechar'); await foto(p, 'ficha');
    b.gravacoes.length = 0; await p.mouse.click(5, 450); await espera(700); confere('clicar fora fecha e conta como visto', !(await textos(p, J)).length && b.gravacoes.some(g => g.tab === 'entity_views'), b.gravacoes);
    await p.evaluate(() => { window.__pdf = []; const s = document.createElement('script'); for (const u of ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js']) { const x = s.cloneNode(); x.type = 'text/plain'; x.src = u; document.head.appendChild(x); }
      window.jspdf = { jsPDF: function () { return new Proxy({ lastAutoTable: { finalY: 50 } }, { get: (o, k) => k in o ? o[k] : k === 'autoTable' ? a => window.__pdf.push(JSON.stringify(a.body)) : (...a) => { window.__pdf.push(k + ':' + a.join(',')); } }); } }; });
    await clicar(p, '[data-teste=vistorias-retornadas] button', 'PDF', 900); const pdf = (await p.evaluate(() => window.__pdf)).join(' ');
    confere('o PDF sai com os dados e o nome de sempre', /Recebedora Inventada/.test(pdf) && /RETORNO/i.test(pdf) && /save:Vistoria_RET000\d_/.test(pdf), pdf.slice(0, 500));
    await clicar(p, VISAO, 'Lista', 600); await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(ITEM, { timeout: 20000 }).catch(() => {}); confere('a visão fica lembrada', (await textos(p, ITEM)).length === 4);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function envio() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await clicar(p, '.acn-vis button', 'Novo envio', 600); await foto(p, 'novo'); const campos = (await textos(p, J + '.acn-label')).join('|');
    confere('os campos de antes', ['Tipo de serviço', 'Placa *', 'Modelo', 'KM na saída', 'Tipo de documento', 'Nº OPL / OPD / PV', 'Solicitante', 'Destino', 'Responsável pelo envio *', 'Data/Hora', 'Previsão de retorno *', 'Observações', 'Fotos de saída'].every(c => campos.toLowerCase().includes(c.toLowerCase())) && (await p.$$('.acn-vis-canvas')).length === 2, campos);
    confere('as opções de sempre', await p.$eval('#vis-tipo', e => e.options.length) === 8 && (await p.$$eval('#vis-tipo-doc option', o => o.map(x => x.value).join('|'))) === 'OPL|OPD|PV|Sem Documento');
    confere('o responsável já vem com quem está logado, e a data com agora', await p.$eval('#vis-resp', e => !!e.value) && await p.$eval('#vis-saida', e => !!e.value));
    await p.mouse.click(5, 450); await espera(500); confere('clicar fora não fecha', (await textos(p, J)).length === 1);
    const salvar = () => clicar(p, J + '.acn-modal-rodape button', 'Registrar saída', 600);
    await salvar(); confere('sem placa não grava', (await lerAlertas(p)).some(x => /Preencha placa/.test(x)) && !daTela(b).length);
    await por(p, '#vis-placa', 'abc1d23'); await salvar(); confere('sem previsão não grava', (await lerAlertas(p)).some(x => /Informe a previsão de retorno/.test(x)) && !daTela(b).length); confere('a placa fica em maiúsculas', await p.$eval('#vis-placa', e => e.value) === 'ABC1D23');
    await por(p, '#vis-previsao', D.diaMais(4)); await por(p, '#vis-destino', 'Oficina Nova'); await por(p, '#vis-km', '500');
    const arq = path.join(os.tmpdir(), 'acn-foto-inventada.png'); fs.writeFileSync(arq, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
    await (await p.$(J + 'input[type=file]')).uploadFile(...Array(7).fill(arq)); await espera(500); confere('no máximo seis fotos, e o botão some', (await p.$$('.acn-vis-miniatura')).length === 6 && !(await textos(p, J + 'button')).includes('Foto'));
    await p.evaluate(() => document.querySelector('.acn-vis-miniatura button').click()); await espera(400); await clicar(p, PERGUNTA + 'button', (await textos(p, PERGUNTA + 'button')).find(x => !/^(Cancelar|Não|Voltar)/.test(x))); confere('tirar a foto pergunta e tira', (await p.$$('.acn-vis-miniatura')).length === 5, await texto(p, PERGUNTA));
    await assinar(p, 0); await salvar(); confere('assinatura não salva pergunta antes', /assinatura desenhada que ainda não foi salva/.test(await texto(p, PERGUNTA)) && !daTela(b).length, await texto(p, PERGUNTA)); await clicar(p, PERGUNTA + 'button', 'Cancelar').catch(() => clicar(p, PERGUNTA + 'button', 'Não')); confere('cancelar a pergunta não grava', !daTela(b).length);
    await clicar(p, '.acn-vis-sig-acoes button', 'Salvar'); confere('a assinatura salva vira imagem', (await p.$$('.acn-vis-sig-img')).length === 1); await foto(p, 'novo-cheio');
    b.gravacoes.length = 0; await p.evaluate(() => { const x = [...document.querySelectorAll('.acn-vn-janela .acn-modal-rodape button')].find(e => /Registrar/.test(e.innerText)); x.click(); x.click(); }); await espera(3000);
    const g = daTela(b), c = g[0] && (Array.isArray(g[0].corpo) ? g[0].corpo[0] : g[0].corpo); confere('grava uma vez só, com tudo', g.length === 1 && c.veiculo_placa === 'ABC1D23' && c.status === 'Saiu' && c.fotos_saida.length === 5 && c.fotos_saida.every(x => x.startsWith('privado:vistorias/saida_')) && /^privado:assinaturas\/vistoria_envio/.test(c.assinatura_envio_url) && c.assinatura_recebimento_url === null && c.previsao_retorno === D.diaMais(4) && c.km_saida === '500', [g.length, c, await lerAlertas(p)]);
    confere('fecha e a saída aparece na lista', !(await textos(p, J)).length && (await textos(p, ITEM)).some(x => x.includes('ABC1D23')), await textos(p, ITEM));
    await clicar(p, '.acn-vis button', 'Novo envio', 600); confere('o próximo abre limpo', await p.$eval('#vis-placa', e => e.value) === '' && !(await p.$$('.acn-vis-miniatura')).length); await por(p, '#vis-placa', 'X'); await clicar(p, J + 'button[aria-label=Fechar]', '', 500); confere('o X pergunta antes de jogar fora', (await textos(p, PERGUNTA)).length === 1 && (await textos(p, J)).length === 1); await clicar(p, PERGUNTA + 'button', 'Continuar');
    await clicar(p, J + '.acn-modal-rodape button', 'Cancelar'); confere('Cancelar fecha direto, como antes', !(await textos(p, J)).length && daTela(b).length === 1);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function retorno() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await clicar(p, FILTRO, 'Em campo'); await abrirItem(p, 'ZZT1A23'); await clicar(p, DET + 'button', 'Registrar retorno', 600); await foto(p, 'retorno'); const j = await texto(p, J);
    confere('a janela do retorno', /Registrar retorno — ZZT1A23/.test(j) && /Oficina Inventada/.test(j) && /KM no retorno/i.test(j) && (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Confirmar retorno|Cancelar' && await hash(p) === '#/vistorias?situacao=campo', j);
    await por(p, '#vis-resp-ret', ''); await clicar(p, J + 'button', 'Confirmar retorno'); confere('sem responsável não grava', (await lerAlertas(p)).some(x => /Preencha o responsavel pelo recebimento/.test(x)) && !daTela(b).length);
    await por(p, '#vis-resp-ret', 'Recebedora Inventada'); await por(p, '#vis-km-ret', '1333'); await por(p, '#vis-obs-ret', 'Tudo certo'); await assinar(p, 0); await clicar(p, J + 'button', 'Confirmar retorno'); confere('assinatura não salva pergunta', /assinatura desenhada/.test(await texto(p, PERGUNTA))); await clicar(p, PERGUNTA + 'button', 'Cancelar').catch(() => clicar(p, PERGUNTA + 'button', 'Não'));
    await clicar(p, '.acn-vis-sig-acoes button', 'Salvar'); await clicar(p, J + 'button', 'Confirmar retorno', 1800); const c = daTela(b)[0]?.corpo;
    confere('grava o retorno', daTela(b).length === 1 && c.status === 'Retornou' && c.km_retorno === '1333' && c.obs_retorno === 'Tudo certo' && c.responsavel_recebimento === 'Recebedora Inventada' && /^privado:assinaturas\/vistoria_retorno/.test(c.assinatura_retorno_url), daTela(b));
    confere('saiu do filtro: o detalhe avisa, mostra o retorno e não oferece de novo', !(await textos(p, J)).length && /1333/.test(await texto(p, DET)) && /não está mais na/.test(await texto(p, '.acn-vn-detalhe')) && !(await textos(p, DET + 'button')).includes('Registrar retorno'), await texto(p, '.acn-vn-detalhe')); await foto(p, 'retornou');
    await abrirItem(p, 'ZZT2A23'); await clicar(p, DET + 'button', 'Registrar retorno', 600); b.V.hoje.status = 'Retornou'; await limparAlertas(p); await clicar(p, J + 'button', 'Confirmar retorno', 1200); confere('outra pessoa já registrou: avisa e fecha', (await lerAlertas(p)).some(x => /outra pessoa já o registrou/.test(x)) && !(await textos(p, J)).length, await lerAlertas(p));
    await abrirItem(p, 'ZZT3A23'); await clicar(p, DET + 'button', 'Registrar retorno', 600); await p.mouse.click(5, 450); await espera(500); confere('clicar fora fecha a janela intacta', !(await textos(p, J)).length);
    b.falha.gravar = true; await limparAlertas(p); await clicar(p, DET + 'button', 'Registrar retorno', 600); await clicar(p, J + 'button', 'Confirmar retorno', 1200); confere('gravação recusada: avisa e a janela fica', (await lerAlertas(p)).some(x => /Não foi possível registrar o retorno: gravação recusada/.test(x)) && (await textos(p, J)).length === 1, await lerAlertas(p));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function recados() {
  const t = await abrirEm({ rota: 'inicio' }), { p, b } = t;
  const recado = async r => { await p.evaluate(x => { window.__acnDeepLink = x; window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'vistorias' } })); }, r); await p.waitForSelector(J, { timeout: 30000 }).catch(() => {}); await espera(600); };
  const sair = () => p.evaluate(() => window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'manuais' } }))).then(() => espera(1500));
  try {
    await recado({ vistoriaRetorno: b.V.atrasada.id }); confere('o recado da Logística abre o retorno', /Registrar retorno — ZZT1A23/.test(await texto(p, J + 'h1')), await texto(p, J + 'h1')); await clicar(p, J + '.acn-modal-rodape button', 'Cancelar'); await sair();
    await recado({ vistoriaNova: { tipo_servico: 'Plotagem', destino: 'Prestador Inventado', tipo_documento: 'OPL', numero_documento: 'A999.2612', veiculo_modelo: 'Van', solicitante: 'Alguém', previsao_retorno: D.diaMais(2), observacoes: 'TS', terceiros_ids: ['c0000000-0000-4000-8000-000000000001'], terceiros_numeros: 'TS-00999' } });
    const v = await p.evaluate(() => ['tipo', 'destino', 'doc', 'modelo', 'solicitante', 'previsao', 'obs'].map(k => document.querySelector('#vis-' + k)?.value).join('|')); confere('o recado dos terceiros abre a saída preenchida', v === `Plotagem|Prestador Inventado|A999.2612|Van|Alguém|${D.diaMais(2)}|TS` && /TS-00999/.test(await texto(p, J)), v); await foto(p, 'terceiro');
    await por(p, '#vis-placa', 'ZZZ9Z99'); await clicar(p, J + 'button', 'Registrar saída', 2000); confere('salva e liga ao serviço', daTela(b).length === 1 && b.gravacoes.some(g => /terceiros_vistoria_ligar/.test(g.tab) && JSON.stringify(g.corpo).includes('c0000000')), b.gravacoes.map(g => g.tab)); semErro(t);
  } finally { await t.browser.close(); }
}
async function falha() {
  const t = await abrirEm({ antes: b => { b.falha.vistorias = true; } }), { p, b } = t;
  try {
    const x = await texto(p, '.acn-vis'); confere('leitura recusada: avisa e não diz que não há', /Não foi possível ler as vistorias \(leitura recusada no teste\)/.test(x) && !/Nenhuma vistoria/.test(x), x); await foto(p, 'falha');
    b.falha.vistorias = false; await clicar(p, '.acn-faixa button', 'Tentar de novo', 900); confere('tentar de novo lê', (await textos(p, ITEM)).length === 4 && !(await textos(p, '.acn-faixa')).length); semErro(t);
  } finally { await t.browser.close(); }
  const v = await abrirEm({ rota: 'vistorias', antes: b => { b.T.vistorias.length = 0; } });
  try { await v.p.waitForFunction(() => /Nenhuma/.test(document.querySelector('.acn-vis')?.innerText || ''), { timeout: 20000 }).catch(() => {}); confere('sem nenhuma: diz isso', /Nenhuma vistoria registrada ainda/.test(await texto(v.p, '.acn-vis'))); semErro(v); } finally { await v.browser.close(); }
}
async function operador() {
  const t = await abrirEm({ usuario: D.PATIO }), { p } = t;
  try { await abrirItem(p, 'ZZT1A23'); confere('quem só tem a tela faz tudo, como antes', (await textos(p, DET + '.acn-vn-acoes button')).join('|') === 'Registrar retorno|Gerar PDF|Abrir numa janela|Copiar o link' && (await textos(p, '.acn-vis button')).includes('Novo envio')); semErro(t); } finally { await t.browser.close(); }
}
async function muitas() {
  const t = await abrirEm({ visaoDasVistorias: 'tabela', dados: { retornadas: 45 } }), { p } = t;
  try { confere('a Tabela mostra os 30 mais recentes e diz quantos há', (await textos(p, '[data-teste=vistorias-retornadas] tbody tr')).length === 30 && /30 retornos mais recentes de 45/.test(await texto(p, '.acn-vis-nota'))); await clicar(p, VISAO, 'Lista'); await clicar(p, FILTRO, 'Retornadas'); confere('a Lista mostra todos', (await textos(p, ITEM)).length === 45, (await textos(p, ITEM)).length); semErro(t); } finally { await t.browser.close(); }
}
const TAM = { pc: { largura: 1440, altura: 900 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960, altura: 900 }, tabdeitado: { largura: 1180, altura: 820, toque: true }, tablet: { largura: 820, altura: 1180, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 700, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAM).map(([n, o]) => [`layout-${n}`, async () => {
  const t = await abrirEm({ ...o, antes: b => b.naoVistas.push(b.V.atrasada.id) }), { p } = t;
  const mede = async (parte, raiz) => { await foto(p, `${n}-${parte}`); const r = await medir(p, raiz), sobra = await p.$eval('.acn-main', e => e.scrollWidth - e.clientWidth); if (sobra > 1) r.push('a área rola para o lado: ' + sobra); confere(`layout ${n} ${parte}`, !r.length, r); };
  try {
    await mede('lista', '.acn-vis'); await abrirItem(p, 'ZZT1A23'); await espera(500); await mede('detalhe', '.acn-vis'); await clicar(p, DET + 'button', 'Registrar retorno', 600); await mede('retorno', '.acn-vis-retorno'); await clicar(p, J + '.acn-modal-rodape button', 'Cancelar');
    await clicar(p, DET + 'button', 'Abrir numa janela', 700); await mede('ficha', '.acn-vis-jan'); await clicar(p, J + '.acn-modal-rodape button', 'Fechar'); if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', '');
    await clicar(p, '.acn-vis button', 'Novo envio', 600); await mede('novo', '.acn-vis-novo'); await clicar(p, J + '.acn-modal-rodape button', 'Cancelar'); await clicar(p, VISAO, 'Tabela', 700); await mede('tabela', '.acn-vis'); semErro(t);
  } finally { await t.browser.close(); }
}]));
(async () => {
  const partes = { lista, tabela, envio, retorno, recados, falha, operador, muitas, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 500)}`); } } };
  await Promise.all([roda(), roda(), roda(), roda(), roda()]);
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
