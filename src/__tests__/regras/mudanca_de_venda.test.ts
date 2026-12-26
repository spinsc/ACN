// Mudar a venda de uma OP que já saiu do Comercial (Onda 3 do PLANO_COMERCIAL.md, 3.1 e 3.3). Dados inventados.
import { describe, it, expect } from 'vitest';
import { kitFechado, motivoDaTrava, pedeMotivo, saiuDoComercial, setoresDaMudanca, textoDaMudanca, camposDaVenda, destinoDoFrete, freteComOutroEndereco, pedidosEmAberto, textoDoCorrigido, notaEmitida, motivoDaNota } from '../../MudancaDeVenda';
import { alvosDoSetor } from '../../PausaDaOpRegras';
import { pedidoDeFrete } from '../../PlanoDaEmbalagem';
import { textoDoAvisoDeEndereco } from '../../EnderecoDoComercial';
import { textoDoPedidoDeDocumento } from '../../ClienteDocumentoOp';

const op = (status_geral: string, extra: Record<string, unknown> = {}) => ({ id: 'x', opl: 'A1.2612', status_geral, ...extra });

describe('a trava depois do kit', () => {
  it('o kit está fechado depois do Almoxarifado, e a OP devolvida ao Comercial volta a abrir', () => {
    for (const s of ['Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial', 'Aguardando Almox', 'Aguardando Servico de Terceiro']) expect(kitFechado(op(s))).toBe(false);
    for (const s of ['Kit OK - Aguardando PCP', 'Aguardando Inicio Producao', 'Em Producao', 'Aguardando Embalagem', 'Aguardando Liberacao Comercial', 'Aguarda Emissao NF']) expect(kitFechado(op(s))).toBe(true);
    expect(kitFechado(op('Aguardando Almox', { envio_partes: { Telecom: {} } }))).toBe(true);   // venda composta com uma parte embalada
    expect(kitFechado(op(''))).toBe(false);
  });
  it('quem não é gerente não muda o que refaz; o resto ele muda', () => {
    const fechado = op('Em Producao');
    for (const campo of ['itens_vendidos', 'veiculo_id', 'modelo', 'veiculo', 'fluxo_entrega', 'quantidade', 'tipo_projeto', 'frete_responsavel']) {
      expect(motivoDaTrava(fechado, { [campo]: 'x' }, false)).toContain('só muda por pedido');
      expect(motivoDaTrava(fechado, { [campo]: 'x' }, true)).toBe('');
      expect(motivoDaTrava(op('Aguardando Almox'), { [campo]: 'x' }, false)).toBe('');
    }
    for (const campo of ['chassi', 'placa', 'data_chegada_veiculo', 'data_prevista_entrega', 'cliente_nome', 'cliente_documento', 'destino_cep', 'observacoes_comercial'])
      expect(motivoDaTrava(fechado, { [campo]: 'x' }, false)).toBe('');
  });
  it('o gerente escreve o motivo só quando mexe no travado depois do kit', () => {
    expect(pedeMotivo(op('Em Producao'), { quantidade: 2 }, true)).toBe(true);
    expect(pedeMotivo(op('Em Producao'), { chassi: 'x' }, true)).toBe(false);
    expect(pedeMotivo(op('Aguardando Almox'), { quantidade: 2 }, true)).toBe(false);
    expect(pedeMotivo(op('Em Producao'), { quantidade: 2 }, false)).toBe(false);
  });
});

describe('a trava depois da nota (D7)', () => {
  it('a nota saiu com número, com dia de emissão ou com a OP faturada; zeros e traços não valem', () => {
    for (const extra of [{}, { numero_nf: '' }, { numero_nf: '0000' }, { numero_nf: '-' }, { numero_nf_servico: '000' }, { data_emissao_nf: null }]) expect(notaEmitida(op('Em Producao', extra))).toBe(false);
    for (const extra of [{ numero_nf: '4521' }, { numero_nf_servico: '77' }, { data_emissao_nf: '2026-12-20T12:00:00Z' }]) expect(notaEmitida(op('Em Producao', extra))).toBe(true);
    for (const s of ['Faturado', 'Faturado e Disponivel para Entrega']) expect(notaEmitida(op(s))).toBe(true);
    for (const s of ['Aguarda Emissao NF', 'Cancelado']) expect(notaEmitida(op(s))).toBe(false);
  });
  it('quem não é gerente não muda valor nem número da nota; o gerente muda; o resto é livre', () => {
    const comNota = op('Em Producao', { numero_nf: '4521' });
    for (const campo of ['valor_total', 'numero_nf', 'numero_nf_servico']) {
      expect(motivoDaNota(comNota, { [campo]: 'x' }, false)).toContain('A nota desta OP já saiu');
      expect(motivoDaNota(comNota, { [campo]: 'x' }, true)).toBe('');
      expect(motivoDaNota(op('Em Producao'), { [campo]: 'x' }, false)).toBe('');
    }
    for (const campo of ['chassi', 'observacoes_comercial', 'valor_mao_de_obra', 'destino_cep']) expect(motivoDaNota(comNota, { [campo]: 'x' }, false)).toBe('');
  });
});

describe('quem fica sabendo', () => {
  it('quem está com a OP, e o PCP quando a lista já saiu', () => {
    expect(setoresDaMudanca(op('Aguardando Almox', { status_bom: 'BOM Liberado' }), false).map(s => s.rotulo)).toEqual(['Almoxarifado', 'PCP']);
    expect(setoresDaMudanca(op('Aguardando Almox'), true).map(s => s.rotulo)).toEqual(['Telecom']);
    expect(setoresDaMudanca(op('Em Espera PCP', { status_bom: 'BOM Liberado' }), false).map(s => s.rotulo)).toEqual(['PCP']);
    expect(setoresDaMudanca(op('Aguarda Emissao NF'), false).map(s => s.rotulo)).toEqual(['Fiscal']);
    expect(setoresDaMudanca(op('Aguardando Liberacao Comercial', { status_bom: 'BOM Liberado' }), false).map(s => s.rotulo)).toEqual(['PCP']);
    expect(setoresDaMudanca(op('Aguardando Cotacao Frete'), false).map(s => s.rotulo)).toEqual(['Logística']);
  });
  it('só avisa a OP que já saiu do Comercial e não terminou', () => {
    expect(saiuDoComercial(op('Em Producao'))).toBe(true);
    for (const s of ['Devolvida Comercial', 'Faturado', 'Cancelado', '']) expect(saiuDoComercial(op(s))).toBe(false);
    expect(camposDaVenda({ chassi: '1', cliente_nome: 'x' })).toEqual([]);
    expect(camposDaVenda({ data_prevista_entrega: '2026-01-02', destino_uf: 'SC' })).toEqual(['destino_uf', 'data_prevista_entrega']);
  });
  it('o aviso vai aos responsáveis e a quem tem a aba, nunca ao autor, ao Admin sem responsabilidade ou à conta de teste', () => {
    const usuarios = [
      { id: '1', nome: 'Autor', abas_permitidas: ['pcp'] }, { id: '2', nome: 'Admin', perfil: 'Admin', abas_permitidas: ['pcp'] },
      { id: '3', nome: 'PCP', abas_permitidas: ['pcp'] }, { id: '4', nome: 'Chefe', perfil: 'Admin' }, { id: '5', nome: 'ZZTESTE (conta)', abas_permitidas: ['pcp'] },
      { id: '6', nome: 'Outro', abas_permitidas: ['rh'] },
    ];
    const setor = { rotulo: 'PCP', aba: 'pcp', responsaveis: 'PCP' };
    expect(alvosDoSetor(setor, { usuarios, responsaveis: [{ perfil: 'PCP', usuario_id: '4' }], autorId: '1' }).map(u => u.id)).toEqual(['3', '4']);
    expect(alvosDoSetor({ rotulo: 'Logística', aba: 'logistica', responsaveis: 'Logística' }, { usuarios: [{ id: '7', nome: 'Frete', abas_permitidas: ['logistica'] }, { id: '8', nome: 'Cotou' }], responsaveis: [], cotadores: ['Cotou'] }).map(u => u.id)).toEqual(['8']);
  });
  it('o histórico diz de → para, sem repetir o código do veículo', () => {
    const antes = { quantidade: 1, fluxo_entrega: 'envio_material', veiculo_id: 'a', modelo: 'Gol', data_prevista_entrega: '2026-12-01', itens_vendidos: [{ quantidade: 1, nome: 'Barra' }] };
    expect(textoDaMudanca(antes, { quantidade: 2, veiculo_id: 'b', modelo: 'Polo', data_prevista_entrega: '2027-01-05' }))
      .toBe('Modelo: Gol → Polo; Quantidade: 1 → 2; Previsão de entrega: 01/12/2026 → 05/01/2027');
    expect(textoDaMudanca(antes, { itens_vendidos: [{ quantidade: 2, nome: 'Sirene' }] })).toBe('Itens vendidos: 1× Barra → 2× Sirene');
    expect(textoDaMudanca(antes, { veiculo_id: 'b' })).toBe('Veículo do catálogo: trocado');
    expect(textoDaMudanca({}, { frete_responsavel: 'FOB' })).toBe('Frete (CIF/FOB): vazio → FOB');
  });
});

describe('o frete e quem pediu a correção', () => {
  const end = { destino_cep: '88130000', destino_cidade: 'Palhoça ', destino_uf: 'SC', destino_logradouro: 'Rua A', destino_numero: '10', destino_bairro: 'Centro', destino_complemento: 'sem complemento', destino_destinatario: ' Fulano', destino_telefone: '(48) 99999-0000' };
  it('o endereço que vai ao frete é o mesmo que a embalagem põe', () => {
    const daEmbalagem = pedidoDeFrete({ op: { id: 'x', opl: 'A1' }, f: { ...end, volumes: '1', peso_total: '1', altura: '1', largura: '1', comprimento: '1' } as never, usuario: {} as never, remessa: null });
    const { destino, cep_destino, destino_endereco, destino_destinatario, destino_telefone } = daEmbalagem;
    expect(destinoDoFrete(end)).toEqual({ destino, cep_destino, destino_endereco, destino_destinatario, destino_telefone });
  });
  it('acusa só quando o CEP ou a rua mudaram', () => {
    const frete = destinoDoFrete(end);
    expect(freteComOutroEndereco(frete, end)).toBe(false);
    expect(freteComOutroEndereco(frete, { ...end, destino_numero: '12' })).toBe(true);
    expect(freteComOutroEndereco(frete, { ...end, destino_cep: '88131-000' })).toBe(true);
    expect(freteComOutroEndereco({ cep_destino: null }, end)).toBe(false);
  });
  it('acha o pedido de correção ainda sem resposta, com o texto de verdade', () => {
    const pediu = { texto: textoDoAvisoDeEndereco({ op: { id: 'x', opl: 'A1' }, quem: 'Almox', faltas: ['CEP'] }), usuario_id: 'u1', usuario_nome: 'Almox', criado_em: '2026-12-01T10:00:00Z' };
    const doc = { texto: textoDoPedidoDeDocumento({ op: { id: 'x', opl: 'A1' }, quem: 'Log' }), usuario_id: 'u2', usuario_nome: 'Log', criado_em: '2026-12-02T10:00:00Z' };
    expect(pedidosEmAberto([pediu, doc], 'A1')).toEqual({ endereco: { id: 'u1', nome: 'Almox' }, documento: { id: 'u2', nome: 'Log' } });
    const respondido = { texto: textoDoCorrigido('A1', 'endereco', 'Vendedor'), usuario_id: 'u3', criado_em: '2026-12-03T10:00:00Z' };
    expect(pedidosEmAberto([pediu, respondido, doc], 'A1')).toEqual({ endereco: null, documento: { id: 'u2', nome: 'Log' } });
    expect(pedidosEmAberto([pediu], 'A10')).toEqual({ endereco: null, documento: null });
  });
});
