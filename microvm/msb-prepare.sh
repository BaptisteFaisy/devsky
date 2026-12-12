#!/bin/sh
# Prépare un snapshot disque microsandbox pour le backend MSB.
#
#   ./msb-prepare.sh [debian|alpine]
#
# Debian : ghcr.io/superradcompany/debian-systemd:12 + systemd + sshd + sudo.
# Alpine : alpine + OpenRC + sshd + sudo (compte déverrouillé, rc-update sshd).
#
# La base est créée sans --init : microsandbox refuse de freezer un invité dont
# PID 1 est remis à un init (« workload freezer is unavailable »). Les machines
# démarrées depuis le snapshot, elles, utilisent --init auto.
#
# Le résultat est microvm/ci.msb (Debian, 40 Mo) ou microvm/alpine.msb
# (Alpine, 2,6 Mo), ignoré par Git.
set -eu

BASE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
OS=${1:-${MICROVM_MSB_OS:-debian}}
MSB=${MICROVM_MSB:-$HOME/.local/bin/msb}
PUBKEY=${MICROVM_SSH_PUBKEY:-$HOME/.ssh/id_ed25519.pub}

case "$OS" in
    debian)
        IMAGE=${MICROVM_MSB_IMAGE:-ghcr.io/superradcompany/debian-systemd:12}
        SNAP=${MICROVM_MSB_SNAPSHOT_DEBIAN:-$BASE/ci.msb}
        ;;
    alpine)
        IMAGE=${MICROVM_MSB_IMAGE:-alpine}
        SNAP=${MICROVM_MSB_SNAPSHOT_ALPINE:-$BASE/alpine.msb}
        ;;
    *)
        echo "usage: $0 [debian|alpine]" >&2
        exit 2
        ;;
esac
NAME=${MICROVM_MSB_BASE_NAME:-devsky-msb-base}

[ -x "$MSB" ] || {
    echo "microsandbox absent : $MSB" >&2
    echo "installe-le : curl -fsSL https://install.microsandbox.dev | sh" >&2
    exit 1
}
[ -f "$PUBKEY" ] || {
    echo "clé publique absente : $PUBKEY" >&2
    exit 1
}

KEY=$(cat "$PUBKEY")
"$MSB" rm -f "$NAME" >/dev/null 2>&1 || true
"$MSB" pull "$IMAGE" >/dev/null
"$MSB" create "$IMAGE" --name "$NAME" --cpus 4 --memory 8G

if [ "$OS" = "debian" ]; then
    "$MSB" exec "$NAME" -- sh -c "
set -eu
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq openssh-server sudo
systemctl enable --now ssh >/dev/null
useradd -m -s /bin/bash devsky
echo 'devsky ALL=(ALL:ALL) NOPASSWD:ALL' > /etc/sudoers.d/devsky
chmod 440 /etc/sudoers.d/devsky
install -d -m700 -o devsky -g devsky /home/devsky/.ssh
printf '%s\n' '$KEY' > /home/devsky/.ssh/authorized_keys
chown devsky:devsky /home/devsky/.ssh/authorized_keys
chmod 600 /home/devsky/.ssh/authorized_keys
sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication yes/' /etc/ssh/sshd_config
systemctl reload ssh
"
else
    "$MSB" exec "$NAME" -- sh -c "
set -eu
apk add --no-cache openssh sudo openrc >/dev/null
adduser -D -s /bin/ash devsky
echo 'devsky:devsky' | chpasswd
echo 'devsky ALL=(ALL:ALL) NOPASSWD:ALL' > /etc/sudoers.d/devsky
chmod 440 /etc/sudoers.d/devsky
mkdir -p /home/devsky/.ssh
printf '%s\n' '$KEY' > /home/devsky/.ssh/authorized_keys
chown -R devsky:devsky /home/devsky/.ssh
chmod 600 /home/devsky/.ssh/authorized_keys
ssh-keygen -A
sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication yes/' /etc/ssh/sshd_config
rc-update add sshd default >/dev/null
"
fi

"$MSB" snap create --sandbox "$NAME" -o "$SNAP"
"$MSB" stop "$NAME" >/dev/null 2>&1 || true
"$MSB" rm -f "$NAME" >/dev/null 2>&1 || true
ls -lh "$SNAP"
