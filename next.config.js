/** @type {import('next').NextConfig} */
const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
});

const nextConfig = {
  reactStrictMode: false,
  experimental: {
    serverComponentsExternalPackages: ['socket.io', 'bcryptjs', 'jsonwebtoken'],
    // Increase server body size limit for large video uploads
    serverActionsBodySizeLimit: '4gb',
  },
  webpack: (config) => {
    config.externals.push({
      bufferutil: 'bufferutil',
      'utf-8-validate': 'utf-8-validate',
    });
    return config;
  },
};

module.exports = withPWA(nextConfig);