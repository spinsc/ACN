// Serviços de terceiros (etapa 11): o banco de mentira dos testes do visual novo. Os serviços, prestadores e ordens são os do cenário das fotos do manual, com os tipos INVENTADOS aqui
// (nas fotos eles vêm do banco) e o que o manual não mostra: serviço cancelado, ordem fechada e cancelada, anexo, observação e um serviço de mais de 120 dias.
const { cenario } = require('../../MANUAIS/servicos-terceiros/simulador/cenario.cjs');
const { diaISO, agoraISO, uuid } = require('../../MANUAIS/servicos-terceiros/simulador/sim_t5.cjs');

const tipo = (n, nome, quem, onde, lote = false, ativo = true) => ({ id: `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`, nome, nome_norm: nome.toLowerCase(), quem_marca_data: quem, onde_padrao: onde, usa_ordem_em_lote: lote, ativo, ordem: n * 10, criado_por: 'Sistema', criado_em: agoraISO(90), atualizado_em: agoraISO(90), atualizado_por: null });
const TIPOS = [tipo(1, 'Película', 'adaptacao', 'fabrica'), tipo(2, 'Plotagem', 'adaptacao', 'fabrica'), tipo(3, 'Pintura', 'adaptacao', null), tipo(4, 'Blindagem', 'solicitante', null, false, false), tipo(5, 'Lavagem', 'solicitante', null), tipo(6, 'Funilaria', 'solicitante', null), tipo(7, 'Mecânica', 'solicitante', null), tipo(8, 'Corte e dobra', 'solicitante', 'prestador'), tipo(9, 'Pintura eletrostática', 'solicitante', 'prestador', true), tipo(99, 'Outro', 'solicitante', null)];
const EU = { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', perfil: 'Admin' };
const ANA = { id: 'u-ana-comercial', nome: 'Ana Comercial', perfil: 'Comercial', ver_valores: false, abas_permitidas: ['terceiros', 'crm'] };

/** Um banco novo, já semeado. `quem` = quem grava (o banco de mentira confere a permissão dele). */
function criar({ quem = EU } = {}) {
  const hoje = diaISO(new Date()), c = cenario({ tiposReais: TIPOS, hoje, EU }), b = c.montar();
  b.quem = { ...EU, ...quem };
  const T = c.T, op = opl => { const o = { id: uuid('d'), opl, modelo: 'HILUX', chassi: null, placa: 'ZZZ9Z99', cliente_nome: 'Prefeitura de Exemplo', status_geral: 'Em Produção' }; b.oples.push(o); return { ligacao_tipo: 'op', ligacao_id: o.id, ligacao_rotulo: o.opl, venda_base: o.opl.replace(/\/\d+$/, '') }; };
  const Ana = { solicitante_id: ANA.id, solicitante_nome: ANA.nome, solicitante_perfil: ANA.perfil };
  b.S.canc = b.novoServico({ id: uuid('e'), tipo_id: T['Lavagem'], descricao: 'Lavagem simples', status: 'cancelado', cancelado_motivo: 'Cliente desistiu da lavagem', cancelado_em: agoraISO(1), cancelado_por: 'Bruno SAC', ...Ana });
  b.S.antigo = b.novoServico({ id: uuid('e'), tipo_id: T['Funilaria'], descricao: 'Funilaria antiga', status: 'realizado', prestador_id: b.P.PB.id, data_realizada: '2026-02-10', valor_combinado: 100, valor_final: 100, atualizado_em: '2026-02-10T12:00:00Z', status_desde: '2026-02-10T12:00:00Z', ...Ana });
  Object.assign(b.S.fun, { observacao: 'Levar o desenho impresso', pecas: [{ descricao: 'Porta direita', quantidade: 1 }], anexos: [{ caminho: 'terceiros/x/orcamento.pdf', nome: 'orcamento.pdf', tamanho: 12000, por: 'Ana Comercial', em: agoraISO(2) }, { caminho: 'terceiros/x/foto.jpg', nome: 'foto.jpg', tamanho: 22000, por: 'ZZTESTE', em: agoraISO(2) }] });
  const ele = n => b.novoServico({ id: uuid('e'), tipo_id: T['Pintura eletrostática'], descricao: 'Pintura eletrostática do suporte', ...op(n), pecas: [{ descricao: 'Suporte', quantidade: 2 }], valor_combinado: 200, ...Ana });
  const f1 = ele('A1940.2611/01'), f2 = ele('A1940.2611/02');
  b.OF = b.criarOrdem({ status: 'fechada', prestador: b.P.PE, servicos: [f1, f2], envio: c.dia(-9), previsao: c.dia(-6), retornoReal: c.dia(-6) });
  for (const s of [f1, f2]) Object.assign(s, { status: 'realizado', data_realizada: c.dia(-6), valor_final: 210, conferido_por: 'ZZTESTE', conferido_em: agoraISO(6) });
  b.OC = b.criarOrdem({ status: 'cancelada', prestador: b.P.PE, servicos: [], envio: c.dia(3), previsao: c.dia(5) });
  Object.assign(b.OC, { cancelado_motivo: 'O prestador não pôde receber', cancelado_por: 'ZZTESTE', cancelado_em: agoraISO(1) });
  b.dia = c.dia; b.T = T; b.M0 = c.M0;
  const base = c.simular(b);
  // o antigo só entra na leitura de "todos os dias"
  return Object.assign(b, { ler: (u, r) => {
    const um = u.match(/\/terceiros_servicos\?select=id&id=eq\.([^&]+)/); if (um) return { body: b.servicos.filter(s => s.id === um[1]).map(s => ({ id: s.id })) };   // o endereço do serviço confere se ele existe
    const x = base(u, r); if (x && r.method() === 'HEAD' && x.count !== undefined) return { body: null, headers: { 'content-range': `*/${x.count}` } }; return x; }, gravar: (u, m, corpo, cab) => b.escrita(u, m, corpo, cab) });
}
module.exports = { criar, EU, ANA, TIPOS };
