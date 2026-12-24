# Plano do visual novo (modelo Q)

Pedido e aprovado pelo Matheus em 24/12/2026. Levar **o sistema inteiro** para o visual do modelo Q (imagens em [VISUAL_NOVO/referencia](VISUAL_NOVO/referencia)).

**Comandos:** `/visual-novo` inicia ou continua. `/visual-novo-pausar` pausa. Situação atual: `node ferramentas/visual_novo/estado.cjs status`.

## 1. Regras do usuário (acrescentar aqui as que ele passar, com a data)

- **R1 (24/12)** Nenhuma função do sistema se perde. Pode mudar a forma de acionar; pode ganhar função melhor; nunca sai função.
- **R2 (24/12)** O sistema inteiro é migrado, incluindo Painel TV, tela de entrada, portais do cliente e impressos.
- **R3 (24/12)** Tela com kanban **continua kanban**; pode ganhar recursos.
- **R4 (24/12)** Tela que hoje é tabela abre em **lista e detalhe**, com botão **Tabela** que mostra todas as colunas e ações em lote.
- **R5 (24/12)** A janela-resumo completa da OP abre em qualquer etapa e tela. Cadastrar e definir BOM e pedir fabricação à Serralheria e aos Chicotes continuam.
- **R6 (24/12)** Roda sem depender do usuário. Ele só envia a pausa, se quiser.
- **R7 (24/12)** Mudança nova pedida em outra sessão: **tela já migrada nasce no formato novo; tela ainda não migrada segue no antigo**, e é migrada quando o plano chegar nela.
- **R8 (24/12)** Tela em que outra sessão está mexendo é pulada e retomada depois.
- **R9 (24/12)** Melhoria pequena (filtro, contador, cor por prazo, atalho) entra. Melhoria que muda o jeito de trabalhar vai para a seção 6.
- **R10 (24/12)** Banco: **só acrescentar** (coluna ou tabela nova), com `ensaio_de_custo.sql` antes, SQL de reversão, `npm run tipos-banco` depois. Nunca apagar nem alterar dado.
- **R11 (24/12)** Início: o carrossel de comunicados e aniversariantes fica, com o painel "o que resolver primeiro" acima.
- **R12 (24/12)** Menu e cabeçalho novos para todos desde o começo.
- **R13 (24/12)** Dúvida com o usuário ausente: decidir pelo caminho que não muda comportamento, anotar na seção 7 e seguir.
- **R14** (padrão do projeto) Vermelho só para alerta; situação sempre com cor, desenho e texto; contraste medido; alvos de toque de 40 px ou mais; modo escuro, tablet e celular continuam valendo.

## 2. Autorização de publicação

Em 24/12/2026 o usuário escolheu **"Publicar sozinho"**: cada tela deste plano vai ao ar quando passar nas conferências, sem novo OK, **até ele pausar**. Vale **só** para commits deste plano. Não vale para outra frente, para pular a trava de push (`--no-verify`), para `--force`, para apagar dado, nem para mexer em regra de acesso do banco. A regra 2 do `CLAUDE.md` continua valendo para todo o resto.

## 3. O que o "sem parar" consegue e o que não consegue

Uma tarefa agendada retoma o trabalho de hora em hora, então limite de uso ou erro não encerra o plano. Ele **para** se o computador suspender, desligar ou reiniciar sem o app voltar, se o aplicativo for fechado, se a tampa do notebook for baixada, ou se o app pedir uma permissão que ninguém responda. Antes da primeira noite: rodar a tarefa uma vez à mão ("Executar agora") e aceitar os pedidos; deixar o computador ligado na tomada e sem suspensão.

Enquanto este plano estiver **ligado**, ele tem a vez também de madrugada: o `/ux-fluxo` não roda (suposição, ver seção 7).

## 4. Como se trabalha

O passo a passo de cada tela está em [.claude/skills/visual-novo/SKILL.md](.claude/skills/visual-novo/SKILL.md): inventário de funções, migração, conferências, segunda opinião, manual, publicação, acompanhamento do deploy e volta atrás se quebrar.

**Outras sessões:** antes de editar uma tela, `node ferramentas/visual_novo/estado.cjs reservar <nome-da-sessão> <arquivos>`; depois de publicar, `liberar <nome-da-sessão>`. O plano também olha, sozinho, o que está sem commit ou não publicado nas outras pastas de trabalho (dos últimos 3 dias).

## 5. Quadro (ordem de execução)

Situação: `a fazer`, `em andamento`, `feita (commit, data)`, `pulada (motivo)`, `voltou atrás (motivo)`. Tela grande é dividida em fatias na hora, cada uma publicada inteira. **"Migrada" para a R7 = `feita`.**

| # | Etapa ou tela | Arquivos principais (em `src/`) | Situação |
|---|---|---|---|
| 0 | Base: cores e tipos, peças comuns (lista e detalhe, quadro, janela), ferramenta de inventário e fotos | `design.css`, `Interface.tsx` | a fazer |
| 1 | Menu lateral, cabeçalho e barra do celular | `DashboardTab.tsx` | a fazer |
| 2 | Janela da OP e Dossiê | `AcnTabShared.tsx`, `OpDossie.tsx`, `OpDossieLote.tsx` | a fazer |
| 3 | PCP e Configurar OP (BOM) | `PCPTab.tsx`, `ConfigurarOp.tsx`, `OpItens.tsx` | a fazer |
| 4 | Almoxarifado e Estoque | `AlmoxarifadoTab.tsx`, `Estoque.tsx` | a fazer |
| 5 | Adaptação (kanban) | `ProducaoTab.tsx`, `ProducaoKanban.tsx` | a fazer |
| 6 | Telecom | `TelecomTab.tsx` | a fazer |
| 7 | Serralheria, Chicotes, Laboratório | `SetorDemandaTab.tsx` | a fazer |
| 8 | Painel TV | `PainelProducaoTV.tsx` | a fazer |
| 9 | Engenharia (kanbans) | `EngenhariaTab.tsx` | a fazer |
| 10 | Compras (kanban) | `ComprasTab.tsx` | a fazer |
| 11 | Serviços de terceiros (kanban) | `TerceirosTab.tsx` | a fazer |
| 12 | Logística, fretes e recebimento | `LogisticaTab.tsx`, `FretesPanel.tsx` | a fazer |
| 13 | Vistorias de pátio | `VistoriasPatio.tsx` | a fazer |
| 14 | Viagens (kanban) | `ViagensTab.tsx` | a fazer |
| 15 | Comercial / CRM (kanban) e Nova OP | `CrmTab.tsx`, `NovaOpOsModal.tsx` | a fazer |
| 16 | Licitações, contratos e atas | `LicitacoesTab.tsx`, `ContratoPagina.tsx` | a fazer |
| 17 | Cotações, Clientes, Marketing | `CotacoesTab.tsx`, `ClientesTab.tsx`, `MarketingTab.tsx` | a fazer |
| 18 | Formação de preços | `FormacaoPrecosTab.tsx` | a fazer |
| 19 | Cadastro de itens e Produtos | `CadastroItensTab.tsx`, `CadastroProdutosTab.tsx` | a fazer |
| 20 | Financeiro (todas as abas) | `FinanceiroTab.tsx` | a fazer |
| 21 | Fiscal | `FiscalTab.tsx` | a fazer |
| 22 | RH, Comissões, Ponto | `RHTab.tsx`, `PontoTab.tsx` | a fazer |
| 23 | SAC (kanban) e Dossiê NFC | `SacTab.tsx`, `VeiculosNfcTab.tsx` | a fazer |
| 24 | Relatórios e Dashboard | `RelatoriosTab.tsx`, `DashboardTab.tsx` | a fazer |
| 25 | Início e Calendário | `InicioTab.tsx`, `CalendarioTab.tsx` | a fazer |
| 26 | Demandas gerais, Minhas solicitações, Manuais | `AjustesProjetoTab.tsx`, `DemandaAvulsaPanel.tsx`, `MinhasSolicitacoesTab.tsx`, `ManuaisTab.tsx` | a fazer |
| 27 | Admin | `AdminTab.tsx` | a fazer |
| 28 | Tela de entrada | `LoginTab.tsx` | a fazer |
| 29 | Portais do cliente (só visual; nenhuma regra de acesso) | `public/portal.html`, `public/veiculo.html` | a fazer |
| 30 | Impressos (mesmos dados e mesmos textos, sobretudo contrato) | arquivos `*Impressao.ts`, `*Ficha.ts`, `*Contrato.ts` | a fazer |
| 31 | Passada final: janelas e avisos comuns, manuais, inventários, celular, escuro | todos | a fazer |

## 6. Melhorias que ficam para o usuário decidir

- Favoritos por pessoa e "arrumar minha tela".
- Botões de tamanho de letra e de contraste.
- Marcar item por item o que já foi instalado na Adaptação.

## 7. Decisões tomadas sozinho (para o usuário rever)

- 24/12: enquanto o plano estiver ligado, o `/ux-fluxo` da madrugada não roda (os dois mexeriam nas mesmas telas).

## 8. Diário

- 24/12/2026: plano escrito. Nada migrado ainda.
