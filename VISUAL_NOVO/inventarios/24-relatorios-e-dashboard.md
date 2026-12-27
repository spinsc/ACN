# Inventário: etapa 24, Relatórios e Dashboard

Feito sobre `origin/main` 382ed14f, antes de mexer. Além deste rascunho, `ferramentas/visual_novo/relatorios_de_antes.json` guarda o retrato de cada relatório na versão anterior (colunas, linhas, números, botões e campos, com dados inventados).

# Inventário

Feito sobre `origin/main` 382ed14f. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/RelatoriosTab.tsx (196)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: ... [onClick={k.onClick}] | RelatoriosTab.tsx:65 | sempre |  |
| campo | input {ini} | RelatoriosTab.tsx:79 | sempre |  |
| campo | input {fim} | RelatoriosTab.tsx:80 | sempre |  |
| botão ou clique | Botao: Filtrar [onClick={onFiltrar}] | RelatoriosTab.tsx:81 | sempre |  |
| botão ou clique | Botao: Imprimir [onClick={()=>window.print()}] | RelatoriosTab.tsx:82 | imprimir |  |
| impressão ou planilha | window.print | RelatoriosTab.tsx:82 | imprimir |  |
| botão ou clique | Botao: "Imprimir" [onClick={()=>window.print()}] | RelatoriosTab.tsx:89 | sempre |  |
| impressão ou planilha | window.print | RelatoriosTab.tsx:89 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'relatorios', aba, chave: 'mes', padrao: atual, validar: v => v === 'todos' \|\| … | RelatoriosTab.tsx:96 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'relatorios', aba: 'area', chave: 'setor', padrao: 'Chicotes', validar: v => SETO… | RelatoriosTab.tsx:102 | sempre |  |
| aba ou filtro | Chips {SETORES_DEMANDA.map(s => ({ id: s, rotulo: s }))} | RelatoriosTab.tsx:138 | sempre |  |
| campo | input {ini} | RelatoriosTab.tsx:140 | sempre |  |
| campo | input {fim} | RelatoriosTab.tsx:141 | sempre |  |
| botão ou clique | Botao: Filtrar [onClick={buscar}] | RelatoriosTab.tsx:142 | sempre |  |
| coluna | Data | RelatoriosTab.tsx:162 | NÃO (carregando) E NÃO (dados.length===0) |  |
| coluna | OP | RelatoriosTab.tsx:162 | NÃO (carregando) E NÃO (dados.length===0) |  |
| coluna | Descrição | RelatoriosTab.tsx:162 | NÃO (carregando) E NÃO (dados.length===0) |  |
| coluna | Status | RelatoriosTab.tsx:162 | NÃO (carregando) E NÃO (dados.length===0) |  |
| coluna | Responsável | RelatoriosTab.tsx:163 | NÃO (carregando) E NÃO (dados.length===0) |  |
| coluna | Abertura | RelatoriosTab.tsx:163 | NÃO (carregando) E NÃO (dados.length===0) |  |
| coluna | Conclusão | RelatoriosTab.tsx:163 | NÃO (carregando) E NÃO (dados.length===0) |  |
| coluna | Tempo | RelatoriosTab.tsx:163 | NÃO (carregando) E NÃO (dados.length===0) |  |
| aviso ou selo | <Selo status={d.status} /> | RelatoriosTab.tsx:174 | NÃO (carregando) E NÃO (dados.length===0) |  |
| botão ou clique | Botao: Agrupar: ON Agrupar: OFF [onClick={()=>setAgrupar(!agrupar)}] | RelatoriosTab.tsx:233 | sempre |  |
| coluna | OP | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar |  |
| coluna | Veículo | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar |  |
| coluna | Tipo | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar |  |
| coluna | Status | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar |  |
| coluna | Técnicos | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar |  |
| coluna | Início Prod. | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar |  |
| coluna | Fim Prod. | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar |  |
| coluna | Tempo | RelatoriosTab.tsx:260 | NÃO (carregando) E NÃO (ops.length===0) E agrupar |  |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:269 | NÃO (carregando) E NÃO (ops.length===0) E agrupar |  |
| coluna | OP | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) |  |
| coluna | Veículo | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) |  |
| coluna | Tipo | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) |  |
| coluna | Status | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) |  |
| coluna | Executor | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) |  |
| coluna | Técnicos | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) |  |
| coluna | Início Prod. | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) |  |
| coluna | Tempo | RelatoriosTab.tsx:286 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) |  |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:295 | NÃO (carregando) E NÃO (ops.length===0) E NÃO (agrupar) |  |
| aba ou filtro | Chips {['Todos','Em Andamento','Paradas','Finalizadas'].map(s => ({ id: s, rotulo: s }))} | RelatoriosTab.tsx:361 | sempre |  |
| coluna | Data Entrada | RelatoriosTab.tsx:379 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | OP | RelatoriosTab.tsx:379 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Veículo | RelatoriosTab.tsx:379 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Tipo Projeto | RelatoriosTab.tsx:379 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Status | RelatoriosTab.tsx:380 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Prev. Entrega | RelatoriosTab.tsx:380 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Engenharia | RelatoriosTab.tsx:380 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Produção | RelatoriosTab.tsx:380 | NÃO (carregando) E NÃO (lista.length===0) |  |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:393 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | OP | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Veículo | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Cliente | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Tipo | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Status | RelatoriosTab.tsx:449 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Entrada | RelatoriosTab.tsx:450 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Prev. Entrega | RelatoriosTab.tsx:450 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Data Entrega | RelatoriosTab.tsx:450 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Responsável Prod. | RelatoriosTab.tsx:450 | NÃO (carregando) E NÃO (ops.length===0) |  |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:460 | NÃO (carregando) E NÃO (ops.length===0) |  |
| link e endereço | useFiltroNoEndereco({ tela: 'relatorios', aba: 'porsetor', chave: 'setor', padrao: 'Todos', validar: v => v =… | RelatoriosTab.tsx:486 | sempre |  |
| aba ou filtro | Chips {['Todos',...Object.keys(SETORES_STATUS)].map(s => ({ id: s, rotulo: s }))} | RelatoriosTab.tsx:508 | sempre |  |
| coluna | OP | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Veículo | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Cliente | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Tipo | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Status | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Entrada | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) |  |
| coluna | Prev. Entrega | RelatoriosTab.tsx:524 | NÃO (carregando) E NÃO (lista.length===0) |  |
| aviso ou selo | <Selo status={o.status_geral} /> | RelatoriosTab.tsx:534 | NÃO (carregando) E NÃO (lista.length===0) |  |
| aviso ou selo | <Selo familia="erro" ponto={false}> | RelatoriosTab.tsx:580 | sempre |  |
| coluna | OP | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Veículo | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Cliente | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Setor Atual | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Status | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Prev. Entrega | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Atraso | RelatoriosTab.tsx:591 | NÃO (carregando) E NÃO (ops.length===0) |  |
| aviso ou selo | <Selo familia="erro" ponto={false}> | RelatoriosTab.tsx:600 | NÃO (carregando) E NÃO (ops.length===0) |  |
| aba ou filtro | Chips {[ { id: 'rec', rotulo: `Recebimentos de Mercadoria (${recebimentos.length})` }, { id: 'env', rotulo: `… | RelatoriosTab.tsx:694 | sempre |  |
| aviso ou selo | <Selo familia="info" ponto={false}> | RelatoriosTab.tsx:703 | aba==='rec' |  |
| aviso ou selo | <Faixa tom="erro"> | RelatoriosTab.tsx:706 | aba==='rec' E erroEntregas |  |
| coluna | Nº Pedido | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) |  |
| coluna | Descrição | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) |  |
| coluna | Fornecedor | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) |  |
| coluna | Qtd | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) |  |
| coluna | Prev. Recebimento | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) |  |
| coluna | Valor | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) |  |
| coluna | Status | RelatoriosTab.tsx:708 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) |  |
| aviso ou selo | — | RelatoriosTab.tsx:719 | aba==='rec' E NÃO (carregando) E NÃO (recebimentos.length===0) |  |
| aviso ou selo | <Selo familia="ok" ponto={false}> | RelatoriosTab.tsx:729 | aba==='env' |  |
| coluna | OP | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) |  |
| coluna | Veículo | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) |  |
| coluna | Cliente | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) |  |
| coluna | Tipo | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) |  |
| coluna | Status | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) |  |
| coluna | Data Entrega | RelatoriosTab.tsx:733 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) |  |
| aviso ou selo | <Selo familia="ok"> | RelatoriosTab.tsx:742 | aba==='env' E NÃO (carregando) E NÃO (envios.length===0) |  |
| aviso ou selo | Não foi possível ler as demandas avulsas ( ). Isto NÃO quer dizer que não haja nenhuma. | RelatoriosTab.tsx:794 | NÃO (carregando) E erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={buscar}] | RelatoriosTab.tsx:794 | NÃO (carregando) E erro |  |
| coluna | Data | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) |  |
| coluna | Setor | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) |  |
| coluna | Descrição | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) |  |
| coluna | Status | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) |  |
| coluna | Responsável | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) |  |
| coluna | Tempo | RelatoriosTab.tsx:795 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) |  |
| aviso ou selo | <Selo status={d.status} /> | RelatoriosTab.tsx:801 | NÃO (carregando) E NÃO (erro) E NÃO (dados.length===0) |  |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | RelatoriosTab.tsx:839 | sempre |  |
| coluna | OP | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Veículo | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Cliente | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Motivo | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Entrada | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Prev. Entrega | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) |  |
| coluna | Dias Parada | RelatoriosTab.tsx:850 | NÃO (carregando) E NÃO (ops.length===0) |  |
| aviso ou selo | <Selo familia="atencao"> | RelatoriosTab.tsx:858 | NÃO (carregando) E NÃO (ops.length===0) |  |
| aviso ou selo | <Selo familia="info" ponto={false}> | RelatoriosTab.tsx:966 | sempre |  |
| aviso ou selo | % | RelatoriosTab.tsx:967 | sempre |  |
| coluna | Pedido | RelatoriosTab.tsx:973 | sempre |  |
| coluna | Descrição | RelatoriosTab.tsx:974 | sempre |  |
| coluna | Fornecedor | RelatoriosTab.tsx:975 | sempre |  |
| coluna | Status | RelatoriosTab.tsx:976 | sempre |  |
| coluna | Data | RelatoriosTab.tsx:977 | sempre |  |
| coluna | Valor | RelatoriosTab.tsx:978 | sempre |  |
| aviso ou selo | — | RelatoriosTab.tsx:987 | sempre |  |
| campo | input {mes} | RelatoriosTab.tsx:1102 | sempre |  |
| botão ou clique | Botao: Todos [onClick={() => setMes('')}] | RelatoriosTab.tsx:1104 | mes |  |
| aba ou filtro | Chips {FUNIS.map(f => ({ id: f.id, rotulo: f.label }))} | RelatoriosTab.tsx:1107 | sempre |  |
| coluna | Vendedor | RelatoriosTab.tsx:1129 | NÃO (loading) E NÃO (linhas.length === 0) |  |
| coluna | Funil | RelatoriosTab.tsx:1130 | NÃO (loading) E NÃO (linhas.length === 0) |  |
| coluna | Propostas | RelatoriosTab.tsx:1131 | NÃO (loading) E NÃO (linhas.length === 0) |  |
| coluna | Markup Médio | RelatoriosTab.tsx:1132 | NÃO (loading) E NÃO (linhas.length === 0) |  |
| coluna | dourado 🥇 ● | RelatoriosTab.tsx:1135 | NÃO (loading) E NÃO (linhas.length === 0) |  |
| mensagem | 'Não foi possível gerar o documento: ' + (e?.message \|\| e) | RelatoriosTab.tsx:1283 | se !tratarFalhaDeArquivoNovo(e) |  |
| campo | input {mes} | RelatoriosTab.tsx:1294 | sempre |  |
| aba ou filtro | Chips {[ { id:'vendedores', rotulo:'Vendedores' }, { id:'producao', rotulo:'Produção, Serralheria e Adaptação… | RelatoriosTab.tsx:1296 | sempre |  |
| botão ou clique | Botao: Gerando… Emitir documento detalhado (PDF) [onClick={emitirDocumentoPdf}] | RelatoriosTab.tsx:1306 | visao === 'vendedores' E disabled={emitindo \|\| loading \|\| !!erro} |  |
| aviso ou selo | Não consegui ler as OPs faturadas de : | RelatoriosTab.tsx:1318 | NÃO (visao === 'producao') E NÃO (loading) E erro |  |
| aviso ou selo | Vendedores com OPs faturadas mas sem comissão cadastrada no RH: , | RelatoriosTab.tsx:1330 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E semCadastro.length > 0 |  |
| aviso ou selo | Vendedor com OPs faturadas mas sem percentual de comissão cadastrado (a comissão sai R$ 0,00): , . O percentu… | RelatoriosTab.tsx:1337 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E vendedoresSemPercentual.length > 0 |  |
| coluna | OP | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 |  |
| coluna | Cliente | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 |  |
| coluna | Vendedor na OP | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 |  |
| coluna | Motivo | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 |  |
| coluna | Valor Total | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 |  |
| coluna | NF em | RelatoriosTab.tsx:1350 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E opsSemComissao.length > 0 |  |
| aviso ou selo | <Selo familia="info" ponto={false}> | RelatoriosTab.tsx:1388 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) |  |
| coluna | OP | RelatoriosTab.tsx:1403 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) |  |
| coluna | Cliente | RelatoriosTab.tsx:1404 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) |  |
| coluna | Tipo | RelatoriosTab.tsx:1405 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) |  |
| coluna | Valor Total | RelatoriosTab.tsx:1406 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) |  |
| coluna | % | RelatoriosTab.tsx:1407 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) |  |
| coluna | Comissão | RelatoriosTab.tsx:1408 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) |  |
| coluna | NF em | RelatoriosTab.tsx:1409 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) |  |
| aviso ou selo | lote/ | RelatoriosTab.tsx:1423 | NÃO (visao === 'producao') E NÃO (loading) E NÃO (erro) E NÃO (comissoes.length === 0) E NÃO (c.opsVendedor.length === 0) E divisorDe(o) > 1 |  |
| mensagem | 'Não foi possível gerar o documento: ' + (e?.message \|\| e) | RelatoriosTab.tsx:1512 | se !tratarFalhaDeArquivoNovo(e) |  |
| aba ou filtro | Chips {[ { id:'faturada', rotulo:'Faturada', titulo:'OPs/OSs com NF emitida dentro do mês' }, { id:'a_faturar… | RelatoriosTab.tsx:1520 | sempre |  |
| campo | select "Origem" | RelatoriosTab.tsx:1524 | sempre |  |
| botão ou clique | Botao: Gerando… Emitir documento detalhado (PDF) [onClick={emitirDocumentoPdf}] | RelatoriosTab.tsx:1528 | disabled={emitindo \|\| loading \|\| !!erro \|\| (dados.length === 0 && semTecnico.length === 0)} |  |
| aviso ou selo | Não consegui calcular a comissão da produção de : | RelatoriosTab.tsx:1543 | NÃO (loading) E erro |  |
| aviso ou selo | OP/OS do período SEM técnico apontado (não geram comissão de produção): , ` e mais ${semTecnico.length - 12}`… | RelatoriosTab.tsx:1554 | NÃO (loading) E NÃO (erro) E semTecnico.length > 0 |  |
| aviso ou selo | Técnico com OP/OS mas sem percentual de comissão cadastrado (a comissão como responsável sai R$ 0,00): , . O … | RelatoriosTab.tsx:1561 | NÃO (loading) E NÃO (erro) E semPercentual.length > 0 |  |
| aviso ou selo | equipe Equipe dupla Dupla Individual | RelatoriosTab.tsx:1578 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) E grupos.length > 0 |  |
| coluna | Tipo | RelatoriosTab.tsx:1629 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | Nº | RelatoriosTab.tsx:1629 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | Cliente | RelatoriosTab.tsx:1629 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | NF | RelatoriosTab.tsx:1629 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | Concluída | RelatoriosTab.tsx:1630 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | faturada NF emitida Concluída (A Faturar) | RelatoriosTab.tsx:1630 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | Entrega | RelatoriosTab.tsx:1630 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | Valor Total | RelatoriosTab.tsx:1631 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | Mão de Obra | RelatoriosTab.tsx:1631 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | Base | RelatoriosTab.tsx:1631 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| coluna | Comissão | RelatoriosTab.tsx:1631 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| aviso ou selo | <Selo familia={i.tipo === 'OP' ? 'ok' : 'info'} ponto={false}> | RelatoriosTab.tsx:1639 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) |  |
| aviso ou selo | APOIO | RelatoriosTab.tsx:1640 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) E i.papel === 'apoio' |  |
| aviso ou selo | SERRALHERIA | RelatoriosTab.tsx:1641 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) E i.papel === 'serralheria' |  |
| aviso ou selo | lote/ | RelatoriosTab.tsx:1645 | NÃO (loading) E NÃO (erro) E NÃO (dados.length === 0) E i.qtdVeiculosLote > 1 |  |
| botão ou clique | Botao: Baixar Planilha (.xlsx) [onClick={exportar}] | RelatoriosTab.tsx:1792 | disabled={carregando \|\| linhasFiltradas.length===0} |  |
| aba ou filtro | Chips {['Todos','OP','OS'].map(t => ({ id: t, rotulo: t==='Todos'?'Todos':t==='OP'?'Somente OPs':'Somente OSs… | RelatoriosTab.tsx:1797 | sempre |  |
| coluna | Tipo | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) |  |
| coluna | Número | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) |  |
| coluna | Qtd | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) |  |
| coluna | Veículo | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) |  |
| coluna | Cliente | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) |  |
| coluna | Status | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) |  |
| coluna | Observações | RelatoriosTab.tsx:1814 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) |  |
| aviso ou selo | <Selo familia={l.tipo==='OP'?'info':'marca'} ponto={false}> | RelatoriosTab.tsx:1819 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) |  |
| aviso ou selo | sem modelo | RelatoriosTab.tsx:1825 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) E NÃO (l.tipo === 'OP' && l._op) E l.modelo==='—' |  |
| aviso ou selo | sem chassi | RelatoriosTab.tsx:1826 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) E NÃO (l.tipo === 'OP' && l._op) E l.chassi==='—' |  |
| aviso ou selo | sem placa | RelatoriosTab.tsx:1827 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) E NÃO (l.tipo === 'OP' && l._op) E l.placa==='—' E l.tipo==='OP' |  |
| aviso ou selo | `${s.qtd}x ` | RelatoriosTab.tsx:1834 | NÃO (carregando) E NÃO (linhasFiltradas.length===0) |  |
| link e endereço | useAbaNoEndereco({ tela: 'relatorios', permitida: a => a === 'markup' ? ehAdminOuGerente(currentUser) : a !==… | RelatoriosTab.tsx:1854 | sempre |  |
| aba ou filtro | Chips {ABAS.map(a => ({ id: a.id, rotulo: a.label }))} | RelatoriosTab.tsx:1881 | sempre |  |

## src/CustoMaoDeObraTela.tsx (35)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {mes} | CustoMaoDeObraTela.tsx:97 | sempre |  |
| campo | input "Ex.: 35" | CustoMaoDeObraTela.tsx:101 | sempre |  |
| botão ou clique | Botao: Imprimir [onClick={() => window.print()}] | CustoMaoDeObraTela.tsx:103 | sempre |  |
| impressão ou planilha | window.print | CustoMaoDeObraTela.tsx:103 | sempre |  |
| botão ou clique | Botao: Baixar planilha [onClick={baixarPlanilha}] | CustoMaoDeObraTela.tsx:104 | disabled={!rel \|\| loading \|\| !!erro && !funcs.length} |  |
| aviso ou selo | O percentual de encargos precisa ser um número entre 0 e 300. Enquanto isso o relatório usa 0%. | CustoMaoDeObraTela.tsx:108 | encargos === null |  |
| aviso ou selo | Não foi possível montar o relatório completo: . | CustoMaoDeObraTela.tsx:109 | erro |  |
| aviso ou selo | Horas instaladas são as horas que cada pessoa fica à disposição da empresa, pela jornada — não as horas apont… | CustoMaoDeObraTela.tsx:113 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| aviso ou selo | pessoa(s) sem salário ou valor de serviços cadastrado no RH: `${l.nome} (${l.tipo})` , . As horas delas apare… | CustoMaoDeObraTela.tsx:124 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E rel.semCusto.length > 0 |  |
| aviso ou selo | Terceiro(s) sem "Valor dos serviços", usei o salário que está no cadastro: , . | CustoMaoDeObraTela.tsx:130 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E rel.terceiroComSalario.length > 0 |  |
| aviso ou selo | pessoa(s) sem data de admissão foram contadas desde o começo do mês: , . | CustoMaoDeObraTela.tsx:135 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E rel.semDataDeEntrada.length > 0 |  |
| aviso ou selo | pessoa(s) desligada(s) sem data de desligamento ficaram de fora (não dá para saber até quando contar). | CustoMaoDeObraTela.tsx:140 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E rel.desligadosSemData > 0 |  |
| coluna | Departamento | CustoMaoDeObraTela.tsx:156 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | Pessoas | CustoMaoDeObraTela.tsx:156 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | Horas instaladas | CustoMaoDeObraTela.tsx:156 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | Custo da folha | CustoMaoDeObraTela.tsx:157 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | R$/hora (folha) | CustoMaoDeObraTela.tsx:157 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | Custo com % de encargos | CustoMaoDeObraTela.tsx:158 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | R$/hora (com encargos) | CustoMaoDeObraTela.tsx:158 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | Departamento | CustoMaoDeObraTela.tsx:193 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | Pessoas | CustoMaoDeObraTela.tsx:193 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | Horas instaladas | CustoMaoDeObraTela.tsx:193 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | Custo dos serviços | CustoMaoDeObraTela.tsx:194 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | R$/hora | CustoMaoDeObraTela.tsx:194 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| botão ou clique | Botao: Esconder Mostrar [onClick={() => setMostrarPessoas(v => !v)}] | CustoMaoDeObraTela.tsx:223 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) |  |
| coluna | Nome | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |
| coluna | Tipo | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |
| coluna | Departamento | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |
| coluna | De | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |
| coluna | Até | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |
| coluna | Dias úteis | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |
| coluna | Horas por dia | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |
| coluna | Horas | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |
| coluna | Custo do mês cheio | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |
| coluna | Custo no período | CustoMaoDeObraTela.tsx:228 | NÃO (loading) E NÃO (!rel) E NÃO (!funcs.length) E mostrarPessoas |  |

## src/CargaDoPcpTela.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | : | CargaDoPcpTela.tsx:36 | mostrarTipos |  |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos' }, ...tipos.map((t) => ({ id: t, rotulo: t }))]} | CargaDoPcpTela.tsx:71 | tipos.length > 1 |  |
| aviso ou selo | Não foi possível ler as OPs do PCP ( ). Isto NÃO quer dizer que não chegou nenhuma. | CargaDoPcpTela.tsx:74 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={lerDeNovo}] | CargaDoPcpTela.tsx:74 | erro |  |
| coluna | Semana | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) |  |
| coluna | Chegaram ao PCP | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) |  |
| coluna | Liberadas ao kiting | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) |  |
| coluna | Foram à produção | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) |  |
| coluna | Entrou − saiu | CargaDoPcpTela.tsx:88 | NÃO (carregando) E NÃO (erro \|\| !ops) |  |
| aviso ou selo | em curso | CargaDoPcpTela.tsx:94 | NÃO (carregando) E NÃO (erro \|\| !ops) E l.semana.emCurso |  |

## src/DevolucoesPorVeiculoTela.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aba ou filtro | Chips {PERIODOS.map((p) => ({ id: p.id, rotulo: p.rotulo }))} | DevolucoesPorVeiculoTela.tsx:47 | sempre |  |
| aviso ou selo | Não foi possível ler as devoluções ( ). Isto NÃO quer dizer que não houve devolução. | DevolucoesPorVeiculoTela.tsx:49 | estado.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa((n) => n + 1)}] | DevolucoesPorVeiculoTela.tsx:49 | estado.erro |  |
| aviso ou selo | Atenção: . | DevolucoesPorVeiculoTela.tsx:53 | !estado.erro && estado.erroDoHistorico |  |
| coluna | Veículo | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) |  |
| coluna | Devoluções | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) |  |
| coluna | OPs | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) |  |
| coluna | Por categoria | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) |  |
| coluna | Últimas | DevolucoesPorVeiculoTela.tsx:67 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) |  |
| aviso ou selo | : | DevolucoesPorVeiculoTela.tsx:77 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) |  |
| aviso ou selo | Sem categoria: | DevolucoesPorVeiculoTela.tsx:78 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) E g.semCategoria > 0 |  |
| botão ou clique | Botao: Ocultar `Ver ${g.ultimas.length}` [onClick={() => setAberto(aberto === g.chave ? null : g.chave)}] | DevolucoesPorVeiculoTela.tsx:82 | NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.linhas.length === 0) |  |

## src/HorasExtrasDasDemandasTela.tsx (5)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as demandas ( ). Isto NÃO quer dizer que ninguém fez hora extra. | HorasExtrasDasDemandasTela.tsx:33 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(n => n + 1)}] | HorasExtrasDasDemandasTela.tsx:33 | erro |  |
| coluna | Pessoa | HorasExtrasDasDemandasTela.tsx:36 | NÃO (erro) E NÃO (!pessoas) E NÃO (!pessoas.length) |  |
| coluna | Hora extra | HorasExtrasDasDemandasTela.tsx:36 | NÃO (erro) E NÃO (!pessoas) E NÃO (!pessoas.length) |  |
| coluna | Em quê | HorasExtrasDasDemandasTela.tsx:36 | NÃO (erro) E NÃO (!pessoas) E NÃO (!pessoas.length) |  |

## src/BomCertaDePrimeiraTela.tsx (34)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | : | BomCertaDePrimeiraTela.tsx:41 | sempre |  |
| aviso ou selo | Sem categoria: | BomCertaDePrimeiraTela.tsx:42 | resumo.semCategoria > 0 |  |
| aba ou filtro | Chips {periodos.map((p) => ({ id: p.id, rotulo: p.rotulo }))} | BomCertaDePrimeiraTela.tsx:98 | sempre |  |
| aviso ou selo | Não foi possível ler as OPs liberadas e as devoluções ( ). Isto NÃO quer dizer que todas estejam certas. | BomCertaDePrimeiraTela.tsx:100 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={lerDeNovo}] | BomCertaDePrimeiraTela.tsx:100 | erro |  |
| aviso ou selo | Atenção: . | BomCertaDePrimeiraTela.tsx:104 | !erro && dados?.aviso |  |
| aviso ou selo | <SelosDeCategoria resumo={resumo} /> | BomCertaDePrimeiraTela.tsx:109 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) |  |
| coluna | Mês | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) |  |
| coluna | OPs liberadas | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) |  |
| coluna | Voltaram | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) |  |
| coluna | BOM certa | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) |  |
| coluna | Devoluções | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) |  |
| coluna | (sem texto) | BomCertaDePrimeiraTela.tsx:115 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) |  |
| botão ou clique | Botao: Aberto abaixo Ver este mês [onClick={() => setPeriodoId(p.id)}] | BomCertaDePrimeiraTela.tsx:124 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E disabled={p.id === periodo.id} |  |
| coluna | Veículo | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) |  |
| coluna | OPs liberadas | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) |  |
| coluna | Voltaram | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) |  |
| coluna | BOM certa | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) |  |
| coluna | Por categoria | BomCertaDePrimeiraTela.tsx:135 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) |  |
| aviso ou selo | : | BomCertaDePrimeiraTela.tsx:145 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) |  |
| aviso ou selo | Sem categoria: | BomCertaDePrimeiraTela.tsx:146 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (veiculos.length === 0) E v.semCategoria > 0 |  |
| botão ou clique | Botao: Mostrar os veículos [onClick={() => setTodosOsVeiculos(true)}] | BomCertaDePrimeiraTela.tsx:155 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E veiculos.length > LINHAS_A_VISTA && !todosOsVeiculos |  |
| coluna | Item | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) |  |
| coluna | Vezes | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) |  |
| coluna | OPs | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) |  |
| coluna | Veículos | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) |  |
| coluna | Por categoria | BomCertaDePrimeiraTela.tsx:164 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) |  |
| aviso ou selo | : | BomCertaDePrimeiraTela.tsx:174 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E NÃO (itens.itens.length === 0) |  |
| botão ou clique | Botao: Mostrar os itens [onClick={() => setTodosOsItens(true)}] | BomCertaDePrimeiraTela.tsx:183 | NÃO (carregando) E NÃO (erro \|\| !resumo \|\| !itens) E itens.itens.length > LINHAS_A_VISTA && !todosOsItens |  |
| aviso ou selo | últimos 30 dias | BomCertaDePrimeiraTela.tsx:199 | sempre |  |
| botão ou clique | Botao: Ver o relatório [onClick={() => abrirComoLink(montarEnderecoDaAba('relatorios', ['bo…] | BomCertaDePrimeiraTela.tsx:200 | sempre |  |
| aviso ou selo | Não foi possível ler a BOM certa de primeira ( ). | BomCertaDePrimeiraTela.tsx:204 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={lerDeNovo}] | BomCertaDePrimeiraTela.tsx:204 | erro |  |
| aviso ou selo | <SelosDeCategoria resumo={resumo} /> | BomCertaDePrimeiraTela.tsx:212 | resumo && !erro |  |

