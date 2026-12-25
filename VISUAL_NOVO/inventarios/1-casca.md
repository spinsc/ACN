# Inventário: etapa 1 (casca)

Feito sobre `origin/main` e65fc55c. Linhas da versão no ar.

**Só desta tela:** `DashboardTab.tsx` (só a casca; o conteúdo do Dashboard geral é da etapa 24), `useNavegacao.ts`, `utils/menuLateral.ts`, `AvisoDeEndereco.tsx`, `FaixaDeConexao.tsx`, `CarregarTela.tsx`, `endereco.css`, `conexao.css`, `index.html`.
**Também usados fora:** `Interface.tsx`, `Feedback.tsx`, `Icone.tsx`, `Rotas.ts`, `EnderecoDoNavegador.ts`, `RegistroNoEndereco.ts`, `OpNoEndereco.ts`, `SearchUtils.ts`, `utils/permissoes.ts` (nenhum muda). `FaixaDeConexao` aparece também na tela de entrada (etapa 28) e `CarregarTela` dentro de outras telas.
**Painéis abertos pela casca** (Menções, Avisos, Análises, chat, recados, alertas de contato, avisos de compras): etapa 1b; aqui só o botão que os abre.

## Menu

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Abrir e fechar o menu pelo botão | `DashboardTab.tsx:1535` | sempre | |
| Soma dos avisos dos itens no botão do menu ("9+" acima de 9) | `DashboardTab.tsx:1444`, `:1541` | `!sidebarOpen && totalAvisosMenu > 0` | |
| Fechar clicando fora | `DashboardTab.tsx:1455` | `sidebarOpen` | |
| Fechar com Esc | `DashboardTab.tsx:960` | `sidebarOpen` | |
| Grupos de telas com título | `DashboardTab.tsx:1463` | grupo com ao menos um item em `isVisible(item.id)` | |
| Abrir e recolher cada grupo | `DashboardTab.tsx:1471` | todos menos o do início | |
| Ao abrir, só o grupo da tela atual vem aberto | `DashboardTab.tsx:1537`, `utils/menuLateral.ts` | ao abrir | |
| Ir para a tela (e fechar o menu) | `DashboardTab.tsx:1488` | `isVisible(item.id)` | |
| Tela atual marcada (`aria-current`) | `DashboardTab.tsx:1486` | `activeTab === item.id` | |
| Contador de análises em Engenharia e Adaptação | `DashboardTab.tsx:1493` | `analisesPorSetor` de Engenharia + Prazo; Producao; `n > 0` | |
| Contador de OPs esperando o PCP, vermelho com OP parada | `DashboardTab.tsx:1500` | `item.id === 'pcp' && !!esperaPcp?.esperando`; `esperaPcp.paradas > 0` | |
| Contador de compras esperando a aprovação | `DashboardTab.tsx:1504` | `item.id === 'compras' && comprasEsperando > 0` (só quem aprova) | |
| Marca do parceiro Motorola | `DashboardTab.tsx:1513` | sempre, no pé do menu | |
| Cor de cada setor (`data-cor`) | `DashboardTab.tsx:214` | menu, faixa sob o cabeçalho e aba escolhida das telas antigas | |

## Cabeçalho

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Logo leva à tela inicial | `DashboardTab.tsx:1545` | escondido abaixo de 700 px | |
| Caminho "grupo › tela" | `DashboardTab.tsx:1551` | grupo escondido no início e em tela estreita | |
| "Conferindo…", "Sem acesso" ou "Início" sem tela aberta | `DashboardTab.tsx:1563` | `bloqueio` | |
| Busca geral: digitar, "buscando…", limpar, Ctrl K | `DashboardTab.tsx:1567`, `:946`, `:1399` | sempre; `Ctrl K` só com a busca vazia | |
| Resultados por tipo, com o trecho marcado, o campo em que bateu e a situação | `DashboardTab.tsx:1594` | `showGlobalRes` | |
| "Nenhum resultado" e a contagem no pé | `DashboardTab.tsx:1597`, `:1660` | `globalResultados.length === 0 && !globalBuscando` | |
| Clicar no resultado abre o registro | `DashboardTab.tsx:1406` | por tipo; permissão conferida na navegação | |
| Fechar os resultados clicando fora; reabrir ao voltar ao campo | `DashboardTab.tsx:968`, `:1575` | `globalResultados.length > 0` | |
| Celular: lupa que abre e fecha a busca | `DashboardTab.tsx:1669` | toque até 639 px | |
| Menções, com contador | `DashboardTab.tsx:1680` | sempre; Enter e Espaço também | |
| Avisos, com contador (âmbar quando há aviso de compra) | `DashboardTab.tsx:1688` | `usaAlertasCompras ? avisos de compras : avisos de OP` | |
| Análise, com contador | `DashboardTab.tsx:1702` | `currentUser?.id` | |
| Iniciais abrem o menu da pessoa (nome e perfil) | `DashboardTab.tsx:1712` | sempre | |
| Administração | `DashboardTab.tsx:1725` | `isVisible('admin')` | |
| Modo escuro e claro | `DashboardTab.tsx:1730` | sempre | |
| Trocar senha | `DashboardTab.tsx:1733` | sempre | |
| Sair | `DashboardTab.tsx:1736` | sempre | |
| Cabeçalho e menu não saem no papel | `DashboardTab.tsx:420` | `@media print` | |

## Faixas, janela e avisos

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Faixa "Visualizando como …" com "Voltar ao Admin" | `DashboardTab.tsx:1745` | `sessaoOriginalAdmin` | |
| "Sem internet neste aparelho" | `FaixaDeConexao.tsx:30` | `estado === 'sem_internet'` | |
| "O sistema não está respondendo", com "Tentar agora" | `FaixaDeConexao.tsx:36` | `estado === 'sem_resposta'` | |
| "A conexão voltou" | `FaixaDeConexao.tsx:44` | outro estado que não `ok` | |
| "Conferindo o seu acesso" | `AvisoDeEndereco.tsx:13` | `bloqueio.tipo === 'conferindo'` | |
| "Você não tem acesso", com "Ir para a tela inicial" | `AvisoDeEndereco.tsx:20` | `semAcesso` | |
| "Carregando a tela…" | `CarregarTela.tsx:22` | arquivo da tela a caminho | |
| "Não foi possível abrir esta tela", com "Atualizar a página" | `CarregarTela.tsx:42` | `falhou` | |
| Janela Trocar senha: três campos, Enter no último, erro e sucesso, Cancelar | `DashboardTab.tsx:1860` | `modalSenha`; no primeiro acesso sem Cancelar e com o aviso âmbar | |
| Aviso de erro inesperado: Atualizar, Copiar detalhes para a TI, fechar por 5 minutos | `index.html:12`, `:120` | erro que não tem aviso próprio | |

## Navegação

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| Uma função troca de tela e confere a permissão | `useNavegacao.ts:141` | `podeVer(id)` | |
| Abrir um registro numa tela, num passo só | `useNavegacao.ts:171` | `podeVer(tela)` | |
| Eventos `acn:trocar-aba`, `acn:ir-para-aba` (com `depois`), `crm:navegar-sac`, `analise:abrir-origem` | `DashboardTab.tsx:983` a `:1011` | os de sempre | |
| Título da aba do navegador por tela | `DashboardTab.tsx:777` | sempre | |
| Voltar, Avançar, F5 e link colado | `useNavegacao.ts:125` | sempre | |
