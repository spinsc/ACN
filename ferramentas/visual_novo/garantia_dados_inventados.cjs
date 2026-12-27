// Dados INVENTADOS da Garantia para os testes do visual novo (etapa 23). `criar()` devolve um banco de mentira que guarda o que a tela grava.
const ID = (n) => `eeeeeeee-0000-4000-8000-0000000024${String(n).padStart(2, '0')}`;
const abrirUrl = (u) => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const DIA = (n) => new Date(Date.now() - n * 864e5).toISOString();
const DATA = (n) => { const d = new Date(Date.now() - n * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const PESSOAS = [{ id: ID(81), nome: 'Responsável Inventada', email: 'resp@teste.invalid', perfil: 'SAC', ativo: true }, { id: ID(82), nome: 'Copiado Inventado', email: 'copia@teste.invalid', perfil: 'Produção', ativo: true }];
const P = (i) => ({ email: PESSOAS[i].email, nome: PESSOAS[i].nome });
const ficha = (n, mais) => ({ id: ID(n), numero: `GAR-000${n}/2026`, ano: 2026, seq: n, situacao: 'aberto', etapa: 'abertura', cliente_nome: 'Cliente Inventado ' + n, cliente_contato: '(48) 3000-000' + n, veiculo_id: ID(70), veiculo_nome: 'Viatura inventada', placa: 'ZZZ1A0' + n, chassi: '9ZZ3NVENTAD00000' + n,
  origem_tipo: 'op', origem_ref: 'A901.2612', opl_id: ID(61), os_id: null, descricao_falha: 'A sirene parou de tocar ' + n, data_ocorrencia: DATA(12), responsavel: P(0), copiados: [P(1)], aberto_por_nome: 'Quem Abriu', aberto_por_email: 'abriu@teste.invalid', criado_em: DIA(10), atualizado_em: DIA(2),
  avaliacao: null, fornecedor: null, execucao: null, custos: [], alinhamentos: [], autorizacoes: [], pecas: [], apontamentos: [], pedidos_compra: [], encerramento: null, motivo_cancelamento: null, historico: [{ em: DIA(2), por: 'Quem Abriu', tipo: 'aberto', texto: null }], ...mais });
const cheia = () => ficha(1, { etapa: 'andamento', avaliacao: { parecer: 'Fonte queimada', cobertura: 'dentro', por: 'Responsável Inventada', em: DIA(2) }, fornecedor: { modo: 'consulta', nome: 'Fornecedor Inventado', protocolo: 'PR-1', consultado_em: DATA(8), prazo_resposta: DATA(3), resposta: 'Vão repor', decisao: 'cobre', resposta_em: DATA(4) },
  execucao: { tipo: 'terceiro', terceiro: { nome: 'Oficina Inventada', custo_previsto: 350 } },
  custos: [{ id: 'c1', tipo: 'frete', descricao: 'Envio da peça', previsto: 100, negociado: 80, negociado_por: 'Negociadora', pagador: 'fornecedor', aprovado: true, aprovado_por: 'Responsável Inventada' }, { id: 'c2', tipo: 'diagnostico', descricao: '', previsto: 50, negociado: null, pagador: 'empresa', aprovado: false }],
  alinhamentos: [{ id: 'a1', quem_falou: 'Dona Inventada', quando: DATA(5), canal: 'telefone', combinado: 'Troca sem custo', aceitou: 'sim', por: 'Responsável Inventada', em: DIA(5) }],
  autorizacoes: [{ id: 'u1', tipo: 'cortesia', valor: 120, motivo: 'Cliente antigo', status: 'pedida', pedida_por: 'Responsável Inventada', pedida_em: DIA(3) }],
  pecas: [{ id: 'p1', descricao: 'Fonte 12V', quantidade: 1, numero_serie: 'SN-1', movimentos: [{ situacao: 'a_enviar', data: DATA(6), por: 'Responsável Inventada' }, { situacao: 'enviada', data: DATA(5), rastreio: 'BR123', por: 'Responsável Inventada' }] }],
  apontamentos: [{ id: 't1', data: DATA(4), tecnico: 'Técnico Inventado', horas: 2.5, falha: 'Fonte em curto', solucao: 'Troca da fonte', pecas_aplicadas: '1 fonte' }],
  pedidos_compra: [{ id: ID(90), numero: 'PC-90001', por: 'Responsável Inventada', em: DIA(3) }] });

function criar({ fichas } = {}) {
  const T = {
    garantia_atendimentos: fichas || [cheia(), ficha(2, { atualizado_em: DIA(9), historico: [{ em: DIA(9), por: 'Quem Abriu', tipo: 'aberto', texto: null }] }),
      ficha(3, { situacao: 'encerrado', encerramento: { por: 'Responsável Inventada', em: DATA(1), texto: 'Trocada a fonte' } }), ficha(4, { situacao: 'cancelado', motivo_cancelamento: 'Aberto em dobro' }),
      ficha(5, { avaliacao: { parecer: 'Uso indevido', cobertura: 'fora', por: 'Responsável Inventada', em: DIA(1) }, origem_tipo: 'nf', origem_ref: 'NF 777', opl_id: null, placa: null, veiculo_id: null })],
    auth_usuarios: PESSOAS, mencoes: [],
    oples: [{ id: ID(61), opl: 'A901.2612', cliente_nome: 'Cliente da OP', veiculo_id: ID(70), placa: 'AAA1B11', chassi: '9BWZZZ377VT004251', garantia_id: null, prazo_garantia: '12 meses', data_entrega: DIA(100), faturamento_empresa: 'ACN' },
      { id: ID(62), opl: 'A901.2612-G0001', garantia_id: ID(1), status_geral: 'Aguardando Almox', data_prevista_entrega: DATA(-5) }],
    sac_ordens_servico: [{ id: ID(65), numero_os: 'OS-0901/2026', cliente_nome: 'Cliente da OS', telefone: '(48) 99999-0000', email: null, chassi: '9BWZZZ377VT004252', garantia_id: ID(1), status: 'Em Execução', cobranca: 'garantia', tipo_servico: 'Garantia', data_abertura: DIA(3), equipamento_nome: 'Sirene' }],
    engenharia_desenvolvimento: [], agenda_compromissos: [],
    veiculos: [{ id: ID(70), marca: 'Marca', modelo: 'Viatura', nome_exibicao: 'Viatura inventada', ativo: true, tipo: 'carros' }],
  };
  const falha = {}, gravacoes = [], lidas = [];
  const erro = (m) => ({ status: 500, body: { message: m, code: 'XX000' } });
  const cab = (r) => String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || '');
  const filtrar = (tab, u) => {
    let l = (T[tab] || []).filter((x) => [...u.matchAll(/[?&]([a-z_]+)=eq\.([^&]*)/g)].every(([, k, v]) => !(k in x) || String(x[k]) === v));
    for (const [, k, v] of u.matchAll(/[?&]([a-z_]+)=i?like\.([^&]*)/g)) l = l.filter((x) => String(x[k] || '').toLowerCase().includes(v.replace(/%/g, '').toLowerCase()));
    return l;
  };
  const ler = (url, r) => {
    const tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(url) || [])[1]; if (!tab || !(tab in T)) return null;
    const u = abrirUrl(url); lidas.push(u); if (falha[tab]) return erro('leitura recusada no teste');
    const l = filtrar(tab, u); return { body: /pgrst\.object/.test(cab(r)) ? l[0] || null : l };
  };
  const gravar = (url, metodo, dados, cabecalhos) => {
    const tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ } corpo = Array.isArray(corpo) ? corpo[0] : corpo;
    if (tab !== 'ver_como_encerrar') gravacoes.push({ tab, metodo, corpo, url: abrirUrl(url) });
    if (falha['gravar:' + tab]) return erro('gravação recusada no teste');
    if (tab === 'garantia_abrir') { const f = ficha(9, { ...corpo.p, id: ID(9), numero: 'GAR-0009/2026', criado_em: DIA(0), atualizado_em: DIA(0), historico: [{ em: DIA(0), por: 'ZZTESTE', tipo: 'aberto', texto: null }] }); T.garantia_atendimentos.unshift(f); return { status: 200, body: { id: f.id, numero: f.numero } }; }
    if (falha['zero:' + tab]) return { status: 200, body: [] };
    if (tab in T && metodo === 'PATCH') { const s = filtrar(tab, abrirUrl(url).replace(/&?atualizado_em=eq\.[^&]*/, '')); s.forEach((x) => Object.assign(x, corpo)); return { status: 200, body: s }; }
    return { status: 201, body: /pgrst\.object/.test(cab(cabecalhos)) ? { id: ID(99), ...corpo } : [{ id: ID(99), ...corpo }] };
  };
  return { T, falha, gravacoes, lidas, ler, gravar };
}
const COPIADO = { nome: 'Copiado Inventado', email: 'copia@teste.invalid', perfil: 'Produção', abas_permitidas: ['producao'] };   // não tem a tela SAC: abre só a Garantia
const RESPONSAVEL = { nome: 'Responsável Inventada', email: 'resp@teste.invalid', perfil: 'SAC', abas_permitidas: ['sac'] };
module.exports = { criar, ficha, cheia, ID, COPIADO, RESPONSAVEL, DATA };
