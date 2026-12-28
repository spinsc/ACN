# Passo a passo da ata e do contrato

## Cadastrar a ata ou o contrato

![A janela Cadastrar ata ou contrato, já preenchida com o que a licitação sabe](img/03-cadastro-da-ata.jpg)

**Quando usar:** quando uma licitação foi **vencida** e você vai passar a acompanhar a ata de registro de preços ou o contrato que ela gerou. É o primeiro passo: sem o instrumento não há itens, empenhos, entregas nem notas.

**Quem faz:** quem tem a aba Licitações.

**Passo a passo**

1. Abra **Comercial › Licitações › Contratos e Atas** e a visão **A cadastrar** (ou, na janela da licitação vencida, o botão **Cadastrar ata ou contrato** do quadro **Atas e contratos**).
2. Na linha da licitação, clique em **Cadastrar ata ou contrato**. A janela abre **já preenchida com o que a licitação sabe** (empresa, órgão, prazo de entrega, fluxo e destino). Se houver mudança não salva na janela da licitação, o sistema pede para **Salvar Alterações** antes: o cadastro parte do que está salvo.
3. Escolha o **Tipo \*** (**Ata de registro de preços** ou **Contrato**) e escreva o **Número \*** (por exemplo, 012/2026).
4. Confira a **Empresa que fatura \*** (ACN ou Detech), o **Órgão gerenciador** e a **Esfera**. Se quiser, escolha o **Responsável (opcional)**: ele recebe os avisos junto com o perfil Licitações.
5. Em **Vigência**, preencha a **Data de assinatura**, o **Início da vigência** e o **Fim da vigência \*** (é com ele que o sistema avisa o vencimento). Deixe a **Situação** em **Em vigor** e marque **Pode ser prorrogada (renovação)** se o edital permite.
6. Em **Entrega**, preencha o **Prazo de entrega (dias)** e a **Contagem do prazo** (dias corridos ou úteis). Escreva a **Regra do prazo no edital** do jeito que o edital diz (por exemplo, "até 50 un: 180 dias; +30 a cada 20 un"), escolha o **Fluxo de entrega** e o destino (**Cidade do destino**, **UF** e **CEP**).
7. Se você tem a caixa **Ver valores**, preencha o **Valor global (R$)**. Escreva uma **Observação** se precisar.
8. Se o tipo é **ata**, aparecem a caixa **A ata aceita adesão de outros órgãos** e, marcada, os campos **Limite por órgão (% do registrado)** e **Limite total das adesões (× o registrado)**.
9. Clique em **Cadastrar**.

**O que acontece:** o instrumento nasce, com a linha "cadastrou o instrumento" no histórico, e **a licitação sai da fila A cadastrar**. A partir daí a empresa, o prazo e o fluxo de entrega **valem pelo instrumento** (na licitação ficam só para consulta) e a licitação **não volta de fase nem é excluída**. A rotina de avisos passa a acompanhar a vigência na manhã seguinte.

> **Dica:** o **Fim da vigência** é o dado que mais importa: sem ele o sistema não sabe quando avisar. Se o edital só diz "12 meses", conte a partir da assinatura.

### Corrigir ou encerrar o instrumento

Na página, clique em **Editar**. A janela é a mesma do cadastro, com **Salvar alterações**. Para **encerrar**, mude a **Situação** para **Encerrado** (ou **Suspenso**, se for uma pausa): o instrumento sai da conta do que vence e os avisos dele somem.

> **Atenção:** quando o instrumento tem **aditivo de prazo ativo**, o campo **Fim da vigência** fica travado: o fim vem dos aditivos. Para mudá-lo, registre um aditivo de prazo (ou cancele o último).

## Itens e saldo

![A aba Itens e saldo, com a quantidade registrada, a empenhada, o saldo, a adesão e o que já foi entregue](img/05-itens-e-saldo.jpg)

**Quando usar:** logo depois de cadastrar, para registrar o que o edital registrou (itens, quantidades e preços). É de onde sai o **saldo** que o empenho vai consumir.

**Quem faz:** quem tem a aba Licitações.

**Como ler a tabela**

| Coluna | O que mostra |
|---|---|
| **Registrada** | A quantidade do edital **já com os aditivos**. Embaixo, a conta: "edital 5 · aditivos +5" |
| **Empenhada** | O que os empenhos ativos já pediram |
| **Saldo** | Registrada menos empenhada: o que ainda pode ser empenhado |
| **Adesão** | O que as adesões (carona) pediram: **não entra no saldo** |
| **Entregue** | O que já foi entregue e, embaixo, quanto falta |
| **Valor unit.** | O preço do item (só com **Ver valores**) |
| **Situação** | **Na lista** ou **Retirado** |

**Adicionar um item**

1. Na aba **Itens e saldo**, clique em **Adicionar item**.
2. Preencha **Nº do item**, **Unidade**, **Quantidade registrada \*** (use a vírgula para as casas, até 3 casas: "2,5"; "1.250" é mil duzentos e cinquenta) e a **Descrição \***. Com **Ver valores**, preencha também o **Valor unitário (R$)**.
3. Clique em **Adicionar item**.

![A janela Colar lista de itens, com a conferência linha por linha](img/06-colar-itens.jpg)

**Colar a lista do edital (vários de uma vez)**

1. Copie as linhas da planilha do edital, **uma linha por item**, com as colunas **nesta ordem**: **Nº do item**, **Descrição**, **Unidade**, **Quantidade** e **Valor unitário** (opcional).
2. Clique em **Colar lista de itens** e cole no campo **Linhas coladas**. A primeira linha de títulos é pulada sozinha.
3. A tabela embaixo **confere linha por linha**: **Pronta**, ou o problema em vermelho (**Falta a quantidade**, **Já existe na ata um item com este número e esta descrição**…). As linhas com problema **ficam de fora**.
4. Clique em **Adicionar N itens**.

![A janela Puxar da formação de preço, com os itens do edital já preenchidos e a conferência linha por linha](img/26-puxar-da-formacao.jpg)

**Puxar os itens da Formação de Preço (quando a licitação já foi cotada no sistema)**

1. Na aba **Itens e saldo**, clique em **Puxar da formação de preço**. O sistema lê a formação ligada à licitação (a **oficial**; se nenhuma está marcada, a finalizada mais recente; se também não há, a mais recente) e abre a janela **Puxar da formação de preço**, com **uma linha por item do edital** (Item 1, Item 2…).
2. A frase do alto diz **de qual formação** os itens vieram. Cada linha traz o **número do item**, a **descrição** (o nome do item e, depois do traço, até 3 produtos dele), a unidade **un** e a **quantidade** que a formação usou (**1**, quando ela não diz). Se a formação tem mais de um lote, a descrição começa com o nome do lote.
3. **Confira com o edital e corrija no próprio campo**, se precisar: a conferência linha por linha é a mesma de **Colar lista de itens**.
4. Clique em **Adicionar N itens**.

> **Atenção:** o **valor unitário não vem da formação**, porque o preço da ata é o que sobrou depois da disputa. Se o setor precisa dele, abra o item (**Editar**) depois de adicionar e digite o **Valor unitário** (só aparece para quem tem **Ver valores**).

> **Dica:** se a ata já tem itens, a janela avisa em âmbar que os da formação serão **acrescentados**, sem trocar nem apagar nenhum: se o edital já foi cadastrado, não precisa puxar. Sem formação com itens para a licitação, o botão avisa e não abre nada.

**Retirar um item:** abra o item (**Editar**) e mude a **Situação** para **Retirado**. O item sai da lista e das contas e **não aceita empenho novo**. **Só se retira o item que nenhum empenho ativo usa.**

**O que acontece:** o item entra com o histórico; o saldo e a coluna **Saldo** da lista passam a contar com ele.

> **Atenção:** a quantidade que você digita é a **do edital**. Se um aditivo de quantidade mudar o item, **não corrija a quantidade à mão**: registre o aditivo (veja **Aditivos e a vigência**), que guarda o antes e o depois.

## Registrar um empenho

![A aba Empenhos e entregas, com os cartões, o quadro das adesões e a lista de empenhos](img/07-empenhos.jpg)

**Quando usar:** sempre que o órgão manda uma **nota de empenho** (NE): é o pedido de compra dele, com os itens, as quantidades e o prazo para entregar.

**Quem faz:** quem tem a aba Licitações.

**Passo a passo**

![A janela Registrar empenho, com a quantidade de cada item e a sobra ao vivo](img/08-registrar-empenho.jpg)

1. Na aba **Empenhos e entregas**, clique em **Registrar empenho**.
2. Escreva o **Número do empenho (NE) \*** (por exemplo, 2026NE000123): é o que vem na nota do órgão.
3. Na **ata**, escolha a **Forma \***:
   - **Do órgão gerenciador:** gasta o saldo da ata;
   - **De órgão participante:** gasta o saldo da ata; diga o **Órgão participante \***;
   - **Adesão (carona):** **não gasta o saldo**; diga o **Órgão que aderiu \***.
   No **contrato** não há essa escolha.
4. Preencha a **Data de emissão** (a do papel) e o **Dia em que recebemos o empenho** (**é de onde o prazo de entrega começa a contar**).
5. Preencha o **Prazo de entrega (dias)** e a **Contagem do prazo** (corridos ou úteis). O sistema mostra a **data que o prazo daria** ("Pelo prazo (10 dias corridos depois de 01/12/2026), a data seria 11/12/2026") e o botão **Usar essa data**: **a data limite é só sugerida; vale a que você digitar em Data limite de entrega.**
6. Se quiser, preencha o **Local de entrega** e a **Observação**.
7. Em **O que o empenho pede de cada item**, digite a **Quantidade** de cada item. A tabela mostra o **Disponível** (o saldo, sem contar este empenho) e a **Sobra** de cada item **ao vivo**. A caixa **Só os que estou empenhando** esconde os itens que você não vai usar.
8. Clique em **Registrar empenho**.

**O que acontece:** o empenho entra, com número, e **guarda uma cópia do preço unitário de cada item na hora do lançamento** (um reajuste depois não reescreve o passado). O saldo dos itens cai, o prazo entra no **Calendário** e a rotina de avisos passa a acompanhar a data limite enquanto faltar entregar.

![A janela quando o empenho passa do saldo, com o item e a quantidade em vermelho](img/09-empenho-passou-do-saldo.jpg)

> **Atenção:** se você pedir **mais do que o saldo**, a janela mostra em vermelho **"Passou do saldo da ata"**, diz o item, quanto você pediu e qual é o saldo, e o **banco recusa** o empenho. **Quem manda é o banco**: ele confere o saldo de novo na hora de gravar, mesmo que outra pessoa tenha empenhado o mesmo item um segundo antes.

> **Dica:** a **adesão (carona)** tem **conta própria**: nunca é barrada. O quadro **Adesões (carona): conta própria**, acima da lista, mostra por item o que foi aderido, o limite por órgão (por exemplo, 50% do registrado) e o limite total (por exemplo, 2 vezes o registrado), e marca em vermelho **acima** o órgão que passou. **Passar do limite só avisa**: confirme os números com o jurídico.

**Cancelar um empenho:** abra o empenho (**Abrir**) e clique em **Cancelar este empenho**; escreva o **motivo** (pelo menos 5 letras). O saldo dos itens **volta**. **O empenho que já tem entrega ativa ou nota ativa não se cancela**: cancele antes as entregas e as notas dele.

**Corrigir um empenho:** **Abrir**, mude o que precisa e **Salvar alterações**. **Baixar a quantidade de um item abaixo do que já foi entregue** é recusado, e **tirar um item** de um empenho já gravado não dá: cancele o empenho e lance de novo (nada se apaga). A **data limite** não pode ser antes do dia em que recebemos o empenho.

## As entregas de um empenho

![A janela Entregas do empenho, com o que falta entregar e as entregas já registradas](img/10-entregas-do-empenho.jpg)

**Quando usar:** quando o órgão **recebe** o que o empenho pediu, no todo ou em parte. **Uma entrega é sempre contra UM empenho e pode ser parcial.**

**Quem faz:** quem tem a aba Licitações.

**Passo a passo**

![A janela Registrar entrega, com a quantidade entregue de cada item](img/11-registrar-entrega.jpg)

1. Na linha do empenho, clique em **Entregas** (com o número de entregas entre parênteses).
2. A janela mostra **O que falta entregar** (pedido, entregue e falta de cada item, com o selo **Entregue** nos que já fecharam) e as **Entregas registradas**.
3. Clique em **Registrar entrega**.
4. Escolha o **Dia da entrega \*** (o dia em que o órgão recebeu; **não pode ser depois de hoje**) e escreva **Quem recebeu no órgão** e, se precisar, uma **Observação**.
5. Digite a **Quantidade** entregue de cada item, ou clique em **Entregou tudo o que faltava** para preencher o que falta de cada item (**Limpar quantidades** zera).
6. Clique em **Registrar entrega**.

**O que acontece:** o que falta de cada item cai e o empenho passa a mostrar **Parcial** ou **Entregue**. Empenho **Entregue** deixa de gerar aviso de prazo.

**Situação do empenho na lista:** **Entregue**, **Parcial**, **Nada entregue**, **Vence hoje** e **Atrasada** (as duas últimas em vermelho). **Só o empenho ativo que ainda tem item por entregar pode estar atrasado**: o cancelado não deve entrega.

**Cancelar ou corrigir uma entrega:** abra a entrega (**Abrir**) e use **Salvar alterações** ou **Cancelar esta entrega** (com **motivo**). A entrega cancelada fica na lista, só para leitura, e **o que ela tinha entregue volta a faltar**.

> **Atenção:** o banco **recusa a entrega acima do que falta** de um item e diz quanto falta. Já a entrega **antes do dia em que recebemos o empenho** ou **depois da data limite** só **avisa**: é fato, pode acontecer, e fica registrada.

## Lançar uma nota fiscal

![A aba Notas fiscais, com a situação do pagamento de cada nota](img/12-notas-fiscais.jpg)

**Quando usar:** quando a empresa emite uma nota contra um empenho. A nota é **lançada à mão** aqui (o sistema não lê o arquivo da nota fiscal do Fiscal) e é por ela que você acompanha o **pagamento** do órgão.

**Quem faz:** quem tem a aba Licitações.

**Passo a passo**

![A janela Lançar nota fiscal](img/13-lancar-nota.jpg)

1. Na aba **Notas fiscais**, clique em **Lançar nota**.
2. Escolha o **Empenho \*** a que a nota pertence (**uma nota é de UM empenho só**). Se quiser, escolha a **Entrega que a nota cobre (opcional)**, uma entrega **do mesmo empenho**.
3. Escreva o **Número da nota \*** e a **Série (opcional)**, escolha a **Empresa que emitiu \*** e o **Dia da emissão \***.
4. Escreva o **Valor da nota (R$) \*** (só quem tem **Ver valores** vê e preenche o dinheiro).
5. Em **Pagamento**, preencha o **Pagamento previsto até** (quando o órgão deve pagar; sem data a nota fica "a receber" sem prazo). Se o pagamento já aconteceu, preencha **Pago em** e, **só se entrou menos que o valor da nota** (retenção de imposto, por exemplo), o **Valor recebido (R$)** (esse campo só liga depois que você preenche **Pago em**).
6. Em **Arquivos da nota**, anexe o **PDF da nota (DANFE)** e o **XML da nota** (opcionais, **até 20 MB cada**). Eles ficam guardados com segurança e **só abrem para quem tem a caixa Ver valores**, porque trazem o valor da nota.
7. Clique em **Lançar nota**.

**O que acontece:** a nota entra, com a linha no histórico da nota e da ata (**sem valores**). A **situação do pagamento é calculada pelas datas, nunca digitada**:

| Situação | Quando |
|---|---|
| **A receber** | Não tem o dia do pagamento e o "pagamento previsto até" ainda está no futuro (ou não foi preenchido) |
| **Vence hoje** | Não tem o dia do pagamento e o dia previsto é hoje |
| **Atrasada** | Não tem o dia do pagamento e o **dia previsto já passou** (no próprio dia previsto ainda não é atraso) |
| **Paga** | Tem o **Pago em** |
| **Cancelada** | A nota foi cancelada |

![A janela de uma nota, com o pagamento registrado e a situação Paga](img/14-registrar-pagamento.jpg)

**Registrar o pagamento quando o órgão pagar:** na lista, clique em **Pagamento** (ou em **Abrir**), preencha **Pago em** (e **Valor recebido**, se foi menos) e **Salvar alterações**. A situação passa a **Paga** e o aviso de pagamento atrasado, se existia, **some**.

**Cancelar uma nota lançada por engano:** **Abrir › Cancelar esta nota**, com **motivo**. **O número dela fica livre** para ser lançado de novo e a linha continua guardada. **A nota paga não se cancela de uma vez:** tire o pagamento antes (apague o **Pago em** e salve).

> **Atenção:** a **mesma nota** (empresa, série e número, sem contar os zeros à esquerda: "001234" e "1234" são a mesma) **só pode estar ativa uma vez no sistema inteiro**. Se já estiver lançada, a tela diz em que ata ela está.

> **Dica:** o sistema só **avisa**, e grava mesmo assim, a nota **emitida antes do empenho** e o **valor recebido acima do valor da nota**.

## Documentos

![A aba Documentos, com o selo Restrito nos documentos que mostram valores](img/15-documentos.jpg)

**Quando usar:** para guardar na ata ou no contrato os papéis que importam: a ata ou o contrato **assinado**, a **nota de empenho (NE)**, o **termo aditivo**, a **garantia**, um **ofício** do órgão, o **comprovante de entrega**.

**Quem faz:** quem tem a aba Licitações.

**Os sete tipos** (a lista é fixa): **Ata ou contrato assinado**, **Nota de empenho (NE)**, **Termo aditivo**, **Garantia contratual**, **Ofício ou autorização**, **Comprovante de entrega ou recebimento** e **Outro**.

**Passo a passo**

![A janela Anexar documento](img/16-anexar-documento.jpg)

1. Na aba **Documentos**, clique em **Anexar documento**.
2. Escolha o **Tipo \*** e escreva o **Título \*** (como a equipe vai procurar: "Ata assinada", "NE 2026NE000123").
3. Se quiser, em **Ligado a (opcional)** escolha **um** registro da própria ata: um empenho, uma entrega, um aditivo ou uma nota.
4. Escreva uma **Observação** se precisar.
5. **Se o documento mostra valores em reais** (e o tipo não é um dos quatro que sempre mostram), marque **Este documento mostra valores em reais**.
6. Em **Arquivo**, escolha o arquivo: **PDF, imagem (PNG, JPG, WEBP ou GIF), Word ou Excel, até 20 MB**.
7. Clique em **Anexar documento**.

**O que acontece:** o documento entra, com o arquivo guardado com segurança (só abre para quem entrou no sistema). **Uma segunda "Ata ou contrato assinado" ativa só avisa** (e grava).

**Quem vê o quê:** **Ata ou contrato assinado**, **Nota de empenho**, **Termo aditivo** e **Garantia contratual** **sempre** mostram valores: ficam com o selo **Restrito** e **só quem tem a caixa Ver valores os vê**. Nos outros três tipos vale a caixa que você marcou. Quem não tem **Ver valores** anexa só **ofício**, **comprovante** e **outro**, sem a marca (veja a Parte 3).

**Corrigir ou cancelar:** **Abrir** permite corrigir título, tipo, ligação e observação, ou **Cancelar este documento** (com **motivo**). **O arquivo de um documento nunca se troca**: para trocar, anexe o documento novo e cancele o antigo. O cancelado e o arquivo dele continuam guardados.

## Aditivos e a vigência

![A aba Histórico, com os aditivos da ata e a linha do tempo](img/17-historico.jpg)

**Quando usar:** quando o órgão assina um **termo aditivo**: ele **prorroga o prazo** da ata ou do contrato, ou **acrescenta ou suprime** itens. Registre o aditivo aqui, **não** edite a ata nem a quantidade dos itens à mão.

**Quem faz:** quem tem a aba Licitações. **Instrumento encerrado não recebe aditivo**: mude a situação para **Em vigor** antes.

**Os dois tipos de aditivo**

| Tipo | O que muda |
|---|---|
| **Prazo (prorrogação)** | O **fim da vigência**. O sistema guarda o fim de antes ("prorrogada (ia até 19/06/2026)") e o aviso de vencimento passa a acompanhar a data nova |
| **Quantidade (acréscimo ou supressão)** | A **quantidade registrada** de cada item que o aditivo mexe. O saldo, o limite dos empenhos e as entregas passam a valer sobre a quantidade nova |

O **reajuste de preço** ainda **não** existe como aditivo.

**Registrar uma prorrogação**

![A janela Registrar aditivo, no tipo Prazo (prorrogação)](img/18-aditivo-de-prazo.jpg)

1. Na aba **Histórico**, clique em **Registrar aditivo**.
2. Em **O que o aditivo muda**, escolha **Prazo (prorrogação)**.
3. Em **Nova vigência**, escreva o **Novo fim da vigência \***, que tem de ser **depois do atual**. O sistema sugere "Mais 12 meses seria…" e o botão **Usar essa data**; **é só sugestão: vale a data que você digitar**.
4. Se quiser, escreva a **Identificação (opcional)** ("1º Termo Aditivo"), a **Data de assinatura** e uma **Observação**.
5. Clique em **Registrar aditivo**.

**O que acontece:** o **fim da vigência** da ata ou do contrato passa a ser o novo (o de antes fica guardado), **a ata continua "em vigor"** (a prorrogação não a encerra) e o aviso de vencimento se refaz pela data nova.

**Registrar um acréscimo ou uma supressão de quantidade**

![A janela Registrar aditivo, no tipo Quantidade, com a prévia do que sobra de cada item](img/19-aditivo-de-quantidade.jpg)

1. Clique em **Registrar aditivo** e escolha **Quantidade (acréscimo ou supressão)**.
2. Em **O que o aditivo faz com cada item**, escolha **Acrescentar** ou **Suprimir** e digite a **Quantidade** de cada item que o aditivo mexe. A coluna **Depois** mostra a quantidade registrada **depois do aditivo**, ao vivo. A caixa **Só os que estou alterando** esconde o resto.
3. Preencha **Identificação**, **Data de assinatura** e **Observação**, se quiser.
4. Clique em **Registrar aditivo**.

**O que acontece:** a quantidade registrada de cada item muda e a aba **Itens e saldo** mostra, embaixo dela, "edital N · aditivos ±M".

> **Atenção:** o banco **recusa** o aditivo que deixaria um item **com quantidade zero ou negativa** e o que o deixaria **abaixo do que já foi empenhado** (a adesão não entra nessa conta). A linha com problema aparece marcada na janela.

> **Dica:** o sistema só **avisa**, e grava mesmo assim, o aditivo de prazo numa ata ou contrato marcado como **NÃO prorrogável** e o **acréscimo de quantidade numa ata de registro de preços** (que costuma ser vedado): confira se é cabível.

**Cancelar ou corrigir um aditivo:** **Abrir**. **Só identificação, data de assinatura e observação se corrigem**: o que o aditivo **fez** nunca se edita. Para mudar, **cancele (com motivo) e registre outro**. Regras do cancelamento:

- **Só o último aditivo de prazo ativo se cancela** (os de trás, não);
- **Cancelar um acréscimo** que deixaria o item abaixo do que já foi empenhado é recusado (cancele antes o empenho que passou);
- **Cancelar** o que deixaria a quantidade em zero também.

### Quando a vigência acabou

![A página de um contrato cuja vigência acabou, com a faixa vermelha e o botão Registrar prorrogação](img/20-vigencia-vencida.jpg)

**A ata ou o contrato nunca vira "Encerrado" sozinho.** Quando a vigência acaba e o instrumento continua **em vigor**, a página mostra uma **faixa vermelha**: "A vigência acabou em 28/11/2026 e o instrumento continua 'em vigor'. Registre a prorrogação (aditivo de prazo) ou encerre." Use **Registrar prorrogação** (abre o aditivo de prazo) ou **Editar** e mude a **Situação** para **Encerrado**.

### O histórico da ata

Embaixo da lista de aditivos fica o **Histórico da ata**: uma linha por fato (cadastrou o instrumento, editou, registrou o empenho, lançou a nota, cancelou o documento…), com quem fez e quando. **Os valores em reais não entram no histórico**, para ele poder ser lido por quem não tem **Ver valores**.
