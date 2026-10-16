# Zero-Friction Implementation Cheat Sheet (`quickstart.md`)

**Feature**: `017-universal-simple-app`  
**Design Locks**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md) | [tasks.md](file:///d:/Work%20Projects/Knzin%20Project/specs/017-universal-simple-app/tasks.md)

---

## 0. Anti-Exhaustion & Lean Batch Execution Protocol (Context & Tool Budget Protection)

To prevent context window exhaustion and tool-call fatigue during implementation:
1. **Zero Redundant `SKILL.md` Re-Reads**: All rules from `/impeccable`, `/design-taste-frontend`, `/rtl-logical-guard`, `/muaz-skill`, `/database`, and `/laravel-mastery` are already distilled into [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [data-model.md](file:///d:/Work%20Projects/Knzin%20Project/specs/017-universal-simple-app/data-model.md), and this cheat sheet. Apply them **inline while coding** — do **not** burn turns re-reading `SKILL.md` files before every task.
2. **Run CLI Tools & Tests at Phase Boundaries Only (Never Per-File)**:
   - **Backend Batch (`T001`–`T010`)**: Implement migrations, seeders, services, and controllers directly in parallel tool calls, then run **one** migration + Pest check at the end of Phase 3.
   - **Frontend Batch (`T011`–`T020`)**: Implement dictionaries and Screen 1–4 components in parallel batches applying `MASTER.md` (`NO-TEXT-BADGES`, `NO-MONOCHROME-TINT-SOUP`, RTL logical properties) inline, then run **one** `npx tsc --noEmit` + `quality_gate.py` check at the end of Phase 6.
3. **Zero Ceremonial MCP Calls**: Only invoke MCP tools (`sequential-thinking`, `context7`) if an unexpected error occurs; never call them as routine overhead when the exact brownfield line map below already establishes the implementation.

---

This file maps the **exact line numbers, method signatures, and existing brownfield quirks** discovered across `backend/` and `frontend/` so that `T001`–`T023` can be executed in a single pass with zero re-discovery.

---

## 1. Exact Backend File & Line-Number Map (`T005`–`T010`)

| File | Exact Line / Method | Current Brownfield Behavior | Exact Change to Make |
| :--- | :--- | :--- | :--- |
| [TicketMintingService.php](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/TicketMintingService.php#L97-L159) | `mintForOrder()` (`L108–L112`) | Fallback `$entitledCount = $hasBundle ? 15 : 1;` | Change fallback to `$hasBundle ? 6 : 1;`, set `'source_type' => 'course_purchase'`, and add `mintReferralSignupBonusTicket(User $referrer, int $batchNumber): ?Ticket` using `allocateSequenceBlock()`, `permuteSequence()`, `formatSerial()`, `'order_id' => null`, `'source_type' => 'referral_signup_bonus'`, and `'source_reference' => "signup_bonus_{$referrer->id}_batch_{$batchNumber}"`. |
| [AffiliateCommissionService.php](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/AffiliateCommissionService.php#L15-L66) | `calculateCommission()` (`L17`) & `creditSalesCommission()` (`L52–L64`) | Default rate `2500` bps (`25%`); `L61–L62` hardcode `'status' => 'pending'` and `'matures_at' => now()->addHours($maturationHours)` even when `$maturationHours === 0`. | Change default rate to `4000` (`40%`) and default `$maturationHours` to `0`. When `$maturationHours <= 0`, set `'status' => 'available'` and `'matures_at' => now()` so `$0.80` / `$4.00` is immediately available! Dispatch joy notification (`"مبروك! ربحك زاد ... الآن بسبب عملية شراء جديدة"`). Note: reversal method on `L71` is named `reverseCommission(Order $order, string $reason)`. |
| [AffiliatePayoutService.php](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/AffiliatePayoutService.php#L89-L128) | `requestPayout()` (`L90`) | Reads `$this->settingsService->get('affiliate.payout_min_cents', 5000)` (`$50.00`). | Change fallback default on `L90` to `1500` (`$15.00`) and allow `payout_method` in `['mastercard', 'western_union', 'usdt']`. |
| [AffiliateDashboardController.php](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Api/V1/AffiliateDashboardController.php#L70-L155) | `index()` (`L74`, `L134`, `L145`) | `L74`: `payout_min_cents` default `5000`; `L134`: computes `unpaid_available_iqd`; `L145`: `commission_rate_bps` default `2500`. | Change `L74` default to `1500`, remove `unpaid_available_iqd`, change `L145` default to `4000`, and append `signup_bonus`, `media_kit`, and `weekly_leaderboard` (first name, optional 2-letter `country_code` only, zero country names, USD earned). |
| [ActivityController.php](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Api/V1/ActivityController.php#L95-L115) | `getCuratedBulletins()` (`L102`) | Contains `'تذاكر سحب مجانية ترويجية رسمية'`. | Replace with `'تذاكر سحب رسمية مرفقة'`, add `hall_of_fame_winners` (`صالة الشرف` with avatar, first name, optional 2-letter `country_code` only, zero country names, USD amount), and ensure zero country names in all ticker events. |
| [CatalogController.php](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Api/V1/CatalogController.php#L18-L45) | `index()` | Caches `catalog_courses_index` ordered only by `created_at asc`. | Support `?sort=newest|bestselling&limit=20`, eager-load `parts`, compute `smart_sales_count` (`sales_base_count + paid_orders_count`), and serialize via `CourseResource` & `CoursePartResource`. |

---

## 2. Exact Frontend File & Line-Number Map (`T011`–`T020`)

| File | Exact Line Numbers | Current Brownfield Quirk / Violation | Exact Change to Make (`MASTER.md` & `DESIGN.md` Locked) |
| :--- | :--- | :--- | :--- |
| [HowItWorksModal.tsx](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/layout/HowItWorksModal.tsx#L33-L99) | `L33–L99` (Already exists!) | Already exists in `components/layout/HowItWorksModal.tsx`! Has dead `iconBg: 'bg-blue-500/10 text-blue-400...'` strings. | **Do not recreate from scratch**—clean up the dead `iconBg` properties, update fallback copy to the universal USD `$2 / $10` & `$6k / $30k / $100k` 3-step summary, and create `HowItWorksBottomBar.tsx` (`bottom-16 lg:bottom-0`) in `SiteFrame.tsx` to open it. |
| [CatalogClientView.tsx](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/catalog/CatalogClientView.tsx#L77-L388) | `L81`, `L94–L197`, `L200–L364`, `L258`, `L291`, `L334` | Renders old regional `100dvh` Hero (`منصة التدريب المهني الأولى في العراق` + `طرق الدفع العراقية المعتمدة: زين كاش...`), `<HeroGrandPrizeCountdown />`, `<TheHookSection />`, and `bg-brand-gold/15 text-brand-gold` / `مجاني 100%` badges *above* the courses! | Restructure Screen 1 top-to-bottom per `@Prof.Ali`:<br>1. Opening Tagline (`«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»`)<br>2. `HallOfFameStrip` (`صالة الشرف`) directly under `ActivityTicker`<br>3. `DrawsArena` (3 Cash Timers: `$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily)<br>4. Funnel Filter (`الأحدث` \| `الأكثر شراءً`) + **First 20 Courses** (`#catalog`)<br>5. **Below the 20 courses**: Unified Referral & Ticket Promo section (zero badges, zero `bg-brand-gold/15 text-brand-gold`, zero `"مجاني"`). |
| [CourseCard.tsx](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/catalog/CourseCard.tsx#L55-L130) | `L60` & `L126` | `L60`: `px-2 py-0.5 rounded-md bg-surface-secondary text-accent` (pill badge on text).<br>`L126`: `bg-primary/12 hover:bg-primary text-primary` (same-color background + text). | • `L60`: Strip `px-2 py-0.5 rounded-md bg-surface-secondary`; render ticket count and `🔥 تم الشراء 2,397+ مرة` as borderless inline text (`Law 1`).<br>• `L100–L112`: Add `<del className="text-xs text-content-muted font-mono">$12.00</del>` and `6 تذاكر سحب (بدل 5)`.<br>• `L126`: Replace `bg-primary/12 text-primary` with solid `bg-primary hover:bg-primary-hover text-white font-bold` (`Law 2`). |
| [DrawCard.tsx](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/draws/DrawCard.tsx#L73-L160) | `L75–L85`, `L93`, `L158` | `L75–L85`: pill badges over prize image; `L93`: `approxIqd`; `L158`: `bg-primary/12 text-primary`. | Convert to clean cash-only card (`$100,000` / `$30,000` / `$6,000`), render tier header as borderless eyebrow text (`Law 1`), remove `approxIqd`, and replace `L158` with solid `bg-primary hover:bg-primary-hover text-white` (`Law 2`). |
| [CheckoutBottomSheet.tsx](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/checkout/CheckoutBottomSheet.tsx#L69-L118) | `L69–L118` | Opens `AntiPiracyQuizModal` *before* checkout and uses `'zaincash'`. | Remove pre-checkout quiz gate for 1-tap USD checkout (`card`, `usdt`, `simulator`), and trigger `FirstPurchaseInterestModal` (2 tap questions + **`[تخطي ⏭️]` Skip** button) once after first purchase. |
| [AffiliateKpiCards.tsx](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/affiliate/AffiliateKpiCards.tsx#L16-L120) & [PayoutRequestModal.tsx](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/affiliate/PayoutRequestModal.tsx) | `L16`, `L40`, `L78` | `L16`: default `minimumPayoutCents = 5000`; `L40`: `≈ ... IQD`; `L78`: `24h maturation hold`. | Set default `minimumPayoutCents = 1500` (`$15.00`), remove `IQD` line `L40`, update `L78` to instant `40%` cash availability, and update `PayoutRequestModal.tsx` methods to `MasterCard`, `Western Union`, and `USDT`. |
| [TicketsPageView.tsx](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/tickets/TicketsPageView.tsx#L74-L371) | `L78`, `L123`, `L129`, `L133`, `L215`, `L270`, `L317`, `L368` | Contains `'الترويجية المجانية'`, `'سيارة شيري تيجو 8 برو ماكس 2026'`, `'ar-IQ'`, and `'قانون حماية المستهلك العراقي'`. | Add top reassurance banner (`«تذاكرك فعالة لكل السحوبات القادمة...»`), replace physical prizes with `$100k / $30k / $6k` cash draws, change `'ar-IQ'` to `'ar'`, remove Iraqi Law reference, and show YouTube live broadcast link. |

---

## 3. Fast Automated Verification Commands (`Phase 7`)

```powershell
# 1. Backend Migrations, Seeders & Pest Suite
php artisan migrate:fresh --seed --env=testing
php artisan test --filter=UniversalSimpleAppTest

# 2. Frontend TypeScript & Unit Tests
npx tsc --noEmit
npm run test -- --run

# 3. Visual & Terminology Guard Regex Checks (Must Return 0 Matches in Active UI)
python D:\Skills\.agents\scripts\agent_os.py ui-audit
python D:\Skills\.agents\skills\muaz-skill\scripts\quality_gate.py
```
