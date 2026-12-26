# Inventário: etapa 16, a janela da licitação

Feito sobre `origin/main` 9e8065bf. Tirado do código com `inventario.cjs`; destinos preenchidos e conferidos.

**Só desta tela:** `LicitacaoJanela.tsx`, `LicitacaoEntregas.tsx`. **Compartilhados que ela edita:** nenhum (`FAMILIA_STATUS_LICIT`, em `LicitacoesComum.tsx`, só é usada aqui).
**Telas em que aparece:** Licitações; abre também por Menções, Avisos, Calendário, Análises e busca geral, sempre pelo endereço.

Conferido em 26/12/2026 por comparação de 47 cenas entre a versão de antes e a nova (Aberta, Em Andamento, Vencida, Perdida, Suspensa e quem não vê valores; cada aba; contatos e histórico abertos; formulários de pedido, aditivo e item; confirmação da mudança): os mesmos botões, campos, opções, rótulos e textos em todas. E por uma segunda leitura (umas 80 funções, nenhuma perdida).

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| cabeçalho pintado com a cor da situação | cabeçalho branco, com a situação em etiqueta |
| marcador ligado em vermelho | azul com o certo: marcador não é alerta |
| botões do pé um embaixo do outro | lado a lado, o Salvar primeiro e o Excluir no fim |
| figurinhas nos botões de Contrato e Entregas | desenho do sistema, com o nome para o leitor de tela |
| marcadores em várias linhas no celular | uma linha que corre de lado |

## src/LicitacaoJanela.tsx (180)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'acn:licitacao-contatos-abrir' | LicitacaoJanela.tsx:75 | sempre | LicitacaoJanela.tsx:79 |
| chega de fora | 'acn:undo-restaurado' | LicitacaoJanela.tsx:82 | sempre | LicitacaoJanela.tsx:86 |
| mensagem | mensagemContatoDaLicitacao(conferencia) | LicitacaoJanela.tsx:102 | se !conferencia.ok | LicitacaoJanela.tsx:106 |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:115 | se editandoId E se error | LicitacaoJanela.tsx:114 |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:125 | se error | LicitacaoJanela.tsx:129 |
| mensagem | 'Este é o único contato completo da licitação, e o contato do cliente é obrigatório. Cadastre outro contato (… | LicitacaoJanela.tsx:135 | se licitacaoTemContato(contatos) && !licitacaoTemContato(contatos.filter((c) => c.id !== id)) | LicitacaoJanela.tsx:142 |
| pergunta | 'Remover este contato?' | LicitacaoJanela.tsx:138 | sempre | LicitacaoJanela.tsx:142 |
| campo | CampoRotulado | LicitacaoJanela.tsx:163 | sempre | LicitacaoJanela.tsx:168 |
| campo | input "Nome" | LicitacaoJanela.tsx:164 | sempre | LicitacaoJanela.tsx:168 |
| campo | CampoRotulado | LicitacaoJanela.tsx:166 | sempre | LicitacaoJanela.tsx:171 |
| campo | select {id} | LicitacaoJanela.tsx:167 | sempre | LicitacaoJanela.tsx:171 |
| campo | CampoRotulado | LicitacaoJanela.tsx:173 | sempre | LicitacaoJanela.tsx:172 |
| campo | input "email@exemplo.com" | LicitacaoJanela.tsx:174 | sempre | LicitacaoJanela.tsx:178 |
| botão ou clique | Botao: Adicionar [onClick={addTelefone}] | LicitacaoJanela.tsx:179 | sempre | LicitacaoJanela.tsx:183 |
| campo | CampoTelefone "(11) 99999-9999" | LicitacaoJanela.tsx:183 | sempre | LicitacaoJanela.tsx:187 |
| campo | select {`Tipo do telefone ${i + 1}`} | LicitacaoJanela.tsx:185 | sempre | LicitacaoJanela.tsx:189 |
| botão ou clique | Botao: "Remover telefone" [onClick={async ()=>{ if (!await confirmarRemocao('este telefone')) …] | LicitacaoJanela.tsx:189 | (form.telefones\|\|[]).length > 1 | LicitacaoJanela.tsx:193 |
| pergunta | 'este telefone' | LicitacaoJanela.tsx:189 | (form.telefones\|\|[]).length > 1 | LicitacaoJanela.tsx:193 |
| campo | RichTextInput "Observações... (selecione um trecho pra formatar)" | LicitacaoJanela.tsx:196 | sempre | LicitacaoJanela.tsx:200 |
| botão ou clique | Botao: Salvar Adicionar [onClick={salvar}] | LicitacaoJanela.tsx:200 | sempre | LicitacaoJanela.tsx:204 |
| botão ou clique | Botao: Cancelar [onClick={() => { setAdicionando(false); setEditandoId(null); setFor…] | LicitacaoJanela.tsx:203 | sempre | LicitacaoJanela.tsx:207 |
| botão ou clique | Botao: CONTATOS DO PROCESSO * `(${contatos.length})` [onClick={() => setExpandido(e => !e)}] | LicitacaoJanela.tsx:213 | sempre | LicitacaoJanela.tsx:217 |
| aviso ou selo | contato obrigatório | LicitacaoJanela.tsx:217 | !loading && !erroLeitura && !licitacaoTemContato(contatos) | LicitacaoJanela.tsx:221 |
| botão ou clique | Botao: Contato [onClick={() => { setAdicionando(true); setEditandoId(null); setForm…] | LicitacaoJanela.tsx:220 | expandido && !adicionando && !editandoId | LicitacaoJanela.tsx:224 |
| aviso ou selo | Não foi possível ler os contatos ( ). Isso não quer dizer que não haja contato cadastrado. | LicitacaoJanela.tsx:233 | expandido E erroLeitura | LicitacaoJanela.tsx:237 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchContatos}] | LicitacaoJanela.tsx:233 | expandido E erroLeitura | LicitacaoJanela.tsx:237 |
| aviso ou selo | <Selo familia="info" ponto={false}> | LicitacaoJanela.tsx:243 | expandido E NÃO (editandoId === c.id) E c.tipo_contato | LicitacaoJanela.tsx:247 |
| link | {`mailto:${c.email}`} | LicitacaoJanela.tsx:247 | expandido E NÃO (editandoId === c.id) E c.email | LicitacaoJanela.tsx:251 |
| botão ou clique | Botao: "Editar contato" [onClick={() => iniciarEdicao(c)}] | LicitacaoJanela.tsx:267 | expandido E NÃO (editandoId === c.id) | LicitacaoJanela.tsx:271 |
| botão ou clique | Botao: "Remover contato" [onClick={() => excluir(c.id)}] | LicitacaoJanela.tsx:268 | expandido E NÃO (editandoId === c.id) | LicitacaoJanela.tsx:272 |
| mensagem | 'Não foi possível inserir a imagem: ' + erro | LicitacaoJanela.tsx:370 | se erro \|\| !html | LicitacaoJanela.tsx:374 |
| pergunta | 'Quantas linhas?' | LicitacaoJanela.tsx:379 | sempre | LicitacaoJanela.tsx:383 |
| pergunta | 'Quantas colunas?' | LicitacaoJanela.tsx:381 | sempre | LicitacaoJanela.tsx:385 |
| mensagem | 'Posicione o cursor dentro de uma tabela para excluí-la.' | LicitacaoJanela.tsx:403 | se !tabela \|\| !editorRef.current?.contains(tabela) | LicitacaoJanela.tsx:407 |
| pergunta | 'Excluir esta tabela? Esta ação não pode ser desfeita.' | LicitacaoJanela.tsx:406 | sempre | LicitacaoJanela.tsx:410 |
| campo | input "Escolher a cor do texto" | LicitacaoJanela.tsx:440 | sempre | LicitacaoJanela.tsx:444 |
| campo | input "Escolher a cor do destaque" | LicitacaoJanela.tsx:444 | sempre | LicitacaoJanela.tsx:444 |
| pergunta | 'URL do link:' | LicitacaoJanela.tsx:449 | sempre | LicitacaoJanela.tsx:453 |
| campo | input | LicitacaoJanela.tsx:454 | sempre | LicitacaoJanela.tsx:458 |
| botão ou clique | Botao: "Salvar agora" [onClick={salvarAgora}] | LicitacaoJanela.tsx:467 | disabled={salvando} | LicitacaoJanela.tsx:471 |
| botão ou clique | div: [onPaste={handlePaste}] | LicitacaoJanela.tsx:471 | sempre | LicitacaoJanela.tsx:481 |
| chega de fora | 'acn:undo-restaurado' | LicitacaoJanela.tsx:523 | sempre | LicitacaoJanela.tsx:527 |
| mensagem | 'Erro: ' + erroDoc.message | LicitacaoJanela.tsx:544 | se uploadFiles.length === 0 && uploadDesc.trim() E se erroDoc | LicitacaoJanela.tsx:549 |
| mensagem | 'Estes arquivos NÃO foram anexados: ' + falhas.join('; ') + '.' | LicitacaoJanela.tsx:564 | se falhas.length | LicitacaoJanela.tsx:568 |
| mensagem | 'Você não tem permissão para excluir arquivos.' | LicitacaoJanela.tsx:576 | se !podeExcluir | LicitacaoJanela.tsx:580 |
| pergunta | 'Remover este registro?' | LicitacaoJanela.tsx:577 | sempre | LicitacaoJanela.tsx:581 |
| campo | input | LicitacaoJanela.tsx:587 | sempre | LicitacaoJanela.tsx:592 |
| campo | input "Descrição / legenda (opcional)" | LicitacaoJanela.tsx:592 | sempre | LicitacaoJanela.tsx:596 |
| botão ou clique | Botao: Salvando... Adicionar [onClick={salvar}] | LicitacaoJanela.tsx:594 | disabled={salvando\|\|(uploadFiles.length===0&&!uploadDesc.trim())} | LicitacaoJanela.tsx:598 |
| aviso ou selo | Não foi possível ler os documentos ( ). Isso não quer dizer que não haja nenhum. | LicitacaoJanela.tsx:598 | erroLeitura | LicitacaoJanela.tsx:602 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchDocs}] | LicitacaoJanela.tsx:598 | erroLeitura | LicitacaoJanela.tsx:602 |
| link | (sem texto) | LicitacaoJanela.tsx:605 | d.url | LicitacaoJanela.tsx:1205 |
| botão ou clique | Botao: "Remover documento" [onClick={()=>excluir(d)}] | LicitacaoJanela.tsx:614 | podeExcluir | LicitacaoJanela.tsx:618 |
| mensagem | 'Este parceiro já está na lista.' | LicitacaoJanela.tsx:651 | se parceiros.some((p) => p.nome.trim().toLowerCase() === n.toLowerCase()) | LicitacaoJanela.tsx:655 |
| mensagem | error.code === '23505' ? 'Este parceiro já está na lista.' : 'Não foi possível adicionar o parceiro: ' + erro… | LicitacaoJanela.tsx:656 | se error | LicitacaoJanela.tsx:655 |
| pergunta | `Remover o parceiro "${p.nome}" desta licitação?\n\nAs formações de preços dele continuam na licitação; só de… | LicitacaoJanela.tsx:661 | sempre | LicitacaoJanela.tsx:665 |
| mensagem | 'Não foi possível remover o parceiro: ' + error.message | LicitacaoJanela.tsx:663 | se error | LicitacaoJanela.tsx:667 |
| aviso ou selo | Vencedor | LicitacaoJanela.tsx:675 | p.vencedor | LicitacaoJanela.tsx:679 |
| botão ou clique | Botao: {`Remover o parceiro ${p.nome}`} [onClick={() => remover(p)}] | LicitacaoJanela.tsx:676 | sempre | LicitacaoJanela.tsx:680 |
| aba ou filtro | Chips {[...parceiros.map((p) => ({ id: p.id, rotulo: p.nome })), { id: 'direta', rotulo: 'Venda direta (sem p… | LicitacaoJanela.tsx:682 | ehVencida && parceiros.length > 0 | LicitacaoJanela.tsx:686 |
| campo | input "Nome do parceiro" | LicitacaoJanela.tsx:687 | sempre | LicitacaoJanela.tsx:691 |
| botão ou clique | Botao: Adicionar parceiro [onClick={adicionar}] | LicitacaoJanela.tsx:689 | disabled={salvando \|\| !nome.trim()} | LicitacaoJanela.tsx:692 |
| chega de fora | 'acn:formacao-salva' | LicitacaoJanela.tsx:725 | sempre | LicitacaoJanela.tsx:729 |
| mensagem | 'Não foi possível ligar a formação ao parceiro: ' + error.message | LicitacaoJanela.tsx:733 | se error | LicitacaoJanela.tsx:737 |
| aviso ou selo | Parceiro vencedor | LicitacaoJanela.tsx:762 | parceiro?.vencedor | LicitacaoJanela.tsx:766 |
| campo | select {`parc-${raizId}`} | LicitacaoJanela.tsx:767 | porParceiro | LicitacaoJanela.tsx:771 |
| coluna | Lote | LicitacaoJanela.tsx:776 | sempre | LicitacaoJanela.tsx:780 |
| coluna | Valor unitário | LicitacaoJanela.tsx:777 | sempre | LicitacaoJanela.tsx:781 |
| coluna | Valor do lote | LicitacaoJanela.tsx:778 | sempre | LicitacaoJanela.tsx:782 |
| pergunta | 'Há alterações neste formulário que ainda não foram salvas.\nFechar mesmo assim?' | LicitacaoJanela.tsx:882 | retratoDoForm(formEdit) !== formSalvoRef.current | LicitacaoJanela.tsx:886 |
| mensagem | 'Não foi possível gravar o parceiro vencedor: ' + erroV | LicitacaoJanela.tsx:972 | se erroV | LicitacaoJanela.tsx:976 |
| chega de fora | 'mousemove' | LicitacaoJanela.tsx:1006 | sempre | LicitacaoJanela.tsx:1010 |
| chega de fora | 'mouseup' | LicitacaoJanela.tsx:1007 | sempre | LicitacaoJanela.tsx:1011 |
| chega de fora | 'acn:undo-restaurado' | LicitacaoJanela.tsx:1051 | sempre | LicitacaoJanela.tsx:1055 |
| mensagem | `Não foi possível conferir os contatos da licitação (${r.erro}). Tente de novo.` | LicitacaoJanela.tsx:1118 | se r.erro | LicitacaoJanela.tsx:1122 |
| mensagem | mensagemLicitacaoSemContato(acao) | LicitacaoJanela.tsx:1120 | se !licitacaoTemContato(r.contatos) | LicitacaoJanela.tsx:1125 |
| mensagem | `${rotulo}: ano fora da faixa (${ANO_MIN}–${ANO_MAX}). Confira se não sobrou um dígito a mais.` | LicitacaoJanela.tsx:1138 | se dataForaDeFaixa(formEdit[campo]) | LicitacaoJanela.tsx:1140 |
| mensagem | 'Erro ao salvar: ' + msgErroSalvar | LicitacaoJanela.tsx:1163 | se msgErroSalvar | LicitacaoJanela.tsx:1167 |
| mensagem | 'O envio do arquivo "' + primeiroAnexoNome + '" falhou: ' + motivoDoUltimoEnvio() + '\n\nO andamento NÃO foi … | LicitacaoJanela.tsx:1187 | se novoAnexoFiles.length > 0 E se !primeiroAnexoUrl | LicitacaoJanela.tsx:1191 |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:1197 | se error | LicitacaoJanela.tsx:1202 |
| mensagem | 'O andamento foi gravado, mas estes arquivos NÃO foram anexados: ' + falhasExtras.join('; ') + '.' | LicitacaoJanela.tsx:1214 | se falhasExtras.length | LicitacaoJanela.tsx:1218 |
| mensagem | 'Só quem escreveu a atualização (ou a equipe DEV) pode editá-la.' | LicitacaoJanela.tsx:1242 | se alvo && !podeEditarAtualizacao(currentUser, alvo.criado_por_nome, alvo.criado_por) | LicitacaoJanela.tsx:1248 |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:1247 | se error | LicitacaoJanela.tsx:1251 |
| mensagem | 'Você não tem permissão para excluir arquivos.' | LicitacaoJanela.tsx:1265 | se !podeExcluirAnexos | LicitacaoJanela.tsx:1269 |
| pergunta | 'Remover este registro?' | LicitacaoJanela.tsx:1266 | sempre | LicitacaoJanela.tsx:1270 |
| mensagem | 'Erro: ' + error.message | LicitacaoJanela.tsx:1287 | se uploadFiles.length === 0 && uploadDesc.trim() E se error | LicitacaoJanela.tsx:1292 |
| mensagem | 'Estes arquivos NÃO foram anexados: ' + falhas.join('; ') + '.' | LicitacaoJanela.tsx:1309 | se falhas.length | LicitacaoJanela.tsx:1313 |
| mensagem | 'Você não tem permissão para excluir arquivos.' | LicitacaoJanela.tsx:1322 | se !podeExcluirAnexos | LicitacaoJanela.tsx:1326 |
| pergunta | 'Remover este registro?' | LicitacaoJanela.tsx:1323 | sempre | LicitacaoJanela.tsx:1327 |
| mensagem | 'Escolha o parceiro vencedor (ou "Venda direta") antes de confirmar.' | LicitacaoJanela.tsx:1333 | se exigeVencedor && !vencedorSel | LicitacaoJanela.tsx:1337 |
| mensagem | 'Não foi possível ler o histórico da licitação antes de mudar o status (' + (erroLerHist?.message \|\| 'regis… | LicitacaoJanela.tsx:1341 | se erroLerHist \|\| !atualHist | LicitacaoJanela.tsx:1345 |
| mensagem | 'Não foi possível mudar o status para "' + novoStatus + '": ' + erroStatus | LicitacaoJanela.tsx:1347 | se erroStatus | LicitacaoJanela.tsx:1351 |
| mensagem | 'A licitação foi marcada como Vencida, mas o parceiro vencedor NÃO foi gravado (' + erroV + '). Escolha de no… | LicitacaoJanela.tsx:1353 | se exigeVencedor E se erroV | LicitacaoJanela.tsx:1357 |
| mensagem | 'Não foi possível salvar o EPP: ' + erro | LicitacaoJanela.tsx:1381 | se erro | LicitacaoJanela.tsx:1385 |
| mensagem | 'Não foi possível salvar a temperatura: ' + erro | LicitacaoJanela.tsx:1395 | se erro | LicitacaoJanela.tsx:1399 |
| mensagem | 'Não foi possível salvar o marcador "' + m + '": ' + erro | LicitacaoJanela.tsx:1412 | se erro | LicitacaoJanela.tsx:1416 |
| mensagem | 'Não foi possível conferir as OPs desta licitação\nTente de novo em instantes.' | LicitacaoJanela.tsx:1450 | se ja === null | LicitacaoJanela.tsx:1454 |
| pergunta | `Esta licitação já tem ${txt}.\n\nLançar mais uma OP para a mesma licitação?` | LicitacaoJanela.tsx:1454 | se ja.length | LicitacaoJanela.tsx:1458 |
| mensagem | `A OP ${base} foi criada\nMas não deu para registrar no histórico da licitação${errLer ? ` (${errLer.message}… | LicitacaoJanela.tsx:1479 | se errLer \|\| !atual | LicitacaoJanela.tsx:1483 |
| mensagem | `A OP ${base} foi criada\nMas não deu para registrar no histórico da licitação (${error.message}).` | LicitacaoJanela.tsx:1484 | se error | LicitacaoJanela.tsx:1488 |
| aviso ou selo | <Selo key={n} familia="ok" ponto={false}> | LicitacaoJanela.tsx:1494 | opsDaLicit.length > 0 | LicitacaoJanela.tsx:1498 |
| mensagem | 'Não foi possível conferir se esta licitação já tem ata ou contrato. Tente de novo em instantes.' | LicitacaoJanela.tsx:1519 | se ['Vencida','Finalizada'].includes(s) && !instrumentosLidos | LicitacaoJanela.tsx:1523 |
| pergunta | `Voltar de "${s}" para "${anterior}"?` | LicitacaoJanela.tsx:1520 | sempre | LicitacaoJanela.tsx:1524 |
| botão ou clique | Botao: Restaurar [onClick={() => setMinimized(false)}] | LicitacaoJanela.tsx:1534 | se minimized | LicitacaoJanela.tsx:1538 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | LicitacaoJanela.tsx:1535 | se minimized | LicitacaoJanela.tsx:1539 |
| janela | "modal-overlay acn-lic-overlay acn-lic-ov-card" | LicitacaoJanela.tsx:1543 | sempre | LicitacaoJanela.tsx:1548 |
| botão ou clique | Botao: "Copiar o link desta licitação" [onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'licitaca…] | LicitacaoJanela.tsx:1560 | sempre | LicitacaoJanela.tsx:1564 |
| link e endereço | copiarLinkDoRegistroComAviso('licitacoes', 'licitacao', licit.id, 'da licitação') | LicitacaoJanela.tsx:1560 | sempre | LicitacaoJanela.tsx:1564 |
| botão ou clique | Botao: "Minimizar" [onClick={() => setMinimized(true)}] | LicitacaoJanela.tsx:1561 | sempre | LicitacaoJanela.tsx:1565 |
| botão ou clique | Botao: "Fechar" [onClick={fecharModal}] | LicitacaoJanela.tsx:1562 | sempre | LicitacaoJanela.tsx:1566 |
| botão ou clique | Botao: EPP [onClick={() => alternarEpp()}] | LicitacaoJanela.tsx:1571 | sempre | LicitacaoJanela.tsx:1575 |
| botão ou clique | button: {`${t.label}${sel ? ' (clique de novo para limpar)' : ''}`} [onClick={() => trocarTemperatura(t.v)}] | LicitacaoJanela.tsx:1579 | sempre | LicitacaoJanela.tsx:1583 |
| botão ou clique | Botao: {AJUDA_MARCADOR[m]} [onClick={() => toggleMarcador(m)}] | LicitacaoJanela.tsx:1589 | sempre | LicitacaoJanela.tsx:1759 |
| campo | CampoRotulado | LicitacaoJanela.tsx:1602 | sempre | LicitacaoJanela.tsx:1606 |
| campo | select {id} | LicitacaoJanela.tsx:1603 | disabled={herdadoTravado} | LicitacaoJanela.tsx:1607 |
| campo | CampoRotulado | LicitacaoJanela.tsx:1608 | sempre | LicitacaoJanela.tsx:1612 |
| campo | select {id} | LicitacaoJanela.tsx:1609 | sempre | LicitacaoJanela.tsx:1613 |
| campo | CampoRotulado | LicitacaoJanela.tsx:1613 | sempre | LicitacaoJanela.tsx:1617 |
| campo | select {id} | LicitacaoJanela.tsx:1614 | sempre | LicitacaoJanela.tsx:1618 |
| campo | FInput {formEdit.numero} | LicitacaoJanela.tsx:1621 | sempre | LicitacaoJanela.tsx:1625 |
| botão ou clique | Botao: "Abrir a página desta ata ou contrato" [onClick={() => aoAbrirInstrumento?.(i)}] | LicitacaoJanela.tsx:1632 | (ehVencida \|\| s === 'Finalizada' \|\| herdadoTravado) E NÃO (!instrumentosLidos) E NÃO (!herdadoTravado) | LicitacaoJanela.tsx:1636 |
| aviso ou selo | <Selo familia={familiaDaVigencia(i, hojeISO())}> | LicitacaoJanela.tsx:1634 | (ehVencida \|\| s === 'Finalizada' \|\| herdadoTravado) E NÃO (!instrumentosLidos) E NÃO (!herdadoTravado) E i.situacao === 'em_vigor' | LicitacaoJanela.tsx:1639 |
| aviso ou selo | suspenso Suspenso Encerrado | LicitacaoJanela.tsx:1635 | (ehVencida \|\| s === 'Finalizada' \|\| herdadoTravado) E NÃO (!instrumentosLidos) E NÃO (!herdadoTravado) E NÃO (i.situacao === 'em_vigor') | LicitacaoJanela.tsx:1639 |
| botão ou clique | Botao: Cadastrar ata ou contrato [onClick={aoCadastrarInstrumento}] | LicitacaoJanela.tsx:1642 | (ehVencida \|\| s === 'Finalizada' \|\| herdadoTravado) E aoCadastrarInstrumento && (ehVencida \|\| s === 'Finalizada') && instrumentosLidos | LicitacaoJanela.tsx:1645 |
| campo | CampoRotulado | LicitacaoJanela.tsx:1650 | ehVencida | LicitacaoJanela.tsx:1654 |
| campo | select {id} | LicitacaoJanela.tsx:1656 | ehVencida E disabled={herdadoTravado} | LicitacaoJanela.tsx:1660 |
| campo | FInput {formEdit.nome_projeto} | LicitacaoJanela.tsx:1666 | sempre | LicitacaoJanela.tsx:1670 |
| campo | FInput {formEdit.orgao} | LicitacaoJanela.tsx:1670 | sempre | LicitacaoJanela.tsx:1674 |
| campo | FInput {formEdit.valor_estimado} | LicitacaoJanela.tsx:1671 | verValores | LicitacaoJanela.tsx:1675 |
| campo | SelectMultiplo "—" | LicitacaoJanela.tsx:1674 | sempre | LicitacaoJanela.tsx:1677 |
| campo | CampoRotulado | LicitacaoJanela.tsx:1677 | sempre | LicitacaoJanela.tsx:1681 |
| campo | select {id} | LicitacaoJanela.tsx:1678 | sempre | LicitacaoJanela.tsx:1682 |
| campo | FInput {formEdit.data_limite_proposta} | LicitacaoJanela.tsx:1693 | sempre | LicitacaoJanela.tsx:1697 |
| campo | FInput {formEdit.data_disputa} | LicitacaoJanela.tsx:1694 | sempre | LicitacaoJanela.tsx:1698 |
| campo | FInput "Ex.: 30 dias após o empenho" | LicitacaoJanela.tsx:1695 | disabled={herdadoTravado} | LicitacaoJanela.tsx:1699 |
| botão ou clique | Botao: HISTÓRICO ( ) [onClick={() => setHistoricoExpandido(e => !e)}] | LicitacaoJanela.tsx:1705 | (licit.historico\|\|[]).length > 0 | LicitacaoJanela.tsx:1709 |
| campo | RichTextInput "Descreva o andamento... @Nome para mencionar, selecione um trecho pra formatar" | LicitacaoJanela.tsx:1742 | sempre | LicitacaoJanela.tsx:1746 |
| campo | input | LicitacaoJanela.tsx:1748 | sempre | LicitacaoJanela.tsx:1753 |
| botão ou clique | Botao: "Tirar os arquivos escolhidos" [onClick={() => { setNovoAnexoFiles([]); if(novoAnexoRef.current) no…] | LicitacaoJanela.tsx:1755 | novoAnexoFiles.length > 0 | LicitacaoJanela.tsx:1759 |
| botão ou clique | Botao: Salvando... Registrar [onClick={salvarAndamento}] | LicitacaoJanela.tsx:1760 | disabled={salvandoAndamento\|\|(!novoText.trim()&&novoAnexoFiles.length===0)} | LicitacaoJanela.tsx:1764 |
| campo | RichTextInput {editandoDocTexto} | LicitacaoJanela.tsx:1771 | editandoDocId === d.id | LicitacaoJanela.tsx:1775 |
| botão ou clique | Botao: Salvar Nota [onClick={salvarEdicaoAndamento}] | LicitacaoJanela.tsx:1774 | editandoDocId === d.id | LicitacaoJanela.tsx:1778 |
| botão ou clique | Botao: Cancelar [onClick={() => { setEditandoDocId(null); setEditandoDocTexto(''); }}] | LicitacaoJanela.tsx:1777 | editandoDocId === d.id | LicitacaoJanela.tsx:1781 |
| link | Arquivo | LicitacaoJanela.tsx:1790 | NÃO (editandoDocId === d.id) E d.anexo_url | LicitacaoJanela.tsx:1794 |
| botão ou clique | Botao: "Editar" [onClick={() => { setEditandoDocId(d.id); setEditandoDocTexto(d.cont…] | LicitacaoJanela.tsx:1804 | editandoDocId !== d.id && podeEditarAtualizacao(currentUser, d.criado_por_nome, d.criado_por) | LicitacaoJanela.tsx:1808 |
| botão ou clique | Botao: "Remover registro" [onClick={() => excluirAndamentoDoc(d.id,'licitacao_documentos')}] | LicitacaoJanela.tsx:1808 | podeExcluirAnexos | LicitacaoJanela.tsx:1812 |
| aviso ou selo | Não foi possível ler o andamento ( ). Isso não quer dizer que não haja atualização ; o que aparece é da últim… | LicitacaoJanela.tsx:1834 | erroAndamento | LicitacaoJanela.tsx:1838 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchAndamento}] | LicitacaoJanela.tsx:1834 | erroAndamento | LicitacaoJanela.tsx:1838 |
| aviso ou selo | Não foi possível ler a Área Livre ( ). Ela fica fechada para não correr o risco de apagar o texto das outras … | LicitacaoJanela.tsx:1842 | areasLivres === null && erroAreas | LicitacaoJanela.tsx:1846 |
| janela ou peça | ModalSolicitarCompra: [onClose={() => setModalCompraAberto(false)}] | LicitacaoJanela.tsx:1857 | modalCompraAberto | LicitacaoJanela.tsx:1862 |
| janela ou peça | NovaOpOsModal: [onClose={() => setNovaOpAberta(false)}] | LicitacaoJanela.tsx:1872 | novaOpAberta | LicitacaoJanela.tsx:1877 |
| botão ou clique | Botao: Emitir Pedido de Compra [onClick={emitirPedidoCompra}] | LicitacaoJanela.tsx:1883 | showAcoesVencida E NÃO (pedidoEmitido) | LicitacaoJanela.tsx:1887 |
| botão ou clique | Botao: Lançar OP [onClick={lancarOp}] | LicitacaoJanela.tsx:1887 | showAcoesVencida | LicitacaoJanela.tsx:1891 |
| botão ou clique | Botao: Contrato e Entregas — registrar pedidos e gerar OPs [onClick={() => { setTabDir('entregas'); if (modoS… | LicitacaoJanela.tsx:1891 | showAcoesVencida | LicitacaoJanela.tsx:1895 |
| botão ou clique | Botao: Fechar [onClick={fecharModal}] | LicitacaoJanela.tsx:1894 | showAcoesVencida | LicitacaoJanela.tsx:1898 |
| aba ou filtro | Chips {[...parceiros.map((p) => ({ id: p.id, rotulo: p.nome })), { id: 'direta', rotulo: 'Venda direta (sem p… | LicitacaoJanela.tsx:1908 | confirmStatus E confirmStatus === 'Vencida' && parceiros.length > 0 | LicitacaoJanela.tsx:1912 |
| campo | RichTextInput "Observação (opcional)... (selecione um trecho pra formatar)" | LicitacaoJanela.tsx:1912 | confirmStatus | LicitacaoJanela.tsx:1916 |
| botão ou clique | Botao: ... Confirmar [onClick={() => mudarStatus(confirmStatus)}] | LicitacaoJanela.tsx:1916 | confirmStatus E disabled={salvando \|\| (confirmStatus === 'Vencida' && parceiros.length > 0 && !vencedorSel)} | LicitacaoJanela.tsx:1920 |
| botão ou clique | Botao: Cancelar [onClick={() => { setConfirmStatus(null); setObsEncerramento(''); se…] | LicitacaoJanela.tsx:1919 | confirmStatus | LicitacaoJanela.tsx:1923 |
| botão ou clique | Botao: Salvando... Salvar Alterações [onClick={salvarForm}] | LicitacaoJanela.tsx:1932 | !showAcoesVencida && !confirmStatus E disabled={salvandoForm} | LicitacaoJanela.tsx:1936 |
| botão ou clique | Botao: Lançar OP [onClick={lancarOp}] | LicitacaoJanela.tsx:1939 | !showAcoesVencida && !confirmStatus E ehVencida | LicitacaoJanela.tsx:1943 |
| botão ou clique | Botao: [onClick={() => setConfirmStatus(btnProximo.next)}] | LicitacaoJanela.tsx:1945 | !showAcoesVencida && !confirmStatus E btnProximo | LicitacaoJanela.tsx:1949 |
| campo | select "" | LicitacaoJanela.tsx:1953 | !showAcoesVencida && !confirmStatus E s === 'Em Andamento' && isAnalista | LicitacaoJanela.tsx:1957 |
| botão ou clique | Botao: Voltar Fase (para ) [onClick={voltarFase}] | LicitacaoJanela.tsx:1964 | !showAcoesVencida && !confirmStatus E statusAnterior() E disabled={salvando} | LicitacaoJanela.tsx:1968 |
| botão ou clique | Botao: Excluir [onClick={onExcluir}] | LicitacaoJanela.tsx:1973 | !showAcoesVencida && !confirmStatus E podeExcluirLicitacao(currentUser) | LicitacaoJanela.tsx:1977 |
| aba ou filtro | Abas {(ehVencida ? [...TABS_DIREITO, { key:'entregas', label:'📦 Contrato e Entregas' }] : TABS_DIREITO).map(… | LicitacaoJanela.tsx:1993 | sempre | LicitacaoJanela.tsx:1997 |
| botão ou clique | Botao: "Copiar o link desta licitação" [onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'licitaca…] | LicitacaoJanela.tsx:2002 | modoSplit === 'direita' | LicitacaoJanela.tsx:2006 |
| link e endereço | copiarLinkDoRegistroComAviso('licitacoes', 'licitacao', licit.id, 'da licitação') | LicitacaoJanela.tsx:2002 | modoSplit === 'direita' | LicitacaoJanela.tsx:2006 |
| botão ou clique | Botao: "Minimizar" [onClick={() => setMinimized(true)}] | LicitacaoJanela.tsx:2003 | modoSplit === 'direita' | LicitacaoJanela.tsx:2007 |
| botão ou clique | Botao: "Fechar" [onClick={fecharModal}] | LicitacaoJanela.tsx:2004 | modoSplit === 'direita' | LicitacaoJanela.tsx:2008 |
| campo | input | LicitacaoJanela.tsx:2063 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' | LicitacaoJanela.tsx:2068 |
| campo | input "Descrição / legenda (opcional)" | LicitacaoJanela.tsx:2070 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' | LicitacaoJanela.tsx:2074 |
| botão ou clique | Botao: Salvando... Adicionar [onClick={salvarDoc}] | LicitacaoJanela.tsx:2073 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E disabled={salvandoDoc\|\|(uploadFiles.length===0&&!uploadDesc.trim())} | LicitacaoJanela.tsx:2077 |
| aviso ou selo | Não foi possível ler os documentos desta categoria ( ). Isso não quer dizer que não haja nenhum. | LicitacaoJanela.tsx:2081 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E erroDocs | LicitacaoJanela.tsx:2085 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchDocs}] | LicitacaoJanela.tsx:2081 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E erroDocs | LicitacaoJanela.tsx:2085 |
| link | (sem texto) | LicitacaoJanela.tsx:2091 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E d.url | LicitacaoJanela.tsx:1205 |
| botão ou clique | Botao: "Remover documento" [onClick={() => excluirDoc(d.id,'licitacao_documentos')}] | LicitacaoJanela.tsx:2104 | tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' E podeExcluirAnexos | LicitacaoJanela.tsx:2108 |
| janela ou peça | ModalSolicitarAnalise: [onClose={() => setShowModalSolicitar(false)}] | LicitacaoJanela.tsx:2121 | showModalSolicitar | LicitacaoJanela.tsx:2126 |
| campo | input "0,00" | LicitacaoJanela.tsx:2147 | se type === 'money' | LicitacaoJanela.tsx:2151 |
| campo | input {placeholder} | LicitacaoJanela.tsx:2155 | disabled={disabled} | LicitacaoJanela.tsx:2159 |

## src/LicitacaoEntregas.tsx (70)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe ao menos a cidade e a UF.' | LicitacaoEntregas.tsx:71 | se !form.cidade?.trim() \|\| !form.uf | LicitacaoEntregas.tsx:72 |
| mensagem | recusaCep | LicitacaoEntregas.tsx:76 | se recusaCep | LicitacaoEntregas.tsx:77 |
| mensagem | `Não foi possível salvar o endereço: ${explicarErroDoBanco(error)}` | LicitacaoEntregas.tsx:84 | se error | LicitacaoEntregas.tsx:85 |
| mensagem | `Não foi possível salvar o endereço: ${SEM_LINHA}` | LicitacaoEntregas.tsx:85 | se !data?.length | LicitacaoEntregas.tsx:85 |
| mensagem | `Não foi possível salvar o endereço: ${explicarErroDoBanco(e)}` | LicitacaoEntregas.tsx:88 | sempre | LicitacaoEntregas.tsx:89 |
| pergunta | `Remover o endereço "${textoEndereco(e)}"?` | LicitacaoEntregas.tsx:94 | sempre | LicitacaoEntregas.tsx:95 |
| mensagem | `Não foi possível remover o endereço: ${explicarErroDoBanco(error)}` | LicitacaoEntregas.tsx:96 | se error | LicitacaoEntregas.tsx:97 |
| mensagem | `Não foi possível remover o endereço: ${SEM_LINHA}` | LicitacaoEntregas.tsx:97 | se !data?.length | LicitacaoEntregas.tsx:97 |
| botão ou clique | Botao: + Endereço [onClick={() => abrir(null)}] | LicitacaoEntregas.tsx:105 | editando === null && leu | LicitacaoEntregas.tsx:106 |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}> | LicitacaoEntregas.tsx:107 | erroLeitura | LicitacaoEntregas.tsx:108 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | LicitacaoEntregas.tsx:107 | erroLeitura | LicitacaoEntregas.tsx:108 |
| botão ou clique | Botao: ✏️ [onClick={() => abrir(e)}] | LicitacaoEntregas.tsx:117 | NÃO (editando === e.id) | LicitacaoEntregas.tsx:118 |
| botão ou clique | Botao: 🗑 [onClick={() => remover(e)}] | LicitacaoEntregas.tsx:118 | NÃO (editando === e.id) | LicitacaoEntregas.tsx:119 |
| campo | input "Ex: Base Chapecó" | LicitacaoEntregas.tsx:125 | editando !== null | LicitacaoEntregas.tsx:126 |
| campo | input "Rua, número, complemento" | LicitacaoEntregas.tsx:127 | editando !== null | LicitacaoEntregas.tsx:128 |
| campo | input {form.cidade \|\| ''} | LicitacaoEntregas.tsx:131 | editando !== null | LicitacaoEntregas.tsx:132 |
| campo | select {form.uf \|\| ''} | LicitacaoEntregas.tsx:133 | editando !== null | LicitacaoEntregas.tsx:134 |
| campo | CampoCep | LicitacaoEntregas.tsx:137 | editando !== null | LicitacaoEntregas.tsx:138 |
| botão ou clique | Botao: Salvando... 💾 Salvar endereço [onClick={salvar}] | LicitacaoEntregas.tsx:141 | editando !== null E disabled={salvando} | LicitacaoEntregas.tsx:142 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(null)}] | LicitacaoEntregas.tsx:142 | editando !== null | LicitacaoEntregas.tsx:143 |
| mensagem | `Não foi possível ler a Formação de Preço: ${explicarErroDoBanco(erro)}` | LicitacaoEntregas.tsx:214 | se erro | LicitacaoEntregas.tsx:215 |
| mensagem | 'Esta licitação não tem Formação de Preço com itens para importar. Adicione os itens com "+ Item".' | LicitacaoEntregas.tsx:216 | se !c \|\| !Array.isArray(c.itens) \|\| c.itens.length === 0 | LicitacaoEntregas.tsx:217 |
| mensagem | `Não foi possível conferir os itens do contrato: ${explicarErroDoBanco(erroTem)}` | LicitacaoEntregas.tsx:220 | se erroTem | LicitacaoEntregas.tsx:221 |
| mensagem | 'Este contrato já tem itens (talvez outra pessoa os tenha importado agora). Nada foi importado; a tela foi at… | LicitacaoEntregas.tsx:221 | se jaTem?.length | LicitacaoEntregas.tsx:222 |
| mensagem | `Não foi possível importar os itens: ${explicarErroDoBanco(error)}` | LicitacaoEntregas.tsx:233 | se error | LicitacaoEntregas.tsx:234 |
| mensagem | `Não foi possível importar os itens: ${SEM_LINHA}` | LicitacaoEntregas.tsx:234 | se !data?.length | LicitacaoEntregas.tsx:234 |
| mensagem | `${linhas.length} item(ns) importado(s) de "${c.nome \|\| 'Formação'}" v${c.versao \|\| 1}.\n\nConfira a QUAN… | LicitacaoEntregas.tsx:235 | sempre | LicitacaoEntregas.tsx:236 |
| mensagem | `Não foi possível importar os itens: ${explicarErroDoBanco(e)}` | LicitacaoEntregas.tsx:238 | sempre | LicitacaoEntregas.tsx:239 |
| mensagem | 'Descreva o item.' | LicitacaoEntregas.tsx:250 | se f!.tipo === 'item' E se !f!.descricao?.trim() | LicitacaoEntregas.tsx:251 |
| mensagem | 'Informe a quantidade do aditivo (use negativo para supressão).' | LicitacaoEntregas.tsx:255 | se f!.tipo === 'aditivo' E se !n(f!.quantidade) | LicitacaoEntregas.tsx:256 |
| mensagem | 'Informe a quantidade do pedido.' | LicitacaoEntregas.tsx:261 | se f!.tipo === 'pedido' E se !(q > 0) | LicitacaoEntregas.tsx:262 |
| pergunta | `Este pedido (${fmtQ(q)}) é maior que o saldo do item (${fmtQ(saldo)}).\n\nSe houve aditivo, registre-o prime… | LicitacaoEntregas.tsx:264 | se f!.tipo === 'pedido' E q > saldo | LicitacaoEntregas.tsx:265 |
| mensagem | `Não foi possível salvar: ${explicarErroDoBanco(r.error)}` | LicitacaoEntregas.tsx:269 | se r?.error | LicitacaoEntregas.tsx:270 |
| mensagem | `Não foi possível salvar: ${SEM_LINHA}` | LicitacaoEntregas.tsx:270 | se !r?.data?.length | LicitacaoEntregas.tsx:271 |
| mensagem | `Não foi possível salvar: ${explicarErroDoBanco(e)}` | LicitacaoEntregas.tsx:273 | sempre | LicitacaoEntregas.tsx:274 |
| pergunta | `Este pedido já gerou a OP ${reg.opl}. Remover o pedido NÃO apaga a OP.\n\nRemover o pedido mesmo assim?` | LicitacaoEntregas.tsx:278 | tabela === 'licitacao_pedidos' && reg.opl | LicitacaoEntregas.tsx:279 |
| pergunta | pergunta \|\| `Remover ${descricao}?` | LicitacaoEntregas.tsx:279 | se tabela !== 'licitacao_pedidos' \|\| !reg.opl | LicitacaoEntregas.tsx:280 |
| mensagem | `Não foi possível remover: ${explicarErroDoBanco(error)}` | LicitacaoEntregas.tsx:281 | se error | LicitacaoEntregas.tsx:282 |
| mensagem | `Não foi possível remover: ${SEM_LINHA}` | LicitacaoEntregas.tsx:282 | se !data?.length | LicitacaoEntregas.tsx:283 |
| mensagem | `Foi criada uma ${String(tipo).toUpperCase()}, e não uma OP: o pedido continua sem OP. Se queria a OP, use "G… | LicitacaoEntregas.tsx:329 | se tipo && tipo !== 'op' | LicitacaoEntregas.tsx:330 |
| mensagem | 'A OP foi criada, mas não foi possível ligá-la ao pedido (a resposta veio sem o código dela). NÃO gere outra … | LicitacaoEntregas.tsx:333 | se !op?.id | LicitacaoEntregas.tsx:334 |
| mensagem | `A OP ${op.opl \|\| ''} foi criada, mas não foi possível ligá-la ao pedido: ${r.erro}. O pedido ainda aparece… | LicitacaoEntregas.tsx:337 | se !r.ok | LicitacaoEntregas.tsx:338 |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}> | LicitacaoEntregas.tsx:349 | erroLeitura | LicitacaoEntregas.tsx:350 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | LicitacaoEntregas.tsx:349 | erroLeitura | LicitacaoEntregas.tsx:350 |
| botão ou clique | Botao: Importando... 📥 Importar itens da Formação de Preço [onClick={importar}] | LicitacaoEntregas.tsx:361 | !falhouTudo E itens.length === 0 E disabled={importando} | LicitacaoEntregas.tsx:362 |
| botão ou clique | Botao: + Item [onClick={() => setForm({ tipo:'item', unidade:'UN', quantidade_cont…] | LicitacaoEntregas.tsx:362 | !falhouTudo | LicitacaoEntregas.tsx:363 |
| campo | input "Ex: Item 1 — Adaptação viatura ostensiva" | LicitacaoEntregas.tsx:381 | F E F.tipo === 'item' | LicitacaoEntregas.tsx:382 |
| campo | input {F.unidade \|\| ''} | LicitacaoEntregas.tsx:382 | F E F.tipo === 'item' | LicitacaoEntregas.tsx:383 |
| campo | input {F.quantidade_contratada ?? ''} | LicitacaoEntregas.tsx:383 | F E F.tipo === 'item' | LicitacaoEntregas.tsx:384 |
| campo | input {F.quantidade ?? ''} | LicitacaoEntregas.tsx:388 | F E F.tipo === 'pedido' | LicitacaoEntregas.tsx:389 |
| campo | input {F.data \|\| ''} | LicitacaoEntregas.tsx:389 | F E F.tipo === 'pedido' | LicitacaoEntregas.tsx:390 |
| campo | input {F.prazo \|\| ''} | LicitacaoEntregas.tsx:390 | F E F.tipo === 'pedido' | LicitacaoEntregas.tsx:391 |
| campo | input {F.documento \|\| ''} | LicitacaoEntregas.tsx:391 | F E F.tipo === 'pedido' | LicitacaoEntregas.tsx:392 |
| campo | select {F.enderecoId \|\| ''} | LicitacaoEntregas.tsx:393 | F E F.tipo === 'pedido' | LicitacaoEntregas.tsx:394 |
| campo | input {F.observacao \|\| ''} | LicitacaoEntregas.tsx:397 | F E F.tipo === 'pedido' | LicitacaoEntregas.tsx:398 |
| campo | input "Ex: 3 ou -2" | LicitacaoEntregas.tsx:402 | F E F.tipo === 'aditivo' | LicitacaoEntregas.tsx:403 |
| campo | input {F.data \|\| ''} | LicitacaoEntregas.tsx:403 | F E F.tipo === 'aditivo' | LicitacaoEntregas.tsx:404 |
| campo | input {F.documento \|\| ''} | LicitacaoEntregas.tsx:404 | F E F.tipo === 'aditivo' | LicitacaoEntregas.tsx:405 |
| campo | input {F.observacao \|\| ''} | LicitacaoEntregas.tsx:405 | F E F.tipo === 'aditivo' | LicitacaoEntregas.tsx:406 |
| botão ou clique | Botao: Salvando... 💾 Salvar [onClick={salvarForm}] | LicitacaoEntregas.tsx:409 | F E disabled={salvando} | LicitacaoEntregas.tsx:410 |
| botão ou clique | Botao: Cancelar [onClick={() => setForm(null)}] | LicitacaoEntregas.tsx:410 | F | LicitacaoEntregas.tsx:411 |
| botão ou clique | Botao: + Pedido [onClick={() => setForm({ tipo:'pedido', itemId:item.id, data:hoje()…] | LicitacaoEntregas.tsx:442 | sempre | LicitacaoEntregas.tsx:443 |
| botão ou clique | Botao: + Aditivo [onClick={() => setForm({ tipo:'aditivo', itemId:item.id, data:hoje(…] | LicitacaoEntregas.tsx:443 | sempre | LicitacaoEntregas.tsx:444 |
| botão ou clique | Botao: ✏️ [onClick={() => setForm({ tipo:'item', ...item })}] | LicitacaoEntregas.tsx:444 | sempre | LicitacaoEntregas.tsx:445 |
| botão ou clique | Botao: 🗑 [onClick={() => removerItem(item)}] | LicitacaoEntregas.tsx:445 | sempre | LicitacaoEntregas.tsx:446 |
| aviso ou selo | OP | LicitacaoEntregas.tsx:460 | p.opl | LicitacaoEntregas.tsx:461 |
| botão ou clique | Botao: 🏭 Gerar OP [onClick={() => gerarOp(p)}] | LicitacaoEntregas.tsx:461 | NÃO (p.opl) | LicitacaoEntregas.tsx:462 |
| botão ou clique | Botao: 🗑 [onClick={() => remover('licitacao_pedidos', p, 'este pedido')}] | LicitacaoEntregas.tsx:462 | sempre | LicitacaoEntregas.tsx:463 |
| botão ou clique | Botao: 🗑 [onClick={() => remover('licitacao_aditivos', a, 'este aditivo')}] | LicitacaoEntregas.tsx:473 | sempre | LicitacaoEntregas.tsx:474 |
| janela ou peça | NovaOpOsModal: [onClose={() => { setOpPara(null); carregar(); }}] | LicitacaoEntregas.tsx:485 | opPara | LicitacaoEntregas.tsx:487 |

