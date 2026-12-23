// Planta defeitos em src/PendenciaEspera.ts e src/PendenciaPronta.ts (item 4.5 do PLANO_PCP.md), um de cada vez, roda o teste de regra (Vitest) e confere que cada um é pego.
// Os arquivos voltam ao normal no fim, aconteça o que acontecer. Da raiz do projeto: node ferramentas/teste_enderecos/plantar_defeitos_pendencia_pronta.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const espera = [
  // de quem é a vez
  ['setor "concluído" olha o recebimento', "if (!e.setor) return { quem: 'setor', texto: fraseDoSetor(v) };", "if (!e.recebido) return { quem: 'setor', texto: fraseDoSetor(v) };"],
  ['o Almoxarifado espera até o PCP liberar', "if (!e.recebido) return { quem: 'almoxarifado', texto: 'esperando o Almoxarifado receber' };", "if (!e.liberado) return { quem: 'almoxarifado', texto: 'esperando o Almoxarifado receber' };"],
  ['pendência liberada ainda diz "falta o PCP"', "if (!e.liberado) return { quem: 'pcp', texto: 'pronta: falta o PCP liberar' };\n  return null;", "if (!e.liberado) return { quem: 'pcp', texto: 'pronta: falta o PCP liberar' };\n  return { quem: 'pcp', texto: 'pronta: falta o PCP liberar' };"],
  ['a vez do PCP chama o Almoxarifado', "{ quem: 'pcp', texto: 'pronta: falta o PCP liberar' }", "{ quem: 'almoxarifado', texto: 'pronta: falta o PCP liberar' }"],
  ['a compra perde a frase própria', "return 'esperando a compra chegar';", "return 'esperando o setor concluir';"],
  ['compra só pelo nome do setor (sem o grupo)', "if (s === 'compras' || v?.grupo === 'compra') return 'esperando a compra chegar';", "if (s === 'compras') return 'esperando a compra chegar';"],
  ['a Serralheria cai na frase genérica', "if (s === 'serralheria') return 'esperando a Serralheria concluir';", "if (false) return 'esperando a Serralheria concluir';"],
  ['os Chicotes caem na frase genérica', "if (s === 'chicotes') return 'esperando os Chicotes concluírem';", "if (false) return 'esperando os Chicotes concluírem';"],
  ['a Engenharia cai na frase genérica', "if (v?.tipo === 'engenharia_desenvolvimento') return 'esperando a Engenharia entregar o desenvolvimento';", "if (false) return 'esperando a Engenharia entregar o desenvolvimento';"],
  ['setor sem nome some da frase', "return v?.setor ? `esperando o setor ${v.setor} concluir` : 'esperando o setor concluir';", "return 'esperando o setor concluir';"],
  ['setor em maiúscula não é reconhecido', ".toLowerCase().trim();", ".trim();"],
  // a previsão
  ['previsão aparece depois que a compra chegou', "if (e.setor) return null;", "if (false) return null;"],
  ['previsão aparece para a fabricação também', "if (!(norm(v?.setor) === 'compras' || v?.grupo === 'compra')) return null;", "if (false) return null;"],
  ['hoje já conta como atrasada', "const atrasada = d < hoje;", "const atrasada = d <= hoje;"],
  ['atraso ao contrário', "const atrasada = d < hoje;", "const atrasada = d > hoje;"],
  ['atrasada sem dizer que está atrasada', "`previsão ${diaMes(d)}, atrasada`", "`previsão ${diaMes(d)}`"],
  ['dia e mês trocados', "`${iso.slice(8, 10)}/${iso.slice(5, 7)}`", "`${iso.slice(5, 7)}/${iso.slice(8, 10)}`"],
  ['a data com hora deixa de ser lida', "/^(\\d{4})-(\\d{2})-(\\d{2})/.exec(String(iso || ''))", "/^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(String(iso || ''))"],
  ['a frase por fornecedor se perde', "detalhe: v?.detalhe ? String(v.detalhe) : null", "detalhe: null"],
  ['"Recebi" volta ao nome antigo', "export const ROTULO_DO_RECEBI = 'Confirmar: material recebido';", "export const ROTULO_DO_RECEBI = 'Recebi';"],
  ['"Liberar" volta ao nome antigo', "export const ROTULO_DO_LIBERAR = 'Liberar pendência para a produção';", "export const ROTULO_DO_LIBERAR = 'Liberar';"],
];

const pronta = [
  ['qualquer compra que não é de estoque vira pendência de OP', "p.vinculo_tipo === 'op'", "p.vinculo_tipo !== 'estoque'"],
  ['compra sem vínculo conta', "&& !!p.vinculo_id &&", "&& true &&"],
  ['compra sem id conta', "&& !!p.id;", "&& true;"],
  ['OP não achada avisa assim mesmo', "if (!op?.id) return 'op_nao_achada';", "if (false) return 'op_nao_achada';"],
  ['OP excluída recebe aviso', "if (op.excluida_em || ETAPAS_SEM_KIT.includes(String(op.status_geral)))", "if (ETAPAS_SEM_KIT.includes(String(op.status_geral)))"],
  ['OP faturada ou cancelada recebe aviso', "ETAPAS_SEM_KIT.includes(String(op.status_geral))", "false"],
  ['qualquer liberação cala o aviso', "op.pendencias_kit && op.pendencias_kit[String(pedido!.id)]?.liberado", "op.pendencias_kit && Object.values(op.pendencias_kit).some((x) => x?.liberado)"],
  ['liberada continua avisando', "return 'ja_liberada';", "return null;"],
  ['o pedido vem antes da OC no texto', "String(pedido.numero_oc || pedido.numero_pedido || 'compra')", "String(pedido.numero_pedido || pedido.numero_oc || 'compra')"],
  ['as linhas de item entram no texto', "resumir(nomeDoPedido(pedido), 90)", "resumir(String(pedido.descricao_material || ''), 90)"],
  ['o resumo passa do limite', "x.slice(0, max - 1).trimEnd() + '…'", "x.slice(0, max).trimEnd() + '…'"],
  ['parênteses vazios sem descrição', "${o_que ? ` (${o_que})` : ''}", "${` (${o_que})`}"],
  ['o texto não diz o que fazer', " Falta o PCP liberar a pendência para a produção.", ""],
];

let pegos = 0, semAlvo = 0, total = 0;
for (const [arquivo, lista] of [['src/PendenciaEspera.ts', espera], ['src/PendenciaPronta.ts', pronta]]) {
  const alvo = path.join(raiz, arquivo);
  const guardado = fs.readFileSync(alvo);
  const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');
  total += lista.length;
  try {
    for (const [nome, de, para] of lista) {
      const partes = limpo.split(de);
      if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
      fs.writeFileSync(alvo, partes.join(para));
      const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', 'src/__tests__/regras/pendencia_pronta.test.ts'], { cwd: raiz, encoding: 'utf8', timeout: 180000 });
      if (r.status !== 0) pegos++; else console.log('ESCAPOU — ' + nome);
    }
  } finally {
    fs.writeFileSync(alvo, guardado);
  }
}
console.log(`\n${pegos} de ${total} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === total ? 0 : 1);
