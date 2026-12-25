# Inventário

Feito sobre `origin/main` 197e14b6. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/DesenvolvimentoPecasTab.tsx (66)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível anexar estes arquivos:\n\n' + falhas.join('\n') | DesenvolvimentoPecasTab.tsx:136 | se falhas.length |  |
| link | (sem texto) | DesenvolvimentoPecasTab.tsx:152 | anexos.length > 0 E a.url |  |
| campo | input | DesenvolvimentoPecasTab.tsx:158 | sempre |  |
| botão ou clique | Botao: Enviando… Anexar arquivo [onClick={() => ref.current?.click()}] | DesenvolvimentoPecasTab.tsx:161 | disabled={uploading} |  |
| mensagem | `Não foi possível salvar a área livre: ${error.message}` | DesenvolvimentoPecasTab.tsx:183 | se error |  |
| campo | MencaoTextarea "Área livre — anotações, links, referências... use @Nome para marcar alguém" | DesenvolvimentoPecasTab.tsx:193 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar área livre [onClick={salvar}] | DesenvolvimentoPecasTab.tsx:198 | alterado E disabled={salvando} |  |
| mensagem | `Não foi possível ler a demanda antes de gravar (${fresco.erro}). Nada foi alterado.` | DesenvolvimentoPecasTab.tsx:223 | se fresco.erro |  |
| mensagem | 'Não foi possível gravar: as etapas desta demanda mudaram. A tela foi atualizada.' | DesenvolvimentoPecasTab.tsx:226 | se !lista[idx] \|\| lista[idx].nome !== etapa.nome |  |
| mensagem | motivo | DesenvolvimentoPecasTab.tsx:232 | se motivo |  |
| mensagem | `Não foi possível gravar a etapa: ${error.message}` | DesenvolvimentoPecasTab.tsx:235 | se error |  |
| mensagem | 'Informe o responsável.' | DesenvolvimentoPecasTab.tsx:245 | se !responsavel.trim() |  |
| pergunta | `Concluir etapa "${etapa.nome}"?` | DesenvolvimentoPecasTab.tsx:265 | sempre |  |
| campo | ColaboradorSelect "Selecione o responsável" | DesenvolvimentoPecasTab.tsx:285 | etapa.status === 'pendente' |  |
| campo | input {dataPrevista} | DesenvolvimentoPecasTab.tsx:289 | etapa.status === 'pendente' |  |
| botão ou clique | Botao: Iniciar etapa [onClick={iniciar}] | DesenvolvimentoPecasTab.tsx:293 | etapa.status === 'pendente' E disabled={salvando} |  |
| campo | textarea "Nova observação / nota desta etapa..." | DesenvolvimentoPecasTab.tsx:317 | etapa.status === 'em_andamento' |  |
| botão ou clique | Botao: Salvar observação [onClick={addObs}] | DesenvolvimentoPecasTab.tsx:321 | etapa.status === 'em_andamento' E disabled={salvando \|\| !obsTexto.trim()} |  |
| botão ou clique | Botao: Concluir etapa [onClick={concluir}] | DesenvolvimentoPecasTab.tsx:322 | etapa.status === 'em_andamento' E disabled={salvando} |  |
| botão ou clique | Botao: Solicitar serviço de terceiro [onClick={() => setPedindo(true)}] | DesenvolvimentoPecasTab.tsx:340 | sempre |  |
| janela ou peça | SolicitarServicoDeTerceiro: [onClose={() => setPedindo(false)}] | DesenvolvimentoPecasTab.tsx:343 | pedindo |  |
| aviso ou selo | Concluída | DesenvolvimentoPecasTab.tsx:360 | se demanda.origem === 'pcp' E demanda.concluida |  |
| aviso ou selo | Aguardando a Engenharia | DesenvolvimentoPecasTab.tsx:360 | se demanda.origem === 'pcp' E NÃO (demanda.concluida) |  |
| aviso ou selo | Automática | DesenvolvimentoPecasTab.tsx:406 | demanda.origem === 'automatico' |  |
| aviso ou selo | "Tipo de desenvolvimento: decide o que é obrigatório em cada etapa" | DesenvolvimentoPecasTab.tsx:407 | guiada |  |
| aviso ou selo | Pausada | DesenvolvimentoPecasTab.tsx:410 | situacao === 'pausada' |  |
| aviso ou selo | Cancelada | DesenvolvimentoPecasTab.tsx:411 | situacao === 'cancelada' |  |
| aviso ou selo | Concluída | DesenvolvimentoPecasTab.tsx:412 | finalizada |  |
| aviso ou selo | / etapas | DesenvolvimentoPecasTab.tsx:412 | NÃO (finalizada) |  |
| aviso ou selo | <SelosDeAlerta al={alertasDaDemanda(demanda, currentUser, hojeISO(), Date.now())} /> | DesenvolvimentoPecasTab.tsx:417 | sempre |  |
| aviso ou selo | Demanda pausada: nada avança até um gerente retomar. pausou | DesenvolvimentoPecasTab.tsx:444 | situacao === 'pausada' |  |
| aviso ou selo | Demanda cancelada. cancelou Nada foi apagado; um gerente pode reabrir. | DesenvolvimentoPecasTab.tsx:445 | situacao === 'cancelada' |  |
| janela ou peça | FaixaDeTipo: [onFechar={editandoTipo ? () => setEditandoTipo(false) : null}] | DesenvolvimentoPecasTab.tsx:448 | (aDefinir \|\| editandoTipo) && situacao !== 'cancelada' |  |
| aviso ou selo | <FaixaDeTipo antiga demanda={demanda} currentUser={currentUser} onAtualizado={onAtualizado} /> | DesenvolvimentoPecasTab.tsx:451 | !guiada && !aDefinir && !finalizada && situacao === 'ativa' |  |
| botão ou clique | Botao: Alterar o tipo [onClick={() => setEditandoTipo(true)}] | DesenvolvimentoPecasTab.tsx:453 | podeTrocarTipo && !editandoTipo |  |
| mensagem | 'Informe o título/peça em desenvolvimento.' | DesenvolvimentoPecasTab.tsx:514 | se !titulo.trim() |  |
| mensagem | 'Escolha o tipo de desenvolvimento: ele decide o que é obrigatório em cada etapa.' | DesenvolvimentoPecasTab.tsx:515 | se !tipo |  |
| mensagem | 'Informe o solicitante (quem pediu e aprova as portas).' | DesenvolvimentoPecasTab.tsx:516 | se !solicitante.trim() |  |
| pergunta | `Você digitou "${opBusca.trim()}" mas não escolheu nenhuma OP da lista.\n\nCriar a demanda sem vínculo com OP… | DesenvolvimentoPecasTab.tsx:519 | se opBusca.trim() && !opSelecionada |  |
| mensagem | 'Não foi possível criar a demanda: ' + error.message | DesenvolvimentoPecasTab.tsx:540 | se error |  |
| janela | "modal-overlay" | DesenvolvimentoPecasTab.tsx:546 | sempre |  |
| campo | input "Buscar por número da OP..." | DesenvolvimentoPecasTab.tsx:554 | sempre |  |
| botão ou clique | ItemDeLista: — — [onClick={() => { ultimaBusca.current++; setOpSelecionada(o); setOpB…] | DesenvolvimentoPecasTab.tsx:559 | opResultados.length > 0 |  |
| campo | input "Ex: Suporte de fixação da barra sinalizadora" | DesenvolvimentoPecasTab.tsx:571 | sempre |  |
| campo | select "Tipo de desenvolvimento" | DesenvolvimentoPecasTab.tsx:576 | sempre |  |
| campo | ColaboradorSelect "Quem pediu este desenvolvimento" | DesenvolvimentoPecasTab.tsx:585 | sempre |  |
| campo | textarea "Detalhes do que precisa ser desenvolvido..." | DesenvolvimentoPecasTab.tsx:591 | sempre |  |
| botão ou clique | Botao: Criando… Criar demanda [onClick={criar}] | DesenvolvimentoPecasTab.tsx:595 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | DesenvolvimentoPecasTab.tsx:596 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', chave: 'visao', padrao: 'quadro', aba: 'desenvolvimento', validar: … | DesenvolvimentoPecasTab.tsx:612 | sempre |  |
| link e endereço | useRegistroNoEndereco({ tela: 'engenharia', tipo: 'projeto', rotulo: 'a demanda de desenvolvimento', aberto: … | DesenvolvimentoPecasTab.tsx:635 | sempre |  |
| botão ou clique | Botao: Nova demanda [onClick={() => setModalNova(true)}] | DesenvolvimentoPecasTab.tsx:675 | sempre |  |
| aba ou filtro | Chips {[ { id: 'todas', rotulo: 'Todas', contagem: demandas ? baseBusca.length : null }, { id: 'andamento', r… | DesenvolvimentoPecasTab.tsx:678 | sempre |  |
| aba ou filtro | Chips {[{ id: 'quadro', rotulo: 'Quadro', icone: mdiViewColumnOutline }, { id: 'lista', rotulo: 'Lista', icon… | DesenvolvimentoPecasTab.tsx:685 | sempre |  |
| campo | input "Buscar por título, OP ou cliente..." | DesenvolvimentoPecasTab.tsx:689 | sempre |  |
| aviso ou selo | Não foi possível ler as demandas ( ). Isso não quer dizer que não existam demandas ; a lista abaixo é a da úl… | DesenvolvimentoPecasTab.tsx:702 | erroLista |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | DesenvolvimentoPecasTab.tsx:702 | erroLista |  |
| botão ou clique | Botao: Ver todas [onClick={() => setAlerta('todos')}] | DesenvolvimentoPecasTab.tsx:711 | NÃO (demandas === null && !erroLista) E NÃO (demandas === null) E filtradas.length === 0 E alerta !== 'todos' |  |
| botão ou clique | Botao: Abrir em janela [onClick={() => setAbertaId(String(d.id))}] | DesenvolvimentoPecasTab.tsx:721 | NÃO (demandas === null && !erroLista) E NÃO (demandas === null) E NÃO (filtradas.length === 0) E NÃO (visao === 'quadro') |  |
| botão ou clique | div: OP — Fechar [onClick={e => { if (e.target === e.currentTarget) setAbertaId(null)…] | DesenvolvimentoPecasTab.tsx:729 | aberta |  |
| botão ou clique | Botao: "Copiar o link desta demanda" [onClick={() => copiarLinkDoRegistroComAviso('engenharia', 'projeto'…] | DesenvolvimentoPecasTab.tsx:733 | aberta |  |
| link e endereço | copiarLinkDoRegistroComAviso('engenharia', 'projeto', aberta.id, 'da demanda') | DesenvolvimentoPecasTab.tsx:733 | aberta |  |
| aviso ou selo | <Faixa tom="info" acao={<Botao pequeno variante="discreto" onClick={() => setAvisoSolta('')}>Entendi</Botao>}> | DesenvolvimentoPecasTab.tsx:736 | aberta E avisoSolta |  |
| botão ou clique | Botao: Entendi [onClick={() => setAvisoSolta('')}] | DesenvolvimentoPecasTab.tsx:736 | aberta E avisoSolta |  |
| botão ou clique | Botao: Fechar [onClick={() => { setAvisoSolta(''); setAbertaId(null); }}] | DesenvolvimentoPecasTab.tsx:740 | aberta |  |
| janela ou peça | ModalNovaDemanda: [onClose={() => setModalNova(false)}] | DesenvolvimentoPecasTab.tsx:747 | modalNova |  |

## src/DesenvolvimentoQuadroTela.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| arrastar | div: automatico Pedido do PCP automatico Automática / Sem responsável Prev. Pediu: mexida hoje `mexida há ${p… | DesenvolvimentoQuadroTela.tsx:36 | sempre |  |
| aviso ou selo | Pedido do PCP | DesenvolvimentoQuadroTela.tsx:46 | (guiada \|\| pcp \|\| d.origem === 'automatico') E pcp |  |
| aviso ou selo | "Tipo de desenvolvimento: decide o que é obrigatório em cada etapa" | DesenvolvimentoQuadroTela.tsx:47 | (guiada \|\| pcp \|\| d.origem === 'automatico') E guiada |  |
| aviso ou selo | Automática | DesenvolvimentoQuadroTela.tsx:48 | (guiada \|\| pcp \|\| d.origem === 'automatico') E d.origem === 'automatico' |  |
| aviso ou selo | {x.dica} | DesenvolvimentoQuadroTela.tsx:67 | selos.length > 0 |  |
| botão ou clique | Botao: Abrir [onClick={e => { e.stopPropagation(); aoAbrir(d); }}] | DesenvolvimentoQuadroTela.tsx:70 | sempre |  |
| campo | input | DesenvolvimentoQuadroTela.tsx:98 | (antigas > 0 \|\| mostrarAntigas) && colunas.some(c => c.id === 'concluida') |  |
| arrastar | section: {col.rotulo} [onDragOver={e => { if (!arrastando.current) return; e.preventDefault()… onDrop={e => s… | DesenvolvimentoQuadroTela.tsx:104 | sempre |  |

## src/DesenvolvimentoPainel.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: [onClick={alternar} onKeyDown={e => { if (e.key === 'Enter' \\|\\| e.key === ' ') { e.preve…] | DesenvolvimentoPainel.tsx:47 | sempre |  |
| aviso ou selo | <Selo key={i} familia={f} ponto={false}> | DesenvolvimentoPainel.tsx:75 | sempre |  |
| aviso ou selo | + pt-BR % | DesenvolvimentoPainel.tsx:88 | sempre |  |
| coluna | Demanda | DesenvolvimentoPainel.tsx:93 | sempre |  |
| coluna | Meta | DesenvolvimentoPainel.tsx:93 | sempre |  |
| coluna | Estimado | DesenvolvimentoPainel.tsx:93 | sempre |  |
| coluna | Real | DesenvolvimentoPainel.tsx:93 | sempre |  |

## src/DesenvolvimentoEspera.tsx (36)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Esperar material de uma compra [onClick={() => setAbrindo(true)}] | DesenvolvimentoEspera.tsx:52 | se estado === 'sem' |  |
| janela ou peça | ModalItensEsperados: [onClose={() => setAbrindo(false)}] | DesenvolvimentoEspera.tsx:56 | se estado === 'sem' E abrindo |  |
| pergunta | 'Por que este desenvolvimento deixa de esperar o material? O motivo fica no histórico da demanda.' | DesenvolvimentoEspera.tsx:65 | sempre |  |
| pergunta | 'Liberar o desenvolvimento ANTES de o material chegar? Escreva o motivo: ele fica no histórico e a Engenharia… | DesenvolvimentoEspera.tsx:70 | sempre |  |
| aviso ou selo | Aguardando material | DesenvolvimentoEspera.tsx:79 | estado === 'aguardando' |  |
| aviso ou selo | Material chegou | DesenvolvimentoEspera.tsx:80 | estado === 'chegou' |  |
| aviso ou selo | Liberado sem esperar | DesenvolvimentoEspera.tsx:81 | estado === 'liberada' |  |
| aviso ou selo | Este desenvolvimento só pode ser iniciado quando chegar o material `: faltam ${situacao.faltam} de ${total} $… | DesenvolvimentoEspera.tsx:85 | estado === 'aguardando' |  |
| aviso ou selo | O material chegou em : a Engenharia já pode iniciar o desenvolvimento. | DesenvolvimentoEspera.tsx:91 | estado === 'chegou' && faltaIniciar |  |
| aviso ou selo | Não foi possível conferir a situação das compras agora ( ). A lista abaixo pode estar desatualizada. | DesenvolvimentoEspera.tsx:97 | vivo.erro |  |
| aviso ou selo | `${p.nome}: ${p.estado === 'descartada' ? 'a compra foi descartada, o material não vai chegar' : p.estado ===… | DesenvolvimentoEspera.tsx:99 | estado === 'aguardando' && problemas.length > 0 |  |
| coluna | Item | DesenvolvimentoEspera.tsx:107 | sempre |  |
| coluna | Compra | DesenvolvimentoEspera.tsx:107 | sempre |  |
| coluna | Previsão | DesenvolvimentoEspera.tsx:107 | sempre |  |
| coluna | Situação | DesenvolvimentoEspera.tsx:107 | sempre |  |
| aviso ou selo | Chegou (OC recebida) `Chegou (entrega de ${i.chegada.pelaEntrega})` `Chegou ${qtd(i.chegada.quantidade)}${i.p… | DesenvolvimentoEspera.tsx:116 | NÃO (vivo.carregando && !vivo.pedidos.length) E i.estado === 'chegou' |  |
| aviso ou selo | Aguardando | DesenvolvimentoEspera.tsx:117 | NÃO (vivo.carregando && !vivo.pedidos.length) E NÃO (i.estado === 'chegou') E i.estado === 'aguardando' |  |
| aviso ou selo | descartada Compra descartada sumiu Compra não achada Item mudou | DesenvolvimentoEspera.tsx:118 | NÃO (vivo.carregando && !vivo.pedidos.length) E NÃO (i.estado === 'chegou') E NÃO (i.estado === 'aguardando') |  |
| botão ou clique | Botao: Alterar itens esperados [onClick={() => setAbrindo(true)}] | DesenvolvimentoEspera.tsx:129 | demanda.situacao !== 'cancelada' E disabled={ocupado} |  |
| botão ou clique | Botao: Liberar mesmo assim [onClick={liberar}] | DesenvolvimentoEspera.tsx:130 | estado === 'aguardando' && gerente E disabled={ocupado} |  |
| botão ou clique | Botao: Retirar a espera [onClick={retirar}] | DesenvolvimentoEspera.tsx:131 | disabled={ocupado} |  |
| janela ou peça | ModalItensEsperados: [onClose={() => setAbrindo(false)}] | DesenvolvimentoEspera.tsx:133 | abrindo |  |
| mensagem | jaChegaram ? 'Todo o material escolhido já chegou: o desenvolvimento está liberado.' : 'A demanda agora esper… | DesenvolvimentoEspera.tsx:176 | se r |  |
| botão ou clique | div: Material que o desenvolvimento espera Compras da OP . Esta demanda não tem OP: busque a compra pelo núme… | DesenvolvimentoEspera.tsx:181 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | DesenvolvimentoEspera.tsx:185 | disabled={salvando} |  |
| campo | input "Buscar outra compra por número da OC, do pedido ou material…" | DesenvolvimentoEspera.tsx:193 | sempre |  |
| botão ou clique | Botao: Buscar [onClick={() => setBuscaAplicada(busca)}] | DesenvolvimentoEspera.tsx:195 | sempre |  |
| botão ou clique | Botao: Voltar às compras da OP [onClick={() => { setBusca(''); setBuscaAplicada(''); }}] | DesenvolvimentoEspera.tsx:196 | buscaAplicada |  |
| aviso ou selo | Não foi possível ler as compras ( ). | DesenvolvimentoEspera.tsx:199 | estado.erro |  |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | DesenvolvimentoEspera.tsx:204 | NÃO (estado.carregando) E NÃO (!estado.lista.length && !estado.erro) |  |
| campo | input | DesenvolvimentoEspera.tsx:211 | NÃO (estado.carregando) E NÃO (!estado.lista.length && !estado.erro) |  |
| aviso ou selo | Chegou (OC recebida) `Chegou (entrega de ${c.pelaEntrega})` `Chegou ${qtd(c.quantidade)}` | DesenvolvimentoEspera.tsx:213 | NÃO (estado.carregando) E NÃO (!estado.lista.length && !estado.erro) E c.chegou |  |
| campo | ParticipantesPicker {avisar} | DesenvolvimentoEspera.tsx:224 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | DesenvolvimentoEspera.tsx:225 | erro |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | DesenvolvimentoEspera.tsx:228 | disabled={salvando} |  |
| botão ou clique | Botao: Gravando… `Esperar ${links.length \|\| ''} ${links.length === 1 ? 'item' : 'itens'}` [onClick={salvar}] | DesenvolvimentoEspera.tsx:229 | disabled={salvando \|\| !links.length} |  |

