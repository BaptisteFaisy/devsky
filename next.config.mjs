/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', destination: '/landing.html' },
        { source: '/en', destination: '/landing-en.html' },
        { source: '/en/', destination: '/landing-en.html' },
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
