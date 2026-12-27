# Conciliação, cartões e centros de custo

## Conciliação bancária

**Quando usar:** para conferir o extrato do banco com o que o sistema sabe: cada entrada e saída é ligada a uma venda, a uma compra ou a um centro de custo, ou é ignorada.

A aba aparece para o Admin e para quem tem a permissão **Ver saldos e extratos dos bancos** (o Admin marca em Admin › Usuários).

![A tela de Conciliação bancária](img/15-conciliacao.jpg)

A tela abre em **Lista**: os lançamentos do extrato à esquerda, primeiro os **Pendentes com sugestão**, e o lançamento escolhido ao lado, com tudo para conciliar. O botão **Tabela** mostra todas as colunas, e **Conciliar** abre o quadro embaixo da linha. O sistema lembra a sua escolha neste computador.

**Importar o extrato**

1. Clique em **Importar extrato**.
2. Escolha o arquivo do banco (**OFX**, ou CSV com data, histórico e valor).
3. Escolha a **conta cadastrada**. Sem conta escolhida o botão **Importar** fica desligado.
4. Clique em **Importar**. Lançamento que já foi importado não entra de novo.

**Conciliar**

1. Clique no lançamento pendente (na Tabela, em **Conciliar**). O selo **Tem sugestão** quer dizer que o sistema achou um registro com o mesmo valor.
2. Primeiro aparecem as **contas a pagar** (saída) ou as **contas a receber** (entrada) da mesma empresa da conta bancária: valor igual primeiro, depois quem o banco cita e a data mais próxima. Clique em **Conciliar** e confirme: a **baixa** (ou o **recebimento**) sai no dia do extrato, na conta do extrato, sem precisar anexar comprovante (o extrato é a prova).
3. **Valor diferente:** na conta a pagar, diga o que é a diferença (**juros**, **multa** ou **desconto**). Na conta a receber, o que entrou a menos fica **em aberto**, ou diga se foi **imposto retido** ou **desconto**; o que entrou a mais é juros.
4. Em **Outros registros do sistema** ficam as vendas faturadas, os pedidos de compra, o faturamento de compras e as despesas: ligar ali **não dá baixa**.
5. Se não houver registro, escolha um **Centro de custo** e use **Conciliar só com o centro de custo**.
6. Tarifa ou transferência entre as contas: **Ignorar**.

![Um lançamento aberto, com a conta a pagar que o sistema achou](img/16-conciliar.jpg)

Depois de conciliar, o lançamento continua à vista, já com o que foi ligado e o botão **Desfazer**; escolha o próximo na Lista.

**Desfazer** volta o lançamento a pendente. Se ele tinha dado a baixa, a baixa **continua** na conta: para desfazê-la, **estorne** nas Contas a pagar ou a receber, e o lançamento volta a pendente sozinho. Os filtros do alto separam mês, empresa, conta e situação (Pendentes, Conciliados, Ignorados, Todos). Se você digitou algo no lançamento e troca de item, de mês ou de conta, o sistema pergunta antes. Lançamento sem empresa só aparece em **Todas as empresas**.

> **Atenção:** conta a pagar **não aprovada** só o **Admin** ou o **gerente** baixam pelo extrato, e ela fica marcada em vermelho como **Pago sem aprovação**. Conta **travada** (nota diferente do pedido) precisa ser liberada antes, e a conta de **valor estimado** precisa ter o valor confirmado.

## Cartões de crédito

**Quando usar:** para saber o que vai cair em cada fatura antes de ela chegar, e de que compra é cada linha.

**Antes de tudo: cadastrar os cartões.** Clique em **Cartões cadastrados** e informe de cada um: a empresa (ACN ou DETECH), um nome, o banco, os **4 últimos dígitos**, o **dia do fechamento** e o **dia do vencimento**. O número inteiro do cartão não entra no sistema.

> **Atenção:** sem cartão cadastrado, quem compra consegue confirmar a compra, mas o cartão **não fica registrado**.

**Como a fatura se enche**

- **Pelas compras:** na hora de confirmar a compra, o comprador diz como cada fornecedor será pago. No cartão de crédito ele informa o cartão, em quantas vezes, o dia da compra e o valor. Em qualquer forma de pagamento há a caixa **Compra no Mercado Livre**, que já vem marcada quando o fornecedor é o Mercado Livre. Quem não vê valores não informa o valor: vale o da cotação.
- **Pelo Financeiro:** **Lançar gasto no cartão**, para o que não passa pelo Compras (seguro, assinatura, cupom) e para compras antigas com parcelas a vencer.

**Em que fatura cai:** a compra feita **no dia do fechamento ou depois** vai para a fatura do mês seguinte. O banco pode contar diferente: confira na primeira fatura.

![A aba Cartões, com uma fatura aberta ao lado](img/37-cartoes.jpg)

**Na tela:** escolha o mês da fatura e a empresa. Em **Lista**, à esquerda ficam as **faturas do mês** (com o total e o selo **Pode fechar**), os **estornos esperados** e o que **acertar entre as duas empresas** (pago no cartão de uma e comprado pela outra); clique num deles para ver as linhas e os botões ao lado. O botão **Tabela** mostra tudo numa página só. **Planilha** baixa as faturas do mês escolhido.

**Fechar a fatura:** depois do dia do fechamento, confira com o PDF do banco e clique em **Fechar fatura**. Nasce **um título por cartão e mês** nas Contas a pagar, que segue o caminho de sempre (programar, aprovar, dar baixa). Fatura fechada não recebe nem perde linha.

- **O PDF não bate?** Use **Lançar diferença** na própria fatura (anuidade, juros, IOF, compra que ninguém lançou) ou, no tipo **Estorno ou crédito**, o que o banco devolveu. O título é sempre a soma das linhas.
- **Errou depois de fechar?** Cancele o título nas Contas a pagar (só antes de programar): a fatura volta a ficar aberta e se fecha de novo.

**Estorno que o fornecedor vai devolver:** os estornos ficam no grupo **Estornos esperados**. Clique em **Esperar um estorno** (ou em **Esperar estorno** na linha da compra, que já traz o cartão, o dia, a descrição e o valor) e informe o valor e, se souber, a data em que espera o dinheiro. Quando o crédito aparecer na fatura, lance-o (**Lançar gasto no cartão**, tipo **Estorno ou crédito**) e clique em **Ligar à linha da fatura…**: o sistema já marca a linha de valor igual. Se o valor for diferente, liga mesmo assim e avisa a diferença para você cobrar o fornecedor.

- **Vermelho:** o estorno que **não veio em 2 faturas** do banco depois da fatura da compra. A faixa vermelha avisa; cobre o fornecedor ou cancele com o motivo. **Âmbar:** já passou a data que você esperava, mas ainda não deu 2 faturas.
- **Corrigir** muda valor, data e texto (o cartão e o dia da compra ficam). **Cancelar…** e **Desligar…** pedem o motivo. No campo **Estornos**, no alto, escolha **Esperando**, **Não vieram**, **Vieram**, **Cancelados** ou **Todos**. Nada se apaga.

**Assinatura paga no cartão:** cadastre em Contas a pagar › **Contas fixas** (veja lá) e, em **Como é paga**, escolha o cartão. Todo mês, no **dia da cobrança**, nasce a linha na fatura aberta, com o selo **Assinatura**: com o valor combinado ou, se a assinatura é de valor que muda (dólar, por exemplo), com o da linha do mês anterior. O banco cobrou outro valor? Na linha, clique em **Corrigir valor** e ponha o do PDF (só com a fatura aberta; o mês seguinte já nasce com ele, se a assinatura é de valor que muda). A linha que você **tirar** da fatura não nasce de novo naquele mês. Se duas pessoas corrigirem a mesma linha, a segunda recebe o aviso de que o valor mudou e precisa ler a tela de novo. Mudou a forma de pagamento da assinatura no meio do mês (de boleto para cartão, ou o contrário)? Naquele mês vale o que já nasceu: a linha e o título nunca nascem juntos.

**Centro de custo:** todo gasto lançado à mão pede o centro (um, ou vários em porcentagem). Ele vira despesa do centro quando a fatura é paga; não lance de novo no centro.

**A nota da compra no cartão:** quando a nota está ligada ao pedido pago no cartão, o título dela sai das Contas a pagar sozinho (e volta se a forma de pagamento for corrigida). Nota sem pedido: abra o título e use **Está no cartão**.

**Corrigir:** o que veio de um pedido se corrige no **Resumo** do pedido (Compras ou Financeiro), com o motivo. O gasto lançado à mão sai pelo botão **Tirar**, também com motivo. Se o pedido voltar para antes de comprado, a linha fica na fatura com um aviso vermelho até alguém tirar ou confirmar a compra de novo. Nada é apagado.

> **Atenção:** a conferência automática com o arquivo do banco ainda não existe: compare a fatura com o PDF antes de fechar.

## Mercado Livre

**Quando usar:** para saber quais compras do Mercado Livre ainda estão sem a nota do vendedor, e para juntar o que foi pago numa cobrança só. A aba aparece no Financeiro e no Compras.

> **Atenção:** a nota vem em nome do **vendedor**, não do Mercado Livre, então o sistema não a liga sozinho. Enquanto ninguém ligar, ela fica nas Contas a pagar como se faltasse pagar.

![A aba Mercado Livre, com uma compra aberta ao lado](img/38-mercado-livre.jpg)

**O que aparece:** as compras marcadas como Mercado Livre e os pedidos com esse fornecedor, pagos no cartão, Pix ou boleto, de 01/12/2026 em diante, além dos gastos lançados à mão. No alto, o aviso vermelho diz quantas estão sem nota; com **Ver valores**, aparecem o total e o de cada empresa. Os filtros separam por empresa, sem nota, sem forma de pagamento, juntadas e com nota. Em **Lista**, clique na compra para ver ao lado o pagamento, a nota e os botões; **Tabela** traz todas as colunas.

**Ligar a nota:** no botão **Nota** da compra,

- escolha uma das **notas guardadas** que podem ser dela (ou procure pelo vendedor ou pelo número) e clique em **Ligar**;
- ou traga o **XML ou o PDF** do vendedor (Financeiro e Compras, com Ver valores): a nota entra nas Notas de entrada e já é ligada à compra.

Se a compra foi no cartão, o título da nota sai das Contas a pagar sozinho. Se foi por Pix ou boleto, o título continua lá: quando o Mercado Livre já recebeu, dê só a baixa, sem pagar de novo. **Desligar** pede o motivo.

**Vendedor sem nota:** clique em **Sem nota…** e escreva o porquê. A compra deixa de ficar em vermelho e o motivo fica à vista. Isso não trava o fechamento da fatura.

**Juntar numa cobrança (só o Financeiro):** marque as compras que o Mercado Livre cobrou de uma vez e clique em **Juntar numa cobrança**, com o número da compra ou como ela aparece na fatura. Elas passam a um grupo só, com o total para bater com a fatura. Só se juntam compras com a mesma forma, o mesmo cartão e o mesmo número de parcelas. **Desfazer** separa de novo.

**Compra sem forma de pagamento:** o botão **Informar pagamento** registra na própria aba.

## Centros de custo

É a aba que abre primeiro. Ela mostra quanto cada centro gastou no mês.

![A tela de Centros de custo](img/17-centros.jpg)

A tela abre em **Lista**: os centros à esquerda, do que mais gastou para o que menos gastou, e o centro escolhido ao lado, com o painel e as compras e despesas dele. O botão **Tabela** mostra tudo numa página só, com o total. O sistema lembra a sua escolha neste computador.

| O que há na tela | Para que serve |
|---|---|
| **Centros**, **Números** e **Pagamento das compras** | Na Lista, trocam o que aparece. Na Tabela, está tudo na mesma página |
| **Filtros** de mês, ano e etapa | Escolher o período |
| Os números | Total gasto, centros ativos, compras recebidas e pendentes |
| A faixa vermelha **compras sem centro** | Quantas compras ninguém ligou a um centro. **Corrigir** abre a lista delas |
| O gráfico **Despesas por centro** | Em **Números**, e ao lado enquanto nenhum centro está escolhido |
| **Exportar para Excel** | A planilha com todos os centros. Com um centro aberto, a planilha dele |
| **Pagamento das compras** | Só consulta: quais compras esperam recebimento, estão liberadas ou foram **pagas pelos títulos**. O pagamento é nas Contas a pagar |

Na Tabela, clique na linha para abrir o **painel** do centro numa janela; **Ver** lista as compras.

**No painel do centro** aparecem o **Orçado**, o **Realizado** (o que já foi pago ou lançado), o **Comprometido** (aprovado e ainda não pago, inclusive as contas em aberto) e o **Saldo**, do mês e do ano. Com 80% do orçamento o painel fica amarelo e com 100%, vermelho (avisa, não impede).

O botão **Gerenciar Centros** (cadastro dos centros, tipos, categorias e orçamento) aparece para quem tem perfil Admin, Gerente ou Compras.

**As notas de entrada também somam no centro**, quando o fornecedor foi marcado com um centro em **Contas a pagar › Centros por fornecedor**. A nota de fornecedor que passa pelo Compras não soma de novo: ela já entra pelo pedido.

**Lançar uma despesa** direto no centro é para o que **já foi pago por fora** das contas a pagar (cartão, caixa). O que ainda vai ser pago entra pela conta sem nota. Se a despesa se repete todo mês, use **Contas fixas**.

> **Atenção:** a despesa que veio de uma conta paga tem o selo **Conta paga** e não se edita nem se apaga no centro: o conserto é nas Contas a pagar (estornar a baixa).

## Fechamento do mês

**Quando usar:** quando o mês está conferido e ninguém mais deve mexer.

1. Clique em **Fechamento do mês**.
2. Confira o total do mês e o aviso das compras **sem centro**.
3. Feche. **O Admin e os gerentes fecham; só o Admin reabre, com o motivo.**

Com o mês fechado:

- não se aceita despesa nova, medição nem correção de compra daquele mês;
- as **contas a pagar e a receber do mês** (pela data da nota) não são lançadas, mudadas, canceladas nem reabertas;
- **não se dá baixa, recebimento nem estorno com data dentro do mês fechado**. Pagar ou receber hoje uma conta antiga continua valendo;
- a nota que chega atrasada **entra assim mesmo** e aparece na lista com o selo vermelho **Chegou com o mês fechado**: confira se o mês precisa ser reaberto.

## Compras sem centro

A faixa vermelha **compras sem centro**, no alto, abre em **Corrigir** a lista das compras que ninguém ligou a um centro. Escolha o centro em cada linha (ou marque várias e use **Aplicar às marcadas**) e **Conferir e gravar**. Só o Admin e os gerentes gravam.

## Custo por OP

A aba **Custo por OP** abre em **Lista**, com a OP escolhida ao lado, ou em **Tabela**, com todas as colunas. Ela tem duas visões, escolhidas nos botões do alto:

- **Compras ligadas:** soma as compras **ligadas** a cada OP: o realizado, o comprometido e o previsto. Ao lado ficam as compras da OP, uma a uma, e **Abrir OP** leva à OP; a planilha sai pelo botão de exportar. Compra sem ligação com a OP não entra.
- **Custo e margem** (só para quem vê valores): as OPs **com nota** no período, com o faturamento, o custo e a margem. Entram no custo: compras ligadas, material do kit que saiu do estoque, serviços de terceiros realizados, frete, viagem (dividida entre as OPs dela) e contas sem nota da OP. **A mão de obra não entra**; as horas de produção vão ao lado. Com a OP aberta, o quadro **De que é feito o custo** separa cada parte.

> **Atenção:** item sem custo no cadastro não entra na conta, e a margem fica maior do que a real. A tela diz quantas OPs estão assim, em vermelho.
