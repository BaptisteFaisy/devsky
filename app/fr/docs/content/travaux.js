/* Pages « Exécuter un travail et le garder en marche » de la documentation Devsky. */

export default [
  {
    slug: 'guides/travaux-longue-duree',
    group: 'Guides',
    title: 'Exécuter un travail et le garder en marche',
    desc: 'VM sans arrêt automatique, commandes longues en arrière-plan, services qui redémarrent après une restauration, et où lire la sortie de vos commandes.',
    keywords: 'longue duree garder en marche auto-stop arriere-plan service permanent historique logs nohup systemd',
    blocks: [
      {
        t: 'p',
        text: "Une VM Devsky n'a **pas de minuteur d'arrêt** : elle tourne tant que vous ne l'arrêtez pas et que le crédit couvre les blocs de 30 minutes. Cette section explique comment garder un travail en marche, lancer une commande longue sans rester devant, faire revenir un processus après une restauration, et retrouver la sortie de vos commandes.",
      },
      { t: 'h2', text: 'Ce que vous cherchez' },
      {
        t: 'table',
        head: ['Vous voulez', 'Comment', 'Commande'],
        rows: [
          [
            'Que le travail tourne jusqu’à votre arrêt',
            'Rien à régler : il n’y a pas d’arrêt automatique. Surveillez le crédit.',
            '`devsky status`',
          ],
          [
            'Savoir quand tombe le prochain bloc',
            'Le solde, les heures restantes et le prochain débit sont dans le compte.',
            '`devsky status` ou `/fr/compte`',
          ],
          [
            'Une commande plus longue qu’un appel unique',
            'Lancez-la détachée dans la VM, avec sa sortie dans un fichier de log.',
            '`nohup … >~/logs/tache.log 2>&1 &`',
          ],
          [
            'Un processus qui revient après une restauration',
            'Un service activé au démarrage (systemd ou OpenRC), puis une snapshot du disque.',
            '[Services permanents](/fr/docs/long-running-tasks/always-on-services)',
          ],
          [
            'La sortie d’une commande passée',
            'Le fichier de log que vous avez redirigé, ou le journal du service.',
            '`tail ~/logs/tache.log`, `journalctl -u monapp`',
          ],
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Un arrêt simple rend la machine au pool',
        text: "`devsky stop` éteint la VM et libère le slot : le prochain `devsky start` peut être une autre machine du pool. Pour retrouver le même disque — services activés et fichiers de log compris — prenez une **snapshot** avant d’arrêter, ou conservez la session depuis `/fr/compte` (la VM reste alors en pause, réservée à votre compte).",
      },
      { t: 'h2', text: 'Ce qui revient après une restauration' },
      {
        t: 'table',
        head: ['Processus', 'Après une restauration depuis une snapshot'],
        rows: [
          ['Un service activé au démarrage (systemd, OpenRC)', 'Il redémarre tout seul au boot de la VM restaurée.'],
          ['Un processus lancé à la main (serveur de dev, tâche `nohup`, tunnel)', 'Il ne revient pas : relancez-le, ou faites-en un service.'],
          ['Une commande en arrière-plan encore en cours à l’arrêt', 'Elle s’arrête avec la VM.'],
        ],
      },
      {
        t: 'cards',
        items: [
          {
            title: 'Arrêt automatique',
            desc: 'Il n’y en a pas : ce qui arrête une VM, et comment lire le prochain débit.',
            href: '/fr/docs/long-running-tasks/auto-stop',
          },
          {
            title: 'Services permanents',
            desc: 'Un service systemd ou OpenRC qui redémarre après une restauration.',
            href: '/fr/docs/long-running-tasks/always-on-services',
          },
          {
            title: 'Commandes en arrière-plan',
            desc: 'Lancer un travail long, suivre sa sortie, lire son code de sortie, l’arrêter.',
            href: '/fr/docs/long-running-tasks/background-commands',
          },
          {
            title: 'Historique des commandes',
            desc: 'Où retrouver la sortie de vos commandes et de vos processus.',
            href: '/fr/docs/long-running-tasks/command-history',
          },
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Version anglaise',
        text: "La même section, en anglais, est publiée à l’adresse `/long-running-tasks`.",
      },
    ],
  },

  {
    slug: 'guides/travaux-longue-duree/arret-auto',
    group: 'Guides',
    title: 'Arrêt automatique : il n’y en a pas',
    desc: 'Aucun délai, rien à prolonger : une VM Devsky tourne jusqu’à votre arrêt ou jusqu’à épuisement du crédit.',
    keywords: 'auto-stop arret automatique delai ttl prolonger duree illimitee credit blocs',
    blocks: [
      {
        t: 'p',
        text: "Il n’y a **pas d’arrêt automatique** sur Devsky : pas de délai au démarrage, pas de date limite à prolonger, pas d’option à désactiver. Une VM démarre, puis elle continue de tourner — et d’être facturée par blocs — jusqu’à ce que l’une des deux choses ci-dessous se produise.",
      },
      { t: 'h2', text: 'Ce qui arrête vraiment une VM' },
      {
        t: 'ul',
        items: [
          "**Vous l’arrêtez** : `devsky stop` (ou le bouton d’arrêt sur `/fr/compte`). Le bloc de 30 minutes en cours reste dû, en entier.",
          '**Le crédit ne peut plus payer le bloc suivant** : chaque bloc coûte 0,01 $. Quand le solde ne suffit plus, la facturation arrête la VM — et le travail en cours avec elle. Rechargez le compte, puis redémarrez.',
        ],
      },
      {
        t: 'p',
        text: "C’est aussi la seule façon dont une VM peut « s’arrêter toute seule » : pas un minuteur, mais un solde vide. Si une machine s’est arrêtée sans que vous le demandiez, vérifiez d’abord le crédit.",
      },
      { t: 'h2', text: 'Lire le prochain débit' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Depuis votre poste',
        code: `devsky status            # compte, VM en cours, prochain débit
# sur le site : /fr/compte (solde, heures restantes, compte à rebours)`,
      },
      {
        t: 'kv',
        items: [
          ['Un bloc', '0,01 $ toutes les 30 minutes tant que la VM tourne'],
          ['Une journée', '0,48 $'],
          ['1 $ de crédit', '100 blocs, soit 50 heures de VM'],
          ['5 $ de crédit', '250 heures, soit environ 10 jours'],
          ['Durée maximale', 'Aucune — seulement votre crédit'],
        ],
      },
      { t: 'h2', text: 'Garder une VM en marche' },
      {
        t: 'steps',
        items: [
          {
            title: 'Déposez le crédit pour la durée visée',
            text: 'Calculez large : un travail qui tourne 24/7 consomme 0,48 $ par jour et par VM.',
          },
          {
            title: 'Vérifiez le solde et le prochain débit',
            text: '`devsky status` ou `/fr/compte`, avant de lancer un travail long.',
          },
          {
            title: 'N’arrêtez pas la VM pour une pause',
            text: 'Pour mettre du travail en pause sans perdre le disque, prenez une snapshot (`devsky snapshot`) ou conservez la session depuis `/fr/compte` : la restauration repart du même disque.',
          },
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Snapshot avant la panne de crédit',
        text: "Quand le crédit est épuisé, c’est la facturation qui arrête la VM — vous n’avez plus la main pour sauvegarder à ce moment-là. Si le disque compte, prenez la snapshot **avant** de tomber à zéro.",
      },
    ],
  },

  {
    slug: 'guides/travaux-longue-duree/services-permanents',
    group: 'Guides',
    title: 'Services permanents, 24/7',
    desc: 'Un service systemd (Debian) ou OpenRC (Alpine) activé au démarrage, et une snapshot pour le retrouver après un arrêt.',
    keywords: 'service permanent 24/7 systemd openrc daemon toujours actif redemarrage bot worker',
    blocks: [
      {
        t: 'p',
        text: 'Pour faire tourner un serveur, un bot ou un worker en continu, deux choses : **du crédit** sur le compte (il n’y a pas d’arrêt automatique à désactiver — voir [Arrêt automatique](/fr/docs/long-running-tasks/auto-stop)), et **le processus en service activé au démarrage**. Un service installé dans `/etc` fait partie du disque : après une restauration, il repart tout seul.',
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Runtime à installer',
        text: "Les images sont minimales (`git`, `sudo`, SSH) : installez d’abord le runtime de votre application dans la VM (Node.js, Python…). `ExecStart` ci-dessous suppose Node.js installé.",
      },
      { t: 'h2', text: 'Debian : un service systemd' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM — /etc/systemd/system/monapp.service',
        code: `[Unit]
Description=Mon application
After=network.target

[Service]
User=devsky
WorkingDirectory=/home/devsky/monapp
ExecStart=/usr/bin/node server.js
Restart=always

[Install]
WantedBy=multi-user.target`,
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Activer et vérifier',
        code: `sudo systemctl daemon-reload
sudo systemctl enable --now monapp
sudo systemctl status monapp     # l'état du service
journalctl -u monapp -f          # ses journaux, en direct`,
      },
      {
        t: 'p',
        text: '`Restart=always` relance aussi le processus s’il plante, pas seulement au démarrage de la VM.',
      },
      { t: 'h2', text: 'Alpine : un service OpenRC' },
      {
        t: 'p',
        text: 'Alpine n’utilise pas systemd. Le service équivalent est un script OpenRC, activé avec `rc-update` :',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM — /etc/init.d/monapp',
        code: `#!/sbin/openrc-run
name="Mon application"
description="Mon application"
directory="/home/devsky/monapp"
command="/usr/bin/node"
command_args="server.js"
command_background="yes"
pidfile="/run/\${RC_SVCNAME}.pid"
output_log="/var/log/monapp.log"
error_log="/var/log/monapp.log"

depend() {
    need net
}`,
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Activer et vérifier',
        code: `sudo chmod +x /etc/init.d/monapp
sudo rc-update add monapp default    # démarre au boot
sudo rc-service monapp start
sudo rc-service monapp status
tail -f /var/log/monapp.log          # ses journaux`,
      },
      { t: 'h2', text: 'Après un arrêt : la snapshot' },
      {
        t: 'p',
        text: "Un `devsky stop` simple rend la machine au pool : votre service, sur son disque, ne suit pas vers la prochaine machine. Prenez une **snapshot** après avoir activé le service — la définition du service part dans le disque — puis restaurez quand vous voulez repartir :",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Depuis votre poste',
        code: `devsky snapshot          # sauvegarde le disque, éteint la VM, libère le slot
devsky snapshots         # liste vos snapshots
devsky restore <id>      # une VM neuve depuis la snapshot (un bloc facturé)

# à la restauration, le service activé repart tout seul :
devsky terminal 1        # puis : systemctl status monapp  (ou rc-service monapp status)`,
      },
      {
        t: 'table',
        head: ['Processus', 'Après l’arrêt puis la restauration'],
        rows: [
          ['Service activé au démarrage, snapshot prise', 'Il redémarre tout seul.'],
          ['Processus lancé à la main, snapshot prise', 'Il ne revient pas : relancez-le, ou faites-en un service.'],
          ['Aucune snapshot, arrêt simple', 'Le disque retourne au pool : restaurez la dernière snapshot, si elle existe.'],
        ],
      },
      { t: 'h2', text: 'Atteindre le service' },
      {
        t: 'p',
        text: "Devsky n’attribue pas d’URL publique automatique aux ports de la VM. Le moyen fiable : un tunnel SSH vers votre poste — l’option `-L` ajoutée à la même connexion SSH que celle que `devsky terminal` affiche. Pour un service qui écoute sur le port 3000 de la VM, ajoutez `-L 3000:localhost:3000` à cette commande, puis ouvrez `http://localhost:3000` chez vous.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Depuis votre poste',
        code: `ssh -L 3000:localhost:3000 devsky@<votre-vm-ou-son-ip>  # la commande de devsky terminal, avec -L en plus
# puis ouvrez http://localhost:3000 chez vous`,
      },
      {
        t: 'cards',
        items: [
          {
            title: 'Faire tourner un service (guide court)',
            desc: 'La variante courte : service, snapshot, surveillance du crédit.',
            href: '/fr/docs/long-running-tasks/always-on-services',
          },
          {
            title: 'Commandes en arrière-plan',
            desc: 'Un travail long sans service : `nohup`, suivi et arrêt.',
            href: '/fr/docs/long-running-tasks/background-commands',
          },
        ],
      },
    ],
  },

  {
    slug: 'guides/travaux-longue-duree/arriere-plan',
    group: 'Guides',
    title: 'Commandes en arrière-plan',
    desc: 'Lancer un travail long dans la VM, suivre sa sortie dans un fichier de log, lire son code de sortie et l’arrêter.',
    keywords: 'arriere-plan tache longue nohup detache build serveur dev systemd-run logs',
    blocks: [
      {
        t: 'p',
        text: "Un appel unique attend la fin de la commande. Pour un travail long — compilation, installation, traitement de données, serveur de dev — lancez-le **détaché dans la VM**, puis détachez-vous : le travail continue pendant que vous fermez votre terminal. Devsky n’a pas de mode « détaché » côté API : c’est la VM qui porte le travail, avec `nohup`, un service ou `systemd-run`.",
      },
      { t: 'h2', text: 'Un appel unique, pour les commandes courtes' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Depuis votre poste',
        code: `devsky connect 'uname -a'      # exécute dans la VM, affiche la sortie
devsky connect './tests.sh'   # la CLI attend au plus 70 secondes`,
      },
      {
        t: 'p',
        text: "La sortie d’un appel unique s’affiche une fois, chez vous : rien n’est conservé dans la VM sauf si la commande redirige elle-même vers un fichier (voir [Historique des commandes](/fr/docs/long-running-tasks/command-history)). Les appels longs passent par les motifs ci-dessous.",
      },
      { t: 'h2', text: 'Lancer un travail long, puis partir' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM (devsky terminal 1)',
        code: `mkdir -p ~/logs
cd ~/monapp
nohup npm run build >~/logs/build.log 2>&1 &
echo $!                        # le PID, notez-le`,
      },
      {
        t: 'p',
        text: "Vous pouvez aussi lancer le même travail en un seul appel court depuis votre poste — l’appel se termine tout de suite, le travail reste dans la VM :",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Depuis votre poste',
        code: `devsky connect 'mkdir -p ~/logs && cd ~/monapp && nohup npm run build >~/logs/build.log 2>&1 & echo lance'`,
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Suivre la sortie, depuis la VM',
        code: `tail -f ~/logs/build.log      # en direct ; Ctrl+C sort du suivi, pas du travail
ps aux | grep 'npm run build'  # encore en cours ?`,
      },
      { t: 'h2', text: 'Lire le code de sortie à la fin' },
      {
        t: 'p',
        text: "Un travail détaché ne rend pas son code de sortie à un appelant. Écrivez-le dans un fichier, avec le même travail :",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `nohup sh -c 'npm run build; echo $? > ~/logs/build.exit' >~/logs/build.log 2>&1 &
# plus tard :  cat ~/logs/build.exit   →  0 si le build a réussi`,
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Pas de reprise automatique',
        text: "Si un appel unique expire ou échoue en route, Devsky ne relance rien tout seul. Avant de relancer un travail, vérifiez qu’il n’est pas déjà en cours dans la VM (`ps`, fichier de log) — une relance en double peut coûter un bloc… ou casser un fichier partagé.",
      },
      { t: 'h2', text: 'Debian : systemd-run, sans unité permanente' },
      {
        t: 'p',
        text: "Sur Debian, `systemd-run` lance une commande comme service temporaire : journal intégré, arrêt propre, pas de fichier d’unité à écrire. Idéal pour un serveur de dev ou un job ponctuel :",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM (Debian uniquement)',
        code: `sudo systemd-run --unit=monbuild --working-directory=/home/devsky/monapp npm run build
journalctl -u monbuild -f        # la sortie, en direct
systemctl status monbuild        # en cours ? code de sortie ?
sudo systemctl stop monbuild     # arrêter le travail`,
      },
      { t: 'h2', text: 'Arrêter un travail en arrière-plan' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `kill <pid>                       # SIGTERM sur le travail nohup
pkill -f 'npm run build'         # … ou par motif de commande
systemctl stop monbuild          # … ou un service systemd-run / activé`,
      },
      {
        t: 'p',
        text: 'Commencez par le signal doux (`kill`, `systemctl stop`) : le travail a le temps de fermer ses fichiers. Le `kill -9` ne sert que si le processus ne répond plus.',
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Ce qui arrête un travail en arrière-plan',
        text: "Fermer votre terminal ou votre poste : non, `nohup` continue dans la VM. **Arrêter la VM** (`devsky stop`, snapshot, ou arrêt pour crédit épuisé) : oui, le travail s’arrête avec elle et ne revient pas à la restauration. Pour survivre à un redémarrage de la VM, installez-le en [service permanent](/fr/docs/long-running-tasks/always-on-services).",
      },
    ],
  },

  {
    slug: 'guides/travaux-longue-duree/historique-commandes',
    group: 'Guides',
    title: 'Historique des commandes et journaux',
    desc: 'Devsky ne collecte pas vos sorties : journaux systemd, fichiers de log redirigés, et lecture après restauration depuis une snapshot.',
    keywords: 'historique logs journaux sortie journalctl tail ps processus sortie passee',
    blocks: [
      {
        t: 'p',
        text: "Soyons directs : **Devsky ne collecte pas la sortie de vos commandes**. Il n’y a ni commande `devsky history`, ni panneau d’historique dans le compte. Ce que vous relisez plus tard, c’est ce qui vit **dans la VM** : le journal d’un service, ou le fichier de log que votre commande a écrit. Tout est sur le disque de la VM — donc disponible tant qu’elle tourne, et après restauration si le disque revient (snapshot ou session conservée).",
      },
      { t: 'h2', text: 'Où est la sortie, selon la source' },
      {
        t: 'table',
        head: ['Source', 'Relire la sortie'],
        rows: [
          [
            'Un service systemd (Debian)',
            '`journalctl -u monapp` · `--since today` pour la journée · `-f` pour suivre en direct',
          ],
          [
            'Un service OpenRC (Alpine)',
            'Le fichier désigné par `output_log` / `error_log` : `tail -f /var/log/monapp.log`',
          ],
          [
            'Une tâche `nohup` ou `systemd-run`',
            'Le fichier de log de votre redirection : `tail -f ~/logs/tache.log`',
          ],
          [
            'Votre shell interactif',
            '`history` dans ce shell ; l’historique du shell est écrit sur le disque de la VM',
          ],
          [
            'Un appel unique `devsky connect « cmd »`',
            'Affichée une fois chez vous. Pour la garder : redirigez dans la VM, ex. `>~/logs/cmd.log 2>&1`',
          ],
        ],
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Le réflexe à prendre',
        text: "Pour tout travail dont vous voudrez relire la sortie : `~/logs/<tache>.log` pour la sortie, `~/logs/<tache>.exit` pour le code de sortie (voir [Commandes en arrière-plan](/fr/docs/long-running-tasks/background-commands)).",
      },
      { t: 'h2', text: 'Voir les processus en cours' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `# Debian — les plus gourmands d'abord :
ps aux --sort=-%mem | head -20
ps aux --sort=-%cpu | head -20

# Alpine (busybox) :
ps
top -b -n 1 | head -20`,
      },
      { t: 'h2', text: 'Après l’arrêt de la VM' },
      {
        t: 'p',
        text: "Un `devsky stop` simple rend la machine au pool : ses fichiers de log partent avec son disque, et vous ne pouvez plus les lire. Deux voies pour les retrouver :",
      },
      {
        t: 'ul',
        items: [
          "**Snapshot prise avant l’arrêt** : `devsky restore <id>` ramène le même disque dans une VM neuve (un bloc facturé) — logs et services compris. C’est la voie à privilégier.",
          '**Session conservée** depuis `/fr/compte` (« Conserver les données de la session ») : la VM reste en pause, réservée à votre compte, et le prochain démarrage reprend le même disque.',
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Sans snapshot ni session conservée, pas de relecture',
        text: "Si la VM a été rendue au pool sans snapshot, il n’y a aucun endroit où Devsky aurait gardé vos logs : le disque a été rendu. Prenez l’habitude de snapshooter avant un arrêt dont vous voudrez relire la sortie.",
      },
      {
        t: 'p',
        text: "À ne pas confondre : `devsky status` et `/fr/compte` montrent votre **facturation** (blocs débités, prochain débit, solde), pas le détail de vos commandes. L’historique des commandes, lui, se construit dans la VM — journaux et fichiers de log ci-dessus.",
      },
    ],
  },
];
