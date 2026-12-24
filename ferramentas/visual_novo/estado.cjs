// Coordenação do plano do visual novo (PLANO_VISUAL_NOVO.md). O estado fica dentro da pasta .git COMUM
// (vale para todas as pastas de trabalho e não vai para o repositório).
//   status | ligar | pausar
//   pegar <quem> | bater <quem> | soltar <quem>        trava de "só uma execução por vez"
//   reservar <quem> <arquivos…> | liberar <quem>       outra sessão avisa que está mexendo
//   ocupadas <arquivos…>                               sai 3 se outra pessoa/sessão está mexendo neles
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const comum = path.resolve(git(['rev-parse', '--git-common-dir']));
const dir = path.join(comum, 'visual-novo');
const arq = path.join(dir, 'estado.json');
const HORA = 36e5;
const TRAVA_VALE = 1.5 * HORA;    // sem batida há 1h30 = a execução morreu
const RESERVA_VALE = 24 * HORA;
const RECENTE = 72 * HORA;        // trabalho parado há mais de 3 dias não segura a tela

const ler = () => { try { return JSON.parse(fs.readFileSync(arq, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; return { ligado: false, trava: null, reservas: {} }; } };
const gravar = s => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(arq + '.tmp', JSON.stringify(s, null, 2)); fs.renameSync(arq + '.tmp', arq); };
const norm = f => f.replace(/\\/g, '/').replace(/^\.\//, '');

function ocupadas(arquivos, s, agora) {
  const alvo = new Set(arquivos.map(norm));
  const achados = [];
  for (const [quem, r] of Object.entries(s.reservas)) {
    if (agora - r.em > RESERVA_VALE) continue;
    for (const f of r.arquivos) if (alvo.has(f)) achados.push(`${f}: reservado por ${quem}`);
  }
  const minha = norm(path.resolve(git(['rev-parse', '--show-toplevel'])));
  const pastas = git(['worktree', 'list', '--porcelain']).split('\n').filter(l => l.startsWith('worktree ')).map(l => l.slice(9));
  for (const pasta of pastas) {
    if (norm(path.resolve(pasta)) === minha || !fs.existsSync(pasta)) continue;
    // sem commit
    for (const l of git(['status', '--porcelain', '--untracked-files=all'], pasta).split('\n').filter(Boolean)) {
      const f = norm(l.slice(l.indexOf(' ') === 0 ? 3 : 2).trim().split(' -> ').pop());
      const cheio = path.join(pasta, f);
      if (alvo.has(f) && fs.existsSync(cheio) && agora - fs.statSync(cheio).mtimeMs < RECENTE) achados.push(`${f}: sem commit em ${pasta}`);
    }
    // commitado e ainda não publicado
    for (const f of git(['log', '--since=3.days', '--name-only', '--pretty=format:', 'origin/main..HEAD'], pasta).split('\n').filter(Boolean)) {
      if (alvo.has(norm(f))) achados.push(`${f}: commit não publicado em ${pasta}`);
    }
  }
  return [...new Set(achados)];
}

const [cmd, quem, ...resto] = process.argv.slice(2);
const s = ler();
const agora = Date.now();
const travaViva = s.trava && agora - s.trava.batida < TRAVA_VALE;
const sai = (codigo, texto) => { console.log(texto); process.exit(codigo); };

switch (cmd) {
  case 'status':
    sai(0, JSON.stringify({ ligado: s.ligado, rodando: travaViva ? s.trava : null, reservas: s.reservas }, null, 2));
  case 'ligar': s.ligado = true; gravar(s); sai(0, 'LIGADO');
  case 'pausar': s.ligado = false; gravar(s); sai(0, travaViva ? `PAUSADO (a execução "${s.trava.quem}" para no próximo ponto de parada)` : 'PAUSADO');
  case 'pegar':
    if (!quem) sai(1, 'falta o nome');
    if (!s.ligado) sai(4, 'PAUSADO: não começar');
    if (travaViva && s.trava.quem !== quem) sai(2, `já há uma execução rodando: ${s.trava.quem}`);
    s.trava = { quem, batida: agora }; gravar(s); sai(0, 'trava minha');
  case 'bater':
    if (!s.ligado) sai(4, 'PAUSADO: pare agora, sem publicar');
    if (!s.trava || s.trava.quem !== quem) sai(2, 'a trava não é sua: pare');
    s.trava.batida = agora; gravar(s); sai(0, 'ok');
  case 'soltar': if (s.trava && s.trava.quem === quem) s.trava = null; gravar(s); sai(0, 'solta');
  case 'reservar': s.reservas[quem] = { arquivos: resto.map(norm), em: agora }; gravar(s); sai(0, 'reservado');
  case 'liberar': delete s.reservas[quem]; gravar(s); sai(0, 'liberado');
  case 'ocupadas': {
    const lista = ocupadas([quem, ...resto].filter(Boolean), s, agora);
    sai(lista.length ? 3 : 0, lista.length ? lista.join('\n') : 'livre');
  }
  default: sai(1, 'comandos: status, ligar, pausar, pegar, bater, soltar, reservar, liberar, ocupadas');
}
