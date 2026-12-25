// Dados INVENTADOS do Almoxarifado e do Telecom › Separação e envio (etapa 4 do visual novo): OPs, pendências, peças e sobras que não existem. Usado por teste_almoxarifado.cjs.
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const id = (g, n) => `00000000-0000-4000-${g}-${String(n).padStart(12, '0')}`;
const ITEM = (n, nome, unidade = 'UN') => ({ item_id: id('8c00', n), nome, codigo: 'E' + (100 + n), unidade });
const SIRENE = ITEM(1, 'Sirene de exemplo 100 W'), BARRA = ITEM(2, 'Barra sinalizadora de exemplo'), CABO = ITEM(3, 'Cabo de exemplo 2,5 mm', 'M'), SUPORTE = ITEM(4, 'Suporte de exemplo com um nome bem comprido para ocupar mais de uma linha da tabela');
const BOM = [{ ...BARRA, quantidade: 1 }, { ...SIRENE, quantidade: 2 }, { ...CABO, quantidade: 12.5 }, { ...SUPORTE, quantidade: 4 }];
const linha = (i, planejado, separado) => ({ ...i, chave: `id:${i.item_id}|${i.unidade.toLowerCase()}`, quantidade: planejado, planejado, separado, obs: '', seriais: '' });
const OP = (n, x) => ({
  id: id('8a00', n), opl: `A9${String(n).padStart(2, '0')}.2612`, opl_norm: `a9${String(n).padStart(2, '0')}.2612`, cliente_nome: `Prefeitura de Exemplo ${n}`, modelo: 'Utilitário Exemplo', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz',
  status_geral: 'Aguardando Almox', status_bom: 'BOM Liberado', status_almox: null, faturamento_empresa: 'ACN', data_entrada: dia(-20), data_chegada_pcp: '2026-12-01T12:00:00Z', data_liberacao_almox: dia(-3) + 'T12:00:00Z', data_prevista_entrega: dia(12),
  itens_vendidos: [{ item_id: SIRENE.item_id, nome: SIRENE.nome, codigo: SIRENE.codigo, quantidade: 1 }], bom_itens: BOM, ...x,
});
const OPS = [
  OP(1, { data_prevista_entrega: dia(-3), obs_liberacao_bom: 'Separar os dois carros em caixas diferentes.', kit_conferencia: { agrupado: true, linhas: [linha(BARRA, 1, 1), linha(SIRENE, 2, 1), linha(CABO, 12.5, 0), linha(SUPORTE, 4, 0)] } }),
  OP(2, { data_prevista_entrega: dia(0) }),
  OP(3, { tipo_projeto: 'Adaptação', fluxo_entrega: 'envio_material', frete_responsavel: 'CIF', data_prevista_entrega: dia(5) }),
  OP(4, { status_geral: 'Aguardando Embalagem', status_almox: 'Kit OK', fluxo_entrega: 'envio_adaptacao_terceiro', data_prevista_entrega: dia(6) }),
  OP(5, { status_almox: 'Falta de Material', obs_almox: '2 un Sirene de exemplo — o fornecedor atrasou', responsavel_almox: 'Pessoa Exemplo', almox_motivo_espera: 'material', almox_motivo_obs: 'chega na quinta', data_prevista_entrega: dia(2) }),
  OP(6, { pausa_comercial_em: dia(-2) + 'T12:00:00Z', pausa_comercial_motivo: 'cliente pediu', data_prevista_entrega: dia(-1) }),
  OP(8, { status_almox: 'Liberado com Pendencia', obs_almox: 'Pendência sanada pelo PCP: peça entregue', data_prevista_entrega: dia(9) }),
  OP(9, { status_bom: null, bom_itens: [], data_prevista_entrega: null }),
  ...[1, 2, 3].map(k => OP(70 + k, { opl: `A907.2612/0${k}`, opl_norm: `a907.2612/0${k}`, cliente_nome: 'Consórcio de Exemplo', data_prevista_entrega: dia(7 + k), status_almox: k === 2 ? 'Falta de Material' : null })),
];
/** Do Telecom: rádio em envio, venda composta já embalada por ele e rádio sem veículo que vai direto. */
const RADIO = [
  OP(31, { tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', frete_responsavel: 'FOB', cliente_nome: 'Shopping de Exemplo', data_prevista_entrega: dia(1), bom_itens: [] }),
  OP(32, { tipo_projeto: 'Radio', data_chegada_pcp: null, veiculo_id: null, status_bom: null, bom_itens: [], cliente_nome: 'Condomínio de Exemplo' }),
  OP(33, { fluxo_entrega: 'envio_material', cliente_nome: 'Guarda de Exemplo', itens_vendidos: [{ nome: 'Rádio de exemplo', quantidade: 2, setor: 'Telecom' }, { nome: 'Barra de exemplo', quantidade: 1, setor: 'Almoxarifado' }],
    envio_partes: { Telecom: { concluida_em: dia(-1) + 'T12:00:00Z', por: 'Pessoa Exemplo', volumes: 2, peso_total: 7 } } }),
];
const PENDENCIA = { id: id('8d00', 1), setor: 'Chicotes', titulo: 'Chicote principal de exemplo', status: 'Pendente', vinculo_id: OPS[1].id, vinculos: [], data_fim: null, atualizado_em: null };
const PRONTA = { ...PENDENCIA, id: id('8d00', 2), titulo: 'Chicote traseiro de exemplo', status: 'Concluída', vinculo_id: OPS[6].id, data_fim: dia(-1) + 'T12:00:00Z' };
const FABRICADA = { id: id('8d00', 9), numero_demanda: 'DS-900', descricao: 'Suporte de exemplo fabricado aqui', setor_destino: 'Serralheria', quantidade: 5, quantidade_produzida: 4, unidade: 'un', data_conclusao: dia(-1), item_id: SUPORTE.item_id, numero_opl: 'A902.2612' };
const SOBRA = { opl_id: id('8a00', 90), opl: 'A990.2612', cliente: 'Cliente Exemplo Cancelado', status: 'Cancelado', status_geral: 'Cancelado', excluida: false, itens: [{ item_id: SIRENE.item_id, codigo: SIRENE.codigo, nome: SIRENE.nome, unidade: 'UN', quantidade: 2 }] };
const FECHADO = OP(95, { status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK', data_kiting: dia(-1) + 'T12:00:00Z', obs_almox: 'tudo conferido' });
const abre = u => { try { return decodeURIComponent(u); } catch { return u; } };
/** `fila` é a lista viva: quem testa uma gravação muda as linhas dela. */
const simularCom = (fila = [...OPS, ...RADIO], extra = () => null) => (url, r) => {
  const u = abre(url), objeto = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || '');
  const feito = extra(u, r); if (feito) return feito;
  if (/\/rpc\/estoque_sobras_de_op/.test(u)) return { body: { ok: true, ops: [SOBRA] } };
  if (/\/demandas_avulsas\?/.test(u) && /setor=in\./.test(u) && !/estoque_creditado/.test(u)) return { body: [PENDENCIA, PRONTA] };
  if (/\/demandas_setoriais\?/.test(u) && /estoque_creditado_em=is\.null/.test(u)) return { body: [FABRICADA] };
  if (/\/cadastro_itens\?/.test(u) && /controla_estoque/.test(u)) return { body: [SIRENE, BARRA, CABO, SUPORTE].map(i => ({ id: i.item_id, codigo: i.codigo, nome: i.nome, unidade: i.unidade, estoque_atual: i === BARRA ? 0 : 500, controla_estoque: i === BARRA || i === SIRENE })) };
  if (/\/oples\?/.test(u)) {
    if (/tempo_almoxarifado_horas/.test(u) && !/select=\*/.test(u)) return { body: [{ tempo_almoxarifado_horas: 2 }, { tempo_almoxarifado_horas: 4 }, { tempo_almoxarifado_horas: 9 }] };
    if (/baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    if (/status_almox=in\./.test(u)) return { body: [FECHADO] };
    if (/Aguardando Cotacao Frete/.test(u)) return { body: [] };
    const um = (u.match(/[?&]id=eq\.([^&]+)/) || [])[1];
    if (um) { const o = [...fila, FECHADO].find(l => l.id === um); return { body: objeto ? o || null : o ? [o] : [] }; }
    const varios = (u.match(/[?&]id=in\.\(([^)]*)\)/) || [])[1];
    if (varios) return { body: fila.filter(o => varios.includes(o.id)) };
    if (/status_geral=in\./.test(u)) return { body: fila };
  }
  return null;
};
module.exports = { OPS, RADIO, FECHADO, SOBRA, FABRICADA, dia, simularCom, simular: simularCom() };
