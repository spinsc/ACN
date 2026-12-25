# Inventário: etapa 2b, fatia 1 (demandas gerais e as peças de campo)

Feito sobre `origin/main` 2db744cc. Linhas da versão no ar.

**Só desta tela:** `DemandaAvulsaPanel.tsx`, `DemandaExtras.tsx`, `DemandaDoEndereco.tsx`, `DemandaItens.tsx`, `FormacaoDaDemanda.tsx`, `VeiculoDaDemanda.tsx`, `VeiculoNaNovaDemanda.tsx`, `PausaDaDemanda.tsx`, `VinculoPicker.tsx`, `MencaoTextarea.tsx`, `Participantes.tsx`, `ColaboradorSelect.tsx`. **Fatia 2 (depois):** `AnaliseWidget.tsx` e `AgendaWidget.tsx`.
**Também usados fora (não mudam):** `PagamentoDeTerceiro.tsx`, `PinturaSerralheria.tsx`, `SolicitacaoCompra.tsx`, `ComprasFluxo.tsx` (`EscolherAnexos`), `CentroCustoShared.tsx`, `ReservaDeVeiculoModal.tsx`, `ProdutoArquivos.tsx`, `ArquivoPrivadoTela.tsx`, `CampoMoeda.tsx`, `Interface.tsx`, `Feedback.tsx`, `HorarioDemanda.ts`, `ViagemReservas.ts`.
**Onde o painel aparece:** PCP › Demandas, Almoxarifado › Demandas, Serralheria, Chicotes, Laboratório, Engenharia, Comercial › Demandas, Financeiro › Demandas. **A Nova Demanda sozinha:** Demandas gerais. **A janela da demanda sozinha:** qualquer tela, pelo endereço `#/demanda/<código>`.
**Peças de campo** (`DemandaItens`, `VinculoPicker`, `MencaoTextarea`, `ColaboradorSelect`): o código não muda; ganham o visual novo dentro de uma tela ou janela nova e seguem como estão nas telas ainda não migradas.

## O que o rascunho automático não mostra

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Clicar no cabeçalho recolhe e abre o painel (ouvinte geral da casca em `.sec-hdr`; botão e campo de dentro não recolhem) | `DemandaAvulsaPanel.tsx:1860` | sempre | @recolher |
| Nome do setor no título | `DemandaAvulsaPanel.tsx:1862` | sempre | @titulo |
| Contagem de vencidas; clicar liga e desliga o filtro Vencidas | `DemandaAvulsaPanel.tsx:1863` | `vencidas > 0` | @vencidas |
| Contagem de urgentes | `DemandaAvulsaPanel.tsx:1869` | `urgentes > 0 && filtroStatus!=='vencidas'` | @urgentes |
| Filtro Ativas, Encerradas, Vencidas, Todas (abre em Ativas) | `DemandaAvulsaPanel.tsx:1881` | sempre | @chips |
| Escolher um status encerrado passa para Encerradas; escolher um aberto com Encerradas ligado volta para Ativas | `DemandaAvulsaPanel.tsx:1889` | `ENCERRADA(v)`; `v && filtroStatus==='concluidas'` | @selstatus |
| Filtro de responsável, só com quem aparece na lista lida | `DemandaAvulsaPanel.tsx:1897` | `responsaveis.length > 0` | @selresp |
| Limpar filtros | `DemandaAvulsaPanel.tsx:1903` | `filtroResp \|\| filtroStatusSpec` | @limpar |
| Quantas demandas a lista mostra | `DemandaAvulsaPanel.tsx:1908` | sempre | @quantas |
| Carregando; vazio com a frase de cada filtro; vazio não aparece se a leitura falhou | `DemandaAvulsaPanel.tsx:1915` | `loading`; `lista.length === 0`; `erroLista ? null` | @vazio |
| Leitura recusada: faixa vermelha e a lista que já estava fica | `DemandaAvulsaPanel.tsx:1912` | `erroLista` | @erro |
| Relê a cada 30 s com a aba à vista, sem mostrar Carregando | `DemandaAvulsaPanel.tsx:1803` | sempre | @reler |
| Número de demandas em aberto entregue à tela (contador da aba) | `DemandaAvulsaPanel.tsx:1772` | `onContagem` | @contagem |
| Recado de fora abre a demanda e leva a tela à aba certa | `DemandaAvulsaPanel.tsx:1810` | `pend.contexto === 'demanda_avulsa'` | @recado |
| Abre a Nova Demanda já com o vínculo (botão + Demanda do PCP) | `DemandaAvulsaPanel.tsx:1776` | `abrirComVinculo` | @comvinculo |
| Cartão: situação e prioridade | `DemandaAvulsaPanel.tsx:1685` | sempre | @c-sit |
| Cartão: n/m etapas e barra de progresso | `DemandaAvulsaPanel.tsx:1687`, `:1722` | `temEtapas` | @c-etapas |
| Cartão: etapas vencidas; etapas urgentes | `DemandaAvulsaPanel.tsx:1692` | `etapasVencidas > 0`; `etapasUrgentes > 0 && etapasVencidas === 0` | @c-etvenc |
| Cartão: vencida ou vence em N dias | `DemandaAvulsaPanel.tsx:1694` | `!temEtapas && alerta` | @c-alerta |
| Cartão: vínculo e quantos mais | `DemandaAvulsaPanel.tsx:1699` | `d.vinculo_tipo` | @c-vinculo |
| Cartão: n/m setores da demanda composta | `DemandaAvulsaPanel.tsx:1705` | `grupo && grupo.total > 1` | @c-grupo |
| Cartão: quantos envolvidos, com os nomes na dica | `DemandaExtras.tsx:26` | `ms.length` | @c-membros |
| Cartão: quantos itens | `DemandaAvulsaPanel.tsx:1711` | `(d.itens \|\| []).length > 0` | @c-itens |
| Cartão: título, descrição e resumo do pagamento | `DemandaAvulsaPanel.tsx:1717` | `d.descricao`; `d.pagamento_terceiro` | @c-titulo |
| Cartão: responsável, prazo e tempo trabalhado rodando ou pausado | `DemandaAvulsaPanel.tsx:1728` | `!temEtapas`; `d.data_inicio && !d.data_fim && d.status === 'Em Andamento'` | @c-pe |
| Cartão: quantas informações no histórico | `DemandaAvulsaPanel.tsx:1738` | `d.informacoes?.length > 0` | @c-infos |
| Cartão inteiro abre a demanda | `DemandaAvulsaPanel.tsx:1680` | sempre | @c-abrir |
| Janela: situação, pausada, prioridade e título | `DemandaAvulsaPanel.tsx:829` | `sitRelogio === 'pausada' \|\| sitRelogio === 'pausada-auto'` | @j-titulo |
| Janela: responsável, ou n/m etapas concluídas com barra | `DemandaAvulsaPanel.tsx:831`, `:846` | `temEtapas`; `d.responsavel_nome` | @j-sub |
| Janela: vencida ou vence em N dias, com a data | `DemandaAvulsaPanel.tsx:853` | `alerta` | @j-alerta |
| Janela: quem cancelou, quando e por quê | `DemandaAvulsaPanel.tsx:913` | `d.status === 'Cancelada'` | @j-cancelada |
| Clicar fora fecha (pergunta se algo foi digitado) | `DemandaAvulsaPanel.tsx:823` | sempre | @j-fora |
| Centro de custo: escolher, ler, e "o comprador pode completar" | `DemandaAvulsaPanel.tsx:931` | `camposSetor.centroCusto`; `!d.centro_custo && !editando && !ehComprador(currentUser, d)` | @j-centro |
| Demanda composta: a parte de cada setor | `DemandaExtras.tsx:71` | `demanda?.grupo_id && partes.length >= 2` | @j-grupo |
| Dados: prazo, prioridade, início, conclusão, tempo trabalhado, hora extra, criado por | `DemandaAvulsaPanel.tsx:1140` | `!editando && !temEtapas`; `d.data_inicio`; `tempoDemanda.extras` | @j-dados |
| Descrição e observações, com os links clicáveis | `DemandaAvulsaPanel.tsx:1153` | `!editando && !temEtapas`; `d.descricao`; `d.observacoes` | @j-desc |
| Etapas: do início ao fim, hora extra, quantas concluídas, soma e porcentagem | `DemandaAvulsaPanel.tsx:1161` | `temEtapas && !editando`; `d.data_inicio` | @j-etapas |
| Etapa: número, situação, pausada, vencida ou dias | `DemandaAvulsaPanel.tsx:250` | `sitRelogio`; `al` | @e-cab |
| Etapa: responsável, prazo, tempo e hora extra | `DemandaAvulsaPanel.tsx:311` | `etapa.data_inicio`; `tempo.extras` | @e-dados |
| Etapa: observação da criação, reprogramações e observações de execução | `DemandaAvulsaPanel.tsx:352` | `etapa.obs_criacao`; listas com algo | @e-hist |
| Pintura pedida, em leitura, e Pedir a pintura agora | `DemandaAvulsaPanel.tsx:1012` | `!editando && camposSetor.pintura && d.pintura` | @j-pintura |
| Pagamento a terceiro da demanda antiga do Financeiro | `DemandaAvulsaPanel.tsx:1001` | `!editando && camposSetor.pagamento` | @j-pagto |
| Itens, com valores para o comprador | `DemandaAvulsaPanel.tsx:1020` | `!editando`; `camposSetor.valorItens && ehComprador(currentUser, d) && !ENCERRADA(d.status)` | @j-itens |
| Vínculos em leitura, clicáveis | `DemandaAvulsaPanel.tsx:1009` | `!editando` | @j-vinculos |
| Histórico, do mais novo ao mais velho, com a marca de reprogramação | `DemandaAvulsaPanel.tsx:1199` | `(d.informacoes \|\| []).length > 0` | @j-hist |
| Arquivos: abrir, baixar, baixar todos, quem anexou, remover, descrição | `DemandaAvulsaPanel.tsx:1220` | `anexos.length > 0`; descrição por `podeMexerNaDemanda \|\| a.criado_por === currentUser?.nome` | @j-arqs |
| Soltar arquivo na janela anexa (ouvinte geral) | `DemandaAvulsaPanel.tsx:1192` | sempre | @j-soltar |
| Nova: escolher os setores; Compras fica sozinho; com vários, some a quantidade de etapas e o responsável | `DemandaAvulsaPanel.tsx:1497` | `setoresDestino && setoresDestino.length > 1`; `composta` | @n-setores |
| Nova: aviso da demanda composta | `DemandaAvulsaPanel.tsx:1513` | `composta` | @n-composta |
| Nova: em Compras, o formulário é o da solicitação de compra | `DemandaAvulsaPanel.tsx:1521` | `setorAlvo === 'Compras'` | @n-compras |
| Nova: título, com a borda de falta; descrição | `DemandaAvulsaPanel.tsx:1529` | `form.titulo ? '' : ' falta'` | @n-titulo |
| Nova: pintura (Serralheria) | `DemandaAvulsaPanel.tsx:1540` | `campos.pintura` | @n-pintura |
| Nova: itens, com o nome da lista conforme o setor | `DemandaAvulsaPanel.tsx:1541` | `CATEGORIA_DO_SETOR[setorAlvo]` | @n-itens |
| Nova: prioridade (parte em Média) | `DemandaAvulsaPanel.tsx:1547` | sempre | @n-prio |
| Nova: envolvidos, veículo da frota, vínculos, anexos e a descrição de cada um | `DemandaAvulsaPanel.tsx:1558` | veículo: `setorAlvo !== 'Compras'` | @n-resto |
| Nova: quantidade de etapas, de 1 a 10 | `DemandaAvulsaPanel.tsx:1585` | `composta ? ' oculto' : ''`; botões desligados em 1 e 10 | @n-qtd |
| Nova: por etapa, responsável, prazo, processo próprio e observações | `DemandaAvulsaPanel.tsx:1601` | responsável: `!composta`; processo: `qtdEtapas > 1` | @n-etapas |
| Nova: o nome do botão de criar conforme o caso | `DemandaAvulsaPanel.tsx:1655` | `salvando`, Compras, `composta`, `qtdEtapas > 1` | @n-criar |
| Janela Participantes: escolher, Selecionar todos, Limpar, Salvar e Cancelar | `Participantes.tsx:170` | `disponiveis.length > 1`; `escolhidos.length > 1`; desligado com `salvando` | @p-jan |

## O que o rascunho automático mostra

### src/DemandaAvulsaPanel.tsx (142)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe a nova data!' | DemandaAvulsaPanel.tsx:197 | se !reprogData |  |
| mensagem | 'Informe o motivo da reprogramação!' | DemandaAvulsaPanel.tsx:198 | se !reprogMotivo.trim() |  |
| pergunta | `Concluir Etapa ${idx + 1}?` | DemandaAvulsaPanel.tsx:214 | sempre |  |
| botão ou clique | Botao: ▶ Iniciar [onClick={iniciar}] | DemandaAvulsaPanel.tsx:267 | etapa.status === 'Pendente' E disabled={salvando} |  |
| botão ou clique | Botao: ✓ Concluir [onClick={concluir}] | DemandaAvulsaPanel.tsx:272 | etapa.status === 'Em Andamento' E disabled={salvando} |  |
| botão ou clique | Botao: ⏸ Pausar [onClick={pausar}] | DemandaAvulsaPanel.tsx:277 | etapa.status === 'Em Andamento' E sitRelogio === 'rodando' E disabled={salvando} |  |
| botão ou clique | Botao: ▶ Retomar [onClick={retomar}] | DemandaAvulsaPanel.tsx:278 | etapa.status === 'Em Andamento' E NÃO (sitRelogio === 'rodando') E disabled={salvando} |  |
| botão ou clique | Botao: 📅 Reprogramar [onClick={() => setMostrarReprog(v => !v)}] | DemandaAvulsaPanel.tsx:280 | etapa.status !== 'Concluída' E disabled={salvando} |  |
| campo | input {reprogData} | DemandaAvulsaPanel.tsx:293 | mostrarReprog |  |
| campo | input "Por que o prazo mudou?" | DemandaAvulsaPanel.tsx:297 | mostrarReprog |  |
| botão ou clique | Botao: Confirmar [onClick={reprogramar}] | DemandaAvulsaPanel.tsx:299 | mostrarReprog E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setMostrarReprog(false)}] | DemandaAvulsaPanel.tsx:302 | mostrarReprog |  |
| campo | VinculoPicker {etapaVinculo} | DemandaAvulsaPanel.tsx:335 | editandoVinculo |  |
| botão ou clique | Botao: cancelar [onClick={() => setEditandoVinculo(false)}] | DemandaAvulsaPanel.tsx:336 | editandoVinculo |  |
| botão ou clique | div: 🔗 editar [onClick={() => abrirVinculo(etapaVinculo)}] | DemandaAvulsaPanel.tsx:341 | NÃO (editandoVinculo) E etapaVinculo |  |
| botão ou clique | Botao: editar [onClick={e => { e.stopPropagation(); setEditandoVinculo(true); }}] | DemandaAvulsaPanel.tsx:344 | NÃO (editandoVinculo) E etapaVinculo |  |
| botão ou clique | Botao: 🔗 Vincular a um processo (opcional) [onClick={() => setEditandoVinculo(true)}] | DemandaAvulsaPanel.tsx:347 | NÃO (editandoVinculo) E NÃO (etapaVinculo) |  |
| campo | MencaoTextarea "Observação durante execução... use @Nome para mencionar" | DemandaAvulsaPanel.tsx:388 | etapa.status !== 'Concluída' |  |
| botão ou clique | Botao: + [onClick={addObs}] | DemandaAvulsaPanel.tsx:395 | etapa.status !== 'Concluída' E disabled={salvando \|\| !obsExec.trim()} |  |
| link e endereço | useEnderecoDaDemanda(d, onClose) | DemandaAvulsaPanel.tsx:411 | sempre |  |
| mensagem | 'Não foi possível ler o histórico da demanda: ' + error.message | DemandaAvulsaPanel.tsx:430 | se error |  |
| mensagem | `Não foi possível ${oQue}: ${error.message}` | DemandaAvulsaPanel.tsx:442 | se error |  |
| mensagem | `A demanda foi concluída, mas as menções dela não foram marcadas como resolvidas (${msg}). Elas continuam na … | DemandaAvulsaPanel.tsx:449 | sempre |  |
| mensagem | 'Informe os itens (ou a descrição) antes de gerar o pedido de compra.' | DemandaAvulsaPanel.tsx:495 | se !itens.length && !String(d.descricao \|\| '').trim() |  |
| pergunta | 'Gerar o pedido de compra desta demanda? Cotações, aprovação e o valor gasto passam a ser feitos no pedido, e… | DemandaAvulsaPanel.tsx:496 | sempre |  |
| mensagem | 'Não foi possível gerar o pedido: ' + error.message | DemandaAvulsaPanel.tsx:515 | se error |  |
| mensagem | 'Informe o motivo da reabertura.' | DemandaAvulsaPanel.tsx:537 | se !reabrirForm.motivo.trim() |  |
| mensagem | 'Não foi possível reabrir: ' + error.message | DemandaAvulsaPanel.tsx:554 | se error |  |
| mensagem | 'Informe o motivo do cancelamento.' | DemandaAvulsaPanel.tsx:560 | se !motivoCancelar.trim() |  |
| mensagem | 'Não foi possível cancelar: ' + error.message | DemandaAvulsaPanel.tsx:575 | se error |  |
| mensagem | 'Informe o título!' | DemandaAvulsaPanel.tsx:585 | se !String(editForm.titulo \|\| '').trim() |  |
| mensagem | 'Informe o responsável!' | DemandaAvulsaPanel.tsx:616 | se !designarForm.responsavel_nome.trim() |  |
| mensagem | 'Informe o prazo!' | DemandaAvulsaPanel.tsx:617 | se !designarForm.prazo |  |
| mensagem | 'Informe a nova data!' | DemandaAvulsaPanel.tsx:634 | se !reprogramarForm.nova_data |  |
| mensagem | `Não foi possível ${verbo} a execução: ${erroLer?.message \|\| 'a demanda não foi encontrada'}. Nada foi alte… | DemandaAvulsaPanel.tsx:679 | se erroLer \|\| !fresca |  |
| mensagem | `Não foi possível ${verbo} a execução: a demanda não está mais em andamento. Atualize a tela.` | DemandaAvulsaPanel.tsx:680 | se fresca.status !== 'Em Andamento' |  |
| pergunta | `Concluir a demanda "${d.titulo}"? Ela sai da lista de ativas.${ vaiPintar ? '\n\nComo esta peça tem pintura,… | DemandaAvulsaPanel.tsx:696 | sempre |  |
| mensagem | `Não foi possível ler a demanda antes de concluir: ${erroLer?.message \|\| 'demanda não encontrada'}. Nada fo… | DemandaAvulsaPanel.tsx:702 | se erroLer \|\| !fresca |  |
| mensagem | 'Demanda concluída, mas não foi possível abrir o pedido de pintura: ' + String(r.erro).replace(/[.s]+$/, '') … | DemandaAvulsaPanel.tsx:707 | se vaiPintar E se r?.erro |  |
| mensagem | r.aviso | DemandaAvulsaPanel.tsx:708 | se vaiPintar E se r?.aviso |  |
| mensagem | 'Não foi possível ler a demanda antes de gravar a etapa: ' + (erroLer?.message \|\| 'demanda não encontrada')… | DemandaAvulsaPanel.tsx:718 | se erroLer \|\| !fresca |  |
| mensagem | 'Não foi possível gravar: esta etapa não existe mais. Atualize a tela e confira.' | DemandaAvulsaPanel.tsx:720 | se !etapas[idx] |  |
| mensagem | 'Demanda concluída, mas não foi possível abrir o pedido de pintura: ' + String(r.erro).replace(/[.s]+$/, '') … | DemandaAvulsaPanel.tsx:737 | se upd.status === 'Concluída' && ehSerralheria(d.setor) && d.pintura && !pinturaJaPedida(d) E se r?.erro |  |
| mensagem | r.aviso | DemandaAvulsaPanel.tsx:738 | se upd.status === 'Concluída' && ehSerralheria(d.setor) && d.pintura && !pinturaJaPedida(d) E se r?.aviso |  |
| mensagem | 'Não foi possível anexar estes arquivos:\n\n' + falhas.join('\n') | DemandaAvulsaPanel.tsx:785 | se falhas.length |  |
| pergunta | 'Remover este arquivo?' | DemandaAvulsaPanel.tsx:789 | sempre |  |
| mensagem | 'Não foi possível remover o arquivo: ' + error.message | DemandaAvulsaPanel.tsx:791 | se error |  |
| botão ou clique | div: pausada pausada-auto (PAUSADA) · / etapas concluídas 👤 🔗 ✕ vencida 🔴 TAREFA VENCIDA `🟡 Vence em ${di… | DemandaAvulsaPanel.tsx:822 | sempre |  |
| botão ou clique | Botao: 🔗 [onClick={() => copiarLinkDaDemandaComAviso(d.id)}] | DemandaAvulsaPanel.tsx:840 | sempre |  |
| link e endereço | copiarLinkDaDemandaComAviso(d.id) | DemandaAvulsaPanel.tsx:840 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | DemandaAvulsaPanel.tsx:841 | sempre |  |
| botão ou clique | Botao: ▶ Iniciar Execução [onClick={iniciar}] | DemandaAvulsaPanel.tsx:862 | !temEtapas && d.status === 'Pendente' |  |
| botão ou clique | Botao: ✓ Concluir [onClick={concluir}] | DemandaAvulsaPanel.tsx:867 | !temEtapas && d.status === 'Em Andamento' |  |
| botão ou clique | Botao: ⏸ Pausar [onClick={() => mudarRelogio('pausa')}] | DemandaAvulsaPanel.tsx:872 | !temEtapas && d.status === 'Em Andamento' E sitRelogio === 'rodando' E disabled={salvando} |  |
| botão ou clique | Botao: ▶ Retomar [onClick={() => mudarRelogio('retomada')}] | DemandaAvulsaPanel.tsx:873 | !temEtapas && d.status === 'Em Andamento' E NÃO (sitRelogio === 'rodando') E disabled={salvando} |  |
| botão ou clique | Botao: 👤 Reatribuir Designar [onClick={() => setMostrarDesignar(v => !v)}] | DemandaAvulsaPanel.tsx:875 | !temEtapas && d.status !== 'Cancelada' |  |
| botão ou clique | Botao: 📅 Reprogramar [onClick={() => { setMostrarReprogramar(v => !v); setMostrarDesignar…] | DemandaAvulsaPanel.tsx:881 | !ENCERRADA(d.status) |  |
| botão ou clique | Botao: ✏️ Editar [onClick={() => { setEditando(v => !v); setMostrarDesignar(false); s…] | DemandaAvulsaPanel.tsx:887 | d.status !== 'Cancelada' |  |
| botão ou clique | Botao: 🛒 Gerar pedido de compra [onClick={gerarPedidoCompra}] | DemandaAvulsaPanel.tsx:893 | camposSetor.valorItens && !d.pedido_compra_id && ehComprador(currentUser, d) && !ENCERRADA(d.status) E disabled={salvando} |  |
| botão ou clique | Botao: ↺ Reabrir [onClick={() => setMostrarReabrir(v => !v)}] | DemandaAvulsaPanel.tsx:899 | ehAdmin && ENCERRADA(d.status) |  |
| botão ou clique | Botao: ✖ Cancelar demanda [onClick={() => { setMostrarCancelar(v => !v); setEditando(false); s…] | DemandaAvulsaPanel.tsx:906 | podeCancelar(d, currentUser) |  |
| aviso ou selo | Não foi possível atualizar esta demanda ( ). O que aparece pode estar desatualizado: feche e abra de novo. | DemandaAvulsaPanel.tsx:923 | erroLeitura |  |
| aviso ou selo | <FaixaDoRelogio item={d} agora={agora} /> | DemandaAvulsaPanel.tsx:925 | !temEtapas && d.status === 'Em Andamento' |  |
| campo | CentroCustoSelect {d.centro_custo_id} | DemandaAvulsaPanel.tsx:935 | camposSetor.centroCusto E editando \|\| (!d.centro_custo && ehComprador(currentUser, d) && !ENCERRADA(d.status)) |  |
| campo | select "Voltar para" | DemandaAvulsaPanel.tsx:948 | mostrarReabrir |  |
| campo | input "Motivo (ex.: concluída sem querer)" | DemandaAvulsaPanel.tsx:952 | mostrarReabrir |  |
| botão ou clique | Botao: ... Confirmar reabertura [onClick={reabrirDemanda}] | DemandaAvulsaPanel.tsx:956 | mostrarReabrir E disabled={salvando} |  |
| botão ou clique | Botao: Voltar [onClick={() => setMostrarReabrir(false)}] | DemandaAvulsaPanel.tsx:959 | mostrarReabrir |  |
| botão ou clique | div: 🛒 pt-BR currency BRL abrir em Compras → [onClick={() => abrirVinculo({ tipo: 'compra', id: pedidoCompra… | DemandaAvulsaPanel.tsx:966 | pedidoCompra |  |
| campo | input "Ex.: não é mais necessária, aberta em duplicidade..." | DemandaAvulsaPanel.tsx:981 | mostrarCancelar |  |
| botão ou clique | Botao: ... Confirmar cancelamento [onClick={cancelarDemanda}] | DemandaAvulsaPanel.tsx:984 | mostrarCancelar E disabled={salvando} |  |
| botão ou clique | Botao: Voltar [onClick={() => setMostrarCancelar(false)}] | DemandaAvulsaPanel.tsx:987 | mostrarCancelar |  |
| mensagem | 'Não foi possível salvar os valores: ' + error.message | DemandaAvulsaPanel.tsx:1025 | !editando E camposSetor.valorItens && ehComprador(currentUser, d) && !ENCERRADA(d.status) E se error |  |
| campo | ColaboradorSelect "Selecione" | DemandaAvulsaPanel.tsx:1037 | mostrarDesignar && !temEtapas |  |
| campo | input {designarForm.responsavel_email} | DemandaAvulsaPanel.tsx:1045 | mostrarDesignar && !temEtapas |  |
| campo | input {designarForm.prazo} | DemandaAvulsaPanel.tsx:1050 | mostrarDesignar && !temEtapas |  |
| botão ou clique | Botao: ... ✓ Salvar [onClick={salvarDesignar}] | DemandaAvulsaPanel.tsx:1053 | mostrarDesignar && !temEtapas E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setMostrarDesignar(false)}] | DemandaAvulsaPanel.tsx:1056 | mostrarDesignar && !temEtapas |  |
| campo | input {reprogramarForm.nova_data} | DemandaAvulsaPanel.tsx:1073 | mostrarReprogramar |  |
| campo | input "Ex: cliente solicitou, aguardando peça..." | DemandaAvulsaPanel.tsx:1078 | mostrarReprogramar |  |
| botão ou clique | Botao: ... ✓ Confirmar [onClick={salvarReprogramar}] | DemandaAvulsaPanel.tsx:1083 | mostrarReprogramar E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setMostrarReprogramar(false)}] | DemandaAvulsaPanel.tsx:1086 | mostrarReprogramar |  |
| campo | input {editForm.titulo} | DemandaAvulsaPanel.tsx:1100 | editando |  |
| campo | MencaoTextarea {editForm.descricao} | DemandaAvulsaPanel.tsx:1104 | editando |  |
| botão ou clique | Botao: [onClick={() => setEditForm(f=>({...f,prioridade:p}))}] | DemandaAvulsaPanel.tsx:1110 | editando |  |
| campo | ItensDemandaEditor | DemandaAvulsaPanel.tsx:1117 | editando |  |
| campo | VinculosEditor | DemandaAvulsaPanel.tsx:1121 | editando |  |
| campo | MencaoTextarea {editForm.observacoes} | DemandaAvulsaPanel.tsx:1125 | editando |  |
| botão ou clique | Botao: ... ✓ Salvar [onClick={salvarEdicao}] | DemandaAvulsaPanel.tsx:1128 | editando E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | DemandaAvulsaPanel.tsx:1131 | editando |  |
| campo | MencaoTextarea "Atualização geral, ocorrência, decisão... use @Nome para mencionar" | DemandaAvulsaPanel.tsx:1180 | sempre |  |
| botão ou clique | Botao: ... + Adicionar [onClick={adicionarInfo}] | DemandaAvulsaPanel.tsx:1187 | disabled={salvando \|\| !novaInfo.trim()} |  |
| campo | input | DemandaAvulsaPanel.tsx:1192 | sempre |  |
| link | (sem texto) | DemandaAvulsaPanel.tsx:1230 | anexos.length > 0 |  |
| botão ou clique | Botao: ✕ [onClick={() => excluirAnexo(a.id)}] | DemandaAvulsaPanel.tsx:1234 | anexos.length > 0 |  |
| mensagem | 'Selecione o setor de destino!' | DemandaAvulsaPanel.tsx:1360 | se !setorAlvo |  |
| mensagem | falta | DemandaAvulsaPanel.tsx:1365 | se setorAlvo === 'Compras' E se falta |  |
| mensagem | 'Não foi possível abrir a requisição de compra: ' + r.erro | DemandaAvulsaPanel.tsx:1369 | se setorAlvo === 'Compras' E se r.erro |  |
| mensagem | 'A requisição foi criada, mas houve falha ao enviar alguns anexos:\n\n' + r.errosAnexos.join('\n') | DemandaAvulsaPanel.tsx:1370 | se setorAlvo === 'Compras' E se r.errosAnexos?.length |  |
| mensagem | `Requisição ${r.numero_pedido} aberta no quadro do Compras.` | DemandaAvulsaPanel.tsx:1371 | se setorAlvo === 'Compras' |  |
| mensagem | 'Informe o título!' | DemandaAvulsaPanel.tsx:1375 | se !form.titulo.trim() |  |
| mensagem | 'Veículo da frota: ' + erroVeiculo | DemandaAvulsaPanel.tsx:1376 | se erroVeiculo |  |
| mensagem | 'Pagamento a terceiro: ' + erroPagamento + '.' | DemandaAvulsaPanel.tsx:1377 | se pedePagamento E se erroPagamento |  |
| mensagem | `Informe o responsável da Etapa ${i+1}!` | DemandaAvulsaPanel.tsx:1380 | se qtdEtapas > 1 E se !etapas[i].responsavel_nome.trim() |  |
| mensagem | `Informe o prazo da Etapa ${i+1}!` | DemandaAvulsaPanel.tsx:1381 | se qtdEtapas > 1 E se !etapas[i].prazo |  |
| mensagem | 'Não foi possível criar a demanda: ' + falhasSetor.join('; ') | DemandaAvulsaPanel.tsx:1435 | se !criadas.length |  |
| mensagem | 'Estas partes NÃO foram criadas: ' + falhasSetor.join('; ') + '. As demais foram criadas.' | DemandaAvulsaPanel.tsx:1436 | se falhasSetor.length |  |
| mensagem | 'A demanda foi criada, mas a reserva do veículo NÃO foi gravada: ' + rv.erro + '\nAbra a demanda e reserve pe… | DemandaAvulsaPanel.tsx:1441 | se veiculo.usar E se rv.erro |  |
| mensagem | 'A demanda foi criada, mas houve falha ao enviar estes anexos:\n\n' + falhas.join('\n') | DemandaAvulsaPanel.tsx:1456 | se anexos.length E se falhas.length |  |
| mensagem | 'A demanda foi criada, mas não consegui avisar: ' + falhasAviso.join('; ') | DemandaAvulsaPanel.tsx:1476 | se membros.length E se falhasAviso.length |  |
| botão ou clique | div: Compras + Nova solicitação de compra + Nova Demanda Avulsa ✕ Setor(es) de destino * — escolha um ou vári… | DemandaAvulsaPanel.tsx:1486 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | DemandaAvulsaPanel.tsx:1491 | sempre |  |
| botão ou clique | Botao: [onClick={() => alternarSetor(s)}] | DemandaAvulsaPanel.tsx:1504 | setoresDestino && setoresDestino.length > 1 |  |
| campo | input "Ex: Revisar BOM do projeto X" | DemandaAvulsaPanel.tsx:1530 | NÃO (setorAlvo === 'Compras') |  |
| campo | MencaoTextarea {form.descricao} | DemandaAvulsaPanel.tsx:1538 | NÃO (setorAlvo === 'Compras') |  |
| campo | ItensDemandaEditor | DemandaAvulsaPanel.tsx:1541 | NÃO (setorAlvo === 'Compras') |  |
| botão ou clique | Botao: [onClick={() => set('prioridade',p)}] | DemandaAvulsaPanel.tsx:1548 | NÃO (setorAlvo === 'Compras') |  |
| campo | ParticipantesPicker {membros} | DemandaAvulsaPanel.tsx:1558 | NÃO (setorAlvo === 'Compras') |  |
| campo | VinculosEditor | DemandaAvulsaPanel.tsx:1572 | NÃO (setorAlvo === 'Compras') |  |
| botão ou clique | Botao: − [onClick={() => mudarQtd(qtdEtapas - 1)}] | DemandaAvulsaPanel.tsx:1590 | NÃO (setorAlvo === 'Compras') E disabled={qtdEtapas <= 1} |  |
| botão ou clique | Botao: + [onClick={() => mudarQtd(qtdEtapas + 1)}] | DemandaAvulsaPanel.tsx:1592 | NÃO (setorAlvo === 'Compras') E disabled={qtdEtapas >= 10} |  |
| campo | ColaboradorSelect "Selecione o responsável" | DemandaAvulsaPanel.tsx:1613 | NÃO (setorAlvo === 'Compras') |  |
| campo | input {e.prazo} | DemandaAvulsaPanel.tsx:1624 | NÃO (setorAlvo === 'Compras') |  |
| campo | VinculoPicker {e.vinculo_tipo ? { tipo: e.vinculo_tipo, id: e.vinculo_id, descricao: e.vinculo_descricao } : … | DemandaAvulsaPanel.tsx:1635 | NÃO (setorAlvo === 'Compras') E qtdEtapas > 1 |  |
| campo | textarea {e.obs_criacao} | DemandaAvulsaPanel.tsx:1644 | NÃO (setorAlvo === 'Compras') |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | DemandaAvulsaPanel.tsx:1653 | sempre |  |
| botão ou clique | Botao: Salvando... Compras Enviar para Compras `+ Criar para ${setoresAlvo.length} setores` `+ Criar${qtdEtap… | DemandaAvulsaPanel.tsx:1654 | disabled={salvando} |  |
| botão ou clique | div: 📋 / etapas 🔴 etapa(s) vencida(s) 🟡 urgente(s) vencida 🔴 VENCIDA `🟡 ${diasV}d` 🔗 : ` +${vinculosDaD… | DemandaAvulsaPanel.tsx:1680 | sempre |  |
| atualização periódica | intervaloVisivel(()=>fetch(true), 30000) | DemandaAvulsaPanel.tsx:1803 | sempre |  |
| chega de fora | pend = window.__acnDeepLink | DemandaAvulsaPanel.tsx:1812 | sempre |  |
| chega de fora | window.__acnDeepLink = null | DemandaAvulsaPanel.tsx:1814 | sempre |  |
| chega de fora | 'acn:abrir-registro' | DemandaAvulsaPanel.tsx:1820 | sempre |  |
| botão ou clique | span: 🔴 vencida s [onClick={() => setFiltroStatus(filtroStatus==='vencidas'?'ativas':'…] | DemandaAvulsaPanel.tsx:1864 | vencidas > 0 |  |
| botão ou clique | Botao: + Nova Demanda [onClick={() => { setVinculoParaNova(null); setModalNova(true); }}] | DemandaAvulsaPanel.tsx:1875 | sempre |  |
| botão ou clique | Botao: vencidas 🔴 [onClick={() => setFiltroStatus(v)}] | DemandaAvulsaPanel.tsx:1882 | sempre |  |
| campo | select {filtroStatusSpec} | DemandaAvulsaPanel.tsx:1889 | sempre |  |
| campo | select {filtroResp} | DemandaAvulsaPanel.tsx:1898 | responsaveis.length > 0 |  |
| botão ou clique | Botao: ✕ Limpar filtros [onClick={() => { setFiltroResp(''); setFiltroStatusSpec(''); }}] | DemandaAvulsaPanel.tsx:1904 | (filtroResp \|\| filtroStatusSpec) |  |
| aviso ou selo | Não foi possível ler as demandas ( ). A lista abaixo pode estar incompleta ou desatualizada. | DemandaAvulsaPanel.tsx:1913 | erroLista |  |
| botão ou clique | DemandaCard: [onClick={() => setSelected(d)}] | DemandaAvulsaPanel.tsx:1923 | NÃO (loading) E NÃO (lista.length === 0) |  |
| janela ou peça | NovaDemandaModal: [onClose={() => { setModalNova(false); setVinculoParaNova(null); }}] | DemandaAvulsaPanel.tsx:1929 | modalNova |  |
| janela ou peça | ModalDetalhe: [onClose={() => setSelected(null)}] | DemandaAvulsaPanel.tsx:1934 | selected |  |

### src/DemandaExtras.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Editar + Adicionar [onClick={() => setAberto(true)}] | DemandaExtras.tsx:53 | podeEditar |  |
| janela ou peça | ModalEditarParticipantes: [onClose={() => setAberto(false)}] | DemandaExtras.tsx:54 | aberto |  |
| aviso ou selo | <Selo familia={p.status === 'Concluída' ? 'ok' : p.status === 'Em Andamento' ? 'info' : p.status === 'Cancela… | DemandaExtras.tsx:81 | sempre |  |
| campo | input {`Descrição de "${f.name}" (opcional) — o que é este arquivo?`} | DemandaExtras.tsx:96 | sempre |  |
| mensagem | 'Não foi possível gravar a descrição: ' + error.message | DemandaExtras.tsx:114 | se error |  |
| campo | input "O que é este arquivo?" | DemandaExtras.tsx:120 | se editando |  |
| botão ou clique | Botao: ... Salvar [onClick={salvar}] | DemandaExtras.tsx:122 | se editando E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={() => { setTexto(anexo.descricao \\|\\| ''); setEditando(fal…] | DemandaExtras.tsx:123 | se editando |  |
| botão ou clique | Botao: editar descrição descrição [onClick={() => setEditando(true)}] | DemandaExtras.tsx:130 | pode |  |

### src/DemandaDoEndereco.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | r.erro ? `Não foi possível abrir a demanda: a leitura falhou (${r.erro}). Tente de novo.` : 'Não foi possível… | DemandaDoEndereco.tsx:51 | sempre |  |
| mensagem | `Não foi possível abrir a demanda: a leitura falhou (${e?.message \|\| 'sem resposta'}). Tente de novo.` | DemandaDoEndereco.tsx:58 | sempre |  |
| janela ou peça | ModalDetalhe: [onClose={fechar}] | DemandaDoEndereco.tsx:75 | demanda |  |

### src/PausaDaDemanda.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Não foi possível ${oQue} agora (${horaDe(agora)}): depois das 22:00 o tempo não conta. Volte no próximo dia … | PausaDaDemanda.tsx:28 | se !podeAbrirTrechoAgora(agora) |  |
| pergunta | dentroDoExpediente(agora) ? pergunta : `${pergunta}\n\n${avisoForaDoExpediente(agora)}` | PausaDaDemanda.tsx:31 | sempre |  |
| aviso ou selo | rodando ▶ ⏸ | PausaDaDemanda.tsx:64 | sempre |  |

### src/FormacaoDaDemanda.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível ler a demanda antes de gravar o vínculo: ' + (erroLeitura?.message \|\| 'demanda não encont… | FormacaoDaDemanda.tsx:31 | se erroLeitura \|\| !fresca |  |
| mensagem | 'Não foi possível gravar o vínculo com a formação de preço: ' + error.message | FormacaoDaDemanda.tsx:41 | se error |  |
| mensagem | 'Esta formação de preço já está vinculada a esta demanda.' | FormacaoDaDemanda.tsx:47 | se formacoes.some(x => String(x.id) === String(v.id)) |  |
| pergunta | 'o vínculo com a formação "' + v.descricao + '"' | FormacaoDaDemanda.tsx:55 | sempre |  |
| botão ou clique | Botao: Vincular formação de preço [onClick={() => setVinculando(true)}] | FormacaoDaDemanda.tsx:66 | podeMexer && !vinculando E disabled={salvando} |  |
| botão ou clique | span: "Abrir esta formação de preço" [onClick={() => abrirVinculo(v)} onKeyDown={e => { if (e.key === 'Enter'… | FormacaoDaDemanda.tsx:73 | formacoes.length > 0 |  |
| botão ou clique | Botao: {`Tirar o vínculo com a formação ${v.descricao}`} [onClick={e => { e.stopPropagation(); tirar(v); }}] | FormacaoDaDemanda.tsx:77 | formacoes.length > 0 E podeMexer E disabled={salvando} |  |
| campo | VinculoPicker {null} | FormacaoDaDemanda.tsx:90 | vinculando |  |
| botão ou clique | Botao: Cancelar [onClick={() => setVinculando(false)}] | FormacaoDaDemanda.tsx:91 | vinculando E disabled={salvando} |  |

### src/VeiculoDaDemanda.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as reservas de veículo desta demanda ( ). | VeiculoDaDemanda.tsx:36 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | VeiculoDaDemanda.tsx:36 | erro |  |
| botão ou clique | tr: — cancelada Cancelada Já usada Reservado [onClick={() => setAberta({ reserva: r })}] | VeiculoDaDemanda.tsx:42 | lista.length > 0 |  |
| aviso ou selo | Cancelada | VeiculoDaDemanda.tsx:46 | lista.length > 0 E r.status === 'cancelada' |  |
| aviso ou selo | Já usada | VeiculoDaDemanda.tsx:46 | lista.length > 0 E NÃO (r.status === 'cancelada') E String(r.data_fim).slice(0, 10) < hojeISO() |  |
| aviso ou selo | Reservado | VeiculoDaDemanda.tsx:46 | lista.length > 0 E NÃO (r.status === 'cancelada') E NÃO (String(r.data_fim).slice(0, 10) < hojeISO()) |  |
| botão ou clique | Botao: Reservar veículo [onClick={() => setAberta({})}] | VeiculoDaDemanda.tsx:52 | podeMexer |  |

### src/VeiculoNaNovaDemanda.tsx (1)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input | VeiculoNaNovaDemanda.tsx:22 | sempre |  |

### src/DemandaItens.tsx (33)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'mousedown' | DemandaItens.tsx:124 | sempre |  |
| pergunta | sugestoes[marcado] | DemandaItens.tsx:186 | se e.key === 'Enter' E se aberto && sugestoes[marcado] |  |
| campo | input {placeholder} | DemandaItens.tsx:200 | sempre |  |
| pergunta | s | DemandaItens.tsx:209 | aberto && sugestoes.length > 0 |  |
| pergunta | 'este item da lista' | DemandaItens.tsx:241 | sempre |  |
| botão ou clique | BuscaCadastro: {categoriaPreferida ? `Modelo (${categoriaPreferida}) ou nome do item` : 'Nome do item — digit… | DemandaItens.tsx:252 | sempre |  |
| pergunta | i | DemandaItens.tsx:255 | sempre |  |
| campo | input "Quantidade" | DemandaItens.tsx:256 | sempre |  |
| campo | select "Quem separa" | DemandaItens.tsx:259 | comSetor |  |
| campo | CampoMoeda "R$ un." | DemandaItens.tsx:267 | comValor |  |
| botão ou clique | Botao: "Remover item" [onClick={() => remover(i)}] | DemandaItens.tsx:271 | !semRemover |  |
| campo | input "Descrição (opcional)" | DemandaItens.tsx:273 | sempre |  |
| campo | input "Fornecedor sugerido (opcional)" | DemandaItens.tsx:277 | comFornecedor |  |
| campo | input "Link do produto (opcional)" | DemandaItens.tsx:278 | comFornecedor |  |
| botão ou clique | Botao: estrutura com item(ns) [onClick={() => setAbertos(a => ({ ...a, [i]: !a[i] }))}] | DemandaItens.tsx:291 | (it.produto_codigo \|\| it.estrutura?.length! > 0) E it.estrutura?.length! > 0 |  |
| botão ou clique | Botao: +1 item [onClick={() => onChange([...itens, itemVazio()])}] | DemandaItens.tsx:301 | sempre |  |
| coluna | Código | DemandaItens.tsx:311 | sempre |  |
| coluna | Item da estrutura | DemandaItens.tsx:312 | sempre |  |
| coluna | Por unidade | DemandaItens.tsx:313 | sempre |  |
| coluna | Total | DemandaItens.tsx:314 | sempre |  |
| botão ou clique | Botao: Preencher valores Ajustar valores [onClick={comecar}] | DemandaItens.tsx:360 | onSalvarValores && !editando |  |
| botão ou clique | Botao: ... Salvar valores [onClick={salvar}] | DemandaItens.tsx:366 | editando E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | DemandaItens.tsx:369 | editando |  |
| botão ou clique | Botao: estrutura [onClick={() => setAbertos(a => ({ ...a, [i]: !a[i] }))}] | DemandaItens.tsx:382 | it.estrutura?.length! > 0 |  |
| campo | CampoMoeda "R$ un." | DemandaItens.tsx:387 | editando |  |
| link | {enderecoDoLink(it.link_url)!} | DemandaItens.tsx:402 | (it.fornecedor_sugerido \|\| it.link_url) E it.link_url E enderecoDoLink(it.link_url) |  |
| botão ou clique | Botao: {`Remover vínculo ${v.descricao}`} [onClick={async () => { if (!await confirmarRemocao('o vínculo "' +… | DemandaItens.tsx:472 | vinculos.length > 0 |  |
| pergunta | 'o vínculo "' + v.descricao + '"' | DemandaItens.tsx:473 | vinculos.length > 0 |  |
| botão ou clique | Botao: + Lote inteiro (mais OP s ) [onClick={adicionarLote}] | DemandaItens.tsx:479 | lote |  |
| campo | VinculoPicker {null} | DemandaItens.tsx:483 | sempre |  |
| botão ou clique | span: [onClick={() => abrirVinculo(v)} onKeyDown={e => { if (e.key === 'Enter') abrirVinculo(v); }}] | DemandaItens.tsx:494 | sempre |  |
| botão ou clique | Botao: Fabricação interna — chicotes e serralheria (opcional) [onClick={() => setAberto(a => !a)}] | DemandaItens.tsx:570 | sempre |  |
| campo | ItensDemandaEditor | DemandaItens.tsx:581 | aberto |  |

### src/VinculoPicker.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Você não tem acesso à tela de Formação de preços. Peça a quem tem acesso para abrir esta formação: ' + (v.de… | VinculoPicker.tsx:71 | se v.tipo === 'formacao' && !podeAbrirFormacao() |  |
| link e endereço | abrirOpPeloEndereco(String(v.id)) | VinculoPicker.tsx:77 | se v.tipo === 'op' && ehCodigoInterno(v.id) |  |
| chega de fora | window.__acnDeepLink = { contexto, contextoId: v.id } | VinculoPicker.tsx:85 | sempre |  |
| chega de fora | 'mousedown' | VinculoPicker.tsx:165 | sempre |  |
| botão ou clique | Botao: "Remover vínculo" [onClick={onClear}] | VinculoPicker.tsx:199 | se value |  |
| aba ou filtro | Chips {TIPOS.filter(t => tipos.includes(t.id)).map(t => ({ id: t.id, rotulo: t.label }))} | VinculoPicker.tsx:207 | tipos.length > 1 |  |
| campo | input {`Buscar ${TIPO_LABEL[tipo]}...`} | VinculoPicker.tsx:211 | tipo |  |

### src/MencaoTextarea.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'mousedown' | MencaoTextarea.tsx:252 | sempre |  |
| campo | textarea {placeholder ?? 'Digite... use @Nome para mencionar alguém'} | MencaoTextarea.tsx:316 | sempre |  |

### src/Participantes.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: {'Tirar ' + p.nome + ' dos participantes'} [onClick={async () => { if (!await confirmarRemocao(p.nome … | Participantes.tsx:97 | escolhidos.length > 0 |  |
| pergunta | p.nome + ' dos participantes' | Participantes.tsx:98 | escolhidos.length > 0 |  |
| campo | select "Adicionar participante" | Participantes.tsx:107 | NÃO (erro) |  |
| botão ou clique | Botao: Selecionar todos ( ) [onClick={() => onChange([...escolhidos, ...disponiveis.map((u) => (…] | Participantes.tsx:114 | NÃO (erro) E disponiveis.length > 1 |  |
| botão ou clique | Botao: Limpar [onClick={async () => { if (!await confirmarRemocao('todos os ' + es…] | Participantes.tsx:120 | NÃO (erro) E escolhidos.length > 1 |  |
| pergunta | 'todos os ' + escolhidos.length + ' participantes' | Participantes.tsx:120 | NÃO (erro) E escolhidos.length > 1 |  |
| botão ou clique | div: Participantes — Quem é adicionado vê este item na agenda e no calendário e recebe um aviso. Só o dono do… | Participantes.tsx:156 | sempre |  |
| campo | ParticipantesPicker {lista} | Participantes.tsx:163 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | Participantes.tsx:167 | disabled={salvando} |  |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvar}] | Participantes.tsx:168 | disabled={salvando} |  |

### src/ColaboradorSelect.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Carregando colaboradores..." | ColaboradorSelect.tsx:151 | se !loaded |  |
| campo | input {placeholder} | ColaboradorSelect.tsx:164 | se list.length === 0 |  |
| campo | select {value} | ColaboradorSelect.tsx:177 | sempre |  |

