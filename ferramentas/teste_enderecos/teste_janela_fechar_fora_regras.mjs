// Regras puras do "clicar fora fecha a janela" (src/JanelaFecharForaRegras.ts, pedido do usuário em 14/12/2026). Sem sistema e sem banco.
// Rodar: node teste_janela_fechar_fora_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const R = await import(pathToFileURL(RAIZ + '/JanelaFecharForaRegras.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const botao = (o) => ({ texto: '', nome: '', marcaFechar: false, marcaSalvar: false, marcaParte: false, classeFechar: false, noCabecalho: false, noRodape: false, emLinha: false, primario: false, desligado: false, ...o });
const fechar = (l) => R.escolherBotaoDeFechar(l.map(botao));
const salvar = (l) => R.escolherBotaoDeGravar(l.map(botao));

t('gravar: Salvar, Gravar, Criar e Cadastrar, com ou sem emoji na frente', () => {
  for (const r of ['Salvar', 'SALVAR', '💾 Salvar Alterações', '✅ Criar Tarefa', 'Gravar contagem', 'Cadastrar conta', 'Salvar e Imprimir']) assert.ok(R.ehRotuloDeGravar(r), r);
});
t('gravar: ação não é salvar', () => {
  for (const r of ['Confirmar compra', 'Excluir', 'Faturar', 'Enviar ao Fiscal', 'APROVADO', 'Liberar BOM', 'Registrar entrega', 'Fechar sem salvar', 'Salvarei depois', 'Recriar']) assert.ok(!R.ehRotuloDeGravar(r), r);
});
t('fechar: só o texto exato (cancelar pedido não fecha a janela)', () => {
  for (const r of ['Cancelar', 'Fechar', 'CANCELAR', 'Depois', 'Pular', '✕', '×']) assert.ok(R.ehRotuloDeFechar(r), r);
  for (const r of ['Cancelar pedido', 'Cancelar OS', 'Fechar o mês', 'Voltar', 'Entendi', 'Cancelar edição', 'x']) assert.ok(!R.ehRotuloDeFechar(r), r);
});
t('gravação em andamento', () => {
  for (const r of ['Salvando...', 'Gravando…', 'Enviando…', 'Lendo…']) assert.ok(R.ehRotuloOcupado(r), r);
  assert.ok(!R.ehRotuloOcupado('Salvar'));
});
t('tirar uma linha é mudança; excluir e apagar (que gravam na hora) não', () => {
  assert.ok(R.ehRotuloDeTirar('Tirar requisito 2')); assert.ok(R.ehRotuloDeTirar('Remover vínculo'));
  assert.ok(!R.ehRotuloDeTirar('Excluir o cargo X')); assert.ok(!R.ehRotuloDeTirar('Apagar'));
});
t('busca e filtro não contam como mudança', () => {
  assert.ok(R.ehCampoDeBusca({ tipo: 'search' }));
  assert.ok(R.ehCampoDeBusca({ papel: 'combobox', dica: 'Digite código ou nome' }));
  assert.ok(R.ehCampoDeBusca({ dica: '🔍 Buscar por número' }));
  assert.ok(R.ehCampoDeBusca({ rotulo: 'Filtrar por nome' }));
  assert.ok(!R.ehCampoDeBusca({ tipo: 'text', dica: 'Ex.: 012/2026' }));
  assert.ok(!R.ehCampoDeBusca({ dica: 'Buscado pelo CEP' }));
});
t('parte de uma janela', () => {
  for (const r of ['Salvar Nota', 'Registrar', 'Salvar data', 'Anotar', 'Enviar']) assert.ok(R.ehRotuloDeParte(r), r);
  for (const r of ['+ Adicionar item', 'Criar e Selecionar', 'Cancelar']) assert.ok(!R.ehRotuloDeParte(r), r);
});
t('botão de fechar: o X do cabeçalho antes do Cancelar do rodapé', () => {
  assert.equal(fechar([{ texto: 'Salvar', noRodape: true }, { nome: 'Fechar', classeFechar: true, noCabecalho: true }, { texto: 'Cancelar', noRodape: true }]), 1);
  assert.equal(fechar([{ texto: 'Fechar', noCabecalho: true }]), 0);
  assert.equal(fechar([{ texto: 'Salvar', noRodape: true }, { texto: 'Cancelar', noRodape: true }]), 1);
});
t('botão de fechar: linha da lista, desligado e "Cancelar" do meio da janela não valem; a marca vale sempre', () => {
  assert.equal(fechar([{ texto: 'Cancelar', noRodape: true, emLinha: true }]), -1);
  assert.equal(fechar([{ texto: 'Cancelar', noRodape: true, desligado: true }]), -1);
  assert.equal(fechar([{ texto: 'Cancelar' }]), -1);
  assert.equal(fechar([{ texto: 'Voltar e ajustar', marcaFechar: true }]), 0);
});
t('botão de salvar: um só no rodapé; com vários vale o principal; sem principal nenhum', () => {
  assert.equal(salvar([{ texto: 'Salvar separação', noRodape: true }, { texto: 'Confirmar kit 100%', noRodape: true, primario: true }]), 0);
  assert.equal(salvar([{ texto: 'Salvar nota', noRodape: true }, { texto: 'Salvar Alterações', noRodape: true, primario: true }]), 1);
  assert.equal(salvar([{ texto: 'Salvar nota', noRodape: true }, { texto: 'Salvar Alterações', noRodape: true }]), -1);
});
t('botão de salvar: janela de ação não tem; o do corpo, o de linha e o de bloco (parte) não valem; a marca vale', () => {
  assert.equal(salvar([{ texto: 'Confirmar compra', noRodape: true, primario: true }]), -1);
  assert.equal(salvar([{ texto: 'Salvar data' }]), -1);
  assert.equal(salvar([{ texto: 'Salvar nome', noRodape: true, emLinha: true }]), -1);
  assert.equal(salvar([{ texto: 'Salvar itens vendidos', noRodape: true, primario: true, marcaParte: true }]), -1);
  assert.equal(salvar([{ texto: 'ABRIR OS', marcaSalvar: true }]), 0);
});
t('botão de salvar desligado continua sendo o da janela (a pergunta avisa que falta preencher)', () => {
  assert.equal(salvar([{ texto: 'Salvar', noRodape: true, desligado: true, primario: true }]), 0);
});

console.log(`clicar fora (regras): ${ok} conferências ok`);
