# 01 - Product Requirements Document (PRD)
**Feature / Scope:** Main Landing Page Aesthetic & Conversion Elevation (`http://localhost:3000/ar`)  
**Design System:** Mesopotamian Prestige (Modern Fintech Rigor + Gulf Luxury Glassmorphism)  
**Author:** Antigravity Senior Engineering Agent & Muaz-v3  
**Status:** APPROVED / IMPLEMENTED  
**Date:** 2026-10-11  

---

## 1. Executive Summary & Value Proposition

KNZiN is an Iraqi Vocational EdTech and Promotional Sweepstakes platform that bridges career-advancing vocational skills with lawful, celebratory sweepstakes incentives. 

The primary landing page (`/ar`) serves as the core conversion and trust engine for prospective students across Iraq. The problem addressed by this refinement is the cognitive divide between institutional educational authority and consumer sweepstakes excitement: generic layouts fail to project the high-security fintech demeanor required for Iraqi digital payments (ZainCash, AsiaHawala, Qi Card, FastPay), while excessive gamification undermines vocational accreditation credibility. 

This UI elevation synthesizes both worlds through the **Mesopotamian Prestige** design philosophy. It anchors the learning journey with institutional accreditations and official payment security chips, while rewarding vocational ambition with transparent, verifiable promotional draw tickets.

---

## 2. Target Personas & Core User Journeys

### 2.1 Primary Persona: Ahmed Al-Iraqi (Career-Seeker & Skill Builder)
* **Demographics:** 21–29 years old, resident in Baghdad/Basra/Erbil.
* **Context:** Looking for practical job skills (network engineering, solar installation, mobile commerce, maintenance) rather than purely theoretical degrees.
* **Pain Points:** High skepticism toward online platforms, fear of digital payment fraud, lack of recognized certifications, confusing foreign currency pricing.
* **Core Desire:** Clear local currency pricing (IQD), recognizable local payment options, authentic accredited certificates, and celebratory upside (promotional grand prize draw).

### 2.2 Core User Journey
1. **Arrival:** Lands on `http://localhost:3000/ar` via direct referral, social campaign, or influencer link.
2. **First 3 Seconds (Hero Impact):** Views the verified badge ("منصة التدريب المهني الأولى في العراق"), crystal-clear value proposition, and supported Iraqi payment partners (ZainCash, AsiaHawala, Qi Card, FastPay).
3. **5–10 Seconds (Trust & Upside Discovery):** Engages with the luxury Grand Prize marquee card displaying live countdown and cryptographic seed commitment, proving 100% fair and transparent draws.
4. **15–30 Seconds (Educational Manifesto & Progression):** Absorbs the Skill Capital founder quote, inspects the transparent Ticket Ladder comparing individual parts vs. the complete course bundle.
5. **Action:** Clicks "استكشف المساقات المهنية" (Browse Courses) or "برنامج الشركاء" (Partner Program) to proceed.

---

## 3. Functional Requirements

### P0 (Must Have — Critical Conversion Invariants)
- **FR-01 (Hero Trust & Payments Strip):** Display institutional accreditation badge, verified vocational syllabi chip, and national Iraqi payment logos/chips (ZainCash, AsiaHawala, Qi Card, FastPay, Visa/MC).
- **FR-02 (Grand Prize Countdown Elevation):** Present grand prize valuation with bidirectional numeric isolation (`<bdi dir="ltr" class="font-mono">`), live countdown timer, and cryptographic seed commitment badge.
- **FR-03 (Educational Vision Manifesto Card):** Present the Skill Capital vision with authoritative quotation framing, founder credentials, and direct jump link to the course catalog.
- **FR-04 (Promotional Ticket Ladder):** Provide a perforated voucher stub layout clearly distinguishing individual part purchases from the complete course bundle (highlighting the bonus draw ticket).
- **FR-05 (Bilingual & RTL Integrity):** 100% layout and typographical symmetry under `dir="rtl"` with zero physical CSS directional classes.

### P1 (Should Have — Elevated UX & Objection Handling)
- **FR-06 (Partner & Free Tickets Program):** Dual-card showcase offering cash commission earnings for affiliates and free bonus tickets for inviting peers.
- **FR-07 (FAQ & Legal Compliance Accordion):** Multi-category accordion answering legal status, certificate delivery, draw fairness, and KYC requirements.
- **FR-08 (Scrimba-Style Resume Banner):** Continuation card for returning students displaying last watched part and completion percentage.

### P2 (Post-v1 / Enhancements)
- **FR-09 (Dynamic Currency Switcher):** Interactive toggle for diaspora users to view amounts in USD or IQD dynamically across all landing stubs.
- **FR-10 (Live Draw Broadcast Mini-Player):** Embedded video stream directly within the grand prize marquee during scheduled draw events.

---

## 4. Formal User Stories with Acceptance Criteria

### US-01: First Impression & Institutional Trust
* **Given** an Iraqi student visiting `http://localhost:3000/ar`,
* **When** the page renders,
* **Then** they see the Mesopotamian Prestige hero section with ambient navy lighting, verified vocational badge, and prominent chips for ZainCash, AsiaHawala, and Qi Card.

### US-02: Transparent Promotional Grand Prize Discovery
* **Given** a visitor exploring the sweepstakes incentives,
* **When** they scroll to the Grand Prize marquee card,
* **Then** they observe the luxury amber-gold ambient border, prize image, dollar/dinar valuation isolated in `<bdi dir="ltr">`, and live synchronized countdown clock.

### US-03: Ticket Ladder Clarity
* **Given** a student deciding between buying a single module ($2 / 3,000 IQD) or the full course ($10 / 15,000 IQD),
* **When** they inspect the Ticket Ladder card,
* **Then** they immediately recognize that individual parts grant 1 ticket each, while the complete bundle grants all part tickets plus an exclusive bonus draw ticket.

---

## 5. Explicitly Out of Scope

To eliminate scope creep and maintain system stability:
1. **The Navigation Header (`HeaderHUD.tsx`)**: Completely excluded. The site navigation and header HUD remain untouched.
2. **Certified Curricula & Courses Grid (`courses_display` & `CourseCard.tsx`)**: Completely excluded. The course card layout, curriculum details, and checkout bottom sheet bindings remain strictly untouched.
3. **Foreign Routes**: Any route other than `http://localhost:3000/ar` (such as `/admin/*`, `/affiliate/*`, `/lessons/*`) is strictly excluded from visual modification in this milestone.
4. **Backend Database Schemas & Migrations**: Preserved without modification; existing API contracts and CMS data structures are consumed without schema alteration.
