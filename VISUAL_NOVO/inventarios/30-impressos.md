# Inventário: etapa 30, Impressos

**Só destes papéis:** os arquivos que montam o papel (lista abaixo). **Compartilhados que ela edita:** só a função de imprimir de cada tela; nenhum botão, consulta, gravação ou permissão muda.
**Arquivo novo:** `src/VisualNovoImpresso.ts` (cores, letra e as regras comuns do papel).

Feito sobre `origin/main` cd488aab. Conferência: `ferramentas/visual_novo/impressos/gerar.mjs` monta os 58 papéis com dados inventados, rodando o código das telas, e `comparar.cjs` confere, papel por papel, antes contra depois: mesmas palavras na mesma ordem, mesmo número de folhas ou menos, nada cortado, letra e contraste.

Em todos: a janela abre no clique, a impressão que começa sozinha, o texto escapado e o aviso de janela bloqueada ficam **iguais**. Voucher, Agendamentos, os papéis do RH e "Quem tem o quê" nunca tiveram esse aviso, e continuam sem.

| papel | arquivo e função | de onde se imprime | condições no papel (todas mantidas) | destino novo |
|---|---|---|---|---|
| Lista de separação | `ListaDeSeparacao.ts` | conferência do kit e da embalagem | coluna Local e ordem do caminho só com endereço anotado; pai e filho recuado; "não tem itens" | igual |
| Lista junta de várias OPs | `ListaDaOnda.ts` | fila do Almoxarifado | Local só com endereço; as quatro notas, cada uma só quando existe | igual |
| Etiqueta da caixa | `EtiquetaDaCaixa.ts` | fila do Almoxarifado | 8 por folha; veículo só se houver; prazo ou linha para escrever | igual |
| Lista de contagem | `ListaDeContagem.ts` | Estoque | nunca leva o saldo; linhas de achados | igual |
| Ordem do solicitante | `OrdemDoSolicitante.ts` | Minhas solicitações | campos de compra ou de demanda, só os preenchidos; itens só se houver | igual |
| Recebidos do dia | `RecebidosDoDia.ts` | Logística, recebimento | contagens só acima de zero; "chegou em" só se o dia é outro; aviso de dia vazio | igual |
| Etiqueta do recebimento | `RecebimentoEtiquetas.ts` | Logística, recebimento | 8 por folha; "(confira)"; NF e dia ou linha para escrever; OC e "Pedido por" só se houver | igual |
| Conferência do recebimento | `RecebimentoImpressao.ts` | Logística, recebimento | colunas de lote só com lote; avisos de lote e de item fora da lista; comprador só se houver; pedido sem lista vira uma linha; uma folha por entrega, "folha N de M" | igual |
| Ficha da equipe | `ViagemFicha.ts` (e `ViagemOs.tsx`) | Viagens | cada parte só com dado; placa e chassi em branco para escrever | igual |
| Orçamento e simulação de viagem | `ViagemEntradas.tsx` `abrirImpressao` | Viagens | roteiro e trechos só se houver | igual |
| Contrato do prestador | `TerceirosContrato.ts` | Serviços de terceiros | faixa de MINUTA sem aprovação; valor só para quem vê; aviso de carro não lido | igual, palavra por palavra |
| Ordem de serviço em lote | `TerceirosOrdemImpressao.ts` | Ordens de pintura | idem, com a caixa de conferência por peça | igual |
| Relatório do mês | `TerceirosRelatorioImpressao.ts` | Serviços de terceiros | colunas de dinheiro só para quem vê valores | igual |
| OS do SAC | `SacImpressaoOS.ts` | SAC, Viagens | acessórios, orçamento, aprovação e retirada só se houver; modo denso; chassi em branco; assinatura no pé | igual; a situação passa a ter contorno na cor dela e letra escura (a branca não se lia no amarelo) |
| Solicitação e ordem de compra | `ComprasTab.tsx` `htmlDaSolicitacao`, `htmlDaOrdemDeCompra` | Compras | comprador só com perfil; código e valor por item só se houver; data por fornecedor; data ou comprador não lidos: nada se imprime, com aviso | igual |
| Proposta comercial | `CotacoesTab.tsx` `gerarPropostaHTML` | Cotações | desconto, fotos, catálogo e prazo só se houver; imprime sozinha só no formato PDF | igual |
| Resumo da formação | `FormacaoPrecosTab.tsx` `imprimir` | Formação de preços | multiplicador e plataforma só se houver | igual |
| PDF da formação (anexo da OP) | `FormacaoPrecosTab.tsx` `finalizar` | Formação de preços | sem custo, imposto, margem nem desconto; total por lote só com mais de um; subgrupos e plataforma só se houver | igual |
| Relatório gerencial | `HorasTarefasTab.tsx` `imprimir` | Engenharia, Horas | horas extras e motivos só se houver | igual |
| Agendamentos de manutenção | `ProducaoAgenda.tsx` `imprimirLista` | Adaptação | sem condição | igual |
| Voucher | `ProducaoVoucher.tsx` `imprimirVoucher` | Adaptação | voucher antigo e novo; logos somem se não carregam | igual |
| Autorização e comunicação | `RhImpressos.ts` | RH | terceiro ou funcionário; saída ou entrada | igual |
| Relatório de horas | `RhImpressos.ts` | RH | selos só acima de zero; destaques só se houver | igual |
| Técnicos, uniformes e personalizado | `RhComissoes.tsx`, `RhRelatorios.tsx`, `RelatorioPersonalizadoRH.tsx` | RH | grupos, avisos e sem responsável, como antes | igual |
| Comissões (PDF) | `ComissaoDocumento.ts` | RH, Relatórios | avisos e atenções só se houver | igual |
| Relatório da garantia (PDF) | `GarantiaRelatorioPdf.ts` | SAC, Garantia | dias acima do prazo em destaque | igual; o destaque passa de âmbar a vermelho, a cor de alerta do sistema |
| Dossiê da OP e do lote (PDF) | `OpDossie.tsx`, `OpDossieLote.tsx` | janela da OP | aviso do que não foi lido em vermelho; valor só para quem vê; no lote, histórico opcional e fluxo misto | igual; os títulos ficam de uma cor só (pendências segue em âmbar) |
| Resumo do lote | `AcnTabShared.tsx` `imprimir` | janela do lote | valor só para quem vê | igual |
| Demanda do setor | `SetorDemandaTab.tsx` `imprimirDemanda` | Serralheria, Chicotes, Laboratório, Compras | cada linha só com dado; "não foi possível ler agora" | igual; a situação em contorno e letra escura |
| Quem tem o quê | `MatrizDePermissoes.tsx` `imprimir` | Admin | A3 deitada; ✓ e ○; "(inativo)"; as colunas do filtro da tela | igual |
| Comprovante da movimentação (PDF) | `LogisticaTab.tsx` `gerarPDF` | Logística, histórico | seriais e fotos só se houver | igual; o tipo segue escrito, e a barra deixa de mudar de cor por tipo |
| Vistoria (PDF) | `VistoriasPatio.tsx` `gerarPDF` | Vistorias | retorno, assinaturas e fotos só se houver | igual |

**Mudou além da cor e da letra** (nenhum texto nem condição): os títulos dos papéis do RH ficam à esquerda, como nos outros; em "Recebidos do dia" e na ordem do solicitante a letra da tabela era de 16 px por falta de `DOCTYPE` e passa a 12; a frase da lista de separação vazia ocupa a largura toda (o `colspan` saía como texto); e o aviso "não foi possível ler" dos dossiês quebra dentro da margem (perdia palavras).

**Já estavam no visual novo, e não mudam aqui:** o papel das telas que se imprimem inteiras (`BotaoImprimir`, Relatórios, etapa 24) e o das páginas dos manuais (etapa 26).
