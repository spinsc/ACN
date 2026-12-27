# O estoque

Só quem é do **Almoxarifado** (e os gerentes) conta, retira e carrega saldo. Os outros veem.

## A tela do estoque

![A aba Estoque, com um item aberto](img/16-estoque.jpg)

Cada item sob controle mostra: **Saldo** (o que está na prateleira), **Reservado** (o que as OPs já pediram), **Disponível** (saldo menos reservado), **Mínimo** e **Ideal**. No alto, **Precisam de reposição** filtra o que está no mínimo ou abaixo. No item aberto:

- **Contar** — a contagem de um item.
- **Definir mínimo e ideal** — quando uma saída leva o item ao mínimo, o sistema pede a reposição (compra ou fabricação).
- **Endereço na prateleira** e **Categoria** — gravam na hora. O endereço ordena a lista impressa e a contagem.
- Menu ⋯ — **Tirar do controle de estoque**.

Item que ainda não tem controle: **Colocar item sob controle**.

## Contar um item

A contagem é **cega**: a janela não mostra o saldo. Digite o que contou; se for diferente do sistema, ele pergunta antes de gravar. A diferença fica no extrato; nada é apagado.

![A janela de contagem](img/17-contar.jpg)

## A contagem geral (janeiro)

FLUXO: Imprimir a lista > Contar na prateleira > Preencher a planilha > Carregar e conferir > Gravar

**1. Imprimir a lista.** **Lista de contagem**: os itens sob controle (por grupo ou por começo do endereço), ou **Códigos que eu colar** para os que ainda não estão sob controle.

![A janela da lista de contagem](img/18-lista-de-contagem.jpg)

**2. Contar na prateleira.** A folha **não mostra o saldo**, de propósito, vem na ordem das prateleiras e tem espaço para o que for achado fora da lista.

![A folha impressa da contagem](img/19-folha-de-contagem.jpg)

**3. Preencher a planilha.** Em **Carregar planilha**, **Baixar o modelo** (ou **Baixar planilha** na lista de contagem). Preencha a coluna **Quantidade contada** e, se quiser, o **Local**.

![A janela de carregar a planilha](img/20-carregar-planilha.jpg)

**4. Carregar e conferir.** Escolha o arquivo, ou copie do Excel e cole, e clique em **Conferir**. O sistema mostra o que vai gravar, a diferença de cada item e **o que tem problema** (código que não existe, item repetido, unidade diferente).

![A conferência da planilha, com uma linha com problema](img/21-conferencia-da-planilha.jpg)

**5. Gravar.** **Gravar**, e baixe o relatório para guardar.

> **Atenção:** a quantidade contada **substitui** o saldo. Grave **logo depois de contar**: o que sair ou entrar entre a contagem e a gravação não é descontado. Se o saldo mudar depois da conferência, o sistema recusa e é só conferir de novo. **Linha em branco não muda nada** (branco não é zero). Item fora do controle **entra** ao ser gravado.

> **Dica:** depois da contagem, clique em **Conferir mínimos**: a carga por planilha **não pede compra sozinha**.

## Registrar retirada de balcão

**Registrar retirada** quando alguém vem buscar material: **quem retirou** (da lista do RH ou "outra pessoa"), **para onde foi** (centro de custo, sugerido pelo setor, ou uma OP) e **o que saiu**. Confira e confirme.

![A janela de retirada](img/23-retirada.jpg)

**Retiradas por setor** soma o que saiu no balcão por centro de custo e por item.

## Reservas

A reserva separa material para uma OP sem tirar do saldo. **Fecha sozinha** quando o kit fecha, a OP é faturada ou cancelada, ou a lista muda. Em **Reservas** dá para ver todas e soltar a que ficou presa.

![A janela das reservas](img/22-reservas.jpg)

## Comparado com o que vai chegar

Mostra, por item, o que há, o reservado, o que **vai chegar** (só pedido **comprado** e fabricação em aberto ou pronta) e se **vai faltar**.

![O estoque comparado](img/24-comparado.jpg)
