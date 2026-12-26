# Agenda, custos e frota

## A Agenda

**Quando usar:** antes de escolher o carro e a equipe de uma viagem nova, ou para ver quem está onde nas próximas semanas.

**Quem usa:** quem tem a aba Viagens.

![A Agenda: 14 dias, por veículo e por pessoa](img/25-agenda.jpg)

No alto da tela, clique em **Agenda**. Ela mostra **14 dias** (começando numa segunda-feira) em dois blocos:

- **Por veículo:** uma linha para cada veículo ativo da frota, mais a linha **"Sem veículo definido"**.
- **Por pessoa:** uma linha para cada pessoa que aparece na equipe de alguma viagem.

Cada viagem é uma **barra** nos dias que ocupa. A cor da barra mostra a coluna em que a viagem está, e a legenda no alto diz o nome de cada cor (por exemplo, verde para Andamento). Clicar numa barra **abre a viagem**.

O veículo reservado para **uso interno** (fora de viagem) aparece como uma barra **cinza hachurada** na linha do carro, com o motivo ("Uso interno · Buscar material"). Clicar nela abre a reserva. O botão **Reservar veículo**, ao lado dos botões de semana, cria uma reserva nova (veja "Reservar o veículo para uso interno", no passo a passo).

- **Entram** as viagens de Aberta até Andamento, com data de saída. Finalizada e Não aprovada ficam de fora.
- Os dias de **fim de semana** têm fundo cinza e o dia de **hoje** vem sublinhado, com a coluna azulada.
- **Conflito:** duas barras da mesma linha que se sobrepõem ficam **uma embaixo da outra**, a linha ganha a palavra **conflito** em vermelho e uma faixa vermelha no alto lista quem aparece em duas viagens (ou numa viagem e num uso interno) ao mesmo tempo.
- A linha **"Sem veículo definido"** reúne as viagens que ainda não têm carro da frota. Ela nunca marca conflito (não se sabe de qual carro se trata).
- Os botões **Semana anterior**, **Esta semana** e **Próxima semana** mudam o período.

> **Dica:** o período de uma viagem é a data de saída mais os dias do roteiro. Uma viagem em Andamento continua aparecendo até ser finalizada, mesmo que passe do previsto.

## O relatório de Custos

**Quando usar:** conferir o que as viagens custaram contra o orçado.

**Quem usa:** quem tem a aba Viagens (o Financeiro lança os números que alimentam o relatório).

![O relatório de Custos](img/26-custos.jpg)

No alto da tela, clique em **Custos**. Escolha o período: **Este ano**, **Últimos 90 dias** ou **Tudo** (pela data de saída da viagem). **Só entram** viagens com o custo real lançado.

- **Faixa vermelha:** viagens **finalizadas sem custo real lançado**. É prestação de contas que ainda falta; clicar no nome abre a viagem.
- **Os cinco números do alto:** viagens com custo lançado, o orçado, o gasto de fato, a diferença e o km rodado.
- **Viagens que passaram do orçado:** com a diferença em reais e em porcentagem.
- **Por mês** e **por veículo:** quantas viagens, o orçado, o gasto, o km rodado e o custo por km.

> **Dica:** o desgaste do veículo não entra na comparação: ele é custo calculado, não sai dinheiro.

## O Simulador de orçamento

**Quando usar:** o cliente pediu um preço e você ainda não quer abrir uma viagem. O Simulador faz a mesma conta do orçamento da viagem (combustível, desgaste, hospedagem, alimentação, pedágios, margem e km rodado), **sem criar viagem nenhuma**.

**Quem usa:** quem tem a aba Viagens **e** quem faz orçamento no Comercial, no CRM e nas Licitações, mesmo sem ter a aba Viagens. Para essas pessoas o item **Viagens** do menu abre a tela só com o Simulador (sem quadro, lista, agenda, custos, frota nem viagens de ninguém).

![O Simulador vazio: o orçamento diz o que falta](img/36-simulador-vazio.jpg)

No alto da tela, clique em **Simulador**. À esquerda ficam os dados; à direita, o **Orçamento simulado**, que se recalcula a cada letra digitada e acompanha a tela quando você rola.

### Passo a passo

1. Em **Dados da simulação**, dê um **título** (opcional), a **data de saída** (opcional), o **horário de saída**, as **pessoas** e, se quiser, o **veículo** (só para constar no texto: a frota não guarda o consumo do carro).
2. Em **Roteiro**, escolha o **ponto de saída** e as **paradas** (uma a uma, ou **Colar vários endereços**), diga os **dias no local** de cada uma e marque **Ida e volta** e **Achar a melhor ordem das paradas** se for o caso. Os dias contam o da chegada como o dia 1, como na viagem.
3. Clique em **Calcular rota**. Aparecem os trechos, o km e o tempo de direção.
4. Em **Custos**, preencha o **consumo**, o **preço do combustível**, o **desgaste por km**, a **diária e os quartos**, a **alimentação por pessoa por dia**, a **margem** e, se houver, os **pedágios** e outros custos (**Adicionar linha**). As **Noites de hotel** em branco são automáticas (dias − 1).
5. Leia o **Orçamento simulado** à direita: percurso, cada custo, o **Custo total**, a **Margem**, o **Valor do orçamento** e o **Km rodado**.

![O Simulador preenchido: roteiro, rota calculada e custos](img/37-simulador-preenchido.jpg)

![O Orçamento simulado, com os botões](img/38-simulador-orcamento.jpg)

### O que cada botão faz

| Botão | O que faz |
|---|---|
| **Copiar texto** | Copia o orçamento escrito ("SIMULAÇÃO DE ORÇAMENTO DE VIAGEM…"), com o veículo e o aviso de que os valores são estimados, para colar numa mensagem ou num e-mail |
| **Imprimir** | Abre a folha do orçamento com o roteiro dia a dia e os trechos |
| **Limpar simulação** | Zera a saída, as paradas, o título e as linhas de pedágio e de outros custos (pergunta antes). Os valores de partida (combustível, consumo, diária…) ficam |
| **Criar a viagem a partir desta simulação** | Abre a **Nova viagem** já com o título, a data, as pessoas, o roteiro, a rota calculada e os custos. **Nada é gravado até você salvar a viagem.** O botão só aparece para quem pode criar viagens |

### O que o Simulador guarda

- **Nenhuma simulação é guardada no sistema.** Ao sair da tela ou apertar F5, ela some. Para aproveitar o trabalho, copie o texto, imprima ou crie a viagem.
- **Os últimos valores digitados** (consumo, combustível, desgaste, direção por dia, diária, quartos, alimentação, valor do km rodado e margem) ficam lembrados **só neste computador**, para a próxima simulação já partir deles. Pedágios, outros custos, noites e o roteiro não são lembrados.

> **Atenção:** se você mudar a saída, as paradas, a ordem ou "ida e volta" depois de calcular a rota, aparece uma faixa vermelha: o km, o tempo e os custos são os da rota antiga. Clique em **Calcular rota** de novo.

> **Dica:** sem a rota calculada o orçamento não tem km, combustível, noites nem alimentação; uma faixa amarela diz o que falta. Os custos lançados à mão (pedágios e outros) já entram no total.

## A Frota

**Quando usar:** cadastrar um veículo novo, desativar um que saiu de uso ou ver o histórico de km e as manutenções.

**Quem faz:** quem tem a aba Viagens.

![A janela Frota de viagens](img/27-frota.jpg)

O botão **Frota**, no alto da tela, abre o cadastro dos veículos de viagem.

### Cadastrar um veículo

1. Em **Novo veículo**, preencha **Nome\*** (por exemplo, "Strada branca"), **Modelo**, **Placa\*** (formato ABC-1234 ou ABC-1D23) e o **Km atual**.
2. Deixe **Em uso** marcado (um veículo desativado deixa de aparecer na escolha das viagens, **sem apagar o histórico**).
3. Clique em **Cadastrar veículo**. Duas placas iguais não entram.

Na lista **Veículos**, cada linha mostra o nome, o modelo, a placa, o km atual, se está **Em uso** ou **Inativo** e o aviso de revisão. O ícone de relógio abre o histórico e o lápis edita o cadastro.

> **Dica:** o **km atual** se atualiza sozinho quando uma viagem com aquele veículo é finalizada (pelo km de volta, só se for maior).

### Histórico e manutenção do veículo

![Histórico de km e manutenções de um veículo](img/28-historico-e-manutencao.jpg)

O ícone de relógio ao lado do veículo abre:

- **Km rodado em viagens:** as viagens finalizadas daquele veículo, com km de saída, km de volta, o rodado e o total.
- **Manutenções:** data, tipo, o que foi feito, km do painel, custo e a **próxima revisão**.

### Registrar manutenção

1. No histórico, em **Registrar manutenção**, preencha a **Data\***, o **Tipo\*** (revisão, óleo, pneus, freios, elétrica, funilaria, outro), o **km do painel**, o **custo** e o **que foi feito**.
2. Se quiser o aviso de revisão, preencha a **próxima revisão** por km, por data ou pelos dois.
3. Clique em **Registrar manutenção**.

A data **não pode ser no futuro**; para agendar uma revisão, use a próxima revisão. O **×** ao lado de uma manutenção serve para registro lançado por engano.

### Aviso de revisão

Na lista da frota o veículo ganha um selo quando a revisão está perto ou vencida:

- **Revisão vencida** (vermelho): o km atual passou do km combinado, ou a data passou.
- **Revisão perto** (amarelo): faltam 1.000 km ou menos, ou 15 dias ou menos.

O mesmo aviso aparece, em faixa, no histórico do veículo.

> **Atenção:** o aviso vale pela **última manutenção que definiu uma próxima revisão**. Veículo sem revisão marcada ("Sem revisão marcada") não dá alerta.
