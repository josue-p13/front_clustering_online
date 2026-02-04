import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Turbopack config vacío para silenciar el warning
  turbopack: {},
  
  // Webpack config para cuando se use explícitamente
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push({
        '@aws-sdk/client-s3': 'commonjs @aws-sdk/client-s3',
        '@aws-sdk/lib-storage': 'commonjs @aws-sdk/lib-storage',
      });
    }
    return config;
  },
};

export default nextConfig;
