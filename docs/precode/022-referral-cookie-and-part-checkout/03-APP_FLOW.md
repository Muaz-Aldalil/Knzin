# 03 — Application Flow & 5-State UI Matrix: 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign (`022-referral-cookie-and-part-checkout`)

## 1. End-to-End Referral Persistence & Course-Part Checkout Flow

```mermaid
flowchart TD
    RefVisit["Visitor Lands on KNZiN with ?ref=CODE (Req 8)"] --> MiddlewareSet["middleware.ts Sets knzin_ref Cookie (Max-Age=34560000 / 400 Days)"]
    MiddlewareSet --> ClientSync["SiteFrame.tsx Syncs knzin_ref Cookie (400d) + localStorage (knzin_ref_backup)"]
    ClientSync --> BrowseCourse["User Views /[locale]/courses/[slug] or /learn?part=N (Req 10)"]
    BrowseCourse --> EntryChoice{"How Does User Trigger Part Purchase?"}
    EntryChoice -- "Syllabus Accordion (CoursePartList.tsx)" --> ClickPartBuy["Expand Part Row & Click 'شراء الجزء ($2)' (e.stopPropagation)"]
    EntryChoice -- "Locked Lesson Paywall (LessonPlayerClientView.tsx)" --> ClickPaywall["Click 'شراء هذا الجزء فقط ($2)' -> Routes to /courses/[slug]?buyPart=N"]
    ClickPartBuy --> OpenDialog["CheckoutBottomSheet Opens for Target Part (Req 11)"]
    ClickPaywall --> OpenDialog
    OpenDialog --> FourElements["Strict 4-Element Dialog: 1. Summary & Price -> 2. Payment Method -> 3. Acknowledgment Checkbox -> 4. المتابعة للدفع"]
    FourElements --> AuthGate{"Is Buyer Authenticated? (11.1A)"}
    AuthGate -- "No (Visitor)" --> LoginRedirect["Redirect to /auth/login?redirect=/courses/[slug]?buyPart=N"]
    AuthGate -- "Yes (Signed-In User)" --> PostOrder["POST /api/v1/checkout/orders (CreateOrderRequest Auto-Fills User Email + Attaches ref_code)"]
```

---

## 2. Sequence Diagram: Part Purchase & Simplified 4-Element Checkout Submission

```mermaid
sequenceDiagram
    actor U as Learner
    participant LP as LessonPlayerClientView / CoursePartList
    participant CD as CourseDetailClientView
    participant CB as CheckoutBottomSheet (4 Elements)
    participant API as POST /api/v1/checkout/orders (CreateOrderRequest)

    U->>LP: Clicks "شراء هذا الجزء فقط ($2)" on Part 2
    LP->>CD: Navigates to /courses/[slug]?buyPart=2 (or calls handleBuyPart(part2))
    CD->>CB: Opens CheckoutBottomSheet(target="part", selectedPart=part2)
    CB-->>U: Renders 1. Summary & Price ($2) -> 2. Payment Method -> 3. Checkbox -> 4. المتابعة للدفع
    U->>CB: Selects payment method, checks digital_ack, clicks "المتابعة للدفع"
    CB->>API: POST /api/v1/checkout/orders { item_type: "course_part", course_part_id, payment_method, digital_ack: true, ref_code }
    API->>API: prepareForValidation() auto-fills email from $this->user('sanctum')->email
    API-->>CB: Returns JSend 201 { order, payment_checkout_url }
```

---

## 3. Comprehensive 5-State UI Matrix (`Idle`, `Loading`, `Success`, `Error`, `Empty`)

| Surface / Component | `Idle` State | `Loading` State | `Success` State | `Error` State | `Empty` State |
|---|---|---|---|---|---|
| **1. Referral Cookie Tracker (`SiteFrame.tsx` & `referral-cookie.ts` — Req 8)** | Silently maintains `knzin_ref` (400-day cookie) and `knzin_ref_backup` (`localStorage`) in the background with zero visual chrome. | On initial client hydration, synchronizes URL `?ref=` or restores missing cookie from `localStorage` within `< 5ms`. | Valid referral code (`3..64` alphanumeric/dash/underscore chars) is persisted for 400 days (`34,560,000`s) and attached to `/api/v1/checkout/orders` and auth requests. | Malformed or invalid `?ref=` values (`< 3` chars or script characters) are rejected by `SANITIZE_REGEX` without overwriting an existing valid referral code. | When no `?ref=` has ever been visited, `getReferralCookie()` returns `null` cleanly with zero storage writes. |
| **2. Course Syllabus Accordion (`CoursePartList.tsx` — Req 10)** | Displays Parts `1..6` with lock/unlock status, duration, and price (`مجاني` for Part 1, `$2` for locked Parts `2..6`). | While course entitlement query refreshes, action buttons remain stable without layout shift. | Clicking a closed part row expands its details (`data-state="open"`); clicking `شراء الجزء` (`e.stopPropagation()`) opens `CheckoutBottomSheet` for that part. | If a user clicks a locked lesson play link directly, navigates to `/learn?part=N` where the locked-part paywall is displayed. | If a course has `0` parts configured in CMS/DB, displays localized empty curriculum notice (`سيتم إضافة أجزاء الدورة قريباً`). |
| **3. Locked-Lesson Paywall (`LessonPlayerClientView.tsx` — Req 10)** | Displays locked-part paywall card with two clear CTAs: single-part purchase (`$2`) and full-bundle purchase (`$10`). | During `useLessonPlayback` entitlement check, displays centered spinner skeleton inside the player stage. | Clicking `شراء هذا الجزء فقط ($2)` routes to `/courses/${course.slug}?buyPart=${activePartNumber}` and auto-opens `CheckoutBottomSheet` for that exact part. | If `playback-auth` returns `403 Forbidden`, renders the locked-part paywall card with direct purchase actions. | When all parts are unlocked (`bundle`), the locked paywall never renders and embedded lesson media plays immediately. |
| **4. Simplified Checkout Dialog (`CheckoutBottomSheet.tsx` — Req 11)** | Displays strict 4-element layout: `1. Summary & price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع` (`disabled` until checkbox is checked). | When **`المتابعة للدفع`** is clicked, button shows loading spinner (`Loader2 animate-spin`) and disables duplicate clicks (`isSubmitting = true`). | On `201 Created`, redirects to the gateway `checkout_url` or completes order confirmation and refreshes `/api/v1/me/courses` entitlements. | If `POST /api/v1/checkout/orders` fails (`422` / `500` / network drop), displays localized error banner inside the dialog and re-enables **`المتابعة للدفع`**. | When `open === false` or `selectedPart === null` (for `target="part"`), dialog remains unmounted/closed cleanly. |
