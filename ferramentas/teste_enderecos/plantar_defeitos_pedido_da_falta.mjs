// Prova que o teste das regras do pedido da falta de OP (`teste_pedido_da_falta_regras.mjs`, Onda 2 do Almoxarifado, item 2.3) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de
// src/PedidoDaFaltaDaOp.ts e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_pedido_da_falta.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/PedidoDaFaltaDaOp.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

const DEFEITOS = [
  ['pa', 'a prioridade do pedido da falta deixa de ser "OP parada"', "export const PRIORIDADE_OP_PARADA = 'OP parada';", "export const PRIORIDADE_OP_PARADA = 'Alta';"],
  ['pb', 'a lista de prioridades perde a "OP parada"', "['Alta', 'Média', 'Baixa', PRIORIDADE_OP_PARADA] as const", "['Alta', 'Média', 'Baixa'] as const"],
  ['pc', 'a leitura da prioridade não reconhece a "OP parada"', "(Alta|Média|Baixa|OP parada)", "(Alta|Média|Baixa)"],
  ['pd', 'a leitura da prioridade aceita a linha no meio do texto', "/(?:^|\\n)Prioridade:\\s*(Alta", "/Prioridade:\\s*(Alta"],
  ['pe', 'a leitura da prioridade não aceita espaços depois dos dois pontos', "Prioridade:\\s*(Alta|Média|Baixa|OP parada)", "Prioridade: (Alta|Média|Baixa|OP parada)"],
  ['pf', 'as observações continuam com a linha da prioridade', ".filter((l) => !/^Prioridade:/.test(l)).join('\\n').trim();", ".join('\\n').trim();"],
  // pg (tirar a conferência do dia) é mutante EQUIVALENTE: um dia que estoura o mês sempre muda o mês, que a conferência do mês já pega — por isso não está na lista
  // ph (tirar a conferência do mês) também é EQUIVALENTE: com o ano e o dia conferidos, um mês que estoura muda o ano ou o dia
  ['pi', 'o dia do prazo anda com o fuso (usa new Date do texto)', "const dt = new Date(Date.UTC(Number(a), Number(me) - 1, Number(d)));", "const dt = new Date(String(valor)); dt.setHours(0,0,0,0);"],
  ['pj', 'o pedido não leva o número da OP', "return { titulo: `Falta para a OP ${opl} — ${String(item?.nome ?? '').trim()}`, opl,", "return { titulo: `Falta para a OP ${opl} — ${String(item?.nome ?? '').trim()}`, opl: '',"],
  ['pk', 'o pedido não leva o prazo da OP', "opl, prazo, prioridade: parada", "opl, prazo: null, prioridade: parada"],
  ['pl', 'o pedido sai sem prioridade', "prioridade: parada ? PRIORIDADE_OP_PARADA : ''", "prioridade: ''"],
  ['p52a', 'a "OP parada" volta a valer sem carro nem prazo', "prioridade: parada ? PRIORIDADE_OP_PARADA : ''", "prioridade: PRIORIDADE_OP_PARADA"],
  ['p52b', 'o carro que já chegou não conta', "|| String(op?.veiculo_chegou_em ?? '').trim() || ", "|| "],
  ['p52c', 'o carro previsto não conta', " || diaDoPrazo(op?.data_chegada_veiculo));", ");"],
  ['p52d', 'o prazo não conta', "!!(diaDoPrazo(op?.data_prevista_entrega) || ", "!!("],
  ['pm', 'o título esquece a OP', "titulo: `Falta para a OP ${opl} — ", "titulo: `Falta — "],
  ['pn', 'a observação esquece de dizer que foi automático', "'Requisição aberta automaticamente pelo controle de estoque — ninguém digitou.',", "'Requisição.',"],
  ['po', 'a observação esquece o cliente', "(${cliente})` : ''}: ` + (parada", "` : ''}: ` + (parada"],
  ['pp', 'a observação põe parênteses vazios sem cliente', "${cliente ? ` (${cliente})` : ''}", "${` (${cliente})`}"],
  ['pq', 'a observação não diz que a OP está sem prazo', "'A OP ainda não tem data de entrega: o pedido vai sem prazo.'", "''"],
  ['pr', 'a reposição da prateleira (sem OP) vira pedido de falta de OP', "p?.vinculo_tipo === 'estoque' && String(p?.opl ?? '').trim() !== ''", "p?.vinculo_tipo === 'estoque'"],
  ['ps', 'o pedido digitado pela OP vira pedido de falta de OP', "p?.vinculo_tipo === 'estoque' && String(p?.opl ?? '').trim() !== ''", "String(p?.opl ?? '').trim() !== ''"],
  ['pt', 'o pedido recebido continua contando', "['Recebido', 'Concluído', 'Descartada']", "['Concluído', 'Descartada']"],
  ['pu', 'o pedido descartado continua contando', "['Recebido', 'Concluído', 'Descartada']", "['Recebido', 'Concluído']"],
  ['pv', 'o nome antigo do recebido ("Concluído") continua contando', "['Recebido', 'Concluído', 'Descartada']", "['Recebido', 'Descartada']"],
  ['pw', 'a OP espera pedidos de outra OP', "&& String(p.opl).trim() === alvo &&", "&&"],
  ['px', 'a previsão aparece antes de o pedido ser comprado', "const previsao = comprado ? diaDoPrazo(p.data_prevista_recebimento) : null;", "const previsao = diaDoPrazo(p.data_prevista_recebimento);"],
  ['py', 'a previsão passou mas não vira atraso', "atrasado: !!previsao && previsao < hoje", "atrasado: false"],
  ['pz', 'a previsão de hoje já é atraso', "atrasado: !!previsao && previsao < hoje", "atrasado: !!previsao && previsao <= hoje"],
  ['qa', 'os pedidos saem fora de ordem', ".sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR'));", ";"],
  ['qb', 'o selo não diz a previsão do pedido', "${ultima ? `prev. ${dataBR(ultima).slice(0, 5)}` : 'em compra'}`;", "${'em compra'}`;"],
  ['qc', 'o selo de vários pedidos erra a contagem', "`${prefixo} ${lista.length} pedidos · ", "`${prefixo} ${lista.length + 1} pedidos · "],
  ['qd', 'o selo de vários pedidos usa a primeira chegada em vez da última', "const ultima = previsoes.length ? previsoes[previsoes.length - 1] : null;", "const ultima = previsoes.length ? previsoes[0] : null;"],
  ['qe', 'o selo esquece de contar os que ainda estão em compra', "emCompra ? `${emCompra} ainda em compra` : `o último", "false ? `${emCompra} ainda em compra` : `o último"],
  ['qe2', 'o selo promete data quando todos estão em compra', "emCompra === lista.length ? 'em compra' :", ""],
  ['qf', 'o selo de atraso não diz "Atrasado:"', "const prefixo = atrasado ? 'Atrasado:' : 'Aguardando';", "const prefixo = 'Aguardando';"],
  ['qg', 'a lista vazia devolve um selo em branco em vez de nada', "if (!lista.length) return null;", ""],
  ['qh', 'o detalhe esquece de dizer que a previsão passou', "${a.atrasado ? ' (a previsão passou)' : ''}", ""],
  ['qi', 'o detalhe esquece o item do pedido', "`${a.numero}${a.itens ? `: ${a.itens}` : ''} — ", "`${a.numero} — "],
  ['qj', 'o detalhe do pedido sem data de chegada diz "ainda em compra"', "a.comprado ? 'comprado, sem data de chegada' : `ainda em compra (${a.status})`", "`ainda em compra (${a.status})`"],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_pedido_da_falta_regras.mjs')], { env: { ...process.env, MODULO_PEDIDO_FALTA: modulo }, encoding: 'utf8' });

const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `PedidoDaFaltaDaOp.${id}.ts`);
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
