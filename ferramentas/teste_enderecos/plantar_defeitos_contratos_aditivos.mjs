// Prova que o teste das regras dos aditivos (`teste_contratos_aditivos_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/ContratosAditivos.ts e confere que o
// teste FALHA em cada um. A cópia fica em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado.
// Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_contratos_aditivos.mjs   (não precisa de servidor nem de navegador; um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/ContratosAditivos.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  // ── rótulos, nome e a ordem dos aditivos ──
  ['aa', 'o rótulo curto do aditivo de prazo passa a dizer "Quantidade"', "x === 'prazo' ? 'Prazo' : x === 'quantidade'", "x === 'prazo' ? 'Quantidade' : x === 'quantidade'"],
  ['ab', 'o rótulo do tipo "prazo" perde o "(prorrogação)"', "rotulo: 'Prazo (prorrogação)'", "rotulo: 'Prazo'"],
  ['ac', 'o nome do aditivo perde as aspas da identificação', ' "${a.identificacao}"', ' ${a.identificacao}'],
  ['ad', 'os aditivos passam a ficar do mais velho para o mais novo', '[...lista].sort((a, b) => b.numero - a.numero)', '[...lista].sort((a, b) => a.numero - b.numero)'],
  ['ae', 'o aditivo cancelado passa a ser tratado como ativo', "lista.filter(a => a.situacao === 'ativo');\n\n/** O aditivo de prazo ATIVO", "lista.filter(a => a.situacao !== 'xx');\n\n/** O aditivo de prazo ATIVO"],
  ['af', 'o último aditivo de prazo passa a contar o cancelado', "if (a.tipo === 'prazo' && a.situacao === 'ativo' && (maior === null", "if (a.tipo === 'prazo' && (maior === null"],
  ['ag', 'o último aditivo de prazo passa a ser o mais antigo', 'a.numero > maior)) maior = a.numero;', 'a.numero < maior)) maior = a.numero;'],
  // ── o resumo ──
  ['ah', 'o resumo conta o aditivo cancelado também como ativo', "if (a.situacao === 'cancelado') { r.cancelados++; continue; }", "if (a.situacao === 'cancelado') { r.cancelados++; }"],
  ['ai', 'a vigência original passa a ser a de ANTES da última prorrogação', 'if (menor === null || a.numero < menor) {', 'if (menor === null || a.numero > menor) {'],
  ['aj', 'o resumo deixa de contar os aditivos de quantidade', "if (a.tipo === 'quantidade') r.deQuantidade++;", "if (a.tipo === 'quantidade') { /* não conta */ }"],
  ['ak', 'o texto do resumo perde o plural de "prorrogações"', "r.prorrogacoes === 1 ? 'prorrogação' : 'prorrogações'", "r.prorrogacoes === 1 ? 'prorrogação' : 'prorrogação'"],
  ['al', 'o resumo diz "Nenhum aditivo" só quando nunca houve nenhum (o cancelado conta)', 'if (r.ativos <= 0) return', 'if (r.ativos + r.cancelados <= 0) return'],
  // ── a trava do fim da vigência ──
  ['am', 'a vigência de quem só tem aditivo de prazo CANCELADO continua travada', "a.tipo === 'prazo' && a.situacao === 'ativo')) return { travada: false", "a.tipo === 'prazo')) return { travada: false"],
  ['an', 'o aditivo de QUANTIDADE passa a travar o fim da vigência', "aditivos.some(a => a.tipo === 'prazo' && a.situacao === 'ativo')", "aditivos.some(a => a.situacao === 'ativo')"],
  ['ao', 'a ata encerrada passa a aceitar aditivo novo', "i.situacao === 'encerrado' ? 'Esta ata", "i.situacao === 'xx' ? 'Esta ata"],
  // ── somar meses ──
  ['ap', 'somar meses deixa de levar o dia 31 ao último dia do mês curto', 'String(Math.min(+m[3], ultimo)).padStart(2, \'0\')', 'String(+m[3]).padStart(2, \'0\')'],
  ['aq', 'somar meses erra um mês', '(+m[2] - 1) + meses;', '(+m[2]) + meses;'],
  ['ar', 'somar meses aceita número de meses com casa decimal', '!Number.isInteger(meses) || ', ''],
  ['as', 'somar meses aceita dia que não existe', ' || !diaExiste(dia)) return \'\';', ') return \'\';'],
  ['at', 'somar meses calcula o último dia do mês errado', 'Date.UTC(ano, mes + 1, 0)', 'Date.UTC(ano, mes, 0)'],
  ['au', 'somar meses arredonda o ano em vez de cortar', 'const ano = Math.floor(total / 12)', 'const ano = Math.round(total / 12)'],
  // ── o que os aditivos de quantidade fizeram em cada item ──
  ['av', 'a conta por item passa a somar também o aditivo cancelado', "if (a.tipo !== 'quantidade' || a.situacao !== 'ativo') continue;", "if (a.tipo !== 'quantidade') continue;"],
  ['aw', 'a conta por item soma a variação sem converter em milésimos', 's.m += emMilesimos(l.variacao); s.quantos++;', 's.m += l.variacao; s.quantos++;'],
  ['ax', 'a conta por item deixa de contar quantos aditivos mexeram', 's.m += emMilesimos(l.variacao); s.quantos++;', 's.m += emMilesimos(l.variacao);'],
  ['ay', 'a quantidade de antes dos aditivos passa a somar em vez de tirar', 'emMilesimos(registrada) - emMilesimos(variacao)', 'emMilesimos(registrada) + emMilesimos(variacao)'],
  ['az', 'a variação em texto perde o "+" do acréscimo', "v > 0 ? '+' : v < 0 ? '-' : ''", "v < 0 ? '-' : ''"],
  ['ba', 'o texto do item aparece mesmo sem variação líquida', 'd.quantos <= 0 || emMilesimos(d.variacao) === 0) return', 'd.quantos <= 0) return'],
  ['bb', 'o texto do item mostra a quantidade de agora no lugar da do edital', 'qtdBR(quantidadeAntesDosAditivos(registrada, d.variacao))', 'qtdBR(registrada)'],
  ['bc', 'o item retirado da lista passa a receber aditivo', "itens.filter(i => i.situacao === 'ativo').sort(", 'itens.filter(i => true).sort('],
  ['bd', 'os itens do aditivo saem do maior número para o menor', 'a.ordem - b.ordem ||', 'b.ordem - a.ordem ||'],
  // ── o formulário ──
  ['be', 'o formulário novo nasce sem o tipo que o botão já sabia', '({ tipo, identificacao:', "({ tipo: '', identificacao:"],
  ['bf', 'a linha com a quantidade só de espaços entra no aditivo', 'if (!l || !texto) continue;', 'if (!l) continue;'],
  ['bg', 'a supressão deixa de virar variação negativa', "(l.sentido === 'supressao' ? -quantidade : quantidade)", '(l.sentido === \'supressao\' ? quantidade : quantidade)'],
  ['bh', 'a identificação de 121 letras passa', 'f.identificacao.trim().length > 120', 'f.identificacao.trim().length > 121'],
  ['bi', 'a observação de 2001 letras passa', 'f.observacao.trim().length > 2000', 'f.observacao.trim().length > 2001'],
  ['bj', 'a data de assinatura de hoje passa a ser recusada como futura', 'if (dia && dia > hoje)', 'if (dia && dia >= hoje)'],
  ['bk', 'a data de assinatura que não existe deixa de ser recusada', "if (dia && !diaExiste(dia)) return 'A data de assinatura não é uma data válida.';", ''],
  // ── a recusa do aditivo novo ──
  ['bl', 'o aditivo sem tipo passa a ser aceito', "if (f.tipo !== 'prazo' && f.tipo !== 'quantidade') return 'Diga se o aditivo é de prazo ou de quantidade.';", ''],
  ['bm', 'a ata encerrada deixa de recusar o aditivo novo', 'if (encerrado) return encerrado;', ''],
  ['bn', 'a nova vigência em branco deixa de ser recusada com a frase certa', "if (!nova) return 'Diga até quando vai a nova vigência.';", ''],
  ['bo', 'a nova vigência igual à atual passa a valer', 'if (nova <= atual) return', 'if (nova < atual) return'],
  ['bp', 'a nova vigência a mais de 10 anos passa a valer', 'if (limite && nova > limite) return', 'if (false) return'],
  ['bq', 'o limite da nova vigência passa a ser de 9 anos', 'somarMeses(atual, 120)', 'somarMeses(atual, 108)'],
  ['br', 'o aditivo de quantidade sem nenhum item passa a valer', "if (!linhas.length) return 'Escolha ao menos um item e diga quanto acrescentar ou suprimir.';", ''],
  ['bs', 'o limite de 200 itens passa a ser 201', 'if (linhas.length > 200) return', 'if (linhas.length > 201) return'],
  ['bt', 'a quantidade ilegível deixa de ser recusada com a frase certa', 'if (l.invalido) return ', 'if (false) return '],
  ['bu', 'a quantidade zero passa a valer', 'if (l.variacao === null || l.variacao === 0) return', 'if (l.variacao === null) return'],
  ['bv', 'o item que ficaria com quantidade zero passa a valer', 'if (nova <= 0) return `O ${nomeDoItem(l.item)}', 'if (nova < 0) return `O ${nomeDoItem(l.item)}'],
  ['bw', 'a supressão abaixo do que já foi empenhado passa a valer', 'if (l.variacao < 0 && nova < emMilesimos(empenhada)) {', 'if (false) {'],
  ['bx', 'a supressão que deixa EXATAMENTE o empenhado passa a ser recusada', 'l.variacao < 0 && nova < emMilesimos(empenhada)', 'l.variacao < 0 && nova <= emMilesimos(empenhada)'],
  // ── os avisos ──
  ['by', 'o aviso de ata "não prorrogável" deixa de aparecer', "if (f.tipo === 'prazo' && !ctx.instrumento.prorrogavel) {", 'if (false) {'],
  ['bz', 'o aviso de acréscimo em ata de registro de preços passa a valer também para a supressão', 'l.variacao !== null && l.variacao > 0', 'l.variacao !== null'],
  ['ca', 'o aviso de acréscimo passa a valer também no contrato', "f.tipo === 'quantidade' && ctx.instrumento.tipo === 'ata_srp' && ", "f.tipo === 'quantidade' && "],
  // ── a prévia ──
  ['cb', 'a prévia só marca como zerado o item que fica negativo', 'zerado: depois <= 0,', 'zerado: depois < 0,'],
  ['cc', 'a prévia deixa de marcar o item abaixo do que já foi empenhado', 'abaixoDoEmpenhado: variacao < 0 && depois > 0 && depois < emMilesimos(empenhada) }', 'abaixoDoEmpenhado: false }'],
  ['cd', 'a prévia aceita quantidade zero', 'if (q.valor === undefined || !(q.valor > 0)) return', 'if (q.valor === undefined) return'],
  ['ce', 'a prévia soma com erro de ponto flutuante', 'depois: deMilesimos(depois), zerado:', 'depois: item.quantidade_registrada + variacao, zerado:'],
  ['cf', 'os problemas da prévia deixam de citar o item que ficaria zerado', 'if (p.zerado) saida.push(', 'if (false) saida.push('],
  ['cg', 'os problemas da prévia deixam de citar o item abaixo do empenhado', 'else if (p.abaixoDoEmpenhado) saida.push(', 'else if (false) saida.push('],
  // ── o que vai ao banco ──
  ['ch', 'o aditivo de prazo passa a levar também os itens', '  else p.itens = linhasDoFormAditivo(f, itens)', '  p.itens = linhasDoFormAditivo(f, itens)'],
  ['ci', 'a variação vai ao banco sem o sinal da supressão', 'variacao: l.variacao === null ? l.texto : String(l.variacao)', 'variacao: l.texto'],
  ['cj', 'o carimbo de cada item deixa de ir ao banco', ', item_atualizado_em: l.item.atualizado_em }));', ' }));'],
  ['ck', 'a identificação do aditivo novo vai ao banco sem tirar os espaços das pontas', 'tipo: f.tipo, identificacao: f.identificacao.trim(),', 'tipo: f.tipo, identificacao: f.identificacao,'],
  ['df', 'a observação da edição vai ao banco sem tirar os espaços das pontas', 'observacao: f.observacao.trim() })', 'observacao: f.observacao })'],
  ['cl', 'o formulário de edição parte do texto "null"', 'identificacao: t(a.identificacao), data_assinatura', 'identificacao: String(a.identificacao), data_assinatura'],
  ['cm', 'a edição passa a aceitar a identificação grande demais', '=> erroDosDadosDoAditivo(f, hoje);', "=> '';"],
  // ── cancelar ──
  ['cn', 'o motivo do cancelamento de 4 letras passa', 'motivo.trim().length < 5 ?', 'motivo.trim().length < 4 ?'],
  ['co', 'o motivo do cancelamento conta os espaços das pontas', 'motivo.trim().length < 5 ?', 'motivo.length < 5 ?'],
  ['cp', 'o aditivo já cancelado passa a poder ser cancelado de novo', "if (a.situacao === 'cancelado') return 'Este aditivo já está cancelado.';", ''],
  ['cq', 'o aditivo de prazo mais antigo passa a poder ser cancelado com outro mais novo no meio', 'if (mais !== undefined) return', 'if (false) return'],
  ['cr', 'o aditivo de prazo mais novo já cancelado continua travando o antigo', "x.tipo === 'prazo' && x.situacao === 'ativo' && x.numero > a.numero", "x.tipo === 'prazo' && x.numero > a.numero"],
  ['cs', 'o cancelamento do prazo deixa de conferir o fim da vigência da ata', 'if (ctx.instrumento.vigencia_fim !== a.vigencia_fim_nova) {', 'if (false) {'],
  ['ct', 'cancelar o acréscimo passa a poder deixar o item abaixo do empenhado', 'if (l.variacao > 0 && nova < emMilesimos(empenhada)) {', 'if (false) {'],
  ['cu', 'cancelar a supressão passa a ser barrado pelo empenhado', 'l.variacao > 0 && nova < emMilesimos(empenhada)', 'nova < emMilesimos(empenhada)'],
  ['cv', 'cancelar o aditivo que zeraria o item passa a valer', 'if (nova <= 0) return `O ${nomeDoItem(item)} ficaria', 'if (nova < 0) return `O ${nomeDoItem(item)} ficaria'],
  ['cw', 'o item que não está na lista derruba o cancelamento', 'if (!item) continue;', ''],
  // ── as frases ──
  ['cx', 'a frase da linha do aditivo perde a quantidade de antes', '(${qtdBR(l.quantidade_antes)} → ${qtdBR(l.quantidade_depois)})', '(${qtdBR(l.quantidade_depois)})'],
  ['cy', 'o resumo do aditivo de prazo troca o antes e o depois', 'Vigência: ${dataBR(a.vigencia_fim_anterior)} → ${dataBR(a.vigencia_fim_nova)}', 'Vigência: ${dataBR(a.vigencia_fim_nova)} → ${dataBR(a.vigencia_fim_anterior)}'],
  ['cz', 'o resumo do aditivo deixa de cortar a lista de itens', 'partes.length <= max ?', 'true ?'],
  ['da', 'o resumo de um item só escreve "1 itens"', "${n} ${n === 1 ? 'item' : 'itens'}: ${lista}", '${n} itens: ${lista}'],
  ['db', 'o histórico do aditivo cancelado perde o motivo', "return `cancelou o aditivo (${h.motivo || 'sem motivo informado'})`;", "return 'cancelou o aditivo';"],
  ['dc', 'o histórico do aditivo editado sem lista de campos fica sem texto', "(h.campos || []).join(', ') || 'dados'", "(h.campos || []).join(', ')"],
  // ── o que fazer com a tela quando o banco recusa ──
  ['dd', 'o item mexido por outra pessoa (LA036) passa a fechar a janela em vez de atualizar', "['LA035', 'LA036', 'LA052',", "['LA035', 'LA052',"],
  ['de', 'o erro do que foi digitado passa a fechar a janela', "return reler ? 'fechar' : '';", "return 'fechar';"],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_contratos_aditivos_regras.mjs')], { env: { ...process.env, MODULO_CONTRATOS_ADITIVOS: modulo }, encoding: 'utf8' });

// 1) sem defeito o teste tem de passar (senão a prova não vale)
const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

// 2) um defeito de cada vez
const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
for (const [id, nome, de, para] of DEFEITOS) {
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ContratosAditivos.ts (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `ContratosAditivos.${id}.ts`);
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
