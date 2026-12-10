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
    ];
  },
};
export default nextConfig;
