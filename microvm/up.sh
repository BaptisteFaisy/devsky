#!/usr/bin/env bash
# Démarre une microVM Firecracker et attend qu'OpenSSH réponde.
set -euo pipefail

cd "$(dirname "$0")"

# Banc R630 uniquement : aucune microVM sur la machine de travail MS.
HOST="${MICROVM_HOST:-debian}"
if [ "$(uname -n)" != "$HOST" ]; then
  echo "microVM: hôte $(uname -n) refusé (banc R630 uniquement, attendu $HOST)" >&2
  exit 2
fi

ID="${1:-0}"
case "$ID" in
  ''|*[!0-9]*) echo "usage: $0 [id 0-250]" >&2; exit 2 ;;
esac
[ "$ID" -le 250 ] || { echo "id trop grand (max 250)" >&2; exit 2; }

VCPUS="${VCPUS:-30}"
MEM_MIB="${MEM_MIB:-15360}"
case "$VCPUS" in ''|*[!0-9]*) echo "VCPUS invalide" >&2; exit 2 ;; esac
case "$MEM_MIB" in ''|*[!0-9]*) echo "MEM_MIB invalide" >&2; exit 2 ;; esac
[ "$VCPUS" -ge 1 ] && [ "$VCPUS" -le 32 ] || { echo "VCPUS doit être entre 1 et 32" >&2; exit 2; }
[ "$MEM_MIB" -ge 128 ] || { echo "MEM_MIB doit être au moins 128" >&2; exit 2; }

BUILD=build
RUN=run
FC="$BUILD/firecracker/firecracker"
KERNEL="$BUILD/vmlinux"
IMAGE="$BUILD/rootfs.ext4"
KEY="${MICROVM_SSH_KEY:-$BUILD/id_ed25519}"

for file in "$FC" "$KERNEL" "$IMAGE" "$KEY"; do
  [ -e "$file" ] || { echo "manque $file : lance ./build.sh" >&2; exit 1; }
done
mkdir -p "$RUN"

TAP="fc-tap$ID"
IP="172.16.$ID.2"
GW="172.16.$ID.1"
MAC=$(printf 'AA:FC:00:00:%02X:01' "$ID")
CFG="$RUN/fc-$ID.json"
LOG="$RUN/serial-$ID.log"
PIDFILE="$RUN/fc-$ID.pid"
DISK="$RUN/rootfs-$ID.ext4"

if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
  echo "microVM $ID déjà en marche (pid $(cat "$PIDFILE"))" >&2
  exit 1
fi

MAX_VMS="${MAX_VMS:-2}"
case "$MAX_VMS" in ''|*[!0-9]*) echo "MAX_VMS invalide" >&2; exit 2 ;; esac
[ "$MAX_VMS" -ge 1 ] && [ "$MAX_VMS" -le 250 ] || { echo "MAX_VMS doit être entre 1 et 250" >&2; exit 2; }
command -v flock >/dev/null 2>&1 || { echo "flock manquant" >&2; exit 1; }

# Sérialise le comptage et le lancement : deux départs simultanés ne peuvent
# pas dépasser la limite de VMs en marche.
exec 9>"$RUN/.start.lock"
flock 9
active=0
for file in "$RUN"/fc-*.pid; do
  [ -f "$file" ] || continue
  pid=$(cat "$file" 2>/dev/null || true)
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    active=$((active + 1))
  fi
done
if [ "$active" -ge "$MAX_VMS" ]; then
  echo "limite de $MAX_VMS microVM en marche atteinte" >&2
  exit 1
fi

T0=$(date +%s%N)
sudo ip tuntap add dev "$TAP" mode tap user "$(id -un)" 2>/dev/null || true
sudo ip addr add "$GW/24" dev "$TAP" 2>/dev/null || true
sudo ip link set "$TAP" up

# Chaque microVM reçoit une copie éphémère du disque : jamais deux invités
# sur le même ext4 en écriture, et aucun disque d'un bail précédent réutilisé.
rm -f "$DISK"
cp --sparse=always "$IMAGE" "$DISK"

cat > "$CFG" <<JSON
{
  "boot-source": {
    "kernel_image_path": "$KERNEL",
    "boot_args": "console=ttyS0 root=/dev/vda rw init=/init devsky.ip=$IP devsky.gw=$GW"
  },
  "drives": [
    {"drive_id": "rootfs", "path_on_host": "$DISK", "is_root_device": true, "is_read_only": false}
  ],
  "machine-config": {"vcpu_count": $VCPUS, "mem_size_mib": $MEM_MIB},
  "network-interfaces": [
    {"iface_id": "eth0", "guest_mac": "$MAC", "host_dev_name": "$TAP"}
  ]
}
JSON

rm -f "$LOG"
"$FC" --id "devsky-$ID" --no-api --config-file "$CFG" > "$LOG" 2>&1 &
PID=$!
echo "$PID" > "$PIDFILE"
flock -u 9

READY_MS=0
for _ in $(seq 1 1000); do
  if grep -q MICROVM_READY "$LOG" 2>/dev/null; then
    READY_MS=$(( ($(date +%s%N) - T0) / 1000000 ))
    break
  fi
  kill -0 "$PID" 2>/dev/null || break
  sleep 0.01
done

if [ "$READY_MS" -eq 0 ]; then
  echo "échec du démarrage de microVM $ID" >&2
  tail -20 "$LOG" >&2 || true
  kill "$PID" 2>/dev/null || true
  exit 1
fi

SSHOPTS=(-o BatchMode=yes -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null
         -o ConnectTimeout=1 -o LogLevel=ERROR -i "$KEY")
SSH_MS=0
for _ in $(seq 1 50); do
  if timeout 2 ssh "${SSHOPTS[@]}" "devsky@$IP" true 2>/dev/null; then
    SSH_MS=$(( ($(date +%s%N) - T0) / 1000000 ))
    break
  fi
  sleep 0.02
done

echo "microVM $ID prête en $READY_MS ms (SSH : $SSH_MS ms, $VCPUS vCPU / $MEM_MIB MiB)"
echo "IP  $IP"
echo "SSH ssh -i $KEY devsky@$IP"

if [ "$SSH_MS" -eq 0 ]; then
  echo "sshd ne répond pas" >&2
  tail -20 "$LOG" >&2 || true
  exit 1
fi
