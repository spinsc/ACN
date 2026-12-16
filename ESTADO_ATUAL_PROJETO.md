# ESTADO ATUAL DO PROJETO — ACN Sinal Verde

> **Passagem de turno da última sessão. Atualizado em 16/12/2026.** Reescrito ao fim de cada sessão pela skill `encerrar-sessao`, sempre nestas 4 seções. É uma **foto da data acima**: se ela estiver velha, confira com `git log` e `git status`. Se este arquivo e o `CLAUDE.md` se contradisserem, **vale o `CLAUDE.md`**. O texto antigo (até 26/11/2026, com trechos hoje falsos) está arquivado em `PLANOS CONCLUIDOS/ESTADO_ATUAL_PROJETO_ate_20261126.md`.
> Antes de começar: `MAPA_SISTEMA.md` (onde está cada assunto) e `ARMADILHAS_E_SOLUCOES.md` (erros que já custaram tempo).

## 1. Concluído (com hash do commit)

**Commitado e NÃO publicado** (no worktree `blissful-wozniak-460f5a`, ramo `claude/analise-pcp-db51d9`, já com a `main` juntada em `26df830d`; conferir 90 testes e build verdes):

- **PCP, Onda 1** (`PLANO_PCP.md`, itens 1.1 a 1.7):
  - `07a2c312` triagem por prazo (vencidas primeiro, "mais antigas no PCP", filtros e ordem no endereço, 8 colunas, busca com "/").
  - `683e6007` "Motivo da espera" do PCP e "BOM por/em". **Colunas e gatilho já aplicados no banco.**
  - `1bf563a0` leitura leve: só baixa as OPs que mudaram, de 30 s para 1 minuto, "N OPs novas" sem empurrar a lista.
  - `8f8dccfc` o número de OPs esperando o PCP no menu e no Início, e a fonte do aviso diário (**SQL ensaiado e NÃO aplicado**).
  - `eedacb21` só o texto do plano (6.1 no ar).

**Publicado** (último deploy `a426d63f`, com sucesso): Contas a pagar e manuais (outra sessão), PCP Onda 0 e item 6.1, Almoxarifado Onda 4.

- **Contas a pagar, três pedidos da Bruna** (`c18b0862`, publicado com `642b0c98`; SQL aplicado): comprovante e nota do cartão do pagamento de terceiro no título e na baixa; observação opcional no "já pago"; baixa de vários títulos de uma vez. Testado: 57 testes de regra, 140 defeitos plantados antigos e 11 novos pegos, 232 conferências de tela com gravação bloqueada e 18 no banco (tudo desfeito). **Ainda ninguém usou no site com dado real.**
- **Almoxarifado, Onda 4** (`PLANO_ALMOXARIFADO.md`): fechada, menos o que é só a pedido.
  - `4418066c` (publicado em `4e793b57`) item 4.1: a janela de Embalar e enviar em passos.
  - `c1a94726` item 4.5: a Logística é avisada quando o pedido de frete abre, contador do mais antigo, data prevista pelo prazo da cotação, rastreio na saída e volumes no pedido de cotação.
  - `badad300` item 5.10 (publicado em 16/12): imprimir da fila a lista junta de várias OPs e a etiqueta da caixa do kit.
  - `9537081f` e `ba9e5f4c` item 4.6: coleta combinada e carga retirada (visão "Retiradas" nos Fretes, quadro na janela do frete, dois campos na embalagem do FOB). Migração aplicada no banco antes da publicação.
- **Antes, no mesmo dia** (ver `git log`): Almoxarifado ondas 2 e 4a, blindagem do ambiente e a frente de arquitetura, memória e guardrails.
- **Documentos:** `3ee699f0` (o plano marca 4.5 e 4.6 como publicadas) e a passagem de turno.

## 2. Em aberto / Pendências

**Do Matheus (testar ou decidir):**

- **Publicar a Onda 1 do PCP** e **ligar o aviso diário** (`supabase/sql/pcp_aviso_de_espera.sql`): hoje ele sairia para 2 pessoas (o responsável do PCP e quem tem a aba), "46 OPs esperando, 5 paradas há mais de 48 h úteis".
- **Decisões do PCP que foram tomadas sem ele, a confirmar:** a lista dos motivos de espera (aguardando o carro, o Comercial, a Engenharia, material, outro); o limite do aviso (48 h úteis, um por dia útil); o filtro de partida "Todas"; "mais antigas" sem contar o tempo na fila do Almoxarifado; chassi e placa só cobrados depois da chegada prevista.
- **Contas a pagar:** avisar a Bruna e conferir com ela a primeira baixa em vários títulos, inclusive o comprovante que vem do cartão.
- **Retiradas (4.6):** olhar em Logística › Fretes › Retiradas; venda composta e foto da retirada não foram exercitadas na tela.
- **4.5:** depois que a transportadora é escolhida, a data da OP deixa de valer como "entrega prevista" do frete; se quiser a data da OP de volta, pedir.
- **Férias coletivas:** em Admin › Feriados a linha de 21/12 está sem data final; preencher "Até", senão só o dia 21 é descontado.
- **Responsáveis da Logística:** nenhum cadastrado (Admin › Responsáveis por perfil).
- **Blindagem:** testar um pedido **sem cotação** no Compras ou na Logística; decidir quando apagar as 28 cópias de segurança (as de 23/11 passam de 30 dias em 23/12/2026).
- **Licitações:** as perguntas 9 a 12 da gerente seguem sem resposta.
- **Bucket privado:** confirmar se as cópias `--fatia=b1` a `b4b` já rodaram.

**De código:**

- **PCP:** item 0.6 (`op_pendencia_marcar`, banco, fora do pico); 1.8 e as abas (D14) esperam a conversa com o pessoal; D7 a D17 sem resposta; Ondas 2 em diante não começadas. Da Onda 0, falta o Matheus confirmar: o botão de liberar a produção só aparece com a etapa coerente (a OP devolvida da Produção com "Liberado com Pendencia" perde o botão) e o kiting em lote pula a unidade que outra pessoa moveu.
- **Almoxarifado:** 4.7 só se o pessoal confirmar a dor, 4.8 só a pedido; 5.10 publicado em 16/12 (lista junta e etiqueta da caixa; falta imprimir uma folha de etiquetas de teste); faltam 5.8 (espera a contagem), 5.9 (pergunta ao pessoal), 5.11 e 5.12 (pedem OK de revisão) e 6.3 a 6.7 (condicionais). Falta a conversa com o pessoal (seção 8 do plano). A contagem de 2027 põe todos os itens no controle.
- **UX** (`PLANO_UX_FLUXO_TRABALHO.md`): continua pelo `/ux-fluxo`, de madrugada.
- `PLANO_LICITACOES_CONTRATOS.md` fica sem versionar **de propósito** (nunca entra num commit).

## 3. Próximo passo exato (arquivo ou comando)

1. Com o OK do Matheus: no worktree, religar o `node_modules` do projeto principal (junção), `git fetch` e `git push origin HEAD:main`; depois `apply_migration` com `supabase/sql/pcp_aviso_de_espera.sql` (se ele quiser o aviso), e `/saude-banco`.
2. Depois de publicar, conferir no site: o número do PCP no menu e o aviso no painel Avisos às 8h do próximo dia útil (`select cron` da rotina `calendario-avisar`, se não aparecer).
3. PCP: aplicar o 0.6 fora do horário; depois a Onda 2 (2.1 e 2.2, porteira da BOM).
4. Limpar o worktree quando tudo estiver publicado: soltar a junção do `node_modules` com `[System.IO.Directory]::Delete('<worktree>\node_modules')` (**nunca** `Remove-Item -Recurse`), `git worktree remove` e apagar o ramo.

## 4. Alertas de banco / deploy

- **Banco:** colunas `oples.pcp_motivo_espera`, `pcp_motivo_obs`, `bom_liberada_em` e o gatilho `oples_pcp_motivo_limpa` aplicados em 15/12, antes do código que os usa (colunas vazias, a tela antiga não sabe delas). `calendario_eventos_pcp` **não existe no banco** (só o SQL). `op_pendencia_marcar` (PCP 0.6) não existe.
- **`apply_migration` pede confirmação e ela vence em 10 minutos:** se voltar "expired", nada foi aplicado. Em qualquer falha, ler o banco antes de repetir.
- **`npm run tipos-banco` no Windows** marca as 28 fatias como alteradas só pela quebra de linha: olhar `git diff --stat` e desfazer as que não mudaram de conteúdo.
- **Numeração dos títulos:** ensaios desfeitos gastaram números `TP-`; o próximo salta de TP-00319 para perto de TP-00345.
- **Prazo:** "Registrar como já pago" (Financeiro) deixa de valer em 31/12/2026.
- **Deploy:** nada em andamento; o ramo desta sessão está à frente da `main` publicada.
