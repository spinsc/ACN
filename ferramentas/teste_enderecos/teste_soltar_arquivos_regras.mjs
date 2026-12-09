// Regras do "soltar arquivo em qualquer campo de anexo" (09/12/2026): `node ferramentas/teste_enderecos/teste_soltar_arquivos_regras.mjs`
import { arquivoCabe, pareceUmaPasta, distribuir, descricaoDoAccept, fraseDosRecusados, pedacosDoAccept } from '../../src/SoltarArquivosRegras.ts';

let ok = 0, falhas = 0;
const eq = (obtido, esperado, nome) => {
  if (JSON.stringify(obtido) === JSON.stringify(esperado)) ok++;
  else { falhas++; console.log('FALHA', nome, '→', JSON.stringify(obtido), 'esperado', JSON.stringify(esperado)); }
};
const arq = (name, type = '', size = 1000) => ({ name, type, size });
const campo = (accept = '', extra = {}) => ({ accept, multiple: true, desligado: false, ...extra });

// accept
eq(pedacosDoAccept(' Image/* , .PDF ,'), ['image/*', '.pdf'], 'pedaços do accept em minúsculas');
eq(arquivoCabe(arq('a.pdf', 'application/pdf'), ''), true, 'vazio aceita tudo');
eq(arquivoCabe(arq('a.png', 'image/png'), 'image/*'), true, 'curinga de imagem');
eq(arquivoCabe(arq('a.pdf', 'application/pdf'), 'image/*'), false, 'pdf não é imagem');
eq(arquivoCabe(arq('FOTO.PNG', ''), '.png'), true, 'extensão sem maiúscula nem tipo');
eq(arquivoCabe(arq('a.ofx', ''), '.ofx,.OFX,.csv,.txt'), true, 'accept com extensões repetidas');
eq(arquivoCabe(arq('a.xml', 'text/xml'), 'text/xml'), true, 'tipo exato');
eq(arquivoCabe(arq('a.xml', 'application/xml'), 'text/xml'), false, 'tipo exato diferente');
eq(arquivoCabe(arq('planilha.xlsx', ''), '.xlsx,.xls,.csv'), true, 'planilha');
eq(arquivoCabe(arq('semextensao', ''), '.pdf'), false, 'sem extensão não casa extensão');
eq(arquivoCabe(arq('a.mp4', 'video/mp4'), 'image/*,video/*'), true, 'vídeo num accept de foto e vídeo');

// pasta
eq(pareceUmaPasta(arq('Fotos', '', 0)), true, 'pasta: tamanho zero, sem tipo e sem extensão');
eq(pareceUmaPasta(arq('vazio.txt', 'text/plain', 0)), false, 'arquivo vazio com extensão não é pasta');
eq(pareceUmaPasta(arq('LEIA', '', 20)), false, 'arquivo sem extensão mas com conteúdo não é pasta');

// descrição do accept
eq(descricaoDoAccept('image/*,.pdf,application/pdf'), 'imagem, PDF', 'descrição amigável sem repetir');
eq(descricaoDoAccept(''), '', 'descrição vazia');

// um campo só
let d = distribuir([arq('a.pdf', 'application/pdf'), arq('b.pdf', 'application/pdf')], [campo()]);
eq(d, { entregas: [{ campo: 0, arquivos: [0, 1] }], recusados: [] }, 'um campo, vários arquivos');

d = distribuir([arq('a.pdf', 'application/pdf'), arq('b.pdf', 'application/pdf')], [campo('', { multiple: false })]);
eq([d.entregas, d.recusados.map(r => r.arquivo)], [[{ campo: 0, arquivos: [0] }], ['b.pdf']], 'campo sem multiple recebe só um');

d = distribuir([arq('a.pdf', 'application/pdf'), arq('b.png', 'image/png')], [campo('image/*')]);
eq([d.entregas, d.recusados.map(r => [r.arquivo, r.motivo])], [[{ campo: 0, arquivos: [1] }], [['a.pdf', 'este campo aceita só imagem']]], 'só o que o campo aceita entra');

d = distribuir([arq('a.pdf', 'application/pdf')], [campo('', { desligado: true })]);
eq([d.entregas, d.recusados.length], [[], 1], 'campo desligado recusa com motivo');
eq(/ocupado/.test(d.recusados[0].motivo), true, 'motivo diz que está ocupado');

d = distribuir([arq('Pasta', '', 0), arq('a.pdf', 'application/pdf')], [campo()]);
eq([d.entregas, d.recusados.map(r => r.arquivo)], [[{ campo: 0, arquivos: [1] }], ['Pasta']], 'pasta é recusada e o arquivo entra');

// dois campos no mesmo bloco: só valem os que têm accept; o que aceita qualquer coisa não recebe de longe
d = distribuir([arq('a.png', 'image/png'), arq('b.pdf', 'application/pdf')], [campo('image/*'), campo('')]);
eq([d.entregas, d.recusados.map(r => r.arquivo)], [[{ campo: 0, arquivos: [0] }], ['b.pdf']], 'foto no campo de fotos; o PDF não vai para o campo geral de outra parte');
eq(/em cima do campo certo/.test(d.recusados[0].motivo), true, 'motivo manda soltar em cima do campo certo');

d = distribuir([arq('b.pdf', 'application/pdf'), arq('a.png', 'image/png')], [campo(''), campo('image/*')]);
eq(d.entregas, [{ campo: 1, arquivos: [1] }], 'a ordem dos campos não importa');

d = distribuir([arq('b.pdf', 'application/pdf')], [campo('image/*'), campo('', { principal: true })]);
eq(d.entregas, [{ campo: 1, arquivos: [0] }], 'o campo geral marcado como principal volta a valer');

d = distribuir([arq('a.png', 'image/png'), arq('b.pdf', 'application/pdf'), arq('c.xlsx', '')], [campo('image/*'), campo('.pdf'), campo('.xlsx,.xls')]);
eq(d.entregas.sort((x, y) => x.campo - y.campo), [{ campo: 0, arquivos: [0] }, { campo: 1, arquivos: [1] }, { campo: 2, arquivos: [2] }], 'três campos de tipos diferentes: cada arquivo no seu');

d = distribuir([arq('a.pdf', 'application/pdf')], [campo('image/*'), campo('image/*')]);
eq(d.entregas, [], 'dois campos de imagem iguais: ambíguo, ninguém recebe');

// dois campos iguais: ambíguo, só vale o principal
d = distribuir([arq('a.pdf', 'application/pdf')], [campo('.pdf'), campo('.pdf')]);
eq([d.entregas, d.recusados.length], [[], 1], 'dois campos iguais sem principal: ninguém recebe');
eq(/mais de um campo/.test(d.recusados[0].motivo), true, 'motivo manda soltar em cima do campo certo');
d = distribuir([arq('a.pdf', 'application/pdf')], [campo('.pdf'), campo('.pdf', { principal: true })]);
eq(d.entregas, [{ campo: 1, arquivos: [0] }], 'o principal desempata');

// um desligado e um ligado: só o ligado recebe
d = distribuir([arq('a.png', 'image/png')], [campo('image/*', { desligado: true }), campo('image/*,.heic')]);
eq(d.entregas, [{ campo: 1, arquivos: [0] }], 'campo ocupado fica de fora');

// frase
eq(fraseDosRecusados([]), '', 'sem recusados, sem frase');
eq(fraseDosRecusados([{ arquivo: 'a.pdf', motivo: 'x' }, { arquivo: 'b.pdf', motivo: 'x' }]), 'Não foi possível anexar a.pdf, b.pdf: x.', 'frase de dois');
eq(fraseDosRecusados(['1', '2', '3', '4', '5'].map(n => ({ arquivo: n + '.pdf', motivo: 'y' }))), 'Não foi possível anexar 1.pdf, 2.pdf, 3.pdf e mais 2: y.', 'frase com mais de três');
eq(/não foi possível/i.test(fraseDosRecusados([{ arquivo: 'a', motivo: 'b' }])), true, 'a frase leva "não foi possível" (fica vermelha e parada na tela)');

console.log(`soltar arquivos: ${ok} conferências ok, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
