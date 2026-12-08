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

## Limites

Usa os dados reais lidos do banco, sem gravar; tela que só mostra estado raro (erro, vazio, muitos itens) pode esconder achados. A conferência visual das fotos continua sendo necessária.
