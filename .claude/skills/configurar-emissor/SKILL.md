---
name: configurar-emissor
description: Ligar o emissor de notas (serviço de terceiro) ao sistema, passo a passo, junto com o Matheus: conta, certificado, segredos no Supabase, ligar o recebimento, primeira leitura, agendar as rotinas e a emissão de teste. Use quando o Matheus disser que está pronto para configurar o emissor ou digitar /configurar-emissor.
---

# Configurar o emissor de notas

O código e o banco já estão prontos (24/12/2026). Falta só o que depende do Matheus. **Faça um passo por vez**, espere ele dizer que fez, confira o que der para conferir e só então passe ao próximo. Responda em português, em linguagem de processo.

O nome do fornecedor, o endereço do painel dele e os preços ficam **só no plano local** `MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md` (fora do git) e em `MODULO_FISCAL/PLANO_FINANCEIRO.md`, seção 16. **Este arquivo é público: não escreva nada disso aqui.** Leia o plano local antes de começar.

## Regras que não se quebram

- **Nunca pedir nem aceitar no chat** token, senha de certificado, certificado ou senha do painel. Se ele colar, avise para trocar o token no painel do emissor e não repita o valor.
- **Os segredos se digitam no painel do Supabase** (Edge Functions › Secrets), nunca no terminal desta sessão (o que aparece no terminal você consegue ler, e fica no histórico da máquina). Para conferir, peça só a lista de **nomes**, sem os valores.
- **Produção de emissão não se liga** (é a fatia F6, decisão à parte; o banco recusa). Este roteiro liga o **recebimento** e, se ele quiser, a **emissão de teste**.
- Agendar rotina, registrar aviso (webhook) e qualquer gravação no banco: só com o OK dele, passo a passo.

## 0) Ver como está (só leitura)

- `git fetch` e o `ESTADO_ATUAL_PROJETO.md`.
- Funções publicadas (`list_edge_functions`): `emissor-recebidas` (com crachá) e `emissor-emitir` (sem a conferência do crachá).
- `emissor_empresas`: ambiente, `receber`, `ciencia_automatica`, `receber_cte`, `receber_nfse`, `emissao_teste`, `certificado_valido_ate`.
- Agendamento: `select jobname, schedule from cron.job where jobname like 'emissor%';` (nada = ainda não agendado).

## 1) Conta e certificado (ele faz, no painel do emissor)

- Contratar o plano (o teste grátis só corre com certificado válido: contratar quando o certificado A1 estiver à mão).
- Cadastrar a ACN e a DETECH e enviar o certificado **A1** de cada uma, dentro da validade e no CNPJ certo.
- **Não definir a data inicial de recebimento sem escolher de propósito:** depois de definida não muda, e o que for anterior não vem.

## 2) Segredos (ele digita no painel do Supabase)

| Nome | O que é |
|---|---|
| `EMISSOR_TOKEN_ACN_HOMOLOGACAO`, `EMISSOR_TOKEN_DETECH_HOMOLOGACAO` | token de teste de cada empresa |
| `EMISSOR_TOKEN_ACN_PRODUCAO`, `EMISSOR_TOKEN_DETECH_PRODUCAO` | token de produção de cada empresa |
| `EMISSOR_URL_HOMOLOGACAO`, `EMISSOR_URL_PRODUCAO` | endereço da API de cada ambiente (https, terminando em `/v2`) |
| `EMISSOR_WEBHOOK_SEGREDO` | uma senha longa que ele mesmo cria; só para a emissão de teste |

**Nota de verdade só chega com a empresa em produção na recepção.** Em teste, o que vem é nota de teste e ela nunca vira nota de entrada.

## 3) Ligar o recebimento (na tela, pelo Admin)

Fiscal › Notas de entrada › quadro "Notas do emissor", uma empresa de cada vez: escolher o ambiente, informar a validade do certificado, ligar "Receber". **Deixar a ciência automática para depois da primeira leitura** (nota muito antiga pode recusar a ciência, e cada nota recebida conta no plano do emissor).

## 4) Primeira leitura

- "Ler agora". Leitura que falha aparece em vermelho com o motivo.
- Conferir: quantas notas, fretes e notas de serviço vieram; se as notas que já estão guardadas **não duplicaram**; e, no primeiro frete e na primeira nota de serviço reais, se os campos batem (frete e serviço foram construídos só pela documentação: se algo vier em branco ou errado, corrigir `supabase/functions/emissor-recebidas/nucleo.ts` com teste).
- Depois, ligar a ciência automática (decisão dele de 23/12: ligada nas duas).

## 5) Agendar a leitura (com o OK dele)

A linha `cron.schedule` comentada no fim de `supabase/sql/emissor_recebidas_rotina.sql`. Depois, `/saude-banco`.

## 6) Emissão de teste (só se ele quiser)

- Na tela: Fiscal › Cadastros fiscais › Emissão de teste, o Admin liga a empresa.
- No painel do emissor, o aviso (webhook) aponta para a função `emissor-emitir`, com o cabeçalho `x-emissor-webhook` = o valor de `EMISSOR_WEBHOOK_SEGREDO`.
- Agendar a linha do fim de `supabase/sql/emissor_emissao_f3_rotina.sql` (com o OK dele).
- É só o canal: o corpo da nota é colado à mão; ainda não monta a nota a partir da OP.

## 7) Fechar

Atualizar o `ESTADO_ATUAL_PROJETO.md`, a lista de pendências do Matheus no plano local e a memória. Se ainda sobrar alguma coisa dele, dizer qual.
