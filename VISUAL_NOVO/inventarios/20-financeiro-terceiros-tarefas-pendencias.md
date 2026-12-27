# Inventário

Feito sobre `origin/main` 82a8fad0. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/PagamentosTerceirosTab.tsx (26)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| arrastar | div: serviço s ` · NF ${p.nota_fiscal}` , ` e mais ${ligacoes.length - 3}` `Vence ${dataBR(p.vencimento)}` Se… | PagamentosTerceirosTab.tsx:38 | sempre |  |
| aviso ou selo | {s.dica} | PagamentosTerceirosTab.tsx:54 | selos.length > 0 |  |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', chave: 'pagamento', padrao: 'todos', aba: 'pagamentos', validar: v … | PagamentosTerceirosTab.tsx:74 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'financeiro', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, aba: 'pagamentos', val… | PagamentosTerceirosTab.tsx:76 | sempre |  |
| atualização periódica | intervaloVisivel(() => { void ler(); }, 60000) | PagamentosTerceirosTab.tsx:97 | sempre |  |
| mensagem | para === 'aceito' ? `${p.numero} aceito: virou o título ${r.dados.titulo_numero \|\| ''} nas Contas a pagar, … | PagamentosTerceirosTab.tsx:130 | sempre |  |
| mensagem | via.porque | PagamentosTerceirosTab.tsx:140 | se !via.pode |  |
| mensagem | e | PagamentosTerceirosTab.tsx:141 | se via.pede === 'nada' E se e |  |
| pergunta | `Cancelar o pedido ${p.numero}? Diga o motivo (pelo menos 5 letras). O serviço volta a poder ser pedido de no… | PagamentosTerceirosTab.tsx:152 | sempre |  |
| mensagem | 'Diga o motivo do cancelamento (pelo menos 5 letras).' | PagamentosTerceirosTab.tsx:154 | se motivo.trim().length < 5 |  |
| pergunta | `Cancelar o pedido de pagamento ${p.numero}?` | PagamentosTerceirosTab.tsx:155 | sempre |  |
| mensagem | r.erro | PagamentosTerceirosTab.tsx:157 | se !r.ok |  |
| mensagem | `Pedido ${p.numero} cancelado.` | PagamentosTerceirosTab.tsx:160 | sempre |  |
| campo | input "Buscar por favorecido, número, nota, OP, solicitante…" | PagamentosTerceirosTab.tsx:166 | sempre |  |
| aba ou filtro | Chips {FILTROS_DO_QUADRO} | PagamentosTerceirosTab.tsx:167 | sempre |  |
| aba ou filtro | Chips {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} | PagamentosTerceirosTab.tsx:168 | sempre |  |
| campo | input | PagamentosTerceirosTab.tsx:169 | sempre |  |
| botão ou clique | Botao: Atualizando… Atualizar [onClick={() => void ler()}] | PagamentosTerceirosTab.tsx:170 | disabled={carregando} |  |
| aviso ou selo | Não foi possível ler os pagamentos: . O quadro mostra o que foi lido da última vez. | PagamentosTerceirosTab.tsx:173 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => void ler()}] | PagamentosTerceirosTab.tsx:173 | erro |  |
| aviso ou selo | Não foi possível ler os arquivos dos pedidos ( ): os cartões dizem "Nota não conferida" em vez de "Sem nota f… | PagamentosTerceirosTab.tsx:174 | !erro && erroDosAnexos |  |
| aviso ou selo | pedido s em aberto sem o arquivo da nota fiscal. | PagamentosTerceirosTab.tsx:176 | lido && semNota !== null && semNota > 0 && filtro !== 'sem-nota' |  |
| botão ou clique | Botao: Ver quais [onClick={() => setFiltro('sem-nota')}] | PagamentosTerceirosTab.tsx:176 | lido && semNota !== null && semNota > 0 && filtro !== 'sem-nota' |  |
| arrastar | section: ` · ${reaisDoServico(somaDoValor(cartoes))}` [onDragOver={e => { e.preventDefault(); if (soltarEm !=… | PagamentosTerceirosTab.tsx:184 | lido |  |
| janela ou peça | ModalDoPagamento: [onClose={() => setAbertoId(null)}] | PagamentosTerceirosTab.tsx:202 | aberto |  |
| janela ou peça | ModalDoPasso: [onClose={() => setPasso(null)}] | PagamentosTerceirosTab.tsx:206 | passo && noPasso |  |

## src/PagamentosTerceirosJanelas.tsx (29)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | PagamentosTerceirosJanelas.tsx:55 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | PagamentosTerceirosJanelas.tsx:59 | disabled={ocupado} |  |
| campo | textarea {pede === 'devolver' ? 'Ex.: falta a nota fiscal; o CNPJ da nota não é o do prestador…' : 'Ex.: paga… | PagamentosTerceirosJanelas.tsx:76 | (pede === 'devolver' \|\| pede === 'reabrir') |  |
| aviso ou selo | <Faixa tom="erro"> | PagamentosTerceirosJanelas.tsx:81 | erro |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | PagamentosTerceirosJanelas.tsx:84 | disabled={ocupado} |  |
| botão ou clique | Botao: Gravando… aceitar Aceitar e criar o título devolver Devolver Reabrir [onClick={confirmar}] | PagamentosTerceirosJanelas.tsx:85 | disabled={ocupado} |  |
| mensagem | e | PagamentosTerceirosJanelas.tsx:117 | se e |  |
| mensagem | `Não foi possível anexar estes arquivos:\n\n${r.falhas.join('\n')}` | PagamentosTerceirosJanelas.tsx:121 | se r.falhas.length |  |
| mensagem | `${r.enviados.length === 1 ? 'Arquivo anexado' : 'Arquivos anexados'} ao pedido ${p.numero}.` | PagamentosTerceirosJanelas.tsx:122 | sempre |  |
| mensagem | ok ? `${oQue} copiado.` : `Não foi possível copiar: selecione o texto e copie à mão.` | PagamentosTerceirosJanelas.tsx:129 | sempre |  |
| janela | "modal-overlay" | PagamentosTerceirosJanelas.tsx:141 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | PagamentosTerceirosJanelas.tsx:145 | sempre |  |
| aviso ou selo | <Selo familia={SELO_DA_SITUACAO[situacao]}> | PagamentosTerceirosJanelas.tsx:149 | sempre |  |
| aviso ou selo | {s.dica} | PagamentosTerceirosJanelas.tsx:150 | sempre |  |
| aviso ou selo | ` Título ${p.titulo_numero}.` | PagamentosTerceirosJanelas.tsx:153 | comTitulo && situacao !== 'devolvido' |  |
| botão ou clique | Botao: Abrir o título [onClick={() => abrirTituloNasContas(p.titulo_numero!)}] | PagamentosTerceirosJanelas.tsx:153 | comTitulo && situacao !== 'devolvido' E veContas && p.titulo_numero |  |
| aviso ou selo | Devolvido. Motivo: . Quem pediu corrige e pede de novo; nasce outro cartão. | PagamentosTerceirosJanelas.tsx:157 | situacao === 'devolvido' && p.motivo_retorno |  |
| aviso ou selo | Cancelado por quem pediu. Motivo: . | PagamentosTerceirosJanelas.tsx:158 | situacao === 'cancelado' && p.motivo_retorno |  |
| botão ou clique | Botao: "Copiar o documento" [onClick={() => void copiar(p.documento \\|\\| '', 'Documento')}] | PagamentosTerceirosJanelas.tsx:162 | p.documento |  |
| botão ou clique | Botao: "Copiar o valor" [onClick={() => void copiar(Number(p.valor).toFixed(2).replace('.', …] | PagamentosTerceirosJanelas.tsx:163 | verValor |  |
| botão ou clique | Botao: "Copiar os dados para pagar" [onClick={() => void copiar(p.dados_pagamento \\|\\| '', 'Dado para pa…] | PagamentosTerceirosJanelas.tsx:170 | p.dados_pagamento |  |
| aviso ou selo | Não foi possível ler os arquivos agora: | PagamentosTerceirosJanelas.tsx:184 | erroAnexos |  |
| aviso ou selo | Este pedido não tem o arquivo da nota fiscal. Anexe abaixo ou devolva a quem pediu. | PagamentosTerceirosJanelas.tsx:185 | !erroAnexos && !temArquivoDaNota(anexos) && situacao !== 'devolvido' && situacao !== 'cancelado' |  |
| aviso ou selo | Arquivo | PagamentosTerceirosJanelas.tsx:190 | anexos.length > 0 |  |
| link | 📄 | PagamentosTerceirosJanelas.tsx:191 | anexos.length > 0 |  |
| campo | input {`Anexar ${ROTULO_DO_ANEXO[tipo].toLowerCase()}`} | PagamentosTerceirosJanelas.tsx:199 | disabled={subindo} |  |
| botão ou clique | Botao: Cancelar o pedido [onClick={aoCancelar}] | PagamentosTerceirosJanelas.tsx:215 | situacao === 'solicitado' |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | PagamentosTerceirosJanelas.tsx:216 | sempre |  |
| botão ou clique | Botao: [onClick={() => aoMover(d)}] | PagamentosTerceirosJanelas.tsx:218 | sempre |  |

## src/FinanceiroKanban.tsx (74)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe o motivo do atraso.' | FinanceiroKanban.tsx:123 | se !motivo.trim() |  |
| mensagem | 'Informe a nova data de conclusão.' | FinanceiroKanban.tsx:124 | se !novaData |  |
| mensagem | 'A nova data não pode ser no passado.' | FinanceiroKanban.tsx:125 | se novaData < hojeISO() |  |
| mensagem | 'Não foi possível salvar: ' + error.message | FinanceiroKanban.tsx:135 | se error |  |
| campo | textarea "Motivo do atraso *" | FinanceiroKanban.tsx:147 | sempre |  |
| campo | input {`kb-nova-${tarefa.id}`} | FinanceiroKanban.tsx:151 | sempre |  |
| botão ou clique | Botao: Salvando... Registrar e replanejar [onClick={salvar}] | FinanceiroKanban.tsx:153 | disabled={salvando} |  |
| janela | "modal-overlay" | FinanceiroKanban.tsx:166 | sempre |  |
| botão ou clique | div: [onClick={onClose}] | FinanceiroKanban.tsx:192 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | FinanceiroKanban.tsx:201 | sempre |  |
| mensagem | `Não subiu "${f.name}": ${explicarErroDeEnvio(erroEnvio, f)}` | FinanceiroKanban.tsx:265 | se erroEnvio \|\| !valor |  |
| mensagem | `"${f.name}" subiu, mas não foi registrado na tarefa: ${erroLinha.message}` | FinanceiroKanban.tsx:271 | se erroLinha |  |
| pergunta | `Apagar o anexo "${a.nome}"?` | FinanceiroKanban.tsx:281 | sempre |  |
| mensagem | 'Não foi possível apagar o anexo: ' + error.message | FinanceiroKanban.tsx:283 | se error |  |
| aviso ou selo | Não foi possível ler os anexos desta tarefa ( ). | FinanceiroKanban.tsx:300 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FinanceiroKanban.tsx:300 | erroLeitura |  |
| link | (sem texto) | FinanceiroKanban.tsx:307 | sempre |  |
| botão ou clique | Botao: "Apagar" [onClick={() => apagar(a)}] | FinanceiroKanban.tsx:312 | a.criado_por === currentUser?.email |  |
| campo | input "Anexar arquivos" | FinanceiroKanban.tsx:317 | disabled={subindo} |  |
| mensagem | 'Não foi possível anotar: ' + error.message | FinanceiroKanban.tsx:346 | se error |  |
| mensagem | 'Informe o título da tarefa.' | FinanceiroKanban.tsx:351 | se !titulo.trim() |  |
| mensagem | 'Tarefa que se repete precisa de vencimento: é dele que sai a data da próxima.' | FinanceiroKanban.tsx:353 | se recorrencia && !vencimento |  |
| mensagem | 'A tarefa foi salva, mas não foi possível avisar: ' + falhas.join('; ') | FinanceiroKanban.tsx:369 | se falhas.length |  |
| mensagem | 'Não foi possível salvar: ' + error.message | FinanceiroKanban.tsx:375 | se editando E se error |  |
| mensagem | 'Não foi possível criar: ' + error.message | FinanceiroKanban.tsx:385 | se error |  |
| janela | "modal-overlay" | FinanceiroKanban.tsx:392 | sempre |  |
| botão ou clique | Botao: "Copiar o link desta tarefa" [onClick={() => copiarLinkDoRegistroComAviso('financeiro', 'tarefa',…] | FinanceiroKanban.tsx:396 | editando |  |
| link e endereço | copiarLinkDoRegistroComAviso('financeiro', 'tarefa', tarefa.id, 'da tarefa') | FinanceiroKanban.tsx:396 | editando |  |
| campo | input "kb-titulo" | FinanceiroKanban.tsx:401 | sempre |  |
| campo | MencaoTextarea "@Nome para mencionar alguém" | FinanceiroKanban.tsx:406 | sempre |  |
| campo | ParticipantesPicker {participantes} | FinanceiroKanban.tsx:408 | sempre |  |
| campo | ColaboradorSelect {responsavel} | FinanceiroKanban.tsx:412 | sempre |  |
| campo | input "kb-venc" | FinanceiroKanban.tsx:416 | sempre |  |
| campo | select "kb-tipo" | FinanceiroKanban.tsx:421 | sempre |  |
| campo | select "kb-rep" | FinanceiroKanban.tsx:429 | sempre |  |
| campo | input | FinanceiroKanban.tsx:445 | recorrencia E editando |  |
| campo | input "anotar alguma coisa nesta tarefa" | FinanceiroKanban.tsx:471 | editando |  |
| botão ou clique | Botao: Anotar [onClick={anotar}] | FinanceiroKanban.tsx:474 | editando E disabled={!novaObs.trim()} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FinanceiroKanban.tsx:482 | sempre |  |
| botão ou clique | Botao: Salvando... Salvar Criar tarefa [onClick={salvar}] | FinanceiroKanban.tsx:483 | disabled={salvando} |  |
| mensagem | /duplicat\|unique/i.test(error.message) ? `Já existe um tipo "${nome}".` : error.message | FinanceiroKanban.tsx:505 | se error |  |
| pergunta | `Tirar "${t.nome}" da lista? As tarefas que já usam continuam como estão.` | FinanceiroKanban.tsx:510 | sempre |  |
| mensagem | 'Não foi possível tirar o tipo: ' + error.message | FinanceiroKanban.tsx:512 | se error |  |
| janela | "modal-overlay" | FinanceiroKanban.tsx:517 | sempre |  |
| campo | input "ex.: Guia de imposto" | FinanceiroKanban.tsx:527 | sempre |  |
| botão ou clique | Botao: Adicionar [onClick={criar}] | FinanceiroKanban.tsx:530 | disabled={salvando \|\| !novo.trim()} |  |
| botão ou clique | Botao: tirar [onClick={() => desligar(t)}] | FinanceiroKanban.tsx:537 | NÃO (tipos.length === 0) |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FinanceiroKanban.tsx:542 | sempre |  |
| botão ou clique | div: · — [onClick={() => onEditar(t)}] | FinanceiroKanban.tsx:578 | sempre |  |
| botão ou clique | div: · sem responsável [onClick={() => onEditar(t)}] | FinanceiroKanban.tsx:596 | semData.length > 0 |  |
| botão ou clique | div: `venceu ${fmtDt(tarefa.data_vencimento)}` [onClick={() => onEditar(tarefa)}] | FinanceiroKanban.tsx:615 | sempre |  |
| aviso ou selo | <Selo familia="marca" ponto={false}> | FinanceiroKanban.tsx:620 | tipo |  |
| aviso ou selo | {`Ao concluir, a próxima já nasce (${rotuloRecorrencia(tarefa.recorrencia).toLowerCase()})`} | FinanceiroKanban.tsx:623 | tarefa.recorrencia |  |
| aviso ou selo | <Tag> | FinanceiroKanban.tsx:628 | tarefa.responsavel_nome |  |
| botão ou clique | div: [onClick={e => e.stopPropagation()}] | FinanceiroKanban.tsx:641 | sempre |  |
| botão ou clique | Botao: [onClick={() => onMover(tarefa, ETAPAS[idx - 1])}] | FinanceiroKanban.tsx:643 | idx > 0 |  |
| botão ou clique | Botao: [onClick={() => onMover(tarefa, ETAPAS[idx + 1])}] | FinanceiroKanban.tsx:648 | idx < ETAPAS.length - 1 |  |
| botão ou clique | Botao: "Excluir" [onClick={() => onExcluir(tarefa)}] | FinanceiroKanban.tsx:653 | podeExcluir |  |
| mensagem | 'Não foi possível mover a tarefa: ' + erroMover.message | FinanceiroKanban.tsx:741 | se erroMover |  |
| mensagem | 'A tarefa foi concluída, mas a próxima ocorrência não pôde ser criada: ' + error.message | FinanceiroKanban.tsx:759 | se novaEtapa === 'Concluído' && tarefa.recorrencia && tarefa.recorrencia_ativa !== false E se error |  |
| mensagem | `Tarefa concluída. A próxima "${tarefa.titulo}" já está no quadro, para ${fmtDt(venc)}.` | FinanceiroKanban.tsx:760 | se novaEtapa === 'Concluído' && tarefa.recorrencia && tarefa.recorrencia_ativa !== false |  |
| pergunta | `Excluir a tarefa "${tarefa.titulo}"?` | FinanceiroKanban.tsx:765 | sempre |  |
| mensagem | 'Não foi possível excluir a tarefa: ' + error.message | FinanceiroKanban.tsx:767 | se error |  |
| link e endereço | useRegistroNoEndereco({ tela: 'financeiro', tipo: 'tarefa', rotulo: 'a tarefa', aberto: modalTarefa?.id ? Str… | FinanceiroKanban.tsx:774 | sempre |  |
| campo | select "Filtrar por responsável" | FinanceiroKanban.tsx:799 | veTudo && responsaveis.length > 1 |  |
| botão ou clique | Botao: quadro Agenda Quadro [onClick={() => setVista(v => v === 'quadro' ? 'agenda' : 'quadro')}] | FinanceiroKanban.tsx:805 | sempre |  |
| botão ou clique | Botao: Tipos [onClick={() => setModalTipos(true)}] | FinanceiroKanban.tsx:809 | sempre |  |
| botão ou clique | Botao: Avisos ` (${totalAvisos})` [onClick={() => setPainelAvisos(true)}] | FinanceiroKanban.tsx:810 | sempre |  |
| botão ou clique | Botao: + Nova tarefa [onClick={() => setModalTarefa({})}] | FinanceiroKanban.tsx:813 | sempre |  |
| aviso ou selo | `Não foi possível carregar as tarefas (${erroLeitura}). O quadro pode estar incompleto.` `Não foi possível co… | FinanceiroKanban.tsx:819 | (erroLeitura \|\| erroPermissao) |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FinanceiroKanban.tsx:819 | (erroLeitura \|\| erroPermissao) |  |
| janela ou peça | ModalTiposTarefa: [onClose={() => setModalTipos(false)}] | FinanceiroKanban.tsx:852 | modalTipos |  |
| janela ou peça | ModalTarefa: [onClose={() => setModalTarefa(null)}] | FinanceiroKanban.tsx:855 | modalTarefa |  |
| janela ou peça | PainelAvisos: [onClose={() => setPainelAvisos(false)}] | FinanceiroKanban.tsx:860 | painelAvisos |  |

## src/PendenciasFinanceiroTela.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Atualizar [onClick={carregar}] | PendenciasFinanceiroTela.tsx:40 | disabled={carregando} |  |
| aviso ou selo | Não foi possível ler as viagens ( ); a lista de pendências não vale agora. | PendenciasFinanceiroTela.tsx:44 | erro |  |
| aviso ou selo | urgente(s). A equipe sai em 2 dias ou menos sem a verba liberada, ou há viagem finalizada há 7 dias ou mais s… | PendenciasFinanceiroTela.tsx:45 | !erro && urgentes > 0 |  |
| coluna | Viagem | PendenciasFinanceiroTela.tsx:56 | sempre |  |
| coluna | O que fazer | PendenciasFinanceiroTela.tsx:56 | sempre |  |
| coluna | Prazo | PendenciasFinanceiroTela.tsx:56 | sempre |  |
| coluna | (sem texto) | PendenciasFinanceiroTela.tsx:56 | sempre |  |
| botão ou clique | tr: Abrir [onClick={() => setAberta(p.viagem)}] | PendenciasFinanceiroTela.tsx:58 | sempre |  |
| aviso ou selo | <Selo familia={p.urgente ? 'erro' : tipo === 'comprovante' ? 'atencao' : 'neutro'} ponto={false}> | PendenciasFinanceiroTela.tsx:67 | sempre |  |
| botão ou clique | Botao: Abrir [onClick={(e) => { e.stopPropagation(); setAberta(p.viagem); }}] | PendenciasFinanceiroTela.tsx:68 | sempre |  |

