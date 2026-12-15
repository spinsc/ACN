---
name: fechar-repositorio
description: Passo a passo para tornar o repositório do sistema (spinsc/ACN) PRIVADO sem derrubar o site no GitHub Pages, com domínio próprio. Use quando o usuário digitar /fechar-repositorio. Cada passo externo (GitHub, DNS, domínio) só com a confirmação dele; nunca dar push sem aprovação.
---

# Fechar o repositório (torná-lo privado) sem derrubar o site

Guardado em 04/12/2026 a pedido do Matheus ("vamos fazer depois"). **Nada aqui foi executado ainda.** Responda em português, em linguagem de processo. A cada passo que mexe fora desta máquina (GitHub, DNS, domínio, configuração do Pages), **pare, diga o que vai fazer e espere o OK do usuário**. Nunca dar `git push` sem aprovação explícita (regra 2 do CLAUDE.md).

## O que se sabe (conferir antes de agir; pode ter mudado)

- O repositório é `spinsc/ACN` e está **PÚBLICO**. O dono é a conta pessoal `spinsc` (tipo User). O `gh` desta máquina está logado como `Spinelli13` (escopos gist, read:org, repo, workflow) e **não consegue ler o plano da conta dona**.
- O site é servido pelo GitHub Pages a partir da `main`, por GitHub Actions (`.github/workflows/deploy.yml`: `npm ci`, `npm run conferir`, `npx vite build`, `upload-pages-artifact`). Endereço atual: `https://spinsc.github.io/ACN/`.
- A base do site é `/ACN/` (`vite.config.ts`, `base`; `index.html` tem `href="/ACN/favicon.svg"`). O roteamento das telas é por `#/tela` (já existe e continua igual).
- Por que fechar: o repositório público expõe o código e os planos; o `CLAUDE.md` já registra que arquivos com achados internos ficam FORA do git (`MODULO_FISCAL/`, `MIGRACAO_SERVIDOR/`) justamente por isso. A URL e a chave pública do Supabase no código podem continuar (são públicas por desenho; a segurança está no banco).
- **Pages em repositório privado exige plano pago na conta DONA** (não confirmado que a `spinsc` tem). O site de um repositório privado continua com URL pública: privado é o código, não o endereço.

## Passos, nesta ordem

### 0. Confirmar o plano pago da conta `spinsc` (o usuário faz)
Pedir que o Matheus abra `github.com/settings/billing` **logado como `spinsc`** e diga o plano (Free, Pro, Team…). **Sem plano que permita Pages em repositório privado, NÃO seguir para o passo 4**: usar o plano B (abaixo). Se o usuário disser que "já é pago", ainda assim pedir o nome do plano que aparece na tela, porque pode ser a organização ou outra conta que paga.

### 1. Teste num repositório privado de teste (sem tocar no de verdade)
Na conta `spinsc`, criar um repositório privado de teste, com uma página mínima, ligar o Pages (Source: GitHub Actions) e abrir a URL. Se publicar, a conta aguenta. Apagar o teste depois.

### 2. Domínio próprio (antes de fechar, para ter o endereço definitivo)
- Escolher o endereço (ex.: `acn.<dominio>.com.br`) e comprar/registrar o domínio, se ainda não houver.
- No DNS: registro **CNAME** `acn` → `spinsc.github.io`. No repositório: Settings → Pages → Custom domain; marcar **Enforce HTTPS** quando o certificado automático ficar pronto.
- No código (só preparar, sem push até o OK): `vite.config.ts` `base: '/'`; `index.html` `href="/favicon.svg"`; `src/CotacoesTab.tsx` (`const logoBase = 'https://spinsc.github.io/ACN/';` passa para o endereço novo); procurar outras ocorrências de `/ACN/` e `spinsc.github.io` em `public/`, `ferramentas/` (fumaça e testes citam o endereço) e `ESTADO_ATUAL_PROJETO.md`.
- **Links antigos** (`portal.html`, `veiculo.html`, os QR e links de NFC já impressos ou enviados a clientes): o GitHub redireciona o endereço `spinsc.github.io/ACN/...` para o domínio novo quando o domínio é ligado, mas **testar um por um** antes de contar com isso.
- Avisar a equipe: a origem muda, então **todos entram de novo** e perdem as preferências guardadas no navegador (o que está em `localStorage`).

### 3. Conferir segredos no histórico
A Verificação (`.github/workflows/verificacao.yml`, gitleaks) já roda a cada push. Antes de fechar, rodar o gitleaks no histórico inteiro. Qualquer segredo achado (senha, chave de serviço, token) **se troca**, não adianta apagar do histórico. Chave pública do Supabase e URL do projeto podem ficar.

### 4. Tornar privado (o usuário clica, ou pede-se o OK e faz-se por `gh` na conta certa)
Conta `spinsc` → repositório `ACN` → Settings → General → Danger Zone → **Change visibility → Make private**. Só depois de os passos 0, 1, 2 e 3 estarem verdes.

### 5. Conferir logo depois
- Abrir o site no endereço novo e no antigo; entrar com uma conta de teste.
- Um push pequeno (só com aprovação do usuário), ver o deploy e a Verificação passarem.
- Convidar de novo os colaboradores que precisam do código (ex.: o Rafael Nunes) e conferir que o `gh` de cada máquina enxerga o repositório.
- Rodar `/saude-banco` se algo parecer lento.

### 6. Depois de fechado
Só então considerar guardar no git o que hoje fica fora por o repositório ser público (planos locais), **se o usuário quiser**; não fazer por conta própria.

## Plano B (se o plano da `spinsc` não permitir Pages em privado)
1. Renomear o repositório atual para um nome interno (ex.: `ACN-fonte`) e torná-lo privado.
2. Criar um repositório novo, **público**, chamado `ACN`, que contém **só o resultado do build** (a pasta `dist`), nunca o código.
3. O deploy do repositório privado publica o `dist` no público, com um token guardado como segredo do repositório (escopo mínimo, só esse repositório).
4. Atualizar o `git remote` em todas as máquinas e o `deploy.yml`.
O endereço do site não muda. Mais peças para manter, por isso é o segundo caminho.

## Como voltar atrás
Settings → General → Danger Zone → Change visibility → Make public devolve a visibilidade. O domínio próprio se desliga tirando o Custom domain do Pages e o CNAME do DNS.

## Regras deste comando
- Nunca privar sem confirmar o plano pago (passo 0) e sem o domínio funcionando (passo 2).
- Cada passo que mexe fora desta máquina: dizer o que será feito e esperar o OK.
- Não dar push sem aprovação explícita; relatar o que foi verificado e o que ficou de fora, com os resultados reais.
