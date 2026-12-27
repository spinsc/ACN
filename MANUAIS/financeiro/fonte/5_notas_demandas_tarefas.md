# Notas de entrada, demandas e tarefas

## Notas de entrada

São as notas fiscais que os fornecedores emitem **contra a empresa**. A mesma tela aparece no Fiscal e no Compras.

![A aba Notas de entrada](img/18-notas.jpg)

**Lançar os arquivos**

1. Em **Lista**, abra **Receber documentos** (o primeiro item) e solte ali os arquivos **XML** e **PDF** das notas (pode ser a pasta inteira).
2. Confira o que o sistema mostra: o que está pronto e o que foi **barrado** (chave errada, nota que não é nossa, nota não autorizada).
3. Clique em **Guardar**. **Nada é gravado antes disso.**

**Quem lança:** Fiscal, Financeiro e Compras, com **Ver valores**.

**O que acontece:** cada parcela da nota vira um **título nas Contas a pagar**. Por isso, guardar a nota certa é o primeiro passo do pagamento.

> **Atenção:** a frase no alto da tela que diz que ela "não gera conta a pagar" é antiga. Desde 10/12/2026, as parcelas da nota guardada **viram títulos** nas Contas a pagar.

**Notas do emissor:** quando o recebimento automático estiver ligado, o painel no alto mostra o que chegou pelo emissor de notas: notas de mercadoria, **conhecimentos de frete (CT-e)** e **notas de serviço (NFS-e)**. **Trazer do emissor** leva os arquivos prontos para a tela; confira e clique em **Guardar**, como sempre. O frete e a nota de serviço não pedem ciência. O Admin liga e desliga cada tipo, por empresa; a nota de serviço na espera só o Fiscal e o Financeiro veem.

As visões no alto: **Notas**, **Fretes (CT-e)**, **Serviços (NFS-e)** (só Fiscal e Financeiro), **Fornecedores**, **Produtos**, **Pedidos** e **Conferir com o SAT** (a planilha da Fazenda, para saber de quais notas ainda falta o XML).

Em **Pedidos**, a nota se liga ao pedido de compra: é o que confere o valor e é o que pode **travar** um título. Classificar o **tipo** da nota é do Fiscal e do Financeiro.

**Frete cobrado × cotado:** em **Fretes (CT-e)**, cada conhecimento **pago por nós** tem o botão **Ligar a um frete**. O sistema sugere os fretes parecidos da Logística; você escolhe. Depois de ligado, aparece se o cobrado **bate com o cotado** (tolerância da conferência com o pedido, 2%) ou está **diferente**, em vermelho. É só aviso: não trava pagamento. Ligação errada se desfaz com o motivo.

## Veículos: remessa e retorno

Cada carro que a concessionária manda para adaptar chega com uma **nota de remessa**, e tem de sair com a **nota de retorno**. A aba **Veículos** (no Financeiro e no Fiscal) mostra o que falta: em **Lista**, com o carro escolhido ao lado, ou em **Tabela**.

**De onde vem cada coisa**

- **Remessa:** das notas de entrada guardadas (o chassi sai do XML) ou da nota que o Comercial anexa na OP.
- **OP:** o sistema liga sozinho pelo chassi. Se não achar, use **Ligar a uma OP**.
- **Retorno:** vem sozinho quando o XML do retorno é guardado no **Conferidor de XML** do Fiscal. Antes disso, use **Informar o retorno** e digite o número, o dia e a empresa.

**O que olhar primeiro**

- **Saiu sem retorno** (em vermelho): a OP já foi faturada, ou cancelada, e não há nota de retorno.
- **Falta o retorno:** o carro está conosco.
- **Remessa sem OP:** ligue à OP.
- **OPs sem nota:** OPs de adaptação na matriz com chassi e nenhuma nota. É só aviso. Se a concessionária não enviou, clique em **Não veio nota** e escreva o motivo.

> **Atenção:** o retorno digitado pode ser tirado (com motivo). O que vem do XML não se digita nem se apaga.

## Demandas

São as demandas que outros setores abrem para o Financeiro. Cada uma passa por **Pendente**, **Em Andamento** e **Concluída**, com os botões **Iniciar Execução**, **Pausar** e **Concluir**. O relógio conta de segunda a sexta, das 8:00 às 17:48.

![A aba Demandas do Financeiro](img/19-demandas.jpg)

> **Dica:** pedido de pagamento de **serviço de fora** não é mais uma demanda: ele chega no quadro **Pagamentos de terceiros**.

## Tarefas

É o quadro das tarefas do próprio setor: **A Fazer**, **Em Andamento** e **Concluído**.

![O quadro de tarefas do Financeiro](img/20-tarefas.jpg)

- **+ Nova tarefa** cria; a tarefa pode se **repetir** (diária, semanal, quinzenal, mensal ou anual): ao concluir, nasce a próxima.
- Você vê as tarefas de que é responsável. Quem coordena o setor vê todas, e essa permissão é marcada pelo Admin.
- O sistema avisa um dia antes, no dia e depois do prazo. **Tarefa vencida** abre uma janela que pede o motivo e a nova data.
- Clique no cartão para abrir a tarefa: os dados à esquerda, as **observações** e os **anexos** à direita.
- **Agenda** mostra por data; **Tipos** organiza as categorias.
