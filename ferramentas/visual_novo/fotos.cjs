// Fotos de uma tela do sistema com dados INVENTADOS, para olhar antes de publicar: computador, tablet e celular, no claro e no escuro, mais o PDF da página.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/fotos.cjs <nome> <tela> [opções]
//     <tela>: o endereço sem o "#/" (pcp, compras/pedido/<código>); com a barra na frente o Git Bash o troca por um caminho do disco
//     --dados <arquivo.cjs>   exporta simular(url, r) → { body } com os dados inventados (como ferramentas/auditoria_layout/pcp_dados_inventados.cjs)
//     --usuario '<json>'      quem entra (sem isto, o Admin de teste); para o operador do setor sem "Ver valores", o perfil e as abas dele
//     --clicar "<seletor>"    clica antes da foto (pode repetir)
//     --pdf                   também o papel
// Saída: na pasta temporária do sistema, nunca no repositório (público). Gravações bloqueadas; toda leitura não inventada volta vazia.
const fs = require('fs'), os = require('os'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: as fotos são só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const [nome, tela, ...resto] = process.argv.slice(2);
if (!nome || !tela || /^#|^\/|:/.test(tela)) { console.error('uso: fotos.cjs <nome> <tela sem #/> [--dados x.cjs] [--usuario json] [--clicar seletor] [--pdf]'); process.exit(1); }
const opcao = k => resto.flatMap((x, i) => (x === k ? [resto[i + 1]] : []));
const simular = opcao('--dados')[0] ? require(path.resolve(opcao('--dados')[0])).simular : () => null;
const usuario = opcao('--usuario')[0] ? { ...USUARIO_ADMIN, ...JSON.parse(opcao('--usuario')[0]) } : USUARIO_ADMIN;
const SAIDA = path.join(os.tmpdir(), 'acn-visual-novo', nome); fs.mkdirSync(SAIDA, { recursive: true });
const PERFIS = { computador: [1440, 900, false], tablet: [820, 1180, true], celular: [390, 844, true] };

// a conta de teste entra uma vez de cada vez: duas entradas ao mesmo tempo anulam o crachá uma da outra
let vez = Promise.resolve();
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };

async function foto(perfil) {
  const [largura, altura, toque] = PERFIS[perfil];
  const t = await entrar({ largura, altura, toque, usuario, simular });
  try {
    await t.page.goto(BASE + '#/' + tela, { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(2500);
    const foi = await t.page.evaluate(() => location.hash);
    if (!foi.startsWith('#/' + tela.split('?')[0])) throw new Error(`pedi ${tela} e abriu ${foi}`);
    for (const s of opcao('--clicar')) { await t.page.evaluate(x => { const e = document.querySelector(x); if (!e) throw new Error('não achei ' + x); e.click(); }, s); await espera(700); }
    await t.page.screenshot({ path: path.join(SAIDA, perfil + '.png') });
    if (perfil === 'computador' && resto.includes('--pdf')) await t.page.pdf({ path: path.join(SAIDA, 'papel.pdf'), format: 'A4', printBackground: true });
    await t.page.evaluate(() => document.body.classList.add('dark')); await espera(900);
    await t.page.screenshot({ path: path.join(SAIDA, perfil + '-escuro.png') });
    console.log(`${perfil}: ok; erros na página: ${t.falhasDePagina.length ? t.falhasDePagina.join(' | ').slice(0, 300) : 'nenhum'}; gravações barradas: ${t.gravacoes.length}`);
    return t.falhasDePagina.length;
  } finally { await t.browser.close(); }
}
(async () => {
  const r = await Promise.allSettled(Object.keys(PERFIS).map(foto));
  for (const x of r) if (x.status === 'rejected') console.log('ERRO ' + String(x.reason && x.reason.stack || x.reason).slice(0, 400));
  console.log('fotos em ' + SAIDA);
  process.exit(r.some(x => x.status === 'rejected' || x.value) ? 1 : 0);
})();
