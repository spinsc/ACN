// Dados INVENTADOS das Viagens (etapa 14 do visual novo): viagens, frota, manutenções, reservas, mapa e rota que não existem. Usado por teste_viagens_vn.cjs e pelas fotos do manual (MANUAIS/viagens/fotos.cjs).
// `criar()` devolve um banco de mentira que guarda o que a tela grava: { V, T, falha, gravacoes, ler, gravar }.
const ID = (n) => 'a1400000-0000-4000-8000-' + String(n).padStart(12, '0');
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const emDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const ITA = { id: 'o', lat: -23.0, lng: -46.8, texto: 'Fábrica ACN, Itatiba, São Paulo, Brasil' };
const pPOA = { id: 'p1', lat: -30.0, lng: -51.2, dias: 3, texto: 'Porto Alegre, Rio Grande do Sul, Região Sul, Brasil' };
const pFLN = { id: 'p2', lat: -27.6, lng: -48.5, dias: 2, texto: 'Florianópolis, Santa Catarina, Região Sul, Brasil' };
const pCWB = { id: 'p3', lat: -25.4, lng: -49.3, dias: 2, texto: 'Curitiba, Paraná, Região Sul, Brasil' };
const rota = (pernas) => ({ km: pernas.reduce((s, p) => s + p.km, 0), horas: pernas.reduce((s, p) => s + p.horas, 0), pernas, provedor: 'demonstração', calculada_em: '2026-11-03T10:00:00Z', assinatura: null });
const rotaPOA = rota([{ de: 'Itatiba', para: 'Porto Alegre', km: 1130, horas: 14.5 }, { de: 'Porto Alegre', para: 'Itatiba', km: 1130, horas: 14.5 }]);
const rotaSul = rota([{ de: 'Itatiba', para: 'Curitiba', km: 410, horas: 5.5 }, { de: 'Curitiba', para: 'Florianópolis', km: 300, horas: 4 }, { de: 'Florianópolis', para: 'Itatiba', km: 700, horas: 9 }]);
const custos = { consumo_km_l: 9, preco_combustivel: 6.2, custo_km_desgaste: 0.35, horas_por_dia: 8, hora_saida: '08:00', diaria_quarto: 220, quartos: 2, noites: null, alimentacao_pessoa_dia: 60, pedagios: [{ id: 'a', descricao: 'Pedágios da Régis Bittencourt', valor: 190 }, { id: 'b', descricao: 'Pedágios da BR-116', valor: 190 }], outros: [{ id: 'c', descricao: 'Estacionamento do hotel', valor: 90 }], valor_km_rodado: null, margem_pct: 10 };
const base = { pessoas: 2, ida_e_volta: true, otimizar_ordem: false, custos, km_total: 2260, total_orcamento: 6850, criado_em: '2026-11-01T10:00:00Z', historico: [], status_desde: '2026-11-01T10:00:00Z', contrato_anexos: [], comprovantes: [], op_ids: [], origem: ITA, paradas: [pPOA], rota: rotaPOA, vinculos: [], horas_viagem: 29, criado_por_nome: 'Mariana Souza' };
const equipe = [{ id: '1', nome: 'Carlos Lima' }, { id: '2', nome: 'Pedro Alves' }];
const hist = (...e) => e.map(([de, para, nota, por, dias]) => ({ em: new Date(Date.now() - dias * 86400000).toISOString(), por, de, para, nota }));
// 09/12/2026 (Simulador): a busca de endereço e o cálculo de rota são simulados (nada sai do computador); as distâncias são as do roteiro de exemplo Itatiba → Curitiba → Florianópolis → Itatiba
const CIDADES_DA_FOTO = { itatiba: { display_name: 'Fábrica ACN, Itatiba, São Paulo, Brasil', lat: '-23.0', lon: '-46.8' }, curitiba: { display_name: 'Curitiba, Paraná, Região Sul, Brasil', lat: '-25.4', lon: '-49.3' }, florianopolis: { display_name: 'Florianópolis, Santa Catarina, Região Sul, Brasil', lat: '-27.6', lon: '-48.5' } };
const PERNAS_DA_FOTO = [{ km: 410, h: 5.5 }, { km: 300, h: 4 }, { km: 700, h: 9 }];
const ponto = (x) => `${Number(x.lat).toFixed(5)},${Number(x.lng).toFixed(5)}`;
const assinaturaDe = (v) => [v.origem ? ponto(v.origem) : '-', ...v.paradas.map(ponto), v.ida_e_volta ? 'iv' : 'so-ida', v.otimizar_ordem ? 'ot' : 'fixa'].join('|');   // a de ViagemRota.ts: a rota não aparece como desatualizada

function criar() {
  const V = {
    aberta: { ...base, id: ID(1), titulo: 'Treinamento — Guarda Municipal de Exemplo/RS', status: 'aberta', data_saida: emDias(20), pessoas: 1, paradas: [pPOA], rota: rotaPOA },
    aprov: { ...base, id: ID(2), titulo: 'Instalação de 12 viaturas — Prefeitura de Demonstração/SC', status: 'em_aprovacao', data_saida: emDias(12), paradas: [pCWB, pFLN], rota: rotaSul, km_total: 1410, total_orcamento: 7420, vinculos: [{ tipo: 'op', id: 'op-1', descricao: 'D1012.2611 — Prefeitura de Demonstração' }], op_ids: ['op-1'], sugestao_destino: 'Av. Exemplo, 100, Florianópolis/SC', criado_por_nome: 'Sistema (OP de Adaptação externa)', historico: hist(['aberta', 'em_aprovacao', 'Enviada para aprovação.', 'Mariana Souza', 1]) },
    prov1: { ...base, id: ID(3), titulo: 'Adaptação de viaturas — Defesa Civil de Exemplo/PR', status: 'provisionamento', data_saida: emDias(1), paradas: [pCWB], rota: rota([{ de: 'Itatiba', para: 'Curitiba', km: 410, horas: 5.5 }, { de: 'Curitiba', para: 'Itatiba', km: 410, horas: 5.5 }]), km_total: 820, total_orcamento: 3100, vinculos: [{ tipo: 'op', id: 'op-2', descricao: 'A1830.2611 — Defesa Civil de Exemplo' }], status_desde: new Date(Date.now() - 2 * 86400000).toISOString(), historico: hist(['em_aprovacao', 'provisionamento', 'Aprovada pela direção.', 'Ricardo Gomes', 2]) },
    prov2: { ...base, id: ID(4), titulo: 'Manutenção de barras — Concessionária Exemplo/RS', status: 'provisionamento', data_saida: emDias(9), equipe, frota_id: 'f2', veiculo_nome: 'Van branca', veiculo_placa: 'XYZ9K88', km_saida: 10400, verba_total: 4200, verba_empresa: 'ACN', verba_liberada_em: new Date(Date.now() - 86400000).toISOString(), verba_liberada_por: 'Joana Prado', verba_liberada_valor: 4200, pedagio_modo: 'convenio', servico_descricao: 'Revisar 18 barras sinalizadoras e treinar 6 operadores.', contrato_obs: 'Contrato 0482/2026. Quem assina no local: Sr. Anderson (gerência).', hotel: { nome: 'Hotel Central Porto Alegre', endereco: 'Rua Exemplo, 250', telefone: '(51) 3000-0000', observacao: 'Reserva 77821, café incluso' }, contrato_anexos: [{ nome: 'contrato-0482.pdf', url: 'http://x/c.pdf', path: 'viagens/v/contrato/1-contrato-0482.pdf' }], historico: hist(['em_aprovacao', 'provisionamento', 'Aprovada pela direção.', 'Ricardo Gomes', 3], ['provisionamento', 'provisionamento', 'Adaptação preencheu a equipe, o veículo e o km de saída.', 'Fábio Reis', 2], ['provisionamento', 'provisionamento', 'Financeiro atualizou a verba, o pedágio, o hotel ou o custo real.', 'Joana Prado', 1]) },
    anda: { ...base, id: ID(5), titulo: 'Instalação de rádios — Prefeitura de Exemplo/RS', status: 'andamento', data_saida: emDias(-1), equipe, frota_id: 'f1', veiculo_nome: 'Strada branca', veiculo_placa: 'ABC1D23', km_saida: 45000, verba_total: 3500, pedagio_modo: 'reembolso', servico_descricao: 'Instalar 8 rádios veiculares.', hotel: { nome: 'Pousada do Centro', telefone: '(51) 3111-2222' }, historico: hist(['provisionamento', 'andamento', 'A equipe saiu.', 'Fábio Reis', 1]) },
    confl: { ...base, id: ID(6), titulo: 'Entrega e treinamento — Guarda de Exemplo/SC', status: 'provisionamento', data_saida: emDias(1), equipe: [equipe[0]], frota_id: 'f1', veiculo_nome: 'Strada branca', veiculo_placa: 'ABC1D23', km_saida: 45000, verba_total: 1800, verba_liberada_em: new Date(Date.now() - 86400000).toISOString(), verba_liberada_por: 'Joana Prado', verba_liberada_valor: 1800, paradas: [pFLN], rota: rota([{ de: 'Itatiba', para: 'Florianópolis', km: 700, horas: 9 }, { de: 'Florianópolis', para: 'Itatiba', km: 700, horas: 9 }]) },
    fin: { ...base, id: ID(7), titulo: 'Instalação — Câmara Municipal de Exemplo/PR', status: 'finalizada', data_saida: emDias(-18), equipe, frota_id: 'f1', veiculo_nome: 'Strada branca', veiculo_placa: 'ABC1D23', km_saida: 43800, km_volta: 44820, verba_total: 2600, paradas: [pCWB], rota: rota([{ de: 'Itatiba', para: 'Curitiba', km: 410, horas: 5.5 }, { de: 'Curitiba', para: 'Itatiba', km: 410, horas: 5.5 }]), km_total: 820, total_orcamento: 2400, custo_real: { combustivel: 610, pedagios: 168, hospedagem: 880, alimentacao: 420, outros: 90, observacao: 'Estacionamento do hotel.' }, comprovantes: [{ item: 'hospedagem', nome: 'nota-hotel.pdf', url: 'http://x/n.pdf', path: 'viagens/v/comprovantes/hospedagem/1-n.pdf' }, { item: 'combustivel', nome: 'cupons-posto.jpg', url: 'http://x/c.jpg', path: 'viagens/v/comprovantes/combustivel/1-c.jpg' }], historico: hist(['andamento', 'finalizada', 'A equipe voltou.', 'Fábio Reis', 12]) },
    fin2: { ...base, id: ID(8), titulo: 'Treinamento — Guarda de Demonstração/RS', status: 'finalizada', data_saida: emDias(-40), equipe, frota_id: 'f2', veiculo_nome: 'Van branca', km_saida: 9200, km_volta: 10400, custo_real: { combustivel: 980, pedagios: 120, hospedagem: 1500, alimentacao: 600, outros: 0, observacao: '' } },
    fin3: { ...base, id: ID(9), titulo: 'Retirada de equipamentos — Prefeitura de Exemplo/SC', status: 'finalizada', data_saida: emDias(-30), equipe, frota_id: 'f1', veiculo_nome: 'Strada branca', km_saida: 42500, km_volta: 43800, status_desde: new Date(Date.now() - 9 * 86400000).toISOString() },
    prov3: { ...base, id: ID(10), titulo: 'Instalação de câmeras — Prefeitura de Exemplo/MG', status: 'provisionamento', data_saida: emDias(2), frota_id: 'f2', veiculo_nome: 'Van branca', veiculo_placa: 'XYZ9K88', km_saida: 10400, verba_total: 3800, verba_empresa: 'ACN', servico_descricao: 'Instalar 14 câmeras de monitoramento.', status_desde: new Date(Date.now() - 86400000).toISOString() },
    prov4: { ...base, id: ID(11), titulo: 'Treinamento de operadores — Defesa Civil de Demonstração/SC', status: 'provisionamento', data_saida: emDias(14), verba_total: 2500, verba_liberada_em: new Date(Date.now() - 3 * 86400000).toISOString(), verba_liberada_por: 'Joana Prado', verba_liberada_valor: 2000, verba_empresa: 'DETECH' },
    nao: { ...base, id: ID(12), titulo: 'Visita técnica — Município de Demonstração/MG', status: 'nao_aprovada', data_saida: emDias(25), historico: hist(['em_aprovacao', 'nao_aprovada', 'Sem verba neste mês; refazer em dezembro.', 'Ricardo Gomes', 3]) },
  };
  const viagens = Object.values(V);
  const reservas = [
    { id: 'r1', frota_id: 'f2', data_inicio: emDias(2), data_fim: emDias(3), motivo: 'Buscar material', observacao: 'Buscar as câmeras no fornecedor, em Campinas', responsavel_nome: 'Roberto Dias', demanda_id: null, demanda_titulo: null, status: 'ativa', criado_por_nome: 'Roberto Dias' },
    { id: 'r2', frota_id: 'f1', data_inicio: emDias(10), data_fim: emDias(10), motivo: 'Levar material', observacao: '', responsavel_nome: 'Alice Moura', demanda_id: 'd1', demanda_titulo: 'Entrega de peças ao cliente', status: 'ativa', criado_por_nome: 'Alice Moura' },
  ];
  const frota = [
    { id: 'f1', apelido: 'Strada branca', modelo: 'Fiat Strada Endurance', placa: 'ABC1D23', km_atual: 45000, ativo: true },
    { id: 'f2', apelido: 'Van branca', modelo: 'Renault Master', placa: 'XYZ9K88', km_atual: 10400, ativo: true },
    { id: 'f3', apelido: 'Saveiro cinza', modelo: 'VW Saveiro', placa: 'DEF4G56', km_atual: 78200, ativo: false },
  ];
  const manut = [
    { id: 'm1', frota_id: 'f1', data: '2026-06-01', tipo: 'Revisão', descricao: 'Troca de óleo e filtros', km: 40000, custo: 780, proxima_km: 45500, proxima_data: null, criado_em: '2026-06-01T10:00:00Z' },
    { id: 'm2', frota_id: 'f1', data: '2026-09-12', tipo: 'Pneus', descricao: 'Quatro pneus novos', km: 43000, custo: 2100, proxima_km: null, proxima_data: null, criado_em: '2026-09-12T10:00:00Z' },
    { id: 'm3', frota_id: 'f2', data: '2026-08-20', tipo: 'Revisão', descricao: 'Revisão dos 10.000 km', km: 9800, custo: 1450, proxima_km: 20000, proxima_data: emDias(200), criado_em: '2026-08-20T10:00:00Z' },
  ];
  viagens.forEach((v) => { v.vinculo = v.vinculos.map((l) => l.descricao.split(' — ')[0]).join(', ') || null; if (v.rota) v.rota = { ...v.rota, assinatura: assinaturaDe(v) }; });
  const T = { viagens, frota_veiculos: frota, frota_manutencoes: manut, frota_reservas: reservas, sac_ordens_servico: [] };
  const falha = {}, gravacoes = [], recusa = { status: 500, body: { message: 'recusado no teste', code: 'XX000' } };
  const cab = (r) => String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || '');
  const eq = (url, c) => decodeURIComponent((new RegExp('[?&]' + c + '=eq\\.([^&]+)').exec(url) || [])[1] || '');
  const ler = (url, r) => {
    // a verba liberada mostra o título dela nas Contas a pagar (função do banco): um título de exemplo
    if (url.includes('rpc/viagem_titulos_da_verba')) { const v = T.viagens.find((x) => x.id === JSON.parse(r.postData() || '{}').p_viagem) || V.prov2; return { body: [{ numero: 'TP-00087', situacao: 'aberto', vencimento: v.data_saida, programado_para: null, aprovado: false, pago_em: null, cancelado_motivo: null, valor: v.verba_total }] }; }
    if (url.includes('nominatim.openstreetmap.org')) { const q = decodeURIComponent(url.split('&q=')[1] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); const k = Object.keys(CIDADES_DA_FOTO).find((c) => q.includes(c)); return { body: k ? [CIDADES_DA_FOTO[k]] : [] }; }
    if (url.includes('router.project-osrm.org')) {
      const coords = (url.split('driving/')[1] || '').split('?')[0].split(';').length, n = url.includes('/trip/') ? coords : coords - 1;
      const legs = Array.from({ length: n }, (_, i) => ({ distance: PERNAS_DA_FOTO[i % 3].km * 1000, duration: PERNAS_DA_FOTO[i % 3].h * 3600 }));
      return { body: { code: 'Ok', routes: [{ legs }], trips: [{ legs }], waypoints: [] } };
    }
    if (/\/rh_funcionarios_basico\?/.test(url)) return { body: [['1', 'Carlos Lima'], ['2', 'Pedro Alves'], ['3', 'Bruna Rocha']].map(([id, nome]) => ({ id, nome, cargo: 'Técnico', status: 'Ativo', ativo: true })) };
    const tab = (/\/rest\/v1\/([a-z_]+)/.exec(url) || [])[1];
    if (!T[tab]) return null;
    if (falha[tab]) return recusa;
    let s = T[tab]; const id = eq(url, 'id'); if (id) s = s.filter((x) => x.id === id);
    return { body: /pgrst\.object/.test(cab(r)) ? s[0] || null : s };
  };
  const gravar = (url, metodo, dados, cabecalhos) => {
    const tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (/storage\/v1\/object\/sign/.test(url)) return { status: 200, body: [] };   // pedir o endereço do arquivo não é gravar
    gravacoes.push({ tab: tab || url, metodo, corpo, url });
    if (/storage/.test(url)) return { status: 200, body: { Key: 'x' } };
    if (!T[tab]) return { status: 201, body: [{}] };
    if (falha.gravar) return recusa;
    const uma = /pgrst\.object/.test(cab(cabecalhos)), resp = (l) => ({ status: metodo === 'POST' ? 201 : 200, body: uma ? l[0] || null : l });
    const id = eq(url, 'id'), st = eq(url, 'status');
    if (metodo === 'PATCH') { const l = T[tab].filter((x) => (!id || x.id === id) && (!st || x.status === st)); l.forEach((x) => Object.assign(x, corpo)); return resp(l.map((x) => ({ id: x.id }))); }
    if (metodo === 'DELETE') { T[tab] = T[tab].filter((x) => x.id !== id); return resp([{ id }]); }
    const nova = { ...(Array.isArray(corpo) ? corpo[0] : corpo), id: ID(900 + gravacoes.length) }; T[tab].push(nova); return resp([{ id: nova.id }]);
  };
  return { V, T, falha, gravacoes, ler, gravar };
}
const semValores = { nome: 'Pessoa da Adaptação Inventada', perfil: 'Produção', ver_valores: false };
const OPERADOR = { ...semValores, abas_permitidas: ['viagens', 'producao'] };   // tem a aba Viagens e a Adaptação; não aprova
const SO_ADAPTACAO = { ...semValores, abas_permitidas: ['inicio', 'producao'] };   // sem a aba Viagens: a janela abre pelo endereço
const COMERCIAL = { nome: 'Pessoa do Comercial Inventada', perfil: 'Comercial', abas_permitidas: ['inicio', 'crm'], ver_valores: false };   // só o Simulador
const simular = criar().ler;   // para a auditoria de layout (DADOS=…)
module.exports = { criar, simular, OPERADOR, SO_ADAPTACAO, COMERCIAL, emDias, ID };
