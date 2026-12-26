# Etapa 18: Formação de preços — inventário

Feito sobre `origin/main` 52e495cd (26/12/2026).

Arquivos só desta tela: AvisoDoCustoDaNota.ts, ExcluirFormacaoModal.tsx, ExclusaoDeFormacao.ts, FormacaoPlataforma.ts, FormacaoPrecosTab.tsx, FormacoesExcluidas.tsx. Compartilhados editados: FormacaoOrdensCompra.tsx (o quadro das ordens de compra; a parte do Compras não muda). A tela aparece também, embutida, no card do Comercial, na licitação e em Telecom › Vendas (cotação).


## src/FormacaoPrecosTab.tsx (299)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Buscar OP/OS por número ou cliente..." | FormacaoPrecosTab.tsx:203 | sempre | FormacaoPrecosTab.tsx:214 |
| botão ou clique | Botao: "Limpar a OP/OS" [onClick={limpar}] | FormacaoPrecosTab.tsx:210 | value | FormacaoPrecosTab.tsx:220 |
| campo | select {valor} | FormacaoPrecosTab.tsx:251 | sempre | FormacaoPrecosTab.tsx:262 |
| pergunta | 'Nome da nova categoria:' | FormacaoPrecosTab.tsx:269 | sempre | FormacaoPrecosTab.tsx:281 |
| mensagem | 'Erro ao criar: ' + error.message | FormacaoPrecosTab.tsx:272 | se error | FormacaoPrecosTab.tsx:284 |
| pergunta | 'Renomear categoria:' | FormacaoPrecosTab.tsx:276 | sempre | FormacaoPrecosTab.tsx:288 |
| mensagem | 'Erro ao renomear: ' + error.message | FormacaoPrecosTab.tsx:279 | se error | FormacaoPrecosTab.tsx:291 |
| mensagem | 'A categoria foi renomeada, mas as formações dela NÃO acompanharam o novo nome (' + erroFormacoes.message + '… | FormacaoPrecosTab.tsx:283 | se erroFormacoes | FormacaoPrecosTab.tsx:295 |
| mensagem | 'Não foi possível ' + (c.ativo ? 'desativar' : 'reativar') + ' a categoria: ' + error.message | FormacaoPrecosTab.tsx:288 | se error | FormacaoPrecosTab.tsx:300 |
| botão ou clique | Botao: Nova [onClick={criar}] | FormacaoPrecosTab.tsx:295 | sempre | FormacaoPrecosTab.tsx:307 |
| botão ou clique | Botao: "Renomear" [onClick={() => renomear(c)}] | FormacaoPrecosTab.tsx:300 | sempre | FormacaoPrecosTab.tsx:313 |
| botão ou clique | Botao: Desativar Reativar [onClick={() => alternar(c)}] | FormacaoPrecosTab.tsx:301 | sempre | FormacaoPrecosTab.tsx:314 |
| botão ou clique | div: Atualizar Cotação Salvar Modelo de Cotação Nome do Modelo * Categoria * Fechar Gerenciar categorias Carr… | FormacaoPrecosTab.tsx:334 | sempre | FormacaoPrecosTab.tsx:349 |
| campo | input "Ex: PMSC Lote 3 – Nov/2026" | FormacaoPrecosTab.tsx:345 | sempre | FormacaoPrecosTab.tsx:360 |
| botão ou clique | Botao: Fechar Gerenciar categorias [onClick={() => setGerindo(g => !g)}] | FormacaoPrecosTab.tsx:352 | podeGerirCategorias | FormacaoPrecosTab.tsx:367 |
| campo | select {tipo} | FormacaoPrecosTab.tsx:357 | disabled={carregandoTipos} | FormacaoPrecosTab.tsx:372 |
| botão ou clique | Botao: Salvando... ATUALIZAR SALVAR [onClick={() => { if (!nome.trim()) { alert('Informe o nome.'); retu…] | FormacaoPrecosTab.tsx:370 | disabled={salvando} | FormacaoPrecosTab.tsx:351 |
| mensagem | 'Informe o nome.' | FormacaoPrecosTab.tsx:371 | se !nome.trim() | FormacaoPrecosTab.tsx:352 |
| mensagem | 'Selecione a categoria.' | FormacaoPrecosTab.tsx:371 | se !tipo | FormacaoPrecosTab.tsx:352 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FormacaoPrecosTab.tsx:374 | sempre | FormacaoPrecosTab.tsx:355 |
| botão ou clique | div: Modelos Salvos Não foi possível ler os modelos ( ). Isso não quer dizer que não haja modelo salvo. Carre… | FormacaoPrecosTab.tsx:386 | sempre | FormacaoPrecosTab.tsx:394 |
| aviso ou selo | Não foi possível ler os modelos ( ). Isso não quer dizer que não haja modelo salvo. | FormacaoPrecosTab.tsx:393 | erro | FormacaoPrecosTab.tsx:397 |
| botão ou clique | Botao: Carregar [onClick={() => onCarregar(m)}] | FormacaoPrecosTab.tsx:411 | !carregando | FormacaoPrecosTab.tsx:415 |
| botão ou clique | Botao: "Excluir formação" [onClick={() => onExcluir(m)}] | FormacaoPrecosTab.tsx:413 | !carregando E podeExcluirLinha(m) | FormacaoPrecosTab.tsx:417 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FormacaoPrecosTab.tsx:420 | sempre | FormacaoPrecosTab.tsx:396 |
| botão ou clique | div: Importar Formação Existente Marque uma ou mais formações. Elas passam a ficar ligadas a este processo (a… | FormacaoPrecosTab.tsx:448 | sempre | FormacaoPrecosTab.tsx:447 |
| aviso ou selo | Não foi possível ler as formações ( ). Isso não quer dizer que não haja formação para importar. | FormacaoPrecosTab.tsx:459 | erro | FormacaoPrecosTab.tsx:460 |
| campo | input | FormacaoPrecosTab.tsx:474 | !carregando | FormacaoPrecosTab.tsx:475 |
| botão ou clique | Botao: Vinculando... `Vincular ${selecionadas.length \|\| ''} selecionada(s)` [onClick={importar}] | FormacaoPrecosTab.tsx:494 | disabled={!selecionadas.length \|\| importando} | FormacaoPrecosTab.tsx:450 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FormacaoPrecosTab.tsx:497 | sempre | FormacaoPrecosTab.tsx:453 |
| mensagem | 'Informe o preço unitário desejado.' | FormacaoPrecosTab.tsx:519 | se !(pv > 0) | FormacaoPrecosTab.tsx:511 |
| mensagem | 'Informe o custo do produto antes — sem custo não há markup.' | FormacaoPrecosTab.tsx:520 | se !(custoUnitBrl > 0) | FormacaoPrecosTab.tsx:512 |
| campo | CampoMoeda {bloqueado ? 'markup global' : 'R$'} | FormacaoPrecosTab.tsx:531 | disabled={bloqueado} | FormacaoPrecosTab.tsx:524 |
| botão ou clique | Botao: {modoTabela ? 'Calcula e aplica o desconto' : 'Calcula e aplica o markup'} [onClick={aplicar}] | FormacaoPrecosTab.tsx:535 | disabled={bloqueado \|\| !preco} | FormacaoPrecosTab.tsx:527 |
| mensagem | 'Informe preço de venda e custo.' | FormacaoPrecosTab.tsx:554 | se pv <= 0 \|\| cf <= 0 | FormacaoPrecosTab.tsx:546 |
| campo | CampoMoeda "Ex: 15000" | FormacaoPrecosTab.tsx:565 | sempre | FormacaoPrecosTab.tsx:557 |
| campo | CampoMoeda "Ex: 8000" | FormacaoPrecosTab.tsx:569 | sempre | FormacaoPrecosTab.tsx:561 |
| campo | input {difal} | FormacaoPrecosTab.tsx:573 | sempre | FormacaoPrecosTab.tsx:565 |
| botão ou clique | Botao: Calcular [onClick={calcular}] | FormacaoPrecosTab.tsx:575 | sempre | FormacaoPrecosTab.tsx:567 |
| mensagem | 'Informe o preço com imposto.' | FormacaoPrecosTab.tsx:595 | se p <= 0 | FormacaoPrecosTab.tsx:587 |
| campo | CampoMoeda "Ex: 18600" | FormacaoPrecosTab.tsx:607 | sempre | FormacaoPrecosTab.tsx:599 |
| campo | input {imposto} | FormacaoPrecosTab.tsx:611 | sempre | FormacaoPrecosTab.tsx:603 |
| botão ou clique | Botao: Calcular [onClick={calcular}] | FormacaoPrecosTab.tsx:613 | sempre | FormacaoPrecosTab.tsx:605 |
| mensagem | 'Não foi possível criar o item no catálogo: ' + erroItem.message | FormacaoPrecosTab.tsx:650 | se erroItem | FormacaoPrecosTab.tsx:642 |
| mensagem | 'O item foi criado no catálogo, mas o custo e o markup não puderam ser gravados (' + gv.erro + '). Abra o ite… | FormacaoPrecosTab.tsx:655 | se gv.erro | FormacaoPrecosTab.tsx:647 |
| botão ou clique | div: Novo Item no Catálogo Nome / Produto * Marca Fornecedor Moeda REAL DOLAR EURO Custo Unitário Tipo Cálcul… | FormacaoPrecosTab.tsx:660 | sempre | FormacaoPrecosTab.tsx:652 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | FormacaoPrecosTab.tsx:664 | sempre | FormacaoPrecosTab.tsx:652 |
| campo | input "Nome do item" | FormacaoPrecosTab.tsx:670 | sempre | FormacaoPrecosTab.tsx:663 |
| campo | input "Ex: Schneider" | FormacaoPrecosTab.tsx:673 | sempre | FormacaoPrecosTab.tsx:666 |
| campo | input "Fornecedor" | FormacaoPrecosTab.tsx:674 | sempre | FormacaoPrecosTab.tsx:667 |
| campo | select {form.moeda} | FormacaoPrecosTab.tsx:677 | sempre | FormacaoPrecosTab.tsx:670 |
| campo | CampoMoeda {form.custo_unit} | FormacaoPrecosTab.tsx:681 | sempre | FormacaoPrecosTab.tsx:674 |
| campo | select {form.tipo_calculo} | FormacaoPrecosTab.tsx:684 | sempre | FormacaoPrecosTab.tsx:677 |
| campo | input {form[k]} | FormacaoPrecosTab.tsx:692 | sempre | FormacaoPrecosTab.tsx:685 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FormacaoPrecosTab.tsx:697 | sempre | FormacaoPrecosTab.tsx:657 |
| botão ou clique | Botao: Salvando... Salvar e Usar [onClick={salvar}] | FormacaoPrecosTab.tsx:698 | disabled={salvando \|\| !form.nome?.trim()} | FormacaoPrecosTab.tsx:654 |
| chega de fora | 'mousedown' | FormacaoPrecosTab.tsx:749 | sempre | FormacaoPrecosTab.tsx:735 |
| campo | input "Descrição do item" | FormacaoPrecosTab.tsx:815 | sempre | FormacaoPrecosTab.tsx:803 |
| botão ou clique | div: · `· ${it.codigo}` R$ pt-BR · por unidade · vem por embalagem [onClick={() => selecionarItem(it)}] | FormacaoPrecosTab.tsx:834 | open E res.itens.length > 0 | FormacaoPrecosTab.tsx:820 |
| botão ou clique | Botao: Inserir como kit (1 linha) [onClick={() => selecionarProdutoKit(p)}] | FormacaoPrecosTab.tsx:882 | open E res.produtos.length > 0 | FormacaoPrecosTab.tsx:868 |
| botão ou clique | Botao: Expandir componentes BOM [onClick={() => expandirBom(p)}] | FormacaoPrecosTab.tsx:885 | open E res.produtos.length > 0 | FormacaoPrecosTab.tsx:871 |
| aviso ou selo | Não foi possível buscar no catálogo ( ). Isso não quer dizer que o item não exista ; o que aparece é só o que… | FormacaoPrecosTab.tsx:896 | open E erroBusca | FormacaoPrecosTab.tsx:882 |
| botão ou clique | Botao: Tentar de novo [onClick={() => buscar(q)}] | FormacaoPrecosTab.tsx:896 | open E erroBusca | FormacaoPrecosTab.tsx:882 |
| botão ou clique | div: Criar " novo item " no catálogo [onClick={() => { setOpen(false); setCriando(true); }}] | FormacaoPrecosTab.tsx:917 | open E !erroBusca && podeCriarItem | FormacaoPrecosTab.tsx:903 |
| janela ou peça | CriarItemModal: [onClose={() => setCriando(false)}] | FormacaoPrecosTab.tsx:929 | criando | FormacaoPrecosTab.tsx:918 |
| campo | input "Quantidade deste produto por unidade do item" | FormacaoPrecosTab.tsx:968 | sempre | FormacaoPrecosTab.tsx:954 |
| campo | ProdutoAutocomplete {item.produto} | FormacaoPrecosTab.tsx:992 | sempre | FormacaoPrecosTab.tsx:978 |
| campo | CampoMoeda "Custo unitário do produto" | FormacaoPrecosTab.tsx:1006 | sempre | FormacaoPrecosTab.tsx:993 |
| campo | input {modoTabela ? 'Desconto % do produto' : 'Markup % do produto'} | FormacaoPrecosTab.tsx:1016 | readOnly={!!usarMarkupGlobal} | FormacaoPrecosTab.tsx:1002 |
| campo | input "DIFAL % do produto" | FormacaoPrecosTab.tsx:1027 | readOnly={usarParamsGlobais} | FormacaoPrecosTab.tsx:1013 |
| aviso ou selo | Vendendo abaixo do custo da última nota Custo orçado abaixo da última nota ( . , % menor): a última entrada d… | FormacaoPrecosTab.tsx:1046 | aviso | FormacaoPrecosTab.tsx:1033 |
| campo | input "Marca" | FormacaoPrecosTab.tsx:1057 | sempre | FormacaoPrecosTab.tsx:1043 |
| campo | input "Modelo" | FormacaoPrecosTab.tsx:1059 | sempre | FormacaoPrecosTab.tsx:1045 |
| botão ou clique | Botao: Menos Custo/impostos [onClick={() => setAberto(v => !v)}] | FormacaoPrecosTab.tsx:1063 | sempre | FormacaoPrecosTab.tsx:1049 |
| botão ou clique | Botao: "Remover item" [onClick={onRemove}] | FormacaoPrecosTab.tsx:1067 | sempre | FormacaoPrecosTab.tsx:1053 |
| campo | select {item.moeda} | FormacaoPrecosTab.tsx:1080 | aberto | FormacaoPrecosTab.tsx:1067 |
| campo | CampoMoeda "Custo unitário do produto (dentro de Custo/impostos)" | FormacaoPrecosTab.tsx:1087 | aberto | FormacaoPrecosTab.tsx:1074 |
| campo | input {item.ipi_pct} | FormacaoPrecosTab.tsx:1092 | aberto | FormacaoPrecosTab.tsx:1078 |
| campo | input {item.st_pct} | FormacaoPrecosTab.tsx:1097 | aberto | FormacaoPrecosTab.tsx:1078 |
| aba ou filtro | Chips {[{ id: 'CUSTO', rotulo: 'CUSTO' }, { id: 'TABELA', rotulo: 'TABELA' }]} | FormacaoPrecosTab.tsx:1103 | aberto | FormacaoPrecosTab.tsx:1089 |
| campo | input "DIFAL % do produto (dentro de Custo/impostos)" | FormacaoPrecosTab.tsx:1117 | aberto E readOnly={usarParamsGlobais} | FormacaoPrecosTab.tsx:1103 |
| campo | input {usarParamsGlobais ? params.imposto_pct : item.imposto_pct} | FormacaoPrecosTab.tsx:1126 | aberto E readOnly={usarParamsGlobais} | FormacaoPrecosTab.tsx:1103 |
| aviso ou selo | ERRO ERRO OK | FormacaoPrecosTab.tsx:1142 | aberto | FormacaoPrecosTab.tsx:1129 |
| campo | input {item.prazo_entrega\|\|''} | FormacaoPrecosTab.tsx:1152 | aberto | FormacaoPrecosTab.tsx:1139 |
| campo | input {item.garantia\|\|''} | FormacaoPrecosTab.tsx:1157 | aberto | FormacaoPrecosTab.tsx:1144 |
| campo | select {item.fornecedor_regime\|\|''} | FormacaoPrecosTab.tsx:1162 | aberto | FormacaoPrecosTab.tsx:1149 |
| campo | input {item.ncm\|\|''} | FormacaoPrecosTab.tsx:1170 | aberto | FormacaoPrecosTab.tsx:1157 |
| campo | select {item.origem_produto\|\|''} | FormacaoPrecosTab.tsx:1175 | aberto | FormacaoPrecosTab.tsx:1162 |
| campo | input {item.icms_pct\|\|0} | FormacaoPrecosTab.tsx:1183 | aberto | FormacaoPrecosTab.tsx:1169 |
| campo | input {item.iss_pct\|\|0} | FormacaoPrecosTab.tsx:1188 | aberto | FormacaoPrecosTab.tsx:1169 |
| mensagem | 'Não foi possível ler as propostas desta formação: ' + error.message + '\n\nA lista de propostas abaixo pode … | FormacaoPrecosTab.tsx:1241 | se error | FormacaoPrecosTab.tsx:1349 |
| mensagem | `Desconto máximo permitido é ${maxDesc}%.` | FormacaoPrecosTab.tsx:1260 | se desconto > maxDesc | FormacaoPrecosTab.tsx:1215 |
| mensagem | 'Erro: ' + error.message | FormacaoPrecosTab.tsx:1277 | se error | FormacaoPrecosTab.tsx:1230 |
| mensagem | 'Proposta salva!' | FormacaoPrecosTab.tsx:1279 | sempre | FormacaoPrecosTab.tsx:1230 |
| botão ou clique | Botao: Voltar [onClick={() => setAberta(null)}] | FormacaoPrecosTab.tsx:1302 | se cotacaoAberta | FormacaoPrecosTab.tsx:1257 |
| botão ou clique | Botao: "Copiar o link desta formação" [onClick={() => copiarLinkDoRegistroComAviso('formacao_precos', 'pre…] | FormacaoPrecosTab.tsx:1312 | se cotacaoAberta | FormacaoPrecosTab.tsx:1254 |
| link e endereço | copiarLinkDoRegistroComAviso('formacao_precos', 'preco', cotacaoAberta.id, 'da formação') | FormacaoPrecosTab.tsx:1313 | se cotacaoAberta | FormacaoPrecosTab.tsx:1255 |
| coluna | Produto / Descrição | FormacaoPrecosTab.tsx:1321 | se cotacaoAberta | FormacaoPrecosTab.tsx:1268 |
| coluna | Qt/un. | FormacaoPrecosTab.tsx:1322 | se cotacaoAberta | FormacaoPrecosTab.tsx:1270 |
| coluna | Custo Unit. | FormacaoPrecosTab.tsx:1324 | se cotacaoAberta | FormacaoPrecosTab.tsx:1271 |
| coluna | Custo Total | FormacaoPrecosTab.tsx:1325 | se cotacaoAberta | FormacaoPrecosTab.tsx:1272 |
| coluna | DIFAL | FormacaoPrecosTab.tsx:1326 | se cotacaoAberta | FormacaoPrecosTab.tsx:1273 |
| coluna | Valor Unit. | FormacaoPrecosTab.tsx:1327 | se cotacaoAberta | FormacaoPrecosTab.tsx:1274 |
| coluna | Valor Total | FormacaoPrecosTab.tsx:1328 | se cotacaoAberta | FormacaoPrecosTab.tsx:1275 |
| coluna | Imposto | FormacaoPrecosTab.tsx:1329 | se cotacaoAberta | FormacaoPrecosTab.tsx:1276 |
| coluna | Lucro% | FormacaoPrecosTab.tsx:1330 | se cotacaoAberta | FormacaoPrecosTab.tsx:1277 |
| campo | input {desconto} | FormacaoPrecosTab.tsx:1381 | se cotacaoAberta | FormacaoPrecosTab.tsx:1315 |
| campo | textarea "Condições especiais, validade da proposta, notas..." | FormacaoPrecosTab.tsx:1405 | se cotacaoAberta | FormacaoPrecosTab.tsx:1339 |
| botão ou clique | Botao: Salvando... Salvar Proposta [onClick={salvarProposta}] | FormacaoPrecosTab.tsx:1410 | se cotacaoAberta E disabled={salvando} | FormacaoPrecosTab.tsx:1342 |
| campo | input "Buscar preço formado (nome, empresa, OP, autor, item)…" | FormacaoPrecosTab.tsx:1444 | sempre | FormacaoPrecosTab.tsx:1437 |
| botão ou clique | Botao: Categorias [onClick={() => setGerindoCat(g => !g)}] | FormacaoPrecosTab.tsx:1448 | temPoderDeGerente(currentUser) | FormacaoPrecosTab.tsx:1441 |
| botão ou clique | Botao: Excluídas [onClick={() => setVerExcluidas(v => !v)}] | FormacaoPrecosTab.tsx:1451 | ehAdminOuGerente(currentUser) | FormacaoPrecosTab.tsx:1444 |
| aviso ou selo | Não foi possível ler as formações ( ). Isso não quer dizer que não haja formação salva ; a lista abaixo é a d… | FormacaoPrecosTab.tsx:1456 | erroLeitura | FormacaoPrecosTab.tsx:1450 |
| botão ou clique | Botao: Tentar de novo [onClick={carregarCotacoes}] | FormacaoPrecosTab.tsx:1456 | erroLeitura | FormacaoPrecosTab.tsx:1450 |
| botão ou clique | Botao: Editar [onClick={() => onEditar(m)}] | FormacaoPrecosTab.tsx:1489 | onEditar | FormacaoPrecosTab.tsx:1472 |
| botão ou clique | Botao: Clonar [onClick={() => onClonar(m)}] | FormacaoPrecosTab.tsx:1492 | onClonar | FormacaoPrecosTab.tsx:1473 |
| botão ou clique | Botao: {'Excluir ' + (m.nome \|\| 'formação sem nome')} [onClick={() => setExcluindo(m)}] | FormacaoPrecosTab.tsx:1495 | podeExcluirFormacao(currentUser, familiasDaLista.get(raizDaCotacao(m)) \|\| [m], m.id) | FormacaoPrecosTab.tsx:1474 |
| botão ou clique | Botao: Abrir [onClick={() => abrirCotacao(m)}] | FormacaoPrecosTab.tsx:1497 | sempre | FormacaoPrecosTab.tsx:1434 |
| janela ou peça | ExcluirFormacaoModal: {excluindo.id} [onClose={() => setExcluindo(null)}] | FormacaoPrecosTab.tsx:1506 | excluindo | FormacaoPrecosTab.tsx:1489 |
| coluna | (sem texto) | FormacaoPrecosTab.tsx:1534 | sempre | FormacaoPrecosTab.tsx:1517 |
| botão ou clique | Botao: Mostrar resumo Recolher [onClick={() => setRecolhido(r => !r)}] | FormacaoPrecosTab.tsx:1548 | sempre | FormacaoPrecosTab.tsx:1531 |
| botão ou clique | Botao: {aberto ? 'Esconder composição' : 'Ver composição (custos, impostos, margem)'} [onClick={() => alterna… | FormacaoPrecosTab.tsx:1613 | !recolhido | FormacaoPrecosTab.tsx:1589 |
| botão ou clique | span: "Ir para este item na composição" [onClick={() => onSelecionar(lc.nome, ic.nome)}] | FormacaoPrecosTab.tsx:1616 | !recolhido | FormacaoPrecosTab.tsx:1592 |
| coluna | (sem texto) | FormacaoPrecosTab.tsx:1632 | !recolhido E aberto | FormacaoPrecosTab.tsx:1597 |
| coluna | Unitário médio Unitário (1 un.) | FormacaoPrecosTab.tsx:1633 | !recolhido E aberto | FormacaoPrecosTab.tsx:1609 |
| coluna | Total (× ) | FormacaoPrecosTab.tsx:1634 | !recolhido E aberto | FormacaoPrecosTab.tsx:1610 |
| coluna | (sem texto) | FormacaoPrecosTab.tsx:1652 | !recolhido E aberto E ic.subgrupos.length > 0 | FormacaoPrecosTab.tsx:1627 |
| mensagem | 'O navegador bloqueou a janela de impressão.' | FormacaoPrecosTab.tsx:1715 | se !w | FormacaoPrecosTab.tsx:1691 |
| impressão ou planilha | w.print | FormacaoPrecosTab.tsx:1737 | sempre | FormacaoPrecosTab.tsx:1713 |
| botão ou clique | div: Resumo da formação ` · ${categoria}` ` · v${versao}` Imprimir / PDF Fechar (médio) Total geral info Impo… | FormacaoPrecosTab.tsx:1741 | sempre | FormacaoPrecosTab.tsx:1717 |
| botão ou clique | Botao: Imprimir / PDF [onClick={imprimir}] | FormacaoPrecosTab.tsx:1749 | sempre | FormacaoPrecosTab.tsx:1720 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FormacaoPrecosTab.tsx:1750 | sempre | FormacaoPrecosTab.tsx:1717 |
| coluna | (sem texto) | FormacaoPrecosTab.tsx:1758 | sempre | FormacaoPrecosTab.tsx:1728 |
| mensagem | error.code === '23505' ? 'Estas formações já estão vinculadas.' : 'Não foi possível vincular as formações: ' … | FormacaoPrecosTab.tsx:1848 | se error | FormacaoPrecosTab.tsx:1810 |
| pergunta | `Desvincular "${v.cot.nome \|\| 'formação sem nome'}" desta formação?\n\nNenhuma das duas é apagada; só deixa… | FormacaoPrecosTab.tsx:1853 | sempre | FormacaoPrecosTab.tsx:1815 |
| mensagem | 'Não foi possível desvincular: ' + error.message | FormacaoPrecosTab.tsx:1856 | se error | FormacaoPrecosTab.tsx:1818 |
| botão ou clique | Botao: Vincular outra formação [onClick={abrirEscolha}] | FormacaoPrecosTab.tsx:1866 | !adicionando | FormacaoPrecosTab.tsx:1828 |
| botão ou clique | Botao: Abrir [onClick={() => aoAbrir(v.cot.id)}] | FormacaoPrecosTab.tsx:1877 | sempre | FormacaoPrecosTab.tsx:1839 |
| botão ou clique | Botao: {`Desvincular ${v.cot.nome \|\| 'formação'}`} [onClick={() => desvincular(v)}] | FormacaoPrecosTab.tsx:1878 | sempre | FormacaoPrecosTab.tsx:1840 |
| campo | SelectBusca "Procure a formação (nome ou órgão)" | FormacaoPrecosTab.tsx:1884 | adicionando | FormacaoPrecosTab.tsx:1847 |
| botão ou clique | Botao: Vincular [onClick={vincular}] | FormacaoPrecosTab.tsx:1886 | adicionando E disabled={!escolha \|\| ocupado} | FormacaoPrecosTab.tsx:1848 |
| botão ou clique | Botao: Cancelar [onClick={() => { setAdicionando(false); setEscolha(''); }}] | FormacaoPrecosTab.tsx:1887 | adicionando | FormacaoPrecosTab.tsx:1849 |
| link e endereço | useAbaNoEndereco({ tela: embutido ? '' : 'formacao_precos' }) | FormacaoPrecosTab.tsx:1958 | sempre | FormacaoPrecosTab.tsx:1920 |
| link e endereço | useRegistroNoEndereco({ tela: embutido ? '' : 'formacao_precos', tipo: 'preco', rotulo: 'a formação de preços… | FormacaoPrecosTab.tsx:1966 | sempre | FormacaoPrecosTab.tsx:1931 |
| link e endereço | irParaEndereco(montarEnderecoDaAba('formacao_precos', [a]), { substituir: true }) | FormacaoPrecosTab.tsx:1979 | se noDetalhe | FormacaoPrecosTab.tsx:1948 |
| pergunta | 'O DIFAL e o Imposto estão valendo pelos parâmetros globais, para todos os itens.\n\nLiberar a edição item a … | FormacaoPrecosTab.tsx:2051 | sempre | FormacaoPrecosTab.tsx:2020 |
| pergunta | 'O Markup Global está valendo para todos os itens.\n\nLiberar a edição do markup item a item? Cada item fica … | FormacaoPrecosTab.tsx:2057 | sempre | FormacaoPrecosTab.tsx:2026 |
| chega de fora | 'beforeunload' | FormacaoPrecosTab.tsx:2130 | sempre | FormacaoPrecosTab.tsx:2099 |
| mensagem | 'Este rascunho é antigo e não dizia a plataforma: ficou a que está gravada na formação. Confira antes de salv… | FormacaoPrecosTab.tsx:2179 | se plat.mantida | FormacaoPrecosTab.tsx:2148 |
| mensagem | 'Erro ao vincular: ' + error.message | FormacaoPrecosTab.tsx:2280 | se error | FormacaoPrecosTab.tsx:2249 |
| mensagem | 'Vinculada, mas o registro no histórico da formação não foi gravado: ' + erroLogImp.message | FormacaoPrecosTab.tsx:2286 | se erroLogImp | FormacaoPrecosTab.tsx:2255 |
| mensagem | `${lista.length} formações vinculadas a este processo. Troque entre elas pelo seletor de versões.` | FormacaoPrecosTab.tsx:2294 | se lista.length > 1 | FormacaoPrecosTab.tsx:2263 |
| pergunta | 'Há alterações não salvas nesta formação. Desvincular mesmo assim? (as alterações ficam só no rascunho)' | FormacaoPrecosTab.tsx:2303 | temNaoSalvo | FormacaoPrecosTab.tsx:2272 |
| pergunta | `Desvincular "${atual.nome \|\| 'formação sem nome'}" (v${atual.versao \|\| 1}) deste processo?\n\n` + 'A for… | FormacaoPrecosTab.tsx:2304 | sempre | FormacaoPrecosTab.tsx:2273 |
| mensagem | 'Não foi possível desvincular: o histórico da formação não aceitou o registro (' + erroLogDes.message + ').' | FormacaoPrecosTab.tsx:2312 | se erroLogDes | FormacaoPrecosTab.tsx:2281 |
| mensagem | 'A ligação antiga da formação com este processo NÃO foi limpa (' + erroColuna.message + '): ela pode continua… | FormacaoPrecosTab.tsx:2317 | se erroColuna | FormacaoPrecosTab.tsx:2286 |
| mensagem | 'Erro ao desvincular: ' + error.message | FormacaoPrecosTab.tsx:2320 | se error | FormacaoPrecosTab.tsx:2289 |
| mensagem | 'Formação desvinculada deste processo.' | FormacaoPrecosTab.tsx:2325 | sempre | FormacaoPrecosTab.tsx:2294 |
| chega de fora | 'mousemove' | FormacaoPrecosTab.tsx:2366 | sempre | FormacaoPrecosTab.tsx:2336 |
| chega de fora | 'mouseup' | FormacaoPrecosTab.tsx:2367 | sempre | FormacaoPrecosTab.tsx:2337 |
| mensagem | 'A alteração foi feita, mas NÃO foi registrada no histórico da formação finalizada: ' + error.message | FormacaoPrecosTab.tsx:2446 | se error | FormacaoPrecosTab.tsx:2417 |
| pergunta | 'o item "' + (aRemover?.produto \|\| 'sem nome') + '" desta formação' | FormacaoPrecosTab.tsx:2454 | sempre | FormacaoPrecosTab.tsx:2425 |
| pergunta | `Nome do 1º subgrupo de "${grupoAtivoValido}".\nOs produtos que já estão no item vão para ele.` | FormacaoPrecosTab.tsx:2502 | sempre | FormacaoPrecosTab.tsx:2473 |
| pergunta | copiarDe ? `Nome do novo subgrupo — começa com uma CÓPIA dos produtos de "${copiarDe}" (depois é só ajustar):… | FormacaoPrecosTab.tsx:2513 | sempre | FormacaoPrecosTab.tsx:2485 |
| mensagem | `Já existe o subgrupo "${n}" em ${grupoAtivoValido}.` | FormacaoPrecosTab.tsx:2518 | se subsDoItem.includes(n) | FormacaoPrecosTab.tsx:2489 |
| pergunta | `Quantas unidades no subgrupo "${n}"?` | FormacaoPrecosTab.tsx:2519 | sempre | FormacaoPrecosTab.tsx:2490 |
| mensagem | 'Informe uma quantidade maior que zero.' | FormacaoPrecosTab.tsx:2520 | se !(qtd > 0) | FormacaoPrecosTab.tsx:2491 |
| pergunta | 'Renomear subgrupo:' | FormacaoPrecosTab.tsx:2531 | sempre | FormacaoPrecosTab.tsx:2502 |
| mensagem | `Já existe o subgrupo "${n}".` | FormacaoPrecosTab.tsx:2534 | se subsDoItem.includes(n) | FormacaoPrecosTab.tsx:2505 |
| pergunta | `Desfazer os subgrupos de "${grupoAtivoValido}"? Os produtos continuam no item, e o "Dividir por" volta para … | FormacaoPrecosTab.tsx:2548 | se subsDoItem.length === 1 | FormacaoPrecosTab.tsx:2519 |
| pergunta | `Remover o subgrupo "${sub}" e os seus ${n} produto(s)?` | FormacaoPrecosTab.tsx:2558 | sempre | FormacaoPrecosTab.tsx:2529 |
| pergunta | `Nome do novo Item do edital (em ${loteAtivoValido}):` | FormacaoPrecosTab.tsx:2569 | sempre | FormacaoPrecosTab.tsx:2540 |
| mensagem | `Já existe "${nomeFinal}" em ${loteAtivoValido}.` | FormacaoPrecosTab.tsx:2572 | se gruposNomes.includes(nomeFinal) | FormacaoPrecosTab.tsx:2543 |
| pergunta | 'Renomear Item do edital:' | FormacaoPrecosTab.tsx:2577 | sempre | FormacaoPrecosTab.tsx:2548 |
| mensagem | `Já existe "${nomeFinal}" em ${loteAtivoValido}.` | FormacaoPrecosTab.tsx:2580 | se gruposNomes.includes(nomeFinal) | FormacaoPrecosTab.tsx:2543 |
| pergunta | `Remover o Item "${nome}" de ${loteAtivoValido} e todos os seus ${n} componente(s)?` | FormacaoPrecosTab.tsx:2587 | sempre | FormacaoPrecosTab.tsx:2558 |
| pergunta | 'Nome do novo Lote:' | FormacaoPrecosTab.tsx:2601 | sempre | FormacaoPrecosTab.tsx:2572 |
| mensagem | `Já existe o "${nomeFinal}".` | FormacaoPrecosTab.tsx:2604 | se lotesNomes.includes(nomeFinal) | FormacaoPrecosTab.tsx:2575 |
| pergunta | 'Renomear Lote:' | FormacaoPrecosTab.tsx:2610 | sempre | FormacaoPrecosTab.tsx:2581 |
| mensagem | `Já existe o "${nomeFinal}".` | FormacaoPrecosTab.tsx:2613 | se lotesNomes.includes(nomeFinal) | FormacaoPrecosTab.tsx:2575 |
| pergunta | `Remover o "${nome}" inteiro, com todos os seus itens e ${n} componente(s)?` | FormacaoPrecosTab.tsx:2621 | sempre | FormacaoPrecosTab.tsx:2592 |
| pergunta | 'Esta formação tem alterações NÃO salvas.\n\n' + 'Trocar de versão mesmo assim? As alterações ficam no rascun… | FormacaoPrecosTab.tsx:2666 | se temNaoSalvo | FormacaoPrecosTab.tsx:2638 |
| pergunta | 'Esta formação tem alterações NÃO salvas.\n\nAbrir a outra mesmo assim? As alterações ficam no rascunho desta… | FormacaoPrecosTab.tsx:2687 | se temNaoSalvo | FormacaoPrecosTab.tsx:2658 |
| mensagem | 'Não foi possível abrir a formação vinculada: ' + (error?.message \|\| 'formação não encontrada') | FormacaoPrecosTab.tsx:2693 | se error \|\| !data | FormacaoPrecosTab.tsx:2664 |
| mensagem | `Seu trabalho foi gravado como a versão ${proximaVersao}. A versão de ${conflito?.dono \|\| 'outra pessoa'} c… | FormacaoPrecosTab.tsx:2781 | sempre | FormacaoPrecosTab.tsx:2752 |
| mensagem | 'Erro ao gravar como nova versão: ' + (err as Error).message | FormacaoPrecosTab.tsx:2783 | sempre | FormacaoPrecosTab.tsx:2754 |
| mensagem | 'Não foi possível ler a versão salva por outra pessoa: ' + erroRec.message + '\n\nNada foi descartado — o seu… | FormacaoPrecosTab.tsx:2794 | se erroRec | FormacaoPrecosTab.tsx:2765 |
| mensagem | 'Erro ao salvar: ' + error.message | FormacaoPrecosTab.tsx:2852 | se error | FormacaoPrecosTab.tsx:2823 |
| mensagem | (editandoId ? 'Cotação atualizada!' : 'Modelo salvo!') + avisoVinculoSalvar | FormacaoPrecosTab.tsx:2855 | sempre | FormacaoPrecosTab.tsx:2826 |
| pergunta | 'Há alterações não salvas nesta formação. Excluir mesmo assim? (elas são descartadas junto)' | FormacaoPrecosTab.tsx:2940 | temNaoSalvo | FormacaoPrecosTab.tsx:2911 |
| pergunta | 'Limpar cotação atual e iniciar nova?' | FormacaoPrecosTab.tsx:2959 | sempre | FormacaoPrecosTab.tsx:2930 |
| mensagem | 'Erro ao clonar: ' + error.message | FormacaoPrecosTab.tsx:3013 | se error | FormacaoPrecosTab.tsx:2984 |
| mensagem | 'Vincule uma OP/OS primeiro para gerar o PDF.' | FormacaoPrecosTab.tsx:3023 | se !oplVinculada | FormacaoPrecosTab.tsx:2994 |
| mensagem | 'Adicione itens antes de finalizar.' | FormacaoPrecosTab.tsx:3024 | se itens.length === 0 | FormacaoPrecosTab.tsx:2995 |
| mensagem | semPdf | FormacaoPrecosTab.tsx:3026 | se semPdf | FormacaoPrecosTab.tsx:2997 |
| pergunta | 'Finalizar esta formação de preços e gerar o PDF?\n\nO PDF fica nos anexos da OP, que qualquer setor abre: le… | FormacaoPrecosTab.tsx:3027 | sempre | FormacaoPrecosTab.tsx:2998 |
| mensagem | `PDF gerado e anexado à OP ${oplVinculada.opl}!\n\nO arquivo está disponível nos anexos da OP.` | FormacaoPrecosTab.tsx:3141 | sempre | FormacaoPrecosTab.tsx:3112 |
| mensagem | 'Erro ao finalizar: ' + (err as Error).message | FormacaoPrecosTab.tsx:3144 | se !tratarFalhaDeArquivoNovo(err) | FormacaoPrecosTab.tsx:3115 |
| mensagem | 'Formação de preços registrada como versão final!' + avisoVinculoVersao | FormacaoPrecosTab.tsx:3264 | sempre | FormacaoPrecosTab.tsx:3235 |
| mensagem | 'Erro ao registrar versão: ' + (err as Error).message | FormacaoPrecosTab.tsx:3266 | sempre | FormacaoPrecosTab.tsx:3237 |
| pergunta | 'Marcar esta versão como a VENCEDORA do pregão/licitação?' | FormacaoPrecosTab.tsx:3276 | sempre | FormacaoPrecosTab.tsx:3247 |
| mensagem | 'Não foi possível marcar a vencedora: ' + erroDesmarcar.message + '\n\nNada foi alterado.' | FormacaoPrecosTab.tsx:3280 | se erroDesmarcar | FormacaoPrecosTab.tsx:3251 |
| mensagem | 'As vencedoras anteriores foram desmarcadas, mas esta versão NÃO pôde ser marcada (' + erroMarcar.message + '… | FormacaoPrecosTab.tsx:3283 | se erroMarcar | FormacaoPrecosTab.tsx:3254 |
| mensagem | 'Versão marcada como vencedora!' | FormacaoPrecosTab.tsx:3297 | sempre | FormacaoPrecosTab.tsx:3268 |
| mensagem | 'Só uma versão finalizada pode ser a versão final.' | FormacaoPrecosTab.tsx:3304 | se m.status !== 'finalizada' | FormacaoPrecosTab.tsx:3275 |
| pergunta | `Tornar a v${m.versao \|\| 1} a versão FINAL desta formação?\n\nÉ ela que passa a valer: abre primeiro, vale … | FormacaoPrecosTab.tsx:3305 | sempre | FormacaoPrecosTab.tsx:3276 |
| mensagem | 'Não foi possível trocar a versão final: ' + erroDesmarcar.message + '\n\nNada foi alterado.' | FormacaoPrecosTab.tsx:3308 | se erroDesmarcar | FormacaoPrecosTab.tsx:3279 |
| mensagem | 'A marca da versão final anterior foi retirada, mas a v' + (m.versao \|\| 1) + ' NÃO pôde ser marcada (' + er… | FormacaoPrecosTab.tsx:3310 | se erroMarcar | FormacaoPrecosTab.tsx:3281 |
| mensagem | 'A v' + (m.versao \|\| 1) + ' agora é a versão final.' | FormacaoPrecosTab.tsx:3323 | sempre | FormacaoPrecosTab.tsx:3294 |
| mensagem | 'Salve ou finalize a cotação antes de ver o histórico.' | FormacaoPrecosTab.tsx:3329 | se !editandoId | FormacaoPrecosTab.tsx:3300 |
| mensagem | 'Não foi possível ler o histórico completo (' + (erroVersoes \|\| erroLogs)!.message + '). O que aparece pode… | FormacaoPrecosTab.tsx:3342 | se erroVersoes \|\| erroLogs | FormacaoPrecosTab.tsx:3313 |
| aba ou filtro | Abas {[ { id: 'formacao', rotulo: 'Formação de Preços', icone: mdiChartBar }, { id: 'precos_formados', rotulo… | FormacaoPrecosTab.tsx:3354 | !embutido | FormacaoPrecosTab.tsx:4032 |
| aviso ou selo | Não foi possível ler as formações deste processo ( ). Isso não quer dizer que não haja formação salva — não c… | FormacaoPrecosTab.tsx:3371 | (embutido \|\| abaAtiva === 'formacao') E erroVinculo | FormacaoPrecosTab.tsx:3324 |
| botão ou clique | Botao: Tentar de novo [onClick={carregarFormacoesVinculo}] | FormacaoPrecosTab.tsx:3371 | (embutido \|\| abaAtiva === 'formacao') E erroVinculo | FormacaoPrecosTab.tsx:3324 |
| aviso ou selo | Ligada a este processo: `${f.nome \|\| 'sem nome'} v${f.versao \|\| 1}${f.criado_por ? ' (por ' + f.criado_po… | FormacaoPrecosTab.tsx:3376 | (embutido \|\| abaAtiva === 'formacao') E !erroVinculo && vinculoDeOutroSetor.length > 0 | FormacaoPrecosTab.tsx:3329 |
| aviso ou selo | Não foi possível ler a lista de plataformas ( ). A plataforma desta formação continua gravada e não se perde … | FormacaoPrecosTab.tsx:3381 | (embutido \|\| abaAtiva === 'formacao') E erroPlataformas | FormacaoPrecosTab.tsx:3329 |
| aviso ou selo | A plataforma gravada nesta formação não existe mais no cadastro , então o desconto e a retenção dela não entr… | FormacaoPrecosTab.tsx:3386 | (embutido \|\| abaAtiva === 'formacao') E plataformaNaoMostrada(plataformas, plataformaId, plataformasLidas) | FormacaoPrecosTab.tsx:3340 |
| janela | "modal-overlay acn-fp-overlay acn-fp-conf-overlay" | FormacaoPrecosTab.tsx:3397 | (embutido \|\| abaAtiva === 'formacao') E conflito | FormacaoPrecosTab.tsx:3350 |
| botão ou clique | Botao: Gravar o meu como uma NOVA versão Preserva os dois trabalhos. Recomendado. [onClick={() => gravarComoN… | FormacaoPrecosTab.tsx:3415 | (embutido \|\| abaAtiva === 'formacao') E conflito E disabled={resolvendoConflito} | FormacaoPrecosTab.tsx:3360 |
| botão ou clique | Botao: Descartar o meu e abrir a versão de [onClick={descartarERecarregar}] | FormacaoPrecosTab.tsx:3422 | (embutido \|\| abaAtiva === 'formacao') E conflito E disabled={resolvendoConflito} | FormacaoPrecosTab.tsx:3368 |
| botão ou clique | Botao: Cancelar e continuar editando [onClick={() => setConflito(null)}] | FormacaoPrecosTab.tsx:3425 | (embutido \|\| abaAtiva === 'formacao') E conflito E disabled={resolvendoConflito} | FormacaoPrecosTab.tsx:3371 |
| aviso ou selo | Há alterações não salvas desta formação neste computador Guardadas automaticamente em pt-BR 2-digit 2-digit 2… | FormacaoPrecosTab.tsx:3439 | (embutido \|\| abaAtiva === 'formacao') E rascunhoPendente | FormacaoPrecosTab.tsx:3383 |
| botão ou clique | Botao: Restaurar [onClick={restaurarRascunho}] | FormacaoPrecosTab.tsx:3440 | (embutido \|\| abaAtiva === 'formacao') E rascunhoPendente | FormacaoPrecosTab.tsx:3384 |
| botão ou clique | Botao: Descartar [onClick={() => descartarRascunho(rascunhoPendente.id)}] | FormacaoPrecosTab.tsx:3441 | (embutido \|\| abaAtiva === 'formacao') E rascunhoPendente | FormacaoPrecosTab.tsx:3385 |
| botão ou clique | Botao: Ir para a final (v ) [onClick={() => trocarVersao(final.id)}] | FormacaoPrecosTab.tsx:3472 | (embutido \|\| abaAtiva === 'formacao') E vinculo E NÃO (carregandoVinculo) E formacoesVinculo.length > 0 E antiga | FormacaoPrecosTab.tsx:3416 |
| botão ou clique | Botao: Versões ( ) [onClick={() => setModalVersoes(true)}] | FormacaoPrecosTab.tsx:3477 | (embutido \|\| abaAtiva === 'formacao') E vinculo E NÃO (carregandoVinculo) E formacoesVinculo.length > 0 E formacoesVinculo.length > 1 | FormacaoPrecosTab.tsx:3421 |
| botão ou clique | Botao: Desvincular [onClick={desvincularFormacao}] | FormacaoPrecosTab.tsx:3484 | (embutido \|\| abaAtiva === 'formacao') E vinculo E NÃO (carregandoVinculo) E editandoId && formacoesVinculo.some((m) => m.id === editandoId) && temPoderDeGerente(currentUser) | FormacaoPrecosTab.tsx:3428 |
| botão ou clique | Botao: Nova formação [onClick={novaQuotacao}] | FormacaoPrecosTab.tsx:3489 | (embutido \|\| abaAtiva === 'formacao') E vinculo E NÃO (carregandoVinculo) | FormacaoPrecosTab.tsx:3433 |
| botão ou clique | Botao: Importar Formação [onClick={() => { setModalImportar(true); carregarModelos(); }}] | FormacaoPrecosTab.tsx:3490 | (embutido \|\| abaAtiva === 'formacao') E vinculo E NÃO (carregandoVinculo) | FormacaoPrecosTab.tsx:3434 |
| aviso ou selo | EDITANDO | FormacaoPrecosTab.tsx:3515 | (embutido \|\| abaAtiva === 'formacao') E (nomeCotacao \|\| editandoId \|\| temNaoSalvo) E editandoId | FormacaoPrecosTab.tsx:3446 |
| aviso ou selo | Finalizada v ` · ${finalizadaPorNome}` | FormacaoPrecosTab.tsx:3519 | (embutido \|\| abaAtiva === 'formacao') E (nomeCotacao \|\| editandoId \|\| temNaoSalvo) E statusCotacao === 'finalizada' | FormacaoPrecosTab.tsx:3448 |
| aviso ou selo | Versão Vencedora | FormacaoPrecosTab.tsx:3524 | (embutido \|\| abaAtiva === 'formacao') E (nomeCotacao \|\| editandoId \|\| temNaoSalvo) E vencedoraAtual | FormacaoPrecosTab.tsx:3450 |
| aviso ou selo | Alterações não salvas | FormacaoPrecosTab.tsx:3529 | (embutido \|\| abaAtiva === 'formacao') E (nomeCotacao \|\| editandoId \|\| temNaoSalvo) E temNaoSalvo | FormacaoPrecosTab.tsx:3451 |
| aviso ou selo | Última alteração: pt-BR 2-digit 2-digit 2-digit 2-digit ` · ${ultimaAlteracao.por}` | FormacaoPrecosTab.tsx:3534 | (embutido \|\| abaAtiva === 'formacao') E (nomeCotacao \|\| editandoId \|\| temNaoSalvo) E ultimaAlteracao?.em | FormacaoPrecosTab.tsx:3453 |
| botão ou clique | Botao: Carregar Modelo [onClick={() => { setModalCarregar(true); carregarModelos(); }}] | FormacaoPrecosTab.tsx:3543 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3491 |
| botão ou clique | Botao: Atualizar Cotação Salvar Modelo [onClick={() => setModalSalvar(true)}] | FormacaoPrecosTab.tsx:3546 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3457 |
| botão ou clique | Botao: Nova Cotação [onClick={novaQuotacao}] | FormacaoPrecosTab.tsx:3549 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3494 |
| botão ou clique | Botao: Resumo [onClick={() => setModalResumo(true)}] | FormacaoPrecosTab.tsx:3553 | (embutido \|\| abaAtiva === 'formacao') E itens.length > 0 | FormacaoPrecosTab.tsx:3480 |
| botão ou clique | Botao: finalizada Registrar Nova Versão Final Registrar Versão Final [onClick={() => { setSenhaConfirm(''); s… | FormacaoPrecosTab.tsx:3559 | (embutido \|\| abaAtiva === 'formacao') E itens.length > 0 | FormacaoPrecosTab.tsx:3462 |
| botão ou clique | Botao: Histórico [onClick={abrirHistorico}] | FormacaoPrecosTab.tsx:3566 | (embutido \|\| abaAtiva === 'formacao') E editandoId | FormacaoPrecosTab.tsx:3486 |
| botão ou clique | Botao: Excluir formação [onClick={pedirExclusaoDaAberta}] | FormacaoPrecosTab.tsx:3571 | (embutido \|\| abaAtiva === 'formacao') E editandoId && podeExcluirAberta | FormacaoPrecosTab.tsx:3498 |
| botão ou clique | Botao: Marcar Vencedora [onClick={marcarVencedora}] | FormacaoPrecosTab.tsx:3577 | (embutido \|\| abaAtiva === 'formacao') E statusCotacao === 'finalizada' && !vencedoraAtual | FormacaoPrecosTab.tsx:3468 |
| botão ou clique | Botao: Gerando PDF... Finalizar & Anexar PDF [onClick={finalizar}] | FormacaoPrecosTab.tsx:3582 | (embutido \|\| abaAtiva === 'formacao') E oplVinculada E disabled={finalizando} | FormacaoPrecosTab.tsx:3476 |
| aviso ou selo | Esta formação já foi registrada como final. Alterações de custo, markup ou remoção de item a partir daqui fic… | FormacaoPrecosTab.tsx:3591 | (embutido \|\| abaAtiva === 'formacao') E statusCotacao === 'finalizada' | FormacaoPrecosTab.tsx:3507 |
| campo | OplAutocomplete {oplVinculada} | FormacaoPrecosTab.tsx:3614 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3531 |
| campo | input {descontoMaximoPct} | FormacaoPrecosTab.tsx:3624 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3541 |
| aba ou filtro | Chips {[{ id: 'ACN', rotulo: 'ACN' }, { id: 'DETECH', rotulo: 'DETECH' }]} | FormacaoPrecosTab.tsx:3636 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3553 |
| campo | select {plataformaId \|\| ''} | FormacaoPrecosTab.tsx:3640 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3557 |
| campo | input {params[k]} | FormacaoPrecosTab.tsx:3679 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3596 |
| campo | input | FormacaoPrecosTab.tsx:3687 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3604 |
| campo | input | FormacaoPrecosTab.tsx:3691 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3608 |
| botão ou clique | Botao: Copiar globais → linhas [onClick={copiarGlobaisParaLinhas}] | FormacaoPrecosTab.tsx:3696 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3613 |
| botão ou clique | Botao: ( item itens ) [onClick={() => { setLoteAtivo(nome); setGrupoAtivo(grupoDe(itens.fi… onDoubleClick={()… | FormacaoPrecosTab.tsx:3712 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3633 |
| botão ou clique | Botao: {`Remover ${nome}`} [onClick={() => removerLote(nome)}] | FormacaoPrecosTab.tsx:3718 | (embutido \|\| abaAtiva === 'formacao') E lotesNomes.length > 1 | FormacaoPrecosTab.tsx:3640 |
| botão ou clique | Botao: Lote [onClick={novoLote}] | FormacaoPrecosTab.tsx:3724 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3646 |
| botão ou clique | Botao: ( ) [onClick={() => setGrupoAtivo(nome)} onDoubleClick={() => renomearGrupoItem(nome)}] | FormacaoPrecosTab.tsx:3734 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3657 |
| botão ou clique | Botao: {`Remover ${nome}`} [onClick={() => removerGrupoItem(nome)}] | FormacaoPrecosTab.tsx:3740 | (embutido \|\| abaAtiva === 'formacao') E gruposNomes.length > 1 | FormacaoPrecosTab.tsx:3665 |
| botão ou clique | Botao: Item do Edital [onClick={novoGrupoItem}] | FormacaoPrecosTab.tsx:3746 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3671 |
| botão ou clique | Botao: "Duplo-clique para renomear" [onClick={() => setSubgrupoAtivo(sub)} onDoubleClick={() => renomearSubgr… | FormacaoPrecosTab.tsx:3758 | (embutido \|\| abaAtiva === 'formacao') E temSubgrupos | FormacaoPrecosTab.tsx:3683 |
| campo | input {q} | FormacaoPrecosTab.tsx:3762 | (embutido \|\| abaAtiva === 'formacao') E temSubgrupos | FormacaoPrecosTab.tsx:3687 |
| botão ou clique | Botao: Subgrupo [onClick={() => novoSubgrupo(null)}] | FormacaoPrecosTab.tsx:3769 | (embutido \|\| abaAtiva === 'formacao') E temSubgrupos | FormacaoPrecosTab.tsx:3696 |
| botão ou clique | Botao: Duplicar " " [onClick={() => novoSubgrupo(subAtivoValido)}] | FormacaoPrecosTab.tsx:3770 | (embutido \|\| abaAtiva === 'formacao') E temSubgrupos | FormacaoPrecosTab.tsx:3697 |
| botão ou clique | Botao: {`Remover o subgrupo "${subAtivoValido}"`} [onClick={() => removerSubgrupo(subAtivoValido!)}] | FormacaoPrecosTab.tsx:3773 | (embutido \|\| abaAtiva === 'formacao') E temSubgrupos | FormacaoPrecosTab.tsx:3700 |
| campo | input {loteGrupo} | FormacaoPrecosTab.tsx:3793 | (embutido \|\| abaAtiva === 'formacao') E NÃO (temSubgrupos) | FormacaoPrecosTab.tsx:3720 |
| botão ou clique | Botao: Dividir em subgrupos [onClick={dividirEmSubgrupos}] | FormacaoPrecosTab.tsx:3801 | (embutido \|\| abaAtiva === 'formacao') E NÃO (temSubgrupos) | FormacaoPrecosTab.tsx:3728 |
| aviso ou selo | Não foi possível conferir o custo das últimas notas de entrada ( ). | FormacaoPrecosTab.tsx:3818 | (embutido \|\| abaAtiva === 'formacao') E custosDaNota.erro | FormacaoPrecosTab.tsx:3746 |
| botão ou clique | Botao: Adicionar Item [onClick={addItem}] | FormacaoPrecosTab.tsx:3863 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3790 |
| campo | textarea "Condições comerciais, validade da proposta, notas sobre o lote..." | FormacaoPrecosTab.tsx:3882 | (embutido \|\| abaAtiva === 'formacao') | FormacaoPrecosTab.tsx:3811 |
| janela ou peça | ModalSalvar: [onClose={() => setModalSalvar(false)}] | FormacaoPrecosTab.tsx:3888 | (embutido \|\| abaAtiva === 'formacao') E modalSalvar | FormacaoPrecosTab.tsx:3826 |
| janela ou peça | ResumoFormacaoModal: [onClose={() => setModalResumo(false)}] | FormacaoPrecosTab.tsx:3899 | (embutido \|\| abaAtiva === 'formacao') E modalResumo | FormacaoPrecosTab.tsx:3837 |
| janela ou peça | ModalCarregar: [onClose={() => setModalCarregar(false)}] | FormacaoPrecosTab.tsx:3908 | (embutido \|\| abaAtiva === 'formacao') E modalCarregar | FormacaoPrecosTab.tsx:3844 |
| janela ou peça | ExcluirFormacaoModal: {excluindoFormacao.id} [onClose={() => setExcluindoFormacao(null)}] | FormacaoPrecosTab.tsx:3919 | (embutido \|\| abaAtiva === 'formacao') E excluindoFormacao | FormacaoPrecosTab.tsx:3855 |
| janela ou peça | ModalImportar: [onClose={() => setModalImportar(false)}] | FormacaoPrecosTab.tsx:3925 | (embutido \|\| abaAtiva === 'formacao') E modalImportar && vinculo | FormacaoPrecosTab.tsx:3861 |
| botão ou clique | div: Confirmar Senha finalizada `Isso cria uma nova versão (v${versaoAtual + 1}) registrada em seu nome, mant… | FormacaoPrecosTab.tsx:3938 | (embutido \|\| abaAtiva === 'formacao') E modalSenha | FormacaoPrecosTab.tsx:3874 |
| campo | input {senhaConfirm} | FormacaoPrecosTab.tsx:3951 | (embutido \|\| abaAtiva === 'formacao') E modalSenha | FormacaoPrecosTab.tsx:3889 |
| botão ou clique | Botao: Registrando... Confirmar [onClick={confirmarSenhaERegistrar}] | FormacaoPrecosTab.tsx:3958 | (embutido \|\| abaAtiva === 'formacao') E modalSenha E disabled={registrandoVersao} | FormacaoPrecosTab.tsx:3876 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalSenha(false)}] | FormacaoPrecosTab.tsx:3961 | (embutido \|\| abaAtiva === 'formacao') E modalSenha | FormacaoPrecosTab.tsx:3879 |
| botão ou clique | div: Histórico — Carregando... Versões Nenhuma versão finalizada ainda. Versão Responsável Data Vencedora v (… | FormacaoPrecosTab.tsx:3968 | (embutido \|\| abaAtiva === 'formacao') E modalHistorico | FormacaoPrecosTab.tsx:3899 |
| coluna | Versão | FormacaoPrecosTab.tsx:3986 | (embutido \|\| abaAtiva === 'formacao') E modalHistorico E NÃO (carregandoHistorico) E NÃO (historicoVersoes.length === 0) | FormacaoPrecosTab.tsx:3913 |
| coluna | Responsável | FormacaoPrecosTab.tsx:3987 | (embutido \|\| abaAtiva === 'formacao') E modalHistorico E NÃO (carregandoHistorico) E NÃO (historicoVersoes.length === 0) | FormacaoPrecosTab.tsx:3914 |
| coluna | Data | FormacaoPrecosTab.tsx:3988 | (embutido \|\| abaAtiva === 'formacao') E modalHistorico E NÃO (carregandoHistorico) E NÃO (historicoVersoes.length === 0) | FormacaoPrecosTab.tsx:3915 |
| coluna | Vencedora | FormacaoPrecosTab.tsx:3989 | (embutido \|\| abaAtiva === 'formacao') E modalHistorico E NÃO (carregandoHistorico) E NÃO (historicoVersoes.length === 0) | FormacaoPrecosTab.tsx:3916 |
| coluna | (sem texto) | FormacaoPrecosTab.tsx:3990 | (embutido \|\| abaAtiva === 'formacao') E modalHistorico E NÃO (carregandoHistorico) E NÃO (historicoVersoes.length === 0) | FormacaoPrecosTab.tsx:3917 |
| botão ou clique | Botao: Abrir [onClick={async () => { const { data: full } = await supabase.from('…] | FormacaoPrecosTab.tsx:4002 | (embutido \|\| abaAtiva === 'formacao') E modalHistorico E NÃO (carregandoHistorico) E NÃO (historicoVersoes.length === 0) E v.id !== editandoId | FormacaoPrecosTab.tsx:3929 |
| botão ou clique | Botao: Fechar [onClick={() => setModalHistorico(false)}] | FormacaoPrecosTab.tsx:4037 | (embutido \|\| abaAtiva === 'formacao') E modalHistorico | FormacaoPrecosTab.tsx:3900 |
| botão ou clique | div: Versões da formação A versão final é a que abre primeiro e vale para o preço formado do card. Para troca… | FormacaoPrecosTab.tsx:4051 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:3973 |
| coluna | Versão | FormacaoPrecosTab.tsx:4065 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:3983 |
| coluna | Autor | FormacaoPrecosTab.tsx:4065 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:3983 |
| coluna | Data | FormacaoPrecosTab.tsx:4065 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:3983 |
| coluna | Situação | FormacaoPrecosTab.tsx:4066 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:3984 |
| coluna | Total de vendas | FormacaoPrecosTab.tsx:4066 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:3984 |
| coluna | (sem texto) | FormacaoPrecosTab.tsx:4066 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:3984 |
| aviso ou selo | Final | FormacaoPrecosTab.tsx:4079 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes E ehFinal | FormacaoPrecosTab.tsx:3997 |
| aviso ou selo | finalizada Finalizada Rascunho | FormacaoPrecosTab.tsx:4080 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:3998 |
| botão ou clique | Botao: Resumo [onClick={() => setResumoVersao(m)}] | FormacaoPrecosTab.tsx:4084 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:4002 |
| botão ou clique | Botao: Abrir [onClick={() => { setModalVersoes(false); trocarVersao(m.id); }}] | FormacaoPrecosTab.tsx:4085 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes E m.id !== editandoId | FormacaoPrecosTab.tsx:4003 |
| botão ou clique | Botao: Tornar final [onClick={() => tornarVersaoFinal(m)}] | FormacaoPrecosTab.tsx:4086 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes E !ehFinal && m.status === 'finalizada' | FormacaoPrecosTab.tsx:4004 |
| botão ou clique | Botao: Fechar [onClick={() => setModalVersoes(false)}] | FormacaoPrecosTab.tsx:4098 | (embutido \|\| abaAtiva === 'formacao') E modalVersoes | FormacaoPrecosTab.tsx:3974 |
| janela ou peça | ResumoFormacaoModal: [onClose={() => setResumoVersao(null)}] | FormacaoPrecosTab.tsx:4105 | (embutido \|\| abaAtiva === 'formacao') E resumoVersao | FormacaoPrecosTab.tsx:4020 |

## src/ExcluirFormacaoModal.tsx (15)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Excluir ${frase} de "${nomeMostrado}"?\n\nMotivo: ${motivo.trim()}\n\nA formação some das telas e fica guard… | ExcluirFormacaoModal.tsx:74 | sempre | ExcluirFormacaoModal.tsx:75 |
| mensagem | `A formação "${nomeMostrado}" NÃO foi excluída\n${r.erro}` | ExcluirFormacaoModal.tsx:77 | se r.erro | ExcluirFormacaoModal.tsx:75 |
| mensagem | `Formação "${nomeMostrado}" excluída (${frasePorExtenso(r.resultado?.escopo \|\| escopo, versaoAberta, r.resu… | ExcluirFormacaoModal.tsx:83 | sempre | ExcluirFormacaoModal.tsx:84 |
| botão ou clique | div: Excluir formação de preços Conferindo a formação... Não foi possível ler as versões desta formação ( ). … | ExcluirFormacaoModal.tsx:92 | sempre | ExcluirFormacaoModal.tsx:95 |
| aviso ou selo | Não foi possível ler as versões desta formação ( ). Por segurança, nada foi excluído. Feche e tente de novo. | ExcluirFormacaoModal.tsx:99 | familia.pronta && familia.erro | ExcluirFormacaoModal.tsx:102 |
| aviso ou selo | Só Admin, gerentes e quem criou a formação podem excluí-la. | ExcluirFormacaoModal.tsx:108 | familia.pronta && !familia.erro && eu E !podeAlgo | ExcluirFormacaoModal.tsx:111 |
| campo | input | ExcluirFormacaoModal.tsx:113 | familia.pronta && !familia.erro && eu E podeAlgo && varias E disabled={!permitidos.versao \|\| salvando} | ExcluirFormacaoModal.tsx:116 |
| campo | input | ExcluirFormacaoModal.tsx:117 | familia.pronta && !familia.erro && eu E podeAlgo && varias E disabled={!permitidos.formacao \|\| salvando} | ExcluirFormacaoModal.tsx:120 |
| aviso ou selo | Não foi possível conferir o que está ligado à formação ( ). Por segurança, nada será excluído. | ExcluirFormacaoModal.tsx:124 | familia.pronta && !familia.erro && eu E podeAlgo && conf?.erro | ExcluirFormacaoModal.tsx:127 |
| aviso ou selo | Não dá para excluir agora: | ExcluirFormacaoModal.tsx:127 | familia.pronta && !familia.erro && eu E podeAlgo && conf && !conf.erro && conf.bloqueios.length > 0 | ExcluirFormacaoModal.tsx:129 |
| aviso ou selo | Sai junto, sozinho: | ExcluirFormacaoModal.tsx:130 | familia.pronta && !familia.erro && eu E podeAlgo && conf && !conf.erro && conf.desligados.length > 0 | ExcluirFormacaoModal.tsx:133 |
| campo | textarea "Por que esta formação deve ser excluída?" | ExcluirFormacaoModal.tsx:139 | familia.pronta && !familia.erro && eu E podeAlgo E disabled={salvando} | ExcluirFormacaoModal.tsx:142 |
| aviso ou selo | Não encontrei esta formação: ela pode já ter sido excluída. Feche e atualize a tela. | ExcluirFormacaoModal.tsx:146 | familia.pronta && !familia.erro && !eu | ExcluirFormacaoModal.tsx:98 |
| botão ou clique | Botao: Cancelar Fechar [onClick={onClose}] | ExcluirFormacaoModal.tsx:149 | disabled={salvando} | ExcluirFormacaoModal.tsx:98 |
| botão ou clique | Botao: Excluindo... versao Excluir a versão Excluir a formação inteira Excluir a formação [onClick={excluir}] | ExcluirFormacaoModal.tsx:150 | podeAlgo E disabled={!pronto} | ExcluirFormacaoModal.tsx:95 |

## src/FormacoesExcluidas.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as formações excluídas ( ). Isso não quer dizer que não haja nenhuma. | FormacoesExcluidas.tsx:26 | estado.erro | FormacoesExcluidas.tsx:25 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | FormacoesExcluidas.tsx:26 | estado.erro | FormacoesExcluidas.tsx:25 |
| coluna | Formação | FormacoesExcluidas.tsx:31 | estado.lista.length > 0 | FormacoesExcluidas.tsx:30 |
| coluna | Versão | FormacoesExcluidas.tsx:31 | estado.lista.length > 0 | FormacoesExcluidas.tsx:30 |
| coluna | Excluída por | FormacoesExcluidas.tsx:31 | estado.lista.length > 0 | FormacoesExcluidas.tsx:30 |
| coluna | Em | FormacoesExcluidas.tsx:31 | estado.lista.length > 0 | FormacoesExcluidas.tsx:30 |
| coluna | Motivo | FormacoesExcluidas.tsx:31 | estado.lista.length > 0 | FormacoesExcluidas.tsx:30 |
| coluna | Saiu junto | FormacoesExcluidas.tsx:31 | estado.lista.length > 0 | FormacoesExcluidas.tsx:30 |

## src/FormacaoOrdensCompra.tsx (11)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | window.__acnDeepLink = { contexto: 'compra', contextoId: pedidoId } | FormacaoOrdensCompra.tsx:23 | sempre | FormacaoOrdensCompra.tsx:23 |
| mensagem | error.code === '23505' ? 'Esta OC já está ligada a esta formação.' : 'Não foi possível vincular a OC: ' + err… | FormacaoOrdensCompra.tsx:71 | se error | FormacaoOrdensCompra.tsx:71 |
| pergunta | `Desvincular a OC ${p.numero_oc} desta formação?\n\nNem a formação nem a OC são apagadas; só deixam de estar … | FormacaoOrdensCompra.tsx:76 | sempre | FormacaoOrdensCompra.tsx:76 |
| mensagem | 'Não foi possível desvincular: ' + error.message | FormacaoOrdensCompra.tsx:78 | se error | FormacaoOrdensCompra.tsx:78 |
| botão ou clique | Botao: Vincular ordem de compra [onClick={abrirEscolha}] | FormacaoOrdensCompra.tsx:89 | !adicionando | FormacaoOrdensCompra.tsx:89 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | FormacaoOrdensCompra.tsx:96 | p.status_compra | FormacaoOrdensCompra.tsx:96 |
| botão ou clique | Botao: Abrir no Compras [onClick={() => abrirPedidoNoCompras(p.id)}] | FormacaoOrdensCompra.tsx:98 | sempre | FormacaoOrdensCompra.tsx:98 |
| botão ou clique | Botao: {`Desvincular ${p.numero_oc}`} [onClick={() => desvincular(p)}] | FormacaoOrdensCompra.tsx:99 | sempre | FormacaoOrdensCompra.tsx:99 |
| campo | SelectBusca "Procure a OC (número, pedido, fornecedor ou item)" | FormacaoOrdensCompra.tsx:104 | adicionando | FormacaoOrdensCompra.tsx:105 |
| botão ou clique | Botao: Vincular [onClick={vincular}] | FormacaoOrdensCompra.tsx:106 | adicionando E disabled={!escolha \|\| ocupado} | FormacaoOrdensCompra.tsx:106 |
| botão ou clique | Botao: Cancelar [onClick={() => { setAdicionando(false); setEscolha(''); }}] | FormacaoOrdensCompra.tsx:107 | adicionando | FormacaoOrdensCompra.tsx:107 |


## Diferenças de consulta e permissão (travas.cjs)

- `.from(cotacoes_propostas)` 7 → 6: a mesma leitura das propostas estava escrita duas vezes (ao abrir e depois de salvar) e virou uma função só, `lerPropostas`; mesmas colunas, filtro e ordem.
- `podeSairDoDetalhe(` 9 → 12: Editar, Clonar e Fechar, no detalhe de Preços Formados, perguntam antes se há observação escrita e não salva.
