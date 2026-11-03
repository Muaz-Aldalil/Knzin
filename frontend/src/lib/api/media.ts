import { apiClient } from '@/lib/api-client';
import { normalizeErrorLocale } from '@/lib/user-error';

export interface UploadImageResponse {
  url: string;
  relative_url: string;
  filename: string;
}

export const ALLOWED_IMAGE_EXTENSIONS = new Set([
  'svg',
  'jpg',
  'jpeg',
  'jfif',
  'png',
  'webp',
  'gif',
  'avif',
  'bmp',
  'ico',
  'tif',
  'tiff',
  'heic',
  'heif',
]);

export const FORBIDDEN_FILE_EXTENSIONS = new Set([
  'md',
  'markdown',
  'txt',
  'csv',
  'json',
  'xml',
  'yml',
  'yaml',
  'exe',
  'dll',
  'bat',
  'cmd',
  'ps1',
  'sh',
  'php',
  'phtml',
  'phar',
  'js',
  'mjs',
  'cjs',
  'ts',
  'tsx',
  'jsx',
  'html',
  'htm',
  'hta',
  'py',
  'rb',
  'pl',
  'cgi',
  'vbs',
  'scr',
  'com',
  'msi',
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'zip',
  'rar',
  '7z',
  'tar',
  'gz',
  'apk',
  'jar',
]);

const UNSAFE_SCRIPT_OR_SVG_PATTERN =
  /<\?php|<\?=|<script\b|<!entity\b|javascript:|vbscript:|data:text\/html|<iframe\b|<object\b|<embed\b|<foreignObject\b|\bon[a-z]+\s*=/i;

/**
 * Validates that a local file selected by the admin is a genuine image file
 * (any valid image extension/MIME including SVG, up to 10MB) and not a document/script/executable.
 */
export function validateLocalImageFile(
  file: File,
  isAr: boolean = true
): { valid: boolean; error?: string } {
  const name = (file.name || '').toLowerCase().trim();
  const parts = name.split('.').filter(Boolean);
  const ext = parts.length > 1 ? parts[parts.length - 1] : '';
  const hasForbiddenPart = parts.slice(1).some((part) => FORBIDDEN_FILE_EXTENSIONS.has(part));
  const mime = (file.type || '').toLowerCase();

  if (
    FORBIDDEN_FILE_EXTENSIONS.has(ext) ||
    hasForbiddenPart ||
    (mime && !mime.startsWith('image/'))
  ) {
    return {
      valid: false,
      error: isAr
        ? 'تم رفض الملف: يرجى اختيار ملف صورة حقيقي فقط (لا يُسمح برفع المستندات مثل .md أو الملفات البرمجية/التنفيذية).'
        : 'File rejected: Please select a valid image file only (documents such as .md and executable/script files are blocked).',
    };
  }

  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext) && !mime.startsWith('image/')) {
    return {
      valid: false,
      error: isAr
        ? 'صيغة الملف غير مدعومة كصورة. يرجى رفع صورة من جهازك (SVG, PNG, JPG, WEBP, GIF, AVIF, BMP, ICO, TIFF, HEIC).'
        : 'Unsupported file format. Please upload a valid image file from your device (SVG, PNG, JPG, WEBP, GIF, AVIF, BMP, ICO, TIFF, HEIC).',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: isAr ? 'الملف المرفوع فارغ.' : 'The selected file is empty.',
    };
  }

  if (file.size > 10 * 1024 * 1024) {
    return {
      valid: false,
      error: isAr
        ? 'حجم الصورة كبير جداً. الحد الأقصى المسموح به هو 10 ميغابايت.'
        : 'Image file is too large. Maximum allowed size is 10MB.',
    };
  }

  return { valid: true };
}

/**
 * Inspects file header/text content (especially SVG and disguised scripts) for malware/XSS before upload.
 */
export async function validateLocalImageContentAsync(
  file: File,
  isAr: boolean = true
): Promise<{ valid: boolean; error?: string }> {
  const syncResult = validateLocalImageFile(file, isAr);
  if (!syncResult.valid) {
    return syncResult;
  }

  try {
    const ext = (file.name || '').toLowerCase().split('.').pop() || '';
    const isSvg = ext === 'svg' || (file.type || '').toLowerCase().includes('svg');
    const sampleBlob = isSvg ? file : file.slice(0, 4096);
    if (typeof sampleBlob.text === 'function') {
      const sampleText = await sampleBlob.text();
      if (UNSAFE_SCRIPT_OR_SVG_PATTERN.test(sampleText)) {
        return {
          valid: false,
          error: isAr
            ? 'تم حظر الملف لأسباب أمنية: يحتوي الملف على شيفرة برمجية أو عناصر نشطة غير آمنة.'
            : 'File blocked for security reasons: Executable script or unsafe active content detected.',
        };
      }
      if (isSvg && !sampleText.toLowerCase().includes('<svg')) {
        return {
          valid: false,
          error: isAr
            ? 'ملف SVG المرفوع غير صالح ولا يحتوي على بنية رسومية صحيحة.'
            : 'The selected SVG file is invalid and does not contain valid vector markup.',
        };
      }
    }
  } catch {
    // Allow server-side binary inspection to perform authoritative verification
  }

  return { valid: true };
}

/**
 * Uploads an image file from the admin device to the backend storage.
 */
export async function uploadAdminImage(
  file: File,
  folder: 'courses' | 'draws' | 'prizes' | 'general' | 'avatars' = 'courses'
): Promise<UploadImageResponse> {
  const securityCheck = await validateLocalImageContentAsync(file);
  if (!securityCheck.valid) {
    throw new Error(securityCheck.error || 'Invalid image file.');
  }

  const formData = new FormData();
  formData.append('image', file);
  formData.append('folder', folder);

  const res = await apiClient<any>('/admin/media/upload-image', {
    method: 'POST',
    body: formData,
  });

  // Defensively handle unwrapped, nested, or wrapped payloads
  const resolved = res?.data?.url ? res.data : (res?.url ? res : res?.data);

  if (!resolved || !resolved.url) {
    throw new Error(
      normalizeErrorLocale() === 'ar'
        ? 'تعذّر تثبيت رابط الصورة المرفوعة. يرجى المحاولة مرة أخرى.'
        : 'We could not finalize the uploaded image link. Please try again.'
    );
  }

  return {
    url: resolved.url,
    relative_url: resolved.relative_url || resolved.url,
    filename: resolved.filename || '',
  };
}

export interface UploadPdfResponse {
  url: string;
  relative_url: string;
  filename: string;
  original_name: string;
  size_bytes: number;
}

/**
 * Uploads a PDF course document from the admin device to backend storage.
 */
export async function uploadAdminPdf(file: File): Promise<UploadPdfResponse> {
  const formData = new FormData();
  formData.append('pdf', file);

  const res = await apiClient<any>('/admin/media/upload-pdf', {
    method: 'POST',
    body: formData,
  });

  const resolved = res?.data?.url ? res.data : (res?.url ? res : res?.data);

  if (!resolved || !resolved.url) {
    throw new Error(
      normalizeErrorLocale() === 'ar'
        ? 'تعذّر تثبيت رابط ملف PDF المرفوع. يرجى المحاولة مرة أخرى.'
        : 'We could not finalize the uploaded PDF link. Please try again.'
    );
  }

  return {
    url: resolved.url,
    relative_url: resolved.relative_url || resolved.url,
    filename: resolved.filename || '',
    original_name: resolved.original_name || file.name,
    size_bytes: resolved.size_bytes || file.size,
  };
}

export interface UploadAudioResponse {
  url: string;
  relative_url: string;
  filename: string;
  original_name: string;
  size_bytes: number;
}

/**
 * Uploads an Audio lesson file from the admin device to backend storage.
 */
export async function uploadAdminAudio(file: File): Promise<UploadAudioResponse> {
  const formData = new FormData();
  formData.append('audio', file);

  const res = await apiClient<any>('/admin/media/upload-audio', {
    method: 'POST',
    body: formData,
  });

  const resolved = res?.data?.url ? res.data : (res?.url ? res : res?.data);

  if (!resolved || !resolved.url) {
    throw new Error(
      normalizeErrorLocale() === 'ar'
        ? 'تعذّر تثبيت رابط الملف الصوتي المرفوع. يرجى المحاولة مرة أخرى.'
        : 'We could not finalize the uploaded audio link. Please try again.'
    );
  }

  return {
    url: resolved.url,
    relative_url: resolved.relative_url || resolved.url,
    filename: resolved.filename || '',
    original_name: resolved.original_name || file.name,
    size_bytes: resolved.size_bytes || file.size,
  };
}

export interface UploadVideoResponse {
  url: string;
  relative_url: string;
  filename: string;
  original_name: string;
  size_bytes: number;
}

const ALLOWED_VIDEO_EXTENSIONS = new Set([
  'mp4',
  'm4v',
  'webm',
  'mov',
  'mkv',
  'avi',
  'wmv',
  'flv',
  'ogv',
  'ogg',
  '3gp',
  '3g2',
  'mpeg',
  'mpg',
  'ts',
]);

/**
 * Validates that a local file selected by the admin is a genuine video file
 * (any valid video extension/MIME, up to 64MB) and not an image, document, audio, or script.
 */
export function validateLocalVideoFile(
  file: File,
  isAr: boolean = true
): { valid: boolean; error?: string } {
  const name = (file.name || '').toLowerCase();
  const ext = name.includes('.') ? name.split('.').pop() || '' : '';
  const mime = (file.type || '').toLowerCase();

  if (
    FORBIDDEN_FILE_EXTENSIONS.has(ext) ||
    ALLOWED_IMAGE_EXTENSIONS.has(ext) ||
    (mime && !mime.startsWith('video/') && mime !== 'application/octet-stream')
  ) {
    return {
      valid: false,
      error: isAr
        ? 'تم رفض الملف: يرجى اختيار ملف فيديو حقيقي فقط (لا يُسمح برفع الصور أو المستندات أو الملفات الصوتية).'
        : 'File rejected: Please select a valid video file only (non-video files are blocked).',
    };
  }

  if (!mime.startsWith('video/') && !ALLOWED_VIDEO_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: isAr
        ? 'صيغة الملف غير مدعومة كفيديو. يرجى اختيار ملف فيديو صالح.'
        : 'Unsupported file format. Please select a valid video file.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: isAr ? 'الملف المرفوع فارغ.' : 'The selected file is empty.',
    };
  }

  if (file.size > 64 * 1024 * 1024) {
    return {
      valid: false,
      error: isAr
        ? 'حجم الفيديو كبير جداً. الحد الأقصى المسموح به هو 64 ميغابايت.'
        : 'Video file is too large. Maximum allowed size is 64MB.',
    };
  }

  return { valid: true };
}

/**
 * Uploads a Video lesson file from the admin device to backend storage.
 */
export async function uploadAdminVideo(file: File): Promise<UploadVideoResponse> {
  const formData = new FormData();
  formData.append('video', file);

  const res = await apiClient<any>('/admin/media/upload-video', {
    method: 'POST',
    body: formData,
  });

  const resolved = res?.data?.url ? res.data : (res?.url ? res : res?.data);

  if (!resolved || !resolved.url) {
    throw new Error(
      normalizeErrorLocale() === 'ar'
        ? 'تعذّر تثبيت رابط الفيديو المرفوع. يرجى المحاولة مرة أخرى.'
        : 'We could not finalize the uploaded video link. Please try again.'
    );
  }

  return {
    url: resolved.url,
    relative_url: resolved.relative_url || resolved.url,
    filename: resolved.filename || '',
    original_name: resolved.original_name || file.name,
    size_bytes: resolved.size_bytes || file.size,
  };
}
