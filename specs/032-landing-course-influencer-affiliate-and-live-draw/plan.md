# Implementation Plan: Main Page Reordering, Simplified Course & Part Player, Influencer Permissions, Permanent Affiliate Attribution & Live Draw Belt (`032-landing-course-influencer-affiliate-and-live-draw`)

**Feature ID**: `032-landing-course-influencer-affiliate-and-live-draw`  
**Plan Version**: 1.0.0  
**Status**: Approved  
**Pre-Coding Blueprint**: [`docs/precode/032-landing-course-influencer-affiliate-and-live-draw/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/032-landing-course-influencer-affiliate-and-live-draw/)

---

## 1. Architectural Blueprint & File Map

```
d:\Work Projects\Knzin Project\
├── backend/
│   ├── config/
│   │   └── sanctum.php                                                                  # [MODIFIED] Set 'expiration' => null for permanent browser auth tokens
│   ├── database/
│   │   └── migrations/
│   │       ├── 2026_10_27_000001_drop_duration_minutes_from_course_parts_table.php      # [NEW] Drops duration_minutes from course_parts
│   │       └── 2026_10_27_000002_add_influencer_and_permanent_referral_lock_to_users_table.php # [NEW] Adds is_influencer, referred_by_user_id, locked_commission_rate_bps, custom_commission_rate_bps
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   │   ├── AuthController.php                                                   # [MODIFIED] Adds X-Referral-Code header fallback on login/verifyOtp/google
│   │   │   │   ├── CatalogController.php                                                # [MODIFIED] Pins free courses (bundle_price_cents = 0) at top + sort_order ASC
│   │   │   │   ├── DrawController.php                                                   # [MODIFIED] Adds liveBeltState() (GET /api/v1/draws/live-belt) for public live belt sync
│   │   │   │   ├── LessonPlaybackController.php                                         # [MODIFIED] Enforces strict inline disposition (no attachment downloads)
│   │   │   │   ├── MediaStreamController.php                                            # [MODIFIED] Enforces strict inline disposition (no attachment downloads)
│   │   │   │   └── Admin/
│   │   │   │       ├── AdminCourseController.php                                        # [MODIFIED] Adds reorder() endpoint (up/down/top/bottom) & removes duration_minutes validation
│   │   │   │       ├── AdminDrawController.php                                          # [MODIFIED] Broadcasts live spin state to Cache ('knzin_live_belt_spin') on executeSpin / startLiveBelt
│   │   │   │       └── AdminUserController.php                                          # [MODIFIED] Adds learner_code/id search & toggleInfluencer() endpoint
│   │   │   └── Resources/
│   │   │       └── CoursePartResource.php                                               # [MODIFIED] Removes duration_minutes & exposes syllabus for inline part view
│   │   ├── Models/
│   │   │   ├── CoursePart.php                                                           # [MODIFIED] Removes duration_minutes from fillable/casts
│   │   │   └── User.php                                                                 # [MODIFIED] Adds is_influencer, referred_by_user_id, locked_commission_rate_bps, custom_commission_rate_bps
│   │   ├── Notifications/
│   │   │   └── AffiliateCommissionEarnedNotification.php                                # [MODIFIED] Removes ShouldQueue dependency & enriches Arabic/English referral purchase email + in-app copy
│   │   ├── Services/
│   │   │   ├── AffiliateAttributionService.php                                          # [MODIFIED] Case-insensitive learner_code lookup + persists referred_by_user_id & locked_commission_rate_bps
│   │   │   ├── AffiliateCommissionService.php                                           # [MODIFIED] Guaranteed sync database notification + isolated mail notification on every referral purchase
│   │   │   ├── EntitlementService.php                                                   # [MODIFIED] Grants Admin & Influencer (is_influencer / explore_all_courses) full course/part access
│   │   │   ├── MediaProtectionService.php                                               # [MODIFIED] Removes duration_minutes from playback payload
│   │   │   ├── OrderService.php                                                         # [MODIFIED] Multi-year referred_by_user_id fallback & locked_commission_rate_bps immutability
│   │   │   └── Admin/
│   │   │       └── AdminCourseService.php                                               # [MODIFIED] Adds reorderCourse() & pins free courses at top + removes duration_minutes
│   │   └── Support/
│   │       └── AdminCapabilities.php                                                    # [MODIFIED] Adds 'explore_all_courses' capability definition
│   ├── routes/
│   │   └── api.php                                                                      # [MODIFIED] Registers /draws/live-belt, /admin/courses/{id}/reorder, /admin/users/{id}/influencer
│   └── tests/
│       └── Feature/
│           └── LandingCourseInfluencerAffiliateLiveDrawTest.php                         # [NEW] Full-stack PHPUnit tests covering all backend/DB requirements
│
└── frontend/
    └── src/
        ├── app/
        │   └── [locale]/
        │       └── admin/
        │           ├── courses/
        │           │   └── page.tsx                                                     # [MODIFIED] Adds Up/Down/Top/Bottom sorting buttons, free course badge & removes duration_minutes
        │           ├── landing/
        │           │   └── site-shell/
        │           │       └── page.tsx                                                 # [MODIFIED] Removes WhatsApp configuration fields
        │           └── users/
        │               └── page.tsx                                                     # [MODIFIED] Adds username/email/ID search & 1-click Influencer Permission toggle
        ├── components/
        │   ├── affiliate/
        │   │   ├── AffiliateDashboardView.tsx                                           # [MODIFIED] Mobile-first redesign + Dark Partner 40% Card (media_1793085465315_9a8ccaed.png)
        │   │   ├── AffiliateKpiCards.tsx                                                # [MODIFIED] Responsive mobile-first 2-column KPI grid
        │   │   ├── AffiliateLedgerTable.tsx                                             # [MODIFIED] Mobile-friendly card/table layout
        │   │   ├── PartnerPromoDarkCard.tsx                                             # [NEW] Reusable Dark Partner 40% Card used on /affiliate and above FAQ on main page
        │   │   └── ReferralLinkCard.tsx                                                 # [MODIFIED] Fixes 3 signups = 1 free ticket + 40% commission mobile layout
        │   ├── catalog/
        │   │   ├── CatalogClientView.tsx                                                # [MODIFIED] Reorders Main Page (Last 3 Winners -> Draw Tiers -> 5 Courses + More (N) -> Partner 40% -> FAQ)
        │   │   ├── CourseCard.tsx                                                       # [MODIFIED] Wires Save (useSavedCourses) & Share (?ref=) buttons
        │   │   └── CoursePartList.tsx                                                   # [MODIFIED] Removes part timer, shows clean ($2 = 1 ticket) rows & expands inline part description + PDF/Audio/Video
        │   ├── checkout/
        │   │   └── CheckoutBottomSheet.tsx                                              # [MODIFIED] Removes PaymentGatewaySelector; shows only summary + LegalShieldCheckbox + Proceed to Pay
        │   ├── course/
        │   │   ├── CourseDetailClientView.tsx                                           # [MODIFIED] Simplified Course UI: Title + Golden Full Package at top + Inline Part Player + Save & ?ref= Share
        │   │   └── LearningOutcomes.tsx                                                 # [MODIFIED] Removes the 4 icons next to outcomes, keeping text as is
        │   ├── dashboard/
        │   │   └── LearnerDashboardView.tsx                                             # [MODIFIED] Adds dedicated 'Saved Courses (الدورات المحفوظة)' section backed by localStorage
        │   ├── draws/
        │   │   └── AdminMovingBeltStudio.tsx                                            # [MODIFIED] Shows ONLY the Moving Belt for normal users & syncs live spin broadcast from Admin
        │   ├── layout/
        │   │   ├── ActivityTicker.tsx                                                   # [MODIFIED] Removes 'Live' (مباشر) badge text, keeping scrolling news belt
        │   │   └── SiteFrame.tsx                                                        # [MODIFIED] Unmounts FloatingWhatsAppButton
        │   └── lesson/
        │       ├── LessonAudioPdfStage.tsx                                              # [MODIFIED] Strict no-download inline PDF & MP3 stage
        │       ├── LessonHeader.tsx                                                     # [MODIFIED] Wires localStorage Save (useSavedCourses), ?ref= Share link & removes duration_minutes
        │       ├── LessonPdfStage.tsx                                                   # [MODIFIED] Strict no-download inline PDF viewer
        │       ├── LessonPlayerClientView.tsx                                           # [MODIFIED] Removes duration_minutes & shows Admin description + inline content
        │       └── LessonSidebar.tsx                                                    # [MODIFIED] Removes duration_minutes from sidebar part list
        ├── hooks/
        │   ├── useAuth.ts                                                               # [MODIFIED] Passes referral_code on registerWithPassword/sendOtp & sets permanent cookie max-age
        │   └── useSavedCourses.ts                                                       # [NEW] localStorage hook ('knzin_saved_courses_v1') with cross-component sync
        ├── lib/
        │   └── referral-cookie.ts                                                       # [MODIFIED] Permanent 10-year referral cookie (315360000s) + localStorage self-healing backup
        └── tests/
            └── LandingCourseInfluencerAffiliateLiveDrawInvariants.test.ts               # [NEW] Automated frontend invariant tests for all 15 requirements
```

---

## 2. Verification & Testing Gates

1. **Pre-Coding Pillar Gate**: `python D:\Skills\.agents\scripts\agent_os.py precode audit docs/precode/032-landing-course-influencer-affiliate-and-live-draw` passes 8/8 (`100%`).
2. **Backend Feature Tests**: `php artisan test --filter=LandingCourseInfluencerAffiliateLiveDrawTest` passes with 0 failures.
3. **Frontend Type & Invariant Gates**: `npx tsc --noEmit` and `npx tsx --test src/tests/LandingCourseInfluencerAffiliateLiveDrawInvariants.test.ts` pass with 0 errors.
