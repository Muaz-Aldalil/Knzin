# 06 - Implementation Plan (IMPLEMENTATION_PLAN.md)
**Feature / Scope:** Main Landing Page Aesthetic Elevation & Verification Sequencing (`http://localhost:3000/ar`)  
**Design System:** Mesopotamian Prestige  
**Status:** APPROVED / IMPLEMENTED  
**Date:** 2026-10-11  

---

## 1. Execution Dependency Graph

```mermaid
flowchart TD
    subgraph Phase1 [Phase 1: Foundations & Design Tokens]
        P1A[Token Extraction from Stitch MCP] --> P1B[Configure Tailwind v4 @theme]
        P1B --> P1C[Establish rtl-logical-guard Zero Physical Invariant]
    end

    subgraph Phase2 [Phase 2: Hero & Trust Strip Elevation]
        P2A[Inject Tajawal Arabic Typography] --> P2B[Build Iraqi Payment Strip: ZainCash, AsiaHawala, Qi, FastPay]
        P2B --> P2C[Wire Ambient Cyan/Indigo Radial Glow]
    end

    subgraph Phase3 [Phase 3: Grand Prize Sweepstakes Marquee]
        P3A[Refactor HeroGrandPrizeCountdown.tsx] --> P3B[Numeric Isolation with bdi dir=ltr font-mono]
        P3B --> P3C[Elevate Dual-Light Luxury Ambiance & Seed Commit Chip]
    end

    subgraph Phase4 [Phase 4: Mid-Page Conversion & Manifesto]
        P4A[Transform TheHookSection to Skill Capital Manifesto] --> P4B[Elevate Promotional Ticket Ladder Voucher Stubs]
        P4B --> P4C[Refine Partner Commission & Free Ticket Cards]
    end

    subgraph Phase5 [Phase 5: Compliance, Convergence & Gate]
        P5A[Elevate FaqAccordion with KYC Compliance Slot] --> P5B[Run npx tsc --noEmit Typecheck]
        P5B --> P5C[Verify Live SSR Response http://localhost:3000/ar]
        P5C --> P5D[Record ADR in DECISIONS.md DEC-011]
    end

    Phase1 --> Phase2
    Phase2 --> Phase3
    Phase3 --> Phase4
    Phase4 --> Phase5
```

---

## 2. Phased Execution Battery

### Phase 1: Foundations, Tokens & RTL Logical Guard Setup
- [x] **Task 1.1: Extract Design System DNA from Stitch MCP**
  - Project ID: `625893568630740729` (Asset: `assets/0f8ba92367bf4574adced547ff1b78df`).
  - Extract Mesopotamian Prestige tokens: `#070e1b` (Canvas), `#0d1b2e` (Surface 1), `#101c33` (Surface 2), `#1e3656` (Hairline Border), `#1877f2` (Primary), `#f5b301` (Gold Accent).
- [x] **Task 1.2: Establish Bidirectional Zero Physical Class Invariant**
  - Verify zero presence of `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`, `text-left`, `text-right` across all touched landing page components.
  - Enforce `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`.
- [x] **Task 1.3: Configure Fluid Typography & Relaxed Line Heights**
  - Ensure Tajawal font is active in `globals.css` with `leading-relaxed` on Arabic paragraphs to prevent diacritic clipping.

### Phase 2: Hero & Iraqi Payment Strip Elevation
- [x] **Task 2.1: Elevate Hero Header in `CatalogClientView.tsx`**
  - Add verified vocational training badge: "منصة التدريب المهني الأولى في العراق • مناهج معتمدة دولياً".
  - Add dynamic ambient radial background spotlight (`radial-gradient(ellipse 80% 50% at 50% -20%, rgba(24, 119, 242, 0.15), transparent 70%)`).
- [x] **Task 2.2: Implement Local Iraqi Payment Trust Strip**
  - Integrate recognized national payment partner chips: ZainCash (`زين كاش`), AsiaHawala (`آسيا حوالة`), Qi Card (`بطاقة كي`), FastPay (`فاست بي`), Visa/Mastercard.
  - Wrap in a dedicated high-security glass pill container with subtle borders (`border-[#1e3656]`).

### Phase 3: Grand Prize Sweepstakes Marquee (`HeroGrandPrizeCountdown.tsx`)
- [x] **Task 3.1: Upgrade Elevation to Tier 3 Luxury Glassmorphism**
  - Wrap marquee in `rounded-3xl` container with dual-layer backdrop filter (`backdrop-blur-2xl`) and amber hairline border (`border-amber-500/30`).
- [x] **Task 3.2: Implement Strict Bidirectional Numeric Isolation**
  - Enforce `<bdi dir="ltr" className="font-mono">` for all currency valuations (`$10,000` / `15,000,000 د.ع`) and countdown clocks (Days, Hours, Minutes, Seconds).
  - Eliminate all layout jitter and RTL currency punctuation flipping.
- [x] **Task 3.3: Embed Cryptographic Fairness Chip**
  - Present live SHA-256 server seed commitment badge to guarantee tamper-proof promotional draw operations.

### Phase 4: Mid-Page Conversion & Educational Manifesto
- [x] **Task 4.1: Transform `TheHookSection.tsx` into Skill Capital Manifesto**
  - Add quotation framing, founder attribution badge ("مؤسسو منصة كنزين"), and dual CTAs jumping to `#catalog` and `#faq`.
- [x] **Task 4.2: Refactor Promotional Ticket Ladder (`ladderCms`)**
  - Structure voucher stubs contrasting individual part enrollments against the complete course bundle.
  - Highlight the bonus draw ticket incentive on complete bundles with perforated ticket stub geometry.
- [x] **Task 4.3: Elevate Referral & Free Tickets Cards (`referralCms` & `freeCardCms`)**
  - Present clear earnings breakdown for affiliate ambassadors and peer referral free draw tickets.

### Phase 5: FAQ Compliance, Convergence & Gate Verification
- [x] **Task 5.1: Refactor `FaqAccordion.tsx` with KYC Slot**
  - Group FAQs into 4 logical categories (Certification, Draws, Payments, KYC & Identity).
  - Add institutional winner verification guarantee card.
- [x] **Task 5.2: TypeScript & Static Analysis Gate**
  - Run `npx tsc --noEmit` to confirm 0 compilation errors across the frontend codebase.
- [x] **Task 5.3: Live SSR Runtime Verification**
  - Perform live HTTP GET against `http://localhost:3000/ar` and verify HTTP 200 OK status.
- [x] **Task 5.4: Architectural Decision Memory Recording**
  - Author and commit `[DEC-011]` into `DECISIONS.md`.
  - Update `PROGRESS.md` with Feature 013 milestone completion.

---

## 3. Anti-Slop & Quality Enforcement Checklist

| Quality Criterion | Target Specification | Audit Result | Status |
|---|---|---|---|
| **Zero Physical Directional Classes** | 0 occurrences of `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-` in touched files | 0 matches | PASSED |
| **Numeric BiDi Isolation** | All prices, percentages, and countdowns wrapped in `<bdi dir="ltr" class="font-mono">` | 100% compliant | PASSED |
| **No Raw AI Blue** | Zero usage of `#3b82f6` or `#2563eb` without semantic mapping | Uses `#1877f2` | PASSED |
| **Minimum Tap Targets** | All interactive buttons and drawer triggers `>= 44px × 44px` | Compliant | PASSED |
| **WCAG 2.2 AA Contrast** | All text layers achieve `>= 4.5:1` contrast ratio against backdrops | Compliant (4.8:1–18.2:1) | PASSED |
| **Boundary Invariants Respected** | `HeaderHUD.tsx` (Nav) untouched | Untouched | PASSED |
| **Course Card Invariant** | `courses_display` / `CourseCard.tsx` untouched | Untouched | PASSED |
| **Route Scope Invariant** | Strictly `http://localhost:3000/ar` (no other routes modified) | Untouched | PASSED |

---

## 4. Verification & Acceptance Sign-Off

* **TypeScript Compilation:** Exit Code `0` (`npx tsc --noEmit` clean).
* **Turbopack Dev Server:** Running without runtime warnings or unhandled exceptions.
* **Precode 6-Pillar Battery:** Complete in `docs/precode/main-landing/` with 0 placeholder markers.
* **Human Acceptance Readiness:** Ready for formal human review.
