import { defineRouting } from "next-intl/routing";
import { createNavigation } from "next-intl/navigation";

export const routing = defineRouting({
  locales: ["ar", "en"],
  defaultLocale: "ar",
  localePrefix: "always",
  localeDetection: false,
});

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);

const LOCALE_SCROLL_STORAGE_KEY = "knzin_locale_switch_scroll_y";

/**
 * Captures the current vertical scroll position before a locale switch so the
 * user remains at the exact section they were viewing after the [locale] segment updates.
 */
export function saveScrollForLocaleSwitch(): void {
  if (typeof window === "undefined") return;
  try {
    const bodyTop =
      typeof document !== "undefined"
        ? parseInt(document.body.style.top || "0", 10)
        : 0;
    const currentY = window.scrollY || (bodyTop < 0 ? -bodyTop : 0);
    sessionStorage.setItem(LOCALE_SCROLL_STORAGE_KEY, String(currentY));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Restores the vertical scroll offset captured prior to a locale switch.
 */
export function restoreScrollAfterLocaleSwitch(): void {
  if (typeof window === "undefined") return;
  try {
    const raw = sessionStorage.getItem(LOCALE_SCROLL_STORAGE_KEY);
    if (raw === null) return;
    sessionStorage.removeItem(LOCALE_SCROLL_STORAGE_KEY);
    const targetY = Number(raw);
    if (!Number.isFinite(targetY) || targetY <= 0) return;

    const applyScroll = () => {
      window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior });
    };
    applyScroll();
    requestAnimationFrame(() => {
      applyScroll();
      setTimeout(applyScroll, 60);
    });
  } catch {
    // Ignore storage errors
  }
}
