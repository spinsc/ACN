# Plano: segurança do banco (o que resta da Etapa 17)

Saiu do plano de UX e fluxo, encerrado em 24/12/2026. A história inteira (ondas 1 a 5b e 4e, o que cada uma fechou, os ensaios e como desfazer) está em [PLANO_UX_FLUXO_TRABALHO.md](PLANOS%20CONCLUIDOS/PLANO_UX_FLUXO_TRABALHO.md), seção "Etapa 17". As regras que valem para tabela, função e arquivo novos estão no `CLAUDE.md`, seção "Banco".

**Onde estamos (24/12/2026):** ninguém lê nem grava sem entrar (os dois portais do cliente passam por quatro funções próprias); RH, comissões, dinheiro dos centros de custo, chat, menções, cards do CRM e das Licitações, frete, configurações, plataformas de licitação e avisos do sistema já têm regra própria. **125 tabelas ainda aceitam leitura e gravação de qualquer pessoa que entrou.** A tela esconde, o banco não confere.

## O que falta

| # | O que | Depende de |
|---|---|---|
| 1 | Separar por aba o pedido de compra e os filhos dele (anexos, histórico, aprovações, faturamento) | decisão do Matheus: as pessoas ativas quase todas têm a Logística, que lê e grava o pedido no recebimento; a separação protegeria de poucos |
| 2 | O resto do Comercial (`crm_historico`, `crm_vendas`, `crm_estagios_funil`, `licitacao_documentos`, `licitacao_pedidos`), `clientes`, `cotacoes_precos` e `cotacoes_propostas` | decisão setor a setor; quem lê fora da aba precisa de uma visão só com o básico |
| 3 | As tabelas operacionais (OP, almoxarifado, produção, SAC, estrutura de instalação) | idem |
| 4 | Conferir se a recuperação a qualquer momento (PITR) está ligada no Supabase (Database › Backups). A cópia diária de 7 dias está incluída no plano | o Matheus, no painel |

**Antes de separar qualquer tabela:** contar quantas pessoas ativas têm as abas dela (se quase todas têm, a separação não protege ninguém), rodar `supabase/sql/ensaio_de_custo.sql` e o ensaio com o crachá de cada pessoa (modelo: `supabase/sql/etapa17_ensaio_onda4e.sql`), e `/saude-banco` depois.

O que tem plano próprio: arquivos antigos ainda públicos (`PLANO_BUCKET_PRIVADO.md`) e a caixa "Ver valores" (`PLANO_VER_VALORES_NO_BANCO.md`).
