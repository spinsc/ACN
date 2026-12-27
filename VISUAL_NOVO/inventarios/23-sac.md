# Inventário: etapa 23, SAC (terceira e quarta fatias)

**Só desta tela:** `SacTab.tsx`, `SacResumoOS.tsx`, `MoverOsModal.tsx`, `PassagemEmLoteModal.tsx`, `RegistrarAtendimentoModal.tsx`, `EnviarOsAoFiscalModal.tsx`.
**Também usados fora (não mudam):** `SacFluxo.ts`, `SacTipos.ts`, `SacImpressaoOS.ts` (Fiscal, Adaptação, Engenharia, Nova OP/OS, Viagens); e as peças já migradas (agenda, andamento, compras, serviços de terceiros, viagens ligadas).
**Dentro das compartilhadas:** seletor de veículo, colaborador, cliente e menção (etapa 2b).
**Telas em que aparece:** SAC. Chegam a ela: Menções (`sac`, `sac_revisao_orcamento`), a busca geral, o link `#/sac/os/<código>`, o Comercial (`pendingOsFromCrm`), a Viagem (`pendingOsFromViagem`), a ficha da Garantia (Gerar OS) e o Calendário.

Feito sobre `origin/main` a5664a77, em 27/12/2026. Terceira fatia: as três abas, o resumo da OS e a moldura. Quarta fatia: as janelas de cada passo e a Nova OS.

**Testes de antes:** endereços do SAC (C32 a C46 e C118), 140.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| quadro ou lista | Quadro (continua a visão de partida), Lista com a OS ao lado, agrupada por quem tem que agir, ou Tabela (a lista de antes) |
| painel "o que está com cada setor hoje" | botões por setor no alto; as três mais paradas são botões que abrem a OS |
| textos de reprovadas e canceladas | botões que filtram |
| Agenda do SAC em cima de tudo | no Quadro, atrás de um botão, com o alerta à vista; ela fica montada, então o que foi digitado não se perde |
| Chamados NFC: cartões com as notas dentro | lista com o chamado e as notas ao lado |
| resumo da OS só em janela | janela no Quadro e na Tabela, ao lado na Lista |
| janelas de cada passo e Nova OS no molde antigo | `JanelaVn`, com o X; o cliente vai no subtítulo; o botão principal vem primeiro |
| botões da OS logo depois de gravar | esperam a releitura |
| leitura recusada parecia lista vazia | diz que não foi possível ler, com Tentar de novo |

**Consultas, gravações e permissões:** as mesmas. Contagens que mudaram, sem mudar a regra: `podeRegistrarAtendimentoRealizado` (o botão do lote procurava duas vezes a mesma OS, agora uma), `ehVeicular` (só o rótulo e os blocos do resumo) e `podeSairDoDetalhe` (nova pergunta antes de perder as notas digitadas no chamado).

## src/SacTab.tsx (472)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | canvas: [onTouchStart={start}] | SacTab.tsx:144 | sempre | SacTab.tsx:104 |
| botão ou clique | Botao: Limpar [onClick={clear}] | SacTab.tsx:148 | sempre | SacTab.tsx:107 |
| botão ou clique | Botao: Confirmar Assinatura [onClick={()=>has&&onSave(ref.current.toDataURL())}] | SacTab.tsx:149 | disabled={!has} | SacTab.tsx:108 |
| botão ou clique | Selo: Ficha de garantia [onClick={(e) => { e.stopPropagation(); onAbrir(os); }}] | SacTab.tsx:258 | sempre | SacPecas.tsx:92 |
| aviso ou selo | Aguarda: | SacTab.tsx:269 | sempre | SacOrdens.tsx:134 |
| aviso ou selo | parada há dias | SacTab.tsx:271 | dias != null E parada | SacTab.tsx:1999 |
| aviso ou selo | Telecom | SacTab.tsx:280 | os?.atendimento_setor === 'Telecom' | SacTab.tsx:187 |
| aviso ou selo | PV | SacTab.tsx:284 | os?.numero_pv | SacOrdens.tsx:134 |
| botão ou clique | Selo: + empresa [onClick={() => onTrocar(os)}] | SacTab.tsx:291 | sempre | SacPecas.tsx:121 |
| link e endereço | useAbaNoEndereco({ tela: 'sac', inicial: () => (registroDaTelaNoEndereco(enderecoAtual(), 'sac')?.tipo === 'f… | SacTab.tsx:316 | sempre | SacTab.tsx:208 |
| chega de fora | window.__acnDeepLink?.contexto | SacTab.tsx:316 | sempre | SacTab.tsx:208 |
| chega de fora | window.__acnDeepLink \|\| e?.detail | SacTab.tsx:450 | sempre | SacTab.tsx:335 |
| chega de fora | 'acn:abrir-registro' | SacTab.tsx:453 | sempre | SacTab.tsx:338 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:534 | se error | SacTab.tsx:420 |
| mensagem | '"Garantia" é um tipo do sistema: sem ele a Nova OS deixa de abrir a OS de garantia. Ele não pode ser desativ… | SacTab.tsx:543 | se t.ativo && ehTipoDoSistema(t) | SacTab.tsx:445 |
| pergunta | `Desativar o tipo de serviço "${t.nome}"?\n\nEle deixa de aparecer na Nova OS. As OS que já existem não mudam… | SacTab.tsx:544 | t.ativo | SacTab.tsx:430 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:546 | se error | SacTab.tsx:420 |
| link e endereço | irParaEndereco(montarEnderecoDoRegistroDaTela('sac', 'ficha', String(os.garantia_id))) | SacTab.tsx:583 | sempre | SacTab.tsx:474 |
| mensagem | 'Não foi possível atualizar a lista de OS agora' + (silencioso ? '; a tela mostra a última leitura' : '') + '… | SacTab.tsx:593 | se error | SacTab.tsx:482 |
| atualização periódica | setInterval(() => { if (!document.hidden && abaAtiva === 'os') lerOrdens(true); }, 60000) | SacTab.tsx:603 | sempre | SacTab.tsx:489 |
| chega de fora | pend = window.__acnDeepLink | SacTab.tsx:613 | sempre | SacTab.tsx:500 |
| chega de fora | window.__acnDeepLink = null | SacTab.tsx:615 | sempre | SacTab.tsx:502 |
| chega de fora | 'acn:abrir-registro' | SacTab.tsx:620 | sempre | SacTab.tsx:507 |
| link e endereço | useRegistroNoEndereco({ tela: 'sac', tipo: 'os', rotulo: 'a OS', aberto: abaAtiva === 'os' ? (String(resumoOS… | SacTab.tsx:628 | sempre | SacTab.tsx:516 |
| mensagem | faltaFicha | SacTab.tsx:673 | se faltaFicha | SacTab.tsx:567 |
| mensagem | 'Nome do cliente obrigatório!' | SacTab.tsx:674 | se !form.cliente_nome.trim() | SacTab.tsx:567 |
| mensagem | 'Informe o equipamento!' | SacTab.tsx:675 | se !form.equipamento_nome.trim() | SacTab.tsx:568 |
| mensagem | equipLista.length > 1 ? `Informe o defeito reclamado do equipamento ${semDefeito + 1}!` : 'Informe o defeito … | SacTab.tsx:678 | se semDefeito >= 0 | SacTab.tsx:571 |
| mensagem | 'A previsão de chegada do veículo não pode ser de um dia que já passou. Corrija a data ou deixe em branco se … | SacTab.tsx:687 | se previsaoChegada && previsaoChegada < hojeISO() | SacTab.tsx:564 |
| mensagem | `Falha ao enviar a foto "${f.name}": ${motivoDoUltimoEnvio()}\n\nA OS NÃO foi aberta: corrija e tente de novo… | SacTab.tsx:699 | se !url | SacTab.tsx:592 |
| mensagem | `Falha ao enviar o documento "${f.name}": ${motivoDoUltimoEnvio()}\n\nA OS NÃO foi aberta: corrija e tente de… | SacTab.tsx:705 | se !result | SacTab.tsx:598 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) + parcial() | SacTab.tsx:787 | se error.code !== '23505' | SacTab.tsx:683 |
| mensagem | 'Não foi possível gerar número único. Tente novamente.' + parcial() | SacTab.tsx:790 | se !osData | SacTab.tsx:683 |
| mensagem | `A OS ${numero} foi aberta, mas ${falhasDemanda.join(' e ')}. Avise o PCP ou a TI: a OS existe e precisa dess… | SacTab.tsx:853 | se falhasDemanda.length | SacTab.tsx:693 |
| mensagem | 'Informe o valor do orçamento!' | SacTab.tsx:872 | se !orcForm.valor | SacTab.tsx:765 |
| mensagem | 'Erro ao enviar o orçamento: ' + explicarErroDoBanco(error) | SacTab.tsx:882 | se error | SacTab.tsx:775 |
| mensagem | 'Informe o nome do aprovador!' | SacTab.tsx:888 | se !aprovForm.nome.trim() | SacTab.tsx:781 |
| mensagem | 'Assinatura obrigatória!' | SacTab.tsx:889 | se !aprovForm.sig | SacTab.tsx:782 |
| mensagem | 'Falha ao enviar a assinatura: ' + motivoDoUltimoEnvio() + '\n\nA aprovação NÃO foi registrada: tente de novo… | SacTab.tsx:893 | se !url | SacTab.tsx:786 |
| mensagem | 'Erro ao registrar a aprovação: ' + explicarErroDoBanco(error) | SacTab.tsx:905 | se error | SacTab.tsx:798 |
| mensagem | `A OS ${modalAprov!.numero_os} foi aprovada, mas a demanda de execução para o Laboratório não foi criada (${e… | SacTab.tsx:925 | se errDem | SacTab.tsx:820 |
| mensagem | 'Informe o motivo!' | SacTab.tsx:932 | se !reprForm.motivo.trim() | SacTab.tsx:825 |
| mensagem | 'Erro ao registrar a reprovação: ' + explicarErroDoBanco(error) | SacTab.tsx:942 | se error | SacTab.tsx:835 |
| mensagem | 'Assinatura obrigatória!' | SacTab.tsx:951 | se !sig | SacTab.tsx:782 |
| mensagem | 'Falha ao enviar a assinatura: ' + motivoDoUltimoEnvio() + '\n\nA entrega NÃO foi registrada: tente de novo.' | SacTab.tsx:954 | se !assinatura | SacTab.tsx:786 |
| mensagem | `Falha ao enviar a foto "${f.name}": ${motivoDoUltimoEnvio()}\n\nA entrega NÃO foi registrada: corrija e tent… | SacTab.tsx:958 | se !u | SacTab.tsx:851 |
| mensagem | 'Informe o nome de quem retirou!' | SacTab.tsx:965 | se !saidaForm.nome.trim() | SacTab.tsx:858 |
| mensagem | 'Erro ao registrar a entrega: ' + explicarErroDoBanco(error) | SacTab.tsx:977 | se error | SacTab.tsx:870 |
| mensagem | 'Erro ao salvar os itens da cotação: ' + explicarErroDoBanco(error) | SacTab.tsx:993 | se error | SacTab.tsx:886 |
| mensagem | 'Erro ao enviar a cotação: ' + explicarErroDoBanco(error) | SacTab.tsx:1009 | se error | SacTab.tsx:902 |
| mensagem | 'Informe o nome de quem aprovou!' | SacTab.tsx:1019 | se !aprovCotacaoNome.trim() | SacTab.tsx:912 |
| mensagem | 'Erro ao registrar a aprovação: ' + explicarErroDoBanco(error) | SacTab.tsx:1029 | se error | SacTab.tsx:798 |
| pergunta | 'Motivo da recusa (opcional):' | SacTab.tsx:1035 | sempre | SacTab.tsx:928 |
| mensagem | 'Erro ao registrar a recusa: ' + explicarErroDoBanco(error) | SacTab.tsx:1044 | se error | SacTab.tsx:937 |
| mensagem | 'Erro ao registrar o aceite: ' + explicarErroDoBanco(error) | SacTab.tsx:1055 | se error | SacTab.tsx:948 |
| pergunta | 'Confirmar: cliente não aceitou a data e OS voltará para Produção redefinir?' | SacTab.tsx:1062 | sempre | SacTab.tsx:916 |
| mensagem | 'Erro ao devolver a OS para a Produção: ' + explicarErroDoBanco(error) | SacTab.tsx:1070 | se error | SacTab.tsx:963 |
| pergunta | `Confirmar aprovação do orçamento de manutenção pelo cliente — ${os.numero_os}?` | SacTab.tsx:1079 | sempre | SacTab.tsx:945 |
| mensagem | 'Erro ao registrar a aprovação: ' + explicarErroDoBanco(error) | SacTab.tsx:1087 | se error | SacTab.tsx:922 |
| mensagem | 'Adicione ao menos um item!' | SacTab.tsx:1097 | se !orcProdItens.length | SacTab.tsx:990 |
| mensagem | 'Erro ao salvar o orçamento: ' + explicarErroDoBanco(error) | SacTab.tsx:1108 | se error | SacTab.tsx:1001 |
| mensagem | 'Erro ao enviar para o Fiscal: ' + explicarErroDoBanco(error) | SacTab.tsx:1127 | se error | SacTab.tsx:1020 |
| mensagem | 'A OS já não está esperando o envio ao Fiscal (outra pessoa pode ter enviado). A lista foi atualizada.' | SacTab.tsx:1128 | se !gravadas?.length | SacTab.tsx:1021 |
| mensagem | 'Informe o nome de quem recebeu o veículo!' | SacTab.tsx:1142 | se !nome | SacTab.tsx:1035 |
| mensagem | 'Erro ao registrar a entrega do veículo: ' + explicarErroDoBanco(error) | SacTab.tsx:1156 | se error | SacTab.tsx:1049 |
| mensagem | 'A OS já não está esperando a entrega (outra pessoa pode ter entregado). A lista foi atualizada.' | SacTab.tsx:1157 | se !gravadas?.length | SacTab.tsx:1051 |
| mensagem | `Falha ao enviar o arquivo "${f.name}": ${motivoDoUltimoEnvio()}\n\nNenhum arquivo foi anexado: corrija e ten… | SacTab.tsx:1181 | se !result | SacTab.tsx:1074 |
| mensagem | 'Erro ao anexar os arquivos: ' + explicarErroDoBanco(error) | SacTab.tsx:1189 | se error | SacTab.tsx:1082 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1198 | se error | SacTab.tsx:1091 |
| pergunta | pergunta | SacTab.tsx:1213 | se os.empresa | SacTab.tsx:1099 |
| pergunta | pergunta | SacTab.tsx:1214 | sempre | SacTab.tsx:1099 |
| mensagem | 'Erro ao salvar a empresa: ' + explicarErroDoBanco(error) | SacTab.tsx:1217 | se error | SacTab.tsx:1110 |
| aviso ou selo | Lote | SacTab.tsx:1266 | sempre | SacOrdens.tsx:198 |
| aviso ou selo | × | SacTab.tsx:1269 | sempre | SacOrdens.tsx:134 |
| botão ou clique | Botao: Fechar o lote Abrir o lote [onClick={() => setLotesAbertos(s => { const n = new Set(s); if (n.h…] | SacTab.tsx:1270 | sempre | SacTab.tsx:1920 |
| botão ou clique | Botao: Registrar atendimento já realizado [onClick={() => abrirRegistroDeAtendimento(item.oss.find((x) => pod… | SacTab.tsx:1276 | item.oss.some((x) => podeRegistrarAtendimentoRealizado(x)) | SacTab.tsx:1137 |
| botão ou clique | Botao: Passar as OS do lote… [onClick={() => abrirPassagemEmLote(item.oss[0])}] | SacTab.tsx:1281 | passagensEmLote(item.oss).length > 0 | SacTab.tsx:1137 |
| aviso ou selo | <SeloPvDaOS os={o} /> | SacTab.tsx:1288 | aberto | SacOrdens.tsx:180 |
| aviso ou selo | <SeloTelecomDaOS os={o} /> | SacTab.tsx:1288 | aberto | SacOrdens.tsx:180 |
| botão ou clique | SeloFichaDaOS: [onAbrir={abrirFichaDaOS}] | SacTab.tsx:1288 | aberto | SacOrdens.tsx:180 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[o.status!] \|\| 'neutro'}> | SacTab.tsx:1290 | aberto | SacOrdens.tsx:134 |
| botão ou clique | Botao: Acompanhamento [onClick={()=>setModalAcomp(os)}] | SacTab.tsx:1318 | sempre | SacTab.tsx:1137 |
| botão ou clique | Botao: Resolver Revisão ( ) [onClick={()=>{ setOrcProdItens(itensRevisao); setOrcProdModo('edita…] | SacTab.tsx:1335 | se eh E se os.revisao_pendente | SacTab.tsx:1145 |
| botão ou clique | Botao: Seguir sem cotação [onClick={()=>seguirSemCotacao(os)}] | SacTab.tsx:1344 | se eh E se cotacaoSemSentido(os) | SacTab.tsx:1161 |
| botão ou clique | Botao: Itens [onClick={()=>{ setLocalItens(Array.isArray(os.itens_cotacao)&&os.it…] | SacTab.tsx:1350 | se eh E se os.status === 'Em Cotação' && !cotacaoSemSentido(os) | SacTab.tsx:1137 |
| botão ou clique | Botao: Enviar Cotação [onClick={()=>{ if(!(os.itens_cotacao?.length>0)){alert('Adicione os…] | SacTab.tsx:1354 | se eh E se os.status === 'Em Cotação' && !cotacaoSemSentido(os) | SacTab.tsx:1074 |
| mensagem | 'Adicione os itens antes de enviar!' | SacTab.tsx:1355 | se eh E se os.status === 'Em Cotação' && !cotacaoSemSentido(os) E se !(os.itens_cotacao?.length>0) | SacTab.tsx:1172 |
| botão ou clique | Botao: Aprovado [onClick={()=>aprovarCotacao(os)}] | SacTab.tsx:1365 | se eh E se os.status === 'Aguardando Aprovação Cliente' E se os.tipo_avaliacao === 'Remota' && !os.data_chegada_veiculo | SacTab.tsx:1182 |
| botão ou clique | Botao: Recusado [onClick={()=>recusarCotacao(os)}] | SacTab.tsx:1366 | se eh E se os.status === 'Aguardando Aprovação Cliente' E se os.tipo_avaliacao === 'Remota' && !os.data_chegada_veiculo | SacTab.tsx:1183 |
| botão ou clique | Botao: Ver orçamento [onClick={()=>{ setOrcProdItens(Array.isArray(os.itens_cotacao)?os.i…] | SacTab.tsx:1371 | se eh E se os.status === 'Aguardando Aprovação Cliente' | SacTab.tsx:1137 |
| botão ou clique | Botao: Editar [onClick={()=>{ setOrcProdItens(Array.isArray(os.itens_cotacao)&&os.…] | SacTab.tsx:1375 | se eh E se os.status === 'Aguardando Aprovação Cliente' | SacTab.tsx:1137 |
| botão ou clique | Botao: Aprovado [onClick={()=>aprovarOrcamentoPresencial(os)}] | SacTab.tsx:1379 | se eh E se os.status === 'Aguardando Aprovação Cliente' | SacTab.tsx:1196 |
| botão ou clique | Botao: Recusado [onClick={()=>recusarCotacao(os)}] | SacTab.tsx:1380 | se eh E se os.status === 'Aguardando Aprovação Cliente' | SacTab.tsx:1183 |
| botão ou clique | Botao: Aceite SAC [onClick={()=>setModalAceiteSAC(os)}] | SacTab.tsx:1387 | se eh E se os.status === 'Aguardando Aceite SAC' | SacTab.tsx:1204 |
| botão ou clique | Botao: Entrega — assinatura e fotos [onClick={()=>liberarEntregaVeicular(os)}] | SacTab.tsx:1398 | se eh E se os.status === 'Concluído' E osSemCobranca(os) | SacTab.tsx:1215 |
| botão ou clique | Botao: Enviar ao Fiscal — valor e CPF/CNPJ [onClick={()=>setModalFiscalOS(os)}] | SacTab.tsx:1399 | se eh E se os.status === 'Concluído' E NÃO (osSemCobranca(os)) | SacTab.tsx:1216 |
| botão ou clique | Botao: Enviar ao Fiscal — informar seriais [onClick={()=>{ const itens = Array.isArray(os.materiais_utilizado… | SacTab.tsx:1404 | se eh E se os.status === 'Aguardando Envio Fiscal' | SacTab.tsx:1221 |
| botão ou clique | Botao: Entrega — assinatura e fotos [onClick={()=>liberarEntregaVeicular(os)}] | SacTab.tsx:1422 | se eh E se os.status === 'Faturada - Aguardando Entrega' | SacTab.tsx:1215 |
| botão ou clique | Botao: Reavaliar [onClick={async ()=>{ if(await confirmar(`Reabrir ${os.numero_os}?`)…] | SacTab.tsx:1428 | se eh E se os.status === 'Reprovado' | SacTab.tsx:1242 |
| pergunta | `Reabrir ${os.numero_os}?` | SacTab.tsx:1429 | se eh E se os.status === 'Reprovado' | SacTab.tsx:1246 |
| mensagem | 'Erro ao reabrir a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1429 | se eh E se os.status === 'Reprovado' E se await confirmar(`Reabrir ${os.numero_os}?`) E se error | SacTab.tsx:1246 |
| botão ou clique | Botao: Enviar [onClick={()=>{ setModalOrc(os); setOrcForm({ valor: os.valor_orcame…] | SacTab.tsx:1439 | se os.status === 'Orçamento Pronto' | SacTab.tsx:1172 |
| botão ou clique | Botao: Aprovar [onClick={()=>{setModalAprov(os);setAprovForm({nome:'',sig:null,data…] | SacTab.tsx:1448 | se os.status === 'Orç. Enviado' | SacTab.tsx:1265 |
| botão ou clique | Botao: Reprovar [onClick={()=>{setModalRepr(os);setReprForm({motivo:'',data_retirada…] | SacTab.tsx:1449 | se os.status === 'Orç. Enviado' | SacTab.tsx:1266 |
| botão ou clique | Botao: Reavaliar [onClick={async ()=>{ if(await confirmar(`Reabrir OS ${os.numero_os}…] | SacTab.tsx:1455 | se os.status === 'Reprovado' | SacTab.tsx:1242 |
| pergunta | `Reabrir OS ${os.numero_os} para novo orçamento?` | SacTab.tsx:1456 | se os.status === 'Reprovado' | SacTab.tsx:1273 |
| mensagem | 'Erro ao reabrir a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1456 | se os.status === 'Reprovado' E se await confirmar(`Reabrir OS ${os.numero_os} para novo orçamento?`) E se error | SacTab.tsx:1273 |
| botão ou clique | Botao: Concluir OS [onClick={()=>concluirOsPeloSac(os)}] | SacTab.tsx:1463 | se podeConcluirPeloSac(os) | SacTab.tsx:1280 |
| botão ou clique | Botao: Entrega — assinatura e fotos [onClick={()=>{setModalSaida(os);setSaidaForm({nome:'',sig:null});se…] | SacTab.tsx:1470 | se os.status === 'Concluído' E osSemCobranca(os) | SacTab.tsx:1287 |
| botão ou clique | Botao: Enviar ao Fiscal — valor e CPF/CNPJ [onClick={()=>setModalFiscalOS(os)}] | SacTab.tsx:1471 | se os.status === 'Concluído' E NÃO (osSemCobranca(os)) | SacTab.tsx:1216 |
| botão ou clique | Botao: Entrega — assinatura e fotos [onClick={()=>{setModalSaida(os);setSaidaForm({nome:'',sig:null});se…] | SacTab.tsx:1478 | se os.status === 'Faturada - Aguardando Entrega' | SacTab.tsx:1287 |
| menu | "Mais ações da OS" | SacTab.tsx:1485 | sempre | SacTab.tsx:1302 |
| item de menu | 'Responsável' | SacTab.tsx:1486 | oculto=['Entregue','Cancelada'].includes(os.status!) | SacTab.tsx:1300 |
| item de menu | 'Previsão de chegada' | SacTab.tsx:1488 | oculto=!(os.is_manutencao_veicular && os.tipo_avaliacao !== 'Remota' && !os.data_chegada_veiculo) \|\| ['Entregue','Cancelada'].includes(os.status!) | SacTab.tsx:1300 |
| item de menu | 'Financeiro' | SacTab.tsx:1491 | sempre | SacTab.tsx:1300 |
| item de menu | 'Compras' | SacTab.tsx:1493 | sempre | SacTab.tsx:1300 |
| item de menu | 'Serviço de terceiro' | SacTab.tsx:1495 | oculto=os.status === 'Cancelada' | SacTab.tsx:1300 |
| item de menu | 'Anexar' | SacTab.tsx:1496 | sempre | SacTab.tsx:1300 |
| item de menu | 'PDF' | SacTab.tsx:1497 | sempre | SacTab.tsx:1300 |
| item de menu | 'Entregar sem nota (cortesia)' | SacTab.tsx:1499 | oculto=!(os.status === 'Concluído' && !osSemCobranca(os)) | SacTab.tsx:1300 |
| item de menu | os.atendimento_setor === 'Telecom' ? 'Tirar a marca do Telecom' : 'Atendimento é do Telecom' | SacTab.tsx:1501 | oculto=['Entregue','Cancelada'].includes(os.status!) | SacTab.tsx:1300 |
| item de menu | 'Copiar OS' | SacTab.tsx:1502 | sempre | SacTab.tsx:1300 |
| item de menu | 'Cancelar OS' | SacTab.tsx:1504 | oculto=!podeCancelarOS(os) | SacTab.tsx:1300 |
| item de menu | 'Passar as OS do lote…' | SacTab.tsx:1507 | oculto=!os.lote_id \|\| ordens.filter((x) => x.lote_id === os.lote_id).length < 2 \|\| !passagensEmLote(ordens.filter((x) => x.lote_id === os.lote_id)).length | SacTab.tsx:1300 |
| item de menu | m.menu \|\| (m.tipo === 'voltar' ? m.rotulo : `Mover para ${m.para}`) | SacTab.tsx:1508 | sempre | SacTab.tsx:1325 |
| pergunta | `Concluir a ${os.numero_os}? O serviço foi executado; a OS segue para o Fiscal (botão "Enviar ao Fiscal").` | SacTab.tsx:1518 | sempre | SacTab.tsx:1335 |
| mensagem | 'Não foi possível concluir a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1523 | se error | SacTab.tsx:1340 |
| mensagem | `A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada.` | SacTab.tsx:1524 | se !data \|\| data.length === 0 | SacTab.tsx:1342 |
| mensagem | 'Não foi possível mudar a marca do Telecom: ' + explicarErroDoBanco(error) | SacTab.tsx:1536 | se error | SacTab.tsx:1353 |
| mensagem | `Não foi possível mudar a marca da ${os.numero_os}: nenhuma linha foi alterada (a OS pode ter sido apagada ou… | SacTab.tsx:1537 | se !data \|\| data.length === 0 | SacTab.tsx:1354 |
| mensagem | novo ? `A ${os.numero_os} agora aparece na aba Campo do Telecom.` : `A ${os.numero_os} saiu da aba Campo do T… | SacTab.tsx:1539 | sempre | SacTab.tsx:1246 |
| mensagem | naoPode | SacTab.tsx:1545 | se naoPode | SacTab.tsx:1363 |
| mensagem | `Não foi possível conferir as demandas da ${os.numero_os} (${explicarErroDoBanco(erroDem)}). A OS NÃO foi can… | SacTab.tsx:1547 | se erroDem | SacTab.tsx:1364 |
| pergunta | `Por que a ${os.numero_os} será cancelada? (desistência do cliente, OS duplicada, aberta por engano...)\n\nO … | SacTab.tsx:1549 | sempre | SacTab.tsx:1366 |
| mensagem | 'Informe o motivo do cancelamento.' | SacTab.tsx:1551 | se !String(motivo).trim() | SacTab.tsx:1368 |
| pergunta | `Cancelar a ${os.numero_os} (${os.status})?\n\nMotivo: ${String(motivo).trim()}` + (abertas.length ? `\n\nHá … | SacTab.tsx:1553 | sempre | SacTab.tsx:1370 |
| mensagem | 'Não foi possível cancelar a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1557 | se error | SacTab.tsx:1374 |
| mensagem | `A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada: confira e tente de no… | SacTab.tsx:1558 | se !data \|\| data.length === 0 | SacTab.tsx:1342 |
| mensagem | `A ${os.numero_os} foi cancelada, mas não foi possível deixar o recado em ${falhas.length} demanda(s): ${falh… | SacTab.tsx:1565 | se falhas.length | SacTab.tsx:1273 |
| pergunta | `Reabrir a ${os.numero_os} para uma nova avaliação?` | SacTab.tsx:1573 | sempre | SacTab.tsx:1390 |
| mensagem | 'Não foi possível reabrir a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1576 | se error | SacTab.tsx:1393 |
| mensagem | `A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada.` | SacTab.tsx:1577 | se !data \|\| data.length === 0 | SacTab.tsx:1342 |
| mensagem | 'Adicione os itens da cotação antes de enviar (botão "Itens" da OS).' | SacTab.tsx:1596 | se !(os.itens_cotacao?.length > 0) | SacTab.tsx:1413 |
| mensagem | motivoQueNaoRegistraAtendimento(os) \|\| 'Esta OS não pode ser registrada agora.' | SacTab.tsx:1619 | se !candidatas.some((x) => x.id === os.id) | SacTab.tsx:1436 |
| pergunta | `Registrar o atendimento ${n > 1 ? `de ${n} OS` : `da ${escolhidas[0].numero_os}`} como JÁ REALIZADO?\n\nFeit… | SacTab.tsx:1625 | sempre | SacTab.tsx:1442 |
| mensagem | `${feitas.length} OS registrada${feitas.length > 1 ? 's' : ''} como atendimento já realizado e concluída${fei… | SacTab.tsx:1645 | se feitas.length | SacTab.tsx:1462 |
| mensagem | `Não foi possível registrar: ${falhas.join('; ')}. As outras foram registradas; confira a lista e tente de no… | SacTab.tsx:1647 | se falhas.length | SacTab.tsx:1464 |
| mensagem | `As OS foram concluídas, mas o recado na demanda do setor não ficou em: ${semRecado.join('; ')}. Avise o seto… | SacTab.tsx:1648 | se semRecado.length | SacTab.tsx:1465 |
| mensagem | porQueNaoVaiParaAColuna(os, colId as ColunaDoQuadro) | SacTab.tsx:1661 | se !movs.length E se !mesma | SacTab.tsx:1436 |
| mensagem | 'Não foi possível mover a OS: ' + explicarErroDoBanco(error) | SacTab.tsx:1699 | se error | SacTab.tsx:1516 |
| mensagem | `A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada: confira e tente de no… | SacTab.tsx:1700 | se !data \|\| data.length === 0 | SacTab.tsx:1395 |
| mensagem | `A ${os.numero_os} foi movida para "${mov.para}", mas não foi possível concluir tudo: ${falhas.join('; ')}. A… | SacTab.tsx:1704 | se falhas.length | SacTab.tsx:1521 |
| mensagem | 'Nenhuma OS deste lote pode fazer uma passagem em lote agora: o que está com a Produção, a Qualidade ou o Fis… | SacTab.tsx:1714 | se !passagensEmLote(irmas).length | SacTab.tsx:1436 |
| pergunta | `${cancelando ? 'CANCELAR' : passagem.rotulo} ${n > 1 ? `em ${n} OS` : `na ${escolhidas[0].os.numero_os}`}?\n… | SacTab.tsx:1721 | sempre | SacTab.tsx:1538 |
| mensagem | `${passagem.rotulo}: ${feitas.length} OS${''} feita${feitas.length > 1 ? 's' : ''} (${feitas.map((o) => o.num… | SacTab.tsx:1750 | se feitas.length | SacTab.tsx:1462 |
| mensagem | `Não foi possível passar: ${falhas.join('; ')}. As outras foram feitas; confira a lista e tente de novo nas q… | SacTab.tsx:1752 | se falhas.length | SacTab.tsx:1569 |
| mensagem | `As OS foram passadas, mas o recado ou a demanda do setor não ficou em: ${semEfeito.join('; ')}. Avise o seto… | SacTab.tsx:1753 | se semEfeito.length | SacTab.tsx:1570 |
| pergunta | `A ${os.numero_os} tem ${lista.length} equipamentos. A cópia traz os ${lista.length} numa OS só, sem serial n… | SacTab.tsx:1766 | se lista.length > 1 | SacTab.tsx:1450 |
| pergunta | `Quantas OS iguais à ${os.numero_os}? (de 1 a ${MAX_COPIAS_OS}) A Nova OS abre preenchida, uma OS para cada e… | SacTab.tsx:1770 | sempre | SacTab.tsx:1587 |
| mensagem | `Informe um número de 1 a ${MAX_COPIAS_OS}.` | SacTab.tsx:1778 | se !(quantidade >= 1 && quantidade <= MAX_COPIAS_OS) | SacTab.tsx:1595 |
| pergunta | `Por que a ${os.numero_os} sai SEM nota fiscal (cortesia)? O motivo fica no histórico e a OS passa a valer co… | SacTab.tsx:1805 | sempre | SacTab.tsx:1366 |
| mensagem | 'Escreva o motivo: ele fica no histórico da OS.' | SacTab.tsx:1807 | se !String(motivo).trim() | SacTab.tsx:1624 |
| mensagem | 'Erro ao liberar a OS sem nota: ' + explicarErroDoBanco(error) | SacTab.tsx:1810 | se error | SacTab.tsx:1627 |
| mensagem | 'A OS já não está "Concluído". A lista foi atualizada.' | SacTab.tsx:1811 | se !data?.length | SacTab.tsx:1628 |
| pergunta | `A ${os.numero_os} é garantia (sem cobrança): não tem cotação a enviar ao cliente.\n\nSeguir direto para o at… | SacTab.tsx:1819 | sempre | SacTab.tsx:1449 |
| mensagem | 'Erro ao seguir sem cotação: ' + explicarErroDoBanco(error) | SacTab.tsx:1822 | se error | SacTab.tsx:1639 |
| mensagem | 'Informe o responsável.' | SacTab.tsx:1830 | se !editRespOSNome.trim() | SacTab.tsx:1647 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1834 | se error | SacTab.tsx:1518 |
| mensagem | 'A previsão de chegada não pode ser de um dia que já passou.' | SacTab.tsx:1845 | se previsaoNova && previsaoNova < hojeISO() | SacTab.tsx:1662 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1849 | se error | SacTab.tsx:1518 |
| mensagem | 'Não foi possível salvar: o veículo desta OS já chegou ou a OS mudou. A lista será atualizada.' | SacTab.tsx:1850 | se !data \|\| data.length === 0 | SacTab.tsx:1518 |
| mensagem | 'Erro ao salvar: ' + explicarErroDoBanco(error) | SacTab.tsx:1867 | se error | SacTab.tsx:1684 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1885 | se error | SacTab.tsx:1651 |
| pergunta | `Desativar o equipamento "${e.nome}"?\n\nEle deixa de aparecer na Nova OS. As OS que já existem não mudam.` | SacTab.tsx:1891 | e.ativo | SacTab.tsx:1708 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1893 | se error | SacTab.tsx:1651 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1900 | se error | SacTab.tsx:1651 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1908 | se error | SacTab.tsx:1651 |
| pergunta | `Desativar a categoria "${c.nome}"?\n\nEla deixa de aparecer na Nova OS. As OS que já existem não mudam.` + (… | SacTab.tsx:1914 | c.ativo | SacTab.tsx:1731 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | SacTab.tsx:1916 | se error | SacTab.tsx:1651 |
| mensagem | 'Erro ao gravar o chamado: ' + explicarErroDoBanco(error) | SacTab.tsx:1947 | se error | SacTab.tsx:1777 |
| pergunta | `O que foi feito no chamado de ${c.nome_solicitante \|\| 'cliente'} (${c.chassi})? Escreva a solução ou o núm… | SacTab.tsx:1955 | sempre | SacTab.tsx:1786 |
| mensagem | 'Escreva o que foi feito: a nota é obrigatória para concluir o chamado.' | SacTab.tsx:1957 | se !String(nota).trim() | SacTab.tsx:1595 |
| link e endereço | irParaEndereco(montarEnderecoDaAba('sac', [id]), { substituir: true }) | SacTab.tsx:1973 | se naFicha | SacTab.tsx:1804 |
| aba ou filtro | Abas {ABAS_DO_SAC} | SacTab.tsx:1991 | NÃO (abaAtiva === 'garantia') | SacTab.tsx:1617 |
| campo | select "Status do chamado" | SacTab.tsx:2007 | abaAtiva === 'chamados_nfc' | SacTab.tsx:1920 |
| botão ou clique | Botao: Atualizar [onClick={()=>carregarChamadosNfc()}] | SacTab.tsx:2014 | abaAtiva === 'chamados_nfc' | SacChamadosNfc.tsx:72 |
| link | {`tel:${c.contato_telefone}`} | SacTab.tsx:2039 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E c.contato_telefone | SacChamadosNfc.tsx:54 |
| aviso ou selo | <Selo familia={familia}> | SacTab.tsx:2043 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) | SacTab.tsx:1999 |
| aviso ou selo | Aberto há dias | SacTab.tsx:2063 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E (c.status === 'Aberto' \|\| c.status === 'Em Atendimento') E chamadoEsquecido(c) | SacTab.tsx:1999 |
| botão ou clique | Botao: Atender [onClick={()=>atualizarStatusNfc(c.id,'Em Atendimento')}] | SacTab.tsx:2070 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E c.status === 'Aberto' | SacTab.tsx:1295 |
| botão ou clique | Botao: Concluir [onClick={()=>concluirChamadoNfc(c)}] | SacTab.tsx:2073 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E c.status === 'Em Atendimento' | SacTab.tsx:1295 |
| botão ou clique | Botao: Abrir OS [onClick={()=>abrirNovaOsDoChamado(c)}] | SacTab.tsx:2075 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) E (c.status === 'Aberto' \|\| c.status === 'Em Atendimento') | SacTab.tsx:1742 |
| botão ou clique | Botao: Notas [onClick={()=>setModalNfc(c)}] | SacTab.tsx:2076 | abaAtiva === 'chamados_nfc' E NÃO (loadNfc) E NÃO (chamadosNfc.length === 0) | SacTab.tsx:1920 |
| botão ou clique | div: Chamado NFC — ` · ${telefoneParaMostrar(modalNfc.contato_telefone)}` ` · ${modalNfc.orgao_cliente}` Nota… | SacTab.tsx:2087 | abaAtiva === 'chamados_nfc' E modalNfc | SacTab.tsx:1861 |
| botão ou clique | Botao: "Fechar" [onClick={()=>setModalNfc(null)}] | SacTab.tsx:2091 | abaAtiva === 'chamados_nfc' E modalNfc | SacTab.tsx:1920 |
| campo | textarea "Registre aqui as ações tomadas..." | SacTab.tsx:2108 | abaAtiva === 'chamados_nfc' E modalNfc | SacChamadosNfc.tsx:62 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalNfc(null)}] | SacTab.tsx:2114 | abaAtiva === 'chamados_nfc' E modalNfc | SacTab.tsx:1920 |
| botão ou clique | Botao: Salvar Notas [onClick={async()=>{ const notas=(document.getElementById('nfc-notas…] | SacTab.tsx:2115 | abaAtiva === 'chamados_nfc' E modalNfc | SacTab.tsx:1295 |
| mensagem | 'Notas salvas!' | SacTab.tsx:2117 | abaAtiva === 'chamados_nfc' E modalNfc E se await atualizarStatusNfc(modalNfc.id, modalNfc.status!, notas) | SacTab.tsx:1774 |
| aba ou filtro | Chips {[ { id:'equipamentos', rotulo:'Equipamentos' }, { id:'categorias', rotulo:'Categorias (Tipo Projeto)' … | SacTab.tsx:2136 | abaAtiva === 'cadastros' | SacTab.tsx:1833 |
| campo | input "Nome do equipamento..." | SacTab.tsx:2148 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' | SacTab.tsx:2015 |
| botão ou clique | Botao: Adicionar [onClick={salvarEquipamentoCad}] | SacTab.tsx:2151 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' | SacTab.tsx:1699 |
| coluna | Nome | SacTab.tsx:2155 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' | SacTab.tsx:1765 |
| coluna | Status | SacTab.tsx:2155 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' | SacOrdens.tsx:283 |
| coluna | Ação | SacTab.tsx:2155 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' | SacTab.tsx:1765 |
| aviso ou selo | Ativo Inativo | SacTab.tsx:2161 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' | SacOrdens.tsx:199 |
| botão ou clique | Botao: Desativar Ativar [onClick={()=>toggleEquipamento(e)}] | SacTab.tsx:2163 | abaAtiva === 'cadastros' E abaCad === 'equipamentos' | SacTab.tsx:1266 |
| campo | input "Ex: Serviço de Emergência..." | SacTab.tsx:2180 | abaAtiva === 'cadastros' E abaCad === 'categorias' | SacTab.tsx:2015 |
| campo | input | SacTab.tsx:2184 | abaAtiva === 'cadastros' E abaCad === 'categorias' | SacTab.tsx:1874 |
| botão ou clique | Botao: Adicionar [onClick={salvarCategoria}] | SacTab.tsx:2188 | abaAtiva === 'cadastros' E abaCad === 'categorias' | SacTab.tsx:1836 |
| coluna | Nome | SacTab.tsx:2192 | abaAtiva === 'cadastros' E abaCad === 'categorias' | SacTab.tsx:2104 |
| coluna | Despesas de Campo | SacTab.tsx:2192 | abaAtiva === 'cadastros' E abaCad === 'categorias' | SacTab.tsx:2104 |
| coluna | Status | SacTab.tsx:2192 | abaAtiva === 'cadastros' E abaCad === 'categorias' | SacOrdens.tsx:283 |
| coluna | Ações | SacTab.tsx:2192 | abaAtiva === 'cadastros' E abaCad === 'categorias' | SacOrdens.tsx:283 |
| campo | input {editCat.nome} | SacTab.tsx:2199 | abaAtiva === 'cadastros' E abaCad === 'categorias' E editCat?.id === c.id | SacTab.tsx:1901 |
| campo | input | SacTab.tsx:2205 | abaAtiva === 'cadastros' E abaCad === 'categorias' E editCat?.id === c.id | SacTab.tsx:1874 |
| aviso ou selo | SIM | SacTab.tsx:2210 | abaAtiva === 'cadastros' E abaCad === 'categorias' E NÃO (editCat?.id === c.id) E c.tem_despesas | SacTab.tsx:1788 |
| aviso ou selo | Ativa Inativa | SacTab.tsx:2214 | abaAtiva === 'cadastros' E abaCad === 'categorias' | SacOrdens.tsx:199 |
| botão ou clique | Botao: Salvar [onClick={salvarEdicaoCategoria}] | SacTab.tsx:2219 | abaAtiva === 'cadastros' E abaCad === 'categorias' E editCat?.id === c.id | SacTab.tsx:1836 |
| botão ou clique | Botao: Cancel [onClick={()=>setEditCat(null)}] | SacTab.tsx:2220 | abaAtiva === 'cadastros' E abaCad === 'categorias' E editCat?.id === c.id | SacTab.tsx:1859 |
| botão ou clique | Botao: Editar [onClick={()=>setEditCat({...c})}] | SacTab.tsx:2223 | abaAtiva === 'cadastros' E abaCad === 'categorias' E NÃO (editCat?.id === c.id) | SacTab.tsx:1726 |
| botão ou clique | Botao: Desativar Ativar [onClick={()=>toggleCategoria(c)}] | SacTab.tsx:2225 | abaAtiva === 'cadastros' E abaCad === 'categorias' | SacTab.tsx:1266 |
| campo | input "Nome do tipo de serviço..." | SacTab.tsx:2241 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' | SacTab.tsx:2015 |
| botão ou clique | Botao: Adicionar [onClick={salvarTipoServico}] | SacTab.tsx:2244 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' | SacTab.tsx:1837 |
| coluna | Nome | SacTab.tsx:2248 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' | SacTab.tsx:1831 |
| coluna | Status | SacTab.tsx:2248 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' | SacOrdens.tsx:283 |
| coluna | Ação | SacTab.tsx:2248 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' | SacTab.tsx:1831 |
| aviso ou selo | Ativo Inativo | SacTab.tsx:2254 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' | SacOrdens.tsx:199 |
| aviso ou selo | Tipo do sistema | SacTab.tsx:2257 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' E t.ativo && ehTipoDoSistema(t) | SacTab.tsx:1999 |
| botão ou clique | Botao: Desativar Ativar [onClick={()=>toggleTipoServico(t)}] | SacTab.tsx:2258 | abaAtiva === 'cadastros' E abaCad === 'tipos_servico' E NÃO (t.ativo && ehTipoDoSistema(t)) | SacTab.tsx:2346 |
| aba ou filtro | Chips {[ { id: 'lista', rotulo: 'Lista', icone: mdiFormatListBulleted }, { id: 'kanban', rotulo: 'Kanban', ic… | SacTab.tsx:2278 | abaAtiva === 'os' | SacTab.tsx:1820 |
| botão ou clique | Botao: Menos colunas Mais colunas [onClick={alternarColunasDeTempo}] | SacTab.tsx:2283 | abaAtiva === 'os' E visaoOS === 'lista' | SacTab.tsx:1920 |
| botão ou clique | Botao: Atualizar [onClick={() => lerOrdens(true)}] | SacTab.tsx:2284 | abaAtiva === 'os' E disabled={atualizando} | SacTab.tsx:1822 |
| botão ou clique | Botao: Nova OS [onClick={()=>{setForm({...FORM_VAZIO});setFotosEntradaFiles([]);set…] | SacTab.tsx:2285 | abaAtiva === 'os' | SacTab.tsx:2192 |
| botão ou clique | Botao: Como a OS caminha [onClick={alternarLegenda}] | SacTab.tsx:2295 | abaAtiva === 'os' | SacTab.tsx:1920 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[s] \|\| 'neutro'}> | SacTab.tsx:2302 | abaAtiva === 'os' E legendaAberta | SacOrdens.tsx:199 |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos' }, ...QUEM_AGE.map(q => ({ id: q, rotulo: `${q} (${r.porQuem[q].total}… | SacTab.tsx:2319 | abaAtiva === 'os' | SacOrdens.tsx:108 |
| aviso ou selo | OS esperam o SAC há dias ou mais. A mais parada é a ( ), há dias. | SacTab.tsx:2322 | abaAtiva === 'os' E paradasDoSac.length > 0 | SacOrdens.tsx:152 |
| botão ou clique | Botao: Ver na lista [onClick={() => { setFiltroQuem('SAC'); setFiltroParada(String(PRAZO…] | SacTab.tsx:2322 | abaAtiva === 'os' E paradasDoSac.length > 0 | SacOrdens.tsx:152 |
| coluna | OS | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 | SacTab.tsx:2055 |
| coluna | Cliente | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 | SacOrdens.tsx:281 |
| coluna | Etapa | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 | SacTab.tsx:2055 |
| coluna | O que fazer | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 | SacTab.tsx:2055 |
| coluna | Na etapa há | SacTab.tsx:2329 | abaAtiva === 'os' E r.doSac.length > 0 | SacTab.tsx:2055 |
| botão ou clique | tr: — — `${x.dias} dia${x.dias === 1 ? '' : 's'}` [onClick={() => setResumoOS(x.os)} onKeyDown={e => { if (e.… | SacTab.tsx:2332 | abaAtiva === 'os' E r.doSac.length > 0 | SacTab.tsx:1920 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[x.os.status!] \|\| 'neutro'}> | SacTab.tsx:2336 | abaAtiva === 'os' E r.doSac.length > 0 | SacOrdens.tsx:199 |
| botão ou clique | Botao: Ver todas na lista [onClick={() => { setFiltroQuem('SAC'); trocarVisaoOS('lista'); }}] | SacTab.tsx:2343 | abaAtiva === 'os' E r.doSac.length > 0 E r.doSac.length > 3 | SacTab.tsx:1920 |
| campo | input "Buscar OS / cliente / equip." | SacTab.tsx:2352 | abaAtiva === 'os' | SacTab.tsx:1920 |
| campo | select "Status da OS" | SacTab.tsx:2354 | abaAtiva === 'os' | SacTab.tsx:1920 |
| campo | select "Tipo de serviço" | SacTab.tsx:2358 | abaAtiva === 'os' | SacTab.tsx:1974 |
| campo | select "Presencial ou remota" | SacTab.tsx:2363 | abaAtiva === 'os' | SacTab.tsx:1974 |
| campo | select "Empresa da OS" | SacTab.tsx:2369 | abaAtiva === 'os' | SacTab.tsx:1974 |
| campo | select "OS parada há mais de" | SacTab.tsx:2374 | abaAtiva === 'os' | SacTab.tsx:1974 |
| botão ou clique | Botao: Limpar [onClick={()=>{setFiltroStatus('');setFiltroTipo('');setFiltroAvalia…] | SacTab.tsx:2378 | abaAtiva === 'os' | SacTab.tsx:2369 |
| aviso ou selo | OS reprovada(s) ficam fora do quadro — estão na lista, no filtro de status. | SacTab.tsx:2385 | abaAtiva === 'os' E visaoOS === 'kanban' E reprovadasFiltradas > 0 | SacTab.tsx:1969 |
| botão ou clique | Botao: Ver na lista [onClick={() => { setFiltroStatus('Reprovado'); trocarVisaoOS('lista…] | SacTab.tsx:2385 | abaAtiva === 'os' E visaoOS === 'kanban' E reprovadasFiltradas > 0 | SacTab.tsx:1969 |
| aviso ou selo | OS cancelada(s) ficam fora do quadro e da lista — estão no filtro de status "Cancelada". | SacTab.tsx:2390 | abaAtiva === 'os' E visaoOS === 'kanban' E canceladasFora > 0 | SacOrdens.tsx:152 |
| botão ou clique | Botao: Ver na lista [onClick={() => { setFiltroStatus(STATUS_OS_CANCELADA); trocarVisaoO…] | SacTab.tsx:2390 | abaAtiva === 'os' E visaoOS === 'kanban' E canceladasFora > 0 | SacOrdens.tsx:152 |
| arrastar | div: Nenhuma OS lote · Abertura Prazo orç. [onDragOver={e => { if (arrastandoId) { e.preventDefault(); if (co… | SacTab.tsx:2400 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) | SacOrdens.tsx:226 |
| aviso ou selo | <Selo familia={col.familia} ponto={false}> | SacTab.tsx:2405 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) | SacTab.tsx:1531 |
| arrastar | div: · Abertura Prazo orç. [onDragStart={e => { setArrastandoId(o.id); e.dataTransfer.effectAllowed… onClick=… | SacTab.tsx:2413 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) | SacTab.tsx:1826 |
| aviso ou selo | <SeloPvDaOS os={o} /> | SacTab.tsx:2422 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) | SacPecas.tsx:128 |
| aviso ou selo | <SeloTelecomDaOS os={o} /> | SacTab.tsx:2422 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) | SacPecas.tsx:128 |
| botão ou clique | SeloFichaDaOS: [onAbrir={abrirFichaDaOS}] | SacTab.tsx:2422 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) | SacPecas.tsx:128 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[o.status!] \|\| 'neutro'}> | SacTab.tsx:2427 | abaAtiva === 'os' E visaoOS === 'kanban' E NÃO (loading) | SacOrdens.tsx:300 |
| coluna | Nº OS | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:281 |
| coluna | Tipo | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:281 |
| coluna | Atendimento | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:281 |
| coluna | Equipamento | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:281 |
| coluna | Cliente | SacTab.tsx:2456 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:281 |
| coluna | Abertura | SacTab.tsx:2457 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:282 |
| coluna | Prazo do orçamento | SacTab.tsx:2457 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:282 |
| coluna | Valor | SacTab.tsx:2457 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:282 |
| coluna | Tempo do orçamento | SacTab.tsx:2458 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E colunasDeTempo | SacOrdens.tsx:283 |
| coluna | Tempo da execução | SacTab.tsx:2458 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E colunasDeTempo | SacOrdens.tsx:283 |
| coluna | Status | SacTab.tsx:2458 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:283 |
| coluna | Ações | SacTab.tsx:2458 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:283 |
| aviso ou selo | <SeloPvDaOS os={o} /> | SacTab.tsx:2471 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacTab.tsx:1999 |
| aviso ou selo | <SeloTelecomDaOS os={o} /> | SacTab.tsx:2471 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacTab.tsx:1999 |
| botão ou clique | SeloFichaDaOS: [onAbrir={abrirFichaDaOS}] | SacTab.tsx:2471 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacTab.tsx:1999 |
| aviso ou selo | Lote | SacTab.tsx:2472 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E o.lote_id | SacTab.tsx:1999 |
| aviso ou selo | sem cobrança | SacTab.tsx:2475 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E osSemCobranca(o) && o.tipo_servico !== 'Garantia' | SacTab.tsx:1970 |
| aviso ou selo | Remota | SacTab.tsx:2476 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E o.tipo_avaliacao==='Remota' | SacTab.tsx:2092 |
| aviso ou selo | Presencial | SacTab.tsx:2476 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) E NÃO (o.tipo_avaliacao==='Remota') E o.tipo_avaliacao==='Presencial' | SacTab.tsx:2092 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_SAC[o.status!] \|\| 'neutro'}> | SacTab.tsx:2515 | abaAtiva === 'os' E visaoOS === 'lista' E NÃO (loading) E NÃO (ordensFiltradas.length === 0) | SacOrdens.tsx:300 |
| janela ou peça | PassagemEmLoteModal: [onClose={() => setPassagemLote(null)}] | SacTab.tsx:2531 | abaAtiva === 'os' E passagemLote | SacTab.tsx:1856 |
| janela ou peça | RegistrarAtendimentoModal: [onClose={() => setRegistroAtend(null)}] | SacTab.tsx:2532 | abaAtiva === 'os' E registroAtend | SacTab.tsx:1856 |
| janela | "modal-overlay" | SacTab.tsx:2538 | abaAtiva === 'os' E modalNova | SacTab.tsx:1861 |
| botão ou clique | Botao: "Fechar" [onClick={()=>setModalNova(false)}] | SacTab.tsx:2547 | abaAtiva === 'os' E modalNova | SacTab.tsx:1920 |
| campo | input | SacTab.tsx:2558 | abaAtiva === 'os' E modalNova | SacTab.tsx:2157 |
| campo | input | SacTab.tsx:2570 | abaAtiva === 'os' E modalNova | SacTab.tsx:2157 |
| aba ou filtro | Chips {EMPRESAS_OS.map(emp => ({ id: emp, rotulo: emp }))} | SacTab.tsx:2578 | abaAtiva === 'os' E modalNova | SacTab.tsx:1894 |
| campo | select {form.tipo_servico} | SacTab.tsx:2585 | abaAtiva === 'os' E modalNova | SacTab.tsx:1901 |
| campo | select {form.tipo_projeto} | SacTab.tsx:2596 | abaAtiva === 'os' E modalNova | SacTab.tsx:2114 |
| botão ou clique | Botao: novo [onClick={()=>setModalNovoEquip(true)}] | SacTab.tsx:2604 | abaAtiva === 'os' E modalNova | SacTab.tsx:1920 |
| campo | select {form.equipamento_nome} | SacTab.tsx:2606 | abaAtiva === 'os' E modalNova | SacTab.tsx:2114 |
| campo | input {form.quantidade} | SacTab.tsx:2614 | abaAtiva === 'os' E modalNova | SacTab.tsx:1930 |
| botão ou clique | Botao: Trocar [onClick={()=>setForm(f=>({...f,garantia_id:null,cobranca:'' as cons…] | SacTab.tsx:2628 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E form.garantia_id | SacTab.tsx:1944 |
| aba ou filtro | Chips {[{ id: 'garantia', rotulo: ROTULOS_COBRANCA.garantia }, { id: 'cobrada', rotulo: ROTULOS_COBRANCA.cobr… | SacTab.tsx:2632 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E form.garantia_id | SacTab.tsx:1948 |
| aviso ou selo | A ficha diz que quem executa é um terceiro ( ) : esta OS fica com o SAC e não entra na fila da Adaptação (o v… | SacTab.tsx:2641 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E form.garantia_id E form.quem_executa === QUEM_EXECUTA_TERCEIRO | SacTab.tsx:1959 |
| aviso ou selo | Não foi possível ler os atendimentos de garantia ( ). | SacTab.tsx:2651 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.erro | SacTab.tsx:1967 |
| botão ou clique | Botao: Tentar de novo [onClick={()=>setFichas({ lista: [], erro: '', carregando: false, li…] | SacTab.tsx:2651 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.erro | SacTab.tsx:1967 |
| aviso ou selo | Nenhum atendimento de garantia liberado para gerar OS. Abra ou conduza a ficha na aba Garantia (a avaliação t… | SacTab.tsx:2653 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.lida && !fichas.erro && fichas.lista.length === 0 | SacTab.tsx:1969 |
| botão ou clique | Botao: Abrir a aba Garantia [onClick={()=>{ setModalNova(false); setAbaAtiva('garantia'); }}] | SacTab.tsx:2653 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.lida && !fichas.erro && fichas.lista.length === 0 | SacTab.tsx:1969 |
| campo | select "Atendimento de garantia" | SacTab.tsx:2658 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' E NÃO (form.garantia_id) E fichas.lista.length > 0 | SacTab.tsx:1974 |
| campo | input | SacTab.tsx:2675 | abaAtiva === 'os' E modalNova E equipLista.length > 1 | SacTab.tsx:1991 |
| aviso ou selo | # | SacTab.tsx:2683 | abaAtiva === 'os' E modalNova E equipLista.length > 1 | SacTab.tsx:2116 |
| campo | input {eq.marca} | SacTab.tsx:2690 | abaAtiva === 'os' E modalNova | SacTab.tsx:2190 |
| campo | SelectVeiculo "Procure o veículo (marca, modelo ou ano)" | SacTab.tsx:2698 | abaAtiva === 'os' E modalNova E (form.is_veiculo \|\| isVeicular(form.tipo_projeto)) | SacTab.tsx:2015 |
| campo | input {eq.modelo} | SacTab.tsx:2702 | abaAtiva === 'os' E modalNova E NÃO ((form.is_veiculo \|\| isVeicular(form.tipo_projeto))) | SacTab.tsx:2190 |
| campo | input {eq.chassi} | SacTab.tsx:2709 | abaAtiva === 'os' E modalNova E (form.is_veiculo \|\| isVeicular(form.tipo_projeto)) | SacTab.tsx:2190 |
| campo | input {eq.numero_serie} | SacTab.tsx:2715 | abaAtiva === 'os' E modalNova E NÃO ((form.is_veiculo \|\| isVeicular(form.tipo_projeto))) | SacTab.tsx:2190 |
| campo | textarea {eq.defeito} | SacTab.tsx:2722 | abaAtiva === 'os' E modalNova | SacTab.tsx:2039 |
| campo | MencaoTextarea "Observações adicionais... @Nome para mencionar alguém" | SacTab.tsx:2732 | abaAtiva === 'os' E modalNova | SacTab.tsx:2049 |
| campo | ClienteAutocomplete {form.cliente_nome} | SacTab.tsx:2742 | abaAtiva === 'os' E modalNova | SacTab.tsx:2058 |
| campo | input {form.empresa_orgao} | SacTab.tsx:2748 | abaAtiva === 'os' E modalNova | SacTab.tsx:2064 |
| campo | input {form.cpf_cnpj} | SacTab.tsx:2750 | abaAtiva === 'os' E modalNova | SacTab.tsx:2066 |
| campo | input {form.endereco} | SacTab.tsx:2754 | abaAtiva === 'os' E modalNova | SacTab.tsx:2070 |
| campo | CampoTelefone | SacTab.tsx:2756 | abaAtiva === 'os' E modalNova | SacTab.tsx:2072 |
| campo | input {form.email} | SacTab.tsx:2758 | abaAtiva === 'os' E modalNova | SacTab.tsx:2074 |
| campo | input {form.prazo_orcamento} | SacTab.tsx:2768 | abaAtiva === 'os' E modalNova E form.tipo_servico !== 'Garantia' | SacTab.tsx:2113 |
| campo | input {form.data_prevista_entrega} | SacTab.tsx:2773 | abaAtiva === 'os' E modalNova E form.tipo_servico === 'Garantia' | SacTab.tsx:2186 |
| campo | input {form.previsao_chegada_veiculo} | SacTab.tsx:2778 | abaAtiva === 'os' E modalNova E (form.is_veiculo \|\| isVeicular(form.tipo_projeto)) && form.tipo_avaliacao !== 'Remota' && !(form.tipo_servico === 'Garantia' && form.quem_executa === QUEM_EXECUTA_TERCEIRO) | SacTab.tsx:2186 |
| campo | CampoMoeda "0,00" | SacTab.tsx:2791 | abaAtiva === 'os' E modalNova E hasDespesas | SacTab.tsx:2276 |
| campo | CampoMoeda "0,00" | SacTab.tsx:2794 | abaAtiva === 'os' E modalNova E hasDespesas | SacTab.tsx:2276 |
| campo | CampoMoeda "0,00" | SacTab.tsx:2797 | abaAtiva === 'os' E modalNova E hasDespesas | SacTab.tsx:2276 |
| aviso ou selo | Total: R$ , . 0 , . 0 , . 0 pt-BR | SacTab.tsx:2800 | abaAtiva === 'os' E modalNova E hasDespesas | SacTab.tsx:2116 |
| campo | input {v} | SacTab.tsx:2825 | abaAtiva === 'os' E modalNova E form.is_veiculo E NÃO (form.tipo_servico === 'Garantia' && (form.cobranca \|\| 'garantia') === 'garantia') | SacTab.tsx:2149 |
| campo | input | SacTab.tsx:2841 | abaAtiva === 'os' E modalNova E form.is_veiculo | SacTab.tsx:2200 |
| aviso ou selo | A OS será encaminhada automaticamente para o Laboratório para diagnóstico e elaboração do orçamento. | SacTab.tsx:2853 | abaAtiva === 'os' E modalNova E !form.is_veiculo && form.tipo_servico !== 'Garantia' && !form._viagem_id | SacTab.tsx:2169 |
| aviso ou selo | Garantia é aprovada automaticamente . O Laboratório receberá a OS para execução direta. | SacTab.tsx:2856 | abaAtiva === 'os' E modalNova E !form.is_veiculo && form.tipo_servico === 'Garantia' | SacTab.tsx:2172 |
| campo | input "Ex: Carregador, Manual, Cabo USB..." | SacTab.tsx:2873 | abaAtiva === 'os' E modalNova | SacTab.tsx:2335 |
| botão ou clique | Botao: Add [onClick={()=>{ if(acessInput.trim()){ setForm(f=>({...f,acessorios:…] | SacTab.tsx:2876 | abaAtiva === 'os' E modalNova | SacTab.tsx:2192 |
| campo | input | SacTab.tsx:2884 | abaAtiva === 'os' E modalNova E NÃO (form.acessorios.length === 0) | SacTab.tsx:2200 |
| botão ou clique | Botao: "Remover acessório" [onClick={async ()=>{ if (!await confirmarRemocao('o acessório "' + …] | SacTab.tsx:2887 | abaAtiva === 'os' E modalNova E NÃO (form.acessorios.length === 0) | SacTab.tsx:2369 |
| pergunta | 'o acessório "' + a.descricao + '"' | SacTab.tsx:2888 | abaAtiva === 'os' E modalNova E NÃO (form.acessorios.length === 0) | SacTab.tsx:2204 |
| campo | input | SacTab.tsx:2901 | abaAtiva === 'os' E modalNova | SacTab.tsx:2426 |
| campo | input | SacTab.tsx:2907 | abaAtiva === 'os' E modalNova | SacTab.tsx:312 |
| campo | input "Pode ser diferente do cliente" | SacTab.tsx:2919 | abaAtiva === 'os' E modalNova E !(form.tipo_servico === 'Garantia' && (form.cobranca \|\| 'garantia') === 'garantia') | SacTab.tsx:2335 |
| campo | input {form.razao_social_faturamento} | SacTab.tsx:2922 | abaAtiva === 'os' E modalNova E !(form.tipo_servico === 'Garantia' && (form.cobranca \|\| 'garantia') === 'garantia') | SacTab.tsx:2362 |
| campo | input {form.endereco_faturamento} | SacTab.tsx:2926 | abaAtiva === 'os' E modalNova E !(form.tipo_servico === 'Garantia' && (form.cobranca \|\| 'garantia') === 'garantia') | SacTab.tsx:2362 |
| campo | CampoMoeda "0,00" | SacTab.tsx:2935 | abaAtiva === 'os' E modalNova | SacTab.tsx:2335 |
| campo | CampoMoeda "0,00" | SacTab.tsx:2938 | abaAtiva === 'os' E modalNova | SacTab.tsx:2335 |
| aviso ou selo | Esta OS nasce ligada à viagem « sem título ». Ela não abre demanda no Laboratório: o técnico leva a OS impres… | SacTab.tsx:2944 | abaAtiva === 'os' E modalNova E form._viagem_id | SacTab.tsx:2260 |
| botão ou clique | Botao: Remover [onClick={()=>{setForm(f=>({...f,crm_oportunidade_id:null,_crm_titul…] | SacTab.tsx:2953 | abaAtiva === 'os' E modalNova E form.crm_oportunidade_id | SacTab.tsx:2369 |
| campo | input "Buscar oportunidade CRM para vincular..." | SacTab.tsx:2960 | abaAtiva === 'os' E modalNova E NÃO (form.crm_oportunidade_id) | SacTab.tsx:2421 |
| botão ou clique | div: — [onClick={()=>{setForm(f=>({...f,crm_oportunidade_id:c.id,_crm_titul…] | SacTab.tsx:2980 | abaAtiva === 'os' E modalNova E NÃO (form.crm_oportunidade_id) E crmSugestoes.length > 0 | SacTab.tsx:2381 |
| botão ou clique | Botao: Salvando... ABRIR OS [onClick={criarOS}] | SacTab.tsx:2998 | abaAtiva === 'os' E modalNova E disabled={salvando} | SacTab.tsx:2408 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalNova(false)}] | SacTab.tsx:2999 | abaAtiva === 'os' E modalNova | SacTab.tsx:1863 |
| janela | "modal-overlay" | SacTab.tsx:3010 | abaAtiva === 'os' E modalOrc | SacTab.tsx:2407 |
| aviso ou selo | Diagnóstico do Lab: | SacTab.tsx:3018 | abaAtiva === 'os' E modalOrc E modalOrc.observacoes_lab | SacTab.tsx:2325 |
| campo | CampoMoeda "Ex: 1.500,00" | SacTab.tsx:3022 | abaAtiva === 'os' E modalOrc | SacTab.tsx:2421 |
| campo | textarea "Ex: 50% entrada + 50% na retirada" | SacTab.tsx:3027 | abaAtiva === 'os' E modalOrc | SacTab.tsx:2335 |
| botão ou clique | Botao: ENVIAR AO CLIENTE [onClick={enviarOrcamento}] | SacTab.tsx:3033 | abaAtiva === 'os' E modalOrc | SacTab.tsx:2320 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalOrc(null)}] | SacTab.tsx:3034 | abaAtiva === 'os' E modalOrc | SacTab.tsx:2321 |
| janela | "modal-overlay" | SacTab.tsx:3042 | abaAtiva === 'os' E modalAprov | SacTab.tsx:2444 |
| aviso ou selo | Valor: &nbsp;\|&nbsp; Condições: — | SacTab.tsx:3048 | abaAtiva === 'os' E modalAprov | SacTab.tsx:2505 |
| campo | input {aprovForm.nome} | SacTab.tsx:3054 | abaAtiva === 'os' E modalAprov | SacTab.tsx:2422 |
| campo | input {aprovForm.data_entrega} | SacTab.tsx:3059 | abaAtiva === 'os' E modalAprov | SacTab.tsx:2470 |
| botão ou clique | Botao: Limpar [onClick={()=>setAprovForm(f=>({...f,sig:null}))}] | SacTab.tsx:3067 | abaAtiva === 'os' E modalAprov E aprovForm.sig | SacTab.tsx:2369 |
| botão ou clique | Botao: CONFIRMAR APROVAÇÃO [onClick={salvarAprovacao}] | SacTab.tsx:3073 | abaAtiva === 'os' E modalAprov | SacTab.tsx:2345 |
| botão ou clique | Botao: REPROVAR [onClick={()=>{setModalRepr(modalAprov);setReprForm({motivo:'',data_…] | SacTab.tsx:3074 | abaAtiva === 'os' E modalAprov | SacTab.tsx:2346 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalAprov(null)}] | SacTab.tsx:3075 | abaAtiva === 'os' E modalAprov | SacTab.tsx:2347 |
| janela | "modal-overlay" | SacTab.tsx:3083 | abaAtiva === 'os' E modalRepr | SacTab.tsx:2497 |
| campo | textarea {reprForm.motivo} | SacTab.tsx:3091 | abaAtiva === 'os' E modalRepr | SacTab.tsx:2429 |
| campo | input {reprForm.data_retirada} | SacTab.tsx:3096 | abaAtiva === 'os' E modalRepr | SacTab.tsx:2444 |
| campo | input {reprForm.nome_retirada} | SacTab.tsx:3101 | abaAtiva === 'os' E modalRepr | SacTab.tsx:2512 |
| botão ou clique | Botao: CONFIRMAR REPROVAÇÃO [onClick={reprovar}] | SacTab.tsx:3106 | abaAtiva === 'os' E modalRepr | SacTab.tsx:2380 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalRepr(null)}] | SacTab.tsx:3107 | abaAtiva === 'os' E modalRepr | SacTab.tsx:2381 |
| janela | "modal-overlay" | SacTab.tsx:3117 | abaAtiva === 'os' E modalEntregaVeic | SacTab.tsx:2497 |
| aviso ou selo | Cliente: Veículo: — | SacTab.tsx:3123 | abaAtiva === 'os' E modalEntregaVeic | SacTab.tsx:2504 |
| campo | input "Nome completo do receptor" | SacTab.tsx:3131 | abaAtiva === 'os' E modalEntregaVeic | SacTab.tsx:2421 |
| campo | input | SacTab.tsx:3137 | abaAtiva === 'os' E modalEntregaVeic | SacTab.tsx:2532 |
| botão ou clique | Botao: Limpar [onClick={()=>setSaidaForm(f=>({...f,sig:null}))}] | SacTab.tsx:3145 | abaAtiva === 'os' E modalEntregaVeic E saidaForm.sig | SacTab.tsx:2540 |
| botão ou clique | Botao: Confirmar Entrega [onClick={confirmarEntregaVeicular}] | SacTab.tsx:3151 | abaAtiva === 'os' E modalEntregaVeic | SacTab.tsx:2408 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalEntregaVeic(null)}] | SacTab.tsx:3152 | abaAtiva === 'os' E modalEntregaVeic | SacTab.tsx:2409 |
| janela | "modal-overlay" | SacTab.tsx:3160 | abaAtiva === 'os' E modalAnexar | SacTab.tsx:2520 |
| link | {a.nome} | SacTab.tsx:3177 | abaAtiva === 'os' E modalAnexar E Array.isArray(modalAnexar.arquivos_os) && modalAnexar.arquivos_os.length > 0 E isImg | SacTab.tsx:2473 |
| link | (sem texto) | SacTab.tsx:3181 | abaAtiva === 'os' E modalAnexar E Array.isArray(modalAnexar.arquivos_os) && modalAnexar.arquivos_os.length > 0 E NÃO (isImg) | SacTab.tsx:2473 |
| campo | input | SacTab.tsx:3194 | abaAtiva === 'os' E modalAnexar | SacTab.tsx:2486 |
| botão ou clique | Botao: Enviando... Enviar Arquivos [onClick={async()=>{ if (!(await anexarArquivos(modalAnexar,anexarFi…] | SacTab.tsx:3203 | abaAtiva === 'os' E modalAnexar E disabled={!anexarFiles.length\|\|anexosSendoUpload} | SacTab.tsx:2521 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalAnexar(null)}] | SacTab.tsx:3214 | abaAtiva === 'os' E modalAnexar | SacTab.tsx:2456 |
| janela | "modal-overlay" | SacTab.tsx:3221 | abaAtiva === 'os' E modalAprovCotacao | SacTab.tsx:2552 |
| aviso ou selo | Cliente: Valor: | SacTab.tsx:3227 | abaAtiva === 'os' E modalAprovCotacao | SacTab.tsx:2551 |
| campo | input "Nome completo do aprovador" | SacTab.tsx:3235 | abaAtiva === 'os' E modalAprovCotacao | SacTab.tsx:2511 |
| botão ou clique | Botao: Confirmar Aprovação [onClick={confirmarAprovCotacao}] | SacTab.tsx:3242 | abaAtiva === 'os' E modalAprovCotacao | SacTab.tsx:2498 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalAprovCotacao(null)}] | SacTab.tsx:3243 | abaAtiva === 'os' E modalAprovCotacao | SacTab.tsx:2499 |
| janela | "modal-overlay" | SacTab.tsx:3250 | abaAtiva === 'os' E modalSaida | SacTab.tsx:2634 |
| campo | input {saidaForm.nome} | SacTab.tsx:3258 | abaAtiva === 'os' E modalSaida | SacTab.tsx:2587 |
| campo | input | SacTab.tsx:3263 | abaAtiva === 'os' E modalSaida | SacTab.tsx:2532 |
| botão ou clique | Botao: Limpar [onClick={()=>setSaidaForm(f=>({...f,sig:null}))}] | SacTab.tsx:3271 | abaAtiva === 'os' E modalSaida E saidaForm.sig | SacTab.tsx:2540 |
| botão ou clique | Botao: CONFIRMAR ENTREGA [onClick={salvarSaida}] | SacTab.tsx:3277 | abaAtiva === 'os' E modalSaida | SacTab.tsx:2521 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalSaida(null)}] | SacTab.tsx:3278 | abaAtiva === 'os' E modalSaida | SacTab.tsx:2522 |
| janela | "modal-overlay" | SacTab.tsx:3288 | abaAtiva === 'os' E modalItens | SacTab.tsx:2634 |
| coluna | Código | SacTab.tsx:3301 | abaAtiva === 'os' E modalItens | SacTab.tsx:2701 |
| coluna | Descrição | SacTab.tsx:3302 | abaAtiva === 'os' E modalItens | SacTab.tsx:2646 |
| coluna | Qtd | SacTab.tsx:3303 | abaAtiva === 'os' E modalItens | SacTab.tsx:2647 |
| coluna | Vl. Unit. (R$) | SacTab.tsx:3304 | abaAtiva === 'os' E modalItens | SacTab.tsx:2566 |
| coluna | Total | SacTab.tsx:3305 | abaAtiva === 'os' E modalItens | SacTab.tsx:2567 |
| coluna | (sem texto) | SacTab.tsx:3306 | abaAtiva === 'os' E modalItens | SacTab.tsx:2568 |
| campo | input "Cód." | SacTab.tsx:3313 | abaAtiva === 'os' E modalItens | SacTab.tsx:2657 |
| campo | input "Descrição do item..." | SacTab.tsx:3317 | abaAtiva === 'os' E modalItens | SacTab.tsx:2657 |
| campo | input {item.quantidade} | SacTab.tsx:3321 | abaAtiva === 'os' E modalItens | SacTab.tsx:2618 |
| campo | CampoMoeda {item.valor_unitario} | SacTab.tsx:3325 | abaAtiva === 'os' E modalItens | SacTab.tsx:2657 |
| botão ou clique | Botao: "Remover item" [onClick={async ()=>{ if (!await confirmarRemocao('este item')) retu…] | SacTab.tsx:3332 | abaAtiva === 'os' E modalItens | SacTab.tsx:2594 |
| pergunta | 'este item' | SacTab.tsx:3333 | abaAtiva === 'os' E modalItens | SacTab.tsx:2595 |
| botão ou clique | Botao: Adicionar Linha [onClick={()=>setLocalItens(p=>[...p,{codigo:'',descricao:'',quantid…] | SacTab.tsx:3350 | abaAtiva === 'os' E modalItens | SacTab.tsx:2613 |
| campo | input "Ex: 2.5" | SacTab.tsx:3356 | abaAtiva === 'os' E modalItens | SacTab.tsx:2618 |
| botão ou clique | Botao: Salvar Itens [onClick={async ()=>{ if (await salvarItensOS(modalItens.id, localIt…] | SacTab.tsx:3367 | abaAtiva === 'os' E modalItens | SacTab.tsx:2553 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalItens(null)}] | SacTab.tsx:3368 | abaAtiva === 'os' E modalItens | SacTab.tsx:2554 |
| janela ou peça | EnviarOsAoFiscalModal: [onClose={()=>setModalFiscalOS(null)}] | SacTab.tsx:3375 | abaAtiva === 'os' E modalFiscalOS | SacTab.tsx:2672 |
| janela | "modal-overlay" | SacTab.tsx:3377 | abaAtiva === 'os' E modalEnviarFiscal | SacTab.tsx:2672 |
| aviso ou selo | Informe o nº de série de cada item instalado antes de enviar — o Fiscal precisa dessa informação para emitir … | SacTab.tsx:3384 | abaAtiva === 'os' E modalEnviarFiscal | SacTab.tsx:2730 |
| coluna | Descrição | SacTab.tsx:3391 | abaAtiva === 'os' E modalEnviarFiscal | SacTab.tsx:2646 |
| coluna | Qtd | SacTab.tsx:3392 | abaAtiva === 'os' E modalEnviarFiscal | SacTab.tsx:2647 |
| coluna | Nº de Série | SacTab.tsx:3393 | abaAtiva === 'os' E modalEnviarFiscal | SacTab.tsx:2648 |
| campo | input "Nº de série..." | SacTab.tsx:3402 | abaAtiva === 'os' E modalEnviarFiscal | SacTab.tsx:2747 |
| botão ou clique | Botao: Enviar para Fiscal [onClick={enviarParaFiscal}] | SacTab.tsx:3413 | abaAtiva === 'os' E modalEnviarFiscal | SacTab.tsx:2635 |
| botão ou clique | Botao: Cancelar [onClick={()=>{ setModalEnviarFiscal(null); setFiscalItens([]); }}] | SacTab.tsx:3414 | abaAtiva === 'os' E modalEnviarFiscal | SacTab.tsx:2636 |
| botão ou clique | div: ver Orçamento da Produção Editar Orçamento — Cliente: Total atual: R$ pt-BR ver Nenhum item inserido pel… | SacTab.tsx:3422 | abaAtiva === 'os' E modalOrcProd | SacTab.tsx:2672 |
| aviso ou selo | Total atual: R$ pt-BR | SacTab.tsx:3433 | abaAtiva === 'os' E modalOrcProd E modalOrcProd.valor_orcamento | SacTab.tsx:2684 |
| aba ou filtro | Chips {[{ id:'ver', rotulo:'Visualizar', icone:mdiEyeOutline }, { id:'editar', rotulo:'Editar', icone:mdiPenc… | SacTab.tsx:3438 | abaAtiva === 'os' E modalOrcProd | SacTab.tsx:2689 |
| coluna | Código | SacTab.tsx:3450 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) | SacTab.tsx:2736 |
| coluna | Descrição | SacTab.tsx:3451 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) | SacTab.tsx:2702 |
| coluna | Qtd | SacTab.tsx:3452 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) | SacTab.tsx:2703 |
| coluna | Vl. Unit. | SacTab.tsx:3453 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) | SacTab.tsx:2704 |
| coluna | Total | SacTab.tsx:3454 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' E NÃO ((!orcProdItens \|\| orcProdItens.length === 0)) | SacTab.tsx:2705 |
| aviso ou selo | Editar o orçamento não altera a aprovação — use para corrigir valores antes de comunicar o cliente. | SacTab.tsx:3479 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2730 |
| coluna | Código | SacTab.tsx:3485 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2736 |
| coluna | Descrição | SacTab.tsx:3486 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2702 |
| coluna | Qtd | SacTab.tsx:3487 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2703 |
| coluna | Vl. Unit. | SacTab.tsx:3488 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2704 |
| coluna | Total | SacTab.tsx:3489 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2705 |
| coluna | (sem texto) | SacTab.tsx:3490 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2741 |
| campo | input {item.codigo\|\|''} | SacTab.tsx:3496 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2747 |
| campo | input "Peça / serviço..." | SacTab.tsx:3499 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2750 |
| campo | input {item.quantidade\|\|1} | SacTab.tsx:3502 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2753 |
| campo | CampoMoeda {item.valor_unitario\|\|0} | SacTab.tsx:3505 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2756 |
| botão ou clique | Botao: "Remover item" [onClick={async ()=>{ if (!await confirmarRemocao('este item do orça…] | SacTab.tsx:3511 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2762 |
| pergunta | 'este item do orçamento' | SacTab.tsx:3511 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2762 |
| botão ou clique | Botao: Adicionar Item [onClick={()=>setOrcProdItens(p=>[...p,{codigo:'',descricao:'',quant…] | SacTab.tsx:3526 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2778 |
| botão ou clique | Botao: Fechar [onClick={()=>{setModalOrcProd(null);setOrcProdItens([])}}] | SacTab.tsx:3536 | abaAtiva === 'os' E modalOrcProd E orcProdModo === 'ver' | SacTab.tsx:2677 |
| botão ou clique | Botao: Salvar Alterações [onClick={salvarEdicaoOrcProd}] | SacTab.tsx:3538 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2676 |
| botão ou clique | Botao: Cancelar [onClick={()=>{setModalOrcProd(null);setOrcProdItens([])}}] | SacTab.tsx:3539 | abaAtiva === 'os' E modalOrcProd E NÃO (orcProdModo === 'ver') | SacTab.tsx:2677 |
| janela | "modal-overlay" | SacTab.tsx:3548 | abaAtiva === 'os' E modalAceiteSAC | SacTab.tsx:2815 |
| aviso ou selo | Confirme se o cliente aceitou esta data para entrega/chegada do veículo. | SacTab.tsx:3564 | abaAtiva === 'os' E modalAceiteSAC | SacTab.tsx:2806 |
| botão ou clique | Botao: Cliente Confirmou [onClick={()=>confirmarAceiteSAC(modalAceiteSAC)}] | SacTab.tsx:3569 | abaAtiva === 'os' E modalAceiteSAC | SacTab.tsx:2791 |
| botão ou clique | Botao: Não Confirmou [onClick={()=>rejeitarAceiteSAC(modalAceiteSAC)}] | SacTab.tsx:3570 | abaAtiva === 'os' E modalAceiteSAC | SacTab.tsx:2792 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalAceiteSAC(null)}] | SacTab.tsx:3571 | abaAtiva === 'os' E modalAceiteSAC | SacTab.tsx:2793 |
| janela | "modal-overlay" | SacTab.tsx:3580 | abaAtiva === 'os' E modalNovoEquip | SacTab.tsx:2832 |
| campo | input {novoEquip} | SacTab.tsx:3588 | abaAtiva === 'os' E modalNovoEquip | SacTab.tsx:2843 |
| botão ou clique | Botao: SALVAR [onClick={salvarEquipamento}] | SacTab.tsx:3594 | abaAtiva === 'os' E modalNovoEquip | SacTab.tsx:2816 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalNovoEquip(false)}] | SacTab.tsx:3595 | abaAtiva === 'os' E modalNovoEquip | SacTab.tsx:2817 |
| janela | "modal-overlay" | SacTab.tsx:3603 | abaAtiva === 'os' E modalEditRespOS | SacTab.tsx:2855 |
| campo | ColaboradorSelect "Selecione o responsável..." | SacTab.tsx:3614 | abaAtiva === 'os' E modalEditRespOS | SacTab.tsx:2845 |
| botão ou clique | Botao: SALVAR [onClick={salvarRespOS}] | SacTab.tsx:3623 | abaAtiva === 'os' E modalEditRespOS | SacTab.tsx:2833 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalEditRespOS(null)}] | SacTab.tsx:3624 | abaAtiva === 'os' E modalEditRespOS | SacTab.tsx:2834 |
| janela | "modal-overlay" | SacTab.tsx:3632 | abaAtiva === 'os' E modalPrevisao | SacTab.tsx:2873 |
| campo | input {previsaoNova} | SacTab.tsx:3643 | abaAtiva === 'os' E modalPrevisao | SacTab.tsx:2865 |
| botão ou clique | Botao: SALVAR [onClick={salvarPrevisaoChegada}] | SacTab.tsx:3647 | abaAtiva === 'os' E modalPrevisao | SacTab.tsx:2856 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalPrevisao(null)}] | SacTab.tsx:3648 | abaAtiva === 'os' E modalPrevisao | SacTab.tsx:2857 |
| janela | "modal-overlay" | SacTab.tsx:3656 | abaAtiva === 'os' E modalFinanceiro | SacTab.tsx:2873 |
| campo | CampoMoeda "0,00" | SacTab.tsx:3664 | abaAtiva === 'os' E modalFinanceiro | SacTab.tsx:2880 |
| campo | CampoMoeda "0,00" | SacTab.tsx:3669 | abaAtiva === 'os' E modalFinanceiro | SacTab.tsx:2880 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalFinanceiro(null)}] | SacTab.tsx:3678 | abaAtiva === 'os' E modalFinanceiro | SacTab.tsx:2875 |
| botão ou clique | Botao: Salvar [onClick={salvarFinanceiroOS}] | SacTab.tsx:3679 | abaAtiva === 'os' E modalFinanceiro | SacTab.tsx:2874 |
| botão ou clique | EscolherMovimentoModal: [onClose={() => setMovEscolha(null)} onEscolher={(m: Movimento) => { const os = movEs… | SacTab.tsx:3686 | abaAtiva === 'os' E movEscolha | SacTab.tsx:2899 |
| janela ou peça | DadosDoMovimentoModal: [onClose={() => setMovDados(null)}] | SacTab.tsx:3687 | abaAtiva === 'os' E movDados | SacTab.tsx:2902 |
| janela ou peça | SacResumoOS: [onClose={() => setResumoOS(null)}] | SacTab.tsx:3688 | abaAtiva === 'os' E resumoOS | SacTab.tsx:2902 |
| janela ou peça | ModalComprasDaOS: [onClose={() => setComprasOS(null)}] | SacTab.tsx:3689 | abaAtiva === 'os' E comprasOS | SacTab.tsx:2902 |
| janela ou peça | SolicitarServicoDeTerceiro: [onClose={() => setTerceiroOS(null)}] | SacTab.tsx:3692 | abaAtiva === 'os' E terceiroOS | SacTab.tsx:2903 |
| janela ou peça | OplAcompModal: [onClose={() => setModalAcomp(null)}] | SacTab.tsx:3697 | abaAtiva === 'os' E modalAcomp | SacTab.tsx:2913 |

## src/SacResumoOS.tsx (18)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: SAC · OS de veículo OS de equipamento ` · ${os.tipo_servico}` OS · ` · entrega ${previsao}` Acompanhamen… | SacResumoOS.tsx:80 | sempre | SacResumoOS.tsx:77 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | SacResumoOS.tsx:89 | sempre | SacOrdens.tsx:134 |
| botão ou clique | Botao: Acompanhamento [onClick={onAcompanhamento}] | SacResumoOS.tsx:94 | onAcompanhamento | SacResumoOS.tsx:214 |
| botão ou clique | Botao: Copiar link [onClick={() => copiarLinkDoRegistroComAviso('sac', 'os', os.id, 'da…] | SacResumoOS.tsx:95 | sempre | SacResumoOS.tsx:219 |
| link e endereço | copiarLinkDoRegistroComAviso('sac', 'os', os.id, 'da OS') | SacResumoOS.tsx:95 | sempre | SacResumoOS.tsx:219 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | SacResumoOS.tsx:96 | sempre | SacResumoOS.tsx:77 |
| botão ou clique | Botao: Abrir a ficha [onClick={onAbrirFicha}] | SacResumoOS.tsx:115 | (progresso \|\| (os.garantia_id && onAbrirFicha)) E os.garantia_id && onAbrirFicha | SacResumoOS.tsx:77 |
| aviso ou selo | ✗ ✓ | SacResumoOS.tsx:141 | acessorios.length > 0 | SacResumoOS.tsx:110 |
| coluna | Código | SacResumoOS.tsx:152 | itens.length > 0 | SacResumoOS.tsx:119 |
| coluna | Descrição | SacResumoOS.tsx:152 | itens.length > 0 | SacResumoOS.tsx:119 |
| coluna | Qtd. | SacResumoOS.tsx:152 | itens.length > 0 | SacResumoOS.tsx:119 |
| coluna | Unitário | SacResumoOS.tsx:152 | itens.length > 0 | SacResumoOS.tsx:119 |
| coluna | Total | SacResumoOS.tsx:152 | itens.length > 0 | SacResumoOS.tsx:119 |
| link | Arquivo | SacResumoOS.tsx:190 | comDocumentos | SacResumoOS.tsx:162 |
| link | Assinatura da aprovação | SacResumoOS.tsx:191 | comDocumentos E os.assinatura_aprovacao_url | SacResumoOS.tsx:157 |
| link | Assinatura da saída | SacResumoOS.tsx:192 | comDocumentos E os.assinatura_saida_url | SacResumoOS.tsx:158 |
| link | Foto de entrada | SacResumoOS.tsx:193 | comDocumentos | SacResumoOS.tsx:131 |
| link | Foto de saída | SacResumoOS.tsx:194 | comDocumentos | SacResumoOS.tsx:131 |

## src/MoverOsModal.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: [onClick={e => { if (e.target === e.currentTarget) onClose(); }}] | MoverOsModal.tsx:17 | sempre | MoverOsModal.tsx:18 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | MoverOsModal.tsx:21 | sempre | MoverOsModal.tsx:69 |
| janela ou peça | Moldura: A OS está em . Para onde ela vai? avancar ` → ${m.para}` Fechar [onClose={onClose}] | MoverOsModal.tsx:32 | sempre | MoverOsModal.tsx:18 |
| botão ou clique | Botao: avancar ` → ${m.para}` [onClick={() => onEscolher(m)}] | MoverOsModal.tsx:37 | sempre | MoverOsModal.tsx:22 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | MoverOsModal.tsx:43 | sempre | MoverOsModal.tsx:19 |
| janela ou peça | Moldura: → * select area Falta preencher: · Salvando... Confirmar Cancelar [onClose={onClose}] | MoverOsModal.tsx:85 | sempre | MoverOsModal.tsx:68 |
| campo | select {'mover-' + c.chave} | MoverOsModal.tsx:92 | c.tipo === 'select' | MoverOsModal.tsx:78 |
| campo | textarea {'mover-' + c.chave} | MoverOsModal.tsx:96 | NÃO (c.tipo === 'select') E c.tipo === 'area' | MoverOsModal.tsx:82 |
| campo | input {'mover-' + c.chave} | MoverOsModal.tsx:98 | NÃO (c.tipo === 'select') E NÃO (c.tipo === 'area') | MoverOsModal.tsx:84 |
| aviso ou selo | Falta preencher: · | MoverOsModal.tsx:103 | faltas.length > 0 | MoverOsModal.tsx:89 |
| botão ou clique | Botao: Salvando... Confirmar [onClick={confirmar}] | MoverOsModal.tsx:106 | disabled={salvando} | MoverOsModal.tsx:69 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | MoverOsModal.tsx:107 | disabled={salvando} | MoverOsModal.tsx:70 |

## src/PassagemEmLoteModal.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: Passar as OS do lote O que fazer com as OS avancar cancelar ` → ${p.para}` ( OS) As OS marcadas serão ca… | PassagemEmLoteModal.tsx:44 | sempre | PassagemEmLoteModal.tsx:45 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | PassagemEmLoteModal.tsx:48 | disabled={salvando} | PassagemEmLoteModal.tsx:46 |
| campo | select "passagem-escolha" | PassagemEmLoteModal.tsx:53 | disabled={salvando} | PassagemEmLoteModal.tsx:54 |
| aviso ou selo | As OS marcadas serão canceladas . Elas saem do quadro e da lista (ficam no filtro de status "Cancelada"). A d… | PassagemEmLoteModal.tsx:59 | cancelar | PassagemEmLoteModal.tsx:60 |
| aviso ou selo | A mesma passagem vale para todas as OS marcadas: . Cada OS só passa se ainda estiver na etapa em que está ago… | PassagemEmLoteModal.tsx:60 | NÃO (cancelar) | PassagemEmLoteModal.tsx:61 |
| botão ou clique | Botao: Desmarcar todas Marcar todas [onClick={() => setMarcadas(todasMarcadas ? new Set() : new Set(list…] | PassagemEmLoteModal.tsx:65 | lista.length > 1 E disabled={salvando} | PassagemEmLoteModal.tsx:66 |
| campo | input | PassagemEmLoteModal.tsx:70 | disabled={salvando} | PassagemEmLoteModal.tsx:71 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | PassagemEmLoteModal.tsx:73 | sempre | PassagemEmLoteModal.tsx:74 |
| campo | select {'passagem-' + c.chave} | PassagemEmLoteModal.tsx:84 | c.tipo === 'select' E disabled={salvando} | PassagemEmLoteModal.tsx:85 |
| campo | textarea {'passagem-' + c.chave} | PassagemEmLoteModal.tsx:88 | NÃO (c.tipo === 'select') E c.tipo === 'area' E disabled={salvando} | PassagemEmLoteModal.tsx:89 |
| campo | input {'passagem-' + c.chave} | PassagemEmLoteModal.tsx:90 | NÃO (c.tipo === 'select') E NÃO (c.tipo === 'area') E disabled={salvando} | PassagemEmLoteModal.tsx:91 |
| aviso ou selo | Falta preencher: · | PassagemEmLoteModal.tsx:95 | faltas.length > 0 | PassagemEmLoteModal.tsx:96 |
| botão ou clique | Botao: Gravando... `Cancelar ${escolhidas.length > 1 ? escolhidas.length + ' OS' : 'a OS'}` `${passagem.rotul… | PassagemEmLoteModal.tsx:98 | disabled={salvando} | PassagemEmLoteModal.tsx:46 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | PassagemEmLoteModal.tsx:101 | disabled={salvando} | PassagemEmLoteModal.tsx:49 |

## src/RegistrarAtendimentoModal.tsx (11)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: O serviço já foi feito fora da fábrica. A OS vai direto para Concluído , sem passar pela Produção, e o r… | RegistrarAtendimentoModal.tsx:34 | sempre | RegistrarAtendimentoModal.tsx:33 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | RegistrarAtendimentoModal.tsx:38 | disabled={salvando} | RegistrarAtendimentoModal.tsx:34 |
| aviso ou selo | O serviço já foi feito fora da fábrica. A OS vai direto para Concluído , sem passar pela Produção, e o regist… | RegistrarAtendimentoModal.tsx:41 | sempre | RegistrarAtendimentoModal.tsx:38 |
| botão ou clique | Botao: Desmarcar todas Marcar todas [onClick={() => setMarcadas(todasMarcadas ? new Set() : new Set(list…] | RegistrarAtendimentoModal.tsx:46 | lista.length > 1 | RegistrarAtendimentoModal.tsx:43 |
| campo | input | RegistrarAtendimentoModal.tsx:51 | disabled={salvando} | RegistrarAtendimentoModal.tsx:48 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | RegistrarAtendimentoModal.tsx:54 | sempre | RegistrarAtendimentoModal.tsx:51 |
| campo | textarea {'registro-' + c.chave} | RegistrarAtendimentoModal.tsx:65 | c.tipo === 'area' E disabled={salvando} | RegistrarAtendimentoModal.tsx:62 |
| campo | input {'registro-' + c.chave} | RegistrarAtendimentoModal.tsx:66 | NÃO (c.tipo === 'area') E disabled={salvando} | RegistrarAtendimentoModal.tsx:63 |
| aviso ou selo | Falta preencher: · | RegistrarAtendimentoModal.tsx:76 | faltas.length > 0 | RegistrarAtendimentoModal.tsx:73 |
| botão ou clique | Botao: Registrando... `Registrar ${escolhidas.length} OS` Registrar atendimento [onClick={confirmar}] | RegistrarAtendimentoModal.tsx:79 | disabled={salvando} | RegistrarAtendimentoModal.tsx:34 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RegistrarAtendimentoModal.tsx:80 | disabled={salvando} | RegistrarAtendimentoModal.tsx:35 |

## src/EnviarOsAoFiscalModal.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `${os.numero_os} enviada ao Fiscal. Quando a nota for emitida, a OS volta para você entregar.` | EnviarOsAoFiscalModal.tsx:46 | sempre | EnviarOsAoFiscalModal.tsx:46 |
| botão ou clique | div: Enviar ao Fiscal — · O Fiscal emite a nota e a OS volta para você entregar. O dia da nota passa a ser a … | EnviarOsAoFiscalModal.tsx:53 | sempre | EnviarOsAoFiscalModal.tsx:53 |
| aviso ou selo | O Fiscal emite a nota e a OS volta para você entregar. O dia da nota passa a ser a data de faturamento da OS … | EnviarOsAoFiscalModal.tsx:60 | sempre | EnviarOsAoFiscalModal.tsx:61 |
| campo | CampoMoeda "0,00" | EnviarOsAoFiscalModal.tsx:64 | sempre | EnviarOsAoFiscalModal.tsx:63 |
| campo | input "só os números, ou com pontos e traço" | EnviarOsAoFiscalModal.tsx:69 | sempre | EnviarOsAoFiscalModal.tsx:68 |
| campo | input "efo-razao" | EnviarOsAoFiscalModal.tsx:74 | sempre | EnviarOsAoFiscalModal.tsx:73 |
| campo | input "efo-end" | EnviarOsAoFiscalModal.tsx:78 | sempre | EnviarOsAoFiscalModal.tsx:77 |
| aviso ou selo | <Faixa tom="erro"> | EnviarOsAoFiscalModal.tsx:81 | erro | EnviarOsAoFiscalModal.tsx:56 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | EnviarOsAoFiscalModal.tsx:84 | disabled={salvando} | EnviarOsAoFiscalModal.tsx:56 |
| botão ou clique | Botao: Enviando... Enviar ao Fiscal [onClick={enviar}] | EnviarOsAoFiscalModal.tsx:85 | disabled={salvando \|\| falta.length > 0 \|\| valorInvalido} | EnviarOsAoFiscalModal.tsx:55 |

