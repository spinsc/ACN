// Planta defeitos NA FIAÇÃO da tela (LogisticaTab, PendenciaProntaDados, OpPendencias), um de cada vez, roda o teste de navegador que deve pegá-lo e confere que ele falha (item 4.5 do PLANO_PCP.md).
// Os arquivos voltam ao normal no fim, aconteça o que acontecer. Precisa do servidor de desenvolvimento DESTA pasta de pé (BASE=http://localhost:5173/ACN/) e do NODE_PATH com o puppeteer-core.
// Da raiz do projeto: BASE=... SEM_BANCO=1 NODE_PATH=... node ferramentas/teste_enderecos/plantar_defeitos_pendencia_pronta_tela.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const AVISO = 'ferramentas/teste_enderecos/teste_pendencia_aviso.cjs';
const TELA = 'ferramentas/teste_enderecos/teste_pcp_pendencias.cjs';

const defeitos = [
  // o aviso ao PCP (Logística)
  ['src/LogisticaTab.tsx', AVISO, 'o recebimento pela janela deixa de avisar o PCP', "      await avisarPcpDaCompra(pedido, currentUser);\n    } else if (form.confere) {", "    } else if (form.confere) {"],
  ['src/LogisticaTab.tsx', AVISO, 'o "+ Novo Registro" deixa de avisar o PCP', "        if (!atualizado.erro && res.fechouPedido) await avisarPcpDaCompra(pedidoDoRecebimento, currentUser);\n", ""],
  ['src/LogisticaTab.tsx', AVISO, 'avisa também quando o pedido NÃO fecha (divergência)', "    const doFornecedor = varias ? ` — ${nomeDoFornecedor}` : '';\n    if (res.fechouPedido) {", "    const doFornecedor = varias ? ` — ${nomeDoFornecedor}` : '';\n    await avisarPcpDaCompra(pedido, currentUser);\n    if (res.fechouPedido) {"],
  ['src/PendenciaProntaDados.ts', AVISO, 'avisa mesmo a pendência que o PCP já liberou', "if (motivo) return { avisados: [], semAviso: motivo };", "if (false) return { avisados: [], semAviso: motivo! };"],
  ['src/PendenciaProntaDados.ts', AVISO, 'a falha da Menção vira "tudo certo"', "return { avisados: r.avisados, erro: r.erro, semHistorico: r.semHistorico };", "return { avisados: r.avisados, semHistorico: r.semHistorico };"],
  ['src/PendenciaProntaDados.ts', AVISO, 'lê a OP mesmo quando a compra não é de OP', "if (!ehCompraDeOp(pedido)) return { avisados: [], semAviso: 'nao_e_de_op' };", ""],
  ['src/PendenciaProntaDados.ts', AVISO, 'o aviso sai em nome de outro setor', "setorOrigem: 'Logística'", "setorOrigem: 'Compras'"],
  // o checklist (PCP)
  ['src/OpPendencias.tsx', TELA, 'a frase de "esperando quem" some', "const vez = !temBotao(modo, e) ? esperandoQuem(v, e) : null;", "const vez = null;"],
  ['src/OpPendencias.tsx', TELA, 'a frase aparece também onde há o botão', "const vez = !temBotao(modo, e) ? esperandoQuem(v, e) : null;", "const vez = esperandoQuem(v, e);"],
  ['src/OpPendencias.tsx', TELA, 'a previsão some', "const prev = previsaoDaPendencia(v, e, hojeISO());", "const prev = null as ReturnType<typeof previsaoDaPendencia>;"],
  ['src/OpPendencias.tsx', TELA, 'o botão do PCP volta a se chamar "Liberar"', "{salvando === v.id ? '...' : ROTULO_DO_LIBERAR}", "{salvando === v.id ? '...' : 'Liberar'}"],
  ['src/OpPendencias.tsx', TELA, 'a previsão atrasada perde a marca (vermelho)', "data-atrasada={prev.atrasada ? 'sim' : undefined}", "data-atrasada={undefined}"],
  ['src/OpPendencias.tsx', TELA, 'o PCP perde o botão quando já pode liberar', "(modo === 'pcp' && e.setor && e.recebido && !e.liberado);", "(modo === 'pcp' && e.setor && e.recebido && e.liberado);"],
];

let pegos = 0, semAlvo = 0;
for (const [arquivo, teste, nome, de, para] of defeitos) {
  const alvo = path.join(raiz, arquivo);
  const guardado = fs.readFileSync(alvo);
  const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');
  try {
    const partes = limpo.split(de);
    if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
    fs.writeFileSync(alvo, partes.join(para));
    const r = spawnSync(process.execPath, [teste], { cwd: raiz, encoding: 'utf8', timeout: 400000, env: process.env });
    if (r.status !== 0) { pegos++; console.log('pego   — ' + nome); } else console.log('ESCAPOU — ' + nome);
  } finally {
    fs.writeFileSync(alvo, guardado);
  }
}
console.log(`\n${pegos} de ${defeitos.length} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === defeitos.length ? 0 : 1);
