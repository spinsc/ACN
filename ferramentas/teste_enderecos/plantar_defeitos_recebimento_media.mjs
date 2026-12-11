// Prova que o teste das regras de média prioridade do recebimento (`teste_recebimento_media_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de
// propósito numa CÓPIA de src/RecebimentoFila.ts, src/RecebimentoDestino.ts, src/RecebimentoEtiquetas.ts ou src/RecebidosDoDia.ts e confere que o teste
// FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_recebimento_media.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(AQUI, '../../src');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const ARQUIVOS = {
  F: ['RecebimentoFila.ts', 'MODULO_RECEBIMENTO_FILA'],
  D: ['RecebimentoDestino.ts', 'MODULO_RECEBIMENTO_DESTINO'],
  E: ['RecebimentoEtiquetas.ts', 'MODULO_RECEBIMENTO_ETIQUETAS'],
  R: ['RecebidosDoDia.ts', 'MODULO_RECEBIDOS_DO_DIA'],
};
const fontes = Object.fromEntries(Object.entries(ARQUIVOS).map(([k, [arq]]) => [k, fs.readFileSync(path.join(SRC, arq), 'utf8').replace(/\r\n/g, '\n')]));

// id, arquivo, o que o defeito faz, o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  ['sa', 'F', 'uma linha só já pode', 'if (dados.length < 2) return', 'if (dados.length < 1) return'],
  ['sb', 'F', 'fornecedores diferentes podem', 'if (nomes.length > 1) {', 'if (nomes.length > 99) {'],
  ['sc', 'F', 'o nome do fornecedor passa a contar acento e maiúscula', "const nomes = [...new Set(dados.map((d) => normal(d.fornecedor).trim()))];", "const nomes = [...new Set(dados.map((d) => d.fornecedor))];"],
  ['sd', 'F', 'linha sem fornecedor entra', "if (dados.some((d) => !normal(d.fornecedor).trim())) return", "if (false) return"],
  ['se', 'F', 'o título da sequência troca os números', 'Recebimento em sequência: ${posicao} de ${total}', 'Recebimento em sequência: ${total} de ${posicao}'],
  ['sf', 'F', 'o motivo repete o fornecedor', 'if (!vistos.has(k)) { vistos.add(k); escritos.push(d.fornecedor.trim()); }', 'escritos.push(d.fornecedor.trim());'],
  ['da', 'D', 'reposição de estoque perde o destino', "if (tipo.startsWith('estoque')) return { setor: 'Almoxarifado'", "if (tipo.startsWith('zzz')) return { setor: 'Almoxarifado'"],
  ['db', 'D', 'OP não lida vira Almoxarifado calado', "if (!setores || !setores.length) return { setor: 'Quem separa a OP', detalhe: `${op} — não consegui ler a OP para saber se é o Almoxarifado ou o Telecom`, certo: false };", "if (!setores || !setores.length) return { setor: 'Almoxarifado', detalhe: op, certo: true };"],
  ['dc', 'D', 'OP de dois setores vira "certo"', "confira com o PCP de quem é este item`, certo: false };", "confira com o PCP de quem é este item`, certo: true };"],
  ['dd', 'D', 'OP de dois setores fica só com o primeiro', "return { setor: setores.join(' ou '),", "return { setor: setores[0],"],
  ['de', 'D', 'pedido antigo só com o número da OP deixa de ser de OP', "if (tipo === 'op' || (!tipo && opl)) {", "if (tipo === 'op') {"],
  ['df', 'D', 'OS vai para o Comercial', "if (tipo === 'os') return { setor: 'SAC'", "if (tipo === 'os') return { setor: 'Comercial'"],
  ['dg', 'D', 'PV vai para o SAC', "if (tipo === 'pv') return { setor: 'Comercial'", "if (tipo === 'pv') return { setor: 'SAC'"],
  ['dh', 'D', 'demanda geral sem quem pediu vira "certo"', "o pedido não diz quem pediu: confira com o Compras`, certo: false };", "o pedido não diz quem pediu: confira com o Compras`, certo: true };"],
  ['di', 'D', 'a demanda geral esquece quem pediu', 'if (quem) return { setor: quem,', 'if (false) return { setor: quem,'],
  ['dj', 'D', 'o item da Engenharia segue o pedido', "if (!titulos.length) return base;", "return base;"],
  ['dk', 'D', 'a frase da linha esquece a Engenharia', "if (!itensDaEngenharia || base.setor === 'Engenharia') return base.setor;", "return base.setor;"],
  ['dl', 'D', 'a espera deixa de olhar a posição', "String(x.item?.chave ?? '') === `i${item.indice}` && ", ''],
  ['dm', 'D', 'a espera deixa de olhar o nome', " && String(x.item?.nome ?? '').trim().toLowerCase() === nome", ''],
  ['dn', 'D', 'títulos repetidos da Engenharia aparecem duas vezes', 'const titulos = [...new Set((esperasDoItem || []).map(limpo).filter(Boolean))];', 'const titulos = (esperasDoItem || []).map(limpo).filter(Boolean);'],
  ['ea', 'E', 'a folha leva 9 etiquetas', 'export const ETIQUETAS_POR_FOLHA = 8;', 'export const ETIQUETAS_POR_FOLHA = 9;'],
  ['eb', 'E', 'a última folha também quebra página', "class=\"folha${i < folhas.length - 1 ? ' quebra' : ''}\"", "class=\"folha quebra\""],
  ['ec', 'E', 'a etiqueta deixa de escapar o texto', "const esc = (v: unknown) => String(v ?? '').replace(/[&<>\"']/g,", "const esc = (v: unknown) => String(v ?? '').replace(/[]/g,"],
  ['ed', 'E', 'o "confira" some', "${e.confira ? ' <b>(confira)</b>' : ''}", ''],
  ['ee', 'E', 'a etiqueta esquece a NF', "NF ${e.nf ? esc(e.nf) : '__________'}", "NF __________"],
  ['ef', 'E', 'pedido sem itens fica sem etiqueta', 'if (!a.itens.length) {', 'if (false) {'],
  ['eg', 'E', 'o item leva o destino do pedido, não o dele', 'levarPara: i.destino.setor', 'levarPara: a.destino.setor'],
  ['eh', 'E', 'o "confira" vale ao contrário', 'confira: !i.destino.certo', 'confira: i.destino.certo'],
  ['ra', 'R', 'o lote parcial vira "confere"', "if (/^lote parcial:/i.test(texto(m.descricao))) return 'parcial';", ''],
  ['rb', 'R', 'o registro sem pedido vira "confere"', "if (!texto(m.pedido_compra_id)) return 'avulso';", ''],
  ['rc', 'R', 'a divergência vira "confere"', "return m.nf_conferida === false ? 'divergencia' : 'confere';", "return 'confere';"],
  ['rd', 'R', 'sem a marca, vira divergência', "return m.nf_conferida === false ? 'divergencia' : 'confere';", "return m.nf_conferida ? 'confere' : 'divergencia';"],
  ['re', 'R', 'a hora sai em UTC', "timeZone: 'America/Sao_Paulo', ", "timeZone: 'UTC', "],
  ['rf', 'R', 'a NF com zeros conta como outra nota', "const numeroDaNota = (nf: string) => nf.replace(/\\D/g, '').replace(/^0+/, '');", "const numeroDaNota = (nf: string) => nf.replace(/\\D/g, '');"],
  ['rg', 'R', 'as notas de fornecedores diferentes com o mesmo número viram uma', "`${normal(r.fornecedor)}|${numeroDaNota(r.nf)}`", "numeroDaNota(r.nf)"],
  ['rh', 'R', 'o dia no futuro vale', "(diaExiste(v) && v <= hoje)", "diaExiste(v)"],
  ['ri', 'R', 'o dia que não existe vale', "return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;", "return true;"],
  ['rj', 'R', 'o filtro inválido não vira hoje', "(v !== 'hoje' && diaDoFiltroValido(v, hoje) ? v : hoje)", "(v !== 'hoje' ? v : hoje)"],
  ['rk', 'R', 'o dia anterior vira o seguinte', 'return new Date(Date.UTC(a, m - 1, d - 1)).toISOString().slice(0, 10);', 'return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);'],
  ['rl', 'R', 'o intervalo do dia sai em UTC', 'return { de: `${dia}T00:00:00-03:00`, ate: `${amanha}T00:00:00-03:00` };', 'return { de: `${dia}T00:00:00Z`, ate: `${amanha}T00:00:00Z` };'],
  ['rm', 'R', 'a folha do dia deixa de dizer o dia da chegada', "${x.diaDaChegada && x.diaDaChegada !== dia ? `<div class=\"f\">chegou em ${esc(diaBr(x.diaDaChegada))}</div>` : ''}", ''],
  ['rn', 'R', 'as fotos se perdem', "fotos: Array.isArray(m.fotos) ? (m.fotos as unknown[]).map(texto).filter(Boolean) : [],", "fotos: [],"],
  ['ro', 'R', 'quem registrou some quando falta o nome', "quem: texto(m.criado_por_nome) || texto(m.criado_por),", "quem: texto(m.criado_por_nome),"],
];

const rodar = (env) => spawnSync(process.execPath, [path.join(AQUI, 'teste_recebimento_media_regras.mjs')], { env: { ...process.env, ...env }, encoding: 'utf8' });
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
