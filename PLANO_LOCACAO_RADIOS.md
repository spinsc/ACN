# Plano — Locação de rádios

**Situação:** proposto em 26/12/2026 e aprovado no mesmo dia ("Pode começar"). **Fatia L1 construída, aplicada no banco e publicada em 26/12 com o OK do Matheus** (ensaio completo no banco real, 49 de 49, tudo desfeito); falta o uso real. **Fatia L2 (troca, conserto, perda e histórico) aplicada no banco e publicada em 26/12 com o OK do Matheus** (ensaio completo no banco real, 41 de 41, tudo desfeito); falta o uso real. **Fatia L3 (cobrança mensal nas Contas a receber) aplicada no banco e publicada em 27/12 com o OK do Matheus** (ensaio completo no banco real, 34 de 34, tudo desfeito); primeira rodada em 01/01/2027; falta o uso real. **Fatia L4 (reajuste, fim do prazo e avisos) aplicada no banco e publicada em 27/12 com o OK do Matheus** (ensaio 14 de 14, desfeito); falta o uso real. **As quatro fatias do plano estão feitas** (seção 9e).

## 1. O que é

Controlar os rádios que a empresa aluga: com quem está cada um, desde quando, por quanto, e cobrar o cliente todo mês. Hoje o sistema não tem nada disso. O cadastro começa vazio e é feito à mão, em qualquer quantidade.

## 2. Decisões do Matheus (26/12/2026)

| Assunto | Decisão |
|---|---|
| Cobrança | Todo mês vira **conta a receber**; o documento fiscal se liga depois, quando a contabilidade disser qual é |
| Quando sai | **Do mês que passou**, no começo do mês seguinte |
| Quem cadastra | **Telecom** cria o contrato e registra a saída e a volta; o **Financeiro** cuida da cobrança; valor só para quem vê valores |
| Identificação | **Rádio por número de série**; bateria, carregador e antena só por quantidade |
| Preço | Cada contrato escolhe: **por rádio ao mês** ou **valor fechado por mês** |
| Mês quebrado | **Proporcional aos dias** com o cliente; o Financeiro pode corrigir |
| Rádio no conserto, sem substituto | **Não cobra** (contrato por rádio) |
| Quebrou ou sumiu | **Troca pelo SAC**: o defeituoso vira OS, o substituto entra no contrato; o perdido fica marcado e uma pessoa decide se cobra |
| Prazo vencido | **Segue cobrando** enquanto os rádios estão com o cliente, com alerta vermelho até renovar ou encerrar |
| Reajuste | **Avisa um mês antes** do aniversário; a pessoa digita o novo valor e a data em que passa a valer |

## 3. Como funciona

1. **Cadastro dos rádios de locação:** número de série (não repete), modelo (do cadastro de itens) e situação: disponível, com cliente, no conserto, perdido ou fora de uso. A situação sai dos movimentos, ninguém digita.
2. **Contrato** (número LC-0001): empresa que aluga (ACN ou DETECH, obrigatória), cliente do cadastro, jeito do preço, valor, dia do vencimento, início, fim previsto (pode não ter) e a partir de qual mês cobrar.
3. **Saída:** escolhe os rádios disponíveis e o dia. Um rádio só está em um contrato por vez.
4. **Troca:** informa o que voltou, o dia e o substituto (se houver); abre a OS do SAC já preenchida.
5. **Perda:** marca o rádio como perdido, com o motivo. Ele para de ser cobrado. Reposição, se houver, é conta a receber lançada por uma pessoa.
6. **Volta e encerramento:** o contrato só encerra quando todo rádio voltou ou foi dado como perdido.
7. **Cobrança:** no dia 1, o sistema monta a cobrança do mês anterior de cada contrato e cria a conta a receber, com o detalhe (quais rádios, quantos dias).
8. **Reajuste e vencimento:** aviso no painel Avisos.

## 4. Regras de cobrança (viram os testes)

Contam-se os dias em que o rádio esteve com o cliente: **o dia da saída conta, o dia da volta não** (assim a troca no mesmo dia não cobra duas vezes). Valor do dia = valor do mês ÷ dias daquele mês. Arredonda uma vez, no total do contrato.

Exemplos (valores inventados, dezembro tem 31 dias):

| Caso | Conta | Cobrança |
|---|---|---|
| 10 rádios a R$ 100, o mês inteiro | 10 × 100 | R$ 1.000,00 |
| 1 rádio a R$ 100 que saiu em 16/12 | 100 × 16 ÷ 31 | R$ 51,61 |
| 3 rádios a R$ 100 que saíram em 16/12 | 300 × 16 ÷ 31 | R$ 154,84 |
| Troca em 15/12: o velho conta 14 dias, o substituto 17 | 100 × 31 ÷ 31 | R$ 100,00 |
| Rádio a R$ 100 devolvido em 20/12 | 100 × 19 ÷ 31 | R$ 61,29 |
| Valor fechado de R$ 900, contrato iniciado em 11/12 | 900 × 21 ÷ 31 | R$ 609,68 |

No valor fechado, trocar ou mudar a quantidade não muda a cobrança; só o começo e o fim do contrato são proporcionais. Reajuste que começa no meio do mês vale a partir do dia informado.

## 5. Telas

- **Telecom › Locação** (aba nova, já no visual novo): contratos, a ficha do contrato (rádios, acessórios, histórico, cobranças) e o cadastro dos rádios, com a busca por número de série ("onde está este rádio?").
- **SAC:** só a OS que nasce da troca, ligada ao contrato.
- **Financeiro › Contas a receber:** a cobrança aparece com a origem "Locação" e abre o contrato.

## 6. Permissões

- **Ver e cadastrar contratos e movimentos:** quem tem a aba Telecom, Admin e gerentes; o Financeiro vê.
- **Preço e valores:** só quem tem "Ver valores". Contrato sem preço aparece em vermelho e **não gera cobrança** (nunca cobra zero).
- **Corrigir ou cancelar uma cobrança:** o Financeiro, nas Contas a receber, como qualquer outra.

## 7. Dois CNPJ

O contrato e a cobrança têm empresa (obrigatória, sem padrão). **Os rádios não têm empresa:** a operação é uma só.

## 8. Banco

Tabelas novas: rádios, contratos, movimentos de rádio, acessórios, reajustes e cobranças; o dinheiro nas tabelas de acesso restrito. **Só funções do banco gravam.** Rotina no dia 1 para as cobranças, que não repete o mês já cobrado. As Contas a receber ganham a origem "locação": isso mexe numa regra da tabela e **pede o clique do Matheus na tela** (o pedido expira em 10 minutos).

## 9. Fatias

| Fatia | Entrega |
|---|---|
| **L1** | Cadastro de rádios, contratos, saída e volta, aba no Telecom |
| **L2** | Troca pelo SAC, perda e histórico de cada rádio |
| **L3** | Cobrança mensal nas Contas a receber |
| **L4** | Reajuste, vencimento e avisos |

Cada fatia sai com testes, o manual do Telecom (e o do Financeiro na L3) atualizado no mesmo commit, e só é publicada com o OK do Matheus.

## 9b. L1, como ficou (26/12/2026)

- **Onde:** Telecom › Locação (`LocacaoTela.tsx`, regras em `Locacao.ts`, leitura e gravação em `LocacaoDados.ts`). Banco em `supabase/sql/locacao_l1.sql` (com `_teste` e `_reverter`); **só as funções `locacao_*` gravam**.
- **Série:** compara só letras e números ("RD-1001", "rd 1001" e "RD1001" são o mesmo rádio).
- **Preço:** o jeito (por rádio ou fechado) e o valor mudam juntos, por quem vê valores, com motivo; a edição não troca o jeito de um contrato com preço. Cada preço fica num histórico visível só a quem vê valores; o histórico do contrato nunca leva valor.
- **Empresa:** filtro Todas, ACN, DETECH nos contratos.
- **Limite até a L3:** o Financeiro só chega à aba se tiver a aba Telecom.

## 9c. L2, como ficou (26/12/2026)

Decisões do Matheus na janela: a OS da troca **nasce sozinha** (o Telecom não tem a aba SAC); o consertado volta a ficar disponível **quando o Telecom confirma**; o defeito também vai ao conserto **na volta comum e da prateleira**.

- **OS que nasce sozinha:** do Laboratório, tipo "Conserto", categoria "Manutenção Corretiva" (não gera viagem), sem cobrança, "Aprovado", com a demanda de execução, na empresa do contrato (rádio na prateleira: a pessoa escolhe). Nada mudou na tela do SAC.
- **Voltou do conserto:** só com a OS "Concluído", "Entregue" ou "Cancelada"; a concluída vira "Entregue" (retirada: quem confirmou, "voltou à prateleira da locação"), sem assinatura.
- **Cancelar o envio:** só antes de o Laboratório começar (OS "Aprovado"): cancela a OS e põe o recado na demanda; depois, o SAC cancela.
- **Perda:** no contrato (o rádio para de ser cobrado no dia) ou da prateleira; **Achado** devolve o rádio; a volta por perda se desfaz como as outras.
- **Banco:** tabela `locacao_consertos`; funções `locacao_conserto_gravar` e `locacao_radio_historico`; `locacao_movimento_gravar` ganhou `troca`, `perda` e os defeitos na volta; `locacao_radio_gravar` ganhou `perder` e `achado`. Erros LR070 a LR079.

## 9d. L3, como ficou (27/12/2026)

Decisões do Matheus na janela: a cobrança nasce **sozinha no dia 1**; o preço novo vale **a partir da data informada**; o mês de contrato sem preço é cobrado **depois que o preço for informado** (os meses que faltaram).

- **Rotina:** `locacao-cobrar`, dia 1 às 6h de Brasília (`select cron.unschedule('locacao-cobrar')` desliga). Lança cada mês passado, a partir de "cobrar a partir de", ainda não cobrado; não repete (uma cobrança por contrato e mês).
- **Conta:** o dia da saída conta e o da volta não; por rádio = valor × dias-rádio ÷ dias do mês; fechado = valor do mês, proporcional no começo, no fim e depois do fim previsto (só enquanto há rádio fora); um arredondamento, no total.
- **A conta a receber:** origem "locacao", empresa do contrato, sem nota, lançada no dia da rotina, vencimento no dia do contrato (no mês em que sai; se já passou, no seguinte); o prazo do cliente não mexe nele. Entre ACN e DETECH fica marcada.
- **Mudou depois:** movimento, preço ou contrato mudados depois não alteram a conta: fica "Conferir" (no contrato, na lista e na ficha do Financeiro), com quanto daria hoje; o Financeiro corrige o valor, cancela ou diz que está certa. Conta cancelada não é cobrada de novo.
- **Telas:** Telecom › Locação mostra as cobranças do contrato, o próximo preço e o contrato no endereço; Contas a receber mostra a conta feita (preço, dias, cada rádio) e o que ficou sem preço (vermelho).
- **Banco:** `supabase/sql/locacao_l3.sql` (`_teste`): tabela `locacao_cobrancas`, coluna `vale_desde` no histórico de preços, funções `locacao_calcular`, `locacao_cobrar`, `locacao_financeiro_ler` e `locacao_cobranca_conferir`.
- **Por empresa:** a locação ficou de fora na L3; em 27/12, por decisão do Matheus, passou a entrar em linha própria, somada no faturamento, no mês alugado.

## 9e. L4, como ficou (27/12/2026)

Decisões do Matheus na janela: o aniversário conta **do início do contrato**; o fim previsto avisa **30 dias antes** (e de novo quando vence); quem recebe é a **aba Telecom**; o contrato anota o **índice** combinado, opcional.

- **Reajuste:** de um mês antes do aniversário até 15 dias depois, o contrato entra em "Pede ação" com o selo vermelho e o aviso sai no painel Avisos. Sai dos avisos quando um preço é informado com início perto do aniversário (de um mês antes a 60 dias depois); sem reajuste, informa-se o mesmo valor com o motivo. Contrato sem preço não avisa reajuste (o que aparece é "Sem preço").
- **Fim do prazo:** selo "Vence em N dias" nos 30 dias antes; aviso um mês antes e outro quando vence (até 15 dias depois). A cobrança não muda (L3: com rádio no cliente, continua).
- **Calendário:** as duas datas aparecem para quem tem a aba Telecom; o "Abrir" e o aviso levam ao contrato. O aviso nunca leva valor.
- **Banco:** `supabase/sql/locacao_l4.sql` (`_teste`, `_reverter`): coluna `indice_reajuste`, funções `locacao_reajuste_devido` e `calendario_eventos_locacao`, `locacao_contrato_gravar` e `locacao_ler` novas e um ramo a mais em `calendario_eventos_base` e `calendario_alvos` (remendo, sem refazer o que já havia).
- **Suposição a confirmar:** o aviso de reajuste para 15 dias depois do aniversário se ninguém informar o valor (os outros avisos do Calendário param assim).

## 10. Fora deste plano

Nota ou fatura da locação (falta a contabilidade), boleto e banco, baixa de estoque, venda de rádio, multa por atraso.

## 11. Suposições minhas a confirmar

1. O dia da saída conta e o da volta não.
2. O campo "cobrar a partir de" evita cobrança retroativa de contrato antigo cadastrado agora.
3. O Telecom sem "Ver valores" cria o contrato e outra pessoa põe o preço.
4. Se alguém corrigir um movimento de mês já cobrado, o sistema **não muda a cobrança sozinho**: marca "conferir" para o Financeiro.
5. A OS de troca nasce sem cobrança ao cliente; quem decide cobrar mau uso é uma pessoa.
6. O vencimento é o dia escolhido no contrato, no mês em que a cobrança sai.
7. (L2) A OS da troca é tipo "Conserto" na categoria "Manutenção Corretiva"; a OS encerrada pela volta do conserto não pede assinatura.
