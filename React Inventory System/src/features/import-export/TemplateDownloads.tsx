import { useState } from 'react'
import { ArrowDownToLine, FileDown, FileSpreadsheet, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { downloadBlob, generateImportTemplate } from '../../services/import-export.service'

const templates = ['products', 'categories', 'suppliers', 'customers'] as const

export function TemplateDownloads() {
  const [downloading, setDownloading] = useState<string>()
  const download = async (type: typeof templates[number]) => {
    setDownloading(type)
    try {
      const blob = await generateImportTemplate(type)
      downloadBlob(blob, `inventorypro-${type}-template.csv`)
      toast.success(`${type[0]?.toUpperCase()}${type.slice(1)} template downloaded`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Template could not be generated.')
    } finally {
      setDownloading(undefined)
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><FileDown size={19} /></div>
        <div><h2 className="text-base font-semibold text-slate-900">Import templates</h2><p className="mt-0.5 text-xs text-slate-500">Start with columns that match the InventoryPro import fields</p></div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {templates.map((type) => (
          <div key={type} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-3">
            <div className="flex min-w-0 items-center gap-2"><FileSpreadsheet className="shrink-0 text-emerald-600" size={16} /><span className="truncate text-xs font-semibold capitalize text-slate-700">{type}</span></div>
            <button onClick={() => void download(type)} disabled={Boolean(downloading)} className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50" aria-label={`Download ${type} template`}>
              {downloading === type ? <LoaderCircle className="animate-spin" size={13} /> : <ArrowDownToLine size={13} />} Download
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
