// Dados INVENTADOS da Engenharia (etapa 9 do visual novo): projetos, tarefas, demandas e OS veiculares. Nenhum nome, OP ou OS existe.
const dia = d => { const x = new Date(); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const instante = d => { const x = new Date(); x.setTime(x.getTime() + d * 86400000); return x.toISOString(); };
const ler = u => { try { return decodeURIComponent(u); } catch { return u; } };   // a busca por parte do texto leva % solto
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
const hora = (d, h, m = 0) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, m, 0, 0); return x.toISOString(); };
const extra = (n, extra) => ({ id: uuid(400 + n), setor: 'Engenharia', pessoa_nome: 'Ana Projetista', usuario_id: null, inicio: hora(1, 20), fim: hora(1, 22), motivo: 'Terminar o desenho de exemplo', tarefa_id: null, status: 'pendente', registro_direto: false, solicitado_por_nome: 'Ana Projetista', solicitado_por_email: 'ana@exemplo.invalid', aprovador_id: null, aprovador_nome: 'Gerente Exemplo', decidido_por_nome: null, decidido_em: null, resposta: null, criado_em: instante(-1), ...extra });
const EXTRAS = [
  extra(1), extra(2, { pessoa_nome: 'Bruno Desenhista', solicitado_por_nome: 'Bruno Desenhista', solicitado_por_email: 'bruno@exemplo.invalid', inicio: hora(2, 6), fim: hora(2, 7) }),
  extra(3, { status: 'aprovada', inicio: hora(-3, 20), fim: hora(-3, 21), registro_direto: true, decidido_por_nome: 'Gerente Exemplo', decidido_em: instante(-3) }),
  extra(4, { status: 'recusada', inicio: hora(-5, 20), fim: hora(-5, 21), decidido_por_nome: 'Gerente Exemplo', decidido_em: instante(-5), resposta: 'Fica para segunda.' }),
];
const HORAS = [
  tarefa(11, { titulo: 'Desenho em andamento', status: 'em_andamento', data_inicio: hora(-2, 9), observacoes: 'Medida do teto: 1,20 m.', numero_opl: 'A901.2612', opl_id: uuid(701), pausas: [{ motivo: 'reunião', pausado_em: hora(-2, 10), retomado_em: hora(-2, 11) }], tempo_pausado_segundos: 3600, atualizado_em: instante(-2) }),
  tarefa(12, { titulo: 'Desenho pausado e atrasado', status: 'pausada', prazo: dia(-3), data_inicio: hora(-3, 9), pausas: [{ motivo: 'Fim do horário', pausado_em: hora(-3, 19, 45), retomado_em: null, automatica: true }], participantes: [{ id: uuid(800), nome: 'Carla Participante', email: 'carla@exemplo.invalid' }] }),
  tarefa(13, { titulo: 'Tarefa por iniciar', prazo: dia(4), responsavel_nome: 'Bruno Desenhista' }),
  tarefa(14, { titulo: 'Tarefa concluída', status: 'concluida', data_inicio: hora(-4, 9), data_conclusao: hora(-4, 12), tempo_total_segundos: 10800, numero_opl: 'A901.2612', opl_id: uuid(701) }),
];
/** Só para o Desenvolvimento: um projeto em cada situação. */
const DEVS = [
  ...PROJETOS.map((d, i) => (i === 1 ? { ...d, descricao: 'Barra com suporte novo para o teto alto.', anexos: [{ nome: 'croqui-de-exemplo.pdf', url: 'privado:desenvolvimento/x/croqui.pdf' }], historico: [{ em: instante(-20), por: 'Solicitante Exemplo', tipo: 'criada', etapa: null, texto: 'Tipo: Produto novo' }] } : d)),
  projeto(5, { titulo: 'Defletor sem tipo ainda', andando: false, tipo_desenvolvimento: 'a_definir', origem: 'automatico' }),
  projeto(6, { titulo: 'Suporte cancelado', feitas: 1, situacao: 'cancelada', historico: [{ em: instante(-2), por: 'Gerente Exemplo', tipo: 'cancelou', etapa: null, texto: 'cliente desistiu' }] }),
  projeto(7, { titulo: 'Suporte com etapa atrasada', feitas: 1, prevista: dia(-4), numero_opl: 'A902.2612' }),
  projeto(8, { titulo: 'Pedido do PCP de exemplo', origem: 'pcp', numero_opl: 'A903.2612', cliente_nome: 'Prefeitura Exemplo', veiculo_nome: 'Carro de Exemplo', preciso_para: dia(3), opl_ids: [] }),
];
const ITENS_PCP = [
  { id: uuid(501), demanda_id: uuid(8), tipo: 'estrutura', descricao: 'Estrutura da barra no carro novo', item_vendido_id: null, item_vendido_nome: 'Barra de exemplo', situacao: 'pendente', trechos: null, data_inicio: null, data_fim: null, ordem: 1, atualizado_em: instante(-1) },
  { id: uuid(502), demanda_id: uuid(8), tipo: 'desenho', descricao: 'Desenho do suporte', item_vendido_id: null, item_vendido_nome: null, situacao: 'entregue', entregue_por_nome: 'Ana Projetista', trechos: null, data_inicio: null, data_fim: null, ordem: 2, atualizado_em: instante(-1) },
];
/** Só para Horas/Tarefas: outras tarefas, as horas extras e o cliente da OP. */
const simularDev = (u, r) => {
  const url = ler(u), id = (/[?&]id=eq\.([0-9a-f-]+)/.exec(url) || [])[1], um = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || '');
  if (/\/rest\/v1\/engenharia_desenvolvimento\?/.test(url)) { const l = id ? DEVS.filter(x => x.id === id) : DEVS; return { body: um ? (l[0] || null) : l }; }
  if (/\/rest\/v1\/engenharia_desenvolvimento_itens\?/.test(url)) return { body: ITENS_PCP };
  return simular(u, r);
};
const simularHoras = (u, r) => {
  if (!/\/rest\/v1\//.test(u)) return null;
  const url = ler(u), id = (/[?&]id=eq\.([0-9a-f-]+)/.exec(url) || [])[1];
  if (/\/rest\/v1\/engenharia_horas_tarefas\?/.test(url)) return { body: id ? HORAS.filter(x => x.id === id) : HORAS };
  if (/\/rest\/v1\/horas_extras\?/.test(url)) return { body: /status=in/.test(url) ? EXTRAS.filter(x => ['pendente', 'aprovada'].includes(x.status)) : EXTRAS };
  if (/\/rest\/v1\/oples\?/.test(url)) return { body: [{ id: uuid(701), opl: 'A901.2612', cliente_nome: 'Prefeitura Exemplo' }] };
  if (/\/rest\/v1\/engenharia_tarefas_anexos\?/.test(url)) return { body: [{ id: uuid(601), tarefa_id: HORAS[0].id, nome: 'desenho-de-exemplo.pdf', url: 'privado:engenharia-tarefas/x/desenho.pdf', tipo: 'application/pdf', tamanho: 20480, criado_por: 'ana@exemplo.invalid', criado_por_nome: 'Ana Projetista', criado_em: instante(-2) }] };
  return simular(u, r);
};
const simular = (u, r) => {
  if (!/\/rest\/v1\//.test(u)) return null;
  const url = ler(u), id = (/[?&]id=eq\.([0-9a-f-]+)/.exec(url) || [])[1], lista = l => (id ? l.filter(x => x.id === id) : l);
  const um = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || '');
  const dar = l => ({ body: um ? (lista(l)[0] || null) : lista(l) });
  if (/\/rest\/v1\/engenharia_desenvolvimento\?/.test(url)) return dar(PROJETOS);
  if (/\/rest\/v1\/engenharia_horas_tarefas\?/.test(url)) return dar(TAREFAS);
  if (/\/rest\/v1\/demandas_avulsas\?/.test(url) && (/setor=eq\.Engenharia/.test(url) || id)) return dar(DEMANDAS);
  if (/\/rest\/v1\/sac_ordens_servico\?/.test(url)) return dar(OSS);
  return null;
};
module.exports = { PROJETOS, TAREFAS, DEMANDAS, OSS, HORAS, EXTRAS, DEVS, ITENS_PCP, simular, simularHoras, simularDev, dia, uuid, quarta };
