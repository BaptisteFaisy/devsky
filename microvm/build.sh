#!/usr/bin/env bash
# Construit l'image microVM : Firecracker, noyau, rootfs Alpine et disque ext4.
set -euo pipefail

cd "$(dirname "$0")"

FC_VERSION=1.18.0
ARCH=x86_64
KERNEL_REL="firecracker-ci/20260722-38359b8055fc-0/x86_64"
KERNEL_NAME="vmlinux-6.18.36"
ALPINE_VERSION=3.22.2
ROOT_SIZE="${ROOT_SIZE:-200G}"
# Clé publique autorisée dans l'invité (celle de l'hôte qui pilote l'API).
SSH_PUB="${DEVSKY_SSH_PUB:-build/id_ed25519.pub}"
# Clé de secours pour le banc (cli.sh ssh) et la clé de l'API/CLI.
EXTRA_SSH_PUB="${DEVSKY_EXTRA_SSH_PUB:-$HOME/.ssh/id_ed25519.pub}"

BUILD=build
FC="$BUILD/firecracker/firecracker"
KERNEL="$BUILD/vmlinux"
ROOTFS="$BUILD/rootfs"
IMAGE="$BUILD/rootfs.ext4"
KEY="$BUILD/id_ed25519"

die() { printf '%s\n' "$*" >&2; exit 1; }

for cmd in curl tar ssh-keygen sudo mountpoint; do
  command -v "$cmd" >/dev/null 2>&1 || die "commande manquante : $cmd"
done
CHROOT=$(command -v chroot || true)
[ -n "$CHROOT" ] || CHROOT=/usr/sbin/chroot
[ -x "$CHROOT" ] || die "chroot introuvable"
MKE2FS=$(command -v mke2fs || true)
[ -n "$MKE2FS" ] || MKE2FS=/sbin/mke2fs
[ -x "$MKE2FS" ] || die "mke2fs introuvable (paquet e2fsprogs)"

mkdir -p "$BUILD"

if [ ! -x "$FC" ]; then
  if [ ! -f "$BUILD/firecracker.tgz" ]; then
    echo "Téléchargement de Firecracker v$FC_VERSION"
    curl -fsSL "https://github.com/firecracker-microvm/firecracker/releases/download/v$FC_VERSION/firecracker-v$FC_VERSION-$ARCH.tgz" \
      -o "$BUILD/firecracker.tgz"
  fi
  mkdir -p "$BUILD/firecracker"
  tar xzf "$BUILD/firecracker.tgz" -C "$BUILD/firecracker" --strip-components=1
  install -m0755 "$BUILD/firecracker/firecracker-v$FC_VERSION-$ARCH" "$FC"
fi

if [ ! -f "$KERNEL" ]; then
  echo "Téléchargement du noyau $KERNEL_NAME"
  curl -fsSL "https://s3.amazonaws.com/spec.ccfc.min/$KERNEL_REL/$KERNEL_NAME" -o "$KERNEL"
fi

if [ ! -f "$BUILD/alpine.tar.gz" ]; then
  echo "Téléchargement d'Alpine $ALPINE_VERSION"
  curl -fsSL "https://dl-cdn.alpinelinux.org/alpine/v3.22/releases/x86_64/alpine-minirootfs-$ALPINE_VERSION-x86_64.tar.gz" \
    -o "$BUILD/alpine.tar.gz"
fi

if [ ! -f "$KEY" ]; then
  ssh-keygen -q -t ed25519 -N "" -f "$KEY"
fi

if [ ! -f "$IMAGE" ]; then
  mountpoint -q "$ROOTFS/dev" && die "$ROOTFS/dev est monté ; démonte-le avant de reconstruire"
  mountpoint -q "$ROOTFS/proc" && die "$ROOTFS/proc est monté ; démonte-le avant de reconstruire"
  sudo rm -rf "$ROOTFS"
  mkdir -p "$ROOTFS"
  tar xzf "$BUILD/alpine.tar.gz" -C "$ROOTFS"
  cp /etc/resolv.conf "$ROOTFS/etc/resolv.conf"

  # apk a besoin de /dev pour ses scripts. On le démonte avant tout chown :
  # un bind mount oublié ferait chown sur les périphériques de l'hôte.
  mountpoint -q "$ROOTFS/dev" && die "$ROOTFS/dev est déjà monté"
  sudo mount --bind /dev "$ROOTFS/dev"
  cleanup_mount() { sudo umount "$ROOTFS/dev" 2>/dev/null || true; }
  trap cleanup_mount EXIT

  echo "Installation d'OpenSSH et sudo dans l'image"
  sudo "$CHROOT" "$ROOTFS" /bin/sh -c \
    "apk update >/dev/null && apk add --no-cache openssh sudo >/dev/null && ssh-keygen -A >/dev/null"
  cleanup_mount
  trap - EXIT

  # adduser -D laisse le compte verrouillé (! dans /etc/shadow) et OpenSSH
  # refuse alors même les clés. On pose un mot de passe aléatoire ; l'API
  # remplace ensuite ce mot de passe à chaque bail (chpasswd) et laisse
  # l'authentification par mot de passe active pour le client.
  DEVSKY_PASS=$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | cut -c1-24)
  sudo "$CHROOT" "$ROOTFS" /bin/sh -c \
    "adduser -D -s /bin/sh devsky >/dev/null && adduser devsky wheel >/dev/null && echo 'devsky:$DEVSKY_PASS' | chpasswd && sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication yes/' /etc/ssh/sshd_config && printf 'PermitRootLogin no\nAllowUsers devsky\n' > /etc/ssh/sshd_config.d/00-devsky-hardening.conf; printf '%%wheel ALL=(ALL) NOPASSWD:ALL\n' > /etc/sudoers.d/wheel"

  # L'API applique le mot de passe du bail puis recharge sshd via
  # `rc-service sshd reload`. L'image minimale n'a pas OpenRC : ce shim
  # envoie HUP au seul processus écouteur, sans toucher aux sessions.
  sudo tee "$ROOTFS/sbin/rc-service" >/dev/null <<'RCSERVICE'
#!/bin/sh
case "$1 $2" in
  "sshd reload"|"sshd restart")
    if [ -f /run/sshd.pid ]; then
      kill -HUP "$(cat /run/sshd.pid)" 2>/dev/null || exit 1
    fi
    exit 0
    ;;
esac
echo "rc-service: unsupported: $*" >&2
exit 1
RCSERVICE
  sudo chmod 0755 "$ROOTFS/sbin/rc-service"

  sudo mkdir -p "$ROOTFS/home/devsky/.ssh"
  [ -f "$SSH_PUB" ] || die "clé publique absente : $SSH_PUB"
  {
    cat "$SSH_PUB"
    if [ -f "$EXTRA_SSH_PUB" ]; then
      cat "$EXTRA_SSH_PUB"
    fi
  } | sudo tee "$ROOTFS/home/devsky/.ssh/authorized_keys" >/dev/null
  sudo chmod 700 "$ROOTFS/home/devsky/.ssh"
  sudo chmod 600 "$ROOTFS/home/devsky/.ssh/authorized_keys"

  sudo tee "$ROOTFS/init" >/dev/null <<'INIT'
#!/bin/sh
mount -t proc proc /proc
mount -t sysfs sys /sys
ip link set lo up
ip link set eth0 up
IP=$(sed -n 's/.*devsky\.ip=\([^ ]*\).*/\1/p' /proc/cmdline)
GW=$(sed -n 's/.*devsky\.gw=\([^ ]*\).*/\1/p' /proc/cmdline)
[ -n "$IP" ] || IP=172.16.0.2
[ -n "$GW" ] || GW=172.16.0.1
ip addr add "$IP/24" dev eth0
ip route add default via "$GW"
mkdir -p /run/sshd
/usr/sbin/sshd -D -e &
echo MICROVM_READY
exec /bin/sh
INIT
  sudo chmod 0755 "$ROOTFS/init"

  mountpoint -q "$ROOTFS/dev" && die "$ROOTFS/dev est encore monté ; chown annulé"
  sudo chown -R root:root "$ROOTFS"
  DEVSKY_UID=$(sudo "$CHROOT" "$ROOTFS" id -u devsky)
  DEVSKY_GID=$(sudo "$CHROOT" "$ROOTFS" id -g devsky)
  sudo chown -R "$DEVSKY_UID:$DEVSKY_GID" "$ROOTFS/home/devsky"
  sudo chmod 0755 "$ROOTFS/var/empty"
  # chown -R efface le bit setuid : sans lui, sudo refuse de s'exécuter.
  sudo chmod 4755 "$ROOTFS/usr/bin/sudo"

  truncate -s "$ROOT_SIZE" "$IMAGE"
  sudo "$MKE2FS" -q -F -t ext4 -d "$ROOTFS" "$IMAGE"
  sudo chown "$(id -u):$(id -g)" "$IMAGE"
fi

echo "Image prête : $IMAGE"
echo "Clé SSH    : $KEY"
