# Locação de rádios

A aba **Locação** controla os rádios que a empresa aluga: **com quem está cada um**, desde quando, e o contrato de cada cliente. Quem cadastra é o **Telecom** (e a direção). A **cobrança de cada mês** vai sozinha para as Contas a receber do Financeiro.

FLUXO: Cadastrar os rádios > Criar o contrato > Registrar a saída > Cobrança no dia 1 > Trocar ou registrar a volta > Reajustar ou renovar > Encerrar

## Contratos

A tela abre nos **Contratos**. No alto da lista ficam os que **pedem ação**, em vermelho: prazo vencido ou vencendo nos próximos 30 dias, reajuste a informar e contrato sem preço. No alto, o filtro **Todas, ACN, DETECH** mostra só os contratos de uma empresa. Clique num contrato para ver os rádios que estão com o cliente, os que já voltaram, os acessórios e o histórico.

![A aba Locação: os contratos à esquerda, quem pede ação primeiro; à direita, o contrato escolhido](img/12-locacao-contratos.jpg)

## Cadastrar os rádios

Em **Rádios**, clique em **Cadastrar rádios**, escolha o modelo (do cadastro de itens ou escrito) e cole os **números de série**, um por linha. Traço, espaço e maiúscula não fazem diferença: "RD-1001", "rd 1001" e "RD1001" são o mesmo rádio, e o sistema não deixa cadastrar de novo.

![Os rádios: onde está cada um, desde quando, e os fora de uso com o motivo](img/15-locacao-radios.jpg)

Na busca, digite o número de série, o modelo ou o cliente. Cada rádio mostra a sua situação (disponível, com cliente, no conserto, perdido ou fora de uso), e o menu **⋯** traz as outras ações e o **Histórico**: onde o rádio já esteve, do mais novo para o mais antigo. Para tirar um rádio de uso, use **Tirar de uso** e escreva o motivo; só vale para rádio que está na casa.

## Criar o contrato

Em **Contratos**, clique em **Novo contrato** e informe:

- a **empresa que aluga** (ACN ou DETECH);
- o **cliente**, escolhido no cadastro;
- o **jeito do preço**: por rádio ao mês, ou valor fechado por mês;
- o **dia do vencimento**, o **início** e, se houver, o **fim previsto**;
- se foi combinado, o **índice de reajuste** (IPCA, IGP-M…), que só serve de lembrete;
- **Cobrar a partir de**: o primeiro mês que será cobrado. Contrato antigo cadastrado agora **não cobra o passado**.

![A janela do novo contrato](img/14-locacao-novo-contrato.jpg)

> **Atenção:** o **preço** só é informado por quem tem a permissão **Ver valores**. Sem preço o contrato aparece em vermelho e **não será cobrado**. Para mudar um preço já informado, use **Mudar o preço**: o jeito (por rádio ou fechado) e o valor mudam juntos, com o motivo e a data **a partir de quando vale**. Os dias antes dessa data continuam no preço anterior. Cada preço fica no histórico (visível só a quem vê valores), e o contrato mostra o preço já marcado para depois.

![A mudança de preço, com a data a partir de que vale](img/17-locacao-preco.jpg)

## A cobrança do mês

Todo **dia 1**, o sistema faz a conta do mês que passou de cada contrato e lança nas **Contas a receber** do Financeiro, sem ninguém clicar. Nada é enviado ao cliente. A conta é assim:

- **por rádio:** o valor × os dias que cada rádio ficou com o cliente ÷ os dias do mês (o dia da saída conta, o da volta não);
- **valor fechado:** o valor do mês; só é proporcional no primeiro e no último mês. Depois do fim previsto, cobra enquanto houver rádio com o cliente;
- o arredondamento é **um só**, no total do contrato.

Exemplo: 3 rádios a R$ 100,00 que saíram no dia 16 de um mês de 31 dias: 300 × 16 ÷ 31 = **R$ 154,84**.

**Contrato sem preço não é cobrado.** Quando o preço for informado, os meses que ficaram para trás saem no próximo dia 1.

No contrato, a parte **Cobranças** mostra cada mês, o número da conta e se já foi recebida. Se alguém registrar uma saída ou volta com data de um mês **já cobrado**, ou mudar o preço para trás, a conta **não muda sozinha**: ela aparece com o selo vermelho **Conferir** para o Financeiro decidir.

## Saída e volta dos rádios

No contrato, **Registrar saída** mostra só os rádios disponíveis naquele dia. Marque os que vão e confirme.

![A saída: só aparecem os rádios disponíveis no dia escolhido](img/13-locacao-saida.jpg)

Quando voltarem, use **Registrar volta**. O rádio pode sair de novo no mesmo dia em que voltou. **Acessórios** (bateria, carregador, antena) são contados por quantidade.

> **Dica:** o dia da saída conta e o dia da volta não. A troca de um rádio no mesmo dia não conta em dobro.

Registrou por engano? Use **Cancelar saída** ou **Desfazer a volta** e escreva o motivo. Nada é apagado: fica no histórico.

## Rádio com defeito: troca e conserto

No contrato, **Trocar** ao lado do rádio: informe o dia, o **defeito** e o **substituto** (ou "Sem substituto agora"). O sistema registra a volta do defeituoso, a saída do substituto e **abre sozinho a OS do Laboratório**, sem cobrança, na empresa do contrato. O SAC e o Laboratório veem essa OS como qualquer outra.

![A troca: o dia, o defeito e o rádio que vai no lugar](img/16-locacao-troca.jpg)

O defeito também pode aparecer na hora da **volta**: em **Registrar volta**, escreva o defeito no rádio que veio quebrado (quem está bom fica em branco). Rádio parado na casa vai ao conserto pelo menu **⋯**, **Mandar para o conserto** (ali o sistema pergunta a empresa da OS).

> **Atenção:** o rádio consertado **só volta a ficar disponível quando o Telecom confirma**. Quando o Laboratório conclui a OS, o rádio aparece com o selo vermelho **Confirmar a volta**. Com o aparelho na mão, clique em **Voltou do conserto**: a OS é encerrada como entregue à própria empresa, sem assinatura de cliente.

Mandou por engano? **Cancelar o envio ao conserto**, no menu **⋯**, cancela também a OS, mas só antes de o Laboratório começar. Depois disso, peça ao SAC para cancelar a OS.

## Rádio perdido

No contrato, no menu **⋯** do rádio, **Dar como perdido**, com o motivo. Ele deixa de ser cobrado a partir daquele dia; se for cobrar a reposição, o Financeiro lança nas Contas a receber. Rádio que sumiu da prateleira se marca pelo mesmo menu, na lista de rádios. Se aparecer depois, use **Achado**.

## Reajuste e fim do prazo

Todo ano, no **aniversário do contrato** (a cada 12 meses a contar do início), quem cuida do contrato digita o novo valor; o sistema só avisa. A partir de **um mês antes**, o contrato aparece em **Pede ação** com o selo vermelho **Reajuste** e o dia, e quem tem a aba Telecom recebe o aviso no botão **Avisos** (de segunda a sexta), com o índice combinado. Clique em **Informar o novo valor**: a data já vem a do aniversário. **Sem reajuste este ano?** Informe o mesmo valor, com o motivo, e o aviso some.

Com **fim previsto**, o aviso sai **30 dias antes** do fim e, se passar sem renovar, de novo como **vencido** (até 15 dias depois; no contrato o selo **Prazo vencido** fica). Renove em **Editar**, ou registre a volta e encerre. As duas datas aparecem também no **Calendário**, e o **Abrir** leva ao contrato.

![O contrato com o reajuste a informar e o prazo perto, em vermelho](img/18-locacao-reajuste.jpg)

## Encerrar

Com **todos os rádios e acessórios de volta**, use **Encerrar**. O contrato encerrado vai para o fim da lista e pode ser reaberto, com motivo. Contrato criado por engano, sem nenhum rádio, se cancela em **Cancelar o contrato**.

> **Atenção:** contrato com o **prazo vencido** não se encerra sozinho: ele continua valendo enquanto os rádios estiverem com o cliente. Renove o fim previsto em **Editar**, ou registre a volta e encerre.
