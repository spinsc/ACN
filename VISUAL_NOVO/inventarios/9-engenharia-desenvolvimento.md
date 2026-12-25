# Inventário: etapa 9, fatia 3 (Desenvolvimento)

**Só desta tela:** `DesenvolvimentoPecasTab.tsx`, `DesenvolvimentoQuadroTela.tsx`, `DesenvolvimentoPainel.tsx`, `DesenvolvimentoEspera.tsx`, `desenvolvimento.css`; `EngenhariaTab.tsx` só deixou de tratar a aba como antiga.
**Compartilhados que ela edita:** `VisualNovo.tsx` (dica opcional em cada passo) e `JanelaFecharFora.ts` (`marcarBlocoGravado`, e o Salvar da pergunta entende a parte que grava sem aviso verde).
**Não mudaram, só recebem o desenho novo:** `DesenvolvimentoFormularios.tsx`, `DesenvolvimentoPorta.tsx`, `DesenvolvimentoMudancas.tsx`, `PedidoDesenvolvimentoPcp.tsx`, `GarantiaProjeto.tsx`.
**Telas em que aparece:** só Engenharia › Desenvolvimento (e a janela com endereço próprio).

Feito sobre `origin/main` 197e14b6.

O que mudou de lugar: o Quadro continua Quadro, na altura da janela, com o mesmo arrastar (soltar abre a demanda e explica, nunca grava). A **Lista** deixou de empilhar todos os cartões abertos: mostra as demandas por etapa e, ao lado, a escolhida inteira. Os oito cartões de alerta viraram botões numa linha, com a explicação ao parar o mouse. As etapas viraram a linha de passos, com a situação de cada uma na dica. A demanda cancelada ficou neutra, sem vermelho, porque não pede ação. O total "(N)" do título está nos botões de situação e, com um alerta ligado, ao lado deles.

Proteção do que foi digitado: cada parte da demanda grava sozinha. A que gravou deixa de contar como não salva e a digitada em outra parte continua perguntando.

## src/DesenvolvimentoPecasTab.tsx (66)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível anexar estes arquivos:\n\n' + falhas.join('\n') | DesenvolvimentoPecasTab.tsx:136 | se falhas.length | DesenvolvimentoPecasTab.tsx:143 |
| link | (sem texto) | DesenvolvimentoPecasTab.tsx:152 | anexos.length > 0 E a.url | DesenvolvimentoPecasTab.tsx:159 |
| campo | input | DesenvolvimentoPecasTab.tsx:158 | sempre | DesenvolvimentoPecasTab.tsx:165 |
| botão ou clique | Botao: Enviando… Anexar arquivo [onClick={() => ref.current?.click()}] | DesenvolvimentoPecasTab.tsx:161 | disabled={uploading} | DesenvolvimentoPecasTab.tsx:168 |
| mensagem | `Não foi possível salvar a área livre: ${error.message}` | DesenvolvimentoPecasTab.tsx:183 | se error | DesenvolvimentoPecasTab.tsx:198 |
| campo | MencaoTextarea "Área livre — anotações, links, referências... use @Nome para marcar alguém" | DesenvolvimentoPecasTab.tsx:193 | sempre | DesenvolvimentoPecasTab.tsx:176 |
| botão ou clique | Botao: Salvando… Salvar área livre [onClick={salvar}] | DesenvolvimentoPecasTab.tsx:198 | alterado E disabled={salvando} | DesenvolvimentoPecasTab.tsx:214 |
| mensagem | `Não foi possível ler a demanda antes de gravar (${fresco.erro}). Nada foi alterado.` | DesenvolvimentoPecasTab.tsx:223 | se fresco.erro | DesenvolvimentoPecasTab.tsx:239 |
| mensagem | 'Não foi possível gravar: as etapas desta demanda mudaram. A tela foi atualizada.' | DesenvolvimentoPecasTab.tsx:226 | se !lista[idx] \|\| lista[idx].nome !== etapa.nome | DesenvolvimentoPecasTab.tsx:242 |
| mensagem | motivo | DesenvolvimentoPecasTab.tsx:232 | se motivo | DesenvolvimentoPecasTab.tsx:248 |
| mensagem | `Não foi possível gravar a etapa: ${error.message}` | DesenvolvimentoPecasTab.tsx:235 | se error | DesenvolvimentoPecasTab.tsx:251 |
| mensagem | 'Informe o responsável.' | DesenvolvimentoPecasTab.tsx:245 | se !responsavel.trim() | DesenvolvimentoPecasTab.tsx:261 |
| pergunta | `Concluir etapa "${etapa.nome}"?` | DesenvolvimentoPecasTab.tsx:265 | sempre | DesenvolvimentoPecasTab.tsx:281 |
| campo | ColaboradorSelect "Selecione o responsável" | DesenvolvimentoPecasTab.tsx:285 | etapa.status === 'pendente' | DesenvolvimentoPecasTab.tsx:301 |
| campo | input {dataPrevista} | DesenvolvimentoPecasTab.tsx:289 | etapa.status === 'pendente' | DesenvolvimentoPecasTab.tsx:305 |
| botão ou clique | Botao: Iniciar etapa [onClick={iniciar}] | DesenvolvimentoPecasTab.tsx:293 | etapa.status === 'pendente' E disabled={salvando} | DesenvolvimentoPecasTab.tsx:309 |
| campo | textarea "Nova observação / nota desta etapa..." | DesenvolvimentoPecasTab.tsx:317 | etapa.status === 'em_andamento' | DesenvolvimentoPecasTab.tsx:333 |
| botão ou clique | Botao: Salvar observação [onClick={addObs}] | DesenvolvimentoPecasTab.tsx:321 | etapa.status === 'em_andamento' E disabled={salvando \|\| !obsTexto.trim()} | DesenvolvimentoPecasTab.tsx:337 |
| botão ou clique | Botao: Concluir etapa [onClick={concluir}] | DesenvolvimentoPecasTab.tsx:322 | etapa.status === 'em_andamento' E disabled={salvando} | DesenvolvimentoPecasTab.tsx:338 |
| botão ou clique | Botao: Solicitar serviço de terceiro [onClick={() => setPedindo(true)}] | DesenvolvimentoPecasTab.tsx:340 | sempre | DesenvolvimentoPecasTab.tsx:356 |
| janela ou peça | SolicitarServicoDeTerceiro: [onClose={() => setPedindo(false)}] | DesenvolvimentoPecasTab.tsx:343 | pedindo | DesenvolvimentoPecasTab.tsx:346 |
| aviso ou selo | Concluída | DesenvolvimentoPecasTab.tsx:360 | se demanda.origem === 'pcp' E demanda.concluida | DesenvolvimentoPecasTab.tsx:387 |
| aviso ou selo | Aguardando a Engenharia | DesenvolvimentoPecasTab.tsx:360 | se demanda.origem === 'pcp' E NÃO (demanda.concluida) | DesenvolvimentoPecasTab.tsx:387 |
| aviso ou selo | Automática | DesenvolvimentoPecasTab.tsx:406 | demanda.origem === 'automatico' | DesenvolvimentoPecasTab.tsx:433 |
| aviso ou selo | "Tipo de desenvolvimento: decide o que é obrigatório em cada etapa" | DesenvolvimentoPecasTab.tsx:407 | guiada | DesenvolvimentoPecasTab.tsx:429 |
| aviso ou selo | Pausada | DesenvolvimentoPecasTab.tsx:410 | situacao === 'pausada' | DesenvolvimentoPecasTab.tsx:429 |
| aviso ou selo | Cancelada | DesenvolvimentoPecasTab.tsx:411 | situacao === 'cancelada' | DesenvolvimentoPecasTab.tsx:430 |
| aviso ou selo | Concluída | DesenvolvimentoPecasTab.tsx:412 | finalizada | DesenvolvimentoPecasTab.tsx:387 |
| aviso ou selo | / etapas | DesenvolvimentoPecasTab.tsx:412 | NÃO (finalizada) | DesenvolvimentoPecasTab.tsx:387 |
| aviso ou selo | <SelosDeAlerta al={alertasDaDemanda(demanda, currentUser, hojeISO(), Date.now())} /> | DesenvolvimentoPecasTab.tsx:417 | sempre | DesenvolvimentoPecasTab.tsx:388 |
| aviso ou selo | Demanda pausada: nada avança até um gerente retomar. pausou | DesenvolvimentoPecasTab.tsx:444 | situacao === 'pausada' | DesenvolvimentoPecasTab.tsx:447 |
| aviso ou selo | Demanda cancelada. cancelou Nada foi apagado; um gerente pode reabrir. | DesenvolvimentoPecasTab.tsx:445 | situacao === 'cancelada' | DesenvolvimentoPecasTab.tsx:448 |
| janela ou peça | FaixaDeTipo: [onFechar={editandoTipo ? () => setEditandoTipo(false) : null}] | DesenvolvimentoPecasTab.tsx:448 | (aDefinir \|\| editandoTipo) && situacao !== 'cancelada' | DesenvolvimentoPecasTab.tsx:451 |
| aviso ou selo | <FaixaDeTipo antiga demanda={demanda} currentUser={currentUser} onAtualizado={onAtualizado} /> | DesenvolvimentoPecasTab.tsx:451 | !guiada && !aDefinir && !finalizada && situacao === 'ativa' | DesenvolvimentoPecasTab.tsx:456 |
| botão ou clique | Botao: Alterar o tipo [onClick={() => setEditandoTipo(true)}] | DesenvolvimentoPecasTab.tsx:453 | podeTrocarTipo && !editandoTipo | DesenvolvimentoPecasTab.tsx:456 |
| mensagem | 'Informe o título/peça em desenvolvimento.' | DesenvolvimentoPecasTab.tsx:514 | se !titulo.trim() | DesenvolvimentoPecasTab.tsx:517 |
| mensagem | 'Escolha o tipo de desenvolvimento: ele decide o que é obrigatório em cada etapa.' | DesenvolvimentoPecasTab.tsx:515 | se !tipo | DesenvolvimentoPecasTab.tsx:518 |
| mensagem | 'Informe o solicitante (quem pediu e aprova as portas).' | DesenvolvimentoPecasTab.tsx:516 | se !solicitante.trim() | DesenvolvimentoPecasTab.tsx:519 |
| pergunta | `Você digitou "${opBusca.trim()}" mas não escolheu nenhuma OP da lista.\n\nCriar a demanda sem vínculo com OP… | DesenvolvimentoPecasTab.tsx:519 | se opBusca.trim() && !opSelecionada | DesenvolvimentoPecasTab.tsx:522 |
| mensagem | 'Não foi possível criar a demanda: ' + error.message | DesenvolvimentoPecasTab.tsx:540 | se error | DesenvolvimentoPecasTab.tsx:543 |
| janela | "modal-overlay" | DesenvolvimentoPecasTab.tsx:546 | sempre | DesenvolvimentoPecasTab.tsx:548 |
| campo | input "Buscar por número da OP..." | DesenvolvimentoPecasTab.tsx:554 | sempre | DesenvolvimentoPecasTab.tsx:556 |
| botão ou clique | ItemDeLista: — — [onClick={() => { ultimaBusca.current++; setOpSelecionada(o); setOpB…] | DesenvolvimentoPecasTab.tsx:559 | opResultados.length > 0 | DesenvolvimentoPecasTab.tsx:551 |
| campo | input "Ex: Suporte de fixação da barra sinalizadora" | DesenvolvimentoPecasTab.tsx:571 | sempre | DesenvolvimentoPecasTab.tsx:573 |
| campo | select "Tipo de desenvolvimento" | DesenvolvimentoPecasTab.tsx:576 | sempre | DesenvolvimentoPecasTab.tsx:578 |
| campo | ColaboradorSelect "Quem pediu este desenvolvimento" | DesenvolvimentoPecasTab.tsx:585 | sempre | DesenvolvimentoPecasTab.tsx:587 |
| campo | textarea "Detalhes do que precisa ser desenvolvido..." | DesenvolvimentoPecasTab.tsx:591 | sempre | DesenvolvimentoPecasTab.tsx:593 |
| botão ou clique | Botao: Criando… Criar demanda [onClick={criar}] | DesenvolvimentoPecasTab.tsx:595 | disabled={salvando} | DesenvolvimentoPecasTab.tsx:550 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | DesenvolvimentoPecasTab.tsx:596 | sempre | DesenvolvimentoPecasTab.tsx:551 |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', chave: 'visao', padrao: 'quadro', aba: 'desenvolvimento', validar: … | DesenvolvimentoPecasTab.tsx:612 | sempre | DesenvolvimentoPecasTab.tsx:608 |
| link e endereço | useRegistroNoEndereco({ tela: 'engenharia', tipo: 'projeto', rotulo: 'a demanda de desenvolvimento', aberto: … | DesenvolvimentoPecasTab.tsx:635 | sempre | DesenvolvimentoPecasTab.tsx:627 |
| botão ou clique | Botao: Nova demanda [onClick={() => setModalNova(true)}] | DesenvolvimentoPecasTab.tsx:675 | sempre | DesenvolvimentoPecasTab.tsx:681 |
| aba ou filtro | Chips {[ { id: 'todas', rotulo: 'Todas', contagem: demandas ? baseBusca.length : null }, { id: 'andamento', r… | DesenvolvimentoPecasTab.tsx:678 | sempre | DesenvolvimentoPecasTab.tsx:685 |
| aba ou filtro | Chips {[{ id: 'quadro', rotulo: 'Quadro', icone: mdiViewColumnOutline }, { id: 'lista', rotulo: 'Lista', icon… | DesenvolvimentoPecasTab.tsx:685 | sempre | DesenvolvimentoPecasTab.tsx:680 |
| campo | input "Buscar por título, OP ou cliente..." | DesenvolvimentoPecasTab.tsx:689 | sempre | DesenvolvimentoPecasTab.tsx:683 |
| aviso ou selo | Não foi possível ler as demandas ( ). Isso não quer dizer que não existam demandas ; a lista abaixo é a da úl… | DesenvolvimentoPecasTab.tsx:702 | erroLista | DesenvolvimentoPecasTab.tsx:701 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | DesenvolvimentoPecasTab.tsx:702 | erroLista | DesenvolvimentoPecasTab.tsx:701 |
| botão ou clique | Botao: Ver todas [onClick={() => setAlerta('todos')}] | DesenvolvimentoPecasTab.tsx:711 | NÃO (demandas === null && !erroLista) E NÃO (demandas === null) E filtradas.length === 0 E alerta !== 'todos' | DesenvolvimentoPecasTab.tsx:669 |
| botão ou clique | Botao: Abrir em janela [onClick={() => setAbertaId(String(d.id))}] | DesenvolvimentoPecasTab.tsx:721 | NÃO (demandas === null && !erroLista) E NÃO (demandas === null) E NÃO (filtradas.length === 0) E NÃO (visao === 'quadro') | DesenvolvimentoPecasTab.tsx:729 |
| botão ou clique | div: OP — Fechar [onClick={e => { if (e.target === e.currentTarget) setAbertaId(null)…] | DesenvolvimentoPecasTab.tsx:729 | aberta | DesenvolvimentoPecasTab.tsx:729 |
| botão ou clique | Botao: "Copiar o link desta demanda" [onClick={() => copiarLinkDoRegistroComAviso('engenharia', 'projeto'…] | DesenvolvimentoPecasTab.tsx:733 | aberta | DesenvolvimentoPecasTab.tsx:729 |
| link e endereço | copiarLinkDoRegistroComAviso('engenharia', 'projeto', aberta.id, 'da demanda') | DesenvolvimentoPecasTab.tsx:733 | aberta | DesenvolvimentoPecasTab.tsx:729 |
| aviso ou selo | <Faixa tom="info" acao={<Botao pequeno variante="discreto" onClick={() => setAvisoSolta('')}>Entendi</Botao>}> | DesenvolvimentoPecasTab.tsx:736 | aberta E avisoSolta | DesenvolvimentoPecasTab.tsx:731 |
| botão ou clique | Botao: Entendi [onClick={() => setAvisoSolta('')}] | DesenvolvimentoPecasTab.tsx:736 | aberta E avisoSolta | DesenvolvimentoPecasTab.tsx:731 |
| botão ou clique | Botao: Fechar [onClick={() => { setAvisoSolta(''); setAbertaId(null); }}] | DesenvolvimentoPecasTab.tsx:740 | aberta | DesenvolvimentoPecasTab.tsx:673 |
| janela ou peça | ModalNovaDemanda: [onClose={() => setModalNova(false)}] | DesenvolvimentoPecasTab.tsx:747 | modalNova | DesenvolvimentoPecasTab.tsx:737 |

## src/DesenvolvimentoQuadroTela.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| arrastar | div: automatico Pedido do PCP automatico Automática / Sem responsável Prev. Pediu: mexida hoje `mexida há ${p… | DesenvolvimentoQuadroTela.tsx:36 | sempre | DesenvolvimentoQuadroTela.tsx:39 |
| aviso ou selo | Pedido do PCP | DesenvolvimentoQuadroTela.tsx:46 | (guiada \|\| pcp \|\| d.origem === 'automatico') E pcp | DesenvolvimentoQuadroTela.tsx:51 |
| aviso ou selo | "Tipo de desenvolvimento: decide o que é obrigatório em cada etapa" | DesenvolvimentoQuadroTela.tsx:47 | (guiada \|\| pcp \|\| d.origem === 'automatico') E guiada | DesenvolvimentoQuadroTela.tsx:49 |
| aviso ou selo | Automática | DesenvolvimentoQuadroTela.tsx:48 | (guiada \|\| pcp \|\| d.origem === 'automatico') E d.origem === 'automatico' | DesenvolvimentoQuadroTela.tsx:49 |
| aviso ou selo | {x.dica} | DesenvolvimentoQuadroTela.tsx:67 | selos.length > 0 | DesenvolvimentoQuadroTela.tsx:68 |
| botão ou clique | Botao: Abrir [onClick={e => { e.stopPropagation(); aoAbrir(d); }}] | DesenvolvimentoQuadroTela.tsx:70 | sempre | DesenvolvimentoQuadroTela.tsx:69 |
| campo | input | DesenvolvimentoQuadroTela.tsx:98 | (antigas > 0 \|\| mostrarAntigas) && colunas.some(c => c.id === 'concluida') | DesenvolvimentoQuadroTela.tsx:97 |
| arrastar | section: {col.rotulo} [onDragOver={e => { if (!arrastando.current) return; e.preventDefault()… onDrop={e => s… | DesenvolvimentoQuadroTela.tsx:104 | sempre | DesenvolvimentoQuadroTela.tsx:103 |

## src/DesenvolvimentoPainel.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: [onClick={alternar} onKeyDown={e => { if (e.key === 'Enter' \\|\\| e.key === ' ') { e.preve…] | DesenvolvimentoPainel.tsx:47 | sempre | DesenvolvimentoPainel.tsx:48 |
| aviso ou selo | <Selo key={i} familia={f} ponto={false}> | DesenvolvimentoPainel.tsx:75 | sempre | DesenvolvimentoPainel.tsx:73 |
| aviso ou selo | + pt-BR % | DesenvolvimentoPainel.tsx:88 | sempre | DesenvolvimentoPainel.tsx:89 |
| coluna | Demanda | DesenvolvimentoPainel.tsx:93 | sempre | DesenvolvimentoPainel.tsx:91 |
| coluna | Meta | DesenvolvimentoPainel.tsx:93 | sempre | DesenvolvimentoPainel.tsx:91 |
| coluna | Estimado | DesenvolvimentoPainel.tsx:93 | sempre | DesenvolvimentoPainel.tsx:91 |
| coluna | Real | DesenvolvimentoPainel.tsx:93 | sempre | DesenvolvimentoPainel.tsx:91 |

## src/DesenvolvimentoEspera.tsx (36)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Esperar material de uma compra [onClick={() => setAbrindo(true)}] | DesenvolvimentoEspera.tsx:52 | se estado === 'sem' | DesenvolvimentoEspera.tsx:53 |
| janela ou peça | ModalItensEsperados: [onClose={() => setAbrindo(false)}] | DesenvolvimentoEspera.tsx:56 | se estado === 'sem' E abrindo | DesenvolvimentoEspera.tsx:57 |
| pergunta | 'Por que este desenvolvimento deixa de esperar o material? O motivo fica no histórico da demanda.' | DesenvolvimentoEspera.tsx:65 | sempre | DesenvolvimentoEspera.tsx:66 |
| pergunta | 'Liberar o desenvolvimento ANTES de o material chegar? Escreva o motivo: ele fica no histórico e a Engenharia… | DesenvolvimentoEspera.tsx:70 | sempre | DesenvolvimentoEspera.tsx:71 |
| aviso ou selo | Aguardando material | DesenvolvimentoEspera.tsx:79 | estado === 'aguardando' | DesenvolvimentoEspera.tsx:80 |
| aviso ou selo | Material chegou | DesenvolvimentoEspera.tsx:80 | estado === 'chegou' | DesenvolvimentoEspera.tsx:81 |
| aviso ou selo | Liberado sem esperar | DesenvolvimentoEspera.tsx:81 | estado === 'liberada' | DesenvolvimentoEspera.tsx:82 |
| aviso ou selo | Este desenvolvimento só pode ser iniciado quando chegar o material `: faltam ${situacao.faltam} de ${total} $… | DesenvolvimentoEspera.tsx:85 | estado === 'aguardando' | DesenvolvimentoEspera.tsx:86 |
| aviso ou selo | O material chegou em : a Engenharia já pode iniciar o desenvolvimento. | DesenvolvimentoEspera.tsx:91 | estado === 'chegou' && faltaIniciar | DesenvolvimentoEspera.tsx:92 |
| aviso ou selo | Não foi possível conferir a situação das compras agora ( ). A lista abaixo pode estar desatualizada. | DesenvolvimentoEspera.tsx:97 | vivo.erro | DesenvolvimentoEspera.tsx:98 |
| aviso ou selo | `${p.nome}: ${p.estado === 'descartada' ? 'a compra foi descartada, o material não vai chegar' : p.estado ===… | DesenvolvimentoEspera.tsx:99 | estado === 'aguardando' && problemas.length > 0 | DesenvolvimentoEspera.tsx:101 |
| coluna | Item | DesenvolvimentoEspera.tsx:107 | sempre | DesenvolvimentoEspera.tsx:108 |
| coluna | Compra | DesenvolvimentoEspera.tsx:107 | sempre | DesenvolvimentoEspera.tsx:108 |
| coluna | Previsão | DesenvolvimentoEspera.tsx:107 | sempre | DesenvolvimentoEspera.tsx:108 |
| coluna | Situação | DesenvolvimentoEspera.tsx:107 | sempre | DesenvolvimentoEspera.tsx:108 |
| aviso ou selo | Chegou (OC recebida) `Chegou (entrega de ${i.chegada.pelaEntrega})` `Chegou ${qtd(i.chegada.quantidade)}${i.p… | DesenvolvimentoEspera.tsx:116 | NÃO (vivo.carregando && !vivo.pedidos.length) E i.estado === 'chegou' | DesenvolvimentoEspera.tsx:117 |
| aviso ou selo | Aguardando | DesenvolvimentoEspera.tsx:117 | NÃO (vivo.carregando && !vivo.pedidos.length) E NÃO (i.estado === 'chegou') E i.estado === 'aguardando' | DesenvolvimentoEspera.tsx:118 |
| aviso ou selo | descartada Compra descartada sumiu Compra não achada Item mudou | DesenvolvimentoEspera.tsx:118 | NÃO (vivo.carregando && !vivo.pedidos.length) E NÃO (i.estado === 'chegou') E NÃO (i.estado === 'aguardando') | DesenvolvimentoEspera.tsx:117 |
| botão ou clique | Botao: Alterar itens esperados [onClick={() => setAbrindo(true)}] | DesenvolvimentoEspera.tsx:129 | demanda.situacao !== 'cancelada' E disabled={ocupado} | DesenvolvimentoEspera.tsx:130 |
| botão ou clique | Botao: Liberar mesmo assim [onClick={liberar}] | DesenvolvimentoEspera.tsx:130 | estado === 'aguardando' && gerente E disabled={ocupado} | DesenvolvimentoEspera.tsx:131 |
| botão ou clique | Botao: Retirar a espera [onClick={retirar}] | DesenvolvimentoEspera.tsx:131 | disabled={ocupado} | DesenvolvimentoEspera.tsx:132 |
| janela ou peça | ModalItensEsperados: [onClose={() => setAbrindo(false)}] | DesenvolvimentoEspera.tsx:133 | abrindo | DesenvolvimentoEspera.tsx:134 |
| mensagem | jaChegaram ? 'Todo o material escolhido já chegou: o desenvolvimento está liberado.' : 'A demanda agora esper… | DesenvolvimentoEspera.tsx:176 | se r | DesenvolvimentoEspera.tsx:177 |
| botão ou clique | div: Material que o desenvolvimento espera Compras da OP . Esta demanda não tem OP: busque a compra pelo núme… | DesenvolvimentoEspera.tsx:181 | sempre | DesenvolvimentoEspera.tsx:184 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | DesenvolvimentoEspera.tsx:185 | disabled={salvando} | DesenvolvimentoEspera.tsx:196 |
| campo | input "Buscar outra compra por número da OC, do pedido ou material…" | DesenvolvimentoEspera.tsx:193 | sempre | DesenvolvimentoEspera.tsx:193 |
| botão ou clique | Botao: Buscar [onClick={() => setBuscaAplicada(busca)}] | DesenvolvimentoEspera.tsx:195 | sempre | DesenvolvimentoEspera.tsx:195 |
| botão ou clique | Botao: Voltar às compras da OP [onClick={() => { setBusca(''); setBuscaAplicada(''); }}] | DesenvolvimentoEspera.tsx:196 | buscaAplicada | DesenvolvimentoEspera.tsx:196 |
| aviso ou selo | Não foi possível ler as compras ( ). | DesenvolvimentoEspera.tsx:199 | estado.erro | DesenvolvimentoEspera.tsx:199 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | DesenvolvimentoEspera.tsx:204 | NÃO (estado.carregando) E NÃO (!estado.lista.length && !estado.erro) | DesenvolvimentoEspera.tsx:204 |
| campo | input | DesenvolvimentoEspera.tsx:211 | NÃO (estado.carregando) E NÃO (!estado.lista.length && !estado.erro) | DesenvolvimentoEspera.tsx:211 |
| aviso ou selo | Chegou (OC recebida) `Chegou (entrega de ${c.pelaEntrega})` `Chegou ${qtd(c.quantidade)}` | DesenvolvimentoEspera.tsx:213 | NÃO (estado.carregando) E NÃO (!estado.lista.length && !estado.erro) E c.chegou | DesenvolvimentoEspera.tsx:204 |
| campo | ParticipantesPicker {avisar} | DesenvolvimentoEspera.tsx:224 | sempre | DesenvolvimentoEspera.tsx:224 |
| aviso ou selo | <Faixa tom="erro"> | DesenvolvimentoEspera.tsx:225 | erro | DesenvolvimentoEspera.tsx:185 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | DesenvolvimentoEspera.tsx:228 | disabled={salvando} | DesenvolvimentoEspera.tsx:185 |
| botão ou clique | Botao: Gravando… `Esperar ${links.length \|\| ''} ${links.length === 1 ? 'item' : 'itens'}` [onClick={salvar}] | DesenvolvimentoEspera.tsx:229 | disabled={salvando \|\| !links.length} | DesenvolvimentoEspera.tsx:184 |


## Diferenças apontadas pelas travas

- `.delete(` de 146 para 149: são três retiradas de listas na memória do navegador, em `marcarBlocoGravado` (`JanelaFecharFora.ts`). Nenhuma é do banco.
- `podeDescartarJanela(`, `podeSairDoDetalhe(` e `temAlteracao(`: perguntas a mais antes de perder o que foi digitado (o X da Nova demanda, o "Abrir em janela" e o Salvar da pergunta).
