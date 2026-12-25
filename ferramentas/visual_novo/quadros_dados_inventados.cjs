// Dados INVENTADOS da agenda do setor e das análises (etapa 2b). Nenhum nome, processo ou número é real. O banco de mentira guarda o que a tela grava.
const { USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const uuid = n => `cccccccc-0000-4000-8000-${String(n).padStart(12, '0')}`;
const emMin = m => new Date(Date.now() + m * 6e4).toISOString();
const EU = USUARIO_ADMIN;
const setor = (n, sol, nome, x) => ({ id: uuid(n), solicitacao_id: uuid(sol), setor: nome, status: 'pendente', analisado_por: null, analisado_em: null, notas: null, notas_editado_em: null, notas_editado_por: null, ...x });
const feito = (quem, notas, x) => ({ status: 'analisado', analisado_por: quem, analisado_em: emMin(-600), notas, ...x });
const sol = (n, x) => ({ id: uuid(n), origem: 'crm', origem_id: uuid(900), origem_numero: '9001', origem_titulo: 'Prefeitura de Vale Azul — 4 viaturas com sirene e barra', status: 'em_andamento', criado_em: emMin(-3000), criado_por: 'Marina Exemplo', cancelada_por: null, cancelada_em: null, motivo_cancelamento: null, setores: [], ...x });
const CARD = uuid(900), LICIT = uuid(901);
const TODOS = ['Telecom', 'Serralheria', 'Chicotes', 'Laboratorio', 'Producao'];
function banco({ falha, falhaGravar, vazio, equipe = true, usuario = EU } = {}) {
  const sols = vazio ? [] : [
    sol(1), sol(2, { origem: 'licitacao', origem_id: LICIT, origem_numero: 'PE 90/2026', origem_titulo: 'Guarda Municipal de Serra Clara: rádios, antenas e instalação em doze veículos' }),
    sol(3, { status: 'finalizada' }), sol(4, { status: 'cancelada', cancelada_por: 'Lia Exemplo', cancelada_em: emMin(-90), motivo_cancelamento: 'o edital foi suspenso' }),
  ];
  const setores = vazio ? [] : [
    ...TODOS.map((s, i) => setor(10 + i, 1, s)), ...TODOS.map((s, i) => setor(20 + i, 2, s)), setor(30, 1, 'Engenharia', feito(EU.nome, 'Dá para usar o suporte de linha.\nConferir a altura do teto.', { notas_editado_em: emMin(-60), notas_editado_por: EU.nome })),
    setor(31, 3, 'Chicotes', feito('Rui Exemplo', 'Chicote de linha atende.')), setor(32, 3, 'Orcamento', feito('Otávio Exemplo', null, { status: 'concluido' })), setor(33, 4, 'Comercial', feito('Rui Exemplo', 'ok')), setor(34, 4, 'Prazo', { status: 'cancelado' }),
  ];
  const anexos = vazio ? [] : [{ id: uuid(40), solicitacao_id: uuid(1), nome: 'termo de referencia.pdf', url: 'privado:analise/x/termo.pdf', criado_por: 'Marina Exemplo', setor: 'Serralheria' }, { id: uuid(41), solicitacao_id: uuid(1), nome: 'foto do teto.jpg', url: 'privado:analise/x/foto.jpg', criado_por: 'Rui Exemplo', setor: 'Telecom' }];
  const c = (n, titulo, min, x) => ({ id: uuid(n), setor: 'sac', usuario_email: 'lia@exemplo.invalid', usuario_nome: 'Lia Exemplo', titulo, descricao: null, data_hora: emMin(min), concluido: false, concluido_em: null, participantes: [], anexos: null, ...x });
  const agenda = vazio ? [] : [
    c(50, 'Ligar para a Guarda de Serra Clara', 9, { usuario_email: usuario.email, usuario_nome: usuario.nome, descricao: 'Combinar a entrega das\nduas motos' }), c(51, 'Reunião com o fornecedor de barras', 300, { participantes: [{ email: usuario.email, nome: usuario.nome }, { email: 'rui@exemplo.invalid', nome: 'Rui Exemplo' }], anexos: [{ nome: 'frente.png', arquivo: 'privado:agenda/1/frente.png', tipo: 'image/png', tamanho: 9 }, { nome: 'passeio.mp4', arquivo: 'privado:agenda/1/passeio.mp4', tipo: 'video/mp4', tamanho: 9 }] }),
    c(52, 'Visita à oficina de Vale Azul', 4000), c(53, 'Retorno do orçamento', -200, { usuario_nome: null }), c(54, 'Conferir o estoque da bancada', -900, { concluido: true }),
  ];
  const PESSOAS = [['Lia Exemplo', 'lia'], ['Rui Exemplo', 'rui']].map(([nome, e], i) => ({ id: uuid(60 + i), nome, email: e + '@exemplo.invalid', perfil: 'SAC', ativo: true, abas_permitidas: null }));
  const lidas = [];
  const um = (l, r) => ({ body: /pgrst\.object/.test(String((r && r.headers().accept) || '')) ? l[0] || null : l });
  const eq = (url, k) => decodeURIComponent((url.match(new RegExp(`[?&]${k}=eq\\.([^&]+)`)) || [])[1] || '') || null;
  const casa = (url, l, ks) => ks.reduce((a, k) => (eq(url, k) ? a.filter(x => String(x[k]) === eq(url, k)) : a), l);
  const simular = (url, r) => {
    if (falha && falha.test(url)) return { status: 500, body: { message: 'falha de prova' } };
    if (/\/agenda_compromissos\?/.test(url)) {
      lidas.push(decodeURIComponent(url)); let l = agenda; if (/concluido=eq\.false/.test(url)) l = l.filter(x => !x.concluido);
      return { body: [...l].sort((a, b) => a.data_hora.localeCompare(b.data_hora)) };
    }
    if (/\/analise_setores\?/.test(url)) return { body: casa(url, setores, ['id', 'setor', 'status', 'solicitacao_id']).map(s => ({ ...s, analise_solicitacoes: sols.find(x => x.id === s.solicitacao_id) })) };
    if (/\/analise_solicitacoes\?/.test(url)) return { body: casa(url, sols.map(s => (s.id === uuid(2) ? s : { ...s, origem_id: CARD })), ['origem_id', 'status']).map(s => ({ ...s, analise_setores: setores.filter(x => x.solicitacao_id === s.id) })) };
    if (/\/analise_anexos\?/.test(url)) return { body: eq(url, 'solicitacao_id') ? casa(url, anexos, ['solicitacao_id']) : anexos };
    if (/\/licitacoes_basico\?/.test(url)) return { body: [{ id: LICIT, data_disputa: '2027-01-20T13:30:00+00:00' }] };
    if (/\/crm_oportunidades_basico\?/.test(url)) return { body: [{ id: CARD, data_sessao: '2027-03-02', hora_sessao: '10:00' }] };
    if (/\/crm_estagios_funil\?/.test(url)) return { body: [{ id: 'e1', nome: 'Lead', tipo: 'lead', cor: '#0ea5e9', is_final: false, ordem: 1, funil: 'venda_direta' }] };
    if (/\/crm_oportunidades\?/.test(url)) return um([{ id: CARD, estagio_id: 'e1', funil: 'venda_direta', posicao: 0, titulo: 'Viaturas de Vale Azul', orgao: 'Prefeitura de Vale Azul', nome_contato: 'Contato Exemplo', contato: '(48) 99999-0000', responsavel_nome: EU.nome, tipo_negocio: 'Venda', participantes: [], marcadores: [], criado_em: emMin(-9000), atualizado_em: emMin(-90) }], r);
    if (/\/auth_usuarios\?/.test(url) && /gestor_id=eq\./.test(url)) return { body: equipe ? [{ email: 'lia@exemplo.invalid' }] : [] };
    if (/\/auth_usuarios\?/.test(url) && /[?&](id|auth_id|email)=eq\./.test(url)) return um([{ ativo: true, abas_permitidas: null, ...usuario }], r);
    if (/\/(auth_usuarios|rh_funcionarios_basico)\?/.test(url)) return um(PESSOAS, r);
    return null;
  };
  let novo = 700;
  const escrita = (url, metodo, corpo) => {
    if (falhaGravar && falhaGravar.test(url)) return { status: 400, body: { message: 'gravação recusada de prova' } };
    let b = {}; try { b = JSON.parse(corpo || '{}'); } catch { /* arquivo */ }
    for (const [t, l, ks] of [['analise_setores', setores, ['id', 'solicitacao_id', 'status', 'analisado_por']], ['analise_solicitacoes', sols, ['id', 'status']], ['agenda_compromissos', agenda, ['id']], ['analise_anexos', anexos, ['id']]]) {
      if (!new RegExp(`/rest/v1/${t}(\\?|$)`).test(url)) continue;
      if (metodo === 'PATCH') { const a = casa(url, l, ks); a.forEach(x => Object.assign(x, b)); return { body: a }; }
      if (metodo === 'DELETE') { casa(url, l, ks).forEach(x => l.splice(l.indexOf(x), 1)); return { body: [] }; }
      const linhas = [].concat(b).map(x => ({ ...(t === 'analise_solicitacoes' ? sol(0) : t === 'agenda_compromissos' ? c(0, '', 0) : {}), ...x, id: uuid(novo++) })); l.push(...linhas);
      return { status: 201, body: Array.isArray(b) && t !== 'agenda_compromissos' ? linhas : linhas[0] };
    }
    const assina = url.match(/\/storage\/v1\/object\/sign\/(acn-privado\/[^?]+)/); if (assina) return { body: { signedURL: `/object/sign/${assina[1]}?token=teste` } };
    if (/\/storage\/v1\/object\//.test(url)) return { body: { Key: 'acn-privado/x', path: 'x', Id: uuid(novo++) } };
    if (/\/rpc\//.test(url)) return { body: false };
    return { status: 201, body: [{ id: uuid(novo++) }] };
  };
  return { simular, escrita, sols, setores, anexos, agenda, lidas };
}
module.exports = { banco, uuid, CARD, LICIT, simular: (url, r) => banco().simular(url, r) };
