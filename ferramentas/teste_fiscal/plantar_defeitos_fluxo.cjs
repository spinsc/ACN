// Planta defeitos de propósito, um de cada vez, e confere que os testes do fluxo de caixa previsto (R4, 24/12/2026) os pegam
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_fluxo.cjs). O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const ARQ = 'src/FluxoDeCaixa.ts';
const defeitos = [
  ['resposta sem as vendas vira vazia', '!empenhos || !ops) return null;', '!empenhos) return null;'],
  ['sem o prazo padrão passa', "|| numero(b.config.prazo_padrao_dias) == null", ''],
  ['o pago entra a pagar', "titulos.filter(t => t.situacao === 'aberto' && !t.antes_do_inicio)", "titulos.filter(t => !t.antes_do_inicio)"],
  ['antes do início entra a pagar', "titulos.filter(t => t.situacao === 'aberto' && !t.antes_do_inicio)", "titulos.filter(t => t.situacao === 'aberto')"],
  ['ignora o dia programado', 'const d = t.programado_para || t.vencimento;', 'const d = t.vencimento;'],
  ['a pagar entra somando', 'centavos: -centavos(t.valor), ...aPagar(d, hoje),', 'centavos: centavos(t.valor), ...aPagar(d, hoje),'],
  ['a pagar vencida fica fora do saldo', 'd < hoje ? { dia: hoje, fora: null, vencidaEm: d }', "d < hoje ? { dia: d, fora: 'vencido' as const, vencidaEm: null }"],
  ['a vencida fica no dia antigo', 'd < hoje ? { dia: hoje, fora: null, vencidaEm: d }', 'd < hoje ? { dia: d, fora: null, vencidaEm: d }'],
  ['a vencida perde o vencimento de verdade', 'd < hoje ? { dia: hoje, fora: null, vencidaEm: d }', 'd < hoje ? { dia: hoje, fora: null, vencidaEm: null }'],
  ['o que vence hoje vira vencida', 'd < hoje ? { dia: hoje, fora: null, vencidaEm: d }', 'd <= hoje ? { dia: hoje, fora: null, vencidaEm: d }'],
  ['fatura vencida fica de fora', ': aPagar(f.vencimento, hoje)), abrir', ": { dia: f.vencimento, fora: foraPelaData(f.vencimento, hoje), vencidaEm: null }), abrir"],
  ['antecipada volta a receber', "t.onde !== 'antecipado' && saldoEmCentavos(t) > 0", 'saldoEmCentavos(t) > 0'],
  ['vencido entra no saldo', "(!d ? 'sem_data' : d < hoje ? quandoPassou : null)", "(!d ? 'sem_data' : null)"],
  ['vence hoje é vencido', "(!d ? 'sem_data' : d < hoje ? quandoPassou : null)", "(!d ? 'sem_data' : d <= hoje ? quandoPassou : null)"],
  ['fatura fechada entra de novo', 'if (faturasFechadas.has(chave) || p.vencimento < INICIO_DO_FLUXO) continue;', 'if (p.vencimento < INICIO_DO_FLUXO) continue;'],
  ['fatura de antes do início entra', 'if (faturasFechadas.has(chave) || p.vencimento < INICIO_DO_FLUXO) continue;', 'if (faturasFechadas.has(chave)) continue;'],
  ['pedido dispensado volta', '    if (p.dispensa) continue;\n', ''],
  ['o mês atual da conta fixa repete', 'if (m === atual || doTitulo.some', 'if (doTitulo.some'],
  ['a conta fixa já nascida repete', 'if (m === atual || doTitulo.some(t => t.competencia && mesDe(t.competencia) === m)) continue;', 'if (m === atual) continue;'],
  ['conta fixa passa do fim', 'if (c.inicio > m || (c.fim && c.fim < m)) continue;', 'if (c.inicio > m) continue;'],
  ['dia 31 não recua no mês curto', 'String(Math.min(d, u)).padStart', 'String(d).padStart'],
  ['valor que muda usa o do cadastro', ': confirmados[0]?.valor ?? c.valor) : c.valor;', ': c.valor) : c.valor;'],
  ['assinatura já lançada repete', ' || lancamentos.some(l => l.conta_fixa_id === c.id && mesDe(l.dia_compra) === m)) continue;', ') continue;'],
  ['nota de licitação sem prazo', 'const d = n.previsto || somarDias(n.emissao, prazoPadrao);', 'const d = n.previsto || n.emissao;'],
  ['lote não divide', 'return semFrete / n + Number(o.frete_cobrado || 0);', 'return semFrete + Number(o.frete_cobrado || 0);'],
  ['garantia vira dinheiro', " || o.tipo_projeto === 'Garantia') continue;", ') continue;'],
  ['cancelada vira dinheiro', "if (o.status_geral === 'Cancelado' || ", 'if ('],
  ['com XML conta de novo', '    if (comNota && o.notas.length && !faltam) continue;\n', ''],
  ['metade sem XML conta inteira', 'valor = (valor * faltam) / o.notas.length;', 'valor = valor;'],
  ['nota de antes do início entra', 'const comNota = !!o.data_emissao_nf && o.data_emissao_nf >= INICIO_DO_FLUXO;', 'const comNota = !!o.data_emissao_nf;'],
  ['ignora o prazo do cliente', 'const prazo = doCliente ?? prazoPadrao;', 'const prazo = prazoPadrao;'],
  ['entrega passada entra no saldo', "(semNota ? base < hoje : (quando as string) < hoje) ? 'atrasado' : null;", "(quando as string) < hoje ? 'atrasado' : null;"],
  ['empenho com OP soma', "e.licitacao_com_op ? 'tem_op' : ", ''],
  ['empenho já faturado aparece', 'empenhos.filter(e => e.falta == null || e.falta > 0)', 'empenhos'],
  ['entre empresas soma em Todas', "if (m.entreEmpresas) v.entreEmpresas.push(m); else", 'if (false) v.entreEmpresas.push(m); else'],
  ['sem empresa soma na empresa', "if (!m.empresa) { v.fora.push({ ...m, fora: 'sem_empresa' }); continue; }", 'if (!m.empresa) { v.noSaldo.push(m); continue; }'],
  ['a outra empresa entra', '    if (m.empresa !== filtro) continue;\n', ''],
  ['extrato velho ganha do digitado', 'const extrato = !!e && (!d || e.dia > d.dia);', 'const extrato = !!e;'],
  ['no mesmo dia vale o extrato', 'const extrato = !!e && (!d || e.dia > d.dia);', 'const extrato = !!e && (!d || e.dia >= d.dia);'],
  ['movimento do próprio dia soma de novo', 'm.conta_id === conta.id && m.dia > base.dia && m.dia <= f.hoje', 'm.conta_id === conta.id && m.dia >= base.dia && m.dia <= f.hoje'],
  ['conta inativa entra no saldo', 'f.contas.filter(c => c.ativo && ', 'f.contas.filter(c => '],
  ['sem saldo vira zero', 'if (p.contas.length) p.centavos =', 'p.centavos ='],
  ['saldo velho não avisa', 'diasEntre(base.dia, f.hoje) > DIAS_PARA_O_SALDO_FICAR_VELHO', 'false'],
  ['a semana começa na segunda que passou', 'const saida: Periodo[] = [{ de: hoje, ate: domingo,', 'const saida: Periodo[] = [{ de: somarDias(domingo, -6), ate: domingo,'],
  ['o previsto entra no saldo lançado', 'if (lanc != null) lanc += l.entradasLancadas + l.saidasLancadas;', 'if (lanc != null) lanc += l.entradasLancadas + l.saidasLancadas + l.saidasPrevistas;'],
  ['o negativo ignora o filtro de previstas', "(comPrevistas || m.certeza === 'lancado')", 'true'],
  ['fora do saldo sem a ordem', "const ORDEM_DO_FORA: Fora[] = ['vencido', 'atrasado',", "const ORDEM_DO_FORA: Fora[] = ['atrasado', 'vencido',"],
  ['custo de antecipação cancelada conta', "t.onde !== 'antecipado' || t.situacao === 'cancelado' || ", "t.onde !== 'antecipado' || "],
  ['saldo de amanhã passa', '|| dia_ > hoje) return', ') return'],
  ['saldo vazio vira zero', "if (String(valor).trim() === '' || !Number.isFinite(Number(valor))) return", 'if (!Number.isFinite(Number(valor))) return'],
  ['prazo de 400 dias passa', 'n >= 0 && n <= 365', 'n >= 0'],
];
const orig = fs.readFileSync(ARQ, 'utf8');
const crlf = orig.includes('\r\n');
const linhas = x => (crlf ? x.replace(/\r?\n/g, '\r\n') : x);
let pegos = 0, total = 0;
try {
  for (const [nome, de0, para0] of defeitos) {
    const de = linhas(de0), para = linhas(para0);
    total++;
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    fs.writeFileSync(ARQ, orig.replace(de, () => para));
    const r = spawnSync('npx', ['vitest', 'run', 'src/__tests__/regras/fluxo_de_caixa.test.ts'], { encoding: 'utf8', shell: true });
    fs.writeFileSync(ARQ, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(ARQ, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
