# Inventário: etapa 1 (casca)

Feito sobre `origin/main` e65fc55c. Linhas da versão no ar.

**Só desta tela:** `DashboardTab.tsx` (só a casca; o conteúdo do Dashboard geral é da etapa 24), `useNavegacao.ts`, `utils/menuLateral.ts`, `AvisoDeEndereco.tsx`, `FaixaDeConexao.tsx`, `CarregarTela.tsx`, `endereco.css`, `conexao.css`, `index.html`.
**Também usados fora:** `Interface.tsx`, `Feedback.tsx`, `Icone.tsx`, `Rotas.ts`, `EnderecoDoNavegador.ts`, `RegistroNoEndereco.ts`, `OpNoEndereco.ts`, `SearchUtils.ts`, `utils/permissoes.ts` (nenhum muda). `FaixaDeConexao` aparece também na tela de entrada (etapa 28) e `CarregarTela` dentro de outras telas.
**Painéis abertos pela casca** (Menções, Avisos, Análises, chat, recados, alertas de contato, avisos de compras): etapa 1b; aqui só o botão que os abre.

## Menu

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir e fechar o menu pelo botão | `DashboardTab.tsx:1535` | sempre | `VisualNovoCasca.tsx:153` (tela estreita); na larga, o grupo no trilho, `VisualNovoCasca.tsx:63` |
| Soma dos avisos dos itens no botão do menu ("9+" acima de 9) | `DashboardTab.tsx:1444`, `:1541` | `!sidebarOpen && totalAvisosMenu > 0` | `VisualNovoCasca.tsx:156` (tela estreita); na larga, a soma de cada grupo no trilho, `VisualNovoCasca.tsx:69` |
| Fechar clicando fora | `DashboardTab.tsx:1455` | `sidebarOpen` | `DashboardTab.tsx:1385` |
| Fechar com Esc | `DashboardTab.tsx:960` | `sidebarOpen` | `DashboardTab.tsx:763` |
| Grupos de telas com título | `DashboardTab.tsx:1463` | grupo com ao menos um item em `isVisible(item.id)` | `DashboardTab.tsx:1339`, `VisualNovoCasca.tsx:95`; o do início ganhou o título "Geral" |
| Abrir e recolher cada grupo | `DashboardTab.tsx:1471` | todos menos o do início | `VisualNovoCasca.tsx:96` (tela estreita); na larga, trocar de grupo no trilho |
| Ao abrir, só o grupo da tela atual vem aberto | `DashboardTab.tsx:1537`, `utils/menuLateral.ts` | ao abrir | `DashboardTab.tsx:1360`, `utils/menuLateral.ts:9` |
| Ir para a tela (e fechar o menu) | `DashboardTab.tsx:1488` | `isVisible(item.id)` | `VisualNovoCasca.tsx:103`, `DashboardTab.tsx:1365` |
| Tela atual marcada (`aria-current`) | `DashboardTab.tsx:1486` | `activeTab === item.id` | `VisualNovoCasca.tsx:104` |
| Contador de análises em Engenharia e Adaptação | `DashboardTab.tsx:1493` | `analisesPorSetor` de Engenharia + Prazo; Producao; `n > 0` | `DashboardTab.tsx:1340`, `VisualNovoCasca.tsx:107` |
| Contador de OPs esperando o PCP, vermelho com OP parada | `DashboardTab.tsx:1500` | `item.id === 'pcp' && !!esperaPcp?.esperando`; `esperaPcp.paradas > 0` | `DashboardTab.tsx:1348` |
| Contador de compras esperando a aprovação | `DashboardTab.tsx:1504` | `item.id === 'compras' && comprasEsperando > 0` (só quem aprova) | `DashboardTab.tsx:1352` |
| Marca do parceiro Motorola | `DashboardTab.tsx:1513` | sempre, no pé do menu | `VisualNovoCasca.tsx:114` |
| Cor de cada setor (`data-cor`) | `DashboardTab.tsx:214` | menu, faixa sob o cabeçalho e aba escolhida das telas antigas | `VisualNovoCasca.tsx:103` no desenho da tela no menu; a aba escolhida das telas antigas não muda; a faixa sob o cabeçalho saiu (seção 7 do plano) |

## Cabeçalho

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Logo leva à tela inicial | `DashboardTab.tsx:1545` | escondido abaixo de 700 px | `VisualNovoCasca.tsx:52` e `DashboardTab.tsx:1399`; agora também no celular |
| Caminho "grupo › tela" | `DashboardTab.tsx:1551` | grupo escondido no início e em tela estreita | `DashboardTab.tsx:1409` |
| "Conferindo…", "Sem acesso" ou "Início" sem tela aberta | `DashboardTab.tsx:1563` | `bloqueio` | `DashboardTab.tsx:1415` |
| Busca geral: digitar, "buscando…", limpar, Ctrl K | `DashboardTab.tsx:1567`, `:946`, `:1399` | sempre; `Ctrl K` só com a busca vazia | `DashboardTab.tsx:1427` |
| Resultados por tipo, com o trecho marcado, o campo em que bateu e a situação | `DashboardTab.tsx:1594` | `showGlobalRes` | `DashboardTab.tsx:1457` |
| "Nenhum resultado" e a contagem no pé | `DashboardTab.tsx:1597`, `:1660` | `globalResultados.length === 0 && !globalBuscando` | `DashboardTab.tsx:1444` |
| Clicar no resultado abre o registro | `DashboardTab.tsx:1406` | por tipo; permissão conferida na navegação | `DashboardTab.tsx:1472`; agora também pelo teclado |
| Fechar os resultados clicando fora; reabrir ao voltar ao campo | `DashboardTab.tsx:968`, `:1575` | `globalResultados.length > 0` | `DashboardTab.tsx:1425` |
| Celular: lupa que abre e fecha a busca | `DashboardTab.tsx:1669` | toque até 639 px | `VisualNovoCasca.tsx:150` (botão Buscar da barra) |
| Menções, com contador | `DashboardTab.tsx:1680` | sempre; Enter e Espaço também | `DashboardTab.tsx:1513` |
| Avisos, com contador (âmbar quando há aviso de compra) | `DashboardTab.tsx:1688` | `usaAlertasCompras ? avisos de compras : avisos de OP` | `DashboardTab.tsx:1522` |
| Análise, com contador | `DashboardTab.tsx:1702` | `currentUser?.id` | `DashboardTab.tsx:1535` |
| Iniciais abrem o menu da pessoa (nome e perfil) | `DashboardTab.tsx:1712` | sempre | `DashboardTab.tsx:1542` |
| Administração | `DashboardTab.tsx:1725` | `isVisible('admin')` | `DashboardTab.tsx:1557` |
| Modo escuro e claro | `DashboardTab.tsx:1730` | sempre | `DashboardTab.tsx:1561` |
| Trocar senha | `DashboardTab.tsx:1733` | sempre | `DashboardTab.tsx:1564` |
| Sair | `DashboardTab.tsx:1736` | sempre | `DashboardTab.tsx:1567` |
| Cabeçalho e menu não saem no papel | `DashboardTab.tsx:420` | `@media print` | `visual-novo-casca.css:192` |

## Faixas, janela e avisos

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Faixa "Visualizando como …" com "Voltar ao Admin" | `DashboardTab.tsx:1745` | `sessaoOriginalAdmin` | `DashboardTab.tsx:1576` |
| "Sem internet neste aparelho" | `FaixaDeConexao.tsx:30` | `estado === 'sem_internet'` | `FaixaDeConexao.tsx:27` |
| "O sistema não está respondendo", com "Tentar agora" | `FaixaDeConexao.tsx:36` | `estado === 'sem_resposta'` | `FaixaDeConexao.tsx:34` |
| "A conexão voltou" | `FaixaDeConexao.tsx:44` | outro estado que não `ok` | `FaixaDeConexao.tsx:40` |
| "Conferindo o seu acesso" | `AvisoDeEndereco.tsx:13` | `bloqueio.tipo === 'conferindo'` | `AvisoDeEndereco.tsx:16` |
| "Você não tem acesso", com "Ir para a tela inicial" | `AvisoDeEndereco.tsx:20` | `semAcesso` | `AvisoDeEndereco.tsx:23` |
| "Carregando a tela…" | `CarregarTela.tsx:22` | arquivo da tela a caminho | `CarregarTela.tsx:22` |
| "Não foi possível abrir esta tela", com "Atualizar a página" | `CarregarTela.tsx:42` | `falhou` | `CarregarTela.tsx:41` |
| Janela Trocar senha: três campos, Enter no último, erro e sucesso, Cancelar | `DashboardTab.tsx:1860` | `modalSenha`; no primeiro acesso sem Cancelar e com o aviso âmbar | `DashboardTab.tsx:1734` |
| Aviso de erro inesperado: Atualizar, Copiar detalhes para a TI, fechar por 5 minutos | `index.html:12`, `:120` | erro que não tem aviso próprio | `index.html` (só as cores) |

## Navegação

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Uma função troca de tela e confere a permissão | `useNavegacao.ts:141` | `podeVer(id)` | `useNavegacao.ts:142`; com algo por salvar no detalhe pergunta antes, `useNavegacao.ts:56` |
| Abrir um registro numa tela, num passo só | `useNavegacao.ts:171` | `podeVer(tela)` | `useNavegacao.ts:173` |
| Eventos `acn:trocar-aba`, `acn:ir-para-aba` (com `depois`), `crm:navegar-sac`, `analise:abrir-origem` | `DashboardTab.tsx:983` a `:1011` | os de sempre | `DashboardTab.tsx:871` |
| Título da aba do navegador por tela | `DashboardTab.tsx:777` | sempre | `DashboardTab.tsx:668` |
| Voltar, Avançar, F5 e link colado | `useNavegacao.ts:125` | sempre | `useNavegacao.ts:128` |

**Diferenças que a `travas.cjs` aponta:** nenhuma consulta, gravação ou permissão mudou. `podeSairDoDetalhe(` e `detalheTemAlteracao(` são a pergunta de "não salvo" (R15), agora no menu, nos atalhos, no Sair e no Voltar ao Admin. `isVisible(` aparece menos vezes porque a lista de telas permitidas é montada uma vez (`gruposVisiveis`) para o trilho, o menu e a soma dos avisos, com a mesma regra.
