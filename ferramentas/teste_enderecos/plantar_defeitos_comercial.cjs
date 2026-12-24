// Planta defeitos nas regras da Onda 0 do PLANO_COMERCIAL.md (portas do funil, OP do card, desmembrar, devolução do Fiscal, avisos, e-mail e gravações conferidas), um de cada vez,
// roda o teste de regra (Vitest) e confere que cada um é pego. Os arquivos voltam ao normal no fim, aconteça o que acontecer.
// Da raiz do projeto: node ferramentas/teste_enderecos/plantar_defeitos_comercial.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const casos = [
  ['src/PortasDoFunil.ts', 'portas_do_funil', [
    ['perder passa a pedir contato', "if (!isPerdido(destino) && !isDesistencia(destino) && !contatoOk) return 'contato';", "if (!contatoOk) return 'contato';"],
    ['enviado sem janela', "if (destino?.tipo === 'enviado') return 'enviado';", "if (false) return 'enviado';"],
    ['ganho sem perguntar a empresa', "if (isGanho(destino)) return 'empresa';", "if (false) return 'empresa';"],
    ['perda sem motivo', "if (isPerdido(destino)) return 'perda';", "if (false) return 'perda';"],
    ['checklist não segura', "return temObrigatorioPendente ? 'checklist' : 'livre';", "return 'livre';"],
    ['card novo não passa pela porta', "return portaDaMudanca({ destino, contatoOk: true, temObrigatorioPendente: false });", "return 'livre';"],
    ['item opcional segura', "return itens.some(i => !!i.obrigatorio && !feitos", "return itens.some(i => !feitos"],
  ]],
  ['src/OpDoCard.ts', 'op_do_card', [
    ['venda da DETECH abre como ACN', "faturamento_empresa: textoDaEmpresaNaOp(empresa),", "faturamento_empresa: 'ACN',"],
    ['valor vai como texto', "valor_total: valorDoCard(card.valor_registrado),", "valor_total: card.valor_registrado as number,"],
    ['número sem a letra da DETECH', "return `${empresa === 'ACN' ? 'A' : 'D'}", "return `${'A'}"],
    ['valor ilegível vira zero', "return numeroOuNulo(valor);", "return numeroOuNulo(valor) ?? 0;"],
  ]],
  ['src/DesmembrarOp.ts', 'desmembrar_op', [
    ['desmembra depois do PCP', "if (!ETAPAS_QUE_DESMEMBRAM.includes(String(status || ''))) {", "if (false) {"],
    ['desmembra sem ver valores', "if (!veValores) return", "if (false) return"],
    ['unidade de lote desmembra de novo', "if (/\\/\\d+$/.test(String(numero || '').trim())) return", "if (false) return"],
    ['unidade nova com o chassi da original', "chassi: null as string | null,", "chassi: undefined,"],
    ['unidade devolvida volta ao PCP', "const status = incompleta ? 'Devolvida Comercial' : String(original.status_geral || 'Em Espera PCP');", "const status = incompleta ? 'Devolvida Comercial' : 'Em Espera PCP';"],
    ['incompleta vai ao PCP', "const incompleta = faltam.length > 0;", "const incompleta = false;"],
    ['o valor não é dividido', "const total = dividirValorEmUnidades(valores.valor_total, quantidade);", "const total = Array(quantidade).fill(valores.valor_total);"],
  ]],
  ['src/VoltaAoComercial.ts', 'volta_ao_comercial', [
    ['o gerente fica de fora', "for (const u of [...donos, ...gerentes]) {", "for (const u of donos) {"],
    ['avisa a própria pessoa', "|| (autorId && id === String(autorId))", ""],
    ['conta de teste recebe', "&& !ehContaDeTeste(u)", ""],
  ]],
  ['src/Devolucao.ts', 'volta_ao_comercial', [
    ['o Fiscal usa as categorias de sempre', "destino !== 'comercial' ? null : setorOrigem === 'PCP' ? CATEGORIAS_DO_COMERCIAL : setorOrigem === 'Fiscal' ? CATEGORIAS_DO_FISCAL : null;", "destino !== 'comercial' ? null : setorOrigem === 'PCP' ? CATEGORIAS_DO_COMERCIAL : null;"],
  ]],
  ['src/EmailAoFiscalTexto.ts', 'email_ao_fiscal', [
    ['o texto digitado vira código', "<td>${escHtml(o.cliente_nome || '—')}</td>", "<td>${o.cliente_nome || '—'}</td>"],
    ['só a primeira OP no e-mail', "const linhas = ops.map(", "const linhas = ops.slice(0, 1).map("],
    ['o reenvio sai como liberação', "return reenvio ? `${quais}", "return false ? `${quais}"],
  ]],
  ['src/GravarDoComercial.ts', 'gravar_do_comercial', [
    ['o card muda mesmo movido por outro', "consulta = card.estagio_id ? consulta.eq('estagio_id', card.estagio_id) : consulta.is('estagio_id', null);", ""],
    ['"0 linhas" vale como gravado', "return { erro: data?.length ? '' : FRASE_CARD_MUDOU };", "return { erro: '' };"],
    ['os itens se regravam sem conferir', "if (!itensIguais(atual.itens_vendidos, antes)) return { erro: FRASE_ITENS_MUDARAM };", ""],
    ['leitura recusada grava assim mesmo', "if (erroLer) return { erro:", "if (false) return { erro:"],
  ]],
];

let pegos = 0, semAlvo = 0, total = 0;
for (const [arquivo, teste, lista] of casos) {
  const alvo = path.join(raiz, arquivo);
  const guardado = fs.readFileSync(alvo);
  const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');
  total += lista.length;
  try {
    for (const [nome, de, para] of lista) {
      const partes = limpo.split(de);
      if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
      fs.writeFileSync(alvo, partes.join(para));
      const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', `src/__tests__/regras/${teste}.test.ts`], { cwd: raiz, encoding: 'utf8', timeout: 180000 });
      if (r.status !== 0) pegos++; else console.log('ESCAPOU — ' + nome);
    }
  } finally {
    fs.writeFileSync(alvo, guardado);
  }
}
console.log(`\n${pegos} de ${total} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === total ? 0 : 1);
