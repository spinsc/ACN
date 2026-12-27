# Inventário: etapa 20, Financeiro (sexta fatia: Cartões, Mercado Livre e a Lista em Notas de entrada, Veículos e Demandas)

**Só desta fatia:** `CartoesTela`, `CartoesEstornoTela`, `MercadoLivreTela`, `mercadolivre.css`.
**Compartilhados que ela mexe:** `CartoesPecas` (a janela e os campos aparecem na Confirmar compra e no Resumo do Compras), `CartoesNoTitulo` (Contas a pagar), `cartoes.css`, `FinanceiroTab`, `ComprasTab` (só a moldura do Mercado Livre), `FiscalEntradaTela` e `FiscalVeiculosTela` (no Financeiro só tinham a Tabela) e `visual-novo-financeiro.css`.
**Telas:** `#/financeiro/cartoes` (`?fatura=`, `?empresa=`, `?estorno=`), `#/financeiro/mercado-livre` e `#/compras/mercado-livre` (`?empresa=`, `?mostrar=`), `#/financeiro/entrada`, `veiculos` e `demandas`. Permissões: `podeCuidarDosCartoes`, `podeVerValores`, `podeJuntarNoMercadoLivre`, `podeInformarPagamento`, `podeLancarEntradaDeNotas`.

Feito sobre `origin/main` 551c12e7. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/CartoesTela.tsx (66)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'fatura', padrao: hoje.slice(0, 7) + '-01', … | CartoesTela.tsx:42 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'empresa', padrao: 'todas', validar: filtroD… | CartoesTela.tsx:43 | sempre |  |
| pergunta | `Tirar "${l.descricao \|\| l.fornecedor}" do cartão?\n\nEscreva o motivo:` | CartoesTela.tsx:71 | sempre |  |
| mensagem | 'Escreva o motivo (5 letras ou mais).' | CartoesTela.tsx:73 | se motivo.trim().length < 5 |  |
| mensagem | r.erro | CartoesTela.tsx:75 | se r.erro |  |
| pergunta | `Fechar a fatura de ${nomeDoMes(f.fatura_mes)} do cartão ${nomeDoCartao(c)}?\n\nNasce um título de ${dinheiro… | CartoesTela.tsx:82 | sempre |  |
| mensagem | r.erro | CartoesTela.tsx:86 | se r.erro |  |
| mensagem | `Fatura fechada: título ${r.numero} nas Contas a pagar.` | CartoesTela.tsx:87 | sempre |  |
| impressão ou planilha | baixarPlanilha | CartoesTela.tsx:92 | sempre |  |
| aviso ou selo | Não foi possível saber quais faturas estão fechadas: | CartoesTela.tsx:101 | erroTitulos |  |
| aviso ou selo | Não foi possível ler os cartões: | CartoesTela.tsx:102 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => void ler()}] | CartoesTela.tsx:102 | erro |  |
| campo | select "Fatura do mês" | CartoesTela.tsx:104 | sempre |  |
| aba ou filtro | Chips {[...OPCOES_DO_FILTRO_DE_EMPRESA]} | CartoesTela.tsx:107 | sempre |  |
| botão ou clique | Botao: Lançar gasto no cartão [onClick={() => setAvulso({ cartao_id: '', fatura_mes: '' })}] | CartoesTela.tsx:108 | cuida && ver |  |
| botão ou clique | Botao: Cartões cadastrados [onClick={() => setCadastro(true)}] | CartoesTela.tsx:109 | sempre |  |
| botão ou clique | Botao: Lendo… Atualizar [onClick={() => void ler()}] | CartoesTela.tsx:110 | disabled={lendo} |  |
| botão ou clique | Botao: Planilha [onClick={() => void planilha()}] | CartoesTela.tsx:111 | disabled={!faturas.length} |  |
| aviso ou selo | pago Paga Fechada · | CartoesTela.tsx:124 | titulo |  |
| botão ou clique | Botao: Abrir o título [onClick={() => abrirTituloNasContas(titulo.numero)}] | CartoesTela.tsx:124 | titulo |  |
| botão ou clique | Botao: Lançar diferença [onClick={() => setAvulso({ cartao_id: f.cartao_id, fatura_mes: f.fa…] | CartoesTela.tsx:125 | podeAgir |  |
| botão ou clique | Botao: Fechando… Fechar fatura [onClick={() => void fechar(f)}] | CartoesTela.tsx:126 | podeAgir E disabled={!!porque \|\| fechando === f.cartao_id} |  |
| coluna | Dia da compra | CartoesTela.tsx:131 | sempre |  |
| coluna | Pedido | CartoesTela.tsx:131 | sempre |  |
| coluna | Fornecedor ou gasto | CartoesTela.tsx:131 | sempre |  |
| coluna | Parcela | CartoesTela.tsx:131 | sempre |  |
| coluna | Valor | CartoesTela.tsx:131 | ver |  |
| coluna | Marcas | CartoesTela.tsx:131 | sempre |  |
| coluna | Ações | CartoesTela.tsx:131 | sempre |  |
| aviso ou selo | Estorno | CartoesTela.tsx:141 | i.lancamento.estorno |  |
| aviso ou selo | Assinatura | CartoesTela.tsx:142 | i.lancamento.conta_fixa_id |  |
| aviso ou selo | veio de | CartoesTela.tsx:143 | ligadoAoEstorno.get(i.lancamento.id) |  |
| aviso ou selo | o pedido não está mais como comprado | CartoesTela.tsx:144 | i.lancamento.pedido_fora |  |
| aviso ou selo | Mercado Livre | CartoesTela.tsx:145 | i.lancamento.mercado_livre |  |
| aviso ou selo | comprou a | CartoesTela.tsx:146 | entreEmpresas(i.lancamento.empresa, i.lancamento.empresa_compra) |  |
| botão ou clique | Botao: Corrigir valor [onClick={() => setValorDaLinha(i.lancamento)}] | CartoesTela.tsx:150 | cuida && ver && !titulo && i.lancamento.conta_fixa_id |  |
| botão ou clique | Botao: Esperar estorno [onClick={() => setEstornoDaCompra(formDoEstornoDaCompra(i.lancament…] | CartoesTela.tsx:151 | cuida && ver && !i.lancamento.estorno |  |
| botão ou clique | Botao: Tirar [onClick={() => void tirar(i.lancamento)}] | CartoesTela.tsx:152 | (!i.lancamento.pedido_id \|\| i.lancamento.pedido_fora) && cuida && !titulo |  |
| aviso ou selo | pagou pela | CartoesTela.tsx:172 | acertos.length > 0 |  |
| janela ou peça | JanelaDoValorDaLinha: [onClose={() => setValorDaLinha(null)}] | CartoesTela.tsx:178 | valorDaLinha |  |
| janela ou peça | CadastroDosCartoes: [onClose={() => setCadastro(false)}] | CartoesTela.tsx:179 | cadastro |  |
| janela ou peça | GastoAvulso: [onClose={() => setAvulso(null)}] | CartoesTela.tsx:180 | avulso |  |
| pergunta | `Desativar o cartão ${nomeDoCartao(c)}? Ele sai da lista na compra; o que já foi lançado continua.` | CartoesTela.tsx:208 | c.ativo |  |
| mensagem | r.erro | CartoesTela.tsx:210 | se r.erro |  |
| janela ou peça | JanelaDoCartao: · fecha dia · vence dia ` · ${c.banco}` Desativado Editar Desativar Reativar Nenhum cartão ca… | CartoesTela.tsx:214 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CartoesTela.tsx:215 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar o cartão Cadastrar cartão [onClick={() => void salvar()}] | CartoesTela.tsx:215 | cuida E disabled={ocupado} |  |
| aviso ou selo | Desativado | CartoesTela.tsx:219 | !c.ativo |  |
| botão ou clique | Botao: Editar [onClick={() => editar(c)}] | CartoesTela.tsx:220 | cuida |  |
| botão ou clique | Botao: Desativar Reativar [onClick={() => void ativar(c)}] | CartoesTela.tsx:220 | cuida |  |
| botão ou clique | Botao: cancelar a edição [onClick={novo}] | CartoesTela.tsx:226 | cuida E editando |  |
| aviso ou selo | <Faixa tom="erro"> | CartoesTela.tsx:227 | cuida E erro |  |
| campo | select {form.empresa} | CartoesTela.tsx:231 | cuida |  |
| campo | input {form.apelido} | CartoesTela.tsx:236 | cuida |  |
| campo | input {form.banco} | CartoesTela.tsx:237 | cuida |  |
| campo | input {form.final4} | CartoesTela.tsx:238 | cuida |  |
| campo | input {form.dia_fechamento} | CartoesTela.tsx:239 | cuida |  |
| campo | input {form.dia_vencimento} | CartoesTela.tsx:240 | cuida |  |
| janela ou peça | JanelaDoCartao: Para o que o PDF do banco tem e o sistema não: anuidade, juros, IOF, compra que ninguém lanço… | CartoesTela.tsx:277 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesTela.tsx:278 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar [onClick={() => void salvar()}] | CartoesTela.tsx:278 | disabled={ocupado} |  |
| aviso ou selo | <Faixa tom="erro"> | CartoesTela.tsx:280 | erro |  |
| aviso ou selo | <Faixa tom="erro"> | CartoesTela.tsx:281 | apoio?.erro |  |
| campo | select {estorno ? 'estorno' : 'cobranca'} | CartoesTela.tsx:284 | disabled={ocupado} |  |
| campo | input {descricao} | CartoesTela.tsx:290 | sempre |  |
| campo | input {fornecedor} | CartoesTela.tsx:291 | sempre |  |

## src/CartoesPecas.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | select {form.forma} | CartoesPecas.tsx:34 | !soCredito E disabled={desabilitado} |  |
| aviso ou selo | Nenhum cartão para escolher: o Financeiro cadastra em Financeiro › Cartões. | CartoesPecas.tsx:42 | form.forma === 'credito' E !cartoes.some(c => c.ativo) |  |
| campo | select {form.cartao_id} | CartoesPecas.tsx:44 | form.forma === 'credito' E disabled={desabilitado} |  |
| campo | input {form.parcelas} | CartoesPecas.tsx:51 | form.forma === 'credito' E !semParcelas E disabled={desabilitado} |  |
| campo | input {form.dia_compra} | CartoesPecas.tsx:55 | form.forma === 'credito' E disabled={desabilitado} |  |
| campo | CampoMoeda {form.valor} | CartoesPecas.tsx:57 | form.forma === 'credito' E verValores E disabled={desabilitado} |  |
| aviso ou selo | O cartão é da e quem compra é a . Vai ficar na lista do que acertar entre as duas empresas. | CartoesPecas.tsx:59 | form.forma === 'credito' E cartao && entreEmpresas(cartao.empresa, empresaDaCompra) |  |
| campo | input | CartoesPecas.tsx:69 | !!form.forma E disabled={desabilitado} |  |
| janela | "modal-overlay" | CartoesPecas.tsx:76 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CartoesPecas.tsx:78 | sempre |  |
| mensagem | 'Forma de pagamento gravada.' | CartoesPecas.tsx:107 | sempre |  |
| janela ou peça | JanelaDoCartao: Por que está corrigindo * [onClose={onClose}] | CartoesPecas.tsx:111 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesPecas.tsx:112 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar [onClick={() => void salvar()}] | CartoesPecas.tsx:112 | disabled={ocupado} |  |
| aviso ou selo | <Faixa tom="erro"> | CartoesPecas.tsx:113 | erro |  |
| campo | input {motivo} | CartoesPecas.tsx:115 | anterior |  |
| aviso ou selo | Não foi possível ler a forma de pagamento: | CartoesPecas.tsx:144 | erro |  |
| aviso ou selo | Mercado Livre | CartoesPecas.tsx:154 | lidos E atual?.mercado_livre |  |
| aviso ou selo | pagou compra da | CartoesPecas.tsx:155 | lidos E atual && entreEmpresas(atual.empresa, atual.empresa_compra) |  |
| botão ou clique | Botao: Corrigir Informar [onClick={() => setAberto({ de: { pedido_id: pedido.id, cotacao_id: …] | CartoesPecas.tsx:156 | lidos |  |
| janela ou peça | JanelaDoPagamento: [onClose={() => setAberto(null)}] | CartoesPecas.tsx:160 | aberto |  |

## src/CartoesEstornoTela.tsx (55)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'estorno', padrao: 'abertos', validar: filtr… | CartoesEstornoTela.tsx:29 | sempre |  |
| mensagem | r.erro | CartoesEstornoTela.tsx:45 | se !r.ok |  |
| mensagem | texto | CartoesEstornoTela.tsx:46 | sempre |  |
| pergunta | pergunta | CartoesEstornoTela.tsx:55 | sempre |  |
| mensagem | 'Escreva o motivo (5 letras ou mais).' | CartoesEstornoTela.tsx:57 | se motivo.trim().length < 5 |  |
| aviso ou selo | 1 estorno não veio `${naoVieram} estornos não vieram` depois de 2 faturas do banco. Cobre o fornecedor ou can… | CartoesEstornoTela.tsx:67 | naoVieram > 0 |  |
| aviso ou selo | Não foi possível ler os estornos esperados: | CartoesEstornoTela.tsx:68 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => void aoMudar()}] | CartoesEstornoTela.tsx:68 | erro |  |
| aba ou filtro | Chips {FILTROS_DOS_ESTORNOS.map(f => ({ id: f.id, rotulo: `${f.rotulo} (${contagem(f.id)})` }))} | CartoesEstornoTela.tsx:70 | sempre |  |
| botão ou clique | Botao: Esperar um estorno [onClick={() => setJanela({ estorno: null, inicial: { ...FORM_DO_EST…] | CartoesEstornoTela.tsx:71 | disabled={!cartoes.length} |  |
| coluna | Estorno | CartoesEstornoTela.tsx:77 | visiveis.length > 0 |  |
| coluna | Compra | CartoesEstornoTela.tsx:77 | visiveis.length > 0 |  |
| coluna | Cartão | CartoesEstornoTela.tsx:77 | visiveis.length > 0 |  |
| coluna | Esperado | CartoesEstornoTela.tsx:77 | visiveis.length > 0 |  |
| coluna | Situação | CartoesEstornoTela.tsx:77 | visiveis.length > 0 |  |
| coluna | Ações | CartoesEstornoTela.tsx:77 | visiveis.length > 0 |  |
| aviso ou selo | <Selo familia={s.tom} ponto={false}> | CartoesEstornoTela.tsx:89 | visiveis.length > 0 |  |
| botão ou clique | Botao: Ligar à linha da fatura… [onClick={() => setLigando(e)}] | CartoesEstornoTela.tsx:95 | visiveis.length > 0 E e.situacao === 'esperado' E disabled={ocupado} |  |
| botão ou clique | Botao: Corrigir [onClick={() => setJanela({ estorno: e, inicial: formDoEstornoGravad…] | CartoesEstornoTela.tsx:96 | visiveis.length > 0 E e.situacao === 'esperado' E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar… [onClick={() => void comMotivo(e, 'cancelar')}] | CartoesEstornoTela.tsx:97 | visiveis.length > 0 E e.situacao === 'esperado' E disabled={ocupado} |  |
| botão ou clique | Botao: Desligar… [onClick={() => void comMotivo(e, 'desligar')}] | CartoesEstornoTela.tsx:98 | visiveis.length > 0 E e.situacao === 'recebido' E disabled={ocupado} |  |
| janela ou peça | JanelaDoEstorno: [onClose={() => setJanela(null)}] | CartoesEstornoTela.tsx:108 | janela |  |
| janela ou peça | JanelaDeLigarEstorno: [onClose={() => setLigando(null)}] | CartoesEstornoTela.tsx:110 | ligando |  |
| mensagem | r.erro | CartoesEstornoTela.tsx:141 | se !r.ok E se r.reler |  |
| mensagem | estorno ? `Estorno ${r.numero} corrigido.` : `Estorno ${r.numero} anotado.` | CartoesEstornoTela.tsx:142 | sempre |  |
| janela ou peça | JanelaDoCartao: Muda o valor, a data esperada e o texto. O cartão e o dia da compra ficam como foram anotados… | CartoesEstornoTela.tsx:146 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesEstornoTela.tsx:147 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar [onClick={() => void salvar()}] | CartoesEstornoTela.tsx:147 | disabled={ocupado} |  |
| aviso ou selo | <Faixa tom="erro"> | CartoesEstornoTela.tsx:149 | erro |  |
| campo | select {f.cartao_id} | CartoesEstornoTela.tsx:152 | disabled={ocupado \|\| !!estorno} |  |
| campo | input {f.dia_compra} | CartoesEstornoTela.tsx:158 | disabled={ocupado \|\| !!estorno} |  |
| campo | select {f.pagamento_id} | CartoesEstornoTela.tsx:163 | !estorno && f.cartao_id && compras.length > 0 E disabled={ocupado} |  |
| campo | input {f.descricao} | CartoesEstornoTela.tsx:169 | disabled={ocupado} |  |
| campo | input {f.fornecedor} | CartoesEstornoTela.tsx:170 | disabled={ocupado} |  |
| campo | CampoMoeda {f.valor} | CartoesEstornoTela.tsx:172 | sempre |  |
| campo | input {f.data_esperada} | CartoesEstornoTela.tsx:173 | disabled={ocupado} |  |
| mensagem | r.erro | CartoesEstornoTela.tsx:193 | se !r.ok E se r.reler |  |
| mensagem | `Estorno ${r.numero} ligado, mas veio ${dinheiroBR(linha ? dinheiroDaLinha(linha) : null)} e o esperado era $… | CartoesEstornoTela.tsx:196 | se r.avisos.includes('valor_diferente') |  |
| mensagem | `Estorno ${r.numero} ligado à linha da fatura.` | CartoesEstornoTela.tsx:198 | sempre |  |
| janela ou peça | JanelaDoCartao: Esperado: de ` · cartão ${cartao.apelido}` . Escolha a linha de crédito que veio na fatura; a… | CartoesEstornoTela.tsx:203 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesEstornoTela.tsx:204 | sempre |  |
| botão ou clique | Botao: Ligando… Ligar [onClick={() => void salvar()}] | CartoesEstornoTela.tsx:204 | disabled={ocupado \|\| !escolhida} |  |
| aviso ou selo | <Faixa tom="erro"> | CartoesEstornoTela.tsx:206 | erro |  |
| aviso ou selo | Não há linha de estorno deste cartão sobrando. Lance o crédito que veio na fatura (Lançar gasto no cartão, ti… | CartoesEstornoTela.tsx:207 | !candidatas.length |  |
| campo | input | CartoesEstornoTela.tsx:210 | disabled={ocupado} |  |
| aviso ou selo | valor igual | CartoesEstornoTela.tsx:212 | igual |  |
| aviso ou selo | valor diferente | CartoesEstornoTela.tsx:212 | NÃO (igual) |  |
| pergunta | `O valor passa de ${dinheiroBR(valorAtual)} para ${dinheiroBR(v)}: mais de 50% de diferença. Confira com o PD… | CartoesEstornoTela.tsx:231 | valorAtual != null && Math.abs(v - valorAtual) > valorAtual * 0.5 |  |
| mensagem | r.erro | CartoesEstornoTela.tsx:235 | se !r.ok E se r.reler |  |
| mensagem | `Valor da linha corrigido para ${dinheiroBR(v)}.` | CartoesEstornoTela.tsx:236 | sempre |  |
| janela ou peça | JanelaDoCartao: . A linha nasceu com o valor combinado na assinatura; ponha o que o PDF do banco cobrou. Só v… | CartoesEstornoTela.tsx:240 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesEstornoTela.tsx:241 | sempre |  |
| botão ou clique | Botao: Salvando… Corrigir o valor [onClick={() => void salvar()}] | CartoesEstornoTela.tsx:241 | disabled={ocupado} |  |
| aviso ou selo | <Faixa tom="erro"> | CartoesEstornoTela.tsx:243 | erro |  |
| campo | CampoMoeda {valor} | CartoesEstornoTela.tsx:244 | sempre |  |

## src/CartoesNoTitulo.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as linhas desta fatura: | CartoesNoTitulo.tsx:37 | erro |  |
| botão ou clique | Botao: Abrir os cartões [onClick={() => abrirComoLink(montarEnderecoDaAba('financeiro', ['ca…] | CartoesNoTitulo.tsx:44 | sempre |  |
| botão ou clique | Botao: Está no cartão [onClick={() => { setErro(''); setPasso('perguntar'); }}] | CartoesNoTitulo.tsx:82 | disabled={parada} |  |
| janela ou peça | JanelaDoCartao: título(s) aberto(s) desta nota, , saem das contas a pagar. Se a compra já aparece na fatura (… | CartoesNoTitulo.tsx:84 | passo === 'perguntar' |  |
| botão ou clique | Botao: Cancelar [onClick={() => setPasso('')}] | CartoesNoTitulo.tsx:85 | passo === 'perguntar' |  |
| botão ou clique | Botao: Já está na fatura [onClick={() => void tirar()}] | CartoesNoTitulo.tsx:85 | passo === 'perguntar' E disabled={ocupado} |  |
| botão ou clique | Botao: Lançar no cartão agora [onClick={() => void abrirLancamento()}] | CartoesNoTitulo.tsx:85 | passo === 'perguntar' E disabled={ocupado} |  |
| aviso ou selo | <Faixa tom="erro"> | CartoesNoTitulo.tsx:86 | passo === 'perguntar' E erro |  |
| aviso ou selo | título(s) desta nota estão programados e não saem: tire da programação antes. | CartoesNoTitulo.tsx:88 | passo === 'perguntar' E ficam > 0 |  |
| janela ou peça | GastoAvulso: [onClose={() => setPasso('perguntar')}] | CartoesNoTitulo.tsx:92 | passo === 'lancar' |  |

## src/MercadoLivreTela.tsx (56)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela, aba: 'mercado_livre', chave: 'empresa', padrao: 'todas', validar: filtroDeEmpresa… | MercadoLivreTela.tsx:43 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela, aba: 'mercado_livre', chave: 'mostrar', padrao: 'todas', validar: v => FILTROS_DO… | MercadoLivreTela.tsx:44 | sempre |  |
| mensagem | falha | MercadoLivreTela.tsx:74 | se falha |  |
| mensagem | recusa | MercadoLivreTela.tsx:80 | se recusa |  |
| pergunta | `Juntar ${marcadasAgora.length} compras numa cobrança só${verValores && totalMarcado != null ? ` (total ${din… | MercadoLivreTela.tsx:81 | sempre |  |
| mensagem | 'Compras juntadas.' | MercadoLivreTela.tsx:85 | se !r.erro |  |
| pergunta | 'Desfazer esta cobrança? As compras voltam a aparecer separadas; nada mais muda.' | MercadoLivreTela.tsx:90 | sempre |  |
| pergunta | `Por que não há nota de ${nomeDaCompra(c)}?` | MercadoLivreTela.tsx:94 | sempre |  |
| mensagem | recusa | MercadoLivreTela.tsx:97 | se recusa |  |
| pergunta | `Tirar o motivo de "sem nota" de ${nomeDaCompra(c)}? Ela volta a aparecer em vermelho.` | MercadoLivreTela.tsx:101 | sempre |  |
| campo | input {`Marcar ${nomeDaCompra(c)}`} | MercadoLivreTela.tsx:111 | financeiro E !c.cobranca E disabled={!!porque} |  |
| botão ou clique | button: pedido [onClick={() => abrirPedidoNoCompras(c.pedido_id)}] | MercadoLivreTela.tsx:116 | c.pedido_id |  |
| aviso ou selo | não informada | MercadoLivreTela.tsx:122 | NÃO (c.forma) |  |
| aviso ou selo | Estorno | MercadoLivreTela.tsx:127 | situacao === 'estorno' |  |
| aviso ou selo | Sem nota | MercadoLivreTela.tsx:128 | situacao === 'sem_nota' |  |
| aviso ou selo | Sem nota, justificada | MercadoLivreTela.tsx:129 | situacao === 'justificada' && c.sem_nota |  |
| botão ou clique | Botao: Nota [onClick={() => setDaNota(c.compra)}] | MercadoLivreTela.tsx:134 | !c.estorno |  |
| botão ou clique | Botao: Sem nota… [onClick={() => void semNota(c)}] | MercadoLivreTela.tsx:135 | situacao === 'sem_nota' E disabled={ocupado} |  |
| botão ou clique | Botao: Tirar o motivo [onClick={() => void tirarMotivo(c)}] | MercadoLivreTela.tsx:136 | situacao === 'justificada' E disabled={ocupado} |  |
| botão ou clique | Botao: Informar pagamento [onClick={() => setDoPagamento(c)}] | MercadoLivreTela.tsx:137 | !c.forma && paga |  |
| coluna | Juntar | MercadoLivreTela.tsx:146 | financeiro |  |
| coluna | Dia | MercadoLivreTela.tsx:146 | sempre |  |
| coluna | Compra | MercadoLivreTela.tsx:146 | sempre |  |
| coluna | Pagamento | MercadoLivreTela.tsx:146 | sempre |  |
| coluna | Valor | MercadoLivreTela.tsx:146 | verValores |  |
| coluna | Nota | MercadoLivreTela.tsx:146 | sempre |  |
| coluna | Ações | MercadoLivreTela.tsx:146 | sempre |  |
| aviso ou selo | Não foi possível ler as compras do Mercado Livre: | MercadoLivreTela.tsx:159 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => void ler()}] | MercadoLivreTela.tsx:159 | erro |  |
| aviso ou selo | compra(s) sem nota `, ${dinheiroBR(resumo.valorSemNota)}` . | MercadoLivreTela.tsx:161 | compras && resumo.semNota > 0 |  |
| botão ou clique | Botao: Ver [onClick={() => setFiltro('sem_nota')}] | MercadoLivreTela.tsx:161 | compras && resumo.semNota > 0 E filtro !== 'sem_nota' |  |
| aviso ou selo | Não foi possível ler os cartões: | MercadoLivreTela.tsx:165 | erroCartoes |  |
| campo | select "Empresa" | MercadoLivreTela.tsx:167 | sempre |  |
| aba ou filtro | Chips {FILTROS_DO_ML.map(f => ({ id: f.id, rotulo: f.rotulo, contagem: todas.filter(c => passaNoFiltroDoMl(c,… | MercadoLivreTela.tsx:170 | sempre |  |
| campo | input "Pedido, vendedor, nota…" | MercadoLivreTela.tsx:171 | sempre |  |
| botão ou clique | Botao: Lendo… Atualizar [onClick={() => void ler()}] | MercadoLivreTela.tsx:172 | disabled={lendo} |  |
| botão ou clique | Botao: Juntar numa cobrança [onClick={() => void juntar()}] | MercadoLivreTela.tsx:184 | financeiro && marcadasAgora.length > 0 E disabled={ocupado \|\| marcadasAgora.length < 2} |  |
| botão ou clique | Botao: Desmarcar [onClick={() => setMarcadas([])}] | MercadoLivreTela.tsx:185 | financeiro && marcadasAgora.length > 0 |  |
| botão ou clique | Botao: Desfazer [onClick={() => void desfazer(b.cobranca!.id)}] | MercadoLivreTela.tsx:197 | financeiro E disabled={ocupado} |  |
| janela ou peça | JanelaDaNota: [onClose={() => setDaNota('')}] | MercadoLivreTela.tsx:204 | daJanela |  |
| janela ou peça | JanelaDoPagamento: [onClose={() => setDoPagamento(null)}] | MercadoLivreTela.tsx:206 | doPagamento |  |
| aviso ou selo | Nota cancelada | MercadoLivreTela.tsx:219 | n.cancelada |  |
| pergunta | `Desligar a NF ${n.numero ?? ''} desta compra?\n\nEscreva o motivo:` | MercadoLivreTela.tsx:253 | sempre |  |
| mensagem | `${ligou} nota(s) ligada(s) a ${nomeDaCompra(c)}.` | MercadoLivreTela.tsx:322 | se ligou |  |
| janela ou peça | JanelaDoCartao: gasto · sem data ` · ${dinheiroBR(c.valor)}` Ligadas a esta compra NF — · · ` · ${dinheiroBR(… | MercadoLivreTela.tsx:329 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | MercadoLivreTela.tsx:329 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | MercadoLivreTela.tsx:331 | erro |  |
| aviso ou selo | <Faixa tom="erro"> | MercadoLivreTela.tsx:332 | recado.length > 0 |  |
| botão ou clique | Botao: Desligar [onClick={() => void desligar(n)}] | MercadoLivreTela.tsx:339 | disabled={!!ocupado} |  |
| botão ou clique | Botao: Escolher XML ou PDF [onClick={e => (e.currentTarget.nextElementSibling as HTMLInputEleme…] | MercadoLivreTela.tsx:347 | lanca E disabled={!!ocupado} |  |
| campo | input | MercadoLivreTela.tsx:348 | lanca |  |
| campo | input "Vendedor ou número da nota" | MercadoLivreTela.tsx:356 | sempre |  |
| botão ou clique | Botao: Procurar [onClick={() => void procurar(busca)}] | MercadoLivreTela.tsx:358 | sempre |  |
| aviso ou selo | número do recebimento | MercadoLivreTela.tsx:365 | n.pelo_numero |  |
| aviso ou selo | já ligada a outra compra | MercadoLivreTela.tsx:366 | n.ja_ligada |  |
| botão ou clique | Botao: Ligar [onClick={() => void ligar(n.chave)}] | MercadoLivreTela.tsx:367 | disabled={!!ocupado} |  |

