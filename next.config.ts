import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // hide the floating Next.js development badge (it covered the sidebar user card)
  devIndicators: false,
  experimental: {
    // job photos and signatures are sent through Server Actions
    serverActions: { bodySizeLimit: '12mb' },
  },
};

export default nextConfig;
