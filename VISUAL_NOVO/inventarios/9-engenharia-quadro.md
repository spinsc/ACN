# Inventário: etapa 9, fatia 1 (moldura da Engenharia, Quadro e Análise)

**Só desta tela:** `EngenhariaTab.tsx`, `EngenhariaQuadroTela.tsx`, `EngenhariaQuadro.ts`, `EngenhariaQuadroAcoes.ts` e `EngenhariaQuadroDados.ts` (os três últimos não mudaram), `engenhariaquadro.css`, `engenharia.css` (novo).
**Compartilhados que ela edita:** nenhum. A agenda, as demandas gerais, as demandas do setor e o histórico já eram do visual novo (etapas 2 e 2b).
**Dentro dela, nas próximas fatias:** Desenvolvimento, Estruturas e Horas/Tarefas seguem no visual antigo, só com as abas novas em cima.
**Telas em que aparece:** só a Engenharia.

Feito sobre `origin/main` 5874732a.

O que mudou de lugar: a visão **Lista** passou a mostrar o item ao lado, com os passos do arrastar em botões (mesma regra, `passoAte`, e mesma gravação, `soltar`); a lista de antes é a **Tabela** (`?visao=tabela`). Os números do alto viraram filtros em linha. Na Análise, as OS veiculares abrem em lista, com as observações ao lado; a Tabela tem as sete colunas de antes (`?ver=tabela`). As janelas ganharam o X; a de iniciar a etapa fecha no clique fora como antes (com pergunta se algo mudou). O cartão do quadro se abre pelo teclado no nome do item. No celular as colunas correm de lado e a página rola.
Fora da tabela abaixo: abrir o cartão clicando nele (EngenhariaQuadroTela, `onAbrir`), a ajuda de cada coluna (ícone ao lado do nome), os textos de coluna vazia, "Lendo…" e a troca de aba pelo endereço de projeto e tarefa: todos mantidos.

## src/EngenhariaTab.tsx (27)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: 'engenharia' }) | EngenhariaTab.tsx:31 | sempre | EngenhariaTab.tsx:54 |
| chega de fora | pend = window.__acnDeepLink | EngenhariaTab.tsx:49 | sempre | EngenhariaTab.tsx:72 |
| chega de fora | window.__acnDeepLink = null | EngenhariaTab.tsx:53 | se pend?.contexto === 'estrutura' | EngenhariaTab.tsx:76 |
| chega de fora | window.__acnDeepLink = null | EngenhariaTab.tsx:55 | sempre | EngenhariaTab.tsx:79 |
| chega de fora | 'acn:abrir-registro' | EngenhariaTab.tsx:61 | sempre | EngenhariaTab.tsx:84 |
| chega de fora | 'engenharia:abrir-estruturas' | EngenhariaTab.tsx:79 | sempre | EngenhariaTab.tsx:104 |
| atualização periódica | intervaloVisivel(()=>{ fetchOsAcomp(); lerPedidosAbertos(); }, 60000) | EngenhariaTab.tsx:82 | sempre | EngenhariaTab.tsx:107 |
| mensagem | 'Não foi possível salvar a observação: ' + erroLer.message | EngenhariaTab.tsx:100 | se erroLer | EngenhariaTab.tsx:125 |
| mensagem | 'Não foi possível salvar a observação: ' + error.message | EngenhariaTab.tsx:104 | se error | EngenhariaTab.tsx:129 |
| aba ou filtro | Abas {[ { id: 'quadro', rotulo: 'Quadro', icone: mdiViewColumnOutline }, { id: 'analise', rotulo: 'Análise', … | EngenhariaTab.tsx:121 | sempre | EngenhariaTab.tsx:145 |
| aviso ou selo | Não foi possível ler o acompanhamento de OS veiculares ( ). | EngenhariaTab.tsx:152 | na aba Análise E erroOsAcomp | EngenhariaTab.tsx:160 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchOsAcomp}] | EngenhariaTab.tsx:152 | na aba Análise E erroOsAcomp | EngenhariaTab.tsx:160 |
| coluna | Nº OS | EngenhariaTab.tsx:169 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:176 |
| coluna | Cliente | EngenhariaTab.tsx:169 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:176 |
| coluna | Veículo | EngenhariaTab.tsx:169 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:176 |
| coluna | Tipo | EngenhariaTab.tsx:169 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:176 |
| coluna | Status | EngenhariaTab.tsx:169 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:176 |
| coluna | Abertura | EngenhariaTab.tsx:169 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:176 |
| coluna | Ação | EngenhariaTab.tsx:169 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:176 |
| aviso ou selo | — | EngenhariaTab.tsx:180 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:184 |
| aviso ou selo | <Selo familia={FAMILIA_OS[os.status] \|\| 'neutro'} ponto={false}> | EngenhariaTab.tsx:181 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:185 |
| botão ou clique | Botao: Obs. [onClick={()=>{ setModalObsAcomp(os); setNovaObsAcomp(''); }}] | EngenhariaTab.tsx:184 | na aba Análise E osAcomp.length > 0 | EngenhariaTab.tsx:135 |
| janela | "modal-overlay" | EngenhariaTab.tsx:199 | na aba Análise E modalObsAcomp | EngenhariaTab.tsx:224 |
| aviso ou selo | Engenharia pode adicionar observações técnicas. Agendamento é exclusivo da Produção. | EngenhariaTab.tsx:218 | na aba Análise E modalObsAcomp | EngenhariaTab.tsx:230 |
| campo | textarea "Observação técnica, pontos de atenção..." | EngenhariaTab.tsx:223 | na aba Análise E modalObsAcomp | EngenhariaTab.tsx:234 |
| botão ou clique | Botao: SALVAR OBS. [onClick={addObsAcompanhamento}] | EngenhariaTab.tsx:229 | na aba Análise E modalObsAcomp | EngenhariaTab.tsx:227 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalObsAcomp(null)}] | EngenhariaTab.tsx:230 | na aba Análise E modalObsAcomp | EngenhariaTab.tsx:228 |

## src/EngenhariaQuadroTela.tsx (49)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | irParaEndereco(montarEnderecoDoRegistroDaTela('engenharia', 'projeto', it.id)) | EngenhariaQuadroTela.tsx:45 | se it.tipo === 'projeto' | EngenhariaQuadroTela.tsx:54 |
| link e endereço | irParaEndereco(montarEnderecoDoRegistroDaTela('engenharia', 'tarefa', it.id)) | EngenhariaQuadroTela.tsx:46 | se it.tipo === 'tarefa' | EngenhariaQuadroTela.tsx:55 |
| link e endereço | abrirDemandaPeloEndereco(it.id) | EngenhariaQuadroTela.tsx:47 | sempre | EngenhariaQuadroTela.tsx:56 |
| arrastar | div: OP concluida Sem responsável Prazo [onDragStart={e => { e.dataTransfer.setData('text/plain', it.chave); … | EngenhariaQuadroTela.tsx:56 | sempre | EngenhariaQuadroTela.tsx:71 |
| aviso ou selo | <Selo familia={FAMILIA_DO_TIPO[it.tipo]} ponto={false}> | EngenhariaQuadroTela.tsx:64 | sempre | EngenhariaQuadroTela.tsx:59 |
| aviso ou selo | OP | EngenhariaQuadroTela.tsx:65 | it.op | EngenhariaQuadroTela.tsx:75 |
| aviso ou selo | {s.dica} | EngenhariaQuadroTela.tsx:74 | selos.length > 0 | EngenhariaQuadroTela.tsx:60 |
| botão ou clique | div: Iniciar a etapa . — Responsável * Data prevista Pessoa da Qualidade (dá o parecer) * Os entregáveis e a … | EngenhariaQuadroTela.tsx:97 | sempre | EngenhariaQuadroTela.tsx:133 |
| campo | ColaboradorSelect "Selecione o responsável" | EngenhariaQuadroTela.tsx:103 | sempre | EngenhariaQuadroTela.tsx:141 |
| campo | input {dataPrevista} | EngenhariaQuadroTela.tsx:107 | sempre | EngenhariaQuadroTela.tsx:145 |
| campo | ColaboradorSelect "Selecione quem dá o parecer" | EngenhariaQuadroTela.tsx:112 | exigeQualidade | EngenhariaQuadroTela.tsx:150 |
| botão ou clique | Botao: Iniciando… Iniciar a etapa [onClick={iniciar}] | EngenhariaQuadroTela.tsx:118 | disabled={ocupado \|\| !responsavel.trim() \|\| (exigeQualidade && !qualidade.trim())} | EngenhariaQuadroTela.tsx:135 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | EngenhariaQuadroTela.tsx:119 | sempre | EngenhariaQuadroTela.tsx:136 |
| botão ou clique | div: {dica} [onClick={() => aoAbrir(it)} onKeyDown={e => { if ((e.key === 'Enter' \\|\\| e.key === ' ') && e.… | EngenhariaQuadroTela.tsx:139 | sempre | EngenhariaQuadroTela.tsx:171 |
| botão ou clique | Botao: semana Semana anterior Mês anterior [onClick={() => setAncora(andarNaAgenda(ancora, periodo, -1))}] | EngenhariaQuadroTela.tsx:156 | sempre | EngenhariaQuadroTela.tsx:188 |
| botão ou clique | Botao: semana Esta semana Este mês [onClick={() => setAncora(hoje)}] | EngenhariaQuadroTela.tsx:157 | sempre | EngenhariaQuadroTela.tsx:189 |
| botão ou clique | Botao: semana Próxima semana Próximo mês [onClick={() => setAncora(andarNaAgenda(ancora, periodo, 1))}] | EngenhariaQuadroTela.tsx:158 | sempre | EngenhariaQuadroTela.tsx:190 |
| aba ou filtro | Chips {[{ id: 'semana', rotulo: 'Semana' }, { id: 'mes', rotulo: 'Mês' }]} | EngenhariaQuadroTela.tsx:162 | sempre | EngenhariaQuadroTela.tsx:193 |
| aviso ou selo | Prazos atropelando: , tem têm ou mais prazos no mesmo dia neste período. | EngenhariaQuadroTela.tsx:166 | sobrecargas.length > 0 | EngenhariaQuadroTela.tsx:197 |
| botão ou clique | Botao: mais [onClick={() => { setAncora(d); setPeriodo('semana'); }}] | EngenhariaQuadroTela.tsx:215 | NÃO (periodo === 'semana') E doDia.length > aparecem.length | EngenhariaQuadroTela.tsx:245 |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'visao', padrao: 'quadro', validar: v => (VIS… | EngenhariaQuadroTela.tsx:230 | sempre | EngenhariaQuadroTela.tsx:260 |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'tipo', padrao: 'todos', validar: v => TIPOS_… | EngenhariaQuadroTela.tsx:231 | sempre | EngenhariaQuadroTela.tsx:261 |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'foco', padrao: 'todos', validar: v => FOCOS_… | EngenhariaQuadroTela.tsx:232 | sempre | EngenhariaQuadroTela.tsx:262 |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'pessoa', padrao: '' }) | EngenhariaQuadroTela.tsx:233 | sempre | EngenhariaQuadroTela.tsx:263 |
| atualização periódica | intervaloVisivel(() => ler(), 60000) | EngenhariaQuadroTela.tsx:257 | sempre | EngenhariaQuadroTela.tsx:288 |
| aba ou filtro | Chips {[{ id: 'quadro', rotulo: 'Quadro' }, { id: 'agenda', rotulo: 'Agenda por pessoa' }, { id: 'lista', rot… | EngenhariaQuadroTela.tsx:297 | sempre | EngenhariaQuadroTela.tsx:329 |
| botão ou clique | Botao: Lendo… Atualizar [onClick={() => ler()}] | EngenhariaQuadroTela.tsx:298 | disabled={carregando} | EngenhariaQuadroTela.tsx:330 |
| botão ou clique | button: — [onClick={() => setFoco(foco === c.id ? 'todos' : c.id)}] | EngenhariaQuadroTela.tsx:308 | sempre | EngenhariaQuadroTela.tsx:350 |
| campo | input "Título, OP, responsável…" | EngenhariaQuadroTela.tsx:318 | sempre | EngenhariaQuadroTela.tsx:332 |
| campo | select "Filtrar por tipo" | EngenhariaQuadroTela.tsx:320 | sempre | EngenhariaQuadroTela.tsx:333 |
| campo | select "Filtrar por responsável" | EngenhariaQuadroTela.tsx:324 | sempre | EngenhariaQuadroTela.tsx:337 |
| botão ou clique | Botao: Mostrar tudo ( ) [onClick={() => setFoco('todos')}] | EngenhariaQuadroTela.tsx:329 | foco !== 'todos' | EngenhariaQuadroTela.tsx:355 |
| aviso ou selo | Não foi possível ler , . O quadro mostra só o que foi lido: isso não quer dizer que não haja mais nada a faze… | EngenhariaQuadroTela.tsx:333 | falhas.length > 0 | EngenhariaQuadroTela.tsx:361 |
| botão ou clique | Botao: Tentar de novo [onClick={() => ler()}] | EngenhariaQuadroTela.tsx:333 | falhas.length > 0 | EngenhariaQuadroTela.tsx:361 |
| aviso ou selo | As tarefas de Horas/Tarefas aparecem só as suas (a mesma regra da aba Horas/Tarefas); quem é gerente vê as de… | EngenhariaQuadroTela.tsx:337 | soMinhas | EngenhariaQuadroTela.tsx:367 |
| aviso ou selo | <Faixa tom={aviso.tom === 'erro' ? 'erro' : aviso.tom === 'ok' ? 'ok' : 'info'} acao={<Botao pequeno variante… | EngenhariaQuadroTela.tsx:338 | aviso | EngenhariaQuadroTela.tsx:366 |
| botão ou clique | Botao: Fechar [onClick={() => setAviso(null)}] | EngenhariaQuadroTela.tsx:338 | aviso | EngenhariaQuadroTela.tsx:366 |
| coluna | Tipo | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:387 |
| coluna | Item | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:387 |
| coluna | Situação | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:387 |
| coluna | Responsável | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:387 |
| coluna | Prazo | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:387 |
| coluna | Alertas | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:387 |
| coluna | Ações | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:387 |
| aviso ou selo | <Selo familia={FAMILIA_DO_TIPO[it.tipo]} ponto={false}> | EngenhariaQuadroTela.tsx:351 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:393 |
| aviso ou selo | {s.dica} | EngenhariaQuadroTela.tsx:356 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:398 |
| botão ou clique | Botao: Abrir [onClick={() => abrir(it)}] | EngenhariaQuadroTela.tsx:357 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' | EngenhariaQuadroTela.tsx:399 |
| arrastar | section: {col.rotulo} [onDragOver={e => { if (!arrastando.current) return; e.preventDefault()… onDrop={e => s… | EngenhariaQuadroTela.tsx:372 | NÃO (!lido) E NÃO (visao === 'agenda') E NÃO (visao === 'lista') | EngenhariaQuadroTela.tsx:414 |
| janela ou peça | ModalIniciarEtapa: [onClose={() => setIniciandoEtapa(null)}] | EngenhariaQuadroTela.tsx:392 | iniciandoEtapa | EngenhariaQuadroTela.tsx:431 |

