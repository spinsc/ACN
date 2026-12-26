// Todo campo da janela "Editar OP" do Comercial (CAMPOS_OPL_COMERCIAL) tem de entrar no que o salvar grava (oplPayload, no CrmTab). Em 26/12/2026 dois campos
// apareciam na janela e nunca eram gravados (NFS-e e a empresa da nota de serviço): a pessoa digitava, a tela dizia salvo e nada mudava.
import { describe, it, expect } from 'vitest';

const fontes = import.meta.glob<string>(['../../OplEdicao.tsx', '../../CrmTab.tsx'], { query: '?raw', import: 'default', eager: true });
const ler = (arquivo: string) => fontes[`../../${arquivo}`].replace(/\r\n/g, '\n');
const trecho = (texto: string, de: string, ate: string) => {
  const i = texto.indexOf(de), f = texto.indexOf(ate, i);
  if (i < 0 || f < 0) throw new Error(`não achei o trecho ${de}`);
  return texto.slice(i, f);
};

describe('a edição da OP pelo Comercial', () => {
  it('grava todo campo que a janela mostra', () => {
    const janela = trecho(ler('OplEdicao.tsx'), 'export const CAMPOS_OPL_COMERCIAL', '\n];');
    const campos = [...janela.matchAll(/\bcampo: '([a-z_]+)'/g)].map(m => m[1]);
    const crm = ler('CrmTab.tsx');
    const payload = trecho(crm, 'const oplPayload:', '\n    };');
    const gravados = new Set([...payload.matchAll(/^\s+([a-z_]+):/gm), ...crm.matchAll(/\boplPayload\.([a-z_]+)\s*=/g)].map(m => m[1]));
    expect(campos.length).toBeGreaterThan(50);
    expect(campos.filter(c => !gravados.has(c))).toEqual([]);
  });
});
