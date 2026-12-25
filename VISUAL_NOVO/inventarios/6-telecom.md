# Inventário: etapa 6, Telecom

**Só desta tela:** `TelecomTab.tsx`, `TelecomVisaoGeral.tsx`, `TelecomCampoTela.tsx`, `VendasTelecomTab.tsx`, `TelecomEtapas.ts`, `TelecomCampo.ts`, `telecom.css`.
**Compartilhados que ela edita:** `Rotas.ts` (o nome da visão nova das Vendas), `visual-novo-adaptacao.css` (a aba Instalação passa a ocupar a tela).
**Dentro dela, de outras etapas:** Separação e envio é o `AlmoxarifadoTab` (etapa 4) e Análises e demandas é o `SetorDemandaTab` (etapa 7): nenhum dos dois arquivos muda aqui. Instalação já foi migrada na etapa 5. A Nova OP (etapa 15) e a Formação de Preços da cotação (etapa 18) abrem como são hoje.
**Telas em que aparece:** só o Telecom.

Feito sobre `origin/main` 9c44f946. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/TelecomTab.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: 'telecom' }) | TelecomTab.tsx:35 | sempre | TelecomTab.tsx:36 |
| atualização periódica | intervaloVisivel(ler, 60000) | TelecomTab.tsx:60 | sempre | TelecomTab.tsx:61 |
| aba ou filtro | Abas {[ { id: 'visao', rotulo: 'Visão geral', titulo: 'Onde está cada OP do Telecom, do PCP ao controle de qu… | TelecomTab.tsx:72 | sempre | TelecomTab.tsx:76 |

## src/TelecomVisaoGeral.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as OPs do Telecom ( ). Isso não quer dizer que não haja OP ; os números abaixo são os da… | TelecomVisaoGeral.tsx:35 | erro | TelecomVisaoGeral.tsx:83 |
| botão ou clique | Botao: Tentar de novo [onClick={aoAtualizar}] | TelecomVisaoGeral.tsx:35 | erro | TelecomVisaoGeral.tsx:83 |
| botão ou clique | button: … [onClick={() => setFiltro(ligado ? 'todas' : e.id)}] | TelecomVisaoGeral.tsx:44 | sempre | TelecomVisaoGeral.tsx:92 |
| botão ou clique | Botao: Ver todas [onClick={() => setFiltro('todas')}] | TelecomVisaoGeral.tsx:55 | filtro !== 'todas' | TelecomVisaoGeral.tsx:103 |
| coluna | OP | TelecomVisaoGeral.tsx:62 | NÃO (linhas.length === 0) | TelecomVisaoGeral.tsx:119 |
| coluna | Cliente | TelecomVisaoGeral.tsx:62 | NÃO (linhas.length === 0) | TelecomVisaoGeral.tsx:119 |
| coluna | Veículo / modelo | TelecomVisaoGeral.tsx:62 | NÃO (linhas.length === 0) | TelecomVisaoGeral.tsx:119 |
| coluna | Etapa | TelecomVisaoGeral.tsx:62 | NÃO (linhas.length === 0) | TelecomVisaoGeral.tsx:119 |
| coluna | Entrega prevista | TelecomVisaoGeral.tsx:62 | NÃO (linhas.length === 0) | TelecomVisaoGeral.tsx:119 |
| coluna | Ações | TelecomVisaoGeral.tsx:62 | NÃO (linhas.length === 0) | TelecomVisaoGeral.tsx:119 |
| botão ou clique | BotaoLink: "Abrir a OP" [onClick={() => abrirOpPeloEndereco(String(o.opl \\|\\| ''))}] | TelecomVisaoGeral.tsx:68 | NÃO (linhas.length === 0) | TelecomVisaoGeral.tsx:123 |
| link e endereço | abrirOpPeloEndereco(String(o.opl \|\| '')) | TelecomVisaoGeral.tsx:68 | NÃO (linhas.length === 0) | TelecomVisaoGeral.tsx:123 |
| aviso ou selo | {etapa.ajuda} | TelecomVisaoGeral.tsx:71 | NÃO (linhas.length === 0) | TelecomVisaoGeral.tsx:126 |
| botão ou clique | Botao: separacao Ir para a separação Ir para a instalação [onClick={() => aoIrParaAba(aba)}] | TelecomVisaoGeral.tsx:73 | NÃO (linhas.length === 0) E aba | TelecomVisaoGeral.tsx:51 |

## src/TelecomCampoTela.tsx (28)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | window.__acnDeepLink = { viagemNova: novaViagemDoCampo(opsMarcadas, osMarcadas) } | TelecomCampoTela.tsx:54 | sempre | TelecomCampoTela.tsx:66 |
| chega de fora | window.__acnDeepLink = { viagemNova: novaVisitaAvulsaDoCampo() } | TelecomCampoTela.tsx:59 | sempre | TelecomCampoTela.tsx:71 |
| aviso ou selo | Não foi possível ler as viagens e as OS do Telecom ( ). Isso não quer dizer que não haja viagem nem OS. | TelecomCampoTela.tsx:66 | erro | TelecomCampoTela.tsx:135 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | TelecomCampoTela.tsx:66 | erro | TelecomCampoTela.tsx:135 |
| botão ou clique | Botao: Atualizar [onClick={ler}] | TelecomCampoTela.tsx:74 | sempre | TelecomCampoTela.tsx:132 |
| botão ou clique | Botao: Nova visita avulsa [onClick={novaVisitaAvulsa}] | TelecomCampoTela.tsx:75 | sempre | TelecomCampoTela.tsx:130 |
| botão ou clique | Botao: Abrir a tela Viagens [onClick={abrirTelaDeViagens}] | TelecomCampoTela.tsx:76 | sempre | TelecomCampoTela.tsx:131 |
| coluna | Viagem | TelecomCampoTela.tsx:84 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:153 |
| coluna | Etapa | TelecomCampoTela.tsx:84 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:153 |
| coluna | Saída | TelecomCampoTela.tsx:84 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:153 |
| coluna | OPs e OS do Telecom | TelecomCampoTela.tsx:84 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:153 |
| coluna | Ações | TelecomCampoTela.tsx:84 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:153 |
| aviso ou selo | Visita avulsa | TelecomCampoTela.tsx:90 | NÃO (!lido) E NÃO (doTelecom.length === 0) E avulsa | TelecomCampoTela.tsx:82 |
| aviso ou selo | {col.ajuda} | TelecomCampoTela.tsx:91 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:81 |
| botão ou clique | BotaoLink: "Abrir a OP" [onClick={() => abrirOpPeloEndereco(String(o.opl \\|\\| ''))}] | TelecomCampoTela.tsx:94 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:191 |
| link e endereço | abrirOpPeloEndereco(String(o.opl \|\| '')) | TelecomCampoTela.tsx:94 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:191 |
| botão ou clique | Botao: Abrir a viagem [onClick={() => abrirViagemPeloEndereco(viagem.id)}] | TelecomCampoTela.tsx:99 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:168 |
| link e endereço | abrirViagemPeloEndereco(viagem.id) | TelecomCampoTela.tsx:99 | NÃO (!lido) E NÃO (doTelecom.length === 0) | TelecomCampoTela.tsx:168 |
| botão ou clique | Botao: `Criar viagem com os ${totalMarcado} marcados` Criar viagem [onClick={criarViagem}] | TelecomCampoTela.tsx:112 | disabled={!totalMarcado} | TelecomCampoTela.tsx:126 |
| aviso ou selo | A viagem da OP de adaptação externa nasce sozinha quando o kit fecha; estas passaram do kit e não estão em ne… | TelecomCampoTela.tsx:122 | NÃO (!lido) E NÃO (opsSemViagem.length + osSemViagem.length === 0) | TelecomCampoTela.tsx:84 |
| coluna | (sem texto) | TelecomCampoTela.tsx:124 | NÃO (!lido) E NÃO (opsSemViagem.length + osSemViagem.length === 0) | TelecomCampoTela.tsx:186 |
| coluna | O quê | TelecomCampoTela.tsx:124 | NÃO (!lido) E NÃO (opsSemViagem.length + osSemViagem.length === 0) | TelecomCampoTela.tsx:186 |
| coluna | Cliente | TelecomCampoTela.tsx:124 | NÃO (!lido) E NÃO (opsSemViagem.length + osSemViagem.length === 0) | TelecomCampoTela.tsx:186 |
| coluna | Etapa | TelecomCampoTela.tsx:124 | NÃO (!lido) E NÃO (opsSemViagem.length + osSemViagem.length === 0) | TelecomCampoTela.tsx:186 |
| campo | input {'Levar a OP ' + o.opl + ' na viagem'} | TelecomCampoTela.tsx:128 | NÃO (!lido) E NÃO (opsSemViagem.length + osSemViagem.length === 0) | TelecomCampoTela.tsx:83 |
| botão ou clique | BotaoLink: "Abrir a OP" [onClick={() => abrirOpPeloEndereco(String(o.opl \\|\\| ''))}] | TelecomCampoTela.tsx:129 | NÃO (!lido) E NÃO (opsSemViagem.length + osSemViagem.length === 0) | TelecomCampoTela.tsx:191 |
| link e endereço | abrirOpPeloEndereco(String(o.opl \|\| '')) | TelecomCampoTela.tsx:129 | NÃO (!lido) E NÃO (opsSemViagem.length + osSemViagem.length === 0) | TelecomCampoTela.tsx:191 |
| campo | input {'Levar a OS ' + o.numero_os + ' na viagem'} | TelecomCampoTela.tsx:136 | NÃO (!lido) E NÃO (opsSemViagem.length + osSemViagem.length === 0) | TelecomCampoTela.tsx:83 |

## src/VendasTelecomTab.tsx (122)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'mousedown' | VendasTelecomTab.tsx:51 | sempre | VendasTelecomJanelas.tsx:76 |
| campo | input "Digite ou busque no cadastro de itens" | VendasTelecomTab.tsx:67 | sempre | VendasTelecomJanelas.tsx:92 |
| campo | input "Qtd" | VendasTelecomTab.tsx:102 | sempre | VendasTelecomJanelas.tsx:127 |
| botão ou clique | BuscaItemDoCadastro: {`Descrição do item ${i + 1}`} [onEscolher={it => mudar(linhas.map((x, j) => j === i ? {… | VendasTelecomTab.tsx:103 | sempre | VendasTelecomJanelas.tsx:128 |
| botão ou clique | Botao: {`Tirar o item ${i + 1}`} [onClick={() => tirar(i)}] | VendasTelecomTab.tsx:105 | sempre | VendasTelecomJanelas.tsx:130 |
| botão ou clique | Botao: Adicionar item [onClick={acrescentar}] | VendasTelecomTab.tsx:108 | sempre | VendasTelecomJanelas.tsx:133 |
| link e endereço | useAbaNoEndereco({ tela: 'telecom', nivel: 1, pai: 'vendas' }) | VendasTelecomTab.tsx:121 | sempre | VendasTelecomTab.tsx:43 |
| mensagem | 'Você não tem a aba CRM liberada. Peça ao Comercial para abrir este card por lá.' | VendasTelecomTab.tsx:197 | se !podeCrm | VendasTelecomTab.tsx:120 |
| chega de fora | (window as Livre).__acnDeepLink = { contexto: 'crm', contextoId: c.id } | VendasTelecomTab.tsx:198 | sempre | VendasTelecomTab.tsx:121 |
| mensagem | mensagemContatoDoCard(contato, true) + '\nO contato foi aberto para você preencher.' | VendasTelecomTab.tsx:205 | se !contato.ok | VendasTelecomTab.tsx:128 |
| mensagem | 'Não encontrei a etapa Lead do funil. Tente atualizar a tela.' | VendasTelecomTab.tsx:210 | se !lead | VendasTelecomTab.tsx:133 |
| mensagem | 'Não foi possível reativar o contato: ' + (error?.message \|\| 'ele mudou de etapa enquanto você olhava; atua… | VendasTelecomTab.tsx:213 | se error \|\| !data?.length | VendasTelecomTab.tsx:136 |
| mensagem | aviso | VendasTelecomTab.tsx:216 | se aviso | VendasTelecomTab.tsx:139 |
| pergunta | 'Não consegui conferir se este contato já tem OP.\n\nLançar uma OP assim mesmo?' | VendasTelecomTab.tsx:223 | se !opsLidas | VendasTelecomTab.tsx:146 |
| pergunta | `Este contato já tem ${jaTem.length === 1 ? 'a OP ' + jaTem[0] : 'as OPs ' + jaTem.join(', ')}.\n\nLançar mai… | VendasTelecomTab.tsx:224 | jaTem.length | VendasTelecomTab.tsx:147 |
| item de menu | 'Abrir e anotar' | VendasTelecomTab.tsx:231 | sempre | VendasTelecomTab.tsx:154 |
| item de menu | (cotacoesPorCard[c.id] \|\| 0) ? 'Cotação (Formação de Preços)' : 'Fazer a cotação' | VendasTelecomTab.tsx:232 | oculto=!mov.includes('cotar') | VendasTelecomTab.tsx:155 |
| item de menu | 'Enviar proposta' | VendasTelecomTab.tsx:233 | oculto=!mov.includes('enviar_proposta') | VendasTelecomTab.tsx:156 |
| item de menu | 'Pedido fechado' | VendasTelecomTab.tsx:234 | oculto=!mov.includes('pedido_fechado') | VendasTelecomTab.tsx:157 |
| item de menu | (opsPorCard[c.id] \|\| []).length ? 'Lançar outra OP' : 'Lançar OP' | VendasTelecomTab.tsx:235 | oculto=!mov.includes('lancar_op') | VendasTelecomTab.tsx:158 |
| item de menu | 'Reativar contato' | VendasTelecomTab.tsx:236 | oculto=!mov.includes('reativar') | VendasTelecomTab.tsx:159 |
| item de menu | 'Abrir no CRM' | VendasTelecomTab.tsx:237 | sempre | VendasTelecomTab.tsx:160 |
| item de menu | 'Registrar perda' | VendasTelecomTab.tsx:238 | oculto=!mov.includes('perda') | VendasTelecomTab.tsx:161 |
| item de menu | 'O cliente desistiu' | VendasTelecomTab.tsx:239 | oculto=!mov.includes('desistencia') | VendasTelecomTab.tsx:162 |
| botão ou clique | div: — PV Cotação ` (${cotacoesPorCard[c.id]} versões)` OP ganho Sem OP Parado há dias desistencia Desistiu C… | VendasTelecomTab.tsx:249 | sempre | VendasTelecomTab.tsx:197 |
| botão ou clique | span: [onClick={e => e.stopPropagation()}] | VendasTelecomTab.tsx:253 | sempre | VendasTelecomTab.tsx:285 |
| menu | menu ⋯ | VendasTelecomTab.tsx:253 | sempre | VendasTelecomTab.tsx:285 |
| aviso ou selo | PV | VendasTelecomTab.tsx:259 | c.numero_pv | VendasTelecomTab.tsx:181 |
| botão ou clique | Selo: Cotação ` (${cotacoesPorCard[c.id]} versões)` [onClick={e => { e.stopPropagation(); setCotar(c); }}] | VendasTelecomTab.tsx:260 | (cotacoesPorCard[c.id] \|\| 0) > 0 && !ehEncerrado(tipo) | VendasTelecomTab.tsx:182 |
| aviso ou selo | OP | VendasTelecomTab.tsx:261 | sempre | VendasTelecomTab.tsx:183 |
| aviso ou selo | Sem OP | VendasTelecomTab.tsx:262 | String(tipo) === 'ganho' && opsLidas && !(opsPorCard[c.id] \|\| []).length | VendasTelecomTab.tsx:184 |
| aviso ou selo | Parado há dias | VendasTelecomTab.tsx:263 | parado | VendasTelecomTab.tsx:185 |
| aviso ou selo | <Selo familia={c.temperatura === 'quente' ? 'erro' : c.temperatura === 'morno' ? 'atencao' : 'info'} ponto={f… | VendasTelecomTab.tsx:264 | c.temperatura | VendasTelecomTab.tsx:186 |
| aviso ou selo | Desistiu | VendasTelecomTab.tsx:265 | String(tipo) === 'desistencia' | VendasTelecomTab.tsx:187 |
| botão ou clique | Botao: Atualizar [onClick={() => carregar()}] | VendasTelecomTab.tsx:281 | sempre | VendasTelecomTab.tsx:239 |
| botão ou clique | Botao: Novo contato [onClick={() => setJanela({ card: null })}] | VendasTelecomTab.tsx:282 | sempre | VendasTelecomTab.tsx:240 |
| aviso ou selo | Não consegui ler os contatos ( ). A lista abaixo é a da última leitura. | VendasTelecomTab.tsx:286 | erro | VendasTelecomTab.tsx:246 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregar()}] | VendasTelecomTab.tsx:286 | erro | VendasTelecomTab.tsx:246 |
| aba ou filtro | Chips {[{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }, { id: 'perdas', rotulo: 'Perdas… | VendasTelecomTab.tsx:289 | sempre | VendasTelecomTab.tsx:238 |
| aba ou filtro | Chips {FOCOS.map(f => ({ id: f.id, rotulo: f.id === 'todos' ? f.rotulo : `${f.rotulo} (${contagemDoFoco(f.id)… | VendasTelecomTab.tsx:290 | visao !== 'perdas' | VendasTelecomTab.tsx:243 |
| campo | input "Buscar cliente, assunto ou contato" | VendasTelecomTab.tsx:293 | sempre | VendasTelecomTab.tsx:242 |
| botão ou clique | RelatorioDePerdas: [onAbrir={(c: CardCrm) => setJanela({ card: c })}] | VendasTelecomTab.tsx:302 | visao === 'perdas' | VendasTelecomTab.tsx:251 |
| coluna | Cliente | VendasTelecomTab.tsx:320 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:272 |
| coluna | Assunto | VendasTelecomTab.tsx:320 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:272 |
| coluna | Contato | VendasTelecomTab.tsx:320 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:272 |
| coluna | Etapa | VendasTelecomTab.tsx:320 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:272 |
| coluna | Valor | VendasTelecomTab.tsx:320 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:272 |
| coluna | Próximo contato | VendasTelecomTab.tsx:320 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:272 |
| coluna | Responsável | VendasTelecomTab.tsx:320 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:272 |
| coluna | (sem texto) | VendasTelecomTab.tsx:320 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:272 |
| botão ou clique | tr: — — desistencia Desistiu — — — [onClick={() => setJanela({ card: c })}] | VendasTelecomTab.tsx:325 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:277 |
| aviso ou selo | desistencia Desistiu | VendasTelecomTab.tsx:329 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:204 |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | VendasTelecomTab.tsx:333 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:285 |
| menu | menu ⋯ | VendasTelecomTab.tsx:333 | NÃO (visao === 'perdas') E NÃO (visao === 'quadro') | VendasTelecomTab.tsx:285 |
| janela ou peça | JanelaDoContato: [onFechar={() => setJanela(null)}] | VendasTelecomTab.tsx:344 | janela | VendasTelecomTab.tsx:296 |
| janela ou peça | JanelaEnvioDaProposta: [onFechar={() => setEnviar(null)}] | VendasTelecomTab.tsx:349 | enviar | VendasTelecomTab.tsx:301 |
| janela ou peça | JanelaDaCotacao: [onFechar={() => { setCotar(null); carregar(true); }}] | VendasTelecomTab.tsx:353 | cotar | VendasTelecomTab.tsx:305 |
| janela ou peça | JanelaPedidoFechado: [onFechar={() => setFechar(null)}] | VendasTelecomTab.tsx:356 | fechar | VendasTelecomTab.tsx:308 |
| janela ou peça | NovaOpOsModal: [onClose={() => { setNovaOp(null); carregar(true); }}] | VendasTelecomTab.tsx:361 | novaOp | VendasTelecomTab.tsx:314 |
| mensagem | `OP ${r?.opl ? r.opl + ' ' : ''}lançada. Ela segue para o PCP e, em envio de material, cai na Separação e env… | VendasTelecomTab.tsx:363 | novaOp | VendasTelecomTab.tsx:316 |
| janela ou peça | JanelaDeEncerramento: [onFechar={() => setEncerrar(null)}] | VendasTelecomTab.tsx:366 | encerrar | VendasTelecomTab.tsx:318 |
| mensagem | msg | VendasTelecomTab.tsx:391 | se msg | VendasTelecomJanelas.tsx:148 |
| mensagem | 'Não encontrei a etapa Lead do funil. Feche e abra a aba de novo.' | VendasTelecomTab.tsx:392 | se !card && !estagioLeadId | VendasTelecomJanelas.tsx:149 |
| mensagem | 'Não foi possível gravar o contato: ' + (error?.message \|\| 'sem resposta') + '. Nada foi lançado; tente de … | VendasTelecomTab.tsx:398 | se !card E se error \|\| !data?.id | VendasTelecomJanelas.tsx:155 |
| mensagem | 'Contato lançado em Lead.' | VendasTelecomTab.tsx:400 | se !card | VendasTelecomJanelas.tsx:157 |
| mensagem | 'Não foi possível gravar o contato: ' + (error?.message \|\| 'o registro não foi encontrado') + '.' | VendasTelecomTab.tsx:405 | se error \|\| !data?.length | VendasTelecomJanelas.tsx:162 |
| mensagem | 'Não foi possível gravar a anotação: ' + error.message + '. O texto continua na caixa.' | VendasTelecomTab.tsx:416 | se error | VendasTelecomJanelas.tsx:173 |
| botão ou clique | div: Contato Novo contato Cliente * Assunto * Contato do cliente (nome e telefone ou e-mail) Nome * Telefone … | VendasTelecomTab.tsx:427 | sempre | VendasTelecomJanelas.tsx:184 |
| campo | input "Shopping, condomínio, empresa…" | VendasTelecomTab.tsx:433 | sempre | VendasTelecomJanelas.tsx:201 |
| campo | input "Ex.: rádios para a equipe de segurança" | VendasTelecomTab.tsx:435 | sempre | VendasTelecomJanelas.tsx:203 |
| campo | input "vt-nome" | VendasTelecomTab.tsx:442 | sempre | VendasTelecomJanelas.tsx:209 |
| campo | CampoTelefone "vt-tel" | VendasTelecomTab.tsx:444 | sempre | VendasTelecomJanelas.tsx:211 |
| campo | input "vt-mail" | VendasTelecomTab.tsx:446 | sempre | VendasTelecomJanelas.tsx:213 |
| campo | CampoMoeda "0,00" | VendasTelecomTab.tsx:451 | sempre | VendasTelecomJanelas.tsx:219 |
| campo | input "vt-prox" | VendasTelecomTab.tsx:453 | sempre | VendasTelecomJanelas.tsx:221 |
| campo | input "vt-hora" | VendasTelecomTab.tsx:455 | sempre | VendasTelecomJanelas.tsx:223 |
| aba ou filtro | Chips {TEMPERATURAS.map(t => ({ id: t.id, rotulo: t.rotulo }))} | VendasTelecomTab.tsx:458 | sempre | VendasTelecomJanelas.tsx:226 |
| campo | MencaoTextarea "Anote a conversa, o que o cliente pediu, o que ficou combinado… Use @ para chamar alguém." | VendasTelecomTab.tsx:463 | card | VendasTelecomJanelas.tsx:192 |
| botão ou clique | Botao: Salvar anotação [onClick={anotar}] | VendasTelecomTab.tsx:464 | card E disabled={!nota.trim()} | VendasTelecomJanelas.tsx:193 |
| aviso ou selo | Não consegui ler o andamento ( ). | VendasTelecomTab.tsx:465 | card E erroHistorico | VendasTelecomJanelas.tsx:52 |
| botão ou clique | Botao: Fechar [onClick={onFechar}] | VendasTelecomTab.tsx:479 | disabled={salvando} | VendasTelecomJanelas.tsx:186 |
| botão ou clique | Botao: Gravando… Gravar Lançar contato [onClick={gravar}] | VendasTelecomTab.tsx:480 | disabled={salvando} | VendasTelecomJanelas.tsx:187 |
| aba ou filtro | Chips {[{ id: '30', rotulo: 'Últimos 30 dias' }, { id: '90', rotulo: 'Últimos 90 dias' }, { id: '0', rotulo: … | VendasTelecomTab.tsx:492 | sempre | VendasTelecomTab.tsx:336 |
| coluna | Quando | VendasTelecomTab.tsx:504 | NÃO (!resumo.total) | VendasTelecomTab.tsx:348 |
| coluna | Cliente | VendasTelecomTab.tsx:504 | NÃO (!resumo.total) | VendasTelecomTab.tsx:348 |
| coluna | Assunto | VendasTelecomTab.tsx:504 | NÃO (!resumo.total) | VendasTelecomTab.tsx:348 |
| coluna | Situação | VendasTelecomTab.tsx:504 | NÃO (!resumo.total) | VendasTelecomTab.tsx:348 |
| coluna | Motivo | VendasTelecomTab.tsx:504 | NÃO (!resumo.total) | VendasTelecomTab.tsx:348 |
| coluna | Valor | VendasTelecomTab.tsx:504 | NÃO (!resumo.total) | VendasTelecomTab.tsx:348 |
| coluna | Responsável | VendasTelecomTab.tsx:504 | NÃO (!resumo.total) | VendasTelecomTab.tsx:348 |
| botão ou clique | tr: — — desistencia Desistiu Perdido — — [onClick={() => onAbrir(l.card)}] | VendasTelecomTab.tsx:507 | NÃO (!resumo.total) | VendasTelecomTab.tsx:351 |
| aviso ou selo | desistencia Desistiu Perdido | VendasTelecomTab.tsx:509 | NÃO (!resumo.total) | VendasTelecomTab.tsx:353 |
| mensagem | msg | VendasTelecomTab.tsx:533 | se msg | VendasTelecomJanelas.tsx:244 |
| mensagem | 'Não encontrei a etapa Enviado do funil. Feche e abra a aba de novo.' | VendasTelecomTab.tsx:534 | se !estagioEnviadoId | VendasTelecomJanelas.tsx:245 |
| mensagem | m | VendasTelecomTab.tsx:537 | sempre | VendasTelecomJanelas.tsx:248 |
| mensagem | `A proposta foi enviada, mas ${faltou.join(' e ')}.` | VendasTelecomTab.tsx:567 | se faltou.length | VendasTelecomJanelas.tsx:278 |
| botão ou clique | div: Enviar proposta — Número do PV (4 dígitos) * Temperatura do lead * Próximo contato * Horário Cancelar Gr… | VendasTelecomTab.tsx:572 | sempre | VendasTelecomJanelas.tsx:283 |
| campo | input "0000" | VendasTelecomTab.tsx:578 | disabled={pvTravado} | VendasTelecomJanelas.tsx:290 |
| aba ou filtro | Chips {TEMPERATURAS.map(t => ({ id: t.id, rotulo: t.rotulo }))} | VendasTelecomTab.tsx:581 | sempre | VendasTelecomJanelas.tsx:293 |
| campo | input "vt-env-dia" | VendasTelecomTab.tsx:584 | sempre | VendasTelecomJanelas.tsx:296 |
| campo | input "vt-env-hora" | VendasTelecomTab.tsx:586 | sempre | VendasTelecomJanelas.tsx:298 |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | VendasTelecomTab.tsx:590 | disabled={salvando} | VendasTelecomJanelas.tsx:285 |
| botão ou clique | Botao: Gravando… Confirmar envio [onClick={confirmar}] | VendasTelecomTab.tsx:591 | disabled={salvando} | VendasTelecomJanelas.tsx:286 |
| janela | "modal-overlay" | VendasTelecomTab.tsx:602 | sempre | VendasTelecomJanelas.tsx:309 |
| botão ou clique | Botao: Fechar [onClick={onFechar}] | VendasTelecomTab.tsx:608 | sempre | VendasTelecomJanelas.tsx:309 |
| mensagem | msg | VendasTelecomTab.tsx:619 | se msg | VendasTelecomJanelas.tsx:320 |
| mensagem | 'Não encontrei a etapa do pedido fechado no funil. Feche e abra a aba de novo.' | VendasTelecomTab.tsx:620 | se !estagioGanho | VendasTelecomJanelas.tsx:321 |
| mensagem | 'Não foi possível fechar o pedido: ' + (error?.message \|\| 'o contato mudou de etapa enquanto a janela estav… | VendasTelecomTab.tsx:625 | se error \|\| !data?.length | VendasTelecomJanelas.tsx:326 |
| mensagem | `O pedido foi fechado, mas o histórico não foi gravado (${errHist.message}).` | VendasTelecomTab.tsx:631 | se errHist | VendasTelecomJanelas.tsx:332 |
| botão ou clique | div: Pedido fechado — ` (PV ${card.numero_pv})` Empresa que vai faturar * Ao confirmar, o contato vai para Pe… | VendasTelecomTab.tsx:635 | sempre | VendasTelecomJanelas.tsx:336 |
| aba ou filtro | Chips {EMPRESAS_DA_VENDA.map(e => ({ id: e.id, rotulo: e.rotulo }))} | VendasTelecomTab.tsx:641 | sempre | VendasTelecomJanelas.tsx:343 |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | VendasTelecomTab.tsx:645 | disabled={salvando} | VendasTelecomJanelas.tsx:285 |
| botão ou clique | Botao: Gravando… Fechar pedido e lançar a OP [onClick={confirmar}] | VendasTelecomTab.tsx:646 | disabled={salvando} | VendasTelecomJanelas.tsx:339 |
| mensagem | perda ? 'Diga por que a venda foi perdida.' : 'Diga por que o cliente desistiu.' | VendasTelecomTab.tsx:662 | se !texto | VendasTelecomJanelas.tsx:359 |
| mensagem | 'Não encontrei a etapa no funil. Feche e abra a aba de novo.' | VendasTelecomTab.tsx:663 | se !estagio | VendasTelecomJanelas.tsx:360 |
| mensagem | `Não foi possível registrar ${perda ? 'a perda' : 'a desistência'}: ` + (error?.message \|\| 'o contato mudou… | VendasTelecomTab.tsx:669 | se error \|\| !data?.length | VendasTelecomJanelas.tsx:366 |
| mensagem | `${perda ? 'A perda' : 'A desistência'} foi registrada, mas o histórico não foi gravado (${errHist.message}).` | VendasTelecomTab.tsx:675 | se errHist | VendasTelecomJanelas.tsx:372 |
| botão ou clique | div: Registrar perda O cliente desistiu — O contato vai para Perdido. O contato vai para Perdido como desistê… | VendasTelecomTab.tsx:679 | sempre | VendasTelecomJanelas.tsx:376 |
| aviso ou selo | O contato vai para Perdido. O contato vai para Perdido como desistência; dá para reativá-lo depois. | VendasTelecomTab.tsx:684 | sempre | VendasTelecomJanelas.tsx:382 |
| campo | textarea "vt-motivo" | VendasTelecomTab.tsx:686 | sempre | VendasTelecomJanelas.tsx:384 |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | VendasTelecomTab.tsx:690 | disabled={salvando} | VendasTelecomJanelas.tsx:285 |
| botão ou clique | Botao: Gravando… Confirmar [onClick={confirmar}] | VendasTelecomTab.tsx:691 | disabled={salvando} | VendasTelecomJanelas.tsx:379 |

## O que mudou de lugar ou de nome (nada saiu)

| Antes | Agora |
|---|---|
| Visão geral: tabela | Lista com a OP ao lado (de partida) e a Tabela, a mesma, no botão (`?ver=tabela`) |
| Vendas: Quadro, Lista (que era tabela) e Perdas | Quadro (de partida), Lista com o contato ao lado, Tabela (a lista de antes, `#/telecom/vendas/tabela`) e Perdas |
| Vendas: título e contagem, com os botões à direita | na barra do alto, junto da busca e dos filtros |
| Campo: dois quadros com botões no cabeçalho | uma lista em dois grupos, com o registro ao lado, e os botões na barra; os dois quadros são a Tabela |
| Janela do contato: andamento embaixo | andamento na coluna da direita |
| Janelas sem X | com X, que faz o mesmo que Fechar ou Cancelar |
| Etapa da OP no Campo escrita como no banco | com o nome de tela ("Aguardando início") |

## Consultas, gravações e permissões

Nenhuma mudou: as janelas saíram de `VendasTelecomTab.tsx` para `VendasTelecomJanelas.tsx` com o mesmo código de gravação (comparado linha a linha na revisão independente). O andamento do contato (`crm_historico`), que só a janela lia, também é lido ao escolher um contato na Lista: uma leitura por escolha.

A trava acusa só uma contagem, que não é consulta nem gravação: `ehEncerrado` (+2, a mesma regra usada na linha e no detalhe da Lista).
