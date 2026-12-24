# Contas a receber

## O que é e de onde as contas vêm

Todo o dinheiro que os clientes têm de pagar, num lugar só. A aba aparece para quem tem a aba Financeiro e **Ver valores** (e para o Admin).

**As contas nascem sozinhas** do **XML das notas que emitimos**, quando o XML é guardado no **Conferidor de XML** do Fiscal:

- cada **parcela** escrita na nota vira uma conta;
- a nota **sem parcela** vira uma conta só, com o vencimento tirado do **prazo do cliente** (ou sem data, se o cliente ainda não tem prazo);
- nota que mistura venda com remessa ou retorno vira uma conta só com o valor dos itens de venda, marcada **valor a confirmar**;
- remessa, devolução e nota cancelada **não** geram conta.

A **nota de serviço** o arquivo não guarda: ela se **lança à mão**. No alto da tela uma faixa conta quantas notas informadas nas OPs ainda não têm o XML guardado; **Ver quais** mostra a lista.

![A tela Contas a receber: os números no alto e a lista das contas](img/23-contas-a-receber.jpg)

> **Dica:** o que venceu antes de 01/12/2026 fica em **Antes do início**, fora dos números (quem cobrava era o sistema antigo).

## Ler a tela

| Número | O que é |
|---|---|
| **A receber** | O que ainda falta entrar (sem as antecipadas) |
| **Vencidas** | Passou do vencimento e não entrou |
| **Próximos 7 dias** | O que vence até daqui a uma semana |
| **Antecipadas** | O banco já adiantou o dinheiro; o cliente ainda vai pagar o banco |
| **A confirmar** | Sem data, ou com data ou valor calculados que ninguém confirmou |

**Clicar num número filtra a lista** por ele; clicar de novo volta ao que está em aberto. Na linha de filtros há a busca, a lista **Mostrar** (Em aberto, Vencidas, A confirmar, Recebidas, Canceladas, Antes do início ou Tudo, entre outras) e a lista da empresa (**Todas as empresas**, **ACN**, **DETECH**). Com **Todas as empresas**, o somado **não conta** o que uma empresa do grupo deve à outra. A busca acha pelo cliente, CNPJ, número da nota ou da conta. **Baixar planilha** leva a lista filtrada.

## Abrir uma conta

Clique em **Abrir…** na linha. A janela mostra o cliente, a nota, o vencimento, o que falta, onde a conta está, os recebimentos já registrados e o histórico.

![A janela de uma conta recebida em parte, com o recebimento anterior](img/24-conta-a-receber.jpg)

- **Confirmar o vencimento** (ou **Mudar o vencimento**): para a data a confirmar. Mudar uma data que já estava certa pede o motivo.
- **Confirmar o valor** (ou **Corrigir o valor**): para a conta de nota mista ou lançada à mão.
- **Onde está…**: diz se a conta está **em carteira**, **em cobrança no banco** ou **antecipada** (com o dia, o valor que caiu e a taxa). Para tirar uma conta antecipada, diga o que aconteceu (por exemplo, o banco cobrou de volta).
- **Prazo do cliente…**: define em quantos dias aquele cliente paga (ver abaixo).
- **Cancelar a conta**: pede o motivo. Conta com dinheiro recebido ou antecipada **não se cancela**: estorne primeiro.

## Registrar o recebimento

**Quando usar:** o dinheiro caiu no banco.

**Passo a passo**

1. Abra a conta e clique em **Registrar recebimento**.
2. Confira **Entrou em** (hoje ou um dia que já passou) e escolha a **conta bancária** da mesma empresa.
3. Em **Valor que entrou**, ponha o que caiu. Se o cliente **reteve imposto** (órgão público costuma reter), ponha o retido em **Imposto retido**: retido conta como recebido. **Desconto** e **Juros** também têm campo.
4. Confira a linha **Depois deste recebimento falta** e clique em **Registrar**.

![A janela Registrar recebimento, com o imposto retido](img/25-registrar-recebimento.jpg)

**O que acontece:** se não faltar nada, a conta vai para **Recebidas**. Se faltar, ela continua aberta com o resto e o próximo recebimento completa.

> **Atenção:** recebimento errado se **Estorna** (na janela da conta, pedindo o motivo); nada é apagado.

## O prazo de cada cliente

**Quando usar:** quando a nota não traz a data, ou quando o órgão público paga depois do aceite, seja o que for que a nota diga.

**Passo a passo**

1. Clique em **Prazos dos clientes** (no alto) ou em **Prazo do cliente…** dentro de uma conta.
2. Informe o CNPJ, o nome e o **prazo em dias, contado da emissão**.
3. Marque **Vale mesmo quando a nota traz uma data** se a nota não vale para aquele cliente.
4. Grave.

![A janela Prazos dos clientes](img/26-prazos-dos-clientes.jpg)

**O que acontece:** as contas abertas daquele cliente que ainda não têm data confirmada são recalculadas e ficam **a confirmar**; as próximas notas já nascem com o prazo. Data que uma pessoa confirmou não muda.

## Lançar uma conta à mão e conferir com as notas

- **Lançar conta a receber**: para nota de serviço ou outro recebimento. Escolha a empresa, o cliente, o valor, o vencimento e, se houver, o número da nota. Se o XML dessa nota for guardado depois, o sistema **não cria outra conta**: a sua fica com o selo **XML guardado**, e para trocar pelas parcelas do XML você a cancela e usa **Conferir com as notas**.
- **Conferir com as notas**: passa por todas as notas emitidas guardadas, cria o que faltou e cancela o que a nota não justifica mais. Conta com dinheiro recebido **não** é cancelada: se a nota foi cancelada, a conta fica marcada em vermelho para você resolver.
