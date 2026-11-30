// Prova que o teste das regras das entregas (`teste_contratos_entregas_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/ContratosEntregas.ts (e, nos três
// últimos, de src/ContratosItens.ts, onde a L3b mexeu) e confere que o teste FALHA em cada um. A cópia fica em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado.
// Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_contratos_entregas.mjs   (não precisa de servidor nem de navegador; um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAIS = { E: path.resolve(AQUI, '../../src/ContratosEntregas.ts'), I: path.resolve(AQUI, '../../src/ContratosItens.ts') };
const VARIAVEL = { E: 'MODULO_CONTRATOS_ENTREGAS', I: 'MODULO_CONTRATOS_ITENS' };
const NOME = { E: 'ContratosEntregas', I: 'ContratosItens' };
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fontes = { E: fs.readFileSync(ORIGINAIS.E, 'utf8').replace(/\r\n/g, '\n'), I: fs.readFileSync(ORIGINAIS.I, 'utf8').replace(/\r\n/g, '\n') };

// id, arquivo (E = ContratosEntregas, I = ContratosItens), o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  // ── o que falta entregar ──
  ['ea', 'E', 'a entrega cancelada continua contando como entregue', "if (g.situacao !== 'ativa' || g.id === ignorarEntrega) continue;", 'if (g.id === ignorarEntrega) continue;'],
  ['eb', 'E', 'a entrega que se corrige continua descontada do que falta', "if (g.situacao !== 'ativa' || g.id === ignorarEntrega) continue;", "if (g.situacao !== 'ativa') continue;"],
  ['ec', 'E', 'o que falta pode ficar negativo quando se entrega a mais', 'falta: deMilesimos(Math.max(pedido - entregue, 0)) };', 'falta: deMilesimos(pedido - entregue) };'],
  ['ed', 'E', 'o empenho cancelado passa a ficar "aberto" e "completo" como se fosse ativo', "const ativo = e.situacao === 'ativo';", 'const ativo = true;'],
  ['ee', 'E', 'o empenho passa a ficar aberto mesmo sem nada por entregar', 'const aberto = ativo && faltam > 0;', 'const aberto = ativo && faltam >= 0;'],
  ['ef', 'E', 'o prazo que vence hoje passa a contar como atrasado', 'atrasado: aberto && dias !== null && dias < 0,', 'atrasado: aberto && dias !== null && dias <= 0,'],
  ['eg', 'E', 'o selo "vence hoje" passa a valer para o dia seguinte', 'venceHoje: aberto && dias === 0,', 'venceHoje: aberto && dias === 1,'],
  ['eh', 'E', 'o empenho sem nenhuma linha passa a ser "completo"', 'completo: ativo && faltas.length > 0 && faltam === 0,', 'completo: ativo && faltam === 0,'],
  ['ei', 'E', 'a última entrega deixa de ser a mais recente', 'if (diaExiste(g.data_entrega) && g.data_entrega > ultimo) ultimo', 'if (diaExiste(g.data_entrega) && g.data_entrega < ultimo) ultimo'],
  ['ej', 'E', 'a última entrega passa a contar a entrega cancelada', 'for (const g of entregasAtivas(e)) if (diaExiste(g.data_entrega)', 'for (const g of (e.entregas || [])) if (diaExiste(g.data_entrega)'],
  ['ey', 'E', 'o "faltam" do empenho passa a contar o item que já foi entregue por inteiro', 'const faltam = faltas.filter(f => emMilesimos(f.pedido) > emMilesimos(f.entregue)).length;', 'const faltam = faltas.filter(f => emMilesimos(f.pedido) >= emMilesimos(f.entregue)).length;'],
  // ── o que a coluna diz ──
  ['ek', 'E', 'o selo "Atrasada" deixa de ser vermelho', "return { selo: 'Atrasada', familia: 'erro',", "return { selo: 'Atrasada', familia: 'atencao',"],
  ['el', 'E', 'o selo "Vence hoje" deixa de ser vermelho', "return { selo: 'Vence hoje', familia: 'erro',", "return { selo: 'Vence hoje', familia: 'atencao',"],
  ['em', 'E', 'o prazo de ontem passa a ser dito "hoje"', "s.dias === -1 ? 'ontem'", "s.dias === -1 ? 'hoje'"],
  ['en', 'E', 'o "Parcial" e o "Nada entregue" trocam de lugar', "return s.semEntrega ? { selo: 'Nada entregue', familia: 'neutro', detalhe } : { selo: 'Parcial', familia: 'atencao', detalhe };", "return s.semEntrega ? { selo: 'Parcial', familia: 'atencao', detalhe } : { selo: 'Nada entregue', familia: 'neutro', detalhe };"],
  ['eo', 'E', 'o empenho cancelado passa a ter selo de entrega', "if (e.situacao !== 'ativo' || s.linhas === 0) return null;", 'if (s.linhas === 0) return null;'],
  ['ep', 'E', 'o empenho todo entregue passa a aceitar mais entrega', "if (s.completo) return 'Tudo o que o empenho pediu já foi entregue.", "if (false) return 'Tudo o que o empenho pediu já foi entregue."],
  ['eq', 'E', 'o empenho cancelado passa a aceitar entrega', "if (e.situacao === 'cancelado') return `O empenho ${e.numero_ne} está cancelado e não recebe entrega.`;", ''],
  ['er', 'E', 'o empenho cujas entregas estão TODAS canceladas continua sem poder ser cancelado', 'return entregasAtivas(e).length\n    ?', 'return (e.entregas || []).length\n    ?'],
  // ── os totais ──
  ['es', 'E', 'o resumo passa a contar o empenho cancelado', "    if (e.situacao !== 'ativo') continue;\n    r.ativos++;", '    r.ativos++;'],
  ['et', 'E', 'o resumo deixa de contar os empenhos atrasados', 'if (s.atrasado) r.atrasados++;', ''],
  ['eu', 'E', 'o resumo deixa de contar os empenhos completos', 'if (s.completo) r.completos++;', ''],
  ['ev', 'E', 'o resumo conta uma entrega por empenho em vez de todas', 'r.entregas += s.entregasAtivas;', 'r.entregas += 1;'],
  ['ew', 'E', 'o item deixa de mostrar o que ainda falta entregar', 'x.entregue += emMilesimos(f.entregue); x.falta += emMilesimos(f.falta);', 'x.entregue += emMilesimos(f.entregue);'],
  ['ex', 'E', 'o item passa a somar também o empenho cancelado', "    if (e.situacao !== 'ativo') continue;\n    for (const f of faltaDoEmpenho(e)) {", '    for (const f of faltaDoEmpenho(e)) {'],
  ['fa', 'E', 'o filtro de entrega passa as atas sem leitura das entregas', 'if (!r) return false;\n  return f ===', 'if (!r) return true;\n  return f ==='],
  ['fb', 'E', 'o filtro "atrasadas" passa a valer o mesmo que "abertas"', "return f === 'abertas' ? r.abertas > 0 : r.atrasadas > 0;", "return f === 'abertas' ? r.abertas > 0 : r.abertas > 0;"],
  ['fc', 'E', 'a lista perde o "Sem empenho"', "if (saldo.empenhos <= 0) return { principal: 'Sem empenho'", "if (false) return { principal: 'Sem empenho'"],
  ['fd', 'E', 'a lista passa a dizer "tudo entregue" quando não leu as entregas', "if (!r) return { principal: '—', detalhe: '', familia: null };", ''],
  ['fe', 'E', 'a lista deixa de destacar as entregas atrasadas', 'if (r.atrasadas > 0) return { principal:', 'if (false) return { principal:'],
  // ── a entrega: o formulário e as recusas ──
  ['ff', 'E', 'a entrega nova deixa de vir com o dia de hoje', 'data_entrega: hoje, quem_recebeu', "data_entrega: '', quem_recebeu"],
  ['fg', 'E', 'ao corrigir, o que a entrega já levara continua descontado do que falta', 'faltaDoEmpenho(ctx.empenho, ctx.entregaId)', 'faltaDoEmpenho(ctx.empenho)'],
  ['fh', 'E', 'a entrega de hoje passa a ser recusada', 'if (dia > ctx.hoje) return', 'if (dia >= ctx.hoje) return'],
  ['fi', 'E', 'a entrega passa sem o dia', "if (!dia) return 'Diga o dia em que a entrega foi feita.';", ''],
  ['fj', 'E', 'o ano 1999 deixa de ser recusado', "if (dia < '2000-01-01') return", 'if (false) return'],
  ['fk', 'E', 'o dia que não existe deixa de ser recusado', "if (!diaExiste(dia)) return 'A data da entrega não é uma data válida.';", ''],
  ['fl', 'E', 'a entrega sem nenhum item passa a valer', "if (!linhas.length) return 'Escolha ao menos um item para a entrega e diga a quantidade.';", ''],
  ['fm', 'E', 'a quantidade zero na entrega passa a valer', 'if (!(l.entrega !== null && l.entrega > 0)) return', 'if (false) return'],
  ['fn', 'E', 'a quantidade ilegível deixa de ser recusada com a frase certa', 'if (l.invalido) return', 'if (false) return'],
  ['fo', 'E', 'tirar um item da entrega já gravada passa a ser aceito', "if ((gravada.linhas || []).some(l => !preenchidos.has(l.item_id))) return", 'if (false) return'],
  ['fp', 'E', 'passar do que falta deixa de barrar a entrega', 'if (estouros.length) return', 'if (false) return'],
  ['fq', 'E', 'entregar exatamente o que falta passa a ser recusado', 'if (emMilesimos(l.entrega) > emMilesimos(falta)) saida.push(', 'if (emMilesimos(l.entrega) >= emMilesimos(falta)) saida.push('],
  ['fr', 'E', 'a entrega nova deixa de levar o empenho ao banco', 'if (empenhoId) p.empenho_id = empenhoId;', ''],
  ['fs', 'E', 'a quantidade da entrega vai ao banco como foi digitada', 'quantidade: quantidadeParaGravar(l.texto) ?? l.texto })),', 'quantidade: l.texto })),'],
  ['ft', 'E', 'quem recebeu vai ao banco sem tirar os espaços', 'quem_recebeu: f.quem_recebeu.trim(),', 'quem_recebeu: f.quem_recebeu,'],
  ['fu', 'E', 'a prévia marca "estoura" quando só zera o que falta', 'faltaDepois: depois, estoura: depois < 0, invalido: false', 'faltaDepois: depois, estoura: depois <= 0, invalido: false'],
  ['fv', 'E', 'o "entregou tudo" passa a trazer também o item já completo', 'if (emMilesimos(x.faltaSemEsta) > 0) q[x.item.id]', 'if (emMilesimos(x.faltaSemEsta) >= 0) q[x.item.id]'],
  ['fw', 'E', 'o aviso da entrega antes do empenho passa a valer também para o mesmo dia', 'dia < empenho.recebida_em) {', 'dia <= empenho.recebida_em) {'],
  ['fx', 'E', 'o aviso da entrega depois do prazo passa a valer também para o último dia', 'dia > empenho.data_limite) {', 'dia >= empenho.data_limite) {'],
  ['fy', 'E', 'o aviso de atraso troca "dia" por "dias"', "${n === 1 ? 'dia' : 'dias'} de atraso.", "${n === 1 ? 'dias' : 'dia'} de atraso."],
  // ── a lista e o histórico ──
  ['fz', 'E', 'o resumo das linhas da entrega deixa de cortar no limite', 'partes.length <= max ?', 'true ?'],
  ['ga', 'E', 'o histórico da entrega cancelada perde o motivo', "return `cancelou a entrega (${h.motivo || 'sem motivo informado'})`;", "return 'cancelou a entrega';"],
  ['gb', 'E', 'as entregas canceladas passam a aparecer antes das ativas', "(a.situacao === b.situacao ? 0 : a.situacao === 'ativa' ? -1 : 1) || a.numero - b.numero", 'a.numero - b.numero'],
  ['gc', 'E', 'a entrega cancelada passa a ser contada como ativa', ".filter(g => g.situacao === 'ativa');\nexport const rotuloDaEntrega", ".filter(g => true);\nexport const rotuloDaEntrega"],
  ['gd', 'E', 'o nome da entrega sai com o número trocado', '`Entrega ${g.numero}`', '`Entrega ${g.numero + 1}`'],
  // ── o que a L3b mudou em ContratosItens.ts ──
  ['ge', 'I', 'o empenho passa a poder pedir menos do que já foi entregue (LE043)', 'const levou = ctx.entregue ? ctx.entregue[l.item.id] || 0 : 0;', 'const levou = 0;'],
  ['gf', 'I', 'pedir exatamente o que já foi entregue passa a ser recusado', 'emMilesimos(l.pede) < emMilesimos(levou)', 'emMilesimos(l.pede) <= emMilesimos(levou)'],
  ['gg', 'I', 'o próximo prazo de entrega passa a contar o empenho que já foi todo entregue', 'if (incluir && !incluir(e)) continue;', ''],
];

const rodar = (variavel, modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_contratos_entregas_regras.mjs')], { env: { ...process.env, [variavel]: modulo }, encoding: 'utf8' });

// 1) sem defeito o teste tem de passar (senão a prova não vale)
const base = rodar(VARIAVEL.E, ORIGINAIS.E);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

// 2) um defeito de cada vez
const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
for (const [id, arq, nome, de, para] of DEFEITOS) {
  if (filtro && !filtro.test(id)) continue;
  const fonte = fontes[arq];
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ${NOME[arq]}.ts (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `${NOME[arq]}.${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar(VARIAVEL[arq], copia);
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
