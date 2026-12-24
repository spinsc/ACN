// Dados INVENTADOS para as fotos do manual do SAC (nenhum nome, telefone ou documento é de cliente real).
const agoraMs = Date.now();
const dia = (n) => new Date(agoraMs - n * 86400000).toISOString();
const diaISO = (n) => { const d = new Date(agoraMs - n * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const ID = (n) => 'a1000000-0000-4000-8000-' + String(n).padStart(12, '0');
const LOTE = 'a1000000-0000-4000-8000-0000000000aa';
const num = (n) => 'OS-' + String(n).padStart(4, '0') + '/2026';

const base = (n, extra) => ({
  id: ID(n), numero_os: num(n), empresa: 'ACN', status: 'Aberta', tipo_servico: 'Conserto', tipo_projeto: null, cliente_nome: 'GUARDA MUNICIPAL DE VILA MODELO',
  equipamento_nome: 'Rádio portátil', marca: 'Exemplo', modelo: 'HT-300', numero_serie: 'SN' + (4000 + n), chassi: null, quantidade: 1,
  defeito_reclamado: 'Não liga depois da queda', telefone: '(11) 4000-0000', email: 'contato@exemplo.invalid', cpf_cnpj: '00.000.000/0001-00',
  is_manutencao_veicular: false, tipo_avaliacao: null, cobranca: 'cobrada', quem_executa: null, garantia_id: null, lote_id: null,
  data_abertura: dia(6), atualizado_em: dia(2), status_desde: dia(2), criado_por_nome: 'Marina Souza', criado_por_email: 'marina@exemplo.invalid',
  equipamentos_lista: [{ marca: 'Exemplo', modelo: 'HT-300', numero_serie: 'SN' + (4000 + n), chassi: '', defeito: 'Não liga depois da queda' }],
  itens_cotacao: null, valor_orcamento: null, valor_total: null, acessorios: [], fotos_entrada: [], arquivos_os: [], responsavel_nome: 'Marina Souza',
  ...extra,
});
const veic = (n, extra) => base(n, { cliente_nome: 'TRANSPORTES DEMONSTRAÇÃO LTDA', equipamento_nome: 'Viatura', marca: 'Toyota', modelo: 'Hilux 2.8 SRX 2024', numero_serie: null, chassi: '9BR0000000000' + (1000 + n),
  is_manutencao_veicular: true, tipo_avaliacao: 'Remota', defeito_reclamado: 'Sirene sem som e barra apagando', equipamentos_lista: [{ marca: 'Toyota', modelo: 'Hilux 2.8 SRX 2024', numero_serie: '', chassi: '9BR0000000000' + (1000 + n), defeito: 'Sirene sem som e barra apagando' }], ...extra });

const itensCot = [{ codigo: 'SIR-100', descricao: 'Sirene 100 W (troca)', quantidade: 1, valor_unitario: 680 }, { codigo: 'MO-01', descricao: 'Mão de obra de instalação', quantidade: 2, valor_unitario: 150 }];

const OSS = [
  base(101, { status: 'Aberta', cliente_nome: 'GUARDA MUNICIPAL DE VILA MODELO', data_abertura: dia(1), status_desde: dia(1) }),
  base(102, { status: 'Diagnóstico', equipamento_nome: 'Sirene', modelo: 'S-100', cliente_nome: 'PREFEITURA DE VILA EXEMPLO', status_desde: dia(3) }),
  base(103, { status: 'Orçamento Pronto', equipamento_nome: 'Central de comando', modelo: 'CC-20', cliente_nome: 'SECRETARIA DE OBRAS DE CIDADE MODELO', valor_orcamento: 1850, observacoes_lab: 'Placa principal com trilha rompida; troca do módulo de potência.', status_desde: dia(9), prazo_orcamento: diaISO(4) }),
  base(104, { status: 'Orç. Enviado', equipamento_nome: 'Barra sinalizadora', modelo: 'G2', cliente_nome: 'CORPO DE BOMBEIROS DE CIDADE MODELO', valor_orcamento: 2400, condicoes_pagamento: '50% entrada + 50% na retirada', status_desde: dia(2) }),
  base(105, { status: 'Aprovado', equipamento_nome: 'Rádio móvel', modelo: 'MX-50', cliente_nome: 'AUTO CENTER DEMONSTRAÇÃO', valor_orcamento: 640, aprovador_nome: 'Carlos Exemplo', status_desde: dia(1) }),
  base(106, { status: 'Em Execução', equipamento_nome: 'Repetidora', modelo: 'RP-10', cliente_nome: 'PREFEITURA DE VILA EXEMPLO', valor_orcamento: 3100, status_desde: dia(3) }),
  base(107, { status: 'Concluído', equipamento_nome: 'Rádio portátil', modelo: 'HT-300', cliente_nome: 'GUARDA MUNICIPAL DE VILA MODELO', valor_orcamento: 920, valor_total: 920, status_desde: dia(8) }),
  base(108, { status: 'Aguardando Emissão NF', cliente_nome: 'SECRETARIA DE OBRAS DE CIDADE MODELO', valor_total: 1450, status_desde: dia(2) }),
  base(109, { status: 'Faturada - Aguardando Entrega', cliente_nome: 'AUTO CENTER DEMONSTRAÇÃO', valor_total: 780, status_desde: dia(1) }),
  base(110, { status: 'Entregue', cliente_nome: 'CORPO DE BOMBEIROS DE CIDADE MODELO', valor_total: 500, status_desde: dia(20), data_saida: dia(20) }),
  veic(111, { status: 'Em Cotação', tipo_avaliacao: 'Remota', status_desde: dia(2) }),
  veic(112, { status: 'Aguardando Aprovação Cliente', tipo_avaliacao: 'Remota', itens_cotacao: itensCot, valor_orcamento: 980, status_desde: dia(3) }),
  veic(113, { status: 'Em Provisionamento', tipo_avaliacao: 'Remota', status_desde: dia(1) }),
  veic(114, { status: 'Aguardando Aceite SAC', tipo_avaliacao: 'Remota', data_provisionamento: diaISO(-5), periodo_provisionamento: 'Manhã', status_desde: dia(1) }),
  veic(115, { status: 'Em Execução', tipo_avaliacao: 'Presencial', data_chegada_veiculo: dia(2), status_desde: dia(2) }),
  veic(116, { status: 'Aguardando CQ', tipo_avaliacao: 'Remota', data_chegada_veiculo: dia(4), status_desde: dia(1) }),
  veic(117, { status: 'Aguardando Envio Fiscal', tipo_avaliacao: 'Remota', data_chegada_veiculo: dia(5), valor_orcamento: 980, status_desde: dia(1), materiais_utilizados: [{ codigo: 'SIR-100', descricao: 'Sirene 100 W (troca)', quantidade: 1, valor_unitario: 680, numero_serie: '' }] }),
  veic(118, { status: 'Em Provisionamento', cobranca: 'garantia', tipo_servico: 'Garantia', tipo_avaliacao: 'Presencial', garantia_id: 'g1000000-0000-4000-8000-000000000003', cliente_nome: 'DEFESA CIVIL DE CIDADE MODELO', status_desde: dia(2) }),
  base(130, { status: 'Aprovado', cobranca: 'garantia', tipo_servico: 'Garantia', cliente_nome: 'GUARDA MUNICIPAL DE VILA MODELO', equipamento_nome: 'Barra sinalizadora', modelo: 'G2', garantia_id: 'g1000000-0000-4000-8000-000000000001', status_desde: dia(1) }),
  base(131, { status: 'Reprovado', cliente_nome: 'AUTO CENTER DEMONSTRAÇÃO', valor_orcamento: 1200, motivo_reprovacao: 'Cliente achou o valor alto e vai comprar um novo', status_desde: dia(12) }),
  // lote de 4 viaturas atendidas fora da fábrica (a mesma situação que originou o pedido de registrar atendimento já realizado)
  ...[121, 122, 123, 124].map(n => veic(n, { status: 'Em Cotação', cobranca: 'garantia', tipo_servico: 'Garantia', cliente_nome: 'DEFESA CIVIL DE CIDADE MODELO', modelo: 'Hilux 2.8 SRX 2024', lote_id: LOTE, lote_descricao: 'Lote de 4 equipamentos — DEFESA CIVIL DE CIDADE MODELO', garantia_id: 'g1000000-0000-4000-8000-000000000003', status_desde: dia(3), chassi: '9BR0000000000' + (2000 + n) })),
];

// ── Garantia ──
const GID = (n) => 'g1000000-0000-4000-8000-' + String(n).padStart(12, '0');
const marina = { email: 'marina@exemplo.invalid', nome: 'Marina Souza' };
const roberto = { email: 'roberto@exemplo.invalid', nome: 'Roberto Lima' };
const camila = { email: 'camila@exemplo.invalid', nome: 'Camila Torres' };
const ev = (tipo, por, texto, n) => ({ em: dia(n), por, tipo, texto: texto || null });
const GARANTIAS = [
  { id: GID(1), numero: 'GAR-0001/2026', situacao: 'aberto', cliente_nome: 'GUARDA MUNICIPAL DE VILA MODELO', cliente_contato: '(11) 4000-0000', veiculo_id: null, veiculo_nome: 'Fiat Toro Endurance 2023', placa: 'ABC1D23', chassi: '9BD0000000000001',
    origem_tipo: 'op', origem_ref: 'A1520.2509', opl_id: 'x1', os_id: null, descricao_falha: 'A barra sinalizadora apaga sozinha depois de 20 minutos ligada e volta a acender depois de desligar e ligar de novo.', data_ocorrencia: diaISO(11),
    responsavel: marina, copiados: [roberto, camila], aberto_por_nome: 'Marina Souza', aberto_por_email: marina.email, criado_em: dia(11), atualizado_em: dia(1),
    avaliacao: { parecer: 'Fonte de 12 V da barra com superaquecimento. Substituir a fonte; o resto do conjunto está normal.', cobertura: 'dentro', por: 'Marina Souza', em: dia(9), apoio: { situacao: 'dentro', meses: 12, entrega: diaISO(200), fim: diaISO(-165), ocorrencia: diaISO(11), dias: 176, prazo_texto: '12 meses', origem: 'op' } },
    fornecedor: { modo: 'consulta', nome: 'Fontes e Energia Exemplo Ltda', protocolo: 'P-7781', consultado_em: diaISO(8), prazo_resposta: diaISO(5), resposta: 'Fornecedor reconhece o defeito de lote e repõe a fonte sem custo.', decisao: 'cobre', resposta_em: diaISO(6) },
    custos: [{ id: 'c1', tipo: 'diagnostico', descricao: 'Diagnóstico no local', previsto: 150, negociado: null, negociado_por: '', pagador: 'empresa', aprovado: true, aprovado_por: 'Roberto Lima', origem: '' }, { id: 'c2', tipo: 'peca', descricao: 'Fonte 12 V (reposição do fornecedor)', previsto: 320, negociado: 0, negociado_por: 'Marina Souza', pagador: 'fornecedor', aprovado: true, aprovado_por: 'Roberto Lima', origem: '' }, { id: 'c3', tipo: 'frete', descricao: 'Envio da peça defeituosa', previsto: 60, negociado: null, negociado_por: '', pagador: 'empresa', aprovado: false, origem: '' }],
    alinhamentos: [{ id: 'a1', quem_falou: 'Subtenente Exemplo', quando: diaISO(8), canal: 'telefone', combinado: 'Cliente leva a viatura até a fábrica na terça; a troca da fonte é sem custo.', aceitou: 'sim', por: 'Marina Souza', em: dia(8) }],
    autorizacoes: [], execucao: { tipo: 'propria', tecnicos: [{ nome: 'Técnico Exemplo' }] },
    pedidos_compra: [{ id: 'pc1', numero: 'PC-0150/2026', por: 'Marina Souza', em: dia(7) }],
    pecas: [{ id: 'p1', descricao: 'Fonte 12 V da barra', quantidade: 1, numero_serie: 'F-998', movimentos: [{ situacao: 'a_enviar', data: diaISO(7), rastreio: '', nota: '', por: 'Marina Souza', em: dia(7) }, { situacao: 'enviada', data: diaISO(6), rastreio: 'BR123456789', nota: 'Enviada pela transportadora', por: 'Marina Souza', em: dia(6) }, { situacao: 'em_analise', data: diaISO(4), rastreio: '', nota: '', por: 'Marina Souza', em: dia(4) }] }],
    apontamentos: [{ id: 'ap1', data: diaISO(3), tecnico: 'Técnico Exemplo', horas: 2.5, falha: 'Fonte superaquecendo sob carga', solucao: 'Fonte substituída; teste de 2 h sem falha', pecas_aplicadas: 'Fonte 12 V' }],
    historico: [ev('aberto', 'Marina Souza', null, 11), ev('avaliacao', 'Marina Souza', 'Dentro da garantia', 9), ev('fornecedor', 'Marina Souza', 'Consulta registrada', 8), ev('alinhamento', 'Marina Souza', 'O cliente aceitou', 8), ev('execucao', 'Marina Souza', 'Equipe própria', 7), ev('peca_pedida', 'Marina Souza', 'PC-0150/2026', 7), ev('apontamentos', 'Técnico Exemplo', null, 1)] },
  { id: GID(2), numero: 'GAR-0002/2026', situacao: 'aberto', cliente_nome: 'CORPO DE BOMBEIROS DE CIDADE MODELO', cliente_contato: 'compras@exemplo.invalid', veiculo_nome: 'Chevrolet S10 LTZ 2022', placa: 'DEF2G34', chassi: '',
    origem_tipo: 'os', origem_ref: 'OS-0087/2026', os_id: 'x2', opl_id: '', descricao_falha: 'Sirene com som abafado depois de lavagem do veículo.', data_ocorrencia: diaISO(4),
    responsavel: camila, copiados: [marina], aberto_por_nome: 'Marina Souza', aberto_por_email: marina.email, criado_em: dia(4), atualizado_em: dia(4), avaliacao: null, fornecedor: null, custos: [], alinhamentos: [], autorizacoes: [], execucao: null, pedidos_compra: [], pecas: [], apontamentos: [],
    historico: [ev('aberto', 'Marina Souza', null, 4)] },
  { id: GID(3), numero: 'GAR-0003/2026', situacao: 'aberto', cliente_nome: 'DEFESA CIVIL DE CIDADE MODELO', cliente_contato: '(11) 4000-0000', veiculo_nome: 'Toyota Hilux 2.8 SRX 2024', placa: '', chassi: '9BR000000000X',
    origem_tipo: 'nf', origem_ref: '012345', descricao_falha: 'Recall da prussiana: lote de 4 viaturas para revisão no local.', data_ocorrencia: diaISO(15),
    responsavel: marina, copiados: [roberto], aberto_por_nome: 'Roberto Lima', aberto_por_email: roberto.email, criado_em: dia(15), atualizado_em: dia(14),
    avaliacao: { parecer: 'Revisão preventiva da prussiana, sem custo ao cliente.', cobertura: 'dentro', por: 'Marina Souza', em: dia(14), apoio: null }, fornecedor: { modo: 'dispensa', dispensa: 'Recall nosso, sem consulta ao fornecedor.', consultado_em: '', prazo_resposta: '', resposta: '', decisao: '', resposta_em: '' },
    custos: [], alinhamentos: [], autorizacoes: [], execucao: { tipo: 'terceiro', terceiro: { nome: 'Oficina Parceira Exemplo', custo_previsto: 900 }, tecnicos: [] }, pedidos_compra: [], pecas: [], apontamentos: [],
    historico: [ev('aberto', 'Roberto Lima', null, 15), ev('avaliacao', 'Marina Souza', null, 14)] },
  { id: GID(4), numero: 'GAR-0004/2026', situacao: 'aberto', cliente_nome: 'AUTO CENTER DEMONSTRAÇÃO', cliente_contato: '(11) 4000-0000', veiculo_nome: 'VW Amarok V6 2021', placa: 'GHI3J45', chassi: '',
    origem_tipo: 'op', origem_ref: 'A1310.2503', opl_id: 'x4', os_id: '', descricao_falha: 'Câmera de ré com imagem falhando.', data_ocorrencia: diaISO(30),
    responsavel: marina, copiados: [], aberto_por_nome: 'Marina Souza', aberto_por_email: marina.email, criado_em: dia(30), atualizado_em: dia(8),
    avaliacao: { parecer: 'Falha por mau uso (água no conector). Fora da cobertura.', cobertura: 'fora', por: 'Marina Souza', em: dia(20), apoio: { situacao: 'fora', meses: 12, entrega: diaISO(500), fim: diaISO(135), ocorrencia: diaISO(30), dias: 105, prazo_texto: '12 meses', origem: 'op' } }, fornecedor: null, custos: [], alinhamentos: [],
    autorizacoes: [{ id: 'au1', tipo: 'cortesia', valor: 180, motivo: 'Cliente antigo; vale manter o relacionamento.', status: 'pedida', pedida_por: 'Marina Souza', pedida_em: dia(8) }], execucao: null, pedidos_compra: [], pecas: [], apontamentos: [],
    historico: [ev('aberto', 'Marina Souza', null, 30), ev('avaliacao', 'Marina Souza', 'Fora da garantia', 20), ev('autorizacao_pedida', 'Marina Souza', 'Cortesia R$ 180,00', 8)] },
  { id: GID(5), numero: 'GAR-0005/2026', situacao: 'encerrado', cliente_nome: 'PREFEITURA DE VILA EXEMPLO', cliente_contato: '(11) 4000-0000', veiculo_nome: 'Renault Duster 2022', placa: 'JKL4M56', chassi: '',
    origem_tipo: 'op', origem_ref: 'A1201.2501', opl_id: 'x5', os_id: '', descricao_falha: 'Interled sem acender.', data_ocorrencia: diaISO(45), responsavel: marina, copiados: [], aberto_por_nome: 'Marina Souza', aberto_por_email: marina.email, criado_em: dia(45), atualizado_em: dia(30),
    avaliacao: { parecer: 'Conector solto.', cobertura: 'dentro', por: 'Marina Souza', em: dia(44), apoio: null }, fornecedor: { modo: 'dispensa', dispensa: 'Sem peça defeituosa.' }, custos: [], alinhamentos: [], autorizacoes: [], execucao: { tipo: 'propria', tecnicos: [{ nome: 'Técnico Exemplo' }] }, pedidos_compra: [], pecas: [],
    apontamentos: [{ id: 'ap9', data: diaISO(40), tecnico: 'Técnico Exemplo', horas: 1, falha: 'Conector solto', solucao: 'Reconectado e fixado', pecas_aplicadas: '' }], encerramento: { por: 'Marina Souza', em: dia(30), texto: 'Conector refixado; veículo entregue funcionando.' },
    historico: [ev('aberto', 'Marina Souza', null, 45), ev('encerrado', 'Marina Souza', null, 30)] },
];

// ── Chamados NFC ──
const CHAMADOS = [
  { id: 'n1', nome_solicitante: 'Sargento Exemplo', contato_telefone: '(11) 4000-0001', chassi: '9BR0000000000N01', placa: 'ABC1D23', modelo: 'Hilux 2.8 SRX', orgao_cliente: 'Guarda Municipal de Vila Modelo', descricao_defeito: 'A sirene parou de funcionar depois da chuva forte de ontem. Já conferimos o fusível.', status: 'Aberto', created_at: dia(1), atendido_por: null, notas_atendimento: '' },
  { id: 'n2', nome_solicitante: 'Cabo Demonstração', contato_telefone: '(11) 4000-0002', chassi: '9BR0000000000N02', placa: 'DEF2G34', modelo: 'S10 LTZ', orgao_cliente: 'Defesa Civil de Cidade Modelo', descricao_defeito: 'Barra com um dos módulos apagado.', status: 'Em Atendimento', created_at: dia(3), atendido_por: 'Marina Souza', notas_atendimento: 'Liguei e orientei a conferir o conector. Aguardando retorno.' },
  { id: 'n3', nome_solicitante: 'Motorista Modelo', contato_telefone: '', chassi: '9BR0000000000N03', placa: '', modelo: 'Ranger XLS', orgao_cliente: '', descricao_defeito: 'Dúvida sobre o modo de patrulha.', status: 'Concluído', created_at: dia(8), atendido_por: 'Marina Souza', notas_atendimento: 'Orientado por telefone.' },
];

const TIPOS = [{ id: 't1', nome: 'Orçamento', ativo: true }, { id: 't2', nome: 'Conserto', ativo: true }, { id: 't3', nome: 'Troca', ativo: true }, { id: 't4', nome: 'Garantia', ativo: true }, { id: 't5', nome: 'Revisão', ativo: false }];
const EQUIPS = [{ id: 'e1', nome: 'Rádio portátil', ativo: true }, { id: 'e2', nome: 'Rádio móvel', ativo: true }, { id: 'e3', nome: 'Sirene', ativo: true }, { id: 'e4', nome: 'Barra sinalizadora', ativo: true }, { id: 'e5', nome: 'Central de comando', ativo: true }, { id: 'e6', nome: 'Repetidora', ativo: true }, { id: 'e7', nome: 'Viatura', ativo: true }, { id: 'e8', nome: 'Antena antiga', ativo: false }];
const CATS = [{ id: 'k1', nome: 'Manutenção Veicular', ativo: true, tem_despesas: false }, { id: 'k2', nome: 'Serviço Externo', ativo: true, tem_despesas: true }, { id: 'k3', nome: 'Laboratório', ativo: true, tem_despesas: false }, { id: 'k4', nome: 'Projeto antigo', ativo: false, tem_despesas: false }];
const USUARIOS = [{ id: 'u1', email: marina.email, nome: marina.nome, perfil: 'SAC', ativo: true, abas_permitidas: ['sac'] }, { id: 'u2', email: roberto.email, nome: roberto.nome, perfil: 'Gerente', ativo: true, abas_permitidas: ['sac'] }, { id: 'u3', email: camila.email, nome: camila.nome, perfil: 'SAC', ativo: true, abas_permitidas: ['sac'] }];
const CLIENTES = [{ id: 'cl1', nome: 'GUARDA MUNICIPAL DE VILA MODELO', cpf_cnpj: '00.000.000/0001-00', telefone: '(11) 4000-0000', email: 'contato@exemplo.invalid', endereco: 'Rua Exemplo, 100 — Vila Modelo' }];
const CRM = [{ id: 'cr1', titulo: 'Viaturas Guarda Municipal 2026 (exemplo)', orgao: 'Guarda Municipal de Vila Modelo', funil: 'Vendas' }];

module.exports = { OSS, GARANTIAS, CHAMADOS, TIPOS, EQUIPS, CATS, USUARIOS, CLIENTES, CRM, LOTE, ID, GID, dia, diaISO };
