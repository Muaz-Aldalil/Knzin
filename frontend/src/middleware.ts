import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

import {
  CAMPAIGN_COOKIE_NAME,
  REFERRAL_COOKIE_MAX_AGE_SECONDS,
  REFERRAL_COOKIE_NAME,
} from "./lib/referral-cookie";

const handleI18nRouting = createMiddleware(routing);

const PRIVATE_NOINDEX_PATH_REGEX =
  /^\/(ar|en)\/(admin|account|dashboard|orders|order-summary|payments|tickets|profile|notifications|course-player|auth|lessons)(\/|$)|^\/(ar|en)\/courses\/[^/]+\/learn(\/|$)/i;

export function isPrivateNoIndexPathname(pathname: string): boolean {
  return PRIVATE_NOINDEX_PATH_REGEX.test(pathname);
}

export default function middleware(request: NextRequest) {
  const response = handleI18nRouting(request);

  if (isPrivateNoIndexPathname(request.nextUrl.pathname)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  // First-Click Permanent Lock + Rolling Server-Side HTTP Cookie Renewal (DEC-030):
  // Once knzin_ref is locked in the visitor's browser, never overwrite it with a later
  // partner's ?ref= link; instead re-stamp the original first-click cookie on every visit.
  const existingRef = request.cookies.get(REFERRAL_COOKIE_NAME)?.value?.trim() || "";
  const incomingRef = (
    request.nextUrl.searchParams.get("ref") ||
    request.nextUrl.searchParams.get("referral") ||
    request.nextUrl.searchParams.get("referral_code") ||
    ""
  ).trim();
  const effectiveRef = existingRef || incomingRef;

  if (effectiveRef) {
    response.cookies.set(REFERRAL_COOKIE_NAME, effectiveRef, {
      maxAge: REFERRAL_COOKIE_MAX_AGE_SECONDS,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }

  const existingCampaign = request.cookies.get(CAMPAIGN_COOKIE_NAME)?.value?.trim() || "";
  const incomingCampaign = (
    request.nextUrl.searchParams.get("campaign") ||
    request.nextUrl.searchParams.get("utm_campaign") ||
    ""
  ).trim();
  const effectiveCampaign =
    existingCampaign || (!existingRef ? incomingCampaign : "");

  if (effectiveCampaign) {
    response.cookies.set(CAMPAIGN_COOKIE_NAME, effectiveCampaign, {
      maxAge: REFERRAL_COOKIE_MAX_AGE_SECONDS,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }

  return response;
}

export const config = {
  // Match all pathnames except for
  // - … if they start with `/api`, `/_next` or `/_vercel`
  // - … the ones containing a dot (e.g. `favicon.ico`, `robots.txt`, `sitemap.xml`, `llms.txt`)
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
