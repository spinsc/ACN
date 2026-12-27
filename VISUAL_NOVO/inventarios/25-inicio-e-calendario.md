# Inventário

Feito sobre `origin/main` 1f7d7b8f. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/InicioTab.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'fullscreenchange' | InicioTab.tsx:58 | sempre |  |
| mensagem | 'Não foi possível abrir em tela cheia neste navegador.' | InicioTab.tsx:65 | sempre |  |
| botão ou clique | div: nenhum de [onKeyDown={e => { if (e.key === 'ArrowLeft') { e.preventDefault(); ir… onTouchStart={e => { t… | InicioTab.tsx:73 | sempre |  |
| botão ou clique | button: {`${s.titulo}: abrir`} [onClick={() => aoAbrir(s)}] | InicioTab.tsx:90 | abre |  |
| botão ou clique | button: "Slide anterior" [onClick={() => ir(i - 1)}] | InicioTab.tsx:96 | n > 1 |  |
| botão ou clique | button: "Próximo slide" [onClick={() => ir(i + 1)}] | InicioTab.tsx:97 | n > 1 |  |
| botão ou clique | button: {cheia ? 'Sair da tela cheia' : 'Abrir em tela cheia (para a TV)'} [onClick={alternarTelaCheia}] | InicioTab.tsx:98 | podeTelaCheia |  |
| botão ou clique | button: {`Ir para o slide ${k + 1}: ${s.titulo}`} [onClick={() => ir(k)}] | InicioTab.tsx:102 | n > 1 |  |
| botão ou clique | button: de [onClick={() => setPausaManual(p => !p)}] | InicioTab.tsx:104 | n > 1 |  |
| aviso ou selo | <Selo familia="marca" ponto={false}> | InicioTab.tsx:112 | atual.area |  |
| aviso ou selo | no ar até | InicioTab.tsx:114 | atual.exibir_ate |  |
| botão ou clique | Botao: Gerenciar slides [onClick={aoGerenciar}] | InicioTab.tsx:115 | podePostar |  |
| atualização periódica | setInterval(() => setAgora(new Date()), 60000) | InicioTab.tsx:124 | sempre |  |
| atualização periódica | setInterval(() => { carregarSlides(); carregarOutros(); carregarClima(); }, 30 * 60 * 1000) | InicioTab.tsx:165 | sempre |  |
| mensagem | 'Você não tem acesso a essa tela. Peça a liberação a um Admin.' | InicioTab.tsx:176 | se s.link_tipo === 'aba' E se podeAbrir && !podeAbrir(s.link_destino) |  |
| chega de fora | window.__acnDeepLink = { contexto: 'crm_liberacao', contextoId: '' } | InicioTab.tsx:198 | vendas && (vendas.erro \|\| vendas.resumo.vendas) |  |
| botão ou clique | Botao: Dashboard geral [onClick={() => irPara('dashboard')}] | InicioTab.tsx:217 | ok('dashboard') |  |
| aviso ou selo | Não foi possível ler o carrossel: | InicioTab.tsx:223 | slides.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregarSlides}] | InicioTab.tsx:223 | slides.erro |  |
| botão ou clique | Botao: Postar um slide [onClick={() => setGerenciando(true)}] | InicioTab.tsx:233 | NÃO (noAr.length > 0) E !slides.carregando && !slides.erro && podePostar |  |
| botão ou clique | button: nada pendente [onClick={() => l.vai?.()}] | InicioTab.tsx:243 | sempre |  |
| aviso ou selo | Não foi possível ler as datas da empresa: Os feriados continuam valendo. | InicioTab.tsx:256 | datas.erro |  |
| botão ou clique | button: [onClick={a.vai}] | InicioTab.tsx:271 | sempre |  |
| aviso ou selo | A previsão do tempo está indisponível agora. | InicioTab.tsx:282 | !clima.carregando && !c |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarClima(true)}] | InicioTab.tsx:282 | !clima.carregando && !c |  |
| aviso ou selo | <Selo familia="marca" ponto={false}> | InicioTab.tsx:299 | aniv.lista.length > 0 |  |
| aviso ou selo | Não foi possível ler os aniversariantes: | InicioTab.tsx:301 | aniv.erro |  |
| aviso ou selo | hoje | InicioTab.tsx:308 | a.em_dias === 0 |  |
| aviso ou selo | <Faixa tom="atencao"> | InicioTab.tsx:313 | podePostar && !aniv.erro && avisoDaCoberturaDosAniversarios(cobertura) |  |

## src/InicioGerenciar.tsx (58)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | erro | InicioGerenciar.tsx:62 | se erro |  |
| mensagem | erro | InicioGerenciar.tsx:78 | se erro |  |
| mensagem | r.erro | InicioGerenciar.tsx:82 | se r.erro |  |
| mensagem | editando ? 'Slide atualizado.' : comoRascunho ? 'Slide guardado como rascunho.' : 'Slide publicado.' | InicioGerenciar.tsx:83 | sempre |  |
| mensagem | r.erro | InicioGerenciar.tsx:92 | se r.erro |  |
| mensagem | r.erro | InicioGerenciar.tsx:100 | se r.erro |  |
| mensagem | s.rascunho ? 'Slide de volta ao ar (se a data permitir).' : 'Slide tirado do ar. Ele fica na lista como rascu… | InicioGerenciar.tsx:101 | sempre |  |
| pergunta | `Apagar o slide «${s.titulo}»?\n\nA imagem também sai do sistema e não dá para desfazer. Se só quer tirar do … | InicioGerenciar.tsx:106 | sempre |  |
| mensagem | r.erro | InicioGerenciar.tsx:110 | se r.erro |  |
| mensagem | 'Slide apagado.' | InicioGerenciar.tsx:111 | sempre |  |
| botão ou clique | Botao: Novo slide [onClick={limparForm}] | InicioGerenciar.tsx:121 | sempre |  |
| aba ou filtro | Chips {[ { id: 'todos', rotulo: 'Todos', contagem: lista.length }, { id: 'no_ar', rotulo: 'No ar', contagem: … | InicioGerenciar.tsx:123 | sempre |  |
| aviso ou selo | Não foi possível ler os slides: | InicioGerenciar.tsx:128 | dados.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={recarregar}] | InicioGerenciar.tsx:128 | dados.erro |  |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[sit]}> | InicioGerenciar.tsx:140 | sempre |  |
| botão ou clique | Botao: {`Subir «${s.titulo}»`} [onClick={() => mover(s, -1)}] | InicioGerenciar.tsx:142 | disabled={ocupado \|\| lista[0]?.id === s.id} |  |
| botão ou clique | Botao: {`Descer «${s.titulo}»`} [onClick={() => mover(s, 1)}] | InicioGerenciar.tsx:143 | disabled={ocupado \|\| lista[lista.length - 1]?.id === s.id} |  |
| botão ou clique | Botao: {s.rascunho ? `Pôr «${s.titulo}» no ar` : `Tirar «${s.titulo}» do ar`} [onClick={() => alternarNoAr(s)… | InicioGerenciar.tsx:144 | disabled={ocupado} |  |
| botão ou clique | Botao: {`Editar «${s.titulo}»`} [onClick={() => abrirEdicao(s)}] | InicioGerenciar.tsx:145 | disabled={ocupado} |  |
| botão ou clique | Botao: {`Apagar «${s.titulo}»`} [onClick={() => apagar(s)}] | InicioGerenciar.tsx:146 | disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar edição [onClick={limparForm}] | InicioGerenciar.tsx:157 | editando |  |
| arrastar | div: Solte a imagem aqui ou clique para escolher JPG, PNG ou WEBP · ideal , com uma margem nas laterais (as s… | InicioGerenciar.tsx:160 | sempre |  |
| pergunta | e.dataTransfer?.files?.[0] | InicioGerenciar.tsx:163 | sempre |  |
| campo | input "Arquivo da imagem" | InicioGerenciar.tsx:168 | sempre |  |
| pergunta | e.target.files?.[0] | InicioGerenciar.tsx:168 | sempre |  |
| aviso ou selo | A imagem não está na proporção do carrossel (8:3, ideal ): as bordas serão cortadas. Confira a prévia acima. | InicioGerenciar.tsx:170 | proporcaoFora |  |
| campo | input "Ex.: Aniversariantes de dezembro" | InicioGerenciar.tsx:174 | sempre |  |
| campo | input "Legenda do slide" | InicioGerenciar.tsx:176 | sempre |  |
| campo | input "No ar a partir de" | InicioGerenciar.tsx:179 | sempre |  |
| campo | input "Último dia no ar" | InicioGerenciar.tsx:181 | sempre |  |
| campo | select "O que o slide abre" | InicioGerenciar.tsx:185 | sempre |  |
| campo | input "Ex.: RH" | InicioGerenciar.tsx:189 | sempre |  |
| campo | select "Tela que o slide abre" | InicioGerenciar.tsx:192 | f.link_tipo === 'aba' |  |
| campo | input "https://www.exemplo.com.br" | InicioGerenciar.tsx:196 | f.link_tipo === 'url' |  |
| botão ou clique | Botao: Salvando… Salvar alterações [onClick={() => salvar(!!editando.rascunho)}] | InicioGerenciar.tsx:202 | editando E disabled={ocupado} |  |
| botão ou clique | Botao: Enviando… Publicar slide [onClick={() => salvar(false)}] | InicioGerenciar.tsx:204 | NÃO (editando) E disabled={ocupado} |  |
| botão ou clique | Botao: Salvar como rascunho [onClick={() => salvar(true)}] | InicioGerenciar.tsx:205 | NÃO (editando) E disabled={ocupado} |  |
| mensagem | erro | InicioGerenciar.tsx:229 | se erro |  |
| mensagem | r.erro | InicioGerenciar.tsx:233 | se r.erro |  |
| mensagem | f.id ? 'Data atualizada.' : 'Data gravada.' | InicioGerenciar.tsx:234 | sempre |  |
| pergunta | `Apagar «${d.titulo}» (${diaBR(d.data)})?` | InicioGerenciar.tsx:238 | sempre |  |
| mensagem | r.erro | InicioGerenciar.tsx:242 | se r.erro |  |
| mensagem | 'Data apagada.' | InicioGerenciar.tsx:243 | sempre |  |
| aviso ou selo | Não foi possível ler as datas: | InicioGerenciar.tsx:252 | dados.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={recarregar}] | InicioGerenciar.tsx:252 | dados.erro |  |
| botão ou clique | Botao: {`Editar «${d.titulo}»`} [onClick={() => setF({ id: d.id, titulo: d.titulo \\|\\| '', data: Str…] | InicioGerenciar.tsx:259 | disabled={ocupado} |  |
| botão ou clique | Botao: {`Apagar «${d.titulo}»`} [onClick={() => apagar(d)}] | InicioGerenciar.tsx:260 | disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar edição [onClick={() => setF({ titulo: '', data: '', hora: '', local: '' })}] | InicioGerenciar.tsx:268 | f.id |  |
| campo | input "Ex.: Reunião geral de resultados" | InicioGerenciar.tsx:272 | sempre |  |
| campo | input "Dia" | InicioGerenciar.tsx:274 | sempre |  |
| campo | input "Hora" | InicioGerenciar.tsx:275 | sempre |  |
| campo | input "Ex.: sala de treinamento" | InicioGerenciar.tsx:278 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar alterações Gravar data [onClick={salvar}] | InicioGerenciar.tsx:281 | disabled={ocupado} |  |
| chega de fora | 'keydown' | InicioGerenciar.tsx:293 | sempre |  |
| janela | "modal-overlay" | InicioGerenciar.tsx:297 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | InicioGerenciar.tsx:301 | sempre |  |
| aba ou filtro | Abas {[{ id: 'slides', rotulo: 'Slides do carrossel', icone: mdiImageOutline }, { id: 'datas', rotulo: 'Datas… | InicioGerenciar.tsx:304 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={aoFechar}] | InicioGerenciar.tsx:307 | sempre |  |

## src/CalendarioTab.tsx (40)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe uma data válida para o compromisso.' | CalendarioTab.tsx:142 | se !/^\d{4}-\d{2}-\d{2}$/.test(diaGravar) \|\| isNaN(dataEscolhida.getTime()) |  |
| mensagem | envio.erro | CalendarioTab.tsx:149 | se envio.erro |  |
| mensagem | 'Não foi possível salvar o compromisso: ' + error.message | CalendarioTab.tsx:169 | se error |  |
| mensagem | 'O compromisso foi salvo, mas não foi possível avisar: ' + falhas.join('; ') | CalendarioTab.tsx:176 | se falhas.length |  |
| pergunta | 'Marcar este compromisso como concluído?' | CalendarioTab.tsx:197 | sempre |  |
| mensagem | 'Não foi possível concluir o compromisso: ' + error.message | CalendarioTab.tsx:201 | se error |  |
| pergunta | 'Excluir este compromisso?' | CalendarioTab.tsx:206 | sempre |  |
| mensagem | 'Não foi possível excluir o compromisso: ' + error.message | CalendarioTab.tsx:208 | se error |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | CalendarioTab.tsx:218 | sempre |  |
| aviso ou selo | {ev.situacao.rotulo} | CalendarioTab.tsx:244 | ev.situacao |  |
| botão ou clique | Botao: Abrir [onClick={() => { if (ev.tipo === 'ponto_dia') (window).__acnDeepLin…] | CalendarioTab.tsx:248 | ev.tipo !== 'compromisso' && ABA_POR_FONTE[ev.tipo] |  |
| chega de fora | (window).__acnDeepLink = { rhAba: 'ponto', pontoVisao: 'tratar' } | CalendarioTab.tsx:249 | ev.tipo !== 'compromisso' && ABA_POR_FONTE[ev.tipo] E se ev.tipo === 'ponto_dia' |  |
| botão ou clique | Botao: ✎ [onClick={() => iniciarEdicao(ev)}] | CalendarioTab.tsx:259 | ev.tipo === 'compromisso' && (ehDonoDoItem(ev.raw, currentUser) \|\| ehAdminOuGerente(currentUser)) |  |
| botão ou clique | Botao: ✓ [onClick={() => concluir(ev.id)}] | CalendarioTab.tsx:261 | ev.tipo === 'compromisso' && (ehDonoDoItem(ev.raw, currentUser) \|\| ehAdminOuGerente(currentUser)) E !ev.raw.concluido |  |
| botão ou clique | Botao: ✕ [onClick={() => excluir(ev.id)}] | CalendarioTab.tsx:263 | ev.tipo === 'compromisso' && (ehDonoDoItem(ev.raw, currentUser) \|\| ehAdminOuGerente(currentUser)) |  |
| campo | input "Título *" | CalendarioTab.tsx:274 | criando |  |
| campo | MencaoTextarea "Descrição (opcional) — @Nome para mencionar alguém" | CalendarioTab.tsx:275 | criando |  |
| campo | CampoDeAnexos | CalendarioTab.tsx:276 | criando E desativado={salvando} |  |
| campo | ParticipantesPicker {participantes} | CalendarioTab.tsx:277 | criando |  |
| campo | input "Data do compromisso" | CalendarioTab.tsx:281 | criando E editandoId |  |
| campo | select {setor} | CalendarioTab.tsx:285 | criando |  |
| campo | input {hora} | CalendarioTab.tsx:288 | criando |  |
| botão ou clique | Botao: Cancelar [onClick={() => { limparForm(); setCriando(false); }}] | CalendarioTab.tsx:291 | criando E disabled={salvando} |  |
| botão ou clique | Botao: Enviando arquivos... Salvando... ✅ Salvar [onClick={salvar}] | CalendarioTab.tsx:292 | criando E disabled={salvando \|\| !titulo.trim() \|\| !hora} |  |
| botão ou clique | Botao: + Novo compromisso [onClick={() => setCriando(true)}] | CalendarioTab.tsx:298 | NÃO (criando) |  |
| link e endereço | useFiltroNoEndereco({ tela: 'calendario', chave: 'setor', padrao: 'todos', validar: v => SETORES.some(s => s.… | CalendarioTab.tsx:314 | sempre |  |
| botão ou clique | Botao: Todos os usuários Meus compromissos [onClick={() => setVerTodos(v => !v)}] | CalendarioTab.tsx:399 | isGerente |  |
| aba ou filtro | Chips {[{ id: 'mes', rotulo: 'Mês' }, { id: 'semana', rotulo: 'Semana' }]} | CalendarioTab.tsx:404 | sempre |  |
| aviso ou selo | Não foi possível ler as datas do calendário ( ). O calendário abaixo está incompleto. | CalendarioTab.tsx:411 | falha |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CalendarioTab.tsx:411 | falha |  |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos' }, ...SETORES.map(s => ({ id: s.id, rotulo: s.label, marca: <i classNa… | CalendarioTab.tsx:417 | sempre |  |
| botão ou clique | Botao: ‹ [onClick={irAnterior}] | CalendarioTab.tsx:423 | sempre |  |
| botão ou clique | Botao: Hoje [onClick={irHoje}] | CalendarioTab.tsx:424 | sempre |  |
| botão ou clique | Botao: › [onClick={irProximo}] | CalendarioTab.tsx:425 | sempre |  |
| botão ou clique | Botao: + Novo Compromisso [onClick={() => setDiaAberto({ data: new Date() })}] | CalendarioTab.tsx:428 | sempre |  |
| janela ou peça | ModalDia: [onClose={() => setDiaAberto(null)}] | CalendarioTab.tsx:442 | diaAberto |  |
| botão ou clique | div: `${ev.hora} ` ` · ${ev.criador}` + mais [onClick={() => onDiaClick(d)}] | CalendarioTab.tsx:476 | sempre |  |
| botão ou clique | div: ` · ${ev.criador}` [onClick={() => onSlotClick(d, '09:00')}] | CalendarioTab.tsx:526 | sempre |  |
| botão ou clique | div: [onClick={() => onSlotClick(d, `${pad2(h)}:00`)}] | CalendarioTab.tsx:549 | sempre |  |
| botão ou clique | div: ` · ${ev.criador}` [onClick={(e) => { e.stopPropagation(); onSlotClick(d, ev.hora); }}] | CalendarioTab.tsx:555 | sempre |  |

