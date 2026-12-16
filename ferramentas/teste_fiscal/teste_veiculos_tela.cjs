// Teste de NAVEGADOR do controle dos veículos (16/12/2026): a aba "Veículos" do Fiscal e do Financeiro e o quadro da nota de remessa na janela da OP.
// Os carros, as notas e as OPs são INVENTADOS e toda gravação é respondida pelo próprio teste (nada chega ao banco). Rodar com SEM_BANCO=1 em horário de uso.
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento desta pasta de pé, BASE, NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const A = '9BWZZZ377VT000001', B = '9BWZZZ377VT000002', C = '9BWZZZ377VT000003', D = '9BWZZZ377VT000004';
const K = (n) => String(n).repeat(44).slice(0, 44);
// chave com o dígito verificador certo (módulo 11), como a de uma nota de verdade
const chaveBoa = (b43) => { let p = 2, soma = 0; for (let i = 42; i >= 0; i--) { soma += +b43[i] * p; p = p === 9 ? 2 : p + 1; } const d = 11 - (soma % 11); return b43 + (d >= 10 ? 0 : d); };
const K_NOVA = chaveBoa('4226121111111100011155001000000777100000777');
const entrada = (chave, chassi, numero, emitente, x = {}) => ({ chave, chassi, numero, serie: '1', dia: '2026-11-10', emitente, emitente_cnpj: '11111111000111', empresa: 'ACN', autorizada: true, tipo_classificado: null, cfops: ['5901'], cancelada: false, ...x });
const op = (id, opl, chassi, x = {}) => ({ id, opl, chassi, status: 'Em Producao', fluxo: 'adaptacao_matriz', cliente: 'PREFEITURA INVENTADA', numero_nf: null, nf_em: null, empresa: 'ACN', chegou_em: null, criada_em: '2026-11-01', ...x });
const TUDO = {
  entradas: [
    entrada(K(1), A, '101', 'CONCESSIONARIA ALFA'),
    entrada(K(2), B, '202', 'CONCESSIONARIA BETA', { emitente_cnpj: '22222222000122' }),
    entrada(K(3), C, '303', 'CONCESSIONARIA ALFA'),
  ],
  emitidas: [{ chave: K(4), numero: '900', serie: '4', dia: '2026-12-01', empresa: 'ACN', destinatario: 'ALFA', autorizada: true, chassis: [C], refs: [K(3)], cfops: ['5902'], cancelada: false }],
  registros: [],
  ops: [op('o1', 'A9999.2612', A, { status: 'Faturado', numero_nf: '555' }), op('o3', 'A9997.2612', C), op('o4', 'A9996.2612', D)],
};
const OP_INVENTADA = { id: 'o2', opl: 'A9998.2612', chassi: B, fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Producao', tipo_projeto: 'Veicular', cliente_nome: 'PREFEITURA INVENTADA', faturamento_empresa: 'ACN', itens_vendidos: [], bom_itens: [] };
const DA_OP = { entradas: [TUDO.entradas[1]], emitidas: [], registros: [], ops: [op('o2', 'A9998.2612', B)] };

const XML = `<?xml version="1.0"?><nfeProc><NFe><infNFe Id="NFe${K_NOVA}"><ide><nNF>777</nNF><serie>1</serie><dhEmi>2026-12-02T10:00:00-03:00</dhEmi><natOp>Remessa</natOp></ide>
<emit><CNPJ>11111111000111</CNPJ><xNome>CONCESSIONARIA ALFA</xNome></emit><dest><CNPJ>00000000000191</CNPJ></dest>
<det nItem="1"><prod><cProd>1</cProd><xProd>VEICULO CHASSI ${B}</xProd><CFOP>5901</CFOP></prod></det></infNFe></NFe></nfeProc>`;

let modo = 'normal';
const simular = (url) => {
  if (/rpc\/fiscal_veiculos_ler/.test(url)) {
    if (modo === 'erro') return { status: 500, body: { code: 'XX000', message: 'falhou de propósito' } };
    return { body: modo === 'op' ? DA_OP : TUDO };
  }
  if (/\/rest\/v1\/oples\?/.test(url) && /or=\(/.test(url)) return { body: [{ id: 'o7', opl: 'A7777.2612', cliente_nome: 'PREFEITURA INVENTADA', chassi: null, status_geral: 'Em Espera PCP' }] };
  if (/\/rest\/v1\/oples\?/.test(url) && modo === 'op') return { body: /opl_norm|opl=eq|id=eq/.test(url) ? [OP_INVENTADA] : [] };
  if (/\/rest\/v1\/fiscal_emitentes/.test(url)) return { body: [{ codigo: 'ACN', cnpj: '00000000000191', ativo: true }] };
  return null;
};
const escrita = (url, metodo) => {
  if (/rpc\/fiscal_veiculo_registrar/.test(url)) return { body: { id: 'reg-novo', ja_existia: false } };
  if (/rpc\/fiscal_veiculo_cancelar/.test(url)) return { body: { ok: true } };
  if (/\/storage\/v1\/object\//.test(url)) return { body: { Key: 'x', Id: '1' } };
  if (/opl_anexos|audit_log/.test(url)) return { status: 201, body: [] };
  return null;
};

const ir = async (page, hash) => { await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(1500); };
const texto = (page, sel = 'body') => page.$eval(sel, e => e.innerText).catch(() => '');
const clicarTexto = async (page, sel, t) => page.evaluate((s, x) => { const el = [...document.querySelectorAll(s)].find(e => e.textContent.trim().startsWith(x)); if (el) el.click(); return !!el; }, sel, t);
const corpo = (g, re) => g.filter(x => re.test(x.url)).map(x => { try { return JSON.parse(x.corpo); } catch { return x.corpo; } });

(async () => {
  const s = await abrir({ simular, escritaSimulada: escrita });
  const { page, gravacoes, falhasDePagina } = s;
  try {
    await ir(page, '#/fiscal/veiculos');
    let t = await texto(page);
    confere('A aba Veículos do Fiscal abre com os cartões', /Carros com remessa/.test(t) && /Saiu sem retorno/.test(t), t.slice(0, 200));
    const vals = await page.$$eval('.acn-fveic .acn-kpi .val', es => es.map(e => e.textContent));
    confere('Números: 3 carros, 2 sem retorno, 1 saiu sem retorno, 1 sem OP', JSON.stringify(vals) === '["3","2","1","1"]', JSON.stringify(vals));
    const linhas = await page.$$eval('.acn-fveic tbody tr', es => es.map(e => e.innerText.replace(/\s+/g, ' ')));
    confere('Falta o retorno: o faturado vem primeiro e o retornado não aparece', linhas.length === 2 && /OP faturada sem retorno/.test(linhas[0]) && linhas[0].includes(A) && linhas[1].includes(B) && /Sem OP/.test(linhas[1]), JSON.stringify(linhas));
    await foto(page, 'veiculos-fiscal');
    await clicarTexto(page, '.acn-fveic button', 'Tudo');
    await espera(300);
    t = await texto(page, '.acn-fveic tbody');
    confere('Tudo: o que teve retorno mostra a nota 900', /Com retorno/.test(t) && /900/.test(t), t.slice(0, 300));
    confere('O filtro fica no endereço', /mostrar=todas/.test(page.url()), page.url());

    await clicarTexto(page, '.acn-fveic button', 'Por concessionária');
    await espera(300);
    t = await texto(page, '.acn-fveic tbody');
    confere('Por concessionária: Alfa 2 carros, 1 com retorno; Beta 1 faltando', /ALFA\s+2\s+1\s+1\s+1/.test(t) && /BETA\s+1\s+0\s+1\s+0/.test(t), t);

    await clicarTexto(page, '.acn-fveic button', 'OPs sem nota');
    await espera(300);
    t = await texto(page, '.acn-fveic tbody');
    confere('OPs sem nota: só a OP do chassi que não tem nota', /A9996/.test(t) && !/A9999/.test(t), t);
    await clicarTexto(page, '.acn-fveic button', 'Não veio nota');
    await page.waitForSelector('.acn-dialogo-campo', { timeout: 5000 });
    await page.type('.acn-dialogo-campo', 'a concessionaria nao enviou');
    await clicarTexto(page, 'button', 'Confirmar');
    await espera(800);
    const sem = corpo(gravacoes, /fiscal_veiculo_registrar/).at(-1);
    confere('"Não veio nota" grava o motivo na OP certa', sem?.p?.tipo === 'sem_remessa' && sem.p.op_id === 'o4' && /nao enviou/.test(sem.p.motivo), JSON.stringify(sem));

    await clicarTexto(page, '.acn-fveic button', 'Veículos');
    await espera(200);
    await clicarTexto(page, '.acn-fveic button', 'Falta o retorno');
    await espera(300);
    await page.evaluate(() => [...document.querySelectorAll('.acn-fveic tbody tr')][0].querySelector('td:last-child button').click());
    await espera(400);
    confere('O menu da linha oferece informar o retorno', await clicarTexto(page, '[role=menu] button, [role=menuitem]', 'Informar o retorno'));
    await page.waitForSelector('.modal-box input[inputmode=numeric]', { timeout: 5000 });
    await clicarTexto(page, '.modal-box button', 'Salvar');
    await espera(300);
    confere('Sem número não grava e avisa', /Diga o número/.test(await texto(page, '.modal-box')));
    await page.type('.modal-box input[inputmode=numeric]', '950');
    await foto(page, 'veiculos-retorno');
    await clicarTexto(page, '.modal-box button', 'Salvar');
    await espera(800);
    const ret = corpo(gravacoes, /fiscal_veiculo_registrar/).at(-1);
    confere('O retorno digitado vai com chassi, chave da remessa, empresa e dia', ret?.p?.tipo === 'retorno' && ret.p.chassi === A && ret.p.remessa_chave === K(1) && ret.p.empresa === 'ACN' && ret.p.numero === '950' && /^\d{4}-\d{2}-\d{2}$/.test(ret.p.dia), JSON.stringify(ret));
    confere('A janela fecha depois de gravar', !(await page.$('.modal-box input[inputmode=numeric]')));

    await page.click('.acn-fveic-kpi:nth-child(3)');
    await espera(400);
    const soUrgente = await page.$$eval('.acn-fveic tbody tr', es => es.map(e => e.innerText.replace(/\s+/g, ' ')));
    confere('O cartão "Saiu sem retorno" filtra a lista', soUrgente.length === 1 && soUrgente[0].includes(A) && /mostrar=urgentes/.test(page.url()), page.url() + ' ' + JSON.stringify(soUrgente));
    await page.evaluate(() => document.querySelector('.acn-fveic tbody tr td:last-child button').click());
    await espera(400);
    await clicarTexto(page, '[role=menu] button, [role=menuitem]', 'Ligar a uma OP');
    await page.waitForSelector('.acn-fveic-ops li button', { timeout: 8000 }).catch(() => {});
    confere('Ligar a uma OP acha inclusive a OP sem chassi', /A7777/.test(await texto(page, '.acn-fveic-ops')));
    await page.click('.acn-fveic-ops li button').catch(() => {});
    await espera(800);
    const lig = corpo(gravacoes, /fiscal_veiculo_registrar/).at(-1);
    confere('A ligação grava chassi, remessa e OP', lig?.p?.tipo === 'vinculo_op' && lig.p.chassi === A && lig.p.remessa_chave === K(1) && lig.p.op_id === 'o7', JSON.stringify(lig));

    modo = 'erro';
    await clicarTexto(page, '.acn-fveic button', 'Atualizar');
    await espera(800);
    t = await texto(page);
    confere('Leitura recusada: faixa vermelha, não "nenhum carro"', /Não foi possível ler o controle dos veículos/.test(t));
    modo = 'normal';

    await ir(page, '#/financeiro/veiculos');
    confere('O Financeiro tem a mesma aba', /Carros com remessa/.test(await texto(page)));

    await page.setViewport({ width: 375, height: 800, isMobile: true, hasTouch: true });
    await ir(page, '#/fiscal/veiculos');
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    confere('No celular a tela não passa da largura', sobra <= 10, String(sobra));
    await foto(page, 'veiculos-celular');
    await page.setViewport({ width: 1500, height: 900 });

    modo = 'op';
    await ir(page, '#/op/A9998.2612');
    await page.waitForFunction(() => /Nota de remessa do carro/i.test(document.body.innerText), { timeout: 20000 }).catch(() => {});
    await espera(800);
    t = await texto(page);
    confere('A janela da OP mostra a remessa e que falta o retorno', /Remessa nº 202/.test(t) && /Falta o retorno/.test(t), (t.match(/Nota de remessa[\s\S]{0,200}/i) || [''])[0]);
    const arquivo = path.join(os.tmpdir(), 'zz_remessa_777.xml');
    fs.writeFileSync(arquivo, XML);
    const antes = gravacoes.length;
    const campo = await page.$('input[aria-label="Arquivo da nota de remessa"]');
    if (campo) await campo.uploadFile(arquivo);
    await espera(2500);
    const novas = gravacoes.slice(antes);
    const reg = corpo(novas, /fiscal_veiculo_registrar/)[0];
    const anexo = corpo(novas, /opl_anexos/)[0];
    const ordem = novas.map(x => (/storage/.test(x.url) ? 'arquivo' : /opl_anexos/.test(x.url) ? 'anexo' : /fiscal_veiculo_registrar/.test(x.url) ? 'controle' : '')).filter(Boolean);
    confere('Anexar: sobe o arquivo, registra nos anexos da OP e no controle', JSON.stringify(ordem.slice(0, 3)) === '["arquivo","anexo","controle"]', JSON.stringify(ordem));
    confere('O anexo vai como nota de remessa', (Array.isArray(anexo) ? anexo[0] : anexo)?.tipo === 'nota_remessa', JSON.stringify(anexo));
    confere('O controle recebe chave, número, chassi, OP, empresa e natureza', reg?.p?.remessa_chave === K_NOVA && reg.p.numero === '777' && reg.p.chassi === B && reg.p.op_id === 'o2' && reg.p.empresa === 'ACN' && reg.p.natureza === 'industrializacao' && /^privado:opl-anexos\//.test(reg.p.arquivo), JSON.stringify(reg));
    await foto(page, 'veiculos-op');

    confere('Nenhuma falha de página', !falhasDePagina.length, falhasDePagina.join(' | '));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção) ' + e.stack);
  } finally {
    await s.browser.close();
    console.log(`\n${ok} conferências, ${falhas} falha(s)`);
    process.exit(falhas ? 1 : 0);
  }
})();
