# Inventário: etapa 2b, fatia 1 (demandas gerais e as peças de campo)

Feito sobre `origin/main` 2db744cc. Linhas da versão no ar.

**Só desta tela:** `DemandaAvulsaPanel.tsx`, `DemandaExtras.tsx`, `DemandaDoEndereco.tsx`, `DemandaItens.tsx`, `FormacaoDaDemanda.tsx`, `VeiculoDaDemanda.tsx`, `VeiculoNaNovaDemanda.tsx`, `PausaDaDemanda.tsx`, `VinculoPicker.tsx`, `MencaoTextarea.tsx`, `Participantes.tsx`, `ColaboradorSelect.tsx`. **Fatia 2 (depois):** `AnaliseWidget.tsx` e `AgendaWidget.tsx`.
**Também usados fora (não mudam):** `PagamentoDeTerceiro.tsx`, `PinturaSerralheria.tsx`, `SolicitacaoCompra.tsx`, `ComprasFluxo.tsx` (`EscolherAnexos`), `CentroCustoShared.tsx`, `ReservaDeVeiculoModal.tsx`, `ProdutoArquivos.tsx`, `ArquivoPrivadoTela.tsx`, `CampoMoeda.tsx`, `Interface.tsx`, `Feedback.tsx`, `HorarioDemanda.ts`, `ViagemReservas.ts`.
**Onde o painel aparece:** PCP › Demandas, Almoxarifado › Demandas, Serralheria, Chicotes, Laboratório, Engenharia, Comercial › Demandas, Financeiro › Demandas. **A Nova Demanda sozinha:** Demandas gerais. **A janela da demanda sozinha:** qualquer tela, pelo endereço `#/demanda/<código>`.
**Peças de campo** (`DemandaItens`, `VinculoPicker`, `MencaoTextarea`, `ColaboradorSelect`): o código não muda; ganham o visual novo dentro de uma tela ou janela nova e seguem como estão nas telas ainda não migradas.

## O que o rascunho automático não mostra

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Clicar no cabeçalho recolhe e abre o painel (ouvinte geral da casca em `.sec-hdr`; botão e campo de dentro não recolhem) | `DemandaAvulsaPanel.tsx:1860` | sempre | DemandaAvulsaPanel.tsx:1499 |
| Nome do setor no título | `DemandaAvulsaPanel.tsx:1862` | sempre | DemandaAvulsaPanel.tsx:1501 |
| Contagem de vencidas; clicar liga e desliga o filtro Vencidas | `DemandaAvulsaPanel.tsx:1863` | `vencidas > 0` | DemandaAvulsaPanel.tsx:1503 |
| Contagem de urgentes | `DemandaAvulsaPanel.tsx:1869` | `urgentes > 0 && filtroStatus!=='vencidas'` | DemandaAvulsaPanel.tsx:1506 |
| Filtro Ativas, Encerradas, Vencidas, Todas (abre em Ativas) | `DemandaAvulsaPanel.tsx:1881` | sempre | DemandaAvulsaPanel.tsx:1512 |
| Escolher um status encerrado passa para Encerradas; escolher um aberto com Encerradas ligado volta para Ativas | `DemandaAvulsaPanel.tsx:1889` | `ENCERRADA(v)`; `v && filtroStatus==='concluidas'` | DemandaAvulsaPanel.tsx:1514 |
| Filtro de responsável, só com quem aparece na lista lida | `DemandaAvulsaPanel.tsx:1897` | `responsaveis.length > 0` | DemandaAvulsaPanel.tsx:1522 |
| Limpar filtros | `DemandaAvulsaPanel.tsx:1903` | `filtroResp \|\| filtroStatusSpec` | DemandaAvulsaPanel.tsx:1527 |
| Quantas demandas a lista mostra | `DemandaAvulsaPanel.tsx:1908` | sempre | DemandaAvulsaPanel.tsx:1528 |
| Carregando; vazio com a frase de cada filtro; vazio não aparece se a leitura falhou | `DemandaAvulsaPanel.tsx:1915` | `loading`; `lista.length === 0`; `erroLista ? null` | DemandaAvulsaPanel.tsx:1427 |
| Leitura recusada: faixa vermelha e a lista que já estava fica | `DemandaAvulsaPanel.tsx:1912` | `erroLista` | DemandaAvulsaPanel.tsx:1533 |
| Relê a cada 30 s com a aba à vista, sem mostrar Carregando | `DemandaAvulsaPanel.tsx:1803` | sempre | DemandaAvulsaPanel.tsx:1441 |
| Número de demandas em aberto entregue à tela (contador da aba) | `DemandaAvulsaPanel.tsx:1772` | `onContagem` | DemandaAvulsaPanel.tsx:1410 |
| Recado de fora abre a demanda e leva a tela à aba certa | `DemandaAvulsaPanel.tsx:1810` | `pend.contexto === 'demanda_avulsa'` | DemandaAvulsaPanel.tsx:1451 |
| Abre a Nova Demanda já com o vínculo (botão + Demanda do PCP) | `DemandaAvulsaPanel.tsx:1776` | `abrirComVinculo` | DemandaAvulsaPanel.tsx:1415 |
| Cartão: situação e prioridade | `DemandaAvulsaPanel.tsx:1685` | sempre | DemandaAvulsaPanel.tsx:871 |
| Cartão: n/m etapas e barra de progresso | `DemandaAvulsaPanel.tsx:1687`, `:1722` | `temEtapas` | DemandaAvulsaPanel.tsx:1366 |
| Cartão: etapas vencidas; etapas urgentes | `DemandaAvulsaPanel.tsx:1692` | `etapasVencidas > 0`; `etapasUrgentes > 0 && etapasVencidas === 0` | DemandaAvulsaPanel.tsx:1358 |
| Cartão: vencida ou vence em N dias | `DemandaAvulsaPanel.tsx:1694` | `!temEtapas && alerta` | DemandaAvulsaPanel.tsx:1357 |
| Cartão: vínculo e quantos mais | `DemandaAvulsaPanel.tsx:1699` | `d.vinculo_tipo` | DemandaAvulsaPanel.tsx:1375 |
| Cartão: n/m setores da demanda composta | `DemandaAvulsaPanel.tsx:1705` | `grupo && grupo.total > 1` | DemandaAvulsaPanel.tsx:1374 |
| Cartão: quantos envolvidos, com os nomes na dica | `DemandaExtras.tsx:26` | `ms.length` | DemandaExtras.tsx:30 |
| Cartão: quantos itens | `DemandaAvulsaPanel.tsx:1711` | `(d.itens \|\| []).length > 0` | DemandaAvulsaPanel.tsx:1377 |
| Cartão: título, descrição e resumo do pagamento | `DemandaAvulsaPanel.tsx:1717` | `d.descricao`; `d.pagamento_terceiro` | DemandaAvulsaPanel.tsx:1355 |
| Cartão: responsável, prazo e tempo trabalhado rodando ou pausado | `DemandaAvulsaPanel.tsx:1728` | `!temEtapas`; `d.data_inicio && !d.data_fim && d.status === 'Em Andamento'` | DemandaAvulsaPanel.tsx:1367 |
| Cartão: quantas informações no histórico | `DemandaAvulsaPanel.tsx:1738` | `d.informacoes?.length > 0` | DemandaAvulsaPanel.tsx:1378 |
| Cartão inteiro abre a demanda | `DemandaAvulsaPanel.tsx:1680` | sempre | DemandaAvulsaPanel.tsx:1353 |
| Janela: situação, pausada, prioridade e título | `DemandaAvulsaPanel.tsx:829` | `sitRelogio === 'pausada' \|\| sitRelogio === 'pausada-auto'` | DemandaAvulsaPanel.tsx:867 |
| Janela: responsável, ou n/m etapas concluídas com barra | `DemandaAvulsaPanel.tsx:831`, `:846` | `temEtapas`; `d.responsavel_nome` | DemandaAvulsaPanel.tsx:873 |
| Janela: vencida ou vence em N dias, com a data | `DemandaAvulsaPanel.tsx:853` | `alerta` | DemandaAvulsaPanel.tsx:878 |
| Janela: quem cancelou, quando e por quê | `DemandaAvulsaPanel.tsx:913` | `d.status === 'Cancelada'` | DemandaAvulsaPanel.tsx:877 |
| Clicar fora fecha (pergunta se algo foi digitado) | `DemandaAvulsaPanel.tsx:823` | sempre | DemandaAvulsaPanel.tsx:867 (o X da janela) |
| Centro de custo: escolher, ler, e "o comprador pode completar" | `DemandaAvulsaPanel.tsx:931` | `camposSetor.centroCusto`; `!d.centro_custo && !editando && !ehComprador(currentUser, d)` | DemandaAvulsaPanel.tsx:831 |
| Demanda composta: a parte de cada setor | `DemandaExtras.tsx:71` | `demanda?.grupo_id && partes.length >= 2` | DemandaExtras.tsx:71 |
| Dados: prazo, prioridade, início, conclusão, tempo trabalhado, hora extra, criado por | `DemandaAvulsaPanel.tsx:1140` | `!editando && !temEtapas`; `d.data_inicio`; `tempoDemanda.extras` | DemandaAvulsaPanel.tsx:820 |
| Descrição e observações, com os links clicáveis | `DemandaAvulsaPanel.tsx:1153` | `!editando && !temEtapas`; `d.descricao`; `d.observacoes` | DemandaAvulsaPanel.tsx:956 |
| Etapas: do início ao fim, hora extra, quantas concluídas, soma e porcentagem | `DemandaAvulsaPanel.tsx:1161` | `temEtapas && !editando`; `d.data_inicio` | DemandaAvulsaPanel.tsx:994 |
| Etapa: número, situação, pausada, vencida ou dias | `DemandaAvulsaPanel.tsx:250` | `sitRelogio`; `al` | DemandaAvulsaPanel.tsx:289 |
| Etapa: responsável, prazo, tempo e hora extra | `DemandaAvulsaPanel.tsx:311` | `etapa.data_inicio`; `tempo.extras` | DemandaAvulsaPanel.tsx:317 |
| Etapa: observação da criação, reprogramações e observações de execução | `DemandaAvulsaPanel.tsx:352` | `etapa.obs_criacao`; listas com algo | DemandaAvulsaPanel.tsx:343 |
| Pintura pedida, em leitura, e Pedir a pintura agora | `DemandaAvulsaPanel.tsx:1012` | `!editando && camposSetor.pintura && d.pintura` | DemandaAvulsaPanel.tsx:979 |
| Pagamento a terceiro da demanda antiga do Financeiro | `DemandaAvulsaPanel.tsx:1001` | `!editando && camposSetor.pagamento` | DemandaAvulsaPanel.tsx:974 |
| Itens, com valores para o comprador | `DemandaAvulsaPanel.tsx:1020` | `!editando`; `camposSetor.valorItens && ehComprador(currentUser, d) && !ENCERRADA(d.status)` | DemandaAvulsaPanel.tsx:984 |
| Vínculos em leitura, clicáveis | `DemandaAvulsaPanel.tsx:1009` | `!editando` | DemandaAvulsaPanel.tsx:841 |
| Histórico, do mais novo ao mais velho, com a marca de reprogramação | `DemandaAvulsaPanel.tsx:1199` | `(d.informacoes \|\| []).length > 0` | DemandaAvulsaPanel.tsx:1013 |
| Arquivos: abrir, baixar, baixar todos, quem anexou, remover, descrição | `DemandaAvulsaPanel.tsx:1220` | `anexos.length > 0`; descrição por `podeMexerNaDemanda \|\| a.criado_por === currentUser?.nome` | DemandaAvulsaPanel.tsx:847 |
| Soltar arquivo na janela anexa (ouvinte geral) | `DemandaAvulsaPanel.tsx:1192` | sempre | DemandaAvulsaPanel.tsx:1007 |
| Nova: escolher os setores; Compras fica sozinho; com vários, some a quantidade de etapas e o responsável | `DemandaAvulsaPanel.tsx:1497` | `setoresDestino && setoresDestino.length > 1`; `composta` | DemandaAvulsaPanel.tsx:1267 |
| Nova: aviso da demanda composta | `DemandaAvulsaPanel.tsx:1513` | `composta` | DemandaAvulsaPanel.tsx:1274 |
| Nova: em Compras, o formulário é o da solicitação de compra | `DemandaAvulsaPanel.tsx:1521` | `setorAlvo === 'Compras'` | DemandaAvulsaPanel.tsx:1280 |
| Nova: título, com a borda de falta; descrição | `DemandaAvulsaPanel.tsx:1529` | `form.titulo ? '' : ' falta'` | DemandaAvulsaPanel.tsx:1281 |
| Nova: pintura (Serralheria) | `DemandaAvulsaPanel.tsx:1540` | `campos.pintura` | DemandaAvulsaPanel.tsx:1283 |
| Nova: itens, com o nome da lista conforme o setor | `DemandaAvulsaPanel.tsx:1541` | `CATEGORIA_DO_SETOR[setorAlvo]` | DemandaAvulsaPanel.tsx:1286 |
| Nova: prioridade (parte em Média) | `DemandaAvulsaPanel.tsx:1547` | sempre | DemandaAvulsaPanel.tsx:1287 |
| Nova: envolvidos, veículo da frota, vínculos, anexos e a descrição de cada um | `DemandaAvulsaPanel.tsx:1558` | veículo: `setorAlvo !== 'Compras'` | DemandaAvulsaPanel.tsx:1290 |
| Nova: quantidade de etapas, de 1 a 10 | `DemandaAvulsaPanel.tsx:1585` | `composta ? ' oculto' : ''`; botões desligados em 1 e 10 | DemandaAvulsaPanel.tsx:1301 |
| Nova: por etapa, responsável, prazo, processo próprio e observações | `DemandaAvulsaPanel.tsx:1601` | responsável: `!composta`; processo: `qtdEtapas > 1` | DemandaAvulsaPanel.tsx:1313 |
| Nova: o nome do botão de criar conforme o caso | `DemandaAvulsaPanel.tsx:1655` | `salvando`, Compras, `composta`, `qtdEtapas > 1` | DemandaAvulsaPanel.tsx:1260 |
| Janela Participantes: escolher, Selecionar todos, Limpar, Salvar e Cancelar | `Participantes.tsx:170` | `disponiveis.length > 1`; `escolhidos.length > 1`; desligado com `salvando` | Participantes.tsx:156 |

## O que o rascunho automático mostra

### src/DemandaAvulsaPanel.tsx (142)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe a nova data!' | DemandaAvulsaPanel.tsx:197 | se !reprogData | DemandaAvulsaPanel.tsx:239 |
| mensagem | 'Informe o motivo da reprogramação!' | DemandaAvulsaPanel.tsx:198 | se !reprogMotivo.trim() | DemandaAvulsaPanel.tsx:240 |
| pergunta | `Concluir Etapa ${idx + 1}?` | DemandaAvulsaPanel.tsx:214 | sempre | DemandaAvulsaPanel.tsx:256 |
| botão ou clique | Botao: ▶ Iniciar [onClick={iniciar}] | DemandaAvulsaPanel.tsx:267 | etapa.status === 'Pendente' E disabled={salvando} | DemandaAvulsaPanel.tsx:295 |
| botão ou clique | Botao: ✓ Concluir [onClick={concluir}] | DemandaAvulsaPanel.tsx:272 | etapa.status === 'Em Andamento' E disabled={salvando} | DemandaAvulsaPanel.tsx:296 |
| botão ou clique | Botao: ⏸ Pausar [onClick={pausar}] | DemandaAvulsaPanel.tsx:277 | etapa.status === 'Em Andamento' E sitRelogio === 'rodando' E disabled={salvando} | DemandaAvulsaPanel.tsx:298 |
| botão ou clique | Botao: ▶ Retomar [onClick={retomar}] | DemandaAvulsaPanel.tsx:278 | etapa.status === 'Em Andamento' E NÃO (sitRelogio === 'rodando') E disabled={salvando} | DemandaAvulsaPanel.tsx:299 |
| botão ou clique | Botao: 📅 Reprogramar [onClick={() => setMostrarReprog(v => !v)}] | DemandaAvulsaPanel.tsx:280 | etapa.status !== 'Concluída' E disabled={salvando} | DemandaAvulsaPanel.tsx:300 |
| campo | input {reprogData} | DemandaAvulsaPanel.tsx:293 | mostrarReprog | DemandaAvulsaPanel.tsx:307 |
| campo | input "Por que o prazo mudou?" | DemandaAvulsaPanel.tsx:297 | mostrarReprog | DemandaAvulsaPanel.tsx:308 |
| botão ou clique | Botao: Confirmar [onClick={reprogramar}] | DemandaAvulsaPanel.tsx:299 | mostrarReprog E disabled={salvando} | DemandaAvulsaPanel.tsx:311 |
| botão ou clique | Botao: Cancelar [onClick={() => setMostrarReprog(false)}] | DemandaAvulsaPanel.tsx:302 | mostrarReprog | DemandaAvulsaPanel.tsx:312 |
| campo | VinculoPicker {etapaVinculo} | DemandaAvulsaPanel.tsx:335 | editandoVinculo | DemandaAvulsaPanel.tsx:329 |
| botão ou clique | Botao: cancelar [onClick={() => setEditandoVinculo(false)}] | DemandaAvulsaPanel.tsx:336 | editandoVinculo | DemandaAvulsaPanel.tsx:330 |
| botão ou clique | div: 🔗 editar [onClick={() => abrirVinculo(etapaVinculo)}] | DemandaAvulsaPanel.tsx:341 | NÃO (editandoVinculo) E etapaVinculo | DemandaAvulsaPanel.tsx:334 |
| botão ou clique | Botao: editar [onClick={e => { e.stopPropagation(); setEditandoVinculo(true); }}] | DemandaAvulsaPanel.tsx:344 | NÃO (editandoVinculo) E etapaVinculo | DemandaAvulsaPanel.tsx:337 |
| botão ou clique | Botao: 🔗 Vincular a um processo (opcional) [onClick={() => setEditandoVinculo(true)}] | DemandaAvulsaPanel.tsx:347 | NÃO (editandoVinculo) E NÃO (etapaVinculo) | DemandaAvulsaPanel.tsx:337 |
| campo | MencaoTextarea "Observação durante execução... use @Nome para mencionar" | DemandaAvulsaPanel.tsx:388 | etapa.status !== 'Concluída' | DemandaAvulsaPanel.tsx:362 |
| botão ou clique | Botao: + [onClick={addObs}] | DemandaAvulsaPanel.tsx:395 | etapa.status !== 'Concluída' E disabled={salvando \|\| !obsExec.trim()} | DemandaAvulsaPanel.tsx:363 |
| link e endereço | useEnderecoDaDemanda(d, onClose) | DemandaAvulsaPanel.tsx:411 | sempre | DemandaAvulsaPanel.tsx:376 |
| mensagem | 'Não foi possível ler o histórico da demanda: ' + error.message | DemandaAvulsaPanel.tsx:430 | se error | DemandaAvulsaPanel.tsx:395 |
| mensagem | `Não foi possível ${oQue}: ${error.message}` | DemandaAvulsaPanel.tsx:442 | se error | DemandaAvulsaPanel.tsx:407 |
| mensagem | `A demanda foi concluída, mas as menções dela não foram marcadas como resolvidas (${msg}). Elas continuam na … | DemandaAvulsaPanel.tsx:449 | sempre | DemandaAvulsaPanel.tsx:414 |
| mensagem | 'Informe os itens (ou a descrição) antes de gerar o pedido de compra.' | DemandaAvulsaPanel.tsx:495 | se !itens.length && !String(d.descricao \|\| '').trim() | DemandaAvulsaPanel.tsx:460 |
| pergunta | 'Gerar o pedido de compra desta demanda? Cotações, aprovação e o valor gasto passam a ser feitos no pedido, e… | DemandaAvulsaPanel.tsx:496 | sempre | DemandaAvulsaPanel.tsx:461 |
| mensagem | 'Não foi possível gerar o pedido: ' + error.message | DemandaAvulsaPanel.tsx:515 | se error | DemandaAvulsaPanel.tsx:480 |
| mensagem | 'Informe o motivo da reabertura.' | DemandaAvulsaPanel.tsx:537 | se !reabrirForm.motivo.trim() | DemandaAvulsaPanel.tsx:502 |
| mensagem | 'Não foi possível reabrir: ' + error.message | DemandaAvulsaPanel.tsx:554 | se error | DemandaAvulsaPanel.tsx:519 |
| mensagem | 'Informe o motivo do cancelamento.' | DemandaAvulsaPanel.tsx:560 | se !motivoCancelar.trim() | DemandaAvulsaPanel.tsx:525 |
| mensagem | 'Não foi possível cancelar: ' + error.message | DemandaAvulsaPanel.tsx:575 | se error | DemandaAvulsaPanel.tsx:540 |
| mensagem | 'Informe o título!' | DemandaAvulsaPanel.tsx:585 | se !String(editForm.titulo \|\| '').trim() | DemandaAvulsaPanel.tsx:550 |
| mensagem | 'Informe o responsável!' | DemandaAvulsaPanel.tsx:616 | se !designarForm.responsavel_nome.trim() | DemandaAvulsaPanel.tsx:581 |
| mensagem | 'Informe o prazo!' | DemandaAvulsaPanel.tsx:617 | se !designarForm.prazo | DemandaAvulsaPanel.tsx:582 |
| mensagem | 'Informe a nova data!' | DemandaAvulsaPanel.tsx:634 | se !reprogramarForm.nova_data | DemandaAvulsaPanel.tsx:599 |
| mensagem | `Não foi possível ${verbo} a execução: ${erroLer?.message \|\| 'a demanda não foi encontrada'}. Nada foi alte… | DemandaAvulsaPanel.tsx:679 | se erroLer \|\| !fresca | DemandaAvulsaPanel.tsx:644 |
| mensagem | `Não foi possível ${verbo} a execução: a demanda não está mais em andamento. Atualize a tela.` | DemandaAvulsaPanel.tsx:680 | se fresca.status !== 'Em Andamento' | DemandaAvulsaPanel.tsx:645 |
| pergunta | `Concluir a demanda "${d.titulo}"? Ela sai da lista de ativas.${ vaiPintar ? '\n\nComo esta peça tem pintura,… | DemandaAvulsaPanel.tsx:696 | sempre | DemandaAvulsaPanel.tsx:661 |
| mensagem | `Não foi possível ler a demanda antes de concluir: ${erroLer?.message \|\| 'demanda não encontrada'}. Nada fo… | DemandaAvulsaPanel.tsx:702 | se erroLer \|\| !fresca | DemandaAvulsaPanel.tsx:667 |
| mensagem | 'Demanda concluída, mas não foi possível abrir o pedido de pintura: ' + String(r.erro).replace(/[.s]+$/, '') … | DemandaAvulsaPanel.tsx:707 | se vaiPintar E se r?.erro | DemandaAvulsaPanel.tsx:672 |
| mensagem | r.aviso | DemandaAvulsaPanel.tsx:708 | se vaiPintar E se r?.aviso | DemandaAvulsaPanel.tsx:673 |
| mensagem | 'Não foi possível ler a demanda antes de gravar a etapa: ' + (erroLer?.message \|\| 'demanda não encontrada')… | DemandaAvulsaPanel.tsx:718 | se erroLer \|\| !fresca | DemandaAvulsaPanel.tsx:683 |
| mensagem | 'Não foi possível gravar: esta etapa não existe mais. Atualize a tela e confira.' | DemandaAvulsaPanel.tsx:720 | se !etapas[idx] | DemandaAvulsaPanel.tsx:685 |
| mensagem | 'Demanda concluída, mas não foi possível abrir o pedido de pintura: ' + String(r.erro).replace(/[.s]+$/, '') … | DemandaAvulsaPanel.tsx:737 | se upd.status === 'Concluída' && ehSerralheria(d.setor) && d.pintura && !pinturaJaPedida(d) E se r?.erro | DemandaAvulsaPanel.tsx:702 |
| mensagem | r.aviso | DemandaAvulsaPanel.tsx:738 | se upd.status === 'Concluída' && ehSerralheria(d.setor) && d.pintura && !pinturaJaPedida(d) E se r?.aviso | DemandaAvulsaPanel.tsx:703 |
| mensagem | 'Não foi possível anexar estes arquivos:\n\n' + falhas.join('\n') | DemandaAvulsaPanel.tsx:785 | se falhas.length | DemandaAvulsaPanel.tsx:750 |
| pergunta | 'Remover este arquivo?' | DemandaAvulsaPanel.tsx:789 | sempre | DemandaAvulsaPanel.tsx:754 |
| mensagem | 'Não foi possível remover o arquivo: ' + error.message | DemandaAvulsaPanel.tsx:791 | se error | DemandaAvulsaPanel.tsx:756 |
| botão ou clique | div: pausada pausada-auto (PAUSADA) · / etapas concluídas 👤 🔗 ✕ vencida 🔴 TAREFA VENCIDA `🟡 Vence em ${di… | DemandaAvulsaPanel.tsx:822 | sempre | DemandaAvulsaPanel.tsx:867 (o X da janela) |
| botão ou clique | Botao: 🔗 [onClick={() => copiarLinkDaDemandaComAviso(d.id)}] | DemandaAvulsaPanel.tsx:840 | sempre | DemandaAvulsaPanel.tsx:874 |
| link e endereço | copiarLinkDaDemandaComAviso(d.id) | DemandaAvulsaPanel.tsx:840 | sempre | DemandaAvulsaPanel.tsx:874 |
| botão ou clique | Botao: ✕ [onClick={onClose}] | DemandaAvulsaPanel.tsx:841 | sempre | DemandaAvulsaPanel.tsx:867 (o X da janela) |
| botão ou clique | Botao: ▶ Iniciar Execução [onClick={iniciar}] | DemandaAvulsaPanel.tsx:862 | !temEtapas && d.status === 'Pendente' | DemandaAvulsaPanel.tsx:788 |
| botão ou clique | Botao: ✓ Concluir [onClick={concluir}] | DemandaAvulsaPanel.tsx:867 | !temEtapas && d.status === 'Em Andamento' | DemandaAvulsaPanel.tsx:792 |
| botão ou clique | Botao: ⏸ Pausar [onClick={() => mudarRelogio('pausa')}] | DemandaAvulsaPanel.tsx:872 | !temEtapas && d.status === 'Em Andamento' E sitRelogio === 'rodando' E disabled={salvando} | DemandaAvulsaPanel.tsx:790 |
| botão ou clique | Botao: ▶ Retomar [onClick={() => mudarRelogio('retomada')}] | DemandaAvulsaPanel.tsx:873 | !temEtapas && d.status === 'Em Andamento' E NÃO (sitRelogio === 'rodando') E disabled={salvando} | DemandaAvulsaPanel.tsx:791 |
| botão ou clique | Botao: 👤 Reatribuir Designar [onClick={() => setMostrarDesignar(v => !v)}] | DemandaAvulsaPanel.tsx:875 | !temEtapas && d.status !== 'Cancelada' | DemandaAvulsaPanel.tsx:798 |
| botão ou clique | Botao: 📅 Reprogramar [onClick={() => { setMostrarReprogramar(v => !v); setMostrarDesignar…] | DemandaAvulsaPanel.tsx:881 | !ENCERRADA(d.status) | DemandaAvulsaPanel.tsx:801 |
| botão ou clique | Botao: ✏️ Editar [onClick={() => { setEditando(v => !v); setMostrarDesignar(false); s…] | DemandaAvulsaPanel.tsx:887 | d.status !== 'Cancelada' | DemandaAvulsaPanel.tsx:804 |
| botão ou clique | Botao: 🛒 Gerar pedido de compra [onClick={gerarPedidoCompra}] | DemandaAvulsaPanel.tsx:893 | camposSetor.valorItens && !d.pedido_compra_id && ehComprador(currentUser, d) && !ENCERRADA(d.status) E disabled={salvando} | DemandaAvulsaPanel.tsx:794 |
| botão ou clique | Botao: ↺ Reabrir [onClick={() => setMostrarReabrir(v => !v)}] | DemandaAvulsaPanel.tsx:899 | ehAdmin && ENCERRADA(d.status) | DemandaAvulsaPanel.tsx:807 |
| botão ou clique | Botao: ✖ Cancelar demanda [onClick={() => { setMostrarCancelar(v => !v); setEditando(false); s…] | DemandaAvulsaPanel.tsx:906 | podeCancelar(d, currentUser) | DemandaAvulsaPanel.tsx:810 |
| aviso ou selo | Não foi possível atualizar esta demanda ( ). O que aparece pode estar desatualizado: feche e abra de novo. | DemandaAvulsaPanel.tsx:923 | erroLeitura | DemandaAvulsaPanel.tsx:876 |
| aviso ou selo | <FaixaDoRelogio item={d} agora={agora} /> | DemandaAvulsaPanel.tsx:925 | !temEtapas && d.status === 'Em Andamento' | DemandaAvulsaPanel.tsx:879 |
| campo | CentroCustoSelect {d.centro_custo_id} | DemandaAvulsaPanel.tsx:935 | camposSetor.centroCusto E editando \|\| (!d.centro_custo && ehComprador(currentUser, d) && !ENCERRADA(d.status)) | DemandaAvulsaPanel.tsx:833 |
| campo | select "Voltar para" | DemandaAvulsaPanel.tsx:948 | mostrarReabrir | DemandaAvulsaPanel.tsx:887 |
| campo | input "Motivo (ex.: concluída sem querer)" | DemandaAvulsaPanel.tsx:952 | mostrarReabrir | DemandaAvulsaPanel.tsx:892 |
| botão ou clique | Botao: ... Confirmar reabertura [onClick={reabrirDemanda}] | DemandaAvulsaPanel.tsx:956 | mostrarReabrir E disabled={salvando} | DemandaAvulsaPanel.tsx:895 |
| botão ou clique | Botao: Voltar [onClick={() => setMostrarReabrir(false)}] | DemandaAvulsaPanel.tsx:959 | mostrarReabrir | DemandaAvulsaPanel.tsx:896 |
| botão ou clique | div: 🛒 pt-BR currency BRL abrir em Compras → [onClick={() => abrirVinculo({ tipo: 'compra', id: pedidoCompra… | DemandaAvulsaPanel.tsx:966 | pedidoCompra | DemandaAvulsaPanel.tsx:963 |
| campo | input "Ex.: não é mais necessária, aberta em duplicidade..." | DemandaAvulsaPanel.tsx:981 | mostrarCancelar | DemandaAvulsaPanel.tsx:902 |
| botão ou clique | Botao: ... Confirmar cancelamento [onClick={cancelarDemanda}] | DemandaAvulsaPanel.tsx:984 | mostrarCancelar E disabled={salvando} | DemandaAvulsaPanel.tsx:904 |
| botão ou clique | Botao: Voltar [onClick={() => setMostrarCancelar(false)}] | DemandaAvulsaPanel.tsx:987 | mostrarCancelar | DemandaAvulsaPanel.tsx:905 |
| mensagem | 'Não foi possível salvar os valores: ' + error.message | DemandaAvulsaPanel.tsx:1025 | !editando E camposSetor.valorItens && ehComprador(currentUser, d) && !ENCERRADA(d.status) E se error | DemandaAvulsaPanel.tsx:988 |
| campo | ColaboradorSelect "Selecione" | DemandaAvulsaPanel.tsx:1037 | mostrarDesignar && !temEtapas | DemandaAvulsaPanel.tsx:913 |
| campo | input {designarForm.responsavel_email} | DemandaAvulsaPanel.tsx:1045 | mostrarDesignar && !temEtapas | DemandaAvulsaPanel.tsx:916 |
| campo | input {designarForm.prazo} | DemandaAvulsaPanel.tsx:1050 | mostrarDesignar && !temEtapas | DemandaAvulsaPanel.tsx:917 |
| botão ou clique | Botao: ... ✓ Salvar [onClick={salvarDesignar}] | DemandaAvulsaPanel.tsx:1053 | mostrarDesignar && !temEtapas E disabled={salvando} | DemandaAvulsaPanel.tsx:920 |
| botão ou clique | Botao: Cancelar [onClick={() => setMostrarDesignar(false)}] | DemandaAvulsaPanel.tsx:1056 | mostrarDesignar && !temEtapas | DemandaAvulsaPanel.tsx:921 |
| campo | input {reprogramarForm.nova_data} | DemandaAvulsaPanel.tsx:1073 | mostrarReprogramar | DemandaAvulsaPanel.tsx:928 |
| campo | input "Ex: cliente solicitou, aguardando peça..." | DemandaAvulsaPanel.tsx:1078 | mostrarReprogramar | DemandaAvulsaPanel.tsx:929 |
| botão ou clique | Botao: ... ✓ Confirmar [onClick={salvarReprogramar}] | DemandaAvulsaPanel.tsx:1083 | mostrarReprogramar E disabled={salvando} | DemandaAvulsaPanel.tsx:932 |
| botão ou clique | Botao: Cancelar [onClick={() => setMostrarReprogramar(false)}] | DemandaAvulsaPanel.tsx:1086 | mostrarReprogramar | DemandaAvulsaPanel.tsx:933 |
| campo | input {editForm.titulo} | DemandaAvulsaPanel.tsx:1100 | editando | DemandaAvulsaPanel.tsx:939 |
| campo | MencaoTextarea {editForm.descricao} | DemandaAvulsaPanel.tsx:1104 | editando | DemandaAvulsaPanel.tsx:940 |
| botão ou clique | Botao: [onClick={() => setEditForm(f=>({...f,prioridade:p}))}] | DemandaAvulsaPanel.tsx:1110 | editando | DemandaAvulsaPanel.tsx:941 |
| campo | ItensDemandaEditor | DemandaAvulsaPanel.tsx:1117 | editando | DemandaAvulsaPanel.tsx:942 |
| campo | VinculosEditor | DemandaAvulsaPanel.tsx:1121 | editando | DemandaAvulsaPanel.tsx:943 |
| campo | MencaoTextarea {editForm.observacoes} | DemandaAvulsaPanel.tsx:1125 | editando | DemandaAvulsaPanel.tsx:944 |
| botão ou clique | Botao: ... ✓ Salvar [onClick={salvarEdicao}] | DemandaAvulsaPanel.tsx:1128 | editando E disabled={salvando} | DemandaAvulsaPanel.tsx:946 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | DemandaAvulsaPanel.tsx:1131 | editando | DemandaAvulsaPanel.tsx:947 |
| campo | MencaoTextarea "Atualização geral, ocorrência, decisão... use @Nome para mencionar" | DemandaAvulsaPanel.tsx:1180 | sempre | DemandaAvulsaPanel.tsx:1002 |
| botão ou clique | Botao: ... + Adicionar [onClick={adicionarInfo}] | DemandaAvulsaPanel.tsx:1187 | disabled={salvando \|\| !novaInfo.trim()} | DemandaAvulsaPanel.tsx:1004 |
| campo | input | DemandaAvulsaPanel.tsx:1192 | sempre | DemandaAvulsaPanel.tsx:1007 |
| link | (sem texto) | DemandaAvulsaPanel.tsx:1230 | anexos.length > 0 | DemandaAvulsaPanel.tsx:853 |
| botão ou clique | Botao: ✕ [onClick={() => excluirAnexo(a.id)}] | DemandaAvulsaPanel.tsx:1234 | anexos.length > 0 | DemandaAvulsaPanel.tsx:854 |
| mensagem | 'Selecione o setor de destino!' | DemandaAvulsaPanel.tsx:1360 | se !setorAlvo | DemandaAvulsaPanel.tsx:1129 |
| mensagem | falta | DemandaAvulsaPanel.tsx:1365 | se setorAlvo === 'Compras' E se falta | DemandaAvulsaPanel.tsx:1134 |
| mensagem | 'Não foi possível abrir a requisição de compra: ' + r.erro | DemandaAvulsaPanel.tsx:1369 | se setorAlvo === 'Compras' E se r.erro | DemandaAvulsaPanel.tsx:1138 |
| mensagem | 'A requisição foi criada, mas houve falha ao enviar alguns anexos:\n\n' + r.errosAnexos.join('\n') | DemandaAvulsaPanel.tsx:1370 | se setorAlvo === 'Compras' E se r.errosAnexos?.length | DemandaAvulsaPanel.tsx:1139 |
| mensagem | `Requisição ${r.numero_pedido} aberta no quadro do Compras.` | DemandaAvulsaPanel.tsx:1371 | se setorAlvo === 'Compras' | DemandaAvulsaPanel.tsx:1140 |
| mensagem | 'Informe o título!' | DemandaAvulsaPanel.tsx:1375 | se !form.titulo.trim() | DemandaAvulsaPanel.tsx:1144 |
| mensagem | 'Veículo da frota: ' + erroVeiculo | DemandaAvulsaPanel.tsx:1376 | se erroVeiculo | DemandaAvulsaPanel.tsx:1145 |
| mensagem | 'Pagamento a terceiro: ' + erroPagamento + '.' | DemandaAvulsaPanel.tsx:1377 | se pedePagamento E se erroPagamento | DemandaAvulsaPanel.tsx:1146 |
| mensagem | `Informe o responsável da Etapa ${i+1}!` | DemandaAvulsaPanel.tsx:1380 | se qtdEtapas > 1 E se !etapas[i].responsavel_nome.trim() | DemandaAvulsaPanel.tsx:1149 |
| mensagem | `Informe o prazo da Etapa ${i+1}!` | DemandaAvulsaPanel.tsx:1381 | se qtdEtapas > 1 E se !etapas[i].prazo | DemandaAvulsaPanel.tsx:1150 |
| mensagem | 'Não foi possível criar a demanda: ' + falhasSetor.join('; ') | DemandaAvulsaPanel.tsx:1435 | se !criadas.length | DemandaAvulsaPanel.tsx:1204 |
| mensagem | 'Estas partes NÃO foram criadas: ' + falhasSetor.join('; ') + '. As demais foram criadas.' | DemandaAvulsaPanel.tsx:1436 | se falhasSetor.length | DemandaAvulsaPanel.tsx:1205 |
| mensagem | 'A demanda foi criada, mas a reserva do veículo NÃO foi gravada: ' + rv.erro + '\nAbra a demanda e reserve pe… | DemandaAvulsaPanel.tsx:1441 | se veiculo.usar E se rv.erro | DemandaAvulsaPanel.tsx:1210 |
| mensagem | 'A demanda foi criada, mas houve falha ao enviar estes anexos:\n\n' + falhas.join('\n') | DemandaAvulsaPanel.tsx:1456 | se anexos.length E se falhas.length | DemandaAvulsaPanel.tsx:1225 |
| mensagem | 'A demanda foi criada, mas não consegui avisar: ' + falhasAviso.join('; ') | DemandaAvulsaPanel.tsx:1476 | se membros.length E se falhasAviso.length | DemandaAvulsaPanel.tsx:1245 |
| botão ou clique | div: Compras + Nova solicitação de compra + Nova Demanda Avulsa ✕ Setor(es) de destino * — escolha um ou vári… | DemandaAvulsaPanel.tsx:1486 | sempre | DemandaAvulsaPanel.tsx:1257 (o X da janela) |
| botão ou clique | Botao: ✕ [onClick={onClose}] | DemandaAvulsaPanel.tsx:1491 | sempre | DemandaAvulsaPanel.tsx:1257 (o X da janela) |
| botão ou clique | Botao: [onClick={() => alternarSetor(s)}] | DemandaAvulsaPanel.tsx:1504 | setoresDestino && setoresDestino.length > 1 | DemandaAvulsaPanel.tsx:1269 |
| campo | input "Ex: Revisar BOM do projeto X" | DemandaAvulsaPanel.tsx:1530 | NÃO (setorAlvo === 'Compras') | DemandaAvulsaPanel.tsx:1281 |
| campo | MencaoTextarea {form.descricao} | DemandaAvulsaPanel.tsx:1538 | NÃO (setorAlvo === 'Compras') | DemandaAvulsaPanel.tsx:1282 |
| campo | ItensDemandaEditor | DemandaAvulsaPanel.tsx:1541 | NÃO (setorAlvo === 'Compras') | DemandaAvulsaPanel.tsx:1284 |
| botão ou clique | Botao: [onClick={() => set('prioridade',p)}] | DemandaAvulsaPanel.tsx:1548 | NÃO (setorAlvo === 'Compras') | DemandaAvulsaPanel.tsx:1287 |
| campo | ParticipantesPicker {membros} | DemandaAvulsaPanel.tsx:1558 | NÃO (setorAlvo === 'Compras') | DemandaAvulsaPanel.tsx:1290 |
| campo | VinculosEditor | DemandaAvulsaPanel.tsx:1572 | NÃO (setorAlvo === 'Compras') | DemandaAvulsaPanel.tsx:1294 |
| botão ou clique | Botao: − [onClick={() => mudarQtd(qtdEtapas - 1)}] | DemandaAvulsaPanel.tsx:1590 | NÃO (setorAlvo === 'Compras') E disabled={qtdEtapas <= 1} | DemandaAvulsaPanel.tsx:1303 |
| botão ou clique | Botao: + [onClick={() => mudarQtd(qtdEtapas + 1)}] | DemandaAvulsaPanel.tsx:1592 | NÃO (setorAlvo === 'Compras') E disabled={qtdEtapas >= 10} | DemandaAvulsaPanel.tsx:1305 |
| campo | ColaboradorSelect "Selecione o responsável" | DemandaAvulsaPanel.tsx:1613 | NÃO (setorAlvo === 'Compras') | DemandaAvulsaPanel.tsx:1317 |
| campo | input {e.prazo} | DemandaAvulsaPanel.tsx:1624 | NÃO (setorAlvo === 'Compras') | DemandaAvulsaPanel.tsx:1321 |
| campo | VinculoPicker {e.vinculo_tipo ? { tipo: e.vinculo_tipo, id: e.vinculo_id, descricao: e.vinculo_descricao } : … | DemandaAvulsaPanel.tsx:1635 | NÃO (setorAlvo === 'Compras') E qtdEtapas > 1 | DemandaAvulsaPanel.tsx:1326 |
| campo | textarea {e.obs_criacao} | DemandaAvulsaPanel.tsx:1644 | NÃO (setorAlvo === 'Compras') | DemandaAvulsaPanel.tsx:1330 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | DemandaAvulsaPanel.tsx:1653 | sempre | DemandaAvulsaPanel.tsx:1262 |
| botão ou clique | Botao: Salvando... Compras Enviar para Compras `+ Criar para ${setoresAlvo.length} setores` `+ Criar${qtdEtap… | DemandaAvulsaPanel.tsx:1654 | disabled={salvando} | DemandaAvulsaPanel.tsx:1260 |
| botão ou clique | div: 📋 / etapas 🔴 etapa(s) vencida(s) 🟡 urgente(s) vencida 🔴 VENCIDA `🟡 ${diasV}d` 🔗 : ` +${vinculosDaD… | DemandaAvulsaPanel.tsx:1680 | sempre | DemandaAvulsaPanel.tsx:1353 |
| atualização periódica | intervaloVisivel(()=>fetch(true), 30000) | DemandaAvulsaPanel.tsx:1803 | sempre | DemandaAvulsaPanel.tsx:1441 |
| chega de fora | pend = window.__acnDeepLink | DemandaAvulsaPanel.tsx:1812 | sempre | DemandaAvulsaPanel.tsx:1450 |
| chega de fora | window.__acnDeepLink = null | DemandaAvulsaPanel.tsx:1814 | sempre | DemandaAvulsaPanel.tsx:1452 |
| chega de fora | 'acn:abrir-registro' | DemandaAvulsaPanel.tsx:1820 | sempre | DemandaAvulsaPanel.tsx:1458 |
| botão ou clique | span: 🔴 vencida s [onClick={() => setFiltroStatus(filtroStatus==='vencidas'?'ativas':'…] | DemandaAvulsaPanel.tsx:1864 | vencidas > 0 | DemandaAvulsaPanel.tsx:1503 |
| botão ou clique | Botao: + Nova Demanda [onClick={() => { setVinculoParaNova(null); setModalNova(true); }}] | DemandaAvulsaPanel.tsx:1875 | sempre | DemandaAvulsaPanel.tsx:1508 |
| botão ou clique | Botao: vencidas 🔴 [onClick={() => setFiltroStatus(v)}] | DemandaAvulsaPanel.tsx:1882 | sempre | DemandaAvulsaPanel.tsx:1512 |
| campo | select {filtroStatusSpec} | DemandaAvulsaPanel.tsx:1889 | sempre | DemandaAvulsaPanel.tsx:1514 |
| campo | select {filtroResp} | DemandaAvulsaPanel.tsx:1898 | responsaveis.length > 0 | DemandaAvulsaPanel.tsx:1522 |
| botão ou clique | Botao: ✕ Limpar filtros [onClick={() => { setFiltroResp(''); setFiltroStatusSpec(''); }}] | DemandaAvulsaPanel.tsx:1904 | (filtroResp \|\| filtroStatusSpec) | DemandaAvulsaPanel.tsx:1527 |
| aviso ou selo | Não foi possível ler as demandas ( ). A lista abaixo pode estar incompleta ou desatualizada. | DemandaAvulsaPanel.tsx:1913 | erroLista | DemandaAvulsaPanel.tsx:1533 |
| botão ou clique | DemandaCard: [onClick={() => setSelected(d)}] | DemandaAvulsaPanel.tsx:1923 | NÃO (loading) E NÃO (lista.length === 0) | DemandaAvulsaPanel.tsx:1537 |
| janela ou peça | NovaDemandaModal: [onClose={() => { setModalNova(false); setVinculoParaNova(null); }}] | DemandaAvulsaPanel.tsx:1929 | modalNova | DemandaAvulsaPanel.tsx:1541 |
| janela ou peça | ModalDetalhe: [onClose={() => setSelected(null)}] | DemandaAvulsaPanel.tsx:1934 | selected | DemandaAvulsaPanel.tsx:1546 |

### src/DemandaExtras.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Editar + Adicionar [onClick={() => setAberto(true)}] | DemandaExtras.tsx:53 | podeEditar | DemandaExtras.tsx:50 |
| janela ou peça | ModalEditarParticipantes: [onClose={() => setAberto(false)}] | DemandaExtras.tsx:54 | aberto | DemandaExtras.tsx:52 |
| aviso ou selo | <Selo familia={p.status === 'Concluída' ? 'ok' : p.status === 'Em Andamento' ? 'info' : p.status === 'Cancela… | DemandaExtras.tsx:81 | sempre | DemandaExtras.tsx:76 |
| campo | input {`Descrição de "${f.name}" (opcional) — o que é este arquivo?`} | DemandaExtras.tsx:96 | sempre | DemandaExtras.tsx:89 |
| mensagem | 'Não foi possível gravar a descrição: ' + error.message | DemandaExtras.tsx:114 | se error | DemandaExtras.tsx:107 |
| campo | input "O que é este arquivo?" | DemandaExtras.tsx:120 | se editando | DemandaExtras.tsx:113 |
| botão ou clique | Botao: ... Salvar [onClick={salvar}] | DemandaExtras.tsx:122 | se editando E disabled={salvando} | DemandaExtras.tsx:115 |
| botão ou clique | Botao: Cancelar [onClick={() => { setTexto(anexo.descricao \\|\\| ''); setEditando(fal…] | DemandaExtras.tsx:123 | se editando | DemandaExtras.tsx:116 |
| botão ou clique | Botao: editar descrição descrição [onClick={() => setEditando(true)}] | DemandaExtras.tsx:130 | pode | DemandaExtras.tsx:123 |

### src/DemandaDoEndereco.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | r.erro ? `Não foi possível abrir a demanda: a leitura falhou (${r.erro}). Tente de novo.` : 'Não foi possível… | DemandaDoEndereco.tsx:51 | sempre | DemandaDoEndereco.tsx:52 |
| mensagem | `Não foi possível abrir a demanda: a leitura falhou (${e?.message \|\| 'sem resposta'}). Tente de novo.` | DemandaDoEndereco.tsx:58 | sempre | DemandaDoEndereco.tsx:59 |
| janela ou peça | ModalDetalhe: [onClose={fechar}] | DemandaDoEndereco.tsx:75 | demanda | DemandaDoEndereco.tsx:76 |

### src/PausaDaDemanda.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Não foi possível ${oQue} agora (${horaDe(agora)}): depois das 22:00 o tempo não conta. Volte no próximo dia … | PausaDaDemanda.tsx:28 | se !podeAbrirTrechoAgora(agora) | PausaDaDemanda.tsx:29 |
| pergunta | dentroDoExpediente(agora) ? pergunta : `${pergunta}\n\n${avisoForaDoExpediente(agora)}` | PausaDaDemanda.tsx:31 | sempre | PausaDaDemanda.tsx:32 |
| aviso ou selo | rodando ▶ ⏸ | PausaDaDemanda.tsx:64 | sempre | PausaDaDemanda.tsx:65 |

### src/FormacaoDaDemanda.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível ler a demanda antes de gravar o vínculo: ' + (erroLeitura?.message \|\| 'demanda não encont… | FormacaoDaDemanda.tsx:31 | se erroLeitura \|\| !fresca | FormacaoDaDemanda.tsx:32 |
| mensagem | 'Não foi possível gravar o vínculo com a formação de preço: ' + error.message | FormacaoDaDemanda.tsx:41 | se error | FormacaoDaDemanda.tsx:42 |
| mensagem | 'Esta formação de preço já está vinculada a esta demanda.' | FormacaoDaDemanda.tsx:47 | se formacoes.some(x => String(x.id) === String(v.id)) | FormacaoDaDemanda.tsx:48 |
| pergunta | 'o vínculo com a formação "' + v.descricao + '"' | FormacaoDaDemanda.tsx:55 | sempre | FormacaoDaDemanda.tsx:56 |
| botão ou clique | Botao: Vincular formação de preço [onClick={() => setVinculando(true)}] | FormacaoDaDemanda.tsx:66 | podeMexer && !vinculando E disabled={salvando} | FormacaoDaDemanda.tsx:64 |
| botão ou clique | span: "Abrir esta formação de preço" [onClick={() => abrirVinculo(v)} onKeyDown={e => { if (e.key === 'Enter'… | FormacaoDaDemanda.tsx:73 | formacoes.length > 0 | FormacaoDaDemanda.tsx:69 |
| botão ou clique | Botao: {`Tirar o vínculo com a formação ${v.descricao}`} [onClick={e => { e.stopPropagation(); tirar(v); }}] | FormacaoDaDemanda.tsx:77 | formacoes.length > 0 E podeMexer E disabled={salvando} | FormacaoDaDemanda.tsx:73 |
| campo | VinculoPicker {null} | FormacaoDaDemanda.tsx:90 | vinculando | FormacaoDaDemanda.tsx:86 |
| botão ou clique | Botao: Cancelar [onClick={() => setVinculando(false)}] | FormacaoDaDemanda.tsx:91 | vinculando E disabled={salvando} | FormacaoDaDemanda.tsx:87 |

### src/VeiculoDaDemanda.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as reservas de veículo desta demanda ( ). | VeiculoDaDemanda.tsx:36 | erro | VeiculoDaDemanda.tsx:40 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | VeiculoDaDemanda.tsx:36 | erro | VeiculoDaDemanda.tsx:40 |
| botão ou clique | tr: — cancelada Cancelada Já usada Reservado [onClick={() => setAberta({ reserva: r })}] | VeiculoDaDemanda.tsx:42 | lista.length > 0 | VeiculoDaDemanda.tsx:43 |
| aviso ou selo | Cancelada | VeiculoDaDemanda.tsx:46 | lista.length > 0 E r.status === 'cancelada' | VeiculoDaDemanda.tsx:45 |
| aviso ou selo | Já usada | VeiculoDaDemanda.tsx:46 | lista.length > 0 E NÃO (r.status === 'cancelada') E String(r.data_fim).slice(0, 10) < hojeISO() | VeiculoDaDemanda.tsx:46 |
| aviso ou selo | Reservado | VeiculoDaDemanda.tsx:46 | lista.length > 0 E NÃO (r.status === 'cancelada') E NÃO (String(r.data_fim).slice(0, 10) < hojeISO()) | VeiculoDaDemanda.tsx:46 |
| botão ou clique | Botao: Reservar veículo [onClick={() => setAberta({})}] | VeiculoDaDemanda.tsx:52 | podeMexer | VeiculoDaDemanda.tsx:39 |

### src/VeiculoNaNovaDemanda.tsx (1)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input | VeiculoNaNovaDemanda.tsx:22 | sempre | VeiculoNaNovaDemanda.tsx:23 |

### src/DemandaItens.tsx (33)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'mousedown' | DemandaItens.tsx:124 | sempre | DemandaItens.tsx:124 |
| pergunta | sugestoes[marcado] | DemandaItens.tsx:186 | se e.key === 'Enter' E se aberto && sugestoes[marcado] | DemandaItens.tsx:186 |
| campo | input {placeholder} | DemandaItens.tsx:200 | sempre | DemandaItens.tsx:200 |
| pergunta | s | DemandaItens.tsx:209 | aberto && sugestoes.length > 0 | DemandaItens.tsx:209 |
| pergunta | 'este item da lista' | DemandaItens.tsx:241 | sempre | DemandaItens.tsx:241 |
| botão ou clique | BuscaCadastro: {categoriaPreferida ? `Modelo (${categoriaPreferida}) ou nome do item` : 'Nome do item — digit… | DemandaItens.tsx:252 | sempre | DemandaItens.tsx:252 |
| pergunta | i | DemandaItens.tsx:255 | sempre | DemandaItens.tsx:255 |
| campo | input "Quantidade" | DemandaItens.tsx:256 | sempre | DemandaItens.tsx:256 |
| campo | select "Quem separa" | DemandaItens.tsx:259 | comSetor | DemandaItens.tsx:259 |
| campo | CampoMoeda "R$ un." | DemandaItens.tsx:267 | comValor | DemandaItens.tsx:267 |
| botão ou clique | Botao: "Remover item" [onClick={() => remover(i)}] | DemandaItens.tsx:271 | !semRemover | DemandaItens.tsx:271 |
| campo | input "Descrição (opcional)" | DemandaItens.tsx:273 | sempre | DemandaItens.tsx:273 |
| campo | input "Fornecedor sugerido (opcional)" | DemandaItens.tsx:277 | comFornecedor | DemandaItens.tsx:277 |
| campo | input "Link do produto (opcional)" | DemandaItens.tsx:278 | comFornecedor | DemandaItens.tsx:278 |
| botão ou clique | Botao: estrutura com item(ns) [onClick={() => setAbertos(a => ({ ...a, [i]: !a[i] }))}] | DemandaItens.tsx:291 | (it.produto_codigo \|\| it.estrutura?.length! > 0) E it.estrutura?.length! > 0 | DemandaItens.tsx:291 |
| botão ou clique | Botao: +1 item [onClick={() => onChange([...itens, itemVazio()])}] | DemandaItens.tsx:301 | sempre | DemandaItens.tsx:301 |
| coluna | Código | DemandaItens.tsx:311 | sempre | DemandaItens.tsx:311 |
| coluna | Item da estrutura | DemandaItens.tsx:312 | sempre | DemandaItens.tsx:312 |
| coluna | Por unidade | DemandaItens.tsx:313 | sempre | DemandaItens.tsx:313 |
| coluna | Total | DemandaItens.tsx:314 | sempre | DemandaItens.tsx:314 |
| botão ou clique | Botao: Preencher valores Ajustar valores [onClick={comecar}] | DemandaItens.tsx:360 | onSalvarValores && !editando | DemandaItens.tsx:360 |
| botão ou clique | Botao: ... Salvar valores [onClick={salvar}] | DemandaItens.tsx:366 | editando E disabled={salvando} | DemandaItens.tsx:366 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | DemandaItens.tsx:369 | editando | DemandaItens.tsx:369 |
| botão ou clique | Botao: estrutura [onClick={() => setAbertos(a => ({ ...a, [i]: !a[i] }))}] | DemandaItens.tsx:382 | it.estrutura?.length! > 0 | DemandaItens.tsx:382 |
| campo | CampoMoeda "R$ un." | DemandaItens.tsx:387 | editando | DemandaItens.tsx:387 |
| link | {enderecoDoLink(it.link_url)!} | DemandaItens.tsx:402 | (it.fornecedor_sugerido \|\| it.link_url) E it.link_url E enderecoDoLink(it.link_url) | DemandaItens.tsx:402 |
| botão ou clique | Botao: {`Remover vínculo ${v.descricao}`} [onClick={async () => { if (!await confirmarRemocao('o vínculo "' +… | DemandaItens.tsx:472 | vinculos.length > 0 | DemandaItens.tsx:472 |
| pergunta | 'o vínculo "' + v.descricao + '"' | DemandaItens.tsx:473 | vinculos.length > 0 | DemandaItens.tsx:473 |
| botão ou clique | Botao: + Lote inteiro (mais OP s ) [onClick={adicionarLote}] | DemandaItens.tsx:479 | lote | DemandaItens.tsx:479 |
| campo | VinculoPicker {null} | DemandaItens.tsx:483 | sempre | DemandaItens.tsx:483 |
| botão ou clique | span: [onClick={() => abrirVinculo(v)} onKeyDown={e => { if (e.key === 'Enter') abrirVinculo(v); }}] | DemandaItens.tsx:494 | sempre | DemandaItens.tsx:494 |
| botão ou clique | Botao: Fabricação interna — chicotes e serralheria (opcional) [onClick={() => setAberto(a => !a)}] | DemandaItens.tsx:570 | sempre | DemandaItens.tsx:570 |
| campo | ItensDemandaEditor | DemandaItens.tsx:581 | aberto | DemandaItens.tsx:581 |

### src/VinculoPicker.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Você não tem acesso à tela de Formação de preços. Peça a quem tem acesso para abrir esta formação: ' + (v.de… | VinculoPicker.tsx:71 | se v.tipo === 'formacao' && !podeAbrirFormacao() | VinculoPicker.tsx:71 |
| link e endereço | abrirOpPeloEndereco(String(v.id)) | VinculoPicker.tsx:77 | se v.tipo === 'op' && ehCodigoInterno(v.id) | VinculoPicker.tsx:77 |
| chega de fora | window.__acnDeepLink = { contexto, contextoId: v.id } | VinculoPicker.tsx:85 | sempre | VinculoPicker.tsx:85 |
| chega de fora | 'mousedown' | VinculoPicker.tsx:165 | sempre | VinculoPicker.tsx:165 |
| botão ou clique | Botao: "Remover vínculo" [onClick={onClear}] | VinculoPicker.tsx:199 | se value | VinculoPicker.tsx:199 |
| aba ou filtro | Chips {TIPOS.filter(t => tipos.includes(t.id)).map(t => ({ id: t.id, rotulo: t.label }))} | VinculoPicker.tsx:207 | tipos.length > 1 | VinculoPicker.tsx:207 |
| campo | input {`Buscar ${TIPO_LABEL[tipo]}...`} | VinculoPicker.tsx:211 | tipo | VinculoPicker.tsx:211 |

### src/MencaoTextarea.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'mousedown' | MencaoTextarea.tsx:252 | sempre | MencaoTextarea.tsx:252 |
| campo | textarea {placeholder ?? 'Digite... use @Nome para mencionar alguém'} | MencaoTextarea.tsx:316 | sempre | MencaoTextarea.tsx:316 |

### src/Participantes.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: {'Tirar ' + p.nome + ' dos participantes'} [onClick={async () => { if (!await confirmarRemocao(p.nome … | Participantes.tsx:97 | escolhidos.length > 0 | Participantes.tsx:98 |
| pergunta | p.nome + ' dos participantes' | Participantes.tsx:98 | escolhidos.length > 0 | Participantes.tsx:99 |
| campo | select "Adicionar participante" | Participantes.tsx:107 | NÃO (erro) | Participantes.tsx:108 |
| botão ou clique | Botao: Selecionar todos ( ) [onClick={() => onChange([...escolhidos, ...disponiveis.map((u) => (…] | Participantes.tsx:114 | NÃO (erro) E disponiveis.length > 1 | Participantes.tsx:115 |
| botão ou clique | Botao: Limpar [onClick={async () => { if (!await confirmarRemocao('todos os ' + es…] | Participantes.tsx:120 | NÃO (erro) E escolhidos.length > 1 | Participantes.tsx:121 |
| pergunta | 'todos os ' + escolhidos.length + ' participantes' | Participantes.tsx:120 | NÃO (erro) E escolhidos.length > 1 | Participantes.tsx:121 |
| botão ou clique | div: Participantes — Quem é adicionado vê este item na agenda e no calendário e recebe um aviso. Só o dono do… | Participantes.tsx:156 | sempre | Participantes.tsx:156 |
| campo | ParticipantesPicker {lista} | Participantes.tsx:163 | sempre | Participantes.tsx:162 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | Participantes.tsx:167 | disabled={salvando} | Participantes.tsx:159 |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvar}] | Participantes.tsx:168 | disabled={salvando} | Participantes.tsx:158 |

### src/ColaboradorSelect.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Carregando colaboradores..." | ColaboradorSelect.tsx:151 | se !loaded | ColaboradorSelect.tsx:151 |
| campo | input {placeholder} | ColaboradorSelect.tsx:164 | se list.length === 0 | ColaboradorSelect.tsx:164 |
| campo | select {value} | ColaboradorSelect.tsx:177 | sempre | ColaboradorSelect.tsx:177 |

## O que mudou de comportamento (nada saiu)

- A demanda com etapas mostra também os dados (prioridade, início, conclusão, criado por; o prazo só se houver), a descrição e as observações. Antes a descrição só se lia pelo Editar.
- Clicar fora da Nova Demanda com algo escrito oferece também "Salvar e fechar", como toda janela que tem Criar no rodapé.
- Durante uma gravação o clique fora não faz nada (o botão diz "Gravando…"); o X continua fechando.
- Abrir um formulário pelo rodapé rola a janela até ele.
- A janela Participantes ganhou o X e não fecha enquanto salva; ela também abre em Horas/Tarefas da Engenharia.
- O prazo perto é dito pelo dia ("Vence hoje", "Vence amanhã", "Venceu ontem"). Quem conta como vencida ou urgente é a regra de antes.
- O campo de anexar, o cartão, o vínculo da etapa, o pedido de compra e a reserva são alcançados pelo teclado.

## Contagens que as travas acusam

- `.from('demandas_avulsas'`: 40 para 41. A gravação dos envolvidos (`MembrosDaDemanda`) usava o nome da tabela numa variável que valia sempre esta; agora está escrito. A gravação é a mesma.
- `ehComprador(`: 5 para 1. O resultado é calculado uma vez na janela (`comprador`) e usado nos mesmos pontos.
- `podeCancelar(`: 3 para 2. Saiu a chamada que só contava quantos botões a barra antiga tinha.
