# Inventário: etapa 2b, fatia 2 (análises e agenda do setor)

Feito sobre `origin/main` ab019a0b. Linhas da versão no ar.

**Só desta tela:** `AnaliseWidget.tsx`, `AgendaWidget.tsx`.
**Também usados fora (não mudam para as outras telas):** `AgendaAnexos.tsx` (Calendário), `MencaoTextarea.tsx`, `Participantes.tsx`, `ArquivoPrivadoTela.tsx`, `Interface.tsx`, `Feedback.tsx`, `banco/index.ts`, `utils/permissoes.ts`.
**Funções e peças de `AnaliseWidget.tsx` usadas na gaveta Análises da casca (já migrada):** concluir, reabrir, cancelar, marca de editada, parecer editável, autoria.

## Análises: concluir, cancelar, reabrir, editar (funções usadas também pela gaveta Análises da casca)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Concluir a parte de um setor: grava parecer, quem e quando; limpa a marca de editada; fecha a solicitação quando todos concluíram; linha no histórico | `AnaliseWidget.tsx:87` | — | AnaliseWidget.tsx:97 |
| Cancelar a solicitação: só quem pediu, Admin ou gerente; pede o motivo; só vale se ainda está em andamento; cancela os setores pendentes | `AnaliseWidget.tsx:129` | `sol.status === 'em_andamento'` e (`ehAdminOuGerente(usuario)` ou quem pediu) | AnaliseWidget.tsx:151 |
| Contagem de pendências por setor (contador da casca) | `AnaliseWidget.tsx:173` | — | AnaliseWidget.tsx:179 |
| Reabrir (apaga parecer e assinatura) | `AnaliseWidget.tsx:183` | — | AnaliseWidget.tsx:188 |
| Editar o parecer já concluído, com histórico; recusa se outra pessoa reabriu ou concluiu de novo | `AnaliseWidget.tsx:196` | `podeEditarParecerDaAnalise(usuario, setor)` | AnaliseWidget.tsx:201 |
| Marca "editada", com quem e quando na dica; "análise de Fulano" se quem editou não é o autor | `AnaliseWidget.tsx:239` | `a.editada`; `a.outraPessoa` | AnaliseWidget.tsx:246 |
| Botão Editar parecer / Adicionar observação | `AnaliseWidget.tsx:255` | `pode` = `podeEditarParecerDaAnalise(currentUser, setor)` | AnaliseWidget.tsx:274 |
| Campo do parecer; Salvar; Cancelar; aviso de que fica marcado como editado | `AnaliseWidget.tsx:274` | Salvar: `disabled={salvando \|\| igual}`; Cancelar: `disabled={salvando}` | AnaliseWidget.tsx:293 |

## Janela Solicitar Análise (card do CRM e licitação)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Título e o processo a que se refere | `AnaliseWidget.tsx:361` | sempre | AnaliseWidget.tsx:374 |
| Clicar fora ou no X fecha (com algo marcado, pergunta antes) | `AnaliseWidget.tsx:356` | sempre | AnaliseWidget.tsx:374 |
| Setores em quatro grupos, marcáveis, com a cor de cada setor | `AnaliseWidget.tsx:373` | `ANALISE_GRUPOS` | AnaliseWidget.tsx:383 |
| Setor já pedido e pendente: marcado, travado e "Já solicitado" | `AnaliseWidget.tsx:377` | `existentes.includes(op.id)`; `disabled={jaAtivo}` | AnaliseWidget.tsx:392 |
| Cancelar | `AnaliseWidget.tsx:396` | sempre | AnaliseWidget.tsx:379 |
| Solicitar Análise (N setores) | `AnaliseWidget.tsx:397` | `disabled={salvando \|\| qtdNovos === 0}` | AnaliseWidget.tsx:377 |
| Recusa sem setor novo; avisa se o banco recusar | `AnaliseWidget.tsx:328` | `!novos.length`; `error \|\| !sol` | AnaliseWidget.tsx:346 |

## Selo do andamento no cartão do CRM

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| "Análise n/m" ou "Análise OK" | `AnaliseWidget.tsx:430` | `info && info.total` | AnaliseWidget.tsx:426 |
| Leitura em lote (sem consulta por cartão) | `AnaliseWidget.tsx:411` | — | AnaliseWidget.tsx:410 |

## Painel da análise (aba Análise do card do CRM e da licitação)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Carregando | `AnaliseWidget.tsx:482` | `loading` | AnaliseWidget.tsx:483 |
| Tempo real das duas tabelas, sem piscar nem tirar o foco | `AnaliseWidget.tsx:462` | sempre | AnaliseWidget.tsx:466 |
| Solicitar (abre a janela) | `AnaliseWidget.tsx:498` | sempre | AnaliseWidget.tsx:494 |
| Solicitação em andamento: quem pediu, quando, n/m setores e barra | `AnaliseWidget.tsx:507` | `s.status === 'em_andamento'` | AnaliseWidget.tsx:506 |
| Cancelar a solicitação | `AnaliseWidget.tsx:517` | `podeCancelarAnalise(sol, currentUser)` | AnaliseWidget.tsx:512 |
| Cada setor: situação, quem, quando, marca de editada | `AnaliseWidget.tsx:529` | `s.status==='analisado'` | AnaliseWidget.tsx:516 |
| Parecer do setor concluído, editável pelo autor | `AnaliseWidget.tsx:543` | `s.status==='analisado'`; `s.notas` | AnaliseWidget.tsx:518 |
| Observações e Análise Finalizada (pergunta antes) | `AnaliseWidget.tsx:550` | `s.status !== 'analisado'`; `disabled={finalizando === s.id}` | AnaliseWidget.tsx:528 |
| Finalizadas, abertas (todo setor como concluído, qualquer que seja o status gravado): quem pediu, setores, parecer ou "concluiu sem escrever observação" | `AnaliseWidget.tsx:573` | `finalizadas.length > 0` | AnaliseWidget.tsx:547 |
| Canceladas, fechadas: quem pediu, quem cancelou, quando, motivo e a situação de cada setor | `AnaliseWidget.tsx:608` | `canceladas.length > 0` | AnaliseWidget.tsx:558 |
| Vazio | `AnaliseWidget.tsx:632` | nenhuma das três listas | AnaliseWidget.tsx:573 |

## Quadro de análises do setor (Serralheria, Chicotes, Laboratório, Telecom › Visão geral, Adaptação)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Clicar no cabeçalho, ou na seta, recolhe e abre | `AnaliseWidget.tsx:760` | sempre | AnaliseWidget.tsx:721 |
| Quantas pendentes (também recolhido) | `AnaliseWidget.tsx:763` | `analises.length > 0` | AnaliseWidget.tsx:723 |
| Carregando; vazio com o nome do setor | `AnaliseWidget.tsx:780` | `loading`; `analises.length === 0` | AnaliseWidget.tsx:732 |
| Tempo real e releitura a cada 3 minutos com a aba à vista | `AnaliseWidget.tsx:700` | sempre | AnaliseWidget.tsx:661 |
| Ordenar por data de disputa, lembrado no computador | `AnaliseWidget.tsx:789` | `setor === 'Telecom' && analises.length > 1` | AnaliseWidget.tsx:737 |
| Data de disputa do processo | `AnaliseWidget.tsx:830` | `setor === 'Telecom' && disputas[sol?.origem_id]` | AnaliseWidget.tsx:763 |
| Etiqueta de origem (Licitação ou CRM), número e título; clicar em qualquer um abre o processo | `AnaliseWidget.tsx:812` | abre: `onAbrirOrigem && sol?.origem_id` | AnaliseWidget.tsx:752 |
| Dia do pedido | `AnaliseWidget.tsx:833` | `sol?.criado_em` | AnaliseWidget.tsx:764 |
| Botão Abrir | `AnaliseWidget.tsx:836` | `abre` | AnaliseWidget.tsx:765 |
| Clicar no item, ou na seta, abre e fecha o conteúdo | `AnaliseWidget.tsx:811` | sempre | AnaliseWidget.tsx:766 |
| Arquivos comuns: abrir, baixar, baixar todos, quem anexou; "Nenhum arquivo ainda" | `AnaliseWidget.tsx:848` | `isExp` | AnaliseWidget.tsx:775 |
| Adicionar arquivo (vários; também soltando); avisa os que falharam | `AnaliseWidget.tsx:861` | `disabled={uploadando===solId}` | AnaliseWidget.tsx:786 |
| Notas da análise | `AnaliseWidget.tsx:871` | `isExp` | AnaliseWidget.tsx:797 |
| Marcar como Analisado (sem pergunta) | `AnaliseWidget.tsx:879` | `disabled={aprovando===item.id}` | AnaliseWidget.tsx:801 |

## Agenda do setor (Comercial › Agenda, Engenharia, SAC, Licitações)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Clicar no cabeçalho recolhe e abre (ouvinte geral da casca); clicar num botão ou filtro não recolhe | `AgendaWidget.tsx:336` | sempre | AgendaWidget.tsx:281 |
| Quantos alertas (até 24 h); senão, quantos compromissos | `AgendaWidget.tsx:331` | `alertas.length > 0`; `compromissos.length > 0 && alertas.length === 0` | AgendaWidget.tsx:284 |
| Sem compromisso vira só a barra, com "Nada agendado" (SAC e Licitações) | `AgendaWidget.tsx:318` | `compactoSeVazio && !loading && !erroLeitura && !adicionando && compromissos.length === 0` | AgendaWidget.tsx:276 |
| Filtro Hoje, Semana, Mês, Todos (abre em Semana) | `AgendaWidget.tsx:344` | sempre | AgendaWidget.tsx:289 |
| Filtro Meus, Equipe, Todos | `AgendaWidget.tsx:356` | `!agendaPublica && isGerente`; Equipe: `equipeEmails && equipeEmails.length > 0` | AgendaWidget.tsx:292 |
| Ver ou ocultar concluídos | `AgendaWidget.tsx:366` | sempre | AgendaWidget.tsx:296 |
| Novo (abre e fecha o formulário) | `AgendaWidget.tsx:369` | sempre | AgendaWidget.tsx:298 |
| Aviso de agenda pública (desligada desde 17/09/2026) | `AgendaWidget.tsx:377` | `agendaPublica` | AgendaWidget.tsx:303 |
| Formulário: título, descrição com @menção, data e hora a partir de agora, fotos e vídeos, participantes | `AgendaWidget.tsx:125` | `adicionando` | AgendaWidget.tsx:84 |
| Cancelar; Salvar | `AgendaWidget.tsx:153` | `disabled={salvando}`; `disabled={salvando \|\| !titulo.trim() \|\| !dataHora}` | AgendaWidget.tsx:142 |
| Avisos de arquivo que não subiu, gravação recusada e participante não avisado | `AgendaWidget.tsx:102` | `envio.erro`; `error`; `falhas.length` | AgendaWidget.tsx:103 |
| Leitura recusada, com Tentar de novo; a lista que estava fica | `AgendaWidget.tsx:392` | `erroLeitura && !loading` | AgendaWidget.tsx:314 |
| Carregando; vazio | `AgendaWidget.tsx:397` | `loading`; `compromissos.length === 0 && !erroLeitura` | AgendaWidget.tsx:318 |
| Lista rola por dentro (até 50) | `AgendaWidget.tsx:413` | sempre | AgendaWidget.tsx:321 |
| Relê a cada 30 s com a aba à vista | `AgendaWidget.tsx:286` | sempre | AgendaWidget.tsx:250 |
| Cartão: em 15 min, em 24 h, expirado, com a cor de cada um | `AgendaWidget.tsx:176` | `alertLevel(minutos)` | AgendaWidget.tsx:51 |
| Cartão: título (riscado se concluído), descrição, anexos, data e hora, criado por (ou "você"), participantes | `AgendaWidget.tsx:181` | cada um se existir | AgendaWidget.tsx:153 |
| Cartão: concluir (pergunta) | `AgendaWidget.tsx:205` | `podeEditar && !item.concluido`; `podeEditar` = `ehDonoDoItem(c, currentUser) \|\| isGerente` | AgendaWidget.tsx:177 |
| Cartão: excluir (pergunta) | `AgendaWidget.tsx:210` | `podeEditar` | AgendaWidget.tsx:178 |

## Fotos e vídeos do compromisso (Agenda e Calendário; o Calendário segue como está até a etapa 25)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Anexar fotos ou vídeos (também soltando); limite de arquivos | `AgendaAnexos.tsx:52` | `disabled={desativado \|\| linhas.length >= MAXIMO_DE_ANEXOS}` | AgendaAnexos.tsx:59 |
| Recusas com o motivo | `AgendaAnexos.tsx:55` | `recusas.length > 0` | AgendaAnexos.tsx:61 |
| Escolhidos: nome, tamanho, baixar o já guardado, tirar | `AgendaAnexos.tsx:56` | `linhas.length > 0`; tirar: `disabled={desativado}` | AgendaAnexos.tsx:63 |
| Exibição: miniatura da foto, vídeo pelo nome, baixar e baixar todos | `AgendaAnexos.tsx:77` | `anexos.length` | AgendaAnexos.tsx:79 |

## Permissões, por pessoa

- Agenda: gerente e Admin (`/gerente|admin/i.test(perfil)`) veem Meus, Equipe (se têm equipe) e Todos, e concluem ou excluem qualquer um; os outros veem e mexem só no que é seu.
- Quadro do setor: quem abre a tela do setor. Na Adaptação não há "Abrir" (a tela não passa `onAbrirOrigem`), e continua assim.
- Nenhuma das peças mostra valor em reais.

## Testes

- `teste_agenda_anexos.cjs`: antes 36 de 36, depois 36 de 36 (só os seletores).
- `teste_quadros.cjs` (novo): agenda, quadro, card, permissão, leitura e gravação recusadas e layout em sete tamanhos, claro e escuro.
