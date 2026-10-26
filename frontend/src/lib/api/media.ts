import { apiClient } from '@/lib/api-client';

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
    throw new Error('Image uploaded successfully but server returned an invalid URL format.');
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
    throw new Error('PDF uploaded successfully but server returned an invalid URL format.');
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
    throw new Error('Audio uploaded successfully but server returned an invalid URL format.');
  }

  return {
    url: resolved.url,
    relative_url: resolved.relative_url || resolved.url,
    filename: resolved.filename || '',
    original_name: resolved.original_name || file.name,
    size_bytes: resolved.size_bytes || file.size,
  };
}
