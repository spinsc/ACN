# Contas a receber

## O que é e de onde as contas vêm

Todo o dinheiro que os clientes têm de pagar, num lugar só. A aba aparece para quem tem a aba Financeiro e **Ver valores** (e para o Admin).

**As contas nascem sozinhas** do **XML das notas que emitimos**, quando o XML é guardado no **Conferidor de XML** do Fiscal:

- cada **parcela** escrita na nota vira uma conta;
- a nota **sem parcela** vira uma conta só, com o vencimento tirado do **prazo do cliente** (ou sem data, se o cliente ainda não tem prazo);
- nota que mistura venda com remessa ou retorno vira uma conta só com o valor dos itens de venda, marcada **valor a confirmar**;
- remessa, devolução e nota cancelada **não** geram conta.

A **locação de rádios** também nasce sozinha, no dia 1 (ver **Locação de rádios**, abaixo).

A **nota de serviço** o arquivo não guarda: ela se **lança à mão**. No alto da tela uma faixa conta quantas notas informadas nas OPs ainda não têm o XML guardado; **Ver quais** mostra a lista.

![A tela Contas a receber em Lista: as contas à esquerda e os números no meio](img/23-contas-a-receber.jpg)

> **Dica:** o que venceu antes de 01/12/2026 fica em **Antes do início**, fora dos números (quem cobrava era o sistema antigo).

## Ler a tela

A tela abre em **Lista**: as contas à esquerda, separadas pelo que pede atenção primeiro (**Sem data**, **Vencidas**, **Hoje e próximos 7 dias**…), e a conta escolhida **ao lado**. O botão **Tabela** mostra todas as colunas, como antes, e abre a conta numa janela. A sua escolha fica lembrada neste navegador. No celular aparece uma parte de cada vez: toque na conta para abrir e em **Voltar à lista** para sair.

Os números aparecem no meio enquanto nenhuma conta está aberta; com uma aberta, ficam em **Números e explicação**, em cima da lista.

| Número | O que é |
|---|---|
| **A receber** | O que ainda falta entrar (sem as antecipadas) |
| **Vencidas** | Passou do vencimento e não entrou |
| **Próximos 7 dias** | O que vence até daqui a uma semana |
| **Antecipadas** | O banco já adiantou o dinheiro; o cliente ainda vai pagar o banco |
| **A confirmar** | Sem data, ou com data ou valor calculados que ninguém confirmou |

**Clicar num número filtra a lista** por ele; clicar de novo volta ao que está em aberto. Na linha de filtros há a busca, a lista **Mostrar** (Em aberto, Vencidas, A confirmar, Órgão sem aceite, Órgãos públicos, Recebidas, Canceladas, Antes do início ou Tudo, entre outras) e a lista da empresa (**Todas as empresas**, **ACN**, **DETECH**). Com **Todas as empresas**, o somado **não conta** o que uma empresa do grupo deve à outra. A busca acha pelo cliente, CNPJ, número da nota ou da conta. **Baixar planilha** leva a lista filtrada.

## Abrir uma conta

Clique na conta (na **Tabela**, em **Abrir…**). Ela mostra o que falta e o vencimento em cima, os botões e, embaixo, o cliente, a nota, onde a conta está, os recebimentos já registrados e o histórico. No órgão público, mostra também as etapas (ver **Órgão público**).

![Uma conta recebida em parte, aberta ao lado da lista](img/24-conta-a-receber.jpg)

- **Confirmar o vencimento** (ou **Mudar o vencimento**): para a data a confirmar. Mudar uma data que já estava certa pede o motivo.
- **Confirmar o valor** (ou **Corrigir o valor**): para a conta de nota mista ou lançada à mão.
- **Onde está…**: diz se a conta está **em carteira**, **em cobrança no banco** ou **antecipada** (com o dia, o valor que caiu e a taxa). Para tirar uma conta antecipada, diga o que aconteceu (por exemplo, o banco cobrou de volta).
- **Prazo do cliente…**: define em quantos dias aquele cliente paga (ver abaixo).
- **Cancelar a conta**: pede o motivo. Conta com dinheiro recebido ou antecipada **não se cancela**: estorne primeiro.

Conta **reservada num borderô** ainda não creditado diz isso no alto, com o botão para abrir o borderô: tire-a de lá antes de receber, cancelar ou mudar.

## Registrar o recebimento

**Quando usar:** o dinheiro caiu no banco.

**Passo a passo**

1. Abra a conta e clique em **Registrar recebimento**.
2. Confira **Entrou em** (hoje ou um dia que já passou) e escolha a **conta bancária** da mesma empresa.
3. Em **Valor que entrou**, ponha o que caiu. Se o cliente **reteve imposto** (órgão público costuma reter), ponha o retido em **Imposto retido**: retido conta como recebido. **Desconto** e **Juros** também têm campo.
4. Se quiser, anexe o **Comprovante** (PDF ou foto, opcional).
5. Confira a linha **Depois deste recebimento falta** e clique em **Registrar**.

![A janela Registrar recebimento, com o imposto retido](img/25-registrar-recebimento.jpg)

**O que acontece:** se não faltar nada, a conta vai para **Recebidas**. Se faltar, ela continua aberta com o resto e o próximo recebimento completa.

Esqueceu o comprovante? Na lista de **Recebimentos** da conta, clique em **Anexar comprovante**. Depois de anexado ele não se troca.

> **Atenção:** recebimento errado se **Estorna** (na própria conta, pedindo o motivo); nada é apagado.

## Antecipação: o borderô

**Quando usar:** a empresa vai pedir ao banco para adiantar o dinheiro de várias contas de uma vez.

**Passo a passo**

1. Clique em **Borderôs** (no alto) e em **Novo borderô**.
2. Escolha a **empresa** (cada borderô é de um CNPJ só) e a **conta bancária** dela.
3. Marque as contas. Entram só as **em aberto, a vencer e livres**; a tela diz quantas ficaram de fora e por quê.
4. Clique em **Montar o borderô**. As contas ficam **reservadas**: não se recebem, não se cancelam nem mudam de valor ou de lugar.
5. No borderô, clique em **Baixar planilha para o banco** (leva cliente, CNPJ, nota, chave, vencimento e valor de cada conta).

![A janela Novo borderô, com as contas marcadas e o aviso do órgão sem aceite](img/28-montar-bordero.jpg)

> **Atenção:** conta de órgão público **sem aceite** pode entrar, com aviso em vermelho: o banco decide se aceita.

Quando o dinheiro cair:

6. Abra o borderô e clique em **Confirmar o crédito**. Informe o dia e **o que caiu na conta**, já sem a taxa. O sistema mostra o **custo** (total menos o que caiu) e o divide entre as contas pelo valor de cada uma.

![A janela Confirmar o crédito, com o custo calculado](img/29-confirmar-credito.jpg)

**O que acontece:** as contas passam a **antecipadas** (saem do "A receber"; aparecem em **Antecipadas**). Quando o cliente pagar o banco, registre o recebimento na conta como sempre.

![Um borderô creditado, com o custo de cada conta](img/30-bordero-creditado.jpg)

**Desfazer:** antes do crédito, **Tirar** uma conta ou **Cancelar o borderô** (pede o motivo). Depois do crédito, **Desfazer o crédito** (pede o motivo), que só vale se nenhuma conta dele teve recebimento depois. Se o banco cobrar de volta uma conta, use **Onde está…** nela. Nada se apaga: fica no histórico.

## Órgão público: aceite e liquidação

**Quando usar:** o cliente é prefeitura, secretaria, autarquia ou outro órgão, que só paga depois do aceite.

Um cliente é órgão quando está marcado assim no **prazo do cliente** ou no tipo de órgão do **cadastro fiscal**. A conta mostra então o caminho: **nota emitida**, **aceite**, **liquidação** e **pagamento**, com os dias entre um passo e outro.

**Passo a passo**

1. Na conta, clique em **Anotar o aceite** e informe o dia. Com o prazo do cliente definido, o vencimento **passa a contar do aceite** (a janela mostra a data antes de gravar).
2. Quando o órgão liquidar, clique em **Anotar a liquidação**.
3. O recebimento se registra como sempre.

![A janela Anotar o aceite, com o vencimento que vai ficar](img/27-anotar-aceite.jpg)

Antes do aceite, o vencimento é só uma **previsão** pela emissão da nota. Conta de órgão há mais de **15 dias** sem aceite fica em vermelho (**Sem aceite há N dias**) e uma faixa no alto conta quantas são.

> **Dica:** dia errado se muda (com o motivo) ou se desfaz; nada se apaga do histórico.

> **Atenção:** com o mês fechado (Centros de custo › Fechamento do mês), a conta daquele mês não muda nem é cancelada, e não se registra recebimento nem estorno com data dentro dele. A conta que chega depois do fechamento tem o selo vermelho **Chegou com o mês fechado**.

## O prazo de cada cliente

**Quando usar:** quando a nota não traz a data, ou quando o órgão público paga depois do aceite, seja o que for que a nota diga.

**Passo a passo**

1. Clique em **Prazos dos clientes** (no alto) ou em **Prazo do cliente…** dentro de uma conta.
2. Informe o CNPJ, o nome e o **prazo em dias**.
3. Se for órgão público, marque **Órgão público (paga depois do aceite)**: o prazo passa a contar do aceite e a data da nota deixa de valer.
4. Nos outros clientes, marque **Vale mesmo quando a nota traz uma data** se a nota não vale para aquele cliente.
5. Grave.

A lista mostra também o **Pago em média**: quantos dias cada cliente levou de fato nas contas já recebidas, da emissão da nota e, no órgão, do aceite.

![A janela Prazos dos clientes](img/26-prazos-dos-clientes.jpg)

**O que acontece:** as contas abertas daquele cliente que ainda não têm data confirmada são recalculadas e ficam **a confirmar**; as próximas notas já nascem com o prazo. Data que uma pessoa confirmou não muda.

## Locação de rádios

Todo **dia 1**, o sistema lança a cobrança do mês que passou de cada contrato de locação (registrado no Telecom › Locação), com a origem **Locação**, a empresa do contrato e o vencimento no dia combinado no contrato. Nada é enviado ao cliente e não há nota fiscal. A conta mostra **como foi calculada** (preço, dias e cada rádio pela série) e o botão **Abrir o contrato** (para quem tem a aba Telecom).

![A conta de uma locação, com o detalhe da cobrança](img/39-conta-de-locacao.jpg)

O que o Financeiro faz:

- **Corrigir o valor** ou **Cancelar a conta**, com o motivo, se a cobrança não estiver certa;
- quando o Telecom registra algo com data de um mês já cobrado, ou muda o preço para trás, a conta **não muda sozinha**: aparece a faixa vermelha e o selo **Conferir a locação**, com quanto daria hoje. Corrija o valor ou clique em **Está certa, deixar assim**;
- **Locação sem preço, não cobrada** (faixa vermelha): falta alguém informar o preço no contrato. Depois disso, os meses que faltaram saem no próximo dia 1.

## Lançar uma conta à mão e conferir com as notas

- **Lançar conta a receber**: para nota de serviço ou outro recebimento. Escolha a empresa, o cliente, o valor, o vencimento e, se houver, o número da nota. Se o XML dessa nota for guardado depois, o sistema **não cria outra conta**: a sua fica com o selo **XML guardado**, e para trocar pelas parcelas do XML você a cancela e usa **Conferir com as notas**.
- **Carregar do Focco**: traz do sistema antigo as contas a receber em aberto (o passo a passo está em Contas a pagar › **Carregar as contas do Focco**).
- **Conferir com as notas**: passa por todas as notas emitidas guardadas, cria o que faltou e cancela o que a nota não justifica mais. Conta com dinheiro recebido **não** é cancelada: se a nota foi cancelada, a conta fica marcada em vermelho para você resolver.
