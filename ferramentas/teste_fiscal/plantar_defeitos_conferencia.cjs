// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras da conferência nota × pedido (E7) os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_conferencia.cjs).
// Cada defeito diz o nome, o trecho que existe e o trecho estragado. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/ComprasConferencia.ts';
const defeitos = [
  // ── o número que a Logística digita ──
  ['a primeira nota de várias não vale', "t = t.split(' / ')[0];", ''],
  ['a série entra no número', 's[eé]rie[\\s\\S]*$', 'zzzzzz'],
  ['"série" com acento não é reconhecida', 's[eé]rie', 'serie'],
  ['mais de 9 dígitos passa', 'if (!so || so.length > 9) return null;', 'if (!so) return null;'],
  ['os zeros da frente ficam', ".replace(/^0+/, '')", ''],
  // ── ler a resposta ──
  ['situação desconhecida passa', ' || !eSituacao(x.situacao)', ''],
  ['linha sem pedido passa', "typeof x.pedido_id !== 'string' || ", ''],
  ['valor ausente vira zero', '? null : Number(v));', '? 0 : Number(v));'],
  ['quantidade desconhecida vira "igual"', ": 'nao_conferida', empresa_diferente", ": 'igual', empresa_diferente"],
  ['nota nula fica na lista', '.filter((n): n is NotaDaLinha => !!n)', ''],
  ['conferência sem tolerância passa', ' || numero(data.tolerancia_pct) == null) return { conferencia: null', ') return { conferencia: null'],
  ['linha ruim some calada', 'linhas.some(l => !l)', 'false'],
  ['candidatas sem a entrega passam', ' || !eObjeto(data.entrega)) return { candidatas: null', ') return { candidatas: null'],
  ['a ligação à mão vira automática', "x.origem === 'manual' ? 'manual' : 'automatica'", "'automatica'"],
  ['a nota cancelada não é lida', 'cancelada: x.cancelada === true', 'cancelada: false'],
  ['a nota dividida não é lida', 'compartilhada: x.compartilhada === true', 'compartilhada: false'],
  ['a empresa diferente não é lida', 'empresa_diferente: x.empresa_diferente === true', 'empresa_diferente: false'],
  // ── textos ──
  ['acima e abaixo trocados', "d > 0 ? 'acima' : 'abaixo'", "d > 0 ? 'abaixo' : 'acima'"],
  ['o valor igual não é dito', "if (d === 0) return 'o valor da nota é igual ao do pedido';", ''],
  ['a porcentagem perde o sinal', "v > 0 ? '+' : v < 0 ? '−' : ''", "''"],
  ['o "fora" diz "dentro"', 'Fora da tolerância de ${pct', 'Dentro da tolerância de ${pct'],
  ['a nota dividida não é explicada', 'l.notas.some(n => n.compartilhada)', 'false'],
  ['aviso desconhecido vira texto vazio', "?? '').filter(Boolean);", "?? '');"],
  // ── o que merece olhar, a ordem e o filtro ──
  ['a nota cancelada não pede olhar', " || l.situacao === 'nota_cancelada'", ''],
  ['"dentro" vem primeiro', "['fora', 'atencao', 'nota_cancelada', 'nao_conferivel', 'sem_nota', 'dentro']", "['dentro', 'fora', 'atencao', 'nota_cancelada', 'nao_conferivel', 'sem_nota']"],
  ['o mais perto do valor vem na frente', 'Math.abs(b.diferenca_pct ?? 0) - Math.abs(a.diferenca_pct ?? 0)', 'Math.abs(a.diferenca_pct ?? 0) - Math.abs(b.diferenca_pct ?? 0)'],
  ['o recebimento mais velho vem na frente', 'return da < db ? 1 : -1;', 'return da < db ? -1 : 1;'],
  ['"para olhar" mostra o que NÃO pede olhar', '!precisaDeOlhar(l)', 'precisaDeOlhar(l)'],
  ['"todos" não mostra nada', "f.situacao !== 'todas' && l.situacao !== f.situacao", 'l.situacao !== f.situacao'],
  ['o filtro de comprado e recebido some', "if (f.momento !== 'todos' && l.status_compra !== f.momento) return false;", ''],
  ['a busca de várias palavras vale por qualquer uma', 'termo.split(/\\s+/).every(p => palheiro.includes(p))', 'termo.split(/\\s+/).some(p => palheiro.includes(p))'],
  ['a busca não ignora acento', "String(s ?? '').normalize('NFD')", "String(s ?? '')"],
  ['o resumo conta tudo como "dentro"', 'porSituacao[l.situacao]++', 'porSituacao.dentro++'],
  ['o resumo de "olhar" esquece a nota cancelada', 'porSituacao.fora + porSituacao.atencao + porSituacao.nota_cancelada', 'porSituacao.fora + porSituacao.atencao'],
  ['a chave da linha não separa os fornecedores', "`${l.pedido_id}|${l.cotacao_id ?? ''}`", '`${l.pedido_id}`'],
  // ── a tolerância ──
  ['a vírgula não vale', ".trim().replace(',', '.')", '.trim()'],
  ['número negativo passa', 'if (!/^\\d+(\\.\\d+)?$/.test(t)) return null;', ''],
  ['as duas casas não são arredondadas', 'return Number.isFinite(v) ? Math.round(v * 100) / 100 : null;', 'return Number.isFinite(v) ? v : null;'],
  ['o teto da tolerância some', 'v < TOLERANCIA_MINIMA || v > TOLERANCIA_MAXIMA', 'v < TOLERANCIA_MINIMA'],
  ['o teto é 100', 'export const TOLERANCIA_MAXIMA = 50;', 'export const TOLERANCIA_MAXIMA = 100;'],
  ['o mesmo valor de agora passa', "if (atual != null && v === Math.round(atual * 100) / 100) return 'Essa já é a tolerância de agora.';", ''],
  ['espaços valem como motivo', "String(motivo ?? '').trim().length < MOTIVO_MINIMO_DE_LETRAS", "String(motivo ?? '').length < MOTIVO_MINIMO_DE_LETRAS"],
  // ── erros do banco e o aviso do recebimento ──
  ['"não está ligada" não pede ler de novo', "'CN021', 'CN030'", "'CN021'"],
  ['todo erro pede ler de novo', "CODIGOS_QUE_PEDEM_RELER.includes(String(code || ''))", 'true'],
  ['o aviso do "fora" só sai no "dentro"', "if (r.situacao === 'fora') return", "if (r.situacao === 'dentro') return"],
  ['o aviso da quantidade some', "if (r.situacao === 'atencao') return", "if (false) return"],
  ['sem ligação o aviso quebra', "if (!r || !r.situacao) return '';", ''],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); total++; continue; }
    total++;
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_conferencia.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
