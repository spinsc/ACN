# Regras e dúvidas

## O que trava cada passo

| Passo | O que impede |
|---|---|
| **Programar** | Vencimento ou valor a confirmar; título antes do início; sem conta bancária ativa da empresa; título já aprovado (tire da programação antes) |
| **Aprovar** | Título sem programação; travado; quem programou é a mesma pessoa; valor acima da sua alçada |
| **Dar baixa** | Título não aprovado; travado; sem comprovante; dia no futuro |
| **Registrar como já pago** | Título programado, travado, antes do início ou com valor a confirmar; sem conta bancária ativa da empresa; dia no futuro; sem motivo; depois de 31/01/2027 |
| **Dividir** | Título programado; título que já veio com parcela escrita na nota; soma diferente do valor |
| **Cancelar** | Título programado (tire antes); verba de viagem (mude na viagem) |
| **Registrar recebimento** | Sem escolher a conta da mesma empresa; dia no futuro; soma maior que o que falta |
| **Cancelar conta a receber** | Conta com dinheiro recebido ou antecipada (estorne antes); conta reservada num borderô |
| **Pôr conta num borderô** | Outra empresa; vencida ou sem vencimento; antecipada; em outro borderô; valor a confirmar; entre as duas empresas; antes do início |
| **Confirmar o crédito** | Conta do borderô recebida, cancelada ou já antecipada (tire antes); valor zero ou acima do total; dia no futuro |
| **Desfazer o crédito** | Conta do borderô com recebimento depois do crédito, ou que já saiu da antecipação |
| **Anotar o aceite** (órgão) | Dia no futuro ou antes da emissão da nota; depois da liquidação; desfazer com liquidação anotada |
| **Aceitar pedido de terceiro** | Sem Ver valores; sem escolher a empresa |
| **Liberar a verba** | Viagem fora do Provisionamento; verba não salva; sem a empresa que paga |
| **Fechar a fatura do cartão** | Antes do dia do fechamento; fatura já fechada; soma que não dá valor a pagar |
| **Esperar um estorno** | Sem cartão; compra no futuro; valor zero; data esperada antes da compra |
| **Ligar o estorno à fatura** | Linha que não é estorno, de outro cartão, sem valor ou já ligada a outro estorno |
| **Corrigir o valor da assinatura na fatura** | Fatura já fechada; linha que não foi gerada por uma assinatura; linha já tirada; valor que outra pessoa já corrigiu (leia de novo) |

## Quem pode o quê

| Ação | Quem |
|---|---|
| Ver as Contas a pagar | Aba Financeiro e Ver valores; o Admin |
| Ver e mexer nas Contas a receber e nos borderôs | Aba Financeiro e Ver valores; o Admin |
| Programar, dar baixa, lançar conta sem nota, contas fixas | Aba Financeiro e Ver valores |
| Aprovar e liberar a trava | Admin; ou o perfil da alçada, até o limite por título |
| Registrar o que já foi pago fora do sistema | Admin; o gerente até o limite da alçada |
| Desfazer a aprovação | Admin; o gerente até o limite da alçada |
| Estornar a baixa | Admin e o gerente da alçada |
| Mudar a alçada | Só o Admin |
| Cadastrar cartão | Aba Financeiro |
| Lançar gasto no cartão, fechar a fatura | Aba Financeiro e Ver valores |
| Esperar, ligar, corrigir e cancelar estorno; corrigir o valor da assinatura na fatura | Aba Financeiro e Ver valores |
| Informar ou corrigir como um pedido foi pago | Abas Compras e Financeiro |
| Fechar o mês dos centros | Admin e gerentes |
| Reabrir o mês | Só o Admin |

## Dúvidas comuns

**Paguei no banco e a tela continua mostrando como aprovado. Por quê?** O sistema não conversa com o banco. Dê a **baixa** com o comprovante.

**Já paguei várias contas antes de começar a usar o sistema. Preciso programar e aprovar uma por uma?** Não. Marque as que foram pagas e use **Registrar como já pago** (até 31/01/2027; é de quem aprova).

**Preciso cadastrar a conta bancária para registrar um pagamento?** Sim, sempre: na baixa e também no registro do que já foi pago. O cadastro se faz uma vez.

**Não consigo aprovar um título que eu mesmo programei.** É de propósito: quem programou não aprova. Peça a outra pessoa que aprova.

**O título aparece como "Antes do início" e não posso programar.** Ele vence antes de 01/12/2026, quando o pagamento era feito no sistema antigo. Fica na lista para consulta, fora dos totais.

**A nota chegou, mas não vejo o título.** Confira se a nota foi **guardada** (aba Notas de entrada) e se não é remessa ou cancelada. Se estiver certa, use **Conferir com as notas**.

**Guardei a nota e o título saiu com o vencimento de hoje.** A nota não trazia parcela: o título nasce **a confirmar**. Abra e confirme o vencimento (ou divida em parcelas).

**Cancelei um título por engano.** Abra o título cancelado e use **Reabrir** (só vale para o que uma pessoa cancelou).

**Lancei a baixa errada.** O Admin ou o gerente usa **Estornar a baixa**; o título volta a **A pagar**.

**Antecipei no banco e não sei quanto foi a taxa de cada conta.** Basta o total que caiu: o sistema divide o custo entre as contas do borderô pelo valor de cada uma.

**A conta de luz apareceu com "valor a confirmar".** Abra o título, clique em **Confirmar o valor** e digite o da fatura. Só então dá para programar.

**Pediram o pagamento ao prestador errado.** No quadro de terceiros, abra o cartão e use **Devolver** com o motivo (se já virou título, ele é cancelado) para pedirem de novo.

**O comprador pagou no cartão antes de ele estar cadastrado.** Cadastre o cartão em **Financeiro › Cartões** e depois use **Informar** no **Resumo** do pedido.

**A nota foi paga no cartão e o título ainda está lá.** Ela não está ligada ao pedido: abra o título e use **Está no cartão** (ou ligue a nota ao pedido em Notas de entrada).

**Vi um valor em reais como "***" ou a aba sumiu.** Falta a permissão **Ver valores**. Peça ao Admin.
