# ESTADO ATUAL DO PROJETO — ACN Sinal Verde

> **Passagem de turno da última sessão. Atualizado em 23/12/2026.** Reescrito ao fim de cada sessão pela skill `encerrar-sessao`, sempre nestas 4 seções. É uma **foto da data acima**: se ela estiver velha, confira com `git log` e `git status`. Se este arquivo e o `CLAUDE.md` se contradisserem, **vale o `CLAUDE.md`**. O texto antigo (até 26/11/2026, com trechos hoje falsos) está arquivado em `PLANOS CONCLUIDOS/ESTADO_ATUAL_PROJETO_ate_20261126.md`.
> Antes de começar: `MAPA_SISTEMA.md` (onde está cada assunto) e `ARMADILHAS_E_SOLUCOES.md` (erros que já custaram tempo).

## 1. Concluído (com hash do commit)

**Commitado em 23/12, SEM publicar** (`3688d1ab`; o push espera o OK do Matheus; **sem mudança no banco**, nenhuma leitura nova):

- **PCP, 4.4** (`3688d1ab`): o chip **"O que voltou"** da triagem substitui o "Devolvidas" e junta a OP devolvida (com o motivo; também a que voltou "O carro não chegou" com o kit pronto), o Almoxarifado esperando o PCP, falta de material, liberado com pendência e kit reaberto. Cada linha diz o que é, o motivo escrito (uma vez só) e **"voltou há N dias úteis"**, na régua do "No PCP". O endereço antigo `?fila=devolvidas` abre a triagem inteira. **Decidido com o Matheus (janela):** um chip só, no lugar do antigo; a idade conta desde que voltou. 16 testes de regra novos (24 defeitos plantados, todos pegos), 21 conferências de tela novas (com celular e tablet) e os 6 testes vizinhos do PCP verdes; conferir, build e os passos extras da Verificação do GitHub (rotas, oxlint, trava de gravação) verdes, com dados inventados e gravações bloqueadas. **Ninguém usou com dado real.**

**Commitado em 23/12, SEM publicar** (o push pede o OK do Matheus; **banco já aplicado**, em duas migrações, compatível com o código que está no ar):

- **Cartões: estorno esperado e assinaturas no cartão** (`745da534`, unido ao que estava no ar no merge `37fe070e`; item 6 dos pedidos do Financeiro, as quatro decisões do Matheus na opção recomendada). **Estorno esperado:** na aba Cartões, a lista "Estornos esperados" (o Financeiro anota cartão, dia da compra, valor e data esperada; liga a linha de crédito que veio na fatura, e o sistema sugere a de valor igual; valor diferente liga e avisa; **vermelho se não vier em 2 faturas**; corrigir, cancelar e desligar pedem motivo). **Assinaturas:** moram nas Contas fixas (caixa "É uma assinatura ou contrato", visão Assinaturas com valor mensal e vigência); a assinatura **paga no cartão gera a linha da fatura aberta todo mês, no dia da cobrança** (a rotina `financeiro-contas-fixas`, das 6h de Brasília, ganhou o ramo do cartão), o Financeiro confere ao fechar a fatura e usa **"Corrigir valor"** na linha; a linha que uma pessoa tirou não nasce de novo; a tela avisa "A linha de MM/AAAA não nasceu" quando a fatura já fechou ou o cartão foi desativado. **Revisão cruzada feita por um revisor independente (sem falha que bloqueie; quatro pontos importantes consertados e aplicados no banco em segunda migração):** troca de boleto para cartão no mês não gera linha e título; a correção de valor recusa se o valor já mudou (CC030); o gerador e a correção pegam a trava do fechamento da fatura; aviso da linha que não nasceu. Testes: banco 51 conferências (tudo desfeito), regras no Vitest, **64 defeitos plantados (todos pegos)** e 68 conferências de navegador (dados inventados, gravação bloqueada). Manual do Financeiro e `CLAUDE.md` atualizados. Arquivos: `supabase/sql/cartoes_estorno_assinatura*.sql`, `src/CartoesEstornoTela.tsx` e as regras em `CartoesRegras.ts` e `ContasAPagarAvulso.ts`.

**Enviado para publicação em 23/12**, com o OK do Matheus (conferir o deploy com `gh run list --branch main --limit 3`); **sem mudança no banco**:

- **Almoxarifado 6.7, oitava parte** (`84f7e1dc`; nada muda na tela): a leitura da fila do Almoxarifado e do Telecom (a fila que só baixa o que mudou, o tempo do kit, as pendências sanadas que já saíram da fila, as que esperam o "Recebi", as baixas por refazer, a atualização de 1 minuto e a regra de "OP nova na fila") saiu de `AlmoxarifadoTab.tsx` para `useFilaDoAlmoxarifado.ts` (estados e ordem das leituras) e `FilaDoAlmoxarifadoDados.ts` (as leituras; leitura recusada volta como erro); a tela perdeu 166 linhas. Tela antiga e nova, capturadas no mesmo dia, comparadas em 20 situações novas da fila (120 conferências, nenhuma diferença; a ordem das leituras em paralelo varia até na tela antiga, então se compara o conjunto) e repetidas as 63 das partes anteriores (405 conferências), tudo igual; dois defeitos plantados de propósito foram acusados. 24 testes de regra novos (382 no total, 424 com os do PCP depois da junção), sete defeitos plantados nas leituras, todos pegos; os 11 testes de tela vizinhos verdes (424 conferências). **Ninguém usou a fila com a tela nova em dado real.**

**No ar desde 23/12** (publicado com o OK do Matheus: push `217a8ba3..a476ab99`; o Deploy ficou verde e o texto novo foi conferido no site); **banco já aplicado** (a coluna nova, antes do código). **A Verificação do GitHub do push do 3.5 ficou VERMELHA** só por um número de visões desatualizado em `teste_rotas.mjs` (16 → 17); o conserto, o cartão do Dashboard carregado sob demanda e a entrada nova do diário de armadilhas foram **publicados no commit `d8808313`** (muda só testes e o pacote de abertura, ~22 KB menor); **o Deploy e a Verificação desse commit ficaram verdes** (conferido com `gh run list`). `/saude-banco` rodado depois da publicação: CPU 385 ms, zero timeouts, consultas todas abaixo de 100 ms, sem tabela nova.

- **PCP, 3.5** (`93ac452c`, no ar no merge `a476ab99`): **BOM certa de primeira** — de cada 100 OPs que o PCP libera ao kiting, quantas não voltam ao PCP por erro da lista. Cartão no **Dashboard** (últimos 30 dias) e relatório **Relatórios › BOM certa** (30 dias ou os seis últimos meses, por categoria, mês a mês, por veículo e por item). A janela de **devolver ao PCP** pergunta, sem obrigar, **Quais itens?** nas categorias de item (quantidade, item faltando, item a mais, chicote, peça não instala); os itens vão em `op_devolucoes.itens` e ao lado do motivo no histórico, no motivo da OP e no aviso ao PCP. **Decidido com o Matheus (janela):** só erro da lista conta (venda, rádio do Telecom, carro que não chegou e "O PCP corrigiu" ficam fora, à parte); taxa **por OP**; cartão no Dashboard e no relatório; itens pela janela de devolver. 27 testes de regra novos (29 defeitos plantados, todos pegos; 400 no total), 35 conferências de tela novas (com celular e tablet) e o teste antigo da devolução em 41 de 41, com dados inventados e gravações bloqueadas; conferir e build verdes. Manuais da Adaptação e do Telecom atualizados (texto, sem foto nova). **Ninguém usou com dado real.**
- A passagem de turno anterior desta sessão (`b13da6b6`, "PCP 3.4 publicado") também só estava local; a versão publicada deste arquivo (`217a8ba3`) já a cobria, então este arquivo parte dela.

**Publicado em 23/12** (`e756291b`), com o OK do Matheus; Deploy e Verificação verdes (conferido com `gh run list --branch main`); nada muda na tela (só registros em SQL do que já estava no banco, e esta anotação):

- Carga de 10 itens do Focco (5269 e 5276 a 5284), com o SQL (`e756291b`).
- SQL das estruturas de 16/12: Creta Comfort, Daily Chassi e Montana (`8db31a44`).
- SQL dos ajustes de OP de 17/12: D0857/D0858 ao Fiscal e PV A1731 para D0854 (`8267158a`).

**No ar desde 18/12** (publicado com o OK do Matheus; Deploy e Verificação verdes, conferido de novo em 23/12; `/saude-banco` depois dessa publicação não foi rodado); **banco já aplicado**:

- **PCP, 3.4** (`4253b067`): a OP guarda o que a estrutura do carro pedia quando a lista de material foi montada. Se a estrutura mudar depois: selo **BOM defasada** na triagem, "sai este, entra aquele" com **Aplicar na BOM** na Configurar OP, aviso à Engenharia com as OPs afetadas e frase no aviso de entrega do desenvolvimento. **Conserta o 2.6 publicado:** na configuração em lote, o segundo grupo era comparado com o primeiro ("As respostas mudaram" sem ninguém ter mudado; o "Aplicar na BOM" misturaria as listas). 29 conferências de tela novas e os 19 testes vizinhos do PCP, com dados inventados e gravações bloqueadas.

**No ar desde 18/12** (publicado com o OK do Matheus; Deploy e Verificação verdes, conferido de novo em 23/12); sem mudança no banco:

- **Almoxarifado 6.7, sétima parte** (`dabf226d`; nada muda na tela): as gravações do kit que faltavam (a conferência da etapa antes de mexer no estoque, a separação salva pela metade, o refazer da baixa e o motivo da espera) passam para `KitNaOp.ts`. Tela antiga e nova comparadas em 63 situações com gravações simuladas (405 conferências, nenhuma diferença; uma gravação estragada de propósito apareceu); 17 testes de regra novos (358 no total); os 11 testes de tela vizinhos verdes (424).

**Publicado em 18/12** (`81263b7d`), com o OK do Matheus; deploy e Verificação verdes, texto novo conferido no site e banco sem timeout; sem mudança no banco:

- **Almoxarifado 6.7, sexta parte** (`17d35ec7`; nada muda na tela): a etapa da OP, os dados que ela recebe sem andar, a parte de cada setor (venda composta e OP mista), a remessa e o cancelamento da remessa passam para `EmbalagemNaOp.ts`; as frases e regras puras (remessa que não gravou, o que fecha o complemento, o que impede cancelar a remessa) ficam em `PlanoDaEmbalagem.ts`. Tela antiga e nova comparadas em 31 situações com gravações simuladas (213 conferências, nenhuma diferença; a auditoria, gravada sem esperar, é comparada à parte); 26 testes de regra novos; os 11 testes de tela vizinhos verdes (424). O ramo do PCP (2.6, `23c1d1df`) não mexe no `AlmoxarifadoTab`: não há choque. **Ninguém embalou, cancelou remessa nem refez parte com a tela nova em dado real.**
- **Demandas do setor** (`c7e4d694`, outra sessão): o valor da compra só aparece ao abrir, e a lista relê a cada minuto.

**Publicado em 18/12** (`d1d082d2`), com o OK do Matheus; deploy e Verificação verdes, textos e o conserto do celular conferidos no site e banco sem timeout; sem mudança no banco:

- **PCP, 2.6** (`23c1d1df`): na Configurar em lote, grupos iguais (um de cada vez, passando ao próximo ao salvar), marcar e desmarcar todas e copiar a lista; no KITING do lote, liberar só as prontas; no menu do lote, devolver ao Comercial com um motivo e um aviso só. Corrige junto a janela que se partia em colunas **no celular** (no ar desde o 2.4). 301 testes de regra, build, 50 conferências de tela novas e 17 testes vizinhos, com dados inventados e gravações bloqueadas.

**No ar** (publicado em 17/12 com o OK do Matheus; o commit está no `origin/main` e o Deploy e a Verificação de 17/12 ficaram verdes); **banco aplicado**:

- **Mercado Livre** (`4d58ebbd`, item 5 dos pedidos do Financeiro): aba **Mercado Livre** no Financeiro e no Compras, com as compras sem a nota do vendedor, ligar ou trazer a nota, justificar a falta e juntar o que foi cobrado de uma vez. Ensaio no banco com 27 conferências sem falha (desfeito), 237 testes de regra e 26 de tela com dados inventados. Manual do Financeiro atualizado. **Ninguém usou com dado real.**

**Publicado em 17/12** (`4b85245d`), com o OK do Matheus; deploy e Verificação verdes, textos e manual conferidos no site e banco sem timeout; sem mudança no banco:

- **PCP, 2.5** (`a6cbffd9`): o que o PCP escreve em "Observações para o Almoxarifado" aparece como **Recado do PCP** na fila do Almoxarifado e do Telecom e nas janelas do kit, de embalar e do lote; a Configurar OP (e a liberação da BOM da Engenharia) abrem com o texto gravado, que antes era apagado ao salvar. 285 testes de regra, build, 14 defeitos plantados todos pegos, 33 conferências de tela novas (com celular) e os 17 testes vizinhos do PCP e do Almoxarifado, com dados inventados e gravações bloqueadas. Manual do Telecom atualizado.

**Publicado em 17/12** (`13967156`), com o OK do Matheus; deploy e Verificação verdes, textos conferidos no site e banco sem timeout; sem mudança no banco:

- **Almoxarifado 6.7, quinta parte** (`7386943c`; nada muda na tela): o recado no andamento, o aviso a quem acompanha, o pedido de frete (aviso à Logística, ligação com a remessa e "Tentar de novo") e o registro do endereço ajustado passam para `EmbalagemDados.ts`. Tela antiga e nova comparadas em 15 situações com gravações simuladas; testes de tela de embalagem e frete verdes (424 conferências; o do material de garantia precisa do banco real e não rodou). **Ninguém embalou com a tela nova em dado real.**

**Publicado em 17/12** (`13967156`), com o OK do Matheus; sem mudança no banco:

- **PCP, 2.4** (`2cdddd76`): montar a BOM pelo teclado (setas, Enter e Esc na busca, Enter na quantidade, linha em branco sai sem perguntar) e **Colar lista** código;quantidade na Configurar OP. 247 testes de regra, build, 18 defeitos plantados todos pegos e 36 conferências novas de tela (com celular), além dos testes vizinhos do PCP, com dados inventados. O teste de tela do material de garantia precisa do banco real e não foi rodado em horário de uso.

**Enviado para publicação em 17/12**, com o OK do Matheus (conferir o deploy com `gh run list --branch main --limit 2`); sem mudança no banco:

- **Almoxarifado 6.7, quarta parte** (`315be648`; nada muda na tela): o que barra o kit, o que a OP grava quando ele fecha, as duas partes da OP mista, a separação salva e o kit em lote são calculados em `PlanoDoKit.ts`. Sem mudança no banco. Tela antiga e nova comparadas em 17 situações com gravações bloqueadas, e os testes de tela do kit verdes. **Ninguém fechou um kit real com a tela nova.**

**Publicado em 17/12** (`5b94f8f2`), com o OK do Matheus; deploy e Verificação verdes, textos conferidos no site e banco sem timeout; **sem mudança no banco**:

- **PCP, 2.3** (`ca3e7c75`): topo fixo na janela Configurar OP (cliente, modelo, quantidade, prazo, devolução, textos da venda e anexos), material calculado em uma linha, aviso ao salvar com material fora da BOM e "Montando a lista…". Sem mudança no banco. 230 testes de regra, build e 31 conferências de tela novas, além dos testes do PCP, com dados inventados. **Ninguém usou com dado real.**

**Publicado em 16/12** (`eb1cdf46`), com o OK do Matheus; deploy e Verificação verdes, conferido no site e no banco (sem timeout); **sem mudança no banco**:

- **PCP, 1.8** (`45e7ea15`): a tela em cinco abas com endereço (Triagem, Falta e pendências, Reposição e Serralheria, Envio direto, Demandas), o filtro **Acompanhando** (liberadas sem início e o que não passa pelo PCP) e a Serralheria só com a liberação parcial (antes podia aparecer a fabricação da Produção). 8 testes de regra novos, 27 conferências de tela nas abas e os demais testes do PCP verdes, com dados inventados. **Ninguém usou no site com dado real.**

**Publicado em 16/12**, com o OK do Matheus (banco aplicado depois do ensaio; deploy e Verificação de `eeee215f` verdes; banco saudável depois):

- **Cartões, fatia C2** (neste commit): fechar a fatura vira um título a pagar; diferença para o PDF como linha (estorno também); centro de custo no gasto à mão; a nota de compra paga no cartão sai das Contas a pagar. SQL `supabase/sql/cartoes_c2.sql` (ensaio de 21 conferências sem falha, desfeito). Telas testadas com dados inventados e gravações bloqueadas. **Ninguém usou com dado real; nenhum cartão cadastrado.**

**Enviado para publicação em 16/12**, com o OK do Matheus (conferir o deploy com `gh run list --branch main --limit 2`); sem mudança no banco:

- **Telecom, Salvar separação sem baixa** (`3740ee08`): o botão dava baixa no estoque no Telecom; agora não dá, e o histórico e as frases dizem Telecom. Nenhuma OP tinha sido afetada (conferido no banco).
- **Almoxarifado 6.7, duas primeiras partes** (`b8cec2b1` e `e4934505`; nada muda na tela): a diferença entre os setores em `CapacidadesDoSetor.ts` e o histórico da OP em `AlmoxarifadoHistorico.ts`.
- **Almoxarifado 6.7, terceira parte** (`15a1b5b7`; nada muda na tela): o que o **Embalar e enviar** grava (etapa seguinte, remessa, frete, recados) é calculado em `PlanoDaEmbalagem.ts`. Tela antiga e nova comparadas em cinco casos com gravações bloqueadas. **Ninguém embalou com a tela nova em dado real.**

**Publicado em 16/12**, com o OK do Matheus (deploy `35d2117d` e verificação verdes; banco saudável depois):

- **Cartões de crédito, fatia C1** (`452c5166` e `3fbb62ae`): aba **Cartões** no Financeiro, "Como será pago" na confirmação da compra e no Resumo do pedido. Banco aplicado depois de ensaio com 24 conferências sem falha (desfeito). 9 testes de regra e 23 conferências de tela com dados inventados e gravações bloqueadas. **Ninguém usou com dado real; nenhum cartão cadastrado.**

**Publicado em 16/12** (`3cc916b7`), com o OK do Matheus; deploy e Verificação verdes, conferido no site e uma liberação real já medida pelo gatilho:

- **PCP, 6.2 e 6.3** (`1aacf707`; **banco já aplicado**, tipos regerados): o banco mede o tempo do PCP em dois trechos (gatilho `oples_medir_pcp`), passado de 90 dias preenchido, Dashboard e Metas KPI com as duas medianas e as metas 8/24 h e 4/8 h. A tela deixou de gravar o `tempo_pcp_horas`.

**Publicado em 16/12 (`a1e3ff88`), com o OK do Matheus; deploy e Verificação verdes, conferido no site:**

- **PCP, 4.3** (`a46f8f07`; SQL aplicado): devolução ao Comercial com categoria própria, chip "Aguardando o Comercial" e aviso ao PCP no reenvio.
- **PCP, 3.3** (`58da0206`; SQL aplicado, tipos regerados): pedido de desenvolvimento com "preciso para", "OP parada", responsável e função tudo ou nada; previsão e avisos na Engenharia; linha "Desenv." na triagem (só atualiza quando a lista muda ou a cada 5 minutos). Falta o uso real.

**Publicado em 16/12**, com o OK do Matheus (o SQL não muda):

- **Almoxarifado, OP esperando frete sem pedido** (`109534cc`, sobra do item 0.4; só telas): a OP em "Aguardando Cotacao Frete" sem nenhum pedido vivo aparece em vermelho no Almoxarifado e no Telecom, com o botão **Abrir o pedido de frete**. 22 conferências de tela com dados inventados; em 16/12 nenhuma OP real estava nessa situação. Junto foi a anotação de que a contagem de 2027 começa pelos itens de uso real (`5a36d03c`).

**No ar desde a publicação das 10:54 de 16/12** (a anotação abaixo foi escrita antes; **o SQL já está aplicado no banco**):

- **Veículos: remessa e retorno** (`24d3d0d0`, pedido do setor financeiro): aba **Veículos** no Fiscal e no Financeiro e o quadro da nota de remessa na janela da OP e na Nova OP. 19 testes de regra, 23 conferências de tela com dados inventados e gravações bloqueadas, 21 no banco (tudo desfeito). **Ninguém usou com dado real.**

**Publicado em 16/12 à tarde**, com o OK do Matheus (**ninguém usou com OP real**; sem mudança no banco):

- **Seriais nas janelas depois do Almoxarifado** (`9852cb98`): aparecem quando se abre a janela da OP, o Dossiê, a Configurar OP, o frete, a retirada, o Liberar ao Fiscal e a entrega. Nunca nas linhas das listas nem nos cartões (decisão dele).
- **Serial obrigatório nos itens que o PCP marca** (`bc528a3d`): a caixinha **Serial** da lista de material exige um número por peça no kit, na embalagem, na venda para envio e nos kits em lote; sem número fecha com o motivo.

**Publicado em 16/12 à tarde**, com o OK do Matheus (**ninguém usou no site com dado real**):

- **PCP, 5.2 e 4.6** (`da8046ea` e `bd8c56ee`; nada mudou no banco): a janela "Liberar kiting" mostra o que o sistema vai pedir sozinho, "OP parada" só com carro ou prazo, demanda de fabricação com prazo e prioridade; na triagem, "Estoque não cobre" (estoque livre) e, no bloco de falta, "Aguardando PC-…". Corrigido junto o pedido automático que sairia sem o prazo da OP.
- **Teste das rotas** (`c175a812`): o menu tem 37 telas; sem ele a Verificação do GitHub fica vermelha (o deploy do CQ passou).

**Publicado em 16/12**, com o OK do Matheus:

- **Sem Controle de Qualidade** (`6d6cca38`, PLANO_PCP Onda 8; publicado com o OK do Matheus em 16/12): concluir a produção leva direto à etapa seguinte, a OS veicular também; aba, permissão, painel Checklist CQ, barra de etapas, Telecom, relatórios e manuais ajustados. **Depois de publicar, mover as OPs que estiverem em "Aguardando CQ"** (eram 6) à etapa seguinte, com "CQ retirado do fluxo" no histórico.
- **Almoxarifado, item 5.11** (neste commit; SQL aplicado no banco): a sobra de OP cancelada ou devolvida ao PCP ou ao Comercial volta ao estoque pela aba "A conferir" (só Almoxarifado, Admin e gerentes). Ensaio de 15 conferências (desfeito), 28 de tela com dados inventados e gravações bloqueadas. Hoje nenhuma OP entra na lista; **ninguém usou no site com dado real.**
- **PCP, 4.2** (`cafb0a1f`, publicado com o OK do Matheus; SQL aplicado no banco; **ninguém usou no site com dado real**): a Produção e a Instalação do Telecom devolvem ao PCP pela janela do Almoxarifado, com categoria e aviso, antes de começar, em produção e no retrabalho; "O carro não chegou" volta com o kit pronto (decisões dele). Manuais da Adaptação (foto 30 refeita) e do Telecom atualizados.
- **PCP, Ondas 2 a 5 (parte)** (`PLANO_PCP.md`; publicado em `587b0a09`; **ninguém usou no site com dado real**):
  - `38a6ae9d` 2.1 e 2.2: "Jogar na BOM" não dobra e a porteira da BOM.
  - `7da730bf` 3.1 e 3.2 (sinal da estrutura na triagem e no Comercial; leitura que falha não vira "sem estrutura"), 4.1 (o PCP puxa a OP de volta do Almoxarifado; **SQL aplicado no banco**, teste 13/13 desfeito) e 5.1 (a conferência ao liberar a produção, só avisa; a Produção mostra a chegada do carro). 135 testes de regra, telas testadas com dados inventados.
- **Almoxarifado, as duas sobras** (`7091eefa`; só telas, sem mudança no banco): **"Pedir este item"** na linha que falta do kit (vai ao Compras ligado à OP, com prazo e prioridade "OP parada", ou ao setor que fabrica; avisa PCP e Compras) e **"Retiradas por setor"** no painel do estoque (somado por centro de custo e item, só quantidade, com planilha). O pedido automático da falta passou a enxergar o que uma pessoa pediu para a OP, para não comprar duas vezes. Testado só com dados inventados; **ninguém usou no site com dado real.**
- **Almoxarifado, item 6.4** (`ea38a660`; SQL aplicado no banco em 16/12): o extrato e o saldo do estoque só mudam pela função do banco. Quem entrou não altera, apaga nem lança linha no extrato, e não grava o saldo direto no cadastro. 15 conferências no ensaio (desfeito) e conferência curta depois de aplicar.
- **PCP, Onda 1** (`PLANO_PCP.md`, itens 1.1 a 1.7; merge `1b2c0f20`):
  - `07a2c312` triagem por prazo (vencidas primeiro, "mais antigas no PCP", filtros e ordem no endereço, 8 colunas, busca com "/").
  - `683e6007` "Motivo da espera" do PCP e "BOM por/em" (colunas e gatilho aplicados no banco).
  - `1bf563a0` leitura leve: só baixa as OPs que mudaram, de 30 s para 1 minuto, "N OPs novas" sem empurrar a lista.
  - `8f8dccfc` o número de OPs esperando o PCP no menu e no Início e o aviso diário no painel Avisos (**ligado no banco em 16/12**, rotina das 8h de dia útil).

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

- **PCP, 4.4 (ainda não publicado):** olhar a triagem com o chip "O que voltou" numa OP de verdade (uma devolvida, uma com falta e uma com o kit reaberto). Confirmar as escolhas minhas: (a) a OP que voltou "O carro não chegou" com o kit pronto **entra** no chip (o filtro antigo a deixava de fora, embora a linha já mostrasse o motivo); (b) o kit reaberto é reconhecido pelo texto que a reabertura grava ("Kit reaberto por …"), porque a OP não tem marca própria; (c) "pendência" é só a marca "Liberado com pendência" do Almoxarifado (a fabricação e a compra que faltam chegar seguem na aba "Falta e pendências"); (d) a cor da idade usa a mesma régua do "No PCP" (âmbar acima de 24 h úteis, vermelho acima de 48 h).
- **PCP, 3.5 (no ar):** olhar o cartão no Dashboard e o relatório em Relatórios › BOM certa, e devolver uma OP de verdade com os itens marcados. Confirmar as escolhas minhas: "Regra do veículo" e "Outro" **não** perguntam os itens (a regra é da estrutura, não de um item); a porcentagem **não tem meta nem cor** (dizer a meta, por exemplo 95%, é ajuste pequeno); "por item" começa **vazio** (só as devoluções feitas depois da coluna têm item); `pcp_kiting_em` guarda a última liberação, então a OP liberada em outro mês e devolvida neste conta nas duas pontas do mês em que voltou.
- **Cadastro de itens, carga do Focco de 18/12 (10 itens, já no banco):** conferir no Focco o NCM do 5276 (velocímetro da V-Strom veio com `73181500`, que é de parafuso) e completar o 5103 (sem grupo, unidade e NCM), que segue fora.
- **PCP, 3.4 (no ar desde 18/12):** confirmar três escolhas anotadas no `PLANO_PCP.md` (salvar sem aplicar, depois de ver a pergunta, vale como "conferi"; o aviso à Engenharia lista também as OPs que já estavam desatualizadas; a foto anda junto quando a resposta trocada é aplicada). Listas montadas antes não são avisadas.
- **PCP, 2.6 (no ar desde 18/12):** confirmar quatro escolhas anotadas no `PLANO_PCP.md` (o que é um grupo; a janela abre marcando um grupo só; um aviso por vendedor na devolução em lote; a devolução para na primeira que falha) e abrir a Configurar OP no celular para ver o conserto.
- **Mercado Livre:** abrir a aba com compras de verdade e confirmar o que foi suposto: compra sem forma informada só aparece de 01/12/2026 em diante; vale a caixa marcada ou o fornecedor "Mercado Livre"; só o Financeiro junta, e só o mesmo cartão e as mesmas parcelas; nota de compra por Pix ou boleto segue nas Contas a pagar para a baixa; estorno não precisa de nota.
- **Serial obrigatório:** fechar um kit de verdade com item marcado. Confirmar: o Telecom segue pedindo também pelo menos um serial; "Liberar com pendência" pelo menu da fila não pede; item em metro, quilo ou litro pede um número só.
- **PCP, 2.5 publicado:** olhar um recado numa OP de verdade e confirmar três escolhas: (a) a nota escrita pela Engenharia e não mexida pelo PCP também aparece como "Recado do PCP"; (b) a linha da fila mostra o texto inteiro (se preferir só o selo na linha e o texto ao abrir, como nos seriais, é uma troca pequena); (c) a lista de separação impressa não leva o recado.
- **PCP, 2.3 publicado:** abrir uma Configurar OP e uma de lote no site e confirmar três escolhas: o topo mostra os quatro textos da venda (não só as observações comerciais); o aviso de material fora da BOM sai mesmo com a linha tirada de propósito; no lote os anexos são os da primeira unidade marcada. Sobra pequena, já existia: se a leitura dos anexos falhar, a janela de anexos mostra a lista vazia em vez de avisar (`ModalAnexos`, `OplAnexosWidget.tsx`).
- **PCP, 1.8 publicado:** olhar as abas e o Acompanhando no site e confirmar três escolhas: o número da aba é o que pede ação (não o total); "Envio direto" é aba e também filtro; dentro da aba os blocos já abrem expandidos. A marca da Serralheria continua uma só no banco (só a tela do PCP separa as duas trilhas).
- **Veículos:** já está no ar (publicação das 10:54 de 16/12); olhar a aba com as remessas de novembro. Para a baixa vir sozinha, guardar no Conferidor de XML os XMLs de retorno e venda (do Focco). Decisões minhas a confirmar: "OPs sem nota" só olha adaptação na matriz; "Saiu sem retorno" = OP faturada ou cancelada; anexar é de qualquer pessoa, retorno digitado e ligação à OP são do Fiscal e do Financeiro.
- **Cartões (publicado):** o Financeiro cadastra os 3 cartões (empresa, 4 últimos dígitos, dias de fechamento e vencimento) e **avisar o Compras** que a confirmação da compra pergunta como será pago. Conferir na primeira fatura a regra "no dia do fechamento ou depois cai na seguinte".
- **Estorno esperado e assinaturas (commitado, não publicado):** depois da publicação, cadastrar uma assinatura no cartão (Contas a pagar › Contas fixas) e ver a linha nascer na fatura no dia da cobrança; anotar um estorno de verdade. Confirmar as suposições minhas: a linha nasce **no dia da cobrança** (não no dia 1); assinatura em dólar se marca "O valor muda todo mês" (nasce com o valor da linha do mês anterior); o estorno que veio **a menor** se resolve corrigindo o valor esperado ou cancelando com motivo; o vermelho conta 2 faturas do banco depois da fatura da compra; a empresa do estorno e da assinatura é a do cartão.
- **Financeiro (seção 15 do plano local):** falta o emissor (Focus, contratação dele) e a conferência com o arquivo do banco (cartões C3, depende do exemplo); meta 04/01. Estorno e assinaturas estão prontos (acima).
- **PCP, 4.2 publicado:** olhar no site uma devolução de verdade pela Produção (o "carro não chegou" e o motivo na linha do PCP).
- **PCP, decisões tomadas sem ele nas Ondas 2 a 5, a confirmar:** OP com Conjunto e carro sem material só avisa (não barra); falta apontada pelo Almoxarifado já conta como "kit começou" (não dá para puxar, vira pedido); o pedido vai ao perfil Almoxarifado (ou à aba Telecom) quando não há responsável cadastrado; sem nada a avisar, liberar a produção segue num clique.
- **PCP, olhar no site:** o sinal da estrutura nas linhas, um "Puxar de volta" numa OP de verdade e a pergunta ao liberar a produção.
- **PCP, Onda 1 publicada:** olhar no site a triagem do PCP e o número no menu, e o aviso às 8h no painel Avisos (vai ao responsável do PCP e a quem tem a aba).
- **Decisões do PCP que foram tomadas sem ele, a confirmar:** a lista dos motivos de espera (aguardando o carro, o Comercial, a Engenharia, material, outro); o limite do aviso (48 h úteis, um por dia útil); o filtro de partida "Todas"; "mais antigas" sem contar o tempo na fila do Almoxarifado; chassi e placa só cobrados depois da chegada prevista.
- **Almoxarifado (feito sem perguntar, a pedido dele; confirmar):** o botão "Pedir" fica só na janela de kit do Almoxarifado (não na de embalar nem no Telecom); o pedido vira pendência da OP; item fabricado aqui vai ao setor; "Retiradas por setor" não mostra dinheiro. Olhar no site: um "Pedir" num kit de verdade e a janela de retiradas.
- **Contas a pagar:** avisar a Bruna e conferir com ela a primeira baixa em vários títulos, inclusive o comprovante que vem do cartão.
- **Retiradas (4.6):** olhar em Logística › Fretes › Retiradas; venda composta e foto da retirada não foram exercitadas na tela.
- **4.5:** depois que a transportadora é escolhida, a data da OP deixa de valer como "entrega prevista" do frete; se quiser a data da OP de volta, pedir.
- **Férias coletivas:** em Admin › Feriados a linha de 21/12 está sem data final; preencher "Até", senão só o dia 21 é descontado.
- **Responsáveis da Logística:** nenhum cadastrado (Admin › Responsáveis por perfil).
- **Blindagem:** testar um pedido **sem cotação** no Compras ou na Logística; decidir quando apagar as 28 cópias de segurança (as de 23/11 passam de 30 dias em 23/12/2026).
- **Licitações:** as perguntas 9 a 12 da gerente seguem sem resposta.
- **Bucket privado:** confirmar se as cópias `--fatia=b1` a `b4b` já rodaram.

**De código:**

- **PCP:** item 0.6 (`op_pendencia_marcar`, banco, fora do pico); D1 a D17 respondidas. No ar: 2.4 (`2cdddd76`), 2.5 (`a6cbffd9`), 2.6 (`23c1d1df`) e 3.4 (`4253b067`). 3.5 no ar (23/12); 4.4 feito (`3688d1ab`, falta publicar); faltam 4.5, 5.4, 5.5, 6.4, avisar a Engenharia quando o PCP mexe na estrutura (D12), D13 e a Onda 7. Da Onda 0, falta o Matheus confirmar: o botão de liberar a produção só aparece com a etapa coerente (a OP devolvida da Produção com "Liberado com Pendencia" perde o botão) e o kiting em lote pula a unidade que outra pessoa moveu.
- **Almoxarifado:** 4.7 só se o pessoal confirmar a dor, 4.8 só a pedido; 5.10 publicado em 16/12 (lista junta e etiqueta da caixa; falta imprimir uma folha de etiquetas de teste); faltam 5.8 (espera a contagem), 5.9 (pergunta ao pessoal), 5.12 (pede OK de revisão; o 5.11 foi feito em 16/12) e 6.3, 6.5 e 6.6 (condicionais; o 6.4 foi feito em 16/12). **O 6.7 (a tela em pedaços) está em oito partes feitas (a oitava, a fila, só commitada); falta:** as janelas em componentes, a fila apresentacional e a divisão do `Estoque.tsx` (uma sessão por vez no `AlmoxarifadoTab`). Falta a conversa com o pessoal (seção 8 do plano). A contagem de 2027 põe todos os itens no controle.
- **UX** (`PLANO_UX_FLUXO_TRABALHO.md`): continua pelo `/ux-fluxo`, de madrugada.
- `PLANO_LICITACOES_CONTRATOS.md` fica sem versionar **de propósito** (nunca entra num commit).

## 3. Próximo passo exato (arquivo ou comando)

00. Publicar o PCP 4.4 (`3688d1ab`, mais o commit desta passagem de turno e o merge com a `main`) **só com o OK do Matheus**: `git push`, depois `gh run list --branch main --limit 3` (Deploy **e** Verificação do GitHub; a Verificação roda também `ferramentas/teste_enderecos/teste_rotas.mjs`, `npx oxlint --quiet src` e `ferramentas/comum/rede_de_teste.teste.cjs`, que a trava do push não roda).
0000. **Publicar o estorno esperado e as assinaturas** (`745da534` e o merge `37fe070e`): pedir o OK do Matheus para o `git push`; a trava do push roda `conferir` e o build; depois conferir o Deploy **e** a Verificação (`gh run list --branch main --limit 3`; a Verificação roda testes que o push não roda: se ficar vermelha, ver o log) e rodar `/saude-banco`. **Na manhã seguinte** conferir a primeira rodada da rotina `financeiro-contas-fixas` com o ramo do cartão (`select status, return_message, start_time from cron.job_run_details d join cron.job j using (jobid) where j.jobname = 'financeiro-contas-fixas' order by start_time desc limit 3`): não há assinatura no cartão cadastrada, então deve dar 0 linhas e nenhum erro.
000. **Conferir o deploy e a Verificação da oitava parte do 6.7** (`84f7e1dc`, enviada para publicação em 23/12): `gh run list --branch main --limit 3` até o Deploy **e** a Verificação ficarem verdes; no site, conferir que a tela do Almoxarifado abre e lista a fila (não há texto novo para procurar: nada muda na tela). Depois `/saude-banco` (as leituras e o intervalo de 1 minuto são os de antes; o que se confere é que o volume de pedidos não subiu). No uso real, acompanhar a chegada de uma OP nova com a tela aberta ("Atualizar a lista") e a faixa vermelha com "Tentar de novo" quando uma leitura falha.
00. O conserto da Verificação do PCP 3.5 (`d8808313`) está no ar (Deploy e Verificação verdes em 23/12); falta só rodar `/saude-banco` depois das publicações do dia.
0. O PCP 3.4 (`4253b067`), a sétima parte do 6.7 (`dabf226d`) e o Mercado Livre estão no ar (deploys verdes); falta rodar `/saude-banco` depois dessas publicações.
0a. No uso real, acompanhar a primeira embalagem, o primeiro cancelamento de remessa e o primeiro "Refazer a parte" (sexta parte, já no ar), a primeira separação salva e o primeiro motivo da espera.
0b. Acompanhar o primeiro uso do serial obrigatório (se travar, desmarcar o item na lista de material).
1. Olhar no site o PCP 2.6 (a Configurar em lote com grupos, "Liberar só as prontas" e "Devolver ao Comercial" em lote) e o 3.4 (selo "BOM defasada").
2. PCP, o resto pela ordem do `PLANO_PCP.md` (4.5, 5.5 …). Cada publicação pede o OK do Matheus. Cartões: falta o uso real (cadastrar os cartões) e, com o arquivo do banco, a fatia C3.
3. O aviso diário ao PCP chegou em 16/12 às 8h (2 pessoas). Se incomodar: ajustar o limite em `calendario_eventos_pcp` ou desligar com `supabase/sql/pcp_aviso_de_espera_reverter.sql`.
4. PCP: o 0.6 fora do horário; depois a ordem da seção 6 do plano.
5. Limpar o worktree quando tudo estiver publicado: soltar a junção do `node_modules` com `[System.IO.Directory]::Delete('<worktree>\node_modules')` (**nunca** `Remove-Item -Recurse`), `git worktree remove` e apagar o ramo.

## 4. Alertas de banco / deploy

- **Banco (23/12, PCP 4.4):** nada mudou (só tela). O 4.4 (`3688d1ab`) está só no commit local; antes de publicar, ver o que a `main` já trazia das outras sessões.
- **Banco (23/12, estorno esperado e assinaturas): DUAS migrações aplicadas** (`cartoes_estorno_assinatura` e `cartoes_estorno_assinatura_ajustes`). Tabela `cartao_estornos` (ES-0001; política `etapa17_valores`, só leitura para quem entrou), funções `cartao_estorno_gravar` e `cartao_linha_valor(p_id, p_valor, p_valor_visto)`, gatilho que devolve o estorno a "esperado" quando a linha de crédito é tirada, colunas `financeiro_contas_fixas.assinatura` e `.cartao_id` e `compras_pagamentos.conta_fixa_id` e `.conta_fixa_mes` (índice único que inclui as canceladas), e as três funções das contas fixas refeitas (gerar, gravar e ler). **O banco está à frente do código no ar, e é compatível:** o front publicado não manda os campos novos e nenhuma conta fixa tem cartão. Desfazer: `supabase/sql/cartoes_estorno_assinatura_ajustes_reverter.sql` e depois `cartoes_estorno_assinatura_reverter.sql` (só antes de haver estorno anotado ou linha de assinatura; **apagam o que foi lançado**). Ensaio de custo igual ao de antes (a marca "lista de OPs 134 ms" já existia), CPU 376 a 389 ms, tabela com RLS e sem direito para a chave pública.
- **Verificação vermelha na `main` (23/12), JÁ CONSERTADA em `d8808313` (Deploy e Verificação verdes):** o run 51347116626 (a publicação do PCP 3.5, merge `a476ab99`) falhou no passo "Regras do endereço de cada tela": `ferramentas/teste_enderecos/teste_rotas.mjs:389` espera **16 visões em Relatórios** e agora são **17** (`bomcerta`, `src/Rotas.ts:211`); reproduzido na árvore mesclada ("17 !== 16"). O Deploy deu certo. A sessão do PCP corrigiu a contagem. Lição que fica: esse teste **não roda no `conferir` nem no pre-push**, então visão nova de tela com abas em `ABAS_DAS_TELAS` exige rodar `node ferramentas/teste_enderecos/teste_rotas.mjs` à mão antes de publicar.
- **Banco (23/12, PCP 3.5):** coluna `op_devolucoes.itens` (jsonb, nula = não informado) e a trava `op_devolucoes_itens_lista` aplicadas (migração `pcp_devolucao_itens`); tipos regerados com `npm run tipos-banco` (só `tipos.op.ts` e `tipos.pcp.ts` mudaram, só pela coluna). As 4 devoluções que existiam ficaram com a coluna nula. Desfazer (`supabase/sql/pcp_devolucao_itens_reverter.sql`) **só depois de voltar o código**, e apaga os itens já apontados. Consulta nova medida: histórico antigo 16 ms (índice de `data_hora`) e OPs liberadas 9 ms.
- **Banco (18/12, cadastro de itens):** 10 itens inseridos pela migração `importacao_itens_focco_18122026` (só dado, sem mudança de esquema). Para desfazer, só enquanto nenhum for usado: apagar os de `criado_por = 'importacao_erp_18122026'`.
- **Banco (18/12, PCP 3.4):** coluna `oples.bom_estrutura` aplicada e tipos regerados; o código no ar a usa desde 18/12. Desfazer (`supabase/sql/pcp_bom_estrutura_reverter.sql`) **só depois de voltar o código**, e apaga o que foi guardado.
- **Mercado Livre (17/12):** tabelas `ml_cobrancas`, `ml_cobranca_compras`, `ml_sem_nota` e `ml_notas`, funções `ml_*` e ajuste em `compra_pagamento_gravar`, `cartao_nota_coberta` e `cartao_gatilho_das_notas` (desfazer: `supabase/sql/mercado_livre_reverter.sql`, **apaga o que foi ligado e justificado na aba**).
- **Cartões C2 (16/12): banco aplicado** (migração `cartoes_c2_fatura_vira_titulo`); desfazer: `supabase/sql/cartoes_c2_reverter.sql`, só antes de haver fatura fechada.
- **Cartões (16/12):** tabelas `cartoes`, `compras_pagamentos`, `compras_pagamentos_valores` e `compras_pagamentos_parcelas` e três funções aplicadas; no ar (desfazer: `supabase/sql/cartoes_c1_reverter.sql`, **apaga o que foi lançado**).
- **Veículos (16/12):** tabelas `fiscal_veiculo_registros` e `fiscal_notas_retornos`, três funções e um gatilho em `fiscal_arquivos` aplicados (desfazer: `supabase/sql/fiscal_veiculos_remessa_reverter.sql`, **apaga o que foi registrado à mão**). No ar desde 16/12.
- **Sobra de OP (16/12):** funções `estoque_sobras_de_op` e `estoque_sobra_decidir` aplicadas (desfazer: `supabase/sql/estoque_sobra_de_op_reverter.sql`, só antes de haver devolução em uso). A entrada usa o motivo `kiting` de propósito: é o que a baixa do kit conta.
- **Banco (16/12, 4.2):** a trava da categoria de `op_devolucoes` passou a aceitar `carro_nao_chegou` e `peca_nao_instala` (`supabase/sql/pcp_devolucao_da_producao*.sql`).
- **Banco (16/12, de madrugada):** funções `op_puxar_para_o_pcp` e `op_kit_comecou` e a categoria `pcp_corrigiu` em `op_devolucoes` aplicadas (`supabase/sql/pcp_puxar_de_volta*.sql`); checagem depois: CPU normal, sem timeout, 0 tabelas sem proteção.
- **Banco:** colunas do motivo da espera e da "BOM por/em" (15/12) e a função `calendario_eventos_pcp` com o ramo no Calendário (16/12) aplicadas; 46 OPs esperavam o PCP na ligação, 5 há mais de 48 h úteis. `op_pendencia_marcar` (PCP 0.6) não existe.
- **`apply_migration` pede confirmação e ela vence em 10 minutos:** se voltar "expired", nada foi aplicado. Em qualquer falha, ler o banco antes de repetir.
- **`npm run tipos-banco` no Windows** marca as 28 fatias como alteradas só pela quebra de linha: olhar `git diff --stat` e desfazer as que não mudaram de conteúdo.
- **Numeração dos títulos:** ensaios desfeitos gastaram números `TP-`; o próximo salta de TP-00319 para perto de TP-00345.
- **Estoque protegido (16/12):** gravar o saldo ou o extrato por fora da função é recusado, inclusive pelo "Painel de dados" do Admin; correção de saldo se faz por Contar. Desfazer: `supabase/sql/estoque_protege_extrato_reverter.sql`.
- **Prazo:** "Registrar como já pago" (Financeiro) deixa de valer em 31/12/2026.
- **Banco (16/12, PCP 6.2 e 6.3):** seis colunas `oples.pcp_*`, gatilho `oples_medir_pcp` e o passado preenchido (desfazer: `supabase/sql/pcp_medicao_reverter.sql`).
- **Banco (16/12, PCP 4.3 e 3.3):** categorias novas em `op_devolucoes`, quatro colunas em `engenharia_desenvolvimento` e a função `pcp_pedir_desenvolvimento` (desfazer: `supabase/sql/pcp_devolucao_ao_comercial_reverter.sql` e `pcp_pedido_de_desenvolvimento_reverter.sql`; apagar as colunas perde o que foi anotado).
- **Testes de tela em horário de uso:** em 16/12, por volta das 11h, o banco mostrou picos de pedidos de navegador de teste; teste e medição nessa faixa usam `SEM_BANCO=1`.
- **Deploy:** o último publicado antes da oitava parte do 6.7 é o de `d8808313` (o conserto; antes dele `a476ab99`), em 23/12, com Deploy e Verificação verdes; **o 3.5 (`93ac452c`) foi publicado com o merge `a476ab99`, e a Verificação desse push ficou vermelha até o conserto `d8808313`, que já está no ar com Deploy e Verificação verdes**; conferir com `gh run list --branch main --limit 2`.