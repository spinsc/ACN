# Plano — Almoxarifado: uma tela mais fácil e mais útil (11/12/2026)

> **Estado: análise feita, NADA construído.** Pedido do Matheus em 11/12/2026: "analisar a aba do Almoxarifado, pensar em melhorias e montar um plano para um uso melhor e mais fácil da tela".
> Origem: sete especialistas (agentes, só leitura) olharam a aba por ângulos diferentes — almoxarifado (processo), logística e expedição, frontend/UX, dados e banco, arquitetura de código, PCP e compras, jornadas e casos de borda —,
> cada um com o código e, quando cabia, números do banco em 11/12/2026. Os achados que mais pesam foram conferidos no código antes de entrar aqui.
> A tela do Telecom é a mesma aba (`setor="Telecom"`): **toda mudança que a afete atualiza o manual do Telecom no mesmo commit** (`MANUAIS/telecom`, texto e fotos).

---

## 1. O quadro em dez linhas

1. A aba funciona: ~400 kits fechados em 90 dias, a conferência item a item e a baixa por diferença são sólidas, e o núcleo do estoque está íntegro (766 movimentos, zero elos quebrados).
2. **A fila não ajuda a decidir:** ordena pela OP mais nova, não mostra cliente, prazo nem "há quantos dias espera". Das 19 OPs de hoje, 16 já passaram do prazo de entrega e as mais antigas ficam no fim da lista.
3. **Falta, pendência e devolução são texto solto:** "Falta material" teve zero usos em 90 dias (a falta viaja por conversa); "Liberado com pendência" é texto livre; o motivo da devolução ao PCP vai para um campo que a triagem do PCP não lê.
4. **Fechar kit e embalar não é tudo-ou-nada:** são de 3 a 10 gravações em sequência pelo navegador. O botão de confirmar o kit não trava o clique, as gravações não conferem a etapa de antes, e o kit fecha mesmo se a baixa de estoque falhou (aconteceu em 24/11, duas OPs).
5. **A tela deixa perder trabalho:** clicar fora da janela de embalar descarta tudo; o lote apaga o texto colado quando para no meio.
6. **O estoque controlado cobre 17 dos 4.721 itens (0,4%).** Para o resto a conferência é só uma marcação e a falta só aparece quando a caixa já está na mão. As reservas não fecham (80 abertas, 62 com mais de 45 dias).
7. **O KPI do Almoxarifado está vazio:** `tempo_almoxarifado_horas` não é gravado por ninguém (0 de 510 OPs); sem data de entrada na fila, o tempo do Almoxarifado cai no relógio do PCP.
8. **Depois de embalar, quase nada é acompanhado:** 16 de 16 fretes "Em Trânsito" sem rastreio, só 1 de 17 marcado entregue, e a Logística não é avisada quando nasce um frete.
9. **Recursos construídos e nunca usados:** remessa parcial, complemento, reposição manual, estoque de dois estados, destino da retirada (zero linhas). Antes de ampliar qualquer um, ouvir o pessoal.
10. **A tela pesa:** a cada 30 s lê ~0,8 MB (cerca de 96 MB por hora por aba aberta) e o código é um componente só de 2.299 linhas, o ponto mais quente do repositório (53 commits desde 01/10).

---

## 2. Números reais (banco, 11/12/2026; janelas de 90 dias, salvo dito)

| Assunto | Número |
|---|---|
| Fila hoje | 19 OPs em "Aguardando Almox"; 16 já passaram da data prevista de entrega; 4 liberadas pelo PCP há mais de 30 dias; idade média 14 dias |
| Kits fechados | cerca de 400 (374 a 410 conforme o método de contagem) |
| Da liberação do PCP ao Kit OK | mediana de 3 a 9 h (conforme o método); 35% a 43% passam de 24 h; um terço passa de 72 h; cauda de semanas. Padrão em dois grupos: os rápidos e os que esperam algo |
| "Falta de Material" | 0 usos. "Liberado com pendência": 12 a 41 conforme janela e contagem (texto livre) |
| Devoluções ao PCP | 50 devoluções em 33 OPs (cerca de 13% dos kits); a maioria é erro de BOM (quantidade, chicote, CPU×amplificador); seis em 01–03/12 foram "mandar para o rádio" |
| Itens com controle de estoque | 17 de 4.721 ativos (0,4%); só 7% das linhas de BOM tocam um item controlado; 26 itens cobrem 50% das linhas, 74 cobrem 80%, 120 cobrem 90% |
| Quatro suportes controlados e abandonados | saíram do controle entre 29/10 e 09/11 com o saldo congelado; o motivo é hipótese |
| Movimentos de estoque | ~170 saídas de kiting por mês; 72 contagens, todas com diferença; 125 retiradas de balcão sem OP nem centro de custo e com 26 grafias do nome de quem retirou |
| Reservas | 80 abertas em 57 OPs (62 com mais de 45 dias); 3 em OPs já faturadas; 65 linhas em 45 OPs com Kit OK sem baixa daquele item |
| Conferência do kit | 1 divergência em 255 kits conferidos item a item (0,4%; o normal em kitting é 1% a 3%): sinal de que se marca, não se conta |
| Kit com falha na baixa | 2 de 410 (24/11: tempo esgotado em 5 itens controlados; a OP seguiu, o estoque ficou maior que a prateleira) |
| KPI do Almoxarifado | `tempo_almoxarifado_horas` vazio em 100% das OPs recentes |
| Envio de material (120 dias) | 62 OPs; FOB 56%; 25 fretes de saída ativos (~6 por mês); 16 de 16 em trânsito sem rastreio |
| Seriais | 57 de 61 OPs de envio têm serial |
| Peso do ciclo de 30 s | ~0,8 MB e ~8 consultas; `oples` com `select *` (269 colunas; a BOM e as observações do Comercial são 63% do peso) |
| Sem nenhum uso | remessa parcial, complemento, reposição manual, estoque de dois estados, destino da retirada |

---

## 3. Achados consolidados (quem achou entre colchetes: ALM almoxarifado, LOG logística, FE frontend, DAD dados, ARQ arquitetura, PCP, JOR jornadas)

**A. A fila não ajuda a decidir** [FE, PCP, ALM, JOR]
- Ordem `data_entrada` decrescente (`AlmoxarifadoTab.tsx:194`); sem cliente, prazo de entrega nem "há N dias"; a coluna "Data" é a da criação da OP, não a da liberação do PCP; as mais antigas e atrasadas ficam embaixo.
- O botão principal fica bloqueado em quase toda a linha ("KITING 100% (n p/ chegar)") e o motivo só aparece ao passar o mouse; o tablet não tem mouse, e o caminho ("Liberar c/ pendência") não é óbvio.
- Quatro botões por linha, dois deles vermelhos de rotina ("Falta material", "Devolver"): o vermelho vira cor comum e o alerta de verdade se perde. Três colunas (Status Kit, Obs. Almox, Responsável) quase vazias ocupam ~25% da largura. No tablet de 1180 px a tabela rola 74 px para o lado.
- Busca só por texto; sem filtro "posso fechar agora", "esperando material", "minhas"; a busca pelo carro (modelo e placa) é a decisão registrada "só se pedirem".
- A atualização de 30 s pode empurrar a lista no meio do toque (hipótese) e o aviso grande de "pendência sanada" pode cair por cima de uma janela aberta (hipótese).

**B. Falta, pendência e devolução são texto solto** [ALM, PCP, JOR, FE]
- `faltaMaterial` e `liberarPendencia` só gravam status e um texto (`:1117-1125`); o texto nem é exigido; nada avisa PCP ou Compras; "liberar com pendência" não separa, não pede serial nem baixa estoque.
- A reposição manual passa pela liberação do PCP e nunca foi usada; o pedido automático da falta da OP (`garantirRequisicaoReposicao`) nasce sem OP, sem prazo e sem prioridade (14 pedidos, nenhum com OP).
- Devolução: o motivo vai para `obs_devolucao_pcp`, que só a Engenharia e os Relatórios leem (a triagem do PCP não); sem menção; a OP volta como "Em Espera PCP" com o relógio do PCP zerado (parece OP nova); o Telecom só pode devolver ao PCP; descarta em silêncio a parte do outro setor numa OP mista.
- O aviso de "pendência sanada" é uma janela única, com um só "Entendi" e sem link para a OP.
- O Almoxarifado é o auditor da BOM, mas o PCP não recebe categoria nem estatística do erro.

**C. Fechar kit e embalar não é tudo-ou-nada; a tela perde trabalho** [ARQ, JOR, DAD, FE]
- `confirmarEmbalagem` (`:589-889`) faz até 10 gravações em série; se o frete falha depois de a OP andar, a OP fica em "Aguardando Cotacao Frete" sem frete e a recuperação é um toast de 7 s ("abra EMBALAR de novo e use Cancelar remessa"). Em produção hoje não há caso, mas o risco é estrutural.
- O botão de confirmar o kit (`:2071`) não desliga no clique; a baixa faz ~5 idas ao banco por item; dois cliques leem o mesmo "já baixado" e baixam em dobro (houve 21 pares idênticos até 05/11, por outro defeito já corrigido). Na embalagem o "salvando" só liga depois de esperas (`:590-650`).
- Nenhuma gravação confere a etapa de antes nem a linha devolvida (`setAlmox` `:251`, `devolverOp`, separação parcial, embalagem): se a OP foi cancelada, excluída, pausada ou teve o fluxo trocado com a janela aberta, "o último a gravar vence". O recado ao vendedor (`op_acompanhamentos`) não confere erro. O projeto já tem o molde certo em `ComplementoDeRemessa.tsx`.
- `baixarKitDaOp` acumula erros, mas só os saldos negativos viram aviso: o kit fecha como Kit OK com o erro escrito em texto (24/11).
- Perda de trabalho: clicar fora da janela de embalar a fecha sem perguntar (`:1695`); "Cancelar" do kiting descarta marcações e seriais; para reler o endereço a tela manda fechar e abrir de novo; o lote limpa o texto colado e fecha a janela mesmo quando "parou na OP X".
- O lote contorna as travas do unitário: não confere saldo nem reserva de outra OP, registra a BOM inteira como separada, pula a OP que já tem `status_almox` (inclusive "Falta" e "Pendência") sem baixar estoque, e "Falta em lote" põe de volta em "Aguardando Almox" unidades que já estavam em Kit OK.
- Mensagens: 52 `alert(`, 30 `.message` crus ("TypeError: Failed to fetch"), nenhum `explicarErroDoBanco`; o tom é adivinhado e só o erro fica na tela; a embalagem valida em cascata, uma checagem por clique, sem rolar até o campo.
- Kit OK errado não tem desfazer no Almoxarifado: só o PCP devolve.

**D. O estoque cobre quase nada e as reservas não fecham** [ALM, DAD, PCP]
- 17 itens controlados (chicotes, arame, discos); parafuso M3, porca M3, superseal, sirene D100S, slimled4 e controlador S100W estão fora. O laço do kit chama a baixa de ~19 itens inúteis por OP (um lote de 27 OPs gera ~500 idas seriais; foi aí que o tempo esgotou em 24/11).
- Reservas: nada solta a sobra no Kit OK, na fatura ou no cancelamento; o "disponível" fica subestimado e a reposição pode pedir a mais. `reservarParaOp` só reserva item novo; `liberarReservaDaOp` só roda na devolução.
- Contagem: o modal já vem preenchido com o saldo do sistema (não é cega); sem rotina por ABC nem "dias desde a última contagem"; retirada de balcão sem OP/centro e com nome digitado.
- Sem local de armazenagem no cadastro, sem etiqueta de caixa de kit, sem lista consolidada de várias OPs; a lista impressa é de uma OP por vez, só depois de abrir o kiting.
- Sobra e devolução de material não têm caminho (`MOTIVO` não tem devolução; "a baixa não volta" é decisão registrada).
- O "único caminho" (`movimentarEstoque`) é convenção: `estoque_movimentos`, `estoque_reservas` e `cadastro_itens` têm política "quem entrou lê e grava"; nada impede alterar o extrato à mão. Hoje está íntegro.
- A empresa no movimento de estoque só existe desde 04/12 (os anteriores estão sem empresa; recuperável pela OP).

**E. Medida e prazo** [DAD, PCP, ALM]
- `tempo_almoxarifado_horas`, `data_liberacao_almox` e `data_recebimento_almox` nunca são gravados. `liberarAlmox` grava `data_liberacao_pcp` e `liberarProducao` a sobrescreve, perdendo a data de entrada na fila; o PCP é medido por um relógio que inclui o kiting e a espera de material (mediana de 76,7 h; 206 de 331 OPs acima da tolerância de 48 h).
- A meta de 8 h e a tolerância de 24 h do KPI não podem ser cumpridas nem medidas.
- A cauda longa (semanas) não tem causa registrada: `status_almox` vazio, sem "motivo da espera".

**F. Depois da embalagem, quase nada é acompanhado** [LOG]
- "Em Trânsito" significa "transportadora escolhida" (`data_coleta = agora` ao confirmar a vencedora), não "a carga saiu"; sem data de coleta combinada, sem baixa da retirada; a NF sai antes ou junto do frete em 4 de 5 casos recentes (confirma o ponto 1 do fluxograma de análise do envio).
- 16 de 16 fretes em trânsito sem código de rastreio e só 1 de 17 entregue; o alerta "sem entrega" dispara em todos e vira ruído. Causa: a data prevista do frete vem da data de entrega da OP (em 15 de 25 fretes já estava vencida ou a menos de 2 dias quando o frete nasceu). Doze fretes antigos (decisão de 29/10 de não mexer) escondem as paradas de verdade.
- A Logística não é avisada quando nasce o pedido de frete (só quem abriu a OP, o vendedor, a Engenharia e os admins); há frete em "Cotação" há 50 dias.
- Nada identifica a carga: só peso e medidas por volume; sem packing list, sem etiqueta de saída, sem conferência na saída (hoje só 1 de 26 fretes tem mais de um volume).
- A cotação perde o detalhe dos volumes (leva o peso total e as medidas do maior volume; `textoParaPedirCotacao` não leva as observações).
- FOB (56% das OPs de envio) é invisível: nenhum registro de quem retira, nem de quando.
- Remessa, data real, rastreio e "faltando" só valem para "Venda para Envio"; 18 das 62 OPs de envio (Rádio e Transformação) ficam sem data real nem campo de rastreio.

**G. Janela de embalar, checklist e teclado** [FE, JOR]
- A janela Embalar tem 2.063 px de conteúdo para 601 px visíveis (3,4 telas); a ordem (Frete → Embalagem → Fotos → Destino → só no fim a Separação) não é a do trabalho físico.
- O checklist nasce "com cara de erro": separado=0 já fica âmbar e o campo "Obrigatório: por que mudou?" ganha borda vermelha antes de qualquer ação.
- Nenhum tratamento de teclado ou leitor de código de barras (Enter não leva ao serial seguinte; sem `autoFocus`; peso e medidas são texto, o tablet abre o teclado completo); serial repetido só é conferido no lote; caixa de marcar de 16 px (20 em toque; o projeto adotou 32 px).
- Sem "repetir a embalagem da unidade anterior" nas ~10 unidades de um lote.
- Polimento: faltam acentos em "Acoes", "Responsavel", "Conferencia", "LIBERAR C/ PENDENCIA"; chip CIF/FOB selecionado com pouco contraste; "Falta material" sem autofocus e sem escolher os itens da BOM.

**H. Banco e código** [DAD, ARQ]
- `fetchAll` (`:183-246`): ~10 idas ao banco a cada 30 s em série, `oples.select('*')`, e um índice de pendências sobre todo o histórico de demandas e compras, sem filtrar pelas OPs da fila; o Telecom roda o mesmo índice sem usá-lo; a regra do projeto é uma consulta por minuto sem motivo escrito; sem guarda contra resposta velha. A lista de ids (168) já ocupa ~6,5 KB de URL: perto do limite típico de 8 KB (se estourar, derruba pendências e avisos); a leitura sem paginação passa a truncar em 1.000 linhas.
- Código: um componente só (l.61–2189), 53 `useState`, 3 `useEffect`, nenhum `useMemo`, 37 usos de `doTelecom` com cinco sentidos, 52 `alert`, 8 inserts de log e 3 cópias do bloco de destino; `ItemE` (`{[campo]: any}`) usado 51 vezes: o "zero `any`" é nominal. Duas cópias do payload de `pcp_fretes` (o prefixo "GARANTIA —" entrou só em uma).
- Testes: sem nenhum teste de regra `ItensAgrupados`, `SerialDosItens`, `VolumesDaEmbalagem`, `PendenciasSanadas`, `EnderecoDoComercial`, `ListaDeSeparacao`, `FluxoMisto`, `OpPendencias`, `Estoque.tsx` (2.594 linhas, move saldo) e várias funções de `Remessas.ts`; nenhum teste de navegador cobre "CONFIRMAR KITING", kit em lote, remessa parcial/complemento, venda composta/OP mista nem o Telecom.
- `oples` não tem índice em `status_geral` (711 linhas: não pesa hoje).

---

## 4. Decisões já tomadas: o plano as respeita; as REVISÕES pedem o seu OK

Respeitadas (não mexer): Kit 100% travado por pendência com saída "Liberar c/ pendência"; a Serralheria não trava o kit; "Recebi" em três etapas; baixa por diferença; `movimentarEstoque` como único caminho; reserva na liberação do PCP e trava pelo saldo físico (reserva alheia só avisa, 25/09); estoque opt-in progressivo (não obrigar os 4.721 itens); Telecom sem estoque; o Almoxarifado nunca escolhe empresa e o endereço de entrega é do Comercial; serial por item e a lista de seriais pronta da Venda para Envio; remessa parcial e complemento; aviso grande de "pendência sanada" com "Entendi" por pessoa; saída conjunta (publicada hoje, sem uso: observar antes de mexer); alerta novo é vermelho; `intervaloVisivel`; leitura recusada nunca vale como vazio; lista agrupada por item; busca pelo carro só se pedirem.

**Revisões de decisão que o plano propõe (cada uma só com o seu OK):**
- **R1.** "A baixa de estoque não volta" ao cancelar ou devolver a OP (item 5.6) — só se o pessoal confirmar que o material volta de fato para a prateleira.
- **R2.** A regra da etapa 18e, "o relógio do PCP conta da chegada ao PCP" (item 3.3) — o relógio do PCP pararia durante o kiting.
- **R3.** "A OP segue para o Comercial quando o frete SAI" (29/10) — só se a Logística pedir que a "carga retirada" mande (item 4.6); a alternativa sem revisão é acrescentar os dados sem mudar quando a OP anda.
- **R4.** A reposição manual passar pela liberação do PCP (item 5.8) — hoje tem zero uso.

---

## 5. O plano, em ondas

Esforço: **P** pequeno, **M** médio, **G** grande. Cada item diz o que prova que ficou pronto. Toda onda que mexe em gravação roda os testes de navegador **fora do horário** (regra do projeto) e, se tocar função, política, gatilho ou índice, passa pelo **ensaio de custo** e pelo `/saude-banco`.

### Onda 0 — Proteger o trabalho e o estoque (não muda o desenho da tela)
Corrige risco real, é barata e destrava o resto.
- **0.1** Botões de confirmar kit, falta, pendência, devolver e embalar desligam no 1º clique (`umaVez` já existe no `PCPTab`; `try/finally`; na embalagem o "salvando" liga antes das esperas). [P · baixo] Prova: teste de navegador de duplo clique grava uma vez só.
- **0.2** Toda gravação da fila confere a etapa de antes e a linha devolvida (`.eq(status)`, `.select('id')`) com a frase "esta OP mudou, atualize", no molde de `ComplementoDeRemessa.tsx`; o recado ao vendedor passa a conferir erro; duas cópias do payload do frete viram uma. [P/M · baixo] Prova: OP cancelada/pausada/de fluxo trocado com a janela aberta não grava.
- **0.3** Não perder o digitado: a janela de embalar não fecha ao clicar fora (ou pergunta se o formulário foi mexido); "Cancelar" do kiting pergunta; o lote não limpa o texto colado quando para no meio e marca as OPs que passaram; "Reler endereço" sem fechar a janela. [P/M · baixo]
- **0.4** Mensagens em português claro com `explicarErroDoBanco`; falha que exige ação (abrir o frete da OP que ficou sem) vira faixa vermelha fixa com "Tentar de novo", e não toast de 7 s. [P/M · baixo]
- **0.5** Rede de segurança: teste de navegador de caracterização (ordem e corpo das gravações: kit simples, com divergência, em lote, embalagem CIF, FOB, parcial, composta, Telecom) e testes de regra para as peças sem teste, com defeitos plantados. [M · baixo]
- **0.6** (decisão D1) Kit com a baixa de estoque falhando: aviso vermelho fixo na OP e botão "refazer a baixa" (segura, a baixa é por diferença). [P/M]

### Onda 1 — A fila passa a ajudar a decidir
- **1.1** Colunas "Prazo de entrega" e "Na fila há N dias" (contado da liberação do PCP), selo vermelho em atrasada; o cliente aparece na linha. [P]
- **1.2** Ordem padrão: vencidas primeiro, depois prazo crescente, com a alternativa "mais antigas" (decisão D2). [P]
- **1.3** Chips de filtro no endereço (`useFiltroNoEndereco`): Todas · Posso fechar agora · Esperando material · Com falta · Envio · Adaptação. [P/M]
- **1.4** Linha enxuta: UMA ação principal; "Falta material", "Liberar c/ pendência", "Devolver" e "Ver" vão para o menu ⋯; vermelho só para alerta; Obs. e Responsável aparecem só quando preenchidos (perguntar ao pessoal). [M · risco médio: tira atalhos que a equipe usa]
- **1.5** Botão bloqueado explica em texto na própria linha ("Falta chegar: … prev. dd/mm"), sem depender do mouse. [P]
- **1.6** Atualização sem pulo: "2 OPs novas — atualizar"; o aviso grande espera enquanto houver janela aberta. [P]
- **1.7** O PCP grava `data_liberacao_almox` ao liberar o kiting (e no lote), sem sobrescrita; preenchimento do passado pelos logs só com OK, relatando a contagem. [P/M · depende do PCP]
- *Depende de extrair a linha da fila em componente (item 6.7).*

### Onda 2 — Falta, pendência e devolução viram informação
- **2.1** "Falta material" dentro do checklist: a linha com separado < planejado ganha "Pedir este item" (quantidade que falta); ao confirmar, menção ao PCP e ao Compras e requisição já com OP, prazo e prioridade "OP parada", com a trava de duplicidade que existe (`reposicaoEmAberto`); vira pendência da OP e o aviso de "pendência sanada" fecha o ciclo quando o material chega. Texto obrigatório. [M/G · depende de PCP e Compras]
- **2.2** "Liberar c/ pendência" exige o motivo e lista os itens (não só texto livre). [P]
- **2.3** O pedido automático da falta da OP passa a levar OP, prazo e prioridade; as duas travas que dependem de `opl` passam a enxergar esses pedidos; a OP mostra "aguardando PC-…, previsão" como informação. [P/M]
- **2.4** Sinal de falta de estoque na linha, antes de abrir o kiting, para os itens controlados (uma leitura em lote por ciclo). [M]
- **2.5** Devolução ao PCP com categoria (quantidade, item faltando, item a mais, chicote, regra do veículo, venda, rádio→Telecom, outro) mais texto; o motivo aparece na triagem do PCP com menção ao responsável; a data original é mantida e a OP mostra "devolvida N×"; relatório por veículo para corrigir a estrutura uma vez só; aviso do que será descartado na OP mista; o Telecom devolve OP direta ao Comercial. [M · depende do PCP]
- **2.6** "Reabrir meu kit" (com motivo) enquanto o PCP e a Produção não pegaram a OP. [M]

### Onda 3 — Medir o Almoxarifado
- **3.1** Gravar `tempo_almoxarifado_horas` (em horas úteis) e `data_recebimento_almox` no Kit OK; preenchimento dos 90 dias pelo log só com OK. [M]
- **3.2** "Motivo da espera" com lista fixa (material, BOM, aguardando Comercial, lote…), para a cauda longa ter causa. [P]
- **3.3** (revisão R2, decisão D3) O relógio do PCP para durante o kiting; a meta de 8 h/24 h é revista com os números reais. [P/M]
- **3.4** Painel curto "Almoxarifado hoje": OPs na fila, vencidas, mediana, a mais antiga. [P]

### Onda 4 — Janela de embalar e expedição
- **4.1** Reordenar a janela: Separar → Embalar → Fotos → Destino (recolhido quando completo), com faixa de progresso fixa; linha "Falta: …" ao lado do botão Finalizar no molde do SAC, com rolagem até o campo. [M]
- **4.2** Teclado e leitor: Enter leva ao serial seguinte, autofocus, peso e medidas com teclado numérico, aviso ao vivo de serial repetido (embalagem e checklist), alvos de toque de 40 px, "/" foca a busca. [P/M]
- **4.3** "Repetir a embalagem da unidade anterior" nos lotes. [P]
- **4.4** Checklist neutro: sem âmbar nem vermelho enquanto o item está em zero; observação obrigatória só em separação parcial ou a mais. [P]
- **4.5** Logística, sem revisão de decisão: menção à Logística quando nasce um frete CIF e contador "N em cotação, o mais antigo há X dias" no topo da aba Fretes; data prevista do frete vinda da cotação (`prazo_entrega`) e não da data de entrega da OP; pedir o código de rastreio ao confirmar a saída (as colunas existem); o pedido de cotação leva o detalhe dos volumes. [P cada]
- **4.6** (revisão R3, depende da conversa com a Logística) Data/hora de coleta combinada e botão "Carga retirada" (data real, quem retirou, volumes conferidos, foto); selo vermelho "retirada sem NF"; no FOB, "retirada combinada para" e "quem retira" e a lista "Aguardando retirada". [M]
- **4.7** Packing list e etiqueta por volume — só se a conversa confirmar a dor (hoje 1 de 26 fretes tem mais de um volume), reaproveitando o padrão de etiquetas do recebimento. [M]
- **4.8** Os 12 fretes antigos parados em trânsito desde 14/10: encerrar em lote **só com pedido**, relatando a contagem.

### Onda 5 — Estoque que cobre mais (maior; depende da conversa)
- **5.1** Antes de ampliar: entender por que os quatro suportes saíram do controle em out/nov.
- **5.2** Ampliar o controle por ondas ABC (onda 1: os ~26 itens que cobrem 50% das linhas de BOM e os de maior valor) e mostrar na fila a "necessidade líquida das OPs esperando × disponível". [M/G]
- **5.3** Local de armazenagem: coluna `local_estoque` no cadastro, mostrada no checklist, e lista de separação na ordem do caminho (migração e regeneração da fatia de tipos). [P/M]
- **5.4** Contagem cega, lista "contar hoje" por ABC com "dias desde a última", diferença acima de X% pede observação; retirada de balcão com seletor de pessoa e destino padrão. [M]
- **5.5** Reservas que fecham: soltar a sobra no Kit OK, na fatura e no cancelamento; ajustar por diferença quando a BOM muda; relatório de reservas órfãs. As 80 abertas (3 em OPs faturadas) só mudam com **OK explícito**, relatando a contagem. [P/M]
- **5.6** (revisão R1) Devolução de sobra: motivo `devolucao_de_op` e a pergunta "o que já foi separado voltou à prateleira?" ao devolver ou cancelar a OP. [P/M]
- **5.7** Etiqueta de caixa de kit e lista consolidada de várias OPs (por onda), imprimindo direto da fila. [M]
- **5.8** (revisão R4, decisão D6) Reposição manual: esconder ou liberar direto como a varredura de mínimos faz.

### Onda 6 — Banco e código (corre junto das outras)
- **6.1** Fila leve: só as colunas que a linha usa (a BOM e as observações do Comercial só ao abrir a conferência), índice de pendências em função do banco só para as OPs da fila (sem URL de 168 ids), intervalo de 60 s com o motivo escrito ou tempo real; em ~0,8 MB por ciclo isso é o maior ganho de peso. [M · baixo]
- **6.2** Função atômica `estoque_baixar_kit(op, linhas)`: trava a OP, lê o já baixado dentro da transação, baixa só os itens controlados (uma chamada por OP, em vez de ~19 inúteis), consome a reserva, tudo ou nada; o kit em lote passa a usá-la. Cobre baixa parcial, clique duplo e a lentidão do lote. [M/G · risco médio, núcleo do estoque: ensaio de custo e teste com a conta ZZTESTE]
- **6.3** Função atômica de fechar a embalagem — só se aparecer incidente (hoje sem caso). [G]
- **6.4** Proteger o extrato: gatilho que proíbe alterar ou apagar `estoque_movimentos` e `estoque_atual` só pela função. [P/M]
- **6.5** Preencher a `empresa` dos kitings antigos pela OP — só com pedido (inventário por CNPJ).
- **6.6** Índice parcial em `oples(status_geral)` — só se passar de ~2 mil OPs.
- **6.7** **Refatoração em fatias** (cada uma publicável e provada pelo teste da 0.5): regras puras em `.ts` (conferência do kit, planejamento da embalagem, `capacidadesDoSetor(setor)` no lugar dos 37 `doTelecom`) → camada de gravação (`registrarMovimentoDaOp`, `registrarRecado`, `abrirFreteDaEmbalagem`) → hook `useFilaDoAlmoxarifado` (leituras em paralelo, descarta resposta velha) → janelas em componentes (reposição, falta/pendência, lote, depois a do kit e por último a de embalar) → fila apresentacional → `Estoque.tsx` dividido com barril de reexportação. **Não** separar o Telecom em outra tela, **não** criar máquina de estados nem mexer no vocabulário de `status_geral`/`status_almox`, **não** trocar `ItemE`/`Opl` por uniões grandes de uma vez, **não** memoizar sem medir (a fila tem 19 linhas).

---

## 6. Ordem sugerida e o que cada onda destrava

1. **Onda 0** primeiro (segurança, sem mudar o desenho) e, ao mesmo tempo, as regras puras do 6.7 que a 0.5 já exige.
2. **Conversa de 15 minutos** com o Almoxarifado, o PCP, o Compras e a Logística (seção 8): destrava as decisões D2 a D8 antes de desenhar a fila e a falta.
3. **Onda 1** (fila) junto com **1.7** (data de liberação), que também abre a **Onda 3** (medir).
4. **Onda 2** (falta, pendência, devolução): a de maior ganho de processo e a que mais depende de outros setores.
5. **Onda 4** (embalar e expedição) depois que a janela de embalar tiver sido extraída (6.7); a parte da Logística (4.5) é pequena e pode entrar antes.
6. **Onda 5** (estoque) só depois da conversa sobre os quatro suportes e do 5.1.
7. **Onda 6** em paralelo: 6.1 e 6.2 cedo (peso e baixa), o resto por demanda.
8. **Uma sessão por vez mexe no `AlmoxarifadoTab`** (53 commits desde 01/10; outras sessões o tocam): combinar antes de cada onda.

---

## 7. Decisões para o Matheus (com a minha recomendação)

- **D1 — Kit com falha na baixa de estoque:** travar o kit até dar certo, ou fechar com aviso vermelho fixo e botão "refazer a baixa"? *Recomendo fechar com aviso e refazer* (não trava o chão; a baixa é por diferença), e depois resolver de vez com a função atômica 6.2.
- **D2 — Critério da fila:** prazo de entrega, prioridade do PCP/Produção (`prioridade_dia`) ou ordem de chegada? *Recomendo vencidas primeiro e depois prazo crescente, com a alternativa "mais antigas".*
- **D3 — O relógio do Almoxarifado** nasce em "liberar kiting" e o do PCP para durante o kiting (revisão R2)? *Recomendo sim, depois de a data estar sendo gravada; a meta de 8 h/24 h se revê com os números (mediana de 3 a 9 h, mas um terço passa de 24 h).*
- **D4 — "Falta material" estruturada** (itens, menção ao PCP e ao Compras, pedido com OP e prazo)? *Recomendo sim; começar pela menção e pelos itens, e só depois o pedido automático.*
- **D5 — Devolução ao PCP com categoria e menção?** *Recomendo sim (50 devoluções em 90 dias, a maioria erro de BOM).*
- **D6 — Reposição manual (tabela vazia desde sempre):** esconder ou liberar direto como a varredura de mínimos? *Recomendo descobrir primeiro por que ninguém usa.*
- **D7 — Ampliar o controle de estoque** por ondas ABC? *Recomendo sim, mas só depois de entender por que os quatro suportes saíram.*
- **D8 — Reservas já abertas** (3 em OPs faturadas; 65 linhas em OPs com Kit OK): listar primeiro e liberar só as 3 com o seu OK? *Recomendo sim.*
- **D9 — Logística:** manter a decisão de 29/10 (a OP segue quando o frete sai) e só acrescentar os dados de coleta e retirada? *Recomendo manter.*

---

## 8. Perguntas para a conversa com o pessoal (cada uma respondível em 1 minuto)

**Almoxarifado**
1. Num dia normal, das ~19 OPs na fila, quantas você consegue fechar de verdade, sem "p/ chegar"? O que você olha primeiro para escolher a próxima: cliente, prazo de entrega, chegada do veículo ou ordem de chegada?
2. Quando falta peça no kit, como você avisa o PCP e o Compras hoje (WhatsApp, papel, conversa)? Qual a diferença prática entre FALTA MATERIAL e LIBERAR C/ PENDÊNCIA, e como você descobre que o material chegou?
3. Alguém usa as colunas Status Kit, Obs. Almox e Responsável? Se não, podem sair da linha?
4. Os suportes 782, 819, 893 e 821 saíram do controle de estoque em outubro e novembro: o saldo não batia ou dava trabalho demais?
5. Cada item tem local fixo na prateleira? Está no papel ou na cabeça de quem? Em que ordem você caminha?
6. No checklist você conta peça por peça ou marca porque a caixa já está pronta? Usa "marcar tudo"?
7. Usa leitor de código de barras (termina com Enter ou Tab)? Trabalha em tablet na prateleira ou em PC e papel? O sinal cai? Já fechou um kit e o estoque não bateu depois?
8. Já perdeu o que digitou ao clicar fora da janela de Embalar? Já abriram a mesma OP em duas pessoas? Já precisaram desfazer um Kit OK errado, e como?
9. Sobrou material de uma OP (parafuso, conector)? Para onde vai e quem anota? Quem pega disco ou arame no balcão avisa antes?
10. Chicote que chega do setor: você credita no painel de estoque e depois clica "Recebi" na OP? São duas vezes a mesma coisa?
11. Há OPs há mais de 40 dias sem iniciar: esperam o quê?
12. Num lote de ~10 iguais, a caixa e as medidas são iguais? Vale "repetir"?

**PCP**
13. O relógio do Almoxarifado deve nascer em "liberar kiting"? O do PCP deve parar durante o kiting? Quem decide o que se separa primeiro: prazo ou prioridade da Produção?
14. Quais causas das devoluções vocês reconhecem? Topam categorias fixas? Quem corrige a estrutura do veículo? Como o PCP fica sabendo hoje de uma devolução?

**Compras**
15. O pedido por falta de uma OP deve vir com a OP e o prazo? Como vocês priorizam? Quais itens, além dos 17, deveriam entrar no controle de estoque?

**Logística**
16. Quando o caminhão chega, a nota já está na mão do motorista? Quem combina dia e hora da coleta e onde isso fica anotado?
17. Quem confere se a carga chegou ao cliente? Os 12 fretes parados em trânsito desde 14/10 já chegaram? Posso propor encerrá-los em lote?
18. Como identificam as caixas hoje? Já houve reclamação de item faltando ou trocado? No FOB, como o cliente avisa que vai retirar e quem libera a carga na portaria?
19. A Logística percebe um frete novo só abrindo a tela, ou alguém avisa? Quanto tempo leva até cotar?

---

## 9. O que NÃO mexer (consolidado)

Tudo o que a seção 4 lista como respeitado, mais: a trava do Kit 100% olhando o saldo físico; "Marcar tudo que tem saldo" e "Imprimir lista" (ficam, com ajuste); a coluna "Ações" fixa à direita e as tabelas que viram cartões no celular; as faixas vermelhas de leitura que falhou; `estoque_movimentar` e a trava `for update` (é o que mantém o saldo íntegro); o índice único parcial `(opl_id, item_id)` das reservas; a política `(select esta_logado())`; o ciclo dos chicotes (143 demandas, 126 entradas), que é a parte que dá certo; o motivo obrigatório na devolução e no cancelamento de remessa.

---

## 10. Cuidados de execução

- **Testes de navegador, `/saude-banco` e ensaio de custo** seguem as regras do projeto; a bateria completa só fora do horário de uso.
- **Dado real:** nada de preencher o passado (datas do KPI, empresa dos movimentos, reservas órfãs, fretes antigos) sem pedido explícito, e sempre relatando quantas linhas mudaram.
- **Tela nova ou refeita nasce no design system** (`Interface.tsx`, `Feedback.tsx`, classes, `Botao`; sem `style` solto); alerta novo é vermelho, mas botão de ação comum não é alerta.
- **Telecom:** cada fatia confere o modo `setor="Telecom"` (sem estoque, OP mista com duas partes) e atualiza o manual.
- **Medição de layout:** depois de mexer na fila ou na janela de embalar, rodar a medição do celular e do tablet (`ferramentas/auditoria_layout/`; a `saida_conjunta_medir.cjs` já cobre a fila e a embalagem com dados inventados) e o cenário C29 do teste de endereços se o cabeçalho da OP mudar.

---

## 11. Anexo — quem olhou o quê

| Especialista | Ângulo | Fontes |
|---|---|---|
| Almoxarifado (processo) | boas práticas de almoxarifado, estoque, contagem, kit, sobra | código, 20+ consultas de leitura |
| Logística e expedição | do kit fechado ao caminhão, frete, remessa, FOB | código, fluxograma de análise do envio, consultas |
| Frontend / UX | fila, janelas, teclado, tablet | código, 12 fotos de dados inventados, 4 fotos da tela real |
| Dados e banco | integridade, performance, números | código, ~38 consultas de agregação |
| Arquitetura de código | tamanho, acoplamento, testes, refatoração segura | código, histórico do git |
| PCP e compras | interfaces com PCP, Compras e Engenharia, KPI | código, consultas |
| Jornadas e casos de borda | 11 jornadas passo a passo, falhas no meio | código |

Os números de tempo (da liberação do PCP ao Kit OK) diferem entre os especialistas porque cada um usou um método (reconstrução pelo log, datas da OP); por isso aparecem como faixa. Antes de fixar uma meta nova, medir de novo com a data de liberação gravada (item 1.7).
