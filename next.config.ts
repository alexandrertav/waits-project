import type { NextConfig } from 'next';
import { draftSections } from './src/routing/release-pages.ts';

const publishedOnly = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV === 'production'
  : process.env.NODE_ENV === 'production';

export default {
  trailingSlash: true,
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  env: { NEXT_PUBLIC_PUBLISHED_ONLY: String(publishedOnly) },
  async rewrites() {
    return {
      beforeFiles: publishedOnly ? draftSections.map(section => ({
        source: section + '/:path*',
        destination: '/404',
      })) : [],
    };
  },
  async redirects() {
    if (!publishedOnly) return [];
    return [
      { source: '/build/tutorial/enclosure/', destination: '/build/', permanent: false },
      { source: '/sender-panel/index.html', has: [{ type: 'header', key: 'sec-fetch-dest', value: 'document' }], destination: '/build/?step=panel', permanent: false },
    ];
  },
} satisfies NextConfig;
