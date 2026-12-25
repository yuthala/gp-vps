import type { MetadataRoute } from 'next';

const siteUrl = (
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.NEXTAUTH_URL ||
  'https://greenpato.ru'
).replace(/\/+$/, '');

const sitemapPaths = [
  '/',
  '/catalog',
  '/catalog/zubok',
  '/catalog/odnozubok',
  '/catalog/bulb',
  '/catalog/luksevok',
  '/catalog/luckshernushka',
  '/catalog/shalotsevok',
  '/catalog/shalotchernushka',
  '/crops',
  '/crop-guides/garlic',
  '/crop-guides/onion',
  '/crop-guides/shalot',
  '/booking',
  '/pdf/policy.pdf',
  '/pdf/public-offer.pdf',
  '/pdf/agreement_pd.pdf',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return sitemapPaths.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified,
    changeFrequency: path === '/' || path === '/catalog' || path === '/crops' ? 'weekly' : 'monthly',
    priority: path === '/' ? 1 : 0.7,
  }));
}
