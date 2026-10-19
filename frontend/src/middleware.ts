import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

import { REFERRAL_COOKIE_MAX_AGE_SECONDS } from "./lib/referral-cookie";

const handleI18nRouting = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const response = handleI18nRouting(request);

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
  // - … the ones containing a dot (e.g. `favicon.ico`)
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
