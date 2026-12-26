# Contas a pagar

## O caminho de um título

Todo título anda por quatro situações:

FLUXO: A pagar > Programado > Aprovado > Pago

| Situação | O que significa | Quem faz o próximo passo |
|---|---|---|
| **A pagar** | O título existe, mas ainda não tem dia marcado | O Financeiro programa |
| **Programado** | Dia e conta escolhidos; falta aprovar | O Admin ou o gerente da alçada |
| **Aprovado** | Pode pagar no banco | O Financeiro paga e dá a baixa |
| **Pago** | A baixa foi registrada, com o comprovante | Ninguém |
| **Cancelado** | Não vamos pagar; fica o motivo | Ninguém (quem cancelou pode reabrir) |

> **Atenção:** o sistema **não paga** nada no banco. Você faz o pagamento no banco e depois registra a **baixa** aqui, com o comprovante.

## Antes de tudo: cadastrar as contas bancárias

**Quando usar:** antes do primeiro pagamento. Sem conta cadastrada o sistema não deixa programar nem dar baixa.

**Quem faz:** quem tem a aba Financeiro.

**Passo a passo**

1. Abra a aba **Conciliação bancária**.
2. Clique em **Contas bancárias**.
3. Clique em **Cadastrar conta**.
4. Preencha: **Empresa dona da conta** (ACN ou DETECH), **Nome da conta** (como você quer ver na lista, por exemplo "Banco do Exemplo ACN"), **Banco** (escreva "Caixa" para o dinheiro em espécie), agência, **número da conta** com o dígito e o tipo.
5. Clique em **Cadastrar conta** para gravar.

![A janela Contas bancárias, com o formulário de cadastro](img/02-conta-bancaria.jpg)

**O que acontece:** a conta passa a aparecer na hora de programar e de dar baixa, **só para os títulos da mesma empresa**. Conta que não se usa mais se **desativa** (nada se apaga).

> **Dica:** cadastre todas as contas das duas empresas de uma vez. A mesma conta do banco não entra duas vezes.

## A tela Contas a pagar

![A tela Contas a pagar em Lista: os títulos à esquerda e os números no meio](img/03-contas-a-pagar.jpg)

A tela abre em **Lista**: os títulos à esquerda, separados por vencimento (**Vencidos**, **Vencem hoje**, **Próximos 7 dias**…), e o título escolhido **ao lado**. O botão **Tabela** mostra todas as colunas, como antes, e abre o título numa janela. A sua escolha fica lembrada neste navegador. No celular aparece uma parte de cada vez: toque no título para abrir e em **Voltar à lista** para sair.

No alto há duas visões: **Títulos a pagar** (o que já é dívida) e **Previsão dos pedidos** (o que ainda vem, veja adiante). O botão **Atualizar** lê tudo de novo. À direita ficam **Lançar conta a pagar**, **Contas fixas**, **Baixar planilha** e **Conferir com as notas**, e **Como funciona** abre a explicação da tela.

**Os números** aparecem no meio da tela enquanto nenhum título está aberto; com um aberto, ficam em **Números e explicação**, em cima da lista. São sobre os títulos em aberto. **Clicar num número filtra a lista**, e clicar de novo desfaz (o **Previsto** leva à visão dos pedidos):

| Número | O que mostra |
|---|---|
| **Vencidos** | Já passaram do vencimento |
| **Vencem hoje** | Vencem hoje |
| **Próximos 7 dias** e **30 dias** | O que está chegando |
| **A confirmar** | Vencimento ou valor provisório |
| **A aprovar** | Programados, esperando aprovação |
| **Aprovados** | Prontos para pagar no banco |
| **Previsto (pedidos sem nota)** | Previsão pelos pedidos de compra; **não entra nos totais** |
| **Travados** | A nota não bate com o pedido |

Logo abaixo vem o **em aberto de cada empresa** e o **somado** (o que é de uma empresa para a outra não conta no somado), e a linha da **alçada**.

**Para achar um título:** use a busca (fornecedor, CNPJ, número da nota, do título ou do pedido), e as listas da mesma linha: a situação (Em aberto, Vencidos, Vencem hoje, Próximos 7 e 30 dias, A confirmar, A aprovar, Aprovados, Travados, Pagos, Antes do início, Cancelados, Todos), a **empresa** (ACN, DETECH) e a **origem**. As datas **Vence de** e **até** ficam em **Mais filtros**.

**Baixar planilha** gera o que está na tela. **Conferir com as notas** refaz os títulos a partir das notas e dos conhecimentos de frete (não desfaz o que uma pessoa mudou e nunca cancela um título pago).

Na Lista, clique no título. Na Tabela, cada linha tem o botão **Abrir** (ou **Confirmar**, quando algo está a confirmar). Os selos dizem o que merece atenção: **Vencido há N dias**, **Vence hoje**, **Vence em N dias**, **Vencimento a confirmar**, **Travado**.

## De onde os títulos vêm

Você quase nunca digita um título: eles nascem sozinhos.

| Origem | Quando nasce |
|---|---|
| **Nota de entrada** | Cada parcela escrita na nota vira um título quando a nota é guardada. Nota **sem parcela** gera um título com o vencimento **a confirmar** |
| **Nota de serviço** | Quando a nota de serviço recebida é guardada, pelo **valor líquido**, com o vencimento **a confirmar**. A de prestador já pago por outro caminho espera você (ver **Notas de serviço**) |
| **Conta sem nota** | Quando você lança (aluguel, imposto, tarifa) ou quando uma **conta fixa** gera o mês |
| **Serviço de terceiro** | Quando o Financeiro **aceita** o pedido no quadro de pagamentos de terceiros |
| **Frete** | Quando um conhecimento de frete **pago por nós** é guardado |
| **Verba de viagem** | Quando o Financeiro **libera a verba** da viagem |

Remessa de cliente e nota cancelada não geram título. O filtro **Origem** separa os tipos.

## Carregar as contas do Focco

![A janela Carregar do Focco, com a conferência linha a linha](img/34-carregar-do-focco.jpg)

Para começar com o que já está em aberto no sistema antigo. O botão **Carregar do Focco** fica em **Contas a pagar** e em **Contas a receber**.

**Antes:** exporte do Focco o relatório das contas em aberto (Excel ou CSV), **uma empresa por vez**.

**Passo a passo**

1. Clique em **Carregar do Focco** e diga **de que empresa** é o relatório.
2. Escolha o arquivo (ou cole as linhas copiadas do Excel).
3. Confira **qual coluna é qual**: fornecedor (ou cliente), vencimento e valor em aberto são obrigatórios; CNPJ, número da nota, parcela e emissão ajudam a não repetir.
4. Clique em **Conferir**. Cada linha diz se **entra**, se **já está no sistema** (com o número da conta), se é de **antes de 01/12** (fica de fora) ou se tem **problema** (com o motivo).
5. Clique em **Carregar**. **Nada é gravado antes disso.**

**O que acontece:** as contas entram com o selo **Focco**. Se depois chegar o XML da nota, **vale a conta que nasce do XML**, no lugar da que veio do Focco (a do Focco que já foi programada ou paga fica, e a parcela da nota é cancelada).

**Carreguei errado:** em **Cargas anteriores**, clique em **Desfazer** e escreva o motivo. Só sai o que ninguém mexeu.

> **Dica:** as contas do Focco **já pagas** em dezembro se registram com **Registrar como já pago** (veja adiante).

## Abrir um título

Clique no título (na Tabela, em **Abrir**). Ele mostra em que passo está (A pagar, Programado, Aprovado, Pago), o valor, o vencimento, a empresa que deve, o quadro **Pagamento**, com os botões que valem **agora**, e, mais abaixo, quem recebe, de onde veio e o histórico. Depois de gravar, o título continua aberto, já na situação nova; se ele saiu do filtro, a lista o mostra em **Aberto agora, fora do filtro**.

![Um título aberto ao lado da lista, com o quadro Pagamento](img/04-titulo.jpg)

No fim da janela fica o **Histórico**: quem fez o quê e quando.

## Programar o pagamento

**Quando usar:** para marcar o dia em que vamos pagar.

**Quem faz:** quem tem a aba Financeiro e **Ver valores**.

**Passo a passo**

1. Abra o título.
2. Clique em **Programar o pagamento**.
3. Escolha o **dia** (de hoje em diante) e a **conta bancária**. Só aparecem as contas da **mesma empresa** do título; se houver uma só, ela já vem escolhida.
4. Confirme.

![A janela Programar o pagamento](img/05-programar.jpg)

**O que acontece:** o título vai para **Programado** e espera a aprovação.

**O que impede programar:**

- o vencimento ou o valor ainda está **a confirmar** (confirme antes);
- o título é **Antes do início**;
- não há conta bancária cadastrada para aquela empresa.

> **Atenção:** para **mudar** o dia ou a conta de um título já **aprovado**, primeiro use **Tirar da programação** (pede o motivo e desfaz a aprovação) e programe de novo.

## Aprovar o pagamento

**Quando usar:** quando há títulos programados esperando autorização.

**Quem faz:** o **Admin** (qualquer valor) ou o perfil da **alçada** (até o limite por título; hoje o sistema nasce com R$ 5.000,00 para o **Gerente administrativo**, com a aba Financeiro e Ver valores).

> **Atenção:** **quem programou não aprova o próprio título**, nem o Admin. Outra pessoa tem que aprovar.

**Passo a passo, um título**

1. Abra o título programado.
2. Clique em **Aprovar o pagamento**.

**Passo a passo, vários de uma vez**

1. Na lista, marque a caixa de cada título programado (a caixa só aparece para quem aprova).
2. Clique em **Aprovar N título(s)**.

![A lista com títulos marcados e o botão de aprovar em lote](img/06-aprovar-lote.jpg)

São até 200 de uma vez, e é **tudo ou nada**: se um deles não puder ser aprovado, nenhum é aprovado, e a tela diz por quê.

**A alçada:** o botão **Ver a alçada…** (o Admin vê **Ver ou mudar a alçada…**) mostra o limite, os perfis e o histórico. Só o Admin muda, com motivo.

## Título travado (a nota não bate com o pedido)

Se a nota que gerou o título está ligada a um pedido de compra e o **valor** foge do pedido mais do que a tolerância, o título fica **Travado**: dá para programar, mas não aprovar nem pagar. A quantidade sozinha não trava.

**Quem libera:** o Admin ou o gerente da alçada, com o **motivo** (por exemplo: o fornecedor cobrou frete na nota).

**Passo a passo**

1. Abra o título travado. O quadro do pedido de compra mostra a diferença.
2. Resolva o que der (nota errada, pedido errado) ou clique em **Liberar a trava** e escreva o motivo.

![Um título travado, com o botão Liberar a trava](img/07-travado.jpg)

> **Atenção:** a liberação vale para a diferença daquele momento. Se a conferência mudar (outra nota ligada, pedido alterado), o título trava de novo.

## Dar baixa (registrar que foi pago)

**Quando usar:** depois de fazer o pagamento no banco.

**Quem faz:** quem tem a aba Financeiro e **Ver valores**. O título precisa estar **Aprovado** e sem trava.

**Passo a passo**

1. Abra o título e clique em **Dar baixa (pago)**.
2. Informe **Pago em** (hoje ou um dia que já passou) e a **conta** de onde saiu.
3. Se houve **juros**, **multa** ou **desconto**, preencha. O **valor pago** é o título + juros + multa − desconto.
4. O **comprovante** (PDF ou foto, até 20 MB) **é obrigatório**. Se o título veio de um **pagamento de terceiro** e o comprovante já foi anexado no cartão, ele **vem escolhido sozinho**; para usar outro arquivo, escolha **Outro arquivo (anexar agora)**.
5. Confirme.

![A janela Dar baixa, com o comprovante](img/08-baixa.jpg)

**O que acontece:** o título vai para **Pago**. Se for conta sem nota, ela vira sozinha a **despesa do centro de custo**. Se for de uma compra, o pagamento do pedido passa a "pago" quando **todos** os títulos dele estiverem pagos.

> **Dica:** não existe pagamento pela metade. Se vai pagar só uma parte, **divida** o título em parcelas antes.

## Dar baixa em vários de uma vez

**Quando usar:** quando você pagou no banco vários títulos aprovados, por exemplo dois do mesmo fornecedor no mesmo dia.

**Passo a passo**

1. Na lista, marque a caixa de cada título **aprovado** que foi pago (até 50).
2. Clique em **Dar baixa em N título(s)**. Se você já abriu um deles, o botão de dentro é **Dar baixa nos N marcados**.
3. Informe **Pago em** e a **conta** de onde saiu, uma para cada empresa.
4. Se houve **juros**, **multa** ou **desconto**, preencha na linha do título.
5. Anexe **um comprovante**: ele vale para os títulos que não têm o comprovante do cartão.
6. Confirme.

![A janela Dar baixa em vários títulos](img/22-baixa-varios.jpg)

**O que acontece:** o sistema paga **todos ou nenhum**. Se um título for recusado, nada é baixado e a tela diz qual foi e por quê.

## Registrar o que já foi pago fora do sistema

**Quando usar:** para o que foi pago enquanto o contas a pagar ainda não estava em uso, e que por isso aparece como vencido. **Só para o que já foi pago:** o que ainda vai ser pago segue o caminho normal (programar, aprovar, dar baixa).

**Quem faz:** quem aprova pagamentos, ou seja, o **Admin** e, até o limite da alçada por título, o **Gerente administrativo**.

**Até quando vale:** até **31/01/2027**. Depois disso o botão deixa de aparecer.

**Passo a passo**

1. Na lista, marque a caixa de cada título que **já foi pago** (ou abra um título só).
2. Clique em **Registrar como já pago**.
3. Escolha a **conta bancária** de onde saiu, uma para cada empresa.
4. Em cada título, confira **Pago em**. O dia já vem com o vencimento; para o que ainda não venceu, você digita.
5. Se houve **juros e multa** ou **desconto**, preencha. O **valor pago** se calcula sozinho.
6. Se houver alguma ressalva, escreva a **observação** (é opcional e vale para todos). O **comprovante** também é opcional: o do cartão do pagamento de terceiro já vem escolhido na linha, e um arquivo, como o extrato do banco, vale para os demais.
7. Confirme.

![A janela Registrar como já pago](img/21-ja-pago.jpg)

**O que acontece:** os títulos vão direto para **Pago**, sem programação nem aprovação, com o selo **Pago fora do sistema** e o nome de quem registrou. É tudo ou nada: se um deles não puder, nenhum é registrado, e a tela diz qual.

**O que fica de fora:** título programado (dê a baixa normal ou tire da programação), travado (libere antes), antes do início e conta com **valor a confirmar**.

> **Atenção:** confira o título antes de marcar. A caixa do alto da lista marca **todos** os que aparecem, inclusive os que ainda não foram pagos. Se errar, o Admin ou o gerente usa **Estornar a baixa**.

## Desfazer um passo

| Você quer | O que fazer | Quem |
|---|---|---|
| Mudar o dia ou a conta antes de aprovar | **Mudar a programação** | Financeiro |
| Tirar um título da programação | **Tirar da programação** (com aprovado, pede o motivo) | Financeiro |
| Voltar atrás numa aprovação | **Desfazer a aprovação** | Admin; o gerente até o limite da alçada |
| Corrigir uma baixa errada | **Estornar a baixa** (pede o motivo; o título volta a **A pagar**, sem programação nem aprovação; o comprovante fica no histórico) | Admin ou gerente |

## Confirmar o vencimento, dividir, cancelar

No título aberto:

- **Confirmar o vencimento** (quando está a confirmar) ou **Mudar o vencimento** (pede o motivo). Na conta sem nota, o vencimento se muda em **Editar a conta**.
- **Dividir em parcelas** (só para o título de nota ou frete que veio **sem parcela**, e antes de programar): de 2 a 36 parcelas que somem **exatamente** o valor. O sistema sugere uma parcela a cada 30 dias.
- **Cancelar o título** (antes de programar; pede o motivo). Cancelar o de um serviço de terceiro **devolve o pedido** a quem pediu. O título de **verba de viagem** não se cancela aqui: a mudança é na viagem.
- **Reabrir:** só o que uma **pessoa** cancelou (o de serviço de terceiro não se reabre: o pedido voltou a quem pediu). O que o sistema cancelou porque a nota mudou volta sozinho se a nota voltar a valer.

## Centro de custo das notas, por fornecedor

**Quando usar:** uma vez para cada fornecedor, para as notas dele somarem no centro certo.

1. Clique em **Centros por fornecedor** (ou abra uma conta de nota: a marca do fornecedor dela aparece na janela).
2. Se as compras desse fornecedor **passam pelo Compras**, marque a caixa: elas já entram nos centros pelos pedidos.
3. Se **não passam**, escolha o centro de custo.
4. **Gravar**.

**O que acontece:** as contas de nota do fornecedor nos meses abertos passam a somar no centro, e as que chegarem depois também. Mês fechado fica como estava. Nota já ligada a um pedido de compra nunca soma duas vezes.

## Conta sem nota

**Quando usar:** aluguel, imposto, tarifa do banco, taxa, qualquer conta que não tem nota de entrada.

**Passo a passo**

1. Na tela Contas a pagar, clique em **Lançar conta a pagar**.
2. Escolha a **Empresa que paga** (ACN ou DETECH).
3. Preencha **A quem se paga**, o CPF ou CNPJ (se tiver), a **Descrição**, a categoria, o **Valor**, o **Vencimento** e a **Competência** (o mês a que o gasto se refere).
4. Se for parcelado, informe **Parcelas mensais** (até 36). O sistema mostra os vencimentos antes de gravar.
5. Informe o **Centro de custo** (um só, ou **Dividir entre centros**, com os percentuais somando 100).
6. Se quiser, ligue a uma **OP, OS, pedido de venda ou licitação** e anexe o boleto.

![A janela Lançar conta a pagar, com o rateio entre centros](img/09-conta-sem-nota.jpg)

**O que acontece:** nasce um título (ou um por parcela) que segue o mesmo caminho: programar, aprovar, dar baixa. Enquanto está em aberto, o valor aparece como **comprometido** no centro de custo; pago, vira a **despesa** dele.

> **Atenção:** o **mês já fechado** nos centros de custo não aceita lançar, mudar, cancelar nem reabrir conta daquela competência.

Para corrigir, abra o título e clique em **Editar a conta** (só enquanto não está programada). Mudar um valor ou um vencimento que já estava certo pede o motivo.

## Contas fixas

**Quando usar:** a conta que se repete **todo mês** (aluguel, internet, luz, água).

**Passo a passo**

1. Clique em **Contas fixas**.
2. Clique em **Nova conta fixa**.
3. Preencha como a conta sem nota, mais o **dia do vencimento**, o **primeiro mês** e, se souber, o **último mês**.
4. Se o valor muda todo mês (luz, água, telefone), marque a caixa **O valor muda todo mês**.
5. Se é uma **assinatura ou contrato** (programa, plano, manutenção), marque **É uma assinatura ou contrato**. Em **Como é paga** escolha boleto ou Pix (nasce o título do mês, como nas outras contas fixas) ou **No cartão** (nasce a linha na fatura do cartão, veja Cartões; a empresa passa a ser a do cartão e o dia vira o **dia da cobrança**).
6. Grave.

![A janela Contas fixas, com as contas cadastradas](img/10-contas-fixas.jpg)

**O que acontece:** todo dia o sistema confere e cria o título do mês (no começo do mês). O título da conta de valor que muda nasce com o **último valor** e o selo **valor a confirmar**: abra, clique em **Confirmar o valor** e digite o da fatura. **Sem confirmar, não se programa.**

**Assinaturas:** os botões **Todas**, **Assinaturas** e **Contas fixas** filtram a lista. Cada assinatura mostra se está **Vigente**, **Encerrada** ou **Começa depois**, e o resumo diz quantas estão vigentes e quanto custam **por mês**, por empresa. A assinatura no cartão vale pela última linha da fatura; a de valor que muda, pelo mês anterior. A assinatura no cartão **não gera título**: o título é o da fatura, quando você a fecha. Se a cobrança do mês já passou e a linha **não nasceu** (a fatura já tinha fechado ou o cartão foi desativado), a conta mostra o aviso âmbar **A linha de MM/AAAA não nasceu**: confira o cartão e lance o gasto à mão na fatura, se a cobrança veio.

**Desativar** para a conta fixa (pede o motivo); nada se apaga. Mudar a conta fixa vale para os meses seguintes, não para o título nem para a linha da fatura que já nasceu.

## Previsão dos pedidos

**Quando usar:** para saber o que ainda **vamos** pagar pelos pedidos de compra que ainda não têm nota.

Clique em **Previsão dos pedidos**, no alto da aba.

![A visão Previsão dos pedidos](img/11-previsao.jpg)

Cada linha é um fornecedor de um pedido comprado ou recebido a partir de 01/12/2026. As parcelas saem da **condição de pagamento da cotação**, contada do recebimento (o real ou o previsto): "30/60/90" são três parcelas iguais; "à vista" e "Pix" são no dia do recebimento; "cartão" também, com o aviso de conferir a fatura. Quando o sistema não entende a condição, a linha diz **condição não lida**.

> **Atenção:** previsão **não é dívida** e não entra nos totais. Ela sai sozinha quando a nota é ligada ao pedido.

| Botão | Para que serve |
|---|---|
| **Ligar a nota…** | A nota já chegou: ligue ao pedido e a previsão sai (o título vem da nota) |
| **Dispensar…** | Não haverá nota para pagar (pago no cartão, nota de outro pedido); pede o motivo |
| **Voltar a prever…** | Desfaz a dispensa |

Os botões **Mostrar** separam: Data passou, Próximos 7 e 30 dias, Sem data, Condição não lida, Sem empresa (o pedido que não diz de quem é a compra) e Dispensadas. **Baixar planilha** gera a lista.

## Notas de serviço

**Quando usar:** quando a nota de serviço é de um prestador que **você já paga por outro caminho**.

A nota de serviço vira título sozinha. A exceção é a de prestador que está nos **Serviços de terceiros**, tem **conta fixa** ou já tem **conta lançada** perto da data: essa não cria título, para não pagar duas vezes. Ela fica na visão **Notas de serviço**, no alto da aba, com o número de quantas esperam.

![A visão Notas de serviço](img/35-notas-de-servico.jpg)

| Botão | Para que serve |
|---|---|
| **Ligar** | A conta já existe: escolha-a na lista e ligue. Não nasce outro título, e a conta passa a mostrar a nota |
| **É outra: criar título** | É uma cobrança diferente: o título nasce pelo líquido |
| **Não vira conta…** | Já foi paga por fora (cartão, dinheiro na hora); pede o motivo |
| **Desfazer** | Desliga ou traz de volta a que foi dispensada |

Quando o prestador tem um **pedido de pagamento** ainda não aceito, a linha avisa: aceite o pedido primeiro e ligue a nota ao título dele. Se a conta ligada for cancelada, a nota volta a esperar.

> **Atenção:** quando há duas contas vivas do mesmo prestador, uma delas de nota de serviço, o título avisa em **vermelho** para conferir antes de pagar.

Os **impostos retidos** (ISS, IRRF, INSS, PIS, COFINS e CSLL) ficam escritos no título; a guia de cada um se lança à parte, em **Lançar conta a pagar**.

## O aviso do dia

Todo dia útil, de manhã, quem cuida do financeiro recebe no botão **Avisos** um resumo: quantas contas a pagar e a receber **vencem hoje**, quantas **nos próximos 3 dias**, quantas estão **vencidas** e se o **saldo lançado** fica negativo nos próximos 30 dias (ou se falta informar o saldo no Fluxo de caixa). O aviso **não leva valores** e fica **vermelho** quando há conta vencida ou saldo negativo. O botão **Abrir** leva às Contas a pagar.

**Quem recebe:** o Admin escolhe em **Admin › Responsáveis por perfil › Financeiro**; sem ninguém escolhido, vai ao Gerente administrativo com a aba Financeiro.
