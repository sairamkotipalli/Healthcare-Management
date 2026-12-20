import type { NextConfig } from 'next';

/**
 * The browser only talks to this site; /api and /uploads are passed on to the Java server. One address
 * for both means no CORS and no server address in the browser code. Set BACKEND_URL when hosting.
 */
const backend = (process.env.BACKEND_URL || 'http://localhost:8080').replace(/\/$/, '');

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: __dirname },
  rewrites: async () => [
    { source: '/api/:path*', destination: `${backend}/api/:path*` },
    { source: '/uploads/:path*', destination: `${backend}/uploads/:path*` },
  ],
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ],
  }],
};

export default config;
