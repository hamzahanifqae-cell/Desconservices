import type { NextConfig } from 'next';

// A new value for every build, written into the pages and into /api/ping: when they differ, the page is from an older version.
// Kept in process.env so the build's worker processes all use the same one.
process.env.APP_BUILD ??= process.env.NODE_ENV === 'production' ? Date.now().toString(36) : 'dev';

const nextConfig: NextConfig = {
  env: { APP_BUILD: process.env.APP_BUILD },
  // self-contained build in .next/standalone for cPanel (Setup Node.js App) hosting
  output: 'standalone',
  // keep the server bundle lean: design screenshots, the old static demo, source files and the
  // macOS-only image library are not needed on the Linux server (images are served as-is).
  outputFileTracingExcludes: {
    '/**': ['./design-options/**', './deploy/**', './legacy-demo/**', './src/**', './uploads/**', './backups/**', './node_modules/@img/**', './node_modules/sharp/**'],
  },
  images: { unoptimized: true },
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' }, // taking a photo in a form does not need these
        // browsers only obey this on https, so it has no effect on localhost
        ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=15552000' }] : []),
      ] },
      // kept on the phone for a day, then renewed quietly in the background
      { source: '/logos/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
  // hide the floating Next.js development badge (it covered the sidebar user card)
  devIndicators: false,
  experimental: {
    // job photos and signatures are sent through Server Actions
    serverActions: { bodySizeLimit: '12mb' },
  },
};

export default nextConfig;
