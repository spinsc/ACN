import { describe, expect, it } from 'vitest';
import {
  contarPorSituacao, filtrarFornecedores, fraseDaGravacao, lerResposta, marcaDoFornecedor, marcaMudou, pedidoDaMarca, situacaoDoFornecedor, type FornecedorDasNotas,
} from '../../CentroDoFornecedor';
import { itensDasContasAPagar, lerContasNoCentro } from '../../ContasAPagarAvulso';

const f = (extra: Partial<FornecedorDasNotas> = {}): FornecedorDasNotas => ({
  documento: '11222333000144', nome: 'Fornecedor Inventado Ltda', contas: 2, total: 300.5, com_pedido: 0, centro_custo_id: null, passa_pelo_compras: null,
  atualizado_em: null, atualizado_por_nome: null, ...extra,
});

describe('a marca do fornecedor', () => {
  it('sem resposta é "sem marca"; passar pelo Compras manda; centro soma', () => {
    expect(situacaoDoFornecedor(f())).toBe('sem_marca');
    expect(situacaoDoFornecedor(f({ passa_pelo_compras: false }))).toBe('sem_marca');
    expect(situacaoDoFornecedor(f({ passa_pelo_compras: false, centro_custo_id: 'c1' }))).toBe('centro');
    expect(situacaoDoFornecedor(f({ passa_pelo_compras: true, centro_custo_id: 'c1' }))).toBe('compras');
  });
  it('filtra por situação, por nome sem acento e pelos dígitos do CNPJ', () => {
    const lista = [f({ nome: 'Açougue do Zé' }), f({ documento: '99888777000166', nome: 'Outro', passa_pelo_compras: true })];
    expect(filtrarFornecedores(lista, 'sem_marca', '')).toHaveLength(1);
    expect(filtrarFornecedores(lista, 'todos', 'acougue')).toHaveLength(1);
    expect(filtrarFornecedores(lista, 'todos', '99.888')).toHaveLength(1);
    expect(filtrarFornecedores(lista, 'compras', 'acougue')).toHaveLength(0);
    expect(contarPorSituacao(lista)).toEqual({ sem_marca: 1, compras: 1, centro: 0 });
  });
  it('só grava o que mudou; passar pelo Compras ignora o centro', () => {
    const atual = f({ passa_pelo_compras: false, centro_custo_id: 'c1' });
    expect(marcaMudou(atual, marcaDoFornecedor(atual))).toBe(false);
    expect(marcaMudou(atual, { centro_custo_id: 'c2', passa: false })).toBe(true);
    expect(marcaMudou(f({ passa_pelo_compras: true }), { centro_custo_id: 'c9', passa: true })).toBe(false);
  });
  it('o pedido ao banco: com Compras não vai centro; sem nada é retirar a marca', () => {
    expect(pedidoDaMarca(f({ atualizado_em: 't1' }), { centro_custo_id: 'c1', passa: true })).toMatchObject({ passa_pelo_compras: true, centro_custo_id: null, remover: false, atualizado_em: 't1' });
    expect(pedidoDaMarca(f(), { centro_custo_id: '', passa: false })).toMatchObject({ centro_custo_id: null, remover: true });
    expect(pedidoDaMarca(f(), { centro_custo_id: 'c1', passa: false })).toMatchObject({ centro_custo_id: 'c1', remover: false });
  });
  it('a frase de depois de gravar diz o que ficou por ser de mês fechado', () => {
    expect(fraseDaGravacao('X', { contas_mudadas: 1, contas_de_mes_fechado: 0 })).toBe('X: 1 conta de nota atualizada.');
    expect(fraseDaGravacao('X', { contas_mudadas: 14, contas_de_mes_fechado: 3 })).toBe('X: 14 contas de nota atualizadas; 3 de mês fechado ficaram como estavam.');
  });
  it('resposta fora do formato não vira lista vazia', () => {
    expect(lerResposta(null)).toBeNull();
    expect(lerResposta({ fornecedores: [{ nome: 'sem documento' }], centros: [] })).toBeNull();
    expect(lerResposta({ fornecedores: [], centros: [] })).toEqual({ fornecedores: [], centros: [] });
  });
});

describe('a conta de nota no painel do centro', () => {
  const linha = (extra: object = {}) => ({
    titulo_id: 't1', numero: 'TP-00001', descricao: null, credor: 'Fornecedor', empresa: 'ACN', centro_custo_id: 'c1', percentual: 100,
    competencia: '2026-11-03', vencimento: '2027-01-02', valor: 100, valor_a_confirmar: false, origem: 'nota_parcela', categoria_id: null, situacao: 'aberto', nota_numero: 5029, ...extra,
  });
  it('em aberto é comprometido; paga é realizado; o mês é o da nota', () => {
    const [aberta, paga] = itensDasContasAPagar(lerContasNoCentro([linha(), linha({ titulo_id: 't2', situacao: 'pago', valor: 101.5 })])!);
    expect(aberta).toMatchObject({ tipo: 'nota', status: 'Nota de entrada', realizado: 0, comprometido: 100, ano: 2026, mes: 11, numero: 'NF 5029 · TP-00001', descricao: 'Fornecedor' });
    expect(paga).toMatchObject({ status: 'Nota paga', realizado: 101.5, comprometido: 0 });
  });
  it('a conta sem nota continua como era, mesmo com o banco antigo (sem situação)', () => {
    const [c] = itensDasContasAPagar(lerContasNoCentro([linha({ origem: 'avulso', situacao: undefined, nota_numero: undefined, descricao: 'Aluguel' })])!);
    expect(c).toMatchObject({ tipo: 'conta', status: 'Conta a pagar', comprometido: 100, realizado: 0, numero: 'TP-00001', descricao: 'Aluguel' });
  });
});
