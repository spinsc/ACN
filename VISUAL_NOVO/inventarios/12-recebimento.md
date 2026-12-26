# Inventário: etapa 12, Logística — Recebimento, Histórico e Relatório (segunda fatia)

**Só desta tela:** `LogisticaTab.tsx`, `RecebimentoFilaTela.tsx`, `RecebimentoItensTela.tsx`, `RecebimentoEstoqueTela.tsx`, `RecebidosDoDiaTela.tsx`, `RetornosDePatio.tsx`, `ChegadaDeItens.tsx`, `recebimento.css`.
**Compartilhados que ela usa:** `ComprasConferenciaTela.tsx` (as notas do recebimento), `DemandaItens.tsx` (a busca no cadastro).
**Telas em que aparece:** Logística; a janela Receber Pedido também no Compras (arrastar para Recebido).

# Inventário

Feito sobre `origin/main` 552d8f4f. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/LogisticaTab.tsx (184)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `O recebimento foi registrado, mas não foi possível avisar o PCP de que a pendência da OP está pronta para li… | LogisticaTab.tsx:68 | se r.erro |  |
| mensagem | `O PCP foi avisado, mas a linha não entrou no andamento da OP (${r.semHistorico}).` | LogisticaTab.tsx:69 | se r.semHistorico |  |
| mensagem | `O recebimento foi registrado, mas não foi possível avisar o PCP de que a pendência da OP está pronta para li… | LogisticaTab.tsx:71 | sempre |  |
| aviso ou selo | <Selo familia={FAMILIA_TIPO[tipo!] \|\| 'neutro'} ponto={false}> | LogisticaTab.tsx:105 | sempre |  |
| campo | input {de} | LogisticaTab.tsx:154 | sempre |  |
| campo | input {ate} | LogisticaTab.tsx:158 | sempre |  |
| campo | select {tipo} | LogisticaTab.tsx:162 | sempre |  |
| botão ou clique | Botao: Filtrar [onClick={buscar}] | LogisticaTab.tsx:167 | sempre |  |
| coluna | Mercadoria | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) |  |
| coluna | Recebimentos | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) |  |
| coluna | Qtd. Recebida | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) |  |
| coluna | Envios | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) |  |
| coluna | Qtd. Enviada | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) |  |
| coluna | Transferências | LogisticaTab.tsx:192 | NÃO (carregando) E NÃO (Object.keys(porMercadoria).length === 0) |  |
| coluna | Data | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) |  |
| coluna | Tipo | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) |  |
| coluna | Remetente | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) |  |
| coluna | Destinatário | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) |  |
| coluna | Mercadoria | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) |  |
| coluna | Qtd | LogisticaTab.tsx:217 | NÃO (carregando) E NÃO (dados.length === 0) |  |
| aviso ou selo | <SeloTipo tipo={m.tipo} /> | LogisticaTab.tsx:222 | NÃO (carregando) E NÃO (dados.length === 0) |  |
| mensagem | 'Não foi possível ler o item escolhido: ' + lido.erro | LogisticaTab.tsx:377 | se escolha.itemId && !estoque.itens.has(escolha.itemId) E se lido.erro |  |
| mensagem | 'Nenhuma foto foi enviada:\n\n' + r.falhas.join('\n') + '\n\nNa divergência por avaria a foto é obrigatória. … | LogisticaTab.tsx:421 | se r.falhas.length E se avaria && !r.valores.length |  |
| pergunta | 'Estas fotos NÃO foram enviadas:\n\n' + r.falhas.join('\n') + '\n\nSalvar o recebimento mesmo assim, sem elas… | LogisticaTab.tsx:422 | se r.falhas.length |  |
| mensagem | 'Não foi possível conferir a entrega antes de gravar (' + (fresco.erro \|\| ltFresco.erro) + '). Nada foi sal… | LogisticaTab.tsx:447 | se fresco.erro \|\| ltFresco.erro |  |
| mensagem | `O recebimento de ${nomeDoFornecedor} já foi registrado por outra pessoa. Atualize a tela. Nada foi salvo.` | LogisticaTab.tsx:450 | se varias && !alvo |  |
| mensagem | 'Outro lote desta entrega foi registrado enquanto a janela estava aberta. Nada foi salvo: feche a janela e ab… | LogisticaTab.tsx:452 | se idsAgora !== lotesDela.map((l) => l.id).sort().join(',') |  |
| mensagem | erroDoLote | LogisticaTab.tsx:458 | se erroDoLote |  |
| mensagem | 'O lote NÃO foi registrado: ' + (g.erro \|\| 'sem resposta do banco') + '. Nada foi salvo.' | LogisticaTab.tsx:472 | se g.erro \|\| !g.lote |  |
| mensagem | avisos.join('\n\n') | LogisticaTab.tsx:507 | se avisos.length |  |
| mensagem | `Lote parcial de ${nomeDoFornecedor} registrado (${rotuloDaNf(nf)}). A linha continua na fila com o que falta… | LogisticaTab.tsx:508 | sempre |  |
| mensagem | erroNf | LogisticaTab.tsx:513 | se erroNf |  |
| mensagem | 'Não foi possível ler o fornecedor de cada entrega (' + erroEntregas + '). Feche a janela e tente de novo.' | LogisticaTab.tsx:514 | se erroEntregas |  |
| mensagem | 'Escolha o fornecedor que está sendo recebido.' | LogisticaTab.tsx:515 | se varias && !escolhida |  |
| mensagem | 'Não foi possível ler os lotes que já chegaram desta entrega (' + erroLotes + '). Sem eles o recebimento soma… | LogisticaTab.tsx:516 | se erroLotes |  |
| mensagem | erroF | LogisticaTab.tsx:517 | se erroF |  |
| mensagem | 'Divergência por avaria ou item trocado: anexe pelo menos uma foto do que chegou.' | LogisticaTab.tsx:518 | se avaria && !fotos.length |  |
| mensagem | erroE | LogisticaTab.tsx:519 | se erroE |  |
| mensagem | falta | LogisticaTab.tsx:521 | se usaItens E se falta |  |
| mensagem | 'Descreva a divergência.' | LogisticaTab.tsx:523 | se !form.confere && !temDiferenca && !form.observacoes.trim() |  |
| pergunta | `A quantidade não bate com o comprado:\n${conf.diferentes.map(fraseDaLinhaComLotes).join('\n')}\n\nConfirmar … | LogisticaTab.tsx:526 | se form.confere && temDiferenca |  |
| mensagem | 'Erro ao registrar manifesto: ' + errManifesto.message | LogisticaTab.tsx:565 | se errManifesto |  |
| mensagem | `O comprovante (manifesto) foi salvo, mas o recebimento de ${nomeDoFornecedor} NÃO foi registrado no pedido: … | LogisticaTab.tsx:571 | se res.erro |  |
| mensagem | 'Recebimento registrado, mas houve erro ao atualizar o pedido de compra: ' + atualizado.erro + (doEstoque ? '… | LogisticaTab.tsx:577 | se atualizado.erro |  |
| mensagem | 'O recebimento foi registrado, mas os lotes parciais desta entrega não foram encerrados (' + erroEnc + '). Av… | LogisticaTab.tsx:581 | se form.confere && lotesDela.length E se erroEnc |  |
| mensagem | 'O recebimento foi registrado, mas NÃO entrou no histórico da requisição no Compras (falha ao gravar o histór… | LogisticaTab.tsx:592 | se !noHistorico |  |
| mensagem | doEstoque | LogisticaTab.tsx:634 | se doEstoque |  |
| mensagem | avisoDaNota | LogisticaTab.tsx:636 | se avisoDaNota |  |
| botão ou clique | div: Receber Pedido — — ` · ${escolhida.fornecedor}` — · Fornecedor: — · item itens · Qtd pedida: — · comprad… | LogisticaTab.tsx:643 | sempre |  |
| aviso ou selo | <FaixaDaSequencia posicao={sequencia.posicao} total={sequencia.total} feitos={sequencia.feitos} /> | LogisticaTab.tsx:654 | sequencia |  |
| aviso ou selo | Não foi possível ler o fornecedor de cada entrega ( ). Sem isso o recebimento não pode ser gravado: feche a j… | LogisticaTab.tsx:656 | erroEntregas |  |
| aviso ou selo | Não foi possível ler os lotes que já chegaram desta entrega ( ). Sem eles o recebimento pediria de novo o que… | LogisticaTab.tsx:659 | erroLotes |  |
| campo | select {escolhida ? chaveDaEntrega(escolhida) : ''} | LogisticaTab.tsx:666 | varias && abertas.length > 1 && !entregaInicial |  |
| aviso ou selo | Reposição de estoque — . A quantidade que chegou entra no saldo do item quando o recebimento é conferido. Se … | LogisticaTab.tsx:686 | pedido.vinculo_tipo === 'estoque' |  |
| botão ou clique | NotasDoRecebimento: [onEscolher={n => { setNotaEscolhida(n); if (n?.numero != null) { setSe…] | LogisticaTab.tsx:694 | carregou && pedido.status_compra === 'Comprado' && podeConferirNotasDoPedido(currentUser) && (!varias \|\| escolhida) |  |
| campo | input {semNf ? SEM_NF : 'Ex: 004821'} | LogisticaTab.tsx:700 | disabled={semNf} |  |
| campo | input | LogisticaTab.tsx:703 | sempre |  |
| campo | input {form.data_recebimento_real} | LogisticaTab.tsx:709 | sempre |  |
| botão ou clique | EntradaNoEstoque: [onEscolher={escolherNoEstoque}] | LogisticaTab.tsx:721 | sempre |  |
| campo | input {form.quantidade_recebida} | LogisticaTab.tsx:726 | !usaItens |  |
| campo | input {form.volume} | LogisticaTab.tsx:732 | sempre |  |
| aviso ou selo | Não foi possível saber quais itens têm número de série ( ): use o campo "Números de Série" abaixo, que vale p… | LogisticaTab.tsx:736 | erroSerial |  |
| campo | input "Ex: SN12345, SN12346..." | LogisticaTab.tsx:739 | sempre |  |
| campo | CampoFotosDoRecebimento | LogisticaTab.tsx:743 | sempre |  |
| aba ou filtro | Chips {[ { id: 'confere', rotulo: 'Confere com o pedido', icone: mdiCheck }, { id: 'parcial', rotulo: 'Chegou… | LogisticaTab.tsx:745 | sempre |  |
| aviso ou selo | A quantidade não bate com o comprado em item itens : . Com "Confere", a entrega fecha assim mesmo (a janela p… | LogisticaTab.tsx:753 | form.confere && temDiferenca |  |
| aviso ou selo | <Faixa tom="erro"> | LogisticaTab.tsx:757 | parcial E erroDoLote |  |
| campo | textarea "Observações do lote (opcional)" | LogisticaTab.tsx:758 | parcial |  |
| aviso ou selo | O que chegou entra agora como um lote: no estoque (reposição), no comprovante e no histórico, sem pendência d… | LogisticaTab.tsx:760 | parcial |  |
| aviso ou selo | O que não bateu: Se o resto ainda vem, escolha "Chegou parte, o resto vem depois" em vez da divergência. | LogisticaTab.tsx:765 | !form.confere && !parcial E temDiferenca |  |
| campo | textarea {temDiferenca ? 'Mais alguma coisa? (opcional: avaria, item trocado...)' : 'Descreva a divergência (… | LogisticaTab.tsx:766 | !form.confere && !parcial |  |
| aviso ou selo | Com divergência, a entrega deste fornecedor fica aberta, o pedido continua "Comprado" e uma pendência é abert… | LogisticaTab.tsx:769 | !form.confere && !parcial |  |
| botão ou clique | Botao: Salvando... Registrar lote parcial Confirmar Recebimento Registrar Divergência [onClick={confirmarRece… | LogisticaTab.tsx:778 | disabled={salvando \|\| !carregou \|\| !!erroEntregas \|\| !!erroLotes \|\| (varias && !escolhida)} |  |
| botão ou clique | Botao: Cancelar [onClick={() => onClose()}] | LogisticaTab.tsx:782 | disabled={salvando} |  |
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', aba: 'recebimento', chave: 'fila', padrao: 'todas', validar: filtroD… | LogisticaTab.tsx:809 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', aba: 'recebimento', chave: 'ordem', padrao: 'previsao', validar: ord… | LogisticaTab.tsx:810 | sempre |  |
| atualização periódica | intervaloVisivel(() => { fetchAll(true); }, 60000) | LogisticaTab.tsx:869 | sempre |  |
| impressão ou planilha | imprimirListasDeConferencia | LogisticaTab.tsx:969 | sempre |  |
| mensagem | 'O navegador bloqueou a janela de impressão. Permita janelas deste site e tente de novo.' | LogisticaTab.tsx:969 | se !imprimirListasDeConferencia(folhas) |  |
| impressão ou planilha | imprimirEtiquetas | LogisticaTab.tsx:978 | sempre |  |
| mensagem | 'O navegador bloqueou a janela de impressão. Permita janelas deste site e tente de novo.' | LogisticaTab.tsx:978 | se !imprimirEtiquetas(etiquetas) |  |
| mensagem | `Sequência concluída: ${feitos.length} pedidos recebidos ${ehSemNf(nf) ? 'sem número de NF' : `com a NF ${nf}… | LogisticaTab.tsx:997 | sempre |  |
| mensagem | `Sequência interrompida: ${s.feitos.length} de ${s.fila.length} recebidos (${s.feitos.join(', ')}). Os outros… | LogisticaTab.tsx:1002 | se s && s.feitos.length |  |
| aviso ou selo | Não foi possível atualizar ler a fila ( ). ` A lista abaixo é a das ${atualizadaEm}.` | LogisticaTab.tsx:1013 | erroPedidos |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | LogisticaTab.tsx:1013 | erroPedidos |  |
| aviso ou selo | Não foi possível ler o fornecedor de cada entrega ( ). Sem isso o recebimento fica desligado, para não gravar… | LogisticaTab.tsx:1018 | erroEntregas |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | LogisticaTab.tsx:1018 | erroEntregas |  |
| aviso ou selo | Não foi possível ler os lotes parciais que já chegaram ( ). As linhas aparecem como se nada tivesse chegado; … | LogisticaTab.tsx:1023 | erroLotes |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | LogisticaTab.tsx:1023 | erroLotes |  |
| aviso ou selo | Não foi possível ler as OPs dos pedidos ( ): "Levar para" das compras de OP diz "Quem separa a OP — confira". | LogisticaTab.tsx:1027 | setoresOps.erro |  |
| impressão ou planilha | imprimir | LogisticaTab.tsx:1030 | !loading && pedidos.length > 0 |  |
| aviso ou selo | <FaixaDaChave chave={chaveLida} lendo={doCnpj.lendo} erro={doCnpj.erro} achadas={porChave?.length \|\| 0} onR… | LogisticaTab.tsx:1037 | chaveLida && doCnpj |  |
| aviso ou selo | Isto parece a chave da DANFE, mas ela não confere (são 44 números, e o último confere os outros). Leia o códi… | LogisticaTab.tsx:1044 | chaveErrada |  |
| coluna | Mesma NF | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| coluna | Pedido / OC | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| coluna | O que deve chegar | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| coluna | Fornecedor | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| coluna | Qtd | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| coluna | Valor | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E verValores |  |
| coluna | Previsão | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| coluna | Ação | LogisticaTab.tsx:1053 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| campo | input {`Marcar ${p.numero_pedido \|\| 'o pedido'} de ${dados.fornecedor \|\| 'fornecedor sem nome'} para rece… | LogisticaTab.tsx:1063 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| aviso ou selo | confira | LogisticaTab.tsx:1068 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E !destino.certo |  |
| aviso ou selo | Parcial: | LogisticaTab.tsx:1072 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E lotesDela.length > 0 |  |
| aviso ou selo | Itens fora da lista do pedido | LogisticaTab.tsx:1075 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E lista.perdidas.length > 0 |  |
| aviso ou selo | Engenharia espera item desta compra | LogisticaTab.tsx:1075 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E esperasDoPedido.length > 0 |  |
| aviso ou selo | coleta | LogisticaTab.tsx:1079 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E p.coletado_em |  |
| aviso ou selo | atrasado | LogisticaTab.tsx:1079 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E atr |  |
| aviso ou selo | divergência | LogisticaTab.tsx:1079 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E dados.divergencia |  |
| botão ou clique | Botao: Ver pedido [onClick={() => setModalVer({ pedido: p, entrega: e })}] | LogisticaTab.tsx:1081 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| botão ou clique | Botao: Receber [onClick={() => abrirReceber(p, e)}] | LogisticaTab.tsx:1082 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E disabled={!!erroEntregas} |  |
| menu | {`Mais ações do pedido ${p.numero_pedido \|\| p.numero_oc \|\| ''}`} | LogisticaTab.tsx:1084 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| item de menu | 'Imprimir a lista' | LogisticaTab.tsx:1085 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| impressão ou planilha | imprimir | LogisticaTab.tsx:1085 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| item de menu | 'Imprimir etiquetas' | LogisticaTab.tsx:1086 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| impressão ou planilha | imprimirEtiquetasDa | LogisticaTab.tsx:1086 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) |  |
| botão ou clique | Botao: Avisar a Engenharia [onClick={() => setModalChegada(p)}] | LogisticaTab.tsx:1089 | NÃO (loading) E NÃO (pedidos.length === 0) E NÃO (!visiveis.length) E esperasDoPedido.length > 0 && (itensDaEngenharia > 0 \|\| !lista.itens.length) |  |
| janela ou peça | ModalVerPedido: [onClose={() => setModalVer(null)}] | LogisticaTab.tsx:1100 | modalVer |  |
| janela ou peça | ModalChegadaDeItens: [onClose={() => setModalChegada(null)}] | LogisticaTab.tsx:1104 | modalChegada |  |
| janela ou peça | ModalReceberPedido: [onClose={() => setModalReceber(null)}] | LogisticaTab.tsx:1106 | modalReceber |  |
| janela ou peça | ModalReceberPedido: [onClose={aoFecharNaSequencia}] | LogisticaTab.tsx:1111 | sequencia |  |
| chega de fora | (window as Livre).__acnDeepLink?.contexto | LogisticaTab.tsx:1127 | sempre |  |
| link e endereço | useAbaNoEndereco({ tela: 'logistica', inicial: () => (recadoDeFrete() \|\| pedeUmFrete() ? 'fretes' : null) }) | LogisticaTab.tsx:1129 | sempre |  |
| chega de fora | 'acn:abrir-registro' | LogisticaTab.tsx:1138 | sempre |  |
| mensagem | 'Erro ao carregar biblioteca PDF. Verifique sua conexao com a internet.' | LogisticaTab.tsx:1164 | sempre |  |
| pergunta | 'esta foto' | LogisticaTab.tsx:1319 | sempre |  |
| mensagem | 'Preencha remetente e descricao!' | LogisticaTab.tsx:1322 | se !form.descricao \|\| !form.remetente |  |
| mensagem | `"${form.nf_referencia.trim()}" não é um número de nota. Digite o número, marque "Chegou sem o número da nota… | LogisticaTab.tsx:1324 | se form.tipo === 'Recebimento' && ehNumeroZerado(form.nf_referencia) |  |
| mensagem | 'Não foi possível conferir os fornecedores do pedido (' + (erroPd?.message \|\| ent.erro \|\| 'pedido não enc… | LogisticaTab.tsx:1335 | se form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida E se erroPd \|\| !pd \|\| ent.erro |  |
| mensagem | `O pedido ${pd.numero_pedido} tem ${abertasDoRecebimento.length} fornecedores a receber (${abertasDoRecebimen… | LogisticaTab.tsx:1338 | se form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida E se abertasDoRecebimento.length > 1 |  |
| mensagem | 'Não foi possível conferir os lotes parciais do pedido (' + lt.erro + '). Nada foi salvo; tente de novo.' | LogisticaTab.tsx:1343 | se form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida E se lt.erro |  |
| mensagem | `Parte do pedido ${pd.numero_pedido} já chegou em lote parcial (${resumoDosLotes(lt.lotes)}). O resto se rece… | LogisticaTab.tsx:1345 | se form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida E se lt.lotes.length |  |
| pergunta | 'Estas fotos NÃO foram enviadas:\n\n' + falhasFotos.join('\n') + '\n\nSalvar o registro mesmo assim, sem elas… | LogisticaTab.tsx:1361 | falhasFotos.length |  |
| mensagem | 'Erro ao salvar: ' + error.message | LogisticaTab.tsx:1372 | se error |  |
| mensagem | 'Manifesto salvo, mas houve erro ao atualizar o pedido de compra/faturamento: ' + (atualizado.erro \|\| errFa… | LogisticaTab.tsx:1394 | se pedidoDoRecebimento E se atualizado.erro \|\| errFat |  |
| mensagem | 'O recebimento foi registrado, mas NÃO entrou no histórico da requisição no Compras (falha ao gravar o histór… | LogisticaTab.tsx:1404 | se pedidoDoRecebimento E se !atualizado.erro E se !noHistorico |  |
| mensagem | 'Recebimento registrado, mas não foi possível dar entrada no estoque: o pedido não foi lido. Faça a entrada p… | LogisticaTab.tsx:1411 | se pedidoDoRecebimento E se !atualizado.erro E se erroDoPedido \|\| !pedidoInteiro |  |
| mensagem | recado | LogisticaTab.tsx:1439 | se pedidoDoRecebimento E se !atualizado.erro E se recado |  |
| botão ou clique | Botao: Novo Registro [onClick={()=>{setForm(FORM_VAZIO);setFotos([]);setShowForm(true);}}] | LogisticaTab.tsx:1470 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E !showForm |  |
| campo | select {form.tipo} | LogisticaTab.tsx:1481 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | input {form.data} | LogisticaTab.tsx:1487 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | input "Quem enviou" | LogisticaTab.tsx:1491 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | input "Quem recebe" | LogisticaTab.tsx:1495 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | select {form.tipo_mercadoria} | LogisticaTab.tsx:1501 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | input {form.descricao} | LogisticaTab.tsx:1507 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | input {form.quantidade} | LogisticaTab.tsx:1511 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | input {form.peso} | LogisticaTab.tsx:1515 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | input {ehSemNf(form.nf_referencia) ? SEM_NF : ''} | LogisticaTab.tsx:1521 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E disabled={ehSemNf(form.nf_referencia)} |  |
| campo | input | LogisticaTab.tsx:1524 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' |  |
| campo | input {form.veiculo_placa} | LogisticaTab.tsx:1531 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | textarea {form.observacoes} | LogisticaTab.tsx:1535 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| campo | select {form.pedido_compra_id} | LogisticaTab.tsx:1544 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && pedidosCompra.length > 0 |  |
| campo | input "Ex: SN12345, SN12346..." | LogisticaTab.tsx:1565 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && form.pedido_compra_id |  |
| campo | input {form.volume} | LogisticaTab.tsx:1571 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && form.pedido_compra_id |  |
| campo | input | LogisticaTab.tsx:1576 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && form.pedido_compra_id |  |
| aviso ou selo | Sem marcar isso, o registro fica salvo mas a compra continua "Comprado" — não fecha e não libera o pagamento. | LogisticaTab.tsx:1580 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E form.tipo === 'Recebimento' && form.pedido_compra_id E !form.nf_conferida |  |
| botão ou clique | Botao: "Remover foto" [onClick={()=>removerFoto(i)}] | LogisticaTab.tsx:1594 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| botão ou clique | Botao: Foto [onClick={()=>fileRef.current?.click()}] | LogisticaTab.tsx:1598 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E fotos.length < 6 |  |
| campo | input | LogisticaTab.tsx:1602 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| botão ou clique | Botao: Salvando... Registrar [onClick={salvar}] | LogisticaTab.tsx:1607 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm E disabled={uploading} |  |
| botão ou clique | Botao: Cancelar [onClick={()=>{setShowForm(false);setFotos([]);}}] | LogisticaTab.tsx:1610 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E showForm |  |
| coluna | Data | LogisticaTab.tsx:1625 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | Tipo | LogisticaTab.tsx:1625 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | Remetente | LogisticaTab.tsx:1625 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | Destinatario | LogisticaTab.tsx:1625 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | Mercadoria | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | Qtd | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | NF Ref. | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | Placa | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | Fotos | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | Obs. | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| coluna | Acao | LogisticaTab.tsx:1626 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| aviso ou selo | <SeloTipo tipo={m.tipo} /> | LogisticaTab.tsx:1632 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| botão ou clique | Botao: foto(s) [onClick={()=>setModalVer(m)}] | LogisticaTab.tsx:1641 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) E m.fotos && m.fotos.length > 0 |  |
| botão ou clique | Botao: Ver [onClick={()=>setModalDetalhes(m)}] | LogisticaTab.tsx:1649 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| botão ou clique | Botao: PDF [onClick={()=>gerarPDF(m)}] | LogisticaTab.tsx:1650 | NÃO (abaLog === 'fretes') E NÃO (abaLog === 'recebimento') E NÃO (abaLog === 'relatorio') E NÃO (loading) E NÃO (manifestos.length === 0) |  |
| janela | "modal-overlay" | LogisticaTab.tsx:1676 | modalDetalhes |  |
| aviso ou selo | <SeloTipo tipo={m.tipo} /> | LogisticaTab.tsx:1679 | modalDetalhes |  |
| link | (sem texto) | LogisticaTab.tsx:1703 | modalDetalhes E m.fotos && m.fotos.length > 0 |  |
| botão ou clique | Botao: Gerar PDF [onClick={()=>{setModalDetalhes(null);gerarPDF(m);}}] | LogisticaTab.tsx:1713 | modalDetalhes |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalDetalhes(null)}] | LogisticaTab.tsx:1714 | modalDetalhes |  |
| janela | "modal-overlay" | LogisticaTab.tsx:1723 | modalVer |  |
| link | (sem texto) | LogisticaTab.tsx:1729 | modalVer |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalVer(null)}] | LogisticaTab.tsx:1736 | modalVer |  |

## src/RecebimentoFilaTela.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Buscar ou ler a chave da DANFE" | RecebimentoFilaTela.tsx:24 | sempre |  |
| campo | select "Ordem da fila" | RecebimentoFilaTela.tsx:26 | sempre |  |
| botão ou clique | Botao: Imprimir a lista `Imprimir as ${visiveis} listas` Imprimir as listas [onClick={onImprimir}] | RecebimentoFilaTela.tsx:29 | disabled={!visiveis} |  |
| aba ou filtro | Chips {FILTROS_DA_FILA.map((f) => ({ id: f.id, rotulo: `${f.rotulo} (${contagem[f.id] ?? 0})` }))} | RecebimentoFilaTela.tsx:33 | sempre |  |
| aviso ou selo | Procurando o fornecedor da … | RecebimentoFilaTela.tsx:46 | se lendo |  |
| aviso ou selo | Não foi possível procurar o fornecedor da ( ). Procure pelo nome do fornecedor ou pelo número do pedido. | RecebimentoFilaTela.tsx:47 | se erro |  |
| aviso ou selo | Nenhuma entrega na fila do fornecedor da . Procure pelo nome do fornecedor ou pelo número do pedido. Se a mer… | RecebimentoFilaTela.tsx:50 | se !achadas |  |
| botão ou clique | Botao: Registrar sem pedido [onClick={onRegistrarSemPedido}] | RecebimentoFilaTela.tsx:50 | se !achadas E onRegistrarSemPedido |  |
| aviso ou selo | . Confira antes de receber de novo, para não duplicar a entrada no estoque. | RecebimentoFilaTela.tsx:59 | jaRecebida |  |
| aviso ou selo | Não foi possível conferir se esta nota já foi recebida antes ( ). | RecebimentoFilaTela.tsx:60 | erroRecebida |  |
| aviso ou selo | : esta é a entrega dele na fila `${achadas} entregas dele na fila; escolha a que chegou` . O número da NF já … | RecebimentoFilaTela.tsx:62 | sempre |  |
| botão ou clique | Botao: Receber com a NF [onClick={onReceber}] | RecebimentoFilaTela.tsx:62 | achadas === 1 && onReceber |  |
| campo | input "Fotos do recebimento" | RecebimentoFilaTela.tsx:76 | disabled={desligado} |  |
| botão ou clique | Botao: Tirar [onClick={() => onMudar(fotos.filter((_, j) => j !== i))}] | RecebimentoFilaTela.tsx:82 | fotos.length > 0 E disabled={desligado} |  |
| aviso ou selo | <Faixa tom="erro"> | RecebimentoFilaTela.tsx:87 | erro |  |
| aviso ou selo | Divergência por avaria ou item trocado: anexe pelo menos uma foto do que chegou. | RecebimentoFilaTela.tsx:88 | obrigatoria && !fotos.length |  |
| aviso ou selo | Parte desta entrega já chegou: . A conferência começa pelo que falta; no último lote, a entrega leva as NFs e… | RecebimentoFilaTela.tsx:111 | sempre |  |
| botão ou clique | Botao: `Receber os ${quantas} em sequência (mesma NF)` Receber em sequência (mesma NF) [onClick={onReceber}] | RecebimentoFilaTela.tsx:127 | disabled={!!motivo \|\| desligado} |  |
| botão ou clique | Botao: Desmarcar [onClick={onDesmarcar}] | RecebimentoFilaTela.tsx:131 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | RecebimentoFilaTela.tsx:133 | motivo E quantas > 1 |  |
| aviso ou selo | . A NF e o dia vieram do pedido anterior: confira os itens deste. A NF e o dia que você informar aqui seguem … | RecebimentoFilaTela.tsx:142 | sempre |  |

## src/RecebimentoItensTela.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Confere | RecebimentoItensTela.tsx:29 | se l.diferenca === 0 |  |
| aviso ou selo | Não chegou | RecebimentoItensTela.tsx:30 | se !l.recebido |  |
| aviso ou selo | Faltam | RecebimentoItensTela.tsx:31 | se l.diferenca < 0 |  |
| aviso ou selo | a mais | RecebimentoItensTela.tsx:32 | sempre |  |
| aviso ou selo | Esta entrega aponta um item que não está `${lista.perdidas.length} itens que não estão` mais na lista do pedi… | RecebimentoItensTela.tsx:40 | lista.perdidas.length > 0 |  |
| aviso ou selo | O pedido não diz quais itens são deste fornecedor: a lista abaixo é a do pedido inteiro. Confira pela NF. | RecebimentoItensTela.tsx:45 | lista.semDivisao |  |
| botão ou clique | Botao: Voltar ao que falta Voltar ao comprado [onClick={onRestaurar}] | RecebimentoItensTela.tsx:69 | mexido E disabled={desligado} |  |
| coluna | Código | RecebimentoItensTela.tsx:77 | sempre |  |
| coluna | Item | RecebimentoItensTela.tsx:77 | sempre |  |
| coluna | Comprado | RecebimentoItensTela.tsx:77 | sempre |  |
| coluna | Já chegou | RecebimentoItensTela.tsx:77 | comLotes |  |
| coluna | Falta | RecebimentoItensTela.tsx:77 | comLotes |  |
| coluna | Un | RecebimentoItensTela.tsx:77 | sempre |  |
| coluna | Chegou agora Chegou | RecebimentoItensTela.tsx:77 | sempre |  |
| coluna | Série(s) | RecebimentoItensTela.tsx:77 | algumComSerie |  |
| coluna | Situação | RecebimentoItensTela.tsx:77 | sempre |  |
| campo | input {`Quantidade que chegou de ${l.item.nome}`} | RecebimentoItensTela.tsx:89 | disabled={desligado} |  |
| campo | input "SN1, SN2…" | RecebimentoItensTela.tsx:96 | algumComSerie E levaSerie(l.item) E disabled={desligado} |  |
| botão ou clique | div: Pedido — ` · ${fornecedor}` — ` · ${p.numero_oc}` · Fornecedor: · `coletado em ${dataBr(p.coletado_em)}`… | RecebimentoItensTela.tsx:182 | sempre |  |
| botão ou clique | BotaoFechar: [onClick={onClose}] | RecebimentoItensTela.tsx:186 | sempre |  |
| aviso ou selo | Não foi possível ler o pedido inteiro ( ). O que aparece abaixo é só o que a fila já tinha; feche e abra de n… | RecebimentoItensTela.tsx:194 | lido?.erro |  |
| aviso ou selo | Esta entrega já foi recebida ` em ${dataBr(atual.data_recebimento_real)}` . Atualize a fila. | RecebimentoItensTela.tsx:195 | jaRecebida |  |
| coluna | Código | RecebimentoItensTela.tsx:205 | NÃO (lista.itens.length === 0) |  |
| coluna | Item | RecebimentoItensTela.tsx:205 | NÃO (lista.itens.length === 0) |  |
| coluna | Quantidade | RecebimentoItensTela.tsx:205 | NÃO (lista.itens.length === 0) |  |
| coluna | Un | RecebimentoItensTela.tsx:205 | NÃO (lista.itens.length === 0) |  |
| aviso ou selo | Recebida ` em ${dataBr(e.data_recebimento_real)}` | RecebimentoItensTela.tsx:232 | outras.length > 0 E e.situacao === 'recebida' |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | RecebimentoItensTela.tsx:261 | sempre |  |
| botão ou clique | Botao: Receber esta entrega este pedido [onClick={() => onReceber(p, atual \\|\\| entrega)}] | RecebimentoItensTela.tsx:263 | onReceber && !jaRecebida E disabled={receberDesligado \|\| !lido \|\| !!lido.erro} |  |

## src/RecebimentoEstoqueTela.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler o que já entrou no estoque por este pedido ( ). Feche a janela e tente de novo: sem essa… | RecebimentoEstoqueTela.tsx:19 | erro |  |
| aviso ou selo | Este pedido já pôs material no estoque. No recebimento completo, informe em "Chegou" o total desta entrega, c… | RecebimentoEstoqueTela.tsx:20 | linhas.some((l) => l.jaEntrou > 0) |  |
| aviso ou selo | <Faixa tom="erro"> | RecebimentoEstoqueTela.tsx:21 | aviso |  |
| campo | input {`Unidades de estoque em cada unidade comprada de ${l.nome}`} | RecebimentoEstoqueTela.tsx:35 | NÃO (l.fora) E l.itemId E item?.controla E disabled={desligado} |  |
| botão ou clique | Botao: Embalagem de [onClick={() => onEscolher(l.indice, { fator: String(item.embalagem)…] | RecebimentoEstoqueTela.tsx:39 | NÃO (l.fora) E l.itemId E item?.controla E item.embalagem > 1 && l.fator !== item.embalagem E disabled={desligado} |  |
| botão ou clique | BuscaCadastro: "Qual item do cadastro é este?" [onEscolher={(s) => { if (s.tipo !== 'item') { setAviso('Escol… | RecebimentoEstoqueTela.tsx:44 | NÃO (l.fora) E NÃO (l.itemId) |  |
| botão ou clique | Botao: Não é de estoque [onClick={() => onEscolher(l.indice, { fora: true })}] | RecebimentoEstoqueTela.tsx:52 | !l.fora && !l.jaEntrou E disabled={desligado} |  |
| botão ou clique | Botao: Trocar o item [onClick={() => { setBuscas((b) => ({ ...b, [l.indice]: '' })); onEs…] | RecebimentoEstoqueTela.tsx:53 | !l.jaEntrou && (l.fora \|\| l.itemId) E disabled={desligado} |  |

## src/RecebidosDoDiaTela.tsx (27)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', aba: 'recebimento', chave: 'dia', padrao: 'hoje', validar: (v) => di… | RecebidosDoDiaTela.tsx:26 | sempre |  |
| botão ou clique | Botao: Hoje [onClick={() => setDiaFiltro('hoje')}] | RecebidosDoDiaTela.tsx:70 | sempre |  |
| botão ou clique | Botao: Ontem [onClick={() => setDiaFiltro(diaAnterior(hoje))}] | RecebidosDoDiaTela.tsx:71 | sempre |  |
| campo | input "Escolher o dia" | RecebidosDoDiaTela.tsx:72 | sempre |  |
| botão ou clique | Botao: Imprimir a lista do dia [onClick={() => { if (!imprimirRecebidos(lista, dia)) alert(JANELA_B…] | RecebidosDoDiaTela.tsx:75 | disabled={!lista.length} |  |
| impressão ou planilha | imprimirRecebidos | RecebidosDoDiaTela.tsx:77 | sempre |  |
| mensagem | JANELA_BLOQUEADA | RecebidosDoDiaTela.tsx:77 | se !imprimirRecebidos(lista, dia) |  |
| aviso ou selo | `A lista está incompleta: ${lido.erro}.` `Não foi possível ler o que foi recebido neste dia (${lido.erro}). I… | RecebidosDoDiaTela.tsx:81 | lido?.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | RecebidosDoDiaTela.tsx:81 | lido?.erro |  |
| aviso ou selo | Não foi possível ler as OPs dos pedidos ( ): a etiqueta das compras de OP sai com "Quem separa a OP — confira… | RecebidosDoDiaTela.tsx:85 | lido?.erroOps |  |
| coluna | Hora | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| coluna | Pedido | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| coluna | Fornecedor | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| coluna | NF | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| coluna | O que chegou | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| coluna | Situação | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| coluna | Quem registrou | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| coluna | Ação | RecebidosDoDiaTela.tsx:98 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[x.situacao]} ponto={false}> | RecebidosDoDiaTela.tsx:108 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| botão ou clique | Botao: Ver pedido [onClick={() => onVerPedido(x.pedidoId!, x.numeroPedido)}] | RecebidosDoDiaTela.tsx:111 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) E x.pedidoId |  |
| botão ou clique | Botao: Etiqueta [onClick={() => { if (!imprimirEtiquetas(etiquetaDe(x))) alert(JANEL…] | RecebidosDoDiaTela.tsx:112 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| impressão ou planilha | imprimirEtiquetas | RecebidosDoDiaTela.tsx:112 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) |  |
| mensagem | JANELA_BLOQUEADA | RecebidosDoDiaTela.tsx:112 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) E se !imprimirEtiquetas(etiquetaDe(x)) |  |
| botão ou clique | Botao: Fotos ( ) [onClick={() => setFotosDe(x)}] | RecebidosDoDiaTela.tsx:113 | NÃO (!lido \|\| lido.dia !== dia) E NÃO (!lista.length) E x.fotos.length > 0 |  |
| botão ou clique | div: Fotos — · NF — [onClick={(e) => { if (e.target === e.currentTarget) setFotosDe(null…] | RecebidosDoDiaTela.tsx:124 | fotosDe |  |
| botão ou clique | Botao: "Fechar" [onClick={() => setFotosDe(null)}] | RecebidosDoDiaTela.tsx:128 | fotosDe |  |
| link | (sem texto) | RecebidosDoDiaTela.tsx:133 | fotosDe |  |

## src/RetornosDePatio.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | (window).__acnDeepLink = { vistoriaRetorno: id } | RetornosDePatio.tsx:23 | sempre |  |
| aviso ou selo | Não foi possível ler as saídas da vistoria ( ). Isso não quer dizer que não haja nada em campo. | RetornosDePatio.tsx:48 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | RetornosDePatio.tsx:48 | erro |  |
| coluna | Placa / modelo | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 |  |
| coluna | Serviço | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 |  |
| coluna | Documento | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 |  |
| coluna | Destino | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 |  |
| coluna | Saída | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 |  |
| coluna | Previsão de retorno | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 |  |
| coluna | Ação | RetornosDePatio.tsx:56 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 |  |
| aviso ou selo | sem previsão | RetornosDePatio.tsx:67 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 E NÃO (v.previsao_retorno) |  |
| aviso ou selo | atrasado | RetornosDePatio.tsx:68 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 E retornoAtrasado(v, hoje) |  |
| botão ou clique | Botao: Registrar retorno [onClick={() => irParaRetornoNaVistoria(v.id)}] | RetornosDePatio.tsx:70 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 |  |
| link e endereço | irParaRetornoNaVistoria(v.id) | RetornosDePatio.tsx:70 | NÃO (carregando && lista.length === 0) E NÃO (!erro && lista.length === 0) E lista.length > 0 |  |

## src/ChegadaDeItens.tsx (17)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | liberadas.length ? `Chegada registrada. A Engenharia foi avisada: ${liberadas.map((x: Livre) => x.demanda.tit… | ChegadaDeItens.tsx:70 | sempre |  |
| botão ou clique | div: Chegada de itens — Fornecedor a definir · Informe quantas unidades de cada item já chegaram, mesmo que o… | ChegadaDeItens.tsx:81 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | ChegadaDeItens.tsx:85 | disabled={salvando} |  |
| aviso ou selo | Informe quantas unidades de cada item já chegaram, mesmo que o resto do pedido ainda não tenha vindo. Isso nã… | ChegadaDeItens.tsx:89 | sempre |  |
| aviso ou selo | Esta OC já está Recebida: todos os itens contam como chegados. | ChegadaDeItens.tsx:93 | recebida |  |
| aviso ou selo | Não foi possível ler a compra ( ). Nada foi alterado. | ChegadaDeItens.tsx:94 | estado.erro |  |
| coluna | Item | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) |  |
| coluna | Pedido | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) |  |
| coluna | Entrega do fornecedor | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) E varias |  |
| coluna | Chegou | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) |  |
| coluna | Quem espera | ChegadaDeItens.tsx:98 | NÃO (estado.carregando) |  |
| aviso ou selo | Chegou (entrega de ) | ChegadaDeItens.tsx:108 | NÃO (estado.carregando) E pelaEntrega(it) |  |
| campo | input "0" | ChegadaDeItens.tsx:109 | NÃO (estado.carregando) E disabled={recebida \|\| salvando \|\| !!pelaEntrega(it)} |  |
| aviso ou selo | Engenharia espera | ChegadaDeItens.tsx:114 | NÃO (estado.carregando) E espera.length |  |
| aviso ou selo | <Faixa tom="erro"> | ChegadaDeItens.tsx:122 | erro |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ChegadaDeItens.tsx:125 | disabled={salvando} |  |
| botão ou clique | Botao: Gravando… Registrar chegada [onClick={salvar}] | ChegadaDeItens.tsx:126 | disabled={salvando \|\| recebida \|\| !mudou.length \|\| invalido \|\| !!estado.erro} |  |

