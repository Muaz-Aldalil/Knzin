export const REFERRAL_PLACEHOLDER_TOKEN = '[رابط_الإحالة_هنا]';
export const REFERRAL_PLACEHOLDER_TOKEN_EN = '{referral_url}';

export const DEFAULT_REFERRAL_SHARE_TEMPLATE_AR =
  'صديقي، لا تفوت هذه الفرصة! منصة "كنزين" فتحت أبوابها لتقدم لك كنزين حقيقيين: "كنز المعرفة" لتأسيس مشروعك من الصفر، و"كنز الجائزة" لتربح تمويلاً لمشروعك بقيمة 100,000 دولار!\nاشترك الآن في الدورة التدريبية واحصل مع شرائك على هدية تذاكر السحب المجانية (تذكرة للجزء و12 تذكرة للدورة الكاملة) عبر هذا الرابط:\n[رابط_الإحالة_هنا]';

export const DEFAULT_REFERRAL_SHARE_TEMPLATE_EN =
  'My friend, don\'t miss this opportunity! The "KNZiN" platform has opened its doors to offer you two real treasures: the "Treasure of Knowledge" to build your business from scratch, and the "Treasure of the Prize" to win $100,000 in funding for your project!\nEnroll in a training course now and receive complimentary draw tickets with your purchase (1 ticket per part, or 12 tickets for the full course) via this link:\n{referral_url}';

const SUPPORTED_PLACEHOLDERS = [
  '[رابط_الإحالة_هنا]',
  '{url}',
  '{referral_url}',
] as const;

/**
 * Compiles the ready-to-share promotional message with the user's live referral URL.
 * Supports [رابط_الإحالة_هنا], {url}, and {referral_url}.
 * Automatically appends the referral URL on a new line if the template omitted the placeholder.
 */
export function buildReferralShareMessage(
  referralUrl: string,
  locale: string = 'ar',
  customTemplate?: string | null
): string {
  const cleanUrl = (referralUrl || '').trim();
  const fallbackTemplate =
    locale === 'en'
      ? DEFAULT_REFERRAL_SHARE_TEMPLATE_EN
      : DEFAULT_REFERRAL_SHARE_TEMPLATE_AR;

  const rawTemplate = (
    typeof customTemplate === 'string' && customTemplate.trim().length > 0
      ? customTemplate.replace(/<[^>]*>?/gm, '').trim()
      : fallbackTemplate
  );

  if (!cleanUrl) {
    return rawTemplate;
  }

  let hasPlaceholder = false;
  let compiled = rawTemplate;

  for (const token of SUPPORTED_PLACEHOLDERS) {
    if (compiled.includes(token)) {
      hasPlaceholder = true;
      compiled = compiled.split(token).join(cleanUrl);
    }
  }

  if (!hasPlaceholder && !compiled.includes(cleanUrl)) {
    compiled = `${compiled}\n${cleanUrl}`;
  }

  return compiled;
}

/**
 * Copies text to the clipboard with a safe textarea fallback.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    if (window.navigator?.clipboard?.writeText) {
      await window.navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    return true;
  } catch {
    return false;
  }
}

/**
 * Shares via Web Share API when requested (and supported), otherwise copies to clipboard.
 */
export async function shareOrCopyReferralMessage(
  message: string,
  preferNativeShare: boolean = false
): Promise<'shared' | 'copied'> {
  if (
    preferNativeShare &&
    typeof window !== 'undefined' &&
    typeof window.navigator?.share === 'function'
  ) {
    try {
      await window.navigator.share({ text: message });
      return 'shared';
    } catch {
      // User cancelled or share failed; fall back to clipboard copy
    }
  }

  await copyTextToClipboard(message);
  return 'copied';
}
