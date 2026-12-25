# Inventário: etapa 2, fatia 2 (Dossiê da OP, Dossiê do lote e janela do lote)

Feito sobre `origin/main` da1566e7. Linhas da versão no ar.

**Só desta fatia:** `OpDossie.tsx`, `OpDossieLote.tsx`, `OpLote.tsx`.
**Mostradas dentro dela, com o código como está** (ganham o visual pelo CSS `.acn-vn`): `OndeEstaAgora.tsx`, `SeriaisDaOp.tsx`, `OpItens.tsx` (`QuadroItensOp`, `ItensVendidosEditor`), `RespostasDaOp.tsx`, `ComprasLigadas.tsx` (o botão), `TerceirosLigados.tsx`, `FiscalProntidaoTela.tsx` (`QuadroFiscalDaOp`), `MudancaDeVendaTela.tsx` (a pergunta do motivo).
**Compartilhados que não foram editados:** `OpVinculos.ts`, `OpVinculosLote.ts`, `EdicaoDeLote.ts`, `TextosDaOp.ts`.
**Onde aparecem:** Dossiê = botão da janela da OP e Relatórios › Dossiê da OP. Dossiê do lote = botão do Dossiê, busca de Relatórios e a janela do lote. Janela do lote = número do lote nas listas do CRM, PCP (triagem e Acompanhando) e Almoxarifado, e "Abrir o lote" no menu da OP.

## O que o rascunho automático não mostra

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Montando o dossiê; OP não encontrada | OpDossie.tsx:144 | `carregando`; `!d` | OpDossie.tsx:128 |
| Dossiê já lido pela busca não relê; Tentar de novo relê | OpDossie.tsx:133 | `dossieCarregado && tentativa === 0` | OpDossie.tsx:117 |
| Trava de dois cliques no PDF | OpDossie.tsx:157 | `pdfOcupado.current` | OpDossie.tsx:142 |
| Cabeçalho: número, cliente, modelo, placa | OpDossie.tsx:167 | cada um se preenchido | OpDossie.tsx:147 |
| Onde está agora, com as falhas de leitura | OpDossie.tsx:194 | sempre | OpDossie.tsx:172 |
| Barra de progresso | OpDossie.tsx:196 | sempre | OpDossie.tsx:175 |
| Pendências em aberto: quantas, setor e título de cada | OpDossie.tsx:199 | `pendencias.length > 0` | OpDossie.tsx:178 |
| Identificação: situação, tipo, fluxo, quantidade, empresa, responsável comercial (ou vendedor), entrada, prazo, destino, chassi, NF-e, valor total ("não lido" se recusado) | OpDossie.tsx:211 | sempre; `valorDaOpNaoLido` | OpDossie.tsx:188 |
| NFS-e (serviço) | OpDossie.tsx:224 | `o.numero_nf_servico` | OpDossie.tsx:200 |
| Lote: mais N unidades, com os números | OpDossie.tsx:227 | `irmas.length > 0` | OpDossie.tsx:202 |
| Origem da venda: oportunidade, pedido de venda, vendedor | OpDossie.tsx:242 | `origem.oportunidade` | OpDossie.tsx:209 |
| Origem: licitação e órgão | OpDossie.tsx:245 | `origem.licitacao` | OpDossie.tsx:212 |
| Origem: empenho, quantidade, data do pedido | OpDossie.tsx:247 | `origem.pedido` | OpDossie.tsx:214 |
| Origem: formações de preços, com versão e a oficial | OpDossie.tsx:251 | `origem.formacoes.length > 0` | OpDossie.tsx:218 |
| Origem não lida; OP criada direto | OpDossie.tsx:236 | `falhas.some(...)`; nada ligado | OpDossie.tsx:225 |
| Nota fiscal: prontidão ou nota guardada | OpDossie.tsx:262 | `o.status_geral !== 'Cancelado'` | OpDossie.tsx:248 |
| Seriais dos equipamentos, com copiar | OpDossie.tsx:269 | `linhasDeSeriais(...).length > 0` | OpDossie.tsx:253 |
| Descrição e observações; Atenção em vermelho | OpDossie.tsx:276 | `textosDasOps([o]).length > 0`; `tx.atencao` | OpDossie.tsx:259 |
| Vendido × BOM × separado; respostas sobre o carro | OpDossie.tsx:290 | `o.itens_vendidos?.length \|\| o.bom_itens?.length` | OpDossie.tsx:271 |
| Sem itens nem BOM | OpDossie.tsx:289 | o contrário | OpDossie.tsx:275 |
| Pedir compra para esta OP (só o botão) | OpDossie.tsx:300 | `podePedirCompraDaOp(usuarioAtual())` | OpDossie.tsx:279 |
| Serviços de terceiros desta OP: lista, abrir, pedir; faixa da OP só de terceiro e da marcada sem pedido | OpDossie.tsx:306 | `podePedir`, `exigeServico`, `marcada` (as mesmas expressões) | OpDossie.tsx:285 |
| Oito grupos de vínculos, com a contagem; grupo vazio some | OpDossie.tsx:310 | `itens.length` | OpDossie.tsx:289 |
| Vínculo: número, título, descrição (160 letras), setor, situação em cor, responsável, data, valor ("não lido" nas compras) | OpDossie.tsx:94 | `v.aberto`; `v.grupo === 'compra' && valorNaoLido` | OpDossie.tsx:82 |
| Tempo por setor, com o total | OpDossie.tsx:321 | `tempos.length > 0` | OpDossie.tsx:231 |
| Marcos com data e hora | OpDossie.tsx:330 | `marcos.length > 0` | OpDossie.tsx:238 |
| Acompanhamento: quando, quem, setor, texto | OpDossie.tsx:339 | `acompanhamentos.length > 0` | OpDossie.tsx:300 |
| Linha do tempo: quando, setor, quem, evento, de → para; vazio; não lida; rola por dentro | OpDossie.tsx:351 | `l.status_anterior !== l.status_novo`; `falhas.includes('histórico')` | OpDossie.tsx:312 |
| PDF do Dossiê: todas as partes, aviso do que não foi lido | OpDossie.tsx:375 | cada parte se preenchida | OpDossie.tsx:332 |
| Busca (Relatórios): Enter busca; uma OP só abre direto; nenhuma; falha da busca, de abrir, OP não achada | OpDossie.tsx:514 | `ops.length === 1`; `erro` | OpDossie.tsx:471 |
| Lote lido: Montando… N OPs; erro; nenhuma OP | OpDossieLote.tsx:275 | `erro`; `!dados`; `!dados.dossies.length` | OpDossieLote.tsx:273 |
| Título do lote (fora da janela do lote), cliente, unidades | OpDossieLote.tsx:285 | `!semTitulo` | OpDossieLote.tsx:290 |
| Resumo do lote: 10 dados e mais 2 de valor ("não lido") | OpDossieLote.tsx:309 | `verValores`; `r.fluxos.misto`; `r.valorNaoLido` | OpDossieLote.tsx:309 |
| Quantas unidades em cada situação | OpDossieLote.tsx:323 | sempre | OpDossieLote.tsx:299 |
| Descrição e observações, com as unidades de cada texto | OpDossieLote.tsx:330 | `r.textos.length > 0` | OpDossieLote.tsx:336 |
| Itens vendidos; aviso de que diferem, por grupo de unidades; sem itens | OpDossieLote.tsx:342 | `r.gruposDeItens.length > 1`; `g.itens.length` | OpDossieLote.tsx:320 |
| Carro a carro: número abre a OP; envio sem chassi nem placa; pendências em cor | OpDossieLote.tsx:361 | `r.fluxos.misto && u.envio`; `u.pendencias` | OpDossieLote.tsx:351 |
| Grupos de vínculos, com as unidades de cada um | OpDossieLote.tsx:384 | `itens.length`; `verValores` | OpDossieLote.tsx:365 |
| Histórico de cada OP, que abre e fecha | OpDossieLote.tsx:409 | sempre | OpDossieLote.tsx:390 |
| PDF do lote, com ou sem histórico, com ou sem valores | OpDossieLote.tsx:134 | `comHistorico`; `verValores` | OpDossieLote.tsx:136 |
| O número do lote abre a janela também por Enter e espaço; o clique não sobe para a linha | OpLote.tsx:49 | sempre | OpLote.tsx:53 |
| Lendo as unidades do lote | OpLote.tsx:84 | `!unidades` | OpLote.tsx:86 |
| Aviso: as unidades têm itens diferentes hoje | OpLote.tsx:131 | `!iguais` | OpLote.tsx:130 |
| Aviso e escolha do fluxo no lote misto | OpLote.tsx:235 | `fluxosDoLote.misto` | OpLote.tsx:233 |
| Valor de hoje em cada campo, ou "varia entre as unidades" | OpLote.tsx:178 | sempre | OpLote.tsx:177 |
| Campos de dinheiro só para quem vê valores | OpLote.tsx:175 | `!c.financeiro \|\| verValores` | OpLote.tsx:174 |
| Motivo do gerente antes de gravar; trava de dois cliques; painel fica aberto se deu problema | OpLote.tsx:116 | `motivo == null`; `travado.current`; `!problema` | OpLote.tsx:116 |
| Quem muda o lote | OpLote.tsx:38 | `ehAdminOuGerente(u)` ou perfil comercial, crm, licita | OpLote.tsx:42 |
| Trava de busca repetida (Relatórios); busca nova limpa o dossiê, o lote e o erro de antes | OpDossie.tsx:514 | `ocupado.current` | OpDossie.tsx:471 |
| Resposta atrasada é descartada, no Dossiê | OpDossie.tsx:133 | `vivo` | OpDossie.tsx:117 |
| Dossiê do lote se relê depois de gravar, mesmo com problema | OpLote.tsx:303 | `versao` | OpLote.tsx:284 |
| Abrir um painel fecha o outro; clicar de novo no botão fecha | OpLote.tsx:296 | `painel` | OpLote.tsx:287 |
| O painel de itens começa com a lista da primeira unidade | OpLote.tsx:132 | `unidades[0]` | OpLote.tsx:131 |
| Clicar fora fecha (ouvinte geral) | OpLote.tsx:286 | sempre | OpLote.tsx:284 |

## src/OpDossie.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| coluna | O quê | OpDossie.tsx:89 | sempre | OpDossie.tsx:77 |
| coluna | Setor | OpDossie.tsx:89 | sempre | OpDossie.tsx:77 |
| coluna | Situação | OpDossie.tsx:89 | sempre | OpDossie.tsx:77 |
| coluna | Responsável | OpDossie.tsx:90 | sempre | OpDossie.tsx:78 |
| coluna | Aberto em | OpDossie.tsx:90 | sempre | OpDossie.tsx:78 |
| coluna | Valor | OpDossie.tsx:90 | sempre | OpDossie.tsx:78 |
| aviso ou selo | por menção | OpDossie.tsx:102 | v.porTexto | OpDossie.tsx:87 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(n => n + 1)}] | OpDossie.tsx:143 | sempre | OpDossie.tsx:127 |
| aviso ou selo | <Faixa tom="erro" acao={tentarDeNovo}> | OpDossie.tsx:145 | se erroMontagem && !d | OpDossie.tsx:129 |
| botão ou clique | Botao: 📦 Dossiê do lote ( unidades) [onClick={() => setVerLote(true)}] | OpDossie.tsx:174 | irmas.length > 0 | OpDossie.tsx:152 |
| botão ou clique | Botao: Gerando... 📄 Baixar PDF [onClick={baixarPdf}] | OpDossie.tsx:178 | disabled={gerandoPdf} | OpDossie.tsx:156 |
| aviso ou selo | <Faixa tom="erro" acao={tentarDeNovo}> | OpDossie.tsx:187 | falhas.length > 0 | OpDossie.tsx:170 |
| aviso ou selo | O que está na tela pode estar desatualizado. | OpDossie.tsx:191 | erroMontagem && d | OpDossie.tsx:171 |
| mensagem | 'Não foi possível gerar o PDF: ' + (e?.message \|\| e) | OpDossie.tsx:494 | se !tratarFalhaDeArquivoNovo(e) | OpDossie.tsx:451 |
| botão ou clique | form: Buscando... 🔍 Buscar [onSubmit={buscar}] | OpDossie.tsx:553 | sempre | OpDossie.tsx:510 |
| campo | input "Número da OP (ex.: A1530.2608) ou do pedido de venda (ex.: 1212)" | OpDossie.tsx:554 | sempre | OpDossie.tsx:511 |
| aviso ou selo | <Faixa tom="erro"> | OpDossie.tsx:561 | erro | OpDossie.tsx:518 |
| botão ou clique | Botao: 📦 Dossiê do lote inteiro: ` (${unidades} unidades)` [onClick={() => setLote(base)}] | OpDossie.tsx:569 | opcoes && opcoes.length > 1 && !dossie && !lote | OpDossie.tsx:526 |
| aviso ou selo | A busca achou OPs e a lista mostra só as primeiras. Para achar outra, digite o número mais completo. | OpDossie.tsx:574 | opcoes && opcoes.length > 1 && !dossie && !lote E achadas > opcoes.length | OpDossie.tsx:531 |
| botão ou clique | Botao: — — · [onClick={() => abrir(op)}] | OpDossie.tsx:579 | opcoes && opcoes.length > 1 && !dossie && !lote | OpDossie.tsx:535 |
| botão ou clique | Botao: ← voltar à lista [onClick={() => setDossie(null)}] | OpDossie.tsx:590 | dossie E (opcoes?.length as number) > 1 | OpDossie.tsx:545 |
| janela | "modal-overlay acn-dos-fundo" | OpDossie.tsx:604 | sempre | OpDossie.tsx:559 |
| botão ou clique | Botao: ✕ [onClick={onClose}] | OpDossie.tsx:609 | sempre | OpDossie.tsx:559 |

## src/OpDossieLote.tsx (28)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível gerar o PDF do lote: ' + (e?.message \|\| e) | OpDossieLote.tsx:270 | se !tratarFalhaDeArquivoNovo(e) | OpDossieLote.tsx:268 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(t => t + 1)}] | OpDossieLote.tsx:274 | sempre | OpDossieLote.tsx:272 |
| aviso ou selo | <Faixa tom="erro" acao={tentarDeNovo}> | OpDossieLote.tsx:275 | se erro | OpDossieLote.tsx:273 |
| campo | input | OpDossieLote.tsx:290 | sempre | OpDossieLote.tsx:293 |
| botão ou clique | Botao: Gerando... 📄 Baixar PDF para imprimir [onClick={baixarPdf}] | OpDossieLote.tsx:293 | disabled={gerando} | OpDossieLote.tsx:283 |
| botão ou clique | Botao: ← voltar à OP [onClick={onVoltar}] | OpDossieLote.tsx:296 | onVoltar | OpDossieLote.tsx:282 |
| aviso ou selo | Não foi possível ler: . | OpDossieLote.tsx:302 | r.falhas.length > 0 | OpDossieLote.tsx:298 |
| aviso ou selo | em | OpDossieLote.tsx:325 | sempre | OpDossieLote.tsx:299 |
| coluna | Item | OpDossieLote.tsx:347 | g.itens.length | OpDossieLote.tsx:325 |
| coluna | Qt por carro | OpDossieLote.tsx:347 | g.itens.length | OpDossieLote.tsx:325 |
| coluna | Descrição | OpDossieLote.tsx:347 | g.itens.length | OpDossieLote.tsx:325 |
| coluna | Unid. | OpDossieLote.tsx:360 | sempre | OpDossieLote.tsx:350 |
| coluna | Fluxo | OpDossieLote.tsx:360 | r.fluxos.misto | OpDossieLote.tsx:350 |
| coluna | Modelo | OpDossieLote.tsx:360 | sempre | OpDossieLote.tsx:350 |
| coluna | Chassi | OpDossieLote.tsx:360 | sempre | OpDossieLote.tsx:350 |
| coluna | Placa | OpDossieLote.tsx:360 | sempre | OpDossieLote.tsx:350 |
| coluna | Situação | OpDossieLote.tsx:360 | sempre | OpDossieLote.tsx:350 |
| coluna | Onde está | OpDossieLote.tsx:360 | sempre | OpDossieLote.tsx:350 |
| coluna | Há | OpDossieLote.tsx:360 | sempre | OpDossieLote.tsx:350 |
| coluna | Pend. | OpDossieLote.tsx:360 | sempre | OpDossieLote.tsx:350 |
| aviso ou selo | pendência(s) em aberto no lote `${p.setor \|\| p.grupo}: ${p.titulo} (${textoUnidades(p.unidades!, r.n)})` · | OpDossieLote.tsx:377 | r.pendencias.length > 0 | OpDossieLote.tsx:300 |
| coluna | Unid. | OpDossieLote.tsx:391 | sempre | OpDossieLote.tsx:372 |
| coluna | O quê | OpDossieLote.tsx:391 | sempre | OpDossieLote.tsx:372 |
| coluna | Setor | OpDossieLote.tsx:391 | sempre | OpDossieLote.tsx:372 |
| coluna | Situação | OpDossieLote.tsx:391 | sempre | OpDossieLote.tsx:372 |
| coluna | Responsável | OpDossieLote.tsx:391 | sempre | OpDossieLote.tsx:372 |
| coluna | Data | OpDossieLote.tsx:391 | sempre | OpDossieLote.tsx:372 |
| coluna | Valor | OpDossieLote.tsx:391 | verValores | OpDossieLote.tsx:372 |

## src/OpLote.tsx (32)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Etiqueta: "Abrir o lote inteiro" [onClick={abrir} onKeyDown={(e: Livre) => { if (e.key === 'Enter' \\|\\| e.k… | OpLote.tsx:49 | sempre | OpLote.tsx:53 |
| botão ou clique | div: [onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}] | OpLote.tsx:55 | aberto | OpLote.tsx:59 |
| janela ou peça | ModalLote: [onClose={() => setAberto(false)}] | OpLote.tsx:56 | aberto | OpLote.tsx:60 |
| aviso ou selo | Não foi possível ler as unidades do lote ( ) | OpLote.tsx:81 | se erro | OpLote.tsx:84 |
| botão ou clique | Botao: Tentar de novo [onClick={tentarDeNovo}] | OpLote.tsx:81 | se erro | OpLote.tsx:84 |
| aviso ou selo | Não encontrei nenhuma unidade para o lote . Nada para alterar aqui. | OpLote.tsx:87 | se !unidades.length | OpLote.tsx:88 |
| mensagem | 'O lote precisa de pelo menos 1 item vendido.' | OpLote.tsx:114 | se !lista.length | OpLote.tsx:114 |
| pergunta | `Aplicar estes itens vendidos nas ${unidades.length} unidades do lote ${base}?\n\n${lista.map((v) => `• ${v.q… | OpLote.tsx:115 | sempre | OpLote.tsx:115 |
| mensagem | textoDoResultadoLote(r, r.erroLeitura ? 0 : (r.atualizadas.length + r.iguais + r.puladas.length + r.falhas.le… | OpLote.tsx:122 | sempre | OpLote.tsx:122 |
| mensagem | 'Não foi possível aplicar no lote: ' + explicarErroDoBanco(e) + ' Confira o histórico das unidades antes de t… | OpLote.tsx:125 | sempre | OpLote.tsx:125 |
| campo | ItensVendidosEditor | OpLote.tsx:132 | sempre | OpLote.tsx:131 |
| botão ou clique | Botao: Salvando… `Salvar nas ${unidades.length} unidades` [onClick={salvar}] | OpLote.tsx:134 | disabled={salvando} | OpLote.tsx:133 |
| botão ou clique | Botao: Cancelar [onClick={aoFechar}] | OpLote.tsx:135 | disabled={salvando} | OpLote.tsx:134 |
| mensagem | `${c.rotulo} inválido: "${bruto}". Use só números, por exemplo 1200 ou 1.200,50.` | OpLote.tsx:197 | se c.tipo === 'valor' E se r.invalido | OpLote.tsx:196 |
| mensagem | recusa | OpLote.tsx:201 | se c.tipo === 'cep' E se recusa | OpLote.tsx:200 |
| mensagem | 'Preencha pelo menos um campo: só o que você preencher muda nas unidades.' | OpLote.tsx:206 | se !chaves.length | OpLote.tsx:205 |
| mensagem | `Este lote tem fluxos diferentes (${fluxosDoLote.texto}). Escolha em "Frete, destino e valores valem para" qu… | OpLote.tsx:211 | se fluxosDoLote.misto && dependentes.length && !fluxoAlvo | OpLote.tsx:210 |
| pergunta | `Aplicar nas ${unidades.length} unidades do lote ${base}?\n\n${chaves.map(k => `• ${rotulo(k)}: ${mudados[k]}… | OpLote.tsx:217 | sempre | OpLote.tsx:216 |
| mensagem | textoDoResultadoLote(r, r.erroLeitura ? 0 : unidades.length, true) | OpLote.tsx:225 | sempre | OpLote.tsx:224 |
| mensagem | 'Não foi possível aplicar no lote: ' + explicarErroDoBanco(e) + ' Confira o histórico das unidades antes de t… | OpLote.tsx:228 | sempre | OpLote.tsx:227 |
| campo | select "lote-fluxo-alvo" | OpLote.tsx:239 | fluxosDoLote.misto | OpLote.tsx:237 |
| campo | select {`lote-${c.campo}`} | OpLote.tsx:250 | c.tipo === 'frete' | OpLote.tsx:247 |
| campo | select {`lote-${c.campo}`} | OpLote.tsx:254 | NÃO (c.tipo === 'frete') E c.tipo === 'uf' | OpLote.tsx:251 |
| campo | textarea {`hoje: ${hoje(c.campo)}`} | OpLote.tsx:258 | NÃO (c.tipo === 'frete') E NÃO (c.tipo === 'uf') E c.tipo === 'area' | OpLote.tsx:256 |
| campo | CampoMoeda {`hoje: ${hoje(c.campo)}`} | OpLote.tsx:260 | NÃO (c.tipo === 'frete') E NÃO (c.tipo === 'uf') E NÃO (c.tipo === 'area') E c.tipo === 'valor' | OpLote.tsx:258 |
| campo | input {c.tipo === 'data' ? undefined : `hoje: ${hoje(c.campo)}`} | OpLote.tsx:262 | NÃO (c.tipo === 'frete') E NÃO (c.tipo === 'uf') E NÃO (c.tipo === 'area') E NÃO (c.tipo === 'valor') | OpLote.tsx:260 |
| botão ou clique | Botao: Salvando… `Aplicar nas ${unidades.length} unidades` [onClick={salvar}] | OpLote.tsx:270 | disabled={salvando} | OpLote.tsx:268 |
| botão ou clique | Botao: Cancelar [onClick={aoFechar}] | OpLote.tsx:271 | disabled={salvando} | OpLote.tsx:269 |
| janela | "acn-opl-overlay acn-lote-fundo" | OpLote.tsx:286 | sempre | OpLote.tsx:284 |
| botão ou clique | Botao: Editar itens do lote [onClick={() => setPainel(painel === 'itens' ? null : 'itens')}] | OpLote.tsx:296 | pode | OpLote.tsx:287 |
| botão ou clique | Botao: Editar dados do lote [onClick={() => setPainel(painel === 'dados' ? null : 'dados')}] | OpLote.tsx:298 | pode | OpLote.tsx:289 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | OpLote.tsx:303 | sempre | OpLote.tsx:284 |


## Diferenças que a trava aponta

Nenhuma: consultas, gravações e permissões iguais às da versão no ar.
