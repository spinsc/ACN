// Prova que o teste das regras da saída conjunta (`teste_saida_conjunta_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/SaidaConjunta.ts
// e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_saida_conjunta.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/SaidaConjunta.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz, o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  ['sa', 'resposta que não é lista vira "nenhum grupo"', "if (!Array.isArray(resposta)) return { saidas: [], erro: RESPOSTA_ESTRANHA };", "if (!Array.isArray(resposta)) return { saidas: [], erro: '' };"],
  ['sb', 'grupo sem a lista de OPs passa', "|| !Array.isArray(g.membros)) return { saidas: [], erro: RESPOSTA_ESTRANHA };", ") return { saidas: [], erro: RESPOSTA_ESTRANHA };"],
  ['sc', 'estado desconhecido passa', "if (!estado || !Array.isArray(v.fretes)) return null;", "if (!Array.isArray(v.fretes)) return null;"],
  ['sd', 'a OP FOB embalada aparece como frete pronto', "return ehFob(m)\n        ? { texto: 'Embalada, esperando o grupo'", "return !ehFob(m)\n        ? { texto: 'Embalada, esperando o grupo'"],
  ['se', 'sem pedido de frete deixa de ser vermelho', "texto: 'Sem pedido de frete', familia: 'erro'", "texto: 'Sem pedido de frete', familia: 'atencao'"],
  ['sf', 'a pausada deixa de ser vermelha', "texto: 'Pausada pelo Comercial', familia: 'erro'", "texto: 'Pausada pelo Comercial', familia: 'atencao'"],
  ['sg', 'a cancelada passa a segurar o grupo', "const vivas = membrosDoGrupo(s).filter(m => m.estado !== 'fora');", 'const vivas = membrosDoGrupo(s);'],
  ['sh', 'a que já seguiu passa a segurar o grupo', "const faltam = vivas.filter(m => m.estado !== 'pronta' && m.estado !== 'seguiu');", "const faltam = vivas.filter(m => m.estado !== 'pronta');"],
  ['si', 'o grupo sai com OP faltando', "const podeSair = s.situacao === 'aberta' && faltam.length === 0 && vivas.some(m => m.estado === 'pronta');", "const podeSair = s.situacao === 'aberta' && vivas.some(m => m.estado === 'pronta');"],
  ['sj', 'o grupo que já saiu pode sair de novo', "const podeSair = s.situacao === 'aberta' && faltam.length === 0", "const podeSair = faltam.length === 0"],
  ['sk', 'só "seguiu" basta para sair', "&& vivas.some(m => m.estado === 'pronta');", ';'],
  ['sl', 'a OP tirada do grupo continua contando', "(s.situacao === 'aberta' ? s.membros.filter(m => m.no_grupo) : s.membros)", '(s.membros)'],
  ['sm', 'o grupo pronto deixa de pedir ação (vermelho)', "texto: `Grupo ${s.numero} pronto: registre a saída`, familia: 'erro'", "texto: `Grupo ${s.numero} pronto: registre a saída`, familia: 'info'"],
  ['sn', 'no grupo o frete sai em trânsito (não espera)', "(emGrupo ? STATUS_PRONTO_PARA_SAIR : 'Em Trânsito')", "('Em Trânsito')"],
  ['so', 'OP de adaptação passa a abrir a janela', "return FLUXOS_DA_SAIDA_CONJUNTA.includes(fluxoEfetivo(texto(op.tipo_projeto), texto(op.fluxo_entrega))) && ETAPAS_QUE_ENTRAM", 'return ETAPAS_QUE_ENTRAM'],
  ['sp', 'a OP que já saiu passa a abrir a janela', "&& ETAPAS_QUE_ENTRAM.includes(String(op.status_geral || ''));", ';'],
  ['sq', 'a excluída abre a janela', "if (!op || op.excluida_em) return false;", 'if (!op) return false;'],
  ['sr', 'uma OP só vira grupo', "if (quantas < MINIMO_DE_OPS)", 'if (quantas < 1)'],
  ['ss', 'mais de 30 OPs passam', "if (quantas > MAXIMO_DE_OPS)", 'if (quantas > 999)'],
  ['st', 'motivo curto passa', "String(motivo ?? '').trim().length < 5", "String(motivo ?? '').trim().length < 1"],
  ['su', 'remessa parcial passa na embalagem', "    x.parcial && 'mandar só parte das unidades',\n", ''],
  ['sv', 'item faltando passa na embalagem', "    x.comFaltando && 'mandar com item faltando',\n", ''],
  ['sw', 'a etapa "Aguardando Embalagem" sai da lista (diferente do banco)', "'Aguardando Almox', 'Aguardando Embalagem', 'Aguardando Cotacao Frete'];", "'Aguardando Almox', 'Aguardando Cotacao Frete'];"],
  ['sx', 'a lista deixa de pôr o mesmo cliente primeiro', "if (norm(c.cliente_nome) && norm(c.cliente_nome) === norm(base.cliente_nome)) return 0;", ''],
  ['sy', 'o aviso de mistura some', "return partes.length ? `Atenção:", "return false ? `Atenção:"],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_saida_conjunta_regras.mjs')], { env: { ...process.env, MODULO_SAIDA: modulo }, encoding: 'utf8' });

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
  const copia = path.join(COPIAS, `SaidaConjunta.${id}.ts`);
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
