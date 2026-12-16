import { describe, expect, it } from 'vitest';
import { capacidadesDoSetor } from '../../CapacidadesDoSetor';

// A tela de separar e embalar serve a dois setores. Esta tabela é a regra (plano do Almoxarifado, 6.7).
describe('o que a tela faz em cada setor', () => {
  it('o Almoxarifado tem estoque, abas, lista de material, impressão, painel do dia e pede serviço de terceiro', () => {
    expect(capacidadesDoSetor('Almoxarifado')).toEqual({
      telecom: false, temEstoque: true, temAbas: true, cuidaDoMaterial: true, imprimeDaFila: true, temPainelDoDia: true, pedeServicoDeTerceiro: true,
      modulo: 'almoxarifado', telaNoEndereco: 'almoxarifado', nomeDaSeparacao: 'Kiting',
      tituloDaFila: 'Kiting — OPs Aguardando Conferencia', aFila: 'Almoxarifado', doSetor: 'do Almoxarifado',
      dicaDeSalvarSeparacao: 'Dá baixa no que já foi marcado e guarda o resto para depois. A OP continua no Almoxarifado.',
    });
  });

  it('o Telecom só separa e embala: nada de estoque, abas, lista de material, impressão, painel ou terceiro', () => {
    expect(capacidadesDoSetor('Telecom')).toEqual({
      telecom: true, temEstoque: false, temAbas: false, cuidaDoMaterial: false, imprimeDaFila: false, temPainelDoDia: false, pedeServicoDeTerceiro: false,
      modulo: 'telecom', telaNoEndereco: '', nomeDaSeparacao: 'Separação',
      tituloDaFila: 'Separação e envio — OPs de rádio aguardando o Telecom', aFila: 'o Telecom', doSetor: 'do Telecom',
      dicaDeSalvarSeparacao: 'Guarda o que já foi marcado para continuar depois. A OP continua no Telecom.',
    });
  });

  it('um setor que não se conhece se comporta como o Almoxarifado', () => {
    expect(capacidadesDoSetor('')).toEqual(capacidadesDoSetor('Almoxarifado'));
  });
});
