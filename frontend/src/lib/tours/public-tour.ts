import { TourDefinition } from './types';

export const PUBLIC_TOUR_STORAGE_KEY = 'knzin_public_tour_v1';

export const PUBLIC_TOUR: TourDefinition = {
  id: 'public',
  storageKey: PUBLIC_TOUR_STORAGE_KEY,
  steps: [
    {
      id: 'public-hero',
      targetSelector: '[data-tour="public-hero"]',
      titleAr: 'مرحباً بك في كنزين (KNZiN)',
      titleEn: 'Welcome to KNZiN',
      descAr:
        'المنصة الرائدة للتدريب المهني العملي. نعلّمك مهارات العمل الحر المطلوبة في سوق العمل من خلال دورات تطبيقية مركزة.',
      descEn:
        'The premier practical vocational training platform. Learn high-demand freelance and trade skills through focused hands-on courses.',
      placement: 'bottom',
      hintAr: 'تعليم مهني عملي • دورات بأجزاء مستقلة',
      hintEn: 'Practical Training • Modular Courses',
    },
    {
      id: 'public-catalog',
      targetSelector: '[data-tour="public-catalog"]',
      titleAr: 'الدورات المهنية ونظام الأجزاء',
      titleEn: 'Vocational Courses & Modular Units',
      descAr:
        'اختر المساق الذي يناسب طموحك. يمكنك شراء جزء تدريبي مستقل، أو اقتناء الحقيبة الشاملة للوصول إلى كامل أجزاء الدورة!',
      descEn:
        'Choose your desired curriculum. Enroll in individual parts or unlock the complete comprehensive bundle with all its modules!',
      placement: 'top',
      hintAr: 'جزء مستقل أو الحقيبة الكاملة',
      hintEn: 'Individual part or full bundle',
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
