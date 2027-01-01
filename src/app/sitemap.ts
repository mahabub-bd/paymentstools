import type { MetadataRoute } from 'next';
import { menuItems, TOOL_CATEGORIES } from '../data';
import { SITE_URL } from '../lib/seo';

const HIGH_PRIORITY_TOOLS = new Set([
  'bitmap',
  'parser',
  'de55inspector',
  'tlv',
  'visapvv',
  'pinblock',
  'cvvcalc',
  'dukpt',
  'tr31',
  'keyceremony',
  'emvqr',
  'threeds2',
  'emvkeyscript',
  'isobuilder',
  'isocomparator',
  'panbin',
]);

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const homeRoute: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = Object.keys(TOOL_CATEGORIES).map((catId) => ({
    url: `${SITE_URL}/category/${catId}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.95,
  }));

  const toolRoutes: MetadataRoute.Sitemap = menuItems.map((item) => ({
    url: `${SITE_URL}/app/${item.id}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: HIGH_PRIORITY_TOOLS.has(item.id) ? 0.9 : 0.85,
  }));

  return [...homeRoute, ...categoryRoutes, ...toolRoutes];
}
