import { beforeEach, describe, expect, it, vi } from 'vitest';

// O disparo do e-mail na confirmação da compra (26/12/2026), com o banco e o envio simulados. Dados inventados.

const estado: { pedido: unknown; cotacoes: unknown; fornecedores: unknown; erroFornecedor: unknown; envio: unknown; antes: unknown } = { pedido: null, cotacoes: null, fornecedores: null, erroFornecedor: null, envio: null, antes: [] };
const enviados: { to: string; subject: string; html: string }[] = [];

vi.mock('../../banco', () => {
  const consulta = (tabela: string) => {
    const resposta = () => tabela === 'pcp_pedidos_compra_historico' ? { data: estado.antes, error: null }
      : tabela === 'pcp_pedidos_compra' ? { data: estado.pedido, error: null }
      : tabela === 'pcp_cotacoes_fornecedores' ? { data: estado.cotacoes, error: null }
        : { data: estado.fornecedores, error: estado.erroFornecedor };
    const q: Record<string, unknown> = {};
    q.select = () => q; q.eq = () => q; q.single = async () => resposta();
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve(resposta()).then(ok);   // a consulta que termina no filtro
    q.in = async () => resposta();
    return q;
  };
  return { bancoCompras: { from: consulta, functions: { invoke: async (_: string, o: { body: { to: string; subject: string; html: string } }) => { enviados.push(o.body); return estado.envio; } } } };
});
vi.mock('../../EmpresasDados', () => ({ lerPerfisDasEmpresas: async () => ({ perfis: [{ codigo: 'ACN', razao_social: 'Empresa Exemplo', cnpj: '11222333000181' }], erro: null }) }));

import { enviarPedidoAosFornecedores } from '../../PedidoAoFornecedorDados';

const historico: string[] = [];
const mandar = () => enviarPedidoAosFornecedores({ pedidoId: 'p1', quem: { nome: 'Comprador', email: 'c@exemplo.com.br' }, registrar: async t => { historico.push(t); } });

beforeEach(() => {
  enviados.length = 0; historico.length = 0;
  estado.pedido = { numero_pedido: 'PC-00001', numero_oc: 'OC-2030-0001', empresa: 'ACN', itens: [{ nome: 'Sirene', quantidade: 2 }], vencedoras: [{ cotacao_id: 'c1', itens: [0] }] };
  estado.cotacoes = [{ id: 'c1', fornecedor_id: 'f1', itens: [{ indice: 0, valor_unitario: 10 }] }];
  estado.fornecedores = [{ id: 'f1', nome: 'Fornecedor Um', email: 'um@exemplo.com.br', recebe_pedido_automatico: true }];
  estado.erroFornecedor = null;
  estado.antes = [];
  estado.envio = { data: { ok: true }, error: null };
});

describe('envio do pedido ao confirmar a compra', () => {
  it('manda ao marcado, com o número da ordem, e anota no histórico', async () => {
    const r = await mandar();
    expect(r).toEqual({ enviados: ['Fornecedor Um (um@exemplo.com.br)'], falhas: [] });
    expect(enviados.map(e => [e.to, e.subject])).toEqual([['um@exemplo.com.br', 'Pedido de compra OC-2030-0001 — ACN']]);
    expect(historico).toEqual(['Pedido enviado por e-mail a Fornecedor Um (um@exemplo.com.br).']);
  });
  it('falha do envio é dita e fica no histórico; nunca vale como enviado', async () => {
    estado.envio = { data: null, error: { message: 'SMTP não configurado' } };
    const r = await mandar();
    expect(r.enviados).toEqual([]);
    expect(r.falhas[0]).toContain('o e-mail NÃO saiu (SMTP não configurado)');
    expect(historico[0]).toContain('FALHA');
  });
  it('quem já tinha recebido é avisado de que a nova versão substitui a anterior', async () => {
    estado.antes = [{ motivo: 'Pedido enviado por e-mail a Fornecedor Um (um@exemplo.com.br).' }];
    await mandar();
    expect(enviados[0].subject).toBe('ATUALIZAÇÃO — Pedido de compra OC-2030-0001 — ACN');
    expect(enviados[0].html).toContain('substitui o que foi enviado antes');
  });
  it('não marcado: nada sai e nada é dito', async () => {
    estado.fornecedores = [{ id: 'f1', nome: 'Fornecedor Um', email: 'um@exemplo.com.br', recebe_pedido_automatico: false }];
    expect(await mandar()).toEqual({ enviados: [], falhas: [] });
    expect(enviados).toEqual([]);
  });
  it('banco ainda sem a marca: o recurso não existe, sem falha; outra recusa é falha', async () => {
    estado.fornecedores = null; estado.erroFornecedor = { code: '42703', message: 'column does not exist' };
    expect(await mandar()).toEqual({ enviados: [], falhas: [] });
    estado.erroFornecedor = { code: '57014', message: 'timeout' };
    expect((await mandar()).falhas[0]).toContain('timeout');
  });
});
