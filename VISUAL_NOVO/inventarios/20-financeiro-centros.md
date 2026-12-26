# Inventário: etapa 20, Financeiro (primeira fatia: a moldura com as quinze abas e Centros de custo)

**Só desta fatia:** `FinanceiroTab`, `CentroCustoPainel`, `CentroCustoFechamentoTela`.
**Compartilhados que ela mexe:** `CentroCustoFicha` (Compras › Centros de custo e Admin), `CentroCustoShared` e `CentroCustoLancamento` (as janelas de despesa, medição e correção), `CentroCustoUso` (Compras sem centro), `DespesaAnexos`.
**Telas em que aparecem:** `#/financeiro` (a aba de partida); as janelas também em Compras e no Admin.

Feito sobre `origin/main` 05e70c61, antes de mexer. Testes de antes: seis itens 15, quatro itens 15, verba e compras 19, dois CNPJ 37 (uma falha que já existia, no pagamento de terceiro).

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| tabela de centros; a linha abria o painel numa janela e Ver, as compras em outra | Lista com o painel e os lançamentos ao lado, ou a mesma Tabela com as mesmas janelas |
| cartão Sem Centro, que se clicava | número entre os outros e, havendo alguma, faixa vermelha com Corrigir (com zero, a janela abre por Gerenciar Centros) |
| números, gráfico e planilha no alto | na visão Números, no meio da tela antes de escolher e no alto da Tabela |
| Faturamento de Compras no pé da página | visão Pagamento das compras; no pé da Tabela |
| painel aberto sempre no mês de hoje | ao lado da Lista, abre no mês e no ano do filtro; na janela, no mês de hoje |
| cada painel aberto relia compras, pagamentos e despesas | a Lista lê uma vez e empresta às fichas; relê depois de gravar e no Atualizar |
| rodapé de Editar lançamento com Excluir à esquerda | Salvar primeiro, Excluir no fim, à direita |
| Fechar o mês em botão cheio nos doze meses | botão comum (são doze iguais) |
| Cancelar era o único jeito de sair das janelas de digitar | ganharam o X, que pergunta se há algo por salvar e não fecha durante a gravação |
| as outras catorze abas | iguais por dentro; só a moldura mudou |

**Consultas e gravações:** nenhuma nova nem mudada. A trava aponta `podeDescartarJanela` uma vez a mais: não é permissão, é a pergunta de "não salvo" do X das janelas dos centros (`CentroCustoJanela.tsx`).

## src/FinanceiroTab.tsx (58)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(contar, 60000) | FinanceiroTab.tsx:73 | sempre | FinanceiroTab.tsx:78 |
| atualização periódica | intervaloVisivel(contar, 60000) | FinanceiroTab.tsx:81 | sempre | FinanceiroTab.tsx:78 |
| chega de fora | EVENTO_PENDENCIAS | FinanceiroTab.tsx:84 | sempre | FinanceiroTab.tsx:89 |
| aba ou filtro | Abas {[ { id: 'pendencias', rotulo: 'Pendências', icone: mdiClipboardCheckOutline, contagem: pend?.total \|\|… | FinanceiroTab.tsx:89 | sempre | FinanceiroTab.tsx:95 |
| botão ou clique | div: Gerenciar Centros de Custo Fechar [onClick={e => { if (e.target === e.currentTarget) fechar(); }}] | FinanceiroTab.tsx:134 | sempre | FinanceiroTab.tsx:139 |
| botão ou clique | Botao: Fechar [onClick={fechar}] | FinanceiroTab.tsx:145 | sempre | FinanceiroTab.tsx:139 |
| botão ou clique | div: Compras — lançamento(s) · Total: Nenhuma compra neste centro de custo. Nº Pedido Descrição Fornecedor St… | FinanceiroTab.tsx:171 | sempre | FinanceiroTab.tsx:139 |
| coluna | as oito colunas das compras do centro | FinanceiroTab.tsx:190 | NÃO (compras.length === 0) | FinanceiroTab.tsx:174 |
| aviso ou selo | Medição | FinanceiroTab.tsx:235 | NÃO (compras.length === 0) E p.despesaAvulsa E NÃO (p.parcelado) E p.despesa_pai_id | FinanceiroTab.tsx:220 |
| aviso ou selo | Conta paga | FinanceiroTab.tsx:238 | NÃO (compras.length === 0) E p.despesaAvulsa E NÃO (p.parcelado) E NÃO (p.despesa_pai_id) E p.titulo_id | FinanceiroTab.tsx:220 |
| aviso ou selo | Despesa avulsa | FinanceiroTab.tsx:240 | NÃO (compras.length === 0) E p.despesaAvulsa E NÃO (p.parcelado) E NÃO (p.despesa_pai_id) E NÃO (p.titulo_id) | FinanceiroTab.tsx:225 |
| botão ou clique | Botao: + Medição [onClick={() => setModalMedicao(p)}] | FinanceiroTab.tsx:251 | NÃO (compras.length === 0) E p.despesaAvulsa E p.parcelado | FinanceiroTab.tsx:236 |
| botão ou clique | Botao: Editar [onClick={() => setModalEditar(p)}] | FinanceiroTab.tsx:256 | NÃO (compras.length === 0) E p.despesaAvulsa E podeEditarLancamento(currentUser) && !p.titulo_id | FinanceiroTab.tsx:241 |
| aviso ou selo | — | FinanceiroTab.tsx:269 | NÃO (compras.length === 0) E NÃO (p.despesaAvulsa) | FinanceiroTab.tsx:254 |
| botão ou clique | Botao: "Imprimir Ordem de Compra" [onClick={() => imprimirOrdemCompra(p as PedidoCompra)}] | FinanceiroTab.tsx:274 | NÃO (compras.length === 0) E NÃO (p.despesaAvulsa) E p.numero_oc | FinanceiroTab.tsx:259 |
| impressão ou planilha | imprimirOrdemCompra | FinanceiroTab.tsx:274 | NÃO (compras.length === 0) E NÃO (p.despesaAvulsa) E p.numero_oc | FinanceiroTab.tsx:259 |
| botão ou clique | Botao: Editar [onClick={() => setModalPedido(p)}] | FinanceiroTab.tsx:290 | NÃO (compras.length === 0) E NÃO (p.despesaAvulsa) E podeEditarLancamento(currentUser) | FinanceiroTab.tsx:275 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FinanceiroTab.tsx:312 | sempre | FinanceiroTab.tsx:319 |
| janela ou peça | ModalLancarMedicao: [onClose={() => setModalMedicao(null)}] | FinanceiroTab.tsx:316 | modalMedicao | FinanceiroTab.tsx:297 |
| janela ou peça | ModalEditarLancamento: [onClose={() => setModalEditar(null)}] | FinanceiroTab.tsx:321 | modalEditar | FinanceiroTab.tsx:297 |
| janela ou peça | ModalEditarPedidoCompra: [onClose={() => setModalPedido(null)}] | FinanceiroTab.tsx:329 | modalPedido | FinanceiroTab.tsx:297 |
| botão ou clique | tr: — — — — — pago Pago pelos títulos em pago NF · pago em · ver Pague pelos títulos das notas nas Contas a p… | FinanceiroTab.tsx:354 | sempre | FinanceiroTab.tsx:338 |
| aviso ou selo | <Selo familia={st.familia} ponto={false}> | FinanceiroTab.tsx:360 | sempre | FinanceiroTab.tsx:349 |
| link | ver | FinanceiroTab.tsx:369 | NÃO (!f.recebimento_confirmado) E NÃO (f.status_faturamento === 'pago' && f.pago_por_titulos_em) E f.status_faturamento === 'pago' E f.nf_fornecedor_url | FinanceiroTab.tsx:360 |
| aviso ou selo | Esta lista ficou só para consulta: a compra se paga pelos títulos das notas de entrada, nas Contas a pagar, e… | FinanceiroTab.tsx:386 | sempre | FinanceiroTab.tsx:367 |
| botão ou clique | Botao: Abrir as Contas a pagar [onClick={aoAbrirContas}] | FinanceiroTab.tsx:386 | aoAbrirContas | FinanceiroTab.tsx:367 |
| campo | select "Situação do faturamento" | FinanceiroTab.tsx:391 | sempre | FinanceiroTab.tsx:374 |
| coluna | as sete colunas do pagamento das compras | FinanceiroTab.tsx:406 | NÃO (filtrados.length === 0) | FinanceiroTab.tsx:392 |
| link e endereço | useAbaNoEndereco({ tela: 'financeiro', permitida: a => (a === 'conciliacao' ? podeVerSaldos(currentUser) : (a… | FinanceiroTab.tsx:431 | sempre | FinanceiroTab.tsx:421 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'centros', chave: 'mes', padrao: String(now.getMonth() + 1).pa… | FinanceiroTab.tsx:448 | sempre | FinanceiroTab.tsx:421 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'centros', chave: 'ano', padrao: String(now.getFullYear()), va… | FinanceiroTab.tsx:449 | sempre | FinanceiroTab.tsx:421 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', aba: 'centros', chave: 'etapa', padrao: '', validar: v => ETAPAS_CO… | FinanceiroTab.tsx:450 | sempre | FinanceiroTab.tsx:421 |
| chega de fora | abrir(window.__acnDeepLink) | FinanceiroTab.tsx:511 | sempre | FinanceiroTab.tsx:519 |
| chega de fora | 'acn:abrir-registro' | FinanceiroTab.tsx:513 | sempre | FinanceiroTab.tsx:519 |
| aviso ou selo | O pedido de pagamento de serviço de terceiro não nasce mais aqui: ele chega como cartão na aba Pagamentos de … | FinanceiroTab.tsx:711 | se abaFin === 'demandas' | FinanceiroTab.tsx:625 |
| botão ou clique | Botao: Abrir Pagamentos de terceiros [onClick={() => setAbaFin('pagamentos')}] | FinanceiroTab.tsx:711 | se abaFin === 'demandas' | FinanceiroTab.tsx:625 |
| impressão ou planilha | baixarPlanilha | FinanceiroTab.tsx:731 | sempre | FinanceiroTab.tsx:638 |
| mensagem | 'Não foi possível gerar a planilha: ' + (e?.message \|\| e) | FinanceiroTab.tsx:740 | sempre | FinanceiroTab.tsx:647 |
| botão ou clique | Botao: Gerenciar Centros [onClick={() => setModalCentros(true)}] | FinanceiroTab.tsx:764 | isAdmin | FinanceiroTab.tsx:697 |
| botão ou clique | Botao: Fechamento do mês [onClick={() => setModalFechamento(true)}] | FinanceiroTab.tsx:766 | sempre | FinanceiroTab.tsx:698 |
| botão ou clique | Botao: "Atualizar" [onClick={carregar}] | FinanceiroTab.tsx:767 | sempre | FinanceiroTab.tsx:688 |
| aviso ou selo | está fechado ` (por ${f.fechado_por_nome}, em ${new Date(f.fechado_em).toLocaleDateString('pt-BR')})` : despe… | FinanceiroTab.tsx:777 | f | FinanceiroTab.tsx:698 |
| campo | select "Mês" | FinanceiroTab.tsx:786 | sempre | FinanceiroTab.tsx:707 |
| campo | select "Ano" | FinanceiroTab.tsx:792 | sempre | FinanceiroTab.tsx:713 |
| campo | select "Etapa da compra" | FinanceiroTab.tsx:796 | sempre | FinanceiroTab.tsx:717 |
| aviso ou selo | Não foi possível ler o Financeiro ( ). Isso não quer dizer que não haja compras ou despesas. Os números abaix… | FinanceiroTab.tsx:816 | erroCarga | FinanceiroTab.tsx:733 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FinanceiroTab.tsx:816 | erroCarga | FinanceiroTab.tsx:733 |
| botão ou clique | Botao: Exportar para Excel [onClick={exportarConsolidado}] | FinanceiroTab.tsx:869 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E disabled={listacentros.length === 0} | FinanceiroTab.tsx:770 |
| coluna | (sem texto) | FinanceiroTab.tsx:881 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) | FinanceiroTab.tsx:780 |
| botão ou clique | tr: Sem centro de custo alocado Ver [onClick={() => (c.centroId ? setPainelCentro(c.centroId) : setModal…] | FinanceiroTab.tsx:891 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) | FinanceiroTab.tsx:790 |
| aviso ou selo | <Selo familia="ok" ponto={false}> | FinanceiroTab.tsx:908 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) E recebidas > 0 | FinanceiroTab.tsx:809 |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FinanceiroTab.tsx:911 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) E pend > 0 | FinanceiroTab.tsx:809 |
| botão ou clique | Botao: Ver [onClick={e => { e.stopPropagation(); setModalCompras({ centro: { no…] | FinanceiroTab.tsx:914 | NÃO (loading) E NÃO ((erroCarga && !carregouUmaVez)) E NÃO (listacentros.length === 0) | FinanceiroTab.tsx:812 |
| janela ou peça | ModalCentros: [onClose={() => setModalCentros(false)}] | FinanceiroTab.tsx:939 | modalCentros | FinanceiroTab.tsx:838 |
| janela ou peça | ModalFechamentoMes: [onClose={() => setModalFechamento(false)}] | FinanceiroTab.tsx:946 | modalFechamento | FinanceiroTab.tsx:845 |
| janela ou peça | ModalComprasSemCentro: [onClose={() => setSemCentroAberto(false)}] | FinanceiroTab.tsx:948 | semCentroAberto | FinanceiroTab.tsx:848 |
| janela ou peça | PainelCentroCusto: [onClose={() => setPainelCentro(null)}] | FinanceiroTab.tsx:951 | painelCentro | FinanceiroTab.tsx:848 |
| janela ou peça | ModalComprasCentro: [onClose={() => setModalCompras(null)}] | FinanceiroTab.tsx:961 | modalCompras | FinanceiroTab.tsx:863 |

## src/CentroCustoPainel.tsx (67)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | pt-BR % do orçamento usado | CentroCustoPainel.tsx:419 | NÃO (s.pct == null) | CentroCustoPainel.tsx:425 |
| mensagem | 'Só Admin e gerentes enviam o resumo do centro.' | CentroCustoPainel.tsx:528 | se !podeEnviar | CentroCustoPainel.tsx:546 |
| mensagem | `O centro ${centro.codigo} não tem responsável cadastrado. Cadastre na ficha do centro (Admin › Centros de Cu… | CentroCustoPainel.tsx:530 | se !para | CentroCustoPainel.tsx:548 |
| mensagem | `O e-mail do responsável do centro ${centro.codigo} (“${para}”) não parece válido. Corrija na ficha do centro… | CentroCustoPainel.tsx:531 | se !EMAIL_VALIDO.test(para) | CentroCustoPainel.tsx:549 |
| mensagem | 'O e-mail do sistema ainda não está configurado (Admin › Config. Email). Nada foi enviado.' | CentroCustoPainel.tsx:534 | se (await smtpConfigurado()) === false | CentroCustoPainel.tsx:552 |
| pergunta | `Enviar o resumo de ${MESES[mes - 1].toLowerCase()} de ${ano} do centro ${centro.codigo} — ${centro.nome} par… | CentroCustoPainel.tsx:536 | sempre | CentroCustoPainel.tsx:554 |
| mensagem | `Não foi possível enviar o resumo: ${String(motivo \|\| error?.message \|\| 'erro desconhecido').replace(/[.\… | CentroCustoPainel.tsx:543 | se error \|\| data?.error | CentroCustoPainel.tsx:566 |
| mensagem | `Resumo de ${MESES[mes - 1].toLowerCase()} enviado para ${nomeDest}.` | CentroCustoPainel.tsx:546 | sempre | CentroCustoPainel.tsx:564 |
| mensagem | `Não foi possível enviar o resumo: ${e?.message \|\| e}. Nada foi enviado.` | CentroCustoPainel.tsx:548 | sempre | CentroCustoPainel.tsx:566 |
| impressão ou planilha | baixarPlanilha | CentroCustoPainel.tsx:556 | sempre | CentroCustoPainel.tsx:574 |
| mensagem | 'Não foi possível gerar a planilha: ' + (e?.message \|\| e) | CentroCustoPainel.tsx:558 | sempre | CentroCustoPainel.tsx:576 |
| botão ou clique | div: — Responsável: Só agrupa Fora da vigência Inativo soma_filhos Orçamento = soma dos filhos Voltar para Mê… | CentroCustoPainel.tsx:563 | sempre | CentroCustoPainel.tsx:591 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | CentroCustoPainel.tsx:572 | centro.empresa | CentroCustoPainel.tsx:584 |
| aviso ou selo | Só agrupa | CentroCustoPainel.tsx:573 | centro.recebe_lancamento === false | CentroCustoPainel.tsx:584 |
| aviso ou selo | Fora da vigência | CentroCustoPainel.tsx:574 | foraDaVigencia(centro) | CentroCustoPainel.tsx:607 |
| aviso ou selo | Inativo | CentroCustoPainel.tsx:575 | !centro.ativo | CentroCustoPainel.tsx:584 |
| aviso ou selo | Orçamento = soma dos filhos | CentroCustoPainel.tsx:576 | centro.orcamento_modo === 'soma_filhos' | CentroCustoPainel.tsx:585 |
| botão ou clique | Botao: Voltar para [onClick={() => setAtualId(pai.id)}] | CentroCustoPainel.tsx:579 | pai | CentroCustoPainel.tsx:591 |
| campo | select "Ano do painel" | CentroCustoPainel.tsx:580 | sempre | CentroCustoPainel.tsx:592 |
| campo | select "Mês do painel" | CentroCustoPainel.tsx:583 | sempre | CentroCustoPainel.tsx:595 |
| aviso ou selo | Mês fechado | CentroCustoPainel.tsx:586 | fechamentoVigente(fechamentos, { ano, mes }) | CentroCustoPainel.tsx:598 |
| aviso ou selo | Não foi possível ler os lançamentos: . | CentroCustoPainel.tsx:590 | erro | CentroCustoPainel.tsx:602 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(t => t + 1)}] | CentroCustoPainel.tsx:590 | erro | CentroCustoPainel.tsx:602 |
| aviso ou selo | O consumo de passou do orçamento: de ( %). O sistema só avisa — nada é bloqueado. | CentroCustoPainel.tsx:594 | calc && sMes && sAno E faixaMes === 'estouro' | CentroCustoPainel.tsx:608 |
| aviso ou selo | O consumo de chegou a % do orçamento: de . | CentroCustoPainel.tsx:595 | calc && sMes && sAno E faixaMes === 'atencao' | CentroCustoPainel.tsx:609 |
| aviso ou selo | O consumo do ano passou do orçamento: de ( %). | CentroCustoPainel.tsx:596 | calc && sMes && sAno E faixaAno === 'estouro' | CentroCustoPainel.tsx:608 |
| aviso ou selo | O consumo do ano chegou a % do orçamento. | CentroCustoPainel.tsx:597 | calc && sMes && sAno E faixaAno === 'atencao' | CentroCustoPainel.tsx:609 |
| aviso ou selo | Ainda não há pagamento de compra registrado neste centro em . Por isso as compras aprovadas aparecem como com… | CentroCustoPainel.tsx:598 | calc && sMes && sAno E nenhumPagamento | CentroCustoPainel.tsx:610 |
| aviso ou selo | Este centro não tem orçamento em : os valores abaixo são só o que foi gasto, sem saldo nem alerta. O orçament… | CentroCustoPainel.tsx:599 | calc && sMes && sAno E !calc.temOrcamento | CentroCustoPainel.tsx:611 |
| coluna | Período | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp | CentroCustoPainel.tsx:625 |
| coluna | Realizado | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp | CentroCustoPainel.tsx:625 |
| coluna | Comprometido | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp | CentroCustoPainel.tsx:625 |
| coluna | Total gasto | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp | CentroCustoPainel.tsx:625 |
| coluna | Variação | CentroCustoPainel.tsx:611 | calc && sMes && sAno E comp | CentroCustoPainel.tsx:625 |
| coluna | Mês | CentroCustoPainel.tsx:644 | calc && sMes && sAno | CentroCustoPainel.tsx:658 |
| coluna | Orçado | CentroCustoPainel.tsx:644 | calc && sMes && sAno | CentroCustoPainel.tsx:689 |
| coluna | Realizado | CentroCustoPainel.tsx:644 | calc && sMes && sAno | CentroCustoPainel.tsx:689 |
| coluna | Comprometido | CentroCustoPainel.tsx:644 | calc && sMes && sAno | CentroCustoPainel.tsx:689 |
| coluna | Saldo | CentroCustoPainel.tsx:644 | calc && sMes && sAno | CentroCustoPainel.tsx:689 |
| coluna | Uso | CentroCustoPainel.tsx:644 | calc && sMes && sAno | CentroCustoPainel.tsx:689 |
| aviso ou selo | pt-BR % | CentroCustoPainel.tsx:656 | calc && sMes && sAno E NÃO (s.pct == null) | CentroCustoPainel.tsx:670 |
| coluna | Centro | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 | CentroCustoPainel.tsx:689 |
| coluna | Orçado | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 | CentroCustoPainel.tsx:689 |
| coluna | Realizado | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 | CentroCustoPainel.tsx:689 |
| coluna | Comprometido | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 | CentroCustoPainel.tsx:689 |
| coluna | Saldo | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 | CentroCustoPainel.tsx:689 |
| coluna | Uso | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 | CentroCustoPainel.tsx:689 |
| coluna | (sem texto) | CentroCustoPainel.tsx:675 | calc && sMes && sAno E filhos.length > 0 | CentroCustoPainel.tsx:689 |
| aviso ou selo | pt-BR % | CentroCustoPainel.tsx:686 | calc && sMes && sAno E filhos.length > 0 E NÃO (s.pct == null) | CentroCustoPainel.tsx:701 |
| botão ou clique | Botao: {`Abrir o painel de ${f.codigo}`} [onClick={() => setAtualId(f.id)}] | CentroCustoPainel.tsx:687 | calc && sMes && sAno E filhos.length > 0 | CentroCustoPainel.tsx:701 |
| coluna | OP | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) | CentroCustoPainel.tsx:745 |
| coluna | Compras | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) | CentroCustoPainel.tsx:745 |
| coluna | Realizado | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) | CentroCustoPainel.tsx:745 |
| coluna | Comprometido | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) | CentroCustoPainel.tsx:745 |
| coluna | Total gasto | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) | CentroCustoPainel.tsx:745 |
| coluna | (sem texto) | CentroCustoPainel.tsx:731 | calc && sMes && sAno E NÃO (porOp.length === 0) | CentroCustoPainel.tsx:789 |
| botão ou clique | Botao: {`Abrir a OP ${numeroDaOp(o.rotulo)}`} [onClick={() => abrirVinculo({ tipo: 'op', id: o.opId, descrica… | CentroCustoPainel.tsx:740 | calc && sMes && sAno E NÃO (porOp.length === 0) | CentroCustoPainel.tsx:754 |
| coluna | Data | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) | CentroCustoPainel.tsx:768 |
| coluna | Centro | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) E filhos.length > 0 | CentroCustoPainel.tsx:768 |
| coluna | Lançamento | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) | CentroCustoPainel.tsx:768 |
| coluna | Situação | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) | CentroCustoPainel.tsx:768 |
| coluna | Valor | CentroCustoPainel.tsx:754 | calc && sMes && sAno E NÃO (ultimos.length === 0) | CentroCustoPainel.tsx:768 |
| aviso ou selo | <Selo familia={situacaoDoItem(it).familia} ponto={false}> | CentroCustoPainel.tsx:762 | calc && sMes && sAno E NÃO (ultimos.length === 0) | CentroCustoPainel.tsx:777 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CentroCustoPainel.tsx:781 | sempre | CentroCustoPainel.tsx:806 |
| botão ou clique | Botao: Ver compras e despesas [onClick={() => onVerLancamentos(centro)}] | CentroCustoPainel.tsx:782 | onVerLancamentos | CentroCustoPainel.tsx:807 |
| botão ou clique | Botao: Exportar para Excel [onClick={exportar}] | CentroCustoPainel.tsx:783 | calc | CentroCustoPainel.tsx:793 |
| botão ou clique | Botao: Enviando… Enviar resumo [onClick={enviarResumo}] | CentroCustoPainel.tsx:784 | calc E disabled={enviando \|\| !podeEnviar} | CentroCustoPainel.tsx:794 |

## src/CentroCustoFechamentoTela.tsx (31)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Só Admin e gerentes fecham o mês.' | CentroCustoFechamentoTela.tsx:45 | se !podeFecharMes(currentUser) | CentroCustoFechamentoTela.tsx:47 |
| mensagem | `Não foi possível conferir os números de ${nome}: ${e?.message \|\| e}. O mês não foi fechado.` | CentroCustoFechamentoTela.tsx:53 | sempre | CentroCustoFechamentoTela.tsx:55 |
| pergunta | texto | CentroCustoFechamentoTela.tsx:66 | sempre | CentroCustoFechamentoTela.tsx:70 |
| mensagem | `${nome} já estava fechado (outra pessoa fechou ao mesmo tempo).` | CentroCustoFechamentoTela.tsx:70 | se error E se /23505\|duplicate\|unique/i.test(`${error.code} ${error.message}`) | CentroCustoFechamentoTela.tsx:72 |
| mensagem | 'Não foi possível fechar o mês: ' + error.message | CentroCustoFechamentoTela.tsx:71 | se error | CentroCustoFechamentoTela.tsx:73 |
| mensagem | `${nome} fechado.` | CentroCustoFechamentoTela.tsx:74 | sempre | CentroCustoFechamentoTela.tsx:76 |
| mensagem | 'Só o Admin reabre um mês fechado.' | CentroCustoFechamentoTela.tsx:80 | se !podeReabrirMes(currentUser) | CentroCustoFechamentoTela.tsx:82 |
| pergunta | `Reabrir ${nome}?\n\nExplique o motivo: fica registrado com o seu nome e a hora.` | CentroCustoFechamentoTela.tsx:82 | sempre | CentroCustoFechamentoTela.tsx:82 |
| mensagem | 'Informe o motivo da reabertura. O mês continua fechado.' | CentroCustoFechamentoTela.tsx:84 | se !motivo.trim() | CentroCustoFechamentoTela.tsx:86 |
| mensagem | 'Não foi possível reabrir o mês: ' + error.message | CentroCustoFechamentoTela.tsx:89 | se error | CentroCustoFechamentoTela.tsx:91 |
| mensagem | `${nome} já tinha sido reaberto por outra pessoa.` | CentroCustoFechamentoTela.tsx:90 | se !data?.length | CentroCustoFechamentoTela.tsx:92 |
| mensagem | `${nome} reaberto.` | CentroCustoFechamentoTela.tsx:92 | sempre | CentroCustoFechamentoTela.tsx:94 |
| botão ou clique | div: Fechamento do mês Fechar o mês trava , no Financeiro: as despesas avulsas (criar, editar, excluir, mediç… | CentroCustoFechamentoTela.tsx:98 | sempre | CentroCustoFechamentoTela.tsx:101 |
| aviso ou selo | Não foi possível ler os fechamentos: . | CentroCustoFechamentoTela.tsx:107 | erro | CentroCustoFechamentoTela.tsx:108 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CentroCustoFechamentoTela.tsx:107 | erro | CentroCustoFechamentoTela.tsx:108 |
| aviso ou selo | Só Admin e gerentes fecham o mês; você pode olhar a situação de cada um. | CentroCustoFechamentoTela.tsx:108 | !pFecha | CentroCustoFechamentoTela.tsx:111 |
| campo | select "Ano do fechamento" | CentroCustoFechamentoTela.tsx:110 | sempre | CentroCustoFechamentoTela.tsx:111 |
| coluna | Mês | CentroCustoFechamentoTela.tsx:117 | NÃO (carregando && !lista.length) | CentroCustoFechamentoTela.tsx:118 |
| coluna | Situação | CentroCustoFechamentoTela.tsx:117 | NÃO (carregando && !lista.length) | CentroCustoFechamentoTela.tsx:118 |
| coluna | Fechado por | CentroCustoFechamentoTela.tsx:117 | NÃO (carregando && !lista.length) | CentroCustoFechamentoTela.tsx:118 |
| coluna | (sem texto) | CentroCustoFechamentoTela.tsx:117 | NÃO (carregando && !lista.length) | CentroCustoFechamentoTela.tsx:118 |
| aviso ou selo | Fechado | CentroCustoFechamentoTela.tsx:127 | NÃO (carregando && !lista.length) E f | CentroCustoFechamentoTela.tsx:128 |
| aviso ou selo | Ainda não começou | CentroCustoFechamentoTela.tsx:128 | NÃO (carregando && !lista.length) E NÃO (f) E aindaNaoComecou(m) | CentroCustoFechamentoTela.tsx:129 |
| aviso ou selo | Aberto | CentroCustoFechamentoTela.tsx:129 | NÃO (carregando && !lista.length) E NÃO (f) E NÃO (aindaNaoComecou(m)) | CentroCustoFechamentoTela.tsx:128 |
| botão ou clique | Botao: Reabrir o mês [onClick={() => reabrir(f)}] | CentroCustoFechamentoTela.tsx:136 | NÃO (carregando && !lista.length) E f E disabled={!pReabre \|\| ocupado != null} | CentroCustoFechamentoTela.tsx:137 |
| botão ou clique | Botao: Conferindo… Fechar o mês [onClick={() => fechar(m)}] | CentroCustoFechamentoTela.tsx:137 | NÃO (carregando && !lista.length) E NÃO (f) E disabled={!pFecha \|\| aindaNaoComecou(m) \|\| ocupado != null} | CentroCustoFechamentoTela.tsx:138 |
| coluna | Mês | CentroCustoFechamentoTela.tsx:153 | doAno.some(f => f.reaberto_em) | CentroCustoFechamentoTela.tsx:154 |
| coluna | Fechado | CentroCustoFechamentoTela.tsx:153 | doAno.some(f => f.reaberto_em) | CentroCustoFechamentoTela.tsx:154 |
| coluna | Reaberto | CentroCustoFechamentoTela.tsx:153 | doAno.some(f => f.reaberto_em) | CentroCustoFechamentoTela.tsx:154 |
| coluna | Motivo | CentroCustoFechamentoTela.tsx:153 | doAno.some(f => f.reaberto_em) | CentroCustoFechamentoTela.tsx:154 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CentroCustoFechamentoTela.tsx:169 | disabled={ocupado != null} | CentroCustoFechamentoTela.tsx:101 |

## src/CentroCustoFicha.tsx (75)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível ' + (c.ativo ? 'desativar' : 'ativar') + ' o centro: ' + error.message | CentroCustoFicha.tsx:122 | se error | CentroCustoFicha.tsx:124 |
| mensagem | 'Não foi possível salvar a regra: ' + error.message | CentroCustoFicha.tsx:132 | se error | CentroCustoFicha.tsx:134 |
| mensagem | v ? 'Agora toda solicitação de compra exige o centro de custo.' : 'O centro de custo voltou a ser opcional na… | CentroCustoFicha.tsx:135 | sempre | CentroCustoFicha.tsx:137 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | CentroCustoFicha.tsx:146 | disabled={carregando} | CentroCustoFicha.tsx:148 |
| botão ou clique | Botao: Tipos de centro [onClick={() => setTiposAberto(true)}] | CentroCustoFicha.tsx:147 | sempre | CentroCustoFicha.tsx:149 |
| menu | "Despesas" | CentroCustoFicha.tsx:148 | sempre | CentroCustoFicha.tsx:150 |
| item de menu | 'Categorias de despesa' | CentroCustoFicha.tsx:149 | sempre | CentroCustoFicha.tsx:151 |
| botão ou clique | Botao: Novo centro de custo [onClick={() => setFicha({ centro: null })}] | CentroCustoFicha.tsx:151 | sempre | CentroCustoFicha.tsx:153 |
| campo | input "Buscar por código, nome, responsável…" | CentroCustoFicha.tsx:166 | sempre | CentroCustoFicha.tsx:168 |
| campo | select "Filtrar por tipo" | CentroCustoFicha.tsx:168 | sempre | CentroCustoFicha.tsx:170 |
| campo | select "Ano do orçamento exibido na lista" | CentroCustoFicha.tsx:173 | sempre | CentroCustoFicha.tsx:175 |
| aba ou filtro | Chips {[ { id: 'ativos', rotulo: 'Ativos' }, { id: 'inativos', rotulo: 'Inativos' }, { id: 'todos', rotulo: '… | CentroCustoFicha.tsx:176 | sempre | CentroCustoFicha.tsx:178 |
| campo | input | CentroCustoFicha.tsx:184 | disabled={!podeMudarRegra \|\| salvandoRegra} | CentroCustoFicha.tsx:186 |
| botão ou clique | Botao: Compras sem centro ` (${semCentro})` [onClick={() => setSemCentroAberto(true)}] | CentroCustoFicha.tsx:192 | sempre | CentroCustoFicha.tsx:194 |
| aviso ou selo | Não foi possível ler os centros de custo: . | CentroCustoFicha.tsx:197 | erro | CentroCustoFicha.tsx:199 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CentroCustoFicha.tsx:197 | erro | CentroCustoFicha.tsx:199 |
| aviso ou selo | Não foi possível ler as compras e despesas ( ): a coluna "% usado" ficou vazia. | CentroCustoFicha.tsx:198 | erroMov | CentroCustoFicha.tsx:200 |
| coluna | Código | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:209 |
| coluna | Nome | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:209 |
| coluna | Tipo | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:209 |
| coluna | Empresa | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:209 |
| coluna | Responsável | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:209 |
| coluna | Vigência | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:209 |
| coluna | Orçamento | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:573 |
| coluna | % usado | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:209 |
| coluna | Status | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:209 |
| coluna | (sem texto) | CentroCustoFicha.tsx:207 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:209 |
| aviso ou selo | Só agrupa | CentroCustoFicha.tsx:218 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) E c.recebe_lancamento === false | CentroCustoFicha.tsx:220 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | CentroCustoFicha.tsx:221 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) E tipoPorId[c.tipo_id] | CentroCustoFicha.tsx:220 |
| aviso ou selo | Fora da vigência | CentroCustoFicha.tsx:226 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) E foraDaVigencia(c, hoje) | CentroCustoFicha.tsx:228 |
| aviso ou selo | pt-BR % | CentroCustoFicha.tsx:237 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:239 |
| aviso ou selo | Ativo Inativo | CentroCustoFicha.tsx:240 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:242 |
| botão ou clique | Botao: Painel [onClick={() => setPainel(c.id)}] | CentroCustoFicha.tsx:243 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:245 |
| botão ou clique | Botao: Editar [onClick={() => setFicha({ centro: c })}] | CentroCustoFicha.tsx:244 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:246 |
| botão ou clique | Botao: {`Lançar despesa avulsa no centro ${c.codigo}`} [onClick={() => setModalDespesa(c)}] | CentroCustoFicha.tsx:245 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) E disabled={c.recebe_lancamento === false} | CentroCustoFicha.tsx:248 |
| menu | menu ⋯ | CentroCustoFicha.tsx:248 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:250 |
| item de menu | c.ativo ? 'Desativar centro' : 'Ativar centro' | CentroCustoFicha.tsx:248 | NÃO (carregando && !centros.length) E NÃO (!erro && centros.length === 0) E NÃO (visiveis.length === 0) | CentroCustoFicha.tsx:250 |
| janela ou peça | FichaCentro: [onClose={() => setFicha(null)}] | CentroCustoFicha.tsx:263 | ficha | CentroCustoFicha.tsx:266 |
| janela ou peça | ModalComprasSemCentro: [onClose={() => setSemCentroAberto(false)}] | CentroCustoFicha.tsx:266 | semCentroAberto | CentroCustoFicha.tsx:266 |
| janela ou peça | PainelCentroCusto: [onClose={() => setPainel(null)}] | CentroCustoFicha.tsx:267 | painel | CentroCustoFicha.tsx:272 |
| janela ou peça | TiposCentroModal: [onClose={() => setTiposAberto(false)}] | CentroCustoFicha.tsx:268 | tiposAberto | CentroCustoFicha.tsx:272 |
| janela ou peça | ModalLancarDespesa: [onClose={() => setModalDespesa(null)}] | CentroCustoFicha.tsx:269 | modalDespesa | CentroCustoFicha.tsx:272 |
| janela ou peça | ListaConfiguravelModal: [onClose={() => setCategoriasAberto(false)}] | CentroCustoFicha.tsx:270 | categoriasAberto | CentroCustoFicha.tsx:272 |
| mensagem | 'Digite o valor anual (ex.: 120.000,00) para dividir pelos 12 meses.' | CentroCustoFicha.tsx:371 | se v === null \|\| !Number.isFinite(v) \|\| v < 0 | CentroCustoFicha.tsx:373 |
| pergunta | `Substituir os 12 valores de ${anoOrc} por ${reais(v)} dividido igualmente?` | CentroCustoFicha.tsx:372 | campos.some(t => String(t).trim()) | CentroCustoFicha.tsx:374 |
| mensagem | `Este centro não tem orçamento em ${anoOrc - 1} para copiar.` | CentroCustoFicha.tsx:377 | se !ant.some(t => String(t).trim()) | CentroCustoFicha.tsx:379 |
| pergunta | `Substituir os valores de ${anoOrc} pelos de ${anoOrc - 1}?` | CentroCustoFicha.tsx:378 | campos.some(t => String(t).trim()) | CentroCustoFicha.tsx:380 |
| pergunta | `Esvaziar o orçamento de ${anoOrc}? Os meses ficam sem valor (e sem alerta) quando você salvar.` | CentroCustoFicha.tsx:383 | sempre | CentroCustoFicha.tsx:385 |
| mensagem | `Código trocado: ${gravado.codigo} → ${codigo}.${soma ? ` Atualizados ${soma} registro(s) onde ele estava esc… | CentroCustoFicha.tsx:430 | se gravado E se codigo !== gravado.codigo | CentroCustoFicha.tsx:432 |
| mensagem | 'Centro de custo salvo.' | CentroCustoFicha.tsx:471 | sempre | CentroCustoFicha.tsx:473 |
| janela | "modal-overlay acn-cc-overlay" | CentroCustoFicha.tsx:480 | sempre | CentroCustoFicha.tsx:578 |
| campo | input "Ex: PROD, ADM, ATV" | CentroCustoFicha.tsx:491 | !gravado && !form.parent_id | CentroCustoFicha.tsx:492 |
| campo | input {form.parent_id ? 'Sugerido pelo pai' : 'Digite a sigla acima'} | CentroCustoFicha.tsx:501 | sempre | CentroCustoFicha.tsx:502 |
| campo | input "Nome completo do centro" | CentroCustoFicha.tsx:509 | sempre | CentroCustoFicha.tsx:511 |
| campo | select "cc-pai" | CentroCustoFicha.tsx:514 | sempre | CentroCustoFicha.tsx:516 |
| campo | textarea "Observações sobre o uso deste centro de custo (opcional)" | CentroCustoFicha.tsx:521 | sempre | CentroCustoFicha.tsx:522 |
| campo | select "cc-tipo" | CentroCustoFicha.tsx:531 | sempre | CentroCustoFicha.tsx:533 |
| campo | select "cc-empresa" | CentroCustoFicha.tsx:538 | sempre | CentroCustoFicha.tsx:540 |
| campo | select "cc-resp" | CentroCustoFicha.tsx:545 | sempre | CentroCustoFicha.tsx:547 |
| campo | input "cc-vini" | CentroCustoFicha.tsx:555 | sempre | CentroCustoFicha.tsx:557 |
| campo | input "cc-vfim" | CentroCustoFicha.tsx:559 | sempre | CentroCustoFicha.tsx:561 |
| campo | input | CentroCustoFicha.tsx:564 | sempre | CentroCustoFicha.tsx:566 |
| aviso ou selo | Por segurança, o orçamento não pode ser alterado agora — feche e abra a ficha de novo. | CentroCustoFicha.tsx:572 | orcErro | CentroCustoFicha.tsx:574 |
| campo | select "Ano do orçamento" | CentroCustoFicha.tsx:576 | sempre | CentroCustoFicha.tsx:578 |
| aba ou filtro | Chips {[ { id: 'proprio', rotulo: 'Orçamento próprio' }, { id: 'soma_filhos', rotulo: 'Soma dos filhos' }, ]} | CentroCustoFicha.tsx:581 | temFilhos | CentroCustoFicha.tsx:583 |
| aviso ou selo | O orçamento deste centro é a soma dos filhos ativos (cada filho vale pelo seu próprio orçamento). Mude para "… | CentroCustoFicha.tsx:589 | form.orcamento_modo === 'soma_filhos' && somaFilhos | CentroCustoFicha.tsx:584 |
| campo | CampoMoeda "Valor anual (ex.: 120.000,00)" | CentroCustoFicha.tsx:598 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} | CentroCustoFicha.tsx:600 |
| botão ou clique | Botao: Dividir igual pelos 12 meses [onClick={dividirIgual}] | CentroCustoFicha.tsx:600 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} | CentroCustoFicha.tsx:602 |
| botão ou clique | Botao: Copiar de [onClick={copiarAnterior}] | CentroCustoFicha.tsx:601 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} | CentroCustoFicha.tsx:603 |
| botão ou clique | Botao: Esvaziar [onClick={limparAno}] | CentroCustoFicha.tsx:602 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} | CentroCustoFicha.tsx:604 |
| campo | CampoMoeda "0,00" | CentroCustoFicha.tsx:608 | NÃO (form.orcamento_modo === 'soma_filhos' && somaFilhos) E disabled={!orcPronto \|\| !!orcErro} | CentroCustoFicha.tsx:610 |
| aviso ou selo | <Faixa tom="erro"> | CentroCustoFicha.tsx:622 | erro | CentroCustoFicha.tsx:484 |
| botão ou clique | Botao: Salvando… Salvar [onClick={salvar}] | CentroCustoFicha.tsx:625 | disabled={salvando} | CentroCustoFicha.tsx:484 |
| botão ou clique | Botao: Fechar Cancelar [onClick={onClose}] | CentroCustoFicha.tsx:626 | disabled={salvando} | CentroCustoFicha.tsx:485 |
| janela ou peça | ListaConfiguravelModal: [onClose={onClose}] | CentroCustoFicha.tsx:655 | sempre | CentroCustoFicha.tsx:652 |

## src/CentroCustoShared.tsx (66)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | select {value \|\| ''} | CentroCustoShared.tsx:186 | sempre | CentroCustoShared.tsx:187 |
| campo | input "ex: 6" | CentroCustoShared.tsx:226 | sempre | CentroCustoShared.tsx:227 |
| botão ou clique | Botao: x [onClick={() => onChange(String(q))}] | CentroCustoShared.tsx:229 | sempre | CentroCustoShared.tsx:230 |
| mensagem | 'Não foi possível conferir o que já foi pago neste contrato (' + erroLeitura + '). Nada foi gravado: use "Ten… | CentroCustoShared.tsx:289 | se erroLeitura | CentroCustoShared.tsx:290 |
| mensagem | 'Informe um valor válido.' | CentroCustoShared.tsx:290 | se !vNum \|\| vNum <= 0 | CentroCustoShared.tsx:291 |
| mensagem | trava.mensagem | CentroCustoShared.tsx:294 | se !trava.ok | CentroCustoShared.tsx:296 |
| mensagem | 'Erro ao lançar medição: ' + error.message | CentroCustoShared.tsx:302 | se error | CentroCustoShared.tsx:303 |
| botão ou clique | div: Lançar Medição — Total negociado: R$ pt-BR · Já pago: ... `R$ ${jaPago.toLocaleString('pt-BR',{minimumFr… | CentroCustoShared.tsx:309 | sempre | CentroCustoShared.tsx:311 |
| aviso ou selo | Não foi possível conferir o que já foi pago neste contrato ( ). Nada pode ser lançado antes disso. | CentroCustoShared.tsx:327 | erroLeitura | CentroCustoShared.tsx:329 |
| botão ou clique | Botao: Tentar de novo [onClick={lerJaPago}] | CentroCustoShared.tsx:327 | erroLeitura | CentroCustoShared.tsx:329 |
| campo | CampoMoeda "0,00" | CentroCustoShared.tsx:333 | sempre | CentroCustoShared.tsx:334 |
| aviso ou selo | Isso ultrapassa o valor total negociado em R$ pt-BR . | CentroCustoShared.tsx:337 | vNum > 0 && excedente > 0 | CentroCustoShared.tsx:321 |
| campo | textarea {nParcelas ? `Ex: referente à etapa X (sem texto, vai como "Parcela ${numeroDaParcela}/${nParcelas}"… | CentroCustoShared.tsx:341 | sempre | CentroCustoShared.tsx:342 |
| campo | input "mm-data" | CentroCustoShared.tsx:347 | sempre | CentroCustoShared.tsx:349 |
| botão ou clique | Botao: Salvando... Lançar Medição [onClick={salvar}] | CentroCustoShared.tsx:351 | disabled={salvando \|\| !!erroLeitura} | CentroCustoShared.tsx:311 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CentroCustoShared.tsx:354 | sempre | CentroCustoShared.tsx:314 |
| mensagem | 'Informe a descrição.' | CentroCustoShared.tsx:441 | se !descricao.trim() | CentroCustoShared.tsx:436 |
| mensagem | 'Informe um valor válido.' | CentroCustoShared.tsx:442 | se !Number.isFinite(v) \|\| v < 0 | CentroCustoShared.tsx:437 |
| mensagem | 'Informe a data.' | CentroCustoShared.tsx:443 | se !data | CentroCustoShared.tsx:438 |
| mensagem | 'Escolha o centro de custo.' | CentroCustoShared.tsx:444 | se !centroId | CentroCustoShared.tsx:439 |
| mensagem | MSG_PARCELAS | CentroCustoShared.tsx:446 | se ehContrato && !pp.ok | CentroCustoShared.tsx:441 |
| mensagem | trava.mensagem | CentroCustoShared.tsx:449 | se !trava.ok | CentroCustoShared.tsx:446 |
| pergunta | `Já existem ${medicoes} medições lançadas neste contrato, e você combinou ${pp.n} parcelas.\n\n` + `A lista v… | CentroCustoShared.tsx:451 | ehContrato && pp.n && medicoes > pp.n | CentroCustoShared.tsx:446 |
| pergunta | `O total negociado (${moeda(v)}) ficou ABAIXO do que já foi pago (${moeda(jaPago)}).\n\n` + `O contrato vai a… | CentroCustoShared.tsx:456 | abaixoDoPago | CentroCustoShared.tsx:452 |
| mensagem | `Este contrato já tem ${moeda(jaPago)} em medições lançadas.\n\n` + `Para voltar a ser à vista, apague as med… | CentroCustoShared.tsx:464 | se trocouForma && eraContrato && jaPago > 0 | CentroCustoShared.tsx:459 |
| pergunta | ehContrato ? `Transformar esta despesa à vista em CONTRATO PARCELADO?\n\n` + `${moeda(v)} passa a ser o total… | CentroCustoShared.tsx:469 | trocouForma | CentroCustoShared.tsx:465 |
| mensagem | 'Não foi possível salvar: ' + error.message | CentroCustoShared.tsx:499 | se error | CentroCustoShared.tsx:494 |
| mensagem | travaEx.mensagem | CentroCustoShared.tsx:508 | se !travaEx.ok | CentroCustoShared.tsx:506 |
| pergunta | `Excluir este lançamento?\n\n${lancamento.descricao}\n${moeda(quanto)} · ` + `${String(lancamento.data).slice… | CentroCustoShared.tsx:513 | sempre | CentroCustoShared.tsx:509 |
| mensagem | 'Não foi possível excluir: ' + error.message | CentroCustoShared.tsx:520 | se error | CentroCustoShared.tsx:515 |
| mensagem | 'Não foi possível ler as outras partes do rateio' + (erroIrmaos ? ' (' + erroIrmaos + ')' : '') + '. Por segu… | CentroCustoShared.tsx:529 | se !irmaosLidos | CentroCustoShared.tsx:524 |
| mensagem | travaRat.mensagem | CentroCustoShared.tsx:531 | se !travaRat.ok | CentroCustoShared.tsx:529 |
| pergunta | `Excluir o rateio inteiro?\n\n${lancamento.descricao}\n${partes} parte(s), ${moeda(somaTotal)} no total.\n\nT… | CentroCustoShared.tsx:534 | sempre | CentroCustoShared.tsx:529 |
| mensagem | 'Não foi possível excluir: ' + error.message | CentroCustoShared.tsx:538 | se error | CentroCustoShared.tsx:533 |
| botão ou clique | div: Editar lançamento — contrato parcelado — medição Lançado por — ` em ${new Date(lancamento.criado_em).toL… | CentroCustoShared.tsx:547 | sempre | CentroCustoShared.tsx:543 |
| aviso ou selo | Nada foi gravado. | CentroCustoShared.tsx:561 | mesFechado | CentroCustoShared.tsx:558 |
| aba ou filtro | Chips {[{ id: 'vista', rotulo: 'À Vista' }, { id: 'parcelado', rotulo: 'Parcelado' }]} | CentroCustoShared.tsx:568 | !ehMedicao | CentroCustoShared.tsx:565 |
| aviso ou selo | Vira contrato: o valor passa a ser o total negociado e os pagamentos entram depois como medições. Vira despes… | CentroCustoShared.tsx:571 | !ehMedicao E trocouForma | CentroCustoShared.tsx:558 |
| campo | input "el-desc" | CentroCustoShared.tsx:582 | sempre | CentroCustoShared.tsx:579 |
| campo | CampoMoeda "0,00" | CentroCustoShared.tsx:588 | sempre | CentroCustoShared.tsx:585 |
| campo | input "el-data" | CentroCustoShared.tsx:592 | sempre | CentroCustoShared.tsx:589 |
| campo | CampoParcelas | CentroCustoShared.tsx:598 | ehContrato && !ehMedicao | CentroCustoShared.tsx:595 |
| campo | CentroCustoSelect {centroId} | CentroCustoShared.tsx:609 | sempre | CentroCustoShared.tsx:606 |
| campo | select "el-cat" | CentroCustoShared.tsx:619 | sempre | CentroCustoShared.tsx:616 |
| campo | input "el-comp" | CentroCustoShared.tsx:626 | sempre | CentroCustoShared.tsx:623 |
| campo | input "el-forn" | CentroCustoShared.tsx:632 | sempre | CentroCustoShared.tsx:629 |
| campo | input "el-nf" | CentroCustoShared.tsx:636 | sempre | CentroCustoShared.tsx:633 |
| aviso ou selo | Não foi possível ler as outras partes do rateio ( ). Enquanto isso, "Excluir o rateio todo" fica desligado. | CentroCustoShared.tsx:642 | lancamento?.rateio_grupo_id && erroIrmaos | CentroCustoShared.tsx:639 |
| botão ou clique | Botao: Tentar de novo [onClick={lerIrmaos}] | CentroCustoShared.tsx:642 | lancamento?.rateio_grupo_id && erroIrmaos | CentroCustoShared.tsx:639 |
| aviso ou selo | Esta despesa é uma parte de um rateio ` (${irmaos.length} partes: ${irmaos.map((x) => `${x.centro_custo_id ==… | CentroCustoShared.tsx:647 | lancamento?.rateio_grupo_id | CentroCustoShared.tsx:645 |
| botão ou clique | Botao: Excluir [onClick={excluir}] | CentroCustoShared.tsx:658 | disabled={salvando \|\| mesFechado} | CentroCustoShared.tsx:549 |
| botão ou clique | Botao: Excluir o rateio todo [onClick={excluirRateio}] | CentroCustoShared.tsx:660 | lancamento?.rateio_grupo_id E disabled={salvando \|\| mesFechado \|\| !irmaosLidos} | CentroCustoShared.tsx:547 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CentroCustoShared.tsx:663 | disabled={salvando} | CentroCustoShared.tsx:723 |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvar}] | CentroCustoShared.tsx:664 | disabled={salvando \|\| mesFechado} | CentroCustoShared.tsx:722 |
| mensagem | 'Informe a descrição do material.' | CentroCustoShared.tsx:707 | se !descricao.trim() | CentroCustoShared.tsx:694 |
| mensagem | 'Informe um valor válido.' | CentroCustoShared.tsx:708 | se valor !== '' && (!Number.isFinite(v) \|\| v < 0) | CentroCustoShared.tsx:695 |
| mensagem | trava.mensagem | CentroCustoShared.tsx:711 | se !trava.ok | CentroCustoShared.tsx:698 |
| mensagem | 'Não foi possível salvar: ' + error.message | CentroCustoShared.tsx:725 | se error | CentroCustoShared.tsx:712 |
| botão ou clique | div: Editar pedido de compra — — Fornecedor — · status — ` · OC ${pedido.numero_oc}` . A alteração fica na au… | CentroCustoShared.tsx:734 | sempre | CentroCustoShared.tsx:722 |
| aviso ou selo | Nada foi gravado. | CentroCustoShared.tsx:746 | mesFechado | CentroCustoShared.tsx:731 |
| campo | textarea "ep-desc" | CentroCustoShared.tsx:750 | sempre | CentroCustoShared.tsx:735 |
| campo | CampoMoeda "0,00" | CentroCustoShared.tsx:756 | sempre | CentroCustoShared.tsx:741 |
| campo | input "ep-data" | CentroCustoShared.tsx:760 | sempre | CentroCustoShared.tsx:745 |
| campo | CentroCustoSelect {centroId} | CentroCustoShared.tsx:766 | sempre | CentroCustoShared.tsx:751 |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvar}] | CentroCustoShared.tsx:780 | disabled={salvando \|\| mesFechado} | CentroCustoShared.tsx:722 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CentroCustoShared.tsx:781 | disabled={salvando} | CentroCustoShared.tsx:723 |

## src/CentroCustoLancamento.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | resumo | CentroCustoLancamento.tsx:158 | sempre | CentroCustoLancamento.tsx:161 |
| mensagem | 'A despesa foi lançada, mas o anexo não subiu: ' + errosAnexo.join(' · ') | CentroCustoLancamento.tsx:159 | se errosAnexo.length | CentroCustoLancamento.tsx:161 |
| janela | "modal-overlay acn-cc-overlay" | CentroCustoLancamento.tsx:165 | sempre | CentroCustoLancamento.tsx:222 |
| aba ou filtro | Chips {[{ id: 'vista', rotulo: 'À vista' }, { id: 'parcelado', rotulo: 'Parcelado' }]} | CentroCustoLancamento.tsx:170 | sempre | CentroCustoLancamento.tsx:173 |
| campo | CampoMoeda "0,00" | CentroCustoLancamento.tsx:175 | sempre | CentroCustoLancamento.tsx:178 |
| campo | input "dp-data" | CentroCustoLancamento.tsx:179 | sempre | CentroCustoLancamento.tsx:182 |
| campo | input "dp-comp" | CentroCustoLancamento.tsx:183 | sempre | CentroCustoLancamento.tsx:186 |
| campo | textarea "Ex: Manutenção do compressor, material extra..." | CentroCustoLancamento.tsx:191 | sempre | CentroCustoLancamento.tsx:194 |
| campo | select "dp-cat" | CentroCustoLancamento.tsx:197 | sempre | CentroCustoLancamento.tsx:200 |
| campo | input "Quem recebeu o pagamento" | CentroCustoLancamento.tsx:204 | sempre | CentroCustoLancamento.tsx:207 |
| campo | input "Número da nota" | CentroCustoLancamento.tsx:208 | sempre | CentroCustoLancamento.tsx:211 |
| campo | input "ex: 6" | CentroCustoLancamento.tsx:219 | ehParcelado | CentroCustoLancamento.tsx:222 |
| botão ou clique | Botao: x [onClick={() => setParcelas(String(q))}] | CentroCustoLancamento.tsx:220 | ehParcelado | CentroCustoLancamento.tsx:223 |
| campo | input | CentroCustoLancamento.tsx:236 | !ehParcelado | CentroCustoLancamento.tsx:239 |
| campo | select {`Centro da parte ${i + 1}`} | CentroCustoLancamento.tsx:243 | !ehParcelado E ratear | CentroCustoLancamento.tsx:246 |
| campo | input {`Percentual da parte ${i + 1}`} | CentroCustoLancamento.tsx:247 | !ehParcelado E ratear | CentroCustoLancamento.tsx:250 |
| botão ou clique | Botao: {`Remover a parte ${i + 1}`} [onClick={async () => { if (!await confirmarRemocao('a parte ' + (i …] | CentroCustoLancamento.tsx:250 | !ehParcelado E ratear E disabled={partes.length <= 2} | CentroCustoLancamento.tsx:253 |
| pergunta | 'a parte ' + (i + 1) + ' do rateio' | CentroCustoLancamento.tsx:250 | !ehParcelado E ratear | CentroCustoLancamento.tsx:253 |
| botão ou clique | Botao: Outro centro [onClick={() => setPartes(ps => [...ps, { centroId: '', pct: '' }])}] | CentroCustoLancamento.tsx:254 | !ehParcelado E ratear | CentroCustoLancamento.tsx:257 |
| botão ou clique | Botao: Dividir igual [onClick={() => { const q = percentuaisIguais(partes.length); setPar…] | CentroCustoLancamento.tsx:255 | !ehParcelado E ratear | CentroCustoLancamento.tsx:258 |
| aviso ou selo | <Faixa tom="erro"> | CentroCustoLancamento.tsx:264 | erro | CentroCustoLancamento.tsx:223 |
| botão ou clique | Botao: Salvando… Criar contrato Lançar despesa [onClick={salvar}] | CentroCustoLancamento.tsx:267 | disabled={salvando} | CentroCustoLancamento.tsx:223 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CentroCustoLancamento.tsx:268 | disabled={salvando} | CentroCustoLancamento.tsx:170 |

## src/CentroCustoUso.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Só um aviso: a compra pode seguir normalmente. | CentroCustoUso.tsx:101 | sempre | CentroCustoUso.tsx:103 |
| pergunta | `Gravar o centro de custo em ${itens.length} compra(s)?\n${linhas.join('\n')}${mais}\n\nSó entram as compras … | CentroCustoUso.tsx:218 | sempre | CentroCustoUso.tsx:220 |
| mensagem | `Centro de custo gravado em ${r?.aplicados ?? 0} compra(s).${r?.ja_tinham_centro ? ` ${r.ja_tinham_centro} já… | CentroCustoUso.tsx:224 | sempre | CentroCustoUso.tsx:226 |
| botão ou clique | div: Compras sem centro de custo Compras que não estão ligadas a nenhum centro (as descartadas ficam de fora)… | CentroCustoUso.tsx:240 | sempre | CentroCustoUso.tsx:244 |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}> | CentroCustoUso.tsx:249 | erro | CentroCustoUso.tsx:253 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CentroCustoUso.tsx:249 | erro | CentroCustoUso.tsx:253 |
| aviso ou selo | <Faixa tom="atencao"> | CentroCustoUso.tsx:250 | aviso | CentroCustoUso.tsx:254 |
| aviso ou selo | Só Admin e gerentes gravam o centro das compras; você pode olhar a lista. | CentroCustoUso.tsx:251 | !podeGravar | CentroCustoUso.tsx:258 |
| aviso ou selo | compra(s) são de mês fechado e não recebem centro por aqui (ficam fora do lote). Para dar centro a elas, o Ad… | CentroCustoUso.tsx:252 | nFechadas > 0 | CentroCustoUso.tsx:258 |
| campo | input "Buscar por pedido, material, fornecedor…" | CentroCustoUso.tsx:260 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:264 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | CentroCustoUso.tsx:262 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E disabled={carregando \|\| salvando} | CentroCustoUso.tsx:266 |
| campo | select "Centro para as compras marcadas" | CentroCustoUso.tsx:266 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:270 |
| botão ou clique | Botao: Aplicar às marcadas ( ) [onClick={aplicarAsMarcadas}] | CentroCustoUso.tsx:270 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E disabled={!podeGravar} | CentroCustoUso.tsx:274 |
| coluna | (sem texto) | CentroCustoUso.tsx:275 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:279 |
| campo | input "Marcar todas" | CentroCustoUso.tsx:275 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:279 |
| coluna | Pedido | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:280 |
| coluna | Material | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:280 |
| coluna | Situação | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:280 |
| coluna | Valor | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:280 |
| coluna | Texto antigo | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:280 |
| coluna | Centro a gravar | CentroCustoUso.tsx:276 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:280 |
| campo | input {`Marcar ${p.numero_pedido}`} | CentroCustoUso.tsx:281 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:285 |
| aviso ou selo | <Selo familia={FAMILIA_COMPRA[p.status_compra] \|\| 'neutro'}> | CentroCustoUso.tsx:284 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:288 |
| aviso ou selo | mês fechado | CentroCustoUso.tsx:288 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E fechadaPorId[p.id] | CentroCustoUso.tsx:292 |
| campo | select {`Centro de ${p.numero_pedido}`} | CentroCustoUso.tsx:289 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E disabled={!podeGravar \|\| fechadaPorId[p.id]} | CentroCustoUso.tsx:293 |
| pergunta | p.id | CentroCustoUso.tsx:289 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) | CentroCustoUso.tsx:293 |
| aviso ou selo | sugerido pelo texto | CentroCustoUso.tsx:293 | NÃO (carregando && !compras.length) E NÃO (!erro && compras.length === 0) E sugeridos[p.id] | CentroCustoUso.tsx:292 |
| botão ou clique | Botao: Gravando… `Conferir e gravar (${comEscolha.length})` [onClick={gravar}] | CentroCustoUso.tsx:304 | disabled={salvando \|\| !podeGravar \|\| comEscolha.length === 0} | CentroCustoUso.tsx:244 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CentroCustoUso.tsx:305 | disabled={salvando} | CentroCustoUso.tsx:245 |

## src/DespesaAnexos.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Alguns arquivos não foram enviados: ' + erros.join(' · ') | DespesaAnexos.tsx:55 | se erros.length | DespesaAnexos.tsx:55 |
| pergunta | `Remover o anexo "${a.nome}"?` | DespesaAnexos.tsx:59 | sempre | DespesaAnexos.tsx:59 |
| mensagem | 'Não foi possível remover o anexo: ' + error.message | DespesaAnexos.tsx:61 | se error | DespesaAnexos.tsx:61 |
| link | (sem texto) | DespesaAnexos.tsx:72 | NÃO (anexos === null) E NÃO (anexos.length === 0) | DespesaAnexos.tsx:73 |
| botão ou clique | Botao: {`Remover ${a.nome}`} [onClick={() => remover(a)}] | DespesaAnexos.tsx:73 | NÃO (anexos === null) E NÃO (anexos.length === 0) E podeEditar | DespesaAnexos.tsx:73 |
| campo | input | DespesaAnexos.tsx:78 | podeEditar E disabled={enviando} | DespesaAnexos.tsx:78 |

