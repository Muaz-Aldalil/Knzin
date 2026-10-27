import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

import { REFERRAL_COOKIE_MAX_AGE_SECONDS } from "./lib/referral-cookie";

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

  const ref =
    request.nextUrl.searchParams.get("ref") ||
    request.nextUrl.searchParams.get("referral") ||
    request.nextUrl.searchParams.get("referral_code");
  if (ref && ref.trim()) {
    response.cookies.set("knzin_ref", ref.trim(), {
      maxAge: REFERRAL_COOKIE_MAX_AGE_SECONDS,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }

  const campaign =
    request.nextUrl.searchParams.get("campaign") ||
    request.nextUrl.searchParams.get("utm_campaign");
  if (campaign && campaign.trim()) {
    response.cookies.set("knzin_campaign", campaign.trim(), {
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
