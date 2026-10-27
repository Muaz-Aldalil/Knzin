# Quality Checklist: Main Page Reordering, Simplified Course & Part Player, Influencer Permissions, Permanent Affiliate Attribution & Live Draw Belt (`032-landing-course-influencer-affiliate-and-live-draw`)

**Feature ID**: `032-landing-course-influencer-affiliate-and-live-draw`  
**Checklist Version**: 1.0.0  
**Status**: Ready for Verification

---

## 1. Main Page, WhatsApp Removal, Course Sorting & 5-Course Pagination
- [x] Floating WhatsApp button (`FloatingWhatsAppButton.tsx`) is unmounted from `SiteFrame.tsx` and WhatsApp fields are removed from `/admin/landing/site-shell/page.tsx`.
- [x] `"Live"` (`مباشر`) badge text is removed from `ActivityTicker.tsx`, leaving the scrolling news belt intact.
- [x] Main page (`/[locale]`) renders in the exact requested order: **News Belt → Last 3 Winners (`LatestThreeWinnersRow`) → Stacked Active Draw Tiers (`Monthly`, `Weekly`, `Daily`, `Hourly`) → Courses (`#catalog`) → Duplicated Partner 40% Dark Card → FAQ (`FaqAccordion`)**.
- [x] Admin can sort courses (`Up`, `Down`, `Top`, `Bottom`) in `/[locale]/admin/courses`, and any free course (`bundle_price_cents === 0`) is automatically pinned at the very top.
- [x] Courses section renders `5` courses at a time (`INITIAL_VISIBLE_COURSES = 5`, `COURSES_MORE_STEP = 5`) with the dynamic remaining hidden courses count beside `More` (`عرض المزيد (N)` / `Show More (N)`).

## 2. Simplified Course & Inline Part Player, No-Download Media, No Part Timer & Saved Courses
- [x] `duration_minutes` (`45 دقيقة` timer) is completely removed from Database (`course_parts`), Backend (`CoursePart`, `CoursePartResource`, `AdminCourseService`), and Frontend (`CoursePartList`, `LessonHeader`, `LessonSidebar`, `LessonPlayerClientView`, `/admin/courses`), leaving only the Part number (`الجزء 1`) and Ticket badge (`1 تذكرة`).
- [x] Icons next to course learning outcomes in `LearningOutcomes.tsx` are removed, keeping the text as is.
- [x] `/[locale]/courses/[slug]` displays the Course Title, the Golden Full-Package Offer at the top, and clean stacked Part rows; clicking an accessible part expands the Admin's part description + inline non-downloadable PDF viewer + inline non-downloadable Audio/Video player.
- [x] Downloading PDFs, MP3 audio clips, or videos is strictly blocked (`Content-Disposition: inline`, `#toolbar=0&navpanes=0`, `controlsList="nodownload"`).
- [x] Saving a course or part persists to `localStorage` (`knzin_saved_courses_v1`) and renders in the dedicated **Saved Courses (`الدورات المحفوظة`)** section inside `/[locale]/dashboard` for any user, admin, or influencer.

## 3. Admin & Influencer Permissions, Permanent Cookies, Multi-Year Attribution & Dual Notifications
- [x] Admins (`role === 'admin'`) can explore and open any course and part without buying it.
- [x] In `/[locale]/admin/users`, Admins can search users by username (`display_name`), email, or ID (`id` / `learner_code`) and grant **Influencer Permission (`is_influencer`)** so influencers can explore any course and part for free (without minting raffle tickets).
- [x] Clicking Share / Copy Link on any course or part (`LessonHeader`, `CourseDetailClientView`, `CoursePartList`, `CourseCard`) generates an affiliate link (`?ref=${learner_code}`) that attributes any purchased part or course for the 40% commission.
- [x] Browser auth and referral cookies are permanent (`sanctum.php` `'expiration' => null`, 10-year cookie max-age + `localStorage` backup), and `referred_by_user_id` + `locked_commission_rate_bps` lock the promised commission rate across 1, 2, or 3+ years even if the global commission rate is later changed.
- [x] When a friend or follower purchases 1 or 2 courses via a referral link, the referrer receives **1 in-app notification** (`NotificationBell`) and **1 email notification** (to their signup email) per purchase.

## 4. Simplified Checkout Modal, Mobile Partner Page & Public Live Draw Moving Belt
- [x] Clicking Buy on any part or full package opens `CheckoutBottomSheet.tsx` showing **only** the item summary, the explicit legal disclaimer checkbox (`LegalShieldCheckbox.tsx`), and `المتابعة للدفع` (`Proceed to Pay`) — with `<PaymentGatewaySelector />` removed.
- [x] `/[locale]/affiliate` is redesigned for mobile screens and includes the dark Partner 40% card (`media_1793085465315_9a8ccaed.png`) with `رصيدك الحالي: $XX.XX` and `💳 طلب سحب الأموال`.
- [x] On `/[locale]/draws`, normal users see **only the Moving Belt viewport** (`#KNZ-••••` masked dots while idle), and when the Admin clicks `Start Live Draw` on `Hourly`, `Daily`, `Weekly`, or `Monthly`, normal users see the ticket numbers type out live, the belt spin and stop on the winning ticket, the Winner popup, and click Close to view the Last 10 Winners.
