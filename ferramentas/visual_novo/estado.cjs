// Coordenação do plano do visual novo (PLANO_VISUAL_NOVO.md). O estado fica dentro da pasta .git COMUM:
// vale para todas as pastas de trabalho DESTA máquina, não vai para o repositório e pode ser chamado de qualquer pasta.
//   status | ligar | pausar
//   pegar                                    trava de "uma execução por vez"; imprime o nome desta execução
//   bater <nome> | soltar <nome>             continua dono da trava / devolve
//   tela <nº> <situação> ["motivo"]          em-andamento, ocupada, pronta-esperando, espera-usuario, limpa
//   reservar <quem> <arquivos…> | liberar <quem>    quem está mexendo em quê ("visual-novo" = o próprio plano)
//   ocupadas <arquivos…>                     outra pessoa ou sessão está mexendo neles?
// Saídas: 0 pode seguir · 1 não consegui conferir · 2 a trava é de outra execução · 3 ocupada · 4 pausado.
// SÓ a saída 0 deixa seguir. Teste: node ferramentas/visual_novo/teste_estado.cjs
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const sai = (codigo, texto) => { console.log(texto); process.exit(codigo); };
// --no-optional-locks: o status não pode travar o índice da pasta de outra sessão
const cru = (args, cwd) => execFileSync('git', ['--no-optional-locks', '-c', 'core.quotepath=off', ...args], { cwd: cwd || __dirname, encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] });
const git = (args, cwd) => cru(args, cwd).trim();
const comum = path.resolve(__dirname, git(['rev-parse', '--git-common-dir']));
const dir = path.join(comum, 'visual-novo');
const arq = path.join(dir, 'estado.json');
const PASTA_DO_PLANO = path.join(path.dirname(comum), '.claude', 'worktrees', 'visual-novo');
const DO_PLANO = 'visual-novo';
const HORA = 36e5;
const TRAVA_VALE = 1.5 * HORA;    // sem batida há 1h30 = a execução morreu
const RESERVA_VALE = 24 * HORA;
const RECENTE = 72 * HORA;        // trabalho parado há mais de 3 dias não segura a tela
const SITUACOES = ['em-andamento', 'ocupada', 'pronta-esperando', 'espera-usuario', 'limpa'];

const norm = f => f.replace(/\\/g, '/').replace(/^\.\//, '');
const chave = f => norm(f).toLowerCase();
const ler = () => {
  let s = {};
  try { s = JSON.parse(fs.readFileSync(arq, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') sai(1, `não consegui ler o estado (${arq}): ${e.message}`); }
  return { ligado: false, trava: null, reservas: {}, telas: {}, ...s };
};
const gravar = s => { fs.writeFileSync(arq + '.tmp', JSON.stringify(s, null, 2)); fs.renameSync(arq + '.tmp', arq); };

// um comando por vez: ler e gravar viram uma coisa só (sem isto, uma pausa dada junto de uma batida se perdia)
function sozinho() {
  fs.mkdirSync(dir, { recursive: true });
  const cadeado = arq + '.lock';
  for (let i = 0; ; i++) {
    try { fs.closeSync(fs.openSync(cadeado, 'wx')); break; } catch (e) {
      if (!['EEXIST', 'EPERM', 'EBUSY'].includes(e.code)) throw e;
      try { if (Date.now() - fs.statSync(cadeado).mtimeMs > 15000) fs.unlinkSync(cadeado); } catch { /* outro tirou */ }
      if (i > 400) sai(1, 'estado ocupado, tente de novo');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
  process.on('exit', () => { try { fs.unlinkSync(cadeado); } catch { /* já saiu */ } });
}

// Caminho a partir da raiz. Aceita sem "src/" (como no quadro), com barra invertida e absoluto.
// Nome que não existe é ERRO: comparado como texto, ele daria "livre" calado.
function conferidos(lista) {
  if (!lista.length) sai(1, 'faltam os arquivos (ex.: src/PCPTab.tsx)');
  let raiz; try { raiz = norm(git(['rev-parse', '--show-toplevel'], process.cwd())); } catch { raiz = norm(git(['rev-parse', '--show-toplevel'])); }
  const ehArquivo = p => fs.existsSync(p) && fs.statSync(p).isFile();
  const noAr = r => { try { return git(['cat-file', '-t', `origin/main:${r}`]) === 'blob'; } catch { return false; } };
  return lista.map(f => {
    const r = chave(f).startsWith(chave(raiz) + '/') ? norm(f).slice(raiz.length + 1) : norm(f);
    const achado = !path.isAbsolute(r) && !r.startsWith('..') && [r, 'src/' + r].find(x => ehArquivo(path.join(raiz, x)) || ehArquivo(path.join(PASTA_DO_PLANO, x)) || noAr(x));
    if (!achado) sai(1, `NÃO CONFERIDO, arquivo não encontrado: ${f} (escreva a partir da raiz, ex.: src/PCPTab.tsx)`);
    return achado;
  });
}

// arquivo apagado: vale a data da pasta em que ele estava
const quando = c => { let p = c; while (!fs.existsSync(p)) p = path.dirname(p); return fs.statSync(p).mtimeMs; };

function ocupadas(arquivos, s, agora) {
  const alvo = new Set(arquivos.map(chave));
  const achados = [];
  for (const [quem, r] of Object.entries(s.reservas)) {
    if (quem === DO_PLANO || agora - r.em > RESERVA_VALE) continue;
    for (const f of r.arquivos) if (alvo.has(chave(f))) achados.push(`${f}: reservado por ${quem}`);
  }
  const pastas = git(['worktree', 'list', '--porcelain']).split('\n').filter(l => l.startsWith('worktree ')).map(l => l.slice(9));
  for (const pasta of pastas) {
    if (chave(path.resolve(pasta)) === chave(PASTA_DO_PLANO) || !fs.existsSync(pasta)) continue;
    try {
      // sem commit
      for (const l of cru(['status', '--porcelain', '-z', '--no-renames', '--untracked-files=all'], pasta).split('\0').filter(Boolean)) {
        const f = l.slice(3);
        if (alvo.has(chave(f)) && agora - quando(path.join(pasta, f)) < RECENTE) achados.push(`${f}: sem commit em ${pasta}`);
      }
      // commitado e ainda não publicado
      for (const f of git(['log', '--since-as-filter=3.days', '--no-renames', '--name-only', '--pretty=format:', 'origin/main..HEAD'], pasta).split('\n').filter(Boolean)) {
        if (alvo.has(chave(f))) achados.push(`${f}: commit não publicado em ${pasta}`);
      }
    } catch { console.log(`aviso: não consegui ler a pasta ${pasta} (ficou fora da conferência)`); }
  }
  return [...new Set(achados)];
}

const [cmd, quem, ...resto] = process.argv.slice(2);
if (['bater', 'soltar', 'reservar', 'liberar'].includes(cmd) && (!quem || /\.(tsx?|css|html|cjs|mjs|js|json|md)$/i.test(quem))) sai(1, `falta o nome: ${cmd} <nome> …`);
if (['ligar', 'pausar', 'pegar', 'bater', 'soltar', 'tela', 'reservar', 'liberar'].includes(cmd)) sozinho();
const s = ler();
const agora = Date.now();
const travaViva = s.trava && agora - s.trava.batida < TRAVA_VALE;

switch (cmd) {
  case 'status':
    sai(0, JSON.stringify({ ligado: s.ligado, rodando: travaViva ? s.trava.quem : null, telas: s.telas, reservas: s.reservas }, null, 2));
  case 'ligar': s.ligado = true; gravar(s); sai(0, 'LIGADO');
  case 'pausar': s.ligado = false; delete s.reservas[DO_PLANO]; gravar(s);
    sai(0, travaViva ? `PAUSADO (a execução ${s.trava.quem} para no próximo ponto de parada)` : 'PAUSADO');
  case 'pegar':
    if (!s.ligado) sai(4, 'PAUSADO: não começar');
    if (travaViva) sai(2, `já há uma execução rodando: ${s.trava.quem}`);
    s.trava = { quem: `vn-${agora}-${process.pid}`, batida: agora }; gravar(s); sai(0, s.trava.quem);
  case 'bater':
    // o dono primeiro: quem perdeu a vez não pode receber 4, que manda commitar na pasta que já é de outra
    if (!s.trava || s.trava.quem !== quem) sai(2, 'a trava não é sua: pare');
    if (!s.ligado) sai(4, 'PAUSADO: pare agora, sem publicar');
    s.trava.batida = agora; if (s.reservas[DO_PLANO]) s.reservas[DO_PLANO].em = agora;
    gravar(s); sai(0, 'ok');
  case 'soltar': if (s.trava && s.trava.quem === quem) { s.trava = null; gravar(s); } sai(0, 'solta');
  case 'tela': {
    const [situacao, ...motivo] = resto;
    if (!quem || !SITUACOES.includes(situacao)) sai(1, `uso: tela <nº> <${SITUACOES.join('|')}> "motivo"`);
    if (situacao === 'limpa') delete s.telas[quem]; else s.telas[quem] = { situacao, motivo: motivo.join(' '), em: new Date(agora).toISOString() };
    gravar(s); sai(0, `tela ${quem}: ${situacao}`);
  }
  case 'reservar': {
    const novos = conferidos(resto);
    const vale = r => r && agora - r.em < RESERVA_VALE;
    const plano = new Set((quem !== DO_PLANO && vale(s.reservas[DO_PLANO]) ? s.reservas[DO_PLANO].arquivos : []).map(chave));
    s.reservas[quem] = { arquivos: [...new Set([...(vale(s.reservas[quem]) ? s.reservas[quem].arquivos : []), ...novos])], em: agora };
    gravar(s);
    const choque = novos.filter(f => plano.has(chave(f)));
    sai(0, 'reservado: ' + s.reservas[quem].arquivos.join(', ') + (choque.length ? `\nATENÇÃO: o visual novo está migrando agora ${choque.join(', ')}. Avise o usuário. Ele cede a tela: trabalhe no formato que está no ar, publique e libere.` : ''));
  }
  case 'liberar': delete s.reservas[quem]; gravar(s); sai(0, 'liberado');
  case 'ocupadas': {
    const lista = ocupadas(conferidos([quem, ...resto].filter(Boolean)), s, agora);
    sai(lista.length ? 3 : 0, lista.length ? lista.join('\n') : 'livre');
  }
  default: sai(1, 'comandos: status, ligar, pausar, pegar, bater, soltar, tela, reservar, liberar, ocupadas');
}
