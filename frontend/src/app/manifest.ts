import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/ar',
    name: 'كَنزين | KNZiN',
    short_name: 'كَنزين',
    description: 'منصة كَنزين للتدريب المهني التطبيقي والجوائز الموثقة',
    start_url: '/ar?source=pwa',
    scope: '/',
    display: 'standalone',
    dir: 'rtl',
    lang: 'ar',
    orientation: 'portrait',
    background_color: '#000000',
    theme_color: '#1877f2',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
