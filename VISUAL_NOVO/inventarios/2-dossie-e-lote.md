# Inventário: etapa 2, fatia 2 (Dossiê da OP, Dossiê do lote e janela do lote)

Feito sobre `origin/main` da1566e7. Linhas da versão no ar.

**Só desta fatia:** `OpDossie.tsx`, `OpDossieLote.tsx`, `OpLote.tsx`.
**Mostradas dentro dela, com o código como está** (ganham o visual pelo CSS `.acn-vn`): `OndeEstaAgora.tsx`, `SeriaisDaOp.tsx`, `OpItens.tsx` (`QuadroItensOp`, `ItensVendidosEditor`), `RespostasDaOp.tsx`, `ComprasLigadas.tsx` (o botão), `TerceirosLigados.tsx`, `FiscalProntidaoTela.tsx` (`QuadroFiscalDaOp`), `MudancaDeVendaTela.tsx` (a pergunta do motivo).
**Compartilhados que não foram editados:** `OpVinculos.ts`, `OpVinculosLote.ts`, `EdicaoDeLote.ts`, `TextosDaOp.ts`.
**Onde aparecem:** Dossiê = botão da janela da OP e Relatórios › Dossiê da OP. Dossiê do lote = botão do Dossiê, busca de Relatórios e a janela do lote. Janela do lote = número do lote nas listas do CRM, PCP (triagem e Acompanhando) e Almoxarifado, e "Abrir o lote" no menu da OP.

## O que o rascunho automático não mostra

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Montando o dossiê; OP não encontrada | OpDossie.tsx:144 | `carregando`; `!d` | |
| Dossiê já lido pela busca não relê; Tentar de novo relê | OpDossie.tsx:133 | `dossieCarregado && tentativa === 0` | |
| Trava de dois cliques no PDF | OpDossie.tsx:157 | `pdfOcupado.current` | |
| Cabeçalho: número, cliente, modelo, placa | OpDossie.tsx:167 | cada um se preenchido | |
| Onde está agora, com as falhas de leitura | OpDossie.tsx:194 | sempre | |
| Barra de progresso | OpDossie.tsx:196 | sempre | |
| Pendências em aberto: quantas, setor e título de cada | OpDossie.tsx:199 | `pendencias.length > 0` | |
| Identificação: situação, tipo, fluxo, quantidade, empresa, responsável comercial (ou vendedor), entrada, prazo, destino, chassi, NF-e, valor total ("não lido" se recusado) | OpDossie.tsx:211 | sempre; `valorDaOpNaoLido` | |
| NFS-e (serviço) | OpDossie.tsx:224 | `o.numero_nf_servico` | |
| Lote: mais N unidades, com os números | OpDossie.tsx:227 | `irmas.length > 0` | |
| Origem da venda: oportunidade, pedido de venda, vendedor | OpDossie.tsx:242 | `origem.oportunidade` | |
| Origem: licitação e órgão | OpDossie.tsx:245 | `origem.licitacao` | |
| Origem: empenho, quantidade, data do pedido | OpDossie.tsx:247 | `origem.pedido` | |
| Origem: formações de preços, com versão e a oficial | OpDossie.tsx:251 | `origem.formacoes.length > 0` | |
| Origem não lida; OP criada direto | OpDossie.tsx:236 | `falhas.some(...)`; nada ligado | |
| Nota fiscal: prontidão ou nota guardada | OpDossie.tsx:262 | `o.status_geral !== 'Cancelado'` | |
| Seriais dos equipamentos, com copiar | OpDossie.tsx:269 | `linhasDeSeriais(...).length > 0` | |
| Descrição e observações; Atenção em vermelho | OpDossie.tsx:276 | `textosDasOps([o]).length > 0`; `tx.atencao` | |
| Vendido × BOM × separado; respostas sobre o carro | OpDossie.tsx:290 | `o.itens_vendidos?.length \|\| o.bom_itens?.length` | |
| Sem itens nem BOM | OpDossie.tsx:289 | o contrário | |
| Pedir compra para esta OP (só o botão) | OpDossie.tsx:300 | `podePedirCompraDaOp(usuarioAtual())` | |
| Serviços de terceiros desta OP: lista, abrir, pedir; faixa da OP só de terceiro e da marcada sem pedido | OpDossie.tsx:306 | `podePedir`, `exigeServico`, `marcada` (as mesmas expressões) | |
| Oito grupos de vínculos, com a contagem; grupo vazio some | OpDossie.tsx:310 | `itens.length` | |
| Vínculo: número, título, descrição (160 letras), setor, situação em cor, responsável, data, valor ("não lido" nas compras) | OpDossie.tsx:94 | `v.aberto`; `v.grupo === 'compra' && valorNaoLido` | |
| Tempo por setor, com o total | OpDossie.tsx:321 | `tempos.length > 0` | |
| Marcos com data e hora | OpDossie.tsx:330 | `marcos.length > 0` | |
| Acompanhamento: quando, quem, setor, texto | OpDossie.tsx:339 | `acompanhamentos.length > 0` | |
| Linha do tempo: quando, setor, quem, evento, de → para; vazio; não lida; rola por dentro | OpDossie.tsx:351 | `l.status_anterior !== l.status_novo`; `falhas.includes('histórico')` | |
| PDF do Dossiê: todas as partes, aviso do que não foi lido | OpDossie.tsx:375 | cada parte se preenchida | |
| Busca (Relatórios): Enter busca; uma OP só abre direto; nenhuma; falha da busca, de abrir, OP não achada | OpDossie.tsx:514 | `ops.length === 1`; `erro` | |
| Lote lido: Montando… N OPs; erro; nenhuma OP | OpDossieLote.tsx:275 | `erro`; `!dados`; `!dados.dossies.length` | |
| Título do lote (fora da janela do lote), cliente, unidades | OpDossieLote.tsx:285 | `!semTitulo` | |
| Resumo do lote: 10 dados e mais 2 de valor ("não lido") | OpDossieLote.tsx:309 | `verValores`; `r.fluxos.misto`; `r.valorNaoLido` | |
| Quantas unidades em cada situação | OpDossieLote.tsx:323 | sempre | |
| Descrição e observações, com as unidades de cada texto | OpDossieLote.tsx:330 | `r.textos.length > 0` | |
| Itens vendidos; aviso de que diferem, por grupo de unidades; sem itens | OpDossieLote.tsx:342 | `r.gruposDeItens.length > 1`; `g.itens.length` | |
| Carro a carro: número abre a OP, selos de pausa etc.; envio sem chassi nem placa; pendências em cor | OpDossieLote.tsx:361 | `r.fluxos.misto && u.envio`; `u.pendencias` | |
| Grupos de vínculos, com as unidades de cada um | OpDossieLote.tsx:384 | `itens.length`; `verValores` | |
| Histórico de cada OP, que abre e fecha | OpDossieLote.tsx:409 | sempre | |
| PDF do lote, com ou sem histórico, com ou sem valores | OpDossieLote.tsx:134 | `comHistorico`; `verValores` | |
| O número do lote abre a janela também por Enter e espaço; o clique não sobe para a linha | OpLote.tsx:49 | sempre | |
| Lendo as unidades do lote | OpLote.tsx:84 | `!unidades` | |
| Aviso: as unidades têm itens diferentes hoje | OpLote.tsx:131 | `!iguais` | |
| Aviso e escolha do fluxo no lote misto | OpLote.tsx:235 | `fluxosDoLote.misto` | |
| Valor de hoje em cada campo, ou "varia entre as unidades" | OpLote.tsx:178 | sempre | |
| Campos de dinheiro só para quem vê valores | OpLote.tsx:175 | `!c.financeiro \|\| verValores` | |
| Motivo do gerente antes de gravar; trava de dois cliques; painel fica aberto se deu problema | OpLote.tsx:116 | `motivo == null`; `travado.current`; `!problema` | |
| Quem muda o lote | OpLote.tsx:38 | `ehAdminOuGerente(u)` ou perfil comercial, crm, licita | |
| Clicar fora fecha (ouvinte geral) | OpLote.tsx:286 | sempre | |

## src/OpDossie.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| coluna | O quê | OpDossie.tsx:89 | sempre |  |
| coluna | Setor | OpDossie.tsx:89 | sempre |  |
| coluna | Situação | OpDossie.tsx:89 | sempre |  |
| coluna | Responsável | OpDossie.tsx:90 | sempre |  |
| coluna | Aberto em | OpDossie.tsx:90 | sempre |  |
| coluna | Valor | OpDossie.tsx:90 | sempre |  |
| aviso ou selo | por menção | OpDossie.tsx:102 | v.porTexto |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(n => n + 1)}] | OpDossie.tsx:143 | sempre |  |
| aviso ou selo | <Faixa tom="erro" acao={tentarDeNovo}> | OpDossie.tsx:145 | se erroMontagem && !d |  |
| botão ou clique | Botao: 📦 Dossiê do lote ( unidades) [onClick={() => setVerLote(true)}] | OpDossie.tsx:174 | irmas.length > 0 |  |
| botão ou clique | Botao: Gerando... 📄 Baixar PDF [onClick={baixarPdf}] | OpDossie.tsx:178 | disabled={gerandoPdf} |  |
| aviso ou selo | <Faixa tom="erro" acao={tentarDeNovo}> | OpDossie.tsx:187 | falhas.length > 0 |  |
| aviso ou selo | O que está na tela pode estar desatualizado. | OpDossie.tsx:191 | erroMontagem && d |  |
| mensagem | 'Não foi possível gerar o PDF: ' + (e?.message \|\| e) | OpDossie.tsx:494 | se !tratarFalhaDeArquivoNovo(e) |  |
| botão ou clique | form: Buscando... 🔍 Buscar [onSubmit={buscar}] | OpDossie.tsx:553 | sempre |  |
| campo | input "Número da OP (ex.: A1530.2608) ou do pedido de venda (ex.: 1212)" | OpDossie.tsx:554 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | OpDossie.tsx:561 | erro |  |
| botão ou clique | Botao: 📦 Dossiê do lote inteiro: ` (${unidades} unidades)` [onClick={() => setLote(base)}] | OpDossie.tsx:569 | opcoes && opcoes.length > 1 && !dossie && !lote |  |
| aviso ou selo | A busca achou OPs e a lista mostra só as primeiras. Para achar outra, digite o número mais completo. | OpDossie.tsx:574 | opcoes && opcoes.length > 1 && !dossie && !lote E achadas > opcoes.length |  |
| botão ou clique | Botao: — — · [onClick={() => abrir(op)}] | OpDossie.tsx:579 | opcoes && opcoes.length > 1 && !dossie && !lote |  |
| botão ou clique | Botao: ← voltar à lista [onClick={() => setDossie(null)}] | OpDossie.tsx:590 | dossie E (opcoes?.length as number) > 1 |  |
| janela | "modal-overlay acn-dos-fundo" | OpDossie.tsx:604 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | OpDossie.tsx:609 | sempre |  |

## src/OpDossieLote.tsx (28)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível gerar o PDF do lote: ' + (e?.message \|\| e) | OpDossieLote.tsx:270 | se !tratarFalhaDeArquivoNovo(e) |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(t => t + 1)}] | OpDossieLote.tsx:274 | sempre |  |
| aviso ou selo | <Faixa tom="erro" acao={tentarDeNovo}> | OpDossieLote.tsx:275 | se erro |  |
| campo | input | OpDossieLote.tsx:290 | sempre |  |
| botão ou clique | Botao: Gerando... 📄 Baixar PDF para imprimir [onClick={baixarPdf}] | OpDossieLote.tsx:293 | disabled={gerando} |  |
| botão ou clique | Botao: ← voltar à OP [onClick={onVoltar}] | OpDossieLote.tsx:296 | onVoltar |  |
| aviso ou selo | Não foi possível ler: . | OpDossieLote.tsx:302 | r.falhas.length > 0 |  |
| aviso ou selo | em | OpDossieLote.tsx:325 | sempre |  |
| coluna | Item | OpDossieLote.tsx:347 | g.itens.length |  |
| coluna | Qt por carro | OpDossieLote.tsx:347 | g.itens.length |  |
| coluna | Descrição | OpDossieLote.tsx:347 | g.itens.length |  |
| coluna | Unid. | OpDossieLote.tsx:360 | sempre |  |
| coluna | Fluxo | OpDossieLote.tsx:360 | r.fluxos.misto |  |
| coluna | Modelo | OpDossieLote.tsx:360 | sempre |  |
| coluna | Chassi | OpDossieLote.tsx:360 | sempre |  |
| coluna | Placa | OpDossieLote.tsx:360 | sempre |  |
| coluna | Situação | OpDossieLote.tsx:360 | sempre |  |
| coluna | Onde está | OpDossieLote.tsx:360 | sempre |  |
| coluna | Há | OpDossieLote.tsx:360 | sempre |  |
| coluna | Pend. | OpDossieLote.tsx:360 | sempre |  |
| aviso ou selo | pendência(s) em aberto no lote `${p.setor \|\| p.grupo}: ${p.titulo} (${textoUnidades(p.unidades!, r.n)})` · | OpDossieLote.tsx:377 | r.pendencias.length > 0 |  |
| coluna | Unid. | OpDossieLote.tsx:391 | sempre |  |
| coluna | O quê | OpDossieLote.tsx:391 | sempre |  |
| coluna | Setor | OpDossieLote.tsx:391 | sempre |  |
| coluna | Situação | OpDossieLote.tsx:391 | sempre |  |
| coluna | Responsável | OpDossieLote.tsx:391 | sempre |  |
| coluna | Data | OpDossieLote.tsx:391 | sempre |  |
| coluna | Valor | OpDossieLote.tsx:391 | verValores |  |

## src/OpLote.tsx (32)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Etiqueta: "Abrir o lote inteiro" [onClick={abrir} onKeyDown={(e: Livre) => { if (e.key === 'Enter' \\|\\| e.k… | OpLote.tsx:49 | sempre |  |
| botão ou clique | div: [onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}] | OpLote.tsx:55 | aberto |  |
| janela ou peça | ModalLote: [onClose={() => setAberto(false)}] | OpLote.tsx:56 | aberto |  |
| aviso ou selo | Não foi possível ler as unidades do lote ( ) | OpLote.tsx:81 | se erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={tentarDeNovo}] | OpLote.tsx:81 | se erro |  |
| aviso ou selo | Não encontrei nenhuma unidade para o lote . Nada para alterar aqui. | OpLote.tsx:87 | se !unidades.length |  |
| mensagem | 'O lote precisa de pelo menos 1 item vendido.' | OpLote.tsx:114 | se !lista.length |  |
| pergunta | `Aplicar estes itens vendidos nas ${unidades.length} unidades do lote ${base}?\n\n${lista.map((v) => `• ${v.q… | OpLote.tsx:115 | sempre |  |
| mensagem | textoDoResultadoLote(r, r.erroLeitura ? 0 : (r.atualizadas.length + r.iguais + r.puladas.length + r.falhas.le… | OpLote.tsx:122 | sempre |  |
| mensagem | 'Não foi possível aplicar no lote: ' + explicarErroDoBanco(e) + ' Confira o histórico das unidades antes de t… | OpLote.tsx:125 | sempre |  |
| campo | ItensVendidosEditor | OpLote.tsx:132 | sempre |  |
| botão ou clique | Botao: Salvando… `Salvar nas ${unidades.length} unidades` [onClick={salvar}] | OpLote.tsx:134 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={aoFechar}] | OpLote.tsx:135 | disabled={salvando} |  |
| mensagem | `${c.rotulo} inválido: "${bruto}". Use só números, por exemplo 1200 ou 1.200,50.` | OpLote.tsx:197 | se c.tipo === 'valor' E se r.invalido |  |
| mensagem | recusa | OpLote.tsx:201 | se c.tipo === 'cep' E se recusa |  |
| mensagem | 'Preencha pelo menos um campo: só o que você preencher muda nas unidades.' | OpLote.tsx:206 | se !chaves.length |  |
| mensagem | `Este lote tem fluxos diferentes (${fluxosDoLote.texto}). Escolha em "Frete, destino e valores valem para" qu… | OpLote.tsx:211 | se fluxosDoLote.misto && dependentes.length && !fluxoAlvo |  |
| pergunta | `Aplicar nas ${unidades.length} unidades do lote ${base}?\n\n${chaves.map(k => `• ${rotulo(k)}: ${mudados[k]}… | OpLote.tsx:217 | sempre |  |
| mensagem | textoDoResultadoLote(r, r.erroLeitura ? 0 : unidades.length, true) | OpLote.tsx:225 | sempre |  |
| mensagem | 'Não foi possível aplicar no lote: ' + explicarErroDoBanco(e) + ' Confira o histórico das unidades antes de t… | OpLote.tsx:228 | sempre |  |
| campo | select "lote-fluxo-alvo" | OpLote.tsx:239 | fluxosDoLote.misto |  |
| campo | select {`lote-${c.campo}`} | OpLote.tsx:250 | c.tipo === 'frete' |  |
| campo | select {`lote-${c.campo}`} | OpLote.tsx:254 | NÃO (c.tipo === 'frete') E c.tipo === 'uf' |  |
| campo | textarea {`hoje: ${hoje(c.campo)}`} | OpLote.tsx:258 | NÃO (c.tipo === 'frete') E NÃO (c.tipo === 'uf') E c.tipo === 'area' |  |
| campo | CampoMoeda {`hoje: ${hoje(c.campo)}`} | OpLote.tsx:260 | NÃO (c.tipo === 'frete') E NÃO (c.tipo === 'uf') E NÃO (c.tipo === 'area') E c.tipo === 'valor' |  |
| campo | input {c.tipo === 'data' ? undefined : `hoje: ${hoje(c.campo)}`} | OpLote.tsx:262 | NÃO (c.tipo === 'frete') E NÃO (c.tipo === 'uf') E NÃO (c.tipo === 'area') E NÃO (c.tipo === 'valor') |  |
| botão ou clique | Botao: Salvando… `Aplicar nas ${unidades.length} unidades` [onClick={salvar}] | OpLote.tsx:270 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={aoFechar}] | OpLote.tsx:271 | disabled={salvando} |  |
| janela | "acn-opl-overlay acn-lote-fundo" | OpLote.tsx:286 | sempre |  |
| botão ou clique | Botao: Editar itens do lote [onClick={() => setPainel(painel === 'itens' ? null : 'itens')}] | OpLote.tsx:296 | pode |  |
| botão ou clique | Botao: Editar dados do lote [onClick={() => setPainel(painel === 'dados' ? null : 'dados')}] | OpLote.tsx:298 | pode |  |
| botão ou clique | BotaoFechar: [onClick={onClose}] | OpLote.tsx:303 | sempre |  |

