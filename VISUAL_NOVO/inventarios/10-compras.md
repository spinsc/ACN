# Inventário: etapa 10, Compras

**Só desta tela:** `ComprasTab.tsx`, `ComprasFluxo.tsx` (os avisos e a janela de paradas já foram na etapa 1b), `FornecedoresCompras.tsx`, `ComparativoDeCotacoesTela.tsx`, `ComprasConferenciaTela.tsx`, `comparativo.css`.
**Compartilhados que ela pode editar:** `SetorDemandaTab.tsx` (etapa 7: o ramo `layoutUnico` é o Compras), `EstoqueComparadoTela.tsx` (etapa 4: a visão em lista já existe), `ComprasEntregasView.tsx`, `SolicitacaoCompra.tsx`.
**Dentro dela, de outras etapas:** Notas de entrada (21) e Mercado Livre (20) seguem como são hoje; a janela de receber é da Logística (12).
**Telas em que aparece:** Compras; as janelas de `ComprasFluxo.tsx` também em Minhas solicitações; `ComprasConferenciaTela.tsx` também em Notas de entrada, Logística e Contas a pagar.

**Fatias:** (1) requisições em Quadro, Lista e Tabela, a moldura com as abas e as janelas pequenas; (2) Mesa de Cotações, comparativo, senha, Resumo e as janelas do fluxo; (3) Fornecedores, conferência das notas, estoque comparado e as demandas do Compras. As três estão feitas; na fatia 3 cada botão, campo e coluna segue na mesma aba, na Tabela, e aparece também na ficha da Lista.

**Mudou de forma na fatia 1 (mesma condição):**

| antes | agora |
|---|---|
| cartões com o total e a contagem por status | contagem no alto de cada coluna, em cada grupo da Lista e no seletor de status |
| Tabela \| Kanban, Tabela de partida | Quadro \| Lista \| Tabela \| Demandas e histórico, lembrada na mesma chave do navegador e no endereço (`?ver=`) |
| painel "Esperando a sua aprovação" aberto | faixa com a contagem e as mais antigas; "Ver e decidir" abre a mesma lista |
| botões soltos do cartão (resumo, vínculo, acompanhamento) | menu ⋯ do cartão; clicar no cartão abre o Resumo |
| relatório, análises, demandas e movimentações em volta de todas as abas | visão Demandas e histórico, e embaixo da Tabela (ComprasQuadros.tsx) |
| "Mostrar Recebidos e descartados" | igual na Tabela; na Lista, grupos recolhidos |
| borda amarela da novidade | igual na Tabela; "Alterada desde que você viu" no cartão, na linha e no detalhe |
| coluna que rola depois de 5 cartões | a coluna rola na altura da tela |

**Consultas e gravações:** as mesmas; vínculo, recebidos e coletas só mudaram de arquivo (ComprasJanelas.tsx). A leitura das requisições ganhou um número de ordem: a resposta atrasada de outro status é descartada.

**Diferenças que a trava conta (fatia 1), todas só de mostrar:** `ehColeta`, `temEntrega` e `ehPedidoDeFaltaDeOp` aparecem mais vezes por causa do cartão, do detalhe e dos selos novos; `podeGerirCompras` aparece mais duas vezes, no contexto do detalhe e no item de menu do prazo de entrega, com a mesma condição do lápis da Tabela (quem gere o Compras e só em Comprado); `ehVisaoDoCompras` valida a visão que vem do endereço. Nenhuma consulta, gravação ou permissão mudou.

**Mudou de forma na fatia 2 (mesma condição):**

| antes | agora |
|---|---|
| janelas sem X, com os botões no fim do texto | X no cabeçalho e botões presos no pé, o principal primeiro; durante a gravação o X não fecha, e nas do fluxo ele pergunta antes de jogar fora o digitado |
| Mesa: o que foi pedido em cima das cotações | o que foi pedido ao lado; em tela estreita, antes |
| Resumo: tudo numa coluna, Imprimir e Fechar em cima | dados do pedido ao lado, Imprimir e Fechar no pé |
| Mesa com uma correção de cotação aberta: clicar fora fechava só a correção | clicar fora fecha a Mesa, perguntando se há algo digitado |
| prazo de entrega: descrição inteira do pedido | número e título (regra de 16/11/2026); os itens estão no Resumo |

**Mudou de forma na fatia 3 (mesma condição):**

| antes | agora |
|---|---|
| Fornecedores: tabela com lápis, desativar e reativar | a mesma na Tabela; na Lista, a ficha com o cadastro inteiro e os mesmos botões |
| "Nenhum fornecedor cadastrado ainda" também quando a leitura falhava | "Não foi possível ler: veja o aviso no alto" |
| Estoque comparado: só tabela, com quatro cartões que filtram | a mesma na Tabela; na Lista, os filtros com a contagem e o item ao lado |
| demandas do Compras: só tabela, INICIAR, OBS, CONCLUIR, PAUSAR, RESUMO | Lista ou Tabela, com busca, e os nomes dos outros setores; o número da OP abre a OP |
| janelas da conferência das notas e da tolerância | mesmos campos e botões na janela nova; gravando a tolerância, o X não fecha |

**Consultas, gravações e permissões da fatia 3:** as mesmas. `ehVisaoDaAba(` é novo (0 para 1): só valida Lista ou Tabela no endereço, não é permissão.

Feito sobre `origin/main` dc8929bb. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

**Travas, fatia 2 (a única diferença de quantidade):** `podeDescartarJanela(` passou de 3 para 4 porque o X, que as janelas do fluxo não tinham, faz a mesma pergunta do clique fora antes de jogar fora o que foi digitado. Nenhuma consulta, gravação ou permissão mudou.

## src/ComprasTab.tsx (317)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | SelectBusca "Escolha o fornecedor…" | ComprasTab.tsx:191 | sempre | ComprasTab.tsx:205 |
| botão ou clique | Botao: Cadastrar fornecedor [onClick={onCadastrarFornecedor}] | ComprasTab.tsx:192 | onCadastrarFornecedor | ComprasTab.tsx:206 |
| campo | CampoMoeda "Ex: 15,00" | ComprasTab.tsx:200 | !form.itens_cot | ComprasTab.tsx:214 |
| campo | input {form.quantidade} | ComprasTab.tsx:205 | !form.itens_cot | ComprasTab.tsx:219 |
| campo | input | ComprasTab.tsx:220 | form.itens_cot | ComprasTab.tsx:234 |
| campo | input "Qtd" | ComprasTab.tsx:223 | form.itens_cot E i.marcado | ComprasTab.tsx:219 |
| campo | CampoMoeda "Valor un." | ComprasTab.tsx:225 | form.itens_cot E i.marcado | ComprasTab.tsx:214 |
| botão ou clique | Botao: Desmarcar todos Marcar todos [onClick={()=>set('itens_cot', lista.map((i) => ({ ...i, marcado: !t…] | ComprasTab.tsx:230 | form.itens_cot | ComprasTab.tsx:244 |
| aba ou filtro | Chips {[{ id: 'gratis', rotulo: 'Grátis' }, { id: 'pago', rotulo: 'Pago' }]} | ComprasTab.tsx:240 | sempre | ComprasTab.tsx:254 |
| campo | CampoMoeda "Valor do frete" | ComprasTab.tsx:243 | form.frete_tipo === 'pago' | ComprasTab.tsx:214 |
| campo | CampoMoeda {form.outras_taxas} | ComprasTab.tsx:251 | sempre | ComprasTab.tsx:239 |
| campo | CampoMoeda {form.desconto_valor} | ComprasTab.tsx:255 | sempre | ComprasTab.tsx:239 |
| campo | input "Ex.: instalação, montagem, garantia estendida" | ComprasTab.tsx:263 | sempre | ComprasTab.tsx:277 |
| campo | CampoMoeda "Valor" | ComprasTab.tsx:265 | sempre | ComprasTab.tsx:239 |
| botão ou clique | Botao: "Remover serviço" [onClick={async ()=>{ if (!await confirmarRemocao('este serviço')) r…] | ComprasTab.tsx:267 | sempre | ComprasTab.tsx:281 |
| pergunta | 'este serviço' | ComprasTab.tsx:268 | sempre | ComprasTab.tsx:282 |
| botão ou clique | Botao: Serviço [onClick={()=>set('servicos', [...servicos, { descricao:'', valor:''…] | ComprasTab.tsx:271 | sempre | ComprasTab.tsx:206 |
| campo | input "Ex: 30/60 dias" | ComprasTab.tsx:277 | sempre | ComprasTab.tsx:291 |
| campo | input "Ex: 10 dias úteis" | ComprasTab.tsx:281 | sempre | ComprasTab.tsx:295 |
| campo | textarea "Ex.: proposta válida por 5 dias, frete por conta do fornecedor, marca ofertada…" | ComprasTab.tsx:287 | sempre | ComprasTab.tsx:301 |
| mensagem | 'Não foi possível ler a data de cada fornecedor (' + r.erro + '). Nada foi impresso; tente de novo.' | ComprasTab.tsx:415 | se r.erro | ComprasTab.tsx:429 |
| impressão ou planilha | imprimirComEntregas | ComprasTab.tsx:421 | sempre | ComprasTab.tsx:435 |
| mensagem | 'Não foi possível ler a data de cada fornecedor (' + datas.erro + '). Nada foi impresso; tente de novo.' | ComprasTab.tsx:473 | se datas.erro | ComprasTab.tsx:429 |
| mensagem | 'Não foi possível ler os dados da empresa que compra (' + perfis.erro + '). Nada foi impresso; tente de novo.' | ComprasTab.tsx:474 | se perfis.erro | ComprasTab.tsx:488 |
| mensagem | 'Não foi possível inserir a imagem: ' + erro | ComprasTab.tsx:574 | se erro \|\| !html | ComprasTab.tsx:588 |
| pergunta | 'URL do link:' | ComprasTab.tsx:607 | sempre | ComprasTab.tsx:621 |
| campo | input | ComprasTab.tsx:612 | sempre | ComprasTab.tsx:545 |
| botão ou clique | Botao: Salvar [onClick={salvarAgora}] | ComprasTab.tsx:618 | disabled={salvando} | ComprasTab.tsx:618 |
| botão ou clique | div: [onPaste={handlePaste}] | ComprasTab.tsx:622 | sempre | ComprasTab.tsx:642 |
| botão ou clique | Botao: ver menos ver mais [onClick={e => { e.stopPropagation(); setAberta(a => !a); }}] | ComprasTab.tsx:667 | longa | ComprasPecas.tsx:31 |
| botão ou clique | Botao: : [onClick={e => { e.stopPropagation(); abrirVinculo({ tipo: p.vinculo…] | ComprasTab.tsx:695 | p.vinculo_tipo | ComprasPecas.tsx:31 |
| botão ou clique | a: link [onClick={e => e.stopPropagation()}] | ComprasTab.tsx:702 | p.link_url | ComprasPecas.tsx:66 |
| mensagem | 'O link precisa começar com http:// ou https://' | ComprasTab.tsx:718 | se l && !/^https?:\/\//i.test(l) | ComprasJanelas.tsx:30 |
| mensagem | 'Não dá para vincular a requisição a ela mesma.' | ComprasTab.tsx:719 | se vinculo?.tipo === 'compra' && String(vinculo.id) === String(pedido.id) | ComprasJanelas.tsx:31 |
| mensagem | 'Erro ao salvar: ' + error.message | ComprasTab.tsx:727 | se error | ComprasJanelas.tsx:39 |
| botão ou clique | div: Vínculo e link — Vincular a um PV, OP, OS, outra compra ou OFI Link (opcional) Salvando... Salvar Cancel… | ComprasTab.tsx:731 | sempre | ComprasJanelas.tsx:45 |
| campo | VinculoPicker {vinculo} | ComprasTab.tsx:740 | sempre | ComprasJanelas.tsx:48 |
| campo | input "https://..." | ComprasTab.tsx:744 | sempre | ComprasJanelas.tsx:52 |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvar}] | ComprasTab.tsx:749 | disabled={salvando} | ComprasJanelas.tsx:3 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ComprasTab.tsx:750 | sempre | ComprasJanelas.tsx:44 |
| botão ou clique | div: Recebidos ( ) Fechar Pedido Descrição Fornecedor Recebido em Valor — Nada encontrado para " ". [onClick=… | ComprasTab.tsx:769 | sempre | ComprasJanelas.tsx:45 |
| campo | input "Buscar por número, OC, descrição, fornecedor ou OP" | ComprasTab.tsx:773 | sempre | ComprasJanelas.tsx:72 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ComprasTab.tsx:775 | sempre | ComprasJanelas.tsx:44 |
| coluna | Pedido | ComprasTab.tsx:781 | sempre | ComprasJanelas.tsx:76 |
| coluna | Descrição | ComprasTab.tsx:781 | sempre | ComprasJanelas.tsx:76 |
| coluna | Fornecedor | ComprasTab.tsx:781 | sempre | ComprasJanelas.tsx:76 |
| coluna | Recebido em | ComprasTab.tsx:782 | sempre | ComprasJanelas.tsx:77 |
| coluna | Valor | ComprasTab.tsx:782 | canVerValor | ComprasJanelas.tsx:77 |
| botão ou clique | tr: — [onClick={() => onAbrir(p)}] | ComprasTab.tsx:786 | sempre | ComprasJanelas.tsx:81 |
| aviso ou selo | <SeloOrigemCompra p={p} /> | ComprasTab.tsx:791 | sempre | ComprasJanelas.tsx:85 |
| pergunta | `Registrar a coleta de ${g.itens.length} compra(s) como feita hoje?` | ComprasTab.tsx:854 | sempre | ComprasJanelas.tsx:146 |
| botão ou clique | div: Coletas pelo Compras ` (${lista.length})` Compras com coleta marcada que ainda não foram buscadas, por d… | ComprasTab.tsx:859 | sempre | ComprasJanelas.tsx:45 |
| aviso ou selo | Não foi possível ler as coletas ( ). Isso não quer dizer que não haja coleta marcada. | ComprasTab.tsx:864 | erro | ComprasJanelas.tsx:153 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(n => n + 1)}] | ComprasTab.tsx:864 | erro | ComprasJanelas.tsx:153 |
| aviso ou selo | hoje | ComprasTab.tsx:872 | NÃO (lista === null) E NÃO (lista.length === 0 && !erro) E g.dia === hoje | ComprasJanelas.tsx:161 |
| aviso ou selo | atrasada · d | ComprasTab.tsx:873 | NÃO (lista === null) E NÃO (lista.length === 0 && !erro) E atras | ComprasJanelas.tsx:161 |
| botão ou clique | Botao: Todas coletadas hoje [onClick={() => registrarTodas(g)}] | ComprasTab.tsx:875 | NÃO (lista === null) E NÃO (lista.length === 0 && !erro) E g.dia <= hoje && g.itens.length > 1 E disabled={ocupado} | ComprasJanelas.tsx:164 |
| campo | input {`Dia em que ${p.numero_pedido} foi coletada`} | ComprasTab.tsx:884 | NÃO (lista === null) E NÃO (lista.length === 0 && !erro) | ComprasJanelas.tsx:173 |
| botão ou clique | Botao: Registrar coleta [onClick={() => registrar(p, dias_[p.id] ?? hoje)}] | ComprasTab.tsx:886 | NÃO (lista === null) E NÃO (lista.length === 0 && !erro) E disabled={ocupado} | ComprasJanelas.tsx:175 |
| botão ou clique | Botao: Mudar o dia [onClick={() => onMudarDia(p)}] | ComprasTab.tsx:887 | NÃO (lista === null) E NÃO (lista.length === 0 && !erro) E disabled={ocupado} | ComprasJanelas.tsx:164 |
| botão ou clique | Botao: Abrir [onClick={() => onAbrir(p)}] | ComprasTab.tsx:888 | NÃO (lista === null) E NÃO (lista.length === 0 && !erro) | ComprasJanelas.tsx:83 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ComprasTab.tsx:895 | sempre | ComprasJanelas.tsx:44 |
| botão ou clique | Botao: Alterar datas de entrega Alterar o dia Alterar a data [onClick={() => onAlterarPrazo(linhasEntregas)}] | ComprasTab.tsx:929 | !!onAlterarPrazo && entregasLidas && podeGerirCompras(currentUser) && abertasDoPedido(entregasResumo).length > 0 | ComprasTab.tsx:685 |
| botão ou clique | div: Resumo — (antes ) — Imprimir Fechar Não foi possível ler ; . Isso não quer dizer que não haja. Cotações … | ComprasTab.tsx:939 | sempre | ComprasTab.tsx:824 |
| aviso ou selo | — | ComprasTab.tsx:945 | sempre | ComprasTab.tsx:695 |
| aviso ou selo | <SeloOrigemCompra p={p} grande /> | ComprasTab.tsx:947 | sempre | ComprasTab.tsx:695 |
| botão ou clique | Botao: Imprimir [onClick={() => imprimirSolicitacao(p)}] | ComprasTab.tsx:950 | sempre | ComprasTab.tsx:696 |
| impressão ou planilha | imprimirSolicitacao | ComprasTab.tsx:950 | sempre | ComprasTab.tsx:696 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ComprasTab.tsx:951 | sempre | ComprasTab.tsx:696 |
| aviso ou selo | Não foi possível ler ; . Isso não quer dizer que não haja. | ComprasTab.tsx:981 | errosLeitura.length > 0 | ComprasTab.tsx:725 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(n => n + 1)}] | ComprasTab.tsx:981 | errosLeitura.length > 0 | ComprasTab.tsx:725 |
| link | "Anexo da cotação" | ComprasTab.tsx:994 | NÃO (cotacoes === null) E NÃO (cotacoes.length === 0) E c.anexo_url | ComprasTab.tsx:738 |
| aviso ou selo | Não foi possível ler as alçadas pendentes ( ). As compras que esperam só por uma alçada podem não aparecer aq… | ComprasTab.tsx:1048 | erroAlcadas | ComprasTab.tsx:792 |
| botão ou clique | Botao: Abrir e decidir [onClick={() => onAbrir(p)}] | ComprasTab.tsx:1092 | sempre | ComprasTab.tsx:830 |
| mensagem | 'Não foi possível reler a data do pedido: ' + error.message + '. Feche e abra o resumo de novo.' | ComprasTab.tsx:1190 | se error | ComprasTab.tsx:929 |
| mensagem | 'Não foi possível salvar o prazo: ' + r.erro | ComprasTab.tsx:1198 | se r.erro | ComprasTab.tsx:937 |
| link e endereço | useAbaNoEndereco({ tela: 'compras' }) | ComprasTab.tsx:1224 | sempre | ComprasTab.tsx:963 |
| atualização periódica | intervaloVisivel(()=>load(true), 30000) | ComprasTab.tsx:1277 | sempre | ComprasTab.tsx:1014 |
| chega de fora | pend = window.__acnDeepLink | ComprasTab.tsx:1291 | sempre | ComprasTab.tsx:1028 |
| chega de fora | window.__acnDeepLink = null | ComprasTab.tsx:1293 | sempre | ComprasTab.tsx:1030 |
| chega de fora | 'acn:abrir-registro' | ComprasTab.tsx:1298 | sempre | ComprasTab.tsx:1035 |
| link e endereço | useRegistroNoEndereco({ tela: 'compras', tipo: 'pedido', rotulo: 'o pedido de compra', aberto: modalCotacoes?… | ComprasTab.tsx:1306 | sempre | ComprasTab.tsx:1043 |
| mensagem | 'Selecione um centro de custo.' | ComprasTab.tsx:1371 | se centroTipo === 'custom' E se !centroCustom | ComprasTab.tsx:1124 |
| mensagem | 'Não foi possível salvar o centro de custo: ' + erroCentro.message | ComprasTab.tsx:1378 | se centroTipo === 'custom' E se erroCentro | ComprasTab.tsx:1115 |
| mensagem | 'Selecione uma OP.' | ComprasTab.tsx:1384 | se centroTipo === 'op' E se !opSelecionada | ComprasTab.tsx:1124 |
| mensagem | 'Informe o centro de custo.' | ComprasTab.tsx:1387 | se !centroLivre.trim() | ComprasTab.tsx:1124 |
| mensagem | 'Não foi possível salvar o centro de custo: ' + erroCentroTxt.message | ComprasTab.tsx:1392 | se erroCentroTxt | ComprasTab.tsx:1129 |
| mensagem | 'Selecione um departamento.' | ComprasTab.tsx:1404 | se !departamentoSelecionado | ComprasTab.tsx:1141 |
| mensagem | 'Não foi possível salvar o departamento: ' + erroDep.message | ComprasTab.tsx:1409 | se erroDep | ComprasTab.tsx:1146 |
| mensagem | gestor ? 'Só dá para devolver ao solicitante antes da compra (até "Aprovado").' : 'Só Compras, gerentes ou ad… | ComprasTab.tsx:1513 | se destino === DEVOLVIDA E se !podeDevolverAoSolicitante(p, gestor) | ComprasTab.tsx:1255 |
| mensagem | 'Este pedido está com o solicitante para corrigir. Só o Compras pode retomá-lo antes.' | ComprasTab.tsx:1517 | se atual === DEVOLVIDA E se !gestor | ComprasTab.tsx:1259 |
| mensagem | 'Uma compra já recebida não pode ser descartada.' | ComprasTab.tsx:1521 | se destino === DESCARTADA E se atual === 'Recebido' | ComprasTab.tsx:1263 |
| mensagem | 'Só Compras, gerentes, administradores ou quem solicitou podem descartar.' | ComprasTab.tsx:1522 | se destino === DESCARTADA E se !gestor && !ehSolicitante(p, currentUser) | ComprasTab.tsx:1264 |
| mensagem | 'Esta solicitação já foi comprada: quem solicitou não cancela mais por aqui. Fale com o Compras.' | ComprasTab.tsx:1523 | se destino === DESCARTADA E se !podeCancelarPedido(p, gestor, ehSolicitante(p, currentUser)) | ComprasTab.tsx:1265 |
| mensagem | 'Só Compras, gerentes ou administradores podem reativar uma requisição.' | ComprasTab.tsx:1527 | se atual === DESCARTADA E se !gestor | ComprasTab.tsx:1269 |
| mensagem | 'Só Compras, gerentes ou administradores podem voltar a etapa.' | ComprasTab.tsx:1532 | se iD < iA E se !gestor | ComprasTab.tsx:1274 |
| mensagem | `Volte uma etapa por vez: de "${atual}" a etapa anterior é "${ETAPA_ANTERIOR[atual]}".` | ComprasTab.tsx:1533 | se iD < iA E se ETAPA_ANTERIOR[atual] !== destino | ComprasTab.tsx:1275 |
| mensagem | 'Só Compras, gerentes ou administradores iniciam a cotação.' | ComprasTab.tsx:1538 | se atual === 'Pendente' && destino === 'Em Andamento' E se !gestor | ComprasTab.tsx:1280 |
| mensagem | 'Só Compras, gerentes ou administradores enviam para aprovação.' | ComprasTab.tsx:1545 | se atual === 'Em Andamento' && destino === 'Aguardando Aprovação' E se !gestor | ComprasTab.tsx:1287 |
| mensagem | 'Só Compras, gerentes ou administradores confirmam a compra.' | ComprasTab.tsx:1556 | se atual === 'Aprovado' && destino === 'Comprado' E se !gestor | ComprasTab.tsx:1298 |
| mensagem | 'O recebimento é registrado por Compras, Almoxarifado, gerentes ou administradores.' | ComprasTab.tsx:1561 | se atual === 'Comprado' && destino === 'Recebido' E se !gestor && currentUser?.perfil !== 'Almoxarifado' | ComprasTab.tsx:1303 |
| mensagem | `Avance uma etapa por vez: depois de "${atual}" vem "${PROXIMA_ETAPA[atual] \|\| '—'}".` | ComprasTab.tsx:1564 | sempre | ComprasTab.tsx:1306 |
| mensagem | t | ComprasTab.tsx:1566 | sempre | ComprasTab.tsx:1308 |
| mensagem | 'Não foi possível conferir as cotações do pedido: ' + erroCont.message | ComprasTab.tsx:1573 | se erroCont | ComprasTab.tsx:1315 |
| mensagem | 'Lance pelo menos uma cotação antes de enviar para aprovação — sem cotação não há o que aprovar.' | ComprasTab.tsx:1575 | se !count | ComprasTab.tsx:1317 |
| mensagem | 'Não foi possível enviar para aprovação: ' + error.message | ComprasTab.tsx:1581 | se error | ComprasTab.tsx:1323 |
| mensagem | 'A mesa não conseguiu ler ' + erroMesa + '. Feche e abra a mesa de novo antes de lançar cotação.' | ComprasTab.tsx:1641 | se erroMesa | ComprasTab.tsx:1383 |
| mensagem | novaCotacao.itens_cot ? 'Escolha o fornecedor cadastrado (se ele não está na lista, cadastre-o antes), marque… | ComprasTab.tsx:1643 | se !cotacaoValida(novaCotacao) | ComprasTab.tsx:1385 |
| mensagem | `Anexo muito grande (${(novoAnexoCotacao.size/1024/1024).toFixed(1)} MB). O limite é 10 MB.` | ComprasTab.tsx:1648 | se novoAnexoCotacao && novoAnexoCotacao.size > 10 * 1024 * 1024 | ComprasTab.tsx:1390 |
| mensagem | naLista.erro | ComprasTab.tsx:1653 | se 'erro' in naLista | ComprasTab.tsx:1546 |
| mensagem | `Esta cotação aponta itens que não batem com a lista do pedido: ${fraseDosProblemas(foraDaLista)}. Nada foi g… | ComprasTab.tsx:1655 | se foraDaLista.length | ComprasTab.tsx:1397 |
| mensagem | 'Erro ao enviar anexo: ' + res.error | ComprasTab.tsx:1660 | se novoAnexoCotacao E se res.error | ComprasTab.tsx:1402 |
| mensagem | 'Erro ao salvar cotação: ' + error.message | ComprasTab.tsx:1672 | se error | ComprasTab.tsx:1512 |
| mensagem | 'A cotação foi salva, mas a aprovação do departamento NÃO foi criada: ' + resDep.erro + '\n\nAvise quem aprov… | ComprasTab.tsx:1678 | se cotacoes.length === 0 && modalCotacoes.departamento_id E se resDep.erro | ComprasTab.tsx:1420 |
| mensagem | 'A cotação foi salva e a aprovação do departamento foi criada, mas o aviso aos aprovadores não saiu. Avise-os… | ComprasTab.tsx:1679 | se cotacoes.length === 0 && modalCotacoes.departamento_id E se resDep.avisoFalhou | ComprasTab.tsx:1421 |
| mensagem | 'Esta cotação já foi escolhida para alguns itens. Desfaça a escolha dela antes de remover.' | ComprasTab.tsx:1747 | se vencedoras.some((v) => v.cotacao_id === id) | ComprasTab.tsx:1489 |
| mensagem | 'Esta é a cotação vencedora de uma compra já aprovada/comprada — use "Editar" para corrigir o valor em vez de… | ComprasTab.tsx:1752 | se id === vencedoraId && ['Aprovado','Comprado'].includes(modalCotacoes?.status_compra ?? '') | ComprasTab.tsx:1494 |
| pergunta | 'Remover esta cotação?' | ComprasTab.tsx:1755 | sempre | ComprasTab.tsx:1508 |
| mensagem | 'Não foi possível remover a cotação: ' + erroExc.message | ComprasTab.tsx:1757 | se erroExc | ComprasTab.tsx:1499 |
| mensagem | 'Todos os itens já têm vencedora e a compra foi enviada para aprovação. Para trocar, volte a demanda para "Em… | ComprasTab.tsx:1765 | se vencedoraId | ComprasTab.tsx:1507 |
| pergunta | `Desfazer a escolha da cotação de ${c.fornecedor_nome}? Os itens dela voltam a ficar sem vencedora.` | ComprasTab.tsx:1766 | sempre | ComprasTab.tsx:1508 |
| mensagem | AVISO_SEM_VALORES | ComprasTab.tsx:1768 | se vencedorasSemValor({ vencedoras: nova }) | ComprasTab.tsx:1510 |
| mensagem | 'Não foi possível desfazer a escolha: ' + error.message | ComprasTab.tsx:1770 | se error | ComprasTab.tsx:1512 |
| mensagem | `Esta cotação foi lançada para itens que não batem com a lista do pedido: ${fraseDosProblemas(foraDaLista)}. … | ComprasTab.tsx:1780 | se foraDaLista.length | ComprasTab.tsx:1548 |
| mensagem | editCotacaoForm.itens_cot ? 'Escolha o fornecedor cadastrado (se ele não está na lista, cadastre-o antes), ma… | ComprasTab.tsx:1791 | se !cotacaoValida(editCotacaoForm) | ComprasTab.tsx:1533 |
| mensagem | AVISO_SEM_VALORES | ComprasTab.tsx:1796 | se comoVencedora && vencedorasSemValor({ vencedoras }) | ComprasTab.tsx:1538 |
| mensagem | 'Esta cotação já foi escolhida para estes itens. Desfaça a escolha dela antes de desmarcar um deles (os preço… | ComprasTab.tsx:1800 | se comoVencedora && editCotacaoForm.itens_cot E se comoVencedora.itens.some((ix: number) => !marcados.includes(ix)) | ComprasTab.tsx:1542 |
| mensagem | naLista.erro | ComprasTab.tsx:1804 | se 'erro' in naLista | ComprasTab.tsx:1546 |
| mensagem | `Esta cotação foi lançada para itens que não batem com a lista do pedido: ${fraseDosProblemas(foraDaLista)}. … | ComprasTab.tsx:1806 | se foraDaLista.length | ComprasTab.tsx:1548 |
| mensagem | 'Erro ao salvar correção: ' + error.message | ComprasTab.tsx:1811 | se error | ComprasTab.tsx:1553 |
| mensagem | 'A cotação foi corrigida, mas o VALOR DO PEDIDO (que o Financeiro lê) não foi atualizado: ' + erroLista.messa… | ComprasTab.tsx:1821 | se comoVencedora && novoValorTotal != null E se erroLista | ComprasTab.tsx:1568 |
| mensagem | 'A cotação foi corrigida, mas o VALOR DO PEDIDO (que o Financeiro lê) não foi atualizado: ' + erroValor.messa… | ComprasTab.tsx:1826 | se c.id === vencedoraId && novoValorTotal != null && novoValorTotal !== c.valor E se erroValor | ComprasTab.tsx:1568 |
| mensagem | erroDaEmpresaObrigatoria(empresa, 'que compra') \|\| 'Escolha a empresa que compra.' | ComprasTab.tsx:2032 | se !quemCompra | ComprasTab.tsx:1774 |
| mensagem | `A cotação vencedora de ${vencedorasFora.map((v) => v.fornecedor).join(' e ')} aponta itens que não estão na … | ComprasTab.tsx:2035 | se vencedorasFora.length | ComprasTab.tsx:1777 |
| mensagem | 'Erro ao confirmar compra: ' + error.message | ComprasTab.tsx:2049 | se error | ComprasTab.tsx:1823 |
| mensagem | 'A compra foi confirmada, mas a forma de pagamento NÃO foi gravada:\n' + semPagamento.join('\n') + '\n\nInfor… | ComprasTab.tsx:2066 | se semPagamento.length | ComprasTab.tsx:1808 |
| mensagem | 'A compra foi confirmada, mas a data de cada fornecedor NÃO foi gravada (' + erroEntregas + '). O pedido fico… | ComprasTab.tsx:2067 | se erroEntregas | ComprasTab.tsx:1809 |
| mensagem | 'A compra foi confirmada, mas a demanda de acompanhamento em "Compras — Demandas" NÃO foi criada: ' + erroDem… | ComprasTab.tsx:2068 | se erroDemanda | ComprasTab.tsx:1810 |
| mensagem | 'Não foi possível registrar a coleta: informe o dia em que a mercadoria foi buscada (não pode ser no futuro).' | ComprasTab.tsx:2078 | se !dia \|\| dia > hoje | ComprasTab.tsx:1820 |
| mensagem | 'Não foi possível registrar a coleta: ' + error.message | ComprasTab.tsx:2081 | se error | ComprasTab.tsx:1824 |
| mensagem | 'Não foi possível registrar a coleta: a compra já foi coletada ou mudou de situação. A lista foi atualizada.' | ComprasTab.tsx:2082 | se !data?.length | ComprasTab.tsx:1824 |
| mensagem | 'A mesa não conseguiu ler ' + erroMesa + '. Feche e abra a mesa de novo antes de aprovar.' | ComprasTab.tsx:2105 | se erroMesa | ComprasTab.tsx:1929 |
| mensagem | 'Aprovação NÃO concluída: ' + res.erro | ComprasTab.tsx:2109 | se res.erro | ComprasTab.tsx:1851 |
| mensagem | 'Aprovado, mas o aviso ao próximo nível de aprovação não saiu. Avise quem aprova diretamente.' | ComprasTab.tsx:2110 | se res.avisoFalhou | ComprasTab.tsx:1852 |
| mensagem | 'A mesa não conseguiu ler ' + erroMesa + '. Feche e abra a mesa de novo antes de devolver.' | ComprasTab.tsx:2117 | se erroMesa | ComprasTab.tsx:1859 |
| mensagem | 'Você não tem autorização para rejeitar este pedido. Aguardando: ' + (quem \|\| '—') | ComprasTab.tsx:2124 | se !souAprovadorPara(nivelAtivo) | ComprasTab.tsx:1866 |
| pergunta | 'Não aprovar e devolver para refazer a cotação.\nMotivo:' | ComprasTab.tsx:2127 | sempre | ComprasTab.tsx:1869 |
| mensagem | 'Informe o motivo.' | ComprasTab.tsx:2129 | se !motivo.trim() | ComprasTab.tsx:1871 |
| mensagem | 'Não foi possível registrar a rejeição: ' + erroRej.message | ComprasTab.tsx:2143 | se erroRej | ComprasTab.tsx:1885 |
| mensagem | 'Não foi possível devolver o pedido: ' + erroCanc.message + (voltou ? '\n\nA aprovação voltou a ficar pendent… | ComprasTab.tsx:2153 | se erroCanc | ComprasTab.tsx:1906 |
| mensagem | 'Não foi possível devolver o pedido para "Em Andamento": ' + erroVoltar.message + (voltou ? '\n\nA aprovação … | ComprasTab.tsx:2164 | se erroVoltar | ComprasTab.tsx:1906 |
| mensagem | `Esta cotação não pode ser aprovada: ela aponta itens que não batem com a lista do pedido (${fraseDosProblema… | ComprasTab.tsx:2186 | se foraDaLista.length | ComprasTab.tsx:1928 |
| mensagem | 'A mesa não conseguiu ler ' + erroMesa + '. Feche e abra a mesa de novo antes de aprovar.' | ComprasTab.tsx:2187 | se erroMesa | ComprasTab.tsx:1929 |
| mensagem | 'Você não tem autorização para aprovar compra.\n\nQuem aprova: ' + nomesAprovadores() | ComprasTab.tsx:2194 | se pendencia && !souAprovadorPara(pendencia) | ComprasTab.tsx:1936 |
| mensagem | `Os itens sem cotação foram separados no pedido ${divisao.novo_numero} (em Pendente, para cotar).` | ComprasTab.tsx:2340 | se divisao | ComprasTab.tsx:2082 |
| mensagem | 'Aprovado/enviado para aprovação, mas o aviso aos aprovadores não saiu. Avise quem aprova diretamente.' | ComprasTab.tsx:2342 | se avisoFalhou | ComprasTab.tsx:2084 |
| mensagem | 'Informe a data prometida.' | ComprasTab.tsx:2354 | se !prazoPromData | ComprasTab.tsx:2096 |
| mensagem | 'Erro: ' + error.message | ComprasTab.tsx:2361 | se error | ComprasTab.tsx:2103 |
| mensagem | 'Erro: ' + error.message | ComprasTab.tsx:2392 | sempre | ComprasTab.tsx:2134 |
| item de menu | 'Editar solicitação' | ComprasTab.tsx:2400 | oculto=!podeEditarSolicitacao(p, currentUser) | ComprasTab.tsx:2142 |
| item de menu | `Avançar para ${PROXIMA_ETAPA[st] \|\| ''}` | ComprasTab.tsx:2401 | oculto=!PROXIMA_ETAPA[st] \|\| !(gestor \|\| (st === 'Comprado' && currentUser?.perfil === 'Almoxarifado')) | ComprasTab.tsx:2148 |
| item de menu | `Voltar para ${ETAPA_ANTERIOR[st] \|\| ''} (reprocesso)` | ComprasTab.tsx:2403 | oculto=!ETAPA_ANTERIOR[st] \|\| !gestor | ComprasTab.tsx:2145 |
| item de menu | 'Reativar' | ComprasTab.tsx:2404 | oculto=st !== DESCARTADA \|\| !gestor | ComprasTab.tsx:2146 |
| item de menu | 'Devolver ao solicitante' | ComprasTab.tsx:2405 | oculto=!podeDevolverAoSolicitante(p, gestor) | ComprasTab.tsx:2147 |
| item de menu | 'Retomar sem correção' | ComprasTab.tsx:2406 | oculto=st !== DEVOLVIDA \|\| !gestor | ComprasTab.tsx:2148 |
| item de menu | 'Cancelar um item' | ComprasTab.tsx:2407 | oculto=!podeCancelarItem(p, gestor, ehSolicitante(p, currentUser)) | ComprasTab.tsx:2149 |
| item de menu | gestor ? 'Descartar' : 'Cancelar solicitação' | ComprasTab.tsx:2408 | oculto=!podeCancelarPedido(p, gestor, ehSolicitante(p, currentUser)) | ComprasTab.tsx:2150 |
| aviso ou selo | <SeloOrigemCompra p={p} /> | ComprasTab.tsx:2443 | sempre | ComprasTab.tsx:2223 |
| botão ou clique | Botao: [onClick={async () => { const { data, error: erroOp } = await supaba…] | ComprasTab.tsx:2447 | p.opl | ComprasTab.tsx:2227 |
| mensagem | `Não foi possível procurar a OP ${p.opl}: ${erroOp.message}` | ComprasTab.tsx:2449 | p.opl E se erroOp | ComprasTab.tsx:2157 |
| mensagem | `OP ${p.opl} não encontrada no cadastro.` | ComprasTab.tsx:2450 | p.opl E se !data | ComprasTab.tsx:2158 |
| botão ou clique | Botao: Proposta [onClick={()=>abrirVinculo({ tipo:'pv', id:p.oportunidade_id ?? '', …] | ComprasTab.tsx:2458 | p.oportunidade_id | ComprasTab.tsx:2227 |
| botão ou clique | Botao: "Alterar centro de custo" [onClick={()=>abrirModalCentro(p)}] | ComprasTab.tsx:2488 | p.centro_custo | ComprasTab.tsx:2263 |
| botão ou clique | Botao: Definir [onClick={()=>abrirModalCentro(p)}] | ComprasTab.tsx:2491 | NÃO (p.centro_custo) | ComprasTab.tsx:2263 |
| botão ou clique | Botao: "Alterar departamento" [onClick={()=>abrirModalDepartamento(p)}] | ComprasTab.tsx:2504 | dep | ComprasTab.tsx:2279 |
| botão ou clique | Botao: Definir [onClick={()=>abrirModalDepartamento(p)}] | ComprasTab.tsx:2507 | NÃO (dep) | ComprasTab.tsx:2279 |
| campo | input {row.prazo} | ComprasTab.tsx:2515 | isEM | ComprasTab.tsx:2290 |
| aviso ou selo | Coletado Coleta | ComprasTab.tsx:2522 | NÃO (isEM) E ehColeta(p) | ComprasTab.tsx:2297 |
| botão ou clique | Botao: "Alterar o prazo de entrega" [onClick={()=>setModalPrazoEntrega({ p })}] | ComprasTab.tsx:2524 | NÃO (isEM) E podeGerirCompras(currentUser) && p.status_compra === 'Comprado' | ComprasTab.tsx:2282 |
| botão ou clique | Botao: "Alterar prazo prometido" [onClick={()=>abrirModalPrazoProm(p)}] | ComprasTab.tsx:2540 | p.prazo_prometido_entrega | ComprasTab.tsx:2299 |
| botão ou clique | Botao: Definir [onClick={()=>abrirModalPrazoProm(p)}] | ComprasTab.tsx:2543 | NÃO (p.prazo_prometido_entrega) | ComprasTab.tsx:2299 |
| aviso ou selo | — | ComprasTab.tsx:2548 | sempre | ComprasTab.tsx:2323 |
| aviso ou selo | Reprocesso nº | ComprasTab.tsx:2549 | p.reprocessos > 0 | ComprasTab.tsx:2324 |
| aviso ou selo | Corrigido | ComprasTab.tsx:2552 | temMarcaDeCorrigido(p) | ComprasTab.tsx:2327 |
| aviso ou selo | <SeloDaEmpresa empresa={p.empresa} prefixo="Quem compra:" /> | ComprasTab.tsx:2558 | p.numero_oc | ComprasTab.tsx:2333 |
| botão ou clique | Botao: Iniciar [onClick={()=>avancarStatus(p)}] | ComprasTab.tsx:2567 | p.status_compra==='Pendente' | ComprasTab.tsx:2318 |
| botão ou clique | Botao: Cotações ✓ [onClick={()=>abrirModalCotacoes(p)}] | ComprasTab.tsx:2572 | isEM | ComprasTab.tsx:2318 |
| botão ou clique | Botao: Ver Aprovação [onClick={()=>abrirModalCotacoes(p)}] | ComprasTab.tsx:2579 | isAguardandoAprovacao | ComprasTab.tsx:2342 |
| botão ou clique | Botao: Confirmar Compra [onClick={()=>abrirFluxo('confirmar', p)}] | ComprasTab.tsx:2586 | isAprovado | ComprasTab.tsx:2342 |
| botão ou clique | Botao: Ver/Corrigir Cotações [onClick={()=>abrirModalCotacoes(p)}] | ComprasTab.tsx:2595 | ['Aprovado','Comprado'].includes(p.status_compra ?? '') | ComprasTab.tsx:2370 |
| botão ou clique | Botao: Aguardando coleta [onClick={()=>setModalColetas(true)}] | ComprasTab.tsx:2602 | p.status_compra==='Comprado' E aguardandoColeta(p) | ComprasTab.tsx:2377 |
| botão ou clique | Botao: Resumo [onClick={()=>setModalResumo(p)}] | ComprasTab.tsx:2612 | sempre | ComprasTab.tsx:2386 |
| botão ou clique | Botao: "Vínculo e link" [onClick={()=>setModalVinculo(p)}] | ComprasTab.tsx:2617 | sempre | ComprasTab.tsx:2392 |
| botão ou clique | Botao: "Acompanhamento" [onClick={()=>setModalAcomp(p)}] | ComprasTab.tsx:2621 | sempre | ComprasTab.tsx:2377 |
| botão ou clique | Botao: "Observações" [onClick={()=>{setModalObs(p);setObsTexto('');}}] | ComprasTab.tsx:2624 | sempre | ComprasTab.tsx:2377 |
| botão ou clique | Botao: "Imprimir" [onClick={()=>imprimirSolicitacao(p)}] | ComprasTab.tsx:2628 | sempre | ComprasTab.tsx:2377 |
| impressão ou planilha | imprimirSolicitacao | ComprasTab.tsx:2628 | sempre | ComprasTab.tsx:2377 |
| menu | "Etapa, edição e descarte" | ComprasTab.tsx:2629 | sempre | ComprasTab.tsx:2404 |
| botão ou clique | Botao: OC [onClick={()=>imprimirOrdemCompra(p)}] | ComprasTab.tsx:2633 | p.numero_oc | ComprasTab.tsx:2408 |
| impressão ou planilha | imprimirOrdemCompra | ComprasTab.tsx:2633 | p.numero_oc | ComprasTab.tsx:2408 |
| aba ou filtro | Abas {[{ id: 'pedidos', rotulo: 'Requisições' }, { id: 'fornecedores', rotulo: 'Fornecedores', contagem: forn… | ComprasTab.tsx:2642 | sempre | ComprasTab.tsx:2417 |
| botão ou clique | Botao: Centros de Custo [onClick={()=>setModalGerCentros(true)}] | ComprasTab.tsx:2685 | sempre | ComprasTab.tsx:2442 |
| botão ou clique | Botao: Coletas ` (${qtdColetas})` [onClick={()=>setModalColetas(true)}] | ComprasTab.tsx:2686 | sempre | ComprasTab.tsx:2441 |
| campo | input "Buscar em qualquer informação…" | ComprasTab.tsx:2691 | sempre | ComprasTab.tsx:2445 |
| campo | select "Ordenar por" | ComprasTab.tsx:2694 | sempre | ComprasTab.tsx:2451 |
| aba ou filtro | Chips {[{ id:'tabela', rotulo:'Tabela', icone: mdiTableLarge }, { id:'kanban', rotulo:'Kanban', icone: mdiVie… | ComprasTab.tsx:2697 | sempre | ComprasTab.tsx:2454 |
| campo | select "Status" | ComprasTab.tsx:2699 | sempre | ComprasTab.tsx:2447 |
| botão ou clique | PainelEsperandoMinhaAprovacao: [onAbrir={abrirModalCotacoes}] | ComprasTab.tsx:2708 | esperando !== null && podeAprovarCompra(currentUser) | ComprasTab.tsx:2465 |
| aviso ou selo | Não foi possível ler: ; . Isso não quer dizer que não haja — e sem as alçadas e os aprovadores lidos, a aprov… | ComprasTab.tsx:2728 | erroConfig.length > 0 | ComprasTab.tsx:2470 |
| botão ou clique | Botao: Tentar de novo [onClick={recarregarConfig}] | ComprasTab.tsx:2728 | erroConfig.length > 0 | ComprasTab.tsx:2470 |
| aviso ou selo | Não foi possível ler a data de cada fornecedor ( ). Até ler, o pedido com mais de um fornecedor pode aparecer… | ComprasTab.tsx:2733 | erroEntregas | ComprasTab.tsx:2475 |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ComprasTab.tsx:2733 | erroEntregas | ComprasTab.tsx:2475 |
| aviso ou selo | Erro ao carregar dados: . Isso não quer dizer que não haja requisição ; a lista abaixo é a da última leitura … | ComprasTab.tsx:2738 | queryError | ComprasTab.tsx:2480 |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ComprasTab.tsx:2738 | queryError | ComprasTab.tsx:2480 |
| arrastar | div: Ver todos os recebidos ( ) [onDragOver={e => { if (!arrastando) return; e.preventDefault(); if (co… onDr… | ComprasTab.tsx:2761 | !loading && pedidos.length > 0 && visao === 'kanban' | ComprasTab.tsx:2505 |
| arrastar | div: Qtd ` · ${p.fornecedor}` ` · OP ${p.opl}` Reprocesso nº Corrigido pelo solicitante Mover para… Coletado … | ComprasTab.tsx:2772 | !loading && pedidos.length > 0 && visao === 'kanban' | ComprasTab.tsx:2511 |
| aviso ou selo | <SeloOrigemCompra p={p} /> | ComprasTab.tsx:2786 | !loading && pedidos.length > 0 && visao === 'kanban' | ComprasTab.tsx:2223 |
| aviso ou selo | Reprocesso nº | ComprasTab.tsx:2790 | !loading && pedidos.length > 0 && visao === 'kanban' E (p.reprocessos > 0 \|\| p.status_compra === DESCARTADA \|\| p.status_compra === DEVOLVIDA \|\| temMarcaDeCorrigido(p)) E p.reprocessos > 0 | ComprasTab.tsx:2324 |
| aviso ou selo | Corrigido pelo solicitante | ComprasTab.tsx:2791 | !loading && pedidos.length > 0 && visao === 'kanban' E (p.reprocessos > 0 \|\| p.status_compra === DESCARTADA \|\| p.status_compra === DEVOLVIDA \|\| temMarcaDeCorrigido(p)) E temMarcaDeCorrigido(p) | ComprasTab.tsx:2327 |
| campo | select "Mover para outra etapa" | ComprasTab.tsx:2797 | !loading && pedidos.length > 0 && visao === 'kanban' E celular | ComprasTab.tsx:2515 |
| aviso ou selo | Coletado Coleta | ComprasTab.tsx:2807 | !loading && pedidos.length > 0 && visao === 'kanban' E ehColeta(p) | ComprasTab.tsx:2297 |
| botão ou clique | Botao: Iniciar [onClick={()=>avancarStatus(p)}] | ComprasTab.tsx:2810 | !loading && pedidos.length > 0 && visao === 'kanban' E p.status_compra==='Pendente' | ComprasTab.tsx:2455 |
| botão ou clique | Botao: Cotações ✓ [onClick={()=>abrirModalCotacoes(p)}] | ComprasTab.tsx:2811 | !loading && pedidos.length > 0 && visao === 'kanban' E p.status_compra==='Em Andamento' | ComprasTab.tsx:2455 |
| botão ou clique | Botao: Aprovação [onClick={()=>abrirModalCotacoes(p)}] | ComprasTab.tsx:2812 | !loading && pedidos.length > 0 && visao === 'kanban' E p.status_compra==='Aguardando Aprovação' | ComprasTab.tsx:2455 |
| botão ou clique | Botao: Confirmar [onClick={()=>abrirFluxo('confirmar', p)}] | ComprasTab.tsx:2813 | !loading && pedidos.length > 0 && visao === 'kanban' E p.status_compra==='Aprovado' | ComprasTab.tsx:2455 |
| botão ou clique | Botao: "Abrir resumo" [onClick={()=>setModalResumo(p)}] | ComprasTab.tsx:2814 | !loading && pedidos.length > 0 && visao === 'kanban' | ComprasTab.tsx:2505 |
| botão ou clique | Botao: "Vínculo e link" [onClick={()=>setModalVinculo(p)}] | ComprasTab.tsx:2815 | !loading && pedidos.length > 0 && visao === 'kanban' | ComprasTab.tsx:2455 |
| botão ou clique | Botao: "Acompanhamento" [onClick={()=>setModalAcomp(p)}] | ComprasTab.tsx:2816 | !loading && pedidos.length > 0 && visao === 'kanban' | ComprasTab.tsx:2455 |
| menu | "Etapa, edição e descarte" | ComprasTab.tsx:2817 | !loading && pedidos.length > 0 && visao === 'kanban' | ComprasTab.tsx:2404 |
| botão ou clique | Botao: Ver todos os recebidos ( ) [onClick={() => setModalRecebidos(recebidosOrdenados)}] | ComprasTab.tsx:2824 | !loading && pedidos.length > 0 && visao === 'kanban' E st === RECEBIDO && recebidosOrdenados.length > 0 | ComprasTab.tsx:2505 |
| botão ou clique | Botao: Limpar busca [onClick={() => setBuscaGeral('')}] | ComprasTab.tsx:2836 | buscando && !loading && pedidos.length > 0 | ComprasTab.tsx:2455 |
| coluna | Nº Pedido | ComprasTab.tsx:2845 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2540 |
| coluna | OP | ComprasTab.tsx:2846 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2554 |
| coluna | Descrição | ComprasTab.tsx:2847 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2542 |
| coluna | Qtd | ComprasTab.tsx:2848 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2556 |
| coluna | Fornecedor | ComprasTab.tsx:2849 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2544 |
| coluna | Valor da Compra | ComprasTab.tsx:2850 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) E canVerValor | ComprasTab.tsx:2545 |
| coluna | Centro de Custo | ComprasTab.tsx:2851 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2594 |
| coluna | Departamento | ComprasTab.tsx:2852 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2547 |
| coluna | Prev. Recebimento | ComprasTab.tsx:2853 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2548 |
| coluna | Prazo Prometido | ComprasTab.tsx:2854 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2549 |
| coluna | Status | ComprasTab.tsx:2855 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2563 |
| coluna | Ações | ComprasTab.tsx:2856 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) | ComprasTab.tsx:2564 |
| botão ou clique | Botao: Ocultar Mostrar Recebidos e descartados ( ) [onClick={()=>setMostrarConcluidos(v=>!v)}] | ComprasTab.tsx:2864 | NÃO (loading) E NÃO (pedidos.length===0) E NÃO (visao === 'kanban') E NÃO (pedidosVista.length === 0) E agruparPorStatus && pedidosConcluidos.length > 0 | ComprasTab.tsx:2559 |
| botão ou clique | div: Centro de Custo — op Número da OP `— ${o.tipo_projeto}` Selecionado: custom Centro de Custo Nenhum centr… | ComprasTab.tsx:2881 | modalCentro | ComprasTab.tsx:2609 |
| aba ou filtro | Chips {[{ id:'op', rotulo:'OP/OS', icone: mdiClipboardTextOutline }, { id:'custom', rotulo:'Centro', icone: m… | ComprasTab.tsx:2890 | modalCentro | ComprasTab.tsx:2603 |
| campo | input "Digite o número da OP para buscar..." | ComprasTab.tsx:2898 | modalCentro E centroTipo==='op' | ComprasTab.tsx:2611 |
| botão ou clique | div: `— ${o.tipo_projeto}` [onClick={()=>{setOpSelecionada(`OP ${o.opl}`);setOpBusca(o.opl);set…] | ComprasTab.tsx:2905 | modalCentro E centroTipo==='op' E opResultados.length>0 | ComprasTab.tsx:2618 |
| botão ou clique | div: └ ( ) [onClick={()=>{ if(!c.bloqueado) setCentroCustom(c.id); }}] | ComprasTab.tsx:2929 | modalCentro E centroTipo==='custom' E NÃO (centrosCusto.length===0) | ComprasTab.tsx:2642 |
| campo | input "Ex: Evento, Marketing, Infraestrutura..." | ComprasTab.tsx:2947 | modalCentro E centroTipo==='livre' | ComprasTab.tsx:2660 |
| botão ou clique | Botao: Salvando... Salvar Centro de Custo [onClick={salvarCentro}] | ComprasTab.tsx:2954 | modalCentro E disabled={salvandoCentro} | ComprasTab.tsx:2673 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalCentro(null)}] | ComprasTab.tsx:2957 | modalCentro | ComprasTab.tsx:2599 |
| botão ou clique | div: Departamento — · o gestor deste departamento será mencionado assim que a 1ª cotação for lançada. Departa… | ComprasTab.tsx:2965 | modalDepartamento | ComprasTab.tsx:2684 |
| campo | select {departamentoSelecionado} | ComprasTab.tsx:2978 | modalDepartamento | ComprasTab.tsx:2686 |
| botão ou clique | Botao: Salvando... Salvar Departamento [onClick={salvarDepartamento}] | ComprasTab.tsx:2993 | modalDepartamento E disabled={salvandoDepartamento} | ComprasTab.tsx:2719 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalDepartamento(null)}] | ComprasTab.tsx:2996 | modalDepartamento | ComprasTab.tsx:2676 |
| botão ou clique | div: Centros de Custo Fechar [onClick={e=>{if(e.target===e.currentTarget)setModalGerCentros(false…] | ComprasTab.tsx:3004 | modalGerCentros | ComprasTab.tsx:2724 |
| botão ou clique | Botao: Fechar [onClick={()=>{setModalGerCentros(false);loadCentros();}}] | ComprasTab.tsx:3013 | modalGerCentros | ComprasTab.tsx:2707 |
| botão ou clique | div: Observações — Sem observações anteriores. Nova observação Cancelar ... Salvar [onClick={e=>{if(e.target=… | ComprasTab.tsx:3021 | modalObs | ComprasTab.tsx:2722 |
| campo | MencaoTextarea "Ex: Fornecedor adiou entrega. Aguardando nova data... @Nome para mencionar" | ComprasTab.tsx:3037 | modalObs | ComprasTab.tsx:2734 |
| botão ou clique | Botao: Cancelar [onClick={()=>{setModalObs(null);setObsTexto('');}}] | ComprasTab.tsx:3042 | modalObs | ComprasTab.tsx:2722 |
| botão ou clique | Botao: ... Salvar [onClick={salvarObs}] | ComprasTab.tsx:3043 | modalObs E disabled={salvandoObs} | ComprasTab.tsx:2745 |
| botão ou clique | div: Prazo Prometido de Entrega — Data prometida * Prometido para Salvando... Salvar Cancelar [onClick={e=>{i… | ComprasTab.tsx:3052 | modalPrazoProm | ComprasTab.tsx:2772 |
| campo | input {prazoPromData} | ComprasTab.tsx:3061 | modalPrazoProm | ComprasTab.tsx:2785 |
| aba ou filtro | Chips {[{ id:'producao', rotulo:'Produção Interna', icone: mdiFactory }, { id:'cliente', rotulo:'Cliente Dire… | ComprasTab.tsx:3066 | modalPrazoProm | ComprasTab.tsx:2758 |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvarPrazoProm}] | ComprasTab.tsx:3071 | modalPrazoProm E disabled={salvandoPrazoProm} | ComprasTab.tsx:2745 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalPrazoProm(null)}] | ComprasTab.tsx:3074 | modalPrazoProm | ComprasTab.tsx:2748 |
| botão ou clique | div: Mesa de Cotações — Recomendado 3 cotações, mas pode aprovar com menos quando não houver 3 fornecedores d… | ComprasTab.tsx:3082 | modalCotacoes | ComprasTab.tsx:2799 |
| botão ou clique | Botao: "Copiar o link deste pedido" [onClick={() => copiarLinkDoRegistroComAviso('compras', 'pedido', mo…] | ComprasTab.tsx:3086 | modalCotacoes | ComprasTab.tsx:2769 |
| link e endereço | copiarLinkDoRegistroComAviso('compras', 'pedido', modalCotacoes.id, 'do pedido') | ComprasTab.tsx:3086 | modalCotacoes | ComprasTab.tsx:2769 |
| botão ou clique | Botao: Comparar preços item a item [onClick={() => setComparando(true)}] | ComprasTab.tsx:3092 | modalCotacoes E cotacoes.length > 1 | ComprasTab.tsx:2775 |
| aviso ou selo | Não foi possível ler . Isso não quer dizer que não haja cotação nem aprovação pendente — a mesa fica travada … | ComprasTab.tsx:3096 | modalCotacoes E erroMesa | ComprasTab.tsx:2779 |
| botão ou clique | Botao: Tentar de novo [onClick={() => abrirModalCotacoes(modalCotacoes)}] | ComprasTab.tsx:3096 | modalCotacoes E erroMesa | ComprasTab.tsx:2779 |
| campo | input {inline[modalCotacoes.id]?.prazo \|\| ''} | ComprasTab.tsx:3102 | modalCotacoes | ComprasTab.tsx:2785 |
| botão ou clique | Botao: Não aprovar (devolver para refazer) [onClick={rejeitarNivelAtivo}] | ComprasTab.tsx:3126 | modalCotacoes E aprovacoesPedido.length > 0 E nivelAtivo E souAprovador E disabled={respondendoAprovacao} | ComprasTab.tsx:2809 |
| botão ou clique | Botao: Descartar solicitação Cancelar solicitação [onClick={()=>{ const p = modalCotacoes; setModalCotacoes(n… | ComprasTab.tsx:3143 | modalCotacoes E aprovacoesPedido.length > 0 E nivelAtivo && podeCancelarPedido(modalCotacoes, podeGerirCompras(currentUser), ehSolicitante(modalCotacoes, currentUser)) | ComprasTab.tsx:2826 |
| botão ou clique | Botao: Salvando... Salvar Correção [onClick={()=>salvarEdicaoCotacao(c)}] | ComprasTab.tsx:3202 | modalCotacoes E NÃO (loadingCotacoes) E emEdicao E disabled={salvandoEdicaoCotacao} | ComprasTab.tsx:2885 |
| botão ou clique | Botao: Cancelar [onClick={()=>setEditandoCotacaoId(null)}] | ComprasTab.tsx:3206 | modalCotacoes E NÃO (loadingCotacoes) E emEdicao | ComprasTab.tsx:2889 |
| aviso ou selo | Itens fora da lista | ComprasTab.tsx:3215 | modalCotacoes E NÃO (loadingCotacoes) E NÃO (emEdicao) E foraDaLista.length > 0 | ComprasTab.tsx:2898 |
| aviso ou selo | Esta cotação aponta itens que não batem com a lista do pedido: . Ela não pode ser aprovada nem corrigida: | ComprasTab.tsx:3219 | modalCotacoes E NÃO (loadingCotacoes) E NÃO (emEdicao) E foraDaLista.length > 0 | ComprasTab.tsx:2902 |
| link | (sem texto) | ComprasTab.tsx:3232 | modalCotacoes E NÃO (loadingCotacoes) E NÃO (emEdicao) E c.anexo_url | ComprasTab.tsx:2915 |
| botão ou clique | Botao: "Corrigir valores desta cotação" [onClick={()=>iniciarEdicaoCotacao(c)}] | ComprasTab.tsx:3236 | modalCotacoes E NÃO (loadingCotacoes) E NÃO (emEdicao) E podeGerirCompras(currentUser) | ComprasTab.tsx:2919 |
| botão ou clique | Botao: "Remover" [onClick={()=>excluirCotacao(c.id)}] | ComprasTab.tsx:3238 | modalCotacoes E NÃO (loadingCotacoes) E NÃO (emEdicao) | ComprasTab.tsx:2921 |
| botão ou clique | Botao: Aprovar esta cotação para os itens dela Aprovar esta cotação como vencedora [onClick={()=>aprovarCotac… | ComprasTab.tsx:3244 | modalCotacoes E NÃO (loadingCotacoes) E NÃO (emEdicao) E !compraDecidida && !foraDaLista.length && !aprovacoesPedido.some(a => a.status === 'pendente' && a.tipo !== 'departamento') && !vencedoras.some((v)=>v.cotacao_id===c.id) | ComprasTab.tsx:2942 |
| botão ou clique | Botao: Desfazer a escolha desta cotação [onClick={()=>desfazerEscolha(c)}] | ComprasTab.tsx:3251 | modalCotacoes E NÃO (loadingCotacoes) E NÃO (emEdicao) E !compraDecidida && !vencedoraId && vencedoras.some((v)=>v.cotacao_id===c.id) | ComprasTab.tsx:2934 |
| botão ou clique | Botao: Aprovar [onClick={()=>aprovarCotacaoComoVencedora(c)}] | ComprasTab.tsx:3259 | modalCotacoes E NÃO (loadingCotacoes) E NÃO (emEdicao) E !compraDecidida && !foraDaLista.length && ehVencedora({ vencedora_id: vencedoraId, vencedoras }, c.id) && !!vencedoraId && podeAprovarCompra(currentUser) && aprovacoesPedido.some(a => a.status === 'pendente' && a.tipo !== 'departamento') | ComprasTab.tsx:2942 |
| campo | input | ComprasTab.tsx:3286 | modalCotacoes E (!['Aprovado','Comprado'].includes(modalCotacoes?.status_compra ?? '') && !aprovacoesPedido.some(a => a.status === 'pendente' && a.tipo !== 'departamento')) | ComprasTab.tsx:2969 |
| botão ou clique | Botao: Enviando... Adicionar Cotação [onClick={adicionarCotacao}] | ComprasTab.tsx:3289 | modalCotacoes E (!['Aprovado','Comprado'].includes(modalCotacoes?.status_compra ?? '') && !aprovacoesPedido.some(a => a.status === 'pendente' && a.tipo !== 'departamento')) E disabled={enviandoCotacao} | ComprasTab.tsx:2972 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalCotacoes(null)}] | ComprasTab.tsx:3302 | modalCotacoes | ComprasTab.tsx:2826 |
| janela ou peça | ComparativoDeCotacoesTela: [onFechar={() => setComparando(false)}] | ComprasTab.tsx:3309 | comparando && modalCotacoes | ComprasTab.tsx:2988 |
| botão ou clique | div: Confirmar Aprovação Confirme sua senha para aprovar como cotação vencedora ( ). Itens que esta cotação v… | ComprasTab.tsx:3318 | modalConfirmarSenha | ComprasTab.tsx:3016 |
| campo | input | ComprasTab.tsx:3337 | modalConfirmarSenha E Array.isArray(modalConfirmarSenha.itens) && modalConfirmarSenha.itens.length > 0 && ehDemandaDeVariosItens(modalCotacoes) E disabled={!!vencedoraId} | ComprasTab.tsx:3030 |
| aviso ou selo | A lista de itens deste pedido foi alterada depois das cotações, então não dá para separar o resto com seguran… | ComprasTab.tsx:3353 | modalConfirmarSenha E se !div.pode E modalCotacoes?.status_compra === 'Aguardando Aprovação' && listaAlteradaDepoisDeCotar(modalCotacoes, cotacoes) | ComprasTab.tsx:3046 |
| aviso ou selo | Este item não tem cotação `Estes ${div.fora.length} itens não têm cotação` : `${i.quantidade ?? 1}× ${i.nome}… | ComprasTab.tsx:3357 | modalConfirmarSenha | ComprasTab.tsx:3046 |
| campo | input "Mesma senha do login" | ComprasTab.tsx:3365 | modalConfirmarSenha | ComprasTab.tsx:3058 |
| botão ou clique | Botao: Aprovar e separar o resto [onClick={async () => { const sit = situacaoDaDivisao({ pedido: moda…] | ComprasTab.tsx:3374 | modalConfirmarSenha E situacaoDaDivisao({ pedido: modalCotacoes!, cotacoes, vencedoras, escolhidos: itensEscolhidos, cotacaoId: modalConfirmarSenha.id, vencedoraId }).pode E disabled={verificandoSenha} | ComprasTab.tsx:3012 |
| pergunta | `Aprovar o que tem cotação e abrir um pedido novo com ${sit.fora.length} item(ns) sem cotação (${sit.fora.map… | ComprasTab.tsx:3378 | modalConfirmarSenha E situacaoDaDivisao({ pedido: modalCotacoes!, cotacoes, vencedoras, escolhidos: itensEscolhidos, cotacaoId: modalConfirmarSenha.id, vencedoraId }).pode | ComprasTab.tsx:3004 |
| botão ou clique | Botao: Verificando... Confirmar [onClick={confirmarAprovacaoComSenha}] | ComprasTab.tsx:3385 | modalConfirmarSenha E disabled={verificandoSenha} | ComprasTab.tsx:3042 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalConfirmarSenha(null)}] | ComprasTab.tsx:3388 | modalConfirmarSenha | ComprasTab.tsx:3014 |
| janela ou peça | ResumoCompraModal: [onClose={()=>setModalResumo(null)}] | ComprasTab.tsx:3396 | modalResumo | ComprasTab.tsx:3070 |
| janela ou peça | ModalPrazoDeEntrega: [onClose={() => setModalPrazoEntrega(null)}] | ComprasTab.tsx:3402 | modalPrazoEntrega | ComprasTab.tsx:3076 |
| janela ou peça | ModalVoltarEtapa: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3405 | modalFluxo?.tipo === 'voltar' | ComprasTab.tsx:3085 |
| janela ou peça | ModalDescartar: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3406 | modalFluxo?.tipo === 'descartar' | ComprasTab.tsx:3084 |
| janela ou peça | ModalDevolver: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3407 | modalFluxo?.tipo === 'devolver' | ComprasTab.tsx:3087 |
| janela ou peça | ModalCorrigirDevolucao: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3408 | modalFluxo?.tipo === 'retomar' | ComprasTab.tsx:3085 |
| janela ou peça | ModalCancelarItem: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3409 | modalFluxo?.tipo === 'cancelar_item' | ComprasTab.tsx:3083 |
| mensagem | frasePosCancelamentoDeItem(d) | ComprasTab.tsx:3409 | modalFluxo?.tipo === 'cancelar_item' E se d | ComprasTab.tsx:3083 |
| janela ou peça | ModalReativar: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3410 | modalFluxo?.tipo === 'reativar' | ComprasTab.tsx:3087 |
| janela ou peça | ModalIniciarCotacao: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3411 | modalFluxo?.tipo === 'iniciar' | ComprasTab.tsx:3085 |
| janela ou peça | ModalConfirmarCompra: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3412 | modalFluxo?.tipo === 'confirmar' | ComprasTab.tsx:3086 |
| janela ou peça | ModalEditarSolicitacao: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3413 | modalFluxo?.tipo === 'editar' | ComprasTab.tsx:3087 |
| janela ou peça | ModalReceberPedido: [onClose={()=>setModalFluxo(null)}] | ComprasTab.tsx:3415 | modalFluxo?.tipo === 'receber' | ComprasTab.tsx:3089 |
| botão ou clique | ModalColetas: [onClose={() => setModalColetas(false)} onAbrir={(p) => { setModalColetas(false); setModalResum… | ComprasTab.tsx:3423 | modalColetas | ComprasTab.tsx:3097 |
| botão ou clique | ModalRecebidos: [onAbrir={(p: PedidoCompra)=>{ setModalRecebidos(null); setModalResu… onClose={()=>setModalRe… | ComprasTab.tsx:3428 | modalRecebidos | ComprasTab.tsx:3102 |
| janela ou peça | ModalVinculoCompra: [onClose={()=>setModalVinculo(null)}] | ComprasTab.tsx:3433 | modalVinculo | ComprasTab.tsx:3107 |
| janela ou peça | ModalFornecedor: [onClose={() => setCadastroDaCotacao(null)}] | ComprasTab.tsx:3438 | cadastroDaCotacao | ComprasTab.tsx:3112 |
| janela ou peça | OplAcompModal: [onClose={()=>setModalAcomp(null)}] | ComprasTab.tsx:3448 | modalAcomp | ComprasTab.tsx:3122 |

## src/ComprasFluxo.tsx (118)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: [onClick={e => { if (e.target === e.currentTarget) onClose?.(); }}] | ComprasFluxo.tsx:182 | sempre | ComprasFluxo.tsx:197 |
| campo | textarea | ComprasFluxo.tsx:198 | sempre | ComprasFluxo.tsx:193 |
| aviso ou selo | <Selo familia="neutro"> | ComprasFluxo.tsx:206 | sempre | ComprasFluxo.tsx:200 |
| aviso ou selo | Reprocesso nº | ComprasFluxo.tsx:207 | p.reprocessos > 0 | ComprasFluxo.tsx:201 |
| aviso ou selo | <SeloDaEmpresa empresa={p.empresa} prefixo="Quem compra:" /> | ComprasFluxo.tsx:208 | sempre | ComprasFluxo.tsx:202 |
| link | {enderecoDoLink(p.link_url)!} | ComprasFluxo.tsx:253 | p?.link_url E enderecoDoLink(p.link_url) | ComprasFluxo.tsx:247 |
| mensagem | 'Informe por que a requisição está voltando.' | ComprasFluxo.tsx:270 | se !motivo.trim() | ComprasFluxo.tsx:264 |
| mensagem | 'Informe o que precisa ser refeito.' | ComprasFluxo.tsx:271 | se !refazer.trim() | ComprasFluxo.tsx:265 |
| mensagem | 'Não foi possível conferir se algum fornecedor já foi recebido (' + j.erro + '). Nada foi alterado.' | ComprasFluxo.tsx:277 | se de === 'Comprado' E se j.erro | ComprasFluxo.tsx:271 |
| mensagem | 'Não dá para voltar esta compra: ' + j.recebidos.join(', ') + ' já foi recebido (o material entrou).\n\nReceb… | ComprasFluxo.tsx:278 | se de === 'Comprado' E se j.recebidos.length | ComprasFluxo.tsx:272 |
| mensagem | 'Não foi possível conferir o pagamento desta compra no Financeiro (' + lido.erro + '). Nada foi alterado.' | ComprasFluxo.tsx:286 | se destino === 'Comprado' && de === 'Recebido' E se lido.erro | ComprasFluxo.tsx:280 |
| pergunta | 'O Financeiro já marcou esta compra como PAGA. Voltar para "Comprado" mesmo assim?\n\nO pagamento continua co… | ComprasFluxo.tsx:288 | se destino === 'Comprado' && de === 'Recebido' E fazerComOPagamento === 'ja_pago' | ComprasFluxo.tsx:282 |
| mensagem | 'Não foi possível cancelar as aprovações pendentes: ' + erroCanc.message + '\n\nNada foi alterado.' | ComprasFluxo.tsx:304 | se destino === 'Em Andamento' && ['Aguardando Aprovação', 'Aprovado'].includes(de!) E se erroCanc | ComprasFluxo.tsx:298 |
| mensagem | 'Não foi possível voltar a etapa: ' + error.message + (idsCanceladas.length ? (restaurou ? '\n\nAs aprovações… | ComprasFluxo.tsx:313 | se error | ComprasFluxo.tsx:307 |
| mensagem | 'O pedido voltou para "Comprado", mas a entrega de cada fornecedor NÃO foi reaberta (' + reaberta.erro + '). … | ComprasFluxo.tsx:319 | se destino === 'Comprado' && de === 'Recebido' E se reaberta.erro | ComprasFluxo.tsx:313 |
| mensagem | 'Falha: o pedido voltou para "Comprado", mas o pagamento NÃO voltou a "aguardando recebimento" no Financeiro … | ComprasFluxo.tsx:326 | se fazerComOPagamento === 'voltar' E se v.erro \|\| !v.voltou | ComprasFluxo.tsx:320 |
| janela ou peça | Janela: Recebido A entrega volta para a fila de recebimento da Logística e o pagamento ao fornecedor volta a … | ComprasFluxo.tsx:336 | sempre | ComprasFluxo.tsx:330 |
| aviso ou selo | A entrega volta para a fila de recebimento da Logística e o pagamento ao fornecedor volta a "aguardando receb… | ComprasFluxo.tsx:338 | pedido.status_compra === 'Recebido' | ComprasFluxo.tsx:336 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ComprasFluxo.tsx:345 | disabled={salvando} | ComprasFluxo.tsx:333 |
| botão ou clique | Botao: Salvando… `Voltar para ${destino}` [onClick={salvar}] | ComprasFluxo.tsx:346 | disabled={salvando} | ComprasFluxo.tsx:333 |
| mensagem | gestor ? 'Informe o motivo do descarte.' : 'Informe o motivo do cancelamento.' | ComprasFluxo.tsx:360 | se !motivo.trim() | ComprasFluxo.tsx:354 |
| mensagem | 'Esta solicitação já foi comprada: não dá mais para cancelar por aqui. Fale com o Compras.' | ComprasFluxo.tsx:361 | se !gestor && !solicitanteAindaCancela(pedido) | ComprasFluxo.tsx:355 |
| mensagem | 'Não foi possível conferir se algum fornecedor já foi recebido (' + j.erro + '). Nada foi alterado.' | ComprasFluxo.tsx:367 | se de === 'Comprado' E se j.erro | ComprasFluxo.tsx:361 |
| mensagem | 'Não dá para descartar este pedido: ' + j.recebidos.join(', ') + ' já foi recebido (o material entrou).\n\nRe… | ComprasFluxo.tsx:368 | se de === 'Comprado' E se j.recebidos.length | ComprasFluxo.tsx:362 |
| mensagem | 'Não foi possível cancelar as aprovações pendentes: ' + erroCanc.message + '\n\nNada foi alterado.' | ComprasFluxo.tsx:373 | se erroCanc | ComprasFluxo.tsx:367 |
| mensagem | 'Não foi possível descartar: ' + error.message + (idsCanceladas.length ? (restaurou ? '\n\nAs aprovações pend… | ComprasFluxo.tsx:383 | se error | ComprasFluxo.tsx:377 |
| janela ou peça | Janela: Motivo do descarte * Motivo do cancelamento * Cancelar Voltar Salvando… Descartar Cancelar solicitaçã… | ComprasFluxo.tsx:396 | sempre | ComprasFluxo.tsx:390 |
| botão ou clique | Botao: Cancelar Voltar [onClick={onClose}] | ComprasFluxo.tsx:401 | disabled={salvando} | ComprasFluxo.tsx:393 |
| botão ou clique | Botao: Salvando… Descartar Cancelar solicitação [onClick={salvar}] | ComprasFluxo.tsx:402 | disabled={salvando} | ComprasFluxo.tsx:392 |
| mensagem | 'Informe por que está reativando.' | ComprasFluxo.tsx:415 | se !motivo.trim() | ComprasFluxo.tsx:409 |
| mensagem | 'Não foi possível reativar: ' + error.message | ComprasFluxo.tsx:418 | se error | ComprasFluxo.tsx:412 |
| janela ou peça | Janela: Descartada ` por ${pedido.descartado_por_nome}` : Por que está reativando? * Cancelar Salvando… Reati… | ComprasFluxo.tsx:424 | sempre | ComprasFluxo.tsx:418 |
| aviso ou selo | Descartada ` por ${pedido.descartado_por_nome}` : | ComprasFluxo.tsx:426 | pedido.motivo_descarte | ComprasFluxo.tsx:424 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ComprasFluxo.tsx:430 | disabled={salvando} | ComprasFluxo.tsx:421 |
| botão ou clique | Botao: Salvando… Reativar [onClick={salvar}] | ComprasFluxo.tsx:431 | disabled={salvando} | ComprasFluxo.tsx:421 |
| mensagem | 'Diga o motivo da devolução: o que está errado ou falta no pedido (5 letras ou mais).' | ComprasFluxo.tsx:445 | se motivo.trim().length < 5 | ComprasFluxo.tsx:439 |
| mensagem | 'Não foi possível devolver: ' + r.erro + '\n\nNada foi alterado.' | ComprasFluxo.tsx:448 | se !r.ok | ComprasFluxo.tsx:442 |
| janela ou peça | Janela: O que está errado ou falta? * As cotações já lançadas ficam. A escolha da cotação e as aprovações pen… | ComprasFluxo.tsx:454 | sempre | ComprasFluxo.tsx:448 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ComprasFluxo.tsx:460 | disabled={salvando} | ComprasFluxo.tsx:451 |
| botão ou clique | Botao: Devolvendo… Devolver ao solicitante [onClick={salvar}] | ComprasFluxo.tsx:461 | disabled={salvando} | ComprasFluxo.tsx:450 |
| mensagem | doSolicitante ? 'Diga o que foi corrigido (5 letras ou mais).' : 'Diga por que está retomando o pedido (5 let… | ComprasFluxo.tsx:475 | se resumo.trim().length < 5 | ComprasFluxo.tsx:469 |
| mensagem | 'Não foi possível devolver ao Compras: ' + r.erro + '\n\nNada foi alterado.' | ComprasFluxo.tsx:478 | se !r.ok | ComprasFluxo.tsx:472 |
| janela ou peça | Janela: Devolvida pelo Compras: O que você corrigiu? * Por que está retomando sem correção? * Corrija o pedid… | ComprasFluxo.tsx:485 | sempre | ComprasFluxo.tsx:479 |
| aviso ou selo | Devolvida pelo Compras: | ComprasFluxo.tsx:487 | pedido.motivo_devolucao | ComprasFluxo.tsx:485 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ComprasFluxo.tsx:492 | disabled={salvando} | ComprasFluxo.tsx:482 |
| botão ou clique | Botao: Devolvendo… Devolver ao Compras Retomar o pedido [onClick={salvar}] | ComprasFluxo.tsx:493 | disabled={salvando} | ComprasFluxo.tsx:481 |
| mensagem | 'Escolha o item que será cancelado.' | ComprasFluxo.tsx:508 | se indice == null | ComprasFluxo.tsx:502 |
| mensagem | 'Diga o motivo do cancelamento (5 letras ou mais).' | ComprasFluxo.tsx:509 | se motivo.trim().length < 5 | ComprasFluxo.tsx:503 |
| mensagem | 'Não foi possível cancelar o item: ' + r.erro + '\n\nNada foi alterado.' | ComprasFluxo.tsx:512 | se !r.ok | ComprasFluxo.tsx:506 |
| janela ou peça | Janela: Qual item? * ` (${i.descricao})` qtd Este pedido já tem cotação escolhida. Ao tirar o item, a escolha… | ComprasFluxo.tsx:521 | sempre | ComprasFluxo.tsx:515 |
| campo | input | ComprasFluxo.tsx:527 | sempre | ComprasFluxo.tsx:525 |
| aviso ou selo | Este pedido já tem cotação escolhida. Ao tirar o item, a escolha e a aprovação são desfeitas e o pedido volta… | ComprasFluxo.tsx:533 | desfaz | ComprasFluxo.tsx:531 |
| botão ou clique | Botao: Voltar [onClick={onClose}] | ComprasFluxo.tsx:537 | disabled={salvando} | ComprasFluxo.tsx:518 |
| botão ou clique | Botao: Cancelando… Cancelar o item [onClick={salvar}] | ComprasFluxo.tsx:538 | disabled={salvando} | ComprasFluxo.tsx:518 |
| mensagem | 'Escolha o comprador responsável.' | ComprasFluxo.tsx:565 | se !c | ComprasFluxo.tsx:559 |
| mensagem | 'Não foi possível iniciar: ' + error.message | ComprasFluxo.tsx:570 | se error | ComprasFluxo.tsx:564 |
| janela ou peça | Janela: Não foi possível ler a lista de compradores ( ). Feche e abra a janela de novo. Comprador responsável… | ComprasFluxo.tsx:576 | sempre | ComprasFluxo.tsx:570 |
| aviso ou selo | Não foi possível ler a lista de compradores ( ). Feche e abra a janela de novo. | ComprasFluxo.tsx:578 | erroCompradores | ComprasFluxo.tsx:576 |
| campo | select {comprador} | ComprasFluxo.tsx:580 | sempre | ComprasFluxo.tsx:578 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ComprasFluxo.tsx:588 | disabled={salvando} | ComprasFluxo.tsx:573 |
| botão ou clique | Botao: Salvando… Iniciar cotação [onClick={salvar}] | ComprasFluxo.tsx:589 | disabled={salvando} | ComprasFluxo.tsx:573 |
| mensagem | faltaData | ComprasFluxo.tsx:647 | se faltaData | ComprasFluxo.tsx:641 |
| mensagem | 'Informe a quantidade comprada.' | ComprasFluxo.tsx:650 | se totalComprado <= 0 | ComprasFluxo.tsx:644 |
| mensagem | faltaEmpresa \|\| 'Escolha a empresa que compra.' | ComprasFluxo.tsx:652 | se faltaEmpresa \|\| !empresa | ComprasFluxo.tsx:646 |
| mensagem | (varias ? planejadas[n].fornecedor + ': ' : '') + falta | ComprasFluxo.tsx:656 | se falta | ComprasFluxo.tsx:650 |
| janela ou peça | Janela: Fornecedor: — Quantidade comprada * O que você fechou com o fornecedor. Comprar a mais por caixa fech… | ComprasFluxo.tsx:670 | sempre | ComprasFluxo.tsx:664 |
| campo | input {qtds[n] ?? ''} | ComprasFluxo.tsx:688 | itensBase.length | ComprasFluxo.tsx:686 |
| campo | input {qtdTotal} | ComprasFluxo.tsx:694 | NÃO (itensBase.length) | ComprasFluxo.tsx:692 |
| aviso ou selo | Não foi possível ler os cartões: | ComprasFluxo.tsx:709 | erroCartoes | ComprasFluxo.tsx:707 |
| aviso ou selo | A compra pode ser confirmada assim, mas o cartão NÃO fica registrado: informe depois, no Resumo do pedido. | ComprasFluxo.tsx:710 | pags.some(ficaParaDepois) | ComprasFluxo.tsx:708 |
| botão ou clique | Botao: O fornecedor envia [onClick={() => setForma('envio')}] | ComprasFluxo.tsx:720 | sempre | ComprasFluxo.tsx:718 |
| botão ou clique | Botao: Coleta pelo Compras [onClick={() => setForma('coleta')}] | ComprasFluxo.tsx:721 | sempre | ComprasFluxo.tsx:718 |
| campo | input {forma === 'coleta' ? 'Dia da coleta' : 'Prazo de entrega do pedido'} | ComprasFluxo.tsx:726 | !varias | ComprasFluxo.tsx:723 |
| campo | input {`${forma === 'coleta' ? 'Dia da coleta de' : 'Data de entrega de'} ${e.fornecedor}`} | ComprasFluxo.tsx:735 | NÃO (!varias) | ComprasFluxo.tsx:733 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ComprasFluxo.tsx:746 | disabled={salvando} | ComprasFluxo.tsx:667 |
| botão ou clique | Botao: Confirmando… Confirmar compra [onClick={salvar}] | ComprasFluxo.tsx:747 | disabled={salvando} | ComprasFluxo.tsx:666 |
| campo | input | ComprasFluxo.tsx:780 | sempre | ComprasFluxo.tsx:774 |
| botão ou clique | Botao: {`Remover ${f.name}`} [onClick={async () => { if (!await confirmarRemocao('o arquivo "' + …] | ComprasFluxo.tsx:791 | arquivos.length > 0 | ComprasFluxo.tsx:785 |
| pergunta | 'o arquivo "' + f.name + '"' | ComprasFluxo.tsx:791 | arquivos.length > 0 | ComprasFluxo.tsx:785 |
| mensagem | 'Alguns arquivos não foram enviados:\n' + erros.join('\n') | ComprasFluxo.tsx:821 | se erros.length | ComprasFluxo.tsx:815 |
| pergunta | `Remover o anexo "${a.nome}"?` | ComprasFluxo.tsx:825 | sempre | ComprasFluxo.tsx:819 |
| mensagem | 'Não foi possível remover o anexo: ' + error.message | ComprasFluxo.tsx:827 | se error | ComprasFluxo.tsx:821 |
| aviso ou selo | Não foi possível ler os anexos ( ). Isso não quer dizer que não haja anexo. | ComprasFluxo.tsx:833 | erroLeitura | ComprasFluxo.tsx:827 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ComprasFluxo.tsx:833 | erroLeitura | ComprasFluxo.tsx:827 |
| link | 📎 | ComprasFluxo.tsx:839 | NÃO (anexos === null) E NÃO (anexos.length === 0) | ComprasFluxo.tsx:833 |
| botão ou clique | Botao: {`Remover ${a.nome}`} [onClick={() => remover(a)}] | ComprasFluxo.tsx:841 | NÃO (anexos === null) E NÃO (anexos.length === 0) E podeEditar | ComprasFluxo.tsx:835 |
| campo | input | ComprasFluxo.tsx:847 | podeEditar E disabled={enviando} | ComprasFluxo.tsx:841 |
| aviso ou selo | Não foi possível ler o histórico ( ). Isso não quer dizer que não haja registro. | ComprasFluxo.tsx:875 | se erroLeitura && !itens.length | ComprasFluxo.tsx:869 |
| aviso ou selo | <Selo familia={(FAMILIA_HIST[h.tipo] \|\| 'neutro') as Familia} ponto={false}> | ComprasFluxo.tsx:882 | sempre | ComprasFluxo.tsx:876 |
| mensagem | 'A descrição não pode ficar vazia.' | ComprasFluxo.tsx:929 | se !form.descricao_material.trim() | ComprasFluxo.tsx:923 |
| mensagem | 'Informe uma quantidade maior que zero.' | ComprasFluxo.tsx:933 | se !(qtd > 0) | ComprasFluxo.tsx:927 |
| mensagem | 'Não foi possível conferir se o pedido já tem cotação (' + (error?.message \|\| 'o banco não disse quantas há… | ComprasFluxo.tsx:940 | se itensMudaram && listaDeItensMudou(pedido.itens, itensNovos) E se error \|\| count == null | ComprasFluxo.tsx:934 |
| mensagem | fraseDaListaTravada(count) + ' Nada foi salvo.' | ComprasFluxo.tsx:941 | se itensMudaram && listaDeItensMudou(pedido.itens, itensNovos) E se count > 0 | ComprasFluxo.tsx:935 |
| mensagem | 'Este pedido já tem preços nos itens e a sua conta não os vê: a lista de itens não pode ser alterada por aqui… | ComprasFluxo.tsx:964 | se itensMudaram && currentUser?.ver_valores === false && pedido._itens_com_preco | ComprasFluxo.tsx:958 |
| mensagem | 'Não foi possível salvar: ' + error.message | ComprasFluxo.tsx:967 | se error | ComprasFluxo.tsx:961 |
| janela ou peça | Janela: A compra já tem cotação escolhida: mudar a quantidade pode exigir voltar a etapa e cotar de novo. Des… | ComprasFluxo.tsx:977 | sempre | ComprasFluxo.tsx:971 |
| aviso ou selo | A compra já tem cotação escolhida: mudar a quantidade pode exigir voltar a etapa e cotar de novo. | ComprasFluxo.tsx:979 | temCotacaoOuCompra && Number(form.quantidade) !== Number(pedido.quantidade) | ComprasFluxo.tsx:977 |
| aviso ou selo | Valor, fornecedor sugerido e link continuam editáveis. | ComprasFluxo.tsx:985 | !!cotacoesNoPedido | ComprasFluxo.tsx:983 |
| aviso ou selo | Não foi possível conferir se o pedido já tem cotação ( ). A lista de itens só será salva depois dessa conferê… | ComprasFluxo.tsx:989 | !!erroCotacoes | ComprasFluxo.tsx:987 |
| campo | ItensDemandaEditor | ComprasFluxo.tsx:992 | sempre | ComprasFluxo.tsx:990 |
| campo | input {form.quantidade} | ComprasFluxo.tsx:999 | NÃO (itensPreenchidos(itens).length) | ComprasFluxo.tsx:997 |
| campo | CentroCustoSelect {form.centroId} | ComprasFluxo.tsx:1003 | sempre | ComprasFluxo.tsx:1001 |
| campo | VinculoPicker {form.vinculo} | ComprasFluxo.tsx:1009 | sempre | ComprasFluxo.tsx:1007 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ComprasFluxo.tsx:1020 | disabled={salvando} | ComprasFluxo.tsx:974 |
| botão ou clique | Botao: Salvando… Salvar alterações [onClick={salvar}] | ComprasFluxo.tsx:1021 | disabled={salvando} | ComprasFluxo.tsx:973 |
| mensagem | `A posição foi registrada no histórico, mas não foi possível silenciar o aviso desta entrega (${r.erro}). Ele… | ComprasFluxo.tsx:1130 | se alerta.tipo === 'entrega' E se r.erro | ComprasFluxo.tsx:1124 |
| mensagem | entrega ? (alerta.coleta ? 'Informe a posição da coleta.' : 'Informe a posição da entrega.') : 'Informe o mot… | ComprasFluxo.tsx:1143 | se !texto.trim() | ComprasFluxo.tsx:1137 |
| mensagem | 'Não foi possível registrar. O texto continua aí — tente de novo.' | ComprasFluxo.tsx:1147 | se !gravou | ComprasFluxo.tsx:1141 |
| aviso ou selo | `${alerta.coleta ? 'Coleta atrasada' : 'Entrega atrasada'} · ${alerta.dias} d` `${p.status_compra} · parada h… | ComprasFluxo.tsx:1155 | sempre | ComprasFluxo.tsx:1149 |
| aviso ou selo | <SeloVn> | ComprasFluxo.tsx:1156 | entrega && alerta.varias | ComprasFluxo.tsx:1150 |
| aviso ou selo | Reprocesso nº | ComprasFluxo.tsx:1157 | p.reprocessos > 0 | ComprasFluxo.tsx:1151 |
| campo | textarea {entrega ? (alerta.coleta ? 'Posição: o que aconteceu com a coleta e qual o novo dia *' : 'Posição: … | ComprasFluxo.tsx:1164 | sempre | ComprasFluxo.tsx:1158 |
| botão ou clique | Botao: Salvando… Registrar posição Registrar motivo [onClick={salvar}] | ComprasFluxo.tsx:1168 | disabled={salvando} | ComprasFluxo.tsx:1162 |
| janela ou peça | GavetaVn: Não foi possível ler os avisos ( ). Isso não quer dizer que não haja requisição parada ou atrasada.… | ComprasFluxo.tsx:1192 | sempre | ComprasFluxo.tsx:1186 |
| botão ou clique | Botao: Datas e avisos de OP ` (${qtdAvisosOp})` [onClick={onAvisosOp}] | ComprasFluxo.tsx:1197 | (onAvisosOp \|\| onAbrirCompras) E onAvisosOp | ComprasFluxo.tsx:1191 |
| botão ou clique | Botao: Abrir Compras [onClick={onAbrirCompras}] | ComprasFluxo.tsx:1198 | (onAvisosOp \|\| onAbrirCompras) E onAbrirCompras | ComprasFluxo.tsx:1192 |
| aviso ou selo | Não foi possível ler os avisos ( ). Isso não quer dizer que não haja requisição parada ou atrasada. | ComprasFluxo.tsx:1201 | erroLeitura | ComprasFluxo.tsx:1195 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ComprasFluxo.tsx:1201 | erroLeitura | ComprasFluxo.tsx:1195 |

## src/FornecedoresCompras.tsx (39)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | FornecedoresCompras.tsx:43 | sempre | FornecedoresCompras.tsx:46 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | FornecedoresCompras.tsx:47 | sempre | FornecedoresCompras.tsx:118 |
| campo | input "Como o comprador o conhece (aparece na cotação)" | FornecedoresCompras.tsx:52 | sempre | FornecedoresCompras.tsx:48 |
| campo | input {form.razao_social} | FornecedoresCompras.tsx:54 | sempre | FornecedoresCompras.tsx:50 |
| campo | input "00.000.000/0000-00" | FornecedoresCompras.tsx:56 | sempre | FornecedoresCompras.tsx:52 |
| campo | input "Ex.: 28 dias, à vista, 30/60" | FornecedoresCompras.tsx:58 | sempre | FornecedoresCompras.tsx:54 |
| campo | input {form.contato_nome} | FornecedoresCompras.tsx:60 | sempre | FornecedoresCompras.tsx:56 |
| campo | CampoTelefone | FornecedoresCompras.tsx:62 | sempre | FornecedoresCompras.tsx:58 |
| campo | input "compras@empresa.com.br" | FornecedoresCompras.tsx:64 | sempre | FornecedoresCompras.tsx:60 |
| campo | CampoCep | FornecedoresCompras.tsx:66 | sempre | FornecedoresCompras.tsx:62 |
| campo | input {form.logradouro} | FornecedoresCompras.tsx:69 | sempre | FornecedoresCompras.tsx:65 |
| campo | input {form.numero} | FornecedoresCompras.tsx:71 | sempre | FornecedoresCompras.tsx:67 |
| campo | input {form.complemento} | FornecedoresCompras.tsx:73 | sempre | FornecedoresCompras.tsx:69 |
| campo | input {form.bairro} | FornecedoresCompras.tsx:75 | sempre | FornecedoresCompras.tsx:71 |
| campo | input {form.cidade} | FornecedoresCompras.tsx:77 | sempre | FornecedoresCompras.tsx:73 |
| campo | input "SC" | FornecedoresCompras.tsx:79 | sempre | FornecedoresCompras.tsx:75 |
| campo | SelectMultiplo "Escolha uma ou mais…" | FornecedoresCompras.tsx:81 | sempre | FornecedoresCompras.tsx:77 |
| campo | textarea "Prazo de entrega costumeiro, pedido mínimo, quem atende…" | FornecedoresCompras.tsx:84 | sempre | FornecedoresCompras.tsx:80 |
| aviso ou selo | <Faixa tom="erro"> | FornecedoresCompras.tsx:86 | erro | FornecedoresCompras.tsx:82 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FornecedoresCompras.tsx:89 | sempre | FornecedoresCompras.tsx:45 |
| botão ou clique | Botao: Salvando… Salvar Cadastrar [onClick={salvar}] | FornecedoresCompras.tsx:90 | disabled={ocupado} | FornecedoresCompras.tsx:45 |
| pergunta | `Desativar o fornecedor "${f.nome}"?\n\nEle deixa de aparecer para escolher em cotações novas.${n ? ` As ${n}… | FornecedoresCompras.tsx:115 | !ativo | FornecedoresCompras.tsx:105 |
| botão ou clique | Botao: Cadastrar fornecedor [onClick={() => setModal({})}] | FornecedoresCompras.tsx:128 | sempre | FornecedoresCompras.tsx:118 |
| campo | input "Nome, CNPJ, contato, cidade, categoria…" | FornecedoresCompras.tsx:133 | sempre | FornecedoresCompras.tsx:123 |
| aba ou filtro | Chips {[{ id: 'ativos', rotulo: 'Ativos' }, { id: 'inativos', rotulo: 'Inativos' }, { id: 'todos', rotulo: 'T… | FornecedoresCompras.tsx:135 | sempre | FornecedoresCompras.tsx:125 |
| aviso ou selo | Não foi possível ler os fornecedores ( ). A lista abaixo pode estar incompleta. | FornecedoresCompras.tsx:139 | erro | FornecedoresCompras.tsx:129 |
| aviso ou selo | <Faixa tom="erro"> | FornecedoresCompras.tsx:140 | aviso | FornecedoresCompras.tsx:130 |
| coluna | Fornecedor | FornecedoresCompras.tsx:143 | sempre | FornecedoresCompras.tsx:135 |
| coluna | CNPJ / CPF | FornecedoresCompras.tsx:143 | sempre | FornecedoresCompras.tsx:135 |
| coluna | Contato | FornecedoresCompras.tsx:143 | sempre | FornecedoresCompras.tsx:135 |
| coluna | Cidade | FornecedoresCompras.tsx:143 | sempre | FornecedoresCompras.tsx:135 |
| coluna | Fornece | FornecedoresCompras.tsx:143 | sempre | FornecedoresCompras.tsx:135 |
| coluna | Cotações | FornecedoresCompras.tsx:143 | sempre | FornecedoresCompras.tsx:135 |
| coluna | (sem texto) | FornecedoresCompras.tsx:143 | sempre | FornecedoresCompras.tsx:135 |
| aviso ou selo | Inativo | FornecedoresCompras.tsx:148 | !f.ativo | FornecedoresCompras.tsx:138 |
| botão ou clique | Botao: {`Editar ${f.nome}`} [onClick={() => setModal({ fornecedor: f })}] | FornecedoresCompras.tsx:157 | sempre | FornecedoresCompras.tsx:149 |
| botão ou clique | Botao: {`Desativar ${f.nome}`} [onClick={() => mudarAtivo(f, false)}] | FornecedoresCompras.tsx:159 | f.ativo | FornecedoresCompras.tsx:150 |
| botão ou clique | Botao: {`Reativar ${f.nome}`} [onClick={() => mudarAtivo(f, true)}] | FornecedoresCompras.tsx:160 | NÃO (f.ativo) | FornecedoresCompras.tsx:150 |
| janela ou peça | ModalFornecedor: [onClose={() => setModal(null)}] | FornecedoresCompras.tsx:173 | modal | FornecedoresCompras.tsx:163 |

## src/ComparativoDeCotacoesTela.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| coluna | (sem texto) | ComparativoDeCotacoesTela.tsx:21 | sempre | ComparativoDeCotacoesTela.tsx:20 |
| botão ou clique | div: Comparativo de preços — Menor preço item a item de item(ns) com preço · sem frete e taxas Escolha atual … | ComparativoDeCotacoesTela.tsx:26 | sempre | ComparativoDeCotacoesTela.tsx:26 |
| botão ou clique | BotaoFechar: [onClick={onFechar}] | ComparativoDeCotacoesTela.tsx:30 | sempre | ComparativoDeCotacoesTela.tsx:30 |
| coluna | Item | ComparativoDeCotacoesTela.tsx:47 | sempre | ComparativoDeCotacoesTela.tsx:41 |
| coluna | cotação de ✓ escolhida | ComparativoDeCotacoesTela.tsx:49 | sempre | ComparativoDeCotacoesTela.tsx:43 |
| coluna | qtd. | ComparativoDeCotacoesTela.tsx:60 | sempre | ComparativoDeCotacoesTela.tsx:54 |
| botão ou clique | Botao: Voltar à mesa [onClick={onFechar}] | ComparativoDeCotacoesTela.tsx:91 | sempre | ComparativoDeCotacoesTela.tsx:25 |

## src/ComprasConferenciaTela.tsx (66)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | {fraseDoVeredito(l)} | ComprasConferenciaTela.tsx:34 | sempre | ComprasConferenciaTela.tsx:34 |
| pergunta | `Por que a nota ${nomeDaNota(n)} não é deste fornecedor do pedido? (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais… | ComprasConferenciaTela.tsx:61 | sempre | ComprasConferenciaTela.tsx:61 |
| janela ou peça | Janela: Pedido — ` · ${linha.numero_oc}` · Fornecedor ` · ${rotuloDaEmpresa(linha.empresa)}` Recebimento aind… | ComprasConferenciaTela.tsx:73 | sempre | ComprasConferenciaTela.tsx:73 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ComprasConferenciaTela.tsx:73 | sempre | ComprasConferenciaTela.tsx:73 |
| aviso ou selo | nota_cancelada nao_conferivel sem_nota ` (${fraseDaQuantidade(linha)}.)` | ComprasConferenciaTela.tsx:80 | sempre | ComprasConferenciaTela.tsx:80 |
| aviso ou selo | A nota ligada é de outra empresa que a do pedido: confira se não foi ligada ao pedido errado. | ComprasConferenciaTela.tsx:81 | linha.empresa_diferente | ComprasConferenciaTela.tsx:81 |
| aviso ou selo | <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onClose}>Fechar e ler de novo</Botao> : undefined}> | ComprasConferenciaTela.tsx:82 | erro | ComprasConferenciaTela.tsx:82 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={onClose}] | ComprasConferenciaTela.tsx:82 | erro E reler | ComprasConferenciaTela.tsx:82 |
| aviso ou selo | manual `ligada à mão${n.ligada_por ? ` por ${n.ligada_por}` : ''}` ligada pelo sistema | ComprasConferenciaTela.tsx:94 | sempre | ComprasConferenciaTela.tsx:94 |
| aviso ou selo | cancelada | ComprasConferenciaTela.tsx:95 | n.cancelada | ComprasConferenciaTela.tsx:95 |
| aviso ou selo | também em outro pedido | ComprasConferenciaTela.tsx:96 | n.compartilhada | ComprasConferenciaTela.tsx:96 |
| botão ou clique | Botao: Desligar [onClick={() => desligar(n)}] | ComprasConferenciaTela.tsx:98 | podeLigar E disabled={!!ocupado} | ComprasConferenciaTela.tsx:98 |
| aviso ou selo | Não foi possível procurar as notas ( ). | ComprasConferenciaTela.tsx:106 | lidas?.erro | ComprasConferenciaTela.tsx:106 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ComprasConferenciaTela.tsx:106 | lidas?.erro | ComprasConferenciaTela.tsx:106 |
| aviso ou selo | é o número digitado no recebimento | ComprasConferenciaTela.tsx:116 | c.pelo_numero | ComprasConferenciaTela.tsx:116 |
| aviso ou selo | fornecedor diferente | ComprasConferenciaTela.tsx:117 | !c.prova_do_fornecedor | ComprasConferenciaTela.tsx:117 |
| aviso ou selo | se ligar: | ComprasConferenciaTela.tsx:119 | c.situacao_se_ligar | ComprasConferenciaTela.tsx:119 |
| aviso ou selo | já ligada a , | ComprasConferenciaTela.tsx:120 | c.ja_ligada_em.length > 0 | ComprasConferenciaTela.tsx:120 |
| botão ou clique | Botao: Ligando… Ligar esta nota [onClick={() => ligar(c)}] | ComprasConferenciaTela.tsx:122 | podeLigar E disabled={!!ocupado} | ComprasConferenciaTela.tsx:122 |
| janela ou peça | Janela: A tolerância é a diferença aceita entre o valor do pedido e o valor da nota (os dois sem o frete cobr… | ComprasConferenciaTela.tsx:153 | sempre | ComprasConferenciaTela.tsx:153 |
| botão ou clique | Botao: Gravando… Mudar a tolerância [onClick={gravar}] | ComprasConferenciaTela.tsx:154 | pode E disabled={gravando \|\| !!impedimento} | ComprasConferenciaTela.tsx:154 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ComprasConferenciaTela.tsx:154 | disabled={gravando} | ComprasConferenciaTela.tsx:154 |
| aviso ou selo | Não foi possível ler a tolerância ( ). | ComprasConferenciaTela.tsx:157 | lida?.erro | ComprasConferenciaTela.tsx:157 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ComprasConferenciaTela.tsx:157 | lida?.erro | ComprasConferenciaTela.tsx:157 |
| campo | input "Nova tolerância" | ComprasConferenciaTela.tsx:168 | lida?.atual E pode | ComprasConferenciaTela.tsx:168 |
| campo | input "Motivo da mudança" | ComprasConferenciaTela.tsx:171 | lida?.atual E pode | ComprasConferenciaTela.tsx:171 |
| aviso ou selo | <Faixa tom="erro"> | ComprasConferenciaTela.tsx:176 | lida?.atual E erro | ComprasConferenciaTela.tsx:177 |
| impressão ou planilha | baixarPlanilha | ComprasConferenciaTela.tsx:228 | sempre | ComprasConferenciaTela.tsx:228 |
| aviso ou selo | Não foi possível ler a conferência ( ). | ComprasConferenciaTela.tsx:242 | lida?.erro | ComprasConferenciaTela.tsx:242 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ComprasConferenciaTela.tsx:242 | lida?.erro | ComprasConferenciaTela.tsx:242 |
| aviso ou selo | <Faixa tom={resultado.tom}> | ComprasConferenciaTela.tsx:243 | resultado | ComprasConferenciaTela.tsx:246 |
| campo | input "Pedido, OC, fornecedor, nota…" | ComprasConferenciaTela.tsx:253 | sempre | ComprasConferenciaTela.tsx:253 |
| campo | select "Situação do pedido" | ComprasConferenciaTela.tsx:254 | sempre | ComprasConferenciaTela.tsx:254 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | ComprasConferenciaTela.tsx:257 | disabled={carregando} | ComprasConferenciaTela.tsx:257 |
| botão ou clique | Botao: Procurando… Ligar as que batem [onClick={procurar}] | ComprasConferenciaTela.tsx:258 | podeLigar E disabled={procurando \|\| carregando \|\| semLeitura} | ComprasConferenciaTela.tsx:258 |
| botão ou clique | Botao: Tolerância [onClick={() => setTolerancia(true)}] | ComprasConferenciaTela.tsx:259 | sempre | ComprasConferenciaTela.tsx:259 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | ComprasConferenciaTela.tsx:260 | disabled={carregando \|\| !filtradas.length} | ComprasConferenciaTela.tsx:260 |
| aba ou filtro | Chips {[ { id: 'olhar', rotulo: 'Para olhar', contagem: semLeitura ? null : resumo.olhar \|\| null, titulo: '… | ComprasConferenciaTela.tsx:263 | sempre | ComprasConferenciaTela.tsx:263 |
| aba ou filtro | Chips {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} | ComprasConferenciaTela.tsx:267 | sempre | ComprasConferenciaTela.tsx:267 |
| aviso ou selo | Mostrando os primeiros de . Use a busca; a planilha leva todos. | ComprasConferenciaTela.tsx:269 | filtradas.length > LIMITE_NA_TELA | ComprasConferenciaTela.tsx:269 |
| coluna | Pedido | ComprasConferenciaTela.tsx:273 | sempre | ComprasConferenciaTela.tsx:273 |
| coluna | Fornecedor | ComprasConferenciaTela.tsx:273 | sempre | ComprasConferenciaTela.tsx:273 |
| coluna | Notas | ComprasConferenciaTela.tsx:273 | sempre | ComprasConferenciaTela.tsx:273 |
| coluna | Pedido × nota | ComprasConferenciaTela.tsx:273 | verValores | ComprasConferenciaTela.tsx:273 |
| coluna | Conferência | ComprasConferenciaTela.tsx:273 | sempre | ComprasConferenciaTela.tsx:273 |
| coluna | Ações | ComprasConferenciaTela.tsx:273 | sempre | ComprasConferenciaTela.tsx:273 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | ComprasConferenciaTela.tsx:277 | l.empresa | ComprasConferenciaTela.tsx:277 |
| aviso ou selo | <SeloDaConferencia l={l} /> | ComprasConferenciaTela.tsx:281 | sempre | ComprasConferenciaTela.tsx:281 |
| botão ou clique | Botao: Notas… Ligar… Ver… [onClick={() => { setResultado(null); setAberta(chaveDaLinha(l)); }}] | ComprasConferenciaTela.tsx:282 | sempre | ComprasConferenciaTela.tsx:282 |
| janela ou peça | NotasDaEntregaModal: [onClose={() => { setAberta(null); void carregar(); }}] | ComprasConferenciaTela.tsx:290 | abertaLinha | ComprasConferenciaTela.tsx:292 |
| janela ou peça | ToleranciaModal: [onClose={() => setTolerancia(false)}] | ComprasConferenciaTela.tsx:292 | tolerancia | ComprasConferenciaTela.tsx:292 |
| botão ou clique | button: Nota ` · ${dataCurta(c.emissao_dia)}` fora fora da tolerância [onClick={() => onEscolher(escolhida ==… | ComprasConferenciaTela.tsx:320 | sempre | ComprasConferenciaTela.tsx:320 |
| aviso ou selo | fora da tolerância | ComprasConferenciaTela.tsx:322 | c.situacao_se_ligar === 'fora' | ComprasConferenciaTela.tsx:322 |
| botão ou clique | Botao: Ver as outras [onClick={() => setTodas(true)}] | ComprasConferenciaTela.tsx:327 | lista.length > mostradas.length | ComprasConferenciaTela.tsx:327 |
| aviso ou selo | Não foi possível conferir a nota deste pedido ( ). | ComprasConferenciaTela.tsx:346 | se lida.erro | ComprasConferenciaTela.tsx:346 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ComprasConferenciaTela.tsx:346 | se lida.erro | ComprasConferenciaTela.tsx:346 |
| aviso ou selo | <Faixa tom={aviso.tom}> | ComprasConferenciaTela.tsx:353 | aviso | ComprasConferenciaTela.tsx:355 |
| aviso ou selo | <SeloDaConferencia l={l} /> | ComprasConferenciaTela.tsx:357 | sempre | ComprasConferenciaTela.tsx:360 |
| botão ou clique | Botao: Notas… Ligar… [onClick={() => { setAviso(null); setAberta(chaveDaLinha(l)); }}] | ComprasConferenciaTela.tsx:360 | sempre | ComprasConferenciaTela.tsx:360 |
| janela ou peça | NotasDaEntregaModal: [onClose={() => { setAberta(null); void ler(); }}] | ComprasConferenciaTela.tsx:363 | aberto | ComprasConferenciaTela.tsx:363 |
| janela ou peça | NotasDaEntregaModal: [onClose={onClose}] | ComprasConferenciaTela.tsx:378 | se linha | ComprasConferenciaTela.tsx:380 |
| janela ou peça | Janela: Lendo o pedido… Não foi possível ler o pedido ( ). A conferência não trouxe este fornecedor do pedido… | ComprasConferenciaTela.tsx:380 | sempre | ComprasConferenciaTela.tsx:380 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | ComprasConferenciaTela.tsx:380 | sempre | ComprasConferenciaTela.tsx:380 |
| aviso ou selo | Não foi possível ler o pedido ( ). | ComprasConferenciaTela.tsx:382 | NÃO (!lida) E lida.erro | ComprasConferenciaTela.tsx:382 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | ComprasConferenciaTela.tsx:382 | NÃO (!lida) E lida.erro | ComprasConferenciaTela.tsx:382 |
| aviso ou selo | A conferência não trouxe este fornecedor do pedido (o pedido pode ter mudado). Feche e leia a lista de novo. | ComprasConferenciaTela.tsx:383 | NÃO (!lida) E NÃO (lida.erro) | ComprasConferenciaTela.tsx:383 |

