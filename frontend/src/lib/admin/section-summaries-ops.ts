/**
 * Purpose: Plain-language Arabic & English summaries for Courses, Affiliates, Draws, Winner Claims, Payouts, and Co-Prizes admin routes.
 * Reused In: frontend/src/lib/admin/section-summaries.ts (merged into the unified admin route summary registry).
 * Key Exports: ADMIN_OPS_SECTION_SUMMARIES map.
 */

import type { AdminSectionSummaryEntry } from './section-summaries-cms';

export const ADMIN_OPS_SECTION_SUMMARIES: Record<string, AdminSectionSummaryEntry> = {
  '/admin/courses': {
    id: 'courses',
    routePattern: '/admin/courses',
    titleAr: 'إدارة الدورات التدريبية',
    titleEn: 'Course Management',
    summaryAr:
      'هذا القسم هو مكتبة الدورات التدريبية في كنزين: يمكنك فيه استعراض كل الدورات، إضافة دورة جديدة، تعديل الأسعار وعدد التذاكر الترويجية، وتنظيم التصنيفات.',
    summaryEn:
      'Manage the entire KNZiN course catalog: view all courses, create new ones, adjust prices and included promotional tickets, and organize categories.',
    actionsAr: [
      'إنشاء دورة جديدة أو فتح أي دورة حالية لتعديل أجزائها ودروسها',
      'تعديل سعر الجزء المنفرد وسعر الباقة الكاملة وعدد التذاكر المرفقة',
      'إدارة تصنيفات الدورات أو نشر الدورة أو أرشفتها في أي وقت',
    ],
    actionsEn: [
      'Add a new course or open an existing course to edit its parts and lessons',
      'Update single-part and full-bundle USD prices and included draw tickets',
      'Manage course categories and publish or archive courses anytime',
    ],
  },
  '/admin/courses/new': {
    id: 'courses_new',
    routePattern: '/admin/courses/new',
    titleAr: 'إضافة دورة تدريبية جديدة',
    titleEn: 'Create New Course',
    summaryAr:
      'تبدأ من هنا إنشاء دورة جديدة عبر إدخال اسمها ووصفها وصورتها وسعرها وعدد التذاكر الترويجية المرفقة بها، ثم تنتقل لإضافة الأجزاء والدروس.',
    summaryEn:
      'Start a brand-new course by filling in its Arabic and English titles, description, cover image, pricing, and included tickets before adding lessons.',
    actionsAr: [
      'كتابة اسم الدورة ووصفها ومخرجات التعلم باللغتين العربية والإنجليزية',
      'تحديد سعر الجزء المنفرد وسعر الباقة الكاملة ورفع صورة الغلاف',
      'حفظ الدورة للانتقال مباشرة إلى إضافة الأجزاء والملفات الصوتية وملفات PDF',
    ],
    actionsEn: [
      'Enter the course title, description, and key learning outcomes in Arabic and English',
      'Set single-part and full-bundle USD prices and upload a cover image',
      'Save the course to immediately add its 6 parts, audio files, and PDF lessons',
    ],
  },
  '/admin/courses/[id]': {
    id: 'courses_detail',
    routePattern: '/admin/courses/[id]',
    titleAr: 'تعديل تفاصيل الدورة والدروس',
    titleEn: 'Edit Course & Curriculum',
    summaryAr:
      'هنا تعدّل كل ما يخص هذه الدورة بالتفصيل: معلوماتها العامة وأسعارها، إضافة أو تعديل الأجزاء الستة، ورفع الدروس الصوتية وملفات PDF والفيديو.',
    summaryEn:
      'Edit everything inside this specific course: update its info and prices, manage its parts, and upload or replace audio, PDF, and video materials.',
    actionsAr: [
      'تعديل عنوان الدورة والغلاف والأسعار وعدد التذاكر الترويجية المرفقة',
      'إضافة أو ترتيب أو تعديل الأجزاء والدروس داخل المنهاج',
      'رفع الملفات الصوتية ومستندات PDF التي تُعرض للمتعلمين داخل المنصة',
    ],
    actionsEn: [
      'Update the course title, cover image, pricing, and promotional ticket counts',
      'Add, reorder, or edit individual course parts and lessons',
      'Upload audio tracks and PDF documents displayed directly inside the learner stage',
    ],
  },
  '/admin/courses/guide': {
    id: 'courses_guide',
    routePattern: '/admin/courses/guide',
    titleAr: 'دليل إعداد الدورات التدريبية',
    titleEn: 'Course Creation Guide',
    summaryAr:
      'هذه صفحة إرشادية تشرح لفريق الإدارة خطوة بخطوة أفضل طريقة لتجهيز الدورة وتقسيم أجزائها وضبط أسعارها قبل نشرها للمتعلمين.',
    summaryEn:
      'A step-by-step reference manual for admins showing how to structure courses, organize parts, set pricing, and prepare media before publishing.',
    actionsAr: [
      'الاطلاع على الخطوات القياسية لإعداد دورة مكتملة من البداية للنهاية',
      'فهم قواعد تسعير الأجزاء والباقة الكاملة وتوزيع التذاكر الترويجية',
      'التعرف على أفضل ممارسات رفع الملفات الصوتية ومستندات PDF وأرشفة الدورات',
    ],
    actionsEn: [
      'Follow the recommended checklist for building a complete course from start to finish',
      'Review how single-part vs. full-bundle pricing and promotional tickets work',
      'Check best practices for uploading audio/PDF lessons and safely archiving courses',
    ],
  },
  '/admin/affiliates': {
    id: 'affiliates',
    routePattern: '/admin/affiliates',
    titleAr: 'دليل الشركاء والمسوقين (40%)',
    titleEn: '40% Partners & Affiliates Directory',
    summaryAr:
      'يعرض هذا القسم قائمة شركاء الـ 40% وأرصدة عمولاتهم الناتجة عن مبيعات الدورات عبر روابطهم، مع إمكانية تصفير الرصيد بضغطة واحدة بعد التحويل اليدوي.',
    summaryEn:
      'View all 40% referral partners, check their earned and available USD balances, inspect ledger history, and settle balances in one click after manual payout.',
    actionsAr: [
      'استعراض كل مسوّق ومراجعة إجمالي مبيعاته وعمولاته المتاحة والمدفوعة',
      'تصفير رصيد المسوّق بضغطة واحدة بعد إرسال التحويل اليدوي أو عبر ويسترن يونيون',
      'متابعة سجل المعاملات والعمولات المرتبطة بكل شريك بشفافية كاملة',
    ],
    actionsEn: [
      'Browse every partner’s total referred sales, paid earnings, and available balance',
      'Confirm manual or Western Union transfers and zero out a balance in one click',
      'Review each partner’s commission ledger and transaction history',
    ],
  },
  '/admin/affiliates/content': {
    id: 'affiliates_content',
    routePattern: '/admin/affiliates/content',
    titleAr: 'محتوى صفحة الشركاء (40%)',
    titleEn: '40% Partner Page Content',
    summaryAr:
      'من هنا تعدّل جميع النصوص الظاهرة للمسوقين في صفحة الشركاء 40%، بما في ذلك شرح العمولة ورسالة المشاركة الجاهزة التي ينسخها الشركاء.',
    summaryEn:
      'Edit all text shown on the public 40% Partners page, including commission explanations, payout rules, and the pre-written share message template.',
    actionsAr: [
      'تحديث العناوين والشرح الظاهر في صفحة الشركاء 40%',
      'تعديل رسالة الترويج الجاهزة التي يشاركها المسوقون مع رابط الإحالة',
      'استعادة القالب الافتراضي لرسالة المشاركة أو حفظ التعديلات فوراً',
    ],
    actionsEn: [
      'Update headlines and program descriptions shown on the 40% Partners page',
      'Customize the ready-to-share referral message template partners copy and send',
      'Reset to the default share template or publish updated copy immediately',
    ],
  },
  '/admin/draws': {
    id: 'draws',
    routePattern: '/admin/draws',
    titleAr: 'إدارة السحوبات والجوائز',
    titleEn: 'Prize Draws Management',
    summaryAr:
      'هنا تدير جميع السحوبات الترويجية (اليومي والأسبوعي والشهري): إنشاء سحب جديد، تفعيله في العداد التنازلي على الموقع، اختيار الفائز، أو إغلاق السحب.',
    summaryEn:
      'Control all promotional draws (Daily, Weekly, and Monthly): create new draws, activate them on the public countdown, select winners, or close finished draws.',
    actionsAr: [
      'إنشاء سحب جديد مع صورة وقيمة الجائزة أو إضافة سحب سريع للعداد',
      'تفعيل السحب ليظهر مباشرة للمتعلمين في الصفحة الرئيسية وصفحة السحوبات',
      'فتح تفاصيل أي سحب لاختيار الفائز أو تعديل الجوائز أو حذف السحب',
    ],
    actionsEn: [
      'Create a new draw with prize value and image, or quick-add an active draw',
      'Activate a draw so it appears live on the public countdown and draw arena',
      'Open any draw to manage prizes, trigger winner selection, or delete it',
    ],
  },
  '/admin/draws/new': {
    id: 'draws_new',
    routePattern: '/admin/draws/new',
    titleAr: 'إنشاء سحب ترويجي جديد',
    titleEn: 'Create New Draw',
    summaryAr:
      'تجهّز في هذه الصفحة سحباً جديداً بتحديد نوعه (يومي أو أسبوعي أو شهري)، عنوانه، موعده، وقيمة وصورة الجائزة قبل حفظه كمسودة أو تفعيله فوراً.',
    summaryEn:
      'Set up a new promotional draw by choosing its schedule tier, title, draw date, prize value, and image, then save it as a draft or activate it right away.',
    actionsAr: [
      'إدخال اسم السحب بالعربية والإنجليزية وتحديد فئته وموعد إجرائه',
      'تحديد قيمة الجائزة بالدولار ($) ورفع صورة الجائزة من جهازك',
      'تفعيل السحب مباشرة في العداد التنازلي أو حفظه كمسودة للعودة إليه لاحقاً',
    ],
    actionsEn: [
      'Enter the draw name in Arabic and English, pick its cadence tier, and set its date',
      'Set the USD prize amount and upload a prize image from your device',
      'Publish straight to the live countdown or save as a draft first',
    ],
  },
  '/admin/draws/[id]': {
    id: 'draws_detail',
    routePattern: '/admin/draws/[id]',
    titleAr: 'إدارة تفاصيل السحب والفائزين',
    titleEn: 'Manage Draw & Winners',
    summaryAr:
      'هذه لوحة التحكم الكاملة لسحب واحد محدد: تنقل فيها السحب بين مراحله، تعدّل جوائزه، وتختار الفائز وتوثّق بياناته أو تحذف السحب.',
    summaryEn:
      'Full control panel for one specific draw: move it through its lifecycle, edit prizes, pick and record the winning ticket, or delete the draw.',
    actionsAr: [
      'نشر السحب أو إكماله ومتابعة حالته الحالية وتفاصيل التذاكر المشاركة',
      'تعديل قائمة الجوائز المرتبطة بهذا السحب قبل قفله',
      'اختيار الفائز (عشوائي أو محدد أو من تذاكر الإدارة الاحتياطية) وتوثيق بياناته',
    ],
    actionsEn: [
      'Publish or complete the draw and review its current status and ticket pool',
      'Add or edit prizes attached to this draw before it is locked',
      'Select and record the winner (auto-random, targeted, or reserve ticket) or delete the draw',
    ],
  },
  '/admin/draws/hall-of-fame': {
    id: 'draws_hall_of_fame',
    routePattern: '/admin/draws/hall-of-fame',
    titleAr: 'آخر 10 فائزين ولوحة الشرف',
    titleEn: 'Last 10 Winners & Hall of Fame',
    summaryAr:
      'هنا تدير قائمة آخر 10 فائزين التي تظهر للجمهور في صفحة السحوبات، وتختار كيف تُعرض أسماء الفائزين وتضيف صورهم وبيانات جوائزهم.',
    summaryEn:
      'Manage the public Last 10 Winners showcase on the Draws page, upload winner photos, maintain fallback display profiles, and choose how winner names appear.',
    actionsAr: [
      'إضافة أو تعديل الفائزين المعروضين مع رفع صور شخصية آمنة',
      'اختيار طريقة عرض أسماء الفائزين (الاسم الأول فقط، المختصر، أو الكامل)',
      'تحديث عناوين لوحة الشرف وقائمة ملفات الفائزين الافتراضية',
    ],
    actionsEn: [
      'Add or edit showcased winners along with their profile photos and prize details',
      'Choose the public name display format (first name, masked, or full name)',
      'Update Hall of Fame headings and manage the backup winner profiles pool',
    ],
  },
  '/admin/draws/media': {
    id: 'draws_media',
    routePattern: '/admin/draws/media',
    titleAr: 'البث المباشر والبودكاست',
    titleEn: 'Watch Live & Podcast Media',
    summaryAr:
      'يتحكم هذا القسم بروابط البث المباشر للسحوبات وحلقات البودكاست واللقاءات مع المتدربين التي يشاهدها الزوار في صفحة السحوبات.',
    summaryEn:
      'Manage the live-stream watch links for draws and the podcast episodes or learner interviews featured on the public Draws page.',
    actionsAr: [
      'إضافة أو تحديث رابط البث المباشر لمشاهدة السحوبات لحظة بلحظة',
      'إدارة عناوين وروابط حلقات البودكاست ولقاءات المتدربين',
      'حفظ التغييرات لتظهر فوراً في قسم الوسائط للجمهور',
    ],
    actionsEn: [
      'Add or update the live-broadcast URL so visitors can watch draws live',
      'Edit podcast episode titles, descriptions, and video/audio links',
      'Save updates directly to the public Draws media showcase',
    ],
  },
  '/admin/winner-claims': {
    id: 'winner_claims',
    routePattern: '/admin/winner-claims',
    titleAr: 'طلبات الفائزين والسحب الآلي',
    titleEn: 'Winner Claims & Auto-Draw Center',
    summaryAr:
      'تستقبل هنا بيانات الهوية ورقم الهاتف التي يرسلها الفائزون لاستلام جوائزهم، وترد عليهم مباشرة، وتتابع السحوبات المجدولة آلياً.',
    summaryEn:
      'Review prize-claim identity and phone forms submitted by winners, send direct replies, mark prizes as delivered, and manage automated scheduled draws.',
    actionsAr: [
      'مراجعة طلبات استلام الجوائز والتحقق من هوية الفائز وبيانات تواصله',
      'إرسال رد مباشر للفائز وتوثيق حالة تسليم الجائزة',
      'متابعة الفائزين الذين لم يرسلوا بياناتهم بعد والتحكم بجدول السحب الآلي',
    ],
    actionsEn: [
      'Inspect winner identity verification forms and contact details',
      'Reply directly to winners and record when each prize has been delivered',
      'Track notified winners who have not submitted claims yet and control automated draws',
    ],
  },
  '/admin/payouts': {
    id: 'payouts',
    routePattern: '/admin/payouts',
    titleAr: 'طلبات سحب الأرباح',
    titleEn: 'Payout Settlements',
    summaryAr:
      'يجمع هذا القسم طلبات سحب الأرباح التي يرسلها شركاء الـ 40%: يمكنك قبول الطلب بعد إرسال الحوالة المالية، أو رفضه ليعود المبلغ تلقائياً إلى محفظة الشريك.',
    summaryEn:
      'Handle withdrawal requests sent by 40% partners: mark a transfer as paid (with an optional receipt) or reject a request to automatically return the funds to their balance.',
    actionsAr: [
      'مراجعة تفاصيل كل طلب سحب (الاسم، رقم الهاتف، والمبلغ بالدولار $)',
      'تأكيد التحويل اليدوي أو عبر ويسترن يونيون وتصفير المبلغ مع إرفاق وصل اختياري',
      'رفض الطلبات غير الصالحة مع ذكر السبب وإرجاع الرصيد تلقائياً للشريك',
    ],
    actionsEn: [
      'Review each payout request’s partner name, WhatsApp/phone number, and USD amount',
      'Confirm manual or Western Union transfers with an optional receipt and settle the request',
      'Reject invalid requests with a reason so the partner’s balance is restored automatically',
    ],
  },
  '/admin/coprizes': {
    id: 'coprizes',
    routePattern: '/admin/coprizes',
    titleAr: 'جوائز الشركاء (حصة الـ 40%)',
    titleEn: 'Partner Co-Prizes (40% Win Share)',
    summaryAr:
      'عندما يفوز متعلم سجّل عن طريق أحد الشركاء في سحب، يُراجع هنا استحقاق الشريك لحصة الـ 40% بعد التأكد من هوية الفائز وصحة السحب قبل صرفها.',
    summaryEn:
      'When a buyer invited by a partner wins a draw, review and approve the partner’s 40% co-prize share here after confirming winner identity and draw validity.',
    actionsAr: [
      'متابعة حالات جوائز الشركاء المرتبطة بالفائزين في السحوبات',
      'اعتماد وصرف حصة الشريك فقط بعد اكتمال التحقق من الهوية ونزاهة السحب',
      'سحب أو إلغاء الجائزة مع توثيق السبب إذا أُلغيت إحدى الموافقات لاحقاً',
    ],
    actionsEn: [
      'Review pending partner co-prize shares tied to draw winners',
      'Release the partner’s share once both winner identity and draw checks are approved',
      'Revoke a co-prize with a recorded reason if an underlying approval is cancelled',
    ],
  },
};
