import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getCourseDetailServer } from '@/lib/server-catalog';
import CourseDetailClientView from '@/components/course/CourseDetailClientView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { buildCourseJsonLd, buildCourseKeywords, buildLocalizedMetadata } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const course = await getCourseDetailServer(slug);

  if (!course) {
    return buildLocalizedMetadata({
      locale,
      pathname: `/courses/${slug}`,
      titleAr: 'الدورة التدريبية | كَنزين',
      titleEn: 'Vocational Course | KNZiN',
      descriptionAr: 'تصفح الدورات المهنية التطبيقية على منصة كَنزين.',
      descriptionEn: 'Explore practical vocational courses on KNZiN.',
      noIndex: true,
    });
  }

  const titleAr = `${course.title_ar || course.title_en} | كَنزين`;
  const titleEn = `${course.title_en || course.title_ar} | KNZiN`;
  const descriptionAr =
    course.description_ar ||
    course.description_en ||
    'دورة تدريبية مهنية تطبيقية على منصة كَنزين مع تذاكر سحب ترويجية مجانية مرفقة.';
  const descriptionEn =
    course.description_en ||
    course.description_ar ||
    'Practical vocational training course on KNZiN with complimentary promotional draw tickets.';

  const { keywordsAr, keywordsEn } = buildCourseKeywords(course);

  return buildLocalizedMetadata({
    locale,
    pathname: `/courses/${slug}`,
    titleAr,
    titleEn,
    descriptionAr,
    descriptionEn,
    keywordsAr,
    keywordsEn,
    ogImage: course.cover_image_url,
    ogType: 'article',
  });
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const initialCourse = await getCourseDetailServer(slug);
  const courseJsonLd = initialCourse ? buildCourseJsonLd(locale, initialCourse) : null;

  return (
    <>
      {courseJsonLd && <JsonLdScript id="knzin-course-jsonld" data={courseJsonLd} />}
      <CourseDetailClientView slug={slug} initialCourse={initialCourse} />
    </>
  );
}
