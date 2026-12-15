# Plano — Blindar o fluxo de desenvolvimento (trava no push, tipos do banco num comando só, RLS auditado)

> Pedido do usuário em 15/12/2026, a partir da auditoria dos arquivos de configuração feita no mesmo dia. **Etapas 1, 2 e 3 executadas em 15/12/2026**; o push que as publica é o primeiro a passar pelo hook novo. **Pendências no fim (seção 7):** o teste, pelo usuário, de um pedido sem cotação na tela e decidir quando apagar as 28 cópias de segurança que restam (as 7 tabelas antigas vazias e as 14 cópias com mais de 30 dias foram apagadas em 15/12/2026, com o OK do usuário; a `sac_os_sequence` fica por ser o contador das OS).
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

## 7. Pendências e resultado das 8 tabelas e das 42 cópias (15/12/2026)

### 7.1 As 8 tabelas antigas sem política (contagem ao vivo)

| Tabela | Linhas | O que se fez |
|---|---:|---|
| `chicotes_fabricacao`, `expedicao_envios`, `kpis_setores`, `pcp_pedidos_chicotes`, `serralheria_demandas`, `serralheria_trabalhos` | 0 cada | **Apagadas em 15/12/2026** (`tabelas_antigas_vazias_20261215.sql`, com a reversão `_reverter.sql` ao lado, que recria a estrutura exata) |
| `kiting_checklist` | 0 | **Apagada em 15/12/2026, às 11h19** (`tabela_kiting_checklist_vazia_20261215.sql`, reversão ao lado). Tinha chave estrangeira para `oples`, o que pede um bloqueio exclusivo curto na tabela mais usada: a pedido do usuário foi aplicada em horário de uso, com o banco quieto (nenhuma transação aberta nem trava em `oples`) e o script desistindo sozinho em 3 s se `oples` estivesse ocupada. O conector do Supabase falhou mais de dez vezes antes, em duas quedas de alguns minutos cada (a CLI também não respondeu): nessas tentativas nada foi alterado, conferido duas vezes por leitura da tabela com a conta de teste. Depois: 291 tabelas, todas com RLS, `renomear_opl` com 25 referências válidas e `op_excluir_conferir` funcionando |
| `sac_os_sequence` | **1** | **Não é lixo, ficou:** é o contador de numeração das OS do SAC (ano 2026, último número 76), usado pela função `proximo_numero_os()`. Passou para a lista das "esperadas, só o servidor" |

**Não era só apagar:** a `renomear_opl` percorre uma lista fixa de tabelas com um `execute` em cada uma (tabela que não existe derrubaria o renomear de TODA OP), a `op_excluir_conferir` consultava a `pcp_pedidos_chicotes` com SQL fixo (a conferência de exclusão de QUALQUER OP daria erro), havia 11 linhas no registro `pessoa_colunas` (que faz o renome de usuário acompanhar as colunas de pessoa), 5 funções de gatilho `pessoa_trg_*` e o Painel de dados do Admin (`AdminPainelDados.tsx`) listava a `pcp_pedidos_chicotes`. Tudo foi tratado na mesma migração. **Ensaio antes (tudo desfeito):** 11 linhas de registro, `op_excluir_conferir` com resposta idêntica antes e depois, nenhuma referência órfã na `renomear_opl` (26 restantes). **Conferido depois, ao vivo:** 306 tabelas no `public` (eram 312), todas com RLS, 0 problemas, nenhuma linha órfã no registro, `op_excluir_conferir` funcionando. `npm run tipos-banco` e `npm run conferir` passaram (as fatias de `src/banco` não mudaram: nenhuma dessas tabelas estava em fatia). **O Painel de dados do Admin já não lista "Chicotes — Pedidos"** (publicado em 15/12/2026, commit `21ef9c77`).

### 7.2 As 42 cópias de segurança (inventário de 15/12/2026; 14 apagadas no mesmo dia, 28 ficam)

| Assunto (pelo nome) | Tabelas | Linhas | Tamanho | Idade (dias) |
|---|---:|---:|---:|---:|
| Unificação de nomes de usuário (11/11, 24/11 e 08/12) | 8 | 32.968 | 27,7 MB | 7 a 34 |
| "Ver valores no banco" (V2 a V4d, 24 a 26/11): OPs, pedidos de compra, fretes, faturamento e custos dos itens | 13 | 6.653 | 0,9 MB | 19 a 21 |
| Estruturas XRE (05, 06 e 23/11) | 8 | 113 | 0,2 MB | 22 a 40 |
| Correções de 30/10 a 04/11 (OPs e logs apagados, chicotes, reservas de estoque, telefones) | 5 | 123 | 0,1 MB | 41 a 46 |
| Calendário e regras (12/11) | 2 | 23 | 0,03 MB | 33 |
| Demandas dos setores (24/11) | 2 | 50 | 0,03 MB | 21 |
| PV do card do CRM (08/12) | 1 | 59 | 0,03 MB | 7 |
| OP só serviço de terceiro (25/11) | 1 | 35 | 0,03 MB | 20 |
| Medição do Almoxarifado (14/12) | 1 | 334 | 0,09 MB | 1 |
| Financeiro P4 (11/12) | 1 | 5 | 0,08 MB | 4 |
| **Total** | **42** | **40.363** | **29,2 MB** | |

**Apagadas em 15/12/2026, com o OK do usuário (as 14 com mais de 30 dias: 5.613 linhas, 17,6 MB; `supabase/sql/copias_de_seguranca_antigas_20261215.sql`, SEM reversão, porque o dado só existia nelas):** `unificacao_nomes_20261111_antes` (5.315 linhas, 17,4 MB) e `unificacao_nomes_20261111_contagem`; `oples_xre_antes_20261105`, `oples_xre_antes_20261106`, `op_configuracao_respostas_xre_antes_20261105`, `veiculo_item_materiais_xre_antes_20261106` e `veiculo_regra_materiais_xre_antes_20261106`; `logs_movimentacao_opl_apagados_20261030`, `oples_apagadas_20261030`, `chicotes_demandas_backup_20261103`, `estoque_reservas_backup_20261103` e `telefones_antes_formatacao_20261104`; `abas_antes_calendario_20261112` e `regras_114_antes_20261112`. **Conferido antes de apagar, ao vivo: cada uma tinha exatamente as linhas do inventário e nenhuma era citada por função, visão, rotina agendada, gatilho, política, chave estrangeira, código do sistema nem script de reversão; a migração abortaria se qualquer uma mudasse.** Depois: 292 tabelas no `public` (eram 306; 291 depois de apagar também a `kiting_checklist`), todas com RLS, 0 problemas e nenhuma a revisar. A data é a do nome da tabela (ou, nas 3 sem data, a do primeiro script no git: `almox_medicao_passado_antes` 14/12, `financeiro_p4_funcoes_antes` 11/12, `oples_valores_antes_v2d` 24/11).

**Ficam as 28 restantes (nenhuma com mais de 30 dias: a mais antiga é de 23/11, e as de 23/11 completam 30 dias em 23/12/2026).** Entre elas, as 6 cópias que um script de reversão usa (`crm_pv_preenchido_20261208`, `financeiro_p4_funcoes_antes`, `oples_antes_so_terceiro_20261125`, `unificacao_nomes_20261208_antes`, `unificacao_nomes_20261208_rh_antes` e `unificacao_nomes_20261208_rh_pares`): são recentes e a reversão da mudança correspondente depende delas. **Duas cópias estão vazias** (`pcp_aprovacoes_fretes_antes_v4_20261125` e `pcp_aprovacoes_fretes_antes_v4d_20261126`, cópias de uma tabela que já estava vazia): podem sair a qualquer hora, mas ficam para o OK do usuário.

### 7.3 Pendências do usuário
1. ~~O OK para apagar as 14 cópias com mais de 30 dias~~ **Feito em 15/12/2026.** As 28 que restam só passam de 30 dias a partir de 23/12/2026; quando o usuário quiser, repete-se o inventário.
2. ~~Rodar o script da `kiting_checklist`~~ **Feito em 15/12/2026, às 11h19** (ver 7.1).
3. **A conferência de um pedido sem cotação** no Compras ou na Logística (a correção já está no ar desde 15/12/2026; item 6.5).
4. **Commit e publicação desta última baixa** (o plano, o CLAUDE.md e a skill `saude-banco`): **ainda não commitada**. As 14 cópias e o Painel de dados do Admin já foram publicados (`d3e635b3` e `21ef9c77`).
