# ESTADO ATUAL DO PROJETO — ACN Sinal Verde

> **Passagem de turno da última sessão. Atualizado em 15/12/2026.** Reescrito ao fim de cada sessão pela skill `encerrar-sessao`, sempre nestas 4 seções. É uma **foto da data acima**: se ela estiver velha, confira com `git log` e `git status`. Se este arquivo e o `CLAUDE.md` se contradisserem, **vale o `CLAUDE.md`**. O texto antigo (até 26/11/2026, com trechos hoje falsos) está arquivado em `PLANOS CONCLUIDOS/ESTADO_ATUAL_PROJETO_ate_20261126.md`.
> Antes de começar: `MAPA_SISTEMA.md` (onde está cada assunto) e `ARMADILHAS_E_SOLUCOES.md` (erros que já custaram tempo).

## 1. Concluído (com hash do commit)

Tudo publicado em 15/12/2026; o último deploy (`d42ef12f`) e a Verificação terminaram com sucesso (deploy em 37 s).

- **Blindagem do ambiente** (`PLANO_BLINDAGEM_AMBIENTE.md`):
  - `0efedf01` apaga a `kiting_checklist`, a última das 8 tabelas antigas sem política (banco: 291 tabelas, todas com RLS, 0 a revisar).
  - `d3e635b3` apaga 14 cópias de segurança com mais de 30 dias (restam 28).
  - `21ef9c77` apaga 6 tabelas antigas vazias e inventaria as 42 cópias (seção 7 do plano).
  - `0c57ed40` e `6ae90916`: `ensure_rls` versionado, checagem de RLS e políticas, skill `saude-banco` com a parte de segurança.
  - `5268a18f`: a leitura das notas candidatas manda sempre `p_cotacao_id` (muda comportamento; ver `ARMADILHAS_E_SOLUCOES.md`).
  - `46f5e0eb`: tipos do banco regerados pela Supabase CLI (28 fatias).
  - `315ebdbb`: trava de pre-push, regra 1 refeita, `conferir` no escopo do git.
  - `3615d71c`: versiona 31 scripts SQL de estrutura de veículo e importação do Focco, e a skill `fechar-repositorio`.
- **Almoxarifado** (`PLANO_ALMOXARIFADO.md`):
  - `6e58dc48` Onda 4, fatia 4a (itens 4.4, 4.3 e 4.2: checklist neutro, repetir a embalagem da unidade anterior, teclado numérico e atalho "/").
  - `c6b0eb97` e `b2dda575` item 2.3 (pedido de compra da falta com a OP, o prazo e a prioridade "OP parada"): **a Onda 2 está completa**.
  - `dc6fd143` e `5b502af3` itens 2.6 e 2.4; `1b03b3d0` e `a92ee2de` itens 2.1 e 2.2; `f55109ce` e `43f74148` item 2.5.
- **UX** `1ddb927d` (13b): as cores fixas do modo escuro viram token.
- **Arquitetura, memória e guardrails** (`PLANO_ARQUITETURA_MEMORIA_E_GUARDRAILS.md`): `d42ef12f`, **publicada em 15/12/2026** depois de um `pull --rebase` sem conflito sobre os 3 commits do Almoxarifado. Hook que barra comando destrutivo, Vitest com golden datasets dentro do `conferir`, `MAPA_SISTEMA.md`, `ARMADILHAS_E_SOLUCOES.md`, este arquivo reescrito, skills `encerrar-sessao` e `revisar-pr`, regra 9 e seção "Fluxo de trabalho" no `CLAUDE.md`.

## 2. Em aberto / Pendências

- **Arquitetura, memória e guardrails:** nada em aberto no código. Uma observação: o plano (`PLANO_ARQUITETURA_MEMORIA_E_GUARDRAILS.md`) tem as 19 caixas marcadas e fica na raiz; se o Matheus quiser, ele vai para `PLANOS CONCLUIDOS/` (o `CLAUDE.md` o lista em "Em andamento" e a linha também teria de mudar).
- **Blindagem, o que depende do Matheus:** testar na tela um pedido **sem cotação** no Compras ou na Logística (a correção já está no ar, não foi exercitada no banco real) e decidir quando apagar as 28 cópias de segurança que restam (as de 23/11 passam de 30 dias em 23/12/2026). Resolvido isso, o plano vai para `PLANOS CONCLUIDOS/`.
- **Licitações / Contratos e Atas:** `PLANO_LICITACOES_CONTRATOS.md` fica **só na raiz, sem versionar, de propósito** (nunca entra num commit). As perguntas 9 a 12 da gerente seguem sem resposta (segundo o `CLAUDE.md`).
- **Almoxarifado:** seguir o caminho crítico da seção 6 do `PLANO_ALMOXARIFADO.md`. A contagem do estoque no início de 2027 põe todos os itens no controle.
- **UX** (`PLANO_UX_FLUXO_TRABALHO.md`): continua pelo `/ux-fluxo`, de madrugada.
- **Bucket privado:** o `CLAUDE.md` lista as cópias `--fatia=b1` a `b4b` do `ferramentas/migrar_bucket/migrar_para_privado.cjs` como pendentes do usuário; **confirmar com o Matheus** se já rodaram.

## 3. Próximo passo exato (arquivo ou comando)

1. `git fetch origin` e `git status`: a árvore deve estar sem nada a publicar (só o `PLANO_LICITACOES_CONTRATOS.md`, sem versionar de propósito). Se `HEAD..origin/main` for maior que 0, alguém publicou depois: `git pull --rebase origin main` e conferir marcas de conflito (`grep -n '<<<<<<<' CLAUDE.md`).
2. Todo push futuro é **só com o OK explícito do Matheus** (regra 2); a trava `.githooks/pre-push` roda `npm run conferir && npx vite build` (o `conferir` inclui os testes do Vitest). Depois, `gh run list --branch main --limit 3` até o deploy e a Verificação fecharem.
3. **Pelo lado do Matheus (nenhum depende de código):** testar na tela um pedido sem cotação (ver a seção 2), responder às perguntas 9 a 12 da gerente de Licitações e confirmar se as cópias `--fatia=b1` a `b4b` do bucket já rodaram. O trabalho seguinte de código está no `PLANO_ALMOXARIFADO.md` (seção 6) ou, de madrugada, no `/ux-fluxo`.

## 4. Alertas de banco / deploy

- **Banco:** 291 tabelas em `public`, todas com RLS e nenhuma a revisar; 6 são "só do servidor" de propósito e 28 são cópias de segurança sem política. Nenhuma migração pendente.
- **Conector do Supabase instável em 15/12/2026** (mais de dez falhas em duas quedas de alguns minutos). Se um `apply_migration` falhar com "The connector's server returned an error", **o estado é desconhecido**: leia o banco (por exemplo, com a conta de teste `ZZTESTE` pelo sistema) antes de repetir. Todo script de migração do projeto é seguro de reaplicar.
- **Prazo: "Registrar como já pago" (Financeiro) deixa de valer em 31/12/2026** (`financeiro_pagos_fora_ate()`).
- **Deploy:** o CI roda `npm ci`, então o `package-lock.json` com o Vitest tem de ir **no mesmo commit** do `package.json`, senão o deploy falha.
- **Hook novo (em vigor desde o `d42ef12f`):** em toda sessão do projeto que tenha esse commit, todo `git push --force`, `git reset --hard`, `rm -rf` na raiz, em `src`, `supabase` ou `.git`, e `DROP TABLE` / `TRUNCATE` num cliente SQL do terminal passam a ser barrados em qualquer sessão do projeto. Ele só vê Bash e PowerShell: as migrações pelo conector do Supabase **não** passam por ele.
- **`npm run conferir` falhando com "FAIL" do Vitest** é regra de negócio quebrada (a conta oficial do preço, por exemplo), não problema de tipo.
