# Inventário: etapa 24, Relatórios e Dashboard

**Só desta tela:** `RelatoriosTab`, `CustoMaoDeObraTela`, `CargaDoPcpTela`, `DevolucoesPorVeiculoTela`, `HorasExtrasDasDemandasTela`, `BomCertaDePrimeiraTela` e as contas delas (`CargaDoPcp`, `CustoMaoDeObra`, `HorasExtrasDasDemandas`, `RelatoriosTipos`, sem mudança).
**Novos (o `RelatoriosTab` foi dividido por assunto):** `RelatoriosDeOps`, `RelatoriosDeSetores`, `RelatoriosComissoes`, `RelatoriosPecas`, `visual-novo-relatorios.css` e `DashboardGeral` (o conteúdo do Dashboard saiu do `DashboardTab`).
**Compartilhados que ela mexe:** `DashboardTab` (só o conteúdo do Dashboard), `VisualNovoBloco` (o bloco pode começar recolhido), `visual-novo.css` (rótulo e borda da tabela em cartões no celular) e `visual-novo-sac.css` (largura dos filtros).
**Telas:** `#/relatorios` (18 relatórios) e `#/dashboard`.
**Permissões, iguais:** Markup Vendedor só Admin e gerentes; Custo da mão de obra só com a aba RH e "Ver valores", na lista e no endereço.

Testes de antes: 221, todos certos (carga do PCP 30, BOM certa 35, encerramento do UX 46, Dossiê 110). `teste_devolucao.cjs` já parava antes desta etapa, no Almoxarifado.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| 18 botões em cima, em várias linhas | lista à esquerda, por assunto; em tela estreita, atrás de um botão com o nome do relatório |
| filtros num quadro que se recolhia, e a tabela em outro | filtros sempre à vista e a tabela direto na página; o que é um quadro por pessoa, centro ou departamento continua se recolhendo pelo título |
| número da OP em texto | abre a janela da OP (menos a linha que junta um lote, que não é uma OP) |
| números com bolinha colorida | cartões; vermelho e âmbar só quando há o que olhar; em Por Setor, clicar no número continua filtrando |
| linha inteira vermelha em Atrasadas e Paradas, em todas as linhas | vermelho nos dias de atraso e na previsão que já passou |
| imprimir só com o desenho em alguns relatórios | botão Imprimir por extenso |

**Leitura recusada, que antes passava calada** (parecia "nenhuma OP"): Em Serviço, OPs Geral, Finalizadas, Por Setor, Atrasadas, Paradas, Produção, Por Área, Envios, Centro Custo, Markup e os indicadores do Dashboard. Agora diz e oferece tentar de novo.

**Travas:** as mesmas consultas, em arquivos novos; as que só mudaram de arquivo são as do `RelatoriosTab` e as do Dashboard no `DashboardTab`. Nenhuma gravação nem permissão nova.

Feito sobre `origin/main` 382ed14f, antes de mexer. Além deste rascunho, `ferramentas/visual_novo/relatorios_de_antes.json` guarda o retrato de cada relatório na versão anterior (colunas, linhas, números, botões e campos, com dados inventados).

# Inventário

Feito sobre `origin/main` 382ed14f. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/RelatoriosTab.tsx (196)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: ... [onClick={k.onClick}] | RelatoriosTab.tsx:65 | sempre | RelatoriosPecas.tsx:60 |
| campo | input {ini} | RelatoriosTab.tsx:79 | sempre | RelatoriosPecas.tsx:71 |
| campo | input {fim} | RelatoriosTab.tsx:80 | sempre | RelatoriosPecas.tsx:72 |
| botão ou clique | Botao: Filtrar [onClick={onFiltrar}] | RelatoriosTab.tsx:81 | sempre | RelatoriosDeOps.tsx:83 |
| botão ou clique | Botao: Imprimir [onClick={()=>window.print()}] | RelatoriosTab.tsx:82 | imprimir | RelatoriosPecas.tsx:78 |
| impressão ou planilha | window.print | RelatoriosTab.tsx:82 | imprimir | RelatoriosPecas.tsx:78 |
| botão ou clique | Botao: "Imprimir" [onClick={()=>window.print()}] | RelatoriosTab.tsx:89 | sempre | RelatoriosPecas.tsx:78 |
| impressão ou planilha | window.print | RelatoriosTab.tsx:89 | sempre | RelatoriosPecas.tsx:78 |
| link e endereço | useFiltroNoEndereco({ tela: 'relatorios', aba, chave: 'mes', padrao: atual, validar: v => v === 'todos' \|\| … | RelatoriosTab.tsx:96 | sempre | RelatoriosTab.tsx:19 |
| link e endereço | useFiltroNoEndereco({ tela: 'relatorios', aba: 'area', chave: 'setor', padrao: 'Chicotes', validar: v => SETO… | RelatoriosTab.tsx:102 | sempre | RelatoriosTab.tsx:19 |
| aba ou filtro | Chips {SETORES_DEMANDA.map(s => ({ id: s, rotulo: s }))} | RelatoriosTab.tsx:138 | sempre | RelatoriosDeOps.tsx:271 |
| campo | input {ini} | RelatoriosTab.tsx:140 | sempre | RelatoriosPecas.tsx:71 |
| campo | input {fim} | RelatoriosTab.tsx:141 | sempre | RelatoriosPecas.tsx:72 |
| botão ou clique | Botao: Filtrar [onClick={buscar}] | RelatoriosTab.tsx:142 | sempre | RelatoriosComissoes.tsx:136 |
| coluna | Data | RelatoriosTab.tsx:162 | NÃO (carregando) E NÃO (dados.length===0) | RelatoriosDeSetores.tsx:73 |
| coluna | OP | RelatoriosTab.tsx:162 | NÃO (carregando) E NÃO (dados.length===0) | RelatoriosDeOps.tsx:23 |
| coluna | Descrição | RelatoriosTab.tsx:162 | NÃO (carregando) E NÃO (dados.length===0) | RelatoriosDeSetores.tsx:73 |
| coluna | Status | RelatoriosTab.tsx:162 | NÃO (carregando) E NÃO (dados.length===0) | RelatoriosDeOps.tsx:23 |
| coluna | Responsável | RelatoriosTab.tsx:163 | NÃO (carregando) E NÃO (dados.length===0) | RelatoriosDeSetores.tsx:74 |
| coluna | Abertura | RelatoriosTab.tsx:163 | NÃO (carregando) E NÃO (dados.length===0) | RelatoriosDeSetores.tsx:74 |
| coluna | Conclusão | RelatoriosTab.tsx:163 | NÃO (carregando) E NÃO (dados.length===0) | RelatoriosDeSetores.tsx:74 |
| coluna | Tempo | RelatoriosTab.tsx:163 | NÃO (carregando) E NÃO (dados.length===0) | RelatoriosDeOps.tsx:23 |
| aviso ou selo | <Selo status={d.status} /> | RelatoriosTab.tsx:174 | NÃO (carregando) E NÃO (dados.length===0) | RelatoriosDeOps.tsx:30 |
| botão ou clique | Botao: Agrupar: ON Agrupar: OFF [onClick={()=>setAgrupar(!agrupar)}] | RelatoriosTab.tsx:233 | sempre | RelatoriosDeOps.tsx:84 |
| coluna | OP | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar | RelatoriosDeOps.tsx:23 |
| coluna | Veículo | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar | RelatoriosDeOps.tsx:23 |
| coluna | Tipo | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar | RelatoriosDeOps.tsx:23 |
| coluna | Status | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar | RelatoriosDeOps.tsx:23 |
| coluna | Técnicos | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar | RelatoriosDeOps.tsx:23 |
| coluna | Início Prod. | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar | RelatoriosDeOps.tsx:23 |
| coluna | Fim Prod. | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar | RelatoriosDeOps.tsx:23 |
| coluna | Tempo | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar | RelatoriosDeOps.tsx:23 |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:269 | NÃO (carregando) E NÃO (ops.length===0) E agrupar | RelatoriosDeOps.tsx:30 |
| coluna | OP | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) | RelatoriosDeOps.tsx:23 |
| coluna | Veículo | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) | RelatoriosDeOps.tsx:23 |
| coluna | Tipo | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) | RelatoriosDeOps.tsx:23 |
| coluna | Status | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) | RelatoriosDeOps.tsx:23 |
| coluna | Executor | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) | RelatoriosDeOps.tsx:23 |
| coluna | Técnicos | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) | RelatoriosDeOps.tsx:23 |
| coluna | Início Prod. | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) | RelatoriosDeOps.tsx:23 |
| coluna | Tempo | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) | RelatoriosDeOps.tsx:23 |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:295 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) | RelatoriosDeOps.tsx:30 |
| aba ou filtro | Chips {['Todos','Em Andamento','Paradas','Finalizadas'].map(s => ({ id: s, rotulo: s }))} | RelatoriosTab.tsx:361 | sempre | RelatoriosDeOps.tsx:121 |
| coluna | Data Entrada | RelatoriosTab.tsx:379 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | OP | RelatoriosTab.tsx:379 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | Veículo | RelatoriosTab.tsx:379 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | Tipo Projeto | RelatoriosTab.tsx:379 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | Status | RelatoriosTab.tsx:380 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:173 |
| coluna | Prev. Entrega | RelatoriosTab.tsx:380 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:173 |
| coluna | Engenharia | RelatoriosTab.tsx:380 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:173 |
| coluna | Produção | RelatoriosTab.tsx:380 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:173 |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:393 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:184 |
| coluna | OP | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | Veículo | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | Cliente | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Tipo | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Status | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:173 |
| coluna | Entrada | RelatoriosTab.tsx:450 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:238 |
| coluna | Prev. Entrega | RelatoriosTab.tsx:450 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:173 |
| coluna | Data Entrega | RelatoriosTab.tsx:450 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:238 |
| coluna | Responsável Prod. | RelatoriosTab.tsx:450 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:238 |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:460 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:184 |
| link e endereço | useFiltroNoEndereco({ tela: 'relatorios', aba: 'porsetor', chave: 'setor', padrao: 'Todos', validar: v => v =… | RelatoriosTab.tsx:486 | sempre | RelatoriosTab.tsx:23 |
| aba ou filtro | Chips {['Todos',...Object.keys(SETORES_STATUS)].map(s => ({ id: s, rotulo: s }))} | RelatoriosTab.tsx:508 | sempre | RelatoriosDeOps.tsx:271 |
| coluna | OP | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | Veículo | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | Cliente | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Tipo | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Status | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:173 |
| coluna | Entrada | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:238 |
| coluna | Prev. Entrega | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:173 |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:534 | NÃO (carregando) E NÃO (lista.length===0) | RelatoriosDeOps.tsx:184 |
| aviso ou selo | <Selo familia="erro" ponto={false}> | RelatoriosTab.tsx:580 | sempre | RelatoriosDeOps.tsx:546 |
| coluna | OP | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | Veículo | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:172 |
| coluna | Cliente | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Setor Atual | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:359 |
| coluna | Status | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:173 |
| coluna | Prev. Entrega | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:173 |
| coluna | Atraso | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:359 |
| aviso ou selo | <Selo familia="erro" ponto={false}> | RelatoriosTab.tsx:600 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:546 |
| aba ou filtro | Chips {[ { id: 'rec', rotulo: `Recebimentos de Mercadoria (${recebimentos.length})` }, { id: 'env', rotulo: `… | RelatoriosTab.tsx:694 | sempre | RelatoriosDeSetores.tsx:184 |
| aviso ou selo | <Selo familia="info" ponto={false}> | RelatoriosTab.tsx:703 | aba==='rec' | RelatoriosDeOps.tsx:546 |
| aviso ou selo | <Faixa tom="erro"> | RelatoriosTab.tsx:706 | aba==='rec' E erroEntregas | RelatoriosDeSetores.tsx:365 |
| coluna | Nº Pedido | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) | RelatoriosDeSetores.tsx:193 |
| coluna | Descrição | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) | RelatoriosDeSetores.tsx:193 |
| coluna | Fornecedor | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) | RelatoriosDeSetores.tsx:193 |
| coluna | Qtd | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) | RelatoriosDeOps.tsx:541 |
| coluna | Prev. Recebimento | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) | RelatoriosDeSetores.tsx:193 |
| coluna | Valor | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) | RelatoriosDeSetores.tsx:193 |
| coluna | Status | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) | RelatoriosDeOps.tsx:237 |
| aviso ou selo | — | RelatoriosTab.tsx:719 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) | RelatoriosDeSetores.tsx:204 |
| aviso ou selo | <Selo familia="ok" ponto={false}> | RelatoriosTab.tsx:729 | aba==='env' | RelatoriosDeSetores.tsx:186 |
| coluna | OP | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Veículo | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Cliente | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Tipo | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Status | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Data Entrega | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) | RelatoriosDeOps.tsx:238 |
| aviso ou selo | <Selo familia="ok"> | RelatoriosTab.tsx:742 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) | RelatoriosDeOps.tsx:413 |
| aviso ou selo | Não foi possível ler as demandas avulsas ( ). Isto NÃO quer dizer que não haja nenhuma. | RelatoriosTab.tsx:794 | NÃO (carregando) E erro | RelatoriosDeSetores.tsx:365 |
| botão ou clique | Botao: Tentar de novo [onClick={buscar}] | RelatoriosTab.tsx:794 | NÃO (carregando) E erro | RelatoriosDeSetores.tsx:365 |
| coluna | Data | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) | RelatoriosDeSetores.tsx:267 |
| coluna | Setor | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) | RelatoriosDeSetores.tsx:267 |
| coluna | Descrição | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) | RelatoriosDeSetores.tsx:267 |
| coluna | Status | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Responsável | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) | RelatoriosDeSetores.tsx:267 |
| coluna | Tempo | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) | RelatoriosDeOps.tsx:23 |
| aviso ou selo | <Selo status={d.status} /> | RelatoriosTab.tsx:801 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) | RelatoriosDeOps.tsx:246 |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | RelatoriosTab.tsx:839 | sempre | RelatoriosDeOps.tsx:164 |
| coluna | OP | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Veículo | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Cliente | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:237 |
| coluna | Motivo | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:407 |
| coluna | Entrada | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:238 |
| coluna | Prev. Entrega | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:238 |
| coluna | Dias Parada | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:407 |
| aviso ou selo | <Selo familia="atencao"> | RelatoriosTab.tsx:858 | NÃO (carregando) E NÃO (ops.length===0) | RelatoriosDeOps.tsx:164 |
| aviso ou selo | <Selo familia="info" ponto={false}> | RelatoriosTab.tsx:966 | sempre | RelatoriosDeOps.tsx:546 |
| aviso ou selo | % | RelatoriosTab.tsx:967 | sempre | RelatoriosDeSetores.tsx (extra do bloco do centro, {pct}%) |
| coluna | Pedido | RelatoriosTab.tsx:973 | sempre | RelatoriosDeSetores.tsx:394 |
| coluna | Descrição | RelatoriosTab.tsx:974 | sempre | RelatoriosDeSetores.tsx:267 |
| coluna | Fornecedor | RelatoriosTab.tsx:975 | sempre | RelatoriosDeSetores.tsx:396 |
| coluna | Status | RelatoriosTab.tsx:976 | sempre | RelatoriosDeOps.tsx:302 |
| coluna | Data | RelatoriosTab.tsx:977 | sempre | RelatoriosDeSetores.tsx:267 |
| coluna | Valor | RelatoriosTab.tsx:978 | sempre | RelatoriosDeSetores.tsx:399 |
| aviso ou selo | — | RelatoriosTab.tsx:987 | sempre | RelatoriosDeSetores.tsx (status da linha) |
| campo | input {mes} | RelatoriosTab.tsx:1102 | sempre | RelatoriosDeSetores.tsx:531 |
| botão ou clique | Botao: Todos [onClick={() => setMes('')}] | RelatoriosTab.tsx:1104 | mes | RelatoriosDeSetores.tsx:533 |
| aba ou filtro | Chips {FUNIS.map(f => ({ id: f.id, rotulo: f.label }))} | RelatoriosTab.tsx:1107 | sempre | RelatoriosDeSetores.tsx:435 |
| coluna | Vendedor | RelatoriosTab.tsx:1129 | NÃO (loading) E NÃO (linhas.length === 0) | RelatoriosDeSetores.tsx:540 |
| coluna | Funil | RelatoriosTab.tsx:1130 | NÃO (loading) E NÃO (linhas.length === 0) | RelatoriosDeSetores.tsx:541 |
| coluna | Propostas | RelatoriosTab.tsx:1131 | NÃO (loading) E NÃO (linhas.length === 0) | RelatoriosDeSetores.tsx:542 |
| coluna | Markup Médio | RelatoriosTab.tsx:1132 | NÃO (loading) E NÃO (linhas.length === 0) | RelatoriosDeSetores.tsx:543 |
| coluna | dourado 🥇 ● | RelatoriosTab.tsx:1135 | NÃO (loading) E NÃO (linhas.length === 0) | RelatoriosDeSetores.tsx:546 |
| mensagem | 'Não foi possível gerar o documento: ' + (e?.message \|\| e) | RelatoriosTab.tsx:1283 | se !tratarFalhaDeArquivoNovo(e) | RelatoriosComissoes.tsx:337 |
| campo | input {mes} | RelatoriosTab.tsx:1294 | sempre | RelatoriosComissoes.tsx:142 |
| aba ou filtro | Chips {[ { id:'vendedores', rotulo:'Vendedores' }, { id:'producao', rotulo:'Produção, Serralheria e Adaptação… | RelatoriosTab.tsx:1296 | sempre | RelatoriosComissoes.tsx:144 |
| botão ou clique | Botao: Gerando… Emitir documento detalhado (PDF) [onClick={emitirDocumentoPdf}] | RelatoriosTab.tsx:1306 | visao === 'vendedores' E disabled={emitindo \|\| loading \|\| !!erro} | RelatoriosComissoes.tsx:330 |
| aviso ou selo | Não consegui ler as OPs faturadas de : | RelatoriosTab.tsx:1318 | NÃO (visao === 'producao') E NÃO (loading) E erro | RelatoriosComissoes.tsx:155 |
| aviso ou selo | Vendedores com OPs faturadas mas sem comissão cadastrada no RH: , | RelatoriosTab.tsx:1330 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E semCadastro.length > 0 | RelatoriosDeOps.tsx:404 |
| aviso ou selo | Vendedor com OPs faturadas mas sem percentual de comissão cadastrado (a comissão sai R$ 0,00): , . O percentu… | RelatoriosTab.tsx:1337 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E vendedoresSemPercentual.length > 0 | RelatoriosDeOps.tsx:404 |
| coluna | OP | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 | RelatoriosDeOps.tsx:407 |
| coluna | Cliente | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 | RelatoriosDeOps.tsx:407 |
| coluna | Vendedor na OP | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 | RelatoriosComissoes.tsx:184 |
| coluna | Motivo | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 | RelatoriosDeOps.tsx:407 |
| coluna | Valor Total | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 | RelatoriosComissoes.tsx:446 |
| coluna | NF em | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 | RelatoriosComissoes.tsx:234 |
| aviso ou selo | <Selo familia="info" ponto={false}> | RelatoriosTab.tsx:1388 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) | RelatoriosDeOps.tsx:546 |
| coluna | OP | RelatoriosTab.tsx:1403 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) | RelatoriosDeOps.tsx:407 |
| coluna | Cliente | RelatoriosTab.tsx:1404 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) | RelatoriosDeOps.tsx:407 |
| coluna | Tipo | RelatoriosTab.tsx:1405 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) | RelatoriosDeOps.tsx:541 |
| coluna | Valor Total | RelatoriosTab.tsx:1406 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) | RelatoriosComissoes.tsx:446 |
| coluna | % | RelatoriosTab.tsx:1407 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) | RelatoriosComissoes.tsx:232 |
| coluna | Comissão | RelatoriosTab.tsx:1408 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) | RelatoriosComissoes.tsx:446 |
| coluna | NF em | RelatoriosTab.tsx:1409 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) | RelatoriosComissoes.tsx:234 |
| aviso ou selo | lote/ | RelatoriosTab.tsx:1423 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) E divisorDe(o) > 1 | RelatoriosDeOps.tsx:546 |
| mensagem | 'Não foi possível gerar o documento: ' + (e?.message \|\| e) | RelatoriosTab.tsx:1512 | se !tratarFalhaDeArquivoNovo(e) | RelatoriosComissoes.tsx:337 |
| aba ou filtro | Chips {[ { id:'faturada', rotulo:'Faturada', titulo:'OPs/OSs com NF emitida dentro do mês' }, { id:'a_faturar… | RelatoriosTab.tsx:1520 | sempre | RelatoriosComissoes.tsx:345 |
| campo | select "Origem" | RelatoriosTab.tsx:1524 | sempre | RelatoriosComissoes.tsx:349 |
| botão ou clique | Botao: Gerando… Emitir documento detalhado (PDF) [onClick={emitirDocumentoPdf}] | RelatoriosTab.tsx:1528 | disabled={emitindo \|\| loading \|\| !!erro \|\| (dados.length === 0 && semTecnico.length === 0)} | RelatoriosComissoes.tsx:353 |
| aviso ou selo | Não consegui calcular a comissão da produção de : | RelatoriosTab.tsx:1543 | NÃO (loading) E erro | RelatoriosComissoes.tsx:368 |
| aviso ou selo | OP/OS do período SEM técnico apontado (não geram comissão de produção): , ` e mais ${semTecnico.length - 12}`… | RelatoriosTab.tsx:1554 | NÃO (loading) E NÃO (erro) E semTecnico.length > 0 | RelatoriosDeOps.tsx:472 |
| aviso ou selo | Técnico com OP/OS mas sem percentual de comissão cadastrado (a comissão como responsável sai R$ 0,00): , . O … | RelatoriosTab.tsx:1561 | NÃO (loading) E NÃO (erro) E semPercentual.length > 0 | RelatoriosDeOps.tsx:472 |
| aviso ou selo | equipe Equipe dupla Dupla Individual | RelatoriosTab.tsx:1578 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) E grupos.length > 0 | RelatoriosComissoes.tsx:401 |
| coluna | Tipo | RelatoriosTab.tsx:1629 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosDeOps.tsx:541 |
| coluna | Nº | RelatoriosTab.tsx:1629 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosComissoes.tsx:444 |
| coluna | Cliente | RelatoriosTab.tsx:1629 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosDeOps.tsx:541 |
| coluna | NF | RelatoriosTab.tsx:1629 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosComissoes.tsx:444 |
| coluna | Concluída | RelatoriosTab.tsx:1630 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosComissoes.tsx:445 |
| coluna | faturada NF emitida Concluída (A Faturar) | RelatoriosTab.tsx:1630 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosDeOps.tsx:89 |
| coluna | Entrega | RelatoriosTab.tsx:1630 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosComissoes.tsx:445 |
| coluna | Valor Total | RelatoriosTab.tsx:1631 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosComissoes.tsx:446 |
| coluna | Mão de Obra | RelatoriosTab.tsx:1631 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosComissoes.tsx:446 |
| coluna | Base | RelatoriosTab.tsx:1631 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosComissoes.tsx:446 |
| coluna | Comissão | RelatoriosTab.tsx:1631 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosComissoes.tsx:446 |
| aviso ou selo | <Selo familia={i.tipo === 'OP' ? 'ok' : 'info'} ponto={false}> | RelatoriosTab.tsx:1639 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) | RelatoriosDeOps.tsx:485 |
| aviso ou selo | APOIO | RelatoriosTab.tsx:1640 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) E i.papel === 'apoio' | RelatoriosDeOps.tsx:485 |
| aviso ou selo | SERRALHERIA | RelatoriosTab.tsx:1641 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) E i.papel === 'serralheria' | RelatoriosComissoes.tsx:450 |
| aviso ou selo | lote/ | RelatoriosTab.tsx:1645 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) E i.qtdVeiculosLote > 1 | RelatoriosDeOps.tsx:546 |
| botão ou clique | Botao: Baixar Planilha (.xlsx) [onClick={exportar}] | RelatoriosTab.tsx:1792 | disabled={carregando \|\| linhasFiltradas.length===0} | RelatoriosDeOps.tsx:524 |
| aba ou filtro | Chips {['Todos','OP','OS'].map(t => ({ id: t, rotulo: t==='Todos'?'Todos':t==='OP'?'Somente OPs':'Somente OSs… | RelatoriosTab.tsx:1797 | sempre | RelatoriosDeOps.tsx:527 |
| coluna | Tipo | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) | RelatoriosDeOps.tsx:541 |
| coluna | Número | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) | RelatoriosDeOps.tsx:541 |
| coluna | Qtd | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) | RelatoriosDeOps.tsx:541 |
| coluna | Veículo | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) | RelatoriosDeOps.tsx:541 |
| coluna | Cliente | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) | RelatoriosDeOps.tsx:541 |
| coluna | Status | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) | RelatoriosDeOps.tsx:541 |
| coluna | Observações | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) | RelatoriosDeOps.tsx:541 |
| aviso ou selo | <Selo familia={l.tipo==='OP'?'info':'marca'} ponto={false}> | RelatoriosTab.tsx:1819 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) | RelatoriosDeOps.tsx:553 |
| aviso ou selo | sem modelo | RelatoriosTab.tsx:1825 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) E NÃO (l.tipo === 'OP' && l._op) E l.modelo==='—' | RelatoriosDeOps.tsx:553 |
| aviso ou selo | sem chassi | RelatoriosTab.tsx:1826 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) E NÃO (l.tipo === 'OP' && l._op) E l.chassi==='—' | RelatoriosDeOps.tsx:553 |
| aviso ou selo | sem placa | RelatoriosTab.tsx:1827 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) E NÃO (l.tipo === 'OP' && l._op) E l.placa==='—' E l.tipo==='OP' | RelatoriosDeOps.tsx:555 |
| aviso ou selo | `${s.qtd}x ` | RelatoriosTab.tsx:1834 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) | RelatoriosDeOps.tsx (selos do lote) |
| link e endereço | useAbaNoEndereco({ tela: 'relatorios', permitida: a => a === 'markup' ? ehAdminOuGerente(currentUser) : a !==… | RelatoriosTab.tsx:1854 | sempre | RelatoriosTab.tsx:23 |
| aba ou filtro | Chips {ABAS.map(a => ({ id: a.id, rotulo: a.label }))} | RelatoriosTab.tsx:1881 | sempre | RelatoriosTab.tsx:68 |

## src/CustoMaoDeObraTela.tsx (35)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {mes} | CustoMaoDeObraTela.tsx:97 | sempre | CustoMaoDeObraTela.tsx:88 |
| campo | input "Ex.: 35" | CustoMaoDeObraTela.tsx:101 | sempre | CustoMaoDeObraTela.tsx:92 |
| botão ou clique | Botao: Imprimir [onClick={() => window.print()}] | CustoMaoDeObraTela.tsx:103 | sempre | CustoMaoDeObraTela.tsx:84 |
| impressão ou planilha | window.print | CustoMaoDeObraTela.tsx:103 | sempre | CustoMaoDeObraTela.tsx:84 |
| botão ou clique | Botao: Baixar planilha [onClick={baixarPlanilha}] | CustoMaoDeObraTela.tsx:104 | disabled={!rel \|\| loading \|\| !!erro && !funcs.length} | CustoMaoDeObraTela.tsx:84 |
| aviso ou selo | O percentual de encargos precisa ser um número entre 0 e 300. Enquanto isso o relatório usa 0%. | CustoMaoDeObraTela.tsx:108 | encargos === null | CustoMaoDeObraTela.tsx:97 |
| aviso ou selo | Não foi possível montar o relatório completo: . | CustoMaoDeObraTela.tsx:109 | erro | CustoMaoDeObraTela.tsx:97 |
| aviso ou selo | Horas instaladas são as horas que cada pessoa fica à disposição da empresa, pela jornada — não as horas apont… | CustoMaoDeObraTela.tsx:113 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:102 |
| aviso ou selo | pessoa(s) sem salário ou valor de serviços cadastrado no RH: `${l.nome} (${l.tipo})` , . As horas delas apare… | CustoMaoDeObraTela.tsx:124 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E rel.semCusto.length > 0 | CustoMaoDeObraTela.tsx:119 |
| aviso ou selo | Terceiro(s) sem "Valor dos serviços", usei o salário que está no cadastro: , . | CustoMaoDeObraTela.tsx:130 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E rel.terceiroComSalario.length > 0 | CustoMaoDeObraTela.tsx:123 |
| aviso ou selo | pessoa(s) sem data de admissão foram contadas desde o começo do mês: , . | CustoMaoDeObraTela.tsx:135 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E rel.semDataDeEntrada.length > 0 | CustoMaoDeObraTela.tsx:128 |
| aviso ou selo | pessoa(s) desligada(s) sem data de desligamento ficaram de fora (não dá para saber até quando contar). | CustoMaoDeObraTela.tsx:140 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E rel.desligadosSemData > 0 | CustoMaoDeObraTela.tsx:128 |
| coluna | Departamento | CustoMaoDeObraTela.tsx:156 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:143 |
| coluna | Pessoas | CustoMaoDeObraTela.tsx:156 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:143 |
| coluna | Horas instaladas | CustoMaoDeObraTela.tsx:156 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:143 |
| coluna | Custo da folha | CustoMaoDeObraTela.tsx:157 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:144 |
| coluna | R$/hora (folha) | CustoMaoDeObraTela.tsx:157 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:144 |
| coluna | Custo com % de encargos | CustoMaoDeObraTela.tsx:158 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:145 |
| coluna | R$/hora (com encargos) | CustoMaoDeObraTela.tsx:158 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:145 |
| coluna | Departamento | CustoMaoDeObraTela.tsx:193 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:179 |
| coluna | Pessoas | CustoMaoDeObraTela.tsx:193 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:179 |
| coluna | Horas instaladas | CustoMaoDeObraTela.tsx:193 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:179 |
| coluna | Custo dos serviços | CustoMaoDeObraTela.tsx:194 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:180 |
| coluna | R$/hora | CustoMaoDeObraTela.tsx:194 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:180 |
| botão ou clique | Botao: Esconder Mostrar [onClick={() => setMostrarPessoas(v => !v)}] | CustoMaoDeObraTela.tsx:223 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) | CustoMaoDeObraTela.tsx:209 |
| coluna | Nome | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |
| coluna | Tipo | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |
| coluna | Departamento | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |
| coluna | De | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |
| coluna | Até | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |
| coluna | Dias úteis | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |
| coluna | Horas por dia | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |
| coluna | Horas | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |
| coluna | Custo do mês cheio | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |
| coluna | Custo no período | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas | CustoMaoDeObraTela.tsx:214 |

## src/CargaDoPcpTela.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | : | CargaDoPcpTela.tsx:36 | mostrarTipos | CargaDoPcpTela.tsx:37 |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos' }, ...tipos.map((t) => ({ id: t, rotulo: t }))]} | CargaDoPcpTela.tsx:71 | tipos.length > 1 | CargaDoPcpTela.tsx:64 |
| aviso ou selo | Não foi possível ler as OPs do PCP ( ). Isto NÃO quer dizer que não chegou nenhuma. | CargaDoPcpTela.tsx:74 | erro | CargaDoPcpTela.tsx:73 |
| botão ou clique | Botao: Tentar de novo [onClick={lerDeNovo}] | CargaDoPcpTela.tsx:74 | erro | CargaDoPcpTela.tsx:73 |
| coluna | Semana | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) | CargaDoPcpTela.tsx:87 |
| coluna | Chegaram ao PCP | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) | CargaDoPcpTela.tsx:87 |
| coluna | Liberadas ao kiting | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) | CargaDoPcpTela.tsx:87 |
| coluna | Foram à produção | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) | CargaDoPcpTela.tsx:87 |
| coluna | Entrou − saiu | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) | CargaDoPcpTela.tsx:87 |
| aviso ou selo | em curso | CargaDoPcpTela.tsx:94 | NÃO (carregando) E NÃO (erro \|\| !ops) E l.semana.emCurso | CargaDoPcpTela.tsx:93 |

## src/DevolucoesPorVeiculoTela.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aba ou filtro | Chips {PERIODOS.map((p) => ({ id: p.id, rotulo: p.rotulo }))} | DevolucoesPorVeiculoTela.tsx:47 | sempre | DevolucoesPorVeiculoTela.tsx:43 |
| aviso ou selo | Não foi possível ler as devoluções ( ). Isto NÃO quer dizer que não houve devolução. | DevolucoesPorVeiculoTela.tsx:49 | estado.erro | DevolucoesPorVeiculoTela.tsx:50 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa((n) => n + 1)}] | DevolucoesPorVeiculoTela.tsx:49 | estado.erro | DevolucoesPorVeiculoTela.tsx:50 |
| aviso ou selo | Atenção: . | DevolucoesPorVeiculoTela.tsx:53 | !estado.erro && estado.erroDoHistorico | DevolucoesPorVeiculoTela.tsx:54 |
| coluna | Veículo | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) | DevolucoesPorVeiculoTela.tsx:68 |
| coluna | Devoluções | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) | DevolucoesPorVeiculoTela.tsx:68 |
| coluna | OPs | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) | DevolucoesPorVeiculoTela.tsx:68 |
| coluna | Por categoria | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) | DevolucoesPorVeiculoTela.tsx:68 |
| coluna | Últimas | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) | DevolucoesPorVeiculoTela.tsx:68 |
| aviso ou selo | : | DevolucoesPorVeiculoTela.tsx:77 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) | DevolucoesPorVeiculoTela.tsx:78 |
| aviso ou selo | Sem categoria: | DevolucoesPorVeiculoTela.tsx:78 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) E g.semCategoria > 0 | DevolucoesPorVeiculoTela.tsx:78 |
| botão ou clique | Botao: Ocultar `Ver ${g.ultimas.length}` [onClick={() => setAberto(aberto === g.chave ? null : g.chave)}] | DevolucoesPorVeiculoTela.tsx:82 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) | DevolucoesPorVeiculoTela.tsx:83 |

## src/HorasExtrasDasDemandasTela.tsx (5)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as demandas ( ). Isto NÃO quer dizer que ninguém fez hora extra. | HorasExtrasDasDemandasTela.tsx:33 | erro | HorasExtrasDasDemandasTela.tsx:33 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(n => n + 1)}] | HorasExtrasDasDemandasTela.tsx:33 | erro | HorasExtrasDasDemandasTela.tsx:33 |
| coluna | Pessoa | HorasExtrasDasDemandasTela.tsx:36 | NÃO (erro) E NÃO (!pessoas) E NÃO (!pessoas.length) | HorasExtrasDasDemandasTela.tsx:36 |
| coluna | Hora extra | HorasExtrasDasDemandasTela.tsx:36 | NÃO (erro) E NÃO (!pessoas) E NÃO (!pessoas.length) | HorasExtrasDasDemandasTela.tsx:36 |
| coluna | Em quê | HorasExtrasDasDemandasTela.tsx:36 | NÃO (erro) E NÃO (!pessoas) E NÃO (!pessoas.length) | HorasExtrasDasDemandasTela.tsx:36 |

## src/BomCertaDePrimeiraTela.tsx (34)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | : | BomCertaDePrimeiraTela.tsx:41 | sempre | BomCertaDePrimeiraTela.tsx:43 |
| aviso ou selo | Sem categoria: | BomCertaDePrimeiraTela.tsx:42 | resumo.semCategoria > 0 | BomCertaDePrimeiraTela.tsx:43 |
| aba ou filtro | Chips {periodos.map((p) => ({ id: p.id, rotulo: p.rotulo }))} | BomCertaDePrimeiraTela.tsx:98 | sempre | BomCertaDePrimeiraTela.tsx:94 |
| aviso ou selo | Não foi possível ler as OPs liberadas e as devoluções ( ). Isto NÃO quer dizer que todas estejam certas. | BomCertaDePrimeiraTela.tsx:100 | erro | BomCertaDePrimeiraTela.tsx:102 |
| botão ou clique | Botao: Tentar de novo [onClick={lerDeNovo}] | BomCertaDePrimeiraTela.tsx:100 | erro | BomCertaDePrimeiraTela.tsx:102 |
| aviso ou selo | Atenção: . | BomCertaDePrimeiraTela.tsx:104 | !erro && dados?.aviso | BomCertaDePrimeiraTela.tsx:106 |
| aviso ou selo | <SelosDeCategoria resumo={resumo} /> | BomCertaDePrimeiraTela.tsx:109 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) | BomCertaDePrimeiraTela.tsx:114 |
| coluna | Mês | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) | BomCertaDePrimeiraTela.tsx:117 |
| coluna | OPs liberadas | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) | BomCertaDePrimeiraTela.tsx:117 |
| coluna | Voltaram | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) | BomCertaDePrimeiraTela.tsx:117 |
| coluna | BOM certa | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) | BomCertaDePrimeiraTela.tsx:117 |
| coluna | Devoluções | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) | BomCertaDePrimeiraTela.tsx:117 |
| coluna | (sem texto) | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) | BomCertaDePrimeiraTela.tsx:117 |
| botão ou clique | Botao: Aberto abaixo Ver este mês [onClick={() => setPeriodoId(p.id)}] | BomCertaDePrimeiraTela.tsx:124 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E disabled={p.id === periodo.id} | BomCertaDePrimeiraTela.tsx:126 |
| coluna | Veículo | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) | BomCertaDePrimeiraTela.tsx:137 |
| coluna | OPs liberadas | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) | BomCertaDePrimeiraTela.tsx:137 |
| coluna | Voltaram | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) | BomCertaDePrimeiraTela.tsx:137 |
| coluna | BOM certa | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) | BomCertaDePrimeiraTela.tsx:137 |
| coluna | Por categoria | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) | BomCertaDePrimeiraTela.tsx:137 |
| aviso ou selo | : | BomCertaDePrimeiraTela.tsx:145 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) | BomCertaDePrimeiraTela.tsx:147 |
| aviso ou selo | Sem categoria: | BomCertaDePrimeiraTela.tsx:146 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) E v.semCategoria > 0 | BomCertaDePrimeiraTela.tsx:147 |
| botão ou clique | Botao: Mostrar os veículos [onClick={() => setTodosOsVeiculos(true)}] | BomCertaDePrimeiraTela.tsx:155 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E veiculos.length > LINHAS_A_VISTA && !todosOsVeiculos | BomCertaDePrimeiraTela.tsx:157 |
| coluna | Item | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) | BomCertaDePrimeiraTela.tsx:166 |
| coluna | Vezes | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) | BomCertaDePrimeiraTela.tsx:166 |
| coluna | OPs | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) | BomCertaDePrimeiraTela.tsx:166 |
| coluna | Veículos | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) | BomCertaDePrimeiraTela.tsx:166 |
| coluna | Por categoria | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) | BomCertaDePrimeiraTela.tsx:166 |
| aviso ou selo | : | BomCertaDePrimeiraTela.tsx:174 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) | BomCertaDePrimeiraTela.tsx:176 |
| botão ou clique | Botao: Mostrar os itens [onClick={() => setTodosOsItens(true)}] | BomCertaDePrimeiraTela.tsx:183 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E itens.itens.length > LINHAS_A_VISTA && !todosOsItens | BomCertaDePrimeiraTela.tsx:185 |
| aviso ou selo | últimos 30 dias | BomCertaDePrimeiraTela.tsx:199 | sempre | BomCertaDePrimeiraTela.tsx:198 |
| botão ou clique | Botao: Ver o relatório [onClick={() => abrirComoLink(montarEnderecoDaAba('relatorios', ['bo…] | BomCertaDePrimeiraTela.tsx:200 | sempre | BomCertaDePrimeiraTela.tsx:200 |
| aviso ou selo | Não foi possível ler a BOM certa de primeira ( ). | BomCertaDePrimeiraTela.tsx:204 | erro | BomCertaDePrimeiraTela.tsx:203 |
| botão ou clique | Botao: Tentar de novo [onClick={lerDeNovo}] | BomCertaDePrimeiraTela.tsx:204 | erro | BomCertaDePrimeiraTela.tsx:203 |
| aviso ou selo | <SelosDeCategoria resumo={resumo} /> | BomCertaDePrimeiraTela.tsx:212 | resumo && !erro | BomCertaDePrimeiraTela.tsx:211 |

