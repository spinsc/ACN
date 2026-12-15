# Plano — Blindar o fluxo de desenvolvimento (trava no push, tipos do banco num comando só, RLS auditado)

> Pedido do usuário em 15/12/2026, a partir da auditoria dos arquivos de configuração feita no mesmo dia. **Etapas 1, 2 e 3 executadas em 15/12/2026**; o push que as publica é o primeiro a passar pelo hook novo. **Pendências do usuário no fim (seção 7):** decidir o destino de 8 tabelas antigas sem política e o prazo das 42 cópias de segurança.
> Regra que atravessa o plano: a trava física **complementa** o CI, não o substitui. O CI (`deploy.yml` e `verificacao.yml`) continua como está.

## 1. Onde estávamos (auditoria de 15/12/2026)

- **Não havia nenhum hook local.** `.git/hooks` só tinha arquivos `.sample`, sem husky, `core.hooksPath` vazio, nenhum `hooks` em `.claude/` nem nas configurações do usuário.
- **O CI só barra a PUBLICAÇÃO, não o push.** O `deploy.yml` roda `npm run conferir` e `vite build` antes de publicar; o `verificacao.yml` (tsc, oxlint, regras, gitleaks) roda em paralelo e não segura nada. A `main` não tem proteção de branch e o repositório é público. Prova: o commit `95d4cbc8` (15/12/2026, 01:42) entrou na `main`, falhou no `conferir` ("a dívida de tipo subiu") e derrubou o deploy; o `bfab67b4` o corrigiu depois.
- **A Regra 1 do CLAUDE.md mandava rodar só `npx vite build`**, que **não checa tipos**; quem checa é o `npm run conferir` (tsc estrito + orçamentos de erros, de `any` e de `Livre`). O comando que mais falha no CI não estava entre as regras que não se quebram.
- **Os tipos do banco dependiam de um passo manual:** o `gerar_tipos_banco.cjs` lê `ferramentas/tipagem/banco.completo.ts` (fora do git), que alguém tinha de gerar à mão. A cópia local era de 01/12/2026, anterior às migrações do Almoxarifado de 14/12.
- **Porta do servidor de desenvolvimento:** o `.claude/launch.json` e a maioria das ferramentas usam 5173 (a porta padrão do Vite); o CLAUDE.md dizia 5199, que só a bateria `ferramentas/teste_enderecos` usa, subindo o próprio servidor com `--port 5199 --strictPort`.
- **O `ensure_rls`** (o gatilho que liga o RLS em tabela nova) era citado no CLAUDE.md mas **não estava em nenhum SQL do repositório**; e 31 scripts de `supabase/sql/` estavam fora do git.

## 2. Etapa 1 — Trava física no push e a Regra 1

- [x] 1.1 Pasta `.githooks/` na raiz com o arquivo `pre-push` (com `chmod +x`; no repositório entra com o modo 100755, por `git add --chmod=+x`, porque nesta máquina `core.fileMode` é `false`).
- [x] 1.2 O hook roda **`npm run conferir && npx vite build`** e, se algum falhar, **aborta o push** com uma mensagem que diz o que fazer (corrigir o erro de tipo ou de build, rodar de novo os dois comandos, commitar a correção, repetir o push; nunca `--no-verify`). Só apagar uma ref remota (nada a publicar) não dispara a conferência.
- [x] 1.3 `.gitattributes`: `.githooks/* text eol=lf`. **Sem isso o `core.autocrlf=true` desta máquina converteria o script para CRLF no checkout e o shell o recusaria (`\r`).**
- [x] 1.4 `git config core.hooksPath .githooks` nesta pasta (vale também para as cópias de trabalho `.claude/worktrees/*`: o caminho é relativo à raiz de cada uma).
- [x] 1.5 `"prepare": "git config core.hooksPath .githooks"` no `package.json`, para o `npm install` ligar a trava em qualquer máquina e em qualquer cópia de trabalho.
- [x] 1.6 Testar o hook: **(a)** com um `npm` de mentira que falha: a mensagem aparece e o código de saída é 1 (também: exclusão de ref e entrada vazia passam direto); **(b)** com o comando real, na árvore de trabalho: `conferir` e `vite build` verdes (build em 1 min 28 s), código de saída 0. A primeira tentativa do (b) falhou, e o motivo (rascunhos locais) virou o item 1.8.
- [x] 1.7 CLAUDE.md: Regra 1 exigindo **`npm run conferir && npx vite build`** antes de commit **e** push (e dizendo que existe a trava), porta alinhada em **5173** (a 5199 fica explicada como a da bateria de endereços) e este plano na lista de "Em andamento".
- [x] 1.8 **As quatro travas de `ferramentas/tipagem` (`conferir_nocheck`, `orcamento_erros`, `orcamento_any`, `orcamento_livre`) conferem só os arquivos de `src/` que o git enxerga** (`ferramentas/tipagem/escopo_git.cjs`: rastreados + novos não ignorados): os 6 rascunhos `src/__*.tsx`, escondidos em `.git/info/exclude`, deixaram de derrubar o `npm run conferir` local, que passa a ter o mesmo escopo do CI. A trava diz, uma vez, quais arquivos ficaram de fora. **Provado com defeitos plantados em arquivo novo e não ignorado** (`@ts-nocheck`, `any` e parâmetro sem tipo): as três travas os pegam; sem git, o escopo volta a olhar tudo, com um aviso.
- [x] 1.9 `supabase/.temp/` (cache da Supabase CLI: endereço do projeto e versões) entra no `.gitignore`.

**Limites assumidos:** o git sempre deixa pular o hook com `--no-verify` (por isso a regra escrita continua); o hook adiciona ~3 minutos a cada push.

## 3. Etapa 2 — Tipos do banco com um comando só

- [x] 2.1 Ler o `package.json` e o `gerar_tipos_banco.cjs` (o gerador já esperava o texto do `supabase gen types` em `ferramentas/tipagem/banco.completo.ts`).
- [x] 2.2 Script **`npm run tipos-banco`** = baixar o esquema pela Supabase CLI e, em seguida, `node ferramentas/tipagem/gerar_tipos_banco.cjs`. A parte de baixar mora em `ferramentas/tipagem/baixar_tipos_banco.cjs` (e não num `>` do shell): **o arquivo só é trocado se a CLI respondeu bem**; com `>` uma falha (CLI sem login, sem rede) deixaria o `banco.completo.ts` vazio (provado na primeira execução, sem sessão: o arquivo de 01/12 ficou intacto). O project-id sai do endereço que o sistema já usa (`src/supabaseClient.ts`), sem repetir o número em outro lugar; a versão da CLI fica fixada no script.
- [x] 2.3 Rodar `npm run tipos-banco` e atualizar os tipos com as migrações recentes. **Rodado em 15/12/2026 (depois de o usuário entrar na CLI): 701 KB de esquema e as 28 fatias `src/banco/tipos.<fatia>.ts` regeradas** (os 29 arquivos da pasta são as 28 fatias mais o `index.ts`, que não é gerado). Todas mudaram, porque a CLI escreve as colunas em outra ordem; olhando o conteúdo e não a ordem, entraram ~1.800 linhas novas (colunas e tabelas das migrações das últimas semanas, como `local_estoque`) e saíram ~170 (as da mudança de formato).
- [x] 2.4 `npm run conferir && npx vite build` passam depois dos tipos novos (conferir com 0 erro de tipo, 0 `any`, `Livre` abaixo do orçamento; build em 1 min 6 s).
- [x] 2.5 CLAUDE.md: regra obrigatória (a 8) "toda alteração de esquema do banco pelo MCP exige rodar `npm run tipos-banco` logo em seguida, e depois `npm run conferir`", e o trecho de "Banco" que mandava gerar os tipos pelo MCP passou a mandar o `npm run tipos-banco`.
- [x] 2.6 **O gerador aceita `NonNullable<Json>`:** a CLI 3.6 escreve a coluna jsonb NOT NULL assim (a ferramenta antiga escrevia `Json`); sem aceitar essa forma metade das colunas jsonb deixava de virar `any` (a opção `jsonComoAny` das fatias) e o `conferir` falhava.
- [x] 2.7 **Três chamadas de função do banco apontadas pelos tipos novos:** duas só de tipo (cast, o que vai ao banco não muda): `op_valores_faturamento_gravar` (carimbo) e `op_saida_conjunta_criar` (observação). **A terceira, `compras_notas_candidatas`, era um defeito de verdade e saiu em commit à parte (muda comportamento, ver 6.5).**

## 4. Etapa 3 — Auditoria ao vivo do banco e o `ensure_rls`

- [x] 3.1 **Definição lida no banco ao vivo (15/12/2026) e versionada em `supabase/sql/00_ensure_rls.sql`.** O gatilho de evento chama-se `ensure_rls` (`ddl_command_end`, ligado, tags `CREATE TABLE`, `CREATE TABLE AS` e `SELECT INTO`) e executa a função **`public.rls_auto_enable()`** (dona `postgres`, `SECURITY DEFINER`, só `postgres` e `service_role` executam). O arquivo é cópia para recriar o ambiente: **não precisa ser aplicado no banco de hoje**.
- [x] 3.2 **Auditoria de RLS e políticas** (tabelas do schema `public`, só leitura): **312 tabelas, 312 com RLS ligado, 0 sem RLS.** **257 têm pelo menos uma política e 55 têm RLS e nenhuma política** (nenhuma chave do sistema as lê ou grava; só o dono do banco e a chave de serviço). Das 55: **42 são cópias de segurança** de correções em massa (nomes com `_antes`, `_backup`, `_apagadas`, data); **5 são de propósito, só do servidor** (`configuracoes_email_smtp`, `nfc_pin_tentativas`, `pessoa_colunas_lista`, `ponto_rotina_segredo`, `ver_como_sessoes`); e **8 são antigas, sem uso conhecido** (`chicotes_fabricacao`, `expedicao_envios`, `kiting_checklist`, `kpis_setores`, `pcp_pedidos_chicotes`, `sac_os_sequence`, `serralheria_demandas`, `serralheria_trabalhos`: o código do sistema não cita nenhuma, só o Painel de dados do Admin cita `pcp_pedidos_chicotes`).
- [x] 3.3 Skill `.claude/skills/saude-banco`: nova parte **C (segurança)**, com a checagem de RLS e políticas (`supabase/sql/checagem_rls_e_politicas.sql`, que classifica cada achado em problema, a revisar, esperado e cópia, e confere também se o gatilho `ensure_rls` existe, está ligado e tem as três tags; **testada ao vivo: 0 problemas, 8 a revisar, 5 esperadas, 42 cópias**) e a conferência dos scripts `.sql` fora do git (`git status` dos `.sql` mais a comparação das migrações aplicadas com `supabase/sql/`).

## 5. Decisões minhas, a confirmar

1. **O hook de pre-push roda a conferência completa mesmo em push só de documentação** (como pedido: "obrigatoriamente"). Se incomodar, dá para pular quando nada além de `.md` mudou.
2. **A versão da Supabase CLI fica fixada** (`3.6.0`) para o formato dos tipos não mudar sozinho (o formato do gerador do Supabase já mudou duas vezes: o da ferramenta do MCP e o `NonNullable<Json>` da CLI). Revisar de vez em quando.
3. **A porta oficial do servidor de desenvolvimento passa a ser 5173** (a do `launch.json`).
4. **`00_ensure_rls.sql` é cópia, não migração:** a numeração `00_` só o põe no começo da pasta. O `ensure_rls` só LIGA o RLS: a política de cada tabela nova continua sendo trabalho de quem a cria.

## 6. O que a execução achou (15/12/2026)

1. **(resolvido, item 1.8)** A trava barrava todo push desta máquina por causa de 6 rascunhos locais `src/__*.tsx` (diretiva `@ts-nocheck`, 175 `any` e 4 erros de tipo), escondidos em `.git/info/exclude`: o CI nunca os vê, mas as conferências liam a pasta `src` inteira.
2. **(resolvido)** A Supabase CLI não tinha sessão nesta máquina; o usuário entrou e o `npm run tipos-banco` rodou.
3. A CLI 3.6.0 avisa que `--project-id` sai na v4 (o novo é `--remote=<projeto>`). Fica como está enquanto a versão estiver fixada em 3.6.0.
4. **O hook confere a ÁRVORE DE TRABALHO, não o commit que está sendo enviado:** arquivo modificado sem commit ou não rastreado e não ignorado entra na conta. Conferir só o que vai subir exigiria rodar numa cópia limpa do commit (com `node_modules` ligado); não foi construído.
5. **Os tipos antigos escondiam um defeito:** `compras_notas_candidatas(p_pedido_id, p_cotacao_id)` **não tem valor padrão** em `p_cotacao_id` no banco (ela trata `NULL` como "pedido sem cotação"), mas os tipos antigos diziam `p_cotacao_id?: string`. O código, sem cotação, mandava só `p_pedido_id`, e o PostgREST responde "função não encontrada" a uma chamada sem o outro parâmetro: a janela das notas candidatas de um pedido sem cotação voltava com erro. Corrigido em commit à parte (a chave agora vai sempre, com `null`). **Não foi exercitado no navegador contra o banco real; vale uma olhada do usuário numa conferência de pedido sem cotação.**
6. **A CLI escreve as colunas em outra ordem e o gerador do MCP escrevia de outro jeito:** por isso as 28 fatias mudaram em bloco. O conteúdo (colunas, tabelas, funções) está certo; o que mudou de forma é só ordem e o `NonNullable<Json>`.

## 7. Pendências do usuário

1. **As 8 tabelas antigas sem política** (item 3.2): apagar (com cópia antes, regra 5 do CLAUDE.md), ou dar política se algum setor ainda as usa. Hoje estão inertes e protegidas.
2. **As 42 cópias de segurança:** são dado real parado (valores de OP, nomes, telefones, preços de frete). Estão protegidas (RLS sem política), mas convém decidir um prazo para apagá-las.
3. **Conferência de pedido sem cotação** no Compras/Logística (item 6.5), depois da publicação.
