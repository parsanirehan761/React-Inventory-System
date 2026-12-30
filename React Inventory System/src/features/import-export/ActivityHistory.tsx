import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDownToLine, ArrowUpRight, CircleCheck, CircleX, Clock3, Eye, FileText, History, X } from 'lucide-react'
import { db } from '../../db/database'
import { downloadBlob, displayName } from '../../services/import-export.service'
import type { ImportExportActivity } from '../../types/inventory'

function dateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export function ActivityHistory() {
  const activities = useLiveQuery(() => db.importExportActivities.orderBy('createdAt').reverse().toArray(), []) ?? []
  const [selected, setSelected] = useState<ImportExportActivity>()

  const downloadErrors = (activity: ImportExportActivity) => {
    if (!activity.errorRows) return
    downloadBlob(new Blob([activity.errorRows], { type: 'text/csv;charset=utf-8' }), `${activity.fileName.replace(/\.[^.]+$/, '')}-errors.csv`)
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 md:px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><History size={19} /></div>
        <div><h2 className="text-base font-semibold text-slate-900">Activity history</h2><p className="mt-0.5 text-xs text-slate-500">Recent import and export operations on this device</p></div>
        <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{activities.length} records</span>
      </div>
      {activities.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <Clock3 className="mx-auto text-slate-300" size={25} />
          <p className="mt-3 text-sm font-semibold text-slate-700">No activity yet</p>
          <p className="mt-1 text-xs text-slate-500">Completed imports and exports will be listed here.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                {['Activity ID', 'Operation', 'Data type', 'File name', 'Total', 'Successful', 'Failed', 'Date & time', 'Status', 'Actions'].map((heading) => <th key={heading} className="whitespace-nowrap px-4 py-3 font-semibold">{heading}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activities.map((activity) => (
                <tr key={activity.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-[10px] text-slate-500">{activity.id.slice(0, 8)}</td>
                  <td className="px-4 py-3"><span className={`inline-flex items-center gap-1.5 font-semibold ${activity.operation === 'import' ? 'text-blue-700' : 'text-violet-700'}`}>{activity.operation === 'import' ? <ArrowDownToLine size={13} /> : <ArrowUpRight size={13} />}{activity.operation}</span></td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{displayName(activity.dataType)}</td>
                  <td className="max-w-[180px] truncate px-4 py-3 text-slate-600" title={activity.fileName}>{activity.fileName}</td>
                  <td className="px-4 py-3 text-slate-600">{activity.totalRecords}</td>
                  <td className="px-4 py-3 font-medium text-emerald-700">{activity.successfulRecords + activity.updatedRecords}</td>
                  <td className="px-4 py-3 font-medium text-red-600">{activity.failedRecords}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500">{dateTime(activity.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${activity.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : activity.status === 'Failed' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                      {activity.status === 'Completed' ? <CircleCheck size={12} /> : <CircleX size={12} />}{activity.status}
                    </span>
                  </td>
                  <td className="px-4 py-3"><div className="flex items-center gap-1">
                    <button onClick={() => setSelected(activity)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700" aria-label={`View ${activity.fileName} details`}><Eye size={15} /></button>
                    {activity.errorRows && <button onClick={() => downloadErrors(activity)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700" aria-label="Download error report"><ArrowDownToLine size={15} /></button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(undefined) }}>
          <div role="dialog" aria-modal="true" aria-labelledby="activity-dialog-title" className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between"><div><h3 id="activity-dialog-title" className="text-base font-semibold text-slate-900">Activity details</h3><p className="mt-1 text-xs text-slate-500">{selected.id}</p></div><button onClick={() => setSelected(undefined)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Close details"><X size={18} /></button></div>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              {[
                ['Operation', selected.operation], ['Data type', displayName(selected.dataType)], ['File', selected.fileName], ['Status', selected.status],
                ['Total records', selected.totalRecords], ['Imported / exported', selected.successfulRecords], ['Updated', selected.updatedRecords], ['Skipped', selected.skippedRecords], ['Failed', selected.failedRecords], ['Date & time', dateTime(selected.createdAt)],
              ].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-slate-50 p-3"><dt className="text-[10px] font-medium uppercase text-slate-400">{label}</dt><dd className="mt-1 break-words text-xs font-semibold text-slate-800">{value}</dd></div>)}
            </dl>
            {selected.errorRows && <button onClick={() => downloadErrors(selected)} className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><FileText size={15} /> Download error report</button>}
          </div>
        </div>
      )}
    </section>
  )
}
