# Plano do visual novo (modelo Q)

Pedido e aprovado pelo Matheus em 24/12/2026. Levar **o sistema inteiro** para o visual do modelo Q (imagens em [VISUAL_NOVO/referencia](VISUAL_NOVO/referencia), dados inventados).

**Comandos:** `/visual-novo` inicia ou continua. `/visual-novo-pausar` pausa. Situação agora: `node ferramentas/visual_novo/estado.cjs status`.

## 1. Regras do usuário (acrescentar aqui as que ele passar, com a data)

- **R1 (24/12)** Nenhuma função do sistema se perde. Pode mudar a forma de acionar; pode ganhar função melhor; nunca sai função.
- **R2 (24/12)** O sistema inteiro é migrado, incluindo Painel TV, tela de entrada, portais do cliente e impressos.
- **R3 (24/12)** Tela com kanban **continua kanban**; pode ganhar recursos.
- **R4 (24/12)** Tela que hoje é tabela abre em **lista e detalhe**, com botão **Tabela** que mostra todas as colunas e ações em lote.
- **R5 (24/12)** A janela-resumo completa da OP abre em qualquer etapa e tela. Cadastrar e definir BOM e pedir fabricação à Serralheria e aos Chicotes continuam.
- **R6 (24/12)** Roda sem depender do usuário. Ele só envia a pausa, se quiser.
- **R7 (24/12)** Mudança nova pedida em outra sessão: **tela já migrada nasce no formato novo; tela ainda não migrada segue no antigo**, e é migrada quando o plano chegar nela.
- **R8 (24/12)** Tela em que outra sessão está mexendo é pulada e retomada depois. Quem cede é sempre o plano.
- **R9 (24/12)** Melhoria pequena (filtro, contador, cor por prazo, atalho) entra. Melhoria que muda o jeito de trabalhar vai para a seção 6.
- **R10 (24/12)** Banco: **só acrescentar**, coluna que aceita nulo ou tabela nova. Nunca apagar nem alterar dado. Como fazer: seção 4, "Banco".
- **R11 (24/12)** Início: o carrossel de comunicados e aniversariantes fica, com o painel "o que resolver primeiro" acima.
- **R12 (24/12)** Menu e cabeçalho novos para todos desde o começo.
- **R13 (24/12)** Dúvida com o usuário ausente: decidir pelo caminho que não muda comportamento, anotar na seção 7 e seguir.

**Consequências que valem como regra** (padrão do projeto e revisão de 24/12):

- **R14** Vermelho só para alerta; situação sempre com cor, desenho e texto; contraste medido (4,5 ou mais no texto); alvo de toque de 40 px ou mais; modo escuro, tablet e celular continuam valendo.
- **R15** O detalhe ao lado da lista tem a mesma proteção das janelas de hoje: com algo digitado e não salvo, trocar de item, de aba ou de tela pergunta antes (`perguntarSaida`, `Feedback.tsx`). A releitura da lista nunca troca nem limpa o detalhe aberto.
- **R16** Só muda visual e organização. Consulta, gravação, regra de negócio e permissão ficam como estão.

## 2. Autorização de publicação

Em 24/12/2026 o usuário escolheu **"Publicar sozinho"**: cada tela deste plano vai ao ar quando passar nas conferências, sem novo OK, **até ele pausar**. Vale **só** para commits deste plano (título começando com `Visual novo:`, ou a volta atrás de um deles). Não vale para outra frente, para `--no-verify`, para `--force`, para apagar dado, nem para mexer em regra de acesso já existente. A regra 2 do `CLAUDE.md` continua valendo para todo o resto. Depois da pausa nada se publica sem o OK dele, nem a volta atrás.

## 3. O que o "sem parar" consegue e o que não consegue

Uma tarefa agendada retoma o trabalho de hora em hora, então limite de uso ou erro não encerra o plano. Ele **para** se o computador suspender, desligar ou reiniciar sem o aplicativo voltar, se o aplicativo for fechado, se a tampa do notebook for baixada, ou se o aplicativo pedir uma permissão que ninguém responda. Antes da primeira noite: conferir a tarefa (pasta e permissão), rodá-la uma vez à mão e aceitar os pedidos; deixar o computador na tomada e sem suspensão.

O plano roda em **um computador só**. O estado, a trava, a pausa e as reservas não passam de uma máquina para outra: não rode `/visual-novo` em duas, e quem trabalha em outra máquina publica cedo e atualiza antes de editar uma tela.

Enquanto o plano estiver **ligado**, ele tem a vez também de madrugada: o `/ux-fluxo` não roda (ver seção 7).

## 4. Como se trabalha

O passo a passo está em [.claude/skills/visual-novo/SKILL.md](.claude/skills/visual-novo/SKILL.md): inventário das funções, migração, conferências, segunda opinião, manual, publicação, conferência no ar e volta atrás se quebrar. As ferramentas estão em `ferramentas/visual_novo/`: `estado.cjs` (ligado, pausado, uma execução por vez, quem está mexendo em quê), `arquivos_da_tela.cjs`, `travas.cjs` e `teste_estado.cjs`.

**Peça comum.** (1) O visual novo entra com nomes novos: `src/visual-novo.css` (importado no `main.tsx` entre `design.css` e `responsivo.css`), classes e tokens `acn-vn-*`, peças em `src/VisualNovo*.tsx`. O que já existe em `design.css`, `index.css`, `responsivo.css`, `Interface.tsx` e `Feedback.tsx` **não muda até a etapa 31**: 334 arquivos dependem delas, e tela não migrada não pode mudar sozinha. (2) Arquivo que aparece em mais de uma tela: ver a segunda tabela da seção 5.

**As peças (etapa 0).** Exemplo de uso de cada uma: `ferramentas/visual_novo/vitrine/vitrine.tsx`.

| Preciso de | Uso |
|---|---|
| A tela inteira | `TelaVn` com `abas={<AbasVn/>}` e `barra={<BarraVn/>}`; `rola` para página comum |
| Fila e o registro ao lado (R4, R15) | `ListaDetalhe` + `ItemVn`; `grupos` para fila grande; em espaço estreito mostra um de cada vez sozinha |
| Kanban (R3) | `QuadroVn` > `ColunaVn` > `CartaoDoQuadroVn`; o arrastar continua na tela |
| Quadro, Lista, Tabela | `VisaoVn` |
| Janela | `JanelaVn` (`lado` é a coluna estreita, `ladoPrimeiro` a põe antes no Tab; `tamanho`; sem `onFechar`, só sai respondendo; `classeFundo` para camada própria; `caixa` para arrastar e soltar ou `data-acn-imediato`) |
| Painel que entra pela direita | `GavetaVn` (`VisualNovoPaineis.tsx`): `acoes`, `filtros`, `rodape` |
| Linha ou cartão que se clica e não é botão | `{...comoBotao(acao)}` (`VisualNovoPaineis.tsx`): mouse e teclado |
| Assunto da página que se recolhe pelo título | `BlocoVn` (`VisualNovoBloco.tsx`) |
| Dentro do detalhe | `TituloVn`, `FaixaVn`, `DadosVn`, `PassosVn`, `ParteVn`, `CartaoVn`, `LinhaVn`, `AcoesVn`, `SeloVn` |
| Itens com busca no cadastro, vínculo, @menção, participantes, responsável | as peças de sempre (`DemandaItens`, `VinculoPicker`, `MencaoTextarea`, `Participantes`, `ColaboradorSelect`): o visual delas dentro de `.acn-vn` está em `visual-novo-campos.css` |
| Botão, filtro, campo, tabela, menu ⋯ | as peças de sempre: dentro de `.acn-vn` já saem com o visual novo, e o teste antigo continua achando-as |

**R15 na prática.** Quem tira a pessoa do detalhe por outro caminho (trocar de tela, abrir outro registro por código) chama antes `podeSairDoDetalhe()` (`JanelaFecharFora.ts`); ação que grava sem o botão Salvar chama `marcarDetalheGravado()`. `ListaDetalhe`, `AbasVn` e `VisaoVn` já perguntam. Desde a etapa 1 perguntam também o menu, a busca geral e todo atalho (`irParaTela`, `irParaRegistro`), o Sair e o Voltar ao Admin; quem precisa agir só depois que a tela abriu usa `irParaTela(id, { aoAbrir })`. **Falta:** o Voltar e o Avançar do navegador ainda não perguntam. No PCP (etapa 3) o detalhe não tem campo para digitar e no Estoque (etapa 4) o endereço e a categoria gravam na hora, então não faz falta; resolver na primeira tela em que o detalhe tiver Salvar, com o endereço do registro na mão.

**Ferramentas de tela:** `inventario.cjs <arquivos>` tira do código o rascunho do inventário; `fotos.cjs <nome> <tela>` fotografa com dados inventados (computador, tablet, celular, claro e escuro, PDF); `teste_pecas.cjs` testa as peças na vitrine: rode-o ao mexer nelas; `teste_casca.cjs` (com `SEM_BANCO=1`) testa menu, cabeçalho, busca, barra do celular e faixas: rode-o ao mexer na casca; `teste_paineis.cjs` (com `SEM_BANCO=1`) testa Menções, Avisos, Análises, avisos de Compras, chat, recados e alertas de contato, com os dados de `paineis_dados_inventados.cjs`; `teste_demandas.cjs` (com `SEM_BANCO=1`) testa o painel, a janela e a Nova Demanda com um banco de mentira que guarda o que a tela grava; `teste_quadros.cjs` (com `SEM_BANCO=1`) testa a agenda do setor e as análises (quadro, painel do card e janela de pedir), `teste_janela_op.cjs` (com `SEM_BANCO=1`) testa a janela da OP, pausar e equipe, com `op_dados_inventados.cjs`; `teste_dossie.cjs` (com `SEM_BANCO=1`) testa o Dossiê, o Dossiê do lote, a janela do lote e a busca de Relatórios, com `dossie_dados_inventados.cjs`; `teste_acoes_op.cjs` (com `SEM_BANCO=1`) testa as janelas de ação da OP (editar, em lote, do Comercial, copiar, trocar fluxo, liberar, saída conjunta, andamento e arquivos); `teste_setor_op.cjs` (com `SEM_BANCO=1`) testa as demandas do setor, o histórico de movimentações, as pendências por OP e o resumo do lote; `teste_painel_tv.cjs` (com `SEM_BANCO=1`) testa o Painel TV; `teste_almoxarifado.cjs` (com `SEM_BANCO=1`) testa a fila do Almoxarifado e o Telecom › Separação e envio, com `almoxarifado_dados_inventados.cjs`; `teste_kit_embalagem.cjs` (com `SEM_BANCO=1`) testa as janelas do kit, de embalar, do complemento, do kit em lote e de pedir item, e confere que nada se sobrepõe; `teste_estoque.cjs` (com `SEM_BANCO=1`) testa a aba Estoque, o comparado e as janelas deles, com `estoque_dados_inventados.cjs`; `teste_setores.cjs` (com `SEM_BANCO=1`) testa Serralheria, Chicotes e Laboratório, e a mesma peça no Telecom e no Compras, com `setores_dados_inventados.cjs`; `teste_telecom.cjs` (com `SEM_BANCO=1`) testa o Telecom, com `telecom_dados_inventados.cjs`; `teste_engenharia_vn.cjs` (com `SEM_BANCO=1`) testa a Engenharia, com `engenharia_dados_inventados.cjs`; `em_paralelo.sh <testes>` roda vários testes ao mesmo tempo e resume cada um; `teste_pcp_vn.cjs` (com `SEM_BANCO=1`) testa o PCP e confere, OP por OP, que o detalhe oferece os mesmos botões e o mesmo menu da Tabela; `teste_pcp_janelas.cjs` (com `SEM_BANCO=1`) testa Configurar OP, BOM, perguntas do carro, resumo do lote, devolver e os pedidos à Engenharia e à Serralheria; `teste_adaptacao.cjs` (com `SEM_BANCO=1`) testa a Adaptação inteira e a Instalação do Telecom, com `adaptacao_dados_inventados.cjs`; a auditoria de layout aceita `DADOS=<módulo inventado>` e então não lê o banco; e `medir.cjs` mede contraste, letra, alvo e corte em qualquer tela.

**A casca (etapa 1):** `VisualNovoCasca.tsx` e `visual-novo-casca.css`. Tela larga (1024 px ou mais): trilho verde com os grupos, e a lista do grupo abre ao lado. Menos que isso: cabeçalho verde e barra de baixo. Peça nova presa ao pé da tela (`position: fixed; bottom`) entra na lista do `visual-novo-casca.css` que sobe a altura dessa barra.

**Janela nova** mantém a classe `modal-overlay` (com `acn-modal-cab` e `acn-modal-rodape`). Classe própria de fundo só depois da etapa 31, e só se entrar em `SELETOR_DE_JANELA` (`JanelaFecharForaRegras.ts`) e nas duas listas do `responsivo.css` que escondem o 📌 e o 💬; sem isso a janela perde o clicar fora e a pergunta de salvar, e a auditoria de janelas não acusa.

**Impressão pela própria página** (`window.print()`): a regra `@media print` do `DashboardTab.tsx` tem de valer para as classes novas (menu, cabeçalho e barra do celular não saem no papel), e no papel sai sempre a tabela completa.

**Banco (R10).** Tabela nova leva a política padrão do `CLAUDE.md` (`etapa17_logado`, ou `tem_alguma_aba` se só algumas abas usam). Função, gatilho, visão, índice, política de tabela que já existe e qualquer coisa de dinheiro, fiscal ou dado de pessoa vão para a seção 6. Ordem: (1) `npm run tipos-banco` antes (se pedir login, não aplicar); (2) `ensaio_de_custo.sql` (linha `<< FALHA` = não aplicar); (3) aplicar fora do horário de uso, com `set lock_timeout = '3s'`; (4) `npm run tipos-banco`, `npm run conferir` e `/saude-banco`; (5) só então publicar a tela, com o SQL e a reversão no mesmo commit. Permissão negada pelo aplicativo = vai para a seção 6.

**Outras sessões:** antes de editar uma tela, `node ferramentas/visual_novo/estado.cjs reservar <nome-da-sessão> <arquivos>`; depois de publicar, `liberar <nome-da-sessão>`. Se o comando avisar que o visual novo está naquela tela, conte ao usuário e siga: o plano cede e a refaz depois. O plano também olha, sozinho, o que está sem commit ou não publicado nas outras pastas de trabalho desta máquina (dos últimos 3 dias).

## 5. Quadro (ordem de execução)

Situação: `a fazer` · `em andamento (feito: …)` (tela grande publicada em fatias) · `feita (data)` · `espera o usuário (pergunta)` · `voltou atrás (motivo, nº de tentativas)`. **"Migrada", para a R7, é `feita`.** Vale o quadro **publicado**: `git fetch && git show origin/main:PLANO_VISUAL_NOVO.md`. O que é passageiro (ocupada, no meio, pronta esperando) fica no `estado.cjs status`, campo `telas`.

A etapa **0 vem antes de todas** e não se pula (arquivos novos e uma linha no `main.tsx`; se ele estiver ocupado, o plano espera). A etapa 1, se estiver ocupada, é tentada de novo antes de cada tela seguinte.

O quadro traz os arquivos principais; a lista inteira de cada tela sai do `arquivos_da_tela.cjs`.

| # | Etapa ou tela | Arquivos principais (em `src/`) | Situação |
|---|---|---|---|
| 0 | Base: cores, tipos e peças **novas** (lista e detalhe já com a R15, quadro, janela), ferramenta de inventário e fotos. Nenhuma tela muda. Teste de navegador da peça: digitar no detalhe, clicar em outro item e conferir a pergunta; a lista relê sem apagar o digitado | `visual-novo.css`, `VisualNovo*.tsx` (novos), `main.tsx` | feita (24/12/2026) |
| 1 | Casca: menu lateral, cabeçalho, barra do celular, busca geral, faixa Ver como, janela Trocar senha, faixas de sem acesso, sem conexão e falha ao abrir a tela, aviso de erro inesperado | `DashboardTab.tsx` (só a casca), `AvisoDeEndereco.tsx`, `FaixaDeConexao.tsx`, `CarregarTela.tsx`, `index.html` (raiz) | feita (24/12/2026) |
| 1b | Painéis da casca: Menções, Avisos, avisos de compras e janela de paradas, Análises, chat, recados (📌), alertas de contato | `MencoesInboxPanel.tsx`, `AvisosOpPanel.tsx`, `AnaliseInboxPanel.tsx`, `ChatWidget.tsx`, `AvisoSistemaWidget.tsx`, `ContatoAlertWidget.tsx`, `ContatoComercialAlertWidget.tsx`, `ComprasFluxo.tsx` (só esses avisos) | feita (24/12/2026) |
| 2 | Janela da OP, Dossiê, lote e janelas de ação da OP | `AcnTabShared.tsx`, `OpDossie.tsx`, `OpDossieLote.tsx`, `OpDoEndereco.tsx`, `OplEdicao.tsx`, `OpLote.tsx`, `CopiarOpModal.tsx`, `TrocarFluxoModal.tsx`, `LiberarFiscalModal.tsx`, `OplAcompModal.tsx`, `OplAnexosWidget.tsx`, `OndeEstaAgora.tsx`, `EquipeDaOp.tsx`, `OpPendencias.tsx`, `SaidaConjuntaTela.tsx` | feita (25/12/2026) |
| 2b | Peças que aparecem em várias telas: demandas gerais, análises, agenda do setor, itens, vínculos, menção, participantes | `DemandaAvulsaPanel.tsx`, `DemandaExtras.tsx`, `DemandaDoEndereco.tsx`, `AnaliseWidget.tsx`, `AgendaWidget.tsx`, `DemandaItens.tsx`, `VinculoPicker.tsx`, `MencaoTextarea.tsx`, `Participantes.tsx`, `ColaboradorSelect.tsx`, `PausaDaDemanda.tsx` | feita (25/12/2026) |
| 3 | PCP e Configurar OP (BOM) | `PCPTab.tsx`, `ConfigurarOp.tsx`, `OpItens.tsx` | feita (25/12/2026) |
| 4 | Almoxarifado e Estoque | `AlmoxarifadoTab.tsx`, `Estoque.tsx`, `EstoqueComparadoTela.tsx` | feita (25/12/2026) |
| 5 | Adaptação (kanban) | `ProducaoTab.tsx`, `ProducaoKanban.tsx` | feita (25/12/2026) |
| 6 | Telecom (Vendas é kanban) | `TelecomTab.tsx`, `TelecomVisaoGeral.tsx`, `VendasTelecomTab.tsx`, `TelecomCampoTela.tsx` | feita (25/12/2026) |
| 7 | Serralheria, Chicotes, Laboratório | `SetorDemandaTab.tsx` | feita (25/12/2026) |
| 8 | Painel TV | `PainelProducaoTV.tsx` | feita (25/12/2026) |
| 9 | Engenharia: Quadro e Desenvolvimento (kanbans), Análise, Horas/Tarefas, Estruturas | `EngenhariaTab.tsx`, `EngenhariaQuadroTela.tsx`, `DesenvolvimentoPecasTab.tsx`, `DesenvolvimentoQuadroTela.tsx`, `ConfigEstruturaTela.tsx`, `HorasTarefasTab.tsx`, `HorasExtras.tsx` | em andamento (feito: moldura, Quadro e Análise; faltam Horas/Tarefas, Desenvolvimento e Estruturas) |
| 10 | Compras (kanban) | `ComprasTab.tsx`, `ComprasFluxo.tsx`, `FornecedoresCompras.tsx`, `ComparativoDeCotacoesTela.tsx`, `ComprasConferenciaTela.tsx` | a fazer |
| 11 | Serviços de terceiros (kanban) | `TerceirosTab.tsx`, `TerceirosQuadro.tsx` | a fazer |
| 12 | Logística, fretes (kanban), recebimento e retiradas | `LogisticaTab.tsx`, `FretesPanel.tsx`, `FretesQuadroTela.tsx`, `RetiradasTela.tsx` | a fazer |
| 13 | Vistorias de pátio | `VistoriasPatio.tsx` | a fazer |
| 14 | Viagens (kanban) | `ViagensTab.tsx`, `ViagemDoEndereco.tsx` | a fazer |
| 15 | Comercial / CRM (kanban) e Nova OP | `CrmTab.tsx`, `NovaOpOsModal.tsx`, `ContactosSection.tsx`, `LoteMisto.tsx`, `PerguntasDaVenda.tsx` | a fazer |
| 16 | Licitações, contratos e atas | `LicitacoesTab.tsx`, `LicitacaoJanela.tsx`, `LicitacaoEntregas.tsx`, `ContratosAtasTab.tsx`, `ContratoPagina.tsx` | a fazer |
| 17 | Cotações, Clientes, Marketing | `CotacoesTab.tsx`, `ClientesTab.tsx`, `MarketingTab.tsx` | a fazer |
| 18 | Formação de preços | `FormacaoPrecosTab.tsx` | a fazer |
| 19 | Cadastro de itens e Produtos | `CadastroItensTab.tsx`, `CadastroProdutosTab.tsx` | a fazer |
| 20 | Financeiro, todas as abas (Tarefas e Pagamentos de terceiros são kanban) | `FinanceiroTab.tsx`, `FinanceiroKanban.tsx`, `PagamentosTerceirosTab.tsx`, `ContasAPagarTela.tsx`, `ContasAReceberTela.tsx`, `CentroCustoPainel.tsx` | a fazer |
| 21 | Fiscal | `FiscalTab.tsx`, `FiscalEntradaTela.tsx`, `FiscalCadastrosTela.tsx` | a fazer |
| 22 | RH, Comissões, Ponto | `RHTab.tsx`, `RelogioPonto.tsx`, `PontoTab.tsx` | a fazer |
| 23 | SAC (kanban), Garantia e Dossiê NFC | `SacTab.tsx`, `GarantiaTab.tsx`, `VeiculosNfcTab.tsx` | a fazer |
| 24 | Relatórios e Dashboard | `RelatoriosTab.tsx`, `CustoMaoDeObraTela.tsx`, `DashboardTab.tsx` (só o conteúdo do Dashboard geral) | a fazer |
| 25 | Início e Calendário | `InicioTab.tsx`, `InicioGerenciar.tsx`, `CalendarioTab.tsx` | a fazer |
| 26 | Demandas gerais, Minhas solicitações, Manuais (o estilo das páginas está no gerador: rodar `node MANUAIS/gerar_manuais.cjs` e commitar o que ele escreve) | `AjustesProjetoTab.tsx`, `MinhasSolicitacoesTab.tsx`, `ManuaisTab.tsx`, `MANUAIS/gerar_manuais.cjs` (raiz) | a fazer |
| 27 | Admin | `AdminTab.tsx` | a fazer |
| 28 | Tela de entrada | `LoginTab.tsx` | a fazer |
| 29 | Portais do cliente (só visual; nenhuma regra de acesso) | `public/portal.html`, `public/veiculo.html` (raiz) | a fazer |
| 30 | Impressos: mesmos dados e mesmos textos, sobretudo contrato. Achar todos: `grep -rlE "\.print\(\|new jsPDF\|document\.write\(\|abrirJanelaDeImpressao" src` (36 arquivos em 24/12/2026) | `SacImpressaoOS.ts`, `RecebimentoImpressao.ts`, `RecebimentoEtiquetas.ts`, `EtiquetaDaCaixa.ts`, `ListaDaOnda.ts`, `ImprimirDaFila.ts`, `ListaDeSeparacao.ts`, `ListaDeContagem.ts`, `OrdemDoSolicitante.ts`, `ComissaoDocumento.ts`, `GarantiaRelatorioPdf.ts`, `TerceirosImpressao.ts`, `TerceirosContrato.ts`, `TerceirosOrdemImpressao.ts`, `TerceirosRelatorioImpressao.ts`, `ViagemFicha.ts` e a parte que imprime das telas | a fazer |
| 31 | Passada final: base antiga (`design.css`, `index.css`, `responsivo.css`, `Interface.tsx`, `Feedback.tsx`, `TabelaCartoes.ts`, `ColunaAcoesFixa.ts`, `ContrasteEscuro.ts`), o que sobrou no visual antigo, celular, escuro, fotos dos manuais que ainda mostrem a tela antiga; conferir que todo `.tsx` de `src/` aparece em algum inventário | todos | a fazer |

**Arquivo que serve a mais de uma tela:** a linha dona o migra; inventário, testes, fotos e manual cobrem TODAS as telas em que ele aparece; para a R7 vale a situação da linha dona. Os mais importantes:

| Arquivo | Linha dona | Aparece também em |
|---|---|---|
| `DemandaAvulsaPanel.tsx` | 2b | PCP, Almoxarifado, setores, Engenharia, CRM, Financeiro, Demandas gerais |
| `AlmoxarifadoTab.tsx` | 4 | Telecom › Separação e envio |
| `EstoqueComparadoTela.tsx` | 4 | Compras › Estoque comparado (no visual antigo até a etapa 10) |
| `ProducaoTab.tsx` | 5 | Telecom › Instalação |
| `SetorDemandaTab.tsx` | 7 | Compras (tela inteira), Telecom › Visão geral |
| `ConfigEstruturaTela.tsx` | 9 | Admin |
| `FormacaoPrecosTab.tsx` | 18 | card do CRM, licitação, Telecom › Vendas |
| `MercadoLivreTela.tsx` | 20 | Compras › Mercado Livre |
| `CentroCustoFicha.tsx` | 20 | Compras, Admin |
| `FiscalEntradaTela.tsx` e as peças dela | 21 | Compras e Financeiro › Notas de entrada |
| `FiscalVeiculosTela.tsx` | 21 | Financeiro › Veículos |

## 6. Melhorias e pedidos ao banco que ficam para o usuário decidir

- Favoritos por pessoa e "arrumar minha tela".
- Botões de tamanho de letra e de contraste.
- Marcar item por item o que já foi instalado na Adaptação.
- Chat: ao entrar no sistema, a prévia das conversas e o número de não lidas só aparecem na primeira releitura, até 30 segundos depois (a primeira leitura roda antes de a lista de conversas estar pronta). Já era assim; é correção de uma linha.
- Menções: depois de enviar uma resposta, clicar fora do painel ainda pergunta se quer fechar sem salvar. Já era assim.
- Demandas gerais: a demanda só conta como vencida 24 horas depois do meio-dia do prazo; na manhã seguinte ela ainda aparece como urgente ("Venceu ontem") e não entra no filtro Vencidas. Já era assim; o certo seria virar o dia.
- Achados altos de layout que já existiam e são das telas ainda não migradas: Engenharia › Quadro rola para o lado no celular (etapa 9) e o selo "Finalizada há N dias" passa da coluna em Financeiro › Pendências no tablet (etapa 20).
- Editar a OP no Comercial: o CPF/CNPJ do cliente aparece como alterado sem ninguém mexer, porque a tela compara o número com pontos com o gravado sem pontos. Já era assim; nada de errado é gravado.
- PCP, reposição de estoque: a tela confere se a OP está pausada pelo Comercial antes de liberar a reposição, mas lê uma coluna que não existe na tabela (`opl_id`), então a conferência nunca vale. Já era assim; o certo seria ler o vínculo da solicitação.
- Quadros no Firefox: arrastar começando pelo nome do cartão pode não funcionar, porque o nome virou botão (pelo resto do cartão funciona). No Chrome e no Edge funciona. A rever na etapa 31.

## 7. Decisões tomadas sozinho (para o usuário rever)

- 24/12: enquanto o plano estiver ligado, o `/ux-fluxo` da madrugada não roda (os dois mexeriam nas mesmas telas).
- 24/12: se outra sessão reservar a tela que o plano está migrando, quem cede é o plano.
- 24/12: função, gatilho, índice e tudo de dinheiro, fiscal ou dado de pessoa no banco ficam fora do que ele faz sozinho.
- 24/12 (etapa 0): a pergunta ao sair do detalhe é a mesma das janelas, então ainda diz "Continuar na janela" e "Fechar sem salvar"; o texto mora no `Feedback.tsx`, que só muda na etapa 31.
- 24/12 (etapa 0): no celular as etapas da OP ficam uma embaixo da outra (seis lado a lado não cabem legíveis).
- 24/12 (etapa 0): registro que sai da lista com o detalhe aberto continua aberto, com um aviso azul dizendo que ele não está mais na fila.
- 24/12 (etapa 1): clicar num grupo do menu abre a lista das telas dele ao lado; grupo de uma tela só (Admin) abre a tela direto.
- 24/12 (etapa 1): abaixo de 1024 px de largura (tablet em pé, meia janela) vale a barra de baixo, para não tirar largura das telas.
- 24/12 (etapa 1): a faixa com a cor do setor sob o cabeçalho saiu, como na imagem aprovada; a cor continua no desenho de cada tela do menu e na aba das telas antigas.
- 24/12 (etapa 1): os grupos da busca geral perderam a cor e a figura coloridas de cada tipo e ganharam o desenho da tela.
- 24/12 (etapa 1): as fotos dos manuais que mostram o menu antigo ficam para a etapa de cada tela e para a 31.
- 24/12 (etapa 1b): em Menções, "Marcar como resolvida" deixou de ser botão cheio; o cheio é só o que leva ao registro (um próximo passo por cartão).
- 24/12 (etapa 1b): as figurinhas do chat e dos recados viraram desenhos do sistema; na prévia da conversa, "Processo:" e "Anexo:" por extenso.
- 24/12 (etapa 1b): leitura recusada em Menções, Análises e andamento das OPs passou a dizer que não leu; antes parecia que não havia nada pendente.
- 24/12 (etapa 1b): os avisos de contato do canto ficam empilhados (um cobria o outro), e trocar o filtro de uma gaveta não faz mais o clique fora perguntar.
- 25/12 (etapa 2b, demandas): o painel continua sendo uma lista de cartões que abre a janela (e não lista e detalhe): ele mora dentro de outras telas, com outros quadros em volta, e a janela tem endereço próprio.
- 25/12 (etapa 2b, demandas): prioridade alta em âmbar, não em vermelho: vermelho ficou só para a vencida (R14). A pendente deixou de ser âmbar.
- 25/12 (etapa 2b, demandas): a demanda com etapas passou a mostrar a descrição, as observações e os dados; antes a descrição só se lia pelo Editar.
- 25/12 (etapa 2b, demandas): na Nova Demanda, clicar fora com algo escrito oferece também "Salvar e fechar", a regra das janelas que têm Criar.
- 25/12 (etapa 2b, demandas): as peças de campo só ganham o visual novo dentro de tela ou janela nova; nas telas antigas seguem como estão.
- 25/12 (etapa 2b, agenda e análises): a agenda e o quadro de análises continuam sendo quadros dentro das telas de setor (não lista e detalhe), porque convivem com outros quadros.
- 25/12 (etapa 2b, agenda): o filtro Todos (de quem) passou a se chamar De todos, para não se confundir com o Todos do período.
- 25/12 (etapa 2b, análises): leitura recusada das análises (quadro, painel do card e janela de pedir) passou a dizer que não leu; antes parecia que não havia nenhuma.
- 25/12 (etapa 2b, análises): o quadro perdeu o fundo com a cor do setor; a cor ficou na janela de pedir, ao lado de cada setor.
- 25/12 (etapa 2b, anexos da agenda): no Calendário, que ainda não migrou, as fotos e vídeos seguem com o desenho de antes.
- 25/12 (etapa 2, janela da OP): as etapas aparecem em sequência, pelo caminho daquela OP (envio, rádio, garantia, só terceiro…), e a porcentagem de antes ficou embaixo.
- 25/12 (etapa 2, janela da OP): o histórico virou lista, com os mesmos quatro dados, para caber no celular; o selo "Atrasada N dias" foi acrescentado ao cabeçalho.
- 25/12 (etapa 2, janela da OP): o aviso de pendência sanada do Almoxarifado agora espera a janela da OP fechar para aparecer, como já esperava as outras janelas.
- 25/12 (etapa 2, equipe da OP): a mesma janela, já no visual novo, aparece na Adaptação e no Fiscal, que ainda não migraram.
- 25/12 (etapa 2, Dossiê): identificação, origem, tempos e marcos ficam numa coluna à direita; em tela estreita vêm antes do resto, como era.
- 25/12 (etapa 2, Dossiê): registro cancelado, descartado ou reprovado ficou cinza; antes o texto era verde, como o do concluído.
- 25/12 (etapa 2, lote): as situações e as pendências do lote subiram para o alto, e a opção de incluir o histórico no PDF não faz mais a janela perguntar se quer salvar.
- 25/12 (etapa 2, Dossiê): a busca de Relatórios › Dossiê da OP já está no visual novo, dentro da tela de Relatórios, que é a etapa 24.
- 25/12 (etapa 2, janelas de ação): editar, copiar, trocar fluxo, liberar ao Fiscal e andamento ganharam o X no cabeçalho, que faz o mesmo que o Cancelar; o botão principal passou a vir primeiro no rodapé.
- 25/12 (etapa 2, andamento): escrever a nota ficou em cima e as notas embaixo, a mais nova primeiro; a cor por setor saiu e ficou o nome do setor.
- 25/12 (etapa 2, andamento e arquivos): leitura recusada passou a dizer que não leu; antes aparecia "nenhum".
- 25/12 (etapa 2, andamento e arquivos): as mesmas janelas, já no visual novo, aparecem em Compras, SAC, Adaptação, PCP e Comercial, que ainda não migraram.
- 25/12 (etapa 2, edição): as figurinhas saíram dos nomes dos campos, só na tela.
- 25/12 (etapa 2, demandas do setor): os botões passaram a ter o nome por extenso (Acompanhar no lugar de ACOMP., Observação no lugar de OBS), e o próximo passo vem primeiro.
- 25/12 (etapa 2, histórico e demandas do setor): continuam quadros dentro das telas de setor, porque convivem com outros; cada tela os recebe já no visual novo.
- 25/12 (etapa 2): o número da OP, a célula do veículo e o selo do frete das listas ficam para a etapa de cada tela, porque mudá-los agora mudaria listas ainda não migradas.
- 25/12 (etapa 3, PCP): a tela abre em Lista e detalhe em todas as abas e lembra, neste navegador, se a pessoa prefere a Tabela; a visão também vai ao endereço.
- 25/12 (etapa 3, PCP): o histórico de movimentações ganhou a visão Movimentações, porque a lista ocupa a tela toda; na Tabela ele continua embaixo.
- 25/12 (etapa 3, PCP): os textos dos botões deixaram de ser em maiúsculas, e no detalhe o próximo passo vem primeiro.
- 25/12 (etapa 3, PCP): o lote abre com a tabela das unidades, e cada unidade abre ao lado com o caminho de volta ao lote.
- 25/12 (etapa 3, PCP): depois de uma ação a fila não some mais enquanto relê; os botões do detalhe é que esperam.
- 25/12 (etapa 3, Configurar OP): a OP e o que foi vendido ficam numa coluna à direita, à vista enquanto a lista de material rola; em tela estreita vêm antes dela.
- 25/12 (etapa 3, BOM): a lista de material ganhou os nomes das colunas e as quantidades alinhadas.
- 25/12 (etapa 3, janelas): a de devolver, já no visual novo, aparece também no Almoxarifado, no Telecom e na Adaptação; as perguntas do carro e o resumo do lote, no Comercial.
- 25/12 (etapa 3, devolver): o destino escolhido fica marcado em azul, não em vermelho; o vermelho ficou no botão de confirmar e no aviso do que se perde.
- 25/12 (etapa 5, ordem): o Almoxarifado (etapa 4) foi pulado porque a Onda 5 do Comercial tem um commit não publicado nele; será tentado de novo.
- 25/12 (etapa 5, Adaptação): a tela abre no Quadro, como na imagem aprovada (antes abria na tabela), e lembra a visão preferida neste navegador; a do Telecom é lembrada à parte.
- 25/12 (etapa 5, Adaptação): a prioridade do dia saiu do cartão e foi para o menu ⋯ das três visões; o recado continua à vista.
- 25/12 (etapa 5, Adaptação): no Quadro, a OP pausada mostra Retomar e o Concluir fica no menu, como já era na Tabela.
- 25/12 (etapa 5, Adaptação): análises, demandas e histórico ganharam a visão Demandas e histórico, com o número do que espera o setor; na Tabela continuam embaixo.
- 25/12 (etapa 5, Adaptação): o cartão que vence hoje é âmbar e só o atrasado ou reprovado é vermelho.
- 25/12 (etapa 5, SAC veicular): abre em lista e detalhe, com o relato do cliente ao lado; a OS com revisão pendente fica no grupo Aguardando o SAC, com os mesmos botões.
- 25/12 (etapa 5, Telecom): a Instalação já está no visual novo, dentro da tela do Telecom, que é a etapa 6.
- 25/12 (etapa 6, Telecom): Visão geral e Campo abrem em Lista, com a Tabela no botão; as análises e demandas continuam embaixo da Visão geral, como o usuário pediu em 09/12.
- 25/12 (etapa 6, Vendas): continua abrindo no Quadro; a visão Lista passou a ser lista e detalhe e a de antes chama-se Tabela (`#/telecom/vendas/tabela`).
- 25/12 (etapa 6, Vendas): o lead quente ficou âmbar; o vermelho fica para o que pede ação (contato atrasado, parado, pedido sem OP).
- 25/12 (etapa 6, Vendas): a ajuda da coluna Pedido fechado dizia que o Comercial abre a OP no CRM, o que deixou de valer em 03/11; agora diz para lançar a OP pelo menu.
- 25/12 (etapa 6): Separação e envio (etapa 4) e a janela Nova OP (etapa 15) aparecem como são hoje; a Formação de Preços da cotação já fica no visual novo dentro da janela, sem mudar o arquivo dela.
- 25/12 (etapa 7, setores): a tela abre em Lista com a demanda ao lado, e as demandas gerais, análises e o histórico continuam embaixo, porque são quadros próprios; sem demanda aberta o quadro encolhe para eles aparecerem sem rolar.
- 25/12 (etapa 7, setores): com um filtro de situação ligado, a demanda que muda de situação fica no detalhe sem botões e com "Ver todas"; assim ninguém grava de novo por cima.
- 25/12 (etapa 7, setores): o que se buscava ou filtrava num setor passava para o outro (e para o Compras) ao trocar de tela; agora cada um abre limpo.
- 25/12 (etapa 7, Compras): a tabela e o relatório das demandas do Compras seguem no visual antigo até a etapa 10; só as janelas mudaram.
- 25/12 (etapa 8, Painel TV): continua sempre escuro, também no modo claro, porque é visto de longe; a letra acompanha o tamanho da TV.
- 25/12 (etapa 8, Painel TV): leitura que falha passou a avisar em vermelho; antes a lista ficava vazia, como se não houvesse OP.
- 25/12 (etapa 4, fila): abre em Lista, com a OP ao lado, e lembra a visão neste navegador (a do Telecom à parte). O detalhe mostra pedido, separado e situação de cada item, só para ler: marcar item continua na janela do kit, e não na tela como na imagem aprovada, porque isso muda o jeito de trabalhar.
- 25/12 (etapa 4, fila): a prateleira de cada item não aparece no detalhe, porque pediria uma leitura nova ao banco; continua na janela do kit e na lista impressa.
- 25/12 (etapa 4, fila): os kits já fechados e a parte que espera o outro setor foram para a visão Já fechei; na Tabela continuam embaixo.
- 25/12 (etapa 4, A conferir): continua uma página com os assuntos um embaixo do outro, porque cada um tem a sua leitura e os seus botões.
- 25/12 (etapa 4, kit e embalagem): as janelas grandes ficaram numa coluna só, sem a OP ao lado, porque a tabela da separação precisa da largura; os quatro passos da embalagem viraram cartões, na mesma ordem.
- 25/12 (etapa 4, kit e embalagem): ganharam o X no cabeçalho, que faz o mesmo que o Cancelar, e o botão principal vem primeiro no rodapé; as mensagens que citam SALVAR SEPARAÇÃO continuam em maiúsculas.
- 25/12 (etapa 4, kit em lote): no celular cada peça virou um cartão, porque a tabela passava da tela; o contador de preenchidas fica preso no alto.
- 25/12 (etapa 4, Estoque): os saldos e o comparado abrem em Lista, com o item ao lado, e a tela lembra a visão neste navegador; os últimos movimentos e a solicitação de reposição ficaram na visão Movimentos e reposição, e na Tabela continuam embaixo.
- 25/12 (etapa 4, Estoque): o aviso de quantos itens precisam de reposição virou filtro, e o número acompanha a busca e a categoria; antes era sempre o do estoque inteiro.
- 25/12 (etapa 4, Estoque): procurar um item para pôr sob controle virou um botão que abre uma janela; antes o campo ficava sempre à vista.
- 25/12 (etapa 4, Estoque): saldo zerado ou negativo em vermelho e abaixo do mínimo em âmbar; antes o negativo era âmbar.
- 25/12 (etapa 4, Estoque): no Compras, o estoque comparado segue a tabela de hoje até a etapa 10.
- 25/12 (etapa 9, Quadro da Engenharia): a visão Lista passou a mostrar o item ao lado, com os mesmos passos do arrastar em botões; a lista de antes, com todas as colunas, é a Tabela.
- 25/12 (etapa 9, Quadro da Engenharia): os quatro números do alto ficaram numa linha só, para sobrar altura para o quadro; no celular o quadro rola com a página.
- 25/12 (etapa 9, Análise): as OS veiculares do SAC abrem em lista com as observações ao lado; "Em Manutenção" deixou de ser vermelho, porque não é alerta.

## 8. Diário

- 24/12/2026: plano escrito e, antes de publicar, revisado por quatro revisores independentes e ensaiado três vezes num repositório de brinquedo (uns 80 pontos corrigidos; `teste_estado.cjs` com 65 conferências). Nada migrado ainda.
- 24/12/2026: **etapa 0 (base) feita.** Cores, 20 peças, lista e detalhe com a R15, quadro, janela, vitrine, inventário e fotos. Nenhuma tela mudou. Conferências das janelas: antes 48, depois 48; peças novas: 392 no navegador (sete tamanhos, claro e escuro, contraste medido) e 9 de regra; 10 defeitos plantados, todos pegos (`plantar_defeitos_pecas.cjs`). A revisão independente achou seis defeitos nas peças novas (nenhum nas janelas de hoje), corrigidos antes de publicar.
- 24/12/2026: **etapa 1 (casca) feita.** Trilho, menu, cabeçalho, busca geral, barra do celular, faixas, janela da senha e aviso de erro. Conferências: endereços (C1 a C14 e C39) antes 135 com 11 falhas, depois as mesmas 11 (procuram um título antigo de Compras e o acesso ao SAC; já falham no site de antes); aviso do PCP 9 e 9; menu sem CQ 14 e 14; simulador de viagens 54 e 54; novas, 98 (`teste_casca.cjs`: função, permissão, contraste, tamanho, claro e escuro em oito larguras). Auditoria de layout de todas as telas nos sete tamanhos: 0 altas (o cartão do SAC no tablet deitado foi acertado). A revisão independente confirmou 57 de 58 funções e achou oito defeitos, corrigidos; a 58ª é a faixa de cor do setor (seção 7).
- 24/12/2026: **etapa 1b (painéis da casca) feita.** Gaveta única para Menções, Avisos, Análises e avisos de Compras; chat, recados, alertas de contato e a janela das compras paradas. Conferências: endereços (C23, C38, C63, C75 e C78) antes 81 de 83, depois 81 de 83 (as mesmas duas, que procuram um título antigo de Compras); painel Avisos das atas 11 e 11; janelas 36 e 36, mais 12 e 12 de regra; casca 98 e 98; peças 392 e 392; novas, 241 (`teste_paineis.cjs`: função, permissão, leitura recusada, contraste, tamanho, claro e escuro em sete larguras). Auditoria de layout nos sete tamanhos: 0 altas. Saíram 100 `Livre` dos arquivos mexidos. A revisão independente localizou todas as funções e achou uma regressão (o chat aberto contava como janela e desligava o "/" da busca e o Esc das telas de baixo) e cinco acertos leves, corrigidos.
- 25/12/2026: **etapa 2b, primeira fatia (demandas gerais) feita;** a etapa 2 ficou para depois porque a janela da OP está em uso em duas outras sessões. Painel, janela da demanda, etapas, Nova Demanda, envolvidos e as peças de campo. Conferências: endereços da demanda (C59 a C65) antes 59 de 60, depois 59 de 60 (a mesma, que procura um título antigo de Compras); abas do PCP 27 e 27; clicar fora 36 e 36; BOM pelo teclado 36 e 36; lote 50 e 50; BOM defasada 29 e 29; agenda 36 e 36; demandas na Visão geral 18 e 18; garantia 3 de 6 antes e depois (depende de uma ficha que a conta de teste não acha); casca 98 e 98; painéis da casca 241 e 241 (uma falhou numa rodada e passou nas duas seguintes); novas, 256 (`teste_demandas.cjs`). Auditoria de layout de cinco telas nos sete tamanhos: nenhum achado alto desta etapa (dois já existiam, seção 6). Saíram 67 `Livre`. A revisão independente não achou função perdida e apontou dois defeitos, corrigidos.
- 25/12/2026: **etapa 2b, segunda fatia (agenda do setor e análises) feita; a 2b está completa.** Agenda do SAC, Engenharia, Comercial e Licitações; quadro de análises dos setores; painel da análise no card e na licitação; janela Solicitar Análise. Conferências: fotos e vídeos da agenda antes 36, depois 36; soltar arquivos 27 e 27; clicar fora 36 e 36; painéis da casca 241 e 241 (uma parte parou por tempo e passou ao repetir); novas, 155 (`teste_quadros.cjs`: função, permissão, leitura e gravação recusadas, contraste, tamanho, claro e escuro em sete larguras). Auditoria de layout de seis telas nos sete tamanhos: nenhum achado alto desta etapa. Saíram 44 `Livre`. A revisão independente achou um atalho perdido (clicar na etiqueta de origem) e três acertos, corrigidos antes de publicar.
- 25/12/2026: **etapa 2, primeira fatia (a janela da OP) feita:** a janela, pausar a OP e a equipe. Faltam Dossiê, lote, edição, copiar, trocar fluxo, liberar ao Fiscal, saída conjunta, andamento, anexos e pendências. Conferências: endereços da OP (C16 a C31 e C41) antes 163 de 168, depois 163 de 168 (as mesmas cinco, que procuram um título antigo de Compras); seriais 23 e 23; saída conjunta 35 e 35; fotos do envio 27 e 27; baixar arquivos 11 e 11; encerramento do UX 46 e 46; pausa 9 de 10 antes e depois (a que falta depende do cadastro de pessoas do banco); novas, 120 (`teste_janela_op.cjs`: função, permissão, leitura recusada, contraste, tamanho, claro e escuro em seis larguras) e 11 de regra (`op_passos.test.ts`). Auditoria de layout com a janela aberta em cinco larguras: 0 altas. A revisão independente não achou função sumida, mas achou uma escondida (Trocar respostas, no Dossiê, abria atrás dele), corrigida e com teste; o teste antigo achou o cabeçalho apertado no tablet e em 320 px, corrigido.
- 25/12/2026: **etapa 2, segunda fatia (Dossiê e lote) feita:** o Dossiê da OP, o Dossiê do lote, a janela do lote com os dois painéis de mudar tudo de uma vez e a busca de Relatórios. Conferências: telas do Fiscal (que abrem o Dossiê) antes 151, depois 151; terceiro sem pedido 25 e 25; OP aberta de dentro do lote (C30) 12 e 12; leitura do lote 354 e 354; janela da OP 120 e 120; clicar fora 36 e 36; peças 392 e 392; demandas 256 e 256; agenda e análises 155 e 155; painéis 241 e 241; novas, 110 (`teste_dossie.cjs`: função, permissão, leitura recusada, PDF, contraste, tamanho, claro e escuro em seis tamanhos). Auditoria de layout de Relatórios nos sete tamanhos: 0 altas. A revisão independente conferiu umas 100 funções, não achou nenhuma perdida e apontou dois defeitos de aparência, corrigidos (o estilo da tabela do lote passava para a OP aberta de dentro dela). Faltam edição, copiar, trocar fluxo, liberar ao Fiscal, saída conjunta, andamento, anexos e pendências.
- 25/12/2026: **etapa 2, terceira fatia (janelas de ação da OP) feita:** edição completa, em lote e do Comercial, copiar, trocar fluxo, liberar ao Fiscal, saída conjunta, andamento, arquivos e o checklist de pendências. Conferências: liberar ao Fiscal antes 38, depois 38; saída conjunta 35 e 35; copiar 41 e 41; Comercial ondas 0, 2 e 3: 39, 40 e 32, iguais; seriais 23 e 23; pendências do PCP 14 e 14; clicar fora 36 e 36; soltar arquivos 27 e 27; janela da OP 120 e 120; Dossiê 110 e 110; novas, 203 (`teste_acoes_op.cjs`: função, permissão, leitura recusada, gravação, contraste, tamanho, claro e escuro em seis tamanhos). Auditoria de layout da saída conjunta: 0 altas. A revisão independente conferiu umas 200 funções, não achou nenhuma perdida e apontou dois defeitos leves, corrigidos e com teste. Faltam o histórico de movimentações e as demandas do setor.
- 25/12/2026: **etapa 2, quarta e última fatia (quadros da OP nas telas de setor) feita; a etapa 2 está completa.** Demandas do setor, histórico de movimentações, pendências por OP e resumo do lote. Conferências: abas do Almoxarifado antes 67, depois 67; clicar fora 36 e 36; janela da OP 120 e 120; janelas de ação 85 e 85; novas, 126 (`teste_setor_op.cjs`: dentro e fora do horário, gravação, leitura recusada, impressão, contraste, tamanho, claro e escuro em seis tamanhos). Auditoria de layout de Almoxarifado, Engenharia, Adaptação e Fiscal no celular e no tablet: 0 altas. A revisão independente conferiu 65 funções, não achou nenhuma perdida e apontou um teste antigo que procurava o cabeçalho de antes, acertado.
- 25/12/2026: **etapa 3, primeira fatia (a tela do PCP) feita:** as cinco abas em lista e detalhe, a Tabela com todas as colunas, as Movimentações e as janelas do kiting e do motivo da espera. Faltam Configurar OP e BOM, resumo do lote, devolver, pedir desenvolvimento e liberação da Serralheria. Conferências: os 25 testes do PCP com a mesma contagem de antes (o do recado para em 26 e o da pausa dá 9 de 10, antes e depois); endereços 42 de 45, com as três de sempre; novas, 175 (`teste_pcp_vn.cjs`: os mesmos botões, menu e situação nas duas visões, gravação, leitura recusada, contraste, tamanho, claro e escuro em sete tamanhos) e 6 de regra (`pcp_lista.test.ts`). Auditoria de layout nos sete tamanhos: 0 altas. Saíram 4 `Livre`. A revisão independente conferiu umas 130 funções, não achou nenhuma perdida e apontou dois defeitos médios (a fila piscava e o botão da etapa antiga ficava ligado durante a releitura) e oito leves, corrigidos.
- 25/12/2026: **etapa 3, segunda e última fatia (as janelas do PCP) feita; a etapa 3 está completa.** Configurar OP e a lista de material (avulsa e em lote), copiar e colar lista, perguntas do carro, resumo do lote, devolver (uma OP e o lote), pedir desenvolvimento e liberação parcial à Serralheria. Conferências: antes 433, depois 433, em catorze testes (o do recado para em 26, antes e depois); PCP 175 e 175; Dossiê 110 e 110; janelas de ação 203 e 203; novas, 225 (`teste_pcp_janelas.cjs`: função, gravação, permissão, leitura recusada, contraste, tamanho, claro e escuro em seis tamanhos). Auditoria de layout da Configurar OP nos sete tamanhos: 0 altas. Saíram 26 `Livre`. Foto da devolução refeita no manual da Adaptação. A revisão independente conferiu umas 150 funções, não achou nenhuma perdida no código e apontou um defeito alto (no celular a janela não rolava) e dois menores (texto da venda cortado sem o botão de abrir e a ordem do Tab), corrigidos e com teste.
- 25/12/2026: **etapa 5 (Adaptação) feita, numa entrega só;** a etapa 4 ficou para depois porque o Almoxarifado está em uso em outra sessão. Quadro, Lista, Tabela, Demandas e histórico, as janelas da fila, SAC veicular, Agendamentos, Voucher e Equipes; vale também em Telecom › Instalação. Conferências: devolução da produção antes 21, depois 21; sem CQ 14 e 14; seriais 23 e 23; liberar do PCP 14 e 14; novas, 300 (`teste_adaptacao.cjs`: os mesmos botões e o mesmo menu nas três visões, gravação, lote, leitura recusada, contraste, tamanho, claro e escuro em sete tamanhos) e 16 de regra (`producao_lista.test.ts`). Auditoria de layout nos sete tamanhos: 0 altas. Manual da Adaptação com o texto e as fotos refeitos, e a foto da Instalação no do Telecom. A revisão independente conferiu umas 145 funções, não achou nenhuma perdida e apontou dois defeitos médios (o lote que já saiu da fila mantinha botões que gravam, e depois mandava abrir uma unidade que não abria) e alguns leves, corrigidos.
- 25/12/2026: **etapa 6 (Telecom) feita, numa entrega só.** Visão geral, Vendas (Quadro, Lista, Tabela e Perdas), Campo, as cinco janelas de Vendas e a moldura; a Instalação passou a ocupar a tela. Separação e envio espera a etapa 4. Conferências: demandas na Visão geral antes 18, depois 18; Telecom sem baixa 9 e 9; abas do Almoxarifado 67 e 67; rotas 1.203; novas, 226 (`teste_telecom.cjs`: o mesmo menu nas três visões, gravação, leitura recusada, contraste e tamanho em sete telas). A revisão independente não achou função perdida; achou que o contato aberto na Lista ficava com dados antigos quando saía do filtro, corrigido antes de publicar.
- 25/12/2026: **etapa 7 (Serralheria, Chicotes e Laboratório) feita, numa entrega só.** Demandas em Lista, com a Tabela no botão, ordens de fabricação, relatórios e as seis janelas; vale também no Telecom › Visão geral. Conferências: valor das demandas do setor antes 10, depois 10; quadros da OP nas telas de setor 126 e 126; demandas no Telecom 18 e 18; novas, 144 (`teste_setores.cjs`: os mesmos passos na Lista e na Tabela, gravação, OS do SAC, leitura recusada, Compras como era, contraste e tamanho em sete telas). A revisão independente não achou função perdida; achou que, com um filtro ligado, o detalhe deixava gravar de novo uma demanda que já tinha mudado, e que a busca passava de um setor para outro: os dois corrigidos antes de publicar. As três telas não têm manual próprio.
- 25/12/2026: **etapa 8 (Painel TV) feita.** Conferências: não havia teste; novas, 29 (`teste_painel_tv.cjs`: as três listas, alternar, tela cheia, leitura recusada, contraste e tamanho de 340 a 1920 px, as 12 linhas sem rolar na TV). A revisão independente não achou função perdida; achou o número da OP de lote quebrado em duas linhas e o canto coberto pelos botões flutuantes, corrigidos. A tela não tem manual próprio.
- 25/12/2026: **etapa 4, primeira fatia (a fila do Almoxarifado) feita,** e com ela Telecom › Separação e envio. Lista com a OP ao lado, Tabela, Já fechei, A conferir, Demandas, Histórico e as janelas pequenas (falta, pendência, motivo da espera, lote, o que voltou, entrada de fabricação, pendência sanada). Faltam as janelas do kit e da embalagem e o Estoque. Conferências: antes 722, depois 722, em 25 testes, mais 92 em dois que só rodaram na tela nova, todas certas; os que já falhavam falham igual (frete sem pedido e pedir item, na OP pausada, e garantia, que dependem de dado do banco); novas, 156 (`teste_almoxarifado.cjs`: o mesmo botão, menu e selos nas duas visões, OP por OP, gravação, lote, leitura recusada, contraste, tamanho, claro e escuro em sete tamanhos) e 10 de regra (`almox_lista.test.ts`). Auditoria de layout nos sete tamanhos: 0 altas no Almoxarifado e na Separação e envio. Manual do Telecom com texto e foto refeitos. A revisão independente conferiu umas 90 funções, não achou nenhuma perdida e apontou seis acertos (o kit já fechado aparecia como "a separar"; o Telecom via como dele o material do Almoxarifado), corrigidos antes de publicar.
- 25/12/2026: **etapa 4, segunda fatia (as janelas do kit e da embalagem) feita,** também no Telecom: o kit, embalar e enviar, complemento de remessa, kit em lote e pedir item. Falta o Estoque. Conferências: antes 701, depois 701, em vinte testes (os três que já paravam ou falhavam, por dado que a conta de teste não acha, falham igual); fila do Almoxarifado, as três partes que abrem estas janelas, 50 certas; novas, 123 (`teste_kit_embalagem.cjs`: função, gravação, permissão do Telecom, contraste, tamanho, sobreposição, claro e escuro em oito tamanhos). Manual do Telecom com o texto refeito. A revisão independente conferiu umas 120 funções, não achou nenhuma perdida e apontou três defeitos médios (no kit em lote, os campos sem nome no celular e o contador que sumia ao rolar; e a cor que resume a separação) e alguns leves, corrigidos antes de publicar.
- 25/12/2026: **etapa 4, terceira e última fatia (o Estoque) feita; a etapa 4 está completa.** Saldos e comparado em Lista e Tabela, Movimentos e reposição, e as janelas de retirada, contagem, mínimo e ideal, categorias, reservas, retiradas por setor, lista de contagem, carregar planilha, pôr sob controle e pedir reposição. Conferências: antes 283, depois 283, em dez testes (o do endereço de prateleira para na ficha do Cadastro de itens antes e depois, porque só com dado inventado ela não abre); clicar fora 36 certas; fila do Almoxarifado 161 e janelas do kit 123, todas certas; novas, 225 (`teste_estoque.cjs`: o mesmo botão, menu e situação nas duas visões, gravação, permissão, leitura recusada, 700 itens, contraste, tamanho, claro e escuro em sete tamanhos) e 5 de regra (`estoque_lista.test.ts`). A tela não tem manual próprio. A revisão independente conferiu umas 90 funções e achou o botão de limpar a categoria perdido e um defeito sério (o item que saía do filtro ao ser gravado mostrava o valor antigo, e salvar de novo desfaria a mudança), mais três leves, corrigidos antes de publicar. Auditoria de layout nos sete tamanhos: 0 altas.
- 25/12/2026: **etapa 9, primeira fatia (moldura da Engenharia, Quadro e Análise) feita.** Faltam Horas/Tarefas, Desenvolvimento e Estruturas, que seguem no visual antigo com as abas novas em cima. Conferências: Quadro da Engenharia antes 31, depois 31; quadro do Desenvolvimento 37; filtros do Calendário 51; aviso de estrutura do PCP 26; pedido do PCP 15; encerramento do UX 46, todas certas; novas, 154 (`teste_engenharia_vn.cjs`: os passos em botões gravam o mesmo que o arrastar, quem não é gerente, leitura recusada, contraste, tamanho, claro e escuro em oito tamanhos). Auditoria de layout nos sete tamanhos: 0 altas. Saíram 4 `Livre`. A revisão independente conferiu umas 60 funções, não achou nenhuma perdida e apontou um defeito médio (o item que saía do filtro ao ser gravado mostrava o valor antigo e oferecia o passo de novo) e três leves, corrigidos antes de publicar. A tela não tem manual próprio.
