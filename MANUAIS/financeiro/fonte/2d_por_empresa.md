# Por empresa

## O que é

A aba **Por empresa** mostra o faturamento e os gastos de cada CNPJ (ACN e DETECH), mês a mês, dos últimos 12 meses. Aparece para quem vê as contas a pagar: a aba Financeiro com "Ver valores", e o Admin. Ela **só mostra**: nada se lança nem se corrige por ali.

![Os três números do alto e a tabela mês a mês, com os meses abertos por origem](img/36-por-empresa.jpg)

## De onde vem cada número

- **Faturamento:** as OPs e as ordens de serviço com nota, no dia da nota e na empresa que faturou. O valor de um lote é dividido pelas unidades; garantia e venda cancelada não entram.
- **Locação de rádios:** em linha própria, somada no faturamento, na empresa do contrato. Como o aluguel não tem nota, ele entra no **mês em que o rádio esteve alugado** (a conta nasce no dia 1 do mês seguinte). O valor é o da conta a receber; a cancelada não entra.
- **Gastos:** tudo o que passa pelo financeiro: as contas a pagar (notas de entrada, contas sem nota, serviços de terceiros, notas de serviço, fretes, verbas de viagem, cartões e a carga do Focco), pagas ou não, mais as despesas lançadas direto nos centros de custo. O gasto entra no **mês da nota** ou no mês de referência da conta.
- **A pagar em aberto hoje:** o que ainda não foi pago nas contas a pagar.

## Como ler

- Clique no mês para abrir de onde veio cada valor.
- Os botões **Todas, ACN e DETECH** trocam a empresa; **Baixar planilha** leva o que está na tela.
- **Sem empresa** é o que foi lançado sem dizer de qual CNPJ. Ele entra no total e nunca é jogado na ACN.
- O que é entre a ACN e a DETECH fica fora da soma e aparece num aviso.

> **Atenção:** a tela **não** subtrai gastos do faturamento. **Salários não estão no sistema** e, antes de dezembro de 2026, os gastos estão incompletos (o mês leva a marca "gastos incompletos"): a diferença pareceria lucro sem ser.
