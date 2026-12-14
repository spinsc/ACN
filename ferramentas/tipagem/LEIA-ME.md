# Ferramentas da tipagem (PLANOS CONCLUIDOS/PLANO_TIPAGEM.md, 27/11/2026)

> Desde a leva 16 (30/11/2026) o `tsconfig.app.json` já liga o `strict` completo, então o `typecheck` e o `tsconfig.estrito.json` fazem a mesma conta; o orçamento de erros segue como trava (vazio).

Tudo aqui é só do navegador/código: **nada toca o banco**. Rode da raiz do projeto.

| Comando | O que faz |
|---|---|
| `npm run conferir` | A trava das diretivas + o orçamento do `noImplicitAny` (o `tsc` estrito, que também faz o papel do `typecheck`). É o que o deploy roda antes do `vite build`. Rode antes de commitar, junto do build. |
| `node ferramentas/tipagem/conferir_nocheck.cjs` | Só a trava: os arquivos de `src/` com `// @ts-nocheck` têm de ser **exatamente** os de `nocheck.lista.txt`. Arquivo novo com a diretiva = falha; arquivo que saiu e continua na lista = falha. |
| `node ferramentas/tipagem/conferir_nocheck.cjs --gravar` | Regrava a lista com o estado atual. **Só depois de TIRAR a diretiva de arquivos**, nunca para aceitar um arquivo novo. |
| `node ferramentas/tipagem/listar_limpos.cjs saida.txt` | Diz quais arquivos da lista já passariam no `tsc` sem a diretiva (tira a diretiva de todos, roda o `tsc`, restaura tudo no fim). Rode com a árvore sem alterações em `src/` (demora ~40 s). `--rigor=noImplicitAny` ou `--rigor=strict` mede o rigor maior. |
| `node ferramentas/tipagem/orcamento_erros.cjs` | **Etapas 4 e 5.** Roda o `tsc` com `tsconfig.estrito.json` (`noImplicitAny` e `strictNullChecks`) e confere, arquivo por arquivo, TODO erro de tipo contra `orcamento_erros.json`: **só pode baixar; arquivo fora do orçamento tem zero** (arquivo novo nasce estrito). `--lista` mostra a dívida do menor para o maior; `--gravar` regrava o orçamento depois de baixar a dívida (recusa subir); `--saida x.txt` reaproveita a saída do `tsc` já guardada. Para ver a linha de cada erro: `npx tsc --noEmit -p tsconfig.estrito.json`. |\n| `node ferramentas/tipagem/orcamento_any.cjs` | **Trava do `any` explícito (leva 18, 30/11/2026), já dentro do `npm run conferir`.** Conta o `any` explícito de cada arquivo (fora de `src/banco/`) e confere contra `orcamento_any.json`: **só pode baixar; arquivo novo tem zero**. `any` de propósito leva `// any-ok: <motivo>` na mesma linha ou na de cima e não conta. `--lista` mostra os 40 arquivos com mais `any`; `--gravar` regrava o orçamento depois de baixar (recusa subir). |
| `node ferramentas/tipagem/orcamento_livre.cjs` | **Trava do tipo `Livre` (14/12/2026), também dentro do `npm run conferir`.** Conta o `Livre` de chave aberta de cada arquivo (fora de `src/banco/`) contra `orcamento_livre.json`: **só pode baixar; arquivo novo tem zero**. Aberto de propósito leva `// livre-ok: <motivo>`. Código que só mudou de arquivo: `--gravar --mudou-de-lugar` (só se o total não subiu). `--lista` mostra os 40 com mais; `--gravar` regrava depois de baixar. |
| `node ferramentas/tipagem/contar_any.cjs` | **Etapa 5 (relatório, não é trava).** Conta o `any` explícito pela árvore do TypeScript, por arquivo (`--todos`) ou por nome de variável (`--por-nome`), para escolher o que trocar por tipo de verdade primeiro. |\n| `node ferramentas/tipagem/gerar_tipos_banco.cjs` | **Etapa 3.** Reescreve `src/banco/tipos.<fatia>.ts` (as fatias do esquema do banco, uma por módulo) a partir de `ferramentas/tipagem/banco.completo.ts` (tipos completos do Supabase; **fora do git**) e de `fatias_do_banco.json`. Rode depois de migração que mexa em tabela ou função de uma fatia. O cliente tipado de cada fatia está em `src/banco/index.ts`. |
| `node ferramentas/tipagem/tirar_diretiva.cjs saida.txt` | Tira a diretiva dos arquivos da lista `saida.txt`, **prova que mais nada mudou em cada arquivo** e os tira de `nocheck.lista.txt`. Não faz commit. |

**Estado em 27/11/2026: a lista está vazia (etapa 2 concluída); a diretiva é proibida em `src/`.** Regras (decididas no plano): a lista **só encolhe**; arquivo novo nasce **sem** a diretiva; corrigir tipo é só anotar,
nunca mudar lógica; `any` explícito só com comentário dizendo o porquê.

Para tirar a diretiva de mais arquivos (etapa 2 em diante): conserte o arquivo até o `npm run typecheck` ficar verde **sem** a diretiva,
tire a linha à mão, rode `node ferramentas/tipagem/conferir_nocheck.cjs --gravar` e depois `npm run conferir`.
