// Planta defeitos em src/PcpFila.ts e src/PcpEspera.ts, um de cada vez, roda o teste de regra (Vitest) e confere que cada um é pego. Os arquivos voltam ao normal no fim, aconteça o que acontecer.
// Da raiz do projeto: node ferramentas/teste_enderecos/plantar_defeitos_pcp_fila.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const defeitos = [
  ['meta e tolerância trocadas', 'export const META_DO_PCP_HORAS = 24;', 'export const META_DO_PCP_HORAS = 48;'],
  ['vermelho já no limite da tolerância', 'horas > TOLERANCIA_DO_PCP_HORAS ?', 'horas >= TOLERANCIA_DO_PCP_HORAS ?'],
  ['dia útil de 9 h', 'HORAS_DO_DIA_UTIL = 9.75', 'HORAS_DO_DIA_UTIL = 9'],
  ['dias arredondados para cima', 'Math.floor(horas / HORAS_DO_DIA_UTIL)', 'Math.ceil(horas / HORAS_DO_DIA_UTIL)'],
  ['prazo do lote pela unidade mais folgada', 'd && (!m || d < m) ? d : m', 'd && (!m || d > m) ? d : m'],
  ['unidade pausada conta no prazo do lote', "const ativas = unidades.filter((o) => !o.pausa_comercial_em);\n  return (ativas.length ? ativas : unidades).reduce<string | null>", "const ativas = unidades;\n  return (ativas.length ? ativas : unidades).reduce<string | null>"],
  ['tempo do lote pelo menor', 'h !== null && (m === null || h > m) ? h : m', 'h !== null && (m === null || h < m) ? h : m'],
  ['sem prazo na frente', 'a === null ? 1 : b === null ? -1 : a < b ? -1 : 1);\nconst porTempo', 'a === null ? -1 : b === null ? 1 : a < b ? -1 : 1);\nconst porTempo'],
  ['antigas em ordem contrária', 'a === null ? 1 : b === null ? -1 : b - a', 'a === null ? 1 : b === null ? -1 : a - b'],
  ['pausada na frente', 'if (x.pausada !== y.pausada) return x.pausada - y.pausada;', 'if (x.pausada !== y.pausada) return y.pausada - x.pausada;'],
  ['ordem por prazo ignorada', ": porData(x.prazo, y.prazo) || porTempo(x.tempo, y.tempo);", ': 0;'],
  ['ordem antigas igual à por prazo', "return ordem === 'antigas' ?", "return ordem === 'nunca' ?"],
  ['desempate por tempo invertido', 'porData(x.prazo, y.prazo) || porTempo(x.tempo, y.tempo);', 'porData(x.prazo, y.prazo) || porTempo(y.tempo, x.tempo);'],
  ['carro previsto hoje conta como atrasado', 'return previsto < hoje\n    ?', 'return previsto <= hoje\n    ?'],
  ['data real do carro ignorada', "const chegou = diaDe(o.veiculo_chegou_em);\n  if (chegou) return", 'const chegou = null as string | null;\n  if (chegou) return'],
  ['chassi cobrado sem previsão', 'return !!previsto && previsto < hoje;', 'return !previsto || previsto < hoje;'],
  ['pausada volta a pedir ação', "case 'acao': return s.precisaDoPcp && !s.pausada;", "case 'acao': return s.precisaDoPcp;"],
  ['configuradas sem olhar a BOM', "return s.statusGeral === 'Em Espera PCP' && s.bomLiberada;", "return s.statusGeral === 'Em Espera PCP';"],
  ['devolvida que já seguiu conta', "return s.devolvida && (s.statusGeral === 'Em Espera PCP' || s.statusGeral === 'Devolvida PCP');", 'return s.devolvida;'],
  ['filtro desconhecido passa tudo', "default: return false;", "default: return true;"],
  ['"Outro" com detalhe curto passa', "codigo === 'outro' && obs.trim().length < 3", "codigo === 'outro' && obs.trim().length < 1"],
  ['grava sem escolher o motivo', "if (!codigo) return 'Escolha o motivo.';", ""],
  ['"Outro" mostra o rótulo em vez do que foi escrito', "if (codigo === 'outro') return detalhe || 'Outro';", ""],
  ['motivo no kit em separação', "ETAPAS_COM_MOTIVO_DO_PCP = ['Em Espera PCP',", "ETAPAS_COM_MOTIVO_DO_PCP = ['Aguardando Almox', 'Em Espera PCP',"],
  ['BOM por/em com BOM não liberada', "if (o.status_bom !== 'BOM Liberado') return null;", ""],
  ['a data mostrada é a primeira e não a última', "diaDe(o.bom_liberada_em || o.data_liberacao_bom)", "diaDe(o.data_liberacao_bom)"],
  ['ordem qualquer aceita no endereço', 'ORDENS_DO_PCP.some((o) => o.id === v)', 'v.length > 0'],
  ['releitura mostra a OP nova na hora', 'if (!novas.length || novas.length === lista.length)', 'if (true)'],
  ['tela vazia esconde tudo', 'if (!novas.length || novas.length === lista.length)', 'if (!novas.length)'],
];

// PCP 1.5: quantas esperam o PCP
const daEspera = [
  ['pausada conta como esperando', '!o.pausa_comercial_em && precisaDoPcp', 'precisaDoPcp'],
  ['envio decidido pelo tipo só', 'soEnvio(fluxoEfetivo(o.tipo_projeto, o.fluxo_entrega))', 'o.tipo_projeto === \'Venda para Envio\''],
  ['parada já no limite', 'h > TOLERANCIA_DO_PCP_HORAS', 'h >= 4'],
  ['maior espera vira a menor', 'Math.max(...horas)', 'Math.min(...horas)'],
  ['sem data conta como zero hora', '.filter((h): h is number => h !== null)', '.map((h) => h ?? 0)'],
  ['texto sem tempo conhecido', 'e.maiorHoras === null ? \'\' :', 'false ? \'\' :'],
];

let pegos = 0, semAlvo = 0, total = 0;
for (const [arquivo, teste, lista] of [['PcpFila.ts', 'pcp_fila', defeitos], ['PcpEspera.ts', 'pcp_espera', daEspera]]) {
  const alvo = path.join(raiz, 'src', arquivo);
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
