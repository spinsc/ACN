# Inventário: etapa 20, Financeiro (primeira fatia: a moldura com as quinze abas e Centros de custo)

**Só desta fatia:** `FinanceiroTab`, `CentroCustoPainel`, `CentroCustoFechamentoTela`.
**Compartilhados que ela mexe:** `CentroCustoFicha` (Compras › Centros de custo e Admin), `CentroCustoShared` e `CentroCustoLancamento` (as janelas de despesa, medição e correção), `CentroCustoUso` (Compras sem centro), `DespesaAnexos`.
**Telas em que aparecem:** `#/financeiro` (a aba de partida); as janelas também em Compras e no Admin.

Feito sobre `origin/main` 05e70c61, antes de mexer.

## src/FinanceiroTab.tsx (58)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(contar, 60000) | FinanceiroTab.tsx:73 | sempre |  |
| atualização periódica | intervaloVisivel(contar, 60000) | FinanceiroTab.tsx:81 | sempre |  |
| chega de fora | EVENTO_PENDENCIAS | FinanceiroTab.tsx:84 | sempre |  |
| aba ou filtro | Abas {[ { id: 'pendencias', rotulo: 'Pendências', icone: mdiClipboardCheckOutline, contagem: pend?.total \|\|… | FinanceiroTab.tsx:89 | sempre |  |
| botão ou clique | div: Gerenciar Centros de Custo Fechar [onClick={e => { if (e.target === e.currentTarget) fechar(); }}] | FinanceiroTab.tsx:134 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={fechar}] | FinanceiroTab.tsx:145 | sempre |  |
| botão ou clique | div: Compras — lançamento(s) · Total: Nenhuma compra neste centro de custo. Nº Pedido Descrição Fornecedor St… | FinanceiroTab.tsx:171 | sempre |  |
| coluna | (sem texto) | FinanceiroTab.tsx:190 | NÃO (compras.length === 0) |  |
| aviso ou selo | Medição | FinanceiroTab.tsx:235 | NÃO (compras.length === 0) E p.despesaAvulsa E NÃO (p.parcelado) E p.despesa_pai_id |  |
| aviso ou selo | Conta paga | FinanceiroTab.tsx:238 | NÃO (compras.length === 0) E p.despesaAvulsa E NÃO (p.parcelado) E NÃO (p.despesa_pai_id) E p.titulo_id |  |
| aviso ou selo | Despesa avulsa | FinanceiroTab.tsx:240 | NÃO (compras.length === 0) E p.despesaAvulsa E NÃO (p.parcelado) E NÃO (p.despesa_pai_id) E NÃO (p.titulo_id) |  |
| botão ou clique | Botao: + Medição [onClick={() => setModalMedicao(p)}] | FinanceiroTab.tsx:251 | NÃO (compras.length === 0) E p.despesaAvulsa E p.parcelado |  |
| botão ou clique | Botao: Editar [onClick={() => setModalEditar(p)}] | FinanceiroTab.tsx:256 | NÃO (compras.length === 0) E p.despesaAvulsa E podeEditarLancamento(currentUser) && !p.titulo_id |  |
| aviso ou selo | — | FinanceiroTab.tsx:269 | NÃO (compras.length === 0) E NÃO (p.despesaAvulsa) |  |
| botão ou clique | Botao: "Imprimir Ordem de Compra" [onClick={() => imprimirOrdemCompra(p as PedidoCompra)}] | FinanceiroTab.tsx:274 | NÃO (compras.length === 0) E NÃO (p.despesaAvulsa) E p.numero_oc |  |
| impressão ou planilha | imprimirOrdemCompra | FinanceiroTab.tsx:274 | NÃO (compras.length === 0) E NÃO (p.despesaAvulsa) E p.numero_oc |  |
| botão ou clique | Botao: Editar [onClick={() => setModalPedido(p)}] | FinanceiroTab.tsx:290 | NÃO (compras.length === 0) E NÃO (p.despesaAvulsa) E podeEditarLancamento(currentUser) |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FinanceiroTab.tsx:312 | sempre |  |
| janela ou peça | ModalLancarMedicao: [onClose={() => setModalMedicao(null)}] | FinanceiroTab.tsx:316 | modalMedicao |  |
| janela ou peça | ModalEditarLancamento: [onClose={() => setModalEditar(null)}] | FinanceiroTab.tsx:321 | modalEditar |  |
| janela ou peça | ModalEditarPedidoCompra: [onClose={() => setModalPedido(null)}] | FinanceiroTab.tsx:329 | modalPedido |  |
| botão ou clique | tr: — — — — — pago Pago pelos títulos em pago NF · pago em · ver Pague pelos títulos das notas nas Contas a p… | FinanceiroTab.tsx:354 | sempre |  |
| aviso ou selo | <Selo familia={st.familia} ponto={false}> | FinanceiroTab.tsx:360 | sempre |  |
| link | ver | FinanceiroTab.tsx:369 | NÃO (!f.recebimento_confirmado) E NÃO (f.status_faturamento === 'pago' && f.pago_por_titulos_em) E f.status_faturamento === 'pago' E f.nf_fornecedor_url |  |
| aviso ou selo | Esta lista ficou só para consulta: a compra se paga pelos títulos das notas de entrada, nas Contas a pagar, e… | FinanceiroTab.tsx:386 | sempre |  |
| botão ou clique | Botao: Abrir as Contas a pagar [onClick={aoAbrirContas}] | FinanceiroTab.tsx:386 | aoAbrirContas |  |
| campo | select "Situação do faturamento" | FinanceiroTab.tsx:391 | sempre |  |
| coluna | (sem texto) | FinanceiroTab.tsx:406 | NÃO (filtrados.length === 0) |  |
| link e endereço | useAbaNoEndereco({ tela: 'financeiro', permitida: a => (a === 'conciliacao' ? podeVerSaldos(currentUser) : (a… | FinanceiroTab.tsx:431 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'centros', chave: 'mes', padrao: String(now.getMonth() + 1).pa… | FinanceiroTab.tsx:448 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'centros', chave: 'ano', padrao: String(now.getFullYear()), va… | FinanceiroTab.tsx:449 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'centros', chave: 'etapa', padrao: '', validar: v => ETAPAS_CO… | FinanceiroTab.tsx:450 | sempre |  |
| chega de fora | abrir(window.__acnDeepLink) | FinanceiroTab.tsx:511 | sempre |  |
| chega de fora | 'acn:abrir-registro' | FinanceiroTab.tsx:513 | sempre |  |
| aviso ou selo | O pedido de pagamento de serviço de terceiro não nasce mais aqui: ele chega como cartão na aba Pagamentos de … | FinanceiroTab.tsx:711 | se abaFin === 'demandas' |  |
| botão ou clique | Botao: Abrir Pagamentos de terceiros [onClick={() => setAbaFin('pagamentos')}] | FinanceiroTab.tsx:711 | se abaFin === 'demandas' |  |
| impressão ou planilha | baixarPlanilha | FinanceiroTab.tsx:731 | sempre |  |
| mensagem | 'Não foi possível gerar a planilha: ' + (e?.message \|\| e) | FinanceiroTab.tsx:740 | sempre |  |
| botão ou clique | Botao: Gerenciar Centros [onClick={() => setModalCentros(true)}] | FinanceiroTab.tsx:764 | isAdmin |  |
| botão ou clique | Botao: Fechamento do mês [onClick={() => setModalFechamento(true)}] | FinanceiroTab.tsx:766 | sempre |  |
| botão ou clique | Botao: "Atualizar" [onClick={carregar}] | FinanceiroTab.tsx:767 | sempre |  |
| aviso ou selo | está fechado ` (por ${f.fechado_por_nome}, em ${new Date(f.fechado_em).toLocaleDateString('pt-BR')})` : despe… | FinanceiroTab.tsx:777 | f |  |
| campo | select "Mês" | FinanceiroTab.tsx:786 | sempre |  |
| campo | select "Ano" | FinanceiroTab.tsx:792 | sempre |  |
| campo | select "Etapa da compra" | FinanceiroTab.tsx:796 | sempre |  |
| aviso ou selo | Não foi possível ler o Financeiro ( ). Isso não quer dizer que não haja compras ou despesas. Os números abaix… | FinanceiroTab.tsx:816 | erroCarga |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FinanceiroTab.tsx:816 | erroCarga |  |
| botão ou clique | Botao: Exportar para Excel [onClick={exportarConsolidado}] | FinanceiroTab.tsx:869 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E disabled={listacentros.length === 0} |  |
| coluna | (sem texto) | FinanceiroTab.tsx:881 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) |  |
| botão ou clique | tr: Sem centro de custo alocado Ver [onClick={() => (c.centroId ? setPainelCentro(c.centroId) : setModal…] | FinanceiroTab.tsx:891 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) |  |
| aviso ou selo | <Selo familia="ok" ponto={false}> | FinanceiroTab.tsx:908 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) E recebidas > 0 |  |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FinanceiroTab.tsx:911 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) E pend > 0 |  |
| botão ou clique | Botao: Ver [onClick={e => { e.stopPropagation(); setModalCompras({ centro: { no…] | FinanceiroTab.tsx:914 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) |  |
| janela ou peça | ModalCentros: [onClose={() => setModalCentros(false)}] | FinanceiroTab.tsx:939 | modalCentros |  |
| janela ou peça | ModalFechamentoMes: [onClose={() => setModalFechamento(false)}] | FinanceiroTab.tsx:946 | modalFechamento |  |
| janela ou peça | ModalComprasSemCentro: [onClose={() => setSemCentroAberto(false)}] | FinanceiroTab.tsx:948 | semCentroAberto |  |
| janela ou peça | PainelCentroCusto: [onClose={() => setPainelCentro(null)}] | FinanceiroTab.tsx:951 | painelCentro |  |
| janela ou peça | ModalComprasCentro: [onClose={() => setModalCompras(null)}] | FinanceiroTab.tsx:961 | modalCompras |  |

## src/CentroCustoPainel.tsx (67)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | pt-BR % do orçamento usado | CentroCustoPainel.tsx:419 | NÃO (s.pct == null) |  |
| mensagem | 'Só Admin e gerentes enviam o resumo do centro.' | CentroCustoPainel.tsx:528 | se !podeEnviar |  |
| mensagem | `O centro ${centro.codigo} não tem responsável cadastrado. Cadastre na ficha do centro (Admin › Centros de Cu… | CentroCustoPainel.tsx:530 | se !para |  |
| mensagem | `O e-mail do responsável do centro ${centro.codigo} (“${para}”) não parece válido. Corrija na ficha do centro… | CentroCustoPainel.tsx:531 | se !EMAIL_VALIDO.test(para) |  |
| mensagem | 'O e-mail do sistema ainda não está configurado (Admin › Config. Email). Nada foi enviado.' | CentroCustoPainel.tsx:534 | se (await smtpConfigurado()) === false |  |
| pergunta | `Enviar o resumo de ${MESES[mes - 1].toLowerCase()} de ${ano} do centro ${centro.codigo} — ${centro.nome} par… | CentroCustoPainel.tsx:536 | sempre |  |
| mensagem | `Não foi possível enviar o resumo: ${String(motivo \|\| error?.message \|\| 'erro desconhecido').replace(/[.\… | CentroCustoPainel.tsx:543 | se error \|\| data?.error |  |
| mensagem | `Resumo de ${MESES[mes - 1].toLowerCase()} enviado para ${nomeDest}.` | CentroCustoPainel.tsx:546 | sempre |  |
| mensagem | `Não foi possível enviar o resumo: ${e?.message \|\| e}. Nada foi enviado.` | CentroCustoPainel.tsx:548 | sempre |  |
| impressão ou planilha | baixarPlanilha | CentroCustoPainel.tsx:556 | sempre |  |
| mensagem | 'Não foi possível gerar a planilha: ' + (e?.message \|\| e) | CentroCustoPainel.tsx:558 | sempre |  |
| botão ou clique | div: — Responsável: Só agrupa Fora da vigência Inativo soma_filhos Orçamento = soma dos filhos Voltar para Mê… | CentroCustoPainel.tsx:563 | sempre |  |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | CentroCustoPainel.tsx:572 | centro.empresa |  |
| aviso ou selo | Só agrupa | CentroCustoPainel.tsx:573 | centro.recebe_lancamento === false |  |
| aviso ou selo | Fora da vigência | CentroCustoPainel.tsx:574 | foraDaVigencia(centro) |  |
| aviso ou selo | Inativo | CentroCustoPainel.tsx:575 | !centro.ativo |  |
| aviso ou selo | Orçamento = soma dos filhos | CentroCustoPainel.tsx:576 | centro.orcamento_modo === 'soma_filhos' |  |
| botão ou clique | Botao: Voltar para [onClick={() => setAtualId(pai.id)}] | CentroCustoPainel.tsx:579 | pai |  |
| campo | select "Ano do painel" | CentroCustoPainel.tsx:580 | sempre |  |
| campo | select "Mês do painel" | CentroCustoPainel.tsx:583 | sempre |  |
| aviso ou selo | Mês fechado | CentroCustoPainel.tsx:586 | fechamentoVigente(fechamentos, { ano, mes }) |  |
| aviso ou selo | Não foi possível ler os lançamentos: . | CentroCustoPainel.tsx:590 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(t => t + 1)}] | CentroCustoPainel.tsx:590 | erro |  |
| aviso ou selo | O consumo de passou do orçamento: de ( %). O sistema só avisa — nada é bloqueado. | CentroCustoPainel.tsx:594 | calc && sMes && sAno E faixaMes === 'estouro' |  |
| aviso ou selo | O consumo de chegou a % do orçamento: de . | CentroCustoPainel.tsx:595 | calc && sMes && sAno E faixaMes === 'atencao' |  |
| aviso ou selo | O consumo do ano passou do orçamento: de ( %). | CentroCustoPainel.tsx:596 | calc && sMes && sAno E faixaAno === 'estouro' |  |
| aviso ou selo | O consumo do ano chegou a % do orçamento. | CentroCustoPainel.tsx:597 | calc && sMes && sAno E faixaAno === 'atencao' |  |
| aviso ou selo | Ainda não há pagamento de compra registrado neste centro em . Por isso as compras aprovadas aparecem como com… | CentroCustoPainel.tsx:598 | calc && sMes && sAno E nenhumPagamento |  |
| aviso ou selo | Este centro não tem orçamento em : os valores abaixo são só o que foi gasto, sem saldo nem alerta. O orçament… | CentroCustoPainel.tsx:599 | calc && sMes && sAno E !calc.temOrcamento |  |
| coluna | Período | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp |  |
| coluna | Realizado | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp |  |
| coluna | Comprometido | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp |  |
| coluna | Total gasto | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp |  |
| coluna | Variação | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp |  |
| coluna | Mês | CentroCustoPainel.tsx:644 | calc && sMes && sAno |  |
| coluna | Orçado | CentroCustoPainel.tsx:644 | calc && sMes && sAno |  |
| coluna | Realizado | CentroCustoPainel.tsx:644 | calc && sMes && sAno |  |
| coluna | Comprometido | CentroCustoPainel.tsx:644 | calc && sMes && sAno |  |
| coluna | Saldo | CentroCustoPainel.tsx:644 | calc && sMes && sAno |  |
| coluna | Uso | CentroCustoPainel.tsx:644 | calc && sMes && sAno |  |
| aviso ou selo | pt-BR % | CentroCustoPainel.tsx:656 | calc && sMes && sAno E NÃO (s.pct == null) |  |
| coluna | Centro | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 |  |
| coluna | Orçado | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 |  |
| coluna | Realizado | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 |  |
| coluna | Comprometido | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 |  |
| coluna | Saldo | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 |  |
| coluna | Uso | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 |  |
| coluna | (sem texto) | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 |  |
| aviso ou selo | pt-BR % | CentroCustoPainel.tsx:686 | calc && sMes && sAno E filhos.length > 0 E NÃO (s.pct == null) |  |
| botão ou clique | Botao: {`Abrir o painel de ${f.codigo}`} [onClick={() => setAtualId(f.id)}] | CentroCustoPainel.tsx:687 | calc && sMes && sAno E filhos.length > 0 |  |
| coluna | OP | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) |  |
| coluna | Compras | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) |  |
| coluna | Realizado | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) |  |
| coluna | Comprometido | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) |  |
| coluna | Total gasto | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) |  |
| coluna | (sem texto) | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) |  |
| botão ou clique | Botao: {`Abrir a OP ${numeroDaOp(o.rotulo)}`} [onClick={() => abrirVinculo({ tipo: 'op', id: o.opId, descrica… | CentroCustoPainel.tsx:740 | calc && sMes && sAno E NÃO (porOp.length === 0) |  |
| coluna | Data | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) |  |
| coluna | Centro | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) E filhos.length > 0 |  |
| coluna | Lançamento | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) |  |
| coluna | Situação | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) |  |
| coluna | Valor | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) |  |
| aviso ou selo | <Selo familia={situacaoDoItem(it).familia} ponto={false}> | CentroCustoPainel.tsx:762 | calc && sMes && sAno E NÃO (ultimos.length === 0) |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CentroCustoPainel.tsx:781 | sempre |  |
| botão ou clique | Botao: Ver compras e despesas [onClick={() => onVerLancamentos(centro)}] | CentroCustoPainel.tsx:782 | onVerLancamentos |  |
| botão ou clique | Botao: Exportar para Excel [onClick={exportar}] | CentroCustoPainel.tsx:783 | calc |  |
| botão ou clique | Botao: Enviando… Enviar resumo [onClick={enviarResumo}] | CentroCustoPainel.tsx:784 | calc E disabled={enviando \|\| !podeEnviar} |  |

## src/CentroCustoFechamentoTela.tsx (31)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Só Admin e gerentes fecham o mês.' | CentroCustoFechamentoTela.tsx:45 | se !podeFecharMes(currentUser) |  |
| mensagem | `Não foi possível conferir os números de ${nome}: ${e?.message \|\| e}. O mês não foi fechado.` | CentroCustoFechamentoTela.tsx:53 | sempre |  |
| pergunta | texto | CentroCustoFechamentoTela.tsx:66 | sempre |  |
| mensagem | `${nome} já estava fechado (outra pessoa fechou ao mesmo tempo).` | CentroCustoFechamentoTela.tsx:70 | se error E se /23505\|duplicate\|unique/i.test(`${error.code} ${error.message}`) |  |
| mensagem | 'Não foi possível fechar o mês: ' + error.message | CentroCustoFechamentoTela.tsx:71 | se error |  |
| mensagem | `${nome} fechado.` | CentroCustoFechamentoTela.tsx:74 | sempre |  |
| mensagem | 'Só o Admin reabre um mês fechado.' | CentroCustoFechamentoTela.tsx:80 | se !podeReabrirMes(currentUser) |  |
| pergunta | `Reabrir ${nome}?\n\nExplique o motivo: fica registrado com o seu nome e a hora.` | CentroCustoFechamentoTela.tsx:82 | sempre |  |
| mensagem | 'Informe o motivo da reabertura. O mês continua fechado.' | CentroCustoFechamentoTela.tsx:84 | se !motivo.trim() |  |
| mensagem | 'Não foi possível reabrir o mês: ' + error.message | CentroCustoFechamentoTela.tsx:89 | se error |  |
| mensagem | `${nome} já tinha sido reaberto por outra pessoa.` | CentroCustoFechamentoTela.tsx:90 | se !data?.length |  |
| mensagem | `${nome} reaberto.` | CentroCustoFechamentoTela.tsx:92 | sempre |  |
| botão ou clique | div: Fechamento do mês Fechar o mês trava , no Financeiro: as despesas avulsas (criar, editar, excluir, mediç… | CentroCustoFechamentoTela.tsx:98 | sempre |  |
| aviso ou selo | Não foi possível ler os fechamentos: . | CentroCustoFechamentoTela.tsx:107 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CentroCustoFechamentoTela.tsx:107 | erro |  |
| aviso ou selo | Só Admin e gerentes fecham o mês; você pode olhar a situação de cada um. | CentroCustoFechamentoTela.tsx:108 | !pFecha |  |
| campo | select "Ano do fechamento" | CentroCustoFechamentoTela.tsx:110 | sempre |  |
| coluna | Mês | CentroCustoFechamentoTela.tsx:117 | NÃO (carregando && !lista.length) |  |
| coluna | Situação | CentroCustoFechamentoTela.tsx:117 | NÃO (carregando && !lista.length) |  |
| coluna | Fechado por | CentroCustoFechamentoTela.tsx:117 | NÃO (carregando && !lista.length) |  |
| coluna | (sem texto) | CentroCustoFechamentoTela.tsx:117 | NÃO (carregando && !lista.length) |  |
| aviso ou selo | Fechado | CentroCustoFechamentoTela.tsx:127 | NÃO (carregando && !lista.length) E f |  |
| aviso ou selo | Ainda não começou | CentroCustoFechamentoTela.tsx:128 | NÃO (carregando && !lista.length) E NÃO (f) E aindaNaoComecou(m) |  |
| aviso ou selo | Aberto | CentroCustoFechamentoTela.tsx:129 | NÃO (carregando && !lista.length) E NÃO (f) E NÃO (aindaNaoComecou(m)) |  |
| botão ou clique | Botao: Reabrir o mês [onClick={() => reabrir(f)}] | CentroCustoFechamentoTela.tsx:136 | NÃO (carregando && !lista.length) E f E disabled={!pReabre \|\| ocupado != null} |  |
| botão ou clique | Botao: Conferindo… Fechar o mês [onClick={() => fechar(m)}] | CentroCustoFechamentoTela.tsx:137 | NÃO (carregando && !lista.length) E NÃO (f) E disabled={!pFecha \|\| aindaNaoComecou(m) \|\| ocupado != null} |  |
| coluna | Mês | CentroCustoFechamentoTela.tsx:153 | doAno.some(f => f.reaberto_em) |  |
| coluna | Fechado | CentroCustoFechamentoTela.tsx:153 | doAno.some(f => f.reaberto_em) |  |
| coluna | Reaberto | CentroCustoFechamentoTela.tsx:153 | doAno.some(f => f.reaberto_em) |  |
| coluna | Motivo | CentroCustoFechamentoTela.tsx:153 | doAno.some(f => f.reaberto_em) |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CentroCustoFechamentoTela.tsx:169 | disabled={ocupado != null} |  |

## src/CentroCustoFicha.tsx (75)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível ' + (c.ativo ? 'desativar' : 'ativar') + ' o centro: ' + error.message | CentroCustoFicha.tsx:122 | se error |  |
| mensagem | 'Não foi possível salvar a regra: ' + error.message | CentroCustoFicha.tsx:132 | se error |  |
| mensagem | v ? 'Agora toda solicitação de compra exige o centro de custo.' : 'O centro de custo voltou a ser opcional na… | CentroCustoFicha.tsx:135 | sempre |  |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | CentroCustoFicha.tsx:146 | disabled={carregando} |  |
| botão ou clique | Botao: Tipos de centro [onClick={() => setTiposAberto(true)}] | CentroCustoFicha.tsx:147 | sempre |  |
| menu | "Despesas" | CentroCustoFicha.tsx:148 | sempre |  |
| item de menu | 'Categorias de despesa' | CentroCustoFicha.tsx:149 | sempre |  |
| botão ou clique | Botao: Novo centro de custo [onClick={() => setFicha({ centro: null })}] | CentroCustoFicha.tsx:151 | sempre |  |
| campo | input "Buscar por código, nome, responsável…" | CentroCustoFicha.tsx:166 | sempre |  |
| campo | select "Filtrar por tipo" | CentroCustoFicha.tsx:168 | sempre |  |
| campo | select "Ano do orçamento exibido na lista" | CentroCustoFicha.tsx:173 | sempre |  |
| aba ou filtro | Chips {[ { id: 'ativos', rotulo: 'Ativos' }, { id: 'inativos', rotulo: 'Inativos' }, { id: 'todos', rotulo: '… | CentroCustoFicha.tsx:176 | sempre |  |
| campo | input | CentroCustoFicha.tsx:184 | disabled={!podeMudarRegra \|\| salvandoRegra} |  |
| botão ou clique | Botao: Compras sem centro ` (${semCentro})` [onClick={() => setSemCentroAberto(true)}] | CentroCustoFicha.tsx:192 | sempre |  |
| aviso ou selo | Não foi possível ler os centros de custo: . | CentroCustoFicha.tsx:197 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CentroCustoFicha.tsx:197 | erro |  |
| aviso ou selo | Não foi possível ler as compras e despesas ( ): a coluna "% usado" ficou vazia. | CentroCustoFicha.tsx:198 | erroMov |  |
| coluna | Código | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Nome | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Tipo | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Empresa | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Responsável | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Vigência | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Orçamento | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | % usado | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Status | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | (sem texto) | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| aviso ou selo | Só agrupa | CentroCustoFicha.tsx:218 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) E c.recebe_lancamento === false |  |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | CentroCustoFicha.tsx:221 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) E tipoPorId[c.tipo_id] |  |
| aviso ou selo | Fora da vigência | CentroCustoFicha.tsx:226 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) E foraDaVigencia(c, hoje) |  |
| aviso ou selo | pt-BR % | CentroCustoFicha.tsx:237 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| aviso ou selo | Ativo Inativo | CentroCustoFicha.tsx:240 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| botão ou clique | Botao: Painel [onClick={() => setPainel(c.id)}] | CentroCustoFicha.tsx:243 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| botão ou clique | Botao: Editar [onClick={() => setFicha({ centro: c })}] | CentroCustoFicha.tsx:244 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| botão ou clique | Botao: {`Lançar despesa avulsa no centro ${c.codigo}`} [onClick={() => setModalDespesa(c)}] | CentroCustoFicha.tsx:245 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) E disabled={c.recebe_lancamento === false} |  |
| menu | menu ⋯ | CentroCustoFicha.tsx:248 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| item de menu | c.ativo ? 'Desativar centro' : 'Ativar centro' | CentroCustoFicha.tsx:248 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) |  |
| janela ou peça | FichaCentro: [onClose={() => setFicha(null)}] | CentroCustoFicha.tsx:263 | ficha |  |
| janela ou peça | ModalComprasSemCentro: [onClose={() => setSemCentroAberto(false)}] | CentroCustoFicha.tsx:266 | semCentroAberto |  |
| janela ou peça | PainelCentroCusto: [onClose={() => setPainel(null)}] | CentroCustoFicha.tsx:267 | painel |  |
| janela ou peça | TiposCentroModal: [onClose={() => setTiposAberto(false)}] | CentroCustoFicha.tsx:268 | tiposAberto |  |
| janela ou peça | ModalLancarDespesa: [onClose={() => setModalDespesa(null)}] | CentroCustoFicha.tsx:269 | modalDespesa |  |
| janela ou peça | ListaConfiguravelModal: [onClose={() => setCategoriasAberto(false)}] | CentroCustoFicha.tsx:270 | categoriasAberto |  |
| mensagem | 'Digite o valor anual (ex.: 120.000,00) para dividir pelos 12 meses.' | CentroCustoFicha.tsx:371 | se v === null \|\| !Number.isFinite(v) \|\| v < 0 |  |
| pergunta | `Substituir os 12 valores de ${anoOrc} por ${reais(v)} dividido igualmente?` | CentroCustoFicha.tsx:372 | campos.some(t => String(t).trim()) |  |
| mensagem | `Este centro não tem orçamento em ${anoOrc - 1} para copiar.` | CentroCustoFicha.tsx:377 | se !ant.some(t => String(t).trim()) |  |
| pergunta | `Substituir os valores de ${anoOrc} pelos de ${anoOrc - 1}?` | CentroCustoFicha.tsx:378 | campos.some(t => String(t).trim()) |  |
| pergunta | `Esvaziar o orçamento de ${anoOrc}? Os meses ficam sem valor (e sem alerta) quando você salvar.` | CentroCustoFicha.tsx:383 | sempre |  |
| mensagem | `Código trocado: ${gravado.codigo} → ${codigo}.${soma ? ` Atualizados ${soma} registro(s) onde ele estava esc… | CentroCustoFicha.tsx:430 | se gravado E se codigo !== gravado.codigo |  |
| mensagem | 'Centro de custo salvo.' | CentroCustoFicha.tsx:471 | sempre |  |
| janela | "modal-overlay acn-cc-overlay" | CentroCustoFicha.tsx:480 | sempre |  |
| campo | input "Ex: PROD, ADM, ATV" | CentroCustoFicha.tsx:491 | !gravado && !form.parent_id |  |
| campo | input {form.parent_id ? 'Sugerido pelo pai' : 'Digite a sigla acima'} | CentroCustoFicha.tsx:501 | sempre |  |
| campo | input "Nome completo do centro" | CentroCustoFicha.tsx:509 | sempre |  |
| campo | select "cc-pai" | CentroCustoFicha.tsx:514 | sempre |  |
| campo | textarea "Observações sobre o uso deste centro de custo (opcional)" | CentroCustoFicha.tsx:521 | sempre |  |
| campo | select "cc-tipo" | CentroCustoFicha.tsx:531 | sempre |  |
| campo | select "cc-empresa" | CentroCustoFicha.tsx:538 | sempre |  |
| campo | select "cc-resp" | CentroCustoFicha.tsx:545 | sempre |  |
| campo | input "cc-vini" | CentroCustoFicha.tsx:555 | sempre |  |
| campo | input "cc-vfim" | CentroCustoFicha.tsx:559 | sempre |  |
| campo | input | CentroCustoFicha.tsx:564 | sempre |  |
| aviso ou selo | Por segurança, o orçamento não pode ser alterado agora — feche e abra a ficha de novo. | CentroCustoFicha.tsx:572 | orcErro |  |
| campo | select "Ano do orçamento" | CentroCustoFicha.tsx:576 | sempre |  |
| aba ou filtro | Chips {[ { id: 'proprio', rotulo: 'Orçamento próprio' }, { id: 'soma_filhos', rotulo: 'Soma dos filhos' }, ]} | CentroCustoFicha.tsx:581 | temFilhos |  |
| aviso ou selo | O orçamento deste centro é a soma dos filhos ativos (cada filho vale pelo seu próprio orçamento). Mude para "… | CentroCustoFicha.tsx:589 | form.orcamento_modo === 'soma_filhos' && somaFilhos |  |
| campo | CampoMoeda "Valor anual (ex.: 120.000,00)" | CentroCustoFicha.tsx:598 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} |  |
| botão ou clique | Botao: Dividir igual pelos 12 meses [onClick={dividirIgual}] | CentroCustoFicha.tsx:600 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} |  |
| botão ou clique | Botao: Copiar de [onClick={copiarAnterior}] | CentroCustoFicha.tsx:601 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} |  |
| botão ou clique | Botao: Esvaziar [onClick={limparAno}] | CentroCustoFicha.tsx:602 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} |  |
| campo | CampoMoeda "0,00" | CentroCustoFicha.tsx:608 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} |  |
| aviso ou selo | <Faixa tom="erro"> | CentroCustoFicha.tsx:622 | erro |  |
| botão ou clique | Botao: Salvando… Salvar [onClick={salvar}] | CentroCustoFicha.tsx:625 | disabled={salvando} |  |
| botão ou clique | Botao: Fechar Cancelar [onClick={onClose}] | CentroCustoFicha.tsx:626 | disabled={salvando} |  |
| janela ou peça | ListaConfiguravelModal: [onClose={onClose}] | CentroCustoFicha.tsx:655 | sempre |  |

## src/CentroCustoShared.tsx (66)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | select {value \|\| ''} | CentroCustoShared.tsx:186 | sempre |  |
| campo | input "ex: 6" | CentroCustoShared.tsx:226 | sempre |  |
| botão ou clique | Botao: x [onClick={() => onChange(String(q))}] | CentroCustoShared.tsx:229 | sempre |  |
| mensagem | 'Não foi possível conferir o que já foi pago neste contrato (' + erroLeitura + '). Nada foi gravado: use "Ten… | CentroCustoShared.tsx:289 | se erroLeitura |  |
| mensagem | 'Informe um valor válido.' | CentroCustoShared.tsx:290 | se !vNum \|\| vNum <= 0 |  |
| mensagem | trava.mensagem | CentroCustoShared.tsx:294 | se !trava.ok |  |
| mensagem | 'Erro ao lançar medição: ' + error.message | CentroCustoShared.tsx:302 | se error |  |
| botão ou clique | div: Lançar Medição — Total negociado: R$ pt-BR · Já pago: ... `R$ ${jaPago.toLocaleString('pt-BR',{minimumFr… | CentroCustoShared.tsx:309 | sempre |  |
| aviso ou selo | Não foi possível conferir o que já foi pago neste contrato ( ). Nada pode ser lançado antes disso. | CentroCustoShared.tsx:327 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={lerJaPago}] | CentroCustoShared.tsx:327 | erroLeitura |  |
| campo | CampoMoeda "0,00" | CentroCustoShared.tsx:333 | sempre |  |
| aviso ou selo | Isso ultrapassa o valor total negociado em R$ pt-BR . | CentroCustoShared.tsx:337 | vNum > 0 && excedente > 0 |  |
| campo | textarea {nParcelas ? `Ex: referente à etapa X (sem texto, vai como "Parcela ${numeroDaParcela}/${nParcelas}"… | CentroCustoShared.tsx:341 | sempre |  |
| campo | input "mm-data" | CentroCustoShared.tsx:347 | sempre |  |
| botão ou clique | Botao: Salvando... Lançar Medição [onClick={salvar}] | CentroCustoShared.tsx:351 | disabled={salvando \|\| !!erroLeitura} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CentroCustoShared.tsx:354 | sempre |  |
| mensagem | 'Informe a descrição.' | CentroCustoShared.tsx:441 | se !descricao.trim() |  |
| mensagem | 'Informe um valor válido.' | CentroCustoShared.tsx:442 | se !Number.isFinite(v) \|\| v < 0 |  |
| mensagem | 'Informe a data.' | CentroCustoShared.tsx:443 | se !data |  |
| mensagem | 'Escolha o centro de custo.' | CentroCustoShared.tsx:444 | se !centroId |  |
| mensagem | MSG_PARCELAS | CentroCustoShared.tsx:446 | se ehContrato && !pp.ok |  |
| mensagem | trava.mensagem | CentroCustoShared.tsx:449 | se !trava.ok |  |
| pergunta | `Já existem ${medicoes} medições lançadas neste contrato, e você combinou ${pp.n} parcelas.\n\n` + `A lista v… | CentroCustoShared.tsx:451 | ehContrato && pp.n && medicoes > pp.n |  |
| pergunta | `O total negociado (${moeda(v)}) ficou ABAIXO do que já foi pago (${moeda(jaPago)}).\n\n` + `O contrato vai a… | CentroCustoShared.tsx:456 | abaixoDoPago |  |
| mensagem | `Este contrato já tem ${moeda(jaPago)} em medições lançadas.\n\n` + `Para voltar a ser à vista, apague as med… | CentroCustoShared.tsx:464 | se trocouForma && eraContrato && jaPago > 0 |  |
| pergunta | ehContrato ? `Transformar esta despesa à vista em CONTRATO PARCELADO?\n\n` + `${moeda(v)} passa a ser o total… | CentroCustoShared.tsx:469 | trocouForma |  |
| mensagem | 'Não foi possível salvar: ' + error.message | CentroCustoShared.tsx:499 | se error |  |
| mensagem | travaEx.mensagem | CentroCustoShared.tsx:508 | se !travaEx.ok |  |
| pergunta | `Excluir este lançamento?\n\n${lancamento.descricao}\n${moeda(quanto)} · ` + `${String(lancamento.data).slice… | CentroCustoShared.tsx:513 | sempre |  |
| mensagem | 'Não foi possível excluir: ' + error.message | CentroCustoShared.tsx:520 | se error |  |
| mensagem | 'Não foi possível ler as outras partes do rateio' + (erroIrmaos ? ' (' + erroIrmaos + ')' : '') + '. Por segu… | CentroCustoShared.tsx:529 | se !irmaosLidos |  |
| mensagem | travaRat.mensagem | CentroCustoShared.tsx:531 | se !travaRat.ok |  |
| pergunta | `Excluir o rateio inteiro?\n\n${lancamento.descricao}\n${partes} parte(s), ${moeda(somaTotal)} no total.\n\nT… | CentroCustoShared.tsx:534 | sempre |  |
| mensagem | 'Não foi possível excluir: ' + error.message | CentroCustoShared.tsx:538 | se error |  |
| botão ou clique | div: Editar lançamento — contrato parcelado — medição Lançado por — ` em ${new Date(lancamento.criado_em).toL… | CentroCustoShared.tsx:547 | sempre |  |
| aviso ou selo | Nada foi gravado. | CentroCustoShared.tsx:561 | mesFechado |  |
| aba ou filtro | Chips {[{ id: 'vista', rotulo: 'À Vista' }, { id: 'parcelado', rotulo: 'Parcelado' }]} | CentroCustoShared.tsx:568 | !ehMedicao |  |
| aviso ou selo | Vira contrato: o valor passa a ser o total negociado e os pagamentos entram depois como medições. Vira despes… | CentroCustoShared.tsx:571 | !ehMedicao E trocouForma |  |
| campo | input "el-desc" | CentroCustoShared.tsx:582 | sempre |  |
| campo | CampoMoeda "0,00" | CentroCustoShared.tsx:588 | sempre |  |
| campo | input "el-data" | CentroCustoShared.tsx:592 | sempre |  |
| campo | CampoParcelas | CentroCustoShared.tsx:598 | ehContrato && !ehMedicao |  |
| campo | CentroCustoSelect {centroId} | CentroCustoShared.tsx:609 | sempre |  |
| campo | select "el-cat" | CentroCustoShared.tsx:619 | sempre |  |
| campo | input "el-comp" | CentroCustoShared.tsx:626 | sempre |  |
| campo | input "el-forn" | CentroCustoShared.tsx:632 | sempre |  |
| campo | input "el-nf" | CentroCustoShared.tsx:636 | sempre |  |
| aviso ou selo | Não foi possível ler as outras partes do rateio ( ). Enquanto isso, "Excluir o rateio todo" fica desligado. | CentroCustoShared.tsx:642 | lancamento?.rateio_grupo_id && erroIrmaos |  |
| botão ou clique | Botao: Tentar de novo [onClick={lerIrmaos}] | CentroCustoShared.tsx:642 | lancamento?.rateio_grupo_id && erroIrmaos |  |
| aviso ou selo | Esta despesa é uma parte de um rateio ` (${irmaos.length} partes: ${irmaos.map((x) => `${x.centro_custo_id ==… | CentroCustoShared.tsx:647 | lancamento?.rateio_grupo_id |  |
| botão ou clique | Botao: Excluir [onClick={excluir}] | CentroCustoShared.tsx:658 | disabled={salvando \|\| mesFechado} |  |
| botão ou clique | Botao: Excluir o rateio todo [onClick={excluirRateio}] | CentroCustoShared.tsx:660 | lancamento?.rateio_grupo_id E disabled={salvando \|\| mesFechado \|\| !irmaosLidos} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CentroCustoShared.tsx:663 | disabled={salvando} |  |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvar}] | CentroCustoShared.tsx:664 | disabled={salvando \|\| mesFechado} |  |
| mensagem | 'Informe a descrição do material.' | CentroCustoShared.tsx:707 | se !descricao.trim() |  |
| mensagem | 'Informe um valor válido.' | CentroCustoShared.tsx:708 | se valor !== '' && (!Number.isFinite(v) \|\| v < 0) |  |
| mensagem | trava.mensagem | CentroCustoShared.tsx:711 | se !trava.ok |  |
| mensagem | 'Não foi possível salvar: ' + error.message | CentroCustoShared.tsx:725 | se error |  |
| botão ou clique | div: Editar pedido de compra — — Fornecedor — · status — ` · OC ${pedido.numero_oc}` . A alteração fica na au… | CentroCustoShared.tsx:734 | sempre |  |
| aviso ou selo | Nada foi gravado. | CentroCustoShared.tsx:746 | mesFechado |  |
| campo | textarea "ep-desc" | CentroCustoShared.tsx:750 | sempre |  |
| campo | CampoMoeda "0,00" | CentroCustoShared.tsx:756 | sempre |  |
| campo | input "ep-data" | CentroCustoShared.tsx:760 | sempre |  |
| campo | CentroCustoSelect {centroId} | CentroCustoShared.tsx:766 | sempre |  |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvar}] | CentroCustoShared.tsx:780 | disabled={salvando \|\| mesFechado} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CentroCustoShared.tsx:781 | disabled={salvando} |  |

## src/CentroCustoLancamento.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | resumo | CentroCustoLancamento.tsx:158 | sempre |  |
| mensagem | 'A despesa foi lançada, mas o anexo não subiu: ' + errosAnexo.join(' · ') | CentroCustoLancamento.tsx:159 | se errosAnexo.length |  |
| janela | "modal-overlay acn-cc-overlay" | CentroCustoLancamento.tsx:165 | sempre |  |
| aba ou filtro | Chips {[{ id: 'vista', rotulo: 'À vista' }, { id: 'parcelado', rotulo: 'Parcelado' }]} | CentroCustoLancamento.tsx:170 | sempre |  |
| campo | CampoMoeda "0,00" | CentroCustoLancamento.tsx:175 | sempre |  |
| campo | input "dp-data" | CentroCustoLancamento.tsx:179 | sempre |  |
| campo | input "dp-comp" | CentroCustoLancamento.tsx:183 | sempre |  |
| campo | textarea "Ex: Manutenção do compressor, material extra..." | CentroCustoLancamento.tsx:191 | sempre |  |
| campo | select "dp-cat" | CentroCustoLancamento.tsx:197 | sempre |  |
| campo | input "Quem recebeu o pagamento" | CentroCustoLancamento.tsx:204 | sempre |  |
| campo | input "Número da nota" | CentroCustoLancamento.tsx:208 | sempre |  |
| campo | input "ex: 6" | CentroCustoLancamento.tsx:219 | ehParcelado |  |
| botão ou clique | Botao: x [onClick={() => setParcelas(String(q))}] | CentroCustoLancamento.tsx:220 | ehParcelado |  |
| campo | input | CentroCustoLancamento.tsx:236 | !ehParcelado |  |
| campo | select {`Centro da parte ${i + 1}`} | CentroCustoLancamento.tsx:243 | !ehParcelado E ratear |  |
| campo | input {`Percentual da parte ${i + 1}`} | CentroCustoLancamento.tsx:247 | !ehParcelado E ratear |  |
| botão ou clique | Botao: {`Remover a parte ${i + 1}`} [onClick={async () => { if (!await confirmarRemocao('a parte ' + (i …] | CentroCustoLancamento.tsx:250 | !ehParcelado E ratear E disabled={partes.length <= 2} |  |
| pergunta | 'a parte ' + (i + 1) + ' do rateio' | CentroCustoLancamento.tsx:250 | !ehParcelado E ratear |  |
| botão ou clique | Botao: Outro centro [onClick={() => setPartes(ps => [...ps, { centroId: '', pct: '' }])}] | CentroCustoLancamento.tsx:254 | !ehParcelado E ratear |  |
| botão ou clique | Botao: Dividir igual [onClick={() => { const q = percentuaisIguais(partes.length); setPar…] | CentroCustoLancamento.tsx:255 | !ehParcelado E ratear |  |
| aviso ou selo | <Faixa tom="erro"> | CentroCustoLancamento.tsx:264 | erro |  |
| botão ou clique | Botao: Salvando… Criar contrato Lançar despesa [onClick={salvar}] | CentroCustoLancamento.tsx:267 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CentroCustoLancamento.tsx:268 | disabled={salvando} |  |

## src/CentroCustoUso.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Só um aviso: a compra pode seguir normalmente. | CentroCustoUso.tsx:101 | sempre |  |
| pergunta | `Gravar o centro de custo em ${itens.length} compra(s)?\n${linhas.join('\n')}${mais}\n\nSó entram as compras … | CentroCustoUso.tsx:218 | sempre |  |
| mensagem | `Centro de custo gravado em ${r?.aplicados ?? 0} compra(s).${r?.ja_tinham_centro ? ` ${r.ja_tinham_centro} já… | CentroCustoUso.tsx:224 | sempre |  |
| botão ou clique | div: Compras sem centro de custo Compras que não estão ligadas a nenhum centro (as descartadas ficam de fora)… | CentroCustoUso.tsx:240 | sempre |  |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}> | CentroCustoUso.tsx:249 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CentroCustoUso.tsx:249 | erro |  |
| aviso ou selo | <Faixa tom="atencao"> | CentroCustoUso.tsx:250 | aviso |  |
| aviso ou selo | Só Admin e gerentes gravam o centro das compras; você pode olhar a lista. | CentroCustoUso.tsx:251 | !podeGravar |  |
| aviso ou selo | compra(s) são de mês fechado e não recebem centro por aqui (ficam fora do lote). Para dar centro a elas, o Ad… | CentroCustoUso.tsx:252 | nFechadas > 0 |  |
| campo | input "Buscar por pedido, material, fornecedor…" | CentroCustoUso.tsx:260 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | CentroCustoUso.tsx:262 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E disabled={carregando \|\| salvando} |  |
| campo | select "Centro para as compras marcadas" | CentroCustoUso.tsx:266 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| botão ou clique | Botao: Aplicar às marcadas ( ) [onClick={aplicarAsMarcadas}] | CentroCustoUso.tsx:270 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E disabled={!podeGravar} |  |
| coluna | (sem texto) | CentroCustoUso.tsx:275 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| campo | input "Marcar todas" | CentroCustoUso.tsx:275 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| coluna | Pedido | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| coluna | Material | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| coluna | Situação | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| coluna | Valor | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| coluna | Texto antigo | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| coluna | Centro a gravar | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| campo | input {`Marcar ${p.numero_pedido}`} | CentroCustoUso.tsx:281 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| aviso ou selo | <Selo familia={FAMILIA_COMPRA[p.status_compra] \|\| 'neutro'}> | CentroCustoUso.tsx:284 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| aviso ou selo | mês fechado | CentroCustoUso.tsx:288 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E fechadaPorId[p.id] |  |
| campo | select {`Centro de ${p.numero_pedido}`} | CentroCustoUso.tsx:289 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E disabled={!podeGravar \|\| fechadaPorId[p.id]} |  |
| pergunta | p.id | CentroCustoUso.tsx:289 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) |  |
| aviso ou selo | sugerido pelo texto | CentroCustoUso.tsx:293 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E sugeridos[p.id] |  |
| botão ou clique | Botao: Gravando… `Conferir e gravar (${comEscolha.length})` [onClick={gravar}] | CentroCustoUso.tsx:304 | disabled={salvando \|\| !podeGravar \|\| comEscolha.length === 0} |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CentroCustoUso.tsx:305 | disabled={salvando} |  |

## src/DespesaAnexos.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Alguns arquivos não foram enviados: ' + erros.join(' · ') | DespesaAnexos.tsx:55 | se erros.length |  |
| pergunta | `Remover o anexo "${a.nome}"?` | DespesaAnexos.tsx:59 | sempre |  |
| mensagem | 'Não foi possível remover o anexo: ' + error.message | DespesaAnexos.tsx:61 | se error |  |
| link | (sem texto) | DespesaAnexos.tsx:72 | NÃO (anexos === null) E NÃO (anexos.length === 0) |  |
| botão ou clique | Botao: {`Remover ${a.nome}`} [onClick={() => remover(a)}] | DespesaAnexos.tsx:73 | NÃO (anexos === null) E NÃO (anexos.length === 0) E podeEditar |  |
| campo | input | DespesaAnexos.tsx:78 | podeEditar E disabled={enviando} |  |

