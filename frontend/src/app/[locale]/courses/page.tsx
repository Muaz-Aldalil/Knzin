import { redirect } from '@/i18n/routing';

interface CoursesIndexPageProps {
  params: Promise<{ locale: string }>;
}

/**
 * Purpose: Prevents 404 screens when learners visit or refresh `/[locale]/courses` directly
 *          by redirecting cleanly to the canonical localized Courses Catalog home route (`/`).
 * Reused In: Public navigation bookmarks and direct `/ar/courses` or `/en/courses` requests.
 */
export default async function CoursesIndexPage({ params }: CoursesIndexPageProps) {
  const { locale } = await params;
  redirect({ href: '/', locale });
}
