---
name: ux-fluxo
description: Consultar ou ajustar o que veio do plano de UX e fluxo de trabalho da ACN, JÁ ENCERRADO em 24/12/2026 (PLANOS CONCLUIDOS/PLANO_UX_FLUXO_TRABALHO.md) — do PV à entrega, painel "onde está agora", nomes das etapas, design system, senhas e acesso ao banco. Use quando o usuário pedir para retomar esse plano ou digitar /ux-fluxo. Mudança de aparência é do /visual-novo.
---

# Plano de UX e fluxo de trabalho (encerrado)

**Encerrado em 24/12/2026, a pedido do Matheus. Não há próxima etapa, nem rotina da noite.** O arquivo `PLANOS CONCLUIDOS/PLANO_UX_FLUXO_TRABALHO.md` guarda o que foi decidido e feito; comece pela seção "Encerramento".

Se o usuário digitar `/ux-fluxo`:

1. Diga que o plano acabou e para onde foi cada coisa:
   - **aparência, tela a tela e modo escuro:** `/visual-novo` (`PLANO_VISUAL_NOVO.md`);
   - **separar o banco por aba:** `PLANO_SEGURANCA_BANCO.md` (só começa com a decisão do Matheus);
   - **o que depende de pessoas** (percentual dos serralheiros, orçamento dos centros de custo, datas de duas OPs, fichas de veículo): a lista está no "Encerramento".
2. **Ajuste no que o plano entregou:** ache a seção no arquivo antes de mexer (ele explica o porquê de cada regra), siga o `CLAUDE.md` (testes, `npm run conferir`, `npx vite build`, push só com o OK) e registre o ajuste numa seção "Ajuste de <data>", no fim do arquivo, no mesmo commit.
3. **Nunca reabra como etapa** o que está marcado como suposição "a confirmar": é só o caminho escolhido na falta de resposta. Muda se o Matheus pedir.
