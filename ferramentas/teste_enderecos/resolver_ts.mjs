// Deixa o Node ler os módulos .ts do projeto que se importam SEM a extensão (`from './ContratosAtas'`), como o Vite e o TypeScript aceitam e o Node não (L3a, 30/11/2026).
// Só serve aos testes das regras puras: o teste chama `register('./resolver_ts.mjs', import.meta.url)` antes de importar o módulo.
// A cópia com defeito plantado mora FORA de src/ (saida/copias_contratos/, para nunca tocar o código de verdade): os vizinhos dela, para o que o módulo importa, são os arquivos de src/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = fileURLToPath(new URL('../../src/', import.meta.url));

export async function resolve(specifier, context, nextResolve) {
  const relativo = specifier.startsWith('./') || specifier.startsWith('../');
  if (relativo && !path.extname(specifier) && context.parentURL && context.parentURL.startsWith('file:')) {
    const pai = fileURLToPath(context.parentURL);
    const dir = path.dirname(pai);
    const ehCopia = pai.replace(/\\/g, '/').includes('/saida/copias_contratos/');
    for (const base of ehCopia ? [SRC, dir] : [dir]) {
      for (const ext of ['.ts', '.tsx']) {
        const candidato = path.resolve(base, specifier + ext);
        if (fs.existsSync(candidato)) return nextResolve(pathToFileURL(candidato).href, context);
      }
    }
  }
  return nextResolve(specifier, context);
}
