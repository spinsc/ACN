# Inventário: etapa 8, Painel TV

**Só desta tela:** `PainelProducaoTV.tsx`.
**Compartilhados que ela edita:** nenhum.
**Telas em que aparece:** Painel TV (menu Produção).

Feito sobre `origin/main` 693bd493. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/PainelProducaoTV.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'fullscreenchange' | PainelProducaoTV.tsx:66 | sempre |  |
| mensagem | 'O navegador não permitiu a tela cheia: ' + (err?.message \|\| err) | PainelProducaoTV.tsx:83 | sempre |  |
| chega de fora | 'mousemove' | PainelProducaoTV.tsx:101 | sempre |  |
| chega de fora | 'release' | PainelProducaoTV.tsx:124 | sempre |  |
| chega de fora | 'visibilitychange' | PainelProducaoTV.tsx:130 | sempre |  |
| chega de fora | 'pointerdown' | PainelProducaoTV.tsx:132 | sempre |  |
| atualização periódica | setInterval(carregar, SEG_REFRESH * 1000) | PainelProducaoTV.tsx:155 | sempre |  |
| atualização periódica | setInterval(() => { const faltam = Math.ceil((alvo - Date.now()) / 1000); if (faltam > 0) { setRestante(falta… | PainelProducaoTV.tsx:173 | sempre |  |
| botão ou clique | div: 🏭 Painel de Produção ( ) próxima em s ( ) ⏸ Alternando ( s) ▶ Alternar a cada 30s ⛶ Tela cheia ativa 🔆… | PainelProducaoTV.tsx:199 | sempre |  |
| botão ou clique | button: ( ) [onClick={() => { setAtiva(l.id); setRodando(false); }}] | PainelProducaoTV.tsx:230 | NÃO (telaCheia) |  |
| botão ou clique | button: ⏸ Alternando ( s) ▶ Alternar a cada 30s [onClick={() => setRodando(r => !r)}] | PainelProducaoTV.tsx:238 | NÃO (telaCheia) |  |
| botão ou clique | button: ⛶ Tela cheia [onClick={entrarTelaCheia}] | PainelProducaoTV.tsx:245 | NÃO (telaCheia) |  |

