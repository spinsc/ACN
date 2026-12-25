# Inventário: etapa 1b (painéis da casca)

Feito sobre `origin/main` b92a7b45. Linhas da versão no ar.

**Só desta tela:** `MencoesInboxPanel.tsx`, `AvisosOpPanel.tsx`, `AnaliseInboxPanel.tsx`, `ChatWidget.tsx`, `AvisoSistemaWidget.tsx`, `ContatoAlertWidget.tsx`, `ContatoComercialAlertWidget.tsx` e, em `ComprasFluxo.tsx`, `CartaoAlerta`, `AlertasComprasPanel` e `JanelaParadasObrigatoria` (o resto dele é da etapa 10).
**Também usados fora (não mudam):** `AnaliseWidget.tsx` (parecer, etapa 2b), `AvisosRegras.ts`, `AvisosGravacao.ts`, `CalendarioAviso.ts`, `ArquivoPrivadoTela.tsx`, `Linkify.tsx`, `Interface.tsx`, `Feedback.tsx`, `responsivo.css`. A janela da OP aberta pelos Avisos é da etapa 2.
**Mudam por causa dos painéis:** `DashboardTab.tsx` (só onde os monta), `VisualNovoJanela.tsx`, `visual-novo-casca.css`.

## Menções

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir pelo cabeçalho; o painel fica por cima da tela | `DashboardTab.tsx:1821` | `showMencoesPanel` | `DashboardTab.tsx:1824` |
| Total de pendentes no topo e no botão do cabeçalho, sem depender dos filtros | `MencoesInboxPanel.tsx:222` | sempre | `MencoesInboxPanel.tsx:351` |
| Fechar pelo X | `MencoesInboxPanel.tsx:364` | sempre | `MencoesInboxPanel.tsx:350` |
| Fechar clicando fora (pergunta se há resposta escrita: é uma das janelas do clicar fora) | `MencoesInboxPanel.tsx:348` | sempre | `VisualNovoPaineis.tsx:27` |
| Marcar todas como resolvidas (as do setor filtrado) | `MencoesInboxPanel.tsx:371` | `pendentesCount > 0` | `MencoesInboxPanel.tsx:354` |
| Todas lidas (as do setor filtrado) | `MencoesInboxPanel.tsx:374` | `naoLidasCount > 0` | `MencoesInboxPanel.tsx:355` |
| Filtro Pendentes, Resolvidas, Todas | `MencoesInboxPanel.tsx:381` | sempre | `MencoesInboxPanel.tsx:360` |
| Filtro de setor, só com as abas da pessoa | `MencoesInboxPanel.tsx:384` | `setorOpcoes.length > 1`; opções por `semRestricao \|\| abas.includes(k)` | `MencoesInboxPanel.tsx:363` |
| Carregando | `MencoesInboxPanel.tsx:403` | `loading` | `MencoesInboxPanel.tsx:376` |
| Lista vazia, com a frase de cada filtro | `MencoesInboxPanel.tsx:409` | `!loading && mencoes.length === 0` | `MencoesInboxPanel.tsx:382` |
| Cartão: nova, lida ou resolvida | `MencoesInboxPanel.tsx:422` | por `m.resolvida` e `m.lida` | `MencoesInboxPanel.tsx:395` |
| Quem mencionou e quando | `MencoesInboxPanel.tsx:433` | sempre | `MencoesInboxPanel.tsx:399` |
| O que é (contexto), descrição e campo | `MencoesInboxPanel.tsx:441` | `m.contexto_descricao`; `m.campo` | `MencoesInboxPanel.tsx:402` |
| Descrição clicável abre o registro | `MencoesInboxPanel.tsx:444` | `m.contexto_id` | `MencoesInboxPanel.tsx:408` |
| Trecho do texto, até 200 letras | `MencoesInboxPanel.tsx:459` | `m.texto_trecho` | `MencoesInboxPanel.tsx:416` |
| Botão com o nome da aba de destino abre o registro | `MencoesInboxPanel.tsx:467` | `m.aba_destino && onNavigate` | `MencoesInboxPanel.tsx:424` |
| Abrir marca como lida; OP e demanda abrem por cima; CRM e licitação abrem o card; o resto troca de aba com o recado; viagem de quem não tem a aba não troca | `MencoesInboxPanel.tsx:317` | por `m.contexto` | `MencoesInboxPanel.tsx:324` |
| Marcar lida | `MencoesInboxPanel.tsx:471` | `!m.lida && !m.resolvida`; desligado com `isMarcando` | `MencoesInboxPanel.tsx:429` |
| Selo "Lida" | `MencoesInboxPanel.tsx:476` | `m.lida && !m.resolvida` | `MencoesInboxPanel.tsx:434` |
| Responder / Cancelar resposta | `MencoesInboxPanel.tsx:480` | `!m.resolvida && !CONTEXTOS_SEM_RESPOSTA.has(m.contexto) && !CAMPOS_SEM_RESPOSTA.has(m.campo)` | `MencoesInboxPanel.tsx:438` |
| Caixa de resposta: uma aberta por vez, o texto de cada menção fica guardado | `MencoesInboxPanel.tsx:505` | `respondendoId === m.id` | `MencoesInboxPanel.tsx:461` |
| Enviar resposta: grava na tela de origem e resolve | `MencoesInboxPanel.tsx:512` | desligado com `enviando[m.id] \|\| !(textosResposta[m.id] \|\| '').trim()` | `MencoesInboxPanel.tsx:468` |
| Aviso quando não dá para responder por aqui | `MencoesInboxPanel.tsx:303` | `!ok` | `MencoesInboxPanel.tsx:310` |
| Marcar como resolvida | `MencoesInboxPanel.tsx:484` | `!m.resolvida`; desligado com `isMarcando` | `MencoesInboxPanel.tsx:442` |
| Selo "Resolvida por" e Reabrir | `MencoesInboxPanel.tsx:492` | `m.resolvida`; desligado com `isMarcando` | `MencoesInboxPanel.tsx:448` |
| Contagem no pé e Atualizar | `MencoesInboxPanel.tsx:527` | sempre | `MencoesInboxPanel.tsx:372` |

## Avisos (datas para cuidar e andamento das OPs)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir pelo cabeçalho ou pelos avisos de Compras | `DashboardTab.tsx:1813` | `showAvisosOp` | `DashboardTab.tsx:1816` |
| Contagem no topo e no botão do cabeçalho | `AvisosOpPanel.tsx:165` | `datas.length \|\| avisos.length`; senão "Nenhum aviso no momento" | `AvisosOpPanel.tsx:163` |
| Já cuidei de todas (pergunta antes) | `AvisosOpPanel.tsx:171` | `datas.length > 0`; desligado com `dispensando` | `AvisosOpPanel.tsx:168` |
| Limpar avisos de OP (pergunta antes) | `AvisosOpPanel.tsx:176` | `avisos.length > 0`; desligado com `limpando` | `AvisosOpPanel.tsx:173` |
| Fechar pelo X e clicando fora | `AvisosOpPanel.tsx:180` | sempre | `AvisosOpPanel.tsx:161` |
| Carregando | `AvisosOpPanel.tsx:186` | `loading` | `AvisosOpPanel.tsx:179` |
| "Não foi possível ler as datas", com Tentar de novo | `AvisosOpPanel.tsx:187` | `erroDatas` | `AvisosOpPanel.tsx:180` |
| Lista vazia, com o que aparece ali | `AvisosOpPanel.tsx:191` | `!loading && !erroDatas && avisos.length === 0 && datas.length === 0` | `AvisosOpPanel.tsx:185` |
| Título "Datas para cuidar" | `AvisosOpPanel.tsx:194` | `datas.length > 0` | `AvisosOpPanel.tsx:188` |
| Cada data: o que é, situação com cor, quando chegou e o texto | `AvisosOpPanel.tsx:200` | sempre | `AvisosOpPanel.tsx:194` |
| Já cuidei (com a dica do que acontece) | `AvisosOpPanel.tsx:206` | sempre | `AvisosOpPanel.tsx:200` |
| Abrir a data na tela de origem | `AvisosOpPanel.tsx:207` | sempre | `AvisosOpPanel.tsx:201` |
| Título "Andamento das OPs" | `AvisosOpPanel.tsx:212` | `avisos.length > 0 && datas.length > 0` | `AvisosOpPanel.tsx:206` |
| Cada aviso de OP: descrição, quando, texto e por quem | `AvisosOpPanel.tsx:216` | sempre | `AvisosOpPanel.tsx:210` |
| Limpar este aviso | `AvisosOpPanel.tsx:218` | sempre | `AvisosOpPanel.tsx:211` |
| Abrir OP: a janela completa por cima do painel | `AvisosOpPanel.tsx:224` | `a.contexto_id` | `AvisosOpPanel.tsx:217` |
| Aviso de OP não encontrada | `AvisosOpPanel.tsx:148` | `!data` | `AvisosOpPanel.tsx:156` |

## Análises

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir pelo cabeçalho | `DashboardTab.tsx:1789` | `showAnalisePanel` | `DashboardTab.tsx:1792` |
| Total aguardando, sem depender dos filtros | `AnaliseInboxPanel.tsx:168` | `pendentesGlobal > 0`; senão "Nenhuma pendência no momento" | `AnaliseInboxPanel.tsx:157` |
| Fechar pelo X e clicando fora | `AnaliseInboxPanel.tsx:172` | sempre | `AnaliseInboxPanel.tsx:156` |
| Filtro Pendentes, Concluídas, Todas | `AnaliseInboxPanel.tsx:177` | sempre | `AnaliseInboxPanel.tsx:160` |
| Filtro de setor, só com os que a pessoa analisa | `AnaliseInboxPanel.tsx:180` | `setorOpcoes.length > 1` | `AnaliseInboxPanel.tsx:163` |
| Carregando | `AnaliseInboxPanel.tsx:198` | `loading` | `AnaliseInboxPanel.tsx:176` |
| Lista vazia, com a frase de cada filtro | `AnaliseInboxPanel.tsx:205` | `!loading && analisesFiltradas.length === 0` | `AnaliseInboxPanel.tsx:183` |
| Cartão da solicitação: origem, número, situação, título, quem pediu e quando | `AnaliseInboxPanel.tsx:237` | cor por `sol.status` | `AnaliseInboxPanel.tsx:210` |
| Abrir e recolher os setores (começa aberto) | `AnaliseInboxPanel.tsx:225` | sempre | `AnaliseInboxPanel.tsx:209` |
| Abrir no CRM / Abrir Licitações | `AnaliseInboxPanel.tsx:255` | `onNavigate` | `AnaliseInboxPanel.tsx:226` |
| Cancelar a solicitação (pede o motivo) | `AnaliseInboxPanel.tsx:262` | `podeCancelarAnalise(sol, currentUser)` | `AnaliseInboxPanel.tsx:232` |
| Quem cancelou, quando e por quê | `AnaliseInboxPanel.tsx:271` | `solCancelada` | `AnaliseInboxPanel.tsx:241` |
| Admin vê todos os setores; os outros, só os seus | `AnaliseInboxPanel.tsx:285` | `veTodosSetores \|\| setorOpcoes.includes(s.setor)` | `AnaliseInboxPanel.tsx:254` |
| "Nenhum setor cadastrado" | `AnaliseInboxPanel.tsx:283` | `setores.length === 0` | `AnaliseInboxPanel.tsx:252` |
| Setor concluído: por quem, quando e a marca de editada | `AnaliseInboxPanel.tsx:302` | `concluido` | `AnaliseInboxPanel.tsx:271` |
| Reabrir o setor | `AnaliseInboxPanel.tsx:304` | `concluido && !solCancelada` | `AnaliseInboxPanel.tsx:273` |
| Parecer, com Editar para o autor | `AnaliseInboxPanel.tsx:312` | `concluido`; editar por `podeEditarParecerDaAnalise` | `AnaliseInboxPanel.tsx:281` |
| Observação e Concluir este setor (pergunta antes) | `AnaliseInboxPanel.tsx:331` | `!concluido && !cancelado`; desligado com `salvandoSetor` | `AnaliseInboxPanel.tsx:300` |
| Contagem no pé e Atualizar | `AnaliseInboxPanel.tsx:350` | sempre | `AnaliseInboxPanel.tsx:172` |

## Avisos de Compras e janela das paradas (`ComprasFluxo.tsx`, só esta parte)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir pelo cabeçalho | `DashboardTab.tsx:1799` | `showAlertasCompras` (Compras e Almoxarifado) | `DashboardTab.tsx:1802` |
| Quantas precisam de resposta | `ComprasFluxo.tsx:1194` | `alertas.length`; "Carregando…" com `alertas === null` | `ComprasFluxo.tsx:1193` |
| Datas e avisos de OP, com a contagem | `ComprasFluxo.tsx:1196` | `onAvisosOp` | `ComprasFluxo.tsx:1197` |
| Abrir Compras | `ComprasFluxo.tsx:1197` | `onAbrirCompras` (a casca só passa com `isVisible('compras')`) | `ComprasFluxo.tsx:1198` |
| Fechar pelo X e clicando fora | `ComprasFluxo.tsx:1198` | sempre | `ComprasFluxo.tsx:1192` |
| "Não foi possível ler os avisos", com Tentar de novo | `ComprasFluxo.tsx:1201` | `erroLeitura` | `ComprasFluxo.tsx:1201` |
| Lista vazia, com o que aparece ali | `ComprasFluxo.tsx:1204` | `alertas !== null && alertas.length === 0 && !erroLeitura` | `ComprasFluxo.tsx:1205` |
| Grupo das paradas (motivo obrigatório) | `ComprasFluxo.tsx:1207` | `parados.length > 0` | `ComprasFluxo.tsx:1208` |
| Grupo das entregas atrasadas (posição) | `ComprasFluxo.tsx:1209` | `entregas.length > 0` | `ComprasFluxo.tsx:1210` |
| Cartão: número, situação, fornecedor, reprocesso, descrição, quem pediu, comprador, prazo | `ComprasFluxo.tsx:1148` | `entrega && alerta.varias`; `p.reprocessos > 0` | `ComprasFluxo.tsx:1152` |
| Justificativa, com a pergunta de cada caso | `ComprasFluxo.tsx:1162` | sempre | `ComprasFluxo.tsx:1166` |
| Registrar motivo / Registrar posição | `ComprasFluxo.tsx:1164` | desligado com `salvando`; vazio avisa | `ComprasFluxo.tsx:1168` |
| Janela obrigatória das paradas: sem X, o clique fora não fecha | `ComprasFluxo.tsx:1218` | `parados.length`; a casca só monta com `perfil === 'Compras' && !sessaoOriginalAdmin` | `ComprasFluxo.tsx:1217` |

## Chat

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Botão flutuante abre e fecha | `ChatWidget.tsx:1238` | sempre | `ChatWidget.tsx:1121` |
| Número de não lidas no botão ("99+") | `ChatWidget.tsx:1242` | `naoLidas > 0`; pulsa com `temNaoLidas && !aberto` | `ChatWidget.tsx:1123` |
| Aviso de mensagem nova por 8 segundos, com som | `ChatWidget.tsx:254` | mensagem de sala que não está aberta | `ChatWidget.tsx:276` |
| Clicar no aviso abre a conversa | `ChatWidget.tsx:761` | `toast` | `ChatWidget.tsx:794` |
| Silenciar e fechar o aviso | `ChatWidget.tsx:773` | `toast` | `ChatWidget.tsx:792` |
| Silenciar pelo cabeçalho (fica guardado no navegador) | `ChatWidget.tsx:813` | sempre | `ChatWidget.tsx:781` |
| Fechar o chat | `ChatWidget.tsx:816` | `aberto` | `ChatWidget.tsx:825` |
| Novo grupo | `ChatWidget.tsx:807` | `view === 'lista'` | `ChatWidget.tsx:821` |
| Voltar à lista | `ChatWidget.tsx:792` | `view === 'sala'` | `ChatWidget.tsx:809` |
| Nome da conversa; no grupo, quantos participantes e o clique abre as informações | `ChatWidget.tsx:800` | `salaAtiva?.tipo === 'grupo'` | `ChatWidget.tsx:814` |
| Buscar conversa ou pessoa, e limpar | `ChatWidget.tsx:831` | limpar com `busca` | `ChatWidget.tsx:831` |
| "Não foi possível carregar as conversas / as pessoas", com Tentar de novo | `ChatWidget.tsx:847` | `erroSalas \|\| erroUsuarios` | `ChatWidget.tsx:838` |
| Conversas por atividade: nome, hora, prévia, não lidas | `ChatWidget.tsx:857` | `salasOrdenadas.length > 0` | `ChatWidget.tsx:846` |
| Abrir a conversa | `ChatWidget.tsx:868` | sempre | `ChatWidget.tsx:854` |
| Apagar a conversa ou sair do grupo, com Sim e Não na linha | `ChatWidget.tsx:892` | `confirmDelete === s.id` | `ChatWidget.tsx:868` |
| Nova conversa: pessoas sem conversa, sem as afastadas ou de férias | `ChatWidget.tsx:926` | `usuariosParaNovaDM.length > 0 \|\| (busca && salasOrdenadas.length === 0)` | `ChatWidget.tsx:891` |
| "Nenhum usuário encontrado" | `ChatWidget.tsx:923` | `usuariosParaNovaDM.length === 0 && busca` | `ChatWidget.tsx:889` |
| "Nenhum usuário disponível" e "Todas as conversas iniciadas!" | `ChatWidget.tsx:942` | sem salas, sem busca e sem erro | `ChatWidget.tsx:903` |
| "Não foi possível carregar as mensagens", com Tentar de novo | `ChatWidget.tsx:960` | `mensagens.length === 0 && erroMensagens` | `ChatWidget.tsx:918` |
| "Nenhuma mensagem ainda" | `ChatWidget.tsx:489` | `mensagens.length === 0 && !erroMensagens` | `ChatWidget.tsx:511` |
| Mensagens por dia, as minhas à direita, nome de quem enviou, hora, "enviando…" | `ChatWidget.tsx:968` | nome com `!proprio && !mesmaPess` | `ChatWidget.tsx:924` |
| Mensagem apagada e anexo apagado | `ChatWidget.tsx:995` | `m.apagada_em`; `m.anexo_apagado_em` | `ChatWidget.tsx:942` |
| Processo compartilhado: abre a licitação ou o card | `ChatWidget.tsx:1001` | `!m.apagada_em && m.ref_contexto_id` | `ChatWidget.tsx:947` |
| Imagem: vê, abre e baixa | `ChatWidget.tsx:1025` | `ehImagem(m.anexo_tipo)` | `ChatWidget.tsx:965` |
| Outro arquivo: abre e baixa | `ChatWidget.tsx:1028` | `m.anexo_url && !m.anexo_apagado_em` | `ChatWidget.tsx:968` |
| Links no texto | `ChatWidget.tsx:1042` | `m.texto` | `ChatWidget.tsx:980` |
| Apagar a mensagem (pergunta; até 48 h; só a própria) | `ChatWidget.tsx:1052` | `podeApagar(m)` | `ChatWidget.tsx:987` |
| Apagar só o anexo | `ChatWidget.tsx:1058` | `m.anexo_url && !m.anexo_apagado_em && m.texto` | `ChatWidget.tsx:989` |
| Anexar arquivo (até 15 MB; aceita arrastar) | `ChatWidget.tsx:1075` | desligado com `enviandoAnexo` | `ChatWidget.tsx:1005` |
| Compartilhar processo | `ChatWidget.tsx:1080` | sempre | `ChatWidget.tsx:1008` |
| Escrever e enviar com Enter ou pelo botão | `ChatWidget.tsx:1089` | desligado com `!texto.trim() \|\| enviando` | `ChatWidget.tsx:1014` |
| Janela Novo grupo: nome, participantes, Criar e Cancelar | `ChatWidget.tsx:1102` | Criar desligado com `!novoGrupoNome.trim() \|\| novoGrupoMembros.size === 0 \|\| criandoGrupo` | `ChatWidget.tsx:1024` |
| Janela do grupo: quem criou, participantes, quem é admin | `ChatWidget.tsx:1142` | `modalInfoGrupo && salaAtiva?.tipo === 'grupo'` | `ChatWidget.tsx:1053` |
| Remover participante (pergunta) | `ChatWidget.tsx:1164` | `souAdmin(salaAtiva) && String(m.id) !== uid` | `ChatWidget.tsx:1070` |
| Adicionar participante pela busca (até 5 nomes) | `ChatWidget.tsx:1177` | `souAdmin(salaAtiva)` | `ChatWidget.tsx:1084` |
| Sair do grupo (pergunta) e Fechar | `ChatWidget.tsx:1186` | sempre | `ChatWidget.tsx:1057` |
| Janela Compartilhar: busca em licitações e CRM, buscando, falha, nada encontrado | `ChatWidget.tsx:1198` | `compartilharBuscando`; `compartilharErro`; `compartilharBusca.trim().length >= 2` | `ChatWidget.tsx:1096` |
| Escolher o processo envia na conversa | `ChatWidget.tsx:1217` | sempre | `ChatWidget.tsx:1109` |
| Mensagem nova ao vivo; releitura a cada 30 s (selo) e 6 s (conversa aberta), só com a aba à vista | `ChatWidget.tsx:402` | sempre | `ChatWidget.tsx:424` |
| No celular o chat ocupa a tela toda | `responsivo.css:185` | toque | `responsivo.css:185` |

## Recados do sistema (📌)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Bolinha no canto: abre o quadro e pode ser arrastada | `AvisoSistemaWidget.tsx:228` | `minimizado` | `AvisoSistemaWidget.tsx:235` |
| Quantos recados e a cor do mais grave; pulsa quando é alta | `AvisoSistemaWidget.tsx:230` | `avisos.length > 0`; pulsa com `topCrit === 'alta'` | `AvisoSistemaWidget.tsx:237` |
| Arrastar o quadro pelo cabeçalho | `AvisoSistemaWidget.tsx:243` | sempre | `AvisoSistemaWidget.tsx:251` |
| Novo recado / fechar o formulário (pergunta se há algo escrito) | `AvisoSistemaWidget.tsx:254` | `podePublicar`; desligado com `ocupado` | `AvisoSistemaWidget.tsx:263` |
| Minimizar (pergunta se há algo escrito) | `AvisoSistemaWidget.tsx:267` | sempre | `AvisoSistemaWidget.tsx:275` |
| Formulário: título, mensagem, de quem, gravidade, permanente ou válido até | `AvisoSistemaWidget.tsx:283` | `mostraForm`; validade com `!form.permanente` | `AvisoSistemaWidget.tsx:290` |
| Publicar / Salvar alterações | `AvisoSistemaWidget.tsx:327` | desligado com `ocupado \|\| faltaTextoNoAviso(form)` | `AvisoSistemaWidget.tsx:337` |
| "Não foi possível ler os avisos", com Tentar de novo | `AvisoSistemaWidget.tsx:339` | `erro` | `AvisoSistemaWidget.tsx:349` |
| Carregando e "Nenhum aviso ativo" | `AvisoSistemaWidget.tsx:348` | `!lido`; `lido && !erro && avisos.length === 0` | `AvisoSistemaWidget.tsx:358` |
| Cada recado: título, de quem, gravidade, mensagem com links, autor, data e validade | `AvisoSistemaWidget.tsx:367` | sempre | `AvisoSistemaWidget.tsx:373` |
| Editar | `AvisoSistemaWidget.tsx:376` | `podeMexerNoAviso(eu, av)`; desligado com `ocupado` | `AvisoSistemaWidget.tsx:382` |
| Excluir (pergunta) | `AvisoSistemaWidget.tsx:379` | `podeMexerNoAviso(eu, av)`; desligado com `ocupado` | `AvisoSistemaWidget.tsx:385` |

## Alertas de contato

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Janela "Contato em 15 minutos": título, hora, contato, telefone, órgão | `ContatoAlertWidget.tsx:51` | `popup15 && alertas15.length > 0` (de 15 min antes a 5 min depois) | `ContatoAlertWidget.tsx:59` |
| Entendido (só ele fecha; o clique fora não) | `ContatoAlertWidget.tsx:85` | sempre | `ContatoAlertWidget.tsx:64` |
| Aviso "contatos em 2 dias", com fechar | `ContatoAlertWidget.tsx:93` | `banner2d && alertas2d.length > 0` | `ContatoAlertWidget.tsx:82` |
| Fechado não volta no mesmo dia | `ContatoAlertWidget.tsx:46` | sempre | `ContatoAlertWidget.tsx:54` |
| Conferência a cada minuto | `ContatoAlertWidget.tsx:166` | `currentUser?.nome` | `ContatoAlertWidget.tsx:153` |
| Aviso "Contato comercial HOJE" (vermelho), do vendedor e do gestor dele | `ContatoComercialAlertWidget.tsx:138` | `showHoje && alertasHoje.length > 0` | `ContatoComercialAlertWidget.tsx:145` |
| Aviso "Contato comercial amanhã" (âmbar), acima do de hoje | `ContatoComercialAlertWidget.tsx:141` | `showAmanha && alertasAmanha.length > 0` | `ContatoComercialAlertWidget.tsx:142` |
| Clicar (ou Enter) no contato abre o card no CRM e o tira do aviso | `ContatoComercialAlertWidget.tsx:128` | sempre | `ContatoComercialAlertWidget.tsx:132` |
| Fechar o aviso | `ContatoComercialAlertWidget.tsx:47` | sempre | `ContatoComercialAlertWidget.tsx:53` |
| Conferência a cada 5 minutos | `ContatoComercialAlertWidget.tsx:110` | `currentUser?.id` | `ContatoComercialAlertWidget.tsx:114` |

## O que mudou de lugar ou de forma

- As quatro gavetas são a mesma peça (`GavetaVn`), com o X, as ações em massa e os filtros sempre no mesmo lugar.
- O cartão da análise abria e recolhia por clique em qualquer ponto; agora é o título, que também funciona pelo teclado. A cancelada deixou de ser vermelha (vermelho é só alerta, R14). Os botões do cartão deixaram de precisar barrar esse clique.
- O aviso de mensagem nova do chat abria por clique em qualquer ponto; agora, pelo nome da conversa e pelo texto; o som e o fechar são botões à parte.
- Os avisos de contato ficam numa pilha só no canto (`.acn-cta-pilha`, montada na casca): antes o de 2 dias e o do dia abriam um em cima do outro, por baixo do 💬. A janela dos 15 minutos é desenhada direto no corpo da página para continuar por cima de tudo.
- A janela da OP aberta pelos Avisos é desenhada fora da gaveta, por cima dela.
- Com uma gaveta aberta, o 📌, o 💬 e a pilha de contatos saem de cima do rodapé dela também no computador (no toque o 📌 e o 💬 já saíam).
- Acrescentado: leitura recusada em Menções, Análises e andamento das OPs diz que não leu (antes parecia "nenhuma pendência"); trocar um filtro da gaveta não conta como "algo mudou" ao clicar fora.

## Travas (`travas.cjs`)

Nenhuma consulta, gravação ou regra de permissão mudou de quantidade.
