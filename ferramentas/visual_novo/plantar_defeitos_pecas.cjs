// Estraga as peças do visual novo de propósito, um defeito por vez, e confere que teste_pecas.cjs (parte "comportamento") o pega. Desfaz tudo no fim.
// Precisa do servidor desta pasta: BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/plantar_defeitos_pecas.cjs
const fs = require('fs'), { spawnSync } = require('child_process');
const J = 'src/JanelaFecharFora.ts', L = 'src/VisualNovoLista.tsx', V = 'src/VisualNovo.tsx', C = 'src/visual-novo.css', Q = 'src/VisualNovoQuadro.tsx', R = 'src/VisualNovoRegras.ts';
const DEFEITOS = [
  ['trocar de item sem perguntar', L, 'void podeSairDoDetalhe(raiz.current).then(pode => { if (pode) onEscolher(id); });', 'onEscolher(id);'],
  ['trocar de aba sem perguntar', V, '.then(pode => { if (pode) onChange(id); })', '.then(() => onChange(id))'],
  ['a releitura troca o registro de quem digita', R, 'o.sujo && guardado !== null ? guardado : agora', 'agora'],
  ['item que sai da lista limpa o detalhe', R, 'return { item: guardado, naLista: false };', 'return { item: null, naLista: false };'],
  ['depois de salvar, o detalhe fica com o registro velho', J, "janela.dispatchEvent(new CustomEvent('acn:detalhe-limpo'));", ';'],
  ['a pergunta olha a página inteira', L, 'podeSairDoDetalhe(raiz.current)', 'podeSairDoDetalhe()'],
  ['a janela fecha e perde o detalhe de dentro', J, 'if (detalheTemAlteracao(janela)) {', 'if (false as boolean) {'],
  ['salvar que falha deixa sair', J, "terminar(r !== 'ficou')", 'terminar(true)'],
  ['no papel a lista escondida ocupa página', C, '.acn-vn-ld[data-estreito][data-mostra=detalhe] > .acn-vn-lista { display: none; }', '.acn-vn-nada { display: none; }'],
  ['marcar a caixinha abre o cartão', Q, 'if (alvo && e.currentTarget.contains(alvo)) return;', ''],
];
const so = process.argv[2] ? new RegExp(process.argv[2]) : /./;   // só alguns, pelo nome
const fila = DEFEITOS.filter(d => so.test(d[0]));
let certos = 0;
for (const [nome, arq, de, para] of fila) {
  const antes = fs.readFileSync(arq);
  const t = antes.toString('utf8');
  if (t.split(de).length !== 2) { console.log(`NÃO PLANTADO ${nome}`); continue; }
  try {
    fs.writeFileSync(arq, t.replace(de, () => para));
    const r = spawnSync(process.execPath, ['ferramentas/visual_novo/teste_pecas.cjs'], { env: { ...process.env, SO: 'comportamento', FOTOS: '' }, encoding: 'utf8' });
    const linha = (r.stdout.match(/ERRO .*/) || ['nada acusou'])[0].slice(0, 130);
    if (r.status) certos++;
    console.log(`${r.status ? 'pego      ' : 'NÃO PEGO  '}${nome}: ${linha}`);
  } finally { fs.writeFileSync(arq, antes); }
}
console.log(`${certos} de ${fila.length} defeitos pegos`);
process.exit(certos === fila.length ? 0 : 1);
