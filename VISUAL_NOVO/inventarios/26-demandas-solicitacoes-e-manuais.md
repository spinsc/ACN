# Inventário: etapa 26, Demandas gerais, Minhas solicitações e Manuais

**Só destas telas:** `AjustesProjetoTab`, `MinhasSolicitacoesTab`, `ManuaisTab`, `OrdemDoSolicitante` (o papel, que é da etapa 30 e não muda aqui) e `MANUAIS/gerar_manuais.cjs`.
**Compartilhados:** só usados, nenhum alterado (`NovaDemandaModal`, janelas do `ComprasFluxo`, `OplMovimentadas`, `ItensDemandaView`, `PrevisaoDoPedido`…).
**Telas:** `#/ajustes`, `#/minhas-solicitacoes` (e `/devolvidas`) e `#/manuais`. Abertas a todos, menos Demandas gerais, que segue a aba da pessoa.

Feito sobre `origin/main` 923788da. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/AjustesProjetoTab.tsx (45)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | setInterval(() => setTick(p => p + 1), 1000) | AjustesProjetoTab.tsx:105 | sempre |  |
| mensagem | 'Erro ao salvar a observação: ' + error.message | AjustesProjetoTab.tsx:128 | se error |  |
| botão ou clique | Botao: Nova Demanda [onClick={() => setModalNova(true)}] | AjustesProjetoTab.tsx:180 | sempre |  |
| janela ou peça | NovaDemandaModal: [onClose={() => setModalNova(false)}] | AjustesProjetoTab.tsx:191 | modalNova |  |
| campo | select "Filtrar por quem abriu" | AjustesProjetoTab.tsx:206 | usuariosDoFiltro.length > 1 |  |
| botão ou clique | Botao: Escondendo nada Ver concluídas [onClick={() => setVerConcluidas(v => !v)}] | AjustesProjetoTab.tsx:212 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | AjustesProjetoTab.tsx:219 | erroMinhas |  |
| coluna | Aberta em | AjustesProjetoTab.tsx:228 | NÃO (minhasVisiveis.length === 0) |  |
| coluna | Quem abriu | AjustesProjetoTab.tsx:228 | NÃO (minhasVisiveis.length === 0) |  |
| coluna | Demanda | AjustesProjetoTab.tsx:228 | NÃO (minhasVisiveis.length === 0) |  |
| coluna | Setor | AjustesProjetoTab.tsx:228 | NÃO (minhasVisiveis.length === 0) |  |
| coluna | Vínculo | AjustesProjetoTab.tsx:229 | NÃO (minhasVisiveis.length === 0) |  |
| coluna | Responsável | AjustesProjetoTab.tsx:229 | NÃO (minhasVisiveis.length === 0) |  |
| coluna | Prazo | AjustesProjetoTab.tsx:229 | NÃO (minhasVisiveis.length === 0) |  |
| coluna | Status | AjustesProjetoTab.tsx:229 | NÃO (minhasVisiveis.length === 0) |  |
| aviso ou selo | envolvido | AjustesProjetoTab.tsx:238 | NÃO (minhasVisiveis.length === 0) E d._envolvido |  |
| aviso ou selo | composta | AjustesProjetoTab.tsx:239 | NÃO (minhasVisiveis.length === 0) E d.grupo_id |  |
| aviso ou selo | — | AjustesProjetoTab.tsx:246 | NÃO (minhasVisiveis.length === 0) |  |
| aviso ou selo | <Faixa tom="erro"> | AjustesProjetoTab.tsx:260 | erroAjustes |  |
| coluna | Data | AjustesProjetoTab.tsx:267 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | OP Ref. | AjustesProjetoTab.tsx:267 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | Requerente | AjustesProjetoTab.tsx:267 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | Descricao | AjustesProjetoTab.tsx:267 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | Setor | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | Prioridade | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | Status | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | Responsavel | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | Tempo | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | Acoes | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| aviso ou selo | cotacao Cotação Compra | AjustesProjetoTab.tsx:285 | NÃO (loading) E NÃO (abertos.length === 0) E a.setor_destino === 'Compras' && a.tipo_solicitacao |  |
| aviso ou selo | <Selo familia={familiaPrioridade(a.logs_demanda)} ponto={false}> | AjustesProjetoTab.tsx:291 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| aviso ou selo | <Selo familia={a.status === 'Em Andamento' ? 'info' : 'atencao'} ponto={false}> | AjustesProjetoTab.tsx:292 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| botão ou clique | Botao: VER / OBS [onClick={() => { setModalObs(a); setNovaObs(''); }}] | AjustesProjetoTab.tsx:301 | NÃO (loading) E NÃO (abertos.length === 0) |  |
| coluna | Data | AjustesProjetoTab.tsx:321 | concluidos.length > 0 |  |
| coluna | OP Ref. | AjustesProjetoTab.tsx:321 | concluidos.length > 0 |  |
| coluna | Requerente | AjustesProjetoTab.tsx:321 | concluidos.length > 0 |  |
| coluna | Descricao | AjustesProjetoTab.tsx:321 | concluidos.length > 0 |  |
| coluna | Setor | AjustesProjetoTab.tsx:322 | concluidos.length > 0 |  |
| coluna | Responsavel | AjustesProjetoTab.tsx:322 | concluidos.length > 0 |  |
| coluna | Conclusao | AjustesProjetoTab.tsx:322 | concluidos.length > 0 |  |
| coluna | Tempo | AjustesProjetoTab.tsx:322 | concluidos.length > 0 |  |
| janela | "modal-overlay" | AjustesProjetoTab.tsx:349 | modalObs |  |
| campo | textarea "Adicione uma observacao..." | AjustesProjetoTab.tsx:368 | modalObs |  |
| botão ou clique | Botao: SALVAR [onClick={addObs}] | AjustesProjetoTab.tsx:373 | modalObs |  |
| botão ou clique | Botao: Fechar [onClick={fecharModalObs}] | AjustesProjetoTab.tsx:374 | modalObs |  |

## src/MinhasSolicitacoesTab.tsx (57)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: 'minhas_solicitacoes' }) | MinhasSolicitacoesTab.tsx:100 | sempre |  |
| mensagem | 'Não foi possível ler a solicitação: ' + (error?.message \|\| 'ela não foi encontrada') + '. Nada foi alterad… | MinhasSolicitacoesTab.tsx:223 | se error \|\| !data |  |
| mensagem | 'Não foi possível ler os valores da solicitação: ' + lida.erro + '. Nada foi alterado.' | MinhasSolicitacoesTab.tsx:226 | se lida.erro |  |
| item de menu | 'Corrigir e devolver ao Compras' | MinhasSolicitacoesTab.tsx:235 | oculto=p.status_compra !== DEVOLVIDA |  |
| item de menu | 'Editar solicitação' | MinhasSolicitacoesTab.tsx:236 | oculto=!solicitanteAindaCancela(p) |  |
| item de menu | 'Cancelar um item' | MinhasSolicitacoesTab.tsx:237 | oculto=!podeCancelarItem(p, false, true) |  |
| item de menu | 'Cancelar solicitação' | MinhasSolicitacoesTab.tsx:238 | oculto=!podeCancelarPedido(p, false, true) |  |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | MinhasSolicitacoesTab.tsx:248 | disabled={carregando} |  |
| aba ou filtro | Abas {[ { id: 'solicitacoes', rotulo: 'Solicitações' }, { id: 'devolvidas', rotulo: 'Devolvidas', contagem: d… | MinhasSolicitacoesTab.tsx:252 | sempre |  |
| aviso ou selo | Não foi possível ler: . A lista pode estar incompleta. | MinhasSolicitacoesTab.tsx:258 | aba === 'devolvidas' |  |
| aviso ou selo | Devolvida | MinhasSolicitacoesTab.tsx:265 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) |  |
| aviso ou selo | Motivo da devolução: não informado — , — | MinhasSolicitacoesTab.tsx:267 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) |  |
| botão ou clique | Botao: editar Abrindo… Editar solicitação [onClick={() => abrirAcao('editar', i)}] | MinhasSolicitacoesTab.tsx:272 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) E disabled={!!abrindo} |  |
| botão ou clique | Botao: corrigir Abrindo… Corrigir e devolver ao Compras [onClick={() => abrirAcao('corrigir', i)}] | MinhasSolicitacoesTab.tsx:273 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) E disabled={!!abrindo} |  |
| botão ou clique | Botao: Cancelar um item [onClick={() => abrirAcao('item', i)}] | MinhasSolicitacoesTab.tsx:274 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) E podeCancelarItem(i.bruto as PedidoCompra, false, true) E disabled={!!abrindo} |  |
| botão ou clique | Botao: Cancelar solicitação [onClick={() => abrirAcao('cancelar', i)}] | MinhasSolicitacoesTab.tsx:275 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) E disabled={!!abrindo} |  |
| botão ou clique | Botao: Ver [onClick={() => setVer(i)}] | MinhasSolicitacoesTab.tsx:276 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) |  |
| aviso ou selo | Uma compra sua foi devolvida pelo Compras `${devolvidas.length} compras suas foram devolvidas pelo Compras` e… | MinhasSolicitacoesTab.tsx:282 | NÃO (aba === 'devolvidas') E devolvidas.length > 0 |  |
| botão ou clique | Botao: Ver devolvidas [onClick={() => setAba('devolvidas')}] | MinhasSolicitacoesTab.tsx:282 | NÃO (aba === 'devolvidas') E devolvidas.length > 0 |  |
| campo | input "Buscar por número, título, setor, situação…" | MinhasSolicitacoesTab.tsx:291 | NÃO (aba === 'devolvidas') |  |
| aba ou filtro | Chips {[ { id: '', rotulo: 'Todas', contagem: contagem[''] }, { id: 'compra', rotulo: 'Compras', icone: mdiCa… | MinhasSolicitacoesTab.tsx:293 | NÃO (aba === 'devolvidas') |  |
| aba ou filtro | Chips {[ { id: 'abertas', rotulo: 'Em aberto' }, { id: 'encerradas', rotulo: 'Encerradas' }, { id: 'todas', r… | MinhasSolicitacoesTab.tsx:299 | NÃO (aba === 'devolvidas') |  |
| aviso ou selo | Não foi possível ler: . A lista pode estar incompleta. | MinhasSolicitacoesTab.tsx:304 | NÃO (aba === 'devolvidas') |  |
| aviso ou selo | Mostrando só as mais recentes de cada tipo. Use a busca para achar as mais antigas. | MinhasSolicitacoesTab.tsx:305 | NÃO (aba === 'devolvidas') E truncou |  |
| coluna | Tipo | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| coluna | Solicitação | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| coluna | Para | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| coluna | Situação | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| coluna | Aberta em | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| coluna | Última movimentação | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| coluna | Prazo | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| coluna | (sem texto) | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| aviso ou selo | <Selo familia={TIPO_FAMILIA[i.tipo]} ponto={false}> | MinhasSolicitacoesTab.tsx:322 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| aviso ou selo | Você é participante · aberta por | MinhasSolicitacoesTab.tsx:325 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) E i.participante |  |
| aviso ou selo | — | MinhasSolicitacoesTab.tsx:329 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| botão ou clique | Botao: Ver [onClick={() => setVer(i)}] | MinhasSolicitacoesTab.tsx:334 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) |  |
| menu | "Corrigir ou cancelar" | MinhasSolicitacoesTab.tsx:335 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) E acoesDaCompra(i).some(a => !a.oculto) |  |
| janela ou peça | JanelaSolicitacao: [onClose={() => setVer(null)}] | MinhasSolicitacoesTab.tsx:347 | ver |  |
| janela ou peça | ModalCancelarSolicitacao: [onClose={() => setAcao(null)}] | MinhasSolicitacoesTab.tsx:349 | acao?.tipo === 'cancelar' |  |
| janela ou peça | ModalCancelarItem: [onClose={() => setAcao(null)}] | MinhasSolicitacoesTab.tsx:350 | acao?.tipo === 'item' |  |
| mensagem | frasePosCancelamentoDeItem(d) | MinhasSolicitacoesTab.tsx:350 | acao?.tipo === 'item' E se d |  |
| janela ou peça | ModalCorrigirDevolucao: [onClose={() => setAcao(null)}] | MinhasSolicitacoesTab.tsx:351 | acao?.tipo === 'corrigir' |  |
| janela ou peça | ModalEditarSolicitacao: [onClose={() => setAcao(null)}] | MinhasSolicitacoesTab.tsx:352 | acao?.tipo === 'editar' |  |
| link | 📎 arquivo | MinhasSolicitacoesTab.tsx:390 | privado |  |
| link | 📎 | MinhasSolicitacoesTab.tsx:391 | NÃO (privado) E href |  |
| arrastar | div: Enviando… 📎 Anexar arquivo Solte os arquivos para anexar. Orçamento, foto ou qualquer arquivo (até 20 M… | MinhasSolicitacoesTab.tsx:443 | sempre |  |
| campo | input | MinhasSolicitacoesTab.tsx:449 | disabled={enviando} |  |
| aviso ou selo | <Faixa tom={aviso.tom}> | MinhasSolicitacoesTab.tsx:453 | aviso |  |
| botão ou clique | div: — · — Aberta em Não foi possível ler . Pode haver informações que não aparecem aqui. `${TIPO_LABEL[b.vin… | MinhasSolicitacoesTab.tsx:518 | sempre |  |
| aviso ou selo | — | MinhasSolicitacoesTab.tsx:525 | sempre |  |
| aviso ou selo | Não foi possível ler . Pode haver informações que não aparecem aqui. | MinhasSolicitacoesTab.tsx:528 | sempre |  |
| link | {enderecoDoLink(b.link_url)!} | MinhasSolicitacoesTab.tsx:540 | c E b.link_url E enderecoDoLink(b.link_url) |  |
| botão ou clique | Botao: Abrir no Compras [onClick={() => { abrirVinculo({ tipo: 'compra', id: b.id, descricao…] | MinhasSolicitacoesTab.tsx:643 | item.tipo === 'compra' |  |
| botão ou clique | Botao: Imprimir [onClick={() => { if (!imprimirOrdemDoSolicitante(item, solicitante)…] | MinhasSolicitacoesTab.tsx:646 | temOrdemParaImprimir(item) |  |
| impressão ou planilha | imprimirOrdemDoSolicitante | MinhasSolicitacoesTab.tsx:646 | temOrdemParaImprimir(item) |  |
| mensagem | 'Não foi possível abrir a janela de impressão: o navegador bloqueou. Libere as janelas deste site e tente de … | MinhasSolicitacoesTab.tsx:646 | temOrdemParaImprimir(item) E se !imprimirOrdemDoSolicitante(item, solicitante) |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | MinhasSolicitacoesTab.tsx:648 | sempre |  |

## src/ManuaisTab.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Voltar aos manuais [onClick={() => setAberto(null)}] | ManuaisTab.tsx:52 | se atual |  |
| botão ou clique | Botao: Imprimir / salvar em PDF [onClick={() => { try { quadro.current?.contentWindow?.print(); } ca…] | ManuaisTab.tsx:56 | se atual |  |
| impressão ou planilha | quadro.current?.contentWindow?.print | ManuaisTab.tsx:56 | se atual |  |
| botão ou clique | Botao: Abrir em outra aba [onClick={() => window.open(enderecoDe(atual), '_blank')}] | ManuaisTab.tsx:57 | se atual |  |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | ManuaisTab.tsx:69 | disabled={carregando} |  |
| aviso ou selo | Não foi possível carregar a lista de manuais ( ). Tente atualizar a página. | ManuaisTab.tsx:71 | erro |  |
| aviso ou selo | Ainda não há manuais publicados. | ManuaisTab.tsx:73 | !carregando && !erro && manuais.length === 0 |  |
| botão ou clique | Botao: Abrir o manual [onClick={() => setAberto(m.id)}] | ManuaisTab.tsx:95 | sempre |  |

