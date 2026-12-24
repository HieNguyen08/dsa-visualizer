import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

// Next.js injects inline bootstrap scripts, so 'unsafe-inline' stays for scripts;
// everything else is limited to this origin.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://lh3.googleusercontent.com https://avatars.githubusercontent.com",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? ' ws:' : ''}`,
  "frame-src 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

// The playground runs learner code in this document: an opaque origin with no
// network access, cookies or access to the parent page.
const sandboxCsp =
  "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; frame-ancestors 'self'";

const commonHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/((?!sandbox/).*)',
        headers: [...commonHeaders, { key: 'Content-Security-Policy', value: csp }],
      },
      {
        source: '/sandbox/:path*',
        headers: [...commonHeaders, { key: 'Content-Security-Policy', value: sandboxCsp }],
      },
    ];
  },
  async redirects() {
    return [
      { source: '/visualizer/dijkstra', destination: '/visualizer/graph-algorithms', permanent: false },
    ];
  },
};

export default nextConfig;
