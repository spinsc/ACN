# Inventário: etapa 23, SAC (terceira e quarta fatias)

**Só desta tela:** `SacTab.tsx`, `SacResumoOS.tsx`, `MoverOsModal.tsx`, `PassagemEmLoteModal.tsx`, `RegistrarAtendimentoModal.tsx`, `EnviarOsAoFiscalModal.tsx`.
**Também usados fora (não mudam):** `SacFluxo.ts`, `SacTipos.ts`, `SacImpressaoOS.ts` (Fiscal, Adaptação, Engenharia, Nova OP/OS, Viagens); e as peças já migradas (agenda, andamento, compras, serviços de terceiros, viagens ligadas).
**Dentro das compartilhadas:** seletor de veículo, colaborador, cliente e menção (etapa 2b).
**Telas em que aparece:** SAC. Chegam a ela: Menções (`sac`, `sac_revisao_orcamento`), a busca geral, o link `#/sac/os/<código>`, o Comercial (`pendingOsFromCrm`), a Viagem (`pendingOsFromViagem`), a ficha da Garantia (Gerar OS) e o Calendário.

Feito sobre `origin/main` a5664a77, em 27/12/2026.

# Inventário

Feito sobre `origin/main` a5664a77. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/SacTab.tsx (472)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | canvas: [onTouchStart={start}] | SacTab.tsx:144 | sempre |  |
| botão ou clique | Botao: Limpar [onClick={clear}] | SacTab.tsx:148 | sempre |  |
| botão ou clique | Botao: Confirmar Assinatura [onClick={()=>has&&onSave(ref.current.toDataURL())}] | SacTab.tsx:149 | disabled={!has} |  |
| botão ou clique | Selo: Ficha de garantia [onClick={(e) => { e.stopPropagation(); onAbrir(os); }}] | SacTab.tsx:258 | sempre |  |
| aviso ou selo | Aguarda: | SacTab.tsx:269 | sempre |  |
| aviso ou selo | parada há dias | SacTab.tsx:271 | dias != null E parada |  |
| aviso ou selo | Telecom | SacTab.tsx:280 | os?.atendimento_setor === 'Telecom' |  |
| aviso ou selo | PV | SacTab.tsx:284 | os?.numero_pv |  |
| botão ou clique | Selo: + empresa [onClick={() => onTrocar(os)}] | SacTab.tsx:291 | sempre |  |
| link e endereço | useAbaNoEndereco({ tela: 'sac', inicial: () => (registroDaTelaNoEndereco(enderecoAtual(), 'sac')?.tipo === 'f… | SacTab.tsx:316 | sempre |  |
| chega de fora | window.__acnDeepLink?.contexto | SacTab.tsx:316 | sempre |  |
| chega de fora | window.__acnDeepLink \|\| e?.detail | SacTab.tsx:450 | sempre |  |
| chega de fora | 'acn:abrir-registro' | SacTab.tsx:453 | sempre |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:534 | se error |  |
| mensagem | '"Garantia" é um tipo do sistema: sem ele a Nova OS deixa de abrir a OS de garantia. Ele não pode ser desativ… | SacTab.tsx:543 | se t.ativo && ehTipoDoSistema(t) |  |
| pergunta | `Desativar o tipo de serviço "${t.nome}"?\n\nEle deixa de aparecer na Nova OS. As OS que já existem não mudam… | SacTab.tsx:544 | t.ativo |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:546 | se error |  |
| link e endereço | irParaEndereco(montarEnderecoDoRegistroDaTela('sac', 'ficha', String(os.garantia_id))) | SacTab.tsx:583 | sempre |  |
| mensagem | 'Não foi possível atualizar a lista de OS agora' + (silencioso ? '; a tela mostra a última leitura' : '') + '… | SacTab.tsx:593 | se error |  |
| atualização periódica | setInterval(() => { if (!document.hidden && abaAtiva === 'os') lerOrdens(true); }, 60000) | SacTab.tsx:603 | sempre |  |
| chega de fora | pend = window.__acnDeepLink | SacTab.tsx:613 | sempre |  |
| chega de fora | window.__acnDeepLink = null | SacTab.tsx:615 | sempre |  |
| chega de fora | 'acn:abrir-registro' | SacTab.tsx:620 | sempre |  |
| link e endereço | useRegistroNoEndereco({ tela: 'sac', tipo: 'os', rotulo: 'a OS', aberto: abaAtiva === 'os' ? (String(resumoOS… | SacTab.tsx:628 | sempre |  |
| mensagem | faltaFicha | SacTab.tsx:673 | se faltaFicha |  |
| mensagem | 'Nome do cliente obrigatório!' | SacTab.tsx:674 | se !form.cliente_nome.trim() |  |
| mensagem | 'Informe o equipamento!' | SacTab.tsx:675 | se !form.equipamento_nome.trim() |  |
| mensagem | equipLista.length > 1 ? `Informe o defeito reclamado do equipamento ${semDefeito + 1}!` : 'Informe o defeito … | SacTab.tsx:678 | se semDefeito >= 0 |  |
| mensagem | 'A previsão de chegada do veículo não pode ser de um dia que já passou. Corrija a data ou deixe em branco se … | SacTab.tsx:687 | se previsaoChegada && previsaoChegada < hojeISO() |  |
| mensagem | `Falha ao enviar a foto "${f.name}": ${motivoDoUltimoEnvio()}\n\nA OS NÃO foi aberta: corrija e tente de novo… | SacTab.tsx:699 | se !url |  |
| mensagem | `Falha ao enviar o documento "${f.name}": ${motivoDoUltimoEnvio()}\n\nA OS NÃO foi aberta: corrija e tente de… | SacTab.tsx:705 | se !result |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) + parcial() | SacTab.tsx:787 | se error.code !== '23505' |  |
| mensagem | 'Não foi possível gerar número único. Tente novamente.' + parcial() | SacTab.tsx:790 | se !osData |  |
| mensagem | `A OS ${numero} foi aberta, mas ${falhasDemanda.join(' e ')}. Avise o PCP ou a TI: a OS existe e precisa dess… | SacTab.tsx:853 | se falhasDemanda.length |  |
| mensagem | 'Informe o valor do orçamento!' | SacTab.tsx:872 | se !orcForm.valor |  |
| mensagem | 'Erro ao enviar o orçamento: ' + explicarErroDoBanco(error) | SacTab.tsx:882 | se error |  |
| mensagem | 'Informe o nome do aprovador!' | SacTab.tsx:888 | se !aprovForm.nome.trim() |  |
| mensagem | 'Assinatura obrigatória!' | SacTab.tsx:889 | se !aprovForm.sig |  |
| mensagem | 'Falha ao enviar a assinatura: ' + motivoDoUltimoEnvio() + '\n\nA aprovação NÃO foi registrada: tente de novo… | SacTab.tsx:893 | se !url |  |
| mensagem | 'Erro ao registrar a aprovação: ' + explicarErroDoBanco(error) | SacTab.tsx:905 | se error |  |
| mensagem | `A OS ${modalAprov!.numero_os} foi aprovada, mas a demanda de execução para o Laboratório não foi criada (${e… | SacTab.tsx:925 | se errDem |  |
| mensagem | 'Informe o motivo!' | SacTab.tsx:932 | se !reprForm.motivo.trim() |  |
| mensagem | 'Erro ao registrar a reprovação: ' + explicarErroDoBanco(error) | SacTab.tsx:942 | se error |  |
| mensagem | 'Assinatura obrigatória!' | SacTab.tsx:951 | se !sig |  |
| mensagem | 'Falha ao enviar a assinatura: ' + motivoDoUltimoEnvio() + '\n\nA entrega NÃO foi registrada: tente de novo.' | SacTab.tsx:954 | se !assinatura |  |
| mensagem | `Falha ao enviar a foto "${f.name}": ${motivoDoUltimoEnvio()}\n\nA entrega NÃO foi registrada: corrija e tent… | SacTab.tsx:958 | se !u |  |
| mensagem | 'Informe o nome de quem retirou!' | SacTab.tsx:965 | se !saidaForm.nome.trim() |  |
| mensagem | 'Erro ao registrar a entrega: ' + explicarErroDoBanco(error) | SacTab.tsx:977 | se error |  |
| mensagem | 'Erro ao salvar os itens da cotação: ' + explicarErroDoBanco(error) | SacTab.tsx:993 | se error |  |
| mensagem | 'Erro ao enviar a cotação: ' + explicarErroDoBanco(error) | SacTab.tsx:1009 | se error |  |
| mensagem | 'Informe o nome de quem aprovou!' | SacTab.tsx:1019 | se !aprovCotacaoNome.trim() |  |
| mensagem | 'Erro ao registrar a aprovação: ' + explicarErroDoBanco(error) | SacTab.tsx:1029 | se error |  |
| pergunta | 'Motivo da recusa (opcional):' | SacTab.tsx:1035 | sempre |  |
| mensagem | 'Erro ao registrar a recusa: ' + explicarErroDoBanco(error) | SacTab.tsx:1044 | se error |  |
| mensagem | 'Erro ao registrar o aceite: ' + explicarErroDoBanco(error) | SacTab.tsx:1055 | se error |  |
| pergunta | 'Confirmar: cliente não aceitou a data e OS voltará para Produção redefinir?' | SacTab.tsx:1062 | sempre |  |
| mensagem | 'Erro ao devolver a OS para a Produção: ' + explicarErroDoBanco(error) | SacTab.tsx:1070 | se error |  |
| pergunta | `Confirmar aprovação do orçamento de manutenção pelo cliente — ${os.numero_os}?` | SacTab.tsx:1079 | sempre |  |
| mensagem | 'Erro ao registrar a aprovação: ' + explicarErroDoBanco(error) | SacTab.tsx:1087 | se error |  |
| mensagem | 'Adicione ao menos um item!' | SacTab.tsx:1097 | se !orcProdItens.length |  |
| mensagem | 'Erro ao salvar o orçamento: ' + explicarErroDoBanco(error) | SacTab.tsx:1108 | se error |  |
| mensagem | 'Erro ao enviar para o Fiscal: ' + explicarErroDoBanco(error) | SacTab.tsx:1127 | se error |  |
| mensagem | 'A OS já não está esperando o envio ao Fiscal (outra pessoa pode ter enviado). A lista foi atualizada.' | SacTab.tsx:1128 | se !gravadas?.length |  |
| mensagem | 'Informe o nome de quem recebeu o veículo!' | SacTab.tsx:1142 | se !nome |  |
| mensagem | 'Erro ao registrar a entrega do veículo: ' + explicarErroDoBanco(error) | SacTab.tsx:1156 | se error |  |
| mensagem | 'A OS já não está esperando a entrega (outra pessoa pode ter entregado). A lista foi atualizada.' | SacTab.tsx:1157 | se !gravadas?.length |  |
| mensagem | `Falha ao enviar o arquivo "${f.name}": ${motivoDoUltimoEnvio()}\n\nNenhum arquivo foi anexado: corrija e ten… | SacTab.tsx:1181 | se !result |  |
| mensagem | 'Erro ao anexar os arquivos: ' + explicarErroDoBanco(error) | SacTab.tsx:1189 | se error |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1198 | se error |  |
| pergunta | pergunta | SacTab.tsx:1213 | se os.empresa |  |
| pergunta | pergunta | SacTab.tsx:1214 | sempre |  |
| mensagem | 'Erro ao salvar a empresa: ' + explicarErroDoBanco(error) | SacTab.tsx:1217 | se error |  |
| aviso ou selo | Lote | SacTab.tsx:1266 | sempre |  |
| aviso ou selo | × | SacTab.tsx:1269 | sempre |  |
| botão ou clique | Botao: Fechar o lote Abrir o lote [onClick={() => setLotesAbertos(s => { const n = new Set(s); if (n.h…] | SacTab.tsx:1270 | sempre |  |
| botão ou clique | Botao: Registrar atendimento já realizado [onClick={() => abrirRegistroDeAtendimento(item.oss.find((x) => pod… | SacTab.tsx:1276 | item.oss.some((x) => podeRegistrarAtendimentoRealizado(x)) |  |
| botão ou clique | Botao: Passar as OS do lote… [onClick={() => abrirPassagemEmLote(item.oss[0])}] | SacTab.tsx:1281 | passagensEmLote(item.oss).length > 0 |  |
| aviso ou selo | <SeloPvDaOS os={o} /> | SacTab.tsx:1288 | aberto |  |
| aviso ou selo | <SeloTelecomDaOS os={o} /> | SacTab.tsx:1288 | aberto |  |
| botão ou clique | SeloFichaDaOS: [onAbrir={abrirFichaDaOS}] | SacTab.tsx:1288 | aberto |  |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[o.status!] \|\| 'neutro'}> | SacTab.tsx:1290 | aberto |  |
| botão ou clique | Botao: Acompanhamento [onClick={()=>setModalAcomp(os)}] | SacTab.tsx:1318 | sempre |  |
| botão ou clique | Botao: Resolver Revisão ( ) [onClick={()=>{ setOrcProdItens(itensRevisao); setOrcProdModo('edita…] | SacTab.tsx:1335 | se eh E se os.revisao_pendente |  |
| botão ou clique | Botao: Seguir sem cotação [onClick={()=>seguirSemCotacao(os)}] | SacTab.tsx:1344 | se eh E se cotacaoSemSentido(os) |  |
| botão ou clique | Botao: Itens [onClick={()=>{ setLocalItens(Array.isArray(os.itens_cotacao)&&os.it…] | SacTab.tsx:1350 | se eh E se os.status === 'Em Cotação' && !cotacaoSemSentido(os) |  |
| botão ou clique | Botao: Enviar Cotação [onClick={()=>{ if(!(os.itens_cotacao?.length>0)){alert('Adicione os…] | SacTab.tsx:1354 | se eh E se os.status === 'Em Cotação' && !cotacaoSemSentido(os) |  |
| mensagem | 'Adicione os itens antes de enviar!' | SacTab.tsx:1355 | se eh E se os.status === 'Em Cotação' && !cotacaoSemSentido(os) E se !(os.itens_cotacao?.length>0) |  |
| botão ou clique | Botao: Aprovado [onClick={()=>aprovarCotacao(os)}] | SacTab.tsx:1365 | se eh E se os.status === 'Aguardando Aprovação Cliente' E se os.tipo_avaliacao === 'Remota' && !os.data_chegada_veiculo |  |
| botão ou clique | Botao: Recusado [onClick={()=>recusarCotacao(os)}] | SacTab.tsx:1366 | se eh E se os.status === 'Aguardando Aprovação Cliente' E se os.tipo_avaliacao === 'Remota' && !os.data_chegada_veiculo |  |
| botão ou clique | Botao: Ver orçamento [onClick={()=>{ setOrcProdItens(Array.isArray(os.itens_cotacao)?os.i…] | SacTab.tsx:1371 | se eh E se os.status === 'Aguardando Aprovação Cliente' |  |
| botão ou clique | Botao: Editar [onClick={()=>{ setOrcProdItens(Array.isArray(os.itens_cotacao)&&os.…] | SacTab.tsx:1375 | se eh E se os.status === 'Aguardando Aprovação Cliente' |  |
| botão ou clique | Botao: Aprovado [onClick={()=>aprovarOrcamentoPresencial(os)}] | SacTab.tsx:1379 | se eh E se os.status === 'Aguardando Aprovação Cliente' |  |
| botão ou clique | Botao: Recusado [onClick={()=>recusarCotacao(os)}] | SacTab.tsx:1380 | se eh E se os.status === 'Aguardando Aprovação Cliente' |  |
| botão ou clique | Botao: Aceite SAC [onClick={()=>setModalAceiteSAC(os)}] | SacTab.tsx:1387 | se eh E se os.status === 'Aguardando Aceite SAC' |  |
| botão ou clique | Botao: Entrega — assinatura e fotos [onClick={()=>liberarEntregaVeicular(os)}] | SacTab.tsx:1398 | se eh E se os.status === 'Concluído' E osSemCobranca(os) |  |
| botão ou clique | Botao: Enviar ao Fiscal — valor e CPF/CNPJ [onClick={()=>setModalFiscalOS(os)}] | SacTab.tsx:1399 | se eh E se os.status === 'Concluído' E NÃO (osSemCobranca(os)) |  |
| botão ou clique | Botao: Enviar ao Fiscal — informar seriais [onClick={()=>{ const itens = Array.isArray(os.materiais_utilizado… | SacTab.tsx:1404 | se eh E se os.status === 'Aguardando Envio Fiscal' |  |
| botão ou clique | Botao: Entrega — assinatura e fotos [onClick={()=>liberarEntregaVeicular(os)}] | SacTab.tsx:1422 | se eh E se os.status === 'Faturada - Aguardando Entrega' |  |
| botão ou clique | Botao: Reavaliar [onClick={async ()=>{ if(await confirmar(`Reabrir ${os.numero_os}?`)…] | SacTab.tsx:1428 | se eh E se os.status === 'Reprovado' |  |
| pergunta | `Reabrir ${os.numero_os}?` | SacTab.tsx:1429 | se eh E se os.status === 'Reprovado' |  |
| mensagem | 'Erro ao reabrir a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1429 | se eh E se os.status === 'Reprovado' E se await confirmar(`Reabrir ${os.numero_os}?`) E se error |  |
| botão ou clique | Botao: Enviar [onClick={()=>{ setModalOrc(os); setOrcForm({ valor: os.valor_orcame…] | SacTab.tsx:1439 | se os.status === 'Orçamento Pronto' |  |
| botão ou clique | Botao: Aprovar [onClick={()=>{setModalAprov(os);setAprovForm({nome:'',sig:null,data…] | SacTab.tsx:1448 | se os.status === 'Orç. Enviado' |  |
| botão ou clique | Botao: Reprovar [onClick={()=>{setModalRepr(os);setReprForm({motivo:'',data_retirada…] | SacTab.tsx:1449 | se os.status === 'Orç. Enviado' |  |
| botão ou clique | Botao: Reavaliar [onClick={async ()=>{ if(await confirmar(`Reabrir OS ${os.numero_os}…] | SacTab.tsx:1455 | se os.status === 'Reprovado' |  |
| pergunta | `Reabrir OS ${os.numero_os} para novo orçamento?` | SacTab.tsx:1456 | se os.status === 'Reprovado' |  |
| mensagem | 'Erro ao reabrir a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1456 | se os.status === 'Reprovado' E se await confirmar(`Reabrir OS ${os.numero_os} para novo orçamento?`) E se error |  |
| botão ou clique | Botao: Concluir OS [onClick={()=>concluirOsPeloSac(os)}] | SacTab.tsx:1463 | se podeConcluirPeloSac(os) |  |
| botão ou clique | Botao: Entrega — assinatura e fotos [onClick={()=>{setModalSaida(os);setSaidaForm({nome:'',sig:null});se…] | SacTab.tsx:1470 | se os.status === 'Concluído' E osSemCobranca(os) |  |
| botão ou clique | Botao: Enviar ao Fiscal — valor e CPF/CNPJ [onClick={()=>setModalFiscalOS(os)}] | SacTab.tsx:1471 | se os.status === 'Concluído' E NÃO (osSemCobranca(os)) |  |
| botão ou clique | Botao: Entrega — assinatura e fotos [onClick={()=>{setModalSaida(os);setSaidaForm({nome:'',sig:null});se…] | SacTab.tsx:1478 | se os.status === 'Faturada - Aguardando Entrega' |  |
| menu | "Mais ações da OS" | SacTab.tsx:1485 | sempre |  |
| item de menu | 'Responsável' | SacTab.tsx:1486 | oculto=['Entregue','Cancelada'].includes(os.status!) |  |
| item de menu | 'Previsão de chegada' | SacTab.tsx:1488 | oculto=!(os.is_manutencao_veicular && os.tipo_avaliacao !== 'Remota' && !os.data_chegada_veiculo) \|\| ['Entregue','Cancelada'].includes(os.status!) |  |
| item de menu | 'Financeiro' | SacTab.tsx:1491 | sempre |  |
| item de menu | 'Compras' | SacTab.tsx:1493 | sempre |  |
| item de menu | 'Serviço de terceiro' | SacTab.tsx:1495 | oculto=os.status === 'Cancelada' |  |
| item de menu | 'Anexar' | SacTab.tsx:1496 | sempre |  |
| item de menu | 'PDF' | SacTab.tsx:1497 | sempre |  |
| item de menu | 'Entregar sem nota (cortesia)' | SacTab.tsx:1499 | oculto=!(os.status === 'Concluído' && !osSemCobranca(os)) |  |
| item de menu | os.atendimento_setor === 'Telecom' ? 'Tirar a marca do Telecom' : 'Atendimento é do Telecom' | SacTab.tsx:1501 | oculto=['Entregue','Cancelada'].includes(os.status!) |  |
| item de menu | 'Copiar OS' | SacTab.tsx:1502 | sempre |  |
| item de menu | 'Cancelar OS' | SacTab.tsx:1504 | oculto=!podeCancelarOS(os) |  |
| item de menu | 'Passar as OS do lote…' | SacTab.tsx:1507 | oculto=!os.lote_id \|\| ordens.filter((x) => x.lote_id === os.lote_id).length < 2 \|\| !passagensEmLote(ordens.filter((x) => x.lote_id === os.lote_id)).length |  |
| item de menu | m.menu \|\| (m.tipo === 'voltar' ? m.rotulo : `Mover para ${m.para}`) | SacTab.tsx:1508 | sempre |  |
| pergunta | `Concluir a ${os.numero_os}? O serviço foi executado; a OS segue para o Fiscal (botão "Enviar ao Fiscal").` | SacTab.tsx:1518 | sempre |  |
| mensagem | 'Não foi possível concluir a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1523 | se error |  |
| mensagem | `A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada.` | SacTab.tsx:1524 | se !data \|\| data.length === 0 |  |
| mensagem | 'Não foi possível mudar a marca do Telecom: ' + explicarErroDoBanco(error) | SacTab.tsx:1536 | se error |  |
| mensagem | `Não foi possível mudar a marca da ${os.numero_os}: nenhuma linha foi alterada (a OS pode ter sido apagada ou… | SacTab.tsx:1537 | se !data \|\| data.length === 0 |  |
| mensagem | novo ? `A ${os.numero_os} agora aparece na aba Campo do Telecom.` : `A ${os.numero_os} saiu da aba Campo do T… | SacTab.tsx:1539 | sempre |  |
| mensagem | naoPode | SacTab.tsx:1545 | se naoPode |  |
| mensagem | `Não foi possível conferir as demandas da ${os.numero_os} (${explicarErroDoBanco(erroDem)}). A OS NÃO foi can… | SacTab.tsx:1547 | se erroDem |  |
| pergunta | `Por que a ${os.numero_os} será cancelada? (desistência do cliente, OS duplicada, aberta por engano...)\n\nO … | SacTab.tsx:1549 | sempre |  |
| mensagem | 'Informe o motivo do cancelamento.' | SacTab.tsx:1551 | se !String(motivo).trim() |  |
| pergunta | `Cancelar a ${os.numero_os} (${os.status})?\n\nMotivo: ${String(motivo).trim()}` + (abertas.length ? `\n\nHá … | SacTab.tsx:1553 | sempre |  |
| mensagem | 'Não foi possível cancelar a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1557 | se error |  |
| mensagem | `A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada: confira e tente de no… | SacTab.tsx:1558 | se !data \|\| data.length === 0 |  |
| mensagem | `A ${os.numero_os} foi cancelada, mas não foi possível deixar o recado em ${falhas.length} demanda(s): ${falh… | SacTab.tsx:1565 | se falhas.length |  |
| pergunta | `Reabrir a ${os.numero_os} para uma nova avaliação?` | SacTab.tsx:1573 | sempre |  |
| mensagem | 'Não foi possível reabrir a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1576 | se error |  |
| mensagem | `A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada.` | SacTab.tsx:1577 | se !data \|\| data.length === 0 |  |
| mensagem | 'Adicione os itens da cotação antes de enviar (botão "Itens" da OS).' | SacTab.tsx:1596 | se !(os.itens_cotacao?.length > 0) |  |
| mensagem | motivoQueNaoRegistraAtendimento(os) \|\| 'Esta OS não pode ser registrada agora.' | SacTab.tsx:1619 | se !candidatas.some((x) => x.id === os.id) |  |
| pergunta | `Registrar o atendimento ${n > 1 ? `de ${n} OS` : `da ${escolhidas[0].numero_os}`} como JÁ REALIZADO?\n\nFeit… | SacTab.tsx:1625 | sempre |  |
| mensagem | `${feitas.length} OS registrada${feitas.length > 1 ? 's' : ''} como atendimento já realizado e concluída${fei… | SacTab.tsx:1645 | se feitas.length |  |
| mensagem | `Não foi possível registrar: ${falhas.join('; ')}. As outras foram registradas; confira a lista e tente de no… | SacTab.tsx:1647 | se falhas.length |  |
| mensagem | `As OS foram concluídas, mas o recado na demanda do setor não ficou em: ${semRecado.join('; ')}. Avise o seto… | SacTab.tsx:1648 | se semRecado.length |  |
| mensagem | porQueNaoVaiParaAColuna(os, colId as ColunaDoQuadro) | SacTab.tsx:1661 | se !movs.length E se !mesma |  |
| mensagem | 'Não foi possível mover a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1699 | se error |  |
| mensagem | `A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada: confira e tente de no… | SacTab.tsx:1700 | se !data \|\| data.length === 0 |  |
| mensagem | `A ${os.numero_os} foi movida para "${mov.para}", mas não foi possível concluir tudo: ${falhas.join('; ')}. A… | SacTab.tsx:1704 | se falhas.length |  |
| mensagem | 'Nenhuma OS deste lote pode fazer uma passagem em lote agora: o que está com a Produção, a Qualidade ou o Fis… | SacTab.tsx:1714 | se !passagensEmLote(irmas).length |  |
| pergunta | `${cancelando ? 'CANCELAR' : passagem.rotulo} ${n > 1 ? `em ${n} OS` : `na ${escolhidas[0].os.numero_os}`}?\n… | SacTab.tsx:1721 | sempre |  |
| mensagem | `${passagem.rotulo}: ${feitas.length} OS${''} feita${feitas.length > 1 ? 's' : ''} (${feitas.map((o) => o.num… | SacTab.tsx:1750 | se feitas.length |  |
| mensagem | `Não foi possível passar: ${falhas.join('; ')}. As outras foram feitas; confira a lista e tente de novo nas q… | SacTab.tsx:1752 | se falhas.length |  |
| mensagem | `As OS foram passadas, mas o recado ou a demanda do setor não ficou em: ${semEfeito.join('; ')}. Avise o seto… | SacTab.tsx:1753 | se semEfeito.length |  |
| pergunta | `A ${os.numero_os} tem ${lista.length} equipamentos. A cópia traz os ${lista.length} numa OS só, sem serial n… | SacTab.tsx:1766 | se lista.length > 1 |  |
| pergunta | `Quantas OS iguais à ${os.numero_os}? (de 1 a ${MAX_COPIAS_OS}) A Nova OS abre preenchida, uma OS para cada e… | SacTab.tsx:1770 | sempre |  |
| mensagem | `Informe um número de 1 a ${MAX_COPIAS_OS}.` | SacTab.tsx:1778 | se !(quantidade >= 1 && quantidade <= MAX_COPIAS_OS) |  |
| pergunta | `Por que a ${os.numero_os} sai SEM nota fiscal (cortesia)? O motivo fica no histórico e a OS passa a valer co… | SacTab.tsx:1805 | sempre |  |
| mensagem | 'Escreva o motivo: ele fica no histórico da OS.' | SacTab.tsx:1807 | se !String(motivo).trim() |  |
| mensagem | 'Erro ao liberar a OS sem nota: ' + explicarErroDoBanco(error) | SacTab.tsx:1810 | se error |  |
| mensagem | 'A OS já não está "Concluído". A lista foi atualizada.' | SacTab.tsx:1811 | se !data?.length |  |
| pergunta | `A ${os.numero_os} é garantia (sem cobrança): não tem cotação a enviar ao cliente.\n\nSeguir direto para o at… | SacTab.tsx:1819 | sempre |  |
| mensagem | 'Erro ao seguir sem cotação: ' + explicarErroDoBanco(error) | SacTab.tsx:1822 | se error |  |
| mensagem | 'Informe o responsável.' | SacTab.tsx:1830 | se !editRespOSNome.trim() |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1834 | se error |  |
| mensagem | 'A previsão de chegada não pode ser de um dia que já passou.' | SacTab.tsx:1845 | se previsaoNova && previsaoNova < hojeISO() |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1849 | se error |  |
| mensagem | 'Não foi possível salvar: o veículo desta OS já chegou ou a OS mudou. A lista será atualizada.' | SacTab.tsx:1850 | se !data \|\| data.length === 0 |  |
| mensagem | 'Erro ao salvar: ' + explicarErroDoBanco(error) | SacTab.tsx:1867 | se error |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1885 | se error |  |
| pergunta | `Desativar o equipamento "${e.nome}"?\n\nEle deixa de aparecer na Nova OS. As OS que já existem não mudam.` | SacTab.tsx:1891 | e.ativo |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1893 | se error |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1900 | se error |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1908 | se error |  |
| pergunta | `Desativar a categoria "${c.nome}"?\n\nEla deixa de aparecer na Nova OS. As OS que já existem não mudam.` + (… | SacTab.tsx:1914 | c.ativo |  |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1916 | se error |  |
| mensagem | 'Erro ao gravar o chamado: ' + explicarErroDoBanco(error) | SacTab.tsx:1947 | se error |  |
| pergunta | `O que foi feito no chamado de ${c.nome_solicitante \|\| 'cliente'} (${c.chassi})? Escreva a solução ou o núm… | SacTab.tsx:1955 | sempre |  |
| mensagem | 'Escreva o que foi feito: a nota é obrigatória para concluir o chamado.' | SacTab.tsx:1957 | se !String(nota).trim() |  |
| link e endereço | irParaEndereco(montarEnderecoDaAba('sac', [id]), { substituir: true }) | SacTab.tsx:1973 | se naFicha |  |
| aba ou filtro | Abas {ABAS_DO_SAC} | SacTab.tsx:1991 | NÃO (abaAtiva === 'garantia') |  |
| campo | select "Status do chamado" | SacTab.tsx:2007 | abaAtiva === 'chamados_nfc' |  |
| botão ou clique | Botao: Atualizar [onClick={()=>carregarChamadosNfc()}] | SacTab.tsx:2014 | abaAtiva === 'chamados_nfc' |  |
| link | {`tel:${c.contato_telefone}`} | SacTab.tsx:2039 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E c.contato_telefone |  |
| aviso ou selo | <Selo familia={familia}> | SacTab.tsx:2043 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) |  |
| aviso ou selo | Aberto há dias | SacTab.tsx:2063 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E (c.status === 'Aberto' \|\| c.status === 'Em Atendimento') E chamadoEsquecido(c) |  |
| botão ou clique | Botao: Atender [onClick={()=>atualizarStatusNfc(c.id,'Em Atendimento')}] | SacTab.tsx:2070 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E c.status === 'Aberto' |  |
| botão ou clique | Botao: Concluir [onClick={()=>concluirChamadoNfc(c)}] | SacTab.tsx:2073 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E c.status === 'Em Atendimento' |  |
| botão ou clique | Botao: Abrir OS [onClick={()=>abrirNovaOsDoChamado(c)}] | SacTab.tsx:2075 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E (c.status === 'Aberto' \|\| c.status === 'Em Atendimento') |  |
| botão ou clique | Botao: Notas [onClick={()=>setModalNfc(c)}] | SacTab.tsx:2076 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) |  |
| botão ou clique | div: Chamado NFC — ` · ${telefoneParaMostrar(modalNfc.contato_telefone)}` ` · ${modalNfc.orgao_cliente}` Nota… | SacTab.tsx:2087 | abaAtiva === 'chamados_nfc' E modalNfc |  |
| botão ou clique | Botao: "Fechar" [onClick={()=>setModalNfc(null)}] | SacTab.tsx:2091 | abaAtiva === 'chamados_nfc' E modalNfc |  |
| campo | textarea "Registre aqui as ações tomadas..." | SacTab.tsx:2108 | abaAtiva === 'chamados_nfc' E modalNfc |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalNfc(null)}] | SacTab.tsx:2114 | abaAtiva === 'chamados_nfc' E modalNfc |  |
| botão ou clique | Botao: Salvar Notas [onClick={async()=>{ const notas=(document.getElementById('nfc-notas…] | SacTab.tsx:2115 | abaAtiva === 'chamados_nfc' E modalNfc |  |
| mensagem | 'Notas salvas!' | SacTab.tsx:2117 | abaAtiva === 'chamados_nfc' E modalNfc E se await atualizarStatusNfc(modalNfc.id, modalNfc.status!, notas) |  |
| aba ou filtro | Chips {[ { id:'equipamentos', rotulo:'Equipamentos' }, { id:'categorias', rotulo:'Categorias (Tipo Projeto)' … | SacTab.tsx:2136 | abaAtiva === 'cadastros' |  |
| campo | input "Nome do equipamento..." | SacTab.tsx:2148 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' |  |
| botão ou clique | Botao: Adicionar [onClick={salvarEquipamentoCad}] | SacTab.tsx:2151 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' |  |
| coluna | Nome | SacTab.tsx:2155 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' |  |
| coluna | Status | SacTab.tsx:2155 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' |  |
| coluna | Ação | SacTab.tsx:2155 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' |  |
| aviso ou selo | Ativo Inativo | SacTab.tsx:2161 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' |  |
| botão ou clique | Botao: Desativar Ativar [onClick={()=>toggleEquipamento(e)}] | SacTab.tsx:2163 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' |  |
| campo | input "Ex: Serviço de Emergência..." | SacTab.tsx:2180 | abaAtiva === 'cadastros' E abaCad === 'categorias' |  |
| campo | input | SacTab.tsx:2184 | abaAtiva === 'cadastros' E abaCad === 'categorias' |  |
| botão ou clique | Botao: Adicionar [onClick={salvarCategoria}] | SacTab.tsx:2188 | abaAtiva === 'cadastros' E abaCad === 'categorias' |  |
| coluna | Nome | SacTab.tsx:2192 | abaAtiva === 'cadastros' E abaCad === 'categorias' |  |
| coluna | Despesas de Campo | SacTab.tsx:2192 | abaAtiva === 'cadastros' E abaCad === 'categorias' |  |
| coluna | Status | SacTab.tsx:2192 | abaAtiva === 'cadastros' E abaCad === 'categorias' |  |
| coluna | Ações | SacTab.tsx:2192 | abaAtiva === 'cadastros' E abaCad === 'categorias' |  |
| campo | input {editCat.nome} | SacTab.tsx:2199 | abaAtiva === 'cadastros' E abaCad === 'categorias' E editCat?.id === c.id |  |
| campo | input | SacTab.tsx:2205 | abaAtiva === 'cadastros' E abaCad === 'categorias' E editCat?.id === c.id |  |
| aviso ou selo | SIM | SacTab.tsx:2210 | abaAtiva === 'cadastros' E abaCad === 'categorias' E NÃO (editCat?.id === c.id) E c.tem_despesas |  |
| aviso ou selo | Ativa Inativa | SacTab.tsx:2214 | abaAtiva === 'cadastros' E abaCad === 'categorias' |  |
| botão ou clique | Botao: Salvar [onClick={salvarEdicaoCategoria}] | SacTab.tsx:2219 | abaAtiva === 'cadastros' E abaCad === 'categorias' E editCat?.id === c.id |  |
| botão ou clique | Botao: Cancel [onClick={()=>setEditCat(null)}] | SacTab.tsx:2220 | abaAtiva === 'cadastros' E abaCad === 'categorias' E editCat?.id === c.id |  |
| botão ou clique | Botao: Editar [onClick={()=>setEditCat({...c})}] | SacTab.tsx:2223 | abaAtiva === 'cadastros' E abaCad === 'categorias' E NÃO (editCat?.id === c.id) |  |
| botão ou clique | Botao: Desativar Ativar [onClick={()=>toggleCategoria(c)}] | SacTab.tsx:2225 | abaAtiva === 'cadastros' E abaCad === 'categorias' |  |
| campo | input "Nome do tipo de serviço..." | SacTab.tsx:2241 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' |  |
| botão ou clique | Botao: Adicionar [onClick={salvarTipoServico}] | SacTab.tsx:2244 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' |  |
| coluna | Nome | SacTab.tsx:2248 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' |  |
| coluna | Status | SacTab.tsx:2248 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' |  |
| coluna | Ação | SacTab.tsx:2248 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' |  |
| aviso ou selo | Ativo Inativo | SacTab.tsx:2254 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' |  |
| aviso ou selo | Tipo do sistema | SacTab.tsx:2257 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' E t.ativo && ehTipoDoSistema(t) |  |
| botão ou clique | Botao: Desativar Ativar [onClick={()=>toggleTipoServico(t)}] | SacTab.tsx:2258 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' E NÃO (t.ativo && ehTipoDoSistema(t)) |  |
| aba ou filtro | Chips {[ { id: 'lista', rotulo: 'Lista', icone: mdiFormatListBulleted }, { id: 'kanban', rotulo: 'Kanban', ic… | SacTab.tsx:2278 | abaAtiva === 'os' |  |
| botão ou clique | Botao: Menos colunas Mais colunas [onClick={alternarColunasDeTempo}] | SacTab.tsx:2283 | abaAtiva === 'os' E visaoOS === 'lista' |  |
| botão ou clique | Botao: Atualizar [onClick={() => lerOrdens(true)}] | SacTab.tsx:2284 | abaAtiva === 'os' E disabled={atualizando} |  |
| botão ou clique | Botao: Nova OS [onClick={()=>{setForm({...FORM_VAZIO});setFotosEntradaFiles([]);set…] | SacTab.tsx:2285 | abaAtiva === 'os' |  |
| botão ou clique | Botao: Como a OS caminha [onClick={alternarLegenda}] | SacTab.tsx:2295 | abaAtiva === 'os' |  |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[s] \|\| 'neutro'}> | SacTab.tsx:2302 | abaAtiva === 'os' E legendaAberta |  |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos' }, ...QUEM_AGE.map(q => ({ id: q, rotulo: `${q} (${r.porQuem[q].total}… | SacTab.tsx:2319 | abaAtiva === 'os' |  |
| aviso ou selo | OS esperam o SAC há dias ou mais. A mais parada é a ( ), há dias. | SacTab.tsx:2322 | abaAtiva === 'os' E paradasDoSac.length > 0 |  |
| botão ou clique | Botao: Ver na lista [onClick={() => { setFiltroQuem('SAC'); setFiltroParada(String(PRAZO…] | SacTab.tsx:2322 | abaAtiva === 'os' E paradasDoSac.length > 0 |  |
| coluna | OS | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 |  |
| coluna | Cliente | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 |  |
| coluna | Etapa | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 |  |
| coluna | O que fazer | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 |  |
| coluna | Na etapa há | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 |  |
| botão ou clique | tr: — — `${x.dias} dia${x.dias === 1 ? '' : 's'}` [onClick={() => setResumoOS(x.os)} onKeyDown={e => { if (e.… | SacTab.tsx:2332 | abaAtiva === 'os' E r.doSac.length > 0 |  |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[x.os.status!] \|\| 'neutro'}> | SacTab.tsx:2336 | abaAtiva === 'os' E r.doSac.length > 0 |  |
| botão ou clique | Botao: Ver todas na lista [onClick={() => { setFiltroQuem('SAC'); trocarVisaoOS('lista'); }}] | SacTab.tsx:2343 | abaAtiva === 'os' E r.doSac.length > 0 E r.doSac.length > 3 |  |
| campo | input "Buscar OS / cliente / equip." | SacTab.tsx:2352 | abaAtiva === 'os' |  |
| campo | select "Status da OS" | SacTab.tsx:2354 | abaAtiva === 'os' |  |
| campo | select "Tipo de serviço" | SacTab.tsx:2358 | abaAtiva === 'os' |  |
| campo | select "Presencial ou remota" | SacTab.tsx:2363 | abaAtiva === 'os' |  |
| campo | select "Empresa da OS" | SacTab.tsx:2369 | abaAtiva === 'os' |  |
| campo | select "OS parada há mais de" | SacTab.tsx:2374 | abaAtiva === 'os' |  |
| botão ou clique | Botao: Limpar [onClick={()=>{setFiltroStatus('');setFiltroTipo('');setFiltroAvalia…] | SacTab.tsx:2378 | abaAtiva === 'os' |  |
| aviso ou selo | OS reprovada(s) ficam fora do quadro — estão na lista, no filtro de status. | SacTab.tsx:2385 | abaAtiva === 'os' E visaoOS === 'kanban' E reprovadasFiltradas > 0 |  |
| botão ou clique | Botao: Ver na lista [onClick={() => { setFiltroStatus('Reprovado'); trocarVisaoOS('lista…] | SacTab.tsx:2385 | abaAtiva === 'os' E visaoOS === 'kanban' E reprovadasFiltradas > 0 |  |
| aviso ou selo | OS cancelada(s) ficam fora do quadro e da lista — estão no filtro de status "Cancelada". | SacTab.tsx:2390 | abaAtiva === 'os' E visaoOS === 'kanban' E canceladasFora > 0 |  |
| botão ou clique | Botao: Ver na lista [onClick={() => { setFiltroStatus(STATUS_OS_CANCELADA); trocarVisaoO…] | SacTab.tsx:2390 | abaAtiva === 'os' E visaoOS === 'kanban' E canceladasFora > 0 |  |
| arrastar | div: Nenhuma OS lote · Abertura Prazo orç. [onDragOver={e => { if (arrastandoId) { e.preventDefault(); if (co… | SacTab.tsx:2400 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) |  |
| aviso ou selo | <Selo familia={col.familia} ponto={false}> | SacTab.tsx:2405 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) |  |
| arrastar | div: · Abertura Prazo orç. [onDragStart={e => { setArrastandoId(o.id); e.dataTransfer.effectAllowed… onClick=… | SacTab.tsx:2413 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) |  |
| aviso ou selo | <SeloPvDaOS os={o} /> | SacTab.tsx:2422 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) |  |
| aviso ou selo | <SeloTelecomDaOS os={o} /> | SacTab.tsx:2422 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) |  |
| botão ou clique | SeloFichaDaOS: [onAbrir={abrirFichaDaOS}] | SacTab.tsx:2422 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) |  |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[o.status!] \|\| 'neutro'}> | SacTab.tsx:2427 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) |  |
| coluna | Nº OS | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| coluna | Tipo | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| coluna | Atendimento | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| coluna | Equipamento | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| coluna | Cliente | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| coluna | Abertura | SacTab.tsx:2457 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| coluna | Prazo do orçamento | SacTab.tsx:2457 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| coluna | Valor | SacTab.tsx:2457 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| coluna | Tempo do orçamento | SacTab.tsx:2458 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E colunasDeTempo |  |
| coluna | Tempo da execução | SacTab.tsx:2458 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E colunasDeTempo |  |
| coluna | Status | SacTab.tsx:2458 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| coluna | Ações | SacTab.tsx:2458 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| aviso ou selo | <SeloPvDaOS os={o} /> | SacTab.tsx:2471 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| aviso ou selo | <SeloTelecomDaOS os={o} /> | SacTab.tsx:2471 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| botão ou clique | SeloFichaDaOS: [onAbrir={abrirFichaDaOS}] | SacTab.tsx:2471 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| aviso ou selo | Lote | SacTab.tsx:2472 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E o.lote_id |  |
| aviso ou selo | sem cobrança | SacTab.tsx:2475 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E osSemCobranca(o) && o.tipo_servico !== 'Garantia' |  |
| aviso ou selo | Remota | SacTab.tsx:2476 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E o.tipo_avaliacao==='Remota' |  |
| aviso ou selo | Presencial | SacTab.tsx:2476 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E NÃO (o.tipo_avaliacao==='Remota') E o.tipo_avaliacao==='Presencial' |  |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[o.status!] \|\| 'neutro'}> | SacTab.tsx:2515 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) |  |
| janela ou peça | PassagemEmLoteModal: [onClose={() => setPassagemLote(null)}] | SacTab.tsx:2531 | abaAtiva === 'os' E passagemLote |  |
| janela ou peça | RegistrarAtendimentoModal: [onClose={() => setRegistroAtend(null)}] | SacTab.tsx:2532 | abaAtiva === 'os' E registroAtend |  |
| janela | "modal-overlay" | SacTab.tsx:2538 | abaAtiva === 'os' E modalNova |  |
| botão ou clique | Botao: "Fechar" [onClick={()=>setModalNova(false)}] | SacTab.tsx:2547 | abaAtiva === 'os' E modalNova |  |
| campo | input | SacTab.tsx:2558 | abaAtiva === 'os' E modalNova |  |
| campo | input | SacTab.tsx:2570 | abaAtiva === 'os' E modalNova |  |
| aba ou filtro | Chips {EMPRESAS_OS.map(emp => ({ id: emp, rotulo: emp }))} | SacTab.tsx:2578 | abaAtiva === 'os' E modalNova |  |
| campo | select {form.tipo_servico} | SacTab.tsx:2585 | abaAtiva === 'os' E modalNova |  |
| campo | select {form.tipo_projeto} | SacTab.tsx:2596 | abaAtiva === 'os' E modalNova |  |
| botão ou clique | Botao: novo [onClick={()=>setModalNovoEquip(true)}] | SacTab.tsx:2604 | abaAtiva === 'os' E modalNova |  |
| campo | select {form.equipamento_nome} | SacTab.tsx:2606 | abaAtiva === 'os' E modalNova |  |
| campo | input {form.quantidade} | SacTab.tsx:2614 | abaAtiva === 'os' E modalNova |  |
| botão ou clique | Botao: Trocar [onClick={()=>setForm(f=>({...f,garantia_id:null,cobranca:'' as cons…] | SacTab.tsx:2628 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E form.garantia_id |  |
| aba ou filtro | Chips {[{ id: 'garantia', rotulo: ROTULOS_COBRANCA.garantia }, { id: 'cobrada', rotulo: ROTULOS_COBRANCA.cobr… | SacTab.tsx:2632 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E form.garantia_id |  |
| aviso ou selo | A ficha diz que quem executa é um terceiro ( ) : esta OS fica com o SAC e não entra na fila da Adaptação (o v… | SacTab.tsx:2641 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E form.garantia_id E form.quem_executa === QUEM_EXECUTA_TERCEIRO |  |
| aviso ou selo | Não foi possível ler os atendimentos de garantia ( ). | SacTab.tsx:2651 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={()=>setFichas({ lista: [], erro: '', carregando: false, li…] | SacTab.tsx:2651 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.erro |  |
| aviso ou selo | Nenhum atendimento de garantia liberado para gerar OS. Abra ou conduza a ficha na aba Garantia (a avaliação t… | SacTab.tsx:2653 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.lida && !fichas.erro && fichas.lista.length === 0 |  |
| botão ou clique | Botao: Abrir a aba Garantia [onClick={()=>{ setModalNova(false); setAbaAtiva('garantia'); }}] | SacTab.tsx:2653 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.lida && !fichas.erro && fichas.lista.length === 0 |  |
| campo | select "Atendimento de garantia" | SacTab.tsx:2658 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.lista.length > 0 |  |
| campo | input | SacTab.tsx:2675 | abaAtiva === 'os' E modalNova E equipLista.length > 1 |  |
| aviso ou selo | # | SacTab.tsx:2683 | abaAtiva === 'os' E modalNova E equipLista.length > 1 |  |
| campo | input {eq.marca} | SacTab.tsx:2690 | abaAtiva === 'os' E modalNova |  |
| campo | SelectVeiculo "Procure o veículo (marca, modelo ou ano)" | SacTab.tsx:2698 | abaAtiva === 'os' E modalNova E (form.is_veiculo \|\| isVeicular(form.tipo_projeto)) |  |
| campo | input {eq.modelo} | SacTab.tsx:2702 | abaAtiva === 'os' E modalNova E NÃO ((form.is_veiculo \|\| isVeicular(form.tipo_projeto))) |  |
| campo | input {eq.chassi} | SacTab.tsx:2709 | abaAtiva === 'os' E modalNova E (form.is_veiculo \|\| isVeicular(form.tipo_projeto)) |  |
| campo | input {eq.numero_serie} | SacTab.tsx:2715 | abaAtiva === 'os' E modalNova E NÃO ((form.is_veiculo \|\| isVeicular(form.tipo_projeto))) |  |
| campo | textarea {eq.defeito} | SacTab.tsx:2722 | abaAtiva === 'os' E modalNova |  |
| campo | MencaoTextarea "Observações adicionais... @Nome para mencionar alguém" | SacTab.tsx:2732 | abaAtiva === 'os' E modalNova |  |
| campo | ClienteAutocomplete {form.cliente_nome} | SacTab.tsx:2742 | abaAtiva === 'os' E modalNova |  |
| campo | input {form.empresa_orgao} | SacTab.tsx:2748 | abaAtiva === 'os' E modalNova |  |
| campo | input {form.cpf_cnpj} | SacTab.tsx:2750 | abaAtiva === 'os' E modalNova |  |
| campo | input {form.endereco} | SacTab.tsx:2754 | abaAtiva === 'os' E modalNova |  |
| campo | CampoTelefone | SacTab.tsx:2756 | abaAtiva === 'os' E modalNova |  |
| campo | input {form.email} | SacTab.tsx:2758 | abaAtiva === 'os' E modalNova |  |
| campo | input {form.prazo_orcamento} | SacTab.tsx:2768 | abaAtiva === 'os' E modalNova E form.tipo_servico !== 'Garantia' |  |
| campo | input {form.data_prevista_entrega} | SacTab.tsx:2773 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' |  |
| campo | input {form.previsao_chegada_veiculo} | SacTab.tsx:2778 | abaAtiva === 'os' E modalNova E (form.is_veiculo \|\| isVeicular(form.tipo_projeto)) && form.tipo_avaliacao !== 'Remota' && !(form.tipo_servico === 'Garantia' && form.quem_executa === QUEM_EXECUTA_TERCEIRO) |  |
| campo | CampoMoeda "0,00" | SacTab.tsx:2791 | abaAtiva === 'os' E modalNova E hasDespesas |  |
| campo | CampoMoeda "0,00" | SacTab.tsx:2794 | abaAtiva === 'os' E modalNova E hasDespesas |  |
| campo | CampoMoeda "0,00" | SacTab.tsx:2797 | abaAtiva === 'os' E modalNova E hasDespesas |  |
| aviso ou selo | Total: R$ , . 0 , . 0 , . 0 pt-BR | SacTab.tsx:2800 | abaAtiva === 'os' E modalNova E hasDespesas |  |
| campo | input {v} | SacTab.tsx:2825 | abaAtiva === 'os' E modalNova E form.is_veiculo E NÃO (form.tipo_servico === 'Garantia' && (form.cobranca \|\| 'garantia') === 'garantia') |  |
| campo | input | SacTab.tsx:2841 | abaAtiva === 'os' E modalNova E form.is_veiculo |  |
| aviso ou selo | A OS será encaminhada automaticamente para o Laboratório para diagnóstico e elaboração do orçamento. | SacTab.tsx:2853 | abaAtiva === 'os' E modalNova E !form.is_veiculo && form.tipo_servico !== 'Garantia' && !form._viagem_id |  |
| aviso ou selo | Garantia é aprovada automaticamente . O Laboratório receberá a OS para execução direta. | SacTab.tsx:2856 | abaAtiva === 'os' E modalNova E !form.is_veiculo && form.tipo_servico === 'Garantia' |  |
| campo | input "Ex: Carregador, Manual, Cabo USB..." | SacTab.tsx:2873 | abaAtiva === 'os' E modalNova |  |
| botão ou clique | Botao: Add [onClick={()=>{ if(acessInput.trim()){ setForm(f=>({...f,acessorios:…] | SacTab.tsx:2876 | abaAtiva === 'os' E modalNova |  |
| campo | input | SacTab.tsx:2884 | abaAtiva === 'os' E modalNova E NÃO (form.acessorios.length === 0) |  |
| botão ou clique | Botao: "Remover acessório" [onClick={async ()=>{ if (!await confirmarRemocao('o acessório "' + …] | SacTab.tsx:2887 | abaAtiva === 'os' E modalNova E NÃO (form.acessorios.length === 0) |  |
| pergunta | 'o acessório "' + a.descricao + '"' | SacTab.tsx:2888 | abaAtiva === 'os' E modalNova E NÃO (form.acessorios.length === 0) |  |
| campo | input | SacTab.tsx:2901 | abaAtiva === 'os' E modalNova |  |
| campo | input | SacTab.tsx:2907 | abaAtiva === 'os' E modalNova |  |
| campo | input "Pode ser diferente do cliente" | SacTab.tsx:2919 | abaAtiva === 'os' E modalNova E !(form.tipo_servico === 'Garantia' && (form.cobranca \|\| 'garantia') === 'garantia') |  |
| campo | input {form.razao_social_faturamento} | SacTab.tsx:2922 | abaAtiva === 'os' E modalNova E !(form.tipo_servico === 'Garantia' && (form.cobranca \|\| 'garantia') === 'garantia') |  |
| campo | input {form.endereco_faturamento} | SacTab.tsx:2926 | abaAtiva === 'os' E modalNova E !(form.tipo_servico === 'Garantia' && (form.cobranca \|\| 'garantia') === 'garantia') |  |
| campo | CampoMoeda "0,00" | SacTab.tsx:2935 | abaAtiva === 'os' E modalNova |  |
| campo | CampoMoeda "0,00" | SacTab.tsx:2938 | abaAtiva === 'os' E modalNova |  |
| aviso ou selo | Esta OS nasce ligada à viagem « sem título ». Ela não abre demanda no Laboratório: o técnico leva a OS impres… | SacTab.tsx:2944 | abaAtiva === 'os' E modalNova E form._viagem_id |  |
| botão ou clique | Botao: Remover [onClick={()=>{setForm(f=>({...f,crm_oportunidade_id:null,_crm_titul…] | SacTab.tsx:2953 | abaAtiva === 'os' E modalNova E form.crm_oportunidade_id |  |
| campo | input "Buscar oportunidade CRM para vincular..." | SacTab.tsx:2960 | abaAtiva === 'os' E modalNova E NÃO (form.crm_oportunidade_id) |  |
| botão ou clique | div: — [onClick={()=>{setForm(f=>({...f,crm_oportunidade_id:c.id,_crm_titul…] | SacTab.tsx:2980 | abaAtiva === 'os' E modalNova E NÃO (form.crm_oportunidade_id) E crmSugestoes.length > 0 |  |
| botão ou clique | Botao: Salvando... ABRIR OS [onClick={criarOS}] | SacTab.tsx:2998 | abaAtiva === 'os' E modalNova E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalNova(false)}] | SacTab.tsx:2999 | abaAtiva === 'os' E modalNova |  |
| janela | "modal-overlay" | SacTab.tsx:3010 | abaAtiva === 'os' E modalOrc |  |
| aviso ou selo | Diagnóstico do Lab: | SacTab.tsx:3018 | abaAtiva === 'os' E modalOrc E modalOrc.observacoes_lab |  |
| campo | CampoMoeda "Ex: 1.500,00" | SacTab.tsx:3022 | abaAtiva === 'os' E modalOrc |  |
| campo | textarea "Ex: 50% entrada + 50% na retirada" | SacTab.tsx:3027 | abaAtiva === 'os' E modalOrc |  |
| botão ou clique | Botao: ENVIAR AO CLIENTE [onClick={enviarOrcamento}] | SacTab.tsx:3033 | abaAtiva === 'os' E modalOrc |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalOrc(null)}] | SacTab.tsx:3034 | abaAtiva === 'os' E modalOrc |  |
| janela | "modal-overlay" | SacTab.tsx:3042 | abaAtiva === 'os' E modalAprov |  |
| aviso ou selo | Valor: &nbsp;\|&nbsp; Condições: — | SacTab.tsx:3048 | abaAtiva === 'os' E modalAprov |  |
| campo | input {aprovForm.nome} | SacTab.tsx:3054 | abaAtiva === 'os' E modalAprov |  |
| campo | input {aprovForm.data_entrega} | SacTab.tsx:3059 | abaAtiva === 'os' E modalAprov |  |
| botão ou clique | Botao: Limpar [onClick={()=>setAprovForm(f=>({...f,sig:null}))}] | SacTab.tsx:3067 | abaAtiva === 'os' E modalAprov E aprovForm.sig |  |
| botão ou clique | Botao: CONFIRMAR APROVAÇÃO [onClick={salvarAprovacao}] | SacTab.tsx:3073 | abaAtiva === 'os' E modalAprov |  |
| botão ou clique | Botao: REPROVAR [onClick={()=>{setModalRepr(modalAprov);setReprForm({motivo:'',data_…] | SacTab.tsx:3074 | abaAtiva === 'os' E modalAprov |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalAprov(null)}] | SacTab.tsx:3075 | abaAtiva === 'os' E modalAprov |  |
| janela | "modal-overlay" | SacTab.tsx:3083 | abaAtiva === 'os' E modalRepr |  |
| campo | textarea {reprForm.motivo} | SacTab.tsx:3091 | abaAtiva === 'os' E modalRepr |  |
| campo | input {reprForm.data_retirada} | SacTab.tsx:3096 | abaAtiva === 'os' E modalRepr |  |
| campo | input {reprForm.nome_retirada} | SacTab.tsx:3101 | abaAtiva === 'os' E modalRepr |  |
| botão ou clique | Botao: CONFIRMAR REPROVAÇÃO [onClick={reprovar}] | SacTab.tsx:3106 | abaAtiva === 'os' E modalRepr |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalRepr(null)}] | SacTab.tsx:3107 | abaAtiva === 'os' E modalRepr |  |
| janela | "modal-overlay" | SacTab.tsx:3117 | abaAtiva === 'os' E modalEntregaVeic |  |
| aviso ou selo | Cliente: Veículo: — | SacTab.tsx:3123 | abaAtiva === 'os' E modalEntregaVeic |  |
| campo | input "Nome completo do receptor" | SacTab.tsx:3131 | abaAtiva === 'os' E modalEntregaVeic |  |
| campo | input | SacTab.tsx:3137 | abaAtiva === 'os' E modalEntregaVeic |  |
| botão ou clique | Botao: Limpar [onClick={()=>setSaidaForm(f=>({...f,sig:null}))}] | SacTab.tsx:3145 | abaAtiva === 'os' E modalEntregaVeic E saidaForm.sig |  |
| botão ou clique | Botao: Confirmar Entrega [onClick={confirmarEntregaVeicular}] | SacTab.tsx:3151 | abaAtiva === 'os' E modalEntregaVeic |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalEntregaVeic(null)}] | SacTab.tsx:3152 | abaAtiva === 'os' E modalEntregaVeic |  |
| janela | "modal-overlay" | SacTab.tsx:3160 | abaAtiva === 'os' E modalAnexar |  |
| link | {a.nome} | SacTab.tsx:3177 | abaAtiva === 'os' E modalAnexar E Array.isArray(modalAnexar.arquivos_os) && modalAnexar.arquivos_os.length > 0 E isImg |  |
| link | (sem texto) | SacTab.tsx:3181 | abaAtiva === 'os' E modalAnexar E Array.isArray(modalAnexar.arquivos_os) && modalAnexar.arquivos_os.length > 0 E NÃO (isImg) |  |
| campo | input | SacTab.tsx:3194 | abaAtiva === 'os' E modalAnexar |  |
| botão ou clique | Botao: Enviando... Enviar Arquivos [onClick={async()=>{ if (!(await anexarArquivos(modalAnexar,anexarFi…] | SacTab.tsx:3203 | abaAtiva === 'os' E modalAnexar E disabled={!anexarFiles.length\|\|anexosSendoUpload} |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalAnexar(null)}] | SacTab.tsx:3214 | abaAtiva === 'os' E modalAnexar |  |
| janela | "modal-overlay" | SacTab.tsx:3221 | abaAtiva === 'os' E modalAprovCotacao |  |
| aviso ou selo | Cliente: Valor: | SacTab.tsx:3227 | abaAtiva === 'os' E modalAprovCotacao |  |
| campo | input "Nome completo do aprovador" | SacTab.tsx:3235 | abaAtiva === 'os' E modalAprovCotacao |  |
| botão ou clique | Botao: Confirmar Aprovação [onClick={confirmarAprovCotacao}] | SacTab.tsx:3242 | abaAtiva === 'os' E modalAprovCotacao |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalAprovCotacao(null)}] | SacTab.tsx:3243 | abaAtiva === 'os' E modalAprovCotacao |  |
| janela | "modal-overlay" | SacTab.tsx:3250 | abaAtiva === 'os' E modalSaida |  |
| campo | input {saidaForm.nome} | SacTab.tsx:3258 | abaAtiva === 'os' E modalSaida |  |
| campo | input | SacTab.tsx:3263 | abaAtiva === 'os' E modalSaida |  |
| botão ou clique | Botao: Limpar [onClick={()=>setSaidaForm(f=>({...f,sig:null}))}] | SacTab.tsx:3271 | abaAtiva === 'os' E modalSaida E saidaForm.sig |  |
| botão ou clique | Botao: CONFIRMAR ENTREGA [onClick={salvarSaida}] | SacTab.tsx:3277 | abaAtiva === 'os' E modalSaida |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalSaida(null)}] | SacTab.tsx:3278 | abaAtiva === 'os' E modalSaida |  |
| janela | "modal-overlay" | SacTab.tsx:3288 | abaAtiva === 'os' E modalItens |  |
| coluna | Código | SacTab.tsx:3301 | abaAtiva === 'os' E modalItens |  |
| coluna | Descrição | SacTab.tsx:3302 | abaAtiva === 'os' E modalItens |  |
| coluna | Qtd | SacTab.tsx:3303 | abaAtiva === 'os' E modalItens |  |
| coluna | Vl. Unit. (R$) | SacTab.tsx:3304 | abaAtiva === 'os' E modalItens |  |
| coluna | Total | SacTab.tsx:3305 | abaAtiva === 'os' E modalItens |  |
| coluna | (sem texto) | SacTab.tsx:3306 | abaAtiva === 'os' E modalItens |  |
| campo | input "Cód." | SacTab.tsx:3313 | abaAtiva === 'os' E modalItens |  |
| campo | input "Descrição do item..." | SacTab.tsx:3317 | abaAtiva === 'os' E modalItens |  |
| campo | input {item.quantidade} | SacTab.tsx:3321 | abaAtiva === 'os' E modalItens |  |
| campo | CampoMoeda {item.valor_unitario} | SacTab.tsx:3325 | abaAtiva === 'os' E modalItens |  |
| botão ou clique | Botao: "Remover item" [onClick={async ()=>{ if (!await confirmarRemocao('este item')) retu…] | SacTab.tsx:3332 | abaAtiva === 'os' E modalItens |  |
| pergunta | 'este item' | SacTab.tsx:3333 | abaAtiva === 'os' E modalItens |  |
| botão ou clique | Botao: Adicionar Linha [onClick={()=>setLocalItens(p=>[...p,{codigo:'',descricao:'',quantid…] | SacTab.tsx:3350 | abaAtiva === 'os' E modalItens |  |
| campo | input "Ex: 2.5" | SacTab.tsx:3356 | abaAtiva === 'os' E modalItens |  |
| botão ou clique | Botao: Salvar Itens [onClick={async ()=>{ if (await salvarItensOS(modalItens.id, localIt…] | SacTab.tsx:3367 | abaAtiva === 'os' E modalItens |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalItens(null)}] | SacTab.tsx:3368 | abaAtiva === 'os' E modalItens |  |
| janela ou peça | EnviarOsAoFiscalModal: [onClose={()=>setModalFiscalOS(null)}] | SacTab.tsx:3375 | abaAtiva === 'os' E modalFiscalOS |  |
| janela | "modal-overlay" | SacTab.tsx:3377 | abaAtiva === 'os' E modalEnviarFiscal |  |
| aviso ou selo | Informe o nº de série de cada item instalado antes de enviar — o Fiscal precisa dessa informação para emitir … | SacTab.tsx:3384 | abaAtiva === 'os' E modalEnviarFiscal |  |
| coluna | Descrição | SacTab.tsx:3391 | abaAtiva === 'os' E modalEnviarFiscal |  |
| coluna | Qtd | SacTab.tsx:3392 | abaAtiva === 'os' E modalEnviarFiscal |  |
| coluna | Nº de Série | SacTab.tsx:3393 | abaAtiva === 'os' E modalEnviarFiscal |  |
| campo | input "Nº de série..." | SacTab.tsx:3402 | abaAtiva === 'os' E modalEnviarFiscal |  |
| botão ou clique | Botao: Enviar para Fiscal [onClick={enviarParaFiscal}] | SacTab.tsx:3413 | abaAtiva === 'os' E modalEnviarFiscal |  |
| botão ou clique | Botao: Cancelar [onClick={()=>{ setModalEnviarFiscal(null); setFiscalItens([]); }}] | SacTab.tsx:3414 | abaAtiva === 'os' E modalEnviarFiscal |  |
| botão ou clique | div: ver Orçamento da Produção Editar Orçamento — Cliente: Total atual: R$ pt-BR ver Nenhum item inserido pel… | SacTab.tsx:3422 | abaAtiva === 'os' E modalOrcProd |  |
| aviso ou selo | Total atual: R$ pt-BR | SacTab.tsx:3433 | abaAtiva === 'os' E modalOrcProd E modalOrcProd.valor_orcamento |  |
| aba ou filtro | Chips {[{ id:'ver', rotulo:'Visualizar', icone:mdiEyeOutline }, { id:'editar', rotulo:'Editar', icone:mdiPenc… | SacTab.tsx:3438 | abaAtiva === 'os' E modalOrcProd |  |
| coluna | Código | SacTab.tsx:3450 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) |  |
| coluna | Descrição | SacTab.tsx:3451 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) |  |
| coluna | Qtd | SacTab.tsx:3452 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) |  |
| coluna | Vl. Unit. | SacTab.tsx:3453 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) |  |
| coluna | Total | SacTab.tsx:3454 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) |  |
| aviso ou selo | Editar o orçamento não altera a aprovação — use para corrigir valores antes de comunicar o cliente. | SacTab.tsx:3479 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| coluna | Código | SacTab.tsx:3485 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| coluna | Descrição | SacTab.tsx:3486 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| coluna | Qtd | SacTab.tsx:3487 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| coluna | Vl. Unit. | SacTab.tsx:3488 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| coluna | Total | SacTab.tsx:3489 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| coluna | (sem texto) | SacTab.tsx:3490 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| campo | input {item.codigo\|\|''} | SacTab.tsx:3496 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| campo | input "Peça / serviço..." | SacTab.tsx:3499 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| campo | input {item.quantidade\|\|1} | SacTab.tsx:3502 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| campo | CampoMoeda {item.valor_unitario\|\|0} | SacTab.tsx:3505 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| botão ou clique | Botao: "Remover item" [onClick={async ()=>{ if (!await confirmarRemocao('este item do orça…] | SacTab.tsx:3511 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| pergunta | 'este item do orçamento' | SacTab.tsx:3511 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| botão ou clique | Botao: Adicionar Item [onClick={()=>setOrcProdItens(p=>[...p,{codigo:'',descricao:'',quant…] | SacTab.tsx:3526 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| botão ou clique | Botao: Fechar [onClick={()=>{setModalOrcProd(null);setOrcProdItens([])}}] | SacTab.tsx:3536 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' |  |
| botão ou clique | Botao: Salvar Alterações [onClick={salvarEdicaoOrcProd}] | SacTab.tsx:3538 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| botão ou clique | Botao: Cancelar [onClick={()=>{setModalOrcProd(null);setOrcProdItens([])}}] | SacTab.tsx:3539 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') |  |
| janela | "modal-overlay" | SacTab.tsx:3548 | abaAtiva === 'os' E modalAceiteSAC |  |
| aviso ou selo | Confirme se o cliente aceitou esta data para entrega/chegada do veículo. | SacTab.tsx:3564 | abaAtiva === 'os' E modalAceiteSAC |  |
| botão ou clique | Botao: Cliente Confirmou [onClick={()=>confirmarAceiteSAC(modalAceiteSAC)}] | SacTab.tsx:3569 | abaAtiva === 'os' E modalAceiteSAC |  |
| botão ou clique | Botao: Não Confirmou [onClick={()=>rejeitarAceiteSAC(modalAceiteSAC)}] | SacTab.tsx:3570 | abaAtiva === 'os' E modalAceiteSAC |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalAceiteSAC(null)}] | SacTab.tsx:3571 | abaAtiva === 'os' E modalAceiteSAC |  |
| janela | "modal-overlay" | SacTab.tsx:3580 | abaAtiva === 'os' E modalNovoEquip |  |
| campo | input {novoEquip} | SacTab.tsx:3588 | abaAtiva === 'os' E modalNovoEquip |  |
| botão ou clique | Botao: SALVAR [onClick={salvarEquipamento}] | SacTab.tsx:3594 | abaAtiva === 'os' E modalNovoEquip |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalNovoEquip(false)}] | SacTab.tsx:3595 | abaAtiva === 'os' E modalNovoEquip |  |
| janela | "modal-overlay" | SacTab.tsx:3603 | abaAtiva === 'os' E modalEditRespOS |  |
| campo | ColaboradorSelect "Selecione o responsável..." | SacTab.tsx:3614 | abaAtiva === 'os' E modalEditRespOS |  |
| botão ou clique | Botao: SALVAR [onClick={salvarRespOS}] | SacTab.tsx:3623 | abaAtiva === 'os' E modalEditRespOS |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalEditRespOS(null)}] | SacTab.tsx:3624 | abaAtiva === 'os' E modalEditRespOS |  |
| janela | "modal-overlay" | SacTab.tsx:3632 | abaAtiva === 'os' E modalPrevisao |  |
| campo | input {previsaoNova} | SacTab.tsx:3643 | abaAtiva === 'os' E modalPrevisao |  |
| botão ou clique | Botao: SALVAR [onClick={salvarPrevisaoChegada}] | SacTab.tsx:3647 | abaAtiva === 'os' E modalPrevisao |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalPrevisao(null)}] | SacTab.tsx:3648 | abaAtiva === 'os' E modalPrevisao |  |
| janela | "modal-overlay" | SacTab.tsx:3656 | abaAtiva === 'os' E modalFinanceiro |  |
| campo | CampoMoeda "0,00" | SacTab.tsx:3664 | abaAtiva === 'os' E modalFinanceiro |  |
| campo | CampoMoeda "0,00" | SacTab.tsx:3669 | abaAtiva === 'os' E modalFinanceiro |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalFinanceiro(null)}] | SacTab.tsx:3678 | abaAtiva === 'os' E modalFinanceiro |  |
| botão ou clique | Botao: Salvar [onClick={salvarFinanceiroOS}] | SacTab.tsx:3679 | abaAtiva === 'os' E modalFinanceiro |  |
| botão ou clique | EscolherMovimentoModal: [onClose={() => setMovEscolha(null)} onEscolher={(m: Movimento) => { const os = movEs… | SacTab.tsx:3686 | abaAtiva === 'os' E movEscolha |  |
| janela ou peça | DadosDoMovimentoModal: [onClose={() => setMovDados(null)}] | SacTab.tsx:3687 | abaAtiva === 'os' E movDados |  |
| janela ou peça | SacResumoOS: [onClose={() => setResumoOS(null)}] | SacTab.tsx:3688 | abaAtiva === 'os' E resumoOS |  |
| janela ou peça | ModalComprasDaOS: [onClose={() => setComprasOS(null)}] | SacTab.tsx:3689 | abaAtiva === 'os' E comprasOS |  |
| janela ou peça | SolicitarServicoDeTerceiro: [onClose={() => setTerceiroOS(null)}] | SacTab.tsx:3692 | abaAtiva === 'os' E terceiroOS |  |
| janela ou peça | OplAcompModal: [onClose={() => setModalAcomp(null)}] | SacTab.tsx:3697 | abaAtiva === 'os' E modalAcomp |  |

## src/SacResumoOS.tsx (18)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: SAC · OS de veículo OS de equipamento ` · ${os.tipo_servico}` OS · ` · entrega ${previsao}` Acompanhamen… | SacResumoOS.tsx:80 | sempre |  |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | SacResumoOS.tsx:89 | sempre |  |
| botão ou clique | Botao: Acompanhamento [onClick={onAcompanhamento}] | SacResumoOS.tsx:94 | onAcompanhamento |  |
| botão ou clique | Botao: Copiar link [onClick={() => copiarLinkDoRegistroComAviso('sac', 'os', os.id, 'da…] | SacResumoOS.tsx:95 | sempre |  |
| link e endereço | copiarLinkDoRegistroComAviso('sac', 'os', os.id, 'da OS') | SacResumoOS.tsx:95 | sempre |  |
| botão ou clique | BotaoFechar: [onClick={onClose}] | SacResumoOS.tsx:96 | sempre |  |
| botão ou clique | Botao: Abrir a ficha [onClick={onAbrirFicha}] | SacResumoOS.tsx:115 | (progresso \|\| (os.garantia_id && onAbrirFicha)) E os.garantia_id && onAbrirFicha |  |
| aviso ou selo | ✗ ✓ | SacResumoOS.tsx:141 | acessorios.length > 0 |  |
| coluna | Código | SacResumoOS.tsx:152 | itens.length > 0 |  |
| coluna | Descrição | SacResumoOS.tsx:152 | itens.length > 0 |  |
| coluna | Qtd. | SacResumoOS.tsx:152 | itens.length > 0 |  |
| coluna | Unitário | SacResumoOS.tsx:152 | itens.length > 0 |  |
| coluna | Total | SacResumoOS.tsx:152 | itens.length > 0 |  |
| link | Arquivo | SacResumoOS.tsx:190 | comDocumentos |  |
| link | Assinatura da aprovação | SacResumoOS.tsx:191 | comDocumentos E os.assinatura_aprovacao_url |  |
| link | Assinatura da saída | SacResumoOS.tsx:192 | comDocumentos E os.assinatura_saida_url |  |
| link | Foto de entrada | SacResumoOS.tsx:193 | comDocumentos |  |
| link | Foto de saída | SacResumoOS.tsx:194 | comDocumentos |  |

## src/MoverOsModal.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: [onClick={e => { if (e.target === e.currentTarget) onClose(); }}] | MoverOsModal.tsx:17 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | MoverOsModal.tsx:21 | sempre |  |
| janela ou peça | Moldura: A OS está em . Para onde ela vai? avancar ` → ${m.para}` Fechar [onClose={onClose}] | MoverOsModal.tsx:32 | sempre |  |
| botão ou clique | Botao: avancar ` → ${m.para}` [onClick={() => onEscolher(m)}] | MoverOsModal.tsx:37 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | MoverOsModal.tsx:43 | sempre |  |
| janela ou peça | Moldura: → * select area Falta preencher: · Salvando... Confirmar Cancelar [onClose={onClose}] | MoverOsModal.tsx:85 | sempre |  |
| campo | select {'mover-' + c.chave} | MoverOsModal.tsx:92 | c.tipo === 'select' |  |
| campo | textarea {'mover-' + c.chave} | MoverOsModal.tsx:96 | NÃO (c.tipo === 'select') E c.tipo === 'area' |  |
| campo | input {'mover-' + c.chave} | MoverOsModal.tsx:98 | NÃO (c.tipo === 'select') E NÃO (c.tipo === 'area') |  |
| aviso ou selo | Falta preencher: · | MoverOsModal.tsx:103 | faltas.length > 0 |  |
| botão ou clique | Botao: Salvando... Confirmar [onClick={confirmar}] | MoverOsModal.tsx:106 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | MoverOsModal.tsx:107 | disabled={salvando} |  |

## src/PassagemEmLoteModal.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: Passar as OS do lote O que fazer com as OS avancar cancelar ` → ${p.para}` ( OS) As OS marcadas serão ca… | PassagemEmLoteModal.tsx:44 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | PassagemEmLoteModal.tsx:48 | disabled={salvando} |  |
| campo | select "passagem-escolha" | PassagemEmLoteModal.tsx:53 | disabled={salvando} |  |
| aviso ou selo | As OS marcadas serão canceladas . Elas saem do quadro e da lista (ficam no filtro de status "Cancelada"). A d… | PassagemEmLoteModal.tsx:59 | cancelar |  |
| aviso ou selo | A mesma passagem vale para todas as OS marcadas: . Cada OS só passa se ainda estiver na etapa em que está ago… | PassagemEmLoteModal.tsx:60 | NÃO (cancelar) |  |
| botão ou clique | Botao: Desmarcar todas Marcar todas [onClick={() => setMarcadas(todasMarcadas ? new Set() : new Set(list…] | PassagemEmLoteModal.tsx:65 | lista.length > 1 E disabled={salvando} |  |
| campo | input | PassagemEmLoteModal.tsx:70 | disabled={salvando} |  |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | PassagemEmLoteModal.tsx:73 | sempre |  |
| campo | select {'passagem-' + c.chave} | PassagemEmLoteModal.tsx:84 | c.tipo === 'select' E disabled={salvando} |  |
| campo | textarea {'passagem-' + c.chave} | PassagemEmLoteModal.tsx:88 | NÃO (c.tipo === 'select') E c.tipo === 'area' E disabled={salvando} |  |
| campo | input {'passagem-' + c.chave} | PassagemEmLoteModal.tsx:90 | NÃO (c.tipo === 'select') E NÃO (c.tipo === 'area') E disabled={salvando} |  |
| aviso ou selo | Falta preencher: · | PassagemEmLoteModal.tsx:95 | faltas.length > 0 |  |
| botão ou clique | Botao: Gravando... `Cancelar ${escolhidas.length > 1 ? escolhidas.length + ' OS' : 'a OS'}` `${passagem.rotul… | PassagemEmLoteModal.tsx:98 | disabled={salvando} |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | PassagemEmLoteModal.tsx:101 | disabled={salvando} |  |

## src/RegistrarAtendimentoModal.tsx (11)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: O serviço já foi feito fora da fábrica. A OS vai direto para Concluído , sem passar pela Produção, e o r… | RegistrarAtendimentoModal.tsx:34 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | RegistrarAtendimentoModal.tsx:38 | disabled={salvando} |  |
| aviso ou selo | O serviço já foi feito fora da fábrica. A OS vai direto para Concluído , sem passar pela Produção, e o regist… | RegistrarAtendimentoModal.tsx:41 | sempre |  |
| botão ou clique | Botao: Desmarcar todas Marcar todas [onClick={() => setMarcadas(todasMarcadas ? new Set() : new Set(list…] | RegistrarAtendimentoModal.tsx:46 | lista.length > 1 |  |
| campo | input | RegistrarAtendimentoModal.tsx:51 | disabled={salvando} |  |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | RegistrarAtendimentoModal.tsx:54 | sempre |  |
| campo | textarea {'registro-' + c.chave} | RegistrarAtendimentoModal.tsx:65 | c.tipo === 'area' E disabled={salvando} |  |
| campo | input {'registro-' + c.chave} | RegistrarAtendimentoModal.tsx:66 | NÃO (c.tipo === 'area') E disabled={salvando} |  |
| aviso ou selo | Falta preencher: · | RegistrarAtendimentoModal.tsx:76 | faltas.length > 0 |  |
| botão ou clique | Botao: Registrando... `Registrar ${escolhidas.length} OS` Registrar atendimento [onClick={confirmar}] | RegistrarAtendimentoModal.tsx:79 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RegistrarAtendimentoModal.tsx:80 | disabled={salvando} |  |

## src/EnviarOsAoFiscalModal.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `${os.numero_os} enviada ao Fiscal. Quando a nota for emitida, a OS volta para você entregar.` | EnviarOsAoFiscalModal.tsx:46 | sempre |  |
| botão ou clique | div: Enviar ao Fiscal — · O Fiscal emite a nota e a OS volta para você entregar. O dia da nota passa a ser a … | EnviarOsAoFiscalModal.tsx:53 | sempre |  |
| aviso ou selo | O Fiscal emite a nota e a OS volta para você entregar. O dia da nota passa a ser a data de faturamento da OS … | EnviarOsAoFiscalModal.tsx:60 | sempre |  |
| campo | CampoMoeda "0,00" | EnviarOsAoFiscalModal.tsx:64 | sempre |  |
| campo | input "só os números, ou com pontos e traço" | EnviarOsAoFiscalModal.tsx:69 | sempre |  |
| campo | input "efo-razao" | EnviarOsAoFiscalModal.tsx:74 | sempre |  |
| campo | input "efo-end" | EnviarOsAoFiscalModal.tsx:78 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | EnviarOsAoFiscalModal.tsx:81 | erro |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | EnviarOsAoFiscalModal.tsx:84 | disabled={salvando} |  |
| botão ou clique | Botao: Enviando... Enviar ao Fiscal [onClick={enviar}] | EnviarOsAoFiscalModal.tsx:85 | disabled={salvando \|\| falta.length > 0 \|\| valorInvalido} |  |

