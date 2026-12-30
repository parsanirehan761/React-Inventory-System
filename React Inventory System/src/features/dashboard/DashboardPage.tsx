import {
  Boxes,
  CircleDollarSign,
  PackageCheck,
  PackageMinus,
  PackageX,
  ShoppingBag,
  Tags,
  Truck,
} from 'lucide-react'

const kpis = [
  { label: 'Total Products', value: '0', icon: PackageCheck, tone: 'blue' },
  { label: 'Categories', value: '0', icon: Tags, tone: 'violet' },
  { label: 'Stock Units', value: '0', icon: Boxes, tone: 'cyan' },
  { label: 'Inventory Value', value: '₹0', icon: CircleDollarSign, tone: 'emerald' },
  { label: 'Low Stock', value: '0', icon: PackageMinus, tone: 'amber' },
  { label: 'Out of Stock', value: '0', icon: PackageX, tone: 'red' },
  { label: 'Suppliers', value: '0', icon: Truck, tone: 'indigo' },
  { label: 'Total Sales', value: '₹0', icon: ShoppingBag, tone: 'pink' },
]

const toneClasses: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-600',
  violet: 'bg-violet-50 text-violet-600',
  cyan: 'bg-cyan-50 text-cyan-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-red-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  pink: 'bg-pink-50 text-pink-600',
}

function DashboardPage() {
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Overview of your inventory workspace</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500">
          Data updates automatically
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{value}</p>
              </div>
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
                <Icon size={18} strokeWidth={1.8} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Inventory Overview</h2>
              <p className="mt-1 text-xs text-slate-400">Stock activity will appear here</p>
            </div>
          </div>
          <div className="mt-5 flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60">
            <p className="text-sm text-slate-400">No stock activity recorded</p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Inventory Health</h2>
          <p className="mt-1 text-xs text-slate-400">Calculated from product stock levels</p>
          <div className="mt-5 space-y-3">
            {['Healthy', 'Low stock', 'Out of stock'].map((label, index) => (
              <div key={label} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-3">
                <span className="text-xs font-medium text-slate-600">{label}</span>
                <span className="text-sm font-bold text-slate-900">{index === 0 ? '0' : '0'}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

export default DashboardPage
