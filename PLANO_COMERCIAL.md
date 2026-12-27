# Plano — Comercial: a venda vira OP certa de primeira e não se perde no caminho (24/12/2026)

> **Estado: a ONDA 0 foi construída em 24/12/2026 (ver "Onda 0, como ficou", na seção 5); as ondas 1 a 8 seguem só no papel.** O pedido inicial de 24/12/2026 era o mesmo método do Almoxarifado e do PCP no Comercial, só o plano; no mesmo dia o Matheus mandou começar a Onda 0.
> Origem: sete especialistas (agentes, só leitura) olharam o caminho da venda por ângulos diferentes — dono do processo (PRO), o que vem antes da OP (ANT), o que volta depois (DEP), tela e uso (TEL), dados (DAD), arquitetura de código (ARQ) e jornadas (JOR). O de dados fez consultas só de leitura no banco em 24/12, a partir das 11h30; eu fiz mais três, marcadas "(minha leitura)". **Os achados que mais pesam foram conferidos de novo no código por mim (seção 11);** o que é só leitura de código, sem prova do efeito, vem marcado "hipótese".
> **Atenção aos "há N dias":** férias coletivas de 21/12 a 01/01 contam como dias parados.
> Toda mudança que mexa na interface com o PCP, o Almoxarifado, o Telecom, o Fiscal ou a Logística diz, no item, o que muda do lado deles. **Não existe manual do Comercial;** o do Telecom e o da Adaptação se atualizam se a tela deles mudar.

---

## 1. O quadro em dez linhas

1. **Pouca gente opera:** na prática 3 pessoas do Comercial e 2 gerentes comerciais (15 dos 25 usuários ativos têm a aba). Em 90 dias: 203 vendas e 428 OPs criadas, **364 pela "Nova OP" à mão**.
2. **A OP que o sistema cria sozinho ao ganhar a venda quase não funciona:** desde 25/11, de 65 cards levados a Empenhado ela criou 5, e as 5 voltaram por "falta fluxo de entrega" (o card não tem onde informar; 0 dos 397 cards têm). Quem vende lança a OP à mão.
3. **Há defeitos que estragam dado:** "desmembrar" cria unidades vazias direto no PCP (e o "Cancelar" da pergunta grava mesmo assim); a OP automática de venda da Detech nasce como ACN; o campo "Estágio" dentro do card pula as travas do funil.
4. **Avisos que o Matheus decidiu em 01/10 sumiram junto com o WhatsApp** (26/11) e nada entrou no lugar: Fiscal devolve e OP nasce incompleta sem ninguém ser avisado.
5. **O que o Comercial muda depois de a OP começar não chega à fábrica,** e a venda que cai continua andando.
6. **A venda pronta trava na liberação:** 28 OPs esperam o Comercial "Liberar ao Fiscal"; 24 não têm CPF/CNPJ, que a liberação exige e a venda de adaptação nunca pediu.
7. **O prazo deixou de dizer alguma coisa:** 170 de 261 OPs em andamento com a data vencida; o prazo digitado no card nem chega à OP de adaptação.
8. **"OPs em aberto" é lista, não fila:** o lote devolvido some dentro da linha do lote, só as devolvidas têm contador e três filtros não filtram nada ali.
9. **O funil registra a venda ganha, não a acompanha:** 1 de 89 cards em aberto com retorno marcado de hoje em diante; 6 em cada 10 ganhos foram criados e levados a Empenhado em menos de 10 minutos.
10. **O código é frágil aqui:** um arquivo de 5.372 linhas (cerca de 125 estados, 102 alterações desde 01/10) e nenhum teste para o nascimento da OP, o funil e o desmembrar.

---

## 2. Números reais (banco, 24/12/2026; 90 dias salvo dito)

> "Viva" = OP não excluída. Horas em horas corridas (há fim de semana e férias). O que não deu para medir está no fim da seção.

| Assunto | Número |
|---|---|
| Quem opera | 25 usuários ativos, 15 com a aba CRM; na prática 3 do Comercial e 2 gerentes comerciais; o perfil Comercial criou 213 dos 222 cards |
| OPs criadas | 428: 364 pela Nova OP (ou outro caminho sem registro próprio), 50 cópias (29 excluídas), 7 rádios direto ao Telecom, **5 automáticas do CRM**, 2 de garantia |
| Vendas | 203 (OPs vivas), 43 sem card (21%); 26 vendas em lote somam 219 unidades (maior: 39). O gerente lança os lotes; o Comercial lança o varejo |
| **Ida a Empenhado desde 25/11** | 65 cards: **30 já tinham OP lançada à mão antes de mover**; 27 tiveram a OP lançada à mão depois (**17 deles sem PV na hora de mover**, e sem PV a automática se recusa); 5 automáticas; 3 sem OP |
| Empenhado sem OP | 22 cards; 7 têm OS do SAC; **15 sem OP nem OS** (só 3 movidos desde 25/11) |
| Liberar ao Fiscal (hoje) | **28 OPs (7 vendas)**, todas com o prazo vencido; mediana de 9,8 dias parada; **24 sem CPF/CNPJ**; 25 sem ligação a um cliente do cadastro |
| Liberar ao Fiscal (90 dias, 187 OPs) | mediana 28 h; **30% passaram de 7 dias**; um quarto passou de 233 h |
| Documento | das 261 OPs em andamento, **191 sem CPF/CNPJ** |
| Devoluções PCP → Comercial | 18; **7 a pedido do próprio Comercial**, 6 por quantidade errada (uma venda em lote), 4 por carro ou pergunta sem resposta, 1 pedido duplicado; mediana 1,7 h para voltar, 1 em cada 10 passou de 218 h |
| Devolução do Fiscal | a única OP hoje em "Devolvida Comercial" foi devolvida pelo Fiscal há 22 dias, **sem nenhuma Menção** |
| **Prazo vencido** | **170 de 261** OPs em andamento (83 das 128 aguardando início de produção) |
| Chegada do carro | 20 registros desde 24/11; de 67 OPs que começaram a produzir, **15** tinham a chegada registrada |
| Alertas de "entrega" ao Comercial | 289; 120 não lidos; 104 encerrados sozinhos |
| Funil: cards em aberto (89) | **30 com contato vencido, 58 sem contato marcado, 1 em dia**; 65 sem alteração há 30 dias, 17 há 90 |
| Funil: ganhos | 163 cards chegaram a Empenhado; **97 (60%) criados e movidos em menos de 10 minutos**; cerca de 8 em 10 vieram direto de Estimativa |
| Cards escondidos | 31 cards antigos de venda direta em etapa do funil de licitação (**hipótese:** não aparecem no quadro) |
| Empresa da OP | Número "D" (Detech): 48 gravadas como Detech e **3 como ACN** (minha leitura); a conferência dessas é tratada fora deste arquivo |
| Desmembrar | usado **uma vez** (22/08), numa OP antiga em que a original já não tinha itens: **o defeito é do código, sem dano medido** (minha leitura) |
| Funcionando | desde 04/12 (OP só completa), 79 OPs de adaptação, **0 devolvidas ao Comercial** por dado faltando |
| Pausa pelo Comercial / Vendas do Telecom | nenhum uso desde que existem |
| Exclusões desde 11/11 | 42; 27 num só dia (cópias com itens errados) |
| Correções do Comercial depois de o PCP liberar | chassi 54, placa 24, nome do cliente 17, previsão do carro 14, data de entrega 13, veículo 7, fluxo 2; itens vendidos alterados depois do PCP: 3 OPs |

**O que não deu para medir:** por que 10 dos 27 cards não geraram a OP sozinhos (o aviso mostrado na tela não é guardado); o motivo da espera na liberação (o sistema não pergunta); a conversão e o tempo por etapa do funil (o histórico de etapa sai em dobro e a linha automática traz o responsável no lugar de quem moveu).

---

## 3. Achados consolidados

### A. Do card ganho à OP [ANT, ARQ, PRO, JOR, DAD]
- **A OP automática nasce incompleta por construção.** O card não tem fluxo, destino, frete, carro, quantidade nem tipo (`CrmTab.tsx:135-185` e a janela do card `:4832-4975`), e a OP automática copia só o que o card tem (`:2085-2103`). Para completar, o vendedor passa por 3 ou 4 telas (Editar, itens, perguntas, Reenviar).
- **Venda de vários carros vira 1 OP** com o material de todos; o lote lançado depois pela Nova OP fica ao lado da órfã (só gerente exclui).
- **O cliente da OP automática é o órgão ou o título do card** (`:2092`), sem ligar ao cadastro nem levar CPF/CNPJ. Venda direta guarda o cliente em outro campo, que é ignorado. É uma das causas da fila de liberação.
- **Sem PV a OP não nasce,** e a janela "Qual empresa venceu?" não pede o PV (`:4234-4252`; o título diz "Licitação Vencida!" também na venda direta). Card ganho sem OP fica igual aos outros (o selo "Sem OP" só existe no Telecom).
- **Pela janela do card a criação automática parece falhar sempre:** o valor vai formatado em português ("1.234,56" ou vazio) para um campo numérico (`:112-113, 227` → `:1996-1997` → `:2091`). **Hipótese forte** (conferida no código; o banco só aceita número). Arrastando o cartão funciona.
- **Venda só de serviço de terceiro e rádio sem veículo pelo card** não têm caminho: a automática não leva o fluxo, o vendedor não pode escolher "só terceiro" depois (`:1215-1218`) e o rádio corrigido vai ao PCP em vez do Telecom (`Devolucao.ts:175-178`).
- **Duas OPs da mesma venda:** o botão "Nova OP / OS" da janela do card não pergunta se já existe (`:4991`); OP lançada pelo card não se liga à licitação do card, e a da licitação não leva o PV (`LicitacaoEntregas.tsx:296-322`).
- **A OP que a licitação gera não leva a empresa** (mesmas linhas): licitação da Detech abre como ACN.
- **Formação → OP (hipótese, confirmar com o pessoal):** a OP leva a quantidade da linha sem o multiplicador do item ou subgrupo (`OpItens.tsx:49-68` × `FormacaoCalculo.ts:108-130`); mesmo item em duas linhas não soma na estrutura; leitura que falha vira "sem formação de preços".

### B. Defeitos que estragam dado hoje [ARQ, TEL, DEP, JOR, PRO]
- **B1. Desmembrar** (`CrmTab.tsx:1207-1340`; conferido). A pergunta diz "Cancelar = só salvar a quantidade" e os botões se chamam Confirmar e Cancelar: **quem queria desistir grava**. Confirmando, as unidades /02… nascem em "Em Espera PCP" sem itens vendidos, fluxo, frete, destino, cliente ligado nem CPF/CNPJ, sem passar pela lista de obrigatórios (mesmo que a original esteja devolvida), e o que foi digitado na mesma janela (fluxo, endereço…) é descartado sem aviso. Duas gravações soltas: se a segunda falha, os valores ficam contados em dobro.
- **B2. Empresa da OP** (`:2085-2103`; conferido). A OP automática não grava a empresa que venceu e o banco preenche "ACN" por padrão (`mencoes_e_op_campos.sql:7`); a edição do Comercial mostra ACN quando o campo está vazio e **grava ACN** ao salvar qualquer coisa (`:1359`). Contraria a regra "nunca ACN por padrão".
- **B3. Campo "Estágio" dentro do card** (`:4878-4883`; conferido). Grava direto, conferindo só contato e empresa: dá "Enviado" sem PV, temperatura e próximo contato; "Faturado" com OP aberta; "Perdido" sem motivo; e pula o checklist obrigatório. O arrastar exige tudo (`:799-866`). "+ Adicionar" numa coluna Empenhado cria card ganho sem PV e sem OP.
- **B4. Gravações sem conferir** linha ou etapa (mover card, salvar a OP do Comercial, chassi e placa do lote, checklist, perda, desistência, venda, exclusão de card e documento, edição de lote): o banco pode responder "ok, nada gravado" e a tela diz que salvou; tela velha passa por cima de quem mexeu depois.
- **B5. A lista de itens vendidos se apaga entre telas:** PCP ("Sem estrutura", `ConfigurarOp.tsx:142-148`), Comercial (`AcnTabShared.tsx:856`) e lote regravam a lista inteira da cópia aberta na tela; a última apaga a mudança da outra.

### C. Depois que a OP nasce: o que volta ninguém avisa, o que muda ninguém vê [DEP, JOR, PRO, DAD]
- **C1. Avisos sumidos** (conferido): a regra decidida em 01/10 avisava quem abriu, o responsável e o gerente quando a OP nascia incompleta e quando o **Fiscal** devolvia; os dois saíram com o WhatsApp (commit `163567b7`). Só o PCP, o Almoxarifado e o Telecom ganharam Menção no lugar. O Fiscal devolve só com texto e histórico (`FiscalTab.tsx:449-479`), sem categoria, sem Menção, e o reenvio ao Fiscal volta sem conferência e sem avisar o Fiscal.
- **C2. Mudança da venda não chega:** itens vendidos (Admin e gerente, em qualquer etapa; `AcnTabShared.tsx:839-874`) e "Editar a OP" (quem tem a aba CRM: fluxo, carro, chassi, CIF/FOB, endereço, quantidade, prazo, valor e número de nota, até em OP faturada; `OplEdicao.tsx:417-522`) gravam **sem avisar quem está com a OP** e, na edição, sem linha no histórico da OP. A troca de fluxo por ali contorna a regra da troca de fluxo (só até o kit fechar).
- **C3. Endereço corrigido depois do pedido de frete não chega à Logística** (o pedido guarda uma cópia), e quem pediu a correção não é avisado de que foi feita.
- **C4. Venda que cai:** "Perdido" e "Desistência" não olham as OPs (`CrmTab.tsx:2434-2469`; conferido), e cancelar a OP é só Admin e gerente, pela edição completa, sem avisar PCP, Almoxarifado, Adaptação nem Compras. Uma OP "Cancelado" ainda impede o card de ir a "Faturado" arrastando.
- **C5. "Aguardando o Comercial" não chega ao Comercial:** o PCP e o Almoxarifado marcam o motivo da espera, mas a lista do Comercial não o mostra nem avisa.
- **C6. A OP espera o vendedor e ninguém o chama:** frete saiu (liberar ao Fiscal) e nota emitida ("confirme a entrega") não viram pendência dele; "produção concluída" vai ao painel Avisos misturado a início e pausa.
- **C7. A Menção abre uma janela onde o vendedor não consegue resolver:** sem "Editar" nem "Reenviar" (só o gerente tem "Editar OP" ali); a janela "Editar a OP" não mostra o motivo da devolução nem o que falta.
- **C8. A pausa não avisa o Compras** (pode seguir comprando para a OP pausada).

### D. A liberação ao Fiscal [DAD, DEP, TEL]
- **D1.** A janela exige CPF/CNPJ (decisão de 09/12), mas a adaptação nunca o pede no nascimento e a janela não o traz do cadastro nem oferece usar o mesmo nas outras OPs da venda: 23 das OPs paradas são de apenas 2 vendas, e o mesmo documento tem de ser digitado OP por OP. **Hipótese:** é uma das causas da fila.
- **D2. O e-mail ao Fiscal só sai pela janela da OP** (`AcnTabShared.tsx:957-997`); pelo botão da lista, pelo lote e pelo "Liberar em lote" não sai, sem aviso (conferido).
- **D3.** Lote parcial liberado não deixa lembrete das que ficaram.

### E. Prazo e chegada do carro [DAD, PRO, ANT]
- **E1. O prazo digitado no card se perde:** a automática não o leva e, em adaptação, a Nova OP também o descarta (ali vale "dias depois da chegada do carro").
- **E2. Três campos de prazo** (previsão, prazo comercial, prazo de produção) e telas diferentes mostram campos diferentes; o vendedor pode dizer ao cliente uma data que a fábrica não vê.
- **E3. Não há "data prometida" guardada:** a chegada do carro recalcula a data e a pausa soma dias; depois não dá para dizer se a promessa foi cumprida.
- **E4. Com 2 de cada 3 OPs vencidas, o vermelho e os avisos de "entrega" viraram ruído;** a chegada do carro quase não é registrada (15 de 67).

### F. A lista "OPs em aberto" e as janelas [TEL, PRO, JOR]
- **F1.** Ordem só por entrada ou "parada há mais tempo"; sem ordem nem filtro por prazo; único contador: devolvidas.
- **F2.** **A linha do lote esconde situação, devolução, prazo e responsável** ("Ver unidades para detalhes individuais"), e o reenvio é uma OP por vez (o PCP devolve o lote inteiro).
- **F3.** Tipo de negócio, faixa de markup e temperatura aparecem sobre a lista mas **não filtram OP** (conferido); a busca é só número, cliente e modelo (sem chassi nem placa).
- **F4.** Toda ação troca a lista por "Carregando..." e volta ao topo; cerca de 12 ações do quadro remontam o CRM inteiro.
- **F5.** Nova OP mostra um erro por vez, no fim da janela (mais de 20 conferências). Os botões ✕ e Cancelar descartam sem perguntar (o clique fora pergunta).
- **F6.** Erros do banco em inglês no Comercial (o tradutor `ErroDoBanco.ts` não é usado).

### G. O funil como acompanhamento [DAD, PRO, TEL]
- **G1.** Retorno atrasado só pinta o próprio cartão; não há fila de "atrasado", "sem próximo contato" ou "parado" (a aba Vendas do Telecom tem).
- **G2.** Perda e desistência sem motivo obrigatório; não há indicador comercial (conversão, tempo por etapa, entrega no prazo).
- **G3.** Cards e OPs do responsável que sai ou tira férias não se transferem de uma vez (OP em lote só Admin/gerente; card, um a um); os avisos vão só a quem está escrito na OP.

### H. Código e testes [ARQ]
- **H1.** Nenhum teste para: OP automática, número pelo PV, salvar card, travas do funil, desmembrar, reenvio ao PCP, fluxo misto, edição de lote, avisos de devolução.
- **H2.** Duas listas de campos da OP (Admin e Comercial) e duas formas de dizer "quem é do Comercial".
- **H3.** `CrmTab` mudou 102 vezes desde 01/10 e há outras sessões publicando ao mesmo tempo: **uma sessão por vez** nesses arquivos.

---

## 4. Decisões que o plano respeita (e a que revisa)

**Respeitadas:** contato obrigatório no card; OP só completa (item com código, veículo do catálogo, perguntas do carro); **D9 do PCP: não exigir prazo nem previsão do carro**; número da OP pelo PV; fluxos (misto, rádio direto ao Telecom, só serviço de terceiro); frete somado ao valor; conferência do "Liberar Fiscal" (09/12); pausa só até a Adaptação ou o frete; exclusão só Admin e gerente, com motivo; gravar só o que mudou; ação principal + menu ⋯ na lista (08/12); o aviso "Contato comercial HOJE" fica como está; sem WhatsApp (aviso só por Menções ou painel Avisos); alerta vermelho; "nunca ACN por padrão"; quem cadastra item é o Admin (03/12); devolução PCP ↔ Comercial com categoria, aviso e reenvio (PCP 4.3, **não mexer**).

**Revisões aprovadas pelo Matheus em 24/12 (seção 7):**
- **R1.** A regra de 01/10 "a OP nasce sozinha no Empenhado" passa a ser "o sistema **abre a Nova OP preenchida**".
- **R2.** Hoje o vendedor troca itens vendidos até o PCP liberar a BOM (Etapa 18, 13/10) e o resto da OP em qualquer etapa; passa a ser: **muda com aviso a quem está com a OP até o Almoxarifado fechar o kit; depois, só devolvendo a OP.**
- **R3 (regra nova).** Passa a existir a **data prometida ao cliente**, separada da previsão da fábrica.

---

## 5. O plano, em ondas

Esforço: **P** pequeno, **M** médio, **G** grande. Cada item diz o que prova que ficou pronto. **Regra nova do Comercial nasce como teste de regra** (Vitest, conta feita à mão, dado inventado). Onda que mexe em gravação roda os testes de tela **fora do horário**, com gravação bloqueada.

### Onda 0 — Consertar o que estraga dado e devolver os avisos (não muda o desenho)
- **0.1** Tirar do `CrmTab` as regras que as outras fatias vão mudar (montagem da OP a partir do card, travas do funil, desmembrar, reenvio) para arquivos com teste, **antes** de corrigir. Prova: teste com defeito plantado. [M]
- **0.2** Desmembrar: três escolhas (desmembrar, só mudar a quantidade, **voltar sem gravar**); as unidades novas copiam a mesma lista do "Copiar OP" (sem chassi e placa), passam pelos obrigatórios e ficam na situação da original; nada digitado se perde. Prova: teste + cena de tela (cancelar não grava; unidade nova com itens e fluxo). Vizinho: PCP, Almoxarifado. [P/M]
- **0.3** Empresa: nunca ACN por padrão (OP automática enquanto existir, edição que grava ACN no campo vazio, "Gerar OP" da licitação, Nova OP sem empresa pré-marcada); o valor da automática vai como número. Prova: teste com card Detech; salvar pela janela cria a OP. Vizinho: Fiscal, Estoque. [P]
- **0.4** A janela do card e o "+ Adicionar" passam pelas **mesmas portas** do arrastar. Prova: cada trava testada pelos dois caminhos. [P/M]
- **0.5** Devolução do Fiscal pelo mesmo caminho das outras: categoria, registro, **Menção ao vendedor e ao gerente** (a decisão de 01/10); reenvio ao Fiscal passa pela conferência e o avisa. Vizinho: Fiscal. [P/M]
- **0.6** O e-mail ao Fiscal sai em todo caminho de liberação, **ou** é aposentado se o Fiscal disser que não usa (seção 8). [P]
- **0.7** Gravações do Comercial conferem linha e etapa (`GravarSeNaEtapa`); itens vendidos só gravam se a lista não mudou desde a leitura. Prova: teste com banco de mentira nos dois sentidos. Vizinho: PCP. [M]

**Onda 0, como ficou (24/12/2026; regras novas com teste de regra, tela com teste de navegador e gravação bloqueada):**

- **0.1** As regras saíram do `CrmTab` para `PortasDoFunil.ts`, `OpDoCard.ts`, `DesmembrarOp.ts`, `DividirValor.ts`, `GravarDoComercial.ts`, `VoltaAoComercial.ts` e `EmailAoFiscal(Texto).ts`; 29 defeitos plantados, todos pegos (`plantar_defeitos_comercial.cjs`).
- **0.2** Três escolhas na janela ("Voltar sem gravar", "Só mudar a quantidade", "Desmembrar em N OPs"); as unidades copiam a lista do "Copiar OP" (itens, respostas, anexos de documento), com o valor dividido, sem chassi nem placa, na situação da original. **Só antes de o PCP liberar a lista** (decisão D13) e **só para quem vê valores** (o sistema precisa dividir o valor). Se não conseguir ler o valor gravado, nada é gravado.
- **0.3** Nenhum caminho põe ACN sozinho (OP automática, edição, "Gerar OP" da licitação, Nova OP e Nova OS sem empresa marcada); o valor da automática vai como número.
- **0.4** A janela do card e o "+ Adicionar" passam pelas mesmas portas do arrastar. Mudar a etapa pela janela salva o resto, fecha a janela e abre a porta.
- **0.5** O Fiscal devolve com uma de cinco categorias (decisão D12), com registro e Menção a quem abriu, ao responsável, ao vendedor e ao gerente; o reenvio passa pela conferência do "Liberar Fiscal". A OP que o sistema cria sozinho e nasce incompleta avisa as mesmas pessoas. **Banco:** `comercial_devolucao_do_fiscal.sql` (só a lista de categorias aceitas).
- **0.6** O e-mail ao Fiscal sai da própria janela de liberação (janela da OP, lista, lote e reenvio), um por liberação (decisão D8). **Não** sai no faturamento antecipado.
- **0.7** Card, itens vendidos, edição da OP, chassi em lote, edição de lote e checklist conferem a linha e a etapa antes de dizer que salvaram.
- **Fica em aberto:** desmembrar ainda não é uma operação só no banco (se a tela cair no meio, a original fica com a quantidade 1 e só a parte dela do valor; a correção é pela edição). Uma função no banco resolve, se um dia incomodar.

### Onda 1 — Fechar a venda (decisão D1)
- **1.1** Um caminho só para "ganhou" (arrastar, "Mover para", janela do card): pede **PV** (se faltar) e **empresa** sem nada marcado, e abre a **Nova OP preenchida** com cliente do cadastro (se o card tiver), valor, itens da formação, prazo e, quando houver, fluxo e destino; o vendedor completa (lote, fluxo misto, perguntas, frete, terceiro e rádio, que a Nova OP já resolve). **Fechando sem salvar, o card fica "Sem OP" em vermelho** e o menu oferece "Lançar OP". Card que já tem OP só se move; OS segue pelo "Lançar OS". A criação automática sai. Prova: venda de 3 carros vira 3 OPs sem redigitar; venda só de terceiro e rádio saem certas. Vizinho: PCP recebe completo; o Telecom já funciona assim. [M/G]
- **1.2** Nenhum caminho duplica: o "Nova OP / OS" da janela do card pergunta se já há OP; OP lançada pela licitação leva empresa e PV e se liga ao card; OP lançada à mão deixa linha no histórico do card. [P]
- **1.3** Formação → OP: somar item repetido, leitura que falha avisa e não vira "sem formação"; a quantidade por carro (D16, seção 7). [P]

**Onda 1, como ficou (24/12/2026; regras novas com teste de regra, tela com teste de navegador e gravação bloqueada):**

- **1.1** Arrastar, "Mover para…" e o campo Estágio passam pela mesma porta: pede o **PV** (obrigatório, D15) e a **empresa**, grava tudo numa vez e abre a **Nova OP preenchida**. A OP criada sozinha saiu. **Fechando sem salvar:** Menção ao vendedor e ao gerente, uma por card, e selo vermelho **Sem OP** (D14). O PV vazio, que virava "0000" no envio da proposta, passou a ser recusado.
- **1.2** O "Nova OP / OS" do card e o selo "Sem OP" perguntam se já há OP. A OP lançada pela licitação se liga ao card dela (quando há um só) e traz o PV. Toda OP lançada deixa uma linha no histórico do card.
- **1.3** A formação traz os itens sozinha, somando o repetido; leitura que falha avisa em vermelho. **A formação guarda o total da venda** (conferido nos dados: vendas de 2 a 20 carros), então a janela divide por carro **só quando dá número inteiro** (D16); o resto fica com o total e aviso vermelho.
- **Revisão independente (24/12), corrigida antes de publicar:** ao salvar, a janela acusava a própria divisão como "total do lote" (quem obedecesse mandaria metade do material); carregar a formação de novo repetia os itens; mudar a quantidade depois de editar um item não redividia; a OP do card de licitação não aparecia na licitação (e vice-versa); fechar durante o salvamento avisava "sem OP" de uma OP que ia nascer.
- **Limite conhecido:** sair pela barra do navegador ou recarregar a página com a Nova OP aberta não manda o aviso; fica o selo "Sem OP".
- **Fica em aberto:** os cards ganhos antes de 24/12 sem OP (12 em 24/12) passam a mostrar o selo "Sem OP"; o selo some ao lançar a OP ou a OS. Nada deles foi mexido.

### Onda 2 — Liberar ao Fiscal (decisão D3)
- **2.1** Na janela de liberação, **escolher o cliente do cadastro** (liga a OP e traz o CPF/CNPJ) e **"usar em todas as OPs desta venda"**. Só trazer do cadastro não basta, porque 25 das 28 paradas nem estão ligadas a um cliente. Nada vira obrigação nova. Prova: liberar um lote digitando o documento uma vez. Vizinho: Fiscal. [P/M]
- **2.2** Pendência à vista para o vendedor: "N vendas esperando sua liberação" na aba e no Início, com a idade em dias úteis; **um aviso por venda** (não por unidade) quando a OP fica pronta para liberar e quando a nota sai ("combine a entrega"). Prova: os números batem com a lista. Vizinho: Fiscal, Produção, Logística. [M]

**Onda 2, como ficou (24/12/2026; construída e testada com dado inventado; **publicada, com o gatilho dos avisos aplicado em 24/12**):**

- **2.1** No "Liberar Fiscal", o campo Cliente busca no cadastro: escolher liga a OP e traz o CPF/CNPJ. A caixa **"usar em todas as OPs desta venda"** leva o cliente e o documento às OPs da venda que ainda não têm nota, inclusive as da fábrica (D17); só liga com CPF/CNPJ válido e nunca leva campo vazio. Trocar para um cliente sem documento no cadastro esvazia o campo (o do cliente anterior não vai junto).
- **2.2** Faixa vermelha no Comercial (com "Ver", que mostra só as contadas) e linha "Liberar ao Fiscal" no Início, com a idade em dias úteis: o vendedor vê as dele, gerente e Admin veem todas (D19). Os avisos em Menções ("pronta para liberar", no primeiro pronto, D18; "nota emitida: combine a entrega") nascem de um **gatilho no banco** (`supabase/sql/comercial_avisos_de_venda.sql`), **aplicado em 24/12**: vale só para o que acontecer dali em diante (D20). OP de garantia não avisa.
- **Revisão independente (24/12), corrigida antes de publicar:** o CNPJ de um cliente podia ir para outro (e para o cadastro dele); "usar em todas" com documento vazio apagava o CNPJ das outras; o banco desfazia a ligação quando só o nome mudava; desmarcar a caixa não desfazia; o "Ver" mostrava vendas de outros vendedores.
- **Limites conhecidos:** a venda cujo responsável está inativo aparece na contagem só para gerente (o aviso vai a quem abriu); os relatórios e a lista não mudaram.

### Onda 3 — Mudar e desistir (decisão D2)
- **3.1** Mudança de venda (itens, carro, fluxo, destino, CIF/FOB, quantidade, prazo) em OP que já saiu do Comercial: a janela diz **com quem ela está**, grava "de → para" no histórico e avisa esse setor (a mesma conta de "quem está com a OP" da pausa); com a lista já liberada, avisa também o PCP para rever. **Depois do kit fechado**, os campos ficam travados e há "Pedir mudança" (Menção a quem está com a OP e ao PCP). O fluxo trocado por ali obedece à regra da troca de fluxo. Vizinho: PCP, Almoxarifado, Telecom, Adaptação, Logística. [M]
- **3.2** Desistência ou "Perdido" com OP viva: a janela mostra as OPs, exige motivo e vira **pedido ao gerente**; confirmado, o cancelamento desliga o que a exclusão desliga (reservas, demandas, fretes em cotação, viagem), mostra o que já foi gasto e **avisa cada setor** com a OP (inclusive Compras e Terceiros). "Faturado" do card passa a ignorar OP cancelada. [M/G]
- **3.3** Endereço e CPF/CNPJ corrigidos: o frete aberto acompanha (ou ganha faixa vermelha "endereço mudou") e quem pediu recebe "corrigido". Vizinho: Logística, Almoxarifado, Telecom. [M]
- **3.4** A pausa avisa o Compras quando há pedido aberto. [P]
- **3.5** **Medir depois de 30 dias** se as devoluções pedidas pelo Comercial (7 de 18) caem; só então decidir se vale um botão "puxar a OP de volta". [P]

**Onda 3, como ficou (construída em 24/12/2026 e testada com dado inventado; banco aplicado e tela publicada em 25/12/2026, com o OK do Matheus):**

- **3.1** Editar a OP, os itens vendidos (janela da OP) e o lote: quem não é gerente não grava o que está travado depois do kit (D21) e ganha a faixa vermelha com **"Pedir mudança"** (vai a quem está com a OP e ao PCP, fica no histórico). O gerente escreve o motivo (D22). Toda mudança de venda de OP que já saiu do Comercial grava "de → para" e avisa o setor que está com ela (e o PCP se a lista já saiu; Fiscal se a nota está pendente). O fluxo trocado por ali obedece à troca de fluxo (sem remessa nem parte embalada).
- **3.2** "Perdido" e "Desistência" (CRM e Vendas do Telecom) com OP viva mostram as OPs e exigem motivo; viram **pedido ao gerente**, que pausa a OP quando ela ainda pode ser pausada (D23). Faixa vermelha no Comercial para o gerente, que confirma (mostra o que sai sozinho e o que fica) ou não aceita. Quem cancela é o banco (`supabase/sql/comercial_cancelamento.sql`). O pedido é feito antes de o card sair do funil (se o banco recusar, nada muda); o card que volta retira o pedido; com o pedido pendente a OP não anda nos setores nem vai ao Fiscal. "Faturado" do card passou a ignorar OP cancelada.
- **3.3** O frete ainda em cotação acompanha o endereço corrigido; o frete já cotado mostra a faixa "endereço mudou" e a Logística é avisada. Quem pediu o endereço ou o CPF/CNPJ recebe "Corrigido".
- **3.4** A pausa, a retomada e o cancelamento avisam o Compras quando a OP tem pedido aberto.
- **3.5** Medir 30 dias depois da publicação.
- **Revisão independente (24/12), corrigida antes de publicar:** no lote, o endereço de uma unidade podia ir para o frete de outra; frete de entrada era tratado como de entrega; resposta atrasada podia pedir o cancelamento das OPs do card errado; o card saía do funil antes do pedido; o veículo trocado pela janela do lote não tinha trava; o gerente mudava o lote sem motivo quando só as outras unidades tinham kit; a OP com pedido pendente podia ser faturada; carga retirada no FOB não barrava o cancelamento.
- **A confirmar com o Matheus:** quando o gerente não aceita o cancelamento, o card continua em Perdido e o aviso pede para reativá-lo; a Vendas do Telecom só pede o cancelamento das OPs dos cards dela.

### Onda 4 — Prazo prometido (decisão D4)
- **4.1** **Data prometida** gravada ao fechar a venda (uma data, ou "N dias depois da chegada do carro"), mudada só com motivo e com histórico; a previsão da fábrica segue ao lado; **vermelho quando a previsão passa da prometida**. Opcional por enquanto (respeita a D9 do PCP; ver D6 na seção 7). Nada é preenchido no passado. Banco: coluna nova e ensaio de custo. Vizinho: PCP, Calendário, Dossiê. [M/G]
- **4.2** Lista e card mostram prometida × previsão e "carro chega/chegou"; "carros chegaram" marcando várias unidades de uma vez. [P/M]
- **4.3** O aviso de "entrega" ao Comercial passa a sair quando a prometida está em risco (hoje são 289 em 90 dias, a maior parte sem efeito). Vizinho: Calendário. [P]

**Onda 4, como ficou (25/12/2026; SQL ensaiado (22 de 22) e aplicado, tela publicada no mesmo dia; falta o uso real):**

- **4.1** A **data prometida** nasce com a OP, copiada do que a Nova OP já pede (D25): a data ou "N dias depois da chegada do carro" (vira data quando o carro chega). Vale para Nova OP, cópia, lote e desmembrar; OP de garantia fica de fora; **nenhuma OP que já existia foi preenchida**. Depois só muda pela janela **Data prometida** (janela da OP), com motivo e histórico, por quem vendeu, pelos gerentes ou pelo Admin (D26); a previsão da fábrica segue ao lado. Na retomada de uma OP pausada o sistema **pergunta** se os dias parados somam à prometida (D27). A Nova OP avisa que a data digitada é a prometida.
- **4.2** A lista "OPs em aberto" mostra prometida (vermelha em risco) e carro previsto ou chegado; o card ganha **Prazo em risco**; o lote diz quantas unidades estão em risco; **"Chegaram outros carros do lote…"** grava as chegadas de uma vez com um aviso por pessoa.
- **4.3** No Calendário e nos avisos (D28), a entrega com data prometida vale pela prometida; previsão da fábrica depois dela avisa antes ("Entrega em risco", um aviso por venda e pessoa, só enquanto a fábrica ainda produz); promessa em dias sem a chegada registrada segue avisando pela previsão (a chegada quase nunca é registrada); sem data prometida, como antes.
- **Revisão independente (25/12), corrigida antes de publicar:** a adaptação sem chegada registrada perdia o aviso de entrega; a OP trocada para envio nunca mais avisava (agora a promessa em dias vira a data da previsão); desmembrar e copiar não levavam a promessa; o aviso de risco sairia um por unidade e com a fábrica pronta; uma data já passada não vira promessa; a unidade 01 de um lote desmembrado ficava fora de "Chegaram outros carros".
- **A confirmar com o Matheus:** OP já existente não ganha data sozinha (informa-se à mão, com motivo); garantia sem data prometida; o aviso "Entrega em risco" volta a cada dia útil até a data prometida ou até "Já cuidei"; negar ou retirar um pedido de cancelamento retoma a OP sem perguntar pela data prometida (ela fica como está).

### Onda 5 — "OPs em aberto" vira fila
- **5.1** Chips "pede ação" com contagem (Devolvidas, Liberar ao Fiscal, Confirmar entrega, Sem OP, Passou da prometida, Pausadas, PCP ou Almoxarifado esperando o Comercial), ordem por urgência, "Minhas" e filtros no endereço. Prova: cada número bate com a lista. [M]
- **5.2** Linha do lote com a pior situação, o menor prazo e as devolvidas; **"Reenviar as N devolvidas"** com uma confirmação e um aviso só ao PCP. Vizinho: PCP. [M]
- **5.3** Busca por chassi e placa; tirar os três filtros que não valem ali; lista de responsáveis tirada das OPs. [P]
- **5.4** Motivo da espera do PCP e do Almoxarifado na coluna "Onde está", e Menção quando for "aguardando o Comercial". [P]
- **5.5** Releitura silenciosa em toda ação (a lista só mostra "Carregando" na primeira vez). [P]

**Onda 5, como ficou (publicada em 25/12/2026; só tela e Menções, nada no banco):**
- **A fila** (chips com contagem, D29 a D32): Tudo, Devolvidas, Passou da prometida, Almoxarifado esperando, Liberar ao Fiscal, Confirmar entrega, Pausadas e Sem OP; ao lado, "Minhas vendas" ou "De todos". Cada número é o número de linhas. A ordem de partida é "urgência" (a mesma dos chips; no empate, a parada há mais tempo). Filtros no endereço (`#/crm/opls?fila=liberar&de=todas`). OP pausada só conta em Pausadas (e na prometida, se venceu).
- **Lote:** a linha diz quantas unidades pedem cada coisa e o menor prazo; **"Reenviar as N devolvidas"** com uma confirmação e um aviso só ao PCP (as devolvidas pelo Fiscal seguem pela janela "Liberar Fiscal").
- **Busca** por chassi e placa; na aba das OPs só o filtro de responsável (tirado das OPs) fica: tipo, markup e temperatura somem.
- **Motivo da espera do Almoxarifado** aparece na linha; quando ele marca "Aguardando Comercial ou cliente", o vendedor recebe uma Menção (Almoxarifado e Telecom).
- **A lista não pisca mais**: "Carregando" só na primeira leitura.

### Onda 6 — Janelas
- **6.1** "Editar a OP" mostra no alto **por que voltou e o que falta**, com "Salvar e reenviar"; a janela aberta pela Menção ganha as ações do Comercial. [M]
- **6.2** Nova OP: linha "Falta: …" com tudo de uma vez (o molde da embalagem, `FaltasDaEmbalagem`); ✕ e Cancelar perguntam quando há algo digitado. [M]
- **6.3** Erros em português e histórico de etapa numa linha só, com o autor certo. [P]
- **6.4** "Pedir cadastro do item" (Menção ao Admin, com o nome e a OP); quem cadastra não muda. [P]

**Onda 6, como ficou (publicada em 25/12/2026; tela e Menções, e a mudança do banco do item 6.3 aplicada no mesmo dia):**
- **6.1** "Editar a OP" de uma OP devolvida mostra no alto quem devolveu, o motivo e **o que falta** (calculado sobre o que está no formulário) e ganha **"Salvar e reenviar"**. Faltando algo, salva e **não reenvia**, diz o que falta e reabre a janela. Em lote com "o lote inteiro", reenvia as devolvidas que estiverem completas, com um aviso só ao PCP (a que a edição do lote não alcançou, a pausada e a com cancelamento pedido ficam de fora; se os motivos forem diferentes, pergunta antes mostrando um por um). O "Salvar e fechar" do clique fora só grava, nunca reenvia. A janela da OP (a do aviso das Menções) mostra o motivo a todos e, para quem tem a aba Comercial, "Editar e reenviar" e "Reenviar". As regras do reenvio saíram do `CrmTab` para `ReenvioRegras.ts` e `ReenvioDaDevolvida.ts`.
- **6.2** A Nova OP/OS diz **tudo o que falta de uma vez** na linha "Falta:" (vermelha depois de tentar criar); o ✕ e o Cancelar perguntam quando há algo digitado. O que só o banco sabe (item sem código, perguntas do carro, CEP, número repetido) continua sendo conferido ao criar. A linha não leva ao campo ao clicar.
- **6.3** Erros do banco em português no Comercial e na aba Vendas do Telecom. A mudança de etapa vira **uma linha só, com quem moveu**: SQL em `supabase/sql/comercial_historico_de_etapa.sql` (`_reverter` e `_teste`, 6 de 6 num ensaio desfeito). Aplicado em 25/12 (custo igual antes e depois). As linhas em dobro de antes (147 em 90 dias) não são mudadas.
- **6.4** Na linha do item sem código, quem não é Admin tem **"Pedir cadastro do item"**: uma Menção a cada Admin, sem repetir enquanto o Admin não a leu. Quem cadastra não muda.

### Onda 7 — Funil e gestão (depois da conversa com o pessoal)
- **7.1** Filtro no quadro: retorno atrasado, sem próximo contato, parado (a regra da aba Vendas do Telecom). [P/M]
- **7.2** Motivo de perda e desistência obrigatório, com lista, e relatório. [P]
- **7.3** "Passar cards e OPs abertas para outra pessoa" (férias, saída), por Admin e gerente comercial. [M]
- **7.4** Indicadores: conversão, dias por etapa, dias esperando liberação, % entregue na data prometida (depois da Onda 4). [M/G]
- **7.5** Os 31 cards antigos em etapa do funil errado: arrumar só com o OK do Matheus, com a lista na mão. [P]

**7.1 e 7.3, como ficaram (publicadas em 25/12/2026; só tela, nada no banco; antecipadas à conversa com o pessoal por pedido do Matheus):**
- **7.1** No quadro, três botões "Acompanhar": **Retorno atrasado**, **Sem próximo contato** e **Parados há 30+ dias**, cada um com a contagem; clicar no ligado desliga. Os botões valem só no quadro: os números do funil e o Relatório continuam inteiros. Anotar no card (andamento pelas duas janelas, resposta pela caixa de Menções e a nota do pedido de compra) passou a contar como mexida, só em card aberto. No dia da construção o quadro tinha 89 cards em aberto: 30 atrasados, 58 sem próximo contato e 73 parados.
- **7.3** Botão **"Passar cards e OPs"** (Admin e Gerente Comercial): escolhe de quem e para quem, com o que vai marcado de partida. O responsável muda (e o vendedor da OP, quando é a pessoa); só muda o que continua aberto e no nome de quem a janela mostrava. O histórico do card e da OP (dizendo se mudou o responsável, o vendedor ou os dois) e a auditoria guardam a passagem, e quem recebeu ganha um aviso. Continuam com a pessoa antiga o compromisso "Contato —" que a proposta criou na agenda e os avisos que já estavam abertos (liberar ao Fiscal, nota emitida, sem OP). A conta de mexida do card não muda. Card preso em etapa de outro funil vai junto, marcado "(não aparece no quadro)".

**7.2, como ficou (publicada em 25/12/2026; só tela, nada no banco):** ao perder ou desistir (CRM e Vendas do Telecom) a pessoa escolhe o motivo na lista; o card guarda "Motivo — detalhe" no mesmo campo de antes. O Relatório do CRM ganhou o quadro **"Por que perdemos"** (90 dias, 12 meses ou tudo; perdidas, desistências e valor por motivo) e a aba Perdas do Telecom soma pelos mesmos motivos. O que foi escrito antes da lista entra como "Escrito sem a lista" (não é adivinhado); os cards antigos que terminam em "Pode excluir" entram como lançados por engano. O período conta pelo dia em que o card foi mexido pela última vez (salvar um card antigo o traz para os últimos 90 dias). O lançado por engano fica fora também dos números de Perdidas e Desistência do funil. O detalhe só se digita depois de escolher o motivo, e quem muda o motivo de um card já perdido escolhe na lista. O filtro do quadro (7.1) e o período das perdas ficam no endereço.

**7.4, como ficou (publicada em 25/12/2026; só tela, nada no banco):** três quadros no alto do Relatório do CRM, com um período só (90 dias, 12 meses ou tudo, no endereço) que vale também para "Por que perdemos". **Propostas que viraram venda:** vendas sobre vendas mais perdas, com a proposta aberta à parte. **Tempo em cada etapa:** a mediana de quem já saiu da etapa no período (o histórico começa em 15/07/2026). **Espera pela liberação ao Fiscal:** mediana e "9 em cada 10", em dias corridos, e quantas esperam agora. Vale também a saída de "Enviado" e de "Aguardando empenho"; a espera junta o nome antigo da etapa (em 30/10 houve uma limpeza de 108 OPs de uma vez, que pesa nos períodos longos) e só conta como liberação a ida ao Fiscal; passagem de menos de 1 hora fica fora do tempo por etapa. **Ficou para depois:** a entrega na data prometida (nenhuma OP tinha a data no dia da construção). **A confirmar:** 5 das 12 vendas que saíram direto de "Enviado" ficaram menos de 1 hora ali (lançadas e movidas na hora); elas contam na conversão.

**7.5, feito (25 e 27/12/2026):** os 31 foram listados (planilha entregue ao Matheus, fora do repositório). Com o OK dele, **3 repetidos de cards já faturados foram para Desistência** como "Lançado por engano ou repetido" (ids `35f40a97`, `e23b1e49`, `64881675`; para desfazer: voltar à etapa "Identificada" do funil de licitação e esvaziar `motivo_desistencia`). Em **27/12**, ao refazer o cruzamento, viu-se que **a primeira lista errava ao dizer "sem OP"**: quase todos tinham OP, escrita em formatos que a busca não pegava. Com o OK dele, **27 cards foram acertados**: 20 a Faturado e 2 a Empenhado, com 25 OPs ligadas e o PV preenchido; 5 a Desistência como repetido ou engano; e 2 valores lidos errado corrigidos, na OP e no card. O antes está no `audit_log` (`metadata->>'lote' = 'cards-etapa-errada-2026-12-27'`). **O último card** (`0c2ad585`) tinha OP, numerada sem pedido de venda: foi ligado a ela e levado a Faturado (27/12, com o OK dele). Na mesma rodada, a OP **D0000.0926** se mostrou **repetida da 0759.2609** (mesmas NF-e e NFS-e, a venda contava duas vezes no faturamento): foi marcada como excluída (fica guardada, pelo banco, porque a tela não exclui OP faturada), o card dela foi a Desistência como repetido e o da venda, a Faturado. O antes está no `audit_log`, lote `duplicada-d0000-e-pcsc-2026-12-27`. Achado à parte: 5 cards com valor abaixo de R$ 100, três deles entre os 31 (milhar lido como decimal); 3 foram corrigidos em 27/12 (o último no lote `valor-lido-errado-a1774-2026-12-27` do `audit_log`). Dos outros dois, um é o repetido que já está em Desistência e o outro o Comercial confere.

**Cards repetidos de uma venda (27/12/2026, com o OK do Matheus):** as 6 OPs dos PVs 1733 a 1738 passaram ao card da venda completa (`7e447a1c`, PV 1733) e o de uma unidade (`82441564`) foi a Desistência como repetido; o card sem OP do PV 1570 (`d6e5ea1d`) e o mais antigo do PV 749 (`aafae4ab`) também; a OP D0749.2610 foi ligada ao card de licitação (`0a18b81a`). O antes está no `audit_log`, lote `cards-repetidos-2026-12-27`. Seguem 18 cards em Empenhado sem OP ligada, procurada também pelo número escrito no título; o botão **Sem OP** da fila mostra os que não têm OS.

**O card vai sozinho a Faturado (27/12/2026, pedido fora das ondas; decisão do Matheus: "mover os 37 e automatizar"):** a passagem era só à mão e 37 cards em Empenhado, com todas as OPs entregues, entravam no total "aguardando faturamento". O banco passou a mover quando a última OP do card chega a "Faturado" (cancelada não segura; o card de licitação espera também as OPs dela; só sai de Empenhado e nunca volta; o histórico fica em nome de quem confirmou a entrega). SQL em `supabase/sql/comercial_card_vai_a_faturado.sql` (`_reverter` e `_teste`, 13 de 13; ensaio de custo sem mudança; aplicado em 27/12). Os 37 foram movidos (lote `empenhado-entregue-2026-12-27` no `audit_log`). **A saber:** se a venda ainda tem OPs por abrir, o card vai a Faturado quando as abertas forem entregues (dá para voltar à mão); no indicador "tempo em cada etapa", os 37 movidos num dia só puxam para cima o tempo de Empenhado nesse período.

### Onda 8 — Código (corre junto)
- **8.1** Separar o `CrmTab` em partes (lista de OPs, janela do card, quadro), **só depois das ondas 0 e 1**, uma parte por vez, sem mudar comportamento. [G]
- **Não** fazer: reescrever o CRM, trocar o vocabulário de etapas, criar funil ou tabela novos.

**8.1, primeira parte, publicada em 26/12/2026 (`3959477c`): a lista de OPs** saiu para `CrmListaDeOps.tsx` (`montarPainelDasOps`, chamada a cada desenho como o bloco que era; o estado e as leituras continuam no `CrmTab`, por isso nada se perde ao trocar de aba). O código gerado do bloco e do resto do `CrmTab` é idêntico ao de antes. **Falta o quadro.**

**8.1, segunda parte, publicada em 26/12/2026 (`a8119a70`): a janela do card** saiu para `CrmJanelaDoCard.tsx` (`montarJanelaDoCard`, mesmo jeito: a tela e as gravações que só ela usa). Os trechos movidos, a tela e o resto do `CrmTab` geram o mesmo código de antes.

**8.1, terceira parte, publicada em 26/12/2026 (`638eea32`): o quadro** saiu para `CrmQuadro.tsx` (`montarQuadroDoCrm`, mesmo jeito: as colunas, o cartão, o arrastar e as gravações que só ele usa). As 20 declarações movidas e o resto do `CrmTab` geram o mesmo código de antes. **A separação do `CrmTab` (8.1) está completa.**

---

## 6. Ordem sugerida

1. **Onda 0.** São defeitos e avisos já decididos, e o recesso (até 04/01) é o momento de menor uso.
2. **Ondas 1 e 2** — fechar a venda e liberar: são as duas dores medidas.
3. **Onda 5** (a fila), barata e sentida no dia seguinte.
4. **Ondas 3 e 4** (mudar/desistir e prazo prometido).
5. **Ondas 6, 7 e 8.**

**Caminho crítico:** 0.1 → 0.2, 0.3, 0.4 → 1.1. A 2.1 é independente e rápida.
**Aviso honesto:** o plano inteiro não cabe em poucas semanas. O mínimo que vale fazer: Onda 0, 1.1, 2.1 e 2.2.

---

## 7. Decisões do Matheus

**Tomadas em 24/12/2026** (perguntas em janela, as quatro na recomendação):

| # | Decisão | O que muda no plano |
|---|---|---|
| D1 | Ao ganhar a venda, o sistema **abre a Nova OP preenchida** (revisa a regra de 01/10 de a OP nascer sozinha); fechando sem salvar, o card fica "Sem OP" | Onda 1 |
| D2 | Mudança e desistência: **avisar e travar no kit** — até o Almoxarifado fechar o kit o vendedor muda e quem está com a OP é avisado; depois, só devolvendo; desistência vira pedido que o gerente confirma, com motivo, e os setores são avisados | Onda 3 |
| D3 | Liberar ao Fiscal: **trazer o CPF/CNPJ do cadastro** e "usar em todas as OPs desta venda", sem obrigação nova | 2.1 |
| D4 | **Guardar a data prometida** ao fechar, mudada só com motivo, com a previsão da fábrica ao lado | Onda 4 |

**Tomadas depois, também em 24/12/2026, para construir a Onda 0:**

| # | Decisão | O que muda no plano |
|---|---|---|
| D5 | Devolução ou OP incompleta: avisar **o vendedor e o gerente** (quem abriu, o responsável, o vendedor e o gerente de cada um) | 0.5 |
| D8 | O e-mail automático ao Fiscal **sai em todo caminho** de liberação | 0.6 |
| D12 | Devolução do Fiscal com **cinco categorias**: dados do cliente; valor ou frete; empresa da nota; itens da venda; outro (com motivo escrito) | 0.5 |
| D13 | Desmembrar **só antes de o PCP liberar** a lista (enquanto a OP está no PCP ou devolvida) | 0.2 |
| D14 | Fechar a Nova OP sem salvar: **Menção ao vendedor e ao gerente** (uma por card) e selo vermelho "Sem OP" | 1.1 |
| D15 | **PV obrigatório** para o card ir a Empenhado | 1.1 |
| D16 | Itens da formação numa venda de vários carros: **dividir só quando dá número inteiro**; o resto fica com o total e aviso vermelho | 1.3 |
| D17 | "Usar em todas" vale para **todas as OPs da venda sem nota**, inclusive as que ainda estão na fábrica | 2.1 |
| D18 | O aviso "pronta para liberar" sai **no primeiro pronto** e não se repete enquanto a venda está pendente | 2.2 |
| D19 | **O vendedor vê as vendas dele**; gerente e Admin veem todas | 2.2 |
| D20 | Na publicação, **só o que for novo** é avisado (as já paradas aparecem na contagem, sem lote de avisos) | 2.2 |
| D21 | Depois do kit, **trava só o que refaz**: itens, veículo e modelo, fluxo, quantidade, tipo de projeto e CIF/FOB. Chassi, placa, datas, cliente, CPF/CNPJ, endereço e observações seguem livres | 3.1 |
| D22 | **Gerente e Admin mudam mesmo assim**, com motivo escrito; quem está com a OP e o PCP são avisados e o histórico guarda o antes e o depois | 3.1 |
| D23 | Na desistência, **o card vai a Perdido e a OP fica pausada** com o selo "OP a cancelar"; o gerente confirma ou devolve | 3.2 |
| D24 | Cancelar só é barrado **por nota emitida ou carga que já saiu**; compra recebida e material baixado só são avisados | 3.2 |
| D25 | A data prometida é **copiada do que a Nova OP já pede** (data, ou dias depois da chegada do carro), sem campo novo; depois só muda com motivo (25/12) | 4.1 |
| D26 | Muda a data prometida **o responsável ou vendedor da OP, os gerentes e o Admin**, sempre com motivo (25/12) | 4.1 |
| D27 | Na retomada de uma OP pausada, **o sistema pergunta** se os dias parados somam à data prometida (25/12) | 4.1 |
| D28 | O aviso de entrega ao Comercial sai **só quando a prometida está em risco**; OP sem data prometida continua como hoje (25/12) | 4.3 |
| D29 | Na fila, **confirmar entrega** só pede ação do Comercial quando a nota tem **mais de 7 dias** (25/12) | 5.1 |
| D30 | **"Passou da prometida" é só a data prometida**; a previsão da fábrica vencida não conta (25/12) | 5.1 |
| D31 | A lista **abre nas vendas da própria pessoa** (responsável ou vendedor); gerentes e Admin, e quem não tem nenhuma, abrem em todas (25/12) | 5.1 |
| D32 | Venda ganha sem OP entra como **chip "Sem OP"**, que lista os cards com "Lançar OP" (25/12) | 5.1 |
| D33 | "Salvar e reenviar" com dado faltando: **salva e não reenvia**, lista o que falta (25/12) | 6.1 |
| D34 | "Editar e reenviar" e "Reenviar" na janela da OP devolvida: **quem tem a aba Comercial** (25/12) | 6.1 |
| D35 | Lote com "o lote inteiro": **reenvia todas as devolvidas** que ficarem completas (25/12) | 6.1 |
| D36 | O pedido de cadastro de item vai aos **Admins** (25/12) | 6.4 |
| D37 | Card **parado = 30 dias ou mais sem mexer**, sem retorno marcado de hoje em diante (25/12) | 7.1 |
| D38 | Na passagem vão os **cards em aberto e as OPs ainda não entregues**; o ganho, perdido ou concluído fica com quem fez (25/12) | 7.3 |
| D39 | A passagem é **definitiva**: marca-se card a card e, para devolver, passa-se de novo; sem mudança no banco (25/12) | 7.3 |
| D40 | Quem passa: **Admin e Gerente Comercial** (25/12) | 7.3 |
| D41 | Motivo de perda e desistência numa **lista completa**: preço, prazo, fechou com outro, cliente desistiu ou sem verba, sem retorno, não atendemos, lançado por engano ou repetido, outro (25/12; resolve a D10) | 7.2 |
| D42 | O detalhe escrito é **opcional e só obrigatório em "Outro"** (25/12) | 7.2 |
| D43 | No relatório, o **lançado por engano ou repetido fica à parte**, fora do total e do valor (25/12) | 7.2 |
| D44 | A lista é **fixa no sistema**, muda a pedido; sem mudança no banco (25/12) | 7.2 |
| D45 | Entram **os três indicadores com dados** (propostas que viraram venda, dias por etapa, espera pela liberação); a entrega na data prometida fica para quando houver datas (25/12) | 7.4 |
| D46 | A conversão conta **só os cards que passaram por "Proposta enviada"** (25/12) | 7.4 |
| D47 | Os indicadores ficam no **Relatório do CRM** (25/12) | 7.4 |
| D48 | **Todos do Comercial** veem os números por vendedor, pelo filtro de responsável (25/12) | 7.4 |
| D7 | Depois de a nota sair, o Comercial **vê mas não muda** o valor total nem o número da nota; gerentes e Admin corrigem (26/12; publicada) | edição da OP |

**Ressalva:** os detalhes abaixo não foram perguntados e são propostas minhas a confirmar: "kit fechado" é o mesmo ponto da troca de fluxo (Almoxarifado fecha o kit; na venda de envio, a embalagem); o que o cancelamento desliga; a data prometida poder ser data ou "dias após o carro chegar"; o selo "Sem OP".

**Em aberto:**

| # | Decisão | Recomendação |
|---|---|---|
| D6 | A data prometida é obrigatória? | Não por ora (mantém a D9 do PCP); sem ela, selo "sem data prometida" |
| D9 | O funil deve cobrar retorno (aviso, fila)? | Ouvir o pessoal antes; o filtro da 7.1 sem cobrança não precisa de decisão |
| D11 | Corrigir o que já está gravado (OPs com empresa errada, cards escondidos) | Cards feitos em 27/12; a empresa das OPs espera o Fiscal conferir o CNPJ nas notas |

---

## 8. Perguntas para a conversa com o pessoal (cada uma em 1 minuto)

**Comercial e gerente comercial**
1. Você lança a OP antes ou depois de mover o card? Já usou a que o sistema cria sozinho? Já viu "Não foi possível criar a OP"?
2. No dia do empenho, o que você já sabe: quantos carros, qual carro, prazo, quem paga o frete, CNPJ? Em que momento tem o número do PV?
3. Venda de vários carros: a quantidade na formação é por carro ou o total? Usa o "aumentar a quantidade e desmembrar"?
4. Que data você promete ao cliente (data ou "tantos dias depois do carro") e onde a anota hoje? Tem planilha ou caderno de prazos?
5. O que segura uma OP pronta sem liberar ao Fiscal (pagamento, documento, lote incompleto)?
6. Quando o cliente muda o pedido ou desiste com a OP na fábrica, o que você faz e quem avisa a fábrica?
7. Quando pede ao PCP para devolver a OP, o que precisava mudar?
8. Onde você anota o retorno ao cliente, se não é no card? O que precisa ver para acompanhar? Nas férias, quem cuida dos seus cards e OPs?

**Fiscal**
9. O e-mail de "OP liberada" chega? Vocês dependem dele ou olham a tela? Quando devolve, avisa o vendedor por fora? Já recebeu OP com a empresa ou o cliente errados?

**Logística, Almoxarifado e Telecom**
10. Já cotaram ou despacharam para endereço que o Comercial tinha corrigido? Já descobriram troca de item só na hora de embalar ou instalar?

**Licitações**
11. A OP sai pelo "Gerar OP" do pedido, pelo "Lançar OP" da licitação ou pelo card? Onde registram hoje o empenho e o pedido de entrega?

---

## 9. O que NÃO mexer

A lista única de obrigatórios (`OpObrigatorios.ts`) e a conferência de código dos itens (barram o certo: desde 04/12, nenhuma OP devolvida por falta de dado); o contato obrigatório; a devolução do PCP e do Telecom com categoria, Menção, chip "Aguardando o Comercial" e reenvio que só vale se a OP ainda está devolvida; a pausa com justificativa, travada no banco (é o molde dos avisos novos); a exclusão com bloqueios, motivo e quadro "Excluídas"; a conferência do Liberar Fiscal e o frete que soma sozinho até a nota; o "gravar só o que mudou" do card; o Copiar OP (tudo ou nada); na Nova OP, a recusa de número repetido, a conferência do PV e o aviso de lote criado pela metade; as faixas vermelhas de "não consegui ler"; a ação principal + menu ⋯ da lista.

---

## 10. Cuidados de execução

- **Uma sessão por vez** em `CrmTab.tsx`, `NovaOpOsModal.tsx`, `OplEdicao.tsx` e `AcnTabShared.tsx`; antes de cada fatia, `git fetch` e juntar (em 24/12 outra sessão publicou um conserto no Comercial).
- **Testes de tela** com dados inventados e gravação bloqueada, `SEM_BANCO=1` em horário de uso; bateria completa só fora do horário.
- **Banco:** coluna ou função nova passa pelo ensaio de custo, `/saude-banco`, `npm run tipos-banco` e `npm run conferir`.
- **Dado real:** nada retroativo (prazos, empresas, cards) sem pedido explícito, relatando quantas linhas.
- **Telas:** nascem no design system, sem `style` solto; alerta vermelho; medir o layout com `ferramentas/auditoria_layout/crm_medir.cjs`.
- **Manual do Comercial:** criado em 26/12/2026 (`MANUAIS/comercial`, 15 fotos de dados inventados); mudança de tela do Comercial atualiza o manual no mesmo commit.

---

## 11. Anexo — quem olhou o quê, e o que conferi

| Especialista | Ângulo |
|---|---|
| Dono do processo | funil, OP, prazo, indicadores, férias |
| O que vem antes | card → formação → OP, licitação, caminhos de criação |
| O que volta depois | devoluções, mudanças, pausa, cancelamento, liberação |
| Tela e uso | lista, janelas, filtros, mensagens, proteção do trabalho |
| Dados e banco | os números da seção 2, só leitura |
| Arquitetura de código | gravações, leituras, testes, tamanho |
| Jornadas | 14 situações do começo ao fim |

Os relatórios completos ficam na pasta de notas da sessão (fora do repositório).

**Conferido por mim no código:** desmembrar (`CrmTab.tsx:1207-1340`); travas pelo arrastar × janela do card (`:799-866` × `:1876-1981`); OP automática sem empresa, com cliente pelo título e valor da tela (`:2065-2136`) e o "ACN" de partida no banco; o card sem campo de fluxo; aviso da devolução do Fiscal ausente e removido com o WhatsApp, e a decisão de 01/10 (`PLANO_UX_FLUXO_TRABALHO.md`, "R1 + R8 + R3"); e-mail ao Fiscal só pela janela da OP; janela de liberação sem trazer o documento; edição de itens sem aviso nem etapa; perda e desistência sem olhar as OPs; "Gerar OP" da licitação sem empresa; filtros que não filtram a lista de OPs; o botão "Nova OP / OS" sem conferir OP existente. **Não conferido por mim:** a lista de gravações sem conferência (B4), o frete com cópia do endereço (C3) e os itens de tela F4 a F6 vêm dos relatórios.
