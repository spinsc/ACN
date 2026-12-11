// Prova que o teste das regras de baixa prioridade do recebimento (`teste_recebimento_baixa_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa
// CÓPIA de src/RecebimentoNotaSemPedido.ts ou src/RecebimentoSeriais.ts e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/.
// Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_recebimento_baixa.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(AQUI, '../../src');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const ARQUIVOS = {
  N: ['RecebimentoNotaSemPedido.ts', 'MODULO_RECEBIMENTO_NOTA'],
  S: ['RecebimentoSeriais.ts', 'MODULO_RECEBIMENTO_SERIAIS'],
};
const fontes = Object.fromEntries(Object.entries(ARQUIVOS).map(([k, [arq]]) => [k, fs.readFileSync(path.join(SRC, arq), 'utf8').replace(/\r\n/g, '\n')]));

// id, arquivo, o que o defeito faz, o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  ['na', 'N', 'os zeros da frente passam a diferenciar a nota', ".replace(/^0+/, '');\n    if (d) nums.push(d);", ";\n    if (d) nums.push(d);"],
  ['nb', 'N', 'só o primeiro número do texto vale (várias notas viram uma)', "for (const parte of String(texto ?? '').split(/[\\/;,]/)) {", "for (const parte of String(texto ?? '').split(/[;,]/)) {"],
  ['nc', 'N', 'a série vira outra nota', "const d = (/\\d+/.exec(parte) || [''])[0]", "const d = (parte.match(/\\d+/g) || []).join('')"],
  ['nd', 'N', 'a mesma nota escrita de vários jeitos conta várias vezes', "return [...new Set(nums)];", "return nums;"],
  ['ne', 'N', 'o fornecedor deixa de importar (qualquer um com esse número)', "const achados = (comprovantes || []).filter((c) => nomes.has(normal(c.fornecedor)) && numerosDaNota(c.nf).includes(alvo));", "const achados = (comprovantes || []).filter((c) => numerosDaNota(c.nf).includes(alvo));"],
  ['nf', 'N', 'o nome do fornecedor passa a contar acento', "String(s ?? '').normalize('NFD').replace(", "String(s ?? '').replace("],
  ['ng', 'N', 'o número parecido conta (contém em vez de igual)', "numerosDaNota(c.nf).includes(alvo)", "String(c.nf).includes(alvo)"],
  ['nj', 'N', 'vale o comprovante mais velho', "return achados.sort((a, b) => String(b.dia).localeCompare(String(a.dia)))[0] || null;", "return achados.sort((a, b) => String(a.dia).localeCompare(String(b.dia)))[0] || null;"],
  ['nk', 'N', 'o comprovante com pedido não lido vira "sem pedido"', ": c.pedidoId ? '' : ' (comprovante sem pedido)'}", ": ' (comprovante sem pedido)'}"],
  ['nl', 'N', 'o dia sai no formato do banco', "`Esta nota já foi recebida em ${diaBr(c.dia)}", "`Esta nota já foi recebida em ${c.dia}"],
  ['nm', 'N', 'o motivo esquece a nota já recebida', "if (a.jaRecebida) return `${textoDaJaRecebida(a.jaRecebida)}: confira se não é a mesma nota lida duas vezes.`;", ""],
  ['nn', 'N', 'o motivo "sem cadastro" some', "if (!a.fornecedorNoCadastro) return 'O CNPJ desta nota", "if (false) return 'O CNPJ desta nota"],
  ['no', 'N', 'a leitura que falhou diz que a nota não foi recebida', "if (a.leituraDasRecebidasFalhou) return 'O fornecedor não tem entrega aberta na fila. Não consegui conferir", "if (false) return 'O fornecedor não tem entrega aberta na fila. Não consegui conferir"],
  ['np', 'N', 'o rascunho escolhe um fornecedor entre dois', "const unico = distintos.length === 1 ? distintos[0] : '';", "const unico = distintos[0] || '';"],
  ['nq', 'N', 'o rascunho perde a NF', "remetente: unico, nf_referencia: String(a.numero),", "remetente: unico, nf_referencia: '',"],
  ['nr', 'N', 'o rascunho vira outro tipo de registro', "tipo: 'Recebimento', destinatario: 'ACN Sinal Verde'", "tipo: 'Envio', destinatario: 'ACN Sinal Verde'"],
  ['ns', 'N', 'o rascunho esquece o CNPJ e a série na observação', "`NF-e ${a.numero} (série ${a.serie}) do CNPJ ${a.cnpjFormatado}, lida pela chave da DANFE", "`NF-e ${a.numero}, lida pela chave da DANFE"],
  ['sa', 'S', 'a lista de séries aceita repetidas', "[...new Set(String(t ?? '').split(/[\\n,;]+/).map((s) => s.trim()).filter(Boolean))]", "String(t ?? '').split(/[\\n,;]+/).map((s) => s.trim()).filter(Boolean)"],
  ['sb', 'S', 'a lista de séries não separa por ponto e vírgula', "split(/[\\n,;]+/)", "split(/[\\n,]+/)"],
  ['sc', 'S', 'item sem cadastro ganha campo de série', "filter((i) => !!i.itemId && marcados.has(String(i.itemId)))", "filter((i) => !i.itemId || marcados.has(String(i.itemId)))"],
  ['sd', 'S', 'todo item com cadastro ganha campo (não só os marcados)', "filter((i) => !!i.itemId && marcados.has(String(i.itemId)))", "filter((i) => !!i.itemId)"],
  ['se', 'S', 'o texto leva o item sem série digitada', "return s.length ? `${l.nome}: ${s.join(', ')}` : '';", "return `${l.nome}: ${s.join(', ')}`;"],
  ['sf', 'S', 'o texto perde o campo geral', "...String(outros ?? '').split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean),", ""],
  ['sg', 'S', 'o texto vira uma linha só', "].join('\\n');", "].join(' | ');"],
  ['sh', 'S', 'o aviso aparece com nada digitado', "if (!n || recebido == null", "if (recebido == null"],
  ['si', 'S', 'o aviso aparece quando a contagem bate', "if (n === esperado) return '';", ""],
  ['sj', 'S', 'o aviso diz "séries" no singular errado', "${esperado === 1 ? 'série' : 'séries'}`;\n}", "séries`;\n}"],
  ['sk', 'S', 'o aviso aparece com a quantidade em branco, inválida ou negativa', "|| recebido == null || !Number.isFinite(recebido) || recebido < 0) return '';", ") return '';"],
  ['sl', 'S', 'a quantidade fracionada deixa de ser dita', "if (!Number.isInteger(esperado)) return", "if (false) return"],
];

const rodar = (env) => spawnSync(process.execPath, [path.join(AQUI, 'teste_recebimento_baixa_regras.mjs')], { env: { ...process.env, ...env }, encoding: 'utf8' });
const base = rodar({});
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, k, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const [arq, env] = ARQUIVOS[k];
  const n = fontes[k].split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ${arq} (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, arq.replace('.ts', `.${id}.ts`));
  fs.writeFileSync(copia, fontes[k].replace(de, () => para));
  const r = rodar({ [env]: copia });
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && (falhas > 0 || /Error/.test(r.stderr));
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
