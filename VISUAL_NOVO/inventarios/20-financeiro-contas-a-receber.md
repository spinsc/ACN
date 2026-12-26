# Inventário

Feito sobre `origin/main` b7db784b. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/ContasAReceberTela.tsx (161)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | ContasAReceberTela.tsx:60 | erro |  |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | ContasAReceberTela.tsx:60 | erro E reler |  |
| campo | input {id} | ContasAReceberTela.tsx:88 | sempre |  |
| janela ou peça | Janela: Anote o que entrou no banco. Se o cliente reteve imposto , informe em "Imposto retido": retido conta … | ContasAReceberTela.tsx:107 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:108 | sempre |  |
| botão ou clique | Botao: Enviando o arquivo… Gravando… Registrar [onClick={registrar}] | ContasAReceberTela.tsx:108 | disabled={g.ocupado \|\| c.enviando} |  |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:111 | sempre |  |
| campo | input "crc-dia" | ContasAReceberTela.tsx:113 | sempre |  |
| campo | CampoContaDoBanco "crc-conta" | ContasAReceberTela.tsx:114 | sempre |  |
| campo | CampoMoeda "crc-recebido" | ContasAReceberTela.tsx:115 | sempre |  |
| campo | CampoMoeda "crc-retido" | ContasAReceberTela.tsx:116 | sempre |  |
| campo | CampoMoeda "crc-desconto" | ContasAReceberTela.tsx:117 | sempre |  |
| campo | CampoMoeda "crc-juros" | ContasAReceberTela.tsx:118 | sempre |  |
| campo | input "crc-obs" | ContasAReceberTela.tsx:119 | sempre |  |
| campo | CampoComprovante "crc-comp" | ContasAReceberTela.tsx:120 | sempre |  |
| janela ou peça | Janela: Vencimento Motivo (obrigatório) Observação (opcional) [onClose={onClose}] | ContasAReceberTela.tsx:140 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:141 | sempre |  |
| botão ou clique | Botao: Gravando… Confirmar o vencimento Mudar o vencimento [onClick={gravar}] | ContasAReceberTela.tsx:141 | disabled={g.ocupado} |  |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:143 | sempre |  |
| campo | input "crc-venc" | ContasAReceberTela.tsx:145 | sempre |  |
| campo | input "crc-motivo" | ContasAReceberTela.tsx:146 | sempre |  |
| janela ou peça | Janela: A nota mistura venda com remessa ou retorno: o valor é só o dos itens de venda. Confira com a nota an… | ContasAReceberTela.tsx:164 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:165 | sempre |  |
| botão ou clique | Botao: Gravando… Gravar o valor [onClick={gravar}] | ContasAReceberTela.tsx:165 | disabled={g.ocupado} |  |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:168 | sempre |  |
| campo | CampoMoeda "crc-valor" | ContasAReceberTela.tsx:170 | sempre |  |
| campo | input "crc-vmotivo" | ContasAReceberTela.tsx:171 | sempre |  |
| janela ou peça | Janela: carteira antecipado Antecipada em Valor que caiu na conta Taxa (vazio = a diferença) O que aconteceu … | ContasAReceberTela.tsx:192 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:193 | sempre |  |
| botão ou clique | Botao: Gravando… Gravar [onClick={gravar}] | ContasAReceberTela.tsx:193 | disabled={g.ocupado} |  |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:195 | sempre |  |
| aba ou filtro | Chips {[{ id: 'carteira', rotulo: 'Em carteira' }, { id: 'cobranca', rotulo: 'Em cobrança no banco' }, { id: … | ContasAReceberTela.tsx:196 | sempre |  |
| campo | CampoContaDoBanco "crc-onde-conta" | ContasAReceberTela.tsx:198 | o.onde !== 'carteira' |  |
| campo | input "crc-ant-dia" | ContasAReceberTela.tsx:200 | o.onde === 'antecipado' |  |
| campo | CampoMoeda "crc-ant-liq" | ContasAReceberTela.tsx:201 | o.onde === 'antecipado' |  |
| campo | CampoMoeda "crc-ant-taxa" | ContasAReceberTela.tsx:202 | o.onde === 'antecipado' |  |
| campo | input "Ex.: o banco cobrou de volta" | ContasAReceberTela.tsx:204 | saindoDaAntecipacao |  |
| janela ou peça | Janela: aceite O dia em que o órgão deu o aceite da entrega. O dia em que o órgão liquidou a despesa (reconhe… | ContasAReceberTela.tsx:226 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:227 | sempre |  |
| botão ou clique | Botao: Gravando… `Gravar ${tipo === 'aceite' ? 'o aceite' : 'a liquidação'}` [onClick={gravar}] | ContasAReceberTela.tsx:227 | disabled={g.ocupado} |  |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:235 | sempre |  |
| campo | input "crc-etapa-dia" | ContasAReceberTela.tsx:237 | sempre |  |
| campo | input "crc-etapa-motivo" | ContasAReceberTela.tsx:238 | atual |  |
| janela ou peça | Janela: Recebimento de : entrou . PDF ou imagem de até 20 MB. Depois de anexado não se troca. [onClose={onClo… | ContasAReceberTela.tsx:257 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:258 | sempre |  |
| botão ou clique | Botao: Enviando o arquivo… Gravando… Anexar [onClick={anexar}] | ContasAReceberTela.tsx:258 | disabled={g.ocupado \|\| c.enviando} |  |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:260 | sempre |  |
| campo | CampoComprovante "crc-anexo" | ContasAReceberTela.tsx:261 | sempre |  |
| janela ou peça | Janela: O prazo vale para as contas abertas deste cliente que não têm data na nota e para as próximas notas. … | ContasAReceberTela.tsx:282 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:283 | sempre |  |
| botão ou clique | Botao: Gravando… Gravar o prazo [onClick={gravar}] | ContasAReceberTela.tsx:283 | disabled={g.ocupado} |  |
| aviso ou selo | <Faixa tom="erro"> | ContasAReceberTela.tsx:285 | g.erro |  |
| campo | input "crc-doc" | ContasAReceberTela.tsx:287 | readOnly={!!inicial.documento} |  |
| campo | input "crc-nome" | ContasAReceberTela.tsx:288 | sempre |  |
| campo | input "crc-prazo" | ContasAReceberTela.tsx:289 | sempre |  |
| campo | input "crc-orgao" | ContasAReceberTela.tsx:291 | sempre |  |
| campo | input | ContasAReceberTela.tsx:292 | disabled={orgao} |  |
| janela ou peça | Janela: "Pago em média" é o que o cliente levou de fato nas contas já recebidas: da emissão da nota e, no órg… | ContasAReceberTela.tsx:300 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasAReceberTela.tsx:300 | sempre |  |
| botão ou clique | Botao: Novo prazo [onClick={() => onEditar(null)}] | ContasAReceberTela.tsx:300 | sempre |  |
| coluna | Cliente | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) |  |
| coluna | CNPJ/CPF | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) |  |
| coluna | Prazo | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) |  |
| coluna | Pago em média | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) |  |
| coluna | Ações | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) |  |
| aviso ou selo | Órgão público | ContasAReceberTela.tsx:307 | NÃO (!linhas.length) E l.prazo?.orgao_publico |  |
| botão ou clique | Botao: Mudar… Definir… [onClick={() => onEditar(l)}] | ContasAReceberTela.tsx:311 | NÃO (!linhas.length) |  |
| janela ou peça | Janela: Para o que o arquivo de notas não guarda (nota de serviço, por exemplo) ou outro recebimento. A nota … | ContasAReceberTela.tsx:332 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:333 | sempre |  |
| botão ou clique | Botao: Gravando… Lançar [onClick={gravar}] | ContasAReceberTela.tsx:333 | disabled={g.ocupado} |  |
| aviso ou selo | <Faixa tom="erro"> | ContasAReceberTela.tsx:335 | g.erro |  |
| aba ou filtro | Chips {OPCOES_DE_EMPRESA.map(o => ({ id: o.valor, rotulo: o.rotulo }))} | ContasAReceberTela.tsx:336 | sempre |  |
| campo | input "crc-m-cli" | ContasAReceberTela.tsx:338 | sempre |  |
| campo | input "crc-m-doc" | ContasAReceberTela.tsx:339 | sempre |  |
| campo | CampoMoeda "crc-m-valor" | ContasAReceberTela.tsx:340 | sempre |  |
| campo | input "crc-m-venc" | ContasAReceberTela.tsx:341 | sempre |  |
| campo | input "crc-m-nota" | ContasAReceberTela.tsx:342 | sempre |  |
| campo | input "crc-m-desc" | ContasAReceberTela.tsx:343 | sempre |  |
| campo | input | ContasAReceberTela.tsx:345 | sempre |  |
| janela ou peça | Janela: São as notas que o Fiscal informou nas OPs desde e que ainda não têm o XML guardado. Sem XML não há c… | ContasAReceberTela.tsx:353 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasAReceberTela.tsx:354 | sempre |  |
| botão ou clique | Botao: Soltar XML no Conferidor (Fiscal) [onClick={() => abrirComoLink(montarEnderecoDaAba('fiscal', ['confer… | ContasAReceberTela.tsx:354 | sempre |  |
| coluna | Nota | ContasAReceberTela.tsx:357 | sempre |  |
| coluna | Empresa | ContasAReceberTela.tsx:357 | sempre |  |
| coluna | Informada em | ContasAReceberTela.tsx:357 | sempre |  |
| coluna | OPs | ContasAReceberTela.tsx:357 | sempre |  |
| pergunta | pergunta | ContasAReceberTela.tsx:390 | sempre |  |
| janela ou peça | Janela: A nota desta conta foi cancelada na Fazenda, mas há dinheiro recebido ou antecipado. Confira e resolv… | ContasAReceberTela.tsx:405 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasAReceberTela.tsx:405 | sempre |  |
| aviso ou selo | A nota desta conta foi cancelada na Fazenda, mas há dinheiro recebido ou antecipado. Confira e resolva. | ContasAReceberTela.tsx:406 | t.nota_cancelada_com_recebimento |  |
| aviso ou selo | receber | ContasAReceberTela.tsx:407 | noFechado |  |
| aviso ou selo | O XML desta nota já está guardado e o sistema não criou outra conta. Se o valor ou as parcelas forem outros, … | ContasAReceberTela.tsx:408 | t.xml_guardado && aberta(t) |  |
| aviso ou selo | Esta conta está no borderô , ainda não creditado: para receber, cancelar, mudar o valor ou o lugar, tire-a do… | ContasAReceberTela.tsx:409 | reservada |  |
| botão ou clique | Botao: Abrir o [onClick={() => onAbrirBordero(t.bordero_id!)}] | ContasAReceberTela.tsx:409 | reservada |  |
| aviso ou selo | <Faixa tom="erro" acao={g.reler ? <Botao pequeno onClick={() => onMudou('', 'info')}>Ler de novo</Botao> : un… | ContasAReceberTela.tsx:410 | (erro \|\| g.erro) |  |
| botão ou clique | Botao: Ler de novo [onClick={() => onMudou('', 'info')}] | ContasAReceberTela.tsx:410 | (erro \|\| g.erro) E g.reler |  |
| aviso ou selo | Órgão público | ContasAReceberTela.tsx:413 | t.orgao |  |
| aviso ou selo | <Selo familia={seloDaConta(t, hoje).familia} ponto={false}> | ContasAReceberTela.tsx:415 | sempre |  |
| aviso ou selo | Valor a confirmar | ContasAReceberTela.tsx:416 | t.valor_a_confirmar |  |
| botão ou clique | Botao: [onClick={() => onAbrirBordero(t.bordero_id!)}] | ContasAReceberTela.tsx:418 | t.bordero && !reservada && t.onde === 'antecipado' |  |
| botão ou clique | Botao: Registrar recebimento [onClick={() => { setErro(''); setPasso('receber'); }}] | ContasAReceberTela.tsx:425 | aberta(t) E disabled={reservada} |  |
| botão ou clique | Botao: Confirmar o vencimento Mudar o vencimento [onClick={() => { setErro(''); setPasso('vencimento'); }}] | ContasAReceberTela.tsx:426 | aberta(t) |  |
| botão ou clique | Botao: Confirmar o valor Corrigir o valor [onClick={() => { setErro(''); setPasso('valor'); }}] | ContasAReceberTela.tsx:427 | aberta(t) E (t.valor_a_confirmar \|\| t.origem === 'manual') E disabled={reservada} |  |
| botão ou clique | Botao: Onde está… [onClick={() => { setErro(''); setPasso('onde'); }}] | ContasAReceberTela.tsx:428 | aberta(t) E disabled={reservada} |  |
| botão ou clique | Botao: Prazo do cliente… [onClick={() => abrirPasso('prazo')}] | ContasAReceberTela.tsx:429 | aberta(t) E t.cliente_doc |  |
| botão ou clique | Botao: Cancelar a conta [onClick={() => comMotivo({ acao: 'cancelar' }, 'Por que cancelar es…] | ContasAReceberTela.tsx:430 | aberta(t) E disabled={g.ocupado \|\| temDinheiro \|\| reservada} |  |
| botão ou clique | Botao: Reabrir [onClick={() => comMotivo({ acao: 'reabrir' }, 'Por que reabrir esta…] | ContasAReceberTela.tsx:433 | t.situacao === 'cancelado' && t.cancelado_origem === 'pessoa' E disabled={g.ocupado} |  |
| botão ou clique | Botao: Mudar o aceite Anotar o aceite [onClick={() => abrirPasso('aceite')}] | ContasAReceberTela.tsx:445 | (t.orgao \|\| t.aceite_dia) E t.situacao !== 'cancelado' |  |
| botão ou clique | Botao: Mudar a liquidação Anotar a liquidação [onClick={() => abrirPasso('liquidacao')}] | ContasAReceberTela.tsx:446 | (t.orgao \|\| t.aceite_dia) E t.situacao !== 'cancelado' E t.aceite_dia |  |
| botão ou clique | Botao: Desfazer a liquidação [onClick={() => comMotivo({ acao: 'liquidacao', dia: '' }, 'Por que …] | ContasAReceberTela.tsx:448 | (t.orgao \|\| t.aceite_dia) E t.situacao !== 'cancelado' E t.liquidacao_dia E disabled={g.ocupado} |  |
| botão ou clique | Botao: Desfazer o aceite [onClick={() => comMotivo({ acao: 'aceite', dia: '' }, 'Por que desf…] | ContasAReceberTela.tsx:449 | (t.orgao \|\| t.aceite_dia) E t.situacao !== 'cancelado' E NÃO (t.liquidacao_dia) E t.aceite_dia E disabled={g.ocupado} |  |
| aviso ou selo | Não foi possível ler os recebimentos ( ). | ContasAReceberTela.tsx:457 | NÃO (!detalhe) E detalhe.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ContasAReceberTela.tsx:457 | NÃO (!detalhe) E detalhe.erro |  |
| link | comprovante | ContasAReceberTela.tsx:462 | NÃO (!detalhe) E NÃO (detalhe.erro) E NÃO (!baixas.length) E b.comprovante |  |
| botão ou clique | Botao: Anexar comprovante [onClick={() => { setErro(''); setAnexarEm(b); }}] | ContasAReceberTela.tsx:463 | NÃO (!detalhe) E NÃO (detalhe.erro) E NÃO (!baixas.length) E NÃO (b.comprovante) E !b.estornada_em && t.situacao !== 'cancelado' |  |
| botão ou clique | Botao: Estornar [onClick={() => comMotivo({ acao: 'estornar', baixa_id: b.id }, 'Por…] | ContasAReceberTela.tsx:465 | NÃO (!detalhe) E NÃO (detalhe.erro) E NÃO (!baixas.length) E NÃO (b.estornada_em) E t.situacao !== 'cancelado' E disabled={g.ocupado} |  |
| janela ou peça | JanelaDoPrazo: [onClose={() => setPasso(null)}] | ContasAReceberTela.tsx:480 | passo === 'prazo' |  |
| janela ou peça | JanelaDoComprovante: [onClose={() => setAnexarEm(null)}] | ContasAReceberTela.tsx:483 | anexarEm |  |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_receber', chave: 'mostrar', padrao: 'abertas', valid… | ContasAReceberTela.tsx:493 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_receber', chave: 'empresa', padrao: TODAS_AS_EMPRESA… | ContasAReceberTela.tsx:494 | sempre |  |
| pergunta | 'Conferir com todas as notas emitidas guardadas? O sistema cria o que faltou e cancela o que a nota não justi… | ContasAReceberTela.tsx:531 | sempre |  |
| impressão ou planilha | baixarPlanilha | ContasAReceberTela.tsx:540 | sempre |  |
| botão ou clique | button: — sem leitura [onClick={() => setMostrar(ligado ? 'abertas' : filtro)}] | ContasAReceberTela.tsx:551 | sempre |  |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | ContasAReceberTela.tsx:560 | disabled={carregando} |  |
| botão ou clique | Botao: Conferindo… Conferir com as notas [onClick={conferir}] | ContasAReceberTela.tsx:562 | disabled={conferindo \|\| carregando} |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | ContasAReceberTela.tsx:563 | disabled={carregando \|\| !filtradas.length} |  |
| botão ou clique | Botao: Prazos dos clientes [onClick={() => { setAviso(null); setJanela('prazos'); }}] | ContasAReceberTela.tsx:564 | disabled={semLeitura} |  |
| botão ou clique | Botao: Borderôs [onClick={() => { setAviso(null); setBordero({ modo: 'lista' }); }}] | ContasAReceberTela.tsx:565 | disabled={semLeitura} |  |
| botão ou clique | Botao: Lançar conta a receber [onClick={() => { setAviso(null); setJanela('lancar'); }}] | ContasAReceberTela.tsx:566 | disabled={semLeitura} |  |
| botão ou clique | Botao: Carregar do Focco [onClick={() => { setAviso(null); setJanela('focco'); }}] | ContasAReceberTela.tsx:567 | disabled={semLeitura} |  |
| aviso ou selo | Não foi possível ler as contas a receber ( ). | ContasAReceberTela.tsx:574 | lida?.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ContasAReceberTela.tsx:574 | lida?.erro |  |
| aviso ou selo | <Faixa tom={aviso.tom}> | ContasAReceberTela.tsx:575 | aviso && aviso.texto |  |
| aviso ou selo | conta(s) de órgão público sem aceite há mais de dias. Cobre o aceite e anote o dia na conta. | ContasAReceberTela.tsx:577 | !semLeitura && resumo.semAceite > 0 |  |
| botão ou clique | Botao: Ver as sem aceite [onClick={() => setMostrar('semaceite')}] | ContasAReceberTela.tsx:577 | !semLeitura && resumo.semAceite > 0 |  |
| aviso ou selo | nota(s) informada(s) nas OPs ainda não têm o XML guardado: enquanto isso não há conta a receber delas. | ContasAReceberTela.tsx:580 | lido && lido.sem_xml.total > 0 |  |
| botão ou clique | Botao: Ver quais [onClick={() => setJanela('semxml')}] | ContasAReceberTela.tsx:580 | lido && lido.sem_xml.total > 0 |  |
| campo | input "Cliente, CNPJ, nota, conta…" | ContasAReceberTela.tsx:592 | sempre |  |
| campo | select "Mostrar" | ContasAReceberTela.tsx:593 | sempre |  |
| campo | select "Quem recebe" | ContasAReceberTela.tsx:599 | sempre |  |
| aviso ou selo | Mostrando as primeiras de . Use a busca; a planilha leva todas. | ContasAReceberTela.tsx:612 | filtradas.length > LIMITE_NA_TELA |  |
| aviso ou selo | Não foi possível conferir os meses fechados: a marca de mês fechado não aparece (a trava continua valendo ao … | ContasAReceberTela.tsx:614 | fechamentos.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ContasAReceberTela.tsx:614 | fechamentos.erro |  |
| coluna | Conta | ContasAReceberTela.tsx:617 | sempre |  |
| coluna | Cliente | ContasAReceberTela.tsx:617 | sempre |  |
| coluna | Nota | ContasAReceberTela.tsx:617 | sempre |  |
| coluna | Empresa | ContasAReceberTela.tsx:617 | sempre |  |
| coluna | Vencimento | ContasAReceberTela.tsx:617 | sempre |  |
| coluna | Situação | ContasAReceberTela.tsx:617 | sempre |  |
| coluna | Falta receber | ContasAReceberTela.tsx:617 | sempre |  |
| coluna | Ações | ContasAReceberTela.tsx:617 | sempre |  |
| aviso ou selo | XML guardado | ContasAReceberTela.tsx:623 | t.xml_guardado && aberta(t) |  |
| aviso ou selo | <Selo familia={seloDaConta(t, hoje).familia} ponto={false}> | ContasAReceberTela.tsx:626 | sempre |  |
| aviso ou selo | <Selo familia="erro" ponto={false}> | ContasAReceberTela.tsx:626 | t.situacao !== 'cancelado' && noMesFechado(mesDaContaAReceber(t), t.criado_em, fechamentos.lista)?.chegouDepois |  |
| botão ou clique | Botao: Abrir… [onClick={() => { setAviso(null); setAberto(t.id); }}] | ContasAReceberTela.tsx:628 | sempre |  |
| janela ou peça | JanelaDaConta: [onClose={() => setAberto(null)}] | ContasAReceberTela.tsx:637 | contaAberta |  |
| janela ou peça | JanelaDeLancar: [onClose={() => setJanela(null)}] | ContasAReceberTela.tsx:639 | janela === 'lancar' |  |
| janela ou peça | JanelaDosPrazos: [onClose={() => setJanela(null)}] | ContasAReceberTela.tsx:640 | janela === 'prazos' && !prazoEmEdicao |  |
| janela ou peça | JanelaDoPrazo: [onClose={() => setPrazoEmEdicao(null)}] | ContasAReceberTela.tsx:641 | prazoEmEdicao |  |
| janela ou peça | JanelaSemXml: [onClose={() => setJanela(null)}] | ContasAReceberTela.tsx:642 | janela === 'semxml' && lido |  |
| janela ou peça | JanelaDaCargaDoFocco: [onClose={() => setJanela(null)}] | ContasAReceberTela.tsx:643 | janela === 'focco' |  |

## src/BorderosTela.tsx (66)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela ou peça | Janela: Monte o borderô com as contas que vão ao banco, leve a relação e, quando o dinheiro cair, confirme o … | BorderosTela.tsx:49 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={() => onPasso(null)}] | BorderosTela.tsx:50 | sempre |  |
| botão ou clique | Botao: Novo borderô [onClick={() => onPasso({ modo: 'novo' })}] | BorderosTela.tsx:50 | sempre |  |
| aviso ou selo | Não foi possível ler os borderôs ( ). | BorderosTela.tsx:52 | lida?.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | BorderosTela.tsx:52 | lida?.erro |  |
| coluna | Borderô | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro |  |
| coluna | Empresa | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro |  |
| coluna | Banco | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro |  |
| coluna | Situação | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro |  |
| coluna | Contas | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro |  |
| coluna | Valor | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro |  |
| coluna | Ações | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro |  |
| aviso ou selo | <Selo familia={familiaDaSituacao(b.situacao)} ponto={false}> | BorderosTela.tsx:61 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro |  |
| botão ou clique | Botao: Abrir… [onClick={() => onPasso({ modo: 'ver', id: b.id })}] | BorderosTela.tsx:64 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro |  |
| janela ou peça | Janela: Observação (opcional) Escolha a empresa que vai antecipar: cada borderô é de um CNPJ só. Nenhuma cont… | BorderosTela.tsx:107 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={voltar}] | BorderosTela.tsx:108 | sempre |  |
| botão ou clique | Botao: Gravando… Incluir as marcadas Montar o borderô [onClick={gravar}] | BorderosTela.tsx:108 | disabled={ocupado} |  |
| aba ou filtro | Chips {OPCOES_DE_EMPRESA.map(o => ({ id: o.valor, rotulo: o.rotulo }))} | BorderosTela.tsx:110 | !incluirEm |  |
| campo | CampoContaDoBanco "crb-conta" | BorderosTela.tsx:112 | !incluirEm E empresa |  |
| campo | input "crb-obs" | BorderosTela.tsx:113 | !incluirEm E empresa |  |
| aviso ou selo | <Faixa tom="erro"> | BorderosTela.tsx:116 | erro |  |
| coluna | (sem texto) | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) |  |
| campo | input "Marcar todas" | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) |  |
| coluna | Cliente | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) |  |
| coluna | Nota | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) |  |
| coluna | Vencimento | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) |  |
| coluna | A receber | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) |  |
| campo | input {`Incluir ${t.numero}`} | BorderosTela.tsx:123 | NÃO (!empresa) E NÃO (!elegiveis.length) |  |
| aviso ou selo | <Selo key={a} familia="erro" ponto={false}> | BorderosTela.tsx:125 | NÃO (!empresa) E NÃO (!elegiveis.length) |  |
| aviso ou selo | conta(s) marcada(s) de órgão público ainda sem aceite: o banco pode recusar. | BorderosTela.tsx:133 | semAceite > 0 |  |
| pergunta | pergunta | BorderosTela.tsx:160 | sempre |  |
| pergunta | `Tirar a conta ${numero} do borderô ${b.numero}?` | BorderosTela.tsx:167 | sempre |  |
| janela ou peça | Janela: Não foi possível ler o borderô ( ). Lendo… Este borderô não foi encontrado. Empresa Situação Contas c… | BorderosTela.tsx:175 | sempre |  |
| botão ou clique | Botao: Todos os borderôs [onClick={() => onPasso({ modo: 'lista' })}] | BorderosTela.tsx:176 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={() => onPasso(null)}] | BorderosTela.tsx:176 | sempre |  |
| aviso ou selo | Não foi possível ler o borderô ( ). | BorderosTela.tsx:177 | lida?.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | BorderosTela.tsx:177 | lida?.erro |  |
| aviso ou selo | <Faixa tom="erro"> | BorderosTela.tsx:178 | erro |  |
| aviso ou selo | Este borderô não foi encontrado. | BorderosTela.tsx:179 | NÃO (!lida) E !lida.erro && !b |  |
| aviso ou selo | <Selo familia={familiaDaSituacao(b.situacao)} ponto={false}> | BorderosTela.tsx:183 | NÃO (!lida) E NÃO (!lida.erro && !b) E b |  |
| aviso ou selo | conta(s) de órgão público ainda sem aceite: o banco pode recusar. | BorderosTela.tsx:193 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E semAceite > 0 |  |
| botão ou clique | Botao: Baixar planilha para o banco [onClick={() => baixarPlanilha(`Bordero_${b.numero}`, planilhaDoBord…] | BorderosTela.tsx:195 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E disabled={!itens.length} |  |
| impressão ou planilha | baixarPlanilha | BorderosTela.tsx:195 | NÃO (!lida) E NÃO (!lida.erro && !b) E b |  |
| botão ou clique | Botao: Confirmar o crédito… [onClick={() => { setErro(''); setCreditando(true); }}] | BorderosTela.tsx:197 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' E disabled={!itens.length \|\| ocupado} |  |
| botão ou clique | Botao: Incluir contas… [onClick={() => onPasso({ modo: 'novo', incluirEm: b })}] | BorderosTela.tsx:198 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar o borderô [onClick={() => comMotivo('cancelar', `Por que cancelar o borderô ${…] | BorderosTela.tsx:199 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' E disabled={ocupado} |  |
| botão ou clique | Botao: Desfazer o crédito [onClick={() => comMotivo('desfazer', `Por que desfazer o crédito do…] | BorderosTela.tsx:201 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'creditado' E disabled={ocupado} |  |
| coluna | Conta | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b |  |
| coluna | Cliente | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b |  |
| coluna | Nota | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b |  |
| coluna | Vencimento | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b |  |
| coluna | creditado Valor A receber | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b |  |
| coluna | Caiu | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'creditado' |  |
| coluna | Custo | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'creditado' |  |
| coluna | Ações | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' |  |
| aviso ou selo | Tire do borderô | BorderosTela.tsx:210 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E problema |  |
| aviso ou selo | Saiu da antecipação | BorderosTela.tsx:211 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'creditado' && !i.neste |  |
| aviso ou selo | Recebida | BorderosTela.tsx:212 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E i.situacao === 'recebido' |  |
| botão ou clique | Botao: Tirar [onClick={() => tirar(i.titulo_id, i.numero)}] | BorderosTela.tsx:217 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' E disabled={ocupado} |  |
| janela ou peça | JanelaDoCredito: [onClose={() => setCreditando(false)}] | BorderosTela.tsx:231 | creditando && b |  |
| janela ou peça | Janela: Total das contas: . Informe o que caiu na conta, já sem a taxa e os impostos do banco: o custo é divi… | BorderosTela.tsx:256 | sempre |  |
| botão ou clique | Botao: Voltar [onClick={onClose}] | BorderosTela.tsx:257 | sempre |  |
| botão ou clique | Botao: Gravando… Confirmar o crédito [onClick={gravar}] | BorderosTela.tsx:257 | disabled={ocupado} |  |
| aviso ou selo | <Faixa tom="erro"> | BorderosTela.tsx:259 | (aviso \|\| erro) |  |
| campo | input "crb-dia" | BorderosTela.tsx:261 | sempre |  |
| campo | CampoMoeda "crb-liquido" | BorderosTela.tsx:262 | sempre |  |

## src/JanelaDoReceber.tsx (5)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | JanelaDoReceber.tsx:12 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | JanelaDoReceber.tsx:14 | sempre |  |
| aviso ou selo | Não foi possível ler as contas bancárias ( ). | JanelaDoReceber.tsx:28 | contas.erro |  |
| aviso ou selo | Nenhuma conta bancária ativa da cadastrada (Financeiro › Conciliação bancária › Contas bancárias). | JanelaDoReceber.tsx:29 | !contas.erro && !daEmpresa.length |  |
| campo | select {id} | JanelaDoReceber.tsx:31 | disabled={!daEmpresa.length} |  |

