// Prova que o teste das regras do recebimento parcial e da fila (`teste_recebimento_lotes_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de
// propósito numa CÓPIA de src/RecebimentoLotes.ts, src/RecebimentoFila.ts, src/RecebimentoImpressao.ts ou src/RecebimentoNoHistorico.ts e confere que o teste
// FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_recebimento_lotes.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(AQUI, '../../src');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const ARQUIVOS = {
  L: ['RecebimentoLotes.ts', 'MODULO_RECEBIMENTO_LOTES'],
  F: ['RecebimentoFila.ts', 'MODULO_RECEBIMENTO_FILA'],
  P: ['RecebimentoImpressao.ts', 'MODULO_RECEBIMENTO_IMPRESSAO'],
  H: ['RecebimentoNoHistorico.ts', 'MODULO_RECEBIMENTO_HISTORICO'],
};
const fontes = Object.fromEntries(Object.entries(ARQUIVOS).map(([k, [arq]]) => [k, fs.readFileSync(path.join(SRC, arq), 'utf8').replace(/\r\n/g, '\n')]));

// id, arquivo, o que o defeito faz, o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  ['la', 'L', 'lote sem NF passa', "|| !String(l.numero_nf ?? '').trim() ", ''],
  ['lb', 'L', 'lote de quantidade zero passa', '|| !(quantidade > 0)) return null;', ') return null;'],
  ['lc', 'L', 'item com posição negativa entra', '&& Number(x.posicao) >= 0 ', ''],
  ['ld', 'L', 'o lote encerrado continua contando', ' && !l.encerrado_em && ', ' && '],
  ['le', 'L', 'com vários fornecedores, o lote de outra cotação conta', "l.cotacao_id && entrega?.cotacao_id ? l.cotacao_id === String(entrega.cotacao_id) : normal(l.fornecedor) === normal(entrega?.fornecedor)", 'true'],
  ['lf', 'L', 'os lotes saem fora de ordem', ".sort((a, b) => a.dia.localeCompare(b.dia) || a.criado_em.localeCompare(b.criado_em));", ';'],
  ['lg', 'L', 'a soma deixa de ser em milésimos', 'const somar = (a: number, b: number) => (mil(a) + mil(b)) / 1000;', 'const somar = (a: number, b: number) => a + b;'],
  ['lh', 'L', 'o que falta pode ficar negativo', 'esperado: Math.max(0, (mil(i.esperado) - mil(ja)) / 1000)', 'esperado: (mil(i.esperado) - mil(ja)) / 1000'],
  ['li', 'L', 'o que falta deixa de descontar o lote', 'esperado: Math.max(0, (mil(i.esperado) - mil(ja)) / 1000)', 'esperado: i.esperado'],
  ['lj', 'L', 'lote vazio (nada chegou) passa', "if (!(Number(c.total) > 0)) return 'Informe o que chegou", "if (false) return 'Informe o que chegou"],
  ['lk', 'L', 'lote com item a mais passa', 'if (aMais.length) return', 'if (false) return'],
  ['ll', 'L', 'lote com tudo o que faltava passa (devia ser Confere)', "if (!c.linhas.some((l) => l.diferenca < 0)) return 'Chegou tudo", "if (false) return 'Chegou tudo"],
  ['lm', 'L', 'lote com campo vazio passa', 'if (basico) return basico;', ''],
  ['ln', 'L', 'sem lista: quantidade zero passa', 'quantidade <= 0) return', 'quantidade < 0) return'],
  ['lo', 'L', 'sem lista: a mais passa', 'if (falta != null && mil(quantidade) > mil(falta)) return', 'if (false) return'],
  ['lp', 'L', 'item que não chegou entra no lote', '.filter((l) => Number(l.recebido) > 0)', '.filter((l) => l.recebido != null)'],
  ['lq', 'L', 'NF repetida aparece duas vezes', "if (!t || vistas.has(t.toLowerCase())) continue;", 'if (!t) continue;'],
  ['lr', 'L', 'a NF de agora fica de fora', "for (const nf of [...(lotes || []).map((l) => l.numero_nf), nfAgora])", "for (const nf of [...(lotes || []).map((l) => l.numero_nf)])"],
  ['ls', 'L', 'o histórico perde o comprado de verdade', 'comprado: it.comprado ?? it.esperado', 'comprado: it.esperado'],
  ['lt', 'L', 'o total final esquece os lotes', 'somar(totalDosLotes(lotes), Number(agora) || 0)', 'Number(agora) || 0'],
  ['lu', 'L', 'a divergência depois do lote esquece o que já chegou', 'if (!jaChegou(l)) return fraseDaLinha(l);', 'return fraseDaLinha(l);'],
  ['fa', 'F', 'a coletada vira atrasada', 'export const estaAtrasada = (d: DadosDaLinha, hoje: string) => !d.coletada && ', 'export const estaAtrasada = (d: DadosDaLinha, hoje: string) => '],
  ['fb', 'F', 'a de hoje vira atrasada', '!!d.previsao && d.previsao < hoje;', '!!d.previsao && d.previsao <= hoje;'],
  ['fc', 'F', 'os 7 dias pegam a atrasada', "!!d.previsao && d.previsao >= hoje && d.previsao <= somarDias(hoje, 7)", "!!d.previsao && d.previsao <= somarDias(hoje, 7)"],
  ['fd', 'F', 'os 7 dias viram 8', 'd.previsao <= somarDias(hoje, 7)', 'd.previsao <= somarDias(hoje, 8)'],
  ['fe', 'F', 'o filtro de parciais deixa de filtrar', "case 'parciais': return d.parcial;", "case 'parciais': return true;"],
  ['ff', 'F', 'o filtro desconhecido esconde tudo', 'default: return true;', 'default: return false;'],
  ['fg', 'F', 'sem previsão vai para o começo', 'if (!a.previsao !== !b.previsao) return a.previsao ? -1 : 1;', 'if (!a.previsao !== !b.previsao) return a.previsao ? 1 : -1;'],
  ['fh', 'F', 'a ordem muda a lista recebida', 'return [...lista].sort(cmp);', 'return lista.sort(cmp);'],
  ['fi', 'F', 'a busca deixa de olhar o código antigo', 'd.numeroOc, d.codigoAntigo, d.fornecedor', 'd.numeroOc, d.fornecedor'],
  ['fj', 'F', 'a busca vale com UMA palavra só', 'return palavras.every((p) => texto.includes(p));', 'return palavras.some((p) => texto.includes(p));'],
  ['fk', 'F', 'chave com dígito errado vale', 'if (digitos.length !== 44 || !chaveValida(digitos)) return null;', 'if (digitos.length !== 44) return null;'],
  ['fl', 'F', 'texto com letras vira chave', "if (/[a-z]/i.test(t.replace(/^nfe/i, ''))) return null;", ''],
  ['fm', 'F', 'o número da nota sai da posição errada', 'numero: Number(digitos.slice(25, 34))', 'numero: Number(digitos.slice(24, 33))'],
  ['fn', 'F', 'o CNPJ sai da posição errada', 'cnpj: digitos.slice(6, 20)', 'cnpj: digitos.slice(4, 18)'],
  ['fo', 'F', 'a quase chave deixa de avisar', 'return digitos.length >= 40 && !lerChaveDaNfe(texto);', 'return false;'],
  ['fp', 'F', 'a chave acha qualquer fornecedor', 'return lista.filter((t) => nomes.has(normal(dados(t).fornecedor).trim()));', 'return nomes.size ? lista : [];'],
  ['pa', 'P', 'o nome do fornecedor sai sem escapar', '<b>Fornecedor:</b> ${esc(f.fornecedor)', '<b>Fornecedor:</b> ${(f.fornecedor)'],
  ['pb', 'P', 'a folha perde as colunas do lote', "${comLotes ? '<th class=\"q\">Comprado</th><th class=\"q\">Já chegou</th>' : ''}", ''],
  ['pc', 'P', 'a folha perde o aviso do lote', "${f.lotes ? `<div class=\"aviso\">Já chegou parte desta entrega", "${false ? `<div class=\"aviso\">Já chegou parte desta entrega"],
  ['pd', 'P', 'a quebra de página vai também na última folha', "${n < total ? ' quebra' : ''}", " quebra"],
  ['pe', 'P', 'o pedido sem lista perde a linha da quantidade', "${linhas || semItens || `<tr>", "${linhas || `<tr>"],
  ['pf', 'P', 'a folha perde o espaço da assinatura', 'Conferido por ___', 'Visto ___'],
  ['ha', 'H', 'o lote vira avanço de etapa', "if (d.parcial) {", "if (false) {"],
  ['hb', 'H', 'o final deixa de dizer os lotes que somou', ' Somando os lotes que já tinham chegado (', ' Lotes ('],
];

const rodar = (env) => spawnSync(process.execPath, [path.join(AQUI, 'teste_recebimento_lotes_regras.mjs')], { env: { ...process.env, ...env }, encoding: 'utf8' });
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
