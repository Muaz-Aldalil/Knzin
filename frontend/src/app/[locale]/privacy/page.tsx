import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { buildLocalizedMetadata } from '@/lib/seo';

/**
 * Purpose: Bilingual (AR/EN) Privacy Policy page for KNZiN user accounts, payments, and learning progress data.
 * Reused In: Public Footer legal navigation (`/[locale]/privacy`).
 */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildLocalizedMetadata({
    locale,
    pathname: '/privacy',
    titleAr: 'سياسة الخصوصية | كنزين',
    titleEn: 'Privacy Policy | KNZiN',
    descriptionAr: 'كيف تحمي منصة كنزين بيانات حسابك وبريدك الإلكتروني ومعاملات الدفع وتقدمك التعليمي.',
    descriptionEn: 'How KNZiN protects your account information, payment records, and learning progress.',
  });
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isAr = locale === 'ar';

  const sections = isAr
    ? [
        {
          title: '1. البيانات التي نجمعها',
          body: 'نجمع فقط البيانات الضرورية لإنشاء حسابك وتقديم خدمات التعلم، وتشمل الاسم، البريد الإلكتروني، سجل المشتريات والدورات المفتوحة، وتقدمك داخل الدروس لحفظ نقطة التوقف واستئناف المشاهدة.',
        },
        {
          title: '2. أمان المدفوعات',
          body: 'تتم معالجة المدفوعات بالكامل عبر مزودي دفع مشفرين ومعتمدين (مثل Stripe)، ولا تقوم منصة كنزين بتخزين أرقام بطاقاتك البنكية أو رموز الأمان على خوادمها.',
        },
        {
          title: '3. استخدام البيانات وملفات الارتباط (Cookies)',
          body: 'تُستخدم ملفات الارتباط للحفاظ على جلسة تسجيل الدخول، وتفضيلات اللغة والمظهر، وتأمين جلسات البث التعليمي وحماية الحساب من الدخول غير المصرح به. لا نبيع بياناتك الشخصية لأي طرف ثالث.',
        },
        {
          title: '4. حقوقك والتواصل معنا',
          body: 'يمكنك التحكم في تفضيلات الإشعارات البريدية من إعدادات حسابك في أي وقت، كما يمكنك مراسلة فريق الدعم للاستفسار عن بياناتك أو طلب تحديثها.',
        },
      ]
    : [
        {
          title: '1. Data We Collect',
          body: 'We collect only the information needed to operate your account and learning experience: your name, email address, course purchase records, and lesson progress so you can seamlessly resume where you left off.',
        },
        {
          title: '2. Payment Security',
          body: 'All card payments are processed exclusively through PCI-compliant payment providers (such as Stripe). KNZiN never stores raw payment card numbers or CVV codes on its servers.',
        },
        {
          title: '3. Data Usage & Cookies',
          body: 'Cookies and local storage are used solely to maintain your sign-in session, language and theme preferences, and secure media playback sessions. We never sell personal data to third parties.',
        },
        {
          title: '4. Your Rights & Support',
          body: 'You can manage email notification preferences anytime in your account settings or contact our support team regarding any privacy inquiry or account request.',
        },
      ];

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-3xl mx-auto py-8 sm:py-12 space-y-8">
      <div className="space-y-3 border-b border-border-subtle pb-6">
        <span className="text-xs font-bold text-primary bg-transparent border-0 p-0">
          {isAr ? 'حماية البيانات والخصوصية' : 'Data Protection & Privacy'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-content-primary">
          {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
        </h1>
        <p className="text-sm text-content-secondary leading-relaxed">
          {isAr
            ? 'نلتزم في منصة كنزين بحماية خصوصيتك وبياناتك الشخصية وفق أعلى معايير الأمان الرقمي.'
            : 'KNZiN is committed to protecting your privacy and personal information under strict security standards.'}
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((section) => (
          <section
            key={section.title}
            className="p-5 sm:p-6 rounded-2xl bg-surface border border-border-subtle space-y-2"
          >
            <h2 className="text-base sm:text-lg font-extrabold text-content-primary">{section.title}</h2>
            <p className="text-sm text-content-secondary leading-relaxed">{section.body}</p>
          </section>
        ))}
      </div>

      <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle text-xs font-bold">
        <Link href="/" className="text-primary hover:underline">
          {isAr ? 'العودة إلى الرئيسية' : 'Back to Home'}
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="text-content-secondary hover:text-content-primary">
            {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
          </Link>
          <Link href="/contact" className="text-content-secondary hover:text-content-primary">
            {isAr ? 'تواصل معنا' : 'Contact Us'}
          </Link>
        </div>
      </div>
    </div>
  );
}
