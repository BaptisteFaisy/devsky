# microVM Firecracker — runtime de production Devsky

État : **production** depuis le 2026-12-11 sur le R630. Le service
`devsky-api.service` garde le même contrat HTTP que le pool libvirt ; seuls
les nouveaux baux partent sur Firecracker. Au moment de la bascule, deux
baux libvirt étaient actifs (`warm-1` et `alpine-warm-1`). Le bail Debian
`warm-1`, expiré, a été libéré le 2026-12-11 pour rendre un slot disponible
et son disque a été réinitialisé ; `alpine-warm-1` reste actif.

Ce dossier contient le runtime ; le shim qui le branche à l'API est un
fichier d'exploitation du R630 (`/home/baptiste/alpine-vm/devsky-microvm-api.py`),
pas un fichier de ce dépôt. Il importe `devsky-api.py`, expose les mêmes
routes et délègue à `devsky-microvm`.

## Le pool

Deux slots physiques sur le R630. Deux tailles de VM normale sont proposées
au démarrage : `large` (30 vCPU, 15 360 MiB) et `small` (4 vCPU, 8 192 MiB).
La mémoire est réservée **par taille demandée** et l'hôte garde **1 024 MiB**
de marge (`MICROVM_MEM_HEADROOM_MIB`). Les baux libvirt encore en marche
comptent dans la réservation. Sur le R630 (32 032 MiB), un bail libvirt de
15 360 MiB laisse de la place pour **une large ou une small** ; une small
déjà lancée réserve 8 192 MiB et peut coexister avec une large si la mémoire
libre le permet. Deux slots restent un cap physique. Chaque slot peut être
Debian ou Alpine, un OS à la fois ; les quatre noms publics et le sandbox
sont :

| slot | Debian | Alpine | sandbox CI | IP invitée | tap |
|---|---|---|---|---|---|
| 1 | `warm-8` | `alpine-warm-8` | `sandbox-1` | `172.16.1.2` | `fc-tap1` |
| 2 | `warm-9` | `alpine-warm-9` | `sandbox-2` | `172.16.2.2` | `fc-tap2` |

Le shim transmet `size=large|small` en `--vcpus` / `--mem-mib` au
gestionnaire ; un sandbox CI reste une taille `small` exclusive.

Le site et la CLI n'ont pas changé de contrat : `/api/vms`,
`/api/vm/start`, `/api/vm/stop`, `/api/exec`. `devsky-attach` résout l'IP
par nom dans `/api/vms`, donc les noms microVM fonctionnent sans entrée DNS.
Le site a un timeout de 15 s : le shim rend la main dès que le slot est
réservé, puis vérifie SSH dans un thread et publie `starting` / `running`.

À la bascule, l'API rapportait `host_running=2`, `host_max=2`,
`available=0`. Après libération de `warm-1`, elle rapporte
`host_running=1`, `host_max=2`, `available=1` : le slot 1
(`warm-8`/`alpine-warm-8`) est libre, `alpine-warm-1` reste réservé et le
cap mémoire autorise **1 microVM**. Les deux tailles ont été validées le
2026-12-11 sur ce slot : `small` a rendu `nproc=4`, `MemTotal 7 964 MiB` et
197 G ; `large` a rendu `nproc=30`, `MemTotal 15 003 MiB` et 197 G. Les deux
VM ont été arrêtées et leur bail libéré.

## Backend microsandbox

Depuis le 2026-12-12, les machines Devsky tournent sur **microsandbox**
(libkrun) au lieu de Firecracker. `MICROVM_BACKEND=msb` sélectionne ce
backend ; sans la variable, `up.sh` et Firecracker restent utilisés.

microsandbox ne crée pas de tap : l'invité n'a pas d'IP routable. Chaque slot
garde donc son adresse publique `172.16.x.2` comme alias sur `lo` de l'hôte,
et `172.16.x.2:22` est réécrit par DNAT vers le port publié par microsandbox
(`2222` pour le slot 1, `2223` pour le slot 2). Rien ne change côté client :
`ssh -J r630-debian.tail3a8bdf.ts.net devsky@172.16.x.2`.

Les deux tailles produit sont disponibles, avec les mêmes profils :
`large` 30 vCPU / 15 Go et `small` 4 vCPU / 8 Go, disque racine de 200 Go.

Deux invités sont préparés, un par OS :

| OS | snapshot | contenu | taille |
|---|---|---|---|
| Debian | `microvm/ci.msb` | Debian 12 + systemd + openssh-server + sudo | 40 Mo |
| Alpine | `microvm/alpine.msb` | Alpine 3.25 + OpenRC + openssh + sudo | 2,6 Mo |

Les deux sont construits par `./msb-prepare.sh debian` et
`./msb-prepare.sh alpine` : utilisateur `devsky`, clé publique de l'API dans
`authorized_keys`, compte déverrouillé (Alpine verrouille un `adduser -D` sans
mot de passe et sshd refuse alors la clé). Le fichier est ignoré par Git et
chaque démarrage restaure ce disque : le locataire repart d'une machine
propre.

La base de préparation est créée **sans** `--init` : microsandbox refuse de
freezer un invité dont PID 1 est remis à un init. Les machines lancées depuis
le snapshot utilisent, elles, `--init auto` (systemd ou OpenRC).

Mesures du 2026-12-12 sur le R630 (Debian 13, 80 threads, 31 GiB),
microsandbox 0.8.5, image `ghcr.io/superradcompany/debian-systemd:12` :

| mesure | valeur |
|---|---|
| création depuis le snapshot (4 vCPU / 8 Go) | **3,4 s** |
| SSH prêt après création | **0,51 s** |
| vCPU vus dans l'invité | **4** |
| mémoire vue | **8 157 400 kB** (~7,8 GiB) |
| disque vu | **197 G** |
| `systemctl is-system-running` | `running` |

Même hôte, même jour, image `alpine` (OpenRC) :

| mesure | valeur |
|---|---|
| création depuis le snapshot (4 vCPU / 8 Go) | **3,1 s** |
| SSH prêt | immédiat après création |
| vCPU / mémoire | **4** / **8 157 400 kB** |
| disque vu | **196,8 G** |
| PID 1 | `init` (busybox), `rc-service sshd status` = `started` |
| version | Alpine **3.25.0** |

L'écart de démarrage entre les deux images est faible sur microsandbox : les
deux restaurent un disque, alors que sous Firecracker Alpine démarrait en
1,7–2,1 s et Debian en 10,9–15,1 s (userspace systemd). Alpine reste plus
léger (snapshot 2,6 Mo contre 40 Mo, pas de systemd) mais impose musl et
`apk` ; Debian reste l'invité par défaut du produit.

Le snapshot complet (`--full`, mémoire et processus) est refusé par
microsandbox quand PID 1 est remis à systemd (« workload freezer is
unavailable ») : la restauration est un démarrage à froid sur le disque
enregistré, pas une reprise de processus.

Le bac à sable réseau diffère de Firecracker : microsandbox garde une pile
réseau côté hôte et bloque par défaut les réseaux privés, la boucle locale et
l'hôte depuis l'invité. Les règles nft des tap (`fc-tap1`, `fc-tap2`) ne
concernent donc pas ce backend.

## Résultats mesurés

R630 (Dell PowerEdge, Debian 13, 80 threads, 31 GiB), le 2026-12-11.
Firecracker **1.18.0**, noyau **6.18.36** (artefact CI Firecracker),
**30 vCPU** (large) ou **4 vCPU** (small), **15 360 / 8 192 MiB** de RAM et
disque ext4 de **200 GiB**.
`ready` est le marqueur console (Alpine) ; pour Debian, qui n'en écrit pas,
la disponibilité SSH fait foi. Le temps SSH est mesuré depuis le début de
`up.sh`, copie du disque et création du tap comprises.

### Debian 13

Image issue de l'image dorée `fast-base-85g.qcow2`, convertie en ext4 plein
disque (`root=/dev/vda`, sans table de partitions : le noyau Firecracker ne
scanne pas le GPT). Trois démarrages à 30 vCPU / 15 GiB :

| mesure | valeur |
|---|---|
| SSH | **10,86 s / 15,12 s / 14,89 s** |
| vCPU vus dans l'invité | **30** |
| mémoire vue | **15 003 MiB** |
| disque vu | **197 G** |
| `sudo -n true` | OK |
| `curl https://api.ipify.org` | OK (NAT sortant) |

Deux Debian ont tourné ensemble (15,12 s et 14,89 s) ; le troisième départ a
été refusé.

### Alpine 3.22.2

Image minimale (OpenSSH + sudo), ext4 plein disque de 200 GiB, clé de l'API
et clé du banc. Trois démarrages :

| mesure | valeur |
|---|---|
| SSH | **1,70 s / 1,82 s / 2,10 s** |
| vCPU vus dans l'invité | **30** |
| mémoire vue | **15 004 MiB** |
| disque vu | **195,8 G** |
| `curl` | absent de l'image minimale (NAT prouvé par Debian) |

Deux Alpine ont tourné ensemble (1,82 s et 2,10 s). Le même manager
accepte un mélange Debian/Alpine ; ce mélange n'a pas encore été démarré en
production. `stop --all` a supprimé les Firecracker, les tap et les disques
éphémères : aucun processus ni interface résiduelle.

## Images

```bash
./build.sh          # Alpine 3.22.2, rootfs.ext4 de 200 GiB
./build-debian.sh   # Debian 13, debian-rootfs.ext4 de 200 GiB
```

`build.sh` télécharge Firecracker 1.18.0, le noyau 6.18.36 et le minirootfs
Alpine ; il ajoute OpenSSH, sudo, l'utilisateur `devsky`, les clés publique
du banc et de l'API, et le nécessaire pour que l'API pose un mot de passe
par bail. `build-debian.sh` part de l'image dorée du pool
(`DEVSKY_BASE_QCOW2`, par défaut
`/home/baptiste/alpine-vm/fast-base-85g.qcow2`), extrait la partition 1 à
l'offset `134217728`, la copie dans une image ext4 plein disque, réécrit
`/etc/fstab` (`/dev/vda`) et ajoute les mêmes clés. Les images restent
creuses : 200 GiB virtuels, environ 1 Gio réellement alloué.

Les deux images ont `cloud-init` désactivé. Debian reçoit son adresse par un
fichier `systemd-networkd` réécrit dans la copie éphémère ; Alpine lit
`devsky.ip=` et `devsky.gw=` sur la ligne de commande.

## Utilisation

```bash
cd microvm

./devsky-microvm start --os debian          # premier slot libre -> warm-8/9
./devsky-microvm start --os alpine          # l'autre slot -> alpine-warm-8/9
./devsky-microvm start --os debian --slot 1 # slot imposé
./devsky-microvm status                     # slots, libres, vCPU, RAM, disque
./devsky-microvm exec --slot 1 'uname -a'
./devsky-microvm stop --slot 1
./devsky-microvm stop --all                 # arrêt propre des deux slots
```

Sans `--slot`, le manager prend le premier slot libre. Un slot déjà occupé
est refusé (`slot 1 déjà en marche`) ; avec `MAX_VMS=2`, un troisième départ
est refusé (`limite de 2 microVM en marche atteinte`). Un départ est aussi
refusé quand la mémoire libre ne couvre pas `MEM_MIB + MICROVM_MEM_HEADROOM_MIB`
ou quand la réservation totale dépasserait `MemTotal` ; le message commence
par `mémoire insuffisante`. `status` expose le détail dans `memory`.
`stop` accepte aussi `--name warm-8` / `alpine-warm-8`.

Les valeurs par défaut se surchargent par environnement :

```bash
MICROVM_VCPUS=30 MICROVM_MEM_MIB=15360 MICROVM_DISK_GB=200 \
MICROVM_MAX_VMS=2 MICROVM_MEM_HEADROOM_MIB=1024 \
./devsky-microvm start --os alpine
```

Le bas niveau reste disponible pour le diagnostic :

```bash
MICROVM_OS=debian ./up.sh 1   # tap, copie, config, Firecracker, attente SSH
./down.sh 1                   # arrêt, tap et disque éphémère
```

`up.sh` refuse tout hôte dont le nom n'est pas `debian` (R630) : aucune
microVM sur `baptiste-MS-7D18`.

## Réseau et isolation

Chaque slot a son tap (`fc-tap1`, `fc-tap2`), son IP invitée
(`172.16.1.2`, `172.16.2.2`) et sa passerelle hôte (`172.16.x.1`).
`up.sh` active le NAT sortant (MASQUERADE et forwarding) pour que les agents
puissent installer et appeler l'extérieur. Une table nft dédiée
(`inet devsky_microvm`) coupe les **nouvelles connexions invité → hôte** ;
les réponses établies et le SSH hôte → invité passent. Le disque de chaque
bail est une copie éphémère : aucun disque d'un bail précédent n'est réutilisé.

## Structure

```text
microvm/
  devsky-microvm   # manager 2 slots : start/stop/status/exec, état, nft
  up.sh            # tap, NAT, copie du disque, config, Firecracker, SSH
  down.sh          # arrêt, suppression du tap et du disque
  build.sh         # Alpine 3.22.2 + noyau + Firecracker + image 200 GiB
  build-debian.sh  # Debian 13 depuis l'image dorée + image 200 GiB
  cli.sh           # outil historique du banc, pas utilisé en production
  bench.sh         # mesures historiques, pas utilisé en production
  build/           # artefacts téléchargés (ignoré par Git)
  run/             # state.json, configs, logs série, pid, disques (ignoré)
```

## Limites assumées

- **Pas de snapshot ni de restauration** sur un slot microVM : le disque est
  éphémère et recréé à chaque bail. Les snapshots libvirt existants restent
  disponibles pour les VM du pool historique.
- **Pas d'IP publique par VM** : terminal et CLI passent par le R630
  (Funnel / SSH jump), le trafic sortant par le NAT.
- **Pas de vsock, jailer, GPU ni virtualisation imbriquée** : le `/dev/kvm`
  imbriqué du pool libvirt n'existe pas dans la microVM.
- **Alpine est minimal** (OpenSSH + sudo) ; `curl` n'y est pas installé.
- **200 GiB virtuels**, pas 200 GiB résidents : l'ext4 est creux et la RAM
  invitée est allouée paresseusement.

## Sécurité

L'utilisateur `devsky` de l'invité a `sudo` sans mot de passe : un locataire
qui entre dans sa VM est root **dans sa VM**, pas sur l'hôte. Le manager
tourne avec l'utilisateur du R630 et utilise `sudo -n` pour les tap, le
montage des copies Debian et nft. La clé privée de l'hôte
(`~/.ssh/id_ed25519`) et la clé de l'API sont autorisées dans les images ;
elles ne doivent pas être copiées dans un dépôt. `down.sh` et le manager
suppriment les disques à l'arrêt.

## Reste à faire

- Le slot 1 est libre ; vérifier le premier démarrage réel de production :
  `/api/vm/start` → `warm-8`/`warm-9`, `/api/exec`, `/api/vm/stop`, puis le
  deuxième slot et le troisième refus. Aucun démarrage réel n'a encore eu
  lieu.
- Ajouter `curl` (ou les outils d'agent) à l'image Alpine si un bail doit
  l'utiliser.
- Snapshots, disque persistant, IP publique et scheduler multi-hôtes restent
  hors de ce runtime.
