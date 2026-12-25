// Teste de NAVEGADOR dos seis itens do financeiro/fiscal (25/12/2026). Tudo INVENTADO; nenhuma gravação chega ao banco (as que a tela faz são respondidas aqui).
// Rodar da raiz, com o servidor desta pasta de pé:  SEM_BANCO=1 BASE=http://localhost:5188/ACN/ FOTOS=<pasta> NODE_PATH=<puppeteer-core> node ferramentas/teste_fiscal/teste_seis_itens_tela.cjs
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const certo = (body) => ({ status: 200, body });
const hoje = new Date(); const mes0 = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
const limpo = (s) => String(s || '').replace(/\s+/g, ' ').trim();

let seq = 0;
const tit = (o) => ({
  id: 'id-' + (++seq), numero: 'TP-9100' + seq, empresa: 'ACN', origem: 'nota_parcela', chave: 'K' + seq, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, fornecedor_id: null,
  credor_nome: 'ALFA PECAS INVENTADA', credor_doc: '99999999000188', entre_empresas: false, nota_numero: 5000 + seq, nota_serie: 1, emissao_dia: '2026-12-01', vencimento: '2026-12-30',
  vencimento_original: '2026-12-30', vencimento_a_confirmar: false, valor: 100, situacao: 'aberto', antes_do_inicio: false, ajustado_em: null, cancelado_em: null, cancelado_motivo: null,
  cancelado_origem: null, criado_em: '2026-12-05T10:00:00Z', atualizado_em: '2026-12-05T10:00:00Z', tipo_nota: null, pedidos: [], ...o,
});
const TITULOS = [
  tit({ emissao_dia: '2026-11-10', criado_em: '2026-12-20T10:00:00Z' }),
  tit({ emissao_dia: '2026-12-02' }),
  tit({ origem: 'avulso', chave: 'A1', descricao: 'Peça da OP', competencia: '2026-12-01', referente_tipo: 'op', referente_id: 'o1', valor: 50, rateio: [], criado_em: '2026-12-02T10:00:00Z' }),
];
const FECHAMENTOS = [{ id: 'f1', ano: 2026, mes: 11, fechado_em: '2026-12-10T12:00:00Z', fechado_por_email: null, fechado_por_nome: 'Fulana Inventada', reaberto_em: null, reaberto_por_email: null, reaberto_por_nome: null, motivo_reabertura: null }];
const FORNECEDORES = { fornecedores: [{ documento: '99999999000188', nome: 'ALFA PECAS INVENTADA', contas: 2, total: 200, com_pedido: 0, centro_custo_id: null, passa_pelo_compras: null, atualizado_em: null, atualizado_por_nome: null }], centros: [{ id: 'cc1', codigo: 'TESTE-001', nome: 'CENTRO INVENTADO' }] };

const CHAVE_CTE = '42261200000000000000570010000012341000000010';
const CTES = [{ id: 'c1', chave: CHAVE_CTE, numero: 1234, serie: 1, emissao_dia: '2026-12-20', emitente_nome: 'TRANSPORTES AGUIA INVENTADA', emitente_cnpj: '33333333000133', empresa: 'ACN', pago_por_nos: true, autorizada: true, so_pdf: false, nfe_chaves: [], origem: 'Palhoça - SC', destino: 'Lages - SC', tomador_nome: 'ACN', regras: [] }];
let ligacoes = [];
const FRETE = { id: 'fr1', status: 'Entregue', direcao: 'outbound', descricao: null, destino: 'Lages/SC', origem: null, transportadora: 'Águia Transportes', numero_cte: null, data_coleta: '2026-12-19', data_entrega: null, criado_em: '2026-12-18T00:00:00Z', referente: 'OP A9001', valor: 500 };

const MOVS_EMPRESA = [
  { id: 'm1', item_id: 'it1', item_codigo: '77', item_nome: 'CABO INVENTADO', tipo: 'entrada', motivo: 'compra_recebida', quantidade: 10, saldo_anterior: 0, saldo_depois: 10, empresa: 'ACN', vinculo_id: null, vinculo_descricao: null, criado_em: '2026-12-01T10:00:00Z' },
  { id: 'm2', item_id: 'it1', item_codigo: '77', item_nome: 'CABO INVENTADO', tipo: 'saida', motivo: 'kiting', quantidade: 4, saldo_anterior: 10, saldo_depois: 6, empresa: 'DETECH', vinculo_id: 'o1', vinculo_descricao: 'OP D9002', criado_em: '2026-12-03T10:00:00Z' },
];
const MOVS_OP = [{ vinculo_id: 'o1', item_id: 'i1', tipo: 'saida', motivo: 'kiting', quantidade: 2 }, { vinculo_id: 'o1', item_id: 'i2', tipo: 'saida', motivo: 'kiting', quantidade: 1 }, { vinculo_id: 'o1', item_id: 'i3', tipo: 'saida', motivo: 'kiting', quantidade: 1 }];
const escritas = [];

const simular = (url, r) => {
  let u = url; try { u = decodeURIComponent(url); } catch { /* segue */ }
  if (/rpc\/financeiro_titulos_ler/.test(u)) {
    const corpo = JSON.parse(r.postData() || '{}');
    const lista = corpo.p_ids ? TITULOS.filter(t => corpo.p_ids.includes(t.id)).map(t => ({ ...t, historico: [], nota: null })) : TITULOS;
    return certo({ titulos: lista, hoje: `${mes0}-25`, inicio: '2026-12-01', eu: { admin: true, gerente: true } });
  }
  if (/rpc\/financeiro_previsoes_ler/.test(u)) return certo({ pode: true, hoje: `${mes0}-25`, inicio: '2026-12-01', previsoes: [] });
  if (/rpc\/financeiro_fornecedores_das_notas/.test(u)) return certo(FORNECEDORES);
  if (/\/rest\/v1\/centro_custo_fechamentos/.test(u)) return certo(FECHAMENTOS);
  if (/rpc\/fiscal_cte_fretes_ler/.test(u)) return certo({ tolerancia: 2, ligacoes, fretes: [FRETE] });
  if (/\/rest\/v1\/fiscal_ctes_valores/.test(u)) return certo([{ chave: CHAVE_CTE, valor_prestacao: 520, valor_receber: 520, valor_icms: 0, valor_carga: 0 }]);
  if (/\/rest\/v1\/fiscal_ctes_eventos/.test(u)) return certo([]);
  if (/\/rest\/v1\/fiscal_ctes\?/.test(u)) return certo(CTES);
  if (/\/rest\/v1\/estoque_movimentos\?.*motivo=eq\.kiting/.test(u)) return certo(MOVS_OP);
  if (/\/rest\/v1\/estoque_movimentos/.test(u)) return certo(MOVS_EMPRESA);
  if (/\/rest\/v1\/oples\?.*tempo_producao_horas/.test(u)) return certo([{ id: 'o1', opl: 'A9001', cliente_nome: 'CLIENTE INVENTADO', status_geral: 'Faturado', tipo_projeto: 'Sinalização', fluxo_entrega: null, data_emissao_nf: `${mes0}-10T12:00:00Z`, tempo_producao_horas: 12.5, valor_total: null }]);
  if (/\/rest\/v1\/oples_valores/.test(u)) return certo([{ op_id: 'o1', valor_total: 5000, valor_mao_de_obra: null, valor_mao_de_obra_serralheria: null, frete_cobrado: null }]);
  if (/\/rest\/v1\/pcp_pedidos_compra_valores/.test(u)) return certo([{ pedido_id: 'p1', valor_compra: 1000 }]);
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(u)) return certo([{ id: 'p1', numero_pedido: 'PC-00999', descricao_material: 'Inventado', fornecedor: 'X', status_compra: 'Comprado', valor_compra: null, centro_custo_id: null, data_criacao: `${mes0}-02T10:00:00Z`, vinculo_tipo: 'op', vinculo_id: 'o1', vinculo_descricao: 'OP A9001', itens: [{ item_id: 'i2' }] }]);
  if (/\/rest\/v1\/pcp_pedidos_faturamento/.test(u)) return certo([]);
  if (/\/rest\/v1\/centros_custo(\?|$)/.test(u)) return certo([{ id: 'cc1', codigo: 'TESTE-001', nome: 'CENTRO INVENTADO', ativo: true }]);
  if (/\/rest\/v1\/cadastro_itens_valores/.test(u)) return certo(u.includes('f1') ? [{ item_id: 'f1', custo_unit: 10 }] : [{ item_id: 'i1', custo_unit: 100 }]);
  if (/\/rest\/v1\/cadastro_itens\?.*ativo=eq\.true/.test(u)) return certo([{ id: 'f1', codigo: '900', nome: 'SIRENE INVENTADA', marca: null, fornecedor: null, unidade: 'un', moeda: 'REAL', ipi_pct: 0, st_pct: 0, tipo_calculo: 'CUSTO', difal_pct: 0, imposto_pct: 0, compra_multiplo: null }]);
  if (/\/rest\/v1\/cadastro_itens\?.*id=in/.test(u)) return certo([{ id: 'i1', ipi_pct: 0, st_pct: 0, moeda: null }, { id: 'i3', ipi_pct: 0, st_pct: 0, moeda: null }]);
  if (/rpc\/fiscal_custo_das_entradas/.test(u)) return certo({ pode_ler: true, ver_valores: true, linhas: [{ item_id: 'f1', fator: 1, chave: 'c'.repeat(44), n: 1, numero: 1, serie: 1, emissao_dia: '2026-12-20', empresa: 'ACN', fornecedor: 'X', cnpj: '1', tipo: null, codigo: null, unidade: 'un', descricao: 'SIRENE', quantidade: 1, ncm: null, cest: null, cfop: null, origem: null, valor_total: 50, valor_desconto: 0, valor_frete: 0, valor_outras: 0, valor_ipi: 0, valor_st: 0 }] });
  if (/\/rest\/v1\/terceiros_servicos/.test(u)) return certo([{ id: 's1', ligacao_id: 'o1', valor_final: 300 }]);
  if (/\/rest\/v1\/pcp_fretes_valores/.test(u)) return certo([{ frete_id: 'fr9', valor_frete: 150 }]);
  if (/\/rest\/v1\/pcp_fretes\?/.test(u)) return certo([{ id: 'fr9', vinculo_id: 'o1', vinculo_tipo: 'opl', status: 'Entregue', valor_frete: null }]);
  if (/\/rest\/v1\/viagens\?.*custo_real/.test(u)) return certo([{ id: 'v1', op_ids: ['o1', 'o2'], vinculos: [], custo_real: { combustivel: 200 }, status: 'finalizada' }]);
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/rpc\/financeiro_centro_do_fornecedor_gravar/.test(url)) { escritas.push(['centro', JSON.parse(corpo)]); return certo({ ok: true, contas_mudadas: 2, contas_de_mes_fechado: 1 }); }
  if (/rpc\/fiscal_cte_frete_gravar/.test(url)) {
    const p = JSON.parse(corpo).p; escritas.push(['frete', p]);
    ligacoes = p.acao === 'ligar' ? [{ chave: p.chave, frete_id: p.frete_id, ligado_em: `${mes0}-25T12:00:00Z`, por: 'Teste Inventado' }] : [];
    return certo({ ok: true });
  }
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  return null;
};

const abrirEm = async (page, hash) => { await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500); };
const texto = async (page) => limpo(await page.evaluate(() => document.body.innerText));
const clicar = async (page, rotulo, raiz = 'body') => page.evaluate((r, sel) => { const b = [...document.querySelector(sel).querySelectorAll('button')].find(x => x.innerText.trim() === r); if (b) { b.click(); return true; } return false; }, rotulo, raiz);
const foto = async (page, nome) => { if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/${nome}.png` }); };

(async () => {
  const ctx = await abrir({ simular, escritaSimulada });
  const { page, falhasDePagina } = ctx;
  try {
    // 1) mês fechado e centro por fornecedor nas Contas a pagar
    await abrirEm(page, '#/financeiro/contas-a-pagar?mostrar=todos');
    let t = await texto(page);
    confere('A1: a conta que chegou depois do fechamento é marcada em vermelho (e só ela)', (t.match(/Chegou com o mês fechado/g) || []).length === 1, t.slice(0, 300));
    await page.evaluate(() => [...document.querySelectorAll('tr[data-titulo="TP-91001"] button')].pop().click()); await espera(1500);
    t = await texto(page);
    confere('A2: a janela diz o que o mês fechado trava', /O mês de novembro de 2026 está fechado \(fechado por Fulana Inventada\)/.test(t) && /chegou DEPOIS do fechamento/.test(t));
    confere('A3: a janela da conta de nota mostra o centro do fornecedor', /Centro de custo deste fornecedor/i.test(t) && /Sem marca/.test(t));
    await foto(page, 'a1-conta-mes-fechado');
    await page.keyboard.press('Escape'); await clicar(page, 'Fechar', '.modal-overlay'); await espera(600);
    await clicar(page, 'Centros por fornecedor'); await espera(1200);
    await page.select('.modal-overlay select[aria-label="Centro de custo de ALFA PECAS INVENTADA"]', 'cc1'); await espera(200);
    await clicar(page, 'Gravar', '.modal-overlay'); await espera(1200);
    const g = escritas.find(e => e[0] === 'centro')?.[1].p;
    confere('A4: gravar manda o fornecedor, o centro e que não passa pelo Compras', g && g.documento === '99999999000188' && g.centro_custo_id === 'cc1' && g.passa_pelo_compras === false && g.remover === false, JSON.stringify(g));
    confere('A5: a janela diz o resultado', /2 contas de nota atualizadas; 1 de mês fechado ficou como estava/.test(await texto(page)));
    await foto(page, 'a2-centros-por-fornecedor');

    // 2) frete cobrado × cotado nas notas de entrada
    await abrirEm(page, '#/financeiro/entrada');
    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Fretes \(CT-e\)/.test(b.innerText.trim()))?.click()); await espera(1500);
    confere('B1: o conhecimento pago por nós pede para ligar a um frete', await clicar(page, 'Ligar a um frete'));
    await espera(900);
    t = await texto(page);
    confere('B2: o sistema sugere o frete parecido e diz por quê', /mesma transportadora/.test(t) && /mesmo destino/.test(t), t.slice(-500));
    await foto(page, 'b1-ligar-frete');
    await clicar(page, 'Ligar', '.modal-overlay'); await espera(1500);
    const lf = escritas.find(e => e[0] === 'frete')?.[1];
    confere('B3: ligar manda a chave e o frete', lf && lf.acao === 'ligar' && lf.frete_id === 'fr1' && lf.chave === CHAVE_CTE, JSON.stringify(lf));
    confere('B4: a lista mostra a diferença de 4% em vermelho', /Diferente do cotado \+4%/.test(await texto(page)));
    await foto(page, 'b2-frete-ligado');

    // 3) estoque por empresa
    await abrirEm(page, '#/fiscal/estoque-empresa');
    t = await texto(page);
    confere('C1: a DETECH usou 4 do material da ACN, na OP', /CABO INVENTADO/.test(t) && /DETECH usou da ACN: 1/.test(t) && /OP D9002/.test(t), t.slice(0, 500));
    await foto(page, 'c1-estoque-por-empresa');

    // 4) custo e margem por OP
    await abrirEm(page, '#/financeiro/custoop?ver=margem');
    await espera(1500);
    t = await texto(page);
    confere('D1: margem = 5.000 − 1.800 = 3.200 (64%), sem mão de obra, com as horas', /R\$ 3\.200,00/.test(t) && /R\$ 1\.800,00/.test(t) && /64%/.test(t) && /12,5/.test(t), t.slice(0, 900));
    confere('D2: o item sem custo é dito em vermelho e o da compra não conta duas vezes', /1 item\(ns\) sem custo/.test(t) && /Material do kit R\$ 200,00/.test(t));
    confere('D3: o frete pago entra no custo', /Frete R\$\s150,00/.test(t), t.slice(-300));
    await foto(page, 'd1-custo-e-margem');

    // 5) aviso na formação de preços
    await abrirEm(page, '#/formacao-precos');
    const campo = await page.$('input[placeholder="Descrição do item"]');
    if (campo) { await campo.type('SIRENE'); await espera(1200); await page.evaluate(() => [...document.querySelectorAll('.acn-fp-ac-item')].find(x => /SIRENE INVENTADA/.test(x.innerText))?.click()); await espera(2000); }
    t = await texto(page);
    confere('E1: o item do catálogo vendido abaixo da última nota avisa em vermelho', /Vendendo abaixo do custo da última nota/.test(t) && /R\$ ?50,00/.test(t), campo ? t.slice(0, 400) : 'sem o campo de descrição');
    await foto(page, 'e1-formacao');

    confere('Z: nenhuma falha de página', !falhasDePagina.length, falhasDePagina.join(' | '));
  } catch (e) { confere('o teste terminou', false, e.stack); }
  finally { await ctx.browser.close(); console.log(`\n${ok} certas, ${falhas} falhas`); process.exit(falhas ? 1 : 0); }
})();
