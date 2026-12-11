/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      /* La documentation est en français sous /fr/docs ; /docs reste l'URL
         évidente depuis le site anglais. */
      { source: '/docs', destination: '/fr/docs', permanent: false },
      { source: '/docs/:path*', destination: '/fr/docs/:path*', permanent: false },
      /* Les ressources sont écrites en français, sous /fr/ressources ; /ressources
         reste l'URL évidente depuis le site anglais. /blog garde une redirection
         pour les anciens liens. */
      { source: '/ressources', destination: '/fr/ressources', permanent: false },
      { source: '/blog', destination: '/fr/ressources', permanent: false },
      { source: '/fr/blog', destination: '/fr/ressources', permanent: false },
      { source: '/comparateur', destination: '/compare', permanent: false },
    ];
  },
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
