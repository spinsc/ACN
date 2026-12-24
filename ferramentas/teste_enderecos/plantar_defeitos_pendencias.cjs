// Planta defeitos nas pendências de fabricação e compra (PLANO_PCP 7.1 e 0.6), um de cada vez, e confere que o teste certo pega cada um.
//  - as regras (src/OpPendenciasRegras.ts) são pegas pelo teste de regra (Vitest, op_pendencias_regras.test.ts);
//  - a gravação pela função do banco (src/OpPendenciasDados.ts e o clique em src/OpPendencias.tsx) é pega pelo teste de navegador teste_pendencia_marcar.cjs
//    (precisa do servidor de desenvolvimento DESTA pasta em BASE e do NODE_PATH com o puppeteer-core).
// Os arquivos voltam ao normal no fim, aconteça o que acontecer. Da raiz: BASE=... SEM_BANCO=1 NODE_PATH=... node ferramentas/teste_enderecos/plantar_defeitos_pendencias.cjs   (SO=texto filtra pelo nome)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const R = 'src/OpPendenciasRegras.ts';
const REGRA = ['vitest', 'src/__tests__/regras/op_pendencias_regras.test.ts'];
const TELA = (cenas) => ({ tela: cenas });
const defeitos = [
  // as regras
  [R, REGRA, 'o desenvolvimento de outra origem passa a segurar a OP', "if (v.tipo === 'engenharia_desenvolvimento') return v.origem === 'pcp';", "if (v.tipo === 'engenharia_desenvolvimento') return true;"],
  [R, REGRA, 'a pendência cancelada passa a segurar', "if (foiCancelada(v)) return false;\n  if (ehAvisoDeCompra(v)) return false;", "if (ehAvisoDeCompra(v)) return false;"],
  [R, REGRA, 'o aviso [COMPRA RECEBIDA] passa a segurar', "if (foiCancelada(v)) return false;\n  if (ehAvisoDeCompra(v)) return false;", "if (foiCancelada(v)) return false;"],
  [R, REGRA, 'a Engenharia passa a segurar', "export const SETORES_QUE_SEGURAM = ['Serralheria', 'Chicotes', 'Compras'];", "export const SETORES_QUE_SEGURAM = ['Serralheria', 'Chicotes', 'Compras', 'Engenharia'];"],
  [R, REGRA, 'o setor é comparado com acento', "return SETORES_QUE_SEGURAM.some(s => norm(v.setor) === norm(s));", "return SETORES_QUE_SEGURAM.some(s => v.setor === s);"],
  [R, REGRA, 'a compra recebida deixa de vir cumprida', "recebido: ehDesenvolvimentoDoPcp(v) || compraJaRecebida(v) || !!reg.recebido,", "recebido: ehDesenvolvimentoDoPcp(v) || !!reg.recebido,"],
  [R, REGRA, 'o desenvolvimento do PCP deixa de vir recebido', "recebido: ehDesenvolvimentoDoPcp(v) || compraJaRecebida(v) || !!reg.recebido,", "recebido: compraJaRecebida(v) || !!reg.recebido,"],
  [R, REGRA, 'a fabricação "recebida" vale como compra recebida', "export const compraJaRecebida = (v: PendenciaLida | null | undefined) => (v?.setor === 'Compras' || v?.grupo === 'compra') && /^recebid/", "export const compraJaRecebida = (v: PendenciaLida | null | undefined) => (true) && /^recebid/"],
  [R, REGRA, 'a pendência fecha sem a liberação do PCP', "return e.setor && e.recebido && e.liberado;\n};", "return e.setor && e.recebido;\n};"],
  [R, REGRA, 'a marca da pendência é lida da chave errada', "const registroDaOp = (op: Opl | null | undefined, id: unknown) => (op?.pendencias_kit || {})[String(id)] || {};", "const registroDaOp = (op: Opl | null | undefined, id: unknown) => (op?.pendencias_kit || {})[String(id)] || (op?.pendencias_kit || {})[Object.keys(op?.pendencias_kit || {})[0]] || {};"],
  [R, REGRA, 'a Serralheria passa a travar o Kit 100%', "export const naoTravaOKit = (p: PendenciaLida) => norm(p?.setor) === 'serralheria';", "export const naoTravaOKit = (p: PendenciaLida) => false;"],
  [R, REGRA, 'o Kit 100% deixa de exigir o recebimento', "    return p.aberto || !reg.recebido;\n  });\n}\n\n/** Só os itens que o SETOR", "    return p.aberto;\n  });\n}\n\n/** Só os itens que o SETOR"],
  [R, REGRA, 'travaRecebimento lista também o que o setor não concluiu', "    return !p.aberto && !reg.recebido;", "    return !reg.recebido;"],
  [R, REGRA, 'o PCP pode liberar o que o Almoxarifado ainda não recebeu', "    return !p.aberto && !!reg.recebido && !reg.liberado;", "    return !p.aberto && !reg.liberado;"],
  [R, REGRA, 'a Produção conclui sem a liberação do PCP', "    return p.aberto || !reg.recebido || !reg.liberado;", "    return p.aberto || !reg.recebido;"],
  [R, REGRA, 'o progresso conta o recebimento do desenvolvimento do PCP', "return s + Number(e.setor) + (ehDesenvolvimentoDoPcp(v) ? 0 : Number(e.recebido)) + Number(e.liberado);", "return s + Number(e.setor) + Number(e.recebido) + Number(e.liberado);"],
  [R, REGRA, 'o desenvolvimento do PCP vale 3 etapas no total', "(ehDesenvolvimentoDoPcp(v) ? 2 : 3)", "3"],
  [R, REGRA, 'sem pendência o progresso é zero', "if (!todas.length) return { total: 0, feitas: 0, pct: 100, pendentes: [] };", "if (!todas.length) return { total: 0, feitas: 0, pct: 0, pendentes: [] };"],
  [R, REGRA, 'o bloqueio com lista vazia devolve texto', "if (!abertas?.length) return '';", "if (!abertas) return '';"],
  [R, REGRA, 'a frase da leitura recusada deixa de dizer que não é "nenhuma"', " Por isso não dá para dizer que não há nenhuma — tente de novo.", " Tente de novo."],
  [R, REGRA, 'o registro do índice muda a coluna da OP', "const reg = { ...registroDaOp(op, p.id) };", "const reg = registroDaOp(op, p.id);"],
  [R, REGRA, 'a linha do histórico confunde os setores', "? { setor: 'Almoxarifado',", "? { setor: 'PCP',"],
  // a gravação (0.6)
  ['src/OpPendenciasDados.ts', TELA('A'), 'a etapa vai trocada para a função', "p_etapa: etapa, p_por: por", "p_etapa: etapa === 'recebido' ? 'liberado' : 'recebido', p_por: por"],
  ['src/OpPendenciasDados.ts', TELA('A'), 'o nome de quem clicou não vai', "p_etapa: etapa, p_por: por", "p_etapa: etapa, p_por: ''"],
  ['src/OpPendenciasDados.ts', TELA('A'), 'a pendência vai trocada pela OP', "p_pendencia: String(vinculo.id)", "p_pendencia: String(op.id)"],
  ['src/OpPendenciasDados.ts', TELA('B'), 'a etapa já marcada grava histórico de novo', "  if (r.ja_marcada === true) return { ok: true, pendenciasKit, jaMarcada: true, por: String(r.marca?.por || '—'), semHistorico: false };\n", ""],
  ['src/OpPendenciasDados.ts', TELA('C'), 'o erro do banco vale como registrado', "  if (error) return { ok: false, erro: explicarErroDoBanco(error) };\n", ""],
  ['src/OpPendenciasDados.ts', TELA('D'), 'resposta que não é a do banco vale como registrado', "if (!r || r.ok !== true || !kit || typeof kit !== 'object' || Array.isArray(kit)) return", "if (false) return"],
  ['src/OpPendenciasDados.ts', TELA('A'), 'o histórico da OP não é gravado', "  const { error: erroHist } = await supabase.from('logs_movimentacao_opl').insert([{", "  const { error: erroHist } = await supabase.from('logs_movimentacao_opl_zz').insert([{"],
  ['src/OpPendencias.tsx', TELA('B'), 'a tela não avisa que a etapa já estava marcada', "      if (r.jaMarcada) mostrarAviso(", "      if (false) mostrarAviso("],
  ['src/OpPendencias.tsx', TELA('C,D'), 'a falha não é mostrada', "      if (!r.ok) { mostrarAviso('Não foi possível registrar: ' + r.erro, 'erro'); return; }", "      if (!r.ok) { return; }"],
  // (não plantado: "a tela não usa a coluna que o banco devolveu" — a tela do PCP lê a lista de novo depois de marcar, então o `setReg` local só aparece por um instante; vale para o dossiê e a Produção, que não relêem)
  ['src/OpPendencias.tsx', TELA('E'), 'o clique duplo chama duas vezes', "    if (ocupado.current) return;\n    ocupado.current = true;", "    ocupado.current = true;"],
];

const filtro = process.env.SO ? process.env.SO.toLowerCase() : '';
let pegos = 0, total = 0, semAlvo = 0;
for (const [arquivo, como, nome, de, para] of defeitos) {
  if (filtro && !nome.toLowerCase().includes(filtro)) continue;
  total++;
  const alvo = path.join(raiz, arquivo);
  const guardado = fs.readFileSync(alvo);
  const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');
  try {
    const partes = limpo.split(de);
    if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
    fs.writeFileSync(alvo, partes.join(para));
    let r;
    if (Array.isArray(como)) r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', como[1]], { cwd: raiz, encoding: 'utf8', timeout: 180000 });
    else r = spawnSync(process.execPath, ['ferramentas/teste_enderecos/teste_pendencia_marcar.cjs'], { cwd: raiz, encoding: 'utf8', timeout: 300000, env: { ...process.env, SO: como.tela } });
    if (r.status !== 0) { pegos++; console.log('pego   — ' + nome); } else console.log('ESCAPOU — ' + nome);
  } finally {
    fs.writeFileSync(alvo, guardado);
  }
}
console.log(`\n${pegos} de ${total} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === total ? 0 : 1);
