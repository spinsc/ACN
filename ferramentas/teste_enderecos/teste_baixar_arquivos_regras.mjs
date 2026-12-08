// As regras do nome do arquivo baixado (08/12/2026): `node ferramentas/teste_enderecos/teste_baixar_arquivos_regras.mjs`
import { nomeNoCaminho, nomeParaBaixar, semNomesRepetidos, nomeDoZip } from '../../src/ArquivoBaixarRegras.ts';

let ok = 0, falhas = 0;
const eq = (obtido, esperado, nome) => {
  if (JSON.stringify(obtido) === JSON.stringify(esperado)) ok++;
  else { falhas++; console.log('FALHA', nome, '→', JSON.stringify(obtido), 'esperado', JSON.stringify(esperado)); }
};

eq(nomeNoCaminho('privado:licitacoes/x/1712345678901_TR.pdf'), 'TR.pdf', 'tira o carimbo');
eq(nomeNoCaminho('https://x/storage/v1/object/public/acn-media/sac/3f2b1c4d-1111-4222-8333-444455556666-foto%20um.jpg?t=1'), 'foto um.jpg', 'tira o código e o ?');
eq(nomeParaBaixar('Orçamento estimado 26.pdf', 'privado:a/1.pdf'), 'Orçamento estimado 26.pdf', 'o nome da tela vale, com acento');
eq(nomeParaBaixar('foto 1', 'privado:a/xyz.jpg'), 'foto 1.jpg', 'ganha a extensão do arquivo');
eq(nomeParaBaixar('Orçamento 1.5', 'privado:a/xyz.pdf'), 'Orçamento 1.5.pdf', '".5" não é extensão');
eq(nomeParaBaixar('NF 12/2026: "obra".pdf', 'privado:a/1.pdf'), 'NF 12_2026_ _obra_.pdf', 'caracteres que o Windows recusa');
eq(nomeParaBaixar('', 'privado:a/1712345678901_nota.xml'), 'nota.xml', 'sem nome, vale o do caminho');
eq(nomeParaBaixar(null, ''), 'arquivo', 'sem nada');
eq(semNomesRepetidos(['a.pdf', 'A.pdf', 'a.pdf', 'b']), ['a.pdf', 'A (2).pdf', 'a (3).pdf', 'b'], 'repetidos ganham número');
eq(nomeDoZip('PE 99/2026 - Docs'), 'PE 99_2026 - Docs.zip', 'nome do ZIP');
eq(nomeDoZip('   '), 'arquivos.zip', 'ZIP sem nome');

console.log(`${ok} conferências certas, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
