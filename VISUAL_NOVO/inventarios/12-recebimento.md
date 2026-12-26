# Inventário: etapa 12, Logística — Recebimento, Histórico e Relatório (segunda fatia)

**Só desta tela:** `LogisticaTab.tsx`, `RecebimentoFilaTela.tsx`, `RecebimentoItensTela.tsx`, `RecebimentoEstoqueTela.tsx`, `RecebidosDoDiaTela.tsx`, `RetornosDePatio.tsx`, `ChegadaDeItens.tsx`, `recebimento.css`.
**Compartilhados que ela usa:** `ComprasConferenciaTela.tsx` (as notas do recebimento), `DemandaItens.tsx` (a busca no cadastro).
**Telas em que aparece:** Logística; a janela Receber Pedido também no Compras (arrastar para Recebido).

Feito sobre `origin/main` 552d8f4f, em 25/12/2026.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| fila de recebimento em tabela | Lista com a entrega ao lado, ou Tabela com as mesmas oito colunas; os mesmos botões e o mesmo menu nas duas |
| Recebidos do dia e saídas do pátio embaixo da fila | visões próprias, com a contagem no botão; na Tabela continuam embaixo |
| janela Receber Pedido, Ver pedido e Chegada de itens | janelas do visual novo, com os mesmos campos; o botão principal vem primeiro, preso no pé |
| Novo registro como formulário no alto da página | janela com os mesmos campos; não fecha com clique fora |
| Histórico em tabela, título "Historico de Manifestos (N)" | Lista com o registro ao lado, ou a Tabela de onze colunas; o número está no filtro Todos |
| título "Logistica — Controle de Envio e Recebimento de Mercadorias" | saiu: a tela já diz o nome em cima |
| texto fixo "Demandas Recebidas — Logistica" | continua onde a página rola (Tabela, Recebidos, Pátio, Relatório); na Lista não aparece (não aciona nada) |
| totais do Relatório em cartões grandes | os mesmos cinco números, menores |

## src/LogisticaTab.tsx (184)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `O recebimento foi registrado, mas não foi possível avisar o PCP de que a pendência da OP está pronta para li… | LogisticaTab.tsx:68 | se r.erro | LogisticaTab.tsx:74 |
| mensagem | `O PCP foi avisado, mas a linha não entrou no andamento da OP (${r.semHistorico}).` | LogisticaTab.tsx:69 | se r.semHistorico | LogisticaTab.tsx:74 |
| mensagem | `O recebimento foi registrado, mas não foi possível avisar o PCP de que a pendência da OP está pronta para li… | LogisticaTab.tsx:71 | sempre | LogisticaTab.tsx:73 |
| aviso ou selo | <Selo familia={FAMILIA_TIPO[tipo!] \|\| 'neutro'} ponto={false}> | LogisticaTab.tsx:105 | sempre | LogisticaTab.tsx:1050 |
| campo | input {de} | LogisticaTab.tsx:154 | sempre | LogisticaTab.tsx:137 |
| campo | input {ate} | LogisticaTab.tsx:158 | sempre | LogisticaTab.tsx:141 |
| campo | select {tipo} | LogisticaTab.tsx:162 | sempre | LogisticaTab.tsx:145 |
| botão ou clique | Botao: Filtrar [onClick={buscar}] | LogisticaTab.tsx:167 | sempre | LogisticaTab.tsx:150 |
| coluna | Mercadoria | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) | LogisticaTab.tsx:193 |
| coluna | Recebimentos | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) | LogisticaTab.tsx:169 |
| coluna | Qtd. Recebida | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) | LogisticaTab.tsx:169 |
| coluna | Envios | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) | LogisticaTab.tsx:169 |
| coluna | Qtd. Enviada | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) | LogisticaTab.tsx:169 |
| coluna | Transferências | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) | LogisticaTab.tsx:169 |
| coluna | Data | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) | LogisticaTab.tsx:193 |
| coluna | Tipo | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) | LogisticaTab.tsx:193 |
| coluna | Remetente | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) | LogisticaTab.tsx:193 |
| coluna | Destinatário | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) | LogisticaTab.tsx:193 |
| coluna | Mercadoria | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) | LogisticaTab.tsx:193 |
| coluna | Qtd | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) | LogisticaTab.tsx:193 |
| aviso ou selo | <SeloTipo tipo={m.tipo} /> | LogisticaTab.tsx:222 | NÃO (carregando) E NÃO (dados.length === 0) | LogisticaTab.tsx:198 |
| mensagem | 'Não foi possível ler o item escolhido: ' + lido.erro | LogisticaTab.tsx:377 | se escolha.itemId && !estoque.itens.has(escolha.itemId) E se lido.erro | LogisticaTab.tsx:354 |
| mensagem | 'Nenhuma foto foi enviada:\n\n' + r.falhas.join('\n') + '\n\nNa divergência por avaria a foto é obrigatória. … | LogisticaTab.tsx:421 | se r.falhas.length E se avaria && !r.valores.length | LogisticaTab.tsx:398 |
| pergunta | 'Estas fotos NÃO foram enviadas:\n\n' + r.falhas.join('\n') + '\n\nSalvar o recebimento mesmo assim, sem elas… | LogisticaTab.tsx:422 | se r.falhas.length | LogisticaTab.tsx:399 |
| mensagem | 'Não foi possível conferir a entrega antes de gravar (' + (fresco.erro \|\| ltFresco.erro) + '). Nada foi sal… | LogisticaTab.tsx:447 | se fresco.erro \|\| ltFresco.erro | LogisticaTab.tsx:424 |
| mensagem | `O recebimento de ${nomeDoFornecedor} já foi registrado por outra pessoa. Atualize a tela. Nada foi salvo.` | LogisticaTab.tsx:450 | se varias && !alvo | LogisticaTab.tsx:427 |
| mensagem | 'Outro lote desta entrega foi registrado enquanto a janela estava aberta. Nada foi salvo: feche a janela e ab… | LogisticaTab.tsx:452 | se idsAgora !== lotesDela.map((l) => l.id).sort().join(',') | LogisticaTab.tsx:429 |
| mensagem | erroDoLote | LogisticaTab.tsx:458 | se erroDoLote | LogisticaTab.tsx:446 |
| mensagem | 'O lote NÃO foi registrado: ' + (g.erro \|\| 'sem resposta do banco') + '. Nada foi salvo.' | LogisticaTab.tsx:472 | se g.erro \|\| !g.lote | LogisticaTab.tsx:449 |
| mensagem | avisos.join('\n\n') | LogisticaTab.tsx:507 | se avisos.length | LogisticaTab.tsx:485 |
| mensagem | `Lote parcial de ${nomeDoFornecedor} registrado (${rotuloDaNf(nf)}). A linha continua na fila com o que falta… | LogisticaTab.tsx:508 | sempre | LogisticaTab.tsx:485 |
| mensagem | erroNf | LogisticaTab.tsx:513 | se erroNf | LogisticaTab.tsx:491 |
| mensagem | 'Não foi possível ler o fornecedor de cada entrega (' + erroEntregas + '). Feche a janela e tente de novo.' | LogisticaTab.tsx:514 | se erroEntregas | LogisticaTab.tsx:491 |
| mensagem | 'Escolha o fornecedor que está sendo recebido.' | LogisticaTab.tsx:515 | se varias && !escolhida | LogisticaTab.tsx:492 |
| mensagem | 'Não foi possível ler os lotes que já chegaram desta entrega (' + erroLotes + '). Sem eles o recebimento soma… | LogisticaTab.tsx:516 | se erroLotes | LogisticaTab.tsx:493 |
| mensagem | erroF | LogisticaTab.tsx:517 | se erroF | LogisticaTab.tsx:494 |
| mensagem | 'Divergência por avaria ou item trocado: anexe pelo menos uma foto do que chegou.' | LogisticaTab.tsx:518 | se avaria && !fotos.length | LogisticaTab.tsx:495 |
| mensagem | erroE | LogisticaTab.tsx:519 | se erroE | LogisticaTab.tsx:496 |
| mensagem | falta | LogisticaTab.tsx:521 | se usaItens E se falta | LogisticaTab.tsx:500 |
| mensagem | 'Descreva a divergência.' | LogisticaTab.tsx:523 | se !form.confere && !temDiferenca && !form.observacoes.trim() | LogisticaTab.tsx:500 |
| pergunta | `A quantidade não bate com o comprado:\n${conf.diferentes.map(fraseDaLinhaComLotes).join('\n')}\n\nConfirmar … | LogisticaTab.tsx:526 | se form.confere && temDiferenca | LogisticaTab.tsx:503 |
| mensagem | 'Erro ao registrar manifesto: ' + errManifesto.message | LogisticaTab.tsx:565 | se errManifesto | LogisticaTab.tsx:542 |
| mensagem | `O comprovante (manifesto) foi salvo, mas o recebimento de ${nomeDoFornecedor} NÃO foi registrado no pedido: … | LogisticaTab.tsx:571 | se res.erro | LogisticaTab.tsx:548 |
| mensagem | 'Recebimento registrado, mas houve erro ao atualizar o pedido de compra: ' + atualizado.erro + (doEstoque ? '… | LogisticaTab.tsx:577 | se atualizado.erro | LogisticaTab.tsx:554 |
| mensagem | 'O recebimento foi registrado, mas os lotes parciais desta entrega não foram encerrados (' + erroEnc + '). Av… | LogisticaTab.tsx:581 | se form.confere && lotesDela.length E se erroEnc | LogisticaTab.tsx:558 |
| mensagem | 'O recebimento foi registrado, mas NÃO entrou no histórico da requisição no Compras (falha ao gravar o histór… | LogisticaTab.tsx:592 | se !noHistorico | LogisticaTab.tsx:569 |
| mensagem | doEstoque | LogisticaTab.tsx:634 | se doEstoque | LogisticaTab.tsx:611 |
| mensagem | avisoDaNota | LogisticaTab.tsx:636 | se avisoDaNota | LogisticaTab.tsx:613 |
| botão ou clique | div: Receber Pedido — — ` · ${escolhida.fornecedor}` — · Fornecedor: — · item itens · Qtd pedida: — · comprad… | LogisticaTab.tsx:643 | sempre | LogisticaTab.tsx:632 |
| aviso ou selo | <FaixaDaSequencia posicao={sequencia.posicao} total={sequencia.total} feitos={sequencia.feitos} /> | LogisticaTab.tsx:654 | sequencia | LogisticaTab.tsx:640 |
| aviso ou selo | Não foi possível ler o fornecedor de cada entrega ( ). Sem isso o recebimento não pode ser gravado: feche a j… | LogisticaTab.tsx:656 | erroEntregas | LogisticaTab.tsx:640 |
| aviso ou selo | Não foi possível ler os lotes que já chegaram desta entrega ( ). Sem eles o recebimento pediria de novo o que… | LogisticaTab.tsx:659 | erroLotes | LogisticaTab.tsx:645 |
| campo | select {escolhida ? chaveDaEntrega(escolhida) : ''} | LogisticaTab.tsx:666 | varias && abertas.length > 1 && !entregaInicial | LogisticaTab.tsx:652 |
| aviso ou selo | Reposição de estoque — . A quantidade que chegou entra no saldo do item quando o recebimento é conferido. Se … | LogisticaTab.tsx:686 | pedido.vinculo_tipo === 'estoque' | LogisticaTab.tsx:671 |
| botão ou clique | NotasDoRecebimento: [onEscolher={n => { setNotaEscolhida(n); if (n?.numero != null) { setSe…] | LogisticaTab.tsx:694 | carregou && pedido.status_compra === 'Comprado' && podeConferirNotasDoPedido(currentUser) && (!varias \|\| escolhida) | LogisticaTab.tsx:681 |
| campo | input {semNf ? SEM_NF : 'Ex: 004821'} | LogisticaTab.tsx:700 | disabled={semNf} | LogisticaTab.tsx:684 |
| campo | input | LogisticaTab.tsx:703 | sempre | LogisticaTab.tsx:687 |
| campo | input {form.data_recebimento_real} | LogisticaTab.tsx:709 | sempre | LogisticaTab.tsx:693 |
| botão ou clique | EntradaNoEstoque: [onEscolher={escolherNoEstoque}] | LogisticaTab.tsx:721 | sempre | LogisticaTab.tsx:706 |
| campo | input {form.quantidade_recebida} | LogisticaTab.tsx:726 | !usaItens | LogisticaTab.tsx:710 |
| campo | input {form.volume} | LogisticaTab.tsx:732 | sempre | LogisticaTab.tsx:716 |
| aviso ou selo | Não foi possível saber quais itens têm número de série ( ): use o campo "Números de Série" abaixo, que vale p… | LogisticaTab.tsx:736 | erroSerial | LogisticaTab.tsx:720 |
| campo | input "Ex: SN12345, SN12346..." | LogisticaTab.tsx:739 | sempre | LogisticaTab.tsx:723 |
| campo | CampoFotosDoRecebimento | LogisticaTab.tsx:743 | sempre | LogisticaTab.tsx:729 |
| aba ou filtro | Chips {[ { id: 'confere', rotulo: 'Confere com o pedido', icone: mdiCheck }, { id: 'parcial', rotulo: 'Chegou… | LogisticaTab.tsx:745 | sempre | LogisticaTab.tsx:729 |
| aviso ou selo | A quantidade não bate com o comprado em item itens : . Com "Confere", a entrega fecha assim mesmo (a janela p… | LogisticaTab.tsx:753 | form.confere && temDiferenca | LogisticaTab.tsx:737 |
| aviso ou selo | <Faixa tom="erro"> | LogisticaTab.tsx:757 | parcial E erroDoLote | LogisticaTab.tsx:743 |
| campo | textarea "Observações do lote (opcional)" | LogisticaTab.tsx:758 | parcial | LogisticaTab.tsx:742 |
| aviso ou selo | O que chegou entra agora como um lote: no estoque (reposição), no comprovante e no histórico, sem pendência d… | LogisticaTab.tsx:760 | parcial | LogisticaTab.tsx:744 |
| aviso ou selo | O que não bateu: Se o resto ainda vem, escolha "Chegou parte, o resto vem depois" em vez da divergência. | LogisticaTab.tsx:765 | !form.confere && !parcial E temDiferenca | LogisticaTab.tsx:749 |
| campo | textarea {temDiferenca ? 'Mais alguma coisa? (opcional: avaria, item trocado...)' : 'Descreva a divergência (… | LogisticaTab.tsx:766 | !form.confere && !parcial | LogisticaTab.tsx:752 |
| aviso ou selo | Com divergência, a entrega deste fornecedor fica aberta, o pedido continua "Comprado" e uma pendência é abert… | LogisticaTab.tsx:769 | !form.confere && !parcial | LogisticaTab.tsx:753 |
| botão ou clique | Botao: Salvando... Registrar lote parcial Confirmar Recebimento Registrar Divergência [onClick={confirmarRece… | LogisticaTab.tsx:778 | disabled={salvando \|\| !carregou \|\| !!erroEntregas \|\| !!erroLotes \|\| (varias && !escolhida)} | LogisticaTab.tsx:635 |
| botão ou clique | Botao: Cancelar [onClick={() => onClose()}] | LogisticaTab.tsx:782 | disabled={salvando} | LogisticaTab.tsx:635 |
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', aba: 'recebimento', chave: 'fila', padrao: 'todas', validar: filtroD… | LogisticaTab.tsx:809 | sempre | LogisticaTab.tsx:787 |
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', aba: 'recebimento', chave: 'ordem', padrao: 'previsao', validar: ord… | LogisticaTab.tsx:810 | sempre | LogisticaTab.tsx:787 |
| atualização periódica | intervaloVisivel(() => { fetchAll(true); }, 60000) | LogisticaTab.tsx:869 | sempre | LogisticaTab.tsx:855 |
| impressão ou planilha | imprimirListasDeConferencia | LogisticaTab.tsx:969 | sempre | LogisticaTab.tsx:955 |
| mensagem | 'O navegador bloqueou a janela de impressão. Permita janelas deste site e tente de novo.' | LogisticaTab.tsx:969 | se !imprimirListasDeConferencia(folhas) | LogisticaTab.tsx:955 |
| impressão ou planilha | imprimirEtiquetas | LogisticaTab.tsx:978 | sempre | LogisticaTab.tsx:957 |
| mensagem | 'O navegador bloqueou a janela de impressão. Permita janelas deste site e tente de novo.' | LogisticaTab.tsx:978 | se !imprimirEtiquetas(etiquetas) | LogisticaTab.tsx:955 |
| mensagem | `Sequência concluída: ${feitos.length} pedidos recebidos ${ehSemNf(nf) ? 'sem número de NF' : `com a NF ${nf}… | LogisticaTab.tsx:997 | sempre | LogisticaTab.tsx:983 |
| mensagem | `Sequência interrompida: ${s.feitos.length} de ${s.fila.length} recebidos (${s.feitos.join(', ')}). Os outros… | LogisticaTab.tsx:1002 | se s && s.feitos.length | LogisticaTab.tsx:988 |
| aviso ou selo | Não foi possível atualizar ler a fila ( ). ` A lista abaixo é a das ${atualizadaEm}.` | LogisticaTab.tsx:1013 | erroPedidos | LogisticaTab.tsx:1077 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | LogisticaTab.tsx:1013 | erroPedidos | LogisticaTab.tsx:1077 |
| aviso ou selo | Não foi possível ler o fornecedor de cada entrega ( ). Sem isso o recebimento fica desligado, para não gravar… | LogisticaTab.tsx:1018 | erroEntregas | LogisticaTab.tsx:1077 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | LogisticaTab.tsx:1018 | erroEntregas | LogisticaTab.tsx:1077 |
| aviso ou selo | Não foi possível ler os lotes parciais que já chegaram ( ). As linhas aparecem como se nada tivesse chegado; … | LogisticaTab.tsx:1023 | erroLotes | LogisticaTab.tsx:1077 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | LogisticaTab.tsx:1023 | erroLotes | LogisticaTab.tsx:1077 |
| aviso ou selo | Não foi possível ler as OPs dos pedidos ( ): "Levar para" das compras de OP diz "Quem separa a OP — confira". | LogisticaTab.tsx:1027 | setoresOps.erro | LogisticaTab.tsx:1091 |
| impressão ou planilha | imprimir | LogisticaTab.tsx:1030 | !loading && pedidos.length > 0 | LogisticaTab.tsx:1003 |
| aviso ou selo | <FaixaDaChave chave={chaveLida} lendo={doCnpj.lendo} erro={doCnpj.erro} achadas={porChave?.length \|\| 0} onR… | LogisticaTab.tsx:1037 | chaveLida && doCnpj | LogisticaTab.tsx:1107 |
| aviso ou selo | Isto parece a chave da DANFE, mas ela não confere (são 44 números, e o último confere os outros). Leia o códi… | LogisticaTab.tsx:1044 | chaveErrada | LogisticaTab.tsx:1061 |
| coluna | Mesma NF | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:1136 |
| coluna | Pedido / OC | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:1136 |
| coluna | O que deve chegar | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:1136 |
| coluna | Fornecedor | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:1136 |
| coluna | Qtd | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:1136 |
| coluna | Valor | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E verValores | LogisticaTab.tsx:1136 |
| coluna | Previsão | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:1136 |
| coluna | Ação | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:1136 |
| campo | input {`Marcar ${p.numero_pedido \|\| 'o pedido'} de ${dados.fornecedor \|\| 'fornecedor sem nome'} para rece… | LogisticaTab.tsx:1063 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:1146 |
| aviso ou selo | confira | LogisticaTab.tsx:1068 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E !destino.certo | LogisticaTab.tsx:1041 |
| aviso ou selo | Parcial: | LogisticaTab.tsx:1072 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E lotesDela.length > 0 | LogisticaTab.tsx:1050 |
| aviso ou selo | Itens fora da lista do pedido | LogisticaTab.tsx:1075 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E lista.perdidas.length > 0 | LogisticaTab.tsx:1050 |
| aviso ou selo | Engenharia espera item desta compra | LogisticaTab.tsx:1075 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E esperasDoPedido.length > 0 | LogisticaTab.tsx:1050 |
| aviso ou selo | coleta | LogisticaTab.tsx:1079 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E p.coletado_em | LogisticaTab.tsx:1035 |
| aviso ou selo | atrasado | LogisticaTab.tsx:1079 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E atr | LogisticaTab.tsx:1035 |
| aviso ou selo | divergência | LogisticaTab.tsx:1079 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E dados.divergencia | LogisticaTab.tsx:1035 |
| botão ou clique | Botao: Ver pedido [onClick={() => setModalVer({ pedido: p, entrega: e })}] | LogisticaTab.tsx:1081 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:1077 |
| botão ou clique | Botao: Receber [onClick={() => abrirReceber(p, e)}] | LogisticaTab.tsx:1082 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E disabled={!!erroEntregas} | LogisticaTab.tsx:994 |
| menu | {`Mais ações do pedido ${p.numero_pedido \|\| p.numero_oc \|\| ''}`} | LogisticaTab.tsx:1084 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:996 |
| item de menu | 'Imprimir a lista' | LogisticaTab.tsx:1085 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:997 |
| impressão ou planilha | imprimir | LogisticaTab.tsx:1085 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:997 |
| item de menu | 'Imprimir etiquetas' | LogisticaTab.tsx:1086 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:998 |
| impressão ou planilha | imprimirEtiquetasDa | LogisticaTab.tsx:1086 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) | LogisticaTab.tsx:998 |
| botão ou clique | Botao: Avisar a Engenharia [onClick={() => setModalChegada(p)}] | LogisticaTab.tsx:1089 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E esperasDoPedido.length > 0 && (itensDaEngenharia > 0 \|\| !lista.itens.length) | LogisticaTab.tsx:1077 |
| janela ou peça | ModalVerPedido: [onClose={() => setModalVer(null)}] | LogisticaTab.tsx:1100 | modalVer | LogisticaTab.tsx:1185 |
| janela ou peça | ModalChegadaDeItens: [onClose={() => setModalChegada(null)}] | LogisticaTab.tsx:1104 | modalChegada | LogisticaTab.tsx:1185 |
| janela ou peça | ModalReceberPedido: [onClose={() => setModalReceber(null)}] | LogisticaTab.tsx:1106 | modalReceber | LogisticaTab.tsx:1185 |
| janela ou peça | ModalReceberPedido: [onClose={aoFecharNaSequencia}] | LogisticaTab.tsx:1111 | sequencia | LogisticaTab.tsx:1185 |
| chega de fora | (window as Livre).__acnDeepLink?.contexto | LogisticaTab.tsx:1127 | sempre | LogisticaTab.tsx:1208 |
| link e endereço | useAbaNoEndereco({ tela: 'logistica', inicial: () => (recadoDeFrete() \|\| pedeUmFrete() ? 'fretes' : null) }) | LogisticaTab.tsx:1129 | sempre | LogisticaTab.tsx:1204 |
| chega de fora | 'acn:abrir-registro' | LogisticaTab.tsx:1138 | sempre | LogisticaTab.tsx:1219 |
| mensagem | 'Erro ao carregar biblioteca PDF. Verifique sua conexao com a internet.' | LogisticaTab.tsx:1164 | sempre | LogisticaTab.tsx:1252 |
| pergunta | 'esta foto' | LogisticaTab.tsx:1319 | sempre | LogisticaTab.tsx:1404 |
| mensagem | 'Preencha remetente e descricao!' | LogisticaTab.tsx:1322 | se !form.descricao \|\| !form.remetente | LogisticaTab.tsx:1407 |
| mensagem | `"${form.nf_referencia.trim()}" não é um número de nota. Digite o número, marque "Chegou sem o número da nota… | LogisticaTab.tsx:1324 | se form.tipo === 'Recebimento' && ehNumeroZerado(form.nf_referencia) | LogisticaTab.tsx:1256 |
| mensagem | 'Não foi possível conferir os fornecedores do pedido (' + (erroPd?.message \|\| ent.erro \|\| 'pedido não enc… | LogisticaTab.tsx:1335 | se form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida E se erroPd \|\| !pd \|\| ent.erro | LogisticaTab.tsx:1420 |
| mensagem | `O pedido ${pd.numero_pedido} tem ${abertasDoRecebimento.length} fornecedores a receber (${abertasDoRecebimen… | LogisticaTab.tsx:1338 | se form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida E se abertasDoRecebimento.length > 1 | LogisticaTab.tsx:1423 |
| mensagem | 'Não foi possível conferir os lotes parciais do pedido (' + lt.erro + '). Nada foi salvo; tente de novo.' | LogisticaTab.tsx:1343 | se form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida E se lt.erro | LogisticaTab.tsx:1428 |
| mensagem | `Parte do pedido ${pd.numero_pedido} já chegou em lote parcial (${resumoDosLotes(lt.lotes)}). O resto se rece… | LogisticaTab.tsx:1345 | se form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida E se lt.lotes.length | LogisticaTab.tsx:1430 |
| pergunta | 'Estas fotos NÃO foram enviadas:\n\n' + falhasFotos.join('\n') + '\n\nSalvar o registro mesmo assim, sem elas… | LogisticaTab.tsx:1361 | falhasFotos.length | LogisticaTab.tsx:1446 |
| mensagem | 'Erro ao salvar: ' + error.message | LogisticaTab.tsx:1372 | se error | LogisticaTab.tsx:1457 |
| mensagem | 'Manifesto salvo, mas houve erro ao atualizar o pedido de compra/faturamento: ' + (atualizado.erro \|\| errFa… | LogisticaTab.tsx:1394 | se pedidoDoRecebimento E se atualizado.erro \|\| errFat | LogisticaTab.tsx:1479 |
| mensagem | 'O recebimento foi registrado, mas NÃO entrou no histórico da requisição no Compras (falha ao gravar o histór… | LogisticaTab.tsx:1404 | se pedidoDoRecebimento E se !atualizado.erro E se !noHistorico | LogisticaTab.tsx:1423 |
| mensagem | 'Recebimento registrado, mas não foi possível dar entrada no estoque: o pedido não foi lido. Faça a entrada p… | LogisticaTab.tsx:1411 | se pedidoDoRecebimento E se !atualizado.erro E se erroDoPedido \|\| !pedidoInteiro | LogisticaTab.tsx:1499 |
| mensagem | recado | LogisticaTab.tsx:1439 | se pedidoDoRecebimento E se !atualizado.erro E se recado | LogisticaTab.tsx:1517 |
| botão ou clique | Botao: Novo Registro [onClick={()=>{setForm(FORM_VAZIO);setFotos([]);setShowForm(true);}}] | LogisticaTab.tsx:1470 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E !showForm | LogisticaTab.tsx:1555 |
| campo | select {form.tipo} | LogisticaTab.tsx:1481 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1572 |
| campo | input {form.data} | LogisticaTab.tsx:1487 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1578 |
| campo | input "Quem enviou" | LogisticaTab.tsx:1491 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1582 |
| campo | input "Quem recebe" | LogisticaTab.tsx:1495 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1586 |
| campo | select {form.tipo_mercadoria} | LogisticaTab.tsx:1501 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1592 |
| campo | input {form.descricao} | LogisticaTab.tsx:1507 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1598 |
| campo | input {form.quantidade} | LogisticaTab.tsx:1511 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1602 |
| campo | input {form.peso} | LogisticaTab.tsx:1515 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1606 |
| campo | input {ehSemNf(form.nf_referencia) ? SEM_NF : ''} | LogisticaTab.tsx:1521 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E disabled={ehSemNf(form.nf_referencia)} | LogisticaTab.tsx:1612 |
| campo | input | LogisticaTab.tsx:1524 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' | LogisticaTab.tsx:1615 |
| campo | input {form.veiculo_placa} | LogisticaTab.tsx:1531 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1622 |
| campo | textarea {form.observacoes} | LogisticaTab.tsx:1535 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1626 |
| campo | select {form.pedido_compra_id} | LogisticaTab.tsx:1544 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && pedidosCompra.length > 0 | LogisticaTab.tsx:1572 |
| campo | input "Ex: SN12345, SN12346..." | LogisticaTab.tsx:1565 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && form.pedido_compra_id | LogisticaTab.tsx:1572 |
| campo | input {form.volume} | LogisticaTab.tsx:1571 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && form.pedido_compra_id | LogisticaTab.tsx:1602 |
| campo | input | LogisticaTab.tsx:1576 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && form.pedido_compra_id | LogisticaTab.tsx:1667 |
| aviso ou selo | Sem marcar isso, o registro fica salvo mas a compra continua "Comprado" — não fecha e não libera o pagamento. | LogisticaTab.tsx:1580 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && form.pedido_compra_id E !form.nf_conferida | LogisticaTab.tsx:1671 |
| botão ou clique | Botao: "Remover foto" [onClick={()=>removerFoto(i)}] | LogisticaTab.tsx:1594 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1685 |
| botão ou clique | Botao: Foto [onClick={()=>fileRef.current?.click()}] | LogisticaTab.tsx:1598 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E fotos.length < 6 | LogisticaTab.tsx:1689 |
| campo | input | LogisticaTab.tsx:1602 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1693 |
| botão ou clique | Botao: Salvando... Registrar [onClick={salvar}] | LogisticaTab.tsx:1607 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E disabled={uploading} | LogisticaTab.tsx:1566 |
| botão ou clique | Botao: Cancelar [onClick={()=>{setShowForm(false);setFotos([]);}}] | LogisticaTab.tsx:1610 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm | LogisticaTab.tsx:1566 |
| coluna | Data | LogisticaTab.tsx:1625 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | Tipo | LogisticaTab.tsx:1625 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | Remetente | LogisticaTab.tsx:1625 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | Destinatario | LogisticaTab.tsx:1625 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | Mercadoria | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | Qtd | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | NF Ref. | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | Placa | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | Fotos | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | Obs. | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| coluna | Acao | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:107 |
| aviso ou selo | <SeloTipo tipo={m.tipo} /> | LogisticaTab.tsx:1632 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:112 |
| botão ou clique | Botao: foto(s) [onClick={()=>setModalVer(m)}] | LogisticaTab.tsx:1641 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) E m.fotos && m.fotos.length > 0 | LogisticaHistorico.tsx:119 |
| botão ou clique | Botao: Ver [onClick={()=>setModalDetalhes(m)}] | LogisticaTab.tsx:1649 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:123 |
| botão ou clique | Botao: PDF [onClick={()=>gerarPDF(m)}] | LogisticaTab.tsx:1650 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) | LogisticaHistorico.tsx:124 |
| janela | "modal-overlay" | LogisticaTab.tsx:1676 | modalDetalhes | LogisticaHistorico.tsx:43 |
| aviso ou selo | <SeloTipo tipo={m.tipo} /> | LogisticaTab.tsx:1679 | modalDetalhes | LogisticaHistorico.tsx:45 |
| link | (sem texto) | LogisticaTab.tsx:1703 | modalDetalhes E m.fotos && m.fotos.length > 0 | LogisticaHistorico.tsx:22 |
| botão ou clique | Botao: Gerar PDF [onClick={()=>{setModalDetalhes(null);gerarPDF(m);}}] | LogisticaTab.tsx:1713 | modalDetalhes | LogisticaHistorico.tsx:46 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalDetalhes(null)}] | LogisticaTab.tsx:1714 | modalDetalhes | LogisticaHistorico.tsx:46 |
| janela | "modal-overlay" | LogisticaTab.tsx:1723 | modalVer | LogisticaHistorico.tsx:51 |
| link | (sem texto) | LogisticaTab.tsx:1729 | modalVer | LogisticaHistorico.tsx:22 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalVer(null)}] | LogisticaTab.tsx:1736 | modalVer | LogisticaHistorico.tsx:53 |

## src/RecebimentoFilaTela.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Buscar ou ler a chave da DANFE" | RecebimentoFilaTela.tsx:24 | sempre | RecebimentoFilaTela.tsx:31 |
| campo | select "Ordem da fila" | RecebimentoFilaTela.tsx:26 | sempre | RecebimentoFilaTela.tsx:31 |
| botão ou clique | Botao: Imprimir a lista `Imprimir as ${visiveis} listas` Imprimir as listas [onClick={onImprimir}] | RecebimentoFilaTela.tsx:29 | disabled={!visiveis} | RecebimentoFilaTela.tsx:34 |
| aba ou filtro | Chips {FILTROS_DA_FILA.map((f) => ({ id: f.id, rotulo: `${f.rotulo} (${contagem[f.id] ?? 0})` }))} | RecebimentoFilaTela.tsx:33 | sempre | RecebimentoFilaTela.tsx:38 |
| aviso ou selo | Procurando o fornecedor da … | RecebimentoFilaTela.tsx:46 | se lendo | RecebimentoFilaTela.tsx:52 |
| aviso ou selo | Não foi possível procurar o fornecedor da ( ). Procure pelo nome do fornecedor ou pelo número do pedido. | RecebimentoFilaTela.tsx:47 | se erro | RecebimentoFilaTela.tsx:53 |
| aviso ou selo | Nenhuma entrega na fila do fornecedor da . Procure pelo nome do fornecedor ou pelo número do pedido. Se a mer… | RecebimentoFilaTela.tsx:50 | se !achadas | RecebimentoFilaTela.tsx:49 |
| botão ou clique | Botao: Registrar sem pedido [onClick={onRegistrarSemPedido}] | RecebimentoFilaTela.tsx:50 | se !achadas E onRegistrarSemPedido | RecebimentoFilaTela.tsx:49 |
| aviso ou selo | . Confira antes de receber de novo, para não duplicar a entrada no estoque. | RecebimentoFilaTela.tsx:59 | jaRecebida | RecebimentoFilaTela.tsx:65 |
| aviso ou selo | Não foi possível conferir se esta nota já foi recebida antes ( ). | RecebimentoFilaTela.tsx:60 | erroRecebida | RecebimentoFilaTela.tsx:66 |
| aviso ou selo | : esta é a entrega dele na fila `${achadas} entregas dele na fila; escolha a que chegou` . O número da NF já … | RecebimentoFilaTela.tsx:62 | sempre | RecebimentoFilaTela.tsx:68 |
| botão ou clique | Botao: Receber com a NF [onClick={onReceber}] | RecebimentoFilaTela.tsx:62 | achadas === 1 && onReceber | RecebimentoFilaTela.tsx:68 |
| campo | input "Fotos do recebimento" | RecebimentoFilaTela.tsx:76 | disabled={desligado} | RecebimentoFilaTela.tsx:82 |
| botão ou clique | Botao: Tirar [onClick={() => onMudar(fotos.filter((_, j) => j !== i))}] | RecebimentoFilaTela.tsx:82 | fotos.length > 0 E disabled={desligado} | RecebimentoFilaTela.tsx:88 |
| aviso ou selo | <Faixa tom="erro"> | RecebimentoFilaTela.tsx:87 | erro | RecebimentoFilaTela.tsx:93 |
| aviso ou selo | Divergência por avaria ou item trocado: anexe pelo menos uma foto do que chegou. | RecebimentoFilaTela.tsx:88 | obrigatoria && !fotos.length | RecebimentoFilaTela.tsx:94 |
| aviso ou selo | Parte desta entrega já chegou: . A conferência começa pelo que falta; no último lote, a entrega leva as NFs e… | RecebimentoFilaTela.tsx:111 | sempre | RecebimentoFilaTela.tsx:117 |
| botão ou clique | Botao: `Receber os ${quantas} em sequência (mesma NF)` Receber em sequência (mesma NF) [onClick={onReceber}] | RecebimentoFilaTela.tsx:127 | disabled={!!motivo \|\| desligado} | RecebimentoFilaTela.tsx:133 |
| botão ou clique | Botao: Desmarcar [onClick={onDesmarcar}] | RecebimentoFilaTela.tsx:131 | sempre | RecebimentoFilaTela.tsx:137 |
| aviso ou selo | <Faixa tom="erro"> | RecebimentoFilaTela.tsx:133 | motivo E quantas > 1 | RecebimentoFilaTela.tsx:139 |
| aviso ou selo | . A NF e o dia vieram do pedido anterior: confira os itens deste. A NF e o dia que você informar aqui seguem … | RecebimentoFilaTela.tsx:142 | sempre | RecebimentoFilaTela.tsx:151 |

## src/RecebimentoItensTela.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Confere | RecebimentoItensTela.tsx:29 | se l.diferenca === 0 | RecebimentoItensTela.tsx:30 |
| aviso ou selo | Não chegou | RecebimentoItensTela.tsx:30 | se !l.recebido | RecebimentoItensTela.tsx:30 |
| aviso ou selo | Faltam | RecebimentoItensTela.tsx:31 | se l.diferenca < 0 | RecebimentoItensTela.tsx:30 |
| aviso ou selo | a mais | RecebimentoItensTela.tsx:32 | sempre | RecebimentoItensTela.tsx:31 |
| aviso ou selo | Esta entrega aponta um item que não está `${lista.perdidas.length} itens que não estão` mais na lista do pedi… | RecebimentoItensTela.tsx:40 | lista.perdidas.length > 0 | RecebimentoItensTela.tsx:42 |
| aviso ou selo | O pedido não diz quais itens são deste fornecedor: a lista abaixo é a do pedido inteiro. Confira pela NF. | RecebimentoItensTela.tsx:45 | lista.semDivisao | RecebimentoItensTela.tsx:46 |
| botão ou clique | Botao: Voltar ao que falta Voltar ao comprado [onClick={onRestaurar}] | RecebimentoItensTela.tsx:69 | mexido E disabled={desligado} | RecebimentoItensTela.tsx:70 |
| coluna | Código | RecebimentoItensTela.tsx:77 | sempre | RecebimentoItensTela.tsx:78 |
| coluna | Item | RecebimentoItensTela.tsx:77 | sempre | RecebimentoItensTela.tsx:78 |
| coluna | Comprado | RecebimentoItensTela.tsx:77 | sempre | RecebimentoItensTela.tsx:78 |
| coluna | Já chegou | RecebimentoItensTela.tsx:77 | comLotes | RecebimentoItensTela.tsx:78 |
| coluna | Falta | RecebimentoItensTela.tsx:77 | comLotes | RecebimentoItensTela.tsx:78 |
| coluna | Un | RecebimentoItensTela.tsx:77 | sempre | RecebimentoItensTela.tsx:78 |
| coluna | Chegou agora Chegou | RecebimentoItensTela.tsx:77 | sempre | RecebimentoItensTela.tsx:78 |
| coluna | Série(s) | RecebimentoItensTela.tsx:77 | algumComSerie | RecebimentoItensTela.tsx:78 |
| coluna | Situação | RecebimentoItensTela.tsx:77 | sempre | RecebimentoItensTela.tsx:78 |
| campo | input {`Quantidade que chegou de ${l.item.nome}`} | RecebimentoItensTela.tsx:89 | disabled={desligado} | RecebimentoItensTela.tsx:90 |
| campo | input "SN1, SN2…" | RecebimentoItensTela.tsx:96 | algumComSerie E levaSerie(l.item) E disabled={desligado} | RecebimentoItensTela.tsx:91 |
| botão ou clique | div: Pedido — ` · ${fornecedor}` — ` · ${p.numero_oc}` · Fornecedor: · `coletado em ${dataBr(p.coletado_em)}`… | RecebimentoItensTela.tsx:182 | sempre | RecebimentoItensTela.tsx:191 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | RecebimentoItensTela.tsx:186 | sempre | RecebimentoItensTela.tsx:191 |
| aviso ou selo | Não foi possível ler o pedido inteiro ( ). O que aparece abaixo é só o que a fila já tinha; feche e abra de n… | RecebimentoItensTela.tsx:194 | lido?.erro | RecebimentoItensTela.tsx:199 |
| aviso ou selo | Esta entrega já foi recebida ` em ${dataBr(atual.data_recebimento_real)}` . Atualize a fila. | RecebimentoItensTela.tsx:195 | jaRecebida | RecebimentoItensTela.tsx:200 |
| coluna | Código | RecebimentoItensTela.tsx:205 | NÃO (lista.itens.length === 0) | RecebimentoItensTela.tsx:209 |
| coluna | Item | RecebimentoItensTela.tsx:205 | NÃO (lista.itens.length === 0) | RecebimentoItensTela.tsx:209 |
| coluna | Quantidade | RecebimentoItensTela.tsx:205 | NÃO (lista.itens.length === 0) | RecebimentoItensTela.tsx:209 |
| coluna | Un | RecebimentoItensTela.tsx:205 | NÃO (lista.itens.length === 0) | RecebimentoItensTela.tsx:209 |
| aviso ou selo | Recebida ` em ${dataBr(e.data_recebimento_real)}` | RecebimentoItensTela.tsx:232 | outras.length > 0 E e.situacao === 'recebida' | RecebimentoItensTela.tsx:235 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | RecebimentoItensTela.tsx:261 | sempre | RecebimentoItensTela.tsx:195 |
| botão ou clique | Botao: Receber esta entrega este pedido [onClick={() => onReceber(p, atual \\|\\| entrega)}] | RecebimentoItensTela.tsx:263 | onReceber && !jaRecebida E disabled={receberDesligado \|\| !lido \|\| !!lido.erro} | RecebimentoItensTela.tsx:191 |

## src/RecebimentoEstoqueTela.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler o que já entrou no estoque por este pedido ( ). Feche a janela e tente de novo: sem essa… | RecebimentoEstoqueTela.tsx:19 | erro | RecebimentoEstoqueTela.tsx:20 |
| aviso ou selo | Este pedido já pôs material no estoque. No recebimento completo, informe em "Chegou" o total desta entrega, c… | RecebimentoEstoqueTela.tsx:20 | linhas.some((l) => l.jaEntrou > 0) | RecebimentoEstoqueTela.tsx:20 |
| aviso ou selo | <Faixa tom="erro"> | RecebimentoEstoqueTela.tsx:21 | aviso | RecebimentoEstoqueTela.tsx:21 |
| campo | input {`Unidades de estoque em cada unidade comprada de ${l.nome}`} | RecebimentoEstoqueTela.tsx:35 | NÃO (l.fora) E l.itemId E item?.controla E disabled={desligado} | RecebimentoEstoqueTela.tsx:35 |
| botão ou clique | Botao: Embalagem de [onClick={() => onEscolher(l.indice, { fator: String(item.embalagem)…] | RecebimentoEstoqueTela.tsx:39 | NÃO (l.fora) E l.itemId E item?.controla E item.embalagem > 1 && l.fator !== item.embalagem E disabled={desligado} | RecebimentoEstoqueTela.tsx:39 |
| botão ou clique | BuscaCadastro: "Qual item do cadastro é este?" [onEscolher={(s) => { if (s.tipo !== 'item') { setAviso('Escol… | RecebimentoEstoqueTela.tsx:44 | NÃO (l.fora) E NÃO (l.itemId) | RecebimentoEstoqueTela.tsx:44 |
| botão ou clique | Botao: Não é de estoque [onClick={() => onEscolher(l.indice, { fora: true })}] | RecebimentoEstoqueTela.tsx:52 | !l.fora && !l.jaEntrou E disabled={desligado} | RecebimentoEstoqueTela.tsx:52 |
| botão ou clique | Botao: Trocar o item [onClick={() => { setBuscas((b) => ({ ...b, [l.indice]: '' })); onEs…] | RecebimentoEstoqueTela.tsx:53 | !l.jaEntrou && (l.fora \|\| l.itemId) E disabled={desligado} | RecebimentoEstoqueTela.tsx:53 |

## src/RecebidosDoDiaTela.tsx (27)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', aba: 'recebimento', chave: 'dia', padrao: 'hoje', validar: (v) => di… | RecebidosDoDiaTela.tsx:26 | sempre | RecebidosDoDiaTela.tsx:30 |
| botão ou clique | Botao: Hoje [onClick={() => setDiaFiltro('hoje')}] | RecebidosDoDiaTela.tsx:70 | sempre | RecebidosDoDiaTela.tsx:76 |
| botão ou clique | Botao: Ontem [onClick={() => setDiaFiltro(diaAnterior(hoje))}] | RecebidosDoDiaTela.tsx:71 | sempre | RecebidosDoDiaTela.tsx:77 |
| campo | input "Escolher o dia" | RecebidosDoDiaTela.tsx:72 | sempre | RecebidosDoDiaTela.tsx:72 |
| botão ou clique | Botao: Imprimir a lista do dia [onClick={() => { if (!imprimirRecebidos(lista, dia)) alert(JANELA_B…] | RecebidosDoDiaTela.tsx:75 | disabled={!lista.length} | RecebidosDoDiaTela.tsx:76 |
| impressão ou planilha | imprimirRecebidos | RecebidosDoDiaTela.tsx:77 | sempre | RecebidosDoDiaTela.tsx:83 |
| mensagem | JANELA_BLOQUEADA | RecebidosDoDiaTela.tsx:77 | se !imprimirRecebidos(lista, dia) | RecebidosDoDiaTela.tsx:83 |
| aviso ou selo | `A lista está incompleta: ${lido.erro}.` `Não foi possível ler o que foi recebido neste dia (${lido.erro}). I… | RecebidosDoDiaTela.tsx:81 | lido?.erro | RecebidosDoDiaTela.tsx:87 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | RecebidosDoDiaTela.tsx:81 | lido?.erro | RecebidosDoDiaTela.tsx:87 |
| aviso ou selo | Não foi possível ler as OPs dos pedidos ( ): a etiqueta das compras de OP sai com "Quem separa a OP — confira… | RecebidosDoDiaTela.tsx:85 | lido?.erroOps | RecebidosDoDiaTela.tsx:91 |
| coluna | Hora | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:104 |
| coluna | Pedido | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:104 |
| coluna | Fornecedor | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:104 |
| coluna | NF | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:104 |
| coluna | O que chegou | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:104 |
| coluna | Situação | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:104 |
| coluna | Quem registrou | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:104 |
| coluna | Ação | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:104 |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[x.situacao]} ponto={false}> | RecebidosDoDiaTela.tsx:108 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:117 |
| botão ou clique | Botao: Ver pedido [onClick={() => onVerPedido(x.pedidoId!, x.numeroPedido)}] | RecebidosDoDiaTela.tsx:111 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) E x.pedidoId | RecebidosDoDiaTela.tsx:117 |
| botão ou clique | Botao: Etiqueta [onClick={() => { if (!imprimirEtiquetas(etiquetaDe(x))) alert(JANEL…] | RecebidosDoDiaTela.tsx:112 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:118 |
| impressão ou planilha | imprimirEtiquetas | RecebidosDoDiaTela.tsx:112 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) | RecebidosDoDiaTela.tsx:118 |
| mensagem | JANELA_BLOQUEADA | RecebidosDoDiaTela.tsx:112 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) E se !imprimirEtiquetas(etiquetaDe(x)) | RecebidosDoDiaTela.tsx:118 |
| botão ou clique | Botao: Fotos ( ) [onClick={() => setFotosDe(x)}] | RecebidosDoDiaTela.tsx:113 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) E x.fotos.length > 0 | RecebidosDoDiaTela.tsx:119 |
| botão ou clique | div: Fotos — · NF — [onClick={(e) => { if (e.target === e.currentTarget) setFotosDe(null…] | RecebidosDoDiaTela.tsx:124 | fotosDe | RecebidosDoDiaTela.tsx:119 |
| botão ou clique | Botao: "Fechar" [onClick={() => setFotosDe(null)}] | RecebidosDoDiaTela.tsx:128 | fotosDe | RecebidosDoDiaTela.tsx:130 |
| link | (sem texto) | RecebidosDoDiaTela.tsx:133 | fotosDe | RecebidosDoDiaTela.tsx:134 |

## src/RetornosDePatio.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | (window).__acnDeepLink = { vistoriaRetorno: id } | RetornosDePatio.tsx:23 | sempre | RetornosDePatio.tsx:25 |
| aviso ou selo | Não foi possível ler as saídas da vistoria ( ). Isso não quer dizer que não haja nada em campo. | RetornosDePatio.tsx:48 | erro | RetornosDePatio.tsx:51 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | RetornosDePatio.tsx:48 | erro | RetornosDePatio.tsx:51 |
| coluna | Placa / modelo | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 | RetornosDePatio.tsx:59 |
| coluna | Serviço | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 | RetornosDePatio.tsx:59 |
| coluna | Documento | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 | RetornosDePatio.tsx:59 |
| coluna | Destino | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 | RetornosDePatio.tsx:59 |
| coluna | Saída | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 | RetornosDePatio.tsx:59 |
| coluna | Previsão de retorno | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 | RetornosDePatio.tsx:59 |
| coluna | Ação | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 | RetornosDePatio.tsx:59 |
| aviso ou selo | sem previsão | RetornosDePatio.tsx:67 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 E NÃO (v.previsao_retorno) | RetornosDePatio.tsx:70 |
| aviso ou selo | atrasado | RetornosDePatio.tsx:68 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 E retornoAtrasado(v, hoje) | RetornosDePatio.tsx:71 |
| botão ou clique | Botao: Registrar retorno [onClick={() => irParaRetornoNaVistoria(v.id)}] | RetornosDePatio.tsx:70 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 | RetornosDePatio.tsx:73 |
| link e endereço | irParaRetornoNaVistoria(v.id) | RetornosDePatio.tsx:70 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 | RetornosDePatio.tsx:73 |

## src/ChegadaDeItens.tsx (17)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | liberadas.length ? `Chegada registrada. A Engenharia foi avisada: ${liberadas.map((x: Livre) => x.demanda.tit… | ChegadaDeItens.tsx:70 | sempre | ChegadaDeItens.tsx:71 |
| botão ou clique | div: Chegada de itens — Fornecedor a definir · Informe quantas unidades de cada item já chegaram, mesmo que o… | ChegadaDeItens.tsx:81 | sempre | ChegadaDeItens.tsx:84 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | ChegadaDeItens.tsx:85 | disabled={salvando} | ChegadaDeItens.tsx:81 |
| aviso ou selo | Informe quantas unidades de cada item já chegaram, mesmo que o resto do pedido ainda não tenha vindo. Isso nã… | ChegadaDeItens.tsx:89 | sempre | ChegadaDeItens.tsx:88 |
| aviso ou selo | Esta OC já está Recebida: todos os itens contam como chegados. | ChegadaDeItens.tsx:93 | recebida | ChegadaDeItens.tsx:93 |
| aviso ou selo | Não foi possível ler a compra ( ). Nada foi alterado. | ChegadaDeItens.tsx:94 | estado.erro | ChegadaDeItens.tsx:93 |
| coluna | Item | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) | ChegadaDeItens.tsx:97 |
| coluna | Pedido | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) | ChegadaDeItens.tsx:97 |
| coluna | Entrega do fornecedor | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) E varias | ChegadaDeItens.tsx:97 |
| coluna | Chegou | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) | ChegadaDeItens.tsx:97 |
| coluna | Quem espera | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) | ChegadaDeItens.tsx:97 |
| aviso ou selo | Chegou (entrega de ) | ChegadaDeItens.tsx:108 | NÃO (estado.carregando) E pelaEntrega(it) | ChegadaDeItens.tsx:107 |
| campo | input "0" | ChegadaDeItens.tsx:109 | NÃO (estado.carregando) E disabled={recebida \|\| salvando \|\| !!pelaEntrega(it)} | ChegadaDeItens.tsx:108 |
| aviso ou selo | Engenharia espera | ChegadaDeItens.tsx:114 | NÃO (estado.carregando) E espera.length | ChegadaDeItens.tsx:113 |
| aviso ou selo | <Faixa tom="erro"> | ChegadaDeItens.tsx:122 | erro | ChegadaDeItens.tsx:121 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ChegadaDeItens.tsx:125 | disabled={salvando} | ChegadaDeItens.tsx:85 |
| botão ou clique | Botao: Gravando… Registrar chegada [onClick={salvar}] | ChegadaDeItens.tsx:126 | disabled={salvando \|\| recebida \|\| !mudou.length \|\| invalido \|\| !!estado.erro} | ChegadaDeItens.tsx:84 |

