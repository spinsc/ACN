# Plano — Blindar o fluxo de desenvolvimento (trava no push, tipos do banco num comando só, RLS auditado)

> Pedido do usuário em 15/12/2026, a partir da auditoria dos arquivos de configuração feita no mesmo dia. **Rodada 1 (15/12/2026): Etapas 1 e 2 construídas, nada commitado nem publicado** (o usuário revisa o `git status`, inclusive os `.sql` soltos, antes). **A Etapa 3 NÃO foi executada:** está desenhada aqui e só roda com o OK dele.
> Regra que atravessa o plano: a trava física **complementa** o CI, não o substitui. O CI (`deploy.yml` e `verificacao.yml`) continua como está.

## 1. Onde estávamos (auditoria de 15/12/2026)

- **Não havia nenhum hook local.** `.git/hooks` só tinha arquivos `.sample`, sem husky, `core.hooksPath` vazio, nenhum `hooks` em `.claude/` nem nas configurações do usuário.
- **O CI só barra a PUBLICAÇÃO, não o push.** O `deploy.yml` roda `npm run conferir` e `vite build` antes de publicar; o `verificacao.yml` (tsc, oxlint, regras, gitleaks) roda em paralelo e não segura nada. A `main` não tem proteção de branch e o repositório é público. Prova: o commit `95d4cbc8` (15/12/2026, 01:42) entrou na `main`, falhou no `conferir` ("a dívida de tipo subiu") e derrubou o deploy; o `bfab67b4` o corrigiu depois.
- **A Regra 1 do CLAUDE.md mandava rodar só `npx vite build`**, que **não checa tipos**; quem checa é o `npm run conferir` (tsc estrito + orçamentos de erros, de `any` e de `Livre`). O comando que mais falha no CI não estava entre as regras que não se quebram.
- **Os tipos do banco dependiam de um passo manual:** o `gerar_tipos_banco.cjs` lê `ferramentas/tipagem/banco.completo.ts` (fora do git), que alguém tinha de gerar à mão. A cópia local era de 01/12/2026, anterior às migrações do Almoxarifado de 14/12.
- **Porta do servidor de desenvolvimento:** o `.claude/launch.json` e a maioria das ferramentas usam 5173 (a porta padrão do Vite); o CLAUDE.md dizia 5199, que só a bateria `ferramentas/teste_enderecos` usa, subindo o próprio servidor com `--port 5199 --strictPort`.
- **O `ensure_rls`** (o gatilho que liga o RLS em tabela nova) é citado no CLAUDE.md mas **não está em nenhum SQL do repositório**; e 31 scripts de `supabase/sql/` estão fora do git.

## 2. Etapa 1 — Trava física no push e a Regra 1

- [x] 1.1 Pasta `.githooks/` na raiz com o arquivo `pre-push` (com `chmod +x`).
- [x] 1.2 O hook roda **`npm run conferir && npx vite build`** e, se algum falhar, **aborta o push** com uma mensagem que diz o que fazer (corrigir o erro de tipo ou de build, rodar de novo os dois comandos, commitar a correção, repetir o push; nunca `--no-verify`). Só apagar uma ref remota (nada a publicar) não dispara a conferência.
- [x] 1.3 `.gitattributes`: `.githooks/* text eol=lf`. **Sem isso o `core.autocrlf=true` desta máquina converteria o script para CRLF no checkout e o shell o recusaria (`\r`).**
- [x] 1.4 `git config core.hooksPath .githooks` nesta pasta (vale também para as cópias de trabalho `.claude/worktrees/*`: o caminho é relativo à raiz de cada uma).
- [x] 1.5 `"prepare": "git config core.hooksPath .githooks"` no `package.json`, para o `npm install` ligar a trava em qualquer máquina e em qualquer cópia de trabalho.
- [ ] 1.6 Testar o hook: (a) com um `npm` de mentira que falha (a mensagem aparece e o código de saída é 1), (b) com o comando real, na árvore atual (tem de passar). **Feito: (a). O (b) falhou nesta máquina por causa dos rascunhos locais (item 6.1); o build passou.**
- [x] 1.7 CLAUDE.md: Regra 1 exigindo **`npm run conferir && npx vite build`** antes de commit **e** push (e dizendo que existe a trava), porta alinhada em **5173** (a 5199 fica explicada como a da bateria de endereços) e este plano na lista de "Em andamento".

**Limites assumidos:** o git sempre deixa pular o hook com `--no-verify` (por isso a regra escrita continua); o hook adiciona ~2 a 3 minutos a cada push; **o bit de execução só entra no repositório quando o arquivo for adicionado com `git add --chmod=+x .githooks/pre-push`** (nesta máquina `core.fileMode` é `false`).

## 3. Etapa 2 — Tipos do banco com um comando só

- [x] 2.1 Ler o `package.json` e o `gerar_tipos_banco.cjs` (feito na auditoria: o gerador já espera o texto do `supabase gen types` em `ferramentas/tipagem/banco.completo.ts`).
- [x] 2.2 Script **`npm run tipos-banco`** = baixar o esquema pela Supabase CLI e, em seguida, `node ferramentas/tipagem/gerar_tipos_banco.cjs`. A parte de baixar mora em `ferramentas/tipagem/baixar_tipos_banco.cjs` (e não num `>` do shell): **o arquivo só é trocado se a CLI respondeu bem**; com `>` uma falha (CLI sem login, sem rede) deixaria o `banco.completo.ts` vazio. O project-id sai do endereço que o sistema já usa (`src/supabaseClient.ts`), sem repetir o número em outro lugar; a versão da CLI fica fixada no script.
- [ ] 2.3 Rodar `npm run tipos-banco` e atualizar os tipos com as migrações recentes (Almoxarifado, 14/12/2026). **Bloqueado: a CLI não tem sessão (item 6.2); o `banco.completo.ts` de 01/12 ficou intacto.**
- [ ] 2.4 `npm run conferir` passa sem erros depois dos tipos novos. **Bloqueado pelos rascunhos locais (6.1) e pelos tipos ainda antigos (6.2); só o `vite build` e o `orcamento_livre` passam.**
- [x] 2.5 CLAUDE.md: regra obrigatória "toda alteração no banco pelo MCP exige rodar `npm run tipos-banco` logo em seguida".

**Pré-requisito do usuário:** a Supabase CLI precisa de uma sessão (`npx supabase@3.6.0 login`, ou a variável `SUPABASE_ACCESS_TOKEN` na conta dele). **O token nunca vai para o chat nem para o repositório.**

## 4. Etapa 3 — Auditoria ao vivo do banco e o `ensure_rls` (não executada)

- [ ] 3.1 Consultar no banco ao vivo (MCP do Supabase, só leitura) a definição da função e do gatilho `ensure_rls` e guardá-la em `supabase/sql/00_ensure_rls.sql`.
- [ ] 3.2 Consultar se há tabela do schema `public` sem RLS ligado (`rowsecurity = false`) ou sem nenhuma política, e reportar o resultado ao usuário.
- [ ] 3.3 Acrescentar essa verificação (RLS e políticas) e a conferência de scripts `.sql` não versionados à skill `.claude/skills/saude-banco`.

## 5. Decisões minhas, a confirmar

1. **O gatilho de pre-push roda a conferência completa mesmo em push só de documentação** (como pedido: "obrigatoriamente"). Se incomodar, dá para pular quando nada além de `.md` mudou.
2. **A versão da Supabase CLI fica fixada** (`3.6.0`) para o formato dos tipos não mudar sozinho (o formato do gerador do Supabase já mudou uma vez e quebrou o `gerar_tipos_banco.cjs`). Revisar de vez em quando.
3. **A porta oficial do servidor de desenvolvimento passa a ser 5173** (a do `launch.json`).

## 6. O que a execução achou (15/12/2026)

1. **A trava barra todo push desta máquina enquanto os rascunhos `src/__*.tsx` existirem.** São 6 arquivos seus (`__HorasExtrasA0`, `__HorasExtrasA1`, `__MarkupA0`, `__MarkupA1`, `__MarkupCenas`, `__preview`, de 09/11 e 26/11), escondidos do git em `.git/info/exclude`: o CI nunca os vê, mas as conferências de `ferramentas/tipagem` leem a pasta `src` direto e os contam (diretiva `@ts-nocheck`, 175 `any` e 4 erros de tipo). Medido uma a uma: `conferir_nocheck`, `orcamento_erros` e `orcamento_any` falham **só** por eles; `orcamento_livre` e o `vite build` (1 min 14 s) passam. Saídas, a decidir: **(a)** tirar os rascunhos de `src/` (por exemplo para uma pasta `rascunhos/` fora dele); **(b)** fazer as conferências olharem só o que o git enxerga (`git ls-files --cached --others --exclude-standard`), o que também deixa o `npm run conferir` local igual ao do CI. Nada foi mexido.
2. **A Supabase CLI não tem sessão nesta máquina** (nem `SUPABASE_ACCESS_TOKEN`). O `npm run tipos-banco` parou no primeiro passo, e o `banco.completo.ts` de 01/12 ficou intacto (era a razão do script de baixar). Falta o usuário rodar `npx supabase@3.6.0 login` uma vez e repetir `npm run tipos-banco`. **O caminho alternativo, o gerador de tipos do MCP, não foi usado:** o CLAUDE.md registra que o formato dele já mudou e o `gerar_tipos_banco.cjs` não o lê.
3. A CLI 3.6.0 avisa que `--project-id` sai na v4 (o novo é `--remote=<projeto>`). Fica como está enquanto a versão estiver fixada em 3.6.0.
4. **O hook confere a ÁRVORE DE TRABALHO, não o commit que está sendo enviado:** arquivo modificado sem commit ou não rastreado entra na conta (foi assim que o item 1 apareceu). Conferir só o que vai subir exigiria rodar numa cópia limpa do commit (com `node_modules` ligado); não foi construído.
