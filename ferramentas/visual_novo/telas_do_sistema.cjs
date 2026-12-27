// Todas as telas do menu (DashboardTab.tsx) e as abas de cada uma (Rotas.ts), como aparecem no endereço: "inicio", "compras/fila"…
// Sai do código, para tela nova entrar sozinha: a lista escrita à mão deixava de fora Demandas gerais, que caía no Início sem ninguém notar (27/12/2026).
const fs = require('fs');
module.exports = (so = []) => {
  const menu = fs.readFileSync('src/DashboardTab.tsx', 'utf8'), i = menu.indexOf('const SIDEBAR_GROUPS'), ids = [...menu.slice(i, menu.indexOf('\n];', i)).matchAll(/\{ id: '(\w+)'/g)].map(m => m[1]);
  const rotas = fs.readFileSync('src/Rotas.ts', 'utf8'), k = rotas.indexOf('ABAS_DAS_TELAS: Readonly'), quadro = rotas.slice(k, rotas.indexOf('\n};', k));
  const abas = [...quadro.matchAll(/^ {2}(\w+): \{ padrao: '\w+', abas: \[([^\]]*)\]/gm)].map(m => [m[1], [...m[2].matchAll(/'(\w+)'/g)].map(x => x[1])]);
  if (ids.length < 30 || abas.length < 20) throw new Error(`li só ${ids.length} telas e ${abas.length} com abas: o jeito de escrever o menu ou o quadro de abas mudou`);
  const lista = [...ids.filter(s => !abas.some(a => a[0] === s)), ...abas.flatMap(([t, l]) => l.map(a => `${t}/${a}`))].map(s => s.replace(/_/g, '-'));
  return so.length ? lista.filter(x => so.includes(x.split('/')[0])) : lista;
};
