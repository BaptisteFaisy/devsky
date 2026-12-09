/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return { beforeFiles: [{ source: '/', destination: '/landing.html' }] };
  },
  async headers() {
    return [{ source: '/landing.html', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] }];
  },
};
export default nextConfig;
