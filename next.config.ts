import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // self-contained build in .next/standalone for cPanel (Setup Node.js App) hosting
  output: 'standalone',
  // keep the server bundle lean: design screenshots, the old static demo, source files and the
  // macOS-only image library are not needed on the Linux server (images are served as-is).
  outputFileTracingExcludes: {
    '/**': ['./design-options/**', './deploy/**', './legacy-demo/**', './src/**', './uploads/**', './node_modules/@img/**', './node_modules/sharp/**'],
  },
  images: { unoptimized: true },
  // hide the floating Next.js development badge (it covered the sidebar user card)
  devIndicators: false,
  experimental: {
    // job photos and signatures are sent through Server Actions
    serverActions: { bodySizeLimit: '12mb' },
  },
};

export default nextConfig;
