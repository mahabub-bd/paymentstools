/** @type {import('next').NextConfig} */
const apiBase = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

const nextConfig = {
  // Enable standalone bundle in Linux/Docker builds (avoids Windows symlink EPERM during local builds)
  output: process.env.NEXT_OUTPUT_STANDALONE === '1' ? 'standalone' : undefined,
  poweredByHeader: false,
  compress: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_API_BASE_URL: apiBase,
    NEXT_PUBLIC_VISITS_API_URL:
      process.env.NEXT_PUBLIC_VISITS_API_URL || process.env.VITE_VISITS_API_URL || '',
  },
  async rewrites() {
    // In local dev (when NEXT_PUBLIC_API_BASE_URL is empty), proxy /api/* to the NestJS backend
    if (apiBase) return [];
    const backendOrigin = (
      process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:8080'
    ).replace(/\/+$/, '');
    return [
      {
        source: '/api/:path*',
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
