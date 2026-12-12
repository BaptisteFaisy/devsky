#!/bin/sh
# Prépare le snapshot microsandbox du backend MSB.
#
# À lancer une fois sur l'hôte (R630), avec la clé publique SSH de l'API à
# côté (par défaut ~/.ssh/id_ed25519.pub). Le résultat est microvm/ci.msb,
# utilisé par `devsky-microvm start` quand MICROVM_BACKEND=msb.
#
#   ./msb-prepare.sh [sortie.msb]
#
# Prérequis : microsandbox installé (curl -fsSL https://install.microsandbox.dev | sh),
# /dev/kvm accessible et accès réseau à ghcr.io.
set -eu

BASE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
MSB=${MICROVM_MSB:-$HOME/.local/bin/msb}
IMAGE=${MICROVM_MSB_IMAGE:-ghcr.io/superradcompany/debian-systemd:12}
SNAP=${1:-$BASE/ci.msb}
PUBKEY=${MICROVM_SSH_PUBKEY:-$HOME/.ssh/id_ed25519.pub}
NAME=${MICROVM_MSB_BASE_NAME:-devsky-ci-base}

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
"$MSB" create "$IMAGE" --name "$NAME" --cpus 4 --memory 8G --init auto

# Debian + systemd : openssh-server, sudo, utilisateur devsky, clé de l'API.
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

"$MSB" snap create --sandbox "$NAME" -o "$SNAP"
"$MSB" stop "$NAME" >/dev/null 2>&1 || true
"$MSB" rm -f "$NAME" >/dev/null 2>&1 || true
ls -lh "$SNAP"
