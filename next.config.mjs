/** Anciennes pages Devsky → pages miroir Boat (les URLs publiées restent valides). */
const MOVED_DOCS = {
  '/fr/docs/installation': '/fr/docs/quickstart',
  '/fr/docs/premiere-vm': '/fr/docs/quickstart',
  '/fr/docs/tarifs': '/fr/docs/pricing',
  '/fr/docs/cli': '/fr/docs/cli-reference',
  '/fr/docs/cli/connexion': '/fr/docs/account',
  '/fr/docs/cli/start': '/fr/docs/machines',
  '/fr/docs/cli/terminal': '/fr/docs/ssh-access',
  '/fr/docs/cli/commandes': '/fr/docs/cli-reference',
  '/fr/docs/cli/snapshots': '/fr/docs/snapshots',
  '/fr/docs/cli/compte': '/fr/docs/account',
  '/fr/docs/machines/specs': '/fr/docs/machines',
  '/fr/docs/machines/os': '/fr/docs/machines',
  '/fr/docs/machines/cycle-de-vie': '/fr/docs/snapshots/stop',
  '/fr/docs/machines/outils': '/fr/docs/machines/tools',
  '/fr/docs/machines/limites': '/fr/docs/limits',
  '/fr/docs/acces/terminal-web': '/fr/docs/hosting',
  '/fr/docs/acces/ssh': '/fr/docs/ssh-access',
  '/fr/docs/acces/mots-de-passe': '/fr/docs/security/access',
  '/fr/docs/acces/tailscale': '/fr/docs/network-policy',
  '/fr/docs/snapshots/creer': '/fr/docs/snapshots',
  '/fr/docs/snapshots/restaurer': '/fr/docs/snapshots/resume-and-fork',
  '/fr/docs/snapshots/lister': '/fr/docs/snapshots/templates',
  '/fr/docs/snapshots/bonnes-pratiques': '/fr/docs/snapshots/whats-saved',
  '/fr/docs/compte/creer': '/fr/docs/account',
  '/fr/docs/compte/connexion': '/fr/docs/account',
  '/fr/docs/compte/depot': '/fr/docs/billing',
  '/fr/docs/facturation/blocs': '/fr/docs/billing',
  '/fr/docs/facturation/credit': '/fr/docs/billing',
  '/fr/docs/securite/isolation': '/fr/docs/security/isolation',
  '/fr/docs/securite/donnees': '/fr/docs/data-retention',
  '/fr/docs/securite/signaler': '/fr/docs/support',
  '/fr/docs/guides/agents': '/fr/docs/recipes/agent-on-repo',
  '/fr/docs/guides/agents-paralleles': '/fr/docs/recipes/parallel-agents',
  '/fr/docs/guides/remote-ssh': '/fr/docs/ssh-access/editors',
  '/fr/docs/guides/service-permanent': '/fr/docs/long-running-tasks/always-on-services',
  '/fr/docs/guides/venir-de-boat': '/fr/docs/migrating-from-box',
  '/fr/docs/api/introduction': '/fr/docs/api/v1',
  '/fr/docs/api/authentification': '/fr/docs/account',
  '/fr/docs/api/references': '/fr/docs/api/v1',
  '/fr/docs/api/erreurs': '/fr/docs/limits',
  '/fr/docs/aide/depannage': '/fr/docs/troubleshooting',
  '/fr/docs/aide/faq': '/fr/docs/faq',
  '/fr/docs/aide/statut': '/fr/docs/compliance',
  '/fr/docs/aide/contact': '/fr/docs/support',
  '/fr/docs/equipes': '/fr/docs/organizations',
  '/fr/docs/equipes/vm-partagees': '/fr/docs/organizations/shared-sandboxes',
  '/fr/docs/equipes/quel-solde-facture': '/fr/docs/organizations/active-wallet',
  '/fr/docs/equipes/sieges-limites-plafonds': '/fr/docs/organizations/seats-and-limits',
  '/fr/docs/equipes/deplacer-un-plan-personnel': '/fr/docs/organizations/move-personal-plan',
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', destination: '/landing-en.html' },
      ],
      /* /en -> landing-en.html en afterFiles : les routes app /en/*
         (connexion, inscription, compte) gardent la priorité sur le
         réécriture. En beforeFiles, la réécriture '/en/' avalait
         /en/* sur Vercel (404 sur /en/connexion, OK en local). */
      afterFiles: [
        { source: '/en', destination: '/landing-en.html' },
        { source: '/fr', destination: '/landing.html' },
        { source: '/get-started', destination: '/get-started.html' },
        { source: '/quickstart', destination: '/get-started.html' },
        { source: '/fr/get-started', destination: '/get-started-fr.html' },
        { source: '/fr/quickstart', destination: '/get-started-fr.html' },
        { source: '/run-agents', destination: '/run-agents.html' },
        { source: '/fr/run-agents', destination: '/run-agents-fr.html' },
        { source: '/long-running-tasks', destination: '/long-running-tasks.html' },
        { source: '/long-running-tasks/overview', destination: '/long-running-tasks.html' },
        { source: '/long-running-tasks/auto-stop', destination: '/long-running-tasks.html' },
        { source: '/long-running-tasks/always-on-services', destination: '/long-running-tasks.html' },
        { source: '/long-running-tasks/background-commands', destination: '/long-running-tasks.html' },
        { source: '/long-running-tasks/command-history', destination: '/long-running-tasks.html' },
        { source: '/fr/long-running-tasks', destination: '/fr/docs/long-running-tasks' },
        { source: '/fr/long-running-tasks/overview', destination: '/fr/docs/long-running-tasks' },
        { source: '/fr/long-running-tasks/auto-stop', destination: '/fr/docs/long-running-tasks/auto-stop' },
        { source: '/fr/long-running-tasks/always-on-services', destination: '/fr/docs/long-running-tasks/always-on-services' },
        { source: '/fr/long-running-tasks/background-commands', destination: '/fr/docs/long-running-tasks/background-commands' },
        { source: '/fr/long-running-tasks/command-history', destination: '/fr/docs/long-running-tasks/command-history' },
      ],
    };
  },
  async redirects() {
    return [
      ...Object.entries(MOVED_DOCS).map(([source, destination]) => ({
        source,
        destination,
        permanent: false,
      })),
    ];
  },
  async headers() {
    const noCache = [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }];
    return [
      { source: '/landing.html', headers: noCache },
      { source: '/landing-en.html', headers: noCache },
      { source: '/get-started.html', headers: noCache },
      { source: '/get-started-fr.html', headers: noCache },
      { source: '/run-agents.html', headers: noCache },
      { source: '/run-agents-fr.html', headers: noCache },
      { source: '/long-running-tasks.html', headers: noCache },
    ];
  },
};
export default nextConfig;
