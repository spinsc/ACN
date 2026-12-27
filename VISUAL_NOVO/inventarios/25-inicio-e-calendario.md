# Inventário: etapa 25, Início e Calendário

**Só destas telas:** `InicioTab`, `InicioGerenciar`, `InicioDados`, `InicioClima`, `inicio.css` e `CalendarioTab`.
**Novos:** `CalendarioRegras` (a conta da semana, com teste) e `visual-novo-calendario.css`.
**Compartilhados que ela mexe:** `InicioModelo` (só tipos) e `JanelaFecharFora` (a função `avisarAlteracao`, nova; nada do que existia mudou).
**Telas:** `#/inicio` e `#/calendario` (com `?setor=`).
**Permissões, iguais:** Gerenciar slides e o aviso das datas de nascimento só para o Admin e quem tem a marca; as linhas de Compras e do PCP só para quem cuida deles; "Meus compromissos / Todos os usuários" só Admin e gerentes; editar, concluir e excluir só o dono do compromisso, Admin e gerentes.

Testes de antes: filtro de setor 51, clicar fora 36, aviso do PCP 9, Comercial 40, locação 69 e endereços do Calendário 53; o dos anexos da agenda parava no SAC. Depois: os mesmos, todos certos, e o dos anexos inteiro (36).

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| cartão "Para você hoje", embaixo do carrossel | "O que resolver primeiro", no alto; o pendente na frente, o resto apagado; a contagem que falhou, em vermelho |
| ícones ✎ ✓ ✕ no compromisso, setas ‹ › | Editar, Concluir e Excluir por extenso; as setas com nome |
| painel do dia por cima, na direita | ao lado da grade; por cima só abaixo de 1100 px |
| SAC em vermelho | em roxo; o vermelho é só do que venceu, do que vence hoje e do certificado |
| evento concluído riscado e transparente | riscado, com o certo, e o selo Concluído no dia |
| no celular, o começo do texto de cada evento | a cor de cada evento e o desenho de alerta; o texto está no dia |
| cinco ícones em cada slide | as setas e Editar, Tirar do ar e Apagar por extenso |

**Acrescentado:** o dia e a célula da semana se abrem pelo teclado; na semana, o que é antes das 6h ou das 21h em diante aparece em cima, com a hora (antes não aparecia), e os do mesmo horário ficam lado a lado (antes um cobria o outro); dia aberto fora do período diz isso, em vez de "Nenhum evento"; trocar de dia, de slide, de aba ou fechar com algo digitado pergunta.

**Travas:** consultas, gravações e permissões são as mesmas; `podeAbrir(` conta duas a mais porque o Início o chamava pelo apelido `ok(`, com o mesmo teste (atalhos e botão do Dashboard); `podeSairDoDetalhe` e `podeDescartarJanela` são as perguntas novas antes de perder o digitado, não permissões; `mudanca as …` saiu do `editarSlide` por já ter o tipo.

Feito sobre `origin/main` 1f7d7b8f. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/InicioTab.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'fullscreenchange' | InicioTab.tsx:58 | sempre | InicioTab.tsx:62 |
| mensagem | 'Não foi possível abrir em tela cheia neste navegador.' | InicioTab.tsx:65 | sempre | InicioTab.tsx:69 |
| botão ou clique | div: nenhum de [onKeyDown={e => { if (e.key === 'ArrowLeft') { e.preventDefault(); ir… onTouchStart={e => { t… | InicioTab.tsx:73 | sempre | InicioTab.tsx:77 |
| botão ou clique | button: {`${s.titulo}: abrir`} [onClick={() => aoAbrir(s)}] | InicioTab.tsx:90 | abre | InicioTab.tsx:94 |
| botão ou clique | button: "Slide anterior" [onClick={() => ir(i - 1)}] | InicioTab.tsx:96 | n > 1 | InicioTab.tsx:100 |
| botão ou clique | button: "Próximo slide" [onClick={() => ir(i + 1)}] | InicioTab.tsx:97 | n > 1 | InicioTab.tsx:101 |
| botão ou clique | button: {cheia ? 'Sair da tela cheia' : 'Abrir em tela cheia (para a TV)'} [onClick={alternarTelaCheia}] | InicioTab.tsx:98 | podeTelaCheia | InicioTab.tsx:102 |
| botão ou clique | button: {`Ir para o slide ${k + 1}: ${s.titulo}`} [onClick={() => ir(k)}] | InicioTab.tsx:102 | n > 1 | InicioTab.tsx:106 |
| botão ou clique | button: de [onClick={() => setPausaManual(p => !p)}] | InicioTab.tsx:104 | n > 1 | InicioTab.tsx:108 |
| aviso ou selo | <Selo familia="marca" ponto={false}> | InicioTab.tsx:112 | atual.area | InicioTab.tsx:116 |
| aviso ou selo | no ar até | InicioTab.tsx:114 | atual.exibir_ate | InicioTab.tsx:118 |
| botão ou clique | Botao: Gerenciar slides [onClick={aoGerenciar}] | InicioTab.tsx:115 | podePostar | InicioTab.tsx:119 |
| atualização periódica | setInterval(() => setAgora(new Date()), 60000) | InicioTab.tsx:124 | sempre | InicioTab.tsx:134 |
| atualização periódica | setInterval(() => { carregarSlides(); carregarOutros(); carregarClima(); }, 30 * 60 * 1000) | InicioTab.tsx:165 | sempre | InicioTab.tsx:175 |
| mensagem | 'Você não tem acesso a essa tela. Peça a liberação a um Admin.' | InicioTab.tsx:176 | se s.link_tipo === 'aba' E se podeAbrir && !podeAbrir(s.link_destino) | InicioTab.tsx:187 |
| chega de fora | window.__acnDeepLink = { contexto: 'crm_liberacao', contextoId: '' } | InicioTab.tsx:198 | vendas && (vendas.erro \|\| vendas.resumo.vendas) | InicioTab.tsx:209 |
| botão ou clique | Botao: Dashboard geral [onClick={() => irPara('dashboard')}] | InicioTab.tsx:217 | ok('dashboard') | InicioTab.tsx:228 |
| aviso ou selo | Não foi possível ler o carrossel: | InicioTab.tsx:223 | slides.erro | InicioTab.tsx:245 |
| botão ou clique | Botao: Tentar de novo [onClick={carregarSlides}] | InicioTab.tsx:223 | slides.erro | InicioTab.tsx:245 |
| botão ou clique | Botao: Postar um slide [onClick={() => setGerenciando(true)}] | InicioTab.tsx:233 | NÃO (noAr.length > 0) E !slides.carregando && !slides.erro && podePostar | InicioTab.tsx:247 |
| botão ou clique | button: nada pendente [onClick={() => l.vai?.()}] | InicioTab.tsx:243 | sempre | InicioTab.tsx:238 |
| aviso ou selo | Não foi possível ler as datas da empresa: Os feriados continuam valendo. | InicioTab.tsx:256 | datas.erro | InicioTab.tsx:263 |
| botão ou clique | button: [onClick={a.vai}] | InicioTab.tsx:271 | sempre | InicioTab.tsx:276 |
| aviso ou selo | A previsão do tempo está indisponível agora. | InicioTab.tsx:282 | !clima.carregando && !c | InicioTab.tsx:285 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarClima(true)}] | InicioTab.tsx:282 | !clima.carregando && !c | InicioTab.tsx:285 |
| aviso ou selo | <Selo familia="marca" ponto={false}> | InicioTab.tsx:299 | aniv.lista.length > 0 | InicioTab.tsx:300 |
| aviso ou selo | Não foi possível ler os aniversariantes: | InicioTab.tsx:301 | aniv.erro | InicioTab.tsx:301 |
| aviso ou selo | hoje | InicioTab.tsx:308 | a.em_dias === 0 | InicioTab.tsx:308 |
| aviso ou selo | <Faixa tom="atencao"> | InicioTab.tsx:313 | podePostar && !aniv.erro && avisoDaCoberturaDosAniversarios(cobertura) | InicioTab.tsx:313 |

## src/InicioGerenciar.tsx (58)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | erro | InicioGerenciar.tsx:62 | se erro | InicioGerenciar.tsx:70 |
| mensagem | erro | InicioGerenciar.tsx:78 | se erro | InicioGerenciar.tsx:86 |
| mensagem | r.erro | InicioGerenciar.tsx:82 | se r.erro | InicioGerenciar.tsx:91 |
| mensagem | editando ? 'Slide atualizado.' : comoRascunho ? 'Slide guardado como rascunho.' : 'Slide publicado.' | InicioGerenciar.tsx:83 | sempre | InicioGerenciar.tsx:91 |
| mensagem | r.erro | InicioGerenciar.tsx:92 | se r.erro | InicioGerenciar.tsx:100 |
| mensagem | r.erro | InicioGerenciar.tsx:100 | se r.erro | InicioGerenciar.tsx:109 |
| mensagem | s.rascunho ? 'Slide de volta ao ar (se a data permitir).' : 'Slide tirado do ar. Ele fica na lista como rascu… | InicioGerenciar.tsx:101 | sempre | InicioGerenciar.tsx:109 |
| pergunta | `Apagar o slide «${s.titulo}»?\n\nA imagem também sai do sistema e não dá para desfazer. Se só quer tirar do … | InicioGerenciar.tsx:106 | sempre | InicioGerenciar.tsx:114 |
| mensagem | r.erro | InicioGerenciar.tsx:110 | se r.erro | InicioGerenciar.tsx:119 |
| mensagem | 'Slide apagado.' | InicioGerenciar.tsx:111 | sempre | InicioGerenciar.tsx:119 |
| botão ou clique | Botao: Novo slide [onClick={limparForm}] | InicioGerenciar.tsx:121 | sempre | InicioGerenciar.tsx:120 |
| aba ou filtro | Chips {[ { id: 'todos', rotulo: 'Todos', contagem: lista.length }, { id: 'no_ar', rotulo: 'No ar', contagem: … | InicioGerenciar.tsx:123 | sempre | InicioGerenciar.tsx:134 |
| aviso ou selo | Não foi possível ler os slides: | InicioGerenciar.tsx:128 | dados.erro | InicioGerenciar.tsx:139 |
| botão ou clique | Botao: Tentar de novo [onClick={recarregar}] | InicioGerenciar.tsx:128 | dados.erro | InicioGerenciar.tsx:139 |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[sit]}> | InicioGerenciar.tsx:140 | sempre | InicioGerenciar.tsx:153 |
| botão ou clique | Botao: {`Subir «${s.titulo}»`} [onClick={() => mover(s, -1)}] | InicioGerenciar.tsx:142 | disabled={ocupado \|\| lista[0]?.id === s.id} | InicioGerenciar.tsx:153 |
| botão ou clique | Botao: {`Descer «${s.titulo}»`} [onClick={() => mover(s, 1)}] | InicioGerenciar.tsx:143 | disabled={ocupado \|\| lista[lista.length - 1]?.id === s.id} | InicioGerenciar.tsx:154 |
| botão ou clique | Botao: {s.rascunho ? `Pôr «${s.titulo}» no ar` : `Tirar «${s.titulo}» do ar`} [onClick={() => alternarNoAr(s)… | InicioGerenciar.tsx:144 | disabled={ocupado} | InicioGerenciar.tsx:156 |
| botão ou clique | Botao: {`Editar «${s.titulo}»`} [onClick={() => abrirEdicao(s)}] | InicioGerenciar.tsx:145 | disabled={ocupado} | InicioGerenciar.tsx:155 |
| botão ou clique | Botao: {`Apagar «${s.titulo}»`} [onClick={() => apagar(s)}] | InicioGerenciar.tsx:146 | disabled={ocupado} | InicioGerenciar.tsx:157 |
| botão ou clique | Botao: Cancelar edição [onClick={limparForm}] | InicioGerenciar.tsx:157 | editando | InicioGerenciar.tsx:168 |
| arrastar | div: Solte a imagem aqui ou clique para escolher JPG, PNG ou WEBP · ideal , com uma margem nas laterais (as s… | InicioGerenciar.tsx:160 | sempre | InicioGerenciar.tsx:171 |
| pergunta | e.dataTransfer?.files?.[0] | InicioGerenciar.tsx:163 | sempre | InicioGerenciar.tsx:176 |
| campo | input "Arquivo da imagem" | InicioGerenciar.tsx:168 | sempre | InicioGerenciar.tsx:179 |
| pergunta | e.target.files?.[0] | InicioGerenciar.tsx:168 | sempre | InicioGerenciar.tsx:179 |
| aviso ou selo | A imagem não está na proporção do carrossel (8:3, ideal ): as bordas serão cortadas. Confira a prévia acima. | InicioGerenciar.tsx:170 | proporcaoFora | InicioGerenciar.tsx:181 |
| campo | input "Ex.: Aniversariantes de dezembro" | InicioGerenciar.tsx:174 | sempre | InicioGerenciar.tsx:185 |
| campo | input "Legenda do slide" | InicioGerenciar.tsx:176 | sempre | InicioGerenciar.tsx:187 |
| campo | input "No ar a partir de" | InicioGerenciar.tsx:179 | sempre | InicioGerenciar.tsx:190 |
| campo | input "Último dia no ar" | InicioGerenciar.tsx:181 | sempre | InicioGerenciar.tsx:192 |
| campo | select "O que o slide abre" | InicioGerenciar.tsx:185 | sempre | InicioGerenciar.tsx:192 |
| campo | input "Ex.: RH" | InicioGerenciar.tsx:189 | sempre | InicioGerenciar.tsx:200 |
| campo | select "Tela que o slide abre" | InicioGerenciar.tsx:192 | f.link_tipo === 'aba' | InicioGerenciar.tsx:203 |
| campo | input "https://www.exemplo.com.br" | InicioGerenciar.tsx:196 | f.link_tipo === 'url' | InicioGerenciar.tsx:203 |
| botão ou clique | Botao: Salvando… Salvar alterações [onClick={() => salvar(!!editando.rascunho)}] | InicioGerenciar.tsx:202 | editando E disabled={ocupado} | InicioGerenciar.tsx:213 |
| botão ou clique | Botao: Enviando… Publicar slide [onClick={() => salvar(false)}] | InicioGerenciar.tsx:204 | NÃO (editando) E disabled={ocupado} | InicioGerenciar.tsx:215 |
| botão ou clique | Botao: Salvar como rascunho [onClick={() => salvar(true)}] | InicioGerenciar.tsx:205 | NÃO (editando) E disabled={ocupado} | InicioGerenciar.tsx:216 |
| mensagem | erro | InicioGerenciar.tsx:229 | se erro | InicioGerenciar.tsx:244 |
| mensagem | r.erro | InicioGerenciar.tsx:233 | se r.erro | InicioGerenciar.tsx:249 |
| mensagem | f.id ? 'Data atualizada.' : 'Data gravada.' | InicioGerenciar.tsx:234 | sempre | InicioGerenciar.tsx:249 |
| pergunta | `Apagar «${d.titulo}» (${diaBR(d.data)})?` | InicioGerenciar.tsx:238 | sempre | InicioGerenciar.tsx:253 |
| mensagem | r.erro | InicioGerenciar.tsx:242 | se r.erro | InicioGerenciar.tsx:258 |
| mensagem | 'Data apagada.' | InicioGerenciar.tsx:243 | sempre | InicioGerenciar.tsx:258 |
| aviso ou selo | Não foi possível ler as datas: | InicioGerenciar.tsx:252 | dados.erro | InicioGerenciar.tsx:260 |
| botão ou clique | Botao: Tentar de novo [onClick={recarregar}] | InicioGerenciar.tsx:252 | dados.erro | InicioGerenciar.tsx:260 |
| botão ou clique | Botao: {`Editar «${d.titulo}»`} [onClick={() => setF({ id: d.id, titulo: d.titulo \\|\\| '', data: Str…] | InicioGerenciar.tsx:259 | disabled={ocupado} | InicioGerenciar.tsx:275 |
| botão ou clique | Botao: {`Apagar «${d.titulo}»`} [onClick={() => apagar(d)}] | InicioGerenciar.tsx:260 | disabled={ocupado} | InicioGerenciar.tsx:276 |
| botão ou clique | Botao: Cancelar edição [onClick={() => setF({ titulo: '', data: '', hora: '', local: '' })}] | InicioGerenciar.tsx:268 | f.id | InicioGerenciar.tsx:234 |
| campo | input "Ex.: Reunião geral de resultados" | InicioGerenciar.tsx:272 | sempre | InicioGerenciar.tsx:288 |
| campo | input "Dia" | InicioGerenciar.tsx:274 | sempre | InicioGerenciar.tsx:290 |
| campo | input "Hora" | InicioGerenciar.tsx:275 | sempre | InicioGerenciar.tsx:291 |
| campo | input "Ex.: sala de treinamento" | InicioGerenciar.tsx:278 | sempre | InicioGerenciar.tsx:294 |
| botão ou clique | Botao: Salvando… Salvar alterações Gravar data [onClick={salvar}] | InicioGerenciar.tsx:281 | disabled={ocupado} | InicioGerenciar.tsx:297 |
| chega de fora | 'keydown' | InicioGerenciar.tsx:293 | sempre | InicioGerenciar.tsx:312 |
| janela | "modal-overlay" | InicioGerenciar.tsx:297 | sempre | InicioGerenciar.tsx:311 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | InicioGerenciar.tsx:301 | sempre | InicioGerenciar.tsx:308 |
| aba ou filtro | Abas {[{ id: 'slides', rotulo: 'Slides do carrossel', icone: mdiImageOutline }, { id: 'datas', rotulo: 'Datas… | InicioGerenciar.tsx:304 | sempre | InicioGerenciar.tsx:318 |
| botão ou clique | Botao: Fechar [onClick={aoFechar}] | InicioGerenciar.tsx:307 | sempre | InicioGerenciar.tsx:308 |

## src/CalendarioTab.tsx (40)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe uma data válida para o compromisso.' | CalendarioTab.tsx:142 | se !/^\d{4}-\d{2}-\d{2}$/.test(diaGravar) \|\| isNaN(dataEscolhida.getTime()) | CalendarioTab.tsx:160 |
| mensagem | envio.erro | CalendarioTab.tsx:149 | se envio.erro | CalendarioTab.tsx:167 |
| mensagem | 'Não foi possível salvar o compromisso: ' + error.message | CalendarioTab.tsx:169 | se error | CalendarioTab.tsx:187 |
| mensagem | 'O compromisso foi salvo, mas não foi possível avisar: ' + falhas.join('; ') | CalendarioTab.tsx:176 | se falhas.length | CalendarioTab.tsx:194 |
| pergunta | 'Marcar este compromisso como concluído?' | CalendarioTab.tsx:197 | sempre | CalendarioTab.tsx:217 |
| mensagem | 'Não foi possível concluir o compromisso: ' + error.message | CalendarioTab.tsx:201 | se error | CalendarioTab.tsx:221 |
| pergunta | 'Excluir este compromisso?' | CalendarioTab.tsx:206 | sempre | CalendarioTab.tsx:226 |
| mensagem | 'Não foi possível excluir o compromisso: ' + error.message | CalendarioTab.tsx:208 | se error | CalendarioTab.tsx:228 |
| botão ou clique | Botao: ✕ [onClick={onClose}] | CalendarioTab.tsx:218 | sempre | CalendarioTab.tsx:424 |
| aviso ou selo | {ev.situacao.rotulo} | CalendarioTab.tsx:244 | ev.situacao | CalendarioTab.tsx:244 |
| botão ou clique | Botao: Abrir [onClick={() => { if (ev.tipo === 'ponto_dia') (window).__acnDeepLin…] | CalendarioTab.tsx:248 | ev.tipo !== 'compromisso' && ABA_POR_FONTE[ev.tipo] | CalendarioTab.tsx:256 |
| chega de fora | (window).__acnDeepLink = { rhAba: 'ponto', pontoVisao: 'tratar' } | CalendarioTab.tsx:249 | ev.tipo !== 'compromisso' && ABA_POR_FONTE[ev.tipo] E se ev.tipo === 'ponto_dia' | CalendarioTab.tsx:256 |
| botão ou clique | Botao: ✎ [onClick={() => iniciarEdicao(ev)}] | CalendarioTab.tsx:259 | ev.tipo === 'compromisso' && (ehDonoDoItem(ev.raw, currentUser) \|\| ehAdminOuGerente(currentUser)) | CalendarioTab.tsx:267 |
| botão ou clique | Botao: ✓ [onClick={() => concluir(ev.id)}] | CalendarioTab.tsx:261 | ev.tipo === 'compromisso' && (ehDonoDoItem(ev.raw, currentUser) \|\| ehAdminOuGerente(currentUser)) E !ev.raw.concluido | CalendarioTab.tsx:266 |
| botão ou clique | Botao: ✕ [onClick={() => excluir(ev.id)}] | CalendarioTab.tsx:263 | ev.tipo === 'compromisso' && (ehDonoDoItem(ev.raw, currentUser) \|\| ehAdminOuGerente(currentUser)) | CalendarioTab.tsx:268 |
| campo | input "Título *" | CalendarioTab.tsx:274 | criando | CalendarioTab.tsx:279 |
| campo | MencaoTextarea "Descrição (opcional) — @Nome para mencionar alguém" | CalendarioTab.tsx:275 | criando | CalendarioTab.tsx:293 |
| campo | CampoDeAnexos | CalendarioTab.tsx:276 | criando E desativado={salvando} | CalendarioTab.tsx:294 |
| campo | ParticipantesPicker {participantes} | CalendarioTab.tsx:277 | criando | CalendarioTab.tsx:295 |
| campo | input "Data do compromisso" | CalendarioTab.tsx:281 | criando E editandoId | CalendarioTab.tsx:282 |
| campo | select {setor} | CalendarioTab.tsx:285 | criando | CalendarioTab.tsx:288 |
| campo | input {hora} | CalendarioTab.tsx:288 | criando | CalendarioTab.tsx:286 |
| botão ou clique | Botao: Cancelar [onClick={() => { limparForm(); setCriando(false); }}] | CalendarioTab.tsx:291 | criando E disabled={salvando} | CalendarioTab.tsx:300 |
| botão ou clique | Botao: Enviando arquivos... Salvando... ✅ Salvar [onClick={salvar}] | CalendarioTab.tsx:292 | criando E disabled={salvando \|\| !titulo.trim() \|\| !hora} | CalendarioTab.tsx:266 |
| botão ou clique | Botao: + Novo compromisso [onClick={() => setCriando(true)}] | CalendarioTab.tsx:298 | NÃO (criando) | CalendarioTab.tsx:304 |
| link e endereço | useFiltroNoEndereco({ tela: 'calendario', chave: 'setor', padrao: 'todos', validar: v => SETORES.some(s => s.… | CalendarioTab.tsx:314 | sempre | CalendarioTab.tsx:318 |
| botão ou clique | Botao: Todos os usuários Meus compromissos [onClick={() => setVerTodos(v => !v)}] | CalendarioTab.tsx:399 | isGerente | CalendarioTab.tsx:412 |
| aba ou filtro | Chips {[{ id: 'mes', rotulo: 'Mês' }, { id: 'semana', rotulo: 'Semana' }]} | CalendarioTab.tsx:404 | sempre | CalendarioTab.tsx:410 |
| aviso ou selo | Não foi possível ler as datas do calendário ( ). O calendário abaixo está incompleto. | CalendarioTab.tsx:411 | falha | CalendarioTab.tsx:354 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CalendarioTab.tsx:411 | falha | CalendarioTab.tsx:354 |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos' }, ...SETORES.map(s => ({ id: s.id, rotulo: s.label, marca: <i classNa… | CalendarioTab.tsx:417 | sempre | CalendarioTab.tsx:429 |
| botão ou clique | Botao: ‹ [onClick={irAnterior}] | CalendarioTab.tsx:423 | sempre | CalendarioTab.tsx:388 |
| botão ou clique | Botao: Hoje [onClick={irHoje}] | CalendarioTab.tsx:424 | sempre | CalendarioTab.tsx:405 |
| botão ou clique | Botao: › [onClick={irProximo}] | CalendarioTab.tsx:425 | sempre | CalendarioTab.tsx:391 |
| botão ou clique | Botao: + Novo Compromisso [onClick={() => setDiaAberto({ data: new Date() })}] | CalendarioTab.tsx:428 | sempre | CalendarioTab.tsx:412 |
| janela ou peça | ModalDia: [onClose={() => setDiaAberto(null)}] | CalendarioTab.tsx:442 | diaAberto | CalendarioTab.tsx:446 |
| botão ou clique | div: `${ev.hora} ` ` · ${ev.criador}` + mais [onClick={() => onDiaClick(d)}] | CalendarioTab.tsx:476 | sempre | CalendarioTab.tsx:479 |
| botão ou clique | div: ` · ${ev.criador}` [onClick={() => onSlotClick(d, '09:00')}] | CalendarioTab.tsx:526 | sempre | CalendarioTab.tsx:510 |
| botão ou clique | div: [onClick={() => onSlotClick(d, `${pad2(h)}:00`)}] | CalendarioTab.tsx:549 | sempre | CalendarioTab.tsx:521 |
| botão ou clique | div: ` · ${ev.criador}` [onClick={(e) => { e.stopPropagation(); onSlotClick(d, ev.hora); }}] | CalendarioTab.tsx:555 | sempre | CalendarioTab.tsx:466 |

