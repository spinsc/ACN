# ESTADO ATUAL DO PROJETO — ACN Sinal Verde

> **Passagem de turno da última sessão. Atualizado em 15/12/2026.** Reescrito ao fim de cada sessão pela skill `encerrar-sessao`, sempre nestas 4 seções. É uma **foto da data acima**: se ela estiver velha, confira com `git log` e `git status`. Se este arquivo e o `CLAUDE.md` se contradisserem, **vale o `CLAUDE.md`**. O texto antigo (até 26/11/2026, com trechos hoje falsos) está arquivado em `PLANOS CONCLUIDOS/ESTADO_ATUAL_PROJETO_ate_20261126.md`.
> Antes de começar: `MAPA_SISTEMA.md` (onde está cada assunto) e `ARMADILHAS_E_SOLUCOES.md` (erros que já custaram tempo).

## 1. Concluído (com hash do commit)

Publicado em 15/12/2026 (menos o primeiro item abaixo); o último deploy (`b37de322`) e a Verificação terminaram com sucesso.

- **Contas a pagar, três pedidos da Bruna** (`c18b0862`, **commitado, NÃO publicado**, SQL ainda não aplicado): comprovante e nota do cartão do pagamento de terceiro no título e na baixa; observação opcional no "já pago"; baixa de vários títulos de uma vez. Testado: 57 testes de regra, 140 defeitos plantados antigos e 11 novos pegos, 232 conferências de tela com gravação bloqueada e 18 no banco (tudo desfeito).
- **Almoxarifado, Onda 4** (`PLANO_ALMOXARIFADO.md`): fechada, menos o que é só a pedido.
  - `4418066c` (publicado em `4e793b57`) item 4.1: a janela de Embalar e enviar em passos.
  - `c1a94726` item 4.5: a Logística é avisada quando o pedido de frete abre, contador do mais antigo, data prevista pelo prazo da cotação, rastreio na saída e volumes no pedido de cotação.
  - `badad300` item 5.10 (publicado em 16/12): imprimir da fila a lista junta de várias OPs e a etiqueta da caixa do kit.
  - `9537081f` e `ba9e5f4c` item 4.6: coleta combinada e carga retirada (visão "Retiradas" nos Fretes, quadro na janela do frete, dois campos na embalagem do FOB). Migração aplicada no banco antes da publicação.
- **PCP, Onda 0** (`PLANO_PCP.md`, outra sessão): `2d676fc8` (plano), `ae81729c` e `728cca7b` (proteger o trabalho e as OPs). Publicada; não conferida no site por ninguém desta sessão.
- **PCP, item 6.1** (outra sessão): `da5abf65`, publicado em `a41f7498`: feriados e férias coletivas não contam mais nas horas úteis, no banco e na tela.
- **Antes, no mesmo dia** (ver `git log`): Almoxarifado ondas 2 e 4a, blindagem do ambiente e a frente de arquitetura, memória e guardrails.
- **Documentos:** `3ee699f0` (o plano marca 4.5 e 4.6 como publicadas) e a passagem de turno.

## 2. Em aberto / Pendências

**Do Matheus (testar ou decidir):**

- **Contas a pagar (`c18b0862`):** dar o OK para aplicar o SQL e publicar. Depois, avisar a Bruna (baixar vários: marcar na lista e clicar em "Dar baixa em N título(s)").
- **Retiradas (4.6):** olhar em Logística › Fretes › Retiradas. O selo vermelho "Retirada sem NF" deve aparecer em quase toda retirada sem faturamento antecipado (a nota sai depois do frete); se for ruído, tirar do contador. OP FOB embalada antes da entrega não tem linha. A venda composta e a foto da retirada **não foram exercitadas na tela**.
- **4.5:** foi publicada com a data da OP deixando de valer como "entrega prevista" do frete depois que a transportadora é escolhida (muda o selo de prazo, o "entregue no prazo" e o aviso de frete sem entrega). Se quiser a data da OP de volta, pedir.
- **Férias coletivas:** em Admin › Feriados a linha de 21/12 está sem data final. Preencher o campo "Até", senão só o dia 21 é descontado das horas úteis.
- **Responsáveis da Logística:** nenhum cadastrado (Admin › Responsáveis por perfil); sem isso o aviso de frete novo vai a quem já cotou.
- **Blindagem:** testar um pedido **sem cotação** no Compras ou na Logística; decidir quando apagar as 28 cópias de segurança (as de 23/11 passam de 30 dias em 23/12/2026). Depois o plano vai para `PLANOS CONCLUIDOS/`.
- **Arquitetura, memória e guardrails:** plano com as 19 caixas marcadas, ainda na raiz; mover se quiser.
- **Licitações:** as perguntas 9 a 12 da gerente seguem sem resposta.
- **Bucket privado:** confirmar se as cópias `--fatia=b1` a `b4b` já rodaram.

**De código:**

- **PCP** (sessão própria): falta o item 0.6 (função `op_pendencia_marcar`, mexe no banco, fora do pico) e as respostas D7 a D17. Ela decidiu sozinha, e falta o Matheus confirmar: o botão de liberar a produção só aparece com a etapa coerente (a OP devolvida da Produção com "Liberado com Pendencia" perde o botão) e o kiting em lote pula a unidade que outra pessoa moveu. Depois do 6.1, a checagem `/saude-banco` ficou para depois da publicação: conferir se a sessão do PCP a fez.
- **Almoxarifado:** 4.7 só se o pessoal confirmar a dor, 4.8 só a pedido; 5.10 publicado em 16/12 (lista junta e etiqueta da caixa; falta imprimir uma folha de etiquetas de teste); faltam 5.8 (espera a contagem), 5.9 (pergunta ao pessoal), 5.11 e 5.12 (pedem OK de revisão) e 6.3 a 6.7 (condicionais). Falta a conversa com o pessoal (seção 8 do plano). A contagem de 2027 põe todos os itens no controle.
- **UX** (`PLANO_UX_FLUXO_TRABALHO.md`): continua pelo `/ux-fluxo`, de madrugada.
- `PLANO_LICITACOES_CONTRATOS.md` fica sem versionar **de propósito** (nunca entra num commit).

## 3. Próximo passo exato (arquivo ou comando)

1. Contas a pagar, só com o OK do Matheus: aplicar `supabase/sql/financeiro_titulos_baixa_em_lote.sql` (`apply_migration`), depois `npm run tipos-banco`, `npm run conferir`, `git push` e acompanhar o deploy.
2. `/saude-banco` depois do PCP 6.1, se a sessão do PCP não o fez (vale também depois da publicação acima).
3. PCP: aplicar o 0.6 (`PLANO_PCP.md`) fora do horário de uso.
4. Limpar o worktree: soltar a ligação do `node_modules` com `[System.IO.Directory]::Delete('<worktree>\node_modules')` (**nunca** `Remove-Item -Recurse`), `git worktree remove` e `git branch -D almox-onda2d`.

## 4. Alertas de banco / deploy

- **Banco:** 292 tabelas em `public`, todas com RLS (conferido em 15/12, à noite). Migração `op_retiradas_coleta_e_carga_retirada` aplicada às ~23h05, com os tipos regerados. `op_pendencia_marcar` (PCP 0.6) ainda não existe no banco.
- **`apply_migration` pede confirmação e ela vence em 10 minutos:** se voltar "expired", nada foi aplicado. Em qualquer falha, ler o banco antes de repetir.
- **`npm run tipos-banco` no Windows** marca as 28 fatias como alteradas só pela quebra de linha: olhar `git diff --stat` e desfazer as que não mudaram de conteúdo.
- **Horas úteis (PCP 6.1):** banco e tela já descontam os feriados cadastrados; os tempos calculados na tela ficaram um pouco menores nos períodos que têm feriado. Só vale o que está em Admin › Feriados.
- **Contas a pagar:** **não publicar a tela sem antes aplicar o SQL** `financeiro_titulos_baixa_em_lote.sql` (sem ele a baixa em vários não existe e o "já pago" sem observação é recusado). Há um commit local esperando: qualquer `git push` da pasta principal o leva junto.
- **Numeração dos títulos:** os ensaios no banco, desfeitos, gastaram números `TP-`: o próximo título salta de TP-00319 para perto de TP-00345.
- **Prazo:** "Registrar como já pago" (Financeiro) deixa de valer em 31/12/2026.
- **Deploy:** nada em andamento.
