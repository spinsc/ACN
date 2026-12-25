# Inventário: etapa 3, fatia 2 (Configurar OP, BOM e as outras janelas do PCP)

**Só desta fatia:** `ConfigurarOp.tsx`, `TopoDaOpTela.tsx`, `ColarListaDaBomTela.tsx`, `AplicarEstrutura.tsx`, `SolicitarDesenvolvimento.tsx`, `DevolverLoteTela.tsx`, e em `OpItens.tsx` só o editor da BOM e o copiar de outra OP.
**Aparecem também em outras telas:** `DevolverOp.tsx` e `DevolucaoItensTela.tsx` (Almoxarifado, Telecom, Adaptação), `RespostasEmLote.tsx` (edição da OP, Dossiê e lista do Comercial), `ResumoLoteOpl.tsx` (Comercial).
**Ficam para a etapa delas:** a conferência do kit de `OpItens.tsx` (etapa 4) e os itens vendidos (etapa 15).


Feito sobre `origin/main` 3679d3eb. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/ConfigurarOp.tsx (44)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Não foi possível gravar a marca "Sem estrutura" em: ${falhas.join('; ')}. As demais foram gravadas.` | ConfigurarOp.tsx:153 | se falhas.length |  |
| mensagem | `A marca não foi aplicada em ${fora.join(', ')}: a venda delas não tem essa linha na mesma posição.` | ConfigurarOp.tsx:154 | se fora.length |  |
| pergunta | fraseBomNaoSalva | ConfigurarOp.tsx:186 | bomFoiMexida(retratoDeQuandoAbriu.current, linhasRef.current, obsDigitado()) |  |
| pergunta | fraseSomaDobra(repetidas) | ConfigurarOp.tsx:193 | repetidas > 0 |  |
| pergunta | 'A lista que está na janela não foi salva. Trocar de grupo descarta o que foi montado. Continuar?' | ConfigurarOp.tsx:210 | bomFoiMexida(retratoDeQuandoAbriu.current, linhasRef.current, obsDigitado()) |  |
| pergunta | `Substituir a lista? ${antes === 1 ? 'A linha que está' : `As ${antes} linhas que estão`} na BOM desta janela… | ConfigurarOp.tsx:218 | antes |  |
| mensagem | 'Selecione ao menos uma OP.' | ConfigurarOp.tsx:225 | se !selecionadas.length |  |
| mensagem | `Não foi possível conferir os itens da lista no cadastro (${des.erro}). Nada foi gravado: tente de novo.` | ConfigurarOp.tsx:231 | se des.erro |  |
| mensagem | 'Preencha a BOM com pelo menos 1 item: o material ' + (lote ? 'de cada unidade.' : 'que será usado nesta OP.') | ConfigurarOp.tsx:235 | se barra.length E se barra[0].tipo === 'vazia' |  |
| mensagem | fraseDosBloqueios('salvar a BOM', barra) | ConfigurarOp.tsx:236 | se barra.length |  |
| pergunta | fraseDosAvisos(pontos) | ConfigurarOp.tsx:240 | pontos.length |  |
| mensagem | 'Não foi possível conferir a BOM que está gravada antes de salvar (' + explicarErroDoBanco(erroLeitura) + ').… | ConfigurarOp.tsx:245 | se erroLeitura \|\| !atuais |  |
| pergunta | fraseBomMudou(mudadas.map((o) => String(o.opl))) | ConfigurarOp.tsx:249 | mudadas.length |  |
| pergunta | `O recado para o Almoxarifado mudou enquanto a janela estava aberta (${comRecadoNovo.map((o) => String(o.opl)… | ConfigurarOp.tsx:254 | comRecadoNovo.length |  |
| mensagem | lote ? fraseDoLoteQueParou(String(o.opl), r.resultado, r.erro, salvas.length, 'foram gravadas') + ' A janela … | ConfigurarOp.tsx:271 | se r.resultado !== 'gravou' |  |
| mensagem | `A BOM foi gravada, mas o histórico de movimentação não: ${motivoDoHistorico}` | ConfigurarOp.tsx:294 | se salvas.length E se motivoDoHistorico |  |
| mensagem | `A BOM foi gravada, mas não foi possível guardar o que a estrutura do carro pede (${erroFoto}): se a estrutur… | ConfigurarOp.tsx:295 | se salvas.length E se erroFoto |  |
| mensagem | `BOM salva em ${salvas.length} OP(s). Agora o próximo grupo do lote: ${numerosCurtos(proximo.ops.map((o) => S… | ConfigurarOp.tsx:304 | se salvas.length E se proximo |  |
| janela | "modal-overlay" | ConfigurarOp.tsx:321 | sempre |  |
| aviso ou selo | — : …e mais unidade(s) devolvida(s). | ConfigurarOp.tsx:330 | devolvidas.length > 0 |  |
| aviso ou selo | na janela | ConfigurarOp.tsx:355 | lote E grupos.length > 1 E grupoMarcado(g) |  |
| botão ou clique | Botao: Configurar este grupo [onClick={() => { void trocarDeGrupo(g); }}] | ConfigurarOp.tsx:356 | lote E grupos.length > 1 E NÃO (grupoMarcado(g)) E disabled={!bomPronta \|\| salvando} |  |
| botão ou clique | Botao: Marcar todas [onClick={() => setMarcadas(Object.fromEntries(ops.map((o) => [o.id,…] | ConfigurarOp.tsx:367 | lote E disabled={selecionadas.length === ops.length} |  |
| botão ou clique | Botao: Desmarcar todas [onClick={() => setMarcadas({})}] | ConfigurarOp.tsx:368 | lote E disabled={!selecionadas.length} |  |
| campo | input | ConfigurarOp.tsx:374 | lote |  |
| aviso ou selo | ENVIO DIRETO AO CLIENTE Este item não requer linha de produção. Depois da BOM, o PCP faz apenas a separação n… | ConfigurarOp.tsx:384 | !lote && isEnvioDireto(ops[0]) |  |
| campo | input {`Sem estrutura: ${v.nome}`} | ConfigurarOp.tsx:399 | (ref?.itens_vendidos \|\| []).length > 0 E v.item_id && !idsConjunto.includes(String(v.item_id)) E disabled={gravandoMarca} |  |
| aviso ou selo | As OPs marcadas não têm o mesmo veículo e os mesmos itens vendidos . O material calculado abaixo é o da , e a… | ConfigurarOp.tsx:409 | lote && selecionadas.length > 0 && !iguais |  |
| mensagem | aviso | ConfigurarOp.tsx:428 | ref E se aviso |  |
| aviso ou selo | Esta lista já veio preenchida (calculada na venda ou copiada de outra OP): confira antes de salvar. | ConfigurarOp.tsx:436 | veioPreenchida.current |  |
| campo | BomEditor | ConfigurarOp.tsx:439 | sempre |  |
| campo | textarea "Detalhes da BOM, itens especiais, pendências..." | ConfigurarOp.tsx:443 | sempre |  |
| botão ou clique | Botao: Salvando... Montando a lista… `SALVAR CONFIGURAÇÃO DE ${selecionadas.length} OPs` SALVAR CONFIGURAÇÃO … | ConfigurarOp.tsx:456 | disabled={salvando \|\| !bomPronta} |  |
| botão ou clique | Botao: Solicitar desenvolvimento [onClick={() => setSolicitar({ itens: [] })}] | ConfigurarOp.tsx:459 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={cancelar}] | ConfigurarOp.tsx:463 | disabled={salvando} |  |
| janela ou peça | ModalSolicitarDesenvolvimento: [onClose={() => setSolicitar(null)}] | ConfigurarOp.tsx:472 | solicitar |  |
| mensagem | 'Descreva o que a Serralheria precisa fazer.' | ConfigurarOp.tsx:492 | se !obs.trim() |  |
| mensagem | 'Não foi possível criar a demanda para a Serralheria: ' + explicarErroDoBanco(errDemanda) | ConfigurarOp.tsx:505 | se errDemanda |  |
| mensagem | `A demanda foi aberta para a Serralheria, mas a OP não foi marcada como "Liberado Parcial": ${explicarErroDoB… | ConfigurarOp.tsx:508 | se erroMarca |  |
| mensagem | `A liberação parcial foi aberta, mas o histórico de movimentação da OP não recebeu a linha: ${motivoDoHistori… | ConfigurarOp.tsx:515 | se motivoDoHistorico |  |
| janela | "modal-overlay" | ConfigurarOp.tsx:524 | sempre |  |
| campo | textarea "Descreva a parte metálica/estrutural a ser feita..." | ConfigurarOp.tsx:536 | sempre |  |
| botão ou clique | Botao: Enviando... ENVIAR PARA SERRALHERIA [onClick={enviar}] | ConfigurarOp.tsx:542 | disabled={enviando} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | ConfigurarOp.tsx:543 | disabled={enviando} |  |

## src/TopoDaOpTela.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Anexos ` da ${referencia.opl}` ( … ) [onClick={() => setVendoAnexos(true)}] | TopoDaOpTela.tsx:33 | sempre |  |
| botão ou clique | Botao: Recolher os textos Ver os textos inteiros [onClick={() => setAberto((v) => !v)}] | TopoDaOpTela.tsx:49 | longo |  |
| janela ou peça | ModalAnexos: [onClose={() => { setVendoAnexos(false); recontar(); }}] | TopoDaOpTela.tsx:54 | vendoAnexos |  |

## src/ColarListaDaBomTela.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Colar lista (código e quantidade) [onClick={() => setAberto(true)}] | ColarListaDaBomTela.tsx:39 | se !aberto |  |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | ColarListaDaBomTela.tsx:49 | sempre |  |
| campo | textarea {'1177;2\n305;8'} | ColarListaDaBomTela.tsx:54 | sempre |  |
| botão ou clique | Botao: Conferindo… Conferir com o cadastro [onClick={conferir}] | ColarListaDaBomTela.tsx:57 | disabled={lendo \|\| !texto.trim()} |  |
| botão ou clique | Botao: Somar à lista atual [onClick={() => jogar('somar')}] | ColarListaDaBomTela.tsx:81 | vista E vista.prontas.length > 0 |  |
| botão ou clique | Botao: Substituir a lista [onClick={() => jogar('substituir')}] | ColarListaDaBomTela.tsx:82 | vista E vista.prontas.length > 0 |  |

## src/AplicarEstrutura.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Aplicar na BOM [onClick={() => { onAjustarBom(mudouDepois, e.conj?.[0]?.nome); setF…] | AplicarEstrutura.tsx:166 | mudouDepois.length > 0 E onAjustarBom |  |
| botão ou clique | Botao: Aplicar na BOM [onClick={() => { onAjustarBom(e.mudou, e.conj?.[0]?.nome); linhasBa…] | AplicarEstrutura.tsx:192 | e.mudou?.length > 0 E onAjustarBom |  |
| botão ou clique | Botao: Solicitar desenvolvimento [onClick={() => onSolicitarDesenvolvimento(e.semEstrutura)}] | AplicarEstrutura.tsx:218 | e.semEstrutura?.length > 0 E onSolicitarDesenvolvimento |  |
| botão ou clique | Botao: Solicitar desenvolvimento [onClick={() => onSolicitarDesenvolvimento(e.semRegra.map((s: Livre)…] | AplicarEstrutura.tsx:247 | e.semRegra?.length > 0 E onSolicitarDesenvolvimento |  |
| botão ou clique | Botao: Responder agora ` (${opsParaResponder!.length} OPs)` [onClick={() => setResponder(true)}] | AplicarEstrutura.tsx:266 | e.pendentes?.length > 0 |  |
| botão ou clique | Botao: rever respostas [onClick={() => setResponder(true)}] | AplicarEstrutura.tsx:276 | !(e.pendentes?.length > 0) && e.totalPerguntas > 0 |  |
| janela ou peça | RespostasEmLote: [onClose={() => setResponder(false)}] | AplicarEstrutura.tsx:282 | responder |  |
| botão ou clique | Botao: esconder as linhas ver as linhas [onClick={() => setVerLinhas((v) => !v)}] | AplicarEstrutura.tsx:290 | e.linhas?.length > 0 E linhasRecolhidas |  |
| botão ou clique | Botao: Jogar na BOM `Completar a BOM (faltam ${conf.faltam.length})` Tirar o Conjunto Elétrico da lista [onCl… | AplicarEstrutura.tsx:314 | e.linhas?.length > 0 E (!conf \|\| conf.faltam.length > 0 \|\| conjNaBom) |  |

## src/RespostasEmLote.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "quantidade" | RespostasEmLote.tsx:85 | ehQuantidade(p) |  |
| aba ou filtro | Chips {(p.opcoes \|\| []).map((o: Livre) => ({ id: o.id, rotulo: o.rotulo }))} | RespostasEmLote.tsx:93 | !ehQuantidade(p) && (p.opcoes \|\| []).length > 0 |  |
| pergunta | aviso | RespostasEmLote.tsx:256 | sempre |  |
| pergunta | `Atualizar também a BOM de ${difs.length} OP(s) agora?\n\nTira da lista só o que saiu (até o que ela tem) e p… | RespostasEmLote.tsx:258 | difs.length > 0 |  |
| mensagem | 'As respostas foram gravadas, mas a BOM pede atenção:\n' + falhasBom.join('\n') | RespostasEmLote.tsx:301 | se falhasBom.length |  |
| janela | "modal-overlay acn-rpl-ov" | RespostasEmLote.tsx:314 | sempre |  |
| botão ou clique | ListaDePerguntas: [onEscolher={escolherPadrao}] | RespostasEmLote.tsx:360 | !carregando && !falha E total > 0 && perguntas.length > 0 |  |
| botão ou clique | Botao: voltar ao padrão [onClick={() => voltarAoPadrao(o)}] | RespostasEmLote.tsx:377 | !carregando && !falha E total > 0 && perguntas.length > 0 E ex |  |
| botão ou clique | Botao: responder diferente [onClick={() => setAbertas(a => ({ ...a, [o.id]: true }))}] | RespostasEmLote.tsx:378 | !carregando && !falha E total > 0 && perguntas.length > 0 E !abertas[o.id] |  |
| botão ou clique | ListaDePerguntas: [onEscolher={(p: PerguntaE, op?: OpcaoE \\| null) => escolherExcecao(o, …] | RespostasEmLote.tsx:382 | !carregando && !falha E total > 0 && perguntas.length > 0 E abertas[o.id] |  |
| botão ou clique | Botao: Gravando… `Salvar as respostas em ${total} OP(s)` [onClick={salvar}] | RespostasEmLote.tsx:401 | disabled={salvando \|\| carregando \|\| !total \|\| !perguntas.length} |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | RespostasEmLote.tsx:405 | disabled={salvando} |  |

## src/OpItens.tsx (52)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'Os itens da formação já estão na lista.\n\nTrocar os que vieram dela pelos de agora? O que você digitou à mã… | OpItens.tsx:138 | se carros !== undefined E jaPreenchidos.some(i => i.da_formacao) |  |
| botão ou clique | Botao: Carregando... Carregar da formação oficial [onClick={carregar}] | OpItens.tsx:163 | temVinculo E disabled={carregando} |  |
| botão ou clique | Botao: ÷ Dividir por unidades [onClick={dividir}] | OpItens.tsx:168 | unidades > 1 && itensPreenchidos(itens).length > 0 |  |
| botão ou clique | Botao: Corrigir para por carro [onClick={corrigirSuspeitos}] | OpItens.tsx:177 | suspeitos.length > 0 |  |
| campo | ItensDemandaEditor | OpItens.tsx:180 | sempre |  |
| mensagem | `Não consegui conferir os itens que vêm incluídos (${e?.message \|\| e}). Confira se o amplificador da barra … | OpItens.tsx:250 | sempre |  |
| botão ou clique | Botao: Copiar a lista de outra OP [onClick={abrir}] | OpItens.tsx:311 | se !aberto |  |
| botão ou clique | Botao: "Fechar" [onClick={() => { setAberto(false); setEscolhidaId(''); }}] | OpItens.tsx:321 | sempre |  |
| campo | SelectBusca "— procure a OP pelo número, cliente ou veículo —" | OpItens.tsx:332 | NÃO (carregando) E NÃO (!ops.length) |  |
| campo | input | OpItens.tsx:346 | NÃO (carregando) E NÃO (!ops.length) E origem E precisaAjuste |  |
| botão ou clique | Botao: Somar à lista atual [onClick={() => { onCopiar(linhasCopiadas(), 'somar'); setAberto(fal…] | OpItens.tsx:359 | NÃO (carregando) E NÃO (!ops.length) E origem |  |
| botão ou clique | Botao: Substituir a lista [onClick={() => { onCopiar(linhasCopiadas(), 'substituir'); setAbert…] | OpItens.tsx:362 | NÃO (carregando) E NÃO (!ops.length) E origem |  |
| mensagem | `Não foi possível gravar a marca de serial de "${l.nome}": ${erro}` | OpItens.tsx:394 | se erro |  |
| mensagem | tem ? `"${l.nome}" passou a ter número de série (fica no Cadastro de itens, vale para todas as OPs).` : `"${l… | OpItens.tsx:396 | sempre |  |
| mensagem | 'Os itens vendidos não têm estrutura nem código do cadastro para sugerir a BOM' + (fora.length ? ` (não achei… | OpItens.tsx:437 | se !sug.length |  |
| mensagem | 'A BOM já tem todos os itens que o vendido sugere.' | OpItens.tsx:442 | se !novas.length |  |
| mensagem | `A BOM foi sugerida, mas estes itens vendidos não estão no cadastro (nem com o mesmo nome) e ficaram de fora:… | OpItens.tsx:445 | se fora.length |  |
| pergunta | `Limpar a BOM? ${qtdPreenchidas === 1 ? 'A única linha sai' : `As ${qtdPreenchidas} linhas saem`} da lista de… | OpItens.tsx:453 | sempre |  |
| mensagem | 'BOM limpa. Monte a lista de novo pela estrutura do carro, por "Sugerir pelo que foi vendido" ou buscando os … | OpItens.tsx:455 | sempre |  |
| botão ou clique | Botao: Limpar a BOM [onClick={limpar}] | OpItens.tsx:465 | (vendidos.length > 0 \|\| mostrarLimpar) E mostrarLimpar E disabled={sugerindo} |  |
| botão ou clique | Botao: Montando... Sugerir pelo que foi vendido [onClick={sugerir}] | OpItens.tsx:471 | (vendidos.length > 0 \|\| mostrarLimpar) E vendidos.length > 0 E disabled={sugerindo} |  |
| botão ou clique | BuscaCadastro: "Item do cadastro (ou kit, que abre nos itens)" [onEscolher={(s, peloTeclado) => escolher(i, s… | OpItens.tsx:485 | NÃO (cabecalho) |  |
| pergunta | i | OpItens.tsx:487 | NÃO (cabecalho) |  |
| campo | input "Quantidade na BOM" | OpItens.tsx:492 | NÃO (cabecalho) |  |
| campo | input "Descrição" | OpItens.tsx:496 | NÃO (cabecalho) |  |
| campo | input {`Tem número de série: ${l.nome}`} | OpItens.tsx:501 | NÃO (cabecalho) E l.item_id && marcas[String(l.item_id)] E disabled={marcas[String(l.item_id)].conjunto \|\| gravandoMarca === String(l.item_id)} |  |
| botão ou clique | Botao: "Remover linha" [onClick={async () => { if (!await confirmarRemocao('esta linha da l…] | OpItens.tsx:505 | NÃO (cabecalho) |  |
| pergunta | 'esta linha da lista' | OpItens.tsx:506 | NÃO (cabecalho) |  |
| botão ou clique | Botao: +1 item [onClick={() => onChange([...lista, linhaBomVazia()])}] | OpItens.tsx:511 | sempre |  |
| botão ou clique | Botao: Imprimir lista [onClick={() => { if (!imprimirListaDeSeparacao(opl, linhas, setor, …] | OpItens.tsx:637 | opl |  |
| impressão ou planilha | imprimirListaDeSeparacao | OpItens.tsx:638 | opl |  |
| mensagem | 'Não foi possível abrir a janela de impressão: o navegador bloqueou. Libere as janelas deste site e tente de … | OpItens.tsx:638 | opl E se !imprimirListaDeSeparacao(opl, linhas, setor, locais) |  |
| botão ou clique | Botao: desmarcar tudo marcar tudo que tem saldo [onClick={() => marcarTudo(!tudo)}] | OpItens.tsx:642 | sempre |  |
| coluna | (sem texto) | OpItens.tsx:649 | sempre |  |
| coluna | Item | OpItens.tsx:650 | sempre |  |
| coluna | BOM | OpItens.tsx:651 | sempre |  |
| coluna | Separado | OpItens.tsx:652 | sempre |  |
| coluna | Serial(is) | OpItens.tsx:653 | comSerial |  |
| coluna | Observação | OpItens.tsx:654 | sempre |  |
| campo | input {`Separar ${l.nome}`} | OpItens.tsx:675 | disabled={travado} |  |
| aviso ou selo | <SeloDoLocal local={l.item_id ? locais[String(l.item_id)] : null} /> | OpItens.tsx:682 | sempre |  |
| botão ou clique | Botao: Pedir [onClick={() => onPedir(l)}] | OpItens.tsx:687 | NÃO (pedidoDaLinha?.(l)) E onPedir && faltaDaLinha(l) > 0 |  |
| botão ou clique | Botao: Contar agora [onClick={() => onContar(l)}] | OpItens.tsx:690 | st.semSaldo E onContar && l.item_id |  |
| campo | input {`Separado de ${l.nome}`} | OpItens.tsx:695 | sempre |  |
| campo | input {num(l.planejado) > 1 ? 'ex.: SN1, SN2' : marcaSerial ? 'nº de série' : 'nº de série, se tiver'} | OpItens.tsx:702 | comSerial |  |
| campo | input {`Sem número de série: ${l.nome}`} | OpItens.tsx:723 | comSerial E marcaSerial |  |
| campo | input "por que está sem número?" | OpItens.tsx:727 | comSerial E marcaSerial && semNumero |  |
| campo | input {dicaDaObservacao(l, { tentouConfirmar: mostrarFaltas })} | OpItens.tsx:734 | sempre |  |
| aviso ou selo | "Quem separa, serializa e embala esta linha" | OpItens.tsx:774 | vendidos.length E mostraSetor |  |
| coluna | Item | OpItens.tsx:785 | bom.length |  |
| coluna | BOM | OpItens.tsx:785 | bom.length |  |
| coluna | Separado | OpItens.tsx:785 | bom.length |  |

## src/SolicitarDesenvolvimento.tsx (16)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Descreva pelo menos um item que precisa ser desenvolvido.' | SolicitarDesenvolvimento.tsx:62 | se !validas.length |  |
| mensagem | 'Não foi possível enviar o pedido à Engenharia: ' + explicarErroDoBanco(error \|\| { message: 'sem resposta d… | SolicitarDesenvolvimento.tsx:94 | se error \|\| !pedidoId |  |
| mensagem | 'O pedido foi enviado, mas o aviso à Engenharia não saiu: ' + falhou | SolicitarDesenvolvimento.tsx:100 | se falhou |  |
| janela | "modal-overlay" | SolicitarDesenvolvimento.tsx:109 | sempre |  |
| campo | select "Tipo do item" | SolicitarDesenvolvimento.tsx:133 | sempre |  |
| campo | input "O que é e para quê (medidas, material, onde fixa...)" | SolicitarDesenvolvimento.tsx:136 | sempre |  |
| campo | select "Item vendido de origem" | SolicitarDesenvolvimento.tsx:138 | sempre |  |
| botão ou clique | Botao: "Remover linha" [onClick={() => setLinhas(ls => (ls.length > 1 ? ls.filter((_, j) =>…] | SolicitarDesenvolvimento.tsx:142 | sempre |  |
| botão ou clique | Botao: +1 item [onClick={() => setLinhas(ls => [...ls, linhaVazia()])}] | SolicitarDesenvolvimento.tsx:147 | sempre |  |
| campo | input "pcp-preciso" | SolicitarDesenvolvimento.tsx:152 | sempre |  |
| campo | select "pcp-responsavel" | SolicitarDesenvolvimento.tsx:156 | sempre |  |
| campo | input | SolicitarDesenvolvimento.tsx:162 | sempre |  |
| campo | textarea "Referência de outro carro parecido, o que já foi tentado..." | SolicitarDesenvolvimento.tsx:166 | sempre |  |
| aviso ou selo | Um pedido só para as unidades do lote: a pendência vale para todas e fecha junto. | SolicitarDesenvolvimento.tsx:171 | lote |  |
| botão ou clique | Botao: Enviando... ENVIAR PEDIDO À ENGENHARIA [onClick={enviar}] | SolicitarDesenvolvimento.tsx:175 | disabled={enviando} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | SolicitarDesenvolvimento.tsx:176 | disabled={enviando} |  |

## src/DevolverLoteTela.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Marque ao menos uma unidade para devolver.' | DevolverLoteTela.tsx:24 | se !escolhidas.length |  |
| mensagem | erroDaTela | DevolverLoteTela.tsx:26 | se erroDaTela |  |
| mensagem | `${parou}${feitas.length ? ` Antes dela, ${feitas.length} foram devolvidas.` : ' Nenhuma foi devolvida.'}` | DevolverLoteTela.tsx:42 | se parou |  |
| mensagem | avisos.slice(0, 8).join('\n') + (avisos.length > 8 ? `\n… e mais ${avisos.length - 8}.` : '') | DevolverLoteTela.tsx:43 | se avisos.length |  |
| mensagem | `${feitas.length} OP(s) devolvida(s) ao Comercial.` | DevolverLoteTela.tsx:44 | se !parou |  |
| janela | "modal-overlay" | DevolverLoteTela.tsx:53 | sempre |  |
| botão ou clique | Botao: Marcar todas [onClick={() => setMarcadas(new Set(restantes.map((o) => String(o.id…] | DevolverLoteTela.tsx:63 | disabled={escolhidas.length === restantes.length} |  |
| botão ou clique | Botao: Desmarcar todas [onClick={() => setMarcadas(new Set())}] | DevolverLoteTela.tsx:64 | disabled={!escolhidas.length} |  |
| campo | input | DevolverLoteTela.tsx:70 | sempre |  |
| campo | select "dvl-categoria" | DevolverLoteTela.tsx:76 | sempre |  |
| campo | textarea "Ex.: falta o veículo das unidades" | DevolverLoteTela.tsx:81 | sempre |  |
| aviso ou selo | unidade(s) já foram devolvidas; o que está na lista é o que falta. | DevolverLoteTela.tsx:82 | restantes.length < ops.length |  |
| botão ou clique | Botao: Devolvendo... `DEVOLVER ${escolhidas.length} OP(s)` [onClick={confirmar}] | DevolverLoteTela.tsx:85 | disabled={salvando \|\| !escolhidas.length} |  |
| botão ou clique | Botao: Cancelar [onClick={() => { if (restantes.length < ops.length) onFeito(); else…] | DevolverLoteTela.tsx:88 | disabled={salvando} |  |

## src/DevolverOp.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | erroDaTela | DevolverOp.tsx:139 | se erroDaTela |  |
| mensagem | /^Não foi possível/.test(r.erro) ? r.erro : 'Não foi possível devolver: ' + r.erro | DevolverOp.tsx:144 | se r.erro |  |
| mensagem | r.avisos.join('\n') | DevolverOp.tsx:145 | se r.avisos.length |  |
| janela | "modal-overlay" | DevolverOp.tsx:150 | sempre |  |
| campo | input | DevolverOp.tsx:163 | sempre |  |
| campo | select "dvo-categoria" | DevolverOp.tsx:175 | pedeCategoria(setorOrigem, destino) |  |
| campo | textarea "Ex.: serial errado na unidade /02" | DevolverOp.tsx:183 | sempre |  |
| aviso ou selo | Esta OP é mista: ao devolver, o que já foi feito se perde e será refeito — ; . | DevolverOp.tsx:186 | descartadas.length > 0 |  |
| botão ou clique | Botao: Devolvendo... CONFIRMAR DEVOLUÇÃO [onClick={confirmar}] | DevolverOp.tsx:190 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | DevolverOp.tsx:193 | disabled={salvando} |  |

## src/DevolucaoItensTela.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | SelectMultiplo "Itens da lista desta OP…" | DevolucaoItensTela.tsx:32 | lista.length > 0 |  |
| botão ou clique | BuscaCadastro: "Item que faltava (procure no cadastro)…" [onEscolher={acrescentarDoCadastro}] | DevolucaoItensTela.tsx:34 | sempre |  |
| botão ou clique | Botao: × [onClick={() => tirar(i.chave)}] | DevolucaoItensTela.tsx:38 | doCadastro.length > 0 |  |

## src/ResumoLoteOpl.tsx (17)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: Lote unidades Pedido de compra do lote Liberar ao Fiscal O lote Cliente Faturamento ACN Modelo(s) · Flux… | ResumoLoteOpl.tsx:77 | sempre |  |
| aviso ou selo | unidades | ResumoLoteOpl.tsx:80 | sempre |  |
| botão ou clique | Botao: Pedido de compra do lote [onClick={onCompra}] | ResumoLoteOpl.tsx:82 | onCompra |  |
| botão ou clique | Botao: Liberar ao Fiscal [onClick={onLiberarFiscal}] | ResumoLoteOpl.tsx:83 | onLiberarFiscal && dados.prontasFiscal > 0 |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | ResumoLoteOpl.tsx:84 | sempre |  |
| aviso ou selo | × | ResumoLoteOpl.tsx:117 | sempre |  |
| coluna | Código | ResumoLoteOpl.tsx:133 | NÃO (itensPrincipal.length === 0) |  |
| coluna | Item | ResumoLoteOpl.tsx:133 | NÃO (itensPrincipal.length === 0) |  |
| coluna | Qtd. por veículo | ResumoLoteOpl.tsx:133 | NÃO (itensPrincipal.length === 0) |  |
| coluna | Qtd. no lote | ResumoLoteOpl.tsx:133 | NÃO (itensPrincipal.length === 0) |  |
| coluna | OP | ResumoLoteOpl.tsx:147 | sempre |  |
| coluna | Etapa | ResumoLoteOpl.tsx:147 | sempre |  |
| coluna | Fluxo | ResumoLoteOpl.tsx:147 | fluxos.misto |  |
| coluna | Modelo | ResumoLoteOpl.tsx:147 | sempre |  |
| coluna | Chassi | ResumoLoteOpl.tsx:147 | sempre |  |
| coluna | Placa | ResumoLoteOpl.tsx:147 | sempre |  |
| botão ou clique | Botao: [onClick={() => onAbrirUnidade(o)}] | ResumoLoteOpl.tsx:150 | onAbrirUnidade |  |

