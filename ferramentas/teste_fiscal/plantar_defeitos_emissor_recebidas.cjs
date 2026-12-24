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
  ['o resumo permitido deixa passar qualquer campo (valor de imposto, de produtos…)', 'for (const k of campos) if (k in o) r[k] = o[k];\n  return r;', 'return o;'],
  ['"nulo" não vira "nenhuma"', "manifestacao === 'nulo' ? 'nenhuma'", "manifestacao === 'nuloX' ? 'nenhuma'"],
  ['chave curta é aceita', 'if (chave.length !== formato.digitos)', 'if (chave.length < 1)'],
  ['versão negativa é aceita', 'return Number.isSafeInteger(n) && n >= 0 ? n : null;', 'return Number.isSafeInteger(n) ? n : null;'],
  ['versão com casas é aceita', 'return Number.isSafeInteger(n) && n >= 0 ? n : null;', 'return Number.isFinite(n) && n >= 0 ? n : null;'],
  ['versão nula vale zero', "if (typeof x !== 'number' && typeof x !== 'string') return null;", ''],
  ['versão vazia vale zero', "if (typeof x === 'string' && !x.trim()) return null;", ''],
  ['o cabeçalho da versão máxima volta a mover o cursor', "  const total = Number(cabecalho('X-Total-Count'));", "  const cabx = Number(cabecalho('X-Max-Version'));\n  if (Number.isFinite(cabx) && cabx > 0 && (maior === null || cabx > maior)) maior = cabx;\n  const total = Number(cabecalho('X-Total-Count'));"],
  ['o resumo guardado leva todos os campos', 'bruto: permitidos,\n    });', 'bruto: semValor,\n    });'],
  ['o item de chave torta guarda todos os campos', 'docs.push(ilegivel(tipo, versaoLida ?? 0, semValor, permitidos, `chave', 'docs.push(ilegivel(tipo, versaoLida ?? 0, semValor, semValor, `chave'],
  ['o total do servidor nunca vem', "totalNoServidor: Number.isFinite(total) && cabecalho('X-Total-Count') !== null ? total : null", 'totalNoServidor: null'],
  ['corpo que não é lista vira lista vazia', "if (!Array.isArray(json)) return { ok: false, erro: 'O emissor não devolveu uma lista de notas.' };", `if (!Array.isArray(json)) return ${LISTA_VAZIA};`],
  ['corpo que não é JSON vira lista vazia', "catch { return { ok: false, erro: 'O emissor devolveu uma resposta que não é JSON.' }; }", `catch { return ${LISTA_VAZIA}; }`],
  ['a versão do item ilegível conta como a maior', "if (maior === null || versaoBruta > maior) maior = versaoBruta;\n  }", "if (maior === null || versaoBruta > maior) maior = versaoBruta;\n  }\n  for (const d of docs) if (d.estado === 'ilegivel' && (maior === null || d.versao > maior)) maior = d.versao;"],
  ['todo item ilegível ganha a mesma chave', 'chave: `ilegivel-${impressaoDoItem(conteudo)}`', 'chave: `ilegivel-x`'],
  ['a chave do ilegível olha só o resumo permitido', 'chave: `ilegivel-${impressaoDoItem(conteudo)}`', 'chave: `ilegivel-${impressaoDoItem(bruto)}`'],
  // ── uma nota que falha não trava as outras (revisão de 23/12/2026) ──
  ['a falha de rede no XML não conta tentativa', 'await repo.registrarTentativaDeXml(ent.empresa, chave, `falha de rede: ${falhaDaRede}`);', ''],
  ['a falha de rede no XML derruba a rodada', 'catch (e) { falhaDaRede = falhaDaNota(e); }', 'catch (e) { throw e; }'],
  ['a falha de rede na ciência derruba a rodada', 'res = { ok: false, erro: `A ciência não foi registrada (${falhaDaNota(e)})`, definitivo: false };', 'throw e;'],
  ['o emissor caído nunca para a rodada (XML)', 'if (++falhasSeguidas >= FALHAS_SEGUIDAS_PARA_PARAR) throw new FalhaFatal(\'O emissor parou de responder durante a rodada.\');\n        continue;', 'falhasSeguidas++;\n        continue;'],
  ['o emissor caído nunca para a rodada (ciência)', 'if (semResposta && ++falhasSeguidas >= FALHAS_SEGUIDAS_PARA_PARAR)', 'if (semResposta && ++falhasSeguidas >= 9999)'],
  ['a resposta boa não zera as falhas seguidas (XML)', 'if (resp.status === 200) xml = await resp.texto(); falhasSeguidas = 0; }', 'if (resp.status === 200) xml = await resp.texto(); }'],
  ['o banco recusar o XML não conta tentativa', 'await repo.registrarTentativaDeXml(ent.empresa, chave, `o banco não guardou o XML: ${e instanceof Error ? e.message : \'erro desconhecido\'}`);', 'void e;'],
  ['o banco recusar o XML derruba a rodada', 'catch (e) { await repo.registrarTentativaDeXml(ent.empresa, chave, `o banco não guardou', 'catch (e) { throw e; await repo.registrarTentativaDeXml(ent.empresa, chave, `o banco não guardou'],
  ['parar a rodada exige 1 falha só', 'export const FALHAS_SEGUIDAS_PARA_PARAR = 3;', 'export const FALHAS_SEGUIDAS_PARA_PARAR = 1;'],
  ['a impressão do item muda a cada leitura', 'return (h >>> 0).toString(36);', 'return Math.random().toString(36);'],
  ['a impressão não depende do conteúdo', "const s = JSON.stringify(conteudo) ?? '';", "const s = '';"],
  ['o cancelamento some do resumo', 'cancelada_em: texto(o.data_cancelamento), cancelamento_motivo: texto(o[formato.motivo]),', 'cancelada_em: null, cancelamento_motivo: null,'],
  ['a carta de correção some do resumo', 'carta_correcao_em: texto(o.data_carta_correcao),', 'carta_correcao_em: null,'],
  ['o CNPJ do emitente fica com pontuação', 'emitente_documento: soDigitos(o[formato.documento]) || null,', 'emitente_documento: texto(o[formato.documento]),'],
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
  ['atingir o teto vira erro', "r.ok = e.motivo === 'teto' && errosDosExtras.length === 0; r.erro = e.motivo === 'teto' ? null : e.message;", 'r.ok = false; r.erro = e.message;'],
  ['o pedido de espera (429) não para a rodada', 'if (resp.status === 429) throw', 'if (false) throw'],
  ['o token recusado vira "lista não entregue"', 'if (resp.status === 401 || resp.status === 403) throw new FalhaFatal(', 'if (false) throw new FalhaFatal('],
  ['a lista com erro é lida como lista', 'if (resp.status !== 200) throw new FalhaFatal(`O emissor não entregou a lista de notas (resposta ${resp.status}).`);', ''],
  ['a versão avança antes de guardar a página', '      if (docs.length) await repo.gravarDocumentos(docs);\n      r.lidas', '      if (lista.maiorVersao) await repo.avancarVersao(ent.empresa, lista.maiorVersao);\n      if (docs.length) await repo.gravarDocumentos(docs);\n      r.lidas'],
  ['a página cheia sem versão nova repete sem fim', '        r.versaoFinal = cursor;\n      } else if (lista.quantos >= POR_PAGINA) {', '        r.versaoFinal = cursor;\n      } else if (false) {'],
  ['a leitura sempre pede a versão zero', 'nfes_recebidas?cnpj=${cnpj}&versao=${cursor}`', 'nfes_recebidas?cnpj=${cnpj}&versao=0`'],
  ['o cursor não anda entre as páginas', '        cursor = lista.maiorVersao;\n        r.versaoFinal = cursor;\n', '        r.versaoFinal = lista.maiorVersao;\n'],
  ['a versão final não é anotada', '        r.versaoFinal = cursor;\n', ''],
  ['a nota de outro destinatário entra como nossa', "if (d.estado === 'recebida' && dest && dest !== cnpj) {", 'if (false) {'],
  ['a nota sem destinatário é descartada', 'dest && dest !== cnpj', 'dest !== cnpj'],
  ['a nota é gravada sempre como da ACN', 'return { ...d, empresa: ent.empresa };', "return { ...d, empresa: 'ACN' };"],
  ['as ilegíveis entram na conta das lidas', "r.lidas += docs.filter(d => d.estado === 'recebida').length;", 'r.lidas += docs.length;'],
  ['a ciência sai mesmo com o interruptor desligado', 'if (ent.cienciaAutomatica) {', 'if (true) {'],
  ['toda ciência conta como feita', 'if (res.ok) r.ciencias++; else r.falhasDeCiencia++;', 'r.ciencias++;'],
  ['a ciência que falhou não é registrada', 'await repo.registrarCiencia(ent.empresa, chave, res);', ''],
  ['o XML é gravado sem conferir de quem é', 'if (xmlEhDaNota(xml, chave, tipo)) {', 'if (true) {'],
  ['o XML que ainda não existe vira erro', "await repo.registrarTentativaDeXml(ent.empresa, chave, null);", "await repo.registrarTentativaDeXml(ent.empresa, chave, 'erro');"],
  ['o erro do XML não é registrado', 'await repo.registrarTentativaDeXml(ent.empresa, chave, `resposta ${resp ? resp.status : \'nenhuma\'}`);', ''],
  ['a rodada com erro nunca fica com erro', "else r.erro = e instanceof Error ? e.message : 'Falha desconhecida na rodada.';", 'else r.ok = true;'],
  ['a rodada boa nunca fica ok', '    r.ok = errosDosExtras.length === 0;\n', ''],
  ['a leitura é registrada sempre como boa', 'ok: r.erro === null,', 'ok: true,'],
  ['a falha ao registrar a leitura é calada', "catch (e) { r.ok = false; r.erro = r.erro ?? (e instanceof Error ? e.message : 'Não foi possível registrar a leitura.'); }", 'catch (e) { }'],
  ['o resumo esconde o erro', 'if (r.erro) return `${r.empresa}: ${r.erro}`;', ''],
  ['o resumo não diz quantas notas', "`${r.lidas} nota(s) lida(s)`, ", ''],
  // frete (CT-e) e serviço (NFS-e), 24/12/2026
  ['a situação do frete fica no masculino', 'situacao && (SITUACAO_NO_FEMININO[situacao] ?? situacao),', 'situacao,'],
  ['o frete de outro destinatário fica de lado', 'const docs: DocumentoParaGravar[] = lista.docs.map(d => ({ ...d, empresa: ent.empresa }));', "const docs: DocumentoParaGravar[] = lista.docs.map(d => ({ ...d, empresa: ent.empresa, estado: 'ignorada' as const }));"],
  ['a falha do frete derruba o serviço', '        if (e instanceof ParadaDaRodada) throw e;\n        errosDosExtras.push', '        throw e;\n        errosDosExtras.push'],
  ['a falha do frete some', 'r.ok = errosDosExtras.length === 0;', 'r.ok = true;'],
  ['a falha do frete não diz o motivo', "if (errosDosExtras.length) r.erro = [r.erro, ...errosDosExtras].filter(Boolean).join(' ');", ''],
  ['lê frete e serviço com a chave desligada', 'if (versaoDoTipo === undefined) continue;', ''],
  ['a nota de serviço aceita chave de 44 dígitos', "nfse: { chave: 'chave_nfse', digitos: 50,", "nfse: { chave: 'chave_nfse', digitos: 44,"],
  ['o cursor do frete não anda', 'await repo.avancarVersaoDoTipo(ent.empresa, tipo, lista.maiorVersao);', ''],
  ['o XML do frete é buscado como o da nota', 'await buscarXmls(tipo, await repo.semXmlDoTipo(', "await buscarXmls('nfe', await repo.semXmlDoTipo("],
  ['o XML do serviço é aceito sem conferir o identificador', 'xml.includes(`Id="NFS${chave}"`)', 'true'],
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
