# Antes de começar

## Para quem é este manual

Este manual é para **quem cuida das atas de registro de preços e dos contratos que nascem das licitações vencidas**: cadastrar o instrumento, acompanhar os itens e o saldo, registrar cada empenho que o órgão manda, cada entrega, cada nota fiscal e o pagamento, guardar os documentos e registrar os aditivos. Ele mostra cada tela, o que cada botão faz, **o que o sistema grava** e **quem é avisado** depois.

Todas as fotos usam **dados de exemplo** (órgãos, licitações, notas e pessoas inventados). Nenhuma ata ou contrato real aparece aqui.

**Como cada passo a passo está escrito**

- **Quando usar:** a situação em que você precisa daquele passo.
- **Quem faz:** quem tem o botão.
- **Passo a passo:** os cliques, na ordem.
- **O que acontece:** o que o sistema grava e quem é avisado.

> **Dica:** os botões e os campos aparecem em **negrito**, do jeito que estão escritos na tela. O campo com **\*** é obrigatório.

> **Atenção:** quando o texto vier numa caixa vermelha como esta, é algo que pode travar o trabalho ou fazer você perder um registro. Leia antes de clicar.

## O instrumento em uma página

Quando uma licitação é **vencida**, o que vale daí em diante é a **ata de registro de preços** ou o **contrato** que ela gerou. O sistema chama os dois de **instrumento**. A licitação deixa de ser o centro: o instrumento passa a mandar na empresa que fatura, no prazo de entrega, no fluxo e no destino. **A licitação vencida continua na aba Processos**, com o status **Vencida**, para o setor seguir trabalhando nela por lá; a aba **Contratos e Atas** controla só a etapa do contrato.

FLUXO: Licitação vencida > Cadastrar a ata ou o contrato > Itens > Empenhos > Entregas > Notas fiscais e pagamento

| Peça | O que é | Onde fica |
|---|---|---|
| **Instrumento** | A ata ou o contrato: vigência, empresa que fatura, responsável e limites de adesão | Lista **Contratos e Atas** e a página dele |
| **Itens** | O que o edital registrou, com a quantidade e o preço de cada um | Aba **Itens e saldo** |
| **Empenho (NE)** | O pedido que o órgão manda: quais itens, quantas unidades e até quando entregar | Aba **Empenhos e entregas** |
| **Entrega** | O que o órgão recebeu de um empenho, num dia (pode ser só uma parte) | Botão **Entregas** da linha do empenho |
| **Nota fiscal** | A nota que a empresa emitiu contra um empenho, com o pagamento previsto e o pagamento feito | Aba **Notas fiscais** |
| **Documento** | Ata assinada, nota de empenho, termo aditivo, garantia, ofício, comprovante de entrega | Aba **Documentos** |
| **Aditivo** | O termo que muda a ata ou o contrato depois de assinado: prorroga o prazo ou acrescenta e suprime itens | Aba **Histórico** |

**Uma licitação pode ter mais de um instrumento** (uma ata e um contrato, por exemplo): na página de um deles, use **Outro instrumento desta licitação**.

**Nada se apaga.** O empenho, a entrega, a nota, o documento e o aditivo lançados errado **se cancelam, com motivo** (pelo menos 5 letras), e a linha continua guardada, com quem cancelou e quando.

### Quem é quem

| Quem | O que faz |
|---|---|
| **Quem tem a aba Licitações** | Vê a lista e as páginas; cadastra e edita o instrumento; registra empenhos, entregas, notas, documentos e aditivos; cancela o que foi lançado errado |
| **Quem tem a caixa "Ver valores"** | Vê o dinheiro: valor global, preço dos itens, valor dos empenhos, das notas e do que foi recebido, o PDF e o XML das notas e os documentos marcados como **Restrito** |
| **Admin e Gerente de Licitações** | Ajustam os dias dos avisos (botão **Ajustar os avisos**) |
| **Perfil Licitações, Gerente de Licitações e o responsável pela ata ou pelo contrato** | Recebem os avisos no painel **Avisos** |

## Palavras que aparecem na tela

| Palavra | O que significa |
|---|---|
| **Instrumento** | A ata ou o contrato |
| **Ata de registro de preços** | Registra os itens, as quantidades e os preços; o órgão pede aos poucos, por empenhos, durante a vigência |
| **Contrato** | Fornecimento combinado com um órgão; também recebe empenhos |
| **Vigência** | O período em que a ata ou o contrato vale. O **fim da vigência** é a data com que o sistema avisa o vencimento |
| **Empenho (NE)** | A nota de empenho: o número vem escrito na nota que o órgão mandou |
| **Órgão gerenciador** | O órgão dono da ata |
| **Órgão participante** | Órgão que entrou no registro desde o começo; o empenho dele **gasta o saldo da ata** |
| **Adesão (carona)** | Órgão que não participou do registro e pede depois. **Não gasta o saldo**: tem limite próprio (um por órgão e um no total), que só avisa |
| **Saldo** | O que ainda pode ser empenhado de cada item: a quantidade registrada menos a empenhada |
| **Data limite** | O dia que o órgão deu para entregar o que o empenho pede |
| **Aditivo** | O termo que muda a ata ou o contrato depois de assinado |
| **Restrito** | Selo de um documento que mostra valores em reais: só quem tem a caixa **Ver valores** o vê |
| **Já cuidei** | O botão do aviso: quem cuidou tira o aviso do painel |

# As telas

## A tela Contratos e Atas

![A Lista de Contratos e Atas, com os números e o cartão Quando o sistema avisa ao lado](img/01-lista.jpg)

Fica em **Comercial › Licitações**, na aba **Contratos e Atas** (as outras são **Processos**, **Relatório** e **Últimas visualizadas**). É onde você vê **tudo o que está em vigor** e o que pede atenção. A licitação vencida **continua aparecendo em Processos** (chip **Vencida**); aqui fica o controle do contrato que veio dela.

**Os números**

| Cartão | O que conta |
|---|---|
| **Em vigor** | Quantas atas e contratos estão em vigor |
| **Vencidos ou vencendo em 30 dias** | A vigência já acabou e o instrumento segue "em vigor", ou acaba nos próximos 30 dias |
| **Com entrega atrasada** | Empenhos com item por entregar e a data limite já vencida |
| **A cadastrar** | Licitações vencidas que ainda não têm ata nem contrato |
| **Valor global em vigor** | A soma dos valores globais (só aparece para quem tem a caixa **Ver valores**) |

**As três formas de ver** (botões no alto, à direita; o sistema lembra a sua escolha):

- **Lista**: as atas e os contratos à esquerda. Clique em um para ver os dados dele ao lado, com **Abrir a página**, **Abrir a licitação** e **Copiar o link**. Enquanto nada está escolhido, ao lado ficam os números e o cartão **Quando o sistema avisa**;
- **Tabela**: todas as colunas de uma vez, com os números em cima e o cartão no pé;
- **Números e avisos**: só os números e o cartão. Use no celular, onde a Lista ocupa a tela inteira.

**As duas partes:** **Cadastrados** (a lista de atas e contratos) e **A cadastrar** (a fila de licitações vencidas sem instrumento).

**Os filtros**

- **Vencimento:** **Todos**, **Vencidos**, **Até 30 dias**, **31 a 60 dias**, **61 a 90 dias** e **Mais de 90 dias**. Só o instrumento **em vigor** tem faixa: suspenso e encerrado ficam de fora dessa conta.
- **Entrega:** **Todas**, **Com entrega em aberto** e **Entrega atrasada**.
- **Buscar:** acha pelo número, pelo órgão, pelo responsável, pelo destino e pela licitação de origem.
- **Tipo**, **Empresa** (ACN ou Detech) e **Situação** (**Em vigor e suspensos** é o padrão; dá para ver **Em vigor**, **Suspenso**, **Encerrado** ou **Todas**).
- **Ordenar por:** **Vence primeiro**, **Cadastrados há menos tempo**, **Número** ou **Órgão**.

**As colunas:** **Instrumento**, **Órgão · licitação**, **Empresa**, **Vigência** (com o selo "vence em N dias"), **Situação**, **Saldo**, **Entregas**, **Responsável** e **Valor global**.

- **Saldo** diz quanto já foi empenhado: em porcentagem quando todos os itens têm a mesma unidade; com unidades diferentes (kg e un, por exemplo), diz quantos itens há e quantos já esgotaram.
- **Entregas** diz quantos empenhos ainda têm item por entregar e o próximo prazo, com selo vermelho quando o prazo passou.

Na **Lista**, **Tipo**, **Empresa**, **Situação** e **Ordenar por** ficam em **Mais filtros**, que mostra quantos estão ligados. Para abrir a **página** do instrumento, use **Abrir a página** na Lista ou clique no nome dele na Tabela. Os filtros ficam no endereço da tela: dá para copiar o link e mandar a um colega, e o **F5**, o **Voltar** e o **Avançar** do navegador mantêm o que você estava vendo.

O cartão **Quando o sistema avisa** resume os quatro avisos e, para quem pode, tem o botão **Ajustar os avisos** (veja a Parte 3).

## A fila "A cadastrar"

![A fila de licitações vencidas que ainda não têm ata nem contrato](img/02-a-cadastrar.jpg)

Mostra as **licitações com status Vencida que ainda não têm nenhum instrumento**. Cada linha traz o número, o tipo, o órgão, a empresa e **Mexida em** (a última vez que alguém mexeu na licitação), e os dois botões, **Cadastrar ata ou contrato** e **Abrir a licitação**, ficam ao lado (na Tabela, na própria linha). A licitação sai **desta fila** assim que o primeiro instrumento é cadastrado, mas **continua em Processos** (chip **Vencida**): a fila só diz o que ainda falta cadastrar.

## A página da ata ou do contrato

![O alto da página de uma ata, com o resumo e as abas](img/04-pagina-da-ata.jpg)

Abre ao clicar na linha da lista (o endereço é `#/licitacoes/contrato/` mais o código). No alto:

- **Voltar para Contratos e Atas**, o botão de **copiar o link**, **Abrir a licitação** (a de origem), **Outro instrumento desta licitação** e **Editar**.
- O **título** (Ata 001/2026) e os **selos**: a situação (**Em vigor**), quanto falta (**vence em 200 dias**), a empresa, **Aceita adesão** e, em vermelho, **Entrega atrasada** e **Pagamento atrasado** quando existirem.
- O **resumo**: **Vigência** (e, se houve prorrogação, "prorrogada (ia até…)"), **Aditivos**, **Saldo dos itens**, **Prazo de entrega**, **Fluxo de entrega**, **Destino**, **Esfera**, **Limites de adesão**, **Responsável**, **Valor global** (só com **Ver valores**), **Entregas** e **Notas fiscais**. A data de assinatura se vê em **Editar** e os documentos, na aba **Documentos**.

**As cinco abas** (cada uma com o número de registros ao lado do nome). A página abre em **Itens e saldo**:

| Aba | Para que serve |
|---|---|
| **Itens e saldo** | A lista de itens registrados e o saldo de cada um |
| **Documentos** | Ata assinada, notas de empenho, termos aditivos, garantia, ofícios e comprovantes |
| **Empenhos e entregas** | Registrar os empenhos que o órgão manda e as entregas de cada um |
| **Notas fiscais** | As notas lançadas contra os empenhos e o acompanhamento do pagamento |
| **Histórico** | Os aditivos e a linha do tempo de tudo o que foi feito no instrumento |

A aba aberta também fica no endereço (`?aba=notas`, por exemplo), então o link leva a quem recebe direto para ela.

## A janela da licitação mostra a ata

![A janela da licitação vencida, com o quadro Atas e contratos](img/25-janela-da-licitacao.jpg)

Na janela da licitação vencida, o quadro **Atas e contratos** lista os instrumentos dela (com o botão de abrir cada um) e tem o botão **Cadastrar ata ou contrato**. **Depois que existe instrumento, a empresa, o prazo e o fluxo de entrega passam a valer pela ata ou pelo contrato**: na licitação eles ficam só para consulta. A licitação com instrumento **não volta de fase e não é excluída**, porque o instrumento nasceu do resultado dela.

> **Atenção:** para corrigir a licitação nesse caso, **encerre o instrumento** (em **Editar**, **Situação**) ou peça ao Admin.
