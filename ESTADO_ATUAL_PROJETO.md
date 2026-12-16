# ESTADO ATUAL DO PROJETO — ACN Sinal Verde

> **Passagem de turno da última sessão. Atualizado em 16/12/2026.** Reescrito ao fim de cada sessão pela skill `encerrar-sessao`, sempre nestas 4 seções. É uma **foto da data acima**: se ela estiver velha, confira com `git log` e `git status`. Se este arquivo e o `CLAUDE.md` se contradisserem, **vale o `CLAUDE.md`**. O texto antigo (até 26/11/2026, com trechos hoje falsos) está arquivado em `PLANOS CONCLUIDOS/ESTADO_ATUAL_PROJETO_ate_20261126.md`.
> Antes de começar: `MAPA_SISTEMA.md` (onde está cada assunto) e `ARMADILHAS_E_SOLUCOES.md` (erros que já custaram tempo).

## 1. Concluído (com hash do commit)

**Publicado em 16/12 à tarde**, com o OK do Matheus (deploy e Verificação de `bc528a3d` verdes; textos novos conferidos no site; sem mudança no banco). **Ninguém usou com OP real:**

- **Seriais nas janelas depois do Almoxarifado** (`9852cb98`): janela da OP, Dossiê, Configurar OP, iniciar produção, janela do frete, registrar carga retirada, Liberar ao Fiscal e confirmar entrega. **Nunca nas linhas das listas nem nos cartões** (decisão dele). O texto de cotação para a transportadora não leva serial.
- **Serial obrigatório nos itens que o PCP marca** (`bc528a3d`): a caixinha **Serial** da lista de material exige um número por peça separada no kit, na embalagem, na venda para envio e nos dois kits em lote; peça sem número fecha com "sem número" e o motivo. Item sem marca não pede no Almoxarifado; o Telecom mantém também a regra antiga. Testes: 223 de regra, 27 de tela do serial, 23 das janelas e os antigos de kit, embalagem, saída conjunta, retiradas e frete, com dados inventados e gravações bloqueadas.

**Publicado antes, no mesmo dia** (detalhe no `git log` e nos planos; o uso real de quase tudo ainda não aconteceu):

- **Cartões:** C1 (`452c5166`, `3fbb62ae`) e C2, a fatura fechada vira título a pagar (`e8f5a695`).
- **PCP:** 1.8 tela em abas (`45e7ea15`), 6.2 e 6.3 (`1aacf707`), 4.3 (`a46f8f07`), 3.3 (`58da0206`), 4.2 (`cafb0a1f`), 5.2 e 4.6 (`da8046ea`, `bd8c56ee`), 2.1 e 2.2 (`38a6ae9d`), 3.1, 3.2, 4.1 e 5.1 (`7da730bf`) e a saída do Controle de Qualidade do fluxo (`6d6cca38`).
- **Almoxarifado:** 6.7 em três partes (`b8cec2b1`, `e4934505`, `15a1b5b7`), 6.4 (`ea38a660`), "Pedir este item" e "Retiradas por setor" (`7091eefa`), OP esperando frete sem pedido (`109534cc`) e o Salvar separação do Telecom sem baixa (`3740ee08`).
- **Financeiro e Fiscal:** Veículos, remessa e retorno (`24d3d0d0`) e os três pedidos da Bruna nas contas a pagar (`c18b0862`).

## 2. Em aberto / Pendências

**Do Matheus (testar ou decidir):**

- **Serial obrigatório:** fechar um kit de verdade com item marcado. Na hora da publicação, 26 itens estavam marcados e 13 das 16 OPs no Almoxarifado ou na embalagem tinham algum deles. Confirmar as decisões tomadas sem ele: o Telecom segue exigindo também pelo menos um serial; "Liberar com pendência" pelo menu da fila não pede serial (cobra quando o kit fecha); item em metro, quilo ou litro pede um número só; a separação salva pela metade volta a aparecer na janela de embalar; o kit em lote com item marcado abre uma grade em vez da colagem.
- **Veículos:** olhar a aba com as remessas de novembro. Para a baixa vir sozinha, guardar no Conferidor de XML os XMLs de retorno e venda (do Focco). Decisões a confirmar: "OPs sem nota" só olha adaptação na matriz; "Saiu sem retorno" = OP faturada ou cancelada; anexar é de qualquer pessoa, retorno digitado e ligação à OP são do Fiscal e do Financeiro.
- **Cartões:** o Financeiro cadastra os 3 cartões (empresa, 4 últimos dígitos, dias de fechamento e vencimento) e **avisar o Compras** que a confirmação da compra pergunta como será pago. Conferir na primeira fatura a regra "no dia do fechamento ou depois cai na seguinte".
- **Financeiro (seção 15 do plano local):** falta o emissor (Focus, contratação dele), a conferência com o arquivo do banco (cartões C3, depende do exemplo) e, depois, Mercado Livre, estorno e assinaturas; meta 04/01.
- **PCP, olhar no site:** uma devolução de verdade pela Produção, o sinal da estrutura nas linhas, um "Puxar de volta", a pergunta ao liberar a produção, a triagem em abas, o número no menu e o aviso das 8h.
- **PCP, decisões tomadas sem ele, a confirmar:** OP com Conjunto e carro sem material só avisa; falta apontada pelo Almoxarifado conta como "kit começou"; o pedido vai ao perfil Almoxarifado (ou à aba Telecom) sem responsável cadastrado; sem nada a avisar, liberar segue num clique; os motivos de espera; o limite do aviso (48 h úteis); o filtro de partida "Todas"; "mais antigas" sem o tempo na fila do Almoxarifado; chassi e placa só cobrados depois da chegada prevista.
- **Almoxarifado:** o "Pedir" fica só na janela de kit; o pedido vira pendência da OP; item fabricado vai ao setor; "Retiradas por setor" não mostra dinheiro. Olhar no site um "Pedir" de verdade e a janela de retiradas.
- **Contas a pagar:** avisar a Bruna e conferir com ela a primeira baixa em vários títulos, inclusive o comprovante que vem do cartão.
- **Retiradas (4.6):** olhar em Logística › Fretes › Retiradas; venda composta e foto da retirada não foram exercitadas na tela.
- **4.5:** depois que a transportadora é escolhida, a data da OP deixa de valer como "entrega prevista" do frete.
- **Férias coletivas:** em Admin › Feriados a linha de 21/12 está sem data final; preencher "Até", senão só o dia 21 é descontado.
- **Responsáveis da Logística:** nenhum cadastrado (Admin › Responsáveis por perfil).
- **Blindagem:** testar um pedido **sem cotação** no Compras ou na Logística; decidir quando apagar as 28 cópias de segurança (as de 23/11 passam de 30 dias em 23/12/2026).
- **Licitações:** as perguntas 9 a 12 da gerente seguem sem resposta.
- **Bucket privado:** confirmar se as cópias `--fatia=b1` a `b4b` já rodaram.

**SEM COMMIT no disco (de outra sessão; não mexer sem saber de quem é):** `supabase/sql/creta_comfort_barra_210_a1905.sql` e `_reverter`, `creta_comfort_chicotes_a1905.sql` e `_reverter`, `montana_a1906_estrutura.sql` e `_reverter`, `montana_a1906_suporte_rack.sql`.

**De código:**

- **PCP** (`PLANO_PCP.md`): item 0.6 (`op_pendencia_marcar`, banco, fora do pico); faltam 2.3 a 2.6, 3.4, 3.5, 4.4, 4.5, 5.4, 5.5, 6.4 e a Onda 7 (conferir o estado de cada um no plano). Da Onda 0, falta o Matheus confirmar o botão de liberar a produção só com a etapa coerente e o kiting em lote pulando a unidade que outra pessoa moveu.
- **Almoxarifado:** 4.7 só se o pessoal confirmar a dor, 4.8 só a pedido; 5.10 falta imprimir uma folha de etiquetas de teste; faltam 5.8 (espera a contagem), 5.9 (pergunta ao pessoal), 5.12 (pede OK de revisão) e 6.3, 6.5 e 6.6 (condicionais). Falta a conversa com o pessoal (seção 8 do plano). A contagem de 2027 põe todos os itens no controle.
- **UX** (`PLANO_UX_FLUXO_TRABALHO.md`): continua pelo `/ux-fluxo`, de madrugada.
- `PLANO_LICITACOES_CONTRATOS.md` fica sem versionar **de propósito** (nunca entra num commit).

## 3. Próximo passo exato (arquivo ou comando)

1. Acompanhar o primeiro uso do serial obrigatório no Almoxarifado; se algo travar, desmarcar o item na lista de material (caixinha **Serial**) ou voltar o commit `bc528a3d` (publicar pede o OK do Matheus).
2. PCP, o resto pela ordem do `PLANO_PCP.md`. Cada publicação pede o OK do Matheus.
3. Cartões: cadastrar os cartões e, com o arquivo do banco, a fatia C3.
4. O aviso diário ao PCP chega às 8h; se incomodar, ajustar o limite em `calendario_eventos_pcp` ou desligar com `supabase/sql/pcp_aviso_de_espera_reverter.sql`.
5. Limpar o worktree quando tudo estiver publicado: soltar a junção do `node_modules` com `[System.IO.Directory]::Delete('<worktree>\node_modules')` (**nunca** `Remove-Item -Recurse`), `git worktree remove` e apagar o ramo.

## 4. Alertas de banco / deploy

- **Serial obrigatório no ar (16/12, `bc528a3d`):** só telas, nada no banco. A exigência sai da marca `cadastro_itens.tem_serial`, que vale para todas as OPs: marcar um item passa a cobrar o serial nas OPs que já estão na fila.
- **Cartões (16/12):** tabelas `cartoes`, `compras_pagamentos` e irmãs e as funções da C1 e C2 aplicadas (desfazer: `supabase/sql/cartoes_c2_reverter.sql` só antes de haver fatura fechada; `cartoes_c1_reverter.sql` **apaga o que foi lançado**).
- **Veículos (16/12):** tabelas `fiscal_veiculo_registros` e `fiscal_notas_retornos`, três funções e um gatilho em `fiscal_arquivos` (desfazer: `supabase/sql/fiscal_veiculos_remessa_reverter.sql`, **apaga o que foi registrado à mão**).
- **Sobra de OP (16/12):** funções `estoque_sobras_de_op` e `estoque_sobra_decidir` (desfazer: `supabase/sql/estoque_sobra_de_op_reverter.sql`, só antes de haver devolução em uso). A entrada usa o motivo `kiting` de propósito.
- **PCP no banco (16/12):** `oples.pcp_*` e gatilho `oples_medir_pcp`; `op_puxar_para_o_pcp` e `op_kit_comecou`; categorias novas em `op_devolucoes`; `pcp_pedir_desenvolvimento`; `calendario_eventos_pcp`. Reversões em `supabase/sql/pcp_*`. `op_pendencia_marcar` (PCP 0.6) não existe.
- **`apply_migration` pede confirmação e ela vence em 10 minutos:** se voltar "expired", nada foi aplicado. Em qualquer falha, ler o banco antes de repetir.
- **`npm run tipos-banco` no Windows** marca as 28 fatias como alteradas só pela quebra de linha: olhar `git diff --stat` e desfazer as que não mudaram de conteúdo.
- **Numeração dos títulos:** ensaios desfeitos gastaram números `TP-`; o próximo salta de TP-00319 para perto de TP-00345.
- **Estoque protegido (16/12):** gravar o saldo ou o extrato por fora da função é recusado, inclusive pelo "Painel de dados" do Admin; correção de saldo se faz por Contar. Desfazer: `supabase/sql/estoque_protege_extrato_reverter.sql`.
- **Prazo:** "Registrar como já pago" (Financeiro) deixa de valer em 31/12/2026.
- **Testes de tela em horário de uso:** usar `SEM_BANCO=1`.
- **Deploy:** `bc528a3d` publicado em 16/12; conferir com `gh run list --branch main --limit 2`.
