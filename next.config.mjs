/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      /* La documentation est en français sous /fr/docs ; /docs reste l'URL
         évidente depuis le site anglais. */
      { source: '/docs', destination: '/fr/docs', permanent: false },
      { source: '/docs/:path*', destination: '/fr/docs/:path*', permanent: false },
      /* Le blog est écrit en français, sous /fr/blog ; /blog reste l'URL
         évidente depuis le site anglais. */
      { source: '/blog', destination: '/fr/blog', permanent: false },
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
      ],
    };
  },
  async headers() {
    const noCache = [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }];
    return [
      { source: '/landing.html', headers: noCache },
      { source: '/landing-en.html', headers: noCache },
    ];
  },
};
export default nextConfig;
