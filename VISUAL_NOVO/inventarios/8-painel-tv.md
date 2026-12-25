# Inventário: etapa 8, Painel TV

**Só desta tela:** `PainelProducaoTV.tsx`.
**Compartilhados que ela edita:** nenhum.
**Telas em que aparece:** Painel TV (menu Produção).

Feito sobre `origin/main` 693bd493. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/PainelProducaoTV.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'fullscreenchange' | PainelProducaoTV.tsx:66 | sempre | PainelProducaoTV.tsx:73 |
| mensagem | 'O navegador não permitiu a tela cheia: ' + (err?.message \|\| err) | PainelProducaoTV.tsx:83 | sempre | PainelProducaoTV.tsx:90 |
| chega de fora | 'mousemove' | PainelProducaoTV.tsx:101 | sempre | PainelProducaoTV.tsx:108 |
| chega de fora | 'release' | PainelProducaoTV.tsx:124 | sempre | PainelProducaoTV.tsx:131 |
| chega de fora | 'visibilitychange' | PainelProducaoTV.tsx:130 | sempre | PainelProducaoTV.tsx:137 |
| chega de fora | 'pointerdown' | PainelProducaoTV.tsx:132 | sempre | PainelProducaoTV.tsx:139 |
| atualização periódica | setInterval(carregar, SEG_REFRESH * 1000) | PainelProducaoTV.tsx:155 | sempre | PainelProducaoTV.tsx:164 |
| atualização periódica | setInterval(() => { const faltam = Math.ceil((alvo - Date.now()) / 1000); if (faltam > 0) { setRestante(falta… | PainelProducaoTV.tsx:173 | sempre | PainelProducaoTV.tsx:182 |
| botão ou clique | div: 🏭 Painel de Produção ( ) próxima em s ( ) ⏸ Alternando ( s) ▶ Alternar a cada 30s ⛶ Tela cheia ativa 🔆… | PainelProducaoTV.tsx:199 | sempre | PainelProducaoTV.tsx:211 |
| botão ou clique | button: ( ) [onClick={() => { setAtiva(l.id); setRodando(false); }}] | PainelProducaoTV.tsx:230 | NÃO (telaCheia) | PainelProducaoTV.tsx:225 |
| botão ou clique | button: ⏸ Alternando ( s) ▶ Alternar a cada 30s [onClick={() => setRodando(r => !r)}] | PainelProducaoTV.tsx:238 | NÃO (telaCheia) | PainelProducaoTV.tsx:225 |
| botão ou clique | button: ⛶ Tela cheia [onClick={entrarTelaCheia}] | PainelProducaoTV.tsx:245 | NÃO (telaCheia) | PainelProducaoTV.tsx:230 |

O que a ferramenta não lista e também foi conferido: as três listas com a contagem, 12 linhas no máximo e o "+ N nesta lista", origem (sem "origem ?" na TV), serralheria, equipe ou responsável, "Sem responsável", dias de atraso, seta do mouse que some em 3 s, clique que sai da tela cheia, tela sempre ligada, o pé com a hora da leitura.

## O que mudou (nada saiu)

| Antes | Agora |
|---|---|
| Cores e tamanhos fixos no código | em `visual-novo-tv.css`; a letra cresce com a tela e as 12 linhas cabem sem rolar |
| Emojis | os ícones do sistema |
| Leitura recusada aparecia como "Nada nesta lista" | faixa vermelha dizendo que não leu, com a última leitura na tela |
| Celular: linha cortada | linha em dois andares |
| Etapa como no banco ("Em Producao"); "1 dias" | com o nome de tela ("Em produção"); "1 dia" |

## Consultas, gravações e permissões

A mesma consulta, com a mesma lista de colunas e etapas; a tela não grava nada.
