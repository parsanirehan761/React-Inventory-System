import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDownToLine, ArrowUpRight, CalendarClock, Database, ShieldCheck } from 'lucide-react'
import { db } from '../../db/database'
import { ActivityHistory } from './ActivityHistory'
import { ExportWorkspace } from './ExportWorkspace'
import { ImportWizard } from './ImportWizard'
import { TemplateDownloads } from './TemplateDownloads'

function dateLabel(value?: string) {
  return value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Never'
}

export default function ImportExportPage() {
  const activities = useLiveQuery(() => db.importExportActivities.orderBy('createdAt').reverse().toArray(), []) ?? []
  const imports = activities.filter((item) => item.operation === 'import')
  const exports = activities.filter((item) => item.operation === 'export')
  const stats = [
    { label: 'Total imported records', value: imports.reduce((sum, item) => sum + item.successfulRecords + item.updatedRecords, 0).toLocaleString(), icon: ArrowDownToLine, tone: 'text-blue-600 bg-blue-50' },
    { label: 'Total exported records', value: exports.reduce((sum, item) => sum + item.successfulRecords, 0).toLocaleString(), icon: ArrowUpRight, tone: 'text-violet-600 bg-violet-50' },
    { label: 'Last import', value: dateLabel(imports[0]?.createdAt), icon: CalendarClock, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Last export', value: dateLabel(exports[0]?.createdAt), icon: Database, tone: 'text-amber-600 bg-amber-50' },
  ]

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-blue-700"><Database size={14} /> Data management</div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Import &amp; Export Center</h1>
            <p className="mt-1 text-sm text-slate-500">Manage, transfer and validate your business data.</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700"><ShieldCheck size={14} /> Private · Stored on this device</div>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="flex min-h-[88px] items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon size={18} /></div>
            <div className="min-w-0"><p className="text-[11px] font-medium text-slate-500">{label}</p><p className="mt-1 truncate text-sm font-bold text-slate-900" title={value}>{value}</p></div>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-5 2xl:grid-cols-2">
        <ImportWizard />
        <ExportWorkspace />
      </div>

      <div className="mt-5">
        <TemplateDownloads />
      </div>
      <div className="mt-5">
        <ActivityHistory />
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
        <ShieldCheck className="mt-0.5 shrink-0 text-amber-700" size={17} />
        <p className="text-xs leading-5 text-amber-900"><span className="font-semibold">Local data reminder:</span> Imports and exports use IndexedDB in this browser; files are not sent to a server. Export regular backups because browser data removal or device failure may permanently delete local records.</p>
      </div>
    </div>
  )
}
