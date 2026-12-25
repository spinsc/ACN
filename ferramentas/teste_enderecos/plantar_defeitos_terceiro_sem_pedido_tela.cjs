// Planta defeitos NA FIAÇÃO da tela (PCPTab, TerceirosLigados, OpDossie, TerceiroSemPedidoDados), um de cada vez, roda o teste de navegador que deve pegá-lo e confere que ele falha (item 5.5 do PLANO_PCP.md).
// Os arquivos voltam ao normal no fim, aconteça o que acontecer. Precisa do servidor de desenvolvimento DESTA pasta de pé (BASE=http://localhost:5173/ACN/) e do NODE_PATH com o puppeteer-core.
// Da raiz do projeto: BASE=... SEM_BANCO=1 NODE_PATH=... node ferramentas/teste_enderecos/plantar_defeitos_terceiro_sem_pedido_tela.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const TELA = 'ferramentas/teste_enderecos/teste_pcp_terceiro.cjs';

const defeitos = [
  // a triagem do PCP
  ['src/PCPTab.tsx', 'o selo some da linha', "{semPedido(o, comTerceiro.ids) && <div data-teste=\"terceiro-sem-pedido\">", "{false && <div data-teste=\"terceiro-sem-pedido\">"],
  ['src/PCPTab.tsx', 'o selo vira vermelho (alerta que pede ação)', "<Selo familia=\"atencao\" ponto={false} title={TITULO_DO_SELO}>{TEXTO_DO_SELO}</Selo>", "<Selo familia=\"erro\" ponto={false} title={TITULO_DO_SELO}>{TEXTO_DO_SELO}</Selo>"],
  ['src/PCPTab.tsx', 'o selo perde a dica que diz que não trava', "<Selo familia=\"atencao\" ponto={false} title={TITULO_DO_SELO}>{TEXTO_DO_SELO}</Selo>", "<Selo familia=\"atencao\" ponto={false}>{TEXTO_DO_SELO}</Selo>"],
  ['src/PCPTab.tsx', 'o lote deixa de dizer quantas unidades levam o selo', "{unidadesSemPedido(irmaos, comTerceiro.ids) > 0 && <div className=\"acn-pcp-estrutura\" data-teste=\"terceiro-lote\">", "{unidadesSemPedido(irmaos, comTerceiro.ids) > 99 && <div className=\"acn-pcp-estrutura\" data-teste=\"terceiro-lote\">"],
  ['src/PCPTab.tsx', 'a faixa de leitura recusada some', "{comTerceiro.erro && (\n          <div data-teste=\"erro-terceiro\">", "{false && (\n          <div data-teste=\"erro-terceiro\">"],
  ['src/PCPTab.tsx', 'a leitura recusada vira "ninguém tem pedido" (selo em todas)', "setComTerceiro({ ids: r.comPedido, erro: r.erro || '' });", "setComTerceiro({ ids: r.comPedido || new Set<string>(), erro: r.erro || '' });"],
  ['src/PCPTab.tsx', 'o selo aparece em OP sem a marca (a conferência lê todas)', "const ids = opsParaConferir(opls);", "const ids = (opls as { id?: unknown }[]).map((o) => String(o.id));"],
  // a leitura
  ['src/TerceiroSemPedidoDados.ts', 'o serviço cancelado passa a valer como pedido', "if (s.status !== 'cancelado' && s.ligacao_id) comPedido.add(String(s.ligacao_id));", "if (s.ligacao_id) comPedido.add(String(s.ligacao_id));"],
  ['src/TerceiroSemPedidoDados.ts', 'o erro do banco é ignorado (vira lista vazia)', "if (error) return { comPedido: null, erro: explicarErroDoBanco(error) };", "if (error) continue;"],
  ['src/TerceiroSemPedidoDados.ts', 'a leitura pega serviço de qualquer ligação, não só de OP', ".eq('ligacao_tipo', 'op').in('ligacao_id', bloco)", ".in('ligacao_id', bloco)"],
  // o Dossiê
  ['src/OpDossie.tsx', 'o Dossiê deixa de saber que a OP está marcada', " marcada={o.servico_terceiro === true && o.status_geral !== 'Cancelado'} />", " />"],
  ['src/OpDossie.tsx', 'o Dossiê avisa mesmo a OP sem a marca', " marcada={o.servico_terceiro === true && o.status_geral !== 'Cancelado'} />", " marcada={o.status_geral !== 'Cancelado'} />"],
  ['src/TerceirosLigados.tsx', 'o aviso do Dossiê ignora o serviço cancelado (não avisa quem só tem cancelado)', "marcada && !exigeServico && !temServicoAtivo(estado.lista) && (", "marcada && !exigeServico && estado.lista.length === 0 && ("],
  ['src/TerceirosLigados.tsx', 'o aviso do Dossiê aparece mesmo com serviço pedido', "marcada && !exigeServico && !temServicoAtivo(estado.lista) && (", "marcada && !exigeServico && ("],
  ['src/TerceirosLigados.tsx', 'a frase "Nenhum serviço…" repete ao lado da faixa', ": marcada ? null : <div className=\"acn-fraco\">Nenhum serviço de terceiro pedido para esta {rotulo} ainda.</div>)}", ": <div className=\"acn-fraco\">Nenhum serviço de terceiro pedido para esta {rotulo} ainda.</div>)}"],
  ['src/TerceirosLigados.tsx', 'o aviso do Dossiê vira vermelho', "<div data-teste=\"terceiro-sem-pedido-dossie\"><Faixa tom=\"atencao\">", "<div data-teste=\"terceiro-sem-pedido-dossie\"><Faixa tom=\"erro\">"],
];

let pegos = 0, semAlvo = 0;
for (const [arquivo, nome, de, para] of defeitos) {
  if (process.env.SO && !nome.toLowerCase().includes(process.env.SO.toLowerCase())) continue;   // SO=texto roda só os defeitos cujo nome tem o texto
  const alvo = path.join(raiz, arquivo);
  const guardado = fs.readFileSync(alvo);
  const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');
  try {
    const partes = limpo.split(de);
    if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
    fs.writeFileSync(alvo, partes.join(para));
    const r = spawnSync(process.execPath, [TELA], { cwd: raiz, encoding: 'utf8', timeout: 400000, env: process.env });
    if (r.status !== 0) { pegos++; console.log('pego   — ' + nome); } else console.log('ESCAPOU — ' + nome);
  } finally {
    fs.writeFileSync(alvo, guardado);
  }
}
console.log(`\n${pegos} de ${defeitos.length} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === defeitos.length ? 0 : 1);
