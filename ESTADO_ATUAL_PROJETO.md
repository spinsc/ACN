# ESTADO ATUAL DO PROJETO — ACN Sinal Verde

> **Passagem de turno da última sessão. Atualizado em 24/12/2026.** Reescrito ao fim de cada sessão pela skill `encerrar-sessao`, sempre nestas 4 seções. É uma **foto da data acima**: se ela estiver velha, confira com `git log` e `git status`. Se este arquivo e o `CLAUDE.md` se contradisserem, **vale o `CLAUDE.md`**. O texto antigo (até 26/11/2026, com trechos hoje falsos) está arquivado em `PLANOS CONCLUIDOS/ESTADO_ATUAL_PROJETO_ate_20261126.md`.
> Antes de começar: `MAPA_SISTEMA.md` (onde está cada assunto) e `ARMADILHAS_E_SOLUCOES.md` (erros que já custaram tempo).

## 1. Concluído (com hash do commit)

**Nota de serviço vira conta a pagar (P5 das contas a pagar, 24/12/2026): a tela foi publicada em 24/12 (`c9e6f2b8`, Deploy e Verificação verdes, conferida no site); o banco ainda NÃO foi aplicado** (a confirmação do conector venceu sem clique). Decisões do Matheus: a conta nasce sozinha ao guardar a nota, pelo valor líquido e com o retido escrito; prestador já pago por outro caminho segura a nota na visão "Notas de serviço" para ele ligar. Ensaio do banco 26 de 26 (tudo desfeito); regras 996; teste de tela 31 de 31 com dado inventado (e o das Contas a pagar, 232 de 232); 13 de 13 defeitos plantados.

**Comercial, Onda 2 (24/12/2026): o código foi publicado com o OK do Matheus pelo push que leva este commit** (`e86b08dc`; conferir com `gh run list`). **O gatilho dos avisos foi aplicado em 24/12** (com o OK dele), então a Onda 2 está completa no ar. No "Liberar Fiscal" o cliente sai do cadastro e pode valer para todas as OPs da venda; o Comercial e o Início mostram as vendas esperando a liberação; o vendedor é avisado quando a venda fica pronta e quando a nota sai. O ensaio da versão final do gatilho passou **16 de 16** (lote de 90 OPs: 147 ms entrando na etapa, 388 ms saindo; tudo desfeito); aplicado depois, na segunda confirmação (a primeira venceu sem clique). Testes: 954 de regra, 66 de 66 defeitos plantados, 40 conferências de tela na cena nova e 38, 39, 39 e 17 nas vizinhas, tudo com dado inventado e gravação bloqueada.

**Comercial, Onda 1 (24/12/2026): publicada com o OK do Matheus pelo push que leva este commit** (`44d2d8a5` e `0e8d68dd`; conferir com `gh run list`). Ganhar a venda abre a Nova OP preenchida (a OP não nasce mais sozinha); PV obrigatório para Empenhado; fechar sem salvar avisa vendedor e gerente e o card fica "Sem OP"; itens da formação divididos por carro quando dá inteiro. Uma revisão independente achou um defeito que dobraria a divisão e outros seis importantes, corrigidos no segundo commit. **Nada mudou no banco.** Testes: 941 de regra, 43 de 43 defeitos plantados e os testes de tela das Ondas 0 e 1 com dados inventados (gravação bloqueada). **Ninguém usou com dado real.**

**Comercial, Onda 0 (24/12/2026): publicada com o OK do Matheus pelo push que leva este commit** (`cbd2d58d`; conferir com `gh run list`). Consertos do plano do Comercial: desmembrar com "voltar sem gravar" e unidades completas, nunca ACN por padrão, a janela do card e o "+ Adicionar" com as mesmas travas do arrastar, devolução do Fiscal com categoria e Menção, e-mail ao Fiscal em todo caminho e gravações que conferem a linha. **O banco já está aplicado** (`comercial_devolucao_do_fiscal`: só a lista de categorias aceitas; nenhum dado mexido; compatível com o código antigo). Testes: 929 de regra, 29 de 29 defeitos plantados e o teste de tela com dados inventados (gravação bloqueada). **Ninguém usou com dado real.**

**Fluxo de caixa previsto (R4 das contas a receber, 24/12/2026): publicado com o OK do Matheus pelo push que leva este commit** (`bea9b272` e o ajuste da vencida; conferir com `gh run list`). Aba Financeiro › **Fluxo de caixa**: saldo de partida das contas (digitado ou do extrato, o mais novo), o que há a pagar e a receber por dia, semana ou mês, o lançado separado do previsto, a conta a pagar vencida saindo hoje (faixa vermelha), o a receber vencido e as vendas atrasadas fora do saldo, e o dia em que fica negativo. O banco já está aplicado. Outra sessão publicou no mesmo dia uma versão menor (`4d7651ee`); **o Matheus escolheu esta**. Sobrou no banco a tabela `financeiro_saldos_informados`, vazia e sem uso (só se apaga se ele pedir: `financeiro_fluxo_saldos_reverter.sql`). **Ninguém usou com dado real.** Detalhe no `CLAUDE.md` e no plano local `MODULO_FISCAL/PLANO_CONTAS_A_RECEBER.md`.

**Plano do Comercial (24/12/2026), publicado com o OK do Matheus pelo push que leva este commit** (`cea6a0c3`; conferir com `gh run list`): `PLANO_COMERCIAL.md`, análise de sete especialistas do caminho da venda até a OP, com quatro decisões do Matheus na seção 7. Só documento: nada no código, no banco nem nos dados.

**Contas a receber, borderô de antecipação (24/12/2026): publicado com o OK do Matheus** (`91f40758`, no ar pelo push `45f60317`). Botão **Borderôs** na aba Contas a receber: montar (contas reservadas), planilha para o banco, confirmar o crédito com o que caiu (custo dividido entre as contas), cancelar e desfazer. **Banco já aplicado** (migração `financeiro_receber_r3_bordero`: duas tabelas novas, uma coluna nula em `financeiro_receber` e as funções; nada de dado existente mexido; teste do banco 49 de 49, tudo desfeito, e a numeração voltou a BA-00001). Testes: regras 12 novas (868 no total), 33 de 33 defeitos plantados, navegador 91 de 91, manual com três fotos novas.

Tudo abaixo está **publicado** (conferido em 24/12: Deploy e Verificação verdes no commit `b4571919`). **Ninguém usou com dado real.**

**PCP em tablet em pé e meia tela (24/12), publicado com o OK do Matheus pelo push que leva este commit** (`ac613782`; conferir com `gh run list`): as tabelas Triagem, Falta e pendências e Envio direto não cabiam entre 820 e 1100 px e os botões fixos à direita cobriam colunas; agora ali as colunas menos usadas descem para baixo do número da OP, do veículo ou do texto ao lado. Acima de 1100 px e nos cartões do celular nada mudou. Medido em 9 larguras; 24 de 26 testes de tela certos (os 2 restantes param no defeito do Comercial abaixo).

**Visual novo do sistema (24/12), publicado com o OK do Matheus**

- **Etapa 1** (`87106e17`): barra do topo em grafite, uma cor por setor, tela de entrada nova, abas e selos de situação.
- **Etapa 2** (`4733ff0c`, `9ad7237c`, `2b59975c`, `55461176`, `be51c1d7`, `a2271e9b`, `35aea0b5`, `1995002f`): Contas a pagar redesenhada (números que filtram, filtros em uma linha, "Como funciona" recolhido); cartões de número e cabeçalhos mais baixos; Compras com o relatório do setor fechado e cartões menores; Licitações, SAC e Serviços de terceiros mais enxutos.
- **Manuais** (`d74b8bad` e `a9eff711`): os sete com fotos novas. O roteiro das fotos do SAC foi remontado e agora mora em `MANUAIS/sac/fotos.cjs` (com `dados.cjs`).

**Também publicado em 24/12**

- **Contas a receber**: primeira fatia (`6be5318c`, `7face149`) e órgão público com aceite, liquidação, prazo médio e comprovante (`8fc5760f`, `fc986666`). Banco aplicado. **A lista só terá contas quando o XML das notas emitidas for guardado no Conferidor do Fiscal.** Detalhe no `CLAUDE.md` e no plano local `MODULO_FISCAL/PLANO_CONTAS_A_RECEBER.md`.
- **Fiscal, emissor de notas** F1 receber (`aeadd79e`, `dc0df760`), F2 validade do certificado (`a1bfc483`) e F3 emissão em teste (`ba34d69a`, `7baf84d6`). Banco aplicado, tabelas vazias; **as funções de servidor não foram publicadas** e não há token nem certificado.
- **PCP**: testes das contas da lista de material e conserto do aviso da BOM (`055f9e21`, `07048657`); medição de layout nos 7 tamanhos (`f05da53c`).

**Publicado em 23/12** (detalhe nas mensagens dos commits e nos planos): PCP 4.4, 4.5, 5.5, D12, 0.6, 6.4 e Onda 7; Almoxarifado 5.13, a compra recebida entra no saldo (`6ed19476`, `77360ed2`); revisão de segurança e de gravação (`a13b73c8`, `928deb49`); abertura mais leve (`ac8e90f0`).

## 2. Em aberto / Pendências

**Construído em 24/12 à tarde e publicado com o OK do Matheus pelo push que leva este commit** (`7d909be1`, `dfe55a15`; conferir com `gh run list`). **Ninguém usou com dado real.**

1. **Carga do Focco** (`CargaDoFocco*.ts(x)`, `supabase/sql/financeiro_carga_focco.sql`): ensaio 46/46, tela 26/26, 32/32 defeitos. **SQL aplicado em 24/12** (impressão digital das funções conferida com o arquivo).
2. **Resumo diário do Financeiro** (`supabase/sql/financeiro_aviso_diario.sql`, `CalendarioAviso.ts`, `AdminTab`): ensaio 13/13. **SQL aplicado em 24/12**; o primeiro aviso sai em 25/12 às 8h (a rotina não pula feriado).
3. **Fechar o mês de um prestador** (`TerceirosFechamento*`): pronto e testado (7 passos na tela, computador e celular). Não depende do banco.
4. **Frete e nota de serviço pelo emissor** (`supabase/functions/emissor-recebidas`, `supabase/sql/emissor_recebidas_cte_nfse.sql` e `_teste`, telas): testes 119, 91/91 e 45/45 defeitos, painel 57/57. **Ensaio 28 de 28 e SQL aplicado em 24/12 à noite** (0 documentos, 0 empresas ligadas). **Função `emissor-recebidas` publicada (versão 2) com a confirmação do Matheus no terminal**; sobe e recusa a chave pública (403).

Manuais do Financeiro e de Serviços de terceiros já atualizados; `npm run conferir` (963 testes) e `vite build` verdes com tudo junto.

**Comercial, Onda 2 (24/12), do Matheus:** testar no site (a faixa vermelha no Comercial e no Início, liberar uma venda escolhendo o cliente do cadastro e marcando "usar em todas", e ver o aviso em Menções quando uma venda ficar pronta). As vendas que já estavam paradas não geram aviso (D20). Medida de custo (24/12): "lista de OPs" 134 ms antes e 142 ms depois, para um limite de 120 (o gatilho só age ao gravar; não investigado), o resto dentro.

**Comercial, Onda 1 (24/12), do Matheus:** testar uma venda real no site (ganhar, conferir a Nova OP preenchida, fechar sem salvar e ver o aviso). Os cards já ganhos sem OP passaram a mostrar "Sem OP" (12 em 24/12).

**Comercial (24/12), do Matheus:** testar no site a Onda 0 (desmembrar uma OP, devolver pelo Fiscal, reenviar, mudar a etapa pela janela do card); decidir o que sobra em aberto (D6, D7, D9 a D11, seção 7); conferir as OPs com número da Detech gravadas como ACN (o plano só dá a contagem); levar as perguntas da seção 8 ao pessoal. Ondas 1 a 8 só com pedido. **Teste antigo que já falhava antes da Onda 0:** `teste_radio_sem_veiculo_regras.mjs` (1 conferência procura um trecho que o `AlmoxarifadoTab` não tem mais desde a divisão da tela).

**Visual novo (24/12), do Matheus:** olhar no site e dizer o que ajustar. **Não conferido:** os testes de navegador das telas além de Contas a pagar, o modo escuro depois da etapa 2 e a medida final do Compras no celular.

**Achado em 24/12, fora do PCP:** a 960 e 820 px de largura o topo do sistema corta o nome da tela ("PCI" no lugar de "PCP"). (A coluna "Ações" que cobria "Prazo" e "No PCP" no tablet em pé e o defeito do Comercial no servidor de desenvolvimento foram resolvidos em 24/12; o do Comercial foi publicado com o OK do Matheus (`241f7184`, pelo push que leva este commit).)

**Fiscal, integração com o emissor (23/12/2026) — o que NÃO foi feito e por quê:**

- **Depende do Matheus (nada disto eu posso fazer):** contratar/abrir a conta do emissor; subir o certificado de cada empresa NO PAINEL DO EMISSOR (nunca no chat, no banco nem no repositório); criar os segredos de servidor (`EMISSOR_TOKEN_ACN_HOMOLOGACAO`, `EMISSOR_TOKEN_DETECH_HOMOLOGACAO`, os de produção quando chegar a hora, `EMISSOR_URL_HOMOLOGACAO`, `EMISSOR_URL_PRODUCAO`, `EMISSOR_WEBHOOK_SEGREDO`); **publicar as duas funções** (`emissor-recebidas` e `emissor-emitir`; a segunda SEM a conferência automática do crachá, porque o aviso do emissor chega sem crachá, e cada porta confere sozinha); cadastrar o endereço do aviso no emissor; ligar as empresas (Notas de entrada › painel do emissor, e Cadastros fiscais › Emissão de teste); agendar as rotinas (`emissor_recebidas_rotina.sql` e `emissor_emissao_f3_rotina.sql`: as linhas `cron.schedule` estão COMENTADAS); decidir a produção (F6).
- **Depende da contabilidade (Audicon):** as regras fiscais (CFOP, CST, alíquotas, PIS e COFINS: o modelo de regras ainda NÃO tem PIS e COFINS) e o regime da DETECH. Sem isso a nota **não é montada a partir de uma OP**: a F3 só emite um corpo colado à mão. NFS-e (DETECH, Nacional ou Palhoça) também espera.
- **Não feito, depende da conta do emissor:** a cota do mês de notas e a leitura automática da validade do certificado pela API.
- **Não construído (dependem de emissão ou de banco):** borderô de cobrança e de pagamento, extrato dos bancos e conciliação automática, a C3 dos cartões (arquivo do banco). A emissão em produção (F6) nem começou.
- **Armadilhas desta frente já registradas** em `ARMADILHAS_E_SOLUCOES.md` (nome do fornecedor no repositório público; função do banco que não lia o que o núcleo mandava; confirmação do conector que expira com o usuário fora).

**Do Matheus (decidir ou testar), do que foi feito hoje:**

- **Aviso combinado em 24/12:** quando não houver mais nada de código e só restar o que é dele, dizer: **"tudo da minha parte terminou, só faltam as suas pendências"**, com a lista.
- **Emissor:** quando estiver pronto, ele manda **`/configurar-emissor`** (conta, certificado no painel do emissor, segredos no painel do Supabase, ligar o recebimento, agendar).
- **Fiscal e financeiro, para começar a valer (24/12: tudo zerado):** carga do Focco, lançar os fretes e as notas de serviço de novembro, cadastrar os cartões, informar o saldo das duas contas, ligar os produtos das notas aos itens e guardar os XMLs das notas emitidas.

- **Fluxo de caixa (24/12), do Matheus:** informar o saldo das duas contas e conferir os números com o Financeiro. Suposição a confirmar: nota de compra que chegou e ainda não foi **ligada ao pedido** pode aparecer duas vezes (a conta a pagar e a previsão). Dizer se apaga a tabela vazia `financeiro_saldos_informados`.
- **7.4:** publicado em 24/12 (`a7f43456`); falta olhar no site a Engenharia e o Quadro sem a fila antiga. Detalhe no `PLANO_PCP.md`.
- **Olhar no site (publicado em 23/12):** a triagem do PCP com uma OP marcada "Necessita serviço de terceiro" sem pedido (5.5); mudar uma estrutura como PCP e ver a Menção da Engenharia chegar (D12); marcar duas pendências da mesma OP em telas diferentes (0.6); Relatórios › Carga do PCP (6.4); a triagem com o chip "O que voltou" (4.4) e uma compra de OP chegando na Logística (4.5, a Menção "Pendência pronta para liberar").
- **Escolhas minhas a confirmar (estão no `PLANO_PCP.md` e no `CLAUDE.md`):** 5.5 em **âmbar** (41 das 53 OPs nessa situação estavam em "Em Espera PCP"); D12: "é do PCP" = perfil com PCP no nome, aviso ao perfil Engenharia (sem ninguém, a quem tem a aba), espera de 45 s; 0.6: quem marcou primeiro vale; 6.4: semana de segunda a domingo, semana em curso fora da média, unidades = a quantidade da OP.
- **Não feito, de propósito:** 5.4 (função de liberar do banco: só se a medição pedir, 2027), 6.5 (prazo de referência para o Comercial: só se pedirem, depois da 6.2), capacidade da 6.4 (precisa de BOX e equipes declarados pela Produção), `liberarOps` único e a divisão do resto do `PCPTab` (7.3: as seis liberações diferem no que acontece em volta), `StatusDaOp.ts` e a chave da linha da BOM (7.2). Também dependem do Matheus: a causa por categoria das devoluções, a amostra da "BOM dobrada" e o checklist de saída (CQ).
- **Teste vizinho:** `teste_pcp_liberar.cjs` passou a usar data relativa (a fixa envelheceu); o resto da suíte do PCP está certo.
- **5.13 (publicado em 23/12):** receber um pedido de verdade e conferir o saldo. Decidir: avaria junto com diferença de quantidade hoje entra o contado.
- **Entrada:** a mensagem unificada é só na tela; o banco ainda devolve códigos diferentes.
- **Revisão de segurança publicada (`928deb49`):** trocar a senha que estava no `index1.html` (segue no histórico público); telas logadas não foram testadas com dado real.

**Do Matheus, de outras frentes (continuam valendo):**

- **PCP já no ar:** olhar no site 2.3, 2.5, 2.6, 3.4, 3.5, 4.2 e a Onda 1 (as escolhas de cada uma estão no `PLANO_PCP.md`); decisões tomadas sem ele nas Ondas 2 a 5 e os motivos de espera da Onda 1 também estão listados lá.
- **Cadastro de itens, carga do Focco de 18/12:** conferir no Focco o NCM do 5276 (veio com `73181500`, de parafuso) e completar o 5103.
- **Financeiro:** cadastrar os cartões e conferir a primeira fatura (regra "no dia do fechamento ou depois cai na seguinte"); cadastrar uma assinatura no cartão e anotar um estorno de verdade; avisar a Bruna e conferir com ela a primeira baixa em vários títulos; falta o emissor (`/configurar-emissor`) e a conferência com o arquivo do banco (C3, meta 04/01).
- **Mercado Livre, Veículos, Serial obrigatório, Almoxarifado (pedir no kit, retiradas):** uso real e as suposições listadas nos planos.
- **Blindagem:** testar um pedido sem cotação; decidir quando apagar as 28 cópias de segurança. **Licitações:** perguntas 9 a 12 da gerente sem resposta. **Bucket privado:** confirmar se as cópias `--fatia=b1` a `b4b` rodaram. **Responsáveis da Logística:** nenhum cadastrado.

**De código:**

- **Almoxarifado:** 4.7 só se o pessoal confirmar a dor, 4.8 só a pedido; faltam 5.8, 5.9, 5.12 e 6.3, 6.5, 6.6 (condicionais); o 6.7 tem nove partes feitas.
- **Uma sessão por vez no `PCPTab`, `OpPendencias*`, `ConfigurarOp`, `OpItens` e `AlmoxarifadoTab`** (há outra sessão no Almoxarifado, worktree `almox-onda2d`).
- **UX** (`PLANO_UX_FLUXO_TRABALHO.md`): continua pelo `/ux-fluxo`, de madrugada. `PLANO_LICITACOES_CONTRATOS.md` fica sem versionar **de propósito**.

## 3. Próximo passo exato (arquivo ou comando)

**Nota de serviço (P5): a tela já está no ar e o Matheus já autorizou o banco (24/12, "Publicar e aplicar"). Falta, com ele na frente do computador para confirmar,** aplicar `supabase/sql/financeiro_titulos_nfse.sql` (migração `financeiro_titulos_nfse`), rodar `npm run tipos-banco`, `conferir` e o `/saude-banco`. Quem estiver com a aba aberta desde antes precisa atualizar a página.

**Comercial, Onda 2:** publicada e com o gatilho no banco; nada a fazer no código. Ondas 3 a 8 só com pedido.

**Antes de tudo, visual:** esperar o retorno do Matheus olhando o site. Se apontar uma tela, mexer nela (estilos em `src/design.css`; cores por setor em `src/DashboardTab.tsx`, `COR_DA_TELA`) e atualizar o manual do setor no mesmo commit.
0000. **Emissor: funções no ar (24/12), rotina sem agendar.** Falta o Matheus: conta no emissor, certificado no painel dele, segredos no Supabase (URLs terminando em `/v2`), ligar recebimento e ciência; depois agendar (`cron.schedule` comentado nos `_rotina.sql`). CT-e e NFS-e recebidas construídas e aplicadas no banco (seção 2).
000. **Primeiro passo ao voltar:** nada pendente do emissor do nosso lado; no primeiro contato real, conferir os campos de CT-e e NFS-e (foram construídos pela documentação). Push só com OK dele. Os relatórios do Focco vão para `MODULO_FISCAL/CARGA_FOCCO/`.
00. **Fluxo de caixa (R4) publicado:** falta o uso real (informar o saldo das duas contas e conferir os números com o Financeiro). Não há próxima fatia do financeiro aprovada.
0. **Fiscal/emissor:** as telas e o banco já estão no ar (push de 24/12). Quando a conta do emissor existir: criar os segredos, publicar as duas funções, ligar UMA empresa em teste e mandar o corpo de exemplo da documentação do emissor pela tela Emissão de teste (é o primeiro contato real: o contrato de resposta do emissor foi montado pela documentação pública, ainda não foi visto de verdade). A seguir, com as respostas da Audicon, montar o corpo a partir de uma OP (próxima fatia da F3).
1. O que as sessões commitaram está publicado (push de 24/12). Se `gh run list --branch main --limit 3` mostrar Deploy ou Verificação **vermelhos**, ver o erro com `gh run view <id> --log-failed` antes de qualquer coisa; a próxima publicação continua precisando do OK do Matheus (regra 2).
2. Se alguém reclamar de lentidão ou de tela quebrada depois do push, rodar o `/saude-banco` (parte B).
3. **7.4:** publicado; nada a fazer no código.
4. PCP: o que sobra do plano só entra com pedido (5.4, 6.5, capacidade da 6.4). Almoxarifado, Financeiro e o resto: pela ordem dos planos (`PLANO_ALMOXARIFADO.md`, `MODULO_FISCAL/`).
5. Limpar o worktree quando o Matheus confirmar que não há mais o que fazer nele: soltar a junção do `node_modules` com `[System.IO.Directory]::Delete('<worktree>\node_modules')` (**nunca** `Remove-Item -Recurse`), `git worktree remove` e apagar o ramo.

## 4. Alertas de banco / deploy

- **24/12, P5: nada aplicado no banco (tela já publicada).** A migração `financeiro_titulos_nfse` (tabela `financeiro_notas_servico`, funções e remendos em quatro funções das contas a pagar) pode ser aplicada a qualquer momento, com o Matheus confirmando. Em 24/12 não havia nota de serviço guardada no banco.
- **24/12: aplicadas `financeiro_carga_focco` e `financeiro_aviso_diario`** (só estruturas e funções novas; `calendario_alvos` por remendo de texto). **Aplicado também `emissor_recebidas_cte_nfse`** (CT-e/NFS-e: 4 colunas, 2 funções só do servidor, 6 funções remendadas, 2 políticas). Os ensaios gastaram números de TP e TR (os próximos saltam).
- **Comercial, Onda 2:** migração `comercial_avisos_de_venda` **APLICADA em 24/12** (duas funções sem acesso de fora e o gatilho `oples_avisar_venda` em `oples`; conferido: corpo igual ao do repositório, nenhum aviso nem OP de teste criados, sem timeout). Desfazer: `supabase/sql/comercial_avisos_de_venda_reverter.sql`. Os tipos do banco não mudam com ela.
- **Banco (24/12, fluxo de caixa): migrações `financeiro_fluxo_r4` e `financeiro_fluxo_r4_nota_de_ata` APLICADAS antes do push do código** (24/12): duas tabelas novas vazias (`financeiro_fluxo_saldos` e `financeiro_fluxo_config`, uma linha com o prazo de 30 dias) e as funções `financeiro_fluxo_ler`/`_gravar`; nada de dado existente mexido; saúde do banco normal depois. Desfazer: `supabase/sql/financeiro_fluxo_r4_reverter.sql` (para se houver saldo informado).
- **Banco (24/12, borderô): migração `financeiro_receber_r3_bordero` APLICADA antes do push** (tabelas `financeiro_borderos` e `financeiro_bordero_itens`, coluna `financeiro_receber.bordero_id`, funções `financeiro_bordero_ler`/`_gravar`, e as funções `financeiro_receber_ler`/`_gravar` ganharam o borderô). Desfazer: `supabase/sql/financeiro_receber_r3_reverter.sql`, só antes de o Financeiro usar.
- **Banco (23/12, emissor F1 a F3): SEIS migrações aplicadas, todas com tabelas vazias e nenhuma empresa ligada** (`emissor_recebidas` e `emissor_recebidas_ajustes_revisao`, `emissor_certificado_f2`, `emissor_emissao_f3`, `emissor_emissao_f3_devolver_tentativa` e `emissor_emissao_f3_revisao`): tabelas `emissor_empresas`, `emissor_documentos`, `emissor_documentos_xml`, `emissor_rodadas`, `emissor_rotina_segredo`, `fiscal_emissoes` e `fiscal_emissoes_valores`; funções `emissor_*` e `fiscal_emissao_*` (as de servidor só para `service_role`); `calendario_eventos_base` e `calendario_alvos` ganharam o ramo do certificado (**remendo de texto**: nunca recrie essas funções do zero). Saúde do banco conferida depois delas (CPU normal, sem timeout; o ensaio do Calendário antes e depois, em F2, deu o mesmo tempo: ~54 ms). **Nenhuma rotina agendada**: os `cron.schedule` estão comentados.
- **Deploy (24/12, emissor):** telas publicadas e, à tarde, **as duas funções de servidor `emissor-recebidas` e `emissor-emitir` implantadas** (pela Supabase CLI, com a confirmação dele no terminal; `emissor-emitir` com `--no-verify-jwt`). Sem segredos, não fazem nada.
- **Banco (23/12, PCP 0.6): aplicada a migração `pcp_pendencia_marcar`** (função `op_pendencia_marcar`, security definer, só quem entrou executa; nenhuma tabela, nenhuma OP mexida). `npm run tipos-banco` rodado (só `tipos.op.ts` mudou de conteúdo; as outras fatias aparecem alteradas só pela quebra de linha e foram desfeitas). **O código que a usa foi publicado em 23/12**; quem tiver a aba aberta de antes segue gravando do jeito antigo até atualizar a página. Desfazer: `supabase/sql/pcp_pendencia_marcar_reverter.sql`, **só depois de voltar o código**.
- **Banco (23/12, PCP 5.5, D12, 6.4, 7.x):** nada mudou; só leem o que o PCP já lia e a D12 grava em `mencoes` (como o aviso do pedido de desenvolvimento).
- **Deploy:** em 23/12 a `main` andou várias vezes (esta sessão publicou até `cf12c70d`; outra publicou depois, até `afb7360d`); conferir `gh run list`. **Outras sessões publicam em paralelo** (já aconteceu hoje, quatro commits): antes do push, `git fetch` e juntar; outro push cancela o deploy em andamento e leva os meus commits junto.
- **Mudanças de banco ainda em vigor, desfazer só com o código de volta:** estorno e assinaturas (23/12, duas migrações, `cartoes_estorno_assinatura*_reverter.sql`), coluna `op_devolucoes.itens` (3.5), `oples.bom_estrutura` (3.4), Mercado Livre (17/12), cartões C1 e C2, veículos, sobra de OP, estoque protegido (16/12: saldo e extrato só pela função do banco), medição do PCP (`oples.pcp_*`), `op_puxar_para_o_pcp` e categorias novas em `op_devolucoes`. Cada uma tem o `_reverter.sql` ao lado em `supabase/sql/`.
- **`apply_migration` pede confirmação e ela vence em 10 minutos:** se voltar "expired", nada foi aplicado; ler o banco antes de repetir. **`npm run tipos-banco` no Windows** marca fatias como alteradas só pela quebra de linha: `git diff --stat` e desfazer as que não mudaram de conteúdo.
- **Prazo:** "Registrar como já pago" (Financeiro) vale até **31/01/2027** (estendido em 24/12 com o OK do Matheus; era 31/12; migração `financeiro_pagos_fora_ate_31jan`, só a data). Em 24/12 havia **92 contas a pagar vencidas em aberto** (R$ 111 mil, ACN). A numeração dos títulos salta de TP-00319 para perto de TP-00345 (ensaios desfeitos gastaram números).
- **Testes de tela:** só com `SEM_BANCO=1` em horário de uso (em 16/12 os navegadores de teste somaram picos de pedidos); a suíte do PCP leva ~35 minutos em série e **não se edita `src/` enquanto ela roda** (o servidor de desenvolvimento recarrega e o resultado engana).
