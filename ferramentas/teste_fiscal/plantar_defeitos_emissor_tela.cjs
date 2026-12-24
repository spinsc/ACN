// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras da tela do emissor de notas (23/12/2026) os pega
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_emissor_tela.cjs). O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const REGRAS = 'src/EmissorRegras.ts';
const TESTE = 'src/__tests__/regras/emissor_tela.test.ts';
const defeitos = [
  ['a ilegível cai em outra conta', "  if (d.estado === 'ilegivel') return 'ilegiveis';\n", ''],
  ['a de outro destinatário cai em outra conta', "  if (d.estado === 'ignorada') return 'deOutroDestinatario';\n", ''],
  ['a denegada conta como com XML pendente', "if (d.situacao !== 'autorizada') return 'semXmlPorSituacao';", "if (d.situacao === 'cancelada') return 'semXmlPorSituacao';"],
  ['manifestação sozinha vira "pronta"', "if (d.xml_em) return 'prontas';", "if (d.xml_em || d.manifestacao !== 'nenhuma') return 'prontas';"],
  ['só a ciência conta como esperando o XML', "if (d.manifestacao !== 'nenhuma') return d.xml_tentativas", "if (d.manifestacao === 'ciencia') return d.xml_tentativas"],
  ['a ciência recusada vira "sem ciência"', "if (d.ciencia_definitiva) return 'recusadas';", "if (false) return 'recusadas';"],
  ['a espera mistura os ambientes', 'if (d.empresa === empresa && d.ambiente === ambiente)', 'if (d.empresa === empresa)'],
  ['o botão leva a nota de teste', "return docs.filter(d => d.ambiente === 'producao' && posicaoDaNota(d) === 'prontas');", "return docs.filter(d => posicaoDaNota(d) === 'prontas');"],
  ['o botão leva nota sem XML', "posicaoDaNota(d) === 'prontas');", "posicaoDaNota(d) !== 'semXmlPorSituacao');"],
  ['data ilegível vira "há NaN"', "  if (!Number.isFinite(t)) return '';\n", ''],
  ['empresa desligada aparece lendo', "  if (!e.receber) return { tom: 'neutro', rotulo: 'Desligada',", "  if (false) return { tom: 'neutro', rotulo: 'Desligada',"],
  ['a rodada travada para sempre', 'const MINUTOS_DA_TRAVA = 10;', 'const MINUTOS_DA_TRAVA = 100000;'],
  ['a leitura que falhou não é vermelha', "{ tom: 'erro', rotulo: 'A última leitura falhou'", "{ tom: 'atencao', rotulo: 'A última leitura falhou'"],
  ['a leitura que falhou esconde o motivo', "`${e.ultima_leitura_erro || 'Sem detalhe.'} (", "`${'Sem detalhe.'} ("],
  ['o carimbo velho não manda reler', "=== 'FE003'", "=== 'FE001'"],
  ['o código do banco aparece para a pessoa', 'return { texto: m[3].trim(),', 'return { texto: bruto,'],
  ['a função não publicada vira erro técnico', 'if (status === 404) return', 'if (status === 405) return'],
  ['o erro da função some', "  if (resp.erro) return { tom: 'erro', texto: `Falha ao ler as notas do emissor: ${resp.erro}` };\n", ''],
  ['uma empresa que falhou não deixa vermelho', "return falhas.length ? { tom: 'erro', texto: `Falha ao ler as notas do emissor. ${texto}` } : { tom: 'ok', texto };", "return { tom: 'ok', texto };"],
  ['nenhuma empresa ligada vira "ok"', "if (!lista.length) return { tom: 'atencao',", "if (!lista.length) return { tom: 'ok',"],
  // revisão de 23/12/2026: notas que pararam
  ['a ciência desiste só com 4 tentativas', "d.ciencia_tentativas >= TENTATIVAS_DE_CIENCIA ? 'desistidas'", "d.ciencia_tentativas > TENTATIVAS_DE_CIENCIA ? 'desistidas'"],
  ['o XML desiste só com 25 tentativas', "if (d.manifestacao !== 'nenhuma') return d.xml_tentativas >= TENTATIVAS_DE_XML ? 'desistidas'", "if (d.manifestacao !== 'nenhuma') return d.xml_tentativas > TENTATIVAS_DE_XML ? 'desistidas'"],
  // frete (CT-e) e serviço (NFS-e), 24/12/2026
  ['o frete sem XML vira "sem ciência"', "if (semCiencia(d)) return d.xml_tentativas >= TENTATIVAS_DE_XML ? 'desistidas' : 'aguardandoXml';", ''],
  ['o número da nota de serviço sai errado', 'return String(Number(chave.slice(23, 36)));', 'return String(Number(chave.slice(25, 34)));'],
  ['a cancelada do frete é chamada de nota', "if (c.tipo === 'cte') return", "if (c.tipo === 'x') return"],
  ['o botão não diz o que mais vai junto', "return partes.length ? `incluindo ${partes.join(' e ')}` : '';", "return '';"],
  ['a ciência desiste com 30 tentativas (o banco usa 3)', 'export const TENTATIVAS_DE_CIENCIA = 3;', 'export const TENTATIVAS_DE_CIENCIA = 30;'],
  ['o XML desiste com 2 tentativas (o banco usa 24)', 'export const TENTATIVAS_DE_XML = 24;', 'export const TENTATIVAS_DE_XML = 2;'],
  ['o número da nota é lido na posição errada', 'String(Number(chave.slice(25, 34)))', 'String(Number(chave.slice(24, 33)))'],
  ['o problema esconde o motivo', "|| 'sem detalhe do emissor';", "|| '';"],
  ['a recusada deixa de ser problema', "if (pos !== 'recusadas' && pos !== 'desistidas') continue;", "if (pos !== 'desistidas') continue;"],
  ['a frase da cancelada esquece a data', "const quando = c.cancelada_em ? ` em ${dataBR(c.cancelada_em.slice(0, 10))}` : '';", "const quando = '';"],
  // F2 (23/12/2026): a validade do certificado
  ['o limite de 5 anos passa para 10', 'const MAIS_DIAS_QUE_O_BANCO_ACEITA = 1830;', 'const MAIS_DIAS_QUE_O_BANCO_ACEITA = 3650;'],
  ['ano antes de 2020 é aceito', 'a < 2020 ||', 'a < 1900 ||'],
  ['só o ano da data é conferido', 'return x.getUTCFullYear() === a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };', 'return x.getUTCFullYear() === a; };'],
  ['sem data informada vira verde', "return { tom: 'atencao', rotulo: 'Validade não informada'", "return { tom: 'ok', rotulo: 'Validade não informada'"],
  ['data ilegível vira verde', "return { tom: 'atencao', rotulo: 'Validade ilegível'", "return { tom: 'ok', rotulo: 'Validade ilegível'"],
  ['vence hoje não é vermelho', "return { tom: 'erro', rotulo: 'Vence hoje'", "return { tom: 'atencao', rotulo: 'Vence hoje'"],
  ['vencido não é vermelho', "return { tom: 'erro', rotulo: 'Certificado vencido'", "return { tom: 'atencao', rotulo: 'Certificado vencido'"],
  ['o vermelho começa só com 10 dias', 'export const DIAS_PARA_FICAR_VERMELHO = 30;', 'export const DIAS_PARA_FICAR_VERMELHO = 10;'],
  ['o âmbar vai até 90 dias', 'export const DIAS_PARA_FICAR_AMARELO = 60;', 'export const DIAS_PARA_FICAR_AMARELO = 90;'],
  ['vazio não limpa a validade', 'if (!bruto) return { ok: true, iso: null };', 'if (!bruto) return { ok: false, erro: FRASE_DA_VALIDADE_INVALIDA };'],
  ['o topo avisa também o que está âmbar', "if (s.tom === 'erro') frases.push", "if (s.tom !== 'ok') frases.push"],
  ['dia e mês trocados na data digitada', 'if (br) { d = +br[1]; m = +br[2]; a = +br[3]; }', 'if (br) { m = +br[1]; d = +br[2]; a = +br[3]; }'],
  ['os dias contam ao contrário', 'return a === null || b === null ? null : b - a;', 'return a === null || b === null ? null : a - b;'],
];
const gravar = (arq, texto) => { for (let i = 1; ; i++) { try { fs.writeFileSync(arq, texto); return; } catch (e) { if (i >= 40) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } } };
const original = fs.readFileSync(REGRAS, 'utf8');
let pegos = 0, total = 0;
try {
  for (const [nome, de, para] of defeitos) {
    const partes = original.split(de).length - 1;
    total++;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    gravar(REGRAS, original.replace(de, () => para));
    const r = spawnSync('npx', ['vitest', 'run', TESTE], { encoding: 'utf8', shell: true, timeout: 120000 });
    gravar(REGRAS, original);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { gravar(REGRAS, original); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
