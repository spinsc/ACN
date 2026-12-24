// Planta defeitos nas contas que montam a lista de material (PLANO_PCP.md 7.1), um de cada vez, e confere que o teste de regra (Vitest) pega cada um.
// Os arquivos voltam ao normal no fim, aconteça o que acontecer. Da raiz do projeto: node ferramentas/teste_enderecos/plantar_defeitos_lista_de_material.cjs   (SO=texto roda só os defeitos cujo nome tem o texto)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');
const TESTE = 'src/__tests__/regras/lista_de_material.test.ts';

const E = 'src/ConfigEstrutura.ts', C = 'src/CalculoDaEstrutura.ts', B = 'src/BomPreenchida.ts';
const defeitos = [
  // o material que os itens vendidos consomem
  [E, 'a linha presa a uma resposta entra sem ela', 'const vale = (m: ItemE) => !m.opcao_id || escolhidas.has(m.opcao_id);', 'const vale = (m: ItemE) => true;'],
  [E, 'a pergunta de quantidade sem resposta vale 1', '? (valorDeQuantidade(respostas?.[m.multiplicar_pergunta_id]) ?? 0)', '? (valorDeQuantidade(respostas?.[m.multiplicar_pergunta_id]) ?? 1)'],
  [E, 'a quantidade vendida é ignorada', ': (num(qtdPorItem?.[m.item_id]) || 1);', ': 1;'],
  [E, 'sem quantidade vendida o material some', ': (num(qtdPorItem?.[m.item_id]) || 1);', ': num(qtdPorItem?.[m.item_id]);'],
  [E, 'o pai não vem do item', '(m.pai_item_id || m.item_id || null) as string | null;', '(m.pai_item_id || null) as string | null;'],
  [E, 'o mesmo material sob pais diferentes vira uma linha só', "const chave = `${pai || ''}|${m.material_item_id}`;", "const chave = `|${m.material_item_id}`;"],
  [E, 'linhas iguais não somam', 'if (atual) atual.quantidade += q;', 'if (atual) atual.quantidade = q;'],
  [E, 'quantidade zero entra na lista', 'if (q <= 0) continue;', 'if (q < 0) continue;'],
  [E, 'tirar não prefere o mesmo item', '.sort(([a], [b]) => Number(b.startsWith(`${pai}|`)) - Number(a.startsWith(`${pai}|`)));', '.sort(() => 0);'],
  [E, 'tirar sem quantidade não tira tudo', ': Infinity;', ': 0;'],
  [E, 'tirar não multiplica pela venda', 'num(m.quantidade) ? num(m.quantidade) * mult(m) : Infinity', 'num(m.quantidade) ? num(m.quantidade) : Infinity'],
  [E, 'tirar não passa para o outro item', 'if (resto <= 0) break;', 'break;'],
  // as regras do carro
  [E, 'basta uma condição para a regra valer', 'r.condicoes.every(vale)', 'r.condicoes.some(vale)'],
  [E, 'a regra sem condição vale para toda OP', '(r.condicoes || []).length > 0 && ', ''],
  [E, 'o material da regra perde o pai do Conjunto Elétrico', '?.item_id || conjuntoId || null;', '?.item_id || null;'],
  [E, 'o material da regra continua preso à opção do cadastro', 'opcao_id: null, item_id: null, pai_item_id: paiDaRegra(r)', 'item_id: null, pai_item_id: paiDaRegra(r)'],
  [E, 'quantidade 0 pede chicote', 'if (n === 0) continue;', ''],
  [E, 'a pergunta de opção de um item vira chicote a definir', 'if (!v || !(ehPerguntaDaOp(p) || ehQuantidade(p)) || perguntasCobertas.has(p.id)) continue;', 'if (!v || perguntasCobertas.has(p.id)) continue;'],
  [E, 'a multiplicação do material não usa a pergunta', '(materiais || []).forEach((m) => { if (m.multiplicar_pergunta_id) perguntasCobertas.add(String(m.multiplicar_pergunta_id)); });', ''],
  [E, 'a resposta que a regra usa continua pendente', "if (c.tipo === 'resposta' && perguntaDaOpcao.has(c.opcao_id)) perguntasCobertas.add(perguntaDaOpcao.get(c.opcao_id)!);", ''],
  [E, 'o rótulo da resposta pendente some', "const resposta = n !== null ? String(n) : ((p.opcoes || []).find((o) => o.id === v)?.rotulo || '—');", "const resposta = n !== null ? String(n) : '—';"],
  // o cálculo inteiro da OP
  [C, 'a pergunta-filha que ficou para trás continua valendo', 'Object.keys(respostas).forEach(k => { if (!validas[k]) delete respostas[k]; });', ''],
  [C, 'o material das regras não entra na lista', 'montarMaterial([...base.materiais, ...doRegras.linhas]', 'montarMaterial([...base.materiais]'],
  [C, 'o Conjunto Elétrico perde o nome', 'conj.forEach((c: Livre) => { nomesPai[String(c.id)] = c.nome; });', ''],
  // a diferença aplicada na lista
  [C, 'a linha nova não diz de quem é', "{ descricao: `do ${nomeConjunto}` }", '{}'],
  [C, 'a linha nova perde o pai', "...(d.pai_item_id ? { pai_item_id: d.pai_item_id, pai_nome: d.pai_nome || '', descricao: '' }", "...(d.pai_item_id ? { descricao: '' }"],
  [C, 'a soma não acha a linha do mesmo pai', 'let idx = linhas.findIndex(l => chaveComPai(l) === kPai);', 'let idx = -1;'],
  [C, 'a lista antiga, sem pai, não é reconhecida', 'if (idx < 0) idx = linhas.findIndex(l => chaveLinha(l) === k);', ''],
  [C, 'o que faltou tirar não é avisado', 'if (resta < -0.0001) naoAchou.push', 'if (false) naoAchou.push'],
  [C, 'o aviso volta a mostrar o que foi tirado', 'naoAchou.push({ ...d, delta: resta });', 'naoAchou.push({ ...d, delta: -(tira + resta) });'],
  [C, 'a sobra de casa decimal vira falta', 'if (resta < -0.0001)', 'if (resta < 0)'],
  [C, 'a linha zerada fica na lista', 'if (resta > 0.0001)', 'if (resta > -0.0001)'],
  [C, 'a lista recebida é mudada', 'const linhas = (bom || []).map(l => ({ ...l }));', 'const linhas = (bom || []);'],
  [C, 'o que não está na lista some em silêncio', 'if (idx < 0) { naoAchou.push(d); continue; }', 'if (idx < 0) { continue; }'],
  [C, 'o resumo escreve o número com ponto', "v.toFixed(2).replace('.', ',')", 'v.toFixed(2)'],
  // a lista que vai ser gravada
  [B, 'a linha sem nome entra', ".filter((l) => String(l.nome || '').trim())", '.filter(() => true)'],
  [B, 'o número com ponto de milhar é lido errado', "if (t.includes(',')) t = t.replace(/\\./g, '').replace(',', '.');", "t = t.replace(',', '.');"],
  [B, 'a quantidade vazia vira zero', 'quantidade: numeroDaBom(l.quantidade) || 1', 'quantidade: numeroDaBom(l.quantidade)'],
  [B, 'o item do cadastro é marcado como fora do cadastro', 'nao_cadastrado: !l.item_id', 'nao_cadastrado: true'],
  [B, 'os espaços ficam no nome', 'nome: String(l.nome).trim()', 'nome: String(l.nome)'],
];

const filtro = process.env.SO ? process.env.SO.toLowerCase() : '';
let pegos = 0, total = 0, semAlvo = 0;
for (const [arquivo, nome, de, para] of defeitos) {
  if (filtro && !nome.toLowerCase().includes(filtro)) continue;
  total++;
  const alvo = path.join(raiz, arquivo);
  const guardado = fs.readFileSync(alvo);
  const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');
  try {
    const partes = limpo.split(de);
    if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
    fs.writeFileSync(alvo, partes.join(para));
    const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', TESTE], { cwd: raiz, encoding: 'utf8', timeout: 180000 });
    if (r.status !== 0) { pegos++; console.log('pego   — ' + nome); } else console.log('ESCAPOU — ' + nome);
  } finally {
    fs.writeFileSync(alvo, guardado);
  }
}
console.log(`\n${pegos} de ${total} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === total && !semAlvo ? 0 : 1);
