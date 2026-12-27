# Receber material

## A fila

A aba **Aguardando Recebimento** mostra o que foi comprado e ainda não chegou, uma linha por **fornecedor**. A lista vem pela previsão, a mais antiga primeiro, com os grupos **Atrasadas**, **Coletadas, a conferir**, **Previstas para hoje** e os próximos dias.

FLUXO: O Compras compra > Chega na Logística > Confere e recebe > Leva para quem precisa

![A fila de recebimento, com um pedido aberto](img/01-fila.jpg)

Os botões filtram (atrasadas, de hoje, 7 dias, coletadas, parciais, com divergência). A busca acha por pedido, OC, fornecedor, item ou para quem é. Três jeitos de ver a fila: **Lista**, **Tabela** e, à parte, os **Recebidos hoje** e a **Volta do pátio**.

![A fila em Tabela](img/02-tabela.jpg)

**Levar para** diz o destino: Almoxarifado, Telecom, SAC, Comercial, a pessoa que pediu ou a Engenharia.

**Ver pedido** mostra tudo sem receber: itens, para quem é, centro de custo e anexos.

![Ver o pedido](img/06-ver-pedido.jpg)

## Ler a chave da nota (DANFE)

Na busca, leia o código de barras da nota: havendo **uma** entrega aberta daquele fornecedor, a janela de receber já abre com o número da NF. Se não houver, a faixa vermelha diz o motivo (já recebida, fornecedor sem CNPJ no cadastro, sem entrega aberta) e oferece **Registrar sem pedido**.

> **Atenção:** nota registrada sem pedido **não** baixa pedido, não entra no estoque e não libera pagamento.

## Receber, passo a passo

1. Clique em **Receber**.
2. Digite o **número da NF** (zeros não valem). Sem número, marque **"Chegou sem o número da nota"**.
3. Confira **item a item**: a quantidade comprada vem preenchida; corrija só o que veio diferente (0 se não chegou).
4. Em **Entrada no estoque**, diga qual é o item do cadastro em cada linha, ou marque **Não é de estoque**.
5. Escolha a situação: **Confere com o pedido**, **Chegou parte, o resto vem depois** ou **Tem divergência**.
6. **Confirmar Recebimento**.

![A janela de receber](img/04-receber.jpg)

- **Menos, mais ou que não chegou** é **divergência** para o Compras (a janela já marca).
- **Fotos** são opcionais, e **obrigatórias** quando há divergência sem diferença de quantidade (avaria, item trocado).

## Lote parcial

**Chegou parte, o resto vem depois** dá entrada no que veio, sem abrir divergência. A compra segue aberta, a linha fica **Parcial** e mostra o que ainda falta. O último recebimento junta as notas.

![Um pedido parcial](img/03-lote-parcial.jpg)

## Várias entregas na mesma nota

Marque as linhas do **mesmo fornecedor** e clique em **Receber em sequência (mesma NF)**. Cada pedido confere os seus itens, um de cada vez, com a nota e o dia já preenchidos.

![Duas linhas marcadas para a mesma nota](img/05-mesma-nota.jpg)

## Imprimir

**Imprimir as N listas** (uma folha por entrega, sem valor) e, no **⋯** de cada linha, **Imprimir a lista** e **Imprimir etiquetas** (para onde levar).

## Avisar a Engenharia

Aparece só na linha que traz um item que um desenvolvimento está esperando. Informe o que chegou: a Engenharia é avisada.
