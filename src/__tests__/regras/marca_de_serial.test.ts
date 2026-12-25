// A caixa "Serial" da lista de material grava no Cadastro de itens (SerialDosItens.ts, gravarMarcaDeSerial). Segurança do banco, onda 6c (25/12/2026): quem não pode
// alterar o item recebe do banco "ok, 0 linhas"; a tela tem de dizer que não gravou, e o histórico não pode registrar o que não aconteceu. Dados inventados.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Resposta = { data?: unknown; error?: { message: string } | null };
interface Passo {
  select(colunas?: string): Passo;
  update(campos: unknown): Passo;
  eq(coluna: string, valor: unknown): Passo;
  maybeSingle(): Passo;
  then(ok: (r: Resposta) => unknown): Promise<unknown>;
}

const gravados: unknown[] = [];
const historico = vi.fn();
let item: Resposta = { data: null, error: null };
let gravacao: Resposta = { data: [], error: null };

vi.mock('../../banco', () => {
  const de = (): Passo => {
    let gravando = false;
    const passo: Passo = {
      select: () => passo,
      update: (campos) => { gravando = true; gravados.push(campos); return passo; },
      eq: () => passo,
      maybeSingle: () => passo,
      then: (ok) => Promise.resolve(gravando ? gravacao : item).then(ok),
    };
    return passo;
  };
  return { bancoGeral: { from: de } };
});
vi.mock('../../AuditSystem', () => ({ logChange: (...a: unknown[]) => historico(...a) }));
vi.mock('../../ConfigEstrutura', () => ({ completarItensPeloNome: vi.fn() }));
vi.mock('../../DemandaItens', () => ({ estruturaParaDemanda: vi.fn() }));

import { gravarMarcaDeSerial } from '../../SerialDosItens';

const sirene = { id: 'i-1', nome: 'ZZ SIRENE' };

describe('marcar que o item tem número de série', () => {
  beforeEach(() => { gravados.length = 0; historico.mockClear(); item = { data: { id: 'i-1', tem_serial: false, eh_conjunto_instalacao: false }, error: null }; gravacao = { data: [{ id: 'i-1' }], error: null }; });

  it('grava, registra no histórico e não devolve erro', async () => {
    expect(await gravarMarcaDeSerial(sirene, true)).toBeNull();
    expect(gravados).toEqual([{ tem_serial: true }]);
    expect(historico).toHaveBeenCalledTimes(1);
  });

  it('o banco que responde "ok, 0 linhas" é falha dita, e nada vai ao histórico', async () => {
    gravacao = { data: [], error: null };
    expect(await gravarMarcaDeSerial(sirene, true)).toContain('o banco não aplicou a mudança');
    expect(historico).not.toHaveBeenCalled();
  });

  it('a recusa do banco volta com o motivo dele, e nada vai ao histórico', async () => {
    gravacao = { data: null, error: { message: 'recusa inventada' } };
    expect(await gravarMarcaDeSerial(sirene, true)).toBe('recusa inventada');
    expect(historico).not.toHaveBeenCalled();
  });

  it('o Conjunto Elétrico e o item que sumiu nem chegam a gravar', async () => {
    item = { data: { id: 'i-1', tem_serial: false, eh_conjunto_instalacao: true }, error: null };
    expect(await gravarMarcaDeSerial(sirene, true)).toContain('nunca tem número de série');
    item = { data: null, error: null };
    expect(await gravarMarcaDeSerial(sirene, true)).toContain('não foi encontrado');
    expect(gravados).toEqual([]);
  });
});
