import type { MetadataRoute } from 'next';

const siteUrl = (
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.NEXTAUTH_URL ||
  'https://greenpato.ru'
).replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: [
        '/catalog',
        '/crop-guides',
        '/user-dashboard',
        '/dashboard',
        '/crops',
        '/shopping-cart',
      ],
      disallow: ['/login', '/forbidden'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
