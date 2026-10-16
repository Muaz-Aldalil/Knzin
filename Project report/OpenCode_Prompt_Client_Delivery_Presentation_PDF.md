# OpenCode Delegation Brief: KNZiN Client Delivery & Platform Presentation PDF

<task>
Execute the generation, compilation, and page-budget verification of the official Executive Client Delivery & Platform Presentation PDF for KNZiN in `Project report/`.

Deliverables:
1. `Project report/KNZiN_Client_Delivery_Presentation.html`: Complete, self-contained HTML source styled with Mesopotamian Prestige tokens, executive typography, structured feature cards, empirical testing tables, and strict 3-page A4 print layout.
2. `Project report/KNZiN_Client_Delivery_Presentation.pdf`: The compiled 3-page executive client presentation PDF generated via headless Chrome.
3. Automatically copy the compiled PDF to `C:\Users\HP\Downloads\KNZiN_Client_Delivery_Presentation.pdf`.
4. Verification: Run python script `Project report/generate_client_delivery_pdf.py` and verify that the resulting PDF contains EXACTLY 3 pages (zero 4th page overflow).
</task>

<source_of_truth>
The authoritative source markdown file is `Project report/KNZiN_Client_Delivery_Presentation.md`.
Every single metric, capability, and verification result must be rendered with 100% factual accuracy:
- Platform Name: KNZiN (كنزين) — Dual-Engine Educational & Promotional Sweepstakes Platform.
- Visual Architecture: "Mesopotamian Prestige" (Midnight Navy `#070e1b`, Educational Blue `#1877f2`, Prize Gold `#f5b301`, Emerald `#10b981`).
- Canonical Quote: *"نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك، نحن نعلمك مهارات العمل الحر، ونمنحك فرصة لربح تمويل مشروعك في نفس الوقت."*
- Pricing & Tickets: $2 per part (1 ticket); $10 per full bundle (15 tickets). Standalone ticket sales strictly prohibited.
- Legal Shield: Verbatim mandatory Arabic consent checkbox verified character-by-character on backend.
- 40% Co-Prize Model: Referrers receive 40% co-prize share when invited friends win grand prizes, funded by marketing pool.
- 48 Admin Routes capability-gated (`manage_platform_settings`, `settle_affiliate_payout`, `issue_kyc_approval`).
- App-Wide Dynamic CMS across 20 landing sections with real-time live preview.
- Financial Integrity: Append-only immutable ledger, zero floating-point math (`BIGINT` cents), atomic row locks.
- Empirical Verification: 388 backend tests passed (7,280 assertions), 249 frontend tests passed (70 suites), 0 TypeScript errors, 103 routes compiled with Turbopack.
- Developer Attribution: Engineered by DigAge (ديجتال أيج) for Tech Solutions (`#00bcd4` / `#e91e63`).
</source_of_truth>

<page_budget>
- Maximum page count: strictly 3 pages (no 4th page overflow).
- Page 1: Platform Mission, The 3 Problems Solved, Dual Engine Architecture, Visual Identity & Mesopotamian Prestige.
- Page 2: Core Implemented Features & End-to-End User Workflows (Checkout & Legal Shield, Learner Hub, Draws & Hall of Fame, Viral Referrals, Admin Operations).
- Page 3: Enterprise Security & Financial Integrity, Automated Verification Ledger (388 backend / 249 frontend tests), Cloud Deployment Topology (Netlify + Render), Executive Sign-Off.
</page_budget>

<action_instructions>
1. Execute python script `Project report/generate_client_delivery_pdf.py`.
2. Compile the PDF via headless Google Chrome (`chrome.exe --headless=new --disable-gpu --run-all-compositor-stages-before-draw --no-pdf-header-footer --print-to-pdf=...`).
3. Verify that the generated PDF contains exactly 3 pages.
4. Copy the generated PDF to `C:\Users\HP\Downloads\KNZiN_Client_Delivery_Presentation.pdf`.
5. Do NOT commit or push to Git.
</action_instructions>
