# Inventário: etapa 20, Financeiro (quinta fatia: Pagamentos de terceiros, Tarefas e Pendências)

**Só desta fatia:** `PagamentosTerceirosTab`, `PagamentosTerceirosJanelas`, `FinanceiroKanban`, `PendenciasFinanceiroTela`.
**Compartilhados que ela mexe:** `FinanceiroTab` (a moldura das três abas) e `visual-novo-financeiro.css`. A janela da viagem é a da etapa 14.
**Telas:** `#/financeiro/pagamentos` (`?pagamento=`, `?empresa=`, `?ver=lista`), `kanban`, `tarefa/<código>` e `pendencias` (`?ver=tabela`). As mesmas permissões de antes (Ver valores; quem vê todas as tarefas).

Feito sobre `origin/main` 82a8fad0, antes de mexer. Testes de antes: pagamentos 32 e 17 de regra, endereços da tarefa 55, dois CNPJ (cena pagamentos) 3 e uma falha antiga: 107 certas.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| Pagamentos só em quadro | Quadro (o mesmo arrastar) ou Lista com o pedido ao lado; no celular, uma etapa por vez |
| botões Fechar, depois os passos | o passo principal primeiro; Cancelar o pedido e Fechar no fim |
| botão que troca Quadro e Agenda | os dois à vista |
| observações e anexos no pé da janela da tarefa | ao lado dos campos |
| campo de arquivo do navegador na tarefa | botão Anexar arquivos |
| avisos numa gaveta própria | a mesma gaveta de Menções e Avisos |
| reler as tarefas apagava o quadro e o que se escrevia na janela das vencidas | os dois ficam; cartão movido durante a releitura não volta |
| arquivos do pedido não lidos: só a faixa | faixa com Tentar de novo |
| Pendências em tabelas | Lista com a viagem ao lado, ou as mesmas tabelas |

Travas: nenhuma consulta, gravação ou permissão mudou. `temTitulo(` aparece uma vez a mais, porque a ficha do pedido e os botões dos passos viraram duas peças, cada uma com a mesma conta.

## src/PagamentosTerceirosTab.tsx (26)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| arrastar | div: serviço s ` · NF ${p.nota_fiscal}` , ` e mais ${ligacoes.length - 3}` `Vence ${dataBR(p.vencimento)}` Se… | PagamentosTerceirosTab.tsx:38 | sempre | PagamentosTerceirosTab.tsx:58 |
| aviso ou selo | {s.dica} | PagamentosTerceirosTab.tsx:54 | selos.length > 0 | PagamentosTerceirosTab.tsx:71 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', chave: 'pagamento', padrao: 'todos', aba: 'pagamentos', validar: v … | PagamentosTerceirosTab.tsx:74 | sempre | PagamentosTerceirosTab.tsx:95 |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, aba: 'pagamentos', val… | PagamentosTerceirosTab.tsx:76 | sempre | PagamentosTerceirosTab.tsx:95 |
| atualização periódica | intervaloVisivel(() => { void ler(); }, 60000) | PagamentosTerceirosTab.tsx:97 | sempre | PagamentosTerceirosTab.tsx:121 |
| mensagem | para === 'aceito' ? `${p.numero} aceito: virou o título ${r.dados.titulo_numero \|\| ''} nas Contas a pagar, … | PagamentosTerceirosTab.tsx:130 | sempre | PagamentosTerceirosTab.tsx:153 |
| mensagem | via.porque | PagamentosTerceirosTab.tsx:140 | se !via.pode | PagamentosTerceirosTab.tsx:177 |
| mensagem | e | PagamentosTerceirosTab.tsx:141 | se via.pede === 'nada' E se e | PagamentosTerceirosTab.tsx:164 |
| pergunta | `Cancelar o pedido ${p.numero}? Diga o motivo (pelo menos 5 letras). O serviço volta a poder ser pedido de no… | PagamentosTerceirosTab.tsx:152 | sempre | PagamentosTerceirosTab.tsx:178 |
| mensagem | 'Diga o motivo do cancelamento (pelo menos 5 letras).' | PagamentosTerceirosTab.tsx:154 | se motivo.trim().length < 5 | PagamentosTerceirosTab.tsx:177 |
| pergunta | `Cancelar o pedido de pagamento ${p.numero}?` | PagamentosTerceirosTab.tsx:155 | sempre | PagamentosTerceirosTab.tsx:178 |
| mensagem | r.erro | PagamentosTerceirosTab.tsx:157 | se !r.ok | PagamentosTerceirosTab.tsx:183 |
| mensagem | `Pedido ${p.numero} cancelado.` | PagamentosTerceirosTab.tsx:160 | sempre | PagamentosTerceirosTab.tsx:183 |
| campo | input "Buscar por favorecido, número, nota, OP, solicitante…" | PagamentosTerceirosTab.tsx:166 | sempre | PagamentosTerceirosTab.tsx:250 |
| aba ou filtro | Chips {FILTROS_DO_QUADRO} | PagamentosTerceirosTab.tsx:167 | sempre | PagamentosTerceirosTab.tsx:253 |
| aba ou filtro | Chips {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} | PagamentosTerceirosTab.tsx:168 | sempre | PagamentosTerceirosTab.tsx:251 |
| campo | input | PagamentosTerceirosTab.tsx:169 | sempre | PagamentosTerceirosTab.tsx:254 |
| botão ou clique | Botao: Atualizando… Atualizar [onClick={() => void ler()}] | PagamentosTerceirosTab.tsx:170 | disabled={carregando} | PagamentosTerceirosTab.tsx:237 |
| aviso ou selo | Não foi possível ler os pagamentos: . O quadro mostra o que foi lido da última vez. | PagamentosTerceirosTab.tsx:173 | erro | PagamentosTerceirosTab.tsx:237 |
| botão ou clique | Botao: Tentar de novo [onClick={() => void ler()}] | PagamentosTerceirosTab.tsx:173 | erro | PagamentosTerceirosTab.tsx:237 |
| aviso ou selo | Não foi possível ler os arquivos dos pedidos ( ): os cartões dizem "Nota não conferida" em vez de "Sem nota f… | PagamentosTerceirosTab.tsx:174 | !erro && erroDosAnexos | PagamentosTerceirosTab.tsx:259 |
| aviso ou selo | pedido s em aberto sem o arquivo da nota fiscal. | PagamentosTerceirosTab.tsx:176 | lido && semNota !== null && semNota > 0 && filtro !== 'sem-nota' | PagamentosTerceirosTab.tsx:261 |
| botão ou clique | Botao: Ver quais [onClick={() => setFiltro('sem-nota')}] | PagamentosTerceirosTab.tsx:176 | lido && semNota !== null && semNota > 0 && filtro !== 'sem-nota' | PagamentosTerceirosTab.tsx:261 |
| arrastar | section: ` · ${reaisDoServico(somaDoValor(cartoes))}` [onDragOver={e => { e.preventDefault(); if (soltarEm !=… | PagamentosTerceirosTab.tsx:184 | lido | PagamentosTerceirosTab.tsx:190 |
| janela ou peça | ModalDoPagamento: [onClose={() => setAbertoId(null)}] | PagamentosTerceirosTab.tsx:202 | aberto | PagamentosTerceirosTab.tsx:269 |
| janela ou peça | ModalDoPasso: [onClose={() => setPasso(null)}] | PagamentosTerceirosTab.tsx:206 | passo && noPasso | PagamentosTerceirosTab.tsx:269 |

## src/PagamentosTerceirosJanelas.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | PagamentosTerceirosJanelas.tsx:55 | sempre | PagamentosTerceirosJanelas.tsx:92 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | PagamentosTerceirosJanelas.tsx:59 | disabled={ocupado} | PagamentosTerceirosJanelas.tsx:121 |
| campo | textarea {pede === 'devolver' ? 'Ex.: falta a nota fiscal; o CNPJ da nota não é o do prestador…' : 'Ex.: paga… | PagamentosTerceirosJanelas.tsx:76 | (pede === 'devolver' \|\| pede === 'reabrir') | PagamentosTerceirosJanelas.tsx:76 |
| aviso ou selo | <Faixa tom="erro"> | PagamentosTerceirosJanelas.tsx:81 | erro | PagamentosTerceirosJanelas.tsx:93 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | PagamentosTerceirosJanelas.tsx:84 | disabled={ocupado} | PagamentosTerceirosJanelas.tsx:93 |
| botão ou clique | Botao: Gravando… aceitar Aceitar e criar o título devolver Devolver Reabrir [onClick={confirmar}] | PagamentosTerceirosJanelas.tsx:85 | disabled={ocupado} | PagamentosTerceirosJanelas.tsx:68 |
| mensagem | e | PagamentosTerceirosJanelas.tsx:117 | se e | PagamentosTerceirosJanelas.tsx:151 |
| mensagem | `Não foi possível anexar estes arquivos:\n\n${r.falhas.join('\n')}` | PagamentosTerceirosJanelas.tsx:121 | se r.falhas.length | PagamentosTerceirosJanelas.tsx:155 |
| mensagem | `${r.enviados.length === 1 ? 'Arquivo anexado' : 'Arquivos anexados'} ao pedido ${p.numero}.` | PagamentosTerceirosJanelas.tsx:122 | sempre | PagamentosTerceirosJanelas.tsx:156 |
| mensagem | ok ? `${oQue} copiado.` : `Não foi possível copiar: selecione o texto e copie à mão.` | PagamentosTerceirosJanelas.tsx:129 | sempre | PagamentosTerceirosJanelas.tsx:163 |
| janela | "modal-overlay" | PagamentosTerceirosJanelas.tsx:141 | sempre | PagamentosTerceirosJanelas.tsx:185 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | PagamentosTerceirosJanelas.tsx:145 | sempre | PagamentosTerceirosJanelas.tsx:185 |
| aviso ou selo | <Selo familia={SELO_DA_SITUACAO[situacao]}> | PagamentosTerceirosJanelas.tsx:149 | sempre | PagamentosTerceirosJanelas.tsx:175 |
| aviso ou selo | {s.dica} | PagamentosTerceirosJanelas.tsx:150 | sempre | PagamentosTerceirosJanelas.tsx:175 |
| aviso ou selo | ` Título ${p.titulo_numero}.` | PagamentosTerceirosJanelas.tsx:153 | comTitulo && situacao !== 'devolvido' | PagamentosTerceirosJanelas.tsx:176 |
| botão ou clique | Botao: Abrir o título [onClick={() => abrirTituloNasContas(p.titulo_numero!)}] | PagamentosTerceirosJanelas.tsx:153 | comTitulo && situacao !== 'devolvido' E veContas && p.titulo_numero | PagamentosTerceirosJanelas.tsx:176 |
| aviso ou selo | Devolvido. Motivo: . Quem pediu corrige e pede de novo; nasce outro cartão. | PagamentosTerceirosJanelas.tsx:157 | situacao === 'devolvido' && p.motivo_retorno | PagamentosTerceirosJanelas.tsx:180 |
| aviso ou selo | Cancelado por quem pediu. Motivo: . | PagamentosTerceirosJanelas.tsx:158 | situacao === 'cancelado' && p.motivo_retorno | PagamentosTerceirosJanelas.tsx:181 |
| botão ou clique | Botao: "Copiar o documento" [onClick={() => void copiar(p.documento \\|\\| '', 'Documento')}] | PagamentosTerceirosJanelas.tsx:162 | p.documento | PagamentosTerceirosJanelas.tsx:193 |
| botão ou clique | Botao: "Copiar o valor" [onClick={() => void copiar(Number(p.valor).toFixed(2).replace('.', …] | PagamentosTerceirosJanelas.tsx:163 | verValor | PagamentosTerceirosJanelas.tsx:185 |
| botão ou clique | Botao: "Copiar os dados para pagar" [onClick={() => void copiar(p.dados_pagamento \\|\\| '', 'Dado para pa…] | PagamentosTerceirosJanelas.tsx:170 | p.dados_pagamento | PagamentosTerceirosJanelas.tsx:197 |
| aviso ou selo | Não foi possível ler os arquivos agora: | PagamentosTerceirosJanelas.tsx:184 | erroAnexos | PagamentosTerceirosJanelas.tsx:214 |
| aviso ou selo | Este pedido não tem o arquivo da nota fiscal. Anexe abaixo ou devolva a quem pediu. | PagamentosTerceirosJanelas.tsx:185 | !erroAnexos && !temArquivoDaNota(anexos) && situacao !== 'devolvido' && situacao !== 'cancelado' | PagamentosTerceirosJanelas.tsx:215 |
| aviso ou selo | Arquivo | PagamentosTerceirosJanelas.tsx:190 | anexos.length > 0 | PagamentosTerceirosJanelas.tsx:220 |
| link | 📄 | PagamentosTerceirosJanelas.tsx:191 | anexos.length > 0 | PagamentosTerceirosJanelas.tsx:221 |
| campo | input {`Anexar ${ROTULO_DO_ANEXO[tipo].toLowerCase()}`} | PagamentosTerceirosJanelas.tsx:199 | disabled={subindo} | PagamentosTerceirosJanelas.tsx:121 |
| botão ou clique | Botao: Cancelar o pedido [onClick={aoCancelar}] | PagamentosTerceirosJanelas.tsx:215 | situacao === 'solicitado' | PagamentosTerceirosJanelas.tsx:248 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | PagamentosTerceirosJanelas.tsx:216 | sempre | PagamentosTerceirosJanelas.tsx:254 |
| botão ou clique | Botao: [onClick={() => aoMover(d)}] | PagamentosTerceirosJanelas.tsx:218 | sempre | PagamentosTerceirosJanelas.tsx:119 |

## src/FinanceiroKanban.tsx (74)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe o motivo do atraso.' | FinanceiroKanban.tsx:123 | se !motivo.trim() | FinanceiroKanban.tsx:141 |
| mensagem | 'Informe a nova data de conclusão.' | FinanceiroKanban.tsx:124 | se !novaData | FinanceiroKanban.tsx:142 |
| mensagem | 'A nova data não pode ser no passado.' | FinanceiroKanban.tsx:125 | se novaData < hojeISO() | FinanceiroKanban.tsx:143 |
| mensagem | 'Não foi possível salvar: ' + error.message | FinanceiroKanban.tsx:135 | se error | FinanceiroKanban.tsx:152 |
| campo | textarea "Motivo do atraso *" | FinanceiroKanban.tsx:147 | sempre | FinanceiroKanban.tsx:164 |
| campo | input {`kb-nova-${tarefa.id}`} | FinanceiroKanban.tsx:151 | sempre | FinanceiroKanban.tsx:169 |
| botão ou clique | Botao: Salvando... Registrar e replanejar [onClick={salvar}] | FinanceiroKanban.tsx:153 | disabled={salvando} | FinanceiroKanban.tsx:172 |
| janela | "modal-overlay" | FinanceiroKanban.tsx:166 | sempre | FinanceiroKanban.tsx:165 |
| botão ou clique | div: [onClick={onClose}] | FinanceiroKanban.tsx:192 | sempre | FinanceiroKanban.tsx:172 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | FinanceiroKanban.tsx:201 | sempre | FinanceiroKanban.tsx:303 |
| mensagem | `Não subiu "${f.name}": ${explicarErroDeEnvio(erroEnvio, f)}` | FinanceiroKanban.tsx:265 | se erroEnvio \|\| !valor | FinanceiroKanban.tsx:259 |
| mensagem | `"${f.name}" subiu, mas não foi registrado na tarefa: ${erroLinha.message}` | FinanceiroKanban.tsx:271 | se erroLinha | FinanceiroKanban.tsx:265 |
| pergunta | `Apagar o anexo "${a.nome}"?` | FinanceiroKanban.tsx:281 | sempre | FinanceiroKanban.tsx:274 |
| mensagem | 'Não foi possível apagar o anexo: ' + error.message | FinanceiroKanban.tsx:283 | se error | FinanceiroKanban.tsx:276 |
| aviso ou selo | Não foi possível ler os anexos desta tarefa ( ). | FinanceiroKanban.tsx:300 | erroLeitura | FinanceiroKanban.tsx:291 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FinanceiroKanban.tsx:300 | erroLeitura | FinanceiroKanban.tsx:291 |
| link | (sem texto) | FinanceiroKanban.tsx:307 | sempre | PagamentosTerceirosJanelas.tsx:92 |
| botão ou clique | Botao: "Apagar" [onClick={() => apagar(a)}] | FinanceiroKanban.tsx:312 | a.criado_por === currentUser?.email | FinanceiroKanban.tsx:303 |
| campo | input "Anexar arquivos" | FinanceiroKanban.tsx:317 | disabled={subindo} | FinanceiroKanban.tsx:303 |
| mensagem | 'Não foi possível anotar: ' + error.message | FinanceiroKanban.tsx:346 | se error | FinanceiroKanban.tsx:336 |
| mensagem | 'Informe o título da tarefa.' | FinanceiroKanban.tsx:351 | se !titulo.trim() | FinanceiroKanban.tsx:341 |
| mensagem | 'Tarefa que se repete precisa de vencimento: é dele que sai a data da próxima.' | FinanceiroKanban.tsx:353 | se recorrencia && !vencimento | FinanceiroKanban.tsx:343 |
| mensagem | 'A tarefa foi salva, mas não foi possível avisar: ' + falhas.join('; ') | FinanceiroKanban.tsx:369 | se falhas.length | FinanceiroKanban.tsx:359 |
| mensagem | 'Não foi possível salvar: ' + error.message | FinanceiroKanban.tsx:375 | se editando E se error | FinanceiroKanban.tsx:365 |
| mensagem | 'Não foi possível criar: ' + error.message | FinanceiroKanban.tsx:385 | se error | FinanceiroKanban.tsx:375 |
| janela | "modal-overlay" | FinanceiroKanban.tsx:392 | sempre | FinanceiroKanban.tsx:383 |
| botão ou clique | Botao: "Copiar o link desta tarefa" [onClick={() => copiarLinkDoRegistroComAviso('financeiro', 'tarefa',…] | FinanceiroKanban.tsx:396 | editando | FinanceiroKanban.tsx:383 |
| link e endereço | copiarLinkDoRegistroComAviso('financeiro', 'tarefa', tarefa.id, 'da tarefa') | FinanceiroKanban.tsx:396 | editando | FinanceiroKanban.tsx:383 |
| campo | input "kb-titulo" | FinanceiroKanban.tsx:401 | sempre | FinanceiroKanban.tsx:416 |
| campo | MencaoTextarea "@Nome para mencionar alguém" | FinanceiroKanban.tsx:406 | sempre | FinanceiroKanban.tsx:422 |
| campo | ParticipantesPicker {participantes} | FinanceiroKanban.tsx:408 | sempre | FinanceiroKanban.tsx:424 |
| campo | ColaboradorSelect {responsavel} | FinanceiroKanban.tsx:412 | sempre | FinanceiroKanban.tsx:428 |
| campo | input "kb-venc" | FinanceiroKanban.tsx:416 | sempre | FinanceiroKanban.tsx:431 |
| campo | select "kb-tipo" | FinanceiroKanban.tsx:421 | sempre | FinanceiroKanban.tsx:436 |
| campo | select "kb-rep" | FinanceiroKanban.tsx:429 | sempre | FinanceiroKanban.tsx:444 |
| campo | input | FinanceiroKanban.tsx:445 | recorrencia E editando | FinanceiroKanban.tsx:461 |
| campo | input "anotar alguma coisa nesta tarefa" | FinanceiroKanban.tsx:471 | editando | FinanceiroKanban.tsx:447 |
| botão ou clique | Botao: Anotar [onClick={anotar}] | FinanceiroKanban.tsx:474 | editando E disabled={!novaObs.trim()} | FinanceiroKanban.tsx:407 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FinanceiroKanban.tsx:482 | sempre | FinanceiroKanban.tsx:388 |
| botão ou clique | Botao: Salvando... Salvar Criar tarefa [onClick={salvar}] | FinanceiroKanban.tsx:483 | disabled={salvando} | FinanceiroKanban.tsx:505 |
| mensagem | /duplicat\|unique/i.test(error.message) ? `Já existe um tipo "${nome}".` : error.message | FinanceiroKanban.tsx:505 | se error | FinanceiroKanban.tsx:485 |
| pergunta | `Tirar "${t.nome}" da lista? As tarefas que já usam continuam como estão.` | FinanceiroKanban.tsx:510 | sempre | FinanceiroKanban.tsx:490 |
| mensagem | 'Não foi possível tirar o tipo: ' + error.message | FinanceiroKanban.tsx:512 | se error | FinanceiroKanban.tsx:492 |
| janela | "modal-overlay" | FinanceiroKanban.tsx:517 | sempre | FinanceiroKanban.tsx:504 |
| campo | input "ex.: Guia de imposto" | FinanceiroKanban.tsx:527 | sempre | FinanceiroKanban.tsx:502 |
| botão ou clique | Botao: Adicionar [onClick={criar}] | FinanceiroKanban.tsx:530 | disabled={salvando \|\| !novo.trim()} | FinanceiroKanban.tsx:505 |
| botão ou clique | Botao: tirar [onClick={() => desligar(t)}] | FinanceiroKanban.tsx:537 | NÃO (tipos.length === 0) | FinanceiroKanban.tsx:510 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FinanceiroKanban.tsx:542 | sempre | FinanceiroKanban.tsx:499 |
| botão ou clique | div: · — [onClick={() => onEditar(t)}] | FinanceiroKanban.tsx:578 | sempre | FinanceiroKanban.tsx:559 |
| botão ou clique | div: · sem responsável [onClick={() => onEditar(t)}] | FinanceiroKanban.tsx:596 | semData.length > 0 | FinanceiroKanban.tsx:559 |
| botão ou clique | div: `venceu ${fmtDt(tarefa.data_vencimento)}` [onClick={() => onEditar(tarefa)}] | FinanceiroKanban.tsx:615 | sempre | FinanceiroKanban.tsx:581 |
| aviso ou selo | <Selo familia="marca" ponto={false}> | FinanceiroKanban.tsx:620 | tipo | FinanceiroKanban.tsx:587 |
| aviso ou selo | {`Ao concluir, a próxima já nasce (${rotuloRecorrencia(tarefa.recorrencia).toLowerCase()})`} | FinanceiroKanban.tsx:623 | tarefa.recorrencia | FinanceiroKanban.tsx:587 |
| aviso ou selo | <Tag> | FinanceiroKanban.tsx:628 | tarefa.responsavel_nome | FinanceiroKanban.tsx:594 |
| botão ou clique | div: [onClick={e => e.stopPropagation()}] | FinanceiroKanban.tsx:641 | sempre | FinanceiroKanban.tsx:611 |
| botão ou clique | Botao: [onClick={() => onMover(tarefa, ETAPAS[idx - 1])}] | FinanceiroKanban.tsx:643 | idx > 0 | FinanceiroKanban.tsx:605 |
| botão ou clique | Botao: [onClick={() => onMover(tarefa, ETAPAS[idx + 1])}] | FinanceiroKanban.tsx:648 | idx < ETAPAS.length - 1 | FinanceiroKanban.tsx:600 |
| botão ou clique | Botao: "Excluir" [onClick={() => onExcluir(tarefa)}] | FinanceiroKanban.tsx:653 | podeExcluir | FinanceiroKanban.tsx:610 |
| mensagem | 'Não foi possível mover a tarefa: ' + erroMover.message | FinanceiroKanban.tsx:741 | se erroMover | FinanceiroKanban.tsx:707 |
| mensagem | 'A tarefa foi concluída, mas a próxima ocorrência não pôde ser criada: ' + error.message | FinanceiroKanban.tsx:759 | se novaEtapa === 'Concluído' && tarefa.recorrencia && tarefa.recorrencia_ativa !== false E se error | FinanceiroKanban.tsx:726 |
| mensagem | `Tarefa concluída. A próxima "${tarefa.titulo}" já está no quadro, para ${fmtDt(venc)}.` | FinanceiroKanban.tsx:760 | se novaEtapa === 'Concluído' && tarefa.recorrencia && tarefa.recorrencia_ativa !== false | FinanceiroKanban.tsx:726 |
| pergunta | `Excluir a tarefa "${tarefa.titulo}"?` | FinanceiroKanban.tsx:765 | sempre | FinanceiroKanban.tsx:731 |
| mensagem | 'Não foi possível excluir a tarefa: ' + error.message | FinanceiroKanban.tsx:767 | se error | FinanceiroKanban.tsx:735 |
| link e endereço | useRegistroNoEndereco({ tela: 'financeiro', tipo: 'tarefa', rotulo: 'a tarefa', aberto: modalTarefa?.id ? Str… | FinanceiroKanban.tsx:774 | sempre | FinanceiroKanban.tsx:746 |
| campo | select "Filtrar por responsável" | FinanceiroKanban.tsx:799 | veTudo && responsaveis.length > 1 | FinanceiroKanban.tsx:800 |
| botão ou clique | Botao: quadro Agenda Quadro [onClick={() => setVista(v => v === 'quadro' ? 'agenda' : 'quadro')}] | FinanceiroKanban.tsx:805 | sempre | FinanceiroKanban.tsx:775 |
| botão ou clique | Botao: Tipos [onClick={() => setModalTipos(true)}] | FinanceiroKanban.tsx:809 | sempre | FinanceiroKanban.tsx:790 |
| botão ou clique | Botao: Avisos ` (${totalAvisos})` [onClick={() => setPainelAvisos(true)}] | FinanceiroKanban.tsx:810 | sempre | FinanceiroKanban.tsx:791 |
| botão ou clique | Botao: + Nova tarefa [onClick={() => setModalTarefa({})}] | FinanceiroKanban.tsx:813 | sempre | FinanceiroKanban.tsx:795 |
| aviso ou selo | `Não foi possível carregar as tarefas (${erroLeitura}). O quadro pode estar incompleto.` `Não foi possível co… | FinanceiroKanban.tsx:819 | (erroLeitura \|\| erroPermissao) | FinanceiroKanban.tsx:810 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FinanceiroKanban.tsx:819 | (erroLeitura \|\| erroPermissao) | FinanceiroKanban.tsx:810 |
| janela ou peça | ModalTiposTarefa: [onClose={() => setModalTipos(false)}] | FinanceiroKanban.tsx:852 | modalTipos | FinanceiroKanban.tsx:821 |
| janela ou peça | ModalTarefa: [onClose={() => setModalTarefa(null)}] | FinanceiroKanban.tsx:855 | modalTarefa | FinanceiroKanban.tsx:824 |
| janela ou peça | PainelAvisos: [onClose={() => setPainelAvisos(false)}] | FinanceiroKanban.tsx:860 | painelAvisos | FinanceiroKanban.tsx:828 |

## src/PendenciasFinanceiroTela.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Atualizar [onClick={carregar}] | PendenciasFinanceiroTela.tsx:40 | disabled={carregando} | PendenciasFinanceiroTela.tsx:62 |
| aviso ou selo | Não foi possível ler as viagens ( ); a lista de pendências não vale agora. | PendenciasFinanceiroTela.tsx:44 | erro | PendenciasFinanceiroTela.tsx:69 |
| aviso ou selo | urgente(s). A equipe sai em 2 dias ou menos sem a verba liberada, ou há viagem finalizada há 7 dias ou mais s… | PendenciasFinanceiroTela.tsx:45 | !erro && urgentes > 0 | PendenciasFinanceiroTela.tsx:70 |
| coluna | Viagem | PendenciasFinanceiroTela.tsx:56 | sempre | PendenciasFinanceiroTela.tsx:97 |
| coluna | O que fazer | PendenciasFinanceiroTela.tsx:56 | sempre | PendenciasFinanceiroTela.tsx:97 |
| coluna | Prazo | PendenciasFinanceiroTela.tsx:56 | sempre | PendenciasFinanceiroTela.tsx:97 |
| coluna | (sem texto) | PendenciasFinanceiroTela.tsx:56 | sempre | PendenciasFinanceiroTela.tsx:97 |
| botão ou clique | tr: Abrir [onClick={() => setAberta(p.viagem)}] | PendenciasFinanceiroTela.tsx:58 | sempre | PendenciasFinanceiroTela.tsx:82 |
| aviso ou selo | <Selo familia={p.urgente ? 'erro' : tipo === 'comprovante' ? 'atencao' : 'neutro'} ponto={false}> | PendenciasFinanceiroTela.tsx:67 | sempre | PendenciasFinanceiroTela.tsx:108 |
| botão ou clique | Botao: Abrir [onClick={(e) => { e.stopPropagation(); setAberta(p.viagem); }}] | PendenciasFinanceiroTela.tsx:68 | sempre | PendenciasFinanceiroTela.tsx:109 |

