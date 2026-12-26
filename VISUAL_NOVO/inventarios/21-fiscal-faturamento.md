# Inventário: etapa 21, Fiscal (primeira fatia: Faturamento)

**Só desta fatia:** `FiscalTab.tsx`, `CorrigirDataDaNotaModal.tsx`.
**Compartilhados que ela usa:** `FaturamentoAntecipado.tsx` (a regra de liberar está no Comercial), `FiscalNotaPdfTela.tsx` (`NumeroComPdf` também no "Onde está agora" da OP), `CampoDataDaNota.tsx`, `FiscalProntidaoTela.tsx` (também na liberação ao Fiscal e no Dossiê).
**Telas em que aparecem:** `#/fiscal` (Faturamento). As outras seis abas ficam para as próximas fatias.

Feito sobre `origin/main` f6840856. Testes de antes: telas do Fiscal 151, PDF da nota (parava no passo 5, sem dar a conta, por um seletor que clicava em "Baixar"), frete cobrado 10, seriais 23, liberar ao Fiscal 38.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| quatro quadros um embaixo do outro | Lista em quatro grupos com o registro ao lado, ou Tabela com os mesmos quadros e colunas |
| os números do alto | no meio da tela antes de escolher um registro, e no alto da Tabela |
| lote com seta de abrir na tabela | igual na Tabela; na Lista, o lote é uma linha e as unidades ficam ao lado |
| busca só nas OPs que esperam nota | vale também para faturadas e OS |
| Faturamento antecipado no alto | visão Antecipado (com a contagem) na Lista; no alto na Tabela |
| histórico de movimentações embaixo | visão Movimentações na Lista; embaixo na Tabela |
| Ver detalhes, Equipe e Devolver no menu ⋯ | botões ao lado na Lista; menu ⋯ na Tabela e em cada unidade do lote |
| janelas sem X | ganharam o X, que faz o mesmo que Cancelar |

**O que o rascunho não pega:** Enter nos campos da nota fatura; a nota digitada fica guardada por registro ao trocar de OP, de visão e na atualização de 30 s; sem as unidades do lote lidas o lote não se fatura; a etiqueta "Lote" da OP avulsa nunca aparecia (toda OP com /NN já é lote).

**Consultas e gravações que a trava aponta:** nenhuma nova. A leitura do antecipado passou a olhar o erro: recusada, mantém a lista e avisa (antes ela sumia). `podeVerValores` e `podeCorrigirDataDaNota` aparecem uma vez a mais porque os botões da faturada estão na Lista e na Tabela, com a mesma condição; `ehLote` saiu por estar sem uso (`ehDeLote` faz a mesma conta); `temNota` é só o aviso "Nota digitada, falta faturar".

## src/FiscalTab.tsx (158)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível faturar: o PDF da nota é obrigatório e só quem tem "Ver valores" o anexa. Peça ao Admin.' | FiscalTab.tsx:89 | se !podeVerValores(currentUser) | FiscalTab.tsx:106 |
| mensagem | falta | FiscalTab.tsx:91 | se falta | FiscalTab.tsx:108 |
| atualização periódica | intervaloVisivel(()=>fetchAll(true),30000) | FiscalTab.tsx:122 | sempre | FiscalTab.tsx:153 |
| mensagem | `A NF-e foi gravada na OP, mas não consegui ler as remessas para gravar a nota nelas: ${erro}` | FiscalTab.tsx:176 | se erro | FiscalTab.tsx:207 |
| mensagem | `A NF-e foi gravada na OP, mas não nas remessas dela: ${error.message}` | FiscalTab.tsx:180 | se error | FiscalTab.tsx:211 |
| mensagem | dataNota.erro | FiscalTab.tsx:187 | se dataNota.erro | FiscalTab.tsx:218 |
| mensagem | `${oQueFoiFeito}, mas o histórico da OP ${linha.numero_opl} não foi gravado (${explicarErroDoBanco(error)}).` | FiscalTab.tsx:198 | se error | FiscalTab.tsx:229 |
| mensagem | `${anexo.erro}\n\nNenhuma OP foi faturada; as notas digitadas continuam na tela.` | FiscalTab.tsx:205 | se anexo.erro | FiscalTab.tsx:235 |
| mensagem | `Atenção: ${jaFaturadasPorOutro.join(', ')} já ${jaFaturadasPorOutro.length>1?'foram faturadas':'foi faturada… | FiscalTab.tsx:253 | se jaFaturadasPorOutro.length > 0 | FiscalTab.tsx:284 |
| mensagem | `Não foi possível faturar ${comErro.map(e => e.opl).join(', ')} (${[...new Set(comErro.map(e => e.motivo))].j… | FiscalTab.tsx:256 | se comErro.length > 0 | FiscalTab.tsx:287 |
| mensagem | AVISO_SEM_NOTA | FiscalTab.tsx:266 | se !nf && !nfServ | FiscalTab.tsx:298 |
| pergunta | `Faturar ${itens.length} OP(s) com ${descricaoNotas(nf, nfServ).replace(' · ', ' e ')}?${conf.aviso}` | FiscalTab.tsx:272 | sempre | FiscalTab.tsx:303 |
| mensagem | 'Não foi possível faturar o lote agora: a lista das unidades dos lotes ainda não foi lida. Atualize a lista e… | FiscalTab.tsx:296 | se unidadesDoLote === null | FiscalTab.tsx:327 |
| mensagem | AVISO_SEM_NOTA | FiscalTab.tsx:302 | se !nf && !nfServ | FiscalTab.tsx:334 |
| mensagem | 'Marque ao menos uma unidade do lote para faturar.' | FiscalTab.tsx:303 | se marcadas.length === 0 | FiscalTab.tsx:334 |
| pergunta | pergunta | FiscalTab.tsx:316 | sempre | FiscalTab.tsx:347 |
| mensagem | 'Informe a NF-e de cada remessa — ou desligue "uma NF-e para cada remessa" para usar uma nota só.' | FiscalTab.tsx:338 | se porRemessa && numerosRemessa.some(n => !n) | FiscalTab.tsx:369 |
| mensagem | AVISO_SEM_NOTA | FiscalTab.tsx:341 | se !nf && !nfServ | FiscalTab.tsx:374 |
| pergunta | `Confirmar o faturamento da OP ${opl.opl} com ${descricaoNotas(nf, nfServ).replace(' · ', ' e ')}${detalheRem… | FiscalTab.tsx:350 | sempre | FiscalTab.tsx:381 |
| mensagem | `${anexo.erro}\n\nA OP ${opl.opl} não foi faturada; a nota digitada continua na tela.` | FiscalTab.tsx:355 | se anexo.erro | FiscalTab.tsx:386 |
| mensagem | `Não foi possível faturar a OP ${opl.opl} (${explicarErroDoBanco(erroUpd)}). Nada foi alterado; a nota digita… | FiscalTab.tsx:374 | se erroUpd | FiscalTab.tsx:405 |
| mensagem | `Esta OP já foi faturada por outra sessão enquanto você digitava. Atualizando a lista.` | FiscalTab.tsx:379 | se !upd \|\| upd.length === 0 | FiscalTab.tsx:410 |
| mensagem | `A OP foi faturada, mas a NF-e não ficou gravada nas remessas (${erros.join('; ')}).` | FiscalTab.tsx:403 | se rems.length E se erros.length | FiscalTab.tsx:434 |
| mensagem | AVISO_SEM_NOTA | FiscalTab.tsx:419 | se !nf && !nfServ | FiscalTab.tsx:453 |
| pergunta | `Confirmar o faturamento da OS ${os.numero_os \|\| ''} com ${descricaoNotas(nf, nfServ).replace(' · ', ' e ')… | FiscalTab.tsx:422 | sempre | FiscalTab.tsx:453 |
| mensagem | `Não foi possível faturar a OS ${os.numero_os \|\| ''} (${explicarErroDoBanco(erroFatura)}). Nada foi alterad… | FiscalTab.tsx:442 | se erroFatura | FiscalTab.tsx:473 |
| mensagem | `A OS ${os.numero_os \|\| ''} já não está aguardando a nota (outra pessoa pode ter faturado). A lista foi atu… | FiscalTab.tsx:443 | se !gravada?.length | FiscalTab.tsx:523 |
| mensagem | erroDaTela | FiscalTab.tsx:459 | se erroDaTela | FiscalTab.tsx:493 |
| mensagem | /^Não foi possível/.test(r.erro) ? r.erro : `Não foi possível devolver a OP ${opl.opl} ao Comercial (${r.erro… | FiscalTab.tsx:465 | se r.erro | FiscalTab.tsx:496 |
| mensagem | r.avisos.join('\n') | FiscalTab.tsx:470 | se r.avisos.length | FiscalTab.tsx:501 |
| mensagem | 'Informe o nome de quem recebeu!' | FiscalTab.tsx:477 | se !nomeRecebeu.trim() | FiscalTab.tsx:508 |
| mensagem | 'Erro ao confirmar entrega: ' + explicarErroDoBanco(error) + '. Nada foi alterado.' | FiscalTab.tsx:485 | se error | FiscalTab.tsx:516 |
| mensagem | `A entrega da OP ${opl.opl} já foi confirmada (outra pessoa pode ter confirmado). A lista foi atualizada.` | FiscalTab.tsx:488 | se !entregue?.length | FiscalTab.tsx:530 |
| botão ou clique | Botao: {aberto ? 'Esconder as unidades' : 'Ver as unidades'} [onClick={() => setLotesAbertos(p => ({ ...p, [b… | FiscalTab.tsx:570 | sempre | FiscalTab.tsx:783 |
| aviso ou selo | Lote · unidades | FiscalTab.tsx:575 | sempre | FiscalTab.tsx:755 |
| aviso ou selo | <SeloFluxosDoLote unidades={todas ? ativas : chegaram} /> | FiscalTab.tsx:577 | sempre | FiscalTab.tsx:756 |
| aviso ou selo | `${r.faltam} de ${r.total} com dado fiscal faltando` Dados fiscais completos | FiscalTab.tsx:584 | r.total > 0 | FiscalTab.tsx:739 |
| aviso ou selo | Faltam chegar ao Fiscal | FiscalTab.tsx:587 | faltam.length > 0 | FiscalTab.tsx:742 |
| aviso ou selo | Lote já faturado em parte | FiscalTab.tsx:595 | jaFaturadas.length > 0 | FiscalTab.tsx:747 |
| campo | input "NF-e (material)" | FiscalTab.tsx:604 | sempre | FiscalTab.tsx:618 |
| campo | CampoPdfDaNota | FiscalTab.tsx:608 | desativado={faturando} | FiscalTab.tsx:622 |
| campo | input "NFS-e (serviço)" | FiscalTab.tsx:611 | sempre | FiscalTab.tsx:627 |
| campo | CampoPdfDaNota | FiscalTab.tsx:615 | desativado={faturando} | FiscalTab.tsx:631 |
| campo | CampoDataDaNota | FiscalTab.tsx:618 | sempre | FiscalTab.tsx:635 |
| botão ou clique | Botao: ... `Faturar ${marcadas.length} de ${totalVenda \|\| chegaram.length}` `Faturar lote inteiro (${marcad… | FiscalTab.tsx:623 | disabled={faturando \|\| marcadas.length === 0} | FiscalTab.tsx:759 |
| campo | input | FiscalTab.tsx:638 | aberto | FiscalTab.tsx:770 |
| aviso ou selo | Equipe não apontada | FiscalTab.tsx:645 | aberto E situacaoEquipe && faltaApontar(o, situacaoEquipe[o.id]).algum | FiscalTab.tsx:579 |
| botão ou clique | SeloDaProntidao: [onClick={() => setVerProntidao(o)}] | FiscalTab.tsx:651 | aberto E prontidao.mapa.get(o.id) | FiscalTab.tsx:586 |
| aviso ou selo | <SeloDoTipoDeNota op={o} catalogo={prontidao.catalogo} /> | FiscalTab.tsx:652 | aberto E prontidao.mapa.get(o.id) | FiscalTab.tsx:587 |
| aviso ou selo | NFS-e pela | FiscalTab.tsx:655 | aberto E codigoDaEmpresa(o.faturamento_empresa_servico) && !mesmaEmpresa(o.faturamento_empresa_servico, o.faturamento_empresa) | FiscalTab.tsx:590 |
| aviso ou selo | Sem serial | FiscalTab.tsx:669 | aberto E NÃO (o.seriais_equipamentos) | FiscalTab.tsx:604 |
| menu | "Mais ações da OP" | FiscalTab.tsx:675 | aberto | FiscalTab.tsx:608 |
| item de menu | 'Ver detalhes' | FiscalTab.tsx:676 | aberto | FiscalTab.tsx:609 |
| item de menu | 'Equipe (quem trabalhou)' | FiscalTab.tsx:677 | aberto E oculto=!podeEditarEquipeDaOp(currentUser) | FiscalTab.tsx:610 |
| item de menu | 'Devolver ao Comercial' | FiscalTab.tsx:678 | aberto | FiscalTab.tsx:611 |
| aviso ou selo | Não foi possível ler as OPs as OS do SAC as unidades dos lotes , agora; o que está na tela pode estar desatua… | FiscalTab.tsx:699 | (falhas.ops \|\| falhas.os \|\| falhas.lotes \|\| falhaEquipe) | FiscalTab.tsx:984 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | FiscalTab.tsx:699 | (falhas.ops \|\| falhas.os \|\| falhas.lotes \|\| falhaEquipe) | FiscalTab.tsx:984 |
| aviso ou selo | Não foi possível conferir os dados fiscais das OPs agora ( ); o selo "Pronta para a nota" fica de fora até a … | FiscalTab.tsx:705 | prontidao.erro | FiscalTab.tsx:991 |
| botão ou clique | Botao: Tentar de novo [onClick={prontidao.recarregar}] | FiscalTab.tsx:705 | prontidao.erro | FiscalTab.tsx:991 |
| botão ou clique | Botao: Anexar PDF de nota emitida [onClick={() => setAnexandoPdf({})}] | FiscalTab.tsx:730 | podeVerValores(currentUser) | FiscalTab.tsx:965 |
| botão ou clique | Botao: Corrigir a data de uma nota emitida [onClick={() => setCorrigindoData({})}] | FiscalTab.tsx:731 | podeCorrigirDataDaNota(currentUser) | FiscalTab.tsx:967 |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FiscalTab.tsx:738 | sempre | FiscalTab.tsx:1022 |
| campo | BuscaOplInput | FiscalTab.tsx:740 | sempre | FiscalTab.tsx:970 |
| coluna | (sem texto) | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1029 |
| coluna | OP | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1029 |
| coluna | Veículo | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1029 |
| coluna | Qtd | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1029 |
| coluna | Tipo de projeto | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1029 |
| coluna | Cliente | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1029 |
| coluna | Lib. comercial | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1029 |
| coluna | Seriais | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:840 |
| coluna | NF-e (material) | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1030 |
| coluna | NFS-e (serviço) | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1030 |
| coluna | Data da nota | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1030 |
| coluna | Ação | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1030 |
| campo | input | FiscalTab.tsx:757 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1037 |
| aviso ou selo | Lote | FiscalTab.tsx:761 | NÃO (loading) E NÃO (aguardando.length === 0) E ehLote(o) | FiscalTab.tsx:755 |
| aviso ou selo | Equipe não apontada | FiscalTab.tsx:764 | NÃO (loading) E NÃO (aguardando.length === 0) E situacaoEquipe && faltaApontar(o, situacaoEquipe[o.id]).algum | FiscalTab.tsx:579 |
| botão ou clique | SeloDaProntidao: [onClick={() => setVerProntidao(o)}] | FiscalTab.tsx:770 | NÃO (loading) E NÃO (aguardando.length === 0) E prontidao.mapa.get(o.id) | FiscalTab.tsx:586 |
| aviso ou selo | <SeloDoTipoDeNota op={o} catalogo={prontidao.catalogo} /> | FiscalTab.tsx:771 | NÃO (loading) E NÃO (aguardando.length === 0) E prontidao.mapa.get(o.id) | FiscalTab.tsx:587 |
| aviso ou selo | NFS-e pela | FiscalTab.tsx:774 | NÃO (loading) E NÃO (aguardando.length === 0) E codigoDaEmpresa(o.faturamento_empresa_servico) && !mesmaEmpresa(o.faturamento_empresa_servico, o.faturamento_empresa) | FiscalTab.tsx:590 |
| aviso ou selo | Sem serial | FiscalTab.tsx:790 | NÃO (loading) E NÃO (aguardando.length === 0) E NÃO (o.seriais_equipamentos) | FiscalTab.tsx:604 |
| campo | input "NF-e (material)" | FiscalTab.tsx:794 | NÃO (loading) E NÃO (aguardando.length === 0) E disabled={porRem} | FiscalTab.tsx:618 |
| campo | CampoPdfDaNota | FiscalTab.tsx:801 | NÃO (loading) E NÃO (aguardando.length === 0) E !porRem E desativado={faturandoId === o.id} | FiscalTab.tsx:622 |
| campo | input "NFS-e (serviço)" | FiscalTab.tsx:804 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:627 |
| campo | CampoPdfDaNota | FiscalTab.tsx:810 | NÃO (loading) E NÃO (aguardando.length === 0) E desativado={faturandoId === o.id} | FiscalTab.tsx:631 |
| campo | CampoDataDaNota | FiscalTab.tsx:813 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:635 |
| botão ou clique | Botao: ... Faturado [onClick={()=>faturar(o)}] | FiscalTab.tsx:817 | NÃO (loading) E NÃO (aguardando.length === 0) E disabled={faturandoId===o.id} | FiscalTab.tsx:1050 |
| menu | "Mais ações da OP" | FiscalTab.tsx:820 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1085 |
| item de menu | 'Ver detalhes' | FiscalTab.tsx:821 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:1086 |
| item de menu | 'Equipe (quem trabalhou)' | FiscalTab.tsx:822 | NÃO (loading) E NÃO (aguardando.length === 0) E oculto=!podeEditarEquipeDaOp(currentUser) | FiscalTab.tsx:610 |
| item de menu | 'Devolver ao Comercial' | FiscalTab.tsx:823 | NÃO (loading) E NÃO (aguardando.length === 0) | FiscalTab.tsx:611 |
| campo | input | FiscalTab.tsx:836 | NÃO (loading) E NÃO (aguardando.length === 0) E rems.length >= 2 | FiscalTab.tsx:657 |
| campo | input "NF-e da remessa" | FiscalTab.tsx:843 | NÃO (loading) E NÃO (aguardando.length === 0) E rems.length >= 2 E porRem | FiscalTab.tsx:666 |
| campo | CampoPdfDaNota | FiscalTab.tsx:847 | NÃO (loading) E NÃO (aguardando.length === 0) E rems.length >= 2 E porRem | FiscalTab.tsx:666 |
| aviso ou selo | <Selo familia="ok" ponto={false}> | FiscalTab.tsx:868 | faturados.length > 0 | FiscalTab.tsx:1066 |
| coluna | OP | FiscalTab.tsx:873 | faturados.length > 0 | FiscalTab.tsx:1029 |
| coluna | Veículo | FiscalTab.tsx:873 | faturados.length > 0 | FiscalTab.tsx:1029 |
| coluna | Cliente | FiscalTab.tsx:873 | faturados.length > 0 | FiscalTab.tsx:1029 |
| coluna | Notas | FiscalTab.tsx:873 | faturados.length > 0 | FiscalTab.tsx:1070 |
| coluna | Data de emissão | FiscalTab.tsx:873 | faturados.length > 0 | FiscalTab.tsx:1070 |
| coluna | Resp. fiscal | FiscalTab.tsx:873 | faturados.length > 0 | FiscalTab.tsx:1070 |
| coluna | Ação | FiscalTab.tsx:873 | faturados.length > 0 | FiscalTab.tsx:1030 |
| aviso ou selo | NF-e # | FiscalTab.tsx:884 | faturados.length > 0 E o.numero_nf | FiscalTab.tsx:694 |
| aviso ou selo | NFS-e # | FiscalTab.tsx:886 | faturados.length > 0 E o.numero_nf_servico | FiscalTab.tsx:695 |
| botão ou clique | Botao: Confirmar entrega [onClick={()=>{setModalEntregue(o);setNomeRecebeu('');}}] | FiscalTab.tsx:901 | faturados.length > 0 | FiscalTab.tsx:1084 |
| menu | "Mais ações da OP" | FiscalTab.tsx:902 | faturados.length > 0 | FiscalTab.tsx:1085 |
| item de menu | 'Ver detalhes' | FiscalTab.tsx:903 | faturados.length > 0 | FiscalTab.tsx:1086 |
| item de menu | 'Corrigir a data da nota' | FiscalTab.tsx:904 | faturados.length > 0 E oculto=!podeCorrigirDataDaNota(currentUser) | FiscalTab.tsx:1087 |
| item de menu | 'Anexar PDF da nota' | FiscalTab.tsx:905 | faturados.length > 0 E oculto=!podeVerValores(currentUser) | FiscalTab.tsx:1088 |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FiscalTab.tsx:921 | osAguardando.length > 0 | FiscalTab.tsx:1102 |
| coluna | Nº OS | FiscalTab.tsx:925 | osAguardando.length > 0 | FiscalTab.tsx:1105 |
| coluna | Cliente | FiscalTab.tsx:925 | osAguardando.length > 0 | FiscalTab.tsx:1070 |
| coluna | Veículo / equipamento | FiscalTab.tsx:925 | osAguardando.length > 0 | FiscalTab.tsx:1105 |
| coluna | Faturar para | FiscalTab.tsx:925 | osAguardando.length > 0 | FiscalTab.tsx:1105 |
| coluna | Valor | FiscalTab.tsx:925 | osAguardando.length > 0 | FiscalTab.tsx:1105 |
| coluna | NF-e (material) | FiscalTab.tsx:925 | osAguardando.length > 0 | FiscalTab.tsx:1030 |
| coluna | NFS-e (serviço) | FiscalTab.tsx:925 | osAguardando.length > 0 | FiscalTab.tsx:1030 |
| coluna | Data da nota | FiscalTab.tsx:925 | osAguardando.length > 0 | FiscalTab.tsx:1030 |
| coluna | Ação | FiscalTab.tsx:925 | osAguardando.length > 0 | FiscalTab.tsx:1070 |
| aviso ou selo | sem modelo sem equipamento | FiscalTab.tsx:934 | osAguardando.length > 0 E semDado(e.titulo) | FiscalTab.tsx:700 |
| aviso ou selo | sem chassi | FiscalTab.tsx:935 | osAguardando.length > 0 E semDado(e.detalhe) E o.is_manutencao_veicular | FiscalTab.tsx:701 |
| aviso ou selo | sem CPF/CNPJ | FiscalTab.tsx:941 | osAguardando.length > 0 E semDado(o.cnpj_faturamento \|\| o.cpf_cnpj) | FiscalTab.tsx:707 |
| campo | input "NF-e (material)" | FiscalTab.tsx:946 | osAguardando.length > 0 | FiscalTab.tsx:618 |
| campo | input "NFS-e (serviço)" | FiscalTab.tsx:952 | osAguardando.length > 0 | FiscalTab.tsx:627 |
| campo | CampoDataDaNota | FiscalTab.tsx:958 | osAguardando.length > 0 | FiscalTab.tsx:635 |
| botão ou clique | Botao: ... Faturado [onClick={()=>faturarOS(o)}] | FiscalTab.tsx:962 | osAguardando.length > 0 E disabled={faturandoId===o.id} | FiscalTab.tsx:1118 |
| aviso ou selo | <Selo familia="ok" ponto={false}> | FiscalTab.tsx:977 | osFaturadas.length > 0 | FiscalTab.tsx:1129 |
| coluna | Nº OS | FiscalTab.tsx:981 | osFaturadas.length > 0 | FiscalTab.tsx:1105 |
| coluna | Cliente | FiscalTab.tsx:981 | osFaturadas.length > 0 | FiscalTab.tsx:1105 |
| coluna | Notas | FiscalTab.tsx:981 | osFaturadas.length > 0 | FiscalTab.tsx:1132 |
| coluna | Data de emissão | FiscalTab.tsx:981 | osFaturadas.length > 0 | FiscalTab.tsx:1132 |
| coluna | Resp. fiscal | FiscalTab.tsx:981 | osFaturadas.length > 0 | FiscalTab.tsx:1132 |
| aviso ou selo | NF-e # | FiscalTab.tsx:988 | osFaturadas.length > 0 E o.numero_nf | FiscalTab.tsx:694 |
| aviso ou selo | NFS-e # | FiscalTab.tsx:990 | osFaturadas.length > 0 E o.numero_nf_servico | FiscalTab.tsx:695 |
| campo | input "NF-e (material)" | FiscalTab.tsx:1010 | selecionados.size > 0 | FiscalTab.tsx:1158 |
| campo | CampoPdfDaNota | FiscalTab.tsx:1013 | selecionados.size > 0 E desativado={faturandoLote} | FiscalTab.tsx:1161 |
| campo | input "NFS-e (serviço)" | FiscalTab.tsx:1014 | selecionados.size > 0 | FiscalTab.tsx:1162 |
| campo | CampoPdfDaNota | FiscalTab.tsx:1018 | selecionados.size > 0 E desativado={faturandoLote} | FiscalTab.tsx:1166 |
| campo | CampoDataDaNota | FiscalTab.tsx:1019 | selecionados.size > 0 | FiscalTab.tsx:1167 |
| botão ou clique | Botao: Faturando... `Faturar ${selecionados.size} selecionada${selecionados.size!==1?'s':''}` [onClick={fatur… | FiscalTab.tsx:1020 | selecionados.size > 0 E disabled={faturandoLote} | FiscalTab.tsx:1169 |
| botão ou clique | Botao: Limpar seleção [onClick={()=>setSelecionados(new Set())}] | FiscalTab.tsx:1023 | selecionados.size > 0 | FiscalTab.tsx:1171 |
| janela ou peça | Janela: [onClose={() => setVerProntidao(null)}] | FiscalTab.tsx:1028 | verProntidao | FiscalTab.tsx:1176 |
| botão ou clique | Botao: Fechar [onClick={() => setVerProntidao(null)}] | FiscalTab.tsx:1029 | verProntidao | FiscalTab.tsx:1177 |
| janela ou peça | OplDetalheModal: [onClose={()=>setModalVer(null)}] | FiscalTab.tsx:1033 | modalVer | FiscalTab.tsx:1181 |
| janela ou peça | CorrigirDataDaNotaModal: [onClose={() => setCorrigindoData(null)}] | FiscalTab.tsx:1034 | corrigindoData | FiscalTab.tsx:1182 |
| janela ou peça | ModalAnexarPdfDaNota: [onClose={() => setAnexandoPdf(null)}] | FiscalTab.tsx:1035 | anexandoPdf | FiscalTab.tsx:1183 |
| botão ou clique | div: Devolver ao Comercial — Categoria * Escolha… Inconsistência encontrada * Cancelar Devolvendo... Confirma… | FiscalTab.tsx:1043 | modalDevolver | FiscalTab.tsx:1190 |
| campo | select "fis-dev-categoria" | FiscalTab.tsx:1047 | modalDevolver | FiscalTab.tsx:1197 |
| campo | textarea "Descreva o que precisa ser corrigido pelo Comercial..." | FiscalTab.tsx:1052 | modalDevolver | FiscalTab.tsx:1205 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalDevolver(null)}] | FiscalTab.tsx:1056 | modalDevolver | FiscalTab.tsx:1192 |
| botão ou clique | Botao: Devolvendo... Confirmar devolução [onClick={devolverComercial}] | FiscalTab.tsx:1057 | modalDevolver E disabled={gravandoModal} | FiscalTab.tsx:1191 |
| botão ou clique | div: Confirmar entrega — NF-e: # · NFS-e: # Nome completo de quem recebeu o equipamento Cancelar Gravando... … | FiscalTab.tsx:1065 | modalEntregue | FiscalTab.tsx:1213 |
| campo | input "Nome do receptor" | FiscalTab.tsx:1075 | modalEntregue | FiscalTab.tsx:1227 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalEntregue(null)}] | FiscalTab.tsx:1078 | modalEntregue | FiscalTab.tsx:1215 |
| botão ou clique | Botao: Gravando... Confirmar entrega [onClick={confirmarEntrega}] | FiscalTab.tsx:1079 | modalEntregue E disabled={gravandoModal} | FiscalTab.tsx:1214 |
| link e endereço | useAbaNoEndereco({ tela: 'fiscal' }) | FiscalTab.tsx:1091 | sempre | FiscalTab.tsx:1239 |
| aba ou filtro | Abas {[ { id: 'faturamento', rotulo: 'Faturamento', titulo: 'As OPs e OS que esperam a nota, a emissão e a en… | FiscalTab.tsx:1094 | sempre | FiscalTab.tsx:1243 |

## src/FaturamentoAntecipado.tsx (28)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(carregar, 30000) | FaturamentoAntecipado.tsx:79 | sempre | FaturamentoAntecipado.tsx:85 |
| mensagem | 'Informe o número da NF-e (material) e/ou da NFS-e (serviço).' | FaturamentoAntecipado.tsx:87 | se !nfe && !nfs | FaturamentoAntecipado.tsx:93 |
| mensagem | 'Marque as OPs que saem nesta nota.' | FaturamentoAntecipado.tsx:88 | se !alvos.length | FaturamentoAntecipado.tsx:94 |
| mensagem | 'Não foi possível registrar a nota: o PDF é obrigatório e só quem tem "Ver valores" o anexa. Peça ao Admin.' | FaturamentoAntecipado.tsx:90 | se !podeVerValores(currentUser) | FaturamentoAntecipado.tsx:96 |
| mensagem | falta | FaturamentoAntecipado.tsx:93 | se falta | FaturamentoAntecipado.tsx:100 |
| mensagem | dataDaNota.erro | FaturamentoAntecipado.tsx:96 | se dataDaNota.erro | FaturamentoAntecipado.tsx:104 |
| pergunta | `Registrar ${notas} em ${alvos.length} OP(s) com a adaptação ainda em andamento?\n\nA OP continua na adaptaçã… | FaturamentoAntecipado.tsx:98 | sempre | FaturamentoAntecipado.tsx:104 |
| mensagem | `${anexo.erro}\n\nNenhuma nota foi registrada.` | FaturamentoAntecipado.tsx:101 | se anexo.erro | FaturamentoAntecipado.tsx:107 |
| mensagem | 'Algumas OPs não foram registradas:\n' + falhas.join('\n') | FaturamentoAntecipado.tsx:116 | se falhas.length | FaturamentoAntecipado.tsx:122 |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FaturamentoAntecipado.tsx:125 | sempre | FaturamentoAntecipado.tsx:131 |
| aviso ou selo | O Comercial liberou estas OPs para faturar antes de terminar a adaptação . Registre a nota aqui: a OP continu… | FaturamentoAntecipado.tsx:128 | sempre | FaturamentoAntecipado.tsx:134 |
| coluna | (sem texto) | FaturamentoAntecipado.tsx:133 | sempre | FaturamentoAntecipado.tsx:138 |
| coluna | OP | FaturamentoAntecipado.tsx:133 | sempre | FaturamentoAntecipado.tsx:138 |
| coluna | Cliente | FaturamentoAntecipado.tsx:133 | sempre | FaturamentoAntecipado.tsx:138 |
| coluna | Etapa atual | FaturamentoAntecipado.tsx:133 | sempre | FaturamentoAntecipado.tsx:138 |
| coluna | Liberada por | FaturamentoAntecipado.tsx:133 | sempre | FaturamentoAntecipado.tsx:138 |
| coluna | Justificativa | FaturamentoAntecipado.tsx:133 | sempre | FaturamentoAntecipado.tsx:138 |
| coluna | Nota | FaturamentoAntecipado.tsx:133 | sempre | FaturamentoAntecipado.tsx:138 |
| campo | input {'Marcar ' + o.opl} | FaturamentoAntecipado.tsx:137 | !o.data_emissao_nf | FaturamentoAntecipado.tsx:142 |
| aviso ou selo | NF NFS-e · registrada | FaturamentoAntecipado.tsx:144 | o.data_emissao_nf | FaturamentoAntecipado.tsx:149 |
| aviso ou selo | aguardando nota | FaturamentoAntecipado.tsx:145 | NÃO (o.data_emissao_nf) | FaturamentoAntecipado.tsx:150 |
| campo | input "NF-e (material)" | FaturamentoAntecipado.tsx:154 | semNota.length > 0 | FaturamentoAntecipado.tsx:159 |
| campo | CampoPdfDaNota | FaturamentoAntecipado.tsx:155 | semNota.length > 0 E desativado={gravando} | FaturamentoAntecipado.tsx:160 |
| campo | input "NFS-e (serviço)" | FaturamentoAntecipado.tsx:156 | semNota.length > 0 | FaturamentoAntecipado.tsx:161 |
| campo | CampoPdfDaNota | FaturamentoAntecipado.tsx:157 | semNota.length > 0 E desativado={gravando} | FaturamentoAntecipado.tsx:162 |
| campo | CampoDataDaNota | FaturamentoAntecipado.tsx:158 | semNota.length > 0 | FaturamentoAntecipado.tsx:163 |
| botão ou clique | Botao: ... `Registrar nota em ${marcadas.size} OP(s)` [onClick={registrar}] | FaturamentoAntecipado.tsx:159 | semNota.length > 0 E disabled={gravando \|\| marcadas.size === 0} | FaturamentoAntecipado.tsx:164 |
| botão ou clique | Botao: Marcar todas sem nota [onClick={() => setMarcadas(new Set(semNota.map(o => o.id)))}] | FaturamentoAntecipado.tsx:162 | semNota.length > 0 | FaturamentoAntecipado.tsx:167 |

## src/FiscalNotaPdfTela.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {nome} | FiscalNotaPdfTela.tsx:35 | sempre | FiscalNotaPdfTela.tsx:37 |
| botão ou clique | Botao: {'Tirar o ' + nome} [onClick={() => onChange(null)}] | FiscalNotaPdfTela.tsx:39 | arquivo E disabled={desativado} | FiscalNotaPdfTela.tsx:41 |
| botão ou clique | Botao: {nome + ' (obrigatório para faturar)'} [onClick={() => campo.current?.click()}] | FiscalNotaPdfTela.tsx:42 | NÃO (arquivo) E disabled={desativado} | FiscalNotaPdfTela.tsx:44 |
| link | {`Abrir o PDF (${pdf.nome})`} | FiscalNotaPdfTela.tsx:71 | sempre | FiscalNotaPdfTela.tsx:73 |
| botão ou clique | Selo: Sem PDF [onClick={onAnexar}] | FiscalNotaPdfTela.tsx:86 | semPdf.length > 0 | FiscalNotaPdfTela.tsx:88 |
| pergunta | `Já há PDF anexado para ${trocaria.map(nomeDaNotaComNumero).join(' e ')}. Trocar pelo arquivo novo?` | FiscalNotaPdfTela.tsx:160 | trocaria.length | FiscalNotaPdfTela.tsx:162 |
| mensagem | r.erro | FiscalNotaPdfTela.tsx:162 | se r.erro | FiscalNotaPdfTela.tsx:167 |
| mensagem | `PDF anexado em ${alvos.length === 1 ? 'OP ' + alvos[0].opl : alvos.length + ' OPs'}.` | FiscalNotaPdfTela.tsx:167 | sempre | FiscalNotaPdfTela.tsx:169 |
| botão ou clique | div: Anexar PDF de nota emitida Qual nota? Acha qualquer nota já emitida, inclusive de OP já entregue. Digite… | FiscalNotaPdfTela.tsx:174 | sempre | FiscalNotaPdfTela.tsx:180 |
| campo | input "OP, número da NF-e ou NFS-e, ou cliente" | FiscalNotaPdfTela.tsx:184 | !escolhida | FiscalNotaPdfTela.tsx:186 |
| aviso ou selo | Não foi possível buscar as notas ( ). Tente de novo. | FiscalNotaPdfTela.tsx:188 | !escolhida E busca.erro | FiscalNotaPdfTela.tsx:190 |
| coluna | OP | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 | FiscalNotaPdfTela.tsx:195 |
| coluna | Cliente | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 | FiscalNotaPdfTela.tsx:195 |
| coluna | Notas | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 | FiscalNotaPdfTela.tsx:195 |
| coluna | Emitida em | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 | FiscalNotaPdfTela.tsx:195 |
| coluna | (sem texto) | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 | FiscalNotaPdfTela.tsx:195 |
| botão ou clique | Botao: Escolher [onClick={() => setEscolhida(o)}] | FiscalNotaPdfTela.tsx:201 | !escolhida E busca.lista.length > 0 | FiscalNotaPdfTela.tsx:203 |
| botão ou clique | Botao: ← Outra nota [onClick={() => setEscolhida(null)}] | FiscalNotaPdfTela.tsx:216 | escolhida E !inicial | FiscalNotaPdfTela.tsx:218 |
| aviso ou selo | Não foi possível conferir se a nota cobre outras OPs ( ). Feche e tente de novo. | FiscalNotaPdfTela.tsx:218 | escolhida E grupo.erro | FiscalNotaPdfTela.tsx:220 |
| aviso ou selo | Não foi possível ver os PDFs já anexados ( ). | FiscalNotaPdfTela.tsx:219 | escolhida E pdfs.erro | FiscalNotaPdfTela.tsx:221 |
| aviso ou selo | Esta OP não tem número de nota gravado. | FiscalNotaPdfTela.tsx:220 | escolhida E grupo.pronto && notas.length === 0 | FiscalNotaPdfTela.tsx:222 |
| campo | CampoPdfDaNota | FiscalNotaPdfTela.tsx:228 | escolhida E grupo.pronto E desativado={salvando} | FiscalNotaPdfTela.tsx:230 |
| coluna | (sem texto) | FiscalNotaPdfTela.tsx:238 | escolhida E grupo.pronto && grupo.lista.length > 1 | FiscalNotaPdfTela.tsx:240 |
| coluna | OP | FiscalNotaPdfTela.tsx:238 | escolhida E grupo.pronto && grupo.lista.length > 1 | FiscalNotaPdfTela.tsx:240 |
| coluna | Cliente | FiscalNotaPdfTela.tsx:238 | escolhida E grupo.pronto && grupo.lista.length > 1 | FiscalNotaPdfTela.tsx:240 |
| coluna | Notas | FiscalNotaPdfTela.tsx:238 | escolhida E grupo.pronto && grupo.lista.length > 1 | FiscalNotaPdfTela.tsx:240 |
| campo | input {'Anexar na ' + o.opl} | FiscalNotaPdfTela.tsx:242 | escolhida E grupo.pronto && grupo.lista.length > 1 | FiscalNotaPdfTela.tsx:244 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalNotaPdfTela.tsx:257 | disabled={salvando} | FiscalNotaPdfTela.tsx:177 |
| botão ou clique | Botao: Anexando... Anexar PDF [onClick={anexar}] | FiscalNotaPdfTela.tsx:258 | escolhida E disabled={!pronto} | FiscalNotaPdfTela.tsx:176 |

## src/CorrigirDataDaNotaModal.tsx (24)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Corrigir a data da nota ${n === 1 ? 'da OP ' + plano.aplicar[0].opl : `de ${n} OPs (${plano.aplicar.map(o =>… | CorrigirDataDaNotaModal.tsx:83 | sempre | CorrigirDataDaNotaModal.tsx:83 |
| mensagem | textoDoResultadoCorrecao(r, plano.nova!) | CorrigirDataDaNotaModal.tsx:86 | sempre | CorrigirDataDaNotaModal.tsx:86 |
| botão ou clique | div: Corrigir a data de uma nota emitida Qual nota? Acha qualquer nota já emitida, inclusive de OP já entregu… | CorrigirDataDaNotaModal.tsx:93 | sempre | CorrigirDataDaNotaModal.tsx:97 |
| campo | input "OP, número da NF-e ou NFS-e, ou cliente" | CorrigirDataDaNotaModal.tsx:103 | !escolhida | CorrigirDataDaNotaModal.tsx:103 |
| aviso ou selo | Não foi possível buscar as notas ( ). Tente de novo. | CorrigirDataDaNotaModal.tsx:107 | !escolhida E busca.erro | CorrigirDataDaNotaModal.tsx:107 |
| coluna | OP | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 | CorrigirDataDaNotaModal.tsx:111 |
| coluna | Cliente | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 | CorrigirDataDaNotaModal.tsx:111 |
| coluna | Notas | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 | CorrigirDataDaNotaModal.tsx:111 |
| coluna | Emitida em | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 | CorrigirDataDaNotaModal.tsx:111 |
| coluna | Etapa | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 | CorrigirDataDaNotaModal.tsx:111 |
| coluna | (sem texto) | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 | CorrigirDataDaNotaModal.tsx:111 |
| botão ou clique | Botao: Escolher [onClick={() => { setEscolhida(o); setEntrada(''); setMotivo(''); }}] | CorrigirDataDaNotaModal.tsx:120 | !escolhida E busca.lista.length > 0 | CorrigirDataDaNotaModal.tsx:120 |
| botão ou clique | Botao: ← Outra nota [onClick={() => { setEscolhida(null); setGrupo({ lista: [], erro: ''…] | CorrigirDataDaNotaModal.tsx:134 | escolhida E !inicial | CorrigirDataDaNotaModal.tsx:134 |
| aviso ou selo | Não foi possível conferir se a nota cobre outras OPs ( ). Só a OP escolhida será corrigida; feche e tente de … | CorrigirDataDaNotaModal.tsx:136 | escolhida E grupo.erro | CorrigirDataDaNotaModal.tsx:136 |
| coluna | (sem texto) | CorrigirDataDaNotaModal.tsx:141 | escolhida E grupo.pronto && grupo.lista.length > 1 | CorrigirDataDaNotaModal.tsx:141 |
| coluna | OP | CorrigirDataDaNotaModal.tsx:141 | escolhida E grupo.pronto && grupo.lista.length > 1 | CorrigirDataDaNotaModal.tsx:141 |
| coluna | Cliente | CorrigirDataDaNotaModal.tsx:141 | escolhida E grupo.pronto && grupo.lista.length > 1 | CorrigirDataDaNotaModal.tsx:141 |
| coluna | Etapa | CorrigirDataDaNotaModal.tsx:141 | escolhida E grupo.pronto && grupo.lista.length > 1 | CorrigirDataDaNotaModal.tsx:141 |
| campo | input {'Corrigir a ' + o.opl} | CorrigirDataDaNotaModal.tsx:145 | escolhida E grupo.pronto && grupo.lista.length > 1 | CorrigirDataDaNotaModal.tsx:145 |
| campo | input "cdn-data" | CorrigirDataDaNotaModal.tsx:158 | escolhida | CorrigirDataDaNotaModal.tsx:158 |
| aviso ou selo | <Faixa tom={/ATENÇÃO\|Não consegui/.test(aviso) ? 'atencao' : 'info'}> | CorrigirDataDaNotaModal.tsx:162 | escolhida E aviso | CorrigirDataDaNotaModal.tsx:162 |
| campo | textarea "Por que a data estava errada?" | CorrigirDataDaNotaModal.tsx:166 | escolhida | CorrigirDataDaNotaModal.tsx:166 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CorrigirDataDaNotaModal.tsx:173 | disabled={salvando} | CorrigirDataDaNotaModal.tsx:94 |
| botão ou clique | Botao: Corrigindo... `Corrigir a data de ${itens.length} OPs` Corrigir a data [onClick={corrigir}] | CorrigirDataDaNotaModal.tsx:174 | escolhida E disabled={!pronto} | CorrigirDataDaNotaModal.tsx:93 |

## src/CampoDataDaNota.tsx (1)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {rotulo} | CampoDataDaNota.tsx:12 | sempre | CampoDataDaNota.tsx:12 |

