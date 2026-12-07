// As regras da pausa da OP pelo Comercial (07/12/2026): `node ferramentas/teste_enderecos/teste_pausa_op_regras.mjs`
import fs from 'node:fs';
import { motivoQueNaoPausa, erroDaJustificativa, avisoDeBloqueio, descricaoDaPausa, setorComAOp, estaPausada, STATUS_QUE_PAUSAM } from '../../src/PausaDaOpRegras.ts';

let ok = 0, falhas = 0;
const eq = (obtido, esperado, nome) => {
  if (JSON.stringify(obtido) === JSON.stringify(esperado)) ok++;
  else { falhas++; console.log('FALHA', nome, '→', JSON.stringify(obtido), 'esperado', JSON.stringify(esperado)); }
};
const op = (o = {}) => ({ id: '1', opl: 'A1.2612', status_geral: 'Aguardando Almox', ...o });

eq(motivoQueNaoPausa(op()), '', 'na separação pausa');
eq(motivoQueNaoPausa(op({ status_geral: 'Aguardando Inicio Producao' })), '', 'na fila da Adaptação pausa');
eq(motivoQueNaoPausa(op({ status_geral: 'Aguardando Cotacao Frete' })), '', 'envio cotando o frete pausa (o frete já cotado quem confere é o banco)');
eq(motivoQueNaoPausa(op({ status_geral: 'Em Producao' })), 'a OP já passou do ponto em que se pausa (Em Producao)', 'em produção não');
eq(motivoQueNaoPausa(op({ data_inicio_producao: '2026-12-01T10:00:00Z' })), 'a Adaptação já iniciou o serviço', 'já iniciada não, mesmo devolvida');
eq(motivoQueNaoPausa(op({ partes_adaptacao: { instalacao: { Telecom: { data_inicio_producao: 'x' } } } })), 'a Adaptação já iniciou o serviço', 'OP mista com uma parte iniciada');
eq(motivoQueNaoPausa(op({ partes_adaptacao: { instalacao: {}, kit: { Telecom: {} } } })), '', 'só o kit dividido ainda pausa');
eq(motivoQueNaoPausa(op({ pausa_comercial_em: '2026-12-01T10:00:00Z' })), 'a OP já está pausada', 'já pausada');
eq(motivoQueNaoPausa(op({ excluida_em: 'x' })), 'a OP foi excluída', 'excluída');
eq(estaPausada(op()), false, 'sem marca');

eq(erroDaJustificativa('  ok '), 'Escreva a justificativa da pausa (pelo menos 5 letras).', 'justificativa curta');
eq(erroDaJustificativa('cliente vai confirmar'), '', 'justificativa boa');

const parada = op({ pausa_comercial_em: '2026-12-07T15:00:00Z', pausa_comercial_por: 'Fulano', pausa_comercial_motivo: 'cliente' });
eq(descricaoDaPausa(parada), 'desde 07/12/2026 por Fulano: cliente', 'descrição');
eq(avisoDeBloqueio([op()]), '', 'nada pausado, nada a avisar');
eq(avisoDeBloqueio([op(), parada]).includes('OP A1.2612: PAUSADA pelo Comercial desde 07/12/2026 por Fulano: cliente'), true, 'o aviso diz quem e por quê');

eq(setorComAOp('Em Espera PCP').rotulo, 'PCP', 'PCP');
eq(setorComAOp('Aguardando Almox').rotulo, 'Almoxarifado', 'Almoxarifado');
eq(setorComAOp('Aguardando Almox', true).rotulo, 'Telecom', 'separação do Telecom');
eq(setorComAOp('Aguardando Inicio Producao').rotulo, 'Adaptação', 'Adaptação');
eq(setorComAOp('Aguardando Cotacao Frete', true).rotulo, 'Logística', 'frete');

// a lista de etapas da tela é a MESMA do banco
const sql = fs.readFileSync(new URL('../../supabase/sql/op_pausa_comercial.sql', import.meta.url), 'utf8');
const trecho = sql.slice(sql.indexOf("not in ('Em Espera Engenharia'"), sql.indexOf("then 'a OP já passou"));
eq([...trecho.matchAll(/'([^']+)'/g)].map(m => m[1]).sort(), [...STATUS_QUE_PAUSAM].sort(), 'mesmas etapas na tela e no banco');

console.log(`${ok} conferências certas, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
