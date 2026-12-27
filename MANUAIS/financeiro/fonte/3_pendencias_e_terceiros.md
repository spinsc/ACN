# Pendências e pagamentos de terceiros

## Pendências

A aba **Pendências** mostra o que **as viagens** esperam do Financeiro. Nada se preenche aqui: escolha a pendência na lista, veja o resumo da viagem ao lado e clique em **Abrir a viagem**, onde só a parte do Financeiro fica liberada. O botão **Tabela** mostra todas de uma vez; ali, clicar na linha já abre a viagem.

![A aba Pendências, com os três grupos](img/12-pendencias.jpg)

| Grupo | O que falta | Quando fica vermelho |
|---|---|---|
| **Verba a liberar** | A viagem está em Provisionamento e a verba ainda não foi liberada | Sai em até 2 dias, ou o dia já passou |
| **Custo real a lançar** | A viagem terminou e o custo real não foi lançado | Terminou há 7 dias ou mais |
| **Comprovantes a anexar** | A viagem terminou com custo sem comprovante | Não fica vermelho (lembrete) |

**Liberar a verba**

1. Escolha a viagem na lista e clique em **Abrir a viagem**.
2. Confira a **verba total**, escolha a **Empresa que paga a verba** (ACN ou DETECH) e salve.
3. Clique em **Liberar verba**.

**O que acontece:** a verba liberada gera um **título nas Contas a pagar** (quem recebe é a equipe; vence no dia da saída). Programar, aprovar e pagar a verba é nas Contas a pagar. Se a verba mudar depois, o título é cancelado e uma nova liberação cria outro.

> **Atenção:** corrigir um valor que já estava preenchido na viagem (verba, pedágio, hotel, custo real) pede o **motivo** e fica no histórico.

## Pagamentos de terceiros

Os pedidos de pagamento dos **serviços de fora** (película, pintura, lavagem…) chegam como **cartões** neste quadro. Aqui você só faz a **triagem**: confere, aceita ou devolve. **O pagamento em si é nas Contas a pagar.**

FLUXO: Solicitado > Em análise > Nas contas a pagar > Programado > Pago

![O quadro de pagamentos de terceiros](img/13-terceiros.jpg)

O botão **Lista** mostra os mesmos pedidos em fila, com o escolhido aberto ao lado: os dados para pagar, os arquivos, o histórico e os botões.

| Coluna | O que significa | Quem move |
|---|---|---|
| **Solicitado** | Pedido novo | Você leva para **Em análise** ou aceita |
| **Em análise** | Você está conferindo (nota, dados para pagar) | Você aceita ou devolve |
| **Nas contas a pagar** | Aceito: já virou título | O título (nas Contas a pagar) |
| **Programado** | O título tem dia marcado | Sozinho, pelo título |
| **Pago** | O título foi baixado | Sozinho, pelo título |
| **Devolvido** | Falta algo; volta a quem pediu | Quem pediu pede de novo |

**Aceitar um pedido**

1. Abra o cartão. Confira o valor, os serviços, os **dados para pagar** (há botões de copiar) e a **nota fiscal** anexada. O selo vermelho **Sem nota fiscal** avisa quando não há.
2. Clique em **Aceitar (vira título)**.
3. Escolha a **Empresa que paga** e confirme.

![A janela de aceitar o pedido](img/14-aceitar.jpg)

**O que acontece:** nasce o título nas Contas a pagar, com o vencimento do pedido (sem vencimento, ou antes de 01/12/2026, ele fica para hoje, **a confirmar**). O cartão passa sozinho a **Programado** e a **Pago** conforme o título anda, e o serviço, na tela de Serviços de terceiros, mostra **Pago**. O botão **Abrir o título** leva até ele.

**Devolver** pede o motivo. Se o pedido já tinha virado título, devolver só é possível enquanto o título está aberto e não programado, e o título é cancelado.

Os filtros **Sem nota fiscal**, **Vencidos e de hoje**, **Vencem em 7 dias** e **Cancelados** e os botões de empresa ajudam a achar. Pagos e devolvidos há mais de 30 dias saem do quadro (**Mostrar tudo** traz de volta).

> **Dica:** arquivos podem ser anexados em qualquer coluna: **Nota fiscal**, **Comprovante** ou outro.
