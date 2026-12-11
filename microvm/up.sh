#!/usr/bin/env bash
# Démarre une microVM Firecracker (Alpine ou Debian) et attend qu'OpenSSH réponde.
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

OS="${MICROVM_OS:-alpine}"
case "$OS" in
  alpine|debian) ;;
  *) echo "MICROVM_OS invalide : $OS (alpine|debian)" >&2; exit 2 ;;
esac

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
KEY="${MICROVM_SSH_KEY:-$BUILD/id_ed25519}"

case "$OS" in
  alpine)
    IMAGE="$BUILD/rootfs.ext4"
    INIT="/init"
    ;;
  debian)
    IMAGE="$BUILD/debian-rootfs.ext4"
    INIT="/lib/systemd/systemd"
    ;;
esac

for file in "$FC" "$KERNEL" "$IMAGE" "$KEY"; do
  [ -e "$file" ] || { echo "manque $file : lance ./build.sh (Alpine) ou ./build-debian.sh (Debian)" >&2; exit 1; }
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
reserved=0
for file in "$RUN"/fc-*.pid; do
  [ -f "$file" ] || continue
  pid=$(cat "$file" 2>/dev/null || true)
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    active=$((active + 1))
    id=${file##*/fc-}
    id=${id%.pid}
    cfg="$RUN/fc-$id.json"
    if [ -f "$cfg" ]; then
      mem=$(sed -n 's/.*"mem_size_mib": *\([0-9][0-9]*\).*/\1/p' "$cfg" | head -1)
      [ -n "$mem" ] && reserved=$((reserved + mem))
    fi
  fi
done
if [ "$active" -ge "$MAX_VMS" ]; then
  echo "limite de $MAX_VMS microVM en marche atteinte" >&2
  exit 1
fi

# Chaque VM réserve sa mémoire : les microVM en marche et les baux libvirt
# encore actifs comptent, avec une marge pour l'hôte. Une VM n'est lancée que
# si le R630 a réellement la mémoire libre correspondante.
headroom="${MICROVM_MEM_HEADROOM_MIB:-1024}"
case "$headroom" in ''|*[!0-9]*) echo "MICROVM_MEM_HEADROOM_MIB invalide" >&2; exit 2 ;; esac
if command -v virsh >/dev/null 2>&1; then
  while IFS= read -r domain; do
    case "$domain" in
      warm-*|alpine-warm-*) ;;
      *) continue ;;
    esac
    mem=$(virsh dumpxml "$domain" 2>/dev/null | \
      sed -n "s/.*<memory[^>]*unit='KiB'[^>]*>\([0-9][0-9]*\)<\/memory>.*/\1/p" | head -1)
    [ -n "$mem" ] && reserved=$((reserved + mem / 1024))
  done < <(virsh list --name --state-running 2>/dev/null || true)
fi
mem_total=$(awk '/^MemTotal:/{print int($2/1024)}' /proc/meminfo)
mem_available=$(awk '/^MemAvailable:/{print int($2/1024)}' /proc/meminfo)
if [ "$mem_available" -lt $((MEM_MIB + headroom)) ] || \
   [ $((reserved + MEM_MIB + headroom)) -gt "$mem_total" ]; then
  echo "mémoire insuffisante : ${mem_available} MiB libres, ${reserved} MiB réservés, ${MEM_MIB} MiB requis + ${headroom} MiB de marge sur ${mem_total} MiB" >&2
  exit 1
fi

T0=$(date +%s%N)
sudo ip tuntap add dev "$TAP" mode tap user "$(id -un)" 2>/dev/null || true
sudo ip addr add "$GW/24" dev "$TAP" 2>/dev/null || true
sudo ip link set "$TAP" up

# NAT sortant : les agents ont besoin d'Internet (apt, npm, curl). Le trafic
# invité -> hôte reste bloqué par la table nft dédiée du gestionnaire.
UPLINK=$(ip route show default 2>/dev/null | awk 'NR==1 {print $5}')
if [ -n "$UPLINK" ]; then
  if [ "$(cat /proc/sys/net/ipv4/ip_forward)" != "1" ]; then
    echo 1 | sudo tee /proc/sys/net/ipv4/ip_forward >/dev/null
  fi
  sudo iptables -t nat -C POSTROUTING -s 172.16.0.0/16 ! -d 172.16.0.0/16 -j MASQUERADE 2>/dev/null || \
    sudo iptables -t nat -A POSTROUTING -s 172.16.0.0/16 ! -d 172.16.0.0/16 -j MASQUERADE
  sudo iptables -C FORWARD -i "$TAP" -o "$UPLINK" -j ACCEPT 2>/dev/null || \
    sudo iptables -I FORWARD 1 -i "$TAP" -o "$UPLINK" -j ACCEPT
  sudo iptables -C FORWARD -i "$UPLINK" -o "$TAP" -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT 2>/dev/null || \
    sudo iptables -I FORWARD 1 -i "$UPLINK" -o "$TAP" -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT
fi

# Chaque microVM reçoit une copie éphémère du disque : jamais deux invités
# sur le même ext4 en écriture, et aucun disque d'un bail précédent réutilisé.
rm -f "$DISK"
cp --sparse=always "$IMAGE" "$DISK"

# Debian est bootée par systemd : son adresse est écrite dans le disque copié
# (Alpine lit devsky.ip= sur la ligne de commande). Le fichier réseau est
# remplacé dans la copie, jamais dans l'image de base.
if [ "$OS" = debian ]; then
  MNT=$(mktemp -d "$RUN/mnt-$ID.XXXXXX")
  cleanup_mount() {
    sudo umount "$MNT" 2>/dev/null || true
    rmdir "$MNT" 2>/dev/null || true
  }
  trap cleanup_mount EXIT
  sudo mount -o loop "$DISK" "$MNT"
  sudo mkdir -p "$MNT/etc/systemd/network"
  sudo tee "$MNT/etc/systemd/network/20-wired.network" >/dev/null <<NET
[Match]
Name=eth0

[Network]
Address=$IP/24
Gateway=$GW
DNS=1.1.1.1
NET
  sudo umount "$MNT"
  rmdir "$MNT"
  trap - EXIT
fi

if [ "$OS" = alpine ]; then
  BOOT_ARGS="console=ttyS0 root=/dev/vda rw init=$INIT devsky.ip=$IP devsky.gw=$GW"
else
  BOOT_ARGS="console=ttyS0 root=/dev/vda rw net.ifnames=0 init=$INIT cloud-init=disabled"
fi

cat > "$CFG" <<JSON
{
  "boot-source": {
    "kernel_image_path": "$KERNEL",
    "boot_args": "$BOOT_ARGS"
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
if [ "$OS" = alpine ]; then
  for _ in $(seq 1 1000); do
    if grep -q MICROVM_READY "$LOG" 2>/dev/null; then
      READY_MS=$(( ($(date +%s%N) - T0) / 1000000 ))
      break
    fi
    kill -0 "$PID" 2>/dev/null || break
    sleep 0.01
  done
fi

SSHOPTS=(-o BatchMode=yes -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null
         -o ConnectTimeout=1 -o LogLevel=ERROR -i "$KEY")
SSH_MS=0
SSH_TRIES=50
if [ "$OS" = debian ]; then
  SSH_TRIES=600
fi
for _ in $(seq 1 "$SSH_TRIES"); do
  if timeout 2 ssh "${SSHOPTS[@]}" "devsky@$IP" true 2>/dev/null; then
    SSH_MS=$(( ($(date +%s%N) - T0) / 1000000 ))
    break
  fi
  sleep 0.02
done

if [ "$OS" = alpine ] && [ "$READY_MS" -eq 0 ]; then
  echo "échec du démarrage de microVM $ID" >&2
  tail -20 "$LOG" >&2 || true
  kill "$PID" 2>/dev/null || true
  exit 1
fi

if [ "$SSH_MS" -eq 0 ]; then
  echo "sshd ne répond pas" >&2
  tail -20 "$LOG" >&2 || true
  kill "$PID" 2>/dev/null || true
  exit 1
fi

# Debian n'écrit pas de marqueur console : la disponibilité SSH fait foi.
if [ "$OS" = debian ]; then
  READY_MS=$SSH_MS
fi

echo "microVM $ID ($OS) prête en $READY_MS ms (SSH : $SSH_MS ms, $VCPUS vCPU / $MEM_MIB MiB)"
echo "IP  $IP"
echo "SSH ssh -i $KEY devsky@$IP"
