# Feature Specification: Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

**Feature ID**: `039-unified-catalog-filtration`  
**Specification Version**: 1.1.0  
**Created**: 2026-11-01  
**Status**: Implemented & Converged (0 Open Ambiguities)  
**Pre-Coding Blueprint**: [`docs/precode/039-unified-catalog-filtration/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/039-unified-catalog-filtration/)

---

## 1. Summary

Visitors and learners browsing the main KNZiN course catalog need to combine **topic discovery** (*which vocational subject to learn*) with **value and popularity ordering** (*newest, most purchased, highest included promotional draw tickets, lowest/highest price, and personal bookmarked courses*) inside **one single unified Cone/Funnel `<Select>` Dropdown Menu** without forcing users into a modal popup or keeping duplicate filtration bars.

This feature deletes the previous horizontal category pills bar from `CatalogClientView.tsx` and consolidates **all** filtration and ordering into a single **Cone/Funnel `<Select>` Dropdown Control** placed directly beside the catalog search input:
- **Single Cone `<Select>` Dropdown Beside Search (Zero Popup Modal)**: Clicking the Cone/Funnel icon button opens a lightweight, non-modal (`modal={false}`) anchored dropdown list on **both Desktop and Mobile** containing:
  1. **Dynamic Course Categories** (`All Courses` + Admin CMS `custom_categories` + course-assigned multi-category `course.categories` / `category_ar` / `category_en`, honoring `coursesCms.show_category_filter`, performing identically to the previous category filter without touching any Admin Dashboard files).
  2. **6 Ordering Modes** (`Featured / Default`, `Most Purchased`, `Newest Added`, `Most Draw Tickets Included`, `Lowest Price First`, `Highest Price First`).
  3. **Saved / Bookmarked Quick Filter** + **Reset**.
  Clicking any option immediately displays the filtered/ordered courses and auto-closes the dropdown in 1 click.
- **Authoritative Purchase Popularity**: Course purchase counts combine each course's Admin-configured starting baseline count with real completed customer orders (`orders.status = 'completed'`, excluding unpaid, pending, or failed orders) while keeping raw `sales_base_count` untouched in Admin editing workflows.

---

## 2. Clarified Product Decisions (Locked via Owner Intake & Refinements)

1. **Single Unified Cone `<Select>` Dropdown & Deletion of Old Bar (`A1`)**: Cone/Funnel trigger sits directly beside the Search input and opens a 1-click non-modal anchored `<Select>` dropdown across all viewports (zero Vaul `Drawer` popup). The previous horizontal category pills bar and all its sliding-pill code in `CatalogClientView.tsx` are completely deleted, and all dynamic Course Categories live inside the Cone dropdown with 100% Admin Dashboard compatibility preserved.
2. **Approved Sort Options (`A2`)**: All 6 ordering options are included: `Featured / Default`, `Most Purchased`, `Newest Added`, `Most Draw Tickets Included`, `Lowest Price First`, and `Highest Price First`. (A fake `"Highest Rated"` sort is explicitly excluded because the platform does not yet collect learner star reviews).
3. **Approved Quick Filter (`A3`)**: Inside the Cone `<Select>` dropdown, include a 1-click `Saved / Bookmarked` filter item narrowing courses to those bookmarked on the device.
4. **Popularity Calculation (`A4`)**: `Most Purchased` combines the Admin's starting baseline count with real completed orders (`sales_base_count + completed_purchases_count`), keeping raw `sales_base_count` independently editable in the Admin portal without double-counting.
5. **Free-Course Pinning & Preservation (`A5`)**: Pin free courses first strictly on `Featured / Default`; rank purely by the chosen rule on the other 5 sort modes; preserve 100% of non-bar catalog sections and Admin Dashboard files.

---

## 3. Functional Requirements (`FR-391` – `FR-397`)

- **FR-391**: Provide a Cone/Funnel `<SelectTrigger>` directly inline beside the main-page catalog search input that opens a non-modal (`modal={false}`) anchored `<SelectPopover>` / `<SelectListBox>` dropdown across all viewports where clicking any item immediately applies the filter/sort and auto-closes the menu.
- **FR-392**: Delete the previous horizontal category pills bar (`catalog-category-filter-bar` + sliding pill DOM/state code) from `CatalogClientView.tsx` and render dynamic Course Categories (`All Courses` + Admin CMS `custom_categories` + multi-category `course.categories`) inside the Cone dropdown with live counts and 100% untouched Admin Dashboard compatibility.
- **FR-393**: Support 6 deterministic course ordering options (`Featured / Default`, `Most Purchased`, `Newest Added`, `Most Draw Tickets Included`, `Lowest Price First`, `Highest Price First`) with O(N) Schwartzian client-side sorting and closed allowlist validation.
- **FR-394**: Compose Category selection, `Saved / Bookmarked` quick filtering, Inline Search, Ordering, and progressive pagination (`More` / `Collapse`) simultaneously, displaying a borderless active-filter summary strip (`catalog-active-filters-bar`) with a 1-click `Reset` action and context-aware empty-state recovery.
- **FR-395**: Compute authoritative `purchase_count = sales_base_count + completed_purchases_count` (`orders.status = 'completed'`), protect public catalog queries with single-key versioned active-catalog caching (`catalog_courses_active_v{N}`), and flush cache immediately upon order fulfillment or Admin course edits.
- **FR-396**: Provide complete bilingual Arabic and English copy and bidirectional (`RTL`/`LTR`) logical CSS parity with `>= 44px` touch targets and `<bdi dir="ltr">` numeric isolation.
- **FR-397**: Preserve 100% of `Do-Not-Remove` main-page catalog sections and all Admin Dashboard category files while strictly obeying `MASTER.md` Laws 1 & 2 (zero monochrome tint soup, zero pill-bordered text badges, zero `backdrop-blur`).
