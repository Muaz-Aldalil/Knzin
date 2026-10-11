import { TourDefinition } from './types';

export const PUBLIC_TOUR_STORAGE_KEY = 'knzin_public_tour_v1';

export const PUBLIC_TOUR: TourDefinition = {
  id: 'public',
  storageKey: PUBLIC_TOUR_STORAGE_KEY,
  steps: [
    {
      id: 'public-hero',
      targetSelector: '[data-tour="public-hero"]',
      titleAr: 'مرحباً بك في كَنزين (KNZiN)',
      titleEn: 'Welcome to KNZiN',
      descAr:
        'المنصة الأولى للتدريب المهني العملي في العراق. نعلّمك مهارات العمل الحر المطلوبة في السوق، وتحصل مع كل اشتراك على تذاكر سحب ترويجية مجانية لفرصة ربح تمويل مشروعك.',
      descEn:
        "Iraq's premier practical vocational training platform. Learn high-demand freelance and trade skills, and receive complimentary promotional draw tickets with every purchase.",
      placement: 'bottom',
      hintAr: 'تعليم مهني معتمد • تذاكر ترويجية مجانية',
      hintEn: 'Accredited Training • Free Promotional Tickets',
    },
    {
      id: 'public-catalog',
      targetSelector: '[data-tour="public-catalog"]',
      titleAr: 'الدورات المهنية ونظام الأجزاء',
      titleEn: 'Vocational Courses & Modular Units',
      descAr:
        'اختر المساق الذي يناسب طموحك. يمكنك شراء جزء تدريبي مستقل بـ 2$ مع تذكرة سحب مجانية، أو اقتناء الحقيبة الشاملة بـ 10$ والحصول على 15 تذكرة سحب!',
      descEn:
        'Choose your desired curriculum. Enroll in individual parts for $2 (1 ticket) or unlock the complete comprehensive bundle for $10 with 15 promotional draw tickets!',
      placement: 'top',
      hintAr: '2$ للجزء الواحد أو 10$ للحقيبة الكاملة',
      hintEn: '$2 per part or $10 for full bundle',
    },
    {
      id: 'public-tickets',
      targetSelector: '[data-tour="header-tickets"]',
      titleAr: 'دفتر تذاكر السحب الترويجية',
      titleEn: 'Promotional Tickets Ledger',
      descAr:
        'تابع تذاكر السحب الترويجية المجانية المكتسبة مع كل دورة من هنا دون مغادرة الصفحة. جميع السحوبات إلكترونية ومحمية بخوارزميات عشوائية معلنة النزاهة وتبث مباشرة.',
      descEn:
        'Track all your complimentary promotional draw tickets earned with course purchases right here without navigating away. All draws are cryptographically provably fair and broadcast live.',
      placement: 'bottom',
      hintAr: 'سجل فوري شفاف للتذاكر المكتسبة',
      hintEn: 'Real-time transparent ticket inventory',
    },
    {
      id: 'public-menu',
      targetSelector: '[data-tour="header-menu"]',
      titleAr: 'الحساب، المظهر وإعادة الجولة',
      titleEn: 'Account, Settings & Tour Replay',
      descAr:
        'من هنا يمكنك تبديل اللغة (عربي/إنجليزي)، تفعيل المظهر الداكن، الوصول إلى محفظتك ودوراتك، أو إعادة تشغيل هذه الجولة الإرشادية في أي وقت.',
      descEn:
        'From here you can switch languages, toggle dark mode, access your learning hub and wallet, or replay this interactive guide anytime.',
      placement: 'bottom',
      hintAr: 'يمكنك دائماً إعادة تشغيل الجولة من هنا',
      hintEn: 'You can always replay the tour from here',
    },
  ],
};
