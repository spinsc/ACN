# Os avisos e quem vê valores

## Os quatro avisos

![O cartão Quando o sistema avisa](img/21-cartao-avisos.jpg)

O sistema acompanha sozinho as datas das atas e dos contratos e avisa antes que algo vença. **Quatro avisos** chegam ao painel **Avisos** (botão **Avisos** do topo), todos por uma rotina que roda **de segunda a sexta, às 8h**. O cartão **Quando o sistema avisa**, em **Contratos e Atas** (ao lado da Lista, no pé da Tabela ou em **Números e avisos**), resume o que está valendo.

Os dias abaixo são **os de partida**; quem tem permissão pode ajustá-los (veja **Ajustar os dias dos avisos**).

| Aviso | Quando chega (dias de partida) | Quando some |
|---|---|---|
| **Fim da vigência** | **60, 30 e 7 dias antes** do fim da vigência e por mais **15 dias depois** do fim. Cada etapa é um aviso, com o seu **Já cuidei** | A ata ou o contrato é encerrado (ou suspenso), ou a vigência é prorrogada (o fim muda) |
| **Entrega dos empenhos** | **15 e 5 dias antes** da data limite de cada empenho que ainda deve item e por mais **15 dias depois** dela | O empenho é entregue por inteiro ou cancelado |
| **Sem nenhum empenho** | Quando a ata ou o contrato **em vigor** chega a **60 dias do fim** sem nenhum empenho registrado, e por mais **15 dias depois** do fim. É **um aviso só por ata ou contrato** | O primeiro empenho é registrado, ou o instrumento é encerrado |
| **Pagamento atrasado** | **A partir do dia seguinte** ao pagamento previsto de uma nota. É **um aviso só por ata ou contrato**, com a lista das notas atrasadas (até quatro, e "e mais N") | A última nota atrasada é paga (ou cancelada) |

> **Dica:** o aviso de pagamento só vê a nota que tem **Pagamento previsto até** preenchido: nota sem data prevista fica "a receber" sem prazo e nunca atrasa. Preencha a data ao lançar a nota.

**Quem recebe:** o **perfil Licitações**, o **Gerente de Licitações** e o **responsável pela ata ou pelo contrato** (o campo **Responsável (opcional)** do cadastro). **Cada pessoa tem o seu aviso e o seu Já cuidei.**

> **Atenção:** **o aviso nunca mostra valores em reais.** Ele chega também a quem não tem a caixa **Ver valores**, então fala de datas, números de empenho e de nota, nunca de dinheiro.

## O painel Avisos e o "Já cuidei"

![O painel Avisos, com um aviso de cada tipo e o selo de cada etapa](img/23-painel-avisos.jpg)

Os avisos moram na seção **Datas para cuidar** do painel **Avisos** (botão **Avisos**, no topo). Cada um mostra o **assunto**, um **selo** que diz em que ponto está e a frase completa:

| Selo | Quando aparece |
|---|---|
| **Vence em 45 dias**, **Vence amanhã**, **Vence hoje** (âmbar) | A data ainda não passou. O número é o que falta de verdade: o aviso de 60 dias diz "Vence em 60 dias", não "Vence hoje" |
| **Vigência vencida** (vermelho) | O fim da vigência passou e o instrumento continua em vigor |
| **Entrega atrasada** (vermelho) | A data limite do empenho passou e ainda falta entregar |
| **Pagamento atrasado** (vermelho) | Há nota com o pagamento previsto vencido |

Cada aviso tem dois botões:

- **Abrir** leva direto à **página da ata ou do contrato** (o aviso de pagamento já abre na aba **Notas fiscais**; o de entrega e o de ata sem empenho, na aba **Empenhos e entregas**).
- **Já cuidei** tira o aviso do painel (e **Já cuidei de todas** tira todos de uma vez).

**O "Já cuidei" cala só aquela etapa.** O de 60 dias não cala o de 30 nem o de 7: cada etapa chega de novo no seu dia. O aviso que você marcou **não volta** (a rotina não o recria), a não ser que a **data do item mude** (uma prorrogação, por exemplo): aí é outro aviso.

**O aviso some sozinho** quando o motivo deixa de existir: a ata foi encerrada, o empenho foi entregue, a nota foi paga, o primeiro empenho foi registrado.

> **Dica:** se você acabou de resolver (registrou a entrega, o pagamento, a prorrogação), o aviso de hoje **pode demorar até a próxima rodada** para sumir; o **Já cuidei** tira na hora.

## Ajustar os dias dos avisos

![A janela Ajustar os avisos das atas e dos contratos](img/22-ajustar-avisos.jpg)

**Quando usar:** quando o setor quer avisos mais cedo, mais tarde, em mais ou menos etapas, ou quer desligar um tipo de aviso.

**Quem faz:** o **Admin** e o **Gerente de Licitações** (para os outros o botão nem aparece).

**Passo a passo**

1. Em **Contratos e Atas**, no cartão **Quando o sistema avisa**, clique em **Ajustar os avisos**.
2. Em cada bloco, **ligue ou desligue** o aviso (a caixa do alto) e mude os dias:

| Bloco | Campo | O que aceita |
|---|---|---|
| **Fim da vigência** | **Quantos dias antes do fim** | De 1 a 4 números, de 1 a 365, separados por vírgula ou "e" (por exemplo, "60, 30 e 7"). Cada número é uma etapa, com o seu **Já cuidei** |
| **Entrega dos empenhos** | **Quantos dias antes da data limite** | De 1 a 4 números, de 1 a 180 (por exemplo, "15 e 5") |
| **Ata ou contrato sem nenhum empenho** | **A partir de quantos dias antes do fim** | Um número de 1 a 365 |
| **Pagamento atrasado** | **Tolerância depois do dia previsto (dias)** | De 0 a 60. Com 0, o aviso chega no dia seguinte ao previsto |
| **Depois da data** | **Quantos dias o aviso continua depois da data** | De 0 a 60. Vale para a vigência, a entrega e a ata sem empenho. Com 0, o aviso para na própria data |

3. Se quiser os dias de partida de volta, use **Voltar aos padrões** (ele só preenche o formulário: vale depois de salvar).
4. Clique em **Salvar os avisos**.

**O que acontece:** os dias novos **valem a partir da próxima rodada** (de segunda a sexta, às 8h). O aviso que deixar de valer pelos novos dias some sozinho, e um dia novo gera um aviso novo. O cartão **Quando o sistema avisa** passa a mostrar "Os dias foram ajustados por *quem* em *quando*"; antes de qualquer ajuste ele diz "Valem os dias de partida: ninguém os ajustou ainda".

> **Atenção:** se aparecer uma **faixa vermelha** dizendo que outra pessoa ajustou os dias antes de você, nada foi gravado: clique em **Ler os dados de novo**. A janela continua aberta, o que você digitou fica e o que você não mexeu passa a mostrar o valor de agora. O sistema não deixa uma pessoa gravar por cima da outra sem ver.

## Quem vê valores

![A página de uma ata vista por quem não tem a caixa Ver valores](img/24-sem-ver-valores.jpg)

A caixa **Ver valores** (no cadastro do usuário) separa quem enxerga dinheiro de quem enxerga só quantidades e datas. **Quem não a tem continua trabalhando normalmente** (cadastra, empenha, entrega, lança notas, anexa documentos que não mostram valores), mas **o dinheiro nem chega à tela**:

| O que | Com a caixa | Sem a caixa |
|---|---|---|
| **Valor global** (cadastro, lista e página) e o cartão **Valor global em vigor** | Aparecem | Não aparecem |
| **Valor unitário** e **Valor registrado** dos itens | Aparecem | Não aparecem |
| **Valor** de cada empenho e **Valor dos empenhos ativos** | Aparecem | Não aparecem |
| **Valor da nota**, **Valor recebido** e o dinheiro dos cartões da aba **Notas fiscais** (**A receber**, **Pagas**, **Faturado**) | Aparecem | Não aparecem |
| **PDF e XML das notas** (trazem o valor) | Abrem e se anexam | A coluna **Arquivos** e os blocos do PDF e do XML não aparecem |
| **Documentos com o selo Restrito** | Aparecem | **Ficam ocultos** |

**Os documentos ocultos.** Quem não tem a caixa vê uma faixa azul, "N documentos ocultos: eles mostram valores em reais e só aparecem para quem tem a caixa 'Ver valores'". A tela diz **só quantos** estão ocultos, **nunca** "nenhum documento" quando há. O cartão **Ata ou contrato assinado** fica com "—" e a frase "este tipo mostra valores: pode estar entre os documentos ocultos": para quem não vê, ele **não** diz "Falta", porque a ata assinada pode estar entre os ocultos.

**Quem anexa o quê.** Sem a caixa, a pessoa anexa só **Ofício ou autorização**, **Comprovante de entrega ou recebimento** e **Outro**, e sem a marca de valores.

> **Dica:** o aviso do painel Avisos **nunca** leva dinheiro: chega igual para quem vê e para quem não vê valores.
