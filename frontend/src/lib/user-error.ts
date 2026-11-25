/**
 * Purpose: Central user-facing error classifier, technical-leak firewall (CWE-209), and bilingual (AR/EN) message resolver.
 * Reused In: api-client.ts, AdminFeedbackContext.tsx, field-error.tsx, crash boundaries, and all public/learner/admin error surfaces.
 * Key Props/Inputs: resolveUserFacingError(error, options), getUserErrorMessage(error, locale, fallbackAr, fallbackEn), isTechnicalOrUnsafeMessage(msg, locale).
 */

export type UserErrorLocale = 'ar' | 'en';

export type UserErrorAction =
  | 'load'
  | 'save'
  | 'upload'
  | 'delete'
  | 'auth'
  | 'checkout'
  | 'action';

export type UserErrorCategory =
  | 'network'
  | 'timeout'
  | 'session'
  | 'permission'
  | 'not_found'
  | 'payload_too_large'
  | 'validation'
  | 'conflict'
  | 'rate_limit'
  | 'chunk_outdated'
  | 'system';

export interface ResolveUserErrorOptions {
  locale?: string | null;
  fallbackAr?: string;
  fallbackEn?: string;
  action?: UserErrorAction;
}

export interface ResolvedUserFacingError {
  category: UserErrorCategory;
  title: string;
  message: string;
  isRetryable: boolean;
}

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const LATIN_WORD_RE = /[A-Za-z]{3,}/;

const CHUNK_ERROR_PATTERNS: RegExp[] = [
  /ChunkLoadError/i,
  /Loading chunk [\w-]+ failed/i,
  /Loading CSS chunk [\w-]+ failed/i,
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
];

const NETWORK_ERROR_PATTERNS: RegExp[] = [
  /Failed to fetch/i,
  /NetworkError/i,
  /Network request failed/i,
  /^Load failed$/i,
  /ERR_INTERNET_DISCONNECTED/i,
  /ERR_NETWORK/i,
  /ERR_CONNECTION_/i,
  /ERR_NAME_NOT_RESOLVED/i,
  /انقطاع الإنترنت/,
  /انقطاع الاتصال بالإنترنت/,
  /تعذر الاتصال بالخادم/,
];

const TIMEOUT_ERROR_PATTERNS: RegExp[] = [
  /TimeoutError/i,
  /Request timed out/i,
  /The operation timed out/i,
  /ETIMEDOUT/i,
  /ECONNABORTED/i,
];

const TECHNICAL_OR_GENERIC_PATTERNS: RegExp[] = [
  // JavaScript / V8 / SpiderMonkey / WebKit runtime exceptions
  /Cannot read propert(?:y|ies) of (?:undefined|null)/i,
  /Cannot set propert(?:y|ies) of (?:undefined|null)/i,
  /Cannot destructure property/i,
  /Cannot convert undefined or null to object/i,
  /\b(?:undefined|null) is not an? (?:object|function)\b/i,
  /\bis not defined\b/i,
  /\bis not a function\b/i,
  /\bis not iterable\b/i,
  /\bis not a constructor\b/i,
  /\b(?:TypeError|ReferenceError|SyntaxError|RangeError|URIError|EvalError|AggregateError|DOMException|AbortError)\b/,
  /Unexpected token/i,
  /Unexpected end of JSON/i,
  /JSON\.parse/i,
  /Maximum call stack size exceeded/i,
  /Invalid regular expression/i,
  /Assignment to constant variable/i,

  // React / Next.js / Bundler internals
  /Minified React error/i,
  /Hydration failed/i,
  /Text content does not match/i,
  /There was an error while hydrating/i,
  /NEXT_REDIRECT/i,
  /NEXT_NOT_FOUND/i,
  /Invariant:/i,

  // Raw HTTP / Fetch / Media Blob technical strings
  /^HTTP(?:\s+Error)?\s+\d{3}\b/i,
  /^Blob\s+HTTP\s+\d{3}\b/i,
  /\bstatus\s+code\s+\d{3}\b/i,
  /Invalid PDF blob/i,
  /Unable to fetch valid PDF bytes/i,
  /The operation was aborted/i,
  /signal is aborted without reason/i,

  // Bare generic developer/framework placeholders
  /^(?:Error|Unknown error|Unexpected error|Request failed|Server Error|Internal Server Error|Bad Gateway|Service Unavailable|Gateway Timeout|Bad Request|Validation failed|The given data was invalid\.?)$/i,
  /^(?:Unauthenticated\.?|Unauthorized\.?|Unauthorized action\.?|This action is unauthorized\.?|Forbidden\.?|Not Found\.?|Conflict\.?|Too Many Requests\.?)$/i,
  /^ERR_[A-Z0-9_]+$/,

  // Backend / Database / File path / Stack trace / Internal capability slugs (CWE-209)
  /SQLSTATE\[/i,
  /\b(?:PDOException|QueryException|ErrorException|RuntimeException|LogicException|BadMethodCallException)\b/,
  /Syntax error or access violation/i,
  /Integrity constraint violation/i,
  /App\\(?:Models|Http|Services|Exceptions|Actions)\\/i,
  /(?:Illuminate|Symfony|Laravel|Carbon|Ramsey)\\/i,
  /No query results for model/i,
  /Call to (?:a member function|undefined method|undefined function)/i,
  /Undefined (?:array key|property|variable|index)/i,
  /Stack trace:/i,
  /\bat (?:Object|Function|Module|async)\b/,
  /\/var\/www\//i,
  /[A-Z]:\\[^\s]+\.(?:php|ts|tsx|js|jsx)\b/i,
  /\b(?:Missing|Required) capability:/i,
  /\b(?:manage|view|approve|settle|publish|revoke|audit)_[a-z0-9_]+\b/i,
];

/**
 * Normalizes any locale hint into 'ar' or 'en', inspecting window/document when omitted.
 */
export function normalizeErrorLocale(locale?: string | null): UserErrorLocale {
  if (typeof locale === 'string') {
    const clean = locale.trim().toLowerCase();
    if (clean.startsWith('en')) return 'en';
    if (clean.startsWith('ar')) return 'ar';
  }

  if (typeof window !== 'undefined') {
    const pathname = window.location?.pathname || '';
    if (pathname === '/en' || pathname.startsWith('/en/')) return 'en';
    if (pathname === '/ar' || pathname.startsWith('/ar/')) return 'ar';
  }

  if (typeof document !== 'undefined') {
    const lang = (document.documentElement?.lang || '').toLowerCase();
    if (lang.startsWith('en')) return 'en';
    if (lang.startsWith('ar')) return 'ar';
  }

  return 'ar';
}

/**
 * Detects stale deployment chunk / dynamic module load failures so Retry can perform a full reload.
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const name = typeof error === 'object' && error !== null && 'name' in error ? String((error as any).name || '') : '';
  const msg =
    typeof error === 'string'
      ? error
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as any).message || '')
        : '';

  const combined = `${name} ${msg}`;
  return CHUNK_ERROR_PATTERNS.some((re) => re.test(combined));
}

/**
 * Returns true if a message is empty, contains technical/code/SQL/HTTP jargon,
 * or does not match the active user locale ('ar' vs 'en').
 */
export function isTechnicalOrUnsafeMessage(
  message: string | null | undefined,
  locale?: UserErrorLocale
): boolean {
  if (!message || typeof message !== 'string') return true;
  const trimmed = message.trim();
  if (!trimmed) return true;

  if (CHUNK_ERROR_PATTERNS.some((re) => re.test(trimmed))) return true;
  if (NETWORK_ERROR_PATTERNS.some((re) => re.test(trimmed))) {
    // Allow our own friendly localized network sentences while blocking raw browser 'Failed to fetch'
    if (/^(?:Failed to fetch|NetworkError|Network request failed|Load failed|ERR_)/i.test(trimmed)) {
      return true;
    }
  }
  if (TIMEOUT_ERROR_PATTERNS.some((re) => re.test(trimmed))) return true;
  if (TECHNICAL_OR_GENERIC_PATTERNS.some((re) => re.test(trimmed))) return true;

  if (locale === 'ar') {
    // An Arabic UI message must contain Arabic script (mixed brand names like Google/PDF/USD are fine)
    if (!ARABIC_CHAR_RE.test(trimmed) && LATIN_WORD_RE.test(trimmed)) {
      return true;
    }
  } else if (locale === 'en') {
    // An English UI message must not contain Arabic script
    if (ARABIC_CHAR_RE.test(trimmed)) {
      return true;
    }
  }

  return false;
}

interface ExtractedErrorShape {
  rawMessage: string;
  code: string;
  httpStatus?: number;
  firstFieldError: string;
  errorName: string;
}

function extractErrorShape(error: unknown): ExtractedErrorShape {
  if (!error) {
    return { rawMessage: '', code: '', httpStatus: undefined, firstFieldError: '', errorName: '' };
  }

  if (typeof error === 'string') {
    return { rawMessage: error.trim(), code: '', httpStatus: undefined, firstFieldError: '', errorName: '' };
  }

  if (typeof error === 'object') {
    const obj = error as Record<string, any>;
    const rawMessage = typeof obj.message === 'string' ? obj.message.trim() : '';
    const code = typeof obj.code === 'string' ? obj.code.trim().toUpperCase() : '';
    const httpStatus =
      typeof obj.httpStatus === 'number'
        ? obj.httpStatus
        : typeof obj.status === 'number'
          ? obj.status
          : undefined;
    const errorName = typeof obj.name === 'string' ? obj.name : '';

    let firstFieldError = '';
    if (obj.errors && typeof obj.errors === 'object') {
      for (const val of Object.values(obj.errors)) {
        if (Array.isArray(val) && typeof val[0] === 'string' && val[0].trim()) {
          firstFieldError = val[0].trim();
          break;
        }
        if (typeof val === 'string' && val.trim()) {
          firstFieldError = val.trim();
          break;
        }
      }
    }

    return { rawMessage, code, httpStatus, firstFieldError, errorName };
  }

  return { rawMessage: '', code: '', httpStatus: undefined, firstFieldError: '', errorName: '' };
}

const KNOWN_CODE_COPY: Record<string, { ar: string; en: string; category: UserErrorCategory; retryable: boolean }> = {
  ERR_ALREADY_ENTITLED: {
    category: 'conflict',
    retryable: false,
    ar: 'أنت مشترك بالفعل في هذه الدورة أو هذا الجزء ولا حاجة لإعادة الشراء.',
    en: 'You are already enrolled in this course or lesson part — no duplicate purchase is needed.',
  },
  ERR_PART_LOCKED: {
    category: 'permission',
    retryable: false,
    ar: 'يجب الاشتراك في هذا الجزء التدريبي أو باقة الدورة الكاملة للوصول إلى المحتوى.',
    en: 'Please enroll in this lesson part or the full course bundle to access this content.',
  },
  ERR_RESOURCE_LOCKED: {
    category: 'permission',
    retryable: false,
    ar: 'الملفات المرفقة متاحة حصرياً للمشتركين في هذا الجزء أو باقة الدورة.',
    en: 'Downloadable attachments are available exclusively to learners enrolled in this part or course bundle.',
  },
  ERR_RESOURCE_DISABLED: {
    category: 'not_found',
    retryable: false,
    ar: 'تم إيقاف إتاحة الملف المرفق لهذا الدرس حالياً.',
    en: 'The downloadable attachment is currently disabled for this lesson.',
  },
  ERR_COURSE_NOT_FOUND: {
    category: 'not_found',
    retryable: false,
    ar: 'المساق التدريبي المطلوب غير موجود أو لم يعد متاحاً.',
    en: 'The requested course could not be found or is no longer available.',
  },
  ERR_PART_NOT_FOUND: {
    category: 'not_found',
    retryable: false,
    ar: 'الدرس المطلوب غير موجود أو لم يعد متاحاً.',
    en: 'The requested lesson could not be found or is no longer available.',
  },
  ERR_RESOURCE_NOT_FOUND: {
    category: 'not_found',
    retryable: false,
    ar: 'الملف المطلوب غير موجود أو لم يعد متاحاً.',
    en: 'The requested file could not be found or is no longer available.',
  },
  ERR_PAYOUT_THRESHOLD_UNMET: {
    category: 'validation',
    retryable: false,
    ar: 'المبلغ المطلوب أقل من الحد الأدنى المسموح به للسحب.',
    en: 'The requested withdrawal amount is below the minimum payout threshold.',
  },
  ERR_INSUFFICIENT_AVAILABLE_BALANCE: {
    category: 'validation',
    retryable: false,
    ar: 'الرصيد المتاح للسحب غير كافٍ حالياً. قد تكون بعض الأرباح قيد فترة التثبيت (24 ساعة).',
    en: 'Your available withdrawal balance is currently insufficient. Some earnings may still be in the 24-hour maturation window.',
  },
  ERR_SELF_SETTLEMENT_FORBIDDEN: {
    category: 'permission',
    retryable: false,
    ar: 'لا يمكن للمشرف تسوية أو تعديل طلبات السحب الخاصة بحسابه الشخصي.',
    en: 'Administrators cannot settle or modify payout requests belonging to their own account.',
  },
  ERR_LAST_ADMIN_LOCKOUT: {
    category: 'conflict',
    retryable: false,
    ar: 'لا يمكن إزالة صلاحية إدارة المشرفين عن آخر مشرف نشط في المنصة.',
    en: 'Cannot remove administrator management permission from the last active administrator.',
  },
  ERR_COPRIZE_APPROVALS_INCOMPLETE: {
    category: 'conflict',
    retryable: false,
    ar: 'يلزم استكمال الموافقات الإدارية المزدوجة قبل اعتماد صرف الجائزة المشتركة.',
    en: 'Dual administrative approvals must be completed before releasing this co-prize.',
  },
  ERR_GOOGLE_AUTH_UNAVAILABLE: {
    category: 'system',
    retryable: false,
    ar: 'تسجيل الدخول عبر Google غير متاح حالياً. يرجى تسجيل الدخول عبر رمز التحقق بالبريد الإلكتروني.',
    en: 'Google sign-in is currently unavailable. Please sign in with your email verification code.',
  },
  ERR_PAYMENTS_PAUSED: {
    category: 'system',
    retryable: false,
    ar: 'بوابة الدفع متوقفة مؤقتاً للصيانة. يرجى المحاولة لاحقاً.',
    en: 'Payments are temporarily paused for maintenance. Please try again later.',
  },
  ERR_PAYLOAD_TOO_LARGE: {
    category: 'payload_too_large',
    retryable: false,
    ar: 'حجم الملف المختار كبير جداً. يرجى اختيار ملف بحجم أصغر والمحاولة مرة أخرى.',
    en: 'The selected file is too large. Please choose a smaller file and try again.',
  },
};

function defaultSystemMessage(action: UserErrorAction, isAr: boolean): string {
  switch (action) {
    case 'load':
      return isAr
        ? 'تعذّر تحميل المحتوى حالياً. يرجى المحاولة مرة أخرى بعد لحظات.'
        : 'We could not load this content right now. Please try again in a moment.';
    case 'save':
      return isAr
        ? 'تعذّر حفظ التغييرات حالياً. يرجى المحاولة مرة أخرى.'
        : 'We could not save your changes right now. Please try again.';
    case 'upload':
      return isAr
        ? 'تعذّر رفع الملف حالياً. يرجى التحقق من نوع وحجم الملف والمحاولة مرة أخرى.'
        : 'We could not upload the file right now. Please check the file type and size and try again.';
    case 'delete':
      return isAr
        ? 'تعذّر إتمام الحذف حالياً. يرجى المحاولة مرة أخرى.'
        : 'We could not delete this item right now. Please try again.';
    case 'auth':
      return isAr
        ? 'تعذّر إتمام تسجيل الدخول حالياً. يرجى التحقق من البيانات والمحاولة مرة أخرى.'
        : 'We could not complete sign-in right now. Please check your details and try again.';
    case 'checkout':
      return isAr
        ? 'تعذّر إتمام الطلب حالياً. يرجى التحقق من البيانات والمحاولة مرة أخرى.'
        : 'We could not complete your order right now. Please review your details and try again.';
    default:
      return isAr
        ? 'تعذّر إتمام العملية حالياً بسبب مشكلة مؤقتة. يرجى المحاولة مرة أخرى.'
        : 'We could not complete your request due to a temporary issue. Please try again.';
  }
}

/**
 * Classifies any error (ApiError, fetch/network failure, JS TypeError/ReferenceError, or HTTP status)
 * into a guaranteed non-technical, localized user-facing title and message.
 */
export function resolveUserFacingError(
  error: unknown,
  options: ResolveUserErrorOptions = {}
): ResolvedUserFacingError {
  const locale = normalizeErrorLocale(options.locale);
  const isAr = locale === 'ar';
  const action = options.action || 'action';

  if (isChunkLoadError(error)) {
    return {
      category: 'chunk_outdated',
      title: isAr ? 'يلزم تحديث الصفحة' : 'Page Refresh Needed',
      message: isAr
        ? 'تم تحديث المنصة مؤخراً أو تعثّر تحميل جزء من الصفحة. يرجى الضغط على إعادة المحاولة لتحديث الصفحة.'
        : 'The platform was recently updated or a page file failed to load. Please click Try Again to refresh.',
      isRetryable: true,
    };
  }

  const { rawMessage, code, httpStatus, firstFieldError, errorName } = extractErrorShape(error);
  const isOfflineNow = typeof navigator !== 'undefined' && navigator.onLine === false;

  // 1. Timeout
  if (
    httpStatus === 408 ||
    httpStatus === 504 ||
    code === 'ERR_TIMEOUT' ||
    errorName === 'TimeoutError' ||
    TIMEOUT_ERROR_PATTERNS.some((re) => re.test(rawMessage))
  ) {
    return {
      category: 'timeout',
      title: isAr ? 'استغرق الطلب وقتاً أطول من المعتاد' : 'Request Timed Out',
      message: isAr
        ? 'استغرق الاتصال وقتاً أطول من المعتاد. يرجى التحقق من سرعة الإنترنت والمحاولة مرة أخرى.'
        : 'The connection took longer than expected. Please check your internet connection and try again.',
      isRetryable: true,
    };
  }

  // 2. Network / Offline
  if (
    httpStatus === 0 ||
    code === 'ERR_NETWORK_OFFLINE' ||
    code === 'ERR_NETWORK' ||
    isOfflineNow ||
    NETWORK_ERROR_PATTERNS.some((re) => re.test(rawMessage))
  ) {
    return {
      category: 'network',
      title: isAr ? 'لا يوجد اتصال بالإنترنت' : 'Connection Unavailable',
      message:
        action === 'save'
          ? isAr
            ? 'تعذّر حفظ التغييرات بسبب انقطاع الاتصال بالإنترنت. يرجى التحقق من الشبكة والمحاولة مرة أخرى.'
            : 'Unable to save your changes because the internet connection was lost. Please check your network and try again.'
          : isAr
            ? 'تعذّر الاتصال بالمنصة حالياً. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.'
            : 'Unable to reach the platform right now. Please check your internet connection and try again.',
      isRetryable: true,
    };
  }

  // 3. Explicit domain code mapping (preserves safe localized server message when available)
  if (code && KNOWN_CODE_COPY[code]) {
    const known = KNOWN_CODE_COPY[code];
    const safeServerMsg = !isTechnicalOrUnsafeMessage(rawMessage, locale) ? rawMessage : '';
    return {
      category: known.category,
      title: isAr ? 'تنبيه' : 'Notice',
      message: safeServerMsg || (isAr ? known.ar : known.en),
      isRetryable: known.retryable,
    };
  }

  // 4. Session / Authentication (401)
  if (
    httpStatus === 401 ||
    code === 'ERR_UNAUTHORIZED' ||
    code === 'ERR_ADMIN_SESSION_EXPIRED' ||
    code === 'UNAUTHENTICATED'
  ) {
    const safeServerMsg = !isTechnicalOrUnsafeMessage(rawMessage, locale) ? rawMessage : '';
    return {
      category: 'session',
      title: isAr ? 'يلزم تسجيل الدخول' : 'Sign-In Required',
      message:
        safeServerMsg ||
        (action === 'auth'
          ? isAr
            ? 'بيانات تسجيل الدخول غير صحيحة أو انتهت صلاحية الرمز. يرجى التحقق والمحاولة مرة أخرى.'
            : 'Your sign-in details are incorrect or the verification code has expired. Please try again.'
          : isAr
            ? 'انتهت جلسة تسجيل الدخول الخاصة بك. يرجى تسجيل الدخول مرة أخرى للمتابعة.'
            : 'Your sign-in session has expired. Please sign in again to continue.'),
      isRetryable: false,
    };
  }

  // 5. Permission / Forbidden (403)
  if (httpStatus === 403 || code === 'ERR_FORBIDDEN' || code === 'FORBIDDEN' || code === 'INSUFFICIENT_CAPABILITY') {
    const safeServerMsg = !isTechnicalOrUnsafeMessage(rawMessage, locale) ? rawMessage : '';
    return {
      category: 'permission',
      title: isAr ? 'غير مصرح بهذا الإجراء' : 'Access Restricted',
      message:
        safeServerMsg ||
        (isAr
          ? 'ليس لديك الصلاحية اللازمة لتنفيذ هذا الإجراء.'
          : 'You do not have permission to perform this action.'),
      isRetryable: false,
    };
  }

  // 6. Not Found (404)
  if (httpStatus === 404 || code === 'ERR_NOT_FOUND') {
    const safeServerMsg = !isTechnicalOrUnsafeMessage(rawMessage, locale) ? rawMessage : '';
    return {
      category: 'not_found',
      title: isAr ? 'المحتوى غير متاح' : 'Not Found',
      message:
        safeServerMsg ||
        (isAr
          ? 'المحتوى المطلوب غير موجود أو لم يعد متاحاً.'
          : 'The requested item could not be found or is no longer available.'),
      isRetryable: false,
    };
  }

  // 7. Payload Too Large (413)
  if (httpStatus === 413) {
    return {
      category: 'payload_too_large',
      title: isAr ? 'حجم الملف كبير جداً' : 'File Too Large',
      message: isAr
        ? 'حجم الملف المختار يتجاوز الحد المسموح به. يرجى اختيار ملف أصغر والمحاولة مرة أخرى.'
        : 'The selected file exceeds the maximum allowed size. Please choose a smaller file and try again.',
      isRetryable: false,
    };
  }

  // 8. Validation (422)
  if (
    httpStatus === 422 ||
    code === 'ERR_VALIDATION' ||
    code === 'VALIDATION_ERROR' ||
    code === 'ERR_PROTECTED_FIELD' ||
    Boolean(firstFieldError)
  ) {
    const safeFieldMsg = !isTechnicalOrUnsafeMessage(firstFieldError, locale) ? firstFieldError : '';
    const safeTopMsg = !isTechnicalOrUnsafeMessage(rawMessage, locale) ? rawMessage : '';
    return {
      category: 'validation',
      title: isAr ? 'يرجى مراجعة البيانات' : 'Check Your Input',
      message:
        safeFieldMsg ||
        safeTopMsg ||
        (isAr
          ? 'يرجى مراجعة الحقول المدخلة والتأكد من صحتها قبل المتابعة.'
          : 'Please check the entered fields and make sure all details are valid.'),
      isRetryable: false,
    };
  }

  // 9. Conflict / Duplicate / State mismatch (409)
  if (
    httpStatus === 409 ||
    code === 'ERR_CONFLICT' ||
    code === 'ERR_STATE_CONFLICT' ||
    code === 'ERR_IDEMPOTENCY_KEY_CONFLICT'
  ) {
    const safeServerMsg = !isTechnicalOrUnsafeMessage(rawMessage, locale) ? rawMessage : '';
    return {
      category: 'conflict',
      title: isAr ? 'تعارض في حالة الطلب' : 'Action Conflict',
      message:
        safeServerMsg ||
        (isAr
          ? 'تعذّر إتمام هذا الإجراء بسبب تحديث حديث على البيانات. يرجى تحديث الصفحة والمحاولة مرة أخرى.'
          : 'This action could not be completed because the data was recently updated. Please refresh and try again.'),
      isRetryable: true,
    };
  }

  // 10. Rate limit (429)
  if (httpStatus === 429 || code === 'ERR_TOO_MANY_REQUESTS') {
    const safeServerMsg = !isTechnicalOrUnsafeMessage(rawMessage, locale) ? rawMessage : '';
    return {
      category: 'rate_limit',
      title: isAr ? 'محاولات متكررة' : 'Please Wait a Moment',
      message:
        safeServerMsg ||
        (isAr
          ? 'تم إرسال عدد كبير من المحاولات خلال وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.'
          : 'Too many attempts in a short period. Please wait a moment and try again.'),
      isRetryable: true,
    };
  }

  // 11. Any remaining error (500+, 400 domain message, or unexpected JS exception)
  // Only allow rawMessage through if it is NOT a 5xx server error AND passes the technical/locale firewall
  const isServer5xx = typeof httpStatus === 'number' && httpStatus >= 500;
  if (!isServer5xx && !isTechnicalOrUnsafeMessage(rawMessage, locale)) {
    return {
      category: 'system',
      title: isAr ? 'تعذّر إتمام الإجراء' : 'Unable to Complete Action',
      message: rawMessage,
      isRetryable: true,
    };
  }

  const callerFallback = isAr ? options.fallbackAr : options.fallbackEn;
  const safeCallerFallback =
    callerFallback && !isTechnicalOrUnsafeMessage(callerFallback, locale)
      ? callerFallback.trim()
      : '';

  return {
    category: 'system',
    title: isAr ? 'حدث خلل مؤقت' : 'Temporary Issue',
    message: safeCallerFallback || defaultSystemMessage(action, isAr),
    isRetryable: true,
  };
}

/**
 * Convenience helper returning the localized, guaranteed non-technical user-facing message string.
 */
export function getUserErrorMessage(
  error: unknown,
  locale?: string | null,
  fallbackAr?: string,
  fallbackEn?: string,
  action: UserErrorAction = 'action'
): string {
  return resolveUserFacingError(error, {
    locale,
    fallbackAr,
    fallbackEn,
    action,
  }).message;
}
