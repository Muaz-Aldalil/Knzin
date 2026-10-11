import { setRequestLocale } from 'next-intl/server';
import { getCourseDetailServer } from '@/lib/server-catalog';
import CourseDetailClientView from '@/components/course/CourseDetailClientView';

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const initialCourse = await getCourseDetailServer(slug);

  return <CourseDetailClientView slug={slug} initialCourse={initialCourse} />;
}
