# Inventário: etapa 4, Almoxarifado (e Telecom › Separação e envio), fatia 2: as janelas do kit e da embalagem

**Fatias:** (1) a fila, no ar; (2) esta: o kit, embalar e enviar, complemento de remessa, kit em lote e pedir item; (3) o Estoque.
**Só desta tela:** `AlmoxarifadoTab.tsx` (as duas janelas), `ComplementoDeRemessa.tsx`, `KitingLoteEnvio.tsx`, `PedirItemDoKitTela.tsx`, `RecadoDoPcpTela.tsx`, `visual-novo-kit.css` (novo).
**Usados e não editados** (só o estilo dentro da janela nova): `OpItens.tsx` (`ConferenciaKit`), `FaltasDaEmbalagemTela.tsx`, `FotosDoEnvio.tsx` (`CampoFotosDoEnvio`), `RetiradasTela.tsx` (`CamposDaRetiradaDoFob`). O `ConferenciaKit` e os dois campos só aparecem nestas janelas; `QuadroItensOp` e `BomEditor`, do mesmo arquivo, são das etapas 2 e 3.
**Telas em que aparece:** Almoxarifado e Telecom › Separação e envio (`setor="Telecom"`: sem estoque, sem "Pedir" e sem "Contar agora"; quem diz é `CapacidadesDoSetor.ts`).
**Como fecha:** o Cancelar (ou Fechar) de sempre e, agora, também o X do cabeçalho, que chama a mesma função. `fecharKit` e `fecharEmbalagem` seguem perguntando quando algo foi mexido. Enquanto grava, o X some, como o Cancelar fica desligado.

Feito sobre `origin/main` da4bacf7: as linhas da terceira coluna são as daquele commit.

## src/AlmoxarifadoTab.tsx (54)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | AlmoxarifadoTab.tsx:1963 | modalEmbalagem | AlmoxarifadoTab.tsx:1965 |
| aviso ou selo | Saída conjunta: esta OP sai no mesmo dia que outras OPs (cada uma com a sua embalagem e o seu frete). Embale … | AlmoxarifadoTab.tsx:1977 | modalEmbalagem E modalEmbalagem.saida_conjunta_id | AlmoxarifadoTab.tsx:1994 |
| aviso ou selo | Venda composta. Aqui o separa e embala: `${l.quantidade}× ${l.nome}` ; . `O ${outroSetor(setor)} já embalou a… | AlmoxarifadoTab.tsx:1986 | modalEmbalagem E ehVendaComposta(modalEmbalagem) | AlmoxarifadoTab.tsx:2003 |
| link e endereço | irParaPasso(id) | AlmoxarifadoTab.tsx:1994 | modalEmbalagem | AlmoxarifadoTab.tsx:2011 |
| aviso ou selo | Não consegui ler as remessas desta OP ( ). Sem isso não dá para saber o que já foi enviado: feche a janela e … | AlmoxarifadoTab.tsx:2008 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E erroRemessas | AlmoxarifadoTab.tsx:2025 |
| botão ou clique | Botao: Cancelar remessa [onClick={() => cancelarRemessa(r)}] | AlmoxarifadoTab.tsx:2015 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:2032 |
| campo | input "alm-unidades" | AlmoxarifadoTab.tsx:2020 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E disabled={!!erroRemessas} | AlmoxarifadoTab.tsx:2037 |
| campo | input "alm-data-envio" | AlmoxarifadoTab.tsx:2031 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:2048 |
| campo | input "Código do correio ou da transportadora" | AlmoxarifadoTab.tsx:2035 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:2052 |
| campo | input "Item que falta" | AlmoxarifadoTab.tsx:2048 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E readOnly={!l.livre} | AlmoxarifadoTab.tsx:2065 |
| campo | input "Falta em cada kit" | AlmoxarifadoTab.tsx:2050 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:2067 |
| botão ou clique | Botao: "Tirar este item" [onClick={() => setEmbForm((fm) => ({ ...fm, faltando: fm.faltando.f…] | AlmoxarifadoTab.tsx:2053 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:2070 |
| campo | select "Adicionar item que está faltando" | AlmoxarifadoTab.tsx:2061 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E disabled={!!erroRemessas} | AlmoxarifadoTab.tsx:2078 |
| aviso ou selo | Com item faltando, a OP continua no até o complemento ser registrado, mesmo saindo todas as unidades. | AlmoxarifadoTab.tsx:2074 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E (embForm.faltando \|\| []).some((l: ItemE) => porKitDigitado(l.por_kit) > 0) | AlmoxarifadoTab.tsx:2091 |
| campo | input "Produto" | AlmoxarifadoTab.tsx:2095 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E readOnly={!!embForm.auto} | AlmoxarifadoTab.tsx:2112 |
| campo | input "Serial ACN" | AlmoxarifadoTab.tsx:2098 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) | AlmoxarifadoTab.tsx:2115 |
| botão ou clique | Botao: "Remover linha" [onClick={async () => { if (!await confirmarRemocao('esta linha do v…] | AlmoxarifadoTab.tsx:2102 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E !embForm.auto | AlmoxarifadoTab.tsx:2119 |
| pergunta | 'esta linha do volume' | AlmoxarifadoTab.tsx:2103 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E !embForm.auto | AlmoxarifadoTab.tsx:2120 |
| campo | input {`Sem número de série na linha ${i + 1}`} | AlmoxarifadoTab.tsx:2107 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E (embForm.auto \|\| !!(embForm.modeloSerial \|\| []).length \|\| cap.telecom) && !String(x.serial \|\| '').trim() | AlmoxarifadoTab.tsx:2124 |
| campo | input "por que está sem número?" | AlmoxarifadoTab.tsx:2110 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E (embForm.auto \|\| !!(embForm.modeloSerial \|\| []).length \|\| cap.telecom) && !String(x.serial \|\| '').trim() E x.sem_serial !== undefined | AlmoxarifadoTab.tsx:2127 |
| botão ou clique | Botao: + Linha [onClick={() => setEmbForm((f) => ({ ...f, itens: [...(f.itens \\|\\| …] | AlmoxarifadoTab.tsx:2120 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E !embForm.auto | AlmoxarifadoTab.tsx:2137 |
| campo | textarea "Um por linha" | AlmoxarifadoTab.tsx:2135 | modalEmbalagem E NÃO (ehVendaEnvioOp(modalEmbalagem)) E !conferencia.length | AlmoxarifadoTab.tsx:2152 |
| aviso ou selo | Não foi possível conferir quais itens exigem número de série ( ). Ao finalizar, o sistema confere de novo. | AlmoxarifadoTab.tsx:2146 | modalEmbalagem E conferencia.length > 0 E serialExigido.erro | AlmoxarifadoTab.tsx:2163 |
| campo | textarea "Um por linha" | AlmoxarifadoTab.tsx:2153 | modalEmbalagem E conferencia.length > 0 && !ehVendaEnvioOp(modalEmbalagem) | AlmoxarifadoTab.tsx:2170 |
| botão ou clique | Botao: [onClick={repetirEmbalagem}] | AlmoxarifadoTab.tsx:2166 | modalEmbalagem E ultimaEmb && serveParaARepeticao(ultimaEmb, modalEmbalagem.opl) E disabled={gravandoEmb} | AlmoxarifadoTab.tsx:2183 |
| campo | input "Ex: 12,5" | AlmoxarifadoTab.tsx:2177 | modalEmbalagem | AlmoxarifadoTab.tsx:2194 |
| campo | input {`alm-alt-${i}`} | AlmoxarifadoTab.tsx:2181 | modalEmbalagem | AlmoxarifadoTab.tsx:2198 |
| campo | input {`alm-larg-${i}`} | AlmoxarifadoTab.tsx:2185 | modalEmbalagem | AlmoxarifadoTab.tsx:2202 |
| campo | input {`alm-comp-${i}`} | AlmoxarifadoTab.tsx:2189 | modalEmbalagem | AlmoxarifadoTab.tsx:2206 |
| botão ou clique | Botao: {`Tirar o volume ${i + 1}`} [onClick={() => setEmbForm((f) => ({ ...f, caixas: caixasDoForm(f).f…] | AlmoxarifadoTab.tsx:2192 | modalEmbalagem E lista.length > 1 | AlmoxarifadoTab.tsx:2209 |
| botão ou clique | Botao: Adicionar volume [onClick={() => setEmbForm((f) => ({ ...f, caixas: [...caixasDoForm(…] | AlmoxarifadoTab.tsx:2199 | modalEmbalagem | AlmoxarifadoTab.tsx:2216 |
| campo | textarea "alm-obs" | AlmoxarifadoTab.tsx:2207 | modalEmbalagem | AlmoxarifadoTab.tsx:2224 |
| campo | CampoFotosDoEnvio | AlmoxarifadoTab.tsx:2215 | modalEmbalagem E desativado={salvandoEmb} | AlmoxarifadoTab.tsx:2232 |
| aba ou filtro | Chips {[ { id: 'CIF', rotulo: 'CIF — a empresa paga' }, { id: 'FOB', rotulo: 'FOB — o cliente paga' }, ]} | AlmoxarifadoTab.tsx:2230 | modalEmbalagem | AlmoxarifadoTab.tsx:2247 |
| botão ou clique | Botao: Avisando… Comercial avisado Avisar o Comercial [onClick={() => avisarOComercial(faltas)}] | AlmoxarifadoTab.tsx:2307 | modalEmbalagem E faltas.length > 0 E disabled={avisoComercial.enviando \|\| !!avisoComercial.feito} | AlmoxarifadoTab.tsx:2324 |
| link e endereço | irParaPasso(f.bloco, f.alvo) | AlmoxarifadoTab.tsx:2325 | modalEmbalagem | AlmoxarifadoTab.tsx:1987 |
| botão ou clique | Botao: Cancelar [onClick={fecharEmbalagem}] | AlmoxarifadoTab.tsx:2326 | modalEmbalagem E disabled={gravandoEmb} | AlmoxarifadoTab.tsx:1986 |
| botão ou clique | Botao: Salvando... `Registrar a minha parte (o frete único abre quando o ${outroSetor(setor)} terminar)` Salv… | AlmoxarifadoTab.tsx:2327 | modalEmbalagem E disabled={gravandoEmb} | AlmoxarifadoTab.tsx:1968 |
| janela ou peça | ComplementoDeRemessa: [onFechar={() => setModalComplemento(null)}] | AlmoxarifadoTab.tsx:2351 | modalComplemento | AlmoxarifadoTab.tsx:2344 |
| janela | "modal-overlay" | AlmoxarifadoTab.tsx:2357 | modalSeriais | AlmoxarifadoTab.tsx:2350 |
| aviso ou selo | Não foi possível conferir quais itens exigem número de série ( ). Ao confirmar, o sistema confere de novo. | AlmoxarifadoTab.tsx:2381 | modalSeriais E serialExigido.erro | AlmoxarifadoTab.tsx:2384 |
| campo | textarea "Um por linha ou separados por vírgula. Ex: SN-00123, SN-00124..." | AlmoxarifadoTab.tsx:2391 | modalSeriais | AlmoxarifadoTab.tsx:2394 |
| botão ou clique | Botao: kit Confirmando... CONFIRMAR KIT COM PENDÊNCIA CONFIRMAR E LIBERAR AO COMERCIAL CONFIRMAR KITING 100% … | AlmoxarifadoTab.tsx:2397 | modalSeriais E disabled={ocupado('kit')} | AlmoxarifadoTab.tsx:2352 |
| botão ou clique | Botao: separacao Salvando... SALVAR SEPARAÇÃO [onClick={salvarSeparacaoParcial}] | AlmoxarifadoTab.tsx:2402 | modalSeriais E conferencia.length > 0 E disabled={salvandoSeparacao \|\| ocupado('separacao')} | AlmoxarifadoTab.tsx:2357 |
| botão ou clique | Botao: Cancelar [onClick={fecharKit}] | AlmoxarifadoTab.tsx:2408 | modalSeriais E disabled={ocupado('kit') \|\| ocupado('separacao')} | AlmoxarifadoTab.tsx:2363 |
| janela ou peça | JanelaDePedirItem: [onFechar={() => setPedindoNoKit(null)}] | AlmoxarifadoTab.tsx:2415 | pedindoNoKit | AlmoxarifadoTab.tsx:2403 |
| mensagem | r.setor ? `Demanda ${r.referencia} aberta para o setor ${r.setor}; a OP ${opl.opl} passa a esperar o material… | AlmoxarifadoTab.tsx:2420 | pedindoNoKit | AlmoxarifadoTab.tsx:2408 |
| mensagem | `O pedido saiu, mas o PCP e o Compras NÃO foram avisados: ${r.avisoFalhou}` | AlmoxarifadoTab.tsx:2421 | pedindoNoKit E se r.avisoFalhou | AlmoxarifadoTab.tsx:2409 |
| mensagem | `O aviso saiu, mas o andamento da OP ${opl.opl} não foi gravado (${r.semAndamento}).` | AlmoxarifadoTab.tsx:2422 | pedindoNoKit E se r.semAndamento | AlmoxarifadoTab.tsx:2410 |
| janela ou peça | ModalContagem: [onClose={() => setContandoNoKit(null)}] | AlmoxarifadoTab.tsx:2429 | contandoNoKit | AlmoxarifadoTab.tsx:2417 |
| janela ou peça | ModalKitingLoteEnvio: [onClose={() => setModalKitEnvioLote(null)}] | AlmoxarifadoTab.tsx:2442 | modalKitEnvioLote | AlmoxarifadoTab.tsx:2430 |
| janela ou peça | ModalKitingLoteEnvio: [onClose={() => setModalKitSerialLote(null)}] | AlmoxarifadoTab.tsx:2446 | modalKitSerialLote | AlmoxarifadoTab.tsx:2434 |
| janela ou peça | ModalDevolverOp: [onClose={() => setModalDevolver(null)}] | AlmoxarifadoTab.tsx:2450 | modalDevolver | AlmoxarifadoTab.tsx:2438 |
| janela ou peça | JanelaDosSeriaisDoLote: [onFechar={() => setModalSeriaisLote(null)}] | AlmoxarifadoTab.tsx:2459 | modalSeriaisLote | AlmoxarifadoTab.tsx:2447 |

## src/OpItens.tsx (19)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Imprimir lista [onClick={() => { if (!imprimirListaDeSeparacao(opl, linhas, setor, …] | OpItens.tsx:640 | opl | OpItens.tsx:640 |
| impressão ou planilha | imprimirListaDeSeparacao | OpItens.tsx:641 | opl | OpItens.tsx:641 |
| mensagem | 'Não foi possível abrir a janela de impressão: o navegador bloqueou. Libere as janelas deste site e tente de … | OpItens.tsx:641 | opl E se !imprimirListaDeSeparacao(opl, linhas, setor, locais) | OpItens.tsx:641 |
| botão ou clique | Botao: desmarcar tudo marcar tudo que tem saldo [onClick={() => marcarTudo(!tudo)}] | OpItens.tsx:645 | sempre | OpItens.tsx:645 |
| coluna | (sem texto) | OpItens.tsx:652 | sempre | OpItens.tsx:652 |
| coluna | Item | OpItens.tsx:653 | sempre | OpItens.tsx:653 |
| coluna | BOM | OpItens.tsx:654 | sempre | OpItens.tsx:654 |
| coluna | Separado | OpItens.tsx:655 | sempre | OpItens.tsx:655 |
| coluna | Serial(is) | OpItens.tsx:656 | comSerial | OpItens.tsx:656 |
| coluna | Observação | OpItens.tsx:657 | sempre | OpItens.tsx:657 |
| campo | input {`Separar ${l.nome}`} | OpItens.tsx:678 | disabled={travado} | OpItens.tsx:678 |
| aviso ou selo | <SeloDoLocal local={l.item_id ? locais[String(l.item_id)] : null} /> | OpItens.tsx:685 | sempre | OpItens.tsx:685 |
| botão ou clique | Botao: Pedir [onClick={() => onPedir(l)}] | OpItens.tsx:690 | NÃO (pedidoDaLinha?.(l)) E onPedir && faltaDaLinha(l) > 0 | OpItens.tsx:690 |
| botão ou clique | Botao: Contar agora [onClick={() => onContar(l)}] | OpItens.tsx:693 | st.semSaldo E onContar && l.item_id | OpItens.tsx:693 |
| campo | input {`Separado de ${l.nome}`} | OpItens.tsx:698 | sempre | OpItens.tsx:698 |
| campo | input {num(l.planejado) > 1 ? 'ex.: SN1, SN2' : marcaSerial ? 'nº de série' : 'nº de série, se tiver'} | OpItens.tsx:705 | comSerial | OpItens.tsx:705 |
| campo | input {`Sem número de série: ${l.nome}`} | OpItens.tsx:726 | comSerial E marcaSerial | OpItens.tsx:726 |
| campo | input "por que está sem número?" | OpItens.tsx:730 | comSerial E marcaSerial && semNumero | OpItens.tsx:730 |
| campo | input {dicaDaObservacao(l, { tentouConfirmar: mostrarFaltas })} | OpItens.tsx:737 | sempre | OpItens.tsx:737 |

## src/ComplementoDeRemessa.tsx (25)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Não consegui ler os complementos desta OP (${erroLeitura}). Feche a janela e tente de novo.` | ComplementoDeRemessa.tsx:60 | se erroLeitura | ComplementoDeRemessa.tsx:62 |
| mensagem | erroData | ComplementoDeRemessa.tsx:61 | se erroData | ComplementoDeRemessa.tsx:63 |
| mensagem | erro | ComplementoDeRemessa.tsx:62 | se erro | ComplementoDeRemessa.tsx:64 |
| mensagem | `Não consegui conferir os complementos já registrados (${fresco.erro}). Nada foi gravado.` | ComplementoDeRemessa.tsx:68 | se fresco.erro | ComplementoDeRemessa.tsx:70 |
| mensagem | `O pendente desta remessa mudou enquanto a janela estava aberta. ${erroFresco}` | ComplementoDeRemessa.tsx:71 | se erroFresco | ComplementoDeRemessa.tsx:73 |
| mensagem | 'Não foi possível gravar o complemento: ' + (error?.message \|\| 'sem resposta') + '. Nada foi enviado; tente… | ComplementoDeRemessa.tsx:77 | se error \|\| !nova?.[0]?.id | ComplementoDeRemessa.tsx:79 |
| mensagem | `O complemento foi registrado, mas o histórico da OP ${opl.opl} não foi gravado: ${erroLog.message}` | ComplementoDeRemessa.tsx:87 | se erroLog | ComplementoDeRemessa.tsx:89 |
| mensagem | falhaFotos | ComplementoDeRemessa.tsx:96 | se falhaFotos | ComplementoDeRemessa.tsx:98 |
| pergunta | `Motivo do cancelamento do complemento enviado em ${diaBR(c.data_envio)} (${resumoItens(c.itens)}):` | ComplementoDeRemessa.tsx:104 | sempre | ComplementoDeRemessa.tsx:106 |
| mensagem | 'Escreva o motivo do cancelamento.' | ComplementoDeRemessa.tsx:106 | se !String(motivo).trim() | ComplementoDeRemessa.tsx:108 |
| mensagem | 'Não foi possível cancelar o complemento: ' + (error?.message \|\| 'ele já estava cancelado') + '.' | ComplementoDeRemessa.tsx:110 | se error \|\| !ok?.length | ComplementoDeRemessa.tsx:112 |
| botão ou clique | div: Complemento de remessa — OP Não consegui ler os complementos desta OP ( ). Feche a janela e tente de nov… | ComplementoDeRemessa.tsx:120 | sempre | ComplementoDeRemessa.tsx:122 (clicar fora continua fechando, pela regra geral das janelas: intacta fecha, mexida pergunta) |
| aviso ou selo | Não consegui ler os complementos desta OP ( ). Feche a janela e tente de novo. | ComplementoDeRemessa.tsx:126 | erroLeitura | ComplementoDeRemessa.tsx:128 |
| aviso ou selo | Não falta enviar nenhum item desta OP. | ComplementoDeRemessa.tsx:127 | !carregando && !erroLeitura && !comPendencia.length | ComplementoDeRemessa.tsx:129 |
| campo | select "comp-remessa" | ComplementoDeRemessa.tsx:132 | selecionaveis.length > 1 | ComplementoDeRemessa.tsx:134 |
| campo | input {`Item ${l.nome}`} | ComplementoDeRemessa.tsx:145 | remessa && pendente.length > 0 E readOnly=true | ComplementoDeRemessa.tsx:147 |
| campo | input {`Quantas unidades de ${l.nome} saem agora`} | ComplementoDeRemessa.tsx:146 | remessa && pendente.length > 0 | ComplementoDeRemessa.tsx:148 |
| campo | input "comp-data" | ComplementoDeRemessa.tsx:155 | remessa && pendente.length > 0 | ComplementoDeRemessa.tsx:157 |
| campo | input "comp-rastreio" | ComplementoDeRemessa.tsx:159 | remessa && pendente.length > 0 | ComplementoDeRemessa.tsx:161 |
| campo | input "comp-nf" | ComplementoDeRemessa.tsx:163 | remessa && pendente.length > 0 | ComplementoDeRemessa.tsx:165 |
| campo | textarea "comp-obs" | ComplementoDeRemessa.tsx:169 | remessa && pendente.length > 0 | ComplementoDeRemessa.tsx:171 |
| campo | CampoFotosDoEnvio | ComplementoDeRemessa.tsx:171 | remessa && pendente.length > 0 E desativado={salvando} | ComplementoDeRemessa.tsx:173 |
| botão ou clique | Botao: Cancelar complemento [onClick={() => cancelar(c)}] | ComplementoDeRemessa.tsx:180 | doRemessa.length > 0 | ComplementoDeRemessa.tsx:182 |
| botão ou clique | Botao: Fechar [onClick={onFechar}] | ComplementoDeRemessa.tsx:187 | sempre | ComplementoDeRemessa.tsx:125 |
| botão ou clique | Botao: Registrar complemento [onClick={gravar}] | ComplementoDeRemessa.tsx:188 | disabled={salvando \|\| !remessa \|\| !pendente.length \|\| !!erroLeitura} | ComplementoDeRemessa.tsx:124 |

## src/KitingLoteEnvio.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Faltam produto ou serial em ${faltando.length} linha(s). Preencha todas (peça sem número: marque "sem número… | KitingLoteEnvio.tsx:79 | se faltando.length | KitingLoteEnvio.tsx:80 |
| mensagem | `O serial ${repetido} aparece mais de uma vez.` | KitingLoteEnvio.tsx:82 | se repetido | KitingLoteEnvio.tsx:83 |
| janela | "modal-overlay" | KitingLoteEnvio.tsx:94 | sempre | KitingLoteEnvio.tsx:95 |
| campo | input "Produto padrão (preenche as linhas sem produto)" | KitingLoteEnvio.tsx:110 | !linhas.every(l => l.fixo) | KitingLoteEnvio.tsx:113 |
| botão ou clique | Botao: Aplicar [onClick={aplicarProdutoPadrao}] | KitingLoteEnvio.tsx:112 | !linhas.every(l => l.fixo) | KitingLoteEnvio.tsx:115 |
| coluna | Unidade | KitingLoteEnvio.tsx:122 | sempre | KitingLoteEnvio.tsx:125 |
| coluna | Produto | KitingLoteEnvio.tsx:123 | sempre | KitingLoteEnvio.tsx:126 |
| coluna | Serial ACN | KitingLoteEnvio.tsx:124 | sempre | KitingLoteEnvio.tsx:127 |
| campo | input {`Produto ${l.opl} linha ${i + 1}`} | KitingLoteEnvio.tsx:137 | readOnly={!!l.fixo} | KitingLoteEnvio.tsx:140 |
| campo | input {`Serial ${l.opl} linha ${i + 1}`} | KitingLoteEnvio.tsx:141 | sempre | KitingLoteEnvio.tsx:144 |
| campo | input {`Sem número de série ${l.opl} linha ${i + 1}`} | KitingLoteEnvio.tsx:145 | exigida(l) && !l.serial.trim() | KitingLoteEnvio.tsx:148 |
| campo | input "por que está sem número?" | KitingLoteEnvio.tsx:147 | exigida(l) && !l.serial.trim() E l.sem_serial !== undefined | KitingLoteEnvio.tsx:150 |
| botão ou clique | Botao: Aplicando... `Kit 100% nas ${ops.length} unidades` [onClick={confirmar}] | KitingLoteEnvio.tsx:161 | disabled={salvando} | KitingLoteEnvio.tsx:97 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | KitingLoteEnvio.tsx:164 | disabled={salvando} | KitingLoteEnvio.tsx:100 |

## src/PedirItemDoKitTela.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay acn-est-sobre" | PedirItemDoKitTela.tsx:44 | sempre | PedirItemDoKitTela.tsx:47 |
| campo | input "alm-pedir-qtd" | PedirItemDoKitTela.tsx:58 | sempre | PedirItemDoKitTela.tsx:65 |
| campo | textarea "Ex.: acabou na prateleira; a caixa veio com menos" | PedirItemDoKitTela.tsx:60 | sempre | PedirItemDoKitTela.tsx:69 |
| aviso ou selo | <Faixa tom="erro"> | PedirItemDoKitTela.tsx:62 | erro | PedirItemDoKitTela.tsx:72 |
| botão ou clique | Botao: Pedindo... Pedir [onClick={pedir}] | PedirItemDoKitTela.tsx:64 | disabled={enviando} | PedirItemDoKitTela.tsx:49 |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | PedirItemDoKitTela.tsx:65 | disabled={enviando} | PedirItemDoKitTela.tsx:50 |

## src/FaltasDaEmbalagemTela.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | button: pronto pendente `${p.faltam} ${p.faltam === 1 ? 'falta' : 'faltam'}` opcional opcional ok [onClick={(… | FaltasDaEmbalagemTela.tsx:26 | sempre | FaltasDaEmbalagemTela.tsx:26 |
| botão ou clique | button: Ver o destino Recolher [onClick={onAlternar}] | FaltasDaEmbalagemTela.tsx:47 | onAlternar | FaltasDaEmbalagemTela.tsx:47 |
| botão ou clique | button: [onClick={() => onIr(f)}] | FaltasDaEmbalagemTela.tsx:65 | sempre | FaltasDaEmbalagemTela.tsx:65 |

## src/FotosDoEnvio.tsx (4)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Fotos da mercadoria enviada" | FotosDoEnvio.tsx:61 | sempre | FotosDoEnvio.tsx:61 |
| botão ou clique | Botao: Anexar fotos [onClick={() => campo.current?.click()}] | FotosDoEnvio.tsx:62 | disabled={desativado \|\| fotos.length >= MAXIMO_DE_FOTOS} | FotosDoEnvio.tsx:62 |
| aviso ou selo | <Faixa tom="erro"> | FotosDoEnvio.tsx:64 | recusas.length > 0 | FotosDoEnvio.tsx:64 |
| botão ou clique | Botao: {'Tirar ' + f.name} [onClick={() => onChange(fotos.filter(x => x !== f))}] | FotosDoEnvio.tsx:71 | fotos.length > 0 E disabled={desativado} | FotosDoEnvio.tsx:71 |

## src/RetiradasTela.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "ret-fob-quando" | RetiradasTela.tsx:167 | disabled={desativado} | RetiradasTela.tsx:167 |
| campo | input "Cliente, transportadora dele…" | RetiradasTela.tsx:171 | disabled={desativado} | RetiradasTela.tsx:171 |

## O que mudou de lugar ou de nome (nada saiu)

| Antes | Agora |
|---|---|
| Janelas sem X | com X, que faz o mesmo que Cancelar (ou Fechar) |
| CONFIRMAR KITING 100%, CONFIRMAR KIT COM PENDÊNCIA, CONFIRMAR E LIBERAR AO COMERCIAL, SALVAR SEPARAÇÃO | os mesmos nomes, sem maiúsculas |
| Cliente e fluxo no corpo da janela de embalar | embaixo do título; a do kit passou a dizer também o cliente |
| Cancelar antes do botão principal (embalar, complemento) | o principal primeiro, como nas outras janelas novas; a linha "Falta: …" vem depois deles e, no celular, em cima |
| Complemento de remessa: Fechar e Registrar | Registrar primeiro |
| Kit em lote no celular: tabela que passava da tela | um cartão por peça |

## Consultas, gravações e permissões

Nenhuma mudou: nenhuma função que lê ou grava foi editada, só o desenho das janelas.
