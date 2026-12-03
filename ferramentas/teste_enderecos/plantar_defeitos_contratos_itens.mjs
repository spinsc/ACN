// Prova que o teste das regras dos itens e dos empenhos (`teste_contratos_itens_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/ContratosItens.ts
// (a cópia fica em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado) e confere que o teste FALHA em cada um. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_contratos_itens.mjs   (não precisa de servidor nem de navegador; um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/ContratosItens.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  // ── quantidades ──
  ['ia', 'o ponto de milhar deixa de valer ("1.250" passa a ser 1,25)', "else if (/^[1-9]\\d{0,2}(?:\\.\\d{3})+$/.test(s)) n = s.replace(/\\./g, '');", "else if (false) n = s.replace(/\\./g, '');"],
  ['ib', 'a quantidade passa a aceitar 4 casas depois do ponto', 'else if (/^\\d+(?:\\.\\d{1,3})?$/.test(s)) n = s;', 'else if (/^\\d+(?:\\.\\d{1,4})?$/.test(s)) n = s;'],
  ['ic', 'a quantidade passa a aceitar 4 casas depois da vírgula', '|\\d+),\\d{1,3}$/.test(s)) return', '|\\d+),\\d{1,4}$/.test(s)) return'],
  ['id', 'a quantidade de 100 bilhões (que não cabe no banco) passa a valer', 'v >= LIMITE_DA_QUANTIDADE', 'v > LIMITE_DA_QUANTIDADE'],
  ['ie', 'a quantidade zero passa a ser gravável', 'return r.valor !== undefined && r.valor > 0 ? String(r.valor) : null;', 'return r.valor !== undefined && r.valor >= 0 ? String(r.valor) : null;'],
  ['if', 'as quantidades deixam de ser arredondadas em milésimos (1,005 vira 1004)', 'Math.round(Number(n || 0) * 1000);', 'Math.floor(Number(n || 0) * 1000);'],
  // ── o item ──
  ['ig', 'a quantidade registrada igual ao já empenhado passa a ser recusada', 'if (empenhada > 0 && emMilesimos(q.valor) < emMilesimos(empenhada)) return', 'if (empenhada > 0 && emMilesimos(q.valor) <= emMilesimos(empenhada)) return'],
  ['ih', 'a quantidade registrada passa a poder cair abaixo do já empenhado', 'if (empenhada > 0 && emMilesimos(q.valor) < emMilesimos(empenhada)) return', 'if (false) return'],
  ['ii', 'o preço do item vai ao banco mesmo para quem não vê valores', 'if (comValor) p.valor_unitario = f.valor_unitario.trim();', 'p.valor_unitario = f.valor_unitario.trim();'],
  ['ij', 'a descrição do item deixa de ser obrigatória', "if (!f.descricao.trim()) return 'Todo item precisa de descrição.';", ''],
  ['ik', 'o preço negativo do item passa a valer', 'if (f.valor_unitario.trim() && !(Number(f.valor_unitario) >= 0)) return', 'if (false) return'],
  ['il', 'a ordem dos itens deixa de entender números (10 antes de 2)', "rotuloDoItem(b), 'pt-BR', { numeric: true }", "rotuloDoItem(b), 'pt-BR', { numeric: false }"],
  ['im', 'a busca do item passa a achar com QUALQUER palavra (e não com todas)', "const texto = semAcento([i.numero, i.ordem, i.descricao, i.unidade].filter(Boolean).join(' '));\n  return termos.every(", "const texto = semAcento([i.numero, i.ordem, i.descricao, i.unidade].filter(Boolean).join(' '));\n  return termos.some("],
  // ── colar a lista do edital ──
  ['in', 'o item que já existe na ata deixa de ser barrado na colagem', 'if (!erro && jaTem.has(c)) erro =', 'if (false) erro ='],
  ['io', 'a linha repetida dentro da mesma colagem deixa de ser barrada', 'if (!erro) jaTem.add(c);', ';'],
  ['ip', 'a linha de títulos da planilha passa a ser lida como item', 'if (k === 0 && /descri|^item$|^n[ºo°]?$/i.test(cols.join(\' \'))', 'if (false && /descri|^item$|^n[ºo°]?$/i.test(cols.join(\' \'))'],
  ['iq', 'a colagem passa a deixar passar quantidade zero', "else if (!(q.valor > 0)) erro = 'A quantidade tem de ser maior que zero.';", ''],
  ['ir', 'o preço colado vai ao banco mesmo para quem não vê valores', 'if (comValor && l.valor_unitario) {', 'if (l.valor_unitario) {'],
  ['is', 'o limite de itens por envio muda (o banco recusa acima de 500)', 'export const LIMITE_DE_ITENS_POR_ENVIO = 500;', 'export const LIMITE_DE_ITENS_POR_ENVIO = 5000;'],
  // ── o saldo ──
  ['it', 'o empenho cancelado continua gastando o saldo', "if (e.situacao !== 'ativo' || e.id === ignorarEmpenho) continue;", 'if (e.id === ignorarEmpenho) continue;'],
  ['iu', 'o empenho que se edita continua gastando o próprio saldo', "if (e.situacao !== 'ativo' || e.id === ignorarEmpenho) continue;", "if (e.situacao !== 'ativo') continue;"],
  ['iv', 'a adesão passa a gastar o saldo da ata', "if (e.forma === 'adesao') {", 'if (false) {'],
  ['iw', 'o órgão escrito com acento ou maiúscula diferente deixa de somar junto na adesão', "semAcento(o).replace(/\\s+/g, ' ').trim();", "String(o ?? '').trim();"],
  ['ix', 'o item só conta como esgotado quando o empenhado PASSA do registrado (e não quando iguala)', 'if (emMilesimos(c.empenhada) >= emMilesimos(c.registrada)) esgotados++;', 'if (emMilesimos(c.empenhada) > emMilesimos(c.registrada)) esgotados++;'],
  ['iy', 'o resumo passa a contar o item retirado da lista', "const ativas = contas.filter(c => c.item.situacao === 'ativo');", 'const ativas = contas;'],
  ['iz', 'o resumo passa a contar o empenho cancelado', "empenhos: empenhos.filter(e => e.situacao === 'ativo').length };", 'empenhos: empenhos.length };'],
  ['ja', 'quantidades de unidades diferentes passam a ser somadas numa porcentagem só', 'if (r.unidades === 1) {', 'if (r.unidades >= 1) {'],
  ['jb', 'a porcentagem empenhada passa de 100%', 'Math.min(100, Math.round((r.empenhada / r.registrada) * 100))', 'Math.round((r.empenhada / r.registrada) * 100)'],
  ['jc', 'a unidade escrita de jeitos diferentes (UN, un) conta como duas', "unidades.add(t(c.item.unidade).trim().toLowerCase());", 'unidades.add(t(c.item.unidade));'],
  // ── o empenho: o formulário e as recusas ──
  ['jd', 'o dia útil passa a contar o feriado nacional', 'if (sem !== 0 && sem !== 6 && !ehFeriadoNacional(atual)) falta--;', 'if (sem !== 0 && sem !== 6) falta--;'],
  ['je', 'o dia útil passa a contar o sábado', 'if (sem !== 0 && sem !== 6 && !ehFeriadoNacional(atual)) falta--;', 'if (sem !== 0 && !ehFeriadoNacional(atual)) falta--;'],
  ['jf', 'a data limite sugerida troca dias úteis e corridos', "return unidade === 'uteis' ? somarDiasUteis(recebidaEm, n) : somarDias(recebidaEm, n);", "return unidade === 'uteis' ? somarDias(recebidaEm, n) : somarDiasUteis(recebidaEm, n);"],
  ['jg', 'o empenho novo já vem com a data limite preenchida sozinha', "prazo_unidade: i.prazo_entrega_unidade === 'uteis' ? 'uteis' : 'corridos', local_entrega: local,", "prazo_unidade: i.prazo_entrega_unidade === 'uteis' ? 'uteis' : 'corridos', local_entrega: local, data_limite: somarDias(hoje, 30),"],
  ['jh', 'as quantidades do empenho antigo voltam à tela sem o ponto de milhar', 'quantidades: Object.fromEntries(e.linhas.map(l => [l.item_id, qtdBR(l.quantidade)])),', 'quantidades: Object.fromEntries(e.linhas.map(l => [l.item_id, String(l.quantidade)])),'],
  ['ji', 'a adesão passa a ser barrada quando passa do saldo da ata', "if (f.forma === 'adesao') return [];", ''],
  ['jj', 'pedir exatamente o saldo passa a ser recusado', 'if (emMilesimos(l.pede) > emMilesimos(saldo)) saida.push(', 'if (emMilesimos(l.pede) >= emMilesimos(saldo)) saida.push('],
  ['jk', 'o empenho passa sem o número da nota (NE)', "if (!f.numero_ne.trim()) return 'O número do empenho (NE) é obrigatório.';", ''],
  ['jl', 'a ata deixa de exigir a forma do empenho', 'if (!FORMAS_DO_EMPENHO.some(x => x.valor === f.forma)) return', 'if (false) return'],
  ['jm', 'o participante e a adesão deixam de exigir o órgão', "if ((f.forma === 'participante' || f.forma === 'adesao') && !f.orgao.trim()) return", 'if (false) return'],
  ['jn', 'a data limite antes do dia do recebimento passa a valer', 'f.data_limite.trim() < f.recebida_em.trim()) return', 'false) return'],
  ['jo', 'tirar um item do empenho já gravado passa a ser aceito', 'if (!preenchidos.has(id)) {', 'if (false) {'],
  ['jp', 'o saldo deixa de barrar o empenho', 'if (estouros.length) return', 'if (false) return'],
  ['jq', 'a quantidade zero no empenho passa a valer', 'if (!(l.pede !== null && l.pede > 0)) return', 'if (false) return'],
  ['jr', 'o empenho sem nenhuma linha passa a valer', "if (!linhas.length) return 'Escolha ao menos um item para o empenho e diga a quantidade.';", ''],
  ['js', 'o contrato passa a mandar a forma do empenho', "forma: ehAta ? f.forma : '',", 'forma: f.forma,'],
  ['jt', 'o empenho do gerenciador passa a mandar o órgão digitado', "orgao: pedeOrgao ? f.orgao.trim() : ''", 'orgao: f.orgao.trim()'],
  ['ju', 'a prévia deixa de marcar quando passa do saldo', "estoura: f.forma !== 'adesao' && depois < 0, invalido: false }", 'estoura: false, invalido: false }'],
  ['jv', 'a prévia marca estouro também na adesão', "estoura: f.forma !== 'adesao' && depois < 0, invalido: false }", 'estoura: depois < 0, invalido: false }'],
  // ── a adesão ──
  ['jw', 'o aviso do limite por órgão passa a disparar quando só iguala', 'if (somaOrgao > limite) saida.push(', 'if (somaOrgao >= limite) saida.push('],
  ['jx', 'o aviso do limite total passa a disparar quando só iguala', 'if (somaTotal > limite) saida.push(', 'if (somaTotal >= limite) saida.push('],
  ['jy', 'a adesão de um órgão deixa de somar o que ele já tinha', 'const doOrgao = (c ? c.adesaoPorOrgao.find(o => o.chave === chave)?.quantidade ?? 0 : 0);', 'const doOrgao = 0;'],
  ['jz', 'o aviso da adesão passa a valer também para o empenho do participante', "if (f.forma !== 'adesao') return [];", ''],
  ['ka', 'a conta da adesão deixa de olhar o limite total', 'acimaDoTotal: limiteTotal !== null && emMilesimos(c.adesao) > limiteTotal,', 'acimaDoTotal: false,'],
  // ── o dinheiro ──
  ['kb', 'a linha sem preço deixa de ser contada à parte no valor do empenho', 'if (l.valor_unitario === null || l.valor_unitario === undefined) { semPreco++; continue; }', 'if (false) { semPreco++; continue; }'],
  ['kc', 'o valor registrado passa a somar o item retirado', "if (i.situacao !== 'ativo') continue;", ''],
  // ── a lista de empenhos ──
  ['kd', 'o texto do histórico do empenho cancelado perde o motivo', "return `cancelou o empenho (${h.motivo || 'sem motivo informado'})`;", "return 'cancelou o empenho';"],
  ['ke', 'a distância do dia perde o "amanhã"', "if (n === 1) return 'amanhã';", ''],
  ['kf', 'a busca do empenho passa a achar com QUALQUER palavra', "...dosItens].filter(Boolean).join(' '));\n  return termos.every(", "...dosItens].filter(Boolean).join(' '));\n  return termos.some("],
  ['kg', 'a busca do empenho deixa de olhar os itens que ele pede', 'origemDoEmpenho(e), ...dosItens]', 'origemDoEmpenho(e)]'],
  ['kh', 'o resumo das linhas deixa de cortar no limite', 'partes.length <= max ?', 'true ?'],
  ['ki', 'o próximo prazo deixa de contar o prazo que vence hoje', 'e.data_limite < hoje) continue;', 'e.data_limite <= hoje) continue;'],
  ['kj', 'o próximo prazo passa a contar o empenho cancelado', "if (e.situacao !== 'ativo' || !e.data_limite || !diaExiste(e.data_limite)", 'if (!e.data_limite || !diaExiste(e.data_limite)'],
  ['kk', 'o empenho de contrato passa a ser chamado de gerenciador', "return 'Contrato';", "return 'Gerenciador';"],
  // ── puxar os itens da formação de preço (01/12/2026) ──
  ['kl', 'o "Item 3" do nome do item da formação deixa de valer como número 3 (vale sempre a posição)', 'return m ? m[1] : String(posicaoNoLote);', 'return String(posicaoNoLote);'],
  ['km', 'o número do item passa a manter os zeros à esquerda ("Item 07" vira "07")', '/^\\s*item\\s*0*(\\d+)(?!\\d)/i.exec(grupo)', '/^\\s*item\\s*(\\d+)(?!\\d)/i.exec(grupo)'],
  ['kn', 'a posição do item passa a contar do primeiro lote ao último, sem recomeçar em cada lote', 'const n = (posicao.get(it.lote) ?? 0) + 1;', 'const n = itens.indexOf(it) + 1;'],
  ['ko', 'o lote deixa de ir na frente da descrição quando a formação tem vários', "`${variosLotes ? it.lote + ' › ' : ''}${it.grupo}", '`${it.grupo}'],
  ['kp', 'o lote passa a ir na frente da descrição mesmo quando a formação tem um só', "`${variosLotes ? it.lote + ' › ' : ''}${it.grupo}", "`${it.lote + ' › '}${it.grupo}"],
  ['kq', 'o produto repetido passa a aparecer duas vezes na descrição', 'const produtos = [...new Set(it.produtos.map(p => p.trim()).filter(Boolean))];', 'const produtos = it.produtos.map(p => p.trim()).filter(Boolean);'],
  ['kr', 'a descrição passa a mostrar só 2 produtos (e não 3)', 'const PRODUTOS_NA_DESCRICAO = 3;', 'const PRODUTOS_NA_DESCRICAO = 2;'],
  ['ks', 'a quantidade zero da formação passa a seguir como zero (e não 1)', 'qtdBR(it.qtd > 0 ? it.qtd : 1)', 'qtdBR(it.qtd)'],
  ['kt', 'a quantidade passa a sair sem a vírgula das casas e sem o ponto do milhar', 'qtdBR(it.qtd > 0 ? it.qtd : 1)', 'String(it.qtd > 0 ? it.qtd : 1)'],
  ['ku', 'a unidade das linhas da formação sai em branco', "descricaoDoItemDaFormacao(it, variosLotes), 'un', qtdBR(", "descricaoDoItemDaFormacao(it, variosLotes), '', qtdBR("],
  ['kv', 'a tabulação e a quebra de linha dentro do nome do produto deixam de virar espaço (e quebram a colagem)', "${nomes ? ' — ' + nomes : ''}`.replace(/\\s+/g, ' ').trim();", "${nomes ? ' — ' + nomes : ''}`;"],
  ['kw', 'a origem deixa de dizer que a formação é a oficial', "f.vencedora ? 'a oficial desta licitação'", "false ? 'a oficial desta licitação'"],
  ['kx', 'a formação sem versão passa a ser chamada de "v" sem número', 'v${f.versao || 1}', 'v${f.versao}'],
  ['ky', 'o total de itens da formação passa a contar um a mais', 'return { texto: linhas.join(\'\\n\'), total: linhas.length, variosLotes };', 'return { texto: linhas.join(\'\\n\'), total: linhas.length + 1, variosLotes };'],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_contratos_itens_regras.mjs')], { env: { ...process.env, MODULO_CONTRATOS_ITENS: modulo }, encoding: 'utf8' });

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
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ContratosItens.ts (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `ContratosItens.${id}.ts`);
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
