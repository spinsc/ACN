# Inventário: etapa 16, a janela da licitação

Feito sobre `origin/main` 9e8065bf. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/LicitacaoJanela.tsx (180)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'acn:licitacao-contatos-abrir' | LicitacaoJanela.tsx:75 | sempre |  |
| chega de fora | 'acn:undo-restaurado' | LicitacaoJanela.tsx:82 | sempre |  |
| mensagem | mensagemContatoDaLicitacao(conferencia) | LicitacaoJanela.tsx:102 | se !conferencia.ok |  |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:115 | se editandoId E se error |  |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:125 | se error |  |
| mensagem | 'Este é o único contato completo da licitação, e o contato do cliente é obrigatório. Cadastre outro contato (… | LicitacaoJanela.tsx:135 | se licitacaoTemContato(contatos) && !licitacaoTemContato(contatos.filter((c) => c.id !== id)) |  |
| pergunta | 'Remover este contato?' | LicitacaoJanela.tsx:138 | sempre |  |
| campo | CampoRotulado | LicitacaoJanela.tsx:163 | sempre |  |
| campo | input "Nome" | LicitacaoJanela.tsx:164 | sempre |  |
| campo | CampoRotulado | LicitacaoJanela.tsx:166 | sempre |  |
| campo | select {id} | LicitacaoJanela.tsx:167 | sempre |  |
| campo | CampoRotulado | LicitacaoJanela.tsx:173 | sempre |  |
| campo | input "email@exemplo.com" | LicitacaoJanela.tsx:174 | sempre |  |
| botão ou clique | Botao: Adicionar [onClick={addTelefone}] | LicitacaoJanela.tsx:179 | sempre |  |
| campo | CampoTelefone "(11) 99999-9999" | LicitacaoJanela.tsx:183 | sempre |  |
| campo | select {`Tipo do telefone ${i + 1}`} | LicitacaoJanela.tsx:185 | sempre |  |
| botão ou clique | Botao: "Remover telefone" [onClick={async ()=>{ if (!await confirmarRemocao('este telefone')) …] | LicitacaoJanela.tsx:189 | (form.telefones\|\|[]).length > 1 |  |
| pergunta | 'este telefone' | LicitacaoJanela.tsx:189 | (form.telefones\|\|[]).length > 1 |  |
| campo | RichTextInput "Observações... (selecione um trecho pra formatar)" | LicitacaoJanela.tsx:196 | sempre |  |
| botão ou clique | Botao: Salvar Adicionar [onClick={salvar}] | LicitacaoJanela.tsx:200 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={() => { setAdicionando(false); setEditandoId(null); setFor…] | LicitacaoJanela.tsx:203 | sempre |  |
| botão ou clique | Botao: CONTATOS DO PROCESSO * `(${contatos.length})` [onClick={() => setExpandido(e => !e)}] | LicitacaoJanela.tsx:213 | sempre |  |
| aviso ou selo | contato obrigatório | LicitacaoJanela.tsx:217 | !loading && !erroLeitura && !licitacaoTemContato(contatos) |  |
| botão ou clique | Botao: Contato [onClick={() => { setAdicionando(true); setEditandoId(null); setForm…] | LicitacaoJanela.tsx:220 | expandido && !adicionando && !editandoId |  |
| aviso ou selo | Não foi possível ler os contatos ( ). Isso não quer dizer que não haja contato cadastrado. | LicitacaoJanela.tsx:233 | expandido E erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={fetchContatos}] | LicitacaoJanela.tsx:233 | expandido E erroLeitura |  |
| aviso ou selo | <Selo familia="info" ponto={false}> | LicitacaoJanela.tsx:243 | expandido E NÃO (editandoId === c.id) E c.tipo_contato |  |
| link | {`mailto:${c.email}`} | LicitacaoJanela.tsx:247 | expandido E NÃO (editandoId === c.id) E c.email |  |
| botão ou clique | Botao: "Editar contato" [onClick={() => iniciarEdicao(c)}] | LicitacaoJanela.tsx:267 | expandido E NÃO (editandoId === c.id) |  |
| botão ou clique | Botao: "Remover contato" [onClick={() => excluir(c.id)}] | LicitacaoJanela.tsx:268 | expandido E NÃO (editandoId === c.id) |  |
| mensagem | 'Não foi possível inserir a imagem: ' + erro | LicitacaoJanela.tsx:370 | se erro \|\| !html |  |
| pergunta | 'Quantas linhas?' | LicitacaoJanela.tsx:379 | sempre |  |
| pergunta | 'Quantas colunas?' | LicitacaoJanela.tsx:381 | sempre |  |
| mensagem | 'Posicione o cursor dentro de uma tabela para excluí-la.' | LicitacaoJanela.tsx:403 | se !tabela \|\| !editorRef.current?.contains(tabela) |  |
| pergunta | 'Excluir esta tabela? Esta ação não pode ser desfeita.' | LicitacaoJanela.tsx:406 | sempre |  |
| campo | input "Escolher a cor do texto" | LicitacaoJanela.tsx:440 | sempre |  |
| campo | input "Escolher a cor do destaque" | LicitacaoJanela.tsx:444 | sempre |  |
| pergunta | 'URL do link:' | LicitacaoJanela.tsx:449 | sempre |  |
| campo | input | LicitacaoJanela.tsx:454 | sempre |  |
| botão ou clique | Botao: "Salvar agora" [onClick={salvarAgora}] | LicitacaoJanela.tsx:467 | disabled={salvando} |  |
| botão ou clique | div: [onPaste={handlePaste}] | LicitacaoJanela.tsx:471 | sempre |  |
| chega de fora | 'acn:undo-restaurado' | LicitacaoJanela.tsx:523 | sempre |  |
| mensagem | 'Erro: ' + erroDoc.message | LicitacaoJanela.tsx:544 | se uploadFiles.length === 0 && uploadDesc.trim() E se erroDoc |  |
| mensagem | 'Estes arquivos NÃO foram anexados: ' + falhas.join('; ') + '.' | LicitacaoJanela.tsx:564 | se falhas.length |  |
| mensagem | 'Você não tem permissão para excluir arquivos.' | LicitacaoJanela.tsx:576 | se !podeExcluir |  |
| pergunta | 'Remover este registro?' | LicitacaoJanela.tsx:577 | sempre |  |
| campo | input | LicitacaoJanela.tsx:587 | sempre |  |
| campo | input "Descrição / legenda (opcional)" | LicitacaoJanela.tsx:592 | sempre |  |
| botão ou clique | Botao: Salvando... Adicionar [onClick={salvar}] | LicitacaoJanela.tsx:594 | disabled={salvando\|\|(uploadFiles.length===0&&!uploadDesc.trim())} |  |
| aviso ou selo | Não foi possível ler os documentos ( ). Isso não quer dizer que não haja nenhum. | LicitacaoJanela.tsx:598 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={fetchDocs}] | LicitacaoJanela.tsx:598 | erroLeitura |  |
| link | (sem texto) | LicitacaoJanela.tsx:605 | d.url |  |
| botão ou clique | Botao: "Remover documento" [onClick={()=>excluir(d)}] | LicitacaoJanela.tsx:614 | podeExcluir |  |
| mensagem | 'Este parceiro já está na lista.' | LicitacaoJanela.tsx:651 | se parceiros.some((p) => p.nome.trim().toLowerCase() === n.toLowerCase()) |  |
| mensagem | error.code === '23505' ? 'Este parceiro já está na lista.' : 'Não foi possível adicionar o parceiro: ' + erro… | LicitacaoJanela.tsx:656 | se error |  |
| pergunta | `Remover o parceiro "${p.nome}" desta licitação?\n\nAs formações de preços dele continuam na licitação; só de… | LicitacaoJanela.tsx:661 | sempre |  |
| mensagem | 'Não foi possível remover o parceiro: ' + error.message | LicitacaoJanela.tsx:663 | se error |  |
| aviso ou selo | Vencedor | LicitacaoJanela.tsx:675 | p.vencedor |  |
| botão ou clique | Botao: {`Remover o parceiro ${p.nome}`} [onClick={() => remover(p)}] | LicitacaoJanela.tsx:676 | sempre |  |
| aba ou filtro | Chips {[...parceiros.map((p) => ({ id: p.id, rotulo: p.nome })), { id: 'direta', rotulo: 'Venda direta (sem p… | LicitacaoJanela.tsx:682 | ehVencida && parceiros.length > 0 |  |
| campo | input "Nome do parceiro" | LicitacaoJanela.tsx:687 | sempre |  |
| botão ou clique | Botao: Adicionar parceiro [onClick={adicionar}] | LicitacaoJanela.tsx:689 | disabled={salvando \|\| !nome.trim()} |  |
| chega de fora | 'acn:formacao-salva' | LicitacaoJanela.tsx:725 | sempre |  |
| mensagem | 'Não foi possível ligar a formação ao parceiro: ' + error.message | LicitacaoJanela.tsx:733 | se error |  |
| aviso ou selo | Parceiro vencedor | LicitacaoJanela.tsx:762 | parceiro?.vencedor |  |
| campo | select {`parc-${raizId}`} | LicitacaoJanela.tsx:767 | porParceiro |  |
| coluna | Lote | LicitacaoJanela.tsx:776 | sempre |  |
| coluna | Valor unitário | LicitacaoJanela.tsx:777 | sempre |  |
| coluna | Valor do lote | LicitacaoJanela.tsx:778 | sempre |  |
| pergunta | 'Há alterações neste formulário que ainda não foram salvas.\nFechar mesmo assim?' | LicitacaoJanela.tsx:882 | retratoDoForm(formEdit) !== formSalvoRef.current |  |
| mensagem | 'Não foi possível gravar o parceiro vencedor: ' + erroV | LicitacaoJanela.tsx:972 | se erroV |  |
| chega de fora | 'mousemove' | LicitacaoJanela.tsx:1006 | sempre |  |
| chega de fora | 'mouseup' | LicitacaoJanela.tsx:1007 | sempre |  |
| chega de fora | 'acn:undo-restaurado' | LicitacaoJanela.tsx:1051 | sempre |  |
| mensagem | `Não foi possível conferir os contatos da licitação (${r.erro}). Tente de novo.` | LicitacaoJanela.tsx:1118 | se r.erro |  |
| mensagem | mensagemLicitacaoSemContato(acao) | LicitacaoJanela.tsx:1120 | se !licitacaoTemContato(r.contatos) |  |
| mensagem | `${rotulo}: ano fora da faixa (${ANO_MIN}–${ANO_MAX}). Confira se não sobrou um dígito a mais.` | LicitacaoJanela.tsx:1138 | se dataForaDeFaixa(formEdit[campo]) |  |
| mensagem | 'Erro ao salvar: ' + msgErroSalvar | LicitacaoJanela.tsx:1163 | se msgErroSalvar |  |
| mensagem | 'O envio do arquivo "' + primeiroAnexoNome + '" falhou: ' + motivoDoUltimoEnvio() + '\n\nO andamento NÃO foi … | LicitacaoJanela.tsx:1187 | se novoAnexoFiles.length > 0 E se !primeiroAnexoUrl |  |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:1197 | se error |  |
| mensagem | 'O andamento foi gravado, mas estes arquivos NÃO foram anexados: ' + falhasExtras.join('; ') + '.' | LicitacaoJanela.tsx:1214 | se falhasExtras.length |  |
| mensagem | 'Só quem escreveu a atualização (ou a equipe DEV) pode editá-la.' | LicitacaoJanela.tsx:1242 | se alvo && !podeEditarAtualizacao(currentUser, alvo.criado_por_nome, alvo.criado_por) |  |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:1247 | se error |  |
| mensagem | 'Você não tem permissão para excluir arquivos.' | LicitacaoJanela.tsx:1265 | se !podeExcluirAnexos |  |
| pergunta | 'Remover este registro?' | LicitacaoJanela.tsx:1266 | sempre |  |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:1287 | se uploadFiles.length === 0 && uploadDesc.trim() E se error |  |
| mensagem | 'Estes arquivos NÃO foram anexados: ' + falhas.join('; ') + '.' | LicitacaoJanela.tsx:1309 | se falhas.length |  |
| mensagem | 'Você não tem permissão para excluir arquivos.' | LicitacaoJanela.tsx:1322 | se !podeExcluirAnexos |  |
| pergunta | 'Remover este registro?' | LicitacaoJanela.tsx:1323 | sempre |  |
| mensagem | 'Escolha o parceiro vencedor (ou "Venda direta") antes de confirmar.' | LicitacaoJanela.tsx:1333 | se exigeVencedor && !vencedorSel |  |
| mensagem | 'Não foi possível ler o histórico da licitação antes de mudar o status (' + (erroLerHist?.message \|\| 'regis… | LicitacaoJanela.tsx:1341 | se erroLerHist \|\| !atualHist |  |
| mensagem | 'Não foi possível mudar o status para "' + novoStatus + '": ' + erroStatus | LicitacaoJanela.tsx:1347 | se erroStatus |  |
| mensagem | 'A licitação foi marcada como Vencida, mas o parceiro vencedor NÃO foi gravado (' + erroV + '). Escolha de no… | LicitacaoJanela.tsx:1353 | se exigeVencedor E se erroV |  |
| mensagem | 'Não foi possível salvar o EPP: ' + erro | LicitacaoJanela.tsx:1381 | se erro |  |
| mensagem | 'Não foi possível salvar a temperatura: ' + erro | LicitacaoJanela.tsx:1395 | se erro |  |
| mensagem | 'Não foi possível salvar o marcador "' + m + '": ' + erro | LicitacaoJanela.tsx:1412 | se erro |  |
| mensagem | 'Não foi possível conferir as OPs desta licitação\nTente de novo em instantes.' | LicitacaoJanela.tsx:1450 | se ja === null |  |
| pergunta | `Esta licitação já tem ${txt}.\n\nLançar mais uma OP para a mesma licitação?` | LicitacaoJanela.tsx:1454 | se ja.length |  |
| mensagem | `A OP ${base} foi criada\nMas não deu para registrar no histórico da licitação${errLer ? ` (${errLer.message}… | LicitacaoJanela.tsx:1479 | se errLer \|\| !atual |  |
| mensagem | `A OP ${base} foi criada\nMas não deu para registrar no histórico da licitação (${error.message}).` | LicitacaoJanela.tsx:1484 | se error |  |
| aviso ou selo | <Selo key={n} familia="ok" ponto={false}> | LicitacaoJanela.tsx:1494 | opsDaLicit.length > 0 |  |
| mensagem | 'Não foi possível conferir se esta licitação já tem ata ou contrato. Tente de novo em instantes.' | LicitacaoJanela.tsx:1519 | se ['Vencida','Finalizada'].includes(s) && !instrumentosLidos |  |
| pergunta | `Voltar de "${s}" para "${anterior}"?` | LicitacaoJanela.tsx:1520 | sempre |  |
| botão ou clique | Botao: Restaurar [onClick={() => setMinimized(false)}] | LicitacaoJanela.tsx:1534 | se minimized |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | LicitacaoJanela.tsx:1535 | se minimized |  |
| janela | "modal-overlay acn-lic-overlay acn-lic-ov-card" | LicitacaoJanela.tsx:1543 | sempre |  |
| botão ou clique | Botao: "Copiar o link desta licitação" [onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'licitaca…] | LicitacaoJanela.tsx:1560 | sempre |  |
| link e endereço | copiarLinkDoRegistroComAviso('licitacoes', 'licitacao', licit.id, 'da licitação') | LicitacaoJanela.tsx:1560 | sempre |  |
| botão ou clique | Botao: "Minimizar" [onClick={() => setMinimized(true)}] | LicitacaoJanela.tsx:1561 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={fecharModal}] | LicitacaoJanela.tsx:1562 | sempre |  |
| botão ou clique | Botao: EPP [onClick={() => alternarEpp()}] | LicitacaoJanela.tsx:1571 | sempre |  |
| botão ou clique | button: {`${t.label}${sel ? ' (clique de novo para limpar)' : ''}`} [onClick={() => trocarTemperatura(t.v)}] | LicitacaoJanela.tsx:1579 | sempre |  |
| botão ou clique | Botao: {AJUDA_MARCADOR[m]} [onClick={() => toggleMarcador(m)}] | LicitacaoJanela.tsx:1589 | sempre |  |
| campo | CampoRotulado | LicitacaoJanela.tsx:1602 | sempre |  |
| campo | select {id} | LicitacaoJanela.tsx:1603 | disabled={herdadoTravado} |  |
| campo | CampoRotulado | LicitacaoJanela.tsx:1608 | sempre |  |
| campo | select {id} | LicitacaoJanela.tsx:1609 | sempre |  |
| campo | CampoRotulado | LicitacaoJanela.tsx:1613 | sempre |  |
| campo | select {id} | LicitacaoJanela.tsx:1614 | sempre |  |
| campo | FInput {formEdit.numero} | LicitacaoJanela.tsx:1621 | sempre |  |
| botão ou clique | Botao: "Abrir a página desta ata ou contrato" [onClick={() => aoAbrirInstrumento?.(i)}] | LicitacaoJanela.tsx:1632 | (ehVencida \|\| s === 'Finalizada' \|\| herdadoTravado) E NÃO (!instrumentosLidos) E NÃO (!herdadoTravado) |  |
| aviso ou selo | <Selo familia={familiaDaVigencia(i, hojeISO())}> | LicitacaoJanela.tsx:1634 | (ehVencida \|\| s === 'Finalizada' \|\| herdadoTravado) E NÃO (!instrumentosLidos) E NÃO (!herdadoTravado) E i.situacao === 'em_vigor' |  |
| aviso ou selo | suspenso Suspenso Encerrado | LicitacaoJanela.tsx:1635 | (ehVencida \|\| s === 'Finalizada' \|\| herdadoTravado) E NÃO (!instrumentosLidos) E NÃO (!herdadoTravado) E NÃO (i.situacao === 'em_vigor') |  |
| botão ou clique | Botao: Cadastrar ata ou contrato [onClick={aoCadastrarInstrumento}] | LicitacaoJanela.tsx:1642 | (ehVencida \|\| s === 'Finalizada' \|\| herdadoTravado) E aoCadastrarInstrumento && (ehVencida \|\| s === 'Finalizada') && instrumentosLidos |  |
| campo | CampoRotulado | LicitacaoJanela.tsx:1650 | ehVencida |  |
| campo | select {id} | LicitacaoJanela.tsx:1656 | ehVencida E disabled={herdadoTravado} |  |
| campo | FInput {formEdit.nome_projeto} | LicitacaoJanela.tsx:1666 | sempre |  |
| campo | FInput {formEdit.orgao} | LicitacaoJanela.tsx:1670 | sempre |  |
| campo | FInput {formEdit.valor_estimado} | LicitacaoJanela.tsx:1671 | verValores |  |
| campo | SelectMultiplo "—" | LicitacaoJanela.tsx:1674 | sempre |  |
| campo | CampoRotulado | LicitacaoJanela.tsx:1677 | sempre |  |
| campo | select {id} | LicitacaoJanela.tsx:1678 | sempre |  |
| campo | FInput {formEdit.data_limite_proposta} | LicitacaoJanela.tsx:1693 | sempre |  |
| campo | FInput {formEdit.data_disputa} | LicitacaoJanela.tsx:1694 | sempre |  |
| campo | FInput "Ex.: 30 dias após o empenho" | LicitacaoJanela.tsx:1695 | disabled={herdadoTravado} |  |
| botão ou clique | Botao: HISTÓRICO ( ) [onClick={() => setHistoricoExpandido(e => !e)}] | LicitacaoJanela.tsx:1705 | (licit.historico\|\|[]).length > 0 |  |
| campo | RichTextInput "Descreva o andamento... @Nome para mencionar, selecione um trecho pra formatar" | LicitacaoJanela.tsx:1742 | sempre |  |
| campo | input | LicitacaoJanela.tsx:1748 | sempre |  |
| botão ou clique | Botao: "Tirar os arquivos escolhidos" [onClick={() => { setNovoAnexoFiles([]); if(novoAnexoRef.current) no…] | LicitacaoJanela.tsx:1755 | novoAnexoFiles.length > 0 |  |
| botão ou clique | Botao: Salvando... Registrar [onClick={salvarAndamento}] | LicitacaoJanela.tsx:1760 | disabled={salvandoAndamento\|\|(!novoText.trim()&&novoAnexoFiles.length===0)} |  |
| campo | RichTextInput {editandoDocTexto} | LicitacaoJanela.tsx:1771 | editandoDocId === d.id |  |
| botão ou clique | Botao: Salvar Nota [onClick={salvarEdicaoAndamento}] | LicitacaoJanela.tsx:1774 | editandoDocId === d.id |  |
| botão ou clique | Botao: Cancelar [onClick={() => { setEditandoDocId(null); setEditandoDocTexto(''); }}] | LicitacaoJanela.tsx:1777 | editandoDocId === d.id |  |
| link | Arquivo | LicitacaoJanela.tsx:1790 | NÃO (editandoDocId === d.id) E d.anexo_url |  |
| botão ou clique | Botao: "Editar" [onClick={() => { setEditandoDocId(d.id); setEditandoDocTexto(d.cont…] | LicitacaoJanela.tsx:1804 | editandoDocId !== d.id && podeEditarAtualizacao(currentUser, d.criado_por_nome, d.criado_por) |  |
| botão ou clique | Botao: "Remover registro" [onClick={() => excluirAndamentoDoc(d.id,'licitacao_documentos')}] | LicitacaoJanela.tsx:1808 | podeExcluirAnexos |  |
| aviso ou selo | Não foi possível ler o andamento ( ). Isso não quer dizer que não haja atualização ; o que aparece é da últim… | LicitacaoJanela.tsx:1834 | erroAndamento |  |
| botão ou clique | Botao: Tentar de novo [onClick={fetchAndamento}] | LicitacaoJanela.tsx:1834 | erroAndamento |  |
| aviso ou selo | Não foi possível ler a Área Livre ( ). Ela fica fechada para não correr o risco de apagar o texto das outras … | LicitacaoJanela.tsx:1842 | areasLivres === null && erroAreas |  |
| janela ou peça | ModalSolicitarCompra: [onClose={() => setModalCompraAberto(false)}] | LicitacaoJanela.tsx:1857 | modalCompraAberto |  |
| janela ou peça | NovaOpOsModal: [onClose={() => setNovaOpAberta(false)}] | LicitacaoJanela.tsx:1872 | novaOpAberta |  |
| botão ou clique | Botao: Emitir Pedido de Compra [onClick={emitirPedidoCompra}] | LicitacaoJanela.tsx:1883 | showAcoesVencida E NÃO (pedidoEmitido) |  |
| botão ou clique | Botao: Lançar OP [onClick={lancarOp}] | LicitacaoJanela.tsx:1887 | showAcoesVencida |  |
| botão ou clique | Botao: Contrato e Entregas — registrar pedidos e gerar OPs [onClick={() => { setTabDir('entregas'); if (modoS… | LicitacaoJanela.tsx:1891 | showAcoesVencida |  |
| botão ou clique | Botao: Fechar [onClick={fecharModal}] | LicitacaoJanela.tsx:1894 | showAcoesVencida |  |
| aba ou filtro | Chips {[...parceiros.map((p) => ({ id: p.id, rotulo: p.nome })), { id: 'direta', rotulo: 'Venda direta (sem p… | LicitacaoJanela.tsx:1908 | confirmStatus E confirmStatus === 'Vencida' && parceiros.length > 0 |  |
| campo | RichTextInput "Observação (opcional)... (selecione um trecho pra formatar)" | LicitacaoJanela.tsx:1912 | confirmStatus |  |
| botão ou clique | Botao: ... Confirmar [onClick={() => mudarStatus(confirmStatus)}] | LicitacaoJanela.tsx:1916 | confirmStatus E disabled={salvando \|\| (confirmStatus === 'Vencida' && parceiros.length > 0 && !vencedorSel)} |  |
| botão ou clique | Botao: Cancelar [onClick={() => { setConfirmStatus(null); setObsEncerramento(''); se…] | LicitacaoJanela.tsx:1919 | confirmStatus |  |
| botão ou clique | Botao: Salvando... Salvar Alterações [onClick={salvarForm}] | LicitacaoJanela.tsx:1932 | !showAcoesVencida && !confirmStatus E disabled={salvandoForm} |  |
| botão ou clique | Botao: Lançar OP [onClick={lancarOp}] | LicitacaoJanela.tsx:1939 | !showAcoesVencida && !confirmStatus E ehVencida |  |
| botão ou clique | Botao: [onClick={() => setConfirmStatus(btnProximo.next)}] | LicitacaoJanela.tsx:1945 | !showAcoesVencida && !confirmStatus E btnProximo |  |
| campo | select "" | LicitacaoJanela.tsx:1953 | !showAcoesVencida && !confirmStatus E s === 'Em Andamento' && isAnalista |  |
| botão ou clique | Botao: Voltar Fase (para ) [onClick={voltarFase}] | LicitacaoJanela.tsx:1964 | !showAcoesVencida && !confirmStatus E statusAnterior() E disabled={salvando} |  |
| botão ou clique | Botao: Excluir [onClick={onExcluir}] | LicitacaoJanela.tsx:1973 | !showAcoesVencida && !confirmStatus E podeExcluirLicitacao(currentUser) |  |
| aba ou filtro | Abas {(ehVencida ? [...TABS_DIREITO, { key:'entregas', label:'📦 Contrato e Entregas' }] : TABS_DIREITO).map(… | LicitacaoJanela.tsx:1993 | sempre |  |
| botão ou clique | Botao: "Copiar o link desta licitação" [onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'licitaca…] | LicitacaoJanela.tsx:2002 | modoSplit === 'direita' |  |
| link e endereço | copiarLinkDoRegistroComAviso('licitacoes', 'licitacao', licit.id, 'da licitação') | LicitacaoJanela.tsx:2002 | modoSplit === 'direita' |  |
| botão ou clique | Botao: "Minimizar" [onClick={() => setMinimized(true)}] | LicitacaoJanela.tsx:2003 | modoSplit === 'direita' |  |
| botão ou clique | Botao: "Fechar" [onClick={fecharModal}] | LicitacaoJanela.tsx:2004 | modoSplit === 'direita' |  |
| campo | input | LicitacaoJanela.tsx:2063 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' |  |
| campo | input "Descrição / legenda (opcional)" | LicitacaoJanela.tsx:2070 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' |  |
| botão ou clique | Botao: Salvando... Adicionar [onClick={salvarDoc}] | LicitacaoJanela.tsx:2073 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E disabled={salvandoDoc\|\|(uploadFiles.length===0&&!uploadDesc.trim())} |  |
| aviso ou selo | Não foi possível ler os documentos desta categoria ( ). Isso não quer dizer que não haja nenhum. | LicitacaoJanela.tsx:2081 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E erroDocs |  |
| botão ou clique | Botao: Tentar de novo [onClick={fetchDocs}] | LicitacaoJanela.tsx:2081 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E erroDocs |  |
| link | (sem texto) | LicitacaoJanela.tsx:2091 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E d.url |  |
| botão ou clique | Botao: "Remover documento" [onClick={() => excluirDoc(d.id,'licitacao_documentos')}] | LicitacaoJanela.tsx:2104 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E podeExcluirAnexos |  |
| janela ou peça | ModalSolicitarAnalise: [onClose={() => setShowModalSolicitar(false)}] | LicitacaoJanela.tsx:2121 | showModalSolicitar |  |
| campo | input "0,00" | LicitacaoJanela.tsx:2147 | se type === 'money' |  |
| campo | input {placeholder} | LicitacaoJanela.tsx:2155 | disabled={disabled} |  |

## src/LicitacaoEntregas.tsx (70)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe ao menos a cidade e a UF.' | LicitacaoEntregas.tsx:71 | se !form.cidade?.trim() \|\| !form.uf |  |
| mensagem | recusaCep | LicitacaoEntregas.tsx:76 | se recusaCep |  |
| mensagem | `Não foi possível salvar o endereço: ${explicarErroDoBanco(error)}` | LicitacaoEntregas.tsx:84 | se error |  |
| mensagem | `Não foi possível salvar o endereço: ${SEM_LINHA}` | LicitacaoEntregas.tsx:85 | se !data?.length |  |
| mensagem | `Não foi possível salvar o endereço: ${explicarErroDoBanco(e)}` | LicitacaoEntregas.tsx:88 | sempre |  |
| pergunta | `Remover o endereço "${textoEndereco(e)}"?` | LicitacaoEntregas.tsx:94 | sempre |  |
| mensagem | `Não foi possível remover o endereço: ${explicarErroDoBanco(error)}` | LicitacaoEntregas.tsx:96 | se error |  |
| mensagem | `Não foi possível remover o endereço: ${SEM_LINHA}` | LicitacaoEntregas.tsx:97 | se !data?.length |  |
| botão ou clique | Botao: + Endereço [onClick={() => abrir(null)}] | LicitacaoEntregas.tsx:105 | editando === null && leu |  |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}> | LicitacaoEntregas.tsx:107 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | LicitacaoEntregas.tsx:107 | erroLeitura |  |
| botão ou clique | Botao: ✏️ [onClick={() => abrir(e)}] | LicitacaoEntregas.tsx:117 | NÃO (editando === e.id) |  |
| botão ou clique | Botao: 🗑 [onClick={() => remover(e)}] | LicitacaoEntregas.tsx:118 | NÃO (editando === e.id) |  |
| campo | input "Ex: Base Chapecó" | LicitacaoEntregas.tsx:125 | editando !== null |  |
| campo | input "Rua, número, complemento" | LicitacaoEntregas.tsx:127 | editando !== null |  |
| campo | input {form.cidade \|\| ''} | LicitacaoEntregas.tsx:131 | editando !== null |  |
| campo | select {form.uf \|\| ''} | LicitacaoEntregas.tsx:133 | editando !== null |  |
| campo | CampoCep | LicitacaoEntregas.tsx:137 | editando !== null |  |
| botão ou clique | Botao: Salvando... 💾 Salvar endereço [onClick={salvar}] | LicitacaoEntregas.tsx:141 | editando !== null E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(null)}] | LicitacaoEntregas.tsx:142 | editando !== null |  |
| mensagem | `Não foi possível ler a Formação de Preço: ${explicarErroDoBanco(erro)}` | LicitacaoEntregas.tsx:214 | se erro |  |
| mensagem | 'Esta licitação não tem Formação de Preço com itens para importar. Adicione os itens com "+ Item".' | LicitacaoEntregas.tsx:216 | se !c \|\| !Array.isArray(c.itens) \|\| c.itens.length === 0 |  |
| mensagem | `Não foi possível conferir os itens do contrato: ${explicarErroDoBanco(erroTem)}` | LicitacaoEntregas.tsx:220 | se erroTem |  |
| mensagem | 'Este contrato já tem itens (talvez outra pessoa os tenha importado agora). Nada foi importado; a tela foi at… | LicitacaoEntregas.tsx:221 | se jaTem?.length |  |
| mensagem | `Não foi possível importar os itens: ${explicarErroDoBanco(error)}` | LicitacaoEntregas.tsx:233 | se error |  |
| mensagem | `Não foi possível importar os itens: ${SEM_LINHA}` | LicitacaoEntregas.tsx:234 | se !data?.length |  |
| mensagem | `${linhas.length} item(ns) importado(s) de "${c.nome \|\| 'Formação'}" v${c.versao \|\| 1}.\n\nConfira a QUAN… | LicitacaoEntregas.tsx:235 | sempre |  |
| mensagem | `Não foi possível importar os itens: ${explicarErroDoBanco(e)}` | LicitacaoEntregas.tsx:238 | sempre |  |
| mensagem | 'Descreva o item.' | LicitacaoEntregas.tsx:250 | se f!.tipo === 'item' E se !f!.descricao?.trim() |  |
| mensagem | 'Informe a quantidade do aditivo (use negativo para supressão).' | LicitacaoEntregas.tsx:255 | se f!.tipo === 'aditivo' E se !n(f!.quantidade) |  |
| mensagem | 'Informe a quantidade do pedido.' | LicitacaoEntregas.tsx:261 | se f!.tipo === 'pedido' E se !(q > 0) |  |
| pergunta | `Este pedido (${fmtQ(q)}) é maior que o saldo do item (${fmtQ(saldo)}).\n\nSe houve aditivo, registre-o prime… | LicitacaoEntregas.tsx:264 | se f!.tipo === 'pedido' E q > saldo |  |
| mensagem | `Não foi possível salvar: ${explicarErroDoBanco(r.error)}` | LicitacaoEntregas.tsx:269 | se r?.error |  |
| mensagem | `Não foi possível salvar: ${SEM_LINHA}` | LicitacaoEntregas.tsx:270 | se !r?.data?.length |  |
| mensagem | `Não foi possível salvar: ${explicarErroDoBanco(e)}` | LicitacaoEntregas.tsx:273 | sempre |  |
| pergunta | `Este pedido já gerou a OP ${reg.opl}. Remover o pedido NÃO apaga a OP.\n\nRemover o pedido mesmo assim?` | LicitacaoEntregas.tsx:278 | tabela === 'licitacao_pedidos' && reg.opl |  |
| pergunta | pergunta \|\| `Remover ${descricao}?` | LicitacaoEntregas.tsx:279 | se tabela !== 'licitacao_pedidos' \|\| !reg.opl |  |
| mensagem | `Não foi possível remover: ${explicarErroDoBanco(error)}` | LicitacaoEntregas.tsx:281 | se error |  |
| mensagem | `Não foi possível remover: ${SEM_LINHA}` | LicitacaoEntregas.tsx:282 | se !data?.length |  |
| mensagem | `Foi criada uma ${String(tipo).toUpperCase()}, e não uma OP: o pedido continua sem OP. Se queria a OP, use "G… | LicitacaoEntregas.tsx:329 | se tipo && tipo !== 'op' |  |
| mensagem | 'A OP foi criada, mas não foi possível ligá-la ao pedido (a resposta veio sem o código dela). NÃO gere outra … | LicitacaoEntregas.tsx:333 | se !op?.id |  |
| mensagem | `A OP ${op.opl \|\| ''} foi criada, mas não foi possível ligá-la ao pedido: ${r.erro}. O pedido ainda aparece… | LicitacaoEntregas.tsx:337 | se !r.ok |  |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}> | LicitacaoEntregas.tsx:349 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | LicitacaoEntregas.tsx:349 | erroLeitura |  |
| botão ou clique | Botao: Importando... 📥 Importar itens da Formação de Preço [onClick={importar}] | LicitacaoEntregas.tsx:361 | !falhouTudo E itens.length === 0 E disabled={importando} |  |
| botão ou clique | Botao: + Item [onClick={() => setForm({ tipo:'item', unidade:'UN', quantidade_cont…] | LicitacaoEntregas.tsx:362 | !falhouTudo |  |
| campo | input "Ex: Item 1 — Adaptação viatura ostensiva" | LicitacaoEntregas.tsx:381 | F E F.tipo === 'item' |  |
| campo | input {F.unidade \|\| ''} | LicitacaoEntregas.tsx:382 | F E F.tipo === 'item' |  |
| campo | input {F.quantidade_contratada ?? ''} | LicitacaoEntregas.tsx:383 | F E F.tipo === 'item' |  |
| campo | input {F.quantidade ?? ''} | LicitacaoEntregas.tsx:388 | F E F.tipo === 'pedido' |  |
| campo | input {F.data \|\| ''} | LicitacaoEntregas.tsx:389 | F E F.tipo === 'pedido' |  |
| campo | input {F.prazo \|\| ''} | LicitacaoEntregas.tsx:390 | F E F.tipo === 'pedido' |  |
| campo | input {F.documento \|\| ''} | LicitacaoEntregas.tsx:391 | F E F.tipo === 'pedido' |  |
| campo | select {F.enderecoId \|\| ''} | LicitacaoEntregas.tsx:393 | F E F.tipo === 'pedido' |  |
| campo | input {F.observacao \|\| ''} | LicitacaoEntregas.tsx:397 | F E F.tipo === 'pedido' |  |
| campo | input "Ex: 3 ou -2" | LicitacaoEntregas.tsx:402 | F E F.tipo === 'aditivo' |  |
| campo | input {F.data \|\| ''} | LicitacaoEntregas.tsx:403 | F E F.tipo === 'aditivo' |  |
| campo | input {F.documento \|\| ''} | LicitacaoEntregas.tsx:404 | F E F.tipo === 'aditivo' |  |
| campo | input {F.observacao \|\| ''} | LicitacaoEntregas.tsx:405 | F E F.tipo === 'aditivo' |  |
| botão ou clique | Botao: Salvando... 💾 Salvar [onClick={salvarForm}] | LicitacaoEntregas.tsx:409 | F E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setForm(null)}] | LicitacaoEntregas.tsx:410 | F |  |
| botão ou clique | Botao: + Pedido [onClick={() => setForm({ tipo:'pedido', itemId:item.id, data:hoje()…] | LicitacaoEntregas.tsx:442 | sempre |  |
| botão ou clique | Botao: + Aditivo [onClick={() => setForm({ tipo:'aditivo', itemId:item.id, data:hoje(…] | LicitacaoEntregas.tsx:443 | sempre |  |
| botão ou clique | Botao: ✏️ [onClick={() => setForm({ tipo:'item', ...item })}] | LicitacaoEntregas.tsx:444 | sempre |  |
| botão ou clique | Botao: 🗑 [onClick={() => removerItem(item)}] | LicitacaoEntregas.tsx:445 | sempre |  |
| aviso ou selo | OP | LicitacaoEntregas.tsx:460 | p.opl |  |
| botão ou clique | Botao: 🏭 Gerar OP [onClick={() => gerarOp(p)}] | LicitacaoEntregas.tsx:461 | NÃO (p.opl) |  |
| botão ou clique | Botao: 🗑 [onClick={() => remover('licitacao_pedidos', p, 'este pedido')}] | LicitacaoEntregas.tsx:462 | sempre |  |
| botão ou clique | Botao: 🗑 [onClick={() => remover('licitacao_aditivos', a, 'este aditivo')}] | LicitacaoEntregas.tsx:473 | sempre |  |
| janela ou peça | NovaOpOsModal: [onClose={() => { setOpPara(null); carregar(); }}] | LicitacaoEntregas.tsx:485 | opPara |  |

