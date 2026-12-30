import {
  ArchiveRestore,
  Barcode,
  Boxes,
  ChevronLeft,
  ClipboardList,
  LayoutDashboard,
  PackagePlus,
  ReceiptIndianRupee,
  RefreshCcw,
  Settings,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  X,
  ChartNoAxesCombined,
  Download,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAppStore } from '../../stores/app.store'

const navItems = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Products', to: '/products', icon: PackagePlus },
  { label: 'Categories', to: '/categories', icon: Tags },
  { label: 'Stock Management', to: '/stock', icon: Boxes },
  { label: 'Stock Movements', to: '/movements', icon: RefreshCcw },
  { label: 'Suppliers', to: '/suppliers', icon: Truck },
  { label: 'Purchases', to: '/purchases', icon: ShoppingCart },
  { label: 'Sales', to: '/sales', icon: ReceiptIndianRupee },
  { label: 'Customers', to: '/customers', icon: Users },
  { label: 'Inventory Reports', to: '/reports', icon: ChartNoAxesCombined },
  { label: 'Barcode Management', to: '/barcode', icon: Barcode },
  { label: 'Import / Export', to: '/import-export', icon: Download },
  { label: 'Backup & Restore', to: '/backup', icon: ArchiveRestore },
  { label: 'Settings', to: '/settings', icon: Settings },
]

export function Sidebar() {
  const { sidebarCollapsed, sidebarOpen, toggleSidebar, setSidebarOpen } = useAppStore()

  return (
    <>
      {sidebarOpen && (
        <button
          className="fixed inset-0 z-40 bg-slate-950/35 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white transition-all duration-200',
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[248px]',
          sidebarOpen ? 'w-[248px] translate-x-0' : 'w-[248px] -translate-x-full lg:translate-x-0',
        ].join(' ')}
      >
        <div className="flex h-[72px] items-center border-b border-slate-100 px-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <ClipboardList size={20} />
          </div>
          {(!sidebarCollapsed || sidebarOpen) && (
            <div className="ml-3">
              <div className="text-[15px] font-bold tracking-tight text-slate-900">Inventory<span className="text-blue-600">Pro</span></div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Business OS</div>
            </div>
          )}
          <button className="ml-auto rounded-md p-1.5 text-slate-500 lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            {navItems.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  [
                    'group flex h-10 items-center rounded-lg px-3 text-[13px] font-medium transition-colors',
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950',
                    sidebarCollapsed ? 'lg:justify-center lg:px-0' : '',
                  ].join(' ')
                }
                title={sidebarCollapsed ? label : undefined}
              >
                <Icon size={18} strokeWidth={1.8} className="shrink-0" />
                {(!sidebarCollapsed || sidebarOpen) && <span className="ml-3 truncate">{label}</span>}
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="border-t border-slate-100 p-3">
          <button
            onClick={toggleSidebar}
            className="hidden h-9 w-full items-center justify-center rounded-lg text-slate-500 hover:bg-slate-50 lg:flex"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft size={18} className={sidebarCollapsed ? 'rotate-180' : ''} />
          </button>
        </div>
      </aside>
    </>
  )
}
