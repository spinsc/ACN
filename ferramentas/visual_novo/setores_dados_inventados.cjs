// Dados INVENTADOS das telas de setor (etapa 7 do visual novo): demandas, OFI e OS que não existem. Usado por teste_setores.cjs.
const ha = h => new Date(Date.now() - h * 3600000).toISOString();
const id = (g, n) => `00000000-0000-4000-${g}-${String(n).padStart(12, '0')}`;
let n = 0;
const D = x => ({ id: id('8100', ++n), numero_demanda: 'DS-' + (900 + n), numero_opl: 'A9' + (10 + n) + '.2612', setor_origem: 'PCP', setor_destino: 'Serralheria', descricao: 'Suporte de exemplo ' + n, status: 'Pendente', data_abertura: ha(30), data_inicio: null, data_conclusao: null, responsavel_nome: null, criado_por_nome: 'Pessoa Exemplo', criado_por: 'pessoa@exemplo.invalid', quantidade: 2, unidade: 'un', item_id: null, pausado: false, data_pausa: null, tempo_pausado_horas: 0, tempo_execucao_horas: null, tipo_solicitacao: null, logs_demanda: [], anexos: null, observacoes_execucao: null, sac_os_id: null, sac_fase: null, prioridade: 'Média', ...x });
const LOG = [{ texto: 'Iniciado. Responsável: Técnico Exemplo', usuario: 'Pessoa Exemplo', hora: ha(20) }];
const SERRALHERIA = [
  D({ descricao: 'Suporte de exemplo com uma descrição bem comprida para ocupar mais de uma linha na lista da serralheria, com medida, furo e acabamento' }),
  D({ descricao: '[AJUSTE] Refazer a furação', data_abertura: ha(70), prioridade: 'Alta' }),
  D({ status: 'Em Andamento', data_inicio: ha(26), responsavel_nome: 'Técnico Exemplo', logs_demanda: LOG, item_id: 'i1', anexos: [{ nome: 'desenho.pdf', url: 'privado:demandas/x.pdf', descricao: 'medidas' }], observacoes_execucao: 'Falta pintar' }),
  D({ status: 'Em Andamento', data_inicio: ha(50), responsavel_nome: 'Técnica Exemplo Dois', pausado: true, data_pausa: ha(20), logs_demanda: LOG }),
  D({ tipo_solicitacao: 'liberacao_parcial_bom', descricao: 'Liberação parcial da lista' }),
  D({ status: 'Concluido', data_inicio: ha(90), data_conclusao: ha(60), tempo_execucao_horas: 6.5, responsavel_nome: 'Técnico Exemplo', logs_demanda: LOG }),
];
const OSS = [['Diagnóstico', 1], ['Aprovado', 2], ['Reprovado', 3], ['Em Execução', 4]].map(([status, k]) => ({ id: id('a100', k), numero_os: 'OS-950' + k + '/2026', status, data_abertura: ha(100), observacoes_lab: null, valor_orcamento: null }));
const LABORATORIO = [
  D({ setor_destino: 'Laboratorio', setor_origem: 'SAC', numero_opl: OSS[0].numero_os, sac_os_id: OSS[0].id, sac_fase: 'diagnostico', descricao: '[SAC-DIAG] Rádio sem áudio' }),
  D({ setor_destino: 'Laboratorio', setor_origem: 'SAC', numero_opl: OSS[0].numero_os, sac_os_id: OSS[0].id, sac_fase: 'diagnostico', descricao: '[SAC-DIAG] Sirene fraca', status: 'Em Andamento', data_inicio: ha(25), responsavel_nome: 'Técnico Exemplo' }),
  D({ setor_destino: 'Laboratorio', setor_origem: 'SAC', numero_opl: OSS[1].numero_os, sac_os_id: OSS[1].id, sac_fase: 'execucao', descricao: '[SAC-EXEC] Trocar alto-falante' }),
  D({ setor_destino: 'Laboratorio', setor_origem: 'SAC', numero_opl: OSS[2].numero_os, sac_os_id: OSS[2].id, sac_fase: 'execucao', descricao: '[SAC-EXEC] Trocar placa' }),
  D({ setor_destino: 'Laboratorio', setor_origem: 'SAC', numero_opl: OSS[3].numero_os, sac_os_id: OSS[3].id, sac_fase: 'execucao', descricao: '[SAC-EXEC] Revisar fonte', status: 'Em Andamento', data_inicio: ha(25), responsavel_nome: 'Técnico Exemplo' }),
];
const COMPRAS = [D({ setor_destino: 'Compras', tipo_solicitacao: 'cotacao', status: 'Em Andamento', data_inicio: ha(25), responsavel_nome: 'Compradora Exemplo', descricao: 'Cotar chapa de exemplo' })];
const TELECOM = [D({ setor_destino: 'Telecom', descricao: 'Programar rádio de exemplo' })];
const POR_SETOR = { Serralheria: SERRALHERIA, Laboratorio: LABORATORIO, Compras: COMPRAS, Telecom: TELECOM, Chicotes: [] };
const OFIS = [{ id: id('b100', 1), numero_ofi: 'OFI-901', setor_destino: 'Serralheria', descricao: 'Chapa de reposição de exemplo', quantidade: '10 un', status: 'Pendente', origem: 'almoxarifado', vinculo_tipo: 'op', vinculo_id: 'x', vinculo_descricao: 'A911.2612 — Cliente Exemplo', criado_em: ha(9) }, { id: id('b100', 2), numero_ofi: 'OFI-902', setor_destino: 'Serralheria', descricao: 'Dobradiça de exemplo', quantidade: '4 un', status: 'Em Andamento', origem: null, vinculo_descricao: null, criado_em: ha(9) }];
const abre = u => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = abre(url), eq = c => (u.match(new RegExp('[?&]' + c + '=eq\\.([^&]*)')) || [])[1], objeto = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || '');
  const um = l => ({ body: objeto ? l[0] || null : l });
  if (/\/rest\/v1\/demandas_setoriais\?/.test(u)) { const s = eq('setor_destino'), i = eq('id'), st = eq('status'); if (i) return um(Object.values(POR_SETOR).flat().filter(d => d.id === i)); if (s) return { body: (POR_SETOR[s] || []).filter(d => !st || d.status === st) }; return null; }
  if (/\/rest\/v1\/ofis\?/.test(u)) { const i = eq('id'); return i ? um(OFIS.filter(o => o.id === i)) : { body: OFIS.filter(o => o.setor_destino === eq('setor_destino')) }; }
  if (/\/rest\/v1\/sac_ordens_servico\?/.test(u) && /[?&]id=in\./.test(u)) return { body: OSS.filter(o => u.includes(o.id)) };
  if (/\/rest\/v1\/centros_custo\?/.test(u)) return { body: [{ id: 'c1', codigo: 'PROD-001', nome: 'Centro de exemplo', ativo: true, pai_id: null, apontavel: true }] };
  if (/\/rest\/v1\/rh_funcionarios_basico\?/.test(u)) return { body: [{ id: 'f1', nome: 'Técnico Exemplo', ativo: true, status: 'Ativo' }] };
  return null;
};
module.exports = { ha, SERRALHERIA, LABORATORIO, COMPRAS, TELECOM, OFIS, OSS, simular };
