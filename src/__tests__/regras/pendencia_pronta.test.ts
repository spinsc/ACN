// Pendências de fabricação e compra (item 4.5 do PLANO_PCP.md, 23/12/2026): de quem é a vez, a previsão de chegada da compra e o aviso ao PCP quando a compra chega.
// OPs e pedidos inventados; as datas são de 2030 para a conta não depender do dia em que o teste roda.
import { describe, expect, it } from 'vitest';
import { esperandoQuem, previsaoDaPendencia, ROTULO_DO_RECEBI, ROTULO_DO_LIBERAR } from '../../PendenciaEspera';
import { semAvisoAoPcp, ehCompraDeOp, textoDoAvisoDaCompra, type PedidoQueChegou } from '../../PendenciaPronta';

const nada = { setor: false, recebido: false, liberado: false };
const setorFez = { setor: true, recebido: false, liberado: false };
const almoxFez = { setor: true, recebido: true, liberado: false };
const tudo = { setor: true, recebido: true, liberado: true };

describe('esperandoQuem: de quem é a vez', () => {
  it('o setor ainda não concluiu: diz QUAL setor (e a compra e a Engenharia têm a frase própria)', () => {
    expect(esperandoQuem({ setor: 'Compras' }, nada)).toEqual({ quem: 'setor', texto: 'esperando a compra chegar' });
    expect(esperandoQuem({ grupo: 'compra' }, nada)).toEqual({ quem: 'setor', texto: 'esperando a compra chegar' });
    expect(esperandoQuem({ setor: 'Serralheria' }, nada)).toEqual({ quem: 'setor', texto: 'esperando a Serralheria concluir' });
    expect(esperandoQuem({ setor: 'Chicotes' }, nada)).toEqual({ quem: 'setor', texto: 'esperando os Chicotes concluírem' });
    expect(esperandoQuem({ setor: 'Engenharia', tipo: 'engenharia_desenvolvimento' }, nada)).toEqual({ quem: 'setor', texto: 'esperando a Engenharia entregar o desenvolvimento' });
  });
  it('o nome do setor vem sem acento e sem maiúscula: "SERRALHERIA" e "chicotes" valem', () => {
    expect(esperandoQuem({ setor: 'SERRALHERIA' }, nada)?.texto).toBe('esperando a Serralheria concluir');
    expect(esperandoQuem({ setor: 'chicotes' }, nada)?.texto).toBe('esperando os Chicotes concluírem');
  });
  it('setor desconhecido ou sem nome: a frase genérica, nunca vazia', () => {
    expect(esperandoQuem({ setor: 'Laboratório' }, nada)?.texto).toBe('esperando o setor Laboratório concluir');
    expect(esperandoQuem({}, nada)?.texto).toBe('esperando o setor concluir');
  });
  it('o setor concluiu e falta o Almoxarifado receber', () => {
    expect(esperandoQuem({ setor: 'Chicotes' }, setorFez)).toEqual({ quem: 'almoxarifado', texto: 'esperando o Almoxarifado receber' });
  });
  it('o Almoxarifado recebeu e falta o PCP liberar', () => {
    expect(esperandoQuem({ setor: 'Chicotes' }, almoxFez)).toEqual({ quem: 'pcp', texto: 'pronta: falta o PCP liberar' });
  });
  it('as três etapas cumpridas: não há ninguém a esperar', () => {
    expect(esperandoQuem({ setor: 'Chicotes' }, tudo)).toBeNull();
  });
});

describe('previsaoDaPendencia: quando a compra deve chegar', () => {
  const hoje = '2030-12-10';
  it('compra que não chegou, com data futura: "previsão dd/mm", sem atraso', () => {
    expect(previsaoDaPendencia({ setor: 'Compras', previsao: '2030-12-20' }, nada, hoje)).toEqual({ texto: 'previsão 20/12', atrasada: false, detalhe: null });
  });
  it('a data de hoje ainda não é atraso; a de ontem é, e o texto diz', () => {
    expect(previsaoDaPendencia({ setor: 'Compras', previsao: '2030-12-10' }, nada, hoje)?.atrasada).toBe(false);
    expect(previsaoDaPendencia({ setor: 'Compras', previsao: '2030-12-09' }, nada, hoje)).toEqual({ texto: 'previsão 09/12, atrasada', atrasada: true, detalhe: null });
  });
  it('aceita a data com hora (a coluna do pedido às vezes vem assim)', () => {
    expect(previsaoDaPendencia({ setor: 'Compras', previsao: '2030-12-20T00:00:00+00:00' }, nada, hoje)?.texto).toBe('previsão 20/12');
  });
  it('a frase por fornecedor do pedido de vários fornecedores vai como detalhe', () => {
    expect(previsaoDaPendencia({ grupo: 'compra', previsao: '2030-12-20', detalhe: 'A: recebida 08/12 · B: 20/12' }, nada, hoje)?.detalhe).toBe('A: recebida 08/12 · B: 20/12');
  });
  it('compra que já chegou não tem previsão', () => {
    expect(previsaoDaPendencia({ setor: 'Compras', previsao: '2030-12-20' }, setorFez, hoje)).toBeNull();
  });
  it('só a compra tem previsão: a fabricação não promete data', () => {
    expect(previsaoDaPendencia({ setor: 'Serralheria', previsao: '2030-12-20' }, nada, hoje)).toBeNull();
  });
  it('sem data, ou com data que não é data: nada (nunca "previsão NaN")', () => {
    expect(previsaoDaPendencia({ setor: 'Compras' }, nada, hoje)).toBeNull();
    expect(previsaoDaPendencia({ setor: 'Compras', previsao: 'em breve' }, nada, hoje)).toBeNull();
    expect(previsaoDaPendencia({ setor: 'Compras', previsao: null }, nada, hoje)).toBeNull();
  });
});

describe('o aviso ao PCP quando a compra chega', () => {
  const pedido: PedidoQueChegou = { id: 'ped1', vinculo_tipo: 'op', vinculo_id: 'op1', numero_pedido: 'PC-00007', numero_oc: 'OC-2030-0007', descricao_material: 'Rack de teto\n2× parafuso\n1× porca' };
  const op = { id: 'op1', opl: 'A9001.2630', status_geral: 'Aguardando Almox', excluida_em: null, pendencias_kit: {} };

  it('só a compra ligada a uma OP vira pendência dela', () => {
    expect(ehCompraDeOp(pedido)).toBe(true);
    expect(ehCompraDeOp({ ...pedido, vinculo_tipo: 'estoque' })).toBe(false);
    expect(ehCompraDeOp({ ...pedido, vinculo_tipo: 'os' })).toBe(false);
    expect(ehCompraDeOp({ ...pedido, vinculo_tipo: 'pv' })).toBe(false);
    expect(ehCompraDeOp({ ...pedido, vinculo_tipo: null })).toBe(false);
    expect(ehCompraDeOp({ ...pedido, vinculo_id: null })).toBe(false);
    expect(ehCompraDeOp({ ...pedido, id: null })).toBe(false);
    expect(ehCompraDeOp(null)).toBe(false);
  });
  it('compra de OP viva, com a pendência ainda por liberar: avisa', () => {
    expect(semAvisoAoPcp(pedido, op)).toBeNull();
  });
  it('compra que não é de OP: não há o que avisar', () => {
    expect(semAvisoAoPcp({ ...pedido, vinculo_tipo: 'estoque' }, op)).toBe('nao_e_de_op');
    expect(semAvisoAoPcp({ ...pedido, vinculo_tipo: 'os' }, op)).toBe('nao_e_de_op');
  });
  it('a OP não foi achada (o vínculo aponta para outro registro): não avisa, e não é erro', () => {
    expect(semAvisoAoPcp(pedido, null)).toBe('op_nao_achada');
    expect(semAvisoAoPcp(pedido, undefined)).toBe('op_nao_achada');
    expect(semAvisoAoPcp(pedido, { opl: 'A9001.2630' })).toBe('op_nao_achada');
  });
  it('OP faturada, entregue para faturar, cancelada ou excluída: não há mais o que liberar', () => {
    expect(semAvisoAoPcp(pedido, { ...op, status_geral: 'Faturado' })).toBe('op_encerrada');
    expect(semAvisoAoPcp(pedido, { ...op, status_geral: 'Faturado e Disponivel para Entrega' })).toBe('op_encerrada');
    expect(semAvisoAoPcp(pedido, { ...op, status_geral: 'Cancelado' })).toBe('op_encerrada');
    expect(semAvisoAoPcp(pedido, { ...op, excluida_em: '2030-12-01T10:00:00Z' })).toBe('op_encerrada');
  });
  it('o PCP já liberou ESTA pendência: não avisa de novo', () => {
    expect(semAvisoAoPcp(pedido, { ...op, pendencias_kit: { ped1: { liberado: { por: 'ZZ', em: '2030-12-02T10:00:00Z' } } } })).toBe('ja_liberada');
  });
  it('a liberação de OUTRA pendência, ou uma marca vazia, não impede o aviso', () => {
    expect(semAvisoAoPcp(pedido, { ...op, pendencias_kit: { outra: { liberado: { por: 'ZZ', em: 'x' } } } })).toBeNull();
    expect(semAvisoAoPcp(pedido, { ...op, pendencias_kit: { ped1: { liberado: null } } })).toBeNull();
    expect(semAvisoAoPcp(pedido, { ...op, pendencias_kit: null })).toBeNull();
  });
  it('o texto diz qual compra chegou (a OC, ou o pedido na falta dela) e o que fazer, sem as linhas de item', () => {
    expect(textoDoAvisoDaCompra(pedido)).toBe('Pendência pronta para liberar: a compra OC-2030-0007 (Rack de teto) chegou. Falta o PCP liberar a pendência para a produção.');
    expect(textoDoAvisoDaCompra({ ...pedido, numero_oc: null })).toContain('a compra PC-00007 (');
  });
  it('sem descrição o texto não leva parênteses vazios; descrição enorme é encurtada', () => {
    expect(textoDoAvisoDaCompra({ ...pedido, descricao_material: null })).toBe('Pendência pronta para liberar: a compra OC-2030-0007 chegou. Falta o PCP liberar a pendência para a produção.');
    const longo = textoDoAvisoDaCompra({ ...pedido, descricao_material: 'X'.repeat(300) });
    expect(longo).toContain('(' + 'X'.repeat(89) + '…)');
    expect(longo.length).toBeLessThan(220);
  });
});

describe('os nomes dos botões', () => {
  it('dizem o que o clique faz (decidido com o Matheus em 23/12/2026)', () => {
    expect(ROTULO_DO_RECEBI).toBe('Confirmar: material recebido');
    expect(ROTULO_DO_LIBERAR).toBe('Liberar pendência para a produção');
  });
});
