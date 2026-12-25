# Inventário: etapa 7, Serralheria, Chicotes e Laboratório

**Só desta tela:** `SetorDemandaTab.tsx`.
**Compartilhados que ela edita:** nenhum. Demandas gerais, análises, histórico e rodapé já estavam no visual novo (etapas 2 e 2b).
**Telas em que aparece:** Serralheria, Chicotes e Laboratório (tela inteira, `telaEndereco`), Telecom › Visão geral (embaixo da lista de OPs) e Compras (`layoutUnico`, etapa 10: a tabela e o relatório continuam como são hoje; só as janelas, que são as mesmas, saem no visual novo).

Feito sobre `origin/main` e9707d8a. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/SetorDemandaTab.tsx (150)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(fetchOfis, 60000) | SetorDemandaTab.tsx:78 | sempre | SetorDemandaTab.tsx:94 |
| link e endereço | useRegistroNoEndereco({ tela: telaEndereco \|\| '__sem_endereco__', tipo: 'ofi', rotulo: 'a ordem de fabricaç… | SetorDemandaTab.tsx:83 | sempre | SetorDemandaTab.tsx:99 |
| mensagem | `Não foi possível atualizar a OFI ${ofi.numero_ofi}: ${error.message}` | SetorDemandaTab.tsx:101 | se error | SetorDemandaTab.tsx:117 |
| aviso ou selo | Não foi possível ler as Ordens de Fabricação Interna ( ). Isso não quer dizer que não haja OFI. | SetorDemandaTab.tsx:108 | erroOfis | SetorDemandaTab.tsx:124 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchOfis}] | SetorDemandaTab.tsx:108 | erroOfis | SetorDemandaTab.tsx:124 |
| botão ou clique | div: : [onClick={() => abrirVinculo({ tipo: ofi.vinculo_tipo, id: ofi.vincu…] | SetorDemandaTab.tsx:123 | ofis.length > 0 E ofi.vinculo_descricao | SetorDemandaTab.tsx:139 |
| aviso ou selo | <Selo familia={ofi.status === 'Pendente' ? 'atencao' : 'info'} ponto={false}> | SetorDemandaTab.tsx:131 | ofis.length > 0 | SetorDemandaTab.tsx:147 |
| botão ou clique | Botao: ... Pendente Iniciar Concluir [onClick={() => avancarStatus(ofi)}] | SetorDemandaTab.tsx:134 | ofis.length > 0 E disabled={atualizando === ofi.id} | SetorDemandaTab.tsx:150 |
| botão ou clique | div: — · : Status: Fechar [onClick={e=>{if(e.target===e.currentTarget) setModalVerOfi(null);}}] | SetorDemandaTab.tsx:144 | modalVerOfi | SetorDemandaTab.tsx:80 |
| botão ou clique | Botao: "Copiar o link desta OFI" [onClick={() => copiarLinkDoRegistroComAviso(telaEndereco, 'ofi', mo…] | SetorDemandaTab.tsx:148 | modalVerOfi E telaEndereco | SetorDemandaTab.tsx:162 |
| link e endereço | copiarLinkDoRegistroComAviso(telaEndereco, 'ofi', modalVerOfi.id, 'da OFI') | SetorDemandaTab.tsx:148 | modalVerOfi E telaEndereco | SetorDemandaTab.tsx:162 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalVerOfi(null)}] | SetorDemandaTab.tsx:160 | modalVerOfi | SetorDemandaTab.tsx:163 |
| campo | input "rel-de" | SetorDemandaTab.tsx:229 | sempre | SetorDemandaTab.tsx:234 |
| campo | input "rel-ate" | SetorDemandaTab.tsx:231 | sempre | SetorDemandaTab.tsx:236 |
| botão ou clique | Botao: Filtrar [onClick={buscar}] | SetorDemandaTab.tsx:233 | sempre | SetorDemandaTab.tsx:238 |
| aba ou filtro | Chips {[{id:'resumo',rotulo:'Resumo'},{id:'lista',rotulo:'Lista'},{id:'atrasados',rotulo:'Atrasados'},{id:'po… | SetorDemandaTab.tsx:236 | sempre | SetorDemandaTab.tsx:241 |
| aviso ou selo | Não foi possível ler as demandas do período ( ). Isso não quer dizer que não haja demanda. | SetorDemandaTab.tsx:261 | erroBusca | SetorDemandaTab.tsx:266 |
| botão ou clique | Botao: Tentar de novo [onClick={buscar}] | SetorDemandaTab.tsx:261 | erroBusca | SetorDemandaTab.tsx:266 |
| coluna | Data | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) | SetorDemandaTab.tsx:273 |
| coluna | OP | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) | SetorDemandaTab.tsx:273 |
| coluna | Descrição | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) | SetorDemandaTab.tsx:273 |
| coluna | Status | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) | SetorDemandaTab.tsx:273 |
| coluna | Responsável | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) | SetorDemandaTab.tsx:273 |
| coluna | Início | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) | SetorDemandaTab.tsx:273 |
| coluna | Conclusão | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) | SetorDemandaTab.tsx:273 |
| coluna | Tempo Útil | SetorDemandaTab.tsx:268 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) | SetorDemandaTab.tsx:273 |
| aviso ou selo | <Selo familia={famS(d.status)} ponto={false}> | SetorDemandaTab.tsx:273 | NÃO (carregando) E abaRelat==='lista' E NÃO (dados.length===0) | SetorDemandaTab.tsx:278 |
| coluna | Data | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) | SetorDemandaTab.tsx:286 |
| coluna | OP | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) | SetorDemandaTab.tsx:286 |
| coluna | Descrição | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) | SetorDemandaTab.tsx:286 |
| coluna | Status | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) | SetorDemandaTab.tsx:286 |
| coluna | Responsável | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) | SetorDemandaTab.tsx:286 |
| coluna | Aberta há (h) | SetorDemandaTab.tsx:281 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) | SetorDemandaTab.tsx:286 |
| aviso ou selo | <Selo familia="erro" ponto={false}> | SetorDemandaTab.tsx:287 | NÃO (carregando) E NÃO (abaRelat==='lista') E abaRelat==='atrasados' E NÃO (atrasados.length===0) | SetorDemandaTab.tsx:292 |
| coluna | Descrição | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' | SetorDemandaTab.tsx:305 |
| coluna | Status | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' | SetorDemandaTab.tsx:305 |
| coluna | Responsável | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' | SetorDemandaTab.tsx:305 |
| coluna | Abertura | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' | SetorDemandaTab.tsx:305 |
| coluna | Tempo Útil | SetorDemandaTab.tsx:300 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' | SetorDemandaTab.tsx:305 |
| aviso ou selo | <Selo familia={famS(d.status)} ponto={false}> | SetorDemandaTab.tsx:304 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E abaRelat==='por_opl' | SetorDemandaTab.tsx:278 |
| coluna | OP | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' | SetorDemandaTab.tsx:326 |
| coluna | Descrição | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' | SetorDemandaTab.tsx:326 |
| coluna | Status | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' | SetorDemandaTab.tsx:326 |
| coluna | Abertura | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' | SetorDemandaTab.tsx:326 |
| coluna | Tempo Útil | SetorDemandaTab.tsx:321 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' | SetorDemandaTab.tsx:326 |
| aviso ou selo | <Selo familia={famS(d.status)} ponto={false}> | SetorDemandaTab.tsx:326 | NÃO (carregando) E NÃO (abaRelat==='lista') E NÃO (abaRelat==='atrasados') E NÃO (abaRelat==='por_opl') E abaRelat==='por_resp' | SetorDemandaTab.tsx:278 |
| link e endereço | useAbaNoEndereco({ tela: telaEndereco, inicial: () => (telaEndereco && registroDaTelaNoEndereco(enderecoAtual… | SetorDemandaTab.tsx:373 | sempre | SetorDemandaTab.tsx:392 |
| atualização periódica | intervaloVisivel(()=>fetchDemandas(true), 60000) | SetorDemandaTab.tsx:418 | sempre | SetorDemandaTab.tsx:437 |
| atualização periódica | setInterval(()=>setTick(p=>p+1), 1000) | SetorDemandaTab.tsx:421 | sempre | SetorDemandaTab.tsx:440 |
| mensagem | 'Não foi possível buscar a OP: ' + error.message | SetorDemandaTab.tsx:434 | se error | SetorDemandaTab.tsx:453 |
| mensagem | `Não subiu "${file.name}": ${explicarErroDeEnvio(error, file)}` | SetorDemandaTab.tsx:444 | se error \|\| !valorPriv | SetorDemandaTab.tsx:463 |
| chega de fora | pend = window.__acnDeepLink | SetorDemandaTab.tsx:456 | sempre | SetorDemandaTab.tsx:475 |
| chega de fora | window.__acnDeepLink = null | SetorDemandaTab.tsx:458 | sempre | SetorDemandaTab.tsx:477 |
| chega de fora | 'acn:abrir-registro' | SetorDemandaTab.tsx:463 | sempre | SetorDemandaTab.tsx:482 |
| mensagem | 'Não foi possível ler o valor da compra: ' + lido.erro | SetorDemandaTab.tsx:504 | se lido.erro | SetorDemandaTab.tsx:523 |
| mensagem | 'Não foi possível ler o valor já lançado (' + lido.erro + '). Se o campo ficar em branco, o valor atual é man… | SetorDemandaTab.tsx:511 | se lido.erro | SetorDemandaTab.tsx:530 |
| mensagem | 'Informe o responsável!' | SetorDemandaTab.tsx:536 | se !responsavelIniciar.trim() | SetorDemandaTab.tsx:555 |
| mensagem | 'Não foi possível iniciar a demanda: ' + erroIni.message | SetorDemandaTab.tsx:542 | se erroIni | SetorDemandaTab.tsx:561 |
| mensagem | 'A demanda foi iniciada, mas a OS do SAC não foi atualizada: ' + erroSac.message | SetorDemandaTab.tsx:553 | se d.sac_os_id E se erroSac | SetorDemandaTab.tsx:572 |
| mensagem | 'Não foi possível salvar a observação: ' + erroObs.message | SetorDemandaTab.tsx:565 | se erroObs | SetorDemandaTab.tsx:584 |
| mensagem | 'A observação foi salva na demanda, mas não foi para o corpo da OS do SAC: ' + erroSac.message | SetorDemandaTab.tsx:572 | se d.sac_os_id E se erroSac | SetorDemandaTab.tsx:591 |
| pergunta | `Quanto foi produzido de verdade?\n\nPedido: ${d.quantidade \|\| 0} ${d.unidade \|\| 'un'}. ` + `Esta quantid… | SetorDemandaTab.tsx:589 | se d?.item_id | SetorDemandaTab.tsx:608 |
| mensagem | 'Informe uma quantidade maior que zero.' | SetorDemandaTab.tsx:595 | se d?.item_id E se !Number.isFinite(produzida) \|\| produzida <= 0 | SetorDemandaTab.tsx:614 |
| pergunta | 'Confirmar conclusão?' | SetorDemandaTab.tsx:596 | sempre | SetorDemandaTab.tsx:615 |
| mensagem | 'Não foi possível concluir a demanda: ' + erroConc.message | SetorDemandaTab.tsx:609 | se erroConc | SetorDemandaTab.tsx:628 |
| mensagem | `Demanda concluída com ${produzida} ${d.unidade\|\|'un'}. ` + `O estoque sobe quando o Almoxarifado conferir … | SetorDemandaTab.tsx:611 | se produzida != null | SetorDemandaTab.tsx:630 |
| mensagem | 'A demanda foi concluída, mas a OS do SAC não foi atualizada: ' + (erroSac?.message \|\| OS_NAO_MEXIDA) | SetorDemandaTab.tsx:620 | se d.sac_os_id && d.sac_fase === 'execucao' E se erroSac \|\| !osMexida?.length | SetorDemandaTab.tsx:639 |
| mensagem | 'A demanda foi concluída, mas não consegui ler a OP para avisar o PCP: ' + erroOpl.message + '. Avise o PCP p… | SetorDemandaTab.tsx:628 | se d.tipo_solicitacao === 'liberacao_parcial_bom' && d.numero_opl E se erroOpl | SetorDemandaTab.tsx:647 |
| mensagem | `A demanda foi concluída, mas a OP ${opl.opl} não foi marcada como "Serralheria concluída": ${erroMarca.messa… | SetorDemandaTab.tsx:631 | se d.tipo_solicitacao === 'liberacao_parcial_bom' && d.numero_opl E se opl E se erroMarca | SetorDemandaTab.tsx:650 |
| mensagem | 'Informe a previsão de recebimento.' | SetorDemandaTab.tsx:698 | se !compraForm.prazo | SetorDemandaTab.tsx:717 |
| mensagem | 'Informe o centro de custo.' | SetorDemandaTab.tsx:699 | se !compraForm.centro_custo_id | SetorDemandaTab.tsx:718 |
| mensagem | 'Não foi possível concluir a compra: ' + erroCompra.message | SetorDemandaTab.tsx:724 | se erroCompra | SetorDemandaTab.tsx:743 |
| mensagem | 'Não foi possível pausar: ' + error.message | SetorDemandaTab.tsx:755 | se error | SetorDemandaTab.tsx:774 |
| mensagem | 'Não foi possível retomar: ' + error.message | SetorDemandaTab.tsx:765 | se error | SetorDemandaTab.tsx:784 |
| mensagem | 'Informe o valor do orçamento!' | SetorDemandaTab.tsx:771 | se !finalizarOrcForm.valor | SetorDemandaTab.tsx:790 |
| mensagem | 'Não foi possível enviar o orçamento ao SAC: ' + erroOrc.message | SetorDemandaTab.tsx:791 | se erroOrc | SetorDemandaTab.tsx:810 |
| mensagem | 'O orçamento foi enviado ao SAC, mas a demanda do diagnóstico não foi concluída: ' + erroDem.message + '. Não… | SetorDemandaTab.tsx:799 | se erroDem | SetorDemandaTab.tsx:818 |
| aviso ou selo | <Selo familia={SAC_STATUS_FAMILIA[os.status]\|\|'neutro'} ponto={false}> | SetorDemandaTab.tsx:831 | sempre | SetorDemandaTab.tsx:850 |
| aviso ou selo | REPROVADO | SetorDemandaTab.tsx:837 | se os.status==='Reprovado' | SetorDemandaTab.tsx:856 |
| aviso ou selo | APROVADO | SetorDemandaTab.tsx:838 | se ['Aprovado','Em Execução'].includes(os.status) && d.sac_fase==='execucao' | SetorDemandaTab.tsx:857 |
| aviso ou selo | PRONTO | SetorDemandaTab.tsx:839 | se ['Concluído','Entregue'].includes(os.status) | SetorDemandaTab.tsx:858 |
| aviso ou selo | DIAGNÓSTICO | SetorDemandaTab.tsx:840 | se d.sac_fase==='diagnostico' | SetorDemandaTab.tsx:859 |
| botão ou clique | Botao: RETOMAR [onClick={()=>retomar(d)}] | SetorDemandaTab.tsx:847 | d.pausado | SetorDemandaTab.tsx:866 |
| botão ou clique | Botao: PAUSAR [onClick={()=>pausar(d)}] | SetorDemandaTab.tsx:848 | NÃO (d.pausado) | SetorDemandaTab.tsx:867 |
| botão ou clique | Botao: INICIAR DIAGNÓSTICO [onClick={()=>abrirIniciar(d)}] | SetorDemandaTab.tsx:856 | se d.sac_os_id && d.sac_fase === 'diagnostico' E se d.status === 'Pendente' | SetorDemandaTab.tsx:875 |
| botão ou clique | Botao: OBS [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:859 | se d.sac_os_id && d.sac_fase === 'diagnostico' E se d.status === 'Em Andamento' | SetorDemandaTab.tsx:878 |
| botão ou clique | Botao: FINALIZAR ORÇAMENTO [onClick={()=>{setModalFinalizarOrc(d);setFinalizarOrcForm({observac…] | SetorDemandaTab.tsx:860 | se d.sac_os_id && d.sac_fase === 'diagnostico' E se d.status === 'Em Andamento' | SetorDemandaTab.tsx:879 |
| botão ou clique | Botao: VER LOG [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:864 | se d.sac_os_id && d.sac_fase === 'diagnostico' E se d.status === 'Concluido' | SetorDemandaTab.tsx:883 |
| botão ou clique | Botao: INICIAR REPARO [onClick={()=>abrirIniciar(d)}] | SetorDemandaTab.tsx:870 | se d.sac_os_id && d.sac_fase === 'execucao' E se d.status === 'Pendente' && os?.status !== 'Reprovado' | SetorDemandaTab.tsx:889 |
| botão ou clique | Botao: OBS [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:873 | se d.sac_os_id && d.sac_fase === 'execucao' E se d.status === 'Em Andamento' | SetorDemandaTab.tsx:878 |
| botão ou clique | Botao: CONCLUIR REPARO [onClick={()=>concluir(d)}] | SetorDemandaTab.tsx:874 | se d.sac_os_id && d.sac_fase === 'execucao' E se d.status === 'Em Andamento' | SetorDemandaTab.tsx:893 |
| botão ou clique | Botao: VER LOG [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:878 | se d.sac_os_id && d.sac_fase === 'execucao' E se d.status === 'Concluido' | SetorDemandaTab.tsx:883 |
| botão ou clique | Botao: VER LOG [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:881 | se d.sac_os_id && d.sac_fase === 'execucao' E se os?.status === 'Reprovado' | SetorDemandaTab.tsx:883 |
| botão ou clique | Botao: INICIAR [onClick={()=>abrirIniciar(d)}] | SetorDemandaTab.tsx:886 | se d.status === 'Pendente' | SetorDemandaTab.tsx:905 |
| botão ou clique | Botao: OBS [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:889 | se d.status === 'Em Andamento' | SetorDemandaTab.tsx:878 |
| botão ou clique | Botao: CONCLUIR [onClick={()=>{ if (setor === 'Compras') abrirConcluirCompra(d); els…] | SetorDemandaTab.tsx:890 | se d.status === 'Em Andamento' | SetorDemandaTab.tsx:909 |
| botão ou clique | Botao: VER LOG [onClick={()=>abrirObs(d)}] | SetorDemandaTab.tsx:897 | se d.status === 'Concluido' | SetorDemandaTab.tsx:883 |
| aviso ou selo | AJUSTE | SetorDemandaTab.tsx:913 | isAjuste | SetorDemandaTab.tsx:934 |
| aviso ou selo | cotacao COTAÇÃO COMPRA | SetorDemandaTab.tsx:915 | setor === 'Compras' && d.tipo_solicitacao | SetorDemandaTab.tsx:936 |
| aviso ou selo | LIB. PARCIAL BOM | SetorDemandaTab.tsx:920 | setor === 'Serralheria' && d.tipo_solicitacao === 'liberacao_parcial_bom' | SetorDemandaTab.tsx:941 |
| botão ou clique | Botao: RESUMO [onClick={() => abrirResumo(d)}] | SetorDemandaTab.tsx:930 | sempre | SetorDemandaTab.tsx:951 |
| aviso ou selo | <Selo familia={statusFam[d.status]\|\|'neutro'} ponto={false}> | SetorDemandaTab.tsx:934 | sempre | SetorDemandaTab.tsx:955 |
| botão ou clique | Botao: "Imprimir demanda" [onClick={()=>imprimirDemanda(d)}] | SetorDemandaTab.tsx:945 | sempre | SetorDemandaTab.tsx:966 |
| impressão ou planilha | imprimirDemanda | SetorDemandaTab.tsx:945 | sempre | SetorDemandaTab.tsx:966 |
| botão ou clique | Botao: Solicitar serviço de terceiro [onClick={() => setPedindoTerceiro(true)}] | SetorDemandaTab.tsx:962 | setor === 'Serralheria' | SetorDemandaTab.tsx:1032 |
| aba ou filtro | Chips {['Pendente','Em Andamento','Concluido','Todos'].map(s => ({ id: s, rotulo: s }))} | SetorDemandaTab.tsx:966 | sempre | SetorDemandaTab.tsx:1036 |
| aviso ou selo | Não foi possível ler as demandas ( ). Isso não quer dizer que não haja demanda ; a lista abaixo é a da última… | SetorDemandaTab.tsx:977 | erroLeitura | SetorDemandaTab.tsx:1048 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchDemandas()}] | SetorDemandaTab.tsx:977 | erroLeitura | SetorDemandaTab.tsx:1048 |
| coluna | Data | SetorDemandaTab.tsx:987 | NÃO (loading) E NÃO (demandas.length===0) | SetorDemandaTab.tsx:1067 |
| coluna | OP Ref. | SetorDemandaTab.tsx:987 | NÃO (loading) E NÃO (demandas.length===0) | SetorDemandaTab.tsx:1067 |
| coluna | Descrição | SetorDemandaTab.tsx:987 | NÃO (loading) E NÃO (demandas.length===0) | SetorDemandaTab.tsx:1067 |
| coluna | Status | SetorDemandaTab.tsx:987 | NÃO (loading) E NÃO (demandas.length===0) | SetorDemandaTab.tsx:1067 |
| coluna | Responsável | SetorDemandaTab.tsx:988 | NÃO (loading) E NÃO (demandas.length===0) | SetorDemandaTab.tsx:1068 |
| coluna | Timer (h úteis) | SetorDemandaTab.tsx:988 | NÃO (loading) E NÃO (demandas.length===0) | SetorDemandaTab.tsx:1068 |
| coluna | KPI | SetorDemandaTab.tsx:988 | NÃO (loading) E NÃO (demandas.length===0) | SetorDemandaTab.tsx:1068 |
| coluna | Ações | SetorDemandaTab.tsx:988 | NÃO (loading) E NÃO (demandas.length===0) | SetorDemandaTab.tsx:1068 |
| botão ou clique | Botao: Ocultar Mostrar Concluídas ( ) [onClick={()=>setMostrarConcluidas(v=>!v)}] | SetorDemandaTab.tsx:995 | NÃO (loading) E NÃO (demandas.length===0) E agruparPorStatusDemanda && demandasConcluidas.length > 0 | SetorDemandaTab.tsx:1075 |
| aba ou filtro | Abas {[{ id: 'demandas', rotulo: 'Demandas Ativas' }, { id: 'relatorios', rotulo: 'Relatórios' }]} | SetorDemandaTab.tsx:1024 | !layoutUnico | SetorDemandaTab.tsx:1104 |
| janela ou peça | SolicitarServicoDeTerceiro: [onClose={() => setPedindoTerceiro(false)}] | SetorDemandaTab.tsx:1058 | pedindoTerceiro | SetorDemandaTab.tsx:1136 |
| janela | "modal-overlay" | SetorDemandaTab.tsx:1064 | modalIniciar | SetorDemandaTab.tsx:1148 |
| campo | ColaboradorSelect "Selecione o responsável" | SetorDemandaTab.tsx:1085 | modalIniciar | SetorDemandaTab.tsx:1154 |
| botão ou clique | Botao: INICIAR [onClick={confirmarIniciar}] | SetorDemandaTab.tsx:1093 | modalIniciar | SetorDemandaTab.tsx:875 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalIniciar(null)}] | SetorDemandaTab.tsx:1094 | modalIniciar | SetorDemandaTab.tsx:1144 |
| janela | "modal-overlay" | SetorDemandaTab.tsx:1102 | modalObs | SetorDemandaTab.tsx:1148 |
| campo | textarea "set-obs" | SetorDemandaTab.tsx:1121 | modalObs E modalObs.status !== 'Concluido' | SetorDemandaTab.tsx:1172 |
| botão ou clique | Botao: SALVAR OBS. [onClick={addObservacao}] | SetorDemandaTab.tsx:1127 | modalObs E modalObs.status !== 'Concluido' | SetorDemandaTab.tsx:1167 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalObs(null)}] | SetorDemandaTab.tsx:1128 | modalObs | SetorDemandaTab.tsx:1167 |
| botão ou clique | div: Resumo — Demanda Status Tipo cotacao Cotação compra Compra Setor → OP Quantidade `${m.quantidade} ${m.un… | SetorDemandaTab.tsx:1136 | modalVer | SetorDemandaTab.tsx:1183 |
| link | arquivo | SetorDemandaTab.tsx:1181 | modalVer E Array.isArray(modalVer.anexos) && modalVer.anexos.length > 0 | SetorDemandaPecas.tsx:51 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalVer(null)}] | SetorDemandaTab.tsx:1198 | modalVer | SetorDemandaTab.tsx:163 |
| botão ou clique | div: Concluir Compra ... Não foi possível ler os centros de custo ( ). Sem eles não dá para concluir a compra… | SetorDemandaTab.tsx:1206 | modalConcluirCompra | SetorDemandaTab.tsx:1192 |
| aviso ou selo | Não foi possível ler os centros de custo ( ). Sem eles não dá para concluir a compra; feche e abra de novo. | SetorDemandaTab.tsx:1216 | modalConcluirCompra E erroCentros | SetorDemandaTab.tsx:1199 |
| campo | CampoMoeda "Ex: 1500,00" | SetorDemandaTab.tsx:1222 | modalConcluirCompra E canVerValorCompra | SetorDemandaTab.tsx:1205 |
| campo | input "cc-prazo" | SetorDemandaTab.tsx:1231 | modalConcluirCompra | SetorDemandaTab.tsx:1214 |
| campo | select "cc-centro" | SetorDemandaTab.tsx:1238 | modalConcluirCompra | SetorDemandaTab.tsx:1221 |
| campo | input "Buscar por número da OP..." | SetorDemandaTab.tsx:1251 | modalConcluirCompra | SetorDemandaTab.tsx:1234 |
| botão ou clique | div: — — [onClick={()=>{setCompraForm(f=>({...f,numero_opl:o.opl}));setOpBusc…] | SetorDemandaTab.tsx:1257 | modalConcluirCompra E opResultadosCompra.length > 0 | SetorDemandaTab.tsx:1240 |
| link | (sem texto) | SetorDemandaTab.tsx:1271 | modalConcluirCompra E modalConcluirCompra.tipo_solicitacao === 'cotacao' | SetorDemandaTab.tsx:1254 |
| campo | input {'Descrição de "' + a.nome + '" (opcional) — o que é este arquivo?'} | SetorDemandaTab.tsx:1278 | modalConcluirCompra E modalConcluirCompra.tipo_solicitacao === 'cotacao' | SetorDemandaTab.tsx:1261 |
| campo | input "anexo-cotacao-input" | SetorDemandaTab.tsx:1281 | modalConcluirCompra E modalConcluirCompra.tipo_solicitacao === 'cotacao' | SetorDemandaTab.tsx:1264 |
| botão ou clique | Botao: Enviando... Anexar Arquivo [onClick={()=>document.getElementById('anexo-cotacao-input')?.click(…] | SetorDemandaTab.tsx:1283 | modalConcluirCompra E modalConcluirCompra.tipo_solicitacao === 'cotacao' E disabled={enviandoAnexo} | SetorDemandaTab.tsx:1266 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalConcluirCompra(null)}] | SetorDemandaTab.tsx:1294 | modalConcluirCompra | SetorDemandaTab.tsx:1193 |
| botão ou clique | Botao: Confirmar Conclusão [onClick={confirmarConcluirCompra}] | SetorDemandaTab.tsx:1295 | modalConcluirCompra | SetorDemandaTab.tsx:1193 |
| janela | "modal-overlay" | SetorDemandaTab.tsx:1303 | modalFinalizarOrc | SetorDemandaTab.tsx:1148 |
| aviso ou selo | Este orçamento será enviado ao SAC para aprovação do cliente. O KPI de elaboração será calculado agora. | SetorDemandaTab.tsx:1309 | modalFinalizarOrc | SetorDemandaTab.tsx:1284 |
| campo | textarea "Descreva o diagnóstico, componentes a substituir, procedimentos..." | SetorDemandaTab.tsx:1314 | modalFinalizarOrc | SetorDemandaTab.tsx:1289 |
| campo | CampoMoeda "Ex: 1.500,00" | SetorDemandaTab.tsx:1320 | modalFinalizarOrc | SetorDemandaTab.tsx:1295 |
| campo | input "Ex: À vista ou 50%+50%" | SetorDemandaTab.tsx:1325 | modalFinalizarOrc | SetorDemandaTab.tsx:1300 |
| botão ou clique | Botao: FINALIZAR E ENVIAR AO SAC [onClick={finalizarOrcamento}] | SetorDemandaTab.tsx:1330 | modalFinalizarOrc | SetorDemandaTab.tsx:879 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalFinalizarOrc(null)}] | SetorDemandaTab.tsx:1331 | modalFinalizarOrc | SetorDemandaTab.tsx:1282 |

## O que mudou de lugar ou de nome (nada saiu)

| Antes | Agora |
|---|---|
| Tabela de demandas | Lista com a demanda ao lado (de partida) e a Tabela no botão; a escolha vai ao endereço (`?ver=tabela`; no Telecom, `?demandas=tabela`) e fica lembrada neste navegador |
| INICIAR, OBS, CONCLUIR, PAUSAR, RETOMAR, VER LOG, RESUMO | Iniciar, Observação, Concluir, Pausar, Retomar, Ver o histórico, Resumo (no Compras seguem como eram) |
| Resumo e Imprimir na linha | na Tabela, iguais; na Lista, no menu ⋯, e o conteúdo do Resumo já aparece no detalhe |
| Número da OP como texto | abre a OP por cima da tela, menos quando o campo guarda uma OS |
| Janelas sem X | com X, que faz o mesmo que Cancelar ou Fechar |
| Observação: campo embaixo do histórico | campo em cima |
| Busca | nova, na Lista e na Tabela |

## Consultas, gravações e permissões

Nenhuma mudou: a revisão independente comparou linha a linha todas as funções que leem e gravam. Uma correção de comportamento: a busca, o filtro e as janelas não passam mais de um setor para outro ao trocar de tela.

A trava acusa só `ehNumeroDeOp` (novo): diz se o campo guarda uma OP ou uma OS, para o link abrir só o que é OP. Não é consulta, gravação nem permissão.
