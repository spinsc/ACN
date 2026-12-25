# Inventário: etapa 3, fatia 1 (tela do PCP)

**Só desta fatia:** `PCPTab.tsx`, `PcpAcompanhando.tsx`, `AguardandoComercial.tsx` (a tabela), `PreviaDoKitingTela.tsx`, janelas do kiting e do motivo da espera.
**Fatia 2:** `ConfigurarOp.tsx`, `OpItens.tsx` (editor da BOM), `TopoDaOpTela.tsx`, `ColarListaDaBomTela.tsx`, `AplicarEstrutura.tsx`, `SolicitarDesenvolvimento.tsx`, `DevolverLoteTela.tsx`.
**Compartilhados usados:** `AcnTabShared.tsx` (`LinkOpl`, `VeiculoOuEnvio`, `filtrarOpls`), `SinaisDaEstruturaTela.tsx`, `ResumoLoteOpl.tsx`, `DevolverOp.tsx`, `DemandaItens.tsx`, `PinturaSerralheria.tsx`.


Feito sobre `origin/main` 1c8e6620. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/PCPTab.tsx (177)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | `${acao} ${textoAcao}` | PCPTab.tsx:91 | sempre | PCPTab.tsx:99 |
| aviso ou selo | {frasePcpVe(resumo)} | PCPTab.tsx:108 | sempre | PCPTab.tsx:133 |
| aviso ou selo | <Selo familia={c.familia} ponto={false}> | PCPTab.tsx:119 | sempre | PCPTab.tsx:144 |
| link e endereço | useAbaNoEndereco({ tela: 'pcp', inicial: () => (window.__acnDeepLink?.contexto === 'demanda_avulsa' ? 'demand… | PCPTab.tsx:222 | sempre | PCPTab.tsx:252 |
| chega de fora | window.__acnDeepLink?.contexto | PCPTab.tsx:222 | sempre | PCPTab.tsx:252 |
| link e endereço | useFiltroNoEndereco({ tela: 'pcp', aba: 'triagem', chave: 'fila', padrao: 'todas', validar: ehFiltroDoPcp }) | PCPTab.tsx:242 | sempre | PCPTab.tsx:272 |
| link e endereço | useFiltroNoEndereco({ tela: 'pcp', aba: 'triagem', chave: 'ordem', padrao: 'prazo', validar: ehOrdemDoPcp }) | PCPTab.tsx:243 | sempre | PCPTab.tsx:273 |
| chega de fora | 'keydown' | PCPTab.tsx:253 | sempre | PCPTab.tsx:289 |
| atualização periódica | intervaloVisivel(()=>fetchAll(true, true),60000) | PCPTab.tsx:289 | sempre | PCPTab.tsx:325 |
| mensagem | fraseDaFalhaDeGravacao(r.resultado, String(opl.opl), descricao, r.erro) | PCPTab.tsx:306 | sempre | PCPTab.tsx:342 |
| mensagem | `${oQueFoiFeito}, mas o histórico de movimentação da OP não recebeu a linha: ${motivo}. Avise a TI se isso se… | PCPTab.tsx:312 | se motivo | PCPTab.tsx:348 |
| mensagem | 'Não foi possível ler o cadastro do item (' + explicarErroDoBanco(erroItem) + '). A solicitação não foi liber… | PCPTab.tsx:351 | se erroItem | PCPTab.tsx:388 |
| mensagem | 'Não foi possível criar a OFI: ' + explicarErroDoBanco(error) | PCPTab.tsx:363 | se itemRow?.origem_producao === 'interna' && itemRow?.setor_fabricante E se error | PCPTab.tsx:400 |
| mensagem | 'Não foi possível criar o pedido de compra: ' + explicarErroDoBanco(error) | PCPTab.tsx:379 | se error | PCPTab.tsx:416 |
| mensagem | erro | PCPTab.tsx:440 | se codigo !== null E se erro | PCPTab.tsx:477 |
| pergunta | `${aviso}\n\nLiberar a produção da OP ${opl.opl} mesmo assim?` | PCPTab.tsx:470 | aviso | PCPTab.tsx:507 |
| pergunta | `Puxar ${quem} de volta do Almoxarifado\n\nPor quê? O motivo fica no histórico e vai no aviso a quem separa.` | PCPTab.tsx:485 | sempre | PCPTab.tsx:522 |
| mensagem | erro | PCPTab.tsx:488 | se erro | PCPTab.tsx:525 |
| mensagem | `${r.puxadas.length === 1 ? `A OP ${r.puxadas[0].opl} voltou` : `${r.puxadas.length} OPs voltaram`} para o PC… | PCPTab.tsx:493 | se r.puxadas.length | PCPTab.tsx:530 |
| pergunta | perguntaDoPedido(r.comecaram) | PCPTab.tsx:494 | r.comecaram.length | PCPTab.tsx:531 |
| mensagem | 'Pedido de devolução enviado a quem está separando.' | PCPTab.tsx:497 | se r.comecaram.length && await confirmar(perguntaDoPedido(r.comecaram)) E se !doPedido.length | PCPTab.tsx:534 |
| mensagem | `Não foi possível fazer tudo:\n${problemas.join('\n')}` | PCPTab.tsx:500 | se problemas.length | PCPTab.tsx:537 |
| mensagem | 'Nenhuma unidade de envio deste lote está pronta para embalagem.' | PCPTab.tsx:524 | se pendentes.length === 0 | PCPTab.tsx:561 |
| pergunta | `Liberar embalagem de ${pendentes.length} unidade(s) de ${grupo.base}?` | PCPTab.tsx:526 | sempre | PCPTab.tsx:563 |
| mensagem | fraseDoLoteQueParou(String(opl.opl), r.resultado, r.erro, liberadas.length, oQueOLoteFez('embalagem')) | PCPTab.tsx:534 | se r.resultado !== 'gravou' | PCPTab.tsx:571 |
| mensagem | 'A OP foi liberada, mas a reserva de estoque falhou: ' + res.erro | PCPTab.tsx:566 | se res?.erro | PCPTab.tsx:603 |
| mensagem | 'Nenhuma unidade deste lote está aguardando a liberação do kiting.' | PCPTab.tsx:591 | se !ops.length | PCPTab.tsx:628 |
| mensagem | ops.length === 1 ? 'Configure a OP antes de liberar o kiting: feche a BOM (estrutura, perguntas do carro e li… | PCPTab.tsx:597 | se semBom.length E se !grupo \|\| !prontas.length | PCPTab.tsx:634 |
| pergunta | perguntaSoAsProntas(prontas, semBom) | PCPTab.tsx:602 | se semBom.length | PCPTab.tsx:639 |
| mensagem | barra | PCPTab.tsx:609 | se barra | PCPTab.tsx:646 |
| mensagem | barra | PCPTab.tsx:683 | se barra | PCPTab.tsx:720 |
| mensagem | 'Não foi possível concluir a liberação do kiting: ' + explicarErroDoBanco(e) + '\n\nConfira a lista: parte da… | PCPTab.tsx:699 | sempre | PCPTab.tsx:736 |
| mensagem | 'Nenhuma unidade deste lote está aguardando a liberação do kiting.' | PCPTab.tsx:714 | se pendentes.length === 0 | PCPTab.tsx:751 |
| pergunta | `Liberar kiting (Almoxarifado) para ${pendentes.length} unidade(s) de ${grupo.base}?` | PCPTab.tsx:716 | !jaConfirmado | PCPTab.tsx:753 |
| mensagem | fraseDoLoteQueParou(String(opl.opl), r.resultado, r.erro, liberadas.length, oQueOLoteFez('kiting')) | PCPTab.tsx:728 | se r.resultado === 'erro' | PCPTab.tsx:765 |
| mensagem | `Não foi possível liberar ${puladas.length} unidade(s): mudaram de etapa desde que a lista foi atualizada, ou… | PCPTab.tsx:737 | se puladas.length | PCPTab.tsx:774 |
| mensagem | 'Nenhuma unidade deste lote está pronta para liberar a produção (falta o kit).' | PCPTab.tsx:759 | se pendentes.length === 0 | PCPTab.tsx:796 |
| pergunta | `${aviso ? `${aviso}\n\n` : ''}Liberar produção para ${pendentes.length} unidade(s) de ${grupo.base}?` | PCPTab.tsx:762 | sempre | PCPTab.tsx:799 |
| mensagem | fraseDoLoteQueParou(String(opl.opl), r.resultado, r.erro, liberadas.length, oQueOLoteFez('producao')) | PCPTab.tsx:770 | se r.resultado !== 'gravou' | PCPTab.tsx:807 |
| pergunta | `Avisar o Almoxarifado que a pendência da OP ${opl.opl} foi sanada?\n\nO kit só fecha quando o Almoxarifado c… | PCPTab.tsx:783 | sempre | PCPTab.tsx:820 |
| mensagem | `Não foi possível avisar o Almoxarifado sobre a OP ${opl.opl}: ${explicarErroDoBanco(erroSanar)}` | PCPTab.tsx:787 | se erroSanar | PCPTab.tsx:824 |
| mensagem | `A OP ${opl.opl} mudou enquanto a tela estava aberta: nada foi gravado. A lista foi atualizada.` | PCPTab.tsx:788 | se !gravadas?.length | PCPTab.tsx:825 |
| aviso ou selo | <Selo familia={s.tom === 'erro' ? 'erro' : 'atencao'} ponto={false}> | PCPTab.tsx:873 | s.tom !== 'neutro' | PCPTab.tsx:915 |
| aviso ou selo | <Selo familia={s.tom === 'erro' ? 'erro' : 'atencao'} ponto={false}> | PCPTab.tsx:893 | s.tom !== 'neutro' | PCPTab.tsx:935 |
| aviso ou selo | Pendente | PCPTab.tsx:918 | !o.status_almox | PCPTab.tsx:959 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_KIT[o.status_almox]} ponto={false}> | PCPTab.tsx:919 | FAMILIA_STATUS_KIT[o.status_almox] | PCPTab.tsx:960 |
| aviso ou selo | Não foi possível ler os pedidos de desenvolvimento ( ). Sem a linha de itens e previsão isso não quer dizer q… | PCPTab.tsx:925 | desenv.erro | PCPTab.tsx:1281 |
| aviso ou selo | Não foi possível conferir o estoque e as compras das OPs ( ). Sem o aviso nas linhas isso não quer dizer que … | PCPTab.tsx:928 | doEstoque.erro | PCPTab.tsx:1284 |
| aviso ou selo | Não foi possível conferir se os serviços de terceiro foram pedidos ( ). Sem o selo " " nas linhas isso não qu… | PCPTab.tsx:931 | comTerceiro.erro | PCPTab.tsx:1287 |
| aviso ou selo | Não foi possível conferir a estrutura do carro ( ). Sem o aviso nas linhas isso não quer dizer que esteja tud… | PCPTab.tsx:935 | erroSinais | PCPTab.tsx:1291 |
| aviso ou selo | Não foi possível ler tudo do PCP ( ). Isso não quer dizer que não haja OP em triagem, material em falta ou so… | PCPTab.tsx:940 | erroLeitura | PCPTab.tsx:1295 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | PCPTab.tsx:940 | erroLeitura | PCPTab.tsx:1295 |
| aviso ou selo | <Faixa tom={a.tom} acao={<Botao pequeno onClick={() => setAvisosFixos(l => l.filter(x => x.id !== a.id))}>Ent… | PCPTab.tsx:947 | sempre | PCPTab.tsx:1301 |
| botão ou clique | Botao: Entendi [onClick={() => setAvisosFixos(l => l.filter(x => x.id !== a.id))}] | PCPTab.tsx:947 | sempre | PCPTab.tsx:1301 |
| aba ou filtro | Abas {[ { id: 'triagem', rotulo: 'Triagem', icone: mdiClipboardTextOutline, classe: 'acn-aba-alerta', contage… | PCPTab.tsx:952 | sempre | PCPTab.tsx:1268 |
| campo | BuscaOplInput "Buscar por OP, chassi, cliente, projeto ou carro (nome ou modelo)..." | PCPTab.tsx:973 | sempre | PCPTab.tsx:1312; o modelo do carro ficou na dica do campo |
| aba ou filtro | Chips {FILTROS_DO_PCP.map(f => ({ id: f.id, rotulo: f.rotulo, titulo: f.titulo \|\| undefined, contagem: f.id… | PCPTab.tsx:976 | !loading && (opls.length > 0 \|\| noComercial.linhas.length > 0 \|\| !!noComercial.erro \|\| vendoComercial \|\| vendoAcompanhando \|\| !!nLiberadas) | PCPTab.tsx:1315 |
| aba ou filtro | Chips {ORDENS_DO_PCP.map(o => ({ id: o.id, rotulo: o.rotulo }))} | PCPTab.tsx:978 | !loading && (opls.length > 0 \|\| noComercial.linhas.length > 0 \|\| !!noComercial.erro \|\| vendoComercial \|\| vendoAcompanhando \|\| !!nLiberadas) E !vendoComercial && !vendoAcompanhando | PCPTab.tsx:1317 |
| aviso ou selo | 1 OP nova na triagem `${opsNovas.length} OPs novas na triagem` ( , … ). | PCPTab.tsx:983 | opsNovas.length > 0 | PCPTab.tsx:1324 |
| botão ou clique | Botao: Atualizar a lista [onClick={() => fetchAll(true)}] | PCPTab.tsx:983 | opsNovas.length > 0 | PCPTab.tsx:1324 |
| coluna | OP / Cliente | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1365 |
| coluna | Veículo | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1365 |
| coluna | Qtd | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1365 |
| coluna | Tipo Projeto | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1365 |
| coluna | Situação | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1365 |
| coluna | Prazo | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1365 |
| coluna | No PCP | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1365 |
| coluna | Ações | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1365 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_PCP[o.status_geral] \|\| 'neutro'} ponto={false}> | PCPTab.tsx:1034 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:969 |
| aviso ou selo | Sem BOM (Telecom) | PCPTab.tsx:1036 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_bom !== 'BOM Liberado' E nasceuNoTelecom(o) | PCPTab.tsx:971 |
| aviso ou selo | Aguard. BOM | PCPTab.tsx:1037 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_bom !== 'BOM Liberado' E NÃO (nasceuNoTelecom(o)) | PCPTab.tsx:972 |
| aviso ou selo | <SeloKit o={o} /> | PCPTab.tsx:1038 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_almox | PCPTab.tsx:973 |
| aviso ou selo | {r.title} | PCPTab.tsx:1041 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E se r | PCPTab.tsx:976 |
| aviso ou selo | Desenv. pedido | PCPTab.tsx:1043 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E pendenciasDe(o).some((p: Livre) => p.tipo === 'engenharia_desenvolvimento' && p.aberto) | PCPTab.tsx:978 |
| aviso ou selo | Espera: | PCPTab.tsx:1047 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E textoDoMotivoDoPcp(o.pcp_motivo_espera, o.pcp_motivo_obs) | PCPTab.tsx:982 |
| aviso ou selo | <SeloDaEstrutura sinal={sinais.get(String(o.id))} /> | PCPTab.tsx:1050 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:985 |
| aviso ou selo | {TITULO_DO_SELO} | PCPTab.tsx:1051 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E semPedido(o, comTerceiro.ids) | PCPTab.tsx:986 |
| aviso ou selo | {r.title} | PCPTab.tsx:1052 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_geral === 'Em Espera PCP' && doEstoque.sinais.get(String(o.id)) | PCPTab.tsx:987 |
| botão ou clique | Botao: BOM Liberado REVER BOM CONFIGURAR [onClick={()=>setModalConfig({ ops: [o] })}] | PCPTab.tsx:1060 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_geral === 'Em Espera PCP' | PCPTab.tsx:996 |
| botão ou clique | Botao: LIBERAR KITING [onClick={()=>abrirKiting([o])}] | PCPTab.tsx:1067 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_geral === 'Em Espera PCP' | PCPTab.tsx:1000 |
| botão ou clique | Botao: Kit OK LIBERAR PRODUÇÃO LIBERAR C/ PENDÊNCIA [onClick={()=>liberarProducaoUmaVez(o)}] | PCPTab.tsx:1073 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E podeLiberar(o) | PCPTab.tsx:1009 |
| botão ou clique | Botao: LIBERAR EMBALAGEM [onClick={()=>liberarEmbalagemUmaVez(o)}] | PCPTab.tsx:1079 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E prontoParaEmbalagem(o) | PCPTab.tsx:1013 |
| aviso ou selo | AGUARD. KITING | PCPTab.tsx:1086 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_geral === 'Aguardando Almox' && !o.status_almox | PCPTab.tsx:1017 |
| aviso ou selo | FALTA MATERIAL | PCPTab.tsx:1089 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_almox === 'Falta de Material' | PCPTab.tsx:1018 |
| menu | "Mais ações da OP" | PCPTab.tsx:1091 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1024 |
| item de menu | 'Ver detalhes' | PCPTab.tsx:1092 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1025 |
| item de menu | 'Motivo da espera' | PCPTab.tsx:1093 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!podeMarcarMotivo(o) | PCPTab.tsx:1026 |
| item de menu | 'Nova demanda para esta OP' | PCPTab.tsx:1095 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1028 |
| item de menu | 'Solicitar desenvolvimento à Engenharia' | PCPTab.tsx:1096 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1029 |
| item de menu | 'Liberação parcial p/ Serralheria' | PCPTab.tsx:1098 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=o.status_geral !== 'Em Espera PCP' \|\| !!o.serralheria_status | PCPTab.tsx:1031 |
| item de menu | 'Puxar de volta para o PCP' | PCPTab.tsx:1100 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!podePuxarDeVolta(o, nasceuNoTelecom(o)) | PCPTab.tsx:1033 |
| item de menu | o.status_geral === 'Em Espera PCP' ? 'Devolver ao Comercial' : `Devolver ao ${nomeDeQuemSepara(o)}` | PCPTab.tsx:1102 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1035 |
| aviso ou selo | LOTE — unidades | PCPTab.tsx:1127 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1045 |
| aviso ou selo | carros iguais | PCPTab.tsx:1131 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E lotePedidoIgual(irmaos) | PCPTab.tsx:1047 |
| aviso ou selo | itens diferentes | PCPTab.tsx:1132 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E NÃO (lotePedidoIgual(irmaos)) | PCPTab.tsx:1048 |
| aviso ou selo | <SeloFluxosDoLote unidades={irmaos} /> | PCPTab.tsx:1133 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1049 |
| aviso ou selo | aguard. BOM/kiting | PCPTab.tsx:1143 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdEspera > 0 | PCPTab.tsx:1057 |
| aviso ou selo | no Almox | PCPTab.tsx:1144 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdAguardAlmox > 0 | PCPTab.tsx:1058 |
| aviso ou selo | prontas p/ Produção | PCPTab.tsx:1145 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdProntoProducao > 0 | PCPTab.tsx:1059 |
| aviso ou selo | prontas p/ Embalagem | PCPTab.tsx:1146 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdProntoEmbalagem > 0 | PCPTab.tsx:1060 |
| aviso ou selo | devolvida/retrabalho | PCPTab.tsx:1147 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdOutros > 0 | PCPTab.tsx:1061 |
| aviso ou selo | já devolvida(s) | PCPTab.tsx:1148 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdDevolvidas > 0 | PCPTab.tsx:1062 |
| aviso ou selo | com motivo de espera | PCPTab.tsx:1149 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E irmaos.filter(o => o.pcp_motivo_espera).length > 0 | PCPTab.tsx:1063 |
| aviso ou selo | <SeloDaEstruturaDoLote sinais={irmaos.map(o => sinais.get(String(o.id)))} /> | PCPTab.tsx:1151 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1065 |
| botão ou clique | Botao: Ocultar unidades `Ver ${irmaos.length} unidades` [onClick={()=>setLotesExpandidos(s=>({...s,[base]:!ex… | PCPTab.tsx:1155 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1390 |
| botão ou clique | Botao: Em Espera PCP BOM Liberado REVER CONFIGURAR ( ) [onClick={()=>setModalConfig({ ops: irmaos.filter(x =>… | PCPTab.tsx:1165 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdEspera > 0 E disabled={processandoLote} | PCPTab.tsx:1079 |
| botão ou clique | Botao: KITING ( ) [onClick={()=>abrirKiting(irmaos.filter(x => x.status_geral === 'Em …] | PCPTab.tsx:1173 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdEspera > 0 E disabled={processandoLote} | PCPTab.tsx:1085 |
| botão ou clique | Botao: PRODUÇÃO ( ) [onClick={()=>umaVez('lote-producao-' + (item as GrupoDeLote).base, …] | PCPTab.tsx:1178 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdProntoProducao > 0 E disabled={processandoLote} | PCPTab.tsx:1093 |
| botão ou clique | Botao: EMBALAGEM ( ) [onClick={()=>umaVez('lote-embalagem-' + (item as GrupoDeLote).base,…] | PCPTab.tsx:1183 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdProntoEmbalagem > 0 E disabled={processandoLote} | PCPTab.tsx:1098 |
| menu | "Mais ações do lote" | PCPTab.tsx:1187 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1107 |
| item de menu | `Devolver ao Comercial (${qtdEspera})` | PCPTab.tsx:1188 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!qtdEspera | PCPTab.tsx:1108 |
| item de menu | 'Motivo da espera' | PCPTab.tsx:1190 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!irmaos.some(podeMarcarMotivo) | PCPTab.tsx:1110 |
| item de menu | 'Puxar de volta para o PCP' | PCPTab.tsx:1192 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!irmaos.some(x => podePuxarDeVolta(x, nasceuNoTelecom(x))) | PCPTab.tsx:1112 |
| item de menu | 'Resumo do lote' | PCPTab.tsx:1194 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) | PCPTab.tsx:1114 |
| coluna | OP | PCPTab.tsx:1225 | oplsFalta.length > 0 | PCPTab.tsx:1451 | PCPTab.tsx:1635; ganhou o X, que não fecha enquanto libera |
| coluna | Veículo | PCPTab.tsx:1225 | oplsFalta.length > 0 | PCPTab.tsx:1451 |
| coluna | Tipo Projeto | PCPTab.tsx:1225 | oplsFalta.length > 0 | PCPTab.tsx:1451 |
| coluna | Situação | PCPTab.tsx:1225 | oplsFalta.length > 0 | PCPTab.tsx:1451 |
| coluna | O que falta | PCPTab.tsx:1226 | oplsFalta.length > 0 | PCPTab.tsx:1452 |
| coluna | Resp. Almox | PCPTab.tsx:1226 | oplsFalta.length > 0 | PCPTab.tsx:1452 |
| coluna | Apontada em | PCPTab.tsx:1226 | oplsFalta.length > 0 | PCPTab.tsx:1452 |
| coluna | Ação | PCPTab.tsx:1226 | oplsFalta.length > 0 | PCPTab.tsx:1452 |
| aviso ou selo | <Selo familia={o.status_almox==='Falta de Material' ? 'erro' : 'atencao'} ponto={false}> | PCPTab.tsx:1238 | oplsFalta.length > 0 | PCPTab.tsx:1464 |
| aviso ou selo | {ag.title} | PCPTab.tsx:1243 | oplsFalta.length > 0 E ag | PCPTab.tsx:1121 |
| aviso ou selo | Almoxarifado avisado | PCPTab.tsx:1250 | oplsFalta.length > 0 E foiAvisado(o) | PCPTab.tsx:1118 |
| botão ou clique | Botao: PENDÊNCIA SANADA [onClick={()=>sanarPendenciaPCPUmaVez(o)}] | PCPTab.tsx:1251 | oplsFalta.length > 0 E NÃO (foiAvisado(o)) | PCPTab.tsx:1119 |
| menu | "Mais ações da OP" | PCPTab.tsx:1256 | oplsFalta.length > 0 | PCPTab.tsx:1122 |
| item de menu | 'Ver detalhes' | PCPTab.tsx:1256 | oplsFalta.length > 0 | PCPTab.tsx:1122 |
| botão ou clique | Botao: ... Liberar [onClick={() => umaVez('solicitacao-' + sol.id, liberarSolicitacaoAl…] | PCPTab.tsx:1323 | solicitacoesAlmox.length > 0 E disabled={liberandoSolic === sol.id} | PCPTab.tsx:1128 |
| coluna | OP | PCPTab.tsx:1345 | oplsSerralheria.length > 0 | PCPTab.tsx:1552 |
| coluna | Veículo | PCPTab.tsx:1345 | oplsSerralheria.length > 0 | PCPTab.tsx:1552 |
| coluna | Cliente | PCPTab.tsx:1345 | oplsSerralheria.length > 0 | PCPTab.tsx:1552 |
| coluna | Status Geral | PCPTab.tsx:1345 | oplsSerralheria.length > 0 | PCPTab.tsx:1552 |
| coluna | Serralheria | PCPTab.tsx:1345 | oplsSerralheria.length > 0 | PCPTab.tsx:1552 |
| coluna | Ação | PCPTab.tsx:1345 | oplsSerralheria.length > 0 | PCPTab.tsx:1552 |
| aviso ou selo | Concluido Concluída Em Serralheria | PCPTab.tsx:1358 | oplsSerralheria.length > 0 | PCPTab.tsx:1134 |
| botão ou clique | Botao: ... SANAR PENDÊNCIA [onClick={()=>umaVez('serralheria-' + o.id, sanarPendenciaSerralheri…] | PCPTab.tsx:1367 | oplsSerralheria.length > 0 E o.serralheria_status==='Concluido' E disabled={sanandoSerralheria===o.id} | PCPTab.tsx:1141 |
| menu | "Mais ações da OP" | PCPTab.tsx:1374 | oplsSerralheria.length > 0 | PCPTab.tsx:1160 |
| item de menu | 'Ver detalhes' | PCPTab.tsx:1374 | oplsSerralheria.length > 0 | PCPTab.tsx:1160 |
| aviso ou selo | Apenas separação Almox + Chicotes / Serralheria / Lab se necessário | PCPTab.tsx:1395 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1574, na barra da aba |
| coluna | Data | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1598 |
| coluna | OP | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1598 |
| coluna | Cliente | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1598 |
| coluna | Tipo | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1598 |
| coluna | Kit Almox | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1598 |
| coluna | Pendência | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1598 |
| coluna | Prev. Entrega | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1598 |
| coluna | Ações | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1598 |
| aviso ou selo | ENVIO DIRETO | PCPTab.tsx:1410 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1584 |
| aviso ou selo | <SeloKit o={o} /> | PCPTab.tsx:1415 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1585 |
| botão ou clique | Botao: LIBERAR EMBALAGEM [onClick={()=>liberarEmbalagemUmaVez(o)}] | PCPTab.tsx:1421 | opls.filter(isEnvioDireto).length > 0 E prontoParaEmbalagem(o) | PCPTab.tsx:1149 |
| menu | "Mais ações da OP" | PCPTab.tsx:1430 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1160 |
| item de menu | 'Ver detalhes' | PCPTab.tsx:1430 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1160 |
| item de menu | 'Nova demanda para esta OP' | PCPTab.tsx:1430 | opls.filter(isEnvioDireto).length > 0 | PCPTab.tsx:1160 |
| janela | "modal-overlay" | PCPTab.tsx:1451 | modalKiting | PCPTab.tsx:1635; ganhou o X, que não fecha enquanto libera |
| botão ou clique | Botao: Marcar todos ( ) [onClick={() => aplicarSugestoes(todos, true)}] | PCPTab.tsx:1484 | modalKiting E sugestaoFab E todos.some((i: number) => !fabPedidos.has(i)) | PCPTab.tsx:1667 |
| botão ou clique | Botao: Todos de ( ) [onClick={() => aplicarSugestoes(doSetor, true)}] | PCPTab.tsx:1489 | modalKiting E sugestaoFab E setoresDaLista.length > 1 | PCPTab.tsx:1672 |
| botão ou clique | Botao: Desmarcar todos [onClick={() => aplicarSugestoes(todos, false)}] | PCPTab.tsx:1492 | modalKiting E sugestaoFab E fabPedidos.size > 0 | PCPTab.tsx:1675 |
| campo | input | PCPTab.tsx:1499 | modalKiting E sugestaoFab | PCPTab.tsx:1682 |
| aviso ou selo | já tem demanda aberta: | PCPTab.tsx:1506 | modalKiting E sugestaoFab E se aberta | PCPTab.tsx:1689 |
| aviso ou selo | o sistema já vai pedir: não precisa marcar | PCPTab.tsx:1507 | modalKiting E sugestaoFab E vaiSerPedidoSozinho(previaKiting, String(a.item_id)) | PCPTab.tsx:1690 |
| campo | FabricacaoInternaEditor | PCPTab.tsx:1517 | modalKiting | PCPTab.tsx:1700 |
| botão ou clique | Botao: Liberando... LIBERAR KITING E ABRIR DEMANDAS LIBERAR KITING [onClick={confirmarKiting}] | PCPTab.tsx:1521 | modalKiting E disabled={liberandoKiting} | PCPTab.tsx:1639 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalKiting(null)}] | PCPTab.tsx:1524 | modalKiting E disabled={liberandoKiting} | PCPTab.tsx:1642 |
| janela ou peça | OplDetalheModal: [onClose={()=>setModalVer(null)}] | PCPTab.tsx:1530 | modalVer | PCPTab.tsx:1706 |
| janela | "modal-overlay" | PCPTab.tsx:1532 | modalMotivo | PCPTab.tsx:1708; ganhou o X |
| campo | select "pcp-motivo" | PCPTab.tsx:1538 | modalMotivo | PCPTab.tsx:1717 |
| campo | input "pcp-motivo-obs" | PCPTab.tsx:1545 | modalMotivo | PCPTab.tsx:1724 |
| botão ou clique | Botao: Salvar motivo [onClick={() => { void salvarMotivo(motivoCod); }}] | PCPTab.tsx:1550 | modalMotivo | PCPTab.tsx:1710 |
| botão ou clique | Botao: Tirar o motivo [onClick={() => { void salvarMotivo(null); }}] | PCPTab.tsx:1551 | modalMotivo E modalMotivo.ops.some(o => o.pcp_motivo_espera) | PCPTab.tsx:1711 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalMotivo(null)}] | PCPTab.tsx:1552 | modalMotivo | PCPTab.tsx:1712 |
| janela ou peça | ResumoLoteOpl: [onClose={() => setResumoLote(null)}] | PCPTab.tsx:1557 | resumoLote | PCPTab.tsx:1730 |
| janela ou peça | ModalDevolverLote: [onClose={() => setDevolverLote(null)}] | PCPTab.tsx:1562 | devolverLote | PCPTab.tsx:1735 |
| janela ou peça | ModalDevolverOp: [onClose={() => setModalDevolver(null)}] | PCPTab.tsx:1566 | modalDevolver | PCPTab.tsx:1739 |
| janela ou peça | ModalConfigurarOp: [onClose={() => setModalConfig(null)}] | PCPTab.tsx:1573 | modalConfig | PCPTab.tsx:1746 |
| janela ou peça | ModalSolicitarDesenvolvimento: [onClose={() => setModalDesenv(null)}] | PCPTab.tsx:1579 | modalDesenv | PCPTab.tsx:1752 |
| janela ou peça | ModalLiberacaoParcialSerralheria: [onClose={() => setModalSerralheria(null)}] | PCPTab.tsx:1583 | modalSerralheria | PCPTab.tsx:1756 |

## src/PcpAcompanhando.tsx (13)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Selo familia={s.tom === 'erro' ? 'erro' : 'atencao'} ponto={false}> | PcpAcompanhando.tsx:15 | s.tom !== 'neutro' | PcpAcompanhando.tsx:15 |
| aviso ou selo | Não foi possível ler as OPs liberadas ( ). Isso não quer dizer que não haja nenhuma esperando. | PcpAcompanhando.tsx:25 | erro | PcpAcompanhando.tsx:23 |
| coluna | OP / Cliente | PcpAcompanhando.tsx:30 | grupos.length > 0 | PcpAcompanhando.tsx:39 |
| coluna | Falta começar | PcpAcompanhando.tsx:30 | grupos.length > 0 | PcpAcompanhando.tsx:39 |
| coluna | Carro | PcpAcompanhando.tsx:30 | grupos.length > 0 | PcpAcompanhando.tsx:39 |
| coluna | Liberada há | PcpAcompanhando.tsx:30 | grupos.length > 0 | PcpAcompanhando.tsx:39 |
| coluna | Prazo | PcpAcompanhando.tsx:30 | grupos.length > 0 | PcpDetalhe.tsx:107 |
| aviso ou selo | unidades | PcpAcompanhando.tsx:36 | grupos.length > 0 E g.unidades.length > 1 | PcpAcompanhando.tsx:45 |
| coluna | OP / Cliente | PcpAcompanhando.tsx:51 | diretas.length > 0 | PcpAcompanhando.tsx:60 |
| coluna | Veículo | PcpAcompanhando.tsx:51 | diretas.length > 0 | PcpDetalhe.tsx:107 |
| coluna | Onde está | PcpAcompanhando.tsx:51 | diretas.length > 0 | PcpAcompanhando.tsx:60 |
| coluna | Prazo | PcpAcompanhando.tsx:51 | diretas.length > 0 | PcpAcompanhando.tsx:39 |
| aviso ou selo | <Selo familia="info" ponto={false}> | PcpAcompanhando.tsx:57 | diretas.length > 0 | PcpAcompanhando.tsx:66 |

## src/AguardandoComercial.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler o que está com o Comercial ( ). Isso não quer dizer que nada esteja lá. | AguardandoComercial.tsx:36 | se erro | PCPTab.tsx:1339 |
| coluna | OP / Cliente | AguardandoComercial.tsx:40 | sempre | AguardandoComercial.tsx:40 |
| coluna | Veículo | AguardandoComercial.tsx:40 | sempre | PcpAcompanhando.tsx:60 |
| coluna | Tipo Projeto | AguardandoComercial.tsx:40 | sempre | AguardandoComercial.tsx:40 |
| coluna | Motivo da devolução | AguardandoComercial.tsx:40 | sempre | AguardandoComercial.tsx:40 |
| coluna | Devolvida | AguardandoComercial.tsx:40 | sempre | AguardandoComercial.tsx:40 |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | AguardandoComercial.tsx:48 | sempre | AguardandoComercial.tsx:48 |

## O que o rascunho automático não vê

| tipo | função | arquivo:linha | condição | destino novo |
|---|---|---|---|---|
| bloco | Recolher cada bloco pelo título | `.sec-hdr`, tratado no DashboardTab.tsx | sempre | PCPTab.tsx:105, na Tabela; na Lista, o título de cada grupo |
| aba | Número (ou "!") de cada aba e a dica com os totais | PCPTab.tsx:953 a 961 | `loading`, `erroLeitura` | PCPTab.tsx:1268 |
| selo | Pílulas "pedem ação", "para avisar", "para liberar", "para sanar" e "para embalar" | PCPTab.tsx:87 | sempre | PCPTab.tsx:95, nos blocos e na barra de cada aba |
| linha | Borda da OP não vista por esta pessoa | PCPTab.tsx:1023 | `oplsNaoLidas` | PCPTab.tsx:1241; na Lista, "alterada desde que você viu" |
| linha | Cor da linha de envio, de alerta e de lote | PCPTab.tsx:1023, 1123 e 1230 | igual | PCPTab.tsx:1241 |
| celular | Prazo, tempo e tipo embaixo do número no tablet em pé (`acn-pcp-estreito`) | PCPTab.tsx:887 | largura da tabela | PCPTab.tsx:929 |
| celular | Tabela em cartões | TabelaCartoes.ts | automático | igual |
| ordem | As que pedem ação primeiro em Pendências e Serralheria | PCPTab.tsx:1282 e 1366 | sempre | PCPTab.tsx:877 e PCPTab.tsx:878 |
| quadro | Checklist das pendências e a ajuda das três etapas | PCPTab.tsx:1275 | `oplsPendencia.length > 0` | PCPTab.tsx:1123 |
| quadro | Histórico de movimentações | PCPTab.tsx:1210 | sempre | embaixo da Tabela e na visão Movimentações (PCPTab.tsx:1351) |
| quadro | Demandas gerais do PCP, com a OP já ligada e o aviso que abre a demanda; rodapé | PCPTab.tsx:1440 | aba Demandas | PCPTab.tsx:1626 |
| estado | Carregando, vazio e "não consegui ler" de cada aba | PCPTab.tsx:838, 989 e 994 | igual | PCPTab.tsx:879 e o `aviso` de cada lista; com erro a Lista não diz que está vazia |
| lote | Selo de terceiro sem pedido no lote | PCPTab.tsx:1152 | `unidadesSemPedido(...) > 0` | PCPTab.tsx:1066 |
| lote | Abrir e recolher as unidades | PCPTab.tsx:1155 | `irmaos.length > 1` | na Tabela igual; na Lista, a seta ao lado do lote (PCPTab.tsx:1333) e a tabela de unidades do detalhe (PcpDetalhe.tsx:106) |
| atalho | "/" leva à busca | PCPTab.tsx:245 | fora de campo e de janela | igual |

## Novo nesta tela

- Lista e detalhe nas quatro abas, com a Tabela a um clique; a visão vai ao endereço (`?ver=tabela`) e a tela lembra a última neste navegador.
- No detalhe: por onde a OP passa, a lista de material e os itens vendidos (só leitura, do que a tela já lia).
- Depois de uma ação, os botões do detalhe esperam a releitura; antes a tabela inteira virava "Carregando...".

## Testes

Antes e depois, com o mesmo resultado: fila 35, onda 0 42, abas 27, lote 50, topo 31, porteira 17, prévia do kiting 14, liberar 14, voltou 21, pendências 14, puxar 13, sinal 16, estoque 8, leitura 13, desenvolvimento 15, devolve ao Comercial 11, devolução da Produção 21, devolução 41, BOM defasada 29, BOM pelo teclado 36, terceiro 25, aviso à Engenharia 26, marcar pendência 23, reservas 30, aviso 9. O do recado para em 26 e o da pausa dá 9 de 10, antes e depois. Novo: `ferramentas/visual_novo/teste_pcp_vn.cjs`.

## Travas

`.delete(` passou de 144 para 145: é o `Set.delete` que reabre um bloco recolhido da Tabela (`PCPTab.tsx`, `recolhidos`), só na memória da tela. Nenhuma consulta, gravação ou permissão mudou.
