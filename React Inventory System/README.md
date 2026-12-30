# InventoryPro

InventoryPro is a frontend-only inventory management system built with React, TypeScript, Vite, Tailwind CSS, IndexedDB/Dexie, and a responsive enterprise interface.

## Import / Export Center

The Import / Export Center supports:

- CSV and JSON import with drag-and-drop upload, file preview, column mapping, validation, duplicate handling, and downloadable error reports
- IndexedDB imports for products, categories, suppliers, customers, stock movements, purchases, and sales
- Transactional stock-movement imports with duplicate protection and negative-stock checks
- Product imports that preserve current stock; stock changes are recorded only through movements
- CSV and JSON exports with data-set, column, date, category, supplier, and status filters
- Downloadable product, category, supplier, and customer CSV templates
- IndexedDB-backed import/export activity history and error-report downloads

XLSX is not enabled. Data is processed locally in the browser and is not uploaded to a server.

## Application Foundation

- Responsive collapsible sidebar and mobile navigation drawer
- Top navigation with search, notifications, profile, and theme controls
- Lazy-loaded application routes and route loading states
- Dashboard shell and feature navigation
- Application error boundary
- Zustand UI preference persistence
- Tailwind CSS design system
- Versioned Dexie/IndexedDB tables for import/export data and activity

## Project Structure

```text
src/
  app/
  components/
    layout/
    shared/
    feedback/
  db/
  features/
    dashboard/
    import-export/
  services/
  stores/
  types/
  main.tsx
  App.tsx
  index.css
```

## Installation

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite.

## Commands

```powershell
npm run dev
npm run build
npm run lint
npm run test
npm run preview
```

## Data Notice

InventoryPro stores application data locally in the browser using IndexedDB. Regular JSON backups are required because browser data removal or device failure can permanently delete records. Browser-local storage is not a security boundary and is not a backup guarantee.
