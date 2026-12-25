// Onda 6 do PLANO_COMERCIAL.md: para onde a OP devolvida volta, a lista "Falta:" da Nova OP e o pedido de cadastro de item. Contas feitas à mão, dados inventados.
import { describe, it, expect } from 'vitest';
import { destinoDaDevolucao, motivoDaDevolucao, perguntaDoReenvio, perguntaDoReenvioDoLote, podeCorrigirNoComercial } from '../../ReenvioRegras';
import { faltasDaNovaOp, linhaDeFaltasDaNovaOp, type EntradaDaNovaOp } from '../../FaltasDaNovaOp';
import { alvosDoPedidoDeCadastro, chaveDoPedido, textoDoPedidoDeCadastro } from '../../PedidoDeCadastroRegras';
import type { Opl } from '../../OpTipo';

const op = (extra: Record<string, unknown> = {}): Opl => ({ id: 'a', opl: 'A9901.2612', tipo_projeto: 'Sinalização', veiculo_id: 'v1', data_chegada_pcp: '2026-12-01', ...extra });
const dev = (setor: string | null) => ({ opl_id: 'a', setor, usuario_nome: 'Fulano Inventado', data_hora: '2026-12-20T10:00:00Z' });

describe('reenvio da OP devolvida', () => {
  it('volta para quem devolveu; sem registro, ao PCP', () => {
    expect(destinoDaDevolucao(op(), dev('Fiscal'))).toMatchObject({ setor: 'Fiscal', status: 'Aguarda Emissao NF', registrado: true });
    expect(destinoDaDevolucao(op(), dev('PCP'))).toMatchObject({ setor: 'PCP', status: 'Em Espera PCP', registrado: true });
    expect(destinoDaDevolucao(op(), null)).toMatchObject({ setor: 'PCP', registrado: false });
    // o Telecom só recebe de volta a OP que nasceu direto nele: Rádio sem veículo, sem relógio do PCP
    expect(destinoDaDevolucao(op({ tipo_projeto: 'Radio', veiculo_id: null, data_chegada_pcp: null, fluxo_entrega: 'envio_material' }), dev('Telecom')).setor).toBe('Telecom');
    expect(destinoDaDevolucao(op(), dev('Telecom')).setor).toBe('PCP');
  });
  it('diz o motivo, e quando não há', () => {
    expect(motivoDaDevolucao(op({ obs_devolucao: '  Falta o chassi ' }))).toBe('Falta o chassi');
    expect(motivoDaDevolucao(op())).toBe('—');
  });
  it('as perguntas dizem o que fica de fora e quando ninguém está registrado', () => {
    const d = destinoDaDevolucao(op({ obs_devolucao: 'x' }), null);
    expect(perguntaDoReenvio(op({ obs_devolucao: 'x' }), d)).toContain('Não há registro de quem devolveu');
    const txt = perguntaDoReenvioDoLote({ prontas: [{ o: op({ obs_devolucao: 'motivo y' }), d: destinoDaDevolucao(op(), dev('PCP')) }], deFora: ['A9902: falta o fluxo'], aoFiscal: 2 });
    expect(txt).toContain('Reenviar 1 OP(s)');
    expect(txt).toContain('A9901.2612 → o PCP (motivo y)');
    expect(txt).toContain('Ficam de fora:\nA9902: falta o fluxo');
    expect(txt).toContain('As 2 devolvidas pelo Fiscal');
  });
  it('quem corrige: aba Comercial, lista vazia ou Admin', () => {
    expect(podeCorrigirNoComercial({ perfil: 'Comercial', abas_permitidas: ['crm'] })).toBe(true);
    expect(podeCorrigirNoComercial({ perfil: 'PCP', abas_permitidas: ['pcp'] })).toBe(false);
    expect(podeCorrigirNoComercial({ perfil: 'PCP', abas_permitidas: [] })).toBe(true);
    expect(podeCorrigirNoComercial({ perfil: 'Admin', abas_permitidas: ['pcp'] })).toBe(true);
    expect(podeCorrigirNoComercial(null)).toBe(false);
  });
});

const completa: EntradaDaNovaOp = {
  tipo: 'OP', empresa: 'ACN', cliente: 'Cliente Inventado', faltaDocumento: null, numeroDaOp: 'A9901.2612', semPv: false, descricaoDoProblema: '', valorTotalInvalido: null,
  erroDosDias: null, faltaPrazoDeEnvio: false, fluxoMisto: false, erroDoServico: null, responsavel: 'Fulano', fluxo: 'adaptacao_matriz', erroDosGrupos: null, origemDaVenda: 'Venda direta',
  veiculo: { erroAoConferir: '', conferindo: false, radio: false, conferindoMisto: false, erroNoMisto: '', semNoMisto: [], faltaNoCarro: 'nao' },
  quantidade: '1', valoresInvalidos: [], pv: { erro: '', conferindo: false }, faltaQuemPagaOFrete: false, faltaSomarFrete: false, faltaNoEndereco: [], semItens: false,
};

describe('a lista "Falta:" da Nova OP', () => {
  it('formulário completo não falta nada', () => {
    expect(faltasDaNovaOp(completa)).toEqual([]);
    expect(linhaDeFaltasDaNovaOp([])).toEqual({ mostradas: [], restantes: 0, total: 0 });
  });
  it('junta tudo, na ordem da tela, com a frase de sempre primeiro', () => {
    const f = faltasDaNovaOp({ ...completa, empresa: '', cliente: ' ', responsavel: '', origemDaVenda: '', semItens: true });
    expect(f.map((x) => x.chave)).toEqual(['empresa', 'cliente', 'responsavel', 'origem', 'itens']);
    expect(f[0].mensagem).toBe('Escolha a empresa (ACN ou Detech).');
  });
  it('a linha mostra 4 e diz quantas mais', () => {
    const f = faltasDaNovaOp({ ...completa, empresa: '', cliente: '', numeroDaOp: '', responsavel: '', origemDaVenda: '', semItens: true });
    expect(linhaDeFaltasDaNovaOp(f)).toMatchObject({ restantes: 2, total: 6 });
  });
  it('a OS só pede o que é dela', () => {
    const f = faltasDaNovaOp({ ...completa, tipo: 'OS', numeroDaOp: '', fluxo: '', origemDaVenda: '', semItens: true, descricaoDoProblema: '', valorTotalInvalido: 'abc' });
    expect(f.map((x) => x.chave)).toEqual(['problema', 'valor']);
  });
  it('veículo: leitura que falha pede para tentar de novo, lote sem veículo diz as unidades', () => {
    expect(faltasDaNovaOp({ ...completa, veiculo: { ...completa.veiculo, erroAoConferir: 'x' } })[0].mensagem).toContain('Tentar de novo');
    const m = faltasDaNovaOp({ ...completa, fluxoMisto: true, veiculo: { ...completa.veiculo, semNoMisto: ['02', '03'] } });
    expect(m[0].mensagem).toContain('02, 03');
    expect(faltasDaNovaOp({ ...completa, fluxoMisto: true, veiculo: { ...completa.veiculo, erroNoMisto: 'y' } })[0].releiaOVeiculo).toBe(true);
    expect(faltasDaNovaOp({ ...completa, veiculo: { ...completa.veiculo, radio: true, conferindo: true } })).toEqual([]);
  });
  it('quantidade, endereço e frete', () => {
    expect(faltasDaNovaOp({ ...completa, quantidade: '2,5' })[0].chave).toBe('quantidade');
    expect(faltasDaNovaOp({ ...completa, quantidade: '0' })[0].chave).toBe('quantidade');
    expect(faltasDaNovaOp({ ...completa, faltaNoEndereco: ['rua', 'número'] })[0].mensagem).toContain('rua e número');
    expect(faltasDaNovaOp({ ...completa, faltaQuemPagaOFrete: true, faltaSomarFrete: true }).map((x) => x.chave)).toEqual(['frete', 'somar']);
  });
});

describe('pedir o cadastro de um item', () => {
  it('a chave junta grafias iguais', () => {
    expect(chaveDoPedido('  Chicote  Três ')).toBe(chaveDoPedido('chicote tres'));
  });
  it('vai aos Admins, menos quem pede e a conta de teste', () => {
    const r = alvosDoPedidoDeCadastro([
      { id: '1', nome: 'Um' }, { id: '2', nome: 'ZZTESTE (conta de teste)' }, { id: '3', nome: 'Três', ativo: false }, { id: '4', nome: 'Quatro' },
    ], '4');
    expect(r).toEqual([{ id: '1', nome: 'Um' }]);
  });
  it('o texto diz o item, quem e para onde', () => {
    expect(textoDoPedidoDeCadastro('Item X', 'a OP 1', 'Ana')).toBe('Cadastrar o item "Item X" (pedido por Ana para a OP 1). A OP não é criada sem o código.');
  });
});
