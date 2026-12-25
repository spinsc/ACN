# Inventário: etapa 2b, fatia 2 (análises e agenda do setor)

Feito sobre `origin/main` ab019a0b. Linhas da versão no ar.

**Só desta tela:** `AnaliseWidget.tsx`, `AgendaWidget.tsx`.
**Também usados fora (não mudam para as outras telas):** `AgendaAnexos.tsx` (Calendário), `MencaoTextarea.tsx`, `Participantes.tsx`, `ArquivoPrivadoTela.tsx`, `Interface.tsx`, `Feedback.tsx`, `banco/index.ts`, `utils/permissoes.ts`.
**Funções e peças de `AnaliseWidget.tsx` usadas na gaveta Análises da casca (já migrada):** concluir, reabrir, cancelar, marca de editada, parecer editável, autoria.

## Análises: concluir, cancelar, reabrir, editar (funções usadas também pela gaveta Análises da casca)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Concluir a parte de um setor: grava parecer, quem e quando; limpa a marca de editada; fecha a solicitação quando todos concluíram; linha no histórico | `AnaliseWidget.tsx:87` | — |  |
| Cancelar a solicitação: só quem pediu, Admin ou gerente; pede o motivo; só vale se ainda está em andamento; cancela os setores pendentes | `AnaliseWidget.tsx:129` | `sol.status === 'em_andamento'` e (`ehAdminOuGerente(usuario)` ou quem pediu) |  |
| Contagem de pendências por setor (contador da casca) | `AnaliseWidget.tsx:173` | — |  |
| Reabrir (apaga parecer e assinatura) | `AnaliseWidget.tsx:183` | — |  |
| Editar o parecer já concluído, com histórico; recusa se outra pessoa reabriu ou concluiu de novo | `AnaliseWidget.tsx:196` | `podeEditarParecerDaAnalise(usuario, setor)` |  |
| Marca "editada", com quem e quando na dica; "análise de Fulano" se quem editou não é o autor | `AnaliseWidget.tsx:239` | `a.editada`; `a.outraPessoa` |  |
| Botão Editar parecer / Adicionar observação | `AnaliseWidget.tsx:255` | `pode` = `podeEditarParecerDaAnalise(currentUser, setor)` |  |
| Campo do parecer; Salvar; Cancelar; aviso de que fica marcado como editado | `AnaliseWidget.tsx:274` | Salvar: `disabled={salvando \|\| igual}`; Cancelar: `disabled={salvando}` |  |

## Janela Solicitar Análise (card do CRM e licitação)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Título e o processo a que se refere | `AnaliseWidget.tsx:361` | sempre |  |
| Clicar fora ou no X fecha (com algo marcado, pergunta antes) | `AnaliseWidget.tsx:356` | sempre |  |
| Setores em quatro grupos, marcáveis, com a cor de cada setor | `AnaliseWidget.tsx:373` | `ANALISE_GRUPOS` |  |
| Setor já pedido e pendente: marcado, travado e "Já solicitado" | `AnaliseWidget.tsx:377` | `existentes.includes(op.id)`; `disabled={jaAtivo}` |  |
| Cancelar | `AnaliseWidget.tsx:396` | sempre |  |
| Solicitar Análise (N setores) | `AnaliseWidget.tsx:397` | `disabled={salvando \|\| qtdNovos === 0}` |  |
| Recusa sem setor novo; avisa se o banco recusar | `AnaliseWidget.tsx:328` | `!novos.length`; `error \|\| !sol` |  |

## Selo do andamento no cartão do CRM

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| "Análise n/m" ou "Análise OK" | `AnaliseWidget.tsx:430` | `info && info.total` |  |
| Leitura em lote (sem consulta por cartão) | `AnaliseWidget.tsx:411` | — |  |

## Painel da análise (aba Análise do card do CRM e da licitação)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Carregando | `AnaliseWidget.tsx:482` | `loading` |  |
| Tempo real das duas tabelas, sem piscar nem tirar o foco | `AnaliseWidget.tsx:462` | sempre |  |
| Solicitar (abre a janela) | `AnaliseWidget.tsx:498` | sempre |  |
| Solicitação em andamento: quem pediu, quando, n/m setores e barra | `AnaliseWidget.tsx:507` | `s.status === 'em_andamento'` |  |
| Cancelar a solicitação | `AnaliseWidget.tsx:517` | `podeCancelarAnalise(sol, currentUser)` |  |
| Cada setor: situação, quem, quando, marca de editada | `AnaliseWidget.tsx:529` | `s.status==='analisado'` |  |
| Parecer do setor concluído, editável pelo autor | `AnaliseWidget.tsx:543` | `s.status==='analisado'`; `s.notas` |  |
| Observações e Análise Finalizada (pergunta antes) | `AnaliseWidget.tsx:550` | `s.status !== 'analisado'`; `disabled={finalizando === s.id}` |  |
| Finalizadas, abertas: quem pediu, setores, parecer ou "concluiu sem escrever observação" | `AnaliseWidget.tsx:573` | `finalizadas.length > 0` |  |
| Canceladas, fechadas: quem pediu, quem cancelou, quando, motivo e a situação de cada setor | `AnaliseWidget.tsx:608` | `canceladas.length > 0` |  |
| Vazio | `AnaliseWidget.tsx:632` | nenhuma das três listas |  |

## Quadro de análises do setor (Serralheria, Chicotes, Laboratório, Telecom › Visão geral, Adaptação)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Clicar no cabeçalho, ou na seta, recolhe e abre | `AnaliseWidget.tsx:760` | sempre |  |
| Quantas pendentes (também recolhido) | `AnaliseWidget.tsx:763` | `analises.length > 0` |  |
| Carregando; vazio com o nome do setor | `AnaliseWidget.tsx:780` | `loading`; `analises.length === 0` |  |
| Tempo real e releitura a cada 3 minutos com a aba à vista | `AnaliseWidget.tsx:700` | sempre |  |
| Ordenar por data de disputa, lembrado no computador | `AnaliseWidget.tsx:789` | `setor === 'Telecom' && analises.length > 1` |  |
| Data de disputa do processo | `AnaliseWidget.tsx:830` | `setor === 'Telecom' && disputas[sol?.origem_id]` |  |
| Origem (Licitação ou CRM), número e título; clicar abre o processo | `AnaliseWidget.tsx:812` | abre: `onAbrirOrigem && sol?.origem_id` |  |
| Dia do pedido | `AnaliseWidget.tsx:833` | `sol?.criado_em` |  |
| Botão Abrir | `AnaliseWidget.tsx:836` | `abre` |  |
| Clicar no item, ou na seta, abre e fecha o conteúdo | `AnaliseWidget.tsx:811` | sempre |  |
| Arquivos comuns: abrir, baixar, baixar todos, quem anexou; "Nenhum arquivo ainda" | `AnaliseWidget.tsx:848` | `isExp` |  |
| Adicionar arquivo (vários; também soltando); avisa os que falharam | `AnaliseWidget.tsx:861` | `disabled={uploadando===solId}` |  |
| Notas da análise | `AnaliseWidget.tsx:871` | `isExp` |  |
| Marcar como Analisado (sem pergunta) | `AnaliseWidget.tsx:879` | `disabled={aprovando===item.id}` |  |

## Agenda do setor (Comercial › Agenda, Engenharia, SAC, Licitações)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Clicar no cabeçalho recolhe e abre (ouvinte geral da casca); clicar entre os filtros não recolhe | `AgendaWidget.tsx:336` | sempre |  |
| Quantos alertas (até 24 h); senão, quantos compromissos | `AgendaWidget.tsx:331` | `alertas.length > 0`; `compromissos.length > 0 && alertas.length === 0` |  |
| Sem compromisso vira só a barra, com "Nada agendado" (SAC e Licitações) | `AgendaWidget.tsx:318` | `compactoSeVazio && !loading && !erroLeitura && !adicionando && compromissos.length === 0` |  |
| Filtro Hoje, Semana, Mês, Todos (abre em Semana) | `AgendaWidget.tsx:344` | sempre |  |
| Filtro Meus, Equipe, Todos | `AgendaWidget.tsx:356` | `!agendaPublica && isGerente`; Equipe: `equipeEmails && equipeEmails.length > 0` |  |
| Ver ou ocultar concluídos | `AgendaWidget.tsx:366` | sempre |  |
| Novo (abre e fecha o formulário) | `AgendaWidget.tsx:369` | sempre |  |
| Aviso de agenda pública (desligada desde 17/09/2026) | `AgendaWidget.tsx:377` | `agendaPublica` |  |
| Formulário: título, descrição com @menção, data e hora a partir de agora, fotos e vídeos, participantes | `AgendaWidget.tsx:125` | `adicionando` |  |
| Cancelar; Salvar | `AgendaWidget.tsx:153` | `disabled={salvando}`; `disabled={salvando \|\| !titulo.trim() \|\| !dataHora}` |  |
| Avisos de arquivo que não subiu, gravação recusada e participante não avisado | `AgendaWidget.tsx:102` | `envio.erro`; `error`; `falhas.length` |  |
| Leitura recusada, com Tentar de novo; a lista que estava fica | `AgendaWidget.tsx:392` | `erroLeitura && !loading` |  |
| Carregando; vazio | `AgendaWidget.tsx:397` | `loading`; `compromissos.length === 0 && !erroLeitura` |  |
| Lista rola por dentro (até 50) | `AgendaWidget.tsx:413` | sempre |  |
| Relê a cada 30 s com a aba à vista | `AgendaWidget.tsx:286` | sempre |  |
| Cartão: em 15 min, em 24 h, expirado, com a cor de cada um | `AgendaWidget.tsx:176` | `alertLevel(minutos)` |  |
| Cartão: título (riscado se concluído), descrição, anexos, data e hora, criado por (ou "você"), participantes | `AgendaWidget.tsx:181` | cada um se existir |  |
| Cartão: concluir (pergunta) | `AgendaWidget.tsx:205` | `podeEditar && !item.concluido`; `podeEditar` = `ehDonoDoItem(c, currentUser) \|\| isGerente` |  |
| Cartão: excluir (pergunta) | `AgendaWidget.tsx:210` | `podeEditar` |  |

## Fotos e vídeos do compromisso (Agenda e Calendário; o Calendário segue como está até a etapa 25)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Anexar fotos ou vídeos (também soltando); limite de arquivos | `AgendaAnexos.tsx:52` | `disabled={desativado \|\| linhas.length >= MAXIMO_DE_ANEXOS}` |  |
| Recusas com o motivo | `AgendaAnexos.tsx:55` | `recusas.length > 0` |  |
| Escolhidos: nome, tamanho, baixar o já guardado, tirar | `AgendaAnexos.tsx:56` | `linhas.length > 0`; tirar: `disabled={desativado}` |  |
| Exibição: miniatura da foto, vídeo pelo nome, baixar e baixar todos | `AgendaAnexos.tsx:77` | `anexos.length` |  |

## Permissões, por pessoa

- Agenda: gerente e Admin (`/gerente|admin/i.test(perfil)`) veem Meus, Equipe (se têm equipe) e Todos, e concluem ou excluem qualquer um; os outros veem e mexem só no que é seu.
- Quadro do setor: quem abre a tela do setor. Na Adaptação não há "Abrir" (a tela não passa `onAbrirOrigem`), e continua assim.
- Nenhuma das peças mostra valor em reais.

## Testes

- `teste_agenda_anexos.cjs`: antes 36 de 36.
