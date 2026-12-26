// Dados INVENTADOS das demandas gerais (etapa 2b). Nenhum nome, cliente ou número é real. O banco de mentira guarda o que a tela grava, então dá para seguir uma demanda do início ao fim.
// O relógio do teste fica parado perto das 10h de um dia útil: iniciar e retomar mudam de conversa fora do expediente.
const base = new Date(); base.setHours(10, 0, 0, 0); while ([0, 6].includes(base.getDay())) base.setDate(base.getDate() - 1);
const AGORA = base.getTime();
const EU = '00000000-0000-0000-0000-000000000000';
const uuid = n => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ha = h => new Date(AGORA - h * 36e5).toISOString();
const emDias = n => { const d = new Date(AGORA + n * 864e5); d.setHours(12, 0, 0, 0); return d.toISOString(); };
const info = (texto, h, x) => ({ texto, usuario: 'Marina Exemplo', data: ha(h), ...x });
const demanda = (n, titulo, x) => ({
  id: uuid(n), titulo, setor: 'Serralheria', status: 'Pendente', prioridade: 'Média', descricao: null, observacoes: null, prazo: null, responsavel_nome: null, responsavel_email: null,
  etapas: [], informacoes: [], itens: [], membros: [], vinculos: [], vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, trechos: null, data_inicio: null, data_fim: null,
  criado_em: ha(50 + n), criado_por: 'marina@exemplo.invalid', criado_por_nome: 'Marina Exemplo', atualizado_em: ha(3), grupo_id: null, pedido_compra_id: null, pagamento_terceiro: null,
  pintura: false, pintura_tipo: null, pintura_pedido_id: null, pintura_servico_id: null, centro_custo: null, centro_custo_id: null, cancelada_em: null, cancelada_por: null, motivo_cancelamento: null, origem: null, ...x,
});
const etapa = (num, quem, x) => ({ num, responsavel_nome: quem, responsavel_email: '', prazo: emDias(4), obs_criacao: '', obs_execucao: [], status: 'Pendente', data_inicio: null, data_fim: null, vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, ...x });
const OP = { tipo: 'op', id: uuid(700), descricao: 'A9001.2612/01 — Prefeitura de Vale Azul' };
const criar = () => [
  demanda(1, 'Suporte da sirene para o teto alto', { descricao: 'Fazer dois suportes conforme o desenho em https://exemplo.invalid/desenho', observacoes: 'Combinar a furação com a Adaptação.', prioridade: 'Alta', prazo: emDias(-2), responsavel_nome: 'Otávio Exemplo',
    itens: [{ nome: 'Suporte dobrado 3 mm', quantidade: 2, descricao: 'preto fosco' }], vinculos: [OP, { tipo: 'os', id: uuid(701), descricao: 'OS-9001 — Serra Clara' }], vinculo_tipo: 'op', vinculo_id: OP.id, vinculo_descricao: OP.descricao,
    membros: [{ email: 'lia@exemplo.invalid', nome: 'Lia Exemplo' }, { email: 'rui@exemplo.invalid', nome: 'Rui Exemplo' }], informacoes: [info('O material chegou.', 20), info('Prazo reprogramado.', 5, { tipo: 'reprogramacao' })] }),
  demanda(2, 'Base do rádio', { status: 'Em Andamento', data_inicio: ha(1.5), trechos: [{ de: ha(1.5), ate: null, por: 'Otávio Exemplo' }], prazo: emDias(1), responsavel_nome: 'Otávio Exemplo', pintura: true, pintura_tipo: 'eletrostática preta' }),
  demanda(3, 'Reforço da caçamba', { status: 'Em Andamento', data_inicio: ha(24), trechos: [{ de: ha(24), ate: ha(23), por: 'Otávio Exemplo' }], responsavel_nome: 'Rui Exemplo' }),
  demanda(4, 'Protótipo do rack, em três etapas', { status: 'Em Andamento', data_inicio: ha(30), descricao: 'Projeto, corte e montagem.', etapas: [
    etapa(1, 'Rui Exemplo', { status: 'Concluída', data_inicio: ha(30), data_fim: ha(26), trechos: [{ de: ha(26), ate: ha(25), por: 'Rui Exemplo' }], obs_criacao: 'Desenho aprovado pela Engenharia.' }),
    etapa(2, 'Otávio Exemplo', { status: 'Em Andamento', data_inicio: ha(2), prazo: emDias(-2), trechos: [{ de: ha(2), ate: null, por: 'Otávio Exemplo' }], vinculo_tipo: 'op', vinculo_id: OP.id, vinculo_descricao: OP.descricao,
      reprogramacoes: [{ prazo_anterior: emDias(-4), novo_prazo: emDias(-2), motivo: 'faltou chapa', usuario: 'Rui Exemplo', data: ha(40) }], obs_execucao: [info('Cortadas as duas laterais.', 1)] }),
    etapa(3, 'Lia Exemplo')] }),
  demanda(5, 'Suportes para o lote de Vale Azul', { grupo_id: uuid(800), prazo: emDias(9) }),
  demanda(6, 'Chapa de proteção', { status: 'Concluída', data_inicio: ha(200), data_fim: ha(190), trechos: [{ de: ha(200), ate: ha(198), por: 'Rui Exemplo' }], responsavel_nome: 'Rui Exemplo', pintura: true, pintura_tipo: 'epóxi' }),
  demanda(7, 'Pedido repetido', { status: 'Cancelada', cancelada_em: ha(70), cancelada_por: 'Marina Exemplo', motivo_cancelamento: 'aberta em duplicidade' }),
  demanda(8, 'Suportes para o lote de Vale Azul', { setor: 'Chicotes', grupo_id: uuid(800), status: 'Concluída', responsavel_nome: 'Lia Exemplo' }),
  demanda(20, 'Pagar a plotagem de Serra Clara', { setor: 'Financeiro', pagamento_terceiro: { favorecido: 'Plotagem Exemplo', documento: null, valor: 1250.5, vencimento: '2027-01-15', tipo: 'servico', forma: 'pix', dados_pagamento: 'chave de exemplo', observacao: '' } }),
  demanda(30, 'Conectores para a bancada', { setor: 'Compras', itens: [{ nome: 'Conector superseal', quantidade: 10, descricao: '', valor_unitario: null }] }),
];
const ANEXOS = [{ id: uuid(900), demanda_id: uuid(1), nome: 'desenho do suporte.pdf', url: 'privado:demandas-avulsas/x/desenho.pdf', tipo: 'documento', criado_por: 'Marina Exemplo', criado_em: ha(20), descricao: 'Medidas finais' }, { id: uuid(901), demanda_id: uuid(1), nome: 'foto da peca.jpg', url: 'privado:demandas-avulsas/x/foto.jpg', tipo: 'foto', criado_por: 'Rui Exemplo', criado_em: ha(19), descricao: null }];
const PESSOAS = [['Marina Exemplo', 'marina'], ['Otávio Exemplo', 'otavio'], ['Lia Exemplo', 'lia'], ['Rui Exemplo', 'rui']].map(([nome, e], i) => ({ id: uuid(600 + i), nome, email: e + '@exemplo.invalid', perfil: 'Serralheria', ativo: true, abas_permitidas: ['serralheria'], cargo: 'Serralheiro', tipo_colaborador: 'CLT' }));

/** Um banco de mentira: `simular` responde as leituras, `escrita` guarda o que a tela grava. `falha`: expressão das leituras (ou gravações) recusadas. */
function banco({ falha, falhaGravar, usuario } = {}) {
  const linhas = criar(); const anexos = ANEXOS.map(a => ({ ...a }));
  const umOuLista = (l, r) => ({ body: /pgrst\.object/.test(String((r && r.headers().accept) || '')) ? l[0] || null : l });
  const simular = (url, r) => {
    if (falha && falha.test(url)) return { status: 500, body: { message: 'falha de prova' } };
    const f = k => (url.match(new RegExp(`[?&]${k}=eq\\.([^&]+)`)) || [])[1];
    if (/\/demandas_avulsas\?/.test(url)) {
      let l = linhas;
      if (f('id')) l = l.filter(d => d.id === f('id'));
      if (f('setor')) l = l.filter(d => d.setor === f('setor'));
      if (f('grupo_id')) l = l.filter(d => d.grupo_id === f('grupo_id'));
      if (/grupo_id=in\./.test(url)) l = l.filter(d => d.grupo_id && url.includes(d.grupo_id));
      return umOuLista(l, r);
    }
    if (/\/demanda_avulsa_anexos\?/.test(url)) return { body: anexos.filter(a => a.demanda_id === f('demanda_id')) };
    if (/\/auth_usuarios\?/.test(url) && usuario && /[?&](id|auth_id|email)=eq\./.test(url)) return umOuLista([{ ativo: true, abas_permitidas: null, ...usuario }], r);
    if (/\/(auth_usuarios|rh_funcionarios_basico)\?/.test(url)) return umOuLista(PESSOAS, r);
    if (/\/centros_custo\?/.test(url)) return { body: [{ id: uuid(650), codigo: '10', nome: 'Bancada de teste', ativo: true, pai_id: null, empresa: 'ACN' }] };
    if (/\/pcp_pedidos_compra\?/.test(url)) return umOuLista([{ id: uuid(660), numero_pedido: 'PC-90010', numero_oc: 'OC-2026-9010', status_compra: 'Comprado', valor_compra: null, fornecedor: 'Fornecedor Exemplo', data_prevista_recebimento: null, descricao_material: 'Conectores', data_criacao: ha(3) }], r);
    if (/\/oples\?/.test(url)) return umOuLista([{ id: uuid(700), opl: 'A9001.2612/01', cliente_nome: 'Prefeitura de Vale Azul', modelo: 'Carro de teste', chassi: null }, { id: uuid(702), opl: 'A9001.2612/02', cliente_nome: 'Prefeitura de Vale Azul', modelo: 'Carro de teste', chassi: null }], r);
    if (/\/rpc\/formacao_buscar/.test(url)) return { body: [{ id: uuid(710), nome: 'Proposta de Vale Azul', numero_cotacao: 'C-9001', versao: 2 }] };
    if (/\/frota_veiculos\?/.test(url)) return { body: [{ id: uuid(720), apelido: 'Van de teste', modelo: 'Van', placa: 'AAA0A00', km_atual: 1000, em_uso: true, ativo: true }] };
    if (/\/frota_reservas\?/.test(url)) return { body: url.includes(uuid(1)) ? [{ id: uuid(730), frota_id: uuid(720), data_inicio: emDias(1).slice(0, 10), data_fim: emDias(2).slice(0, 10), motivo: 'Buscar material', responsavel_nome: 'Rui Exemplo', status: 'ativa', demanda_id: uuid(1) }] : [] };
    return null;
  };
  let novo = 950;
  const escrita = (url, metodo, corpo) => {
    if (falhaGravar && falhaGravar.test(url)) return { status: 400, body: { message: 'gravação recusada de prova' } };
    const id = (url.match(/[?&]id=eq\.([^&]+)/) || [])[1]; let c = {}; try { c = JSON.parse(corpo || '{}'); } catch { /* envio de arquivo */ }
    if (/\/demandas_avulsas/.test(url)) {
      if (metodo === 'PATCH') { const d = linhas.find(x => x.id === id); if (d) Object.assign(d, c); return { body: d ? [d] : [] }; }
      if (metodo === 'POST') { const d = demanda(novo++, '', c[0] || c); linhas.unshift(d); return { status: 201, body: { id: d.id, setor: d.setor } }; }
    }
    if (/\/demanda_avulsa_anexos/.test(url)) {
      if (metodo === 'DELETE') { const i = anexos.findIndex(a => a.id === id); if (i >= 0) anexos.splice(i, 1); }
      if (metodo === 'POST') anexos.push({ ...ANEXOS[0], id: uuid(novo++), descricao: null, ...(c[0] || c) });
      if (metodo === 'PATCH') Object.assign(anexos.find(a => a.id === id) || {}, c);
      return { body: [] };
    }
    if (/\/pcp_pedidos_compra/.test(url)) return { status: 201, body: { id: uuid(660), numero_pedido: 'PC-90010' } };
    if (/\/storage\/v1\/object\//.test(url)) return { body: { Key: 'acn-privado/x', path: 'x', Id: uuid(novo++) } };
    if (/\/rpc\//.test(url)) return { body: false };
    return { status: 201, body: [{ id: uuid(novo++) }] };
  };
  return { simular, escrita, linhas, anexos };
}
/** O relógio da página: anda, mas a partir das 10h do dia útil. */
const pararRelogio = page => page.evaluateOnNewDocument(quando => {
  const Real = Date, dif = quando - Real.now();
  const Falso = function (...a) { return new.target ? (a.length ? new Real(...a) : new Real(Real.now() + dif)) : new Real(Real.now() + dif).toString(); };
  Falso.prototype = Real.prototype; Falso.now = () => Real.now() + dif; Falso.parse = Real.parse; Falso.UTC = Real.UTC; window.Date = Falso;
}, AGORA);
module.exports = { banco, uuid, EU, AGORA, emDias, pararRelogio, simular: (url, r) => banco().simular(url, r) };
