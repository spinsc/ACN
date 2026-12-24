# Auditoria de layout (celular, tablet e computador)

Criada em 16/11/2026 e trazida para o repositório em 18/11/2026 (antes morava no `scratchpad`, que some). Ela percorre **as telas do menu, as sub-abas e até 3 janelas de "Novo/Cadastrar" por tela**, em vários tamanhos, e anota o que está errado no layout: botão cortado ou coberto, caixa que vaza da outra, tela que rola para o lado escondendo botão, alvo de toque pequeno, letra miúda. **Só lê; todas as gravações ficam bloqueadas** (`lib.cjs`).

Quem usa: o plano `PLANO_AJUSTES_LAYOUT.md` (cada fatia roda a auditoria na tela mexida, nos 7 tamanhos, e exige zero achado "alta" daquele grupo).

## Como rodar

1. Dev server de pé (`npm run dev`, ou `preview_start` com o nome `acn-dev`). A ferramenta abre `http://localhost:5173/ACN/`; para outra porta: `BASE=http://localhost:5199/ACN/`.
2. A conta de teste ZZTESTE precisa da senha em `%USERPROFILE%\.acn-teste\zzteste.json` (`{"email","senha"}`; ver `cracha_teste.cjs`).
   O banco vem da variável `ACN_BANCO` (padrão: o Supabase de hoje). **Desde 26/11/2026 (B5 do plano de migração) a trava de gravação olha também o caminho** (`/rest/v1`, `/storage/v1`, `/functions/v1`, `/auth/v1`, `/realtime/v1`, `/api`), não só o endereço "de fora": no servidor interno o sistema e o banco dividem o endereço. A regra mora em `ferramentas/comum/rede_de_teste.cjs` e é conferida por `node ferramentas/comum/rede_de_teste.teste.cjs`.
3. `puppeteer-core` não é dependência do projeto: aponte `NODE_PATH` para uma pasta `node_modules` que o tenha (`npm install puppeteer-core --prefix <pasta>`).
4. Na pasta desta ferramenta:

```powershell
$env:NODE_PATH = "<pasta>\node_modules"
node auditoria_layout.cjs <perfil> "^Tela$"     # sem o 2º argumento audita todas as telas do menu
node consolidar.cjs                              # junta os perfis e agrupa por problema -> auditoria/consolidado.txt e .json
node resumo.cjs <perfil> [tipo]                  # conta por tipo e lista as telas de um perfil
```

Perfis (`auditoria_layout.cjs`): `desktop` 1920×1080, `notebook` 1366×768, `desktop-meia-tela` 960×900 (mouse), `tablet-paisagem` 1180×820 (toque), `tablet` 820×1180 (toque), `celular` 390×844 e `celular-pequeno` 360×740. Os de toque ligam `isMobile` e `hasTouch`, senão o `responsivo.css` não é exercitado.

## O que sai

Tudo em `auditoria/` (fora do git): `auditoria/<perfil>/achados.jsonl` (um registro por tela/sub-aba/janela), `auditoria/<perfil>/fotos/` (a tela com o ponto marcado em magenta, só quando há achado "alta"), `auditoria/consolidado.txt`. As leituras do banco são guardadas em `auditoria/cache_leituras/` e reaproveitadas pelos outros perfis, para não sobrecarregar o banco de produção; **apague essa pasta para medir dados novos**.

## Aba Comercial (CRM) com dados inventados

A auditoria acima não abre o cartão do CRM nem tem lote misto na lista de OPs. `crm_medir.cjs` (08/12/2026, `PLANOS CONCLUIDOS/PLANO_CRM_LAYOUT.md`) cobre isso: as 8 abas, as janelas e o cartão aberto nos 7 tamanhos, com o banco **todo de mentira** (`crm_dados_inventados.cjs`: não precisa de senha e nada sai do computador).

```powershell
$env:NODE_PATH = "<pasta>\node_modules"
$env:SAIDA = "depois"      # a pasta dentro de auditoria/crm/ (para comparar com "antes")
node crm_medir.cjs                 # os 7 tamanhos
node crm_medir.cjs celular tablet  # ou só alguns
```

Cada tela vira uma foto e entra em `auditoria/crm/<SAIDA>/<perfil>.json`, com os achados da auditoria e mais quatro: conteúdo fora do botão, texto cortado, controles da mesma linha com alturas diferentes e rótulo quebrado em duas linhas. Dado novo que a tela passar a ler entra em `crm_dados_inventados.cjs` (a lista `semTabela` do resultado diz o que ficou sem resposta).

## Saída conjunta (celular, tablet e computador) com dados inventados

`saida_conjunta_medir.cjs` (11/12/2026) mede o que a saída conjunta trouxe de tela nova: o painel dos grupos e a coluna "Pronto para sair" na Logística, a janela "Sair no mesmo dia" e a faixa na janela da OP, a fila e a janela de embalar do Almoxarifado com a OP FOB que espera o grupo. A auditoria geral não pega isso porque só vê dados reais e hoje não há grupo nenhum no banco. Usa as OPs, os fretes e os grupos inventados de `../teste_enderecos/saida_conjunta_dados.cjs` (os mesmos do teste de navegador) e bloqueia toda gravação.

```powershell
$env:NODE_PATH = "<pasta>\node_modules"
$env:BASE = "http://localhost:5173/ACN/"     # a porta do dev server DESTA pasta
$env:SAIDA = "depois"                        # a pasta dentro de auditoria/saida_conjunta/ (para comparar com "antes")
node saida_conjunta_medir.cjs                # celular, celular-pequeno, tablet e tablet-paisagem
node saida_conjunta_medir.cjs celular        # ou só alguns (desktop-meia-tela também existe)
```

Cada parte vira uma foto e entra em `auditoria/saida_conjunta/<SAIDA>/<perfil>.json`, com os achados da auditoria e os extras do `crm_medir.cjs` (a função `EXTRAS` é lida de lá). Só as leituras de fora da tela (permissões, cadastros) vão ao banco real, com a conta ZZTESTE; uma rodada de quatro perfis é leve (um navegador por cena, um perfil de cada vez).

## Aba Aguardando Recebimento (Logística) com dados inventados

`recebimento_medir.cjs` (11/12/2026) mede a fila de recebimento e a janela de receber depois das melhorias da aba: a fila com e sem a coluna Valor, a nota lida sem pedido (a faixa e o "+ Novo Registro" já preenchido), a nota já recebida, e a janela de receber com a coluna de série (um pedido pequeno e outro de 9 itens com nomes compridos). Os pedidos, o cadastro de fornecedores, os comprovantes e a marca de série são inventados dentro do próprio script e toda gravação é bloqueada. Além dos extras do `crm_medir.cjs`, confere se a janela ou a tabela de conferência passa da borda, se o campo de série é pequeno demais e se algum botão sai da janela.

```powershell
$env:NODE_PATH = "<pasta>\node_modules"
$env:BASE = "http://localhost:5173/ACN/"     # a porta do dev server DESTA pasta
$env:SAIDA = "depois"                        # a pasta dentro de auditoria/recebimento/ (para comparar com "antes")
node recebimento_medir.cjs                   # os 7 tamanhos
node recebimento_medir.cjs celular tablet    # ou só alguns
```

Cada parte vira uma foto e entra em `auditoria/recebimento/<SAIDA>/<perfil>.json`. **Olhe as fotos:** a auditoria não viu o cabeçalho que passava por cima da linha de baixo nos cartões do celular; só a foto mostrou.

**Modo escuro e contraste (11/12/2026):** `TEMA=escuro node recebimento_medir.cjs …` liga o modo escuro (`localStorage acn-dark`) e grava em `auditoria/recebimento/<SAIDA>-escuro/`. Cada parte traz também `contraste`: o texto com razão abaixo de 4,5 (3 para letra grande) contra o fundo de verdade (camadas translúcidas somadas; botão desligado fica de fora). Para investigar uma cena: `SO_CENA=<nome>` roda só ela, `LOG_CONSOLE=1` mostra o console da página e, quando uma cena dá erro, a foto do que estava na tela fica em `ERRO__<perfil>__<cena>.jpg`.

**Celular + modo escuro (11/12/2026):** a página travava nas telas de tabela grande (Histórico da Logística, Relatório IN/OUT, Compras, ~10 mil peças) e por isso a parte `novo-registro` da cena `chave-sem-pedido` era pulada; **já não trava** (causa e conserto: linha "Modo escuro: guarda de contraste…" do `CLAUDE.md`), então todas as partes são medidas em todos os tamanhos. Para conferir de novo, sem esta auditoria: `node ../teste_enderecos/teste_escuro_celular.cjs` (a página responde em celular + escuro e o guarda não se realimenta).

## Tela do PCP com dados inventados

`pcp_medir.cjs` (24/12/2026, `PLANO_PCP.md` item 1.1 e seção 10) mede a triagem (com todos os selos juntos, um lote de 10 e os filtros), as outras quatro abas, a janela "Configurar OP" (uma OP e em lote, com o material calculado e o "Colar lista"), "Liberar kiting", "Devolver", "Motivo da espera", a conferência ao liberar a produção e os três relatórios do PCP, nos 7 tamanhos. Os dados são todos de `pcp_dados_inventados.cjs`: roda **só com `SEM_BANCO=1`** (nada vai ao banco, toda gravação barrada).

```powershell
$env:NODE_PATH = "<pasta>\node_modules"
$env:SEM_BANCO = "1"
$env:BASE = "http://localhost:5173/ACN/"     # a porta do dev server DESTA pasta
$env:SAIDA = "depois"                        # a pasta dentro de auditoria/pcp/ (para comparar com "antes")
$env:SO = "triagem,configurar"               # opcional: só algumas cenas
node pcp_medir.cjs                           # os 7 tamanhos (cerca de 20 minutos)
```

**Olhe as fotos:** a auditoria automática não viu a janela "Configurar OP" do celular, em que o topo e o rodapé deixavam um quarto da tela para a BOM; só a foto mostrou.

## Limites

Usa os dados reais lidos do banco, sem gravar; tela que só mostra estado raro (erro, vazio, muitos itens) pode esconder achados. A conferência visual das fotos continua sendo necessária.
