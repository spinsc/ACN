# Inventário: etapa 5, Adaptação (e Telecom › Instalação)

**Só desta tela:** `ProducaoTab.tsx`, `ProducaoKanban.tsx`, `PausaWidget.tsx`, `InstalacaoPorParte.ts`, `ProducaoTipos.ts`.
**Compartilhados que ela edita:** `BoxesDaOp.tsx` (também na janela da OP), `AnaliseWidget.tsx` (só ganha o aviso de quantas análises há).
**Não muda:** `KanbanColuna.tsx` (Compras e CRM ainda usam).
**Fatia 1:** a aba Produção (Quadro, Lista, Tabela, Demandas e histórico) e as janelas dela. **Fatia 2:** SAC veicular, Agendamentos, Voucher e Equipes.
**Telas em que aparece:** Adaptação e Telecom › Instalação (`setor="Telecom"`: sem as abas e sem a escolha da fila).
**Linha de base dos testes (25/12/2026):** devolução da produção 21, sem CQ 14, seriais 23, liberar do PCP 14.


Feito sobre `origin/main` 124e7df1. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/ProducaoTab.tsx (338)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Iniciar [onClick={()=>onAction('iniciar',o)}] | ProducaoTab.tsx:120 | aguardando | ProducaoTab.tsx:117 |
| botão ou clique | Botao: Iniciar retrabalho [onClick={()=>onAction('iniciar_retrabalho',o)}] | ProducaoTab.tsx:121 | NÃO (aguardando) E retrabalho | ProducaoTab.tsx:634 |
| botão ou clique | Botao: Retomar [onClick={()=>onAction('retomar',o)}] | ProducaoTab.tsx:122 | NÃO (aguardando) E NÃO (retrabalho) E (emProd \|\| emRetrab) && o.pausado | ProducaoTab.tsx:26 |
| botão ou clique | Botao: Concluir [onClick={()=>onAction('checklist',o)}] | ProducaoTab.tsx:123 | NÃO (aguardando) E NÃO (retrabalho) E NÃO ((emProd \|\| emRetrab) && o.pausado) E emProd | ProducaoTab.tsx:514 |
| botão ou clique | Botao: Concluir [onClick={()=>onAction('concluir_retrabalho',o)}] | ProducaoTab.tsx:124 | NÃO (aguardando) E NÃO (retrabalho) E NÃO ((emProd \|\| emRetrab) && o.pausado) E NÃO (emProd) E emRetrab | ProducaoTab.tsx:635 |
| item de menu | 'Ver detalhes' | ProducaoTab.tsx:129 | sempre | ProducaoDetalhe.tsx:67 |
| item de menu | 'Acompanhamento' | ProducaoTab.tsx:130 | sempre | ProducaoDetalhe.tsx:68 |
| item de menu | 'Viagem desta OP' | ProducaoTab.tsx:131 | oculto=!o._viagem | ProducaoDetalhe.tsx:69 |
| item de menu | qtdAnexos ? `Anexos (${qtdAnexos})` : 'Anexos' | ProducaoTab.tsx:132 | sempre | ProducaoDetalhe.tsx:70 |
| item de menu | 'BOX do carro' | ProducaoTab.tsx:133 | oculto=!(emProd \|\| emRetrab) | ProducaoTab.tsx:117 |
| item de menu | 'Pausar' | ProducaoTab.tsx:134 | oculto=!((emProd \|\| emRetrab) && !o.pausado) | ProducaoTab.tsx:328 |
| item de menu | 'Concluir' | ProducaoTab.tsx:135 | oculto=!(emProd && o.pausado) | ProducaoTab.tsx:455 |
| item de menu | 'Concluir' | ProducaoTab.tsx:136 | oculto=!(emRetrab && o.pausado) | ProducaoTab.tsx:455 |
| item de menu | 'Editar responsável' | ProducaoTab.tsx:137 | oculto=!(emProd \|\| emRetrab) | ProducaoTab.tsx:228 |
| item de menu | 'Equipe' | ProducaoTab.tsx:138 | oculto=!(emProd \|\| emRetrab) | ProducaoTab.tsx:5 |
| item de menu | `Serralheria: ${rotuloStatus(st)}` | ProducaoTab.tsx:140 | temSerralheria(o) && onSerralheria | ProducaoDetalhe.tsx:80 |
| item de menu | 'Devolver ao PCP' | ProducaoTab.tsx:144 | oculto=!(aguardando \|\| emProd \|\| retrabalho \|\| emRetrab) | ProducaoTab.tsx:1071 |
| campo | input {`Selecionar ${o.opl}`} | ProducaoTab.tsx:152 | onToggleSelecionar | ProducaoTab.tsx:82 |
| aviso ou selo | Serralheria · | ProducaoTab.tsx:165 | temSerralheria(o) | ProducaoDetalhe.tsx:96 |
| aviso ou selo | `OP mista · sua parte: ${o._instalacaoDividida.minha} · ${o._instalacaoDividida.outra} ${o._instalacaoDividid… | ProducaoTab.tsx:166 | o._instalacaoDividida | ProducaoTab.tsx:154 |
| botão ou clique | Botao: Viagem · [onClick={() => onAction('viagem', o)}] | ProducaoTab.tsx:167 | o._viagem | ProducaoTab.tsx:35 |
| aviso ou selo | <Selo status={o.status_geral} /> | ProducaoTab.tsx:195 | sempre | ProducaoTab.tsx:285 |
| menu | menu ⋯ | ProducaoTab.tsx:207 | sempre | ProducaoDetalhe.tsx:1 |
| janela ou peça | ModalAnexos: [onClose={() => { setAnexosAberto(false); recarregarAnexos(); }}] | ProducaoTab.tsx:210 | anexosAberto | ProducaoDetalhe.tsx:87 |
| aviso ou selo | Motivo da reprovação no CQ · Auditor: — | ProducaoTab.tsx:219 | (retrabalho \|\| emRetrab) && o.obs_reprovacao_cq | ProducaoTab.tsx:140 |
| mensagem | 'Selecione uma data.' | ProducaoTab.tsx:277 | se !formAg.data | ProducaoAgenda.tsx:66 |
| mensagem | 'Erro ao agendar: ' + errAg.message | ProducaoTab.tsx:286 | se errAg | ProducaoAgenda.tsx:75 |
| mensagem | `Não foi possível agendar a OP ${opl.opl}: ${errOpl.message}` + (desfez ? '' : '\n\nO agendamento chegou a se… | ProducaoTab.tsx:297 | se errOpl | ProducaoAgenda.tsx:86 |
| mensagem | 'A manutenção foi agendada, mas o histórico de movimentação não foi gravado: ' + errLog.message | ProducaoTab.tsx:308 | se errLog | ProducaoAgenda.tsx:97 |
| mensagem | 'O agendamento foi gravado, mas não foi possível avisar: ' + falhasAviso.join('; ') | ProducaoTab.tsx:311 | se falhasAviso.length | ProducaoAgenda.tsx:100 |
| pergunta | `Cancelar agendamento de ${ag.numero_opl}?` | ProducaoTab.tsx:317 | sempre | ProducaoAgenda.tsx:106 |
| mensagem | `Não foi possível cancelar o agendamento de ${ag.numero_opl}: ${errDel.message}` | ProducaoTab.tsx:319 | se errDel | ProducaoAgenda.tsx:108 |
| mensagem | `O agendamento foi cancelado, mas não foi possível devolver a OP ${ag.numero_opl} para "Aguardando agendament… | ProducaoTab.tsx:322 | se volta.resultado === 'erro' | ProducaoAgenda.tsx:111 |
| mensagem | `O agendamento foi cancelado. A OP ${ag.numero_opl} já está em outra etapa e continua onde está.` | ProducaoTab.tsx:323 | se volta.resultado === 'mudou' | ProducaoAgenda.tsx:112 |
| aviso ou selo | Não foi possível ler os agendamentos ( ). Isso não quer dizer que não haja agendamento nem OP aguardando ; o … | ProducaoTab.tsx:376 | erroLeitura | ProducaoAgenda.tsx:166 |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ProducaoTab.tsx:376 | erroLeitura | ProducaoAgenda.tsx:165 |
| botão ou clique | Botao: AGENDAR [onClick={()=>{ setModalAgendar(o); setFormAg({ data:'', periodo:'Ma…] | ProducaoTab.tsx:398 | aguardandoNovos.length > 0 | ProducaoAgenda.tsx:29 |
| botão ou clique | Botao: "Mês anterior" [onClick={()=>{ if(mes===0){setMes(11);setAno(a=>a-1);}else setMes(m…] | ProducaoTab.tsx:411 | sempre | ProducaoAgenda.tsx:200 |
| botão ou clique | Botao: "Mês seguinte" [onClick={()=>{ if(mes===11){setMes(0);setAno(a=>a+1);}else setMes(m…] | ProducaoTab.tsx:413 | sempre | ProducaoAgenda.tsx:202 |
| botão ou clique | Botao: Calendário Lista [onClick={()=>setVistaLista(!vistaLista)}] | ProducaoTab.tsx:416 | sempre | ProducaoAgenda.tsx:205 |
| botão ou clique | Botao: Imprimir [onClick={imprimirLista}] | ProducaoTab.tsx:419 | sempre | ProducaoAgenda.tsx:208 |
| botão ou clique | div: {ag._label+' · '+ag.chassi+' · '+ag.cliente_nome+(isSac?' [SAC '+ag.status+']':'')} [onClick={()=>{ if(!… | ProducaoTab.tsx:449 | !vistaLista | ProducaoAgenda.tsx:238 |
| coluna | Data | ProducaoTab.tsx:475 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) | ProducaoAgenda.tsx:152 |
| coluna | Período | ProducaoTab.tsx:476 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) | ProducaoAgenda.tsx:152 |
| coluna | OP | ProducaoTab.tsx:477 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) | ProducaoAgenda.tsx:152 |
| coluna | Chassi | ProducaoTab.tsx:478 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) | ProducaoAgenda.tsx:152 |
| coluna | Cliente | ProducaoTab.tsx:479 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) | ProducaoAgenda.tsx:152 |
| coluna | Obs. | ProducaoTab.tsx:480 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) | ProducaoAgenda.tsx:152 |
| coluna | Ações | ProducaoTab.tsx:481 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) | ProducaoAgenda.tsx:270 |
| aviso ou selo | <Selo familia={ag.periodo==='Manhã'?'info':'atencao'} ponto={false}> | ProducaoTab.tsx:487 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) | ProducaoAgenda.tsx:29 |
| botão ou clique | Botao: Cancelar [onClick={()=>cancelarAgendamento(ag)}] | ProducaoTab.tsx:496 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) | ProducaoAgenda.tsx:285 |
| botão ou clique | div: Agendar Manutenção · — · — Data de recebimento do carro * Período Observações Cancelar ... Confirmar Age… | ProducaoTab.tsx:508 | modalAgendar | ProducaoAgenda.tsx:297 |
| campo | input {formAg.data} | ProducaoTab.tsx:522 | modalAgendar | ProducaoAgenda.tsx:66 |
| aba ou filtro | Chips {[{ id:'Manhã', rotulo:'Manhã', icone: mdiWeatherSunny }, { id:'Tarde', rotulo:'Tarde', icone: mdiWeath… | ProducaoTab.tsx:527 | modalAgendar | ProducaoAgenda.tsx:29 |
| campo | textarea "Defeitos relatados, histórico, etc." | ProducaoTab.tsx:532 | modalAgendar | ProducaoAgenda.tsx:325 |
| campo | ParticipantesPicker {formAg.participantes \|\| []} | ProducaoTab.tsx:536 | modalAgendar | ProducaoAgenda.tsx:73 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalAgendar(null)}] | ProducaoTab.tsx:539 | modalAgendar | ProducaoAgenda.tsx:297 |
| botão ou clique | Botao: ... Confirmar Agendamento [onClick={confirmarAgendamento}] | ProducaoTab.tsx:540 | modalAgendar E disabled={salvando} | ProducaoAgenda.tsx:299 |
| coluna | Código | ProducaoTab.tsx:563 | sempre | ProducaoSacVeicular.tsx:42 |
| coluna | Descrição | ProducaoTab.tsx:564 | sempre | ProducaoSacVeicular.tsx:43 |
| coluna | Qtd | ProducaoTab.tsx:565 | sempre | ProducaoSacVeicular.tsx:44 |
| coluna | Vl. Unit. | ProducaoTab.tsx:566 | sempre | ProducaoSacVeicular.tsx:45 |
| coluna | Total | ProducaoTab.tsx:567 | sempre | ProducaoSacVeicular.tsx:46 |
| coluna | (sem texto) | ProducaoTab.tsx:568 | sempre | ProducaoSacVeicular.tsx:47 |
| campo | input {item.codigo} | ProducaoTab.tsx:573 | sempre | ProducaoSacVeicular.tsx:52 |
| campo | input "Peça / serviço..." | ProducaoTab.tsx:574 | sempre | ProducaoSacVeicular.tsx:53 |
| campo | input {item.quantidade} | ProducaoTab.tsx:575 | sempre | ProducaoSacVeicular.tsx:54 |
| campo | CampoMoeda {item.valor_unitario} | ProducaoTab.tsx:576 | sempre | ProducaoSacVeicular.tsx:55 |
| botão ou clique | Botao: "Remover item" [onClick={()=>rem(idx)}] | ProducaoTab.tsx:578 | sempre | ProducaoSacVeicular.tsx:57 |
| botão ou clique | Botao: Adicionar Item [onClick={add}] | ProducaoTab.tsx:588 | sempre | ProducaoSacVeicular.tsx:67 |
| atualização periódica | intervaloVisivel(()=>load(true), 30000) | ProducaoTab.tsx:658 | sempre | ProducaoSacVeicular.tsx:139 |
| mensagem | 'Informe a data!' | ProducaoTab.tsx:684 | se !provisionarForm.data_provisao | ProducaoSacVeicular.tsx:165 |
| mensagem | `Não foi possível definir a data da OS ${os.numero_os}: ${erroProv.message}` | ProducaoTab.tsx:693 | se erroProv | ProducaoSacVeicular.tsx:174 |
| mensagem | `Não foi possível confirmar a chegada da OS ${os.numero_os}: ${erroCheg.message}` | ProducaoTab.tsx:712 | se erroCheg | ProducaoSacVeicular.tsx:193 |
| mensagem | `Não foi possível confirmar a chegada da OS ${os.numero_os}: ela mudou de etapa enquanto a janela estava aber… | ProducaoTab.tsx:713 | se !chegou?.length | ProducaoSacVeicular.tsx:193 |
| mensagem | 'Adicione pelo menos um item!' | ProducaoTab.tsx:720 | se !verificacaoItens.length | ProducaoSacVeicular.tsx:201 |
| mensagem | `Não foi possível enviar o orçamento da OS ${os.numero_os}: ${erroVer.message}` | ProducaoTab.tsx:730 | se erroVer | ProducaoSacVeicular.tsx:211 |
| mensagem | `Não foi possível registrar a revisão do orçamento da OS ${os.numero_os}: ${erroRev.message}` | ProducaoTab.tsx:781 | se !bateu E se erroRev | ProducaoSacVeicular.tsx:262 |
| mensagem | avisou ? 'Os itens não batem com o orçamento aprovado. A OS ficou pendente de revisão e o SAC foi avisado par… | ProducaoTab.tsx:784 | se !bateu | ProducaoSacVeicular.tsx:266 |
| mensagem | `Não foi possível concluir a manutenção da OS ${os.numero_os}: ${erroConc.message}` | ProducaoTab.tsx:801 | se erroConc | ProducaoSacVeicular.tsx:282 |
| mensagem | 'Informe o nome do técnico!' | ProducaoTab.tsx:813 | se iniciarManuModo === 'individual' E se !iniciarManuTecnico.trim() | ProducaoSacVeicular.tsx:294 |
| mensagem | 'Informe os dois técnicos.' | ProducaoTab.tsx:817 | se iniciarManuModo === 'dupla' E se !iniciarManuTecnico.trim() \|\| !iniciarManuTecnico2.trim() | ProducaoSacVeicular.tsx:298 |
| mensagem | 'Selecione uma equipe.' | ProducaoTab.tsx:822 | se iniciarManuModo === 'equipe' E se !iniciarManuEquipeSel | ProducaoSacVeicular.tsx:303 |
| mensagem | `Não foi possível iniciar a manutenção da OS ${os.numero_os}: ${erroIniManu.message}` | ProducaoTab.tsx:829 | se erroIniManu | ProducaoSacVeicular.tsx:310 |
| mensagem | 'A manutenção foi iniciada, mas a lista de responsáveis da OS não foi gravada (' + erroSeedManu.message + ').… | ProducaoTab.tsx:841 | se seedResponsaveis.length > 0 E se erroSeedManu | ProducaoSacVeicular.tsx:322 |
| mensagem | 'Selecione um técnico.' | ProducaoTab.tsx:870 | se !nome.trim() | ProducaoSacVeicular.tsx:351 |
| mensagem | `Não foi possível adicionar ${nome} à OS ${os.numero_os}: ${erroAdd.message}` | ProducaoTab.tsx:875 | se erroAdd | ProducaoSacVeicular.tsx:356 |
| pergunta | `Remover ${membro.tecnico_nome} (${membro.papel})?` | ProducaoTab.tsx:882 | sempre | ProducaoSacVeicular.tsx:363 |
| mensagem | `Não foi possível remover ${membro.tecnico_nome}: ${erroRem.message}` | ProducaoTab.tsx:884 | se erroRem | ProducaoSacVeicular.tsx:365 |
| mensagem | `Não foi possível salvar a observação da OS ${modalObsProd!.numero_os}: ${erroObs.message}` | ProducaoTab.tsx:894 | se erroObs | ProducaoSacVeicular.tsx:375 |
| mensagem | `Não foi possível salvar os itens da OS ${os.numero_os}: ${erroItens.message}` | ProducaoTab.tsx:906 | se erroItens | ProducaoSacVeicular.tsx:387 |
| aviso ou selo | OS(s) — veículo não chegou há mais de 2 dias após data agendada! Use o botão "Remarcar" para reagendar. | ProducaoTab.tsx:921 | ordens.filter(isAtrasada).length > 0 | ProducaoSacVeicular.tsx:413 |
| aviso ou selo | Não foi possível ler as OS veiculares ( ). Isso não quer dizer que não haja OS aguardando a Produção ; a list… | ProducaoTab.tsx:926 | erroLeitura | ProducaoSacVeicular.tsx:535 |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ProducaoTab.tsx:926 | erroLeitura | ProducaoSacVeicular.tsx:534 |
| botão ou clique | Botao: Atualizar [onClick={load}] | ProducaoTab.tsx:934 | sempre | ProducaoSacVeicular.tsx:524 |
| coluna | Nº OS | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:551 |
| coluna | Cliente | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:29 |
| coluna | Veículo | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:551 |
| coluna | Tipo | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:551 |
| coluna | Data Prov. | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:551 |
| coluna | Status | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:26 |
| coluna | Ação Produção | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:551 |
| aviso ou selo | <Tag> | ProducaoTab.tsx:952 | NÃO (loading) E NÃO (ordens.length === 0) E os.tipo_avaliacao | ProducaoSacVeicular.tsx:561 |
| aviso ou selo | — | ProducaoTab.tsx:963 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:496 |
| aviso ou selo | <Selo familia={STATUS_FAM_VEI[os.status!]\|\|'neutro'}> | ProducaoTab.tsx:974 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:452 |
| botão ou clique | Botao: VER [onClick={()=>setModalVerOs(os)}] | ProducaoTab.tsx:989 | NÃO (loading) E NÃO (ordens.length === 0) | ProducaoSacVeicular.tsx:403 |
| botão ou clique | Botao: Definir Data [onClick={()=>{ setProvisionarForm({data_provisao:'',periodo:'Manhã'…] | ProducaoTab.tsx:992 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Provisionamento' | ProducaoSacVeicular.tsx:406 |
| botão ou clique | Botao: Chegou [onClick={()=>setModalConfirmarChegada(os)}] | ProducaoTab.tsx:997 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Provisionada' | ProducaoSacVeicular.tsx:410 |
| botão ou clique | Botao: Remarcar [onClick={()=>{ setProvisionarForm({data_provisao:os.data_provisiona…] | ProducaoTab.tsx:999 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Provisionada' E atrasada | ProducaoSacVeicular.tsx:406 |
| botão ou clique | Botao: Iniciar [onClick={()=>{ setIniciarManuTecnico(''); setIniciarManuTecnicoId(n…] | ProducaoTab.tsx:1005 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Aguardando Início' | ProducaoSacVeicular.tsx:324 |
| botão ou clique | Botao: Inserir Materiais [onClick={()=>{ setVerificacaoItens(Array.isArray(os.itens_cotacao)&…] | ProducaoTab.tsx:1011 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Verificação e Orçamento' | ProducaoSacVeicular.tsx:425 |
| botão ou clique | Botao: Concluir [onClick={()=>{ setModalConcluirManu(os); setConcluirManuForm({obser…] | ProducaoTab.tsx:1016 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Manutenção' | ProducaoSacVeicular.tsx:430 |
| botão ou clique | Botao: EQUIPE [onClick={()=>abrirGerenciarEquipeOS(os)}] | ProducaoTab.tsx:1018 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Manutenção' | ProducaoSacVeicular.tsx:431 |
| botão ou clique | Botao: Obs. [onClick={()=>{ setObsText(os.observacoes_manutencao\\|\\|''); setModa…] | ProducaoTab.tsx:1023 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Execução' | ProducaoSacVeicular.tsx:437 |
| botão ou clique | Botao: Itens [onClick={()=>{ setItensExecucao(Array.isArray(os.materiais_utilizad…] | ProducaoTab.tsx:1025 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Execução' | ProducaoSacVeicular.tsx:439 |
| botão ou clique | Botao: Concluir [onClick={()=>{ setModalConcluirManu(os); setConcluirManuForm({obser…] | ProducaoTab.tsx:1027 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Execução' | ProducaoSacVeicular.tsx:430 |
| botão ou clique | Botao: EQUIPE [onClick={()=>abrirGerenciarEquipeOS(os)}] | ProducaoTab.tsx:1029 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Execução' | ProducaoSacVeicular.tsx:431 |
| janela | "modal-overlay" | ProducaoTab.tsx:1048 | modalProvisionar | ProducaoSacVeicular.tsx:602 |
| aviso ou selo | Data anterior: T12:00 pt-BR ( ) | ProducaoTab.tsx:1056 | modalProvisionar E modalProvisionar.data_provisionamento | ProducaoSacVeicular.tsx:611 |
| campo | input {provisionarForm.data_provisao} | ProducaoTab.tsx:1063 | modalProvisionar | ProducaoSacVeicular.tsx:165 |
| aba ou filtro | Chips {[{ id:'Manhã', rotulo:'Manhã', icone: mdiWeatherSunny }, { id:'Tarde', rotulo:'Tarde', icone: mdiWeath… | ProducaoTab.tsx:1069 | modalProvisionar | ProducaoSacVeicular.tsx:84 |
| botão ou clique | Botao: Confirmar [onClick={salvarProvisionamento}] | ProducaoTab.tsx:1074 | modalProvisionar | ProducaoSacVeicular.tsx:604 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalProvisionar(null)}] | ProducaoTab.tsx:1075 | modalProvisionar | ProducaoSacVeicular.tsx:602 |
| janela | "modal-overlay" | ProducaoTab.tsx:1083 | modalConfirmarChegada | ProducaoSacVeicular.tsx:602 |
| aviso ou selo | Data prevista: T12:00 pt-BR ( ) | ProducaoTab.tsx:1091 | modalConfirmarChegada E modalConfirmarChegada.data_provisionamento | ProducaoSacVeicular.tsx:641 |
| aviso ou selo | Próximo status: Aguardando Início Verificação e Orçamento (OS sem cobrança: não tem orçamento nem aprovação d… | ProducaoTab.tsx:1096 | modalConfirmarChegada | ProducaoSacVeicular.tsx:646 |
| botão ou clique | Botao: Confirmar Chegada [onClick={confirmarChegada}] | ProducaoTab.tsx:1101 | modalConfirmarChegada | ProducaoSacVeicular.tsx:634 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalConfirmarChegada(null)}] | ProducaoTab.tsx:1102 | modalConfirmarChegada | ProducaoSacVeicular.tsx:632 |
| janela | "modal-overlay" | ProducaoTab.tsx:1110 | modalVerificacao | ProducaoSacVeicular.tsx:602 |
| aviso ou selo | Ao enviar, a OS aguardará aprovação do SAC/Cliente antes de iniciar manutenção. | ProducaoTab.tsx:1119 | modalVerificacao | ProducaoSacVeicular.tsx:664 |
| botão ou clique | Botao: Enviar para Aprovação [onClick={enviarVerificacao}] | ProducaoTab.tsx:1124 | modalVerificacao | ProducaoSacVeicular.tsx:656 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalVerificacao(null)}] | ProducaoTab.tsx:1125 | modalVerificacao | ProducaoSacVeicular.tsx:654 |
| janela | "modal-overlay" | ProducaoTab.tsx:1133 | modalObsProd | ProducaoSacVeicular.tsx:602 |
| campo | textarea "Descreva o andamento, peças utilizadas, observações técnicas..." | ProducaoTab.tsx:1144 | modalObsProd | ProducaoSacVeicular.tsx:684 |
| botão ou clique | Botao: Salvar [onClick={salvarObsProducao}] | ProducaoTab.tsx:1150 | modalObsProd | ProducaoSacVeicular.tsx:674 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalObsProd(null)}] | ProducaoTab.tsx:1151 | modalObsProd | ProducaoSacVeicular.tsx:672 |
| janela | "modal-overlay" | ProducaoTab.tsx:1159 | modalVerOs | ProducaoSacVeicular.tsx:602 |
| aviso ou selo | <Tag> | ProducaoTab.tsx:1166 | modalVerOs E modalVerOs.tipo_avaliacao | ProducaoSacVeicular.tsx:699 |
| aviso ou selo | <Selo familia={STATUS_FAM_VEI[modalVerOs.status!]\|\|'neutro'}> | ProducaoTab.tsx:1167 | modalVerOs | ProducaoSacVeicular.tsx:452 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalVerOs(null)}] | ProducaoTab.tsx:1202 | modalVerOs | ProducaoSacVeicular.tsx:693 |
| janela | "modal-overlay" | ProducaoTab.tsx:1210 | modalIniciarManu | ProducaoSacVeicular.tsx:602 |
| aviso ou selo | A contagem do KPI de manutenção inicia ao confirmar. | ProducaoTab.tsx:1220 | modalIniciarManu | ProducaoSacVeicular.tsx:725 |
| aba ou filtro | Chips {MODOS_EXECUCAO} | ProducaoTab.tsx:1226 | modalIniciarManu | ProducaoPecas.tsx:11 |
| campo | ColaboradorSelect "Selecione o técnico responsável" | ProducaoTab.tsx:1232 | modalIniciarManu E iniciarManuModo === 'individual' | ProducaoPecas.tsx:6 |
| campo | ColaboradorSelect "Selecione o head line" | ProducaoTab.tsx:1244 | modalIniciarManu E iniciarManuModo === 'dupla' | ProducaoPecas.tsx:6 |
| campo | ColaboradorSelect "Selecione o auxiliar" | ProducaoTab.tsx:1251 | modalIniciarManu E iniciarManuModo === 'dupla' | ProducaoPecas.tsx:6 |
| aviso ou selo | Não foi possível ler as equipes ( ). Isso não quer dizer que não haja equipe cadastrada. | ProducaoTab.tsx:1264 | modalIniciarManu E iniciarManuModo === 'equipe' E equipesManu.length === 0 E erroEquipesManu | ProducaoPecas.tsx:61 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchEquipesManu}] | ProducaoTab.tsx:1264 | modalIniciarManu E iniciarManuModo === 'equipe' E equipesManu.length === 0 E erroEquipesManu | ProducaoSacVeicular.tsx:729 |
| botão ou clique | div: Head: + membros [onClick={()=>setIniciarManuEquipeSel(eq)}] | ProducaoTab.tsx:1269 | modalIniciarManu E iniciarManuModo === 'equipe' E NÃO (equipesManu.length === 0) | ProducaoPecas.tsx:63 |
| botão ou clique | Botao: Iniciar Manutenção [onClick={iniciarManutencao}] | ProducaoTab.tsx:1283 | modalIniciarManu | ProducaoSacVeicular.tsx:716 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalIniciarManu(null)}] | ProducaoTab.tsx:1284 | modalIniciarManu | ProducaoSacVeicular.tsx:714 |
| janela | "modal-overlay" | ProducaoTab.tsx:1292 | modalGerenciarEquipeOS | ProducaoSacVeicular.tsx:602 |
| aviso ou selo | Não foi possível ler a equipe desta OS ( ). Os "Nenhum ... ainda" abaixo não são confiáveis. | ProducaoTab.tsx:1303 | modalGerenciarEquipeOS E erroEquipeOS | ProducaoSacVeicular.tsx:748 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarEquipeAtualOS(modalGerenciarEquipeOS)}] | ProducaoTab.tsx:1303 | modalGerenciarEquipeOS E erroEquipeOS | ProducaoSacVeicular.tsx:366 |
| botão ou clique | Botao: "Excluir" [onClick={()=>removerMembroEquipeOS(m)}] | ProducaoTab.tsx:1316 | modalGerenciarEquipeOS E NÃO (equipeAtualOS.filter(m=>m.papel==='responsavel').length === 0) | ProducaoSacVeicular.tsx:760 |
| campo | ColaboradorSelect "Adicionar responsável..." | ProducaoTab.tsx:1322 | modalGerenciarEquipeOS | ProducaoSacVeicular.tsx:768 |
| botão ou clique | Botao: Add [onClick={()=>adicionarMembroEquipeOS('responsavel')}] | ProducaoTab.tsx:1325 | modalGerenciarEquipeOS | ProducaoSacVeicular.tsx:295 |
| botão ou clique | Botao: "Excluir" [onClick={()=>removerMembroEquipeOS(m)}] | ProducaoTab.tsx:1336 | modalGerenciarEquipeOS E NÃO (equipeAtualOS.filter(m=>m.papel==='apoio').length === 0) | ProducaoSacVeicular.tsx:760 |
| campo | ColaboradorSelect "Adicionar apoio..." | ProducaoTab.tsx:1342 | modalGerenciarEquipeOS | ProducaoSacVeicular.tsx:788 |
| botão ou clique | Botao: Add [onClick={()=>adicionarMembroEquipeOS('apoio')}] | ProducaoTab.tsx:1345 | modalGerenciarEquipeOS | ProducaoSacVeicular.tsx:105 |
| botão ou clique | Botao: Fechar [onClick={()=>setModalGerenciarEquipeOS(null)}] | ProducaoTab.tsx:1349 | modalGerenciarEquipeOS | ProducaoSacVeicular.tsx:737 |
| janela | "modal-overlay" | ProducaoTab.tsx:1357 | modalConcluirManu | ProducaoSacVeicular.tsx:602 |
| campo | textarea {concluirManuForm.observacoes} | ProducaoTab.tsx:1371 | modalConcluirManu | ProducaoSacVeicular.tsx:275 |
| botão ou clique | Botao: CONCLUIR MANUTENÇÃO [onClick={salvarConclusao}] | ProducaoTab.tsx:1377 | modalConcluirManu | ProducaoSacVeicular.tsx:799 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalConcluirManu(null)}] | ProducaoTab.tsx:1378 | modalConcluirManu | ProducaoSacVeicular.tsx:797 |
| janela | "modal-overlay" | ProducaoTab.tsx:1386 | modalItensExecucao | ProducaoSacVeicular.tsx:602 |
| aviso ou selo | Revise os itens do orçamento: remova os não executados (×) e adicione extras. O SAC visualizará as alterações. | ProducaoTab.tsx:1393 | modalItensExecucao | ProducaoSacVeicular.tsx:829 |
| botão ou clique | Botao: Salvar Itens [onClick={salvarItensExecucao}] | ProducaoTab.tsx:1400 | modalItensExecucao | ProducaoSacVeicular.tsx:823 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalItensExecucao(null)}] | ProducaoTab.tsx:1401 | modalItensExecucao | ProducaoSacVeicular.tsx:821 |
| coluna | Placa / Chassi | ProducaoTab.tsx:1443 | sempre | ProducaoVoucher.tsx:45 |
| coluna | Modelo | ProducaoTab.tsx:1444 | sempre | ProducaoVoucher.tsx:46 |
| coluna | Valor do Serviço (R$) | ProducaoTab.tsx:1445 | sempre | ProducaoVoucher.tsx:47 |
| coluna | (sem texto) | ProducaoTab.tsx:1446 | sempre | ProducaoVoucher.tsx:48 |
| campo | input "Ex: ABC-1234" | ProducaoTab.tsx:1452 | sempre | ProducaoVoucher.tsx:55 |
| campo | input "Ex: Fiat Strada 2023" | ProducaoTab.tsx:1456 | sempre | ProducaoVoucher.tsx:59 |
| campo | CampoMoeda "0,00" | ProducaoTab.tsx:1460 | sempre | ProducaoVoucher.tsx:63 |
| botão ou clique | Botao: "Remover linha" [onClick={()=>rem(idx)}] | ProducaoTab.tsx:1464 | sempre | ProducaoVoucher.tsx:66 |
| botão ou clique | Botao: Adicionar Veículo [onClick={add}] | ProducaoTab.tsx:1479 | sempre | ProducaoVoucher.tsx:81 |
| mensagem | error.code === '23505' ? 'Tipo já existe!' : error.message | ProducaoTab.tsx:1522 | se error | ProducaoVoucher.tsx:124 |
| pergunta | 'Remover este tipo de serviço?' | ProducaoTab.tsx:1529 | sempre | ProducaoVoucher.tsx:131 |
| mensagem | 'Não foi possível remover o tipo de serviço: ' + error.message | ProducaoTab.tsx:1531 | se error | ProducaoVoucher.tsx:133 |
| mensagem | 'Informe ao menos o Tipo de Serviço e Nº PV/OP!' | ProducaoTab.tsx:1547 | se !form.tipo_servico \|\| !form.numero_pvop | ProducaoVoucher.tsx:149 |
| mensagem | 'Erro ao salvar: ' + error.message | ProducaoTab.tsx:1561 | se error | ProducaoVoucher.tsx:163 |
| pergunta | 'Excluir este voucher?' | ProducaoTab.tsx:1568 | sempre | ProducaoVoucher.tsx:170 |
| mensagem | 'Não foi possível excluir o voucher: ' + error.message | ProducaoTab.tsx:1570 | se error | ProducaoVoucher.tsx:172 |
| aviso ou selo | Não foi possível ler os tipos de serviço ( ). A lista de tipos abaixo pode estar vazia ou incompleta por isso. | ProducaoTab.tsx:1674 | erroTipos | ProducaoVoucher.tsx:277 |
| botão ou clique | Botao: Tentar de novo [onClick={loadTipos}] | ProducaoTab.tsx:1674 | erroTipos | ProducaoVoucher.tsx:276 |
| aviso ou selo | Não foi possível ler os vouchers ( ). Isso não quer dizer que não haja voucher emitido ; a lista abaixo é a d… | ProducaoTab.tsx:1679 | erroLeitura | ProducaoVoucher.tsx:282 |
| botão ou clique | Botao: Tentar de novo [onClick={load}] | ProducaoTab.tsx:1679 | erroLeitura | ProducaoVoucher.tsx:281 |
| campo | select {form.tipo_servico} | ProducaoTab.tsx:1694 | sempre | ProducaoVoucher.tsx:149 |
| botão ou clique | Botao: "Gerenciar tipos de serviço" [onClick={()=>setAddingTipo(a=>!a)}] | ProducaoTab.tsx:1701 | sempre | ProducaoVoucher.tsx:303 |
| botão ou clique | Botao: "Remover tipo" [onClick={()=>excluirTipo(t.id)}] | ProducaoTab.tsx:1716 | addingTipo E tiposServico.length > 0 | ProducaoVoucher.tsx:318 |
| campo | input "Nome do novo tipo..." | ProducaoTab.tsx:1722 | addingTipo | ProducaoVoucher.tsx:327 |
| botão ou clique | Botao: ... Salvar [onClick={salvarTipo}] | ProducaoTab.tsx:1726 | addingTipo E disabled={salvandoTipo\|\|!novoTipo.trim()} | ProducaoVoucher.tsx:328 |
| campo | input "Ex: PV-2024-001" | ProducaoTab.tsx:1735 | sempre | ProducaoVoucher.tsx:338 |
| campo | input {form.data_servico} | ProducaoTab.tsx:1740 | sempre | ProducaoVoucher.tsx:156 |
| campo | input "Nome do prestador..." | ProducaoTab.tsx:1745 | sempre | ProducaoVoucher.tsx:348 |
| campo | input "Nome do autorizador..." | ProducaoTab.tsx:1750 | sempre | ProducaoVoucher.tsx:353 |
| botão ou clique | Botao: Salvando... Salvar Voucher [onClick={salvar}] | ProducaoTab.tsx:1762 | disabled={salvando} | ProducaoVoucher.tsx:364 |
| botão ou clique | Botao: Limpar [onClick={()=>setForm({ ...VOUCHER_VAZIO, itens:[{ ...ITEM_VOUCHER_V…] | ProducaoTab.tsx:1765 | sempre | ProducaoVoucher.tsx:164 |
| botão ou clique | Botao: "Atualizar" [onClick={load}] | ProducaoTab.tsx:1776 | sempre | ProducaoVoucher.tsx:378 |
| coluna | Nº PV/OP | ProducaoTab.tsx:1784 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:149 |
| coluna | Tipo | ProducaoTab.tsx:1784 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:386 |
| coluna | Veículos | ProducaoTab.tsx:1784 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:236 |
| coluna | Valor Total | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:387 |
| coluna | Data | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:387 |
| coluna | Prestador | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:230 |
| coluna | Autorizado por | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:231 |
| coluna | Ações | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:387 |
| botão ou clique | Botao: Imprimir [onClick={()=>imprimirVoucher(v)}] | ProducaoTab.tsx:1810 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:412 |
| impressão ou planilha | imprimirVoucher | ProducaoTab.tsx:1810 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:176 |
| botão ou clique | Botao: "Excluir" [onClick={()=>excluir(v.id)}] | ProducaoTab.tsx:1811 | NÃO (loading) E NÃO (vouchers.length === 0) | ProducaoVoucher.tsx:170 |
| mensagem | 'Informe nome da equipe e Head Line.' | ProducaoTab.tsx:1866 | se !form.nome.trim() \|\| !form.head_line_nome.trim() | ProducaoEquipes.tsx:56 |
| mensagem | `Não foi possível salvar a equipe: ${error.message}` | ProducaoTab.tsx:1878 | se error | ProducaoEquipes.tsx:68 |
| pergunta | `Excluir equipe "${eq.nome}"?` | ProducaoTab.tsx:1883 | sempre | ProducaoEquipes.tsx:73 |
| mensagem | `Não foi possível excluir a equipe "${eq.nome}": ${error.message}` | ProducaoTab.tsx:1885 | se error | ProducaoEquipes.tsx:75 |
| botão ou clique | Botao: Nova Equipe [onClick={abrirNova}] | ProducaoTab.tsx:1904 | sempre | ProducaoEquipes.tsx:94 |
| aviso ou selo | Não foi possível ler as equipes ( ). Isso não quer dizer que não haja equipe cadastrada ; a lista abaixo é a … | ProducaoTab.tsx:1908 | erroLeitura | ProducaoEquipes.tsx:99 |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ProducaoTab.tsx:1908 | erroLeitura | ProducaoEquipes.tsx:98 |
| botão ou clique | Botao: Editar [onClick={() => abrirEditar(eq)}] | ProducaoTab.tsx:1934 | NÃO (equipes.length === 0) | ProducaoEquipes.tsx:124 |
| botão ou clique | Botao: "Excluir" [onClick={() => excluir(eq)}] | ProducaoTab.tsx:1935 | NÃO (equipes.length === 0) | ProducaoEquipes.tsx:73 |
| janela | "modal-overlay" | ProducaoTab.tsx:1944 | modal | ProducaoEquipes.tsx:134 |
| campo | input "Ex: Equipe Alpha" | ProducaoTab.tsx:1952 | modal | ProducaoEquipes.tsx:146 |
| campo | ColaboradorSelect "Selecione o técnico líder" | ProducaoTab.tsx:1959 | modal | ProducaoEquipes.tsx:154 |
| campo | ColaboradorSelect "Adicionar técnico..." | ProducaoTab.tsx:1969 | modal | ProducaoEquipes.tsx:164 |
| botão ou clique | Botao: Adicionar [onClick={addMembro}] | ProducaoTab.tsx:1974 | modal | ProducaoEquipes.tsx:166 |
| botão ou clique | Botao: "Remover membro" [onClick={() => remMembro(m.nome)}] | ProducaoTab.tsx:1982 | modal E form.membros.length > 0 | ProducaoEquipes.tsx:174 |
| botão ou clique | Botao: Salvando... nova Criar Equipe Salvar Alterações [onClick={salvar}] | ProducaoTab.tsx:1989 | modal E disabled={salvando} | ProducaoEquipes.tsx:136 |
| botão ou clique | Botao: Cancelar [onClick={() => setModal(null)}] | ProducaoTab.tsx:1992 | modal | ProducaoEquipes.tsx:134 |
| botão ou clique | div: Importar Técnicos/Equipes — Seleção Seleção unidade(s) Seleção selecionada(s) neste lote . Cole do Excel… | ProducaoTab.tsx:2122 | sempre | ProducaoImportar.tsx:137 |
| campo | textarea {'Ex:\n9BW1234567890\tJUNIOR\nABC1D23\tHead Line Tiago\n9BW...\tFELIPE + JONATAN'} | ProducaoTab.tsx:2135 | sempre | ProducaoImportar.tsx:156 |
| coluna | OP destino | ProducaoTab.tsx:2149 | texto.trim() && !resultado E plano.length > 0 | ProducaoImportar.tsx:169 |
| coluna | Responsável | ProducaoTab.tsx:2150 | texto.trim() && !resultado E plano.length > 0 | ProducaoImportar.tsx:124 |
| coluna | Modo | ProducaoTab.tsx:2151 | texto.trim() && !resultado E plano.length > 0 | ProducaoImportar.tsx:171 |
| aviso ou selo | equipe Equipe dupla Dupla Individual | ProducaoTab.tsx:2160 | texto.trim() && !resultado E plano.length > 0 | ProducaoImportar.tsx:180 |
| aviso ou selo | unidade(s) atualizada(s) `, ${resultado.falhas} falha(s)` . | ProducaoTab.tsx:2179 | resultado | ProducaoImportar.tsx:200 |
| aviso ou selo | O lote parou na primeira OP que não gravou ( ). OP(s) não foram tentadas e continuam como estavam. | ProducaoTab.tsx:2184 | resultado && resultado.falhas > 0 | ProducaoImportar.tsx:205 |
| aviso ou selo | Atualizadas, mas com pendência: · . Use "Equipe" no menu da OP para conferir. | ProducaoTab.tsx:2189 | resultado && resultado.pendencias?.length > 0 | ProducaoImportar.tsx:5 |
| botão ou clique | Botao: Aplicando... `Confirmar e aplicar (${plano.length})` [onClick={confirmar}] | ProducaoTab.tsx:2197 | texto.trim() && !resultado E disabled={salvando \|\| plano.length === 0} | ProducaoImportar.tsx:142 |
| botão ou clique | Botao: Fechar Cancelar [onClick={onClose}] | ProducaoTab.tsx:2201 | sempre | ProducaoImportar.tsx:137 |
| pergunta | 'Prioridade de ' + opl.opl + ' no dia ' + dia + ':' + '\n\n' + 'Menor numero vem primeiro (1 = primeira). Dei… | ProducaoTab.tsx:2234 | sempre | ProducaoTab.tsx:181 |
| mensagem | 'Informe um numero de 1 a 99, ou deixe vazio.' | ProducaoTab.tsx:2243 | se limpo !== '' E se !Number.isFinite(valor) \|\| valor < 1 \|\| valor > 99 | ProducaoTab.tsx:189 |
| mensagem | 'Não foi possível gravar a prioridade: ' + error.message | ProducaoTab.tsx:2246 | se error | ProducaoTab.tsx:192 |
| chega de fora | pend = window.__acnDeepLink | ProducaoTab.tsx:2298 | sempre | ProducaoTab.tsx:244 |
| chega de fora | window.__acnDeepLink = null | ProducaoTab.tsx:2300 | sempre | ProducaoTab.tsx:246 |
| chega de fora | 'acn:abrir-registro' | ProducaoTab.tsx:2307 | sempre | ProducaoTab.tsx:253 |
| atualização periódica | intervaloVisivel(()=>fetchAll(true), 30000) | ProducaoTab.tsx:2314 | sempre | ProducaoTab.tsx:260 |
| mensagem | `Não foi possível ${pausar ? 'pausar' : 'retomar'} a parte do ${setorDaTela} da OP ${opl.opl}: ${error.messag… | ProducaoTab.tsx:2388 | se opl._statusReal E se error | ProducaoTab.tsx:26 |
| mensagem | recado | ProducaoTab.tsx:2391 | se recado | ProducaoTab.tsx:336 |
| mensagem | erroBox | ProducaoTab.tsx:2401 | se erroBox | ProducaoTab.tsx:346 |
| mensagem | 'Informe os dois técnicos.' | ProducaoTab.tsx:2413 | se modoExecucao === 'dupla' E se !respNome \|\| !respNome2 | ProducaoTab.tsx:359 |
| mensagem | 'Selecione uma equipe.' | ProducaoTab.tsx:2419 | se modoExecucao === 'equipe' E se !equipeSel | ProducaoTab.tsx:365 |
| mensagem | `Não foi possível iniciar a produção da OP ${opl.opl}: ${erroIni.message}` | ProducaoTab.tsx:2440 | se erroIni | ProducaoTab.tsx:386 |
| mensagem | 'A produção foi iniciada, mas a lista de responsáveis da OP não foi gravada (' + erroSeed.message + '). Use "… | ProducaoTab.tsx:2457 | se seedResponsaveis.length > 0 E se erroSeed | ProducaoTab.tsx:403 |
| mensagem | 'A produção foi iniciada, mas o histórico de movimentação não foi gravado: ' + erroLog.message | ProducaoTab.tsx:2465 | se erroLog | ProducaoTab.tsx:411 |
| mensagem | 'Nenhuma das OPs selecionadas está "Aguardando Início Produção".' | ProducaoTab.tsx:2480 | se alvos.length === 0 | ProducaoTab.tsx:426 |
| pergunta | `Iniciar produção de ${alvos.length} OP(s) selecionada(s)? Você atribui o técnico/equipe depois, na mesma sel… | ProducaoTab.tsx:2482 | sempre | ProducaoTab.tsx:428 |
| mensagem | `Não foi possível iniciar a OP ${opl.opl}: ${erroLote.message}\n\nO lote parou aqui: ${iniciadas} OP(s) foram… | ProducaoTab.tsx:2490 | se erroLote | ProducaoTab.tsx:436 |
| mensagem | 'Nenhuma das OPs selecionadas está "Em Produção".' | ProducaoTab.tsx:2508 | se alvos.length === 0 | ProducaoTab.tsx:454 |
| pergunta | `Concluir a produção de ${alvos.length} OP(s) selecionada(s)?` | ProducaoTab.tsx:2509 | sempre | ProducaoTab.tsx:455 |
| mensagem | `O lote parou na OP ${opl.opl}: ${liberadas} OP(s) foram concluídas e as demais continuam como estavam.` | ProducaoTab.tsx:2514 | se !await liberarChecklist(opl) E se liberadas < alvos.length | ProducaoTab.tsx:460 |
| mensagem | 'Informe o técnico.' | ProducaoTab.tsx:2529 | se editModo === 'individual' E se !editResp1Nome | ProducaoTab.tsx:475 |
| mensagem | 'Informe os dois técnicos.' | ProducaoTab.tsx:2534 | se editModo === 'dupla' E se !editResp1Nome \|\| !editResp2Nome | ProducaoTab.tsx:359 |
| mensagem | 'Selecione uma equipe.' | ProducaoTab.tsx:2540 | se editModo === 'equipe' E se !editEquipeSel | ProducaoTab.tsx:365 |
| mensagem | 'Não foi possível alterar o responsável: ' + erroResp.message | ProducaoTab.tsx:2549 | se erroResp | ProducaoTab.tsx:495 |
| mensagem | `Não dá para concluir esta OP agora. ${frasePendenciasNaoLidas(falhas)}` | ProducaoTab.tsx:2572 | se falhas?.length | ProducaoTab.tsx:518 |
| mensagem | `Não dá para concluir esta OP: ${abertas.length} pendência(s) de fabricação/compra ainda não fecharam.\n\n${a… | ProducaoTab.tsx:2578 | se abertas.length | ProducaoTab.tsx:524 |
| mensagem | `Não foi possível registrar a parte do ${setorDaTela} da OP ${opl.opl}: ${erroParte?.message \|\| 'sem respos… | ProducaoTab.tsx:2588 | se ehInstalacaoDividida(opl) && opl.status_geral === 'Em Producao' E se erroParte \|\| !partes | ProducaoTab.tsx:534 |
| mensagem | `Parte do ${setorDaTela} registrada. A OP ${opl.opl} sai da sua fila e espera a parte do ${outro}; ela segue … | ProducaoTab.tsx:2599 | se ehInstalacaoDividida(opl) && opl.status_geral === 'Em Producao' E se !instalacao[outro]?.concluida_em | ProducaoTab.tsx:540 |
| mensagem | `Não foi possível concluir a OP ${opl.opl}: ${erroChk.message}` | ProducaoTab.tsx:2618 | se erroChk | ProducaoTab.tsx:564 |
| mensagem | `Não foi possível concluir a OP ${opl.opl}: ela mudou de etapa desde que a lista foi lida. Nada foi gravado.` | ProducaoTab.tsx:2619 | se !gravada?.length | ProducaoTab.tsx:565 |
| mensagem | `Não foi possível iniciar o retrabalho da OP ${opl.opl}: ${erroRet.message}` | ProducaoTab.tsx:2638 | se erroRet | ProducaoTab.tsx:584 |
| pergunta | `Concluir o retrabalho da OP ${opl?.opl \|\| ''}? Ela ${oQueVemDepoisDaProducao(statusNovo)}.` | ProducaoTab.tsx:2652 | sempre | ProducaoTab.tsx:598 |
| mensagem | `Não foi possível concluir o retrabalho da OP ${opl.opl}: ${erroRet.message}` | ProducaoTab.tsx:2662 | se erroRet | ProducaoTab.tsx:608 |
| pergunta | `Concluir a produção da OP ${opl.opl}? Ela segue para a próxima etapa e não volta por esta tela. Confira o ca… | ProducaoTab.tsx:2680 | se tipo === 'checklist' | ProducaoTab.tsx:626 |
| link e endereço | useAbaNoEndereco({ tela: doTelecom ? '' : 'producao' }) | ProducaoTab.tsx:2702 | sempre | ProducaoTab.tsx:165 |
| pergunta | `Concluir a serralheria da OP ${opl.opl}?\n\n` + `Como esta venda é "fabricação serralheria com envio", a OP … | ProducaoTab.tsx:2762 | vaiAdaptar | ProducaoTab.tsx:710 |
| mensagem | `Não foi possível atualizar a serralheria da OP ${opl.opl}: ${erroSerr.message}` | ProducaoTab.tsx:2779 | se erroSerr | ProducaoTab.tsx:726 |
| aba ou filtro | Chips {[{ id:'tabela', rotulo:'Tabela', icone: mdiTableLarge }, { id:'kanban', rotulo:'Kanban', icone: mdiVie… | ProducaoTab.tsx:2841 | abaProducao === 'producao' | ProducaoTab.tsx:899 |
| aba ou filtro | Abas {[ { id:'producao', rotulo:'Produção', icone: mdiCogOutline }, { id:'veicular', rotulo:'SAC veicular', i… | ProducaoTab.tsx:2845 | NÃO (doTelecom) | ProducaoTab.tsx:165 |
| aviso ou selo | Não foi possível ler as OPs da Produção ( ). Isso não quer dizer que não haja OP na fila ; a lista abaixo é a… | ProducaoTab.tsx:2861 | abaProducao === 'producao' E erroLeitura | ProducaoTab.tsx:822 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | ProducaoTab.tsx:2861 | abaProducao === 'producao' E erroLeitura | ProducaoTab.tsx:821 |
| aviso ou selo | 1 OP mista tem OPs mistas têm a parte de rádio (Telecom) adaptação concluída e espera esperam a outra parte p… | ProducaoTab.tsx:2866 | abaProducao === 'producao' E esperandoOutroSetor.length > 0 | ProducaoTab.tsx:833 |
| aviso ou selo | 1 OP de Adaptação externa espera OPs de Adaptação externa esperam a aprovação da viagem para chegar em aqui: … | ProducaoTab.tsx:2871 | abaProducao === 'producao' E esperandoViagem.length > 0 | ProducaoTab.tsx:838 |
| aviso ou selo | OP(s) reprovada(s) pelo CQ — aguardando ou em retrabalho. O motivo está nas linhas com filete vermelho. | ProducaoTab.tsx:2877 | abaProducao === 'producao' E emRetrabalho.length > 0 | ProducaoTab.tsx:828 |
| botão ou clique | Botao: Ver OP [onClick={() => handleAction('ver', emRetrabalho[0])}] | ProducaoTab.tsx:2877 | abaProducao === 'producao' E emRetrabalho.length > 0 | ProducaoTab.tsx:827 |
| aviso ou selo | OP(s) em produção com autorização do Marketing — momento ideal para registro. Avise o Marketing para agendar … | ProducaoTab.tsx:2884 | abaProducao === 'producao' E qtdMkt > 0 | ProducaoTab.tsx:844 |
| campo | input "OP, chassi ou cliente" | ProducaoTab.tsx:2891 | abaProducao === 'producao' | ProducaoTab.tsx:870 |
| campo | select "Status" | ProducaoTab.tsx:2893 | abaProducao === 'producao' | ProducaoTab.tsx:195 |
| campo | select "Técnico / Equipe" | ProducaoTab.tsx:2898 | abaProducao === 'producao' | ProducaoTab.tsx:858 |
| botão ou clique | Botao: Mais filtros [onClick={() => setMaisFiltros(v => !v)}] | ProducaoTab.tsx:2902 | abaProducao === 'producao' | ProducaoTab.tsx:873 |
| botão ou clique | Botao: Limpar filtros [onClick={limparFiltros}] | ProducaoTab.tsx:2904 | abaProducao === 'producao' E filtrosAtivos | ProducaoTab.tsx:874 |
| aba ou filtro | Chips {([ ['adaptacao', 'Adaptação', 'Veículos adaptados aqui ou pela nossa equipe no local'], ['fabricacao',… | ProducaoTab.tsx:2908 | abaProducao === 'producao' E !doTelecom | ProducaoTab.tsx:47 |
| campo | input "Nome do cliente..." | ProducaoTab.tsx:2920 | abaProducao === 'producao' E maisFiltros | ProducaoTab.tsx:891 |
| campo | input "prod-f-de" | ProducaoTab.tsx:2922 | abaProducao === 'producao' E maisFiltros | ProducaoTab.tsx:892 |
| campo | input "prod-f-ate" | ProducaoTab.tsx:2924 | abaProducao === 'producao' E maisFiltros | ProducaoTab.tsx:893 |
| coluna | (sem texto) | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:904 |
| coluna | OP | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:904 |
| coluna | Veículo e cliente | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:904 |
| coluna | Entrega | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:13 |
| coluna | Responsável | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:412 |
| coluna | Status | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:195 |
| coluna | Ações | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:904 |
| campo | input | ProducaoTab.tsx:2978 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:915 |
| aviso ou selo | aguardando início | ProducaoTab.tsx:2993 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) E qtdAguardando > 0 | ProducaoDetalhe.tsx:119 |
| aviso ou selo | em produção | ProducaoTab.tsx:2994 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) E qtdEmProducao > 0 | ProducaoTab.tsx:117 |
| aviso ou selo | em retrabalho | ProducaoTab.tsx:2995 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) E qtdRetrabalho > 0 | ProducaoTab.tsx:282 |
| botão ou clique | Botao: Ocultar unidades Ver unidades [onClick={()=>setLotesExpandidos(prev => ({...prev, [grupo.base]: !p…] | ProducaoTab.tsx:3000 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:927 |
| menu | menu ⋯ | ProducaoTab.tsx:3004 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoDetalhe.tsx:1 |
| item de menu | 'Importar técnicos/equipes' | ProducaoTab.tsx:3004 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) | ProducaoTab.tsx:929 |
| janela | "modal-overlay" | ProducaoTab.tsx:3031 | abaProducao === 'producao' E modalIniciar | ProducaoTab.tsx:999 |
| aviso ou selo | OP liberada para divulgacao pelo Marketing. Avise o MKT. | ProducaoTab.tsx:3042 | abaProducao === 'producao' E modalIniciar E modalIniciar.liberado_divulgacao | ProducaoTab.tsx:1004 |
| aba ou filtro | Chips {MODOS_EXECUCAO} | ProducaoTab.tsx:3050 | abaProducao === 'producao' E modalIniciar | ProducaoPecas.tsx:11 |
| campo | ColaboradorSelect "Selecione o técnico" | ProducaoTab.tsx:3057 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'individual' | ProducaoPecas.tsx:56 |
| campo | ColaboradorSelect "Selecione o 1º técnico" | ProducaoTab.tsx:3069 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'dupla' | ProducaoPecas.tsx:57 |
| campo | ColaboradorSelect "Selecione o 2º técnico" | ProducaoTab.tsx:3076 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'dupla' | ProducaoPecas.tsx:57 |
| aviso ou selo | Não foi possível ler as equipes ( ). | ProducaoTab.tsx:3088 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'equipe' E erroEquipes | ProducaoPecas.tsx:61 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchEquipes}] | ProducaoTab.tsx:3088 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'equipe' E erroEquipes | ProducaoTab.tsx:1006 |
| botão ou clique | div: Head: + membros [onClick={()=>setEquipeSel(eq)}] | ProducaoTab.tsx:3094 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'equipe' E NÃO (equipes.length === 0) | ProducaoPecas.tsx:63 |
| botão ou clique | Botao: Cancelar [onClick={()=>{ setModalIniciar(null); setBoxesIniciar([]); }}] | ProducaoTab.tsx:3113 | abaProducao === 'producao' E modalIniciar | ProducaoTab.tsx:948 |
| botão ou clique | Botao: Iniciar produção [onClick={iniciarProducao}] | ProducaoTab.tsx:3114 | abaProducao === 'producao' E modalIniciar | ProducaoTab.tsx:1000 |
| janela ou peça | ModalBoxDaOp: [onClose={()=>setModalBox(null)}] | ProducaoTab.tsx:3121 | abaProducao === 'producao' E modalBox | ProducaoTab.tsx:1017 |
| janela | "modal-overlay" | ProducaoTab.tsx:3125 | abaProducao === 'producao' E modalEditResp | ProducaoTab.tsx:999 |
| aba ou filtro | Chips {MODOS_EXECUCAO} | ProducaoTab.tsx:3139 | abaProducao === 'producao' E modalEditResp | ProducaoPecas.tsx:11 |
| campo | ColaboradorSelect "Selecione o técnico" | ProducaoTab.tsx:3145 | abaProducao === 'producao' E modalEditResp E editModo === 'individual' | ProducaoPecas.tsx:56 |
| campo | ColaboradorSelect "Selecione o 1º técnico" | ProducaoTab.tsx:3155 | abaProducao === 'producao' E modalEditResp E editModo === 'dupla' | ProducaoPecas.tsx:57 |
| campo | ColaboradorSelect "Selecione o 2º técnico" | ProducaoTab.tsx:3162 | abaProducao === 'producao' E modalEditResp E editModo === 'dupla' | ProducaoPecas.tsx:57 |
| botão ou clique | div: Head: [onClick={()=>setEditEquipeSel(eq)}] | ProducaoTab.tsx:3177 | abaProducao === 'producao' E modalEditResp E editModo === 'equipe' E NÃO (equipes.length === 0) | ProducaoTab.tsx:370 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalEditResp(null)}] | ProducaoTab.tsx:3188 | abaProducao === 'producao' E modalEditResp | ProducaoTab.tsx:1021 |
| botão ou clique | Botao: Salvar alteração [onClick={editarResponsavel}] | ProducaoTab.tsx:3189 | abaProducao === 'producao' E modalEditResp | ProducaoTab.tsx:1023 |
| janela ou peça | OplDetalheModal: [onClose={()=>setModalVerOpl(null)}] | ProducaoTab.tsx:3205 | abaProducao === 'producao' E modalVerOpl | ProducaoTab.tsx:1038 |
| janela ou peça | ModalImportarTecnicosEquipe: [onClose={()=>setModalImportarLoteProducao(null)}] | ProducaoTab.tsx:3208 | abaProducao === 'producao' E modalImportarLoteProducao | ProducaoTab.tsx:1041 |
| botão ou clique | Botao: Atribuir técnicos/equipes [onClick={()=>setModalImportarLoteProducao({base:'Seleção', irmaos: …] | ProducaoTab.tsx:3224 | abaProducao === 'producao' E selecionados.size > 0 | ProducaoTab.tsx:202 |
| botão ou clique | Botao: Aplicando... Concluir em lote [onClick={liberarChecklistEmLote}] | ProducaoTab.tsx:3228 | abaProducao === 'producao' E selecionados.size > 0 E disabled={aplicandoIniciarLote} | ProducaoTab.tsx:1061 |
| botão ou clique | Botao: Aplicando... Iniciar produção em lote [onClick={iniciarProducaoEmLote}] | ProducaoTab.tsx:3231 | abaProducao === 'producao' E selecionados.size > 0 E disabled={aplicandoIniciarLote} | ProducaoTab.tsx:1064 |
| botão ou clique | Botao: Limpar seleção [onClick={()=>setSelecionados(new Set())}] | ProducaoTab.tsx:3234 | abaProducao === 'producao' E selecionados.size > 0 | ProducaoTab.tsx:1067 |
| janela ou peça | ModalDevolverOp: [onClose={() => setModalDevolver(null)}] | ProducaoTab.tsx:3240 | abaProducao === 'producao' E modalDevolver | ProducaoTab.tsx:1073 |
| janela ou peça | OplAcompModal: [onClose={() => setModalAcomp(null)}] | ProducaoTab.tsx:3246 | abaProducao === 'producao' E modalAcomp | ProducaoTab.tsx:1079 |

## src/ProducaoKanban.tsx (17)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | º | ProducaoKanban.tsx:104 | o.prioridade_dia != null | ProducaoDetalhe.tsx:156 |
| aviso ou selo | Serralheria | ProducaoKanban.tsx:105 | temSerralheria(o) | ProducaoDetalhe.tsx:12 |
| botão ou clique | Botao: Viagem · [onClick={() => onAction('viagem', o)}] | ProducaoKanban.tsx:106 | o._viagem | ProducaoDetalhe.tsx:69 |
| aviso ou selo | <Selo status={o.status_geral} /> | ProducaoKanban.tsx:115 | sempre | ProducaoDetalhe.tsx:108 |
| aviso ou selo | Sem responsável | ProducaoKanban.tsx:118 | semDono | ProducaoDetalhe.tsx:147 |
| botão ou clique | Botao: "Definir prioridade no dia" [onClick={() => onPrioridade(o)}] | ProducaoKanban.tsx:127 | sempre | menu ⋯: ProducaoDetalhe.tsx:71 |
| botão ou clique | Botao: "Dar um recado sobre esta OP" [onClick={() => onAction('acomp', o)}] | ProducaoKanban.tsx:131 | sempre | ProducaoDetalhe.tsx:170 |
| botão ou clique | Botao: "Iniciar em dupla ou com uma equipe" [onClick={() => onAction('iniciar_opcoes', o)}] | ProducaoKanban.tsx:134 | o.status_geral === 'Aguardando Inicio Producao' | é a mesma janela do Iniciar, que tem Individual, Dupla e Equipe: ProducaoDetalhe.tsx:58 |
| botão ou clique | Botao: Iniciar [onClick={() => onAction('iniciar', o)}] | ProducaoKanban.tsx:136 | o.status_geral === 'Aguardando Inicio Producao' | ProducaoDetalhe.tsx:58 |
| botão ou clique | Botao: Concluir [onClick={() => onAction('checklist', o)}] | ProducaoKanban.tsx:140 | emProd | ProducaoDetalhe.tsx:61 |
| aviso ou selo | Lote · unidades | ProducaoKanban.tsx:162 | sempre | ProducaoDetalhe.tsx:159 |
| aviso ou selo | aguardando início | ProducaoKanban.tsx:170 | qtdAguardando > 0 | ProducaoDetalhe.tsx:119 |
| aviso ou selo | em produção | ProducaoKanban.tsx:171 | qtdEmProd > 0 | ProducaoDetalhe.tsx:120 |
| aviso ou selo | em retrabalho | ProducaoKanban.tsx:172 | qtdRetrab > 0 | ProducaoDetalhe.tsx:121 |
| aviso ou selo | sem responsável | ProducaoKanban.tsx:173 | qtdSemDono > 0 | ProducaoDetalhe.tsx:122 |
| botão ou clique | Botao: "Importar técnicos/equipes para as unidades do lote" [onClick={() => onImportarLote(g)}] | ProducaoKanban.tsx:181 | onImportarLote | ProducaoDetalhe.tsx:196 |
| botão ou clique | Botao: Ocultar `Ver ${g.irmaos.length} unidades` [onClick={() => setLotesAbertos(p => ({ ...p, [chave]: !p[ch… | ProducaoKanban.tsx:184 | sempre | ProducaoDetalhe.tsx:159 |

## src/PausaWidget.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | setInterval(() => tick(x => x + 1), 1000) | PausaWidget.tsx:32 | sempre | PausaWidget.tsx:32 |
| botão ou clique | Botao: Retomar [onClick={onRetomar}] | PausaWidget.tsx:53 | pausado | PausaWidget.tsx:53 |
| botão ou clique | Botao: Pausar [onClick={onPausar}] | PausaWidget.tsx:54 | NÃO (pausado) | PausaWidget.tsx:54 |

## src/BoxesDaOp.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | SelectMultiplo "Escolha o BOX…" | BoxesDaOp.tsx:23 | sempre | BoxesDaOp.tsx:23 |
| aviso ou selo | `${c.box} já tem a OP ${c.ops.join(', ')}` ; . Confirme se é isso mesmo antes de salvar. | BoxesDaOp.tsx:28 | conflitos.length > 0 | BoxesDaOp.tsx:28 |
| janela | "modal-overlay" | BoxesDaOp.tsx:67 | sempre | BoxesDaOp.tsx:67 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | BoxesDaOp.tsx:71 | sempre | BoxesDaOp.tsx:67 |
| aviso ou selo | <Faixa tom="erro"> | BoxesDaOp.tsx:79 | erro | BoxesDaOp.tsx:10 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | BoxesDaOp.tsx:83 | sempre | BoxesDaOp.tsx:67 |
| botão ou clique | Botao: Salvando… Salvar BOX [onClick={salvar}] | BoxesDaOp.tsx:84 | disabled={ocupado} | BoxesDaOp.tsx:68 |

## src/KanbanColuna.tsx (1)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'resize' | KanbanColuna.tsx:58 | sempre | KanbanColuna.tsx:58 |


## O que mudou de lugar ou de nome (nada saiu)

| Antes | Agora |
|---|---|
| Tabela (de partida) e Kanban | Quadro (de partida), Lista, Tabela e Demandas e histórico; a escolha vai ao endereço (`?ver=`) e fica lembrada, uma para a Adaptação e outra para o Telecom |
| Kanban: seta da prioridade no cartão | menu ⋯ das três visões, "Prioridade no dia" |
| Kanban: "Iniciar em dupla ou com uma equipe" | abria a mesma janela do Iniciar; ficou só o Iniciar |
| Kanban: Concluir na OP pausada | o botão é Retomar e o Concluir está no menu ⋯, como já era na Tabela |
| Análises, demandas do setor, histórico e rodapé, embaixo da fila | visão Demandas e histórico e, como antes, embaixo da Tabela; o número da visão soma análises e demandas |
| Título e contadores | o caminho do cabeçalho, o número da aba e o resumo ao lado das filas |
| Coluna do Kanban com 10 cartões e rolagem | a coluna ocupa a altura da tela e rola por dentro; no celular, uma por vez, como antes |
| SAC veicular em tabela | Lista e detalhe, com a Tabela no botão; VER virou "Ver o relato", Obs. virou "Observação" |
| Escolha da equipe clicável só com o mouse | botão, com teclado; a leitura recusada das equipes agora também é dita ao trocar o responsável |

## Consultas, gravações e permissões

Nenhuma mudou. O código das quatro abas e do importar saiu de `ProducaoTab.tsx` para `ProducaoSacVeicular.tsx`, `ProducaoAgenda.tsx`, `ProducaoVoucher.tsx`, `ProducaoEquipes.tsx` e `ProducaoImportar.tsx`; o que a trava acusar como diferença é essa mudança de arquivo.

A trava acusa três contagens, nenhuma de consulta ou gravação: `ehOpDeGarantia` (+1, o aviso "garantia" na linha da Lista), `ehVisaoDaProducao` (nova, confere a visão do endereço) e `temSerralheria` (−1, o mesmo selo estava escrito no cartão e na linha e virou uma peça só).
