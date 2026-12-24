// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras da EMISSÃO DE TESTE pelo emissor (F3, 23/12/2026) os pega
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_emissor_emitir.cjs). Cada defeito diz o nome, o trecho que existe e o trecho estragado.
// O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const NUCLEO = 'supabase/functions/emissor-emitir/nucleo.ts';
const TESTE = 'src/__tests__/regras/emissor_emitir.test.ts';
const defeitos = [
  // ── a autorização e os números ──
  ['a autorização esquece os dois pontos', "'Basic ' + btoa(token + ':')", "'Basic ' + btoa(token)"],
  ['a autorização manda o token sem Basic', "Authorization: autorizacaoBasic(cred.token)", "Authorization: cred.token"],
  ['a emissão fica com 50 tentativas de envio', 'export const TENTATIVAS_DE_ENVIO = 5;', 'export const TENTATIVAS_DE_ENVIO = 50;'],
  ['o pedido falha na 1ª tentativa', 'export const TENTATIVAS_DE_ENVIO = 5;', 'export const TENTATIVAS_DE_ENVIO = 1;'],
  ['a consulta desiste na 1ª vez', 'export const TENTATIVAS_DE_CONSULTA = 2000;', 'export const TENTATIVAS_DE_CONSULTA = 1;'],
  // ── ler o que o emissor devolve ──
  ['"autorizado" não vira autorizada', "if (st === 'autorizado') return { ...comum, situacao: 'autorizada' };", "if (st === 'autorizado') return { ...comum, situacao: 'processando' };"],
  ['status que não conhece vira autorizada', "return { ...comum, situacao: 'processando', mensagem: `Situação não reconhecida do emissor: ${st || '(sem status)'}. A nota continua sendo consultada.` };", "return { ...comum, situacao: 'autorizada' };"],
  ['"autorizada" (com o a final) também vale como autorizada', "if (st === 'autorizado')", "if (st === 'autorizado' || st === 'autorizada')"],
  ['a rejeição da Fazenda vira "erro"', "if (st === 'erro_autorizacao') return { ...comum, situacao: 'rejeitada'", "if (st === 'erro_autorizacao') return { ...comum, situacao: 'erro'"],
  ['a rejeição da Fazenda some o motivo', "mensagem: comum.mensagem || 'A Fazenda rejeitou a nota (sem detalhe).' };", "mensagem: undefined };"],
  ['denegada vira rejeitada', "if (st === 'denegado') return { ...comum, situacao: 'denegada'", "if (st === 'denegado') return { ...comum, situacao: 'rejeitada'"],
  ['cancelada vira autorizada', "if (st === 'cancelado') return { ...comum, situacao: 'cancelada'", "if (st === 'cancelado') return { ...comum, situacao: 'autorizada'"],
  ['processando vira autorizada', "if (st === 'processando_autorizacao') return { ...comum, situacao: 'processando'", "if (st === 'processando_autorizacao') return { ...comum, situacao: 'autorizada'"],
  ['corpo que não é JSON vira uma nota processando', "try { json = JSON.parse(corpo); } catch { return null; }\n  const o = objeto(json);\n  if (!o) return null;", "try { json = JSON.parse(corpo); } catch { return { situacao: 'processando' }; }\n  const o = objeto(json);\n  if (!o) return { situacao: 'processando' };"],
  ['a chave da nota não é lida', "chave: texto(o.chave_nfe) || texto(o.chave)", "chave: undefined"],
  ['o número da nota não é lido', "numero: texto(o.numero), serie: texto(o.serie)", "numero: undefined, serie: texto(o.serie)"],
  ['os motivos de uma lista de erros somem', "if (Array.isArray(o.erros)) {", "if (false) {"],
  ['o campo do erro some', "partes.push(campo ? `${campo}: ${msg}` : msg);", "partes.push(msg);"],
  ['os motivos passam de 1500 caracteres', "return partes.join(' · ').slice(0, 1500);", "return partes.join(' · ');"],
  // ── enviar ──
  ['o corpo vai alterado ao emissor', "const resp = await chamar(cred, 'POST', `/nfe?ref=${encodeURIComponent(p.ref)}`, p.payload);", "const resp = await chamar(cred, 'POST', `/nfe?ref=${encodeURIComponent(p.ref)}`, p.payload.trim() + ' ');"],
  ['a referência não vai na URL', "`/nfe?ref=${encodeURIComponent(p.ref)}`", "`/nfe`"],
  ['o pedido de PRODUÇÃO é enviado', "if (p.ambiente !== 'homologacao') {", "if (false) {"],
  ['a credencial de PRODUÇÃO é aceita', "if (ambiente !== 'homologacao') return null;\n    const c = ent.credenciais(empresa, ambiente);", "const c = ent.credenciais(empresa, ambiente);"],
  ['endereço sem https é aceito', "/^https:\\/\\/\\S+$/.test(c.baseDaApi.trim()) ? { baseDaApi: c.baseDaApi.trim(), token: c.token } : null;", "c.baseDaApi.trim() ? { baseDaApi: c.baseDaApi.trim(), token: c.token } : null;"],
  ['token em branco é aceito', "return c && c.token.trim() && /^https", "return c && /^https"],
  ['sem credencial, o pedido gasta a tentativa', "await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', devolver_tentativa: true, mensagem: 'A empresa ainda não tem token", "await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', mensagem: 'A empresa ainda não tem token"],
  ['o envio aceito não marca a hora de envio', "? { ...lida, etapa: 'envio', enviada: true }\n            : { situacao: 'processando', etapa: 'envio', enviada: true,", "? { ...lida, etapa: 'envio' }\n            : { situacao: 'processando', etapa: 'envio', enviada: true,"],
  ['resposta de sucesso ilegível vira autorizada', ": { situacao: 'processando', etapa: 'envio', enviada: true, mensagem: 'O emissor aceitou o pedido mas a resposta não foi reconhecida; a nota segue sendo consultada.' };", ": { situacao: 'autorizada', etapa: 'envio', enviada: true };"],
  ['o erro de validação não pergunta se a nota já existe', "const existente = await perguntar(cred, p.ref);\n          if (existente) {", "const existente = null as NotaLida | null;\n          if (existente) {"],
  ['o erro de validação perde os motivos', "mensagem: motivo || `O emissor recusou o pedido (resposta ${resp.status}) sem dizer o motivo.`", "mensagem: `O emissor recusou o pedido (resposta ${resp.status}) sem dizer o motivo.`"],
  ['o erro de validação marca a nota como enviada', "etapa: 'envio', enviada: false, codigo_status: `http_${resp.status}`", "etapa: 'envio', enviada: true, codigo_status: `http_${resp.status}`"],
  ['o 5xx vira rejeição', "} else {\n          await falhaDoEnvio(p, `o emissor respondeu ${resp.status}`);", "} else {\n          await repo.registrar(p.id, { situacao: 'rejeitada', etapa: 'envio', mensagem: 'x' });"],
  ['nunca pergunta antes de reenviar', "if (p.tentativas_envio > 1) nota = await perguntar(cred, p.ref);", "if (false) nota = await perguntar(cred, p.ref);"],
  ['pergunta antes de reenviar já na 1ª tentativa', "if (p.tentativas_envio > 1) nota = await perguntar(cred, p.ref);", "nota = await perguntar(cred, p.ref);"],
  ['a falha de envio não conta tentativa nem avisa', "else await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', mensagem: `Falha ao enviar (${motivo}). Nova tentativa na próxima rodada.` });", "else { /* nada */ }"],
  ['nunca vira erro depois de muitas tentativas', "if (p.tentativas_envio >= TENTATIVAS_DE_ENVIO) {", "if (false) {"],
  // ── token, limite e teto ──
  ['o token recusado não para nem avisa', "if (resp.status === 401 || resp.status === 403) throw new ParadaDaRodada('token', 'O emissor recusou o token desta empresa (confira o token e o ambiente).');", ""],
  ['só o 401 vale como token recusado', "resp.status === 401 || resp.status === 403", "resp.status === 401"],
  ['o limite de pedidos (429) não para a rodada', "if (resp.status === 429) throw new ParadaDaRodada('limite', 'O emissor pediu para esperar (limite de pedidos por minuto).');", ""],
  ['o token recusado de uma empresa derruba as outras', "if (e.motivo === 'token') { semToken.set(p.empresa, `${e.message} (empresa ${p.empresa})`); continue; }", ""],
  ['o pedido que sofreu token recusado gasta a tentativa', "await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', devolver_tentativa: true, ...(e.motivo !== 'teto'", "await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', ...(e.motivo !== 'teto'"],
  ['o resto do lote não recebe a tentativa de volta', "for (const resto of lote.slice(i + 1)) await repo.registrar(resto.id, { situacao: 'pedida', etapa: 'envio', devolver_tentativa: true });", ""],
  ['o outro pedido da empresa sem token não devolve a tentativa', "if (semToken.has(p.empresa)) { await repo.registrar(p.id, { situacao: 'pedida', etapa: 'envio', devolver_tentativa: true, mensagem: semToken.get(p.empresa) }); continue; }", "if (semToken.has(p.empresa)) { continue; }"],
  ['o teto de chamadas não existe', "if (r.chamadas >= teto) throw new ParadaDaRodada('teto', 'Teto de chamadas da rodada atingido.');", ""],
  ['o teto vira erro da rodada', "r.ok = e.motivo === 'teto'; r.erro = e.motivo === 'teto' ? null : e.message;", "r.ok = false; r.erro = e.message;"],
  ['a rodada com token recusado termina como ok', "r.ok = semToken.size === 0;", "r.ok = true;"],
  // ── a ordem e as consultas ──
  ['a consulta sem resposta útil vira rejeição', "else await repo.registrar(c.id, { situacao: 'processando', etapa: 'consulta', mensagem: `Consulta sem resposta útil (${motivo}).` });", "else await repo.registrar(c.id, { situacao: 'rejeitada', etapa: 'consulta', mensagem: `Consulta sem resposta útil (${motivo}).` });"],
  ['a consulta que dá 404 apaga a nota', "if (resp.status === 404) return null;\n    if (resp.status !== 200) throw", "if (resp.status === 404) return { situacao: 'erro' } as NotaLida;\n    if (resp.status !== 200) throw"],
  ['a consulta de resposta 500 vale como nota', "if (resp.status !== 200) throw new Error(`o emissor respondeu ${resp.status} à consulta`);\n    const nota = lerNota(await resp.texto());", "const nota = lerNota(await resp.texto());"],
  // ── revisão independente de 23/12/2026 ──
  ['o tempo da função acabando gasta a tentativa do pedido', "catch (e) { if (e instanceof SemTempo) throw new ParadaDaRodada('teto', e.message); throw e; }", "catch (e) { throw e; }"],
  ['a última tentativa vira erro sem perguntar ao emissor', "const existente = await perguntar(cred, p.ref);\n        if (existente) { await repo.registrar(p.id, { ...existente, etapa: 'envio', enviada: true }); r.enviadas++; contar(existente.situacao); return; }", ""],
  ['o 404 no envio rejeita o pedido para sempre', "} else if (resp.status === 404 || resp.status === 408 || resp.status === 425) {", "} else if (false) {"],
  ['o 408 no envio rejeita o pedido para sempre', "resp.status === 404 || resp.status === 408 || resp.status === 425", "resp.status === 404 || resp.status === 425"],
  ['a nota processando para sempre nunca vira erro', "if (nota && nota.situacao === 'processando' && c.tentativas_consulta + 1 >= TENTATIVAS_DE_CONSULTA) await semResposta(c, 'a nota segue processando no emissor');\n        else if (nota)", "if (nota)"],
  ['a nota autorizada herda a frase velha', "situacao: 'autorizada', mensagem: comum.mensagem ?? '' };", "situacao: 'autorizada' };"],
  // ── o aviso (webhook) ──
  ['o aviso aceita referência de outro ambiente', "if (!e || e.ambiente !== 'homologacao') return { achou: false, situacao: null, erro: null };", "if (!e) return { achou: false, situacao: null, erro: null };"],
  ['o aviso aceita referência torta', "if (!/^[A-Za-z0-9_-]{8,60}$/.test(ref)) return { achou: false, situacao: null, erro: null };", ""],
  ['o aviso não consulta e crê no que veio', "const resp = await http({ metodo: 'GET', url: `${c.baseDaApi.trim().replace(/\\/+$/, '')}/nfe/${encodeURIComponent(e.ref)}`", "const resp = await http({ metodo: 'GET', url: `${c.baseDaApi.trim().replace(/\\/+$/, '')}/nfe/x${encodeURIComponent(e.ref)}`"],
  ['o aviso registra mesmo com resposta que não é 200', "if (resp.status !== 200) return { achou: true, situacao: e.situacao, erro: `O emissor respondeu ${resp.status} à consulta.` };\n    const nota = lerNota(await resp.texto());\n    if (!nota) return { achou: true", "const nota = lerNota(await resp.texto());\n    if (!nota) return { achou: true"],
  ['o aviso derruba com a falha de rede', "return { achou: true, situacao: e.situacao, erro: err instanceof Error ? err.message : 'Falha ao consultar o emissor.' };", "throw err;"],
  ['o aviso sem token registra assim mesmo', "if (!c || !c.token.trim() || !/^https:\\/\\/\\S+$/.test(c.baseDaApi.trim())) return { achou: true, situacao: e.situacao, erro: 'A empresa não tem token ou endereço do emissor configurado.' };", ""],
  // ── o resumo ──
  ['o resumo esconde o erro da rodada', "if (r.erro) return r.erro;", ""],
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
