// Dados INVENTADOS do Telecom (etapa 6 do visual novo): OPs, viagens, OS, contatos e andamentos que não existem. Usado por teste_telecom.cjs.
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const ha = n => new Date(Date.now() - n * 86400000).toISOString();
const id = (g, n) => `00000000-0000-4000-${g}-${String(n).padStart(12, '0')}`;
let n = 0;
const op = x => ({ id: id('8000', ++n), opl: 'A9' + String(n).padStart(2, '0') + '.2612', cliente_nome: 'Cliente de Exemplo', modelo: 'Hilux', status_geral: 'Em Espera PCP', tipo_projeto: 'Radio', fluxo_entrega: 'adaptacao_matriz', veiculo_id: 'v', data_chegada_pcp: ha(2), data_prevista_entrega: dia(12), itens_vendidos: [{ nome: 'Rádio de exemplo', quantidade: 2, setor: 'Telecom' }], envio_partes: null, partes_adaptacao: null, ...x });
const OPS = [
  op({ cliente_nome: 'Guarda de Exemplo' }),
  op({ cliente_nome: 'Concessionária Exemplo', status_geral: 'Aguardando Almox', data_prevista_entrega: dia(-3) }),
  op({ cliente_nome: 'Prefeitura de Exemplo', status_geral: 'Aguardando Almox', data_prevista_entrega: dia(0) }),
  op({ cliente_nome: 'Defesa Civil Exemplo', modelo: null, veiculo_id: null, fluxo_entrega: 'envio_material', status_geral: 'Aguardando Embalagem', data_chegada_pcp: null }),
  op({ cliente_nome: 'Instalações Exemplo', status_geral: 'Kit OK - Aguardando PCP' }),
  op({ cliente_nome: 'Transportes Exemplo', status_geral: 'Aguardando Inicio Producao' }),
  op({ cliente_nome: 'Câmara de Exemplo', status_geral: 'Em Producao', data_prevista_entrega: null }),
  op({ opl: 'A960.2612', cliente_nome: 'Polícia de Exemplo', fluxo_entrega: 'adaptacao_externa', status_geral: 'Aguardando Inicio Producao' }),
];
const V = (k, x) => ({ id: id('9000', k), titulo: 'Viagem ' + k, status: 'aberta', data_saida: dia(6), op_ids: [], vinculos: [], atendimento_setor: null, ...x });
const VIAGENS = [
  V(1, { titulo: 'Instalação de rádios — Transportes Exemplo', status: 'provisionamento', op_ids: [OPS[5].id] }),
  V(2, { titulo: 'Atendimento — Hospital de Exemplo', status: 'em_aprovacao', data_saida: null, vinculos: [{ tipo: 'os', id: id('a000', 2), descricao: 'OS-9002' }] }),
  V(3, { titulo: 'Visita técnica — Shopping de Exemplo', atendimento_setor: 'Telecom' }),
  V(4, { titulo: 'Viagem de outro setor' }),
];
const OSS = [{ id: id('a000', 1), numero_os: 'OS-9001', cliente_nome: 'Condomínio Exemplo', status: 'Aprovado', viagem_id: null }, { id: id('a000', 2), numero_os: 'OS-9002', cliente_nome: 'Hospital de Exemplo', status: 'Em Execução', viagem_id: null }];
const EST = [['estimativa', 'Estimativa'], ['lead', 'Lead'], ['enviado', 'Enviado'], ['aguardando_empenho', 'Aguardando empenho'], ['ganho', 'Empenhado'], ['faturado', 'Faturado'], ['perdido', 'Perdido'], ['desistencia', 'Desistência']].map(([tipo, nome], i) => ({ id: id('b000', i + 1), nome, tipo, ordem: i + 1 }));
const est = t => EST.find(e => e.tipo === t).id;
let c = 0;
const card = x => ({ id: id('c000', ++c), orgao: 'Shopping Exemplo', titulo: 'Rádios para a segurança', objeto_principal: '10x rádio portátil de exemplo\ncarregador múltiplo', nome_contato: 'Contato Exemplo', contato: '(48) 3000-0000', contato_email: 'contato@exemplo.invalid', valor_registrado: 12500, temperatura: 'morno', prox_contato: dia(5), hora_prox_contato: '14:00:00', numero_pv: null, responsavel_nome: 'Vendedora Exemplo', funil: 'venda_direta', setor_venda: 'telecom', faturamento_empresa: 'ACN', criado_em: ha(20), atualizado_em: ha(1), estagio_id: est('lead'), motivo_perda: null, motivo_desistencia: null, ...x });
const CARDS = [
  card({}),
  card({ orgao: 'Condomínio Atrasado', titulo: 'Repetidora', prox_contato: dia(-2), temperatura: 'quente' }),
  card({ orgao: 'Empresa Parada', titulo: 'Troca de baterias', prox_contato: null, hora_prox_contato: null, atualizado_em: ha(9), temperatura: null, valor_registrado: null }),
  card({ orgao: 'Hotel Proposta', titulo: 'Kit de rádios', estagio_id: est('enviado'), numero_pv: '1901', prox_contato: dia(0) }),
  card({ orgao: 'Clube Fechado', titulo: 'Rádios do evento', estagio_id: est('ganho'), numero_pv: '1902' }),
  card({ orgao: 'Mercado Com OP', titulo: 'Rádios da loja', estagio_id: est('ganho'), numero_pv: '1903' }),
  card({ orgao: 'Escola Faturada', titulo: 'Rádio base', estagio_id: est('faturado'), numero_pv: '1904' }),
  card({ orgao: 'Posto Perdido', titulo: 'Rádios', estagio_id: est('perdido'), motivo_perda: 'Preço', valor_registrado: 3000 }),
  card({ orgao: 'Bar Desistente', titulo: 'Rádio', estagio_id: est('desistencia'), motivo_desistencia: 'Adiou a obra', valor_registrado: 1000 }),
];
const HIST = CARDS.map((x, i) => ({ id: id('d000', i + 1), oportunidade_id: x.id, tipo: i % 2 ? 'status_change' : 'observacao', texto: i % 2 ? null : 'Pediu prazo menor ' + (i + 1), conteudo: null, estagio_novo: i % 2 ? 'Enviado' : null, usuario_nome: 'Vendedora Exemplo', criado_em: ha(i + 1) }));
const abre = u => { try { return decodeURIComponent(u); } catch { return u; } };   // a lib já entrega aberto
const lista = (url, chave) => { const m = abre(url).match(new RegExp(chave + '=(?:in\\.\\(([^)]*)\\)|eq\\.([^&]*))')); return m ? (m[1] ?? m[2]).split(',').map(x => x.replace(/^"|"$/g, '').trim()) : null; };
const simular = (url, r) => {
  const um = lista => { const objeto = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || ''); return { body: objeto ? lista[0] || null : lista }; };
  const u = abre(url).replace(/\+/g, ' ');
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/crm_oportunidade_id=in/.test(u)) return { body: lista(u, 'crm_oportunidade_id').includes(CARDS[5].id) ? [{ opl: 'A1903.2612', crm_oportunidade_id: CARDS[5].id }] : [] };
    const st = lista(u, 'status_geral'); if (st) return { body: OPS.filter(o => st.includes(o.status_geral)) };
    const uma = u.match(/[?&](?:opl_norm|opl)=eq\.([^&]*)/); if (uma) return um(OPS.filter(o => o.opl.toLowerCase() === uma[1].toLowerCase()));
    return null;
  }
  if (/\/rest\/v1\/viagens\?/.test(u)) { const v = lista(u, '[?&]id'); return v ? um(VIAGENS.filter(x => v.includes(x.id)).map(x => ({ pessoas: 2, ida_e_volta: true, custos: {}, paradas: [], historico: [], ...x }))) : { body: VIAGENS }; }
  if (/\/rest\/v1\/sac_ordens_servico\?/.test(u) && /atendimento_setor=eq\.Telecom/.test(u)) return { body: OSS };
  if (/\/rest\/v1\/crm_estagios_funil\?/.test(u)) return { body: EST };
  if (/\/rest\/v1\/crm_oportunidades\?/.test(u) && /setor_venda=eq\.telecom/.test(u)) return { body: CARDS };
  { const m = /\/rest\/v1\/crm_oportunidades(_basico)?\?/.test(u) && u.match(/[?&]id=eq\.([^&]*)/); if (m) return um(CARDS.filter(x => x.id === m[1])); }
  if (/\/rest\/v1\/crm_historico\?/.test(u)) return { body: HIST.filter(h => (lista(u, 'oportunidade_id') || []).includes(h.oportunidade_id)) };
  if (/\/rest\/v1\/cotacoes_precos_vinculos\?/.test(u) && /processo_id=in/.test(u)) return { body: [{ cotacao_id: 'f1', processo_id: CARDS[3].id }, { cotacao_id: 'f2', processo_id: CARDS[3].id }] };
  if (/\/rest\/v1\/cadastro_itens\?/.test(u) && /nome_norm/.test(u)) return { body: [{ id: 'i1', codigo: '9001', nome: 'RÁDIO PORTÁTIL DE EXEMPLO', unidade: 'un' }] };
  return null;
};
module.exports = { dia, OPS, VIAGENS, OSS, CARDS, EST, est, simular };
