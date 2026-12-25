# Inventário: etapa 2, fatia 4 (quadros da OP nas telas de setor)

Feito sobre `origin/main` cdb88d48. Linhas da versão no ar.

**Só desta fatia:** `AcnTabShared.tsx`: `BotaoPendencias`, `OplMovimentadas`, `ResumoLoteModal` e `DemandasSetorWidget`.
**Onde aparecem:** demandas do setor em Almoxarifado, Engenharia e Adaptação; histórico nessas e em PCP, Fiscal, Serralheria, Chicotes, Laboratório e Demandas gerais; resumo do lote no menu da janela da OP.
**Ficam nas telas donas:** o que as listas de cada tela usam (`LinkOpl`, `VeiculoOuEnvio`, `SeloFrete`, `BuscaOplInput`, `DemandaFooter`), migrado com cada uma.

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Botão Pendências de cada OP em processo | AcnTabShared.tsx:194 | sempre | AcnTabShared.tsx:195 |
| Janela das pendências: quantas e em que setores, tabela, fechar | AcnTabShared.tsx:199 | `open` | AcnTabShared.tsx:198; ganhou o X |
| Abrir e fechar o histórico pelo título | AcnTabShared.tsx:339 | sempre | AcnTabShared.tsx:311; virou botão de verdade (teclado) |
| Buscar (só lê ao clicar) | AcnTabShared.tsx:367 | `open` | AcnTabShared.tsx:334 |
| Limpar os filtros e ler tudo | AcnTabShared.tsx:371 | `open` e `temFiltro` | AcnTabShared.tsx:335 |
| Logs de Movimentação ou Em Processo | AcnTabShared.tsx:384 | `open` | AcnTabShared.tsx:340 |
| Etapa de cada OP em processo | AcnTabShared.tsx, tabela Em Processo | sempre | AcnTabShared.tsx:386; agora com a cor da etapa |
| Janela do resumo do lote (camada 2100) | AcnTabShared.tsx:659 | `verResumoLote` | AcnTabShared.tsx:582 |
| Imprimir o resumo do lote; o papel não mudou | AcnTabShared.tsx:670 | `disabled={!lista.length}` | AcnTabShared.tsx:584 |
| A unidade de onde se veio em destaque | AcnTabShared.tsx, tabela do resumo | `u.opl === opl` | `data-atual` |
| Ver | AcnTabShared.tsx:1797 | sempre | AcnTabShared.tsx:1673 |
| Acompanhar (era ACOMP.) | AcnTabShared.tsx:1800 | `d.numero_opl` | AcnTabShared.tsx:1674 |
| Observação (era OBS) | AcnTabShared.tsx:1803 | sempre | AcnTabShared.tsx:1675 |
| Pausar | AcnTabShared.tsx:1812 | `emAndamento && !fora` e `!d.pausado` | AcnTabShared.tsx:1670 |
| Retomar | AcnTabShared.tsx:1814 | `emAndamento && !fora` e `d.pausado` | AcnTabShared.tsx:1671 |
| Concluir | AcnTabShared.tsx:1817 | `emAndamento && !fora` e `!d.pausado` | AcnTabShared.tsx:1669 |
| Aguardando o horário (era Aguard. horário) | AcnTabShared.tsx, coluna Ações | `emAndamento && fora` | coluna Ações |
| Janela de iniciar: responsável, Enter inicia | AcnTabShared.tsx:1834 | `modalIniciar` | AcnTabShared.tsx:1686; ganhou o X |
| Janela de observação com @menção; clicar fora oferece salvar | AcnTabShared.tsx:1852 | `modalObs` | AcnTabShared.tsx:1703 |
| Janela de detalhes, com o histórico de ações | AcnTabShared.tsx:1894 | `modalVer` | AcnTabShared.tsx:1740 |
| Ajuste em destaque na linha | AcnTabShared.tsx, tabela de demandas | `isAjuste` | `data-ajuste` |
| Aviso da Menção abre a demanda; leitura a cada 30 s só com a aba à vista; número da aba | AcnTabShared.tsx, DemandasSetorWidget | `__acnDeepLink`, `intervaloVisivel`, `onContagem` | não mudou |
| O quadro some quando não há demanda e a leitura deu certo | AcnTabShared.tsx, DemandasSetorWidget | `demandas.length === 0 && !erroDemandas` | igual |

## Achado pelo rascunho automático, com o mesmo texto e a mesma condição

| tipo | função | linha | condição | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Tentar de novo [onClick={buscar}] | 207 | open E NÃO (loading) E erro | AcnTabShared.tsx:204 |
| coluna | Setor | 221 | open E NÃO (loading) E NÃO (erro) E NÃO (pendencias.length === 0) | AcnTabShared.tsx:210 |
| coluna | Descrição | 222 | open E NÃO (loading) E NÃO (erro) E NÃO (pendencias.length === 0) | AcnTabShared.tsx:210 |
| coluna | Status | 223 | open E NÃO (loading) E NÃO (erro) E NÃO (pendencias.length === 0) | AcnTabShared.tsx:210 |
| coluna | Responsável | 224 | open E NÃO (loading) E NÃO (erro) E NÃO (pendencias.length === 0) | AcnTabShared.tsx:210 |
| coluna | Abertura | 225 | open E NÃO (loading) E NÃO (erro) E NÃO (pendencias.length === 0) | AcnTabShared.tsx:210 |
| botão ou clique | Botao: Fechar [onClick={() => setOpen(false)}] | 254 | open | AcnTabShared.tsx:200 |
| campo | select {fOperador} | 350 | open | AcnTabShared.tsx:321 |
| campo | input {fDataInicio} | 359 | open | AcnTabShared.tsx:328 |
| campo | input {fDataFim} | 364 | open | AcnTabShared.tsx:332 |
| coluna | Data/Hora | 402 | open E aba === 'logs' E NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) | AcnTabShared.tsx:352 |
| coluna | OP | 403 | open E aba === 'logs' E NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) | AcnTabShared.tsx:352 |
| coluna | Setor | 404 | open E aba === 'logs' E NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) | AcnTabShared.tsx:352 |
| coluna | Evento | 405 | open E aba === 'logs' E NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) | AcnTabShared.tsx:352 |
| coluna | Operador | 406 | open E aba === 'logs' E NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) | AcnTabShared.tsx:352 |
| coluna | Status anterior → novo | 407 | open E aba === 'logs' E NÃO (loading) E NÃO (erroLogs) E NÃO (logs.length === 0) | AcnTabShared.tsx:352 |
| coluna | OP | 443 | open E aba === 'processo' | AcnTabShared.tsx:375 |
| coluna | Cliente | 444 | open E aba === 'processo' | AcnTabShared.tsx:375 |
| coluna | Tipo | 445 | open E aba === 'processo' | AcnTabShared.tsx:375 |
| coluna | Status | 446 | open E aba === 'processo' | AcnTabShared.tsx:375 |
| coluna | Último Registro | 447 | open E aba === 'processo' | AcnTabShared.tsx:375 |
| coluna | Pendências | 448 | open E aba === 'processo' | AcnTabShared.tsx:375 |
| mensagem | 'O navegador bloqueou a janela de impressão.' | 640 | se !w | AcnTabShared.tsx:563 |
| impressão ou planilha | w.print | 655 | sempre | AcnTabShared.tsx:578 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | 673 | sempre | AcnTabShared.tsx:585 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativaLote(n => n + 1)}] | 682 | NÃO (!unidades) E erroLote | AcnTabShared.tsx:589 |
| coluna | (sem texto) | 698 | NÃO (!unidades) E NÃO (erroLote) | AcnTabShared.tsx:595 |
| atualização periódica | intervaloVisivel(fetchDemandas, 30000) | 1582 | sempre | AcnTabShared.tsx:1470 |
| atualização periódica | setInterval(() => setTick(p => p + 1), 1000) | 1587 | sempre | AcnTabShared.tsx:1475 |
| chega de fora | pend = (window as Livre).__acnDeepLink | 1595 | sempre | AcnTabShared.tsx:1483 |
| chega de fora | (window as Livre).__acnDeepLink = null | 1597 | sempre | AcnTabShared.tsx:1485 |
| chega de fora | 'acn:abrir-registro' | 1603 | sempre | AcnTabShared.tsx:1491 |
| mensagem | 'Não foi possível gravar: ' + error.message | 1627 | se error | AcnTabShared.tsx:1515 |
| mensagem | `Esta demanda já mudou de situação (outra pessoa mexeu nela). Não deu para ${acao}; a lista foi atualizada.` | 1636 | sempre | AcnTabShared.tsx:1524 |
| mensagem | 'Informe o responsavel!' | 1639 | se !responsavel.trim() | AcnTabShared.tsx:1527 |
| pergunta | `Quanto foi produzido de verdade?\n\nPedido: ${d.quantidade \|\| 0} ${d.unidade \|\| 'un'}. ` + `Esta quantid… | 1683 | se d?.item_id | AcnTabShared.tsx:1571 |
| mensagem | 'Informe uma quantidade maior que zero.' | 1690 | se d?.item_id E se !(lido.valor! > 0) | AcnTabShared.tsx:1578 |
| pergunta | `Concluir a demanda${d?.numero_opl ? ` da OP ${d.numero_opl}` : ''}? Ela sai da lista de pendentes.` | 1692 | sempre | AcnTabShared.tsx:1580 |
| mensagem | `Demanda concluída com ${produzida} ${d.unidade \|\| 'un'}. ` + `O estoque sobe quando o Almoxarifado conferi… | 1714 | se produzida != null | AcnTabShared.tsx:1602 |
| coluna | Data | 1759 | sempre | AcnTabShared.tsx:1643 |
| coluna | OP | 1759 | sempre | AcnTabShared.tsx:1643 |
| coluna | Status | 1759 | sempre | AcnTabShared.tsx:1643 |
| coluna | Tempo Útil | 1760 | sempre | AcnTabShared.tsx:1644 |
| botão ou clique | Botao: INICIAR [onClick={() => { setModalIniciar(d); setResponsavel(currentUser?.no…] | 1806 | d.status === 'Pendente' | AcnTabShared.tsx:1667 |
| botão ou clique | Botao: CONCLUIR [onClick={() => concluir(d)}] | 1817 | emAndamento && !fora E !d.pausado | AcnTabShared.tsx:1669 |
| campo | ColaboradorSelect "Selecione o responsável" | 1838 | modalIniciar | AcnTabShared.tsx:1693 |
| botão ou clique | Botao: INICIAR [onClick={iniciar}] | 1844 | modalIniciar | AcnTabShared.tsx:1688 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalIniciar(null)}] | 1845 | modalIniciar | AcnTabShared.tsx:1689 |
| campo | MencaoTextarea "Adicione uma observação... @Nome para mencionar" | 1858 | modalObs | AcnTabShared.tsx:1709 |
| botão ou clique | Botao: SALVAR [onClick={salvarObs}] | 1862 | modalObs | AcnTabShared.tsx:1705 |
| botão ou clique | Botao: Fechar [onClick={() => setModalObs(null)}] | 1863 | modalObs | AcnTabShared.tsx:1706 |
| janela ou peça | OplAcompModal: [onClose={() => setModalAcomp(null)}] | 1871 | modalAcomp | AcnTabShared.tsx:1718 |
| botão ou clique | Botao: Fechar [onClick={() => setModalVer(null)}] | 1951 | modalVer | AcnTabShared.tsx:1741 |
