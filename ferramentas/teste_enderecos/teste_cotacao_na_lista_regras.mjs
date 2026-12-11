// Prova as regras de "a cotação aponta para a posição do item" (src/CotacaoNaLista.ts, 11/12/2026).
// Os dois casos reais refeitos com dados INVENTADOS:
//  • a Mesa aberta antes da divisão grava uma cotação para posições que já saíram do pedido (PC-00354);
//  • a lista editada depois da cotação troca o item que mora numa posição (PC-00300).
// Rodar: node teste_cotacao_na_lista_regras.mjs   (MODULO_COTACAO_NA_LISTA aponta outro arquivo, para plantar defeitos)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const R = await import(pathToFileURL(process.env.MODULO_COTACAO_NA_LISTA || (RAIZ + '/CotacaoNaLista.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

// lista de 5 itens antes de dividir; depois da divisão os 2 últimos (sem cotação) saem para o "-B"
const ANTES = [
  { nome: 'Resistor 1k', quantidade: 10 }, { nome: 'Capacitor 100uF', quantidade: 5 }, { nome: 'LED vermelho', quantidade: 20 },
  { nome: 'Plug banana', quantidade: 4 }, { nome: 'Garra jacaré', quantidade: 4 },
];
const DEPOIS = ANTES.slice(0, 3);

t('cotação feita na Mesa velha (posições 3 e 4, que saíram) aponta itens que não estão mais na lista', () => {
  const cot = [{ indice: 3, nome: 'Plug banana' }, { indice: 4, nome: 'Garra jacaré' }];
  assert.equal(R.problemasDasPosicoes(ANTES, cot).length, 0, 'sobre a lista de antes ela está certa');
  const p = R.problemasDasPosicoes(DEPOIS, cot);
  assert.equal(p.length, 2);
  assert.deepEqual(p.map((x) => x.posicao), [3, 4]);
  assert.equal(p[0].nomeNaLista, null);
  assert.match(R.fraseDosProblemas(p), /o item 4 \('Plug banana'\) não está mais na lista; o item 5 \('Garra jacaré'\) não está mais na lista/);
});

t('lista editada depois da cotação: a mesma posição com outro item é problema, com o nome de antes e o de agora', () => {
  const editada = [{ nome: 'Jato de areia' }, { nome: 'Pintura eletrostática' }, { nome: 'Pintura de rampas' }];
  const cot = [{ indice: 0, nome: 'JATO DE AREIA ' }, { indice: 1, nome: 'Pintura eletrostática' }, { indice: 2, nome: 'Frete ida' }, { indice: 3, nome: 'Frete volta' }];
  const p = R.problemasDasPosicoes(editada, cot);
  assert.deepEqual(p.map((x) => x.posicao), [2, 3], 'maiúscula e espaço nas pontas não contam como outro item');
  assert.equal(p[0].nomeNaLista, 'Pintura de rampas');
  assert.match(R.fraseDosProblemas(p), /o item 3 era 'Frete ida' e agora é 'Pintura de rampas'/);
});

t('cotação certa, sem lista de itens (formato antigo) ou sem nome guardado não acusa nada; posição negativa ou sem número acusa', () => {
  assert.equal(R.problemasDasPosicoes(DEPOIS, [{ indice: 0, nome: 'resistor 1K' }, { indice: 2, nome: 'LED vermelho' }]).length, 0);
  assert.equal(R.problemasDasPosicoes(DEPOIS, null).length, 0);
  assert.equal(R.problemasDasPosicoes(DEPOIS, [{ indice: 1 }]).length, 0, 'cotação antiga sem o nome: só a posição é conferida');
  assert.equal(R.problemasDasPosicoes(DEPOIS, [{ indice: 7 }]).length, 1, 'sem o nome, a posição que não existe ainda acusa');
  assert.equal(R.problemasDasPosicoes(DEPOIS, [{ indice: -1, nome: 'x' }]).length, 1);
  assert.equal(R.problemasDasPosicoes(DEPOIS, [{ nome: 'x' }]).length, 1);
  assert.equal(R.problemasDasPosicoes(null, [{ indice: 0, nome: 'x' }]).length, 1, 'pedido sem lista: toda posição é problema');
});

t('a linha sem nome não é item: posição que aponta para ela é problema', () => {
  const comVazia = [{ nome: 'A' }, { nome: '  ' }, { nome: 'B' }];
  assert.equal(R.problemasDasPosicoes(comVazia, [{ indice: 1, nome: '' }]).length, 1);
  assert.deepEqual(R.posicoesQueNaoExistem(comVazia, [0, 1, 2, 5]), [1, 5]);
});

t('posições da vencedora ou da entrega que não existem', () => {
  assert.deepEqual(R.posicoesQueNaoExistem(DEPOIS, [0, 2]), []);
  assert.deepEqual(R.posicoesQueNaoExistem(DEPOIS, [3, 4, 2]), [3, 4]);
  assert.deepEqual(R.posicoesQueNaoExistem(DEPOIS, null), []);
});

t('a frase lista no máximo 3 problemas e conta o resto', () => {
  const p = R.problemasDasPosicoes([], [0, 1, 2, 3, 4].map((i) => ({ indice: i, nome: 'X' + i })));
  const f = R.fraseDosProblemas(p);
  assert.match(f, /e mais 2$/);
  assert.equal((f.match(/não está mais na lista/g) || []).length, 3);
});

t('lista que muda: entrar, sair, trocar de lugar, de nome, de quantidade ou de detalhe', () => {
  const base = [{ nome: 'A', quantidade: 2, descricao: 'x' }, { nome: 'B', quantidade: 1 }];
  assert.equal(R.listaDeItensMudou(base, [{ nome: 'a ', quantidade: '2', descricao: 'x ', valor_unitario: 9, fornecedor_sugerido: 'F', link_url: 'u' }, { nome: 'B' }]), false,
    'valor, fornecedor sugerido, link, maiúscula e espaço não mudam a lista; quantidade vazia vale 1');
  assert.equal(R.listaDeItensMudou(base, [base[0], base[1], { nome: 'C' }]), true, 'item que entra');
  assert.equal(R.listaDeItensMudou(base, [base[0]]), true, 'item que sai');
  assert.equal(R.listaDeItensMudou(base, [base[1], base[0]]), true, 'troca de lugar');
  assert.equal(R.listaDeItensMudou(base, [{ ...base[0], nome: 'A2' }, base[1]]), true, 'outro nome');
  assert.equal(R.listaDeItensMudou(base, [{ ...base[0], quantidade: 3 }, base[1]]), true, 'outra quantidade');
  assert.equal(R.listaDeItensMudou(base, [{ ...base[0], descricao: 'y' }, base[1]]), true, 'outro detalhe');
});

t('tirar uma linha vazia do meio muda a posição de quem vem depois: é mudança da lista', () => {
  assert.equal(R.listaDeItensMudou([{ nome: 'A' }, { nome: '' }, { nome: 'B' }], [{ nome: 'A' }, { nome: 'B' }]), true);
  assert.equal(R.listaDeItensMudou([{ nome: 'A' }, { nome: 'B' }, { nome: '' }], [{ nome: 'A' }, { nome: 'B' }]), false, 'a vazia no fim não move ninguém');
  assert.equal(R.listaDeItensMudou(null, []), false);
});

t('frases: a da lista travada diz quantas cotações e o caminho; a da Mesa velha diz que nada foi gravado', () => {
  assert.match(R.fraseDaListaTravada(1), /já tem 1 cotação:/);
  assert.match(R.fraseDaListaTravada(3), /já tem 3 cotações:/);
  assert.match(R.fraseDaListaTravada(2), /remove as cotações na Mesa de Cotações/);
  assert.match(R.FRASE_MESA_VELHA, /Nada foi gravado/);
});

console.log(`${ok} conferências de regras passaram${process.exitCode ? ' (houve falha)' : ''}.`);
