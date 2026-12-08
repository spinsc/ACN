# Plano: arrumar a tela Comercial (CRM)

**Criado em 08/12/2026**, a pedido do usuário: revisão por um olhar de **frontend sênior** e um de **UX/UI sênior**, com foco em botões desalinhados, conteúdo cortado e responsividade errada. Acessibilidade ficou fora, a pedido do usuário.

**Estado: CONCLUÍDO e publicado em 08/12/2026** (fatias 1, 2 e 3 e a lista de OPs; as fatias 1 e 2 saíram junto numa publicação de outra sessão, às 11h21). Só consulta ou ajuste; o que está em "Fica para depois" não foi feito.

## Como foi medido

- A tela foi aberta de verdade em 7 tamanhos (1920, 1366, 960, tablet deitado e em pé, celular 390 e 360), nas 8 abas, nas janelas de novo registro e nas abas do cartão aberto.
- **Todos os dados eram inventados**, com nomes longos de propósito. Nada foi lido nem gravado no banco.
- Limites: quantidades e volumes não são os reais; a Formação de Preços dentro do cartão só foi medida, não revisada; Licitações (que usa a mesma janela dividida) não foi revisada.
- A auditoria de layout de novembro não abria o cartão do CRM nem tinha lote misto na lista de OPs, por isso parte disto passou.

## O que está errado

### A. Engana quem usa (corrigir primeiro)

| # | Problema | Causa | Correção |
|---|---|---|---|
| A1 | **O prazo do cartão erra um dia de manhã:** a sessão de hoje aparece "em 1 d" e a de ontem aparece "Hoje" | `diasAte`, `CrmTab.tsx:106`, compara o meio-dia da data com a hora de agora | Contar dia com dia. Conferir também `LicitacoesComum.tsx:275` e `DemandaAvulsaPanel.tsx:113`, com conta parecida (não testadas) |
| A2 | Valores com uma casa só: "R$ 53.180,5" | `fmtMoeda`, `CrmTab.tsx:96` | Sem centavos quando é redondo; senão duas casas |
| A3 | Data no formato do banco ("2026-12-08") no aviso de contato e no Relatório | `ContatoComercialAlertWidget.tsx:57` e `CrmTab.tsx:2949` | Dia/mês/ano |

### B. Quebra no celular e no tablet

| # | Problema | Causa | Correção |
|---|---|---|---|
| B1 | **Cartão aberto no celular fica em duas colunas**, a da direita com cerca de 100 px: abas cortadas, "Registrar" cortado, "Solicitar" por cima do texto | `ModoSplit.tsx` não tem regra para tela estreita | Abaixo de ~900 px, um lado por vez, com a troca "Dados / Abas". Só esconder, nunca desmontar (a Formação de Preços guarda trabalho não salvo) |
| B2 | No tablet e no celular, campos do cartão passam 14 px da própria caixa | A confirmar na correção | Junto com B1 |
| B3 | **Lista de OPs: um lote com fluxo misto estica a coluna "OP" para 597 px.** No tablet sobram só "OP" e "Ações"; no monitor de 1920 a tabela ainda rola e o cliente quebra em 7 linhas | `CrmTab.tsx:3885`, texto proibido de quebrar | Deixar a linha do lote quebrar |
| B4 | **No celular o primeiro cartão fica a 1.084 px, numa tela de 844:** aviso de contatos 412 px, números 524 px, filtros 176 px. No notebook o quadro começa a 564 de 768 | Tudo empilhado antes do quadro; o aviso de contatos se repete em todas as abas | Aviso recolhido numa linha ("4 contatos hoje"), só no Kanban; números recolhíveis; no celular, filtros atrás de um botão "Filtros" |

### C. Botões e textos cortados ou desalinhados

| # | Problema | Causa | Correção |
|---|---|---|---|
| C1 | **Cabeçalho das colunas cortado:** "Estimati…", "Envia…", "R$ 4,7…", "2 · 1…", "ACN 2 · DTC…" | Seis informações em 264 px numa linha só | Duas linhas: nome, quantidade e "+"; embaixo valor e sub-etapas |
| C2 | O botão ⋯ do cartão fica em dois lugares diferentes (22 cartões de um jeito, 8 de outro) | A linha de etiquetas quebra e leva o botão junto | ⋯ preso ao canto do título; markup e iniciais seguem na linha das etiquetas |
| C3 | "Próximo contato" vira colunas: "Hoje · 09:15" de um lado, o nome do outro | Segunda definição de `.acn-crm-prox` em `design.css:2843` | Texto corrido, que quebra normalmente |
| C4 | **O aviso vermelho "Contato comercial HOJE" cobre botões** (Faturar antes, Editar venda, Salvar Nota, ⋯) e fica por cima de janelas. Vale para o sistema todo | Caixa fixa de 360 × 270 px | **Decisão do usuário** (ver abaixo) |
| C5 | Lista de OPs: até 7 botões por linha, em 3 ou 4 fileiras, misturando MAIÚSCULAS e minúsculas; cabem de 2 a 4 OPs por tela | Toda ação virou botão | **Decisão do usuário** (ver abaixo) |
| C6 | Alturas diferentes lado a lado: filtros das OPs (28 × 32), "Selecionar todos" (28 × 33), "+ Novo Contato" × busca (28 × 23); abas do cartão quebram em duas linhas no notebook | Tamanhos soltos | Mesma altura por linha; abas do cartão rolam de lado só na tela estreita (no notebook seguem em duas linhas: escondê-las seria pior) |

### D. Organização (UX)

| # | Problema | Correção |
|---|---|---|
| D1 | A barra para rolar o quadro de lado só aparece no fim da página (mais de 3.000 px abaixo) e o nome das colunas some ao rolar | Quadro na altura da janela; cada coluna rola por dentro |
| D2 | Filtro de temperatura são três barrinhas sem nome; não parece filtro | Três botões: "Frio 6 · Morno 5 · Quente 9" |
| D3 | "Mês do pipeline" fica abaixo dos números, só muda os números (não o quadro) e vem com frase de instrução | Levar para dentro do bloco dos números e tirar a frase |
| D4 | Dois avisos de contato de hoje ao mesmo tempo (faixa no alto e caixa no canto) | Resolve com B4 e C4 |

### O que funciona bem (manter)

- Abas da tela que rolam no celular; lista de OPs que vira cartões no celular.
- Cartão abre com um clique e o menu ⋯ concentra as ações.
- Janelas "Nova venda direta" e "Nova OP" cabem na tela, com os botões sempre visíveis no rodapé (no celular, só o texto do campo de veículo é cortado).

### Por que isto volta a acontecer (nota do frontend)

- `CrmTab.tsx` tem 5.351 linhas e 123 estados: quadro, cartão, relatório, faturamentos, OPs e janelas no mesmo componente.
- Toda ação relê o quadro inteiro (`load()` é chamado em 20 pontos), o que pesa no banco pequeno.
- O estilo é um arquivo único de 8.000 linhas, onde uma regra repetida desmancha outra sem aviso (caso C3).

## Fatias para hoje

Cada fatia: `npx vite build`, `npm run conferir`, medir de novo nos 7 tamanhos (antes × depois) e commit local. **Publicar só com o OK do usuário.**

| Fatia | Itens | Tamanho | Risco |
|---|---|---|---|
| **1. Erros que enganam** | A1, A2, A3, C3, B3 | pequena | baixo |
| **2. Quadro e cartão** | C1, C2, D1, D2, D3, C6 | média | médio (arrastar cartões precisa ser testado) |
| **3. Celular e tablet** | B1, B2, B4 | média | médio (cartão aberto com Formação de Preços não salva) |
| **4. Aviso e lista de OPs** | C4, C5, D4 | média | depende das decisões |

Na fatia 1, levar o simulador de dados inventados para `ferramentas/auditoria_layout/`, para a medição antes × depois não se perder.

## Decisões do usuário (08/12/2026)

1. **O que fazer no dia:** fatias 1, 2 e 3.
2. **Aviso "Contato comercial HOJE" (C4):** fica como está (só a data passou a dia/mês/ano).
3. **Botões da lista de OPs (C5):** a ação principal visível e o resto num menu ⋯ (em commit separado).

Publicar é pedido à parte.

## Fica para depois (não é de hoje)

- Dividir o `CrmTab.tsx` em arquivos menores e parar de reler tudo a cada ação.
- Formação de Preços no celular (tela própria, também vaza botões).
- Aba Demandas (é um dos arquivos grandes ainda não migrados; perguntar antes).
- Rodapé da janela da licitação no celular: com muitas OPs lançadas ele toma boa parte da tela (a janela dividida em si já foi corrigida na fatia 3).
