// Prova que `teste_lista_da_onda_regras.mjs` (item 5.10, 15/12/2026) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/ListaDaOnda.ts ou src/EtiquetaDaCaixa.ts
// e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco.
// Como rodar: node plantar_defeitos_lista_da_onda.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const TESTE = 'teste_lista_da_onda_regras.mjs';

const ONDA = 'ListaDaOnda', ETQ = 'EtiquetaDaCaixa';
const VARIAVEL = { [ONDA]: 'MODULO_LISTA_DA_ONDA', [ETQ]: 'MODULO_ETIQUETA_DA_CAIXA' };

const DEFEITOS = [
  ['aa', ONDA, 'não desconta o que já está separado', 'const aPegar = arred((Number(i.planejado) || 0) - separado);', 'const aPegar = arred(Number(i.planejado) || 0);'],
  ['ab', ONDA, 'separado a mais vira quantidade negativa', 'if (aPegar <= 0) continue;', 'if (aPegar === 0) continue;'],
  ['ac', ONDA, 'o total fica com a última OP em vez de somar', 'linha.total = arred(linha.total + aPegar);', 'linha.total = arred(aPegar);'],
  ['ad', ONDA, 'a repartição não anota a OP', 'linha.porOp.push({ opl: numero, quantidade: aPegar });', 'if (!linha.porOp.length) linha.porOp.push({ opl: numero, quantidade: aPegar });'],
  ['ae', ONDA, 'a OP sem lista não é nomeada', "if (!itens.length) { onda.semLista.push(numero); continue; }", 'if (!itens.length) continue;'],
  ['af', ONDA, 'a linha só com espaços conta como item', ".filter(i => String(i.nome || '').trim());", ".filter(i => String(i.nome || ''));"],
  ['ag', ONDA, 'a OP toda separada não aparece como tal', 'if (!falta) onda.completas.push(numero);', 'if (!falta && !salvo) onda.completas.push(numero);'],
  ['ah', ONDA, 'a separação salva não é avisada', 'if (salvo) onda.comSeparacaoSalva.push(numero);', 'if (salvo && !falta) onda.comSeparacaoSalva.push(numero);'],
  ['ai', ONDA, 'a soma de decimais deixa sobra', 'const arred = (n: number) => Math.round(n * 10000) / 10000;', 'const arred = (n: number) => n;'],
  ['aj', ONDA, 'os itens para ler o endereço vêm repetidos', 'export const itensDaOnda = (onda: Onda): string[] => [...new Set(onda.linhas.map(l => l.itemId).filter(Boolean))];', 'export const itensDaOnda = (onda: Onda): string[] => onda.linhas.map(l => l.itemId).filter(Boolean);'],
  ['ak', ONDA, 'a ordem ignora o endereço', 'return [...linhas].sort((a, b) => compararLocais(locais[a.itemId], locais[b.itemId]) || a.nome', 'return [...linhas].sort((a, b) => a.nome'],
  ['al', ONDA, 'a ordem mexe na lista de entrada', 'return [...linhas].sort(', 'return (linhas as LinhaDaOnda[]).sort('],
  ['am', ONDA, 'quem leva a mesma quantidade não é juntado', 'const g = grupos.find(x => x.quantidade === p.quantidade);', 'const g = undefined as { ops: string[] } | undefined;'],
  ['an', ONDA, 'o nome do item entra no papel sem proteção', '<td class="nome">${esc(l.nome)}</td>', '<td class="nome">${l.nome}</td>'],
  ['ao', ONDA, 'o papel não mostra quanto vai em cada OP', '<td class="rep">${esc(reparticao(l.porOp))}</td>', '<td class="rep"></td>'],
  ['ap', ONDA, 'o papel não diz quais ficaram sem lista', "onda.semLista.length ? `<b>Sem lista de material, não entram nesta lista:</b> ${esc(onda.semLista.join(', '))}` : '',", "'',"],
  ['aq', ONDA, 'o aviso dos endereços não lidos some', "opcoes.semEnderecos ? '<b>Os endereços de prateleira não foram lidos:</b> a lista está em ordem de nome.' : '',", "'',"],
  ['ar', ONDA, 'a coluna do endereço aparece mesmo sem endereço', 'const temLocal = linhas.some(l => locais[l.itemId]);', 'const temLocal = true;'],
  ['as', ONDA, 'grupo parcialmente marcado conta como todo marcado', "return n === 0 ? 'nenhuma' : n === ids.length ? 'todas' : 'algumas';", "return n === 0 ? 'nenhuma' : 'todas';"],
  ['at', ONDA, 'marcar um grupo apaga as outras marcas', 'const novo = new Set(marcadas);', 'const novo = new Set<string>();'],
  ['ea', ETQ, 'a data passa pelo fuso e muda de dia', "return /^\\d{4}-\\d{2}-\\d{2}/.test(t) ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}` : '';", "return t ? new Date(t).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '';"],
  ['eb', ETQ, 'o veículo fica sem a placa', "veiculo: [o.modelo, o.placa].filter(Boolean).map(String).join(' · '),", 'veiculo: String(o.modelo || \'\'),'],
  ['ec', ETQ, 'o número da OP entra sem proteção', '<div class="op">${esc(e.opl)}</div>', '<div class="op">${e.opl}</div>'],
  ['ed', ETQ, 'some o campo do volume', '<div class="vol">Volume ______ de ______</div>', ''],
  ['ee', ETQ, 'cabe uma etiqueta a mais por folha e ela se perde', 'export const ETIQUETAS_DE_CAIXA_POR_FOLHA = 8;', 'export const ETIQUETAS_DE_CAIXA_POR_FOLHA = 9;'],
  ['ef', ETQ, 'a última folha também quebra a página', "${i < folhas.length - 1 ? ' quebra' : ''}", "${' quebra'}"],
  ['eg', ETQ, 'a linha de entrega vazia não deixa espaço para escrever', "${esc(e.prazo) || '___/___/______'}", '${esc(e.prazo)}'],
];

const original = (nome) => path.resolve(AQUI, '../../src', `${nome}.ts`);
const fontes = Object.fromEntries([ONDA, ETQ].map(n => [n, fs.readFileSync(original(n), 'utf8').replace(/\r\n/g, '\n')]));
const rodar = (env) => spawnSync(process.execPath, [path.join(AQUI, TESTE)], { env: { ...process.env, ...env }, encoding: 'utf8' });
const base = rodar({});
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log(`sem defeito o teste passa (${base.stdout.trim().split('\n').pop()})`);

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, arquivo, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fontes[arquivo].split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `${arquivo}.${id}.ts`);
  fs.writeFileSync(copia, fontes[arquivo].replace(de, () => para));
  const r = rodar({ [VARIAVEL[arquivo]]: copia });
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
// as cópias são só deste plantador: saem daqui para nada ficar solto
for (const f of fs.readdirSync(COPIAS)) if (/^(ListaDaOnda|EtiquetaDaCaixa)\.[a-z]{2}\.ts$/.test(f)) fs.rmSync(path.join(COPIAS, f));
process.exit(naoPegos ? 1 : 0);
