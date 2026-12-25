// Dados INVENTADOS da Adaptação (visual novo, etapa 5): OPs em cada situação, um lote, OS veiculares, agenda, vouchers e equipes. Nada vai ao banco: quem usa roda com SEM_BANCO=1.
const { uuid, objeto } = require('../teste_enderecos/saida_conjunta_dados.cjs');
const pcp = require('../auditoria_layout/pcp_dados_inventados.cjs');
const dois = n => String(n).padStart(2, '0');
const dia = k => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };
const carimbo = (k, h = 9) => { const d = new Date(); d.setDate(d.getDate() + k); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const TEC = ['Técnico Exemplo Um', 'Técnica Exemplo Dois', 'Técnico Exemplo Três de Sobrenome Comprido'].map((nome, i) => ({ id: uuid(7001 + i), nome, ativo: true, cargo: 'Técnico', departamento: 'PRODUÇÃO', tipo: 'CLT', empresa: 'DETECH' }));
const EQUIPES = [
  { id: uuid(7021), nome: 'Equipe Exemplo Norte', head_line_id: TEC[0].id, head_line_nome: TEC[0].nome, membros: [{ id: TEC[1].id, nome: TEC[1].nome }, { id: TEC[2].id, nome: TEC[2].nome }], ativa: true },
  { id: uuid(7022), nome: 'Equipe Exemplo Sul', head_line_id: TEC[1].id, head_line_nome: TEC[1].nome, membros: [], ativa: true },
];
const base = { ...pcp.T2, pcp_motivo_espera: null, status_almox: 'Kit OK', serralheria_status: null, prioridade_dia: null, modo_execucao: null, responsavel_producao: null, tecnico_producao_id: null, tecnico_producao_2_nome: null, tecnico_producao_2_id: null,
  equipe_id: null, equipe_nome: null, data_inicio_producao: null, pausado: false, data_pausa: null, tempo_pausado_horas: 0, boxes: null, boxes_historico: null, liberado_divulgacao: false, obs_reprovacao_cq: null, data_chegada_veiculo: dia(-3), veiculo_chegou_em: carimbo(-3) };
const op = (n, opl, extra) => ({ ...base, id: uuid(n), opl, opl_norm: opl.toLowerCase(), ...extra });
const andando = (k, extra) => ({ status_geral: 'Em Producao', data_inicio_producao: carimbo(k), modo_execucao: 'individual', responsavel_producao: TEC[0].nome, tecnico_producao_id: TEC[0].id, boxes: ['BOX 03'], ...extra });
const VIAGEM = { id: uuid(7101), titulo: 'Viagem de exemplo', status: 'provisionamento', op_ids: [uuid(7008 + 0)], paradas: [], historico: [], vinculos: [], equipe: [] };
const O = {
  atrasada: op(7201, 'A8001.2612', { status_geral: 'Aguardando Inicio Producao', data_prevista_entrega: dia(-4), prioridade_dia: 1, seriais_equipamentos: 'SIRENE: SN-EXEMPLO-1' }),
  hoje: op(7202, 'A8002.2612', { ...andando(-2), data_prevista_entrega: dia(0), liberado_divulgacao: true, cliente_nome: 'PREFEITURA DE VALE AZUL' }),
  pausada: op(7203, 'A8003.2612', { ...andando(-1), data_prevista_entrega: dia(1), pausado: true, data_pausa: carimbo(-1, 10), modo_execucao: 'dupla', tecnico_producao_2_nome: TEC[1].nome, tecnico_producao_2_id: TEC[1].id, boxes: null }),
  semDono: op(7204, 'A8004.2612', { ...andando(-1), data_prevista_entrega: dia(5), modo_execucao: null, responsavel_producao: null, tecnico_producao_id: null, serralheria_status: 'Em Andamento', servico_serralheria: true }),
  retrabalho: op(7205, 'A8005.2612', { status_geral: 'Retrabalho', data_prevista_entrega: dia(6), obs_reprovacao_cq: 'Fio da sirene solto atrás do painel', cq_auditor: 'Auditora Exemplo', responsavel_producao: TEC[1].nome, modo_execucao: 'individual' }),
  refazendo: op(7206, 'A8006.2612', { status_geral: 'Em Retrabalho', data_inicio_retrabalho: carimbo(-1), tempo_retrabalho_horas: 2.5, data_prevista_entrega: dia(20), obs_reprovacao_cq: 'Barra torta', cq_auditor: 'Auditora Exemplo', modo_execucao: 'equipe', equipe_id: EQUIPES[0].id, equipe_nome: EQUIPES[0].nome, responsavel_producao: TEC[0].nome, boxes: ['BOX 05', 'BOX 06'] }),
  semPrazo: op(7207, 'A8007.2612', { status_geral: 'Aguardando Inicio Producao', data_prevista_entrega: null, data_chegada_veiculo: dia(2), veiculo_chegou_em: null, cliente_nome: 'GUARDA DE PORTO NOVO' }),
  externa: op(7208, 'A8008.2612', { status_geral: 'Aguardando Inicio Producao', fluxo_entrega: 'adaptacao_externa', data_prevista_entrega: dia(15) }),
  esperaViagem: op(7209, 'A8009.2612', { status_geral: 'Aguardando Inicio Producao', fluxo_entrega: 'adaptacao_externa', data_prevista_entrega: dia(15) }),
  envio: op(7210, 'A8010.2612', { status_geral: 'Aguardando Inicio Producao', fluxo_entrega: 'envio_material', data_prevista_entrega: dia(9) }),
};
VIAGEM.op_ids = [O.externa.id];
const VIAGEM2 = { ...VIAGEM, id: uuid(7102), status: 'em_aprovacao', op_ids: [O.esperaViagem.id] };
const LOTE = [1, 2, 3, 4].map(n => op(7300 + n, `A8020.2612/0${n}`, { ...(n > 2 ? andando(-1) : { status_geral: 'Aguardando Inicio Producao' }), data_prevista_entrega: dia(3), chassi: '9BGEXEMPLO000000' + n, placa: 'EXE0A0' + n, cliente_nome: 'TRANSPORTES HORIZONTE' }));
const TODAS = [...Object.values(O), ...LOTE];
const os = (n, status, extra) => ({ id: uuid(7400 + n), numero_os: `OS-900${n}/2026`, status, is_manutencao_veicular: true, cliente_nome: 'PREFEITURA DE VALE AZUL', equipamento_nome: 'Viatura Fiat Toro', marca: 'FIAT', modelo: 'TORO', veiculo_modelo: 'FIAT TORO', chassi: '9BDEXEMPLO00000' + n, numero_serie: '9BDEXEMPLO00000' + n,
  tipo_avaliacao: 'Presencial', cobranca: 'cobrada', defeito_reclamado: 'Sirene falha quando chove', observacoes: 'Cliente pede urgência', itens_cotacao: [{ codigo: '900', descricao: 'Sirene de exemplo', quantidade: 1, valor_unitario: 350 }], valor_orcamento: 350, materiais_utilizados: null,
  data_abertura: carimbo(-10 - n), data_provisionamento: null, periodo_provisionamento: null, criado_por_email: null, revisao_pendente: false, quem_executa: null, ...extra });
const ORDENS = [
  os(1, 'Em Provisionamento'), os(2, 'Aguardando Aceite SAC', { data_provisionamento: dia(3), periodo_provisionamento: 'Tarde' }), os(3, 'Provisionada', { data_provisionamento: dia(-6), periodo_provisionamento: 'Manhã' }), os(4, 'Aguardando Início', { data_provisionamento: dia(0) }),
  os(5, 'Verificação e Orçamento'), os(6, 'Aguardando Aprovação Cliente'), os(7, 'Em Manutenção', { tecnico_responsavel: TEC[0].nome, modo_execucao: 'individual' }), os(8, 'Em Execução', { tecnico_responsavel: TEC[0].nome, modo_execucao: 'equipe', equipe_nome: EQUIPES[0].nome, revisao_pendente: true, data_inicio_manutencao: carimbo(-1), modelo: null, chassi: null }),
];
const PARA_AGENDAR = [op(7501, 'A8501.2612', { status_geral: 'Aguardando Agendamento Manutenção' }), op(7502, 'A8502.2612', { status_geral: 'Aguardando Agendamento Manutenção', modelo: null, chassi: null })];
const AGENDADA = op(7503, 'A8503.2612', { status_geral: 'Manutenção Agendada' });
const AGENDA = [['Manhã', 0], ['Tarde', 1]].map(([periodo, k], n) => ({ id: uuid(7510 + n), opl_id: AGENDADA.id, numero_opl: AGENDADA.opl, chassi: '9BDAGENDA0000' + n, cliente_nome: 'GUARDA DE PORTO NOVO', modelo: 'FIAT TORO', data_agendamento: dia(k), periodo, observacoes: 'Trazer a chave reserva', agendado_por: 'Gerente Exemplo', participantes: [] }));
const TIPOS = ['Lavagem', 'Guincho'].map((nome, i) => ({ id: uuid(7601 + i), nome }));
const VOUCHERS = [1, 2].map(n => ({ id: uuid(7610 + n), tipo_servico: 'Lavagem', numero_pvop: 'A8002.2612', data_servico: dia(-n), prestador: 'Prestador Exemplo', autorizado_por: 'Gerente Exemplo', criado_por: 'Gerente Exemplo', itens_voucher: [{ placa_chassi: 'EXE0A01', modelo: 'TORO', valor: 80 }], valor_total: 80, criado_em: carimbo(-n) }));

function simular(url, r) {
  let u; try { u = decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch { u = String(url); }
  const obj = objeto(r), t = (u.match(/\/rest\/v1\/([a-z_]+)\?/) || [])[1];
  if (t === 'oples') {
    if (/status_geral=in\./.test(u) && /Em Retrabalho/.test(u) && /select=\*/.test(u)) return { body: TODAS };
    if (/Agendamento Manuten/.test(u)) return { body: [...PARA_AGENDAR, AGENDADA] };
    if (/pausa_comercial_em=not\.is\.null/.test(u)) return { body: [] };
    const uma = TODAS.find(o => u.includes('id=eq.' + o.id) || u.includes('opl=eq.' + o.opl)); if (uma) return { body: obj ? uma : [uma] };
  }
  if (t === 'producao_equipes') return { body: EQUIPES };
  if (t === 'rh_funcionarios_basico') return { body: TEC };
  if (t === 'viagens') return { body: obj ? VIAGEM : [VIAGEM, VIAGEM2] };
  if (t === 'sac_ordens_servico') return { body: /data_provisionamento=not/.test(u) ? ORDENS.filter(o => o.data_provisionamento) : obj ? ORDENS[0] : ORDENS };
  if (t === 'agendamentos_manutencao') return { body: AGENDA };
  if (t === 'tipos_servico_voucher') return { body: TIPOS };
  if (t === 'vouchers_servico') return { body: VOUCHERS };
  if (t === 'responsaveis_producao') return { body: [{ id: uuid(7701), tipo: 'os', papel: 'responsavel', tecnico_nome: TEC[0].nome }, { id: uuid(7702), tipo: 'os', papel: 'apoio', tecnico_nome: TEC[1].nome }] };
  if (t === 'opl_anexos') return { body: [{ id: uuid(7711), opl_id: O.atrasada.id, nome: 'Desenho de exemplo.pdf', tipo: 'documento', setor: 'Comercial', url: 'privado:opl-anexos/exemplo.pdf', criado_em: carimbo(-3) }] };
  if (t === 'analise_setores') return { body: [{ id: uuid(7721), setor: 'Producao', status: 'pendente', solicitacao_id: uuid(7722), analise_solicitacoes: { id: uuid(7722), origem: 'crm', origem_id: uuid(7723), origem_titulo: 'Processo de exemplo', origem_numero: '123', criado_por: 'Vendedora Exemplo', criado_em: carimbo(-1), status: 'em_andamento' } }] };
  if (t === 'demandas_setoriais' && !/opl_id=|liberacao_parcial/.test(u)) return { body: obj ? null : [{ id: uuid(7731), setor_destino: 'Producao', setor_origem: 'PCP', numero_opl: 'A8002.2612', descricao: 'Conferir o suporte', status: 'Pendente', criado_em: carimbo(-1), data_solicitacao: carimbo(-1) }] };
  if (['demandas_avulsas', 'pcp_pedidos_compra', 'engenharia_desenvolvimento', 'demandas_setoriais', 'logs_movimentacao_opl', 'op_devolucoes'].includes(t)) return { body: obj ? null : [] };
  return pcp.simular(url, r);
}
module.exports = { simular, O, LOTE, TODAS, ORDENS, EQUIPES, TEC, AGENDA, PARA_AGENDAR, VOUCHERS, TIPOS, dia };
