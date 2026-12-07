# Futura — Pixelated Minimalist Wedding Planner PWA

Futura is an offline-first Progressive Web App for planning your wedding with a clean, pixelated minimalist aesthetic.

## Features

- **Guided Pre-Dashboard Setup**: Before opening the main view, couples personalize their names, wedding date & ceremony time, location, currency & budget cap, pixel backdrop scene (`Sunset Shore`, `Starlight Garden`, `Sakura Dusk`, `Ivory Terrace`), pixel couple attire/hair, starter checklist packs, and optional first deposit & vendor.
- **Home Dashboard**:
  - Dusk-gradient hero card with live countdown (`days to go`) and custom crisp SVG pixel-art couple scene.
  - **Needs your attention**: Surfaces vendors awaiting response, overdue or due-soon tasks, and budget alerts automatically.
  - **Checklist & Budget** summary cards with pixelated segmented progress bars.
  - **Upcoming events** preview linked straight to Calendar.
- **Full 5-Tab Planner**:
  - **Home** — Wedding overview & countdown.
  - **Checklist** — Categorized wedding tasks with priorities, due dates, filters, and completion tracking.
  - **Calendar** — Interactive monthly calendar with D-Day highlight, jump-to-D-Day button, and event scheduling.
  - **Budget** — Total cap tracker, Paid/Deposit/Planned expense logs, and multi-currency formatting (`RM`, `Rp`, `$`, `S$`, `€`, `£`, `¥`).
  - **Vendors** — Vendor pipeline (`Awaiting response`, `Shortlisted`, `Booked`, `Paid in full`) with automatic PII masking on contact details.
- **Offline PWA & Local Backup**: Installable with Workbox precaching, local `localStorage` persistence, and validated JSON export/import backup in Settings.

## Commands

```bash
npm install
npm run icons     # Generate crisp pixel-art PWA icons
npm run dev       # Start dev server on http://127.0.0.1:5176
npm test          # Run Vitest unit & UI tests
npm run build     # Type-check and build production PWA bundle
npm run preview   # Preview production build on http://127.0.0.1:4176
```
