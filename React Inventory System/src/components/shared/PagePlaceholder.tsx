import { Construction } from 'lucide-react'

export function PagePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <Construction size={22} />
        </div>
        <h2 className="mt-4 text-sm font-semibold text-slate-900">{title} workspace</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          This module is ready for implementation and is connected to the InventoryPro application navigation.
        </p>
      </div>
    </div>
  )
}
