import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { PagePlaceholder } from '../components/shared/PagePlaceholder'

const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'))
const ImportExportPage = lazy(() => import('../features/import-export/ImportExportPage'))

function PageLoader() {
  return (
    <div className="animate-pulse">
      <div className="h-7 w-40 rounded bg-slate-200" />
      <div className="mt-2 h-4 w-64 rounded bg-slate-100" />
      <div className="mt-6 h-64 rounded-xl border border-slate-200 bg-white" />
    </div>
  )
}

const featurePages = [
  ['products', 'Products', 'Create, search, filter and manage your product catalog'],
  ['categories', 'Categories', 'Organize products into a clear category structure'],
  ['stock', 'Stock Management', 'Record stock in, stock out and inventory adjustments'],
  ['movements', 'Stock Movements', 'Review immutable inventory movement history'],
  ['suppliers', 'Suppliers', 'Manage supplier records and purchase relationships'],
  ['purchases', 'Purchases', 'Create purchase orders and receive inventory'],
  ['sales', 'Sales', 'Create sales, invoices and payment records'],
  ['customers', 'Customers', 'Maintain customer records and sales history'],
  ['reports', 'Inventory Reports', 'Analyze inventory, purchases, sales and valuation'],
  ['barcode', 'Barcode Management', 'Generate, print and scan product barcodes'],
  ['import-export', 'Import / Export', 'Move validated business data in and out of InventoryPro'],
  ['backup', 'Backup & Restore', 'Export or restore a complete local database backup'],
  ['settings', 'Settings', 'Configure business, inventory and appearance preferences'],
] as const

export function AppRouter() {
  return (
    <Suspense fallback={<AppLayout><PageLoader /></AppLayout>}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          {featurePages.map(([path, title, description]) => (
            <Route
              key={path}
              path={path}
              element={path === 'import-export' ? <ImportExportPage /> : <PagePlaceholder title={title} description={description} />}
            />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
