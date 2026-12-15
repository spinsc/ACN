// O que as travas de ferramentas/tipagem conferem: os arquivos de src/ que o GIT enxerga, isto é, os rastreados e os novos que não estão ignorados
// (PLANO_BLINDAGEM_AMBIENTE.md, 15/12/2026).
//
// Por quê: as travas (conferir_nocheck, orcamento_erros, orcamento_any, orcamento_livre) liam a pasta src/ inteira. Um rascunho local que o git não vê
// (escondido em .git/info/exclude, como os src/__*.tsx) derrubava o `npm run conferir` nesta máquina e, junto, a trava de pre-push, enquanto o CI
// (que só recebe o que está no git) passava. Com este escopo o `npm run conferir` local confere EXATAMENTE o que o CI conferiria.
//
// O que continua valendo: arquivo NOVO que ainda não foi `git add` entra na conta (é o que o commit vai levar); só sai o que o git ignora.
// Sem git (cópia sem .git) ou com resposta vazia, a conferência volta a olhar tudo, com um aviso: nunca "tudo fora do escopo, tudo certo".
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function lerDoGit(raiz) {
  const r = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'src'], { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.error || r.status !== 0) return null;
  // o git também lista o rastreado que foi apagado do disco; esse não existe para a conferência
  const arquivos = r.stdout.split('\0').filter(Boolean).filter((p) => fs.existsSync(path.join(raiz, p)));
  return arquivos.length ? new Set(arquivos) : null;
}

function criarEscopo(raiz) {
  const doGit = lerDoGit(raiz);
  if (!doGit) {
    console.warn('AVISO: não consegui saber pelo git quais arquivos de src/ valem (sem git, ou fora de um clone); conferindo TODOS os arquivos de src/.');
    return { usandoGit: false, noEscopo: () => true, avisarIgnorados: () => {} };
  }
  const noEscopo = (relativo) => doGit.has(String(relativo).replace(/\\/g, '/'));
  return {
    usandoGit: true,
    noEscopo,
    // diz, uma vez, o que ficou de fora (quem não é do git não conta para a conferência, mas a pessoa tem de saber que existe)
    avisarIgnorados(relativos) {
      const fora = relativos.filter((r) => !noEscopo(r)).sort();
      if (fora.length) console.log(`(fora da conferência por não estarem no git: ${fora.join(', ')})`);
    },
  };
}

module.exports = { criarEscopo };
