import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { Mail, HelpCircle, ShieldCheck } from 'lucide-react';
import { getSiteWideCmsServer } from '@/lib/server-catalog';
import { resolveSupportEmail } from '@/lib/social-links';
import { buildLocalizedMetadata } from '@/lib/seo';

/**
 * Purpose: Bilingual (AR/EN) Contact Us & Support page dynamically reading support email from Site Shell CMS.
 * Reused In: Public Footer legal/support navigation (`/[locale]/contact`).
 */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildLocalizedMetadata({
    locale,
    pathname: '/contact',
    titleAr: 'تواصل معنا | كنزين',
    titleEn: 'Contact Us | KNZiN',
    descriptionAr: 'تواصل مع فريق دعم منصة كنزين للاستفسار حول الدورات والحسابات والمدفوعات.',
    descriptionEn: 'Reach the KNZiN support team for assistance with courses, accounts, or payments.',
  });
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isAr = locale === 'ar';

  const siteWideCms = await getSiteWideCmsServer();
  const supportEmail = resolveSupportEmail(siteWideCms?.sections?.site_shell);

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-3xl mx-auto py-8 sm:py-12 space-y-8">
      <div className="space-y-3 border-b border-border-subtle pb-6">
        <span className="text-xs font-bold text-primary bg-transparent border-0 p-0">
          {isAr ? 'الدعم والمساعدة' : 'Support & Assistance'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-content-primary">
          {isAr ? 'تواصل معنا' : 'Contact Us'}
        </h1>
        <p className="text-sm text-content-secondary leading-relaxed">
          {isAr
            ? 'فريق دعم كنزين جاهز لمساعدتك في أي استفسار يتعلق بالدورات التدريبية، الوصول للمحتوى، أو طلبات الدفع.'
            : 'The KNZiN support team is ready to help with any questions regarding vocational courses, account access, or payments.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-3">
          <div className="w-10 h-10 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center text-primary">
            <Mail className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-content-primary">
            {isAr ? 'البريد الإلكتروني الرسمي للدعم' : 'Official Support Email'}
          </h2>
          <p className="text-xs text-content-secondary leading-relaxed">
            {isAr
              ? 'أرسل لنا تفاصيل استفسارك مع البريد الإلكتروني المسجل بحسابك وسنرد عليك في أقرب وقت.'
              : 'Email us with your registered account address and inquiry details for a prompt reply.'}
          </p>
          <a
            href={`mailto:${supportEmail}`}
            data-testid="contact-support-email-link"
            className="inline-flex items-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors"
          >
            <Mail className="w-4 h-4 shrink-0" />
            <bdi dir="ltr" className="font-mono">{supportEmail}</bdi>
          </a>
        </div>

        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-3">
          <div className="w-10 h-10 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center text-primary">
            <HelpCircle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-content-primary">
            {isAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
          </h2>
          <p className="text-xs text-content-secondary leading-relaxed">
            {isAr
              ? 'تصفح الإجابات السريعة حول طريقة الشراء، تشغيل الدروس داخل التطبيق، والصلاحية الدائمة.'
              : 'Browse quick answers on purchasing modular parts, in-app playback, and lifetime access.'}
          </p>
          <Link
            href="/#faq"
            className="inline-flex items-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary text-xs font-bold transition-colors"
          >
            <span>{isAr ? 'الانتقال إلى الأسئلة الشائعة' : 'Go to FAQ Section'}</span>
          </Link>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-surface-secondary border border-border-subtle flex items-start gap-3 text-xs text-content-secondary">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {isAr
            ? 'لحماية حسابك، لا يطلب فريق كنزين أبداً كلمة المرور الخاصة بك أو بيانات بطاقتك البنكية عبر البريد الإلكتروني.'
            : 'For your security, KNZiN support will never ask for your password or payment card details via email.'}
        </p>
      </div>

      <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle text-xs font-bold">
        <Link href="/" className="text-primary hover:underline">
          {isAr ? 'العودة إلى الرئيسية' : 'Back to Home'}
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="text-content-secondary hover:text-content-primary">
            {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
          </Link>
          <Link href="/privacy" className="text-content-secondary hover:text-content-primary">
            {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
          </Link>
        </div>
      </div>
    </div>
  );
}
