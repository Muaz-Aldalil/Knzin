import { apiClient, getApiBaseUrl } from '@/lib/api-client';
import { sanitizeMediaUrl } from '@/lib/safe-url';
import type { AuthUser } from '@/hooks/useAuth';

export const ALLOWED_AVATAR_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const MAX_AVATAR_SIZE_BYTES = 10 * 1024 * 1024; // 10MB matching backend UploadProfileAvatarRequest

export interface UpdateProfileResponse {
  user: AuthUser;
}

export interface UploadAvatarResponse {
  url: string;
  relative_url: string;
  filename: string;
  user: AuthUser;
}

/**
 * Validates a selected image file against backend MIME and size constraints before uploading.
 */
export function validateAvatarFile(
  file: File,
  isAr = false
): { valid: boolean; error: string | null } {
  const mime = (file.type || '').toLowerCase();
  const isAllowedType = ALLOWED_AVATAR_MIME_TYPES.includes(
    mime as (typeof ALLOWED_AVATAR_MIME_TYPES)[number]
  );

  if (!isAllowedType) {
    return {
      valid: false,
      error: isAr
        ? 'صيغة الملف غير مدعومة. يرجى اختيار صورة بصيغة JPG أو PNG أو WebP أو GIF.'
        : 'Unsupported file format. Please choose a JPG, PNG, WebP, or GIF image.',
    };
  }

  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    return {
      valid: false,
      error: isAr
        ? 'حجم الصورة يتجاوز الحد الأقصى المسموح به (10 ميجابايت).'
        : 'Image file size exceeds the 10 MB maximum limit.',
    };
  }

  return { valid: true, error: null };
}

/**
 * Sanitizes and resolves a user's avatar URL against the backend storage origin when relative.
 */
export function resolveAvatarUrl(rawUrl?: string | null): string | null {
  const clean = sanitizeMediaUrl(rawUrl, '');
  if (!clean) {
    return null;
  }

  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean;
  }

  if (clean.startsWith('/storage/')) {
    const apiBase = getApiBaseUrl();
    if (apiBase.startsWith('http://') || apiBase.startsWith('https://')) {
      const origin = apiBase.replace(/\/api\/v1\/?$/, '');
      return `${origin}${clean}`;
    }
  }

  return clean;
}

/**
 * Persists a new displayed name for the authenticated user.
 */
export async function updateProfileName(displayName: string): Promise<UpdateProfileResponse> {
  return await apiClient<UpdateProfileResponse>('/user/profile', {
    method: 'PATCH',
    body: JSON.stringify({
      display_name: displayName.trim(),
    }),
  });
}

/**
 * Persists preferred locale ('ar' | 'en') and/or preferred theme ('light' | 'dark' | 'system')
 * for the authenticated user in the backend database.
 */
export async function updateUserSettings(payload: {
  preferred_locale?: 'ar' | 'en';
  preferred_theme?: 'light' | 'dark' | 'system';
}): Promise<UpdateProfileResponse> {
  return await apiClient<UpdateProfileResponse>('/user/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

/**
 * Uploads and persists a new profile avatar image for the authenticated user.
 */
export async function uploadProfileAvatar(file: File): Promise<UploadAvatarResponse> {
  const formData = new FormData();
  formData.append('avatar', file);

  return await apiClient<UploadAvatarResponse>('/user/profile/avatar', {
    method: 'POST',
    body: formData,
  });
}

export interface AdminSecurityQuestionItem {
  index: number;
  question_order?: number;
  question_text: string;
  updated_at?: string | null;
}

export interface AdminSecurityQuestionsStatusResponse {
  is_admin?: boolean;
  email?: string;
  auth_provider: string;
  google_auth_enabled: boolean;
  has_password: boolean;
  is_protected_owner?: boolean;
  can_remake_questions: boolean;
  configured_count: number;
  is_configured: boolean;
  questions: AdminSecurityQuestionItem[];
  default_questions: AdminSecurityQuestionItem[];
}

export type AdminSecurityQuestionsStatus = AdminSecurityQuestionsStatusResponse;

export interface SendAdminSecurityQuestionsOtpResponse {
  message: string;
  email: string;
  expires_in_seconds: number;
}

export interface SendAdminSecurityQuestionsOtpPayload {
  questions: { index: number; question_order?: number; question_text: string; answer: string }[];
  answers?: { index?: number; question_order?: number; answer: string }[];
  password?: string;
  password_confirmation?: string;
}

export interface UpdateAdminSecurityQuestionsResponse {
  message: string;
  configured_count: number;
  is_configured: boolean;
  has_password?: boolean;
  questions: AdminSecurityQuestionItem[];
  default_questions: AdminSecurityQuestionItem[];
  user: AuthUser;
}

/**
 * Retrieves the authenticated Admin's current Security Questions status and pre-filled question texts.
 */
export async function fetchAdminSecurityQuestions(): Promise<AdminSecurityQuestionsStatusResponse> {
  return await apiClient<AdminSecurityQuestionsStatusResponse>('/user/security-questions');
}

/**
 * Dispatches a 6-digit email confirmation code to the authenticated Admin's inbox
 * after validating that all 3 Security Questions, secret answers, and optional password are complete.
 */
export async function sendAdminSecurityQuestionsOtp(
  payload: SendAdminSecurityQuestionsOtpPayload
): Promise<SendAdminSecurityQuestionsOtpResponse> {
  return await apiClient<SendAdminSecurityQuestionsOtpResponse>('/user/security-questions/send-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Verifies the 6-digit confirmation code and saves the Admin's 3 Security Questions
 * (custom or suggested question texts + secret answers) and optional Admin password.
 */
export async function updateAdminSecurityQuestions(payload: {
  otp_code: string;
  questions: { index: number; question_order?: number; question_text: string; answer?: string }[];
  answers?: { index?: number; question_order?: number; answer: string }[];
  password?: string;
  password_confirmation?: string;
}): Promise<UpdateAdminSecurityQuestionsResponse> {
  return await apiClient<UpdateAdminSecurityQuestionsResponse>('/user/security-questions', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

