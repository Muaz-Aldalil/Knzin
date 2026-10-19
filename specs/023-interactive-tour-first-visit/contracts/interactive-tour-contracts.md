# Phase 1 Technical Contracts: `023-interactive-tour-first-visit`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/plan.md)  
**Date**: 2026-10-18

---

## 1. `HowItWorksModal.tsx` Footer Contract

```tsx
<div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-border-subtle">
  <Button
    type="button"
    variant="outline"
    onClick={() => onOpenChange(false)}
    className="w-full sm:w-auto min-h-11 rounded-xl font-bold px-6"
  >
    {isAr ? 'إغلاق' : 'Close'}
  </Button>
</div>
```

- **Forbidden in `HowItWorksModal.tsx`**:
  - `data-testid="how-it-works-start-tour"`
  - `startTour(`
  - `بدء الجولة التفاعلية على الموقع` / `Start Interactive Tour on Site`
