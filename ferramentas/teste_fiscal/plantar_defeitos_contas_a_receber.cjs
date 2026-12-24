// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras das contas a receber (24/12/2026) os pega
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_contas_a_receber.cjs). Cada defeito diz o nome, o trecho que existe e o trecho estragado.
// O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const ARQ = 'src/ContasAReceber.ts';
const defeitos = [
  ['o saldo não soma os juros', 'centavos(t.valor) + centavos(t.juros) - centavos(t.recebido)', 'centavos(t.valor) - centavos(t.recebido)'],
  ['o retido não abate', '- centavos(t.retido) - centavos(t.desconto));', '- centavos(t.desconto));'],
  ['o desconto não abate', '- centavos(t.retido) - centavos(t.desconto));', '- centavos(t.retido));'],
  ['o saldo pode ficar negativo', 'Math.max(0, centavos(t.valor)', 'Number(centavos(t.valor)'],
  ['antes do início entra nos totais', 'aberta(t) && !t.antes_do_inicio;', 'aberta(t);'],
  ['a antecipada conta como vencida', "t.vencimento < hoje && t.onde !== 'antecipado';", 't.vencimento < hoje;'],
  ['vence hoje vira vencida', '!!t.vencimento && t.vencimento < hoje && t.onde', '!!t.vencimento && t.vencimento <= hoje && t.onde'],
  ['a data a confirmar não pede ninguém', 'aberta(t) && (t.vencimento_a_confirmar || t.valor_a_confirmar || !t.vencimento);', 'aberta(t) && (t.valor_a_confirmar || !t.vencimento);'],
  ['o selo sem data some', "  if (!t.vencimento) return { familia: 'erro', texto: 'Sem data: defina o prazo' };\n", "  if (!t.vencimento) return { familia: 'neutro', texto: 'A receber' };\n"],
  ['a nota cancelada com dinheiro não avisa', "  if (t.nota_cancelada_com_recebimento) return { familia: 'erro', texto: 'Nota cancelada: confira' };\n", ''],
  ['o parcial some depois de recebida', 'aberta(t) && (t.recebido > 0 || t.retido > 0 || t.desconto > 0);', '(t.recebido > 0 || t.retido > 0 || t.desconto > 0);'],
  ['o somado conta o que é entre as duas', '(empresa !== TODAS_AS_EMPRESAS || !t.entre_empresas)', 'true'],
  ['o somado tira o entre-empresas até de uma só', '(empresa !== TODAS_AS_EMPRESAS || !t.entre_empresas)', '!t.entre_empresas'],
  ['a antecipada entra no "a receber"', "aReceber: somar(abertas.filter(t => t.onde !== 'antecipado')),", 'aReceber: somar(abertas),'],
  ['o total por empresa conta o que não está aberto', 'aReceber: somar(lista.filter(t => t.empresa === e && contaNosTotais(t)', 'aReceber: somar(lista.filter(t => t.empresa === e'],
  ['o filtro "antes do início" mostra cancelada', "t.antes_do_inicio && t.situacao !== 'cancelado';", 't.antes_do_inicio;'],
  ['o filtro "A confirmar" mostra o antes do início', "case 'confirmar': return precisaConfirmar(t) && !t.antes_do_inicio;", "case 'confirmar': return precisaConfirmar(t);"],
  ['a busca não ignora o acento e a maiúscula', ".normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();", ".normalize('NFD').replace(/[̀-ͯ]/g, '');"],
  ['a ordem ignora o vencimento', "String(a.vencimento || '').localeCompare(String(b.vencimento || '')) || ", ''],
  ['o campo ruim vale zero', 'return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;', 'return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;'],
  ['recebe acima do que falta', 'if (r + i + d > saldoEmCentavos(t) + j) return', 'if (r + i + d > saldoEmCentavos(t) * 2 + j) return'],
  ['os juros não ampliam o limite', 'if (r + i + d > saldoEmCentavos(t) + j) return', 'if (r + i + d > saldoEmCentavos(t)) return'],
  ['a baixa aceita conta de outra empresa', "contas.filter(c => c.ativo && c.empresa === empresa)", 'contas.filter(c => c.ativo)'],
  ['a baixa aceita conta desativada', 'contas.filter(c => c.ativo && c.empresa === empresa)', 'contas.filter(c => c.empresa === empresa)'],
  ['dia no futuro passa', "  if (b.dia > hoje) return 'O dia não pode ser no futuro.';\n", ''],
  ['baixa vazia passa', "  if (r + i + d <= 0) return 'Informe o que entrou, o que foi retido ou o desconto.';\n", ''],
  ['o lançamento aceita sem empresa', "  if (!m.empresa) return 'Escolha a empresa que vai receber.';\n", ''],
  ['documento incompleto passa', 'if (doc && doc.length !== 11 && doc.length !== 14) return', 'if (doc && doc.length < 3) return'],
  ['prazo de 400 dias passa', 'Number(prazo) > 365', 'Number(prazo) > 999'],
  ['antecipação maior que a conta', "if (l == null || l <= 0 || l > saldoEmCentavos(t)) return", 'if (l == null || l <= 0) return'],
  ['sair da antecipação não pede motivo', "  if (t.onde === 'antecipado' && o.onde !== 'antecipado') return erroDoMotivo(motivo);\n", ''],
  ['o erro de conta mudada não pede reler', "const PEDEM_RELER = ['CR002', 'CR003', 'CR004', 'CR040', 'CR047', 'CR051', 'CR055', 'CR090', 'BO003', 'BO004', 'BO005', 'BO021'];", "const PEDEM_RELER = ['CR002'];"],
  ['o comprovante repetido não pede reler', "'CR040', 'CR047', 'CR051'", "'CR040', 'CR051'"],
  ['o formato ruim vira lista vazia', '|| !Array.isArray(data.titulos) ||', '||'],
  ['valor ilegível vira zero', 'if (Object.values(n).some(x => !Number.isFinite(x))) return null;', 'if (false) return null;'],
  // ── R2: o órgão público ──
  ['sem aceite pede alguém de cliente comum', 'if (!t.orgao || t.aceite_dia || !t.emissao_dia', 'if (t.aceite_dia || !t.emissao_dia'],
  ['sem aceite com aceite', 'if (!t.orgao || t.aceite_dia || !t.emissao_dia', 'if (!t.orgao || !t.emissao_dia'],
  ['sem aceite na antecipada', "!contaNosTotais(t) || t.onde === 'antecipado') return null;", '!contaNosTotais(t)) return null;'],
  ['sem aceite no antes do início', "!contaNosTotais(t) || t.onde === 'antecipado') return null;", "!aberta(t) || t.onde === 'antecipado') return null;"],
  ['os 15 dias viram 16', 'return dias > DIAS_SEM_ACEITE ? dias : null;', 'return dias > DIAS_SEM_ACEITE + 1 ? dias : null;'],
  ['o selo não diz sem aceite', 'if (semAceite != null) return', 'if (false) return'],
  ['o filtro sem aceite traz o aceito', "case 'semaceite': return contaNosTotais(t) && t.orgao && !t.aceite_dia", "case 'semaceite': return contaNosTotais(t) && t.orgao"],
  ['o filtro órgãos traz todos', "case 'orgaos': return contaNosTotais(t) && t.orgao;", "case 'orgaos': return contaNosTotais(t);"],
  ['o alerta conta as entre as duas', 'semAceite: daVista.filter', 'semAceite: lista.filter'],
  ['aguardando aceite em conta recebida', "return t.orgao && t.situacao === 'aberto' ? 'Aguardando aceite' : '';", "return t.orgao ? 'Aguardando aceite' : '';"],
  ['a liquidação some da linha', "\${t.liquidacao_dia ? \` · liquidada \${diaMes(t.liquidacao_dia)}\` : ''}", ''],
  ['o pagamento conta o estornado', 'baixas.filter(b => !b.estornada_em).map', 'baixas.map'],
  ['o pagamento é o primeiro recebimento', 'pagas[pagas.length - 1] : null', 'pagas[0] : null'],
  ['o pagamento aparece em conta aberta', "t.situacao === 'recebido' && pagas.length", 'pagas.length'],
  ['os dias contam de um passo sem data', 'if (dia) anterior = dia;', 'anterior = dia;'],
  ['aceite antes da emissão passa', 'if (dia > hoje || dia < minimo) return', 'if (dia > hoje) return'],
  ['aceite no futuro passa', 'if (dia > hoje || dia < minimo) return', 'if (dia < minimo) return'],
  ['a lançada à mão exige a emissão', "const minimo = t.origem === 'manual' ? '2020-01-01' : t.emissao_dia || '2020-01-01';", "const minimo = t.emissao_dia || '2026-12-01';"],
  ['aceite depois da liquidação passa', "  if (t.liquidacao_dia && dia > t.liquidacao_dia) return 'O aceite não pode ser depois da liquidação.';\n", ''],
  ['mudar o aceite sem motivo', 'return t.aceite_dia ? erroDoMotivo(motivo) : null;', 'return null;'],
  ['liquidação sem aceite', "  if (!t.aceite_dia) return 'Anote o aceite antes da liquidação.';\n", ''],
  ['liquidação antes do aceite', 'if (dia > hoje || dia < t.aceite_dia) return', 'if (dia > hoje) return'],
  ['mudar a liquidação sem motivo', 'return t.liquidacao_dia ? erroDoMotivo(motivo) : null;', 'return null;'],
  ['o aceite muda a data de conta recebida', "(t.situacao === 'aberto' && prazo && dia ?", '(prazo && dia ?'],
  ['o comprovante não é conferido', 'arquivo ? erroDoComprovante(arquivo) : \'\'', "''"],
  ['quem só recebeu some da lista de prazos', 'por.set(m.documento, { ...l,', 'if (por.has(m.documento)) por.set(m.documento, { ...l,'],
  ['a média não diz o aceite', "m.dias_aceite != null ? \`\${m.dias_aceite} do aceite\` : ''", "''"],
  ['o formato sem as médias passa', '|| !Array.isArray(data.medias)) return null;', ') return null;'],
  ['o órgão se perde na leitura', 'orgao: t.orgao === true,', 'orgao: false,'],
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
    const r = spawnSync('npx', ['vitest', 'run', 'src/__tests__/regras/contas_a_receber.test.ts'], { encoding: 'utf8', shell: true });
    fs.writeFileSync(ARQ, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(ARQ, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
