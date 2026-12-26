/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  distDir: process.env.LIZA_LOCAL_PREVIEW === '1' ? 'studio-dist' : 'dist',
  images: {
    unoptimized: true
  },
  eslint: {
    ignoreDuringBuilds: true
  },
};

export default nextConfig;
