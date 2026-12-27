# Inventário 31 — Passada final, primeira fatia: perguntas, avisos e as janelas que sobraram

Feito sobre `origin/main` 4d6ab62e (27/12/2026). Só o que ainda estava no visual antigo: 11 janelas e as peças do `Feedback.tsx`.

**Arquivos:** `Feedback.tsx`, `CancelamentoVendaTela.tsx`, `ChegadaDoLoteTela.tsx`, `DataPrometidaTela.tsx`, `OpsExcluidas.tsx`, `ComprasLigadas.tsx`, `ClienteUtils.tsx`, `SolicitacaoCompra.tsx`, `VeiculoCadastro.tsx`; estilos em `design.css` (avisos e perguntas) e `visual-novo.css`.

**Onde aparecem:** as perguntas e os avisos, em todas as telas; as janelas, no Comercial, na janela da OP, no Dossiê, no SAC, na Garantia, na Licitação, na Nova OP, na Locação e no Admin.

| Função | Antes | Condição | Destino |
|---|---|---|---|
| Aviso: tom, ícone, título e resto, fechar, Fechar todos com 2 ou mais, erro só sai fechando | `Feedback.tsx` FeedbackRaiz | a mesma | mesmo lugar, só a aparência |
| Confirmar: Cancelar, Confirmar ou "Sim, continuar", Esc, clique fora, foco no botão | JanelaPedido | `p.perigo` muda cor e texto | mesmo lugar |
| Pedir texto: campo, Enter confirma, texto selecionado | JanelaPedido | `p.tipo === 'texto'` | mesmo lugar |
| Escolher entre vários caminhos: Voltar sem gravar e as opções | JanelaDeEscolha | a mesma | mesmo lugar |
| Sair com algo por salvar: Continuar, Fechar sem salvar, Salvar e fechar (desligado se falta algo) | JanelaSaida | `podeSalvar`, `salvarDesligado`, `parte` | mesmo lugar |
| Cancelamentos esperando resposta: faixa, Responder, um cartão por OP, Cancelar a OP, Não cancelar, X | `CancelamentoVendaTela.tsx` | botões desligados com `ocupado` | `JanelaVn` |
| Quais carros chegaram: lista com caixinhas, Marcar todas (2 ou mais), falhas, Registrar, Fechar | `ChegadaDoLoteTela.tsx` | Registrar pede ao menos um; os dois desligados enquanto grava | `JanelaVn`, com X |
| Data prometida: data ou dias, motivo, erro, Gravar, Cancelar | `DataPrometidaTela.tsx` | dias só com `permiteDias(opl)` | `JanelaVn`, com X |
| OP excluída: quem, quando, motivo, o que foi desligado, dados, itens, histórico, leitura recusada, Fechar | `OpsExcluidas.tsx` | a mesma | `JanelaVn`, com X |
| Compras da OS: o quadro das compras e pedir compra | `ComprasLigadas.tsx` | pedir só com a OS viva | `JanelaVn` |
| Cadastrar cliente: PF ou PJ, nome, documento, telefone, e-mail, empresa, Criar e selecionar | `ClienteUtils.tsx` | empresa vinculada só na PF, fantasia só na PJ | `JanelaVn`, com X |
| Buscar cliente: busca, tabela, Selecionar, Criar novo, Fechar | `ClienteUtils.tsx` | Criar novo só com `permitirCriar && onCriar` | `JanelaVn`, com X |
| Salvar ou atualizar o cliente no cadastro (`ClienteSalvarModal`) | `ClienteUtils.tsx` | nenhuma tela a abre | fica como está, sem uso |
| Solicitar compra: lote inteiro com a prévia, os campos, erro, Enviar, Cancelar | `SolicitacaoCompra.tsx` | lote só com `unidadesDoLote > 1`; desligados enquanto envia | `JanelaVn`, com X |
| Cadastrar ou editar veículo: tipo, FIPE (marca, modelo, versão, anos), à mão, nome, anos, observações, trocar o Modelo das OPs, Salvar, Cancelar | `VeiculoCadastro.tsx` | `editando`, `manual` | `JanelaVn`, com X |

Também conferidos: no veículo, "Preciso do nome exato da FIPE", "ver anos anteriores" e a contagem de OPs ligadas; na compra, "Sugerir pelo que foi vendido"; na data prometida, a linha "O carro chegou em…".

**Mudança de propósito:** em Cancelamentos o clique fora não fechava (o X antigo não era reconhecido); agora fecha, como em toda janela. Ela não tem campo, nada se perde.

Clique fora: todas passam pela regra geral (`JanelaFecharFora.ts`): fecha se nada mudou, pergunta se mudou.

**Sem uso e deixados como estão:** `ClienteSalvarModal`, `KanbanColuna.tsx`, `App.css`, `Themecontext.tsx`, `useUnread.tsx`, `TerceirosFormularios.ts` e a `Janela` antiga de `FiscalCadastrosTela.tsx`: nenhuma tela os abre. Apagar é decisão do usuário.

## Segunda fatia: os estilos antigos sem uso

Feita sobre `origin/main` 60e9bb52 (27/12/2026). **Nenhum arquivo de tela mudou**: só as folhas de estilo, uma ferramenta nova e quatro arquivos de teste. Uma regra viva mudou: `.acn-vn-titulo-acoes` agora quebra de linha quando os botões do título não cabem.

- **Saíram** 1.846 classes `acn-*` (3.309 seletores, 3.173 regras inteiras) de 16 folhas. A folha principal publicada caiu de 845 kB para 550 kB.
- **Como se achou:** `ferramentas/visual_novo/estilos_sem_uso.cjs` (sem nada, só lista; `--tirar` tira; `--nomes` e `--montadas` mostram os nomes). Sai só o seletor que exige uma classe que não aparece em nenhum código nem pode ser montada em tempo de execução.
- **Como se provou:** a revisão independente refez a lista por outro método; o que ficou é idêntico ao de antes em seletor, declarações e ordem; e um vigia, ligado em todos os testes de tela, não viu nenhuma dessas classes aparecer.
- **Continuam no lugar** as classes sem o prefixo `acn-` (`index.css` e o começo do `design.css`: `modal-overlay`, `sec-card`, `form-group`…), que ainda são usadas, e os componentes sem uso listados acima, que ficam para o usuário decidir.
- **Componentes que nenhum inventário citava pelo nome** (`LocacaoTela`, `MarkupTermometro`, `CampoTelefone`, `DevolucaoNaEdicao`, `RichTextInput` e outros vinte) foram conferidos: são peças de telas já migradas, e nenhum abre janela no desenho antigo.

## Terceira fatia: a última volta no celular e no escuro

Feita sobre `origin/main` 3fd8c345 (27/12/2026). Só estilo; nenhum arquivo de tela mudou. As 165 telas e abas do menu foram abertas e medidas em celular, celular pequeno, tablet e notebook.

| O que estava errado | Onde | Conserto |
|---|---|---|
| Lista/Tabela (e Quadro/Agenda) espremido até virar um risco | celular: Cartões, Centros de custo, Tarefas, Colaboradores, Comissões | `.acn-vn-visao` não encolhe; `visual-novo.css` |
| Texto da faixa de aviso numa tira de uma palavra por linha, ao lado do botão | celular, todas as telas com "Tentar de novo" | a faixa quebra de linha; `visual-novo.css` |
| Linha única de tabela ("Nenhum…") empurrada para a direita | celular, tabelas em cartões | recuo igual dos dois lados; `visual-novo.css` |
| Busca do cabeçalho com 36 px de altura | tablet | 40 px; `visual-novo-casca.css` |
| "Ctrl K" em letra 11 | computador | letra 12; `visual-novo-casca.css` |
| O canto vazio em volta do 💬 segurava o clique do que estava embaixo (Editar venda) | todas | só o botão redondo recebe o clique; `visual-novo-paineis.css` |
| "+ Adicionar" da última coluna embaixo do 💬 | quadro do Comercial, menos no celular | folga no fim da rolagem; `visual-novo-comercial.css` |

Os três testes que falhavam estavam atrás do sistema: a aba Locação é nova, Notas de entrada e Veículos usam a moldura do Fiscal, e a lista do Comercial hoje abre em Lista. A lista de telas do `restos.cjs` era escrita à mão e deixava de fora Demandas gerais, Dossiê NFC, Painel TV e Comissões; agora sai do código.
