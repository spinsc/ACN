# Inventário

Feito sobre `origin/main` 5874732a. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/EngenhariaTab.tsx (27)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: 'engenharia' }) | EngenhariaTab.tsx:31 | sempre |  |
| chega de fora | pend = window.__acnDeepLink | EngenhariaTab.tsx:49 | sempre |  |
| chega de fora | window.__acnDeepLink = null | EngenhariaTab.tsx:53 | se pend?.contexto === 'estrutura' |  |
| chega de fora | window.__acnDeepLink = null | EngenhariaTab.tsx:55 | sempre |  |
| chega de fora | 'acn:abrir-registro' | EngenhariaTab.tsx:61 | sempre |  |
| chega de fora | 'engenharia:abrir-estruturas' | EngenhariaTab.tsx:79 | sempre |  |
| atualização periódica | intervaloVisivel(()=>{ fetchOsAcomp(); lerPedidosAbertos(); }, 60000) | EngenhariaTab.tsx:82 | sempre |  |
| mensagem | 'Não foi possível salvar a observação: ' + erroLer.message | EngenhariaTab.tsx:100 | se erroLer |  |
| mensagem | 'Não foi possível salvar a observação: ' + error.message | EngenhariaTab.tsx:104 | se error |  |
| aba ou filtro | Abas {[ { id: 'quadro', rotulo: 'Quadro', icone: mdiViewColumnOutline }, { id: 'analise', rotulo: 'Análise', … | EngenhariaTab.tsx:121 | sempre |  |
| aviso ou selo | Não foi possível ler o acompanhamento de OS veiculares ( ). | EngenhariaTab.tsx:152 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E erroOsAcomp |  |
| botão ou clique | Botao: Tentar de novo [onClick={fetchOsAcomp}] | EngenhariaTab.tsx:152 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E erroOsAcomp |  |
| coluna | Nº OS | EngenhariaTab.tsx:169 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| coluna | Cliente | EngenhariaTab.tsx:169 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| coluna | Veículo | EngenhariaTab.tsx:169 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| coluna | Tipo | EngenhariaTab.tsx:169 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| coluna | Status | EngenhariaTab.tsx:169 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| coluna | Abertura | EngenhariaTab.tsx:169 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| coluna | Ação | EngenhariaTab.tsx:169 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| aviso ou selo | — | EngenhariaTab.tsx:180 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| aviso ou selo | <Selo familia={FAMILIA_OS[os.status] \|\| 'neutro'} ponto={false}> | EngenhariaTab.tsx:181 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| botão ou clique | Botao: Obs. [onClick={()=>{ setModalObsAcomp(os); setNovaObsAcomp(''); }}] | EngenhariaTab.tsx:184 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E osAcomp.length > 0 |  |
| janela | "modal-overlay" | EngenhariaTab.tsx:199 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E modalObsAcomp |  |
| aviso ou selo | Engenharia pode adicionar observações técnicas. Agendamento é exclusivo da Produção. | EngenhariaTab.tsx:218 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E modalObsAcomp |  |
| campo | textarea "Observação técnica, pontos de atenção..." | EngenhariaTab.tsx:223 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E modalObsAcomp |  |
| botão ou clique | Botao: SALVAR OBS. [onClick={addObsAcompanhamento}] | EngenhariaTab.tsx:229 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E modalObsAcomp |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalObsAcomp(null)}] | EngenhariaTab.tsx:230 | NÃO (abaEng === 'quadro') E NÃO (abaEng === 'desenvolvimento') E NÃO (abaEng === 'estruturas') E NÃO (abaEng === 'horas') E modalObsAcomp |  |

## src/EngenhariaQuadroTela.tsx (49)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | irParaEndereco(montarEnderecoDoRegistroDaTela('engenharia', 'projeto', it.id)) | EngenhariaQuadroTela.tsx:45 | se it.tipo === 'projeto' |  |
| link e endereço | irParaEndereco(montarEnderecoDoRegistroDaTela('engenharia', 'tarefa', it.id)) | EngenhariaQuadroTela.tsx:46 | se it.tipo === 'tarefa' |  |
| link e endereço | abrirDemandaPeloEndereco(it.id) | EngenhariaQuadroTela.tsx:47 | sempre |  |
| arrastar | div: OP concluida Sem responsável Prazo [onDragStart={e => { e.dataTransfer.setData('text/plain', it.chave); … | EngenhariaQuadroTela.tsx:56 | sempre |  |
| aviso ou selo | <Selo familia={FAMILIA_DO_TIPO[it.tipo]} ponto={false}> | EngenhariaQuadroTela.tsx:64 | sempre |  |
| aviso ou selo | OP | EngenhariaQuadroTela.tsx:65 | it.op |  |
| aviso ou selo | {s.dica} | EngenhariaQuadroTela.tsx:74 | selos.length > 0 |  |
| botão ou clique | div: Iniciar a etapa . — Responsável * Data prevista Pessoa da Qualidade (dá o parecer) * Os entregáveis e a … | EngenhariaQuadroTela.tsx:97 | sempre |  |
| campo | ColaboradorSelect "Selecione o responsável" | EngenhariaQuadroTela.tsx:103 | sempre |  |
| campo | input {dataPrevista} | EngenhariaQuadroTela.tsx:107 | sempre |  |
| campo | ColaboradorSelect "Selecione quem dá o parecer" | EngenhariaQuadroTela.tsx:112 | exigeQualidade |  |
| botão ou clique | Botao: Iniciando… Iniciar a etapa [onClick={iniciar}] | EngenhariaQuadroTela.tsx:118 | disabled={ocupado \|\| !responsavel.trim() \|\| (exigeQualidade && !qualidade.trim())} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | EngenhariaQuadroTela.tsx:119 | sempre |  |
| botão ou clique | div: {dica} [onClick={() => aoAbrir(it)} onKeyDown={e => { if ((e.key === 'Enter' \\|\\| e.key === ' ') && e.… | EngenhariaQuadroTela.tsx:139 | sempre |  |
| botão ou clique | Botao: semana Semana anterior Mês anterior [onClick={() => setAncora(andarNaAgenda(ancora, periodo, -1))}] | EngenhariaQuadroTela.tsx:156 | sempre |  |
| botão ou clique | Botao: semana Esta semana Este mês [onClick={() => setAncora(hoje)}] | EngenhariaQuadroTela.tsx:157 | sempre |  |
| botão ou clique | Botao: semana Próxima semana Próximo mês [onClick={() => setAncora(andarNaAgenda(ancora, periodo, 1))}] | EngenhariaQuadroTela.tsx:158 | sempre |  |
| aba ou filtro | Chips {[{ id: 'semana', rotulo: 'Semana' }, { id: 'mes', rotulo: 'Mês' }]} | EngenhariaQuadroTela.tsx:162 | sempre |  |
| aviso ou selo | Prazos atropelando: , tem têm ou mais prazos no mesmo dia neste período. | EngenhariaQuadroTela.tsx:166 | sobrecargas.length > 0 |  |
| botão ou clique | Botao: mais [onClick={() => { setAncora(d); setPeriodo('semana'); }}] | EngenhariaQuadroTela.tsx:215 | NÃO (periodo === 'semana') E doDia.length > aparecem.length |  |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'visao', padrao: 'quadro', validar: v => (VIS… | EngenhariaQuadroTela.tsx:230 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'tipo', padrao: 'todos', validar: v => TIPOS_… | EngenhariaQuadroTela.tsx:231 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'foco', padrao: 'todos', validar: v => FOCOS_… | EngenhariaQuadroTela.tsx:232 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'pessoa', padrao: '' }) | EngenhariaQuadroTela.tsx:233 | sempre |  |
| atualização periódica | intervaloVisivel(() => ler(), 60000) | EngenhariaQuadroTela.tsx:257 | sempre |  |
| aba ou filtro | Chips {[{ id: 'quadro', rotulo: 'Quadro' }, { id: 'agenda', rotulo: 'Agenda por pessoa' }, { id: 'lista', rot… | EngenhariaQuadroTela.tsx:297 | sempre |  |
| botão ou clique | Botao: Lendo… Atualizar [onClick={() => ler()}] | EngenhariaQuadroTela.tsx:298 | disabled={carregando} |  |
| botão ou clique | button: — [onClick={() => setFoco(foco === c.id ? 'todos' : c.id)}] | EngenhariaQuadroTela.tsx:308 | sempre |  |
| campo | input "Título, OP, responsável…" | EngenhariaQuadroTela.tsx:318 | sempre |  |
| campo | select "Filtrar por tipo" | EngenhariaQuadroTela.tsx:320 | sempre |  |
| campo | select "Filtrar por responsável" | EngenhariaQuadroTela.tsx:324 | sempre |  |
| botão ou clique | Botao: Mostrar tudo ( ) [onClick={() => setFoco('todos')}] | EngenhariaQuadroTela.tsx:329 | foco !== 'todos' |  |
| aviso ou selo | Não foi possível ler , . O quadro mostra só o que foi lido: isso não quer dizer que não haja mais nada a faze… | EngenhariaQuadroTela.tsx:333 | falhas.length > 0 |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => ler()}] | EngenhariaQuadroTela.tsx:333 | falhas.length > 0 |  |
| aviso ou selo | As tarefas de Horas/Tarefas aparecem só as suas (a mesma regra da aba Horas/Tarefas); quem é gerente vê as de… | EngenhariaQuadroTela.tsx:337 | soMinhas |  |
| aviso ou selo | <Faixa tom={aviso.tom === 'erro' ? 'erro' : aviso.tom === 'ok' ? 'ok' : 'info'} acao={<Botao pequeno variante… | EngenhariaQuadroTela.tsx:338 | aviso |  |
| botão ou clique | Botao: Fechar [onClick={() => setAviso(null)}] | EngenhariaQuadroTela.tsx:338 | aviso |  |
| coluna | Tipo | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| coluna | Item | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| coluna | Situação | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| coluna | Responsável | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| coluna | Prazo | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| coluna | Alertas | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| coluna | Ações | EngenhariaQuadroTela.tsx:345 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| aviso ou selo | <Selo familia={FAMILIA_DO_TIPO[it.tipo]} ponto={false}> | EngenhariaQuadroTela.tsx:351 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| aviso ou selo | {s.dica} | EngenhariaQuadroTela.tsx:356 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| botão ou clique | Botao: Abrir [onClick={() => abrir(it)}] | EngenhariaQuadroTela.tsx:357 | NÃO (!lido) E NÃO (visao === 'agenda') E visao === 'lista' |  |
| arrastar | section: {col.rotulo} [onDragOver={e => { if (!arrastando.current) return; e.preventDefault()… onDrop={e => s… | EngenhariaQuadroTela.tsx:372 | NÃO (!lido) E NÃO (visao === 'agenda') E NÃO (visao === 'lista') |  |
| janela ou peça | ModalIniciarEtapa: [onClose={() => setIniciandoEtapa(null)}] | EngenhariaQuadroTela.tsx:392 | iniciandoEtapa |  |

