// Prova as regras puras da ligação nota de entrada ↔ cadastro de fornecedor (src/FiscalEntradaFornecedor.ts, E2, 03/12/2026) e o que o leitor de XML passou a tirar do endereço do emitente
// (src/FiscalXml.ts), sem abrir o sistema e sem banco. Só dados INVENTADOS. Rode da raiz: node ferramentas/teste_fiscal/teste_entrada_fornecedor.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const F = await import(pathToFileURL(RAIZ + '/FiscalEntradaFornecedor.ts').href);
const X = await import(pathToFileURL(RAIZ + '/FiscalXml.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const cad = (id, nome, o = {}) => ({ id, nome, razao_social: null, cnpj_cpf: null, ativo: true, ...o });
const CNPJ_A = '00000000000191', CNPJ_B = '11222333000181', CNPJ_C = '45997418000153';

// ═══ Comparar nomes ═══
t('palavras: tira acento, pontuação e tipo de sociedade', () => {
  assert.deepEqual(F.palavrasDoNome('ALFA PEÇAS ELÉTRICAS LTDA - ME'), ['alfa', 'pecas', 'eletricas']);
  assert.deepEqual(F.palavrasDoNome('J.R. Comércio de Baterias S/A'), ['baterias']);
  assert.deepEqual(F.palavrasDoNome('Casa & Cia Ltda'), ['casa']);
  assert.deepEqual(F.palavrasDoNome(null), []);
});
t('palavras: número sozinho conta (loja 2 é diferente de loja)', () => assert.deepEqual(F.palavrasDoNome('Loja 2'), ['loja', '2']));
t('semelhança: mesmas palavras = 1, mesmo com acento, caixa e tipo de sociedade', () => {
  assert.equal(F.semelhancaDeNomes('Alfa Peças Ltda', 'ALFA PECAS'), 1);
  assert.equal(F.semelhancaDeNomes('alfa  pecas', 'Pecas Alfa EPP'), 1);
});
t('semelhança: todas as palavras de um estão no outro = 0,85', () => assert.equal(F.semelhancaDeNomes('Orion', 'ORION COMERCIO DE ELETRONICOS LTDA'), 0.85));
t('semelhança: nome curto demais não ganha o 0,85 (evita casar qualquer coisa)', () => {
  assert.ok(F.semelhancaDeNomes('Ab', 'AB Eletronica Industrial') < 0.85);
  assert.equal(F.semelhancaDeNomes('Ab', 'AB Eletronica Industrial'), 0.5);
});
t('semelhança: nada em comum = 0 e nome vazio = 0', () => {
  assert.equal(F.semelhancaDeNomes('Alfa Pecas', 'Beta Tintas'), 0);
  assert.equal(F.semelhancaDeNomes('', 'Alfa'), 0);
  assert.equal(F.semelhancaDeNomes('Alfa', null), 0);
  assert.equal(F.semelhancaDeNomes('Ltda ME', 'Alfa'), 0);
});
t('semelhança: uma palavra em comum de três fica abaixo do mínimo', () => assert.ok(F.semelhancaDeNomes('Alfa Pecas', 'Alfa Tintas') < 0.5));

// ═══ Impedimentos ═══
t('impedimento: inativo, outro CNPJ, livre e o mesmo CNPJ', () => {
  assert.match(F.impedimentoDeLigar(CNPJ_A, cad('1', 'X', { ativo: false })), /inativo/);
  assert.match(F.impedimentoDeLigar(CNPJ_A, cad('1', 'X', { cnpj_cpf: CNPJ_B })), /outro CNPJ/);
  assert.match(F.impedimentoDeLigar(CNPJ_A, cad('1', 'X', { cnpj_cpf: CNPJ_B })), /11\.222\.333\/0001-81/);
  assert.equal(F.impedimentoDeLigar(CNPJ_A, cad('1', 'X')), null);
  assert.equal(F.impedimentoDeLigar(CNPJ_A, cad('1', 'X', { cnpj_cpf: CNPJ_A })), null);
  assert.equal(F.impedimentoDeLigar('00.000.000/0001-91', cad('1', 'X', { cnpj_cpf: CNPJ_A })), null, 'o CNPJ da nota pode vir com pontuação');
});

// ═══ Sugestões ═══
t('sugestões: o cadastro que já tem o CNPJ vem primeiro, mesmo com nome diferente', () => {
  const lista = [cad('1', 'Alfa Pecas'), cad('2', 'Nome Completamente Outro', { cnpj_cpf: CNPJ_A })];
  const s = F.sugestoesParaEmitente({ cnpj: CNPJ_A, nome: 'ALFA PECAS INVENTADA LTDA' }, lista);
  assert.equal(s[0].fornecedor.id, '2'); assert.equal(s[0].motivo, 'cnpj'); assert.equal(s[0].impedimento, null);
  assert.equal(s[1].fornecedor.id, '1'); assert.equal(s[1].motivo, 'nome');
});
t('sugestões: o cadastro inativo com o CNPJ aparece COM o impedimento (a tela explica)', () => {
  const s = F.sugestoesParaEmitente({ cnpj: CNPJ_A, nome: 'X' }, [cad('2', 'Dono', { cnpj_cpf: CNPJ_A, ativo: false })]);
  assert.equal(s.length, 1); assert.match(s[0].impedimento, /inativo/);
});
t('sugestões: nome parecido só entre cadastros ativos e SEM CNPJ', () => {
  const lista = [cad('1', 'Alfa Pecas', { cnpj_cpf: CNPJ_B }), cad('2', 'Alfa Pecas Ltda', { ativo: false }), cad('3', 'ALFA PECAS')];
  const s = F.sugestoesParaEmitente({ cnpj: CNPJ_A, nome: 'Alfa Peças' }, lista);
  assert.deepEqual(s.map(x => x.fornecedor.id), ['3']);
});
t('sugestões: a razão social também conta e a melhor vem primeiro', () => {
  const lista = [cad('1', 'Apelido Qualquer', { razao_social: 'ALFA PECAS INVENTADA LTDA' }), cad('2', 'Alfa Pecas Pesadas e Outras')];
  const s = F.sugestoesParaEmitente({ cnpj: CNPJ_A, nome: 'Alfa Pecas Inventada' }, lista);
  assert.equal(s[0].fornecedor.id, '1'); assert.equal(s[0].pontos, 1);
});
t('sugestões: mais parecido vem antes, mesmo que o nome venha depois no alfabeto', () => {
  const lista = [cad('1', 'Alfa Pecas Inventada'), cad('2', 'Zeta Pecas Inventada')];
  const s = F.sugestoesParaEmitente({ cnpj: CNPJ_A, nome: 'Zeta Pecas Inventada' }, lista);
  assert.equal(s[0].fornecedor.id, '2'); assert.equal(s[0].pontos, 1);
  if (s[1]) assert.ok(s[1].pontos < s[0].pontos);
});
t('sugestões: limite e mínimo', () => {
  const lista = Array.from({ length: 8 }, (_, i) => cad(String(i), `Alfa Pecas ${i}`));
  assert.equal(F.sugestoesParaEmitente({ cnpj: CNPJ_A, nome: 'Alfa Pecas' }, lista).length, 5);
  assert.equal(F.sugestoesParaEmitente({ cnpj: CNPJ_A, nome: 'Alfa Pecas' }, lista, { limite: 2 }).length, 2);
  assert.equal(F.sugestoesParaEmitente({ cnpj: CNPJ_A, nome: 'Alfa Pecas' }, lista, { minimo: 0.99 }).length, 0);
});
t('sugestões: CNPJ vazio nunca casa com cadastro sem CNPJ', () => {
  const s = F.sugestoesParaEmitente({ cnpj: '', nome: 'Zzz Nada' }, [cad('1', 'Alfa')]);
  assert.equal(s.length, 0);
});

// ═══ Agrupar ═══
const nota = (chave, cnpj, o = {}) => ({ chave, emitente_cnpj: cnpj, emitente_nome: 'ALFA', emitente_uf: 'SP', emissao_dia: '2026-11-10', fornecedor_id: null, ...o });
t('agrupar: uma linha por CNPJ (a pontuação não separa) e o nome é o da nota mais recente', () => {
  const g = F.agruparEmitentes([nota('1', CNPJ_A, { emitente_nome: 'ALFA ANTIGA', emissao_dia: '2026-01-05' }), nota('2', '00.000.000/0001-91', { emitente_nome: 'ALFA NOVA', emissao_dia: '2026-11-20' }), nota('3', CNPJ_B, { emitente_nome: 'BETA' })]);
  assert.equal(g.length, 2);
  const a = g.find(x => x.cnpj === CNPJ_A); assert.equal(a.notas, 2); assert.equal(a.nome, 'ALFA NOVA'); assert.equal(a.ultimaEmissao, '2026-11-20');
});
t('agrupar: situação sem ligação, ligado e em parte', () => {
  const g = F.agruparEmitentes([nota('1', CNPJ_A), nota('2', CNPJ_A), nota('3', CNPJ_B, { fornecedor_id: 'f1' }), nota('4', CNPJ_B, { fornecedor_id: 'f1' }), nota('5', CNPJ_C, { fornecedor_id: 'f1' }), nota('6', CNPJ_C)]);
  const sit = Object.fromEntries(g.map(x => [x.cnpj, x.situacao]));
  assert.deepEqual(sit, { [CNPJ_A]: 'sem_ligacao', [CNPJ_B]: 'ligado', [CNPJ_C]: 'parcial' });
});
t('agrupar: notas ligadas a cadastros DIFERENTES do mesmo CNPJ ficam "em parte" (não esconde o problema)', () => {
  const g = F.agruparEmitentes([nota('1', CNPJ_A, { fornecedor_id: 'f1' }), nota('2', CNPJ_A, { fornecedor_id: 'f2' })]);
  assert.equal(g[0].situacao, 'parcial'); assert.deepEqual(g[0].fornecedorIds.sort(), ['f1', 'f2']);
});
t('agrupar: quem pede ação vem primeiro, depois mais notas, depois o nome', () => {
  const g = F.agruparEmitentes([
    nota('1', CNPJ_B, { fornecedor_id: 'f1', emitente_nome: 'ZETA' }), nota('2', CNPJ_B, { fornecedor_id: 'f1' }),
    nota('3', CNPJ_A, { emitente_nome: 'BETA' }), nota('4', CNPJ_C, { emitente_nome: 'ZULU' }), nota('5', CNPJ_C, { emitente_nome: 'ZULU' }),
  ]);
  assert.deepEqual(g.map(x => x.cnpj), [CNPJ_C, CNPJ_A, CNPJ_B]);
});
t('agrupar: nota sem CNPJ não vira fornecedor', () => assert.equal(F.agruparEmitentes([nota('1', '')]).length, 0));
t('agrupar: nome vazio vira texto vazio, não "null"', () => assert.equal(F.agruparEmitentes([nota('1', CNPJ_A, { emitente_nome: null })])[0].nome, ''));

// ═══ Filtrar e resumir ═══
const grupos = () => F.agruparEmitentes([nota('1', CNPJ_A, { emitente_nome: 'ALFA PEÇAS' }), nota('2', CNPJ_B, { emitente_nome: 'BETA ELÉTRICA', fornecedor_id: 'f1' }), nota('3', CNPJ_C, { emitente_nome: 'GAMA' })]);
t('filtrar: busca por nome sem acento, por CNPJ (com ou sem pontuação) e pelo nome do cadastro', () => {
  assert.deepEqual(F.filtrarEmitentes(grupos(), { busca: 'pecas', situacao: 'todos' }).map(x => x.cnpj), [CNPJ_A]);
  assert.deepEqual(F.filtrarEmitentes(grupos(), { busca: '11.222.333', situacao: 'todos' }).map(x => x.cnpj), [CNPJ_B]);
  assert.deepEqual(F.filtrarEmitentes(grupos(), { busca: 'cadastro do beta', situacao: 'todos' }, id => (id === 'f1' ? 'Cadastro do Beta' : '')).map(x => x.cnpj), [CNPJ_B]);
});
t('filtrar: por situação e sem filtro', () => {
  assert.equal(F.filtrarEmitentes(grupos(), { busca: '', situacao: 'todos' }).length, 3);
  assert.deepEqual(F.filtrarEmitentes(grupos(), { busca: '', situacao: 'ligado' }).map(x => x.cnpj), [CNPJ_B]);
  assert.equal(F.filtrarEmitentes(grupos(), { busca: '', situacao: 'sem_ligacao' }).length, 2);
  assert.equal(F.filtrarEmitentes(grupos(), { busca: 'inexistente', situacao: 'todos' }).length, 0);
});
t('resumo: contagens e quanto do cadastro sem CNPJ a entrada já resolveu', () => {
  const r = F.resumoDosEmitentes(grupos(), [cad('f1', 'A'), cad('f2', 'B'), cad('f3', 'C', { cnpj_cpf: CNPJ_C })]);
  assert.deepEqual(r, { emitentes: 3, semLigacao: 2, parciais: 0, ligados: 1, cadastrosSemCnpj: 2, cadastrosResolvidos: 1, totalDeCadastros: 3 });
});

// ═══ Cadastro novo ═══
t('cadastro novo: nome fantasia manda, razão social vai junto, telefone e CEP no formato do cadastro', () => {
  const f = F.fornecedorNovoDaNota({ emitCnpj: CNPJ_A, emitNome: 'ALFA PECAS INVENTADA LTDA', emitFantasia: 'Alfa Pecas', emitUf: 'sc',
    emitEnd: { logradouro: 'Rua  das Flores', numero: '123', complemento: 'Sala 4', bairro: 'Centro', cidade: 'Palhoça', cep: '88130000', fone: '4833334444' } });
  assert.deepEqual(f, { nome: 'Alfa Pecas', razao_social: 'ALFA PECAS INVENTADA LTDA', telefone: '(48) 3333-4444', cep: '88130-000', logradouro: 'Rua das Flores', numero: '123', complemento: 'Sala 4', bairro: 'Centro', cidade: 'Palhoça', uf: 'SC' });
});
t('cadastro novo: sem fantasia o nome é a razão social', () => assert.equal(F.fornecedorNovoDaNota({ emitCnpj: CNPJ_A, emitNome: 'ALFA LTDA' }).nome, 'ALFA LTDA'));
t('cadastro novo: telefones (celular, com +55, incompleto) e CEP/UF inválidos ficam em branco, nunca errados', () => {
  const tel = (fone) => F.fornecedorNovoDaNota({ emitCnpj: CNPJ_A, emitNome: 'A', emitEnd: { fone } }).telefone;
  assert.equal(tel('48991234567'), '(48) 99123-4567');
  assert.equal(tel('+55 (48) 3333-4444'), '(48) 3333-4444');
  assert.equal(tel('5548991234567'), '(48) 99123-4567');
  assert.equal(tel('33334444'), '');
  assert.equal(tel('48 83334444 9'), '');   // 11 dígitos que não são celular
  const f = F.fornecedorNovoDaNota({ emitCnpj: CNPJ_A, emitNome: 'A', emitUf: 'XYZ', emitEnd: { cep: '123' } });
  assert.equal(f.uf, ''); assert.equal(f.cep, '');
});
t('cadastro novo: texto longo é cortado e espaços repetidos viram um só', () => {
  const f = F.fornecedorNovoDaNota({ emitCnpj: CNPJ_A, emitNome: 'A'.repeat(300), emitEnd: { logradouro: ' x   y ' } });
  assert.equal(f.razao_social.length, 200); assert.equal(f.logradouro, 'x y');
});
t('erro do cadastro novo: sem nome, nome repetido (acento, caixa e espaços) e CNPJ que já tem dono', () => {
  const lista = [cad('1', 'Alfa Peças'), cad('2', 'Dono', { cnpj_cpf: CNPJ_A })];
  const novo = (nome) => ({ nome, razao_social: nome, telefone: '', cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' });
  assert.match(F.erroDoFornecedorNovo(novo('  '), lista, CNPJ_B), /Informe o nome/);
  assert.match(F.erroDoFornecedorNovo(novo('ALFA  PECAS'), lista, CNPJ_B), /Já existe um fornecedor chamado "Alfa Peças"/);
  assert.match(F.erroDoFornecedorNovo(novo('Outro Nome'), lista, CNPJ_A), /já está no cadastro "Dono"/);
  assert.equal(F.erroDoFornecedorNovo(novo('Outro Nome'), lista, CNPJ_B), null);
});

// ═══ A pergunta e a frase do banco ═══
t('confirmação: cadastro sem CNPJ avisa que o CNPJ será gravado; com o mesmo CNPJ diz que nada muda', () => {
  const e = { cnpj: CNPJ_A, nome: 'ALFA', notas: 5, ligadas: 2 };
  const sem = F.linhasDaConfirmacao(e, { tipo: 'existente', fornecedor: cad('1', 'Alfa Pecas') });
  assert.match(sem[0], /não tem CNPJ: vai ser gravado nele o 00\.000\.000\/0001-91/); assert.match(sem[1], /3 nota\(s\) de ALFA/);
  const com = F.linhasDaConfirmacao(e, { tipo: 'existente', fornecedor: cad('1', 'Alfa Pecas', { cnpj_cpf: CNPJ_A }) });
  assert.match(com[0], /nada muda nele/);
});
t('confirmação: cadastro novo diz que será criado, com o CNPJ', () => {
  const l = F.linhasDaConfirmacao({ cnpj: CNPJ_A, nome: 'ALFA', notas: 1, ligadas: 0 }, { tipo: 'novo', dados: { nome: 'Alfa Pecas', razao_social: '', telefone: '', cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' } });
  assert.match(l[0], /Vai ser criado o cadastro de fornecedor "Alfa Pecas" com o CNPJ 00\.000\.000\/0001-91/); assert.match(l[1], /1 nota\(s\)/);
});
t('frase do banco: tira o código LFnnn; erro de outro tipo devolve null', () => {
  assert.equal(F.fraseDoErroDeLigacao({ message: 'LF012: O cadastro "X" já tem outro CNPJ/CPF gravado.' }), 'O cadastro "X" já tem outro CNPJ/CPF gravado.');
  assert.equal(F.fraseDoErroDeLigacao('LF021: Já existe.'), 'Já existe.');
  assert.equal(F.fraseDoErroDeLigacao({ message: 'duplicate key value' }), null);
  assert.equal(F.fraseDoErroDeLigacao(null), null);
});
t('CNPJ e CPF formatados', () => {
  assert.equal(F.formatarCnpjOuCpf('00000000000191'), '00.000.000/0001-91');
  assert.equal(F.formatarCnpjOuCpf('12345678909'), '123.456.789-09');
  assert.equal(F.formatarCnpjOuCpf('123'), '123');
});

// ═══ O leitor: nome fantasia e endereço do emitente ═══
t('leitor: nome fantasia e endereço do emitente saem do XML; sem esses campos ficam vazios', () => {
  const xml = (ender) => `<?xml version="1.0"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe"><NFe><infNFe Id="NFe42261100000000000191550010000000011123456781" versao="4.00"><ide><mod>55</mod><serie>1</serie><nNF>1</nNF><dhEmi>2026-11-20T10:00:00-03:00</dhEmi></ide><emit><CNPJ>00000000000191</CNPJ><xNome>ALFA PECAS INVENTADA LTDA</xNome>${ender}</emit><dest><CNPJ>73628307000105</CNPJ></dest></infNFe></NFe></nfeProc>`;
  const cheio = X.lerArquivoFiscal('a.xml', xml('<xFant>Alfa Pecas</xFant><enderEmit><xLgr>Rua das Flores</xLgr><nro>123</nro><xCpl>Sala 4</xCpl><xBairro>Centro</xBairro><xMun>Palhoça</xMun><UF>SC</UF><CEP>88130000</CEP><fone>4833334444</fone></enderEmit>'));
  assert.equal(cheio.emitFantasia, 'Alfa Pecas');
  assert.deepEqual(cheio.emitEnd, { logradouro: 'Rua das Flores', numero: '123', complemento: 'Sala 4', bairro: 'Centro', cidade: 'Palhoça', cep: '88130000', fone: '4833334444' });
  assert.equal(cheio.emitUf, 'SC');
  const vazio = X.lerArquivoFiscal('b.xml', xml(''));
  assert.equal(vazio.emitFantasia, ''); assert.deepEqual(vazio.emitEnd, { logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', cep: '', fone: '' });
});
t('leitor + regra: do XML ao cadastro novo, de ponta a ponta', () => {
  const xml = `<?xml version="1.0"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe"><NFe><infNFe Id="NFe42261100000000000191550010000000011123456781" versao="4.00"><ide><mod>55</mod></ide><emit><CNPJ>00000000000191</CNPJ><xNome>ALFA PECAS INVENTADA LTDA</xNome><xFant>Alfa Pecas</xFant><enderEmit><xLgr>Rua A</xLgr><nro>1</nro><xMun>Palhoça</xMun><UF>SC</UF><CEP>88130000</CEP><fone>48991234567</fone></enderEmit></emit><dest><CNPJ>73628307000105</CNPJ></dest></infNFe></NFe></nfeProc>`;
  const n = X.lerArquivoFiscal('a.xml', xml);
  const f = F.fornecedorNovoDaNota({ emitCnpj: n.emitCnpj, emitNome: n.emitNome, emitFantasia: n.emitFantasia, emitUf: n.emitUf, emitEnd: n.emitEnd });
  assert.equal(f.nome, 'Alfa Pecas'); assert.equal(f.telefone, '(48) 99123-4567'); assert.equal(f.cep, '88130-000'); assert.equal(f.uf, 'SC'); assert.equal(f.cidade, 'Palhoça');
});

// ═══ Ligar de uma vez os de CNPJ igual (08/12/2026) ═══
{
  const g = (cnpj, situacao, ids = []) => ({ cnpj, nome: 'N ' + cnpj, uf: 'SC', notas: 3, ligadas: ids.length, fornecedorIds: ids, ultimaEmissao: '2026-11-20', situacao });
  const c = (id, cnpj_cpf, ativo = true) => ({ id, nome: 'Cad ' + id, razao_social: null, cnpj_cpf, ativo });
  const quem = (grupos, cads) => F.ligaveisPeloCnpj(grupos, cads).map(p => p.emitente.cnpj + '>' + p.fornecedor.id);
  const A = '00000000000191', B = '05481897000136';
  t('lote: entra o sem ligação cujo CNPJ está num cadastro, mesmo com pontuação', () => assert.deepEqual(quem([g(A, 'sem_ligacao')], [c('1', '00.000.000/0001-91')]), [A + '>1']));
  t('lote: o já ligado não entra', () => assert.deepEqual(quem([g(A, 'ligado', ['1'])], [c('1', A)]), []));
  t('lote: sem cadastro com o CNPJ não entra', () => assert.deepEqual(quem([g(A, 'sem_ligacao')], [c('1', B), c('2', null)]), []));
  t('lote: cadastro inativo não entra', () => assert.deepEqual(quem([g(A, 'sem_ligacao')], [c('1', A, false)]), []));
  t('lote: dois cadastros com o mesmo CNPJ ficam para a pessoa decidir', () => assert.deepEqual(quem([g(A, 'sem_ligacao')], [c('1', A), c('2', A)]), []));
  t('lote: ligado em parte ao MESMO cadastro entra (notas novas soltas)', () => assert.deepEqual(quem([g(A, 'parcial', ['1'])], [c('1', A)]), [A + '>1']));
  t('lote: ligado em parte a OUTRO cadastro não entra', () => assert.deepEqual(quem([g(A, 'parcial', ['9'])], [c('1', A)]), []));
  t('lote: CNPJ vazio nunca casa com cadastro sem CNPJ', () => assert.deepEqual(quem([g('', 'sem_ligacao')], [c('1', null)]), []));
}

console.log(`${ok} conferências passaram.`);
