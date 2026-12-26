# Inventário: etapa 20, Financeiro (terceira fatia: Contas a receber e Borderôs)

**Só desta fatia:** `ContasAReceberTela`, `BorderosTela`, `ContasAReceber.ts` (ganhou só a regra dos grupos da Lista, `grupoDaConta`).
**Compartilhados que ela mexe:** `JanelaDoReceber` (a janela e o campo da conta bancária, também no Fluxo de caixa: as janelas de lá já saem no visual novo), `FinanceiroTab` (a moldura da aba).
**Compartilhados que ela usa e não mexe:** `CargaDoFoccoTela` (já no visual novo), `FiscalPecasVn`, `ContasAReceberDados`, `BorderosDados`.
**Telas em que aparecem:** `#/financeiro/contas-a-receber` (`?mostrar=`, `?empresa=`, `?ver=tabela`); `JanelaDoReceber` também em `#/financeiro/fluxo-de-caixa`.

Feito sobre `origin/main` b7db784b, antes de mexer. Testes de antes: contas a receber 91, fluxo 30, carga do Focco 26, seis itens 15, quatro itens 15, clicar fora 36.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| tabela; Abrir abria a conta numa janela | Lista por data, com a conta ao lado, ou a mesma Tabela com a mesma janela |
| a janela fechava depois de gravar | na Lista a ficha continua aberta, relida; na Tabela a janela fecha como antes |
| abrir o borderô fechava a conta | na Lista a janela do borderô abre por cima e a conta continua ao lado; na Tabela toma o lugar da janela |
| um arquivo só | janelas em `ContasAReceberJanelas.tsx`, a ficha em `ContasAReceberFicha.tsx` |
| números, a receber por empresa e explicação no alto | no meio enquanto nada está aberto, em Números e explicação com uma conta aberta, no alto da Tabela |
| total no rodapé da tabela | na Lista, em cima da fila; na Tabela, no rodapé |
| Cancelar ou voltar antes do botão principal, no rodapé das janelas | o principal vem primeiro |
| empresa, situação e observação do borderô numa lista | situação e observação no título; empresa, contas e valores em cartões |
| histórico com a leitura recusada dizia "Sem registros" | diz que não foi lido |
| nada parava os botões enquanto relia | ao lado da lista, os botões esperam a releitura (na leitura que falhou também) |

Consultas e gravações: nenhuma mudou (mesmas funções, mesmos campos; só trocaram de arquivo). A regra `temParcial` aparece uma vez a mais porque a linha da Lista também diz "de R$ …" na conta recebida em parte.

## src/ContasAReceberTela.tsx (161)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | ContasAReceberTela.tsx:60 | erro | ContasAReceberJanelas.tsx:40 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | ContasAReceberTela.tsx:60 | erro E reler | ContasAReceberJanelas.tsx:40 |
| campo | input {id} | ContasAReceberTela.tsx:88 | sempre | ContasAReceberJanelas.tsx:68 |
| janela ou peça | Janela: Anote o que entrou no banco. Se o cliente reteve imposto , informe em "Imposto retido": retido conta … | ContasAReceberTela.tsx:107 | sempre | ContasAReceberJanelas.tsx:87 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:108 | sempre | ContasAReceberJanelas.tsx:88 |
| botão ou clique | Botao: Enviando o arquivo… Gravando… Registrar [onClick={registrar}] | ContasAReceberTela.tsx:108 | disabled={g.ocupado \|\| c.enviando} | ContasAReceberJanelas.tsx:88 |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:111 | sempre | ContasAReceberJanelas.tsx:91 |
| campo | input "crc-dia" | ContasAReceberTela.tsx:113 | sempre | ContasAReceberJanelas.tsx:93 |
| campo | CampoContaDoBanco "crc-conta" | ContasAReceberTela.tsx:114 | sempre | ContasAReceberJanelas.tsx:94 |
| campo | CampoMoeda "crc-recebido" | ContasAReceberTela.tsx:115 | sempre | ContasAReceberJanelas.tsx:95 |
| campo | CampoMoeda "crc-retido" | ContasAReceberTela.tsx:116 | sempre | ContasAReceberJanelas.tsx:96 |
| campo | CampoMoeda "crc-desconto" | ContasAReceberTela.tsx:117 | sempre | ContasAReceberJanelas.tsx:97 |
| campo | CampoMoeda "crc-juros" | ContasAReceberTela.tsx:118 | sempre | ContasAReceberJanelas.tsx:98 |
| campo | input "crc-obs" | ContasAReceberTela.tsx:119 | sempre | ContasAReceberJanelas.tsx:99 |
| campo | CampoComprovante "crc-comp" | ContasAReceberTela.tsx:120 | sempre | ContasAReceberJanelas.tsx:100 |
| janela ou peça | Janela: Vencimento Motivo (obrigatório) Observação (opcional) [onClose={onClose}] | ContasAReceberTela.tsx:140 | sempre | ContasAReceberJanelas.tsx:120 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:141 | sempre | ContasAReceberJanelas.tsx:121 |
| botão ou clique | Botao: Gravando… Confirmar o vencimento Mudar o vencimento [onClick={gravar}] | ContasAReceberTela.tsx:141 | disabled={g.ocupado} | ContasAReceberJanelas.tsx:121 |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:143 | sempre | ContasAReceberJanelas.tsx:91 |
| campo | input "crc-venc" | ContasAReceberTela.tsx:145 | sempre | ContasAReceberJanelas.tsx:125 |
| campo | input "crc-motivo" | ContasAReceberTela.tsx:146 | sempre | ContasAReceberJanelas.tsx:126 |
| janela ou peça | Janela: A nota mistura venda com remessa ou retorno: o valor é só o dos itens de venda. Confira com a nota an… | ContasAReceberTela.tsx:164 | sempre | ContasAReceberJanelas.tsx:144 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:165 | sempre | ContasAReceberJanelas.tsx:145 |
| botão ou clique | Botao: Gravando… Gravar o valor [onClick={gravar}] | ContasAReceberTela.tsx:165 | disabled={g.ocupado} | ContasAReceberJanelas.tsx:145 |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:168 | sempre | ContasAReceberJanelas.tsx:91 |
| campo | CampoMoeda "crc-valor" | ContasAReceberTela.tsx:170 | sempre | ContasAReceberJanelas.tsx:150 |
| campo | input "crc-vmotivo" | ContasAReceberTela.tsx:171 | sempre | ContasAReceberJanelas.tsx:151 |
| janela ou peça | Janela: carteira antecipado Antecipada em Valor que caiu na conta Taxa (vazio = a diferença) O que aconteceu … | ContasAReceberTela.tsx:192 | sempre | ContasAReceberJanelas.tsx:172 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:193 | sempre | ContasAReceberJanelas.tsx:173 |
| botão ou clique | Botao: Gravando… Gravar [onClick={gravar}] | ContasAReceberTela.tsx:193 | disabled={g.ocupado} | ContasAReceberJanelas.tsx:173 |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:195 | sempre | ContasAReceberJanelas.tsx:91 |
| aba ou filtro | Chips {[{ id: 'carteira', rotulo: 'Em carteira' }, { id: 'cobranca', rotulo: 'Em cobrança no banco' }, { id: … | ContasAReceberTela.tsx:196 | sempre | ContasAReceberJanelas.tsx:176 |
| campo | CampoContaDoBanco "crc-onde-conta" | ContasAReceberTela.tsx:198 | o.onde !== 'carteira' | ContasAReceberJanelas.tsx:178 |
| campo | input "crc-ant-dia" | ContasAReceberTela.tsx:200 | o.onde === 'antecipado' | ContasAReceberJanelas.tsx:180 |
| campo | CampoMoeda "crc-ant-liq" | ContasAReceberTela.tsx:201 | o.onde === 'antecipado' | ContasAReceberJanelas.tsx:181 |
| campo | CampoMoeda "crc-ant-taxa" | ContasAReceberTela.tsx:202 | o.onde === 'antecipado' | ContasAReceberJanelas.tsx:182 |
| campo | input "Ex.: o banco cobrou de volta" | ContasAReceberTela.tsx:204 | saindoDaAntecipacao | ContasAReceberJanelas.tsx:184 |
| janela ou peça | Janela: aceite O dia em que o órgão deu o aceite da entrega. O dia em que o órgão liquidou a despesa (reconhe… | ContasAReceberTela.tsx:226 | sempre | ContasAReceberJanelas.tsx:206 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:227 | sempre | ContasAReceberJanelas.tsx:207 |
| botão ou clique | Botao: Gravando… `Gravar ${tipo === 'aceite' ? 'o aceite' : 'a liquidação'}` [onClick={gravar}] | ContasAReceberTela.tsx:227 | disabled={g.ocupado} | ContasAReceberJanelas.tsx:207 |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:235 | sempre | ContasAReceberJanelas.tsx:91 |
| campo | input "crc-etapa-dia" | ContasAReceberTela.tsx:237 | sempre | ContasAReceberJanelas.tsx:217 |
| campo | input "crc-etapa-motivo" | ContasAReceberTela.tsx:238 | atual | ContasAReceberJanelas.tsx:218 |
| janela ou peça | Janela: Recebimento de : entrou . PDF ou imagem de até 20 MB. Depois de anexado não se troca. [onClose={onClo… | ContasAReceberTela.tsx:257 | sempre | ContasAReceberJanelas.tsx:237 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:258 | sempre | ContasAReceberJanelas.tsx:238 |
| botão ou clique | Botao: Enviando o arquivo… Gravando… Anexar [onClick={anexar}] | ContasAReceberTela.tsx:258 | disabled={g.ocupado \|\| c.enviando} | ContasAReceberJanelas.tsx:238 |
| aviso ou selo | <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} /> | ContasAReceberTela.tsx:260 | sempre | ContasAReceberJanelas.tsx:91 |
| campo | CampoComprovante "crc-anexo" | ContasAReceberTela.tsx:261 | sempre | ContasAReceberJanelas.tsx:241 |
| janela ou peça | Janela: O prazo vale para as contas abertas deste cliente que não têm data na nota e para as próximas notas. … | ContasAReceberTela.tsx:282 | sempre | ContasAReceberJanelas.tsx:262 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:283 | sempre | ContasAReceberJanelas.tsx:263 |
| botão ou clique | Botao: Gravando… Gravar o prazo [onClick={gravar}] | ContasAReceberTela.tsx:283 | disabled={g.ocupado} | ContasAReceberJanelas.tsx:263 |
| aviso ou selo | <Faixa tom="erro"> | ContasAReceberTela.tsx:285 | g.erro | ContasAReceberJanelas.tsx:265 |
| campo | input "crc-doc" | ContasAReceberTela.tsx:287 | readOnly={!!inicial.documento} | ContasAReceberJanelas.tsx:267 |
| campo | input "crc-nome" | ContasAReceberTela.tsx:288 | sempre | ContasAReceberJanelas.tsx:268 |
| campo | input "crc-prazo" | ContasAReceberTela.tsx:289 | sempre | ContasAReceberJanelas.tsx:269 |
| campo | input "crc-orgao" | ContasAReceberTela.tsx:291 | sempre | ContasAReceberJanelas.tsx:271 |
| campo | input | ContasAReceberTela.tsx:292 | disabled={orgao} | ContasAReceberJanelas.tsx:272 |
| janela ou peça | Janela: "Pago em média" é o que o cliente levou de fato nas contas já recebidas: da emissão da nota e, no órg… | ContasAReceberTela.tsx:300 | sempre | ContasAReceberJanelas.tsx:280 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasAReceberTela.tsx:300 | sempre | ContasAReceberJanelas.tsx:280 |
| botão ou clique | Botao: Novo prazo [onClick={() => onEditar(null)}] | ContasAReceberTela.tsx:300 | sempre | ContasAReceberJanelas.tsx:280 |
| coluna | Cliente | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) | ContasAReceberJanelas.tsx:284 |
| coluna | CNPJ/CPF | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) | ContasAReceberJanelas.tsx:284 |
| coluna | Prazo | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) | ContasAReceberJanelas.tsx:284 |
| coluna | Pago em média | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) | ContasAReceberJanelas.tsx:284 |
| coluna | Ações | ContasAReceberTela.tsx:304 | NÃO (!linhas.length) | ContasAReceberJanelas.tsx:284 |
| aviso ou selo | Órgão público | ContasAReceberTela.tsx:307 | NÃO (!linhas.length) E l.prazo?.orgao_publico | ContasAReceberJanelas.tsx:287 |
| botão ou clique | Botao: Mudar… Definir… [onClick={() => onEditar(l)}] | ContasAReceberTela.tsx:311 | NÃO (!linhas.length) | ContasAReceberJanelas.tsx:291 |
| janela ou peça | Janela: Para o que o arquivo de notas não guarda (nota de serviço, por exemplo) ou outro recebimento. A nota … | ContasAReceberTela.tsx:332 | sempre | ContasAReceberJanelas.tsx:312 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ContasAReceberTela.tsx:333 | sempre | ContasAReceberJanelas.tsx:313 |
| botão ou clique | Botao: Gravando… Lançar [onClick={gravar}] | ContasAReceberTela.tsx:333 | disabled={g.ocupado} | ContasAReceberJanelas.tsx:313 |
| aviso ou selo | <Faixa tom="erro"> | ContasAReceberTela.tsx:335 | g.erro | ContasAReceberJanelas.tsx:265 |
| aba ou filtro | Chips {OPCOES_DE_EMPRESA.map(o => ({ id: o.valor, rotulo: o.rotulo }))} | ContasAReceberTela.tsx:336 | sempre | ContasAReceberJanelas.tsx:316 |
| campo | input "crc-m-cli" | ContasAReceberTela.tsx:338 | sempre | ContasAReceberJanelas.tsx:318 |
| campo | input "crc-m-doc" | ContasAReceberTela.tsx:339 | sempre | ContasAReceberJanelas.tsx:319 |
| campo | CampoMoeda "crc-m-valor" | ContasAReceberTela.tsx:340 | sempre | ContasAReceberJanelas.tsx:320 |
| campo | input "crc-m-venc" | ContasAReceberTela.tsx:341 | sempre | ContasAReceberJanelas.tsx:321 |
| campo | input "crc-m-nota" | ContasAReceberTela.tsx:342 | sempre | ContasAReceberJanelas.tsx:322 |
| campo | input "crc-m-desc" | ContasAReceberTela.tsx:343 | sempre | ContasAReceberJanelas.tsx:323 |
| campo | input | ContasAReceberTela.tsx:345 | sempre | ContasAReceberJanelas.tsx:325 |
| janela ou peça | Janela: São as notas que o Fiscal informou nas OPs desde e que ainda não têm o XML guardado. Sem XML não há c… | ContasAReceberTela.tsx:353 | sempre | ContasAReceberJanelas.tsx:333 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasAReceberTela.tsx:354 | sempre | ContasAReceberJanelas.tsx:334 |
| botão ou clique | Botao: Soltar XML no Conferidor (Fiscal) [onClick={() => abrirComoLink(montarEnderecoDaAba('fiscal', ['confer… | ContasAReceberTela.tsx:354 | sempre | ContasAReceberJanelas.tsx:334 |
| coluna | Nota | ContasAReceberTela.tsx:357 | sempre | ContasAReceberJanelas.tsx:337 |
| coluna | Empresa | ContasAReceberTela.tsx:357 | sempre | ContasAReceberJanelas.tsx:337 |
| coluna | Informada em | ContasAReceberTela.tsx:357 | sempre | ContasAReceberJanelas.tsx:337 |
| coluna | OPs | ContasAReceberTela.tsx:357 | sempre | ContasAReceberJanelas.tsx:337 |
| pergunta | pergunta | ContasAReceberTela.tsx:390 | sempre | ContasAReceberFicha.tsx:60 |
| janela ou peça | Janela: A nota desta conta foi cancelada na Fazenda, mas há dinheiro recebido ou antecipado. Confira e resolv… | ContasAReceberTela.tsx:405 | sempre | ContasAReceberFicha.tsx:158 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ContasAReceberTela.tsx:405 | sempre | ContasAReceberFicha.tsx:158 |
| aviso ou selo | A nota desta conta foi cancelada na Fazenda, mas há dinheiro recebido ou antecipado. Confira e resolva. | ContasAReceberTela.tsx:406 | t.nota_cancelada_com_recebimento | ContasAReceberFicha.tsx:79 |
| aviso ou selo | receber | ContasAReceberTela.tsx:407 | noFechado | ContasAReceberFicha.tsx:80 |
| aviso ou selo | O XML desta nota já está guardado e o sistema não criou outra conta. Se o valor ou as parcelas forem outros, … | ContasAReceberTela.tsx:408 | t.xml_guardado && aberta(t) | ContasAReceberFicha.tsx:81 |
| aviso ou selo | Esta conta está no borderô , ainda não creditado: para receber, cancelar, mudar o valor ou o lugar, tire-a do… | ContasAReceberTela.tsx:409 | reservada | ContasAReceberFicha.tsx:82 |
| botão ou clique | Botao: Abrir o [onClick={() => onAbrirBordero(t.bordero_id!)}] | ContasAReceberTela.tsx:409 | reservada | ContasAReceberFicha.tsx:82 |
| aviso ou selo | <Faixa tom="erro" acao={g.reler ? <Botao pequeno onClick={() => onMudou('', 'info')}>Ler de novo</Botao> : un… | ContasAReceberTela.tsx:410 | (erro \|\| g.erro) | ContasAReceberFicha.tsx:83 |
| botão ou clique | Botao: Ler de novo [onClick={() => onMudou('', 'info')}] | ContasAReceberTela.tsx:410 | (erro \|\| g.erro) E g.reler | ContasAReceberFicha.tsx:83 |
| aviso ou selo | Órgão público | ContasAReceberTela.tsx:413 | t.orgao | ContasAReceberFicha.tsx:75 |
| aviso ou selo | <Selo familia={seloDaConta(t, hoje).familia} ponto={false}> | ContasAReceberTela.tsx:415 | sempre | ContasAReceberFicha.tsx:75 |
| aviso ou selo | Valor a confirmar | ContasAReceberTela.tsx:416 | t.valor_a_confirmar | ContasAReceberFicha.tsx:75 |
| botão ou clique | Botao: [onClick={() => onAbrirBordero(t.bordero_id!)}] | ContasAReceberTela.tsx:418 | t.bordero && !reservada && t.onde === 'antecipado' | ContasAReceberFicha.tsx:127 |
| botão ou clique | Botao: Registrar recebimento [onClick={() => { setErro(''); setPasso('receber'); }}] | ContasAReceberTela.tsx:425 | aberta(t) E disabled={reservada} | ContasAReceberFicha.tsx:92 |
| botão ou clique | Botao: Confirmar o vencimento Mudar o vencimento [onClick={() => { setErro(''); setPasso('vencimento'); }}] | ContasAReceberTela.tsx:426 | aberta(t) | ContasAReceberFicha.tsx:93 |
| botão ou clique | Botao: Confirmar o valor Corrigir o valor [onClick={() => { setErro(''); setPasso('valor'); }}] | ContasAReceberTela.tsx:427 | aberta(t) E (t.valor_a_confirmar \|\| t.origem === 'manual') E disabled={reservada} | ContasAReceberFicha.tsx:94 |
| botão ou clique | Botao: Onde está… [onClick={() => { setErro(''); setPasso('onde'); }}] | ContasAReceberTela.tsx:428 | aberta(t) E disabled={reservada} | ContasAReceberFicha.tsx:95 |
| botão ou clique | Botao: Prazo do cliente… [onClick={() => abrirPasso('prazo')}] | ContasAReceberTela.tsx:429 | aberta(t) E t.cliente_doc | ContasAReceberFicha.tsx:96 |
| botão ou clique | Botao: Cancelar a conta [onClick={() => comMotivo({ acao: 'cancelar' }, 'Por que cancelar es…] | ContasAReceberTela.tsx:430 | aberta(t) E disabled={g.ocupado \|\| temDinheiro \|\| reservada} | ContasAReceberFicha.tsx:97 |
| botão ou clique | Botao: Reabrir [onClick={() => comMotivo({ acao: 'reabrir' }, 'Por que reabrir esta…] | ContasAReceberTela.tsx:433 | t.situacao === 'cancelado' && t.cancelado_origem === 'pessoa' E disabled={g.ocupado} | ContasAReceberFicha.tsx:100 |
| botão ou clique | Botao: Mudar o aceite Anotar o aceite [onClick={() => abrirPasso('aceite')}] | ContasAReceberTela.tsx:445 | (t.orgao \|\| t.aceite_dia) E t.situacao !== 'cancelado' | ContasAReceberFicha.tsx:112 |
| botão ou clique | Botao: Mudar a liquidação Anotar a liquidação [onClick={() => abrirPasso('liquidacao')}] | ContasAReceberTela.tsx:446 | (t.orgao \|\| t.aceite_dia) E t.situacao !== 'cancelado' E t.aceite_dia | ContasAReceberFicha.tsx:113 |
| botão ou clique | Botao: Desfazer a liquidação [onClick={() => comMotivo({ acao: 'liquidacao', dia: '' }, 'Por que …] | ContasAReceberTela.tsx:448 | (t.orgao \|\| t.aceite_dia) E t.situacao !== 'cancelado' E t.liquidacao_dia E disabled={g.ocupado} | ContasAReceberFicha.tsx:115 |
| botão ou clique | Botao: Desfazer o aceite [onClick={() => comMotivo({ acao: 'aceite', dia: '' }, 'Por que desf…] | ContasAReceberTela.tsx:449 | (t.orgao \|\| t.aceite_dia) E t.situacao !== 'cancelado' E NÃO (t.liquidacao_dia) E t.aceite_dia E disabled={g.ocupado} | ContasAReceberFicha.tsx:116 |
| aviso ou selo | Não foi possível ler os recebimentos ( ). | ContasAReceberTela.tsx:457 | NÃO (!detalhe) E detalhe.erro | ContasAReceberFicha.tsx:134 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ContasAReceberTela.tsx:457 | NÃO (!detalhe) E detalhe.erro | ContasAReceberFicha.tsx:134 |
| link | comprovante | ContasAReceberTela.tsx:462 | NÃO (!detalhe) E NÃO (detalhe.erro) E NÃO (!baixas.length) E b.comprovante | ContasAReceberFicha.tsx:139 |
| botão ou clique | Botao: Anexar comprovante [onClick={() => { setErro(''); setAnexarEm(b); }}] | ContasAReceberTela.tsx:463 | NÃO (!detalhe) E NÃO (detalhe.erro) E NÃO (!baixas.length) E NÃO (b.comprovante) E !b.estornada_em && t.situacao !== 'cancelado' | ContasAReceberFicha.tsx:140 |
| botão ou clique | Botao: Estornar [onClick={() => comMotivo({ acao: 'estornar', baixa_id: b.id }, 'Por…] | ContasAReceberTela.tsx:465 | NÃO (!detalhe) E NÃO (detalhe.erro) E NÃO (!baixas.length) E NÃO (b.estornada_em) E t.situacao !== 'cancelado' E disabled={g.ocupado} | ContasAReceberFicha.tsx:142 |
| janela ou peça | JanelaDoPrazo: [onClose={() => setPasso(null)}] | ContasAReceberTela.tsx:480 | passo === 'prazo' | ContasAReceberFicha.tsx:164 |
| janela ou peça | JanelaDoComprovante: [onClose={() => setAnexarEm(null)}] | ContasAReceberTela.tsx:483 | anexarEm | ContasAReceberFicha.tsx:167 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_receber', chave: 'mostrar', padrao: 'abertas', valid… | ContasAReceberTela.tsx:493 | sempre | ContasAReceberTela.tsx:52 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_receber', chave: 'empresa', padrao: TODAS_AS_EMPRESA… | ContasAReceberTela.tsx:494 | sempre | ContasAReceberTela.tsx:53 |
| pergunta | 'Conferir com todas as notas emitidas guardadas? O sistema cria o que faltou e cancela o que a nota não justi… | ContasAReceberTela.tsx:531 | sempre | ContasAReceberTela.tsx:99 |
| impressão ou planilha | baixarPlanilha | ContasAReceberTela.tsx:540 | sempre | ContasAReceberTela.tsx:108 |
| botão ou clique | button: — sem leitura [onClick={() => setMostrar(ligado ? 'abertas' : filtro)}] | ContasAReceberTela.tsx:551 | sempre | ContasAReceberTela.tsx:119 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | ContasAReceberTela.tsx:560 | disabled={carregando} | ContasAReceberTela.tsx:173 |
| botão ou clique | Botao: Conferindo… Conferir com as notas [onClick={conferir}] | ContasAReceberTela.tsx:562 | disabled={conferindo \|\| carregando} | ContasAReceberTela.tsx:174 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | ContasAReceberTela.tsx:563 | disabled={carregando \|\| !filtradas.length} | ContasAReceberTela.tsx:175 |
| botão ou clique | Botao: Prazos dos clientes [onClick={() => { setAviso(null); setJanela('prazos'); }}] | ContasAReceberTela.tsx:564 | disabled={semLeitura} | ContasAReceberTela.tsx:176 |
| botão ou clique | Botao: Borderôs [onClick={() => { setAviso(null); setBordero({ modo: 'lista' }); }}] | ContasAReceberTela.tsx:565 | disabled={semLeitura} | ContasAReceberTela.tsx:177 |
| botão ou clique | Botao: Lançar conta a receber [onClick={() => { setAviso(null); setJanela('lancar'); }}] | ContasAReceberTela.tsx:566 | disabled={semLeitura} | ContasAReceberTela.tsx:179 |
| botão ou clique | Botao: Carregar do Focco [onClick={() => { setAviso(null); setJanela('focco'); }}] | ContasAReceberTela.tsx:567 | disabled={semLeitura} | ContasAReceberTela.tsx:178 |
| aviso ou selo | Não foi possível ler as contas a receber ( ). | ContasAReceberTela.tsx:574 | lida?.erro | ContasAReceberTela.tsx:199 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ContasAReceberTela.tsx:574 | lida?.erro | ContasAReceberTela.tsx:199 |
| aviso ou selo | <Faixa tom={aviso.tom}> | ContasAReceberTela.tsx:575 | aviso && aviso.texto | ContasAReceberTela.tsx:200 |
| aviso ou selo | conta(s) de órgão público sem aceite há mais de dias. Cobre o aceite e anote o dia na conta. | ContasAReceberTela.tsx:577 | !semLeitura && resumo.semAceite > 0 | ContasAReceberTela.tsx:203 |
| botão ou clique | Botao: Ver as sem aceite [onClick={() => setMostrar('semaceite')}] | ContasAReceberTela.tsx:577 | !semLeitura && resumo.semAceite > 0 | ContasAReceberTela.tsx:203 |
| aviso ou selo | nota(s) informada(s) nas OPs ainda não têm o XML guardado: enquanto isso não há conta a receber delas. | ContasAReceberTela.tsx:580 | lido && lido.sem_xml.total > 0 | ContasAReceberTela.tsx:206 |
| botão ou clique | Botao: Ver quais [onClick={() => setJanela('semxml')}] | ContasAReceberTela.tsx:580 | lido && lido.sem_xml.total > 0 | ContasAReceberTela.tsx:206 |
| campo | input "Cliente, CNPJ, nota, conta…" | ContasAReceberTela.tsx:592 | sempre | ContasAReceberTela.tsx:187 |
| campo | select "Mostrar" | ContasAReceberTela.tsx:593 | sempre | ContasAReceberTela.tsx:188 |
| campo | select "Quem recebe" | ContasAReceberTela.tsx:599 | sempre | ContasAReceberTela.tsx:194 |
| aviso ou selo | Mostrando as primeiras de . Use a busca; a planilha leva todas. | ContasAReceberTela.tsx:612 | filtradas.length > LIMITE_NA_TELA | ContasAReceberTela.tsx:169 |
| aviso ou selo | Não foi possível conferir os meses fechados: a marca de mês fechado não aparece (a trava continua valendo ao … | ContasAReceberTela.tsx:614 | fechamentos.erro | ContasAReceberTela.tsx:201 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ContasAReceberTela.tsx:614 | fechamentos.erro | ContasAReceberTela.tsx:201 |
| coluna | Conta | ContasAReceberTela.tsx:617 | sempre | ContasAReceberTela.tsx:228 |
| coluna | Cliente | ContasAReceberTela.tsx:617 | sempre | ContasAReceberTela.tsx:228 |
| coluna | Nota | ContasAReceberTela.tsx:617 | sempre | ContasAReceberTela.tsx:228 |
| coluna | Empresa | ContasAReceberTela.tsx:617 | sempre | ContasAReceberTela.tsx:228 |
| coluna | Vencimento | ContasAReceberTela.tsx:617 | sempre | ContasAReceberTela.tsx:228 |
| coluna | Situação | ContasAReceberTela.tsx:617 | sempre | ContasAReceberTela.tsx:228 |
| coluna | Falta receber | ContasAReceberTela.tsx:617 | sempre | ContasAReceberTela.tsx:228 |
| coluna | Ações | ContasAReceberTela.tsx:617 | sempre | ContasAReceberTela.tsx:228 |
| aviso ou selo | XML guardado | ContasAReceberTela.tsx:623 | t.xml_guardado && aberta(t) | ContasAReceberTela.tsx:234 |
| aviso ou selo | <Selo familia={seloDaConta(t, hoje).familia} ponto={false}> | ContasAReceberTela.tsx:626 | sempre | ContasAReceberTela.tsx:237 |
| aviso ou selo | <Selo familia="erro" ponto={false}> | ContasAReceberTela.tsx:626 | t.situacao !== 'cancelado' && noMesFechado(mesDaContaAReceber(t), t.criado_em, fechamentos.lista)?.chegouDepois | ContasAReceberTela.tsx:237 |
| botão ou clique | Botao: Abrir… [onClick={() => { setAviso(null); setAberto(t.id); }}] | ContasAReceberTela.tsx:628 | sempre | ContasAReceberTela.tsx:239 |
| janela ou peça | JanelaDaConta: [onClose={() => setAberto(null)}] | ContasAReceberTela.tsx:637 | contaAberta | ContasAReceberTela.tsx:155 |
| janela ou peça | JanelaDeLancar: [onClose={() => setJanela(null)}] | ContasAReceberTela.tsx:639 | janela === 'lancar' | ContasAReceberTela.tsx:252 |
| janela ou peça | JanelaDosPrazos: [onClose={() => setJanela(null)}] | ContasAReceberTela.tsx:640 | janela === 'prazos' && !prazoEmEdicao | ContasAReceberTela.tsx:253 |
| janela ou peça | JanelaDoPrazo: [onClose={() => setPrazoEmEdicao(null)}] | ContasAReceberTela.tsx:641 | prazoEmEdicao | ContasAReceberTela.tsx:254 |
| janela ou peça | JanelaSemXml: [onClose={() => setJanela(null)}] | ContasAReceberTela.tsx:642 | janela === 'semxml' && lido | ContasAReceberTela.tsx:255 |
| janela ou peça | JanelaDaCargaDoFocco: [onClose={() => setJanela(null)}] | ContasAReceberTela.tsx:643 | janela === 'focco' | ContasAReceberTela.tsx:256 |

## src/BorderosTela.tsx (66)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela ou peça | Janela: Monte o borderô com as contas que vão ao banco, leve a relação e, quando o dinheiro cair, confirme o … | BorderosTela.tsx:49 | sempre | BorderosTela.tsx:50 |
| botão ou clique | Botao: Fechar [onClick={() => onPasso(null)}] | BorderosTela.tsx:50 | sempre | BorderosTela.tsx:51 |
| botão ou clique | Botao: Novo borderô [onClick={() => onPasso({ modo: 'novo' })}] | BorderosTela.tsx:50 | sempre | BorderosTela.tsx:51 |
| aviso ou selo | Não foi possível ler os borderôs ( ). | BorderosTela.tsx:52 | lida?.erro | BorderosTela.tsx:53 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | BorderosTela.tsx:52 | lida?.erro | BorderosTela.tsx:53 |
| coluna | Borderô | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro | BorderosTela.tsx:56 |
| coluna | Empresa | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro | BorderosTela.tsx:56 |
| coluna | Banco | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro | BorderosTela.tsx:56 |
| coluna | Situação | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro | BorderosTela.tsx:56 |
| coluna | Contas | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro | BorderosTela.tsx:56 |
| coluna | Valor | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro | BorderosTela.tsx:56 |
| coluna | Ações | BorderosTela.tsx:55 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro | BorderosTela.tsx:56 |
| aviso ou selo | <Selo familia={familiaDaSituacao(b.situacao)} ponto={false}> | BorderosTela.tsx:61 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro | BorderosTela.tsx:62 |
| botão ou clique | Botao: Abrir… [onClick={() => onPasso({ modo: 'ver', id: b.id })}] | BorderosTela.tsx:64 | NÃO (!lida) E NÃO (!lida.erro && !lista.length) E !lida.erro | BorderosTela.tsx:65 |
| janela ou peça | Janela: Observação (opcional) Escolha a empresa que vai antecipar: cada borderô é de um CNPJ só. Nenhuma cont… | BorderosTela.tsx:107 | sempre | BorderosTela.tsx:108 |
| botão ou clique | Botao: Voltar [onClick={voltar}] | BorderosTela.tsx:108 | sempre | BorderosTela.tsx:109 |
| botão ou clique | Botao: Gravando… Incluir as marcadas Montar o borderô [onClick={gravar}] | BorderosTela.tsx:108 | disabled={ocupado} | BorderosTela.tsx:109 |
| aba ou filtro | Chips {OPCOES_DE_EMPRESA.map(o => ({ id: o.valor, rotulo: o.rotulo }))} | BorderosTela.tsx:110 | !incluirEm | BorderosTela.tsx:111 |
| campo | CampoContaDoBanco "crb-conta" | BorderosTela.tsx:112 | !incluirEm E empresa | BorderosTela.tsx:113 |
| campo | input "crb-obs" | BorderosTela.tsx:113 | !incluirEm E empresa | BorderosTela.tsx:114 |
| aviso ou selo | <Faixa tom="erro"> | BorderosTela.tsx:116 | erro | BorderosTela.tsx:117 |
| coluna | (sem texto) | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) | BorderosTela.tsx:121 |
| campo | input "Marcar todas" | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) | BorderosTela.tsx:121 |
| coluna | Cliente | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) | BorderosTela.tsx:121 |
| coluna | Nota | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) | BorderosTela.tsx:121 |
| coluna | Vencimento | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) | BorderosTela.tsx:121 |
| coluna | A receber | BorderosTela.tsx:120 | NÃO (!empresa) E NÃO (!elegiveis.length) | BorderosTela.tsx:121 |
| campo | input {`Incluir ${t.numero}`} | BorderosTela.tsx:123 | NÃO (!empresa) E NÃO (!elegiveis.length) | BorderosTela.tsx:124 |
| aviso ou selo | <Selo key={a} familia="erro" ponto={false}> | BorderosTela.tsx:125 | NÃO (!empresa) E NÃO (!elegiveis.length) | BorderosTela.tsx:126 |
| aviso ou selo | conta(s) marcada(s) de órgão público ainda sem aceite: o banco pode recusar. | BorderosTela.tsx:133 | semAceite > 0 | BorderosTela.tsx:134 |
| pergunta | pergunta | BorderosTela.tsx:160 | sempre | BorderosTela.tsx:161 |
| pergunta | `Tirar a conta ${numero} do borderô ${b.numero}?` | BorderosTela.tsx:167 | sempre | BorderosTela.tsx:168 |
| janela ou peça | Janela: Não foi possível ler o borderô ( ). Lendo… Este borderô não foi encontrado. Empresa Situação Contas c… | BorderosTela.tsx:175 | sempre | BorderosTela.tsx:176 |
| botão ou clique | Botao: Todos os borderôs [onClick={() => onPasso({ modo: 'lista' })}] | BorderosTela.tsx:176 | sempre | BorderosTela.tsx:178 |
| botão ou clique | Botao: Fechar [onClick={() => onPasso(null)}] | BorderosTela.tsx:176 | sempre | BorderosTela.tsx:178 |
| aviso ou selo | Não foi possível ler o borderô ( ). | BorderosTela.tsx:177 | lida?.erro | BorderosTela.tsx:179 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | BorderosTela.tsx:177 | lida?.erro | BorderosTela.tsx:179 |
| aviso ou selo | <Faixa tom="erro"> | BorderosTela.tsx:178 | erro | BorderosTela.tsx:117 |
| aviso ou selo | Este borderô não foi encontrado. | BorderosTela.tsx:179 | NÃO (!lida) E !lida.erro && !b | BorderosTela.tsx:181 |
| aviso ou selo | <Selo familia={familiaDaSituacao(b.situacao)} ponto={false}> | BorderosTela.tsx:183 | NÃO (!lida) E NÃO (!lida.erro && !b) E b | BorderosTela.tsx:62 |
| aviso ou selo | conta(s) de órgão público ainda sem aceite: o banco pode recusar. | BorderosTela.tsx:193 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E semAceite > 0 | BorderosTela.tsx:193 |
| botão ou clique | Botao: Baixar planilha para o banco [onClick={() => baixarPlanilha(`Bordero_${b.numero}`, planilhaDoBord…] | BorderosTela.tsx:195 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E disabled={!itens.length} | BorderosTela.tsx:196 |
| impressão ou planilha | baixarPlanilha | BorderosTela.tsx:195 | NÃO (!lida) E NÃO (!lida.erro && !b) E b | BorderosTela.tsx:196 |
| botão ou clique | Botao: Confirmar o crédito… [onClick={() => { setErro(''); setCreditando(true); }}] | BorderosTela.tsx:197 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' E disabled={!itens.length \|\| ocupado} | BorderosTela.tsx:195 |
| botão ou clique | Botao: Incluir contas… [onClick={() => onPasso({ modo: 'novo', incluirEm: b })}] | BorderosTela.tsx:198 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' E disabled={ocupado} | BorderosTela.tsx:198 |
| botão ou clique | Botao: Cancelar o borderô [onClick={() => comMotivo('cancelar', `Por que cancelar o borderô ${…] | BorderosTela.tsx:199 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' E disabled={ocupado} | BorderosTela.tsx:199 |
| botão ou clique | Botao: Desfazer o crédito [onClick={() => comMotivo('desfazer', `Por que desfazer o crédito do…] | BorderosTela.tsx:201 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'creditado' E disabled={ocupado} | BorderosTela.tsx:201 |
| coluna | Conta | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b | BorderosTela.tsx:204 |
| coluna | Cliente | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b | BorderosTela.tsx:204 |
| coluna | Nota | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b | BorderosTela.tsx:204 |
| coluna | Vencimento | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b | BorderosTela.tsx:204 |
| coluna | creditado Valor A receber | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b | BorderosTela.tsx:204 |
| coluna | Caiu | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'creditado' | BorderosTela.tsx:204 |
| coluna | Custo | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'creditado' | BorderosTela.tsx:204 |
| coluna | Ações | BorderosTela.tsx:204 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' | BorderosTela.tsx:204 |
| aviso ou selo | Tire do borderô | BorderosTela.tsx:210 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E problema | BorderosTela.tsx:210 |
| aviso ou selo | Saiu da antecipação | BorderosTela.tsx:211 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'creditado' && !i.neste | BorderosTela.tsx:211 |
| aviso ou selo | Recebida | BorderosTela.tsx:212 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E i.situacao === 'recebido' | BorderosTela.tsx:212 |
| botão ou clique | Botao: Tirar [onClick={() => tirar(i.titulo_id, i.numero)}] | BorderosTela.tsx:217 | NÃO (!lida) E NÃO (!lida.erro && !b) E b E b.situacao === 'montado' E disabled={ocupado} | BorderosTela.tsx:217 |
| janela ou peça | JanelaDoCredito: [onClose={() => setCreditando(false)}] | BorderosTela.tsx:231 | creditando && b | BorderosTela.tsx:230 |
| janela ou peça | Janela: Total das contas: . Informe o que caiu na conta, já sem a taxa e os impostos do banco: o custo é divi… | BorderosTela.tsx:256 | sempre | BorderosTela.tsx:255 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | BorderosTela.tsx:257 | sempre | BorderosTela.tsx:256 |
| botão ou clique | Botao: Gravando… Confirmar o crédito [onClick={gravar}] | BorderosTela.tsx:257 | disabled={ocupado} | BorderosTela.tsx:256 |
| aviso ou selo | <Faixa tom="erro"> | BorderosTela.tsx:259 | (aviso \|\| erro) | BorderosTela.tsx:258 |
| campo | input "crb-dia" | BorderosTela.tsx:261 | sempre | BorderosTela.tsx:260 |
| campo | CampoMoeda "crb-liquido" | BorderosTela.tsx:262 | sempre | BorderosTela.tsx:261 |

## src/JanelaDoReceber.tsx (5)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | JanelaDoReceber.tsx:12 | sempre | FiscalPecasVn.tsx:15 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | JanelaDoReceber.tsx:14 | sempre | FiscalPecasVn.tsx:15 |
| aviso ou selo | Não foi possível ler as contas bancárias ( ). | JanelaDoReceber.tsx:28 | contas.erro | JanelaDoReceber.tsx:21 |
| aviso ou selo | Nenhuma conta bancária ativa da cadastrada (Financeiro › Conciliação bancária › Contas bancárias). | JanelaDoReceber.tsx:29 | !contas.erro && !daEmpresa.length | JanelaDoReceber.tsx:22 |
| campo | select {id} | JanelaDoReceber.tsx:31 | disabled={!daEmpresa.length} | JanelaDoReceber.tsx:24 |

