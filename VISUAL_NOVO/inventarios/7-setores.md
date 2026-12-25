# Inventário: etapa 7, Serralheria, Chicotes e Laboratório

**Só desta tela:** `SetorDemandaTab.tsx`.
**Compartilhados que ela edita:** nenhum. Demandas gerais, análises, histórico e rodapé já estavam no visual novo (etapas 2 e 2b).
**Telas em que aparece:** Serralheria, Chicotes e Laboratório (tela inteira, `telaEndereco`), Telecom › Visão geral (embaixo da lista de OPs) e Compras (`layoutUnico`, etapa 10: a tabela e o relatório continuam como são hoje; só as janelas, que são as mesmas, saem no visual novo).

Feito sobre `origin/main` e9707d8a. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/SetorDemandaTab.tsx (150)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(fetchOfis, 60000) | SetorDemandaTab.tsx:78 | sempre |  |
| link e endereço | useRegistroNoEndereco({ tela: telaEndereco \|\| '__sem_endereco__', tipo: 'ofi', rotulo: 'a ordem de fabricaç… | SetorDemandaTab.tsx:83 | sempre |  |
| mensagem | `Não foi possível atualizar a OFI ${ofi.numero_ofi}: ${error.message}` | SetorDemandaTab.tsx:101 | se error |  |
| aviso ou selo | Não foi possível ler as Ordens de Fabricação Interna ( ). Isso não quer dizer que não haja OFI. | SetorDemandaTab.tsx:108 | erroOfis |  |
| botão ou clique | Botao: Tentar de novo [onClick={fetchOfis}] | SetorDemandaTab.tsx:108 | erroOfis |  |
| botão ou clique | div: : [onClick={() => abrirVinculo({ tipo: ofi.vinculo_tipo, id: ofi.vincu…] | SetorDemandaTab.tsx:123 | ofis.length > 0 E ofi.vinculo_descricao |  |
| aviso ou selo | <Selo familia={ofi.status === 'Pendente' ? 'atencao' : 'info'} ponto={false}> | SetorDemandaTab.tsx:131 | ofis.length > 0 |  |
| botão ou clique | Botao: ... Pendente Iniciar Concluir [onClick={() => avancarStatus(ofi)}] | SetorDemandaTab.tsx:134 | ofis.length > 0 E disabled={atualizando === ofi.id} |  |
| botão ou clique | div: — · : Status: Fechar [onClick={e=>{if(e.target===e.currentTarget) setModalVerOfi(null);}}] | SetorDemandaTab.tsx:144 | modalVerOfi |  |
| botão ou clique | Botao: "Copiar o link desta OFI" [onClick={() => copiarLinkDoRegistroComAviso(telaEndereco, 'ofi', mo…] | SetorDemandaTab.tsx:148 | modalVerOfi E telaEndereco |  |
| link e endereço | copiarLinkDoRegistroComAviso(telaEndereco, 'ofi', modalVerOfi.id, 'da OFI') | SetorDemandaTab.tsx:148 | modalVerOfi E telaEndereco |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalVerOfi(null)}] | SetorDemandaTab.tsx:160 | modalVerOfi |  |
| campo | input "rel-de" | SetorDemandaTab.tsx:229 | sempre |  |
| campo | input "rel-ate" | SetorDemandaTab.tsx:231 | sempre |  |
| botão ou clique | Botao: Filtrar [onClick={buscar}] | SetorDemandaTab.tsx:233 | sempre |  |
| aba ou filtro | Chips {[{id:'resumo',rotulo:'Resumo'},{id:'lista',rotulo:'Lista'},{id:'atrasados',rotulo:'Atrasados'},{id:'po… | SetorDemandaTab.tsx:236 | sempre |  |
| aviso ou selo | Não foi possível ler as demandas do período ( ). Isso não quer dizer que não haja demanda. | SetorDemandaTab.tsx:261 | erroBusca |  |
| botão ou clique | Botao: Tentar de novo [onClick={buscar}] | SetorDemandaTab.tsx:261 | erroBusca |  |
| coluna | Data | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) |  |
| coluna | OP | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) |  |
| coluna | Descrição | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) |  |
| coluna | Status | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) |  |
| coluna | Responsável | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) |  |
| coluna | Início | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) |  |
| coluna | Conclusão | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) |  |
| coluna | Tempo Útil | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) |  |
| aviso ou selo | <Selo familia={famS(d.status)} ponto={false}> | SetorDemandaTab.tsx:273 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) |  |
| coluna | Data | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) |  |
| coluna | OP | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) |  |
| coluna | Descrição | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) |  |
| coluna | Status | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) |  |
| coluna | Responsável | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) |  |
| coluna | Aberta há (h) | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) |  |
| aviso ou selo | <Selo familia="erro" ponto={false}> | SetorDemandaTab.tsx:287 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) |  |
| coluna | Descrição | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' |  |
| coluna | Status | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' |  |
| coluna | Responsável | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' |  |
| coluna | Abertura | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' |  |
| coluna | Tempo Útil | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' |  |
| aviso ou selo | <Selo familia={famS(d.status)} ponto={false}> | SetorDemandaTab.tsx:304 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' |  |
| coluna | OP | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' |  |
| coluna | Descrição | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' |  |
| coluna | Status | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' |  |
| coluna | Abertura | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' |  |
| coluna | Tempo Útil | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' |  |
| aviso ou selo | <Selo familia={famS(d.status)} ponto={false}> | SetorDemandaTab.tsx:326 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' |  |
| link e endereço | useAbaNoEndereco({ tela: telaEndereco, inicial: () => (telaEndereco && registroDaTelaNoEndereco(enderecoAtual… | SetorDemandaTab.tsx:373 | sempre |  |
| atualização periódica | intervaloVisivel(()=>fetchDemandas(true), 60000) | SetorDemandaTab.tsx:418 | sempre |  |
| atualização periódica | setInterval(()=>setTick(p=>p+1), 1000) | SetorDemandaTab.tsx:421 | sempre |  |
| mensagem | 'Não foi possível buscar a OP: ' + error.message | SetorDemandaTab.tsx:434 | se error |  |
| mensagem | `Não subiu "${file.name}": ${explicarErroDeEnvio(error, file)}` | SetorDemandaTab.tsx:444 | se error \|\| !valorPriv |  |
| chega de fora | pend = window.__acnDeepLink | SetorDemandaTab.tsx:456 | sempre |  |
| chega de fora | window.__acnDeepLink = null | SetorDemandaTab.tsx:458 | sempre |  |
| chega de fora | 'acn:abrir-registro' | SetorDemandaTab.tsx:463 | sempre |  |
| mensagem | 'Não foi possível ler o valor da compra: ' + lido.erro | SetorDemandaTab.tsx:504 | se lido.erro |  |
| mensagem | 'Não foi possível ler o valor já lançado (' + lido.erro + '). Se o campo ficar em branco, o valor atual é man… | SetorDemandaTab.tsx:511 | se lido.erro |  |
| mensagem | 'Informe o responsável!' | SetorDemandaTab.tsx:536 | se !responsavelIniciar.trim() |  |
| mensagem | 'Não foi possível iniciar a demanda: ' + erroIni.message | SetorDemandaTab.tsx:542 | se erroIni |  |
| mensagem | 'A demanda foi iniciada, mas a OS do SAC não foi atualizada: ' + erroSac.message | SetorDemandaTab.tsx:553 | se d.sac_os_id E se erroSac |  |
| mensagem | 'Não foi possível salvar a observação: ' + erroObs.message | SetorDemandaTab.tsx:565 | se erroObs |  |
| mensagem | 'A observação foi salva na demanda, mas não foi para o corpo da OS do SAC: ' + erroSac.message | SetorDemandaTab.tsx:572 | se d.sac_os_id E se erroSac |  |
| pergunta | `Quanto foi produzido de verdade?\n\nPedido: ${d.quantidade \|\| 0} ${d.unidade \|\| 'un'}. ` + `Esta quantid… | SetorDemandaTab.tsx:589 | se d?.item_id |  |
| mensagem | 'Informe uma quantidade maior que zero.' | SetorDemandaTab.tsx:595 | se d?.item_id E se !Number.isFinite(produzida) \|\| produzida <= 0 |  |
| pergunta | 'Confirmar conclusão?' | SetorDemandaTab.tsx:596 | sempre |  |
| mensagem | 'Não foi possível concluir a demanda: ' + erroConc.message | SetorDemandaTab.tsx:609 | se erroConc |  |
| mensagem | `Demanda concluída com ${produzida} ${d.unidade\|\|'un'}. ` + `O estoque sobe quando o Almoxarifado conferir … | SetorDemandaTab.tsx:611 | se produzida != null |  |
| mensagem | 'A demanda foi concluída, mas a OS do SAC não foi atualizada: ' + (erroSac?.message \|\| OS_NAO_MEXIDA) | SetorDemandaTab.tsx:620 | se d.sac_os_id && d.sac_fase === 'execucao' E se erroSac \|\| !osMexida?.length |  |
| mensagem | 'A demanda foi concluída, mas não consegui ler a OP para avisar o PCP: ' + erroOpl.message + '. Avise o PCP p… | SetorDemandaTab.tsx:628 | se d.tipo_solicitacao === 'liberacao_parcial_bom' && d.numero_opl E se erroOpl |  |
| mensagem | `A demanda foi concluída, mas a OP ${opl.opl} não foi marcada como "Serralheria concluída": ${erroMarca.messa… | SetorDemandaTab.tsx:631 | se d.tipo_solicitacao === 'liberacao_parcial_bom' && d.numero_opl E se opl E se erroMarca |  |
| mensagem | 'Informe a previsão de recebimento.' | SetorDemandaTab.tsx:698 | se !compraForm.prazo |  |
| mensagem | 'Informe o centro de custo.' | SetorDemandaTab.tsx:699 | se !compraForm.centro_custo_id |  |
| mensagem | 'Não foi possível concluir a compra: ' + erroCompra.message | SetorDemandaTab.tsx:724 | se erroCompra |  |
| mensagem | 'Não foi possível pausar: ' + error.message | SetorDemandaTab.tsx:755 | se error |  |
| mensagem | 'Não foi possível retomar: ' + error.message | SetorDemandaTab.tsx:765 | se error |  |
| mensagem | 'Informe o valor do orçamento!' | SetorDemandaTab.tsx:771 | se !finalizarOrcForm.valor |  |
| mensagem | 'Não foi possível enviar o orçamento ao SAC: ' + erroOrc.message | SetorDemandaTab.tsx:791 | se erroOrc |  |
| mensagem | 'O orçamento foi enviado ao SAC, mas a demanda do diagnóstico não foi concluída: ' + erroDem.message + '. Não… | SetorDemandaTab.tsx:799 | se erroDem |  |
| aviso ou selo | <Selo familia={SAC_STATUS_FAMILIA[os.status]\|\|'neutro'} ponto={false}> | SetorDemandaTab.tsx:831 | sempre |  |
| aviso ou selo | REPROVADO | SetorDemandaTab.tsx:837 | se os.status==='Reprovado' |  |
| aviso ou selo | APROVADO | SetorDemandaTab.tsx:838 | se ['Aprovado','Em Execução'].includes(os.status) && d.sac_fase==='execucao' |  |
| aviso ou selo | PRONTO | SetorDemandaTab.tsx:839 | se ['Concluído','Entregue'].includes(os.status) |  |
| aviso ou selo | DIAGNÓSTICO | SetorDemandaTab.tsx:840 | se d.sac_fase==='diagnostico' |  |
| botão ou clique | Botao: RETOMAR [onClick={()=>retomar(d)}] | SetorDemandaTab.tsx:847 | d.pausado |  |
| botão ou clique | Botao: PAUSAR [onClick={()=>pausar(d)}] | SetorDemandaTab.tsx:848 | NÃO (d.pausado) |  |
| botão ou clique | Botao: INICIAR DIAGNÓSTICO [onClick={()=>abrirIniciar(d)}] | SetorDemandaTab.tsx:856 | se d.sac_os_id && d.sac_fase === 'diagnostico' E se d.status === 'Pendente' |  |
| botão ou clique | Botao: OBS [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:859 | se d.sac_os_id && d.sac_fase === 'diagnostico' E se d.status === 'Em Andamento' |  |
| botão ou clique | Botao: FINALIZAR ORÇAMENTO [onClick={()=>{setModalFinalizarOrc(d);setFinalizarOrcForm({observac…] | SetorDemandaTab.tsx:860 | se d.sac_os_id && d.sac_fase === 'diagnostico' E se d.status === 'Em Andamento' |  |
| botão ou clique | Botao: VER LOG [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:864 | se d.sac_os_id && d.sac_fase === 'diagnostico' E se d.status === 'Concluido' |  |
| botão ou clique | Botao: INICIAR REPARO [onClick={()=>abrirIniciar(d)}] | SetorDemandaTab.tsx:870 | se d.sac_os_id && d.sac_fase === 'execucao' E se d.status === 'Pendente' && os?.status !== 'Reprovado' |  |
| botão ou clique | Botao: OBS [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:873 | se d.sac_os_id && d.sac_fase === 'execucao' E se d.status === 'Em Andamento' |  |
| botão ou clique | Botao: CONCLUIR REPARO [onClick={()=>concluir(d)}] | SetorDemandaTab.tsx:874 | se d.sac_os_id && d.sac_fase === 'execucao' E se d.status === 'Em Andamento' |  |
| botão ou clique | Botao: VER LOG [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:878 | se d.sac_os_id && d.sac_fase === 'execucao' E se d.status === 'Concluido' |  |
| botão ou clique | Botao: VER LOG [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:881 | se d.sac_os_id && d.sac_fase === 'execucao' E se os?.status === 'Reprovado' |  |
| botão ou clique | Botao: INICIAR [onClick={()=>abrirIniciar(d)}] | SetorDemandaTab.tsx:886 | se d.status === 'Pendente' |  |
| botão ou clique | Botao: OBS [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:889 | se d.status === 'Em Andamento' |  |
| botão ou clique | Botao: CONCLUIR [onClick={()=>{ if (setor === 'Compras') abrirConcluirCompra(d); els…] | SetorDemandaTab.tsx:890 | se d.status === 'Em Andamento' |  |
| botão ou clique | Botao: VER LOG [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:897 | se d.status === 'Concluido' |  |
| aviso ou selo | AJUSTE | SetorDemandaTab.tsx:913 | isAjuste |  |
| aviso ou selo | cotacao COTAÇÃO COMPRA | SetorDemandaTab.tsx:915 | setor === 'Compras' && d.tipo_solicitacao |  |
| aviso ou selo | LIB. PARCIAL BOM | SetorDemandaTab.tsx:920 | setor === 'Serralheria' && d.tipo_solicitacao === 'liberacao_parcial_bom' |  |
| botão ou clique | Botao: RESUMO [onClick={() => abrirResumo(d)}] | SetorDemandaTab.tsx:930 | sempre |  |
| aviso ou selo | <Selo familia={statusFam[d.status]\|\|'neutro'} ponto={false}> | SetorDemandaTab.tsx:934 | sempre |  |
| botão ou clique | Botao: "Imprimir demanda" [onClick={()=>imprimirDemanda(d)}] | SetorDemandaTab.tsx:945 | sempre |  |
| impressão ou planilha | imprimirDemanda | SetorDemandaTab.tsx:945 | sempre |  |
| botão ou clique | Botao: Solicitar serviço de terceiro [onClick={() => setPedindoTerceiro(true)}] | SetorDemandaTab.tsx:962 | setor === 'Serralheria' |  |
| aba ou filtro | Chips {['Pendente','Em Andamento','Concluido','Todos'].map(s => ({ id: s, rotulo: s }))} | SetorDemandaTab.tsx:966 | sempre |  |
| aviso ou selo | Não foi possível ler as demandas ( ). Isso não quer dizer que não haja demanda ; a lista abaixo é a da última… | SetorDemandaTab.tsx:977 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchDemandas()}] | SetorDemandaTab.tsx:977 | erroLeitura |  |
| coluna | Data | SetorDemandaTab.tsx:987 | NÃO (loading) E NÃO (demandas.length===0) |  |
| coluna | OP Ref. | SetorDemandaTab.tsx:987 | NÃO (loading) E NÃO (demandas.length===0) |  |
| coluna | Descrição | SetorDemandaTab.tsx:987 | NÃO (loading) E NÃO (demandas.length===0) |  |
| coluna | Status | SetorDemandaTab.tsx:987 | NÃO (loading) E NÃO (demandas.length===0) |  |
| coluna | Responsável | SetorDemandaTab.tsx:988 | NÃO (loading) E NÃO (demandas.length===0) |  |
| coluna | Timer (h úteis) | SetorDemandaTab.tsx:988 | NÃO (loading) E NÃO (demandas.length===0) |  |
| coluna | KPI | SetorDemandaTab.tsx:988 | NÃO (loading) E NÃO (demandas.length===0) |  |
| coluna | Ações | SetorDemandaTab.tsx:988 | NÃO (loading) E NÃO (demandas.length===0) |  |
| botão ou clique | Botao: Ocultar Mostrar Concluídas ( ) [onClick={()=>setMostrarConcluidas(v=>!v)}] | SetorDemandaTab.tsx:995 | NÃO (loading) E NÃO (demandas.length===0) E agruparPorStatusDemanda && demandasConcluidas.length > 0 |  |
| aba ou filtro | Abas {[{ id: 'demandas', rotulo: 'Demandas Ativas' }, { id: 'relatorios', rotulo: 'Relatórios' }]} | SetorDemandaTab.tsx:1024 | !layoutUnico |  |
| janela ou peça | SolicitarServicoDeTerceiro: [onClose={() => setPedindoTerceiro(false)}] | SetorDemandaTab.tsx:1058 | pedindoTerceiro |  |
| janela | "modal-overlay" | SetorDemandaTab.tsx:1064 | modalIniciar |  |
| campo | ColaboradorSelect "Selecione o responsável" | SetorDemandaTab.tsx:1085 | modalIniciar |  |
| botão ou clique | Botao: INICIAR [onClick={confirmarIniciar}] | SetorDemandaTab.tsx:1093 | modalIniciar |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalIniciar(null)}] | SetorDemandaTab.tsx:1094 | modalIniciar |  |
| janela | "modal-overlay" | SetorDemandaTab.tsx:1102 | modalObs |  |
| campo | textarea "set-obs" | SetorDemandaTab.tsx:1121 | modalObs E modalObs.status !== 'Concluido' |  |
| botão ou clique | Botao: SALVAR OBS. [onClick={addObservacao}] | SetorDemandaTab.tsx:1127 | modalObs E modalObs.status !== 'Concluido' |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalObs(null)}] | SetorDemandaTab.tsx:1128 | modalObs |  |
| botão ou clique | div: Resumo — Demanda Status Tipo cotacao Cotação compra Compra Setor → OP Quantidade `${m.quantidade} ${m.un… | SetorDemandaTab.tsx:1136 | modalVer |  |
| link | arquivo | SetorDemandaTab.tsx:1181 | modalVer E Array.isArray(modalVer.anexos) && modalVer.anexos.length > 0 |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalVer(null)}] | SetorDemandaTab.tsx:1198 | modalVer |  |
| botão ou clique | div: Concluir Compra ... Não foi possível ler os centros de custo ( ). Sem eles não dá para concluir a compra… | SetorDemandaTab.tsx:1206 | modalConcluirCompra |  |
| aviso ou selo | Não foi possível ler os centros de custo ( ). Sem eles não dá para concluir a compra; feche e abra de novo. | SetorDemandaTab.tsx:1216 | modalConcluirCompra E erroCentros |  |
| campo | CampoMoeda "Ex: 1500,00" | SetorDemandaTab.tsx:1222 | modalConcluirCompra E canVerValorCompra |  |
| campo | input "cc-prazo" | SetorDemandaTab.tsx:1231 | modalConcluirCompra |  |
| campo | select "cc-centro" | SetorDemandaTab.tsx:1238 | modalConcluirCompra |  |
| campo | input "Buscar por número da OP..." | SetorDemandaTab.tsx:1251 | modalConcluirCompra |  |
| botão ou clique | div: — — [onClick={()=>{setCompraForm(f=>({...f,numero_opl:o.opl}));setOpBusc…] | SetorDemandaTab.tsx:1257 | modalConcluirCompra E opResultadosCompra.length > 0 |  |
| link | (sem texto) | SetorDemandaTab.tsx:1271 | modalConcluirCompra E modalConcluirCompra.tipo_solicitacao === 'cotacao' |  |
| campo | input {'Descrição de "' + a.nome + '" (opcional) — o que é este arquivo?'} | SetorDemandaTab.tsx:1278 | modalConcluirCompra E modalConcluirCompra.tipo_solicitacao === 'cotacao' |  |
| campo | input "anexo-cotacao-input" | SetorDemandaTab.tsx:1281 | modalConcluirCompra E modalConcluirCompra.tipo_solicitacao === 'cotacao' |  |
| botão ou clique | Botao: Enviando... Anexar Arquivo [onClick={()=>document.getElementById('anexo-cotacao-input')?.click(…] | SetorDemandaTab.tsx:1283 | modalConcluirCompra E modalConcluirCompra.tipo_solicitacao === 'cotacao' E disabled={enviandoAnexo} |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalConcluirCompra(null)}] | SetorDemandaTab.tsx:1294 | modalConcluirCompra |  |
| botão ou clique | Botao: Confirmar Conclusão [onClick={confirmarConcluirCompra}] | SetorDemandaTab.tsx:1295 | modalConcluirCompra |  |
| janela | "modal-overlay" | SetorDemandaTab.tsx:1303 | modalFinalizarOrc |  |
| aviso ou selo | Este orçamento será enviado ao SAC para aprovação do cliente. O KPI de elaboração será calculado agora. | SetorDemandaTab.tsx:1309 | modalFinalizarOrc |  |
| campo | textarea "Descreva o diagnóstico, componentes a substituir, procedimentos..." | SetorDemandaTab.tsx:1314 | modalFinalizarOrc |  |
| campo | CampoMoeda "Ex: 1.500,00" | SetorDemandaTab.tsx:1320 | modalFinalizarOrc |  |
| campo | input "Ex: À vista ou 50%+50%" | SetorDemandaTab.tsx:1325 | modalFinalizarOrc |  |
| botão ou clique | Botao: FINALIZAR E ENVIAR AO SAC [onClick={finalizarOrcamento}] | SetorDemandaTab.tsx:1330 | modalFinalizarOrc |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalFinalizarOrc(null)}] | SetorDemandaTab.tsx:1331 | modalFinalizarOrc |  |

