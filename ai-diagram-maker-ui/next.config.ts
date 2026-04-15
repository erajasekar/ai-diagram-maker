import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow ngrok and other dev tunnels to access _next resources in development
  allowedDevOrigins: ['*.ngrok-free.app', '*.ngrok.io'],
  devIndicators: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // Don't bundle these on the server:
  // - @terrastruct/d2: preserves file structure needed for WASM loading
  serverExternalPackages: ['@terrastruct/d2'],

  // Explicitly include D2 WASM and worker files in the output
  outputFileTracingIncludes: {
    '/api/**': [
      './node_modules/@terrastruct/d2/dist/node-esm/**/*',
    ],
  },
  
  // Turbopack configuration (Next.js 16+ default)
  turbopack: {
    rules: {
      '*.wasm': {
        loaders: ['file-loader'],
        as: '*.wasm',
      },
    },
  },

  webpack: (config, { isServer }) => {
    if (isServer) {
      // Add rule for WASM files to be treated as assets
      config.module.rules.push({
        test: /\.wasm$/,
        type: 'asset/resource',
      });

      // Ensure worker files are preserved as assets
      config.module.rules.push({
        test: /worker\.js$/,
        type: 'asset/resource',
      });
    }

    return config;
  },
};

export default nextConfig;
