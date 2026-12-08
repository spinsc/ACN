// "Copiar card" do Comercial (08/12/2026), com cards INVENTADOS e toda gravação bloqueada.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_copiar_card.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };

const LEAD = { id: '11111111-0000-4000-8000-000000000001', funil: 'venda_direta', nome: 'Lead', tipo: 'estimativa', ordem: 1, cor: '#888', is_final: false };
const GANHO = { id: '11111111-0000-4000-8000-000000000002', funil: 'venda_direta', nome: 'Empenhado', tipo: 'ganho', ordem: 2, cor: '#383', is_final: true };
const CARD = {
  id: 'cccccccc-1111-4000-8000-000000000001', funil: 'venda_direta', titulo: 'ZZTESTE Viaturas Palhoça', estagio_id: GANHO.id, tipo_licitacao: 'ordinaria',
  orgao: 'ZZTESTE Órgão', numero_edital: '12/2026', valor_registrado: 280000.5, faturamento_empresa: 'Detech', responsavel_nome: 'ZZTESTE Vendedor',
  nome_contato: 'ZZTESTE Contato', contato: '(48) 99999-0000', contato_email: 'contato@zzteste.invalid', participantes: [], cliente_id: 'eeeeeeee-1111-4000-8000-000000000001',
  numero_pv: '9999', numero_proposta: 'P-77', data_sessao: '2026-11-10', prox_contato: '2026-12-09', temperatura: 'quente', motivo_perda: 'x',
  tipo_negocio: null, veiculo_modelo: 'Duster', quantidade: '3', local_instalacao: 'Matriz', ctrl_ordem_servico: 'OS-1', ctrl_prazo_garantia: '24 MESES',
  areas_livres: [{ id: 'a1', titulo: 'Obs', html: '<p>ZZ</p>' }], sub_status: 'andamento', posicao: 0, criado_em: '2026-11-01T12:00:00Z', atualizado_em: '2026-12-01T12:00:00Z',
};

const simular = (url) => {
  if (url.includes('/rest/v1/clientes?') && url.includes(CARD.cliente_id)) return { body: { id: CARD.cliente_id, nome: 'ZZTESTE Cliente da Cópia' } };
  if (url.includes('/rest/v1/crm_estagios_funil')) return { body: [LEAD, GANHO] };
  if (url.includes('/rest/v1/crm_oportunidades?')) return { body: url.includes('limit=1') || url.includes('numero_pv=eq') ? [] : [CARD] };
  return null;
};
const escritaSimulada = (url) => (url.includes('/rest/v1/crm_oportunidades') ? { status: 201, body: { id: 'dddddddd-1111-4000-8000-000000000009' } } : { status: 201, body: [] });

(async () => {
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  const { page, browser, gravacoes } = t;
  try {
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('ZZTESTE Viaturas'), { timeout: 60000 }); await espera(1500);

    await page.evaluate(() => document.querySelector('.acn-crm-card [aria-label="Ações do cartão"]').click()); await espera(600);
    const itens = await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"], .acn-menu-item')].map(b => b.innerText.trim()));
    confere(itens.includes('Copiar card'), 'o menu ⋯ tem Copiar card', itens);
    await page.screenshot({ path: path.join(FOTOS, 'copiar-1-menu.png') });
    await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"], .acn-menu-item')].find(b => b.innerText.trim() === 'Copiar card').click()); await espera(1500);

    const janela = await page.evaluate(() => {
      const d = document.querySelector('.acn-crm-op');
      return d ? { texto: d.innerText.replace(/\s+/g, ' '), valores: [...d.querySelectorAll('input, select')].map(i => i.value) } : null;
    });
    confere(!!janela && janela.texto.includes('Copiar card') && janela.texto.includes('Cópia de ZZTESTE Viaturas Palhoça'), 'abre a janela dizendo de quem é a cópia', janela && janela.texto.slice(0, 200));
    for (const v of ['ZZTESTE Viaturas Palhoça (cópia)', '280.000,50', 'ZZTESTE Contato', '(48) 99999-0000', 'Detech', 'ZZTESTE Cliente da Cópia']) confere(janela.valores.includes(v), 'a janela vem com ' + v, janela.valores);
    confere(!janela.valores.includes('9999') && !janela.valores.includes('2026-12-09'), 'sem PV nem próximo contato', janela.valores);
    confere(!gravacoes.some(g => g.url.includes('crm_oportunidades')), 'abrir a cópia não grava nada');
    await page.screenshot({ path: path.join(FOTOS, 'copiar-2-janela.png') });

    gravacoes.length = 0;
    await page.evaluate(() => [...document.querySelectorAll('.acn-crm-op .acn-modal-rodape button')].find(b => b.innerText.trim() === 'Salvar').click()); await espera(2500);
    const g = gravacoes.find(x => x.url.includes('/rest/v1/crm_oportunidades'));
    confere(!!g && g.metodo !== 'PATCH', 'salvar cria um card novo (não altera o original)', g && [g.metodo, g.url]);
    const c = g ? [].concat(JSON.parse(g.corpo))[0] : {};
    confere(c.estagio_id === LEAD.id && c.funil === 'venda_direta', 'entra na primeira coluna', [c.estagio_id, c.funil]);
    confere(c.titulo === 'ZZTESTE Viaturas Palhoça (cópia)' && c.valor_registrado === 280000.5 && c.orgao === 'ZZTESTE Órgão' && c.faturamento_empresa === 'Detech' && c.cliente_id === CARD.cliente_id, 'leva os dados da janela', c);
    confere(c.veiculo_modelo === 'Duster' && c.quantidade === '3' && c.local_instalacao === 'Matriz' && c.ctrl_prazo_garantia === '24 MESES' && Array.isArray(c.areas_livres), 'leva o que a janela não mostra', c);
    const naoVai = ['id', 'numero_pv', 'numero_proposta', 'temperatura', 'ctrl_ordem_servico'].filter(k => c[k] !== undefined && c[k] !== null);
    confere(naoVai.length === 0 && !c.data_sessao && !c.prox_contato && !c.motivo_perda, 'não leva PV, proposta, datas, temperatura nem perda', [naoVai, c.data_sessao, c.prox_contato, c.motivo_perda]);

    // depois da cópia, "Nova venda direta" abre vazia
    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.innerText.trim() === 'Nova venda direta').click()); await espera(800);
    const nova = await page.evaluate(() => { const d = document.querySelector('.acn-crm-op'); return { texto: d.innerText.replace(/\s+/g, ' ').slice(0, 80), valores: [...d.querySelectorAll('input')].map(i => i.value).filter(Boolean) }; });
    confere(nova.texto.includes('Nova Venda Direta') && !nova.texto.includes('Cópia de') && nova.valores.length === 0, 'a venda nova não herda a cópia', nova);
    confere(t.falhasDePagina.length === 0, 'sem erro de página', t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
