// Planta defeitos de propósito, um de cada vez, e confere que o teste do tipo da nota os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_tipo.cjs).
// Rode com o servidor de desenvolvimento PARADO. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const A = 'src/FiscalTipo.ts';
const defeitos = [
  // ── o CFOP ──
  ['dentro e fora do estado trocados', "deles === nossa ? '1' : '2'", "deles === nossa ? '2' : '1'"],
  ['exterior como outro estado', "if (deles === 'EX') return fim === '901' ? '' : `3${fim}`;", ''],
  ['sem a nossa UF inventa', "if (!nossa) return '';", ''],
  ['uso e consumo com CFOP de industrialização', "rotulo: 'Uso e consumo', cfop: '556'", "rotulo: 'Uso e consumo', cfop: '101'"],
  ['detalhe aparece em qualquer tipo', "t.id === 'uso_consumo' && rotuloDoDetalhe(detalhe)", 'rotuloDoDetalhe(detalhe)'],
  ['item diferente é ignorado', 'for (const d of diferentes) por(d.tipo, d.detalhe);', ''],
  ['o tipo da nota fica mesmo sem item', 'if (!(qtdItens > 0 && diferentes.length >= qtdItens)) por(c.tipo, c.detalhe);', 'por(c.tipo, c.detalhe);'],
  // ── as sugestões ──
  ['devolução não é vista', "if (String(nota.fin_nfe || '') === '4')", 'if (false)'],
  ['basta UM item de remessa', 'cfops.length > 0 && cfops.every(c => lista.includes(c))', 'cfops.some(c => lista.includes(c))'],
  ['combustível sem o detalhe', "{ tipo: 'uso_consumo', detalhe: 'combustivel', forca: 'regra'", "{ tipo: 'uso_consumo', detalhe: null, forca: 'regra'"],
  ['aprende com outro fornecedor', 'h.cnpj === cnpj && h.chave !== nota.chave', 'h.chave !== nota.chave'],
  ['a nota ensina a si mesma', '&& h.chave !== nota.chave', ''],
  ['remessa passada contamina a venda', "&& (h.tipo !== 'remessa_cliente' || temRemessa)", ''],
  ['os mesmos CFOPs não têm preferência', 'const base = iguais.length ? iguais : doFornecedor;', 'const base = doFornecedor;'],
  ['o menos comum vence', '.sort((a, b) => b[1] - a[1])[0];', '.sort((a, b) => a[1] - b[1])[0];'],
  ['detalhes diferentes viram o primeiro', 'doTipo.every(h => h.detalhe === doTipo[0].detalhe) ? doTipo[0].detalhe : null', 'doTipo[0].detalhe'],
  ['uma nota só vem marcada', "if (base.length === 1) return { tipo, detalhe, forca: 'provavel'", "if (base.length === 1) return { tipo, detalhe, forca: 'historico'"],
  ['metade já vale como maioria', 'vezes * 3 >= base.length * 2', 'vezes * 2 >= base.length'],
  ['maioria vira certeza', "forca: 'provavel', motivo: `${vezes} de", "forca: 'historico', motivo: `${vezes} de"],
  ['CNPJ com pontos no histórico', 'cnpj: soDigitos(n.emitente_cnpj), cfops:', 'cnpj: n.emitente_cnpj, cfops:'],
  // ── filtro e OP ──
  ['cancelada entra em "a classificar"', "if (filtro === 'a_classificar') return !c && !cancelada;", "if (filtro === 'a_classificar') return !c;"],
  ['filtro não olha os itens', '(c.tipo === filtro || Object.values(c.itens || {}).some(i => i.tipo === filtro))', '(c.tipo === filtro)'],
  ['chassi sensível à caixa', "normalizar(s).replace(/[^A-Z0-9]/g, '')", "String(s ?? '').replace(/[^A-Z0-9]/g, '')"],
  ['OP cancelada junto com a viva', 'ops: vivas.length ? vivas : todas', 'ops: todas'],
  ['só cancelada some', 'ops: vivas.length ? vivas : todas', 'ops: vivas'],
  // ── a planilha ──
  ['não lançada ganha tipo', 'if (/NAO LANCADA|CANCELADA/.test(d)) return', 'if (false) return'],
  ['remessa perde para a descrição', "if (peloCfop.length === 1 && peloCfop[0] === 'remessa_cliente') return saida('remessa_cliente');", ''],
  ['dois CFOPs sem dúvida', 'if (peloCfop.length > 1) return', 'if (false) return'],
  ['discordância sem dúvida', 'if (pelaDesc && peloCfop.length && peloCfop[0] !== pelaDesc) return', 'if (false) return'],
  ['ativo lido como outro', "if (/ATIVO IMOBILIZADO|^IMOBILIZADO/.test(d)) return 'ativo';", ''],
  ['frota vira ferramenta ou nada', "[/FROTA/, 'frota'], ", ''],
  ['ferramenta de manutenção vira maquinário', "[/FERRAMENTA/, 'ferramenta'], [/MAQUINARIO/, 'maquinario']", "[/MAQUINARIO|PECAS/, 'maquinario'], [/FERRAMENTA/, 'ferramenta']"],
  ['combustível pelo CFOP perde o detalhe', "|| (cfops.some(c => c.slice(1) === '653') ? 'combustivel' : null)", ''],
  ['linha repetida entra duas vezes', 'if (chave.length !== 44 || vistas.has(chave)) continue;', 'if (chave.length !== 44) continue;'],
  ['planilha sem a descrição passa', 'if (!cChave || !cDesc) return', 'if (!cChave) return'],
  ['passa por cima do já classificado', ": classificacoes.has(l.chave) ? 'ja_classificada'", ''],
  ['cancelada é importada', ": canceladas.has(l.chave) ? 'cancelada'", ''],
  ['dúvida vem como pronta', ": l.duvida ? 'conferir'", ''],
];
let pegos = 0, total = 0, semAncora = 0;
const orig = fs.readFileSync(A, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    if (!orig.includes(de)) { console.log('ÂNCORA NÃO ACHADA:', nome); semAncora++; continue; }
    total++;
    fs.writeFileSync(A, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_tipo.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(A, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(A, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total && !semAncora ? 0 : 1;
