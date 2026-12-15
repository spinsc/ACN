# Plano — Almoxarifado: uma tela mais fácil e mais útil (11/12/2026)

> **Estado: análise feita, decisões do Matheus na seção 7 (11/12/2026) e a ONDA 0 construída em 11/12/2026 (ainda sem publicar); o resto NÃO foi construído.** Pedido do Matheus em 11/12/2026: "analisar a aba do Almoxarifado, pensar em melhorias e montar um plano para um uso melhor e mais fácil da tela".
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

Respeitadas (não mexer): Kit 100% travado por pendência com saída "Liberar c/ pendência"; a Serralheria não trava o kit; "Recebi" em três etapas; baixa por diferença; `movimentarEstoque` como único caminho; reserva na liberação do PCP e trava pelo saldo físico (reserva alheia só avisa, 25/09); Telecom sem estoque; o Almoxarifado nunca escolhe empresa e o endereço de entrega é do Comercial; serial por item e a lista de seriais pronta da Venda para Envio; remessa parcial e complemento; aviso grande de "pendência sanada" com "Entendi" por pessoa; saída conjunta (publicada hoje, sem uso: observar antes de mexer); alerta novo é vermelho; `intervaloVisivel`; leitura recusada nunca vale como vazio; lista agrupada por item; busca pelo carro só se pedirem.

**Revisões de decisão que o plano propõe (cada uma só com o seu OK):**
- **R1.** "A baixa de estoque não volta" ao cancelar ou devolver a OP (item 5.11) — só se o pessoal confirmar que o material volta de fato para a prateleira. **Em aberto.**
- **R2.** A regra da etapa 18e, "o relógio do PCP conta da chegada ao PCP" (item 3.3) — o relógio do PCP pararia durante o kiting. **Aprovada pelo Matheus em 11/12/2026 (D3).**
- **R3.** "A OP segue para o Comercial quando o frete SAI" (29/10) — só se a Logística pedir que a "carga retirada" mande (item 4.6); a alternativa sem revisão é acrescentar os dados sem mudar quando a OP anda. **Decidido (D9): não revisar; só acrescentar os dados.**
- **R4.** A reposição manual passar pela liberação do PCP (item 5.12) — hoje tem zero uso. **Em aberto (D6).**
- **R5.** O "estoque opt-in progressivo" (não obrigar os 4.721 itens) é substituído pela decisão do Matheus: no início de 2027 o estoque é contado e todos os itens entram no controle (Onda 5). **Aprovada (D7).**

---

## 5. O plano, em ondas

Esforço: **P** pequeno, **M** médio, **G** grande. Cada item diz o que prova que ficou pronto. Toda onda que mexe em gravação roda os testes de navegador **fora do horário** (regra do projeto) e, se tocar função, política, gatilho ou índice, passa pelo **ensaio de custo** e pelo `/saude-banco`.

### Onda 0 — Proteger o trabalho e o estoque (não muda o desenho da tela) — CONSTRUÍDA em 11/12/2026, falta publicar
Corrige risco real, é barata e destrava o resto. **O que entrou** (regras puras em `src/AlmoxarifadoSeguro.ts`; a tela só as chama; o manual do Telecom foi atualizado no mesmo trabalho):
- **0.1 FEITO.** Uma ação por vez, por ação: confirmar kit, salvar separação, falta, pendência, embalar, refazer a parte, as três ações em lote (seriais, kit de envio, falta/pendência), refazer a baixa e tentar de novo o frete. O botão desliga e muda o texto no 1º clique. Prova: o teste de navegador faz o clique duplo de verdade (dois cliques no mesmo instante) e conta UMA gravação e UMA linha de histórico.
- **0.2 FEITO, com uma sobra.** `setAlmox` (a porta de tudo o que muda a etapa na fila) só grava se a OP ainda está na etapa que a tela mostrava e confere a linha devolvida; antes de baixar o estoque (kit, separação salva, embalagem, lotes) a etapa é relida e, se mudou, NADA é feito. O recado ao andamento da OP passou a conferir erro (três lugares). **Sobra:** a primeira parte da OP mista/composta, a remessa parcial e o `refazer a parte` gravam a OP sem a conferência de etapa (ela é feita logo antes, na mesma ação); as duas cópias do pedido de frete continuam duas (agora cada uma é montada uma vez e guardada para o "tentar de novo").
- **0.3 FEITO, com uma sobra.** A janela de embalar não fecha ao clicar fora e o Cancelar pergunta quando ela foi mexida; o Cancelar do kit pergunta (e diz que SALVAR SEPARAÇÃO guarda o que foi separado); o lote de seriais e o de envio que param no meio mantêm a janela aberta só com as unidades e as linhas coladas que faltam. **Sobra:** "Reler endereço sem fechar a janela" não foi feito.
- **0.4 FEITO em parte.** As mensagens da tela passaram por `explicarErroDoBanco` (28 pontos); o pedido de frete que NÃO abriu vira faixa vermelha fixa com "Tentar de novo" (que confere antes se o frete já não abriu, para nunca abrir dois); "Falta material" e "Liberar com pendência" agora exigem a descrição que a janela já pedia. **Sobra:** a faixa do frete só existe enquanto a página está aberta; a detecção permanente (OP em "Aguardando Cotacao Frete" sem nenhum frete) fica para a Onda 6.
- **0.5 FEITO em parte.** Regras: 25 conferências e 26 defeitos plantados, todos pegos (`teste_almox_seguro_regras.mjs` e `plantar_defeitos_almox_seguro.mjs`). Navegador: 52 conferências com OPs inventadas e gravação simulada (`teste_almox_onda0.cjs`: falta e pendência, kit, refazer a baixa, embalar e frete). **Sobra:** o teste de caracterização completo (kit com divergência, lote pela tela, composta, Telecom, remessa parcial) não foi escrito.
- **0.6 FEITO (decisão D1).** O kit fecha mesmo com a baixa do estoque falhando, a OP leva a marca `kit_conferencia.baixa_pendente` (sem coluna nova), o aviso vermelho fixo diz a falha, e a faixa vermelha no topo do Almoxarifado (uma por OP) tem **"Refazer a baixa"** (seguro: a baixa é por diferença); leitura recusada das marcas vira faixa "não consegui conferir", nunca "nenhuma". O Telecom não tem estoque e não vê a faixa. **Custo:** uma leitura a mais a cada 30 s na tela do Almoxarifado (`oples`, ~600 linhas, filtro no jsonb); conferir no `/saude-banco` depois de publicar.

### Tela em abas (pedido do Matheus em 14/12/2026) — PUBLICADA em 14/12/2026
A tela empilhava nove assuntos e obrigava a rolar muito. Virou cinco abas, cada uma com endereço próprio (`#/almoxarifado/…`): **Fila** (a fila de kiting e o que espera o outro setor), **A conferir** (material de pendência e fabricação pronta, com o número de itens; virou aba no mesmo dia, porque a fabricação pronta, com 10 itens, empurrava os kits para baixo), **Estoque** (estoque sob controle e reposição), **Demandas** (as das OPs e as gerais) e **Histórico** (movimentações de OP, já aberto). Os avisos vermelhos ficam acima das abas; aviso de demanda cai na aba Demandas; o Telecom não muda. **Decidido com o Matheus: abas novas entram conforme a tela for sendo melhorada.** Testes: `teste_almox_abas.cjs` (navegador, 67 conferências, dados inventados) e a tela nos cenários C45 e C46 do `teste_enderecos.cjs`. **Visto ao testar (já era assim):** o Histórico mostra as movimentações de TODOS os setores, não só as do Almoxarifado.

### Onda 1 — A fila passa a ajudar a decidir

**FEITA em 14/12/2026** (regras em `src/AlmoxFila.ts`, leitor em `src/LeitorDeSerial.ts`; testes `teste_almox_fila_regras.mjs` (12) e `teste_fila_por_prazo.cjs` (20)). 1.1 a 1.6 e 1.8 como descritos abaixo. **Diferenças do que estava escrito:** 1.7 grava `data_liberacao_almox` a CADA entrada na fila (inclusive a volta da produção para refazer o kit), e não "sem sobrescrita", para o "há N dias" recomeçar; o passado NÃO foi preenchido (a OP sem a data usa a liberação do PCP; a 1589.2608/01, devolvida em 13/11, aparece contando de 14/09 até sair da fila). 1.8: o cursor já vem no primeiro serial só quando ele está à vista (na janela de embalar, em que os seriais ficam no fim, a janela não pula). A linha da fila não virou componente à parte (6.7).

- **1.1** Colunas "Prazo de entrega" e "Na fila há N dias" (contado da liberação do PCP), selo vermelho em atrasada; o cliente aparece na linha. [P]
- **1.2** Ordem padrão: vencidas primeiro, depois prazo crescente, com a alternativa "mais antigas" (decidido por você, D2). [P]
- **1.3** Chips de filtro no endereço (`useFiltroNoEndereco`): Todas · Posso fechar agora · Esperando material · Com falta · Envio · Adaptação. [P/M]
- **1.4** Linha enxuta: UMA ação principal; "Falta material", "Liberar c/ pendência", "Devolver" e "Ver" vão para o menu ⋯; vermelho só para alerta; Status Kit, Obs. e Responsável aparecem só quando preenchidos (decidido por você em 11/12). [M · risco médio: tira atalhos que a equipe usa]
- **1.5** Botão bloqueado explica em texto na própria linha ("Falta chegar: … prev. dd/mm"), sem depender do mouse. [P]
- **1.6** Atualização sem pulo: "2 OPs novas — atualizar"; o aviso grande espera enquanto houver janela aberta; intervalo de 60 s com o motivo escrito (há uma pessoa só no Almoxarifado). [P]
- **1.7** O PCP grava `data_liberacao_almox` ao liberar o kiting (e no lote), sem sobrescrita; preenchimento do passado pelos logs só com OK, relatando a contagem. [P/M · depende do PCP]
- **1.8** Leitor de código de barras (o equipamento existe e o sistema não o aproveita): Enter avança para o próximo serial ou campo, autofocus no primeiro serial, aviso ao vivo de serial repetido (embalagem e checklist). [P/M]
- *Depende de extrair a linha da fila em componente (item 6.7).*

### Onda 2 — Falta, pendência e devolução viram informação
**2.5 FEITA em 15/12/2026** (a devolução com categoria). **2.1 e 2.2 FEITAS em 15/12/2026, primeira etapa da D4** (itens e aviso; o pedido de compra pronto, com OP, prazo e prioridade, é a 2.3, feita no mesmo dia). **2.6 e 2.4 FEITAS em 15/12/2026:** **2.6** "Reabrir meu kit" (`ReabrirKit.ts`, `ReabrirKitDados.ts`, `ReabrirKitTela.tsx`): no fim da aba Fila do Almoxarifado e do Telecom, o bloco "Reabrir um kit que já fechei" lista os kits fechados nos últimos 7 dias ("Mostrar todos" traz os antigos) que o PCP e a Produção ainda não pegaram (a OP em "Kit OK - Aguardando PCP" ou "Aguardando Inicio Producao", kit fechado ou liberado com pendência, não pausada, fora de saída conjunta e de OP mista); "Reabrir meu kit" pede o motivo (5 letras ou mais) e a confirmação, devolve a OP à fila ("Aguardando Almox", kit aberto, separação como estava: a baixa do estoque trabalha pela diferença, então o kit refeito não conta o material duas vezes), grava a observação, o histórico e o andamento e **avisa o PCP** na caixa de Menções (`alvosDoPcp`, a mesma regra de `quemRecebeNoPcp`); a gravação só vale se a OP ainda está na etapa e com o kit que a tela mostrava, e o aviso que não sai fica em vermelho sem desfazer a reabertura; só lê quando o bloco abre, sem consulta periódica. **2.4** sinal de estoque na linha (`SinalDeEstoque.ts`, `SinalDeEstoqueDados.ts`): a OP na etapa de separar, com lista de material, ganha o selo vermelho "Estoque não cobre: <item>" (ou "N itens") quando o saldo FÍSICO de um item sob controle de estoque não cobre a lista (a mesma conta da trava do Kit 100%; descontando o que a OP já baixou, num kit reaberto); o detalhe diz quanto precisa, quanto há e quanto falta; o filtro "Posso fechar agora" deixa a OP de fora; a leitura é em lote (1 pedido de cadastros e 1 de movimentos por ciclo da fila), leitura recusada vira faixa vermelha ("não foi possível conferir"), nunca "o estoque cobre"; Venda para Envio e Telecom não entram. **É só sinal: o botão do kit segue com as regras de sempre; duas OPs que disputam o mesmo saldo não se enxergam.** Nenhuma mudança no banco. Testes em `ferramentas/teste_enderecos/`: `teste_reabrir_kit_regras.mjs` (9) e `plantar_defeitos_reabrir_kit.mjs` (28 defeitos), `teste_reabrir_kit.cjs` (navegador, 25), `teste_sinal_de_estoque_regras.mjs` (11) e `plantar_defeitos_sinal_de_estoque.mjs` (22), `teste_sinal_de_estoque.cjs` (navegador, 14); **2.3 FEITA em 15/12/2026, fecha a Onda 2** (só código, sem mudança de banco): o pedido de compra que o controle de estoque abre quando falta material para uma OP (`garantirRequisicaoReposicao`, `Estoque.tsx`) agora sai COM o número da OP (`opl`), o **prazo da OP** (a data de entrega; vazio se a OP ainda não tem) e a prioridade **"OP parada"**, com o título "Falta para a OP A1234 — <item>" e a observação que diz que foi automático, a OP e o cliente (`PedidoDaFaltaDaOp.ts`, `dadosDaRequisicaoDaFalta`). Continua ligado ao ITEM (`vinculo_tipo = 'estoque'`): é por esse elo que as duas travas contra pedido repetido que dependem do número da OP (`reposicaoEmAberto` e `quantidadeJaPedidaParaOps`) passam a enxergá-lo (antes, os 14 pedidos que existiam nasceram sem OP e nenhuma trava os via). **No Compras** o pedido ganha o selo vermelho "Falta para a OP" com a OP no detalhe (a reposição da prateleira segue verde, "Reposição de estoque"), e a prioridade "OP parada" é a quarta, ao lado de Alta, Média e Baixa, no quadro "O que foi pedido" e em Minhas Solicitações (`prioridadeDoPedido`). **Na OP:** a linha da fila do Almoxarifado mostra o selo "Aguardando PC-… · prev. dd/mm" (vários pedidos: "Aguardando 2 pedidos · o último chega 22/12", ou "· 1 ainda em compra" sem prometer data; previsão que passou: vermelho "Atrasado: PC-… · prev. …"), lido em UMA leitura por ciclo da fila para todas as OPs (`PedidoDaFaltaDaOpDados.ts`), e o quadro "Compras" do Dossiê da OP lista o pedido da falta com a previsão de chegada (`lerComprasLigadas`). **É só informação: não trava o Kit 100% nem aparece como pendência da OP** (o índice de pendências segue ignorando o pedido ligado ao item, de propósito). Leitura recusada vira faixa vermelha ("não foi possível conferir"), nunca "a OP não espera nada". O Telecom não tem a leitura (não tem estoque). Testes em `ferramentas/teste_enderecos/`: `teste_pedido_da_falta_regras.mjs` (20), `plantar_defeitos_pedido_da_falta.mjs` (35 defeitos, todos pegos), `teste_pedido_da_falta.cjs` (navegador, 29, chama a gravação real da tela) e `teste_pedido_da_falta_compras.cjs` (6); dois `Livre` saíram (`origemDaRequisicao` e `lerComprasLigadas`). **Os 14 pedidos antigos não foram mexidos.** Fica de fora, de propósito: o botão "Pedir este item" dentro do checklist do kit (o pedido manual) e a lista de itens nas ações em lote de falta e pendência. **Itens 2.1 e 2.2:** a janela de **Falta material** e a de **Liberar com pendência** do menu da linha trazem a lista de itens que ainda faltam separar (a diferença entre a BOM e o que já foi separado, `FaltaDeMaterial.ts`), o almoxarife marca os itens e a quantidade de cada um e escreve o motivo (obrigatório); grava como antes (`obs_almox` agora com a lista), e o **PCP e o Compras são avisados** na caixa de Menções e no andamento da OP (`FaltaDeMaterialAviso.ts`, `MencaoDaOp.ts`). **Escolha do Matheus (15/12/2026): no Compras avisa o responsável cadastrado para o perfil Compras e, sem ele, as pessoas do perfil Compras (hoje 2), não quem só tem a aba.** OP sem lista de material (rádio sem veículo) segue só com o texto; a falta em lote avisa UMA vez e segue com texto livre. **Ficou de fora:** o botão "Pedir este item" dentro do checklist da separação (a janela do menu lê o que já foi SALVO da separação) e a lista de itens nas ações em lote. Testes: `teste_falta_de_material_regras.mjs` (16), `plantar_defeitos_falta_de_material.mjs` (29 defeitos, todos pegos) e `teste_falta_de_material.cjs` (navegador, 24, com layout em celular e tablet). O resto da Onda 2, 2.3, 2.4 e 2.6, ainda NÃO foi construído. Regras em `src/Devolucao.ts`, janela em `src/DevolverOp.tsx`, aviso em `src/DevolucaoAviso.ts`, relatório em `src/DevolucoesPorVeiculoTela.tsx`; banco: tabela `op_devolucoes` (só se acrescenta, ninguém altera nem apaga), coluna `oples.almox_horas_na_fila` e a regra de medição refeita (`supabase/sql/almox_devolucao.sql`, `_reverter` e `_teste` com 8 conferências, tudo desfeito; custo igual ao de antes). **Como ficou:** a devolução ao PCP pede **categoria** (as 8 do plano) e motivo, e só vale se a OP ainda está na etapa que a tela mostrava; **a data de chegada ao PCP NÃO recomeça** (a OP que nunca teve essa data a ganha) e, para o relógio do PCP continuar certo, o banco soma TODAS as passagens da OP pela fila do Almoxarifado em `almox_horas_na_fila` (`tempoDoPcp` desconta a soma e a passagem em curso; OP sem a soma segue pela conta de antes; reenviar a OP do Comercial ao PCP, que recomeça a chegada, zera a soma); o PCP é **avisado** (os responsáveis do perfil PCP e quem tem a aba PCP, fora o Admin só com a aba, quem devolve e a conta de teste; aviso na caixa de Menções e no andamento da OP); a triagem do PCP mostra o selo vermelho **Devolvida N×** e o motivo da última (a janela de configurar a OP mostra a mesma faixa no topo; no lote, "N já devolvida(s)"); a **OP mista** avisa na janela quais partes já feitas se perdem; o **Telecom devolve ao Comercial a OP que nasceu direto nele** (Rádio sem veículo e sem data de chegada ao PCP; `nasceuDiretoNoTelecom`) e, reenviada pelo Comercial, ela **volta ao Telecom** ("Aguardando Almox") sem passar pelo PCP (se o Comercial escolheu um veículo do catálogo, já não é direta e segue ao PCP); novo relatório **Relatórios › Devoluções** (por veículo, com o período de 30, 90 ou 180 dias; as devoluções de antes da categoria entram como "sem categoria", lidas do histórico da OP, sem gravar nada). **Suposições a confirmar:** a categoria é exigida também na devolução do Telecom ao Comercial; a devolução ao Almoxarifado e a do PCP ao Comercial seguem só com o motivo; quem recebe o aviso no PCP é a mesma regra do aviso de "veículo chegou". Testes em `ferramentas/teste_enderecos/`: `teste_devolucao_regras.mjs` (13), `plantar_defeitos_devolucao.mjs` (36 defeitos, todos pegos) e `teste_devolucao.cjs` (navegador, 40, dados inventados e gravações bloqueadas, com layout em celular e tablet).
- **2.1** (decidido, D4, em duas etapas: primeiro itens e menção, depois o pedido) Hoje o almoxarife avisa indo à sala do PCP ou mandando uma demanda de pedido de compra ao Compras: o novo caminho reaproveita esse pedido de compra. "Falta material" dentro do checklist: a linha com separado < planejado ganha "Pedir este item" (quantidade que falta); ao confirmar, menção ao PCP e ao Compras e requisição já com OP, prazo e prioridade "OP parada", com a trava de duplicidade que existe (`reposicaoEmAberto`); vira pendência da OP e o aviso de "pendência sanada" fecha o ciclo quando o material chega. Texto obrigatório. [M/G · depende de PCP e Compras]
- **2.2** "Liberar c/ pendência" exige o motivo e lista os itens (não só texto livre). [P]
- **2.3** (FEITA em 15/12/2026) O pedido automático da falta da OP passa a levar OP, prazo e prioridade; as duas travas que dependem de `opl` passam a enxergar esses pedidos; a OP mostra "aguardando PC-…, previsão" como informação. [P/M]
- **2.4** (FEITA em 15/12/2026) Sinal de falta de estoque na linha, antes de abrir o kiting, para os itens controlados (uma leitura em lote por ciclo). [M]
- **2.5** (decidido, D5) Devolução ao PCP com categoria (quantidade, item faltando, item a mais, chicote, regra do veículo, venda, rádio→Telecom, outro) mais texto; o motivo aparece na triagem do PCP com menção ao responsável; a data original é mantida e a OP mostra "devolvida N×"; relatório por veículo para corrigir a estrutura uma vez só; aviso do que será descartado na OP mista; o Telecom devolve OP direta ao Comercial. [M · depende do PCP]
- **2.6** (FEITA em 15/12/2026) "Reabrir meu kit" (com motivo) enquanto o PCP e a Produção não pegaram a OP. [M]

### Onda 3 — Medir o Almoxarifado

**FEITA em 14/12/2026, 3.1 a 3.4** (banco aplicado e telas publicadas em 14/12). O banco anota a entrada e a saída da fila (gatilho `oples_medir_almoxarifado`, `supabase/sql/almox_medicao.sql` e `_reverter`, `_teste` com 13 conferências), em horas úteis (`horas_uteis`, a mesma conta da tela: seg a sex, 8h às 17h45, sem feriados). **Passado preenchido com o OK do Matheus: 334 OPs** dos últimos 90 dias (cópia do antes em `almox_medicao_passado_antes`; OP na fila não teve as datas mexidas). Motivo da espera: lista completa escolhida pelo Matheus, no menu ⋯ da linha e do lote, com histórico; some sozinho quando a OP volta a entrar na fila. O relógio do PCP desconta o tempo de fila (`src/RelogioDoPcp.ts`). Painel no alto da aba Fila (só Almoxarifado). Testes: `teste_almox_fila_regras.mjs` (16) e `teste_almox_medicao.cjs` (12). Junto foi corrigido um furo do 5.6: na OP mista, fechar o kit fora da fila (pendência sanada) ou com diferença apagava do campo da OP o serial do outro setor (`seriaisDasPartes`, `SeparacaoEnvio.ts`).

**Os números reais:** nos 90 dias, metade dos kits fechou em até 6 h úteis e a média é 36 h (a cauda longa puxa); **nos últimos 30 dias metade levou mais de 18,9 h úteis** (138 kits). **Indicador (14/12/2026, escolha do Matheus):** o do Almoxarifado, no Dashboard e nas Metas KPI do Admin, lia as demandas abertas ao Almoxarifado (nenhuma até hoje, por isso vinha "Sem dados") e passou a ser a **mediana do tempo do kit dos últimos 30 dias** (`medianaDosKits`, `AlmoxFila.ts`), o mesmo número do painel da tela, com a meta de 8 h e a tolerância de 24 h mantidas (hoje 18,9 h, "Atenção"). Com isso 3.3 está feita. **Limites:** pausa pelo Comercial e espera de material contam como tempo do Almoxarifado (o motivo explica, não desconta); rádio (Telecom) fica de fora do indicador; a OP que volta para refazer soma as passagens.

- **3.1** Gravar `tempo_almoxarifado_horas` (em horas úteis) e `data_recebimento_almox` no Kit OK; preenchimento dos 90 dias pelo log só com OK. [M]
- **3.2** "Motivo da espera" com lista fixa (material, BOM, aguardando Comercial, lote…), para a cauda longa ter causa. [P]
- **3.3** (revisão R2, **aprovada**, D3) O relógio do PCP para durante o kiting; a meta de 8 h/24 h é revista com os números reais. [P/M]
- **3.4** Painel curto "Almoxarifado hoje": OPs na fila, vencidas, mediana, a mais antiga. [P]

### Onda 4 — Janela de embalar e expedição
- **4.1** Reordenar a janela: Separar → Embalar → Fotos → Destino (recolhido quando completo), com faixa de progresso fixa; linha "Falta: …" ao lado do botão Finalizar no molde do SAC, com rolagem até o campo. [M]
- **4.2** Teclado e toque: peso e medidas com teclado numérico (`inputMode`), alvos de toque de 40 px, "/" foca a busca (o uso é em computador na bancada; o tablet é secundário). O leitor de código de barras está no 1.8. [P]
- **4.3** "Repetir a embalagem da unidade anterior" nos lotes. [P]
- **4.4** Checklist neutro: sem âmbar nem vermelho enquanto o item está em zero; observação obrigatória só em separação parcial ou a mais. [P]
- **4.5** Logística, sem revisão de decisão: menção à Logística quando nasce um frete CIF e contador "N em cotação, o mais antigo há X dias" no topo da aba Fretes; data prevista do frete vinda da cotação (`prazo_entrega`) e não da data de entrega da OP; pedir o código de rastreio ao confirmar a saída (as colunas existem); o pedido de cotação leva o detalhe dos volumes. [P cada]
- **4.6** (decidido, D9: sem revisão; só acrescentar os dados, a OP continua andando quando o frete sai) Data/hora de coleta combinada e botão "Carga retirada" (data real, quem retirou, volumes conferidos, foto); selo vermelho "retirada sem NF"; no FOB, "retirada combinada para" e "quem retira" e a lista "Aguardando retirada". [M]
- **4.7** Packing list e etiqueta por volume — só se a conversa confirmar a dor (hoje 1 de 26 fretes tem mais de um volume), reaproveitando o padrão de etiquetas do recebimento. [M]
- **4.8** Os 12 fretes antigos parados em trânsito desde 14/10: encerrar em lote **só com pedido**, relatando a contagem.

### Onda 5 — Estoque 2027: contar tudo e pôr tudo no controle
Decisão do Matheus em 11/12/2026: **no início de 2027 o estoque é contado e todos os itens entram no controle** (hoje 17 de 4.721 têm a marca `controla_estoque`). A contagem será **em papel ou planilha, com digitação**; o **endereço de prateleira vem antes** da contagem; a **trava do kit pelo saldo físico fica, com o atalho "contar agora"**. O **escopo** (todos os itens, só o que sai, ou limpar o cadastro e contar o resto) o Matheus decide depois. O prazo é curto: o que segue é o caminho mínimo, na ordem da seção 6.
- **5.1 FEITO em 11/12/2026 (só leitura, nada desativado).** Ferramenta `ferramentas/estoque_2027/levantar_itens.cjs` (gera a planilha `ESTOQUE_2027/itens_para_a_contagem_2027.csv`, fora do git porque traz nomes e códigos da empresa; pode ser rodada de novo antes da contagem). **Resultado, sobre os 4.721 itens ativos:** **424** têm uso real na fábrica (BOM, venda, movimento de estoque, reserva, demanda ou reposição); **214** só aparecem em pedido de compra ou na estrutura de instalação; **4.083 (86%) não têm sinal nenhum** — 615 deles foram cadastrados desde setembro (ainda não usados) e 3.468 são antigos ou da importação do Focco; 267 dos sem sinal são serviço (GENERICO) ou ativo imobilizado, que nem entram na prateleira. Por categoria (ativos / uso real): revenda 1.588 / 149; produto em processo 1.076 / 117; uso e consumo 887 / 9; matéria-prima 777 / 78; genérico 260 / 41; sem categoria 51 / 25; imobilizado 51 / 0. A BOM só existe desde 09/09/2026 (283 OPs, 370 itens, 5.860 linhas): **25 itens cobrem metade das linhas, 72 cobrem 80%, 117 cobrem 90%, 163 cobrem 95% e 312 cobrem 99%.** **Cuidado:** "sem sinal" NÃO é "nunca será usado" (a janela é de três meses e o estoque só se move desde 24/09/2026): quem decide em cima da planilha é o PCP com o Almoxarifado. **Opções de escopo para o Matheus decidir:** (a) contar os 4.721 (3.900 contagens serão zero: pouco proveitoso); (b) contar só o que a fábrica usa e o que se compra, cerca de 640 itens, e ir acrescentando na prateleira o que for achado fora da lista (a tela já tem "Colocar mais um item sob controle"); (c) antes, limpar o cadastro (desativar os 3.468 antigos sem sinal, só com a lista revisada e o OK dele, relatando a contagem) e contar o resto. Recomendação: (b), com a planilha na mão do PCP.
- **5.2 FEITO em 14/12/2026** (coluna criada no banco com o OK do Matheus, `supabase/sql/cadastro_itens_local_estoque.sql`: texto livre em maiúsculas, até 20 caracteres, vazio = ninguém anotou; o endereço aparece na conferência do kit (só no Almoxarifado), ordena a lista impressa, com os sem endereço no fim, e se anota na aba Estoque, que filtra também por ele, e na ficha do item; testes `teste_local_estoque_regras.mjs` e `teste_local_estoque.cjs`; falta a carga em lote (5.3) e a lista de contagem (5.4) levarem o endereço). Desenho original: Local de armazenagem: coluna `local_estoque` no cadastro (migração e regeneração da fatia de tipos), preenchida durante a contagem; depois o checklist mostra o local e a lista de separação sai na ordem do caminho. [P/M]
- **5.3 FEITO em 14/12/2026** (saldo inicial em lote). Aba Estoque, botão **Carregar planilha**: baixar o modelo (já vem com os itens controlados, na ordem das prateleiras, quantidade em branco), enviar o .xlsx ou .csv ou colar do Excel, **conferir** (saldo de hoje, contado, diferença, endereço, o que entra no controle) e só então gravar. Ficam de fora, em vermelho e com o motivo: código não encontrado, item desativado, Conjunto Elétrico, código repetido (todas as linhas), unidade diferente e quantidade inválida. **Quantidade em branco não vale zero.** O banco grava em blocos de 200, cada bloco tudo ou nada, pela função `estoque_carregar_saldo` (`supabase/sql/estoque_carregar_saldo.sql`, `_reverter` e `_teste`, 11 conferências desfeitas no fim; 200 itens em 0,2 s), que recusa o bloco se o saldo mudou depois da conferência; cada item vira um movimento de "contagem" com o saldo de antes. **Decidido com o Matheus:** o Almoxarifado também carrega (como quem gere o estoque) e **a carga não pede compra sozinha**: o fim avisa quantos ficaram no mínimo e manda usar "Conferir mínimos". A conferência e o relatório do que foi gravado saem em planilha. Testes: `ferramentas/teste_enderecos/teste_carga_de_saldo_regras.mjs` (22) e `teste_carga_de_saldo.cjs` (30, navegador, sem ler nem gravar o banco). **Atenção na contagem:** a quantidade contada substitui o saldo, então grava-se logo depois de contar.
- **5.4 FEITO em 14/12/2026** (lista de contagem e recontagem cega). Aba Estoque, botão **Lista de contagem**: os itens sob controle (filtrando por grupo do estoque e pelo começo do endereço) **ou uma lista de códigos colada** (serve para a primeira contagem, inclusive item fora do controle; o código que não existe ou está desativado aparece em vermelho); **Imprimir** (folha sem o saldo do sistema, na ordem dos endereços, com quem contou, quem conferiu e linhas para o que for achado fora da lista) e **Baixar planilha** no mesmo formato que o Carregar planilha lê. A janela **Contar** passou a abrir **vazia e sem o saldo**: só depois de digitar o sistema compara com o saldo de agora e, se diferir, mostra os dois e pede para conferir antes de gravar; se não conseguir ler o saldo, não grava. A tabela atrás da janela continua mostrando o saldo: a contagem cega de verdade é a da folha impressa. Regras em `src/ListaDeContagem.ts`; testes `ferramentas/teste_enderecos/teste_lista_de_contagem_regras.mjs` (9) e `teste_lista_de_contagem.cjs` (27, navegador, sem ler nem gravar o banco).
- **5.5 FEITO em 14/12/2026** ("Contar agora"). Na linha do kit sem saldo, quem cuida do estoque (Almoxarifado, Admin e gerentes) tem o botão **Contar agora**: abre a mesma contagem cega da aba Estoque por cima do kit, com o aviso de somar o que já foi separado e não salvo; o saldo corrigido fica no extrato com "Contado na separação da OP N" e a ligação à OP; a linha destrava na hora, sem perder o que foi digitado. A trava do Kit 100% continua igual, e o aviso dela aponta o botão. O Telecom não tem estoque e não mostra o botão. Sem mudança no banco. Teste `teste_contar_no_kit.cjs` (22).
- **5.6 FEITO em 14/12/2026** (reservas que fecham). **No banco:** gatilho `oples_reservas_acompanhar` (`supabase/sql/estoque_reservas_acompanham_a_op.sql`, `_reverter` e `_teste`, 11 conferências desfeitas no fim): a reserva fecha com o kit (**Kit OK**), a fatura e o cancelamento, e se ajusta quando a lista de material muda com a OP esperando o kit; o que já foi baixado fica como consumido; não pede compra. **Furo achado e decidido com o Matheus:** o "Sanar pendência" do PCP fechava o kit sem conferência, então o material nunca era baixado (7 reservas presas, nas OPs 1673.2609/01 e A1701.2610). Agora o PCP **só avisa** (botão **Pendência sanada**, grava o aviso na observação do Almoxarifado; a OP não muda de etapa) e **quem fecha o kit é o Almoxarifado**, conferindo; a OP que já saiu da fila aparece em **A conferir** e fecha sem mudar de etapa (`src/PendenciaSanadaPeloPcp.ts`). **Lista:** aba Estoque, botão **Reservas** (quem está segurando cada item, as presas no alto, **Soltar** com motivo). **Limpeza feita com o OK do Matheus:** soltas as **58 reservas (45 OPs, 123 unidades)** de kit já fechado dos itens 782 e 819, fora do controle desde 13/11, entre elas as 3 de OPs faturadas (`supabase/sql/estoque_reservas_soltar_suportes_20261214.sql` e `_reverter`); restavam 22 abertas. Testes: `teste_reservas_regras.mjs` (7) e `teste_reservas_e_pendencia.cjs` (29). Manual do Telecom atualizado.
- **5.7 FEITO em 14/12/2026** (retirada de balcão). Decisão do Matheus: **destino obrigatório e já sugerido**. **Quem retirou** vem da lista do RH (com "Outra pessoa (de fora)" para digitar; se a lista não vier, a tela diz e deixa digitar); **para onde foi** é um centro de custo ou uma OP (o "Uso geral" virou o centro **PROD-008.05**), e o centro já vem pelo setor de quem retira: Serralheria 008.01, Produção 008.02, Chicotes 008.03, Engenharia 008.04, Rádio PROD-006; os demais, uso geral. Quem escolhe o centro à mão não o vê trocado. Regras em `src/RetiradaDeBalcao.ts`; testes `teste_retirada_regras.mjs` (6) e `teste_retirada_balcao.cjs` (18). Sem mudança no banco; as 125 retiradas antigas não foram mexidas. **Falta:** nenhuma tela soma as retiradas no centro de custo (o destino só aparece no extrato do item).
- **5.8** Mínimo e ideal: a varredura de mínimos só olha itens com mínimo definido; itens controlados sem mínimo só têm saldo, sem pedido automático. Definir os mínimos por ondas depois da contagem, começando pelos mais usados (26 itens cobrem 50% das linhas de BOM). [M]
- **5.9** Entender por que quatro suportes saíram do controle em out/nov (saldo congelado), para o abandono não se repetir: pergunta ao pessoal.
- **5.10** Etiqueta de caixa de kit e lista consolidada de várias OPs, por onda, imprimindo direto da fila. [M]
- **5.11** (revisão R1, em aberto) Devolução de sobra: motivo `devolucao_de_op` e a pergunta "o que já foi separado voltou à prateleira?" ao devolver ou cancelar a OP. [P/M]
- **5.12** (revisão R4, em aberto, D6) Reposição manual: o pessoal avisa a falta indo à sala do PCP ou mandando uma demanda de pedido de compra ao Compras, o que explica o zero uso do botão; decidir junto com a Onda 2.

### Onda 6 — Banco e código (corre junto das outras)
- **6.1 FEITO em 14/12/2026** (fila leve; escolha do Matheus: "1 minuto e só o que mudou"). Medido antes: as 16 OPs da fila eram 520 KB por leitura (a BOM, as observações do Comercial e os itens vendidos, 400 KB) a cada 30 s. Agora a tela pergunta ao banco a impressão digital de cada OP (função de leitura `almox_fila_marcas`, `supabase/sql/almox_fila_marcas.sql` com `_reverter` e `_teste`; 1,5 KB, 8 ms) e baixa só as que mudaram, a cada 1 minuto; sem a função, lê tudo como antes. Vale para o Almoxarifado e o Telecom. Testes `teste_fila_leve_regras.mjs` (5) e `teste_fila_leve.cjs` (9). **Ficou de fora:** o índice de pendências (uns 150 KB por leitura) continua vindo inteiro, e a lista de recebimento de pendência segue pelos ids.
- **6.2** **Pré-requisito para ligar o controle em todos os itens (2027).** Função atômica `estoque_baixar_kit(op, linhas)`: trava a OP, lê o já baixado dentro da transação, baixa só os itens controlados (uma chamada por OP, em vez de ~19 inúteis), consome a reserva, tudo ou nada; o kit em lote passa a usá-la. Cobre baixa parcial, clique duplo e a lentidão do lote. [M/G · risco médio, núcleo do estoque: ensaio de custo e teste com a conta ZZTESTE]
  **Função APLICADA no banco em 11/12/2026, com o OK do Matheus:** `supabase/sql/estoque_baixar_kit.sql` (a função), `_reverter.sql` e `_teste.sql` (17 conferências, tudo desfeito, 0 falha, 19 itens em 20 ms; nada ficou no banco). A função trava a OP (trava por transação), lê o já baixado dentro da transação (a mesma conta de `lerJaBaixadoNaOp`), baixa só a diferença dos itens com controle pelo mesmo `estoque_movimentar`, acompanha a reserva (consome o que saiu, devolve o que voltou) e devolve o resumo; qualquer falha desfaz o kit inteiro. A reposição automática continua na tela. Depois de aplicada: permissões conferidas (a chave pública não executa), CPU do banco normal (377 ms) e 0 timeouts; nenhuma tabela, política, gatilho ou índice foi tocado, por isso sem ensaio de custo. **Tela ligada em 11/12/2026 e publicada em 14/12/2026:** `baixarKitDaOp` (`Estoque.tsx`) agora é UMA chamada a `estoque_baixar_kit` (os cinco pontos do Almoxarifado que dão baixa passam por ela: kit unitário, separação parcial, embalagem de envio, kit em lote e refazer a baixa); `consumirReserva` e `devolverReserva` saíram da tela (a reserva é acompanhada dentro da transação); a reposição automática segue na tela, agora lida de uma vez para todos os itens movidos (`lerParaReposicao` + `conferirReposicaoDoMovimento`, a mesma conta extraída de `movimentarEstoque`). **Efeito a saber:** o reservado que entra na conta da reposição é lido DEPOIS de a reserva ser consumida (antes, antes), então a conta fica mais exata. Build ok, `teste_almox_onda0.cjs` com 58 conferências (6 novas: a baixa é uma chamada só, com a OP e a linha; a que dá certo e deixa saldo negativo chega à tela sem marca de falha; refazer é uma chamada) e regressão de fotos do envio, garantia e saída conjunta sem falha. **No ar desde 14/12/2026** (conferido no site publicado; banco sem travas nem erros). Na conferência daquela manhã ninguém tinha dado baixa de kit pela tela nova ainda: o primeiro uso real ainda não foi visto.
- **6.3** Função atômica de fechar a embalagem — só se aparecer incidente (hoje sem caso). [G]
- **6.4** Proteger o extrato: gatilho que proíbe alterar ou apagar `estoque_movimentos` e `estoque_atual` só pela função. [P/M]
- **6.5** Preencher a `empresa` dos kitings antigos pela OP — só com pedido (inventário por CNPJ).
- **6.6** Índice parcial em `oples(status_geral)` — só se passar de ~2 mil OPs.
- **6.7** **Refatoração em fatias** (cada uma publicável e provada pelo teste da 0.5): regras puras em `.ts` (conferência do kit, planejamento da embalagem, `capacidadesDoSetor(setor)` no lugar dos 37 `doTelecom`) → camada de gravação (`registrarMovimentoDaOp`, `registrarRecado`, `abrirFreteDaEmbalagem`) → hook `useFilaDoAlmoxarifado` (leituras em paralelo, descarta resposta velha) → janelas em componentes (reposição, falta/pendência, lote, depois a do kit e por último a de embalar) → fila apresentacional → `Estoque.tsx` dividido com barril de reexportação. **Não** separar o Telecom em outra tela, **não** criar máquina de estados nem mexer no vocabulário de `status_geral`/`status_almox`, **não** trocar `ItemE`/`Opl` por uniões grandes de uma vez, **não** memoizar sem medir (a fila tem 19 linhas).

---

## 6. Ordem sugerida — com o caminho crítico até a contagem de 2027

O prazo da contagem (início de 2027, daqui a poucas semanas) manda na ordem. **Caminho crítico: precisa existir antes de ligar o controle em todos os itens.**
1. **Onda 0** (segurança): curta e sem mudar o desenho; as regras puras do 6.7 que a 0.5 exige entram junto.
2. **6.2 baixa atômica do kit** (e a 6.1, fila leve): com tudo controlado cada kit baixa todos os itens de verdade (hoje só 138 de 410 kits tiveram baixa real); sem isso o kit em lote estoura o tempo, como já aconteceu em 24/11 com ~500 idas ao banco.
3. **Em paralelo, prontos antes da contagem:** 5.1 (levantamento do escopo), 5.2 (endereço), 5.3 (saldo inicial em lote), 5.4 (listas de contagem), 5.6 (reservas que fecham), 5.7 (retirada de balcão).
4. **A contagem** (Almoxarifado, em papel) e a carga do saldo inicial; ligar o controle por blocos, olhando o `/saude-banco` a cada bloco.
5. **5.5 "contar agora"** pronto antes de a trava do kit valer para todos os itens.

**O resto** corre junto, **uma sessão por vez no `AlmoxarifadoTab`** (53 commits desde 01/10; outras sessões o tocam): Onda 1 (fila) com a 1.7 (data de liberação); Onda 3 (medir); Onda 2 (falta, pendência, devolução; precisa da conversa com o PCP e o Compras); Onda 4 (embalar e expedição); 6.7 (refatoração) conforme cada fatia pede.

**Aviso honesto:** o plano inteiro não cabe em três ou quatro semanas. O mínimo para a contagem de 2027 é o caminho crítico acima; a fila por prazo (Onda 1) é barata e pode entrar no meio.

---

## 7. Decisões do Matheus (11/12/2026)

| # | Decisão | O que muda no plano |
|---|---|---|
| D1 | Kit com a baixa de estoque falhando: **fechar com aviso vermelho fixo e botão "refazer a baixa"** | item 0.6; a função atômica 6.2 resolve de vez |
| D2 | Ordem da fila: **vencidas primeiro, depois por prazo**, com "mais antigas" a um clique | item 1.2 |
| D3 | **Sim, os dois:** o tempo do Almoxarifado passa a ser medido (nasce em "liberar kiting") e o relógio do PCP para durante o kiting (**revisão R2 aprovada**); a meta de 8 h/24 h se revê com os números | itens 1.7 e 3.1 a 3.3 |
| D4 | **"Falta material" estruturada, em duas etapas:** primeiro itens e menção ao PCP e ao Compras, depois o pedido automático com OP, prazo e prioridade "OP parada" | itens 2.1 a 2.3 |
| D5 | **Devolução ao PCP completa:** categoria, motivo visível na triagem do PCP, menção, data original mantida e selo "devolvida N×" | item 2.5 |
| D6 | Reposição manual: **descobrir por que ninguém usa** antes de mexer (resposta parcial abaixo) | item 5.12 |
| D7 | **No início de 2027 o estoque é contado e tudo entra no controle** (substitui o "estoque opt-in progressivo": **revisão R5 aprovada**). Escopo: o Matheus decide depois. Contagem **em papel ou planilha, com digitação**. **Endereço antes da contagem.** Trava do kit mantida, **com o atalho "contar agora"** | Onda 5 inteira e a ordem da seção 6 |
| D8 | Reservas abertas: **listar e liberar só as 3** de OPs faturadas, com o OK dele e relatando a contagem; as 65 linhas ficam até o pessoal dizer | item 5.6 |
| D9 | Logística: **manter** "a OP segue quando o frete sai" (R3 não revisada) e **só acrescentar** coleta combinada e carga retirada como informação | item 4.6 |
| — | Fila: **Status Kit, Obs. Almox e Responsável aparecem só quando preenchidos** | item 1.4 |

**O que o Matheus respondeu sobre o chão de fábrica:**
- Quando falta peça, o almoxarife **vai à sala do PCP ou manda uma demanda de pedido de compra ao Compras** (não usa o botão "Falta material"). O novo desenho (2.1) reaproveita esse pedido de compra, para não criar um caminho a mais.
- **Existe leitor de código de barras, mas o sistema hoje não o aproveita**: entra como item 1.8 (Enter avança para o próximo serial). Era a melhoria de teclado mais barata do plano.
- **O uso é em PC fixo na bancada**: o tablet e o celular ficam secundários; a atenção de layout vai para o computador e o notebook (a janela de embalar tem 3,4 telas de altura num notebook de 1366 px).
- **Há uma pessoa só no Almoxarifado hoje:** a atualização da fila passa a 60 s com o motivo escrito (item 1.6) e a trava "OP em uso por X" fica fora do plano. A conferência da etapa e da linha (0.2) continua, porque a OP muda por outros setores (cancelada, pausada, de fluxo trocado), e o clique duplo (0.1) também.

**Ainda em aberto:**
- O **escopo do controle de 2027** (todos os ~4.700 itens, só o que sai, ou limpar o cadastro e contar o resto): **os números saíram em 11/12/2026 (item 5.1: 424 de uso real, 214 só de compra ou estrutura, 4.083 sem sinal)**; falta o Matheus escolher, com o PCP e o Almoxarifado olhando a planilha.
- **R1** (devolver ao estoque o que já foi baixado ao cancelar ou devolver a OP) e **D6** (reposição manual): dependem da conversa com o pessoal.
- Packing list e etiqueta por volume (4.7) e a limpeza dos 12 fretes antigos (4.8): só com pedido.

---

## 8. Perguntas para a conversa com o pessoal (cada uma respondível em 1 minuto)

*Já respondidas pelo Matheus em 11/12/2026 (seção 7): como se avisa a falta (parte da 2), leitor e aparelho (parte da 7) e quantas pessoas trabalham na fila (uma). Seguem para o pessoal as demais e a confirmação dessas.*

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
