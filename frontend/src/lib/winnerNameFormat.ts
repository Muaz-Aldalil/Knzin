/**
 * Purpose: Shared Winner Name Formatting engine, Live Example definitions, and Default Non-Real Winner Profiles Pool.
 * Reused In: WinnerMetadataForm.tsx (/admin/draws/[id]), HallOfFameAdminPage (/admin/draws/hall-of-fame), and unit tests.
 * Key Inputs: rawName (full or partial winner name), mode (WinnerNameFormatMode), and virtual_winner_profiles pool array.
 */

export type WinnerNameFormatMode =
  | 'first_and_starred_rest'
  | 'first_and_starred_last'
  | 'first_only'
  | 'first_and_initials'
  | 'exact';

export interface VirtualWinnerProfile {
  id: string;
  name: string;
  governorate: string;
  avatar_url?: string | null;
}

export interface WinnerNameFormatOption {
  value: WinnerNameFormatMode;
  title_ar: string;
  title_en: string;
  desc_ar: string;
  desc_en: string;
  example_input_ar: string;
  example_output_ar: string;
  example_input_en: string;
  example_output_en: string;
}

export const WINNER_NAME_FORMAT_OPTIONS: WinnerNameFormatOption[] = [
  {
    value: 'first_and_starred_rest',
    title_ar: 'الاسم الأول + نجوم للثاني والأخير (موصى به)',
    title_en: 'First Name + Starred 2nd & Last (Recommended)',
    desc_ar: 'يظهر الاسم الأول كاملاً مع أول حرف متبوعاً بنجوم للاسمان الثاني والثالث.',
    desc_en: 'Shows full first name with first letter + stars for 2nd and 3rd names.',
    example_input_ar: 'أحمد محمد علي',
    example_output_ar: 'أحمد م*** ع***',
    example_input_en: 'Ahmed Mohammed Ali',
    example_output_en: 'Ahmed M*** A***',
  },
  {
    value: 'first_and_starred_last',
    title_ar: 'الاسم الأول + نجوم للاسم الأخير فقط',
    title_en: 'First Name + Starred Last Name Only',
    desc_ar: 'يظهر الاسم الأول كاملاً مع أول حرف متبوعاً بنجوم للاسم الأخير فقط.',
    desc_en: 'Shows full first name and masks only the last name with stars.',
    example_input_ar: 'أحمد محمد علي',
    example_output_ar: 'أحمد ع***',
    example_input_en: 'Ahmed Mohammed Ali',
    example_output_en: 'Ahmed A***',
  },
  {
    value: 'first_only',
    title_ar: 'الاسم الأول فقط',
    title_en: 'First Name Only',
    desc_ar: 'يعرض الاسم الأول للفائز فقط بدون الأسماء التالية.',
    desc_en: 'Displays only the winner’s first name without middle or last names.',
    example_input_ar: 'أحمد محمد علي',
    example_output_ar: 'أحمد',
    example_input_en: 'Ahmed Mohammed Ali',
    example_output_en: 'Ahmed',
  },
  {
    value: 'first_and_initials',
    title_ar: 'الاسم الأول + الأحرف الأولى',
    title_en: 'First Name + Initials',
    desc_ar: 'يظهر الاسم الأول كاملاً متبوعاً بالحرف الأول ونقطة لبقية الأسماء.',
    desc_en: 'Shows full first name followed by initials for remaining names.',
    example_input_ar: 'أحمد محمد علي',
    example_output_ar: 'أحمد م. ع.',
    example_input_en: 'Ahmed Mohammed Ali',
    example_output_en: 'Ahmed M. A.',
  },
  {
    value: 'exact',
    title_ar: 'النص الكامل كما كُتب بالضبط',
    title_en: 'Exact Full Name as Typed',
    desc_ar: 'يعرض الاسم المدخل كاملاً كما كتبه المشرف دون إخفاء أو نجوم.',
    desc_en: 'Displays the exact name string as entered without stars or truncation.',
    example_input_ar: 'أحمد محمد علي',
    example_output_ar: 'أحمد محمد علي',
    example_input_en: 'Ahmed Mohammed Ali',
    example_output_en: 'Ahmed Mohammed Ali',
  },
];

export const DEFAULT_VIRTUAL_WINNER_PROFILES: VirtualWinnerProfile[] = [
  { id: 'vwp-1', name: 'أحمد محمد الشمري', governorate: 'SA', avatar_url: '' },
  { id: 'vwp-2', name: 'سارة خالد العتيبي', governorate: 'AE', avatar_url: '' },
  { id: 'vwp-3', name: 'عمر عبد الله الكبيسي', governorate: 'QA', avatar_url: '' },
  { id: 'vwp-4', name: 'فاطمة يوسف الدوسري', governorate: 'KW', avatar_url: '' },
  { id: 'vwp-5', name: 'مروان جاسم العبيدي', governorate: 'IQ', avatar_url: '' },
  { id: 'vwp-6', name: 'ريم حسن الحربي', governorate: 'OM', avatar_url: '' },
  { id: 'vwp-7', name: 'خالد راشد المنصوري', governorate: 'BH', avatar_url: '' },
  { id: 'vwp-8', name: 'نور الهدى محمود', governorate: 'EG', avatar_url: '' },
];

export function isValidWinnerNameFormat(
  mode: string | null | undefined
): mode is WinnerNameFormatMode {
  return (
    mode === 'first_and_starred_rest' ||
    mode === 'first_and_starred_last' ||
    mode === 'first_only' ||
    mode === 'first_and_initials' ||
    mode === 'exact'
  );
}

/**
 * Formats a full or partial winner name according to the chosen WinnerNameFormatMode.
 * Matches backend DrawLifecycleService::formatWinnerDisplayName() 1:1.
 */
export function formatWinnerName(
  rawName: string,
  mode?: WinnerNameFormatMode | string | null
): string {
  const trimmed = (rawName || '').replace(/\s+/g, ' ').trim();
  if (!trimmed) {
    return '';
  }

  const effectiveMode: WinnerNameFormatMode = isValidWinnerNameFormat(mode)
    ? mode
    : 'first_and_starred_rest';

  if (effectiveMode === 'exact') {
    return trimmed;
  }

  const parts = trimmed.split(' ').filter(Boolean);
  if (parts.length === 0) {
    return trimmed;
  }

  const first = parts[0];
  if (parts.length === 1) {
    if (effectiveMode === 'first_only') {
      return first.replace(/\*+/g, '') || first;
    }
    return first;
  }

  if (effectiveMode === 'first_only') {
    return first.replace(/\*+/g, '') || first;
  }

  if (effectiveMode === 'first_and_starred_last') {
    const last = parts[parts.length - 1];
    const cleanLast = last.replace(/\*+/g, '');
    const maskedLast = cleanLast ? `${Array.from(cleanLast)[0]}***` : last;
    return `${first} ${maskedLast}`;
  }

  if (effectiveMode === 'first_and_initials') {
    const initials = parts
      .slice(1)
      .map((part) => {
        const clean = part.replace(/[*.]/g, '');
        return clean ? `${Array.from(clean)[0]}.` : '';
      })
      .filter(Boolean);
    return initials.length > 0 ? `${first} ${initials.join(' ')}` : first;
  }

  // Default: first_and_starred_rest
  const maskedRest = parts.slice(1).map((part) => {
    if (part.includes('*')) {
      return part;
    }
    const chars = Array.from(part);
    return chars.length > 0 ? `${chars[0]}***` : part;
  });

  return `${first} ${maskedRest.join(' ')}`;
}
