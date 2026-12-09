import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { buildLocalizedMetadata } from '@/lib/seo';

/**
 * Purpose: Bilingual (AR/EN) Terms & Conditions page for KNZiN educational courses and in-app media protection.
 * Reused In: Public Footer legal navigation (`/[locale]/terms`).
 */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildLocalizedMetadata({
    locale,
    pathname: '/terms',
    titleAr: 'الشروط والأحكام | كنزين',
    titleEn: 'Terms & Conditions | KNZiN',
    descriptionAr: 'الشروط والأحكام الخاصة باستخدام منصة كنزين والدورات التدريبية وحماية حقوق الملكية الفكرية.',
    descriptionEn: 'Terms and Conditions governing KNZiN vocational courses, in-app viewing, and intellectual property.',
  });
}

export default async function TermsPage({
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
          title: '1. طبيعة الخدمة التعليمية',
          body: 'تقدم منصة كنزين محتوى تدريبياً ومهنياً رقمياً مقسماً إلى أجزاء تطبيقية منظمة (فيديو تطبيقي، ملخص صوتي، ودليل PDF تفاعلي). عند إتمام عملية الشراء، يحصل المتدرب على صلاحية وصول دائمة للمحتوى الرقمي المشترى عبر حسابه الشخصي على المنصة.',
        },
        {
          title: '2. المشاهدة والقراءة داخل التطبيق وحماية الملكية الفكرية',
          body: 'جميع الفيديوهات والملفات الصوتية وأدلة الـ PDF مخصصة للعرض والتعلم حصراً داخل منصة كنزين ولا يُسمح بتنزيلها أو إعادة نشرها أو نسخها أو مشاركتها خارج المنصة أو استخدام أدوات تحميل آلية. يحق لإدارة المنصة تعليق أي حساب يثبت مخالفته لحقوق الملكية الفكرية.',
        },
        {
          title: '3. الأسعار والدفع والوصول الفوري',
          body: 'جميع الأسعار معتمدة بالدولار الأمريكي ($) وتظهر بوضوح قبل إتمام الدفع. يمكن شراء الدورة كباقة كاملة أو جزءاً بجزء بعد معاينة الجزء الأول المجاني. يتم تفعيل صلاحية الوصول فور تأكيد عملية الدفع من بوابة الدفع المعتمدة.',
        },
        {
          title: '4. سياسة الاسترجاع للمحتوى الرقمي',
          body: 'نظراً لكون الدورات محتوى رقمياً يُفتح بشكل فوري ومباشر بعد تأكيد الدفع، ومع توفر الجزء الأول للمعاينة المجانية قبل الشراء، فإن عمليات الشراء المكتملة للمحتوى الرقمي المفتوح نهائية، مع التزام الدعم الفني بحل أي مشكلة تقنية قد تعيق الوصول.',
        },
      ]
    : [
        {
          title: '1. Nature of Educational Services',
          body: 'KNZiN provides structured digital vocational training divided into practical parts (training videos, audio summaries, and interactive PDF guides). Upon payment confirmation, learners receive permanent in-app access to their purchased content through their personal account.',
        },
        {
          title: '2. In-App Viewing & Intellectual Property Protection',
          body: 'All course videos, audio lessons, and interactive PDF documents are licensed strictly for personal viewing inside the KNZiN platform. Downloading, redistributing, copying, scraping, or using automated downloaders is strictly prohibited and may result in account suspension.',
        },
        {
          title: '3. Pricing, Payments & Instant Access',
          body: 'All prices are denominated in USD ($) and clearly displayed prior to checkout. Learners may preview Part 1 free of charge before purchasing individual parts or the full course bundle. Access unlocks automatically once payment is confirmed by the payment gateway.',
        },
        {
          title: '4. Digital Content Refund Policy',
          body: 'Because digital courses unlock immediately upon payment confirmation and include a free preview part prior to purchase, completed digital content orders are final. Our support team resolves any technical access issue promptly.',
        },
      ];

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-3xl mx-auto py-8 sm:py-12 space-y-8">
      <div className="space-y-3 border-b border-border-subtle pb-6">
        <span className="text-xs font-bold text-primary bg-transparent border-0 p-0">
          {isAr ? 'السياسات القانونية' : 'Legal Policies'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-content-primary">
          {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
        </h1>
        <p className="text-sm text-content-secondary leading-relaxed">
          {isAr
            ? 'باستخدامك لمنصة كنزين أو شرائك لأي دورة تدريبية، فإنك توافق على الالتزام بالبنود التالية:'
            : 'By accessing KNZiN or purchasing any vocational course, you agree to the following terms:'}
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
          <Link href="/privacy" className="text-content-secondary hover:text-content-primary">
            {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
          </Link>
          <Link href="/contact" className="text-content-secondary hover:text-content-primary">
            {isAr ? 'تواصل معنا' : 'Contact Us'}
          </Link>
        </div>
      </div>
    </div>
  );
}
