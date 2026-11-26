/**
 * Purpose: Plain-language Arabic & English summaries for all 18 nested CMS Studio sub-pages (/admin/landing/*).
 * Reused In: frontend/src/lib/admin/section-summaries.ts (merged into the unified admin route summary registry).
 * Key Exports: AdminSectionSummaryEntry interface and ADMIN_CMS_SECTION_SUMMARIES map.
 */

export interface AdminSectionSummaryEntry {
  id: string;
  routePattern: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  actionsAr: string[];
  actionsEn: string[];
}

export const ADMIN_CMS_SECTION_SUMMARIES: Record<string, AdminSectionSummaryEntry> = {
  '/admin/landing/hero': {
    id: 'cms_hero',
    routePattern: '/admin/landing/hero',
    titleAr: 'الرئيسية: الواجهة والعداد التنازلي',
    titleEn: 'Home: Hero Banner & Countdown',
    summaryAr:
      'هنا تعدّل النصوص والصور في أعلى الصفحة الرئيسية، بما يشمل العنوان الترحيبي وبطاقة العد التنازلي للسحب القادم.',
    summaryEn:
      'Edit the top area of the public home page, including the welcome headline, backdrop image, and upcoming draw countdown card.',
    actionsAr: [
      'تعديل العنوان الرئيسي والوصف وأزرار الانتقال بالعربية والإنجليزية',
      'التحكم في نصوص بطاقة العداد التنازلي وقسم آخر 3 فائزين',
      'إظهار أو إخفاء واجهة البانر وحفظ التعديلات مباشرة',
    ],
    actionsEn: [
      'Update the main headline, subtitle, and call-to-action buttons in Arabic and English',
      'Customize labels on the live draw countdown card and latest 3 winners row',
      'Toggle banner visibility and save changes straight to the home page',
    ],
  },
  '/admin/landing/courses-display': {
    id: 'cms_courses_display',
    routePattern: '/admin/landing/courses-display',
    titleAr: 'الرئيسية: قسم عرض الدورات',
    titleEn: 'Home: Courses Section',
    summaryAr:
      'يتيح لك هذا القسم تخصيص طريقة تقديم الدورات التدريبية في الصفحة الرئيسية، من العناوين وحتى تصنيفات التصفية.',
    summaryEn:
      'Customize how courses are introduced on the home page, from section titles to bundle discount wording and category tabs.',
    actionsAr: [
      'تغيير عنوان ووصف قسم الدورات في الصفحة الرئيسية',
      'تعديل نص التوفير عند شراء الدورة الكاملة مقارنة بالأجزاء المنفردة',
      'تنظيم نصوص شريط التصنيفات التي يختار منها الزوار',
    ],
    actionsEn: [
      'Edit the heading and intro text above the public courses grid',
      'Adjust the savings message for full-course bundles versus single parts',
      'Refine the category filter labels visitors use to browse courses',
    ],
  },
  '/admin/landing/referral-faq': {
    id: 'cms_referral_faq',
    routePattern: '/admin/landing/referral-faq',
    titleAr: 'الرئيسية: الأسئلة الشائعة',
    titleEn: 'Home: FAQ Accordion',
    summaryAr:
      'من هنا تدير قائمة الأسئلة والأجوبة التي يراها الزوار في الصفحة الرئيسية لشرح الدورات والتذاكر الترويجية والضمانات ببساطة.',
    summaryEn:
      'Manage the frequently asked questions shown on the home page so visitors clearly understand courses, promotional tickets, and guarantees.',
    actionsAr: [
      'إضافة أسئلة وأجوبة جديدة باللغتين العربية والإنجليزية',
      'تعديل أي إجابة موجودة أو إعادة ترتيب الأسئلة أو حذفها',
      'تحديث عنوان ووصف قسم الأسئلة الشائعة بالكامل',
    ],
    actionsEn: [
      'Add new questions and answers in both Arabic and English',
      'Edit existing answers, reorder questions, or remove outdated items',
      'Update the overall heading and subtitle of the FAQ section',
    ],
  },
  '/admin/landing/raffle-arena': {
    id: 'cms_raffle_arena',
    routePattern: '/admin/landing/raffle-arena',
    titleAr: 'محتوى صفحة السحوبات والجوائز',
    titleEn: 'Draws & Prizes Page Content',
    summaryAr:
      'يخص هذا القسم النصوص والعناوين المعروضة للزوار في صفحة السحوبات والجوائز، مثل الترحيب ومزايا التذاكر الترويجية وأسئلة السحب.',
    summaryEn:
      'Edit the headlines, descriptions, ticket perk highlights, and draw FAQs that visitors read on the public Draws & Prizes page.',
    actionsAr: [
      'تعديل العنوان الرئيسي والوصف أعلى صفحة السحوبات',
      'تحديث نصوص مزايا التذاكر والرسالة الظاهرة عند عدم وجود سحب نشط',
      'مراجعة وتعديل الأسئلة الشائعة الخاصة بالسحوبات',
    ],
    actionsEn: [
      'Update the top title and intro text on the public Draws page',
      'Customize ticket benefit highlights and empty-state notices',
      'Maintain the draw-specific questions and answers shown to learners',
    ],
  },
  '/admin/landing/affiliate-portal': {
    id: 'cms_affiliate_portal',
    routePattern: '/admin/landing/affiliate-portal',
    titleAr: 'محتوى صفحة الشركاء (40%)',
    titleEn: '40% Partners Page Content',
    summaryAr:
      'يتحكم هذا القسم بكل النصوص الظاهرة في صفحة شركاء الـ 40%، بالإضافة إلى رسالة المشاركة الجاهزة التي ينسخها المسوّقون لدعوة أصدقائهم.',
    summaryEn:
      'Control every headline, explanation, withdrawal policy note, and the ready-to-share referral message shown on the 40% Partners page.',
    actionsAr: [
      'تعديل النصوص التعريفية وبطاقة رابط الإحالة وشروط سحب الأرباح',
      'تحديث رسالة المشاركة الجاهزة التي يرسلها المسوقون عبر واتساب وغيرها',
      'إعادة ضبط قالب رسالة المشاركة إلى النص الافتراضي بضغطة واحدة',
    ],
    actionsEn: [
      'Edit onboarding headings, referral link card copy, and payout policy explanations',
      'Customize the pre-written promotional share message partners send to friends',
      'Reset the share message template back to its default text in one click',
    ],
  },
  '/admin/landing/site-shell': {
    id: 'cms_site_shell',
    routePattern: '/admin/landing/site-shell',
    titleAr: 'الهيكل العام والشريط الإخباري والتذييل',
    titleEn: 'Global Header, Ticker & Footer',
    summaryAr:
      'هنا تعدّل العناصر المشتركة التي تظهر في كل صفحات المنصة: الشريط الإخباري المتحرك، نافذة شرح كيفية العمل، رقم دعم واتساب، وروابط التذييل.',
    summaryEn:
      'Manage shared elements that appear across the whole site, including the live news ticker, How It Works guide, WhatsApp support, and footer links.',
    actionsAr: [
      'تحديث رسائل الشريط الإخباري المتحرك أعلى المنصة',
      'تعديل خطوات نافذة «كيف تعمل كنزين» ورقم التواصل عبر واتساب',
      'إدارة روابط التواصل الاجتماعي والمعلومات الظاهرة في أسفل الموقع',
    ],
    actionsEn: [
      'Update announcements scrolling inside the live news ticker',
      'Edit the "How It Works" guide steps and WhatsApp support contact',
      'Manage social links and brand info displayed in the site footer',
    ],
  },
  '/admin/landing/promotional-banner': {
    id: 'cms_promotional_banner',
    routePattern: '/admin/landing/promotional-banner',
    titleAr: 'البانر الترويجي الإضافي',
    titleEn: 'Promotional Banner',
    summaryAr:
      'يسمح لك هذا القسم بتجهيز وتعديل البانر الترويجي الخاص بالحملات والجوائز الكبرى مع تحديد الرابط الذي ينتقل إليه الزائر عند النقر.',
    summaryEn:
      'Configure the extra promotional campaign banner for major prizes, including its headline, short details, and destination link.',
    actionsAr: [
      'تعديل العنوان والوصف والنص التعريفي للبانر الترويجي',
      'تحديد رابط الزر الذي يوجّه الزائر إلى العرض أو التسجيل',
      'إظهار البانر أو إخفاؤه حسب الحملات النشطة حالياً',
    ],
    actionsEn: [
      'Edit the promotional headline, supporting text, and highlight copy',
      'Set the target link visitors open when clicking the banner action',
      'Show or hide the promotional banner as campaigns start or end',
    ],
  },
  '/admin/landing/legal-compliance': {
    id: 'cms_legal_compliance',
    routePattern: '/admin/landing/legal-compliance',
    titleAr: 'النصوص القانونية وإقرارات الشراء',
    titleEn: 'Legal & Compliance Notices',
    summaryAr:
      'هنا تكتب وتحدّث الإقرارات القانونية التي يقرأها المستخدم قبل الشراء، وشروط حماية المشتري، وتنبيهات التحقق من هوية الفائزين.',
    summaryEn:
      'Manage the legal disclosures shown to learners, including purchase terms, buyer protection statements, and winner identity verification notices.',
    actionsAr: [
      'تحديث نص الإقرار الذي يوافق عليه المستخدم قبل إتمام الدفع',
      'تعديل بيانات الشفافية وتوضيح أن التذاكر مكافأة ترويجية مرافقة للدورات',
      'تحديث إشعارات التحقق من الهوية المطلوبة عند استلام الجوائز',
    ],
    actionsEn: [
      'Update the acknowledgment statement learners accept before checkout',
      'Refine buyer protection disclosures explaining promotional course tickets',
      'Edit the identity verification notice shown for prize claims',
    ],
  },
  '/admin/landing/checkout-cart': {
    id: 'cms_checkout_cart',
    routePattern: '/admin/landing/checkout-cart',
    titleAr: 'نصوص السلة وإتمام الدفع',
    titleEn: 'Checkout & Order Confirmation Copy',
    summaryAr:
      'يتحكم هذا القسم بالرسائل المطمئنة التي يراها المتعلم أثناء الدفع وبعد نجاح طلبه، مثل رسالة الأمان وإشعار الحصول على التذاكر الترويجية.',
    summaryEn:
      'Edit the reassuring messages learners see during checkout and right after completing an order, including security notes and confirmation text.',
    actionsAr: [
      'تعديل رسالة الأمان والضمان الظاهرة في نافذة الدفع',
      'تخصيص رسالة التذاكر الترويجية المرفقة مع الشراء',
      'تحديث رسالة التهنئة التي تظهر للمستخدم بعد نجاح الطلب',
    ],
    actionsEn: [
      'Customize the trust and payment-safety notice inside checkout',
      'Edit the promotional ticket gift reminder shown before payment',
      'Update the order confirmation celebration message after checkout',
    ],
  },
  '/admin/landing/course-detail': {
    id: 'cms_course_detail',
    routePattern: '/admin/landing/course-detail',
    titleAr: 'نصوص صفحة تفاصيل الدورة',
    titleEn: 'Course Detail Page Copy',
    summaryAr:
      'هنا تعدّل العناوين والرسائل الثابتة التي تظهر داخل كل صفحة دورة تدريبية، مثل ضمان الجودة المهنية وتوضيح مخرجات التعلم وتوفير الباقة الكاملة.',
    summaryEn:
      'Edit the shared labels and callouts displayed on every course detail page, such as the vocational guarantee notice and full-bundle savings text.',
    actionsAr: [
      'تحديث نص بانر الضمان المهني داخل صفحات الدورات',
      'تعديل عناوين مخرجات التعلم ومميزات شراء الباقة الكاملة',
      'ضبط النصوص باللغتين العربية والإنجليزية بشكل موحّد لكل الدورات',
    ],
    actionsEn: [
      'Update the vocational quality guarantee banner on course pages',
      'Customize learning-outcome headings and full-bundle callouts',
      'Keep shared course-page wording consistent in Arabic and English',
    ],
  },
  '/admin/landing/free-referral': {
    id: 'cms_free_referral',
    routePattern: '/admin/landing/free-referral',
    titleAr: 'بطاقة تذكرة الدعوة المجانية',
    titleEn: 'Free Referral Reward Card',
    summaryAr:
      'يخص هذا القسم النصوص الظاهرة في بطاقة مكافأة الدعوة التي تشجع المستخدمين على دعوة أصدقائهم للتسجيل مقابل تذكرة سحب ترويجية مجانية.',
    summaryEn:
      'Edit the messaging on the referral reward card that encourages users to invite friends to sign up in exchange for a free promotional draw ticket.',
    actionsAr: [
      'تعديل عنوان ووصف عرض الحصول على تذكرة مجانية عند دعوة الأصدقاء',
      'تحديث النص التحفيزي وخطوات الاستفادة من المكافأة',
      'ضبط الصياغة بالعربية والإنجليزية لتكون واضحة للجميع',
    ],
    actionsEn: [
      'Update the title and explanation of the invite-friends free ticket offer',
      'Adjust the motivational copy and simple steps to earn the reward',
      'Keep both Arabic and English versions clear and easy to follow',
    ],
  },
  '/admin/landing/learner-dashboard': {
    id: 'cms_learner_dashboard',
    routePattern: '/admin/landing/learner-dashboard',
    titleAr: 'نصوص لوحة المتدرب الشخصية',
    titleEn: 'Learner Dashboard Copy',
    summaryAr:
      'من هنا تعدّل رسائل الترحيب والتحفيز التي يراها المتعلم داخل لوحته الشخصية، وكذلك الرسالة التي تظهر له إذا لم يشترك في أي دورة بعد.',
    summaryEn:
      'Customize the welcome message, motivational text, and empty-state guidance learners see inside their personal dashboard.',
    actionsAr: [
      'تعديل رسالة الترحيب العليا للمتعلم المسجّل',
      'تخصيص النص الذي يشجع المستخدم الجديد على اختيار أول دورة له',
      'تعديل الرسالة الظاهرة للزائر غير المسجّل عند زيارة الصفحة',
    ],
    actionsEn: [
      'Edit the welcome banner greeting for signed-in learners',
      'Customize the prompt shown when a learner has not enrolled in any course yet',
      'Update the sign-in callout shown to unauthenticated visitors',
    ],
  },
  '/admin/landing/lesson-player': {
    id: 'cms_lesson_player',
    routePattern: '/admin/landing/lesson-player',
    titleAr: 'نصوص مشغل الدروس وشاشة الفتح',
    titleEn: 'Lesson Player & Unlock Screen Copy',
    summaryAr:
      'هنا تعدّل النصوص التي تظهر للمتعلم فوق الأجزاء المغلقة قبل الشراء، وكذلك رسالة التهنئة التي تظهر عند إتمامه لدروس الدورة.',
    summaryEn:
      'Edit the unlock prompt learners see on locked course parts before buying, plus the celebration message shown when they finish a lesson.',
    actionsAr: [
      'تعديل رسالة شاشة فتح الدرس وقائمة المميزات المعروضة للمتعلم',
      'تخصيص رسالة التهنئة التي تظهر بعد إكمال الدرس أو الدورة',
      'مراجعة النصوص بالعربية والإنجليزية مع الحفاظ على وضوح خطوات الاشتراك',
    ],
    actionsEn: [
      'Update the locked-lesson unlock notice and listed course benefits',
      'Customize the completion celebration banner after finishing a lesson',
      'Keep enrollment guidance clear in both Arabic and English',
    ],
  },
  '/admin/landing/promotional-referral': {
    id: 'cms_promotional_referral',
    routePattern: '/admin/landing/promotional-referral',
    titleAr: 'قسم الترويج لبرنامج الشركاء',
    titleEn: 'Promotional Referral Section',
    summaryAr:
      'يسمح لك هذا القسم بتعديل النصوص التسويقية التي تعرّف الزوار ببرنامج الشركاء والعمولات، دون التأثير على حسابات العمولات الفعلية في النظام.',
    summaryEn:
      'Update the public marketing copy that introduces the partner and referral program without changing actual accounting or commission rules.',
    actionsAr: [
      'تعديل العنوان والوصف التعريفي لقسم برنامج الشركاء',
      'تحديث نقاط المزايا التي تشرح للمستخدم كيف يربح من مشاركة الدورات',
      'حفظ التعديلات باللغتين لتظهر للزوار مباشرة',
    ],
    actionsEn: [
      'Edit the heading and description of the public partner program block',
      'Update highlight points explaining how users earn by sharing courses',
      'Save bilingual copy updates without affecting backend payout math',
    ],
  },
  '/admin/landing/search-page': {
    id: 'cms_search_page',
    routePattern: '/admin/landing/search-page',
    titleAr: 'نصوص صفحة البحث الذكي',
    titleEn: 'Smart Search Page Copy',
    summaryAr:
      'هنا تعدّل عنوان صفحة البحث والكلمات المقترحة التي تساعد الزوار في العثور على الدورات بسرعة، إضافة إلى الرسالة الظاهرة عند عدم وجود نتائج.',
    summaryEn:
      'Configure the heading, suggested search keywords, helpful tips, and no-results message on the public course search page.',
    actionsAr: [
      'تعديل عنوان صفحة البحث ونص التوجيه داخل مربع البحث',
      'إضافة أو تعديل الكلمات المقترحة التي يضغط عليها الزوار للبحث السريع',
      'تخصيص الرسالة الظاهرة عندما لا يطابق البحث أي دورة حالية',
    ],
    actionsEn: [
      'Edit the search page header and search-box guidance text',
      'Customize quick suggested keyword chips for faster browsing',
      'Update the friendly message shown when a search returns no results',
    ],
  },
  '/admin/landing/skill-capital': {
    id: 'cms_skill_capital',
    routePattern: '/admin/landing/skill-capital',
    titleAr: 'قسم رسالة المؤسس والمهارة',
    titleEn: 'Founder Message & Mission Section',
    summaryAr:
      'يتحكم هذا القسم بالاقتباس الإلهامي ورسالة المؤسس حول الجمع بين تعلم المهارة وفرصة دعم المشروع، مع إمكانية تعديل النص بسهولة.',
    summaryEn:
      'Edit the founder quote, mission narrative, and author details explaining how KNZiN pairs practical skills with opportunity.',
    actionsAr: [
      'تعديل العنوان الرئيسي ورسالة المؤسس بالعربية والإنجليزية',
      'تحديث اسم أو صفة صاحب الاقتباس المعروض للزوار',
      'حفظ الصياغة الجديدة ومراجعتها قبل النشر',
    ],
    actionsEn: [
      'Update the section title and founder quote in Arabic and English',
      'Edit the author name and caption shown under the quote',
      'Save revised mission wording cleanly',
    ],
  },
  '/admin/landing/system-notices': {
    id: 'cms_system_notices',
    routePattern: '/admin/landing/system-notices',
    titleAr: 'رسائل صفحات الخطأ والتنبيهات',
    titleEn: 'System Notices & Error Pages',
    summaryAr:
      'هنا تعدّل الرسائل الودية والأزرار التي يراها الزائر إذا فتح رابطاً غير موجود (404) أو واجه مشكلة مؤقتة في التحميل ليعود بسهولة للمنصة.',
    summaryEn:
      'Customize the friendly messages and recovery buttons visitors see if they open a missing page (404) or hit a temporary loading problem.',
    actionsAr: [
      'تعديل عنوان ورسالة صفحة «الصفحة غير موجودة» (404)',
      'تحديث نص الرسالة وزر المحاولة مجدداً عند حدوث خطأ مؤقت',
      'ضمان توجيه الزائر بسلاسة للعودة إلى الصفحة الرئيسية',
    ],
    actionsEn: [
      'Edit the headline and explanation on the "Page Not Found" (404) screen',
      'Customize the retry message shown during unexpected errors',
      'Keep recovery buttons clear so visitors can return home smoothly',
    ],
  },
  '/admin/landing/ticket-ladder': {
    id: 'cms_ticket_ladder',
    routePattern: '/admin/landing/ticket-ladder',
    titleAr: 'جدول شرح التذاكر الترويجية',
    titleEn: 'Promotional Ticket Guide Table',
    summaryAr:
      'يخص هذا القسم النصوص التوضيحية التي تشرح للزوار عدد التذاكر الترويجية المرفقة عند شراء جزء واحد أو دورة كاملة، دون تغيير قواعد الإصدار الفعلية.',
    summaryEn:
      'Edit the public explanation table showing how promotional draw tickets accompany single course parts versus full bundles, without altering ticket issuance rules.',
    actionsAr: [
      'تعديل عناوين ووصف جدول التذاكر الترويجية المرفقة مع الدورات',
      'توضيح الفرق بين شراء جزء منفرد وشراء الباقة الكاملة بلغة سهلة',
      'تحديث النصوص التوضيحية بالعربية والإنجليزية في مكان واحد',
    ],
    actionsEn: [
      'Update headings and labels in the promotional ticket explanation table',
      'Clearly explain the difference between buying one part versus a full course bundle',
      'Maintain synchronized Arabic and English wording in one place',
    ],
  },
};
