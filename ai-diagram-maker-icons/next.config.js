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
    // Optimize for icon delivery
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [16, 32, 48, 64, 96, 128, 256],
    imageSizes: [16, 24, 32, 48, 64],
  },

  // Add cache headers for static assets
  async headers() {
    return [
      {
        // Cache icons aggressively (1 year)
        source: '/icons/:category/:filename*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, HEAD, OPTIONS',
          },
        ],
      },
      {
        // General static assets
        source: '/icons/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
