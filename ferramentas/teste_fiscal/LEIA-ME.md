# Testes do módulo fiscal (preparação, 26/11/2026)

Contas a receber (24/12/2026): `npx vitest run src/__tests__/regras/contas_a_receber.test.ts`; `node ferramentas/teste_fiscal/plantar_defeitos_contas_a_receber.cjs` (34 defeitos, todos pegos); navegador: `SEM_BANCO=1 node ferramentas/teste_fiscal/teste_contas_a_receber_tela.cjs` (45 conferências, contas inventadas e gravações bloqueadas).

Dois testes, os dois **sem gravar nada no banco** e **só com XML inventado** (nenhuma nota real entra no repositório).

## 1. As regras puras (sem navegador, sem banco)

```powershell
node ferramentas/teste_fiscal/teste_fiscal.mjs     # 133 conferências em 27/11/2026
```

Prova `src/FiscalArquivo.ts` (numeração, situação, ligação nota ↔ OP nos dois sentidos, o que vai ao banco), `src/FiscalProntidao.ts` a ligação da OP ao cliente (`src/FiscalLigacaoDaOp.ts`: agrupar por nome, sugestão, quem entra na lista) o mapa de tipos de nota (`src/FiscalTiposDeNota.ts`: o que a OP pede e a conferência com a nota informada) e o motor das regras fiscais versionadas (`src/FiscalMotor.ts`: escolher a regra sem chutar, conflitos, o que falta para aprovar, formulário, o que mudou entre versões; só regras inventadas) (a OP está pronta para virar nota? cliente, itens e empresa, cada um estragado de um jeito; a ligação do cliente (o id gravado na OP manda, depois o CPF/CNPJ e o nome) e a do item, quando não se acham ou se acham em dois),  `src/FiscalRegras.ts` (cadastros: CNPJ/CPF, indicador da inscrição, CEST, origem, série nova ≠ série atual…) e `src/FiscalXml.ts` (o leitor de XML e as travas da especificação do Fiscal, cada uma nos dois sentidos: a nota certa passa limpa e a nota com o defeito plantado é pega). Roda direto no Node 24 (`FiscalProntidao.ts` importa só `FiscalRegras.ts`, com a extensão `.ts`; os demais não importam nada do projeto).

`node ferramentas/teste_fiscal/plantar_defeitos_prontidao.cjs` (rodar da raiz do projeto) estraga, um de cada vez, a regra da prontidão (`src/FiscalProntidao.ts`) e a da ligação OP ↔ cliente (`src/FiscalLigacaoDaOp.ts`), o mapa de tipos de nota, o motor das regras e o levantamento do histórico (`src/FiscalLevantamento.ts`) e confere que o teste acima pega cada defeito (56 de 56 em 27/11/2026); devolve os arquivos ao que eram no fim.

## 2. As telas no navegador (gravações bloqueadas)

1. Servidor de desenvolvimento desta pasta de pé (`preview_start` com o `acn-dev` ou `npm run dev`) e a conta ZZTESTE (ver `../teste_enderecos/LEIA-ME.md`).
2. `puppeteer-core` não é dependência do projeto: `NODE_PATH` aponta para uma pasta `node_modules` que o tenha.

```powershell
$env:NODE_PATH = "<pasta>\node_modules"
$env:BASE = "http://localhost:<porta>/ACN/"
node ferramentas/teste_fiscal/teste_fiscal_tela.cjs     # 151 conferências em 27/11/2026 (inclui as visões Cadastros fiscais › OPs sem cliente, › Tipos de nota e › Regras, com OPs, clientes, itens, versões e regras simulados, e o Levantamento do histórico dentro do Conferidor)
```

Cobre: o arquivo de notas emitidas (dados SIMULADOS: lista, filtros, situação, ligação com a OP, janela da nota com o XML, numeração com buraco e inutilização, OPs sem XML), o botão "Guardar no arquivo" (o que SERIA enviado, sucesso e falha), as empresas emitentes (ACN e DETECH, o aviso do certificado digital, gravação que falha não vira "salvo"), as transportadoras (cadastro, nome obrigatório, CNPJ), o relatório de clientes e de itens que faltam (totais, limite de 200 linhas na tela, "Preencher", ação em lote que grava **só a coluna escolhida**), a seção fiscal dentro do cliente, o Conferidor de XML (3 arquivos, filtro, busca, limpar, nada gravado), **a prontidão da OP no Faturamento (selo, cartão do alto, resumo do lote, janela do detalhe, leitura recusada sem selo) e o quadro "Nota fiscal" do Dossiê da OP (prontidão, nota guardada e "Sem XML guardado"), com OPs e cadastros SIMULADOS** e a largura em celular de 390 px. As abas e os endereços (`#/fiscal`, `#/fiscal/cadastros`, `#/fiscal/conferidor`) são do cenário C46 do `../teste_enderecos` (`node teste_enderecos.cjs "^C46 fiscal"`).

**Leitura do banco de produção:** o teste lê clientes e itens inteiros (como a tela). Rode fora do horário de pico.

## 3. A função de gravação no banco

`supabase/sql/fiscal_arquivo_de_notas_teste.sql` (10 conferências, tudo desfeito no fim, relatório na mensagem de erro "TESTE FISCAL"): grava notas inventadas pela conta ZZTESTE e confere a gravação tudo ou nada, o que já estava guardado não ser regravado, a nota sem protocolo receber o protocolo depois, a recusa de quem não vê valores, a de chave com menos de 44 dígitos e a da chave pública.

## 4. Entrada de notas contra a empresa (E1, 03/12/2026)

Fatia E1 do `MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md` (local, fora do git): a aba **Notas de entrada** do Fiscal guarda, em lote, os XMLs que os fornecedores emitiram contra a ACN e a DETECH.

```powershell
node ferramentas/teste_fiscal/teste_entrada.mjs                 # 80 conferências das regras puras (XML inventado), com a cópia remontada do XML (08/12/2026)
node ferramentas/teste_fiscal/plantar_defeitos_entrada.cjs      # 53 defeitos plantados, todos pegos; devolve os arquivos ao que eram
node ferramentas/teste_fiscal/teste_entrada_tela.cjs            # navegador, 198 conferências (inclui a mesma aba dentro de Compras e do Financeiro e a visão Fornecedores, E2; a cena S12 são os fretes CT-e a S13 os PDFs e as S14 e S15 as notas de serviço e a S16 o tipo da nota): banco simulado e toda gravação bloqueada
node ferramentas/teste_fiscal/teste_cte.mjs                     # 37 conferências do leitor e das regras do frete (CT-e inventado, 08/12/2026)
node ferramentas/teste_fiscal/plantar_defeitos_cte.cjs          # 43 defeitos plantados, todos pegos (rode com o servidor de desenvolvimento parado)
node ferramentas/teste_fiscal/teste_pdf.mjs                     # 29 conferências das regras do PDF (chaves inventadas, 08/12/2026)
node ferramentas/teste_fiscal/plantar_defeitos_pdf.cjs          # 31 defeitos plantados, todos pegos (servidor de desenvolvimento parado)
node ferramentas/teste_fiscal/teste_nfse.mjs                    # 27 conferências da nota de serviço (folha, XML e regras; dados inventados, 08/12/2026)
node ferramentas/teste_fiscal/plantar_defeitos_nfse.cjs         # 49 defeitos plantados, todos pegos (servidor de desenvolvimento parado)
node ferramentas/teste_fiscal/teste_tipo.mjs                    # 25 conferências do tipo da nota (sugestão, CFOP de entrada e a planilha antiga; dados inventados, 08/12/2026)
node ferramentas/teste_fiscal/plantar_defeitos_tipo.cjs         # 38 defeitos plantados, todos pegos (servidor de desenvolvimento parado)
node ferramentas/teste_fiscal/teste_entrada_fornecedor.mjs      # E2: 43 conferências das regras de ligar nota ao fornecedor (nomes, sugestões, agrupar, cadastro novo, ligar em lote os de CNPJ igual)
node ferramentas/teste_fiscal/plantar_defeitos_entrada_fornecedor.cjs   # E2: 51 defeitos plantados, todos pegos (rode com o servidor de desenvolvimento parado: ele pode travar o arquivo na hora de restaurar)
node ferramentas/teste_fiscal/teste_custo.mjs                   # E5: 54 conferências do histórico de custo (preço líquido, IPI e ST por unidade nossa, variação por empresa, comparação com o cadastro, NCM/CEST/origem; dados inventados)
node ferramentas/teste_fiscal/plantar_defeitos_custo.cjs        # E5: 54 defeitos plantados, todos pegos (servidor de desenvolvimento parado)
node ferramentas/teste_fiscal/teste_custo_tela.cjs              # E5: navegador, 35 conferências (a seção na ficha do item e na janela dos Cadastros fiscais, vermelho acima de 30%, leitura recusada, quem não pode não recebe a seção, três larguras; nenhuma gravação)
node ferramentas/teste_fiscal/teste_custo_aplicar.mjs          # E6: 45 conferências das regras de aplicar a última nota ao cadastro (o que dá para aplicar, a trava de 30% com motivo, quem pode o quê, o pedido e o "antes", erros do banco, aviso das OPs com nota)
node ferramentas/teste_fiscal/plantar_defeitos_custo_aplicar.cjs   # E6: 76 defeitos plantados, todos pegos (servidor de desenvolvimento parado)
node ferramentas/teste_fiscal/teste_custo_aplicar_tela.cjs      # E6: navegador (a janela Aplicar ao cadastro na ficha do item e nos Cadastros fiscais, Admin e Fiscal sem ser Admin, motivo acima de 30%, recusas do banco, ficha com alteração por salvar, três larguras; a única gravação simulada é a função de aplicar)
```

O teste de navegador usa o mesmo preparo da seção 2 (servidor de desenvolvimento desta pasta, `BASE`, `NODE_PATH` com `puppeteer-core`). As tabelas novas estão vazias no banco, então a leitura delas é simulada; a tela só lê o banco ao montar, por isso o teste recarrega a página a cada mudança de modo simulado.

O teste do banco é `supabase/sql/fiscal_entradas_teste.sql` (24 conferências, tudo desfeito no fim): tudo ou nada, nota repetida não regrava, recusa de quem não vê valores e de quem não tem aba, chave inválida e a chave pública.

O da E2 é `supabase/sql/fiscal_entradas_e2_teste.sql` (tudo desfeito no fim): ligar por CNPJ, gravar o CNPJ só em cadastro sem CNPJ, recusar cadastro inativo, com outro CNPJ ou CNPJ de outro cadastro, criar cadastro novo, desligar e a ligação automática de nota nova de CNPJ já ligado.

O da E5 é `supabase/sql/fiscal_custo_das_entradas_teste.sql` (13 conferências, tudo desfeito no fim, relatório na mensagem de erro "TESTE CUSTO"): só entra o produto ligado, nota cancelada e remessa de cliente ficam de fora, por empresa só a mais nova, quem não vê valores ou não tem a aba recebe o motivo e nenhuma linha, a chave pública não executa.

## 5. As duas empresas (perfil único, 04/12/2026)

Regra "Uma operação, dois CNPJ" do `CLAUDE.md`: o perfil de cada empresa é a linha dela em `fiscal_emitentes` (chave `codigo`) e o código só conhece as empresas pelo `src/Empresas.ts`.

```powershell
node ferramentas/teste_fiscal/teste_empresas.mjs               # 14 conferências das regras puras (grafias, as duas juntas, letra da OP, CNPJ, filtro, separar por empresa)
node ferramentas/teste_fiscal/plantar_defeitos_empresas.cjs    # 18 defeitos plantados, todos pegos
```

O teste do banco é `supabase/sql/empresas_perfil_unico_teste.sql` (11 conferências, **só lê**): as mesmas contas nas funções `empresas_do_texto`, `empresa_codigo` e `empresa_do_cnpj`, e a conferência de que todo texto de empresa gravado hoje é entendido.

### Os documentos que dizem a empresa (04/12/2026: quem compra, quem paga e a conta bancária)

```powershell
node ferramentas/teste_fiscal/teste_empresas.mjs                       # 22 conferências (as 14 de antes + a empresa sugerida, a obrigatória, o perfil e as linhas do impresso)
node ferramentas/teste_fiscal/plantar_defeitos_empresas.cjs            # 35 defeitos plantados, todos pegos
node ferramentas/teste_fiscal/teste_contas_bancarias.mjs               # 17 conferências das regras da conta bancária (empresa obrigatória, nome e conta repetidos, a conta do arquivo)
node ferramentas/teste_fiscal/plantar_defeitos_contas_bancarias.cjs    # 29 defeitos plantados, todos pegos
```

No navegador (servidor de desenvolvimento desta pasta de pé, fora do horário de uso; dados inventados, gravação bloqueada ou simulada):

```powershell
$env:BASE='http://localhost:5173/ACN/'; $env:NODE_PATH='<node_modules com puppeteer-core>'; node ferramentas/teste_fiscal/teste_dois_cnpj_tela.cjs          # as cinco cenas, 46 conferências
node ferramentas/teste_fiscal/teste_dois_cnpj_tela.cjs compras        # uma cena só: pagamentos, compras, conciliacao, despesa ou viagem
```

As cenas: **pagamentos** (programar e pagar pedem quem paga; devolver não; selo e filtro por empresa), **compras** (a janela Confirmar compra não fecha sem a empresa; a ordem de compra impressa sai com os dados do perfil de quem comprou e nunca com os da outra), **conciliacao** (sem conta cadastrada não se importa; a conta diz a empresa do extrato; a leitura que falha é dita), **despesa** (a empresa vem do centro que diz uma só) e **viagem** (a verba não é liberada sem a empresa). O teste do banco é `supabase/sql/dois_cnpj_documentos_teste.sql` (26 conferências, tudo desfeito no fim).

O `ferramentas/teste_enderecos/teste_pagamentos_terceiros.cjs` (de 02/12/2026) lê os cartões REAIS do banco e por isso depende do que existe no dia (em 04/12/2026 só havia um cartão em Solicitado, já com nota: 3 das 9 conferências dele falham por falta de cartão, não por defeito); o que é de "quem paga" está coberto pela cena **pagamentos**, com cartões inventados.

## 6. Conferência das notas de entrada com a planilha do SAT (04/12/2026)

A visão "Conferir com o SAT" da aba Notas de entrada cruza o Excel que o SAT gera (notas emitidas contra a empresa) com os XMLs guardados. Só lê: nada da planilha é gravado.

```powershell
node ferramentas/teste_fiscal/teste_entrada_sat.mjs               # 20 conferências das regras puras (ler a planilha, datas, valores, de quem é a relação, o que falta, filtros)
node ferramentas/teste_fiscal/plantar_defeitos_entrada_sat.cjs    # 65 defeitos plantados, todos pegos
```

No navegador é a cena S10 do `teste_entrada_tela.cjs` (planilhas inventadas, geradas na hora com os títulos de coluna do arquivo do SAT) e uma conferência a mais na S7 (quem não vê valores).

## 4. De-para do produto das notas de entrada (E4, 09/12/2026)

```powershell
node ferramentas/teste_fiscal/teste_produto.mjs                # 43 conferências das regras (src/FiscalProduto.ts), só produtos e itens inventados
node ferramentas/teste_fiscal/plantar_defeitos_produto.cjs     # estraga a regra de 40 jeitos, um de cada vez, e confere que o teste acima pega todos
$env:NODE_PATH = "<pasta>
ode_modules"; $env:BASE = "http://localhost:<porta>/ACN/"
node ferramentas/teste_fiscal/teste_produto_tela.cjs           # 48 conferências no navegador, em seis larguras; FOTOS=<pasta> guarda as fotos
```

O teste de navegador simula a leitura (`fiscal_produtos_das_notas`, o cadastro de itens e as ligações) e só confere o que SERIA gravado em `fiscal_produto_ligar`. O teste do banco é `supabase/sql/fiscal_produtos_fornecedor_teste.sql` (24 conferências, tudo desfeito).

## 5. Conferência da nota de entrada com o pedido de compra e o recebimento (E7, 09/12/2026)

```powershell
node ferramentas/teste_fiscal/teste_conferencia.mjs               # 45 conferências das regras (src/ComprasConferencia.ts), só pedidos e notas inventados
node ferramentas/teste_fiscal/plantar_defeitos_conferencia.cjs    # estraga a regra de 47 jeitos, um de cada vez, e confere que o teste acima pega todos (servidor de desenvolvimento parado)
$env:NODE_PATH = "<pasta com puppeteer-core>
ode_modules"; $env:BASE = "http://localhost:<porta>/ACN/"
node ferramentas/teste_fiscal/teste_conferencia_tela.cjs          # 56 conferências no navegador: a visão "Pedidos" da aba Notas de entrada (filtros, ligar, desligar, tolerância, leitura que falha, seis larguras, sem "Ver valores")
node ferramentas/teste_fiscal/teste_conferencia_recebimento.cjs   # 18 conferências no navegador: o quadro de notas dentro da janela de receber da Logística e o quadro no Resumo do pedido do Compras
```

O teste da tela de Pedidos usa um servidor de mentira para a conferência (`compras_conferencia`, `compras_notas_candidatas` e `compras_tolerancia_ler`, que só leem e estão na lista de leituras de `lib_enderecos.cjs`) e só confere o que SERIA gravado em `compras_nota_ligar`, `compras_notas_ligar_sozinhas` e `compras_tolerancia_gravar`. O teste do recebimento lê o banco de verdade, só leitura, com a conta ZZTESTE (abre a janela de receber de um pedido real e o Resumo de um pedido real) e **nunca confirma um recebimento**: o que acontece depois de confirmar (ligar a nota escolhida, procurar sozinho) é conferido pelo teste do banco e pelo teste da tela de Pedidos, não de ponta a ponta no navegador. O teste do banco é `supabase/sql/compras_conferencia_de_notas_teste.sql` (93 conferências, tudo desfeito).

## 6. Contas a pagar (P1, P2 e P3a, 10/12/2026; P3b e P4, 11/12/2026)

Os títulos a pagar que nascem das notas de entrada (aba Contas a pagar do Financeiro). Regras sem navegador, defeitos plantados e a tela no navegador (o mesmo preparo da seção 2):

```powershell
node ferramentas/teste_fiscal/teste_contas_a_pagar.mjs                 # 70 conferências (38 da P1, 23 da P2, 9 da P4)
node ferramentas/teste_fiscal/plantar_defeitos_contas_a_pagar.cjs      # 116 defeitos plantados (58 da P1, 41 da P2, 17 da P4), todos pegos
$env:BASE='http://localhost:5173/ACN/'; $env:NODE_PATH='<node_modules com puppeteer-core>'; node ferramentas/teste_fiscal/teste_contas_a_pagar_tela.cjs   # 181 conferências (cenas S1 a S37)
node ferramentas/teste_fiscal/teste_previsao_pagamento.mjs             # 35 conferências da previsão pelos pedidos (P3a)
node ferramentas/teste_fiscal/plantar_defeitos_previsao_pagamento.cjs  # 37 defeitos plantados na previsão, todos pegos
node ferramentas/teste_fiscal/teste_contas_a_pagar_avulso.mjs          # 42 conferências da conta sem nota e da conta fixa (P3b)
node ferramentas/teste_fiscal/plantar_defeitos_contas_a_pagar_avulso.cjs # 47 defeitos plantados na P3b, todos pegos
$env:BASE='http://localhost:5173/ACN/'; $env:NODE_PATH='<node_modules com puppeteer-core>'; node ferramentas/teste_fiscal/teste_p4_verba_e_compras.cjs   # 19 conferências (P4: a verba na viagem e a lista de compras que virou consulta)
```

**P4 (o que se pagava por fora: pedido de terceiro aceito, conhecimento de frete pago por nós e verba de viagem liberada):** as cenas S33 a S37 simulam três títulos INVENTADOS (um de cada origem) e conferem o filtro Origem pelo endereço (`?origem=`), o quadro de cada origem na janela do título (o pedido de terceiro e a pergunta de cancelar que diz que DEVOLVE o pedido; o trajeto do frete e o "Dividir em parcelas" do CT-e sem duplicata; a verba que não se cancela à mão) e o endereço que abre um título (`?titulo=TP-…`). O `teste_p4_verba_e_compras.cjs` simula a lista antiga de pagamento de compras e uma viagem com a verba liberada (o título dela vem da leitura simulada `viagem_titulos_da_verba`). O quadro de pagamentos de terceiros tem os seus testes em `ferramentas/teste_enderecos/` (`teste_pagamentos_terceiros_regras.mjs`, `plantar_defeitos_pagamentos_terceiros.cjs` e `teste_pagamentos_terceiros.cjs`). O teste do banco é `supabase/sql/financeiro_titulos_p4_teste.sql` (tudo desfeito; antes de aplicar a P4, rode junto com o `financeiro_titulos_p4.sql` numa transação só, como diz o cabeçalho dele).

O teste de navegador usa títulos INVENTADOS (a leitura `financeiro_titulos_ler` é simulada) e bloqueia toda gravação: confere só o que SERIA gravado pela função `financeiro_titulo_gravar` e pelo "Conferir com as notas". O teste do banco é `supabase/sql/financeiro_titulos_p1_teste.sql` (49 conferências, tudo desfeito; gasta números TP- com os títulos inventados: rode-o com a tabela vazia ou aceite o salto na numeração).

**P3a (a previsão pelos pedidos sem nota):** as cenas S22 a S27 simulam a leitura `financeiro_previsoes_ler` (quatro pedidos INVENTADOS: um recebido com "28/56 dd", um comprado sem empresa e sem condição, um à vista com a data passada e um dispensado), a dispensa (`financeiro_previsao_dispensar`, com a recusa PV004 de "outra pessoa já dispensou") e a janela "Ligar a nota" (`compras_conferencia` só do pedido, `compras_notas_candidatas` e `compras_nota_ligar`); conferem os números, as parcelas, os filtros no endereço, o que SERIA gravado, a leitura que falha (nunca "nenhum pedido") e três larguras. O teste do banco é `supabase/sql/financeiro_previsoes_p3a_teste.sql` (20 conferências, tudo desfeito; liga "Ver valores" da conta de teste só dentro do bloco desfeito).

**P3b (a conta sem nota, a conta fixa e o rateio por centro de custo):** as cenas S28 a S32 simulam dois títulos INVENTADOS (uma conta lançada à mão, dividida 60/40 entre dois centros, com o referente a uma OP e o boleto, e uma conta fixa que muda de valor, "a confirmar"), a leitura `financeiro_contas_fixas_ler` e o que o formulário lê (centros, categorias e fornecedores inventados); conferem a lista e a janela do título (sem nota, natureza nem pedido de compra), que o "valor a confirmar" não deixa programar, confirmar o valor sem motivo, lançar em três parcelas com o rateio (a prévia das parcelas, a recusa sem empresa e com percentuais que não somam 100), editar com motivo (e a recusa CP004 de tela velha), criar e desativar a conta fixa e três larguras, sempre pelo que SERIA gravado em `financeiro_titulo_avulso_gravar` e `financeiro_conta_fixa_gravar`. O teste do banco é `supabase/sql/financeiro_titulos_p3b_teste.sql` (52 conferências, tudo desfeito: lançar, parcelas, rateio, recusas, editar, a baixa que vira a despesa do centro e o estorno que a tira, o mês fechado, a conta fixa e as permissões).

**P2 (programar, aprovar, travar e pagar):** as cenas S13 a S21 simulam o poder de quem lê (o `eu` da leitura: um gerente da alçada e, depois, o Admin), as contas bancárias (`contas_bancarias`, GET), a alçada (`financeiro_alcada_ler`) e o envio do comprovante ao armazenamento (respondido pelo teste; o teste conta os envios para provar que o comprovante não sobe duas vezes quando o banco recusa a baixa). Gravações conferidas: `financeiro_titulos_aprovar` (lote e janela), `financeiro_titulo_gravar` (programar, liberar, pagar, estornar) e `financeiro_alcada_gravar`. O teste do banco é `supabase/sql/financeiro_titulos_p2_teste.sql` (53 conferências, tudo desfeito, notas e contas inventadas).

## 5. Notas recebidas direto do emissor (F1, 23/12/2026)

Só RECEBE (ciência e XML) e põe na aba Notas de entrada; não emite nada. Plano local `MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md` (fora do git). **Só dados inventados e nenhuma chamada ao emissor de verdade.**

```powershell
npx vitest run src/__tests__/regras/emissor_recebidas.test.ts      # 68: o miolo da função de servidor, com um emissor de mentira e um banco na memória
node ferramentas/teste_fiscal/plantar_defeitos_emissor_recebidas.cjs  # 81 defeitos plantados no miolo, todos pegos (devolve o arquivo ao que era)
npx vitest run src/__tests__/regras/emissor_tela.test.ts           # 38: as regras da tela (onde cada nota da espera cai, estado da empresa, frases, validade do certificado)
node ferramentas/teste_fiscal/plantar_defeitos_emissor_tela.cjs    # 41 defeitos plantados nas regras da tela, todos pegos
node ferramentas/teste_fiscal/teste_emissor_tela.cjs               # 53 no navegador (validade do certificado, notas paradas, canceladas depois de guardadas) (SEM_BANCO=1; leituras simuladas, gravações bloqueadas; precisa do servidor de desenvolvimento DESTA pasta)
```

O teste do banco é `supabase/sql/emissor_recebidas_teste.sql` (67 conferências, tudo desfeito no fim, relatório na mensagem de erro "TESTE EMISSOR"). A função de servidor (`supabase/functions/emissor-recebidas`) **não é executada aqui** (é Deno): só o miolo puro (`nucleo.ts`) é testado; a ligação (`index.ts`) foi conferida só por sintaxe e precisa de um teste de ponta a ponta quando a conta do emissor existir. O teste de navegador usa `preflightLocal` da `lib_enderecos.cjs` para simular a função ainda não publicada.

## 5b. Emissão de nota em TESTE pelo emissor (F3, 23/12/2026)

O canal que envia uma nota de TESTE (só o ambiente de teste do emissor), acompanha e mostra o resultado; ainda não monta a nota a partir de uma OP. Só dados inventados e nenhuma chamada ao emissor de verdade.

```powershell
npx vitest run src/__tests__/regras/emissor_emitir.test.ts          # 49: o miolo da função de servidor, com um emissor de mentira e um banco na memória
node ferramentas/teste_fiscal/plantar_defeitos_emissor_emitir.cjs    # 62 defeitos plantados no miolo, todos pegos (SO="parte do nome|outra" roda só alguns)
npx vitest run src/__tests__/regras/emissao_de_teste.test.ts        # 16: as regras da tela (selos, leitura do corpo colado, números, frases da rodada)
node ferramentas/teste_fiscal/plantar_defeitos_emissao_de_teste.cjs  # 25 defeitos plantados nas regras da tela
node ferramentas/teste_fiscal/teste_emissao_de_teste.cjs            # 37 no navegador (SEM_BANCO=1; leituras simuladas, gravações bloqueadas)
```

O teste do banco é `supabase/sql/emissor_emissao_f3_teste.sql` (54 conferências, tudo desfeito no fim, relatório na mensagem de erro "TESTE EMISSOR F3") e, para o que a revisão independente acrescentou (situação que não anda para trás, encerrar à mão, índice), `emissor_emissao_f3_revisao_teste.sql` (10 conferências). A rotina `emissor_emissao_f3_rotina.sql` só se aplica no dia de ligar.

A F2 (validade do certificado no Calendário) tem o teste do banco `supabase/sql/emissor_certificado_f2_teste.sql` (39 conferências, tudo desfeito; depois da migração) e o `_reverter` (conferido em transação desfeita). O aviso do painel Avisos é coberto em `ferramentas/teste_enderecos/teste_contratos_avisos_regras.mjs`.
