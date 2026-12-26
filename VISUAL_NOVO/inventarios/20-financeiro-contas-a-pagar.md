# Inventário: etapa 20, Financeiro (segunda fatia: Contas a pagar)

**Só desta fatia:** `ContasAPagarTela`, `ContasAPagarComprovantes`, `PrevisaoDePagamentoTela`, `NotasDeServicoTela`, `CentroDoFornecedorTela`, `CartoesNoTitulo`.
**Compartilhados que ela mexe:** `ContasAPagarAvulsoTela` (Contas fixas também em Cartões), `CargaDoFoccoTela` (também em Contas a receber), `FinanceiroTab` (a moldura da aba).
**Compartilhados que ela usa e não mexe:** `JanelaDoReceber` (a receber, borderô e fluxo, próxima fatia), `CartoesPecas` e `CartoesTela` (a janela Está no cartão, na fatia dos Cartões), `ComprasConferenciaTela` (Ligar a nota, já no visual novo).
**Telas em que aparecem:** `#/financeiro/contas-a-pagar` com as visões `?visao=previsao` e `?visao=servicos`; as janelas citadas acima também em Cartões e Contas a receber.

Feito sobre `origin/main` 5365a394, antes de mexer. Testes de antes: contas a pagar 232, notas de serviço 31, carga do Focco 26, estornos e assinaturas 68, seis itens 15, quatro itens 15, contas a receber 91, fluxo 30, cartões 31 (duas falhas que já existiam).


**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| tabela; Abrir (ou Confirmar) abria o título numa janela | Lista por vencimento com o título ao lado, ou a mesma Tabela com a mesma janela |
| a janela fechava depois de gravar | na Lista a ficha continua aberta, relida; na Tabela a janela fecha como antes |
| um arquivo só | janelas em `ContasAPagarJanelas.tsx`, a ficha do título em `ContasAPagarFicha.tsx` |
| números, em aberto por empresa, alçada e explicação no alto | no meio enquanto nada está aberto, em Números e explicação com um título aberto, no alto da Tabela |
| marcar todos no cabeçalho; barra dos marcados acima da tabela | na Lista, a caixa em cima da fila e a barra no pé |
| total no rodapé da tabela | na Lista, em cima da fila; na Tabela, no rodapé |
| ordem da janela: o que é, origem, pagamento, ações | passo, valor e vencimento, pagamento e ações primeiro; o que é e a origem embaixo |
| Atualizar, Conferir, planilha, Contas fixas, Centros, Focco e Lançar ao lado das visões | iguais; no celular correm de lado |
| Voltar à esquerda e o principal à direita no rodapé | o principal primeiro |
| Previsão e Notas de serviço só em tabela | Lista com a ficha ao lado, ou Tabela |

**Consultas e gravações:** nenhuma nova nem mudada; mudaram de arquivo. A trava aponta duas chamadas a mais de `podeSairDoDetalhe` (a pergunta de "não salvo" ao sair da ficha) e uma de `ehContaAvulsa` (a linha da Lista diz "Sem nota" ou "Conta fixa", como a Tabela): nenhuma é permissão.

## src/ContasAPagarTela.tsx (205)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | ContasAPagarTela.tsx:81 | sempre | FiscalPecasVn.tsx:15 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | ContasAPagarTela.tsx:83 | sempre | FiscalPecasVn.tsx:15 |
| aviso ou selo | <Selo familia={s.familia} ponto={false}> | ContasAPagarTela.tsx:91 | sempre | ContasAPagarFicha.tsx:37 |
| aviso ou selo | <Selo familia={s.familia} ponto={false}> | ContasAPagarTela.tsx:92 | s | ContasAPagarFicha.tsx:38 |
| aviso ou selo | Não foi possível ler as contas bancárias ( ). | ContasAPagarTela.tsx:106 | contas?.erro | ContasAPagarJanelas.tsx:44 |
| aviso ou selo | Nenhuma conta bancária ativa da cadastrada. Cadastre em . | ContasAPagarTela.tsx:107 | contas && !contas.erro && !daEmpresa.length | ContasAPagarJanelas.tsx:45 |
| campo | select {id} | ContasAPagarTela.tsx:109 | disabled={!contas \|\| !!contas.erro \|\| !daEmpresa.length} | ContasAPagarJanelas.tsx:47 |
| janela ou peça | Janela: · · · O dia que está aqui é provisório ( nota_sem_parcela a nota não traz parcelas: é o dia da emissã… | ContasAPagarTela.tsx:137 | sempre | ContasAPagarJanelas.tsx:75 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAPagarTela.tsx:138 | sempre | ContasAPagarJanelas.tsx:76 |
| botão ou clique | Botao: Gravando… Confirmar o vencimento Mudar o vencimento [onClick={gravar}] | ContasAPagarTela.tsx:138 | disabled={ocupado} | ContasAPagarJanelas.tsx:76 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | ContasAPagarTela.tsx:143 | erro | ContasAPagarJanelas.tsx:81 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | ContasAPagarTela.tsx:143 | erro E reler | ContasAPagarJanelas.tsx:81 |
| campo | input "cap-venc" | ContasAPagarTela.tsx:145 | sempre | ContasAPagarJanelas.tsx:83 |
| campo | input {pede ? 'Ex.: o boleto veio com outro dia' : ''} | ContasAPagarTela.tsx:147 | sempre | ContasAPagarJanelas.tsx:85 |
| janela ou peça | Janela: · · valor do título . A nota não traz parcelas: informe como o fornecedor cobra. O título é cancelado… | ContasAPagarTela.tsx:184 | sempre | ContasAPagarJanelas.tsx:122 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAPagarTela.tsx:185 | sempre | ContasAPagarJanelas.tsx:123 |
| botão ou clique | Botao: Gravando… `Dividir em ${parcelas.length} parcelas` [onClick={gravar}] | ContasAPagarTela.tsx:185 | disabled={ocupado} | ContasAPagarJanelas.tsx:123 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | ContasAPagarTela.tsx:187 | erro | ContasAPagarJanelas.tsx:81 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | ContasAPagarTela.tsx:187 | erro E reler | ContasAPagarJanelas.tsx:81 |
| campo | input "cap-qtd" | ContasAPagarTela.tsx:189 | sempre | ContasAPagarJanelas.tsx:127 |
| campo | input "cap-prim" | ContasAPagarTela.tsx:190 | sempre | ContasAPagarJanelas.tsx:128 |
| campo | input "cap-int" | ContasAPagarTela.tsx:191 | sempre | ContasAPagarJanelas.tsx:129 |
| botão ou clique | Botao: Montar parcelas iguais [onClick={montar}] | ContasAPagarTela.tsx:192 | sempre | ContasAPagarJanelas.tsx:130 |
| coluna | Parcela | ContasAPagarTela.tsx:196 | sempre | ContasAPagarJanelas.tsx:134 |
| coluna | Vencimento | ContasAPagarTela.tsx:196 | sempre | ContasAPagarJanelas.tsx:134 |
| coluna | Valor | ContasAPagarTela.tsx:196 | sempre | ContasAPagarJanelas.tsx:134 |
| campo | input {`Vencimento da parcela ${i + 1}`} | ContasAPagarTela.tsx:201 | sempre | ContasAPagarJanelas.tsx:139 |
| campo | CampoMoeda {`Valor da parcela ${i + 1}`} | ContasAPagarTela.tsx:202 | sempre | ContasAPagarJanelas.tsx:140 |
| janela ou peça | Janela: · · · · vence Escolha o dia em que o pagamento vai sair e a conta de onde sai o dinheiro (da mesma em… | ContasAPagarTela.tsx:234 | sempre | ContasAPagarJanelas.tsx:172 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAPagarTela.tsx:235 | sempre | ContasAPagarJanelas.tsx:173 |
| botão ou clique | Botao: Gravando… Programar [onClick={gravar}] | ContasAPagarTela.tsx:235 | disabled={ocupado} | ContasAPagarJanelas.tsx:173 |
| aviso ou selo | O pagamento está travado: . Dá para programar, mas só se aprova e paga depois de o Admin ou o gerente liberar. | ContasAPagarTela.tsx:238 | t.travado | ContasAPagarJanelas.tsx:176 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | ContasAPagarTela.tsx:239 | erro | ContasAPagarJanelas.tsx:81 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | ContasAPagarTela.tsx:239 | erro E reler | ContasAPagarJanelas.tsx:81 |
| campo | input "cap-prog-dia" | ContasAPagarTela.tsx:241 | sempre | ContasAPagarJanelas.tsx:179 |
| campo | CampoConta "cap-prog-conta" | ContasAPagarTela.tsx:242 | sempre | ContasAPagarJanelas.tsx:180 |
| janela ou peça | Janela: · · · · programado para ` (${t.programado_conta})` Registre o pagamento já feito no banco. A conta te… | ContasAPagarTela.tsx:283 | sempre | ContasAPagarJanelas.tsx:221 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAPagarTela.tsx:284 | sempre | ContasAPagarJanelas.tsx:222 |
| botão ou clique | Botao: Gravando… Lendo os arquivos… Dar baixa [onClick={gravar}] | ContasAPagarTela.tsx:284 | disabled={ocupado \|\| arquivos.lendo} | ContasAPagarJanelas.tsx:222 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | ContasAPagarTela.tsx:287 | erro | ContasAPagarJanelas.tsx:81 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | ContasAPagarTela.tsx:287 | erro E reler | ContasAPagarJanelas.tsx:81 |
| aviso ou selo | <FaixaDosArquivosNaoLidos arquivos={arquivos} /> | ContasAPagarTela.tsx:288 | sempre | ContasAPagarJanelas.tsx:226 |
| campo | input "cap-pago-em" | ContasAPagarTela.tsx:290 | sempre | ContasAPagarJanelas.tsx:228 |
| campo | CampoConta "cap-pago-conta" | ContasAPagarTela.tsx:291 | sempre | ContasAPagarJanelas.tsx:229 |
| campo | CampoMoeda "cap-juros" | ContasAPagarTela.tsx:292 | sempre | ContasAPagarJanelas.tsx:230 |
| campo | CampoMoeda "cap-multa" | ContasAPagarTela.tsx:293 | sempre | ContasAPagarJanelas.tsx:231 |
| campo | CampoMoeda "cap-desconto" | ContasAPagarTela.tsx:294 | sempre | ContasAPagarJanelas.tsx:232 |
| campo | input "cap-comp" | ContasAPagarTela.tsx:297 | !doCartao && !arquivos.lendo | ContasAPagarJanelas.tsx:235 |
| pergunta | `Dar baixa em ${lista.length} título(s), ${formatarReais(totalC)}, pagos em ${dataBR(pagoEm)}? O banco paga t… | ContasAPagarTela.tsx:334 | sempre | ContasAPagarJanelas.tsx:272 |
| janela ou peça | Janela: Registre o pagamento já feito no banco. Vale o mesmo dia para todos, a conta é a da empresa de cada u… | ContasAPagarTela.tsx:349 | sempre | ContasAPagarJanelas.tsx:287 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAPagarTela.tsx:350 | sempre | ContasAPagarJanelas.tsx:288 |
| botão ou clique | Botao: Gravando… Lendo os arquivos… `Dar baixa em ${lista.length} título(s)` [onClick={gravar}] | ContasAPagarTela.tsx:350 | disabled={ocupado \|\| arquivos.lendo \|\| !lista.length} | ContasAPagarJanelas.tsx:288 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | ContasAPagarTela.tsx:352 | erro | ContasAPagarJanelas.tsx:81 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | ContasAPagarTela.tsx:352 | erro E reler | ContasAPagarJanelas.tsx:81 |
| aviso ou selo | <FaixaDosArquivosNaoLidos arquivos={arquivos} /> | ContasAPagarTela.tsx:353 | sempre | ContasAPagarJanelas.tsx:226 |
| campo | input "cap-lote-dia" | ContasAPagarTela.tsx:355 | sempre | ContasAPagarJanelas.tsx:293 |
| campo | CampoConta {`cap-lote-conta-${emp}`} | ContasAPagarTela.tsx:356 | sempre | ContasAPagarJanelas.tsx:294 |
| botão ou clique | Botao: {`Tirar ${t.numero} da lista`} [onClick={() => setFora(f => [...f, t.id])}] | ContasAPagarTela.tsx:367 | titulos.length > 1 | ContasAPagarJanelas.tsx:305 |
| campo | CampoMoeda {`cap-lote-juros-${t.id}`} | ContasAPagarTela.tsx:370 | sempre | ContasAPagarJanelas.tsx:308 |
| campo | CampoMoeda {`cap-lote-multa-${t.id}`} | ContasAPagarTela.tsx:371 | sempre | ContasAPagarJanelas.tsx:309 |
| campo | CampoMoeda {`cap-lote-desc-${t.id}`} | ContasAPagarTela.tsx:372 | sempre | ContasAPagarJanelas.tsx:310 |
| campo | input "cap-lote-arquivo" | ContasAPagarTela.tsx:382 | pedeArquivo | ContasAPagarJanelas.tsx:320 |
| pergunta | `Registrar ${lista.length} título(s) como já pagos (${formatarReais(totalC)})? Eles vão direto para Pago, sem… | ContasAPagarTela.tsx:414 | sempre | ContasAPagarJanelas.tsx:352 |
| janela ou peça | Janela: Só para o que já foi pago fora do sistema . Os títulos vão direto para Pago, sem programar nem aprova… | ContasAPagarTela.tsx:433 | sempre | ContasAPagarJanelas.tsx:371 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAPagarTela.tsx:434 | sempre | ContasAPagarJanelas.tsx:372 |
| botão ou clique | Botao: Gravando… Lendo os arquivos… `Registrar ${lista.length} como pago(s)` [onClick={gravar}] | ContasAPagarTela.tsx:434 | disabled={ocupado \|\| arquivos.lendo \|\| !lista.length} | ContasAPagarJanelas.tsx:372 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | ContasAPagarTela.tsx:436 | erro | ContasAPagarJanelas.tsx:81 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | ContasAPagarTela.tsx:436 | erro E reler | ContasAPagarJanelas.tsx:81 |
| aviso ou selo | <FaixaDosArquivosNaoLidos arquivos={arquivos} /> | ContasAPagarTela.tsx:437 | sempre | ContasAPagarJanelas.tsx:226 |
| campo | CampoConta {`cap-ja-conta-${emp}`} | ContasAPagarTela.tsx:438 | sempre | ContasAPagarJanelas.tsx:376 |
| botão ou clique | Botao: {`Tirar ${t.numero} da lista`} [onClick={() => setFora(f => [...f, t.id])}] | ContasAPagarTela.tsx:448 | titulos.length > 1 | ContasAPagarJanelas.tsx:305 |
| campo | input {`cap-ja-dia-${t.id}`} | ContasAPagarTela.tsx:451 | sempre | ContasAPagarJanelas.tsx:389 |
| campo | CampoMoeda {`cap-ja-juros-${t.id}`} | ContasAPagarTela.tsx:452 | sempre | ContasAPagarJanelas.tsx:390 |
| campo | CampoMoeda {`cap-ja-desc-${t.id}`} | ContasAPagarTela.tsx:453 | sempre | ContasAPagarJanelas.tsx:391 |
| campo | input "Só se houver alguma ressalva" | ContasAPagarTela.tsx:463 | sempre | ContasAPagarJanelas.tsx:401 |
| campo | input "cap-ja-comp" | ContasAPagarTela.tsx:465 | pedeArquivo | ContasAPagarJanelas.tsx:403 |
| janela ou peça | Janela: Até o valor da alçada, por título, aprovam os perfis escolhidos (com a aba Financeiro e "Ver valores"… | ContasAPagarTela.tsx:495 | sempre | ContasAPagarJanelas.tsx:433 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasAPagarTela.tsx:496 | sempre | ContasAPagarJanelas.tsx:434 |
| botão ou clique | Botao: Gravando… Mudar a alçada [onClick={gravar}] | ContasAPagarTela.tsx:496 | podeMudar E disabled={ocupado \|\| !form} | ContasAPagarJanelas.tsx:434 |
| aviso ou selo | Não foi possível ler a alçada ( ). | ContasAPagarTela.tsx:499 | NÃO (!lida) E lida.erro | ContasAPagarJanelas.tsx:437 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ContasAPagarTela.tsx:499 | NÃO (!lida) E lida.erro | ContasAPagarJanelas.tsx:437 |
| aviso ou selo | Não há alçada definida: só o Admin aprova. | ContasAPagarTela.tsx:503 | NÃO (!lida) E NÃO (lida.erro) E NÃO (atual) | ContasAPagarJanelas.tsx:441 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={ler}>Ler de novo</Botao> : undefined}> | ContasAPagarTela.tsx:504 | NÃO (!lida) E NÃO (lida.erro) E erro | ContasAPagarJanelas.tsx:442 |
| botão ou clique | Botao: Ler de novo [onClick={ler}] | ContasAPagarTela.tsx:504 | NÃO (!lida) E NÃO (lida.erro) E erro E reler | ContasAPagarJanelas.tsx:442 |
| campo | CampoMoeda "cap-alc-valor" | ContasAPagarTela.tsx:507 | NÃO (!lida) E NÃO (lida.erro) E podeMudar && form | ContasAPagarJanelas.tsx:445 |
| campo | input "cap-alc-perfis" | ContasAPagarTela.tsx:508 | NÃO (!lida) E NÃO (lida.erro) E podeMudar && form | ContasAPagarJanelas.tsx:446 |
| campo | input "cap-alc-motivo" | ContasAPagarTela.tsx:509 | NÃO (!lida) E NÃO (lida.erro) E podeMudar && form | ContasAPagarJanelas.tsx:447 |
| pergunta | q.pergunta | ContasAPagarTela.tsx:573 | sempre | ContasAPagarFicha.tsx:106 |
| pergunta | `Tirar ${t.numero} da programação (${dataBR(t.programado_para)}${t.programado_conta ? `, ${t.programado_conta… | ContasAPagarTela.tsx:589 | sempre | ContasAPagarFicha.tsx:122 |
| pergunta | `Aprovar o pagamento de ${t.numero} (${dinheiro(t.valor)}, ${t.credor_nome}) para ${dataBR(t.programado_para)… | ContasAPagarTela.tsx:594 | sempre | ContasAPagarFicha.tsx:127 |
| janela ou peça | Janela: cancelado pagar Há outra conta deste prestador ( , ). Confira antes de pagar, para não pagar duas vez… | ContasAPagarTela.tsx:610 | sempre | ContasAPagarFicha.tsx:325 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasAPagarTela.tsx:610 | sempre | ContasAPagarFicha.tsx:325 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={() => onMudou('', 'info')}>Fechar e ler de novo</Bota… | ContasAPagarTela.tsx:611 | erro | ContasAPagarFicha.tsx:147 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={() => onMudou('', 'info')}] | ContasAPagarTela.tsx:611 | erro E reler | ContasAPagarFicha.tsx:147 |
| aviso ou selo | <Faixa tom="erro"> | ContasAPagarTela.tsx:612 | t.situacao === 'cancelado' | ContasAPagarFicha.tsx:148 |
| aviso ou selo | pagar | ContasAPagarTela.tsx:613 | noFechado | ContasAPagarFicha.tsx:149 |
| aviso ou selo | Há outra conta deste prestador ( , ). Confira antes de pagar, para não pagar duas vezes o mesmo serviço. | ContasAPagarTela.tsx:614 | repetidas.length > 0 | ContasAPagarFicha.tsx:150 |
| aviso ou selo | <SeloDoTitulo t={t} hoje={hoje} /> | ContasAPagarTela.tsx:619 | sempre | ContasAPagarFicha.tsx:154 |
| aviso ou selo | Esta nota de serviço foi cancelada. | ContasAPagarTela.tsx:631 | t.servico E t.servico.cancelada | ContasAPagarFicha.tsx:219 |
| aviso ou selo | Não foi possível ler o pedido que gerou este título. | ContasAPagarTela.tsx:646 | familia === 'terceiro' E !pedidoT | ContasAPagarFicha.tsx:234 |
| botão ou clique | Botao: Abrir o quadro de pagamentos de terceiros [onClick={() => abrirComoLink(montarEnderecoDaAba('financeir… | ContasAPagarTela.tsx:663 | familia === 'terceiro' | ContasAPagarFicha.tsx:251 |
| aviso ou selo | Não foi possível ler o conhecimento de frete deste título. | ContasAPagarTela.tsx:670 | familia === 'cte' E !t.cte | ContasAPagarFicha.tsx:258 |
| aviso ou selo | Não foi possível ler a viagem deste título. | ContasAPagarTela.tsx:684 | familia === 'viagem' E !t.viagem | ContasAPagarFicha.tsx:272 |
| botão ou clique | Botao: Abrir a viagem [onClick={() => abrirViagemPeloEndereco(t.viagem!.id)}] | ContasAPagarTela.tsx:691 | familia === 'viagem' E t.viagem | ContasAPagarFicha.tsx:279 |
| link e endereço | abrirViagemPeloEndereco(t.viagem!.id) | ContasAPagarTela.tsx:691 | familia === 'viagem' E t.viagem | ContasAPagarFicha.tsx:279 |
| aviso ou selo | Pago sem aprovação : a baixa foi confirmada pelo extrato do banco. | ContasAPagarTela.tsx:699 | t.situacao !== 'cancelado' E t.situacao === 'pago' && t.pago_sem_aprovacao | ContasAPagarFicha.tsx:160 |
| aviso ou selo | Baixa confirmada pelo extrato do banco (sem comprovante anexado: o extrato é a prova). | ContasAPagarTela.tsx:700 | t.situacao !== 'cancelado' E t.situacao === 'pago' && t.pago_pelo_extrato && !t.pago_sem_aprovacao | ContasAPagarFicha.tsx:161 |
| aviso ou selo | Registrado como já pago fora do sistema , sem programação nem aprovação. ` Observação: ${observacaoDoPagoFora… | ContasAPagarTela.tsx:701 | t.situacao !== 'cancelado' E t.situacao === 'pago' && t.pago_fora | ContasAPagarFicha.tsx:162 |
| aviso ou selo | Pagamento travado: . Só se aprova e paga depois de o Admin ou o gerente liberar, com motivo. | ContasAPagarTela.tsx:702 | t.situacao !== 'cancelado' E t.travado | ContasAPagarFicha.tsx:163 |
| aviso ou selo | Trava liberada por — em : — ( ). | ContasAPagarTela.tsx:703 | t.situacao !== 'cancelado' E !t.travado && t.trava?.liberada | ContasAPagarFicha.tsx:164 |
| aviso ou selo | <Selo familia={etapa === 'pago' ? 'ok' : etapa === 'aprovado' ? 'ok' : etapa === 'programado' ? 'atencao' : '… | ContasAPagarTela.tsx:705 | t.situacao !== 'cancelado' | ContasAPagarFicha.tsx:166 |
| link | comprovante | ContasAPagarTela.tsx:712 | t.situacao !== 'cancelado' E t.situacao === 'pago' E t.comprovante | ContasAPagarFicha.tsx:173 |
| botão ou clique | Botao: Mudar a programação Programar o pagamento [onClick={() => { setErro(''); setPasso('programar'); }}] | ContasAPagarTela.tsx:717 | t.situacao !== 'cancelado' E podeProgramar(t) | ContasAPagarFicha.tsx:178 |
| botão ou clique | Botao: Aprovar o pagamento [onClick={aprovarEste}] | ContasAPagarTela.tsx:718 | t.situacao !== 'cancelado' E etapa === 'programado' && podeAprovar(t, eu) E disabled={ocupado} | ContasAPagarFicha.tsx:179 |
| botão ou clique | Botao: Liberar a trava [onClick={() => comMotivo('liberar')}] | ContasAPagarTela.tsx:719 | t.situacao !== 'cancelado' E podeLiberar(t, eu) E disabled={ocupado} | ContasAPagarFicha.tsx:180 |
| botão ou clique | Botao: `Dar baixa nos ${baixarJuntos.length} marcados` [onClick={() => onVarios('pagar', baixarJuntos)}] | ContasAPagarTela.tsx:721 | t.situacao !== 'cancelado' E podePagar(t) && baixarJuntos.length > 1 | ContasAPagarFicha.tsx:182 |
| botão ou clique | Botao: Dar baixa só neste Dar baixa (pago) [onClick={() => { setErro(''); setPasso('pagar'); }}] | ContasAPagarTela.tsx:722 | t.situacao !== 'cancelado' E podePagar(t) | ContasAPagarFicha.tsx:183 |
| botão ou clique | Botao: `Registrar os ${registrarJuntos.length} marcados como já pagos` [onClick={() => onVarios('ja_pago', re… | ContasAPagarTela.tsx:723 | t.situacao !== 'cancelado' E podeRegistrarPago(t, eu, hoje) && registrarJuntos.length > 1 | ContasAPagarFicha.tsx:184 |
| botão ou clique | Botao: Registrar só este Registrar como já pago [onClick={() => { setErro(''); setPasso('ja_pago'); }}] | ContasAPagarTela.tsx:724 | t.situacao !== 'cancelado' E podeRegistrarPago(t, eu, hoje) | ContasAPagarFicha.tsx:185 |
| botão ou clique | Botao: Desfazer a aprovação [onClick={() => comMotivo('desaprovar')}] | ContasAPagarTela.tsx:725 | t.situacao !== 'cancelado' E podeDesaprovar(t, eu) E disabled={ocupado} | ContasAPagarFicha.tsx:186 |
| botão ou clique | Botao: Tirar da programação [onClick={desprogramar}] | ContasAPagarTela.tsx:726 | t.situacao !== 'cancelado' E podeDesprogramar(t) E disabled={ocupado} | ContasAPagarFicha.tsx:187 |
| botão ou clique | Botao: Estornar a baixa [onClick={() => comMotivo('estornar')}] | ContasAPagarTela.tsx:727 | t.situacao !== 'cancelado' E podeEstornar(t, eu) E disabled={ocupado} | ContasAPagarFicha.tsx:188 |
| botão ou clique | button: [onClick={() => onAbrir(o.id)}] | ContasAPagarTela.tsx:740 | irmaos.length > 1 E disabled={o.id === t.id} | ContasAPagarFicha.tsx:290 |
| aviso ou selo | <SeloDoTitulo t={o} hoje={hoje} /> | ContasAPagarTela.tsx:741 | irmaos.length > 1 | ContasAPagarFicha.tsx:291 |
| aviso ou selo | <SeloDaEtapa t={o} /> | ContasAPagarTela.tsx:741 | irmaos.length > 1 | ContasAPagarFicha.tsx:291 |
| aviso ou selo | Não foi possível conferir a nota com o pedido ( ). Pedido(s): — , . | ContasAPagarTela.tsx:753 | daNota E NÃO (!t.pedidos.length) E NÃO (!conferencia) E conferencia.erro | ContasAPagarFicha.tsx:303 |
| aviso ou selo | <SeloDaConferencia l={l} /> | ContasAPagarTela.tsx:755 | daNota E NÃO (!t.pedidos.length) E NÃO (!conferencia) E NÃO (conferencia.erro) E conferencia.linhas.length | ContasAPagarFicha.tsx:305 |
| botão ou clique | Botao: Confirmar o valor Editar a conta [onClick={() => { setErro(''); setPasso('conta'); }}] | ContasAPagarTela.tsx:761 | podeEditarConta(t) | ContasAPagarFicha.tsx:195 |
| botão ou clique | Botao: Confirmar o vencimento Mudar o vencimento [onClick={() => { setErro(''); setPasso('vencimento'); }}] | ContasAPagarTela.tsx:762 | !avulsa && podeMexerNoVencimento(t) | ContasAPagarFicha.tsx:196 |
| botão ou clique | Botao: Dividir em parcelas [onClick={() => { setErro(''); setPasso('dividir'); }}] | ContasAPagarTela.tsx:763 | podeDividir(t) | ContasAPagarFicha.tsx:197 |
| botão ou clique | Botao: Cancelar o título [onClick={() => comMotivo('cancelar')}] | ContasAPagarTela.tsx:764 | podeCancelar(t) E disabled={ocupado} | ContasAPagarFicha.tsx:198 |
| botão ou clique | Botao: Reabrir [onClick={() => comMotivo('reabrir')}] | ContasAPagarTela.tsx:765 | podeReabrir(t) E disabled={ocupado} | ContasAPagarFicha.tsx:199 |
| aviso ou selo | Não foi possível ler o histórico ( ). | ContasAPagarTela.tsx:773 | NÃO (!detalhe) E detalhe.erro | ContasAPagarFicha.tsx:313 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ContasAPagarTela.tsx:773 | NÃO (!detalhe) E detalhe.erro | ContasAPagarFicha.tsx:313 |
| link | comprovante | ContasAPagarTela.tsx:777 | NÃO (!detalhe) E NÃO (detalhe.erro) E NÃO (!historico?.length) E h.comprovante | ContasAPagarFicha.tsx:317 |
| janela ou peça | JanelaDoVencimento: [onClose={() => setPasso(null)}] | ContasAPagarTela.tsx:781 | passo === 'vencimento' | ContasAPagarFicha.tsx:327 |
| janela ou peça | JanelaDaDivisao: [onClose={() => setPasso(null)}] | ContasAPagarTela.tsx:782 | passo === 'dividir' | ContasAPagarFicha.tsx:328 |
| janela ou peça | JanelaDaProgramacao: [onClose={() => setPasso(null)}] | ContasAPagarTela.tsx:783 | passo === 'programar' | ContasAPagarFicha.tsx:329 |
| janela ou peça | JanelaDosJaPagos: [onClose={() => setPasso(null)}] | ContasAPagarTela.tsx:784 | passo === 'ja_pago' | ContasAPagarFicha.tsx:330 |
| janela ou peça | JanelaDaConta: [onClose={() => setPasso(null)}] | ContasAPagarTela.tsx:785 | passo === 'conta' | ContasAPagarFicha.tsx:331 |
| janela ou peça | JanelaDaBaixa: [onClose={() => setPasso(null)}] | ContasAPagarTela.tsx:786 | passo === 'pagar' | ContasAPagarFicha.tsx:332 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'visao', padrao: 'titulos', validar: … | ContasAPagarTela.tsx:804 | sempre | ContasAPagarTela.tsx:76 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'mostrar', padrao: 'abertos', validar… | ContasAPagarTela.tsx:806 | sempre | ContasAPagarTela.tsx:78 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'empresa', padrao: TODAS_AS_EMPRESAS,… | ContasAPagarTela.tsx:807 | sempre | ContasAPagarTela.tsx:79 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'origem', padrao: 'todas', validar: v… | ContasAPagarTela.tsx:808 | sempre | ContasAPagarTela.tsx:80 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'titulo', padrao: 'nenhum', validar: … | ContasAPagarTela.tsx:810 | sempre | ContasAPagarTela.tsx:82 |
| botão ou clique | button: [onClick={() => (filtroDele ? setMostrar(ligado ? 'abertos' : filtro…] | ContasAPagarTela.tsx:883 | sempre | ContasAPagarTela.tsx:166 |
| pergunta | `Aprovar o pagamento de ${marcadosValidos.length} título(s), ${formatarReais(somaMarcados.centavos)}? O banco… | ContasAPagarTela.tsx:897 | sempre | ContasAPagarTela.tsx:180 |
| pergunta | 'Conferir os títulos com todas as notas de entrada, os conhecimentos de frete guardados e as verbas de viagem… | ContasAPagarTela.tsx:913 | sempre | ContasAPagarTela.tsx:196 |
| impressão ou planilha | baixarPlanilha | ContasAPagarTela.tsx:925 | sempre | ContasAPagarTela.tsx:208 |
| aba ou filtro | Chips {[ { id: 'titulos', rotulo: 'Títulos a pagar' }, { id: 'previsao', rotulo: 'Previsão dos pedidos', cont… | ContasAPagarTela.tsx:940 | sempre | ContasAPagarTela.tsx:299 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | ContasAPagarTela.tsx:945 | disabled={carregando} | ContasAPagarTela.tsx:305 |
| botão ou clique | Botao: Conferindo… Conferir com as notas [onClick={conferir}] | ContasAPagarTela.tsx:948 | visao === 'titulos' E disabled={conferindo \|\| carregando} | ContasAPagarTela.tsx:307 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | ContasAPagarTela.tsx:949 | visao === 'titulos' E disabled={carregando \|\| !filtrados.length} | ContasAPagarTela.tsx:308 |
| botão ou clique | Botao: Contas fixas [onClick={() => { setAviso(null); setVendoFixas(true); }}] | ContasAPagarTela.tsx:950 | visao === 'titulos' E disabled={semLeitura} | ContasAPagarTela.tsx:309 |
| botão ou clique | Botao: Centros por fornecedor [onClick={() => { setAviso(null); setVendoCentros(true); }}] | ContasAPagarTela.tsx:951 | visao === 'titulos' E disabled={semLeitura} | ContasAPagarTela.tsx:310 |
| botão ou clique | Botao: Carregar do Focco [onClick={() => { setAviso(null); setCarregandoFocco(true); }}] | ContasAPagarTela.tsx:952 | visao === 'titulos' E disabled={semLeitura} | ContasAPagarTela.tsx:311 |
| botão ou clique | Botao: Lançar conta a pagar [onClick={() => { setAviso(null); setLancando(true); }}] | ContasAPagarTela.tsx:953 | visao === 'titulos' E disabled={semLeitura} | ContasAPagarTela.tsx:312 |
| aviso ou selo | <Faixa tom={aviso.tom}> | ContasAPagarTela.tsx:959 | visao === 'previsao' E aviso && aviso.texto | ContasAPagarTela.tsx:317 |
| aviso ou selo | <Faixa tom={aviso.tom}> | ContasAPagarTela.tsx:965 | NÃO (visao === 'previsao') E visao === 'servicos' E aviso && aviso.texto | ContasAPagarTela.tsx:317 |
| aviso ou selo | nota(s) de serviço esperando você: são de prestador já pago por outro caminho. | ContasAPagarTela.tsx:970 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E temFila && esperando > 0 | ContasAPagarTela.tsx:354 |
| botão ou clique | Botao: Ver [onClick={() => { setAviso(null); setVisao('servicos'); }}] | ContasAPagarTela.tsx:970 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E temFila && esperando > 0 | ContasAPagarTela.tsx:354 |
| aviso ou selo | Não foi possível ler as contas a pagar ( ). | ContasAPagarTela.tsx:975 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E lida?.erro | ContasAPagarTela.tsx:351 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ContasAPagarTela.tsx:975 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E lida?.erro | ContasAPagarTela.tsx:351 |
| aviso ou selo | <Faixa tom={aviso.tom}> | ContasAPagarTela.tsx:976 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E aviso && aviso.texto | ContasAPagarTela.tsx:317 |
| aviso ou selo | Não foi possível conferir os meses fechados: a marca de mês fechado não aparece (a trava continua valendo ao … | ContasAPagarTela.tsx:977 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E fechamentos.erro | ContasAPagarTela.tsx:353 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ContasAPagarTela.tsx:977 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E fechamentos.erro | ContasAPagarTela.tsx:353 |
| campo | input "Fornecedor, CNPJ, nota, título, pedido…" | ContasAPagarTela.tsx:994 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:330 |
| campo | select "Mostrar" | ContasAPagarTela.tsx:995 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:331 |
| campo | select "Quem deve" | ContasAPagarTela.tsx:1002 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:338 |
| campo | select "Origem" | ContasAPagarTela.tsx:1005 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:341 |
| botão ou clique | Botao: Mais filtros [onClick={() => setMaisFiltros(v => !v)}] | ContasAPagarTela.tsx:1008 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:344 |
| campo | input "Vencimento a partir de" | ContasAPagarTela.tsx:1010 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E periodoAberto | ContasAPagarTela.tsx:346 |
| campo | input "Vencimento até" | ContasAPagarTela.tsx:1011 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E periodoAberto | ContasAPagarTela.tsx:347 |
| botão ou clique | Botao: Ver ou mudar a alçada… Ver a alçada… [onClick={() => setVendoAlcada(true)}] | ContasAPagarTela.tsx:1026 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E !semLeitura | ContasAPagarTela.tsx:254 |
| botão ou clique | Botao: Aprovando… `Aprovar ${marcadosValidos.length} título(s)` [onClick={aprovarMarcados}] | ContasAPagarTela.tsx:1033 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E temCaixas && somaDaSelecao.qtd > 0 E marcadosValidos.length > 0 E disabled={aprovando} | ContasAPagarTela.tsx:261 |
| botão ou clique | Botao: `Dar baixa em ${paraBaixar.length} título(s)` [onClick={() => { if (paraBaixar.length > MAXIMO_POR_BAI… | ContasAPagarTela.tsx:1034 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E temCaixas && somaDaSelecao.qtd > 0 E paraBaixar.length > 0 E disabled={aprovando} | ContasAPagarTela.tsx:262 |
| botão ou clique | Botao: `Registrar ${paraRegistrar.length} como já pago(s)` [onClick={() => { setAviso(null); setRegistrando(p… | ContasAPagarTela.tsx:1038 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E temCaixas && somaDaSelecao.qtd > 0 E paraRegistrar.length > 0 E disabled={aprovando} | ContasAPagarTela.tsx:266 |
| botão ou clique | Botao: Desmarcar [onClick={() => setMarcados([])}] | ContasAPagarTela.tsx:1039 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E temCaixas && somaDaSelecao.qtd > 0 E disabled={aprovando} | ContasAPagarTela.tsx:267 |
| aviso ou selo | Mostrando os primeiros de . Use a busca ou o período; a planilha leva todos. | ContasAPagarTela.tsx:1042 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E filtrados.length > LIMITE_NA_TELA | ContasAPagarTela.tsx:270 |
| coluna | (sem texto) | ContasAPagarTela.tsx:1047 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E temCaixas | ContasAPagarTela.tsx:273 |
| campo | input "Marcar todos desta lista" | ContasAPagarTela.tsx:1047 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E temCaixas E disabled={!marcaveisNaTela.length} | ContasAPagarTela.tsx:273 |
| coluna | Título | ContasAPagarTela.tsx:1048 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:382 |
| coluna | Fornecedor | ContasAPagarTela.tsx:1048 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:382 |
| coluna | Documento | ContasAPagarTela.tsx:1048 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:382 |
| coluna | Empresa | ContasAPagarTela.tsx:1048 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:382 |
| coluna | Vencimento | ContasAPagarTela.tsx:1048 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:382 |
| coluna | Situação | ContasAPagarTela.tsx:1048 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:382 |
| coluna | Valor | ContasAPagarTela.tsx:1048 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:382 |
| coluna | Ações | ContasAPagarTela.tsx:1048 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:382 |
| campo | input {aprova ? `Marcar ${t.numero} para aprovar` : podePagar(t) ? `Marcar ${t.numero} para dar baixa` : `Mar… | ContasAPagarTela.tsx:1055 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E temCaixas E marcavel(t) | ContasAPagarTela.tsx:272 |
| aviso ou selo | conta_fixa Conta fixa Sem nota | ContasAPagarTela.tsx:1058 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E ehContaAvulsa(t) | ContasAPagarTela.tsx:391 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | ContasAPagarTela.tsx:1058 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E SELO_DA_ORIGEM[familiaDaOrigem(t.origem)] | ContasAPagarTela.tsx:391 |
| aviso ou selo | <SeloDoTitulo t={t} hoje={hoje} /> | ContasAPagarTela.tsx:1061 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:394 |
| aviso ou selo | <SeloDaEtapa t={t} /> | ContasAPagarTela.tsx:1061 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:394 |
| aviso ou selo | <Selo familia="erro" ponto={false}> | ContasAPagarTela.tsx:1062 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') E t.situacao !== 'cancelado' && noMesFechado(mesDoTituloAPagar(t), t.criado_em, fechamentos.lista)?.chegouDepois | ContasAPagarTela.tsx:274 |
| botão ou clique | Botao: aberto Confirmar… Abrir… [onClick={() => { setAviso(null); setAberto(t.id); }}] | ContasAPagarTela.tsx:1064 | NÃO (visao === 'previsao') E NÃO (visao === 'servicos') | ContasAPagarTela.tsx:397 |
| botão ou clique | JanelaDoTitulo: [onClose={fecharTitulo} onAbrir={id => setAberto(id)}] | ContasAPagarTela.tsx:1075 | abertoTitulo | ContasAPagarTela.tsx:276 |
| janela ou peça | JanelaDaConta: [onClose={() => setLancando(false)}] | ContasAPagarTela.tsx:1084 | lancando | ContasAPagarTela.tsx:411 |
| janela ou peça | JanelaDaCargaDoFocco: [onClose={() => setCarregandoFocco(false)}] | ContasAPagarTela.tsx:1086 | carregandoFocco | ContasAPagarTela.tsx:413 |
| janela ou peça | JanelaDosCentrosPorFornecedor: [onClose={() => { setVendoCentros(false); void carregar(); }}] | ContasAPagarTela.tsx:1087 | vendoCentros | ContasAPagarTela.tsx:414 |
| janela ou peça | JanelaDasContasFixas: [onClose={() => { setVendoFixas(false); void carregar(); }}] | ContasAPagarTela.tsx:1088 | vendoFixas | ContasAPagarTela.tsx:415 |
| janela ou peça | JanelaDosJaPagos: [onClose={() => setRegistrando(null)}] | ContasAPagarTela.tsx:1089 | registrando | ContasAPagarTela.tsx:416 |
| janela ou peça | JanelaDaBaixaEmLote: [onClose={() => setBaixando(null)}] | ContasAPagarTela.tsx:1092 | baixando | ContasAPagarTela.tsx:419 |
| janela ou peça | JanelaDaAlcada: [onClose={() => setVendoAlcada(false)}] | ContasAPagarTela.tsx:1095 | vendoAlcada | ContasAPagarTela.tsx:422 |

## src/ContasAPagarAvulsoTela.tsx (73)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Imobiliária, prefeitura, banco…" | ContasAPagarAvulsoTela.tsx:50 | sempre | ContasAPagarAvulsoTela.tsx:52 |
| pergunta | e.target.value | ContasAPagarAvulsoTela.tsx:50 | sempre | ContasAPagarAvulsoTela.tsx:52 |
| campo | input {`${prefixo}-doc`} | ContasAPagarAvulsoTela.tsx:53 | sempre | ContasAPagarAvulsoTela.tsx:55 |
| campo | select {`Centro de custo ${i + 1}`} | ContasAPagarAvulsoTela.tsx:69 | sempre | ContasAPagarAvulsoTela.tsx:71 |
| campo | input {`Percentual ${i + 1}`} | ContasAPagarAvulsoTela.tsx:90 | NÃO (!dividir) | ContasAPagarAvulsoTela.tsx:92 |
| botão ou clique | Botao: {`Tirar a parte ${i + 1}`} [onClick={() => onPartes(partes.filter((_, j) => j !== i))}] | ContasAPagarAvulsoTela.tsx:93 | NÃO (!dividir) E partes.length > 2 | ContasAPagarAvulsoTela.tsx:95 |
| botão ou clique | Botao: Dividir entre centros [onClick={() => { onDividir(true); onPartes([{ centro_custo_id: part…] | ContasAPagarAvulsoTela.tsx:100 | !dividir | ContasAPagarAvulsoTela.tsx:102 |
| botão ou clique | Botao: Mais um centro [onClick={() => { const n = partes.length + 1; const pcts = percentu…] | ContasAPagarAvulsoTela.tsx:102 | NÃO (!dividir) E partes.length < 10 | ContasAPagarAvulsoTela.tsx:104 |
| botão ou clique | Botao: Dividir igual [onClick={() => { const pcts = percentuaisIguais(partes.length); onP…] | ContasAPagarAvulsoTela.tsx:103 | NÃO (!dividir) | ContasAPagarAvulsoTela.tsx:105 |
| botão ou clique | Botao: Um centro só [onClick={() => { onDividir(false); onPartes([{ centro_custo_id: par…] | ContasAPagarAvulsoTela.tsx:104 | NÃO (!dividir) | ContasAPagarAvulsoTela.tsx:106 |
| campo | VinculoPicker {valor} | ContasAPagarAvulsoTela.tsx:116 | sempre | ContasAPagarAvulsoTela.tsx:118 |
| janela ou peça | Janela: Conta a pagar sem nota de entrada : aluguel, imposto, tarifa, contador. O que vem com nota nasce sozi… | ContasAPagarAvulsoTela.tsx:175 | sempre | ContasAPagarAvulsoTela.tsx:177 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAPagarAvulsoTela.tsx:176 | sempre | ContasAPagarAvulsoTela.tsx:178 |
| botão ou clique | Botao: Gravando… `Lançar ${parcelas.length} parcelas` Lançar a conta Confirmar o valor Gravar [onClick={grava… | ContasAPagarAvulsoTela.tsx:176 | disabled={ocupado \|\| !apoio} | ContasAPagarAvulsoTela.tsx:178 |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}> | ContasAPagarAvulsoTela.tsx:183 | apoio?.erro | ContasAPagarAvulsoTela.tsx:185 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ContasAPagarAvulsoTela.tsx:183 | apoio?.erro | ContasAPagarAvulsoTela.tsx:185 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | ContasAPagarAvulsoTela.tsx:184 | erro | ContasAPagarAvulsoTela.tsx:186 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | ContasAPagarAvulsoTela.tsx:184 | erro E reler | ContasAPagarAvulsoTela.tsx:186 |
| campo | input "Aluguel de dezembro, DAS, tarifa…" | ContasAPagarAvulsoTela.tsx:189 | sempre | ContasAPagarAvulsoTela.tsx:191 |
| campo | select "cav-cat" | ContasAPagarAvulsoTela.tsx:191 | sempre | ContasAPagarAvulsoTela.tsx:193 |
| campo | CampoMoeda "cav-valor" | ContasAPagarAvulsoTela.tsx:196 | sempre | ContasAPagarAvulsoTela.tsx:198 |
| campo | input "cav-venc" | ContasAPagarAvulsoTela.tsx:198 | sempre | ContasAPagarAvulsoTela.tsx:200 |
| campo | input "cav-comp" | ContasAPagarAvulsoTela.tsx:201 | sempre | ContasAPagarAvulsoTela.tsx:203 |
| campo | input "cav-parc" | ContasAPagarAvulsoTela.tsx:204 | !original | ContasAPagarAvulsoTela.tsx:206 |
| campo | CampoDoReferente | ContasAPagarAvulsoTela.tsx:214 | sempre | ContasAPagarAvulsoTela.tsx:216 |
| link | anexo | ContasAPagarAvulsoTela.tsx:217 | gravada?.anexo && manterAnexo && !arquivo | ContasAPagarAvulsoTela.tsx:219 |
| botão ou clique | Botao: Trocar [onClick={() => setManterAnexo(false)}] | ContasAPagarAvulsoTela.tsx:217 | gravada?.anexo && manterAnexo && !arquivo | ContasAPagarAvulsoTela.tsx:219 |
| campo | input "cav-anexo" | ContasAPagarAvulsoTela.tsx:218 | NÃO (gravada?.anexo && manterAnexo && !arquivo) | ContasAPagarAvulsoTela.tsx:220 |
| campo | input "cav-motivo" | ContasAPagarAvulsoTela.tsx:223 | pedeMotivo | ContasAPagarAvulsoTela.tsx:225 |
| botão ou clique | button: [onClick={() => abrirVinculo({ tipo: t.referente_tipo as string, id:…] | ContasAPagarAvulsoTela.tsx:238 | t.referente_tipo && t.referente_id | ContasAPagarAvulsoTela.tsx:240 |
| link | anexo | ContasAPagarAvulsoTela.tsx:239 | t.anexo | ContasAPagarAvulsoTela.tsx:241 |
| aviso ou selo | Valor a confirmar | ContasAPagarAvulsoTela.tsx:241 | t.valor_a_confirmar | ContasAPagarAvulsoTela.tsx:243 |
| pergunta | `Desativar a conta fixa ${c.numero} (${c.descricao})? Os títulos já gerados continuam; nenhum novo nasce. Dig… | ContasAPagarAvulsoTela.tsx:266 | se c.ativo | ContasAPagarAvulsoTela.tsx:268 |
| pergunta | `Reativar a conta fixa ${c.numero} (${c.descricao})? Se o mês atual couber, o título dele nasce agora.` | ContasAPagarAvulsoTela.tsx:270 | sempre | ContasAPagarAvulsoTela.tsx:272 |
| janela ou peça | Janela: Aluguel, internet, contador: o que se paga todo mês. O título do mês nasce sozinho (no dia 1, de manh… | ContasAPagarAvulsoTela.tsx:284 | sempre | ContasAPagarAvulsoTela.tsx:286 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasAPagarAvulsoTela.tsx:284 | sempre | ContasAPagarAvulsoTela.tsx:286 |
| aviso ou selo | <Faixa tom="ok"> | ContasAPagarAvulsoTela.tsx:286 | aviso | ContasAPagarAvulsoTela.tsx:288 |
| aviso ou selo | <Faixa tom="erro"> | ContasAPagarAvulsoTela.tsx:287 | erro | ContasAPagarAvulsoTela.tsx:289 |
| aviso ou selo | Não foi possível ler as contas fixas ( ). | ContasAPagarAvulsoTela.tsx:288 | lidas?.erro | ContasAPagarAvulsoTela.tsx:290 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ContasAPagarAvulsoTela.tsx:288 | lidas?.erro | ContasAPagarAvulsoTela.tsx:290 |
| aba ou filtro | Chips {FILTROS_DAS_CONTAS.map(x => ({ id: x.id, rotulo: `${x.rotulo} (${contas.filter(c => passaNoFiltroDaCon… | ContasAPagarAvulsoTela.tsx:290 | sempre | ContasAPagarAvulsoTela.tsx:292 |
| botão ou clique | Botao: Nova conta fixa [onClick={() => { setAviso(''); setErro(''); setEditando('nova'); }}] | ContasAPagarAvulsoTela.tsx:291 | disabled={!lidas \|\| !!lidas.erro} | ContasAPagarAvulsoTela.tsx:293 |
| coluna | Conta | ContasAPagarAvulsoTela.tsx:298 | sempre | ContasAPagarAvulsoTela.tsx:300 |
| coluna | A quem | ContasAPagarAvulsoTela.tsx:298 | sempre | ContasAPagarAvulsoTela.tsx:300 |
| coluna | Vence | ContasAPagarAvulsoTela.tsx:298 | sempre | ContasAPagarAvulsoTela.tsx:300 |
| coluna | Valor | ContasAPagarAvulsoTela.tsx:298 | sempre | ContasAPagarAvulsoTela.tsx:300 |
| coluna | Centro de custo | ContasAPagarAvulsoTela.tsx:298 | sempre | ContasAPagarAvulsoTela.tsx:300 |
| coluna | Ações | ContasAPagarAvulsoTela.tsx:298 | sempre | ContasAPagarAvulsoTela.tsx:300 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | ContasAPagarAvulsoTela.tsx:302 | sempre | ContasAPagarAvulsoTela.tsx:304 |
| aviso ou selo | Assinatura | ContasAPagarAvulsoTela.tsx:302 | c.assinatura | ContasAPagarAvulsoTela.tsx:304 |
| aviso ou selo | <Selo familia={vigenciaDaConta(c, hoje) === 'vigente' ? 'ok' : 'neutro'} ponto={false}> | ContasAPagarAvulsoTela.tsx:302 | c.assinatura | ContasAPagarAvulsoTela.tsx:304 |
| aviso ou selo | Desativada | ContasAPagarAvulsoTela.tsx:302 | !c.ativo | ContasAPagarAvulsoTela.tsx:304 |
| aviso ou selo | A linha de -01 não nasceu | ContasAPagarAvulsoTela.tsx:307 | linhaDoMesFaltando(c, hoje) | ContasAPagarAvulsoTela.tsx:309 |
| botão ou clique | Botao: Editar [onClick={() => { setAviso(''); setErro(''); setEditando(c); }}] | ContasAPagarAvulsoTela.tsx:311 | disabled={ocupado} | ContasAPagarAvulsoTela.tsx:313 |
| botão ou clique | Botao: Desativar… Reativar [onClick={() => alternar(c)}] | ContasAPagarAvulsoTela.tsx:312 | disabled={ocupado} | ContasAPagarAvulsoTela.tsx:314 |
| janela ou peça | Janela: A mudança vale para os próximos meses; o título que já nasceu se corrige nele, nas Contas a pagar. Nã… | ContasAPagarAvulsoTela.tsx:352 | sempre | ContasAPagarAvulsoTela.tsx:354 |
| botão ou clique | Botao: Voltar à lista [onClick={onVoltar}] | ContasAPagarAvulsoTela.tsx:353 | sempre | ContasAPagarAvulsoTela.tsx:355 |
| botão ou clique | Botao: Gravando… Gravar Criar a conta fixa [onClick={gravar}] | ContasAPagarAvulsoTela.tsx:353 | disabled={ocupado \|\| !apoio} | ContasAPagarAvulsoTela.tsx:355 |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}> | ContasAPagarAvulsoTela.tsx:355 | apoio?.erro | ContasAPagarAvulsoTela.tsx:185 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ContasAPagarAvulsoTela.tsx:355 | apoio?.erro | ContasAPagarAvulsoTela.tsx:185 |
| aviso ou selo | <Faixa tom="erro"> | ContasAPagarAvulsoTela.tsx:356 | erro | ContasAPagarAvulsoTela.tsx:289 |
| aviso ou selo | Não foi possível ler os cartões: | ContasAPagarAvulsoTela.tsx:357 | erroCartoes | ContasAPagarAvulsoTela.tsx:359 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ContasAPagarAvulsoTela.tsx:357 | erroCartoes | ContasAPagarAvulsoTela.tsx:359 |
| campo | input "Aluguel do galpão, internet, contador…" | ContasAPagarAvulsoTela.tsx:361 | sempre | ContasAPagarAvulsoTela.tsx:363 |
| campo | select "cfx-cat" | ContasAPagarAvulsoTela.tsx:364 | sempre | ContasAPagarAvulsoTela.tsx:366 |
| campo | CampoMoeda "cfx-valor" | ContasAPagarAvulsoTela.tsx:369 | sempre | ContasAPagarAvulsoTela.tsx:371 |
| campo | input "1 a 31" | ContasAPagarAvulsoTela.tsx:371 | sempre | ContasAPagarAvulsoTela.tsx:373 |
| campo | input "cfx-ini" | ContasAPagarAvulsoTela.tsx:373 | sempre | ContasAPagarAvulsoTela.tsx:375 |
| campo | input "cfx-fim" | ContasAPagarAvulsoTela.tsx:375 | sempre | ContasAPagarAvulsoTela.tsx:377 |
| campo | input | ContasAPagarAvulsoTela.tsx:377 | sempre | ContasAPagarAvulsoTela.tsx:379 |
| campo | input | ContasAPagarAvulsoTela.tsx:379 | sempre | ContasAPagarAvulsoTela.tsx:381 |
| campo | select "cfx-cartao" | ContasAPagarAvulsoTela.tsx:383 | f.assinatura E disabled={ocupado} | ContasAPagarAvulsoTela.tsx:385 |
| campo | CampoDoReferente | ContasAPagarAvulsoTela.tsx:390 | sempre | ContasAPagarAvulsoTela.tsx:392 |

## src/ContasAPagarComprovantes.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler os arquivos do pagamento de terceiro ( ). Sem eles, anexe o comprovante à mão. | ContasAPagarComprovantes.tsx:33 | arquivos.erro | ContasAPagarComprovantes.tsx:33 |
| botão ou clique | Botao: Tentar de novo [onClick={arquivos.reler}] | ContasAPagarComprovantes.tsx:33 | arquivos.erro | ContasAPagarComprovantes.tsx:33 |
| aviso ou selo | <FaixaDosArquivosNaoLidos arquivos={arquivos} /> | ContasAPagarComprovantes.tsx:43 | sempre | ContasAPagarComprovantes.tsx:43 |
| aviso ou selo | Arquivo | ContasAPagarComprovantes.tsx:51 | NÃO (arquivos.lendo) E NÃO (arquivos.erro) E NÃO (!lista.length) | ContasAPagarComprovantes.tsx:51 |
| link | {`Abrir ${a.nome}`} | ContasAPagarComprovantes.tsx:52 | NÃO (arquivos.lendo) E NÃO (arquivos.erro) E NÃO (!lista.length) | ContasAPagarComprovantes.tsx:52 |
| campo | select {id} | ContasAPagarComprovantes.tsx:68 | sempre | ContasAPagarComprovantes.tsx:68 |
| link | Conferir o arquivo | ContasAPagarComprovantes.tsx:72 | escolhido | ContasAPagarComprovantes.tsx:72 |

## src/PrevisaoDePagamentoTela.tsx (24)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'prever', padrao: 'todas', validar: v… | PrevisaoDePagamentoTela.tsx:35 | sempre | PrevisaoDePagamentoTela.tsx:44 |
| pergunta | voltar ? `Voltar a prever o pagamento de ${nomeDaPrevisao(p)}? Diga o motivo (${MOTIVO_MINIMO_DA_DISPENSA} le… | PrevisaoDePagamentoTela.tsx:54 | sempre | PrevisaoDePagamentoTela.tsx:64 |
| impressão ou planilha | baixarPlanilha | PrevisaoDePagamentoTela.tsx:77 | sempre | PrevisaoDePagamentoTela.tsx:87 |
| aviso ou selo | Não foi possível ler a previsão dos pedidos ( ). | PrevisaoDePagamentoTela.tsx:88 | lida?.erro | PrevisaoDePagamentoTela.tsx:177 |
| botão ou clique | Botao: Tentar de novo [onClick={onReler}] | PrevisaoDePagamentoTela.tsx:88 | lida?.erro | PrevisaoDePagamentoTela.tsx:177 |
| aviso ou selo | Não foi possível conferir o que foi pago no cartão ( ): a previsão pode repetir o que já está na fatura. | PrevisaoDePagamentoTela.tsx:90 | lida?.avisoDoCartao | PrevisaoDePagamentoTela.tsx:179 |
| aviso ou selo | <Faixa tom="erro" acao={erro.reler ? <Botao pequeno onClick={() => { setErro(null); onReler(); }}>Ler de novo… | PrevisaoDePagamentoTela.tsx:91 | erro | PrevisaoDePagamentoTela.tsx:180 |
| botão ou clique | Botao: Ler de novo [onClick={() => { setErro(null); onReler(); }}] | PrevisaoDePagamentoTela.tsx:91 | erro E erro.reler | PrevisaoDePagamentoTela.tsx:180 |
| campo | input "Pedido, OC, fornecedor, CNPJ, centro de custo…" | PrevisaoDePagamentoTela.tsx:110 | sempre | PrevisaoDePagamentoTela.tsx:168 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | PrevisaoDePagamentoTela.tsx:111 | disabled={carregando \|\| !filtradas.length} | PrevisaoDePagamentoTela.tsx:167 |
| aba ou filtro | Chips {MOSTRAR_PREVISAO.map(m => ({ id: m, rotulo: ROTULO_DO_MOSTRAR[m], contagem: semLeitura ? null : m === … | PrevisaoDePagamentoTela.tsx:114 | sempre | PrevisaoDePagamentoTela.tsx:169 |
| aba ou filtro | Chips {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} | PrevisaoDePagamentoTela.tsx:118 | sempre | PrevisaoDePagamentoTela.tsx:173 |
| aviso ou selo | Mostrando as primeiras de . Use a busca; a planilha leva todas. | PrevisaoDePagamentoTela.tsx:120 | filtradas.length > LIMITE_NA_TELA | PrevisaoDePagamentoTela.tsx:105 |
| coluna | Pedido | PrevisaoDePagamentoTela.tsx:124 | sempre | PrevisaoDePagamentoTela.tsx:199 |
| coluna | Fornecedor | PrevisaoDePagamentoTela.tsx:124 | sempre | PrevisaoDePagamentoTela.tsx:199 |
| coluna | Recebimento | PrevisaoDePagamentoTela.tsx:124 | sempre | PrevisaoDePagamentoTela.tsx:199 |
| coluna | Condição e parcelas | PrevisaoDePagamentoTela.tsx:124 | sempre | PrevisaoDePagamentoTela.tsx:199 |
| coluna | Valor | PrevisaoDePagamentoTela.tsx:124 | sempre | PrevisaoDePagamentoTela.tsx:199 |
| coluna | Ações | PrevisaoDePagamentoTela.tsx:124 | sempre | PrevisaoDePagamentoTela.tsx:199 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | PrevisaoDePagamentoTela.tsx:132 | p.empresa | PrevisaoDePagamentoTela.tsx:207 |
| aviso ou selo | <Selo key={s.texto} familia={s.familia} ponto={false}> | PrevisaoDePagamentoTela.tsx:141 | selos.length > 0 | PrevisaoDePagamentoTela.tsx:214 |
| botão ou clique | Botao: Ligar a nota… [onClick={() => { setErro(null); setLigando(p); }}] | PrevisaoDePagamentoTela.tsx:146 | !p.dispensa E disabled={!!ocupado} | PrevisaoDePagamentoTela.tsx:108 |
| botão ou clique | Botao: Gravando… Voltar a prever… Dispensar… [onClick={() => dispensar(p)}] | PrevisaoDePagamentoTela.tsx:147 | disabled={!!ocupado} | PrevisaoDePagamentoTela.tsx:109 |
| janela ou peça | LigarNotaDoPedido: {nomeDaPrevisao(ligando)} [onClose={() => { setLigando(null); onReler(); }}] | PrevisaoDePagamentoTela.tsx:158 | ligando | PrevisaoDePagamentoTela.tsx:231 |

## src/NotasDeServicoTela.tsx (25)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'fila', padrao: 'esperando', validar:… | NotasDeServicoTela.tsx:28 | sempre | NotasDeServicoTela.tsx:33 |
| pergunta | `${aviso} Ligar ${nomeDaNotaDeServico(n)} à conta ${conta.numero} assim mesmo?` | NotasDeServicoTela.tsx:55 | aviso | NotasDeServicoTela.tsx:61 |
| pergunta | `Criar um título de ${reais(n.valor_liquido)} para ${nomeDaNotaDeServico(n)}? Faça só se for outra cobrança: … | NotasDeServicoTela.tsx:61 | sempre | NotasDeServicoTela.tsx:67 |
| pergunta | `Por que ${nomeDaNotaDeServico(n)} não vira conta a pagar? (ex.: paga no cartão, paga em dinheiro na hora.) F… | NotasDeServicoTela.tsx:67 | sempre | NotasDeServicoTela.tsx:73 |
| pergunta | n.situacao === 'ligada' ? `Desligar ${nomeDaNotaDeServico(n)} da conta ${n.conta?.numero \|\| ''}? Ela volta … | NotasDeServicoTela.tsx:76 | sempre | NotasDeServicoTela.tsx:82 |
| aviso ou selo | Não foi possível ler as notas de serviço ( ). | NotasDeServicoTela.tsx:83 | lida?.erro | NotasDeServicoTela.tsx:158 |
| botão ou clique | Botao: Tentar de novo [onClick={onReler}] | NotasDeServicoTela.tsx:83 | lida?.erro | NotasDeServicoTela.tsx:158 |
| aviso ou selo | <Faixa tom="erro" acao={erro.reler ? <Botao pequeno onClick={() => { setErro(null); onReler(); }}>Ler de novo… | NotasDeServicoTela.tsx:84 | erro | NotasDeServicoTela.tsx:159 |
| botão ou clique | Botao: Ler de novo [onClick={() => { setErro(null); onReler(); }}] | NotasDeServicoTela.tsx:84 | erro E erro.reler | NotasDeServicoTela.tsx:159 |
| campo | input "Prestador, CNPJ, número da nota, título…" | NotasDeServicoTela.tsx:93 | sempre | NotasDeServicoTela.tsx:152 |
| aba ou filtro | Chips {MOSTRAR_NA_FILA.map(m => ({ id: m, rotulo: ROTULO_DO_MOSTRAR_NA_FILA[m], contagem: semLeitura \|\| m !… | NotasDeServicoTela.tsx:96 | sempre | NotasDeServicoTela.tsx:153 |
| aba ou filtro | Chips {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} | NotasDeServicoTela.tsx:97 | sempre | NotasDeServicoTela.tsx:154 |
| aviso ou selo | Mostrando as primeiras de . Use a busca. | NotasDeServicoTela.tsx:99 | filtradas.length > LIMITE_NA_TELA | NotasDeServicoTela.tsx:90 |
| coluna | Nota | NotasDeServicoTela.tsx:103 | sempre | NotasDeServicoTela.tsx:175 |
| coluna | Prestador e situação | NotasDeServicoTela.tsx:103 | sempre | NotasDeServicoTela.tsx:175 |
| coluna | Líquido | NotasDeServicoTela.tsx:103 | sempre | NotasDeServicoTela.tsx:175 |
| coluna | Ações | NotasDeServicoTela.tsx:103 | sempre | NotasDeServicoTela.tsx:175 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | NotasDeServicoTela.tsx:112 | sempre | NotasDeServicoTela.tsx:179 |
| aviso ou selo | Nota cancelada | NotasDeServicoTela.tsx:115 | n.cancelada | NotasDeServicoTela.tsx:96 |
| botão ou clique | button: [onClick={() => onAbrirTitulo(n.conta!.id)}] | NotasDeServicoTela.tsx:118 | n.situacao === 'ligada' E n.conta | NotasDeServicoTela.tsx:99 |
| campo | select {`Conta para ${nomeDaNotaDeServico(n)}`} | NotasDeServicoTela.tsx:125 | a.ligar E disabled={parada} | NotasDeServicoTela.tsx:110 |
| botão ou clique | Botao: Gravando… Ligar [onClick={() => ligar(n)}] | NotasDeServicoTela.tsx:129 | a.ligar E disabled={parada \|\| !contaDe(n)} | NotasDeServicoTela.tsx:114 |
| botão ou clique | Botao: É outra: criar título [onClick={() => criar(n)}] | NotasDeServicoTela.tsx:131 | a.criar E disabled={parada} | NotasDeServicoTela.tsx:116 |
| botão ou clique | Botao: Não vira conta… [onClick={() => dispensar(n)}] | NotasDeServicoTela.tsx:132 | a.dispensar E disabled={parada} | NotasDeServicoTela.tsx:117 |
| botão ou clique | Botao: Desfazer [onClick={() => desfazer(n)}] | NotasDeServicoTela.tsx:133 | a.desfazer E disabled={parada} | NotasDeServicoTela.tsx:118 |

## src/CentroDoFornecedorTela.tsx (16)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input | CentroDoFornecedorTela.tsx:42 | sempre | CentroDoFornecedorTela.tsx:45 |
| campo | select {`Centro de custo de ${f.nome}`} | CentroDoFornecedorTela.tsx:44 | disabled={m.passa} | CentroDoFornecedorTela.tsx:47 |
| aviso ou selo | sem_marca Sem marca compras Pelo Compras No centro | CentroDoFornecedorTela.tsx:50 | sempre | CentroDoFornecedorTela.tsx:53 |
| botão ou clique | Botao: Gravando… Gravar [onClick={gravar}] | CentroDoFornecedorTela.tsx:51 | disabled={ocupado \|\| !marcaMudou(f, m)} | CentroDoFornecedorTela.tsx:54 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Ler de novo</Botao> : undefined}> | CentroDoFornecedorTela.tsx:53 | erro | CentroDoFornecedorTela.tsx:56 |
| botão ou clique | Botao: Ler de novo [onClick={onReler}] | CentroDoFornecedorTela.tsx:53 | erro E reler | CentroDoFornecedorTela.tsx:56 |
| janela ou peça | Janela: Marque uma vez, por fornecedor, o centro de custo das notas dele. Se as compras dele passam pelo Comp… | CentroDoFornecedorTela.tsx:69 | sempre | CentroDoFornecedorTela.tsx:72 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CentroDoFornecedorTela.tsx:69 | sempre | CentroDoFornecedorTela.tsx:72 |
| aviso ou selo | Não foi possível ler os fornecedores ( ). | CentroDoFornecedorTela.tsx:74 | lida?.erro | CentroDoFornecedorTela.tsx:77 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | CentroDoFornecedorTela.tsx:74 | lida?.erro | CentroDoFornecedorTela.tsx:77 |
| aviso ou selo | <Faixa tom="ok"> | CentroDoFornecedorTela.tsx:75 | aviso | CentroDoFornecedorTela.tsx:78 |
| campo | input "Nome ou CNPJ" | CentroDoFornecedorTela.tsx:77 | sempre | CentroDoFornecedorTela.tsx:80 |
| campo | select "Mostrar fornecedores" | CentroDoFornecedorTela.tsx:78 | sempre | CentroDoFornecedorTela.tsx:81 |
| aviso ou selo | Não foi possível ler a marca deste fornecedor ( ). | CentroDoFornecedorTela.tsx:101 | lida?.erro | CentroDoFornecedorTela.tsx:104 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | CentroDoFornecedorTela.tsx:101 | lida?.erro | CentroDoFornecedorTela.tsx:104 |
| aviso ou selo | <Faixa tom="ok"> | CentroDoFornecedorTela.tsx:102 | aviso | CentroDoFornecedorTela.tsx:78 |

## src/CargaDoFoccoTela.tsx (22)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| coluna | Linha | CargaDoFoccoTela.tsx:60 | sempre | CargaDoFoccoTela.tsx:61 |
| coluna | pagar Fornecedor Cliente | CargaDoFoccoTela.tsx:60 | sempre | CargaDoFoccoTela.tsx:61 |
| coluna | Nota | CargaDoFoccoTela.tsx:60 | sempre | CargaDoFoccoTela.tsx:61 |
| coluna | Vencimento | CargaDoFoccoTela.tsx:60 | sempre | CargaDoFoccoTela.tsx:61 |
| coluna | Valor | CargaDoFoccoTela.tsx:60 | sempre | CargaDoFoccoTela.tsx:61 |
| coluna | Situação | CargaDoFoccoTela.tsx:60 | sempre | CargaDoFoccoTela.tsx:61 |
| aviso ou selo | <Selo familia={SELO[s].familia}> | CargaDoFoccoTela.tsx:73 | sempre | CargaDoFoccoTela.tsx:74 |
| aviso ou selo | Não foi possível ler as cargas anteriores ( ). | CargaDoFoccoTela.tsx:92 | erro | CargaDoFoccoTela.tsx:93 |
| botão ou clique | Botao: Desfazer [onClick={() => desfazer(c)}] | CargaDoFoccoTela.tsx:102 | !!cargas?.length E (c.desfeitas \|\| 0) < c.criadas E disabled={ocupado} | CargaDoFoccoTela.tsx:103 |
| pergunta | `Carregar ${conferido.criadas} conta(s) como ${nomeDoTipo} da ${rotuloDaEmpresa(empresa)}, somando ${reais(re… | CargaDoFoccoTela.tsx:174 | sempre | CargaDoFoccoTela.tsx:175 |
| pergunta | `Desfazer a carga ${c.numero}?\n\nAs contas dela que ninguém programou, pagou ou recebeu são canceladas (nada… | CargaDoFoccoTela.tsx:185 | sempre | CargaDoFoccoTela.tsx:186 |
| janela | "modal-overlay" | CargaDoFoccoTela.tsx:196 | sempre | CargaDoFoccoTela.tsx:197 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CargaDoFoccoTela.tsx:198 | sempre | CargaDoFoccoTela.tsx:197 |
| campo | input "cfoc-arquivo" | CargaDoFoccoTela.tsx:204 | disabled={ocupado} | CargaDoFoccoTela.tsx:207 |
| campo | textarea "Linhas copiadas do Excel" | CargaDoFoccoTela.tsx:209 | sempre | CargaDoFoccoTela.tsx:212 |
| botão ou clique | Botao: Ler o que colei [onClick={() => usar(celulasDoTexto(colado), 'colado')}] | CargaDoFoccoTela.tsx:210 | disabled={ocupado \|\| !colado.trim()} | CargaDoFoccoTela.tsx:213 |
| aviso ou selo | <Faixa tom={aviso.tom}> | CargaDoFoccoTela.tsx:213 | aviso | CargaDoFoccoTela.tsx:216 |
| campo | input {cabecalho + 1} | CargaDoFoccoTela.tsx:220 | celulas && lidas && resumo | CargaDoFoccoTela.tsx:223 |
| campo | select {mapa[c.id]} | CargaDoFoccoTela.tsx:225 | celulas && lidas && resumo | CargaDoFoccoTela.tsx:228 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CargaDoFoccoTela.tsx:247 | sempre | CargaDoFoccoTela.tsx:200 |
| botão ou clique | Botao: Conferindo… Conferir [onClick={() => { void conferir(); }}] | CargaDoFoccoTela.tsx:248 | celulas && !conferido E disabled={ocupado} | CargaDoFoccoTela.tsx:197 |
| botão ou clique | Botao: Carregando… `Carregar ${conferido.criadas} conta(s)` Nada novo para carregar [onClick={() => { void ca… | CargaDoFoccoTela.tsx:249 | conferido E disabled={ocupado \|\| !conferido.criadas} | CargaDoFoccoTela.tsx:199 |

## src/CartoesNoTitulo.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as linhas desta fatura: | CartoesNoTitulo.tsx:37 | erro | CartoesNoTitulo.tsx:37 |
| botão ou clique | Botao: Abrir os cartões [onClick={() => abrirComoLink(montarEnderecoDaAba('financeiro', ['ca…] | CartoesNoTitulo.tsx:44 | sempre | CartoesNoTitulo.tsx:44 |
| botão ou clique | Botao: Está no cartão [onClick={() => { setErro(''); setPasso('perguntar'); }}] | CartoesNoTitulo.tsx:82 | sempre | CartoesNoTitulo.tsx:82 |
| janela ou peça | JanelaDoCartao: título(s) aberto(s) desta nota, , saem das contas a pagar. Se a compra já aparece na fatura (… | CartoesNoTitulo.tsx:84 | passo === 'perguntar' | CartoesNoTitulo.tsx:84 |
| botão ou clique | Botao: Cancelar [onClick={() => setPasso('')}] | CartoesNoTitulo.tsx:85 | passo === 'perguntar' | CartoesNoTitulo.tsx:85 |
| botão ou clique | Botao: Já está na fatura [onClick={() => void tirar()}] | CartoesNoTitulo.tsx:85 | passo === 'perguntar' E disabled={ocupado} | CartoesNoTitulo.tsx:85 |
| botão ou clique | Botao: Lançar no cartão agora [onClick={() => void abrirLancamento()}] | CartoesNoTitulo.tsx:85 | passo === 'perguntar' E disabled={ocupado} | CartoesNoTitulo.tsx:85 |
| aviso ou selo | <Faixa tom="erro"> | CartoesNoTitulo.tsx:86 | passo === 'perguntar' E erro | CartoesNoTitulo.tsx:86 |
| aviso ou selo | título(s) desta nota estão programados e não saem: tire da programação antes. | CartoesNoTitulo.tsx:88 | passo === 'perguntar' E ficam > 0 | CartoesNoTitulo.tsx:88 |
| janela ou peça | GastoAvulso: [onClose={() => setPasso('perguntar')}] | CartoesNoTitulo.tsx:92 | passo === 'lancar' | CartoesNoTitulo.tsx:92 |

## src/JanelaDoReceber.tsx (5)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | JanelaDoReceber.tsx:12 | sempre | JanelaDoReceber.tsx:12 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | JanelaDoReceber.tsx:14 | sempre | JanelaDoReceber.tsx:14 |
| aviso ou selo | Não foi possível ler as contas bancárias ( ). | JanelaDoReceber.tsx:28 | contas.erro | JanelaDoReceber.tsx:28 |
| aviso ou selo | Nenhuma conta bancária ativa da cadastrada (Financeiro › Conciliação bancária › Contas bancárias). | JanelaDoReceber.tsx:29 | !contas.erro && !daEmpresa.length | JanelaDoReceber.tsx:29 |
| campo | select {id} | JanelaDoReceber.tsx:31 | disabled={!daEmpresa.length} | JanelaDoReceber.tsx:31 |

