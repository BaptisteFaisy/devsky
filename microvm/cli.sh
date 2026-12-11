#!/usr/bin/env bash
# CLI du banc microVM Firecracker (R630 uniquement) : démarre, arrête et liste.
set -euo pipefail

# Suit un éventuel lien symbolique (/usr/local/bin/devsky-microvm) avant de
# chercher up.sh, down.sh et run/ à côté du script réel.
SELF=$(readlink -f "$0")
cd "$(dirname "$SELF")"

usage() {
  cat <<'EOF'
usage: ./cli.sh <commande>

  start [id]    démarre une microVM 30 vCPU / 15 GiB (id 0 ou 1, max 2)
  stop [id|all] arrête une microVM (défaut : all)
  status        état des microVM du banc
  ssh [id]      ouvre un shell SSH dans la microVM (défaut : 0)

Le banc est limité au R630 (hôte « debian ») : ./up.sh refuse tout autre hôte.
EOF
}

vm_status() {
  local id="$1" pidfile="run/fc-$id.pid" pid vcpu mem
  [ -f "$pidfile" ] || return 1
  pid=$(cat "$pidfile" 2>/dev/null || true)
  if [ -z "$pid" ] || ! kill -0 "$pid" 2>/dev/null; then
    printf 'vm%s  arrêtée\n' "$id"
    return 0
  fi
  vcpu=$(sed -n 's/.*"vcpu_count": *\([0-9]*\).*/\1/p' "run/fc-$id.json" 2>/dev/null || true)
  mem=$(sed -n 's/.*"mem_size_mib": *\([0-9]*\).*/\1/p' "run/fc-$id.json" 2>/dev/null || true)
  printf 'vm%s  en marche  pid=%s  %s vCPU  %s MiB  ip=172.16.%s.2\n' \
    "$id" "$pid" "${vcpu:-?}" "${mem:-?}" "$id"
}

cmd="${1:-}"
case "$cmd" in
  start)
    id="${2:-0}"
    case "$id" in ''|*[!0-9]*) echo "id invalide : $id" >&2; exit 2 ;; esac
    ./up.sh "$id"
    ;;
  stop)
    ./down.sh "${2:-all}"
    ;;
  status)
    found=0
    for f in run/fc-*.pid; do
      [ -f "$f" ] || continue
      id=${f##*/fc-}
      id=${id%.pid}
      vm_status "$id"
      found=1
    done
    [ "$found" -eq 1 ] || echo "aucune microVM dans ce banc (max 2, R630 uniquement)"
    ;;
  ssh)
    id="${2:-0}"
    case "$id" in ''|*[!0-9]*) echo "id invalide : $id" >&2; exit 2 ;; esac
    exec ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
      -i build/id_ed25519 "devsky@172.16.$id.2"
    ;;
  ''|-h|--help|help)
    usage
    ;;
  *)
    echo "commande inconnue : $cmd" >&2
    usage >&2
    exit 2
    ;;
esac
