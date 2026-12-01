// Prova que o teste das regras das notas fiscais (`teste_contratos_notas_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/ContratosNotas.ts e confere que o
// teste FALHA em cada um. A cópia fica em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado.
// Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_contratos_notas.mjs   (não precisa de servidor nem de navegador; um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/ContratosNotas.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  // ── nome e chave da nota ──
  ['na', 'o nome da nota perde a palavra "série"', '(série ${n.serie})', '(${n.serie})'],
  ['nb', 'a chave da nota deixa de tirar os zeros à esquerda', "return x.replace(/^0+/, '') || '0';", 'return x;'],
  ['nc', 'a chave do número zero vira vazia', "x.replace(/^0+/, '') || '0'", "x.replace(/^0+/, '')"],
  ['nd', 'a chave com letra passa a diferenciar maiúscula de minúscula', 'return x.toLowerCase();', 'return x;'],
  ['ne', 'a chave deixa de aparar os espaços das pontas', 'const x = t(texto).trim();', 'const x = t(texto);'],
  // ── a ordem e as contas por empenho ──
  ['nf', 'as notas passam a vir da emissão mais velha para a mais nova', '(a.data_emissao < b.data_emissao ? 1 : a.data_emissao > b.data_emissao ? -1 : 0)', '(a.data_emissao < b.data_emissao ? -1 : a.data_emissao > b.data_emissao ? 1 : 0)'],
  ['ng', 'no mesmo dia, a nota lançada primeiro passa a vir antes', '(a.criado_em < b.criado_em ? 1 : a.criado_em > b.criado_em ? -1 : 0)', '(a.criado_em < b.criado_em ? -1 : a.criado_em > b.criado_em ? 1 : 0)'],
  ['nh', 'ordenar as notas passa a embaralhar a lista de origem', 'export const ordenarNotas = (lista: Nota[]): Nota[] => [...lista].sort(', 'export const ordenarNotas = (lista: Nota[]): Nota[] => lista.sort('],
  ['ni', 'a conta de notas por empenho passa a contar também a cancelada', "for (const n of lista) if (n.situacao === 'ativa') m.set(", 'for (const n of lista) m.set('],
  ['nj', 'as notas de um empenho passam a ser as de todos os empenhos', 'lista.filter(n => n.empenho_id === empenhoId)', 'lista'],
  // ── a situação do pagamento ──
  ['nk', 'a nota cancelada que tinha pagamento passa a valer como paga', "  if (n.situacao === 'cancelada') return 'cancelada';\n  if (n.pago_em) return 'paga';", "  if (n.pago_em) return 'paga';\n  if (n.situacao === 'cancelada') return 'cancelada';"],
  ['nl', 'o próprio dia do pagamento previsto já conta como atraso', "n.pagamento_previsto_em < hoje) return 'atrasada'", "n.pagamento_previsto_em <= hoje) return 'atrasada'"],
  ['nm', 'a nota paga com o previsto vencido continua atrasada', "if (n.pago_em) return 'paga';", "if (n.pago_em && !n.pagamento_previsto_em) return 'paga';"],
  ['nn', 'o previsto que é um dia inexistente passa a contar como atraso', 'n.pagamento_previsto_em && diaExiste(n.pagamento_previsto_em) && n.pagamento_previsto_em < hoje', 'n.pagamento_previsto_em && n.pagamento_previsto_em < hoje'],
  ['no', 'os dias de atraso saem com um dia a mais', '? (diasEntre(n.pagamento_previsto_em, hoje) as number) : 0;', '? (diasEntre(n.pagamento_previsto_em, hoje) as number) + 1 : 0;'],
  ['np', 'o selo "Paga" deixa de ser verde', "selo: 'Paga', familia: 'ok'", "selo: 'Paga', familia: 'info'"],
  ['nq', 'o selo "Atrasada" deixa de ser vermelho', "selo: 'Atrasada', familia: 'erro'", "selo: 'Atrasada', familia: 'atencao'"],
  ['nr', 'o "Vence hoje" some (vira "A receber")', "if (d === 0) return { selo: 'Vence hoje', familia: 'atencao',", "if (d === 0) return { selo: 'A receber', familia: 'info',"],
  ['ns', 'a frase "depois do previsto" aparece também quando pagou antes do prazo', 'depois !== null && depois > 0 ?', 'depois !== null ?'],
  ['nt', 'a frase escreve "1 dias depois do previsto"', "${depois} ${depois === 1 ? 'dia' : 'dias'} depois do previsto", '${depois} dias depois do previsto'],
  ['nu', 'a nota atrasada há um dia deixa de dizer "venceu ontem"', 'd === 1 ? `venceu ontem (${dataBR(n.pagamento_previsto_em)})` :', 'false ? `venceu ontem (${dataBR(n.pagamento_previsto_em)})` :'],
  ['nv', 'a nota que vence amanhã deixa de dizer "amanhã"', "${d === 1 ? 'amanhã' : `em ${d} dias`}", 'em ${d} dias'],
  ['nw', 'a nota sem data prevista deixa de dizer "sem data prevista"', "detalhe: 'sem data prevista' }", "detalhe: '' }"],
  // ── os totais ──
  ['nx', 'a nota cancelada passa a entrar nas somas', "if (n.situacao === 'cancelada') { r.canceladas++; continue; }", "if (n.situacao === 'cancelada') { r.canceladas++; }"],
  ['ny', 'a nota paga sem valor recebido deixa de valer o valor da nota', 'const pago = centavos(n.valor_pago) ?? total;', 'const pago = centavos(n.valor_pago);'],
  ['nz', 'as somas deixam de arredondar os centavos (erro de ponto flutuante)', 'Math.round(Number(v) * 100));', 'Number(v) * 100);'],
  ['oa', 'a nota paga passa a contar também como "a receber"', '      if (pago !== null) rec += pago;\n      continue;', '      if (pago !== null) rec += pago;'],
  ['oc', 'a próxima a vencer passa a ser a de previsão mais distante', 'n.pagamento_previsto_em < r.proxima.dia', 'n.pagamento_previsto_em > r.proxima.dia'],
  ['od', 'a nota atrasada passa a disputar o lugar de "próxima a vencer"', "    if (s === 'atrasada') { r.atrasadas++; if (total !== null) atr += total; }\n    else if (n.pagamento_previsto_em", "    if (s === 'atrasada') { r.atrasadas++; if (total !== null) atr += total; }\n    if (n.pagamento_previsto_em"],
  ['oe', 'a nota sem valor deixa de ser contada em "sem valor"', 'if (total === null) r.semValor++; else fat += total;', 'if (total !== null) fat += total;'],
  ['of', 'o resumo perde o plural de "atrasadas"', "(${r.atrasadas} ${r.atrasadas === 1 ? 'atrasada' : 'atrasadas'})", '(${r.atrasadas} atrasada)'],
  ['og', 'o resumo só diz "Nenhuma nota ativa" quando nunca houve nota (a cancelada conta)', "if (r.ativas <= 0) return 'Nenhuma nota ativa';", "if (r.ativas + r.canceladas <= 0) return 'Nenhuma nota ativa';"],
  ['oh', 'o resumo perde o plural de "pagas"', "${r.pagas} ${r.pagas === 1 ? 'paga' : 'pagas'}", '${r.pagas} paga'],
  // ── os filtros e a busca ──
  ['oi', '"Mostrar ativas" passa a deixar entrar as canceladas', "(mostrar === 'ativas' ? n.situacao !== 'ativa' : n.situacao !== 'cancelada')", "(mostrar === 'ativas' ? false : n.situacao !== 'cancelada')"],
  ['oj', 'o filtro "A receber" deixa de incluir as atrasadas', "pagamento === 'a_receber' ? s === 'a_receber' || s === 'atrasada'", "pagamento === 'a_receber' ? s === 'a_receber'"],
  ['ok', 'o filtro "Pagas" passa a incluir a cancelada', "s === 'atrasada' : s === 'paga';", "s === 'atrasada' : s === 'paga' || s === 'cancelada';"],
  ['ol', 'a busca deixa de ignorar acento', 'const termos = semAcento(busca).split(', "const termos = String(busca ?? '').toLowerCase().split("],
  ['om', 'a busca passa a aceitar a nota que tem QUALQUER das palavras', 'return termos.every(x => texto.includes(x));', 'return termos.some(x => texto.includes(x));'],
  ['on', 'a busca deixa de olhar o nome dos arquivos', 'n.observacao, n.pdf_nome, n.xml_nome].filter(Boolean)', 'n.observacao].filter(Boolean)'],
  ['oo', 'a busca deixa de olhar o número do empenho', 'semAcento([n.numero, n.serie, n.empresa, e?.numero_ne,', 'semAcento([n.numero, n.serie, n.empresa,'],
  ['op', 'a busca deixa de olhar a entrega', "g ? `entrega ${g.numero}` : ''", "''"],
  ['oq', 'a busca em branco deixa de mostrar todas as notas', 'if (!termos.length) return true;', 'if (!termos.length) return false;'],
  // ── o formulário ──
  ['or', 'a nota nova nasce sem o dia da emissão', "data_emissao: hoje, valor_total: ''", "data_emissao: '', valor_total: ''"],
  ['os', 'a nota nova nasce sem a empresa da ata', "empresa: instrumento.empresa, numero: ''", "empresa: '', numero: ''"],
  ['ot', 'o único empenho ativo deixa de vir escolhido', "(ativos.length === 1 ? ativos[0].id : '')", "''"],
  ['ou', 'o empenho cancelado passa a poder vir escolhido pelo botão', 'const escolhido = ativos.find(e => e.id === empenhoInicial)?.id', 'const escolhido = empenhos.find(e => e.id === empenhoInicial)?.id'],
  ['ov', 'o mesmo dinheiro escrito de outro jeito passa a contar como mudança', 'return x.valor !== undefined && y.valor !== undefined && x.valor === y.valor;', 'return a.trim() === b.trim();'],
  ['ow', 'o valor vazio e o zero passam a contar como o mesmo', 'if (x.vazio && y.vazio) return true;', 'if (x.vazio && y.vazio) return true;\n  if (x.vazio !== y.vazio) return true;'],
  // ── a nota repetida ──
  ['ox', 'a nota cancelada passa a segurar o número', "n.situacao === 'ativa' && n.id !== idAtual", 'n.id !== idAtual'],
  ['oy', 'a nota de outra empresa passa a contar como repetida', 'n.empresa === f.empresa && chaveDaNota(n.serie)', 'chaveDaNota(n.serie)'],
  ['oz', 'a série deixa de contar para saber se a nota se repete', 'chaveDaNota(n.serie) === chaveDaNota(f.serie) && ', ''],
  ['pa', 'o número com zeros à esquerda deixa de ser o mesmo número', 'chaveDaNota(n.numero) === numero', 'n.numero === f.numero'],
  ['pb', 'a nota que está sendo corrigida passa a se repetir contra ela mesma', 'n.id !== idAtual && ', ''],
  // ── a recusa da nota nova ──
  ['pc', 'a nota sem empenho passa a valer', "if (!f.empenho_id) return 'Escolha o empenho a que a nota pertence.';", ''],
  ['pd', 'o empenho cancelado passa a receber nota nova', "if (empenhoDaNota.situacao !== 'ativo') return", 'if (false) return'],
  ['pe', 'o número de 21 letras passa', 'if (numero.length > 20) return', 'if (numero.length > 21) return'],
  ['pf', 'a série de 11 letras passa', 'if (f.serie.trim().length > 10) return', 'if (f.serie.trim().length > 11) return'],
  ['pg', 'a empresa que não é ACN nem Detech passa', "if (f.empresa !== 'ACN' && f.empresa !== 'Detech') return", 'if (false) return'],
  ['ph', 'a nota sem o dia da emissão passa', "if (!emissao) return 'O dia da emissão da nota é obrigatório.';", ''],
  ['pi', 'o dia da emissão que não existe passa', "if (!diaExiste(emissao)) return 'O dia da emissão não é uma data válida.';", ''],
  ['pj', 'a emissão de hoje passa a ser recusada como futura', "if (emissao > ctx.hoje || emissao < '2000-01-01') return", "if (emissao >= ctx.hoje || emissao < '2000-01-01') return"],
  ['pk', 'a emissão antes de 2000 passa', "emissao < '2000-01-01') return", "emissao < '1900-01-01') return"],
  ['pl', 'o pagamento previsto antes da emissão passa', 'if (previsto < emissao) return', "if (previsto < '1900-01-01') return"],
  ['pm', 'o pagamento previsto no mesmo dia da emissão passa a ser recusado', 'if (previsto < emissao) return', 'if (previsto <= emissao) return'],
  ['pn', 'o pagamento previsto a mais de 3 anos passa', 'if (limite && previsto > limite) return', 'if (false) return'],
  ['po', 'o limite do pagamento previsto vira 2 anos', 'somarMeses(emissao, 36)', 'somarMeses(emissao, 24)'],
  ['pp', 'o dia do pagamento antes da emissão passa', 'if (pago < emissao) return', 'if (false) return'],
  ['pq', 'o dia do pagamento no futuro passa', 'if (pago > ctx.hoje) return', 'if (false) return'],
  ['pr', 'o pagamento de hoje passa a ser recusado como futuro', 'if (pago > ctx.hoje) return', 'if (pago >= ctx.hoje) return'],
  ['ps', 'o dia do pagamento que não existe passa', "if (!diaExiste(pago)) return 'O dia do pagamento não é uma data válida.';", ''],
  ['pt', 'a observação de 2001 letras passa', 'f.observacao.trim().length > 2000', 'f.observacao.trim().length > 2001'],
  ['pu', 'a entrega de outro empenho passa', "if (!g) return 'Escolha uma entrega deste mesmo empenho", "if (false) return 'Escolha uma entrega deste mesmo empenho"],
  ['pv', 'a entrega cancelada passa na nota nova', "if (g.situacao !== 'ativa' && mudou('entrega_id', f, antes)) return", 'if (false) return'],
  ['pw', 'a entrega que a nota já cobria e foi cancelada depois passa a travar a correção', "if (g.situacao !== 'ativa' && mudou('entrega_id', f, antes)) return", "if (g.situacao !== 'ativa') return"],
  ['px', 'a nota sem o valor passa a valer', "if (mudou('valor_total', f, antes) && total.vazio) return 'Diga o valor da nota.';", ''],
  ['py', 'a nota antiga sem valor passa a travar qualquer correção', "if (mudou('valor_total', f, antes) && total.vazio)", 'if (total.vazio)'],
  ['pz', 'o valor da nota igual a zero passa', 'if (total.valor !== undefined && total.valor <= 0) return', 'if (total.valor !== undefined && total.valor < 0) return'],
  ['qa', 'o valor da nota que não é número passa', 'if (total.invalido) return', 'if (false) return'],
  ['qb', 'o valor recebido que não é número passa', 'if (pagoV.invalido) return', 'if (false) return'],
  ['qc', 'o valor da nota com 3 casas passa', 'Math.round(total.valor * 100) / 100 !== total.valor', 'false'],
  ['qd', 'o valor recebido com 3 casas passa', 'Math.round(pagoV.valor * 100) / 100 !== pagoV.valor', 'false'],
  ['qe', 'o valor recebido sem o dia do pagamento passa', "if (!pago && pagoV.valor !== undefined && mudou('valor_pago', f, antes)) return", 'if (false) return'],
  ['qf', 'o dinheiro passa a ser conferido também para quem não vê valores', '  if (ctx.veValores) {\n    const total = lerValorDigitado(f.valor_total)', '  if (true) {\n    const total = lerValorDigitado(f.valor_total)'],
  ['qg', 'mexer só no número deixa de conferir se a nota se repete', "mudou('numero', f, antes)", 'false'],
  ['rt', 'mexer só na empresa deixa de conferir se a nota se repete', "mudou('empresa', f, antes)", 'false'],
  ['ru', 'mexer só na série deixa de conferir se a nota se repete', "mudou('serie', f, antes)", 'false'],
  ['qh', 'qualquer correção passa a conferir se a nota se repete', "(nova || mudou('empresa', f, antes) || mudou('numero', f, antes) || mudou('serie', f, antes))", 'true'],
  ['qi', 'o aviso de nota repetida deixa de dizer em que empenho ela está', "${ne ? `, empenho ${ne}` : ''}", ''],
  // ── os arquivos ──
  ['qk', 'o arquivo com a extensão errada passa', '.test(arquivo.name)) return', '.test(arquivo.name) && false) return'],
  ['ql', 'a extensão em maiúscula (.PDF) passa a ser recusada', "'i').test(arquivo.name)", "'').test(arquivo.name)"],
  ['qm', 'o arquivo vazio passa', 'if (!(arquivo.size > 0)) return', 'if (false) return'],
  ['qn', 'o arquivo de exatamente 20 MB passa a ser recusado', 'if (arquivo.size > LIMITE_DO_ARQUIVO_DA_NOTA_MB * 1024 * 1024) return', 'if (arquivo.size >= LIMITE_DO_ARQUIVO_DA_NOTA_MB * 1024 * 1024) return'],
  ['qo', 'o limite do arquivo vira 50 MB', 'export const LIMITE_DO_ARQUIVO_DA_NOTA_MB = 20;', 'export const LIMITE_DO_ARQUIVO_DA_NOTA_MB = 50;'],
  ['qp', 'o nome de arquivo de 201 letras passa', 'if (arquivo.name.length > 200) return', 'if (arquivo.name.length > 201) return'],
  ['qq', 'o arquivo sai da pasta desta ata (o banco o recusaria)', 'licitacoes/${licitacaoId}/instrumentos/${instrumentoId}/notas/', 'licitacoes/${licitacaoId}/notas/'],
  ['qr', 'o nome do arquivo perde a hora (dois arquivos iguais se pisariam)', '/notas/${agora}_${tipo}_', '/notas/${tipo}_'],
  ['qs', 'o nome do arquivo perde o tipo (PDF e XML se confundiriam)', '${agora}_${tipo}_${nomeSeguroDeArquivo(nomeOriginal)}', '${agora}_${nomeSeguroDeArquivo(nomeOriginal)}'],
  ['qt', 'o nome do arquivo vai sem limpar o acento e os símbolos', '${nomeSeguroDeArquivo(nomeOriginal)}', '${nomeOriginal}'],
  // ── o que vai ao banco ──
  ['qu', 'a nota nova deixa de levar o empenho', '  if (!ctx.original) p.empenho_id = f.empenho_id;', ''],
  ['qv', 'a correção passa a levar o empenho (que nunca muda)', '  if (!ctx.original) p.empenho_id = f.empenho_id;', '  p.empenho_id = f.empenho_id;'],
  ['qw', 'os campos vão ao banco sem tirar os espaços das pontas', '    if (mudou(campo, f, antes)) p[campo] = f[campo].trim();', '    if (mudou(campo, f, antes)) p[campo] = f[campo];'],
  ['rv', 'o dinheiro vai ao banco sem tirar os espaços das pontas', 'as const) if (mudou(campo, f, antes)) p[campo] = f[campo].trim();', 'as const) if (mudou(campo, f, antes)) p[campo] = f[campo];'],
  ['qx', 'a correção passa a mandar todos os campos, mesmo os que não mudaram', '    if (mudou(campo, f, antes)) p[campo] = f[campo].trim();', '    p[campo] = f[campo].trim();'],
  ['qy', 'o dinheiro vai ao banco também para quem não vê valores', "  if (ctx.veValores) {\n    for (const campo of ['valor_total', 'valor_pago'] as const)", "  if (true) {\n    for (const campo of ['valor_total', 'valor_pago'] as const)"],
  ['qz', 'a correção manda o dinheiro mesmo sem mudança', 'as const) if (mudou(campo, f, antes)) p[campo] = f[campo].trim();', 'as const) p[campo] = f[campo].trim();'],
  ['ra', 'a nota nova passa a mandar "retirar o arquivo"', 'if (a === null) { if (ctx.original) p[`${chave}_arquivo`] = null; continue; }', 'if (a === null) { p[`${chave}_arquivo`] = null; continue; }'],
  ['rb', 'o arquivo novo vai sem o nome que a pessoa deu', 'p[`${chave}_arquivo`] = a.valor; p[`${chave}_nome`] = a.nome;', 'p[`${chave}_arquivo`] = a.valor;'],
  ['rc', 'o arquivo que não foi mexido passa a ser retirado', 'if (a === undefined) continue;', ''],
  // ── as entregas que a nota pode cobrir ──
  ['rd', 'a entrega cancelada some mesmo sendo a que a nota já cobria', "g.situacao === 'ativa' || g.id === entregaDaNota", "g.situacao === 'ativa'"],
  ['re', 'as entregas aparecem da última para a primeira', '.sort((a, b) => a.numero - b.numero)', '.sort((a, b) => b.numero - a.numero)'],
  ['rf', 'a entrega cancelada deixa de dizer que está cancelada', "${g.situacao === 'cancelada' ? ' (cancelada)' : ''}", ''],
  // ── cancelar e lançar ──
  ['rg', 'o motivo de 4 letras passa', 'motivo.trim().length < 5 ?', 'motivo.trim().length < 4 ?'],
  ['rh', 'o motivo conta os espaços das pontas', 'motivo.trim().length < 5 ?', 'motivo.length < 5 ?'],
  ['ri', 'a nota já cancelada passa a poder ser cancelada de novo', "if (n.situacao === 'cancelada') return 'Esta nota já está cancelada.';", ''],
  ['rj', 'a nota paga passa a poder ser cancelada de uma vez', 'if (n.pago_em) return `A nota ${n.numero} tem o pagamento registrado', 'if (false) return `A nota ${n.numero} tem o pagamento registrado'],
  ['rk', 'a ata sem empenho ativo passa a aceitar nota', "return empenhos.some(e => e.situacao === 'ativo') ? '' :", "return true ? '' :"],
  ['rl', 'o empenho cancelado passa a valer como empenho ativo para lançar nota', "empenhos.some(e => e.situacao === 'ativo') ? '' :", "empenhos.some(e => e.situacao !== 'xx') ? '' :"],
  // ── o empenho e a entrega que têm nota não se cancelam (LE044 e LG042: a tela diz a mesma frase do banco antes do clique) ──
  ['sa', 'a nota CANCELADA do empenho passa a travar o cancelamento dele', "notas.filter(n => n.empenho_id === e.id && n.situacao === 'ativa')", 'notas.filter(n => n.empenho_id === e.id)'],
  ['sb', 'a nota de OUTRO empenho passa a travar este', "notas.filter(n => n.empenho_id === e.id && n.situacao === 'ativa')", "notas.filter(n => n.situacao === 'ativa')"],
  ['sc', 'a frase do empenho perde o singular ("1 notas fiscais lançadas")', "${ativas.length === 1 ? 'uma nota fiscal lançada' : `${ativas.length} notas fiscais lançadas`}", '${ativas.length} notas fiscais lançadas'],
  ['sd', 'a frase do empenho deixa de listar os números das notas', "(${lista}${mais ? ` e mais ${mais}` : ''}). Cancele as notas dele", '. Cancele as notas dele'],
  ['se', 'as frases passam a listar todos os números (sem o "e mais N")', "return { lista: nums.slice(0, 5).join(', '), mais: Math.max(nums.length - 5, 0) };", "return { lista: nums.join(', '), mais: 0 };"],
  ['sf', 'os números da frase saem sem ordem', 'const nums = notas.map(n => n.numero).sort();', 'const nums = notas.map(n => n.numero);'],
  ['sg', 'a frase passa a listar só 4 números (e o resto vira "e mais N")', "lista: nums.slice(0, 5).join(', ')", "lista: nums.slice(0, 4).join(', ')"],
  ['sh', 'a frase do empenho deixa de dizer o que fazer', 'Cancele as notas dele primeiro (cada uma com o motivo) e depois cancele o empenho.', 'Cancele as notas dele.'],
  ['si', 'a nota CANCELADA ligada à entrega passa a travar o cancelamento dela', "notas.filter(n => n.entrega_id === g.id && n.situacao === 'ativa')", 'notas.filter(n => n.entrega_id === g.id)'],
  ['sj', 'a nota ligada a OUTRA entrega passa a travar esta', "notas.filter(n => n.entrega_id === g.id && n.situacao === 'ativa')", "notas.filter(n => n.entrega_id && n.situacao === 'ativa')"],
  ['sk', 'a frase da entrega perde o singular ("a 1 notas fiscais")', "${ligadas.length === 1 ? `à nota fiscal ${lista}` : `a ${ligadas.length} notas fiscais (${lista}${mais ? ` e mais ${mais}` : ''})`}", 'a ${ligadas.length} notas fiscais (${lista})'],
  ['sl', 'a frase da entrega deixa de dizer como sair do impasse', 'Tire a ligação (editando a nota) ou cancele a nota antes de cancelar a entrega.', 'Tire a ligação.'],
  // ── o que fazer com a tela quando o banco recusa ──
  ['rm', 'o erro de nota paga ao cancelar (LN042) deixa de atualizar a tela', "['LN001', 'LN005', 'LN022', 'LN023', 'LN042', 'LN052']", "['LN001', 'LN005', 'LN022', 'LN023', 'LN052']"],
  ['rn', 'a nota lançada ao mesmo tempo (LN052) deixa de atualizar a tela', "['LN001', 'LN005', 'LN022', 'LN023', 'LN042', 'LN052']", "['LN001', 'LN005', 'LN022', 'LN023', 'LN042']"],
  ['ro', 'o erro do que foi digitado passa a fechar a janela', "return reler ? 'fechar' : '';", "return 'fechar';"],
  ['rp', 'o empenho que sumiu (LN001) passa a fechar a janela em vez de atualizar', "['LN001', 'LN005', 'LN022', 'LN023', 'LN042', 'LN052']", "['LN005', 'LN022', 'LN023', 'LN042', 'LN052']"],
  // ── o histórico da nota ──
  ['rq', 'o texto que o banco escreveu no histórico deixa de valer', 'if (h.texto) return h.texto;', ''],
  ['rr', 'a entrada de cancelamento perde o motivo', "return `cancelou a nota (${h.motivo || 'sem motivo informado'})`;", "return 'cancelou a nota';"],
  ['rs', 'a entrada de edição sem lista de campos fica sem texto', "(h.campos || []).join(', ') || 'dados'", "(h.campos || []).join(', ')"],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_contratos_notas_regras.mjs')], { env: { ...process.env, MODULO_CONTRATOS_NOTAS: modulo }, encoding: 'utf8' });

// 1) sem defeito o teste tem de passar (senão a prova não vale)
const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

// 2) um defeito de cada vez
const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ContratosNotas.ts (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `ContratosNotas.${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar(copia);
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
