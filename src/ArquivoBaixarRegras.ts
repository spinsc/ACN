// Regras puras do "Baixar" e do "Baixar todos" (08/12/2026, pedido do Matheus). Sem imports: testável com `node`.

const EXTENSAO = /\.[A-Za-z][A-Za-z0-9]{1,4}$/;   // ".5" de "Orçamento 1.5" não é extensão

/** O nome que o arquivo guardado tem no caminho (ou no endereço), sem o carimbo de data ou o código que o sistema põe na frente. */
export function nomeNoCaminho(valor: unknown): string {
  let fim = String(valor ?? '').split('?')[0].split('#')[0].replace(/^privado:/, '').split('/').pop() || '';
  try { fim = decodeURIComponent(fim); } catch { /* endereço torto: fica como veio */ }
  return fim.replace(/^(\d{10,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})[-_]+/i, '');
}

/** O nome com que o arquivo cai no computador: o que a tela mostra, sem caracteres que o Windows recusa e sempre com a extensão. */
export function nomeParaBaixar(nome: unknown, valor: unknown): string {
  const doCaminho = nomeNoCaminho(valor);
  // eslint-disable-next-line no-control-regex
  let n = String(nome ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim().replace(/\.+$/, '');
  if (!n) n = doCaminho || 'arquivo';
  const extensao = doCaminho.match(EXTENSAO)?.[0] || '';
  if (!EXTENSAO.test(n) && extensao) n += extensao;
  return n;
}

/** No ZIP dois arquivos não podem ter o mesmo nome: o segundo vira "nome (2).pdf". */
export function semNomesRepetidos(nomes: string[]): string[] {
  const usados = new Set<string>();
  return nomes.map(nome => {
    const extensao = nome.match(EXTENSAO)?.[0] || '';
    const base = nome.slice(0, nome.length - extensao.length);
    let n = nome;
    for (let i = 2; usados.has(n.toLowerCase()); i++) n = `${base} (${i})${extensao}`;
    usados.add(n.toLowerCase());
    return n;
  });
}

export function nomeDoZip(nome: unknown): string {
  // eslint-disable-next-line no-control-regex
  const n = String(nome ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim().slice(0, 80).trim();
  return `${n || 'arquivos'}.zip`;
}
