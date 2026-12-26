# Fluxo de caixa

## O que é

A aba **Fluxo de caixa** mostra, dia a dia, o dinheiro que entra e o que sai, e como o saldo fica. Ela aparece para quem tem a aba Financeiro e **Ver valores** (e para o Admin). Nada se lança nela: ela junta o que o sistema já sabe. A única coisa que se informa ali é o **saldo das contas** e o **prazo das vendas** sem prazo cadastrado.

**O que entra como lançado** (já é dívida ou crédito):

- contas a pagar em aberto, no dia programado ou, sem programação, no vencimento;
- contas a receber em aberto, no vencimento (a antecipada já entrou no dia da antecipação);
- faturas de cartão ainda abertas, no dia do vencimento da fatura;
- notas de Contratos e Atas ainda não pagas que não estão nas contas a receber.

**O que entra como previsto** (estimativa):

- pedidos de compra sem nota (a mesma previsão das contas a pagar);
- contas fixas e assinaturas dos meses seguintes;
- vendas sem nota (OPs), pela data de entrega mais o prazo;
- notas já emitidas sem o XML guardado, pela data da nota mais o prazo;
- empenhos de atas e contratos sem nota, pela data limite de entrega mais o prazo.

> **Atenção:** a **conta a pagar** (e a fatura de cartão) que já venceu entra como saída de **hoje**, porque ainda precisa ser paga. Uma faixa vermelha diz quanto é, com **Ver quais**. Se já foi paga, dê a baixa.

![O fluxo de caixa em Lista: os períodos à esquerda e a semana escolhida ao lado](img/31-fluxo-de-caixa.jpg)

## Ler a tela

A tela abre em **Lista**: à esquerda, as contas a pagar vencidas (que saem hoje), os períodos e o que ficou **Fora do saldo**; clique em um deles para ver os lançamentos ao lado. O botão **Tabela** mostra todos os períodos com todas as colunas numa página só. O sistema lembra a sua escolha neste computador.

Os números aparecem no meio enquanto nada está escolhido, em **Números e explicação** quando há um período aberto, e no alto da Tabela: o **Saldo de hoje**, as **Entradas** e as **Saídas em 30 dias**, quantos lançamentos estão **Fora do saldo** e o **Custo das antecipações** (no mês e em 12 meses).

Nos botões do alto, escolha como ver: **Por dia** (30 dias), **Por semana** (13 semanas) ou **Por mês** (6 meses), e a empresa. Cada período traz o que entra e sai nele e **dois saldos** no fim:

- **Saldo só com o lançado**: o que é certo;
- **Saldo com o previsto**: somando as estimativas.

Se algum dos dois ficar negativo em algum dia, uma faixa vermelha diz **em que dia**. O período escolhido mostra os lançamentos (na Tabela, pelo botão **Ver N**), e o botão **Abrir** de cada um leva à conta, à OP ou ao contrato. **Baixar planilha** leva os períodos e todos os lançamentos.

Com **Todas as empresas**, o somado **não conta** o que uma empresa do grupo deve à outra. Com **ACN** ou **DETECH**, o pedido sem empresa fica como pendência, fora do saldo.

> **Atenção:** se aparecer a faixa **Os números estão INCOMPLETOS**, alguma leitura falhou e a faixa diz qual (**Tentar de novo**). Sem as contas a pagar ou a receber o saldo nem é mostrado.

> **Dica:** se a nota de um pedido de compra já chegou mas ainda não foi **ligada ao pedido**, a mesma compra pode aparecer duas vezes (a conta a pagar e a previsão). Ligue a nota na **Previsão dos pedidos** das contas a pagar.

> **Atenção:** o **saldo dos bancos** só aparece para o Admin e para quem tem **Ver saldos e extratos dos bancos**. Sem essa permissão a tela mostra as entradas e as saídas, sem saldo, e o botão vira **Prazo das vendas**.

## A folha na previsão

Quem tem o Financeiro, **Ver valores** e também a aba **RH** (e o Admin) vê a **folha (CLT)** entrando como saída prevista: só o **total por empresa**, sem nome nem salário de ninguém. Ela sai no **dia útil** escolhido (segunda a sábado, sem feriado; começa no 5º) somando salário, adicionais e benefícios da ficha. Os **encargos** (INSS, FGTS) entram se você informar o percentual em **Saldo das contas e prazo**. Sem o percentual, entra só a folha de salários. Quem está como **Terceiro** não entra (já aparece pela nota de serviço), e 13º e férias não são previstos. Pessoa sem salário na ficha aparece em aviso vermelho.

## Informar o saldo das contas

**Quando usar:** para o fluxo partir do saldo certo. Faça de tempos em tempos; com mais de 3 dias sem atualizar, a tela avisa em vermelho.

**Passo a passo**

1. Clique em **Saldo das contas e prazo**.
2. Escolha o **Dia do saldo** (o dia a que o número do banco se refere).
3. Em cada conta, digite o saldo (marque **negativo** se estiver no cheque especial) e clique em **Salvar saldo**.

![A janela do saldo das contas e do prazo das vendas](img/32-saldo-das-contas.jpg)

Ao saldo informado o sistema soma os pagamentos, recebimentos e antecipações registrados naquela conta **depois** daquele dia. Se o extrato importado na **Conciliação bancária** for mais novo que o saldo informado, vale o do extrato. Conta sem saldo não entra no número, e a tela diz qual é.

**O prazo das vendas:** na mesma janela, **Prazo padrão (dias)** diz em quantos dias depois da nota (ou da entrega) prever o recebimento de quem não tem prazo cadastrado. O prazo do cliente (**Contas a receber › Prazos dos clientes**), quando existe, vale no lugar dele.

## Fora do saldo

O que é **a receber** e venceu sem baixa (e a previsão de compra cuja data passou), a venda cuja **data de entrega já passou**, o que não tem data, o que não tem valor: nada disso entra no saldo, para o número não enganar. A conta **a pagar** vencida não fica aqui: ela sai hoje. Aparece no fim da Lista (na Tabela, embaixo), agrupado pelo motivo. Para entrar na conta: dê a **baixa** (ou registre como já pago), **corrija a data de entrega** na OP, ou informe o que falta.

![Um grupo de Fora do saldo, com os lançamentos ao lado](img/33-fora-do-saldo.jpg)
