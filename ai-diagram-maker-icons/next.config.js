/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'icons.terrastruct.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

module.exports = nextConfig;
