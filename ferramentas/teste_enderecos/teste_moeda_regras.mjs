// Prova as regras puras do campo de dinheiro (src/Moeda.ts, usadas pelo src/CampoMoeda.tsx) sem abrir o sistema nem o banco.
// Nasceu em 30/11/2026, ao testar o valor unitário do item da ata (4 casas): digitar 1250 gravava 1,25. O erro era mais antigo (campo de dinheiro de 24/11/2026) e valia para todo campo
// de 3 ou 4 casas: custo unitário do Cadastro de itens e da Formação de Preços, e o preço por litro e por km das Viagens. A causa: o campo lia o TEXTO QUE MOSTRA ("1.250", onde o ponto é só
// o milhar) com a mesma conta do valor que vem do banco ("1.250" = 1,25 quando o campo tem 3 casas); agora o texto mostrado tem a sua conta (`canonicoDoTextoMostrado`).
// Rodar: node teste_moeda_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_MOEDA: um caminho de arquivo .ts no lugar do código de verdade (o teste do defeito plantado, que prova que este teste pega o erro antigo)
const M = await import(pathToFileURL(process.env.MODULO_MOEDA || (RAIZ + '/Moeda.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

/** O que o campo faz a cada tecla: remascara o que foi digitado e entrega o texto canônico ao formulário (o `mudar` do CampoMoeda). */
const digitar = (teclas, casas) => {
  let txt = '', canon = '';
  for (const tecla of teclas) { txt = M.mascararMoeda(txt + tecla, false, casas); canon = M.canonicoDoTextoMostrado(txt, casas); }
  return { txt, canon };
};
/** Colar de uma vez só (o texto inteiro chega junto, não tecla por tecla): é o que o campo faz quando a pessoa cola (onPaste e depois o mudar). */
const colar = (texto, casas) => { const txt = M.mascararMoeda(texto, true, casas); return { txt, canon: M.canonicoDoTextoMostrado(txt, casas) }; };
/** Ao sair do campo: o texto vira o valor completo (o `onBlur` do CampoMoeda). */
const aoSair = (txt, casas) => M.moedaParaExibir(M.canonicoDoTextoMostrado(txt, casas), casas);

t('o defeito de 30/11/2026: com 3 ou 4 casas, digitar um inteiro de 1.000 a 999.999 NÃO divide por mil', () => {
  for (const casas of [3, 4]) {
    for (const [tecla, esperado] of [['1000', '1000'], ['1250', '1250'], ['12500', '12500'], ['12345', '12345'], ['100000', '100000'], ['999999', '999999']]) {
      assert.equal(digitar(tecla, casas).canon, esperado, `${tecla} com ${casas} casas`);
    }
  }
});
t('com 3 ou 4 casas, ao SAIR do campo o texto mostra o mesmo valor que se digitou (a tela não "conserta" 1.250 para 1,25)', () => {
  for (const casas of [3, 4]) {
    assert.equal(aoSair(digitar('1250', casas).txt, casas), '1.250,00', `1250 com ${casas} casas`);
    assert.equal(aoSair(digitar('12500', casas).txt, casas), '12.500,00');
    assert.equal(aoSair(digitar('1000000', casas).txt, casas), '1.000.000,00');
  }
});
t('com 3 ou 4 casas, valores com vírgula e valores abaixo de mil seguem iguais', () => {
  for (const casas of [3, 4]) {
    assert.equal(digitar('1500,5', casas).canon, '1500.5'); assert.equal(digitar('1250,75', casas).canon, '1250.75'); assert.equal(digitar('999', casas).canon, '999'); assert.equal(digitar('0,5', casas).canon, '0.5');
    assert.equal(digitar('45,9', casas).canon, '45.9'); assert.equal(digitar('5,899', casas).canon, '5.899'); assert.equal(digitar('0', casas).canon, '0');
  }
  assert.equal(digitar('12,3456', 4).canon, '12.3456'); assert.equal(digitar('0,0001', 4).canon, '0.0001'); assert.equal(colar('1.234,5678', 4).canon, '1234.5678');
});
t('com 3 ou 4 casas, as casas depois da vírgula acompanham o campo (3 ou 4) e o excesso é cortado pela máscara', () => {
  assert.equal(digitar('12,34567', 4).txt, '12,3456'); assert.equal(digitar('12,34567', 3).txt, '12,345'); assert.equal(digitar('12,3456', 3).canon, '12.345');
});
t('com 2 casas nada mudou: 1250 vale mil duzentos e cinquenta, e os centavos ficam em 2 casas', () => {
  assert.equal(digitar('1250', 2).canon, '1250'); assert.equal(digitar('12500', 2).canon, '12500'); assert.equal(digitar('1000', 2).canon, '1000'); assert.equal(digitar('1500,5', 2).canon, '1500.5');
  assert.equal(digitar('12,345', 2).txt, '12,34'); assert.equal(digitar('12,345', 2).canon, '12.34'); assert.equal(digitar('999999', 2).canon, '999999');
  assert.equal(aoSair(digitar('1250', 2).txt, 2), '1.250,00'); assert.equal(aoSair(digitar('45', 2).txt, 2), '45,00');
});
t('estados no meio da digitação: "12," ainda não vale (vazio) e vira valor quando chega o primeiro centavo, como sempre foi', () => {
  for (const casas of [2, 3, 4]) {
    assert.equal(M.canonicoDoTextoMostrado('12,', casas), ''); assert.equal(M.canonicoDoTextoMostrado('0,', casas), ''); assert.equal(M.canonicoDoTextoMostrado(',', casas), ''); assert.equal(M.canonicoDoTextoMostrado('', casas), '');
    assert.equal(M.canonicoDoTextoMostrado('12,5', casas), '12.5'); assert.equal(M.canonicoDoTextoMostrado('1.250,', casas), '');
  }
});
t('canonicoDoTextoMostrado devolve o mesmo que valorCanonico quando o campo tem 2 casas (a mudança só vale acima disso)', () => {
  for (const x of ['', '0', '12', '12,5', '1.250', '1.250,55', '1.000.000', '0,5', '12,345', '12,', ',']) assert.equal(M.canonicoDoTextoMostrado(x, 2), M.valorCanonico(x, 2), JSON.stringify(x));
});
t('valorCanonico continua lendo o texto que VEM DO BANCO: "5.899" com 3 casas é 5,899 (preço por litro) e "1250.0000" é mil duzentos e cinquenta', () => {
  assert.equal(M.valorCanonico('5.899', 3), '5.899'); assert.equal(M.valorCanonico('1250.0000', 4), '1250'); assert.equal(M.valorCanonico('0.0001', 4), '0.0001'); assert.equal(M.valorCanonico(1250, 4), '1250'); assert.equal(M.valorCanonico('12.5', 4), '12.5');
  assert.equal(M.valorCanonico('1.250', 3), '1.25');   // é o texto do banco, não o do campo: a ambiguidade é de quem chama, por isso o campo usa a outra função
});
t('o valor que sai do campo, mostrado de novo, não muda (o campo não reabre o texto ao receber o próprio valor de volta)', () => {
  for (const casas of [2, 3, 4]) for (const tecla of ['1250', '12500', '999', '1500,5', '5,899', '0,0001']) {
    const { txt, canon } = digitar(tecla, casas);
    if (!canon) continue;
    assert.equal(M.canonicoDoTextoMostrado(txt, casas), canon, `${tecla} / ${casas}`);
    assert.equal(M.valorCanonico(canon, casas), canon, `${tecla} / ${casas} (o valor volta do formulário como "value")`);
  }
});
t('colando: "1500.50" é 1.500,50 e "1.250" é mil duzentos e cinquenta (o ponto sem vírgula, com 3 dígitos, é milhar)', () => {
  assert.equal(colar('1500.50', 2).canon, '1500.5'); assert.equal(M.mascararMoeda('1500.50', true, 2), '1.500,50');
  assert.equal(colar('1.250', 2).canon, '1250');   // com 2 casas, ponto com 3 dígitos depois é milhar
  // com 3 ou 4 casas, colado, o ponto com até 3 ou 4 dígitos depois é decimal (é assim que o campo recebe o valor canônico, "5.899", de uma planilha): isto é desenho antigo do campo, não foi mexido
  assert.equal(colar('5.899', 3).canon, '5.899'); assert.equal(colar('1.2345', 4).canon, '1.2345');
});
t('moedaParaExibir mostra o valor completo para qualquer número de casas', () => {
  assert.equal(M.moedaParaExibir('1250', 4), '1.250,00'); assert.equal(M.moedaParaExibir('0.0001', 4), '0,0001'); assert.equal(M.moedaParaExibir('5.899', 3), '5,899'); assert.equal(M.moedaParaExibir('', 4), ''); assert.equal(M.moedaParaExibir(null, 2), '');
});

console.log(`${ok} conferências passaram` + (process.exitCode ? ', COM FALHAS' : ''));
