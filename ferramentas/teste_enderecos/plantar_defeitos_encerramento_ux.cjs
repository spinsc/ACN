// Defeitos plantados de propósito nas regras do encerramento do plano de UX (24/12/2026): um de cada vez; cada um tem de reprovar os testes. O arquivo volta idêntico no fim.
// Rodar da raiz: node ferramentas/teste_enderecos/plantar_defeitos_encerramento_ux.cjs    (leva cerca de um minuto; não abre navegador nem banco)
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '../..');
const D = {
  'src/FormacaoPlataforma.ts': ['formacao_plataforma', [
    ['(id && plataformas.find(p => p.id === id)) || null', '(id && plataformas.find(p => p.id === id && p.ativo !== false)) || null'],
    ['p.ativo !== false || codigos.includes(p.id)', 'p.ativo !== false'],
    ['p.ativo !== false || codigos.includes(p.id)', 'true'],
    ["p.ativo === false ? ' (desativada)' : ''", "p.ativo === false ? '' : ''"],
    ['` (ret: ${p.retencao_pct}%)`', "''"],
    ['!!id && lida &&', '!!id &&'],
    ['!!id && lida &&', 'lida &&'],
    ['if (noRascunho) return { id: noRascunho, mantida: false };', ''],
    ['!porCodigo && gravada ?', 'gravada ?'],
    ['!porCodigo && gravada ?', '!porCodigo ?'],
    ['{ id: gravada, mantida: true }', '{ id: gravada, mantida: false }'],
    ["if (!id || plataformaEscolhida(plataformas, id)) return '';", "if (!id || lida) return '';"],
    ["if (!id || plataformaEscolhida(plataformas, id)) return '';", "if (plataformaEscolhida(plataformas, id)) return '';"],
    ['return lida ? ', 'return !lida ? '],
  ]],
  'src/EstruturaHistorico.ts': ['estrutura_historico', [
    ['[m.veiculo_id, m.veiculo,', '[m.veiculo_id,'],
    ["l.entity_type === 'veiculo' || l.entity_type === 'veiculos'", "l.entity_type === 'veiculos'"],
    ["...(l.entity_type === 'veiculo' || l.entity_type === 'veiculos' ? [l.entity_id] : [])", '...[l.entity_id]'],
    ['candidatos.map(texto).find(c => UUID.test(c)) ?? null', 'candidatos.map(texto).find(Boolean) ?? null'],
    ['if (pronta) return pronta;', ''],
    ["partes.length ? partes.join(' · ') : 'Mudança sem descrição gravada'", "partes.join(' · ')"],
    ['[l.created_at, quem,', '[quem,'],
    ['[l.created_at, quem,', '[l.created_at,'],
    ['l.entity_type, l.entity_id, l.change_type, frase', 'l.entity_type, l.change_type, frase'],
    ["CAMPOS[l.field_name] || l.field_name.replace(/_/g, ' ')", "CAMPOS[l.field_name] || ''"],
    ["antes: l.old_value || '—', depois: l.new_value || '—'", "antes: l.new_value || '—', depois: l.old_value || '—'"],
    ["tipo === 'DELETE' ? 'Apagou' : 'Mudou'", "'Mudou'"],
    ['!veiculoId || m.veiculoId === veiculoId', '!veiculoId || !m.veiculoId || m.veiculoId === veiculoId'],
    ['[m.quem, m.assunto,', '[m.assunto,'],
    ['mudancas.filter(m => !m.veiculoId).length', 'mudancas.length'],
  ]],
  'src/HorasExtrasDasDemandas.ts': ['horas_extras_das_demandas', [
    ['dia < de || dia > ate', 'dia <= de || dia > ate'],
    ['dia < de || dia > ate', 'dia < de || dia >= ate'],
    ['dia < de || dia > ate', 'false'],
    ['tempoDoTrecho(t, agora).extrasMs', 'tempoDoTrecho(t, agora).uteisMs'],
    ['tempoDoTrecho(t, agora).extrasMs', '(tempoDoTrecho(t, agora).extrasMs + tempoDoTrecho(t, agora).uteisMs)'],
    ['if (ms <= 0) continue;', ''],
    ["String(t.por || w.responsavel || '')", "String(t.por || '')"],
    ['nomeAtual.get(escrito) || escrito', 'escrito'],
    ['nomeAtual.get(escrito) || escrito', "nomeAtual.get(escrito) || ''"],
    ["String(t.por || w.responsavel || '')", "String(w.responsavel || t.por || '')"],
    ['`${w.onde}|${w.id}`', '`${w.id}`'],
    ['parte.ms += ms; p.ms += ms;', 'parte.ms += ms; p.ms = ms;'],
    ['lista.sort((a, b) => b.ms - a.ms ||', 'lista.sort((a, b) => a.ms - b.ms ||'],
    ["|| SEM_NOME", "|| ''"],
  ]],
};
const vitest = path.join(RAIZ, 'node_modules/vitest/vitest.mjs');
const roda = (teste) => spawnSync(process.execPath, [vitest, 'run', `src/__tests__/regras/${teste}.test.ts`, '--pool=threads', '--maxWorkers=1'], { cwd: RAIZ, encoding: 'utf8' }).status === 0;
let pegos = 0, escaparam = [], total = 0;
for (const [arq, [teste, defeitos]] of Object.entries(D)) {
  const cam = path.join(RAIZ, arq), original = fs.readFileSync(cam, 'utf8');
  try {
    if (!roda(teste)) throw new Error('o teste já falha sem defeito: ' + teste);
    for (const [de, para] of defeitos) {
      total++;
      if (original.split(de).length !== 2) throw new Error(`trecho não é único em ${arq}: ${de}`);
      fs.writeFileSync(cam, original.replace(de, () => para));
      if (roda(teste)) escaparam.push(`${arq}: ${de} → ${para}`); else pegos++;
    }
  } finally { fs.writeFileSync(cam, original); }
}
console.log(`${pegos} de ${total} defeitos pegos`); escaparam.forEach(e => console.log('ESCAPOU ' + e));
process.exit(escaparam.length ? 1 : 0);
