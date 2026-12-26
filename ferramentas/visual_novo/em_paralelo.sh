#!/bin/sh
# Roda vários testes ao mesmo tempo (no máximo 5 por vez é o que a máquina aguenta) e resume cada um:
#   SEM_BANCO=1 BASE=… NODE_PATH=… sh ferramentas/visual_novo/em_paralelo.sh <teste.cjs> [outro.cjs …]     LINHAS=8 linhas do fim de cada um
D=$(mktemp -d)
for t in "$@"; do ( timeout 500 node "$t" > "$D/$(basename "$t").log" 2>&1; echo "saída $?" >> "$D/$(basename "$t").log" ) & done
wait
for x in "$D"/*.log; do echo "== $(basename "$x")  (ok: $(grep -c '^ok' "$x"))"; grep -vE '^(ok|OK)' "$x" | tail -"${LINHAS:-8}" | cut -c1-400; done
