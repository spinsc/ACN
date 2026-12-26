# Inventário

Feito sobre `origin/main` 74b842ea. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/FluxoDeCaixaTela.tsx (59)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | abrirOpPeloEndereco(a.opl) | FluxoDeCaixaTela.tsx:31 | se a.tipo === 'op' | FluxoDeCaixaTela.tsx:39 |
| coluna | Data | FluxoDeCaixaTela.tsx:42 | sempre | FluxoDeCaixaTela.tsx:49 |
| coluna | Origem | FluxoDeCaixaTela.tsx:42 | sempre | FluxoDeCaixaTela.tsx:49 |
| coluna | Quem | FluxoDeCaixaTela.tsx:42 | sempre | FluxoDeCaixaTela.tsx:49 |
| coluna | Detalhe | FluxoDeCaixaTela.tsx:42 | sempre | FluxoDeCaixaTela.tsx:49 |
| coluna | Empresa | FluxoDeCaixaTela.tsx:42 | sempre | FluxoDeCaixaTela.tsx:49 |
| coluna | Valor | FluxoDeCaixaTela.tsx:42 | sempre | FluxoDeCaixaTela.tsx:49 |
| coluna | Ações | FluxoDeCaixaTela.tsx:42 | sempre | FluxoDeCaixaTela.tsx:49 |
| aviso ou selo | previsto | FluxoDeCaixaTela.tsx:47 | m.certeza === 'previsto' | FluxoDeCaixaTela.tsx:54 |
| botão ou clique | Botao: {`Abrir ${m.nome}`} [onClick={() => aoAbrir(m)}] | FluxoDeCaixaTela.tsx:52 | m.abrir | FluxoDeCaixaTela.tsx:59 |
| janela ou peça | Janela: Não foi possível ler as contas. Feche e clique em Atualizar. O saldo dos bancos é de quem tem "Ver sa… | FluxoDeCaixaTela.tsx:108 | sempre | FluxoDeCaixaTela.tsx:144 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FluxoDeCaixaTela.tsx:108 | sempre | FluxoDeCaixaTela.tsx:144 |
| aviso ou selo | Não foi possível ler as contas. Feche e clique em Atualizar. | FluxoDeCaixaTela.tsx:109 | !fluxo | FluxoDeCaixaTela.tsx:145 |
| aviso ou selo | <Faixa tom="erro"> | FluxoDeCaixaTela.tsx:110 | erro | FluxoDeCaixaTela.tsx:149 |
| campo | input "fx-dia" | FluxoDeCaixaTela.tsx:117 | fluxo E !semSaldos | FluxoDeCaixaTela.tsx:153 |
| aviso ou selo | Nenhuma conta bancária ativa (Financeiro › Conciliação bancária › Contas bancárias). | FluxoDeCaixaTela.tsx:118 | fluxo E !semSaldos E !fluxo.contas.filter(c => c.ativo).length | FluxoDeCaixaTela.tsx:154 |
| campo | CampoMoeda {`Saldo de ${c.apelido}`} | FluxoDeCaixaTela.tsx:126 | fluxo E !semSaldos | FluxoDeCaixaTela.tsx:162 |
| campo | input | FluxoDeCaixaTela.tsx:127 | fluxo E !semSaldos | FluxoDeCaixaTela.tsx:163 |
| botão ou clique | Botao: Salvar saldo [onClick={() => salvarSaldo(c.id, c.apelido)}] | FluxoDeCaixaTela.tsx:128 | fluxo E !semSaldos E disabled={ocupado \|\| v.saldo === ''} | FluxoDeCaixaTela.tsx:164 |
| campo | input "fx-prazo" | FluxoDeCaixaTela.tsx:137 | fluxo | FluxoDeCaixaTela.tsx:173 |
| botão ou clique | Botao: Salvar prazo [onClick={salvarPrazo}] | FluxoDeCaixaTela.tsx:138 | fluxo E disabled={ocupado \|\| prazo === String(fluxo.prazoPadrao)} | FluxoDeCaixaTela.tsx:174 |
| campo | input "fx-folha-dia" | FluxoDeCaixaTela.tsx:147 | fluxo E folha | FluxoDeCaixaTela.tsx:183 |
| campo | input "em branco = só salários" | FluxoDeCaixaTela.tsx:149 | fluxo E folha | FluxoDeCaixaTela.tsx:185 |
| botão ou clique | Botao: Salvar folha [onClick={salvarFolha}] | FluxoDeCaixaTela.tsx:150 | fluxo E folha E disabled={ocupado \|\| !diaDaFolha} | FluxoDeCaixaTela.tsx:186 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'fluxo_de_caixa', chave: 'ver', padrao: 'semana', validar: vis… | FluxoDeCaixaTela.tsx:165 | sempre | FluxoDeCaixaTela.tsx:208 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'fluxo_de_caixa', chave: 'empresa', padrao: TODAS_AS_EMPRESAS,… | FluxoDeCaixaTela.tsx:166 | sempre | FluxoDeCaixaTela.tsx:208 |
| impressão ou planilha | baixarPlanilha | FluxoDeCaixaTela.tsx:206 | sempre | FluxoDeCaixaTela.tsx:245 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FluxoDeCaixaTela.tsx:228 | disabled={carregando} | FluxoDeCaixaTela.tsx:336 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FluxoDeCaixaTela.tsx:230 | disabled={carregando \|\| !montado} | FluxoDeCaixaTela.tsx:337 |
| botão ou clique | Botao: Prazo das vendas Saldo das contas e prazo [onClick={() => { setAviso(null); setSaldos(true); }}] | FluxoDeCaixaTela.tsx:231 | disabled={carregando \|\| !fluxo} | FluxoDeCaixaTela.tsx:338 |
| aviso ou selo | Os números estão INCOMPLETOS. Não foi possível ler: ; . | FluxoDeCaixaTela.tsx:240 | montado && montado.naoLidos.length > 0 | FluxoDeCaixaTela.tsx:336 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FluxoDeCaixaTela.tsx:240 | montado && montado.naoLidos.length > 0 | FluxoDeCaixaTela.tsx:336 |
| aviso ou selo | <Faixa tom={aviso.tom}> | FluxoDeCaixaTela.tsx:242 | aviso | FluxoDeCaixaTela.tsx:353 |
| aviso ou selo | em conta(s) a pagar já vencida(s) estão saindo hoje . Dê baixa no que já foi pago. | FluxoDeCaixaTela.tsx:243 | vencidas.length > 0 | FluxoDeCaixaTela.tsx:353 |
| botão ou clique | Botao: Ver quais [onClick={verVencidas}] | FluxoDeCaixaTela.tsx:243 | vencidas.length > 0 | FluxoDeCaixaTela.tsx:353 |
| aviso ou selo | Só com o que já está lançado, o saldo fica negativo em ( ). | FluxoDeCaixaTela.tsx:244 | negativoLancado | FluxoDeCaixaTela.tsx:354 |
| aviso ou selo | Com o previsto, o saldo fica negativo em ( ). | FluxoDeCaixaTela.tsx:245 | !negativoLancado && negativoPrevisto | FluxoDeCaixaTela.tsx:355 |
| aviso ou selo | O saldo dos bancos aparece só para quem tem "Ver saldos e extratos" (o Admin marca em Admin › Usuários). Aqui… | FluxoDeCaixaTela.tsx:246 | semSaldos | FluxoDeCaixaTela.tsx:356 |
| aviso ou selo | Sem saldo de partida: , . O saldo mostrado não inclui essa(s) conta(s). Sem saldo, a tela mostra só as entrad… | FluxoDeCaixaTela.tsx:248 | !semSaldos && partida && partida.faltando.length > 0 | FluxoDeCaixaTela.tsx:358 |
| botão ou clique | Botao: Informar [onClick={() => setSaldos(true)}] | FluxoDeCaixaTela.tsx:248 | !semSaldos && partida && partida.faltando.length > 0 | FluxoDeCaixaTela.tsx:358 |
| aviso ou selo | pessoa(s) CLT ativa(s) sem salário na ficha: a folha sai menor. Complete em RH › Colaboradores. | FluxoDeCaixaTela.tsx:250 | montado?.folha?.pode && montado.folha.semSalario > 0 | FluxoDeCaixaTela.tsx:361 |
| aviso ou selo | Saldo desatualizado: `${c.conta.apelido} (${dataBR(c.dia)}, há ${diasEntre(c.dia, hoje)} dias)` , . | FluxoDeCaixaTela.tsx:251 | velhos.length > 0 | FluxoDeCaixaTela.tsx:358 |
| botão ou clique | Botao: Atualizar saldo [onClick={() => setSaldos(true)}] | FluxoDeCaixaTela.tsx:251 | velhos.length > 0 | FluxoDeCaixaTela.tsx:358 |
| botão ou clique | button: Saldo de hoje sem permissão `${partida.contas.length} conta(s)` informe o saldo [onClick={() => setSa… | FluxoDeCaixaTela.tsx:256 | montado E disabled={!fluxo \|\| semSaldos} | FluxoDeCaixaTela.tsx:358 |
| botão ou clique | button: Fora do saldo o que não entra na conta [onClick={irParaFora}] | FluxoDeCaixaTela.tsx:262 | montado | FluxoDeCaixaTela.tsx:280 |
| aba ou filtro | Chips {VISOES.map(v => ({ id: v.id, rotulo: v.rotulo }))} | FluxoDeCaixaTela.tsx:269 | montado | FluxoDeCaixaTela.tsx:261 |
| campo | select "Empresa" | FluxoDeCaixaTela.tsx:270 | montado | FluxoDeCaixaTela.tsx:343 |
| coluna | Período | FluxoDeCaixaTela.tsx:285 | montado | FluxoDeCaixaTela.tsx:377 |
| coluna | Entradas lançadas | FluxoDeCaixaTela.tsx:285 | montado | FluxoDeCaixaTela.tsx:377 |
| coluna | Entradas previstas | FluxoDeCaixaTela.tsx:285 | montado | FluxoDeCaixaTela.tsx:377 |
| coluna | Saídas lançadas | FluxoDeCaixaTela.tsx:285 | montado | FluxoDeCaixaTela.tsx:377 |
| coluna | Saídas previstas | FluxoDeCaixaTela.tsx:285 | montado | FluxoDeCaixaTela.tsx:377 |
| coluna | Saldo só com o lançado | FluxoDeCaixaTela.tsx:285 | montado | FluxoDeCaixaTela.tsx:377 |
| coluna | Saldo com o previsto | FluxoDeCaixaTela.tsx:285 | montado | FluxoDeCaixaTela.tsx:377 |
| coluna | Ações | FluxoDeCaixaTela.tsx:285 | montado | FluxoDeCaixaTela.tsx:377 |
| botão ou clique | Botao: Ver [onClick={() => setAberto(l)}] | FluxoDeCaixaTela.tsx:296 | montado E l.movimentos.length | FluxoDeCaixaTela.tsx:388 |
| janela ou peça | Janela: [onClose={() => setAberto(null)}] | FluxoDeCaixaTela.tsx:322 | aberto | FluxoDeCaixaTela.tsx:415 |
| botão ou clique | Botao: Fechar [onClick={() => setAberto(null)}] | FluxoDeCaixaTela.tsx:322 | aberto | FluxoDeCaixaTela.tsx:415 |
| janela ou peça | JanelaDosSaldos: [onClose={() => setSaldos(false)}] | FluxoDeCaixaTela.tsx:326 | saldos && montado | FluxoDeCaixaTela.tsx:415 |

## src/VisaoPorEmpresaTela.tsx (17)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'por_empresa', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, va… | VisaoPorEmpresaTela.tsx:24 | sempre | VisaoPorEmpresaTela.tsx:28 |
| aviso ou selo | Você não tem acesso a estes números. Eles são de quem vê as contas a pagar: a aba Financeiro com "Ver valores… | VisaoPorEmpresaTela.tsx:36 | se !pode | VisaoPorEmpresaTela.tsx:40 |
| impressão ou planilha | baixarPlanilha | VisaoPorEmpresaTela.tsx:56 | sempre | VisaoPorEmpresaTela.tsx:60 |
| botão ou clique | Botao: Lendo… Atualizar [onClick={carregar}] | VisaoPorEmpresaTela.tsx:71 | disabled={carregando} | VisaoPorEmpresaTela.tsx:76 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | VisaoPorEmpresaTela.tsx:72 | disabled={semLeitura \|\| !meses.length} | VisaoPorEmpresaTela.tsx:77 |
| aviso ou selo | Não foi possível montar a visão ( ). O que está abaixo é da última leitura que funcionou. | VisaoPorEmpresaTela.tsx:75 | erro | VisaoPorEmpresaTela.tsx:81 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | VisaoPorEmpresaTela.tsx:75 | erro | VisaoPorEmpresaTela.tsx:81 |
| aba ou filtro | Chips {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} | VisaoPorEmpresaTela.tsx:76 | sempre | VisaoPorEmpresaTela.tsx:74 |
| aviso ou selo | Fora da soma, por ser entre a ACN e a DETECH: faturamento e gastos . | VisaoPorEmpresaTela.tsx:92 | !!visao && (visao.entre.faturamento > 0 \|\| visao.entre.gasto > 0) | VisaoPorEmpresaTela.tsx:83 |
| aviso ou selo | lançamento(s) sem data ficaram de fora. | VisaoPorEmpresaTela.tsx:93 | !!visao && visao.semData > 0 | VisaoPorEmpresaTela.tsx:83 |
| coluna | Mês | VisaoPorEmpresaTela.tsx:98 | sempre | VisaoPorEmpresaTela.tsx:104 |
| coluna | Faturamento | VisaoPorEmpresaTela.tsx:98 | sempre | VisaoPorEmpresaTela.tsx:104 |
| coluna | Gastos | VisaoPorEmpresaTela.tsx:98 | sempre | VisaoPorEmpresaTela.tsx:104 |
| coluna | (sem texto) | VisaoPorEmpresaTela.tsx:99 | sempre |  |
| coluna | (sem texto) | VisaoPorEmpresaTela.tsx:99 | sempre |  |
| botão ou clique | button: [onClick={() => setAberto(a => ({ ...a, [m.mes]: !a[m.mes] }))}] | VisaoPorEmpresaTela.tsx:106 | disabled={!m.origens.length} | VisaoPorEmpresaTela.tsx:112 |
| aviso ou selo | gastos incompletos | VisaoPorEmpresaTela.tsx:110 | m.parcial | VisaoPorEmpresaTela.tsx:116 |

## src/CustoEMargemPorOpTela.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | CustoEMargemPorOpTela.tsx:36 | sempre | CustoEMargemPorOpTela.tsx:46 |
| botão ou clique | Botao: Exportar para Excel [onClick={exportar}] | CustoEMargemPorOpTela.tsx:50 | disabled={!linhas.length} | CustoEMargemPorOpTela.tsx:77 |
| botão ou clique | Botao: Atualizar [onClick={ler}] | CustoEMargemPorOpTela.tsx:51 | sempre | CustoEMargemPorOpTela.tsx:76 |
| campo | select "Ano da nota" | CustoEMargemPorOpTela.tsx:60 | sempre | CustoEMargemPorOpTela.tsx:83 |
| campo | select "Mês da nota" | CustoEMargemPorOpTela.tsx:64 | sempre | CustoEMargemPorOpTela.tsx:87 |
| campo | input "OP ou cliente" | CustoEMargemPorOpTela.tsx:68 | sempre | CustoEMargemPorOpTela.tsx:88 |
| aviso ou selo | Nada foi calculado: . | CustoEMargemPorOpTela.tsx:70 | lida?.erro | CustoEMargemPorOpTela.tsx:93 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | CustoEMargemPorOpTela.tsx:70 | lida?.erro | CustoEMargemPorOpTela.tsx:93 |
| aviso ou selo | OP(s) com custo incompleto (item sem custo no cadastro ou nenhum custo ligado). OP(s) sem valor: ficam fora d… | CustoEMargemPorOpTela.tsx:80 | lida?.lida E (s.incompletas > 0 \|\| s.semReceita > 0) |  |
| coluna | OP | CustoEMargemPorOpTela.tsx:88 | lida?.lida E NÃO (!linhas.length) | CustoEMargemPorOpTela.tsx:128 |
| coluna | Cliente | CustoEMargemPorOpTela.tsx:88 | lida?.lida E NÃO (!linhas.length) | CustoEMargemPorOpTela.tsx:128 |
| coluna | Nota em | CustoEMargemPorOpTela.tsx:88 | lida?.lida E NÃO (!linhas.length) | CustoEMargemPorOpTela.tsx:128 |
| coluna | Faturamento | CustoEMargemPorOpTela.tsx:88 | lida?.lida E NÃO (!linhas.length) | CustoEMargemPorOpTela.tsx:128 |
| coluna | Custo | CustoEMargemPorOpTela.tsx:88 | lida?.lida E NÃO (!linhas.length) | CustoEMargemPorOpTela.tsx:128 |
| coluna | Margem | CustoEMargemPorOpTela.tsx:88 | lida?.lida E NÃO (!linhas.length) | CustoEMargemPorOpTela.tsx:128 |
| coluna | Horas | CustoEMargemPorOpTela.tsx:88 | lida?.lida E NÃO (!linhas.length) | CustoEMargemPorOpTela.tsx:128 |
| coluna | (sem texto) | CustoEMargemPorOpTela.tsx:88 | lida?.lida E NÃO (!linhas.length) | CustoEMargemPorOpTela.tsx:128 |
| aviso ou selo | Sem valor | CustoEMargemPorOpTela.tsx:99 | lida?.lida E NÃO (!linhas.length) E l.receita == null \|\| l.receita <= 0 | CustoEMargemPorOpTela.tsx:28 |
| aviso ou selo | item(ns) sem custo | CustoEMargemPorOpTela.tsx:99 | lida?.lida E NÃO (!linhas.length) E NÃO (l.receita == null \|\| l.receita <= 0) E l.semCusto > 0 | CustoEMargemPorOpTela.tsx:28 |
| aviso ou selo | Nenhum custo ligado | CustoEMargemPorOpTela.tsx:99 | lida?.lida E NÃO (!linhas.length) E NÃO (l.receita == null \|\| l.receita <= 0) E NÃO (l.semCusto > 0) E l.custo === 0 | CustoEMargemPorOpTela.tsx:28 |
| aviso ou selo | Mostrando de ; a planilha leva todas. | CustoEMargemPorOpTela.tsx:104 | lida?.lida E NÃO (!linhas.length) E linhas.length > LIMITE | CustoEMargemPorOpTela.tsx:100 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'custoop', chave: 'ver', padrao: 'compras', validar: v => v ==… | CustoEMargemPorOpTela.tsx:114 | sempre | CustoEMargemPorOpTela.tsx:153 |
| aba ou filtro | Chips {[{ id: 'compras', rotulo: 'Compras ligadas' }, { id: 'margem', rotulo: 'Custo e margem' }]} | CustoEMargemPorOpTela.tsx:119 | verMargem | CustoEMargemPorOpTela.tsx:154 |

## src/CentroCustoRelatorios.tsx (26)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | CentroCustoRelatorios.tsx:89 | sempre | CentroCustoRelatorios.tsx:98 |
| mensagem | 'Não foi possível gerar a planilha: ' + (e?.message \|\| e) | CentroCustoRelatorios.tsx:107 | sempre | CentroCustoRelatorios.tsx:116 |
| botão ou clique | Botao: Exportar para Excel [onClick={exportar}] | CentroCustoRelatorios.tsx:115 | disabled={!dados \|\| ops.length === 0} | CentroCustoRelatorios.tsx:162 |
| botão ou clique | Botao: ↻ [onClick={carregar}] | CentroCustoRelatorios.tsx:116 | sempre | CentroCustoRelatorios.tsx:161 |
| campo | select "Ano" | CentroCustoRelatorios.tsx:121 | sempre | CentroCustoRelatorios.tsx:167 |
| campo | select "Mês" | CentroCustoRelatorios.tsx:125 | sempre | CentroCustoRelatorios.tsx:171 |
| campo | select "Centro de custo" | CentroCustoRelatorios.tsx:129 | sempre | CentroCustoRelatorios.tsx:175 |
| aviso ou selo | Não foi possível ler as compras ligadas a OP: . | CentroCustoRelatorios.tsx:136 | erro | CentroCustoRelatorios.tsx:161 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CentroCustoRelatorios.tsx:136 | erro | CentroCustoRelatorios.tsx:161 |
| coluna | (sem texto) | CentroCustoRelatorios.tsx:155 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:177 |
| coluna | OP | CentroCustoRelatorios.tsx:155 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:210 |
| coluna | Compras | CentroCustoRelatorios.tsx:155 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:210 |
| coluna | Realizado | CentroCustoRelatorios.tsx:155 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:210 |
| coluna | Comprometido | CentroCustoRelatorios.tsx:155 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:210 |
| coluna | Total gasto | CentroCustoRelatorios.tsx:155 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:210 |
| coluna | Centros | CentroCustoRelatorios.tsx:155 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:210 |
| coluna | (sem texto) | CentroCustoRelatorios.tsx:155 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:177 |
| botão ou clique | Botao: {`${aberta ? 'Esconder' : 'Mostrar'} as compras da OP ${numeroDaOp(o.rotulo)}`} [onClick={() => altern… | CentroCustoRelatorios.tsx:162 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:217 |
| botão ou clique | Botao: Abrir OP [onClick={() => abrirVinculo({ tipo: 'op', id: o.opId, descricao: o.…] | CentroCustoRelatorios.tsx:169 | dados E NÃO (ops.length === 0) | CentroCustoRelatorios.tsx:154 |
| coluna | Data | CentroCustoRelatorios.tsx:176 | dados E NÃO (ops.length === 0) E aberta | CentroCustoRelatorios.tsx:139 |
| coluna | Pedido | CentroCustoRelatorios.tsx:176 | dados E NÃO (ops.length === 0) E aberta | CentroCustoRelatorios.tsx:139 |
| coluna | Compra | CentroCustoRelatorios.tsx:176 | dados E NÃO (ops.length === 0) E aberta | CentroCustoRelatorios.tsx:139 |
| coluna | Centro | CentroCustoRelatorios.tsx:176 | dados E NÃO (ops.length === 0) E aberta | CentroCustoRelatorios.tsx:139 |
| coluna | Situação | CentroCustoRelatorios.tsx:176 | dados E NÃO (ops.length === 0) E aberta | CentroCustoRelatorios.tsx:139 |
| coluna | Valor | CentroCustoRelatorios.tsx:176 | dados E NÃO (ops.length === 0) E aberta | CentroCustoRelatorios.tsx:139 |
| aviso ou selo | <Selo familia={situacaoDoItem(it).familia} ponto={false}> | CentroCustoRelatorios.tsx:184 | dados E NÃO (ops.length === 0) E aberta | CentroCustoRelatorios.tsx:147 |

## src/ConciliacaoBancaria.tsx (57)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Escolha a conta bancária deste extrato. É ela que diz de qual empresa (ACN ou DETECH) são os lançamentos.' | ConciliacaoBancaria.tsx:241 | se !escolhida | ConciliacaoBancaria.tsx:255 |
| mensagem | 'Não foi possível importar: ' + e1.message | ConciliacaoBancaria.tsx:250 | se e1 | ConciliacaoBancaria.tsx:264 |
| mensagem | 'Erro ao gravar os lançamentos: ' + e2.message | ConciliacaoBancaria.tsx:255 | se e2 | ConciliacaoBancaria.tsx:269 |
| mensagem | `${n} lançamento(s) novo(s) importado(s)${linhas.length - n ? `; ${linhas.length - n} já estava(m) no sistema… | ConciliacaoBancaria.tsx:257 | sempre | ConciliacaoBancaria.tsx:271 |
| janela | "modal-overlay" | ConciliacaoBancaria.tsx:263 | sempre | ConciliacaoBancaria.tsx:277 |
| campo | input "Arquivo do extrato" | ConciliacaoBancaria.tsx:273 | sempre | ConciliacaoBancaria.tsx:288 |
| aviso ou selo | Nenhum lançamento reconhecido neste arquivo. Confira se é OFX ou CSV com data e valor. | ConciliacaoBancaria.tsx:276 | lido E lido.lancamentos.length === 0 | ConciliacaoBancaria.tsx:291 |
| aviso ou selo | Nenhuma conta bancária cadastrada. Cadastre a conta (com a empresa dona dela) antes de importar o extrato. | ConciliacaoBancaria.tsx:290 | ativas.length === 0 | ConciliacaoBancaria.tsx:313 |
| botão ou clique | Botao: Cadastrar conta [onClick={aoAbrirContas}] | ConciliacaoBancaria.tsx:290 | ativas.length === 0 | ConciliacaoBancaria.tsx:313 |
| campo | select "Conta bancária do extrato" | ConciliacaoBancaria.tsx:294 | NÃO (ativas.length === 0) | ConciliacaoBancaria.tsx:309 |
| botão ou clique | button: Cadastrar ou corrigir contas [onClick={aoAbrirContas}] | ConciliacaoBancaria.tsx:298 | NÃO (ativas.length === 0) | ConciliacaoBancaria.tsx:313 |
| botão ou clique | Botao: Importando... Importar [onClick={importar}] | ConciliacaoBancaria.tsx:303 | disabled={salvando \|\| !lido?.lancamentos?.length \|\| !escolhida} | ConciliacaoBancaria.tsx:309 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ConciliacaoBancaria.tsx:306 | disabled={salvando} | ConciliacaoBancaria.tsx:281 |
| mensagem | 'Não foi possível salvar: ' + error.message | ConciliacaoBancaria.tsx:337 | se error | ConciliacaoBancaria.tsx:350 |
| mensagem | 'Este lançamento foi importado sem conta cadastrada. Importe o extrato de novo escolhendo a conta.' | ConciliacaoBancaria.tsx:344 | se !lancamento.conta_id | ConciliacaoBancaria.tsx:402 |
| mensagem | erro | ConciliacaoBancaria.tsx:348 | se precisaExplicar E se erro | ConciliacaoBancaria.tsx:386 |
| pergunta | pergunta | ConciliacaoBancaria.tsx:352 | sempre | ConciliacaoBancaria.tsx:367 |
| mensagem | 'Não foi possível conciliar: ' + explicarErroDoBanco(error) | ConciliacaoBancaria.tsx:356 | se error | ConciliacaoBancaria.tsx:369 |
| campo | CampoMoeda {rotulo} | ConciliacaoBancaria.tsx:361 | sempre | ConciliacaoBancaria.tsx:374 |
| aviso ou selo | Já baixado | ConciliacaoBancaria.tsx:372 | c.quitado | ConciliacaoBancaria.tsx:385 |
| aviso ou selo | Não aprovado | ConciliacaoBancaria.tsx:373 | c.tipo === 'titulo' && !c.quitado && !c.aprovado | ConciliacaoBancaria.tsx:423 |
| aviso ou selo | Diferença | ConciliacaoBancaria.tsx:374 | c.difValor > 0.005 | ConciliacaoBancaria.tsx:387 |
| botão ou clique | Botao: Ligar Confirmar Conciliar [onClick={() => conciliarConta(c)}] | ConciliacaoBancaria.tsx:378 | disabled={!!motivo \|\| ocupado} | ConciliacaoBancaria.tsx:391 |
| campo | input | ConciliacaoBancaria.tsx:390 | explicando E NÃO (c.tipo === 'titulo') E saiu < c.valor | ConciliacaoBancaria.tsx:403 |
| botão ou clique | Botao: Conciliar [onClick={() => vincular(c)}] | ConciliacaoBancaria.tsx:405 | sempre | ConciliacaoBancaria.tsx:418 |
| campo | input {sentido > 0 ? 'Procurar conta a receber, OP, cliente, NF...' : 'Procurar conta a pagar, fornecedor, OC… | ConciliacaoBancaria.tsx:419 | sempre | ConciliacaoBancaria.tsx:432 |
| campo | CentroCustoSelect {centro} | ConciliacaoBancaria.tsx:425 | sempre | ConciliacaoBancaria.tsx:483 |
| campo | input "Observação (opcional)" | ConciliacaoBancaria.tsx:426 | sempre | ConciliacaoBancaria.tsx:439 |
| botão ou clique | Botao: Conciliar só com o centro de custo [onClick={() => gravar({ status: 'conciliado', vinculo_tipo: 'centr… | ConciliacaoBancaria.tsx:429 | disabled={!centro} | ConciliacaoBancaria.tsx:442 |
| botão ou clique | Botao: Ignorar (tarifa, transferência entre contas...) [onClick={() => gravar({ status: 'ignorado', vinculo_t… | ConciliacaoBancaria.tsx:434 | sempre | ConciliacaoBancaria.tsx:448 |
| botão ou clique | Botao: Fechar [onClick={onFechar}] | ConciliacaoBancaria.tsx:438 | sempre | ConciliacaoBancaria.tsx:451 |
| pergunta | pergunta | ConciliacaoBancaria.tsx:511 | sempre | ConciliacaoBancaria.tsx:541 |
| mensagem | 'Não foi possível desfazer a conciliação: ' + error.message | ConciliacaoBancaria.tsx:514 | se error | ConciliacaoBancaria.tsx:543 |
| campo | select "Mês" | ConciliacaoBancaria.tsx:547 | sempre | ConciliacaoBancaria.tsx:623 |
| campo | select "Ano" | ConciliacaoBancaria.tsx:552 | sempre | ConciliacaoBancaria.tsx:623 |
| campo | select "Empresa" | ConciliacaoBancaria.tsx:555 | sempre | ConciliacaoBancaria.tsx:631 |
| campo | select "Conta" | ConciliacaoBancaria.tsx:558 | sempre | ConciliacaoBancaria.tsx:623 |
| botão ou clique | Botao: Contas bancárias [onClick={() => setVerContas(true)}] | ConciliacaoBancaria.tsx:562 | sempre | ConciliacaoBancaria.tsx:618 |
| campo | select "Situação" | ConciliacaoBancaria.tsx:563 | sempre | ConciliacaoBancaria.tsx:638 |
| campo | input "🔍 Buscar no extrato..." | ConciliacaoBancaria.tsx:569 | sempre | ConciliacaoBancaria.tsx:432 |
| botão ou clique | Botao: Importar extrato [onClick={() => setImportar(true)}] | ConciliacaoBancaria.tsx:570 | sempre | ConciliacaoBancaria.tsx:619 |
| aviso ou selo | <Faixa tom="erro"> | ConciliacaoBancaria.tsx:574 | erroLista | ConciliacaoBancaria.tsx:649 |
| aviso ou selo | <Faixa tom="erro"> | ConciliacaoBancaria.tsx:575 | erroApoio | ConciliacaoBancaria.tsx:649 |
| aviso ou selo | <Faixa tom="erro"> | ConciliacaoBancaria.tsx:576 | erroContasCad | ConciliacaoBancaria.tsx:649 |
| aviso ou selo | lançamento(s) deste mês não dizem de qual empresa são (importados sem conta cadastrada): só aparecem em "Toda… | ConciliacaoBancaria.tsx:577 | !erroLista && semEmpresa > 0 | ConciliacaoBancaria.tsx:649 |
| coluna | Data | ConciliacaoBancaria.tsx:585 | NÃO (carregando) E NÃO (lista.length === 0) | ConciliacaoBancaria.tsx:670 |
| coluna | Descrição | ConciliacaoBancaria.tsx:585 | NÃO (carregando) E NÃO (lista.length === 0) | ConciliacaoBancaria.tsx:670 |
| coluna | Valor | ConciliacaoBancaria.tsx:585 | NÃO (carregando) E NÃO (lista.length === 0) | ConciliacaoBancaria.tsx:670 |
| coluna | Situação | ConciliacaoBancaria.tsx:585 | NÃO (carregando) E NÃO (lista.length === 0) | ConciliacaoBancaria.tsx:670 |
| coluna | Conciliado com | ConciliacaoBancaria.tsx:585 | NÃO (carregando) E NÃO (lista.length === 0) | ConciliacaoBancaria.tsx:670 |
| coluna | (sem texto) | ConciliacaoBancaria.tsx:585 | NÃO (carregando) E NÃO (lista.length === 0) | ConciliacaoBancaria.tsx:670 |
| aviso ou selo | conciliado Conciliado ignorado Ignorado Pendente | ConciliacaoBancaria.tsx:599 | NÃO (carregando) E NÃO (lista.length === 0) | ConciliacaoBancaria.tsx:640 |
| botão ou clique | Botao: Fechar `Conciliar${temSugestao(l) ? ' ✨' : ''}` [onClick={() => setAberto(a => a === l.id ? null : l.i… | ConciliacaoBancaria.tsx:612 | NÃO (carregando) E NÃO (lista.length === 0) E l.status === 'pendente' | ConciliacaoBancaria.tsx:692 |
| botão ou clique | Botao: Desfazer [onClick={() => desfazer(l)}] | ConciliacaoBancaria.tsx:617 | NÃO (carregando) E NÃO (lista.length === 0) E NÃO (l.status === 'pendente') | ConciliacaoBancaria.tsx:697 |
| janela ou peça | PainelConciliar: [onFechar={() => setAberto(null)}] | ConciliacaoBancaria.tsx:624 | NÃO (carregando) E NÃO (lista.length === 0) E aberto === l.id | ConciliacaoBancaria.tsx:598 |
| janela ou peça | ModalImportar: [onClose={() => setImportar(false)}] | ConciliacaoBancaria.tsx:641 | importar | ConciliacaoBancaria.tsx:717 |
| janela ou peça | ModalContasBancarias: [onClose={() => setVerContas(false)}] | ConciliacaoBancaria.tsx:645 | verContas | ConciliacaoBancaria.tsx:721 |

## src/ContasBancariasTela.tsx (25)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | editando.id ? 'Conta salva.' : 'Conta cadastrada.' | ContasBancariasTela.tsx:42 | sempre | ContasBancariasTela.tsx:44 |
| pergunta | `Desativar a conta "${c.apelido}"? Ela deixa de aparecer para importar extrato; o que já foi importado contin… | ContasBancariasTela.tsx:48 | c.ativo | ContasBancariasTela.tsx:50 |
| mensagem | r.erro \|\| 'Não foi possível alterar a conta.' | ContasBancariasTela.tsx:52 | se r.erro \|\| !r.conta | ContasBancariasTela.tsx:54 |
| janela | "modal-overlay" | ContasBancariasTela.tsx:60 | sempre | ContasBancariasTela.tsx:62 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | ContasBancariasTela.tsx:64 | disabled={ocupado} | ContasBancariasTela.tsx:82 |
| aviso ou selo | Não foi possível ler as contas: | ContasBancariasTela.tsx:68 | erroLeitura | ContasBancariasTela.tsx:65 |
| botão ou clique | Botao: Tentar de novo [onClick={() => void ler()}] | ContasBancariasTela.tsx:68 | erroLeitura | ContasBancariasTela.tsx:65 |
| aviso ou selo | Nenhuma conta cadastrada. Cadastre a primeira para poder importar um extrato. | ContasBancariasTela.tsx:73 | lido && !editando E contas.length === 0 | ContasBancariasTela.tsx:70 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | ContasBancariasTela.tsx:79 | lido && !editando E contas.length > 0 | ContasBancariasTela.tsx:76 |
| aviso ou selo | Desativada | ContasBancariasTela.tsx:79 | lido && !editando E contas.length > 0 E !c.ativo | ContasBancariasTela.tsx:76 |
| botão ou clique | Botao: Editar [onClick={() => { setErro(''); setEditando({ id: c.id, form: formDaC…] | ContasBancariasTela.tsx:84 | lido && !editando E contas.length > 0 E disabled={ocupado} | ContasBancariasTela.tsx:81 |
| botão ou clique | Botao: Desativar Reativar [onClick={() => void mudarAtivo(c)}] | ContasBancariasTela.tsx:85 | lido && !editando E contas.length > 0 E disabled={ocupado} | ContasBancariasTela.tsx:82 |
| botão ou clique | Botao: Cadastrar conta [onClick={() => { setErro(''); setEditando({ id: null, form: formVaz…] | ContasBancariasTela.tsx:91 | lido && !editando | ContasBancariasTela.tsx:88 |
| campo | input 'Ex.: "BB DETECH corrente"' | ContasBancariasTela.tsx:101 | editando && f | ContasBancariasTela.tsx:98 |
| campo | input "Ex.: Banco do Brasil" | ContasBancariasTela.tsx:103 | editando && f | ContasBancariasTela.tsx:100 |
| campo | input "001" | ContasBancariasTela.tsx:105 | editando && f | ContasBancariasTela.tsx:102 |
| campo | input "cb-agencia" | ContasBancariasTela.tsx:107 | editando && f | ContasBancariasTela.tsx:104 |
| campo | input "Com o dígito" | ContasBancariasTela.tsx:109 | editando && f | ContasBancariasTela.tsx:106 |
| campo | select "cb-tipo" | ContasBancariasTela.tsx:111 | editando && f | ContasBancariasTela.tsx:108 |
| campo | input "cb-pix" | ContasBancariasTela.tsx:113 | editando && f | ContasBancariasTela.tsx:110 |
| campo | input "cb-obs" | ContasBancariasTela.tsx:115 | editando && f | ContasBancariasTela.tsx:112 |
| aviso ou selo | <Faixa tom="erro"> | ContasBancariasTela.tsx:117 | editando && f E erro | ContasBancariasTela.tsx:116 |
| botão ou clique | Botao: Salvando… Salvar conta Cadastrar conta [onClick={() => void salvar()}] | ContasBancariasTela.tsx:119 | editando && f E disabled={ocupado} | ContasBancariasTela.tsx:116 |
| botão ou clique | Botao: Cancelar [onClick={() => { setEditando(null); setErro(''); }}] | ContasBancariasTela.tsx:120 | editando && f E disabled={ocupado} | ContasBancariasTela.tsx:117 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasBancariasTela.tsx:126 | disabled={ocupado} | ContasBancariasTela.tsx:117 |

