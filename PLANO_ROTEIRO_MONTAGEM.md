# Plano — Roteiro de montagem por veículo

**Situação:** proposto em 27/12/2026 ("Siga para a próxima etapa"; o roteiro era o último item grande da lista de funções do Matheus, de 03/12, que não depende de ninguém de fora). **R1 no ar desde 27/12/2026** (seção 7; SQL aplicado e publicada com o OK do Matheus); falta o uso real. **R2 no ar desde 27/12/2026** (seção 8; SQL aplicado e publicada com o OK do Matheus); falta o uso real. R3 e R4 não começaram.

## 1. Para que serve

A Engenharia escreve, uma vez, **como se monta cada item em cada carro**: etapas em ordem, com foto, material e tempo previsto. Quando uma OP chega na Adaptação, o sistema **monta o roteiro daquele carro com o que foi vendido**; a equipe segue e marca. O tempo previsto passa a existir ao lado do tempo real.

## 2. Decisões do Matheus (27/12/2026, na janela)

| # | Pergunta | Decisão |
|---|---|---|
| D1 | Como o roteiro é escrito | **Por carro e item** (a sirene na Hilux, a barra na Hilux…), como a lista de material: a OP monta o roteiro sozinha com o que foi vendido |
| D2 | A Adaptação marca as etapas? | **Marca, sem travar**: a OP conclui mesmo com etapa sem marcar, e o sistema avisa quantas ficaram. Carro sem roteiro segue como hoje |
| D3 | Tempo | **Previsto por etapa** (escrito pela Engenharia); o real continua sendo o tempo total da OP. Nada muda para quem monta |
| D4 | Quem escreve | **A Engenharia**; quem monta **sugere** ("etapa errada" ou "falta algo") e a Engenharia ajusta |

## 3. O que já existe e serve de base (medido em 27/12/2026)

- **Estrutura de instalação:** 46 dos 78 carros do catálogo têm material por item (`veiculo_item_materiais`). O roteiro usa o mesmo par **carro + item**.
- **Itens vendidos** da OP (`oples.itens_vendidos`), inclusive a marca "Sem estrutura" (essa linha não entra no roteiro) e o Conjunto Elétrico, que tem as suas próprias etapas.
- **Instrução de montagem** do Desenvolvimento (passos e tempo por produto): o roteiro pode começar copiando dela.
- **Tempo real:** a Adaptação já mede o total de cada OP (`tempo_producao_horas`; 124 OPs com carro e tempo), e há o custo da hora por departamento (RH).
- **Na Adaptação:** 136 OPs esperando ou em produção; 4 equipes, 6 pessoas com a aba.

## 4. Como funciona

**Escrever (Engenharia › Estruturas, no carro escolhido).** Cada item do carro ganha o seu roteiro: etapas na ordem (subir e descer), cada uma com o texto, **foto** (opcional, guardada no armazenamento privado), **material** (opcional, escolhido do que a estrutura daquele carro e item já pede) e **tempo previsto em minutos**. **Copiar de outro carro ou item** e "trazer da Instrução de montagem", para não escrever do zero. O carro mostra quanto falta escrever.

**Seguir (Adaptação, na OP aberta).** O roteiro aparece agrupado por item vendido, com o tempo previsto somado. A equipe marca cada etapa (fica quem marcou e quando). Ao concluir com etapas sem marcar, pergunta "N etapas sem marcar. Concluir mesmo assim?" e guarda isso no histórico. Na instalação do Telecom (rádio) a mesma peça.

**Sugerir.** Em cada etapa (e no fim do roteiro), "Etapa errada ou falta algo": escreve em uma linha; vai para a Engenharia (Menção) e aparece no editor daquele carro e item como pendente até ela resolver ou dispensar.

**Medir.** Relatório por carro: tempo previsto × tempo real, e quais carros ainda não têm roteiro.

## 5. Regras que eu vou seguir (suposições a confirmar)

1. **O roteiro que vale é o de hoje:** se a Engenharia mudar, a OP em andamento já vê o novo; o que foi marcado continua marcado; etapa apagada some da lista (o registro da marca fica guardado).
2. **Item sem roteiro naquele carro** aparece como "sem roteiro" na OP, sem travar nada.
3. **Carro sem catálogo** (OP sem `veiculo_id`): não há roteiro.
4. Marcar e sugerir: quem tem a aba Adaptação (ou Telecom, nas partes dele). Escrever: quem tem a aba Engenharia e o Admin.
5. O **custo de mão de obra previsto** (minutos × custo da hora) **não entra** no Custo por OP sem você pedir: em 25/12 você escolheu mostrar só as horas lá.

## 6. Fatias

| Fatia | Entrega |
|---|---|
| **R1** | Banco (gravação só por funções) e o editor na Engenharia: etapas com foto, material e tempo, copiar de outro carro ou item, trazer da Instrução de montagem. Manual |
| **R2** | A Adaptação e o Telecom seguem e marcam na OP; aviso ao concluir. Manual |
| **R3** | Sugestões de quem monta para a Engenharia |
| **R4** | Relatório previsto × real e carros sem roteiro |

Cada fatia: ensaio no banco desfeito, testes de regra e de tela, e só vai ao ar com o seu OK.

## 7. R1, como ficou (27/12/2026)

- **Onde:** Engenharia › Estruturas, parte nova **Roteiro de montagem**, no carro escolhido no alto. À esquerda, os itens do carro (os que têm material e os que já têm etapa), com os **sem roteiro primeiro** em vermelho, e a busca para abrir outro item. À direita, as etapas do item, com o tempo previsto somado.
- **Escrever:** Nova etapa (texto, tempo em minutos, material do item naquele carro ou outro, foto), subir e descer, editar, tirar; **Colar passos** (um por linha) e **Copiar de outro carro ou item** (as copiadas entram depois das que já existem).
- **Banco:** tabela `roteiro_etapas`, função `roteiro_gravar` (única porta), fotos no armazenamento privado. A etapa tirada fica marcada no banco, não se apaga. Cada mudança aparece no **Histórico** da estrutura.
- **Testes:** ensaio no banco 16 de 16 (desfeito), 10 regras, tela 15 de 15 com dados inventados.
- **Ficou de fora:** "trazer da Instrução de montagem" do Desenvolvimento — nenhuma demanda tem a instrução preenchida (medido em 27/12: 0 de 20). Entra quando houver o que trazer.
- **Manual:** a tela de Estruturas não tem manual; o da Adaptação e do Telecom ganham a parte deles na R2.

## 8. R2, como ficou (27/12/2026)

- **Onde:** na Adaptação e na Instalação do Telecom, menu **⋯** da OP › **Roteiro de montagem** (OP com veículo do catálogo), e o quadro "Roteiro de montagem" no detalhe da **Lista**, com a contagem.
- **O que entra:** os mesmos itens da estrutura de instalação (nome achado no cadastro, "Sem estrutura" fora, incluídos somados); na **OP mista**, cada setor vê só a sua parte. Item sem etapa naquele carro aparece em "Sem roteiro neste carro".
- **Marcar:** só com a produção iniciada; fica quem marcou e quando (o nome acompanha um renome); desmarcar também fica guardado.
- **Concluir:** a pergunta diz quantas etapas faltam (na OP ou no lote) e o histórico da OP guarda "Roteiro: X de Y etapa(s) marcada(s)". **Nada trava** (D2); se a leitura falhar, a pergunta diz que não deu para conferir.
- **Editor (achado da revisão da R1):** se outra pessoa mudar a mesma etapa enquanto alguém edita, a janela fica aberta com o texto, mostra o texto dela e o segundo salvar grava.
- **Testes:** ensaio no banco 15 de 15 (desfeito), 3 regras, tela da OP 14 de 14, tela do editor 17 de 17, Adaptação antiga 300 de 300, conclusão sem CQ 14 de 14.
- **Suposições a confirmar:** o tempo previsto não se multiplica pela quantidade do item; marcar só com a produção iniciada (não antes).
