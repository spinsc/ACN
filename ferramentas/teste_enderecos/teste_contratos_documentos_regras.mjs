// Prova as regras puras dos documentos das atas e contratos das licitações (src/ContratosDocumentos.ts, L4c, 01/12/2026) sem abrir o sistema nem o banco: a lista fixa de sete tipos, quem anexa o quê (só
// quem vê valores anexa os quatro tipos que trazem valor), a ligação opcional com um registro da própria ata, o resumo (a ata assinada anexada, faltando ou incerta), os filtros e a busca, as recusas que a
// tela repete antes de ir ao banco (LD010 a LD031), o que vai ao banco num documento novo e numa correção (só o que mudou, e o arquivo nunca), o arquivo (tipo, tamanho e caminho na pasta da ata), o
// cancelamento (LD040 e LD041) e as frases que a tela mostra. Confere também que a tela e o banco concordam nos códigos de erro, nos limites e na lista de tipos.
// Rodar: node teste_contratos_documentos_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const SQL = fileURLToPath(new URL('../../supabase/sql/licitacoes_instrumentos_l4c.sql', import.meta.url));
// MODULO_CONTRATOS_DOCUMENTOS: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_contratos_documentos.mjs` prova que este teste pega cada defeito
// (a cópia com defeito fica fora de src/)
const D = await import(pathToFileURL(process.env.MODULO_CONTRATOS_DOCUMENTOS || (RAIZ + '/ContratosDocumentos.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

let contador = 0;
const doc = (extra = {}) => ({ id: 'd' + (++contador), instrumento_id: 'I1', tipo: 'oficio', titulo: 'Ofício 12', observacao: null, mostra_valores: false, empenho_id: null, entrega_id: null, aditivo_id: null,
  nota_id: null, arquivo: 'privado:licitacoes/L1/instrumentos/I1/documentos/1_a.pdf', arquivo_nome: 'a.pdf', situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
  historico: [], criado_por_nome: 'Renata', criado_em: '2026-11-20T10:00:00Z', atualizado_por_nome: 'Renata', atualizado_em: '2026-11-20T10:00:00Z', ...extra });
const entrega = (extra = {}) => ({ id: 'g' + (++contador), instrumento_id: 'I1', empenho_id: 'E1', numero: 1, data_entrega: '2026-11-25', quem_recebeu: null, observacao: null, situacao: 'ativa',
  motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [], criado_por_nome: 'X', criado_em: '2026-11-25T10:00:00Z', atualizado_por_nome: 'X',
  atualizado_em: '2026-11-25T10:00:00Z', linhas: [], ...extra });
const G1 = entrega({ id: 'g1', numero: 1 });
const G2 = entrega({ id: 'g2', numero: 2, data_entrega: '2026-11-28' });
const G3 = entrega({ id: 'g3', numero: 3, situacao: 'cancelada' });
const E1 = { id: 'E1', numero_ne: '2026NE0001', situacao: 'ativo', entregas: [G2, G3, G1] };
const E2 = { id: 'E2', numero_ne: '2026NE0002', situacao: 'cancelado', entregas: [] };
const ADI1 = { id: 'A1', numero: 1, identificacao: null, situacao: 'ativo' };
const ADI2 = { id: 'A2', numero: 2, identificacao: '2º Termo Aditivo', situacao: 'cancelado' };
const NT1 = { id: 'N1', numero: '1234', serie: null, situacao: 'ativa' };
const NT2 = { id: 'N2', numero: '55', serie: '1', situacao: 'cancelada' };
const REG = { empenhos: [E1, E2], aditivos: [ADI2, ADI1], notas: [NT1, NT2] };
const SEM_REG = { empenhos: [], aditivos: [], notas: [] };
// um formulário válido de documento novo (o que a pessoa digitaria), para cada teste mexer só no que quer provar
const fD = (extra = {}) => ({ tipo: 'oficio', titulo: 'Ofício 12', observacao: '', mostra_valores: false, ligacao: '', ...extra });
const ARQ = { name: 'oficio.pdf', size: 1000 };
const ctx = (extra = {}) => ({ original: null, veValores: true, registros: REG, arquivo: ARQ, ...extra });
const erro = (extra = {}, c = ctx()) => D.erroDoDocumento(fD(extra), c);
const ENVIADO = { valor: 'privado:licitacoes/L1/instrumentos/I1/documentos/1700000000000_oficio.pdf', nome: 'oficio.pdf' };

// ── os tipos ──
t('TIPOS_DE_DOCUMENTO: sete tipos, nesta ordem, com o nome que a tela mostra', () => {
  assert.deepEqual(D.TIPOS_DE_DOCUMENTO.map(x => x.id), ['ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia', 'oficio', 'comprovante_entrega', 'outro']);
  assert.deepEqual(D.TIPOS_DE_DOCUMENTO.map(x => x.rotulo), ['Ata ou contrato assinado', 'Nota de empenho (NE)', 'Termo aditivo', 'Garantia contratual', 'Ofício ou autorização', 'Comprovante de entrega ou recebimento', 'Outro']);
  for (const x of D.TIPOS_DE_DOCUMENTO) assert.ok(x.ajuda && x.ajuda.length > 10, `o tipo ${x.id} não tem texto de ajuda`);
});
t('os quatro primeiros tipos sempre trazem valor; ofício, comprovante e outro não', () => {
  for (const id of ['ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia']) { assert.equal(D.tipoTrazValor(id), true, id); assert.equal(D.definicaoDoTipo(id).sempreComValor, true, id); }
  for (const id of ['oficio', 'comprovante_entrega', 'outro']) { assert.equal(D.tipoTrazValor(id), false, id); assert.equal(D.definicaoDoTipo(id).sempreComValor, false, id); }
  assert.equal(D.tipoTrazValor(''), false); assert.equal(D.tipoTrazValor(null), false); assert.equal(D.tipoTrazValor('qualquer'), false);
});
t('rotuloDoTipoDeDocumento: o nome do tipo; tipo desconhecido, vazio ou nulo vira "—"', () => {
  assert.equal(D.rotuloDoTipoDeDocumento('ata_contrato'), 'Ata ou contrato assinado'); assert.equal(D.rotuloDoTipoDeDocumento('nota_empenho'), 'Nota de empenho (NE)');
  assert.equal(D.rotuloDoTipoDeDocumento('outro'), 'Outro');
  assert.equal(D.rotuloDoTipoDeDocumento('xpto'), '—'); assert.equal(D.rotuloDoTipoDeDocumento(''), '—'); assert.equal(D.rotuloDoTipoDeDocumento(null), '—'); assert.equal(D.rotuloDoTipoDeDocumento(undefined), '—');
  assert.equal(D.definicaoDoTipo('xpto'), undefined);
});
t('tiposParaAnexar: quem vê valores escolhe entre os sete; quem não vê, só entre ofício, comprovante e outro', () => {
  assert.equal(D.tiposParaAnexar(true).length, 7);
  assert.deepEqual(D.tiposParaAnexar(false).map(x => x.id), ['oficio', 'comprovante_entrega', 'outro']);
  assert.equal(D.TIPOS_DE_DOCUMENTO.length, 7, 'a lista de origem não encolhe');
});

// ── a ligação com um registro da ata ──
t('valorDaLigacao e lerLigacao: "tipo:id" e de volta; o que não é de um dos quatro tipos ou vem sem código não vale', () => {
  assert.equal(D.valorDaLigacao('empenho', 'E1'), 'empenho:E1'); assert.equal(D.valorDaLigacao('nota', 'N1'), 'nota:N1');
  assert.deepEqual(D.lerLigacao('entrega:g1'), { tipo: 'entrega', id: 'g1' });
  assert.deepEqual(D.lerLigacao('aditivo:A-1:x'), { tipo: 'aditivo', id: 'A-1:x' }, 'o código é tudo o que vem depois do primeiro ":"');
  for (const ruim of ['', 'empenho', ':abc', 'foo:abc', 'nota: ', 'Empenho:E1']) assert.equal(D.lerLigacao(ruim), null, JSON.stringify(ruim));
});
t('ligacaoDoDocumento: empenho, entrega, aditivo, nota (nesta ordem); sem ligação, vazio', () => {
  const l = x => D.ligacaoDoDocumento(doc(x));
  assert.equal(l({}), ''); assert.equal(l({ empenho_id: 'E1' }), 'empenho:E1'); assert.equal(l({ entrega_id: 'g1' }), 'entrega:g1');
  assert.equal(l({ aditivo_id: 'A1' }), 'aditivo:A1'); assert.equal(l({ nota_id: 'N1' }), 'nota:N1');
  assert.equal(l({ aditivo_id: 'A1', nota_id: 'N1' }), 'aditivo:A1', 'se o banco um dia mandasse duas, vale a primeira da ordem');
  assert.equal(l({ empenho_id: 'E1', entrega_id: 'g1' }), 'empenho:E1'); assert.equal(l({ entrega_id: 'g1', aditivo_id: 'A1' }), 'entrega:g1');
});
t('todasAsLigacoes: empenhos, depois as entregas (por empenho, em ordem de número), os aditivos (em ordem) e as notas; cada uma diz se está ativa; a lista de origem não muda', () => {
  const lista = D.todasAsLigacoes(REG);
  assert.deepEqual(lista.map(o => o.valor), ['empenho:E1', 'empenho:E2', 'entrega:g1', 'entrega:g2', 'entrega:g3', 'aditivo:A1', 'aditivo:A2', 'nota:N1', 'nota:N2']);
  assert.deepEqual(lista.map(o => o.rotulo), ['Empenho 2026NE0001', 'Empenho 2026NE0002', 'Entrega 1 · 25/11/2026 (empenho 2026NE0001)', 'Entrega 2 · 28/11/2026 (empenho 2026NE0001)',
    'Entrega 3 · 25/11/2026 (empenho 2026NE0001)', 'Aditivo 1', 'Aditivo 2 "2º Termo Aditivo"', 'Nota 1234', 'Nota 55 (série 1)']);
  assert.deepEqual(lista.map(o => o.ativo), [true, false, true, true, false, true, false, true, false]);
  assert.deepEqual(lista.map(o => o.grupo), ['Empenhos', 'Empenhos', 'Entregas', 'Entregas', 'Entregas', 'Aditivos', 'Aditivos', 'Notas fiscais', 'Notas fiscais']);
  assert.deepEqual(E1.entregas.map(g => g.id), ['g2', 'g3', 'g1']); assert.deepEqual(REG.aditivos.map(a => a.id), ['A2', 'A1']);
  assert.deepEqual(D.todasAsLigacoes(SEM_REG), []);
});
t('opcoesDeLigacao: só o que está ativo; a ligação que o documento já tem continua na lista mesmo cancelada e até sumida da leitura', () => {
  assert.deepEqual(D.opcoesDeLigacao(REG, '').map(o => o.valor), ['empenho:E1', 'entrega:g1', 'entrega:g2', 'aditivo:A1', 'nota:N1']);
  assert.deepEqual(D.opcoesDeLigacao(REG, 'entrega:g3').map(o => o.valor), ['empenho:E1', 'entrega:g1', 'entrega:g2', 'entrega:g3', 'aditivo:A1', 'nota:N1']);
  assert.equal(D.opcoesDeLigacao(REG, 'empenho:E2').find(o => o.valor === 'empenho:E2').ativo, false);
  const sumida = D.opcoesDeLigacao(REG, 'nota:zzz');
  assert.deepEqual(sumida[sumida.length - 1], { valor: 'nota:zzz', rotulo: 'Registro que não está mais na lista', grupo: 'Notas fiscais', tipo: 'nota', ativo: false });
  assert.equal(D.opcoesDeLigacao(REG, 'lixo').length, 5, 'ligação que nem é lida não vira opção');
  assert.deepEqual(D.opcoesDeLigacao(SEM_REG, ''), []);
});
t('rotuloDaLigacao: o registro a que o documento se liga; o cancelado ganha o sufixo; o que sumiu da leitura é dito; sem ligação, vazio', () => {
  const r = x => D.rotuloDaLigacao(doc(x), REG);
  assert.equal(r({}), ''); assert.equal(r({ empenho_id: 'E1' }), 'Empenho 2026NE0001');
  assert.equal(r({ entrega_id: 'g1' }), 'Entrega 1 · 25/11/2026 (empenho 2026NE0001)');
  assert.equal(r({ entrega_id: 'g3' }), 'Entrega 3 · 25/11/2026 (empenho 2026NE0001) (cancelado)');
  assert.equal(r({ aditivo_id: 'A2' }), 'Aditivo 2 "2º Termo Aditivo" (cancelado)'); assert.equal(r({ nota_id: 'N2' }), 'Nota 55 (série 1) (cancelado)');
  assert.equal(r({ nota_id: 'zzz' }), 'Registro que não está mais na lista');
});

// ── os documentos juntos ──
t('ordenarDocumentos: o mais novo primeiro; no mesmo instante, a ordem fixa pelo código; sem mexer na lista de origem', () => {
  const a = doc({ id: 'a', criado_em: '2026-11-10T10:00:00Z' }), b = doc({ id: 'b', criado_em: '2026-11-20T10:00:00Z' }), c = doc({ id: 'c', criado_em: '2026-11-20T10:00:00Z' });
  const lista = [a, c, b];
  assert.deepEqual(D.ordenarDocumentos(lista).map(x => x.id), ['b', 'c', 'a']); assert.deepEqual(lista.map(x => x.id), ['a', 'c', 'b']);
});
t('documentosAtivos: conta só os ativos', () => {
  assert.equal(D.documentosAtivos([doc(), doc({ situacao: 'cancelado' }), doc()]), 2); assert.equal(D.documentosAtivos([]), 0);
});
t('resumoDosDocumentos: contagens, a ata assinada (anexada, falta ou incerta) e o último ativo', () => {
  const ata = doc({ id: 'a', tipo: 'ata_contrato', mostra_valores: true, criado_em: '2026-11-10T10:00:00Z' });
  const of = doc({ id: 'o', criado_em: '2026-11-25T10:00:00Z' });
  const cancelado = doc({ id: 'c', tipo: 'termo_aditivo', mostra_valores: true, situacao: 'cancelado', criado_em: '2026-11-30T10:00:00Z' });
  const r = D.resumoDosDocumentos([ata, of, cancelado], 0);
  assert.equal(r.total, 3); assert.equal(r.ativos, 2); assert.equal(r.cancelados, 1); assert.equal(r.atasAtivas, 1); assert.equal(r.ocultos, 0);
  assert.equal(r.ataAssinada, 'anexada'); assert.equal(r.ultimo.id, 'o', 'o último é o ativo mais novo (o cancelado não conta)');
  const sem = D.resumoDosDocumentos([of], 0); assert.equal(sem.ataAssinada, 'falta'); assert.equal(sem.atasAtivas, 0);
  assert.equal(D.resumoDosDocumentos([], 0).ataAssinada, 'falta'); assert.equal(D.resumoDosDocumentos([], 0).ultimo, null);
  const ataCancelada = doc({ tipo: 'ata_contrato', mostra_valores: true, situacao: 'cancelado' });
  assert.equal(D.resumoDosDocumentos([ataCancelada], 0).ataAssinada, 'falta', 'a ata cancelada não vale como anexada');
  assert.equal(D.resumoDosDocumentos([of], 2).ataAssinada, 'incerta', 'quem não vê os documentos que mostram valores não pode dizer que a ata falta');
  assert.equal(D.resumoDosDocumentos([ata], 2).ataAssinada, 'anexada', 'se a ata está à vista, ela está anexada');
  for (const [entra, sai] of [[-3, 0], [NaN, 0], [2.7, 2], ['4', 4], [undefined, 0], [null, 0]]) assert.equal(D.resumoDosDocumentos([], entra).ocultos, sai, `ocultos ${entra}`);
});
t('textoDoResumoDeDocumentos: a linha do alto da página, no singular e no plural', () => {
  const ata = doc({ tipo: 'ata_contrato', mostra_valores: true }), of = doc();
  assert.equal(D.textoDoResumoDeDocumentos(D.resumoDosDocumentos([], 0)), 'Nenhum documento anexado');
  assert.equal(D.textoDoResumoDeDocumentos(D.resumoDosDocumentos([ata, of, doc()], 0)), '3 documentos · ata ou contrato assinado anexado');
  assert.equal(D.textoDoResumoDeDocumentos(D.resumoDosDocumentos([of], 0)), '1 documento · falta anexar a ata ou o contrato assinado');
  assert.equal(D.textoDoResumoDeDocumentos(D.resumoDosDocumentos([of], 2)), '1 documento · 2 ocultos (mostram valores)');
  assert.equal(D.textoDoResumoDeDocumentos(D.resumoDosDocumentos([of], 1)), '1 documento · 1 oculto (mostra valores)');
  assert.equal(D.textoDoResumoDeDocumentos(D.resumoDosDocumentos([], 1)), 'nenhum documento visível · 1 oculto (mostra valores)');
});

// ── os filtros e a busca ──
t('passaNoFiltroDeDocumentos: ativos, cancelados ou todos, combinado com o tipo', () => {
  const a = doc({ tipo: 'oficio' }), c = doc({ tipo: 'outro', situacao: 'cancelado' });
  assert.equal(D.passaNoFiltroDeDocumentos(a, 'ativos', 'todos'), true); assert.equal(D.passaNoFiltroDeDocumentos(c, 'ativos', 'todos'), false);
  assert.equal(D.passaNoFiltroDeDocumentos(a, 'cancelados', 'todos'), false); assert.equal(D.passaNoFiltroDeDocumentos(c, 'cancelados', 'todos'), true);
  assert.equal(D.passaNoFiltroDeDocumentos(a, 'todos', 'todos'), true); assert.equal(D.passaNoFiltroDeDocumentos(c, 'todos', 'todos'), true);
  assert.equal(D.passaNoFiltroDeDocumentos(a, 'todos', 'oficio'), true); assert.equal(D.passaNoFiltroDeDocumentos(a, 'todos', 'outro'), false);
  assert.equal(D.passaNoFiltroDeDocumentos(c, 'cancelados', 'outro'), true); assert.equal(D.passaNoFiltroDeDocumentos(c, 'ativos', 'outro'), false);
});
t('documentoCombinaComABusca: título, tipo, arquivo, observação, ligação, quem anexou e o dia; sem acento nem maiúscula; todas as palavras têm de aparecer', () => {
  const d = doc({ titulo: 'Ata assinada', tipo: 'ata_contrato', arquivo_nome: 'Ata_final.pdf', observacao: 'versão com carimbo', empenho_id: 'E1', criado_por_nome: 'Renata', criado_em: '2026-11-20T10:00:00Z' });
  const acha = b => D.documentoCombinaComABusca(d, b, REG);
  for (const b of ['', '   ', 'ata', 'ATÁ', 'ata contrato', 'carimbo', 'VERSAO', 'ne0001', 'renata', '20/11/2026', 'final.pdf', 'ata assinada carimbo']) assert.equal(acha(b), true, JSON.stringify(b));
  for (const b of ['xyz', 'ata zzz', 'ne0002', '21/11/2026']) assert.equal(acha(b), false, JSON.stringify(b));
});

// ── o formulário ──
t('formDoNovoDocumento: sem tipo (a pessoa escolhe), sem a marca "mostra valores"; com a ligação que o botão já sabia', () => {
  assert.deepEqual(D.formDoNovoDocumento(), { tipo: '', titulo: '', observacao: '', mostra_valores: false, ligacao: '' });
  assert.equal(D.formDoNovoDocumento('empenho:E1').ligacao, 'empenho:E1');
});
t('formDoDocumento: o que está gravado, como texto (observação nula vira vazio; a ligação vira "tipo:id")', () => {
  assert.deepEqual(D.formDoDocumento(doc({ tipo: 'ata_contrato', mostra_valores: true, empenho_id: 'E1', observacao: null, titulo: 'Ata' })), { tipo: 'ata_contrato', titulo: 'Ata', observacao: '', mostra_valores: true, ligacao: 'empenho:E1' });
  assert.equal(D.formDoDocumento(doc({ observacao: 'x' })).observacao, 'x');
});
t('formDoDocumentoMudou: qualquer campo diferente conta', () => {
  const a = fD();
  assert.equal(D.formDoDocumentoMudou(a, fD()), false);
  for (const campo of [{ tipo: 'outro' }, { titulo: 'x' }, { observacao: 'x' }, { mostra_valores: true }, { ligacao: 'nota:N1' }]) assert.equal(D.formDoDocumentoMudou(a, fD(campo)), true, JSON.stringify(campo));
});
t('mostraValoresDeFato: os quatro tipos que trazem valor sempre; os outros só se quem anexa marcou e vê valores', () => {
  for (const tipo of ['ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia']) {
    assert.equal(D.mostraValoresDeFato({ tipo, mostra_valores: false }, true), true, tipo); assert.equal(D.mostraValoresDeFato({ tipo, mostra_valores: false }, false), true, tipo + ' sem ver valores');
  }
  for (const tipo of ['oficio', 'comprovante_entrega', 'outro']) {
    assert.equal(D.mostraValoresDeFato({ tipo, mostra_valores: true }, true), true, tipo); assert.equal(D.mostraValoresDeFato({ tipo, mostra_valores: false }, true), false, tipo);
    assert.equal(D.mostraValoresDeFato({ tipo, mostra_valores: true }, false), false, tipo + ': quem não vê valores nunca marca');
  }
  assert.equal(D.mostraValoresDeFato({ tipo: '', mostra_valores: true }, true), true); assert.equal(D.mostraValoresDeFato({ tipo: '', mostra_valores: false }, true), false);
});

// ── o que impede de gravar ──
t('erroDoDocumento: um documento certo passa (com e sem ligação, com e sem valores)', () => {
  assert.equal(erro(), ''); assert.equal(erro({ ligacao: 'empenho:E1' }), ''); assert.equal(erro({ ligacao: 'entrega:g2' }), ''); assert.equal(erro({ ligacao: 'aditivo:A1' }), ''); assert.equal(erro({ ligacao: 'nota:N1' }), '');
  assert.equal(erro({ tipo: 'ata_contrato', titulo: 'Ata assinada' }), ''); assert.equal(erro({ tipo: 'outro', mostra_valores: true }), '');
  assert.equal(erro({}, ctx({ veValores: false })), '');
});
t('erroDoDocumento (LD012): o tipo é obrigatório e tem de ser um dos sete', () => {
  assert.equal(erro({ tipo: '' }), 'Escolha o tipo do documento.'); assert.equal(erro({ tipo: 'xpto' }), 'Escolha o tipo do documento.');
});
t('erroDoDocumento (LD010, LD011): o título é obrigatório e vai até 120 letras', () => {
  assert.equal(erro({ titulo: '' }), 'Dê um título ao documento.'); assert.equal(erro({ titulo: '    ' }), 'Dê um título ao documento.');
  assert.equal(erro({ titulo: 'x'.repeat(120) }), ''); assert.equal(erro({ titulo: ' ' + 'x'.repeat(120) + ' ' }), '', 'os espaços das pontas não contam');
  assert.equal(erro({ titulo: 'x'.repeat(121) }), 'O título do documento aceita até 120 letras.');
});
t('erroDoDocumento (LD013): a observação vai até 2.000 letras', () => {
  assert.equal(erro({ observacao: 'x'.repeat(2000) }), ''); assert.equal(erro({ observacao: 'x'.repeat(2001) }), 'A observação aceita até 2.000 letras.');
});
t('erroDoDocumento (LD031): quem não vê valores não anexa os quatro tipos que trazem valor', () => {
  const msg = 'Este documento mostra valores em reais: só quem tem a caixa "Ver valores" o anexa ou o altera. Você pode anexar ofício, comprovante e outros documentos que não mostram valores.';
  for (const tipo of ['ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia']) assert.equal(erro({ tipo }, ctx({ veValores: false })), msg, tipo);
  for (const tipo of ['oficio', 'comprovante_entrega', 'outro']) assert.equal(erro({ tipo }, ctx({ veValores: false })), '', tipo);
});
t('erroDoDocumento (LD024): o documento novo exige o arquivo, e o arquivo tem de servir; a correção não exige', () => {
  assert.equal(erro({}, ctx({ arquivo: null })), 'Anexe o arquivo do documento.');
  assert.match(erro({}, ctx({ arquivo: { name: 'a.exe', size: 10 } })), /não é de um tipo aceito/);
  assert.equal(erro({}, ctx({ arquivo: { name: 'a.pdf', size: 0 } })), 'O arquivo "a.pdf" está vazio.');
  assert.equal(erro({}, ctx({ original: doc(), arquivo: null })), '', 'na correção o arquivo não muda e não se pede');
  assert.equal(erro({}, ctx({ original: doc(), arquivo: { name: 'a.exe', size: 10 } })), '', 'na correção o arquivo nem é olhado');
});
t('erroDoDocumento (LD020 a LD022): a ligação tem de ser de um registro desta ata e ativo; a que já estava gravada pode continuar mesmo cancelada', () => {
  assert.equal(erro({ ligacao: 'xyz' }), 'Escolha o registro a que o documento se liga (empenho, entrega, aditivo ou nota), ou deixe sem ligação.');
  assert.equal(erro({ ligacao: 'foo:abc' }), 'Escolha o registro a que o documento se liga (empenho, entrega, aditivo ou nota), ou deixe sem ligação.');
  assert.equal(erro({ ligacao: 'empenho:ZZ' }), 'Não achei este registro (talvez a lista esteja antiga). Releia e faça de novo.');
  assert.equal(erro({ ligacao: 'empenho:E2' }), 'O registro "Empenho 2026NE0002" está cancelado: escolha outro ou deixe o documento sem ligação.');
  assert.equal(erro({ ligacao: 'entrega:g3' }), 'O registro "Entrega 3 · 25/11/2026 (empenho 2026NE0001)" está cancelado: escolha outro ou deixe o documento sem ligação.');
  assert.match(erro({ ligacao: 'aditivo:A2' }), /^O registro "Aditivo 2 "2º Termo Aditivo"" está cancelado/); assert.match(erro({ ligacao: 'nota:N2' }), /^O registro "Nota 55 \(série 1\)" está cancelado/);
  const original = doc({ empenho_id: 'E2' });
  assert.equal(erro({ ligacao: 'empenho:E2' }, ctx({ original, arquivo: null })), '', 'a ligação que já estava gravada e não mudou continua valendo');
  assert.equal(erro({ ligacao: 'empenho:E1' }, ctx({ original, arquivo: null })), '', 'trocar por um registro ativo vale');
  assert.match(erro({ ligacao: 'nota:N2' }, ctx({ original, arquivo: null })), /está cancelado/, 'trocar por outro cancelado não vale');
  assert.equal(erro({ ligacao: 'empenho:E9' }, ctx({ original: doc({ empenho_id: 'E9' }), arquivo: null })), '', 'a ligação sem mudança nunca trava a correção, nem se o registro sumiu da leitura');
  assert.equal(erro({ ligacao: '' }, ctx({ original, arquivo: null })), '', 'tirar a ligação vale');
});
t('erroDoDocumento: a primeira recusa vale, na ordem do banco (tipo, título, observação, valores, arquivo, ligação)', () => {
  assert.equal(erro({ tipo: '', titulo: '' }), 'Escolha o tipo do documento.');
  assert.equal(erro({ titulo: '', observacao: 'x'.repeat(3000) }), 'Dê um título ao documento.');
  assert.equal(erro({ observacao: 'x'.repeat(3000), tipo: 'garantia' }, ctx({ veValores: false })), 'A observação aceita até 2.000 letras.');
  assert.match(erro({ tipo: 'garantia', ligacao: 'zzz' }, ctx({ veValores: false, arquivo: null })), /^Este documento mostra valores em reais/);
  assert.equal(erro({ ligacao: 'zzz' }, ctx({ arquivo: null })), 'Anexe o arquivo do documento.');
});
t('haOutraAtaAtiva: outro documento ativo do tipo "ata ou contrato assinado" (o próprio documento não conta contra ele mesmo)', () => {
  const a = doc({ id: 'a', tipo: 'ata_contrato', mostra_valores: true }), b = doc({ id: 'b', tipo: 'ata_contrato', mostra_valores: true, situacao: 'cancelado' }), o = doc({ id: 'o' });
  assert.equal(D.haOutraAtaAtiva([a, b, o], null).id, 'a'); assert.equal(D.haOutraAtaAtiva([a, b, o], 'a'), null);
  assert.equal(D.haOutraAtaAtiva([b, o], null), null, 'a cancelada não conta'); assert.equal(D.haOutraAtaAtiva([], null), null);
});

// ── o arquivo ──
t('erroDoArquivoDoDocumento: PDF, imagem, Word e Excel até 20 MB e nome até 200 letras', () => {
  const MB = 1024 * 1024;
  for (const nome of ['a.pdf', 'A.PDF', 'a.png', 'a.jpg', 'a.jpeg', 'a.webp', 'a.gif', 'a.doc', 'a.docx', 'a.xls', 'a.xlsx', 'ata final.Pdf', 'a.b.pdf']) assert.equal(D.erroDoArquivoDoDocumento({ name: nome, size: 5 }), '', nome);
  for (const nome of ['a.exe', 'a.zip', 'a.xml', 'a.txt', 'semextensao', 'a.pdf.exe', 'a.', '.pdf2', 'pdf']) assert.match(D.erroDoArquivoDoDocumento({ name: nome, size: 5 }), /^O arquivo ".*" não é de um tipo aceito\. Anexe um PDF, uma imagem \(PNG, JPG, WEBP ou GIF\), um documento do Word \(DOC ou DOCX\) ou uma planilha do Excel \(XLS ou XLSX\)\.$/, nome);
  assert.equal(D.erroDoArquivoDoDocumento({ name: 'a.pdf', size: 0 }), 'O arquivo "a.pdf" está vazio.');
  assert.equal(D.erroDoArquivoDoDocumento({ name: 'a.pdf', size: 20 * MB }), ''); assert.equal(D.erroDoArquivoDoDocumento({ name: 'a.pdf', size: 20 * MB + 1 }), 'O arquivo tem mais de 20 MB. Reduza o arquivo.');
  assert.equal(D.erroDoArquivoDoDocumento({ name: 'x'.repeat(196) + '.pdf', size: 5 }), ''); assert.equal(D.erroDoArquivoDoDocumento({ name: 'x'.repeat(197) + '.pdf', size: 5 }), 'O nome do arquivo aceita até 200 letras.');
  assert.equal(D.LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB, 20);
});
t('ACEITA_DO_DOCUMENTO: a lista que o seletor de arquivo aceita é a das extensões permitidas', () => {
  assert.deepEqual(D.EXTENSOES_DO_DOCUMENTO, ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'doc', 'docx', 'xls', 'xlsx']);
  assert.equal(D.ACEITA_DO_DOCUMENTO, '.pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.xls,.xlsx');
});
t('caminhoDoArquivoDoDocumento: na pasta DESTA ata, com a hora no nome e o nome seguro (sem acento nem símbolo)', () => {
  assert.equal(D.caminhoDoArquivoDoDocumento('L1', 'I1', 'Ata Final (v2).pdf', 1700000000000), 'licitacoes/L1/instrumentos/I1/documentos/1700000000000_Ata_Final_v2.pdf');
  assert.equal(D.caminhoDoArquivoDoDocumento('L1', 'I1', 'Ofício nº 12.PDF', 5), 'licitacoes/L1/instrumentos/I1/documentos/5_Oficio_n_12.pdf');
  assert.notEqual(D.caminhoDoArquivoDoDocumento('L1', 'I1', 'a.pdf', 1), D.caminhoDoArquivoDoDocumento('L1', 'I1', 'a.pdf', 2), 'dois arquivos de mesmo nome nunca se pisam');
  assert.notEqual(D.caminhoDoArquivoDoDocumento('L1', 'I1', 'a.pdf', 1), D.caminhoDoArquivoDoDocumento('L1', 'I2', 'a.pdf', 1), 'a pasta é a da ata');
});
t('tituloSugeridoDoArquivo: o nome do arquivo sem a extensão, com espaço no lugar do traço baixo, até 120 letras', () => {
  assert.equal(D.tituloSugeridoDoArquivo('Ata_Final__v2.pdf'), 'Ata Final v2'); assert.equal(D.tituloSugeridoDoArquivo('Ofício  nº 12.PDF'), 'Ofício nº 12');
  assert.equal(D.tituloSugeridoDoArquivo('semextensao'), 'semextensao'); assert.equal(D.tituloSugeridoDoArquivo('.pdf'), '');
  assert.equal(D.tituloSugeridoDoArquivo('x'.repeat(300) + '.pdf').length, 120);
});

// ── o que vai ao banco ──
t('payloadDoDocumento: o documento NOVO leva tudo (e o arquivo já enviado), com a ligação em par e a marca decidida pelo tipo', () => {
  const p = D.payloadDoDocumento(fD({ tipo: 'nota_empenho', titulo: '  NE 123 ', observacao: ' x ', ligacao: 'empenho:E1' }), { original: null, veValores: true, instrumentoId: 'I1', arquivo: ENVIADO });
  assert.deepEqual(p, { instrumento_id: 'I1', tipo: 'nota_empenho', titulo: 'NE 123', observacao: 'x', mostra_valores: true, ligacao_tipo: 'empenho', ligacao_id: 'E1', arquivo: ENVIADO.valor, arquivo_nome: ENVIADO.nome });
  const sem = D.payloadDoDocumento(fD(), { original: null, veValores: true, instrumentoId: 'I1', arquivo: ENVIADO });
  assert.equal(sem.ligacao_tipo, ''); assert.equal(sem.ligacao_id, ''); assert.equal(sem.mostra_valores, false);
  assert.equal(D.payloadDoDocumento(fD({ mostra_valores: true }), { original: null, veValores: true, instrumentoId: 'I1', arquivo: ENVIADO }).mostra_valores, true);
  assert.equal(D.payloadDoDocumento(fD({ mostra_valores: true }), { original: null, veValores: false, instrumentoId: 'I1', arquivo: ENVIADO }).mostra_valores, false, 'quem não vê valores nunca manda a marca ligada');
  assert.equal('arquivo' in D.payloadDoDocumento(fD(), { original: null, veValores: true, instrumentoId: 'I1' }), false, 'sem arquivo enviado, a chave nem vai (o banco recusa: LD024)');
});
t('payloadDoDocumento: a CORREÇÃO leva só o que mudou, e o arquivo nunca', () => {
  const original = doc({ tipo: 'oficio', titulo: 'Ofício 12', observacao: null, mostra_valores: false });
  const base = D.formDoDocumento(original);
  const p = (extra, veValores = true) => D.payloadDoDocumento({ ...base, ...extra }, { original, veValores, instrumentoId: 'I1', arquivo: ENVIADO });
  assert.deepEqual(p({}), {}, 'nada mudou: nada vai');
  assert.deepEqual(p({ titulo: '  Ofício 13 ' }), { titulo: 'Ofício 13' }); assert.deepEqual(p({ titulo: ' Ofício 12  ' }), {}, 'só espaço nas pontas não é mudança');
  assert.deepEqual(p({ observacao: 'x' }), { observacao: 'x' }); assert.deepEqual(p({ tipo: 'outro' }), { tipo: 'outro' });
  assert.deepEqual(p({ tipo: 'ata_contrato' }), { tipo: 'ata_contrato', mostra_valores: true }, 'o tipo que traz valor liga a marca junto');
  assert.deepEqual(p({ mostra_valores: true }), { mostra_valores: true }); assert.deepEqual(p({ mostra_valores: true }, false), {}, 'quem não vê valores nunca liga a marca');
  assert.deepEqual(p({ tipo: 'outro' }, false), { tipo: 'outro' });
  assert.deepEqual(p({ ligacao: 'nota:N1' }), { ligacao_tipo: 'nota', ligacao_id: 'N1' });
  const comLigacao = doc({ empenho_id: 'E1' });
  const q = extra => D.payloadDoDocumento({ ...D.formDoDocumento(comLigacao), ...extra }, { original: comLigacao, veValores: true, instrumentoId: 'I1' });
  assert.deepEqual(q({ ligacao: '' }), { ligacao_tipo: '', ligacao_id: '' }, 'tirar a ligação manda os dois vazios'); assert.deepEqual(q({}), {});
  assert.deepEqual(q({ ligacao: 'entrega:g1' }), { ligacao_tipo: 'entrega', ligacao_id: 'g1' });
  for (const chave of ['arquivo', 'arquivo_nome', 'instrumento_id']) assert.equal(chave in p({ titulo: 'novo' }), false, `a correção nunca manda ${chave}`);
  const ata = doc({ tipo: 'ata_contrato', mostra_valores: true });
  assert.deepEqual(D.payloadDoDocumento({ ...D.formDoDocumento(ata), tipo: 'oficio' }, { original: ata, veValores: true, instrumentoId: 'I1' }), { tipo: 'oficio' }, 'mudar para um tipo sem valor não desliga a marca sozinho: a pessoa decide');
});

// ── cancelar e ler de novo ──
t('erroDoMotivoDoCancelamentoDoDocumento (LD040): 5 letras ou mais, sem contar os espaços das pontas', () => {
  const msg = 'Diga o motivo do cancelamento (5 letras ou mais).';
  assert.equal(D.erroDoMotivoDoCancelamentoDoDocumento(''), msg); assert.equal(D.erroDoMotivoDoCancelamentoDoDocumento('abcd'), msg); assert.equal(D.erroDoMotivoDoCancelamentoDoDocumento(' abcd '), msg);
  assert.equal(D.erroDoMotivoDoCancelamentoDoDocumento('abcde'), ''); assert.equal(D.erroDoMotivoDoCancelamentoDoDocumento('  anexado errado '), '');
});
t('motivoQueNaoCancelaODocumento (LD041): o cancelado não se cancela de novo; o ativo sim', () => {
  assert.equal(D.motivoQueNaoCancelaODocumento({ situacao: 'cancelado' }), 'Este documento já está cancelado.'); assert.equal(D.motivoQueNaoCancelaODocumento({ situacao: 'ativo' }), '');
});
t('modoDeReleituraDoDocumento: a tela estava velha (atualiza sem fechar), o documento mudou (fecha e lê) ou o erro é do que foi digitado (nada)', () => {
  for (const c of ['LD021', 'LD022']) { assert.equal(D.modoDeReleituraDoDocumento(c, true), 'atualizar', c); assert.equal(D.modoDeReleituraDoDocumento(c, false), 'atualizar', c + ' (mesmo sem o aviso de reler)'); }
  for (const c of ['LD001', 'LD002', 'LD003', 'LD004']) assert.equal(D.modoDeReleituraDoDocumento(c, true), 'fechar', c);
  for (const c of ['LD010', 'LD011', 'LD012', 'LD013', 'LD014', 'LD020', 'LD023', 'LD024', 'LD026', 'LD031', 'LD040', 'LD041', 'LD050', 'LD051']) assert.equal(D.modoDeReleituraDoDocumento(c, false), '', c);
  assert.equal(D.modoDeReleituraDoDocumento(undefined, false), ''); assert.equal(D.modoDeReleituraDoDocumento(undefined, true), 'fechar'); assert.equal(D.modoDeReleituraDoDocumento('LD999', true), 'fechar');
});
t('textoDaEntradaDoDocumento: o texto que o banco escreveu vale; sem ele, a frase de reserva de cada ação', () => {
  assert.equal(D.textoDaEntradaDoDocumento({ em: '', por: 'X', acao: 'anexado', texto: 'anexou o documento, ligado ao empenho 1' }), 'anexou o documento, ligado ao empenho 1');
  assert.equal(D.textoDaEntradaDoDocumento({ em: '', por: 'X', acao: 'anexado' }), 'anexou o documento');
  assert.equal(D.textoDaEntradaDoDocumento({ em: '', por: 'X', acao: 'cancelado', motivo: 'arquivo errado' }), 'cancelou o documento (arquivo errado)');
  assert.equal(D.textoDaEntradaDoDocumento({ em: '', por: 'X', acao: 'cancelado' }), 'cancelou o documento (sem motivo informado)');
  assert.equal(D.textoDaEntradaDoDocumento({ em: '', por: 'X', acao: 'editado', campos: ['título', 'observação'] }), 'editou o documento: título, observação');
  assert.equal(D.textoDaEntradaDoDocumento({ em: '', por: 'X', acao: 'editado' }), 'editou o documento: dados');
});

// ── a tela e o banco concordam ──
t('os códigos de erro que a tela conhece existem no SQL da L4c e o banco manda reler os mesmos que a tela atualiza ou fecha', () => {
  const sql = fs.readFileSync(SQL, 'utf8');
  for (const c of ['LD000', 'LD001', 'LD002', 'LD003', 'LD004', 'LD010', 'LD011', 'LD012', 'LD013', 'LD014', 'LD020', 'LD021', 'LD022', 'LD023', 'LD024', 'LD026', 'LD031', 'LD040', 'LD041', 'LD050', 'LD051']) {
    assert.ok(sql.includes(`'${c}|`) || sql.includes(`'${c}'`), `o SQL não tem o código ${c}`);
  }
  assert.ok(sql.includes("in ('LD001', 'LD002', 'LD003', 'LD004', 'LD021', 'LD022')"), 'a lista de códigos que mandam reler ao gravar mudou no SQL: reveja modoDeReleituraDoDocumento');
  assert.ok(sql.includes("in ('LD002', 'LD003')"), 'a lista de códigos que mandam reler ao cancelar mudou no SQL');
});
t('os tipos da tela são os do SQL (a lista de sete, os quatro que sempre trazem valor, a pasta da ata)', () => {
  const sql = fs.readFileSync(SQL, 'utf8');
  assert.ok(sql.includes("check (tipo in ('ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia', 'oficio', 'comprovante_entrega', 'outro'))"), 'a lista de tipos mudou no SQL');
  assert.ok(sql.includes("check (tipo not in ('ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia') or mostra_valores)"), 'a lista dos tipos que sempre trazem valor mudou no SQL');
  for (const x of D.TIPOS_DE_DOCUMENTO) assert.ok(sql.includes(`'${x.id}'`), `o SQL não conhece o tipo ${x.id}`);
  assert.deepEqual(D.TIPOS_DE_DOCUMENTO.filter(x => x.sempreComValor).map(x => x.id), ['ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia']);
  assert.ok(sql.includes("'/instrumentos/' || v_ins.id || '/documentos/'"), 'a pasta do documento mudou no SQL: reveja caminhoDoArquivoDoDocumento');
  assert.ok(D.caminhoDoArquivoDoDocumento('L', 'I', 'a.pdf', 1).startsWith('licitacoes/L/instrumentos/I/documentos/'));
});
t('os limites da tela são os do SQL (título 120, observação 2000, nome do arquivo 200, motivo de 5 letras)', () => {
  const sql = fs.readFileSync(SQL, 'utf8');
  assert.match(sql, /length\(v_novo\.titulo\) > 120/); assert.match(sql, /length\(coalesce\(v_novo\.observacao, ''\)\) > 2000/); assert.match(sql, /length\(v_nome\) > 200/); assert.match(sql, /length\(v_motivo\) < 5/);
});

console.log(`${ok} conferências passaram` + (process.exitCode ? ', COM FALHAS' : ''));
