# Inventário: etapa 26, Demandas gerais, Minhas solicitações e Manuais

**Só destas telas:** `AjustesProjetoTab`, `MinhasSolicitacoesTab`, `ManuaisTab`, `OrdemDoSolicitante` (o papel, que é da etapa 30 e não muda aqui) e `MANUAIS/gerar_manuais.cjs`.
**Compartilhados:** só usados, nenhum alterado (`NovaDemandaModal`, janelas do `ComprasFluxo`, `OplMovimentadas`, `ItensDemandaView`, `PrevisaoDoPedido`…).
**Telas:** `#/ajustes`, `#/minhas-solicitacoes` (e `/devolvidas`) e `#/manuais`. Abertas a todos, menos Demandas gerais, que segue a aba da pessoa.
**Novos:** `AjustesAntigos`, `MinhasSolicitacoesFicha` e `visual-novo-solicitacoes.css`. `DashboardTab` só deixou de passar o usuário aos Manuais, que não o usavam.

Teste de antes: `teste_devolucao_compras.cjs` 16; depois, 16.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| quadros empilhados em Demandas gerais | partes Demandas, Ajustes antigos e OPs movimentadas (esta só lê ao ser aberta, como o quadro recolhido) |
| "Escondendo nada" | Ver concluídas, aceso |
| VER / OBS | a ficha ao lado, ou Ver e observar na Tabela |
| relógio de 1 segundo na tela inteira | só no tempo do ajuste em andamento |
| cartões da aba Devolvidas | lista com a ficha ao lado; os mesmos botões |
| Ver (Minhas solicitações) | a ficha ao lado; na Tabela, a janela |
| Prazo, Para e Motivo da devolução como campos | os dois primeiros nos cartões do alto, o motivo na faixa vermelha |

**Travas:** consultas, gravações e permissões são as mesmas; `podeCancelarItem(` conta uma a menos porque a aba Devolvidas tinha a sua cópia e agora usa a mesma `acoesDaCompra`; as de demandas_setoriais e a auditoria da observação mudaram para `AjustesAntigos`, e as da ficha (anexos, frota, reservas, entregas) para `MinhasSolicitacoesFicha`.

Feito sobre `origin/main` 923788da. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/AjustesProjetoTab.tsx (45)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | setInterval(() => setTick(p => p + 1), 1000) | AjustesProjetoTab.tsx:105 | sempre | AjustesAntigos.tsx:44 |
| mensagem | 'Erro ao salvar a observação: ' + error.message | AjustesProjetoTab.tsx:128 | se error | AjustesAntigos.tsx:69 |
| botão ou clique | Botao: Nova Demanda [onClick={() => setModalNova(true)}] | AjustesProjetoTab.tsx:180 | sempre | AjustesProjetoTab.tsx:196 |
| janela ou peça | NovaDemandaModal: [onClose={() => setModalNova(false)}] | AjustesProjetoTab.tsx:191 | modalNova | AjustesProjetoTab.tsx:269 |
| campo | select "Filtrar por quem abriu" | AjustesProjetoTab.tsx:206 | usuariosDoFiltro.length > 1 | AjustesProjetoTab.tsx:201 |
| botão ou clique | Botao: Escondendo nada Ver concluídas [onClick={() => setVerConcluidas(v => !v)}] | AjustesProjetoTab.tsx:212 | sempre | AjustesProjetoTab.tsx:207 |
| aviso ou selo | <Faixa tom="erro"> | AjustesProjetoTab.tsx:219 | erroMinhas | AjustesProjetoTab.tsx:213 |
| coluna | Aberta em | AjustesProjetoTab.tsx:228 | NÃO (minhasVisiveis.length === 0) | AjustesProjetoTab.tsx:238 |
| coluna | Quem abriu | AjustesProjetoTab.tsx:228 | NÃO (minhasVisiveis.length === 0) | AjustesProjetoTab.tsx:238 |
| coluna | Demanda | AjustesProjetoTab.tsx:228 | NÃO (minhasVisiveis.length === 0) | AjustesProjetoTab.tsx:238 |
| coluna | Setor | AjustesProjetoTab.tsx:228 | NÃO (minhasVisiveis.length === 0) | AjustesProjetoTab.tsx:238 |
| coluna | Vínculo | AjustesProjetoTab.tsx:229 | NÃO (minhasVisiveis.length === 0) | AjustesProjetoTab.tsx:239 |
| coluna | Responsável | AjustesProjetoTab.tsx:229 | NÃO (minhasVisiveis.length === 0) | AjustesProjetoTab.tsx:239 |
| coluna | Prazo | AjustesProjetoTab.tsx:229 | NÃO (minhasVisiveis.length === 0) | AjustesProjetoTab.tsx:239 |
| coluna | Status | AjustesProjetoTab.tsx:229 | NÃO (minhasVisiveis.length === 0) | AjustesProjetoTab.tsx:239 |
| aviso ou selo | envolvido | AjustesProjetoTab.tsx:238 | NÃO (minhasVisiveis.length === 0) E d._envolvido | AjustesProjetoTab.tsx:53 |
| aviso ou selo | composta | AjustesProjetoTab.tsx:239 | NÃO (minhasVisiveis.length === 0) E d.grupo_id | AjustesProjetoTab.tsx:53 |
| aviso ou selo | — | AjustesProjetoTab.tsx:246 | NÃO (minhasVisiveis.length === 0) | AjustesProjetoTab.tsx:256 |
| aviso ou selo | <Faixa tom="erro"> | AjustesProjetoTab.tsx:260 | erroAjustes | AjustesProjetoTab.tsx:214 |
| coluna | Data | AjustesProjetoTab.tsx:267 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| coluna | OP Ref. | AjustesProjetoTab.tsx:267 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| coluna | Requerente | AjustesProjetoTab.tsx:267 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| coluna | Descricao | AjustesProjetoTab.tsx:267 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| coluna | Setor | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| coluna | Prioridade | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| coluna | Status | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| coluna | Responsavel | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| coluna | Tempo | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| coluna | Acoes | AjustesProjetoTab.tsx:268 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:147 |
| aviso ou selo | cotacao Cotação Compra | AjustesProjetoTab.tsx:285 | NÃO (loading) E NÃO (abertos.length === 0) E a.setor_destino === 'Compras' && a.tipo_solicitacao | AjustesAntigos.tsx:37 |
| aviso ou selo | <Selo familia={familiaPrioridade(a.logs_demanda)} ponto={false}> | AjustesProjetoTab.tsx:291 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:156 |
| aviso ou selo | <Selo familia={a.status === 'Em Andamento' ? 'info' : 'atencao'} ponto={false}> | AjustesProjetoTab.tsx:292 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:157 |
| botão ou clique | Botao: VER / OBS [onClick={() => { setModalObs(a); setNovaObs(''); }}] | AjustesProjetoTab.tsx:301 | NÃO (loading) E NÃO (abertos.length === 0) | AjustesAntigos.tsx:160 |
| coluna | Data | AjustesProjetoTab.tsx:321 | concluidos.length > 0 | AjustesAntigos.tsx:172 |
| coluna | OP Ref. | AjustesProjetoTab.tsx:321 | concluidos.length > 0 | AjustesAntigos.tsx:172 |
| coluna | Requerente | AjustesProjetoTab.tsx:321 | concluidos.length > 0 | AjustesAntigos.tsx:172 |
| coluna | Descricao | AjustesProjetoTab.tsx:321 | concluidos.length > 0 | AjustesAntigos.tsx:172 |
| coluna | Setor | AjustesProjetoTab.tsx:322 | concluidos.length > 0 | AjustesAntigos.tsx:172 |
| coluna | Responsavel | AjustesProjetoTab.tsx:322 | concluidos.length > 0 | AjustesAntigos.tsx:172 |
| coluna | Conclusao | AjustesProjetoTab.tsx:322 | concluidos.length > 0 | AjustesAntigos.tsx:172 |
| coluna | Tempo | AjustesProjetoTab.tsx:322 | concluidos.length > 0 | AjustesAntigos.tsx:172 |
| janela | "modal-overlay" | AjustesProjetoTab.tsx:349 | modalObs | AjustesAntigos.tsx:117 |
| campo | textarea "Adicione uma observacao..." | AjustesProjetoTab.tsx:368 | modalObs | AjustesAntigos.tsx:90 |
| botão ou clique | Botao: SALVAR [onClick={addObs}] | AjustesProjetoTab.tsx:373 | modalObs | AjustesAntigos.tsx:76 |
| botão ou clique | Botao: Fechar [onClick={fecharModalObs}] | AjustesProjetoTab.tsx:374 | modalObs | AjustesAntigos.tsx:117 |

## src/MinhasSolicitacoesTab.tsx (57)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: 'minhas_solicitacoes' }) | MinhasSolicitacoesTab.tsx:100 | sempre | MinhasSolicitacoesTab.tsx:84 |
| mensagem | 'Não foi possível ler a solicitação: ' + (error?.message \|\| 'ela não foi encontrada') + '. Nada foi alterad… | MinhasSolicitacoesTab.tsx:223 | se error \|\| !data | MinhasSolicitacoesTab.tsx:209 |
| mensagem | 'Não foi possível ler os valores da solicitação: ' + lida.erro + '. Nada foi alterado.' | MinhasSolicitacoesTab.tsx:226 | se lida.erro | MinhasSolicitacoesTab.tsx:212 |
| item de menu | 'Corrigir e devolver ao Compras' | MinhasSolicitacoesTab.tsx:235 | oculto=p.status_compra !== DEVOLVIDA | MinhasSolicitacoesTab.tsx:222 |
| item de menu | 'Editar solicitação' | MinhasSolicitacoesTab.tsx:236 | oculto=!solicitanteAindaCancela(p) | MinhasSolicitacoesTab.tsx:223 |
| item de menu | 'Cancelar um item' | MinhasSolicitacoesTab.tsx:237 | oculto=!podeCancelarItem(p, false, true) | MinhasSolicitacoesTab.tsx:224 |
| item de menu | 'Cancelar solicitação' | MinhasSolicitacoesTab.tsx:238 | oculto=!podeCancelarPedido(p, false, true) | MinhasSolicitacoesTab.tsx:225 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | MinhasSolicitacoesTab.tsx:248 | disabled={carregando} | MinhasSolicitacoesTab.tsx:280 |
| aba ou filtro | Abas {[ { id: 'solicitacoes', rotulo: 'Solicitações' }, { id: 'devolvidas', rotulo: 'Devolvidas', contagem: d… | MinhasSolicitacoesTab.tsx:252 | sempre | MinhasSolicitacoesTab.tsx:272 |
| aviso ou selo | Não foi possível ler: . A lista pode estar incompleta. | MinhasSolicitacoesTab.tsx:258 | aba === 'devolvidas' | MinhasSolicitacoesTab.tsx:302 |
| aviso ou selo | Devolvida | MinhasSolicitacoesTab.tsx:265 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) | MinhasSolicitacoesTab.tsx:316 |
| aviso ou selo | Motivo da devolução: não informado — , — | MinhasSolicitacoesTab.tsx:267 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) | MinhasSolicitacoesFicha.tsx:223 |
| botão ou clique | Botao: editar Abrindo… Editar solicitação [onClick={() => abrirAcao('editar', i)}] | MinhasSolicitacoesTab.tsx:272 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) E disabled={!!abrindo} | MinhasSolicitacoesTab.tsx:223 |
| botão ou clique | Botao: corrigir Abrindo… Corrigir e devolver ao Compras [onClick={() => abrirAcao('corrigir', i)}] | MinhasSolicitacoesTab.tsx:273 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) E disabled={!!abrindo} | MinhasSolicitacoesTab.tsx:222 |
| botão ou clique | Botao: Cancelar um item [onClick={() => abrirAcao('item', i)}] | MinhasSolicitacoesTab.tsx:274 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) E podeCancelarItem(i.bruto as PedidoCompra, false, true) E disabled={!!abrindo} | MinhasSolicitacoesTab.tsx:224 |
| botão ou clique | Botao: Cancelar solicitação [onClick={() => abrirAcao('cancelar', i)}] | MinhasSolicitacoesTab.tsx:275 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) E disabled={!!abrindo} | MinhasSolicitacoesTab.tsx:225 |
| botão ou clique | Botao: Ver [onClick={() => setVer(i)}] | MinhasSolicitacoesTab.tsx:276 | aba === 'devolvidas' E NÃO (carregando) E NÃO (devolvidas.length === 0) | MinhasSolicitacoesTab.tsx:318 |
| aviso ou selo | Uma compra sua foi devolvida pelo Compras `${devolvidas.length} compras suas foram devolvidas pelo Compras` e… | MinhasSolicitacoesTab.tsx:282 | NÃO (aba === 'devolvidas') E devolvidas.length > 0 | MinhasSolicitacoesTab.tsx:298 |
| botão ou clique | Botao: Ver devolvidas [onClick={() => setAba('devolvidas')}] | MinhasSolicitacoesTab.tsx:282 | NÃO (aba === 'devolvidas') E devolvidas.length > 0 | MinhasSolicitacoesTab.tsx:298 |
| campo | input "Buscar por número, título, setor, situação…" | MinhasSolicitacoesTab.tsx:291 | NÃO (aba === 'devolvidas') | MinhasSolicitacoesTab.tsx:283 |
| aba ou filtro | Chips {[ { id: '', rotulo: 'Todas', contagem: contagem[''] }, { id: 'compra', rotulo: 'Compras', icone: mdiCa… | MinhasSolicitacoesTab.tsx:293 | NÃO (aba === 'devolvidas') | MinhasSolicitacoesTab.tsx:284 |
| aba ou filtro | Chips {[ { id: 'abertas', rotulo: 'Em aberto' }, { id: 'encerradas', rotulo: 'Encerradas' }, { id: 'todas', r… | MinhasSolicitacoesTab.tsx:299 | NÃO (aba === 'devolvidas') | MinhasSolicitacoesTab.tsx:78 |
| aviso ou selo | Não foi possível ler: . A lista pode estar incompleta. | MinhasSolicitacoesTab.tsx:304 | NÃO (aba === 'devolvidas') | MinhasSolicitacoesTab.tsx:302 |
| aviso ou selo | Mostrando só as mais recentes de cada tipo. Use a busca para achar as mais antigas. | MinhasSolicitacoesTab.tsx:305 | NÃO (aba === 'devolvidas') E truncou | MinhasSolicitacoesTab.tsx:66 |
| coluna | Tipo | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:327 |
| coluna | Solicitação | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:327 |
| coluna | Para | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:327 |
| coluna | Situação | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:327 |
| coluna | Aberta em | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:327 |
| coluna | Última movimentação | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:327 |
| coluna | Prazo | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:327 |
| coluna | (sem texto) | MinhasSolicitacoesTab.tsx:317 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:327 |
| aviso ou selo | <Selo familia={TIPO_FAMILIA[i.tipo]} ponto={false}> | MinhasSolicitacoesTab.tsx:322 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:332 |
| aviso ou selo | Você é participante · aberta por | MinhasSolicitacoesTab.tsx:325 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) E i.participante | MinhasSolicitacoesTab.tsx:335 |
| aviso ou selo | — | MinhasSolicitacoesTab.tsx:329 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:339 |
| botão ou clique | Botao: Ver [onClick={() => setVer(i)}] | MinhasSolicitacoesTab.tsx:334 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) | MinhasSolicitacoesTab.tsx:344 |
| menu | "Corrigir ou cancelar" | MinhasSolicitacoesTab.tsx:335 | NÃO (aba === 'devolvidas') E NÃO (carregando) E NÃO (visiveis.length === 0) E acoesDaCompra(i).some(a => !a.oculto) | MinhasSolicitacoesTab.tsx:345 |
| janela ou peça | JanelaSolicitacao: [onClose={() => setVer(null)}] | MinhasSolicitacoesTab.tsx:347 | ver | MinhasSolicitacoesTab.tsx:357 |
| janela ou peça | ModalCancelarSolicitacao: [onClose={() => setAcao(null)}] | MinhasSolicitacoesTab.tsx:349 | acao?.tipo === 'cancelar' | MinhasSolicitacoesTab.tsx:206 |
| janela ou peça | ModalCancelarItem: [onClose={() => setAcao(null)}] | MinhasSolicitacoesTab.tsx:350 | acao?.tipo === 'item' | MinhasSolicitacoesTab.tsx:206 |
| mensagem | frasePosCancelamentoDeItem(d) | MinhasSolicitacoesTab.tsx:350 | acao?.tipo === 'item' E se d | MinhasSolicitacoesTab.tsx:206 |
| janela ou peça | ModalCorrigirDevolucao: [onClose={() => setAcao(null)}] | MinhasSolicitacoesTab.tsx:351 | acao?.tipo === 'corrigir' | MinhasSolicitacoesTab.tsx:206 |
| janela ou peça | ModalEditarSolicitacao: [onClose={() => setAcao(null)}] | MinhasSolicitacoesTab.tsx:352 | acao?.tipo === 'editar' | MinhasSolicitacoesTab.tsx:206 |
| link | 📎 arquivo | MinhasSolicitacoesTab.tsx:390 | privado | MinhasSolicitacoesFicha.tsx:86 |
| link | 📎 | MinhasSolicitacoesTab.tsx:391 | NÃO (privado) E href | MinhasSolicitacoesFicha.tsx:87 |
| arrastar | div: Enviando… 📎 Anexar arquivo Solte os arquivos para anexar. Orçamento, foto ou qualquer arquivo (até 20 M… | MinhasSolicitacoesTab.tsx:443 | sempre | MinhasSolicitacoesFicha.tsx:144 |
| campo | input | MinhasSolicitacoesTab.tsx:449 | disabled={enviando} | MinhasSolicitacoesFicha.tsx:146 |
| aviso ou selo | <Faixa tom={aviso.tom}> | MinhasSolicitacoesTab.tsx:453 | aviso | MinhasSolicitacoesFicha.tsx:150 |
| botão ou clique | div: — · — Aberta em Não foi possível ler . Pode haver informações que não aparecem aqui. `${TIPO_LABEL[b.vin… | MinhasSolicitacoesTab.tsx:518 | sempre | MinhasSolicitacoesTab.tsx:357 |
| aviso ou selo | — | MinhasSolicitacoesTab.tsx:525 | sempre | MinhasSolicitacoesTab.tsx:357 |
| aviso ou selo | Não foi possível ler . Pode haver informações que não aparecem aqui. | MinhasSolicitacoesTab.tsx:528 | sempre | MinhasSolicitacoesFicha.tsx:229 |
| link | {enderecoDoLink(b.link_url)!} | MinhasSolicitacoesTab.tsx:540 | c E b.link_url E enderecoDoLink(b.link_url) | MinhasSolicitacoesFicha.tsx:242 |
| botão ou clique | Botao: Abrir no Compras [onClick={() => { abrirVinculo({ tipo: 'compra', id: b.id, descricao…] | MinhasSolicitacoesTab.tsx:643 | item.tipo === 'compra' | MinhasSolicitacoesTab.tsx:231 |
| botão ou clique | Botao: Imprimir [onClick={() => { if (!imprimirOrdemDoSolicitante(item, solicitante)…] | MinhasSolicitacoesTab.tsx:646 | temOrdemParaImprimir(item) | MinhasSolicitacoesTab.tsx:229 |
| impressão ou planilha | imprimirOrdemDoSolicitante | MinhasSolicitacoesTab.tsx:646 | temOrdemParaImprimir(item) | MinhasSolicitacoesTab.tsx:229 |
| mensagem | 'Não foi possível abrir a janela de impressão: o navegador bloqueou. Libere as janelas deste site e tente de … | MinhasSolicitacoesTab.tsx:646 | temOrdemParaImprimir(item) E se !imprimirOrdemDoSolicitante(item, solicitante) | MinhasSolicitacoesTab.tsx:229 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | MinhasSolicitacoesTab.tsx:648 | sempre | MinhasSolicitacoesTab.tsx:358 |

## src/ManuaisTab.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Voltar aos manuais [onClick={() => setAberto(null)}] | ManuaisTab.tsx:52 | se atual | ManuaisTab.tsx:76 |
| botão ou clique | Botao: Imprimir / salvar em PDF [onClick={() => { try { quadro.current?.contentWindow?.print(); } ca…] | ManuaisTab.tsx:56 | se atual | ManuaisTab.tsx:73 |
| impressão ou planilha | quadro.current?.contentWindow?.print | ManuaisTab.tsx:56 | se atual | ManuaisTab.tsx:73 |
| botão ou clique | Botao: Abrir em outra aba [onClick={() => window.open(enderecoDe(atual), '_blank')}] | ManuaisTab.tsx:57 | se atual | ManuaisTab.tsx:74 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | ManuaisTab.tsx:69 | disabled={carregando} | ManuaisTab.tsx:90 |
| aviso ou selo | Não foi possível carregar a lista de manuais ( ). Tente atualizar a página. | ManuaisTab.tsx:71 | erro | ManuaisTab.tsx:95 |
| aviso ou selo | Ainda não há manuais publicados. | ManuaisTab.tsx:73 | !carregando && !erro && manuais.length === 0 | ManuaisTab.tsx:97 |
| botão ou clique | Botao: Abrir o manual [onClick={() => setAberto(m.id)}] | ManuaisTab.tsx:95 | sempre | ManuaisTab.tsx:116 |

