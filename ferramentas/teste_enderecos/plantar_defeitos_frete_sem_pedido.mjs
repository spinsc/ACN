// Prova que `teste_frete_sem_pedido_regras.mjs` (16/12/2026) não é de enfeite: planta, um de cada vez, defeitos numa CÓPIA de src/FreteSemPedido.ts (em saida/copias_contratos/) e confere que o teste falha.
// Como rodar: node plantar_defeitos_frete_sem_pedido.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const TESTE = 'teste_frete_sem_pedido_regras.mjs';

const DEFEITOS = [
  ['aa', 'qualquer etapa entra', 'op.status_geral !== STATUS_COTACAO_FRETE || ', ''],
  ['ab', 'ignora a faixa da sessão', 'naFaixa.has(id) || ', ''],
  ['ac', 'um setor vê o do outro', ' || setorDaSeparacao(op) !== setor', ''],
  ['ad', 'pedido de outra OP conta', 'fretes.filter(f => String(f.vinculo_id) === id)', 'fretes'],
  ['ae', 'cancelado conta como pedido', 'if (ligados.some(f => f.status !== CANCELADO)) continue;', 'if (ligados.length) continue;'],
  ['af', 'com pedido vivo aparece assim mesmo', 'if (ligados.some(f => f.status !== CANCELADO)) continue;', ''],
  ['ag', 'pega o cancelado mais velho', 'texto(b.criado_em).localeCompare(texto(a.criado_em))', 'texto(a.criado_em).localeCompare(texto(b.criado_em))'],
  ['ah', 'ordem ao contrário', 'return saida.sort((a, b) => texto(a.op.opl).localeCompare(texto(b.op.opl)', 'return saida.sort((a, b) => texto(b.op.opl).localeCompare(texto(a.op.opl)'],
  ['ai', 'primeiro motivo em vez do último', 'partes[partes.length - 1].slice', 'partes[0].slice'],
  ['aj', 'a frase esconde o motivo', "${motivo ? ` (${motivo})` : ''} e não há outro", ' e não há outro'],
  ['ak', 'frete do cliente ganha botão', "if (s.op.frete_responsavel === 'FOB') return", 'if (false) return'],
  ['al', 'remessa ganha botão', 'if (temRemessa) return', 'if (false) return'],
  ['am', 'garantia sem aviso', "ehOpDeGarantia(o) ? 'GARANTIA — ' : ''", "''"],
  ['an', 'sem o complemento no endereço', 'destino_endereco: enderecoEmLinha(o) || null', 'destino_endereco: o.destino_logradouro || null'],
  ['ao', 'CEP sem formato', 'formatarCep(o.destino_cep) || null', 'o.destino_cep || null'],
  ['ap', 'sem data prevista', 'data_prevista: o.data_prevista_entrega || null', 'data_prevista: null'],
  ['aq', 'não copia o peso', 'peso_total: c?.peso_total ?? null', 'peso_total: null'],
  ['ar', 'ligado como OS errada', "vinculo_tipo: 'op_os'", "vinculo_tipo: 'opl'"],
  ['as', 'leva o recado de cancelamento', "p && !p.startsWith('Cancelado: ')", 'p'],
  ['at', 'sem aviso de peso', '(c ? observacoesDoCancelado(c) : AVISO_SEM_PESO) || null', '(c ? observacoesDoCancelado(c) : null) || null'],
  ['au', 'sem autor', 'criado_por_nome: por?.nome || null', 'criado_por_nome: null'],
  ['av', 'a pergunta promete peso que não tem', 's.cancelado && (s.cancelado.peso_total || s.cancelado.quantidade_volumes)', 's.cancelado'],
];

const original = path.resolve(AQUI, '../../src/FreteSemPedido.ts');
const fonte = fs.readFileSync(original, 'utf8').replace(/\r\n/g, '\n');
const rodar = (env) => spawnSync(process.execPath, [path.join(AQUI, TESTE)], { env: { ...process.env, ...env }, encoding: 'utf8' });
const base = rodar({});
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log(`sem defeito o teste passa (${base.stdout.trim().split('\n').pop()})`);

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `FreteSemPedido.${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar({ MODULO_SEMPEDIDO: copia });
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
// as cópias são só deste plantador: saem daqui para nada ficar solto
for (const f of fs.readdirSync(COPIAS)) if (/^FreteSemPedido\.[a-z]{2}\.ts$/.test(f)) fs.rmSync(path.join(COPIAS, f));
process.exit(naoPegos ? 1 : 0);
