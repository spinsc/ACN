// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras da tela "Emissão de teste" (F3, 23/12/2026) os pega
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_emissao_de_teste.cjs). Cada defeito diz o nome, o trecho que existe e o trecho estragado.
// O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const NUCLEO = 'src/EmissaoDeTesteRegras.ts';
const TESTE = 'src/__tests__/regras/emissao_de_teste.test.ts';
const defeitos = [
  ['situação desconhecida vira verde', "default: return { rotulo: 'Situação desconhecida', tom: 'erro' };", "default: return { rotulo: 'Situação desconhecida', tom: 'ok' };"],
  ['rejeitada vira atenção', "case 'rejeitada': return { rotulo: 'Rejeitada', tom: 'erro' };", "case 'rejeitada': return { rotulo: 'Rejeitada', tom: 'atencao' };"],
  ['erro vira verde', "case 'erro': return { rotulo: 'Erro', tom: 'erro' };", "case 'erro': return { rotulo: 'Erro', tom: 'ok' };"],
  ['denegada vira informação', "case 'denegada': return { rotulo: 'Denegada', tom: 'erro' };", "case 'denegada': return { rotulo: 'Denegada', tom: 'info' };"],
  ['autorizada perde o "(teste)"', "{ rotulo: 'Autorizada (teste)', tom: 'ok' }", "{ rotulo: 'Autorizada', tom: 'ok' }"],
  ['processando deixa de andar', "s === 'pedida' || s === 'processando'", "s === 'pedida'"],
  ['corpo vazio é aceito', "if (!t) return { ok: false, erro: 'Cole o corpo da nota (um JSON) antes de enviar.' };", ""],
  ['lista JSON é aceita como corpo', "if (!json || typeof json !== 'object' || Array.isArray(json)) return", "if (!json || typeof json !== 'object') return"],
  ['objeto vazio é aceito', "if (!Object.keys(json as object).length) return { ok: false, erro: 'O corpo da nota está vazio.' };", ""],
  ['o limite do corpo passa a 3 milhões', 'export const LIMITE_DO_CORPO = 300000;', 'export const LIMITE_DO_CORPO = 3000000;'],
  ['o corpo gigante é lido mesmo assim', "if (t.length > LIMITE_DO_CORPO) return { ok: false, erro: 'O corpo da nota passa de 300 mil caracteres.' };", ""],
  ['null é aceito como corpo', "if (!json || typeof json !== 'object'", "if (typeof json !== 'object'"],
  ['cancelada conta como problema', "else if (e.situacao === 'rejeitada' || e.situacao === 'denegada' || e.situacao === 'erro') comProblema++;", "else if (e.situacao === 'rejeitada' || e.situacao === 'denegada' || e.situacao === 'erro' || e.situacao === 'cancelada') comProblema++;"],
  ['a denegada não conta como problema', "e.situacao === 'rejeitada' || e.situacao === 'denegada' || e.situacao === 'erro') comProblema++;", "e.situacao === 'rejeitada' || e.situacao === 'erro') comProblema++;"],
  ['a autorizada não é contada', "else if (e.situacao === 'autorizada') autorizadas++;", ""],
  ['a ordem fica do mais velho para o mais novo', 'return [...lista].sort((a, b) => t(b) - t(a));', 'return [...lista].sort((a, b) => t(a) - t(b));'],
  ['a ordem mexe na lista de origem', 'return [...lista].sort(', 'return lista.sort('],
  ['a data ilegível vai para o começo', 'return Number.isFinite(n) ? n : -Infinity;', 'return Number.isFinite(n) ? n : Infinity;'],
  ['a função não publicada (404) vira erro', "if (status === 404) return { tom: 'atencao',", "if (status === 404) return { tom: 'erro',"],
  ['a falta de permissão (403) vira aviso', "if (status === 403) return { tom: 'erro',", "if (status === 403) return { tom: 'ok',"],
  ['a rodada com erro dentro vira sucesso', 'return resp.ok === false ? {', 'return false ? {'],
  ['a rodada parcial vira sucesso', "tom: resp.parcial ? 'atencao' : 'ok'", "tom: 'ok'"],
  ['o texto da rodada pode ficar vazio', "const texto = resp.resumo || 'Atualizado.';", "const texto = resp.resumo || '';"],
  ['o erro dito pela função some', "if (resp.erro) return { tom: 'erro', texto: `Falha ao falar com o emissor: ${resp.erro}` };", ""],
  ['a empresa desligada aparece na janela de pedir', 'empresas.filter(e => e.emissao_teste)', 'empresas.filter(e => true)'],
];
// no Windows outro programa (antivírus, servidor de desenvolvimento) pode segurar o arquivo por um instante: sem repetir, o defeito ficaria plantado
const gravar = (arq, texto) => { for (let i = 1; ; i++) { try { fs.writeFileSync(arq, texto); return; } catch (e) { if (i >= 40) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } } };
const original = fs.readFileSync(NUCLEO, 'utf8');
let pegos = 0, total = 0;
try {
  for (const [nome, de, para] of defeitos) {
    if (process.env.SO && !process.env.SO.split('|').some(s => nome.includes(s))) continue;
    const partes = original.split(de).length - 1;
    total++;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    gravar(NUCLEO, original.replace(de, () => para));
    const r = spawnSync('npx', ['vitest', 'run', TESTE], { encoding: 'utf8', shell: true, timeout: 120000 });
    gravar(NUCLEO, original);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { gravar(NUCLEO, original); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
