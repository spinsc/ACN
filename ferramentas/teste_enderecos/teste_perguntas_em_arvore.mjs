// A ordem das perguntas sobre o carro (07/12/2026): `node ferramentas/teste_enderecos/teste_perguntas_em_arvore.mjs`
import { perguntasEmOrdemDeArvore } from '../../src/PerguntasEmArvore.ts';

let ok = 0, falhas = 0;
const eq = (obtido, esperado, nome) => {
  if (JSON.stringify(obtido) === JSON.stringify(esperado)) ok++;
  else { falhas++; console.log('FALHA', nome, '→', JSON.stringify(obtido), 'esperado', JSON.stringify(esperado)); }
};
const p = (id, pai, opcoes = []) => ({ id, opcao_pai_id: pai, opcoes: opcoes.map(o => ({ id: o })) });
const ids = l => perguntasEmOrdemDeArvore(l).map(x => x.id);

// como vem do banco: ordenado só pelo número da ordem, com os dois itens (a, b) misturados
const lista = [
  p('frente-a'), p('frente-b'),
  p('lateral-a', null, ['a-nao', 'a-sim']), p('lateral-b', null, ['b-nao', 'b-sim']),
  p('qual-a', 'a-sim', ['a-f', 'a-t', 'a-amb']), p('qual-b', 'b-sim', ['b-f']),
  p('ambas-frontal-a', 'a-amb'), p('so-traseira-a', 'a-t'), p('so-frontal-a', 'a-f'), p('so-frontal-b', 'b-f'), p('ambas-traseira-a', 'a-amb'),
];
eq(ids(lista), ['frente-a', 'frente-b', 'lateral-a', 'qual-a', 'so-frontal-a', 'so-traseira-a', 'ambas-frontal-a', 'ambas-traseira-a', 'lateral-b', 'qual-b', 'so-frontal-b'], 'cada filha logo abaixo da mãe');
eq(ids([p('x'), p('orfa', 'opcao-que-nao-veio'), p('y')]), ['x', 'orfa', 'y'], 'sem a mãe na lista, fica onde estava');
eq(ids([p('a', 'ob', ['oa']), p('b', 'oa', ['ob'])]).sort(), ['a', 'b'], 'ciclo no cadastro não some com pergunta');
eq(ids([]), [], 'vazio');

console.log(`${ok} conferências certas, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
