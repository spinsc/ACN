// O CENÁRIO de exemplo dos Serviços de terceiros: prestadores, vendas, carros e pessoas INVENTADOS. Usado pelas fotos do manual (../fotos.cjs) e pelos testes do visual novo
// (ferramentas/visual_novo/terceiros_dados_inventados.cjs), para as duas coisas mostrarem os mesmos dados. `tiposReais` = as linhas de terceiros_tipos (nas fotos, as do banco; nos testes, inventadas).
const { estender, criarBanco, diaISO, somarDias, agoraISO, uuid } = require('./sim_t5.cjs');
const mesPassado = (hoje) => { const d = new Date(hoje + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() - 1); return diaISO(d).slice(0, 7); };

function cenario({ tiposReais, hoje, EU }) {
  const T = Object.fromEntries(tiposReais.map(t => [t.nome, t.id]));
  const M0 = hoje.slice(0, 7), M1 = mesPassado(hoje);
  const dia = (n) => somarDias(hoje, n);

  // ───────── os dados de exemplo ─────────
  const montar = () => {
    const b = estender(criarBanco({ hoje, tiposReais, quem: EU }), T);
    const P = (nome, extra = {}) => { const p = { id: uuid('c'), nome, nome_norm: nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), razao_social: null, cnpj_cpf: null, contato_nome: null, telefone: null, email: null, cep: null, logradouro: null, numero: null, complemento: null, bairro: null, cidade: null, uf: null, tipos_ids: [], observacao: null, ativo: true, ...extra }; b.prestadores.push(p); return p; };
    const PA = P('Auto Película Sul', { tipos_ids: [T['Película'], T['Plotagem']], contato_nome: 'Marcos Lima', telefone: '(48) 99999-0001', email: 'contato@autopeliculasul.exemplo.br', razao_social: 'Auto Película Sul Ltda', cnpj_cpf: '11.222.333/0001-44', logradouro: 'Rua das Flores', numero: '120', bairro: 'Centro', cidade: 'Cidade Exemplo', uf: 'SC', observacao: 'Atende de segunda a sábado; busca o carro na fábrica.' });
    const PB = P('Pintura Rápida', { tipos_ids: [T['Pintura'], T['Funilaria']].filter(Boolean), contato_nome: 'Rogério Alves', telefone: '(48) 3333-0002', cidade: 'Cidade Exemplo', uf: 'SC' });
    const PC = P('Lava Jato Centro', { tipos_ids: [T['Lavagem']], telefone: '(48) 3333-0003', cidade: 'Cidade Exemplo', uf: 'SC' });
    const PD = P('Serralheria Antiga', { tipos_ids: [T['Corte e dobra']], ativo: false });
    const PE = P('Eletrostática Sul', { tipos_ids: [T['Pintura eletrostática']], contato_nome: 'Débora Nunes', telefone: '(48) 3333-0001', email: 'debora@eletrostaticasul.exemplo.br', razao_social: 'Eletrostática Sul Ltda', cnpj_cpf: '12.345.678/0001-90', logradouro: 'Rua das Tintas', numero: '100', bairro: 'Distrito Industrial', cidade: 'Cidade Exemplo', uf: 'SC' });
    const PF = P('Mecânica do Vale', { tipos_ids: [T['Mecânica']].filter(Boolean), telefone: '(48) 3333-0004', cidade: 'Cidade Exemplo', uf: 'SC' });
    b.P = { PA, PB, PC, PD, PE, PF };
    const op = (opl, extra = {}) => { const o = { id: uuid('d'), opl, modelo: 'HILUX', chassi: null, placa: null, cliente_nome: 'Prefeitura de Exemplo', status_geral: 'Em Produção', ...extra }; b.oples.push(o); return o; };
    const lig = (o) => ({ ligacao_tipo: 'op', ligacao_id: o.id, ligacao_rotulo: o.opl, venda_base: o.opl.replace(/\/\d+$/, '') });
    const Ana = { solicitante_id: 'u-ana-comercial', solicitante_nome: 'Ana Comercial', solicitante_perfil: 'Comercial' };
    const Bruno = { solicitante_id: 'u-bruno-sac', solicitante_nome: 'Bruno SAC', solicitante_perfil: 'SAC' };
    const S = {};
    const novo = (o) => b.novoServico({ id: uuid('e'), naColuna: 1, ...o });
    // A DEFINIR
    S.g = [['1', '01', 'ABC1D23'], ['2', '02', 'ABC1D24'], ['3', '03', 'ABC1D25']].map(([n, nn, pl]) => novo({ tipo_id: T['Película'], descricao: 'Película fumê 35% nos vidros laterais e traseiro', ...lig(op(`A1673.2609/${nn}`, { placa: pl })), data_desejada: dia(7), ...Ana, naColuna: 2 }));
    S.lav = novo({ tipo_id: T['Lavagem'], descricao: 'Lavagem completa com polimento', ligacao_tipo: 'os', ligacao_id: 'os-2611-021', ligacao_rotulo: '2611-021', prestador_id: PC.id, data_desejada: dia(-2), ...Bruno, naColuna: 5 });
    S.fun = novo({ tipo_id: T['Funilaria'], descricao: 'Funilaria da lateral direita', ...lig(op('A1760.2610/01', { modelo: 'S10', placa: 'GHI7J89' })), prestador_id: PB.id, valor_combinado: 700, ...Ana, naColuna: 3 });
    S.novo = novo({ tipo_id: T['Película'], descricao: 'Película fumê 20% no para-brisa', ...lig(op('A2000.2611/01', { modelo: 'RANGER', placa: 'KLM1N23' })), data_desejada: dia(9), ...Ana });
    // eletrostática esperando ordem (fila) — três carros da mesma venda + dois avulsos
    const ele = (extra) => novo({ tipo_id: T['Pintura eletrostática'], descricao: 'Pintura eletrostática dos estribos', ...extra });
    const pecasE = [{ descricao: 'Para-choque dianteiro', quantidade: 1 }, { descricao: 'Estribo', quantidade: 2 }];
    S.e = [1, 2, 3].map(n => ele({ ...lig(op(`A1900.2611/0${n}`, { placa: `NOP4Q5${n}` })), ...Ana, pecas: pecasE, valor_combinado: 450 }));
    S.e4 = ele({ ...lig(op('D0900.2611/01', { modelo: 'RANGER', placa: 'DDD1D11' })), pecas: [{ descricao: 'Suporte da barra', quantidade: 4 }], prestador_id: PE.id, valor_combinado: 500, descricao: 'Pintura eletrostática do suporte da barra' });
    S.e5 = ele({ descricao: 'Pintura eletrostática avulsa de grades', ligacao_tipo: null, pecas: [{ descricao: 'Grade frontal', quantidade: 2 }] });
    // AGENDADO
    S.hoje = novo({ tipo_id: T['Película'], descricao: 'Película fumê 20% no para-brisa', ...lig(op('A1700.2610/01', { modelo: 'RANGER', placa: 'RST6U78' })), status: 'agendado', prestador_id: PA.id, data_agendada: dia(0), periodo: 'manha', data_desejada: dia(0), valor_combinado: 800, ...Ana, historico: [{ em: agoraISO(3), por: 'Ana Comercial', acao: 'solicitado', detalhe: 'Pedido de Película' }, { em: agoraISO(1), por: 'Mariana Souza', acao: 'agendado', detalhe: 'hoje · manhã' }] });
    S.atras = novo({ tipo_id: T['Plotagem'], descricao: 'Plotagem lateral com a logomarca da prefeitura', ...lig(op('A1650.2608/01', { placa: 'VWX9Y01' })), status: 'agendado', prestador_id: PA.id, data_agendada: dia(-3), periodo: 'tarde', valor_combinado: 600, ...Ana, naColuna: 4 });
    S.c1 = novo({ tipo_id: T['Película'], descricao: 'Película fumê nos vidros', ...lig(op('A1710.2610/01', { placa: 'BCD2E34' })), status: 'agendado', prestador_id: PA.id, data_agendada: dia(2), periodo: 'manha', valor_combinado: 800, ...Ana });
    S.c2 = novo({ tipo_id: T['Plotagem'], descricao: 'Plotagem do capô', ...lig(op('A1720.2610/01', { placa: 'FGH3I45' })), status: 'agendado', prestador_id: PA.id, data_agendada: dia(2), periodo: 'manha', valor_combinado: 350, ...Ana });
    S.mec = novo({ tipo_id: T['Mecânica'], descricao: 'Revisão da suspensão dianteira', ...lig(op('A1740.2610/01', { modelo: 'S10', placa: 'JKL4M56' })), status: 'agendado', prestador_id: PF.id, data_agendada: dia(4), periodo: 'dia_todo', valor_combinado: 1200, onde: 'prestador', ...Bruno });
    // a saída da Vistoria ligada ao serviço que está no prestador
    const saida = b.novaSaida({ status: 'Saiu', data_saida: agoraISO(2), previsao_retorno: dia(2), destino: 'Mecânica do Vale', tipo_servico: 'Mecanica', veiculo_placa: 'JKL4M56', tipo_documento: 'OPL', numero_documento: 'A1740.2610/01' });
    S.mec.vistoria_id = saida.id; S.mec.vistoria_ligada_em = agoraISO(2); S.mec.vistoria_ligada_por = 'Mariana Souza';
    // a ordem que espera a assinatura (3 carros da mesma venda) e a ordem enviada (duas vendas)
    S.m = [1, 2, 3].map(n => ele({ ...lig(op(`A1930.2611/0${n}`, { placa: `MMM1A0${n}` })), pecas: [{ descricao: 'Estribo', quantidade: 2 }, { descricao: 'Protetor de caçamba', quantidade: 1 }], valor_combinado: 300 }));
    b.OM = b.criarOrdem({ status: 'montada', prestador: PE, servicos: S.m, envio: dia(2), previsao: dia(6), observacao: 'Cor preto fosco; embalar as peças com papelão.' });
    S.v = [ele({ ...lig(op('A1920.2611/01', { placa: 'EEE5F67' })), pecas: [{ descricao: 'Para-lama', quantidade: 2 }], valor_combinado: 400 }), ele({ ...lig(op('A1925.2611/01', { placa: 'GGG8H90' })), pecas: [{ descricao: 'Para-lama', quantidade: 2 }], valor_combinado: 400 })];
    b.OE = b.criarOrdem({ status: 'enviada', prestador: PE, servicos: S.v, envio: dia(-5), previsao: dia(-1), observacao: 'Cor grafite.' });
    // REALIZADOS no mês: a pagar, pedido, pago, retrabalho sem cobrança, pedido cancelado
    const dPedido = b.novaDemanda({ status: 'Pendente', valor: 700 }), dPago = b.novaDemanda({ status: 'Concluída', valor: 1250 }), dCancel = b.novaDemanda({ status: 'Cancelada', valor: 300 });
    const R = (extra) => novo({ status: 'realizado', periodo: 'manha', conferido_por: 'Mariana Souza', conferido_em: agoraISO(2), naColuna: 3, ...extra });
    S.r1 = R({ tipo_id: T['Pintura'], descricao: 'Pintura de dois paralamas', prestador_id: PB.id, valor_combinado: 1000, valor_final: 1250, data_agendada: `${M0}-05`, data_realizada: `${M0}-06`, ...Ana, ligacao_tipo: null });   // a pagar
    S.r2 = R({ tipo_id: T['Película'], descricao: 'Película fumê da viatura 07', prestador_id: PA.id, valor_combinado: 800, valor_final: 800, data_realizada: `${M0}-03`, ...lig(op('A1673.2609/09', { placa: 'XYZ1A23' })), ...Ana });
    S.r3 = R({ tipo_id: T['Plotagem'], descricao: 'Plotagem lateral da prefeitura', prestador_id: PA.id, valor_combinado: 600, valor_final: 700, data_realizada: `${M0}-09`, pagamento_demanda_id: dPedido.id, pagamento_pedido_em: agoraISO(5), pagamento_pedido_por: 'Mariana Souza', ...Ana });
    S.r4 = R({ tipo_id: T['Pintura'], descricao: 'Pintura do capô', prestador_id: PB.id, valor_combinado: 1000, valor_final: 1000, data_realizada: `${M0}-12`, pagamento_demanda_id: dPago.id, pagamento_pedido_em: agoraISO(8), pagamento_pedido_por: 'Mariana Souza', ...Bruno });
    S.r5 = R({ tipo_id: T['Película'], descricao: 'Película refeita (retrabalho do prestador)', prestador_id: PA.id, valor_combinado: 500, valor_final: 0, data_realizada: `${M0}-14`, ...Ana });
    S.r6 = R({ tipo_id: T['Lavagem'], descricao: 'Lavagem da frota (4 carros)', prestador_id: PC.id, valor_combinado: 320, valor_final: 320, data_realizada: `${M0}-16`, ...Bruno });
    S.r7 = R({ tipo_id: T['Pintura'], descricao: 'Pintura da porta traseira', prestador_id: PB.id, valor_combinado: 2000, valor_final: 2000, data_realizada: `${M1}-20`, ...Ana, naColuna: 30 });
    b.D = { dPedido, dPago, dCancel };
    b.S = S;
    // o simulador assina com o nome da conta de teste; nas fotos todo registro é da Mariana (troca no lugar, para as referências continuarem valendo)
    const trocar = (o) => { const novo = JSON.parse(JSON.stringify(o).replaceAll('ZZTESTE', 'Mariana Souza')); for (const k of Object.keys(novo)) o[k] = novo[k]; };
    [...b.servicos, ...b.ordens].forEach(trocar);
    [b.historico, b.histOrdem].forEach(d => { for (const k of Object.keys(d)) d[k] = JSON.parse(JSON.stringify(d[k]).replaceAll('ZZTESTE', 'Mariana Souza')); });
    return b;
  };

  // ───────── a leitura própria do relatório do mês (a do sistema real é feita pela própria tela) ─────────
  const COLUNAS = ['id', 'numero', 'tipo_id', 'descricao', 'status', 'ligacao_tipo', 'ligacao_rotulo', 'venda_base', 'ordem_id', 'prestador_id', 'valor_combinado', 'valor_final', 'data_agendada', 'periodo', 'data_realizada', 'pagamento_demanda_id', 'solicitante_nome'];
  const simular = (b) => (url, r) => {
    // o quadro "Serviços de terceiros" do Dossiê da OP lê pela ligação (tipo + id), do mais novo ao mais antigo
    if (/\/rest\/v1\/terceiros_servicos\?/.test(url) && /[?&]ligacao_tipo=eq\./.test(url) && /[?&]ligacao_id=eq\./.test(url)) {
      const tipo = (url.match(/ligacao_tipo=eq\.([^&]+)/) || [])[1], id = (url.match(/ligacao_id=eq\.([^&]+)/) || [])[1];
      return { body: b.servicos.filter(x => x.ligacao_tipo === tipo && x.ligacao_id === id).sort((x, y) => y.criado_em.localeCompare(x.criado_em)) };
    }
    if (/\/rest\/v1\/terceiros_servicos\?/.test(url) && /or=\(and\(status\.eq\.realizado/.test(url)) {
      const de = (url.match(/data_realizada\.gte\.(\d{4}-\d{2}-\d{2})/) || [])[1], ate = (url.match(/data_realizada\.lte\.(\d{4}-\d{2}-\d{2})/) || [])[1], ateAg = (url.match(/data_agendada\.lte\.(\d{4}-\d{2}-\d{2})/) || [])[1];
      if (Number((url.match(/offset=(\d+)/) || [])[1] || 0) > 0) return { body: [] };
      const linhas = b.servicos.filter(x => (x.status === 'realizado' && x.data_realizada >= de && x.data_realizada <= ate) || (x.status === 'agendado' && x.data_agendada <= ateAg))
        .sort((x, y) => x.id.localeCompare(y.id)).map(x => Object.fromEntries(COLUNAS.map(c => [c, x[c]])));
      return { body: linhas };
    }
    // 24/12/2026: os cartões passaram a mostrar o veículo, lido da OP e da OS por lista de ids
    if (/\/rest\/v1\/oples\?/.test(url) && /[?&]id=in\./.test(url)) return { body: b.oples.filter(o => url.includes(o.id)) };
    if (/\/rest\/v1\/sac_ordens_servico\?/.test(url) && /[?&]id=in\./.test(url)) return { body: [{ id: 'os-2611-021', marca: 'Fiat', modelo: 'Strada', veiculo_modelo: 'STRADA', chassi: null, equipamento_nome: null }] };
    return b.simular(url, r);
  };
  return { montar, simular, T, M0, M1, dia };
}

module.exports = { cenario, mesPassado };
