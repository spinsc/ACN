// Planta defeitos na D12 do PLANO_PCP.md (o aviso à Engenharia quando o PCP muda a estrutura), um de cada vez, e confere que o teste certo pega cada um.
//  - as regras (src/EstruturaAviso.ts) são pegas pelo teste de regra (Vitest);
//  - a fiação (registro da mudança, tela de estruturas, dados do aviso, Engenharia) é pega pelo teste de navegador (precisa do servidor de desenvolvimento DESTA pasta em BASE e do NODE_PATH com o puppeteer-core).
// Os arquivos voltam ao normal no fim, aconteça o que acontecer. Da raiz: BASE=... SEM_BANCO=1 NODE_PATH=... node ferramentas/teste_enderecos/plantar_defeitos_estrutura_aviso.cjs   (SO=texto roda só os defeitos cujo nome tem o texto)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const REGRA = ['vitest', 'src/__tests__/regras/estrutura_aviso.test.ts'];
const TELA = (cenas) => ({ tela: cenas });
const defeitos = [
  // as regras
  ['src/EstruturaAviso.ts', REGRA, 'qualquer perfil vale como PCP', "return /(^|[^a-z0-9])pcp([^a-z0-9]|$)/.test(semAcento(usuario?.perfil));", "return true;"],
  ['src/EstruturaAviso.ts', REGRA, 'uma palavra que contém pcp vale como PCP', "/(^|[^a-z0-9])pcp([^a-z0-9]|$)/", "/pcp/"],
  ['src/EstruturaAviso.ts', REGRA, 'a mudança de quem não é do PCP entra na fila', "if (!frase || !ehDoPcp(usuario)) return false;", "if (!frase) return false;"],
  ['src/EstruturaAviso.ts', REGRA, 'a mudança em branco entra na fila', "if (!frase || !ehDoPcp(usuario)) return false;", "if (!ehDoPcp(usuario)) return false;"],
  ['src/EstruturaAviso.ts', REGRA, 'levar não esvazia a fila', "  const todas = fila;\n  fila = [];\n  return todas;", "  return [...fila];"],
  ['src/EstruturaAviso.ts', REGRA, 'o que voltou vai para o fim da fila', "fila = [...mudancas, ...fila];", "fila = [...fila, ...mudancas];"],
  ['src/EstruturaAviso.ts', REGRA, 'a frase repetida não conta as vezes', "(n > 1 ? `${f} (×${n})` : f)", "f"],
  ['src/EstruturaAviso.ts', REGRA, 'a frase lista todas as mudanças', "const mostradas = lista.slice(0, MAXIMO_NA_FRASE);", "const mostradas = lista;"],
  ['src/EstruturaAviso.ts', REGRA, 'o aviso não diz que é do PCP', "mudou a estrutura de instalação${onde", "mudou a estrutura de instalação${onde".replace('mudou', 'alterou')],
  ['src/EstruturaAviso.ts', REGRA, 'a frase das OPs desatualizadas some', "    String(afetadas || '').trim(),\n  ].filter(Boolean)", "  ].filter(Boolean)"],
  ['src/EstruturaAviso.ts', REGRA, 'o autor também é avisado', "p.id !== String(autorId ?? '')", "true"],
  ['src/EstruturaAviso.ts', REGRA, 'a espera do aviso muda', "export const ESPERA_DO_AVISO_MS = 45000;", "export const ESPERA_DO_AVISO_MS = 4500;"],
  // a fiação
  ['src/ConfigEstrutura.ts', TELA('A,C'), 'a mudança deixa de entrar na fila', "  anotarMudanca(currentUser, descricao);\n", ""],
  ['src/ConfigEstruturaTela.tsx', TELA('C,D'), 'ao sair da tela o aviso não sai', "      void avisarEngenharia();   // ao sair da tela o aviso que estava esperando sai na hora\n", ""],
  ['src/ConfigEstruturaTela.tsx', TELA('D'), 'a falha não devolve as mudanças à fila', "if (falha) { devolverMudancas(mudancas); mostrarAviso(", "if (falha) { mostrarAviso("],
  ['src/ConfigEstruturaTela.tsx', TELA('D'), 'a falha não é dita', "mostrarAviso(`${falha} A mudança está gravada; o aviso à Engenharia não saiu.`, 'erro'); }", "void falha; }"],
  ['src/ConfigEstruturaTela.tsx', TELA('A'), 'o aviso sai na hora (sem esperar)', "if (quantasNaFila()) esperaDoAviso = setTimeout(avisarEngenharia, ESPERA_DO_AVISO_MS);", "if (quantasNaFila()) esperaDoAviso = setTimeout(avisarEngenharia, 0);"],
  ['src/ConfigEstrutura.ts', TELA('G'), 'a mudança é anotada depois do evento (a primeira não agenda o aviso)', "  anotarMudanca(currentUser, descricao);\n  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_ESTRUTURA_MUDOU));\n", "  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_ESTRUTURA_MUDOU));\n  anotarMudanca(currentUser, descricao);\n"],
  ['src/ConfigEstruturaTela.tsx', TELA('A'), 'a espera não recomeça a cada mudança', "      clearTimeout(espera);\n      clearTimeout(esperaDoAviso);\n      if (quantasNaFila())", "      clearTimeout(espera);\n      if (quantasNaFila() && !esperaDoAviso)"],
  ['src/EstruturaAvisoDados.ts', TELA('A'), 'a Menção sai com outro contexto', "contexto: 'estrutura', contexto_id", "contexto: 'desenvolvimento', contexto_id"],
  ['src/EstruturaAvisoDados.ts', TELA('A'), 'a Menção vai para outra aba', "texto_trecho: texto, aba_destino: 'engenharia'", "texto_trecho: texto, aba_destino: 'pcp'"],
  ['src/EstruturaAvisoDados.ts', TELA('F'), 'o autor entra entre os avisados', "const alvos = destinatarios(pessoas, usuario?.id);", "const alvos = pessoas;"],
  ['src/EstruturaAvisoDados.ts', TELA('D'), 'o erro do banco é ignorado (diz que saiu)', "return error ? `Não foi possível avisar a Engenharia da mudança na estrutura (${explicarErroDoBanco(error)}).` : '';", "return '';"],
  ['src/EngenhariaTab.tsx', TELA('E'), 'a Menção não abre as Estruturas', "      if (pend?.contexto === 'estrutura') { window.__acnDeepLink = null;", "      if (false) { window.__acnDeepLink = null;"],
  ['src/EngenhariaTab.tsx', TELA('E'), 'a Menção abre as Estruturas sem o veículo', "setEstruturaInicial(pend.contextoId ? { veiculo_id: pend.contextoId } : null);", "setEstruturaInicial(null);"],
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
    else r = spawnSync(process.execPath, ['ferramentas/teste_enderecos/teste_pcp_estrutura_aviso.cjs'], { cwd: raiz, encoding: 'utf8', timeout: 400000, env: { ...process.env, SO: como.tela } });
    if (r.status !== 0) { pegos++; console.log('pego   — ' + nome); } else console.log('ESCAPOU — ' + nome);
  } finally {
    fs.writeFileSync(alvo, guardado);
  }
}
console.log(`\n${pegos} de ${total} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === total ? 0 : 1);
