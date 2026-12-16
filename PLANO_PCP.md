# Plano — PCP: uma tela que ajuda a decidir e uma BOM que sai certa de primeira (15/12/2026)

> **Estado: análise feita e seis decisões do Matheus na seção 7 (cinco na entrevista e a D6 logo depois, todas em 15/12/2026). A ONDA 0 foi construída em 15/12/2026, só em código e só no computador (commitada, NÃO publicada; o item 0.6, a função do banco, ficou de fora); o resto do plano segue sem construir.** Pedido do Matheus em 15/12/2026: o mesmo método do Almoxarifado, agora na aba do PCP, e **só o plano**.
> Origem: sete especialistas (agentes, só leitura) olharam a aba por ângulos diferentes — dono do processo do PCP, interface com Almoxarifado/Compras/Logística, interface com Engenharia/Produção/Qualidade, frontend e UX, dados e banco, arquitetura de código e jornadas por pessoa —, cada um com o código e, no caso dos dados, com números do banco em 15/12/2026. **Os achados que mais pesam foram conferidos de novo no código (`arquivo:linha`) e, onde cabia, no banco (seção 2, nota de método) antes de entrar aqui;** o que ficou só como leitura do código vem marcado "hipótese".
> Nenhum dado real foi alterado, nenhuma migração aplicada, nenhum commit feito. As leituras do banco foram só `SELECT` leve, entre 14h e 15h de Brasília.
> **Correção de roteiro:** "liberar BOM para a Engenharia" **não existe mais** como caminho do dia a dia. Desde a Etapa 18e (13/10/2026) a OP nasce direto no PCP, o PCP monta a BOM e a Engenharia só recebe **pedidos de desenvolvimento**. O que sobra da aba Análise e de "Liberar BOM" em `EngenhariaTab.tsx:363-404` é caminho legado (hoje não há nenhuma OP nos status antigos).
> Toda mudança que mexa na interface com o Almoxarifado, a Produção ou o Telecom diz, no item, o que muda do lado deles. A tela do Telecom é a mesma do Almoxarifado: se uma fatia tocar nela, o manual do Telecom se atualiza no mesmo commit.

---

## 1. O quadro em dez linhas

1. A aba funciona e é pequena: **1 pessoa opera o PCP num dia útil** (média de 1,1, no máximo 2; só 6 dos 26 usuários ativos têm a aba), com cerca de 32 eventos por dia útil (em 90 dias: 455 BOMs configuradas, ~400 liberações de kiting e ~320 liberações à Produção). O ganho está em **tirar clique repetido e erro de BOM**, não em dividir trabalho.
2. **A fila está de cabeça para baixo:** a triagem ordena pela OP mais nova (`PCPTab.tsx:169`), sem cliente, sem "atrasada" e sem "há N dias no PCP". Das 45 OPs esperando o PCP hoje, **36 (80%) já passaram de 48 h** e 4 têm o prazo de entrega vencido; a Produção, ao contrário, ordena pela data e tem isso escrito (`ProducaoKanban.tsx:52-62`).
3. **O PCP não é avisado de nada:** OP nova, OP reenviada pelo Comercial, "Recebi" do Almoxarifado, desenvolvimento entregue. O aviso por WhatsApp saiu em 26/11/2026 e não ficou nada no lugar além da tela aberta; o Início não tem contador do PCP (`InicioTab.tsx:190-194`).
4. **A BOM sai curta ou errada por construção:** o salvar exige **1 linha** (`ConfigurarOp.tsx:123-124`); 37% das OPs liberadas em 90 dias saíram com 1 a 4 linhas; "Jogar na BOM" **soma por cima** (`ConfigurarOp.tsx:33-42,242`, `AplicarEstrutura.tsx:258-265`); quantidade 0 vira 1 (`OpItens.tsx:186`). O Almoxarifado devolve ao PCP **cerca de 10% das OPs liberadas** (50 devoluções em 33 OPs; a maioria "rever a BOM").
5. **As gravações do PCP não conferem a etapa nem a linha devolvida** (oito gravações: seis liberações, a Serralheria e o salvar da BOM — `PCPTab.tsx:243,280,308,338,368,509,563` e `ConfigurarOp.tsx:132`). O defeito que a Onda 0 do Almoxarifado fechou lá continua aberto aqui, e piorou: o Almoxarifado agora **reabre kit** e **devolve com categoria**, então a tela velha do PCP pode mandar à Produção uma OP cujo kit foi desfeito.
6. **A devolução é de mão única:** depois de liberar o kiting o PCP não corrige a própria BOM (só o Almoxarifado devolve a OP); a devolução **da Produção** ao PCP é um caminho à parte, sem categoria, sem registro, sem aviso e sem botão para configurar (`ProducaoTab.tsx:2653-2670`, `PCPTab.tsx:781-793`). Hoje isso é raro (1 caso em 90 dias), mas é um beco sem saída.
7. **O PCP não vê o que decidiria:** se o carro chegou, se a viagem da adaptação externa foi aprovada (a Produção esconde a OP até lá, `ProducaoTab.tsx:2336-2349`), se há serviço de terceiro marcado e sem pedido, se o veículo tem estrutura (**25 de 67 veículos vendidos em 90 dias não têm nenhuma, 42% das OPs**), se o material do kit existe (só 7% das linhas de BOM tocam item com controle de estoque).
8. **O relógio e o indicador do PCP são frágeis:** a conta de horas úteis não conhece feriado nem férias coletivas (`utils/horasUteis.ts:14`, e a do banco também); o indicador do Dashboard é a **média de todas as OPs de todos os tempos**, sem janela nem limite (`DashboardTab.tsx:1061-1078`); a mediana real é **77 h úteis** contra uma meta de 24 h; a embalagem em lote não grava o tempo (`PCPTab.tsx:336-340`); 31% das OPs liberadas nem têm a data de chegada ao PCP.
9. **Pedidos a vizinhos saem sem prazo:** o pedido de desenvolvimento à Engenharia tem prazo e prioridade só como texto livre (`SolicitarDesenvolvimento.tsx:141-146`) e não avisa ninguém; a demanda de fabricação (Chicotes e Serralheria) sai "Média" e sem prazo; o kiting abre pedidos de compra "OP parada" sem prévia, mesmo para carro que ainda nem chegou.
10. **O código é um componente só** (`PCPTab.tsx`, 1.238 linhas, cerca de 30 `useState`, 26 `alert(`, 9 gravações dentro, 40 commits desde 01/10) e as regras do dia a dia (BOM, pendências, relógio, triagem) **quase não têm teste**: o `conferir` roda só o teste do preço. A tela lê **1,1 MB por ciclo** de 30 s (≈ 160 a 175 MB por hora por aba aberta) e o índice de pendências lê todo o histórico.

---

## 2. Números reais (banco, 15/12/2026; janelas de 90 dias, salvo dito)

> **Nota de método.** 38 consultas do especialista de dados (uma por vez, só `SELECT` leve, todas no arquivo de notas `pcp_5_dados.md`, que as repete) **mais 6 consultas minhas** às 14h44 de Brasília: marcadas "(minha leitura)". "Viva" = OP não excluída. **Horas úteis** = a conta do banco (seg a sex, 8h às 17h45, 9,75 h por dia, **sem feriado**). O que não deu para medir está no fim da seção.

| Assunto | Número |
|---|---|
| OPs vivas | 701. Faturado 365; Aguardando Início de Produção 138; Faturado e Disponível 59; **Em Espera PCP 45**; Aguardando Liberação Comercial 25; Aguardando Cotação de Frete 18; **Aguardando Almox 17**; Aguardando Serviço de Terceiro 14; Em Produção 10; Aguardando CQ 5; Aguarda Emissão NF 4; Devolvida Comercial 1 |
| Etapas vazias hoje | "Devolvida PCP", "Kit OK - Aguardando PCP", "Retrabalho" e pausadas pelo Comercial: **0** (e nenhuma OP nos status antigos da Engenharia) |
| Fila do PCP hoje | 45 OPs (43 Ostensiva, 2 Discreta; 42 adaptação na matriz, 3 envio com adaptação de terceiro; todas com veículo do catálogo). Idade desde a chegada: mediana 4,0 d, média 4,5 d, máxima 26 d; **36 acima de 48 h corridas**; 2 acima de 15 d; 0 acima de 30 d; 4 com prazo de entrega vencido. `status_bom` nulo nas 45 |
| O que o PCP já tem pronto na fila | 6 das 45 já têm `bom_itens` preenchida e `status_bom` nulo: ou a BOM pré-calculada pelo Comercial, ou a lista que ficou de uma devolução ao PCP (a devolução zera o `status_bom` e mantém a lista, `DevolverOp.tsx:71`) — (minha leitura; não separei as duas origens) |
| Perguntas sobre o carro (as 45) | 38 das 45 têm pelo menos uma sem resposta (limite superior: a conta não aplica as condições "só se…") |
| **Tempo no PCP, OPs liberadas** | Conta oficial (`tempo_pcp_horas`, horas úteis, n = 315): **mediana 77,1 h** (≈ 8 dias úteis); p75 181,6 h; **p90 351,9 h** (≈ 36 dias úteis); máximo 458,1 h; **207 (66%) acima de 48 h** |
| Em horas corridas | n = 264 (de 382 liberadas): mediana 230,6 h (9,6 d); p90 1.064,9 h |
| **As duas esperas, separadas (pelo histórico)** | **1ª perna** (chegar → Almoxarifado, n = 224): mediana 23,1 h; **42% saem em até 1 h** (lote); 42% passam de 48 h; **24% passam de 7 dias**. **2ª perna** (Kit OK → Produção, 340 kits): mediana 1,5 h; **20% passam de 24 h e 12% de 72 h** (o PCP esperando pendência de Serralheria, compra ou chicote) |
| Mediana por tipo (h úteis, n) | Ostensiva/matriz 76,7 (117); Discreta/matriz 27,7 (42); Ostensiva/externa 96,8 (27); Reboque sem fluxo 90,7 (27); Reboque/serralheria 52,3 (21); Manutenção 19,0 (11); Rádio/adaptação 57,2 (4); Envio de Produto Vendido 1,0 (14); Venda para Envio sem tempo gravado (42) |
| Sem relógio | **118 de 382 liberadas (31%) sem `data_chegada_pcp`** (Reboque sem fluxo 27, Ostensiva sem fluxo 19, Ostensiva matriz 17, Envio de Produto Vendido 14, Venda para Envio 12…); 61 OPs hoje em Almoxarifado, Início de Produção ou Em Produção sem a data; `data_liberacao_pcp` anterior à chegada: 0 |
| Chegam × saem por semana | Chegam: 9 a 38 em semana normal; picos de 90 (12/10, migração Engenharia → PCP) e 69 (07/12, 39 de lote). Saem: 3 a 35 por semana (com um pico de 92 em 19/10). **A fila não cresce: o problema é a cauda longa de espera**, não a vazão |
| Devoluções ao PCP | **50 eventos em 33 OPs** (cerca de 10% das 342 OPs liberadas ao Almoxarifado; o plano do Almoxarifado dizia 13% dos kits, outro denominador); **14 OPs voltaram 2 ou mais vezes**; máximo 3. Todas com o texto "Devolvida ao PCP para rever a BOM. Motivo: …" |
| Motivo (palavra-chave; se sobrepõem) | falta, estoque ou compra 14; item a incluir 10; item, código ou quantidade 7; desenvolvimento ou projeto 7; veículo ou estrutura 5; sem motivo 0 |
| Volta a sair do PCP | mediana 0,8 h; p90 68,6 h; máximo 263 h; 1 das 50 ainda não voltou |
| Outras saídas do PCP | devolvidas ao Comercial 18 eventos; à Engenharia 13 (11 OPs); "Devolvida PCP" vinda da **Produção**: **1** em 90 dias. `op_devolucoes` tem 0 linhas (a tabela é de hoje) |
| **BOM das OPs liberadas** (n = 339) | vazia 59 (17%; 47 são tipos que seguem sem BOM por regra: Reboque sem fluxo 27 de 27, Envio de Produto Vendido 14 de 14, Discreta sem fluxo 6 de 6; **8 são Venda para Envio (5 de 42) ou Ostensiva na matriz (3 de 117)**; os 4 restantes não foram classificados na leitura); **1 a 4 linhas 127 (37%)**; 5 a 14: 37; 15 a 39: 84; 40 ou mais: 32; mediana 3 linhas; máximo 75 |
| Sem código | 39 linhas em 28 OPs (8%); 135 das 339 liberadas (40%) sem veículo do catálogo |
| **Estrutura do veículo** | Catálogo: 77 veículos, 44 com estrutura. Vendidos em 90 dias: **25 de 67 veículos sem estrutura nenhuma, 133 de 318 OPs (42%)** |
| "Observações para o Almoxarifado" | `obs_liberacao_bom` preenchida em **4 de 365** BOMs liberadas em 90 dias (1%); 96 no total — (minha leitura) |
| Pedidos de desenvolvimento do PCP | 6 em 90 dias (3 abertos, idade mediana 22,2 d; 3 concluídos em 6,0 d); 9 itens; **0 com espera de material** |
| Fabricação interna | Tabela `ofis` vazia (a fabricação mora em `demandas_setoriais`). Chicotes (origem estoque automático): 136 concluídas em 90 dias, mediana 3,0 d, p90 26,9 d; 5 pendentes. Serralheria: 29 concluídas (um lote só) e 1 de origem PCP em andamento há 109 d |
| Demandas abertas ao Compras (PCP/estoque) | 298, idade mediana 35,1 d; **só 42 citam OP**, 22 em OP viva, 8 em OP já encerrada; `opl_id` preenchido em 0 |
| Lotes | 210 vendas em 90 dias; 29 são lote (14%) mas **226 de 407 OPs (56%) estão em lote**; mediana de 4 unidades, máximo 39; 8 lotes com 10 ou mais |
| O que o PCP faz (setor "PCP" no histórico, 90 dias) | BOM configurada 455 (267 OPs); liberou pendência 315; liberada para Produção 284 + 39 em lote; liberado para kiting 220 + 177 em lote; demanda de fabricação aberta 70; sanou pendência 56; devolvida ao Almoxarifado 19, ao Comercial 18, à Engenharia 13; pediu desenvolvimento 9. 55 dias úteis com evento: média 31,8 por dia, mediana 21, **máximo 186** (liberação em lote) |
| Reservas de estoque | 563 criadas em 90 dias em 145 OPs; das 17 OPs em Almoxarifado, **12 têm reserva e 5 não** |
| Peso da leitura | `oples select *` das 5 etapas: 62 OPs, **1,11 MB por leitura** (17.861 bytes de JSON por OP; no banco 5.284). Índice de pendências: 301 linhas, ≈ 158 KB, **sem filtrar OP viva**. Ciclo todo: ≈ 11 a 12 pedidos e 1,3 a 1,5 MB; a cada 30 s com a aba à vista (`PCPTab.tsx:150`) = ≈ 1.400 pedidos e ≈ 160 a 175 MB por hora por aba |
| **Hipótese que o banco derrubou** | "16 das 17 OPs em Almoxarifado estão sem `data_liberacao_almox`" **não é defeito**: todas entraram na fila (pelo histórico) entre 23/10 e 11/12, **antes** de o gatilho de medição ser aplicado (migração de 15/12 às 00h42 UTC); nenhuma entrou depois — (minha leitura). A fila usa a data de liberação do PCP como reserva (`AlmoxFila.ts:39`) |
| **Hipótese que o banco enfraqueceu** | "A devolução ao PCP não limpa `status_almox`": hoje **0 das 45** OPs em Em Espera PCP têm `status_almox` preenchido — (minha leitura). A leitura do código (`DevolverOp.tsx:68`, só limpa para o Almoxarifado) continua valendo; falta é caso real |

**O que não deu para medir:** quem segurava a OP em cada hora (o tempo do PCP junta trabalho, espera de carro, de Comercial, de Engenharia e de compra); a causa da devolução por categoria (a tabela é de hoje: só texto livre); quantas vezes a quantidade dobrou por "Jogar na BOM" (não há rastro; a conta de dobrar existe no código, a frequência é hipótese); quantas OPs foram abertas na janela Configurar (só se grava o "salvar"); o peso real na rede (só o JSON bruto); quantas OPs de adaptação chegam **sem prazo** (a medição ficou para a lista da seção 8).

---

## 3. Achados consolidados (quem achou: PRO dono do processo, INT-A interface Almoxarifado/Compras/Logística, INT-E interface Engenharia/Produção/CQ, FE frontend, DAD dados, ARQ arquitetura, JOR jornadas)

**A. A fila não ajuda a decidir** [PRO, FE, INT-A, JOR, DAD]
- Ordem `data_entrada` decrescente (`PCPTab.tsx:169`); a coluna "Data" é a da criação da OP, não a da chegada ao PCP (`:755`); a previsão de entrega é texto puro; não há cliente, "atrasada" nem "no PCP há N dias", embora `tempoDoPcp` exista. Onze colunas (`:729-732`), três delas quase vazias (Kit Almox, Pendência/Falta, Status).
- A faixa diz "N pedem ação" (`nTriagemAgir`, `:642`) mas **não existe filtro que mostre essas N**, e a conta inclui OP pausada pelo Comercial. A OP devolvida só se destaca por um selo vermelho; não há chip "Devolvidas". Os cinco chips são de etapa e a lista mistura linha de decisão com linha só de acompanhamento ("Aguardando Almox", "Retrabalho"). Filtros e busca não estão no endereço.
- O prazo da OP de adaptação nasce vazio (é a chegada do carro + N dias, e a previsão de chegada é opcional); o Calendário não leva essa previsão ao PCP. **A informação que decidiria a ordem de ataque não está na tela do PCP.**
- A mesma OP aparece em até 4 blocos (`:918-1201`); Rádio direto e garantia entram nos totais sem ação possível; o bloco "Envio direto" (`:1152-1201`) repete a triagem; os blocos "Alertas Almoxarifado" e "Serralheria" (`:170-173`) não filtram etapa viva: OP já faturada continua listada (hipótese forte; hoje a consulta da Serralheria devolve 0 linhas).
- Ninguém avisa o PCP: OP nova, reenvio do Comercial, "Recebi" do Almoxarifado, desenvolvimento entregue, motivo de espera "Aguardando o PCP" que o Almoxarifado grava e o PCP nunca lê.

**B. As gravações do PCP não protegem o trabalho nem a OP** [INT-A, FE, ARQ, JOR, INT-E]
- Oito gravações de etapa sem `.eq('status_geral', …)` e sem `.select('id')`: produção (`PCPTab.tsx:280-285`), embalagem (`:308-313`), embalagem em lote (`:338-340`), kiting (`:368-372`), kiting em lote (`:509-513`), produção em lote (`:563-568`), Serralheria (`:243`) e o salvar da BOM (`ConfigurarOp.tsx:132-134`). Só `devolverOp` (`DevolverOp.tsx:73-77`) e `sanarPendenciaPCP` (`PCPTab.tsx:591-594`) conferem a etapa e a linha; a pausa do Comercial é barrada por `barradaPorPausa` e pelo gatilho do banco; o "Sem estrutura" confere só que a linha voltou (`ConfigurarOp.tsx:104`).
- **Efeito (leitura do código; o caso não foi reproduzido):** o banco responde "ok, 0 linhas" a OP excluída ou fora da etapa e a tela segue como se tivesse gravado: escreve histórico, reserva estoque e diz "a reserva falhou" (frase falsa). Cenário novo: o Almoxarifado reabre o kit (2.6) e o PCP, com a tela de até 30 s atrás, manda a OP à Produção com o kit aberto; dois analistas liberam o mesmo kiting e saem dois históricos e duas demandas de fabricação.
- O salvar da BOM grava a lista do momento em que a janela abriu: **sobrescreve** a de um colega, a de quando o Comercial respondeu as perguntas depois, e a de uma OP que o Almoxarifado já começou a separar (o gatilho `oples_reservas_acompanhar` ajusta as reservas sozinho). `bom_itens` é escrita por 5 caminhos sem versão.
- **Liberar kiting não é tudo-ou-nada** (`PCPTab.tsx:365-393` → reserva → pedidos de compra → demandas de fabricação): é uma sequência no navegador; no lote, OP a OP e parando na primeira falha (`:496-549`). **A janela fecha mesmo quando a liberação falha**: o `return` está dentro do `try` e o `finally` faz `setModalKiting(null)` (`:471-493`), contra o que o comentário da linha 477 diz; as marcações de fabricação se perdem.
- `oples.pendencias_kit` (as três etapas "setor concluiu / Almoxarifado recebeu / PCP liberou") é regravada **inteira** a partir de uma cópia de até 30 s (`OpPendencias.tsx:126-137`): dois setores se desfazem sem erro.
- Mensagens: 26 `alert(` no `PCPTab` (45 nos quatro arquivos do PCP: `ConfigurarOp` 10, `PedidoDesenvolvimentoPcp` 5, `SolicitarDesenvolvimento` 4), 15 `.message` crus, 0 `explicarErroDoBanco`; nove inserts de histórico sem conferir erro; os três lotes não chamam `logChange` (a borda amarela "alteração não vista" não acende); cerca de 15 textos sem acento ("LIBERAR PRODUCAO", "Acoes", "Pendencia/Falta", `:731`).
- Liberar reposição insere a OFI ou o pedido e só depois marca a solicitação, sem conferir (`:192-237`); o próprio texto pede "NÃO libere de novo". Zero uso hoje.

**C. A BOM sai errada ou incompleta** [INT-E, FE, PRO, DAD, JOR]
- **"Jogar na BOM" soma** (`AplicarEstrutura.tsx:258-265` → `somarLinhas`, `ConfigurarOp.tsx:33-42,242`): a mesma chave `pai|item` soma a quantidade. Reabrir "REVER BOM" e clicar de novo, ou clicar numa BOM que já nasceu pré-calculada pelo Comercial, **dobra** sem aviso (6 das 45 OPs da fila já têm lista). A caixa "as respostas mudaram" compara com a primeira conta da janela (`AplicarEstrutura.tsx:82-86`), não com a BOM gravada. O mecanismo está confirmado no código; **a frequência é hipótese**. Quantidade errada é a categoria nº 1 de devolução.
- **A porteira é só "pelo menos 1 linha"** (`ConfigurarOp.tsx:123-124`). Passam sem barrar: pergunta do carro sem resposta, "chicote a definir", item nunca adaptado, veículo ausente com Conjunto Elétrico, linha "não cadastrado", lote com veículos diferentes (só aviso, `:229-234`). O Almoxarifado vira a porteira — e o molde da solução já existe nele (`FaltasDaEmbalagem.ts`).
- Armadilhas silenciosas: quantidade 0 ou vazia vira 1 (`OpItens.tsx:186`); a busca da BOM não filtra item desativado; a BOM pode manter o Conjunto Elétrico como linha (hipótese: depende da categoria do item 1687). Remover uma linha pede confirmação a cada vez (`OpItens.tsx:474-478`).
- **A janela Configurar OP não protege o trabalho:** "Cancelar" fecha sem perguntar; os seis botões que mexem na BOM não têm `data-acn-altera`, então clicar fora depois de "Jogar na BOM" fecha sem perguntar (leitura de `JanelaFecharFora.ts`; falta provar no navegador); não há rascunho.
- **A janela não mostra cliente, modelo nem prazo** (só "Tipo | Chassi", `ConfigurarOp.tsx:202`); o material calculado aparece duas vezes (a lista do painel e o editor); o editor de BOM só tem mouse e linha a linha (a busca escolhe por `onMouseDown`, sem seta nem Enter; não cola planilha); `prepararBom` faz 2 a 3 consultas por item vendido, sem indicador de espera.
- **"Observações para o Almoxarifado"** vai para `obs_liberacao_bom`, **que nenhuma tela lê** (`ConfigurarOp.tsx:133,257-261`; só a Engenharia legada e a Garantia escrevem); a janela abre sempre vazia (`:73`), então "REVER BOM" + salvar apaga o texto anterior. **Uso real: 4 de 365 BOMs (1%)** — o campo quase não é usado.
- A BOM salva fica defasada quando a estrutura do veículo muda depois; "REVER BOM" não mostra a diferença contra a estrutura de hoje, embora `diferencaDeMaterial` e `aplicarDiferencaNaBom` existam (`CalculoDaEstrutura.ts:121-170`).
- "Sem estrutura" regrava `itens_vendidos` na hora, de uma cópia velha, e sobrescreve a edição que o Comercial tenha feito (`ConfigurarOp.tsx:91-113`).

**D. Estrutura do veículo e retorno à Engenharia** [INT-E, DAD, JOR]
- **37% dos veículos vendidos não têm estrutura nenhuma (42% das OPs).** O PCP só descobre ao abrir CONFIGURAR; a triagem não traz sinal de cobertura e o Comercial também não vê. `coberturaDoVeiculo` só serve à tela de Estruturas.
- **Leitura que falha engana:** `materiaisDoVeiculo` e `itensSemEstrutura` não conferem o erro (`ConfigEstrutura.ts:198-218`): o material vira `[]` e todos os itens saem "nunca adaptados", e o painel manda pedir desenvolvimento do que existe. Mesma família: `modoDoVeiculo` devolve "opcional" na falha embora `modoDoVeiculoOuErro` exista.
- **O pedido de desenvolvimento vai e volta no escuro:** prazo e prioridade são texto livre opcional ("Contexto", `SolicitarDesenvolvimento.tsx:141-146`); não há menção à Engenharia nem de volta ao PCP; o PCP só vê "Em desenvolvimento" ou "Concluído", não os itens nem a previsão (o relógio por item existe em `PedidoDesenvolvimentoPcp.tsx`); ao entregar, a BOM da OP **não se atualiza** (o PCP reabre e cai no "Jogar na BOM" que soma). A desfeita do pedido sem itens é um `delete` no navegador (`SolicitarDesenvolvimento.tsx:76-80`): uma queda deixa pedido sem itens segurando a OP.
- Nada leva ao dono da estrutura o que Almoxarifado e Produção corrigem na prática: o relatório Relatórios › Devoluções existe, mas só lê a tabela nova (vazia hoje).

**E. O que volta ao PCP** [INT-A, INT-E, JOR, PRO]
- **"Devolvida PCP" vinda da Produção é beco sem saída:** `devolverPCP` grava `obs_devolucao_producao` sem categoria, sem `op_devolucoes`, sem menção, sem soltar reserva, sem conferir etapa (`ProducaoTab.tsx:2653-2670`); a linha da triagem só dá CONFIGURAR e LIBERAR KITING a "Em Espera PCP" (`PCPTab.tsx:781-793`) e o único menu devolve ao Almoxarifado (`:1216`). **Frequência: 1 em 90 dias.**
- **O PCP não puxa a OP de volta** depois de liberar o kiting (`PCPTab.tsx:781-787`, decisão da Etapa 18, 13/10/2026): quem devolve é o Almoxarifado, e a devolução vira a estatística de "erro de BOM do Almoxarifado". A OP volta a sair do PCP em 0,8 h de mediana — correções simples.
- **A devolução ao PCP deixa rastro do kit antigo** (hipótese pelo código; 0 casos hoje): para o PCP, `devolverOp` grava `status_bom: null` mas mantém `bom_itens`, `kit_conferencia` e `status_almox` (`DevolverOp.tsx:65-71`); `podeLiberar` aceita `status_almox === 'Liberado com Pendencia'` em qualquer etapa (`PCPTab.tsx:616-620`), então o botão "LIBERAR C/ PENDENCIA" pode aparecer numa OP com a BOM zerada ou numa OP em "Retrabalho"/"Devolvida PCP", que a triagem também lê (`:168`).
- **Devolver ao Comercial é só texto** (a categoria é exigida só para o PCP e para o Telecom, `Devolucao.ts:19-24`): sem registro, sem menção; a OP some da tela do PCP e o reenvio zera o relógio sem avisá-lo (`CrmTab.tsx:3538-3542`). 18 eventos em 90 dias. A OP automática do CRM (`camposQueFaltam`) não exige prazo.
- Falta e pendência: o PCP vê texto. O bloco "Material em falta" não mostra o pedido de compra aberto nem a previsão que o Almoxarifado já vê ("Aguardando PC-…"); o checklist de pendências tem `previsao` e `detalhe` no índice (`OpPendencias.tsx`) e não os mostra; "PENDÊNCIA SANADA" é julgamento sem dado; ninguém avisa o PCP quando a OC chega ou o Almoxarifado clica "Recebi". Há três botões "sanar" com sentidos diferentes.
- Fabricação interna tem **dois caminhos**: a demanda do kiting (`demandas_avulsas`, "Média", sem prazo) e a "falta da OP" da reserva (`demandas_setoriais`); a trava contra duplicidade (`reposicaoEmAberto`) só enxerga um.

**F. Medida do PCP** [PRO, INT-A, DAD, JOR]
- A conta de horas úteis (tela e banco) **não conhece feriado nem férias coletivas**, embora o sistema já tenha feriado com período (02/12/2026) e só o relógio das tarefas o use. Toda OP no PCP na virada do ano ganha ~9,75 h por dia útil de recesso — e a do Almoxarifado também.
- O indicador do Dashboard (`DashboardTab.tsx:103,1061-1078`) é a **média de `tempo_pcp_horas` de todas as OPs de todos os tempos** (sem `.gte` nem limite: quando passar de 1.000 OPs, trunca); o rótulo diz "BOM lançado × liberação produção" enquanto o relógio começa na chegada ao PCP; **o do Almoxarifado já foi refeito para a mediana de 30 dias, o do PCP não**. Meta 24 h / tolerância 48 h sem base: 66% das OPs a passam.
- O tempo do PCP junta duas esperas diferentes (a 1ª e a 2ª perna da seção 2) e a causa de cada uma não está registrada.
- `liberarEmbalagemLote` não grava `tempo_pcp_horas` (`:336-340`, a unitária grava, `:312`); `data_liberacao_pcp` é sobrescrita nas três liberações e o Dossiê a rotula "PCP liberou"; a pausa do Comercial não é descontada (hipótese: nunca foi decidido).

**G. Entregar ao Almoxarifado e à Produção** [INT-A, INT-E, JOR]
- **LIBERAR KITING** reserva o material dos itens controlados e abre sozinho os pedidos de compra do que falta, com prioridade "OP parada" **mesmo para carro que ainda não chegou e OP sem prazo**; sem prévia; com tudo sob controle em 2027 pode abrir dezenas de pedidos de uma vez e demorar (hipótese; é o desenho que estourou o tempo em 24/11 no Almoxarifado).
- **LIBERAR PRODUÇÃO** é um clique sem conferência (só o lote pergunta). `liberarProducao` não lê `veiculo_chegou_em` nem `chassi`; o PCP não vê a previsão de chegada, a viagem aguardando aprovação (a OP some da Produção e da vista do PCP), o serviço de terceiro marcado sem pedido (`terceiros_servicos` não entra em nenhuma pendência), nem a espera de desenvolvimento.
- Lote: uma unidade sem BOM trava o "KITING (N)" inteiro (`:411-419`); o menu do lote só tem "Resumo" (`:899-904`): devolver 30 unidades é 30 janelas; a configuração em lote não tem "marcar todas" nem agrupa por venda igual. As gravações do lote são unidade a unidade.

**H. Tela, leitura e código** [FE, ARQ]
- `fetchAll` (`PCPTab.tsx:150,167-176`): `oples.select('*')` das cinco etapas a cada 30 s (a regra do projeto é 1 consulta por minuto sem motivo escrito), `almox_fila_marcas` não é usada, `op_devolucoes` é lida inteira (`limit(2000)`), o índice de pendências lê todo o histórico e depois `.in('id', ids)` com todo id que já teve pendência (168 ids ≈ 6,5 KB de URL), sem guarda de resposta velha; `loading` nasce `false` (`:96`), então o "Nenhuma OP em triagem PCP." (`:726`) pode aparecer antes de carregar e contradiz a faixa de erro (hipótese; não vista na tela).
- Regras duplicadas e já divergentes: `isEnvioDireto` em 3 lugares, chave da linha da BOM em ≥ 8, número-base do lote em ≥ 14 (apesar de `baseOplDe` em `OpLotes`), "quem é o PCP" para aviso em 3 implementações, a lista de etapas em ≥ 10 arquivos; `data_chegada_pcp` tem três papéis e é escrita em 6 lugares.
- Testes: as regras puras da triagem, da BOM (`montarMaterial`, `avaliarRegras`, `somarLinhas`, `aplicarDiferencaNaBom`, `sugerirBom`, `BomEmArvore`) e das pendências (`OpPendencias`) **não têm nenhum teste**; os testes de regra estão em `.mjs` à mão, fora do `conferir`; o tamanho da janela Configurar em 1366 px nunca foi medido (não há `pcp_medir` em `ferramentas/auditoria_layout/`).
- Tipos: `Livre` ≈ 180 nos arquivos do PCP (a linha da BOM, o objeto central, é `Livre` em 5 arquivos); `LinkOpl` é um `<span onClick>` sem teclado (vale para 11 telas).
- Churn: `PCPTab` 40 commits desde 01/10 (25 desde 15/11), `OpItens` 33; 20 dos 40 commits do `PCPTab` mexeram junto no `AlmoxarifadoTab` (contagem minha): **uma sessão por vez nesses arquivos**.

---

## 4. Decisões já tomadas: o plano as respeita; as REVISÕES pedem OK (seção 7)

**Respeitadas (não mexer):** a OP nasce no PCP e o PCP monta a BOM (Etapa 18e, 13/10/2026); fabricação interna é **sugestão, nada vem marcado** (21/09); Kit 100% travado por pendência com a saída "Liberar c/ pendência"; a Serralheria não trava o kit; "Recebi" em três etapas (setor conclui, Almoxarifado recebe, PCP libera); o PCP **só avisa** a pendência sanada e quem fecha o kit é o Almoxarifado (5.6, 14/12); reserva na liberação do PCP (25/09); o relógio do PCP desconta a fila do Almoxarifado (D3 do plano do Almoxarifado, 11/12); devolução com categoria sem recomeçar a data de chegada (D5); "Sem estrutura" é decisão do PCP e o Conjunto Elétrico nunca leva a marca (29/10 e 04/11); BOM plana no banco, em árvore só no editor; Rádio sem veículo e OP só de serviço de terceiro pulam o PCP; a OP só nasce completa (03/12); a pausa do Comercial e a troca de fluxo (até o kit fechar); aviso novo só por Menções ou painel Avisos, nunca WhatsApp (26/11); alerta novo é vermelho; leitura recusada nunca vale como vazio; `intervaloVisivel`; o PCP não filtra por empresa; o vocabulário de `status_geral` e `status_almox` não muda.

**Revisões que o plano propõe (cada uma só com o seu OK; a situação de cada uma está na seção 7):**
- **R1.** "Configurar só em Em Espera PCP" (Etapa 18b/18e, 13/10/2026) — o PCP puxa a OP de volta enquanto o Almoxarifado não começou. **Aprovada pelo Matheus em 15/12/2026 (D3).**
- **R2.** O relógio do PCP: feriados e férias coletivas contam; a pausa do Comercial é descontada; o indicador passa à mediana dos últimos 30 dias em dois degraus. **Aprovada pelo Matheus em 15/12/2026 (D6); ver a ressalva da seção 7 sobre o que a pergunta nomeou.**
- **R3.** Estender a D5 (devolução com categoria, `Devolucao.ts:19-24`) à **Produção** e ao **PCP → Comercial**. **D7 aprovada em 16/12/2026 (item 4.2); D8 em aberto.**
- **R4.** "Pendência em três etapas" (21/09/2026): se o intervalo "Recebi" → "PCP liberou" for só carimbo, liberar sozinho quando o Almoxarifado confirma. **Só depois de medir (D13).**
- **R5.** "OP parada" nos pedidos automáticos do kiting só para OP com carro ou prazo. **Em aberto (D11).**
- **R6.** Quem cadastra a estrutura do veículo: a decisão de 12/10/2026 diz a Engenharia, e a tela deixa o PCP editar também (`ConfigEstruturaTela.tsx:90`: "a Engenharia entra junto do PCP"). **Em aberto (D12).**
- **R7.** A regra "bloco que só acompanha abre recolhido" (Etapa 9) nunca foi confirmada com o pessoal; as abas no PCP (D14) mudariam o desenho.

---

## 5. O plano, em ondas

Esforço: **P** pequeno, **M** médio, **G** grande. Cada item diz o que prova que ficou pronto. Onda que mexe em gravação roda os testes de navegador **fora do horário**; o que tocar função, política, gatilho ou índice passa pelo **ensaio de custo** e pelo `/saude-banco`. **Regra nova do PCP nasce como teste de regra no Vitest** (regra 6 do `CLAUDE.md`), com a conta feita à mão e dado inventado; o que o Almoxarifado fez (regras puras em `.ts` + `plantar_defeitos_*.mjs`) é o molde. Código novo nasce sem `Livre`; onde se mexe na parte, o `Livre` dela sai.

### Onda 0 — Proteger o trabalho e as OPs (não muda o desenho da tela)
> **Feito em 15/12/2026 (código, sem publicar):** 0.1 a 0.5 e 0.7. O que mudou: toda liberação do PCP (produção, embalagem, kiting, os três lotes e a Serralheria) e o salvar da BOM só valem se a OP ainda está na etapa da tela e confere a linha devolvida (`PcpSeguroDados.ts`, regras em `PcpSeguro.ts`); a reserva de estoque e o pedido só vêm depois da gravação confirmada; clique duplo nos lotes e na reposição não grava duas vezes (a mesma trava do Almoxarifado); a janela do kiting só fecha quando todas as unidades saíram (a unidade já movida por outra pessoa é pulada) e a demanda de fabricação só nasce para as que saíram; a Configurar OP pergunta antes de fechar com a BOM mexida e antes de substituir uma BOM que outra pessoa mudou, e o "Jogar na BOM" avisa antes de dobrar quantidades; os 26 `alert()` do PCP e os da Configurar OP viraram avisos com tom (o resumo de "faltou material e N pedidos" fica numa faixa até o "Entendi"); a devolução ao PCP limpa a marca do kit antigo e o botão de liberar produção só aparece com a etapa coerente. Testes: `teste_pcp_seguro_regras.mjs` (33), `plantar_defeitos_pcp_seguro.mjs` (67 defeitos, todos pegos), `teste_pcp_onda0.cjs` (navegador, 42, dados inventados e gravação bloqueada) e `src/__tests__/regras/pcp_seguro.test.ts` (Vitest). **Decisões minhas, a confirmar:** (a) liberar produção exige a etapa "Kit OK - Aguardando PCP", ou "Aguardando Almox" com a pendência (antes a marca valia em qualquer etapa); (b) o lote do kiting que encontra uma unidade já movida a pula e segue com as outras, enquanto o erro do banco para o lote; (c) a "BOM a rever" da devolução é o `status_bom` nulo que já existia, com a lista antiga como ponto de partida; (d) o embalar em lote continua sem gravar `tempo_pcp_horas` (é métrica, não proteção: fica para a Onda 6). **Falta: 0.6 (função do banco `op_pendencia_marcar`, só fora do pico) e publicar.**
O mesmo que a Onda 0 do Almoxarifado fez lá. **Recomendo que seja a primeira**: corrige risco real, é barata e tem uma interação nova com a Onda 2 do Almoxarifado (reabrir kit).
- **0.1** Conferir a etapa e a linha devolvida em todas as gravações do PCP (as oito da seção 3-B, o salvar da BOM incluído): `.eq('status_geral', antes).select('id')`, "a OP mudou, nada foi gravado" no lugar de "liberado"; **reservar estoque, abrir pedido e demanda só depois da gravação confirmada**; `rodarUmaVez` nos três lotes e na reposição; no salvar da BOM, reler a OP e **perguntar se a BOM mudou** desde que a janela abriu. `rodarUmaVez`, `FRASE_OP_MUDOU` e `deveConferirEtapa` saem do `AlmoxarifadoSeguro.ts` para um módulo comum. Prova: regras com defeitos plantados + navegador com OP que muda de etapa e clique duplo de verdade (gravação simulada com "0 linhas"). Vizinhos: o Almoxarifado passa a importar as mesmas funções; o "Reabrir meu kit" ganha a proteção que faltava. [M]
- **0.2** A janela Configurar OP protege o trabalho: "Cancelar" e clicar fora perguntam quando a BOM foi mexida; `data-acn-altera` nos botões que mexem na BOM; "Jogar na BOM" avisa antes de somar; rascunho opcional. Vizinho: o `BomEditor` também é usado na Engenharia (legado). [P]
- **0.3** "Liberar kiting" não fecha a janela quando a liberação falha; a demanda de fabricação só nasce para as unidades que saíram; "procurando o que se fabrica aqui…" enquanto a sugestão chega. [P]
- **0.4** Mensagens: `mostrarAviso` com tom explícito no lugar dos 26 `alert(`, `explicarErroDoBanco` nos 15 `.message`, o resumo "faltou material e N pedidos foram abertos sozinhos" vira faixa fixa até o "Entendi"; erro de histórico mostrado; acentos nos textos de tela (**não** nos valores de status). [P/M]
- **0.5** Higiene da devolução ao PCP: `devolverOp(pcp)` limpa `status_almox` e `obs_almox` do kit antigo e marca a BOM "a rever"; `podeLiberar` passa a exigir a etapa coerente (`PCPTab.tsx:616-620`). Hoje 0 casos: é barato e fecha o caminho. [P]
- **0.6** `pendencias_kit` sem atualização perdida: função do banco `op_pendencia_marcar` (troca só a chave da pendência, sob trava); o formato da coluna não muda. Prova: `_teste.sql` com duas marcações concorrentes. Vizinhos: o "Recebi" do Almoxarifado e a Produção leem a mesma coluna. [M]
- **0.7** Testes: `teste_pcp_seguro_regras` + `plantar_defeitos_pcp_seguro` + `teste_pcp_onda0.cjs` (navegador, gravação bloqueada). As regras puras que entram em `.tsx` hoje (triagem, `podeLiberar`, `somarLinhas`, `bomPreenchida`) passam a `.ts` para o teste carregá-las. [M]

### Onda 1 — A fila passa a ajudar a decidir (decidida em D1, D4)
> **Feito em 15 e 16/12/2026 e publicado em 16/12 com o OK do Matheus:** 1.1 a 1.7. Triagem por prazo (vencidas primeiro, "mais antigas no PCP" a um clique), filtros e ordem no endereço, 8 colunas com o carro na linha, busca com "/" e a OP pelo teclado (`PcpFila.ts`); leitura leve (só as OPs que mudaram, de 30 s para 1 minuto, "N OPs novas" sem empurrar a lista; antes da mudança a triagem pesava cerca de 1 MB por leitura, depois só as marcas, ≈ 5 KB, quando nada muda); "Motivo da espera" com lista fixa e "BOM por/em" (colunas e gatilho **já aplicados no banco**, `supabase/sql/pcp_motivo_espera.sql`); o número de OPs esperando no menu e no Início (`PcpEspera.ts`) e o aviso diário no painel Avisos (`supabase/sql/pcp_aviso_de_espera.sql`, **ligado no banco em 16/12**: vai aos responsáveis do PCP e a quem tem a aba, na rotina das 8h de segunda a sexta; desfazer: `pcp_aviso_de_espera_reverter.sql`). **Decisões minhas, a confirmar:** (a) a lista dos motivos de espera; (b) "Faltam configurar" é o "Sem BOM" deste plano; (c) o filtro de partida segue "Todas"; (d) "mais antigas" conta o tempo no PCP, sem o tempo na fila do Almoxarifado; (e) chassi e placa só são cobrados depois da chegada ou da previsão vencida; (f) o limite do aviso é a tolerância de 48 h úteis, um aviso por dia útil, só quando há OP acima dela; (g) o número do menu não entra na contagem do botão do menu (☰). **Ficou de fora:** 1.8 (espera a conversa com o pessoal e a D14) e a paginação do índice de pendências (≈ 360 linhas, longe do teto de 1.000).
- **1.1** (D1) Triagem por prazo: colunas **Cliente** (sob a OP), **Prazo** (selo de atrasada) e **"No PCP há N dias"** (`tempoDoPcp`, vermelho acima da tolerância); sai a coluna "Data"; ordem padrão **vencidas primeiro, depois por prazo, OP sem prazo por último**, com "mais antigas no PCP" a um clique; no lote vale a unidade mais apertada. Reaproveita `AlmoxFila.ts` (`entradaNaFila` vira parâmetro: rodar os testes do Almoxarifado e do Telecom). Prova: ~15 regras com defeitos plantados + navegador + `auditoria_layout` em 7 tamanhos. [M]
- **1.2** Chips novos no endereço (`useFiltroNoEndereco`, `#/pcp?fila=…&ordem=…`): **Pedem ação · Devolvidas · Sem BOM · Pausadas · Envio direto**, com "Mostrar todas"; a OP pausada sai de "pedem ação" (`:642`) e conta à parte. [P/M]
- **1.3** Menos colunas: BOM, Kit, Pendência e Status viram uma "Situação"; o texto do Almoxarifado só quando existe; os "⚠️ sem chassi/placa" só quando o carro já devia ter chegado; **"Carro chega/chegou em dd/mm"** na linha (11 → 8 colunas). [P]
- **1.4** Leitura leve: 60 s com o motivo escrito (uma pessoa só opera o PCP), só as colunas usadas, `almox_fila_marcas` (já aceita qualquer lista de etapas), guarda de resposta velha, "N OPs novas — atualizar" sem pular a lista, `loading` inicial verdadeiro, índice de pendências só das OPs vivas e paginado, blocos filtrados por etapa viva. Meta: de 1,3 a 1,5 MB por ciclo para algumas centenas de KB. Prova: medição antes e depois + `/saude-banco`. Vizinhos: Almoxarifado e Telecom compartilham o `indicePendencias`. [M]
- **1.5** (D4) **Avisar o PCP:** contador "N OPs esperando o PCP, a mais antiga há X dias" no Início e no menu, e **um aviso por dia no painel Avisos** quando passa de um limite (fonte nova do Calendário integrado, na regra da linha dele); OP devolvida pelo Almoxarifado e reenviada pelo Comercial entram na contagem; lote de 40 OPs é um aviso, não 40. Vizinhos: Início, Avisos, CRM (o reenvio). [M]
- **1.6** Atalho "/" para a busca (`AtalhoDaBusca.ts`, o campo já tem `data-busca-fila`) e `LinkOpl` por teclado (11 telas: testar em todas). [P]
- **1.7** **"Motivo da espera do PCP"** com lista fixa (aguardando o carro, aguardando o Comercial responder, aguardando a Engenharia, aguardando material…) no padrão da Onda 3.2 do Almoxarifado, e "BOM por/em" na linha: dá rastro na passagem de turno e **causa à cauda longa** (24% passam de 7 dias, hoje sem motivo registrado). Some sozinho quando a OP sai do PCP. [M]
- **1.8** Blocos de baixo: recorte de etapa viva; "Envio direto" vira filtro; separar as duas trilhas de `serralheria_status`; um bloco "Acompanhando (sem ação)" para OP liberada e ainda não iniciada, devolvida ao Comercial e Rádio direto. **Abas no PCP (Triagem · Falta e pendências · Reposição e Serralheria · Envio direto · Demandas) só com a sua resposta (D14).** [P/M]

### Onda 2 — Configurar OP e a BOM (a porteira, decidida em D2)
> **2.1 e 2.2 feitos e publicados em 16/12/2026 (nada mudou no banco):** "Jogar na BOM" acrescenta só o que falta do material calculado (o botão vira "Completar a BOM (faltam N)", some quando a BOM já tem tudo e avisa o que está a mais); a lista que veio pronta (venda ou cópia) pede conferência; a porteira (`FaltasDaBom.ts`) barra lista vazia, quantidade em branco ou zero, item desativado e Conjunto Elétrico como linha, no Salvar (linha "Falta: …" ao lado) e de novo no "Liberar kiting" relendo a BOM gravada (`FaltasDaBomDados.ts`); o resto (pergunta sem resposta, chicote a definir, item nunca adaptado, item sem código, venda com Conjunto e OP sem veículo) só avisa e deixa salvar; a busca de item deixou de oferecer desativados (vale em todas as telas que a usam). **Decisões minhas, a confirmar:** (a) "OP com Conjunto e veículo sem material" só AVISA (a D2 não a listava como bloqueio, e barrar travaria os carros sem estrutura); (b) o que já está em outra linha do mesmo item conta antes de acrescentar; (c) o que está a mais é só apontado, nunca tirado sozinho. Na ligação, nenhuma das 46 OPs em espera seria barrada. Falta: 2.3 a 2.6.
- **2.1** **"Jogar na BOM" idempotente:** compara com a BOM da janela por `pai|item`; "a BOM já tem estas N linhas"; o botão vira "Conferir BOM com a estrutura" e aplica só a diferença (`aplicarDiferencaNaBom`); a BOM pré-calculada pelo Comercial aparece como "calculada pelo vendedor — conferir". Prova: teste de regra "duas vezes não dobra" com defeito plantado + cena com BOM pré-calculada. Vizinho: o Almoxarifado recebe menos "quantidade errada". [P]
- **2.2** (D2) **Porteira "Falta: …":** função pura `faltasDaBom` no molde de `FaltasDaEmbalagem.ts`, uma linha ao lado do botão Salvar e a **mesma conta** em `liberarAlmox` relendo a BOM do banco. **Barra:** BOM vazia (onde a OP leva BOM), quantidade zero, vazia ou negativa (para de virar 1), item desativado (a busca nem o oferece), Conjunto Elétrico como linha, OP com Conjunto e veículo sem material. **Só avisa, e deixa liberar mesmo assim:** pergunta do carro sem resposta, "chicote a definir", item nunca adaptado sem pedido aberto, item sem código. Não vale para Rádio sem veículo. Vizinho: o Comercial passa a ver as faltas que lhe cabem. [M]
- **2.3** Topo fixo da janela com **cliente, modelo, prazo, quantidade, faixa de devolução, observações comerciais e anexos**; o material calculado em uma linha ("ver as linhas"); aviso ao salvar sem "Jogar na BOM"; "montando a lista…" em `prepararBom`. [P]
- **2.4** BOM com teclado (setas e Enter na busca, Enter na quantidade abre a próxima linha, remover sem pergunta quando a linha não foi mexida); **colar lista código;quantidade** no molde de `CargaDeSaldo` (casa pelo código, em branco não vale zero) **só se a conversa confirmar** (a lista já está em planilha?). Vizinho: `BuscaCadastro` é usado por 4 telas: testar nelas. [M]
- **2.5** "Observações para o Almoxarifado": **antes de construir, perguntar** (1% das BOMs a usam). Se ficar: abre com o texto salvo, aparece na fila e no kit do Almoxarifado ("Recado do PCP"); se não: tirar o campo. [P]
- **2.6** Lote: "marcar todas", configurar por **grupos iguais** (mesma venda e itens), "liberar só as N prontas" no kiting, **"Devolver ao Comercial" em lote** com um motivo só, "Copiar lista de outra OP" no lote. As gravações do lote em função do banco `oples_configurar_bom` (tudo ou nada) **só se a Onda 0 não bastar**. [M]

### Onda 3 — Estrutura do veículo e o retorno à Engenharia
> **3.1 e 3.2 feitos e publicados em 16/12/2026 (nada mudou no banco):** a triagem mostra, na linha, o que a estrutura do carro ainda não resolve (em vermelho: sem estrutura neste carro, N itens nunca adaptados, sem veículo do catálogo; em âmbar: perguntas sem resposta, chicote a definir) e, no lote, quantas unidades têm ponto; a lista "OPs em aberto" do Comercial mostra o mesmo, só como informação. É a conta da própria janela Configurar (`CalculoDaEstrutura`), feita uma vez por carro e venda (memória de 10 minutos; `SinaisDaEstrutura*.ts`); Rádio sem veículo e Venda para Envio ficam fora. Leitura que falha é faixa vermelha, nunca "sem estrutura" (`materiaisDoVeiculo`, `itensSemEstrutura`, `perguntasDoItem`, `perguntasDeVariosItens` e `itensAtivosDoCatalogo` agora lançam o erro; `camposQueFaltam` usa `modoDoVeiculoOuErro`). Medido: 46 OPs em espera eram 11 combinações de carro e venda. Falta: 3.3 a 3.5.
- **3.1** **Sinal de estrutura na triagem:** "veículo sem estrutura", "N itens nunca adaptados", "N perguntas sem resposta", "chicote a definir" por OP (cálculo em lote por veículo, com cache), o Comercial vê o mesmo sinal como informação; entra no ensaio de custo. Não vale para Rádio sem veículo. [M]
- **3.2** Higiene de leitura (decide se "sem estrutura" é verdade ou leitura que falhou): `materiaisDoVeiculo` e `itensSemEstrutura` lançam o erro; `camposQueFaltam` usa `modoDoVeiculoOuErro`; `itensAtivosDoCatalogo` não devolve lista parcial calada. Prova: defeito plantado "a leitura falha e vira todos sem estrutura". [P]
- **3.3** **Pedido de desenvolvimento com "preciso para"** (o prazo da OP vem pronto), prioridade ("OP parada"), responsável e **menção à Engenharia ao criar e ao PCP ao entregar cada item**; o PCP vê os itens e a previsão; a desfeita sai do navegador (função do banco tudo ou nada). Vizinho: Engenharia (a ordem de trabalho muda: perguntar antes). [M]
- **3.4** **"BOM × estrutura de hoje":** selo "BOM defasada" na triagem, diferença pronta ao reabrir e ao entregar um desenvolvimento, e a Engenharia vê quantas OPs uma regra nova afeta. Reaproveita `diferencaDeMaterial` e `aplicarDiferencaNaBom`. [M/G]
- **3.5** **Retorno ao dono da estrutura:** cartão "BOM certa de primeira" (devolvidas ÷ liberadas, 30 dias, por categoria) e relatório mensal por veículo e item (usa `op_devolucoes`, que vai enchendo a partir de hoje). [P/M]

### Onda 4 — O que volta ao PCP
> **4.1 feito e publicado em 16/12/2026:** menu ⋯ da OP (ou do lote), "Puxar de volta para o PCP", com motivo. A função do banco `op_puxar_para_o_pcp` faz tudo ou nada (volta a "Em Espera PCP" com a BOM a rever, solta a reserva, registra a devolução "O PCP corrigiu" e o histórico) e é ela que decide se o kit começou: itens separados salvos, falta ou pendência apontada, parte de um setor ou embalada, ou material que saiu do estoque e não voltou. Se começou, nada muda e a tela oferece mandar o pedido (Menção e andamento) a quem separa. Quem recebe: o responsável cadastrado do setor; sem ele, o perfil Almoxarifado ou a aba Telecom. A categoria nova entra no relatório de devoluções e não conta no "Devolvida N×". SQL aplicado em 16/12/2026 (`supabase/sql/pcp_puxar_de_volta*.sql`, teste desfeito com 13 de 13). **Decisão minha, a confirmar:** falta apontada já conta como "começou".
> **4.2 feito em 16/12/2026 (D7: sim):** a Produção e a Instalação do Telecom devolvem pela mesma janela do Almoxarifado (categoria, registro em `op_devolucoes`, aviso ao PCP em Menções), antes de começar, em produção e no retrabalho. Categorias novas "O carro não chegou" (só na OP que ainda não começou e cujo carro vem à fábrica) e "Peça não instala". **Decisões do Matheus:** "o carro não chegou" volta a "Kit OK - Aguardando PCP" sem mexer na lista, no kit nem na reserva; os outros motivos voltam a "Em Espera PCP" com a lista a rever. O relatório por veículo conta a Produção (e a frase antiga dela, "Devolvida para PCP"). Os botões na linha "Devolvida PCP" não foram precisos: a devolução agora cai em "Em Espera PCP", que já os tem, e não há OP parada em "Devolvida PCP". SQL `supabase/sql/pcp_devolucao_da_producao*.sql` (aplicado; ensaio desfeito 12 de 12). **Limite a saber:** o tempo que a OP passou na fila e na produção conta como tempo do PCP na próxima liberação (o item 6.3 conserta).
> **4.6 feito em 16/12/2026 (nada mudou no banco; publicado em 16/12):** na triagem, a OP "Em Espera PCP" com lista que o estoque LIVRE não cobre leva o selo vermelho "Estoque não cobre: …" (só item sob controle de estoque; a dica diz quanto precisa e quanto há livre); o bloco de falta mostra "Aguardando PC-…, prev." por OP. **Decisão minha, a confirmar:** no PCP o sinal conta o estoque LIVRE (fora o reservado a outras OPs), e não o da prateleira como no Almoxarifado, porque é a conta que o kiting usa para pedir. Relê quando a lista muda ou a cada 5 minutos; leitura recusada vira faixa vermelha.
- **4.1** (D3) **"Puxar de volta" pelo PCP** enquanto o Almoxarifado não começou o kit: função do banco tudo ou nada (volta a "Em Espera PCP", solta a reserva, grava a categoria nova "O PCP corrigiu" e avisa o Almoxarifado); se o kit já começou, vira um **pedido ao Almoxarifado**. Prova: teste do banco (desfeito) + navegador. Vizinho: Almoxarifado (a fila e o relatório de devoluções). [M]
- **4.2** **Uma porta só para devolver ao PCP** (D7): a Produção e o retrabalho do CQ passam por `devolverOp` (categoria, `op_devolucoes`, menção, soltar reserva), com categorias novas ("carro não chegou", "peça não instala"); a linha "Devolvida PCP" ganha CONFIGURAR e LIBERAR KITING; o relatório conta a Produção. Vizinhos: Produção, Qualidade. Barato porque reaproveita; **não é urgente** (1 caso em 90 dias). [P/M]
> **4.3 feito em 16/12/2026 (ainda não publicado):** o PCP devolve ao Comercial com a lista própria (dado errado na venda, falta o veículo, falta prazo ou previsão do carro, outro), com registro em `op_devolucoes`, andamento e menção ao vendedor; a triagem tem o chip "Aguardando o Comercial" (as que o PCP devolveu e não voltaram, a mais antiga primeiro, com motivo, quando e quem); quando o Comercial reenvia, o PCP é mencionado com o que tinha apontado. O relatório por veículo continua contando só as voltas ao PCP. SQL `supabase/sql/pcp_devolucao_ao_comercial*.sql` (aplicado; ensaio desfeito 5 de 5).
- **4.3** (D8) **Devolução do PCP ao Comercial** com categoria, registro e menção; chip "Aguardando o Comercial" na triagem e aviso ao PCP no reenvio. Vizinho: CRM. [M]
- **4.4** Chip **"O que voltou"** (devolvidas N×, falta, pendência, kit reaberto, "Aguardando o PCP"), com motivo e idade; reusa dados já lidos. [M]
- **4.5** Pendências com previsão e "esperando quem" (o índice já traz); **menção ao PCP quando uma pendência fica "pronta para liberar"** (OC recebida ou "Recebi"); botões com nomes diferentes ("Avisar o Almox: material chegou", "Liberar pendência para a produção"). Vizinhos: Logística e Almoxarifado (o recebimento dispara o aviso). [P/M]
- **4.6** O bloco de falta mostra "Aguardando PC-…, prev." (reaproveita `lerAguardandoDasOps`); o **sinal de estoque** (2.4 do Almoxarifado) se estende à OP "Em Espera PCP" com BOM ("posso kitar?") — passa a valer para tudo depois da contagem de 2027 (D7 do Almoxarifado). Vizinhos: Almoxarifado, Compras, Estoque. [M]

### Onda 5 — Entregar ao Almoxarifado e à Produção
> **5.1 feito e publicado em 16/12/2026 (nada mudou no banco):** ao liberar a produção (uma OP ou o lote) a tela só pergunta quando há o que avisar: chegada do carro não registrada (adaptação na matriz), viagem aguardando aprovação (externa), serviço de terceiro marcado e sem pedido, pendências abertas; o que não se conseguiu ler é dito. O clique continua do PCP. A Produção mostra a mesma frase de chegada do carro que o PCP já mostrava na coluna Veículo (`ConferenciaDaProducao*.ts`). Falta: 5.2 a 5.5.
> **5.2 feito em 16/12/2026 (nada mudou no banco; publicado em 16/12):** a janela "Liberar kiting" diz o que o sistema vai pedir sozinho (compra ou fabricação, quantas como "OP parada", o que já está pedido) e, na lista do que é fabricado aqui, avisa "já tem demanda aberta" ou "o sistema já vai pedir: não precisa marcar". "OP parada" só com carro (chegou ou previsto) ou prazo; a demanda de fabricação leva o prazo mais próximo e a prioridade Alta quando há carro ou prazo; o pedido automático passa a enxergar a demanda aberta à mão. **Defeito corrigido junto:** o pedido automático do kiting saía sem o prazo da OP (a leitura só trazia número e lista); nenhum pedido real saiu assim. A prévia repete a conta do `Estoque.tsx` em `PreviaDoKiting.ts`: mudou uma, mudar a outra.
- **5.1** (D5) **Conferência à vista ao liberar a produção:** "Carro chegou em dd/mm" ou "carro ainda não chegou", "viagem aguardando aprovação", "terceiro marcado sem pedido", pendências abertas; **só avisa, o clique continua do PCP**. Hoje esse desencontro faz a OP sumir da vista do PCP e da Produção. Vizinho: Produção (a mesma previsão na fila). [P/M]
- **5.2** (D11) **Prévia do kiting:** "este kiting vai abrir N pedidos 'OP parada'"; a prioridade "OP parada" só quando a OP tem carro ou prazo; demandas de fabricação com o prazo da OP e a prioridade; `reposicaoEmAberto` passa a olhar também `demandas_avulsas` e a janela avisa "este chicote já tem demanda aberta". Nada vem marcado sozinho. Vizinhos: Estoque, Compras, Chicotes, Serralheria. [M]
- **5.3** **Prazo ou previsão de chegada** exigido na OP (hoje a OP automática do CRM chega sem prazo, `OpObrigatorios.ts`): **só depois de medir** quantas OPs de adaptação chegam sem prazo (D9). Vizinho: Comercial. [P]
- **5.4** Função do banco `op_pcp_liberar(p_ids, p_de, p_para)` e `estoque_reservar_para_op`, tudo ou nada, no molde de `estoque_baixar_kit` — **só se a medição mostrar necessidade** com os itens todos sob controle (2027). Prova: `_teste.sql`, ensaio de custo, lote de ~30 medido. [G]
- **5.5** Serviço de terceiro: selo "terceiro marcado, sem pedido" na triagem e no Dossiê; decidir com o pessoal se o pedido aberto trava a produção ou o CQ. [P]

### Onda 6 — Medir o PCP (relógio e indicador)
- **6.1** (D6) **Feriados e férias coletivas contam** na conta de horas úteis, no TypeScript (`utils/horasUteis.ts`) e no SQL (`horas_uteis`), lendo a tabela `feriados`; **muda também o tempo do Almoxarifado** (mesma função). **É o item que tem prazo natural: a virada do ano.** Prova: teste com feriado no meio e período de férias; `/saude-banco`. [M] **Feito em 15/12/2026:** `horas_uteis` no banco aplicada (`supabase/sql/horas_uteis_feriados.sql`, reverter e teste com 12 conferências; ~1 ms por ano de intervalo) e, na tela, `utils/horasUteis.ts` + `FeriadosDoRelogio.ts` (teste `horas_uteis_feriados.test.ts`), **no ar desde 15/12/2026** (a41f7498). Nenhum tempo já gravado foi refeito. **Falta um dado: o período das férias coletivas** — a tabela tem só o dia 21/12/2026 ("inicio das ferias coletivas"); sem a data final (Admin › Feriados › "Até"), 22 a 24 e 28 a 31/12 ainda contam como dia útil.
- **6.2** (D6) **Indicador em dois degraus:** chegada → kiting liberado (a BOM pronta) e Kit OK → produção, **mediana dos últimos 30 dias** (como a do Almoxarifado, `medianaDosKits`); o do Dashboard deixa de ser a média de todos os tempos sem janela; rótulo e metas revistas com os números (hoje mediana de 77 h úteis; 66% acima de 48 h). [M]
- **6.3** `tempo_pcp_horas` medido **por gatilho no banco** (como o do Almoxarifado): conserta a embalagem em lote sem tempo e a OP sem chegada gravada; descontar a pausa do Comercial (R2); `data_liberacao_pcp` deixa de ser sobrescrita. [M]
- **6.4** Carga por semana: **só contar** (unidades que chegam e saem por semana, por tipo); capacidade só se a Produção declarar BOX e equipes — o sistema não decide sozinho o que cabe na semana. [M]
- **6.5** Prazo de referência para o Comercial a partir dos tempos já gravados — só se pedirem, e depois da 6.2. [G]

### Onda 7 — Código (corre junto das outras)
- **7.1** Rede de testes **antes** de refatorar: regras puras de `.tsx` para `.ts` (`OpPendenciasRegras`, `BomRegras`, `PcpRegras`) com reexportação; teste de regra no Vitest com dado inventado para `montarMaterial`, `avaliarRegras`, `somarLinhas`, `aplicarDiferencaNaBom` e `bomPreenchida`, e os `*_regras.mjs` do PCP dentro do `conferir` onde couber. [M]
- **7.2** Fonte única das regras duplicadas: `StatusDaOp.ts` (só os nomes), `baseOplDe` do `OpLotes` (≥ 14 cópias), `ehEnvioDireto` único (as três cópias divergem), chave da linha da BOM, "quem é o PCP"; teste de varredura que falha se a cópia reaparecer. Vizinhos: ~15 arquivos trocam uma linha local por um import. [M]
- **7.3** `PcpLiberacao.ts` (`liberarOps` único para individual e lote: etapa conferida, `tempo_pcp_horas`, `logChange`, histórico com erro mostrado) → `useFilaDoPcp` (leituras em paralelo, descarta resposta velha) → quebrar o `PCPTab` em peças (`PcpTriagem`, `PcpBlocos`, `JanelaDoKiting`; `OpPendencias` em Regras, Dados e Tela), **só depois da Onda 0 e da 1.4**. Modelo: o item 6.7 do plano do Almoxarifado. [M cada]
- **7.4** O caminho legado "Liberar BOM" da Engenharia (`EngenhariaTab.tsx:240-242,363-404`): confirmar que nenhuma OP o alimenta mais e retirar. [P]
- **Não** criar máquina de estados, **não** mexer no vocabulário de `status_geral` e `status_almox`, **não** trocar `Opl` por uniões grandes de uma vez, **não** memoizar sem medir.

---

### Onda 8 — Retirar o Controle de qualidade do fluxo (pedido do Matheus em 16/12/2026)

> **8.1 a 8.3 feitos em 16/12/2026** (código, manuais e testes; a tela `QualidadeTab` e o painel "Checklist CQ" do Admin foram apagados — o git guarda os dois; a tabela `cq_checklist_itens` fica para o checklist de saída). **8.4 (as OPs paradas no CQ) se faz logo depois de publicar.** Nenhuma mudança no banco.

**Análise dele:** a aba Controle de qualidade, etapa depois da adaptação, não está sendo utilizada e não faz sentido: antes de o carro sair é feito um **checklist de saída**, que ele vai tratar no sistema depois.

**Medido em 16/12/2026:** em 90 dias, 200 OPs entraram no CQ, 179 saíram e **nenhuma foi reprovada**; Felipe Oliveira aprovou 132 (espera mediana de 18 horas úteis) e o Matheus 36 (na hora). Há 6 OPs no CQ (adaptação na matriz) e nenhuma OS. 6 usuários têm a aba; nenhum tem o perfil CQ; nenhuma função do banco cita o CQ.

- **8.1** A Adaptação e a Instalação do Telecom concluem a OP **direto para a etapa seguinte** (a mesma conta da aprovação do CQ: liberação do Comercial, embalagem ou Fiscal). **A OS veicular do SAC também** (cobrada → Fiscal; sem cobrança → Concluído).
- **8.2** A aba **sai do menu e do catálogo de permissões**; a barra de etapas, o Telecom, o SAC, os relatórios, o Dashboard e os manuais deixam de citar o CQ. O histórico das auditorias continua no Dossiê.
- **8.3** **O "Retrabalho" deixa de existir por ora** (a reprovação no CQ era o único caminho até ele).
- **8.4** As OPs paradas no CQ **passam à etapa seguinte** depois de publicado, sem registrar aprovação, com "CQ retirado do fluxo" no histórico.
- **Depois (o Matheus vai detalhar):** o checklist de saída no sistema, que decide como o retrabalho volta. Pela regra 9, começa com as perguntas.

---

## 6. Ordem sugerida — com o caminho crítico

> **Onda 8 (tirar o CQ) vem antes de tudo (decisão do Matheus em 16/12/2026).** Depois:
>
> **Ordem escolhida pelo Matheus em 16/12/2026: contagem primeiro** — 5.2 e 4.6; depois 4.3 e 3.3; depois o resto. **Ele dispensou a conversa prévia com o pessoal para 1.8, 2.4, 2.5 e 2.6** (decidiu construir). Cada publicação continua pedindo o OK dele.

Não há uma data externa como a contagem de 2027 do Almoxarifado, mas há **duas coisas que têm prazo natural**: a **virada do ano** (6.1: recesso e férias coletivas contando como dia útil estragam a medida do PCP e do Almoxarifado) e a **contagem de 2027** (com todos os itens sob controle, o LIBERAR KITING passa a reservar e a abrir pedidos de verdade: 5.2, 4.6 e, se a medição pedir, 5.4 têm de estar prontos antes).

1. **Onda 0** (proteger as OPs e o trabalho). Curta, sem mudar o desenho, e a interação com o "Reabrir meu kit" já está no ar.
2. **6.1** (feriado e férias na conta de horas úteis) antes do recesso; o 6.2 e o 6.3 em seguida, porque o indicador só passa a ter sentido com o relógio certo.
3. **Onda 1 (1.1 a 1.5)** e **Onda 2 (2.1 e 2.2)**: a fila por prazo, o aviso ao PCP e a porteira da BOM são o ganho que o pessoal sente no dia seguinte e atacam a causa mais citada das devoluções.
4. **4.1 e 4.2** (puxar de volta e uma porta só de devolução), **5.1** (conferência à vista) e **3.1/3.2** (sinal de estrutura e higiene de leitura).
5. **Antes da contagem de 2027:** 5.2 (prévia do kiting e prioridade "OP parada") e 4.6.
6. **O resto** (3.3 a 3.5, 4.3 a 4.5, 6.4, 7.x) corre junto, **uma sessão por vez no `PCPTab`** (40 commits desde 01/10; 12 mexeram junto no `AlmoxarifadoTab`).

**Aviso honesto:** o plano inteiro não cabe em poucas semanas. O mínimo que vale fazer já é a Onda 0, o 6.1, a 1.1 a 1.5 e a 2.1 e 2.2. A conversa com o pessoal (seção 8) deve vir **antes** da 2.4, 2.5, 2.6, 1.8 e da Onda 5, porque dependem de hábito, não de código.

---

## 7. Decisões do Matheus

**Tomadas em 15/12/2026** (cinco perguntas da entrevista, todas na recomendação, mais a D6, aprovada logo depois):

| # | Decisão | O que muda no plano |
|---|---|---|
| D1 | Ordem da fila do PCP: **vencidas primeiro, depois por prazo**, com "mais antigas no PCP" a um clique (a mesma regra da D2 do Almoxarifado) | item 1.1 |
| D2 | Ao salvar a BOM: **barrar o erro certo, avisar o resto** (barra BOM vazia, quantidade zero, item desativado, Conjunto como linha; só avisa pergunta sem resposta, chicote a definir, item nunca adaptado, item sem código) | item 2.2 |
| D3 | **O PCP puxa a OP de volta** enquanto o Almoxarifado não começou o kit (revisão **R1** da Etapa 18, aprovada); se o kit já começou, vira pedido ao Almoxarifado | item 4.1 |
| D4 | **Avisar o PCP por contador** no Início e no menu, mais **um aviso por dia** no painel Avisos acima de um limite; sem menção por OP | item 1.5 |
| D5 | **LIBERAR PRODUÇÃO continua clique do PCP, com a conferência à vista** (carro, viagem, terceiro, pendência); o sistema só avisa | item 5.1 |
| D6 | **Relógio e indicador do PCP** (revisão **R2**, aprovada): **feriados e férias coletivas passam a contar** no relógio do PCP e do Almoxarifado (a mesma conta de horas úteis, na tela e no banco) | itens 6.1, 6.2 e 6.3 |

**Ressalva sobre a D6 (para não construir além do que foi aprovado):** a pergunta feita ao Matheus nomeava **só os feriados e as férias coletivas** ("passam a contar no relógio do PCP e do Almoxarifado"); o resto da linha D6 que estava no plano — **descontar a pausa do Comercial, o indicador em dois degraus pela mediana dos últimos 30 dias e as metas de 24/48 h revistas com os números** (hoje mediana de 77 h úteis, 66% acima de 48 h) — vem na mesma linha que ele aprovou ("aprovo a D6"), mas **reconfirmar antes de construir o 6.2 e o 6.3**, que mudam o número que aparece no Dashboard. O 6.1 (feriado e férias) está liberado. A série histórica não é regravada: as OPs antigas ficam com o valor de antes.

**D7 a D17 — respondidas em 16/12/2026** (a resposta está na tabela "Respostas" logo abaixo; a coluna "Recomendação" é a de antes):

| # | Decisão | Recomendação |
|---|---|---|
| D7 | A **Produção** (e o retrabalho do CQ) devolvem ao PCP pelo caminho com categoria, registro e aviso (R3) | **Sim**, depois das ondas 0 e 1: é barato e fecha o beco, mas só houve 1 caso em 90 dias |
| D8 | **PCP → Comercial** com categoria, registro e menção (hoje só texto; 18 eventos em 90 dias) | **Sim**, com a mesma lista de 8 categorias mais "falta prazo ou previsão do carro" |
| D9 | Exigir **prazo ou previsão de chegada do carro** na OP (a OP automática do CRM hoje chega sem prazo) | **Medir primeiro** quantas OPs de adaptação chegam sem prazo; depois decidir. Sem isso a fila por prazo fica cega nelas |
| D10 | **Pedido de desenvolvimento** com prazo (o da OP, pronto), prioridade, menção à Engenharia ao criar e ao PCP ao entregar | **Sim**; a Engenharia é avisada antes de mudar a ordem de trabalho dela |
| D11 | Prioridade **"OP parada"** nos pedidos automáticos do kiting só para OP **com carro ou prazo**, e uma prévia do que vai ser aberto | **Sim** (R5) |
| D12 | **Quem cadastra a estrutura do veículo** (R6): a decisão de 12/10 diz Engenharia; a tela deixa o PCP também | Manter como a tela permite, **registrar quem mudou** e avisar a Engenharia; perguntar ao pessoal antes |
| D13 | **Pendência em três etapas** (R4): medir o intervalo "Recebi" → "PCP liberou" e, se for só carimbo, liberar sozinho quando o Almoxarifado confirma | **Só medir agora** (medir é barato; mudar a regra pede conversa) |
| D14 | **Abas no PCP** (Triagem · Falta e pendências · Reposição e Serralheria · Envio direto · Demandas), como o Almoxarifado ganhou em 14/12 | **Sim, depois da 1.1 a 1.5**, quando o pessoal disser quais blocos olha todo dia |
| D15 | **Carga por semana:** só contar por ora; capacidade só se a Produção declarar BOX e equipes | **Só contar** (o sistema não decide o que cabe na semana) |
| D16 | **"Observações para o Almoxarifado"** (1% das BOMs a usam): ler na fila do Almoxarifado ou tirar o campo | **Perguntar** ao Almoxarifado e ao PCP; sem resposta, tirar |
| D17 | **Colar lista código;quantidade** na BOM (2.4) | **Só se** o pessoal disser que a lista já está em planilha |

**Respostas do Matheus em 16/12/2026** (perguntas em janela):

| # | Resposta | O que muda |
|---|---|---|
| D6 (resto) | **Sim, tudo:** descontar a pausa do Comercial e medir em dois trechos (chegada → kiting; Kit OK → produção), mediana de 30 dias; metas revistas com os números | 6.2 e 6.3 liberados |
| D7 | Sim | 4.2 publicado |
| D8 | **Sim, com lista própria do Comercial** (dado errado na venda, falta o veículo, falta prazo ou previsão do carro, outro) | 4.3 |
| D9 | **Não exigir** prazo nem previsão do carro (medido: 5 de 268 OPs de adaptação em 90 dias sem data de entrega; as 46 na fila do PCP têm) | 5.3 não será feito |
| D10 | Sim (prazo da OP, prioridade, aviso à Engenharia ao criar e ao PCP a cada entrega) | 3.3 |
| D11 | **Sim, os dois:** prévia do que o kiting vai pedir e "OP parada" só quando a OP tem carro ou prazo | 5.2 |
| D12 | **PCP e Engenharia continuam mexendo na estrutura;** quando o PCP mudar, a Engenharia é avisada | item novo, pequeno |
| D13 | Só medir o intervalo "Recebi" → "PCP liberou" | medição, sem mudar regra |
| D14 | **Fazer as abas já** (Triagem, Falta e pendências, Reposição e Serralheria, Envio direto, Demandas) | 1.8 |
| D15 | **Contar e medir o limite**, com o número saindo de **BOX e equipes informados pela Produção** | 6.4 (depende do cadastro da Produção) |
| D16 | **Mostrar as observações ao Almoxarifado** (fila e kit, "Recado do PCP") | 2.5 |
| D17 | **Fazer já** o colar lista código;quantidade | 2.4 |
| 5.5 | Serviço de terceiro sem pedido: **só um selo**, não trava nada | 5.5 |
| 2.6 | **Fazer as ações em lote** | 2.6 |
| Confirmadas | Falta apontada já conta como "kit começou"; OP com Conjunto e carro sem material só avisa; liberar a produção sem nada a avisar é um clique | nada a mudar |
| Férias coletivas | Volta em 04/01/2027: o feriado vai de 21/12 a 01/01 (cadastro completado em 16/12) | relógio de horas úteis |

**Ainda em aberto:** o **tamanho da amostra de "BOM dobrada"** (nenhum rastro); a **causa por categoria das devoluções** (a tabela nova só começa a encher a partir de hoje: depois de 30 dias dá para ler); e o que o PCP **faz fora do sistema** (seção 8).

---

## 8. Perguntas para a conversa com o pessoal (cada uma respondível em 1 minuto)

*Já respondidas pelo Matheus em 15/12/2026 (seção 7): ordem da fila, porteira da BOM, puxar de volta, aviso ao PCP, conferência do "liberar produção" e quantas pessoas operam (uma). Seguem para o pessoal as demais e a confirmação dessas.*

**PCP**
1. Quanto leva configurar uma OP típica (carro já adaptado, carro novo, lote de 30)? Onde se perde tempo? A BOM é digitada, copiada de outra OP ou colada de planilha? Em que ordem você pega as OPs hoje, e anota em algum lugar?
2. Numa OP que já veio com a BOM calculada pelo vendedor, você confere, clica "Jogar na BOM" ou só salva? **Já viu a quantidade dobrar?** Como refaz as OPs quando a estrutura do veículo é cadastrada depois?
3. O que você confere antes de LIBERAR PRODUÇÃO ou LIBERAR C/ PENDÊNCIA? Já deixou de liberar alguma coisa? Como descobre se o carro chegou e se há terceiro marcado?
4. Você escreve em "Observações para o Almoxarifado"? O almoxarife lê? Onde?
5. Viu erro na sua BOM depois de liberar o kiting: o que faz? Liga para o Almoxarifado devolver?
6. A OP que a Produção devolve ("Devolvida PCP"): como você descobre e onde lê o motivo? Já ficou parada?
7. Ao liberar o kiting, como descobre se há material (fora os itens com controle)? Que itens você sempre confere?
8. "Pendência sanada": em que você se baseia? Quem avisa que o material chegou? Quanto tempo leva entre o "Recebi" do Almoxarifado e o seu "liberar"?
9. Antes você era avisado de OP nova pelo WhatsApp. O que precisa ver na tela hoje? Faz sentido o contador na tela inicial e no menu?
10. Quem define o prazo prometido? Como sabe que a semana está cheia? Qual a capacidade (carros por semana, BOX, equipes)?
11. Usa liberação parcial, reposição, "Sem estrutura", "Copiar lista de outra OP"? Se não, por quê? Os blocos de baixo da tela (falta, reposição, Serralheria, pendências, envio direto): quais olha todo dia?
12. A meta de 24/48 h é realista? Aceita contar com feriado e férias coletivas, descontando a pausa do Comercial?
13. No lote (~10 iguais): a mesma BOM serve a todos? Já liberou só parte? Libera a produção em levas?
14. O kiting abrir compra sozinho está certo? Quer ver antes? "OP parada" faz sentido para carro que ainda não chegou?

**Almoxarifado**
15. Ao marcar "Aguardando o PCP (BOM)", alguém responde? Você lê as observações do PCP? Na OP devolvida e reenviada, sabe o que mudou?

**Engenharia**
16. Como ficam sabendo que chegou um pedido do PCP? Ele traz prazo e prioridade? Querem aviso ao receber e o PCP ao entregar? Ao corrigir uma regra do veículo, sabem quais OPs da fila são afetadas? Quem cadastra a estrutura: só vocês ou o PCP também?

**Produção e Qualidade**
17. Por que a OP volta ao PCP e com que frequência? Como sabem que o carro chegou e que a BOM está completa antes de iniciar? O instalador usa a lista e as respostas do carro? Na adaptação externa, sabem que a OP espera a viagem ser aprovada? Quais as causas mais comuns de reprovação no CQ e quem recebe o retorno?

**Comercial**
18. A OP automática do CRM deve levar prazo e previsão de chegada? Como o vendedor fica sabendo que a OP voltou e foi corrigida?

**Compras e Logística**
19. O pedido por falta de uma OP deve vir com OP e prazo? Quantos pedidos "OP parada" por dia aguentam depois da contagem de 2027? Quem avisa o PCP quando a OC de uma OP é recebida?

---

## 9. O que NÃO mexer (consolidado)

Tudo o que a seção 4 lista como respeitado, mais: a trava do Kit 100% pelo saldo físico; "Marcar tudo que tem saldo" e a lista impressa; o modelo da pausa do Comercial (`barradaPorPausa` mais o gatilho PA011: **é o molde certo da conferência de etapa**); `FilaLeve`; a BOM plana no banco; o "PCP só avisa" da pendência sanada; o ciclo de Chicotes (136 concluídas em 90 dias, mediana de 3 dias: é a parte que dá certo); `estoque_movimentar`; o Telecom na mesma tela do Almoxarifado; a coluna "Ações" fixa à direita e as tabelas que viram cartões no celular.

---

## 10. Cuidados de execução

- **Uma sessão por vez no `PCPTab.tsx`, `ConfigurarOp.tsx`, `OpItens.tsx` e `AlmoxarifadoTab.tsx`** (churn alto; outras sessões os tocam). Antes de cada fatia, `git fetch` e conferir `git log` dos arquivos.
- **Testes de navegador, `/saude-banco` e ensaio de custo** seguem as regras do projeto; a bateria completa só fora do horário de uso (13h a 14h e 15h a 17h são o pico). Leituras de banco só leves.
- **Dado real:** nada de preencher o passado (relógio do PCP das 118 OPs sem chegada, categorias das devoluções antigas, `obs_liberacao_bom`) sem pedido explícito, sempre relatando quantas linhas mudaram.
- **Tela nova ou refeita nasce no design system** (`Interface.tsx`, `Feedback.tsx`, classes, `Botao`; sem `style` solto); alerta novo é vermelho; **não existe manual do PCP**, então não há manual a atualizar, mas o do Telecom se atualiza se a fatia tocar a tela dele.
- **Medição de layout:** depois de mexer na triagem ou na janela Configurar, medir em notebook de 1366 px e PC fixo (o uso real é em PC fixo; celular é secundário) com `ferramentas/auditoria_layout/` — **ainda não existe `pcp_medir.cjs`**: criar na 1.1.
- **Banco:** toda função, política ou gatilho novo passa pelo ensaio de custo e pelo `/saude-banco`; mexeu no esquema, `npm run tipos-banco` e `npm run conferir` (regra 8).
- **Nenhum aviso novo por WhatsApp**; tudo por Menções ou painel Avisos.

---

## 11. Anexo — quem olhou o quê

| Especialista | Ângulo | Fontes |
|---|---|---|
| Dono do processo do PCP | triagem, Configurar OP, relógio e KPI, comparação com boa prática de PCP | código (`PCPTab`, `ConfigurarOp`, `RelogioDoPcp`, `FluxoEntrega`, Dashboard, `ProducaoKanban`) |
| Interface com Almoxarifado, Compras e Logística | o que o PCP entrega e o que volta (devolução, falta, pendência, reserva, fabricação) | código, SQL dos gatilhos de medição e de reserva |
| Interface com Engenharia, Produção e Qualidade | BOM, estrutura do veículo, desenvolvimento, terceiro, viagem, CQ | código (`ConfigEstrutura`, `CalculoDaEstrutura`, `AplicarEstrutura`, `EngenhariaTab`, `ProducaoTab`, `QualidadeTab`) |
| Frontend e UX | triagem, janela Configurar, editor de BOM, proteção do trabalho, mensagens, layout | código e CSS (sem navegador) |
| Dados e banco | os números da seção 2 | 38 consultas `SELECT` leves; SQL repetido em `pcp_5_dados.md` |
| Arquitetura de código | gravações, leitura, testes, duplicação, `Livre`, churn | código e histórico do git |
| Jornadas e casos de borda | 13 jornadas (manhã, adaptação comum, lote, envio, devolução ×3, veículo novo, desenvolvimento, pausa/troca de fluxo, pendência, chegada do carro, o que não passa pelo PCP, férias) | código |

**Conferido por mim depois dos relatórios:** as linhas citadas de `PCPTab.tsx`, `ConfigurarOp.tsx`, `OpItens.tsx`, `AplicarEstrutura.tsx`, `DevolverOp.tsx`, `ProducaoTab.tsx`, `DashboardTab.tsx`, `utils/horasUteis.ts`, `RelogioDoPcp.ts`, `OpPendencias.tsx`, `SolicitarDesenvolvimento.tsx`, `Devolucao.ts`, `ProducaoKanban.tsx`, `AlmoxFila.ts`, `ConfigEstrutura.ts` e `ConfigEstruturaTela.tsx` (as que aparecem acima foram abertas e lidas); as 6 consultas da seção 2 marcadas "(minha leitura)". **Divergências entre os relatórios, resolvidas:** (a) a "anomalia" de 16 OPs sem `data_liberacao_almox` era a ordem natural das coisas, não um defeito (ver seção 2); (b) o especialista de arquitetura disse que o gatilho `oples_gerar_viagem` não está em nenhum `.sql`: está em `supabase/sql/viagens_fatia3.sql`, e o item foi retirado do plano; (c) a devolução de 10% (as 342 OPs liberadas) e a de 13% (os kits, no plano do Almoxarifado) são o mesmo fato com denominadores diferentes. **As contagens de duplicação e de gravação sem conferir erro** (≥ 8 cópias da chave da BOM, ≥ 14 do número-base do lote, nove inserts de histórico, `data_chegada_pcp` escrita em 6 lugares, `Livre` ≈ 180) **vêm do especialista de arquitetura e não foram recontadas por mim**; as de `alert(`, `.message`, `useState`, commits e `logChange` (só as 3 liberações unitárias o chamam: `PCPTab.tsx:288,315,375`) sim. **Fica sem conferir, só como hipótese de leitura de código:** a frequência da BOM dobrada, o efeito de "OP cancelada ressuscitar" por falta de conferência de etapa, e o comportamento de "clicar fora" depois de "Jogar na BOM" no navegador.
