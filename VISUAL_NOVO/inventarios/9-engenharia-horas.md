# Inventário: etapa 9, fatia 2 (Horas/Tarefas e horas extras)

**Só desta tela:** `HorasTarefasTab.tsx`, `HorasExtras.tsx`, `PontoDoPedido.tsx`, `TarefaAnexos.tsx`, `horastarefas.css` (novo); `EngenhariaTab.tsx` só deixou de tratar a aba como antiga.
**Compartilhados que ela edita:** nenhum.
**Telas em que aparece:** só Engenharia › Horas/Tarefas. As contas e gravações de `HorasExtras.tsx` também são usadas pelo Quadro da Engenharia e não mudaram.

Feito sobre `origin/main` 7c704a90.

O que mudou de lugar: a tela abre em **Lista**, por situação, com a tarefa ao lado (tempo, prazo, observações e pausas à vista); a **Tabela** é a de antes (`?ver=tabela`). As duas tiram botões, menu e regras do mesmo lugar (`useTarefa`). Editar a descrição virou uma janelinha (Enter salva, como antes; Esc e clique fora são os das outras janelas). "Ver pausas" fica só no menu da Tabela. As horas extras abrem em Lista, com a Tabela no botão, e o quadro "Aguardando sua aprovação" continua em cima. As duas partes de relatório têm os mesmos quadros, agora recolhíveis. A janela de anexos segue sem fechar enquanto um arquivo sobe. O relatório impresso não mudou.

Diferença apontada pelas travas: `podeDecidir(` aparece 4 vezes e não 3, porque o detalhe da Lista pergunta também se há algum botão a mostrar. A regra é a mesma função, sem mudança.

## src/HorasTarefasTab.tsx (161)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Buscar por número da OP..." | HorasTarefasTab.tsx:100 | sempre | HorasTarefasTab.tsx:121 |
| botão ou clique | div: — — [onClick={() => { onSelecionar(o); setBusca(o.opl); setResultados([]…] | HorasTarefasTab.tsx:105 | resultados.length > 0 && !(selecionada && resultados.length === 1) | HorasTarefasTab.tsx:126 |
| mensagem | 'Não foi possível salvar a OP: ' + error.message | HorasTarefasTab.tsx:127 | se error | HorasTarefasTab.tsx:147 |
| botão ou clique | div: 🔗 OP da tarefa — Salvando... Vincular Tirar vínculo Fechar [onClick={e => { if (e.target === e.currentT… | HorasTarefasTab.tsx:131 | sempre | HorasTarefasTab.tsx:151 |
| botão ou clique | Botao: Salvando... Vincular [onClick={() => salvar(op)}] | HorasTarefasTab.tsx:136 | disabled={salvando \|\| !op} | HorasTarefasTab.tsx:153 |
| botão ou clique | Botao: Tirar vínculo [onClick={() => salvar(null)}] | HorasTarefasTab.tsx:140 | tarefa.opl_id E disabled={salvando} | HorasTarefasTab.tsx:154 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | HorasTarefasTab.tsx:144 | sempre | HorasTarefasTab.tsx:153 |
| mensagem | 'Informe o título da tarefa.' | HorasTarefasTab.tsx:161 | se !titulo.trim() | HorasTarefasTab.tsx:172 |
| mensagem | erroPrazo | HorasTarefasTab.tsx:163 | se erroPrazo | HorasTarefasTab.tsx:174 |
| mensagem | 'Não foi possível criar a tarefa: ' + error.message | HorasTarefasTab.tsx:177 | se error | HorasTarefasTab.tsx:188 |
| mensagem | 'A tarefa foi criada, mas não foi possível avisar: ' + falhas.join('; ') | HorasTarefasTab.tsx:183 | se falhas.length | HorasTarefasTab.tsx:194 |
| botão ou clique | div: + Nova Tarefa Título da Tarefa * Responsável Prazo (opcional) Vincular a uma OP/OS (opcional) Criando...… | HorasTarefasTab.tsx:188 | sempre | HorasTarefasTab.tsx:199 |
| campo | MencaoTextarea "Ex: Revisão de desenho técnico — @Nome para mencionar alguém" | HorasTarefasTab.tsx:193 | sempre | HorasTarefasTab.tsx:207 |
| campo | ColaboradorSelect "Selecione o responsável" | HorasTarefasTab.tsx:197 | sempre | HorasTarefasTab.tsx:211 |
| campo | input "acn-ht-prazo-nova" | HorasTarefasTab.tsx:201 | sempre | HorasTarefasTab.tsx:215 |
| campo | ParticipantesPicker {participantes} | HorasTarefasTab.tsx:206 | sempre | HorasTarefasTab.tsx:221 |
| botão ou clique | Botao: Criando... ✅ Criar Tarefa [onClick={criar}] | HorasTarefasTab.tsx:209 | disabled={salvando} | HorasTarefasTab.tsx:201 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | HorasTarefasTab.tsx:212 | sempre | HorasTarefasTab.tsx:202 |
| mensagem | erro | HorasTarefasTab.tsx:226 | se erro | HorasTarefasTab.tsx:234 |
| mensagem | 'Não foi possível gravar o prazo: ' + falha + '.' | HorasTarefasTab.tsx:230 | se falha | HorasTarefasTab.tsx:238 |
| botão ou clique | div: 📅 Prazo da tarefa — Prazo Salvando... Salvar prazo Tirar o prazo Cancelar [onClick={e => { if (e.target… | HorasTarefasTab.tsx:234 | sempre | HorasTarefasTab.tsx:242 |
| campo | input "acn-ht-prazo-edit" | HorasTarefasTab.tsx:238 | sempre | HorasTarefasTab.tsx:250 |
| botão ou clique | Botao: Salvando... Salvar prazo [onClick={() => salvar(prazo)}] | HorasTarefasTab.tsx:240 | disabled={salvando \|\| !prazo} | HorasTarefasTab.tsx:244 |
| botão ou clique | Botao: Tirar o prazo [onClick={() => salvar('')}] | HorasTarefasTab.tsx:241 | tarefa.prazo E disabled={salvando} | HorasTarefasTab.tsx:245 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | HorasTarefasTab.tsx:242 | sempre | HorasTarefasTab.tsx:244 |
| mensagem | 'Informe o motivo da pausa.' | HorasTarefasTab.tsx:255 | se !motivo.trim() | HorasTarefasTab.tsx:262 |
| mensagem | 'Não foi possível pausar a tarefa: ' + (error?.message \|\| 'o banco não atualizou a tarefa') + '.' | HorasTarefasTab.tsx:262 | se error \|\| !(data \|\| []).length | HorasTarefasTab.tsx:269 |
| botão ou clique | div: ⏸ Pausar Tarefa — Motivo da Pausa * Salvando... ⏸ Confirmar Pausa Cancelar [onClick={e => { if (e.target… | HorasTarefasTab.tsx:267 | sempre | HorasTarefasTab.tsx:274 |
| campo | textarea "Ex: Aguardando material, reunião, fim do expediente..." | HorasTarefasTab.tsx:271 | sempre | HorasTarefasTab.tsx:282 |
| botão ou clique | Botao: Salvando... ⏸ Confirmar Pausa [onClick={confirmar}] | HorasTarefasTab.tsx:275 | disabled={salvando} | HorasTarefasTab.tsx:276 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | HorasTarefasTab.tsx:278 | sempre | HorasTarefasTab.tsx:276 |
| mensagem | 'Não foi possível salvar a observação: ' + error.message | HorasTarefasTab.tsx:298 | se error | HorasTarefasTab.tsx:302 |
| botão ou clique | div: 📝 Observações — Salvando... Salvar alterações Salvar observação Fechar [onClick={e => { if (e.target ==… | HorasTarefasTab.tsx:302 | sempre | HorasTarefasTab.tsx:306 |
| campo | textarea "Anote informações desta tarefa: medidas, pendências, contatos, decisões..." | HorasTarefasTab.tsx:305 | sempre | HorasTarefasTab.tsx:316 |
| botão ou clique | Botao: Salvando... Salvar alterações Salvar observação [onClick={salvar}] | HorasTarefasTab.tsx:310 | disabled={salvando \|\| texto === (tarefa.observacoes \|\| '')} | HorasTarefasTab.tsx:308 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | HorasTarefasTab.tsx:313 | sempre | HorasTarefasTab.tsx:308 |
| mensagem | 'A descrição da tarefa não pode ficar em branco.' | HorasTarefasTab.tsx:339 | se !novo | HorasTarefasTab.tsx:364 |
| mensagem | 'Não foi possível salvar a descrição: ' + error.message | HorasTarefasTab.tsx:343 | se novo !== tarefa.titulo E se error | HorasTarefasTab.tsx:368 |
| mensagem | 'Não foi possível iniciar a tarefa: ' + erro + '.' | HorasTarefasTab.tsx:365 | se erro | HorasTarefasTab.tsx:390 |
| mensagem | 'Não foi possível retomar a tarefa: ' + erro + '.' | HorasTarefasTab.tsx:375 | se erro | HorasTarefasTab.tsx:400 |
| pergunta | 'Concluir esta tarefa?' | HorasTarefasTab.tsx:381 | sempre | HorasTarefasTab.tsx:406 |
| mensagem | 'Não foi possível concluir a tarefa: ' + (error?.message \|\| 'o banco não atualizou a tarefa') + '.' | HorasTarefasTab.tsx:388 | se error \|\| !(data \|\| []).length | HorasTarefasTab.tsx:413 |
| campo | input "Descrição da tarefa" | HorasTarefasTab.tsx:398 | editTitulo != null | HorasTarefasTab.tsx:337 |
| botão ou clique | Botao: Salvar [onClick={salvarTitulo}] | HorasTarefasTab.tsx:401 | editTitulo != null | HorasTarefasTab.tsx:335 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditTitulo(null)}] | HorasTarefasTab.tsx:402 | editTitulo != null | HorasTarefasTab.tsx:335 |
| botão ou clique | Botao: 📝 [onClick={() => setModalObs(true)}] | HorasTarefasTab.tsx:408 | NÃO (editTitulo != null) E temObs | HorasTarefasTab.tsx:518 |
| botão ou clique | Botao: ▶ Iniciar [onClick={iniciar}] | HorasTarefasTab.tsx:447 | tarefa.status === 'nao_iniciada' | HorasTarefasTab.tsx:433 |
| botão ou clique | Botao: ⏸ Pausar [onClick={() => setModalPausar(true)}] | HorasTarefasTab.tsx:450 | tarefa.status === 'em_andamento' | HorasTarefasTab.tsx:435 |
| botão ou clique | Botao: ▶ Retomar [onClick={retomar}] | HorasTarefasTab.tsx:453 | tarefa.status === 'pausada' | HorasTarefasTab.tsx:434 |
| botão ou clique | Botao: ✅ Concluir [onClick={concluir}] | HorasTarefasTab.tsx:456 | (tarefa.status === 'em_andamento' \|\| tarefa.status === 'pausada') | HorasTarefasTab.tsx:436 |
| menu | "Mais ações da tarefa" | HorasTarefasTab.tsx:459 | sempre | HorasTarefasTab.tsx:529 |
| item de menu | '🔎 Abrir em janela (com link)' | HorasTarefasTab.tsx:460 | oculto=!onAbrir | HorasTarefasTab.tsx:419 |
| item de menu | temObs ? '📝 Ver observações' : '📝 Adicionar observação' | HorasTarefasTab.tsx:461 | sempre | HorasTarefasTab.tsx:420 |
| item de menu | `📋 ${verLog ? 'Ocultar' : 'Ver'} pausas (${(tarefa.pausas \|\| []).length})` | HorasTarefasTab.tsx:462 | oculto=!(tarefa.pausas \|\| []).length | HorasTarefasTab.tsx:422 |
| item de menu | '✏️ Editar descrição' | HorasTarefasTab.tsx:463 | oculto=tarefa.status === 'concluida' | HorasTarefasTab.tsx:423 |
| item de menu | tarefa.prazo ? '📅 Mudar o prazo' : '📅 Definir prazo' | HorasTarefasTab.tsx:464 | oculto=tarefa.status === 'concluida' | HorasTarefasTab.tsx:424 |
| item de menu | tarefa.numero_opl ? '🔗 Trocar OP vinculada' : '🔗 Vincular a uma OP' | HorasTarefasTab.tsx:465 | sempre | HorasTarefasTab.tsx:425 |
| item de menu | qtdAnexos ? `📎 Anexos (${qtdAnexos})` : '📎 Anexar arquivo' | HorasTarefasTab.tsx:468 | sempre | HorasTarefasTab.tsx:428 |
| item de menu | participantesDe(tarefa).length ? `👥 Participantes (${participantesDe(tarefa).length})` : '👥 Participantes' | HorasTarefasTab.tsx:469 | sempre | HorasTarefasTab.tsx:429 |
| janela ou peça | ModalPrazo: [onClose={() => setModalPrazo(false)}] | HorasTarefasTab.tsx:487 | modalPrazo | HorasTarefasTab.tsx:454 |
| janela ou peça | ModalVincularOpl: [onClose={() => setModalOpl(false)}] | HorasTarefasTab.tsx:492 | modalOpl | HorasTarefasTab.tsx:459 |
| janela ou peça | ModalObs: [onClose={() => setModalObs(false)}] | HorasTarefasTab.tsx:497 | modalObs | HorasTarefasTab.tsx:464 |
| janela ou peça | ModalAnexosTarefa: [onClose={() => setModalAnexos(false)}] | HorasTarefasTab.tsx:502 | modalAnexos | HorasTarefasTab.tsx:469 |
| janela ou peça | ModalEditarParticipantes: [onClose={() => setModalParticipantes(false)}] | HorasTarefasTab.tsx:507 | modalParticipantes | HorasTarefasTab.tsx:474 |
| janela ou peça | ModalPausar: [onClose={() => setModalPausar(false)}] | HorasTarefasTab.tsx:520 | modalPausar | HorasTarefasTab.tsx:487 |
| mensagem | 'Período inválido: a data inicial precisa ser igual ou anterior à final.' | HorasTarefasTab.tsx:606 | se !de \|\| !ate \|\| de > ate | HorasTarefasTab.tsx:643 |
| mensagem | 'Não foi possível carregar as tarefas: ' + error.message | HorasTarefasTab.tsx:609 | se error | HorasTarefasTab.tsx:643 |
| mensagem | 'O navegador bloqueou a janela de impressão. Libere pop-ups para este site e tente de novo.' | HorasTarefasTab.tsx:702 | se !w | HorasTarefasTab.tsx:737 |
| impressão ou planilha | w.print | HorasTarefasTab.tsx:718 | sempre | HorasTarefasTab.tsx:752 |
| campo | input {de} | HorasTarefasTab.tsx:734 | sempre | HorasTarefasTab.tsx:761 |
| campo | input {ate} | HorasTarefasTab.tsx:735 | sempre | HorasTarefasTab.tsx:762 |
| campo | select {pessoa} | HorasTarefasTab.tsx:737 | sempre | HorasTarefasTab.tsx:764 |
| botão ou clique | Botao: Carregando… Atualizar [onClick={buscar}] | HorasTarefasTab.tsx:742 | disabled={carregando} | HorasTarefasTab.tsx:769 |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | HorasTarefasTab.tsx:743 | disabled={carregando \|\| !itens.length} | HorasTarefasTab.tsx:770 |
| aviso ou selo | Não foi possível ler . O relatório está incompleto: as horas podem sair diferentes do real. | HorasTarefasTab.tsx:750 | incompleto | HorasTarefasTab.tsx:774 |
| coluna | Pessoa | HorasTarefasTab.tsx:764 | NÃO (porPessoa.length === 0) | HorasTarefasTab.tsx:763 |
| coluna | Tarefas | HorasTarefasTab.tsx:764 | NÃO (porPessoa.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Concluídas | HorasTarefasTab.tsx:764 | NÃO (porPessoa.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Em aberto | HorasTarefasTab.tsx:764 | NÃO (porPessoa.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Não iniciadas | HorasTarefasTab.tsx:764 | NÃO (porPessoa.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Horas | HorasTarefasTab.tsx:764 | NÃO (porPessoa.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Hora extra | HorasTarefasTab.tsx:764 | NÃO (porPessoa.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Média/tarefa | HorasTarefasTab.tsx:764 | NÃO (porPessoa.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Em pausa | HorasTarefasTab.tsx:764 | NÃO (porPessoa.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Dia | HorasTarefasTab.tsx:790 | porDia.length > 0 | HorasTarefasTab.tsx:812 |
| coluna | (sem texto) | HorasTarefasTab.tsx:790 | porDia.length > 0 | HorasTarefasTab.tsx:787 |
| coluna | Hora extra | HorasTarefasTab.tsx:790 | porDia.length > 0 | HorasTarefasTab.tsx:787 |
| coluna | Total | HorasTarefasTab.tsx:790 | porDia.length > 0 | HorasTarefasTab.tsx:812 |
| coluna | OP | HorasTarefasTab.tsx:814 | NÃO (porOp.length === 0) | HorasTarefasTab.tsx:832 |
| coluna | Cliente | HorasTarefasTab.tsx:814 | NÃO (porOp.length === 0) | HorasTarefasTab.tsx:832 |
| coluna | Tarefas | HorasTarefasTab.tsx:814 | NÃO (porOp.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Horas | HorasTarefasTab.tsx:814 | NÃO (porOp.length === 0) | HorasTarefasTab.tsx:787 |
| coluna | Pessoas | HorasTarefasTab.tsx:814 | NÃO (porOp.length === 0) | HorasTarefasTab.tsx:832 |
| coluna | Cliente | HorasTarefasTab.tsx:836 | porCliente.length > 0 | HorasTarefasTab.tsx:832 |
| coluna | OPs | HorasTarefasTab.tsx:836 | porCliente.length > 0 | HorasTarefasTab.tsx:853 |
| coluna | Tarefas | HorasTarefasTab.tsx:836 | porCliente.length > 0 | HorasTarefasTab.tsx:832 |
| coluna | Horas | HorasTarefasTab.tsx:836 | porCliente.length > 0 | HorasTarefasTab.tsx:832 |
| coluna | Motivo | HorasTarefasTab.tsx:857 | motivos.length > 0 | HorasTarefasTab.tsx:873 |
| coluna | Vezes | HorasTarefasTab.tsx:857 | motivos.length > 0 | HorasTarefasTab.tsx:873 |
| coluna | Horas em pausa | HorasTarefasTab.tsx:857 | motivos.length > 0 | HorasTarefasTab.tsx:873 |
| coluna | Pessoa | HorasTarefasTab.tsx:869 | pedidosVisiveis.length > 0 | HorasTarefasTab.tsx:884 |
| coluna | Quando | HorasTarefasTab.tsx:869 | pedidosVisiveis.length > 0 | HorasTarefasTab.tsx:884 |
| coluna | Motivo | HorasTarefasTab.tsx:869 | pedidosVisiveis.length > 0 | HorasTarefasTab.tsx:873 |
| coluna | Situação | HorasTarefasTab.tsx:869 | pedidosVisiveis.length > 0 | HorasTarefasTab.tsx:884 |
| coluna | Decidido por | HorasTarefasTab.tsx:869 | pedidosVisiveis.length > 0 | HorasTarefasTab.tsx:884 |
| coluna | Tarefa | HorasTarefasTab.tsx:894 | NÃO (itens.length === 0) | HorasTarefasTab.tsx:908 |
| coluna | Pessoa | HorasTarefasTab.tsx:894 | NÃO (itens.length === 0) | HorasTarefasTab.tsx:884 |
| coluna | OP | HorasTarefasTab.tsx:894 | NÃO (itens.length === 0) | HorasTarefasTab.tsx:908 |
| coluna | Status | HorasTarefasTab.tsx:894 | NÃO (itens.length === 0) | HorasTarefasTab.tsx:908 |
| coluna | Início | HorasTarefasTab.tsx:894 | NÃO (itens.length === 0) | HorasTarefasTab.tsx:908 |
| coluna | Conclusão | HorasTarefasTab.tsx:894 | NÃO (itens.length === 0) | HorasTarefasTab.tsx:908 |
| coluna | No período | HorasTarefasTab.tsx:894 | NÃO (itens.length === 0) | HorasTarefasTab.tsx:908 |
| coluna | Total | HorasTarefasTab.tsx:894 | NÃO (itens.length === 0) | HorasTarefasTab.tsx:908 |
| mensagem | 'Período inválido: a data inicial precisa ser igual ou anterior à final.' | HorasTarefasTab.tsx:932 | se !de \|\| !ate \|\| de > ate | HorasTarefasTab.tsx:949 |
| mensagem | 'Não foi possível carregar as tarefas: ' + error.message | HorasTarefasTab.tsx:935 | se error | HorasTarefasTab.tsx:949 |
| campo | input {de} | HorasTarefasTab.tsx:970 | sempre | HorasTarefasTab.tsx:980 |
| campo | input {ate} | HorasTarefasTab.tsx:974 | sempre | HorasTarefasTab.tsx:981 |
| campo | select {pessoa} | HorasTarefasTab.tsx:979 | gestor | HorasTarefasTab.tsx:984 |
| botão ou clique | Botao: Filtrar [onClick={buscar}] | HorasTarefasTab.tsx:986 | sempre | HorasTarefasTab.tsx:990 |
| aviso ou selo | Não foi possível ler . O relatório está incompleto: as horas podem sair diferentes do real. | HorasTarefasTab.tsx:995 | incompleto | HorasTarefasTab.tsx:994 |
| coluna | Responsável | HorasTarefasTab.tsx:1022 | NÃO (porResponsavel.length === 0) | HorasTarefasTab.tsx:1008 |
| coluna | Tarefas | HorasTarefasTab.tsx:1022 | NÃO (porResponsavel.length === 0) | HorasTarefasTab.tsx:1008 |
| coluna | Concluídas | HorasTarefasTab.tsx:1022 | NÃO (porResponsavel.length === 0) | HorasTarefasTab.tsx:1008 |
| coluna | Horas | HorasTarefasTab.tsx:1022 | NÃO (porResponsavel.length === 0) | HorasTarefasTab.tsx:1008 |
| coluna | Hora extra | HorasTarefasTab.tsx:1022 | NÃO (porResponsavel.length === 0) | HorasTarefasTab.tsx:1008 |
| coluna | Motivo | HorasTarefasTab.tsx:1040 | Object.keys(motivosPausa).length > 0 | HorasTarefasTab.tsx:1025 |
| coluna | Ocorrências | HorasTarefasTab.tsx:1040 | Object.keys(motivosPausa).length > 0 | HorasTarefasTab.tsx:1025 |
| botão ou clique | div: Responsável — Situação Tempo não foi possível calcular agora — Início Concluída em OP Participantes Anex… | HorasTarefasTab.tsx:1065 | sempre | HorasTarefasTab.tsx:1052 |
| botão ou clique | Botao: "Copiar o link desta tarefa" [onClick={() => copiarLinkDoRegistroComAviso('engenharia', 'tarefa',…] | HorasTarefasTab.tsx:1069 | sempre | HorasTarefasTab.tsx:1051 |
| link e endereço | copiarLinkDoRegistroComAviso('engenharia', 'tarefa', tarefa.id, 'da tarefa') | HorasTarefasTab.tsx:1070 | sempre | HorasTarefasTab.tsx:1052 |
| botão ou clique | Botao: Fechar [onClick={onFechar}] | HorasTarefasTab.tsx:1098 | sempre | HorasTarefasTab.tsx:1053 |
| link e endereço | useAbaNoEndereco({ tela: 'engenharia', nivel: 1, pai: 'horas', inicial: () => abaInicial, permitida: a => a !… | HorasTarefasTab.tsx:1108 | sempre | HorasTarefasTab.tsx:1073 |
| link e endereço | useRegistroNoEndereco({ tela: 'engenharia', tipo: 'tarefa', rotulo: 'a tarefa da Engenharia', aberto: abertaI… | HorasTarefasTab.tsx:1135 | sempre | HorasTarefasTab.tsx:1102 |
| atualização periódica | intervaloVisivel(() => carregar(true), 60000) | HorasTarefasTab.tsx:1171 | sempre | HorasTarefasTab.tsx:1138 |
| chega de fora | 'engenharia:abrir-horas-extras' | HorasTarefasTab.tsx:1176 | sempre | HorasTarefasTab.tsx:1144 |
| mensagem | `Fora do horário de contagem. O pedido de hora extra (${textoPeriodo(pendente.inicio, pendente.fim)}) ainda a… | HorasTarefasTab.tsx:1210 | se pendente && !gestor | HorasTarefasTab.tsx:1177 |
| mensagem | 'A hora extra foi registrada, mas não foi possível ' + (alvo.acao === 'iniciar' ? 'iniciar' : 'retomar') + ' … | HorasTarefasTab.tsx:1222 | se alvo && registro?.status === 'aprovada' && new Date(registro.inicio).getTime() <= agoraMs && agoraMs < new Date(registro.fim).getTime() E se erro | HorasTarefasTab.tsx:1189 |
| atualização periódica | setInterval(() => setTick(Date.now()), 1000) | HorasTarefasTab.tsx:1229 | sempre | HorasTarefasTab.tsx:1196 |
| botão ou clique | Botao: ⏱️ Tarefas [onClick={() => setAba('tarefas')}] | HorasTarefasTab.tsx:1245 | sempre | HorasTarefasTab.tsx:1210 |
| botão ou clique | Botao: 📊 Relatório por Período [onClick={() => setAba('relatorio')}] | HorasTarefasTab.tsx:1247 | sempre | HorasTarefasTab.tsx:1222 |
| botão ou clique | Botao: 🕒 Horas extras ` (${aguardandoMinhaAprovacao})` [onClick={() => setAba('extras')}] | HorasTarefasTab.tsx:1249 | sempre | HorasTarefasTab.tsx:1223 |
| botão ou clique | Botao: 📈 Relatório gerencial [onClick={() => setAba('gerencial')}] | HorasTarefasTab.tsx:1252 | gestor | HorasTarefasTab.tsx:1224 |
| aviso ou selo | 1 pedido de hora extra aguarda `${aguardandoMinhaAprovacao} pedidos de hora extra aguardam` sua aprovação. | HorasTarefasTab.tsx:1262 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E aguardandoMinhaAprovacao > 0 | HorasTarefasTab.tsx:1259 |
| botão ou clique | Botao: Ver pedidos [onClick={() => setAba('extras')}] | HorasTarefasTab.tsx:1262 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E aguardandoMinhaAprovacao > 0 | HorasTarefasTab.tsx:1259 |
| aviso ou selo | Não foi possível ler as tarefas ( ). A lista abaixo é a última que foi lida. Isso não quer dizer que não haja… | HorasTarefasTab.tsx:1269 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E erroLista | HorasTarefasTab.tsx:1253 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregar()}] | HorasTarefasTab.tsx:1269 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E erroLista | HorasTarefasTab.tsx:1253 |
| aviso ou selo | Não foi possível ler . Enquanto isso o tempo pode aparecer diferente do real e a pausa automática fica suspen… | HorasTarefasTab.tsx:1276 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E ctxErro | HorasTarefasTab.tsx:1257 |
| botão ou clique | Botao: + Nova Tarefa [onClick={() => setModalNova(true)}] | HorasTarefasTab.tsx:1282 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') | HorasTarefasTab.tsx:1219 |
| botão ou clique | Botao: todas Todas [onClick={() => setFiltro(f)}] | HorasTarefasTab.tsx:1286 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') | HorasTarefasTab.tsx:1236 |
| campo | input "🔍 Buscar por título, OP ou responsável..." | HorasTarefasTab.tsx:1292 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') | HorasTarefasTab.tsx:1229 |
| campo | select "Operador" | HorasTarefasTab.tsx:1298 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E gestor | HorasTarefasTab.tsx:1231 |
| coluna | Tarefa | HorasTarefasTab.tsx:1309 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E NÃO (loading \|\| (!gestor && !meusNomes)) E NÃO (filtradas.length === 0) | HorasTarefasTab.tsx:1270 |
| coluna | Responsável | HorasTarefasTab.tsx:1309 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E NÃO (loading \|\| (!gestor && !meusNomes)) E NÃO (filtradas.length === 0) | HorasTarefasTab.tsx:1270 |
| coluna | Status | HorasTarefasTab.tsx:1309 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E NÃO (loading \|\| (!gestor && !meusNomes)) E NÃO (filtradas.length === 0) | HorasTarefasTab.tsx:1270 |
| coluna | Tempo | HorasTarefasTab.tsx:1309 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E NÃO (loading \|\| (!gestor && !meusNomes)) E NÃO (filtradas.length === 0) | HorasTarefasTab.tsx:1270 |
| coluna | Início | HorasTarefasTab.tsx:1309 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E NÃO (loading \|\| (!gestor && !meusNomes)) E NÃO (filtradas.length === 0) | HorasTarefasTab.tsx:1270 |
| coluna | Ações | HorasTarefasTab.tsx:1309 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E NÃO (loading \|\| (!gestor && !meusNomes)) E NÃO (filtradas.length === 0) | HorasTarefasTab.tsx:1270 |
| botão ou clique | LinhaTarefa: [onAbrir={(t) => setAbertaId(String(t.id))}] | HorasTarefasTab.tsx:1312 | NÃO (aba === 'extras') E NÃO (aba === 'gerencial' && gestor) E NÃO (aba === 'relatorio') E NÃO (loading \|\| (!gestor && !meusNomes)) E NÃO (filtradas.length === 0) | HorasTarefasTab.tsx:1211 |
| janela ou peça | JanelaDaTarefa: [onFechar={() => setAbertaId(null)}] | HorasTarefasTab.tsx:1323 | aberta | HorasTarefasTab.tsx:1291 |
| janela ou peça | ModalHoraExtra: [onClose={() => setHoraExtra(null)}] | HorasTarefasTab.tsx:1325 | horaExtra | HorasTarefasTab.tsx:1294 |
| janela ou peça | ModalNovaTarefa: [onClose={() => setModalNova(false)}] | HorasTarefasTab.tsx:1329 | modalNova | HorasTarefasTab.tsx:1297 |

## src/HorasExtras.tsx (53)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Escolha a pessoa que vai fazer a hora extra.' | HorasExtras.tsx:324 | se !pessoa.trim() | HorasExtras.tsx:339 |
| mensagem | 'Informe o dia e o horário da hora extra.' | HorasExtras.tsx:325 | se !dia \|\| !das \|\| !ateHora | HorasExtras.tsx:340 |
| mensagem | 'Informe o motivo da hora extra.' | HorasExtras.tsx:326 | se !motivo.trim() | HorasExtras.tsx:341 |
| mensagem | 'A hora extra pode ter no máximo 16 horas seguidas.' | HorasExtras.tsx:327 | se fim.getTime() - inicio.getTime() > 16 * 3600000 | HorasExtras.tsx:342 |
| mensagem | 'Esse horário já passou. Escolha um horário que ainda vai acontecer.' | HorasExtras.tsx:328 | se fim.getTime() <= Date.now() | HorasExtras.tsx:345 |
| mensagem | `Não foi possível ler o seu cadastro no RH: ${erroNome}. Sem ele o pedido poderia sair com um nome diferente … | HorasExtras.tsx:330 | se nomeDerivado && erroNome | HorasExtras.tsx:345 |
| mensagem | `Já existe hora extra ${existente.status === 'pendente' ? 'pedida' : 'aprovada'} para ${pessoa} nesse horário… | HorasExtras.tsx:336 | se existente | HorasExtras.tsx:351 |
| mensagem | comFalhas(r.direto ? `Hora extra registrada: ${textoPeriodo(r.registro.inicio, r.registro.fim)}.` : `Pedido e… | HorasExtras.tsx:341 | sempre | HorasExtras.tsx:357 |
| mensagem | 'Não foi possível registrar a hora extra: ' + fechada(e.message) + ' Nada foi registrado.' | HorasExtras.tsx:345 | sempre | HorasExtras.tsx:360 |
| botão ou clique | div: Registrar hora extra Solicitar hora extra Fora do horário de contagem ( ). Para iniciar iniciar retomar … | HorasExtras.tsx:354 | sempre | HorasExtras.tsx:371 |
| aviso ou selo | Fora do horário de contagem ( ). Para iniciar iniciar retomar a tarefa agora, registre a hora extra. peça a h… | HorasExtras.tsx:358 | sempre | HorasExtras.tsx:375 |
| campo | ColaboradorSelect "Selecione a pessoa" | HorasExtras.tsx:367 | escolhePessoa | HorasExtras.tsx:384 |
| aviso ou selo | Não foi possível ler o seu cadastro no RH: . Sem ele o pedido poderia sair com um nome diferente do das taref… | HorasExtras.tsx:371 | nomeDerivado && erroNome | HorasExtras.tsx:388 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativaNome(n => n + 1)}] | HorasExtras.tsx:371 | nomeDerivado && erroNome | HorasExtras.tsx:388 |
| campo | input {dia} | HorasExtras.tsx:376 | sempre | HorasExtras.tsx:294 |
| campo | input {das} | HorasExtras.tsx:377 | sempre | HorasExtras.tsx:295 |
| campo | input {ateHora} | HorasExtras.tsx:378 | sempre | HorasExtras.tsx:296 |
| campo | textarea "Ex.: terminar o projeto da OP 1630 para liberar a produção amanhã" | HorasExtras.tsx:383 | sempre | HorasExtras.tsx:396 |
| aviso ou selo | Não foi possível conferir quem aprova este pedido: . Ao enviar, o sistema tenta de novo. | HorasExtras.tsx:387 | !direto && erroAprovador | HorasExtras.tsx:400 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | HorasExtras.tsx:397 | sempre | HorasExtras.tsx:372 |
| botão ou clique | Botao: Enviando… Registrar hora extra Enviar pedido [onClick={salvar}] | HorasExtras.tsx:398 | disabled={salvando} | HorasExtras.tsx:371 |
| mensagem | 'Informe o motivo da recusa.' | HorasExtras.tsx:422 | se !aprovar && !resposta.trim() | HorasExtras.tsx:428 |
| mensagem | 'A hora extra pode ter no máximo 16 horas seguidas.' | HorasExtras.tsx:423 | se aprovar && fim.getTime() - inicio.getTime() > 16 * 3600000 | HorasExtras.tsx:429 |
| mensagem | comFalhas(aprovar ? `Hora extra aprovada: ${registro.pessoa_nome}, ${textoPeriodo(inicio, fim)}.` : 'Hora ext… | HorasExtras.tsx:429 | sempre | HorasExtras.tsx:435 |
| mensagem | 'Não foi possível responder: ' + fechada(e.message) | HorasExtras.tsx:431 | sempre | HorasExtras.tsx:437 |
| botão ou clique | div: Aprovar hora extra Recusar hora extra · Motivo: Dia Das Às Observação (opcional) Motivo da recusa * Canc… | HorasExtras.tsx:440 | sempre | HorasExtras.tsx:449 |
| campo | input {dia} | HorasExtras.tsx:452 | aprovar | HorasExtras.tsx:294 |
| campo | input {das} | HorasExtras.tsx:453 | aprovar | HorasExtras.tsx:295 |
| campo | input {ateHora} | HorasExtras.tsx:454 | aprovar | HorasExtras.tsx:296 |
| campo | textarea {resposta} | HorasExtras.tsx:459 | sempre | HorasExtras.tsx:459 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | HorasExtras.tsx:462 | sempre | HorasExtras.tsx:450 |
| botão ou clique | Botao: Salvando… Aprovar Recusar [onClick={confirmar}] | HorasExtras.tsx:463 | disabled={salvando} | HorasExtras.tsx:449 |
| mensagem | comFalhas('Pedido de hora extra cancelado.', r.falhas) | HorasExtras.tsx:533 | sempre | HorasExtras.tsx:531 |
| mensagem | 'Não foi possível cancelar: ' + fechada(e.message) | HorasExtras.tsx:536 | sempre | HorasExtras.tsx:534 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | HorasExtras.tsx:540 | sempre | HorasExtras.tsx:538 |
| botão ou clique | Botao: Registrar hora extra Solicitar hora extra [onClick={() => setNovo(true)}] | HorasExtras.tsx:547 | sempre | HorasExtras.tsx:602 |
| aviso ou selo | Não foi possível ler as horas extras: . A lista abaixo pode estar desatualizada. | HorasExtras.tsx:559 | (erros.lista \|\| erros.rh) E erros.lista | HorasExtras.tsx:565 |
| aviso ou selo | Não foi possível ler o seu cadastro no RH: . As horas extras registradas com o nome do RH podem não aparecer … | HorasExtras.tsx:564 | (erros.lista \|\| erros.rh) E erros.rh | HorasExtras.tsx:570 |
| botão ou clique | Botao: Aprovar [onClick={() => setDecisao({ registro: x, aprovar: true })}] | HorasExtras.tsx:585 | aguardando.length > 0 | HorasExtras.tsx:544 |
| botão ou clique | Botao: Recusar [onClick={() => setDecisao({ registro: x, aprovar: false })}] | HorasExtras.tsx:586 | aguardando.length > 0 | HorasExtras.tsx:545 |
| aba ou filtro | Chips {[ { id: 'todos', rotulo: 'Todas', contagem: contagem('todos') }, { id: 'pendente', rotulo: 'Aguardando… | HorasExtras.tsx:596 | sempre | HorasExtras.tsx:592 |
| coluna | Pessoa | HorasExtras.tsx:611 | NÃO (carregando) E NÃO (visiveis.length === 0) | HorasExtras.tsx:608 |
| coluna | Quando | HorasExtras.tsx:611 | NÃO (carregando) E NÃO (visiveis.length === 0) | HorasExtras.tsx:608 |
| coluna | Motivo | HorasExtras.tsx:611 | NÃO (carregando) E NÃO (visiveis.length === 0) | HorasExtras.tsx:608 |
| coluna | Situação | HorasExtras.tsx:611 | NÃO (carregando) E NÃO (visiveis.length === 0) | HorasExtras.tsx:608 |
| coluna | Resposta | HorasExtras.tsx:611 | NÃO (carregando) E NÃO (visiveis.length === 0) | HorasExtras.tsx:608 |
| coluna | Ações | HorasExtras.tsx:611 | NÃO (carregando) E NÃO (visiveis.length === 0) | HorasExtras.tsx:608 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS[x.status] \|\| 'neutro'}> | HorasExtras.tsx:619 | NÃO (carregando) E NÃO (visiveis.length === 0) | HorasExtras.tsx:473 |
| botão ou clique | Botao: Aprovar [onClick={() => setDecisao({ registro: x, aprovar: true })}] | HorasExtras.tsx:629 | NÃO (carregando) E NÃO (visiveis.length === 0) E podeDecidir(x) | HorasExtras.tsx:544 |
| botão ou clique | Botao: Recusar [onClick={() => setDecisao({ registro: x, aprovar: false })}] | HorasExtras.tsx:630 | NÃO (carregando) E NÃO (visiveis.length === 0) E podeDecidir(x) | HorasExtras.tsx:545 |
| botão ou clique | Botao: Cancelando… Cancelar pedido [onClick={() => cancelar(x)}] | HorasExtras.tsx:632 | NÃO (carregando) E NÃO (visiveis.length === 0) E x.status === 'pendente' && minha(x) && !podeDecidir(x) E disabled={cancelando === String(x.id)} | HorasExtras.tsx:547 |
| janela ou peça | ModalHoraExtra: [onClose={() => setNovo(false)}] | HorasExtras.tsx:646 | novo | HorasExtras.tsx:652 |
| janela ou peça | ModalDecidir: [onClose={() => setDecisao(null)}] | HorasExtras.tsx:647 | decisao | HorasExtras.tsx:652 |

## src/PontoDoPedido.tsx (1)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Ponto | PontoDoPedido.tsx:57 | sempre | PontoDoPedido.tsx:58 |

## src/TarefaAnexos.tsx (10)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível anexar:\n' + falhas.join('\n') | TarefaAnexos.tsx:114 | se falhas.length | TarefaAnexos.tsx:118 |
| mensagem | `Só quem anexou (${a.criado_por_nome \|\| a.criado_por \|\| '—'}) ou o gestor da Engenharia pode remover este… | TarefaAnexos.tsx:121 | se !podeApagarAnexo(a, currentUser) | TarefaAnexos.tsx:125 |
| pergunta | `Remover "${a.nome}" desta tarefa?\n\nO arquivo sai da lista e ninguém mais acessa por aqui.` | TarefaAnexos.tsx:124 | sempre | TarefaAnexos.tsx:128 |
| mensagem | 'Não foi possível remover: ' + error.message | TarefaAnexos.tsx:126 | se error | TarefaAnexos.tsx:130 |
| botão ou clique | div: Anexos — Desenho, foto de referência, documento do que foi feito. Remover é de quem anexou ou do gestor … | TarefaAnexos.tsx:136 | sempre | TarefaAnexos.tsx:142 |
| arrastar | div: `Enviando... (${subindo} restante${subindo > 1 ? 's' : ''})` Anexar arquivo Clique para escolher, ou arr… | TarefaAnexos.tsx:150 | sempre | TarefaAnexos.tsx:146 |
| campo | input | TarefaAnexos.tsx:164 | sempre | TarefaAnexos.tsx:159 |
| link | (sem texto) | TarefaAnexos.tsx:183 | NÃO (carregando) E NÃO (!anexos.length) | TarefaAnexos.tsx:180 |
| botão ou clique | Botao: Remover [onClick={() => apagar(a)}] | TarefaAnexos.tsx:192 | NÃO (carregando) E NÃO (!anexos.length) E podeApagarAnexo(a, currentUser) | TarefaAnexos.tsx:189 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | TarefaAnexos.tsx:202 | disabled={!!subindo} | TarefaAnexos.tsx:142 |

