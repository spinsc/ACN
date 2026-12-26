# Inventário: etapa 4, Almoxarifado, fatia 3: o Estoque

Feito sobre `origin/main` f996c6c2: as linhas da terceira coluna são as daquele commit; as do destino, as de ad3a2c94 (em Estoque.tsx podem ter andado poucas linhas depois da revisão).

**Fatias:** (1) a fila e (2) as janelas do kit e da embalagem, no ar; (3) esta: a aba Estoque inteira. Com ela a etapa 4 fica completa.
**Só desta tela:** Estoque.tsx (painel, retirada, categorias, contagem, mínimo e ideal), CargaDeSaldoTela, ListaDeContagemTela, ReservasAbertasTela, RetiradasPorSetorTela, ReposicaoDeEstoqueTela; novos: EstoqueLista.ts (regras puras) e visual-novo-estoque.css.
**Aparece em mais de uma tela:** EstoqueComparadoTela (também Compras › Estoque comparado: lá segue a tabela no visual antigo até a etapa 10, sem mudança); CamposEstoqueItem, CamposEstruturaChicote e SeloEstoque (Cadastro de itens, etapa 19: não mexidos); CelulaDoLocal e ModalContagem (a contagem também se abre de dentro do kit).
**Consultas, gravações e permissões:** as mesmas, sem nenhuma nova (ehVisaoDoEstoque, que a trava aponta, só confere o nome da visão no endereço). A visão escolhida fica no navegador (acn_estoque_visao) e no endereço (?visao=).

**O que não está nas tabelas abaixo e continua:** número de itens (chip Todos) e quantos precisam de reposição (chip, no lugar do selo; agora também filtra); explicação do controle opt-in (detalhe vazio e Tabela); grupos por categoria com quantos precisam de reposição; corte em 300 linhas (a busca, os chips e o Conferir mínimos seguem valendo para todos); peça em dois estados; reservado e disponível; leituras recusadas em vermelho com Tentar de novo; Enter grava e Esc desiste no endereço; Enter cria e renomeia categoria; clicar fora fecha as janelas perguntando quando algo foi digitado.

**Mudou de lugar:** a busca do item fora do controle virou a janela Colocar item sob controle; os últimos movimentos e a Solicitação de reposição foram para a visão Movimentos e reposição (na Tabela continuam embaixo).

## src/ReposicaoDeEstoqueTela.tsx e a aba em src/AlmoxarifadoTab.tsx

| função | condição | destino |
|---|---|---|
| Ver o estoque: Saldos ou Comparado (?ver=) | aba Estoque | AlmoxarifadoTab.tsx, barra acn-estq-topo |
| Nova Solicitação | sempre | AlmoxarifadoTab.tsx, bloco reposicao |
| Lista das solicitações, situação, vínculo, vazia e erro com Tentar de novo | sempre | AlmoxarifadoTab.tsx, bloco reposicao |
| Janela: item com busca (nada encontrado × não foi possível buscar), trocar o item, fabricação interna, quantidade, motivo, vínculo, Solicitar, Cancelar | janela aberta | ReposicaoDeEstoqueTela.tsx |

## src/Estoque.tsx (130)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input | Estoque.tsx:1216 | disabled={!pode} | Estoque.tsx:1221 (Cadastro de itens, etapa 19: não mexido) |
| campo | input "ex.: 10" | Estoque.tsx:1244 | ligado E disabled={!pode} | Estoque.tsx:1249 (Cadastro de itens, etapa 19: não mexido) |
| campo | input "ex.: 50" | Estoque.tsx:1250 | ligado E disabled={!pode} | Estoque.tsx:1255 (Cadastro de itens, etapa 19: não mexido) |
| campo | input | Estoque.tsx:1268 | ligado E disabled={!pode} | Estoque.tsx:1273 (Cadastro de itens, etapa 19: não mexido) |
| campo | input "ex.: 20" | Estoque.tsx:1290 | ligado E dois E disabled={!pode} | Estoque.tsx:1295 (Cadastro de itens, etapa 19: não mexido) |
| campo | input "ex.: 100" | Estoque.tsx:1296 | ligado E dois E disabled={!pode} | Estoque.tsx:1301 (Cadastro de itens, etapa 19: não mexido) |
| campo | input "ex.: pintura eletrostática preta" | Estoque.tsx:1304 | ligado E dois E disabled={!pode} | Estoque.tsx:1309 (Cadastro de itens, etapa 19: não mexido) |
| campo | input "ex.: corte a laser e dobra, chapa 3mm" | Estoque.tsx:1310 | ligado E dois E disabled={!pode} | Estoque.tsx:1315 (Cadastro de itens, etapa 19: não mexido) |
| mensagem | `Não foi possível carregar a lista de itens: ${e instanceof Error ? e.message : String(e)}.` | Estoque.tsx:1342 | sempre | Estoque.tsx:1347 (Cadastro de itens, etapa 19: não mexido) |
| mensagem | 'Escolha o material.' | Estoque.tsx:1372 | se !materialId | Estoque.tsx:1377 (Cadastro de itens, etapa 19: não mexido) |
| mensagem | 'Informe a quantidade por unidade do chicote.' | Estoque.tsx:1373 | se !(num(qtdNova) > 0) | Estoque.tsx:1378 (Cadastro de itens, etapa 19: não mexido) |
| mensagem | 'Não foi possível adicionar: ' + r.erro | Estoque.tsx:1377 | se r?.erro | Estoque.tsx:1382 (Cadastro de itens, etapa 19: não mexido) |
| pergunta | `Remover "${m.material?.nome \|\| 'este material'}" da estrutura deste chicote?` | Estoque.tsx:1383 | sempre | Estoque.tsx:1388 (Cadastro de itens, etapa 19: não mexido) |
| mensagem | 'Não foi possível remover: ' + r.erro | Estoque.tsx:1385 | se r?.erro | Estoque.tsx:1390 (Cadastro de itens, etapa 19: não mexido) |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | Estoque.tsx:1407 | erroLeitura && !carregando | Estoque.tsx:1412 (Cadastro de itens, etapa 19: não mexido) |
| botão ou clique | Botao: ✕ [onClick={() => remover(m)}] | Estoque.tsx:1428 | NÃO (carregando) E NÃO (materiais.length === 0) E pode | Estoque.tsx:1433 (Cadastro de itens, etapa 19: não mexido) |
| campo | SelectBusca "— escolha o material —" | Estoque.tsx:1441 | pode | Estoque.tsx:1446 (Cadastro de itens, etapa 19: não mexido) |
| campo | input {qtdNova} | Estoque.tsx:1446 | pode | Estoque.tsx:1451 (Cadastro de itens, etapa 19: não mexido) |
| botão ou clique | Botao: ... + Adicionar [onClick={adicionar}] | Estoque.tsx:1448 | pode E disabled={salvando} | Estoque.tsx:1453 (Cadastro de itens, etapa 19: não mexido) |
| mensagem | falta | Estoque.tsx:1552 | se falta | Estoque.tsx:1557 |
| mensagem | 'Nem tudo foi registrado.\n\n' + (registradas.length ? `Já registrado (saiu da lista, não registre de novo):\… | Estoque.tsx:1593 | se falhas.length | Estoque.tsx:1598 |
| mensagem | 'Retirada registrada.\n\n' + avisos.join('\n\n') | Estoque.tsx:1604 | se avisos.length | Estoque.tsx:1609 |
| janela | "modal-overlay acn-est-sobre" | Estoque.tsx:1609 | sempre | Estoque.tsx:1614 |
| campo | SelectBusca {listaLida ? '— procure a pessoa —' : 'Lendo a lista do RH…'} | Estoque.tsx:1619 | !semLista | Estoque.tsx:1626 |
| campo | input "Nome de quem levou o material" | Estoque.tsx:1626 | (semLista \|\| pessoa === OUTRA_PESSOA) | Estoque.tsx:1632 |
| botão ou clique | Botao: [onClick={() => setDestino(o.v as typeof destino)}] | Estoque.tsx:1633 | sempre | Estoque.tsx:1639 |
| campo | SelectBusca "— procure a OP —" | Estoque.tsx:1641 | destino === 'op' | Estoque.tsx:1642 |
| campo | SelectBusca "— procure o centro de custo —" | Estoque.tsx:1648 | destino === 'centro' | Estoque.tsx:1649 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarDestino(destino)}] | Estoque.tsx:1662 | erroDestino | Estoque.tsx:1660 |
| botão ou clique | Botao: Tentar de novo [onClick={carregarItens}] | Estoque.tsx:1669 | erroItens | Estoque.tsx:1666 |
| campo | SelectBusca "— escolha o item —" | Estoque.tsx:1684 | sempre | Estoque.tsx:1680 |
| campo | input "Qtd" | Estoque.tsx:1701 | sempre | Estoque.tsx:1692 |
| botão ou clique | Botao: ✕ [onClick={async () => { if (!await confirmarRemocao('esta linha da r…] | Estoque.tsx:1704 | sempre | Estoque.tsx:1695 |
| pergunta | 'esta linha da retirada' | Estoque.tsx:1704 | sempre | Estoque.tsx:1695 |
| botão ou clique | Botao: ＋ Mais um item [onClick={() => setLinhas(ls => [...ls, linhaRetiradaVazia()])}] | Estoque.tsx:1709 | sempre | Estoque.tsx:1699 |
| campo | input "Ex.: para a manutenção da prensa" | Estoque.tsx:1715 | sempre | Estoque.tsx:1704 |
| botão ou clique | Botao: Registrando... `Conferir e registrar (${preenchidas.length} ${preenchidas.length === 1 ? 'item' : 'ite… | Estoque.tsx:1719 | disabled={salvando} | Estoque.tsx:1618 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | Estoque.tsx:1723 | disabled={salvando} | Estoque.tsx:1620 |
| janela | "modal-overlay acn-est-mr-sobre2" | Estoque.tsx:1730 | conferindo | Estoque.tsx:1713 |
| coluna | (sem texto) | Estoque.tsx:1744 | conferindo | Estoque.tsx:1725 |
| botão ou clique | Botao: Registrando... Confirmar baixa [onClick={gravar}] | Estoque.tsx:1791 | conferindo E disabled={salvando} | Estoque.tsx:1715 |
| botão ou clique | Botao: Voltar e ajustar [onClick={() => setConferindo(false)}] | Estoque.tsx:1795 | conferindo E disabled={salvando} | Estoque.tsx:1716 |
| mensagem | 'Quantidade inválida. Digite só números, por exemplo 12 ou 12,5 (mil é 1.000).' | Estoque.tsx:1855 | se lidaQtd.invalido | Estoque.tsx:1816 |
| mensagem | 'Informe quanto chegou de verdade.' | Estoque.tsx:1857 | se n <= 0 | Estoque.tsx:1818 |
| mensagem | 'Não foi possível creditar: ' + r.erro | Estoque.tsx:1861 | se r?.erro | Estoque.tsx:1822 |
| mensagem | 'Este item não está mais sob controle de estoque. Nada foi movimentado.' | Estoque.tsx:1862 | se r?.ignorado | Estoque.tsx:1823 |
| mensagem | msg | Estoque.tsx:1875 | sempre | Estoque.tsx:1836 |
| aviso ou selo | Não foi possível ler a fila de fabricação ( ). A lista abaixo pode estar desatualizada. Pode haver peça pront… | Estoque.tsx:1886 | erroFila | Estoque.tsx:1847 |
| botão ou clique | Botao: Tentar de novo [onClick={recarregar}] | Estoque.tsx:1886 | erroFila | Estoque.tsx:1847 |
| botão ou clique | Botao: Conferir e dar entrada [onClick={() => abrir(d)}] | Estoque.tsx:1905 | sempre | Estoque.tsx:1866 |
| janela ou peça | JanelaVn: Quanto chegou de verdade O setor informou un . Se chegou menos, corrija aqui — vale o que está na p… | Estoque.tsx:1910 | conferindo | Estoque.tsx:1871 |
| botão ou clique | Botao: Gravando... Dar entrada [onClick={confirmar_}] | Estoque.tsx:1912 | conferindo E disabled={salvando} | Estoque.tsx:1873 |
| botão ou clique | Botao: Cancelar [onClick={() => setConferindo(null)}] | Estoque.tsx:1913 | conferindo E disabled={salvando} | Estoque.tsx:1874 |
| campo | input "est-pf-chegou" | Estoque.tsx:1918 | conferindo | Estoque.tsx:1879 |
| aviso ou selo | Não foi possível ler a estrutura do chicote ( ). A entrada só é feita com a estrutura lida, para não creditar… | Estoque.tsx:1924 | conferindo E erroEstrutura | Estoque.tsx:1885 |
| aviso ou selo | Esta entrada também vai descontar da estrutura do chicote: UN de | Estoque.tsx:1929 | conferindo E consumoPrevisto.length > 0 | Estoque.tsx:1890 |
| mensagem | 'Já existe uma categoria com esse nome.' | Estoque.tsx:1953 | se nomeJaExiste(nome) | Estoque.tsx:1914 |
| mensagem | 'Não foi possível criar a categoria: ' + error.message | Estoque.tsx:1958 | se error | Estoque.tsx:1919 |
| mensagem | 'Já existe uma categoria com esse nome.' | Estoque.tsx:1965 | se nomeJaExiste(nome, editando.id) | Estoque.tsx:1926 |
| mensagem | 'Não foi possível renomear: ' + error.message | Estoque.tsx:1969 | se error | Estoque.tsx:1930 |
| mensagem | 'Não foi possível mudar a ordem: ' + (r1.error \|\| r2.error)!.message | Estoque.tsx:1981 | se r1.error \|\| r2.error | Estoque.tsx:1942 |
| pergunta | `Apagar a categoria "${c.nome}"?\n\n${n ? `${n} item(ns) dela ficam sem categoria (nenhum item é apagado).` :… | Estoque.tsx:1986 | sempre | Estoque.tsx:1947 |
| mensagem | 'Não foi possível apagar a categoria: ' + error.message | Estoque.tsx:1990 | se error | Estoque.tsx:1951 |
| botão ou clique | div: 🗂️ Categorias do estoque Só para organizar a lista de itens sob controle (não é a categoria fiscal do c… | Estoque.tsx:1995 | sempre | Estoque.tsx:1956 |
| campo | input {editando!.nome} | Estoque.tsx:2005 | editando?.id === c.id | Estoque.tsx:1963 |
| botão ou clique | Botao: Salvar [onClick={renomear}] | Estoque.tsx:2007 | editando?.id === c.id E disabled={ocupado} | Estoque.tsx:1965 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(null)}] | Estoque.tsx:2008 | editando?.id === c.id | Estoque.tsx:1966 |
| botão ou clique | Botao: ▲ [onClick={() => mover(idx, -1)}] | Estoque.tsx:2011 | NÃO (editando?.id === c.id) E disabled={ocupado \|\| idx === 0} | Estoque.tsx:1969 |
| botão ou clique | Botao: ▼ [onClick={() => mover(idx, 1)}] | Estoque.tsx:2012 | NÃO (editando?.id === c.id) E disabled={ocupado \|\| idx === categorias.length - 1} | Estoque.tsx:1970 |
| botão ou clique | Botao: ✎ [onClick={() => setEditando({ id: c.id, nome: c.nome })}] | Estoque.tsx:2013 | NÃO (editando?.id === c.id) | Estoque.tsx:1971 |
| botão ou clique | Botao: ✕ [onClick={() => apagar(c)}] | Estoque.tsx:2014 | NÃO (editando?.id === c.id) E disabled={ocupado} | Estoque.tsx:1972 |
| campo | input "Nova categoria (ex.: Parafusos)" | Estoque.tsx:2019 | sempre | Estoque.tsx:1977 |
| botão ou clique | Botao: Criar [onClick={criar}] | Estoque.tsx:2021 | disabled={ocupado \|\| !novo.trim()} | Estoque.tsx:1979 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | Estoque.tsx:2024 | sempre | Estoque.tsx:1958 |
| mensagem | 'Informe a quantidade contada.' | Estoque.tsx:2050 | se valor === '' \|\| !Number.isFinite(Number(valor)) \|\| Number(valor) < 0 | Estoque.tsx:2006 |
| mensagem | 'Não foi possível conferir o saldo agora, então a contagem não foi gravada. Tente de novo.' | Estoque.tsx:2054 | se erroSaldo \|\| !atual | Estoque.tsx:2010 |
| pergunta | 'O sistema tinha ' + fmtQtd(atual.estoque_atual) + ' ' + (atual.unidade \|\| 'UN') + ' e você contou ' + fmtQ… | Estoque.tsx:2056 | diferenca !== 0 | Estoque.tsx:2012 |
| mensagem | 'Não foi possível gravar a contagem: ' + r.erro | Estoque.tsx:2064 | se r?.erro | Estoque.tsx:2020 |
| mensagem | 'Este item não está sob controle de estoque.' | Estoque.tsx:2065 | se r?.ignorado | Estoque.tsx:2021 |
| mensagem | aviso | Estoque.tsx:2076 | se aviso | Estoque.tsx:2032 |
| janela | "modal-overlay acn-est-sobre" | Estoque.tsx:2081 | sempre | Estoque.tsx:2037 |
| campo | input {valor} | Estoque.tsx:2090 | sempre | Estoque.tsx:2050 |
| campo | input "Ex.: sobrou caixa fechada no fundo" | Estoque.tsx:2096 | sempre | Estoque.tsx:2056 |
| botão ou clique | Botao: Gravando... Gravar contagem [onClick={gravar}] | Estoque.tsx:2099 | disabled={salvando} | Estoque.tsx:2039 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | Estoque.tsx:2103 | disabled={salvando} | Estoque.tsx:2040 |
| pergunta | `Colocar "${item.nome}" sob controle de estoque?\n\nEle começa com saldo zero — conte a prateleira logo em se… | Estoque.tsx:2184 | sempre | Estoque.tsx:2143 |
| mensagem | 'Não foi possível colocar o item sob controle: ' + error.message | Estoque.tsx:2187 | se error | Estoque.tsx:2146 |
| pergunta | 'Conferir todos os itens sob controle e abrir a reposição do que estiver abaixo do mínimo?\n\n' + 'Item que j… | Estoque.tsx:2200 | sempre | Estoque.tsx:2159 |
| mensagem | textoDaVarredura(r) | Estoque.tsx:2206 | sempre | Estoque.tsx:2165 |
| mensagem | 'Mínimo e ideal não podem ser negativos.' | Estoque.tsx:2219 | se (min != null && min < 0) \|\| (ideal != null && ideal < 0) | Estoque.tsx:2178 |
| mensagem | 'O ideal precisa ser maior que o mínimo, senão a compra automática pediria zero.' | Estoque.tsx:2221 | se min != null && ideal != null && ideal <= min | Estoque.tsx:2180 |
| mensagem | 'Não foi possível salvar: ' + error.message | Estoque.tsx:2226 | se error | Estoque.tsx:2185 |
| pergunta | `Tirar "${item.nome}" do controle de estoque?\n\n` + `Ele volta a circular como qualquer outro item: não dá m… | Estoque.tsx:2235 | sempre | Estoque.tsx:2159 |
| mensagem | 'Não foi possível desabilitar: ' + error.message | Estoque.tsx:2243 | se error | Estoque.tsx:2202 |
| mensagem | 'Não foi possível trocar a categoria: ' + error.message | Estoque.tsx:2251 | se error | Estoque.tsx:2210 |
| botão ou clique | Botao: Conferindo… 🔎 Conferir mínimos [onClick={e => { e.stopPropagation(); rodarVarredura(); }}] | Estoque.tsx:2278 | pode && itens.length > 0 E disabled={varrendo} | Estoque.tsx:2354 |
| botão ou clique | Botao: 🗂️ Categorias [onClick={e => { e.stopPropagation(); setGerindoCats(true); }}] | Estoque.tsx:2285 | pode | Estoque.tsx:2360 |
| botão ou clique | Botao: 📌 Reservas [onClick={e => { e.stopPropagation(); setVendoReservas(true); }}] | Estoque.tsx:2290 | sempre | Estoque.tsx:2356 |
| botão ou clique | Botao: 📊 Retiradas por setor [onClick={e => { e.stopPropagation(); setVendoRetiradas(true); }}] | Estoque.tsx:2294 | sempre | Estoque.tsx:2357 |
| botão ou clique | Botao: 🖨️ Lista de contagem [onClick={e => { e.stopPropagation(); setListandoContagem(true); }}] | Estoque.tsx:2299 | pode | Estoque.tsx:2358 |
| botão ou clique | Botao: 📥 Carregar planilha [onClick={e => { e.stopPropagation(); setCarregandoPlanilha(true); }}] | Estoque.tsx:2305 | pode | Estoque.tsx:2359 |
| botão ou clique | Botao: 📤 Registrar retirada [onClick={e => { e.stopPropagation(); setRetirando(true); }}] | Estoque.tsx:2311 | pode && itens.length > 0 | Estoque.tsx:2353 |
| campo | input "Procure pelo nome ou código do item (3 letras ou mais)" | Estoque.tsx:2329 | pode | Estoque.tsx:2460 |
| botão ou clique | Botao: Controlar [onClick={() => ligarControle(a)}] | Estoque.tsx:2336 | pode | Estoque.tsx:2465 |
| botão ou clique | Botao: Tentar de novo [onClick={recarregar}] | Estoque.tsx:2350 | (erroLeitura.itens \|\| erroLeitura.reservas \|\| erroLeitura.extrato) | Estoque.tsx:1847 |
| botão ou clique | Botao: Tentar de novo [onClick={recarregar}] | Estoque.tsx:2356 | erroCategorias | Estoque.tsx:2373 |
| campo | select "Filtrar por categoria" | Estoque.tsx:2362 | categorias.length > 0 && itens.length > 0 | Estoque.tsx:2340 |
| botão ou clique | Botao: ✕ limpar [onClick={() => setFiltroCat('')}] | Estoque.tsx:2367 | categorias.length > 0 && itens.length > 0 E filtroCat | Estoque.tsx:2341 e o botão Limpar a categoria |
| campo | input "Filtrar por nome, código ou endereço..." | Estoque.tsx:2371 | itens.length > 6 | Estoque.tsx:2338 (agora sempre à vista) |
| aviso ou selo | Mostrando de itens. Para achar um item, use o filtro por nome, código ou endereço , ou a categoria . | Estoque.tsx:2375 | lista.length > linhasNaTela | Estoque.tsx:2296 |
| botão ou clique | Botao: Mostrar mais [onClick={() => setLinhasNaTela(n => n + LINHAS_POR_VEZ)}] | Estoque.tsx:2375 | lista.length > linhasNaTela | Estoque.tsx:2296 |
| coluna | (sem texto) | Estoque.tsx:2395 | NÃO (carregando) E NÃO (!itens.length) | Estoque.tsx:2401 |
| campo | select {'Categoria de ' + i.nome} | Estoque.tsx:2439 | NÃO (carregando) E NÃO (!itens.length) E pode && categorias.length > 0 | Estoque.tsx:2244 (a mesma peça na Tabela e no detalhe; espera a releitura) |
| botão ou clique | Botao: Contar [onClick={() => setContando(i)}] | Estoque.tsx:2464 | NÃO (carregando) E NÃO (!itens.length) E pode | Estoque.tsx:2230 (a mesma peça na Tabela e no detalhe; espera a releitura) |
| menu | menu ⋯ | Estoque.tsx:2467 | NÃO (carregando) E NÃO (!itens.length) E pode | Estoque.tsx:2232 (a mesma peça na Tabela e no detalhe; espera a releitura) |
| item de menu | 'Definir mínimo e ideal' | Estoque.tsx:2468 | NÃO (carregando) E NÃO (!itens.length) E pode | Estoque.tsx:2281 (a mesma peça na Tabela e no detalhe; espera a releitura) |
| item de menu | 'Tirar do controle de estoque' | Estoque.tsx:2469 | NÃO (carregando) E NÃO (!itens.length) E pode | Estoque.tsx:2234 (a mesma peça na Tabela e no detalhe; espera a releitura) |
| botão ou clique | Botao: ▾ ▸ Últimos movimentos ( ) [onClick={() => setVerExtrato(v => !v)}] | Estoque.tsx:2487 | movimentos.length > 0 | Estoque.tsx:2303 (visão Movimentos e reposição, e embaixo da Tabela; já vem aberto) |
| janela ou peça | ModalRetiradasPorSetor: [onClose={() => setVendoRetiradas(false)}] | Estoque.tsx:2527 | vendoRetiradas | Estoque.tsx:2437 |
| janela ou peça | ModalReservas: [onClose={() => setVendoReservas(false)}] | Estoque.tsx:2529 | vendoReservas | Estoque.tsx:2439 |
| janela ou peça | ModalListaDeContagem: [onClose={() => setListandoContagem(false)}] | Estoque.tsx:2532 | listandoContagem | Estoque.tsx:2442 |
| janela ou peça | ModalCargaDeSaldo: [onClose={() => setCarregandoPlanilha(false)}] | Estoque.tsx:2535 | carregandoPlanilha | Estoque.tsx:2445 |
| janela ou peça | ModalRetirada: [onClose={() => setRetirando(false)}] | Estoque.tsx:2538 | retirando | Estoque.tsx:2448 |
| janela ou peça | ModalCategoriasEstoque: [onClose={() => setGerindoCats(false)}] | Estoque.tsx:2542 | gerindoCats | Estoque.tsx:2452 |
| janela | "modal-overlay acn-est-sobre" | Estoque.tsx:2547 | definindo | Estoque.tsx:2474 |
| campo | input "ex.: 10" | Estoque.tsx:2557 | definindo | Estoque.tsx:2487 |
| campo | input "ex.: 50" | Estoque.tsx:2563 | definindo | Estoque.tsx:2493 |
| botão ou clique | Botao: Salvar [onClick={gravarLimites}] | Estoque.tsx:2576 | definindo | Estoque.tsx:2476 |
| botão ou clique | Botao: Cancelar [onClick={() => setDefinindo(null)}] | Estoque.tsx:2577 | definindo | Estoque.tsx:2477 |
| janela ou peça | ModalContagem: [onClose={() => setContando(null)}] | Estoque.tsx:2584 | contando | Estoque.tsx:2510 |

## src/CargaDeSaldoTela.tsx (26)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | CargaDeSaldoTela.tsx:57 | sempre | CargaDeSaldoTela.tsx:58 |
| impressão ou planilha | baixarPlanilha | CargaDeSaldoTela.tsx:63 | sempre | CargaDeSaldoTela.tsx:64 |
| pergunta | `Gravar o saldo contado de ${r.prontas === 1 ? '1 item' : r.prontas + ' itens'}?\n\n` + 'A quantidade contada… | CargaDeSaldoTela.tsx:81 | sempre | CargaDeSaldoTela.tsx:82 |
| janela | "modal-overlay acn-est-sobre" | CargaDeSaldoTela.tsx:95 | sempre | CargaDeSaldoTela.tsx:96 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | CargaDeSaldoTela.tsx:99 | !ocupado | CargaDeSaldoTela.tsx:96 |
| aviso ou selo | <Faixa tom="erro"> | CargaDeSaldoTela.tsx:102 | erro | CargaDeSaldoTela.tsx:107 |
| botão ou clique | Botao: Baixar o modelo ` (${controlados.length} já controlados)` [onClick={baixarModelo}] | CargaDeSaldoTela.tsx:111 | !conferencia | CargaDeSaldoTela.tsx:116 |
| campo | input "carga-arquivo" | CargaDeSaldoTela.tsx:114 | !conferencia E disabled={ocupado} | CargaDeSaldoTela.tsx:119 |
| campo | textarea "carga-texto" | CargaDeSaldoTela.tsx:117 | !conferencia | CargaDeSaldoTela.tsx:122 |
| botão ou clique | Botao: Lendo… Conferir o que colei [onClick={() => executar(async () => celulasDoTexto(texto))}] | CargaDeSaldoTela.tsx:119 | !conferencia E disabled={ocupado \|\| !texto.trim()} | CargaDeSaldoTela.tsx:124 |
| aviso ou selo | <Faixa tom={resultado.falhou ? 'erro' : 'ok'}> | CargaDeSaldoTela.tsx:128 | conferencia && resumo E resultado | CargaDeSaldoTela.tsx:133 |
| aviso ou selo | Estas linhas não serão gravadas. Corrija a planilha e envie de novo. | CargaDeSaldoTela.tsx:140 | conferencia && resumo E conferencia.problemas.length > 0 | CargaDeSaldoTela.tsx:145 |
| coluna | Linha | CargaDeSaldoTela.tsx:143 | conferencia && resumo E conferencia.problemas.length > 0 | CargaDeSaldoTela.tsx:148 |
| coluna | Código | CargaDeSaldoTela.tsx:143 | conferencia && resumo E conferencia.problemas.length > 0 | CargaDeSaldoTela.tsx:148 |
| coluna | Item | CargaDeSaldoTela.tsx:143 | conferencia && resumo E conferencia.problemas.length > 0 | CargaDeSaldoTela.tsx:148 |
| coluna | Problema | CargaDeSaldoTela.tsx:143 | conferencia && resumo E conferencia.problemas.length > 0 | CargaDeSaldoTela.tsx:148 |
| coluna | Item | CargaDeSaldoTela.tsx:157 | conferencia && resumo E conferencia.prontas.length > 0 | CargaDeSaldoTela.tsx:162 |
| coluna | Saldo hoje | CargaDeSaldoTela.tsx:157 | conferencia && resumo E conferencia.prontas.length > 0 | CargaDeSaldoTela.tsx:162 |
| coluna | Contado | CargaDeSaldoTela.tsx:157 | conferencia && resumo E conferencia.prontas.length > 0 | CargaDeSaldoTela.tsx:162 |
| coluna | Diferença | CargaDeSaldoTela.tsx:157 | conferencia && resumo E conferencia.prontas.length > 0 | CargaDeSaldoTela.tsx:162 |
| coluna | Local | CargaDeSaldoTela.tsx:157 | conferencia && resumo E conferencia.prontas.length > 0 | CargaDeSaldoTela.tsx:162 |
| coluna | Observação | CargaDeSaldoTela.tsx:157 | conferencia && resumo E conferencia.prontas.length > 0 | CargaDeSaldoTela.tsx:162 |
| botão ou clique | Botao: Baixar o relatório Baixar a conferência [onClick={baixarConferencia}] | CargaDeSaldoTela.tsx:180 | conferencia E disabled={ocupado} | CargaDeSaldoTela.tsx:102 |
| botão ou clique | Botao: Trocar a planilha [onClick={() => { setConferencia(null); setErro(''); }}] | CargaDeSaldoTela.tsx:181 | conferencia && !resultado E disabled={ocupado} | CargaDeSaldoTela.tsx:103 |
| botão ou clique | Botao: Gravando… `Gravar ${conferencia.prontas.length === 1 ? '1 item' : conferencia.prontas.length + ' itens… | CargaDeSaldoTela.tsx:183 | conferencia && !resultado E disabled={ocupado \|\| !conferencia.prontas.length} | CargaDeSaldoTela.tsx:98 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CargaDeSaldoTela.tsx:187 | (!conferencia \|\| resultado) E disabled={ocupado} | CargaDeSaldoTela.tsx:104 |

## src/ListaDeContagemTela.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | imprimirListaDeContagem | ListaDeContagemTela.tsx:40 | sempre | ListaDeContagemTela.tsx:41 |
| impressão ou planilha | baixarPlanilha | ListaDeContagemTela.tsx:42 | sempre | ListaDeContagemTela.tsx:43 |
| janela | "modal-overlay acn-est-sobre" | ListaDeContagemTela.tsx:45 | sempre | ListaDeContagemTela.tsx:46 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | ListaDeContagemTela.tsx:49 | sempre | ListaDeContagemTela.tsx:46 |
| aviso ou selo | <Faixa tom="erro"> | ListaDeContagemTela.tsx:52 | erro | ListaDeContagemTela.tsx:52 |
| aba ou filtro | Chips {[ { id: 'controle', rotulo: 'Sob controle de estoque', contagem: controlados.length }, { id: 'codigos'… | ListaDeContagemTela.tsx:57 | sempre | ListaDeContagemTela.tsx:57 |
| campo | select {grupo} | ListaDeContagemTela.tsx:65 | origem === 'controle' | ListaDeContagemTela.tsx:65 |
| campo | input "Ex.: A (vazio = todos)" | ListaDeContagemTela.tsx:72 | origem === 'controle' | ListaDeContagemTela.tsx:72 |
| campo | textarea "contagem-codigos" | ListaDeContagemTela.tsx:80 | origem === 'codigos' | ListaDeContagemTela.tsx:80 |
| botão ou clique | Botao: Lendo… Buscar os códigos [onClick={buscar}] | ListaDeContagemTela.tsx:83 | origem === 'codigos' E disabled={ocupado \|\| !texto.trim()} | ListaDeContagemTela.tsx:83 |
| aviso ou selo | 1 código ficou de fora `${colados.faltam.length} códigos ficaram de fora` (não existe, está desativado ou não… | ListaDeContagemTela.tsx:86 | origem === 'codigos' E colados && colados.faltam.length > 0 | ListaDeContagemTela.tsx:86 |
| botão ou clique | Botao: Baixar planilha [onClick={baixar}] | ListaDeContagemTela.tsx:99 | disabled={!itens.length} | ListaDeContagemTela.tsx:48 |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | ListaDeContagemTela.tsx:100 | disabled={!itens.length} | ListaDeContagemTela.tsx:47 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ListaDeContagemTela.tsx:101 | sempre | ListaDeContagemTela.tsx:49 |

## src/ReservasAbertasTela.tsx (13)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Soltar a reserva de ${numero(l.aberta)} ${l.unidade} de ${l.codigo} (OP ${l.opl}).\n\nO saldo do estoque não… | ReservasAbertasTela.tsx:47 | sempre | ReservasAbertasTela.tsx:49 |
| janela | "modal-overlay acn-est-sobre" | ReservasAbertasTela.tsx:64 | sempre | ReservasAbertasTela.tsx:66 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | ReservasAbertasTela.tsx:68 | sempre | ReservasAbertasTela.tsx:66 |
| aviso ou selo | <Faixa tom="erro"> | ReservasAbertasTela.tsx:71 | erro | ReservasAbertasTela.tsx:70 |
| coluna | Item | ReservasAbertasTela.tsx:85 | linhas !== null E linhas.length > 0 | ReservasAbertasTela.tsx:84 |
| coluna | Reservado | ReservasAbertasTela.tsx:85 | linhas !== null E linhas.length > 0 | ReservasAbertasTela.tsx:84 |
| coluna | OP | ReservasAbertasTela.tsx:85 | linhas !== null E linhas.length > 0 | ReservasAbertasTela.tsx:84 |
| coluna | Etapa da OP | ReservasAbertasTela.tsx:85 | linhas !== null E linhas.length > 0 | ReservasAbertasTela.tsx:84 |
| coluna | Situação | ReservasAbertasTela.tsx:85 | linhas !== null E linhas.length > 0 | ReservasAbertasTela.tsx:84 |
| coluna | (sem texto) | ReservasAbertasTela.tsx:85 | linhas !== null E linhas.length > 0 | ReservasAbertasTela.tsx:84 |
| aviso ou selo | Presa: | ReservasAbertasTela.tsx:93 | linhas !== null E linhas.length > 0 E l.presa | ReservasAbertasTela.tsx:92 |
| botão ou clique | Botao: Soltar [onClick={() => soltar(l)}] | ReservasAbertasTela.tsx:94 | linhas !== null E linhas.length > 0 E l.presa && pode E disabled={ocupado} | ReservasAbertasTela.tsx:93 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ReservasAbertasTela.tsx:105 | sempre | ReservasAbertasTela.tsx:67 |

## src/RetiradasPorSetorTela.tsx (15)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | RetiradasPorSetorTela.tsx:77 | sempre | RetiradasPorSetorTela.tsx:80 |
| janela | "modal-overlay acn-est-sobre" | RetiradasPorSetorTela.tsx:87 | sempre | RetiradasPorSetorTela.tsx:90 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | RetiradasPorSetorTela.tsx:91 | sempre | RetiradasPorSetorTela.tsx:90 |
| aba ou filtro | Chips {OPCOES_DE_PERIODO} | RetiradasPorSetorTela.tsx:98 | sempre | RetiradasPorSetorTela.tsx:99 |
| campo | input {de} | RetiradasPorSetorTela.tsx:101 | opcao === 'datas' | RetiradasPorSetorTela.tsx:102 |
| campo | input {ate} | RetiradasPorSetorTela.tsx:102 | opcao === 'datas' | RetiradasPorSetorTela.tsx:103 |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</Botao>}> | RetiradasPorSetorTela.tsx:107 | erro | RetiradasPorSetorTela.tsx:108 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa((t) => t + 1)}] | RetiradasPorSetorTela.tsx:107 | erro | RetiradasPorSetorTela.tsx:108 |
| botão ou clique | Botao: Gerando… Baixar planilha [onClick={baixar}] | RetiradasPorSetorTela.tsx:123 | disabled={!atual \|\| !atual.movs.length \|\| baixando} | RetiradasPorSetorTela.tsx:91 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | RetiradasPorSetorTela.tsx:124 | sempre | RetiradasPorSetorTela.tsx:92 |
| botão ou clique | button: ▾ ▸ item itens · lançamento lançamentos · última em [onClick={aoAlternar}] | RetiradasPorSetorTela.tsx:134 | sempre | RetiradasPorSetorTela.tsx:130 |
| coluna | Item | RetiradasPorSetorTela.tsx:146 | aberto | RetiradasPorSetorTela.tsx:142 |
| coluna | Quantidade | RetiradasPorSetorTela.tsx:146 | aberto | RetiradasPorSetorTela.tsx:142 |
| coluna | Lançamentos | RetiradasPorSetorTela.tsx:146 | aberto | RetiradasPorSetorTela.tsx:142 |
| coluna | OP | RetiradasPorSetorTela.tsx:146 | aberto E d.tipo === 'op' | RetiradasPorSetorTela.tsx:142 |

## src/EstoqueComparadoTela.tsx (24)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | button: [onClick={() => abrirComoLink(montarEnderecoDoRegistroDaTela('compra…] | EstoqueComparadoTela.tsx:21 | sempre | EstoqueComparadoTela.tsx:27 |
| link e endereço | useFiltroNoEndereco({ tela, aba: 'estoque', chave: 'comparar', padrao: 'todos', validar: v => (FILTROS_DO_COM… | EstoqueComparadoTela.tsx:47 | sempre | EstoqueComparadoTela.tsx:54 |
| impressão ou planilha | baixarPlanilha | EstoqueComparadoTela.tsx:69 | sempre | EstoqueComparadoTela.tsx:76 |
| botão ou clique | Botao: Lendo… Atualizar [onClick={carregar}] | EstoqueComparadoTela.tsx:83 | disabled={carregando} | EstoqueComparadoTela.tsx:86 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | EstoqueComparadoTela.tsx:84 | disabled={semLeitura \|\| !filtradas.length} | EstoqueComparadoTela.tsx:87 |
| aviso ou selo | Não foi possível montar o estoque comparado ( ). O que está abaixo é da última leitura que funcionou. | EstoqueComparadoTela.tsx:87 | erro | EstoqueComparadoTela.tsx:90 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | EstoqueComparadoTela.tsx:87 | erro | EstoqueComparadoTela.tsx:90 |
| botão ou clique | button: — [onClick={() => setFiltro(filtro === f ? 'todos' : f)}] | EstoqueComparadoTela.tsx:91 | sempre | EstoqueComparadoTela.tsx:143 |
| campo | input "Código ou nome do item…" | EstoqueComparadoTela.tsx:99 | sempre | EstoqueComparadoTela.tsx:151 |
| aba ou filtro | Chips {FILTROS_DO_COMPARADO.map(f => ({ id: f, rotulo: ROTULO_DO_FILTRO[f], contagem: semLeitura \|\| f === '… | EstoqueComparadoTela.tsx:100 | sempre | EstoqueComparadoTela.tsx:89 |
| aviso ou selo | linha(s) de pedido em aberto não dizem qual é o item do cadastro e não entram na conta. · · × | EstoqueComparadoTela.tsx:103 | !!lido?.semLigacao.length | EstoqueComparadoTela.tsx:91 |
| botão ou clique | Botao: Esconder Ver quais [onClick={() => setVerSemLigacao(v => !v)}] | EstoqueComparadoTela.tsx:103 | !!lido?.semLigacao.length | EstoqueComparadoTela.tsx:91 |
| aviso ou selo | Mostrando as primeiras de . Use a busca. | EstoqueComparadoTela.tsx:107 | filtradas.length > LIMITE_NA_TELA | EstoqueComparadoTela.tsx:95 |
| coluna | Item | EstoqueComparadoTela.tsx:111 | sempre | EstoqueComparadoTela.tsx:160 |
| coluna | Saldo | EstoqueComparadoTela.tsx:111 | sempre | EstoqueComparadoTela.tsx:160 |
| coluna | Reservado | EstoqueComparadoTela.tsx:111 | sempre | EstoqueComparadoTela.tsx:160 |
| coluna | Disponível | EstoqueComparadoTela.tsx:111 | sempre | EstoqueComparadoTela.tsx:160 |
| coluna | A chegar | EstoqueComparadoTela.tsx:111 | sempre | EstoqueComparadoTela.tsx:160 |
| coluna | Não comprado | EstoqueComparadoTela.tsx:111 | sempre | EstoqueComparadoTela.tsx:160 |
| coluna | Mínimo / ideal | EstoqueComparadoTela.tsx:111 | sempre | EstoqueComparadoTela.tsx:160 |
| coluna | Situação | EstoqueComparadoTela.tsx:111 | sempre | EstoqueComparadoTela.tsx:160 |
| coluna | "Detalhes" | EstoqueComparadoTela.tsx:111 | sempre | EstoqueComparadoTela.tsx:160 |
| aviso ou selo | <Selo familia={SELO[l.situacao]} ponto={false}> | EstoqueComparadoTela.tsx:126 | sempre | EstoqueComparadoTela.tsx:175 |
| botão ou clique | Botao: Ver [onClick={() => setAberto(a => ({ ...a, [id]: !a[id] }))}] | EstoqueComparadoTela.tsx:127 | sempre | EstoqueComparadoTela.tsx:176 |

## src/LocalDeEstoqueTela.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Não foi possível gravar o endereço de "${item.nome}": ${r.erro}` | LocalDeEstoqueTela.tsx:36 | se r.erro | LocalDeEstoqueTela.tsx:36 |
| campo | input "ex.: A-03-02" | LocalDeEstoqueTela.tsx:45 | se editando E disabled={gravando} | LocalDeEstoqueTela.tsx:45 |
| botão ou clique | Botao: anotar [onClick={abrir}] | LocalDeEstoqueTela.tsx:52 | sempre | LocalDeEstoqueTela.tsx:52 |

