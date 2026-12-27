import { describe, expect, it } from 'vitest';
import { avisoDaConclusao, linhasDoRoteiroNoSetor, montarRoteiroDaOp, textoDoRoteiroNoHistorico, type MarcaDoRoteiro } from '../../RoteiroDaOp';
import type { EtapaDoRoteiro } from '../../RoteiroMontagem';

const etapa = (id: string, item_id: string, ordem: number, tempo_min: number | null = null): EtapaDoRoteiro =>
  ({ id, veiculo_id: 'v', item_id, ordem, texto: 'passo ' + id, foto: null, materiais: [], tempo_min, atualizado_em: '' });
const marca = (etapa_id: string): MarcaDoRoteiro => ({ etapa_id, em: '2026-12-27T12:00:00Z', por: 'Pessoa Inventada' });

describe('roteiro da OP', () => {
  const linhas = [
    { item_id: 'sirene', nome: 'SIRENE', quantidade: 1 },
    { item_id: 'led', nome: 'INTERLED', quantidade: 2 },
    { item_id: 'led', nome: 'INTERLED', quantidade: '1' },
    { item_id: 'barra', nome: 'BARRA' },
    { nome: 'INSTALAÇÃO DIGITADA' },
    { nome: '  ' },
  ];
  const etapas = [etapa('s2', 'sirene', 2, 45), etapa('s1', 'sirene', 1, 20), etapa('l1', 'led', 1, 7.5), etapa('l2', 'led', 2), etapa('x1', 'outro', 1, 99)];

  it('agrupa por item (quantidade somada), ordena as etapas, conta marcas e tempo, e lista o que não tem roteiro', () => {
    const r = montarRoteiroDaOp(linhas, etapas, [marca('s1'), marca('l2'), marca('x1')]);
    expect(r.itens.map(i => [i.item_id, i.quantidade, i.etapas.map(e => e.id)])).toEqual([['sirene', 1, ['s1', 's2']], ['led', 3, ['l1', 'l2']]]);
    expect([r.total, r.marcadas, r.minutos, r.semTempo]).toEqual([4, 2, 72.5, 1]);
    expect(r.semRoteiro).toEqual(['BARRA', 'INSTALAÇÃO DIGITADA']);
  });

  it('avisa quantas faltam e escreve no histórico; calado quando não há roteiro ou tudo está marcado', () => {
    const falta2 = montarRoteiroDaOp(linhas, etapas, [marca('s1'), marca('s2')]);
    expect(avisoDaConclusao(falta2)).toBe('Roteiro de montagem: faltam marcar 2 de 4 etapa(s).');
    expect(textoDoRoteiroNoHistorico(falta2)).toBe('Roteiro: 2 de 4 etapa(s) marcada(s).');
    expect(avisoDaConclusao(montarRoteiroDaOp(linhas, etapas, ['s1', 's2', 'l1'].map(marca)))).toBe('Roteiro de montagem: falta marcar 1 de 4 etapa(s).');
    const tudo = montarRoteiroDaOp(linhas, etapas, ['s1', 's2', 'l1', 'l2'].map(marca));
    expect(avisoDaConclusao(tudo)).toBe('');
    const semRoteiro = montarRoteiroDaOp(linhas, [], []);
    expect([avisoDaConclusao(semRoteiro), textoDoRoteiroNoHistorico(semRoteiro), avisoDaConclusao(null)]).toEqual(['', '', '']);
  });

  it('na OP mista cada setor vê a sua parte; fora dela, todas as linhas', () => {
    const linhas = [{ item_id: 'sirene', nome: 'SIRENE' }, { item_id: 'radio', nome: 'RÁDIO', setor: 'Telecom' }];
    const mista = { tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', veiculo_id: 'v', data_chegada_pcp: '2026-12-01', itens_vendidos: linhas };
    expect(linhasDoRoteiroNoSetor(linhas, mista, 'Telecom').map(l => l.item_id)).toEqual(['radio']);
    expect(linhasDoRoteiroNoSetor(linhas, mista, 'Adaptação').map(l => l.item_id)).toEqual(['sirene']);
    const soAdaptacao = { ...mista, itens_vendidos: [linhas[0]] };
    expect(linhasDoRoteiroNoSetor(linhas, soAdaptacao, 'Telecom')).toHaveLength(2);
  });
});
