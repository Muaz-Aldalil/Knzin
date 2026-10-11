'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import {
  BookOpen,
  ArrowRight,
  ArrowLeft,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Info,
  DollarSign,
  Ticket,
  Video,
  FileText,
  Sparkles,
  Layers,
  Image as ImageIcon,
  ShieldAlert,
  Eye,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Clock,
  ListChecks,
} from 'lucide-react';

interface GuideSection {
  id: string;
  number: number;
  icon: React.ElementType;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  contentAr: React.ReactNode;
  contentEn: React.ReactNode;
}

export default function AdminCourseGuidePage() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [activeTab, setActiveTab] = useState<'all' | 'creation' | 'pricing' | 'lifecycle'>('all');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    slug: true,
    cover: false,
    outcomes: true,
    parts: false,
    resources: false,
    pricing: true,
    checklist: true,
    preview: false,
    lifecycle: true,
    deletion: true,
  });

  const [checklistState, setChecklistState] = useState<Record<string, boolean>>({
    slugUnique: false,
    bilingualTitles: false,
    coverValid: false,
    outcomesMeaningful: false,
    partsConfigured: false,
    pricingBalanced: false,
    previewTested: false,
  });

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleChecklistItem = (key: string) => {
    setChecklistState((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const sections: GuideSection[] = [
    {
      id: 'slug',
      number: 1,
      icon: BookOpen,
      titleAr: '1. إنشاء الدورة والمعرّف الدائم (Slug) والبيانات الثنائية',
      titleEn: '1. Course Creation, Unique Slugs, and Bilingual Identity',
      summaryAr: 'كيفية اختيار معرّف رابط نظيف ودائم، وإدخال العناوين والأوصاف باللغتين العربية والإنجليزية.',
      summaryEn: 'Guidelines for persistent URL slugs, titles, and descriptions in both Arabic and English.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            تعتمد منصة <strong className="text-content-primary">كنزين (KNZiN)</strong> مبدأ الهوية الثنائية المتكافئة. لا تعتبر اللغة الإنجليزية ترجمة ثانوية، بل لغة مستقلة ومكتملة تظهر في الروابط ونتائج البحث للمتعلمين في مختلف الدول.
          </p>
          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary flex items-center gap-1.5 text-xs">
              <Info className="w-4 h-4 text-primary" />
              <span>قواعد معرّف الرابط (Course Slug):</span>
            </h4>
            <ul className="list-disc list-inside space-y-1 text-content-muted">
              <li>يجب أن يتكون المعرّف من أحرف إنجليزية صغيرة وأرقام وعلامات ربط (-) فقط (مثال: <code className="bg-surface-card px-1.5 py-0.5 rounded text-primary font-mono">industrial-plc-automation</code>).</li>
              <li>يمثل المعرّف الرابط الدائم للدورة على الموقع العام: <code className="bg-surface-card px-1.5 py-0.5 rounded text-content-primary font-mono">/courses/[slug]</code>.</li>
              <li>لا تقم بتغيير المعرّف بعد نشر الدورة للجمهور لأن ذلك يؤدي إلى كسر الروابط الخارجية ومفضلات الطلاب المسجلين.</li>
            </ul>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3 bg-surface-card border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block">العنوان والوصف العربي</span>
              <p className="text-[11px] text-content-muted">اكتب عنواناً مهنياً دقيقاً ووصفاً يركز على التطبيق العملي وسوق العمل، وتجنب العبارات التسويقية الفضفاضة.</p>
            </div>
            <div className="p-3 bg-surface-card border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block">العنوان والوصف الإنجليزي</span>
              <p className="text-[11px] text-content-muted">قدم صياغة إنجليزية مهنية ومباشرة تسهل الفهرسة وملاءمة مصطلحات التدريب التقني والمهني الدولية.</p>
            </div>
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            <strong className="text-content-primary">KNZiN</strong> enforces first-class bilingual parity. English content is not an optional fallback; it is fully rendered across public catalog routes, SEO metadata, and international learner dashboards.
          </p>
          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary flex items-center gap-1.5 text-xs">
              <Info className="w-4 h-4 text-primary" />
              <span>Slug Constraints and Permanent URL Rules:</span>
            </h4>
            <ul className="list-disc list-inside space-y-1 text-content-muted">
              <li>Use lowercase alphanumeric characters separated by hyphens (e.g., <code className="bg-surface-card px-1.5 py-0.5 rounded text-primary font-mono">industrial-plc-automation</code>).</li>
              <li>This slug forms the canonical public URL: <code className="bg-surface-card px-1.5 py-0.5 rounded text-content-primary font-mono">/courses/[slug]</code>.</li>
              <li>Avoid modifying the slug once published to prevent breaking bookmarks and external indexing for enrolled students.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'cover',
      number: 2,
      icon: ImageIcon,
      titleAr: '2. اختيار وإعداد صورة غلاف الدورة (Cover Image)',
      titleEn: '2. Selecting and Configuring Course Cover Media',
      summaryAr: 'المعايير البصرية الموصى بها لصورة الغلاف، الأبعاد، وتحسين التحميل على الهواتف والشاشات الكبيرة.',
      summaryEn: 'Recommended visual standards, aspect ratio, responsive dimensions, and CDN asset linking.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            صورة الغلاف هي واجهة المنهاج التدريبي في بطاقات الكتالوج العام وفي صفحة التفاصيل، وتظهر أيضاً في معاينات المشاركة الاجتماعية.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">نسبة العرض للارتفاع</span>
              <p className="text-[11px] text-content-muted font-mono">16:9 (عريض قياسي)</p>
              <p className="text-[11px] text-content-muted">تضمن عدم قص أطراف الصورة في الهواتف أو الشاشات المكتبية.</p>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">الدقة الموصى بها</span>
              <p className="text-[11px] text-content-muted font-mono">1280 × 720 بكسل</p>
              <p className="text-[11px] text-content-muted">حجم ملف مناسب (أقل من 300 كيلوبايت) بصيغة WebP أو JPG حديثة.</p>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">رابط مباشر آمن</span>
              <p className="text-[11px] text-content-muted font-mono">HTTPS مباشر</p>
              <p className="text-[11px] text-content-muted">استخدم رابط صورة مباشر أو مسار وسائط معتمد داخل المنصة.</p>
            </div>
          </div>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>تنبيه:</strong> تجنب وضع نصوص طويلة أو شعارات صغيرة في زوايا الغلاف لأن البطاقات العامة تضع أوسمة تصنيف السعر وعدد التذاكر فوق الزوايا.
            </span>
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            The cover image represents the course in catalog cards, detail hero banners, and social open-graph previews.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">Aspect Ratio</span>
              <p className="text-[11px] text-content-muted font-mono">16:9 Standard</p>
              <p className="text-[11px] text-content-muted">Prevents awkward clipping on mobile cards and desktop banners.</p>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">Resolution</span>
              <p className="text-[11px] text-content-muted font-mono">1280 × 720 px</p>
              <p className="text-[11px] text-content-muted">Optimized file weight under 300KB using modern WebP or JPEG.</p>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">Asset Protocol</span>
              <p className="text-[11px] text-content-muted font-mono">Direct HTTPS</p>
              <p className="text-[11px] text-content-muted">Use direct media links or CDN endpoints without token expiration.</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'outcomes',
      number: 3,
      icon: Sparkles,
      titleAr: '3. مخرجات التعلم والمهارات المهنية (Learning Outcomes)',
      titleEn: '3. Vocational Competencies and Learning Outcomes',
      summaryAr: 'بناء بطاقات المهارات العملية التي يكتسبها الطالب بعد إتمام المنهاج.',
      summaryEn: 'Structuring practical vocational competencies that appear on the course landing page.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            تظهر مخرجات المنهاج في قسم <strong className="text-content-primary">"ما ستتقنه في هذا المنهاج"</strong> في صفحة تفاصيل الدورة. هدف هذا القسم هو إثبات القيمة العملية والمهنية للدورة للطلاب والمهنيين قبل الاشتراك.
          </p>
          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary text-xs">نصائح لصياغة مخرجات تدريبية مقنعة:</h4>
            <ul className="list-disc list-inside space-y-1 text-content-muted">
              <li><strong>استخدم أفعال إنجاز ملموسة:</strong> مثل (فحص، برمجة، صيانة، تشخيص أعطال، تصميم، معايرة) بدلاً من أفعال عامة مثل (فهم، معرفة).</li>
              <li><strong>حدد أدوات أو معايير محددة:</strong> مثال: "قراءة المخططات الكهربائية الصناعية ومعايرة حساسات الضغط بدقة 0.1%".</li>
              <li><strong>العدد المثالي:</strong> من 3 إلى 5 مخرجات تدريبية تغطي جوانب المنهاج الرئيسية.</li>
            </ul>
          </div>
          <div className="p-3 bg-surface-card border border-border-subtle rounded-xl space-y-1.5">
            <span className="text-[11px] font-bold text-primary block">تحديثات النظام وتفريغ النماذج:</span>
            <p className="text-content-muted text-[11px]">
              تمت إزالة النماذج الافتراضية التجريبية السابقة من استمارة إنشاء الدورة. تترك قائمة المخرجات فارغة عند الإنشاء الجديد لتتمكن من إدخال المهارات الحقيقية المخصصة لدورتك دون أي بيانات مضللة.
            </p>
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            Learning outcomes render in the dedicated <strong className="text-content-primary">"What You Will Master"</strong> section of the course landing page. They demonstrate concrete vocational return on investment for prospective students.
          </p>
          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary text-xs">Outcome Authoring Best Practices:</h4>
            <ul className="list-disc list-inside space-y-1 text-content-muted">
              <li><strong>Actionable Competencies:</strong> Use active operational verbs (diagnose, program, overhaul, calibrate, troubleshoot) rather than passive verbs (understand, learn).</li>
              <li><strong>Industry Specifics:</strong> Cite specific industrial tooling, diagnostic equipment, or standards.</li>
              <li><strong>Recommended Density:</strong> 3 to 5 targeted outcomes provide the optimal balance between breadth and clarity.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'parts',
      number: 4,
      icon: Layers,
      titleAr: '4. بناء الأجزاء والوحدات التدريبية (Modular Curriculum Parts)',
      titleEn: '4. Modular Curriculum Parts & Sequence Architecture',
      summaryAr: 'تقسيم الدورة إلى وحدات قابلة للشراء المستقل أو ضمن الحزمة الكاملة، وترتيبها بمرونة.',
      summaryEn: 'Structuring courses into modular, standalone-purchasable parts with sequential ordering.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            تتبع منصة كنزين نموذج <strong className="text-content-primary">التدريب المهني المعياري (Modular Vocational Training)</strong>. هذا يعني أن كل دورة تتكون من عدة أجزاء (Parts) متتالية تمثل كل منها وحدة تدريبية متكاملة يمكن للمتعلم شراؤها بمفردها أو شراء الدورة كحزمة شاملة.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">ترتيب الأجزاء (Sort Order)</span>
              <p className="text-[11px] text-content-muted">
                يحدد حقل الترتيب (<code className="font-mono text-primary">sort_order</code>) التسلسل البيداغوجي للأجزاء داخل فهرس الدورة ومشغل الدروس. تبدأ الدورة بالجزء رقم 1 وتتصاعد تدريجياً.
              </p>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">معرّف الجزء الفرعي (Part Slug)</span>
              <p className="text-[11px] text-content-muted">
                لكل جزء معرّف رابط فريد داخل نطاق الدورة، يُستخدم لعرض تفاصيل الجزء والوصول إلى موارده التعليمية.
              </p>
            </div>
          </div>
          <div className="p-3 bg-surface-card border border-border-subtle rounded-xl space-y-1.5">
            <span className="font-bold text-content-primary text-xs block">التحكم في حالة الجزء:</span>
            <p className="text-content-muted text-[11px]">
              يمكنك تفعيل أو إيقاف جزء معين داخل الدورة دون التأثير على بقية الأجزاء. إذا كان هناك درس قيد الإعداد أو التحديث الفني، يمكنك إبقاءه معطلاً حتى اكتمال تسجيل الفيديو ومراجعة الملخص التدريبي.
            </p>
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            KNZiN adopts a <strong className="text-content-primary">Modular Vocational Training Architecture</strong>. Courses are composed of sequential parts, allowing learners to acquire modules independently or invest in the comprehensive bundle.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">Sequence Order (Sort Order)</span>
              <p className="text-[11px] text-content-muted">
                The <code className="font-mono text-primary">sort_order</code> field dictates the linear pedagogical progression in the course index and player syllabus.
              </p>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-content-primary block text-xs">Part Slugs</span>
              <p className="text-[11px] text-content-muted">
                Unique scoped identifier for individual lesson landing pages and direct access routing.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'resources',
      number: 5,
      icon: Video,
      titleAr: '5. وسائط الدرس: الفيديو، ملفات PDF، والمعاينة المجانية',
      titleEn: '5. Lesson Media: Video Streams, PDF Manuals, and Free Preview',
      summaryAr: 'ربط روابط الفيديو، دليل التدريب PDF، وتفعيل المعاينة المجانية للدروس الترويجية.',
      summaryEn: 'Configuring HLS/MP4 video streams, PDF reference manuals, duration, and promotional preview flags.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            يحتوي كل جزء تدريبي على حزمة وسائط تعليمية ومراجع عملية يستفيد منها الطالب أثناء وبعد الدراسة:
          </p>
          <div className="space-y-2">
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl flex items-start gap-2.5">
              <Video className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-content-primary block">رابط الفيديو التعليمي (Video URL) والمدة بالدقائق</span>
                <p className="text-[11px] text-content-muted">
                  ضع رابط البث المباشر (HLS أو MP4 مباشر مدعوم) وحدد المدة التقديرية بالدقائق. تظهر المدة في بطاقة الجزء لمساعدة المتعلم على جدولة وقته.
                </p>
              </div>
            </div>

            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl flex items-start gap-2.5">
              <FileText className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-content-primary block">دليل التدريب العملي والمخططات (PDF Manual)</span>
                <p className="text-[11px] text-content-muted">
                  رابط كتيب أو مخططات الدورة بصيغة PDF. يستطيع الطالب تحميل هذا المستند للاستعانة به في الورشة أو مكان العمل.
                </p>
              </div>
            </div>

            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl flex items-start gap-2.5">
              <Eye className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-content-primary block">المعاينة المجانية (Is Preview / Free Sample)</span>
                <p className="text-[11px] text-content-muted">
                  عند تفعيل هذا الخيار، يُتاح هذا الجزء لجميع الزوار مجاناً دون الحاجة لشراء الدورة. يُنصح بتفعيل المعاينة للجزء الأول فقط (مقدمة المنهاج والأسس النظرية) كعينة ترويجية تعزز ثقة المتعلم بمستوى الشرح.
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            Each part packages educational media and practical assets consumed inside the learning player:
          </p>
          <div className="space-y-2">
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl flex items-start gap-2.5">
              <Video className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-content-primary block">Video URL & Duration</span>
                <p className="text-[11px] text-content-muted">
                  Enter direct stream URLs (HLS or streaming MP4) and accurate duration in minutes for learner scheduling.
                </p>
              </div>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl flex items-start gap-2.5">
              <FileText className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-content-primary block">PDF Companion Manual</span>
                <p className="text-[11px] text-content-muted">
                  Direct link to workshop blueprints, schematics, or reference guides available for download.
                </p>
              </div>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl flex items-start gap-2.5">
              <Eye className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-content-primary block">Free Preview Mode</span>
                <p className="text-[11px] text-content-muted">
                  When enabled, this lesson is accessible without enrollment. Typically enabled on Part 1 as an educational teaser.
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'pricing',
      number: 6,
      icon: DollarSign,
      titleAr: '6. معادلة التسعير: سعر الحزمة وسعر الأجزاء وتذاكر السحب',
      titleEn: '6. Pricing Economics: Bundle Discount & Promotional Tickets',
      summaryAr: 'فهم العلاقة المالية بين سعر الدورة الكاملة وأسعار الأجزاء وحوافز تذاكر السحب الترويجي.',
      summaryEn: 'Authoritative rules for bundle pricing, modular part pricing, and promotional ticket economics.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            تتبع منصة كنزين نظام تسعير دقيق مبني على السنتات (Cents) وقواعد تحويل العملة الرسمية (<code className="bg-surface-elevated px-1 rounded text-primary font-mono">1 USD = 1,300 IQD</code>):
          </p>
          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary text-xs flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>مبدأ حافز شراء الحزمة (Bundle Incentive Economics):</span>
            </h4>
            <div className="space-y-1.5 text-[11px] text-content-muted">
              <p>
                <strong>1. خصم الحزمة المالية:</strong> يجب أن يكون سعر الحزمة الكاملة للدورة أقل من مجموع أسعار أجزائها منفردة (مثال: إذا كانت الدورة تحتوي 4 أجزاء بسعر 2.00$ لكل جزء، فإن مجموع الأجزاء هو 8.00$، فيُحدد سعر الحزمة بـ 6.00$ لتقديم وفر مالي حقيقي).
              </p>
              <p>
                <strong>2. مضاعف تذاكر السحب الترويجي:</strong> يحصل مشتري الحزمة الكاملة على تذاكر سحب ترويجي إضافية تتجاوز مجموع تذاكر الأجزاء المنفردة (مثال: جزء مفرد = 1 تذكرة، بينما شراء الحزمة الكاملة يمنح 8 أو 10 تذاكر). هذا يحفز الطلاب على الاستثمار في المنهج الكامل.
              </p>
            </div>
          </div>
          <div className="p-3 bg-surface-card border border-border-subtle rounded-xl space-y-1.5">
            <span className="font-bold text-content-primary text-xs block">ملاحظات هامة حول حفظ الأسعار:</span>
            <ul className="list-disc list-inside space-y-1 text-content-muted text-[11px]">
              <li>يتم إدخال السعر بالدولار الأمريكي (USD) في الاستمارة، ويقوم النظام بتخزينه كسنتات صحيحة (<code className="font-mono text-primary">bundle_price_cents</code>) لمنع أخطاء التقريب المالي.</li>
              <li>حقل التسمية المعروضة (<code className="font-mono text-content-primary">display_price_label</code>) هو تسمية اختيارية توضيحية للمتعلم (مثال: "10,000 د.ع" أو "$10 USD").</li>
            </ul>
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            KNZiN financial mechanics operate in integer cents with fixed exchange rate parity (<code className="bg-surface-elevated px-1 rounded text-primary font-mono">1 USD = 1,300 IQD</code>):
          </p>
          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary text-xs flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>Bundle Incentive Economics:</span>
            </h4>
            <div className="space-y-1.5 text-[11px] text-content-muted">
              <p>
                <strong>1. Financial Bundle Discount:</strong> The bundle price should be meaningfully lower than the sum of all individual parts (e.g., 4 parts at $2.50 = $10.00 modular sum; bundle price set at $7.50).
              </p>
              <p>
                <strong>2. Promotional Ticket Multiplier:</strong> Purchasing the complete bundle awards a promotional raffle ticket bonus greater than the aggregate tickets of individual parts, maximizing full-curriculum conversions.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'checklist',
      number: 7,
      icon: ListChecks,
      titleAr: '7. قائمة التحقق الإلزامية قبل نشر الدورة للجمهور',
      titleEn: '7. Pre-Publishing Quality and Integrity Checklist',
      summaryAr: 'خطوات الفحص السريع للتأكد من اكتمال المنهاج قبل تفعيل زر النشر.',
      summaryEn: 'Interactive quality assurance checklist to review before enabling active visibility.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            قبل تغيير حالة الدورة إلى <strong className="text-emerald-400">نشط (Active)</strong>، راجع النقاط التالية لضمان تجربة مثالية للمتعلم:
          </p>
          <div className="space-y-2">
            {[
              { key: 'slugUnique', label: 'المعرّف الدائم (Slug) فريد ومكتوب بأحرف إنجليزية صغيرة دون مسافات.' },
              { key: 'bilingualTitles', label: 'العناوين والأوصاف مكتملة باللغتين العربية والإنجليزية دون حقول فارغة.' },
              { key: 'coverValid', label: 'صورة الغلاف متناسقة بنسبة 16:9 وتفتح برابط HTTPS سليم دون أخطاء.' },
              { key: 'outcomesMeaningful', label: 'مخرجات التعلم مكتوبة وتوضح المهارات المهنية المكتسبة بدقة.' },
              { key: 'partsConfigured', label: 'تمت إضافة جميع أجزاء المنهاج مع روابط الفيديو والملفات والمدد الصحيحة.' },
              { key: 'pricingBalanced', label: 'سعر الحزمة وعدد تذاكر السحب متوافقان مع استراتيجية التسعير المعتمدة.' },
              { key: 'previewTested', label: 'تمت معاينة صفحة الدورة في الموقع العام للتأكد من المظهر والتنسيق.' },
            ].map((item) => (
              <label
                key={item.key}
                onClick={() => toggleChecklistItem(item.key)}
                className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                  checklistState[item.key]
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-surface-elevated/60 border-border-subtle text-content-secondary hover:bg-surface-elevated'
                }`}
              >
                <div className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 border ${
                  checklistState[item.key] ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-content-muted'
                }`}>
                  {checklistState[item.key] && <CheckCircle2 className="w-3.5 h-3.5" />}
                </div>
                <span className="text-xs font-medium">{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            Verify all essential criteria before switching course status to <strong className="text-emerald-400">Active</strong>:
          </p>
          <div className="space-y-2">
            {[
              { key: 'slugUnique', label: 'Permanent URL slug is unique, lowercase, and strictly hyphen-separated.' },
              { key: 'bilingualTitles', label: 'Titles and descriptions completed across both Arabic and English.' },
              { key: 'coverValid', label: 'Cover image tested with valid HTTPS protocol and 16:9 aspect ratio.' },
              { key: 'outcomesMeaningful', label: 'Vocational outcomes clearly explain actionable post-completion skills.' },
              { key: 'partsConfigured', label: 'Modular parts populated with working video streams, durations, and PDF notes.' },
              { key: 'pricingBalanced', label: 'Bundle price discount and ticket bonuses confirmed.' },
              { key: 'previewTested', label: 'Public catalog and player layouts verified in preview mode.' },
            ].map((item) => (
              <label
                key={item.key}
                onClick={() => toggleChecklistItem(item.key)}
                className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                  checklistState[item.key]
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-surface-elevated/60 border-border-subtle text-content-secondary hover:bg-surface-elevated'
                }`}
              >
                <div className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 border ${
                  checklistState[item.key] ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-content-muted'
                }`}>
                  {checklistState[item.key] && <CheckCircle2 className="w-3.5 h-3.5" />}
                </div>
                <span className="text-xs font-medium">{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: 'preview',
      number: 8,
      icon: Eye,
      titleAr: '8. معاينة الدورة والتحقق من تجربة المتعلم قبل الإطلاق',
      titleEn: '8. Previewing and Verifying the Learner Experience',
      summaryAr: 'استخدام روابط المعاينة المباشرة لفحص مظهر الدورة ومشغل الدروس.',
      summaryEn: 'How to utilize direct preview links to inspect layout and player behavior prior to launch.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            تتيح لوحة التحكم للمشرف معاينة الدورة في الموقع العام مباشرة:
          </p>
          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary text-xs flex items-center gap-1.5">
              <ExternalLink className="w-4 h-4 text-primary" />
              <span>طريقة المعاينة:</span>
            </h4>
            <ul className="list-disc list-inside space-y-1 text-content-muted text-[11px]">
              <li>في جدول الدورات أو في صفحة تعديل الدورة، انقر على أيقونة <strong className="text-content-primary">"معاينة في الموقع العام"</strong> بجانب العنوان.</li>
              <li>ينقلك الرابط إلى: <code className="bg-surface-card px-1 rounded text-primary font-mono">/courses/[slug]</code>.</li>
              <li>تحقق من ظهور مخرجات التعلم، قائمة الأجزاء، وأزرار الشراء بالشكل الصحيح.</li>
              <li>انقر على الجزء الذي تم تفعيل المعاينة المجانية له للتأكد من تشغيل الفيديو وعرض ملف PDF بدون أخطاء.</li>
            </ul>
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            Administrators can inspect live public rendering at any stage of curriculum preparation:
          </p>
          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary text-xs flex items-center gap-1.5">
              <ExternalLink className="w-4 h-4 text-primary" />
              <span>Preview Execution Steps:</span>
            </h4>
            <ul className="list-disc list-inside space-y-1 text-content-muted text-[11px]">
              <li>Click the external preview link next to any course header or table row.</li>
              <li>Navigate to <code className="bg-surface-card px-1 rounded text-primary font-mono">/courses/[slug]</code>.</li>
              <li>Confirm responsive rendering of syllabus cards, learning outcomes, and bundle purchase buttons.</li>
              <li>Verify that preview-enabled parts stream correctly in the video player.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'lifecycle',
      number: 9,
      icon: Clock,
      titleAr: '9. دورة حياة المنهاج: المسودة، التفعيل، والإيقاف المؤقت',
      titleEn: '9. Course Lifecycle: Drafts, Active Publication, and Pausing',
      summaryAr: 'التحكم في ظهور الدورة للجمهور دون المساس بحقوق الطلاب المسجلين مسبقاً.',
      summaryEn: 'Controlling public discoverability without disrupting existing enrolled learners.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            تعتمد المنصة حالات تشغيل واضحة لإدارة ظهور المناهج:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-emerald-400 block text-xs">الدورة النشطة (Active Course)</span>
              <p className="text-[11px] text-content-muted">
                تظهر الدورة في الكتالوج العام والصفحة الرئيسية، ويمكن للمتعلمين الجدد شراؤها والوصول إلى أجزائها.
              </p>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-amber-400 block text-xs">الدورة المتوقفة مؤقتاً (Paused Course)</span>
              <p className="text-[11px] text-content-muted">
                تُخفى الدورة فوراً من الكتالوج العام ولا يمكن للمتعلمين الجدد شراؤها، <strong>بينما يحتفظ جميع الطلاب الذين اشتروا الدورة سابقاً بحق الوصول الكامل لمحتواها ومشاهدة دروسها دون انقطاع.</strong>
              </p>
            </div>
          </div>
          <div className="p-3 bg-surface-card border border-border-subtle rounded-xl text-[11px] text-content-muted">
            <strong>ميزة الإيقاف المؤقت:</strong> هذه العملية آمنة تماماً وقابلة للإلغاء في أي وقت بنقرة واحدة، وهي الحل الأمثل عند تحديث المناهج أو مراجعة الأسعار.
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <p>
            Curriculum availability operates under clear lifecycle states:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-emerald-400 block text-xs">Active Publication</span>
              <p className="text-[11px] text-content-muted">
                Fully discoverable in the public catalog and search; open for new student enrollments.
              </p>
            </div>
            <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-1">
              <span className="font-bold text-amber-400 block text-xs">Paused State</span>
              <p className="text-[11px] text-content-muted">
                Concealed from public catalogs; new purchases disabled. <strong>Crucially, enrolled students retain complete uninterrupted access to all curriculum materials.</strong>
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'deletion',
      number: 10,
      icon: ShieldAlert,
      titleAr: '10. الحذف والأرشفة الآمنة وحقيقة استعادة البيانات',
      titleEn: '10. Deletion, Safe Archival Invariants, and Recovery Truth',
      summaryAr: 'شرح الفرق الجذري بين الحذف النهائي والأرشفة الآمنة، ولماذا لا يُعد أرشيف الأمثلة بديلاً عن النسخ الاحتياطي.',
      summaryEn: 'Authoritative backend deletion mechanics, safe archival triggers, and backup recovery truths.',
      contentAr: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-2">
            <h4 className="font-bold text-rose-400 text-xs flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>السلوك الهندسي الحقيقي لعملية الحذف في قاعدة البيانات:</span>
            </h4>
            <div className="space-y-1.5 text-[11px] text-content-secondary">
              <p>
                <strong>الحالة الأولى (دورة لديها طلاب مسجلون أو سجلات شراء):</strong><br />
                النظام <strong className="text-rose-300">يمنع الحذف النهائي تماماً</strong> لحماية الحقوق المالية للمتعلمين. وبدلاً من الحذف، يقوم النظام تلقائياً بـ <strong className="text-emerald-400">الأرشفة الآمنة (Safe Archive)</strong> حيث يُعطّل الدورة ويخفيها مع تسجيل عملية تدقيق برمجية (<code className="font-mono bg-surface-card px-1 text-primary">COURSE_ARCHIVED_ACTIVE_STUDENTS</code>). يمكن للمشرف إعادة تفعيل هذه الدورة في أي وقت.
              </p>
              <p>
                <strong>الحالة الثانية (دورة مسودة جديدة بدون أي طلاب أو مشتريات):</strong><br />
                يقوم النظام بـ <strong className="text-rose-400">حذف نهائي فوري (Hard Delete)</strong> يمسح الدورة وجميع أجزائها من قاعدة البيانات بصورة لا يمكن التراجع عنها، نظراً لأن نموذج البيانات لا يستخدم الحذف المؤقت (SoftDeletes).
              </p>
            </div>
          </div>

          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary text-xs flex items-center gap-1.5">
              <Info className="w-4 h-4 text-primary" />
              <span>حقيقة أرشيف الأمثلة (Reference Archive vs Production Recovery):</span>
            </h4>
            <ul className="list-disc list-inside space-y-1 text-content-muted text-[11px]">
              <li>
                <strong>أرشيف المناهج المرجعي</strong> المحفوظ في <code className="bg-surface-card px-1 text-primary font-mono">docs/reference/course-curriculum-examples.json</code> هو ملف توثيقي للأمثلة الأولية فقط.
              </li>
              <li>
                <strong>لا يقوم هذا الأرشيف باسترجاع الدورات الحقيقية المحذوفة</strong>، ولا يجب استخدام أمر بذر البيانات (<code className="font-mono bg-surface-card px-1 text-content-primary">db:seed</code>) لاستعادة دورات حية تم حذفها.
              </li>
              <li>
                استعادة البيانات الفعلية عند الحذف غير المقصود تتطلب استرجاع النسخ الاحتياطية الرسمية لقاعدة البيانات (Database Backups).
              </li>
            </ul>
          </div>
        </div>
      ),
      contentEn: (
        <div className="space-y-4 text-xs text-content-secondary leading-relaxed">
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-2">
            <h4 className="font-bold text-rose-400 text-xs flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Authoritative Backend Deletion Mechanics:</span>
            </h4>
            <div className="space-y-1.5 text-[11px] text-content-secondary">
              <p>
                <strong>Case A: Courses with Active Enrollments or Order Records:</strong><br />
                The backend <strong className="text-rose-300">strictly forbids hard deletion</strong> to protect student entitlements. The deletion command automatically degrades into a <strong className="text-emerald-400">Safe Archival</strong> (<code className="font-mono bg-surface-card px-1 text-primary">COURSE_ARCHIVED_ACTIVE_STUDENTS</code>). The course is deactivated but fully restorable at any time.
              </p>
              <p>
                <strong>Case B: Draft Courses with Zero Enrollments or Orders:</strong><br />
                The system executes an <strong className="text-rose-400">irreversible hard delete</strong> removing the course and all associated parts. The Course model does NOT employ SoftDeletes.
              </p>
            </div>
          </div>
          <div className="p-3 bg-surface-elevated/80 border border-border-subtle rounded-xl space-y-2">
            <h4 className="font-bold text-content-primary text-xs flex items-center gap-1.5">
              <Info className="w-4 h-4 text-primary" />
              <span>Reference Archive vs. Production Recovery Truth:</span>
            </h4>
            <p className="text-content-muted text-[11px]">
              The preserved archive in <code className="bg-surface-card px-1 text-primary font-mono">docs/reference/course-curriculum-examples.json</code> is strictly a version-controlled documentation reference. It does not restore deleted live courses. Live recovery requires authoritative database snapshot restores.
            </p>
          </div>
        </div>
      ),
    },
  ];

  const filteredSections = activeTab === 'all'
    ? sections
    : activeTab === 'creation'
    ? sections.filter((s) => ['slug', 'cover', 'outcomes', 'parts', 'resources'].includes(s.id))
    : activeTab === 'pricing'
    ? sections.filter((s) => ['pricing', 'checklist'].includes(s.id))
    : sections.filter((s) => ['preview', 'lifecycle', 'deletion'].includes(s.id));

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <div className="space-y-8 max-w-5xl mx-auto pb-16">
        {/* Navigation & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              href={`/${locale}/admin/courses`}
              className="inline-flex items-center gap-1.5 text-xs text-content-muted hover:text-primary transition-colors font-medium"
            >
              <BackArrow className="w-3.5 h-3.5" />
              <span>{isAr ? 'العودة إلى إدارة الدورات' : 'Back to Courses Management'}</span>
            </Link>
            <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
              <BookOpen className="w-7 h-7 text-primary" />
              <span>{isAr ? 'دليل إعداد المناهج والدورات التدريبية' : 'Course & Vocational Curriculum Authoring Guide'}</span>
            </h1>
            <p className="text-xs text-content-secondary max-w-2xl">
              {isAr
                ? 'الدليل المهني الإرشادي الشامل لمدير المنصة: خطوات إنشاء المنهاج، إعداد المعرّفات، هيكلة الأجزاء، قواعد التسعير والتذاكر، وضمانات أرشفة البيانات.'
                : 'Comprehensive operational manual for platform administrators: curriculum design, slug configuration, modular parts, pricing economics, and archival invariants.'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href={`/${locale}/admin/courses/new`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'بدء إنشاء دورة جديدة' : 'Create New Course'}</span>
            </Link>
          </div>
        </div>

        {/* 4 Golden Principles Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="p-4 bg-surface-card border border-border-subtle rounded-2xl space-y-1">
            <div className="flex items-center gap-2 text-primary font-bold text-xs">
              <BookOpen className="w-4 h-4" />
              <span>{isAr ? 'التكافؤ الثنائي' : 'Bilingual Parity'}</span>
            </div>
            <p className="text-[11px] text-content-muted">
              {isAr ? 'محتوى عربي وإنجليزي متكامل في العناوين، الأوصاف، والمناهج.' : 'Equal first-class Arabic & English titles, syllabi, and summaries.'}
            </p>
          </div>

          <div className="p-4 bg-surface-card border border-border-subtle rounded-2xl space-y-1">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
              <Layers className="w-4 h-4" />
              <span>{isAr ? 'الهيكلة المعيارية' : 'Modular Structure'}</span>
            </div>
            <p className="text-[11px] text-content-muted">
              {isAr ? 'أجزاء تدريبية متسلسلة يمكن للمتعلم شراؤها مجزأة أو كحزمة.' : 'Sequential vocational modules available standalone or bundled.'}
            </p>
          </div>

          <div className="p-4 bg-surface-card border border-border-subtle rounded-2xl space-y-1">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
              <Ticket className="w-4 h-4" />
              <span>{isAr ? 'حوافز الحزمة والتذاكر' : 'Bundle & Tickets'}</span>
            </div>
            <p className="text-[11px] text-content-muted">
              {isAr ? 'خصم مالي ومضاعف تذاكر سحب ترويجي يشجع على شراء الحزمة.' : 'Price discount and bonus promotional raffle tickets for bundles.'}
            </p>
          </div>

          <div className="p-4 bg-surface-card border border-border-subtle rounded-2xl space-y-1">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
              <ShieldAlert className="w-4 h-4" />
              <span>{isAr ? 'حماية حقوق الطلاب' : 'Entitlement Safety'}</span>
            </div>
            <p className="text-[11px] text-content-muted">
              {isAr ? 'أرشفة آمنة تلقائية للدورات المباعة لمنع ضياع وصول الطلاب.' : 'Automatic safe archival preserving access for enrolled students.'}
            </p>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-2 border-b border-border-subtle pb-3 overflow-x-auto">
          {[
            { id: 'all', labelAr: 'جميع فصول الدليل (10)', labelEn: 'All Chapters (10)' },
            { id: 'creation', labelAr: 'إعداد المحتوى والوسائط', labelEn: 'Content & Media Setup' },
            { id: 'pricing', labelAr: 'التسعير وقائمة التحقق', labelEn: 'Pricing & Checklist' },
            { id: 'lifecycle', labelAr: 'المعاينة ودورة الحياة والأرشفة', labelEn: 'Preview, Lifecycle & Archival' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-surface-card hover:bg-surface-elevated text-content-muted border border-border-subtle'
              }`}
            >
              {isAr ? tab.labelAr : tab.labelEn}
            </button>
          ))}
        </div>

        {/* Guide Chapters Accordion / Cards */}
        <div className="space-y-4">
          {filteredSections.map((sec) => {
            const Icon = sec.icon;
            const isExpanded = expandedSections[sec.id] ?? false;

            return (
              <div
                key={sec.id}
                className="bg-surface-card border border-border-subtle rounded-2xl shadow-xs overflow-hidden transition-all"
              >
                <button
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className="w-full p-5 flex items-start justify-between gap-4 text-start hover:bg-surface-elevated/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-content-primary">
                        {isAr ? sec.titleAr : sec.titleEn}
                      </h3>
                      <p className="text-xs text-content-muted mt-0.5">
                        {isAr ? sec.summaryAr : sec.summaryEn}
                      </p>
                    </div>
                  </div>

                  <div className="text-content-muted p-1">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-5 pt-1 border-t border-border-subtle/60">
                    {isAr ? sec.contentAr : sec.contentEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Call to Action */}
        <div className="p-6 bg-surface-card border border-border-subtle rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'جاهز لإعداد منهاجك المهني الجديد؟' : 'Ready to Author a New Vocational Curriculum?'}
            </h3>
            <p className="text-xs text-content-muted">
              {isAr
                ? 'استخدم الاستمارة الخالية من القوالب الوهمية وابدأ بإدخال بيانات دورتك الحقيقية.'
                : 'Use the streamlined course builder with clean blank states to publish live curricula.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={`/${locale}/admin/courses`}
              className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-content-secondary font-bold text-xs transition-colors"
            >
              {isAr ? 'عرض الكتالوج' : 'View Catalog'}
            </Link>
            <Link
              href={`/${locale}/admin/courses/new`}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إنشاء دورة جديدة' : 'Add New Course'}</span>
            </Link>
          </div>
        </div>
      </div>
    </AdminGuard>
  );
}
