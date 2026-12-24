import type { MetadataRoute } from 'next';
import { ALGORITHMS } from '@/lib/algorithms';
import { SITE_URL } from '@/lib/utils';

const PAGES = ['/', '/visualizer', '/learn', '/playground', '/profiler', '/community', '/ai-assistant', '/privacy'];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...PAGES, ...ALGORITHMS.map((a) => a.href)].map((path) => ({ url: new URL(path, SITE_URL).href }));
}
