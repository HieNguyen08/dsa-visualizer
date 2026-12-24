import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/utils';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/admin', '/profile', '/auth/', '/sandbox/'] },
    sitemap: new URL('/sitemap.xml', SITE_URL).href,
  };
}
