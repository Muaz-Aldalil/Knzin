# 03 — Application Flow & 5-State UI Matrix: Make the Interactive Tour First-Visit Only (`023-interactive-tour-first-visit`)

## 1. First-Visit vs. Returning Visitor Tour & Modal Flow

```mermaid
flowchart TD
    Visit["Visitor Lands on /[locale]"] --> CheckLS{"Is knzin_public_tour_v1 in localStorage?"}
    CheckLS -- "No (First-Time Visitor)" --> AutoStart["TourProvider Automatically Starts Interactive Tour (800ms)"]
    AutoStart --> TourActions["Visitor Steps Through Tour (Next / Prev) or Dismisses"]
    TourActions --> PersistDone["TourProvider Sets knzin_public_tour_v1 = 'true'"]
    CheckLS -- "Yes (Returning Visitor)" --> NoAutoReplay["Interactive Tour Does Not Replay Automatically"]
    PersistDone --> OpenHowItWorks["User Opens 'How KNZiN Works' Modal (HowItWorksModal.tsx)"]
    NoAutoReplay --> OpenHowItWorks
    OpenHowItWorks --> ModalView["Displays 3 Explanatory Steps + Close Button ONLY (No 'Start Interactive Tour' Button)"]
    ModalView --> CloseModal["Click Close Button -> Modal Closes Cleanly"]
```

---

## 2. Sequence Diagram: First-Visit Tour & `HowItWorksModal` Interaction

```mermaid
sequenceDiagram
    actor V as First-Time / Returning Visitor
    participant TP as TourProvider.tsx
    participant LS as window.localStorage
    participant TO as TourSpotlightOverlay.tsx
    participant HM as HowItWorksModal.tsx

    V->>TP: Loads /ar for the first time
    TP->>LS: getItem('knzin_public_tour_v1') -> null
    TP->>TO: Starts 'visitor' interactive tour
    V->>TO: Completes or dismisses tour
    TO->>LS: setItem('knzin_public_tour_v1', 'true')
    V->>HM: Opens "How KNZiN Works" pop-up
    HM-->>V: Shows 3 steps + Close button (Zero 'Start Interactive Tour' button)
    V->>HM: Clicks Close button -> () => onOpenChange(false)()
```

---

## 3. Comprehensive 5-State UI Matrix (`Idle`, `Loading`, `Success`, `Error`, `Empty`)

| Surface / Component | `Idle` State | `Loading` State | `Success` State | `Error` State | `Empty` State |
|---|---|---|---|---|---|
| **1. First-Visit Tour Controller (`TourProvider.tsx`)** | Returning visitors (`knzin_public_tour_v1 === 'true'`) browse with zero tour overlay. | On first visit (`!mounted`), waits for client hydration + `800ms` settle timer before measuring spotlight targets. | Automatically opens `TourSpotlightOverlay` on step `0` (`currentStep = 0`) for first-time visitors; persists `'true'` on completion/dismissal. | If `window.localStorage` throws (e.g., restricted private iframe), catches `try/catch` gracefully without crashing the page. | When `activeTour === null`, `TourSpotlightOverlay` returns `null` with zero DOM footprint. |
| **2. Interactive Tour Overlay (`TourSpotlightOverlay.tsx`)** | Displays active step card (`1..5`), spotlight cutout around target element, step progress dots, and `Next` / `Prev` / `Skip` buttons. | Smoothly scrolls target element into view (`scrollIntoView({ behavior: 'smooth', block: 'center' })`) during step transition. | Clicking final step `Finish` (`إنهاء`) or `Skip` (`تخطي`) calls `finishTour()` / `dismissTour()`, persists completion, and unmounts overlay. | If a step's `targetSelector` is not currently present in the DOM, falls back to centered modal card positioning (`rect = null`) so the tour remains completable. | When `steps.length === 0` or `activeTour === null`, renders `null`. |
| **3. How KNZiN Works Pop-Up (`HowItWorksModal.tsx`)** | Closed (`isHowItWorksOpen === false`) until triggered from `HeaderHUD` or `MobileNavSheet`. | Opens immediately via Radix `Dialog` with zero network dependency. | Displays header badge, title, subtitle, 3 explanatory step cards, and the single **Close** (`إغلاق` / `Close`) button in the footer (with zero **Start Interactive Tour** button). | Pressing `Escape` or clicking the backdrop calls `() => onOpenChange(false)()` reliably. | No empty state applicable; the 3 localized explanatory steps are statically defined in `HowItWorksModal.tsx`. |
