# Inventário: etapa 0 (base)

Feito sobre `origin/main` 1658f426. Nenhuma tela muda, então não há função a levar. O que já existia e foi tocado:

| função | onde estava | o que mudou | conferência |
|---|---|---|---|
| Clicar fora fecha a janela, com a pergunta de salvar | `JanelaFecharFora.ts` | nada para as janelas; a mesma conta de "o que mudou" passou a valer também para o detalhe ao lado da lista (`.acn-vn-detalhe`), que nenhuma tela usa ainda | `teste_janela_fechar_fora_regras.mjs` (antes 12, depois 12) e `teste_janela_fechar_fora.cjs` (antes 36, depois 36) |
| Folhas de estilo do sistema | `main.tsx` | entra `visual-novo.css` entre `design.css` e `responsivo.css`; toda regra dele exige uma classe `acn-vn*` | `teste_pecas.cjs`, na vitrine |

**Diferenças que a `travas.cjs` aponta:** `podeSairDoDetalhe(` (0 → 5) e `temAlteracao(` (2 → 4) são a pergunta de "não salvo", não permissão nem consulta. Nenhuma consulta, gravação ou permissão mudou.
