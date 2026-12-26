# Inventário: etapa 21, Fiscal (primeira fatia: Faturamento)

**Só desta fatia:** `FiscalTab.tsx`, `CorrigirDataDaNotaModal.tsx`.
**Compartilhados que ela usa:** `FaturamentoAntecipado.tsx` (a regra de liberar está no Comercial), `FiscalNotaPdfTela.tsx` (`NumeroComPdf` também no "Onde está agora" da OP), `CampoDataDaNota.tsx`, `FiscalProntidaoTela.tsx` (também na liberação ao Fiscal e no Dossiê).
**Telas em que aparecem:** `#/fiscal` (Faturamento). As outras seis abas ficam para as próximas fatias.

Feito sobre `origin/main` f6840856. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/FiscalTab.tsx (158)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível faturar: o PDF da nota é obrigatório e só quem tem "Ver valores" o anexa. Peça ao Admin.' | FiscalTab.tsx:89 | se !podeVerValores(currentUser) |  |
| mensagem | falta | FiscalTab.tsx:91 | se falta |  |
| atualização periódica | intervaloVisivel(()=>fetchAll(true),30000) | FiscalTab.tsx:122 | sempre |  |
| mensagem | `A NF-e foi gravada na OP, mas não consegui ler as remessas para gravar a nota nelas: ${erro}` | FiscalTab.tsx:176 | se erro |  |
| mensagem | `A NF-e foi gravada na OP, mas não nas remessas dela: ${error.message}` | FiscalTab.tsx:180 | se error |  |
| mensagem | dataNota.erro | FiscalTab.tsx:187 | se dataNota.erro |  |
| mensagem | `${oQueFoiFeito}, mas o histórico da OP ${linha.numero_opl} não foi gravado (${explicarErroDoBanco(error)}).` | FiscalTab.tsx:198 | se error |  |
| mensagem | `${anexo.erro}\n\nNenhuma OP foi faturada; as notas digitadas continuam na tela.` | FiscalTab.tsx:205 | se anexo.erro |  |
| mensagem | `Atenção: ${jaFaturadasPorOutro.join(', ')} já ${jaFaturadasPorOutro.length>1?'foram faturadas':'foi faturada… | FiscalTab.tsx:253 | se jaFaturadasPorOutro.length > 0 |  |
| mensagem | `Não foi possível faturar ${comErro.map(e => e.opl).join(', ')} (${[...new Set(comErro.map(e => e.motivo))].j… | FiscalTab.tsx:256 | se comErro.length > 0 |  |
| mensagem | AVISO_SEM_NOTA | FiscalTab.tsx:266 | se !nf && !nfServ |  |
| pergunta | `Faturar ${itens.length} OP(s) com ${descricaoNotas(nf, nfServ).replace(' · ', ' e ')}?${conf.aviso}` | FiscalTab.tsx:272 | sempre |  |
| mensagem | 'Não foi possível faturar o lote agora: a lista das unidades dos lotes ainda não foi lida. Atualize a lista e… | FiscalTab.tsx:296 | se unidadesDoLote === null |  |
| mensagem | AVISO_SEM_NOTA | FiscalTab.tsx:302 | se !nf && !nfServ |  |
| mensagem | 'Marque ao menos uma unidade do lote para faturar.' | FiscalTab.tsx:303 | se marcadas.length === 0 |  |
| pergunta | pergunta | FiscalTab.tsx:316 | sempre |  |
| mensagem | 'Informe a NF-e de cada remessa — ou desligue "uma NF-e para cada remessa" para usar uma nota só.' | FiscalTab.tsx:338 | se porRemessa && numerosRemessa.some(n => !n) |  |
| mensagem | AVISO_SEM_NOTA | FiscalTab.tsx:341 | se !nf && !nfServ |  |
| pergunta | `Confirmar o faturamento da OP ${opl.opl} com ${descricaoNotas(nf, nfServ).replace(' · ', ' e ')}${detalheRem… | FiscalTab.tsx:350 | sempre |  |
| mensagem | `${anexo.erro}\n\nA OP ${opl.opl} não foi faturada; a nota digitada continua na tela.` | FiscalTab.tsx:355 | se anexo.erro |  |
| mensagem | `Não foi possível faturar a OP ${opl.opl} (${explicarErroDoBanco(erroUpd)}). Nada foi alterado; a nota digita… | FiscalTab.tsx:374 | se erroUpd |  |
| mensagem | `Esta OP já foi faturada por outra sessão enquanto você digitava. Atualizando a lista.` | FiscalTab.tsx:379 | se !upd \|\| upd.length === 0 |  |
| mensagem | `A OP foi faturada, mas a NF-e não ficou gravada nas remessas (${erros.join('; ')}).` | FiscalTab.tsx:403 | se rems.length E se erros.length |  |
| mensagem | AVISO_SEM_NOTA | FiscalTab.tsx:419 | se !nf && !nfServ |  |
| pergunta | `Confirmar o faturamento da OS ${os.numero_os \|\| ''} com ${descricaoNotas(nf, nfServ).replace(' · ', ' e ')… | FiscalTab.tsx:422 | sempre |  |
| mensagem | `Não foi possível faturar a OS ${os.numero_os \|\| ''} (${explicarErroDoBanco(erroFatura)}). Nada foi alterad… | FiscalTab.tsx:442 | se erroFatura |  |
| mensagem | `A OS ${os.numero_os \|\| ''} já não está aguardando a nota (outra pessoa pode ter faturado). A lista foi atu… | FiscalTab.tsx:443 | se !gravada?.length |  |
| mensagem | erroDaTela | FiscalTab.tsx:459 | se erroDaTela |  |
| mensagem | /^Não foi possível/.test(r.erro) ? r.erro : `Não foi possível devolver a OP ${opl.opl} ao Comercial (${r.erro… | FiscalTab.tsx:465 | se r.erro |  |
| mensagem | r.avisos.join('\n') | FiscalTab.tsx:470 | se r.avisos.length |  |
| mensagem | 'Informe o nome de quem recebeu!' | FiscalTab.tsx:477 | se !nomeRecebeu.trim() |  |
| mensagem | 'Erro ao confirmar entrega: ' + explicarErroDoBanco(error) + '. Nada foi alterado.' | FiscalTab.tsx:485 | se error |  |
| mensagem | `A entrega da OP ${opl.opl} já foi confirmada (outra pessoa pode ter confirmado). A lista foi atualizada.` | FiscalTab.tsx:488 | se !entregue?.length |  |
| botão ou clique | Botao: {aberto ? 'Esconder as unidades' : 'Ver as unidades'} [onClick={() => setLotesAbertos(p => ({ ...p, [b… | FiscalTab.tsx:570 | sempre |  |
| aviso ou selo | Lote · unidades | FiscalTab.tsx:575 | sempre |  |
| aviso ou selo | <SeloFluxosDoLote unidades={todas ? ativas : chegaram} /> | FiscalTab.tsx:577 | sempre |  |
| aviso ou selo | `${r.faltam} de ${r.total} com dado fiscal faltando` Dados fiscais completos | FiscalTab.tsx:584 | r.total > 0 |  |
| aviso ou selo | Faltam chegar ao Fiscal | FiscalTab.tsx:587 | faltam.length > 0 |  |
| aviso ou selo | Lote já faturado em parte | FiscalTab.tsx:595 | jaFaturadas.length > 0 |  |
| campo | input "NF-e (material)" | FiscalTab.tsx:604 | sempre |  |
| campo | CampoPdfDaNota | FiscalTab.tsx:608 | desativado={faturando} |  |
| campo | input "NFS-e (serviço)" | FiscalTab.tsx:611 | sempre |  |
| campo | CampoPdfDaNota | FiscalTab.tsx:615 | desativado={faturando} |  |
| campo | CampoDataDaNota | FiscalTab.tsx:618 | sempre |  |
| botão ou clique | Botao: ... `Faturar ${marcadas.length} de ${totalVenda \|\| chegaram.length}` `Faturar lote inteiro (${marcad… | FiscalTab.tsx:623 | disabled={faturando \|\| marcadas.length === 0} |  |
| campo | input | FiscalTab.tsx:638 | aberto |  |
| aviso ou selo | Equipe não apontada | FiscalTab.tsx:645 | aberto E situacaoEquipe && faltaApontar(o, situacaoEquipe[o.id]).algum |  |
| botão ou clique | SeloDaProntidao: [onClick={() => setVerProntidao(o)}] | FiscalTab.tsx:651 | aberto E prontidao.mapa.get(o.id) |  |
| aviso ou selo | <SeloDoTipoDeNota op={o} catalogo={prontidao.catalogo} /> | FiscalTab.tsx:652 | aberto E prontidao.mapa.get(o.id) |  |
| aviso ou selo | NFS-e pela | FiscalTab.tsx:655 | aberto E codigoDaEmpresa(o.faturamento_empresa_servico) && !mesmaEmpresa(o.faturamento_empresa_servico, o.faturamento_empresa) |  |
| aviso ou selo | Sem serial | FiscalTab.tsx:669 | aberto E NÃO (o.seriais_equipamentos) |  |
| menu | "Mais ações da OP" | FiscalTab.tsx:675 | aberto |  |
| item de menu | 'Ver detalhes' | FiscalTab.tsx:676 | aberto |  |
| item de menu | 'Equipe (quem trabalhou)' | FiscalTab.tsx:677 | aberto E oculto=!podeEditarEquipeDaOp(currentUser) |  |
| item de menu | 'Devolver ao Comercial' | FiscalTab.tsx:678 | aberto |  |
| aviso ou selo | Não foi possível ler as OPs as OS do SAC as unidades dos lotes , agora; o que está na tela pode estar desatua… | FiscalTab.tsx:699 | (falhas.ops \|\| falhas.os \|\| falhas.lotes \|\| falhaEquipe) |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | FiscalTab.tsx:699 | (falhas.ops \|\| falhas.os \|\| falhas.lotes \|\| falhaEquipe) |  |
| aviso ou selo | Não foi possível conferir os dados fiscais das OPs agora ( ); o selo "Pronta para a nota" fica de fora até a … | FiscalTab.tsx:705 | prontidao.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={prontidao.recarregar}] | FiscalTab.tsx:705 | prontidao.erro |  |
| botão ou clique | Botao: Anexar PDF de nota emitida [onClick={() => setAnexandoPdf({})}] | FiscalTab.tsx:730 | podeVerValores(currentUser) |  |
| botão ou clique | Botao: Corrigir a data de uma nota emitida [onClick={() => setCorrigindoData({})}] | FiscalTab.tsx:731 | podeCorrigirDataDaNota(currentUser) |  |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FiscalTab.tsx:738 | sempre |  |
| campo | BuscaOplInput | FiscalTab.tsx:740 | sempre |  |
| coluna | (sem texto) | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | OP | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | Veículo | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | Qtd | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | Tipo de projeto | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | Cliente | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | Lib. comercial | FiscalTab.tsx:748 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | Seriais | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | NF-e (material) | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | NFS-e (serviço) | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | Data da nota | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| coluna | Ação | FiscalTab.tsx:749 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| campo | input | FiscalTab.tsx:757 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| aviso ou selo | Lote | FiscalTab.tsx:761 | NÃO (loading) E NÃO (aguardando.length === 0) E ehLote(o) |  |
| aviso ou selo | Equipe não apontada | FiscalTab.tsx:764 | NÃO (loading) E NÃO (aguardando.length === 0) E situacaoEquipe && faltaApontar(o, situacaoEquipe[o.id]).algum |  |
| botão ou clique | SeloDaProntidao: [onClick={() => setVerProntidao(o)}] | FiscalTab.tsx:770 | NÃO (loading) E NÃO (aguardando.length === 0) E prontidao.mapa.get(o.id) |  |
| aviso ou selo | <SeloDoTipoDeNota op={o} catalogo={prontidao.catalogo} /> | FiscalTab.tsx:771 | NÃO (loading) E NÃO (aguardando.length === 0) E prontidao.mapa.get(o.id) |  |
| aviso ou selo | NFS-e pela | FiscalTab.tsx:774 | NÃO (loading) E NÃO (aguardando.length === 0) E codigoDaEmpresa(o.faturamento_empresa_servico) && !mesmaEmpresa(o.faturamento_empresa_servico, o.faturamento_empresa) |  |
| aviso ou selo | Sem serial | FiscalTab.tsx:790 | NÃO (loading) E NÃO (aguardando.length === 0) E NÃO (o.seriais_equipamentos) |  |
| campo | input "NF-e (material)" | FiscalTab.tsx:794 | NÃO (loading) E NÃO (aguardando.length === 0) E disabled={porRem} |  |
| campo | CampoPdfDaNota | FiscalTab.tsx:801 | NÃO (loading) E NÃO (aguardando.length === 0) E !porRem E desativado={faturandoId === o.id} |  |
| campo | input "NFS-e (serviço)" | FiscalTab.tsx:804 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| campo | CampoPdfDaNota | FiscalTab.tsx:810 | NÃO (loading) E NÃO (aguardando.length === 0) E desativado={faturandoId === o.id} |  |
| campo | CampoDataDaNota | FiscalTab.tsx:813 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| botão ou clique | Botao: ... Faturado [onClick={()=>faturar(o)}] | FiscalTab.tsx:817 | NÃO (loading) E NÃO (aguardando.length === 0) E disabled={faturandoId===o.id} |  |
| menu | "Mais ações da OP" | FiscalTab.tsx:820 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| item de menu | 'Ver detalhes' | FiscalTab.tsx:821 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| item de menu | 'Equipe (quem trabalhou)' | FiscalTab.tsx:822 | NÃO (loading) E NÃO (aguardando.length === 0) E oculto=!podeEditarEquipeDaOp(currentUser) |  |
| item de menu | 'Devolver ao Comercial' | FiscalTab.tsx:823 | NÃO (loading) E NÃO (aguardando.length === 0) |  |
| campo | input | FiscalTab.tsx:836 | NÃO (loading) E NÃO (aguardando.length === 0) E rems.length >= 2 |  |
| campo | input "NF-e da remessa" | FiscalTab.tsx:843 | NÃO (loading) E NÃO (aguardando.length === 0) E rems.length >= 2 E porRem |  |
| campo | CampoPdfDaNota | FiscalTab.tsx:847 | NÃO (loading) E NÃO (aguardando.length === 0) E rems.length >= 2 E porRem |  |
| aviso ou selo | <Selo familia="ok" ponto={false}> | FiscalTab.tsx:868 | faturados.length > 0 |  |
| coluna | OP | FiscalTab.tsx:873 | faturados.length > 0 |  |
| coluna | Veículo | FiscalTab.tsx:873 | faturados.length > 0 |  |
| coluna | Cliente | FiscalTab.tsx:873 | faturados.length > 0 |  |
| coluna | Notas | FiscalTab.tsx:873 | faturados.length > 0 |  |
| coluna | Data de emissão | FiscalTab.tsx:873 | faturados.length > 0 |  |
| coluna | Resp. fiscal | FiscalTab.tsx:873 | faturados.length > 0 |  |
| coluna | Ação | FiscalTab.tsx:873 | faturados.length > 0 |  |
| aviso ou selo | NF-e # | FiscalTab.tsx:884 | faturados.length > 0 E o.numero_nf |  |
| aviso ou selo | NFS-e # | FiscalTab.tsx:886 | faturados.length > 0 E o.numero_nf_servico |  |
| botão ou clique | Botao: Confirmar entrega [onClick={()=>{setModalEntregue(o);setNomeRecebeu('');}}] | FiscalTab.tsx:901 | faturados.length > 0 |  |
| menu | "Mais ações da OP" | FiscalTab.tsx:902 | faturados.length > 0 |  |
| item de menu | 'Ver detalhes' | FiscalTab.tsx:903 | faturados.length > 0 |  |
| item de menu | 'Corrigir a data da nota' | FiscalTab.tsx:904 | faturados.length > 0 E oculto=!podeCorrigirDataDaNota(currentUser) |  |
| item de menu | 'Anexar PDF da nota' | FiscalTab.tsx:905 | faturados.length > 0 E oculto=!podeVerValores(currentUser) |  |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FiscalTab.tsx:921 | osAguardando.length > 0 |  |
| coluna | Nº OS | FiscalTab.tsx:925 | osAguardando.length > 0 |  |
| coluna | Cliente | FiscalTab.tsx:925 | osAguardando.length > 0 |  |
| coluna | Veículo / equipamento | FiscalTab.tsx:925 | osAguardando.length > 0 |  |
| coluna | Faturar para | FiscalTab.tsx:925 | osAguardando.length > 0 |  |
| coluna | Valor | FiscalTab.tsx:925 | osAguardando.length > 0 |  |
| coluna | NF-e (material) | FiscalTab.tsx:925 | osAguardando.length > 0 |  |
| coluna | NFS-e (serviço) | FiscalTab.tsx:925 | osAguardando.length > 0 |  |
| coluna | Data da nota | FiscalTab.tsx:925 | osAguardando.length > 0 |  |
| coluna | Ação | FiscalTab.tsx:925 | osAguardando.length > 0 |  |
| aviso ou selo | sem modelo sem equipamento | FiscalTab.tsx:934 | osAguardando.length > 0 E semDado(e.titulo) |  |
| aviso ou selo | sem chassi | FiscalTab.tsx:935 | osAguardando.length > 0 E semDado(e.detalhe) E o.is_manutencao_veicular |  |
| aviso ou selo | sem CPF/CNPJ | FiscalTab.tsx:941 | osAguardando.length > 0 E semDado(o.cnpj_faturamento \|\| o.cpf_cnpj) |  |
| campo | input "NF-e (material)" | FiscalTab.tsx:946 | osAguardando.length > 0 |  |
| campo | input "NFS-e (serviço)" | FiscalTab.tsx:952 | osAguardando.length > 0 |  |
| campo | CampoDataDaNota | FiscalTab.tsx:958 | osAguardando.length > 0 |  |
| botão ou clique | Botao: ... Faturado [onClick={()=>faturarOS(o)}] | FiscalTab.tsx:962 | osAguardando.length > 0 E disabled={faturandoId===o.id} |  |
| aviso ou selo | <Selo familia="ok" ponto={false}> | FiscalTab.tsx:977 | osFaturadas.length > 0 |  |
| coluna | Nº OS | FiscalTab.tsx:981 | osFaturadas.length > 0 |  |
| coluna | Cliente | FiscalTab.tsx:981 | osFaturadas.length > 0 |  |
| coluna | Notas | FiscalTab.tsx:981 | osFaturadas.length > 0 |  |
| coluna | Data de emissão | FiscalTab.tsx:981 | osFaturadas.length > 0 |  |
| coluna | Resp. fiscal | FiscalTab.tsx:981 | osFaturadas.length > 0 |  |
| aviso ou selo | NF-e # | FiscalTab.tsx:988 | osFaturadas.length > 0 E o.numero_nf |  |
| aviso ou selo | NFS-e # | FiscalTab.tsx:990 | osFaturadas.length > 0 E o.numero_nf_servico |  |
| campo | input "NF-e (material)" | FiscalTab.tsx:1010 | selecionados.size > 0 |  |
| campo | CampoPdfDaNota | FiscalTab.tsx:1013 | selecionados.size > 0 E desativado={faturandoLote} |  |
| campo | input "NFS-e (serviço)" | FiscalTab.tsx:1014 | selecionados.size > 0 |  |
| campo | CampoPdfDaNota | FiscalTab.tsx:1018 | selecionados.size > 0 E desativado={faturandoLote} |  |
| campo | CampoDataDaNota | FiscalTab.tsx:1019 | selecionados.size > 0 |  |
| botão ou clique | Botao: Faturando... `Faturar ${selecionados.size} selecionada${selecionados.size!==1?'s':''}` [onClick={fatur… | FiscalTab.tsx:1020 | selecionados.size > 0 E disabled={faturandoLote} |  |
| botão ou clique | Botao: Limpar seleção [onClick={()=>setSelecionados(new Set())}] | FiscalTab.tsx:1023 | selecionados.size > 0 |  |
| janela ou peça | Janela: [onClose={() => setVerProntidao(null)}] | FiscalTab.tsx:1028 | verProntidao |  |
| botão ou clique | Botao: Fechar [onClick={() => setVerProntidao(null)}] | FiscalTab.tsx:1029 | verProntidao |  |
| janela ou peça | OplDetalheModal: [onClose={()=>setModalVer(null)}] | FiscalTab.tsx:1033 | modalVer |  |
| janela ou peça | CorrigirDataDaNotaModal: [onClose={() => setCorrigindoData(null)}] | FiscalTab.tsx:1034 | corrigindoData |  |
| janela ou peça | ModalAnexarPdfDaNota: [onClose={() => setAnexandoPdf(null)}] | FiscalTab.tsx:1035 | anexandoPdf |  |
| botão ou clique | div: Devolver ao Comercial — Categoria * Escolha… Inconsistência encontrada * Cancelar Devolvendo... Confirma… | FiscalTab.tsx:1043 | modalDevolver |  |
| campo | select "fis-dev-categoria" | FiscalTab.tsx:1047 | modalDevolver |  |
| campo | textarea "Descreva o que precisa ser corrigido pelo Comercial..." | FiscalTab.tsx:1052 | modalDevolver |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalDevolver(null)}] | FiscalTab.tsx:1056 | modalDevolver |  |
| botão ou clique | Botao: Devolvendo... Confirmar devolução [onClick={devolverComercial}] | FiscalTab.tsx:1057 | modalDevolver E disabled={gravandoModal} |  |
| botão ou clique | div: Confirmar entrega — NF-e: # · NFS-e: # Nome completo de quem recebeu o equipamento Cancelar Gravando... … | FiscalTab.tsx:1065 | modalEntregue |  |
| campo | input "Nome do receptor" | FiscalTab.tsx:1075 | modalEntregue |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalEntregue(null)}] | FiscalTab.tsx:1078 | modalEntregue |  |
| botão ou clique | Botao: Gravando... Confirmar entrega [onClick={confirmarEntrega}] | FiscalTab.tsx:1079 | modalEntregue E disabled={gravandoModal} |  |
| link e endereço | useAbaNoEndereco({ tela: 'fiscal' }) | FiscalTab.tsx:1091 | sempre |  |
| aba ou filtro | Abas {[ { id: 'faturamento', rotulo: 'Faturamento', titulo: 'As OPs e OS que esperam a nota, a emissão e a en… | FiscalTab.tsx:1094 | sempre |  |

## src/FaturamentoAntecipado.tsx (28)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(carregar, 30000) | FaturamentoAntecipado.tsx:79 | sempre |  |
| mensagem | 'Informe o número da NF-e (material) e/ou da NFS-e (serviço).' | FaturamentoAntecipado.tsx:87 | se !nfe && !nfs |  |
| mensagem | 'Marque as OPs que saem nesta nota.' | FaturamentoAntecipado.tsx:88 | se !alvos.length |  |
| mensagem | 'Não foi possível registrar a nota: o PDF é obrigatório e só quem tem "Ver valores" o anexa. Peça ao Admin.' | FaturamentoAntecipado.tsx:90 | se !podeVerValores(currentUser) |  |
| mensagem | falta | FaturamentoAntecipado.tsx:93 | se falta |  |
| mensagem | dataDaNota.erro | FaturamentoAntecipado.tsx:96 | se dataDaNota.erro |  |
| pergunta | `Registrar ${notas} em ${alvos.length} OP(s) com a adaptação ainda em andamento?\n\nA OP continua na adaptaçã… | FaturamentoAntecipado.tsx:98 | sempre |  |
| mensagem | `${anexo.erro}\n\nNenhuma nota foi registrada.` | FaturamentoAntecipado.tsx:101 | se anexo.erro |  |
| mensagem | 'Algumas OPs não foram registradas:\n' + falhas.join('\n') | FaturamentoAntecipado.tsx:116 | se falhas.length |  |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FaturamentoAntecipado.tsx:125 | sempre |  |
| aviso ou selo | O Comercial liberou estas OPs para faturar antes de terminar a adaptação . Registre a nota aqui: a OP continu… | FaturamentoAntecipado.tsx:128 | sempre |  |
| coluna | (sem texto) | FaturamentoAntecipado.tsx:133 | sempre |  |
| coluna | OP | FaturamentoAntecipado.tsx:133 | sempre |  |
| coluna | Cliente | FaturamentoAntecipado.tsx:133 | sempre |  |
| coluna | Etapa atual | FaturamentoAntecipado.tsx:133 | sempre |  |
| coluna | Liberada por | FaturamentoAntecipado.tsx:133 | sempre |  |
| coluna | Justificativa | FaturamentoAntecipado.tsx:133 | sempre |  |
| coluna | Nota | FaturamentoAntecipado.tsx:133 | sempre |  |
| campo | input {'Marcar ' + o.opl} | FaturamentoAntecipado.tsx:137 | !o.data_emissao_nf |  |
| aviso ou selo | NF NFS-e · registrada | FaturamentoAntecipado.tsx:144 | o.data_emissao_nf |  |
| aviso ou selo | aguardando nota | FaturamentoAntecipado.tsx:145 | NÃO (o.data_emissao_nf) |  |
| campo | input "NF-e (material)" | FaturamentoAntecipado.tsx:154 | semNota.length > 0 |  |
| campo | CampoPdfDaNota | FaturamentoAntecipado.tsx:155 | semNota.length > 0 E desativado={gravando} |  |
| campo | input "NFS-e (serviço)" | FaturamentoAntecipado.tsx:156 | semNota.length > 0 |  |
| campo | CampoPdfDaNota | FaturamentoAntecipado.tsx:157 | semNota.length > 0 E desativado={gravando} |  |
| campo | CampoDataDaNota | FaturamentoAntecipado.tsx:158 | semNota.length > 0 |  |
| botão ou clique | Botao: ... `Registrar nota em ${marcadas.size} OP(s)` [onClick={registrar}] | FaturamentoAntecipado.tsx:159 | semNota.length > 0 E disabled={gravando \|\| marcadas.size === 0} |  |
| botão ou clique | Botao: Marcar todas sem nota [onClick={() => setMarcadas(new Set(semNota.map(o => o.id)))}] | FaturamentoAntecipado.tsx:162 | semNota.length > 0 |  |

## src/FiscalNotaPdfTela.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {nome} | FiscalNotaPdfTela.tsx:35 | sempre |  |
| botão ou clique | Botao: {'Tirar o ' + nome} [onClick={() => onChange(null)}] | FiscalNotaPdfTela.tsx:39 | arquivo E disabled={desativado} |  |
| botão ou clique | Botao: {nome + ' (obrigatório para faturar)'} [onClick={() => campo.current?.click()}] | FiscalNotaPdfTela.tsx:42 | NÃO (arquivo) E disabled={desativado} |  |
| link | {`Abrir o PDF (${pdf.nome})`} | FiscalNotaPdfTela.tsx:71 | sempre |  |
| botão ou clique | Selo: Sem PDF [onClick={onAnexar}] | FiscalNotaPdfTela.tsx:86 | semPdf.length > 0 |  |
| pergunta | `Já há PDF anexado para ${trocaria.map(nomeDaNotaComNumero).join(' e ')}. Trocar pelo arquivo novo?` | FiscalNotaPdfTela.tsx:160 | trocaria.length |  |
| mensagem | r.erro | FiscalNotaPdfTela.tsx:162 | se r.erro |  |
| mensagem | `PDF anexado em ${alvos.length === 1 ? 'OP ' + alvos[0].opl : alvos.length + ' OPs'}.` | FiscalNotaPdfTela.tsx:167 | sempre |  |
| botão ou clique | div: Anexar PDF de nota emitida Qual nota? Acha qualquer nota já emitida, inclusive de OP já entregue. Digite… | FiscalNotaPdfTela.tsx:174 | sempre |  |
| campo | input "OP, número da NF-e ou NFS-e, ou cliente" | FiscalNotaPdfTela.tsx:184 | !escolhida |  |
| aviso ou selo | Não foi possível buscar as notas ( ). Tente de novo. | FiscalNotaPdfTela.tsx:188 | !escolhida E busca.erro |  |
| coluna | OP | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 |  |
| coluna | Cliente | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 |  |
| coluna | Notas | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 |  |
| coluna | Emitida em | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 |  |
| coluna | (sem texto) | FiscalNotaPdfTela.tsx:193 | !escolhida E busca.lista.length > 0 |  |
| botão ou clique | Botao: Escolher [onClick={() => setEscolhida(o)}] | FiscalNotaPdfTela.tsx:201 | !escolhida E busca.lista.length > 0 |  |
| botão ou clique | Botao: ← Outra nota [onClick={() => setEscolhida(null)}] | FiscalNotaPdfTela.tsx:216 | escolhida E !inicial |  |
| aviso ou selo | Não foi possível conferir se a nota cobre outras OPs ( ). Feche e tente de novo. | FiscalNotaPdfTela.tsx:218 | escolhida E grupo.erro |  |
| aviso ou selo | Não foi possível ver os PDFs já anexados ( ). | FiscalNotaPdfTela.tsx:219 | escolhida E pdfs.erro |  |
| aviso ou selo | Esta OP não tem número de nota gravado. | FiscalNotaPdfTela.tsx:220 | escolhida E grupo.pronto && notas.length === 0 |  |
| campo | CampoPdfDaNota | FiscalNotaPdfTela.tsx:228 | escolhida E grupo.pronto E desativado={salvando} |  |
| coluna | (sem texto) | FiscalNotaPdfTela.tsx:238 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| coluna | OP | FiscalNotaPdfTela.tsx:238 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| coluna | Cliente | FiscalNotaPdfTela.tsx:238 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| coluna | Notas | FiscalNotaPdfTela.tsx:238 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| campo | input {'Anexar na ' + o.opl} | FiscalNotaPdfTela.tsx:242 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalNotaPdfTela.tsx:257 | disabled={salvando} |  |
| botão ou clique | Botao: Anexando... Anexar PDF [onClick={anexar}] | FiscalNotaPdfTela.tsx:258 | escolhida E disabled={!pronto} |  |

## src/CorrigirDataDaNotaModal.tsx (24)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Corrigir a data da nota ${n === 1 ? 'da OP ' + plano.aplicar[0].opl : `de ${n} OPs (${plano.aplicar.map(o =>… | CorrigirDataDaNotaModal.tsx:83 | sempre |  |
| mensagem | textoDoResultadoCorrecao(r, plano.nova!) | CorrigirDataDaNotaModal.tsx:86 | sempre |  |
| botão ou clique | div: Corrigir a data de uma nota emitida Qual nota? Acha qualquer nota já emitida, inclusive de OP já entregu… | CorrigirDataDaNotaModal.tsx:93 | sempre |  |
| campo | input "OP, número da NF-e ou NFS-e, ou cliente" | CorrigirDataDaNotaModal.tsx:103 | !escolhida |  |
| aviso ou selo | Não foi possível buscar as notas ( ). Tente de novo. | CorrigirDataDaNotaModal.tsx:107 | !escolhida E busca.erro |  |
| coluna | OP | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 |  |
| coluna | Cliente | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 |  |
| coluna | Notas | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 |  |
| coluna | Emitida em | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 |  |
| coluna | Etapa | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 |  |
| coluna | (sem texto) | CorrigirDataDaNotaModal.tsx:111 | !escolhida E busca.lista.length > 0 |  |
| botão ou clique | Botao: Escolher [onClick={() => { setEscolhida(o); setEntrada(''); setMotivo(''); }}] | CorrigirDataDaNotaModal.tsx:120 | !escolhida E busca.lista.length > 0 |  |
| botão ou clique | Botao: ← Outra nota [onClick={() => { setEscolhida(null); setGrupo({ lista: [], erro: ''…] | CorrigirDataDaNotaModal.tsx:134 | escolhida E !inicial |  |
| aviso ou selo | Não foi possível conferir se a nota cobre outras OPs ( ). Só a OP escolhida será corrigida; feche e tente de … | CorrigirDataDaNotaModal.tsx:136 | escolhida E grupo.erro |  |
| coluna | (sem texto) | CorrigirDataDaNotaModal.tsx:141 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| coluna | OP | CorrigirDataDaNotaModal.tsx:141 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| coluna | Cliente | CorrigirDataDaNotaModal.tsx:141 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| coluna | Etapa | CorrigirDataDaNotaModal.tsx:141 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| campo | input {'Corrigir a ' + o.opl} | CorrigirDataDaNotaModal.tsx:145 | escolhida E grupo.pronto && grupo.lista.length > 1 |  |
| campo | input "cdn-data" | CorrigirDataDaNotaModal.tsx:158 | escolhida |  |
| aviso ou selo | <Faixa tom={/ATENÇÃO\|Não consegui/.test(aviso) ? 'atencao' : 'info'}> | CorrigirDataDaNotaModal.tsx:162 | escolhida E aviso |  |
| campo | textarea "Por que a data estava errada?" | CorrigirDataDaNotaModal.tsx:166 | escolhida |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CorrigirDataDaNotaModal.tsx:173 | disabled={salvando} |  |
| botão ou clique | Botao: Corrigindo... `Corrigir a data de ${itens.length} OPs` Corrigir a data [onClick={corrigir}] | CorrigirDataDaNotaModal.tsx:174 | escolhida E disabled={!pronto} |  |

## src/CampoDataDaNota.tsx (1)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {rotulo} | CampoDataDaNota.tsx:12 | sempre |  |

