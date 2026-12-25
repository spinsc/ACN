// Dados INVENTADOS dos painéis da casca (etapa 1b): menções, avisos, análises, compras paradas, chat, recados e contatos agendados.
// Usado por teste_paineis.cjs e por fotos.cjs (--dados). Nenhum nome, cliente ou número é real.
const EU = '00000000-0000-0000-0000-000000000000';
const uuid = n => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const dia = n => { const d = new Date(Date.now() + n * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const ha = min => new Date(Date.now() - min * 6e4).toISOString();
const horaEm = min => new Date(Date.now() + min * 6e4).toTimeString().slice(0, 5);
const mencao = (n, x) => ({ id: uuid(n), aba_destino: null, campo: null, contexto: 'op', contexto_descricao: null, contexto_id: uuid(n + 500), criado_em: ha(n * 47), lida: false, mencionado_id: EU, mencionado_nome: 'ZZTESTE', mencionante_id: uuid(900), mencionante_nome: 'Marina Exemplo', resolvida: false, resolvida_em: null, resolvida_por: null, texto_trecho: null, ...x });
const MENCOES = [
  mencao(1, { contexto: 'crm', campo: 'andamento', aba_destino: 'crm', contexto_descricao: 'Prefeitura de Vale Azul — 4 viaturas', texto_trecho: '@ZZTESTE, o cliente pediu para antecipar a entrega. Dá para confirmar até sexta?' }),
  mencao(2, { contexto: 'demanda_avulsa', aba_destino: 'comercial', contexto_descricao: 'Suporte da sirene', texto_trecho: 'Texto comprido '.repeat(20) }),
  mencao(3, { contexto: 'viagem', aba_destino: 'viagens', contexto_descricao: 'Instalação em Serra Clara', lida: true, texto_trecho: 'A viagem espera aprovação.' }),
  mencao(4, { contexto: 'compra', campo: 'acompanhamento', aba_destino: 'compras', contexto_descricao: 'Pedido PC-90001', contexto_id: null, mencionante_nome: 'Otávio Exemplo' }),
  mencao(5, { contexto: 'sac', aba_destino: 'sac', contexto_descricao: 'OS-9001', lida: true, resolvida: true, resolvida_por: 'ZZTESTE', resolvida_em: ha(5), texto_trecho: 'Resolvido.' }),
];
const AVISOS = [
  mencao(21, { contexto: 'op_adaptacao', contexto_descricao: 'OP A9001.2612 — Prefeitura de Vale Azul', texto_trecho: 'A adaptação concluiu a produção.', mencionante_nome: 'Sistema' }),
  mencao(22, { contexto: 'op_adaptacao', contexto_descricao: 'OP A9002.2612', texto_trecho: 'Kit pronto, aguardando início.', mencionante_nome: 'Otávio Exemplo' }),
];
const DATAS = [
  mencao(31, { contexto: 'calendario', contexto_id: `compra_entrega:${uuid(1)}:${dia(-3)}`, aba_destino: 'compras', texto_trecho: 'A entrega do pedido PC-90002 (Fornecedor Exemplo) estava prevista e ainda não chegou.' }),
  mencao(32, { contexto: 'calendario', contexto_id: `licitacao:${uuid(2)}#disputa:${dia(0)}`, aba_destino: 'licitacoes', texto_trecho: 'PE 90/2026 de Serra Clara: disputa hoje.' }),
];
const setor = (n, s, x) => ({ id: uuid(n), solicitacao_id: uuid(40), setor: s, status: 'pendente', notas: null, analisado_por: null, analisado_em: null, notas_editado_por: null, notas_editado_em: null, ...x });
const ANALISES = [
  { id: uuid(40), origem: 'crm', origem_id: uuid(41), origem_numero: '9001', origem_titulo: 'Prefeitura de Vale Azul — 4 viaturas com sirene e barra', status: 'em_andamento', criado_em: ha(300), criado_por: 'Marina Exemplo', analise_setores: [setor(42, 'Engenharia'), setor(43, 'Chicotes', { status: 'analisado', analisado_por: 'Otávio Exemplo', analisado_em: ha(60), notas: 'Dá para usar o chicote de sempre.\nPrazo de 5 dias.' })] },
  { id: uuid(44), origem: 'licitacao', origem_id: uuid(45), origem_numero: null, origem_titulo: 'PE 90/2026', status: 'cancelada', cancelada_por: 'Marina Exemplo', cancelada_em: ha(30), motivo_cancelamento: 'o edital foi suspenso', criado_em: ha(900), criado_por: 'Marina Exemplo', analise_setores: [setor(46, 'Comercial', { status: 'cancelado' })] },
];
const pedido = (n, x) => ({ id: uuid(n), numero_pedido: 'PC-900' + n, descricao_material: 'Conector superseal 2 vias', quantidade: 10, fornecedor: null, forma_recebimento: 'envio', coletado_em: null, status_compra: 'Pendente', ultima_movimentacao_em: ha(60 * 24 * 12), data_atualizacao: null, data_criacao: ha(60 * 24 * 20), data_prevista_recebimento: null, criado_por: 'x@exemplo.invalid', criado_por_nome: 'Marina Exemplo', comprador_email: null, comprador_nome: null, reprocessos: 0, alerta_entrega_mencionado_em: ha(9), numero_oc: null, vencedoras: null, vencedora_id: null, tem_divergencia: false, ...x });
const PEDIDOS = [pedido(51, { reprocessos: 1 }), pedido(52, { status_compra: 'Comprado', descricao_material: 'Sirene 100 W', fornecedor: 'Fornecedor Exemplo', data_prevista_recebimento: dia(-6), numero_oc: 'OC-2026-9001' })];
const PESSOAS = ['Marina Exemplo', 'Otávio Exemplo', 'Lia Exemplo', 'Rui Exemplo', 'Téo Afastado'].map((nome, i) => ({ id: uuid(900 + i), nome, email: `p${i}@exemplo.invalid`, perfil: ['Comercial', 'Compras', 'PCP', 'SAC', 'Qualidade'][i] }));
const membro = i => ({ id: PESSOAS[i].id, nome: PESSOAS[i].nome }), eu = { id: EU, nome: 'ZZTESTE' };
const SALAS = [
  { id: uuid(60), tipo: 'direto', nome: null, membros: [eu, membro(0)], criado_em: ha(9000), criado_por: null, criado_por_nome: null },
  { id: uuid(61), tipo: 'grupo', nome: 'Equipe Produção', membros: [eu, membro(1), membro(2)], criado_em: ha(8000), criado_por: EU, criado_por_nome: 'ZZTESTE' },
];
const msg = (n, sala, de, min, texto, x) => ({ id: uuid(n), sala_id: sala, remetente_id: de.id, remetente_nome: de.nome, texto, lida_por: [], criado_em: ha(min), anexo_nome: null, anexo_tipo: null, anexo_url: null, anexo_apagado_em: null, apagada_em: null, ref_contexto: null, ref_contexto_id: null, ref_desc: null, ...x });
const MENSAGENS = [
  msg(70, SALAS[0].id, membro(0), 1500, 'Bom dia! O desenho está em https://exemplo.invalid/desenho'),
  msg(71, SALAS[0].id, eu, 1490, 'Recebi, obrigado.'),
  msg(72, SALAS[0].id, eu, 1480, 'Vou mandar o processo:', { ref_contexto: 'licitacao', ref_contexto_id: uuid(2), ref_desc: '90/2026 — Serra Clara' }),
  msg(73, SALAS[0].id, membro(0), 30, 'Segue o arquivo.', { anexo_nome: 'lista de material.pdf', anexo_tipo: 'application/pdf', anexo_url: 'privado:chat/x/lista.pdf' }),
  msg(74, SALAS[0].id, membro(0), 29, '', { apagada_em: ha(28) }),
  msg(75, SALAS[0].id, eu, 20, 'Este tem anexo meu', { anexo_nome: 'foto.pdf', anexo_tipo: 'application/pdf', anexo_url: 'privado:chat/x/foto.pdf' }),
  msg(76, SALAS[1].id, membro(1), 200, 'Pessoal, o carro chegou.'),
];
const recado = (n, criticidade, titulo, x) => ({ id: uuid(n), ativo: true, criado_em: ha(400), criado_por: 'zzteste@teste.local', criado_por_nome: 'ZZTESTE', criado_por_pessoa_id: EU, criticidade, data_expiracao: new Date(Date.now() + 2 * 864e5).toISOString(), mensagem: 'Texto do recado, com um link https://exemplo.invalid', permanente: false, tipo: 'admin', titulo, ...x });
const RECADOS = [recado(80, 'media', 'Atualização de hoje'), recado(81, 'alta', 'Parada programada às 18h', { tipo: 'diretoria', permanente: true, data_expiracao: null }), recado(82, 'baixa', 'De outra pessoa', { criado_por: 'p0@exemplo.invalid', criado_por_nome: 'Marina Exemplo', criado_por_pessoa_id: uuid(901) })];
const contato = (n, prox_contato, hora, titulo) => ({ id: uuid(n), titulo, orgao: 'Prefeitura de Vale Azul', responsavel_nome: 'ZZTESTE', prox_contato, hora_prox_contato: hora, nome_contato: 'Lia Exemplo', contato: '(48) 90000-0000', numero_pv: '9001' });
const CONTATOS = () => [contato(90, dia(0), horaEm(10), 'Ligar para Vale Azul'), contato(91, dia(1), '09:30:00', 'Retorno de Serra Clara'), contato(92, dia(2), null, 'Proposta do Litoral')];

/** `falha`: expressão das leituras que o banco recusa. `com`: que assuntos aparecem (padrão: todos menos os contatos). */
const banco = ({ falha, com = ['mencoes', 'avisos', 'analises', 'compras', 'chat', 'recados'], usuario } = {}) => (url, r) => {
  const tem = x => com.includes(x), contagem = n => ({ body: [], headers: { 'content-range': `0-0/${n}` } });
  if (falha && falha.test(url)) return { status: 500, body: { message: 'falha de prova' } };
  const cabeca = r && r.method() === 'HEAD';
  if (/\/mencoes\?/.test(url)) {
    if (/contexto=eq\.op_adaptacao/.test(url)) { const l = tem('avisos') ? AVISOS : []; return cabeca ? contagem(l.length) : { body: l }; }
    if (/contexto=eq\.calendario/.test(url)) { const l = tem('avisos') ? DATAS : []; return cabeca ? contagem(l.length) : { body: l }; }
    let l = tem('mencoes') ? MENCOES : [];
    if (/resolvida=eq\.false/.test(url)) l = l.filter(m => !m.resolvida); if (/resolvida=eq\.true/.test(url)) l = l.filter(m => m.resolvida);
    const aba = url.match(/aba_destino=eq\.(\w+)/); if (aba) l = l.filter(m => m.aba_destino === aba[1]);
    return cabeca ? contagem(l.length) : { body: l };
  }
  if (/\/analise_solicitacoes\?/.test(url)) return { body: tem('analises') ? (/status=eq\.em_andamento/.test(url) ? ANALISES.slice(0, 1) : /status=eq\.finalizada/.test(url) ? [] : ANALISES) : [] };
  if (/\/analise_setores\?/.test(url)) return { body: tem('analises') ? [{ solicitacao_id: uuid(40), setor: 'Engenharia', analise_solicitacoes: { status: 'em_andamento' } }] : [] };
  if (/\/pcp_pedidos_compra\?/.test(url)) return { body: tem('compras') && /status_compra=in\./.test(url) ? PEDIDOS : [] };
  if (/\/chat_salas\?/.test(url)) return { body: tem('chat') ? SALAS : [] };
  if (/\/chat_mensagens\?/.test(url)) { const s = url.match(/sala_id=eq\.([\w-]+)/); return { body: !tem('chat') ? [] : s ? MENSAGENS.filter(m => m.sala_id === s[1]) : [...MENSAGENS].reverse().sort((a, b) => b.criado_em.localeCompare(a.criado_em)) }; }
  if (/\/avisos_sistema\?/.test(url)) return { body: tem('recados') ? RECADOS : [] };
  if (/\/rh_funcionarios_basico\?/.test(url)) return { body: [{ nome: 'Téo Afastado', status_presenca: 'Férias' }] };
  if (/\/crm_oportunidades_basico\?.*prox_contato=in/.test(url)) return { body: tem('contatos') ? CONTATOS() : [] };
  if (/\/licitacoes\?.*nome_projeto_norm/.test(url)) return { body: [{ id: uuid(2), numero: '90/2026', nome_projeto: 'Viaturas de Serra Clara', orgao: 'Serra Clara' }] };
  if (/\/crm_oportunidades\?.*titulo_norm/.test(url)) return { body: [{ id: uuid(41), titulo: 'Viaturas de Vale Azul', orgao: 'Vale Azul' }] };
  if (/\/auth_usuarios\?.*id=eq\.0{8}/.test(url)) { const u = { id: EU, nome: 'ZZTESTE', perfil: 'Admin', eh_dev: false, ativo: true, ...usuario }; return { body: /pgrst\.object/.test(String((r && r.headers().accept) || '')) ? u : [u] }; }
  if (/\/auth_usuarios\?.*gestor_id=eq/.test(url)) return { body: [] };
  if (/\/auth_usuarios\?/.test(url)) return { body: PESSOAS };
  return null;
};
module.exports = { EU, uuid, dia, banco, simular: banco(), MENCOES, AVISOS, DATAS, SALAS, PESSOAS };
