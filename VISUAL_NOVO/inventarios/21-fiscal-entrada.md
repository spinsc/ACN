# Inventário: etapa 21, Fiscal (terceira e última fatia: Notas de entrada)

**Só desta fatia:** `FiscalEntradaTela`, `FiscalCteTela`, `FreteCteTela`, `FiscalNfseTela`, `FiscalPdfTela`, `FiscalTipoTela`, `FiscalEntradaFornecedorTela`, `FiscalProdutoTela`, `FiscalEntradaSatTela` e `EmissorTela`.
**Compartilhados que ela mexe:** `ComprasConferenciaTela` (a visão Pedidos; as janelas e os quadros usados no Compras, na Logística e nas Contas a pagar são os mesmos), `FiscalPecasVn` (peças novas), `FiscalTab` e `ComprasTab` (só a aba).
**Telas em que aparecem:** `#/fiscal/entrada` e `#/compras/entrada` (Lista ou Tabela) e `#/financeiro/entrada`, que ainda não migrou e mostra só a Tabela, com as peças novas. São sete visões: Notas, Fretes, Serviços, Fornecedores, Produtos, Pedidos e Conferir com o SAT.

Feito sobre `origin/main` 26211209. Testes de antes: entrada 199, produtos 47 (e uma que já falhava, a tabela em 768 px), pedidos 57, emissor 57, seis itens 15.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| soltar arquivos, emissor, o que foi lido e Guardar em cima da lista | na Lista, o primeiro item (Receber documentos) e o meio da tela antes de escolher; na Tabela, em cima, como era |
| avisos do emissor dentro do painel | na Lista, no alto da tela, à vista com uma nota aberta; na Tabela, no painel |
| resultado de Guardar embaixo da área de soltar | na Lista, no alto da tela; na Tabela, igual |
| tabela com botão Abrir, Ligar, Notas | Lista com a ficha ao lado (as mesmas ações em botões), ou a mesma Tabela com a mesma janela |
| PDF na linha da lista | na Lista, dentro da ficha; na Tabela, na linha |
| cartões de números | no meio da tela, em Números e explicação e no alto da Tabela |
| Pedidos: ligar ou desligar fechava a janela | na Lista a ficha fica aberta e se atualiza; na janela, igual |
| Conferir com o SAT | continua página com tabela (a linha não tem ação) |

**Consultas e gravações:** nenhuma nova. A trava pode apontar `podeSairDoDetalhe` a mais: é a pergunta de "não salvo", não é permissão. O número da linha do destino é o de quando o inventário foi feito.

## src/FiscalEntradaTela.tsx (87)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | ok ? 'Chave copiada.' : 'Não foi possível copiar: selecione a chave e copie à mão.' | FiscalEntradaTela.tsx:87 | sempre | FiscalPecasVn.tsx:58 |
| janela ou peça | Janela: bloqueio(s) ao guardar alerta(s) ao guardar Emissão Fornecedor — ( ` · ${nota.emitente_uf}` ) Empresa… | FiscalEntradaTela.tsx:90 | sempre | FiscalEntradaTela.tsx:173 |
| botão ou clique | Botao: Baixar o XML [onClick={baixar}] | FiscalEntradaTela.tsx:91 | verValores && !nota.so_pdf | FiscalEntradaTela.tsx:102 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FiscalEntradaTela.tsx:91 | sempre | FiscalEntradaTela.tsx:102 |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[situacao]} ponto={false}> | FiscalEntradaTela.tsx:92 | sempre | FiscalEntradaTela.tsx:98 |
| aviso ou selo | bloqueio(s) ao guardar | FiscalEntradaTela.tsx:93 | nota.bloqueios > 0 | FiscalEntradaTela.tsx:99 |
| aviso ou selo | alerta(s) ao guardar | FiscalEntradaTela.tsx:94 | nota.alertas > 0 | FiscalEntradaTela.tsx:100 |
| aviso ou selo | <Faixa tom="erro"> | FiscalEntradaTela.tsx:95 | xml.erro | FiscalEntradaTela.tsx:104 |
| botão ou clique | Botao: "Copiar a chave" [onClick={copiar}] | FiscalEntradaTela.tsx:104 | sempre | FiscalPecasVn.tsx:60 |
| aviso ou selo | CT-e | FiscalEntradaTela.tsx:109 | fretes.length > 0 | FiscalEntradaTela.tsx:151 |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FiscalEntradaTela.tsx:114 | Array.isArray(nota.regras) && nota.regras.length > 0 | FiscalEntradaTela.tsx:156 |
| aviso ou selo | Não foi possível ler parte desta nota ( ; ). O que aparece abaixo está incompleto. | FiscalEntradaTela.tsx:119 | NÃO (!d) E erros.length > 0 | FiscalEntradaTela.tsx:117 |
| coluna | # | FiscalEntradaTela.tsx:123 | NÃO (!d) | FiscalEntradaTela.tsx:121 |
| coluna | Código do fornecedor | FiscalEntradaTela.tsx:123 | NÃO (!d) | FiscalEntradaTela.tsx:121 |
| coluna | Descrição | FiscalEntradaTela.tsx:123 | NÃO (!d) | FiscalEntradaTela.tsx:121 |
| coluna | Nosso item | FiscalEntradaTela.tsx:123 | NÃO (!d) | FiscalEntradaTela.tsx:121 |
| coluna | NCM | FiscalEntradaTela.tsx:123 | NÃO (!d) | FiscalEntradaTela.tsx:121 |
| coluna | Un. | FiscalEntradaTela.tsx:123 | NÃO (!d) | FiscalEntradaTela.tsx:121 |
| coluna | Qtd. | FiscalEntradaTela.tsx:123 | NÃO (!d) | FiscalEntradaTela.tsx:121 |
| coluna | Valor unit. | FiscalEntradaTela.tsx:123 | NÃO (!d) E verValores | FiscalEntradaTela.tsx:121 |
| coluna | Total | FiscalEntradaTela.tsx:123 | NÃO (!d) E verValores | FiscalEntradaTela.tsx:121 |
| coluna | Parcela | FiscalEntradaTela.tsx:144 | NÃO (!d) E verValores E d.parcelas.length | FiscalEntradaTela.tsx:142 |
| coluna | Vencimento | FiscalEntradaTela.tsx:144 | NÃO (!d) E verValores E d.parcelas.length | FiscalEntradaTela.tsx:142 |
| coluna | Valor | FiscalEntradaTela.tsx:144 | NÃO (!d) E verValores E d.parcelas.length | FiscalEntradaTela.tsx:142 |
| aviso ou selo | 110111 Cancelamento 110110 Carta de correção | FiscalEntradaTela.tsx:152 | NÃO (!d) E d.eventos.length > 0 | FiscalEntradaTela.tsx:161 |
| mensagem | `Falha ao tirar da espera do emissor as notas que acabaram de ser guardadas: ${m.erro}. Elas continuam na esp… | FiscalEntradaTela.tsx:411 | se r.ok && chavesDoEmissor.current.size && !recarregada?.erros.notas E se dessas.length | FiscalEntradaTela.tsx:432 |
| impressão ou planilha | baixarPlanilha | FiscalEntradaTela.tsx:500 | sempre | FiscalEntradaTela.tsx:521 |
| aviso ou selo | Não foi possível ler as empresas cadastradas ( ). Sem elas a tela não sabe se a nota é nossa: não é possível … | FiscalEntradaTela.tsx:513 | erroEmpresas | FiscalEntradaTela.tsx:541 |
| aba ou filtro | Chips {[ { id: 'notas', rotulo: 'Notas' }, { id: 'ctes', rotulo: 'Fretes (CT-e)', titulo: 'Conhecimentos de f… | FiscalEntradaTela.tsx:515 | sempre | FiscalEntradaTela.tsx:628 |
| arrastar | div: Solte os arquivos .xml e .pdf aqui (pode ser a pasta inteira) ou escolha no computador: notas, fretes CT… | FiscalEntradaTela.tsx:542 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar | FiscalEntradaTela.tsx:545 |
| campo | input "Escolher arquivos XML" | FiscalEntradaTela.tsx:546 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar | FiscalEntradaTela.tsx:549 |
| botão ou clique | Botao: Escolher arquivos [onClick={() => entrada.current?.click()}] | FiscalEntradaTela.tsx:549 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar E disabled={!!progresso \|\| !empresas.length} | FiscalEntradaTela.tsx:552 |
| botão ou clique | Botao: Limpar [onClick={limpar}] | FiscalEntradaTela.tsx:550 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar E (lidos.length > 0 \|\| pdfs.length > 0 \|\| progresso) | FiscalEntradaTela.tsx:553 |
| aviso ou selo | <Faixa tom={resultado.tom}> | FiscalEntradaTela.tsx:560 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E resultado | FiscalEntradaTela.tsx:542 |
| botão ou clique | Botao: `Guardando… ${guardando.feitas} de ${guardando.total}` Guardar [onClick={guardar}] | FiscalEntradaTela.tsx:577 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E disabled={!!guardando \|\| !!progresso \|\| !empresas.length \|\| (!resumoLote.aguardam && !lote.eventos.length && !fretesProntos && !lote.eventosDeF… | FiscalEntradaTela.tsx:578 |
| aviso ou selo | nota(s) de serviço ficaram de fora: quem as guarda é o Fiscal ou o Financeiro. | FiscalEntradaTela.tsx:581 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E !lancaServicos && temServicoNoLote | FiscalEntradaTela.tsx:582 |
| aviso ou selo | arquivo(s) repetido(s) neste lote (a mesma chave) foram contados uma vez só. | FiscalEntradaTela.tsx:582 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E lote.repetidasNoLote > 0 | FiscalEntradaTela.tsx:583 |
| aviso ou selo | arquivo(s) não foram lidos como nota, frete ou evento: `${o.arquivo} (${o.motivo \|\| 'inutilização: não vale… | FiscalEntradaTela.tsx:583 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E lote.outros.length > 0 | FiscalEntradaTela.tsx:584 |
| coluna | Nota | FiscalEntradaTela.tsx:590 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote | FiscalEntradaTela.tsx:591 |
| coluna | Emissão | FiscalEntradaTela.tsx:590 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote | FiscalEntradaTela.tsx:591 |
| coluna | Fornecedor | FiscalEntradaTela.tsx:590 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote | FiscalEntradaTela.tsx:591 |
| coluna | Empresa | FiscalEntradaTela.tsx:590 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote | FiscalEntradaTela.tsx:591 |
| coluna | Valor | FiscalEntradaTela.tsx:590 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote E verValores | FiscalEntradaTela.tsx:591 |
| coluna | Situação | FiscalEntradaTela.tsx:590 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote | FiscalEntradaTela.tsx:591 |
| coluna | Conferência | FiscalEntradaTela.tsx:590 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote | FiscalEntradaTela.tsx:591 |
| aviso ou selo | Barrada | FiscalEntradaTela.tsx:599 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote E l.barrada | FiscalEntradaTela.tsx:600 |
| aviso ou selo | Já guardada | FiscalEntradaTela.tsx:599 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote E NÃO (l.barrada) E l.jaGuardada | FiscalEntradaTela.tsx:600 |
| aviso ou selo | Pronta | FiscalEntradaTela.tsx:599 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote E NÃO (l.barrada) E NÃO (l.jaGuardada) | FiscalEntradaTela.tsx:600 |
| aviso ou selo | Nenhum achado | FiscalEntradaTela.tsx:601 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote E !l.achados.length | FiscalPecasVn.tsx:68 |
| aviso ou selo | bloqueia Bloqueia Alerta | FiscalEntradaTela.tsx:605 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E temNotaNoLote E NÃO (!l.achados.length) | FiscalPecasVn.tsx:73 |
| aviso ou selo | Mostrando as primeiras de notas lidas; o botão Guardar leva todas. | FiscalEntradaTela.tsx:618 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E podeLancar && (lidos.length > 0 \|\| pdfs.length > 0) E linhasLidas.length > LIMITE_NA_TELA | FiscalEntradaTela.tsx:608 |
| aviso ou selo | Não foi possível ler ; . A lista está incompleta e os números abaixo estão errados. Os números que dependem d… | FiscalEntradaTela.tsx:629 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E erros.length > 0 | FiscalEntradaTela.tsx:681 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalEntradaTela.tsx:629 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E erros.length > 0 | FiscalEntradaTela.tsx:681 |
| campo | input "Número, fornecedor, CNPJ, chave…" | FiscalEntradaTela.tsx:642 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:667 |
| campo | select "Empresa" | FiscalEntradaTela.tsx:643 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:668 |
| campo | select "Tipo da nota" | FiscalEntradaTela.tsx:644 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E disabled={tipoNaoLido} | FiscalEntradaTela.tsx:669 |
| campo | input "Emitidas a partir de" | FiscalEntradaTela.tsx:645 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:671 |
| campo | input "Emitidas até" | FiscalEntradaTela.tsx:646 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:672 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalEntradaTela.tsx:647 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E disabled={carregando} | FiscalEntradaTela.tsx:663 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalEntradaTela.tsx:648 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E disabled={carregando \|\| !filtradas.length} | FiscalEntradaTela.tsx:664 |
| botão ou clique | Botao: Confirmar sugestões ( ) [onClick={() => { setAvisoDoTipo(''); setJanelaDoTipo('sugestoes'); …] | FiscalEntradaTela.tsx:650 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E classifica && !tipoNaoLido E disabled={carregando \|\| !paraConfirmar.length} | FiscalEntradaTela.tsx:660 |
| botão ou clique | Botao: Trazer da planilha [onClick={() => { setAvisoDoTipo(''); setJanelaDoTipo('planilha'); }}] | FiscalEntradaTela.tsx:651 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E classifica && !tipoNaoLido E disabled={carregando \|\| !todas.length} | FiscalEntradaTela.tsx:661 |
| aviso ou selo | Não foi possível ler tudo sobre o tipo das notas ( ). A coluna Tipo não vale agora. As sugestões ou a ligação… | FiscalEntradaTela.tsx:654 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E tipos && Object.keys(tipos.erros).length > 0 | FiscalEntradaTela.tsx:682 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalEntradaTela.tsx:654 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E tipos && Object.keys(tipos.erros).length > 0 | FiscalEntradaTela.tsx:682 |
| aviso ou selo | <Faixa tom="ok"> | FiscalEntradaTela.tsx:655 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E avisoDoTipo | FiscalEntradaTela.tsx:683 |
| aba ou filtro | Chips {[ { id: 'todas', rotulo: 'Todas' }, { id: 'valida', rotulo: 'Válidas' }, { id: 'cancelada', rotulo: 'C… | FiscalEntradaTela.tsx:656 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:674 |
| aviso ou selo | Mostrando as primeiras de notas. Use a busca ou os filtros; a planilha leva todas. | FiscalEntradaTela.tsx:659 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E filtradas.length > LIMITE_NA_TELA | FiscalEntradaTela.tsx:685 |
| coluna | Nota | FiscalEntradaTela.tsx:662 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:712 |
| coluna | Emissão | FiscalEntradaTela.tsx:662 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:712 |
| coluna | Fornecedor | FiscalEntradaTela.tsx:662 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:712 |
| coluna | Empresa | FiscalEntradaTela.tsx:662 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:712 |
| coluna | Valor | FiscalEntradaTela.tsx:662 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E verValores | FiscalEntradaTela.tsx:712 |
| coluna | Tipo | FiscalEntradaTela.tsx:662 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:712 |
| coluna | Situação | FiscalEntradaTela.tsx:662 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:712 |
| coluna | Conferência | FiscalEntradaTela.tsx:662 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:712 |
| coluna | Ações | FiscalEntradaTela.tsx:662 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:712 |
| aviso ou selo | <SeloDoTipo nota={n} classificacao={tipos?.classificacoes.get(n.chave)} sugestao={sugestoes.get(n.chave) \|\|… | FiscalEntradaTela.tsx:674 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:723 |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[sit]} ponto={false}> | FiscalEntradaTela.tsx:675 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:724 |
| aviso ou selo | bloqueio(s) | FiscalEntradaTela.tsx:676 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E n.bloqueios > 0 | FiscalEntradaTela.tsx:725 |
| aviso ou selo | alerta(s) | FiscalEntradaTela.tsx:676 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E NÃO (n.bloqueios > 0) E n.alertas > 0 | FiscalEntradaTela.tsx:725 |
| aviso ou selo | Nenhum achado | FiscalEntradaTela.tsx:676 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E NÃO (n.bloqueios > 0) E NÃO (n.alertas > 0) | FiscalEntradaTela.tsx:725 |
| botão ou clique | Botao: Abrir [onClick={() => setAberta(n)}] | FiscalEntradaTela.tsx:677 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) | FiscalEntradaTela.tsx:726 |
| link | PDF | FiscalEntradaTela.tsx:677 | NÃO (visao === 'sat') E NÃO (visao === 'produtos') E NÃO (visao === 'pedidos') E NÃO (visao === 'fornecedores') E NÃO (visao === 'servicos') E NÃO (visao === 'ctes') E NÃO (vazio) E pdfsPorChave.get(n.chave)?.[0] | FiscalEntradaTela.tsx:726 |
| janela ou peça | RegistrarSoPdfModal: [onClose={() => setRegistrando(null)}] | FiscalEntradaTela.tsx:691 | registrando | FiscalEntradaTela.tsx:755 |
| janela ou peça | ConfirmarSugestoes: [onClose={() => setJanelaDoTipo('')}] | FiscalEntradaTela.tsx:692 | janelaDoTipo === 'sugestoes' && tipos | FiscalEntradaTela.tsx:756 |
| janela ou peça | ImportarPlanilhaDeTipos: [onClose={() => setJanelaDoTipo('')}] | FiscalEntradaTela.tsx:693 | janelaDoTipo === 'planilha' && tipos | FiscalEntradaTela.tsx:757 |
| janela ou peça | NotaDeEntradaModal: [onClose={() => setAberta(null)}] | FiscalEntradaTela.tsx:694 | aberta | FiscalEntradaTela.tsx:758 |

## src/FiscalCteTela.tsx (47)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| coluna | Frete | FiscalCteTela.tsx:37 | sempre | FiscalCteTela.tsx:37 |
| coluna | Emissão | FiscalCteTela.tsx:37 | sempre | FiscalCteTela.tsx:37 |
| coluna | Transportadora | FiscalCteTela.tsx:37 | sempre | FiscalCteTela.tsx:37 |
| coluna | Empresa | FiscalCteTela.tsx:37 | sempre | FiscalCteTela.tsx:37 |
| coluna | Valor | FiscalCteTela.tsx:37 | verValores | FiscalCteTela.tsx:37 |
| coluna | Situação | FiscalCteTela.tsx:37 | sempre | FiscalCteTela.tsx:37 |
| coluna | Conferência | FiscalCteTela.tsx:37 | sempre | FiscalCteTela.tsx:37 |
| aviso ou selo | Barrado | FiscalCteTela.tsx:46 | l.barrado | FiscalCteTela.tsx:46 |
| aviso ou selo | Já guardado | FiscalCteTela.tsx:46 | NÃO (l.barrado) E l.jaGuardado | FiscalCteTela.tsx:46 |
| aviso ou selo | Pronto | FiscalCteTela.tsx:46 | NÃO (l.barrado) E NÃO (l.jaGuardado) | FiscalCteTela.tsx:46 |
| aviso ou selo | Nenhum achado | FiscalCteTela.tsx:48 | !l.achados.length | FiscalPecasVn.tsx:68 |
| aviso ou selo | bloqueia Bloqueia Alerta | FiscalCteTela.tsx:52 | NÃO (!l.achados.length) | FiscalPecasVn.tsx:73 |
| aviso ou selo | Mostrando os primeiros de fretes lidos; o botão Guardar leva todos. | FiscalCteTela.tsx:64 | linhas.length > LIMITE_NA_TELA | FiscalCteTela.tsx:53 |
| mensagem | ok ? 'Chave copiada.' : 'Não foi possível copiar: selecione a chave e copie à mão.' | FiscalCteTela.tsx:77 | sempre | FiscalPecasVn.tsx:58 |
| janela ou peça | Janela: Pago por nós Pago pelo outro lado Emissão Transportadora — ( ` · ${cte.emitente_uf}` ) Quem paga — ` … | FiscalCteTela.tsx:81 | sempre | FiscalCteTela.tsx:122 |
| botão ou clique | Botao: Baixar o XML [onClick={baixar}] | FiscalCteTela.tsx:82 | verValores && !cte.so_pdf | FiscalCteTela.tsx:75 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FiscalCteTela.tsx:82 | sempre | FiscalCteTela.tsx:75 |
| aviso ou selo | <Selo familia={cancelado ? 'neutro' : cte.autorizada ? 'ok' : 'atencao'} ponto={false}> | FiscalCteTela.tsx:84 | sempre | FiscalCteTela.tsx:71 |
| aviso ou selo | Pago por nós Pago pelo outro lado | FiscalCteTela.tsx:85 | sempre | FiscalCteTela.tsx:72 |
| aviso ou selo | <Faixa tom="erro"> | FiscalCteTela.tsx:87 | erroXml | FiscalCteTela.tsx:77 |
| botão ou clique | Botao: "Copiar a chave" [onClick={copiar}] | FiscalCteTela.tsx:101 | sempre | FiscalPecasVn.tsx:60 |
| aviso ou selo | NF | FiscalCteTela.tsx:109 | sempre | FiscalCteTela.tsx:97 |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | FiscalCteTela.tsx:115 | Array.isArray(cte.regras) && cte.regras.length > 0 | FiscalCteTela.tsx:106 |
| aviso ou selo | 110111 Cancelamento 110110 Carta de correção | FiscalCteTela.tsx:120 | eventos.length > 0 | FiscalCteTela.tsx:111 |
| impressão ou planilha | baixarPlanilha | FiscalCteTela.tsx:159 | sempre | FiscalCteTela.tsx:161 |
| aviso ou selo | Não foi possível ler ; . A lista está incompleta e os números abaixo estão errados. Os números que dependem d… | FiscalCteTela.tsx:171 | erros.length > 0 | FiscalCteTela.tsx:198 |
| botão ou clique | Botao: Tentar de novo [onClick={onAtualizar}] | FiscalCteTela.tsx:171 | erros.length > 0 | FiscalCteTela.tsx:198 |
| campo | input "Transportadora, número, nº da nota…" | FiscalCteTela.tsx:183 | NÃO (vazio) | FiscalCteTela.tsx:192 |
| campo | select "Empresa do frete" | FiscalCteTela.tsx:184 | NÃO (vazio) | FiscalCteTela.tsx:193 |
| campo | select "Quem paga" | FiscalCteTela.tsx:185 | NÃO (vazio) | FiscalCteTela.tsx:194 |
| botão ou clique | Botao: Atualizar [onClick={onAtualizar}] | FiscalCteTela.tsx:186 | NÃO (vazio) E disabled={carregando} | FiscalCteTela.tsx:188 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalCteTela.tsx:187 | NÃO (vazio) E disabled={carregando \|\| !filtrados.length} | FiscalCteTela.tsx:189 |
| aviso ou selo | Mostrando os primeiros de fretes. Use a busca ou os filtros; a planilha leva todos. | FiscalCteTela.tsx:189 | NÃO (vazio) E filtrados.length > LIMITE_NA_TELA | FiscalCteTela.tsx:185 |
| coluna | Frete | FiscalCteTela.tsx:192 | NÃO (vazio) | FiscalCteTela.tsx:225 |
| coluna | Emissão | FiscalCteTela.tsx:192 | NÃO (vazio) | FiscalCteTela.tsx:225 |
| coluna | Transportadora | FiscalCteTela.tsx:192 | NÃO (vazio) | FiscalCteTela.tsx:225 |
| coluna | Trajeto | FiscalCteTela.tsx:192 | NÃO (vazio) | FiscalCteTela.tsx:225 |
| coluna | Empresa | FiscalCteTela.tsx:192 | NÃO (vazio) | FiscalCteTela.tsx:225 |
| coluna | Valor | FiscalCteTela.tsx:192 | NÃO (vazio) E verValores | FiscalCteTela.tsx:225 |
| coluna | Situação | FiscalCteTela.tsx:192 | NÃO (vazio) | FiscalCteTela.tsx:225 |
| coluna | Frete da Logística | FiscalCteTela.tsx:192 | NÃO (vazio) | FiscalCteTela.tsx:225 |
| coluna | Ações | FiscalCteTela.tsx:192 | NÃO (vazio) | FiscalCteTela.tsx:225 |
| aviso ou selo | Cancelado Só PDF Válido Sem protocolo | FiscalCteTela.tsx:202 | NÃO (vazio) | FiscalCteTela.tsx:235 |
| botão ou clique | Botao: Abrir [onClick={() => setAberto(c)}] | FiscalCteTela.tsx:204 | NÃO (vazio) | FiscalCteTela.tsx:237 |
| link | PDF | FiscalCteTela.tsx:204 | NÃO (vazio) E pdfsPorChave.get(c.chave)?.[0] | FiscalCteTela.tsx:237 |
| janela ou peça | JanelaDeLigarFrete: [onClose={() => setLigando(null)}] | FiscalCteTela.tsx:213 | ligando && leitura?.lido | FiscalCteTela.tsx:246 |
| janela ou peça | FreteModal: [onClose={() => setAberto(null)}] | FiscalCteTela.tsx:214 | aberto && !ligando | FiscalCteTela.tsx:247 |

## src/FreteCteTela.tsx (16)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Sem valor para comparar | FreteCteTela.tsx:11 | se c.situacao === 'nao_confere' | FreteCteTela.tsx:12 |
| aviso ou selo | dentro Bate com o cotado `Diferente do cotado ${sinal}${String(c.pct).replace('.', ',')}%${verValores ? ` (${… | FreteCteTela.tsx:13 | sempre | FreteCteTela.tsx:14 |
| aviso ou selo | Não conferido | FreteCteTela.tsx:26 | se !leitura.lido | FreteCteTela.tsx:27 |
| aviso ou selo | <SeloDaComparacao c={comp} verValores={verValores} /> | FreteCteTela.tsx:30 | se achado | FreteCteTela.tsx:31 |
| botão ou clique | Botao: Ligar a um frete [onClick={onLigar}] | FreteCteTela.tsx:33 | sempre | FreteCteTela.tsx:34 |
| pergunta | 'Por que desligar este conhecimento do frete? (5 letras ou mais; fica no histórico)' | FreteCteTela.tsx:44 | sempre | FreteCteTela.tsx:56 |
| aviso ou selo | Não foi possível ler os fretes ( ). | FreteCteTela.tsx:56 | leitura?.erro | FreteCteTela.tsx:65 |
| aviso ou selo | <Faixa tom="erro"> | FreteCteTela.tsx:57 | erro | FreteCteTela.tsx:67 |
| aviso ou selo | <SeloDaComparacao c={comp} verValores={verValores} /> | FreteCteTela.tsx:62 | NÃO (!leitura) E achado | FreteCteTela.tsx:71 |
| botão ou clique | Botao: Desligar do frete [onClick={desligar}] | FreteCteTela.tsx:64 | NÃO (!leitura) E achado E disabled={ocupado} | FreteCteTela.tsx:73 |
| botão ou clique | Botao: Ligar a um frete da Logística [onClick={onLigar}] | FreteCteTela.tsx:70 | NÃO (!leitura) E NÃO (achado) E NÃO (!leitura.lido) E NÃO (!pagoPorNos) E NÃO (canceladas.has(cte.chave)) | FreteCteTela.tsx:79 |
| botão ou clique | Botao: Ligar [onClick={() => void ligar(f.id)}] | FreteCteTela.tsx:93 | disabled={ocupado} | FreteCteTela.tsx:102 |
| janela ou peça | Janela: — · ` · destino ${cte.destino}` Parecidos Nenhum frete parecido. Procure abaixo. Nenhum frete com “ ”… | FreteCteTela.tsx:98 | sempre | FreteCteTela.tsx:107 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FreteCteTela.tsx:98 | sempre | FreteCteTela.tsx:107 |
| aviso ou selo | <Faixa tom="erro"> | FreteCteTela.tsx:100 | erro | FreteCteTela.tsx:110 |
| campo | input "Transportadora, destino, OP…" | FreteCteTela.tsx:104 | sempre | FreteCteTela.tsx:113 |

## src/FiscalNfseTela.tsx (44)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| coluna | Nota de serviço | FiscalNfseTela.tsx:38 | sempre | FiscalNfseTela.tsx:38 |
| coluna | Emissão | FiscalNfseTela.tsx:38 | sempre | FiscalNfseTela.tsx:38 |
| coluna | Quem prestou | FiscalNfseTela.tsx:38 | sempre | FiscalNfseTela.tsx:38 |
| coluna | Empresa | FiscalNfseTela.tsx:38 | sempre | FiscalNfseTela.tsx:38 |
| coluna | Valor | FiscalNfseTela.tsx:38 | verValores | FiscalNfseTela.tsx:38 |
| coluna | Situação | FiscalNfseTela.tsx:38 | sempre | FiscalNfseTela.tsx:38 |
| coluna | Conferência | FiscalNfseTela.tsx:38 | sempre | FiscalNfseTela.tsx:38 |
| aviso ou selo | <Selo familia={ROTULO_DO_LIDO[l.situacao][0]} ponto={false}> | FiscalNfseTela.tsx:49 | sempre | FiscalNfseTela.tsx:49 |
| aviso ou selo | Cancelada | FiscalNfseTela.tsx:49 | l.s.cancelada | FiscalNfseTela.tsx:49 |
| aviso ou selo | Nenhum achado | FiscalNfseTela.tsx:51 | !l.achados.length | FiscalPecasVn.tsx:68 |
| aviso ou selo | bloqueia Bloqueia Alerta | FiscalNfseTela.tsx:55 | NÃO (!l.achados.length) | FiscalPecasVn.tsx:73 |
| aviso ou selo | Mostrando as primeiras de notas de serviço lidas; o botão Guardar leva todas. | FiscalNfseTela.tsx:68 | linhas.length > LIMITE_NA_TELA | FiscalNfseTela.tsx:57 |
| mensagem | ok ? 'Chave copiada.' : 'Não foi possível copiar: selecione a chave e copie à mão.' | FiscalNfseTela.tsx:81 | sempre | FiscalPecasVn.tsx:58 |
| janela ou peça | Janela: Cancelada Válida Lida do PDF, sem o XML Esta nota está cancelada: não pague. Emissão Competência Quem… | FiscalNfseTela.tsx:84 | sempre | FiscalNfseTela.tsx:110 |
| botão ou clique | Botao: Baixar o XML [onClick={baixar}] | FiscalNfseTela.tsx:85 | verValores && temXml | FiscalNfseTela.tsx:78 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FiscalNfseTela.tsx:85 | sempre | FiscalNfseTela.tsx:78 |
| aviso ou selo | Cancelada Válida | FiscalNfseTela.tsx:87 | sempre | FiscalNfseTela.tsx:75 |
| aviso ou selo | Lida do PDF, sem o XML | FiscalNfseTela.tsx:88 | nota.so_pdf | FiscalNfseTela.tsx:76 |
| aviso ou selo | Esta nota está cancelada: não pague. | FiscalNfseTela.tsx:90 | nota.cancelada | FiscalNfseTela.tsx:80 |
| aviso ou selo | <Faixa tom="erro"> | FiscalNfseTela.tsx:91 | erroXml | FiscalNfseTela.tsx:81 |
| botão ou clique | Botao: "Copiar a chave" [onClick={copiar}] | FiscalNfseTela.tsx:104 | sempre | FiscalPecasVn.tsx:60 |
| impressão ou planilha | baixarPlanilha | FiscalNfseTela.tsx:132 | sempre | FiscalNfseTela.tsx:135 |
| aviso ou selo | Não foi possível ler ; . A lista está incompleta e os números abaixo estão errados. Os números que dependem d… | FiscalNfseTela.tsx:148 | erros.length > 0 | FiscalNfseTela.tsx:179 |
| botão ou clique | Botao: Tentar de novo [onClick={onAtualizar}] | FiscalNfseTela.tsx:148 | erros.length > 0 | FiscalNfseTela.tsx:179 |
| campo | input "Quem prestou, número, CPF/CNPJ…" | FiscalNfseTela.tsx:162 | NÃO (vazio) | FiscalNfseTela.tsx:167 |
| campo | select "Empresa da nota de serviço" | FiscalNfseTela.tsx:163 | NÃO (vazio) | FiscalNfseTela.tsx:168 |
| campo | input "Serviços emitidos a partir de" | FiscalNfseTela.tsx:164 | NÃO (vazio) | FiscalNfseTela.tsx:170 |
| campo | input "Serviços emitidos até" | FiscalNfseTela.tsx:165 | NÃO (vazio) | FiscalNfseTela.tsx:171 |
| botão ou clique | Botao: Atualizar [onClick={onAtualizar}] | FiscalNfseTela.tsx:166 | NÃO (vazio) E disabled={carregando} | FiscalNfseTela.tsx:163 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalNfseTela.tsx:167 | NÃO (vazio) E disabled={carregando \|\| !filtradas.length} | FiscalNfseTela.tsx:164 |
| aba ou filtro | Chips {[ { id: 'todas', rotulo: 'Todas' }, { id: 'validas', rotulo: 'Válidas' }, { id: 'canceladas', rotulo: … | FiscalNfseTela.tsx:169 | NÃO (vazio) | FiscalNfseTela.tsx:173 |
| aviso ou selo | Mostrando as primeiras de notas. Use a busca ou os filtros; a planilha leva todas. | FiscalNfseTela.tsx:172 | NÃO (vazio) E filtradas.length > LIMITE_NA_TELA | FiscalNfseTela.tsx:160 |
| coluna | Nota de serviço | FiscalNfseTela.tsx:175 | NÃO (vazio) | FiscalNfseTela.tsx:205 |
| coluna | Emissão | FiscalNfseTela.tsx:175 | NÃO (vazio) | FiscalNfseTela.tsx:205 |
| coluna | Quem prestou | FiscalNfseTela.tsx:175 | NÃO (vazio) | FiscalNfseTela.tsx:205 |
| coluna | Serviço | FiscalNfseTela.tsx:175 | NÃO (vazio) E verValores | FiscalNfseTela.tsx:205 |
| coluna | Empresa | FiscalNfseTela.tsx:175 | NÃO (vazio) | FiscalNfseTela.tsx:205 |
| coluna | Valor | FiscalNfseTela.tsx:175 | NÃO (vazio) E verValores | FiscalNfseTela.tsx:205 |
| coluna | Situação | FiscalNfseTela.tsx:175 | NÃO (vazio) | FiscalNfseTela.tsx:205 |
| coluna | Ações | FiscalNfseTela.tsx:175 | NÃO (vazio) | FiscalNfseTela.tsx:205 |
| aviso ou selo | Cancelada Válida | FiscalNfseTela.tsx:189 | NÃO (vazio) | FiscalNfseTela.tsx:219 |
| botão ou clique | Botao: Abrir [onClick={() => setAberta(n.chave)}] | FiscalNfseTela.tsx:190 | NÃO (vazio) | FiscalNfseTela.tsx:220 |
| link | PDF | FiscalNfseTela.tsx:190 | NÃO (vazio) E pdf?.arquivo | FiscalNfseTela.tsx:220 |
| janela ou peça | ServicoModal: [onClose={() => setAberta(null)}] | FiscalNfseTela.tsx:200 | notaAberta | FiscalNfseTela.tsx:230 |

## src/FiscalPdfTela.tsx (22)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | documento(s) só apareceu(ram) em PDF. Se o XML não vai chegar, registre pelo PDF: o número e o fornecedor sae… | FiscalPdfTela.tsx:36 | semXml.length > 0 | FiscalPdfTela.tsx:37 |
| aviso ou selo | nota NF CT-e | FiscalPdfTela.tsx:39 | semXml.length > 0 | FiscalPdfTela.tsx:40 |
| botão ou clique | Botao: Registrar só pelo PDF [onClick={() => onRegistrar(d)}] | FiscalPdfTela.tsx:41 | semXml.length > 0 E podeRegistrar | FiscalPdfTela.tsx:42 |
| coluna | Arquivo | FiscalPdfTela.tsx:48 | sempre | FiscalPdfTela.tsx:49 |
| coluna | Documento | FiscalPdfTela.tsx:48 | sempre | FiscalPdfTela.tsx:49 |
| coluna | O que acontece | FiscalPdfTela.tsx:48 | sempre | FiscalPdfTela.tsx:49 |
| aviso ou selo | <Selo familia={ROTULO[l.situacao].familia} ponto={false}> | FiscalPdfTela.tsx:54 | sempre | FiscalPdfTela.tsx:55 |
| aviso ou selo | Mostrando de PDFs (os que pedem atenção vêm primeiro); o botão Guardar leva todos. | FiscalPdfTela.tsx:60 | ordenadas.length > LIMITE_NA_TELA | FiscalPdfTela.tsx:61 |
| aviso ou selo | Não foi possível ler os PDFs ( ). | FiscalPdfTela.tsx:79 | erro | FiscalPdfTela.tsx:79 |
| link | (sem texto) | FiscalPdfTela.tsx:81 | sempre | FiscalPdfTela.tsx:81 |
| aviso ou selo | <Faixa tom="erro"> | FiscalPdfTela.tsx:83 | falha | FiscalPdfTela.tsx:86 |
| campo | input "Escolher o PDF do documento" | FiscalPdfTela.tsx:86 | podeAnexar | FiscalPdfTela.tsx:86 |
| botão ou clique | Botao: Enviando… Anexar PDF [onClick={() => campo.current?.click()}] | FiscalPdfTela.tsx:87 | podeAnexar E disabled={enviando} | FiscalPdfTela.tsx:87 |
| janela ou peça | Janela: Sem o XML o sistema não tem itens, parcelas nem a resposta da SEFAZ. O documento fica marcado como "S… | FiscalPdfTela.tsx:115 | sempre | FiscalPdfTela.tsx:115 |
| botão ou clique | Botao: Registrando… Registrar [onClick={gravar}] | FiscalPdfTela.tsx:116 | disabled={!!falta.length \|\| gravando} | FiscalPdfTela.tsx:116 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalPdfTela.tsx:116 | sempre | FiscalPdfTela.tsx:116 |
| campo | input "Nome de quem emitiu" | FiscalPdfTela.tsx:123 | sempre | FiscalPdfTela.tsx:123 |
| campo | input "Dia de emissão" | FiscalPdfTela.tsx:124 | sempre | FiscalPdfTela.tsx:124 |
| campo | CampoMoeda "Valor do documento" | FiscalPdfTela.tsx:125 | sempre | FiscalPdfTela.tsx:125 |
| campo | input | FiscalPdfTela.tsx:129 | frete | FiscalPdfTela.tsx:129 |
| campo | input | FiscalPdfTela.tsx:130 | frete | FiscalPdfTela.tsx:130 |
| aviso ou selo | <Faixa tom="erro"> | FiscalPdfTela.tsx:134 | erro | FiscalPdfTela.tsx:135 |

## src/FiscalTipoTela.tsx (38)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | select {rotulo} | FiscalTipoTela.tsx:22 | sempre | FiscalTipoTela.tsx:24 |
| campo | select {`Detalhe: ${rotulo}`} | FiscalTipoTela.tsx:27 | tipo === 'uso_consumo' | FiscalTipoTela.tsx:29 |
| aviso ou selo | <Selo familia="ok" ponto={false}> | FiscalTipoTela.tsx:41 | se classificacao | FiscalTipoTela.tsx:43 |
| aviso ou selo | Sugestão: | FiscalTipoTela.tsx:44 | se sugestao | FiscalTipoTela.tsx:46 |
| aviso ou selo | A classificar | FiscalTipoTela.tsx:45 | sempre | FiscalTipoTela.tsx:47 |
| aviso ou selo | Não foi possível ler o tipo das notas ( ). | FiscalTipoTela.tsx:89 | erro | FiscalTipoTela.tsx:92 |
| botão ou clique | Botao: Salvar o tipo Confirmar o tipo [onClick={salvar}] | FiscalTipoTela.tsx:100 | NÃO (erro) E podeClassificar E disabled={ocupado \|\| !f.tipo \|\| igualAoGuardado} | FiscalTipoTela.tsx:103 |
| campo | input | FiscalTipoTela.tsx:102 | NÃO (erro) E podeClassificar E itens.length > 1 | FiscalTipoTela.tsx:105 |
| aviso ou selo | <Faixa tom={aviso.tom}> | FiscalTipoTela.tsx:112 | NÃO (erro) E aviso | FiscalTipoTela.tsx:115 |
| aviso ou selo | `OP ${o.opl}` , Sem OP | FiscalTipoTela.tsx:117 | sempre | FiscalTipoTela.tsx:120 |
| janela ou peça | Janela: Confira e desmarque o que não concordar. Já vêm marcadas as que saem do próprio documento ou de duas … | FiscalTipoTela.tsx:148 | sempre | FiscalTipoTela.tsx:151 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FiscalTipoTela.tsx:149 | sempre | FiscalTipoTela.tsx:152 |
| botão ou clique | Botao: Guardando… `Confirmar ${marcadas.length} nota(s)` [onClick={gravar}] | FiscalTipoTela.tsx:149 | disabled={ocupado \|\| !marcadas.length} | FiscalTipoTela.tsx:152 |
| aviso ou selo | <Faixa tom="erro"> | FiscalTipoTela.tsx:151 | erro | FiscalTipoTela.tsx:155 |
| aviso ou selo | Mostrando de . Confirme estas e abra de novo para as outras. | FiscalTipoTela.tsx:152 | fixas.length > LIMITE | FiscalTipoTela.tsx:155 |
| coluna | Confirmar | FiscalTipoTela.tsx:155 | sempre | FiscalTipoTela.tsx:158 |
| coluna | Nota | FiscalTipoTela.tsx:155 | sempre | FiscalTipoTela.tsx:158 |
| coluna | Fornecedor | FiscalTipoTela.tsx:155 | sempre | FiscalTipoTela.tsx:158 |
| coluna | Tipo | FiscalTipoTela.tsx:155 | sempre | FiscalTipoTela.tsx:158 |
| coluna | CFOP | FiscalTipoTela.tsx:155 | sempre | FiscalTipoTela.tsx:158 |
| coluna | Por quê | FiscalTipoTela.tsx:155 | sempre | FiscalTipoTela.tsx:158 |
| campo | input {`Confirmar a nota ${nota.numero}`} | FiscalTipoTela.tsx:161 | sempre | FiscalTipoTela.tsx:164 |
| janela ou peça | Janela: Solte a planilha com as colunas ChaveAcesso , CFOP e DESCRIÇÃO TIPO NF . Ela é lida neste computador;… | FiscalTipoTela.tsx:216 | sempre | FiscalTipoTela.tsx:219 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FiscalTipoTela.tsx:217 | sempre | FiscalTipoTela.tsx:220 |
| botão ou clique | Botao: Guardando… `Guardar o tipo de ${marcadas.length} nota(s)` [onClick={gravar}] | FiscalTipoTela.tsx:217 | lidas E disabled={ocupado \|\| !marcadas.length} | FiscalTipoTela.tsx:220 |
| campo | input "Escolher a planilha de tipos" | FiscalTipoTela.tsx:220 | sempre | FiscalTipoTela.tsx:223 |
| botão ou clique | Botao: Escolher a planilha [onClick={() => entrada.current?.click()}] | FiscalTipoTela.tsx:221 | sempre | FiscalTipoTela.tsx:224 |
| aviso ou selo | <Faixa tom="erro"> | FiscalTipoTela.tsx:224 | erro | FiscalTipoTela.tsx:227 |
| aviso ou selo | : | FiscalTipoTela.tsx:228 | lidas | FiscalTipoTela.tsx:231 |
| aviso ou selo | Nada novo para classificar com esta planilha. | FiscalTipoTela.tsx:231 | lidas E escolhiveis.length === 0 | FiscalTipoTela.tsx:234 |
| coluna | Guardar | FiscalTipoTela.tsx:234 | lidas E NÃO (escolhiveis.length === 0) | FiscalTipoTela.tsx:237 |
| coluna | Nota | FiscalTipoTela.tsx:234 | lidas E NÃO (escolhiveis.length === 0) | FiscalTipoTela.tsx:237 |
| coluna | Fornecedor | FiscalTipoTela.tsx:234 | lidas E NÃO (escolhiveis.length === 0) | FiscalTipoTela.tsx:237 |
| coluna | Na planilha | FiscalTipoTela.tsx:234 | lidas E NÃO (escolhiveis.length === 0) | FiscalTipoTela.tsx:237 |
| coluna | Tipo | FiscalTipoTela.tsx:234 | lidas E NÃO (escolhiveis.length === 0) | FiscalTipoTela.tsx:237 |
| campo | input {`Guardar a nota ${n.numero}`} | FiscalTipoTela.tsx:240 | lidas E NÃO (escolhiveis.length === 0) | FiscalTipoTela.tsx:243 |
| aviso ou selo | Conferir | FiscalTipoTela.tsx:243 | lidas E NÃO (escolhiveis.length === 0) E l.duvida | FiscalTipoTela.tsx:246 |
| aviso ou selo | Mostrando de . Guarde estas e solte a planilha de novo para as outras. | FiscalTipoTela.tsx:252 | lidas E escolhiveis.length > LIMITE | FiscalTipoTela.tsx:255 |

## src/FiscalEntradaFornecedorTela.tsx (38)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `${linhasDaConfirmacao(emitente, pronto).join('\n\n')}\n\nConfirma?` | FiscalEntradaFornecedorTela.tsx:67 | sempre | FiscalEntradaFornecedorTela.tsx:73 |
| janela ou peça | Janela: Fornecedor na nota — ` · ${emitente.uf}` CNPJ Notas guardadas ( sem cadastro ligado) Escolha o cadast… | FiscalEntradaFornecedorTela.tsx:79 | sempre | FiscalEntradaFornecedorTela.tsx:82 |
| botão ou clique | Botao: Ligando… Ligar [onClick={ligar}] | FiscalEntradaFornecedorTela.tsx:80 | disabled={!pronto \|\| gravando} | FiscalEntradaFornecedorTela.tsx:83 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalEntradaFornecedorTela.tsx:80 | sempre | FiscalEntradaFornecedorTela.tsx:83 |
| aviso ou selo | <Faixa tom="erro"> | FiscalEntradaFornecedorTela.tsx:87 | erro | FiscalEntradaFornecedorTela.tsx:92 |
| botão ou clique | button: cnpj Já tem este CNPJ Nome parecido ( %) `CNPJ ${formatarCnpjOuCpf(s.fornecedor.cnpj_cpf)}` sem CNPJ … | FiscalEntradaFornecedorTela.tsx:96 | disabled={!!s.impedimento} | FiscalEntradaFornecedorTela.tsx:99 |
| aviso ou selo | Já tem este CNPJ | FiscalEntradaFornecedorTela.tsx:100 | s.motivo === 'cnpj' | FiscalEntradaFornecedorTela.tsx:103 |
| aviso ou selo | Nome parecido ( %) | FiscalEntradaFornecedorTela.tsx:100 | NÃO (s.motivo === 'cnpj') | FiscalEntradaFornecedorTela.tsx:103 |
| campo | SelectBusca "Procurar um cadastro pelo nome…" | FiscalEntradaFornecedorTela.tsx:111 | sempre | FiscalEntradaFornecedorTela.tsx:115 |
| botão ou clique | Botao: Criar um cadastro novo com os dados da nota [onClick={() => { setEscolha({ tipo: 'novo' }); setOutroId… | FiscalEntradaFornecedorTela.tsx:117 | sempre | FiscalEntradaFornecedorTela.tsx:120 |
| aviso ou selo | <Faixa tom="atencao"> | FiscalEntradaFornecedorTela.tsx:123 | escolha?.tipo === 'novo' E NÃO (!novo) E avisoDoNovo | FiscalEntradaFornecedorTela.tsx:126 |
| campo | input "Nome do fornecedor novo" | FiscalEntradaFornecedorTela.tsx:125 | escolha?.tipo === 'novo' E NÃO (!novo) | FiscalEntradaFornecedorTela.tsx:128 |
| janela ou peça | Janela: Cada fornecedor abaixo tem, no cadastro do Compras, o mesmo CNPJ das notas . Confira os nomes e desma… | FiscalEntradaFornecedorTela.tsx:174 | sempre | FiscalEntradaFornecedorTela.tsx:177 |
| botão ou clique | Botao: `Ligando ${andamento.feitos} de ${andamento.total}…` Ligar 1 marcado `Ligar os ${marcados.length} marc… | FiscalEntradaFornecedorTela.tsx:175 | disabled={!marcados.length \|\| !!andamento} | FiscalEntradaFornecedorTela.tsx:178 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalEntradaFornecedorTela.tsx:175 | disabled={!!andamento} | FiscalEntradaFornecedorTela.tsx:178 |
| coluna | Ligar | FiscalEntradaFornecedorTela.tsx:179 | sempre | FiscalEntradaFornecedorTela.tsx:182 |
| coluna | Fornecedor na nota | FiscalEntradaFornecedorTela.tsx:179 | sempre | FiscalEntradaFornecedorTela.tsx:182 |
| coluna | Cadastro do Compras | FiscalEntradaFornecedorTela.tsx:179 | sempre | FiscalEntradaFornecedorTela.tsx:182 |
| coluna | Notas | FiscalEntradaFornecedorTela.tsx:179 | sempre | FiscalEntradaFornecedorTela.tsx:182 |
| campo | input {`Ligar ${p.emitente.nome}`} | FiscalEntradaFornecedorTela.tsx:183 | disabled={!!andamento} | FiscalEntradaFornecedorTela.tsx:186 |
| pergunta | `Desligar as ${e.ligadas} nota(s) de ${e.nome \|\| formatarCnpjOuCpf(e.cnpj)} do cadastro de fornecedor?\n\nO… | FiscalEntradaFornecedorTela.tsx:221 | sempre | FiscalEntradaFornecedorTela.tsx:225 |
| aviso ou selo | Não foi possível ler os cadastros de fornecedor ( ). Sem eles as ligações aparecem em branco e não é possível… | FiscalEntradaFornecedorTela.tsx:235 | erroCadastros | FiscalEntradaFornecedorTela.tsx:279 |
| aviso ou selo | <Faixa tom={resultado.tom}> | FiscalEntradaFornecedorTela.tsx:236 | resultado | FiscalEntradaFornecedorTela.tsx:256 |
| campo | input "Nome, CNPJ ou cadastro…" | FiscalEntradaFornecedorTela.tsx:246 | sempre | FiscalEntradaFornecedorTela.tsx:128 |
| aba ou filtro | Chips {[ { id: 'todos', rotulo: 'Todos' }, { id: 'sem_ligacao', rotulo: 'Sem ligação' }, { id: 'parcial', rot… | FiscalEntradaFornecedorTela.tsx:247 | sempre | FiscalEntradaFornecedorTela.tsx:272 |
| botão ou clique | Botao: Ligar o de CNPJ igual… `Ligar os ${peloCnpj.length} de CNPJ igual…` [onClick={() => { setResultado(nul… | FiscalEntradaFornecedorTela.tsx:251 | podeLigar && !erroCadastros && peloCnpj.length > 0 | FiscalEntradaFornecedorTela.tsx:267 |
| coluna | Fornecedor na nota | FiscalEntradaFornecedorTela.tsx:257 | sempre | FiscalEntradaFornecedorTela.tsx:299 |
| coluna | Notas | FiscalEntradaFornecedorTela.tsx:257 | sempre | FiscalEntradaFornecedorTela.tsx:299 |
| coluna | Última emissão | FiscalEntradaFornecedorTela.tsx:257 | sempre | FiscalEntradaFornecedorTela.tsx:299 |
| coluna | Cadastro do Compras | FiscalEntradaFornecedorTela.tsx:257 | sempre | FiscalEntradaFornecedorTela.tsx:299 |
| coluna | Situação | FiscalEntradaFornecedorTela.tsx:257 | sempre | FiscalEntradaFornecedorTela.tsx:299 |
| coluna | Ações | FiscalEntradaFornecedorTela.tsx:257 | sempre | FiscalEntradaFornecedorTela.tsx:299 |
| aviso ou selo | Já tem este CNPJ | FiscalEntradaFornecedorTela.tsx:272 | NÃO (g.fornecedorIds.length) E NÃO (erroCadastros) E cadastroComEsteCnpj | FiscalEntradaFornecedorTela.tsx:307 |
| aviso ou selo | <Selo familia={selo.familia} ponto={false}> | FiscalEntradaFornecedorTela.tsx:276 | sempre | FiscalEntradaFornecedorTela.tsx:288 |
| botão ou clique | Botao: Ligar… [onClick={() => { setResultado(null); setLigando(g); }}] | FiscalEntradaFornecedorTela.tsx:278 | podeLigar && !erroCadastros && g.situacao !== 'ligado' | FiscalEntradaFornecedorTela.tsx:248 |
| botão ou clique | Botao: Desligando… Desligar [onClick={() => desligar(g)}] | FiscalEntradaFornecedorTela.tsx:279 | podeLigar && g.ligadas > 0 E disabled={ocupado === g.cnpj} | FiscalEntradaFornecedorTela.tsx:249 |
| janela ou peça | LigarEmLoteModal: [onClose={() => setEmLote(null)}] | FiscalEntradaFornecedorTela.tsx:289 | emLote | FiscalEntradaFornecedorTela.tsx:317 |
| janela ou peça | LigarFornecedorModal: [onClose={() => setLigando(null)}] | FiscalEntradaFornecedorTela.tsx:291 | ligando | FiscalEntradaFornecedorTela.tsx:319 |

## src/FiscalProdutoTela.tsx (42)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | button: — sem unidade ` · NCM ${item.ncm}` Atenção: . [onClick={onEscolher}] | FiscalProdutoTela.tsx:30 | sempre | FiscalProdutoTela.tsx:34 |
| aviso ou selo | <Selo key={m} familia="info" ponto={false}> | FiscalProdutoTela.tsx:34 | sempre | FiscalProdutoTela.tsx:38 |
| janela ou peça | Janela: Na nota — Fornecedor — ( ) Código dele · NCM · — Quantidade · nota(s) conferir Este produto já estava… | FiscalProdutoTela.tsx:85 | sempre | FiscalProdutoTela.tsx:89 |
| botão ou clique | Botao: Gravando… Ligar [onClick={() => item && fator && responder({ situacao: 'ligado', ite…] | FiscalProdutoTela.tsx:87 | disabled={!item \|\| !fator \|\| gravando} | FiscalProdutoTela.tsx:91 |
| botão ou clique | Botao: Não é item nosso [onClick={() => responder({ situacao: 'nao_e_item' })}] | FiscalProdutoTela.tsx:88 | disabled={gravando} | FiscalProdutoTela.tsx:92 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalProdutoTela.tsx:89 | sempre | FiscalProdutoTela.tsx:93 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}> | FiscalProdutoTela.tsx:97 | erro | FiscalProdutoTela.tsx:101 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onReler}] | FiscalProdutoTela.tsx:97 | erro E reler | FiscalProdutoTela.tsx:101 |
| aviso ou selo | Este produto já estava ligado, mas . Confira e clique em "Ligar" de novo. | FiscalProdutoTela.tsx:98 | linha.situacao === 'conferir' | FiscalProdutoTela.tsx:102 |
| botão ou clique | OpcaoDeItem: [onEscolher={() => escolher(s.item.id)}] | FiscalProdutoTela.tsx:102 | sempre | FiscalProdutoTela.tsx:109 |
| pergunta | s.item.id | FiscalProdutoTela.tsx:102 | sempre | FiscalProdutoTela.tsx:109 |
| botão ou clique | OpcaoDeItem: [onEscolher={() => escolher(d.item.id)}] | FiscalProdutoTela.tsx:106 | doPedido.length > 0 | FiscalProdutoTela.tsx:113 |
| pergunta | d.item.id | FiscalProdutoTela.tsx:106 | doPedido.length > 0 | FiscalProdutoTela.tsx:113 |
| campo | SelectBusca "Procurar pelo código ou pelo nome…" | FiscalProdutoTela.tsx:110 | sempre | FiscalProdutoTela.tsx:114 |
| pergunta | v | FiscalProdutoTela.tsx:110 | se v | FiscalProdutoTela.tsx:114 |
| aviso ou selo | Atenção: . Confira se é mesmo este item. | FiscalProdutoTela.tsx:115 | item E alerta | FiscalProdutoTela.tsx:119 |
| campo | input "Fator de conversão" | FiscalProdutoTela.tsx:117 | item | FiscalProdutoTela.tsx:121 |
| aviso ou selo | Escreva um número maior que zero (use vírgula para decimais). | FiscalProdutoTela.tsx:119 | item E texto && !fator | FiscalProdutoTela.tsx:124 |
| impressão ou planilha | baixarPlanilha | FiscalProdutoTela.tsx:177 | sempre | FiscalProdutoTela.tsx:182 |
| aviso ou selo | Não foi possível ler os produtos das notas ( ). | FiscalProdutoTela.tsx:190 | dados?.erro | FiscalProdutoTela.tsx:225 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalProdutoTela.tsx:190 | dados?.erro | FiscalProdutoTela.tsx:225 |
| aviso ou selo | Não foi possível ler o cadastro de itens ( ). Sem ele não há sugestão nem como ligar. | FiscalProdutoTela.tsx:191 | cadastro?.erro | FiscalProdutoTela.tsx:225 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalProdutoTela.tsx:191 | cadastro?.erro | FiscalProdutoTela.tsx:225 |
| aviso ou selo | <Faixa tom={resultado.tom}> | FiscalProdutoTela.tsx:192 | resultado | FiscalProdutoTela.tsx:219 |
| aviso ou selo | produto(s) vêm de notas ainda sem tipo: classifique essas notas na visão "Notas" para eles entrarem na fila. | FiscalProdutoTela.tsx:200 | !semLeitura && resumo.semTipo > 0 | FiscalProdutoTela.tsx:219 |
| campo | input "Produto, fornecedor, código, nota…" | FiscalProdutoTela.tsx:203 | sempre | FiscalProdutoTela.tsx:231 |
| campo | select "Grupo dos produtos" | FiscalProdutoTela.tsx:204 | sempre | FiscalProdutoTela.tsx:230 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalProdutoTela.tsx:207 | disabled={carregando} | FiscalProdutoTela.tsx:240 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalProdutoTela.tsx:208 | disabled={carregando \|\| !filtradas.length} | FiscalProdutoTela.tsx:226 |
| aba ou filtro | Chips {[ { id: 'a_ligar', rotulo: 'A ligar' }, { id: 'conferir', rotulo: 'Conferir' }, { id: 'ligado', rotulo… | FiscalProdutoTela.tsx:210 | sempre | FiscalProdutoTela.tsx:233 |
| aviso ou selo | Mostrando os primeiros de produtos (os de maior valor). Use a busca; a planilha leva todos. | FiscalProdutoTela.tsx:213 | filtradas.length > LIMITE_NA_TELA | FiscalProdutoTela.tsx:219 |
| coluna | Produto na nota | FiscalProdutoTela.tsx:217 | sempre | FiscalProdutoTela.tsx:269 |
| coluna | Quantidade | FiscalProdutoTela.tsx:217 | sempre | FiscalProdutoTela.tsx:269 |
| coluna | Valor | FiscalProdutoTela.tsx:217 | verValores | FiscalProdutoTela.tsx:269 |
| coluna | Nosso item | FiscalProdutoTela.tsx:217 | sempre | FiscalProdutoTela.tsx:269 |
| coluna | Situação | FiscalProdutoTela.tsx:217 | sempre | FiscalProdutoTela.tsx:269 |
| coluna | Ações | FiscalProdutoTela.tsx:217 | sempre | FiscalProdutoTela.tsx:269 |
| aviso ou selo | <Selo familia={FAMILIA[l.situacao]} ponto={false}> | FiscalProdutoTela.tsx:237 | sempre | FiscalProdutoTela.tsx:234 |
| botão ou clique | Botao: a_ligar Ligar… conferir Conferir… Mudar… [onClick={() => { setResultado(null); setAberta(l); }}] | FiscalProdutoTela.tsx:239 | podeLigar && indice E disabled={!!ocupado} | FiscalProdutoTela.tsx:205 |
| botão ou clique | Botao: Não é nosso [onClick={() => marcar(l, { situacao: 'nao_e_item' })}] | FiscalProdutoTela.tsx:240 | podeLigar && l.situacao === 'a_ligar' E disabled={!!ocupado} | FiscalProdutoTela.tsx:206 |
| botão ou clique | Botao: Desfazer [onClick={() => marcar(l, { situacao: 'desligado' })}] | FiscalProdutoTela.tsx:241 | podeLigar && l.situacao !== 'a_ligar' E disabled={!!ocupado} | FiscalProdutoTela.tsx:207 |
| janela ou peça | LigarProdutoModal: [onClose={() => setAberta(null)}] | FiscalProdutoTela.tsx:253 | aberta && indice && dados && cadastro | FiscalProdutoTela.tsx:292 |

## src/ComprasConferenciaTela.tsx (67)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela ou peça | JanelaVn: [onFechar={() => { if (!gravando) onClose(); }}] | ComprasConferenciaTela.tsx:28 | sempre | ComprasConferenciaTela.tsx:31 |
| aviso ou selo | {fraseDoVeredito(l)} | ComprasConferenciaTela.tsx:39 | sempre | ComprasConferenciaTela.tsx:43 |
| pergunta | `Por que a nota ${nomeDaNota(n)} não é deste fornecedor do pedido? (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais… | ComprasConferenciaTela.tsx:66 | sempre | ComprasConferenciaTela.tsx:69 |
| janela ou peça | Janela: Pedido — ` · ${linha.numero_oc}` · Fornecedor ` · ${rotuloDaEmpresa(linha.empresa)}` Recebimento aind… | ComprasConferenciaTela.tsx:78 | sempre | ComprasConferenciaTela.tsx:140 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ComprasConferenciaTela.tsx:78 | sempre | ComprasConferenciaTela.tsx:140 |
| aviso ou selo | nota_cancelada nao_conferivel sem_nota ` (${fraseDaQuantidade(linha)}.)` | ComprasConferenciaTela.tsx:85 | sempre | ComprasConferenciaTela.tsx:87 |
| aviso ou selo | A nota ligada é de outra empresa que a do pedido: confira se não foi ligada ao pedido errado. | ComprasConferenciaTela.tsx:86 | linha.empresa_diferente | ComprasConferenciaTela.tsx:88 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onClose}>Fechar e ler de novo</Botao> : undefined}> | ComprasConferenciaTela.tsx:87 | erro | ComprasConferenciaTela.tsx:141 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onClose}] | ComprasConferenciaTela.tsx:87 | erro E reler | ComprasConferenciaTela.tsx:141 |
| aviso ou selo | manual `ligada à mão${n.ligada_por ? ` por ${n.ligada_por}` : ''}` ligada pelo sistema | ComprasConferenciaTela.tsx:99 | sempre | ComprasConferenciaTela.tsx:101 |
| aviso ou selo | cancelada | ComprasConferenciaTela.tsx:100 | n.cancelada | ComprasConferenciaTela.tsx:103 |
| aviso ou selo | também em outro pedido | ComprasConferenciaTela.tsx:101 | n.compartilhada | ComprasConferenciaTela.tsx:103 |
| botão ou clique | Botao: Desligar [onClick={() => desligar(n)}] | ComprasConferenciaTela.tsx:103 | podeLigar E disabled={!!ocupado} | ComprasConferenciaTela.tsx:105 |
| aviso ou selo | Não foi possível procurar as notas ( ). | ComprasConferenciaTela.tsx:111 | lidas?.erro | ComprasConferenciaTela.tsx:113 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ComprasConferenciaTela.tsx:111 | lidas?.erro | ComprasConferenciaTela.tsx:113 |
| aviso ou selo | é o número digitado no recebimento | ComprasConferenciaTela.tsx:121 | c.pelo_numero | ComprasConferenciaTela.tsx:127 |
| aviso ou selo | fornecedor diferente | ComprasConferenciaTela.tsx:122 | !c.prova_do_fornecedor | ComprasConferenciaTela.tsx:127 |
| aviso ou selo | se ligar: | ComprasConferenciaTela.tsx:124 | c.situacao_se_ligar | ComprasConferenciaTela.tsx:126 |
| aviso ou selo | já ligada a , | ComprasConferenciaTela.tsx:125 | c.ja_ligada_em.length > 0 | ComprasConferenciaTela.tsx:127 |
| botão ou clique | Botao: Ligando… Ligar esta nota [onClick={() => ligar(c)}] | ComprasConferenciaTela.tsx:127 | podeLigar E disabled={!!ocupado} | ComprasConferenciaTela.tsx:129 |
| janela ou peça | Janela: A tolerância é a diferença aceita entre o valor do pedido e o valor da nota (os dois sem o frete cobr… | ComprasConferenciaTela.tsx:158 | sempre | ComprasConferenciaTela.tsx:168 |
| botão ou clique | Botao: Gravando… Mudar a tolerância [onClick={gravar}] | ComprasConferenciaTela.tsx:159 | pode E disabled={gravando \|\| !!impedimento} | ComprasConferenciaTela.tsx:169 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ComprasConferenciaTela.tsx:159 | disabled={gravando} | ComprasConferenciaTela.tsx:169 |
| aviso ou selo | Não foi possível ler a tolerância ( ). | ComprasConferenciaTela.tsx:162 | lida?.erro | ComprasConferenciaTela.tsx:172 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ComprasConferenciaTela.tsx:162 | lida?.erro | ComprasConferenciaTela.tsx:172 |
| campo | input "Nova tolerância" | ComprasConferenciaTela.tsx:173 | lida?.atual E pode | ComprasConferenciaTela.tsx:183 |
| campo | input "Motivo da mudança" | ComprasConferenciaTela.tsx:176 | lida?.atual E pode | ComprasConferenciaTela.tsx:186 |
| aviso ou selo | <Faixa tom="erro"> | ComprasConferenciaTela.tsx:181 | lida?.atual E erro | ComprasConferenciaTela.tsx:192 |
| impressão ou planilha | baixarPlanilha | ComprasConferenciaTela.tsx:233 | sempre | ComprasConferenciaTela.tsx:245 |
| aviso ou selo | Não foi possível ler a conferência ( ). | ComprasConferenciaTela.tsx:247 | lida?.erro | ComprasConferenciaTela.tsx:274 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ComprasConferenciaTela.tsx:247 | lida?.erro | ComprasConferenciaTela.tsx:274 |
| aviso ou selo | <Faixa tom={resultado.tom}> | ComprasConferenciaTela.tsx:248 | resultado | ComprasConferenciaTela.tsx:263 |
| campo | input "Pedido, OC, fornecedor, nota…" | ComprasConferenciaTela.tsx:258 | sempre | ComprasConferenciaTela.tsx:282 |
| campo | select "Situação do pedido" | ComprasConferenciaTela.tsx:259 | sempre | ComprasConferenciaTela.tsx:281 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | ComprasConferenciaTela.tsx:262 | disabled={carregando} | ComprasConferenciaTela.tsx:293 |
| botão ou clique | Botao: Procurando… Ligar as que batem [onClick={procurar}] | ComprasConferenciaTela.tsx:263 | podeLigar E disabled={procurando \|\| carregando \|\| semLeitura} | ComprasConferenciaTela.tsx:275 |
| botão ou clique | Botao: Tolerância [onClick={() => setTolerancia(true)}] | ComprasConferenciaTela.tsx:264 | sempre | ComprasConferenciaTela.tsx:276 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | ComprasConferenciaTela.tsx:265 | disabled={carregando \|\| !filtradas.length} | ComprasConferenciaTela.tsx:277 |
| aba ou filtro | Chips {[ { id: 'olhar', rotulo: 'Para olhar', contagem: semLeitura ? null : resumo.olhar \|\| null, titulo: '… | ComprasConferenciaTela.tsx:268 | sempre | ComprasConferenciaTela.tsx:284 |
| aba ou filtro | Chips {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} | ComprasConferenciaTela.tsx:272 | sempre | ComprasConferenciaTela.tsx:288 |
| aviso ou selo | Mostrando os primeiros de . Use a busca; a planilha leva todos. | ComprasConferenciaTela.tsx:274 | filtradas.length > LIMITE_NA_TELA | ComprasConferenciaTela.tsx:268 |
| coluna | Pedido | ComprasConferenciaTela.tsx:278 | sempre | ComprasConferenciaTela.tsx:313 |
| coluna | Fornecedor | ComprasConferenciaTela.tsx:278 | sempre | ComprasConferenciaTela.tsx:313 |
| coluna | Notas | ComprasConferenciaTela.tsx:278 | sempre | ComprasConferenciaTela.tsx:313 |
| coluna | Pedido × nota | ComprasConferenciaTela.tsx:278 | verValores | ComprasConferenciaTela.tsx:313 |
| coluna | Conferência | ComprasConferenciaTela.tsx:278 | sempre | ComprasConferenciaTela.tsx:313 |
| coluna | Ações | ComprasConferenciaTela.tsx:278 | sempre | ComprasConferenciaTela.tsx:313 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | ComprasConferenciaTela.tsx:282 | l.empresa | ComprasConferenciaTela.tsx:317 |
| aviso ou selo | <SeloDaConferencia l={l} /> | ComprasConferenciaTela.tsx:286 | sempre | ComprasConferenciaTela.tsx:321 |
| botão ou clique | Botao: Notas… Ligar… Ver… [onClick={() => { setResultado(null); setAberta(chaveDaLinha(l)); }}] | ComprasConferenciaTela.tsx:287 | sempre | ComprasConferenciaTela.tsx:322 |
| janela ou peça | NotasDaEntregaModal: [onClose={() => { setAberta(null); void carregar(); }}] | ComprasConferenciaTela.tsx:295 | abertaLinha | ComprasConferenciaTela.tsx:333 |
| janela ou peça | ToleranciaModal: [onClose={() => setTolerancia(false)}] | ComprasConferenciaTela.tsx:297 | tolerancia | ComprasConferenciaTela.tsx:333 |
| botão ou clique | button: Nota ` · ${dataCurta(c.emissao_dia)}` fora fora da tolerância [onClick={() => onEscolher(escolhida ==… | ComprasConferenciaTela.tsx:325 | sempre | ComprasConferenciaTela.tsx:361 |
| aviso ou selo | fora da tolerância | ComprasConferenciaTela.tsx:327 | c.situacao_se_ligar === 'fora' | ComprasConferenciaTela.tsx:363 |
| botão ou clique | Botao: Ver as outras [onClick={() => setTodas(true)}] | ComprasConferenciaTela.tsx:332 | lista.length > mostradas.length | ComprasConferenciaTela.tsx:368 |
| aviso ou selo | Não foi possível conferir a nota deste pedido ( ). | ComprasConferenciaTela.tsx:351 | se lida.erro | ComprasConferenciaTela.tsx:387 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ComprasConferenciaTela.tsx:351 | se lida.erro | ComprasConferenciaTela.tsx:387 |
| aviso ou selo | <Faixa tom={aviso.tom}> | ComprasConferenciaTela.tsx:358 | aviso | ComprasConferenciaTela.tsx:396 |
| aviso ou selo | <SeloDaConferencia l={l} /> | ComprasConferenciaTela.tsx:362 | sempre | ComprasConferenciaTela.tsx:401 |
| botão ou clique | Botao: Notas… Ligar… [onClick={() => { setAviso(null); setAberta(chaveDaLinha(l)); }}] | ComprasConferenciaTela.tsx:365 | sempre | ComprasConferenciaTela.tsx:401 |
| janela ou peça | NotasDaEntregaModal: [onClose={() => { setAberta(null); void ler(); }}] | ComprasConferenciaTela.tsx:368 | aberto | ComprasConferenciaTela.tsx:404 |
| janela ou peça | NotasDaEntregaModal: [onClose={onClose}] | ComprasConferenciaTela.tsx:383 | se linha | ComprasConferenciaTela.tsx:421 |
| janela ou peça | Janela: Lendo o pedido… Não foi possível ler o pedido ( ). A conferência não trouxe este fornecedor do pedido… | ComprasConferenciaTela.tsx:385 | sempre | ComprasConferenciaTela.tsx:421 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ComprasConferenciaTela.tsx:385 | sempre | ComprasConferenciaTela.tsx:421 |
| aviso ou selo | Não foi possível ler o pedido ( ). | ComprasConferenciaTela.tsx:387 | NÃO (!lida) E lida.erro | ComprasConferenciaTela.tsx:423 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ComprasConferenciaTela.tsx:387 | NÃO (!lida) E lida.erro | ComprasConferenciaTela.tsx:423 |
| aviso ou selo | A conferência não trouxe este fornecedor do pedido (o pedido pode ter mudado). Feche e leia a lista de novo. | ComprasConferenciaTela.tsx:388 | NÃO (!lida) E NÃO (lida.erro) | ComprasConferenciaTela.tsx:424 |

## src/FiscalEntradaSatTela.tsx (30)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | FiscalEntradaSatTela.tsx:81 | sempre | FiscalEntradaSatTela.tsx:84 |
| mensagem | ok ? `${chaves.length} chave(s) copiada(s): uma por linha, das notas que estão sem XML.` : 'Falha ao copiar a… | FiscalEntradaSatTela.tsx:99 | sempre | FiscalEntradaSatTela.tsx:102 |
| arrastar | div: Solte a planilha do SAT aqui ou escolha no computador Lendo… Escolher a planilha Limpar [onDragOver={e =… | FiscalEntradaSatTela.tsx:107 | sempre | FiscalEntradaSatTela.tsx:110 |
| campo | input "Escolher a planilha do SAT" | FiscalEntradaSatTela.tsx:111 | sempre | FiscalEntradaSatTela.tsx:114 |
| botão ou clique | Botao: Lendo… Escolher a planilha [onClick={() => entrada.current?.click()}] | FiscalEntradaSatTela.tsx:114 | disabled={lendo} | FiscalEntradaSatTela.tsx:117 |
| botão ou clique | Botao: Limpar [onClick={limpar}] | FiscalEntradaSatTela.tsx:115 | arquivo | FiscalEntradaSatTela.tsx:118 |
| aviso ou selo | <Faixa tom="erro"> | FiscalEntradaSatTela.tsx:119 | erroDeLeitura | FiscalEntradaSatTela.tsx:125 |
| aviso ou selo | <Faixa tom="erro"> | FiscalEntradaSatTela.tsx:120 | relacao && dono?.erro | FiscalEntradaSatTela.tsx:125 |
| aviso ou selo | Não foi possível ler as notas guardadas no sistema. Sem essa leitura a conferência não pode dizer o que falta… | FiscalEntradaSatTela.tsx:122 | relacao && !dono?.erro && erroDasGuardadas | FiscalEntradaSatTela.tsx:125 |
| botão ou clique | Botao: Tentar de novo [onClick={onTentarDeNovo}] | FiscalEntradaSatTela.tsx:122 | relacao && !dono?.erro && erroDasGuardadas | FiscalEntradaSatTela.tsx:125 |
| aviso ou selo | Lendo as notas guardadas para comparar… | FiscalEntradaSatTela.tsx:124 | relacao && !dono?.erro && !erroDasGuardadas && carregando | FiscalEntradaSatTela.tsx:127 |
| aviso ou selo | : nota(s) emitida(s) contra a `, de ${dataCurta(relacao.periodo.de)} a ${dataCurta(relacao.periodo.ate)}` . `… | FiscalEntradaSatTela.tsx:128 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:132 |
| aviso ou selo | nota(s) autorizada(s) na Fazenda ainda não têm XML guardado. Quem mais deve: . Peça os XMLs e lance-os na vis… | FiscalEntradaSatTela.tsx:140 | pronto && relacao && dono?.empresa E resumo.faltam > 0 | FiscalEntradaSatTela.tsx:141 |
| aviso ou selo | Todas as notas autorizadas desta relação têm o XML guardado. | FiscalEntradaSatTela.tsx:141 | pronto && relacao && dono?.empresa E resumo.faltam === 0 && resumo.autorizadas > 0 | FiscalEntradaSatTela.tsx:142 |
| aviso ou selo | nota(s) foram canceladas na Fazenda e continuam valendo no sistema. Lance o XML do cancelamento (o evento) na… | FiscalEntradaSatTela.tsx:142 | pronto && relacao && dono?.empresa E resumo.canceladasQueValem > 0 | FiscalEntradaSatTela.tsx:143 |
| aviso ou selo | nota(s) guardada(s) da , emitidas no período, não estão nesta relação: `${g.numero ?? '?'} (${g.emitente_nome… | FiscalEntradaSatTela.tsx:143 | pronto && relacao && dono?.empresa E fora.length > 0 | FiscalEntradaSatTela.tsx:144 |
| campo | input "Número, fornecedor, CNPJ, chave…" | FiscalEntradaSatTela.tsx:146 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:150 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalEntradaSatTela.tsx:147 | pronto && relacao && dono?.empresa E disabled={!filtradas.length} | FiscalEntradaSatTela.tsx:147 |
| botão ou clique | Botao: Copiar as chaves que faltam [onClick={copiarChaves}] | FiscalEntradaSatTela.tsx:148 | pronto && relacao && dono?.empresa E disabled={!resumo.faltam} | FiscalEntradaSatTela.tsx:148 |
| aba ou filtro | Chips {[ { id: 'falta', rotulo: 'Falta o XML', contagem: resumo.faltam \|\| null }, { id: 'atencao', rotulo: … | FiscalEntradaSatTela.tsx:150 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:151 |
| aviso ou selo | Mostrando as primeiras de notas. Use a busca; a planilha leva todas. | FiscalEntradaSatTela.tsx:157 | pronto && relacao && dono?.empresa E filtradas.length > LIMITE_NA_TELA | FiscalEntradaSatTela.tsx:159 |
| coluna | Nota | FiscalEntradaSatTela.tsx:160 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:162 |
| coluna | Emissão | FiscalEntradaSatTela.tsx:160 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:162 |
| coluna | Fornecedor | FiscalEntradaSatTela.tsx:160 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:162 |
| coluna | Valor | FiscalEntradaSatTela.tsx:160 | pronto && relacao && dono?.empresa E verValores | FiscalEntradaSatTela.tsx:162 |
| coluna | Na Fazenda | FiscalEntradaSatTela.tsx:160 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:162 |
| coluna | Manifestação | FiscalEntradaSatTela.tsx:160 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:162 |
| coluna | No sistema | FiscalEntradaSatTela.tsx:160 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:162 |
| aviso ou selo | <Selo familia={FAMILIA_DO_ESTADO[l.estado]} ponto={false}> | FiscalEntradaSatTela.tsx:170 | pronto && relacao && dono?.empresa | FiscalEntradaSatTela.tsx:172 |
| aviso ou selo | Valor diferente | FiscalEntradaSatTela.tsx:170 | pronto && relacao && dono?.empresa E l.valorDiverge | FiscalEntradaSatTela.tsx:172 |

## src/EmissorTela.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(carregar, 60000) | EmissorTela.tsx:63 | sempre | EmissorTela.tsx:68 |
| pergunta | pergunta | EmissorTela.tsx:96 | pergunta !== null | EmissorTela.tsx:101 |
| pergunta | `Até quando vale o certificado digital da ${e.empresa}? Escreva a data (dia/mês/ano, como na propriedade do a… | EmissorTela.tsx:108 | sempre | EmissorTela.tsx:113 |
| pergunta | `Tentar de novo as notas paradas de ${empresa}? A próxima leitura repete a ciência e a busca do XML delas.` | EmissorTela.tsx:118 | sempre | EmissorTela.tsx:123 |
| botão ou clique | Botao: ler Lendo… Ler agora [onClick={() => ler()}] | EmissorTela.tsx:141 | rodaAgora && algumaLigada E disabled={!!ocupado} | EmissorTela.tsx:226 |
| botão ou clique | Botao: trazer Trazendo… `Trazer do emissor (${prontas})` [onClick={trazer}] | EmissorTela.tsx:142 | podeLancar E disabled={!!ocupado \|\| !prontas} | EmissorTela.tsx:227 |
| aviso ou selo | Não foi possível ler o emissor: | EmissorTela.tsx:145 | lida?.erro | EmissorTela.tsx:141 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | EmissorTela.tsx:145 | lida?.erro | EmissorTela.tsx:141 |
| aviso ou selo | <Faixa tom={resultado.tom}> | EmissorTela.tsx:146 | resultado | EmissorTela.tsx:146 |
| aviso ou selo | <Faixa key={f} tom="erro"> | EmissorTela.tsx:147 | sempre | EmissorTela.tsx:143 |
| aviso ou selo | <Faixa key={c.chave} tom="erro"> | EmissorTela.tsx:148 | sempre | EmissorTela.tsx:154 |
| aviso ou selo | Não foi possível conferir se alguma nota que você já guardou foi cancelada pelo fornecedor: | EmissorTela.tsx:149 | lida?.erroDasCanceladas | EmissorTela.tsx:154 |
| aviso ou selo | nota(s) pararam e não andam sozinhas: …e mais . | EmissorTela.tsx:151 | empresasComProblema.length > 0 | EmissorTela.tsx:146 |
| botão ou clique | Botao: `reabrir-${e}` Reabrindo… `Tentar de novo (${e})` [onClick={() => reabrir(e)}] | EmissorTela.tsx:151 | empresasComProblema.length > 0 E configura E disabled={!!ocupado} | EmissorTela.tsx:146 |
| coluna | Empresa | EmissorTela.tsx:160 | empresas.length > 0 | EmissorTela.tsx:157 |
| coluna | Ambiente | EmissorTela.tsx:160 | empresas.length > 0 | EmissorTela.tsx:157 |
| coluna | Recebimento | EmissorTela.tsx:160 | empresas.length > 0 | EmissorTela.tsx:157 |
| coluna | Certificado | EmissorTela.tsx:160 | empresas.length > 0 | EmissorTela.tsx:157 |
| coluna | Na espera | EmissorTela.tsx:160 | empresas.length > 0 | EmissorTela.tsx:157 |
| coluna | Configurar | EmissorTela.tsx:160 | empresas.length > 0 E configura | EmissorTela.tsx:157 |
| aviso ou selo | <Selo familia={e.ambiente === 'producao' ? 'marca' : 'neutro'} ponto={false}> | EmissorTela.tsx:173 | empresas.length > 0 | EmissorTela.tsx:179 |
| aviso ou selo | <Selo familia={FAMILIA[s.tom]}> | EmissorTela.tsx:174 | empresas.length > 0 | EmissorTela.tsx:171 |
| aviso ou selo | <Selo familia={FAMILIA[cert.tom]}> | EmissorTela.tsx:175 | empresas.length > 0 | EmissorTela.tsx:172 |
| botão ou clique | Botao: Salvando… Desligar Ligar [onClick={() => mudar(e, { receber: !e.receber }, e.receber ? `Desli…] | EmissorTela.tsx:180 | empresas.length > 0 E configura E disabled={!!ocupado} | EmissorTela.tsx:177 |
| botão ou clique | Botao: Ciência: automática Ciência: manual [onClick={() => mudar(e, { ciencia_automatica: !e.ciencia_automati… | EmissorTela.tsx:187 | empresas.length > 0 E configura E disabled={!!ocupado} | EmissorTela.tsx:184 |
| botão ou clique | Botao: Frete: lendo Frete: não lê [onClick={() => mudar(e, { receber_cte: !e.receber_cte }, e.receber_…] | EmissorTela.tsx:193 | empresas.length > 0 E configura E e.receber_cte !== undefined E disabled={!!ocupado} | EmissorTela.tsx:190 |
| botão ou clique | Botao: Serviço: lendo Serviço: não lê [onClick={() => mudar(e, { receber_nfse: !e.receber_nfse }, e.recebe…] | EmissorTela.tsx:200 | empresas.length > 0 E configura E e.receber_nfse !== undefined E disabled={!!ocupado} | EmissorTela.tsx:197 |
| botão ou clique | Botao: Mudar validade Informar validade [onClick={() => informarValidade(e)}] | EmissorTela.tsx:206 | empresas.length > 0 E configura E disabled={!!ocupado} | EmissorTela.tsx:203 |
| botão ou clique | Botao: Mudar para [onClick={() => mudar(e, { ambiente: outro }, `Mudar ${e.empresa} pa…] | EmissorTela.tsx:207 | empresas.length > 0 E configura E disabled={!!ocupado} | EmissorTela.tsx:204 |

