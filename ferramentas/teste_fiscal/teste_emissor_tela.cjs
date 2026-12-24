// Teste de NAVEGADOR do painel "Notas do emissor" na aba Notas de entrada (fatia F1, 23/12/2026). TODA gravação é abortada ou respondida pelo próprio teste (padrão do projeto): só se
// confere o que SERIA gravado. Empresas, espera, XML e notas são INVENTADOS (as tabelas novas estão vazias no banco). Rode com SEM_BANCO=1 (a leitura que o teste não inventou volta vazia).
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';

const ACN = '73628307000105', DETECH = '33785289000150', FORNECEDOR = '00000000000191';
const dv = (b) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, numero) => { const b = '42' + '2611' + cnpj + '55' + '001' + String(numero).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };
function nota({ numero = 10, dest = ACN, itens = 2 } = {}) {
  const chave = chaveDe(FORNECEDOR, numero);
  const det = (n) => `<det nItem="${n}"><prod><cProd>P${n}</cProd><cEAN>SEM GTIN</cEAN><xProd>Item ${n}</xProd><NCM>85258929</NCM><CFOP>5102</CFOP><uCom>UN</uCom><qCom>2.0000</qCom><vUnCom>50.0000000000</vUnCom><vProd>100.00</vProd></prod><imposto><ICMS><ICMS00><orig>0</orig><CST>00</CST></ICMS00></ICMS></imposto></det>`;
  const lista = Array.from({ length: itens }, (_, i) => det(i + 1)).join('');
  return `<?xml version="1.0"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${chave}" versao="4.00"><ide><mod>55</mod><serie>1</serie><nNF>${numero}</nNF><dhEmi>2026-11-20T10:00:00-03:00</dhEmi><natOp>VENDA</natOp><finNFe>1</finNFe></ide>`
    + `<emit><CNPJ>${FORNECEDOR}</CNPJ><xNome>ALFA PECAS INVENTADA LTDA</xNome><xFant>Alfa Inventada</xFant><enderEmit><xLgr>Rua Inventada</xLgr><nro>100</nro><xBairro>Centro Falso</xBairro><xMun>Cidade Inventada</xMun><UF>SP</UF><CEP>01001000</CEP><fone>1134567890</fone></enderEmit><CRT>3</CRT></emit><dest><CNPJ>${dest}</CNPJ><xNome>DESTINO</xNome></dest>${lista}`
    + `<total><ICMSTot><vProd>${itens * 100}.00</vProd><vNF>${itens * 100}.00</vNF></ICMSTot></total><cobr><dup><nDup>001</nDup><dVenc>2026-12-20</dVenc><vDup>${itens * 100}.00</vDup></dup></cobr></infNFe></NFe>`
    + `<protNFe><infProt><cStat>100</cStat><chNFe>${chave}</chNFe></infProt></protNFe></nfeProc>`;
}

const K1 = chaveDe(FORNECEDOR, 11), K2 = chaveDe(FORNECEDOR, 12), K3 = chaveDe(FORNECEDOR, 13), K4 = chaveDe(FORNECEDOR, 14), K5 = chaveDe(FORNECEDOR, 15), K6 = chaveDe(FORNECEDOR, 16);
const doc = (id, chave, extra = {}) => ({ id, empresa: 'ACN', ambiente: 'producao', chave, situacao: 'autorizada', manifestacao: 'nenhuma', estado: 'recebida', xml_em: null, ciencia_em: null, ciencia_definitiva: false, ciencia_erro: null, ciencia_tentativas: 0, xml_erro: null, xml_tentativas: 0, ...extra });
const XML_PRONTO = { manifestacao: 'ciencia', xml_em: '2026-12-23T10:00:00+00:00', ciencia_em: '2026-12-23T09:00:00+00:00' };
const DOCS_COM_PRONTAS = [
  doc('d1', K1, XML_PRONTO), doc('d2', K2, XML_PRONTO),
  doc('d3', K3, { manifestacao: 'ciencia', ciencia_em: '2026-12-23T09:00:00+00:00' }),   // esperando o XML
  doc('d4', K4),                                                                           // sem ciência
  doc('d5', K5, { situacao: 'cancelada' }),
  doc('d6', K6, { ambiente: 'homologacao', ...XML_PRONTO }),                              // de teste: nunca entra nas notas de entrada
];
const XMLS = { d1: nota({ numero: 11 }), d2: nota({ numero: 12 }) };

const DIA = (dias) => new Date(Date.now() - 3 * 3600000 + dias * 86400000).toISOString().slice(0, 10);   // o dia de Brasília, mais `dias`
const EMPRESA_ACN = { certificado_valido_ate: DIA(12), empresa: 'ACN', ambiente: 'producao', receber: true, ciencia_automatica: true, versao_lida: 12, ultima_leitura_em: new Date(Date.now() - 20 * 60000).toISOString(), ultima_leitura_ok: true, ultima_leitura_erro: null, ultima_leitura_resumo: 'ACN: 2 nota(s) lida(s).', rodando_desde: null, atualizado_em: '2026-12-23T10:00:00.123456+00:00' };
const EMPRESA_DETECH = { certificado_valido_ate: null, empresa: 'DETECH', ambiente: 'homologacao', receber: false, ciencia_automatica: false, versao_lida: 0, ultima_leitura_em: null, ultima_leitura_ok: null, ultima_leitura_erro: null, ultima_leitura_resumo: null, rodando_desde: null, atualizado_em: '2026-12-23T10:00:00.654321+00:00' };

let empresas = [EMPRESA_ACN, EMPRESA_DETECH];
let docs = DOCS_COM_PRONTAS;
let modoLeitura = 'ok';      // 'ok' | 'erro' (a leitura da configuração e da espera)
let modoXml = 'ok';          // 'ok' | 'erro' | 'faltando'
let guardou = false;         // depois de "Guardar", as notas aparecem entre as guardadas
let respostaDaFuncao = { status: 200, body: { resultados: [{ empresa: 'ACN', ok: true, resumo: 'ACN: 1 nota(s) lida(s).' }] } };
let modoMarcar = 'ok';       // 'ok' | 'erro'
let modoConfig = 'ok';       // 'ok' | 'desatualizado'
let modoReabrir = 'ok';      // 'ok' | 'erro'
let canceladasTrazidas = [];  // as notas já guardadas que o fornecedor cancelou depois
let modoCanceladas = 'ok';   // 'ok' | 'erro'
const consultasDaEspera = [];  // as URLs lidas da espera, para conferir o limite de dias

const simular = (url) => {
  const certo = (body) => ({ status: 200, body });
  const boom = { status: 500, body: { message: 'boom', code: 'XX000' } };
  if (/\/rest\/v1\/emissor_empresas\?/.test(url)) return modoLeitura === 'erro' ? boom : certo(empresas);
  if (/\/rest\/v1\/emissor_documentos\?/.test(url) && /trazida_em=not\.is\.null/.test(url)) return modoCanceladas === 'erro' ? boom : certo(canceladasTrazidas);
  if (/\/rest\/v1\/emissor_documentos\?/.test(url)) { consultasDaEspera.push(url); return modoLeitura === 'erro' ? boom : certo(docs); }
  if (/\/rest\/v1\/emissor_documentos_xml\?/.test(url)) {
    if (modoXml === 'erro') return boom;
    const ids = Object.keys(XMLS).filter(i => url.includes(i));
    return certo(ids.filter(i => modoXml !== 'faltando' || i !== 'd2').map(i => ({ documento_id: i, xml: XMLS[i] })));
  }
  if (/\/rest\/v1\/fiscal_emitentes\?/.test(url)) return certo([{ id: 'e1', codigo: 'ACN', razao_social: 'ACN', cnpj: ACN, crt: 3, ativo: true, uf: 'SC' }, { id: 'e2', codigo: 'DETECH', razao_social: 'DETECH', cnpj: DETECH, crt: 1, ativo: true, uf: 'SC' }]);
  if (/\/rest\/v1\/fiscal_entradas\?/.test(url)) return certo(guardou ? [K1, K2].map((c, i) => ({ id: 'n' + i, chave: c, emitente_cnpj: FORNECEDOR, emitente_nome: 'ALFA PECAS INVENTADA LTDA', emitente_uf: 'SP', modelo: '55', serie: 1, numero: 11 + i, emissao_dia: '2026-11-20', destinatario_doc: ACN, empresa: 'ACN', natureza: 'VENDA', fin_nfe: '1', autorizada: true, cstat: '100', qtd_itens: 2, qtd_parcelas: 1, bloqueios: 0, alertas: 0, regras: [], arquivo: c + '.xml', inf_adicional: '' })) : []);
  if (/rpc\/fiscal_entradas_cfops/.test(url)) return certo({});
  if (/\/rest\/v1\/fiscal_(entradas_[a-z_]+|ctes[a-z_]*|servicos[a-z_]*)\?/.test(url)) return certo([]);
  return null;
};
const gravar = (url) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/fiscal_entrada_guardar/.test(url)) { guardou = true; return { status: 200, body: { novas: 2, atualizadas: 0, repetidas: 0, eventos_novos: 0, eventos_repetidos: 0, eventos_sem_nota: 0, ligadas_auto: 0, recusadas: [] } }; }
  if (/rpc\/emissor_marcar_trazidas/.test(url)) return modoMarcar === 'erro' ? { status: 400, body: { message: 'FM001: Você não tem permissão para lançar notas de entrada.', code: 'P0001' } } : { status: 200, body: 2 };
  if (/rpc\/emissor_reabrir/.test(url)) return modoReabrir === 'erro' ? { status: 400, body: { message: 'FO050: Só o Admin reabre as notas com tentativas esgotadas.', code: 'P0001' } } : { status: 200, body: 3 };
  if (/rpc\/emissor_empresa_gravar/.test(url)) return modoConfig === 'desatualizado' ? { status: 400, body: { message: 'FE003: Outra pessoa mudou esta configuração antes. Leia de novo.', code: 'P0001' } } : { status: 200, body: EMPRESA_ACN };
  if (/functions\/v1\/emissor-recebidas/.test(url)) return respostaDaFuncao;
  return null;
};

const texto = (page) => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const painel = (page) => page.evaluate(() => (document.querySelector('[data-teste="painel-emissor"]')?.innerText || '').replace(/\s+/g, ' ').trim());
const botao = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('[data-teste="painel-emissor"] button')].find(x => (x.innerText || '').trim().startsWith(r)); return b ? { existe: true, desligado: b.disabled, texto: b.innerText.trim() } : { existe: false }; }, rotulo);
const clicar = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('[data-teste="painel-emissor"] button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b) b.click(); return !!b; }, rotulo);
const botoesDaLinha = (page, empresa) => page.evaluate((e) => { const tr = [...document.querySelectorAll('[data-teste="painel-emissor"] tbody tr')].find(x => x.querySelector('td strong')?.innerText === e); return tr ? [...tr.querySelectorAll('button')].map(b => b.innerText.trim()) : null; }, empresa);
const clicarNaLinha = (page, empresa, rotulo) => page.evaluate((e, r) => { const tr = [...document.querySelectorAll('[data-teste="painel-emissor"] tbody tr')].find(x => x.querySelector('td strong')?.innerText === e); const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim().startsWith(r)); if (b) b.click(); return !!b; }, empresa, rotulo);
const digitarNaJanela = async (page, texto) => { await page.waitForSelector('.acn-dialogo-campo', { timeout: 5000 }); await page.focus('.acn-dialogo-campo'); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (texto) await page.type('.acn-dialogo-campo', texto); await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo-btn')].find(x => (x.innerText || '').trim() === 'Confirmar'); b && b.click(); }); };
const responderPergunta = async (page, aceitar) => { await page.waitForSelector('.acn-confirm-ok, .acn-dialogo button, [role="dialog"] button', { timeout: 5000 }).catch(() => {}); return page.evaluate((a) => { const bs = [...document.querySelectorAll('[role="dialog"] button, .acn-dialogo button, .acn-confirm button')]; const b = bs.find(x => a ? /^(ok|sim(, continuar)?|confirmar|continuar)$/i.test(x.innerText.trim()) : /^(cancelar|não|nao)$/i.test(x.innerText.trim())); if (b) b.click(); return !!b; }, aceitar); };
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };
const gravacoesDe = (gravacoes, padrao, desde = 0) => gravacoes.slice(desde).filter(g => padrao.test(g.url));

const abrirAba = async (page) => {
  await page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForSelector('[data-teste="painel-emissor"]', { timeout: 30000 });
  await page.waitForFunction(() => !/Lendo a configuração/.test(document.querySelector('[data-teste="painel-emissor"]')?.innerText || ''), { timeout: 20000 });
  await espera(400);
};

(async () => {
  const ctx = await abrir({ simular: (url) => simular(url), escritaSimulada: (url) => gravar(url), preflightLocal: /\/functions\/v1\/emissor-recebidas/ });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // ═══ E1: o painel e o botão ═══
    await abrirAba(page);
    let p = await painel(page);
    confere('E1: o painel aparece na aba Notas de entrada, com as duas empresas', /Notas do emissor/.test(p) && /ACN/.test(p) && /DETECH/.test(p), p.slice(0, 400));
    confere('E1: diz que há 2 notas prontas (a de teste, a cancelada, a sem ciência e a esperando o XML não contam)', /2 notas prontas para trazer/.test(p), p.slice(0, 300));
    let b = await botao(page, 'Trazer do emissor');
    confere('E1: o botão traz o número e está ligado', b.existe && !b.desligado && /\(2\)/.test(b.texto), JSON.stringify(b));
    confere('E1: a espera da ACN diz o que cada nota espera', /2 prontas · 1 esperando o XML · 1 sem ciência · 1 cancelada ou denegada/.test(p), p.slice(0, 600));
    confere('E1: a ACN está lendo (verde) e a DETECH desligada (neutra)', /Lendo/.test(p) && /Desligada/.test(p) && /Produção/.test(p) && /Teste/.test(p));
    confere('E1: a nota do ambiente de teste aparece só como informação da DETECH? não: é da ACN e fica à parte', /Do ambiente teste: 1 pronta \(teste: não entram nas notas\)/.test(p), p.slice(0, 700));
    // o próprio sistema encerra o "Ver como" ao abrir; isso não é gravação de nota
    const seus = () => gravacoes.filter(g => !/rpc\/ver_como_encerrar/.test(g.url));
    confere('E1: só olhar não grava nada', seus().length === 0, JSON.stringify(seus().map(g => g.url)));
    confere('E1: sem rolagem lateral', await semRolagemLateral(page));
    await foto(page, 'e1-painel');

    // ═══ E2: Trazer leva os XMLs para a lista (não grava) ═══
    let antes = gravacoes.length;
    await clicar(page, 'Trazer do emissor'); await espera(1500);
    let t = await texto(page);
    confere('E2: a tela avisa que as notas foram para a lista e que só "Guardar" as grava', /2 nota\(s\) do emissor foram para a lista abaixo/.test(t) && /Guardar/.test(t), t.slice(0, 500));
    confere('E2: as duas notas aparecem lidas, prontas para guardar', /Prontas para guardar\s*2/.test(t) && /Arquivos lidos\s*2/.test(t), t.slice(0, 900));
    confere('E2: trazer NÃO grava nota nenhuma', gravacoesDe(gravacoes, /rpc\/(fiscal_entrada_guardar|emissor_)/, antes).length === 0, JSON.stringify(gravacoes.slice(antes).map(g => g.url)));
    await foto(page, 'e2-trazidas');

    // ═══ E3: Guardar grava as notas e DEPOIS tira da espera, só as que ficaram guardadas ═══
    antes = gravacoes.length;
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-guardar button')].find(x => (x.innerText || '').trim().startsWith('Guardar')); b && b.click(); });
    await page.waitForFunction(() => /Guardado:/.test(document.querySelector('.acn-main')?.innerText || ''), { timeout: 20000 }).catch(() => {});
    await espera(1200);
    const guardas = gravacoesDe(gravacoes, /rpc\/fiscal_entrada_guardar/, antes);
    const marcas = gravacoesDe(gravacoes, /rpc\/emissor_marcar_trazidas/, antes);
    confere('E3: Guardar grava as duas notas numa chamada só', guardas.length === 1 && JSON.parse(guardas[0].corpo).p_notas.length === 2, JSON.stringify(guardas.map(g => g.corpo?.slice(0, 120))));
    confere('E3: depois de guardar, as duas chaves saem da espera (e só elas)', marcas.length === 1 && JSON.stringify(JSON.parse(marcas[0].corpo).p_chaves.sort()) === JSON.stringify([K1, K2].sort()), JSON.stringify(marcas.map(m => m.corpo)));
    confere('E3: a marca vem DEPOIS da gravação das notas', gravacoes.findIndex(g => /rpc\/fiscal_entrada_guardar/.test(g.url)) < gravacoes.findIndex(g => /rpc\/emissor_marcar_trazidas/.test(g.url)));

    // ═══ E4: se marcar falhar, a tela avisa e nada é perdido ═══
    guardou = false; modoMarcar = 'erro';
    await abrirAba(page); await clicar(page, 'Trazer do emissor'); await espera(1500);
    antes = gravacoes.length;
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-guardar button')].find(x => (x.innerText || '').trim().startsWith('Guardar')); b && b.click(); });
    await page.waitForFunction(() => document.body.innerText.includes('Falha ao tirar da espera'), { timeout: 20000 }).catch(() => {});
    confere('E4: marcar que falha vira aviso vermelho dizendo que guardar de novo não duplica', /Falha ao tirar da espera do emissor as notas/.test(await page.evaluate(() => document.body.innerText)) && /não duplica/.test(await page.evaluate(() => document.body.innerText)));
    modoMarcar = 'ok';

    // ═══ E5: XML que falta é erro, não "sem notas" ═══
    guardou = false; modoXml = 'faltando';
    await abrirAba(page);
    antes = gravacoes.length;
    await clicar(page, 'Trazer do emissor'); await espera(1500);
    p = await painel(page);
    confere('E5: pronta que veio sem XML barra tudo e diz quantas', /Falha ao trazer as notas do emissor: 1 nota\(s\) pronta\(s\) vieram sem o XML/.test(p), p.slice(0, 500));
    confere('E5: nenhuma nota foi para a lista', !/Arquivos lidos/.test(await texto(page)));
    modoXml = 'ok';

    // ═══ E6: a leitura da configuração que falha ═══
    modoLeitura = 'erro';
    await abrirAba(page);
    p = await painel(page);
    confere('E6: leitura recusada diz que não foi possível ler (nunca "nenhuma empresa ligada")', /Não foi possível ler a configuração do emissor/.test(p) && /Tentar de novo/.test(p) && !/Nenhuma empresa está ligada/.test(p), p.slice(0, 400));
    b = await botao(page, 'Trazer do emissor');
    confere('E6: o botão fica desligado', b.existe && b.desligado);
    modoLeitura = 'ok';

    // ═══ E7: Ler agora e a função que ainda não existe ═══
    await abrirAba(page);
    respostaDaFuncao = { status: 404, body: { message: 'Requested function was not found' } };
    antes = gravacoes.length;
    await clicar(page, 'Ler agora'); await espera(1500);
    p = await painel(page);
    confere('E7: função ainda não publicada (404) vira frase clara', /A leitura automática ainda não foi publicada/.test(p), p.slice(0, 400));
    confere('E7: o pedido foi só { acao: "rodar" } (sem token, sem dado da pessoa)', gravacoesDe(gravacoes, /functions\/v1\/emissor-recebidas/, antes).length === 1 && JSON.stringify(JSON.parse(gravacoesDe(gravacoes, /functions\/v1\/emissor-recebidas/, antes)[0].corpo)) === '{"acao":"rodar"}');
    respostaDaFuncao = { status: 200, body: { resultados: [{ empresa: 'ACN', ok: false, erro: 'O emissor recusou o token desta empresa (confira o token e o ambiente).', resumo: 'ACN: O emissor recusou o token desta empresa (confira o token e o ambiente).' }] } };
    await clicar(page, 'Ler agora'); await espera(1500);
    p = await painel(page);
    confere('E7: empresa que falhou aparece em vermelho com o motivo', /Falha ao ler as notas do emissor\. ACN: O emissor recusou o token/.test(p), p.slice(0, 500));
    respostaDaFuncao = { status: 200, body: { resultados: [{ empresa: 'ACN', ok: true, resumo: 'ACN: 1 nota(s) lida(s).' }] } };
    await clicar(page, 'Ler agora'); await espera(1500);
    confere('E7: leitura boa mostra o resumo', /ACN: 1 nota\(s\) lida\(s\)\./.test(await painel(page)));

    // ═══ E8: o Admin configura (a trava vai por cima da pergunta) ═══
    await abrirAba(page);
    const botoes = await botoesDaLinha(page, 'DETECH');
    confere('E8: o Admin vê Ligar, Ciência, Informar validade e Mudar para produção na linha da DETECH', JSON.stringify(botoes) === JSON.stringify(['Ligar', 'Ciência: manual', 'Informar validade', 'Mudar para produção']), JSON.stringify(botoes));
    antes = gravacoes.length;
    await clicarNaLinha(page, 'DETECH', 'Ligar'); await espera(400);
    const respondeu = await responderPergunta(page, false); await espera(600);
    confere('E8: a pergunta de confirmação aparece e cancelar NÃO grava', respondeu && gravacoesDe(gravacoes, /rpc\/emissor_empresa_gravar/, antes).length === 0);
    await clicarNaLinha(page, 'DETECH', 'Ligar'); await espera(400);
    await responderPergunta(page, true); await espera(1200);
    const cfg = gravacoesDe(gravacoes, /rpc\/emissor_empresa_gravar/, antes);
    const corpoCfg = cfg[0] ? JSON.parse(cfg[0].corpo).p : null;
    confere('E8: confirmar manda a empresa, o carimbo que a tela leu e só a mudança pedida', cfg.length === 1 && corpoCfg.empresa === 'DETECH' && corpoCfg.receber === true && corpoCfg.atualizado_em === EMPRESA_DETECH.atualizado_em && !('ambiente' in corpoCfg) && !('ciencia_automatica' in corpoCfg), JSON.stringify(corpoCfg));
    modoConfig = 'desatualizado';
    await clicarNaLinha(page, 'ACN', 'Desligar'); await espera(400); await responderPergunta(page, true); await espera(1200);
    p = await painel(page);
    confere('E8: carimbo velho (outra pessoa mexeu) diz isso e manda conferir', /Não foi possível mudar a configuração: Outra pessoa mudou esta configuração antes\. Leia de novo\. A tela foi atualizada/.test(p), p.slice(0, 500));
    modoConfig = 'ok';
    await foto(page, 'e8-admin');

    // ═══ E11: a validade do certificado (F2) ═══
    await abrirAba(page);
    p = await painel(page);
    const certAcn = await page.evaluate(() => (document.querySelector('[data-teste="certificado-ACN"]')?.innerText || '').replace(/\s+/g, ' '));
    const certDetech = await page.evaluate(() => (document.querySelector('[data-teste="certificado-DETECH"]')?.innerText || '').replace(/\s+/g, ' '));
    confere('E11: o certificado da ACN vence em 12 dias: selo vermelho e a data', /Vence em 12 dias/.test(certAcn) && /Renove e envie o novo no painel do emissor/.test(certAcn), certAcn);
    confere('E11: a DETECH sem data diz que a validade não foi informada', /Validade não informada/.test(certDetech), certDetech);
    confere('E11: o topo avisa em vermelho o certificado perto de vencer (só a ACN)', /Certificado digital da ACN: Vence em 12 dias \(/.test(p) && !/Certificado digital da DETECH/.test(p), p.slice(0, 500));
    const selo = await page.evaluate(() => document.querySelector('[data-teste="certificado-ACN"] .acn-selo')?.getAttribute('data-acn-familia') || '');
    confere('E11: o selo do certificado perto de vencer é da família erro (vermelho)', selo === 'erro', selo);
    await foto(page, 'e11-certificado');

    // ═══ E12: o Admin informa a validade (a janela de digitar já é a confirmação) ═══
    antes = gravacoes.length;
    await clicarNaLinha(page, 'DETECH', 'Informar validade'); await espera(300);
    await digitarNaJanela(page, '31/02/2027'); await espera(600);
    p = await painel(page);
    confere('E12: data que não existe é recusada na tela, com a frase certa, e nada é gravado', /Não foi possível guardar a validade: A validade do certificado precisa ser uma data real/.test(p) && gravacoesDe(gravacoes, /rpc\/emissor_empresa_gravar/, antes).length === 0, p.slice(0, 400));
    await clicarNaLinha(page, 'DETECH', 'Informar validade'); await espera(300);
    await digitarNaJanela(page, '12/03/2027'); await espera(1200);
    const val = gravacoesDe(gravacoes, /rpc\/emissor_empresa_gravar/, antes);
    const corpoVal = val[0] ? JSON.parse(val[0].corpo).p : null;
    confere('E12: a data certa vai ao banco em AAAA-MM-DD, com o carimbo que a tela leu e só ela', val.length === 1 && corpoVal.empresa === 'DETECH' && corpoVal.certificado_valido_ate === '2027-03-12' && corpoVal.atualizado_em === EMPRESA_DETECH.atualizado_em && Object.keys(corpoVal).length === 3, JSON.stringify(corpoVal));
    confere('E12: sem pergunta de confirmação (a janela de digitar já era a confirmação)', !(await page.$('.acn-dialogo')));
    antes = gravacoes.length;
    await clicarNaLinha(page, 'ACN', 'Mudar validade'); await espera(300);
    const preenchido = await page.$eval('.acn-dialogo-campo', e => e.value);
    confere('E12: ao mudar, a janela já traz a data de hoje guardada em dia/mês/ano', /^\d{2}\/\d{2}\/\d{4}$/.test(preenchido), preenchido);
    await digitarNaJanela(page, ''); await espera(1200);
    const lim = gravacoesDe(gravacoes, /rpc\/emissor_empresa_gravar/, antes);
    confere('E12: vazio limpa a validade (vai null)', lim.length === 1 && JSON.parse(lim[0].corpo).p.certificado_valido_ate === null, JSON.stringify(lim.map(g => g.corpo)));
    await clicarNaLinha(page, 'ACN', 'Mudar validade'); await espera(300);
    await page.keyboard.press('Escape'); await espera(300);
    confere('E12: cancelar a janela não grava', gravacoesDe(gravacoes, /rpc\/emissor_empresa_gravar/, antes).length === 1);
    modoConfig = 'desatualizado';
    await clicarNaLinha(page, 'DETECH', 'Informar validade'); await espera(300);
    await digitarNaJanela(page, '12/03/2027'); await espera(1200);
    p = await painel(page);
    confere('E12: carimbo velho diz que outra pessoa mexeu e manda conferir', /Outra pessoa mudou esta configuração antes/.test(p), p.slice(0, 400));
    modoConfig = 'ok';

    // ═══ E13: notas que pararam aparecem com o motivo, e o Admin reabre (I1 da revisão de 23/12/2026) ═══
    const KP1 = chaveDe(FORNECEDOR, 21), KP2 = chaveDe(FORNECEDOR, 22);
    const docsAntes = docs;
    docs = [...DOCS_COM_PRONTAS,
      doc('p1', KP1, { ciencia_definitiva: true, ciencia_erro: 'O emissor recusou a ciência: não permitido' }),
      doc('p2', KP2, { manifestacao: 'ciencia', xml_tentativas: 24, xml_erro: 'falha de rede: tempo esgotado' })];
    await abrirAba(page);
    p = await painel(page);
    const problemas = await page.evaluate(() => [...document.querySelectorAll('[data-teste="problema-do-emissor"]')].map(x => x.innerText.replace(/\s+/g, ' ')));
    confere('E13: as duas notas que pararam aparecem com o número e o motivo', problemas.length === 2 && /nº 21 .*recusou a ciência.*não permitido/.test(problemas[0]) && /nº 22 .*XML não chegou depois de 24 tentativas.*tempo esgotado/.test(problemas[1]), JSON.stringify(problemas));
    confere('E13: o título diz quantas pararam e que não andam sozinhas', /2 nota\(s\) pararam e não andam sozinhas/.test(p), p.slice(0, 500));
    confere('E13: a espera da ACN conta uma com tentativas esgotadas e uma com ciência recusada', /1 com ciência recusada · 1 com tentativas esgotadas/.test(p), p.slice(0, 900));
    antes = gravacoes.length;
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="painel-emissor"] button')].find(x => (x.innerText || '').trim().startsWith('Tentar de novo (ACN)')); b && b.click(); });
    await espera(300); await responderPergunta(page, true); await espera(1200);
    const reab = gravacoesDe(gravacoes, /rpc\/emissor_reabrir/, antes);
    confere('E13: o Admin pede para tentar de novo e vai só a empresa', reab.length === 1 && JSON.stringify(JSON.parse(reab[0].corpo)) === '{"p_empresa":"ACN"}', JSON.stringify(reab.map(g => g.corpo)));
    confere('E13: a tela diz quantas voltaram para a fila', /3 nota\(s\) de ACN voltaram para a fila/.test(await painel(page)));
    modoReabrir = 'erro';
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="painel-emissor"] button')].find(x => (x.innerText || '').trim().startsWith('Tentar de novo (ACN)')); b && b.click(); });
    await espera(300); await responderPergunta(page, true); await espera(1200);
    confere('E13: reabrir que falha diz o motivo em vermelho', /Não foi possível reabrir as notas: Só o Admin reabre/.test(await painel(page)));
    modoReabrir = 'ok';
    docs = docsAntes;

    // ═══ E14: nota já guardada e cancelada depois; leitura com limite de dias (I4 e I6) ═══
    canceladasTrazidas = [{ empresa: 'ACN', chave: chaveDe(FORNECEDOR, 31), emitente_nome: 'ALFA PECAS INVENTADA LTDA', cancelada_em: '2026-12-11T09:00:00-03:00' }];
    await abrirAba(page);
    p = await painel(page);
    confere('E14: a nota que o fornecedor cancelou depois de guardada vira alerta vermelho com o que fazer', /A nota nº 31 de ALFA PECAS INVENTADA LTDA \(ACN\), que você já guardou, foi cancelada pelo fornecedor em 11\/12\/2026/.test(p) && /Solte o XML do cancelamento/.test(p), p.slice(0, 600));
    modoCanceladas = 'erro';
    await abrirAba(page);
    p = await painel(page);
    confere('E14: a leitura das canceladas que falha NÃO vira "nenhuma cancelada": diz que não conseguiu conferir', /Não foi possível conferir se alguma nota que você já guardou foi cancelada pelo fornecedor/.test(p), p.slice(0, 600));
    modoCanceladas = 'ok'; canceladasTrazidas = [];
    const alguma = consultasDaEspera.find(u => /recebida_em=gte\./.test(decodeURIComponent(u)));
    confere('E14: a leitura da espera pede só os últimos 150 dias (recebida_em maior ou igual)', !!alguma, consultasDaEspera.slice(-1)[0]);
    if (alguma) {
      const dia = decodeURIComponent(alguma).match(/recebida_em=gte\.(\d{4}-\d{2}-\d{2})/)[1];
      const dias = Math.round((Date.now() - Date.parse(dia)) / 86400000);
      confere('E14: o limite é de uns 150 dias', dias >= 149 && dias <= 151, String(dias));
    }

    // ═══ E15: frete e nota de serviço (24/12/2026) ═══
    const chaveCte = chaveDe(FORNECEDOR, 41);
    empresas = [{ ...EMPRESA_ACN, receber_cte: true, receber_nfse: true }, EMPRESA_DETECH];
    docs = [...DOCS_COM_PRONTAS, doc('c1', chaveCte, { tipo: 'cte', manifestacao: 'nenhuma', xml_em: '2026-12-23T10:00:00+00:00' }), doc('c2', chaveDe(FORNECEDOR, 42), { tipo: 'cte' })];
    await abrirAba(page);
    p = await painel(page);
    confere('E15: o frete pronto entra na conta e a frase diz que vai junto', /Trazer do emissor \(3\)/.test(p) && /incluindo 1 frete \(CT-e\)/.test(p), p.slice(0, 600));
    confere('E15: o frete sem XML fica esperando, sem pedir ciência', /2 esperando o XML/.test(p), p.slice(0, 900));
    confere('E15: a linha diz o que a empresa lê', /Lê notas, frete, serviço/.test(p), p.slice(0, 900));
    antes = gravacoes.length;
    await clicarNaLinha(page, 'ACN', 'Frete: lendo'); await espera(400); await responderPergunta(page, true); await espera(1200);
    const fr = gravacoesDe(gravacoes, /rpc\/emissor_empresa_gravar/, antes);
    const corpoFr = fr[0] ? JSON.parse(fr[0].corpo).p : null;
    confere('E15: parar de ler o frete manda só essa chave', fr.length === 1 && corpoFr.receber_cte === false && !('receber' in corpoFr) && !('receber_nfse' in corpoFr), JSON.stringify(corpoFr));
    empresas = [EMPRESA_ACN, EMPRESA_DETECH]; docs = DOCS_COM_PRONTAS;

    // ═══ E9: quem não é Admin não vê os botões de configurar ═══
    const ctx2 = await abrir({ preflightLocal: /\/functions\/v1\/emissor-recebidas/, usuario: { id: 'u-fiscal', nome: 'PESSOA INVENTADA', email: 'p@teste.local', perfil: 'Almoxarifado', abas_permitidas: ['fiscal'], ver_valores: true }, simular: (url) => simular(url), escritaSimulada: (url) => gravar(url) });
    try {
      docs = [...DOCS_COM_PRONTAS, doc('p1', chaveDe(FORNECEDOR, 21), { ciencia_definitiva: true, ciencia_erro: 'recusada' })];
      await abrirAba(ctx2.page);
      const p2 = await painel(ctx2.page);
      confere('E9: sem ser Admin: vê o painel e o botão Trazer, mas não a coluna Configurar nem o botão da validade', /Notas do emissor/.test(p2) && !/Configurar/.test(p2) && !/Informar validade|Mudar validade/.test(p2) && (await botao(ctx2.page, 'Trazer do emissor')).existe, p2.slice(0, 300));
      confere('E9: sem ser Admin: vê a validade do certificado (só não a muda)', /Vence em 12 dias/.test(p2), p2.slice(0, 500));
      confere('E9: sem ser Admin: vê a nota que parou, mas não o botão de tentar de novo', /1 nota\(s\) pararam/.test(p2) && !/Tentar de novo \(ACN\)/.test(p2), p2.slice(0, 500));
      docs = DOCS_COM_PRONTAS;
    } finally { await ctx2.browser.close(); }

    // ═══ E10: celular ═══
    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await abrirAba(page);
    confere('E10: no celular o painel cabe na tela, sem rolagem lateral', await semRolagemLateral(page));
    await foto(page, 'e10-celular');

    confere('sem erros no console nem exceções na página', consoleErros.filter(e => !/Failed to load resource|net::ERR/.test(e)).length === 0 && falhasDePagina.length === 0, JSON.stringify({ consoleErros: consoleErros.slice(0, 3), falhasDePagina: falhasDePagina.slice(0, 3) }));
  } catch (e) { falhas++; console.log('FALHOU  exceção no teste: ' + (e && e.stack || e)); }
  finally { await ctx.browser.close(); }
  console.log(`\n${ok} conferências ok, ${falhas} falha(s).`);
  process.exitCode = falhas ? 1 : 0;
})();
