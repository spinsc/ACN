// Prova as regras puras do quadro de fretes da Logística (src/FretesQuadro.ts, pedido do usuário em 02/12/2026) sem abrir o sistema nem o banco: a coluna de cada frete, para onde o cartão pode ir
// (soltar nunca grava: só diz que janela abrir), os selos que dizem o que falta (vermelho = pede ação), os filtros, a busca, a ordem de cada coluna, os números do topo e o texto do pedido de cotação.
// Rodar: node teste_fretes_quadro_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_FRETES: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_fretes_quadro.mjs` prova que este teste pega cada defeito (a cópia com defeito fica fora de src/)
const Q = await import(pathToFileURL(process.env.MODULO_FRETES || (RAIZ + '/FretesQuadro.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const fonte = (arq) => fs.readFileSync(`${RAIZ}/${arq}`, 'utf8');

const HOJE = '2026-12-02';
const frete = (extra = {}) => ({ id: 'f1', direcao: 'outbound', status: 'Cotação', descricao: 'OP A1800.2612 — Cliente X', data_prevista: '2026-12-20', criado_em: '2026-12-01T12:00:00-03:00',
  quantidade_volumes: 2, peso_total: 30, medida_altura: 50, medida_largura: 60, medida_comprimento: 80, ...extra });
const ctx = (extra = {}) => ({ hoje: HOJE, cotacoes: new Map(), aprovacoes: new Map(), euAprovo: () => false, semEntrega: () => null, ...extra });
const chaves = (f, c = ctx()) => Q.selosDoFrete(f, c).map(s => s.chave);
const selo = (f, chave, c = ctx()) => Q.selosDoFrete(f, c).find(s => s.chave === chave);

// ── a coluna ──
t('cada status do banco cai na sua coluna', () => {
  for (const [id, status] of Object.entries(Q.STATUS_DO_BANCO)) assert.equal(Q.situacaoDoFrete({ status }), id, status);
});
t('status estranho ou vazio cai em cotação (o frete nunca some)', () => {
  for (const s of ['', null, undefined, 'Coisa nova', 'cotação']) assert.equal(Q.situacaoDoFrete({ status: s }), 'cotacao', String(s));
});
t('as quatro colunas do quadro são as etapas, na ordem', () => assert.deepEqual(Q.COLUNAS_DOS_FRETES.map(c => c.id), ['cotacao', 'aprovacao', 'transito', 'entregue']));
t('cancelado tem coluna própria, só para o filtro', () => assert.equal(Q.COLUNA_DOS_CANCELADOS.id, 'cancelado'));
t('só o que não terminou está em aberto', () => {
  assert.equal(Q.estaEmAberto({ status: 'Cotação' }), true); assert.equal(Q.estaEmAberto({ status: 'Em Trânsito' }), true);
  assert.equal(Q.estaEmAberto({ status: 'Entregue' }), false); assert.equal(Q.estaEmAberto({ status: 'Cancelado' }), false);
});
t('saída é outbound, entrada é inbound', () => { assert.equal(Q.ehDeSaida({ direcao: 'outbound' }), true); assert.equal(Q.ehDeSaida({ direcao: 'inbound' }), false); });

// ── datas ──
t('o dia de uma coluna date é lido do texto, sem andar com o fuso', () => { assert.equal(Q.diaDe('2026-09-30'), '2026-09-30'); assert.equal(Q.dataBR('2026-09-30'), '30/09/2026'); });
t('dataBR de vazio e de lixo é traço', () => { assert.equal(Q.dataBR(null), '—'); assert.equal(Q.dataBR('abc'), '—'); });
t('dias entre dois dias (positivo = o segundo é depois)', () => { assert.equal(Q.diasEntre('2026-12-01', '2026-12-03'), 2); assert.equal(Q.diasEntre('2026-12-03', '2026-12-01'), -2); assert.equal(Q.diasEntre('2026-12-31', '2027-01-01'), 1); });
t('idade do frete aberto: desde a criação', () => {
  const i = Q.idadeDoFrete(frete({ criado_em: '2026-11-29T12:00:00-03:00' }), HOJE);
  assert.equal(i.dias, 3); assert.equal(i.frase, 'aberto há 3 dias');
});
t('idade de hoje diz "aberto hoje"', () => assert.equal(Q.idadeDoFrete(frete({ criado_em: '2026-12-02T09:00:00-03:00' }), HOJE).frase, 'aberto hoje'));
t('idade em trânsito: desde a coleta', () => assert.equal(Q.idadeDoFrete(frete({ status: 'Em Trânsito', data_coleta: '2026-11-30T12:00:00-03:00' }), HOJE).frase, 'saiu há 2 dias'));
t('idade da entrega: desde o dia entregue', () => assert.equal(Q.idadeDoFrete(frete({ status: 'Entregue', data_entrega: '2026-12-01T12:00:00-03:00' }), HOJE).frase, 'entregue há 1 dia'));
t('idade sem data nenhuma é nula', () => assert.equal(Q.idadeDoFrete({ status: 'Cotação' }, HOJE), null));
t('a idade nunca é negativa', () => assert.equal(Q.idadeDoFrete(frete({ criado_em: '2026-12-09T12:00:00-03:00' }), HOJE).dias, 0));

// ── para onde o cartão vai ──
const passo = (de, para) => Q.passoAte(de, para);
t('cotação → trânsito e cotação → aprovação abrem a janela das cotações', () => {
  for (const para of ['transito', 'aprovacao']) { const p = passo('cotacao', para); assert.equal(p.pode, true); assert.equal(p.abre, 'cotacoes'); }
});
t('aprovação → trânsito e aprovação → cotação abrem a janela da aprovação', () => {
  for (const para of ['transito', 'cotacao']) { const p = passo('aprovacao', para); assert.equal(p.pode, true); assert.equal(p.abre, 'aprovacao'); }
});
t('trânsito → entregue abre a janela do canhoto', () => { const p = passo('transito', 'entregue'); assert.equal(p.pode, true); assert.equal(p.abre, 'canhoto'); });
t('nenhum passo grava ao soltar: todo passo possível só diz que janela abrir', () => {
  const todos = ['cotacao', 'aprovacao', 'transito', 'entregue', 'cancelado'];
  for (const de of todos) for (const para of todos) { const p = passo(de, para); if (p.pode) assert.ok(['cotacoes', 'aprovacao', 'canhoto'].includes(p.abre), `${de}>${para}`); }
});
t('não se pula etapa: cotação → entregue e aprovação → entregue são recusadas, com o porquê', () => {
  for (const de of ['cotacao', 'aprovacao']) { const p = passo(de, 'entregue'); assert.equal(p.pode, false); assert.ok(p.porque.length > 10); }
});
t('em trânsito não volta (a OP já foi liberada): para cotação e aprovação é recusado', () => {
  for (const para of ['cotacao', 'aprovacao']) { const p = passo('transito', para); assert.equal(p.pode, false); assert.match(p.porque, /cancele/i); }
});
t('entregue e cancelado não andam', () => {
  for (const de of ['entregue', 'cancelado']) for (const para of ['cotacao', 'aprovacao', 'transito', 'entregue']) assert.equal(passo(de, para).pode, false, `${de}>${para}`);
});
t('soltar na mesma coluna diz que já está lá', () => { const p = passo('cotacao', 'cotacao'); assert.equal(p.pode, false); assert.match(p.porque, /já está/); });
t('cancelar não é soltar: aponta o menu do cartão (o motivo é obrigatório)', () => { const p = passo('cotacao', 'cancelado'); assert.equal(p.pode, false); assert.match(p.porque, /Cancelar frete/); });
t('a ação principal de cada coluna', () => {
  assert.equal(Q.acaoPrincipalDoFrete('cotacao', false).abre, 'cotacoes');
  assert.equal(Q.acaoPrincipalDoFrete('aprovacao', true).rotulo, 'Aprovar');
  assert.equal(Q.acaoPrincipalDoFrete('aprovacao', false).rotulo, 'Ver aprovação');
  assert.equal(Q.acaoPrincipalDoFrete('transito', false).abre, 'canhoto');
  assert.equal(Q.acaoPrincipalDoFrete('entregue', false).abre, 'ver');
});

// ── embalagem e cotações ──
t('frete com peso, volumes e as três medidas está completo', () => assert.equal(Q.faltaEmbalagem(frete()), false));
t('falta qualquer um dos cinco dados: falta embalagem', () => {
  for (const c of ['quantidade_volumes', 'peso_total', 'medida_altura', 'medida_largura', 'medida_comprimento']) {
    assert.equal(Q.faltaEmbalagem(frete({ [c]: null })), true, c); assert.equal(Q.faltaEmbalagem(frete({ [c]: 0 })), true, c + '=0'); assert.equal(Q.faltaEmbalagem(frete({ [c]: '' })), true, c + '=""');
  }
});
t('sem cotação só vale para frete em cotação com a leitura feita', () => {
  assert.equal(Q.semCotacaoNenhuma(frete(), ctx({ cotacoes: new Map() })), true);
  assert.equal(Q.semCotacaoNenhuma(frete(), ctx({ cotacoes: new Map([['f1', 2]]) })), false);
  assert.equal(Q.semCotacaoNenhuma(frete({ status: 'Em Trânsito' }), ctx()), false);
  assert.equal(Q.semCotacaoNenhuma(frete(), ctx({ cotacoes: null })), false, 'leitura recusada nunca vale como "sem cotação"');
});

// ── selos: cotação ──
t('cotação sem nenhuma cotação diz "Sem cotação" (âmbar)', () => { const s = selo(frete(), 'cotacoes'); assert.equal(s.texto, 'Sem cotação'); assert.equal(s.familia, 'atencao'); });
t('cotação com uma cotação diz "1 cotação"; com três, "3 cotações"', () => {
  assert.equal(selo(frete(), 'cotacoes', ctx({ cotacoes: new Map([['f1', 1]]) })).texto, '1 cotação');
  assert.equal(selo(frete(), 'cotacoes', ctx({ cotacoes: new Map([['f1', 3]]) })).texto, '3 cotações');
});
t('leitura das cotações recusada: "Cotações não conferidas", nunca "Sem cotação"', () => {
  const s = selo(frete(), 'cotacoes', ctx({ cotacoes: null })); assert.equal(s.texto, 'Cotações não conferidas');
});
t('falta peso ou medidas aparece em cotação, não em trânsito', () => {
  assert.ok(chaves(frete({ peso_total: null })).includes('embalagem'));
  assert.ok(!chaves(frete({ peso_total: null, status: 'Em Trânsito' })).includes('embalagem'));
});

// ── selos: prazo ──
t('prazo vencido (cotação, entrega prevista já passou) é VERMELHO e diz há quantos dias', () => {
  const s = selo(frete({ data_prevista: '2026-11-30' }), 'prazo'); assert.equal(s.familia, 'erro'); assert.match(s.texto, /vencido há 2 dias/);
});
t('prazo vencido há 1 dia no singular', () => assert.match(selo(frete({ data_prevista: '2026-12-01' }), 'prazo').texto, /há 1 dia$/));
t('entrega prevista hoje, sem sair: vermelho', () => { const s = selo(frete({ data_prevista: HOJE }), 'prazo'); assert.equal(s.familia, 'erro'); assert.equal(s.texto, 'Entrega prevista hoje'); });
t('entrega em 2 dias (o limite): vermelho; em 3: sem selo de prazo', () => {
  assert.equal(selo(frete({ data_prevista: '2026-12-04' }), 'prazo').familia, 'erro');
  assert.equal(selo(frete({ data_prevista: '2026-12-05' }), 'prazo'), undefined);
});
t('sem data prevista em cotação: âmbar "Sem data prevista"', () => { const s = selo(frete({ data_prevista: null }), 'sem-previsao'); assert.equal(s.familia, 'atencao'); });
t('aprovação também avisa prazo vencido', () => assert.equal(selo(frete({ status: 'Aguardando Aprovação', data_prevista: '2026-11-20' }), 'prazo').familia, 'erro'));
t('em trânsito não usa o selo de prazo (quem avisa é "sem entrega confirmada")', () => assert.equal(selo(frete({ status: 'Em Trânsito', data_prevista: '2026-11-20' }), 'prazo'), undefined));

// ── selos: aprovação ──
const aprov = (extra = {}) => ctx({ aprovacoes: new Map([['f1', { nivel: 2, nome: 'Diretoria', perfis: ['Admin', 'Gerente Geral'] }]]), ...extra });
t('aprovação mostra o nível que espera e quem aprova', () => {
  const s = selo(frete({ status: 'Aguardando Aprovação' }), 'aprovacao', aprov()); assert.equal(s.texto, 'Nível 2 — Diretoria'); assert.match(s.dica, /Admin, Gerente Geral/);
});
t('"Aguardando você" é vermelho e só aparece para o aprovador', () => {
  const f = frete({ status: 'Aguardando Aprovação' });
  assert.equal(selo(f, 'minha-vez', aprov({ euAprovo: () => true })).familia, 'erro');
  assert.equal(selo(f, 'minha-vez', aprov()), undefined);
});
t('leitura da aprovação recusada: "Aprovação não conferida"', () => assert.equal(selo(frete({ status: 'Aguardando Aprovação' }), 'aprovacao', ctx({ aprovacoes: null })).texto, 'Aprovação não conferida'));

// ── selos: trânsito e entregue ──
t('sem entrega confirmada é vermelho e traz o texto que a tela mandou', () => {
  const s = selo(frete({ status: 'Em Trânsito', numero_cte: 'x' }), 'sem-entrega', ctx({ semEntrega: () => ({ texto: 'sem entrega há 6 dias', dica: 'Saiu há 6 dias' }) }));
  assert.equal(s.familia, 'erro'); assert.equal(s.texto, 'sem entrega há 6 dias');
});
t('em trânsito sem CT-e nem rastreio: âmbar; com um deles: sem selo', () => {
  assert.equal(selo(frete({ status: 'Em Trânsito' }), 'sem-rastreio').familia, 'atencao');
  assert.equal(selo(frete({ status: 'Em Trânsito', codigo_rastreio: 'BR1' }), 'sem-rastreio'), undefined);
  assert.equal(selo(frete({ status: 'Em Trânsito', numero_cte: '123' }), 'sem-rastreio'), undefined);
  assert.ok(selo(frete({ status: 'Em Trânsito', numero_cte: '   ' }), 'sem-rastreio'), 'só espaços não conta como CT-e');
});
t('entregue no prazo: verde; depois do previsto: âmbar com os dias', () => {
  assert.equal(selo(frete({ status: 'Entregue', data_prevista: '2026-12-02', data_entrega: '2026-12-02T10:00:00-03:00' }), 'prazo').familia, 'ok');
  assert.equal(selo(frete({ status: 'Entregue', data_prevista: '2026-12-02', data_entrega: '2026-12-01T10:00:00-03:00' }), 'prazo').texto, 'No prazo');
  const a = selo(frete({ status: 'Entregue', data_prevista: '2026-11-29', data_entrega: '2026-12-02T10:00:00-03:00' }), 'prazo'); assert.equal(a.familia, 'atencao'); assert.match(a.texto, /3 dias depois/);
});
t('entregue sem data prevista não ganha selo de prazo', () => assert.equal(selo(frete({ status: 'Entregue', data_prevista: null, data_entrega: '2026-12-02T10:00:00-03:00' }), 'prazo'), undefined));
t('carga agrupada ganha o selo (e a dica traz a observação)', () => {
  const s = selo(frete({ grupo_envio_id: 'g1', grupo_envio_obs: '3 envios para SP' }), 'carga'); assert.equal(s.dica, '3 envios para SP');
});
t('cancelado e entregue não ganham selo de cotação nem de embalagem', () => {
  assert.deepEqual(chaves(frete({ status: 'Cancelado', peso_total: null })), []);
  assert.ok(!chaves(frete({ status: 'Entregue', peso_total: null })).includes('embalagem'));
});

// ── filtros ──
const lista = () => [
  frete({ id: 'a', status: 'Cotação', data_prevista: '2026-11-25' }),                       // prazo vencido (vermelho), sem cotação
  frete({ id: 'b', status: 'Cotação', peso_total: null }),                                    // sem embalagem
  frete({ id: 'c', status: 'Aguardando Aprovação' }),                                         // eu aprovo
  frete({ id: 'd', status: 'Em Trânsito', data_prevista: '2026-12-30' }),                     // sem entrega (a tela diz)
  frete({ id: 'e', status: 'Em Trânsito', data_prevista: '2026-12-30', numero_cte: '1' }),    // normal
  frete({ id: 'f', status: 'Entregue', data_entrega: '2026-12-01T10:00:00-03:00' }),
  frete({ id: 'g', status: 'Cancelado' }),
];
const cx = () => ctx({ cotacoes: new Map([['b', 1]]), aprovacoes: new Map([['c', { nivel: 1, nome: 'Gerência', perfis: ['Gerente'] }]]), euAprovo: (f) => f.id === 'c', semEntrega: (f) => (f.id === 'd' ? { texto: 'sem entrega há 6 dias', dica: 'x' } : null) });
const ids = (filtro, c = cx()) => lista().filter(f => Q.passaNoFiltro(f, filtro, c)).map(f => f.id);
t('"Todos" traz tudo menos os cancelados', () => assert.deepEqual(ids('todos'), ['a', 'b', 'c', 'd', 'e', 'f']));
t('"Cancelados" traz só os cancelados', () => assert.deepEqual(ids('cancelados'), ['g']));
t('"Pedem ação" traz os que têm selo vermelho: prazo vencido, esperando você e sem entrega', () => assert.deepEqual(ids('atencao'), ['a', 'c', 'd']));
t('"Sem cotação" traz só o frete em cotação sem nenhuma', () => assert.deepEqual(ids('sem-cotacao'), ['a']));
t('"Sem peso ou medidas" traz só cotação com embalagem incompleta', () => assert.deepEqual(ids('sem-embalagem'), ['b']));
t('"Sem entrega confirmada" traz só o em trânsito que a tela marcou', () => assert.deepEqual(ids('sem-entrega'), ['d']));
t('"Esperando você" traz só a aprovação em que sou o aprovador', () => assert.deepEqual(ids('para-mim'), ['c']));
t('filtro desconhecido se comporta como "Todos"', () => assert.deepEqual(ids('zzz'), ['a', 'b', 'c', 'd', 'e', 'f']));
t('a lista de filtros válidos casa com a de chips', () => assert.deepEqual(Q.FILTROS_VALIDOS, Q.FILTROS_DO_QUADRO.map(f => f.id)));
t('direção: entrada, saída e as duas', () => {
  const fs_ = [frete({ id: 'i', direcao: 'inbound' }), frete({ id: 'o', direcao: 'outbound' })];
  assert.deepEqual(fs_.filter(f => Q.passaNaDirecao(f, 'inbound')).map(f => f.id), ['i']);
  assert.deepEqual(fs_.filter(f => Q.passaNaDirecao(f, 'outbound')).map(f => f.id), ['o']);
  assert.deepEqual(fs_.filter(f => Q.passaNaDirecao(f, 'todas')).map(f => f.id), ['i', 'o']);
});
t('entregue com mais de 30 dias sai do quadro; "mostrar tudo" traz de volta', () => {
  const velho = frete({ status: 'Entregue', data_entrega: '2026-10-01T10:00:00-03:00' }), novo = frete({ status: 'Entregue', data_entrega: '2026-11-15T10:00:00-03:00' });
  assert.equal(Q.estaNaJanelaDoQuadro(velho, HOJE, false), false); assert.equal(Q.estaNaJanelaDoQuadro(novo, HOJE, false), true);
  assert.equal(Q.estaNaJanelaDoQuadro(velho, HOJE, true), true);
});
t('a janela só vale para o entregue: frete aberto antigo nunca sai do quadro', () => assert.equal(Q.estaNaJanelaDoQuadro(frete({ criado_em: '2025-01-01T12:00:00-03:00' }), HOJE, false), true));
t('entregue exatamente há 30 dias ainda aparece', () => assert.equal(Q.estaNaJanelaDoQuadro(frete({ status: 'Entregue', data_entrega: '2026-11-02T12:00:00-03:00' }), HOJE, false), true));

// ── busca ──
t('a busca acha por descrição, OP, destino, transportadora, CT-e e rastreio, sem acento e em qualquer ordem', () => {
  const f = frete({ vinculo_desc: 'OP A1800.2612', destino: 'São Paulo / SP', transportadora: 'Braspress', numero_cte: '3526081234', codigo_rastreio: 'BR123456789BR' });
  for (const b of ['a1800', 'sao paulo', 'braspress', '3526081234', 'br123456789br', 'paulo cliente', 'X Cliente']) assert.equal(Q.freteCombinaComABusca(f, b), true, b);
  assert.equal(Q.freteCombinaComABusca(f, 'rio de janeiro'), false);
});
t('busca vazia deixa passar tudo', () => { assert.equal(Q.freteCombinaComABusca(frete(), ''), true); assert.equal(Q.freteCombinaComABusca(frete(), '   '), true); });

// ── ordem ──
t('cotação e aprovação: a entrega mais próxima primeiro, sem data por último, empate pelo mais antigo', () => {
  const l = [frete({ id: 'x', data_prevista: null }), frete({ id: 'y', data_prevista: '2026-12-20' }), frete({ id: 'z', data_prevista: '2026-12-05' }), frete({ id: 'w', data_prevista: '2026-12-05', criado_em: '2026-11-01T12:00:00-03:00' })];
  assert.deepEqual(Q.ordenarDaColuna(l, 'cotacao', ctx()).map(f => f.id), ['w', 'z', 'y', 'x']);
});
t('em trânsito: os sem entrega confirmada primeiro', () => {
  const l = [frete({ id: 'n', status: 'Em Trânsito', data_prevista: '2026-12-05' }), frete({ id: 's', status: 'Em Trânsito', data_prevista: '2026-12-25' })];
  assert.deepEqual(Q.ordenarDaColuna(l, 'transito', ctx({ semEntrega: (f) => (f.id === 's' ? { texto: 't', dica: 'd' } : null) })).map(f => f.id), ['s', 'n']);
});
t('entregue: o mais recente primeiro', () => {
  const l = [frete({ id: 'v', status: 'Entregue', data_entrega: '2026-11-10T10:00:00-03:00' }), frete({ id: 'r', status: 'Entregue', data_entrega: '2026-12-01T10:00:00-03:00' })];
  assert.deepEqual(Q.ordenarDaColuna(l, 'entregue', ctx()).map(f => f.id), ['r', 'v']);
});
t('ordenar não muda a lista de entrada', () => { const l = [frete({ id: 'b', data_prevista: '2026-12-25' }), frete({ id: 'a', data_prevista: '2026-12-05' })]; Q.ordenarDaColuna(l, 'cotacao', ctx()); assert.equal(l[0].id, 'b'); });

// ── números do topo ──
t('soma do valor ignora quem não tem valor e devolve nulo se ninguém tem', () => {
  assert.equal(Q.somaDoValor([frete({ valor_frete: 100 }), frete({ valor_frete: '250.5' }), frete({ valor_frete: null })]), 350.5);
  assert.equal(Q.somaDoValor([frete({ valor_frete: null }), frete({ valor_frete: null })]), null);
  assert.equal(Q.somaDoValor([]), null);
});
t('resumo do topo conta cada coluna, os sem cotação, a minha vez e os sem entrega', () => {
  const r = Q.resumoDoQuadro(lista(), cx());
  assert.equal(r.emCotacao, 2); assert.equal(r.semCotacao, 1); assert.equal(r.emAprovacao, 1); assert.equal(r.minhaVez, 1);
  assert.equal(r.emTransito, 2); assert.equal(r.semEntrega, 1); assert.equal(r.entreguesNoMes, 1); assert.equal(r.pedemAcao, 3);
});
t('o resumo não conta cancelado em lugar nenhum', () => { const r = Q.resumoDoQuadro([frete({ status: 'Cancelado' })], ctx()); assert.equal(r.emCotacao + r.emAprovacao + r.emTransito + r.entreguesNoMes + r.pedemAcao, 0); });
t('entregas no prazo: conta só as dos últimos 30 dias que tinham data prevista', () => {
  const l = [
    frete({ status: 'Entregue', data_prevista: '2026-12-02', data_entrega: '2026-12-02T10:00:00-03:00' }),   // no prazo
    frete({ status: 'Entregue', data_prevista: '2026-11-20', data_entrega: '2026-11-25T10:00:00-03:00' }),   // atrasada
    frete({ status: 'Entregue', data_prevista: null, data_entrega: '2026-12-01T10:00:00-03:00' }),         // sem previsão: não entra na conta do prazo
    frete({ status: 'Entregue', data_prevista: '2026-08-01', data_entrega: '2026-08-02T10:00:00-03:00' }),   // antiga
  ];
  const r = Q.resumoDoQuadro(l, ctx()); assert.equal(r.entreguesNoMes, 3); assert.equal(r.entreguesComPrevisao, 2); assert.equal(r.entreguesNoPrazo, 1);
});
t('o resumo avisa quando as cotações não foram lidas', () => assert.equal(Q.resumoDoQuadro([frete()], ctx({ cotacoes: null })).naoConferidas, true));

// ── cotações ──
t('a cotação mais barata só é destacada se há mais de uma e sem empate', () => {
  assert.equal(Q.idDaCotacaoMaisBarata([{ id: 'a', valor: 300 }, { id: 'b', valor: 250 }, { id: 'c', valor: 400 }]), 'b');
  assert.equal(Q.idDaCotacaoMaisBarata([{ id: 'a', valor: 300 }]), null);
  assert.equal(Q.idDaCotacaoMaisBarata([{ id: 'a', valor: 250 }, { id: 'b', valor: 250 }]), null);
  assert.equal(Q.idDaCotacaoMaisBarata([{ id: 'a', valor: null }, { id: 'b', valor: null }]), null, 'quem não vê valores não tem destaque');
  assert.equal(Q.idDaCotacaoMaisBarata([{ id: 'a', valor: 0 }, { id: 'b', valor: 90 }]), null, 'zero não é cotação');
});

// ── o pedido de cotação ──
t('o pedido de cotação leva rota, carga, medidas, nota, documentos e prazo, e só o que existe', () => {
  const txt = Q.textoParaPedirCotacao({ frete: frete({ origem: 'Palhoça / SC', cep_origem: '88135-000', destino: 'Curitiba / PR', cep_destino: '80010-000', cnpj_cpf_pagador: '11.222.333/0001-44', quantidade_volumes: 1, peso_total: 12.5, medida_altura: 40, medida_largura: 50, medida_comprimento: 60 }), valorDaNota: 'R$ 1.500,00', documentoDoCliente: '99.888.777/0001-66' });
  for (const trecho of ['Origem: Palhoça / SC — CEP 88135-000', 'Destino: Curitiba / PR — CEP 80010-000', '1 volume · 12,5 kg', '40 x 50 x 60 cm', 'Valor da nota: R$ 1.500,00', 'destinatário: 99.888.777/0001-66', 'pagador do frete: 11.222.333/0001-44', 'Entrega desejada até: 20/12/2026', 'condição de pagamento']) assert.ok(txt.includes(trecho), trecho + '\n' + txt);
});
t('o pedido de cotação não inventa o que o frete não tem', () => {
  const txt = Q.textoParaPedirCotacao({ frete: { descricao: 'Peças' } });
  for (const nao of ['Origem', 'Destino', 'Carga', 'Medidas', 'Valor da nota', 'CPF/CNPJ', 'Entrega desejada']) assert.ok(!txt.includes(nao), nao + '\n' + txt);
  assert.ok(txt.startsWith('Pedido de cotação de frete — Peças'));
});
t('o documento do cliente da OP vale no lugar do digitado no frete; sem ele, o digitado', () => {
  assert.ok(Q.textoParaPedirCotacao({ frete: frete({ cnpj_cpf_destinatario: '111' }), documentoDoCliente: '222' }).includes('destinatário: 222'));
  assert.ok(Q.textoParaPedirCotacao({ frete: frete({ cnpj_cpf_destinatario: '111' }) }).includes('destinatário: 111'));
});
t('volumes no plural e peso ausente', () => {
  assert.ok(Q.textoParaPedirCotacao({ frete: frete({ quantidade_volumes: 3, peso_total: null }) }).includes('3 volumes · peso não informado'));
});

// ── o módulo é puro e a tela usa a regra daqui ──
t('o módulo não importa tela nem banco (só tipos e a busca)', () => {
  const imports = [...fonte('FretesQuadro.ts').matchAll(/^import (?!type)[^\n]*from '([^']+)'/gm)].map(m => m[1]);
  assert.deepEqual(imports, ['./SearchUtils']);
});
// 11/12/2026 (saída conjunta): acrescentou-se o 'Pronto para Sair'; os textos de antes não mudaram
t('o estado do banco de cada coluna não mudou (o resto do sistema lê estes textos)', () => assert.deepEqual(Q.STATUS_DO_BANCO, { cotacao: 'Cotação', aprovacao: 'Aguardando Aprovação', pronto: 'Pronto para Sair', transito: 'Em Trânsito', entregue: 'Entregue', cancelado: 'Cancelado' }));

// ── saída conjunta (11/12/2026): o frete pronto para sair espera o grupo ──
t('o frete "Pronto para Sair" cai na coluna própria e ainda está em aberto', () => {
  assert.equal(Q.situacaoDoFrete({ status: 'Pronto para Sair' }), 'pronto');
  assert.equal(Q.estaEmAberto({ status: 'Pronto para Sair' }), true);
});
t('a coluna só aparece quando algum frete está nela, entre aprovação e trânsito', () => {
  assert.deepEqual(Q.colunasDoQuadro(false).map(c => c.id), ['cotacao', 'aprovacao', 'transito', 'entregue']);
  assert.deepEqual(Q.colunasDoQuadro(true).map(c => c.id), ['cotacao', 'aprovacao', 'pronto', 'transito', 'entregue']);
});
t('do pronto só se vai ao trânsito (registrar a saída); voltar pede cancelar', () => {
  assert.deepEqual(Q.passoAte('pronto', 'transito').pode && Q.passoAte('pronto', 'transito').abre, 'saida');
  assert.equal(Q.passoAte('pronto', 'cotacao').pode, false);
  assert.equal(Q.passoAte('pronto', 'entregue').pode, false);
  assert.equal(Q.passoAte('cotacao', 'pronto').pode, true);
  assert.equal(Q.passoAte('aprovacao', 'pronto').pode, true);
  assert.equal(Q.acaoPrincipalDoFrete('pronto', false).abre, 'saida');
});
t('o selo da saída conjunta vem da tela (contexto) e o prazo vale também no pronto', () => {
  const sc = { chave: 'saida', texto: 'Grupo SC-00001 pronto: registre a saída', familia: 'erro', dica: '' };
  const c = ctx({ saidaConjunta: () => sc });
  assert.ok(chaves(frete({ status: 'Pronto para Sair' }), c).includes('saida'));
  assert.ok(chaves(frete({ status: 'Cotação' }), c).includes('saida'));
  assert.ok(!chaves(frete({ status: 'Em Trânsito', data_coleta: '2026-12-02T10:00:00-03:00' }), c).includes('saida'), 'o frete que já saiu não leva o selo');
  assert.equal(Q.pedeAtencao(frete({ status: 'Pronto para Sair' }), c), true, 'grupo pronto pede ação (vermelho)');
  assert.ok(chaves(frete({ status: 'Pronto para Sair', data_prevista: '2026-11-30' })).includes('prazo'), 'prazo vencido também no pronto');
  assert.deepEqual(chaves(frete({ status: 'Pronto para Sair' })).includes('saida'), false, 'sem o contexto, sem o selo');
});

console.log(ok + ' conferências passaram' + (process.exitCode ? ' (com falhas acima)' : ''));
