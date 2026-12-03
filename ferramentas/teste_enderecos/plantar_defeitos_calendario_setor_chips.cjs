// Planta defeitos DE PROPÓSITO, um de cada vez, no filtro de setor do Calendário (12e109, 03/12/2026) e confere que o teste os pega.
// Cada defeito troca um trecho do código, roda o teste (só a primeira cena) e devolve o arquivo ao que era (mesmo se der erro no meio).
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node plantar_defeitos_calendario_setor_chips.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const RAIZ = path.join(__dirname, '..', '..');
const CAL = path.join(RAIZ, 'src', 'CalendarioTab.tsx');
const GUIA = path.join(RAIZ, 'src', 'Interface.tsx');

const DEFEITOS = [
  ['o Chips deixa de desenhar a marca', GUIA, '{it.marca}', '{null}'],
  ['a marca vai para DEPOIS do texto', GUIA, '{it.marca}\r\n          {it.icone && <Icone path={it.icone} size={15} />}\r\n          {it.rotulo}', '{it.icone && <Icone path={it.icone} size={15} />}\r\n          {it.rotulo}{it.marca}'],
  ['a marca ganha uma caixa em volta (o ponto deixa de ser o primeiro filho)', GUIA, '{it.marca}', '{it.marca ? <span>{it.marca}</span> : null}'],
  ['o grupo perde o nome "Setor"', CAL, 'rotulo="Setor"', 'rotulo="Setores"'],
  ['o grupo perde a classe acn-cal-setores', CAL, '<Chips className="acn-cal-setores"', '<Chips className="outra"'],
  ['o primeiro botão deixa de ser "Todos"', CAL, "{ id: 'todos', rotulo: 'Todos' }", "{ id: 'todos', rotulo: 'Tudo' }"],
  ['o ponto de "Todos" aparece também', CAL, "{ id: 'todos', rotulo: 'Todos' }", "{ id: 'todos', rotulo: 'Todos', marca: <i className=\"acn-cal-ponto\" /> }"],
  ['o ponto perde a família (cor) do setor', CAL, 'data-acn-familia={s.familia}', 'data-acn-familia="neutro"'],
  ['o ponto perde a classe', CAL, 'marca: <i className="acn-cal-ponto"', 'marca: <i className="acn-cal-pontinho"'],
  ['o botão ligado não segue o filtro (fica sempre em "todos")', CAL, 'ativo={setorFiltro}', "ativo={'todos'}"],
  ['clicar não muda o filtro', CAL, 'onChange={setSetorFiltro}', 'onChange={() => {}}'],
  ['clicar escolhe sempre o primeiro setor', CAL, 'onChange={setSetorFiltro}', "onChange={() => setSetorFiltro('geral')}"],
  ['falta um setor na lista (o SAC some)', CAL, "...SETORES.map(s =>", "...SETORES.filter(s => s.id !== 'sac').map(s =>"],
  ['a ordem dos setores se inverte', CAL, "...SETORES.map(s =>", "...[...SETORES].reverse().map(s =>"],
  ['volta um botão cru no Calendário', CAL, '<Chips className="acn-cal-setores"', '<button type="button">x</button><Chips className="acn-cal-setores"'],
  ['o Chips troca a classe "on" por "ativo"', GUIA, "className={ativo === it.id ? 'on' : ''} onClick={() => onChange(it.id)}>\r\n          {it.marca}", "className={ativo === it.id ? 'ativo' : ''} onClick={() => onChange(it.id)}>\r\n          {it.marca}"],
  ['o tipo do guia deixa de aceitar a marca', GUIA, 'marca?: React.ReactNode;', ''],
];

let pegos = 0, escaparam = [];
for (const [nome, arquivo, de, para] of DEFEITOS) {
  const original = fs.readFileSync(arquivo, 'utf8');
  // o arquivo pode ter fim de linha LF ou CRLF: tenta como escrito e, se não achar, com LF
  let alvo = de, troca = para;
  if (!original.includes(alvo)) { alvo = de.replace(/\r\n/g, '\n'); troca = para.replace(/\r\n/g, '\n'); }
  if (!original.includes(alvo)) { console.log('INVÁLIDO  ' + nome + '  (o trecho não existe: ajuste o plantador)'); escaparam.push(nome + ' [inválido]'); continue; }
  try {
    fs.writeFileSync(arquivo, original.replace(alvo, () => troca));
    const r = spawnSync('node', [path.join(__dirname, 'teste_calendario_setor_chips.cjs')], { env: { ...process.env, SO_UMA_CENA: '1' }, encoding: 'utf8', timeout: 240000 });
    const saida = (r.stdout || '') + (r.stderr || '');
    const falhou = r.status !== 0 || /FALHA/.test(saida);
    if (falhou) { pegos++; console.log('pego      ' + nome); } else { escaparam.push(nome); console.log('ESCAPOU   ' + nome); }
  } finally { fs.writeFileSync(arquivo, original); }
}
console.log(`\n${pegos} de ${DEFEITOS.length} pegos` + (escaparam.length ? '\nEscaparam: ' + escaparam.join(' | ') : ''));
process.exit(escaparam.length ? 1 : 0);
