# ESTADO ATUAL DO PROJETO — ACN Sinal Verde

> **Passagem de turno da última sessão. Atualizado em 23/12/2026.** Reescrito ao fim de cada sessão pela skill `encerrar-sessao`, sempre nestas 4 seções. É uma **foto da data acima**: se ela estiver velha, confira com `git log` e `git status`. Se este arquivo e o `CLAUDE.md` se contradisserem, **vale o `CLAUDE.md`**. O texto antigo (até 26/11/2026, com trechos hoje falsos) está arquivado em `PLANOS CONCLUIDOS/ESTADO_ATUAL_PROJETO_ate_20261126.md`.
> Antes de começar: `MAPA_SISTEMA.md` (onde está cada assunto) e `ARMADILHAS_E_SOLUCOES.md` (erros que já custaram tempo).

## 1. Concluído (com hash do commit)

**Publicado em 23/12, com o OK do Matheus** (conferir o deploy com `gh run list --branch main --limit 2`), trabalho autônomo sobre o plano da análise dos especialistas; **ninguém usou com dado real**:

- **Almoxarifado 5.13, a compra recebida entra no saldo** (`6ed19476`, `77360ed2`): quadro "Entrada no estoque" na janela de receber. **Banco já aplicado** (função `estoque_receber_compra`, tabela `compras_entradas_estoque`). Ensaios no banco desfeitos (7 de 7 e 4 de 4), revisão cruzada com 8 achados corrigidos, testes de recebimento 48, 59, 41, 24, 17 e 11 de tela.
- **Erros escondidos** (`5e7fb84b`): RH avisa quando não grava; comentários não se apagam; vistoria não retorna duas vezes; pausa só vale se a OP não mudou; três leituras passam de 1.000 linhas. Sem teste de tela próprio.
- **Abertura mais leve** (`ac8e90f0`): pacote de 1.274 KB para 711 KB; menu das Vendas do Telecom; `CONTEXTO_PROJETO.md` reescrito.
- **Entrada** (`02d5b37c`): um recado só para e-mail desconhecido e senha errada.
- **Adaptação** (`65619cc6`): pergunta antes de concluir; avisos de CQ fora; manuais atualizados.
- **Protótipo da identidade visual** (`2699985f`): `ferramentas/prototipos/identidade_visual.html`; nada muda no sistema.

**Publicado em 23/12, com o OK do Matheus: correções da revisão de segurança e de gravação** (`a13b73c8` e o commit seguinte; **sem mudança no banco**; conferir o deploy com `gh run list --branch main --limit 2`): textos digitados não viram código (folhas de impressão, proposta, e-mails, portal do veículo, textos formatados); agendamento, BOM, etapa da OS e entrega só valem se o registro não mudou; o card do CRM salva só o que mudou; `index1.html` (com senha) removido. 507 testes de regra e build verdes; **telas logadas não testadas com dado real**. **Pendente do Matheus:** trocar a senha que estava no `index1.html` (ela segue no histórico público). Fora desta leva, da mesma análise: compra ligada a OP não entra no saldo (resolver antes da contagem de 2027); contas a receber; CSP.

**Publicado em 23/12, com o OK do Matheus, pelo push que leva este commit** (ramo `claude/analise-pcp-db51d9` para a `main`; conferir em `gh run list` se o Deploy e a Verificação ficaram verdes). **Banco: só a função `op_pendencia_marcar` foi aplicada (antes do código)**; o resto é tela, Menções e testes. Foi feito o que restava do `PLANO_PCP.md` que dependia só de código:

- **PCP 5.5** (`867a1e4f`): selo âmbar **"Terceiro sem pedido"** na triagem do PCP e faixa no Dossiê da OP; só avisa, não trava (decisão do Matheus de 16/12); o serviço cancelado não conta como pedido; leitura recusada nunca vira "sem pedido".
- **PCP D12** (`73ab2538`): quando alguém do PCP muda a estrutura do veículo, a **Engenharia recebe UMA Menção por rodada de mudanças** (45 s depois da última, ou ao sair da tela de estruturas), com quem mudou, o veículo, o que mudou e as OPs com a lista de material desatualizada (3.4); o clique abre Engenharia › Estruturas já no veículo. Falha do aviso é dita em vermelho e as mudanças voltam à fila.
- **PCP 0.6** (`3eb56d5a`): a marca da etapa da pendência passa pela função do banco `op_pendencia_marcar` (troca só a chave sob trava e não regrava a etapa que outra pessoa já marcou). Antes, duas pessoas marcando pendências diferentes da mesma OP ao mesmo tempo faziam a segunda apagar a marca da primeira.
- **PCP 7.1, 7.2 e as pendências do 7.3** (`3eb56d5a`): `OpPendencias` virou Regras, Dados e Tela (com reexportação); `BaseDoLote.ts` no lugar de mais de vinte cópias do número do lote e `EnvioDireto.ts` no lugar de três; a varredura `base_do_lote.test.ts` falha se a cópia voltar.
- **PCP 6.4** (`c0bc36da`): Relatórios › **Carga do PCP** (12 semanas: chegaram, liberadas ao kiting e foram à produção, por tipo; só contar, D15).
- **PCP 7.3** (`910f7ddb`): `PcpLiberacao.ts` (o que as seis liberações gravam e escrevem no histórico) e `FilaDoPcpDados.ts` (as leituras da tela); o `PCPTab` foi de 1.661 para 1.571 linhas. Nada muda na tela.
- **PCP 7.4** (`96debae4`): só a conferência registrada no plano (nada retirado; ver a seção 2).
- União com o que as outras sessões publicaram (`b329d671`, traz `928deb49`: revisão de segurança e de gravação). Conflitos só de importação, resolvidos mantendo os dois lados.
- Passagem de turno anterior (`4fba989f`, só documentos).

Provas: `npm run conferir` (621 testes de regra) e `npx vite build` verdes na união; a suíte de tela do PCP inteira (26 testes) certa antes da união, e os mais sensíveis repetidos depois; todo item novo tem teste de regra, teste de tela com dado inventado e **defeitos plantados, todos pegos** (5.5: 17+16; D12: 25; 0.6 e pendências: 33; 6.4: 30; 7.2: varredura; 7.3: 15 conferências que fixam cada frase). Ensaio do banco da 0.6: 13 conferências, tudo desfeito.

**Commitado em 23/12 depois do push, NÃO publicado** (falta o OK do Matheus):

- **PCP 7.1, os testes que faltavam** (`055f9e21`): `lista_de_material.test.ts` cobre as contas que montam a lista de material; a lista que vai ser gravada saiu do `OpItens` para `BomPreenchida.ts`, sem mudar nada na tela.
- **Conserto do aviso "a BOM não tinha tudo o que devia sair"** (`07048657`): mostrava o que foi tirado no lugar do que faltou (desde 15/10); a lista gravada já saía certa. 40 defeitos plantados, todos pegos; `conferir` (654 testes) e build verdes; o teste de tela da janela da lista passou (42 de 42).
- Correção de nota velha sobre as férias coletivas (`1ebf3ffa`, só documentos).

**No ar** (já publicado): PCP 4.5 (`855fd4c3`, push `de7c0033`), 4.4 (`3688d1ab`), 3.5 (`a476ab99`, conserto `d8808313`), estorno esperado e assinaturas no cartão (`745da534`), Almoxarifado 6.7 nona parte (`c2d98f7d`) e a revisão de segurança e de gravação (`a13b73c8`, `928deb49`).

## 2. Em aberto / Pendências

**Do Matheus (decidir ou testar), do que foi feito hoje:**

- **7.4 (pergunta):** pode tirar a fila antiga da Engenharia ("Em Espera/Em Analise/Devolvida para Engenharia" e as janelas "Liberar BOM")? Conferido em 23/12: nenhuma OP está nesses status, o último registro de entrada neles é de 08/10/2026 e nenhum código nem função do banco os grava; **mas a Edição da OP do Admin (`OplEdicao.tsx`) ainda deixa escolhê-los à mão**, e a aba Análise também traz o acompanhamento do SAC veicular; **o Quadro da Engenharia (pedido da própria Engenharia em 11/12/2026) lista a OP esperando a Engenharia e abre essas janelas**, então a retirada muda também o Quadro. Retirar = ~600 linhas do `EngenhariaTab.tsx` mais as três etapas do Quadro da Engenharia, dos Relatórios, de `PausaDaOpRegras`, `OpsAfetadas`, `EtapasOp` e `CalculoDaEstrutura`. Detalhe no `PLANO_PCP.md`.
- **Olhar no site (publicado em 23/12):** a triagem do PCP com uma OP marcada "Necessita serviço de terceiro" sem pedido (5.5); mudar uma estrutura como PCP e ver a Menção da Engenharia chegar (D12); marcar duas pendências da mesma OP em telas diferentes (0.6); Relatórios › Carga do PCP (6.4); a triagem com o chip "O que voltou" (4.4) e uma compra de OP chegando na Logística (4.5, a Menção "Pendência pronta para liberar").
- **Escolhas minhas a confirmar (estão no `PLANO_PCP.md` e no `CLAUDE.md`):** 5.5 em **âmbar** (41 das 53 OPs nessa situação estavam em "Em Espera PCP"); D12: "é do PCP" = perfil com PCP no nome, aviso ao perfil Engenharia (sem ninguém, a quem tem a aba), espera de 45 s; 0.6: quem marcou primeiro vale; 6.4: semana de segunda a domingo, semana em curso fora da média, unidades = a quantidade da OP.
- **Não feito, de propósito:** 5.4 (função de liberar do banco: só se a medição pedir, 2027), 6.5 (prazo de referência para o Comercial: só se pedirem, depois da 6.2), capacidade da 6.4 (precisa de BOX e equipes declarados pela Produção), `liberarOps` único e a divisão do resto do `PCPTab` (7.3: as seis liberações diferem no que acontece em volta), `StatusDaOp.ts` e a chave da linha da BOM (7.2). Também dependem do Matheus: a causa por categoria das devoluções, a amostra da "BOM dobrada" e o checklist de saída (CQ).
- **Teste vizinho:** `teste_pcp_liberar.cjs` passou a usar data relativa (a fixa envelheceu); o resto da suíte do PCP está certo.
- **5.13 (publicado em 23/12):** receber um pedido de verdade e conferir o saldo. Decidir: avaria junto com diferença de quantidade hoje entra o contado.
- **Protótipo da identidade visual** (`ferramentas/prototipos/identidade_visual.html`): aprovar ou ajustar antes de aplicar.
- **Entrada:** a mensagem unificada é só na tela; o banco ainda devolve códigos diferentes.
- **Revisão de segurança publicada (`928deb49`):** trocar a senha que estava no `index1.html` (segue no histórico público); telas logadas não foram testadas com dado real.

**Do Matheus, de outras frentes (continuam valendo):**

- **PCP já no ar:** olhar no site 2.3, 2.5, 2.6, 3.4, 3.5, 4.2 e a Onda 1 (as escolhas de cada uma estão no `PLANO_PCP.md`); decisões tomadas sem ele nas Ondas 2 a 5 e os motivos de espera da Onda 1 também estão listados lá.
- **Cadastro de itens, carga do Focco de 18/12:** conferir no Focco o NCM do 5276 (veio com `73181500`, de parafuso) e completar o 5103.
- **Financeiro:** cadastrar os cartões e conferir a primeira fatura (regra "no dia do fechamento ou depois cai na seguinte"); cadastrar uma assinatura no cartão e anotar um estorno de verdade; avisar a Bruna e conferir com ela a primeira baixa em vários títulos; falta o emissor (Focus) e a conferência com o arquivo do banco (C3, meta 04/01).
- **Mercado Livre, Veículos, Serial obrigatório, Almoxarifado (pedir no kit, retiradas):** uso real e as suposições listadas nos planos.
- **Blindagem:** testar um pedido sem cotação; decidir quando apagar as 28 cópias de segurança. **Licitações:** perguntas 9 a 12 da gerente sem resposta. **Bucket privado:** confirmar se as cópias `--fatia=b1` a `b4b` rodaram. **Responsáveis da Logística:** nenhum cadastrado.

**De código:**

- **Almoxarifado:** 4.7 só se o pessoal confirmar a dor, 4.8 só a pedido; faltam 5.8, 5.9, 5.12 e 6.3, 6.5, 6.6 (condicionais); o 6.7 tem nove partes feitas.
- **Uma sessão por vez no `PCPTab`, `OpPendencias*`, `ConfigurarOp`, `OpItens` e `AlmoxarifadoTab`** (há outra sessão no Almoxarifado, worktree `almox-onda2d`).
- **UX** (`PLANO_UX_FLUXO_TRABALHO.md`): continua pelo `/ux-fluxo`, de madrugada. `PLANO_LICITACOES_CONTRATOS.md` fica sem versionar **de propósito**.

## 3. Próximo passo exato (arquivo ou comando)

1. **Publicar os três commits de depois do push só com o OK do Matheus:** `git fetch origin`, juntar se o `origin/main` andou e `git push origin HEAD:main`. O push grande de 23/12 já foi feito: se `gh run list --branch main --limit 3` mostrar Deploy ou Verificação **vermelhos**, ver o erro com `gh run view <id> --log-failed` antes de qualquer coisa; a próxima publicação continua precisando do OK do Matheus (regra 2).
2. Se alguém reclamar de lentidão ou de tela quebrada depois do push, rodar o `/saude-banco` (parte B).
3. Perguntar ao Matheus o 7.4 (acima). Se ele disser sim: abrir o `EngenhariaTab.tsx` (fila, `modalBom`, `modalBomLote`, `iniciarLote`, `liberarBomLote`) e as listas de etapas citadas no plano; retirar numa leva só, com `npm run conferir`, o build e `teste_engenharia_quadro.cjs`.
4. PCP: o que sobra do plano só entra com pedido (5.4, 6.5, capacidade da 6.4). Almoxarifado, Financeiro e o resto: pela ordem dos planos (`PLANO_ALMOXARIFADO.md`, `MODULO_FISCAL/`).
5. Limpar o worktree quando o Matheus confirmar que não há mais o que fazer nele: soltar a junção do `node_modules` com `[System.IO.Directory]::Delete('<worktree>\node_modules')` (**nunca** `Remove-Item -Recurse`), `git worktree remove` e apagar o ramo.

## 4. Alertas de banco / deploy

- **Banco (23/12, PCP 0.6): aplicada a migração `pcp_pendencia_marcar`** (função `op_pendencia_marcar`, security definer, só quem entrou executa; nenhuma tabela, nenhuma OP mexida). `npm run tipos-banco` rodado (só `tipos.op.ts` mudou de conteúdo; as outras fatias aparecem alteradas só pela quebra de linha e foram desfeitas). **O código que a usa foi publicado em 23/12**; quem tiver a aba aberta de antes segue gravando do jeito antigo até atualizar a página. Desfazer: `supabase/sql/pcp_pendencia_marcar_reverter.sql`, **só depois de voltar o código**.
- **Banco (23/12, PCP 5.5, D12, 6.4, 7.x):** nada mudou; só leem o que o PCP já lia e a D12 grava em `mencoes` (como o aviso do pedido de desenvolvimento).
- **Deploy:** em 23/12 a `main` andou várias vezes (esta sessão publicou até `cf12c70d`; outra publicou depois, até `afb7360d`); conferir `gh run list`. **Outras sessões publicam em paralelo** (já aconteceu hoje, quatro commits): antes do push, `git fetch` e juntar; outro push cancela o deploy em andamento e leva os meus commits junto.
- **Mudanças de banco ainda em vigor, desfazer só com o código de volta:** estorno e assinaturas (23/12, duas migrações, `cartoes_estorno_assinatura*_reverter.sql`), coluna `op_devolucoes.itens` (3.5), `oples.bom_estrutura` (3.4), Mercado Livre (17/12), cartões C1 e C2, veículos, sobra de OP, estoque protegido (16/12: saldo e extrato só pela função do banco), medição do PCP (`oples.pcp_*`), `op_puxar_para_o_pcp` e categorias novas em `op_devolucoes`. Cada uma tem o `_reverter.sql` ao lado em `supabase/sql/`.
- **`apply_migration` pede confirmação e ela vence em 10 minutos:** se voltar "expired", nada foi aplicado; ler o banco antes de repetir. **`npm run tipos-banco` no Windows** marca fatias como alteradas só pela quebra de linha: `git diff --stat` e desfazer as que não mudaram de conteúdo.
- **Prazo:** "Registrar como já pago" (Financeiro) deixa de valer em **31/12/2026**. A numeração dos títulos salta de TP-00319 para perto de TP-00345 (ensaios desfeitos gastaram números).
- **Testes de tela:** só com `SEM_BANCO=1` em horário de uso (em 16/12 os navegadores de teste somaram picos de pedidos); a suíte do PCP leva ~35 minutos em série e **não se edita `src/` enquanto ela roda** (o servidor de desenvolvimento recarrega e o resultado engana).
