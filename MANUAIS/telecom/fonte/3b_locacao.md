# Locação de rádios

A aba **Locação** controla os rádios que a empresa aluga: **com quem está cada um**, desde quando, e o contrato de cada cliente. Quem cadastra é o **Telecom** (e a direção). A cobrança mensal ainda não está no sistema: vem numa próxima etapa.

FLUXO: Cadastrar os rádios > Criar o contrato > Registrar a saída > Registrar a volta > Encerrar

## Contratos

A tela abre nos **Contratos**. No alto da lista ficam os que **pedem ação**: prazo vencido e contrato sem preço, em vermelho. No alto, o filtro **Todas, ACN, DETECH** mostra só os contratos de uma empresa. Clique num contrato para ver os rádios que estão com o cliente, os que já voltaram, os acessórios e o histórico.

![A aba Locação: os contratos à esquerda, quem pede ação primeiro; à direita, o contrato escolhido](img/12-locacao-contratos.jpg)

## Cadastrar os rádios

Em **Rádios**, clique em **Cadastrar rádios**, escolha o modelo (do cadastro de itens ou escrito) e cole os **números de série**, um por linha. Traço, espaço e maiúscula não fazem diferença: "RD-1001", "rd 1001" e "RD1001" são o mesmo rádio, e o sistema não deixa cadastrar de novo.

![Os rádios: onde está cada um, desde quando, e os fora de uso com o motivo](img/15-locacao-radios.jpg)

Na busca, digite o número de série, o modelo ou o cliente. Para tirar um rádio de uso (quebrado, por exemplo), use **Tirar de uso** e escreva o motivo; só vale para rádio que não está com cliente.

## Criar o contrato

Em **Contratos**, clique em **Novo contrato** e informe:

- a **empresa que aluga** (ACN ou DETECH);
- o **cliente**, escolhido no cadastro;
- o **jeito do preço**: por rádio ao mês, ou valor fechado por mês;
- o **dia do vencimento**, o **início** e, se houver, o **fim previsto**;
- **Cobrar a partir de**: o primeiro mês que será cobrado. Contrato antigo cadastrado agora **não cobra o passado**.

![A janela do novo contrato](img/14-locacao-novo-contrato.jpg)

> **Atenção:** o **preço** só é informado por quem tem a permissão **Ver valores**. Sem preço o contrato aparece em vermelho e **não será cobrado**. Para mudar um preço já informado, use **Mudar o preço**: o jeito (por rádio ou fechado) e o valor mudam juntos, com o motivo, e cada preço fica no histórico (visível só a quem vê valores).

## Saída e volta dos rádios

No contrato, **Registrar saída** mostra só os rádios disponíveis naquele dia. Marque os que vão e confirme.

![A saída: só aparecem os rádios disponíveis no dia escolhido](img/13-locacao-saida.jpg)

Quando voltarem, use **Registrar volta**. O rádio pode sair de novo no mesmo dia em que voltou. **Acessórios** (bateria, carregador, antena) são contados por quantidade.

> **Dica:** o dia da saída conta e o dia da volta não. A troca de um rádio no mesmo dia não conta em dobro.

Registrou por engano? Use **Cancelar saída** ou **Desfazer a volta** e escreva o motivo. Nada é apagado: fica no histórico.

## Encerrar

Com **todos os rádios e acessórios de volta**, use **Encerrar**. O contrato encerrado vai para o fim da lista e pode ser reaberto, com motivo. Contrato criado por engano, sem nenhum rádio, se cancela em **Cancelar o contrato**.

> **Atenção:** contrato com o **prazo vencido** não se encerra sozinho: ele continua valendo enquanto os rádios estiverem com o cliente. Renove o fim previsto em **Editar**, ou registre a volta e encerre.
