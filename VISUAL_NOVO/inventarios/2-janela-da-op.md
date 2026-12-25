# Inventário: etapa 2, fatia 1 (a janela da OP)

Feito sobre `origin/main` 41a02737. Linhas da versão no ar.

**Só desta fatia:** `AcnTabShared.tsx` (só `OplDetalheModal` e `AnexosOPSection`), `OndeEstaAgora.tsx`, `ChegadaDoVeiculoBotao.tsx`, `PausaDaOpTela.tsx`, `EquipeDaOp.tsx`, `RespostasDaOp.tsx`, `OpPassos.ts` (novo).
**Mostradas dentro dela, com o código como está** (ganham o visual pelo CSS `.acn-vn`): `OpItens.tsx` (`QuadroItensOp`, `ItensVendidosEditor`), `EscopoDaEdicao.tsx`, `SeriaisDaOp.tsx`, `BoxesDaOp.tsx`, `FiscalVeiculosOp.tsx`, `FotosDoEnvio.tsx`, `FotosVeiculo.tsx`, `ComprasEntregasView.tsx`, `OrigemVenda.tsx`, `SaidaConjuntaTela.tsx` (a faixa).
**Onde a janela aparece:** qualquer tela que mostra o número da OP (`LinkOpl`), o endereço `#/op/<número>`, Menções, busca geral, card do CRM, lote.
**Ficam para as próximas fatias:** Dossiê, lote, resumo do lote, edição, copiar, trocar fluxo, liberar ao Fiscal, saída conjunta (a janela), andamento, anexos, pendências por OP, histórico de movimentações, demandas do setor.

## O que o rascunho automático não mostra

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Empresa e tipo de projeto no cabeçalho | AcnTabShared.tsx:1116 | sempre |  |
| Número, origem da venda e situação | AcnTabShared.tsx:1118 | sempre |  |
| Cliente, modelo, quantidade (un ou veíc.) e entrega, em vermelho se atrasada | AcnTabShared.tsx:1122 | `fatos.length > 0`; `previsaoEntrega`; `entregaAtrasada` |  |
| Título da aba do navegador, passo no histórico, Voltar fecha, marca como lido ao fechar | AcnTabShared.tsx:830 | sempre |  |
| Clicar fora fecha (ouvinte geral); pergunta se havia itens vendidos em edição | AcnTabShared.tsx:1046 | sempre |  |
| Campo mudado por outra pessoa em destaque | AcnTabShared.tsx:826 | `camposNaoLidos.has(field)` |  |
| Não foi possível atualizar os dados desta OP | AcnTabShared.tsx:1155 | `erroOpl` |  |
| Aviso de OP de GARANTIA | AcnTabShared.tsx:1159 | `ehOpDeGarantia(opl)` |  |
| Onde está agora: setor e estado, desde quando (≈ quando é por marco), concluída, cancelada, entregue em | OndeEstaAgora.tsx:59 | `cancelada`; `carregando`; `semHistorico`; `desde`; `et.concluida && op.data_entrega` |  |
| NF e NFS-e; abre o PDF para quem vê valores | OndeEstaAgora.tsx:107 | `nf`; `op.numero_nf_servico` |  |
| Seriais no alto, com copiar | AcnTabShared.tsx:1162 | `opl.seriais_equipamentos` |  |
| Barra de progresso: etapa e porcentagem; ⚠️ em retrabalho ou devolvida | AcnTabShared.tsx:1163 | `opl.status_geral !== 'Cancelado'`; `retrabalho` |  |
| Aguardando liberação comercial: aprovado pelo CQ; seriais não informados | AcnTabShared.tsx:1166 | `aguardaLiberacaoComercial(opl.status_geral)`; `opl.resultado_cq === 'Aprovado'`; `!opl.seriais_equipamentos` |  |
| Necessita serviço de terceiro: tipos e observação | AcnTabShared.tsx:1179 | `temServTerceiro`; `obsServTerceiro` |  |
| Fotos de como o carro chegou, com quantas são | AcnTabShared.tsx:1213 | `(opl.fotos_veiculo \|\| []).length > 0` |  |
| Quadro vendido × BOM × separado; embalagem por setor | AcnTabShared.tsx:1219 | dentro de `QuadroItensOp` |  |
| Sem itens vendidos nem BOM | AcnTabShared.tsx:1220 | `!(opl.itens_vendidos \|\| []).length && !(opl.bom_itens \|\| []).length` |  |
| Pedir mudança (vendedor, depois do kit) | AcnTabShared.tsx:1228 | `podePedirMudanca` |  |
| Seriais do CQ: item, quantidade, seriais ou "sem serial" com motivo; leitura recusada | AcnTabShared.tsx:1233 | `erroSeriaisCq`; `s.sem_serial` |  |
| Compras: leitura recusada; data de cada fornecedor não lida | AcnTabShared.tsx:1254 | `erroCompras`; `erroEntregasCompras` |  |
| Compras: aviso do pedido enviado; nenhuma compra | AcnTabShared.tsx:1266 | `avisoCompra`; `!comprasVinculadas.length && !erroCompras` |  |
| Compra: valor; chegada por fornecedor; chega em (atrasada); sem previsão; situação | AcnTabShared.tsx:1273 | `currentUser?.ver_valores !== false && c.valor_compra != null`; `encerrada`; `.varias`; `atrasada` |  |
| Atenção, resumo dos serviços, especificações, observações comerciais e gerais, com links | AcnTabShared.tsx:1299 | cada um se preenchido |  |
| Documentos: ícone do tipo, nome que abre, baixar, baixar todos, setor, quem anexou; lendo, vazio, recusado | AcnTabShared.tsx:116 | `loading`; `erro`; `anexos.length === 0` |  |
| Fotos do envio: ver, baixar, incluir, tirar | AcnTabShared.tsx:1329 | `terminaEmEnvio(opl.fluxo_entrega) \|\| opl.tipo_projeto === TIPO_VENDA_ENVIO` |  |
| Andamento: quantas, a última, vazio, recusado | AcnTabShared.tsx:1337 | `acomps.erro`; `!acomps.ultima` |  |
| Histórico: 5 últimas, lendo, recusado, vazio | AcnTabShared.tsx:1360 | `loading`; `erroLogs`; `logs.length === 0` |  |
| Identificação: número, origem, empresa, tipo, cliente, CPF/CNPJ, cliente final, vendedor, canal, edital, nº da proposta, NF-e, NFS-e, criado por, cadastrado em | AcnTabShared.tsx:1395 | cada um se preenchido |  |
| Prazos: entrada, previsão e chegada do veículo, dias após a chegada, aceite, produção, comercial, entrega (atrasada), garantia; nenhum prazo | AcnTabShared.tsx:1434 | cada um se preenchido; `entregaAtrasada` |  |
| Chegada do veículo à matriz: quando, por quem, e a entrega que ela dá | ChegadaDoVeiculoBotao.tsx:48 | `opl?.veiculo_chegou_em`; `naoAplica` |  |
| Nota de remessa do carro: situação, ver arquivo, anexar | AcnTabShared.tsx:1463 | sempre |  |
| Veículo e entrega: catálogo, modelo, chassi, placa, equipamento, local, quantidade, fluxo, cidade/UF, CEP, frete, observações do envio | AcnTabShared.tsx:1468 | cada um se preenchido |  |
| Responsáveis por setor e situação geral, da BOM e do Almoxarifado | AcnTabShared.tsx:1490 | cada um se preenchido |  |
| Quem trabalhou na OP: três listas; equipe travada | EquipeDaOp.tsx:316 | `dados`; `travada` |  |
| BOX por onde o carro passou | AcnTabShared.tsx:1506 | `opl.boxes_historico.length > 0` |  |
| Valores: total, mão de obra, mão de obra da serralheria, empresa; ou "restritos" | AcnTabShared.tsx:1515 | `mostrarFinanceiro`; `currentUser?.ver_valores === false` |  |
| Faturamento: CNPJ/CPF, razão social, centro de custo, observações | AcnTabShared.tsx:1525 | `mostrarFaturamento` |  |
| Perguntas sobre o carro: resposta ou "sem resposta"; travadas e por quê; leitura recusada | RespostasDaOp.tsx:104 | `visiveis.length`; `mostraBotao && sit && !sit.pode`; `falha` |  |


## Rascunho automático: src/AcnTabShared.tsx (146)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link | (sem texto) | AcnTabShared.tsx:146 | sempre |  |
| link e endereço | useEnderecoDaOp(opl, fecharEMarcarLido) | AcnTabShared.tsx:830 | sempre |  |
| mensagem | 'A alteração foi salva, mas não ficou registrada no histórico da OP: ' + error.message | AcnTabShared.tsx:848 | se error |  |
| mensagem | 'A OP precisa de pelo menos 1 item vendido.' | AcnTabShared.tsx:854 | se !itens.length |  |
| pergunta | `Aplicar estes itens vendidos nas ${qtdLote} unidades do lote?\n\n${itens.map((v) => `• ${v.quantidade}× ${v.… | AcnTabShared.tsx:856 | noLote |  |
| mensagem | `Não consegui ler as outras unidades do lote (${outras.erro}). Nada foi salvo.` | AcnTabShared.tsx:862 | se noLote E se outras.erro |  |
| mensagem | `Não foi possível salvar: ${erro}` | AcnTabShared.tsx:870 | se erro |  |
| mensagem | textoDoResultadoLote(r, outras) | AcnTabShared.tsx:884 | se noLote |  |
| mensagem | avisos.join(' ') | AcnTabShared.tsx:889 | se todasQueMudaram.length E se avisos.length |  |
| mensagem | 'Não foi possível ler as unidades do lote: ' + lote.erro | AcnTabShared.tsx:925 | se lote.erro |  |
| mensagem | 'Não foi possível ler as unidades do lote: ' + erroLote.message | AcnTabShared.tsx:929 | se erroLote |  |
| mensagem | 'Erro ao salvar a origem: ' + error.message | AcnTabShared.tsx:948 | se error |  |
| janela ou peça | ModalLote: [onClose={() => setAbrirLote(false)}] | AcnTabShared.tsx:1049 | abrirLote |  |
| janela ou peça | LiberarFiscalModal: [onClose={() => setConferindoFiscal(false)}] | AcnTabShared.tsx:1054 | conferindoFiscal |  |
| janela ou peça | ResumoLoteModal: [onClose={() => setVerResumoLote(false)}] | AcnTabShared.tsx:1057 | verResumoLote |  |
| janela ou peça | CopiarOpModal: [onClose={() => setCopiando(false)}] | AcnTabShared.tsx:1058 | copiando |  |
| janela ou peça | OplAcompModal: [onClose={() => { setAtualizando(false); recarregarLogs(); recarrega…] | AcnTabShared.tsx:1060 | atualizando |  |
| janela ou peça | TrocarFluxoModal: [onClose={() => setTrocandoFluxo(false)}] | AcnTabShared.tsx:1071 | trocandoFluxo |  |
| janela ou peça | ModalSolicitarCompra: [onClose={() => setPedindoCompra(false)}] | AcnTabShared.tsx:1075 | pedindoCompra |  |
| janela ou peça | JanelaDaSaidaConjunta: [onClose={() => setVendoSaidaConjunta(false)}] | AcnTabShared.tsx:1085 | vendoSaidaConjunta |  |
| janela ou peça | SolicitarServicoDeTerceiro: [onClose={() => setPedindoTerceiro(false)}] | AcnTabShared.tsx:1089 | pedindoTerceiro |  |
| janela ou peça | ModalEditarOpl: [onClose={() => setEditando(false)}] | AcnTabShared.tsx:1093 | editando |  |
| janela ou peça | ModalEditarOplLote: [onClose={() => setEditandoLote(null)}] | AcnTabShared.tsx:1097 | editandoLote |  |
| janela ou peça | ModalDossieOp: [onClose={() => setVerDossie(false)}] | AcnTabShared.tsx:1108 | verDossie |  |
| aviso ou selo | <Selo status={opl.status_geral \|\| 'Sem status'} /> | AcnTabShared.tsx:1120 | sempre |  |
| botão ou clique | Botao: Dossiê [onClick={() => setVerDossie(true)}] | AcnTabShared.tsx:1125 | sempre |  |
| botão ou clique | Botao: Copiar link [onClick={() => copiarLinkDaOpComAviso(opl)}] | AcnTabShared.tsx:1129 | sempre |  |
| link e endereço | copiarLinkDaOpComAviso(opl) | AcnTabShared.tsx:1129 | sempre |  |
| menu | "Mais ações da OP" | AcnTabShared.tsx:1130 | sempre |  |
| item de menu | 'Editar OP' | AcnTabShared.tsx:1131 | oculto=!podeEditarTudo |  |
| item de menu | 'Editar lote' | AcnTabShared.tsx:1132 | oculto=!(podeEditarTudo && qtdLote > 1) |  |
| item de menu | `Abrir o lote (${qtdLote})` | AcnTabShared.tsx:1133 | oculto=qtdLote <= 1 |  |
| item de menu | `Resumo do lote (${qtdLote})` | AcnTabShared.tsx:1134 | oculto=qtdLote <= 1 |  |
| item de menu | 'Alterar o número da OP' | AcnTabShared.tsx:1135 | oculto=!podeTrocarNumero |  |
| item de menu | 'Copiar OP' | AcnTabShared.tsx:1137 | oculto=!podeCopiarOp(usuario) |  |
| item de menu | opl?.saida_conjunta_id ? 'Ver a saída conjunta' : 'Sair no mesmo dia com outras OPs' | AcnTabShared.tsx:1140 | oculto=!podeAbrirSaidaConjunta(opl) \|\| (!opl?.saida_conjunta_id && !podePedirSaidaConjunta(usuario)) |  |
| item de menu | 'Trocar o fluxo desta unidade' | AcnTabShared.tsx:1142 | oculto=!(temPoderDeGerente(usuario) && qtdLote > 1 && ehUnidadeDeLote(opl?.opl)) |  |
| item de menu | 'Solicitar serviço de terceiro' | AcnTabShared.tsx:1144 | oculto=!podePedirTerceiro |  |
| item de menu | 'Excluir OP' | AcnTabShared.tsx:1146 | oculto=!podeExcluirOp(usuario) |  |
| botão ou clique | BotaoFechar: [onClick={fecharEMarcarLido}] | AcnTabShared.tsx:1148 | sempre |  |
| aviso ou selo | <FaixaOpPausada op={opl} currentUser={usuario} onMudou={() => { recarregarOpl(); recarregarLogs(); }} /> | AcnTabShared.tsx:1156 | sempre |  |
| aviso ou selo | <FaixaSaidaConjunta op={opl} currentUser={usuario} onMudou={() => { recarregarOpl(); recarregarLogs(); }} /> | AcnTabShared.tsx:1157 | sempre |  |
| botão ou clique | Botao: Liberando... 🟡 LIBERAR PARA FISCAL [onClick={confirmarLiberarParaFiscal}] | AcnTabShared.tsx:1174 | aguardaLiberacaoComercial(opl.status_geral) E disabled={liberando} |  |
| botão ou clique | Botao: Solicitar o serviço [onClick={() => setPedindoTerceiro(true)}] | AcnTabShared.tsx:1188 | temServTerceiro E podePedirTerceiro |  |
| campo | ItensVendidosEditor | AcnTabShared.tsx:1203 | editandoVendido |  |
| botão ou clique | Botao: lote `Salvar nas ${qtdLote} unidades` Salvar itens vendidos [onClick={salvarVendido}] | AcnTabShared.tsx:1206 | editandoVendido |  |
| botão ou clique | Botao: Cancelar [onClick={() => { setEscopoVendido('unidade'); setEditandoVendido(nu…] | AcnTabShared.tsx:1207 | editandoVendido |  |
| botão ou clique | Botao: Editar itens vendidos Informar itens vendidos [onClick={() => { itensLidosRef.current = opl.itens_vend… | AcnTabShared.tsx:1225 | NÃO (editandoVendido) E podeEditarVendido |  |
| coluna | Item | AcnTabShared.tsx:1238 | seriaisCq && Array.isArray(seriaisCq.seriais_instalados) && seriaisCq.seriais_instalados.length > 0 |  |
| coluna | Qtd | AcnTabShared.tsx:1238 | seriaisCq && Array.isArray(seriaisCq.seriais_instalados) && seriaisCq.seriais_instalados.length > 0 |  |
| coluna | Seriais | AcnTabShared.tsx:1238 | seriaisCq && Array.isArray(seriaisCq.seriais_instalados) && seriaisCq.seriais_instalados.length > 0 |  |
| botão ou clique | Botao: Solicitar compra [onClick={() => { setAvisoCompra(''); setPedindoCompra(true); }}] | AcnTabShared.tsx:1262 | opl.status_geral !== 'Cancelado' |  |
| botão ou clique | button: 🔗 — Recebido Descartada Chega `Chega ${prev.split('-').reverse().join('/')}${atrasada ? ' (atrasada)… | AcnTabShared.tsx:1270 | comprasVinculadas.length > 0 |  |
| aviso ou selo | <Selo status={c.status_compra} /> | AcnTabShared.tsx:1290 | comprasVinculadas.length > 0 |  |
| botão ou clique | Botao: Ver todas e registrar Registrar atualização [onClick={() => setAtualizando(true)}] | AcnTabShared.tsx:1340 | sempre |  |
| botão ou clique | Botao: Mostrar só as últimas 5 `Ver todas (${logs.length})` [onClick={() => setHistoricoAberto(v => !v)}] | AcnTabShared.tsx:1363 | logs.length > 5 |  |
| coluna | Data/Hora | AcnTabShared.tsx:1374 | NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) |  |
| coluna | Setor | AcnTabShared.tsx:1374 | NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) |  |
| coluna | Evento | AcnTabShared.tsx:1374 | NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) |  |
| coluna | Operador | AcnTabShared.tsx:1374 | NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) |  |
| campo | select {opl.origem_venda \|\| ''} | AcnTabShared.tsx:1402 | podeEditarOrigem(usuario) |  |
| botão ou clique | BotaoLink: 🔗 Proposta CRM [onClick={() => abrirVinculo({ tipo: 'pv', id: opl.crm_oportunidade_…] | AcnTabShared.tsx:1422 | opl.crm_oportunidade_id |  |
| aviso ou selo | <SeloFrete o={opl} /> | AcnTabShared.tsx:1466 | (terminaEmEnvio(opl.fluxo_entrega) \|\| opl.tipo_projeto === TIPO_VENDA_ENVIO) |  |
| mensagem | `Não foi possível abrir a OP ${numero}: ${error.message}` | AcnTabShared.tsx:1565 | se error |  |
| mensagem | `A OP ${numero} não foi encontrada.` | AcnTabShared.tsx:1566 | se !data |  |
| botão ou clique | span: ... [onClick={handleClick} onKeyDown={(e) => { if (e.key === 'Enter' \\|\\| e.key === ' ') { e.pre…] | AcnTabShared.tsx:1572 | sempre |  |
| aviso ou selo | <SeloPausa op={opl} /> | AcnTabShared.tsx:1583 | typeof opl === 'object' |  |
| aviso ou selo | <SeloSaidaConjunta op={opl} /> | AcnTabShared.tsx:1584 | typeof opl === 'object' |  |
| aviso ou selo | <SeloGarantia op={opl} /> | AcnTabShared.tsx:1585 | typeof opl === 'object' |  |
| janela ou peça | OplDetalheModal: [onClose={() => setOpen(false)}] | AcnTabShared.tsx:1587 | open && obj |  |

## Rascunho automático: src/OndeEstaAgora.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler: , | OndeEstaAgora.tsx:80 | naoLidos.length > 0 |  |
| botão ou clique | Selo: pendência s aberta s [onClick={onAbrirDossie}] | OndeEstaAgora.tsx:87 | pend.length > 0 E onAbrirDossie |  |
| aviso ou selo | pendência s aberta s | OndeEstaAgora.tsx:91 | pend.length > 0 E NÃO (onAbrirDossie) |  |
| aviso ou selo | Frete por conta do cliente (FOB) | OndeEstaAgora.tsx:99 | op.frete_responsavel === 'FOB' |  |
| botão ou clique | Selo: Frete: em andamento [onClick={() => onAbrirFrete(String(f.id))}] | OndeEstaAgora.tsx:104 | onAbrirFrete |  |
| aviso ou selo | <SeloPausa op={op} /> | OndeEstaAgora.tsx:132 | sempre |  |

## Rascunho automático: src/ChegadaDoVeiculoBotao.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Registrar que o veículo da OP ${opl.opl} chegou à matriz?\n\n${passaPelaAdaptacao(opl) ? 'O PCP, a Adaptação… | ChegadaDoVeiculoBotao.tsx:36 | sempre |  |
| aviso ou selo | A chegada foi gravada, mas não ficou no histórico da OP: | ChegadaDoVeiculoBotao.tsx:58 | se opl?.veiculo_chegou_em E resultado?.semHistorico |  |
| aviso ou selo | A chegada foi gravada, mas o aviso não foi enviado: . Avise o PCP , a Adaptação e o vendedor. | ChegadaDoVeiculoBotao.tsx:59 | se opl?.veiculo_chegou_em E resultado?.semAviso |  |
| aviso ou selo | pessoa(s) avisada(s) na caixa de Menções. | ChegadaDoVeiculoBotao.tsx:60 | se opl?.veiculo_chegou_em E resultado?.ok && !resultado.semAviso |  |
| botão ou clique | Botao: Registrando… Veículo chegou à matriz [onClick={acionar}] | ChegadaDoVeiculoBotao.tsx:76 | podeAcionarChegada(usuario) E disabled={gravando} |  |
| aviso ou selo | <Faixa tom="erro"> | ChegadaDoVeiculoBotao.tsx:79 | resultado && !resultado.ok |  |

## Rascunho automático: src/PausaDaOpTela.tsx (20)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | PAUSADA | PausaDaOpTela.tsx:17 | sempre |  |
| mensagem | `Não foi possível pausar: ${r.erro}` | PausaDaOpTela.tsx:47 | se r.erro |  |
| mensagem | `${alvos.length === 1 ? 'OP ' + alvos[0].opl + ' pausada' : alvos.length + ' OPs pausadas'}.${r.semAviso ? ' … | PausaDaOpTela.tsx:48 | sempre |  |
| botão ou clique | div: Pausar a OP Enquanto pausada, a OP não anda: nenhum setor muda a etapa, separa, inicia o serviço ou envi… | PausaDaOpTela.tsx:54 | sempre |  |
| aviso ou selo | Não foi possível conferir a OP ( ). Feche e tente de novo. | PausaDaOpTela.tsx:60 | unidades.erro |  |
| aviso ou selo | Esta OP não pode ser pausada: . | PausaDaOpTela.tsx:61 | porque && !loteInteiro |  |
| campo | input | PausaDaOpTela.tsx:64 | unidades.lista.length > 1 |  |
| campo | textarea "Por que a OP precisa parar? Ex.: aguardando resposta do cliente sobre…" | PausaDaOpTela.tsx:70 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | PausaDaOpTela.tsx:75 | disabled={salvando} |  |
| botão ou clique | Botao: Pausando... `Pausar ${alvos.length} OPs` Pausar OP [onClick={pausar}] | PausaDaOpTela.tsx:76 | disabled={!pronto} |  |
| botão ou clique | Botao: Pausar [onClick={() => setAberto(true)}] | PausaDaOpTela.tsx:89 | mostra |  |
| janela ou peça | ModalPausar: [onClose={() => setAberto(false)}] | PausaDaOpTela.tsx:90 | aberto |  |
| mensagem | `Não foi possível retomar: ${u.erro}` | PausaDaOpTela.tsx:105 | se u.erro |  |
| pergunta | `O lote tem ${pausadas.length} unidades pausadas. Retomar TODAS?\n\nEm "Cancelar" você decide sobre só esta u… | PausaDaOpTela.tsx:108 | pausadas.length > 1 |  |
| pergunta | `Retomar a OP ${op.opl}? Os dias parados serão somados ao prazo de entrega.` | PausaDaOpTela.tsx:109 | sempre |  |
| mensagem | 'Esta OP já foi retomada por outra pessoa.' | PausaDaOpTela.tsx:110 | se !alvos.length |  |
| mensagem | `Não foi possível retomar: ${r.erro}` | PausaDaOpTela.tsx:112 | se r.erro |  |
| mensagem | `${alvos.length === 1 ? 'OP ' + alvos[0].opl + ' retomada' : alvos.length + ' OPs retomadas'}.${r.semAviso ? … | PausaDaOpTela.tsx:113 | sempre |  |
| aviso ou selo | OP PAUSADA pelo Comercial | PausaDaOpTela.tsx:119 | sempre |  |
| botão ou clique | Botao: Retomando... Retomar OP [onClick={retomar}] | PausaDaOpTela.tsx:119 | temPoderDeGerente(currentUser) E disabled={salvando} |  |

## Rascunho automático: src/EquipeDaOp.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Selecione uma pessoa.' | EquipeDaOp.tsx:160 | se !nome |  |
| mensagem | `"${nome}" não está no cadastro de funcionários do RH — sem cadastro não dá para calcular a comissão.` | EquipeDaOp.tsx:162 | se !col?.id |  |
| mensagem | 'Esta OP já foi faturada: a equipe não pode mais ser alterada.' | EquipeDaOp.tsx:166 | se !lista.length |  |
| mensagem | `${col.nome} já está ${lista.length > 1 ? 'em todas as unidades' : 'nesta lista'}.` | EquipeDaOp.tsx:171 | se !faltam.length |  |
| mensagem | 'Não foi possível gravar: ' + error.message | EquipeDaOp.tsx:176 | se error |  |
| mensagem | `${col.nome} entrou em ${feitas.size} unidades do lote.` | EquipeDaOp.tsx:181 | se feitas.size > 1 |  |
| pergunta | `Remover ${m.tecnico_nome} (${p?.rotulo \|\| m.papel}) ${noLote ? 'desta OP e das outras unidades do lote ain… | EquipeDaOp.tsx:188 | sempre |  |
| mensagem | 'Esta OP já foi faturada: a equipe não pode mais ser alterada.' | EquipeDaOp.tsx:192 | se !lista.length |  |
| mensagem | 'Não foi possível remover: ' + error.message | EquipeDaOp.tsx:197 | se error |  |
| mensagem | `${m.tecnico_nome} saiu de ${feitas.size} unidades do lote.` | EquipeDaOp.tsx:201 | se feitas.size > 1 |  |
| botão ou clique | div: Equipe — OP Quem trabalhou nesta OP. A comissão de cada um sai daqui quando o Fiscal fatura. Carregando.… | EquipeDaOp.tsx:206 | sempre |  |
| botão ou clique | div: Equipe — OP Quem trabalhou nesta OP. A comissão de cada um sai daqui quando o Fiscal fatura. Carregando.… | EquipeDaOp.tsx:207 | sempre |  |
| aviso ou selo | Esta OP já foi faturada ` em ${diaBR(op.data_emissao_nf)}` . A equipe ficou travada, porque a comissão é calc… | EquipeDaOp.tsx:218 | op && travada |  |
| aviso ou selo | Só Admin, gerentes e quem tem a aba Adaptação corrigem a equipe. | EquipeDaOp.tsx:224 | op && !temPermissao && !travada |  |
| aviso ou selo | Esta OP tem mão de obra de adaptação lançada e nenhum responsável apontado. Sem isso não sai comissão. | EquipeDaOp.tsx:227 | op && !travada && falta.adaptacao |  |
| aviso ou selo | Esta OP tem mão de obra de serralheria lançada e ninguém apontado na serralheria. Sem isso não sai comissão. | EquipeDaOp.tsx:230 | op && !travada && falta.serralheria |  |
| aviso ou selo | sem percentual no RH | EquipeDaOp.tsx:249 | op E NÃO (membros.length === 0) E semPercentual |  |
| botão ou clique | Botao: {`Remover ${m.tecnico_nome}`} [onClick={() => remover(m)}] | EquipeDaOp.tsx:256 | op E NÃO (membros.length === 0) E pode E disabled={ocupado} |  |
| campo | ColaboradorSelect {p.placeholder} | EquipeDaOp.tsx:264 | op E pode |  |
| botão ou clique | Botao: Adicionar [onClick={() => adicionar(p)}] | EquipeDaOp.tsx:266 | op E pode E disabled={ocupado \|\| !novo[p.papel]} |  |
| campo | input | EquipeDaOp.tsx:276 | pode && temLote |  |
| botão ou clique | Botao: Fechar [onClick={aoFechar}] | EquipeDaOp.tsx:288 | disabled={ocupado} |  |
| botão ou clique | Botao: Editar equipe [onClick={() => setAbrindo(true)}] | EquipeDaOp.tsx:325 | podeEditar |  |

## Rascunho automático: src/RespostasDaOp.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | EVENTO_RESPOSTAS_SALVAS | RespostasDaOp.tsx:42 | sempre |  |
| aviso ou selo | Não foi possível ler as respostas sobre o carro ( ). | RespostasDaOp.tsx:66 | se falha |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => { setFalha(''); setTick(t => t + 1); }}] | RespostasDaOp.tsx:66 | se falha |  |
| janela ou peça | RespostasEmLote: [onClose={() => setEditando(false)}] | RespostasDaOp.tsx:85 | editando |  |
| botão ou clique | Botao: Responder perguntas Corrigir respostas [onClick={() => setEditando(true)}] | RespostasDaOp.tsx:106 | se resumo E (acoes \|\| mostraBotao) E mostraBotao E disabled={!sit?.pode} |  |
| botão ou clique | Botao: Trocar respostas [onClick={() => setEditando(true)}] | RespostasDaOp.tsx:134 | podeMexer E sit?.pode |  |

## Rascunho automático: src/EscopoDaEdicao.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível saber se esta OP faz parte de um lote (o banco recusou a leitura). Por segurança, a alteraçã… | EscopoDaEdicao.tsx:31 | se tamanho === null |  |
| botão ou clique | Botao: [onClick={() => onChange(o.v as 'unidade' \\| 'lote')}] | EscopoDaEdicao.tsx:46 | sempre |  |

