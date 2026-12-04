// Acrescenta uma coluna (ou uma tabela inteira) aos tipos do banco de TODAS as fatias que têm a tabela (04/12/2026).
// Por quê: a ferramenta do Supabase passou a devolver os tipos num formato que o `gerar_tipos_banco.cjs` não lê; enquanto isso, coluna nova entra por aqui,
// no formato de sempre. Só mexe em `src/banco/tipos.*.ts`; não toca no banco.
//
// Da raiz do projeto:
//   node ferramentas/tipagem/acrescentar_coluna.cjs coluna <tabela> <coluna> "<tipo>"          ex.: coluna oples faturamento_empresa_servico "string | null"
//   node ferramentas/tipagem/acrescentar_coluna.cjs tabela <fatia> <tabela> <arquivo.json>      o JSON: { "colunas": { "id": { "tipo": "string", "opcionalNoInsert": true }, ... } }
// A coluna entra em Row (obrigatória) e em Insert e Update (opcionais). Rodar duas vezes não duplica.
const fs = require('fs');
const path = require('path');
const PASTA = 'src/banco';
const ler = (f) => { const s = fs.readFileSync(f, 'utf8'); return { crlf: s.includes('\r\n'), s: s.replace(/\r\n/g, '\n') }; };
const gravar = (f, s, crlf) => fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);

function blocoDaTabela(s, tabela) {
  const i0 = s.indexOf(`\n      ${tabela}: {\n        Row: {`);
  if (i0 < 0) return null;
  const i1 = s.indexOf('\n      }\n', i0);   // fecha a tabela (6 espaços)
  if (i1 < 0) throw new Error(`não achei o fim do bloco de ${tabela}`);
  return { i0: i0 + 1, i1: i1 + 9 };
}

function acrescentarColuna(tabela, coluna, tipo) {
  let mexidos = 0;
  for (const nome of fs.readdirSync(PASTA).filter(n => /^tipos\..+\.ts$/.test(n))) {
    const f = path.join(PASTA, nome); const { s, crlf } = ler(f);
    const b = blocoDaTabela(s, tabela); if (!b) continue;
    let bloco = s.slice(b.i0, b.i1);
    if (new RegExp(`\\n          ${coluna}\\??: `).test(bloco)) { console.log(`já tinha  ${nome}`); continue; }
    let n = 0;
    bloco = bloco.replace('        Row: {\n', () => { n++; return `        Row: {\n          ${coluna}: ${tipo}\n`; });
    bloco = bloco.replace('        Insert: {\n', () => { n++; return `        Insert: {\n          ${coluna}?: ${tipo}\n`; });
    bloco = bloco.replace('        Update: {\n', () => { n++; return `        Update: {\n          ${coluna}?: ${tipo}\n`; });
    if (n !== 3) throw new Error(`${nome}: esperava Row, Insert e Update em ${tabela} (achei ${n})`);
    gravar(f, s.slice(0, b.i0) + bloco + s.slice(b.i1), crlf); mexidos++;
    console.log(`acrescentei ${nome}`);
  }
  if (!mexidos) console.log(`nenhuma fatia mudou para ${tabela}.${coluna}`);
}

function acrescentarTabela(fatia, tabela, arquivoJson) {
  const def = JSON.parse(fs.readFileSync(arquivoJson, 'utf8'));
  const f = path.join(PASTA, `tipos.${fatia}.ts`); const { s, crlf } = ler(f);
  if (blocoDaTabela(s, tabela)) { console.log(`já tinha  ${tabela} em ${fatia}`); return; }
  const cols = Object.entries(def.colunas).sort(([a], [b]) => a.localeCompare(b));
  const linhas = (modo) => cols.map(([c, d]) => `          ${c}${modo === 'row' ? '' : (modo === 'update' || d.opcionalNoInsert || / \| null$/.test(d.tipo)) ? '?' : ''}: ${d.tipo}`).join('\n');
  const bloco = `      ${tabela}: {\n        Row: {\n${linhas('row')}\n        }\n        Insert: {\n${linhas('insert')}\n        }\n        Update: {\n${linhas('update')}\n        }\n        Relationships: []\n      }\n`;
  // entra antes da primeira tabela que vem depois dela na ordem alfabética (ou no fim de Tables)
  const iTables = s.indexOf('    Tables: {\n'); if (iTables < 0) throw new Error('não achei Tables');
  const iFim = s.indexOf('\n    }\n', iTables);
  const re = /\n      ([a-z0-9_]+): \{\n        Row: \{/g; re.lastIndex = iTables; let m, onde = iFim + 1;
  while ((m = re.exec(s)) && m.index < iFim) { if (m[1].localeCompare(tabela) > 0) { onde = m.index + 1; break; } }
  gravar(f, s.slice(0, onde) + bloco + s.slice(onde), crlf);
  console.log(`acrescentei a tabela ${tabela} em tipos.${fatia}.ts`);
}

const [modo, a, b, c] = process.argv.slice(2);
if (modo === 'coluna' && a && b && c) acrescentarColuna(a, b, c);
else if (modo === 'tabela' && a && b && c) acrescentarTabela(a, b, c);
else { console.log('uso: coluna <tabela> <coluna> "<tipo>"  |  tabela <fatia> <tabela> <arquivo.json>'); process.exitCode = 1; }
