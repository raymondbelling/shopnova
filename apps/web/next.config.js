/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@shopnova/types', '@shopnova/ui'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'picsum.photos' },
    ],
  },
  experimental: { serverActions: { allowedOrigins: ['localhost:3000'] } },
};

module.exports = nextConfig;
