// Dados INVENTADOS de Relatórios e do Dashboard (etapa 24 do visual novo). Só leitura: um banco de mentira que aplica os filtros da consulta. Nada é real.
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }, HOJE = dia(0), MES = HOJE.slice(0, 7);
const id = n => '0000000e-0000-4000-8000-' + String(n).padStart(12, '0'), hora = (n, h = '15:00:00') => `${dia(n)}T${h}+00:00`;
// a nota "deste mês" fica no dia 1, ao meio-dia de Brasília: vale em qualquer dia do mês em que o teste rodar
const NF = `${MES}-01T15:00:00+00:00`;
const op = (n, status, o = {}) => ({ id: id(n), opl: 'D09' + n + '.2612', chassi: 'ZZCHASSI' + n, modelo: 'Furgão Inventado', placa: 'ZZZ0A' + String(n).slice(-2), tipo_projeto: 'Adaptação', status_geral: status, cliente_nome: 'PREFEITURA DE CIDADE MODELO', quantidade: 1, fluxo_entrega: 'adaptacao_matriz', veiculo_id: null,
  data_entrada: dia(-10), data_prevista_entrega: dia(12), data_entrega: null, data_inicio_producao: null, data_fim_producao: null, tempo_producao_horas: null, responsavel_engenharia: null, responsavel_producao: null, tecnicos_producao: null, responsavel_comercial: 'Vera Vendedora', crm_oportunidade_id: null,
  data_emissao_nf: null, numero_nf: null, nfe: null, numero_nf_servico: null, data_conclusao_producao: null, observacoes_atencao: null, obs_devolucao: null, obs_devolucao_pcp: null, obs_devolucao_producao: null, obs_reprovacao_cq: null, obs_almox: null,
  data_chegada_pcp: hora(-10), pcp_kiting_em: null, pcp_producao_em: null, pcp_horas_ate_kiting: null, pcp_horas_ate_producao: null, tempo_almoxarifado_horas: null, data_recebimento_almox: null, tempo_engenharia_horas: null, tempo_logistica_horas: null, tempo_fiscal_horas: null, ...o });
const OPLES = () => [
  op(11, 'Em Espera PCP', { observacoes_atencao: 'confirmar a cor inventada' }),
  op(12, 'Aguardando Almox', { data_prevista_entrega: dia(-3), pcp_kiting_em: hora(-6), pcp_horas_ate_kiting: 5, obs_almox: 'falta um parafuso inventado' }),
  op(13, 'Em Producao', { responsavel_producao: 'Téo Técnico', tecnicos_producao: ['Téo Técnico', 'Nina Técnica'], data_inicio_producao: hora(-2), responsavel_engenharia: 'Enzo Engenheiro', pcp_kiting_em: hora(-5), pcp_producao_em: hora(-3), pcp_horas_ate_kiting: 7, pcp_horas_ate_producao: 3, tempo_almoxarifado_horas: 6, data_recebimento_almox: hora(-3), tempo_engenharia_horas: 20 }),
  op(14, 'Devolvida Comercial', { obs_devolucao: 'falta o endereço', data_entrada: dia(-20), data_prevista_entrega: dia(-1) }),
  op(15, 'Devolvida PCP', { obs_devolucao_pcp: 'lista errada', data_entrada: dia(-15), data_prevista_entrega: null }),
  op(16, 'Aguardando Liberacao Comercial', { responsavel_producao: 'Téo Técnico', data_inicio_producao: hora(-6), data_fim_producao: hora(-4), tempo_producao_horas: 18.5 }),
  op(17, 'Faturado e Disponivel para Entrega', { responsavel_producao: 'Nina Técnica', tempo_producao_horas: 60, data_emissao_nf: NF, numero_nf: '9017', data_conclusao_producao: hora(-5), data_entrega: null, tempo_fiscal_horas: 1.5 }),
  op(18, 'Faturado', { data_emissao_nf: NF, numero_nf: '9018', data_entrega: hora(-1), responsavel_comercial: 'Vera Vendedora', crm_oportunidade_id: 'c1', cliente_nome: 'CÂMARA DE VILA MODELO', tempo_logistica_horas: 90 }),
  op(19, 'Faturado', { data_emissao_nf: NF, numero_nf: '9019', responsavel_comercial: 'Ivo Sem Cadastro', data_entrega: hora(-2) }),
  op(20, 'Faturado', { data_emissao_nf: NF, numero_nf: '9020', responsavel_comercial: null, tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material', modelo: null, chassi: null, placa: null, quantidade: 4 }),
  op(21, 'Aguardando Inicio Producao', { opl: 'A0921.2612/01', chassi: null, pcp_kiting_em: hora(-9), pcp_horas_ate_kiting: 30 }), op(22, 'Em Producao', { opl: 'A0921.2612/02', placa: null, obs_devolucao_producao: 'peça não instala' }), op(23, 'Cancelado')];
const VALORES = () => [[17, 1000], [18, 2000], [19, 3000], [20, 4000], [16, 500]].map(([n, v]) => ({ op_id: id(n), valor_total: v, valor_mao_de_obra: v / 10, valor_mao_de_obra_serralheria: null, frete_cobrado: null }));
const pessoa = (n, nome, o = {}) => ({ id: id(100 + n), nome, nome_completo: nome, cargo: 'MONTADOR', departamento: 'PRODUÇÃO', ativo: true, percentual_comissao: null, percentuais_por_tipo: null, incide_em: 'Faturamento', recebe_comissao: false, tipo_colaborador: 'Funcionário', salario: 2000, valor_servicos: null,
  cargo_confianca: false, adicional_cargo_confianca: null, insalubridade_valor: null, insalubridade_percentual: null, ajuda_custo: null, alimentacao: 200, data_admissao: '2020-02-03', data_desligamento: null, jornada_entrada: null, jornada_saida: null, ...o });
const PESSOAS = () => [pessoa(1, 'Vera Vendedora', { cargo: 'VENDEDORA', recebe_comissao: true, percentual_comissao: 2, percentuais_por_tipo: { Revenda: 1.5 } }), pessoa(2, 'Téo Técnico', { recebe_comissao: true, percentual_comissao: 1 }), pessoa(3, 'Nina Técnica', { recebe_comissao: true, percentual_comissao: null, jornada_entrada: '13:00:00', jornada_saida: '17:00:00' }),
  pessoa(4, 'Otto Terceiro', { tipo_colaborador: 'Terceiro', salario: null, valor_servicos: 5000 }), pessoa(5, 'Lia Sem Custo', { salario: null, alimentacao: null, data_admissao: null })];
const DEPTOS = () => [{ id: 'd1', nome: 'COMERCIAL', nome_norm: 'comercial', ordem: 1 }, { id: 'd2', nome: 'PRODUÇÃO', nome_norm: 'producao', ordem: 2 }, { id: 'd3', nome: 'SERRALHERIA', nome_norm: 'serralheria', ordem: 3 }];
const LIGA = () => [[1, 'd1'], [2, 'd2'], [3, 'd3'], [4, 'd2'], [5, 'd2']].map(([n, d]) => ({ funcionario_id: id(100 + n), departamento_id: d }));
const resp = (n, o, t, papel) => ({ id: id(200 + n), referencia_id: id(o), tecnico_id: id(100 + t), papel, criado_em: hora(-5), tecnico_nome: 'x' });
const RESPONSAVEIS = () => [resp(1, 17, 2, 'responsavel'), resp(2, 17, 3, 'apoio'), resp(3, 18, 3, 'responsavel'), resp(4, 31, 2, 'responsavel')];
const OS = () => [{ id: id(31), numero_os: 'OS-0931/2026', numero_serie: 'SN-1', modelo: 'Rádio Inventado', cliente_nome: 'GUARDA DE CIDADE MODELO', status: 'Em Execução', observacoes: 'não liga', observacoes_manutencao: null, observacoes_lab: 'placa queimada', motivo_reprovacao: null, obs_reprovacao_cq: null,
  tecnico_producao_id: id(102), valor_total: 700, valor_mao_de_obra: 70, data_faturamento: MES + '-01', data_conclusao_manutencao: hora(-3), modo_execucao: null, is_manutencao_veicular: true }, { id: id(32), numero_os: 'OS-0932/2026', numero_serie: null, modelo: null, cliente_nome: null, status: 'Entregue' }];
const dem = (n, setor, status, o = {}) => ({ id: id(300 + n), setor_destino: setor, status, descricao: 'demanda inventada ' + n, numero_opl: n % 2 ? 'D0911.2612' : null, responsavel_nome: n % 2 ? 'Téo Técnico' : null, data_abertura: hora(-n), data_conclusao: status === 'Concluido' ? hora(0, '09:00:00') : null, tempo_execucao_horas: status === 'Concluido' ? 10 * n : null, ...o });
const DEMANDAS = () => [dem(1, 'Chicotes', 'Pendente'), dem(2, 'Chicotes', 'Em Andamento'), dem(3, 'Chicotes', 'Concluido'), dem(4, 'Chicotes', 'Pendente'), dem(5, 'Serralheria', 'Concluido'), dem(6, 'Compras', 'Pendente'), dem(7, 'Laboratorio', 'Concluido')];
const PEDIDOS = () => [{ id: id(401), numero_pedido: 'PC-09401', descricao_material: 'Cabo inventado', fornecedor: 'Fornecedor Inventado', quantidade: 10, valor_compra: null, status_compra: 'Comprado', data_prevista_recebimento: dia(-2), data_criacao: hora(-9), centro_custo: null, centro_custo_id: 'k2', vencedoras: [], itens: [] },
  { id: id(402), numero_pedido: 'PC-09402', descricao_material: 'Lâmpada inventada', fornecedor: 'Outra Inventada', quantidade: 3, valor_compra: null, status_compra: 'Recebido', data_prevista_recebimento: dia(-5), data_criacao: hora(-12), centro_custo: 'Texto antigo', centro_custo_id: null, vencedoras: [], itens: [] }];
const PED_VAL = () => [{ pedido_id: id(401), valor_compra: 150.5 }, { pedido_id: id(402), valor_compra: 80 }];
const CENTROS = () => [{ id: 'k1', nome: 'Fábrica Inventada', codigo: 'FAB-001', parent_id: null }, { id: 'k2', nome: 'Oficina Inventada', codigo: 'FAB-001.01', parent_id: 'k1' }];
const DESPESAS = () => [{ id: 'g1', centro_custo_id: 'k2', descricao: 'Luz inventada', valor: 99.9, data: dia(-4), criado_por_nome: 'Fin Inventado' }];
const devol = (n, o, categoria, d, x = {}) => ({ opl_id: id(o), opl: 'D09' + o + '.2612', origem: 'Almoxarifado', destino: 'pcp', categoria, motivo: 'motivo inventado ' + n, veiculo_id: null, veiculo: 'Furgão Inventado', criado_em: hora(-d), criado_por_nome: 'Ada Almox', itens: null, ...x });
const DEVOLUCOES = () => [devol(1, 12, 'item_faltando', 4, { itens: [{ chave: 'a', item_id: 'a', nome: 'PARAFUSO INVENTADO', codigo: '9305' }] }), devol(2, 13, 'quantidade', 5), devol(3, 15, 'pcp_corrigiu', 6, { veiculo: 'Moto Inventada' })];
const trecho = (n, ini, fim, extra) => ({ inicio: hora(n, ini), fim: hora(n, fim), extra, por: 'Téo Técnico' });
const AVULSAS = () => [{ id: id(501), titulo: 'Arrumar a bancada inventada', setor: 'Serralheria', responsavel_nome: 'Téo Técnico', data_inicio: hora(-3, '23:00:00'), data_fim: hora(-2, '00:30:00'), etapas: [], trechos: [{ inicio: hora(-3, '22:00:00'), fim: hora(-3, '23:30:00'), extra: true, por: 'Téo Técnico' }] }];
const VINCULOS = () => [{ cotacao_id: 'q1', processo_id: 'c1', tipo: 'crm' }, { cotacao_id: 'q2', processo_id: 'l1', tipo: 'licitacao' }];
const COTACOES = () => [{ id: 'q1', versao: 1, vencedora: false, criado_em: NF, itens: [{ nome: 'x', markup: 55, custo: 10, qtd: 2, quantidade: 2 }] }, { id: 'q2', versao: 1, vencedora: true, criado_em: NF, itens: [{ nome: 'y', markup: 25, custo: 10, qtd: 1, quantidade: 1 }] }];
const ANALISES = () => [{ id: 'n1', status: 'pendente', analisado_em: null, setor: 'Telecom', analise_solicitacoes: { origem: 'licitacao', origem_id: 'l1', status: 'em_andamento' } }, { id: 'n2', status: 'analisado', analisado_em: hora(-3), setor: 'Telecom', analise_solicitacoes: { origem: 'crm', origem_id: 'c1', status: 'concluida' } }];

function criar() {
  const T = { oples: OPLES(), oples_valores: VALORES(), rh_funcionarios: PESSOAS(), rh_funcionarios_basico: PESSOAS(), rh_departamentos: DEPTOS(), rh_funcionario_departamentos: LIGA(), responsaveis_producao: RESPONSAVEIS(), sac_ordens_servico: OS(), rh_comissoes_fechamento: [{ id: 'f1', tecnico_id: id(102), status: 'aprovado', aprovado_por: 'Rita do RH', mes: +MES.slice(5), ano: +MES.slice(0, 4) }],
    demandas_setoriais: DEMANDAS(), pcp_pedidos_compra: PEDIDOS(), pcp_pedidos_compra_valores: PED_VAL(), compras_entregas: [], centros_custo: CENTROS(), centro_custo_despesas: DESPESAS(), op_devolucoes: DEVOLUCOES(), logs_movimentacao_opl: [], demandas_avulsas: AVULSAS(), engenharia_desenvolvimento_itens: [],
    cotacoes_precos_vinculos: VINCULOS(), cotacoes_precos: COTACOES(), crm_oportunidades_basico: [{ id: 'c1', responsavel_nome: 'Vera Vendedora', tipo_negocio: 'Revenda', data_sessao: dia(3) }], licitacoes_basico: [{ id: 'l1', operador: 'Olga Operadora', analista_nome: null, data_disputa: hora(-1) }], analise_setores: ANALISES() };
  const falha = {}, pedidos = [];
  const filtrar = (linhas, url) => {
    let r = linhas;
    for (const [k, v0] of new URL(url).searchParams) {
      if (['select', 'order', 'limit', 'offset', 'or', 'and'].includes(k)) continue;
      const nao = v0.startsWith('not.'), v = nao ? v0.slice(4) : v0, p = v.indexOf('.'), o = v.slice(0, p), x = v.slice(p + 1), lista = x.replace(/^\(|\)$/g, '').split(',').map(s => s.replace(/^"|"$/g, ''));
      const cmp = (a, b) => (/^\d{4}-\d\d-\d\d/.test(String(a)) ? Date.parse(a) - Date.parse(b) : a - b);
      const passa = { eq: l => String(l[k]) === x, in: l => lista.includes(String(l[k])), is: l => (x === 'null' ? l[k] == null : String(l[k]) === x), gte: l => l[k] != null && cmp(l[k], x) >= 0, gt: l => l[k] != null && cmp(l[k], x) > 0, lte: l => l[k] != null && cmp(l[k], x) <= 0, lt: l => l[k] != null && cmp(l[k], x) < 0, like: () => true }[o];
      if (passa) r = r.filter(l => (nao ? !passa(l) : passa(l)));
    }
    const or = new URL(url).searchParams.get('or') || '';
    if (/numero_opl\.is\.null/.test(or)) r = r.filter(l => !l.numero_opl);
    if (/centro_custo\.not/.test(or)) r = r.filter(l => l.centro_custo || l.centro_custo_id);
    return r;
  };
  const ler = (url, r) => {
    const rpc = (url.match(/\/rest\/v1\/rpc\/([a-z_0-9]+)/) || [])[1];
    if (rpc) return rpc === 'pessoa_id_por_texto' || rpc === 'pessoa_nome' ? { body: null } : null;
    const tab = (url.match(/\/rest\/v1\/([a-z_0-9]+)/) || [])[1];
    if (!tab || !T[tab]) return null;
    pedidos.push(url);
    if (falha[tab]) return { status: 500, body: { message: 'recusado no teste' } };
    const cab = (r && r.headers && r.headers()) || {}, s = filtrar(T[tab], url), de = +(new URL(url).searchParams.get('offset') || 0), parte = s.slice(de);
    return { headers: { 'content-range': `${de}-${Math.max(0, s.length - 1)}/${s.length}` }, body: /pgrst\.object/.test(cab.accept || '') ? parte[0] || null : parte };
  };
  return { T, falha, pedidos, ler };
}
module.exports = { criar, HOJE, MES, id };
module.exports.simular = criar().ler;   // para a auditoria de layout (DADOS=…)
