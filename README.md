# 📦 InventoryPro – Business Inventory Management System

<p align="center">
  <img src="https://img.shields.io/badge/React-2026-blue?logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-blue?logo=typescript" />
  <img src="https://img.shields.io/badge/Vite-Fast-purple?logo=vite" />
  <img src="https://img.shields.io/badge/TailwindCSS-Styling-38B2AC?logo=tailwindcss" />
  <img src="https://img.shields.io/badge/Database-IndexedDB-orange" />
  <img src="https://img.shields.io/badge/Architecture-Frontend%20Only-success" />
</p>

<p align="center">
  <b>A Modern, Offline-First Inventory Management System for Businesses.</b>
</p>

<p align="center">
  Manage products, track stock, monitor inventory, handle purchases and sales, and analyze business operations through one professional dashboard.
</p>

---

## 🚀 Overview

**InventoryPro** is a modern inventory and business management application designed for retail shops, warehouses, wholesalers, grocery stores, and small businesses.

It provides a centralized workspace to manage products, monitor stock levels, track inventory movements, organize suppliers, manage purchases and sales, and generate business reports.

Built using React and TypeScript, InventoryPro follows a frontend-only architecture with IndexedDB and Dexie.js for persistent local data storage.

The application is designed to work offline after its application assets have been cached and provides an installable Progressive Web App experience.

## ✨ Key Features

### 📊 Dashboard
- Business overview and inventory statistics.
- Total products and stock units.
- Inventory valuation.
- Low-stock and out-of-stock alerts.
- Inventory analytics and charts.
- Recent stock movement activity.

### 📦 Product Management
- Add, edit, view, and archive products.
- Product SKU and barcode management.
- Product categories and supplier association.
- Purchase and selling price management.
- Stock-level monitoring.
- Product search, filtering, and sorting.

### 🔄 Stock Management
- Stock-in operations.
- Stock-out operations.
- Stock adjustments.
- Automatic stock calculations.
- Complete stock movement history.
- Negative stock prevention.

### 🏷️ Category Management
- Create and manage product categories.
- Organize inventory by category.
- Category-based filtering.
- Product count tracking.

### 🚚 Supplier Management
- Manage supplier information.
- Contact and business details.
- Supplier product associations.
- Supplier purchase history.

### 🛒 Purchase Management
- Create purchase records.
- Manage purchase items.
- Automatic purchase calculations.
- Supplier-based purchase tracking.
- Purchase history.

### 💰 Sales Management
- Create sales transactions.
- Manage customers and products.
- Automatic inventory deduction.
- Sales calculations.
- Invoice generation and printing.

### 👥 Customer Management
- Customer profiles.
- Contact information.
- Customer purchase history.
- Customer record management.

### 📈 Inventory Reports
- Current stock reports.
- Inventory valuation reports.
- Low-stock reports.
- Stock movement reports.
- Purchase and sales analytics.
- Business performance insights.

### 📥 Import & Export
- Import product and business data.
- CSV and JSON data support.
- Export inventory records.
- Data validation.
- Duplicate record handling.
- Import activity history.

### 🗄️ Backup & Restore
- Local database backup.
- JSON data export.
- Database restoration.
- Data validation.
- Local data management.

### 📱 PWA & Offline Support
- Installable web application.
- Offline application access after caching.
- Browser-based persistent data storage.
- Responsive desktop, tablet, and mobile layouts.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS | UI styling |
| shadcn/ui | Reusable UI components |
| Lucide React | Icons |
| Zustand | State management |
| React Router | Application navigation |
| Dexie.js | IndexedDB database management |
| React Hook Form | Form management |
| Zod | Data validation |
| TanStack Table | Data tables |
| Recharts | Analytics and charts |
| PapaParse | CSV processing |
| Vitest | Testing |
| Vite PWA | Progressive Web App support |

---

## 🏗️ Project Architecture

```text
InventoryPro/
│
├── public/
│
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers.tsx
│   │
│   ├── components/
│   │   ├── layout/
│   │   ├── ui/
│   │   └── shared/
│   │
│   ├── db/
│   │   ├── database.ts
│   │   ├── schema.ts
│   │   └── migrations.ts
│   │
│   ├── features/
│   │   ├── dashboard/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── stock/
│   │   ├── movements/
│   │   ├── suppliers/
│   │   ├── purchases/
│   │   ├── sales/
│   │   ├── customers/
│   │   ├── reports/
│   │   ├── barcode/
│   │   ├── backup/
│   │   └── settings/
│   │
│   ├── services/
│   ├── stores/
│   ├── hooks/
│   ├── schemas/
│   ├── types/
│   ├── utils/
│   └── main.tsx
│
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## ⚙️ Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/parsanirehan761/InventoryPro.git
```

### 2. Navigate to the project

```bash
cd InventoryPro
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start development server

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
```

### 6. Preview production build

```bash
npm run preview
```

---

## 💾 Data Storage Architecture

InventoryPro uses **IndexedDB with Dexie.js** to store business data directly in the browser.

Key characteristics:

- No backend server required.
- No cloud database required.
- Persistent browser-based storage.
- Offline-first application architecture.
- Database schema versioning.
- Transaction-based inventory updates.

**Important:** Data is stored locally on the browser and device. Clearing browser data, losing the device, or storage failures can result in data loss. Users should regularly export backups.

This architecture is intended for single-device usage and does not provide multi-device synchronization or server-enforced authentication.

---

## 🎯 Project Goals

The primary goals of InventoryPro are:

- Simplify inventory management for small businesses.
- Improve stock tracking accuracy.
- Reduce manual inventory operations.
- Provide clear business analytics.
- Enable offline inventory management.
- Build a scalable and maintainable React application.

---

## 🔮 Future Enhancements

- Advanced GST invoice management.
- Multi-warehouse inventory.
- Batch and expiry tracking.
- Advanced barcode scanning.
- Inventory forecasting.
- AI-powered stock recommendations.
- Multi-user access with backend integration.
- Cloud synchronization.
- Advanced business analytics.

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a Pull Request.

---

## 👨‍💻 Developer

**Rehan Parsani**

Software Developer | Frontend & Full-Stack Engineer

- GitHub: [@parsanirehan761](https://github.com/parsanirehan761)
- LinkedIn: [Rehan Parsani](https://www.linkedin.com/in/rehan-parsani-206166453/)

---

## 📄 License

This project is licensed under the MIT License. See the LICENSE file for details.

---

<p align="center">
  <b>InventoryPro — Simplifying Inventory. Empowering Businesses.</b>
</p>

<p align="center">
  Built with ❤️ using React, TypeScript, and modern web technologies.
</p>
