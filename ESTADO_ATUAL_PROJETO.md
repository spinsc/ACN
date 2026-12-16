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

- **PCP:** item 0.6 (`op_pendencia_marcar`, banco, fora do pico); 1.8 e as abas (D14) esperam a conversa com o pessoal; D7 a D17 sem resposta. Ondas 2 em diante não começadas.
- **Almoxarifado:** 4.7 só se o pessoal confirmar a dor, 4.8 só a pedido; depois 5.8 a 5.12 e 6.3 a 6.7.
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
