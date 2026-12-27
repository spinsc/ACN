# ARMADILHAS E SOLUÇÕES — o diário de cicatrizes do ACN Sinal Verde

Cada entrada é um erro que já custou tempo e a regra que o impede de voltar. **Leia antes de mexer em banco, tipos ou hooks.** Entrada nova só para bug **não trivial** que apareceu e foi corrigido (a skill `encerrar-sessao` pede isso ao fim da sessão). Formato fixo: `### [dia/mês/ano] Título curto`, depois **Sintoma**, **Causa Raiz** e **Regra de Prevenção**. A mais nova fica em cima. Só fato conferido: o que não foi testado diz que não foi.

### [27/12/2026] Prazo gravado só com o dia numa coluna que tem hora

- **Sintoma:** ao fazer a demanda vencer pelo dia do calendário, a demanda de fabricação que nasce da liberação do PCP apareceria com a data da véspera e "Vencida" no próprio dia do prazo.
- **Causa Raiz:** `demandas_avulsas.prazo` é data com hora. As telas gravam ao meio-dia, mas a liberação do kiting (`gerarDemandasFabricacao`) mandava só `AAAA-MM-DD`, que o banco guarda à meia-noite de Londres, 21h do dia anterior em Brasília. Quem achou foi a revisão independente, não os testes.
- **Regra de Prevenção:** prazo de demanda se grava por `prazoAoMeioDia` (`PrazoDaDemanda.ts`), nunca só o dia. Antes de mudar como uma data é lida, procure TODOS os lugares que a gravam.

### [27/12/2026] "Sem OP" que tinha OP: o número se escreve de muitos jeitos

**Sintoma:** uma lista entregue ao usuário dizia que quase 30 cards não tinham OP; quase todos tinham. Depois apareceram vendas contadas em dois cards (e uma em duas OPs).

**Causa Raiz:** o número da OP é texto livre (`A1453.2607`, `OPL A1452.2607`, `PV A 1482`, `1403.2026`) e muitos cards não têm o PV no campo, só escrito no título. A busca por formato fixo não achava, e ninguém cruzava nota e valor repetidos.

**Regra de Prevenção:** casar pelo primeiro grupo de dígitos do número da OP **e** pelo número escrito no título do card; antes de dizer "sem OP" ou de gravar, procurar a mesma nota e o mesmo valor em outra OP ou outro card. A lista entregue diz como foi cruzada.

### [26/12/2026] O campo estava na janela e o salvar não o levava

**Sintoma:** em "Editar a OP", o número da NFS-e e a "Empresa da nota de serviço" digitados nunca eram gravados, sem erro nenhum.

**Causa Raiz:** a gravação monta o registro campo a campo (`oplPayload`, no `CrmTab`), numa lista separada da que desenha a janela (`CAMPOS_OPL_COMERCIAL`): o campo entrou numa e não na outra.

**Regra de Prevenção:** todo campo da janela entra no registro gravado; o teste `campos_da_edicao_comercial.test.ts` lê os dois arquivos e falha se faltar. Janela nova com gravação campo a campo ganha o mesmo tipo de teste.

### [24/12/2026] Escolha que some ao salvar: a tela guardava o registro da lista, não o código

**Sintoma:** formação de preços de plataforma desativada abria como "Sem Plataforma" e o Salvar apagava a ligação, sem aviso. O mesmo com a lista que falhou ou ainda não tinha chegado, e o rascunho do navegador trazia o vazio de volta depois do conserto.

**Causa Raiz:** o estado era o objeto achado em uma lista filtrada (só as ativas); não achou, virou nulo, e nulo se grava.

**Regra de Prevenção:** campo que escolhe um registro guarda o **código** gravado; o registro da lista só serve para mostrar. "Não achei na lista" nunca vira "vazio" ao salvar. Mudou o formato do que se guarda no navegador, marque a versão: o rascunho antigo continua chegando.

### [24/12/2026] "Ver mais" que só aumenta o limite para nas 1.000 linhas

**Sintoma:** (achado de revisão, antes de publicar) o histórico da estrutura diria "nenhuma mudança" sem ter lido o resto.

**Causa Raiz:** o banco devolve no máximo 1.000 linhas por consulta: com `limit(1200)` vêm 1.000, e a tela conclui que acabou.

**Regra de Prevenção:** lista longa lê por página (`range`) e soma, ou usa `lerPaginado`; o teste simula mais de 1.000 linhas.

### [24/12/2026] O cadastro escolhido "ligava" na tela e o banco desligava; o CNPJ de um cliente ia para outro

**Sintoma:** (achados de revisão, antes de publicar) a OP escolhia o cliente do cadastro e salvava com a ligação vazia; trocar de cliente levava junto o CPF/CNPJ do anterior, inclusive para o cadastro do novo; "usar em todas" com campo vazio apagava o das outras OPs.

**Causa Raiz:** o gatilho `oples_cliente_id_acompanha_o_nome` zera `cliente_id` quando o nome muda e o id vem igual ao de antes; o `onSelect` fazia `documento novo || documento antigo`; a cópia para as outras OPs mandava todos os campos.

**Regra de Prevenção:** gravação que muda nome **e** quer manter o `cliente_id` regrava a ligação à parte; ao trocar de registro, o que depende dele vem do novo ou fica vazio; **cópia para outras linhas nunca leva campo vazio** e o teste confere o que foi ao banco, não o que a tela mostra.

### [24/12/2026] Conta feita numa lista guardada à parte: a própria tela acusa o resultado dela

**Sintoma:** a Nova OP dividia os itens da venda pelos carros e, ao salvar, perguntava se aqueles números eram "o total do lote"; quem obedecesse dividia de novo.

**Causa Raiz:** o "já dividido" morava num estado à parte, casado pelo nome do item; o salvar, o lote por grupos e a mudança de quantidade não o consultavam, e trocar o nome da linha o perdia.

**Regra de Prevenção:** o que se calcula sobre uma linha de lista viaja DENTRO da linha (um campo, tirado antes de gravar), e a regra que o lê mora na função que todos já chamam. Teste a tela até o **salvar**, não só até o preenchimento.

### [24/12/2026] Teste de aviso na tela sai vazio: a conta ZZTESTE não recebe aviso e a sessão relê o usuário do banco

**Sintoma:** no teste da devolução do Fiscal, a Menção saía para menos gente do que devia, ou para ninguém.

**Causa Raiz:** (1) usuários inventados com nome "ZZTESTE …" são excluídos de todo aviso, de propósito; (2) o sistema relê o nome de quem entrou em `auth_usuarios`, e o simulador respondia a essa releitura com o primeiro usuário inventado, que virava o autor (e ninguém avisa a si mesmo).

**Regra de Prevenção:** em teste de aviso, os destinatários inventados não começam por ZZTESTE, e o simulador responde vazio à leitura de `auth_usuarios` filtrada por `id`, `auth_id` ou `email`.

### [24/12/2026] Texto formatado do formulário indo para coluna de número

**Sintoma:** a OP que nasce sozinha ao ganhar a venda não era criada quando o card era salvo pela janela (5 de 65 cards desde 25/11 tinham OP automática; a contagem tem outras causas também).

**Causa Raiz:** o valor vinha da janela como texto ("1.234,56") e ia direto para `valor_total`, que é numérico.

**Regra de Prevenção:** o que vai ao banco passa por `lerValorDigitado` ou `numeroOuNulo`, e a montagem de registro a partir de outro é função pura com teste para os dois formatos (a OP criada sozinha, onde isto apareceu, saiu do sistema na Onda 1 do Comercial).

### [24/12/2026] Constante usada ao carregar o arquivo, dentro de um ciclo de importação, só quebra no computador local

**Sintoma:** abrir o Comercial direto pelo endereço no servidor de desenvolvimento mostrava "Cannot access 'TIPOS_SERVICO_TERCEIRO' before initialization"; no site publicado abria normal. Dois testes de tela do PCP falhavam sempre nesse ponto.

**Causa Raiz:** `OplEdicao.tsx` importava a lista de `NovaOpOsModal.tsx` e a usava já ao carregar (numa lista de campos fora de qualquer função), e as telas se importam em círculo. No desenvolvimento os arquivos carregam um a um e a lista ainda não existia; o build junta tudo numa ordem que esconde o problema.

**Regra de Prevenção:** lista ou constante que outra tela usa mora num arquivo sem importações (`TiposDeServicoDaVenda.ts`), nunca dentro do arquivo de uma janela. Teste que falha só no desenvolvimento se investiga, não se dá por "conhecido".

### [24/12/2026] Roteiro de fotos de manual guardado fora do projeto se perde

**Sintoma:** para refazer as fotos do manual do SAC depois do visual novo, o roteiro não estava no projeto: o `CLAUDE.md` apontava uma pasta temporária que já não existia. Foi preciso remontá-lo pelo histórico das conversas. Na mesma rodada, fotos de outros manuais saíram com faixa vermelha de erro porque telas novas liam dados que o roteiro não simulava.

**Causa Raiz:** o script morava no rascunho da sessão, que a limpeza apaga. E roteiro de foto simula leitura por leitura: tela que ganha uma leitura nova mostra erro na foto sem o roteiro falhar.

**Regra de Prevenção:** roteiro e dados de foto moram em `MANUAIS/<setor>/` e vão no commit. Depois de gerar, **olhar as fotos** (folha com todas reduzidas), não só o código de saída: conferir faixa de erro, janela sobrando por cima e dado real.

### [24/12/2026] Estilo novo de uma tela não pega porque uma regra geral pesa mais

**Sintoma:** ao compactar os cartões de número, as grades definidas por tela não mudavam nada no navegador.

**Causa Raiz:** uma regra geral do tipo `html body … :not(#acn)` tem peso de identificador e vence a regra da tela, escrita só com classes.

**Regra de Prevenção:** se o estilo não aparece, medir no navegador qual regra está valendo antes de mexer de novo; ajustar na própria regra de base em vez de empilhar outra por tela.

### [23/12/2026] Ouvinte de evento que consulta uma fila preenchida por quem dispara o evento: anote ANTES de disparar

**Sintoma (achado por um defeito plantado, não por um uso real):** na tela de estruturas, o aviso à Engenharia ("o PCP mudou a estrutura") só saía quando havia mais de uma mudança ou quando a pessoa saía da tela; uma mudança isolada nunca agendava o aviso de 45 segundos. Os testes de regra passavam e a primeira versão do teste de tela também (ele sempre fazia duas mudanças).

**Causa Raiz:** `registrarNaEstrutura` disparava o evento `EVENTO_ESTRUTURA_MUDOU` e DEPOIS anotava a mudança na fila do aviso. O ouvinte do evento só agenda o aviso se a fila já tem algo (`quantasNaFila()`), então na primeira mudança ele olhava uma fila ainda vazia. A segunda mudança "consertava" o defeito, o que o escondeu.

**Regra de Prevenção:** quando um ouvinte decide pelo conteúdo de um estado que o próprio emissor do evento preenche, o emissor preenche **antes** de disparar. Teste de tela desse tipo precisa de uma cena com UMA mudança só, e o defeito plantado "anotada depois do evento" fica no `plantar_defeitos_estrutura_aviso.cjs`. Vale para qualquer evento do navegador (`dispatchEvent`) com ouvinte que lê estado.

### [23/12/2026] Teste de tela com data fixa no futuro envelhece e vira falha sem ninguém ter mexido na tela

**Sintoma:** `teste_pcp_liberar.cjs` falhava em 1 conferência ("a coluna do veículo diz a previsão e a chegada") semanas depois de escrito, sem nenhuma mudança na regra: esperava "Carro chega em 20/12" e, a partir de 21/12, o texto certo passou a ser "Carro previsto para 20/12 e não chegou". Foi tomado por falha do 4.5 durante um dia.

**Causa Raiz:** a OP inventada do teste tinha a previsão de chegada do carro como data fixa de 2026; o texto da tela depende de a data já ter passado ou não (`textoDoCarro`, `PcpFila.ts`).

**Regra de Prevenção:** dado inventado de teste que a tela compara com "hoje" (previsão, prazo, vencimento) é sempre **relativo ao dia do teste** (hoje + N dias, calculado no próprio teste). Data fixa só quando o teste quer justamente uma data passada e a regra é a de "já passou".

### [23/12/2026] Função do banco com variável de mesmo nome do apelido de uma tabela

**Sintoma (achado na revisão do SQL antes de aplicar; não chegou ao banco):** a função que grava a conta fixa tem uma consulta com a tabela apelidada de `k` (cartão), e a variável nova que escrevi para o cartão também se chamava `k`. No plpgsql o nome da variável ganha do apelido dentro da expressão: a consulta passaria a ler a variável em vez da coluna, ou o banco recusaria com "ambiguous", e só o teste do banco pegaria.

**Causa Raiz:** variável de função e apelido de tabela dividem o mesmo espaço de nomes; a função existente já usava `k` como apelido e eu não a reli inteira antes de acrescentar a variável.

**Regra de Prevenção:** variável de função plpgsql leva sempre o prefixo `v_` (`v_k`, `v_mes`), nunca uma letra solta, e antes de acrescentar variável a uma função que já existe leia os apelidos que ela usa. Função refeita a partir do texto de outra migração: confira o corpo vivo (`pg_get_functiondef`) e rode o `_teste.sql` antes de aplicar (aqui os 45 testes passaram depois do renome).

### [23/12/2026] Crase dentro de aspas duplas do Bash executa o que está entre elas

**Sintoma:** um `node -e "..."` com texto para o `CLAUDE.md` que citava nomes de função entre crases (Markdown) saiu com os nomes faltando; o Bash tentou rodar cada nome e cada caminho como comando (`command not found`, e até `syntax error` ao tentar ler um `.sql` e um `.ts` como script). Nada foi executado de fato, mas o `CLAUDE.md` ficou com texto cortado e teve de ser restaurado.

**Causa Raiz:** em aspas duplas o Bash faz substituição de comando em tudo que está entre crases. O texto de documentação tem crases o tempo todo.

**Regra de Prevenção:** texto com crases, `$` ou barras (Markdown, SQL, regex) nunca vai dentro de `node -e "..."` nem de heredoc: grave um arquivo `.cjs` no scratchpad com o editor de arquivos e rode `node arquivo.cjs`. Esse arquivo também falha cedo se a âncora não for única (`split(a).length !== 2`), o que evita duplicar texto. **Um script de várias edições que falha no meio deixa as primeiras gravadas:** confira `git status` antes de repetir.

### [23/12/2026] A Verificação do GitHub falhou depois do push verde: aba nova em Relatórios mudou um número que o teste das rotas guarda

**Sintoma:** o PCP 3.5 passou na trava do push (`conferir` e o build) e foi ao ar, mas a Verificação do GitHub ficou vermelha no passo "Regras do endereço de cada tela": `relatorios: as 16 visões … 17 !== 16`. O site estava certo; o vermelho ficou na `main`.

**Causa Raiz:** a trava do push (`.githooks/pre-push`) roda só `npm run conferir` e `npx vite build`. O teste `ferramentas/teste_enderecos/teste_rotas.mjs` (que a Verificação roda) tem o número de visões de cada tela com abas escrito à mão, e eu só acertei o quadro `FASE5B` do `teste_enderecos.cjs` (o de navegador, que não roda na Verificação).

**Regra de Prevenção:** aba ou visão nova em tela com abas (`ABAS_DAS_TELAS`, `Rotas.ts`) muda **três** lugares: o quadro, o quadro do `teste_enderecos.cjs` (FASE4 ou FASE5B) **e a contagem em `teste_rotas.mjs`**. Antes do push, rodar também os passos da Verificação que a trava não cobre: `node ferramentas/teste_enderecos/teste_rotas.mjs`, `npx oxlint --quiet src` e `node ferramentas/comum/rede_de_teste.teste.cjs`. Peça nova na casca (`DashboardTab`) entra por `telaSobDemanda`, não por `import` direto (o cartão do 3.5 entrou direto e custou ~22 KB no pacote de abertura até ser corrigido).

### [18/12/2026] O painel da estrutura comparava um grupo do lote com o outro (e o teste passava mesmo assim)

**Sintoma:** na Configurar em lote com grupos diferentes (PCP 2.6, publicado), ao passar ao segundo grupo aparecia "As respostas mudaram" sem ninguém ter mudado resposta; o botão "Aplicar na BOM" tiraria e poria material do primeiro grupo na lista do segundo.

**Causa Raiz:** o `PainelConferenciaEstrutura` guarda em uma referência o material da **primeira** conta que viu, para mostrar o que mudou depois. A janela trocava de OP sem remontar o painel. E o teste escrito para pegar isso "passava" porque o primeiro grupo nem era salvo (lista vazia): a tela nunca chegava ao segundo.

**Regra de Prevenção:** componente que guarda memória em `useRef` por registro leva `key` do que define o registro (aqui carro + itens vendidos, sem a marca "Sem estrutura"). Teste de um defeito se prova **tirando o conserto e vendo falhar**, e confere o passo anterior (gravou? trocou de grupo?) antes de afirmar que algo não apareceu.

### [17/12/2026] No celular, a janela se partia em colunas fora da tela quando tinha dois botões soltos

**Sintoma:** em celular, o corpo da janela Configurar OP virava colunas lado a lado: a lista de material e o salvamento ficavam fora da tela, sem rolagem óbvia. Começou quando o **Colar lista** (2.4) pôs o segundo botão solto no corpo da janela.

**Causa Raiz:** uma regra de celular (`responsivo.css`), feita para linhas de botões quebrarem, valia para qualquer `div` com dois `button` filhos diretos (`div:has(> button ~ button) { flex-wrap: wrap }`), inclusive o corpo da janela, que é uma **coluna**: coluna que quebra vira várias colunas. Os testes de celular mediam a janela e o rodapé, não o que sai do corpo.

**Regra de Prevenção:** o corpo de janela (`.acn-modal-corpo`) nunca quebra em linha (corrigido em `responsivo.css`). Teste de celular de janela mede `scrollWidth - clientWidth` do **corpo** e se algum filho passa da borda, não só o tamanho da janela.

### [16/12/2026] Teste de navegador que só troca o que vem depois do `#` não recarrega a tela

- **Sintoma:** três conferências acusavam serial em listas que não tinham nenhum.
- **Causa Raiz:** `page.goto` mudando só o `#` é navegação dentro do mesmo documento: a janela aberta na cena anterior continuava por cima e o teste lia o conteúdo dela. Passar por `about:blank` para forçar a recarga troca um erro por outro (a injeção do crachá em `localStorage` falha na página em branco).
- **Regra de Prevenção:** cada cena muda o que vem **antes** do `#` (`BASE + '?cena=N#/tela'`, como em `teste_seriais.cjs`) ou abre um navegador novo.

### [16/12/2026] O tempo do PCP media o Almoxarifado e a espera do carro

**Sintoma:** o indicador do PCP mostrava dezenas de horas úteis (mediana de 157 h no mês), enquanto o histórico mostrava o PCP com a OP por poucas horas.

**Causa Raiz:** o `tempo_pcp_horas` era calculado na tela, num número só (da chegada até a produção), descontando apenas o tempo de fila que o banco passou a anotar em 14/12; antes disso, todo o tempo no Almoxarifado entrava na conta do PCP.

**Regra de Prevenção:** tempo por setor se mede no banco, por trecho, ao entrar e sair da etapa daquele setor (gatilhos `oples_medir_almoxarifado` e `oples_medir_pcp`); nunca "do começo ao fim menos o que os outros anotaram". Antes de confiar num indicador, comparar com o histórico (`logs_movimentacao_opl`).

### [16/12/2026] Pedido automático do kiting saía sem o prazo da OP

- **Sintoma:** o pedido de compra aberto pelo estoque na liberação do kiting não levaria o prazo nem o cliente da OP (achado ao montar a prévia; nenhum pedido real saiu assim).
- **Causa Raiz:** `linhasControladasDaOp` (Estoque.tsx) lia a OP só com `id,opl,bom_itens` e passava esse pedaço adiante; `dadosDaRequisicaoDaFalta` lê prazo e cliente, que vinham vazios sem erro. O teste da regra passava porque recebia a OP completa, e o teste de navegador do 2.3 gravava pelo caminho da falta, não pelo do kiting.
- **Regra de Prevenção:** quem monta um registro a partir de outro confere o `select` de quem leu (coluna não pedida chega `undefined`, calada). Regra nova que olha mais um campo da OP (carro, prazo…) tem de acrescentar o campo ao `select` de todos os caminhos que chegam nela, e o teste de tela confere o que é GRAVADO.

### [16/12/2026] "Guarda de resposta velha" pode deixar a tela presa em "Carregando"

- **Sintoma (achado na revisão, antes de publicar):** numa tela que relê sozinha e descarta a resposta atrasada, se a releitura silenciosa passa na frente da primeira leitura, o "Carregando..." nunca sai.
- **Causa Raiz:** a primeira (que liga o `loading`) sai cedo pelo `if (minha !== leituraAtual.current) return`, e a silenciosa, que é a que vale, tinha `if (!silent) setLoading(false)`: ninguém desliga.
- **Regra de Prevenção:** com guarda de resposta velha, **a leitura que vale sempre desliga o `loading`**, silenciosa ou não. E teste de navegador que responde `[]` a TODA função do banco deixa a fila leve (`almox_fila_marcas`) vazia: devolver `null` na simulação para essa função (a tela cai na leitura inteira).

### [15/12/2026] Teste de SQL que termina em erro: o relatório chega cortado e pode esconder a falha

- **Sintoma:** o ensaio de uma migração (tudo desfeito, relatório na mensagem de erro) voltava com uma lista de "OK" que parava no meio; as últimas conferências não apareciam.
- **Causa Raiz:** a mensagem de erro comprida é cortada por quem a devolve (`npx supabase db query` e o conector): o que está no fim some sem aviso.
- **Regra de Prevenção:** relatório de teste põe **o total de OK e de FALHA na frente**, depois só as linhas com falha, e só então o resto (modelo em `supabase/sql/financeiro_titulos_baixa_em_lote_teste.sql`). Lista sem o total no começo não vale como "passou". Para rodar o arquivo sem redigitar: `npx supabase@3.6.0 db query --remote=<projeto> -f arquivo.sql --yes`, com `begin;` no começo e `rollback;` no fim.

### [15/12/2026] RPC no PostgREST sem valor padrão: parâmetro que aceita `null` tem de ir sempre, com `null`

- **Sintoma:** a janela das notas candidatas de um pedido de compra **sem cotação** voltava com erro de "função não encontrada" (`compras_notas_candidatas`).
- **Causa Raiz:** `compras_notas_candidatas(p_pedido_id, p_cotacao_id)` **não tem valor padrão** em `p_cotacao_id` (a função trata `NULL` como "pedido sem cotação"), mas os tipos antigos diziam `p_cotacao_id?: string`. Sem cotação, o código mandava só `p_pedido_id`, e o PostgREST acha a função pelos **nomes dos parâmetros enviados**: faltando um que não tem padrão, não existe função com essa assinatura.
- **Regra de Prevenção:** chamada `.rpc()` manda **toda chave que a função declara**, com `null` quando não há valor, nunca omite (o tipo gerado exige `string`, então vai `valor as string` com comentário dizendo que é `null` de propósito: `ComprasConferenciaDados.ts`). Ao escrever uma função nova com parâmetro opcional, ou ela leva `default null` no SQL ou a tela manda sempre. Confira a assinatura no tipo gerado (`src/banco/tipos.<fatia>.ts`), não no `?` de um tipo antigo. **Pendente:** ainda não foi exercitada na tela contra o banco real; o Matheus precisa abrir um pedido sem cotação no Compras ou na Logística.

### [15/12/2026] Remover tabela (`DROP`): o que não aparece como chave estrangeira também quebra

- **Sintoma (evitado no ensaio):** apagar uma tabela antiga "sem uso" derrubaria o renome de **toda** OP, a conferência de exclusão de **qualquer** OP e a tela do Painel de dados do Admin.
- **Causa Raiz:** a tabela tinha dependências escondidas. `renomear_opl` percorre uma **lista fixa** de `tabela.coluna` com um `execute` em cada uma (tabela inexistente na lista dá erro no renome de qualquer OP); `op_excluir_conferir` consultava `pcp_pedidos_chicotes` com SQL fixo; havia 11 linhas em `pessoa_colunas` (o registro que faz o renome de usuário acompanhar as colunas de pessoa) e 5 funções de gatilho `pessoa_trg_*`; o Painel de dados (`AdminPainelDados.tsx`) listava a tabela. A `kiting_checklist` ainda tinha chave estrangeira para `oples`, e apagá-la pede um bloqueio exclusivo curto na tabela mais usada.
- **Regra de Prevenção:** antes de qualquer `DROP`, na mesma migração: (1) conferir que está **vazia** (o script aborta se `count(*) > 0`); (2) procurar o nome em **todas as funções** (`pg_get_functiondef`, `prosrc`), em `pessoa_colunas` e `pessoa_colunas_lista`, nos gatilhos `pessoa_trg_*`, nas visões, nas políticas e nas rotinas `cron`; (3) `grep` em `src/`, `ferramentas/` e `public/` (inclusive a lista do `AdminPainelDados`); (4) `drop` **sem `CASCADE`**, com `set local lock_timeout = '3s'` quando houver chave para tabela quente; (5) script versionado em `supabase/sql/` com a **reversão ao lado** (modelo: `tabelas_antigas_vazias_20261215.sql`); (6) depois, regra 8 do `CLAUDE.md` (`npm run tipos-banco` e `npm run conferir`) e a checagem de RLS da skill `saude-banco`. Cópia de segurança que só existe numa tabela não tem reversão: só com o OK explícito do usuário.

### [15/12/2026] Tipos do banco pela Supabase CLI: a coluna jsonb vem como `NonNullable<Json>`

- **Sintoma:** depois de trocar o gerador de tipos pela Supabase CLI, metade das colunas jsonb deixou de virar `any` nas fatias que usam `jsonComoAny`, e o `npm run conferir` falhou em telas que leem a lista ou o objeto de dentro da coluna por nome.
- **Causa Raiz:** a CLI 3.6 escreve a coluna jsonb `NOT NULL` como `NonNullable<Json>`; a ferramenta antiga escrevia `Json`. O `gerar_tipos_banco.cjs` só reconhecia `Json`. (O formato do gerador do Supabase já mudou duas vezes: o do conector e o da CLI; as 28 fatias também mudaram de ordem de coluna em bloco, sem mudar o conteúdo.)
- **Regra de Prevenção:** quando `npm run tipos-banco` mudar fatias em bloco ou o `conferir` acusar erro de tipo em coluna jsonb que ninguém mexeu, **conserte o gerador (`ferramentas/tipagem/gerar_tipos_banco.cjs`), não as telas**. A versão da CLI fica **fixada em `3.6.0`** para o formato não mudar sozinho; trocar de versão é decisão com conferência do diff das fatias. O token da CLI nunca vai para o chat nem para o repositório (`npx supabase@3.6.0 login`, feito pelo usuário).

### [15/12/2026] Hooks do Git no Windows: fim de linha e permissão de execução

- **Sintoma (evitado ao criar o hook, não chegou a ocorrer):** o `.githooks/pre-push` não rodaria nesta máquina Windows: o shell recusa script com `\r` (fim de linha CRLF) e, sem o bit de execução, o Git nem o chamaria.
- **Causa Raiz:** duas coisas desta máquina: `core.autocrlf=true` converteria o script para CRLF no checkout e o shell não aceita `\r`; e `core.fileMode=false` faz o Git não guardar a permissão de execução, então o arquivo entraria sem o bit de execução.
- **Regra de Prevenção:** arquivo dentro de `.githooks/` exige `.githooks/* text eol=lf` no `.gitattributes` (já está) **e** entrar no repositório com modo `100755`, por `git add --chmod=+x .githooks/<arquivo>` (conferir com `git ls-files -s .githooks`). O `npm install` liga o hook sozinho pelo script `prepare` (`core.hooksPath`). **Nunca** contornar com `--no-verify`: o mesmo erro derruba o deploy no servidor.

### [23/12/2026] Nome do fornecedor no repositório público, e teste de tela que chama função ainda não publicada

- **Sintoma:** (1) o código da integração com o emissor de notas nasceu com o nome do fornecedor e os endereços dele em arquivos que vão para o repositório **público**; (2) o teste de navegador do painel via "Failed to send a request to the Edge Function" ao simular a função de servidor, e o console enchia de `net::ERR_FAILED`.
- **Causa Raiz:** (1) o nome vinha direto do plano local, que é fora do git; ninguém lembrou que o código não pode repetir o que o plano pode. (2) o navegador manda uma pergunta prévia (OPTIONS) antes de chamar a função; a biblioteca de teste a deixa ir ao servidor real, e uma função que ainda não foi publicada responde 404 **sem os cabeçalhos de CORS**, então o navegador barra o pedido de verdade antes de o teste conseguir simulá-lo.
- **Regra de Prevenção:** (1) tudo o que é do fornecedor (nome, endereço da API) fica **só nos planos locais**; no código o endereço entra por segredo do servidor (`EMISSOR_URL_*`) e os nomes de arquivo, tabela e função são neutros (`emissor_*`, `Emissor*`); antes do commit, `git grep -il <nome>` nos arquivos novos. (2) teste que simula função de servidor ainda não publicada passa `preflightLocal: /\/functions\/v1\/<nome>/` ao `abrir` (`ferramentas/teste_enderecos/lib_enderecos.cjs`), que responde a pergunta prévia aqui. (3) `erasableSyntaxOnly` proíbe `constructor(public x)` (propriedade no parâmetro), também em teste: escreva o campo à mão.

### [23/12/2026] Emissão de teste (F3): a função do banco não conhecia o que o servidor mandava, e a confirmação do conector que expira

- **Sintoma:** (1) o núcleo da função de servidor mandava `devolver_tentativa` no registro, mas a função do banco `fiscal_emissao_registrar` não o lia: o teste do núcleo usava um banco na memória que o entendia e passava, e na vida real a tentativa de envio de um pedido com token recusado nunca voltaria; (2) o ensaio por `execute_sql` com um `delete` e a migração com `drop policy` pararam esperando a confirmação do usuário, que **expira em 10 minutos** com ele fora; (3) o núcleo consultava a nota na MESMA rodada em que a enviava (gasto à toa do limite de 100 pedidos por minuto).
- **Causa Raiz:** (1) o banco de mentira do teste repete o contrato do banco de verdade, mas ninguém o conferia contra o SQL; (2) o conector do Supabase pede confirmação a comando que apaga (`drop`, `delete`); (3) a ordem "enviar, depois consultar" parecia natural.
- **Regra de Prevenção:** (1) **todo campo que o núcleo manda ao banco tem um caso no teste SQL que o lê** (o `_teste.sql` da F3 ganhou o caso de `devolver_tentativa`); ao mexer no banco de mentira, conferir a função real; (2) **SQL rodado pelo conector com o usuário fora não usa `drop` nem `delete`**: tabela nova não precisa de `drop policy if exists`, e o teste que enche a tabela marca as linhas como finais em vez de apagá-las (o teste é desfeito no fim de qualquer jeito); o `drop` do `_reverter` só é escrito no arquivo; (3) numa rodada de integração, **primeiro consulta o que já foi enviado, depois envia**: a nota recém-enviada só se consulta na rodada seguinte.

### [23/12/2026] Janela aberta regride a OP ou a OS; texto digitado vira código na impressão

- **Sintoma (achados de revisão):** cancelar um agendamento antigo devolvia a OP ao começo; uma janela esquecida trazia de volta OS cancelada ou regravava a BOM; salvar o card do CRM desfazia o que outra pessoa mudara. Folhas de impressão e textos formatados aceitavam código digitado.
- **Causa Raiz:** gravação só pelo `id`, mandando todos os campos; HTML montado com o texto cru.
- **Regra de Prevenção:** passagem de etapa usa `gravarOSSeNaEtapa` / `gravarOPSeNaEtapa` (`GravarSeNaEtapa.ts`); tela de edição grava só o que mudou (`SoOQueMudou.ts`); folha, e-mail ou `innerHTML` com texto digitado usa `escHtml`/`escDados` (`EscaparHtml.ts`), e texto formatado, `limparHtml`.

### [25/12/2026] A janela de confirmação do banco vence sem chegar a quem vai clicar

- **Sintoma:** `apply_migration` com comando que apaga (`drop`) voltou "expired" três vezes, a última com o usuário na frente do computador. Nada foi aplicado.
- **Causa Raiz:** o conector do Supabase pede o clique numa janela que vence em 10 minutos; ela pode não aparecer onde a pessoa está olhando.
- **Regra de Prevenção:** depois da segunda vez, não repetir: perguntar ao usuário o caminho e, se ele preferir o terminal, dar o comando `npx supabase@3.6.0 db query --remote=<projeto> -f <arquivo>` com o SQL entre `begin;` e `commit;` (ou entra tudo, ou nada), **para ele rodar**; nunca `--yes` e nunca reescrever o SQL só para fugir da confirmação. Conferir depois no banco o que entrou.

### [25/12/2026] Leitura que para em 1.000 linhas só aparece quando o dado cresce, e a reserva "em aberto" não é a coluna quantidade

- **Sintoma:** nenhum hoje (18 itens com controle). Com a contagem de 2027 (cerca de 4.700), o painel do estoque, o "Conferir mínimos", o sinal de falta da fila, a prévia do kiting e a troca de resposta da estrutura veriam só os primeiros 1.000, sem avisar.
- **Solução:** `lerTudo` e `lerPorIds` (`LerPaginado.ts`), sempre com ordem estável. Teste com um banco de mentira que corta em 1.000 e recusa `.in` com mais de 200 valores: `src/__tests__/regras/leituras_do_estoque.test.ts` (6 dos 8 falham no código antigo). Ler tudo não basta: desenhar 4.700 linhas travava a tela (94 mil peças, ~1 s por letra); o painel desenha 300 por vez.
- **Armadilha vizinha:** em `estoque_reservas`, o que ainda está reservado é `quantidade − quantidade_consumida` (separação salva pela metade deixa a linha `reservada` com consumo). A view `vw_estoque_disponivel` desconta; quem ler a tabela direto precisa descontar também.

## 25/12/2026 — a conferência parou com "o tsc não terminou" (memória)

- **Sintoma:** `npm run conferir` falha com `JavaScript heap out of memory` dentro do `orcamento_erros.cjs`, às vezes sim, às vezes não (piora com outras sessões rodando).
- **Causa:** o `tsc` do projeto passou a gastar ~2,3 GB; o limite padrão do Node nesta máquina é ~2,2 GB.
- **Solução:** o script roda o `tsc` com `--max-old-space-size=4096`. Para rodar o `tsc` à mão: `NODE_OPTIONS=--max-old-space-size=6144 npx tsc -p tsconfig.app.json --noEmit`.

## 25/12/2026 — o valor do frete vem sempre zero numa tela nova

- **Sintoma:** a soma sai sem o frete (na margem por OP, o frete sumia e a margem ficava maior), sem erro nenhum.
- **Causa:** `anexarValoresDosFretes` (e os irmãos de `FreteValores.ts`) só repõe o campo que a consulta PEDIU. Sem `valor_frete` no `select`, nada é anexado, e a coluna antiga fica vazia desde a V4d.
- **Solução:** pôr o campo de dinheiro no `select` (mesmo vazio no banco) antes de chamar o `anexar…`. No teste de navegador, a linha simulada leva a coluna com `null`, como o banco devolve.

### [25/12/2026] Regra de acesso que parece testada e não está: o gatilho que descarta a linha e o `on conflict`

- **Sintoma (achado ao preparar a onda 6d, antes de aplicar):** (1) dar o poder do dono a um gatilho `before insert` que grava em outra linha e devolve `null` deixaria quem não tem a aba escrever no histórico de um card; (2) o ensaio dizia que ninguém gravava por outra pessoa e continuava dizendo isso com a regra de incluir aberta de propósito.
- **Causa Raiz:** (1) a regra de incluir só é conferida **depois** do gatilho `before`; se ele descarta a linha, ela nunca é conferida, e o que o gatilho fez vale; (2) `insert ... on conflict do update` também passa pelas regras de ler e de alterar, então a recusa vinha de outra regra.
- **Regra de Prevenção:** gatilho que grava em tabela fechada fica com o direito de quem grava, e a regra de alterar recebe as abas que precisam dele; só vira `security definer` se ele mesmo conferir quem é. Regra de incluir se testa com `insert` simples. **Ensaio de banco longo se prova antes num Postgres em memória** (`@electric-sql/pglite`, instalado no rascunho, com tabelas e pessoas inventadas e os defeitos plantados um a um): erro de escrita aparece ali, sem gastar a confirmação do Matheus.

### [25/12/2026] A regra "a linha é minha" deixa a pessoa entrar pela versão, e trocar o autor abre a porta

- **Sintoma (achado ao preparar a onda 6e, antes de aplicar):** com "vejo o que é meu", qualquer pessoa criaria uma versão dentro da formação de outro setor e passaria a ver a família inteira; e bastaria gravar o próprio nome ou setor numa linha para continuar com ela.
- **Causa Raiz:** quando quem vê é decidido por uma coluna (autor, setor, ligação), quem pode gravar a coluna se dá o acesso. E o `insert` com `.select()` só devolve a linha se a regra de LER também a aceitar.
- **Regra de Prevenção:** a regra de gravar é mais estreita que a de ler (criar só a primeira versão, em nome próprio); a coluna que decide o acesso é guardada por gatilho com o direito de quem grava (`current_user = 'authenticated'` separa a tela das funções do banco, que seguem passando); ligar a um processo pede que a pessoa já veja a formação.
