# KNZiN Reference Archive

## Vocational Course & Curriculum Reference Corpus

This directory houses the version-controlled reference archive of KNZiN's original vocational curricula and course examples.

### Files
- [`course-curriculum-examples.json`](./course-curriculum-examples.json): Complete machine-readable archive of all 8 original vocational course curricula (45 modular training parts) with bilingual metadata (Arabic and English), learning outcomes, syllabi, durations, cover image references, and sample pricing structures.

### Architectural & Runtime Isolation Boundary
- **Reference-Only:** This data is strictly for curriculum authoring reference, documentation, and historical preservation.
- **No Runtime Imports:** It must **never** be imported, bundled, rendered, or used as fallback content in any public frontend page, component, server action, API route, or production seeder.
- **No Recovery Mechanism:** This reference archive does **not** replace live production database backups. If a live course is hard deleted from the database, it cannot be recovered from this file.

### Curricula Included (8 Courses, 45 Modular Parts)
1. **Auto Detailing & Nano-Ceramic Protection** (`auto-detailing` - 6 parts)
2. **Smartphone Hardware Repair & Micro-soldering** (`phone-repair` - 6 parts)
3. **Solar PV & Hybrid Inverter Systems** (`solar-installation` - 8 parts)
4. **Brand Identity, UI/UX & Freelancing** (`freelance-design` - 6 parts)
5. **Inverter HVAC & Refrigeration Maintenance** (`hvac-refrigeration` - 5 parts)
6. **CCTV & Smart Security Installation** (`cctv-smart-security` - 4 parts)
7. **Modern Barbering, Fading & Salon Management** (`barber-styling` - 6 parts)
8. **Specialty Coffee Brewing & Barista Craft** (`specialty-coffee-barista` - 4 parts)
