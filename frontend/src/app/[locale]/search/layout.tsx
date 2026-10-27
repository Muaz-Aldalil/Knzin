import type { Metadata } from 'next';
import { buildLocalizedMetadata } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return buildLocalizedMetadata({
    locale,
    pathname: '/search',
    titleAr: 'البحث المهني الذكي في الدروس والفيديوهات | كَنزين',
    titleEn: 'Intelligent Vocational Video & Lesson Search | KNZiN',
    descriptionAr:
      'ابحث باللغة الطبيعية عن أي مهارة مهنية أو أداة للوصول مباشرة إلى الدقيقة المحددة في دروس كَنزين التطبيقية.',
    descriptionEn:
      'Search in natural language for any vocational skill, tool, or technique to deep-link directly to exact video timestamps on KNZiN.',
  });
}

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
