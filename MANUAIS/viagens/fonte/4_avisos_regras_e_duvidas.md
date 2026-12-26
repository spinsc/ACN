# Avisos, regras e dúvidas

## Quem recebe cada aviso

Os avisos das Viagens chegam na caixa de **Menções** (o ícone @ no alto do sistema). Clicar no aviso **abre a viagem** por cima da tela em que você está.

| Quando | Quem recebe | O que diz | Quando some |
|---|---|---|---|
| A viagem nasce da OP de Adaptação externa (em Em aprovação) | Admin e os gerentes ativos | A viagem espera aprovação | Quando a viagem sai de Em aprovação |
| A viagem é aprovada (chega a Provisionamento) | Cada setor com a sua parte: Adaptação e Financeiro (quem tem a aba), Comercial (vendedor ou responsável comercial da OP, ou quem criou a viagem) | Falta a parte do seu setor | Quando a viagem sai de Provisionamento |
| Saída em 2 dias ou menos com parte faltando (segunda a sexta, 8h) | Adaptação (equipe, veículo, km) e Financeiro (verba ou liberação da verba) | O que falta para a equipe sair; **uma vez só** por viagem | Quando a viagem sai de Provisionamento |
| Uma OP ligada à viagem é cancelada ou devolvida | Quem aprova | Confira se a viagem ainda faz sentido (a viagem também ganha uma nota no histórico) | Fica na caixa até você tratar o aviso |

## Quem pode o quê

Cada setor edita **só a sua parte** em Provisionamento. O **Admin e os gerentes** preenchem tudo. Quem tem a aba **Viagens** edita a base (dados, roteiro e custos).

| Parte da janela | Quem edita | Aba que libera |
|---|---|---|
| **Dados da viagem, Roteiro, Custos** (a base) | Quem tem a aba Viagens | Viagens |
| **Simulador de orçamento** (não grava nada) | Quem tem a aba Viagens, o CRM, as Licitações ou o Comercial. Quem não tem a aba Viagens vê só o Simulador | Viagens, CRM, Licitações ou Comercial |
| **Equipe e veículo** e **Volta da equipe** (km de volta) | Adaptação | Adaptação (Produção) |
| **Serviço e contrato** | Comercial | CRM, Licitações ou Comercial |
| **Verba, pedágio e hotel** (inclui o botão **Liberar verba**) e **Custo real × orçado** | Financeiro | Financeiro |
| **Fila Pendências** (Financeiro > Pendências) | Quem tem a aba Financeiro | Financeiro |
| **Reservar o veículo para uso interno** (Agenda e demanda geral) | Quem tem a aba Viagens e quem abre ou usa uma demanda geral | Viagens, ou a tela da demanda |
| **Mudar ou cancelar uma reserva** | Quem fez a reserva, quem tem a aba Viagens e a direção | Viagens |
| **Aprovar, recusar, voltar uma viagem aprovada, reabrir uma finalizada** | Direção | Admin e gerentes (e a equipe do Comercial e das Licitações, que vale como gerente do setor) |
| **Apagar** | Admin, gerentes e quem criou a viagem | — |

Quem abre a viagem sem ter a aba Viagens vê uma faixa explicando que pode preencher só a parte do seu setor; as outras partes ficam só para leitura.

## O que trava cada passo

| Passo | Só segue se… |
|---|---|
| **Enviar para aprovação** | Tem título, data de saída, ponto de saída, pelo menos uma parada e a rota calculada **e atualizada** |
| **A equipe saiu** | Tem equipe, veículo da frota, km de saída, a **verba total liberada** pelo Financeiro (e igual ao valor liberado) e **nenhuma reserva de uso interno** do mesmo veículo nos dias da viagem |
| **A equipe voltou** | O km de volta está preenchido e é maior que o de saída |
| **Voltar, recusar ou reabrir** | Você escreveu o motivo |
| **Qualquer passo** | A viagem ainda está na coluna que você viu (se outra pessoa mexeu antes, o sistema avisa e não grava) |

O que **não** trava: hotel, pedágio, descrição do serviço, contrato, o custo real e os comprovantes.

## Dúvidas comuns

**O botão "A equipe saiu" não deixa clicar (ou diz que falta algo).** Abra a viagem: a lista diz exatamente o que falta (equipe, veículo da frota, km de saída ou a liberação da verba). Cada item é parte de um setor: a Adaptação preenche os três primeiros e o Financeiro, a verba e a liberação.

**Aparece "Verba ainda não liberada" ou "A verba mudou depois de liberada".** O Financeiro precisa clicar em **Liberar verba** (depois de salvar o valor). Se o valor mudou depois da liberação, ela perdeu a validade e é preciso liberar de novo. Para viagens que já estavam em Andamento ou Finalizadas antes desta regra, a verba conta como liberada.

**Preciso corrigir um valor que o Financeiro já lançou (verba, pedágio, hotel ou custo real).** Corrija e salve a viagem: como o campo já estava preenchido, o sistema pede o **motivo** (obrigatório) e o histórico da viagem guarda o valor de antes, o novo e o motivo. Cancelar a janela do motivo cancela o salvamento. Mudar ou apagar um valor já lançado pede o motivo; preencher um campo que estava vazio (inclusive acrescentar um item ao custo real ou ao hotel) não pede.

**Abri a viagem pelas Pendências e não consigo mexer no roteiro, na equipe ou no contrato.** É de propósito: aberta pelo Financeiro, a viagem só deixa alterar a parte do Financeiro. Quem tem a aba Viagens altera o resto por lá.

**Liberei a verba: onde faço o pagamento?** Nas **Contas a pagar** (aba do Financeiro): a liberação criou o título da verba. Na parte do Financeiro da viagem, o botão **Abrir nas Contas a pagar** leva até ele.

**Não sei quais viagens esperam o Financeiro.** Abra **Financeiro > Pendências**: a lista reúne verba a liberar, custo real a lançar e comprovantes a anexar, com o prazo de cada uma.

**O botão "A equipe saiu" diz "liberar o veículo, que está reservado para uso interno".** O carro da viagem está reservado fora de viagem nos mesmos dias. Veja a **Agenda** (barra cinza hachurada): troque o veículo da viagem, mude a data ou peça a quem fez a reserva para mudá-la ou cancelá-la.

**Reservei o veículo por engano.** Abra a reserva (barra da Agenda ou quadro da demanda) e clique em **Cancelar a reserva**, com o motivo.

**A simulação que fiz sumiu.** O Simulador não grava simulação nenhuma: ao sair da tela ou apertar F5 ela some (só os últimos valores digitados ficam lembrados neste computador). Antes de sair, use **Copiar texto**, **Imprimir** ou **Criar a viagem a partir desta simulação**.

**No Simulador não vejo o botão "Criar a viagem…".** Ele só aparece para quem pode criar viagens. Copie o texto ou imprima e peça a quem monta as viagens para criar a partir do roteiro.

**Aparece "O roteiro mudou depois do último cálculo".** Você mexeu na saída, nas paradas, na ordem ou em "ida e volta" depois de calcular a rota. Clique em **Calcular rota** de novo; o km, o tempo e os custos passam a valer.

**Não acho o veículo na lista da viagem.** Só veículos **em uso** aparecem. Abra **Frota**: se o veículo está **Inativo**, edite-o (lápis) e marque **Em uso**; se não existe, cadastre.

**Apareceu a faixa vermelha de conflito.** A mesma pessoa ou o mesmo carro está em outra viagem com datas que se sobrepõem. Veja a **Agenda** para escolher outro carro ou outra pessoa. O aviso **não trava**: se a equipe volta de manhã e sai à tarde, siga e confirme na pergunta.

**A OP de Adaptação externa não aparece na fila da Produção.** Ela só aparece depois que a **viagem for aprovada**. Veja em que coluna a viagem está; a Produção vê a faixa "N OP(s) esperam a aprovação da viagem".

**Anexei um comprovante e continua aparecendo "Falta comprovante".** A faixa lista os itens com valor lançado **sem nenhum arquivo**. Confira se o arquivo foi anexado na linha do item certo (combustível, pedágios, hospedagem, alimentação, outros).

**Errei um comprovante.** Clique no **×** ao lado do nome: o arquivo sai da lista (continua guardado no armazenamento) e você anexa o certo.

**Finalizei sem lançar o custo real.** Tudo bem: a finalização não exige o custo real. A viagem aparece na faixa vermelha do relatório de **Custos** até o Financeiro lançar.

**Finalizei por engano.** A direção usa **Reabrir a viagem (volta para Andamento)**, com motivo.

**A viagem foi Não aprovada.** Use **Reabrir (volta para Aberta)**, com motivo, ajuste o que a direção pediu e envie de novo.

**Quero repetir uma viagem.** Use **Duplicar a viagem**: o roteiro e os custos orçados vêm prontos; só confira a data.

**Meu navegador não abre a ficha para imprimir.** Ele bloqueou a janela. Libere pop-ups para o sistema e clique de novo.

## Onde o sistema guarda o histórico

Toda mudança de coluna, com o motivo, quem fez e quando, fica no **histórico da viagem**, e cada setor deixa uma linha ao salvar a sua parte. Os arquivos (contrato e comprovantes) ficam no armazenamento do sistema, ligados à viagem. Nada se apaga sozinho: apagar uma viagem só o botão **Apagar**, e a pergunta avisa que não dá para desfazer.

## O link da viagem

Cada viagem já gravada tem um **endereço próprio** na barra do navegador (`#/viagem/...`). Na janela da viagem, o botão de **corrente** (**Copiar o link desta viagem**), ao lado do X, copia esse endereço completo para você colar numa mensagem ou e-mail. Quem receber o link e entrar no sistema cai direto nessa viagem, **mesmo sem ter a aba Viagens** (as partes dos outros setores aparecem só para leitura, como pelo aviso). O **F5** reabre a mesma viagem, o **Voltar** do navegador fecha a janela e o **Avançar** a reabre.

> **Dica:** a **Nova viagem**, que ainda não foi gravada, não tem link: o botão só aparece depois de salvar.

> **Atenção:** se o link for de uma viagem que não existe, ou a que você não tem acesso, o sistema avisa em vermelho e volta para onde você estava. Se o banco não responder, o aviso diz que a leitura falhou, e não que a viagem não existe.

## O endereço de cada forma de ver

Quadro, Lista, Tabela, Agenda, Custos e Simulador também têm endereço na barra do navegador: `#/viagens` é o Quadro e os outros são `#/viagens/lista`, `#/viagens/tabela`, `#/viagens/agenda`, `#/viagens/custos` e `#/viagens/simulador`. Por isso o **F5** volta para a forma de ver em que você estava (antes voltava sempre ao Quadro), o **Voltar** e o **Avançar** do navegador passam de uma forma de ver para outra, e dá para mandar o link da Agenda ou dos Custos a um colega.

O filtro **Data de saída** (Todas as datas, Saída atrasada, Saem em 7 dias, Sem data) também vai para o endereço: com "Saem em 7 dias" escolhido, a barra mostra `#/viagens?saida=semana` (ou `#/viagens/lista?saida=semana`). Filtrar não é mudar de tela: o filtro não cria passo no histórico, então o **Voltar** não precisa passar por cada filtro que você experimentou. O **F5** reabre a lista já filtrada, o **Voltar** e o **Avançar** trazem o filtro de cada passo e o link colado por um colega abre do mesmo jeito. O filtro acompanha você ao trocar entre Quadro, Lista e Agenda; ao sair da tela de Viagens pelo menu e voltar, ela abre sem filtro, como sempre abriu. Um filtro que o sistema não conhece (um link digitado errado) é ignorado e a barra volta ao endereço simples.

## Baixar arquivos

Todo arquivo ou foto anexada tem o botão **Baixar** (a seta para baixo), que salva direto no computador, sem abrir em outra aba. Onde há **dois ou mais** arquivos na mesma lista aparece o **Baixar todos**, que entrega um **arquivo ZIP** com todos dentro. Clicar no nome continua abrindo o arquivo.
