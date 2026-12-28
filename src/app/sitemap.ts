import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://finflow-tau-blue.vercel.app',
      lastModified: new Date('2026-12-28'),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];
}
