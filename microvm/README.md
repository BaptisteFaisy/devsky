# microVM Firecracker — banc d'essai

État : **expérimental**. Ce dossier n'est branché ni sur l'API, ni sur la
facturation, ni sur le pool libvirt. Le service en production reste
`devsky-api.py` + `fastvm` avec des VM KVM complètes.

Le but est de mesurer ce que donnerait un passage à des microVM : démarrage à
froid, empreinte mémoire et densité, avec le même hôte R630.

## Résultats mesurés

R630 (Dell PowerEdge, Debian 13, 80 vCPU, 31 GiB), le 2026-12-11.
Firecracker **1.18.0**, noyau **6.18.36** (artefact CI Firecracker),
Alpine **3.22.2**, **30 vCPU**, **15 GiB** de RAM et disque ext4 de
**40 GiB** (≈ 25–27 Mio réellement alloués par copie). Maximum **2 microVM
en marche, sur le R630 uniquement** : la machine `baptiste-MS-7D18` ne doit
pas héberger de microVM.

`ready` = le marqueur `MICROVM_READY` est écrit après le lancement d'OpenSSH.
`ssh` = la première commande SSH réussie. Les deux sont mesurés depuis le début
de `up.sh`, donc **création du tap et copie du disque comprises**.

Les mesures ci-dessous datent du réglage initial du banc (4 vCPU / 8 GiB,
3 VM maximum, deux hôtes). Le réglage courant est 30 vCPU / 15 GiB, 2 VM
maximum, R630 uniquement.

Démarrages séquentiels (5) :

| # | ready (ms) | SSH (ms) | RSS hôte (KiB) |
|---|---|---|---|
| 1 | 1580 | 1805 | 294 944 |
| 2 | 1719 | 1954 | 284 064 |
| 3 | 1550 | 1787 | 300 184 |
| 4 | 1679 | 1903 | 300 180 |
| 5 | 1732 | 1956 | 296 084 |
| **min/avg/max** | **1550 / 1652 / 1732** | **1787 / 1881 / 1956** | **≈ 288 MiB** |

Trois microVM démarrées simultanément, chacune sur son tap, son IP et son
disque :

| VM | ready (ms) | SSH (ms) | RSS hôte (KiB) |
|---|---|---|---|
| vm0 | 1592 | 1830 | 296 700 |
| vm1 | 1719 | 1958 | 301 508 |
| vm2 | 1873 | 2141 | 287 844 |

Un quatrième `up.sh` est refusé : `limite de 3 microVM en marche atteinte`.
Le R630 passe de 3,9 Go à 4,9 Go utilisés avec les trois VM ; il reste 27 Go
disponibles. Chaque invité voit bien 4 vCPU, 7 965 MiB et 39,1 GiB.

### Deuxième hôte : baptiste-MS-7D18 (mesure historique)

Ce banc ne tourne plus sur la machine MS. La mesure ci-dessous date du réglage
initial ; le R630 est désormais le seul hôte autorisé :

| VM | ready (ms) | SSH (ms) | RSS hôte (KiB) |
|---|---|---|---|
| vm0 | 869 | 1068 | 283 304 |
| vm1 | 851 | 1045 | 282 384 |
| vm2 | 858 | 1075 | 283 200 |

Le quatrième départ est refusé de la même façon. La machine passe de 20,1 Go
à 21,0 Go utilisés ; il reste 10,9 Go disponibles. Les 3 × 8 GiB sont
virtuels et alloués paresseusement : à vide, chaque Firecracker ne prend que
~283 Mio. Trois invités qui remplissent réellement 8 GiB ne tiennent pas sur
cette machine ; la limite de 3 est une règle d'exploitation, pas une garantie
de 24 Go résidents. Le R630, avec 27 Go disponibles, tient les trois.

À comparer au pool libvirt actuel : démarrage à froid **20–40 s** (le pool
chaud, quand il est utilisé, fait un `virsh resume` en ~0,4 s).

## Pourquoi c'est plus rapide

- pas de libvirt, pas de firmware UEFI/OVMF, pas de machine q35 ;
- boot direct du noyau (`vmlinux`) avec un modèle de périphériques minimal
  (virtio-blk, virtio-net, série) ;
- rootfs Alpine de 40 GiB, OpenSSH déjà installé, aucun cloud-init ;
- un seul processus Firecracker par invité, ~288 MiB de RSS côté hôte ;
- la RAM invitée est allouée paresseusement : 8 GiB visibles ne coûtent pas
  8 GiB de RSS tant que l'invité ne les touche pas.

## Ce que ce banc ne fait pas

- **Pas d'API, pas d'authentification, pas de facturation.** La clé SSH est
  celle de `build/id_ed25519` ; `down.sh` et `up.sh` sont les seuls contrôles.
- **Pas de disque persistant ni de snapshot.** Chaque démarrage copie l'image
  de base ; le disque est supprimé à l'arrêt.
- **Pas de réseau public.** Un tap et une IP privée par VM (`172.16.<id>.2`),
  pas de NAT sortant, pas d'IP publique, pas de DNS.
- **Pas de jailer, pas de quotas, pas de vsock.** Firecracker garde son filtre
  seccomp par défaut, mais le processus tourne avec l'utilisateur appelant.
- **Pas d'UEFI, pas de GPU, pas de virtualisation imbriquée, pas de Windows.**
  C'est le compromis du microVM : noyau Linux et périphériques virtuels
  minimaux. Le `/dev/kvm` imbriqué qui fait la valeur du produit actuel
  disparaît.
- **40 GiB de disque**, pas 200 Go.

## Utilisation

Prérequis : R630 (`debian`), x86_64, `/dev/kvm` accessible à l'utilisateur,
`sudo` pour créer les tap, `curl`, `mke2fs`, `ssh-keygen`, `flock`,
~1 Go de disque libre.

```bash
cd microvm

./build.sh          # télécharge Firecracker, le noyau, Alpine ; construit build/rootfs.ext4
./cli.sh start      # démarre vm0 (172.16.0.2) : 30 vCPU / 15 GiB
./cli.sh start 1    # démarre vm1 (172.16.1.2) : deuxième et dernière
./cli.sh status     # état de vm0 et vm1
./cli.sh ssh 0      # shell SSH dans vm0
./bench.sh 5        # 5 démarrages séquentiels, min/avg/max
./cli.sh stop all   # arrête toutes les microVM du banc
```

`up.sh <id>` utilise `fc-tap<id>`, `172.16.<id>.1` côté hôte et
`172.16.<id>.2` côté invité. `down.sh` supprime le tap et le disque éphémère.

Les valeurs par défaut sont **30 vCPU, 15 360 MiB et 2 VM en marche** ; elles
se surchargent par environnement pour une mesure ponctuelle :

```bash
VCPUS=2 MEM_MIB=4096 ./up.sh 1
```

## Structure

```text
microvm/
  build.sh    # Firecracker + noyau + rootfs Alpine + image ext4
  up.sh       # tap, copie du disque, config JSON, démarrage, attente de SSH
  down.sh     # arrêt, suppression du tap et du disque
  cli.sh      # CLI du banc : start / stop / status / ssh (R630 uniquement)
  bench.sh    # mesures ready/SSH/RSS
  build/      # artefacts téléchargés (ignoré par Git)
  run/        # configs, logs série, disques éphémères (ignoré par Git)
```

L'image est construite en chroot : `apk add openssh sudo`, utilisateur
`devsky` avec `sudo` sans mot de passe, clé publique de `build/id_ed25519`.
`init` lit `devsky.ip=` et `devsky.gw=` dans `/proc/cmdline`, configure
`eth0`, lance `sshd`, puis écrit `MICROVM_READY` sur la console série.

## Pièges rencontrés

1. **Le noyau `quickstart_guide` de Firecracker est un 4.14 de 2019.** Avec
   Alpine 3.22, `sshd` démarre mais n'ouvre jamais le port 22. Le noyau 6.18
   des artefacts CI règle le problème. Ne pas revenir au vieux `vmlinux.bin`.
2. **`chown -R root:root rootfs` avec `/dev` encore monté en bind change le
   groupe des périphériques de l'hôte** (`/dev/kvm` passe de `root:kvm` à
   `root:root`). `build.sh` vérifie `mountpoint` et démonte avant le `chown`.
3. **Une image ext4 partagée en écriture par plusieurs VM est corrompue.**
   `up.sh` copie l'image de base pour chaque invité et `down.sh` la supprime.
4. **`chown -R` efface le bit setuid de `sudo`.** `build.sh` le remet à 4755
   après le chown, sinon `sudo` refuse de s'exécuter dans la VM.
5. **`adduser -D` laisse le compte verrouillé** et OpenSSH refuse les clés.
   `build.sh` pose un mot de passe aléatoire puis désactive
   `PasswordAuthentication`.
6. **Deux `up.sh` simultanés peuvent dépasser la limite.** Un `flock` sérialise
   le comptage et le lancement ; le quatrième départ est refusé.

## Plan de bascule

1. **Runtime** (ce banc) : Firecracker, 30 vCPU / 15 GiB / 40 GiB, image Alpine,
   réseau tap, SSH, disque éphémère par VM, maximum 2 VM en marche sur le R630
   uniquement.
2. **API** : remplacer les appels `virsh`/`fastvm` de `devsky-api.py` par un
   gestionnaire Firecracker (start, stop, status), garder les routes et la CLI.
3. **Comptes et facturation** : brancher les baux, le crédit et les blocs de
   30 min sur le nouveau gestionnaire ; aucune VM sans jeton.
4. **Images et données** : image Debian en plus d'Alpine, agent vsock pour
   `exec`, snapshots (copie ou overlay), quota disque par bail.
5. **Réseau et densité** : NAT sortant, IP publique ou tunnel, limites par
   compte et par IP, scheduler multi-hôtes.
6. **Produit** : mettre à jour la landing, la CLI et les docs ; décider si le
   tier 200 Go reste sur libvirt (hybride) ou disparaît.

Les étapes 2 à 6 ne sont pas faites ici. Le banc prouve seulement que le
runtime tient ses promesses de latence sur le R630.
