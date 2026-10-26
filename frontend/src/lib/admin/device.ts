/**
 * Persistent Admin Device Marker (`knzin_admin_device` & `knzin_admin_device_fingerprint`).
 *
 * When an Admin logs in or operates on a browser/device, we persist a record in `localStorage`
 * containing the device fingerprint, the server-observed IP address, and `isAdminDevice: true`.
 *
 * When the Admin logs out and browses the Main Page (`/[locale]`), any Sign-In / Sign-Up action
 * (as well as logout itself) routes this device to `/[locale]/admin/login` instead of the
 * learner login page (`/[locale]/auth/login`).
 *
 * Security Note: This is strictly a client-side routing marker; all administrative endpoints
 * and pages continue to enforce server-side authentication and capability checks.
 */

export const ADMIN_DEVICE_FP_KEY = 'knzin_admin_device_fingerprint';
export const ADMIN_DEVICE_RECORD_KEY = 'knzin_admin_device';
export const ADMIN_DEVICE_EVENT = 'knzin:admin-device-updated';

export interface AdminDeviceRecord {
  isAdminDevice: true;
  deviceFingerprint: string;
  ipAddress: string | null;
  adminEmail: string | null;
  verifiedAt: string;
}

export function getOrCreateAdminDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'server-render';
  try {
    let fp = localStorage.getItem(ADMIN_DEVICE_FP_KEY);
    if (!fp) {
      fp =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `adm_dev_${crypto.randomUUID()}`
          : `adm_dev_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(ADMIN_DEVICE_FP_KEY, fp);
    }
    return fp;
  } catch {
    return 'browser-fallback-fp';
  }
}

export function getAdminDeviceRecord(): AdminDeviceRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ADMIN_DEVICE_RECORD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.isAdminDevice === true && typeof parsed.deviceFingerprint === 'string') {
      return {
        isAdminDevice: true,
        deviceFingerprint: parsed.deviceFingerprint,
        ipAddress: typeof parsed.ipAddress === 'string' ? parsed.ipAddress : null,
        adminEmail: typeof parsed.adminEmail === 'string' ? parsed.adminEmail : null,
        verifiedAt: typeof parsed.verifiedAt === 'string' ? parsed.verifiedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function isRegisteredAdminDevice(): boolean {
  return getAdminDeviceRecord() !== null;
}

export function markAsAdminDevice(meta?: {
  ipAddress?: string | null;
  adminEmail?: string | null;
  deviceFingerprint?: string | null;
}): AdminDeviceRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const existing = getAdminDeviceRecord();
    const fp = meta?.deviceFingerprint || existing?.deviceFingerprint || getOrCreateAdminDeviceFingerprint();
    if (fp && fp !== 'server-render') {
      localStorage.setItem(ADMIN_DEVICE_FP_KEY, fp);
    }

    const record: AdminDeviceRecord = {
      isAdminDevice: true,
      deviceFingerprint: fp,
      ipAddress: meta?.ipAddress ?? existing?.ipAddress ?? null,
      adminEmail: meta?.adminEmail ? meta.adminEmail.trim().toLowerCase() : existing?.adminEmail ?? null,
      verifiedAt: new Date().toISOString(),
    };

    localStorage.setItem(ADMIN_DEVICE_RECORD_KEY, JSON.stringify(record));
    window.dispatchEvent(new Event(ADMIN_DEVICE_EVENT));
    return record;
  } catch {
    return null;
  }
}

export function getPreferredLoginPath(options?: { forceLearner?: boolean }): '/admin/login' | '/auth/login' {
  if (options?.forceLearner) {
    return '/auth/login';
  }
  return isRegisteredAdminDevice() ? '/admin/login' : '/auth/login';
}
