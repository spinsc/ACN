// Planta defeitos em src/PcpVoltou.ts (e nos dois pontos de que ele depende), um de cada vez, roda o teste de regra (Vitest) e confere que cada um é pego.
// Os arquivos voltam ao normal no fim, aconteça o que acontecer. Da raiz do projeto: node ferramentas/teste_enderecos/plantar_defeitos_pcp_voltou.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const voltou = [
  // a devolvida
  ['devolvida que já seguiu conta', "if (devolucao && (ETAPAS_DA_DEVOLUCAO.includes(etapa) || (etapa === ETAPA_DO_KIT_PRONTO && devolucao.ultima.categoria === CARRO_NAO_CHEGOU))) {", 'if (devolucao) {'],
  ['kit pronto conta com qualquer categoria', 'devolucao.ultima.categoria === CARRO_NAO_CHEGOU', 'true'],
  ['"o carro não chegou" deixa de contar', '(etapa === ETAPA_DO_KIT_PRONTO && ', '(false && '],
  ['"Devolvida PCP" fica de fora', "const ETAPAS_DA_DEVOLUCAO = ['Em Espera PCP', 'Devolvida PCP'];", "const ETAPAS_DA_DEVOLUCAO = ['Em Espera PCP'];"],
  ['motivo da devolvida sem a categoria', 'motivo: frasePcpVe(devolucao)', 'motivo: devolucao.ultima.motivo'],
  ['devolvida em âmbar', "desde: instante(devolucao.ultima.criado_em), familia: 'erro' }", "desde: instante(devolucao.ultima.criado_em), familia: 'atencao' }"],
  // o que o Almoxarifado mandou de volta
  ['marca do Almoxarifado vale fora da fila dele', 'if (etapa === ETAPA_NA_FILA_DO_ALMOX) {', 'if (true) {'],
  ['qualquer motivo de espera vira "espera o PCP"', 'if (texto(o.almox_motivo_espera) === ESPERA_DO_ALMOX_PELO_PCP) {', 'if (texto(o.almox_motivo_espera)) {'],
  ['espera do PCP sem a data da fila', 'desde: instante(entradaNaFila(o))', 'desde: instante(o.data_kiting)'],
  ['espera do PCP em âmbar', "desde: instante(entradaNaFila(o)), familia: 'erro' }", "desde: instante(entradaNaFila(o)), familia: 'atencao' }"],
  ['falta pela data da fila', "rotulo: 'Falta de material', motivo: texto(o.obs_almox), desde: instante(o.data_kiting)", "rotulo: 'Falta de material', motivo: texto(o.obs_almox), desde: instante(o.data_liberacao_almox)"],
  ['falta em âmbar', "desde: instante(o.data_kiting), familia: 'erro' });\n    } else if (marca === 'Liberado com Pendencia')", "desde: instante(o.data_kiting), familia: 'atencao' });\n    } else if (marca === 'Liberado com Pendencia')"],
  ['pendência em vermelho', "motivo: texto(o.obs_almox), desde: instante(o.data_kiting), familia: 'atencao' });\n    } else if (!marca", "motivo: texto(o.obs_almox), desde: instante(o.data_kiting), familia: 'erro' });\n    } else if (!marca"],
  ['kit reaberto com a marca ainda posta', '} else if (!marca && texto(o.obs_almox).startsWith(PREFIXO_DO_KIT_REABERTO)) {', '} else if (texto(o.obs_almox).startsWith(PREFIXO_DO_KIT_REABERTO)) {'],
  ['kit reaberto sem olhar o texto', '} else if (!marca && texto(o.obs_almox).startsWith(PREFIXO_DO_KIT_REABERTO)) {', '} else if (!marca && texto(o.obs_almox).length > 0) {'],
  // o texto e as datas
  ['data que não se entende vale como data', 'return t && !Number.isNaN(Date.parse(t)) ? t : null;', 'return t ? t : null;'],
  ['motivo com os espaços da ponta', "const texto = (v: unknown): string => String(v ?? '').trim();", "const texto = (v: unknown): string => String(v ?? '');"],
  // a idade
  ['idade em horas corridas', 'return c.desde ? horasUteis(c.desde, agora) : null;', 'return c.desde ? (agora.getTime() - new Date(c.desde).getTime()) / 3600000 : null;'],
  ['sem data a idade vira "menos de 1 h"', 'return horas === null ? null :', "return horas === null ? { texto: 'voltou há menos de 1 h', tom: 'neutro' as const } :"],
  ['idade sem a palavra "voltou"', 'texto: `voltou ${textoNoPcp(horas)}`', 'texto: textoNoPcp(horas)'],
  ['idade sempre neutra', 'tom: tomNoPcp(horas)', "tom: 'neutro' as const"],
];

const dependencias = [
  ['src/ReabrirKit.ts', 'pcp_voltou', [
    ['o texto do kit reaberto muda e o PCP não o reconhece mais', "export const PREFIXO_DO_KIT_REABERTO = 'Kit reaberto por ';", "export const PREFIXO_DO_KIT_REABERTO = 'Reaberto por ';"],
  ]],
  ['src/PcpFila.ts', 'pcp_fila', [
    ['o chip "O que voltou" deixa passar tudo', "case 'voltou': return s.voltou;", "case 'voltou': return true;"],
    ['o chip antigo continua aceito no endereço', 'FILTROS_DO_PCP.some((f) => f.id === v)', "FILTROS_DO_PCP.some((f) => f.id === v) || v === 'devolvidas'"],
  ]],
];

let pegos = 0, semAlvo = 0, total = 0;
for (const [arquivo, teste, lista] of [['src/PcpVoltou.ts', 'pcp_voltou', voltou], ...dependencias]) {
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
