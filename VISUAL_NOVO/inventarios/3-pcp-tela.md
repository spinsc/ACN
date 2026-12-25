# Inventário: etapa 3, fatia 1 (tela do PCP)

**Só desta fatia:** `PCPTab.tsx`, `PcpAcompanhando.tsx`, `AguardandoComercial.tsx` (a tabela), `PreviaDoKitingTela.tsx`, janelas do kiting e do motivo da espera.
**Fatia 2:** `ConfigurarOp.tsx`, `OpItens.tsx` (editor da BOM), `TopoDaOpTela.tsx`, `ColarListaDaBomTela.tsx`, `AplicarEstrutura.tsx`, `SolicitarDesenvolvimento.tsx`, `DevolverLoteTela.tsx`.
**Compartilhados usados:** `AcnTabShared.tsx` (`LinkOpl`, `VeiculoOuEnvio`, `filtrarOpls`), `SinaisDaEstruturaTela.tsx`, `ResumoLoteOpl.tsx`, `DevolverOp.tsx`, `DemandaItens.tsx`, `PinturaSerralheria.tsx`.


Feito sobre `origin/main` 1c8e6620. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/PCPTab.tsx (177)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | `${acao} ${textoAcao}` | PCPTab.tsx:91 | sempre |  |
| aviso ou selo | {frasePcpVe(resumo)} | PCPTab.tsx:108 | sempre |  |
| aviso ou selo | <Selo familia={c.familia} ponto={false}> | PCPTab.tsx:119 | sempre |  |
| link e endereço | useAbaNoEndereco({ tela: 'pcp', inicial: () => (window.__acnDeepLink?.contexto === 'demanda_avulsa' ? 'demand… | PCPTab.tsx:222 | sempre |  |
| chega de fora | window.__acnDeepLink?.contexto | PCPTab.tsx:222 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'pcp', aba: 'triagem', chave: 'fila', padrao: 'todas', validar: ehFiltroDoPcp }) | PCPTab.tsx:242 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'pcp', aba: 'triagem', chave: 'ordem', padrao: 'prazo', validar: ehOrdemDoPcp }) | PCPTab.tsx:243 | sempre |  |
| chega de fora | 'keydown' | PCPTab.tsx:253 | sempre |  |
| atualização periódica | intervaloVisivel(()=>fetchAll(true, true),60000) | PCPTab.tsx:289 | sempre |  |
| mensagem | fraseDaFalhaDeGravacao(r.resultado, String(opl.opl), descricao, r.erro) | PCPTab.tsx:306 | sempre |  |
| mensagem | `${oQueFoiFeito}, mas o histórico de movimentação da OP não recebeu a linha: ${motivo}. Avise a TI se isso se… | PCPTab.tsx:312 | se motivo |  |
| mensagem | 'Não foi possível ler o cadastro do item (' + explicarErroDoBanco(erroItem) + '). A solicitação não foi liber… | PCPTab.tsx:351 | se erroItem |  |
| mensagem | 'Não foi possível criar a OFI: ' + explicarErroDoBanco(error) | PCPTab.tsx:363 | se itemRow?.origem_producao === 'interna' && itemRow?.setor_fabricante E se error |  |
| mensagem | 'Não foi possível criar o pedido de compra: ' + explicarErroDoBanco(error) | PCPTab.tsx:379 | se error |  |
| mensagem | erro | PCPTab.tsx:440 | se codigo !== null E se erro |  |
| pergunta | `${aviso}\n\nLiberar a produção da OP ${opl.opl} mesmo assim?` | PCPTab.tsx:470 | aviso |  |
| pergunta | `Puxar ${quem} de volta do Almoxarifado\n\nPor quê? O motivo fica no histórico e vai no aviso a quem separa.` | PCPTab.tsx:485 | sempre |  |
| mensagem | erro | PCPTab.tsx:488 | se erro |  |
| mensagem | `${r.puxadas.length === 1 ? `A OP ${r.puxadas[0].opl} voltou` : `${r.puxadas.length} OPs voltaram`} para o PC… | PCPTab.tsx:493 | se r.puxadas.length |  |
| pergunta | perguntaDoPedido(r.comecaram) | PCPTab.tsx:494 | r.comecaram.length |  |
| mensagem | 'Pedido de devolução enviado a quem está separando.' | PCPTab.tsx:497 | se r.comecaram.length && await confirmar(perguntaDoPedido(r.comecaram)) E se !doPedido.length |  |
| mensagem | `Não foi possível fazer tudo:\n${problemas.join('\n')}` | PCPTab.tsx:500 | se problemas.length |  |
| mensagem | 'Nenhuma unidade de envio deste lote está pronta para embalagem.' | PCPTab.tsx:524 | se pendentes.length === 0 |  |
| pergunta | `Liberar embalagem de ${pendentes.length} unidade(s) de ${grupo.base}?` | PCPTab.tsx:526 | sempre |  |
| mensagem | fraseDoLoteQueParou(String(opl.opl), r.resultado, r.erro, liberadas.length, oQueOLoteFez('embalagem')) | PCPTab.tsx:534 | se r.resultado !== 'gravou' |  |
| mensagem | 'A OP foi liberada, mas a reserva de estoque falhou: ' + res.erro | PCPTab.tsx:566 | se res?.erro |  |
| mensagem | 'Nenhuma unidade deste lote está aguardando a liberação do kiting.' | PCPTab.tsx:591 | se !ops.length |  |
| mensagem | ops.length === 1 ? 'Configure a OP antes de liberar o kiting: feche a BOM (estrutura, perguntas do carro e li… | PCPTab.tsx:597 | se semBom.length E se !grupo \|\| !prontas.length |  |
| pergunta | perguntaSoAsProntas(prontas, semBom) | PCPTab.tsx:602 | se semBom.length |  |
| mensagem | barra | PCPTab.tsx:609 | se barra |  |
| mensagem | barra | PCPTab.tsx:683 | se barra |  |
| mensagem | 'Não foi possível concluir a liberação do kiting: ' + explicarErroDoBanco(e) + '\n\nConfira a lista: parte da… | PCPTab.tsx:699 | sempre |  |
| mensagem | 'Nenhuma unidade deste lote está aguardando a liberação do kiting.' | PCPTab.tsx:714 | se pendentes.length === 0 |  |
| pergunta | `Liberar kiting (Almoxarifado) para ${pendentes.length} unidade(s) de ${grupo.base}?` | PCPTab.tsx:716 | !jaConfirmado |  |
| mensagem | fraseDoLoteQueParou(String(opl.opl), r.resultado, r.erro, liberadas.length, oQueOLoteFez('kiting')) | PCPTab.tsx:728 | se r.resultado === 'erro' |  |
| mensagem | `Não foi possível liberar ${puladas.length} unidade(s): mudaram de etapa desde que a lista foi atualizada, ou… | PCPTab.tsx:737 | se puladas.length |  |
| mensagem | 'Nenhuma unidade deste lote está pronta para liberar a produção (falta o kit).' | PCPTab.tsx:759 | se pendentes.length === 0 |  |
| pergunta | `${aviso ? `${aviso}\n\n` : ''}Liberar produção para ${pendentes.length} unidade(s) de ${grupo.base}?` | PCPTab.tsx:762 | sempre |  |
| mensagem | fraseDoLoteQueParou(String(opl.opl), r.resultado, r.erro, liberadas.length, oQueOLoteFez('producao')) | PCPTab.tsx:770 | se r.resultado !== 'gravou' |  |
| pergunta | `Avisar o Almoxarifado que a pendência da OP ${opl.opl} foi sanada?\n\nO kit só fecha quando o Almoxarifado c… | PCPTab.tsx:783 | sempre |  |
| mensagem | `Não foi possível avisar o Almoxarifado sobre a OP ${opl.opl}: ${explicarErroDoBanco(erroSanar)}` | PCPTab.tsx:787 | se erroSanar |  |
| mensagem | `A OP ${opl.opl} mudou enquanto a tela estava aberta: nada foi gravado. A lista foi atualizada.` | PCPTab.tsx:788 | se !gravadas?.length |  |
| aviso ou selo | <Selo familia={s.tom === 'erro' ? 'erro' : 'atencao'} ponto={false}> | PCPTab.tsx:873 | s.tom !== 'neutro' |  |
| aviso ou selo | <Selo familia={s.tom === 'erro' ? 'erro' : 'atencao'} ponto={false}> | PCPTab.tsx:893 | s.tom !== 'neutro' |  |
| aviso ou selo | Pendente | PCPTab.tsx:918 | !o.status_almox |  |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_KIT[o.status_almox]} ponto={false}> | PCPTab.tsx:919 | FAMILIA_STATUS_KIT[o.status_almox] |  |
| aviso ou selo | Não foi possível ler os pedidos de desenvolvimento ( ). Sem a linha de itens e previsão isso não quer dizer q… | PCPTab.tsx:925 | desenv.erro |  |
| aviso ou selo | Não foi possível conferir o estoque e as compras das OPs ( ). Sem o aviso nas linhas isso não quer dizer que … | PCPTab.tsx:928 | doEstoque.erro |  |
| aviso ou selo | Não foi possível conferir se os serviços de terceiro foram pedidos ( ). Sem o selo " " nas linhas isso não qu… | PCPTab.tsx:931 | comTerceiro.erro |  |
| aviso ou selo | Não foi possível conferir a estrutura do carro ( ). Sem o aviso nas linhas isso não quer dizer que esteja tud… | PCPTab.tsx:935 | erroSinais |  |
| aviso ou selo | Não foi possível ler tudo do PCP ( ). Isso não quer dizer que não haja OP em triagem, material em falta ou so… | PCPTab.tsx:940 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | PCPTab.tsx:940 | erroLeitura |  |
| aviso ou selo | <Faixa tom={a.tom} acao={<Botao pequeno onClick={() => setAvisosFixos(l => l.filter(x => x.id !== a.id))}>Ent… | PCPTab.tsx:947 | sempre |  |
| botão ou clique | Botao: Entendi [onClick={() => setAvisosFixos(l => l.filter(x => x.id !== a.id))}] | PCPTab.tsx:947 | sempre |  |
| aba ou filtro | Abas {[ { id: 'triagem', rotulo: 'Triagem', icone: mdiClipboardTextOutline, classe: 'acn-aba-alerta', contage… | PCPTab.tsx:952 | sempre |  |
| campo | BuscaOplInput "Buscar por OP, chassi, cliente, projeto ou carro (nome ou modelo)..." | PCPTab.tsx:973 | sempre |  |
| aba ou filtro | Chips {FILTROS_DO_PCP.map(f => ({ id: f.id, rotulo: f.rotulo, titulo: f.titulo \|\| undefined, contagem: f.id… | PCPTab.tsx:976 | !loading && (opls.length > 0 \|\| noComercial.linhas.length > 0 \|\| !!noComercial.erro \|\| vendoComercial \|\| vendoAcompanhando \|\| !!nLiberadas) |  |
| aba ou filtro | Chips {ORDENS_DO_PCP.map(o => ({ id: o.id, rotulo: o.rotulo }))} | PCPTab.tsx:978 | !loading && (opls.length > 0 \|\| noComercial.linhas.length > 0 \|\| !!noComercial.erro \|\| vendoComercial \|\| vendoAcompanhando \|\| !!nLiberadas) E !vendoComercial && !vendoAcompanhando |  |
| aviso ou selo | 1 OP nova na triagem `${opsNovas.length} OPs novas na triagem` ( , … ). | PCPTab.tsx:983 | opsNovas.length > 0 |  |
| botão ou clique | Botao: Atualizar a lista [onClick={() => fetchAll(true)}] | PCPTab.tsx:983 | opsNovas.length > 0 |  |
| coluna | OP / Cliente | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| coluna | Veículo | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| coluna | Qtd | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| coluna | Tipo Projeto | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| coluna | Situação | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| coluna | Prazo | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| coluna | No PCP | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| coluna | Ações | PCPTab.tsx:998 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_PCP[o.status_geral] \|\| 'neutro'} ponto={false}> | PCPTab.tsx:1034 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| aviso ou selo | Sem BOM (Telecom) | PCPTab.tsx:1036 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_bom !== 'BOM Liberado' E nasceuNoTelecom(o) |  |
| aviso ou selo | Aguard. BOM | PCPTab.tsx:1037 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_bom !== 'BOM Liberado' E NÃO (nasceuNoTelecom(o)) |  |
| aviso ou selo | <SeloKit o={o} /> | PCPTab.tsx:1038 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_almox |  |
| aviso ou selo | {r.title} | PCPTab.tsx:1041 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E se r |  |
| aviso ou selo | Desenv. pedido | PCPTab.tsx:1043 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E pendenciasDe(o).some((p: Livre) => p.tipo === 'engenharia_desenvolvimento' && p.aberto) |  |
| aviso ou selo | Espera: | PCPTab.tsx:1047 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E textoDoMotivoDoPcp(o.pcp_motivo_espera, o.pcp_motivo_obs) |  |
| aviso ou selo | <SeloDaEstrutura sinal={sinais.get(String(o.id))} /> | PCPTab.tsx:1050 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| aviso ou selo | {TITULO_DO_SELO} | PCPTab.tsx:1051 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E semPedido(o, comTerceiro.ids) |  |
| aviso ou selo | {r.title} | PCPTab.tsx:1052 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_geral === 'Em Espera PCP' && doEstoque.sinais.get(String(o.id)) |  |
| botão ou clique | Botao: BOM Liberado REVER BOM CONFIGURAR [onClick={()=>setModalConfig({ ops: [o] })}] | PCPTab.tsx:1060 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_geral === 'Em Espera PCP' |  |
| botão ou clique | Botao: LIBERAR KITING [onClick={()=>abrirKiting([o])}] | PCPTab.tsx:1067 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_geral === 'Em Espera PCP' |  |
| botão ou clique | Botao: Kit OK LIBERAR PRODUÇÃO LIBERAR C/ PENDÊNCIA [onClick={()=>liberarProducaoUmaVez(o)}] | PCPTab.tsx:1073 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E podeLiberar(o) |  |
| botão ou clique | Botao: LIBERAR EMBALAGEM [onClick={()=>liberarEmbalagemUmaVez(o)}] | PCPTab.tsx:1079 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E prontoParaEmbalagem(o) |  |
| aviso ou selo | AGUARD. KITING | PCPTab.tsx:1086 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_geral === 'Aguardando Almox' && !o.status_almox |  |
| aviso ou selo | FALTA MATERIAL | PCPTab.tsx:1089 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E o.status_almox === 'Falta de Material' |  |
| menu | "Mais ações da OP" | PCPTab.tsx:1091 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| item de menu | 'Ver detalhes' | PCPTab.tsx:1092 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| item de menu | 'Motivo da espera' | PCPTab.tsx:1093 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!podeMarcarMotivo(o) |  |
| item de menu | 'Nova demanda para esta OP' | PCPTab.tsx:1095 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| item de menu | 'Solicitar desenvolvimento à Engenharia' | PCPTab.tsx:1096 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| item de menu | 'Liberação parcial p/ Serralheria' | PCPTab.tsx:1098 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=o.status_geral !== 'Em Espera PCP' \|\| !!o.serralheria_status |  |
| item de menu | 'Puxar de volta para o PCP' | PCPTab.tsx:1100 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!podePuxarDeVolta(o, nasceuNoTelecom(o)) |  |
| item de menu | o.status_geral === 'Em Espera PCP' ? 'Devolver ao Comercial' : `Devolver ao ${nomeDeQuemSepara(o)}` | PCPTab.tsx:1102 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| aviso ou selo | LOTE — unidades | PCPTab.tsx:1127 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| aviso ou selo | carros iguais | PCPTab.tsx:1131 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E lotePedidoIgual(irmaos) |  |
| aviso ou selo | itens diferentes | PCPTab.tsx:1132 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E NÃO (lotePedidoIgual(irmaos)) |  |
| aviso ou selo | <SeloFluxosDoLote unidades={irmaos} /> | PCPTab.tsx:1133 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| aviso ou selo | aguard. BOM/kiting | PCPTab.tsx:1143 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdEspera > 0 |  |
| aviso ou selo | no Almox | PCPTab.tsx:1144 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdAguardAlmox > 0 |  |
| aviso ou selo | prontas p/ Produção | PCPTab.tsx:1145 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdProntoProducao > 0 |  |
| aviso ou selo | prontas p/ Embalagem | PCPTab.tsx:1146 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdProntoEmbalagem > 0 |  |
| aviso ou selo | devolvida/retrabalho | PCPTab.tsx:1147 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdOutros > 0 |  |
| aviso ou selo | já devolvida(s) | PCPTab.tsx:1148 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdDevolvidas > 0 |  |
| aviso ou selo | com motivo de espera | PCPTab.tsx:1149 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E irmaos.filter(o => o.pcp_motivo_espera).length > 0 |  |
| aviso ou selo | <SeloDaEstruturaDoLote sinais={irmaos.map(o => sinais.get(String(o.id)))} /> | PCPTab.tsx:1151 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| botão ou clique | Botao: Ocultar unidades `Ver ${irmaos.length} unidades` [onClick={()=>setLotesExpandidos(s=>({...s,[base]:!ex… | PCPTab.tsx:1155 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| botão ou clique | Botao: Em Espera PCP BOM Liberado REVER CONFIGURAR ( ) [onClick={()=>setModalConfig({ ops: irmaos.filter(x =>… | PCPTab.tsx:1165 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdEspera > 0 E disabled={processandoLote} |  |
| botão ou clique | Botao: KITING ( ) [onClick={()=>abrirKiting(irmaos.filter(x => x.status_geral === 'Em …] | PCPTab.tsx:1173 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdEspera > 0 E disabled={processandoLote} |  |
| botão ou clique | Botao: PRODUÇÃO ( ) [onClick={()=>umaVez('lote-producao-' + (item as GrupoDeLote).base, …] | PCPTab.tsx:1178 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdProntoProducao > 0 E disabled={processandoLote} |  |
| botão ou clique | Botao: EMBALAGEM ( ) [onClick={()=>umaVez('lote-embalagem-' + (item as GrupoDeLote).base,…] | PCPTab.tsx:1183 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E qtdProntoEmbalagem > 0 E disabled={processandoLote} |  |
| menu | "Mais ações do lote" | PCPTab.tsx:1187 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| item de menu | `Devolver ao Comercial (${qtdEspera})` | PCPTab.tsx:1188 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!qtdEspera |  |
| item de menu | 'Motivo da espera' | PCPTab.tsx:1190 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!irmaos.some(podeMarcarMotivo) |  |
| item de menu | 'Puxar de volta para o PCP' | PCPTab.tsx:1192 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) E oculto=!irmaos.some(x => podePuxarDeVolta(x, nasceuNoTelecom(x))) |  |
| item de menu | 'Resumo do lote' | PCPTab.tsx:1194 | NÃO (loading) E NÃO (vendoAcompanhando) E NÃO (vendoComercial) E NÃO (naTriagem.length === 0) |  |
| coluna | OP | PCPTab.tsx:1225 | oplsFalta.length > 0 |  |
| coluna | Veículo | PCPTab.tsx:1225 | oplsFalta.length > 0 |  |
| coluna | Tipo Projeto | PCPTab.tsx:1225 | oplsFalta.length > 0 |  |
| coluna | Situação | PCPTab.tsx:1225 | oplsFalta.length > 0 |  |
| coluna | O que falta | PCPTab.tsx:1226 | oplsFalta.length > 0 |  |
| coluna | Resp. Almox | PCPTab.tsx:1226 | oplsFalta.length > 0 |  |
| coluna | Apontada em | PCPTab.tsx:1226 | oplsFalta.length > 0 |  |
| coluna | Ação | PCPTab.tsx:1226 | oplsFalta.length > 0 |  |
| aviso ou selo | <Selo familia={o.status_almox==='Falta de Material' ? 'erro' : 'atencao'} ponto={false}> | PCPTab.tsx:1238 | oplsFalta.length > 0 |  |
| aviso ou selo | {ag.title} | PCPTab.tsx:1243 | oplsFalta.length > 0 E ag |  |
| aviso ou selo | Almoxarifado avisado | PCPTab.tsx:1250 | oplsFalta.length > 0 E foiAvisado(o) |  |
| botão ou clique | Botao: PENDÊNCIA SANADA [onClick={()=>sanarPendenciaPCPUmaVez(o)}] | PCPTab.tsx:1251 | oplsFalta.length > 0 E NÃO (foiAvisado(o)) |  |
| menu | "Mais ações da OP" | PCPTab.tsx:1256 | oplsFalta.length > 0 |  |
| item de menu | 'Ver detalhes' | PCPTab.tsx:1256 | oplsFalta.length > 0 |  |
| botão ou clique | Botao: ... Liberar [onClick={() => umaVez('solicitacao-' + sol.id, liberarSolicitacaoAl…] | PCPTab.tsx:1323 | solicitacoesAlmox.length > 0 E disabled={liberandoSolic === sol.id} |  |
| coluna | OP | PCPTab.tsx:1345 | oplsSerralheria.length > 0 |  |
| coluna | Veículo | PCPTab.tsx:1345 | oplsSerralheria.length > 0 |  |
| coluna | Cliente | PCPTab.tsx:1345 | oplsSerralheria.length > 0 |  |
| coluna | Status Geral | PCPTab.tsx:1345 | oplsSerralheria.length > 0 |  |
| coluna | Serralheria | PCPTab.tsx:1345 | oplsSerralheria.length > 0 |  |
| coluna | Ação | PCPTab.tsx:1345 | oplsSerralheria.length > 0 |  |
| aviso ou selo | Concluido Concluída Em Serralheria | PCPTab.tsx:1358 | oplsSerralheria.length > 0 |  |
| botão ou clique | Botao: ... SANAR PENDÊNCIA [onClick={()=>umaVez('serralheria-' + o.id, sanarPendenciaSerralheri…] | PCPTab.tsx:1367 | oplsSerralheria.length > 0 E o.serralheria_status==='Concluido' E disabled={sanandoSerralheria===o.id} |  |
| menu | "Mais ações da OP" | PCPTab.tsx:1374 | oplsSerralheria.length > 0 |  |
| item de menu | 'Ver detalhes' | PCPTab.tsx:1374 | oplsSerralheria.length > 0 |  |
| aviso ou selo | Apenas separação Almox + Chicotes / Serralheria / Lab se necessário | PCPTab.tsx:1395 | opls.filter(isEnvioDireto).length > 0 |  |
| coluna | Data | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 |  |
| coluna | OP | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 |  |
| coluna | Cliente | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 |  |
| coluna | Tipo | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 |  |
| coluna | Kit Almox | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 |  |
| coluna | Pendência | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 |  |
| coluna | Prev. Entrega | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 |  |
| coluna | Ações | PCPTab.tsx:1402 | opls.filter(isEnvioDireto).length > 0 |  |
| aviso ou selo | ENVIO DIRETO | PCPTab.tsx:1410 | opls.filter(isEnvioDireto).length > 0 |  |
| aviso ou selo | <SeloKit o={o} /> | PCPTab.tsx:1415 | opls.filter(isEnvioDireto).length > 0 |  |
| botão ou clique | Botao: LIBERAR EMBALAGEM [onClick={()=>liberarEmbalagemUmaVez(o)}] | PCPTab.tsx:1421 | opls.filter(isEnvioDireto).length > 0 E prontoParaEmbalagem(o) |  |
| menu | "Mais ações da OP" | PCPTab.tsx:1430 | opls.filter(isEnvioDireto).length > 0 |  |
| item de menu | 'Ver detalhes' | PCPTab.tsx:1430 | opls.filter(isEnvioDireto).length > 0 |  |
| item de menu | 'Nova demanda para esta OP' | PCPTab.tsx:1430 | opls.filter(isEnvioDireto).length > 0 |  |
| janela | "modal-overlay" | PCPTab.tsx:1451 | modalKiting |  |
| botão ou clique | Botao: Marcar todos ( ) [onClick={() => aplicarSugestoes(todos, true)}] | PCPTab.tsx:1484 | modalKiting E sugestaoFab E todos.some((i: number) => !fabPedidos.has(i)) |  |
| botão ou clique | Botao: Todos de ( ) [onClick={() => aplicarSugestoes(doSetor, true)}] | PCPTab.tsx:1489 | modalKiting E sugestaoFab E setoresDaLista.length > 1 |  |
| botão ou clique | Botao: Desmarcar todos [onClick={() => aplicarSugestoes(todos, false)}] | PCPTab.tsx:1492 | modalKiting E sugestaoFab E fabPedidos.size > 0 |  |
| campo | input | PCPTab.tsx:1499 | modalKiting E sugestaoFab |  |
| aviso ou selo | já tem demanda aberta: | PCPTab.tsx:1506 | modalKiting E sugestaoFab E se aberta |  |
| aviso ou selo | o sistema já vai pedir: não precisa marcar | PCPTab.tsx:1507 | modalKiting E sugestaoFab E vaiSerPedidoSozinho(previaKiting, String(a.item_id)) |  |
| campo | FabricacaoInternaEditor | PCPTab.tsx:1517 | modalKiting |  |
| botão ou clique | Botao: Liberando... LIBERAR KITING E ABRIR DEMANDAS LIBERAR KITING [onClick={confirmarKiting}] | PCPTab.tsx:1521 | modalKiting E disabled={liberandoKiting} |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalKiting(null)}] | PCPTab.tsx:1524 | modalKiting E disabled={liberandoKiting} |  |
| janela ou peça | OplDetalheModal: [onClose={()=>setModalVer(null)}] | PCPTab.tsx:1530 | modalVer |  |
| janela | "modal-overlay" | PCPTab.tsx:1532 | modalMotivo |  |
| campo | select "pcp-motivo" | PCPTab.tsx:1538 | modalMotivo |  |
| campo | input "pcp-motivo-obs" | PCPTab.tsx:1545 | modalMotivo |  |
| botão ou clique | Botao: Salvar motivo [onClick={() => { void salvarMotivo(motivoCod); }}] | PCPTab.tsx:1550 | modalMotivo |  |
| botão ou clique | Botao: Tirar o motivo [onClick={() => { void salvarMotivo(null); }}] | PCPTab.tsx:1551 | modalMotivo E modalMotivo.ops.some(o => o.pcp_motivo_espera) |  |
| botão ou clique | Botao: Cancelar [onClick={() => setModalMotivo(null)}] | PCPTab.tsx:1552 | modalMotivo |  |
| janela ou peça | ResumoLoteOpl: [onClose={() => setResumoLote(null)}] | PCPTab.tsx:1557 | resumoLote |  |
| janela ou peça | ModalDevolverLote: [onClose={() => setDevolverLote(null)}] | PCPTab.tsx:1562 | devolverLote |  |
| janela ou peça | ModalDevolverOp: [onClose={() => setModalDevolver(null)}] | PCPTab.tsx:1566 | modalDevolver |  |
| janela ou peça | ModalConfigurarOp: [onClose={() => setModalConfig(null)}] | PCPTab.tsx:1573 | modalConfig |  |
| janela ou peça | ModalSolicitarDesenvolvimento: [onClose={() => setModalDesenv(null)}] | PCPTab.tsx:1579 | modalDesenv |  |
| janela ou peça | ModalLiberacaoParcialSerralheria: [onClose={() => setModalSerralheria(null)}] | PCPTab.tsx:1583 | modalSerralheria |  |

## src/PcpAcompanhando.tsx (13)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Selo familia={s.tom === 'erro' ? 'erro' : 'atencao'} ponto={false}> | PcpAcompanhando.tsx:15 | s.tom !== 'neutro' |  |
| aviso ou selo | Não foi possível ler as OPs liberadas ( ). Isso não quer dizer que não haja nenhuma esperando. | PcpAcompanhando.tsx:25 | erro |  |
| coluna | OP / Cliente | PcpAcompanhando.tsx:30 | grupos.length > 0 |  |
| coluna | Falta começar | PcpAcompanhando.tsx:30 | grupos.length > 0 |  |
| coluna | Carro | PcpAcompanhando.tsx:30 | grupos.length > 0 |  |
| coluna | Liberada há | PcpAcompanhando.tsx:30 | grupos.length > 0 |  |
| coluna | Prazo | PcpAcompanhando.tsx:30 | grupos.length > 0 |  |
| aviso ou selo | unidades | PcpAcompanhando.tsx:36 | grupos.length > 0 E g.unidades.length > 1 |  |
| coluna | OP / Cliente | PcpAcompanhando.tsx:51 | diretas.length > 0 |  |
| coluna | Veículo | PcpAcompanhando.tsx:51 | diretas.length > 0 |  |
| coluna | Onde está | PcpAcompanhando.tsx:51 | diretas.length > 0 |  |
| coluna | Prazo | PcpAcompanhando.tsx:51 | diretas.length > 0 |  |
| aviso ou selo | <Selo familia="info" ponto={false}> | PcpAcompanhando.tsx:57 | diretas.length > 0 |  |

## src/AguardandoComercial.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler o que está com o Comercial ( ). Isso não quer dizer que nada esteja lá. | AguardandoComercial.tsx:36 | se erro |  |
| coluna | OP / Cliente | AguardandoComercial.tsx:40 | sempre |  |
| coluna | Veículo | AguardandoComercial.tsx:40 | sempre |  |
| coluna | Tipo Projeto | AguardandoComercial.tsx:40 | sempre |  |
| coluna | Motivo da devolução | AguardandoComercial.tsx:40 | sempre |  |
| coluna | Devolvida | AguardandoComercial.tsx:40 | sempre |  |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | AguardandoComercial.tsx:48 | sempre |  |

