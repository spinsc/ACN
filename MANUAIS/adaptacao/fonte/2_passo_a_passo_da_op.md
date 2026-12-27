# Passo a passo: da fila à conclusão

O caminho normal de uma OP na Adaptação:

FLUXO: Aguardando início > Em produção > Liberação do Comercial

Desde 16/12/2026 não há mais Controle de Qualidade: ao concluir, a OP segue direto para a etapa seguinte. Se a Adaptação não puder tocar a OP, ela é **devolvida ao PCP**.

## Iniciar a produção

**Quando usar:** o carro chegou, o material está liberado e alguém vai começar.

**Quem faz:** quem tem a aba Adaptação.

### Passo a passo

1. Na linha da OP (ou no cartão do Quadro), clique em **Iniciar**. Abre a janela **Iniciar produção**. Quando o Almoxarifado informou os **seriais** dos equipamentos, eles aparecem no alto da janela (o botão **copiar** leva todos).
   ![A janela Iniciar produção, com o BOX ainda por escolher](img/17-iniciar-box-aberto.jpg)
2. Escolha o **Modo de execução**:
   - **Individual:** um técnico. A caixa já vem com o seu nome; troque se for outra pessoa.
     ![Início individual](img/18-iniciar-individual.jpg)
   - **Dupla:** dois técnicos (**Técnico 1** e **Técnico 2**).
     ![Início em dupla](img/19-iniciar-dupla.jpg)
   - **Equipe:** clique no cartão da equipe (o head line aparece no cartão). Se a lista estiver vazia, cadastre a equipe na aba [Equipes](#equipes).
     ![Início com uma equipe](img/20-iniciar-equipe.jpg)
3. Em **BOX em que o carro está**, abra a lista e marque o BOX. **Se o carro é grande e ocupa mais de um BOX, marque todos.** Se ele não está em nenhum BOX, escolha **BOX EXTRA**.
   - Logo abaixo, "Em uso agora" mostra quais BOX já têm outra OP.
4. Clique em **Iniciar produção**.

> **Atenção:** o **BOX é obrigatório**. Sem ele o sistema não deixa iniciar e diz "Informe em qual BOX o carro está".

**O que acontece:** a OP passa a **Em produção** e o cronômetro começa. O sistema registra no histórico da OP e no **Acompanhamento** "Produção iniciada. Responsável: …. BOX: …", e avisa quem acompanha a OP. Quem foi escolhido entra na lista da janela **Equipe** da OP.

**Vai para:** coluna **Em produção** (e, no Quadro, o cartão fica no mesmo prazo).

> **Dica:** se o BOX que você escolheu já tem outra OP, a janela mostra uma faixa vermelha ("BOX 03 já tem a OP D1051.2611. Confirme se é isso mesmo antes de salvar."). É só um aviso: o sistema deixa seguir, porque dois carros podem mesmo dividir um BOX por um tempo. O **BOX EXTRA** nunca é considerado ocupado.
> ![Aviso de BOX que já tem outra OP](img/21-iniciar-box-ocupado.jpg)

## Informar ou trocar o BOX

**Quando usar:** o carro mudou de BOX no meio do trabalho, ou a OP está com o selo âmbar **"Sem BOX informado"** (acontece com OPs iniciadas em lote e com as mais antigas).

**Quem faz:** quem tem a aba Adaptação.

1. Abra o menu **⋯** da OP e clique em **BOX do carro**.
2. Marque o(s) BOX em que o carro está **agora**.
3. Clique em **Salvar BOX**.

![A janela BOX do carro, com o histórico de por onde o carro já passou](img/22-box-do-carro.jpg)

**O que acontece:** o BOX novo aparece na linha. A janela guarda **por onde o carro já passou** (de que dia e hora até que dia e hora, e quem informou). O BOX só vale enquanto a OP está em produção: quando ela é concluída, o BOX fica livre sozinho.

## Pausar e retomar

**Quando usar:** o trabalho parou (falta peça, fim do turno, o carro foi para outro serviço).

1. Menu **⋯** da OP > **Pausar**. O sistema **não pede motivo**.
2. A linha passa a mostrar **Pausado** com o tempo acumulado.
3. Para continuar, clique em **Retomar** (o botão no lugar de Concluir).

**O que acontece:** o cronômetro conta só o **horário de expediente** (segunda a sexta, das 8h às 17h45); fora dele aparece o selo **Fora do expediente** ao lado do tempo. O tempo parado entra na conta e é **descontado** do tempo de produção.

> **Dica:** deixe um recado no **Acompanhamento** dizendo por que pausou (por exemplo, "Aguardando peça/material para continuar"). É o que o vendedor lê para falar com o cliente.

## OP pausada pelo Comercial

É diferente do **Pausar** acima: aqui quem para a OP é o **Comercial** (falta uma resposta do cliente, por exemplo), **antes** de a Adaptação iniciar o serviço. Depois de iniciado, o Comercial não consegue mais pausar.

- A OP leva o selo vermelho **PAUSADA** na fila e, aberta, uma faixa vermelha com o dia, quem pausou e a **justificativa**.
- Enquanto pausada, **não dá para iniciar** nem mudar a etapa: o sistema avisa e não grava.
- Quem está com a OP recebe o aviso nas **Menções**, na pausa e na retomada.
- Só o Comercial, os gerentes e o Admin retomam (botão **Retomar OP** na faixa). Ao retomar, os dias parados são **somados ao prazo de entrega** e a tela pergunta se somam também à **data prometida ao cliente**.

## Mudar quem trabalha na OP

Há dois caminhos, para duas necessidades.

### Editar responsável (trocar o modo)

Use quando a pessoa ou a equipe **trocou por inteiro**.

1. Menu **⋯** > **Editar responsável**.
2. Escolha o **Modo de execução** (Individual, Dupla ou Equipe) e quem é.
3. Clique em **Salvar alteração**.

![A janela Editar responsável, no modo Equipe](img/23-editar-responsavel.jpg)

O histórico da OP guarda "Responsável alterado para: …".

### Equipe da OP (responsáveis, apoios e serralheria)

Use quando **entra ou sai alguém no meio do trabalho**, sem mudar o modo. É esta janela que diz **quem recebe comissão**.

1. Menu **⋯** > **Equipe**.
2. Em cada bloco, escolha a pessoa na lista e clique em **Adicionar**. A lixeira tira.
3. Clique em **Fechar** (cada mudança já fica gravada).

![A janela Equipe da OP, com responsáveis, apoios e serralheria](img/24-equipe-da-op.jpg)

| Bloco | Quem entra | Comissão |
|---|---|---|
| **Adaptação — Responsáveis** | Quem tocou a adaptação | Pelo **percentual cadastrado no RH** de cada um |
| **Adaptação — Apoios** | Quem ajudou | **0,1% fixo** da mão de obra de adaptação da OP, além do que os responsáveis recebem |
| **Serralheria — Quem trabalhou** | Quem fez o trabalho de serralheria | Pelo percentual do RH, em cima da mão de obra de serralheria da OP |

> **Atenção:** a faixa âmbar "Esta OP tem mão de obra de serralheria lançada e ninguém apontado na serralheria. Sem isso não sai comissão" pede que você aponte quem trabalhou na serralheria. E o selo "sem percentual no RH" ao lado de um nome quer dizer que o RH ainda não cadastrou o percentual daquela pessoa: avise o RH.

## Acompanhamento: o recado da OP

**Quando usar:** sempre que há novidade que o vendedor, o PCP ou o cliente precisam saber.

**Quem faz:** qualquer pessoa da Adaptação.

1. Menu **⋯** > **Acompanhamento** (ou o balão do cartão do Quadro).
2. Clique num **recado rápido** (um clique registra e avisa) **ou** escreva no campo "Descreva o andamento, decisão ou pendência…".
3. Para chamar alguém, escreva **@** e o nome.
4. Clique em **Registrar**.

![A janela Acompanhamentos com os recados rápidos](img/25-acompanhamento.jpg)

**Os recados rápidos:** "Em execução, dentro do prazo." · "Aguardando peça/material para continuar." · "Em acabamento — entrando na reta final." · "Serralheria em execução." · "Aguardando o veículo chegar." · "Atrasado — vou detalhar o motivo em seguida."

**O que acontece:** o recado fica gravado com o seu nome, a data e o setor, e **aparece para quem acompanha a OP** na caixa de Menções. Cada registro tem **Editar** e **Apagar**.

> **Dica:** você não precisa escrever quando inicia, conclui ou mexe na serralheria: nesses casos o sistema registra o recado sozinho ("Produção iniciada…", "Produção concluída. A OP segue para a liberação do Comercial."). Escreva só o que o sistema não sabe.

## Anexos

Menu **⋯** > **Anexos** (o número mostra quantos já existem). Use **Anexar Arquivo** para subir fotos, documentos ou o que for preciso da OP. **Fechar** volta à lista.

![A janela Arquivos da OP](img/26-anexos.jpg)

## Ver detalhes da OP

Menu **⋯** > **Ver detalhes** (ou um clique no número da OP) abre a **janela da OP**, a mesma que os outros setores usam: onde está agora, as etapas por que a OP passa (com a de agora marcada), itens vendidos, anexos, atualizações do andamento, histórico de movimentações, prazos, veículo e entrega e responsáveis por setor.

![A janela da OP aberta pela Adaptação](img/27-detalhes-da-op.jpg)

No alto ficam o **Dossiê** (tudo o que está ligado à OP, com PDF), o **Copiar link** (para mandar a OP para alguém) e o menu **⋯**.

## Veículo chegou à matriz

**Quando usar:** o carro de uma OP de adaptação chegou à fábrica.

> **Dica:** antes de o carro chegar, o **Calendário** mostra, no dia previsto, **Previsão de recebimento do veículo … — OP …** para quem tem a Adaptação ou o SAC. O compromisso sai quando alguém registra a chegada.

**Quem faz:** Admin, gerentes e quem tem as abas SAC, PCP, Adaptação, CRM ou Comercial.

1. Abra a janela da OP (**Ver detalhes**).
2. No quadro **Veículo e entrega**, em **Chegada do veículo à matriz** ("Ainda não registrada"), clique em **Veículo chegou à matriz**.
3. O sistema pergunta "Registrar que o veículo da OP … chegou à matriz?" (e lembra que o PCP, a Adaptação e o vendedor serão avisados). Confirme.

![O quadro Veículo e entrega com o botão da chegada](img/28-veiculo-chegou.jpg)

**O que acontece:** o sistema grava o dia e a hora reais, registra no histórico e no andamento e **avisa o PCP, a Adaptação e o vendedor** na caixa de Menções. O quadro passa a mostrar "Chegou em dd/mm às hh:mm, registrado por …". Se a OP tem prazo em **dias depois da chegada**, a data de entrega passa a contar a partir desse dia.

> **Atenção:** o botão não aparece quando a OP é de envio de material, está cancelada ou entregue, foi excluída ou **já registrou a chegada**: só se registra uma vez. Se a pessoa não tem permissão, o quadro mostra só "Ainda não registrada".

## Viagem da OP (adaptação externa)

Nas OPs de **Adaptação externa** (o serviço é feito no local do cliente), o sistema cria a **viagem** sozinho quando o Almoxarifado fecha o kit. **A OP só chega à fila da Adaptação depois que a viagem é aprovada** (veja a faixa azul no alto da tela).

Na fila, a OP tem o botão **Viagem · \<etapa\>** (por exemplo, "Viagem · Provisionamento") e, no menu ⋯, o item **Viagem desta OP**. Os dois abrem a viagem, onde a Adaptação preenche **a equipe, o veículo da frota e o km de saída**. Quem preenche o resto é o Financeiro e o Comercial; o passo a passo completo está no **Manual das Viagens**.

## Roteiro de montagem

**Quando usar:** para ver como se monta cada item naquele carro, na ordem, e marcar o que já foi feito. Quem escreve o roteiro é a Engenharia.

**Quem faz:** quem tem a aba Adaptação.

1. Na OP, abra o menu **⋯** > **Roteiro de montagem** (ou, na **Lista**, o botão **Abrir o roteiro**, no quadro "Roteiro de montagem" do lado da OP).
2. Leia as etapas de cada item: o que fazer, o material, o tempo previsto e a foto (toque na foto para abri-la).
3. Marque a caixa de cada etapa feita. Fica guardado **quem marcou e quando**; marcou errado, desmarque.

![O roteiro de montagem de uma OP, com duas etapas marcadas](img/56-roteiro-da-op.jpg)

- Só dá para marcar com a **produção iniciada**; antes disso o roteiro serve para consulta.
- **"Sem roteiro neste carro"** lista os itens vendidos que a Engenharia ainda não escreveu. A OP segue como sempre.
- OP sem veículo do catálogo não tem roteiro.

> **Dica:** marcar **não trava nada**. Se ficar etapa sem marcar, o sistema diz quantas na hora de concluir e guarda isso no histórico da OP.

## Concluir a produção

**Quando usar:** o trabalho de adaptação terminou.

**Quem faz:** quem tem a aba Adaptação.

### Passo a passo

1. Clique em **Concluir** na linha (ou no cartão). Se a OP está pausada, use **Concluir** no menu ⋯.
2. Confirme na pergunta que aparece. Se o **roteiro de montagem** tem etapas sem marcar, ela diz quantas (não impede concluir).
3. O sistema confere as **pendências** da OP antes de deixar passar.

**Se está tudo certo:** a OP vai **direto para a etapa seguinte** e o tempo de produção fica gravado (horas úteis, sem as pausas): **Aguardando Liberação Comercial** (o caso comum), **Aguardando Embalagem** (fabricação serralheria com envio) ou o **Fiscal** (faturamento antecipado e garantia). O Acompanhamento registra "Produção concluída. A OP segue para…".

> **Atenção:** **Concluir** não volta pela Adaptação. Confira o carro antes de confirmar.

**Se há pendência aberta:** o sistema **não deixa concluir** e mostra o que falta:

![O aviso de que a OP não pode ser concluída por causa de uma pendência](img/29-concluir-com-pendencia.jpg)

> **Atenção:** uma **pendência** é uma peça de fabricação ou de compra que a OP espera (por exemplo, "Chicotes: Chicote da sirene (2 peças)"). Cada uma precisa ser **concluída no setor, recebida pelo Almoxarifado e liberada pelo PCP**. Só então a Adaptação conclui. Se a leitura das pendências falhar, o sistema também **não deixa concluir** e avisa; tente de novo em alguns instantes. Quando a compra já está "Recebido", o passo do Almoxarifado vem cumprido sozinho e só falta o PCP liberar.

> **Dica:** a **Serralheria não trava o kit**, mas continua sendo uma pendência para concluir a produção. Marque a serralheria como concluída (menu ⋯ > **Serralheria: Concluído**) antes de concluir a OP.

## Devolver ao PCP

**Quando usar:** a OP não pode ser feita agora (o carro não chegou, uma peça não instala, faltou material, a lista está errada) e precisa voltar ao PCP.

**Quem faz:** quem tem a aba Adaptação. Vale na OP que ainda **espera o início**, e na que está **em produção**.

1. Menu **⋯** > **Devolver ao PCP** (item vermelho).
2. Escolha a **Categoria**. **O carro não chegou** só aparece na OP que ainda não começou (adaptação na matriz); **Peça não instala** vale sempre.
3. Se a categoria fala de item (**Quantidade errada**, **Item faltando na lista**, **Item a mais na lista**, **Chicote** ou **Peça não instala**), a janela pergunta **Quais itens?**. É **opcional**: marque os itens da lista da OP que estavam errados; o item que **faltava** na lista, procure no cadastro. Ajuda o PCP a corrigir a estrutura do veículo, e os itens vão ao lado do motivo.
4. Escreva o **Motivo / Problema**. É o texto que o PCP lê.
5. Clique em **Confirmar devolução**.

![A janela de devolver, com a categoria e o motivo](img/30-devolver-ao-pcp.jpg)

**O que acontece:** a OP sai da fila da Adaptação e o PCP é avisado na caixa de Menções, com a categoria e o motivo; na triagem dele ela aparece com o selo **Devolvida**.

- **O carro não chegou:** a lista e o kit **continuam como estão**. A OP volta para **Kit OK - Aguardando PCP** e o PCP libera a produção quando o carro chegar.
- **Os outros motivos:** a OP volta para **Em Espera PCP**, com a lista a rever; a reserva de material é solta e o Almoxarifado refaz o kit.

## Serralheria: avançar o andamento

As OPs que passam pela serralheria mostram o selo **Serralheria · \<situação\>** embaixo do número. No menu ⋯ há itens para mudar o andamento: **Serralheria: Pendente**, **Serralheria: Em execução** e **Serralheria: Concluído** (o que já é a situação atual não aparece).

- Na venda do tipo **fabricação serralheria com envio**, ao concluir a serralheria a OP **passa para a fila da Adaptação**, "Aguardando início", **sem responsável** (quem adapta não é quem soldou; o nome anterior fica no histórico). O sistema pergunta antes de mudar.
- Quando a serralheria é só uma etapa dentro de uma adaptação, nada muda de fila.

## Várias OPs de uma vez

Marque as caixinhas das OPs (de qualquer lote, não precisam ser do mesmo). Aparece a barra **N selecionadas** na parte de baixo da tela:

![A barra de seleção em lote, com três OPs marcadas](img/31-selecao-em-lote.jpg)

| Botão | O que faz |
|---|---|
| **Atribuir técnicos/equipes** | Abre a janela para colar, de uma planilha, quem trabalha em cada OP. |
| **Concluir em lote** | Conclui todas as marcadas que estão **em produção**. Para na primeira que não puder (por exemplo, com pendência) e diz até onde foi. |
| **Iniciar produção em lote** | Inicia todas as marcadas que estão aguardando início, **sem responsável e sem BOX**. |
| **Limpar seleção** | Desmarca tudo. |

> **Atenção:** o **início em lote não pede o BOX nem o responsável**: as OPs ficam em produção com o selo **"Sem BOX informado"** e "Sem responsável". Depois, informe o responsável (pela janela abaixo) e o BOX (menu ⋯ de cada uma).

### Importar técnicos e equipes

1. Marque as OPs (ou use o **⋯ do lote** > **Importar técnicos/equipes**) e clique em **Atribuir técnicos/equipes**.
2. Copie da planilha (**Ctrl+C**) duas colunas — o **chassi (ou a placa)** e o **responsável** — e cole (**Ctrl+V**) na caixa. O responsável pode ser:
   - um técnico (individual);
   - "Técnico A + Técnico B" (dupla);
   - o nome de uma **equipe cadastrada**.
3. Confira a **Prévia**: quantas serão aplicadas e quais ficaram sem correspondência (com o motivo).
4. Clique em **Confirmar e aplicar**.

![A janela Importar Técnicos/Equipes com a prévia](img/32-importar-tecnicos.jpg)

> **Atenção:** o casamento é **sempre pelo chassi ou pela placa** que já está na OP, **nunca pela ordem das linhas**. O lote **para na primeira OP que não gravar** e diz quantas ficaram sem tentar.
