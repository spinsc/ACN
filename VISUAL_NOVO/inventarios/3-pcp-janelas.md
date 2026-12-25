# Inventário: etapa 3, fatia 2 (Configurar OP, BOM e as outras janelas do PCP)

**Só desta fatia:** `ConfigurarOp.tsx`, `TopoDaOpTela.tsx`, `ColarListaDaBomTela.tsx`, `AplicarEstrutura.tsx`, `SolicitarDesenvolvimento.tsx`, `DevolverLoteTela.tsx`, e em `OpItens.tsx` só o editor da BOM e o copiar de outra OP.
**Aparecem também em outras telas:** `DevolverOp.tsx` e `DevolucaoItensTela.tsx` (Almoxarifado, Telecom, Adaptação), `RespostasEmLote.tsx` (edição da OP, Dossiê e lista do Comercial), `ResumoLoteOpl.tsx` (Comercial).
**Ficam para a etapa delas:** a conferência do kit de `OpItens.tsx` (etapa 4) e os itens vendidos (etapa 15).


Feito sobre `origin/main` 3679d3eb. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/ConfigurarOp.tsx (44)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Não foi possível gravar a marca "Sem estrutura" em: ${falhas.join('; ')}. As demais foram gravadas.` | ConfigurarOp.tsx:153 | se falhas.length | ConfigurarOp.tsx:155 |
| mensagem | `A marca não foi aplicada em ${fora.join(', ')}: a venda delas não tem essa linha na mesma posição.` | ConfigurarOp.tsx:154 | se fora.length | ConfigurarOp.tsx:156 |
| pergunta | fraseBomNaoSalva | ConfigurarOp.tsx:186 | bomFoiMexida(retratoDeQuandoAbriu.current, linhasRef.current, obsDigitado()) | ConfigurarOp.tsx:188 |
| pergunta | fraseSomaDobra(repetidas) | ConfigurarOp.tsx:193 | repetidas > 0 | ConfigurarOp.tsx:195 |
| pergunta | 'A lista que está na janela não foi salva. Trocar de grupo descarta o que foi montado. Continuar?' | ConfigurarOp.tsx:210 | bomFoiMexida(retratoDeQuandoAbriu.current, linhasRef.current, obsDigitado()) | ConfigurarOp.tsx:212 |
| pergunta | `Substituir a lista? ${antes === 1 ? 'A linha que está' : `As ${antes} linhas que estão`} na BOM desta janela… | ConfigurarOp.tsx:218 | antes | ConfigurarOp.tsx:220 |
| mensagem | 'Selecione ao menos uma OP.' | ConfigurarOp.tsx:225 | se !selecionadas.length | ConfigurarOp.tsx:227 |
| mensagem | `Não foi possível conferir os itens da lista no cadastro (${des.erro}). Nada foi gravado: tente de novo.` | ConfigurarOp.tsx:231 | se des.erro | ConfigurarOp.tsx:233 |
| mensagem | 'Preencha a BOM com pelo menos 1 item: o material ' + (lote ? 'de cada unidade.' : 'que será usado nesta OP.') | ConfigurarOp.tsx:235 | se barra.length E se barra[0].tipo === 'vazia' | ConfigurarOp.tsx:237 |
| mensagem | fraseDosBloqueios('salvar a BOM', barra) | ConfigurarOp.tsx:236 | se barra.length | ConfigurarOp.tsx:238 |
| pergunta | fraseDosAvisos(pontos) | ConfigurarOp.tsx:240 | pontos.length | ConfigurarOp.tsx:242 |
| mensagem | 'Não foi possível conferir a BOM que está gravada antes de salvar (' + explicarErroDoBanco(erroLeitura) + ').… | ConfigurarOp.tsx:245 | se erroLeitura \|\| !atuais | ConfigurarOp.tsx:247 |
| pergunta | fraseBomMudou(mudadas.map((o) => String(o.opl))) | ConfigurarOp.tsx:249 | mudadas.length | ConfigurarOp.tsx:251 |
| pergunta | `O recado para o Almoxarifado mudou enquanto a janela estava aberta (${comRecadoNovo.map((o) => String(o.opl)… | ConfigurarOp.tsx:254 | comRecadoNovo.length | ConfigurarOp.tsx:256 |
| mensagem | lote ? fraseDoLoteQueParou(String(o.opl), r.resultado, r.erro, salvas.length, 'foram gravadas') + ' A janela … | ConfigurarOp.tsx:271 | se r.resultado !== 'gravou' | ConfigurarOp.tsx:273 |
| mensagem | `A BOM foi gravada, mas o histórico de movimentação não: ${motivoDoHistorico}` | ConfigurarOp.tsx:294 | se salvas.length E se motivoDoHistorico | ConfigurarOp.tsx:296 |
| mensagem | `A BOM foi gravada, mas não foi possível guardar o que a estrutura do carro pede (${erroFoto}): se a estrutur… | ConfigurarOp.tsx:295 | se salvas.length E se erroFoto | ConfigurarOp.tsx:297 |
| mensagem | `BOM salva em ${salvas.length} OP(s). Agora o próximo grupo do lote: ${numerosCurtos(proximo.ops.map((o) => S… | ConfigurarOp.tsx:304 | se salvas.length E se proximo | ConfigurarOp.tsx:306 |
| janela | "modal-overlay" | ConfigurarOp.tsx:321 | sempre | ConfigurarOp.tsx:358 |
| aviso ou selo | — : …e mais unidade(s) devolvida(s). | ConfigurarOp.tsx:330 | devolvidas.length > 0 | ConfigurarOp.tsx:329 |
| aviso ou selo | na janela | ConfigurarOp.tsx:355 | lote E grupos.length > 1 E grupoMarcado(g) | ConfigurarOp.tsx:392 |
| botão ou clique | Botao: Configurar este grupo [onClick={() => { void trocarDeGrupo(g); }}] | ConfigurarOp.tsx:356 | lote E grupos.length > 1 E NÃO (grupoMarcado(g)) E disabled={!bomPronta \|\| salvando} | ConfigurarOp.tsx:393 |
| botão ou clique | Botao: Marcar todas [onClick={() => setMarcadas(Object.fromEntries(ops.map((o) => [o.id,…] | ConfigurarOp.tsx:367 | lote E disabled={selecionadas.length === ops.length} | ConfigurarOp.tsx:415 |
| botão ou clique | Botao: Desmarcar todas [onClick={() => setMarcadas({})}] | ConfigurarOp.tsx:368 | lote E disabled={!selecionadas.length} | ConfigurarOp.tsx:416 |
| campo | input | ConfigurarOp.tsx:374 | lote | ConfigurarOp.tsx:408 |
| aviso ou selo | ENVIO DIRETO AO CLIENTE Este item não requer linha de produção. Depois da BOM, o PCP faz apenas a separação n… | ConfigurarOp.tsx:384 | !lote && isEnvioDireto(ops[0]) | ConfigurarOp.tsx:423 |
| campo | input {`Sem estrutura: ${v.nome}`} | ConfigurarOp.tsx:399 | (ref?.itens_vendidos \|\| []).length > 0 E v.item_id && !idsConjunto.includes(String(v.item_id)) E disabled={gravandoMarca} | ConfigurarOp.tsx:344 |
| aviso ou selo | As OPs marcadas não têm o mesmo veículo e os mesmos itens vendidos . O material calculado abaixo é o da , e a… | ConfigurarOp.tsx:409 | lote && selecionadas.length > 0 && !iguais | ConfigurarOp.tsx:428 |
| mensagem | aviso | ConfigurarOp.tsx:428 | ref E se aviso | ConfigurarOp.tsx:447 |
| aviso ou selo | Esta lista já veio preenchida (calculada na venda ou copiada de outra OP): confira antes de salvar. | ConfigurarOp.tsx:436 | veioPreenchida.current | ConfigurarOp.tsx:457 |
| campo | BomEditor | ConfigurarOp.tsx:439 | sempre | ConfigurarOp.tsx:460 |
| campo | textarea "Detalhes da BOM, itens especiais, pendências..." | ConfigurarOp.tsx:443 | sempre | ConfigurarOp.tsx:464 |
| botão ou clique | Botao: Salvando... Montando a lista… `SALVAR CONFIGURAÇÃO DE ${selecionadas.length} OPs` SALVAR CONFIGURAÇÃO … | ConfigurarOp.tsx:456 | disabled={salvando \|\| !bomPronta} | ConfigurarOp.tsx:361 |
| botão ou clique | Botao: Solicitar desenvolvimento [onClick={() => setSolicitar({ itens: [] })}] | ConfigurarOp.tsx:459 | disabled={salvando} | ConfigurarOp.tsx:364 |
| botão ou clique | Botao: Cancelar [onClick={cancelar}] | ConfigurarOp.tsx:463 | disabled={salvando} | ConfigurarOp.tsx:368 |
| janela ou peça | ModalSolicitarDesenvolvimento: [onClose={() => setSolicitar(null)}] | ConfigurarOp.tsx:472 | solicitar | ConfigurarOp.tsx:477 |
| mensagem | 'Descreva o que a Serralheria precisa fazer.' | ConfigurarOp.tsx:492 | se !obs.trim() | ConfigurarOp.tsx:497 |
| mensagem | 'Não foi possível criar a demanda para a Serralheria: ' + explicarErroDoBanco(errDemanda) | ConfigurarOp.tsx:505 | se errDemanda | ConfigurarOp.tsx:510 |
| mensagem | `A demanda foi aberta para a Serralheria, mas a OP não foi marcada como "Liberado Parcial": ${explicarErroDoB… | ConfigurarOp.tsx:508 | se erroMarca | ConfigurarOp.tsx:513 |
| mensagem | `A liberação parcial foi aberta, mas o histórico de movimentação da OP não recebeu a linha: ${motivoDoHistori… | ConfigurarOp.tsx:515 | se motivoDoHistorico | ConfigurarOp.tsx:520 |
| janela | "modal-overlay" | ConfigurarOp.tsx:524 | sempre | ConfigurarOp.tsx:529 |
| campo | textarea "Descreva a parte metálica/estrutural a ser feita..." | ConfigurarOp.tsx:536 | sempre | ConfigurarOp.tsx:541 |
| botão ou clique | Botao: Enviando... ENVIAR PARA SERRALHERIA [onClick={enviar}] | ConfigurarOp.tsx:542 | disabled={enviando} | ConfigurarOp.tsx:532 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ConfigurarOp.tsx:543 | disabled={enviando} | ConfigurarOp.tsx:533 |

## src/TopoDaOpTela.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Anexos ` da ${referencia.opl}` ( … ) [onClick={() => setVendoAnexos(true)}] | TopoDaOpTela.tsx:33 | sempre | TopoDaOpTela.tsx:45 |
| botão ou clique | Botao: Recolher os textos Ver os textos inteiros [onClick={() => setAberto((v) => !v)}] | TopoDaOpTela.tsx:49 | longo | TopoDaOpTela.tsx:61 |
| janela ou peça | ModalAnexos: [onClose={() => { setVendoAnexos(false); recontar(); }}] | TopoDaOpTela.tsx:54 | vendoAnexos | TopoDaOpTela.tsx:66 |

## src/ColarListaDaBomTela.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Colar lista (código e quantidade) [onClick={() => setAberto(true)}] | ColarListaDaBomTela.tsx:39 | se !aberto | ColarListaDaBomTela.tsx:39 |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | ColarListaDaBomTela.tsx:49 | sempre | ColarListaDaBomTela.tsx:49 |
| campo | textarea {'1177;2\n305;8'} | ColarListaDaBomTela.tsx:54 | sempre | ColarListaDaBomTela.tsx:54 |
| botão ou clique | Botao: Conferindo… Conferir com o cadastro [onClick={conferir}] | ColarListaDaBomTela.tsx:57 | disabled={lendo \|\| !texto.trim()} | ColarListaDaBomTela.tsx:57 |
| botão ou clique | Botao: Somar à lista atual [onClick={() => jogar('somar')}] | ColarListaDaBomTela.tsx:81 | vista E vista.prontas.length > 0 | ColarListaDaBomTela.tsx:81 |
| botão ou clique | Botao: Substituir a lista [onClick={() => jogar('substituir')}] | ColarListaDaBomTela.tsx:82 | vista E vista.prontas.length > 0 | ColarListaDaBomTela.tsx:82 |

## src/AplicarEstrutura.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Aplicar na BOM [onClick={() => { onAjustarBom(mudouDepois, e.conj?.[0]?.nome); setF…] | AplicarEstrutura.tsx:166 | mudouDepois.length > 0 E onAjustarBom | AplicarEstrutura.tsx:166 |
| botão ou clique | Botao: Aplicar na BOM [onClick={() => { onAjustarBom(e.mudou, e.conj?.[0]?.nome); linhasBa…] | AplicarEstrutura.tsx:192 | e.mudou?.length > 0 E onAjustarBom | AplicarEstrutura.tsx:192 |
| botão ou clique | Botao: Solicitar desenvolvimento [onClick={() => onSolicitarDesenvolvimento(e.semEstrutura)}] | AplicarEstrutura.tsx:218 | e.semEstrutura?.length > 0 E onSolicitarDesenvolvimento | AplicarEstrutura.tsx:218 |
| botão ou clique | Botao: Solicitar desenvolvimento [onClick={() => onSolicitarDesenvolvimento(e.semRegra.map((s: Livre)…] | AplicarEstrutura.tsx:247 | e.semRegra?.length > 0 E onSolicitarDesenvolvimento | AplicarEstrutura.tsx:247 |
| botão ou clique | Botao: Responder agora ` (${opsParaResponder!.length} OPs)` [onClick={() => setResponder(true)}] | AplicarEstrutura.tsx:266 | e.pendentes?.length > 0 | AplicarEstrutura.tsx:266 |
| botão ou clique | Botao: rever respostas [onClick={() => setResponder(true)}] | AplicarEstrutura.tsx:276 | !(e.pendentes?.length > 0) && e.totalPerguntas > 0 | AplicarEstrutura.tsx:276 |
| janela ou peça | RespostasEmLote: [onClose={() => setResponder(false)}] | AplicarEstrutura.tsx:282 | responder | AplicarEstrutura.tsx:282 |
| botão ou clique | Botao: esconder as linhas ver as linhas [onClick={() => setVerLinhas((v) => !v)}] | AplicarEstrutura.tsx:290 | e.linhas?.length > 0 E linhasRecolhidas | AplicarEstrutura.tsx:290 |
| botão ou clique | Botao: Jogar na BOM `Completar a BOM (faltam ${conf.faltam.length})` Tirar o Conjunto Elétrico da lista [onCl… | AplicarEstrutura.tsx:314 | e.linhas?.length > 0 E (!conf \|\| conf.faltam.length > 0 \|\| conjNaBom) | AplicarEstrutura.tsx:314 |

## src/RespostasEmLote.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "quantidade" | RespostasEmLote.tsx:85 | ehQuantidade(p) | RespostasEmLote.tsx:87 |
| aba ou filtro | Chips {(p.opcoes \|\| []).map((o: Livre) => ({ id: o.id, rotulo: o.rotulo }))} | RespostasEmLote.tsx:93 | !ehQuantidade(p) && (p.opcoes \|\| []).length > 0 | RespostasEmLote.tsx:95 |
| pergunta | aviso | RespostasEmLote.tsx:256 | sempre | RespostasEmLote.tsx:258 |
| pergunta | `Atualizar também a BOM de ${difs.length} OP(s) agora?\n\nTira da lista só o que saiu (até o que ela tem) e p… | RespostasEmLote.tsx:258 | difs.length > 0 | RespostasEmLote.tsx:260 |
| mensagem | 'As respostas foram gravadas, mas a BOM pede atenção:\n' + falhasBom.join('\n') | RespostasEmLote.tsx:301 | se falhasBom.length | RespostasEmLote.tsx:303 |
| janela | "modal-overlay acn-rpl-ov" | RespostasEmLote.tsx:314 | sempre | RespostasEmLote.tsx:316 |
| botão ou clique | ListaDePerguntas: [onEscolher={escolherPadrao}] | RespostasEmLote.tsx:360 | !carregando && !falha E total > 0 && perguntas.length > 0 | RespostasEmLote.tsx:361 |
| botão ou clique | Botao: voltar ao padrão [onClick={() => voltarAoPadrao(o)}] | RespostasEmLote.tsx:377 | !carregando && !falha E total > 0 && perguntas.length > 0 E ex | RespostasEmLote.tsx:378 |
| botão ou clique | Botao: responder diferente [onClick={() => setAbertas(a => ({ ...a, [o.id]: true }))}] | RespostasEmLote.tsx:378 | !carregando && !falha E total > 0 && perguntas.length > 0 E !abertas[o.id] | RespostasEmLote.tsx:379 |
| botão ou clique | ListaDePerguntas: [onEscolher={(p: PerguntaE, op?: OpcaoE \\| null) => escolherExcecao(o, …] | RespostasEmLote.tsx:382 | !carregando && !falha E total > 0 && perguntas.length > 0 E abertas[o.id] | RespostasEmLote.tsx:383 |
| botão ou clique | Botao: Gravando… `Salvar as respostas em ${total} OP(s)` [onClick={salvar}] | RespostasEmLote.tsx:401 | disabled={salvando \|\| carregando \|\| !total \|\| !perguntas.length} | RespostasEmLote.tsx:318 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | RespostasEmLote.tsx:405 | disabled={salvando} | RespostasEmLote.tsx:322 |

## src/OpItens.tsx (52)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'Os itens da formação já estão na lista.\n\nTrocar os que vieram dela pelos de agora? O que você digitou à mã… | OpItens.tsx:138 | se carros !== undefined E jaPreenchidos.some(i => i.da_formacao) | OpItens.tsx:139 |
| botão ou clique | Botao: Carregando... Carregar da formação oficial [onClick={carregar}] | OpItens.tsx:163 | temVinculo E disabled={carregando} | OpItens.tsx:164 |
| botão ou clique | Botao: ÷ Dividir por unidades [onClick={dividir}] | OpItens.tsx:168 | unidades > 1 && itensPreenchidos(itens).length > 0 | OpItens.tsx:169 |
| botão ou clique | Botao: Corrigir para por carro [onClick={corrigirSuspeitos}] | OpItens.tsx:177 | suspeitos.length > 0 | OpItens.tsx:178 |
| campo | ItensDemandaEditor | OpItens.tsx:180 | sempre | OpItens.tsx:181 |
| mensagem | `Não consegui conferir os itens que vêm incluídos (${e?.message \|\| e}). Confira se o amplificador da barra … | OpItens.tsx:250 | sempre | OpItens.tsx:251 |
| botão ou clique | Botao: Copiar a lista de outra OP [onClick={abrir}] | OpItens.tsx:311 | se !aberto | OpItens.tsx:312 |
| botão ou clique | Botao: "Fechar" [onClick={() => { setAberto(false); setEscolhidaId(''); }}] | OpItens.tsx:321 | sempre | OpItens.tsx:322 |
| campo | SelectBusca "— procure a OP pelo número, cliente ou veículo —" | OpItens.tsx:332 | NÃO (carregando) E NÃO (!ops.length) | OpItens.tsx:333 |
| campo | input | OpItens.tsx:346 | NÃO (carregando) E NÃO (!ops.length) E origem E precisaAjuste | OpItens.tsx:347 |
| botão ou clique | Botao: Somar à lista atual [onClick={() => { onCopiar(linhasCopiadas(), 'somar'); setAberto(fal…] | OpItens.tsx:359 | NÃO (carregando) E NÃO (!ops.length) E origem | OpItens.tsx:360 |
| botão ou clique | Botao: Substituir a lista [onClick={() => { onCopiar(linhasCopiadas(), 'substituir'); setAbert…] | OpItens.tsx:362 | NÃO (carregando) E NÃO (!ops.length) E origem | OpItens.tsx:363 |
| mensagem | `Não foi possível gravar a marca de serial de "${l.nome}": ${erro}` | OpItens.tsx:394 | se erro | OpItens.tsx:395 |
| mensagem | tem ? `"${l.nome}" passou a ter número de série (fica no Cadastro de itens, vale para todas as OPs).` : `"${l… | OpItens.tsx:396 | sempre | OpItens.tsx:397 |
| mensagem | 'Os itens vendidos não têm estrutura nem código do cadastro para sugerir a BOM' + (fora.length ? ` (não achei… | OpItens.tsx:437 | se !sug.length | OpItens.tsx:438 |
| mensagem | 'A BOM já tem todos os itens que o vendido sugere.' | OpItens.tsx:442 | se !novas.length | OpItens.tsx:443 |
| mensagem | `A BOM foi sugerida, mas estes itens vendidos não estão no cadastro (nem com o mesmo nome) e ficaram de fora:… | OpItens.tsx:445 | se fora.length | OpItens.tsx:446 |
| pergunta | `Limpar a BOM? ${qtdPreenchidas === 1 ? 'A única linha sai' : `As ${qtdPreenchidas} linhas saem`} da lista de… | OpItens.tsx:453 | sempre | OpItens.tsx:454 |
| mensagem | 'BOM limpa. Monte a lista de novo pela estrutura do carro, por "Sugerir pelo que foi vendido" ou buscando os … | OpItens.tsx:455 | sempre | OpItens.tsx:456 |
| botão ou clique | Botao: Limpar a BOM [onClick={limpar}] | OpItens.tsx:465 | (vendidos.length > 0 \|\| mostrarLimpar) E mostrarLimpar E disabled={sugerindo} | OpItens.tsx:466 |
| botão ou clique | Botao: Montando... Sugerir pelo que foi vendido [onClick={sugerir}] | OpItens.tsx:471 | (vendidos.length > 0 \|\| mostrarLimpar) E vendidos.length > 0 E disabled={sugerindo} | OpItens.tsx:472 |
| botão ou clique | BuscaCadastro: "Item do cadastro (ou kit, que abre nos itens)" [onEscolher={(s, peloTeclado) => escolher(i, s… | OpItens.tsx:485 | NÃO (cabecalho) | OpItens.tsx:488 |
| pergunta | i | OpItens.tsx:487 | NÃO (cabecalho) | OpItens.tsx:490 |
| campo | input "Quantidade na BOM" | OpItens.tsx:492 | NÃO (cabecalho) | OpItens.tsx:495 |
| campo | input "Descrição" | OpItens.tsx:496 | NÃO (cabecalho) | OpItens.tsx:499 |
| campo | input {`Tem número de série: ${l.nome}`} | OpItens.tsx:501 | NÃO (cabecalho) E l.item_id && marcas[String(l.item_id)] E disabled={marcas[String(l.item_id)].conjunto \|\| gravandoMarca === String(l.item_id)} | OpItens.tsx:504 |
| botão ou clique | Botao: "Remover linha" [onClick={async () => { if (!await confirmarRemocao('esta linha da l…] | OpItens.tsx:505 | NÃO (cabecalho) | OpItens.tsx:508 |
| pergunta | 'esta linha da lista' | OpItens.tsx:506 | NÃO (cabecalho) | OpItens.tsx:509 |
| botão ou clique | Botao: +1 item [onClick={() => onChange([...lista, linhaBomVazia()])}] | OpItens.tsx:511 | sempre | OpItens.tsx:514 |
| botão ou clique | Botao: Imprimir lista [onClick={() => { if (!imprimirListaDeSeparacao(opl, linhas, setor, …] | OpItens.tsx:637 | opl | OpItens.tsx:640 |
| impressão ou planilha | imprimirListaDeSeparacao | OpItens.tsx:638 | opl | OpItens.tsx:641 |
| mensagem | 'Não foi possível abrir a janela de impressão: o navegador bloqueou. Libere as janelas deste site e tente de … | OpItens.tsx:638 | opl E se !imprimirListaDeSeparacao(opl, linhas, setor, locais) | OpItens.tsx:641 |
| botão ou clique | Botao: desmarcar tudo marcar tudo que tem saldo [onClick={() => marcarTudo(!tudo)}] | OpItens.tsx:642 | sempre | OpItens.tsx:645 |
| coluna | (sem texto) | OpItens.tsx:649 | sempre | OpItens.tsx:652 |
| coluna | Item | OpItens.tsx:650 | sempre | OpItens.tsx:653 |
| coluna | BOM | OpItens.tsx:651 | sempre | OpItens.tsx:654 |
| coluna | Separado | OpItens.tsx:652 | sempre | OpItens.tsx:655 |
| coluna | Serial(is) | OpItens.tsx:653 | comSerial | OpItens.tsx:656 |
| coluna | Observação | OpItens.tsx:654 | sempre | OpItens.tsx:657 |
| campo | input {`Separar ${l.nome}`} | OpItens.tsx:675 | disabled={travado} | OpItens.tsx:678 |
| aviso ou selo | <SeloDoLocal local={l.item_id ? locais[String(l.item_id)] : null} /> | OpItens.tsx:682 | sempre | OpItens.tsx:685 |
| botão ou clique | Botao: Pedir [onClick={() => onPedir(l)}] | OpItens.tsx:687 | NÃO (pedidoDaLinha?.(l)) E onPedir && faltaDaLinha(l) > 0 | OpItens.tsx:690 |
| botão ou clique | Botao: Contar agora [onClick={() => onContar(l)}] | OpItens.tsx:690 | st.semSaldo E onContar && l.item_id | OpItens.tsx:693 |
| campo | input {`Separado de ${l.nome}`} | OpItens.tsx:695 | sempre | OpItens.tsx:698 |
| campo | input {num(l.planejado) > 1 ? 'ex.: SN1, SN2' : marcaSerial ? 'nº de série' : 'nº de série, se tiver'} | OpItens.tsx:702 | comSerial | OpItens.tsx:705 |
| campo | input {`Sem número de série: ${l.nome}`} | OpItens.tsx:723 | comSerial E marcaSerial | OpItens.tsx:726 |
| campo | input "por que está sem número?" | OpItens.tsx:727 | comSerial E marcaSerial && semNumero | OpItens.tsx:730 |
| campo | input {dicaDaObservacao(l, { tentouConfirmar: mostrarFaltas })} | OpItens.tsx:734 | sempre | OpItens.tsx:737 |
| aviso ou selo | "Quem separa, serializa e embala esta linha" | OpItens.tsx:774 | vendidos.length E mostraSetor | OpItens.tsx:777 |
| coluna | Item | OpItens.tsx:785 | bom.length | OpItens.tsx:788 |
| coluna | BOM | OpItens.tsx:785 | bom.length | OpItens.tsx:788 |
| coluna | Separado | OpItens.tsx:785 | bom.length | OpItens.tsx:788 |

## src/SolicitarDesenvolvimento.tsx (16)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Descreva pelo menos um item que precisa ser desenvolvido.' | SolicitarDesenvolvimento.tsx:62 | se !validas.length | SolicitarDesenvolvimento.tsx:65 |
| mensagem | 'Não foi possível enviar o pedido à Engenharia: ' + explicarErroDoBanco(error \|\| { message: 'sem resposta d… | SolicitarDesenvolvimento.tsx:94 | se error \|\| !pedidoId | SolicitarDesenvolvimento.tsx:97 |
| mensagem | 'O pedido foi enviado, mas o aviso à Engenharia não saiu: ' + falhou | SolicitarDesenvolvimento.tsx:100 | se falhou | SolicitarDesenvolvimento.tsx:103 |
| janela | "modal-overlay" | SolicitarDesenvolvimento.tsx:109 | sempre | SolicitarDesenvolvimento.tsx:112 |
| campo | select "Tipo do item" | SolicitarDesenvolvimento.tsx:133 | sempre | SolicitarDesenvolvimento.tsx:129 |
| campo | input "O que é e para quê (medidas, material, onde fixa...)" | SolicitarDesenvolvimento.tsx:136 | sempre | SolicitarDesenvolvimento.tsx:132 |
| campo | select "Item vendido de origem" | SolicitarDesenvolvimento.tsx:138 | sempre | SolicitarDesenvolvimento.tsx:134 |
| botão ou clique | Botao: "Remover linha" [onClick={() => setLinhas(ls => (ls.length > 1 ? ls.filter((_, j) =>…] | SolicitarDesenvolvimento.tsx:142 | sempre | SolicitarDesenvolvimento.tsx:138 |
| botão ou clique | Botao: +1 item [onClick={() => setLinhas(ls => [...ls, linhaVazia()])}] | SolicitarDesenvolvimento.tsx:147 | sempre | SolicitarDesenvolvimento.tsx:143 |
| campo | input "pcp-preciso" | SolicitarDesenvolvimento.tsx:152 | sempre | SolicitarDesenvolvimento.tsx:148 |
| campo | select "pcp-responsavel" | SolicitarDesenvolvimento.tsx:156 | sempre | SolicitarDesenvolvimento.tsx:152 |
| campo | input | SolicitarDesenvolvimento.tsx:162 | sempre | SolicitarDesenvolvimento.tsx:158 |
| campo | textarea "Referência de outro carro parecido, o que já foi tentado..." | SolicitarDesenvolvimento.tsx:166 | sempre | SolicitarDesenvolvimento.tsx:162 |
| aviso ou selo | Um pedido só para as unidades do lote: a pendência vale para todas e fecha junto. | SolicitarDesenvolvimento.tsx:171 | lote | SolicitarDesenvolvimento.tsx:167 |
| botão ou clique | Botao: Enviando... ENVIAR PEDIDO À ENGENHARIA [onClick={enviar}] | SolicitarDesenvolvimento.tsx:175 | disabled={enviando} | SolicitarDesenvolvimento.tsx:115 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | SolicitarDesenvolvimento.tsx:176 | disabled={enviando} | SolicitarDesenvolvimento.tsx:116 |

## src/DevolverLoteTela.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Marque ao menos uma unidade para devolver.' | DevolverLoteTela.tsx:24 | se !escolhidas.length | DevolverLoteTela.tsx:28 |
| mensagem | erroDaTela | DevolverLoteTela.tsx:26 | se erroDaTela | DevolverLoteTela.tsx:30 |
| mensagem | `${parou}${feitas.length ? ` Antes dela, ${feitas.length} foram devolvidas.` : ' Nenhuma foi devolvida.'}` | DevolverLoteTela.tsx:42 | se parou | DevolverLoteTela.tsx:46 |
| mensagem | avisos.slice(0, 8).join('\n') + (avisos.length > 8 ? `\n… e mais ${avisos.length - 8}.` : '') | DevolverLoteTela.tsx:43 | se avisos.length | DevolverLoteTela.tsx:47 |
| mensagem | `${feitas.length} OP(s) devolvida(s) ao Comercial.` | DevolverLoteTela.tsx:44 | se !parou | DevolverLoteTela.tsx:48 |
| janela | "modal-overlay" | DevolverLoteTela.tsx:53 | sempre | DevolverLoteTela.tsx:58 |
| botão ou clique | Botao: Marcar todas [onClick={() => setMarcadas(new Set(restantes.map((o) => String(o.id…] | DevolverLoteTela.tsx:63 | disabled={escolhidas.length === restantes.length} | DevolverLoteTela.tsx:79 |
| botão ou clique | Botao: Desmarcar todas [onClick={() => setMarcadas(new Set())}] | DevolverLoteTela.tsx:64 | disabled={!escolhidas.length} | DevolverLoteTela.tsx:80 |
| campo | input | DevolverLoteTela.tsx:70 | sempre | DevolverLoteTela.tsx:73 |
| campo | select "dvl-categoria" | DevolverLoteTela.tsx:76 | sempre | DevolverLoteTela.tsx:85 |
| campo | textarea "Ex.: falta o veículo das unidades" | DevolverLoteTela.tsx:81 | sempre | DevolverLoteTela.tsx:92 |
| aviso ou selo | unidade(s) já foram devolvidas; o que está na lista é o que falta. | DevolverLoteTela.tsx:82 | restantes.length < ops.length | DevolverLoteTela.tsx:65 |
| botão ou clique | Botao: Devolvendo... `DEVOLVER ${escolhidas.length} OP(s)` [onClick={confirmar}] | DevolverLoteTela.tsx:85 | disabled={salvando \|\| !escolhidas.length} | DevolverLoteTela.tsx:60 |
| botão ou clique | Botao: Cancelar [onClick={() => { if (restantes.length < ops.length) onFeito(); else…] | DevolverLoteTela.tsx:88 | disabled={salvando} | DevolverLoteTela.tsx:63 |

## src/DevolverOp.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | erroDaTela | DevolverOp.tsx:139 | se erroDaTela | DevolverOp.tsx:143 |
| mensagem | /^Não foi possível/.test(r.erro) ? r.erro : 'Não foi possível devolver: ' + r.erro | DevolverOp.tsx:144 | se r.erro | DevolverOp.tsx:148 |
| mensagem | r.avisos.join('\n') | DevolverOp.tsx:145 | se r.avisos.length | DevolverOp.tsx:149 |
| janela | "modal-overlay" | DevolverOp.tsx:150 | sempre | DevolverOp.tsx:153 |
| campo | input | DevolverOp.tsx:163 | sempre | DevolverOp.tsx:168 |
| campo | select "dvo-categoria" | DevolverOp.tsx:175 | pedeCategoria(setorOrigem, destino) | DevolverOp.tsx:181 |
| campo | textarea "Ex.: serial errado na unidade /02" | DevolverOp.tsx:183 | sempre | DevolverOp.tsx:190 |
| aviso ou selo | Esta OP é mista: ao devolver, o que já foi feito se perde e será refeito — ; . | DevolverOp.tsx:186 | descartadas.length > 0 | DevolverOp.tsx:194 |
| botão ou clique | Botao: Devolvendo... CONFIRMAR DEVOLUÇÃO [onClick={confirmar}] | DevolverOp.tsx:190 | disabled={salvando} | DevolverOp.tsx:155 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | DevolverOp.tsx:193 | disabled={salvando} | DevolverOp.tsx:158 |

## src/DevolucaoItensTela.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | SelectMultiplo "Itens da lista desta OP…" | DevolucaoItensTela.tsx:32 | lista.length > 0 | DevolucaoItensTela.tsx:32 |
| botão ou clique | BuscaCadastro: "Item que faltava (procure no cadastro)…" [onEscolher={acrescentarDoCadastro}] | DevolucaoItensTela.tsx:34 | sempre | DevolucaoItensTela.tsx:34 |
| botão ou clique | Botao: × [onClick={() => tirar(i.chave)}] | DevolucaoItensTela.tsx:38 | doCadastro.length > 0 | DevolucaoItensTela.tsx:38 |

## src/ResumoLoteOpl.tsx (17)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: Lote unidades Pedido de compra do lote Liberar ao Fiscal O lote Cliente Faturamento ACN Modelo(s) · Flux… | ResumoLoteOpl.tsx:77 | sempre | ResumoLoteOpl.tsx:107 (o clique fora é o de todas as janelas) |
| aviso ou selo | unidades | ResumoLoteOpl.tsx:80 | sempre | ResumoLoteOpl.tsx:107 |
| botão ou clique | Botao: Pedido de compra do lote [onClick={onCompra}] | ResumoLoteOpl.tsx:82 | onCompra | ResumoLoteOpl.tsx:110 |
| botão ou clique | Botao: Liberar ao Fiscal [onClick={onLiberarFiscal}] | ResumoLoteOpl.tsx:83 | onLiberarFiscal && dados.prontasFiscal > 0 | ResumoLoteOpl.tsx:109 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | ResumoLoteOpl.tsx:84 | sempre | ResumoLoteOpl.tsx:107 (o X) |
| aviso ou selo | × | ResumoLoteOpl.tsx:117 | sempre | ResumoLoteOpl.tsx:100 |
| coluna | Código | ResumoLoteOpl.tsx:133 | NÃO (itensPrincipal.length === 0) | ResumoLoteOpl.tsx:134 |
| coluna | Item | ResumoLoteOpl.tsx:133 | NÃO (itensPrincipal.length === 0) | ResumoLoteOpl.tsx:134 |
| coluna | Qtd. por veículo | ResumoLoteOpl.tsx:133 | NÃO (itensPrincipal.length === 0) | ResumoLoteOpl.tsx:134 |
| coluna | Qtd. no lote | ResumoLoteOpl.tsx:133 | NÃO (itensPrincipal.length === 0) | ResumoLoteOpl.tsx:134 |
| coluna | OP | ResumoLoteOpl.tsx:147 | sempre | ResumoLoteOpl.tsx:146 |
| coluna | Etapa | ResumoLoteOpl.tsx:147 | sempre | ResumoLoteOpl.tsx:146 |
| coluna | Fluxo | ResumoLoteOpl.tsx:147 | fluxos.misto | ResumoLoteOpl.tsx:146 |
| coluna | Modelo | ResumoLoteOpl.tsx:147 | sempre | ResumoLoteOpl.tsx:146 |
| coluna | Chassi | ResumoLoteOpl.tsx:147 | sempre | ResumoLoteOpl.tsx:146 |
| coluna | Placa | ResumoLoteOpl.tsx:147 | sempre | ResumoLoteOpl.tsx:146 |
| botão ou clique | Botao: [onClick={() => onAbrirUnidade(o)}] | ResumoLoteOpl.tsx:150 | onAbrirUnidade | ResumoLoteOpl.tsx:149 |

## O que o rascunho automático não vê

| tipo | função | arquivo:linha | condição | destino novo |
|---|---|---|---|---|
| estado | Cliente, modelo, quantidade, prazo (vencido em vermelho), tipo, chassi e placa sempre à vista | TopoDaOpTela.tsx:24 | sempre | cartão da coluna da direita; no tablet, preso no alto; no celular sobe com a página |
| estado | Textos da venda em duas linhas e "Ver os textos inteiros" | TopoDaOpTela.tsx:48 | `longo` | igual, e também quando a largura corta o texto |
| lista | Vendido, com "Sem estrutura" por linha | ConfigurarOp.tsx:389 | igual | coluna da direita |
| linha | "Falta: …", "Em aberto…" ou "Tudo certo", vermelha depois de tentar salvar | ConfigurarOp.tsx:464 | `bomPronta` | rodapé da mesma janela |
| atalho | Enter na busca vai à quantidade; na quantidade, à linha de baixo; Esc fecha a lista | OpItens.tsx:399 | sempre | igual |
| estado | "Montando a lista…" com o Salvar desligado | ConfigurarOp.tsx:438 | `!bomPronta` | igual |
| janela | Clique fora e Cancelar perguntam com a lista mexida; durante a gravação nada fecha | ConfigurarOp.tsx:185 | `bomFoiMexida`, `salvando` | igual, e o X faz o mesmo |
| janela | Clique fora na devolução não oferece salvar | DevolverOp.tsx:190 | algo digitado | igual |
| valores | Valor por veículo e do lote | ResumoLoteOpl.tsx:95 | `podeVerValores(currentUser)` | igual |
| ação | Pedido de compra do lote e Liberar ao Fiscal | ResumoLoteOpl.tsx:82 | só no Comercial; a segunda com unidade aguardando a liberação | cabeçalho da janela |

## Testes

Antes e depois, com o mesmo resultado: topo 31, lote 50, onda 0 42, BOM certa 35, porteira 17, BOM defasada 29, BOM pelo teclado 36, desenvolvimento 15, devolve ao Comercial 11, devolução 41, devolução da Produção 21, clicar fora 36, seriais 23, encerramento do UX 46. O do recado para em 26, antes e depois. O da compra do lote precisa do banco e não vale sem ele (já falhava antes). Novo: `ferramentas/visual_novo/teste_pcp_janelas.cjs`.

## Fica para outra etapa

A conferência do kit (`ConferenciaKit`, em `OpItens.tsx`) é da etapa 4. O editor da BOM também aparece na janela de material da Garantia (etapa 23), que segue no desenho antigo.
