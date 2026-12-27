# Inventário: etapa 20, Financeiro (sexta fatia: Cartões, Mercado Livre e a Lista em Notas de entrada, Veículos e Demandas)

**Só desta fatia:** `CartoesTela`, `CartoesEstornoTela`, `MercadoLivreTela`, `mercadolivre.css`.
**Compartilhados que ela mexe:** `CartoesPecas` (a janela e os campos aparecem na Confirmar compra e no Resumo do Compras), `CartoesNoTitulo` (Contas a pagar), `cartoes.css`, `FinanceiroTab`, `ComprasTab` (só a moldura do Mercado Livre), `FiscalEntradaTela` e `FiscalVeiculosTela` (no Financeiro só tinham a Tabela) e `visual-novo-financeiro.css`.
**Telas:** `#/financeiro/cartoes` (`?fatura=`, `?empresa=`, `?estorno=`), `#/financeiro/mercado-livre` e `#/compras/mercado-livre` (`?empresa=`, `?mostrar=`), `#/financeiro/entrada`, `veiculos` e `demandas`. Permissões: `podeCuidarDosCartoes`, `podeVerValores`, `podeJuntarNoMercadoLivre`, `podeInformarPagamento`, `podeLancarEntradaDeNotas`.

Testes de antes: cartões 31 (e 2 falhas antigas, do botão Esperar estorno), estornos 68, Mercado Livre 26, veículos 23, produtos 47 (e 1 falha antiga, em 768 px), notas de entrada 199.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| Cartões numa página só | Lista (faturas do mês, estornos e acertos entre as empresas, com a ficha ao lado) ou a mesma página, em Tabela |
| chips dos estornos na seção | na Lista, o campo Estornos da barra; na Tabela, os chips |
| faixa do estorno que não veio, na seção | na Lista, no alto da tela |
| texto de ajuda fixo no alto | na Lista, no meio antes de escolher e em Números e explicação |
| Mercado Livre em tabelas | Lista (cada cobrança é um grupo, com a compra ao lado) ou as mesmas tabelas; Abrir o pedido virou botão na ficha |
| barra de juntar no alto | na Lista, no pé |
| janelas com Cancelar antes do Salvar | o principal primeiro |
| Notas de entrada e Veículos só em Tabela no Financeiro | Lista ou Tabela, como no Fiscal |

Travas: nenhuma consulta, gravação ou permissão mudou.

Feito sobre `origin/main` 551c12e7. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/CartoesTela.tsx (66)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'fatura', padrao: hoje.slice(0, 7) + '-01', … | CartoesTela.tsx:42 | sempre | CartoesTela.tsx:51 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'empresa', padrao: 'todas', validar: filtroD… | CartoesTela.tsx:43 | sempre | CartoesTela.tsx:51 |
| pergunta | `Tirar "${l.descricao \|\| l.fornecedor}" do cartão?\n\nEscreva o motivo:` | CartoesTela.tsx:71 | sempre | CartoesTela.tsx:81 |
| mensagem | 'Escreva o motivo (5 letras ou mais).' | CartoesTela.tsx:73 | se motivo.trim().length < 5 | CartoesTela.tsx:83 |
| mensagem | r.erro | CartoesTela.tsx:75 | se r.erro | CartoesTela.tsx:96 |
| pergunta | `Fechar a fatura de ${nomeDoMes(f.fatura_mes)} do cartão ${nomeDoCartao(c)}?\n\nNasce um título de ${dinheiro… | CartoesTela.tsx:82 | sempre | CartoesTela.tsx:92 |
| mensagem | r.erro | CartoesTela.tsx:86 | se r.erro | CartoesTela.tsx:97 |
| mensagem | `Fatura fechada: título ${r.numero} nas Contas a pagar.` | CartoesTela.tsx:87 | sempre | CartoesTela.tsx:97 |
| impressão ou planilha | baixarPlanilha | CartoesTela.tsx:92 | sempre | CartoesTela.tsx:102 |
| aviso ou selo | Não foi possível saber quais faturas estão fechadas: | CartoesTela.tsx:101 | erroTitulos | CartoesTela.tsx:262 |
| aviso ou selo | Não foi possível ler os cartões: | CartoesTela.tsx:102 | erro | CartoesTela.tsx:263 |
| botão ou clique | Botao: Tentar de novo [onClick={() => void ler()}] | CartoesTela.tsx:102 | erro | CartoesTela.tsx:263 |
| campo | select "Fatura do mês" | CartoesTela.tsx:104 | sempre | CartoesTela.tsx:255 |
| aba ou filtro | Chips {[...OPCOES_DO_FILTRO_DE_EMPRESA]} | CartoesTela.tsx:107 | sempre | CartoesTela.tsx:258 |
| botão ou clique | Botao: Lançar gasto no cartão [onClick={() => setAvulso({ cartao_id: '', fatura_mes: '' })}] | CartoesTela.tsx:108 | cuida && ver | CartoesTela.tsx:248 |
| botão ou clique | Botao: Cartões cadastrados [onClick={() => setCadastro(true)}] | CartoesTela.tsx:109 | sempre | CartoesTela.tsx:250 |
| botão ou clique | Botao: Lendo… Atualizar [onClick={() => void ler()}] | CartoesTela.tsx:110 | disabled={lendo} | CartoesTela.tsx:251 |
| botão ou clique | Botao: Planilha [onClick={() => void planilha()}] | CartoesTela.tsx:111 | disabled={!faturas.length} | CartoesTela.tsx:252 |
| aviso ou selo | pago Paga Fechada · | CartoesTela.tsx:124 | titulo | CartoesTela.tsx:118 |
| botão ou clique | Botao: Abrir o título [onClick={() => abrirTituloNasContas(titulo.numero)}] | CartoesTela.tsx:124 | titulo | CartoesTela.tsx:118 |
| botão ou clique | Botao: Lançar diferença [onClick={() => setAvulso({ cartao_id: f.cartao_id, fatura_mes: f.fa…] | CartoesTela.tsx:125 | podeAgir | CartoesTela.tsx:120 |
| botão ou clique | Botao: Fechando… Fechar fatura [onClick={() => void fechar(f)}] | CartoesTela.tsx:126 | podeAgir E disabled={!!porque \|\| fechando === f.cartao_id} | CartoesTela.tsx:119 |
| coluna | Dia da compra | CartoesTela.tsx:131 | sempre | CartoesTela.tsx:211 |
| coluna | Pedido | CartoesTela.tsx:131 | sempre | CartoesTela.tsx:211 |
| coluna | Fornecedor ou gasto | CartoesTela.tsx:131 | sempre | CartoesTela.tsx:211 |
| coluna | Parcela | CartoesTela.tsx:131 | sempre | CartoesTela.tsx:211 |
| coluna | Valor | CartoesTela.tsx:131 | ver | CartoesTela.tsx:211 |
| coluna | Marcas | CartoesTela.tsx:131 | sempre | CartoesTela.tsx:211 |
| coluna | Ações | CartoesTela.tsx:131 | sempre | CartoesTela.tsx:211 |
| aviso ou selo | Estorno | CartoesTela.tsx:141 | i.lancamento.estorno | CartoesTela.tsx:125 |
| aviso ou selo | Assinatura | CartoesTela.tsx:142 | i.lancamento.conta_fixa_id | CartoesTela.tsx:126 |
| aviso ou selo | veio de | CartoesTela.tsx:143 | ligadoAoEstorno.get(i.lancamento.id) | CartoesTela.tsx:127 |
| aviso ou selo | o pedido não está mais como comprado | CartoesTela.tsx:144 | i.lancamento.pedido_fora | CartoesTela.tsx:128 |
| aviso ou selo | Mercado Livre | CartoesTela.tsx:145 | i.lancamento.mercado_livre | CartoesTela.tsx:129 |
| aviso ou selo | comprou a | CartoesTela.tsx:146 | entreEmpresas(i.lancamento.empresa, i.lancamento.empresa_compra) | CartoesTela.tsx:130 |
| botão ou clique | Botao: Corrigir valor [onClick={() => setValorDaLinha(i.lancamento)}] | CartoesTela.tsx:150 | cuida && ver && !titulo && i.lancamento.conta_fixa_id | CartoesTela.tsx:133 |
| botão ou clique | Botao: Esperar estorno [onClick={() => setEstornoDaCompra(formDoEstornoDaCompra(i.lancament…] | CartoesTela.tsx:151 | cuida && ver && !i.lancamento.estorno | CartoesTela.tsx:134 |
| botão ou clique | Botao: Tirar [onClick={() => void tirar(i.lancamento)}] | CartoesTela.tsx:152 | (!i.lancamento.pedido_id \|\| i.lancamento.pedido_fora) && cuida && !titulo | CartoesTela.tsx:135 |
| aviso ou selo | pagou pela | CartoesTela.tsx:172 | acertos.length > 0 | CartoesTela.tsx:236 |
| janela ou peça | JanelaDoValorDaLinha: [onClose={() => setValorDaLinha(null)}] | CartoesTela.tsx:178 | valorDaLinha | CartoesTela.tsx:273 |
| janela ou peça | CadastroDosCartoes: [onClose={() => setCadastro(false)}] | CartoesTela.tsx:179 | cadastro | CartoesTela.tsx:273 |
| janela ou peça | GastoAvulso: [onClose={() => setAvulso(null)}] | CartoesTela.tsx:180 | avulso | CartoesTela.tsx:273 |
| pergunta | `Desativar o cartão ${nomeDoCartao(c)}? Ele sai da lista na compra; o que já foi lançado continua.` | CartoesTela.tsx:208 | c.ativo | CartoesTela.tsx:303 |
| mensagem | r.erro | CartoesTela.tsx:210 | se r.erro | CartoesTela.tsx:298 |
| janela ou peça | JanelaDoCartao: · fecha dia · vence dia ` · ${c.banco}` Desativado Editar Desativar Reativar Nenhum cartão ca… | CartoesTela.tsx:214 | sempre | CartoesTela.tsx:309 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CartoesTela.tsx:215 | sempre | CartoesTela.tsx:310 |
| botão ou clique | Botao: Salvando… Salvar o cartão Cadastrar cartão [onClick={() => void salvar()}] | CartoesTela.tsx:215 | cuida E disabled={ocupado} | CartoesTela.tsx:310 |
| aviso ou selo | Desativado | CartoesTela.tsx:219 | !c.ativo | CartoesTela.tsx:314 |
| botão ou clique | Botao: Editar [onClick={() => editar(c)}] | CartoesTela.tsx:220 | cuida | CartoesTela.tsx:315 |
| botão ou clique | Botao: Desativar Reativar [onClick={() => void ativar(c)}] | CartoesTela.tsx:220 | cuida | CartoesTela.tsx:315 |
| botão ou clique | Botao: cancelar a edição [onClick={novo}] | CartoesTela.tsx:226 | cuida E editando | CartoesTela.tsx:321 |
| aviso ou selo | <Faixa tom="erro"> | CartoesTela.tsx:227 | cuida E erro | CartoesTela.tsx:322 |
| campo | select {form.empresa} | CartoesTela.tsx:231 | cuida | CartoesTela.tsx:326 |
| campo | input {form.apelido} | CartoesTela.tsx:236 | cuida | CartoesTela.tsx:331 |
| campo | input {form.banco} | CartoesTela.tsx:237 | cuida | CartoesTela.tsx:332 |
| campo | input {form.final4} | CartoesTela.tsx:238 | cuida | CartoesTela.tsx:333 |
| campo | input {form.dia_fechamento} | CartoesTela.tsx:239 | cuida | CartoesTela.tsx:334 |
| campo | input {form.dia_vencimento} | CartoesTela.tsx:240 | cuida | CartoesTela.tsx:335 |
| janela ou peça | JanelaDoCartao: Para o que o PDF do banco tem e o sistema não: anuidade, juros, IOF, compra que ninguém lanço… | CartoesTela.tsx:277 | sempre | CartoesTela.tsx:372 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesTela.tsx:278 | sempre | CartoesTela.tsx:373 |
| botão ou clique | Botao: Salvando… Salvar [onClick={() => void salvar()}] | CartoesTela.tsx:278 | disabled={ocupado} | CartoesTela.tsx:373 |
| aviso ou selo | <Faixa tom="erro"> | CartoesTela.tsx:280 | erro | CartoesTela.tsx:375 |
| aviso ou selo | <Faixa tom="erro"> | CartoesTela.tsx:281 | apoio?.erro | CartoesTela.tsx:378 |
| campo | select {estorno ? 'estorno' : 'cobranca'} | CartoesTela.tsx:284 | disabled={ocupado} | CartoesTela.tsx:379 |
| campo | input {descricao} | CartoesTela.tsx:290 | sempre | CartoesTela.tsx:385 |
| campo | input {fornecedor} | CartoesTela.tsx:291 | sempre | CartoesTela.tsx:386 |

## src/CartoesPecas.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | select {form.forma} | CartoesPecas.tsx:34 | !soCredito E disabled={desabilitado} | CartoesPecas.tsx:34 |
| aviso ou selo | Nenhum cartão para escolher: o Financeiro cadastra em Financeiro › Cartões. | CartoesPecas.tsx:42 | form.forma === 'credito' E !cartoes.some(c => c.ativo) | CartoesPecas.tsx:42 |
| campo | select {form.cartao_id} | CartoesPecas.tsx:44 | form.forma === 'credito' E disabled={desabilitado} | CartoesPecas.tsx:44 |
| campo | input {form.parcelas} | CartoesPecas.tsx:51 | form.forma === 'credito' E !semParcelas E disabled={desabilitado} | CartoesPecas.tsx:51 |
| campo | input {form.dia_compra} | CartoesPecas.tsx:55 | form.forma === 'credito' E disabled={desabilitado} | CartoesPecas.tsx:55 |
| campo | CampoMoeda {form.valor} | CartoesPecas.tsx:57 | form.forma === 'credito' E verValores E disabled={desabilitado} | CartoesPecas.tsx:57 |
| aviso ou selo | O cartão é da e quem compra é a . Vai ficar na lista do que acertar entre as duas empresas. | CartoesPecas.tsx:59 | form.forma === 'credito' E cartao && entreEmpresas(cartao.empresa, empresaDaCompra) | CartoesPecas.tsx:59 |
| campo | input | CartoesPecas.tsx:69 | !!form.forma E disabled={desabilitado} | CartoesPecas.tsx:69 |
| janela | "modal-overlay" | CartoesPecas.tsx:76 | sempre | CartoesPecas.tsx:104 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CartoesPecas.tsx:78 | sempre | CartoesPecas.tsx:104 |
| mensagem | 'Forma de pagamento gravada.' | CartoesPecas.tsx:107 | sempre | CartoesPecas.tsx:99 |
| janela ou peça | JanelaDoCartao: Por que está corrigindo * [onClose={onClose}] | CartoesPecas.tsx:111 | sempre | CartoesPecas.tsx:103 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesPecas.tsx:112 | sempre | CartoesPecas.tsx:104 |
| botão ou clique | Botao: Salvando… Salvar [onClick={() => void salvar()}] | CartoesPecas.tsx:112 | disabled={ocupado} | CartoesPecas.tsx:104 |
| aviso ou selo | <Faixa tom="erro"> | CartoesPecas.tsx:113 | erro | CartoesPecas.tsx:107 |
| campo | input {motivo} | CartoesPecas.tsx:115 | anterior | CartoesPecas.tsx:107 |
| aviso ou selo | Não foi possível ler a forma de pagamento: | CartoesPecas.tsx:144 | erro | CartoesPecas.tsx:136 |
| aviso ou selo | Mercado Livre | CartoesPecas.tsx:154 | lidos E atual?.mercado_livre | CartoesPecas.tsx:147 |
| aviso ou selo | pagou compra da | CartoesPecas.tsx:155 | lidos E atual && entreEmpresas(atual.empresa, atual.empresa_compra) | CartoesPecas.tsx:147 |
| botão ou clique | Botao: Corrigir Informar [onClick={() => setAberto({ de: { pedido_id: pedido.id, cotacao_id: …] | CartoesPecas.tsx:156 | lidos | CartoesPecas.tsx:148 |
| janela ou peça | JanelaDoPagamento: [onClose={() => setAberto(null)}] | CartoesPecas.tsx:160 | aberto | CartoesPecas.tsx:153 |

## src/CartoesEstornoTela.tsx (55)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'estorno', padrao: 'abertos', validar: filtr… | CartoesEstornoTela.tsx:29 | sempre | CartoesEstornoTela.tsx:32 |
| mensagem | r.erro | CartoesEstornoTela.tsx:45 | se !r.ok | CartoesEstornoTela.tsx:47 |
| mensagem | texto | CartoesEstornoTela.tsx:46 | sempre | CartoesEstornoTela.tsx:48 |
| pergunta | pergunta | CartoesEstornoTela.tsx:55 | sempre | CartoesEstornoTela.tsx:59 |
| mensagem | 'Escreva o motivo (5 letras ou mais).' | CartoesEstornoTela.tsx:57 | se motivo.trim().length < 5 | CartoesEstornoTela.tsx:59 |
| aviso ou selo | 1 estorno não veio `${naoVieram} estornos não vieram` depois de 2 faturas do banco. Cobre o fornecedor ou can… | CartoesEstornoTela.tsx:67 | naoVieram > 0 | CartoesEstornoTela.tsx:75 |
| aviso ou selo | Não foi possível ler os estornos esperados: | CartoesEstornoTela.tsx:68 | erro | CartoesEstornoTela.tsx:76 |
| botão ou clique | Botao: Tentar de novo [onClick={() => void aoMudar()}] | CartoesEstornoTela.tsx:68 | erro | CartoesEstornoTela.tsx:76 |
| aba ou filtro | Chips {FILTROS_DOS_ESTORNOS.map(f => ({ id: f.id, rotulo: `${f.rotulo} (${contagem(f.id)})` }))} | CartoesEstornoTela.tsx:70 | sempre | CartoesEstornoTela.tsx:85 |
| botão ou clique | Botao: Esperar um estorno [onClick={() => setJanela({ estorno: null, inicial: { ...FORM_DO_EST…] | CartoesEstornoTela.tsx:71 | disabled={!cartoes.length} | CartoesEstornoTela.tsx:67 |
| coluna | Estorno | CartoesEstornoTela.tsx:77 | visiveis.length > 0 | CartoesEstornoTela.tsx:104 |
| coluna | Compra | CartoesEstornoTela.tsx:77 | visiveis.length > 0 | CartoesEstornoTela.tsx:104 |
| coluna | Cartão | CartoesEstornoTela.tsx:77 | visiveis.length > 0 | CartoesEstornoTela.tsx:104 |
| coluna | Esperado | CartoesEstornoTela.tsx:77 | visiveis.length > 0 | CartoesEstornoTela.tsx:104 |
| coluna | Situação | CartoesEstornoTela.tsx:77 | visiveis.length > 0 | CartoesEstornoTela.tsx:104 |
| coluna | Ações | CartoesEstornoTela.tsx:77 | visiveis.length > 0 | CartoesEstornoTela.tsx:104 |
| aviso ou selo | <Selo familia={s.tom} ponto={false}> | CartoesEstornoTela.tsx:89 | visiveis.length > 0 | CartoesEstornoTela.tsx:117 |
| botão ou clique | Botao: Ligar à linha da fatura… [onClick={() => setLigando(e)}] | CartoesEstornoTela.tsx:95 | visiveis.length > 0 E e.situacao === 'esperado' E disabled={ocupado} | CartoesEstornoTela.tsx:67 |
| botão ou clique | Botao: Corrigir [onClick={() => setJanela({ estorno: e, inicial: formDoEstornoGravad…] | CartoesEstornoTela.tsx:96 | visiveis.length > 0 E e.situacao === 'esperado' E disabled={ocupado} | CartoesEstornoTela.tsx:68 |
| botão ou clique | Botao: Cancelar… [onClick={() => void comMotivo(e, 'cancelar')}] | CartoesEstornoTela.tsx:97 | visiveis.length > 0 E e.situacao === 'esperado' E disabled={ocupado} | CartoesEstornoTela.tsx:69 |
| botão ou clique | Botao: Desligar… [onClick={() => void comMotivo(e, 'desligar')}] | CartoesEstornoTela.tsx:98 | visiveis.length > 0 E e.situacao === 'recebido' E disabled={ocupado} | CartoesEstornoTela.tsx:70 |
| janela ou peça | JanelaDoEstorno: [onClose={() => setJanela(null)}] | CartoesEstornoTela.tsx:108 | janela | CartoesEstornoTela.tsx:156 |
| janela ou peça | JanelaDeLigarEstorno: [onClose={() => setLigando(null)}] | CartoesEstornoTela.tsx:110 | ligando | CartoesEstornoTela.tsx:156 |
| mensagem | r.erro | CartoesEstornoTela.tsx:141 | se !r.ok E se r.reler | CartoesEstornoTela.tsx:163 |
| mensagem | estorno ? `Estorno ${r.numero} corrigido.` : `Estorno ${r.numero} anotado.` | CartoesEstornoTela.tsx:142 | sempre | CartoesEstornoTela.tsx:163 |
| janela ou peça | JanelaDoCartao: Muda o valor, a data esperada e o texto. O cartão e o dia da compra ficam como foram anotados… | CartoesEstornoTela.tsx:146 | sempre | CartoesEstornoTela.tsx:185 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesEstornoTela.tsx:147 | sempre | CartoesEstornoTela.tsx:186 |
| botão ou clique | Botao: Salvando… Salvar [onClick={() => void salvar()}] | CartoesEstornoTela.tsx:147 | disabled={ocupado} | CartoesEstornoTela.tsx:186 |
| aviso ou selo | <Faixa tom="erro"> | CartoesEstornoTela.tsx:149 | erro | CartoesEstornoTela.tsx:190 |
| campo | select {f.cartao_id} | CartoesEstornoTela.tsx:152 | disabled={ocupado \|\| !!estorno} | CartoesEstornoTela.tsx:191 |
| campo | input {f.dia_compra} | CartoesEstornoTela.tsx:158 | disabled={ocupado \|\| !!estorno} | CartoesEstornoTela.tsx:197 |
| campo | select {f.pagamento_id} | CartoesEstornoTela.tsx:163 | !estorno && f.cartao_id && compras.length > 0 E disabled={ocupado} | CartoesEstornoTela.tsx:202 |
| campo | input {f.descricao} | CartoesEstornoTela.tsx:169 | disabled={ocupado} | CartoesEstornoTela.tsx:208 |
| campo | input {f.fornecedor} | CartoesEstornoTela.tsx:170 | disabled={ocupado} | CartoesEstornoTela.tsx:209 |
| campo | CampoMoeda {f.valor} | CartoesEstornoTela.tsx:172 | sempre | CartoesEstornoTela.tsx:211 |
| campo | input {f.data_esperada} | CartoesEstornoTela.tsx:173 | disabled={ocupado} | CartoesEstornoTela.tsx:212 |
| mensagem | r.erro | CartoesEstornoTela.tsx:193 | se !r.ok E se r.reler | CartoesEstornoTela.tsx:233 |
| mensagem | `Estorno ${r.numero} ligado, mas veio ${dinheiroBR(linha ? dinheiroDaLinha(linha) : null)} e o esperado era $… | CartoesEstornoTela.tsx:196 | se r.avisos.includes('valor_diferente') | CartoesEstornoTela.tsx:230 |
| mensagem | `Estorno ${r.numero} ligado à linha da fatura.` | CartoesEstornoTela.tsx:198 | sempre | CartoesEstornoTela.tsx:230 |
| janela ou peça | JanelaDoCartao: Esperado: de ` · cartão ${cartao.apelido}` . Escolha a linha de crédito que veio na fatura; a… | CartoesEstornoTela.tsx:203 | sempre | CartoesEstornoTela.tsx:242 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesEstornoTela.tsx:204 | sempre | CartoesEstornoTela.tsx:243 |
| botão ou clique | Botao: Ligando… Ligar [onClick={() => void salvar()}] | CartoesEstornoTela.tsx:204 | disabled={ocupado \|\| !escolhida} | CartoesEstornoTela.tsx:243 |
| aviso ou selo | <Faixa tom="erro"> | CartoesEstornoTela.tsx:206 | erro | CartoesEstornoTela.tsx:246 |
| aviso ou selo | Não há linha de estorno deste cartão sobrando. Lance o crédito que veio na fatura (Lançar gasto no cartão, ti… | CartoesEstornoTela.tsx:207 | !candidatas.length | CartoesEstornoTela.tsx:246 |
| campo | input | CartoesEstornoTela.tsx:210 | disabled={ocupado} | CartoesEstornoTela.tsx:249 |
| aviso ou selo | valor igual | CartoesEstornoTela.tsx:212 | igual | CartoesEstornoTela.tsx:251 |
| aviso ou selo | valor diferente | CartoesEstornoTela.tsx:212 | NÃO (igual) | CartoesEstornoTela.tsx:251 |
| pergunta | `O valor passa de ${dinheiroBR(valorAtual)} para ${dinheiroBR(v)}: mais de 50% de diferença. Confira com o PD… | CartoesEstornoTela.tsx:231 | valorAtual != null && Math.abs(v - valorAtual) > valorAtual * 0.5 | CartoesEstornoTela.tsx:270 |
| mensagem | r.erro | CartoesEstornoTela.tsx:235 | se !r.ok E se r.reler | CartoesEstornoTela.tsx:275 |
| mensagem | `Valor da linha corrigido para ${dinheiroBR(v)}.` | CartoesEstornoTela.tsx:236 | sempre | CartoesEstornoTela.tsx:275 |
| janela ou peça | JanelaDoCartao: . A linha nasceu com o valor combinado na assinatura; ponha o que o PDF do banco cobrou. Só v… | CartoesEstornoTela.tsx:240 | sempre | CartoesEstornoTela.tsx:279 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CartoesEstornoTela.tsx:241 | sempre | CartoesEstornoTela.tsx:280 |
| botão ou clique | Botao: Salvando… Corrigir o valor [onClick={() => void salvar()}] | CartoesEstornoTela.tsx:241 | disabled={ocupado} | CartoesEstornoTela.tsx:280 |
| aviso ou selo | <Faixa tom="erro"> | CartoesEstornoTela.tsx:243 | erro | CartoesEstornoTela.tsx:283 |
| campo | CampoMoeda {valor} | CartoesEstornoTela.tsx:244 | sempre | CartoesEstornoTela.tsx:283 |

## src/CartoesNoTitulo.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as linhas desta fatura: | CartoesNoTitulo.tsx:37 | erro | CartoesNoTitulo.tsx:37 |
| botão ou clique | Botao: Abrir os cartões [onClick={() => abrirComoLink(montarEnderecoDaAba('financeiro', ['ca…] | CartoesNoTitulo.tsx:44 | sempre | CartoesNoTitulo.tsx:44 |
| botão ou clique | Botao: Está no cartão [onClick={() => { setErro(''); setPasso('perguntar'); }}] | CartoesNoTitulo.tsx:82 | disabled={parada} | CartoesNoTitulo.tsx:82 |
| janela ou peça | JanelaDoCartao: título(s) aberto(s) desta nota, , saem das contas a pagar. Se a compra já aparece na fatura (… | CartoesNoTitulo.tsx:84 | passo === 'perguntar' | CartoesNoTitulo.tsx:84 |
| botão ou clique | Botao: Cancelar [onClick={() => setPasso('')}] | CartoesNoTitulo.tsx:85 | passo === 'perguntar' | CartoesNoTitulo.tsx:85 |
| botão ou clique | Botao: Já está na fatura [onClick={() => void tirar()}] | CartoesNoTitulo.tsx:85 | passo === 'perguntar' E disabled={ocupado} | CartoesNoTitulo.tsx:85 |
| botão ou clique | Botao: Lançar no cartão agora [onClick={() => void abrirLancamento()}] | CartoesNoTitulo.tsx:85 | passo === 'perguntar' E disabled={ocupado} | CartoesNoTitulo.tsx:85 |
| aviso ou selo | <Faixa tom="erro"> | CartoesNoTitulo.tsx:86 | passo === 'perguntar' E erro | CartoesNoTitulo.tsx:85 |
| aviso ou selo | título(s) desta nota estão programados e não saem: tire da programação antes. | CartoesNoTitulo.tsx:88 | passo === 'perguntar' E ficam > 0 | CartoesNoTitulo.tsx:91 |
| janela ou peça | GastoAvulso: [onClose={() => setPasso('perguntar')}] | CartoesNoTitulo.tsx:92 | passo === 'lancar' | CartoesNoTitulo.tsx:92 |

## src/MercadoLivreTela.tsx (56)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela, aba: 'mercado_livre', chave: 'empresa', padrao: 'todas', validar: filtroDeEmpresa… | MercadoLivreTela.tsx:43 | sempre | MercadoLivreTela.tsx:53 |
| link e endereço | useFiltroNoEndereco({ tela, aba: 'mercado_livre', chave: 'mostrar', padrao: 'todas', validar: v => FILTROS_DO… | MercadoLivreTela.tsx:44 | sempre | MercadoLivreTela.tsx:53 |
| mensagem | falha | MercadoLivreTela.tsx:74 | se falha | MercadoLivreTela.tsx:85 |
| mensagem | recusa | MercadoLivreTela.tsx:80 | se recusa | MercadoLivreTela.tsx:92 |
| pergunta | `Juntar ${marcadasAgora.length} compras numa cobrança só${verValores && totalMarcado != null ? ` (total ${din… | MercadoLivreTela.tsx:81 | sempre | MercadoLivreTela.tsx:92 |
| mensagem | 'Compras juntadas.' | MercadoLivreTela.tsx:85 | se !r.erro | MercadoLivreTela.tsx:96 |
| pergunta | 'Desfazer esta cobrança? As compras voltam a aparecer separadas; nada mais muda.' | MercadoLivreTela.tsx:90 | sempre | MercadoLivreTela.tsx:101 |
| pergunta | `Por que não há nota de ${nomeDaCompra(c)}?` | MercadoLivreTela.tsx:94 | sempre | MercadoLivreTela.tsx:105 |
| mensagem | recusa | MercadoLivreTela.tsx:97 | se recusa | MercadoLivreTela.tsx:108 |
| pergunta | `Tirar o motivo de "sem nota" de ${nomeDaCompra(c)}? Ela volta a aparecer em vermelho.` | MercadoLivreTela.tsx:101 | sempre | MercadoLivreTela.tsx:112 |
| campo | input {`Marcar ${nomeDaCompra(c)}`} | MercadoLivreTela.tsx:111 | financeiro E !c.cobranca E disabled={!!porque} | MercadoLivreTela.tsx:119 |
| botão ou clique | button: pedido [onClick={() => abrirPedidoNoCompras(c.pedido_id)}] | MercadoLivreTela.tsx:116 | c.pedido_id | MercadoLivreTela.tsx:146 |
| aviso ou selo | não informada | MercadoLivreTela.tsx:122 | NÃO (c.forma) | MercadoLivreTela.tsx:127 |
| aviso ou selo | Estorno | MercadoLivreTela.tsx:127 | situacao === 'estorno' | MercadoLivreTela.tsx:133 |
| aviso ou selo | Sem nota | MercadoLivreTela.tsx:128 | situacao === 'sem_nota' | MercadoLivreTela.tsx:134 |
| aviso ou selo | Sem nota, justificada | MercadoLivreTela.tsx:129 | situacao === 'justificada' && c.sem_nota | MercadoLivreTela.tsx:135 |
| botão ou clique | Botao: Nota [onClick={() => setDaNota(c.compra)}] | MercadoLivreTela.tsx:134 | !c.estorno | MercadoLivreTela.tsx:133 |
| botão ou clique | Botao: Sem nota… [onClick={() => void semNota(c)}] | MercadoLivreTela.tsx:135 | situacao === 'sem_nota' E disabled={ocupado} | MercadoLivreTela.tsx:134 |
| botão ou clique | Botao: Tirar o motivo [onClick={() => void tirarMotivo(c)}] | MercadoLivreTela.tsx:136 | situacao === 'justificada' E disabled={ocupado} | MercadoLivreTela.tsx:135 |
| botão ou clique | Botao: Informar pagamento [onClick={() => setDoPagamento(c)}] | MercadoLivreTela.tsx:137 | !c.forma && paga | MercadoLivreTela.tsx:136 |
| coluna | Juntar | MercadoLivreTela.tsx:146 | financeiro | MercadoLivreTela.tsx:166 |
| coluna | Dia | MercadoLivreTela.tsx:146 | sempre | MercadoLivreTela.tsx:166 |
| coluna | Compra | MercadoLivreTela.tsx:146 | sempre | MercadoLivreTela.tsx:166 |
| coluna | Pagamento | MercadoLivreTela.tsx:146 | sempre | MercadoLivreTela.tsx:166 |
| coluna | Valor | MercadoLivreTela.tsx:146 | verValores | MercadoLivreTela.tsx:166 |
| coluna | Nota | MercadoLivreTela.tsx:146 | sempre | MercadoLivreTela.tsx:166 |
| coluna | Ações | MercadoLivreTela.tsx:146 | sempre | MercadoLivreTela.tsx:166 |
| aviso ou selo | Não foi possível ler as compras do Mercado Livre: | MercadoLivreTela.tsx:159 | erro | MercadoLivreTela.tsx:242 |
| botão ou clique | Botao: Tentar de novo [onClick={() => void ler()}] | MercadoLivreTela.tsx:159 | erro | MercadoLivreTela.tsx:242 |
| aviso ou selo | compra(s) sem nota `, ${dinheiroBR(resumo.valorSemNota)}` . | MercadoLivreTela.tsx:161 | compras && resumo.semNota > 0 | MercadoLivreTela.tsx:254 |
| botão ou clique | Botao: Ver [onClick={() => setFiltro('sem_nota')}] | MercadoLivreTela.tsx:161 | compras && resumo.semNota > 0 E filtro !== 'sem_nota' | MercadoLivreTela.tsx:254 |
| aviso ou selo | Não foi possível ler os cartões: | MercadoLivreTela.tsx:165 | erroCartoes | MercadoLivreTela.tsx:258 |
| campo | select "Empresa" | MercadoLivreTela.tsx:167 | sempre | MercadoLivreTela.tsx:246 |
| aba ou filtro | Chips {FILTROS_DO_ML.map(f => ({ id: f.id, rotulo: f.rotulo, contagem: todas.filter(c => passaNoFiltroDoMl(c,… | MercadoLivreTela.tsx:170 | sempre | MercadoLivreTela.tsx:249 |
| campo | input "Pedido, vendedor, nota…" | MercadoLivreTela.tsx:171 | sempre | MercadoLivreTela.tsx:440 |
| botão ou clique | Botao: Lendo… Atualizar [onClick={() => void ler()}] | MercadoLivreTela.tsx:172 | disabled={lendo} | MercadoLivreTela.tsx:242 |
| botão ou clique | Botao: Juntar numa cobrança [onClick={() => void juntar()}] | MercadoLivreTela.tsx:184 | financeiro && marcadasAgora.length > 0 E disabled={ocupado \|\| marcadasAgora.length < 2} | MercadoLivreTela.tsx:193 |
| botão ou clique | Botao: Desmarcar [onClick={() => setMarcadas([])}] | MercadoLivreTela.tsx:185 | financeiro && marcadasAgora.length > 0 | MercadoLivreTela.tsx:194 |
| botão ou clique | Botao: Desfazer [onClick={() => void desfazer(b.cobranca!.id)}] | MercadoLivreTela.tsx:197 | financeiro E disabled={ocupado} | MercadoLivreTela.tsx:194 |
| janela ou peça | JanelaDaNota: [onClose={() => setDaNota('')}] | MercadoLivreTela.tsx:204 | daJanela | MercadoLivreTela.tsx:288 |
| janela ou peça | JanelaDoPagamento: [onClose={() => setDoPagamento(null)}] | MercadoLivreTela.tsx:206 | doPagamento | MercadoLivreTela.tsx:288 |
| aviso ou selo | Nota cancelada | MercadoLivreTela.tsx:219 | n.cancelada | MercadoLivreTela.tsx:264 |
| pergunta | `Desligar a NF ${n.numero ?? ''} desta compra?\n\nEscreva o motivo:` | MercadoLivreTela.tsx:253 | sempre | MercadoLivreTela.tsx:337 |
| mensagem | `${ligou} nota(s) ligada(s) a ${nomeDaCompra(c)}.` | MercadoLivreTela.tsx:322 | se ligou | MercadoLivreTela.tsx:406 |
| janela ou peça | JanelaDoCartao: gasto · sem data ` · ${dinheiroBR(c.valor)}` Ligadas a esta compra NF — · · ` · ${dinheiroBR(… | MercadoLivreTela.tsx:329 | sempre | MercadoLivreTela.tsx:413 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | MercadoLivreTela.tsx:329 | sempre | MercadoLivreTela.tsx:413 |
| aviso ou selo | <Faixa tom="erro"> | MercadoLivreTela.tsx:331 | erro | MercadoLivreTela.tsx:415 |
| aviso ou selo | <Faixa tom="erro"> | MercadoLivreTela.tsx:332 | recado.length > 0 | MercadoLivreTela.tsx:419 |
| botão ou clique | Botao: Desligar [onClick={() => void desligar(n)}] | MercadoLivreTela.tsx:339 | disabled={!!ocupado} | MercadoLivreTela.tsx:423 |
| botão ou clique | Botao: Escolher XML ou PDF [onClick={e => (e.currentTarget.nextElementSibling as HTMLInputEleme…] | MercadoLivreTela.tsx:347 | lanca E disabled={!!ocupado} | MercadoLivreTela.tsx:431 |
| campo | input | MercadoLivreTela.tsx:348 | lanca | MercadoLivreTela.tsx:432 |
| campo | input "Vendedor ou número da nota" | MercadoLivreTela.tsx:356 | sempre | MercadoLivreTela.tsx:440 |
| botão ou clique | Botao: Procurar [onClick={() => void procurar(busca)}] | MercadoLivreTela.tsx:358 | sempre | MercadoLivreTela.tsx:442 |
| aviso ou selo | número do recebimento | MercadoLivreTela.tsx:365 | n.pelo_numero | MercadoLivreTela.tsx:449 |
| aviso ou selo | já ligada a outra compra | MercadoLivreTela.tsx:366 | n.ja_ligada | MercadoLivreTela.tsx:450 |
| botão ou clique | Botao: Ligar [onClick={() => void ligar(n.chave)}] | MercadoLivreTela.tsx:367 | disabled={!!ocupado} | MercadoLivreTela.tsx:451 |

