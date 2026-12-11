// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras da previsão de pagamento (P3a das contas a pagar, 10/12/2026) os pega
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_previsao_pagamento.cjs). O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/PrevisaoDePagamento.ts';
const defeitos = [
  // ── ler a resposta ──
  ['resposta sem lista vale como "nenhuma previsão"', "if (!ehObjeto(bruto) || !Array.isArray(bruto.previsoes)) return null;", "if (!ehObjeto(bruto)) return null; if (!Array.isArray(bruto.previsoes)) return { pode: false, hoje: null, inicio: null, previsoes: [] };"],
  ['linha ruim some calada', 'const p = lerPrevisao(b); if (!p) return null; previsoes.push(p);', 'const p = lerPrevisao(b); if (p) previsoes.push(p);'],
  ['valor vazio vira zero', "if (v == null || v === '') return null; const n = Number(v);", 'const n = Number(v ?? 0);'],
  ['sem empresa vira ACN', 'empresa: texto(b.empresa),', "empresa: texto(b.empresa) || 'ACN',"],
  ['dispensa sem id vale', "const dispensa = d && texto(d.id) ?", 'const dispensa = d ?'],
  // ── a condição ──
  ['cartão não é reconhecido', "if (/cart|carao|credito|debito/.test(s)) return { tipo: 'cartao' };", ''],
  ['à vista não é reconhecido', "if (/vista|antecipad|c\\/\\s*apres|contra\\s*-?\\s*apres|na entrega|\\bpix\\b/.test(s)) return { tipo: 'a_vista' };", ''],
  ['"3x" vira 3 dias', "if (/\\d+\\s*x\\b/.test(s)) return { tipo: 'nao_lida' };", ''],
  ['uma data escrita vira dias', ' || nums.some(n => n > MAXIMO_DE_DIAS)', ''],
  ['a entrada some', "const dias = /entrada|sinal/.test(s) && nums[0] !== 0 ? [0, ...nums] : nums;", 'const dias = nums;'],
  ['vazio vira "não lida"', "if (!s) return { tipo: 'sem' };", "if (!s) return { tipo: 'nao_lida' };"],
  ['mais de 24 parcelas passa', ' || nums.length > MAXIMO_DE_PARCELAS_PREVISTAS', ''],
  // ── as parcelas ──
  ['a base prefere o previsto ao recebido', 'const base = p.data_recebimento || p.data_prevista || null;', 'const base = p.data_prevista || p.data_recebimento || null;'],
  ['o resto dos centavos vai para a primeira', 'centavos: i === dias.length - 1 ? total - cada * (dias.length - 1) : cada,', 'centavos: i === 0 ? total - cada * (dias.length - 1) : cada,'],
  ['o resto dos centavos se perde', 'centavos: i === dias.length - 1 ? total - cada * (dias.length - 1) : cada,', 'centavos: cada,'],
  ['os dias não são somados à base', 'dia: base ? somarDiasAoDia(base, d) : null,', 'dia: base,'],
  ['sem valor não é marcado', 'semValor: p.valor == null };', 'semValor: false };'],
  // ── prazo e selos ──
  ['o dia de hoje vira "data passou"', "if (d < 0) return 'atrasada';", "if (d <= 0) return 'atrasada';"],
  ['a semana vai a 8 dias', "if (d <= 7) return 'semana';", "if (d <= 8) return 'semana';"],
  ['o mês vai a 31 dias', "if (d <= 30) return 'mes';", "if (d <= 31) return 'mes';"],
  ['sem empresa não é vermelho', "if (!p.empresa) s.push({ texto: 'Sem empresa', familia: 'erro' });", "if (!p.empresa) s.push({ texto: 'Sem empresa', familia: 'atencao' });"],
  ['data passou não avisa', "  if (d.parcelas.some(x => prazoDaParcela(x.dia, hoje) === 'atrasada')) s.push({ texto: 'A data passou e a nota não chegou', familia: 'erro' });\n", ''],
  ['a dispensada leva todos os selos', "  if (p.dispensa) { s.push({ texto: 'Dispensada', familia: 'neutro' }); return s; }\n", "  if (p.dispensa) { s.push({ texto: 'Dispensada', familia: 'neutro' }); }\n"],
  ['cartão não avisa', "  if (d.condicao.tipo === 'cartao') s.push({ texto: 'Cartão: confira a fatura', familia: 'atencao' });\n", ''],
  // ── os números ──
  ['a dispensada entra nas contas', "    if (p.dispensa) { r.dispensadas += 1; continue; }\n", "    if (p.dispensa) { r.dispensadas += 1; }\n"],
  ['o sem empresa vira ACN nas contas', "const chave = p.empresa || '';", "const chave = p.empresa || 'ACN';"],
  ['o mês não conta a semana', "else if (z === 'semana') { somar(r.semana, x.centavos); somar(r.mes, x.centavos); }", "else if (z === 'semana') { somar(r.semana, x.centavos); }"],
  ['o mês não conta o hoje', "else if (z === 'hoje') { somar(r.hoje, x.centavos); somar(r.mes, x.centavos); }", "else if (z === 'hoje') { somar(r.hoje, x.centavos); }"],
  ['o pedido de dois fornecedores conta duas vezes', 'r.pedidos = pedidos.size;', 'r.pedidos = ps.filter(p => !p.dispensa).length;'],
  ['"sem condição" não conta para conferir', "if (d.condicao.tipo === 'nao_lida' || d.condicao.tipo === 'sem') r.naoLidas += 1;", "if (d.condicao.tipo === 'nao_lida') r.naoLidas += 1;"],
  // ── filtro, busca e ordem ──
  ['"Todas" traz a dispensada', "  if (p.dispensa) return false;\n  const d = desenhoDaPrevisao(p);\n  const prazos", "  const d = desenhoDaPrevisao(p);\n  const prazos"],
  ['"Sem empresa" traz todas', "case 'sem_empresa': return !p.empresa;", "case 'sem_empresa': return true;"],
  ['a busca não tira o acento', "const semAcento = (s: string) => s.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();", "const semAcento = (s: string) => s.toLowerCase();"],
  ['a busca não acha o CNPJ', " || (digitos.length >= 4 && (p.cnpj || '').includes(digitos))", ''],
  ['sem data vem primeiro', "desenhoDaPrevisao(p).parcelas[0]?.dia || '9999-12-31'", "desenhoDaPrevisao(p).parcelas[0]?.dia || '0000-01-01'"],
  // ── dispensar ──
  ['motivo de 4 letras passa', 'export const MOTIVO_MINIMO_DA_DISPENSA = 5;', 'export const MOTIVO_MINIMO_DA_DISPENSA = 4;'],
  ['lista velha não pede reler', "export const CODIGOS_DA_PREVISAO_QUE_PEDEM_RELER = ['PV003', 'PV004', 'PV005'];", "export const CODIGOS_DA_PREVISAO_QUE_PEDEM_RELER = ['PV003'];"],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    total++;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_previsao_pagamento.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
