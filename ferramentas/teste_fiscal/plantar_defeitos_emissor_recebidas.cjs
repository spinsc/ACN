// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras da recepção de notas pelo emissor (23/12/2026) os pega
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_emissor_recebidas.cjs). Cada defeito diz o nome, o trecho que existe e o trecho estragado.
// O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const NUCLEO = 'supabase/functions/emissor-recebidas/nucleo.ts';
const TESTE = 'src/__tests__/regras/emissor_recebidas.test.ts';
const LISTA_VAZIA = "{ ok: true, docs: [], maiorVersao: null, totalNoServidor: null, quantos: 0 }";
const defeitos = [
  // ── a autorização e os números da regra ──
  ['a autorização esquece os dois pontos', "'Basic ' + btoa(token + ':')", "'Basic ' + btoa(token)"],
  ['a autorização manda o token sem Basic', "Authorization: autorizacaoBasic(ent.token)", "Authorization: ent.token"],
  ['a página passa a ter 1000', 'export const POR_PAGINA = 100;', 'export const POR_PAGINA = 1000;'],
  ['o teto de chamadas sobe para 600', 'export const CHAMADAS_POR_RODADA = 60;', 'export const CHAMADAS_POR_RODADA = 600;'],
  ['a ciência é tentada 300 vezes', 'export const TENTATIVAS_DE_CIENCIA = 3;', 'export const TENTATIVAS_DE_CIENCIA = 300;'],
  ['o XML é tentado só 2 vezes', 'export const TENTATIVAS_DE_XML = 24;', 'export const TENTATIVAS_DE_XML = 2;'],
  // ── ler a lista ──
  ['o valor da nota vai para a espera', 'const { valor_total: _valor, ...semValor } = o;', 'const semValor = o;'],
  ['"nulo" não vira "nenhuma"', "manifestacao === 'nulo' ? 'nenhuma'", "manifestacao === 'nuloX' ? 'nenhuma'"],
  ['chave curta é aceita', '/^\\d{44}$/.test(chave)', '/^\\d+$/.test(chave)'],
  ['versão negativa é aceita', 'versaoBruta < 0', 'versaoBruta < -1'],
  ['versão que não é número é aceita', '!Number.isFinite(versaoBruta) || versaoBruta < 0', 'versaoBruta < 0'],
  ['o cabeçalho da versão máxima é ignorado', 'if (Number.isFinite(cab) && cab > 0 && (maior === null || cab > maior)) maior = cab;', ''],
  ['o total do servidor nunca vem', "totalNoServidor: Number.isFinite(total) && cabecalho('X-Total-Count') !== null ? total : null", 'totalNoServidor: null'],
  ['corpo que não é lista vira lista vazia', "if (!Array.isArray(json)) return { ok: false, erro: 'O emissor não devolveu uma lista de notas.' };", `if (!Array.isArray(json)) return ${LISTA_VAZIA};`],
  ['corpo que não é JSON vira lista vazia', "catch { return { ok: false, erro: 'O emissor devolveu uma resposta que não é JSON.' }; }", `catch { return ${LISTA_VAZIA}; }`],
  ['a versão do item ilegível conta como a maior', "if (maior === null || versaoBruta > maior) maior = versaoBruta;\n  }", "if (maior === null || versaoBruta > maior) maior = versaoBruta;\n  }\n  for (const d of docs) if (d.estado === 'ilegivel' && (maior === null || d.versao > maior)) maior = d.versao;"],
  ['todo item ilegível ganha a mesma chave', 'chave: `ilegivel-${impressaoDoItem(bruto)}`', 'chave: `ilegivel-x`'],
  ['a impressão do item muda a cada leitura', 'return (h >>> 0).toString(36);', 'return Math.random().toString(36);'],
  ['a impressão não depende do conteúdo', "const s = JSON.stringify(conteudo) ?? '';", "const s = '';"],
  ['o cancelamento some do resumo', 'cancelada_em: texto(o.data_cancelamento), cancelamento_motivo: texto(o.justificativa_cancelamento),', 'cancelada_em: null, cancelamento_motivo: null,'],
  ['a carta de correção some do resumo', 'carta_correcao_em: texto(o.data_carta_correcao),', 'carta_correcao_em: null,'],
  ['o CNPJ do emitente fica com pontuação', "emitente_documento: soDigitos(o.documento_emitente) || null,", "emitente_documento: texto(o.documento_emitente),"],
  // ── quem precisa de ciência, XML e a resposta ──
  ['a nota cancelada recebe ciência', "d.estado === 'recebida' && d.situacao === 'autorizada' && d.manifestacao === 'nenhuma'", "d.estado === 'recebida' && d.manifestacao === 'nenhuma'"],
  ['a nota de outro destinatário recebe ciência', "d.estado === 'recebida' && d.situacao === 'autorizada' && d.manifestacao === 'nenhuma'", "d.situacao === 'autorizada' && d.manifestacao === 'nenhuma'"],
  ['quem já deu ciência recebe de novo', "d.situacao === 'autorizada' && d.manifestacao === 'nenhuma';", "d.situacao === 'autorizada';"],
  ['o XML de outra nota é aceito', 'xml.includes(`Id="NFe${chave}"`)', 'true'],
  ['a página de erro é aceita como XML', '/<NFe[\\s>]/.test(xml) && ', ''],
  ['a duplicidade (573) vira erro', "    if (sefaz === '573') return { ok: true, erro: null, definitivo: false };\n", ''],
  ['o 135 não vale como ciência', "if (st === 'evento_registrado' || sefaz === '135' || sefaz === '136') return", "if (st === 'evento_registrado' || sefaz === '136') return"],
  ['200 com outro status vale como ciência', "return { ok: false, erro: texto(o.mensagem_sefaz) || 'O emissor não registrou a ciência.', definitivo: false };", 'return { ok: true, erro: null, definitivo: false };'],
  ['o 400 não é definitivo', 'if (status === 400 || status === 404 || status === 415)', 'if (status === 415)'],
  ['o 500 é definitivo', 'if (status === 400 || status === 404 || status === 415)', 'if (status >= 400)'],
  ['200 sem JSON vale como ciência', 'if (status === 200 && o) {', 'if (status === 200) {'],
  // ── a rodada ──
  ['sem token chama o emissor', 'if (!ent.token.trim()) {', 'if (false) {'],
  ['sem token não registra a leitura', "neste ambiente.'; return registrarEFechar(r, ent, repo); }", "neste ambiente.'; return r; }"],
  ['CNPJ torto não registra a leitura', "não tem 14 dígitos.'; return registrarEFechar(r, ent, repo); }", "não tem 14 dígitos.'; return r; }"],
  ['CNPJ torto chama o emissor', 'if (!/^\\d{14}$/.test(cnpj)) {', 'if (false) {'],
  ['o CNPJ vai com pontuação', 'const cnpj = soDigitos(ent.cnpj);', 'const cnpj = ent.cnpj;'],
  ['o endereço do emissor não é conferido', 'if (!/^https:\\/\\/\\S+$/.test(ent.baseDaApi.trim())) {', 'if (false) {'],
  ['o endereço sem https vale', '/^https:\\/\\/\\S+$/.test(ent.baseDaApi.trim())', '/^\\S+$/.test(ent.baseDaApi.trim())'],
  ['a barra do fim do endereço fica', ".replace(/\\/+$/, '')", ''],
  ['o teto de chamadas é ignorado', "if (r.chamadas >= teto) throw", 'if (false) throw'],
  ['atingir o teto vira erro', "r.ok = e.motivo === 'teto'; r.erro = e.motivo === 'teto' ? null : e.message;", 'r.ok = false; r.erro = e.message;'],
  ['o pedido de espera (429) não para a rodada', 'if (resp.status === 429) throw', 'if (false) throw'],
  ['o token recusado vira "lista não entregue"', 'if (resp.status === 401 || resp.status === 403) throw new FalhaFatal(', 'if (false) throw new FalhaFatal('],
  ['a lista com erro é lida como lista', 'if (resp.status !== 200) throw new FalhaFatal(`O emissor não entregou a lista de notas (resposta ${resp.status}).`);', ''],
  ['a versão avança antes de guardar a página', '      if (docs.length) await repo.gravarDocumentos(docs);', '      if (lista.maiorVersao) await repo.avancarVersao(ent.empresa, lista.maiorVersao);\n      if (docs.length) await repo.gravarDocumentos(docs);'],
  ['a página cheia sem versão nova repete sem fim', '} else if (lista.quantos >= POR_PAGINA) {', '} else if (false) {'],
  ['a leitura sempre pede a versão zero', '&versao=${cursor}`', '&versao=0`'],
  ['o cursor não anda entre as páginas', '        cursor = lista.maiorVersao;\n', ''],
  ['a versão final não é anotada', '        r.versaoFinal = cursor;\n', ''],
  ['a nota de outro destinatário entra como nossa', "if (d.estado === 'recebida' && dest && dest !== cnpj) {", 'if (false) {'],
  ['a nota sem destinatário é descartada', 'dest && dest !== cnpj', 'dest !== cnpj'],
  ['a nota é gravada sempre como da ACN', 'return { ...d, empresa: ent.empresa };', "return { ...d, empresa: 'ACN' };"],
  ['as ilegíveis entram na conta das lidas', "r.lidas += docs.filter(d => d.estado === 'recebida').length;", 'r.lidas += docs.length;'],
  ['a ciência sai mesmo com o interruptor desligado', 'if (ent.cienciaAutomatica) {', 'if (true) {'],
  ['toda ciência conta como feita', 'if (res.ok) r.ciencias++; else r.falhasDeCiencia++;', 'r.ciencias++;'],
  ['a ciência que falhou não é registrada', 'await repo.registrarCiencia(ent.empresa, chave, res);', ''],
  ['o XML é gravado sem conferir de quem é', 'if (xmlEhDaNota(xml, chave)) {', 'if (true) {'],
  ['o XML que ainda não existe vira erro', "await repo.registrarTentativaDeXml(ent.empresa, chave, null);", "await repo.registrarTentativaDeXml(ent.empresa, chave, 'erro');"],
  ['o erro do XML não é registrado', 'await repo.registrarTentativaDeXml(ent.empresa, chave, `resposta ${resp.status}`);', ''],
  ['a rodada com erro nunca fica com erro', "else r.erro = e instanceof Error ? e.message : 'Falha desconhecida na rodada.';", 'else r.ok = true;'],
  ['a rodada boa nunca fica ok', '    r.ok = true;\n  } catch (e) {', '  } catch (e) {'],
  ['a leitura é registrada sempre como boa', 'ok: r.erro === null,', 'ok: true,'],
  ['a falha ao registrar a leitura é calada', "catch (e) { r.ok = false; r.erro = r.erro ?? (e instanceof Error ? e.message : 'Não foi possível registrar a leitura.'); }", 'catch (e) { }'],
  ['o resumo esconde o erro', 'if (r.erro) return `${r.empresa}: ${r.erro}`;', ''],
  ['o resumo não diz quantas notas', "`${r.lidas} nota(s) lida(s)`, ", ''],
];
// no Windows outro programa (antivírus, servidor de desenvolvimento) pode segurar o arquivo por um instante: sem repetir, o defeito ficaria plantado
const gravar = (arq, texto) => { for (let i = 1; ; i++) { try { fs.writeFileSync(arq, texto); return; } catch (e) { if (i >= 40) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } } };
const original = fs.readFileSync(NUCLEO, 'utf8');
let pegos = 0, total = 0;
try {
  for (const [nome, de, para] of defeitos) {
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
