/* Texte de contexte par section de la documentation Boat.
   `boat` décrit ce que couvre la section chez Boat, `devsky` ce que Devsky
   propose réellement. Les pages sans contenu propre s'appuient dessus. */

export const GUIDE_GROUPS = {
  Démarrage: {
    boat: "Le parcours d'entrée de Boat : installer la CLI, comprendre les sandboxes, les plans et les tarifs, créer un compte.",
    devsky: "Devsky se reçoit en une commande : l'installeur, une connexion par code de terminal, puis `devsky start` pour une VM Debian ou Alpine facturée 0,02 $/h.",
  },
  "Cas d'usage": {
    boat: "Des recettes complètes pour les agents de code, la CI, les évaluations et l'intégration des sandboxes dans un produit.",
    devsky: "Devsky fournit la VM, git et le terminal ; les agents s'installent dedans. Les recettes Devsky couvrent l'agent sur un dépôt et plusieurs agents en parallèle.",
  },
  "Se connecter": {
    boat: "SSH, éditeurs, bureau à distance et URLs publiques pour atteindre un sandbox.",
    devsky: "Devsky donne SSH root avec un mot de passe par bail et un terminal web. Il n'y a ni bureau à distance ni URL publique par port.",
  },
  "Travail longue durée": {
    boat: "Garder un sandbox en vie, l'arrêter automatiquement, lancer des commandes en arrière-plan et relire leur historique.",
    devsky: "Une VM tourne sans durée maximale tant que le crédit couvre les blocs de 30 minutes ; elle s'arrête à l'épuisement du solde. Les services se gèrent avec systemd ou OpenRC.",
  },
  Environnements: {
    boat: "Des environnements réutilisables : dépôts clonés, secrets, registres privés et scripts d'installation appliqués à chaque nouveau sandbox.",
    devsky: "Devsky a des environnements par compte : dépôts clonés, variables et fichiers secrets chiffrés, scripts de setup par dépôt, profils de credentials IA et politique réseau sortante, versionnés et applicables par upgrade. Pas d'environnements d'organisation.",
  },
  "Arrêt et snapshots": {
    boat: "Arrêter, reprendre, cloner et sauvegarder un sandbox, avec la vitesse de reprise et le contenu exact d'une snapshot.",
    devsky: "`devsky stop` rend la machine, `devsky snapshot` garde le disque, `devsky restore` en crée une VM neuve avec un bloc facturé.",
  },
  Machines: {
    boat: "Tailles de sandbox, outils préinstallés, changement de taille, virtualisation imbriquée et démarrage rapide.",
    devsky: "Deux tailles au choix au démarrage : 30 vCPU / 15 Go ou 4 vCPU / 8 Go, avec 200 Go de SSD, en Debian 13 (ou Alpine via la CLI). La taille ne change pas pendant le bail.",
  },
  "Agents intégrés": {
    boat: "Claude Code, Codex et les autres agents exécutés par Boat, avec leurs clés, conversations, harnais et mode ordinateur.",
    devsky: "Pas d'agents intégrés : vous installez Claude Code, Codex ou un autre agent dans la VM et l'exécutez avec vos propres identifiants.",
  },
  Équipes: {
    boat: "Organisations, sièges, portefeuille partagé et sandboxes partagées entre membres.",
    devsky: "Un compte est personnel : pas d'organisation ni de siège. Le partage se fait dans la VM, par clés SSH et utilisateurs Unix.",
  },
  "Sécurité et données": {
    boat: "Isolation, contrôle d'accès, chiffrement, clés client, politique réseau, conformité et rétention des données.",
    devsky: "Chaque VM est un invité KVM distinct, avec son disque et son mot de passe. Il n'y a ni politique réseau configurable ni clé client.",
  },
  Aide: {
    boat: "Dépannage, FAQ, support et migration depuis Box.",
    devsky: "Dépannage, FAQ et contact. La migration depuis Box ne s'applique pas ; la correspondance des commandes Boat vers Devsky est dans le guide des agents.",
  },
  "Facturation et limites": {
    boat: "Plan mensuel, portefeuille, dépassement, cartes, factures et limites par plan.",
    devsky: "Pas de plan : un solde prépayé en USDC ou SOL, débité par blocs de 30 minutes à 0,01 $, et un arrêt automatique quand il est épuisé.",
  },
  "Compte et clés API": {
    boat: "Comptes, connexion et clés API avec portées, création, stockage, rotation et révocation.",
    devsky: "Compte e-mail et mot de passe, session de 30 jours. Pas de clé API publique : la CLI utilise un jeton de session signé.",
  },
  "Événements et supervision": {
    boat: "Webhooks signés et export OpenTelemetry des métriques et événements de sandbox.",
    devsky: "Pas de webhooks ni d'export OpenTelemetry. L'état se lit dans l'espace client et avec `devsky status`.",
  },
  Référence: {
    boat: "La référence de la CLI, des SDK Python et TypeScript et de l'API HTTP.",
    devsky: "La CLI `devsky` est la seule interface ; les routes HTTP du site sont documentées dans la section API.",
  },
  API: {
    boat: "L'API HTTP versionnée de Boat : authentification, enveloppes, erreurs et endpoints.",
    devsky: "Devsky n'a pas d'API publique versionnée. Les routes utilisées par le site et la CLI sont décrites dans `/fr/docs/api/v1`.",
  },
};

/* Texte commun aux pages de référence API. */
export const API_GROUP_TEXT = {
  boat: "Cette page fait partie de la référence de l'API HTTP de Boat : méthode, chemin, paramètres, réponses et codes d'erreur.",
  devsky: "Devsky n'expose pas cet endpoint. Les routes réelles du site (compte, paiement, CLI, appareil) sont listées dans `/fr/docs/api/v1`.",
};
