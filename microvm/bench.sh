#!/usr/bin/env bash
# Mesure N démarrages séquentiels : userspace prêt, SSH prêt, RSS de l'hôte.
set -euo pipefail

cd "$(dirname "$0")"

N="${1:-5}"
case "$N" in
  ''|*[!0-9]*) echo "usage: $0 [nombre de démarrages]" >&2; exit 2 ;;
esac

ID=249
ROWS=""

for run in $(seq 1 "$N"); do
  if ! out=$(./up.sh "$ID"); then
    echo "échec au démarrage $run" >&2
    break
  fi
  ready=$(printf '%s\n' "$out" | sed -n 's/.*prête en \([0-9]*\) ms.*/\1/p')
  ssh_ms=$(printf '%s\n' "$out" | sed -n 's/.*SSH : \([0-9]*\) ms.*/\1/p')
  rss=$(ps -o rss= -p "$(cat "run/fc-$ID.pid")" 2>/dev/null | tr -d ' ' || true)
  rss=${rss:-0}
  echo "run=$run ready_ms=$ready ssh_ms=$ssh_ms rss_kb=$rss"
  ROWS+="$ready $ssh_ms $rss"$'\n'
  ./down.sh "$ID" >/dev/null
  sleep 0.2
done

printf '%s' "$ROWS" | awk '
  NF == 3 {
    n++
    r += $1; s += $2; m += $3
    if (n == 1 || $1 < rmin) rmin = $1
    if (n == 1 || $1 > rmax) rmax = $1
    if (n == 1 || $2 < smin) smin = $2
    if (n == 1 || $2 > smax) smax = $2
  }
  END {
    if (n == 0) exit 1
    printf "n=%d  ready min/avg/max = %d/%d/%d ms  ssh min/avg/max = %d/%d/%d ms  rss avg = %d KiB\n",
      n, rmin, r / n, rmax, smin, s / n, smax, m / n
  }
'
