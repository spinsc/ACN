# Inventário: etapa 11, Serviços de terceiros

**Só desta tela:** os `Terceiros*.tsx` abaixo, `TerceirosVisoes.ts`, `TerceirosListaDetalhe.tsx` e `visual-novo-terceiros.css` (os três novos).
**Compartilhados que ela mexeu:** `terceiros.css` (as regras do cartão e do quadro antigos seguem valendo onde não há o visual novo: Fretes, etapa 12, e Pagamentos de terceiros, etapa 20), `VisualNovoQuadro.tsx` (a coluna ganhou a dica `ajuda`), `Rotas.ts` (a aba nova `tabela`).
**Telas em que aparece:** Serviços de terceiros; a janela "Pedir serviço de terceiro" também na OP, na OS do SAC, no Desenvolvimento, na Serralheria e no Kiting; o quadro dos serviços ligados no Dossiê da OP e no resumo da OS (sem mudança no código, só no estilo).

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| oito abas, com Quadro, Agenda e Lista entre elas | seis abas; Quadro, Agenda, Lista e Tabela são visões da aba Serviços, com os mesmos endereços (`#/terceiros/agenda`) e a última usada lembrada |
| Lista = a tabela de todas as colunas | a mesma, com o nome Tabela (`#/terceiros/tabela`); quem usava a Lista abre na Tabela. A Lista nova (`#/terceiros/lista`) mostra os cartões do Quadro com o serviço ao lado |
| subtítulo da tela | dica da aba Serviços |
| todos os filtros à vista | busca, tipo, prestador e pendências à vista; quem pediu, setor, período e Ver em "Mais filtros", com a contagem dos ligados no botão |
| clicar no cartão | o nome do cartão é um botão (também pelo teclado); clicar no resto do cartão abre igual |
| no celular, cinco colunas que rolam para o lado | uma etapa por vez, com as contagens |
| Ordens, Prestadores e Tipos: tabela | Lista com a ficha ao lado ou Tabela, lembrada por aba; nas Ordens a fila "Serviços esperando uma ordem" é o primeiro item da Lista |
| editar o serviço na própria janela | igual; ao lado da Lista, "Editar dados" abre a janela já na edição |
| janelas com os botões no fim do texto | X no cabeçalho e botões presos no pé, o principal primeiro |
| ajuda dos prestadores e dos tipos sempre à vista | igual, embaixo da barra; no celular some enquanto uma ficha está aberta |
| marcar carros ou serviços e clicar fora pergunta antes | igual nas janelas; no detalhe ao lado da Lista, marcar não conta como mudança |
| Modelo do contrato: trocar de aba com mudança por salvar perdia o texto calado | pergunta antes; "Salvar" ali guarda sem aprovar |
| clicar na linha da Lista antiga abria a janela, com o endereço do serviço | igual na Tabela e no Quadro; na Lista nova o serviço abre ao lado, sem endereço, com "Copiar o link" e "Abrir numa janela" |
| Modelo do contrato aberto pelo link ou com F5 vinha vazio, dizendo que havia mudança por salvar (defeito antigo) | mostra o texto gravado |

**Consultas e gravações:** as mesmas; nenhuma mudou.

**Diferenças que a trava conta:** `ehColunaDePagamento` aparece também em `TerceirosVisoes.ts` (a Lista monta os mesmos cartões do Quadro) e `ehVisaoDosServicos` é nova: só diz se o endereço é de uma visão da aba Serviços. Nenhuma é permissão.

Feito sobre `origin/main` a2fe1764, conferido em 25/12/2026.

## src/TerceirosAcoes.tsx (25)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| item de menu | m.rotulo | TerceirosAcoes.tsx:35 | sempre | TerceirosAcoes.tsx:36 |
| item de menu | servicos.length > 1 ? 'Abrir os carros do grupo' : 'Abrir' | TerceirosAcoes.tsx:45 | se aoAbrir | TerceirosAcoes.tsx:46 |
| item de menu | `Abrir a ordem ${naOrdem.ordem_numero \|\| 'de serviço'}` | TerceirosAcoes.tsx:47 | se naOrdem && aoAbrirOrdem | TerceirosAcoes.tsx:48 |
| item de menu | 'Imprimir contrato' | TerceirosAcoes.tsx:48 | se aoImprimir && servicos.some((s) => s.status !== 'cancelado') | TerceirosAcoes.tsx:49 |
| pergunta | pergunta | TerceirosAcoes.tsx:56 | sempre | TerceirosAcoes.tsx:57 |
| mensagem | 'O motivo precisa ter pelo menos 5 letras.' | TerceirosAcoes.tsx:59 | sempre | TerceirosAcoes.tsx:60 |
| janela | "modal-overlay" | TerceirosAcoes.tsx:117 | sempre | TerceirosAcoes.tsx:118 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosAcoes.tsx:121 | sempre | TerceirosAcoes.tsx:118 |
| campo | select "terc-ag-prest" | TerceirosAcoes.tsx:126 | sempre | TerceirosAcoes.tsx:126 |
| campo | input "terc-ag-dia" | TerceirosAcoes.tsx:133 | sempre | TerceirosAcoes.tsx:133 |
| aba ou filtro | Chips {PERIODOS.map(p => ({ id: p.id, rotulo: p.rotulo }))} | TerceirosAcoes.tsx:137 | sempre | TerceirosAcoes.tsx:137 |
| campo | input "Ex.: o prestador pediu outro dia" | TerceirosAcoes.tsx:141 | reagendando | TerceirosAcoes.tsx:141 |
| aviso ou selo | Choque de data: este prestador já tem, neste dia e período, ; ` e mais ${conflitos.length - 3}` . Dá para age… | TerceirosAcoes.tsx:146 | conflitos.length > 0 | TerceirosAcoes.tsx:147 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosAcoes.tsx:151 | erro | TerceirosAcoes.tsx:151 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosAcoes.tsx:154 | sempre | TerceirosAcoes.tsx:121 |
| botão ou clique | Botao: Gravando… Reagendar Agendar [onClick={gravar}] | TerceirosAcoes.tsx:155 | disabled={ocupado} | TerceirosAcoes.tsx:120 |
| janela | "modal-overlay" | TerceirosAcoes.tsx:212 | sempre | TerceirosAcoes.tsx:207 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosAcoes.tsx:216 | sempre | TerceirosAcoes.tsx:207 |
| campo | select "terc-re-prest" | TerceirosAcoes.tsx:222 | semPrestador.length > 0 | TerceirosAcoes.tsx:216 |
| campo | input "terc-re-dia" | TerceirosAcoes.tsx:232 | sempre | TerceirosAcoes.tsx:226 |
| campo | input "0,00" | TerceirosAcoes.tsx:235 | sempre | TerceirosAcoes.tsx:229 |
| campo | input "Ex.: ficou uma bolha no vidro traseiro, o prestador volta para refazer" | TerceirosAcoes.tsx:240 | sempre | TerceirosAcoes.tsx:234 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosAcoes.tsx:243 | erro | TerceirosAcoes.tsx:237 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosAcoes.tsx:246 | sempre | TerceirosAcoes.tsx:210 |
| botão ou clique | Botao: Gravando… Dar como realizado [onClick={gravar}] | TerceirosAcoes.tsx:247 | disabled={ocupado} | TerceirosAcoes.tsx:209 |

## src/TerceirosAgendaTela.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: Choque de data [onClick={abrir} onKeyDown={e => { if ((e.key === 'Enter' \\|\\| e.key === ' ') && e.tar…] | TerceirosAgendaTela.tsx:45 | sempre | TerceirosAgendaTela.tsx:45 |
| botão ou clique | Botao: semana Semana anterior Mês anterior [onClick={() => setAncora(andarNaAgenda(ancora, periodo, -1))}] | TerceirosAgendaTela.tsx:85 | sempre | TerceirosAgendaTela.tsx:85 |
| botão ou clique | Botao: semana Esta semana Este mês [onClick={() => setAncora(hoje)}] | TerceirosAgendaTela.tsx:86 | sempre | TerceirosAgendaTela.tsx:86 |
| botão ou clique | Botao: semana Próxima semana Próximo mês [onClick={() => setAncora(andarNaAgenda(ancora, periodo, 1))}] | TerceirosAgendaTela.tsx:87 | sempre | TerceirosAgendaTela.tsx:87 |
| aba ou filtro | Chips {[{ id: 'semana', rotulo: 'Semana' }, { id: 'mes', rotulo: 'Mês' }]} | TerceirosAgendaTela.tsx:91 | sempre | TerceirosAgendaTela.tsx:91 |
| aba ou filtro | Chips {[{ id: 'prestador', rotulo: 'Por prestador' }, { id: 'tipo', rotulo: 'Por tipo' }]} | TerceirosAgendaTela.tsx:92 | sempre | TerceirosAgendaTela.tsx:92 |
| aviso ou selo | A Agenda mostra só os serviços ativos. Os cancelados ficam no Quadro e na Lista, no filtro "Cancelados". | TerceirosAgendaTela.tsx:96 | ver === 'cancelados' | TerceirosAgendaTela.tsx:96 |
| aviso ou selo | Choque de data neste período: · . O mesmo prestador tem visitas diferentes no mesmo dia e período. Dá para gr… | TerceirosAgendaTela.tsx:98 | choquesDoPeriodo.length > 0 | TerceirosAgendaTela.tsx:99 |
| botão ou clique | Botao: mais [onClick={() => irParaASemanaDe(d)}] | TerceirosAgendaTela.tsx:157 | NÃO (periodo === 'semana') E doDia.length > aparecem.length | TerceirosAgendaTela.tsx:157 |
| link e endereço | irParaASemanaDe(d) | TerceirosAgendaTela.tsx:157 | NÃO (periodo === 'semana') E doDia.length > aparecem.length | TerceirosAgendaTela.tsx:157 |

## src/TerceirosFechamentoTela.tsx (16)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {`${s.numero} está na nota`} | TerceirosFechamentoTela.tsx:42 | sempre | TerceirosFechamentoTela.tsx:43 |
| janela | "modal-overlay" | TerceirosFechamentoTela.tsx:51 | sempre | TerceirosFechamentoTela.tsx:52 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosFechamentoTela.tsx:53 | sempre | TerceirosFechamentoTela.tsx:52 |
| aviso ou selo | Não há serviço realizado, com valor e sem pedido de pagamento. Os de mais de 120 dias aparecem depois de "Mos… | TerceirosFechamentoTela.tsx:55 | !meses.length | TerceirosFechamentoTela.tsx:59 |
| campo | select {mes} | TerceirosFechamentoTela.tsx:60 | !!meses.length | TerceirosFechamentoTela.tsx:64 |
| campo | select {prestador} | TerceirosFechamentoTela.tsx:65 | !!meses.length | TerceirosFechamentoTela.tsx:69 |
| coluna | Na nota | TerceirosFechamentoTela.tsx:75 | !!meses.length E prestador | TerceirosFechamentoTela.tsx:79 |
| coluna | Serviço | TerceirosFechamentoTela.tsx:75 | !!meses.length E prestador | TerceirosFechamentoTela.tsx:79 |
| coluna | OP ou OS | TerceirosFechamentoTela.tsx:75 | !!meses.length E prestador | TerceirosFechamentoTela.tsx:79 |
| coluna | Feito em | TerceirosFechamentoTela.tsx:75 | !!meses.length E prestador | TerceirosFechamentoTela.tsx:79 |
| coluna | Valor final | TerceirosFechamentoTela.tsx:75 | !!meses.length E prestador | TerceirosFechamentoTela.tsx:79 |
| campo | input {numero} | TerceirosFechamentoTela.tsx:85 | !!meses.length E prestador | TerceirosFechamentoTela.tsx:89 |
| campo | CampoMoeda {totalTexto} | TerceirosFechamentoTela.tsx:88 | !!meses.length E prestador | TerceirosFechamentoTela.tsx:92 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosFechamentoTela.tsx:96 | !!meses.length E prestador E !!conta.diferencaCentavos | TerceirosFechamentoTela.tsx:100 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | TerceirosFechamentoTela.tsx:104 | sempre | TerceirosFechamentoTela.tsx:56 |
| botão ou clique | Botao: Pedir pagamento da nota [onClick={() => aoPedir(marcados, numero.trim(), total as number)}] | TerceirosFechamentoTela.tsx:105 | disabled={!prestador \|\| !!impedimento} | TerceirosFechamentoTela.tsx:54 |

## src/TerceirosFiltros.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aba ou filtro | Chips {[{ id: '', rotulo: 'Tudo' }, ...CONTADORES_DE_TERCEIROS.filter(c => !c.soValores \|\| verValor).map(c … | TerceirosFiltros.tsx:28 | sempre | TerceirosFiltros.tsx:45 |
| campo | input "Número, descrição, OP, prestador, quem pediu…" | TerceirosFiltros.tsx:33 | sempre | TerceirosFiltros.tsx:33 |
| campo | select "Filtrar por tipo de serviço" | TerceirosFiltros.tsx:36 | sempre | TerceirosFiltros.tsx:34 |
| campo | select "Filtrar por prestador" | TerceirosFiltros.tsx:40 | sempre | TerceirosFiltros.tsx:38 |
| campo | select "Filtrar por quem pediu" | TerceirosFiltros.tsx:44 | sempre | TerceirosFiltros.tsx:52 |
| campo | select "Filtrar pelo setor de quem pediu" | TerceirosFiltros.tsx:49 | sempre | TerceirosFiltros.tsx:57 |
| campo | input "Dia do serviço, a partir de" | TerceirosFiltros.tsx:54 | sempre | TerceirosFiltros.tsx:63 |
| campo | input "Dia do serviço, até" | TerceirosFiltros.tsx:56 | sempre | TerceirosFiltros.tsx:65 |
| aba ou filtro | Chips {[{ id: 'ativos', rotulo: 'Ativos' }, { id: 'cancelados', rotulo: 'Cancelados' }, { id: 'todos', rotulo… | TerceirosFiltros.tsx:58 | sempre | TerceirosFiltros.tsx:67 |
| botão ou clique | Botao: Limpar filtros ( ) [onClick={() => mudar({ ...FILTROS_VAZIOS })}] | TerceirosFiltros.tsx:59 | mexidos > 0 | TerceirosFiltros.tsx:43 |

## src/TerceirosImprimir.tsx (13)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | imprimirOrdemDeServico | TerceirosImprimir.tsx:42 | tipo === 'ordem' | TerceirosImprimir.tsx:43 |
| impressão ou planilha | imprimirContrato | TerceirosImprimir.tsx:42 | NÃO (tipo === 'ordem') | TerceirosImprimir.tsx:43 |
| mensagem | r.aviso \|\| 'A folha abriu em outra janela, pronta para imprimir.' | TerceirosImprimir.tsx:47 | sempre | TerceirosImprimir.tsx:48 |
| janela | "modal-overlay" | TerceirosImprimir.tsx:52 | sempre | TerceirosImprimir.tsx:53 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosImprimir.tsx:56 | sempre | TerceirosImprimir.tsx:53 |
| aviso ou selo | `Não foi possível ler o modelo do contrato (${config.erro}). Feche a janela, use "Atualizar" e tente de novo.… | TerceirosImprimir.tsx:61 | !modelo | TerceirosImprimir.tsx:62 |
| aviso ou selo | O texto do contrato ainda não foi aprovado pelo Admin. A folha sai com a faixa vermelha "MINUTA" no alto: use… | TerceirosImprimir.tsx:66 | modelo && !modelo.aprovada | TerceirosImprimir.tsx:67 |
| campo | select "terc-im-emp" | TerceirosImprimir.tsx:72 | modelo | TerceirosImprimir.tsx:72 |
| aviso ou selo | Os serviços têm prestadores diferentes: a folha sai com o prestador do primeiro. Confira antes de assinar. | TerceirosImprimir.tsx:79 | prestadoresDosServicos.length > 1 | TerceirosImprimir.tsx:79 |
| aviso ou selo | Ainda não há prestador definido: os dados dele saem em branco, para preencher à mão. | TerceirosImprimir.tsx:80 | !prestador | TerceirosImprimir.tsx:79 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosImprimir.tsx:81 | erro | TerceirosImprimir.tsx:81 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosImprimir.tsx:84 | sempre | TerceirosImprimir.tsx:56 |
| botão ou clique | Botao: Preparando… Imprimir [onClick={imprimir}] | TerceirosImprimir.tsx:85 | disabled={ocupado \|\| !modelo} | TerceirosImprimir.tsx:55 |

## src/TerceirosLigados.tsx (15)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | (window).__acnDeepLink = detail | TerceirosLigados.tsx:73 | sempre | TerceirosLigados.tsx:74 |
| botão ou clique | Botao: Pedir serviço de terceiro [onClick={() => { setAviso(''); setPedindo(true); }}] | TerceirosLigados.tsx:83 | podePedir | TerceirosLigados.tsx:83 |
| aviso ou selo | <Faixa tom="ok"> | TerceirosLigados.tsx:85 | aviso | TerceirosLigados.tsx:83 |
| aviso ou selo | Não foi possível ler os serviços de terceiros desta ( ). Não peça de novo antes de conferir: o serviço pode j… | TerceirosLigados.tsx:87 | estado.erro | TerceirosLigados.tsx:87 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTick(t => t + 1)}] | TerceirosLigados.tsx:87 | estado.erro | TerceirosLigados.tsx:87 |
| aviso ou selo | Esta é só de serviço de terceiro e ainda não tem serviço pedido: sem ele ela não anda. Use "Pedir serviço de … | TerceirosLigados.tsx:92 | !estado.erro && !estado.carregando && estado.lista.length === 0 E exigeServico | TerceirosLigados.tsx:92 |
| aviso ou selo | Esta está marcada com "Necessita serviço de terceiro" e nenhum serviço foi pedido ainda. Use "Pedir serviço d… | TerceirosLigados.tsx:96 | !estado.erro && !estado.carregando && marcada && !exigeServico && !temServicoAtivo(estado.lista) | TerceirosLigados.tsx:96 |
| coluna | Serviço | TerceirosLigados.tsx:101 | estado.lista.length > 0 | TerceirosLigados.tsx:101 |
| coluna | O que foi pedido | TerceirosLigados.tsx:101 | estado.lista.length > 0 | TerceirosLigados.tsx:101 |
| coluna | Situação | TerceirosLigados.tsx:101 | estado.lista.length > 0 | TerceirosLigados.tsx:101 |
| coluna | Valor | TerceirosLigados.tsx:101 | estado.lista.length > 0 E verValor | TerceirosLigados.tsx:101 |
| coluna | (sem texto) | TerceirosLigados.tsx:101 | estado.lista.length > 0 | TerceirosLigados.tsx:101 |
| aviso ou selo | <Selo familia={col.familia} ponto={false}> | TerceirosLigados.tsx:111 | estado.lista.length > 0 | TerceirosLigados.tsx:111 |
| botão ou clique | Botao: Abrir [onClick={() => abrir(s)}] | TerceirosLigados.tsx:115 | estado.lista.length > 0 | TerceirosLigados.tsx:115 |
| janela ou peça | SolicitarServicoDeTerceiro: [onClose={() => setPedindo(false)}] | TerceirosLigados.tsx:124 | pedindo | TerceirosLigados.tsx:126 |

## src/TerceirosLista.tsx (19)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | select "Ordenar a lista" | TerceirosLista.tsx:66 | sempre | TerceirosLista.tsx:66 |
| coluna | (sem texto) | TerceirosLista.tsx:75 | aoMarcar | TerceirosLista.tsx:75 |
| coluna | Nº | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Tipo | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Descrição | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Veículo | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Ligação | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Prestador | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Dia | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Situação | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Valor | TerceirosLista.tsx:76 | verValor | TerceirosLista.tsx:76 |
| coluna | Pedido por | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Há | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| coluna | Ações | TerceirosLista.tsx:76 | sempre | TerceirosLista.tsx:76 |
| botão ou clique | tr: — : — cancelada Ordem Sem prestador realizado [onClick={() => aoAbrir(s)}] | TerceirosLista.tsx:88 | sempre | TerceirosLista.tsx:88 |
| aviso ou selo | <Selo familia={col.familia}> | TerceirosLista.tsx:100 | sempre | TerceirosLista.tsx:101 |
| aviso ou selo | <SelosDoServico selos={selos} /> | TerceirosLista.tsx:100 | selos.length > 0 | TerceirosLista.tsx:101 |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | TerceirosLista.tsx:104 | sempre | TerceirosLista.tsx:104 |
| menu | {`Ações do serviço ${s.numero}`} | TerceirosLista.tsx:105 | sempre | TerceirosLista.tsx:105 |

## src/TerceirosModeloContrato.tsx (18)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | `Não foi possível ler o modelo do contrato (${config.erro}).` O modelo do contrato ainda está sendo lido. | TerceirosModeloContrato.tsx:35 | se !modelo | TerceirosModeloContrato.tsx:37 |
| botão ou clique | Botao: Tentar de novo [onClick={aoRecarregar}] | TerceirosModeloContrato.tsx:35 | se !modelo | TerceirosModeloContrato.tsx:37 |
| pergunta | 'Aprovar este texto?\n\nA faixa vermelha "MINUTA" sai das folhas impressas. Qualquer mudança que você fizer d… | TerceirosModeloContrato.tsx:58 | aprovar | TerceirosModeloContrato.tsx:60 |
| mensagem | r.dados.aprovada ? 'Modelo salvo e aprovado. As folhas impressas saem sem a faixa de minuta.' : 'Modelo salvo… | TerceirosModeloContrato.tsx:66 | sempre | TerceirosModeloContrato.tsx:69 |
| impressão ou planilha | imprimirExemploDoContrato | TerceirosModeloContrato.tsx:72 | sempre | TerceirosModeloContrato.tsx:76 |
| aviso ou selo | Texto aprovado ` por ${modelo.aprovada_por}` ` em ${momentoBR(modelo.aprovada_em)}` . As folhas impressas sae… | TerceirosModeloContrato.tsx:81 | modelo.aprovada | TerceirosModeloContrato.tsx:85 |
| aviso ou selo | Este texto é uma MINUTA e ainda não foi aprovado: toda folha impressa leva a faixa vermelha "MINUTA". Revise … | TerceirosModeloContrato.tsx:82 | NÃO (modelo.aprovada) | TerceirosModeloContrato.tsx:86 |
| aviso ou selo | Há mudanças ainda não salvas. | TerceirosModeloContrato.tsx:83 | sujo && podeEditar | TerceirosModeloContrato.tsx:87 |
| botão ou clique | Botao: Tirar [onClick={() => tirarEmpresa(i)}] | TerceirosModeloContrato.tsx:94 | podeEditar && empresas.length > 1 | TerceirosModeloContrato.tsx:97 |
| campo | input {`terc-m-${i}-${c.id}`} | TerceirosModeloContrato.tsx:100 | disabled={ocupado} E readOnly={!podeEditar} | TerceirosModeloContrato.tsx:103 |
| botão ou clique | Botao: Adicionar empresa [onClick={acrescentarEmpresa}] | TerceirosModeloContrato.tsx:108 | podeEditar && empresas.length < MAXIMO_DE_EMPRESAS E disabled={ocupado} | TerceirosModeloContrato.tsx:111 |
| aviso ou selo | Aprovado Minuta | TerceirosModeloContrato.tsx:112 | sempre | TerceirosModeloContrato.tsx:114 |
| campo | textarea "Texto das cláusulas do contrato" | TerceirosModeloContrato.tsx:115 | podeEditar E disabled={ocupado} | TerceirosModeloContrato.tsx:117 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosModeloContrato.tsx:120 | erro | TerceirosModeloContrato.tsx:122 |
| botão ou clique | Botao: Imprimir um exemplo [onClick={imprimirExemplo}] | TerceirosModeloContrato.tsx:122 | sempre | TerceirosModeloContrato.tsx:125 |
| botão ou clique | Botao: Descartar mudanças [onClick={descartar}] | TerceirosModeloContrato.tsx:125 | podeEditar E disabled={!sujo \|\| ocupado} | TerceirosModeloContrato.tsx:128 |
| botão ou clique | Botao: Gravando… Salvar [onClick={() => salvar(false)}] | TerceirosModeloContrato.tsx:126 | podeEditar E disabled={!sujo \|\| ocupado} | TerceirosModeloContrato.tsx:129 |
| botão ou clique | Botao: Salvar e aprovar o texto [onClick={() => salvar(true)}] | TerceirosModeloContrato.tsx:127 | podeEditar E disabled={ocupado \|\| (modelo.aprovada && !sujo)} | TerceirosModeloContrato.tsx:130 |

## src/TerceirosOrdemModal.tsx (40)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Confirma o cancelamento da ordem ${ordem.numero}?` | TerceirosOrdemModal.tsx:107 | sempre | TerceirosOrdemModal.tsx:109 |
| janela | "modal-overlay" | TerceirosOrdemModal.tsx:120 | sempre | TerceirosOrdemModal.tsx:266 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosOrdemModal.tsx:124 | sempre | TerceirosOrdemModal.tsx:266 |
| aviso ou selo | <Selo familia={familiaDaOrdem(ordem.status)}> | TerceirosOrdemModal.tsx:128 | sempre | TerceirosOrdemModal.tsx:127 |
| aviso ou selo | Retorno atrasado | TerceirosOrdemModal.tsx:129 | atrasada | TerceirosOrdemModal.tsx:127 |
| aviso ou selo | A ordem espera a assinatura do prestador. Imprima, leve as peças e a ordem ao prestador e, com a cópia assina… | TerceirosOrdemModal.tsx:133 | montada | TerceirosOrdemModal.tsx:130 |
| aviso ou selo | As peças deviam ter voltado em . Fale com o prestador ` (${prestador.telefone})` e, se combinar outro dia, aj… | TerceirosOrdemModal.tsx:134 | atrasada | TerceirosOrdemModal.tsx:131 |
| botão ou clique | Botao: Enviar as peças [onClick={() => { setErro(''); setPasso('enviar'); }}] | TerceirosOrdemModal.tsx:138 | podeMexer && montada | TerceirosOrdemModal.tsx:135 |
| botão ou clique | Botao: Registrar o retorno [onClick={() => { setErro(''); setPasso('retorno'); }}] | TerceirosOrdemModal.tsx:139 | podeMexer && enviada | TerceirosOrdemModal.tsx:136 |
| botão ou clique | Botao: Alterar [onClick={() => { setErro(''); setPasso('editar'); }}] | TerceirosOrdemModal.tsx:140 | podeMexer && ativa | TerceirosOrdemModal.tsx:137 |
| botão ou clique | Botao: Incluir serviços [onClick={() => { setErro(''); setPasso('incluir'); }}] | TerceirosOrdemModal.tsx:141 | podeMexer && montada | TerceirosOrdemModal.tsx:138 |
| botão ou clique | Botao: Tirar os marcados ` (${marcadas.length})` [onClick={tirarOsMarcados}] | TerceirosOrdemModal.tsx:142 | podeMexer && montada E disabled={ocupado \|\| marcadas.length === 0} | TerceirosOrdemModal.tsx:139 |
| botão ou clique | Botao: Imprimir a ordem [onClick={imprimirOrdem}] | TerceirosOrdemModal.tsx:143 | ordem.status !== 'cancelada' | TerceirosOrdemModal.tsx:140 |
| botão ou clique | Botao: Imprimir contrato [onClick={imprimirContrato}] | TerceirosOrdemModal.tsx:144 | ordem.status !== 'cancelada' | TerceirosOrdemModal.tsx:141 |
| botão ou clique | Botao: Cancelar a ordem [onClick={cancelar}] | TerceirosOrdemModal.tsx:145 | podeMexer && montada E disabled={ocupado} | TerceirosOrdemModal.tsx:142 |
| aviso ou selo | Motivo do cancelamento: | TerceirosOrdemModal.tsx:162 | ordem.status === 'cancelada' && ordem.cancelado_motivo | TerceirosOrdemModal.tsx:159 |
| link | (sem texto) | TerceirosOrdemModal.tsx:173 | (ordem.copias \|\| []).length > 0 | TerceirosOrdemModal.tsx:170 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosOrdemModal.tsx:201 | erro | TerceirosOrdemModal.tsx:198 |
| campo | input "Marcar todos os serviços" | TerceirosOrdemModal.tsx:205 | podeMexer && montada | TerceirosOrdemModal.tsx:202 |
| coluna | "Marcar" | TerceirosOrdemModal.tsx:212 | podeMexer && montada | TerceirosOrdemModal.tsx:209 |
| coluna | Nº | TerceirosOrdemModal.tsx:212 | sempre | TerceirosOrdemModal.tsx:209 |
| coluna | Ligação | TerceirosOrdemModal.tsx:212 | sempre | TerceirosOrdemModal.tsx:209 |
| coluna | Peças | TerceirosOrdemModal.tsx:212 | sempre | TerceirosOrdemModal.tsx:209 |
| coluna | Situação | TerceirosOrdemModal.tsx:212 | sempre | TerceirosOrdemModal.tsx:209 |
| coluna | Valor | TerceirosOrdemModal.tsx:212 | verValor | TerceirosOrdemModal.tsx:209 |
| coluna | Ações | TerceirosOrdemModal.tsx:212 | sempre | TerceirosOrdemModal.tsx:209 |
| botão ou clique | tr: — realizado · [onClick={() => aoAbrirServico(s)}] | TerceirosOrdemModal.tsx:218 | sempre | TerceirosOrdemModal.tsx:215 |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | TerceirosOrdemModal.tsx:219 | podeMexer && montada | TerceirosOrdemModal.tsx:216 |
| campo | input {`Marcar o serviço ${s.numero}`} | TerceirosOrdemModal.tsx:219 | podeMexer && montada | TerceirosOrdemModal.tsx:216 |
| aviso ou selo | <Tag> | TerceirosOrdemModal.tsx:223 | sempre | TerceirosOrdemModal.tsx:220 |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | TerceirosOrdemModal.tsx:225 | sempre | TerceirosOrdemModal.tsx:222 |
| menu | {`Ações do serviço ${s.numero}`} | TerceirosOrdemModal.tsx:226 | sempre | TerceirosOrdemModal.tsx:223 |
| item de menu | 'Abrir o serviço' | TerceirosOrdemModal.tsx:226 | sempre | TerceirosOrdemModal.tsx:223 |
| botão ou clique | Botao: Esconder o histórico Ver o histórico [onClick={() => setHistorico((h: Livre) => ({ ...h, aberto: !h.ab… | TerceirosOrdemModal.tsx:237 | sempre | TerceirosOrdemModal.tsx:234 |
| aviso ou selo | Não foi possível ler o histórico da ordem ( ). | TerceirosOrdemModal.tsx:241 | historico.aberto E historico.erro | TerceirosOrdemModal.tsx:238 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | TerceirosOrdemModal.tsx:258 | sempre | TerceirosOrdemModal.tsx:267 |
| janela ou peça | ModalEnviarOrdem: [onClose={() => setPasso(null)}] | TerceirosOrdemModal.tsx:264 | passo === 'enviar' | TerceirosOrdemModal.tsx:274 |
| janela ou peça | ModalRetornoDaOrdem: [onClose={() => setPasso(null)}] | TerceirosOrdemModal.tsx:268 | passo === 'retorno' | TerceirosOrdemModal.tsx:278 |
| janela ou peça | ModalEditarOrdem: [onClose={() => setPasso(null)}] | TerceirosOrdemModal.tsx:272 | passo === 'editar' | TerceirosOrdemModal.tsx:282 |
| janela ou peça | ModalIncluirNaOrdem: [onClose={() => setPasso(null)}] | TerceirosOrdemModal.tsx:276 | passo === 'incluir' | TerceirosOrdemModal.tsx:286 |

## src/TerceirosOrdemPassos.tsx (61)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosOrdemPassos.tsx:41 | sempre | VisualNovoJanela.tsx:43 |
| botão ou clique | Botao: {`Tirar o arquivo ${f.name}`} [onClick={() => setArquivos((a: File[]) => a.filter((_, j) => j !== …] | TerceirosOrdemPassos.tsx:62 | arquivos.length > 0 E disabled={desabilitado} | TerceirosOrdemPassos.tsx:56 |
| campo | input {id} | TerceirosOrdemPassos.tsx:67 | sempre | TerceirosOrdemPassos.tsx:61 |
| pergunta | e.target.files | TerceirosOrdemPassos.tsx:67 | sempre | TerceirosOrdemPassos.tsx:61 |
| botão ou clique | Botao: Anexar mais arquivos Anexar a cópia assinada [onClick={() => ref.current?.click()}] | TerceirosOrdemPassos.tsx:68 | disabled={desabilitado} | TerceirosOrdemPassos.tsx:62 |
| janela | "modal-overlay" | TerceirosOrdemPassos.tsx:114 | sempre | TerceirosOrdemPassos.tsx:108 |
| janela ou peça | CabecalhoDaJanela: [onClose={onClose}] | TerceirosOrdemPassos.tsx:116 | sempre | TerceirosOrdemPassos.tsx:108 |
| campo | select "terc-or-prest" | TerceirosOrdemPassos.tsx:122 | sempre | TerceirosOrdemPassos.tsx:118 |
| campo | input "terc-or-envio" | TerceirosOrdemPassos.tsx:129 | sempre | TerceirosOrdemPassos.tsx:125 |
| campo | input "terc-or-ret" | TerceirosOrdemPassos.tsx:132 | sempre | TerceirosOrdemPassos.tsx:128 |
| campo | input "Ex.: cor RAL 9005, cuidar do vidro" | TerceirosOrdemPassos.tsx:136 | sempre | TerceirosOrdemPassos.tsx:132 |
| aviso ou selo | 1 serviço não tem `${semPecas} serviços não têm` peças listadas: a relação impressa sai com a linha "(sem peç… | TerceirosOrdemPassos.tsx:140 | semPecas > 0 | TerceirosOrdemPassos.tsx:136 |
| aviso ou selo | 1 serviço já estava agendado `${jaAgendados.length} serviços já estavam agendados` : entram na ordem com o pr… | TerceirosOrdemPassos.tsx:141 | jaAgendados.length > 0 | TerceirosOrdemPassos.tsx:137 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosOrdemPassos.tsx:142 | erro | TerceirosOrdemPassos.tsx:138 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosOrdemPassos.tsx:145 | sempre | TerceirosOrdemPassos.tsx:111 |
| botão ou clique | Botao: Montando… Montar a ordem [onClick={gravar}] | TerceirosOrdemPassos.tsx:146 | disabled={ocupado} | TerceirosOrdemPassos.tsx:110 |
| janela | "modal-overlay" | TerceirosOrdemPassos.tsx:186 | sempre | TerceirosOrdemPassos.tsx:177 |
| janela ou peça | CabecalhoDaJanela: [onClose={onClose}] | TerceirosOrdemPassos.tsx:188 | sempre | TerceirosOrdemPassos.tsx:177 |
| campo | input "terc-en-dia" | TerceirosOrdemPassos.tsx:197 | sempre | TerceirosOrdemPassos.tsx:190 |
| campo | input "terc-en-ret" | TerceirosOrdemPassos.tsx:200 | sempre | TerceirosOrdemPassos.tsx:193 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosOrdemPassos.tsx:204 | erro | TerceirosOrdemPassos.tsx:197 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosOrdemPassos.tsx:207 | sempre | TerceirosOrdemPassos.tsx:180 |
| botão ou clique | Botao: Enviando… Enviar as peças [onClick={gravar}] | TerceirosOrdemPassos.tsx:208 | disabled={ocupado} | TerceirosOrdemPassos.tsx:179 |
| pergunta | `Fechar a ordem ${ordem.numero}?\n\nOs ${servicos.length} serviços serão dados como realizados em ${diaComple… | TerceirosOrdemPassos.tsx:240 | sempre | TerceirosOrdemPassos.tsx:228 |
| janela | "modal-overlay" | TerceirosOrdemPassos.tsx:249 | sempre | TerceirosOrdemPassos.tsx:237 |
| janela ou peça | CabecalhoDaJanela: [onClose={onClose}] | TerceirosOrdemPassos.tsx:251 | sempre | TerceirosOrdemPassos.tsx:237 |
| campo | input "terc-rt-dia" | TerceirosOrdemPassos.tsx:256 | sempre | TerceirosOrdemPassos.tsx:246 |
| campo | input "0,00" | TerceirosOrdemPassos.tsx:259 | sempre | TerceirosOrdemPassos.tsx:249 |
| coluna | Nº | TerceirosOrdemPassos.tsx:265 | sempre | TerceirosOrdemPassos.tsx:255 |
| coluna | Ligação | TerceirosOrdemPassos.tsx:265 | sempre | TerceirosOrdemPassos.tsx:255 |
| coluna | Peças | TerceirosOrdemPassos.tsx:265 | sempre | TerceirosOrdemPassos.tsx:255 |
| coluna | Combinado | TerceirosOrdemPassos.tsx:265 | veV | TerceirosOrdemPassos.tsx:255 |
| coluna | Valor final (R$) * | TerceirosOrdemPassos.tsx:265 | sempre | TerceirosOrdemPassos.tsx:255 |
| campo | input "0,00" | TerceirosOrdemPassos.tsx:273 | sempre | TerceirosOrdemPassos.tsx:263 |
| campo | input "Ex.: 2 peças voltaram com bolha, o prestador refaz" | TerceirosOrdemPassos.tsx:282 | sempre | TerceirosOrdemPassos.tsx:272 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosOrdemPassos.tsx:284 | erro | TerceirosOrdemPassos.tsx:274 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosOrdemPassos.tsx:287 | sempre | TerceirosOrdemPassos.tsx:240 |
| botão ou clique | Botao: Fechando… Fechar a ordem [onClick={gravar}] | TerceirosOrdemPassos.tsx:288 | disabled={ocupado} | TerceirosOrdemPassos.tsx:239 |
| janela | "modal-overlay" | TerceirosOrdemPassos.tsx:349 | sempre | TerceirosOrdemPassos.tsx:334 |
| janela ou peça | CabecalhoDaJanela: [onClose={onClose}] | TerceirosOrdemPassos.tsx:351 | sempre | TerceirosOrdemPassos.tsx:334 |
| campo | select "terc-ed-prest" | TerceirosOrdemPassos.tsx:355 | disabled={!montada} | TerceirosOrdemPassos.tsx:342 |
| campo | input "terc-ed-envio" | TerceirosOrdemPassos.tsx:361 | disabled={!montada} | TerceirosOrdemPassos.tsx:348 |
| campo | input "terc-ed-ret" | TerceirosOrdemPassos.tsx:364 | sempre | TerceirosOrdemPassos.tsx:351 |
| campo | input "terc-ed-obs" | TerceirosOrdemPassos.tsx:367 | sempre | TerceirosOrdemPassos.tsx:354 |
| campo | input {`Manter ${c.nome}`} | TerceirosOrdemPassos.tsx:375 | !montada E disabled={ocupado} | TerceirosOrdemPassos.tsx:362 |
| link | (sem texto) | TerceirosOrdemPassos.tsx:376 | !montada | TerceirosOrdemPassos.tsx:363 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosOrdemPassos.tsx:384 | erro | TerceirosOrdemPassos.tsx:371 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosOrdemPassos.tsx:387 | sempre | TerceirosOrdemPassos.tsx:337 |
| botão ou clique | Botao: Gravando… Salvar [onClick={gravar}] | TerceirosOrdemPassos.tsx:388 | disabled={ocupado} | TerceirosOrdemPassos.tsx:402 |
| janela | "modal-overlay" | TerceirosOrdemPassos.tsx:418 | sempre | TerceirosOrdemPassos.tsx:400 |
| janela ou peça | CabecalhoDaJanela: [onClose={onClose}] | TerceirosOrdemPassos.tsx:420 | sempre | TerceirosOrdemPassos.tsx:400 |
| aviso ou selo | Não há outro serviço esperando uma ordem para este prestador. | TerceirosOrdemPassos.tsx:424 | candidatos.length === 0 | TerceirosOrdemPassos.tsx:408 |
| coluna | "Marcar" | TerceirosOrdemPassos.tsx:428 | NÃO (candidatos.length === 0) | TerceirosOrdemPassos.tsx:412 |
| coluna | Nº | TerceirosOrdemPassos.tsx:428 | NÃO (candidatos.length === 0) | TerceirosOrdemPassos.tsx:412 |
| coluna | Ligação | TerceirosOrdemPassos.tsx:428 | NÃO (candidatos.length === 0) | TerceirosOrdemPassos.tsx:412 |
| coluna | Peças | TerceirosOrdemPassos.tsx:428 | NÃO (candidatos.length === 0) | TerceirosOrdemPassos.tsx:412 |
| coluna | Situação | TerceirosOrdemPassos.tsx:428 | NÃO (candidatos.length === 0) | TerceirosOrdemPassos.tsx:412 |
| campo | input {`Marcar o serviço ${s.numero}`} | TerceirosOrdemPassos.tsx:432 | NÃO (candidatos.length === 0) | TerceirosOrdemPassos.tsx:416 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosOrdemPassos.tsx:443 | erro | TerceirosOrdemPassos.tsx:427 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosOrdemPassos.tsx:446 | sempre | TerceirosOrdemPassos.tsx:403 |
| botão ou clique | Botao: Incluindo… `Incluir ${marcados.size \|\| ''} na ordem` [onClick={gravar}] | TerceirosOrdemPassos.tsx:447 | disabled={ocupado \|\| candidatos.length === 0} | TerceirosOrdemPassos.tsx:402 |

## src/TerceirosOrdensTela.tsx (31)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as ordens de serviço ( ). A lista abaixo é a da última leitura que deu certo. Nada foi c… | TerceirosOrdensTela.tsx:67 | erro | TerceirosOrdensTela.tsx:144 |
| botão ou clique | Botao: Tentar de novo [onClick={aoRecarregar}] | TerceirosOrdensTela.tsx:67 | erro | TerceirosOrdensTela.tsx:144 |
| aviso ou selo | Nenhum tipo de serviço está marcado para a ordem em lote. O Admin marca o tipo (por exemplo, "Pintura eletros… | TerceirosOrdensTela.tsx:75 | !algumTipoComOrdem | TerceirosOrdensTela.tsx:74 |
| campo | input "Marcar todos os serviços" | TerceirosOrdensTela.tsx:85 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) E podeMexer | TerceirosOrdensTela.tsx:84 |
| botão ou clique | Botao: Montar ordem ` com ${escolhidos.length}` [onClick={() => aoMontar(escolhidos)}] | TerceirosOrdensTela.tsx:89 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) E podeMexer E disabled={escolhidos.length === 0} | TerceirosOrdensTela.tsx:88 |
| coluna | "Marcar" | TerceirosOrdensTela.tsx:96 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) E podeMexer | TerceirosOrdensTela.tsx:95 |
| coluna | Nº | TerceirosOrdensTela.tsx:96 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) | TerceirosOrdensTela.tsx:95 |
| coluna | Ligação | TerceirosOrdensTela.tsx:96 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) | TerceirosOrdensTela.tsx:95 |
| coluna | Peças | TerceirosOrdensTela.tsx:96 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) | TerceirosOrdensTela.tsx:95 |
| coluna | Prestador | TerceirosOrdensTela.tsx:96 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) | TerceirosOrdensTela.tsx:95 |
| coluna | Dia | TerceirosOrdensTela.tsx:96 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) | TerceirosOrdensTela.tsx:95 |
| coluna | Situação | TerceirosOrdensTela.tsx:96 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) | TerceirosOrdensTela.tsx:95 |
| botão ou clique | tr: — Sem prestador [onClick={() => aoAbrirServico(s)}] | TerceirosOrdensTela.tsx:101 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) | TerceirosOrdensTela.tsx:100 |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | TerceirosOrdensTela.tsx:102 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) E podeMexer | TerceirosOrdensTela.tsx:101 |
| campo | input {`Marcar o serviço ${s.numero}`} | TerceirosOrdensTela.tsx:102 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) E podeMexer | TerceirosOrdensTela.tsx:101 |
| aviso ou selo | <Tag> | TerceirosOrdensTela.tsx:108 | NÃO (!algumTipoComOrdem) E NÃO (candidatos.length === 0) | TerceirosOrdensTela.tsx:107 |
| aba ou filtro | Chips {SITUACOES.map(x => ({ ...x, contagem: ordens.filter((o: OrdemDeServico) => passaNaSituacao(o, x.id)).l… | TerceirosOrdensTela.tsx:122 | sempre | TerceirosOrdensTela.tsx:138 |
| campo | input "Número da ordem, prestador…" | TerceirosOrdensTela.tsx:125 | sempre | TerceirosOrdensTela.tsx:137 |
| coluna | Ordem | TerceirosOrdensTela.tsx:133 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:167 |
| coluna | Prestador | TerceirosOrdensTela.tsx:133 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:167 |
| coluna | Situação | TerceirosOrdensTela.tsx:133 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:167 |
| coluna | Serviços | TerceirosOrdensTela.tsx:133 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:167 |
| coluna | Envio | TerceirosOrdensTela.tsx:133 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:167 |
| coluna | Retorno | TerceirosOrdensTela.tsx:133 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:167 |
| coluna | Ações | TerceirosOrdensTela.tsx:133 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:167 |
| botão ou clique | tr: Prestador removido Retorno atrasado — montada (previsto) enviada (previsto) [onClick={() => aoAbrirOrdem(… | TerceirosOrdensTela.tsx:140 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:174 |
| aviso ou selo | <Selo familia={familiaDaOrdem(o.status)}> | TerceirosOrdensTela.tsx:145 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:180 |
| aviso ou selo | Retorno atrasado | TerceirosOrdensTela.tsx:146 | NÃO (lista.length === 0) E atrasada | TerceirosOrdensTela.tsx:180 |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | TerceirosOrdensTela.tsx:152 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:186 |
| menu | {`Ações da ordem ${o.numero}`} | TerceirosOrdensTela.tsx:153 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:187 |
| item de menu | 'Abrir a ordem' | TerceirosOrdensTela.tsx:153 | NÃO (lista.length === 0) | TerceirosOrdensTela.tsx:187 |

## src/TerceirosPagamentoLote.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {rotulo} | TerceirosPagamentoLote.tsx:21 | sempre | TerceirosPagamentoLote.tsx:21 |
| botão ou clique | Botao: Pedir pagamento dos marcados [onClick={() => aoPedir(r.servicos)}] | TerceirosPagamentoLote.tsx:44 | disabled={!!r.motivo} | TerceirosPagamentoLote.tsx:44 |
| botão ou clique | Botao: Limpar [onClick={aoLimpar}] | TerceirosPagamentoLote.tsx:47 | sempre | TerceirosPagamentoLote.tsx:47 |

## src/TerceirosPagamentoTela.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `O pagamento foi pedido, mas não foi possível anexar estes arquivos:\n\n${a.falhas.join('\n')}\n\nAvise o Fin… | TerceirosPagamentoTela.tsx:57 | se arquivos.length E se a.falhas.length | TerceirosPagamentoTela.tsx:58 |
| mensagem | `Atenção: o pedido ${r.dados.numero} foi feito, mas o total não bate com a nota ${notaDoFechamento.numero}. A… | TerceirosPagamentoTela.tsx:61 | se notaDoFechamento && Math.round(r.dados.total * 100) !== Math.round(notaDoFechamento.total * 100) | TerceirosPagamentoTela.tsx:62 |
| janela | "modal-overlay" | TerceirosPagamentoTela.tsx:66 | sempre | TerceirosPagamentoTela.tsx:67 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosPagamentoTela.tsx:70 | sempre | TerceirosPagamentoTela.tsx:67 |
| campo | input "Anexar a nota fiscal ao pedido" | TerceirosPagamentoTela.tsx:93 | sempre | TerceirosPagamentoTela.tsx:93 |
| campo | input "Anexar outros arquivos ao pedido" | TerceirosPagamentoTela.tsx:102 | sempre | TerceirosPagamentoTela.tsx:102 |
| botão ou clique | Botao: {`Tirar ${a.arquivo.name} da lista`} [onClick={() => setArquivos(l => l.filter((_, j) => j !== i))}] | TerceirosPagamentoTela.tsx:114 | arquivos.length > 0 E disabled={ocupado} | TerceirosPagamentoTela.tsx:114 |
| campo | input "terc-pg-fav" | TerceirosPagamentoTela.tsx:120 | sempre | TerceirosPagamentoTela.tsx:120 |
| campo | input "só números" | TerceirosPagamentoTela.tsx:123 | sempre | TerceirosPagamentoTela.tsx:123 |
| campo | input "terc-pg-venc" | TerceirosPagamentoTela.tsx:127 | sempre | TerceirosPagamentoTela.tsx:127 |
| aba ou filtro | Chips {TIPOS_DE_CUSTO} | TerceirosPagamentoTela.tsx:131 | sempre | TerceirosPagamentoTela.tsx:131 |
| aba ou filtro | Chips {FORMAS_DE_PAGAMENTO} | TerceirosPagamentoTela.tsx:134 | sempre | TerceirosPagamentoTela.tsx:134 |
| campo | input "Chave Pix, linha digitável do boleto, banco e conta…" | TerceirosPagamentoTela.tsx:137 | sempre | TerceirosPagamentoTela.tsx:137 |
| campo | input "O número da nota que o prestador emitiu" | TerceirosPagamentoTela.tsx:140 | sempre | TerceirosPagamentoTela.tsx:140 |
| campo | input "Combinado com o prestador…" | TerceirosPagamentoTela.tsx:144 | sempre | TerceirosPagamentoTela.tsx:144 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosPagamentoTela.tsx:146 | erro | TerceirosPagamentoTela.tsx:146 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosPagamentoTela.tsx:149 | sempre | TerceirosPagamentoTela.tsx:70 |
| botão ou clique | Botao: Pedindo… Pedir ao Financeiro [onClick={gravar}] | TerceirosPagamentoTela.tsx:150 | disabled={ocupado} | TerceirosPagamentoTela.tsx:69 |
| aviso ou selo | Pago | TerceirosPagamentoTela.tsx:178 | pagos.length > 0 | TerceirosPagamentoTela.tsx:174 |
| aviso ou selo | Pagamento pedido | TerceirosPagamentoTela.tsx:179 | pedidos.length > 0 | TerceirosPagamentoTela.tsx:175 |
| aviso ou selo | Pagamento pedido, situação não lida | TerceirosPagamentoTela.tsx:180 | duvida.length > 0 | TerceirosPagamentoTela.tsx:175 |
| aviso ou selo | A pagar Pagamento ainda não pedido | TerceirosPagamentoTela.tsx:181 | pediveis.length > 0 | TerceirosPagamentoTela.tsx:176 |
| botão ou clique | Botao: Pedir pagamento ` (${pediveis.length} serviços)` ` · ${reaisDoServico(somaDosValoresFinais(pediveis))}… | TerceirosPagamentoTela.tsx:191 | pediveis.length > 0 && aoPedir E motivo === null | TerceirosPagamentoTela.tsx:186 |

## src/TerceirosPecas.tsx (1)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | {s.title} | TerceirosPecas.tsx:42 | sempre | TerceirosPecas.tsx:43 |

## src/TerceirosPrestadores.tsx (39)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | TerceirosPrestadores.tsx:55 | sempre | TerceirosPrestadores.tsx:57 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosPrestadores.tsx:59 | sempre | TerceirosPrestadores.tsx:57 |
| campo | input "Como o pessoal o conhece" | TerceirosPrestadores.tsx:64 | sempre | TerceirosPrestadores.tsx:65 |
| campo | SelectMultiplo "Escolha um ou mais…" | TerceirosPrestadores.tsx:67 | sempre | TerceirosPrestadores.tsx:68 |
| campo | input "terc-p-contato" | TerceirosPrestadores.tsx:70 | sempre | TerceirosPrestadores.tsx:71 |
| campo | CampoTelefone "terc-p-tel" | TerceirosPrestadores.tsx:72 | sempre | TerceirosPrestadores.tsx:73 |
| campo | input "contato@empresa.com.br" | TerceirosPrestadores.tsx:74 | sempre | TerceirosPrestadores.tsx:75 |
| campo | input "terc-p-razao" | TerceirosPrestadores.tsx:76 | sempre | TerceirosPrestadores.tsx:77 |
| campo | input "00.000.000/0000-00" | TerceirosPrestadores.tsx:78 | sempre | TerceirosPrestadores.tsx:79 |
| campo | CampoCep "terc-p-cep" | TerceirosPrestadores.tsx:80 | sempre | TerceirosPrestadores.tsx:81 |
| campo | input "terc-p-rua" | TerceirosPrestadores.tsx:83 | sempre | TerceirosPrestadores.tsx:84 |
| campo | input "terc-p-num" | TerceirosPrestadores.tsx:85 | sempre | TerceirosPrestadores.tsx:86 |
| campo | input "terc-p-comp" | TerceirosPrestadores.tsx:87 | sempre | TerceirosPrestadores.tsx:88 |
| campo | input "terc-p-bairro" | TerceirosPrestadores.tsx:89 | sempre | TerceirosPrestadores.tsx:90 |
| campo | input "terc-p-cidade" | TerceirosPrestadores.tsx:91 | sempre | TerceirosPrestadores.tsx:92 |
| campo | input "SC" | TerceirosPrestadores.tsx:93 | sempre | TerceirosPrestadores.tsx:94 |
| campo | textarea "Horário de atendimento, prazo costumeiro, quem atende, se busca o carro…" | TerceirosPrestadores.tsx:95 | sempre | TerceirosPrestadores.tsx:96 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosPrestadores.tsx:97 | erro | TerceirosPrestadores.tsx:98 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosPrestadores.tsx:100 | sempre | TerceirosPrestadores.tsx:60 |
| botão ou clique | Botao: Salvando… Salvar Cadastrar [onClick={salvar}] | TerceirosPrestadores.tsx:101 | disabled={ocupado} | TerceirosPrestadores.tsx:59 |
| pergunta | `Desativar o prestador "${p.nome}"?\n\nEle deixa de aparecer para escolher em serviços novos.${n ? (n === 1 ?… | TerceirosPrestadores.tsx:129 | !ativo | TerceirosPrestadores.tsx:125 |
| botão ou clique | Botao: Cadastrar prestador [onClick={() => setModal({})}] | TerceirosPrestadores.tsx:144 | podeCadastrar | TerceirosPrestadores.tsx:180 |
| campo | input "Nome, CNPJ, contato, cidade, serviço…" | TerceirosPrestadores.tsx:149 | sempre | TerceirosPrestadores.tsx:182 |
| campo | select "Filtrar por tipo de serviço" | TerceirosPrestadores.tsx:151 | sempre | TerceirosPrestadores.tsx:182 |
| aba ou filtro | Chips {[{ id: 'ativos', rotulo: 'Ativos' }, { id: 'inativos', rotulo: 'Inativos' }, { id: 'todos', rotulo: 'T… | TerceirosPrestadores.tsx:155 | sempre | TerceirosPrestadores.tsx:186 |
| aviso ou selo | Não foi possível ler os prestadores ( ). A lista abaixo pode estar desatualizada ou incompleta. | TerceirosPrestadores.tsx:162 | erro | TerceirosPrestadores.tsx:192 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosPrestadores.tsx:163 | aviso | TerceirosPrestadores.tsx:193 |
| coluna | Prestador | TerceirosPrestadores.tsx:166 | sempre | TerceirosPrestadores.tsx:205 |
| coluna | CNPJ / CPF | TerceirosPrestadores.tsx:166 | sempre | TerceirosPrestadores.tsx:205 |
| coluna | Contato | TerceirosPrestadores.tsx:166 | sempre | TerceirosPrestadores.tsx:205 |
| coluna | Cidade | TerceirosPrestadores.tsx:166 | sempre | TerceirosPrestadores.tsx:205 |
| coluna | Serviços que faz | TerceirosPrestadores.tsx:166 | sempre | TerceirosPrestadores.tsx:205 |
| coluna | Pedidos | TerceirosPrestadores.tsx:166 | sempre | TerceirosPrestadores.tsx:205 |
| coluna | Ações | TerceirosPrestadores.tsx:166 | podeCadastrar | TerceirosPrestadores.tsx:205 |
| aviso ou selo | Inativo | TerceirosPrestadores.tsx:173 | !p.ativo | TerceirosPrestadores.tsx:136 |
| botão ou clique | Botao: {`Editar ${p.nome}`} [onClick={() => setModal({ prestador: p })}] | TerceirosPrestadores.tsx:183 | podeCadastrar | TerceirosPrestadores.tsx:222 |
| botão ou clique | Botao: {`Desativar ${p.nome}`} [onClick={() => mudarAtivo(p, false)}] | TerceirosPrestadores.tsx:185 | podeCadastrar E p.ativo | TerceirosPrestadores.tsx:224 |
| botão ou clique | Botao: {`Reativar ${p.nome}`} [onClick={() => mudarAtivo(p, true)}] | TerceirosPrestadores.tsx:186 | podeCadastrar E NÃO (p.ativo) | TerceirosPrestadores.tsx:225 |
| janela ou peça | ModalPrestador: [onClose={() => setModal(null)}] | TerceirosPrestadores.tsx:203 | modal | TerceirosPrestadores.tsx:243 |

## src/TerceirosQuadro.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| arrastar | div: : Sem prestador ` · ${s.solicitante_perfil}` [onDragStart={e => { e.dataTransfer.setData('text/plain', s… | TerceirosQuadro.tsx:44 | sempre | TerceirosQuadro.tsx:47 |
| menu | {`Ações do serviço ${s.numero}`} | TerceirosQuadro.tsx:52 | sempre | TerceirosQuadro.tsx:55 |
| aviso ou selo | <SelosDoServico selos={selos} /> | TerceirosQuadro.tsx:62 | selos.length > 0 | TerceirosQuadro.tsx:57 |
| arrastar | div: carros : `Ordem ${base.ordem_numero \|\| 'de serviço'}` `Venda ${base.venda_base}` Sem prestador `${base… | TerceirosQuadro.tsx:90 | sempre | TerceirosQuadro.tsx:93 |
| menu | {`Ações dos ${servicos.length} serviços`} | TerceirosQuadro.tsx:98 | sempre | TerceirosQuadro.tsx:100 |
| aviso ou selo | <SelosDoServico selos={selos} /> | TerceirosQuadro.tsx:109 | selos.length > 0 | TerceirosQuadro.tsx:102 |
| mensagem | barrado.porque \|\| 'Não dá para levar este cartão para essa coluna.' | TerceirosQuadro.tsx:139 | se barrado | TerceirosQuadro.tsx:143 |
| mensagem | 'Os carros deste cartão não fazem o mesmo passo até essa coluna. Abra o cartão e mova os carros um a um.' | TerceirosQuadro.tsx:141 | se !caminhos.every(c => c.movimento!.acao === acao) | TerceirosQuadro.tsx:145 |
| arrastar | section: grupo [onDragOver={e => { e.preventDefault(); if (soltarEm !== col.id) setSol… onDrop={e => soltar(e… | TerceirosQuadro.tsx:154 | sempre | TerceirosQuadro.tsx:158 |

## src/TerceirosRelatorioTela.tsx (55)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | TerceirosRelatorioTela.tsx:64 | sempre | TerceirosRelatorioTela.tsx:64 |
| mensagem | `Planilha ${nome} gerada.` | TerceirosRelatorioTela.tsx:65 | sempre | TerceirosRelatorioTela.tsx:65 |
| mensagem | `Não foi possível gerar a planilha: ${e?.message \|\| e}` | TerceirosRelatorioTela.tsx:68 | sempre | TerceirosRelatorioTela.tsx:69 |
| impressão ou planilha | imprimirRelatorio | TerceirosRelatorioTela.tsx:73 | sempre | TerceirosRelatorioTela.tsx:74 |
| mensagem | MENSAGEM_JANELA_BLOQUEADA | TerceirosRelatorioTela.tsx:73 | se !imprimirRelatorio(resumo, verValor, currentUser?.nome \|\| '') | TerceirosRelatorioTela.tsx:74 |
| botão ou clique | Botao: "Mês anterior" [onClick={() => setMes(somarMeses(mes, -1))}] | TerceirosRelatorioTela.tsx:82 | sempre | TerceirosRelatorioTela.tsx:83 |
| botão ou clique | Botao: "Mês seguinte" [onClick={() => setMes(somarMeses(mes, 1))}] | TerceirosRelatorioTela.tsx:84 | disabled={mes >= mesDeHoje} | TerceirosRelatorioTela.tsx:85 |
| botão ou clique | Botao: Este mês [onClick={() => setMes(mesDeHoje)}] | TerceirosRelatorioTela.tsx:85 | disabled={mes === mesDeHoje} | TerceirosRelatorioTela.tsx:86 |
| botão ou clique | Botao: Atualizar [onClick={() => carregar(mes)}] | TerceirosRelatorioTela.tsx:88 | disabled={carregando} | TerceirosRelatorioTela.tsx:89 |
| botão ou clique | Botao: Baixar planilha [onClick={baixar}] | TerceirosRelatorioTela.tsx:89 | disabled={!resumo \|\| nadaNoMes} | TerceirosRelatorioTela.tsx:90 |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | TerceirosRelatorioTela.tsx:90 | disabled={!resumo} | TerceirosRelatorioTela.tsx:91 |
| aviso ou selo | Não foi possível ler os serviços de ( ). Os números abaixo são os da última leitura que deu certo. Nada foi c… | TerceirosRelatorioTela.tsx:99 | leitura.erro | TerceirosRelatorioTela.tsx:100 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregar(mes)}] | TerceirosRelatorioTela.tsx:99 | leitura.erro | TerceirosRelatorioTela.tsx:100 |
| aviso ou selo | Não foi possível conferir a situação dos pagamentos pedidos ao Financeiro ( ). `${plural(t.naoConferidos, 'se… | TerceirosRelatorioTela.tsx:109 | resumo E leitura.erroDosPagamentos | TerceirosRelatorioTela.tsx:110 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregar(mes)}] | TerceirosRelatorioTela.tsx:109 | resumo E leitura.erroDosPagamentos | TerceirosRelatorioTela.tsx:110 |
| aviso ou selo | serviço agendado em mês anterior segue serviços agendados em meses anteriores seguem sem baixa e não entra en… | TerceirosRelatorioTela.tsx:114 | resumo E t.anteriores > 0 | TerceirosRelatorioTela.tsx:115 |
| aviso ou selo | Nenhum serviço foi dado como realizado nem está agendado em . | TerceirosRelatorioTela.tsx:121 | resumo E nadaNoMes | TerceirosRelatorioTela.tsx:122 |
| coluna | Prestador | TerceirosRelatorioTela.tsx:139 | resumo E NÃO (nadaNoMes) | TerceirosRelatorioTela.tsx:139 |
| coluna | Realizados | TerceirosRelatorioTela.tsx:139 | resumo E NÃO (nadaNoMes) | TerceirosRelatorioTela.tsx:139 |
| coluna | Combinado | TerceirosRelatorioTela.tsx:140 | resumo E NÃO (nadaNoMes) E verValor | TerceirosRelatorioTela.tsx:140 |
| coluna | Cobrado | TerceirosRelatorioTela.tsx:140 | resumo E NÃO (nadaNoMes) E verValor | TerceirosRelatorioTela.tsx:140 |
| coluna | Diferença | TerceirosRelatorioTela.tsx:140 | resumo E NÃO (nadaNoMes) E verValor | TerceirosRelatorioTela.tsx:140 |
| coluna | Pedido (aberto) | TerceirosRelatorioTela.tsx:140 | resumo E NÃO (nadaNoMes) E verValor | TerceirosRelatorioTela.tsx:140 |
| coluna | Pago | TerceirosRelatorioTela.tsx:140 | resumo E NÃO (nadaNoMes) E verValor | TerceirosRelatorioTela.tsx:140 |
| coluna | A pedir | TerceirosRelatorioTela.tsx:140 | resumo E NÃO (nadaNoMes) E verValor | TerceirosRelatorioTela.tsx:140 |
| coluna | Ainda a fazer | TerceirosRelatorioTela.tsx:141 | resumo E NÃO (nadaNoMes) | TerceirosRelatorioTela.tsx:141 |
| botão ou clique | Botao: {aberto ? 'Esconder os serviços' : 'Ver os serviços deste prestador'} [onClick={() => alternar(l.chave… | TerceirosRelatorioTela.tsx:152 | resumo E NÃO (nadaNoMes) | TerceirosRelatorioTela.tsx:152 |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | TerceirosRelatorioTela.tsx:163 | resumo E NÃO (nadaNoMes) E verValor E l.aPedir > 0 | TerceirosRelatorioTela.tsx:162 |
| coluna | Tipo de serviço | TerceirosRelatorioTela.tsx:200 | resumo E NÃO (nadaNoMes) | TerceirosRelatorioTela.tsx:199 |
| coluna | Realizados | TerceirosRelatorioTela.tsx:200 | resumo E NÃO (nadaNoMes) | TerceirosRelatorioTela.tsx:199 |
| coluna | Combinado | TerceirosRelatorioTela.tsx:201 | resumo E NÃO (nadaNoMes) E verValor | TerceirosRelatorioTela.tsx:200 |
| coluna | Cobrado | TerceirosRelatorioTela.tsx:201 | resumo E NÃO (nadaNoMes) E verValor | TerceirosRelatorioTela.tsx:200 |
| coluna | Diferença | TerceirosRelatorioTela.tsx:201 | resumo E NÃO (nadaNoMes) E verValor | TerceirosRelatorioTela.tsx:200 |
| coluna | Ainda a fazer | TerceirosRelatorioTela.tsx:202 | resumo E NÃO (nadaNoMes) | TerceirosRelatorioTela.tsx:201 |
| botão ou clique | Botao: "Abrir o serviço" [onClick={() => aoAbrirServico(s.id)}] | TerceirosRelatorioTela.tsx:231 | sempre | TerceirosRelatorioTela.tsx:230 |
| aviso ou selo | <Selo familia={FAMILIA_DO_PAGAMENTO[pag] \|\| 'neutro'} ponto={false}> | TerceirosRelatorioTela.tsx:239 | verValor | TerceirosRelatorioTela.tsx:238 |
| botão ou clique | Botao: "Abrir o serviço" [onClick={() => aoAbrirServico(s.id)}] | TerceirosRelatorioTela.tsx:247 | sempre | TerceirosRelatorioTela.tsx:246 |
| coluna | Nº | TerceirosRelatorioTela.tsx:259 | dele.realizados.length > 0 | TerceirosRelatorioTela.tsx:258 |
| coluna | Tipo | TerceirosRelatorioTela.tsx:259 | dele.realizados.length > 0 | TerceirosRelatorioTela.tsx:258 |
| coluna | Descrição | TerceirosRelatorioTela.tsx:259 | dele.realizados.length > 0 | TerceirosRelatorioTela.tsx:258 |
| coluna | Realizado em | TerceirosRelatorioTela.tsx:259 | dele.realizados.length > 0 | TerceirosRelatorioTela.tsx:258 |
| coluna | Combinado | TerceirosRelatorioTela.tsx:259 | dele.realizados.length > 0 E verValor | TerceirosRelatorioTela.tsx:258 |
| coluna | Cobrado | TerceirosRelatorioTela.tsx:259 | dele.realizados.length > 0 E verValor | TerceirosRelatorioTela.tsx:258 |
| coluna | Diferença | TerceirosRelatorioTela.tsx:259 | dele.realizados.length > 0 E verValor | TerceirosRelatorioTela.tsx:258 |
| coluna | Pagamento | TerceirosRelatorioTela.tsx:259 | dele.realizados.length > 0 E verValor | TerceirosRelatorioTela.tsx:258 |
| coluna | Nº | TerceirosRelatorioTela.tsx:268 | dele.aFazer.length > 0 | TerceirosRelatorioTela.tsx:267 |
| coluna | Tipo | TerceirosRelatorioTela.tsx:268 | dele.aFazer.length > 0 | TerceirosRelatorioTela.tsx:267 |
| coluna | Descrição | TerceirosRelatorioTela.tsx:268 | dele.aFazer.length > 0 | TerceirosRelatorioTela.tsx:267 |
| coluna | Agendado para | TerceirosRelatorioTela.tsx:268 | dele.aFazer.length > 0 | TerceirosRelatorioTela.tsx:267 |
| coluna | Combinado | TerceirosRelatorioTela.tsx:268 | dele.aFazer.length > 0 E verValor | TerceirosRelatorioTela.tsx:267 |
| coluna | Nº | TerceirosRelatorioTela.tsx:277 | dele.anteriores.length > 0 | TerceirosRelatorioTela.tsx:276 |
| coluna | Tipo | TerceirosRelatorioTela.tsx:277 | dele.anteriores.length > 0 | TerceirosRelatorioTela.tsx:276 |
| coluna | Descrição | TerceirosRelatorioTela.tsx:277 | dele.anteriores.length > 0 | TerceirosRelatorioTela.tsx:276 |
| coluna | Agendado para | TerceirosRelatorioTela.tsx:277 | dele.anteriores.length > 0 | TerceirosRelatorioTela.tsx:276 |
| coluna | Combinado | TerceirosRelatorioTela.tsx:277 | dele.anteriores.length > 0 E verValor | TerceirosRelatorioTela.tsx:276 |

## src/TerceirosServicoModal.tsx (72)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Nada foi alterado.' | TerceirosServicoModal.tsx:138 | se !Object.keys(dados).length | TerceirosServicoModal.tsx:145 |
| pergunta | `Tirar "${a.nome}" da lista de anexos do serviço ${s.numero}?\n\nO arquivo não é apagado do armazenamento: el… | TerceirosServicoModal.tsx:175 | sempre | TerceirosServicoModal.tsx:182 |
| janela | "modal-overlay" | TerceirosServicoModal.tsx:189 | sempre | TerceirosServicoModal.tsx:356 |
| botão ou clique | Botao: "Copiar o link deste serviço" [onClick={() => copiarLinkDoRegistroComAviso('terceiros', 'servico',…] | TerceirosServicoModal.tsx:194 | sempre | TerceirosServicoModal.tsx:195 |
| link e endereço | copiarLinkDoRegistroComAviso('terceiros', 'servico', s.id, 'do serviço') | TerceirosServicoModal.tsx:194 | sempre | TerceirosServicoModal.tsx:195 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosServicoModal.tsx:195 | sempre | TerceirosServicoModal.tsx:356 |
| aviso ou selo | <Selo familia={col.familia}> | TerceirosServicoModal.tsx:202 | !editando | TerceirosServicoModal.tsx:197 |
| aviso ou selo | <SelosDoServico selos={selos} /> | TerceirosServicoModal.tsx:203 | !editando | TerceirosServicoModal.tsx:197 |
| aviso ou selo | Este serviço está na ordem de serviço ( ). Enquanto a ordem andar, o prestador, o dia, as peças e o resto se … | TerceirosServicoModal.tsx:207 | !editando E emOrdem | TerceirosServicoModal.tsx:209 |
| botão ou clique | Botao: Abrir a ordem [onClick={() => aoAbrirOrdem(s.ordem_id!)}] | TerceirosServicoModal.tsx:207 | !editando E emOrdem E aoAbrirOrdem && s.ordem_id | TerceirosServicoModal.tsx:209 |
| botão ou clique | Botao: [onClick={() => aoMover(m, [s])}] | TerceirosServicoModal.tsx:215 | !editando E movs.length > 0 | TerceirosServicoModal.tsx:217 |
| botão ou clique | Botao: Abrir op a OP a OS [onClick={irParaALigacao}] | TerceirosServicoModal.tsx:246 | !editando E s.ligacao_tipo E (s.ligacao_tipo === 'op' \|\| s.ligacao_tipo === 'os') && s.ligacao_id | TerceirosServicoModal.tsx:248 |
| botão ou clique | Botao: Abrir a ordem [onClick={() => aoAbrirOrdem(s.ordem_id!)}] | TerceirosServicoModal.tsx:262 | !editando E s.ordem_id && !emOrdem E aoAbrirOrdem | TerceirosServicoModal.tsx:264 |
| aviso ou selo | Motivo do cancelamento: | TerceirosServicoModal.tsx:285 | !editando E s.status === 'cancelado' && s.cancelado_motivo | TerceirosServicoModal.tsx:287 |
| link | (sem texto) | TerceirosServicoModal.tsx:303 | !editando E (s.anexos \|\| []).length > 0 | TerceirosServicoModal.tsx:306 |
| botão ou clique | Botao: {`Tirar o anexo ${a.nome}`} [onClick={() => tirarAnexo(a)}] | TerceirosServicoModal.tsx:305 | !editando E (s.anexos \|\| []).length > 0 E podeTirarAnexo(a) E disabled={ocupado} | TerceirosServicoModal.tsx:308 |
| campo | input | TerceirosServicoModal.tsx:313 | !editando | TerceirosServicoModal.tsx:316 |
| botão ou clique | Botao: Anexar arquivos [onClick={() => refArquivo.current?.click()}] | TerceirosServicoModal.tsx:314 | !editando E disabled={ocupado} | TerceirosServicoModal.tsx:317 |
| botão ou clique | Botao: Esconder o histórico Ver o histórico [onClick={() => setHistorico((h) => ({ ...h, aberto: !h.aberto })… | TerceirosServicoModal.tsx:319 | !editando | TerceirosServicoModal.tsx:322 |
| aviso ou selo | Não foi possível ler o histórico do serviço ( ). | TerceirosServicoModal.tsx:323 | !editando E historico.aberto E historico.erro | TerceirosServicoModal.tsx:326 |
| campo | textarea "terc-e-desc" | TerceirosServicoModal.tsx:342 | NÃO (!editando) | TerceirosServicoModal.tsx:369 |
| campo | select "terc-e-onde" | TerceirosServicoModal.tsx:345 | NÃO (!editando) | TerceirosServicoModal.tsx:372 |
| campo | select "terc-e-prest" | TerceirosServicoModal.tsx:351 | NÃO (!editando) | TerceirosServicoModal.tsx:378 |
| campo | input "terc-e-data" | TerceirosServicoModal.tsx:358 | NÃO (!editando) | TerceirosServicoModal.tsx:385 |
| campo | input "0,00" | TerceirosServicoModal.tsx:363 | NÃO (!editando) E verValor | TerceirosServicoModal.tsx:390 |
| campo | input "Peça" | TerceirosServicoModal.tsx:371 | NÃO (!editando) E form.pecas.length > 0 | TerceirosServicoModal.tsx:398 |
| campo | input "Qtd" | TerceirosServicoModal.tsx:372 | NÃO (!editando) E form.pecas.length > 0 | TerceirosServicoModal.tsx:399 |
| botão ou clique | Botao: {`Tirar a peça ${i + 1}`} [onClick={() => setForm((f) => ({ ...f, pecas: f.pecas.filter((_: un…] | TerceirosServicoModal.tsx:373 | NÃO (!editando) E form.pecas.length > 0 | TerceirosServicoModal.tsx:400 |
| botão ou clique | Botao: Adicionar peça [onClick={() => setForm((f) => ({ ...f, pecas: [...f.pecas, { descri…] | TerceirosServicoModal.tsx:378 | NÃO (!editando) | TerceirosServicoModal.tsx:405 |
| campo | textarea "terc-e-obs" | TerceirosServicoModal.tsx:381 | NÃO (!editando) | TerceirosServicoModal.tsx:408 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosServicoModal.tsx:386 | erro | TerceirosServicoModal.tsx:343 |
| botão ou clique | Botao: Cancelar [onClick={() => { setEditando(false); setErro(''); }}] | TerceirosServicoModal.tsx:392 | editando | TerceirosServicoModal.tsx:361 |
| botão ou clique | Botao: Gravando… Salvar alterações [onClick={salvar}] | TerceirosServicoModal.tsx:393 | editando E disabled={ocupado} | TerceirosServicoModal.tsx:360 |
| botão ou clique | Botao: Editar dados [onClick={abrirEdicao}] | TerceirosServicoModal.tsx:398 | NÃO (editando) E podeEditar E disabled={ocupado} | TerceirosServicoModal.tsx:201 |
| botão ou clique | Botao: Montar ordem de serviço [onClick={() => aoMontarOrdem([s])}] | TerceirosServicoModal.tsx:399 | NÃO (editando) E podeMontarOrdem E disabled={ocupado} | TerceirosServicoModal.tsx:202 |
| botão ou clique | Botao: Imprimir contrato [onClick={() => aoImprimir([s])}] | TerceirosServicoModal.tsx:400 | NÃO (editando) E aoImprimir && s.status !== 'cancelado' E disabled={ocupado} | TerceirosServicoModal.tsx:203 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | TerceirosServicoModal.tsx:401 | NÃO (editando) | TerceirosServicoModal.tsx:364 |
| pergunta | `Aplicar esta mudança aos ${marcadas.length} carros marcados?\n\nÉ tudo ou nada: se um deles não puder recebe… | TerceirosServicoModal.tsx:469 | marcadas.length > 1 | TerceirosServicoModal.tsx:479 |
| janela | "modal-overlay" | TerceirosServicoModal.tsx:480 | sempre | TerceirosServicoModal.tsx:603 |
| botão ou clique | Botao: "Copiar o link deste grupo de serviços" [onClick={() => copiarLinkDoRegistroComAviso('terceiros', 'ser… | TerceirosServicoModal.tsx:485 | sempre | TerceirosServicoModal.tsx:491 |
| link e endereço | copiarLinkDoRegistroComAviso('terceiros', 'servico', ids[0], 'do grupo de serviços') | TerceirosServicoModal.tsx:485 | sempre | TerceirosServicoModal.tsx:491 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosServicoModal.tsx:486 | sempre | TerceirosServicoModal.tsx:603 |
| aviso ou selo | Estes serviços estão na ordem de serviço : eles andam juntos, pela ordem. | TerceirosServicoModal.tsx:491 | naOrdem | TerceirosServicoModal.tsx:495 |
| botão ou clique | Botao: Abrir a ordem [onClick={() => aoAbrirOrdem(naOrdem.ordem_id!)}] | TerceirosServicoModal.tsx:491 | naOrdem E aoAbrirOrdem | TerceirosServicoModal.tsx:495 |
| campo | input | TerceirosServicoModal.tsx:499 | sempre | TerceirosServicoModal.tsx:503 |
| botão ou clique | Botao: [onClick={() => aoMover(m, marcadas)}] | TerceirosServicoModal.tsx:504 | sempre | TerceirosServicoModal.tsx:508 |
| botão ou clique | Botao: Fechar o ajuste Ajustar os marcados [onClick={() => { setAjustando(v => !v); setErro(''); }}] | TerceirosServicoModal.tsx:506 | podeAjustar | TerceirosServicoModal.tsx:510 |
| botão ou clique | Botao: Montar ordem de serviço [onClick={() => aoMontarOrdem(marcadas)}] | TerceirosServicoModal.tsx:507 | podeMontarOrdem | TerceirosServicoModal.tsx:511 |
| botão ou clique | Botao: Imprimir contrato [onClick={() => aoImprimir(marcadas)}] | TerceirosServicoModal.tsx:508 | aoImprimir && marcadas.some((s) => s.status !== 'cancelado') | TerceirosServicoModal.tsx:512 |
| campo | select "terc-g-prest" | TerceirosServicoModal.tsx:528 | ajustando | TerceirosServicoModal.tsx:532 |
| campo | select "terc-g-onde" | TerceirosServicoModal.tsx:534 | ajustando | TerceirosServicoModal.tsx:538 |
| campo | input "terc-g-data" | TerceirosServicoModal.tsx:540 | ajustando | TerceirosServicoModal.tsx:544 |
| campo | input "Não mexer" | TerceirosServicoModal.tsx:544 | ajustando E verValor | TerceirosServicoModal.tsx:548 |
| campo | input "Não mexer" | TerceirosServicoModal.tsx:548 | ajustando | TerceirosServicoModal.tsx:552 |
| botão ou clique | Botao: Gravando… `Aplicar a ${marcadas.length} carro${marcadas.length === 1 ? '' : 's'}` [onClick={aplicar}] | TerceirosServicoModal.tsx:552 | ajustando E disabled={ocupado} | TerceirosServicoModal.tsx:556 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosServicoModal.tsx:556 | erro | TerceirosServicoModal.tsx:560 |
| coluna | "Marcar" | TerceirosServicoModal.tsx:561 | sempre | TerceirosServicoModal.tsx:565 |
| coluna | Nº | TerceirosServicoModal.tsx:561 | sempre | TerceirosServicoModal.tsx:565 |
| coluna | Carro | TerceirosServicoModal.tsx:561 | sempre | TerceirosServicoModal.tsx:565 |
| coluna | Prestador | TerceirosServicoModal.tsx:561 | sempre | TerceirosServicoModal.tsx:565 |
| coluna | Dia | TerceirosServicoModal.tsx:561 | sempre | TerceirosServicoModal.tsx:565 |
| coluna | Situação | TerceirosServicoModal.tsx:561 | sempre | TerceirosServicoModal.tsx:565 |
| coluna | Valor | TerceirosServicoModal.tsx:561 | verValor | TerceirosServicoModal.tsx:565 |
| coluna | Ações | TerceirosServicoModal.tsx:561 | sempre | TerceirosServicoModal.tsx:565 |
| botão ou clique | tr: Sem prestador [onClick={() => aoAbrir(s)}] | TerceirosServicoModal.tsx:571 | sempre | TerceirosServicoModal.tsx:575 |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | TerceirosServicoModal.tsx:572 | sempre | TerceirosServicoModal.tsx:576 |
| campo | input {`Marcar o serviço ${s.numero}`} | TerceirosServicoModal.tsx:572 | sempre | TerceirosServicoModal.tsx:576 |
| aviso ou selo | <SelosDoServico selos={selos} /> | TerceirosServicoModal.tsx:577 | selos.length > 0 | TerceirosServicoModal.tsx:581 |
| aviso ou selo | <Tag> | TerceirosServicoModal.tsx:577 | NÃO (selos.length > 0) | TerceirosServicoModal.tsx:581 |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | TerceirosServicoModal.tsx:579 | sempre | TerceirosServicoModal.tsx:583 |
| menu | {`Ações do serviço ${s.numero}`} | TerceirosServicoModal.tsx:580 | sempre | TerceirosServicoModal.tsx:584 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | TerceirosServicoModal.tsx:590 | sempre | TerceirosServicoModal.tsx:604 |

## src/TerceirosSolicitar.tsx (40)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Máximo de ${MAXIMO_DE_ANEXOS_NO_PEDIDO} arquivos por pedido: "${f.name}" não foi anexado.` | TerceirosSolicitar.tsx:112 | se arquivos.length + aceitos.length >= MAXIMO_DE_ANEXOS_NO_PEDIDO | TerceirosSolicitar.tsx:114 |
| mensagem | `"${f.name}" passa de 20 MB e não foi anexado.` | TerceirosSolicitar.tsx:113 | se f.size > LIMITE_DE_ANEXO | TerceirosSolicitar.tsx:115 |
| mensagem | `"${f.name}" está vazio e não foi anexado.` | TerceirosSolicitar.tsx:114 | se f.size === 0 | TerceirosSolicitar.tsx:116 |
| mensagem | n === 1 ? `Serviço ${r.dados[0].numero} pedido. Ele espera em "A definir" no quadro de Serviços de terceiros.… | TerceirosSolicitar.tsx:151 | sempre | TerceirosSolicitar.tsx:154 |
| janela | "modal-overlay" | TerceirosSolicitar.tsx:159 | sempre | TerceirosSolicitar.tsx:161 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosSolicitar.tsx:163 | sempre | TerceirosSolicitar.tsx:161 |
| campo | select "terc-s-tipo" | TerceirosSolicitar.tsx:168 | sempre | TerceirosSolicitar.tsx:169 |
| campo | select "terc-s-onde" | TerceirosSolicitar.tsx:175 | sempre | TerceirosSolicitar.tsx:176 |
| campo | textarea {tipo ? `Descreva o serviço de ${tipo.nome.toLowerCase()}: o que, onde no carro, cor ou medida, o qu… | TerceirosSolicitar.tsx:181 | sempre | TerceirosSolicitar.tsx:182 |
| campo | VinculoPicker {ligacao ? { tipo: ligacao.tipo, id: ligacao.id, descricao: ligacao.descricao } : null} | TerceirosSolicitar.tsx:189 | NÃO (ligacao && preset?.bloquearLigacao) | TerceirosSolicitar.tsx:190 |
| aviso ou selo | Não foi possível ler as outras OPs da venda ( ). O serviço vale só para a OP escolhida. | TerceirosSolicitar.tsx:199 | ligacao?.tipo === 'op' E unidades.erro | TerceirosSolicitar.tsx:200 |
| botão ou clique | Botao: Marcar todos [onClick={() => setMarcadas(new Set(unidades.lista.map(u => u.id)))}] | TerceirosSolicitar.tsx:203 | ligacao?.tipo === 'op' E unidades.lista.length > 1 | TerceirosSolicitar.tsx:204 |
| botão ou clique | Botao: Desmarcar todos [onClick={() => setMarcadas(new Set())}] | TerceirosSolicitar.tsx:204 | ligacao?.tipo === 'op' E unidades.lista.length > 1 | TerceirosSolicitar.tsx:205 |
| campo | input | TerceirosSolicitar.tsx:214 | ligacao?.tipo === 'op' E unidades.lista.length > 1 E disabled={bloqueada} | TerceirosSolicitar.tsx:215 |
| aviso ou selo | Já existe o serviço deste tipo em aberto para . Se é outro serviço do mesmo tipo, marque "Pedir mesmo assim" … | TerceirosSolicitar.tsx:228 | ligacao && ligacao.tipo !== 'op' && comDuplicada.length > 0 && !permitirDuplicado | TerceirosSolicitar.tsx:229 |
| aviso ou selo | 1 carro já tem `${comDuplicada.length} carros já têm` serviço deste tipo em aberto e ficou de fora. Para pedi… | TerceirosSolicitar.tsx:232 | haDuplicada E ligacao?.tipo === 'op' && comDuplicada.length > 0 && !permitirDuplicado | TerceirosSolicitar.tsx:228 |
| campo | input | TerceirosSolicitar.tsx:233 | haDuplicada | TerceirosSolicitar.tsx:234 |
| aviso ou selo | Não foi possível conferir se já existe serviço igual em aberto ( ). O sistema confere de novo ao gravar. | TerceirosSolicitar.tsx:236 | erroAbertas | TerceirosSolicitar.tsx:237 |
| campo | input "terc-s-data" | TerceirosSolicitar.tsx:239 | sempre | TerceirosSolicitar.tsx:240 |
| campo | select "terc-s-prest" | TerceirosSolicitar.tsx:243 | disabled={!form.tipo_id} | TerceirosSolicitar.tsx:244 |
| botão ou clique | Botao: Cadastrar prestador [onClick={() => setCadastrando(true)}] | TerceirosSolicitar.tsx:249 | podeGerirPrestadoresDeTerceiros(currentUser) | TerceirosSolicitar.tsx:250 |
| campo | input "0,00" | TerceirosSolicitar.tsx:255 | veValor | TerceirosSolicitar.tsx:256 |
| campo | input "Peça (ex.: suporte da barra, chapa 3 mm)" | TerceirosSolicitar.tsx:265 | form.pecas.length > 0 | TerceirosSolicitar.tsx:266 |
| campo | input "Qtd" | TerceirosSolicitar.tsx:266 | form.pecas.length > 0 | TerceirosSolicitar.tsx:267 |
| botão ou clique | Botao: {`Tirar a peça ${i + 1}`} [onClick={() => setForm(f => ({ ...f, pecas: f.pecas.filter((_, j) =…] | TerceirosSolicitar.tsx:267 | form.pecas.length > 0 | TerceirosSolicitar.tsx:268 |
| botão ou clique | Botao: Adicionar peça [onClick={() => setForm(f => ({ ...f, pecas: [...f.pecas, { descrica…] | TerceirosSolicitar.tsx:272 | sempre | TerceirosSolicitar.tsx:273 |
| campo | textarea "Qualquer detalhe que ajude quem vai agendar e quem vai fazer" | TerceirosSolicitar.tsx:277 | sempre | TerceirosSolicitar.tsx:278 |
| botão ou clique | Botao: {`Tirar o anexo ${f.name}`} [onClick={() => setArquivos(a => a.filter((_, j) => j !== i))}] | TerceirosSolicitar.tsx:285 | arquivos.length > 0 | TerceirosSolicitar.tsx:286 |
| campo | input | TerceirosSolicitar.tsx:290 | sempre | TerceirosSolicitar.tsx:291 |
| botão ou clique | Botao: Anexar arquivos [onClick={() => refArquivo.current?.click()}] | TerceirosSolicitar.tsx:291 | disabled={arquivos.length >= MAXIMO_DE_ANEXOS_NO_PEDIDO} | TerceirosSolicitar.tsx:292 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosSolicitar.tsx:296 | erro | TerceirosSolicitar.tsx:297 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosSolicitar.tsx:299 | sempre | TerceirosSolicitar.tsx:164 |
| botão ou clique | Botao: Pedindo… Lendo os carros… `Pedir ${quantidade} serviços` Pedir serviço [onClick={pedir}] | TerceirosSolicitar.tsx:300 | disabled={ocupado \|\| unidades.lendo} | TerceirosSolicitar.tsx:163 |
| janela ou peça | ModalPrestador: [onClose={() => setCadastrando(false)}] | TerceirosSolicitar.tsx:305 | cadastrando | TerceirosSolicitar.tsx:301 |
| janela | "modal-overlay" | TerceirosSolicitar.tsx:328 | se !dados | TerceirosSolicitar.tsx:327 |
| janela | "modal-overlay" | TerceirosSolicitar.tsx:331 | se dados.erro | TerceirosSolicitar.tsx:327 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosSolicitar.tsx:333 | se dados.erro | TerceirosSolicitar.tsx:329 |
| aviso ou selo | Não foi possível ler os tipos de serviço e os prestadores ( ). Feche e tente de novo; se repetir, avise a TI. | TerceirosSolicitar.tsx:334 | se dados.erro | TerceirosSolicitar.tsx:328 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | TerceirosSolicitar.tsx:335 | se dados.erro | TerceirosSolicitar.tsx:327 |
| janela ou peça | ModalSolicitar: [onClose={onClose}] | TerceirosSolicitar.tsx:340 | sempre | TerceirosSolicitar.tsx:332 |

## src/TerceirosTab.tsx (41)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: 'terceiros', inicial: visaoGuardada }) | TerceirosTab.tsx:114 | sempre | TerceirosTab.tsx:113 |
| atualização periódica | intervaloVisivel(() => { carregarServicos(todosRef.current, false); }, UM_MINUTO) | TerceirosTab.tsx:231 | sempre | TerceirosTab.tsx:239 |
| mensagem | frase | TerceirosTab.tsx:280 | se frase | TerceirosTab.tsx:288 |
| mensagem | 'Os serviços escolhidos não estão todos na mesma coluna. Atualize a tela e tente de novo.' | TerceirosTab.tsx:287 | se !alvos.every((s) => s.status === statusAtual) | TerceirosTab.tsx:295 |
| mensagem | impede | TerceirosTab.tsx:291 | se m.acao === 'pedir_pagamento' E se impede | TerceirosTab.tsx:299 |
| mensagem | r.erro | TerceirosTab.tsx:309 | se !r.ok | TerceirosTab.tsx:317 |
| mensagem | frase | TerceirosTab.tsx:325 | se frase | TerceirosTab.tsx:333 |
| link e endereço | irParaRegistrarSaida(saidaPreenchida(escolhidos, prestador, tipoDoServico, currentUser)) | TerceirosTab.tsx:354 | sempre | TerceirosTab.tsx:363 |
| mensagem | r.erro | TerceirosTab.tsx:370 | se !r.ok | TerceirosTab.tsx:379 |
| chega de fora | (window as unknown as JanelaComRecado).__acnDeepLink \|\| (e as CustomEvent<RecadoDeAbrir> \| undefined)?.det… | TerceirosTab.tsx:386 | sempre | TerceirosTab.tsx:397 |
| chega de fora | (window as unknown as JanelaComRecado).__acnDeepLink = null | TerceirosTab.tsx:388 | sempre | TerceirosTab.tsx:398 |
| chega de fora | 'acn:abrir-registro' | TerceirosTab.tsx:392 | sempre | TerceirosTab.tsx:403 |
| mensagem | servicos.erro ? 'Não foi possível abrir o serviço do aviso: a leitura dos serviços falhou. Atualize a tela e … | TerceirosTab.tsx:412 | sempre | TerceirosTab.tsx:424 |
| link e endereço | useRegistroNoEndereco({ tela: 'terceiros', tipo: 'servico', rotulo: 'o serviço', aberto: detalheId \|\| (grup… | TerceirosTab.tsx:421 | sempre | TerceirosTab.tsx:431 |
| botão ou clique | Botao: Fechar o mês [onClick={() => setFechando(true)}] | TerceirosTab.tsx:440 | veValores(currentUser) E disabled={!servicos.lido} | TerceirosTab.tsx:460 |
| botão ou clique | Botao: Atualizar [onClick={() => { carregarCadastros(); carregarConfig(); reler(); }}] | TerceirosTab.tsx:441 | sempre | TerceirosTab.tsx:461 |
| botão ou clique | Botao: Solicitar serviço [onClick={() => setSolicitando(true)}] | TerceirosTab.tsx:442 | disabled={!tipos.lido \|\| semTipos} | TerceirosTab.tsx:462 |
| aba ou filtro | Abas {[ { id: 'quadro', rotulo: 'Quadro', contagem: servicos.lido ? abertos : null, titulo: 'Serviços em aber… | TerceirosTab.tsx:446 | sempre | TerceirosTab.tsx:451 |
| aviso ou selo | Não foi possível ler os serviços ( ). A lista abaixo é a da última leitura que deu certo. Nada foi carregado … | TerceirosTab.tsx:460 | servicos.erro | TerceirosTab.tsx:497 |
| botão ou clique | Botao: Tentar de novo [onClick={reler}] | TerceirosTab.tsx:460 | servicos.erro | TerceirosTab.tsx:497 |
| aviso ou selo | Não foi possível ler os tipos de serviço os prestadores ( ). Os nomes podem aparecer incompletos até a próxim… | TerceirosTab.tsx:465 | (tipos.erro \|\| prestadores.erro) && mostraServicos | TerceirosTab.tsx:502 |
| botão ou clique | Botao: Tentar de novo [onClick={carregarCadastros}] | TerceirosTab.tsx:465 | (tipos.erro \|\| prestadores.erro) && mostraServicos | TerceirosTab.tsx:502 |
| aviso ou selo | Não foi possível conferir . Os serviços ligados a elas mostram "situação não lida" até a próxima leitura que … | TerceirosTab.tsx:470 | erroDaLeituraAuxiliar && mostraServicos | TerceirosTab.tsx:506 |
| botão ou clique | Botao: Tentar de novo [onClick={reler}] | TerceirosTab.tsx:470 | erroDaLeituraAuxiliar && mostraServicos | TerceirosTab.tsx:506 |
| aviso ou selo | Não foi possível ler os veículos das OPs e OS ( ). Os serviços sem o dado mostram "Veículo não lido" até a pr… | TerceirosTab.tsx:475 | veiculos.erro && mostraServicos | TerceirosTab.tsx:511 |
| botão ou clique | Botao: Tentar de novo [onClick={reler}] | TerceirosTab.tsx:475 | veiculos.erro && mostraServicos | TerceirosTab.tsx:511 |
| aviso ou selo | Ainda não há tipos de serviço cadastrados, e sem eles ninguém consegue pedir. Quem cadastra os tipos é o Admi… | TerceirosTab.tsx:480 | semTipos && mostraServicos && !tipos.erro | TerceirosTab.tsx:517 |
| botão ou clique | Botao: Mostrar todos [onClick={() => verTodos(true)}] | TerceirosTab.tsx:494 | lido && mostraServicos E !todos && servicos.desde && (servicos.escondidos! > 0 \|\| servicos.escondidos === null) | TerceirosTab.tsx:474 |
| botão ou clique | Botao: Voltar aos últimos dias [onClick={() => verTodos(false)}] | TerceirosTab.tsx:500 | lido && mostraServicos E todos | TerceirosTab.tsx:480 |
| aviso ou selo | Ainda não há serviços de terceiros pedidos. Use "Solicitar serviço" aqui no alto ou o botão da própria OP, da… | TerceirosTab.tsx:504 | lido && mostraServicos E lista.length === 0 && !servicos.erro | TerceirosTab.tsx:521 |
| janela ou peça | ModalSolicitar: [onClose={() => setSolicitando(false)}] | TerceirosTab.tsx:548 | solicitando | TerceirosTab.tsx:580 |
| janela ou peça | ModalDaOrdem: [onClose={() => setOrdemAbertaId(null)}] | TerceirosTab.tsx:552 | ordemAbertaId | TerceirosTab.tsx:584 |
| janela ou peça | ModalDoGrupo: [onClose={() => setGrupo(null)}] | TerceirosTab.tsx:557 | grupo | TerceirosTab.tsx:589 |
| janela ou peça | ModalDoServico: [onClose={() => setDetalheId(null)}] | TerceirosTab.tsx:562 | detalhe | TerceirosTab.tsx:594 |
| janela ou peça | ModalAgendar: [onClose={() => setAgendar(null)}] | TerceirosTab.tsx:567 | agendar | TerceirosTab.tsx:599 |
| janela ou peça | ModalRealizar: [onClose={() => setRealizar(null)}] | TerceirosTab.tsx:571 | realizar | TerceirosTab.tsx:603 |
| janela ou peça | ModalPedirPagamento: [onClose={() => setPagando(null)}] | TerceirosTab.tsx:575 | pagando | TerceirosTab.tsx:608 |
| janela ou peça | JanelaDoFechamento: [onClose={() => setFechando(false)}] | TerceirosTab.tsx:579 | fechando | TerceirosTab.tsx:611 |
| janela ou peça | ModalLigarSaida: [onClose={() => setLigandoSaida(null)}] | TerceirosTab.tsx:583 | ligandoSaida | TerceirosTab.tsx:615 |
| janela ou peça | ModalMontarOrdem: [onClose={() => setMontando(null)}] | TerceirosTab.tsx:586 | montando | TerceirosTab.tsx:618 |
| janela ou peça | ModalImprimir: [onClose={() => setImprimindo(null)}] | TerceirosTab.tsx:594 | imprimindo | TerceirosTab.tsx:627 |

## src/TerceirosTipos.tsx (27)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Passar para ${quem} a marcação da data de "${tipo.nome}"?\n\nA regra vale também para os serviços desse tipo… | TerceirosTipos.tsx:30 | se tipo && form.quem_marca_data !== tipo.quem_marca_data | TerceirosTipos.tsx:33 |
| janela | "modal-overlay" | TerceirosTipos.tsx:41 | sempre | TerceirosTipos.tsx:44 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosTipos.tsx:45 | sempre | TerceirosTipos.tsx:44 |
| campo | input "Ex.: Película, Lavagem, Pintura eletrostática" | TerceirosTipos.tsx:50 | sempre | TerceirosTipos.tsx:52 |
| campo | input | TerceirosTipos.tsx:55 | sempre | TerceirosTipos.tsx:57 |
| campo | select "terc-t-onde" | TerceirosTipos.tsx:62 | sempre | TerceirosTipos.tsx:64 |
| campo | input "terc-t-ordem" | TerceirosTipos.tsx:68 | sempre | TerceirosTipos.tsx:70 |
| campo | input | TerceirosTipos.tsx:72 | sempre | TerceirosTipos.tsx:74 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosTipos.tsx:77 | erro | TerceirosTipos.tsx:79 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosTipos.tsx:80 | sempre | TerceirosTipos.tsx:47 |
| botão ou clique | Botao: Salvando… Salvar Cadastrar [onClick={salvar}] | TerceirosTipos.tsx:81 | disabled={ocupado} | TerceirosTipos.tsx:46 |
| pergunta | `Desativar o tipo "${t.nome}"?\n\nEle deixa de aparecer para pedir serviços novos. Os serviços já pedidos des… | TerceirosTipos.tsx:101 | !ativo | TerceirosTipos.tsx:98 |
| botão ou clique | Botao: Cadastrar tipo [onClick={() => setModal({})}] | TerceirosTipos.tsx:116 | podeEditar | TerceirosTipos.tsx:143 |
| aviso ou selo | Não foi possível ler os tipos de serviço ( ). A lista abaixo pode estar desatualizada ou incompleta. | TerceirosTipos.tsx:123 | erro | TerceirosTipos.tsx:150 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosTipos.tsx:124 | aviso | TerceirosTipos.tsx:150 |
| coluna | Tipo | TerceirosTipos.tsx:127 | sempre | TerceirosTipos.tsx:163 |
| coluna | Quem marca a data | TerceirosTipos.tsx:127 | sempre | TerceirosTipos.tsx:163 |
| coluna | Onde costuma ser feito | TerceirosTipos.tsx:127 | sempre | TerceirosTipos.tsx:163 |
| coluna | Ordem em lote | TerceirosTipos.tsx:127 | sempre | TerceirosTipos.tsx:163 |
| coluna | Prestadores | TerceirosTipos.tsx:127 | sempre | TerceirosTipos.tsx:163 |
| coluna | Posição | TerceirosTipos.tsx:127 | podeEditar | TerceirosTipos.tsx:163 |
| coluna | Ações | TerceirosTipos.tsx:127 | podeEditar | TerceirosTipos.tsx:163 |
| aviso ou selo | Inativo | TerceirosTipos.tsx:131 | !t.ativo | TerceirosTipos.tsx:109 |
| botão ou clique | Botao: {`Editar ${t.nome}`} [onClick={() => setModal({ tipo: t })}] | TerceirosTipos.tsx:139 | podeEditar | TerceirosTipos.tsx:175 |
| botão ou clique | Botao: {`Desativar ${t.nome}`} [onClick={() => mudarAtivo(t, false)}] | TerceirosTipos.tsx:141 | podeEditar E t.ativo | TerceirosTipos.tsx:177 |
| botão ou clique | Botao: {`Reativar ${t.nome}`} [onClick={() => mudarAtivo(t, true)}] | TerceirosTipos.tsx:142 | podeEditar E NÃO (t.ativo) | TerceirosTipos.tsx:178 |
| janela ou peça | ModalTipo: [onClose={() => setModal(null)}] | TerceirosTipos.tsx:154 | modal | TerceirosTipos.tsx:193 |

## src/TerceirosVistoriaTela.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | TerceirosVistoriaTela.tsx:45 | sempre | TerceirosVistoriaTela.tsx:46 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | TerceirosVistoriaTela.tsx:49 | sempre | TerceirosVistoriaTela.tsx:46 |
| aviso ou selo | Não foi possível ler as saídas da vistoria ( ). Feche e tente de novo. | TerceirosVistoriaTela.tsx:55 | saidas.erro | TerceirosVistoriaTela.tsx:55 |
| aviso ou selo | Não há saída em aberto na Vistoria de pátio. Use "Registrar a saída" para criar uma. | TerceirosVistoriaTela.tsx:56 | !saidas.lendo && !saidas.erro && saidas.lista.length === 0 | TerceirosVistoriaTela.tsx:56 |
| campo | input | TerceirosVistoriaTela.tsx:62 | saidas.lista.length > 0 | TerceirosVistoriaTela.tsx:62 |
| aviso ou selo | <Faixa tom="erro"> | TerceirosVistoriaTela.tsx:72 | erro | TerceirosVistoriaTela.tsx:72 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | TerceirosVistoriaTela.tsx:75 | sempre | TerceirosVistoriaTela.tsx:49 |
| botão ou clique | Botao: Ligando… Ligar à saída [onClick={gravar}] | TerceirosVistoriaTela.tsx:76 | disabled={ocupado \|\| !escolhida} | TerceirosVistoriaTela.tsx:48 |
| aviso ou selo | No prestador desde · retorno atrasado | TerceirosVistoriaTela.tsx:117 | se s.vistoria_status === 'Saiu' | TerceirosVistoriaTela.tsx:112 |
| aviso ou selo | Voltou em | TerceirosVistoriaTela.tsx:125 | se s.vistoria_status === 'Retornou' | TerceirosVistoriaTela.tsx:120 |
| aviso ou selo | Saída da vistoria ligada | TerceirosVistoriaTela.tsx:132 | sempre | TerceirosVistoriaTela.tsx:127 |
| botão ou clique | Botao: Registrar a saída ` (${livres.length})` [onClick={() => aoRegistrar(livres)}] | TerceirosVistoriaTela.tsx:143 | (livres.length > 0 \|\| desligaveis.length > 0) E livres.length > 0 && aoRegistrar && podeIrParaAVistoria(currentUser) && mesmoPrestador | TerceirosVistoriaTela.tsx:138 |
| botão ou clique | Botao: Ligar a uma saída que já existe ` (${livres.length})` [onClick={() => aoLigar(livres)}] | TerceirosVistoriaTela.tsx:144 | (livres.length > 0 \|\| desligaveis.length > 0) E livres.length > 0 && aoLigar | TerceirosVistoriaTela.tsx:139 |
| botão ou clique | Botao: Desligar da saída ` (${desligaveis.length})` [onClick={() => aoDesligar(desligaveis)}] | TerceirosVistoriaTela.tsx:145 | (livres.length > 0 \|\| desligaveis.length > 0) E desligaveis.length > 0 && aoDesligar | TerceirosVistoriaTela.tsx:140 |

