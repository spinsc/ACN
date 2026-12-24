// Testa estado.cjs, travas.cjs e arquivos_da_tela.cjs num repositório de brinquedo, em pasta temporária.
// Não toca no estado de verdade. node ferramentas/visual_novo/teste_estado.cjs
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawn, spawnSync } = require('child_process');

// Sem argumento, as duas partes (as regras e os comandos ao mesmo tempo) rodam juntas, cada uma no seu repositório.
const parte = process.argv[2];
if (!parte) {
  const partes = ['regras', 'juntos'].map(p => new Promise(ok => { const f = spawn(process.execPath, [__filename, p], { stdio: 'inherit' }); f.on('close', ok); }));
  Promise.all(partes).then(c => process.exit(c.some(Boolean) ? 1 : 0));
  return;
}
const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'vn-teste-'));
const P = path.join(raiz, 'ACN');
const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=ZZ', '-c', 'user.email=zz@zz', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const poe = (cwd, f, t) => { fs.mkdirSync(path.dirname(path.join(cwd, f)), { recursive: true }); fs.writeFileSync(path.join(cwd, f), t); };
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(`${nome}${extra ? ` → ${extra}` : ''}`); };

git(raiz, 'init', '-q', '--bare', '-b', 'main', 'origem.git');
git(raiz, 'clone', '-q', path.join(raiz, 'origem.git'), P);
for (const f of ['estado.cjs', 'travas.cjs', 'arquivos_da_tela.cjs']) poe(P, `ferramentas/visual_novo/${f}`, fs.readFileSync(path.join(__dirname, f), 'utf8'));
poe(P, 'src/A.tsx', "import { p } from './Peca';\nimport { c } from './Comum';\nexport const A = () => supabase.from('oples').select('id');\n");
poe(P, 'src/B.tsx', "import { c } from './Comum';\nexport const B = 1;\n");
poe(P, 'src/Peca.tsx', 'export const p = 1;\n'); poe(P, 'src/Comum.tsx', 'export const c = 1;\n'); poe(P, 'src/Com espaço.tsx', '1\n');
poe(P, 'src/__tests__/a.test.ts', '1\n'); poe(P, 'package.json', '{}\n');
git(P, 'add', '-A'); git(P, 'commit', '-qm', 'base'); git(P, 'push', '-q', 'origin', 'HEAD:main'); git(P, 'fetch', '-q');
const OUTRA = path.join(P, '.claude/worktrees/outra'), ROBO = path.join(P, '.claude/worktrees/visual-novo');
git(P, 'worktree', 'add', '-q', '-b', 'outra', OUTRA, 'origin/main'); git(P, 'worktree', 'add', '-q', '--detach', ROBO, 'origin/main');

const S = path.join(ROBO, 'ferramentas/visual_novo/estado.cjs');
const roda = (args, cwd = ROBO, arq = S) => { const r = spawnSync(process.execPath, [arq, ...args], { cwd, encoding: 'utf8' }); return { c: r.status, t: (r.stdout + r.stderr).trim() }; };
const espera = (nome, args, codigo, texto, cwd) => { const r = roda(args, cwd); confere(nome, r.c === codigo && (!texto || r.t.includes(texto)), `saída ${r.c}: ${r.t}`); return r; };

const arq = path.join(P, '.git/visual-novo/estado.json');
const muda = f => { const e = JSON.parse(fs.readFileSync(arq, 'utf8')); f(e); fs.writeFileSync(arq, JSON.stringify(e)); };
if (parte === 'regras') {
// ligar, pausar e a trava
espera('pausado de partida', ['pegar'], 4);
espera('ligar', ['ligar'], 0, 'LIGADO');
const eu = roda(['pegar']).t;
espera('a segunda execução não pega', ['pegar'], 2, eu);
espera('bater com o meu nome', ['bater', eu], 0);
espera('bater com nome de outro', ['bater', 'vn-1-1'], 2);
espera('soltar de outro não solta', ['soltar', 'vn-1-1'], 0); espera('continua minha', ['bater', eu], 0);
espera('chamado de fora do projeto', ['status'], 0, eu, os.tmpdir());
espera('pausar de outra pasta', ['pausar'], 0, eu, OUTRA);
espera('pausado, a batida manda parar', ['bater', eu], 4);
espera('ligar de novo', ['ligar'], 0);
muda(e => { e.trava.batida -= 2 * 36e5; });
const nova = roda(['pegar']); confere('execução morta perde a vez', nova.c === 0 && nova.t !== eu, nova.t);
espera('e a morta é barrada se voltar', ['bater', eu], 2);
roda(['pausar']); espera('pausado, a morta segue sem a vez (2, não 4)', ['bater', eu], 2); espera('e a dona é avisada da pausa', ['bater', JSON.parse(fs.readFileSync(arq, 'utf8')).trava.quem], 4); roda(['ligar']);

// telas ocupadas
espera('livre', ['ocupadas', 'src/A.tsx'], 0, 'livre');
fs.appendFileSync(path.join(OUTRA, 'src/A.tsx'), '// x\n');
for (const [n, a] of [['igual ao git', 'src/A.tsx'], ['sem src/', 'A.tsx'], ['barra invertida', 'src\\A.tsx'], ['absoluto', path.join(ROBO, 'src/A.tsx')], ['maiúscula trocada', 'src/a.tsx']]) espera(`ocupada, ${n}`, ['ocupadas', a], 3, 'sem commit');
espera('nome errado não é livre', ['ocupadas', 'src/NaoExiste.tsx'], 1); espera('sem arquivo não é livre', ['ocupadas'], 1); espera('pasta não é livre', ['ocupadas', 'src'], 1);
git(OUTRA, 'commit', '-qam', 'mexe em A'); espera('commit não publicado segura', ['ocupadas', 'A.tsx'], 3, 'não publicado');
fs.appendFileSync(path.join(OUTRA, 'src/Com espaço.tsx'), '2\n'); espera('nome com espaço e acento', ['ocupadas', 'src/Com espaço.tsx'], 3);
fs.unlinkSync(path.join(OUTRA, 'src/B.tsx')); espera('arquivo apagado sem commit', ['ocupadas', 'src/B.tsx'], 3);
git(OUTRA, 'mv', 'src/Peca.tsx', 'src/Peca2.tsx'); espera('nome antigo de arquivo renomeado', ['ocupadas', 'src/Peca.tsx'], 3);
fs.appendFileSync(path.join(P, 'src/Comum.tsx'), '// x\n'); espera('trabalho na pasta principal', ['ocupadas', 'Comum.tsx'], 3, 'ACN');
espera('mesma resposta pedida da pasta principal', ['ocupadas', 'Comum.tsx'], 3, 'ACN', P);
fs.appendFileSync(path.join(ROBO, 'package.json'), ' \n'); espera('o trabalho do próprio plano não conta', ['ocupadas', 'package.json'], 0);
git(ROBO, 'checkout', '-q', 'package.json');
const velha = new Date(Date.now() - 5 * 864e5); fs.utimesSync(path.join(P, 'src/Comum.tsx'), velha, velha);
espera('trabalho parado há 5 dias não segura', ['ocupadas', 'Comum.tsx'], 0);

// reservas
espera('reservar sem nome é erro', ['reservar', 'src/A.tsx'], 1); espera('reservar arquivo errado é erro', ['reservar', 'zz', 'src/Nada.tsx'], 1);
espera('o plano reserva', ['reservar', 'visual-novo', 'package.json'], 0); espera('a reserva do plano não o barra', ['ocupadas', 'package.json'], 0);
espera('a outra sessão é avisada', ['reservar', 'zz', 'package.json'], 0, 'ATENÇÃO'); espera('e o plano passa a ver ocupada', ['ocupadas', 'package.json'], 3, 'zz');
espera('segunda reserva soma', ['reservar', 'zz', 'Comum.tsx'], 0, 'package.json'); espera('liberar', ['liberar', 'zz'], 0); espera('livre de novo', ['ocupadas', 'package.json'], 0);
espera('situação de tela', ['tela', '3', 'em-andamento', 'passo', '2'], 0); espera('aparece no status', ['status'], 0, 'passo 2'); espera('situação inventada é erro', ['tela', '3', 'talvez'], 1);
fs.writeFileSync(arq, '{quebrado'); espera('estado ilegível não vale como parado', ['status'], 1, 'não consegui ler'); fs.unlinkSync(arq);

// arquivos da tela
const T = roda(['src/A.tsx'], ROBO, path.join(ROBO, 'ferramentas/visual_novo/arquivos_da_tela.cjs')).t;
confere('separa o que é só da tela do que é comum', /SÓ DESTA TELA \(2\)[\s\S]*Peca\.tsx[\s\S]*FORA DELA \(1\)[\s\S]*Comum\.tsx {2}<- src\/B\.tsx/.test(T), T);

const R = roda(['A.tsx', 'package.json'], ROBO, path.join(ROBO, 'ferramentas/visual_novo/arquivos_da_tela.cjs')); confere('arquivo da raiz entra na lista', R.c === 0 && /TELA \(3\)[\s\S]*package\.json/.test(R.t), R.t);
confere('arquivo que não existe é erro', roda(['src/Nada.tsx'], ROBO, path.join(ROBO, 'ferramentas/visual_novo/arquivos_da_tela.cjs')).c === 1, 'não acusou');

// travas de publicação
const travas = (...a) => roda(a, ROBO, path.join(ROBO, 'ferramentas/visual_novo/travas.cjs'));
const cenario = (nome, codigo, texto, titulo, faz, ...args) => {
  git(ROBO, 'checkout', '-q', '--detach', 'origin/main'); faz(); git(ROBO, 'add', '-A'); git(ROBO, 'commit', '-qm', titulo);
  const r = travas(...args); confere(nome, r.c === codigo && (!texto || r.t.includes(texto)), `saída ${r.c}: ${r.t}`);
};
cenario('tela normal passa', 0, 'travas ok', 'Visual novo: 03 PCP', () => poe(ROBO, 'src/B.tsx', "import { c } from './Comum';\nexport const B = 2;\n"));
cenario('volta atrás passa', 0, 'travas ok', 'Revert "Visual novo: 03 PCP"', () => poe(ROBO, 'src/B.tsx', "import { c } from './Comum';\nexport const B = 3;\n"));
cenario('commit de outra frente barra', 1, 'outra frente', 'Fiscal: x', () => poe(ROBO, 'src/B.tsx', 'export const B = 4;\n'));
cenario('dependência nova barra', 1, 'package.json', 'Visual novo: x', () => poe(ROBO, 'package.json', '{"a":1}\n'));
cenario('teste apagado barra', 1, 'teste apagado', 'Visual novo: x', () => fs.unlinkSync(path.join(ROBO, 'src/__tests__/a.test.ts')));
cenario('volta que leva o teste que a tela criou passa', 0, 'travas ok', 'Revert "Visual novo: x"', () => fs.unlinkSync(path.join(ROBO, 'src/__tests__/a.test.ts')));
cenario('nova tentativa passa (Reapply)', 0, 'travas ok', 'Reapply "Visual novo: x"', () => poe(ROBO, 'src/B.tsx', "import { c } from './Comum';\nexport const B = 5;\n"));
cenario('segunda volta passa', 0, 'travas ok', 'Revert "Reapply "Visual novo: x""', () => poe(ROBO, 'src/B.tsx', "import { c } from './Comum';\nexport const B = 6;\n"));
cenario('volta de outra frente barra', 1, 'outra frente', 'Revert "Fiscal: x"', () => poe(ROBO, 'src/B.tsx', 'export const B = 7;\n'));
cenario('marca de conflito barra', 1, 'marca de conflito', 'Visual novo: x', () => poe(ROBO, 'plano.md', `a\n${'<'.repeat(7)} HEAD\nb\n`));
cenario('foto fora dos manuais barra', 1, 'imagem fora', 'Visual novo: x', () => poe(ROBO, 'VISUAL_NOVO/f.png', 'x'));
const semConsulta = () => poe(ROBO, 'src/A.tsx', "import { p } from './Peca';\nexport const A = 1;\n");
cenario('consulta que sumiu pede explicação', 6, "from('oples'", 'Visual novo: x', semConsulta);
cenario('explicada, passa', 0, 'travas ok', 'Visual novo: x', semConsulta, '--explicadas');

}

// comandos ao mesmo tempo: nada se perde
const junto = (...cs) => Promise.all(cs.map(a => new Promise(ok => { let t = ''; const p = spawn(process.execPath, [S, ...a], { cwd: ROBO }); p.stdout.on('data', d => { t += d; }); p.on('close', c => ok({ c, t: t.trim() })); })));
(async () => {
  let duplas = 0, pausas = 0, reservas = 0, quedas = 0;
  if (parte === 'juntos') for (let i = 0; i < 25; i++) {
    roda(['ligar']); muda(e => { e.trava = null; });
    const a = await junto(['pegar'], ['pegar']); if (a.filter(x => x.c === 0).length !== 1) duplas++; quedas += a.filter(x => ![0, 2].includes(x.c)).length;
    const nome = (a.find(x => x.c === 0) || { t: 'x' }).t;
    await junto(['reservar', 'zz' + i, 'package.json'], ['bater', nome]); await junto(['pausar'], ['bater', nome]);
    const e = JSON.parse(fs.readFileSync(arq, 'utf8')); if (e.ligado) pausas++; if (!e.reservas['zz' + i]) reservas++;
  }
  if (parte === 'juntos') {
  confere('duas execuções nunca pegam a trava juntas (25x)', !duplas, `${duplas}`); confere('nenhuma pausa se perde (25x)', !pausas, `${pausas}`);
  confere('nenhuma reserva se perde (25x)', !reservas, `${reservas}`); confere('nenhum comando cai', !quedas, `${quedas}`);
  }
  try { fs.rmSync(raiz, { recursive: true, force: true, maxRetries: 5 }); } catch { console.log('aviso: ficou a pasta temporária ' + raiz); }
  for (const e of erros) console.log('ERRO: ' + e);
  console.log(`${parte}: ${certos} certos, ${erros.length} errados`); process.exit(erros.length ? 1 : 0);
})();
