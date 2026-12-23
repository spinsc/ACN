// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras do estorno esperado e das assinaturas no cartão (23/12/2026) os pega
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_estorno_assinatura.cjs). Cada defeito diz o arquivo, o nome, o trecho que existe e o trecho estragado.
// O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const REGRAS = 'src/CartoesRegras.ts';
const FIXAS = 'src/ContasAPagarAvulso.ts';
const defeitos = [
  // ── quantas faturas fecharam ──
  [REGRAS, 'o vermelho não espera 2 faturas', 'export const FATURAS_PARA_FICAR_VERMELHO = 2;', 'export const FATURAS_PARA_FICAR_VERMELHO = 1;'],
  [REGRAS, 'conta a fatura da própria compra', 'for (let i = 1; i <= 36; i++) {', 'for (let i = 0; i <= 36; i++) {'],
  [REGRAS, 'o dia do fechamento não conta', 'if (diaDoFechamento(somarMesesDaFatura(faturaRef, i), fechamento) > hoje) break;', 'if (diaDoFechamento(somarMesesDaFatura(faturaRef, i), fechamento) >= hoje) break;'],
  [REGRAS, 'referência ilegível conta faturas', "if (!/^\\d{4}-\\d{2}-01$/.test(faturaRef)) return 0;\n", ''],
  // ── a situação do estorno ──
  [REGRAS, 'o cancelado cai nas contas do vermelho', "  if (e.situacao === 'cancelado') return { chave: 'cancelado', rotulo: 'Cancelado', tom: 'neutro', pedeAcao: false };\n", ''],
  [REGRAS, 'valor diferente passa como igual', 'const diferente = e.valor_recebido != null && Math.round(e.valor_recebido * 100) !== Math.round(e.valor * 100);', 'const diferente = false;'],
  [REGRAS, 'a diferença de um centavo some', 'Math.round(e.valor_recebido * 100) !== Math.round(e.valor * 100);', 'Math.round(e.valor_recebido) !== Math.round(e.valor);'],
  [REGRAS, 'o dia da data esperada já conta como passado', 'if (e.data_esperada && e.data_esperada < hoje) return', 'if (e.data_esperada && e.data_esperada <= hoje) return'],
  [REGRAS, 'o vermelho nunca acende', 'if (depois >= FATURAS_PARA_FICAR_VERMELHO) return {', 'if (false) return {'],
  [REGRAS, 'o estorno que veio some do "veio"', "return diferente ? { chave: 'veio_diferente', rotulo: 'Veio com outro valor', tom: 'atencao', pedeAcao: false } : { chave: 'veio', rotulo: 'Veio', tom: 'ok', pedeAcao: false };", "return { chave: 'veio', rotulo: 'Veio', tom: 'ok', pedeAcao: false };"],
  // ── que linha se pode ligar ──
  [REGRAS, 'liga linha de outro cartão', '.filter(l => l.estorno && l.cartao_id === e.cartao_id && !ligados.has(l.id)', '.filter(l => l.estorno && !ligados.has(l.id)'],
  [REGRAS, 'liga linha que já está ligada', '.filter(l => l.estorno && l.cartao_id === e.cartao_id && !ligados.has(l.id) && l.valor != null)', '.filter(l => l.estorno && l.cartao_id === e.cartao_id && l.valor != null)'],
  [REGRAS, 'liga uma cobrança', '.filter(l => l.estorno && l.cartao_id === e.cartao_id', '.filter(l => l.cartao_id === e.cartao_id'],
  [REGRAS, 'a de valor igual não vem primeiro', 'Number(b.igual) - Number(a.igual) || b.lancamento.dia_compra.localeCompare(a.lancamento.dia_compra));', 'b.lancamento.dia_compra.localeCompare(a.lancamento.dia_compra));'],
  [REGRAS, 'o valor igual olha o sinal', 'Math.abs(Math.round((l.valor as number) * 100)) === alvo', 'Math.round((l.valor as number) * 100) === alvo'],
  [REGRAS, 'linha sem valor entra na lista', '!ligados.has(l.id) && l.valor != null)', '!ligados.has(l.id))'],
  // ── anotar ──
  [REGRAS, 'passa sem cartão', "  if (!f.cartao_id) return 'Escolha o cartão em que a compra foi feita.';\n", ''],
  [REGRAS, 'a descrição com espaços passa', "if (f.descricao.trim().length < 3) return 'Escreva de que compra é o estorno (3 letras ou mais).';", "if (f.descricao.length < 3) return 'Escreva de que compra é o estorno (3 letras ou mais).';"],
  [REGRAS, 'compra no futuro passa', "|| f.dia_compra > hoje || f.dia_compra < '2025-01-01') return 'Diga o dia da compra no cartão (não pode ser no futuro).';\n  const v = Number(f.valor);", "|| f.dia_compra < '2025-01-01') return 'Diga o dia da compra no cartão (não pode ser no futuro).';\n  const v = Number(f.valor);"],
  [REGRAS, 'valor zero passa', 'if (!(v > 0) || Math.round(v * 100) / 100 !== v || v > 99999999)', 'if (Math.round(v * 100) / 100 !== v || v > 99999999)'],
  [REGRAS, 'meio centavo passa', 'if (!(v > 0) || Math.round(v * 100) / 100 !== v || v > 99999999)', 'if (!(v > 0) || v > 99999999)'],
  [REGRAS, 'data esperada antes da compra passa', "  if (f.data_esperada && f.data_esperada < f.dia_compra) return 'A data esperada não pode vir antes da compra.';\n", ''],
  [REGRAS, 'a compra da fatura não traz o valor', "valor: l.valor != null && l.valor > 0 ? String(l.valor) : '', data_esperada: '',", "valor: '', data_esperada: '',"],
  [REGRAS, 'o crédito vira valor esperado', "valor: l.valor != null && l.valor > 0 ? String(l.valor) : ''", "valor: l.valor != null ? String(Math.abs(l.valor)) : ''"],
  [REGRAS, 'corrigir abre o valor sem centavos', 'valor: e.valor.toFixed(2),', 'valor: String(e.valor),'],
  [REGRAS, 'o envio leva espaços', 'descricao: f.descricao.trim(), fornecedor: f.fornecedor.trim(),', 'descricao: f.descricao, fornecedor: f.fornecedor,'],
  [REGRAS, 'a frase do banco da assinatura (CA) some', '/^(CE|CA)\\d{3}$/', '/^(CE)\\d{3}$/'],
  [REGRAS, 'a frase do banco vale para qualquer código CC', '/^(CE|CA)\\d{3}$/', '/^(CE|CA|CC)\\d{3}$/'],
  [REGRAS, 'o filtro "Esperando" mostra tudo', "case 'abertos': return e.situacao === 'esperado';", "case 'abertos': return true;"],
  [REGRAS, 'o filtro "Não vieram" mostra tudo', "case 'vermelhos': return s.chave === 'nao_veio';", "case 'vermelhos': return true;"],
  [REGRAS, 'o filtro "Vieram" mostra o cancelado', "case 'recebidos': return e.situacao === 'recebido';", "case 'recebidos': return e.situacao !== 'esperado';"],
  [REGRAS, 'um filtro que não existe vale', "export const filtroDosEstornosValido = (v: string): boolean => FILTROS_DOS_ESTORNOS.some(f => f.id === v);", "export const filtroDosEstornosValido = (v: string): boolean => true;"],
  // ── a vigência e o resumo das assinaturas ──
  [FIXAS, 'a desativada fica vigente', "  if (!c.ativo) return 'desativada';\n", ''],
  [FIXAS, 'o último mês não vale', "if (c.fim && c.fim < mes) return 'encerrada';", "if (c.fim && c.fim <= mes) return 'encerrada';"],
  [FIXAS, 'o primeiro mês não vale', "if (c.inicio > mes) return 'comeca';", "if (c.inicio >= mes) return 'comeca';"],
  [FIXAS, 'o valor da linha tirada vale', 'if (c.cartao_id && c.ultimo_cartao && !c.ultimo_cartao.tirada && c.ultimo_cartao.valor != null) return c.ultimo_cartao.valor;', 'if (c.cartao_id && c.ultimo_cartao && c.ultimo_cartao.valor != null) return c.ultimo_cartao.valor;'],
  [FIXAS, 'a conta que não muda segue o título', 'if (!c.cartao_id && c.valor_muda && c.ultimo', 'if (!c.cartao_id && c.ultimo'],
  [FIXAS, 'o título cancelado vale', "c.ultimo.situacao !== 'cancelado' && ", ''],
  [FIXAS, 'a assinatura encerrada entra no resumo', "if (!c.assinatura || vigenciaDaConta(c, hoje) !== 'vigente') continue;", 'if (!c.assinatura) continue;'],
  [FIXAS, 'a conta fixa comum entra no resumo', "if (!c.assinatura || vigenciaDaConta(c, hoje) !== 'vigente') continue;", "if (vigenciaDaConta(c, hoje) !== 'vigente') continue;"],
  [FIXAS, 'o resumo soma em reais', 'const v = Math.round(valorMensalDaConta(c) * 100);', 'const v = valorMensalDaConta(c) * 100;'],
  [FIXAS, 'as empresas saem em outra ordem', '.sort((a, b) => a[0].localeCompare(b[0]))', '.sort((a, b) => b[0].localeCompare(a[0]))'],
  [FIXAS, 'o filtro Assinaturas mostra tudo', "filtro === 'assinaturas' ? c.assinatura : filtro === 'contas' ? !c.assinatura : true", 'true'],
  [FIXAS, 'o filtro Contas mostra as assinaturas', "filtro === 'contas' ? !c.assinatura : true", "filtro === 'contas' ? true : true"],
  [FIXAS, 'o dia do mês curto não avisa', "d > 28 ? ' (no mês curto, o último dia)' : ''}`;\n\nexport type VigenciaDaConta", "d > 31 ? ' (no mês curto, o último dia)' : ''}`;\n\nexport type VigenciaDaConta"],
  // ── a linha do mês que não nasceu e as frases do banco (revisão de 23/12/2026) ──
  [FIXAS, 'o dia 31 não vale o último dia do mês curto', 'String(Math.min(dia, ultimo)).padStart(2, \'0\')', 'String(dia).padStart(2, \'0\')'],
  [FIXAS, 'avisa no próprio dia da cobrança', 'if (cobranca >= hoje || cobranca < INICIO_DAS_CONTAS_AVULSAS) return false;', 'if (cobranca > hoje || cobranca < INICIO_DAS_CONTAS_AVULSAS) return false;'],
  [FIXAS, 'cobra o que é de antes do início das contas', 'if (cobranca >= hoje || cobranca < INICIO_DAS_CONTAS_AVULSAS) return false;', 'if (cobranca >= hoje) return false;'],
  [FIXAS, 'a linha tirada conta como faltando', "return !(c.ultimo_cartao && (c.ultimo_cartao.mes ?? '') >= hoje.slice(0, 7) + '-01');", "return !(c.ultimo_cartao && !c.ultimo_cartao.tirada && (c.ultimo_cartao.mes ?? '') >= hoje.slice(0, 7) + '-01');"],
  [FIXAS, 'a linha do mês passado vale como a deste mês', "return !(c.ultimo_cartao && (c.ultimo_cartao.mes ?? '') >= hoje.slice(0, 7) + '-01');", 'return !c.ultimo_cartao;'],
  [FIXAS, 'avisa a conta no boleto', "if (!c.assinatura || !c.cartao_id || !c.ativo || vigenciaDaConta(c, hoje) !== 'vigente') return false;", "if (!c.assinatura || !c.ativo || vigenciaDaConta(c, hoje) !== 'vigente') return false;"],
  [FIXAS, 'avisa a assinatura encerrada', "if (!c.assinatura || !c.cartao_id || !c.ativo || vigenciaDaConta(c, hoje) !== 'vigente') return false;", 'if (!c.assinatura || !c.cartao_id || !c.ativo) return false;'],
  [REGRAS, 'a frase CC030 não aparece', "['CC006', 'CC010', 'CC020', 'CC030'].includes(String(code || ''))", "['CC006', 'CC010', 'CC020'].includes(String(code || ''))"],
  [REGRAS, 'a frase CC006 não aparece', "['CC006', 'CC010', 'CC020', 'CC030'].includes(String(code || ''))", "['CC010', 'CC020', 'CC030'].includes(String(code || ''))"],
  [REGRAS, 'a frase de qualquer CC vale na linha', "['CC006', 'CC010', 'CC020', 'CC030'].includes(String(code || ''))", "/^CC\\d{3}$/.test(String(code || ''))"],
  [REGRAS, 'o valor que mudou não manda ler de novo', "'CC010', 'CC020', 'CC030'];", "'CC010', 'CC020'];"],
  // ── cadastrar ──
  [FIXAS, 'cartão sem assinatura passa', "  if (f.cartao_id && !f.assinatura) return 'Só a assinatura ou contrato se paga no cartão: marque que é uma assinatura.';\n", ''],
  [FIXAS, 'empresa diferente da do cartão passa', 'if (f.empresa !== c.empresa) return', 'if (false) return'],
  [FIXAS, 'cartão que não existe passa', "    if (!c) return 'Escolha um cartão ativo.';\n", ''],
  [FIXAS, 'o envio leva o cartão sem a assinatura', "cartao_id: f.assinatura ? f.cartao_id : ''", 'cartao_id: f.cartao_id'],
  [FIXAS, 'editar perde o cartão', "assinatura: c.assinatura, cartao_id: c.cartao_id || '',", "assinatura: c.assinatura, cartao_id: '',"],
  [FIXAS, 'a leitura perde a linha tirada', 'tirada: uc.tirada === true', 'tirada: false'],
  [FIXAS, 'cartão sem a marca vira desativado', 'cartao_ativo: c.cartao_ativo !== false', 'cartao_ativo: c.cartao_ativo === true'],
  [FIXAS, 'a leitura esquece a assinatura', 'assinatura: c.assinatura === true, cartao_id: texto(c.cartao_id)', 'assinatura: false, cartao_id: texto(c.cartao_id)'],
];
// no Windows outro programa (antivírus, servidor de desenvolvimento) pode segurar o arquivo por um instante: sem repetir, o defeito ficaria plantado
const gravar = (arq, texto) => { for (let i = 1; ; i++) { try { fs.writeFileSync(arq, texto); return; } catch (e) { if (i >= 40) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } } };
const originais = { [REGRAS]: fs.readFileSync(REGRAS, 'utf8'), [FIXAS]: fs.readFileSync(FIXAS, 'utf8') };
let pegos = 0, total = 0;
try {
  for (const [arq, nome, de, para] of defeitos) {
    const orig = originais[arq];
    const partes = orig.split(de).length - 1;
    total++;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    gravar(arq, orig.replace(de, () => para));
    const r = spawnSync('npx', ['vitest', 'run', 'src/__tests__/regras/estorno_e_assinatura.test.ts'], { encoding: 'utf8', shell: true });
    gravar(arq, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { for (const [arq, orig] of Object.entries(originais)) gravar(arq, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
