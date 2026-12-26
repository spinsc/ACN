# Plano: segurança do banco (o que resta da Etapa 17)

Saiu do plano de UX e fluxo, encerrado em 24/12/2026. A história inteira (ondas 1 a 5b e 4e, o que cada uma fechou, os ensaios e como desfazer) está em [PLANO_UX_FLUXO_TRABALHO.md](PLANOS%20CONCLUIDOS/PLANO_UX_FLUXO_TRABALHO.md), seção "Etapa 17". As regras que valem para tabela, função e arquivo novos estão no `CLAUDE.md`, seção "Banco".

**Onde estamos:** ninguém lê nem grava sem entrar (os dois portais do cliente passam por quatro funções próprias); RH, comissões, dinheiro dos centros de custo, chat, menções, cards do CRM e das Licitações, frete, configurações do sistema, plataformas de licitação e avisos do sistema já têm regra própria; apagar é só do Admin onde nenhuma tela apaga (6b); cadastros, estrutura de instalação e apontamentos só a aba dona grava (6c); o dado de um setor só é lido e gravado só por quem tem a aba (6d); e cada um só vê a formação de preços dele e do setor dele (6e). **As cinco ondas estão no ar: nada mais a construir, falta o uso real.**

**Este arquivo é público.** O mapa tabela por tabela (quem lê, quem grava, quantas pessoas, o que quebraria) fica só na pasta local `MODULO_FISCAL/seguranca_banco/MAPA.md`, com as ferramentas que o refazem. Não copiar lista nem contagem para cá.

## Fase 1: levantamento (feito em 25/12/2026, só leitura)

Cada tabela foi cruzada com o código, função por função (quem inclui, altera, apaga e lê, e por qual aba se chega ali), com as funções, gatilhos e visões do banco, com as funções de servidor e com os portais; e com as abas das pessoas ativas. Os comandos que o banco guardou nos últimos 29 dias serviram de prova do que as pessoas gravam de verdade.

O que se aprendeu, e vale para qualquer onda:

1. **Separar a leitura das tabelas operacionais não compensa** (OP, pedido de compra, frete, demandas, OS, clientes e as filhas delas): são lidas pela janela da OP, pelo dossiê, pelas menções e pela busca, que são de todos, ou por aba que todos têm. Confirma o que se viu no pedido de compra em 04/11.
2. **O ganho está em gravar e, sobretudo, em apagar:** quase nenhuma tela apaga registro. Fechar isso protege muito, não muda tela nenhuma e se desfaz com um arquivo.
3. **Função que atualiza várias tabelas com o direito de quem chama falha calada** quando uma delas fecha (o banco responde "ok, 0 linhas"). A troca do número da OP é o caso: antes de fechar o que ela toca, passa a rodar com o poder do dono, com a pessoa achada pelo crachá.
4. **Responder a uma Menção grava no registro mesmo de quem não tem a aba** dele: ao fechar o Comercial, incluir continua de quem entrou; ler, alterar e apagar, não.

## Ondas propostas (menor risco primeiro)

| Onda | Assunto | Muda tela? | Situação |
|---|---|---|---|
| **6a** | Configurações do sistema e do portal com a mesma regra do painel do Admin; tabelas que nenhuma tela usa | não | **aplicada em 25/12/2026** |
| **6b** | Apagar só o Admin, onde nenhuma tela apaga; histórico só recebe linha nova; troca do número da OP pelo crachá | não | **aplicada em 25/12/2026**, em duas partes (6b1 e 6b2) |
| **6c** | Cadastros, estrutura de instalação e apontamentos: todos leem, a aba dona grava (modelo da onda 4b) | não | **aplicada em 25/12/2026**, em duas partes (6c1 e 6c2) |
| **6d** | Dado de um setor só (NFC, tarefas do Financeiro, propostas, vendas, vouchers, histórico do CRM, documentos das licitações): ler e gravar pela aba | não | **aplicada em 25/12/2026** |
| **6e** | Formação de preços por pessoa e setor: regra decidida pelo Matheus em 07/12/2026 | sim | **aplicada em 25/12/2026**, em duas partes (peças, telas publicadas, trava) |

**Não entra:** separar a leitura das tabelas operacionais. OS do SAC, clientes, garantia e vistoria só com desenho próprio (visão com o básico, ou regra por pessoa), se o Matheus pedir.

**A cada onda:** SQL, `_reverter` e ensaio com o crachá de cada pessoa ativa, tudo desfeito no fim (modelo: `supabase/sql/etapa17_ensaio_onda4e.sql`); `supabase/sql/ensaio_de_custo.sql`; OK do Matheus; aplicar fora do horário, por grupo e com trava curta; conferir ao vivo e `/saude-banco`.

## Decisões do Matheus

Em 25/12/2026, em janela:

1. **Por onde começar: 6a e 6b juntas.** SQL e ensaio podem ser preparados; aplicar é outro OK. As férias coletivas (até 01/01/2027) são a melhor janela.
2. **Apagar no banco: só o Admin.** O que as telas já deixam excluir continua como está.
3. **Histórico do CRM e documentos das licitações: lê só quem tem a aba** (CRM, Licitações, Telecom). Responder a uma Menção continua valendo para todos.
4. **Visão "só o básico" da OS do SAC e de clientes: não criar agora.** Nessas, só o apagar se fecha.
5. **Formação de preços (6e):** cada pessoa vê as suas e as do setor; Admin e gerentes, todas; a de Admin, só eles; quem trabalha o processo ligado também vê; a "reservada" não abre pela ligação. O setor é o de quem criou a primeira versão, no dia em que criou. Quem vê também altera. Quem não vê sabe que existe, sem preço. Relatório "Markup Vendedor" só para Admin e gerentes. PDF anexado à OP sem custo nem margem.

## Andamento

- **25/12/2026, ondas 6a e 6b APLICADAS (com o OK do Matheus, no feriado):** três migrações, `etapa17_onda6a_configuracoes_e_sem_uso`, `etapa17_onda6b1_apagar_e_historico` e `etapa17_onda6b2_apagar` (SQL, `_reverter` e ensaio com os mesmos nomes em `supabase/sql/`). Nenhuma tela mudou, nenhum dado foi mexido.
  - **Ensaio antes (tudo desfeito):** 26 pessoas ativas, 3.971 conferências, 0 falhas, com a reversão devolvendo as regras de antes. Onde a tabela está vazia, o que vale é o texto da regra, conferido à parte.
  - **Custo:** igual com e sem as ondas. A única linha acima do limite no ensaio de custo é a lista de OPs com todas as colunas (limite 120 ms; 170 antes, 134 no ensaio, 145 depois), que já passava antes: lê também as OPs faturadas e cresce com o tempo. Não é das ondas; fica anotada.
  - **Conferido ao vivo:** pelo caminho das telas, a conta de teste (que não é Admin) lê tudo o que lia, não vê as tabelas sem uso nem o PIN do portal, e o portal do cliente segue lendo as quatro chaves dele. CPU normal, nenhum tempo esgotado.
  - **Falta o uso real:** trocar o número de uma OP pela tela (Comercial ou gerente) e salvar uma configuração no Admin.
- **25/12/2026, onda 6c APLICADA (com o OK do Matheus, no feriado):** duas migrações, `etapa17_onda6c1_cadastros_e_estrutura` e `etapa17_onda6c2_apontamentos`. Nenhum dado foi mexido. SQL em duas partes, os dois `_reverter` e um ensaio só para as duas (`supabase/sql/etapa17_onda6c1_*`, `etapa17_onda6c2_*` e `etapa17_ensaio_onda6c.sql`).
  - **Quem grava foi conferido em três lugares:** no código (cada gravação e a aba que chega nela), nas funções e gatilhos do banco e nos registros de quem já gravou. Ninguém ativo que já gravou fica de fora.
  - **O cadastro de itens ganha uma guarda por coluna:** os setores que hoje mudam controle de estoque, mínimo, ideal, categoria, endereço e serial continuam mudando só isso; o resto é do Admin, como a tela já faz.
  - **Custo medido com a onda aplicada e desfeita:** igual ao de sempre.
  - **Ensaio antes (tudo desfeito):** 26 pessoas ativas, 2.325 conferências, nenhuma falha da onda, com a reversão devolvendo as regras de antes. Entraram as funções que gravam com o direito de quem chama (carga de saldo, regra do carro, pedido de desenvolvimento), o cancelamento da OP que solta a reserva e o "Ver como". Onde a tabela está vazia, vale o texto da regra, conferido à parte.
  - **Publicado antes de aplicar** (`5874732a`): a caixa "Serial" da lista de material (`SerialDosItens.ts`) agora diz quando o banco não gravou; sem permissão ela aparecia marcada sem estar.
  - **Conferido ao vivo:** todas as regras de gravar estão como o arquivo manda, a conta de teste lê tudo o que lia, a chave pública não lê nada, CPU normal, nenhum tempo esgotado nem gravação recusada. As telas da Engenharia que ganharam o visual novo no mesmo dia gravam pelas mesmas abas.
  - **Falta o uso real, na volta das férias:** Engenharia ou PCP mexer numa estrutura e numa tarefa, Almoxarifado mudar o mínimo ou o endereço de um item, SAC incluir um equipamento.
  - **Para repetir em outra onda:** rascunho de ensaio com coluna ou apelido de mesmo nome de uma variável para tudo no meio. Cada parte final do ensaio roda separada, para uma não esconder o resultado das outras.
- **Regra que ficou:** tela nova com botão de excluir numa dessas tabelas precisa de política nova; sem ela o banco responde "ok, 0 linhas". Histórico só recebe linha nova.
- **SQL de onda só vai ao repositório público depois de a onda estar aplicada.** O conector pede confirmação e ela vence em 10 minutos: mandar tudo num pedido só, com o Matheus por perto.

## Do Matheus

- Conferir no painel do Supabase (Database › Backups) se a recuperação a qualquer momento (PITR) está ligada. A cópia diária de 7 dias está incluída no plano.

O que tem plano próprio: arquivos antigos ainda públicos (`PLANO_BUCKET_PRIVADO.md`) e a caixa "Ver valores" (`PLANO_VER_VALORES_NO_BANCO.md`).
- **25/12/2026, onda 6d APLICADA (com o OK do Matheus, no feriado):** uma migração, `etapa17_onda6d_dado_de_um_setor` (SQL, `_reverter` e ensaio em `supabase/sql/`). Só regras de acesso; nenhum dado, coluna, função nem tela mudou.
  - **Quem lê e quem grava foi conferido** no código (e refeito sobre a versão publicada no mesmo dia), nas funções, gatilhos e visões do banco e nos registros de quem já gravou. Nenhuma tela de outro setor lê o que se fechou.
  - **Responder a uma Menção continua de todos:** quem entrou ainda inclui a observação no card e o andamento na licitação (a entrega do frete também anota ali), sem ler o resto.
  - **O fechamento do mês dos centros de custo continua lido por todos**, de propósito: a tela que lesse vazio acharia que o mês está aberto. Fechar e reabrir seguem no gatilho dele.
  - **"Últimas visualizadas" passou a ser de cada pessoa:** ninguém lê nem grava a lista de outra.
  - **O gatilho que junta as duas linhas da mudança de etapa do card ficou como estava:** bastou dar o alterar a CRM e Telecom. Com o poder do dono, quem não tem a aba poderia escrever por ele.
  - **Ensaio antes (tudo desfeito):** 26 pessoas ativas e mais 12 abas testadas sozinhas na conta de teste (pessoa de verdade tem muitas abas juntas, o que esconderia uma aba faltando), 2.608 conferências, nenhuma falha, reversão igual. A escrita do ensaio foi provada antes num Postgres local com dados inventados: 13 defeitos plantados, 13 pegos.
  - **Custo:** igual ao de sempre.
  - **Conferido ao vivo:** pessoa sem as abas não enxerga nada dessas tabelas e segue vendo as OPs, o Calendário e as visualizações dela; a conta de teste lê tudo o que lia; a chave pública não lê nada; o portal responde; CPU normal e nenhum tempo esgotado.
  - **Falta o uso real:** Comercial e Licitações anotarem num card e numa licitação, o Financeiro mexer numa tarefa, e alguém sem a aba responder a uma Menção.
- **25/12/2026, onda 6e APLICADA (com o OK do Matheus, no feriado):** duas migrações, `etapa17_onda6e1_formacao_pecas` e `etapa17_onda6e2_formacao_trava`, com as telas publicadas entre uma e outra (`7fed0edb`). SQL, os dois `_reverter` e o ensaio em `supabase/sql/`. O único dado gravado foi o setor de origem de cada formação, numa coluna nova.
  - **Quem decide é o banco:** a regra restritiva soma-se às que já havia (entrar, ter a aba, não estar excluída). Propostas, histórico e aprovações seguem a formação; ligar uma formação a um processo só quem a vê.
  - **Lançar a OP, montar a ata, o dossiê e a busca de vínculo não leem mais a formação:** usam funções que devolvem itens, quantidades e nomes, nunca custo, markup nem preço.
  - **Autor e setor marcado só Admin e gerentes mudam;** para os outros o valor de antes fica, senão a pessoa se daria o acesso.
  - **Ensaio antes (tudo desfeito):** 38 pessoas (as ativas e a conta de teste em cada setor), 452 conferências, nenhuma falha, reversão igual. Escrito e provado antes num Postgres em memória: 95 conferências e 52 de 52 defeitos plantados na regra, 25 de 25 no ensaio.
  - **Telas:** 38 conferências próprias (uma lê o PDF por dentro) e as vizinhas sem falha; revisão independente antes de publicar.
  - **Custo:** igual ao de sempre; quem vê menos formações lê mais rápido.
  - **Conferido ao vivo:** cada pessoa ativa vê exatamente o que a regra prevê; a conta de teste, de outro setor, abre o Comercial com os dados reais e lê "Tem preço, de outro setor"; a chave pública não chama as funções; CPU normal, nenhum tempo esgotado.
  - **Voltar atrás:** o `_reverter` da trava devolve o acesso na hora; as telas funcionam com ou sem ela.
  - **Falta o uso real, na volta das férias:** Comercial e Licitações abrirem uma formação do setor e lançarem a OP de um card cuja formação é de outro setor; alguém da Engenharia ou do Compras abrir uma OP ligada a uma formação que não vê.
