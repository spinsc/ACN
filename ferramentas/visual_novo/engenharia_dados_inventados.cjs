// Dados INVENTADOS da Engenharia (etapa 9 do visual novo): projetos, tarefas, demandas e OS veiculares. Nenhum nome, OP ou OS existe.
const dia = d => { const x = new Date(); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const instante = d => { const x = new Date(); x.setTime(x.getTime() + d * 86400000); return x.toISOString(); };
const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NOMES = ['Concepção', 'Criação', 'Desenvolvimento', 'Prototipagem', 'Validação', 'Produção', 'Acabamento', 'Entrega'];
// quarta-feira da semana que vem: três prazos da mesma pessoa no mesmo dia (prazos atropelando)
const quarta = (() => { const x = new Date(); return dia(9 - ((x.getDay() + 6) % 7)); })();
const projeto = (n, { feitas = 0, andando = true, prevista = dia(10), ...extra } = {}) => ({
  id: uuid(n), opl_id: null, numero_opl: null, cliente_nome: null, titulo: 'Projeto ' + n, descricao: 'Projeto de exemplo', origem: 'manual', situacao: 'ativa', tipo_desenvolvimento: 'produto_novo', veiculo_id: null,
  solicitante_nome: 'Solicitante Exemplo', criado_por_nome: 'Solicitante Exemplo', criado_em: instante(-20), atualizado_em: instante(-1), anexos: [], area_livre: null, historico: [], mudancas: [], espera_material: null, concluida: false,
  etapas: NOMES.map((nome, i) => ({ nome, status: i < feitas ? 'concluida' : (i === feitas && andando ? 'em_andamento' : 'pendente'), responsavel: i === feitas && andando ? 'Ana Projetista' : '', data_prevista: i === feitas && andando ? prevista : null, observacoes: [] })),
  ...extra,
});
const PROJETOS = [
  projeto(1, { andando: false, titulo: 'Rack lateral de exemplo' }),
  projeto(2, { feitas: 2, prevista: quarta, titulo: 'Barra sinalizadora de exemplo', numero_opl: 'A901.2612', cliente_nome: 'Prefeitura Exemplo' }),
  projeto(3, { feitas: 1, titulo: 'Suporte pausado pela gerência', situacao: 'pausada' }),
  projeto(4, { feitas: 8, titulo: 'Kit de exemplo concluído', atualizado_em: instante(-3) }),
];
const tarefa = (n, extra) => ({ id: uuid(100 + n), titulo: 'Tarefa ' + n, descricao: null, status: 'nao_iniciada', responsavel_nome: 'Ana Projetista', prazo: null, pausas: [], participantes: [], anexos: [], criado_por_nome: 'Solicitante Exemplo', criado_em: instante(-5), atualizado_em: instante(-1), data_inicio: null, data_conclusao: null, tempo_pausado_segundos: 0, tempo_total_segundos: null, ...extra });
const TAREFAS = [
  tarefa(1, { titulo: 'Desenho atrasado', prazo: dia(-3) }),
  tarefa(2, { titulo: 'Revisar lista em andamento', status: 'em_andamento', data_inicio: instante(-0.1), prazo: quarta }),
  tarefa(3, { titulo: 'Sem prazo nenhum', responsavel_nome: 'Bruno Desenhista' }),
  tarefa(4, { titulo: 'Pausada no almoço', status: 'pausada', data_inicio: instante(-1), pausas: [{ motivo: 'almoço', pausado_em: instante(-0.05), retomado_em: null }], prazo: quarta }),
];
const demanda = (n, extra) => ({ id: uuid(200 + n), setor: 'Engenharia', titulo: 'Demanda ' + n, descricao: 'Demanda de exemplo', status: 'Pendente', prioridade: 'Media', responsavel_nome: 'Bruno Desenhista', prazo: null, trechos: [], etapas: [], informacoes: [], membros: [], anexos: [], criado_por_nome: 'Comercial Exemplo', criado_em: instante(-4), atualizado_em: instante(-1), ...extra });
const DEMANDAS = [
  demanda(1, { titulo: 'Medir o carro do cliente', prazo: `${dia(0)}T15:00:00.000Z` }),
  demanda(2, { titulo: 'Desenho do gabinete', status: 'Em Andamento', data_inicio: instante(-0.05), trechos: [{ de: new Date(Date.now() - 30 * 60000).toISOString(), ate: null }], prazo: `${dia(5)}T15:00:00.000Z` }),
  demanda(3, { titulo: 'Demanda com etapas', responsavel_nome: null, etapas: [{ num: 1, titulo: 'Etapa um', status: 'Pendente', prazo: `${dia(9)}T15:00:00.000Z` }] }),
];
const os = (n, extra) => ({ id: uuid(300 + n), numero_os: `OS-09${n}/2026`, cliente_nome: 'Cliente Exemplo ' + n, modelo: 'Carro de Exemplo', chassi: 'CHASSIEXEMPLO0' + n, status: 'Em Provisionamento', tipo_avaliacao: 'Veicular', data_abertura: instante(-6), acompanhamento_engenharia: true, logs_acompanhamento_eng: [], ...extra });
const OSS = [
  os(1, { logs_acompanhamento_eng: [{ texto: 'Conferir o suporte antes de instalar.', usuario: 'Ana Projetista', hora: instante(-2) }] }),
  os(2, { modelo: '', chassi: null, status: 'Aguardando Aprovação Cliente', tipo_avaliacao: null }),
];
const simular = (u, r) => {
  const url = decodeURIComponent(u), id = (/[?&]id=eq\.([0-9a-f-]+)/.exec(url) || [])[1], lista = l => (id ? l.filter(x => x.id === id) : l);
  const um = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || '');
  const dar = l => ({ body: um ? (lista(l)[0] || null) : lista(l) });
  if (/\/rest\/v1\/engenharia_desenvolvimento\?/.test(url)) return dar(PROJETOS);
  if (/\/rest\/v1\/engenharia_horas_tarefas\?/.test(url)) return dar(TAREFAS);
  if (/\/rest\/v1\/demandas_avulsas\?/.test(url) && (/setor=eq\.Engenharia/.test(url) || id)) return dar(DEMANDAS);
  if (/\/rest\/v1\/sac_ordens_servico\?/.test(url)) return dar(OSS);
  return null;
};
module.exports = { PROJETOS, TAREFAS, DEMANDAS, OSS, simular, dia, uuid, quarta };
