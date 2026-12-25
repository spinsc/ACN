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
| botão ou clique | Botao: Iniciar [onClick={()=>onAction('iniciar',o)}] | ProducaoTab.tsx:120 | aguardando |  |
| botão ou clique | Botao: Iniciar retrabalho [onClick={()=>onAction('iniciar_retrabalho',o)}] | ProducaoTab.tsx:121 | NÃO (aguardando) E retrabalho |  |
| botão ou clique | Botao: Retomar [onClick={()=>onAction('retomar',o)}] | ProducaoTab.tsx:122 | NÃO (aguardando) E NÃO (retrabalho) E (emProd \|\| emRetrab) && o.pausado |  |
| botão ou clique | Botao: Concluir [onClick={()=>onAction('checklist',o)}] | ProducaoTab.tsx:123 | NÃO (aguardando) E NÃO (retrabalho) E NÃO ((emProd \|\| emRetrab) && o.pausado) E emProd |  |
| botão ou clique | Botao: Concluir [onClick={()=>onAction('concluir_retrabalho',o)}] | ProducaoTab.tsx:124 | NÃO (aguardando) E NÃO (retrabalho) E NÃO ((emProd \|\| emRetrab) && o.pausado) E NÃO (emProd) E emRetrab |  |
| item de menu | 'Ver detalhes' | ProducaoTab.tsx:129 | sempre |  |
| item de menu | 'Acompanhamento' | ProducaoTab.tsx:130 | sempre |  |
| item de menu | 'Viagem desta OP' | ProducaoTab.tsx:131 | oculto=!o._viagem |  |
| item de menu | qtdAnexos ? `Anexos (${qtdAnexos})` : 'Anexos' | ProducaoTab.tsx:132 | sempre |  |
| item de menu | 'BOX do carro' | ProducaoTab.tsx:133 | oculto=!(emProd \|\| emRetrab) |  |
| item de menu | 'Pausar' | ProducaoTab.tsx:134 | oculto=!((emProd \|\| emRetrab) && !o.pausado) |  |
| item de menu | 'Concluir' | ProducaoTab.tsx:135 | oculto=!(emProd && o.pausado) |  |
| item de menu | 'Concluir' | ProducaoTab.tsx:136 | oculto=!(emRetrab && o.pausado) |  |
| item de menu | 'Editar responsável' | ProducaoTab.tsx:137 | oculto=!(emProd \|\| emRetrab) |  |
| item de menu | 'Equipe' | ProducaoTab.tsx:138 | oculto=!(emProd \|\| emRetrab) |  |
| item de menu | `Serralheria: ${rotuloStatus(st)}` | ProducaoTab.tsx:140 | temSerralheria(o) && onSerralheria |  |
| item de menu | 'Devolver ao PCP' | ProducaoTab.tsx:144 | oculto=!(aguardando \|\| emProd \|\| retrabalho \|\| emRetrab) |  |
| campo | input {`Selecionar ${o.opl}`} | ProducaoTab.tsx:152 | onToggleSelecionar |  |
| aviso ou selo | Serralheria · | ProducaoTab.tsx:165 | temSerralheria(o) |  |
| aviso ou selo | `OP mista · sua parte: ${o._instalacaoDividida.minha} · ${o._instalacaoDividida.outra} ${o._instalacaoDividid… | ProducaoTab.tsx:166 | o._instalacaoDividida |  |
| botão ou clique | Botao: Viagem · [onClick={() => onAction('viagem', o)}] | ProducaoTab.tsx:167 | o._viagem |  |
| aviso ou selo | <Selo status={o.status_geral} /> | ProducaoTab.tsx:195 | sempre |  |
| menu | menu ⋯ | ProducaoTab.tsx:207 | sempre |  |
| janela ou peça | ModalAnexos: [onClose={() => { setAnexosAberto(false); recarregarAnexos(); }}] | ProducaoTab.tsx:210 | anexosAberto |  |
| aviso ou selo | Motivo da reprovação no CQ · Auditor: — | ProducaoTab.tsx:219 | (retrabalho \|\| emRetrab) && o.obs_reprovacao_cq |  |
| mensagem | 'Selecione uma data.' | ProducaoTab.tsx:277 | se !formAg.data |  |
| mensagem | 'Erro ao agendar: ' + errAg.message | ProducaoTab.tsx:286 | se errAg |  |
| mensagem | `Não foi possível agendar a OP ${opl.opl}: ${errOpl.message}` + (desfez ? '' : '\n\nO agendamento chegou a se… | ProducaoTab.tsx:297 | se errOpl |  |
| mensagem | 'A manutenção foi agendada, mas o histórico de movimentação não foi gravado: ' + errLog.message | ProducaoTab.tsx:308 | se errLog |  |
| mensagem | 'O agendamento foi gravado, mas não foi possível avisar: ' + falhasAviso.join('; ') | ProducaoTab.tsx:311 | se falhasAviso.length |  |
| pergunta | `Cancelar agendamento de ${ag.numero_opl}?` | ProducaoTab.tsx:317 | sempre |  |
| mensagem | `Não foi possível cancelar o agendamento de ${ag.numero_opl}: ${errDel.message}` | ProducaoTab.tsx:319 | se errDel |  |
| mensagem | `O agendamento foi cancelado, mas não foi possível devolver a OP ${ag.numero_opl} para "Aguardando agendament… | ProducaoTab.tsx:322 | se volta.resultado === 'erro' |  |
| mensagem | `O agendamento foi cancelado. A OP ${ag.numero_opl} já está em outra etapa e continua onde está.` | ProducaoTab.tsx:323 | se volta.resultado === 'mudou' |  |
| aviso ou selo | Não foi possível ler os agendamentos ( ). Isso não quer dizer que não haja agendamento nem OP aguardando ; o … | ProducaoTab.tsx:376 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ProducaoTab.tsx:376 | erroLeitura |  |
| botão ou clique | Botao: AGENDAR [onClick={()=>{ setModalAgendar(o); setFormAg({ data:'', periodo:'Ma…] | ProducaoTab.tsx:398 | aguardandoNovos.length > 0 |  |
| botão ou clique | Botao: "Mês anterior" [onClick={()=>{ if(mes===0){setMes(11);setAno(a=>a-1);}else setMes(m…] | ProducaoTab.tsx:411 | sempre |  |
| botão ou clique | Botao: "Mês seguinte" [onClick={()=>{ if(mes===11){setMes(0);setAno(a=>a+1);}else setMes(m…] | ProducaoTab.tsx:413 | sempre |  |
| botão ou clique | Botao: Calendário Lista [onClick={()=>setVistaLista(!vistaLista)}] | ProducaoTab.tsx:416 | sempre |  |
| botão ou clique | Botao: Imprimir [onClick={imprimirLista}] | ProducaoTab.tsx:419 | sempre |  |
| botão ou clique | div: {ag._label+' · '+ag.chassi+' · '+ag.cliente_nome+(isSac?' [SAC '+ag.status+']':'')} [onClick={()=>{ if(!… | ProducaoTab.tsx:449 | !vistaLista |  |
| coluna | Data | ProducaoTab.tsx:475 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) |  |
| coluna | Período | ProducaoTab.tsx:476 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) |  |
| coluna | OP | ProducaoTab.tsx:477 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) |  |
| coluna | Chassi | ProducaoTab.tsx:478 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) |  |
| coluna | Cliente | ProducaoTab.tsx:479 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) |  |
| coluna | Obs. | ProducaoTab.tsx:480 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) |  |
| coluna | Ações | ProducaoTab.tsx:481 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) |  |
| aviso ou selo | <Selo familia={ag.periodo==='Manhã'?'info':'atencao'} ponto={false}> | ProducaoTab.tsx:487 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) |  |
| botão ou clique | Botao: Cancelar [onClick={()=>cancelarAgendamento(ag)}] | ProducaoTab.tsx:496 | NÃO (!vistaLista) E NÃO (agendamentos.length===0) |  |
| botão ou clique | div: Agendar Manutenção · — · — Data de recebimento do carro * Período Observações Cancelar ... Confirmar Age… | ProducaoTab.tsx:508 | modalAgendar |  |
| campo | input {formAg.data} | ProducaoTab.tsx:522 | modalAgendar |  |
| aba ou filtro | Chips {[{ id:'Manhã', rotulo:'Manhã', icone: mdiWeatherSunny }, { id:'Tarde', rotulo:'Tarde', icone: mdiWeath… | ProducaoTab.tsx:527 | modalAgendar |  |
| campo | textarea "Defeitos relatados, histórico, etc." | ProducaoTab.tsx:532 | modalAgendar |  |
| campo | ParticipantesPicker {formAg.participantes \|\| []} | ProducaoTab.tsx:536 | modalAgendar |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalAgendar(null)}] | ProducaoTab.tsx:539 | modalAgendar |  |
| botão ou clique | Botao: ... Confirmar Agendamento [onClick={confirmarAgendamento}] | ProducaoTab.tsx:540 | modalAgendar E disabled={salvando} |  |
| coluna | Código | ProducaoTab.tsx:563 | sempre |  |
| coluna | Descrição | ProducaoTab.tsx:564 | sempre |  |
| coluna | Qtd | ProducaoTab.tsx:565 | sempre |  |
| coluna | Vl. Unit. | ProducaoTab.tsx:566 | sempre |  |
| coluna | Total | ProducaoTab.tsx:567 | sempre |  |
| coluna | (sem texto) | ProducaoTab.tsx:568 | sempre |  |
| campo | input {item.codigo} | ProducaoTab.tsx:573 | sempre |  |
| campo | input "Peça / serviço..." | ProducaoTab.tsx:574 | sempre |  |
| campo | input {item.quantidade} | ProducaoTab.tsx:575 | sempre |  |
| campo | CampoMoeda {item.valor_unitario} | ProducaoTab.tsx:576 | sempre |  |
| botão ou clique | Botao: "Remover item" [onClick={()=>rem(idx)}] | ProducaoTab.tsx:578 | sempre |  |
| botão ou clique | Botao: Adicionar Item [onClick={add}] | ProducaoTab.tsx:588 | sempre |  |
| atualização periódica | intervaloVisivel(()=>load(true), 30000) | ProducaoTab.tsx:658 | sempre |  |
| mensagem | 'Informe a data!' | ProducaoTab.tsx:684 | se !provisionarForm.data_provisao |  |
| mensagem | `Não foi possível definir a data da OS ${os.numero_os}: ${erroProv.message}` | ProducaoTab.tsx:693 | se erroProv |  |
| mensagem | `Não foi possível confirmar a chegada da OS ${os.numero_os}: ${erroCheg.message}` | ProducaoTab.tsx:712 | se erroCheg |  |
| mensagem | `Não foi possível confirmar a chegada da OS ${os.numero_os}: ela mudou de etapa enquanto a janela estava aber… | ProducaoTab.tsx:713 | se !chegou?.length |  |
| mensagem | 'Adicione pelo menos um item!' | ProducaoTab.tsx:720 | se !verificacaoItens.length |  |
| mensagem | `Não foi possível enviar o orçamento da OS ${os.numero_os}: ${erroVer.message}` | ProducaoTab.tsx:730 | se erroVer |  |
| mensagem | `Não foi possível registrar a revisão do orçamento da OS ${os.numero_os}: ${erroRev.message}` | ProducaoTab.tsx:781 | se !bateu E se erroRev |  |
| mensagem | avisou ? 'Os itens não batem com o orçamento aprovado. A OS ficou pendente de revisão e o SAC foi avisado par… | ProducaoTab.tsx:784 | se !bateu |  |
| mensagem | `Não foi possível concluir a manutenção da OS ${os.numero_os}: ${erroConc.message}` | ProducaoTab.tsx:801 | se erroConc |  |
| mensagem | 'Informe o nome do técnico!' | ProducaoTab.tsx:813 | se iniciarManuModo === 'individual' E se !iniciarManuTecnico.trim() |  |
| mensagem | 'Informe os dois técnicos.' | ProducaoTab.tsx:817 | se iniciarManuModo === 'dupla' E se !iniciarManuTecnico.trim() \|\| !iniciarManuTecnico2.trim() |  |
| mensagem | 'Selecione uma equipe.' | ProducaoTab.tsx:822 | se iniciarManuModo === 'equipe' E se !iniciarManuEquipeSel |  |
| mensagem | `Não foi possível iniciar a manutenção da OS ${os.numero_os}: ${erroIniManu.message}` | ProducaoTab.tsx:829 | se erroIniManu |  |
| mensagem | 'A manutenção foi iniciada, mas a lista de responsáveis da OS não foi gravada (' + erroSeedManu.message + ').… | ProducaoTab.tsx:841 | se seedResponsaveis.length > 0 E se erroSeedManu |  |
| mensagem | 'Selecione um técnico.' | ProducaoTab.tsx:870 | se !nome.trim() |  |
| mensagem | `Não foi possível adicionar ${nome} à OS ${os.numero_os}: ${erroAdd.message}` | ProducaoTab.tsx:875 | se erroAdd |  |
| pergunta | `Remover ${membro.tecnico_nome} (${membro.papel})?` | ProducaoTab.tsx:882 | sempre |  |
| mensagem | `Não foi possível remover ${membro.tecnico_nome}: ${erroRem.message}` | ProducaoTab.tsx:884 | se erroRem |  |
| mensagem | `Não foi possível salvar a observação da OS ${modalObsProd!.numero_os}: ${erroObs.message}` | ProducaoTab.tsx:894 | se erroObs |  |
| mensagem | `Não foi possível salvar os itens da OS ${os.numero_os}: ${erroItens.message}` | ProducaoTab.tsx:906 | se erroItens |  |
| aviso ou selo | OS(s) — veículo não chegou há mais de 2 dias após data agendada! Use o botão "Remarcar" para reagendar. | ProducaoTab.tsx:921 | ordens.filter(isAtrasada).length > 0 |  |
| aviso ou selo | Não foi possível ler as OS veiculares ( ). Isso não quer dizer que não haja OS aguardando a Produção ; a list… | ProducaoTab.tsx:926 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ProducaoTab.tsx:926 | erroLeitura |  |
| botão ou clique | Botao: Atualizar [onClick={load}] | ProducaoTab.tsx:934 | sempre |  |
| coluna | Nº OS | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| coluna | Cliente | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| coluna | Veículo | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| coluna | Tipo | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| coluna | Data Prov. | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| coluna | Status | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| coluna | Ação Produção | ProducaoTab.tsx:942 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| aviso ou selo | <Tag> | ProducaoTab.tsx:952 | NÃO (loading) E NÃO (ordens.length === 0) E os.tipo_avaliacao |  |
| aviso ou selo | — | ProducaoTab.tsx:963 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| aviso ou selo | <Selo familia={STATUS_FAM_VEI[os.status!]\|\|'neutro'}> | ProducaoTab.tsx:974 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| botão ou clique | Botao: VER [onClick={()=>setModalVerOs(os)}] | ProducaoTab.tsx:989 | NÃO (loading) E NÃO (ordens.length === 0) |  |
| botão ou clique | Botao: Definir Data [onClick={()=>{ setProvisionarForm({data_provisao:'',periodo:'Manhã'…] | ProducaoTab.tsx:992 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Provisionamento' |  |
| botão ou clique | Botao: Chegou [onClick={()=>setModalConfirmarChegada(os)}] | ProducaoTab.tsx:997 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Provisionada' |  |
| botão ou clique | Botao: Remarcar [onClick={()=>{ setProvisionarForm({data_provisao:os.data_provisiona…] | ProducaoTab.tsx:999 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Provisionada' E atrasada |  |
| botão ou clique | Botao: Iniciar [onClick={()=>{ setIniciarManuTecnico(''); setIniciarManuTecnicoId(n…] | ProducaoTab.tsx:1005 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Aguardando Início' |  |
| botão ou clique | Botao: Inserir Materiais [onClick={()=>{ setVerificacaoItens(Array.isArray(os.itens_cotacao)&…] | ProducaoTab.tsx:1011 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Verificação e Orçamento' |  |
| botão ou clique | Botao: Concluir [onClick={()=>{ setModalConcluirManu(os); setConcluirManuForm({obser…] | ProducaoTab.tsx:1016 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Manutenção' |  |
| botão ou clique | Botao: EQUIPE [onClick={()=>abrirGerenciarEquipeOS(os)}] | ProducaoTab.tsx:1018 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Manutenção' |  |
| botão ou clique | Botao: Obs. [onClick={()=>{ setObsText(os.observacoes_manutencao\\|\\|''); setModa…] | ProducaoTab.tsx:1023 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Execução' |  |
| botão ou clique | Botao: Itens [onClick={()=>{ setItensExecucao(Array.isArray(os.materiais_utilizad…] | ProducaoTab.tsx:1025 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Execução' |  |
| botão ou clique | Botao: Concluir [onClick={()=>{ setModalConcluirManu(os); setConcluirManuForm({obser…] | ProducaoTab.tsx:1027 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Execução' |  |
| botão ou clique | Botao: EQUIPE [onClick={()=>abrirGerenciarEquipeOS(os)}] | ProducaoTab.tsx:1029 | NÃO (loading) E NÃO (ordens.length === 0) E os.status === 'Em Execução' |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1048 | modalProvisionar |  |
| aviso ou selo | Data anterior: T12:00 pt-BR ( ) | ProducaoTab.tsx:1056 | modalProvisionar E modalProvisionar.data_provisionamento |  |
| campo | input {provisionarForm.data_provisao} | ProducaoTab.tsx:1063 | modalProvisionar |  |
| aba ou filtro | Chips {[{ id:'Manhã', rotulo:'Manhã', icone: mdiWeatherSunny }, { id:'Tarde', rotulo:'Tarde', icone: mdiWeath… | ProducaoTab.tsx:1069 | modalProvisionar |  |
| botão ou clique | Botao: Confirmar [onClick={salvarProvisionamento}] | ProducaoTab.tsx:1074 | modalProvisionar |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalProvisionar(null)}] | ProducaoTab.tsx:1075 | modalProvisionar |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1083 | modalConfirmarChegada |  |
| aviso ou selo | Data prevista: T12:00 pt-BR ( ) | ProducaoTab.tsx:1091 | modalConfirmarChegada E modalConfirmarChegada.data_provisionamento |  |
| aviso ou selo | Próximo status: Aguardando Início Verificação e Orçamento (OS sem cobrança: não tem orçamento nem aprovação d… | ProducaoTab.tsx:1096 | modalConfirmarChegada |  |
| botão ou clique | Botao: Confirmar Chegada [onClick={confirmarChegada}] | ProducaoTab.tsx:1101 | modalConfirmarChegada |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalConfirmarChegada(null)}] | ProducaoTab.tsx:1102 | modalConfirmarChegada |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1110 | modalVerificacao |  |
| aviso ou selo | Ao enviar, a OS aguardará aprovação do SAC/Cliente antes de iniciar manutenção. | ProducaoTab.tsx:1119 | modalVerificacao |  |
| botão ou clique | Botao: Enviar para Aprovação [onClick={enviarVerificacao}] | ProducaoTab.tsx:1124 | modalVerificacao |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalVerificacao(null)}] | ProducaoTab.tsx:1125 | modalVerificacao |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1133 | modalObsProd |  |
| campo | textarea "Descreva o andamento, peças utilizadas, observações técnicas..." | ProducaoTab.tsx:1144 | modalObsProd |  |
| botão ou clique | Botao: Salvar [onClick={salvarObsProducao}] | ProducaoTab.tsx:1150 | modalObsProd |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalObsProd(null)}] | ProducaoTab.tsx:1151 | modalObsProd |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1159 | modalVerOs |  |
| aviso ou selo | <Tag> | ProducaoTab.tsx:1166 | modalVerOs E modalVerOs.tipo_avaliacao |  |
| aviso ou selo | <Selo familia={STATUS_FAM_VEI[modalVerOs.status!]\|\|'neutro'}> | ProducaoTab.tsx:1167 | modalVerOs |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalVerOs(null)}] | ProducaoTab.tsx:1202 | modalVerOs |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1210 | modalIniciarManu |  |
| aviso ou selo | A contagem do KPI de manutenção inicia ao confirmar. | ProducaoTab.tsx:1220 | modalIniciarManu |  |
| aba ou filtro | Chips {MODOS_EXECUCAO} | ProducaoTab.tsx:1226 | modalIniciarManu |  |
| campo | ColaboradorSelect "Selecione o técnico responsável" | ProducaoTab.tsx:1232 | modalIniciarManu E iniciarManuModo === 'individual' |  |
| campo | ColaboradorSelect "Selecione o head line" | ProducaoTab.tsx:1244 | modalIniciarManu E iniciarManuModo === 'dupla' |  |
| campo | ColaboradorSelect "Selecione o auxiliar" | ProducaoTab.tsx:1251 | modalIniciarManu E iniciarManuModo === 'dupla' |  |
| aviso ou selo | Não foi possível ler as equipes ( ). Isso não quer dizer que não haja equipe cadastrada. | ProducaoTab.tsx:1264 | modalIniciarManu E iniciarManuModo === 'equipe' E equipesManu.length === 0 E erroEquipesManu |  |
| botão ou clique | Botao: Tentar de novo [onClick={fetchEquipesManu}] | ProducaoTab.tsx:1264 | modalIniciarManu E iniciarManuModo === 'equipe' E equipesManu.length === 0 E erroEquipesManu |  |
| botão ou clique | div: Head: + membros [onClick={()=>setIniciarManuEquipeSel(eq)}] | ProducaoTab.tsx:1269 | modalIniciarManu E iniciarManuModo === 'equipe' E NÃO (equipesManu.length === 0) |  |
| botão ou clique | Botao: Iniciar Manutenção [onClick={iniciarManutencao}] | ProducaoTab.tsx:1283 | modalIniciarManu |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalIniciarManu(null)}] | ProducaoTab.tsx:1284 | modalIniciarManu |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1292 | modalGerenciarEquipeOS |  |
| aviso ou selo | Não foi possível ler a equipe desta OS ( ). Os "Nenhum ... ainda" abaixo não são confiáveis. | ProducaoTab.tsx:1303 | modalGerenciarEquipeOS E erroEquipeOS |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarEquipeAtualOS(modalGerenciarEquipeOS)}] | ProducaoTab.tsx:1303 | modalGerenciarEquipeOS E erroEquipeOS |  |
| botão ou clique | Botao: "Excluir" [onClick={()=>removerMembroEquipeOS(m)}] | ProducaoTab.tsx:1316 | modalGerenciarEquipeOS E NÃO (equipeAtualOS.filter(m=>m.papel==='responsavel').length === 0) |  |
| campo | ColaboradorSelect "Adicionar responsável..." | ProducaoTab.tsx:1322 | modalGerenciarEquipeOS |  |
| botão ou clique | Botao: Add [onClick={()=>adicionarMembroEquipeOS('responsavel')}] | ProducaoTab.tsx:1325 | modalGerenciarEquipeOS |  |
| botão ou clique | Botao: "Excluir" [onClick={()=>removerMembroEquipeOS(m)}] | ProducaoTab.tsx:1336 | modalGerenciarEquipeOS E NÃO (equipeAtualOS.filter(m=>m.papel==='apoio').length === 0) |  |
| campo | ColaboradorSelect "Adicionar apoio..." | ProducaoTab.tsx:1342 | modalGerenciarEquipeOS |  |
| botão ou clique | Botao: Add [onClick={()=>adicionarMembroEquipeOS('apoio')}] | ProducaoTab.tsx:1345 | modalGerenciarEquipeOS |  |
| botão ou clique | Botao: Fechar [onClick={()=>setModalGerenciarEquipeOS(null)}] | ProducaoTab.tsx:1349 | modalGerenciarEquipeOS |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1357 | modalConcluirManu |  |
| campo | textarea {concluirManuForm.observacoes} | ProducaoTab.tsx:1371 | modalConcluirManu |  |
| botão ou clique | Botao: CONCLUIR MANUTENÇÃO [onClick={salvarConclusao}] | ProducaoTab.tsx:1377 | modalConcluirManu |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalConcluirManu(null)}] | ProducaoTab.tsx:1378 | modalConcluirManu |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1386 | modalItensExecucao |  |
| aviso ou selo | Revise os itens do orçamento: remova os não executados (×) e adicione extras. O SAC visualizará as alterações. | ProducaoTab.tsx:1393 | modalItensExecucao |  |
| botão ou clique | Botao: Salvar Itens [onClick={salvarItensExecucao}] | ProducaoTab.tsx:1400 | modalItensExecucao |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalItensExecucao(null)}] | ProducaoTab.tsx:1401 | modalItensExecucao |  |
| coluna | Placa / Chassi | ProducaoTab.tsx:1443 | sempre |  |
| coluna | Modelo | ProducaoTab.tsx:1444 | sempre |  |
| coluna | Valor do Serviço (R$) | ProducaoTab.tsx:1445 | sempre |  |
| coluna | (sem texto) | ProducaoTab.tsx:1446 | sempre |  |
| campo | input "Ex: ABC-1234" | ProducaoTab.tsx:1452 | sempre |  |
| campo | input "Ex: Fiat Strada 2023" | ProducaoTab.tsx:1456 | sempre |  |
| campo | CampoMoeda "0,00" | ProducaoTab.tsx:1460 | sempre |  |
| botão ou clique | Botao: "Remover linha" [onClick={()=>rem(idx)}] | ProducaoTab.tsx:1464 | sempre |  |
| botão ou clique | Botao: Adicionar Veículo [onClick={add}] | ProducaoTab.tsx:1479 | sempre |  |
| mensagem | error.code === '23505' ? 'Tipo já existe!' : error.message | ProducaoTab.tsx:1522 | se error |  |
| pergunta | 'Remover este tipo de serviço?' | ProducaoTab.tsx:1529 | sempre |  |
| mensagem | 'Não foi possível remover o tipo de serviço: ' + error.message | ProducaoTab.tsx:1531 | se error |  |
| mensagem | 'Informe ao menos o Tipo de Serviço e Nº PV/OP!' | ProducaoTab.tsx:1547 | se !form.tipo_servico \|\| !form.numero_pvop |  |
| mensagem | 'Erro ao salvar: ' + error.message | ProducaoTab.tsx:1561 | se error |  |
| pergunta | 'Excluir este voucher?' | ProducaoTab.tsx:1568 | sempre |  |
| mensagem | 'Não foi possível excluir o voucher: ' + error.message | ProducaoTab.tsx:1570 | se error |  |
| aviso ou selo | Não foi possível ler os tipos de serviço ( ). A lista de tipos abaixo pode estar vazia ou incompleta por isso. | ProducaoTab.tsx:1674 | erroTipos |  |
| botão ou clique | Botao: Tentar de novo [onClick={loadTipos}] | ProducaoTab.tsx:1674 | erroTipos |  |
| aviso ou selo | Não foi possível ler os vouchers ( ). Isso não quer dizer que não haja voucher emitido ; a lista abaixo é a d… | ProducaoTab.tsx:1679 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={load}] | ProducaoTab.tsx:1679 | erroLeitura |  |
| campo | select {form.tipo_servico} | ProducaoTab.tsx:1694 | sempre |  |
| botão ou clique | Botao: "Gerenciar tipos de serviço" [onClick={()=>setAddingTipo(a=>!a)}] | ProducaoTab.tsx:1701 | sempre |  |
| botão ou clique | Botao: "Remover tipo" [onClick={()=>excluirTipo(t.id)}] | ProducaoTab.tsx:1716 | addingTipo E tiposServico.length > 0 |  |
| campo | input "Nome do novo tipo..." | ProducaoTab.tsx:1722 | addingTipo |  |
| botão ou clique | Botao: ... Salvar [onClick={salvarTipo}] | ProducaoTab.tsx:1726 | addingTipo E disabled={salvandoTipo\|\|!novoTipo.trim()} |  |
| campo | input "Ex: PV-2024-001" | ProducaoTab.tsx:1735 | sempre |  |
| campo | input {form.data_servico} | ProducaoTab.tsx:1740 | sempre |  |
| campo | input "Nome do prestador..." | ProducaoTab.tsx:1745 | sempre |  |
| campo | input "Nome do autorizador..." | ProducaoTab.tsx:1750 | sempre |  |
| botão ou clique | Botao: Salvando... Salvar Voucher [onClick={salvar}] | ProducaoTab.tsx:1762 | disabled={salvando} |  |
| botão ou clique | Botao: Limpar [onClick={()=>setForm({ ...VOUCHER_VAZIO, itens:[{ ...ITEM_VOUCHER_V…] | ProducaoTab.tsx:1765 | sempre |  |
| botão ou clique | Botao: "Atualizar" [onClick={load}] | ProducaoTab.tsx:1776 | sempre |  |
| coluna | Nº PV/OP | ProducaoTab.tsx:1784 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| coluna | Tipo | ProducaoTab.tsx:1784 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| coluna | Veículos | ProducaoTab.tsx:1784 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| coluna | Valor Total | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| coluna | Data | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| coluna | Prestador | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| coluna | Autorizado por | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| coluna | Ações | ProducaoTab.tsx:1785 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| botão ou clique | Botao: Imprimir [onClick={()=>imprimirVoucher(v)}] | ProducaoTab.tsx:1810 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| impressão ou planilha | imprimirVoucher | ProducaoTab.tsx:1810 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| botão ou clique | Botao: "Excluir" [onClick={()=>excluir(v.id)}] | ProducaoTab.tsx:1811 | NÃO (loading) E NÃO (vouchers.length === 0) |  |
| mensagem | 'Informe nome da equipe e Head Line.' | ProducaoTab.tsx:1866 | se !form.nome.trim() \|\| !form.head_line_nome.trim() |  |
| mensagem | `Não foi possível salvar a equipe: ${error.message}` | ProducaoTab.tsx:1878 | se error |  |
| pergunta | `Excluir equipe "${eq.nome}"?` | ProducaoTab.tsx:1883 | sempre |  |
| mensagem | `Não foi possível excluir a equipe "${eq.nome}": ${error.message}` | ProducaoTab.tsx:1885 | se error |  |
| botão ou clique | Botao: Nova Equipe [onClick={abrirNova}] | ProducaoTab.tsx:1904 | sempre |  |
| aviso ou selo | Não foi possível ler as equipes ( ). Isso não quer dizer que não haja equipe cadastrada ; a lista abaixo é a … | ProducaoTab.tsx:1908 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ProducaoTab.tsx:1908 | erroLeitura |  |
| botão ou clique | Botao: Editar [onClick={() => abrirEditar(eq)}] | ProducaoTab.tsx:1934 | NÃO (equipes.length === 0) |  |
| botão ou clique | Botao: "Excluir" [onClick={() => excluir(eq)}] | ProducaoTab.tsx:1935 | NÃO (equipes.length === 0) |  |
| janela | "modal-overlay" | ProducaoTab.tsx:1944 | modal |  |
| campo | input "Ex: Equipe Alpha" | ProducaoTab.tsx:1952 | modal |  |
| campo | ColaboradorSelect "Selecione o técnico líder" | ProducaoTab.tsx:1959 | modal |  |
| campo | ColaboradorSelect "Adicionar técnico..." | ProducaoTab.tsx:1969 | modal |  |
| botão ou clique | Botao: Adicionar [onClick={addMembro}] | ProducaoTab.tsx:1974 | modal |  |
| botão ou clique | Botao: "Remover membro" [onClick={() => remMembro(m.nome)}] | ProducaoTab.tsx:1982 | modal E form.membros.length > 0 |  |
| botão ou clique | Botao: Salvando... nova Criar Equipe Salvar Alterações [onClick={salvar}] | ProducaoTab.tsx:1989 | modal E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setModal(null)}] | ProducaoTab.tsx:1992 | modal |  |
| botão ou clique | div: Importar Técnicos/Equipes — Seleção Seleção unidade(s) Seleção selecionada(s) neste lote . Cole do Excel… | ProducaoTab.tsx:2122 | sempre |  |
| campo | textarea {'Ex:\n9BW1234567890\tJUNIOR\nABC1D23\tHead Line Tiago\n9BW...\tFELIPE + JONATAN'} | ProducaoTab.tsx:2135 | sempre |  |
| coluna | OP destino | ProducaoTab.tsx:2149 | texto.trim() && !resultado E plano.length > 0 |  |
| coluna | Responsável | ProducaoTab.tsx:2150 | texto.trim() && !resultado E plano.length > 0 |  |
| coluna | Modo | ProducaoTab.tsx:2151 | texto.trim() && !resultado E plano.length > 0 |  |
| aviso ou selo | equipe Equipe dupla Dupla Individual | ProducaoTab.tsx:2160 | texto.trim() && !resultado E plano.length > 0 |  |
| aviso ou selo | unidade(s) atualizada(s) `, ${resultado.falhas} falha(s)` . | ProducaoTab.tsx:2179 | resultado |  |
| aviso ou selo | O lote parou na primeira OP que não gravou ( ). OP(s) não foram tentadas e continuam como estavam. | ProducaoTab.tsx:2184 | resultado && resultado.falhas > 0 |  |
| aviso ou selo | Atualizadas, mas com pendência: · . Use "Equipe" no menu da OP para conferir. | ProducaoTab.tsx:2189 | resultado && resultado.pendencias?.length > 0 |  |
| botão ou clique | Botao: Aplicando... `Confirmar e aplicar (${plano.length})` [onClick={confirmar}] | ProducaoTab.tsx:2197 | texto.trim() && !resultado E disabled={salvando \|\| plano.length === 0} |  |
| botão ou clique | Botao: Fechar Cancelar [onClick={onClose}] | ProducaoTab.tsx:2201 | sempre |  |
| pergunta | 'Prioridade de ' + opl.opl + ' no dia ' + dia + ':' + '\n\n' + 'Menor numero vem primeiro (1 = primeira). Dei… | ProducaoTab.tsx:2234 | sempre |  |
| mensagem | 'Informe um numero de 1 a 99, ou deixe vazio.' | ProducaoTab.tsx:2243 | se limpo !== '' E se !Number.isFinite(valor) \|\| valor < 1 \|\| valor > 99 |  |
| mensagem | 'Não foi possível gravar a prioridade: ' + error.message | ProducaoTab.tsx:2246 | se error |  |
| chega de fora | pend = window.__acnDeepLink | ProducaoTab.tsx:2298 | sempre |  |
| chega de fora | window.__acnDeepLink = null | ProducaoTab.tsx:2300 | sempre |  |
| chega de fora | 'acn:abrir-registro' | ProducaoTab.tsx:2307 | sempre |  |
| atualização periódica | intervaloVisivel(()=>fetchAll(true), 30000) | ProducaoTab.tsx:2314 | sempre |  |
| mensagem | `Não foi possível ${pausar ? 'pausar' : 'retomar'} a parte do ${setorDaTela} da OP ${opl.opl}: ${error.messag… | ProducaoTab.tsx:2388 | se opl._statusReal E se error |  |
| mensagem | recado | ProducaoTab.tsx:2391 | se recado |  |
| mensagem | erroBox | ProducaoTab.tsx:2401 | se erroBox |  |
| mensagem | 'Informe os dois técnicos.' | ProducaoTab.tsx:2413 | se modoExecucao === 'dupla' E se !respNome \|\| !respNome2 |  |
| mensagem | 'Selecione uma equipe.' | ProducaoTab.tsx:2419 | se modoExecucao === 'equipe' E se !equipeSel |  |
| mensagem | `Não foi possível iniciar a produção da OP ${opl.opl}: ${erroIni.message}` | ProducaoTab.tsx:2440 | se erroIni |  |
| mensagem | 'A produção foi iniciada, mas a lista de responsáveis da OP não foi gravada (' + erroSeed.message + '). Use "… | ProducaoTab.tsx:2457 | se seedResponsaveis.length > 0 E se erroSeed |  |
| mensagem | 'A produção foi iniciada, mas o histórico de movimentação não foi gravado: ' + erroLog.message | ProducaoTab.tsx:2465 | se erroLog |  |
| mensagem | 'Nenhuma das OPs selecionadas está "Aguardando Início Produção".' | ProducaoTab.tsx:2480 | se alvos.length === 0 |  |
| pergunta | `Iniciar produção de ${alvos.length} OP(s) selecionada(s)? Você atribui o técnico/equipe depois, na mesma sel… | ProducaoTab.tsx:2482 | sempre |  |
| mensagem | `Não foi possível iniciar a OP ${opl.opl}: ${erroLote.message}\n\nO lote parou aqui: ${iniciadas} OP(s) foram… | ProducaoTab.tsx:2490 | se erroLote |  |
| mensagem | 'Nenhuma das OPs selecionadas está "Em Produção".' | ProducaoTab.tsx:2508 | se alvos.length === 0 |  |
| pergunta | `Concluir a produção de ${alvos.length} OP(s) selecionada(s)?` | ProducaoTab.tsx:2509 | sempre |  |
| mensagem | `O lote parou na OP ${opl.opl}: ${liberadas} OP(s) foram concluídas e as demais continuam como estavam.` | ProducaoTab.tsx:2514 | se !await liberarChecklist(opl) E se liberadas < alvos.length |  |
| mensagem | 'Informe o técnico.' | ProducaoTab.tsx:2529 | se editModo === 'individual' E se !editResp1Nome |  |
| mensagem | 'Informe os dois técnicos.' | ProducaoTab.tsx:2534 | se editModo === 'dupla' E se !editResp1Nome \|\| !editResp2Nome |  |
| mensagem | 'Selecione uma equipe.' | ProducaoTab.tsx:2540 | se editModo === 'equipe' E se !editEquipeSel |  |
| mensagem | 'Não foi possível alterar o responsável: ' + erroResp.message | ProducaoTab.tsx:2549 | se erroResp |  |
| mensagem | `Não dá para concluir esta OP agora. ${frasePendenciasNaoLidas(falhas)}` | ProducaoTab.tsx:2572 | se falhas?.length |  |
| mensagem | `Não dá para concluir esta OP: ${abertas.length} pendência(s) de fabricação/compra ainda não fecharam.\n\n${a… | ProducaoTab.tsx:2578 | se abertas.length |  |
| mensagem | `Não foi possível registrar a parte do ${setorDaTela} da OP ${opl.opl}: ${erroParte?.message \|\| 'sem respos… | ProducaoTab.tsx:2588 | se ehInstalacaoDividida(opl) && opl.status_geral === 'Em Producao' E se erroParte \|\| !partes |  |
| mensagem | `Parte do ${setorDaTela} registrada. A OP ${opl.opl} sai da sua fila e espera a parte do ${outro}; ela segue … | ProducaoTab.tsx:2599 | se ehInstalacaoDividida(opl) && opl.status_geral === 'Em Producao' E se !instalacao[outro]?.concluida_em |  |
| mensagem | `Não foi possível concluir a OP ${opl.opl}: ${erroChk.message}` | ProducaoTab.tsx:2618 | se erroChk |  |
| mensagem | `Não foi possível concluir a OP ${opl.opl}: ela mudou de etapa desde que a lista foi lida. Nada foi gravado.` | ProducaoTab.tsx:2619 | se !gravada?.length |  |
| mensagem | `Não foi possível iniciar o retrabalho da OP ${opl.opl}: ${erroRet.message}` | ProducaoTab.tsx:2638 | se erroRet |  |
| pergunta | `Concluir o retrabalho da OP ${opl?.opl \|\| ''}? Ela ${oQueVemDepoisDaProducao(statusNovo)}.` | ProducaoTab.tsx:2652 | sempre |  |
| mensagem | `Não foi possível concluir o retrabalho da OP ${opl.opl}: ${erroRet.message}` | ProducaoTab.tsx:2662 | se erroRet |  |
| pergunta | `Concluir a produção da OP ${opl.opl}? Ela segue para a próxima etapa e não volta por esta tela. Confira o ca… | ProducaoTab.tsx:2680 | se tipo === 'checklist' |  |
| link e endereço | useAbaNoEndereco({ tela: doTelecom ? '' : 'producao' }) | ProducaoTab.tsx:2702 | sempre |  |
| pergunta | `Concluir a serralheria da OP ${opl.opl}?\n\n` + `Como esta venda é "fabricação serralheria com envio", a OP … | ProducaoTab.tsx:2762 | vaiAdaptar |  |
| mensagem | `Não foi possível atualizar a serralheria da OP ${opl.opl}: ${erroSerr.message}` | ProducaoTab.tsx:2779 | se erroSerr |  |
| aba ou filtro | Chips {[{ id:'tabela', rotulo:'Tabela', icone: mdiTableLarge }, { id:'kanban', rotulo:'Kanban', icone: mdiVie… | ProducaoTab.tsx:2841 | abaProducao === 'producao' |  |
| aba ou filtro | Abas {[ { id:'producao', rotulo:'Produção', icone: mdiCogOutline }, { id:'veicular', rotulo:'SAC veicular', i… | ProducaoTab.tsx:2845 | NÃO (doTelecom) |  |
| aviso ou selo | Não foi possível ler as OPs da Produção ( ). Isso não quer dizer que não haja OP na fila ; a lista abaixo é a… | ProducaoTab.tsx:2861 | abaProducao === 'producao' E erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | ProducaoTab.tsx:2861 | abaProducao === 'producao' E erroLeitura |  |
| aviso ou selo | 1 OP mista tem OPs mistas têm a parte de rádio (Telecom) adaptação concluída e espera esperam a outra parte p… | ProducaoTab.tsx:2866 | abaProducao === 'producao' E esperandoOutroSetor.length > 0 |  |
| aviso ou selo | 1 OP de Adaptação externa espera OPs de Adaptação externa esperam a aprovação da viagem para chegar em aqui: … | ProducaoTab.tsx:2871 | abaProducao === 'producao' E esperandoViagem.length > 0 |  |
| aviso ou selo | OP(s) reprovada(s) pelo CQ — aguardando ou em retrabalho. O motivo está nas linhas com filete vermelho. | ProducaoTab.tsx:2877 | abaProducao === 'producao' E emRetrabalho.length > 0 |  |
| botão ou clique | Botao: Ver OP [onClick={() => handleAction('ver', emRetrabalho[0])}] | ProducaoTab.tsx:2877 | abaProducao === 'producao' E emRetrabalho.length > 0 |  |
| aviso ou selo | OP(s) em produção com autorização do Marketing — momento ideal para registro. Avise o Marketing para agendar … | ProducaoTab.tsx:2884 | abaProducao === 'producao' E qtdMkt > 0 |  |
| campo | input "OP, chassi ou cliente" | ProducaoTab.tsx:2891 | abaProducao === 'producao' |  |
| campo | select "Status" | ProducaoTab.tsx:2893 | abaProducao === 'producao' |  |
| campo | select "Técnico / Equipe" | ProducaoTab.tsx:2898 | abaProducao === 'producao' |  |
| botão ou clique | Botao: Mais filtros [onClick={() => setMaisFiltros(v => !v)}] | ProducaoTab.tsx:2902 | abaProducao === 'producao' |  |
| botão ou clique | Botao: Limpar filtros [onClick={limparFiltros}] | ProducaoTab.tsx:2904 | abaProducao === 'producao' E filtrosAtivos |  |
| aba ou filtro | Chips {([ ['adaptacao', 'Adaptação', 'Veículos adaptados aqui ou pela nossa equipe no local'], ['fabricacao',… | ProducaoTab.tsx:2908 | abaProducao === 'producao' E !doTelecom |  |
| campo | input "Nome do cliente..." | ProducaoTab.tsx:2920 | abaProducao === 'producao' E maisFiltros |  |
| campo | input "prod-f-de" | ProducaoTab.tsx:2922 | abaProducao === 'producao' E maisFiltros |  |
| campo | input "prod-f-ate" | ProducaoTab.tsx:2924 | abaProducao === 'producao' E maisFiltros |  |
| coluna | (sem texto) | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| coluna | OP | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| coluna | Veículo e cliente | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| coluna | Entrega | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| coluna | Responsável | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| coluna | Status | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| coluna | Ações | ProducaoTab.tsx:2944 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| campo | input | ProducaoTab.tsx:2978 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| aviso ou selo | aguardando início | ProducaoTab.tsx:2993 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) E qtdAguardando > 0 |  |
| aviso ou selo | em produção | ProducaoTab.tsx:2994 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) E qtdEmProducao > 0 |  |
| aviso ou selo | em retrabalho | ProducaoTab.tsx:2995 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) E qtdRetrabalho > 0 |  |
| botão ou clique | Botao: Ocultar unidades Ver unidades [onClick={()=>setLotesExpandidos(prev => ({...prev, [grupo.base]: !p…] | ProducaoTab.tsx:3000 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| menu | menu ⋯ | ProducaoTab.tsx:3004 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| item de menu | 'Importar técnicos/equipes' | ProducaoTab.tsx:3004 | abaProducao === 'producao' E NÃO (loading) E NÃO (oplsFiltradas.length === 0) |  |
| janela | "modal-overlay" | ProducaoTab.tsx:3031 | abaProducao === 'producao' E modalIniciar |  |
| aviso ou selo | OP liberada para divulgacao pelo Marketing. Avise o MKT. | ProducaoTab.tsx:3042 | abaProducao === 'producao' E modalIniciar E modalIniciar.liberado_divulgacao |  |
| aba ou filtro | Chips {MODOS_EXECUCAO} | ProducaoTab.tsx:3050 | abaProducao === 'producao' E modalIniciar |  |
| campo | ColaboradorSelect "Selecione o técnico" | ProducaoTab.tsx:3057 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'individual' |  |
| campo | ColaboradorSelect "Selecione o 1º técnico" | ProducaoTab.tsx:3069 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'dupla' |  |
| campo | ColaboradorSelect "Selecione o 2º técnico" | ProducaoTab.tsx:3076 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'dupla' |  |
| aviso ou selo | Não foi possível ler as equipes ( ). | ProducaoTab.tsx:3088 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'equipe' E erroEquipes |  |
| botão ou clique | Botao: Tentar de novo [onClick={fetchEquipes}] | ProducaoTab.tsx:3088 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'equipe' E erroEquipes |  |
| botão ou clique | div: Head: + membros [onClick={()=>setEquipeSel(eq)}] | ProducaoTab.tsx:3094 | abaProducao === 'producao' E modalIniciar E modoExecucao === 'equipe' E NÃO (equipes.length === 0) |  |
| botão ou clique | Botao: Cancelar [onClick={()=>{ setModalIniciar(null); setBoxesIniciar([]); }}] | ProducaoTab.tsx:3113 | abaProducao === 'producao' E modalIniciar |  |
| botão ou clique | Botao: Iniciar produção [onClick={iniciarProducao}] | ProducaoTab.tsx:3114 | abaProducao === 'producao' E modalIniciar |  |
| janela ou peça | ModalBoxDaOp: [onClose={()=>setModalBox(null)}] | ProducaoTab.tsx:3121 | abaProducao === 'producao' E modalBox |  |
| janela | "modal-overlay" | ProducaoTab.tsx:3125 | abaProducao === 'producao' E modalEditResp |  |
| aba ou filtro | Chips {MODOS_EXECUCAO} | ProducaoTab.tsx:3139 | abaProducao === 'producao' E modalEditResp |  |
| campo | ColaboradorSelect "Selecione o técnico" | ProducaoTab.tsx:3145 | abaProducao === 'producao' E modalEditResp E editModo === 'individual' |  |
| campo | ColaboradorSelect "Selecione o 1º técnico" | ProducaoTab.tsx:3155 | abaProducao === 'producao' E modalEditResp E editModo === 'dupla' |  |
| campo | ColaboradorSelect "Selecione o 2º técnico" | ProducaoTab.tsx:3162 | abaProducao === 'producao' E modalEditResp E editModo === 'dupla' |  |
| botão ou clique | div: Head: [onClick={()=>setEditEquipeSel(eq)}] | ProducaoTab.tsx:3177 | abaProducao === 'producao' E modalEditResp E editModo === 'equipe' E NÃO (equipes.length === 0) |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalEditResp(null)}] | ProducaoTab.tsx:3188 | abaProducao === 'producao' E modalEditResp |  |
| botão ou clique | Botao: Salvar alteração [onClick={editarResponsavel}] | ProducaoTab.tsx:3189 | abaProducao === 'producao' E modalEditResp |  |
| janela ou peça | OplDetalheModal: [onClose={()=>setModalVerOpl(null)}] | ProducaoTab.tsx:3205 | abaProducao === 'producao' E modalVerOpl |  |
| janela ou peça | ModalImportarTecnicosEquipe: [onClose={()=>setModalImportarLoteProducao(null)}] | ProducaoTab.tsx:3208 | abaProducao === 'producao' E modalImportarLoteProducao |  |
| botão ou clique | Botao: Atribuir técnicos/equipes [onClick={()=>setModalImportarLoteProducao({base:'Seleção', irmaos: …] | ProducaoTab.tsx:3224 | abaProducao === 'producao' E selecionados.size > 0 |  |
| botão ou clique | Botao: Aplicando... Concluir em lote [onClick={liberarChecklistEmLote}] | ProducaoTab.tsx:3228 | abaProducao === 'producao' E selecionados.size > 0 E disabled={aplicandoIniciarLote} |  |
| botão ou clique | Botao: Aplicando... Iniciar produção em lote [onClick={iniciarProducaoEmLote}] | ProducaoTab.tsx:3231 | abaProducao === 'producao' E selecionados.size > 0 E disabled={aplicandoIniciarLote} |  |
| botão ou clique | Botao: Limpar seleção [onClick={()=>setSelecionados(new Set())}] | ProducaoTab.tsx:3234 | abaProducao === 'producao' E selecionados.size > 0 |  |
| janela ou peça | ModalDevolverOp: [onClose={() => setModalDevolver(null)}] | ProducaoTab.tsx:3240 | abaProducao === 'producao' E modalDevolver |  |
| janela ou peça | OplAcompModal: [onClose={() => setModalAcomp(null)}] | ProducaoTab.tsx:3246 | abaProducao === 'producao' E modalAcomp |  |

## src/ProducaoKanban.tsx (17)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | º | ProducaoKanban.tsx:104 | o.prioridade_dia != null |  |
| aviso ou selo | Serralheria | ProducaoKanban.tsx:105 | temSerralheria(o) |  |
| botão ou clique | Botao: Viagem · [onClick={() => onAction('viagem', o)}] | ProducaoKanban.tsx:106 | o._viagem |  |
| aviso ou selo | <Selo status={o.status_geral} /> | ProducaoKanban.tsx:115 | sempre |  |
| aviso ou selo | Sem responsável | ProducaoKanban.tsx:118 | semDono |  |
| botão ou clique | Botao: "Definir prioridade no dia" [onClick={() => onPrioridade(o)}] | ProducaoKanban.tsx:127 | sempre |  |
| botão ou clique | Botao: "Dar um recado sobre esta OP" [onClick={() => onAction('acomp', o)}] | ProducaoKanban.tsx:131 | sempre |  |
| botão ou clique | Botao: "Iniciar em dupla ou com uma equipe" [onClick={() => onAction('iniciar_opcoes', o)}] | ProducaoKanban.tsx:134 | o.status_geral === 'Aguardando Inicio Producao' |  |
| botão ou clique | Botao: Iniciar [onClick={() => onAction('iniciar', o)}] | ProducaoKanban.tsx:136 | o.status_geral === 'Aguardando Inicio Producao' |  |
| botão ou clique | Botao: Concluir [onClick={() => onAction('checklist', o)}] | ProducaoKanban.tsx:140 | emProd |  |
| aviso ou selo | Lote · unidades | ProducaoKanban.tsx:162 | sempre |  |
| aviso ou selo | aguardando início | ProducaoKanban.tsx:170 | qtdAguardando > 0 |  |
| aviso ou selo | em produção | ProducaoKanban.tsx:171 | qtdEmProd > 0 |  |
| aviso ou selo | em retrabalho | ProducaoKanban.tsx:172 | qtdRetrab > 0 |  |
| aviso ou selo | sem responsável | ProducaoKanban.tsx:173 | qtdSemDono > 0 |  |
| botão ou clique | Botao: "Importar técnicos/equipes para as unidades do lote" [onClick={() => onImportarLote(g)}] | ProducaoKanban.tsx:181 | onImportarLote |  |
| botão ou clique | Botao: Ocultar `Ver ${g.irmaos.length} unidades` [onClick={() => setLotesAbertos(p => ({ ...p, [chave]: !p[ch… | ProducaoKanban.tsx:184 | sempre |  |

## src/PausaWidget.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | setInterval(() => tick(x => x + 1), 1000) | PausaWidget.tsx:32 | sempre |  |
| botão ou clique | Botao: Retomar [onClick={onRetomar}] | PausaWidget.tsx:53 | pausado |  |
| botão ou clique | Botao: Pausar [onClick={onPausar}] | PausaWidget.tsx:54 | NÃO (pausado) |  |

## src/BoxesDaOp.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | SelectMultiplo "Escolha o BOX…" | BoxesDaOp.tsx:23 | sempre |  |
| aviso ou selo | `${c.box} já tem a OP ${c.ops.join(', ')}` ; . Confirme se é isso mesmo antes de salvar. | BoxesDaOp.tsx:28 | conflitos.length > 0 |  |
| janela | "modal-overlay" | BoxesDaOp.tsx:67 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | BoxesDaOp.tsx:71 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | BoxesDaOp.tsx:79 | erro |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | BoxesDaOp.tsx:83 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar BOX [onClick={salvar}] | BoxesDaOp.tsx:84 | disabled={ocupado} |  |

## src/KanbanColuna.tsx (1)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'resize' | KanbanColuna.tsx:58 | sempre |  |

