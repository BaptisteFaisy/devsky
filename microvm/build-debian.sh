#!/usr/bin/env bash
# Construit l'image microVM Debian 13 à partir de l'image dorée du pool.
#
# L'image dorée est un qcow2 GPT (root sur la partition 1). Firecracker ne
# scanne pas la table de partitions avec le noyau CI : on copie donc le rootfs
# dans une image ext4 plein disque, bootée par `root=/dev/vda`.
set -euo pipefail
cd "$(dirname "$0")"

BUILD=build
IMAGE="$BUILD/debian-rootfs.ext4"
ROOT_SIZE="${ROOT_SIZE:-200G}"
BASE_QCOW2="${DEVSKY_BASE_QCOW2:-/home/baptiste/alpine-vm/fast-base-85g.qcow2}"
ROOT_OFFSET="${ROOT_OFFSET:-134217728}"   # partition 1 : secteur 262144 * 512
SSH_PUB="${DEVSKY_SSH_PUB:-build/id_ed25519.pub}"
EXTRA_SSH_PUB="${DEVSKY_EXTRA_SSH_PUB:-$HOME/.ssh/id_ed25519.pub}"
RAW="$BUILD/debian-base.raw"
SRC="$BUILD/debian-rootfs.src"
DST="$BUILD/debian-rootfs.dst"

die() { printf '%s\n' "$*" >&2; exit 1; }

for cmd in qemu-img rsync mke2fs mountpoint sudo; do
  command -v "$cmd" >/dev/null 2>&1 || die "commande manquante : $cmd"
done
MKE2FS=$(command -v mke2fs || true)
[ -n "$MKE2FS" ] || MKE2FS=/sbin/mke2fs
[ -x "$MKE2FS" ] || die "mke2fs introuvable (paquet e2fsprogs)"

mkdir -p "$BUILD"
[ -f "$BASE_QCOW2" ] || die "image dorée absente : $BASE_QCOW2 (DEVSKY_BASE_QCOW2)"
[ -f "$SSH_PUB" ] || die "clé publique absente : $SSH_PUB"

if [ -f "$IMAGE" ]; then
  echo "Image déjà présente : $IMAGE"
  exit 0
fi

echo "Conversion de l'image dorée en disque brut"
rm -f "$RAW"
qemu-img convert -S 4k -O raw "$BASE_QCOW2" "$RAW"

echo "Extraction du rootfs (partition 1, offset $ROOT_OFFSET)"
sudo rm -rf "$SRC" "$DST"
mkdir -p "$SRC" "$DST"
sudo mount -o ro,loop,offset="$ROOT_OFFSET" "$RAW" "$SRC"
cleanup_src() { sudo umount "$SRC" 2>/dev/null || true; }
trap cleanup_src EXIT

echo "Création de l'image ext4 plein disque ($ROOT_SIZE)"
truncate -s "$ROOT_SIZE" "$IMAGE"
sudo "$MKE2FS" -q -F -t ext4 -m 0 -L devsky "$IMAGE"
sudo mount -o loop "$IMAGE" "$DST"
cleanup_dst() {
  sudo umount "$DST" 2>/dev/null || true
  sudo umount "$SRC" 2>/dev/null || true
  rm -f "$RAW"
  rmdir "$SRC" "$DST" 2>/dev/null || true
}
trap cleanup_dst EXIT

sudo rsync -aHAX --numeric-ids \
  --exclude=/proc --exclude=/sys --exclude=/dev --exclude=/run --exclude=/tmp \
  "$SRC/" "$DST/"

# Firecracker expose le disque entier en /dev/vda : pas de PARTUUID ni de
# partition EFI dans la microVM.
sudo sed -i \
  -e 's|^[^#].*[[:space:]]/[[:space:]].*|/dev/vda / ext4 rw,errors=remount-ro 0 1|' \
  -e 's|^[^#].*[[:space:]]/boot/efi[[:space:]].*|#&|' \
  "$DST/etc/fstab"

# Le réseau est réécrit par up.sh dans chaque copie ; l'image de base reste
# en DHCP pour un démarrage manuel.
sudo mkdir -p "$DST/etc/systemd/network"
sudo tee "$DST/etc/systemd/network/20-wired.network" >/dev/null <<'NET'
[Match]
Name=eth0

[Network]
DHCP=yes
NET

# L'API et la CLI microVM utilisent la clé de l'hôte ; on ajoute aussi la clé
# du banc pour `cli.sh ssh`.
sudo mkdir -p "$DST/home/devsky/.ssh"
{
  cat "$SSH_PUB"
  [ -f "$EXTRA_SSH_PUB" ] && cat "$EXTRA_SSH_PUB"
} | sudo tee "$DST/home/devsky/.ssh/authorized_keys" >/dev/null
sudo chown -R 1000:1000 "$DST/home/devsky/.ssh" 2>/dev/null || true
sudo chmod 700 "$DST/home/devsky/.ssh"
sudo chmod 600 "$DST/home/devsky/.ssh/authorized_keys"

# cloud-init est déjà désactivé dans l'image dorée ; la ligne de commande
# ajoute cloud-init=disabled en ceinture et bretelles.
sudo touch "$DST/etc/cloud/cloud-init.disabled"

sudo umount "$DST"
sudo umount "$SRC"
rm -f "$RAW"
rmdir "$SRC" "$DST" 2>/dev/null || true
sudo chown "$(id -u):$(id -g)" "$IMAGE"

echo "Image prête : $IMAGE"
echo "Clé SSH    : $SSH_PUB"
