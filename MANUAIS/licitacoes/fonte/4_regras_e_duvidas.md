# Regras e dúvidas

## Quem pode o quê

| Ação | Quem pode |
|---|---|
| Ver a lista de **Contratos e Atas**, a fila **A cadastrar** e a página de cada instrumento | Quem tem a aba Licitações |
| **Cadastrar** e **editar** a ata ou o contrato; registrar **empenhos**, **entregas**, **notas**, **documentos** e **aditivos**; **cancelar** o que foi lançado errado | Quem tem a aba Licitações |
| Ver o **dinheiro** (valor global, preço dos itens, valor dos empenhos e das notas, PDF e XML das notas) e os documentos com o selo **Restrito** | Quem tem a caixa **Ver valores** |
| **Ajustar os dias dos avisos** | Admin e Gerente de Licitações |
| **Receber os avisos** | Perfil Licitações, Gerente de Licitações e o responsável pela ata ou pelo contrato |

> **Atenção:** quem **não** tem a caixa **Ver valores** continua fazendo o trabalho de sempre, mas **não vê nenhum valor em reais** nem os documentos restritos (a tela diz só quantos estão ocultos).

## O que trava cada passo

| Passo | O que precisa estar certo |
|---|---|
| Cadastrar o instrumento | **Tipo**, **Número**, **Empresa que fatura** e **Fim da vigência** (não antes do início); a licitação precisa estar **Vencida** |
| Adicionar item | **Quantidade registrada** (até 3 casas) e **Descrição** |
| Puxar da formação de preço | A licitação ter uma **Formação de Preço com itens**; a lista abre na janela da colagem e vale a mesma conferência (a leitura que falhar avisa em vermelho e não abre nada) |
| Retirar item | Nenhum empenho **ativo** usa o item |
| Registrar empenho | **Número do empenho (NE)**; na ata, a **Forma** (e o **órgão**, se for participante ou adesão); ao menos um item com quantidade maior que zero; **quantidade dentro do saldo** (a adesão não entra nessa conta); data limite **não antes** do dia em que recebemos o empenho |
| Cancelar empenho | **Motivo** (5 letras ou mais) e **nenhuma entrega nem nota ativa** nele |
| Registrar entrega | **Dia** (não no futuro), ao menos um item com quantidade e **quantidade dentro do que falta** |
| Cancelar entrega | **Motivo**; se alguma nota ativa aponta para a entrega, tire a ligação (editando a nota) ou cancele a nota antes |
| Lançar nota | **Empenho** ativo, **número**, **empresa que emitiu**, **dia da emissão** (não no futuro) e, para quem vê valores, o **valor** (maior que zero). O **pagamento previsto** não pode ser antes da emissão nem mais de 3 anos depois; o **Pago em** não pode ser antes da emissão nem no futuro. A mesma nota (empresa, série e número) não pode estar ativa em outro lugar |
| Cancelar nota | **Motivo**; a nota **paga** precisa ter o pagamento tirado antes |
| Anexar documento | **Tipo**, **título** e **arquivo** (PDF, imagem, Word ou Excel, até 20 MB) |
| Cancelar documento | **Motivo** |
| Registrar aditivo (qualquer tipo) | A ata ou o contrato **não pode estar Encerrado** (mude a situação para **Em vigor** antes); a **data de assinatura** do aditivo não pode ser no futuro |
| Registrar aditivo de prazo | O **novo fim da vigência**, **depois do atual** (e a no máximo 10 anos dele) |
| Registrar aditivo de quantidade | Ao menos um item alterado (a quantidade não pode ser zero); **nenhum item pode ficar com quantidade zero ou abaixo do que já foi empenhado** |
| Cancelar aditivo | **Motivo**; só o **último aditivo de prazo** ativo; não pode deixar um item abaixo do que já foi empenhado |
| Mudar o fim da vigência pela edição | Só **sem aditivo de prazo ativo** (senão o campo fica travado) |

> **Atenção:** se a tela mostrar uma **faixa vermelha** dizendo que outra pessoa **mexeu antes de você** (com o botão **Ler os dados de novo** ou **Fechar e ler de novo**), nada foi gravado pelo seu clique. Leia de novo, confira como ficou e refaça o passo, se ainda fizer sentido. Duas pessoas **não** gravam uma por cima da outra.

## Quando a tela não consegue ler

A regra desta tela é **nunca dizer "não tem nada" quando, na verdade, não conseguiu ler**. Se uma leitura falhar, você vê uma **faixa vermelha** dizendo que **não foi possível ler**, com o botão **Tentar de novo**, e os números viram **"—"** (ou "sem leitura"), nunca zero. Os botões que gravam ficam desligados até a leitura voltar. Vale para a lista, as cinco abas e o cartão **Quando o sistema avisa**.

## Dúvidas comuns

**A licitação não aparece em "A cadastrar".** Só entram as licitações com status **Vencida** e **sem nenhum instrumento**. Se ela está em outra fase, ainda não é a hora; se já tem ata ou contrato, está em **Cadastrados** (e o quadro **Atas e contratos** da janela da licitação a mostra). Para um **segundo** instrumento da mesma licitação, use **Outro instrumento desta licitação** na página do primeiro.

**A licitação vencida continua em Processos?** Sim. Ela aparece lá com o status **Vencida** (chip **Vencida**) e o setor segue trabalhando nela por lá; a aba **Contratos e Atas** cuida só do contrato que veio dela.

**O botão "Puxar da formação de preço" avisa que não há formação.** A licitação não tem Formação de Preço ligada, ou a formação não tem itens. Cadastre os itens com **Colar lista de itens** ou **Adicionar item**. Se a faixa for vermelha ("Não foi possível ler a Formação de Preço"), a leitura falhou: tente de novo em instantes.

**Cadastrei a ata e a licitação "travou".** É o esperado: com instrumento, a licitação **não volta de fase e não é excluída**, e a empresa, o prazo e o fluxo de entrega passam a valer pelo instrumento. Para corrigir, encerre o instrumento ou peça ao Admin.

**Não consigo registrar o empenho: "Passou do saldo da ata".** O pedido passa do saldo do item. Veja em **Itens e saldo** quanto resta e se falta registrar algum **aditivo de quantidade**. Se o empenho é de um órgão que **aderiu** à ata (carona), escolha a forma **Adesão (carona)**: ela não gasta o saldo e só avisa se passar do limite.

**Não consigo cancelar o empenho.** Ele tem entrega ou nota ativa. Cancele antes as entregas e as notas dele (cada uma com motivo) e depois o empenho. O saldo dos itens volta quando o empenho é cancelado.

**Preciso tirar um item de um empenho.** Um empenho gravado não perde item: cancele o empenho (com motivo) e lance de novo sem ele.

**Lancei a nota no empenho errado.** O empenho de uma nota não muda: **cancele a nota** (com motivo; o número dela fica livre) e lance de novo no empenho certo. Se a nota já estava paga, tire o pagamento antes.

**A tela diz que a nota já está lançada.** A mesma nota (empresa, série e número, sem contar os zeros à esquerda) só pode estar **ativa uma vez no sistema inteiro**. A tela diz em que ata ela está: se foi lançada por engano lá, cancele-a lá.

**A nota aparece "Atrasada", mas o órgão já pagou.** Falta registrar o pagamento: **Pagamento** na linha da nota, preencha **Pago em** (e o **Valor recebido**, se entrou menos que o valor da nota) e **Salvar alterações**. O selo e o aviso saem.

**O "Fim da vigência" está travado.** O instrumento tem **aditivo de prazo ativo**: o fim vem dos aditivos. Registre outro aditivo de prazo (ou cancele o último, se foi engano).

**Prorroguei e o aviso de vencimento continua no painel.** O aviso de hoje pode demorar até a próxima rodada (de segunda a sexta, às 8h) para sair sozinho. Se quiser tirá-lo agora, use **Já cuidei**.

**A ata venceu e continua "Em vigor".** A ata ou o contrato **nunca vira "Encerrado" sozinho**. A página mostra a faixa vermelha com **Registrar prorrogação**; se o instrumento acabou de verdade, **Editar** e **Situação › Encerrado**.

**Não acho o botão "Ajustar os avisos".** Só o **Admin** e o **Gerente de Licitações** ajustam os dias.

**Mudei os dias dos avisos e o aviso de hoje não mudou.** Os dias novos valem **a partir da próxima rodada** (de segunda a sexta, às 8h).

**Não vejo valores, ou vejo "N documentos ocultos".** Você não tem a caixa **Ver valores**. Peça ao Admin se o seu trabalho precisa dela.

**O arquivo do documento está errado.** O arquivo de um documento **nunca se troca**: anexe o documento certo e **cancele** o antigo (com motivo). O cancelado e o arquivo dele continuam guardados.

**Quero registrar um reajuste de preço.** O reajuste ainda **não** existe como aditivo (só **Prazo** e **Quantidade**). Fale com o desenvolvimento se o setor precisar dele.

## Baixar arquivos

Todo arquivo ou foto anexada tem o botão **Baixar** (a seta para baixo), que salva direto no computador, sem abrir em outra aba. Onde há **dois ou mais** arquivos na mesma lista aparece o **Baixar todos**, que entrega um **arquivo ZIP** com todos dentro. Clicar no nome continua abrindo o arquivo.
