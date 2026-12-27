# ESTADO ATUAL DO PROJETO — ACN Sinal Verde

> **Passagem de turno da última sessão. Atualizado em 27/12/2026.** Reescrito ao fim de cada sessão pela skill `encerrar-sessao`, sempre nestas 4 seções. É uma **foto da data acima**: se ela estiver velha, confira com `git log` e `git status`. Se este arquivo e o `CLAUDE.md` se contradisserem, **vale o `CLAUDE.md`**. O histórico anterior está no git e nos planos.
> Antes de começar: `MAPA_SISTEMA.md` (onde está cada assunto) e `ARMADILHAS_E_SOLUCOES.md` (erros que já custaram tempo).

## 1. Concluído (com hash do commit)

Tudo abaixo está **publicado** (Deploy e Verificação verdes em `c23bef9c`). **Nada disso foi usado com dado real ainda.**

- **Roteiro de montagem R2** (`b530d8f7`, `c23bef9c`): na Adaptação e na Instalação do Telecom a OP mostra o roteiro do carro, a equipe marca cada etapa e, ao concluir, o sistema diz quantas faltam (sem travar). Manuais dos dois setores atualizados.
- **Roteiro de montagem R1** (`501b4a61`, `cdb3a5ca`; plano `a7ccd161`): em Engenharia › Estruturas, a Engenharia escreve as etapas de cada item em cada carro.
- **Locação de rádios L1 a L4** (`9d71f202`, `c521ea36`, `8db156f0`, `34e28459`) e a locação em linha própria no "Por empresa" (`2c8ee888`).
- **Visual novo, passada final: todas as etapas feitas** (`30fde960`, outra sessão).
- **Comercial:** o card vai sozinho a Faturado quando a última OP é entregue (`786a8568`); cards repetidos e etapa errada acertados (`8ea7187f`, `453ad6d3`); o campo NFS-e que não gravava (`40b10efa`) e o manual (`89a2737b`). Há um roteiro de uso real do Comercial em Claude Docs, na conta do Matheus.

## 2. Em aberto / Pendências

**Roteiro de montagem (`PLANO_ROTEIRO_MONTAGEM.md`)**
- **R3 (quem monta sugere) e R4 (previsto × real) esperam o uso** — decisão do Matheus em 27/12. Falta a Engenharia escrever o primeiro roteiro.
- Do Matheus, confirmar: o tempo previsto não se multiplica pela quantidade do item; a etapa só se marca com a produção iniciada.

**Aviso combinado em 24/12:** quando não houver mais nada de código e só restar o que é do Matheus, dizer: **"tudo da minha parte terminou, só faltam as suas pendências"**, com a lista.

**Do Matheus: financeiro e fiscal**
- Começar a usar: carga do Focco, fretes e notas de serviço de novembro, cartões (conferir a primeira fatura), saldo das duas contas, ligar os produtos das notas aos itens, guardar os XMLs das notas emitidas, marcar os fornecedores em "Centros por fornecedor", fechar um mês, comparar um mês do "Por empresa" com número conhecido.
- Marcar quem vê saldos e extratos; configurar o e-mail do sistema (Admin › Config. Email, vazio: nenhum e-mail sai) e o e-mail dos fornecedores.
- **Emissor:** quando estiver pronto, `/configurar-emissor` (conta, certificado no painel do emissor, segredos no Supabase, ligar, agendar). Regras fiscais e regime da DETECH dependem da Audicon.
- Locação: a primeira cobrança sai em 01/01/2027; confirmar que o aviso de reajuste para 15 dias depois do aniversário se ninguém informar o valor.

**Do Matheus: outras frentes (uso real no site e suposições nos planos)**
- Comercial (o plano não tem mais nada a construir): usar as telas depois do recesso com o roteiro (mudar/desistir, Nova OP ao ganhar, "Liberar Fiscal", o card indo sozinho a Faturado); o Fiscal dizer de qual empresa saíram as 9 notas, e então corrigir o "Quem fatura" só das confirmadas; confirmar a empresa da D0847.2612; o Comercial conferir o valor da OP 1592 e os 18 cards em Empenhado sem OP; D6 e D9 (conversa com o pessoal).
- PCP: olhar no site o que foi publicado em 23 e 24/12; checklist de saída (CQ) e causa por categoria das devoluções.
- Segurança: uso real das ondas 6a a 6e; conferir o PITR em Database › Backups; trocar a senha que estava no `index1.html`; testar um pedido sem cotação; decidir as 28 cópias de segurança; confirmar se as cópias do bucket privado (`--fatia=b1` a `b4b`) rodaram.
- Almoxarifado, Mercado Livre, Veículos, Serial obrigatório, Serviços de terceiros: uso real.
- Licitações: perguntas 9 a 12 da gerente. Cadastro de itens: NCM do 5276 e completar o 5103. Logística sem responsáveis cadastrados.

**De código (só com pedido)**
- Almoxarifado: 4.7 e 4.8; 5.8, 5.9, 5.12 e 6.3, 6.5, 6.6. PCP: 5.4, 6.5, capacidade da 6.4. Uma sessão por vez no `PCPTab`, `OpPendencias*`, `ConfigurarOp`, `OpItens` e `AlmoxarifadoTab`.
- Não conferido nesta sessão: se `teste_radio_sem_veiculo_regras.mjs` ainda tem a conferência antiga que falhava, e se o topo ainda corta o nome da tela a 960 px.

`PLANO_LICITACOES_CONTRATOS.md` fica sem versionar **de propósito**; `nul` é arquivo perdido, não versionar.

## 3. Próximo passo exato (arquivo ou comando)

1. `git fetch` e `gh run list --branch main --limit 3`: se Deploy ou Verificação estiverem vermelhos, `gh run view <id> --log-failed` antes de qualquer coisa. Publicar continua precisando do OK do Matheus.
2. Roteiro: quando o Matheus trouxer retorno do uso, ler `PLANO_ROTEIRO_MONTAGEM.md` (seções 4 e 8). R3 = botão de sugerir em `src/RoteiroDaOpTela.tsx` com Menção à Engenharia; banco só por função nova (padrão `supabase/sql/roteiro_r2.sql`).
3. Reclamação de lentidão ou tela quebrada: `/saude-banco`, parte B.
4. Financeiro e fiscal: não há próxima fatia aprovada. Emissor só com `/configurar-emissor`.

## 4. Alertas de banco / deploy

- **27/12, Comercial:** gatilho `oples_card_vai_a_faturado` APLICADO (se um card "sumiu" do Empenhado, a última OP dele foi entregue; desfazer pelo `comercial_card_vai_a_faturado_reverter.sql`). Dados acertados no banco, com o antes no `audit_log`: lotes `cards-etapa-errada-2026-12-27`, `duplicada-d0000-e-pcsc-2026-12-27` (a OP D0000.0926 ficou excluída), `valor-lido-errado-a1774-2026-12-27`, `empenhado-entregue-2026-12-27` e `cards-repetidos-2026-12-27`.
- **27/12, roteiro:** `roteiro_r1.sql` e `roteiro_r2.sql` APLICADOS (tabelas `roteiro_etapas` e `roteiro_marcas`, vazias; funções `roteiro_gravar`, `roteiro_marcar`, `roteiro_marcas_da_op`; fotos em `roteiros/` só a Engenharia envia). Desfazer: os `_reverter.sql` (as tabelas ficam).
- **Locação:** a rotina `locacao-cobrar` roda dia 1 às 6h (Brasília), a primeira em 01/01/2027.
- **Lista vazia sem erro, "não salva" ou exclusão recusada para quem não é Admin:** é a segurança por aba (ondas 6a a 6e, 25/12). Formação de preços "sumida" é de outro setor. Desfazer: os `_reverter.sql`.
- **Funções alteradas por remendo de texto, nunca recriar do zero:** `calendario_eventos_base`, `calendario_alvos`, `calendario_eventos_base_1` e `centro_aviso_saldo`.
- **`crm_historico` precisa continuar com UPDATE para CRM e Telecom** (gatilho `crm_historico_junta_etapa`).
- **Desfazer só com o código voltando antes:** `comercial_data_prometida`, `comercial_cancelamento`, `pcp_pendencia_marcar`, `bom_estrutura`, `op_devolucoes.itens`, estoque protegido.
- **P5 (notas de serviço) foi aplicada pela CLI:** não aparece na lista de migrações do Supabase.
- **Emissor:** as duas funções de servidor estão implantadas, sem segredos e sem rotina agendada.
- **Prazo:** "Registrar como já pago" (Financeiro) vale até 31/01/2027.
- **Trabalho:** a confirmação do `apply_migration` vence em 10 minutos; `npm run tipos-banco` marca outras fatias só pela quebra de linha (desfazer as sem mudança de conteúdo); o envio para o GitHub roda conferência e build (até ~8 min); outras sessões publicam em paralelo (`git fetch` e juntar antes); testes de tela só com `SEM_BANCO=1` em horário de uso.
