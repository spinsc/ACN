# A tela PCP

## Para que serve

É onde o PCP recebe a OP do Comercial, **monta a lista de material** e **manda a OP andar**: para o Almoxarifado, para a produção ou para a embalagem.

FLUXO: Comercial lança a OP > PCP monta a lista > Almoxarifado separa o kit > PCP libera a produção

A tela tem **cinco abas**. O número de cada uma é o que **pede ação do PCP**.

| Aba | Para que serve |
|---|---|
| **Triagem** | As OPs que estão com o PCP. É a que abre primeiro. |
| **Falta e pendências** | O que o Almoxarifado apontou e o que ainda se fabrica ou compra. |
| **Reposição e Serralheria** | Pedidos de reposição de estoque e a liberação parcial da Serralheria. |
| **Envio direto** | OPs que não passam pela produção: vão para a embalagem. |
| **Demandas** | O que outros setores pediram ao PCP. |

![A aba Triagem, com uma OP aberta ao lado](img/01-tela-inicial.jpg)

## A triagem

A lista vem **por prazo**: a atrasada primeiro, a pausada pelo Comercial no fim. **Mais antigas no PCP** muda a ordem. A busca acha por OP, chassi, cliente, projeto ou **carro**; a tecla **/** leva o cursor até ela.

Os botões filtram:

| Botão | O que mostra |
|---|---|
| **Pedem ação** | Tem um botão do PCP esperando. |
| **Faltam configurar** | A lista de material ainda não foi salva. |
| **Configuradas** | Lista pronta, falta liberar o kiting. |
| **Liberadas no kiting** | O Almoxarifado está separando. |
| **Prontas para a produção** | O kit fechou: falta você liberar. |
| **O que voltou** | Tudo que voltou para o PCP olhar, com o motivo. |
| **Aguardando o Comercial** | Devolvidas ao Comercial, ainda não voltaram. |
| **Pausadas** | O Comercial pausou a venda. |
| **Envio direto** | Só as de envio. |
| **Acompanhando** | Já saíram do PCP e ainda não começaram. |

Três jeitos de ver: **Lista** (a OP aberta ao lado), **Tabela** (as colunas de sempre) e **Movimentações** (o histórico).

![A triagem em Tabela](img/04-tabela.jpg)

## Os selos na linha da OP

| Selo | O que quer dizer |
|---|---|
| **Atrasada / Vence hoje** | O prazo de entrega. |
| **No PCP há N dias úteis** | Há quanto tempo a OP está aqui (âmbar passando de 24 horas úteis, vermelho de 48). |
| **estrutura do carro** | O carro está sem estrutura ou falta resposta. |
| **estoque não cobre** | O saldo livre não dá para a lista. É aviso. |
| **terceiro sem pedido** | A OP foi marcada com serviço de terceiro e ninguém pediu. |
| **devolvida N×** | Já voltou ao PCP antes. |
| **BOM defasada** | A estrutura do carro mudou depois que a lista foi feita. |

## O menu ⋯ da OP

À vista ficam os botões principais (**Configurar** ou **Rever BOM**, **Liberar kiting**, **Liberar produção**). O resto está no **⋯**: **Ver detalhes**, **Motivo da espera**, **Nova demanda para esta OP**, **Solicitar desenvolvimento**, **Liberação parcial p/ Serralheria**, **Puxar de volta para o PCP** e **Devolver**.

![O menu ⋯ de uma OP](img/03-menu-da-op.jpg)

## Lotes

O lote aparece numa linha só. Aberto, mostra as unidades, diz se os itens são **iguais ou diferentes** e tem **Configurar (N)** e **Liberar kiting (N)** para todas de uma vez. No ⋯ do lote: devolver, motivo da espera, puxar de volta e **Resumo do lote**.

![Um lote de dez unidades](img/05-lote.jpg)
