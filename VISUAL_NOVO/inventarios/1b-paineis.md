# Inventário: etapa 1b (painéis da casca)

Feito sobre `origin/main` b92a7b45. Linhas da versão no ar.

**Só desta tela:** `MencoesInboxPanel.tsx`, `AvisosOpPanel.tsx`, `AnaliseInboxPanel.tsx`, `ChatWidget.tsx`, `AvisoSistemaWidget.tsx`, `ContatoAlertWidget.tsx`, `ContatoComercialAlertWidget.tsx` e, em `ComprasFluxo.tsx`, `CartaoAlerta`, `AlertasComprasPanel` e `JanelaParadasObrigatoria` (o resto dele é da etapa 10).
**Também usados fora (não mudam):** `AnaliseWidget.tsx` (parecer, etapa 2b), `AvisosRegras.ts`, `AvisosGravacao.ts`, `CalendarioAviso.ts`, `ArquivoPrivadoTela.tsx`, `Linkify.tsx`, `Interface.tsx`, `Feedback.tsx`, `responsivo.css`. A janela da OP aberta pelos Avisos é da etapa 2.
**Mudam por causa dos painéis:** `DashboardTab.tsx` (só onde os monta), `VisualNovoJanela.tsx`, `visual-novo-casca.css`.

## Menções

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir pelo cabeçalho; o painel fica por cima da tela | `DashboardTab.tsx:1821` | `showMencoesPanel` |  |
| Total de pendentes no topo e no botão do cabeçalho, sem depender dos filtros | `MencoesInboxPanel.tsx:222` | sempre |  |
| Fechar pelo X | `MencoesInboxPanel.tsx:364` | sempre |  |
| Fechar clicando fora (pergunta se há resposta escrita: é uma das janelas do clicar fora) | `MencoesInboxPanel.tsx:348` | sempre |  |
| Marcar todas como resolvidas (as do setor filtrado) | `MencoesInboxPanel.tsx:371` | `pendentesCount > 0` |  |
| Todas lidas (as do setor filtrado) | `MencoesInboxPanel.tsx:374` | `naoLidasCount > 0` |  |
| Filtro Pendentes, Resolvidas, Todas | `MencoesInboxPanel.tsx:381` | sempre |  |
| Filtro de setor, só com as abas da pessoa | `MencoesInboxPanel.tsx:384` | `setorOpcoes.length > 1`; opções por `semRestricao \|\| abas.includes(k)` |  |
| Carregando | `MencoesInboxPanel.tsx:403` | `loading` |  |
| Lista vazia, com a frase de cada filtro | `MencoesInboxPanel.tsx:409` | `!loading && mencoes.length === 0` |  |
| Cartão: nova, lida ou resolvida | `MencoesInboxPanel.tsx:422` | por `m.resolvida` e `m.lida` |  |
| Quem mencionou e quando | `MencoesInboxPanel.tsx:433` | sempre |  |
| O que é (contexto), descrição e campo | `MencoesInboxPanel.tsx:441` | `m.contexto_descricao`; `m.campo` |  |
| Descrição clicável abre o registro | `MencoesInboxPanel.tsx:444` | `m.contexto_id` |  |
| Trecho do texto, até 200 letras | `MencoesInboxPanel.tsx:459` | `m.texto_trecho` |  |
| Botão com o nome da aba de destino abre o registro | `MencoesInboxPanel.tsx:467` | `m.aba_destino && onNavigate` |  |
| Abrir marca como lida; OP e demanda abrem por cima; CRM e licitação abrem o card; o resto troca de aba com o recado; viagem de quem não tem a aba não troca | `MencoesInboxPanel.tsx:317` | por `m.contexto` |  |
| Marcar lida | `MencoesInboxPanel.tsx:471` | `!m.lida && !m.resolvida`; desligado com `isMarcando` |  |
| Selo "Lida" | `MencoesInboxPanel.tsx:476` | `m.lida && !m.resolvida` |  |
| Responder / Cancelar resposta | `MencoesInboxPanel.tsx:480` | `!m.resolvida && !CONTEXTOS_SEM_RESPOSTA.has(m.contexto) && !CAMPOS_SEM_RESPOSTA.has(m.campo)` |  |
| Caixa de resposta: uma aberta por vez, o texto de cada menção fica guardado | `MencoesInboxPanel.tsx:505` | `respondendoId === m.id` |  |
| Enviar resposta: grava na tela de origem e resolve | `MencoesInboxPanel.tsx:512` | desligado com `enviando[m.id] \|\| !(textosResposta[m.id] \|\| '').trim()` |  |
| Aviso quando não dá para responder por aqui | `MencoesInboxPanel.tsx:303` | `!ok` |  |
| Marcar como resolvida | `MencoesInboxPanel.tsx:484` | `!m.resolvida`; desligado com `isMarcando` |  |
| Selo "Resolvida por" e Reabrir | `MencoesInboxPanel.tsx:492` | `m.resolvida`; desligado com `isMarcando` |  |
| Contagem no pé e Atualizar | `MencoesInboxPanel.tsx:527` | sempre |  |

## Avisos (datas para cuidar e andamento das OPs)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir pelo cabeçalho ou pelos avisos de Compras | `DashboardTab.tsx:1813` | `showAvisosOp` |  |
| Contagem no topo e no botão do cabeçalho | `AvisosOpPanel.tsx:165` | `datas.length \|\| avisos.length`; senão "Nenhum aviso no momento" |  |
| Já cuidei de todas (pergunta antes) | `AvisosOpPanel.tsx:171` | `datas.length > 0`; desligado com `dispensando` |  |
| Limpar avisos de OP (pergunta antes) | `AvisosOpPanel.tsx:176` | `avisos.length > 0`; desligado com `limpando` |  |
| Fechar pelo X e clicando fora | `AvisosOpPanel.tsx:180` | sempre |  |
| Carregando | `AvisosOpPanel.tsx:186` | `loading` |  |
| "Não foi possível ler as datas", com Tentar de novo | `AvisosOpPanel.tsx:187` | `erroDatas` |  |
| Lista vazia, com o que aparece ali | `AvisosOpPanel.tsx:191` | `!loading && !erroDatas && avisos.length === 0 && datas.length === 0` |  |
| Título "Datas para cuidar" | `AvisosOpPanel.tsx:194` | `datas.length > 0` |  |
| Cada data: o que é, situação com cor, quando chegou e o texto | `AvisosOpPanel.tsx:200` | sempre |  |
| Já cuidei (com a dica do que acontece) | `AvisosOpPanel.tsx:206` | sempre |  |
| Abrir a data na tela de origem | `AvisosOpPanel.tsx:207` | sempre |  |
| Título "Andamento das OPs" | `AvisosOpPanel.tsx:212` | `avisos.length > 0 && datas.length > 0` |  |
| Cada aviso de OP: descrição, quando, texto e por quem | `AvisosOpPanel.tsx:216` | sempre |  |
| Limpar este aviso | `AvisosOpPanel.tsx:218` | sempre |  |
| Abrir OP: a janela completa por cima do painel | `AvisosOpPanel.tsx:224` | `a.contexto_id` |  |
| Aviso de OP não encontrada | `AvisosOpPanel.tsx:148` | `!data` |  |

## Análises

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir pelo cabeçalho | `DashboardTab.tsx:1789` | `showAnalisePanel` |  |
| Total aguardando, sem depender dos filtros | `AnaliseInboxPanel.tsx:168` | `pendentesGlobal > 0`; senão "Nenhuma pendência no momento" |  |
| Fechar pelo X e clicando fora | `AnaliseInboxPanel.tsx:172` | sempre |  |
| Filtro Pendentes, Concluídas, Todas | `AnaliseInboxPanel.tsx:177` | sempre |  |
| Filtro de setor, só com os que a pessoa analisa | `AnaliseInboxPanel.tsx:180` | `setorOpcoes.length > 1` |  |
| Carregando | `AnaliseInboxPanel.tsx:198` | `loading` |  |
| Lista vazia, com a frase de cada filtro | `AnaliseInboxPanel.tsx:205` | `!loading && analisesFiltradas.length === 0` |  |
| Cartão da solicitação: origem, número, situação, título, quem pediu e quando | `AnaliseInboxPanel.tsx:237` | cor por `sol.status` |  |
| Abrir e recolher os setores (começa aberto) | `AnaliseInboxPanel.tsx:225` | sempre |  |
| Abrir no CRM / Abrir Licitações | `AnaliseInboxPanel.tsx:255` | `onNavigate` |  |
| Cancelar a solicitação (pede o motivo) | `AnaliseInboxPanel.tsx:262` | `podeCancelarAnalise(sol, currentUser)` |  |
| Quem cancelou, quando e por quê | `AnaliseInboxPanel.tsx:271` | `solCancelada` |  |
| Admin vê todos os setores; os outros, só os seus | `AnaliseInboxPanel.tsx:285` | `veTodosSetores \|\| setorOpcoes.includes(s.setor)` |  |
| "Nenhum setor cadastrado" | `AnaliseInboxPanel.tsx:283` | `setores.length === 0` |  |
| Setor concluído: por quem, quando e a marca de editada | `AnaliseInboxPanel.tsx:302` | `concluido` |  |
| Reabrir o setor | `AnaliseInboxPanel.tsx:304` | `concluido && !solCancelada` |  |
| Parecer, com Editar para o autor | `AnaliseInboxPanel.tsx:312` | `concluido`; editar por `podeEditarParecerDaAnalise` |  |
| Observação e Concluir este setor (pergunta antes) | `AnaliseInboxPanel.tsx:331` | `!concluido && !cancelado`; desligado com `salvandoSetor` |  |
| Contagem no pé e Atualizar | `AnaliseInboxPanel.tsx:350` | sempre |  |

## Avisos de Compras e janela das paradas (`ComprasFluxo.tsx`, só esta parte)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir pelo cabeçalho | `DashboardTab.tsx:1799` | `showAlertasCompras` (Compras e Almoxarifado) |  |
| Quantas precisam de resposta | `ComprasFluxo.tsx:1194` | `alertas.length`; "Carregando…" com `alertas === null` |  |
| Datas e avisos de OP, com a contagem | `ComprasFluxo.tsx:1196` | `onAvisosOp` |  |
| Abrir Compras | `ComprasFluxo.tsx:1197` | `onAbrirCompras` (a casca só passa com `isVisible('compras')`) |  |
| Fechar pelo X e clicando fora | `ComprasFluxo.tsx:1198` | sempre |  |
| "Não foi possível ler os avisos", com Tentar de novo | `ComprasFluxo.tsx:1201` | `erroLeitura` |  |
| Lista vazia, com o que aparece ali | `ComprasFluxo.tsx:1204` | `alertas !== null && alertas.length === 0 && !erroLeitura` |  |
| Grupo das paradas (motivo obrigatório) | `ComprasFluxo.tsx:1207` | `parados.length > 0` |  |
| Grupo das entregas atrasadas (posição) | `ComprasFluxo.tsx:1209` | `entregas.length > 0` |  |
| Cartão: número, situação, fornecedor, reprocesso, descrição, quem pediu, comprador, prazo | `ComprasFluxo.tsx:1148` | `entrega && alerta.varias`; `p.reprocessos > 0` |  |
| Justificativa, com a pergunta de cada caso | `ComprasFluxo.tsx:1162` | sempre |  |
| Registrar motivo / Registrar posição | `ComprasFluxo.tsx:1164` | desligado com `salvando`; vazio avisa |  |
| Janela obrigatória das paradas: sem X, o clique fora não fecha | `ComprasFluxo.tsx:1218` | `parados.length`; a casca só monta com `perfil === 'Compras' && !sessaoOriginalAdmin` |  |

## Chat

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Botão flutuante abre e fecha | `ChatWidget.tsx:1238` | sempre |  |
| Número de não lidas no botão ("99+") | `ChatWidget.tsx:1242` | `naoLidas > 0`; pulsa com `temNaoLidas && !aberto` |  |
| Aviso de mensagem nova por 8 segundos, com som | `ChatWidget.tsx:254` | mensagem de sala que não está aberta |  |
| Clicar no aviso abre a conversa | `ChatWidget.tsx:761` | `toast` |  |
| Silenciar e fechar o aviso | `ChatWidget.tsx:773` | `toast` |  |
| Silenciar pelo cabeçalho (fica guardado no navegador) | `ChatWidget.tsx:813` | sempre |  |
| Fechar o chat | `ChatWidget.tsx:816` | `aberto` |  |
| Novo grupo | `ChatWidget.tsx:807` | `view === 'lista'` |  |
| Voltar à lista | `ChatWidget.tsx:792` | `view === 'sala'` |  |
| Nome da conversa; no grupo, quantos participantes e o clique abre as informações | `ChatWidget.tsx:800` | `salaAtiva?.tipo === 'grupo'` |  |
| Buscar conversa ou pessoa, e limpar | `ChatWidget.tsx:831` | limpar com `busca` |  |
| "Não foi possível carregar as conversas / as pessoas", com Tentar de novo | `ChatWidget.tsx:847` | `erroSalas \|\| erroUsuarios` |  |
| Conversas por atividade: nome, hora, prévia, não lidas | `ChatWidget.tsx:857` | `salasOrdenadas.length > 0` |  |
| Abrir a conversa | `ChatWidget.tsx:868` | sempre |  |
| Apagar a conversa ou sair do grupo, com Sim e Não na linha | `ChatWidget.tsx:892` | `confirmDelete === s.id` |  |
| Nova conversa: pessoas sem conversa, sem as afastadas ou de férias | `ChatWidget.tsx:926` | `usuariosParaNovaDM.length > 0 \|\| (busca && salasOrdenadas.length === 0)` |  |
| "Nenhum usuário encontrado" | `ChatWidget.tsx:923` | `usuariosParaNovaDM.length === 0 && busca` |  |
| "Nenhum usuário disponível" e "Todas as conversas iniciadas!" | `ChatWidget.tsx:942` | sem salas, sem busca e sem erro |  |
| "Não foi possível carregar as mensagens", com Tentar de novo | `ChatWidget.tsx:960` | `mensagens.length === 0 && erroMensagens` |  |
| "Nenhuma mensagem ainda" | `ChatWidget.tsx:489` | `mensagens.length === 0 && !erroMensagens` |  |
| Mensagens por dia, as minhas à direita, nome de quem enviou, hora, "enviando…" | `ChatWidget.tsx:968` | nome com `!proprio && !mesmaPess` |  |
| Mensagem apagada e anexo apagado | `ChatWidget.tsx:995` | `m.apagada_em`; `m.anexo_apagado_em` |  |
| Processo compartilhado: abre a licitação ou o card | `ChatWidget.tsx:1001` | `!m.apagada_em && m.ref_contexto_id` |  |
| Imagem: vê, abre e baixa | `ChatWidget.tsx:1025` | `ehImagem(m.anexo_tipo)` |  |
| Outro arquivo: abre e baixa | `ChatWidget.tsx:1028` | `m.anexo_url && !m.anexo_apagado_em` |  |
| Links no texto | `ChatWidget.tsx:1042` | `m.texto` |  |
| Apagar a mensagem (pergunta; até 48 h; só a própria) | `ChatWidget.tsx:1052` | `podeApagar(m)` |  |
| Apagar só o anexo | `ChatWidget.tsx:1058` | `m.anexo_url && !m.anexo_apagado_em && m.texto` |  |
| Anexar arquivo (até 15 MB; aceita arrastar) | `ChatWidget.tsx:1075` | desligado com `enviandoAnexo` |  |
| Compartilhar processo | `ChatWidget.tsx:1080` | sempre |  |
| Escrever e enviar com Enter ou pelo botão | `ChatWidget.tsx:1089` | desligado com `!texto.trim() \|\| enviando` |  |
| Janela Novo grupo: nome, participantes, Criar e Cancelar | `ChatWidget.tsx:1102` | Criar desligado com `!novoGrupoNome.trim() \|\| novoGrupoMembros.size === 0 \|\| criandoGrupo` |  |
| Janela do grupo: quem criou, participantes, quem é admin | `ChatWidget.tsx:1142` | `modalInfoGrupo && salaAtiva?.tipo === 'grupo'` |  |
| Remover participante (pergunta) | `ChatWidget.tsx:1164` | `souAdmin(salaAtiva) && String(m.id) !== uid` |  |
| Adicionar participante pela busca (até 5 nomes) | `ChatWidget.tsx:1177` | `souAdmin(salaAtiva)` |  |
| Sair do grupo (pergunta) e Fechar | `ChatWidget.tsx:1186` | sempre |  |
| Janela Compartilhar: busca em licitações e CRM, buscando, falha, nada encontrado | `ChatWidget.tsx:1198` | `compartilharBuscando`; `compartilharErro`; `compartilharBusca.trim().length >= 2` |  |
| Escolher o processo envia na conversa | `ChatWidget.tsx:1217` | sempre |  |
| Mensagem nova ao vivo; releitura a cada 30 s (selo) e 6 s (conversa aberta), só com a aba à vista | `ChatWidget.tsx:402` | sempre |  |
| No celular o chat ocupa a tela toda | `responsivo.css:185` | toque |  |

## Recados do sistema (📌)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Bolinha no canto: abre o quadro e pode ser arrastada | `AvisoSistemaWidget.tsx:228` | `minimizado` |  |
| Quantos recados e a cor do mais grave; pulsa quando é alta | `AvisoSistemaWidget.tsx:230` | `avisos.length > 0`; pulsa com `topCrit === 'alta'` |  |
| Arrastar o quadro pelo cabeçalho | `AvisoSistemaWidget.tsx:243` | sempre |  |
| Novo recado / fechar o formulário (pergunta se há algo escrito) | `AvisoSistemaWidget.tsx:254` | `podePublicar`; desligado com `ocupado` |  |
| Minimizar (pergunta se há algo escrito) | `AvisoSistemaWidget.tsx:267` | sempre |  |
| Formulário: título, mensagem, de quem, gravidade, permanente ou válido até | `AvisoSistemaWidget.tsx:283` | `mostraForm`; validade com `!form.permanente` |  |
| Publicar / Salvar alterações | `AvisoSistemaWidget.tsx:327` | desligado com `ocupado \|\| faltaTextoNoAviso(form)` |  |
| "Não foi possível ler os avisos", com Tentar de novo | `AvisoSistemaWidget.tsx:339` | `erro` |  |
| Carregando e "Nenhum aviso ativo" | `AvisoSistemaWidget.tsx:348` | `!lido`; `lido && !erro && avisos.length === 0` |  |
| Cada recado: título, de quem, gravidade, mensagem com links, autor, data e validade | `AvisoSistemaWidget.tsx:367` | sempre |  |
| Editar | `AvisoSistemaWidget.tsx:376` | `podeMexerNoAviso(eu, av)`; desligado com `ocupado` |  |
| Excluir (pergunta) | `AvisoSistemaWidget.tsx:379` | `podeMexerNoAviso(eu, av)`; desligado com `ocupado` |  |

## Alertas de contato

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Janela "Contato em 15 minutos": título, hora, contato, telefone, órgão | `ContatoAlertWidget.tsx:51` | `popup15 && alertas15.length > 0` (de 15 min antes a 5 min depois) |  |
| Entendido (só ele fecha; o clique fora não) | `ContatoAlertWidget.tsx:85` | sempre |  |
| Aviso "contatos em 2 dias", com fechar | `ContatoAlertWidget.tsx:93` | `banner2d && alertas2d.length > 0` |  |
| Fechado não volta no mesmo dia | `ContatoAlertWidget.tsx:46` | sempre |  |
| Conferência a cada minuto | `ContatoAlertWidget.tsx:166` | `currentUser?.nome` |  |
| Aviso "Contato comercial HOJE" (vermelho), do vendedor e do gestor dele | `ContatoComercialAlertWidget.tsx:138` | `showHoje && alertasHoje.length > 0` |  |
| Aviso "Contato comercial amanhã" (âmbar), acima do de hoje | `ContatoComercialAlertWidget.tsx:141` | `showAmanha && alertasAmanha.length > 0` |  |
| Clicar (ou Enter) no contato abre o card no CRM e o tira do aviso | `ContatoComercialAlertWidget.tsx:128` | sempre |  |
| Fechar o aviso | `ContatoComercialAlertWidget.tsx:47` | sempre |  |
| Conferência a cada 5 minutos | `ContatoComercialAlertWidget.tsx:110` | `currentUser?.id` |  |
