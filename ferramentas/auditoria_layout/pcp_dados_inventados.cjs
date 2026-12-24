// Dados INVENTADOS para medir o layout da tela do PCP (24/12/2026, PLANO_PCP.md: a medição nos 7 tamanhos que faltava).
// Nada disso vai ao banco: o medidor roda com SEM_BANCO=1 e toda gravação é barrada (lib_enderecos.cjs).
// Os nomes compridos, os selos todos juntos e o lote de 10 são de propósito: é com eles que o layout quebra.
const { uuid, objeto } = require('../teste_enderecos/saida_conjunta_dados.cjs');

const dois = (n) => String(n).padStart(2, '0');
const dia = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };
const carimbo = (k, h = 8) => { const d = new Date(); d.setDate(d.getDate() + k); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const desc = (u) => { try { return decodeURIComponent(String(u).replace(/\+/g, ' ')); } catch { return String(u); } };

// ── cadastro, veículos e estrutura ──────────────────────────────────────────
const CONJ = uuid(5001), SIR = uuid(5002), CHI = uuid(5003), BRA = uuid(5004), PAR = uuid(5005), INT = uuid(5006);
const VEIC = uuid(5101), VEIC_SEM = uuid(5102);
const item = (id, codigo, nome, extra) => ({ id, codigo, nome, unidade: 'UN', categoria: 'PECA', ativo: true, controla_estoque: false, estoque_atual: 0, local_estoque: null, tem_inacabado: false,
  eh_conjunto_instalacao: false, setor_separacao: null, origem_producao: 'comprada', setor_fabricante: null, tem_serial: false, ...extra });
const ITENS = [
  item(CONJ, '1687', 'CONJUNTO ELETRICO', { categoria: 'CONJUNTO', eh_conjunto_instalacao: true }),
  item(SIR, '900', 'SIRENE ELETRONICA DIGITAL 100W COM CONTROLADOR M01 (NOME COMPRIDO DE PROPOSITO)', { controla_estoque: true }),
  item(CHI, '901', 'CHICOTE PRINCIPAL DE INSTALACAO DO CONJUNTO ELETRICO DIANTEIRO E TRASEIRO', { controla_estoque: true, origem_producao: 'interna', setor_fabricante: 'Chicotes' }),
  item(BRA, '902', 'SUPORTE METALICO DE FIXACAO DA BARRA SINALIZADORA NO TETO SEM RACK', { origem_producao: 'interna', setor_fabricante: 'Serralheria' }),
  item(PAR, '903', 'PARAFUSO AUTOBROCANTE 4,8 x 19 MM CABECA SEXTAVADA FLANGEADA ZINCADO', {}),
  item(INT, '225', 'INTERLED2 SINALIZADOR 6 LEDS VERMELHO/BRANCO 12/24V', { controla_estoque: true, tem_serial: true }),
];
const linha = (i, quantidade, extra) => ({ item_id: i.id, nome: i.nome, codigo: i.codigo, unidade: 'UN', quantidade, nao_cadastrado: false, ...extra });
const vend = (i, quantidade = 1) => ({ item_id: i.id, nome: i.nome, quantidade });
const [I_CONJ, I_SIR, I_CHI, I_BRA, I_PAR, I_INT] = ITENS;
const BOM = [
  linha(I_SIR, 2, { pai_item_id: CONJ, pai_nome: 'CONJUNTO ELETRICO' }), linha(I_CHI, 1, { pai_item_id: CONJ, pai_nome: 'CONJUNTO ELETRICO' }),
  linha(I_PAR, 8, { pai_item_id: SIR, pai_nome: I_SIR.nome }), linha(I_BRA, 1, { pai_item_id: SIR, pai_nome: I_SIR.nome }), linha(I_INT, 4),
  linha(I_PAR, 12, { pai_item_id: INT, pai_nome: I_INT.nome }),
];
const VEICULOS = [
  { id: VEIC, tipo: 'carros', marca: 'CHEVROLET', nome: 'S10 HIGH COUNTRY CABINE DUPLA', modelo: '2.8 TURBO DIESEL 4X4 AT 2026' },
  { id: VEIC_SEM, tipo: 'carros', marca: 'VOLKSWAGEN', nome: 'AMAROK V6 HIGHLINE', modelo: '3.0 TDI 4MOTION 2026' },
];
const MATERIAIS = [[SIR, PAR, 4], [SIR, BRA, 1], [SIR, CHI, 1], [INT, PAR, 2]].map(([i, m, q], n) => {
  const mat = ITENS.find((x) => x.id === m);
  return { id: uuid(5200 + n), veiculo_id: VEIC, item_id: i, material_item_id: m, quantidade: q, acao: 'adicionar', opcao_id: null, multiplicar_pergunta_id: null,
    material: { id: m, codigo: mat.codigo, nome: mat.nome, unidade: 'UN', controla_estoque: mat.controla_estoque } };
});

// ── as OPs ──────────────────────────────────────────────────────────────────
const CLIENTES = [
  'SECRETARIA DE ESTADO DA SEGURANCA PUBLICA DE SANTA CATARINA - 12o BATALHAO DE POLICIA MILITAR',
  'PREFEITURA MUNICIPAL DE SAO JOSE DOS CAMPOS NOVOS DO OESTE', 'CONSORCIO INTERMUNICIPAL DE DESENVOLVIMENTO SUSTENTAVEL DO VALE', 'CORPO DE BOMBEIROS MILITAR',
];
const base = { cliente_nome: CLIENTES[0], faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', status_almox: null, status_bom: null,
  bom_itens: [], itens_vendidos: [vend(I_CONJ), vend(I_SIR, 2), vend(I_INT, 4)], frete_responsavel: 'CIF', almox_horas_na_fila: 0, veiculo_id: VEIC, modelo: 'CHEVROLET S10 HIGH COUNTRY CABINE DUPLA 2.8 TURBO DIESEL',
  chassi: '9BG148FK0PC400123', placa: 'ABC1D23', pausa_comercial_em: null, data_chegada_veiculo: null, veiculo_chegou_em: null, data_entrada: carimbo(-9), data_chegada_pcp: carimbo(-9), data_prevista_entrega: dia(12),
  data_liberacao_bom: null, data_liberacao_almox: null, data_recebimento_almox: null, data_kiting: null, obs_almox: null, obs_liberacao_bom: null, pcp_motivo_espera: null, pcp_motivo_obs: null, servico_terceiro: false,
  observacoes_atencao: null, observacoes_comercial: null, resumo_servicos: null, especificacoes: null, serralheria_status: null, envio_partes: null, kit_conferencia: null, vendedor_nome: 'Vendedora Exemplo Sobrenome Comprido' };
const op = (n, opl, extra) => ({ ...base, id: uuid(n), opl, opl_norm: opl.toLowerCase(), ...extra });

const LONGO = 'Cliente quer a sirene no para-choque dianteiro, com o fio passando pela lateral do motor e sem furar o painel. Conferir com o motorista antes de fechar. Plotagem chega depois.';
const T1 = op(5301, 'A9001.2612', { veiculo_id: VEIC_SEM, modelo: 'VOLKSWAGEN AMAROK V6 HIGHLINE 3.0 TDI', data_prevista_entrega: dia(-5), data_chegada_pcp: carimbo(-20), data_entrada: carimbo(-20), veiculo_chegou_em: carimbo(-6),
  chassi: null, placa: null, servico_terceiro: true, observacoes_atencao: 'NAO FURAR O TETO DO VEICULO', observacoes_comercial: LONGO });
const T2 = op(5302, 'A9002.2612', { cliente_nome: CLIENTES[1], bom_itens: BOM, status_bom: 'BOM Liberado', pcp_motivo_espera: 'material', pcp_motivo_obs: 'Esperando a barra sinalizadora do fornecedor que atrasou a entrega',
  obs_liberacao_bom: 'Levar o suporte reforcado e conferir a etiqueta da caixa antes de separar', data_chegada_veiculo: dia(2) });
const T3 = op(5303, 'A9003.2612', { cliente_nome: CLIENTES[2], status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Liberado com Pendencia', status_bom: 'BOM Liberado', bom_itens: BOM, obs_almox: 'Falta o conector e o rele do chicote principal', data_chegada_veiculo: dia(-2), data_kiting: carimbo(-1) });
const T4 = op(5304, 'A9004.2612', { cliente_nome: CLIENTES[3], status_geral: 'Aguardando Almox', status_almox: 'Falta de Material', status_bom: 'BOM Liberado', bom_itens: BOM, obs_almox: 'Faltam 5 metros de cabo 2,5 mm vermelho e 4 terminais', data_kiting: carimbo(-3) });
const T5 = op(5305, 'A9005.2612', { pausa_comercial_em: carimbo(-1), pausa_comercial_motivo: 'Cliente pediu para aguardar a aprovacao do novo orcamento', pausa_comercial_nome: 'Vendedor Exemplo' });
const T18 = op(5318, 'A9018.2612', { cliente_nome: CLIENTES[1], tipo_projeto: 'Adaptação' });
const LOTE = Array.from({ length: 10 }, (_, k) => op(5400 + k, `A9006.2612/${dois(k + 1)}`, { cliente_nome: CLIENTES[2], veiculo_id: VEIC_SEM, modelo: 'VOLKSWAGEN AMAROK V6 HIGHLINE', servico_terceiro: k < 4, chassi: k < 5 ? null : base.chassi,
  data_prevista_entrega: dia(20), bom_itens: k < 6 ? BOM.slice(0, 2) : [], status_bom: null }));
const T16 = op(5316, 'D9016.2612', { faturamento_empresa: 'DETECH', tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material', veiculo_id: null, modelo: null, status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK', status_bom: 'BOM Liberado', cliente_nome: CLIENTES[3] });
const T17 = op(5317, 'A9017.2612', { tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', veiculo_id: null, modelo: null, status_geral: 'Aguardando Almox', data_chegada_pcp: null, cliente_nome: CLIENTES[0] });
const TRIAGEM = [T1, T2, T3, T4, T5, T18, ...LOTE, T16, T17];

const LIBERADAS = [
  op(5501, 'A9041.2612/01', { status_geral: 'Aguardando Inicio Producao', data_liberacao_pcp: carimbo(-6), data_prevista_entrega: dia(5), data_chegada_veiculo: dia(2) }),
  op(5502, 'A9041.2612/02', { status_geral: 'Aguardando Inicio Producao', data_liberacao_pcp: carimbo(-5), veiculo_chegou_em: carimbo(-1) }),
  op(5503, 'A9043.2612', { status_geral: 'Aguardando Embalagem', fluxo_entrega: 'envio_material', data_liberacao_pcp: carimbo(-2), cliente_nome: CLIENTES[1] }),
];
const DEVOLVIDA_COMERCIAL = op(5601, 'A9019.2612', { status_geral: 'Devolvida Comercial', cliente_nome: CLIENTES[1], obs_devolucao: 'Faltou o veículo' });
const S1 = op(5701, 'A9051.2612', { serralheria_status: 'Concluido', status_geral: 'Aguardando Almox' });
const S2 = op(5702, 'A9052.2612', { serralheria_status: 'Pendente', status_geral: 'Aguardando Almox', cliente_nome: CLIENTES[2] });
const PENDENTES = [op(5801, 'A9061.2612', { status_geral: 'Aguardando Almox', cliente_nome: CLIENTES[0] }), op(5802, 'A9062.2612', { status_geral: 'Aguardando Almox', cliente_nome: CLIENTES[1] })];
const TODAS = [...TRIAGEM, ...LIBERADAS, DEVOLVIDA_COMERCIAL, S1, S2, ...PENDENTES];

const DEVOLUCOES = [
  { opl_id: T1.id, opl: T1.opl, origem: 'Almoxarifado', destino: 'pcp', categoria: 'item_faltando', motivo: 'Falta o suporte da barra na lista de material', criado_em: carimbo(-4), criado_por_nome: 'Almoxarife Exemplo', itens: null, veiculo_id: VEIC_SEM, veiculo: T1.modelo },
  { opl_id: T1.id, opl: T1.opl, origem: 'Almoxarifado', destino: 'pcp', categoria: 'chicote', motivo: 'O chicote 64 da lista nao instala nesse carro, precisa do 66 descaracterizado', criado_em: carimbo(-2), criado_por_nome: 'Almoxarife Exemplo', itens: [{ chave: CHI, item_id: CHI, nome: I_CHI.nome, codigo: '901' }], veiculo_id: VEIC_SEM, veiculo: T1.modelo },
  { opl_id: T2.id, opl: T2.opl, origem: 'Produção', destino: 'pcp', categoria: 'quantidade', motivo: 'Quantidade de parafusos a menos', criado_em: carimbo(-8), criado_por_nome: 'ZZ', itens: [{ chave: PAR, item_id: PAR, nome: I_PAR.nome, codigo: '903' }], veiculo_id: VEIC, veiculo: T2.modelo },
  { opl_id: T3.id, opl: T3.opl, origem: 'Almoxarifado', destino: 'pcp', categoria: 'outro', motivo: 'Lista com item duplicado', criado_em: carimbo(-12), criado_por_nome: 'ZZ', itens: null, veiculo_id: VEIC, veiculo: T3.modelo },
];

// relatórios (BOM certa e Carga): 60 OPs espalhadas pelas últimas 12 semanas
const HISTORICO = Array.from({ length: 60 }, (_, k) => ({ id: uuid(6000 + k), opl: 'H' + k, veiculo_id: k % 3 ? VEIC : VEIC_SEM, modelo: k % 3 ? T2.modelo : T1.modelo, tipo_projeto: ['Adaptação', 'Ostensiva', 'Reboque', 'Envio de Produto Vendido'][k % 4],
  quantidade: 1 + (k % 4), data_chegada_pcp: carimbo(-(k * 1.4 | 0) - 2), pcp_kiting_em: k % 5 ? carimbo(-(k * 1.4 | 0) - 1) : null, pcp_producao_em: k % 3 ? carimbo(-(k * 1.4 | 0)) : null }));

// pendências (checklist): a compra que não chegou (previsão vencida) e a Serralheria concluída esperando o Almoxarifado
const compra = (n, opId, extra) => ({ id: uuid(n), vinculo_id: opId, vinculo_tipo: 'op', numero_pedido: 'PC-99' + n, numero_oc: 'OC-99-' + n, descricao_material: 'Barra sinalizadora e sirene para a OP, com suportes e chicotes', status_compra: 'Comprado',
  data_prevista_recebimento: dia(-3), data_recebimento_real: null, data_conclusao: null, fornecedor: 'FORNECEDOR COM NOME COMPRIDO LTDA', vencedoras: null, vencedora_id: null, tem_divergencia: false, ...extra });
const PEND_COMPRAS = [compra(61, PENDENTES[0].id)];
const PEND_DEMANDAS = [{ id: uuid(5901), opl_id: PENDENTES[1].id, setor_destino: 'Serralheria', descricao: 'Fabricar o suporte reforcado da barra sinalizadora para o veiculo sem rack', status: 'Concluída', data_conclusao: dia(-1) },
  { id: uuid(5902), opl_id: PENDENTES[0].id, setor_destino: 'Chicotes', descricao: 'Chicote principal', status: 'Em andamento', data_conclusao: null }];
// falta de material: o pedido automático de compra da OP (o bloco "Aguardando PC-…")
const PEDIDOS_DA_FALTA = [{ id: uuid(5903), numero_pedido: 'PC-00412', opl: T4.opl, vinculo_tipo: 'estoque', vinculo_id: CHI, status_compra: 'Aprovado', data_prevista_recebimento: dia(6), vencedoras: null, fornecedor: 'FORNECEDOR', observacoes: 'Prioridade: OP parada', descricao_material: 'Falta para a OP A9004.2612 — CHICOTE' }];

const AVULSAS = [1, 2, 3].map((n) => ({ id: uuid(5950 + n), numero: 100 + n, titulo: n === 1 ? 'Levantar a metragem do cabo de alimentacao para o lote de dez camionetes do consorcio' : 'Demanda geral do PCP ' + n, descricao: LONGO, setor: 'PCP', setor_origem: 'Engenharia',
  status: ['Pendente', 'Em andamento', 'Concluída'][n - 1], prioridade: ['Alta', 'Média', 'Baixa'][n - 1], prazo: dia(n * 2), criado_por_nome: 'Vendedora Exemplo Sobrenome Comprido', responsavel_nome: 'Analista do PCP Exemplo', vinculos: [{ tipo: 'op', id: T1.id, descricao: T1.opl }], itens: [], membros: [], etapas: [], anexos: [], historico: [], criado_em: carimbo(-n) }));

const PEDIDO_DEV = uuid(5960);
const DEV = { id: PEDIDO_DEV, opl_id: T18.id, opl_ids: [T18.id], numero_opl: T18.opl, titulo: 'Desenvolvimento — suporte de sirene para o veículo novo', origem: 'pcp', concluida: false, situacao: 'ativa', preciso_para: dia(3), previsao_entrega: dia(-1), prioridade: 'OP parada', etapas: [], anexos: [], historico: [], mudancas: [] };
const DEV_ITENS = [1, 2, 3].map((n) => ({ id: uuid(5961 + n), desenvolvimento_id: PEDIDO_DEV, situacao: n === 1 ? 'entregue' : 'em_andamento', descricao: 'Item ' + n + ' do desenvolvimento', criado_em: carimbo(-10 + n) }));

const ADM = { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Admin', abas_permitidas: [], ativo: true, ver_valores: true };

function simular(url, r) {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(u)) return null;
  const um = (lista) => { const x = lista.find((o) => u.includes('id=eq.' + o.id)); return x ? { body: obj ? x : [x] } : null; };
  const ids = () => ((u.match(/[?&]id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null/.test(u)) { const pedidas = ids(); return { body: !pedidas.length || pedidas.includes(T5.id) ? [T5] : [] }; }   // a pergunta da pausa é por OP: responder "pausada" para qualquer uma barraria tudo
    if (/bom_itens=not\.is\.null/.test(u)) return { body: [T2, T3] };
    if (/status_geral=eq\.Devolvida Comercial/.test(u)) return { body: [DEVOLVIDA_COMERCIAL] };
    if (/data_chegada_pcp\.gte|pcp_kiting_em=not\.is\.null|pcp_kiting_em=gte|pcp_kiting_em\.gte/.test(u)) return { body: HISTORICO.filter((o) => o.pcp_kiting_em || /data_chegada_pcp/.test(u)) };
    if (/serralheria_status=in\./.test(u)) return { body: [S1, S2] };
    if (/status_almox=in\./.test(u)) return { body: [T4, T3] };
    if (/status_geral=in\./.test(u) && /Aguardando Inicio Producao/.test(u)) return r.method() === 'HEAD' ? { headers: { 'content-range': '0-2/3' } } : { body: LIBERADAS };
    const lista = ids();
    if (lista.length) return { body: TODAS.filter((o) => lista.includes(o.id)) };
    const uma = um(TODAS); if (uma) return uma;
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: TRIAGEM };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/logs_movimentacao_opl\?/.test(u)) {
    if (/status_novo=eq\.Devolvida Comercial/.test(u)) return { body: [{ opl_id: DEVOLVIDA_COMERCIAL.id, setor: 'PCP', usuario_nome: 'Analista do PCP Exemplo', data_hora: carimbo(-4) }] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/op_devolucoes\?/.test(u)) {
    if (/destino=eq\.comercial/.test(u) || /destino=eq\.Comercial/.test(u)) return { body: [{ opl_id: DEVOLVIDA_COMERCIAL.id, opl: DEVOLVIDA_COMERCIAL.opl, categoria: 'falta_veiculo', motivo: 'Falta o veículo do catálogo e a previsão de chegada do carro', criado_em: carimbo(-4), criado_por_nome: 'Analista do PCP Exemplo' }] };
    return { body: DEVOLUCOES };
  }
  if (/\/rest\/v1\/demandas_setoriais\?/.test(u)) {
    if (/liberacao_parcial_bom/.test(u)) return { body: [{ numero_opl: S1.opl }] };
    if (/opl_id=not\.is\.null/.test(u)) return { body: PEND_DEMANDAS };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(u)) {
    if (/vinculo_id=not\.is\.null/.test(u)) return { body: PEND_COMPRAS };
    return { body: PEDIDOS_DA_FALTA };
  }
  if (/\/rest\/v1\/almoxarifado_solicitacoes_reposicao\?/.test(u)) return { body: [1, 2].map((n) => ({ id: uuid(5970 + n), item_id: SIR, item_nome: n === 1 ? I_SIR.nome : I_PAR.nome, quantidade: 25 * n, status: 'Aguardando Liberação PCP', criado_por_nome: 'Almoxarife Exemplo Sobrenome Comprido', criado_em: carimbo(-n) })) };
  if (/\/rest\/v1\/demandas_avulsas\?/.test(u)) {
    if (/setor=in\./.test(u)) return { body: [{ titulo: 'Serralheria — A9002.2612', setor: 'Serralheria', vinculos: [{ tipo: 'op', id: T2.id }], itens: [{ item_id: BRA }] }] };
    return { body: obj ? AVULSAS[0] : AVULSAS };
  }
  if (/\/rest\/v1\/engenharia_desenvolvimento_itens\?/.test(u)) return { body: DEV_ITENS };
  if (/\/rest\/v1\/engenharia_desenvolvimento\?/.test(u)) return { body: obj ? DEV : [DEV] };
  if (/\/rest\/v1\/cadastro_itens\?/.test(u)) {
    if (/ativo=eq\.false/.test(u)) return { body: [] };
    if (/eh_conjunto_instalacao=eq\.true/.test(u)) return { body: [I_CONJ] };
    const lista = ids(); if (lista.length) return { body: ITENS.filter((i) => lista.includes(i.id)) };
    const uma = um(ITENS); if (uma) return uma;
    if (/origem_producao=eq\.interna/.test(u)) return { body: ITENS.filter((i) => i.origem_producao === 'interna') };
    return { body: ITENS };
  }
  if (/\/rest\/v1\/veiculos\?/.test(u)) {
    const v = VEICULOS.find((x) => u.includes('id=eq.' + x.id));
    if (v) return { body: obj ? v : [v] };
    return { body: obj ? { tipo: 'carros' } : VEICULOS };
  }
  if (/\/rest\/v1\/veiculo_item_materiais\?/.test(u)) return { body: u.includes(VEIC_SEM) && !u.includes(VEIC + ',') ? [] : MATERIAIS };
  if (/\/rest\/v1\/vw_estoque_disponivel\?/.test(u)) return { body: ITENS.filter((i) => i.controla_estoque).map((i) => ({ item_id: i.id, nome: i.nome, estoque_atual: 0, reservado: 0, estoque_minimo: null, estoque_ideal: null })) };
  if (/\/rest\/v1\/opl_anexos\?/.test(u)) return { body: [1, 2].map((n) => ({ id: uuid(5980 + n), opl_id: T1.id, nome: n === 1 ? 'Proposta comercial assinada pelo cliente (versao final).pdf' : 'Desenho.pdf', tipo: 'documento', setor: 'Comercial', url: 'privado:opl-anexos/x.pdf', criado_por: 'ZZ' })) };
  if (/\/rest\/v1\/auth_usuarios\?/.test(u) && !obj) return { body: [ADM] };
  if (/\/rest\/v1\//.test(u)) return { body: obj ? null : [] };
  return null;
}

module.exports = { simular, T1, T2, T3, LOTE };
