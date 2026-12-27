// Impressos (etapa 30, 27/12/2026): gera CADA papel do sistema com dados inventados, sem banco e sem abrir janela, e guarda o HTML ou o PDF na pasta pedida.
//   node ferramentas/visual_novo/impressos/gerar.mjs <pasta>
// Rode antes e depois de mexer num impresso e compare com `comparar.cjs <antes> <depois>`: o texto e o número de folhas têm de ser os mesmos.
// A impressão que mora dentro de um componente é içada para fora por um passo do Vite (o código rodado é o da tela, sem cópia): impresso novo dentro de tela entra em ICAR.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { dados } from './dados.mjs';

const SAIDA = path.resolve(process.argv[2] || 'impressos-gerados');
fs.mkdirSync(SAIDA, { recursive: true });

// arquivo → [nome da função dentro da tela, o que ela lê de fora (os nomes que o componente tinha à mão)]
const ICAR = {
  'AcnTabShared.tsx': [['imprimir', 'lista, base, porStatus, pctMedio, verValores, total, tecnico']],
  'FormacaoPrecosTab.tsx': [['imprimir', 'linhas, g, cols, celulas, titulo, categoria, versao, multiplicador, plataforma'], ['finalizar', 'umaVez, oplVinculada, itens, plataformas, plataformaId, plataformasLidas, setFinalizando, empresa, nomeCotacao, plataformaSelecionada, estrutura, results, totVendas, currentUser, motivoQueNaoGeraPdf, confirmar, enviarArquivoPrivado, supabase, alert']],
  'HorasTarefasTab.tsx': [['imprimir', 'dataBr, periodo, pessoa, totalSeg, totalExtra, itens, concluidas, media, mediaPorOp, totalPausado, porPessoa, porDia, porOp, pedidosVisiveis, motivos']],
  'LogisticaTab.tsx': [['gerarPDF', 'carregarScript, urlDoArquivo']],
  'MatrizDePermissoes.tsx': [['imprimir', 'colunas, linhas, totais']],
  'ProducaoAgenda.tsx': [['imprimirLista', 'agendamentos']],
  'ProducaoVoucher.tsx': [['imprimirVoucher', 'base']],
  'RelatorioPersonalizadoRH.tsx': [['imprimir', 'colunas, hoje, grupos, cfg, semLeituraDoMes, semNascimento, semAdmissao, tituloDoRelatorio, descricaoDosFiltros, lista']],
  'RhRelatorios.tsx': [['imprimir', 'grupos, totais, lista, tipo, semSexo']],
  'SetorDemandaTab.tsx': [['imprimirDemanda', 'setor, lerValorDaCompra']],
  'VistoriasPatio.tsx': [['gerarPDF', 'carregarScript, urlDoArquivo']],
};
// funções do módulo que ele não exporta
const EXPORTAR = { 'ComprasTab.tsx': ['htmlDaSolicitacao'], 'CotacoesTab.tsx': ['gerarPropostaHTML'], 'RhComissoes.tsx': ['imprimirTecnicos'], 'OpDossie.tsx': ['gerarPdfDossie'] };

function icado(codigo, nome, fora) {
  const linhas = codigo.split(/\r?\n/); const i = linhas.findIndex(l => new RegExp(`^\\s+const ${nome} = `).test(l));
  if (i < 0) throw new Error('não achei ' + nome);
  const recuo = /^\s*/.exec(linhas[i])[0]; let f = i + 1; while (f < linhas.length && !new RegExp(`^${recuo}}\\)?;`).test(linhas[f])) f++;
  return `\nexport function __vn_${nome}(__f: any) { const { ${fora} } = __f; ${linhas.slice(i, f + 1).join('\n')}\n return ${nome}; }\n`;
}
const icador = { name: 'vn-icador', enforce: 'pre', transform(codigo, id) {
  const n = path.basename(id.split('?')[0]); let extra = '';
  for (const [nome, fora] of ICAR[n] || []) extra += icado(codigo, nome, fora);
  for (const nome of EXPORTAR[n] || []) extra += `\nexport { ${nome} as __vn_${nome} };\n`;
  return extra ? { code: codigo + extra, map: null } : null;
} };

// ── o navegador de mentira ──
const AGORA = new Date('2026-12-27T14:30:00-03:00').getTime(), DataReal = Date;
globalThis.Date = class extends DataReal { constructor(...a) { if (a.length) super(...a); else super(AGORA); } static now() { return AGORA; } };
let papel = ''; const avisos = [];
const janela = () => { papel = ''; return { document: { open() { papel = ''; }, write(h) { papel += h; }, close() {} }, focus() {}, print() {}, close() {} }; };
const guarda = new Map(); const armazem = { getItem: k => guarda.get(k) ?? null, setItem: (k, v) => guarda.set(k, String(v)), removeItem: k => guarda.delete(k) };
const nada = () => {}; const no = () => new Proxy(function () {}, { get: (_, k) => (k === 'style' ? {} : k === Symbol.toPrimitive ? () => '' : no()), apply: () => no(), set: () => true });
Object.assign(globalThis, { localStorage: armazem, sessionStorage: armazem, alert: m => avisos.push(String(m)), document: { ...{ addEventListener: nada, removeEventListener: nada, querySelector: () => null, querySelectorAll: () => [], createElement: () => no(), head: no(), body: no(), documentElement: no(), visibilityState: 'visible' } } });
globalThis.window = Object.assign(globalThis, { open: janela, addEventListener: nada, removeEventListener: nada, dispatchEvent: nada, matchMedia: () => ({ matches: false, addEventListener: nada, addListener: nada }), location: { hostname: 'exemplo.invalid', origin: 'https://exemplo.invalid', href: 'https://exemplo.invalid/', hash: '', pathname: '/' }, history: { state: null, replaceState: nada, pushState: nada } });

const servidor = await createServer({ configFile: false, root: process.cwd(), base: '/ACN/', logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, plugins: [icador] });
const M = n => servidor.ssrLoadModule('/src/' + n);
const so = process.env.SO ? new RegExp(process.env.SO) : null; let feitos = 0, erros = 0;
async function gera(nome, fazer) {
  if (so && !so.test(nome)) return;
  try {
    papel = ''; avisos.length = 0; const r = await fazer();
    if (avisos.length) throw new Error('aviso: ' + avisos.join(' | '));
    const pdf = r && typeof r === 'object' && typeof r.output === 'function' ? r : null;
    if (pdf) fs.writeFileSync(path.join(SAIDA, nome + '.pdf'), Buffer.from(pdf.output('arraybuffer')));
    else { const h = typeof r === 'string' ? r : papel; if (h.length < 200) throw new Error('papel vazio'); fs.writeFileSync(path.join(SAIDA, nome + '.html'), h); }
    feitos++;
  } catch (e) { erros++; console.log('FALHA', nome, e.stack?.split('\n').slice(0, 4).join('\n') || e); }
}
await dados({ M, gera, janela });
console.log(`${feitos} impressos em ${SAIDA}${erros ? `; ${erros} FALHA(S)` : ''}`);
await servidor.close(); process.exit(erros ? 1 : 0);
