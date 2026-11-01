import { apiClient } from '@/lib/api-client';
import { normalizeErrorLocale } from '@/lib/user-error';

export interface UploadImageResponse {
  url: string;
  relative_url: string;
  filename: string;
}

const ALLOWED_IMAGE_EXTENSIONS = new Set([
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

const FORBIDDEN_FILE_EXTENSIONS = new Set([
  'svg',
  'exe',
  'dll',
  'bat',
  'cmd',
  'sh',
  'php',
  'phtml',
  'js',
  'mjs',
  'ts',
  'html',
  'htm',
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

/**
 * Validates that a local file selected by the admin is a genuine image file
 * (any valid image extension/MIME, up to 10MB) and not a document/script/executable.
 */
export function validateLocalImageFile(
  file: File,
  isAr: boolean = true
): { valid: boolean; error?: string } {
  const name = (file.name || '').toLowerCase();
  const ext = name.includes('.') ? name.split('.').pop() || '' : '';
  const mime = (file.type || '').toLowerCase();

  if (FORBIDDEN_FILE_EXTENSIONS.has(ext) || mime === 'image/svg+xml' || (mime && !mime.startsWith('image/'))) {
    return {
      valid: false,
      error: isAr
        ? 'تم رفض الملف: يرجى اختيار ملف صورة حقيقي فقط (لا يُسمح برفع المستندات أو الملفات غير الصور).'
        : 'File rejected: Please select a valid image file only (non-image files are blocked).',
    };
  }

  if (!mime.startsWith('image/') && !ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: isAr
        ? 'صيغة الملف غير مدعومة كصورة. يرجى رفع صورة من جهازك.'
        : 'Unsupported file format. Please upload a valid image file from your device.',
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
 * Uploads an image file from the admin device to the backend storage.
 */
export async function uploadAdminImage(
  file: File,
  folder: 'courses' | 'draws' | 'prizes' | 'general' = 'courses'
): Promise<UploadImageResponse> {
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
