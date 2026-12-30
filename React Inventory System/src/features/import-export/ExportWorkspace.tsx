import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Archive, ArrowDownToLine, CalendarDays, ChevronDown, FileJson2, FileSpreadsheet, Filter, Package, RefreshCw, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '../../db/database'
import {
  createExportBlob,
  displayName,
  downloadBlob,
  getExportRecords,
  recordActivity,
} from '../../services/import-export.service'
import type { DataType } from '../../types/inventory'

type ExportType = DataType | 'complete-report'
const exportTypes: ExportType[] = ['products', 'categories', 'suppliers', 'customers', 'movements', 'purchases', 'sales', 'complete-report']
const panelClass = 'rounded-xl border border-slate-200 bg-white shadow-sm'
const buttonPrimary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50'
const buttonSecondary = 'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'

function formatColumn(key: string) {
  return key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase())
}

export function ExportWorkspace() {
  const [type, setType] = useState<ExportType>('products')
  const [refreshKey, setRefreshKey] = useState(0)
  const [format, setFormat] = useState<'csv' | 'json'>('csv')
  const [scope, setScope] = useState<'all' | 'filtered'>('all')
  const [categoryId, setCategoryId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [status, setStatus] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [selectedColumns, setSelectedColumns] = useState<string[] | null>(null)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const categories = useLiveQuery(() => db.categories.toArray(), []) ?? []
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? []

  const liveRecords = useLiveQuery(
    () => getExportRecords(type).catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : 'Could not load export records.')
      return []
    }),
    [type, refreshKey],
  )
  const records = liveRecords ?? []
  const loading = liveRecords === undefined

  const availableColumns = useMemo(() => [...new Set(records.flatMap((record) => Object.keys(record)))].filter((key) => key !== '__identity'), [records])
  const filteredRecords = useMemo(() => records.filter((record) => {
    if (categoryId && record.categoryId !== categoryId) return false
    if (supplierId && record.supplierId !== supplierId) return false
    if (status && String(record.status ?? '') !== status) return false
    const recordDate = String(record.date ?? record.createdAt ?? '').slice(0, 10)
    if (fromDate && recordDate && recordDate < fromDate) return false
    if (toDate && recordDate && recordDate > toDate) return false
    if ((fromDate || toDate) && !recordDate) return false
    return true
  }), [records, categoryId, supplierId, status, fromDate, toDate])
  const rowsToExport = scope === 'filtered' ? filteredRecords : records

  const changeType = (next: ExportType) => {
    setType(next)
    setSelectedColumns(null)
    setCategoryId('')
    setSupplierId('')
    setStatus('')
    setFromDate('')
    setToDate('')
  }

  const runExport = async () => {
    setExporting(true)
    try {
      const blob = createExportBlob(rowsToExport, format, selectedColumns ?? availableColumns)
      const fileName = `inventorypro-${type}-${new Date().toISOString().slice(0, 10)}.${format}`
      downloadBlob(blob, fileName)
      try {
        await recordActivity({
          operation: 'export',
          dataType: type,
          fileName,
          totalRecords: rowsToExport.length,
          successfulRecords: rowsToExport.length,
          updatedRecords: 0,
          skippedRecords: 0,
          failedRecords: 0,
          status: 'Completed',
        })
      } catch {
        toast.error('The export downloaded, but its activity record could not be saved.')
        return
      }
      toast.success(`${rowsToExport.length.toLocaleString()} ${displayName(type).toLowerCase()} exported`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The export could not be completed.')
      try {
        await recordActivity({
          operation: 'export',
          dataType: type,
          fileName: `inventorypro-${type}.${format}`,
          totalRecords: rowsToExport.length,
          successfulRecords: 0,
          updatedRecords: 0,
          skippedRecords: 0,
          failedRecords: rowsToExport.length,
          status: 'Failed',
        })
      } catch {
        toast.error('The export failed and its activity record could not be saved.')
      }
    } finally {
      setExporting(false)
    }
  }

  const toggleColumn = (column: string) => setSelectedColumns((current) => {
    const selected = current ?? availableColumns
    return selected.includes(column) ? selected.filter((item) => item !== column) : [...selected, column]
  })

  return (
    <section className={`${panelClass} overflow-hidden`}>
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4 md:px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><ArrowDownToLine size={19} /></div>
        <div><h2 className="text-base font-semibold text-slate-900">Export data</h2><p className="mt-0.5 text-xs text-slate-500">Build an export for any local data set</p></div>
        <button onClick={() => setRefreshKey((value) => value + 1)} className={`${buttonSecondary} ml-auto !px-3 !py-2`} aria-label="Refresh export records"><RefreshCw size={15} /></button>
      </div>

      <div className="space-y-5 p-5 md:p-6">
        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-700">Choose data to export</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {exportTypes.map((option) => (
              <button key={option} onClick={() => changeType(option)} className={`flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${type === option ? 'border-blue-300 bg-blue-50 text-blue-700 ring-2 ring-blue-100' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                <Package size={15} className="shrink-0" /> <span className="truncate">{displayName(option)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-3 flex items-center gap-2"><Filter size={15} className="text-slate-500" /><h3 className="text-xs font-semibold text-slate-800">Filter records</h3></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-[11px] font-medium text-slate-600">From date<input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700" /></label>
            <label className="text-[11px] font-medium text-slate-600">To date<input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700" /></label>
            <label className="text-[11px] font-medium text-slate-600">Category<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"><option value="">All categories</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="text-[11px] font-medium text-slate-600">Supplier<select value={supplierId} onChange={(event) => setSupplierId(event.target.value)} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"><option value="">All suppliers</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="text-[11px] font-medium text-slate-600">Product status<select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"><option value="">All statuses</option><option value="active">Active</option><option value="archived">Archived</option></select></label>
            <label className="text-[11px] font-medium text-slate-600">Export scope<select value={scope} onChange={(event) => setScope(event.target.value as 'all' | 'filtered')} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"><option value="all">All records</option><option value="filtered">Filtered records only</option></select></label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50/50 p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm"><CalendarDays size={17} /></div>
            <div><p className="text-xs font-semibold text-slate-800">Export summary</p><p className="mt-0.5 text-[11px] text-slate-500">{loading ? 'Loading local records…' : `${displayName(type)} · ${rowsToExport.length.toLocaleString()} records${scope === 'filtered' && rowsToExport.length !== records.length ? ` (${records.length - rowsToExport.length} filtered out)` : ''}`}</p></div>
          </div>
          <button onClick={() => setColumnsOpen((value) => !value)} disabled={!availableColumns.length} className={`${buttonSecondary} !px-3 !py-2`}><SlidersHorizontal size={15} /> Columns <ChevronDown size={14} className={columnsOpen ? 'rotate-180' : ''} /></button>
        </div>

        {columnsOpen && (
          <div className="rounded-lg border border-slate-200 p-3">
            <div className="mb-2 flex items-center justify-between"><p className="text-xs font-semibold text-slate-700">Columns included</p><button className="text-[11px] font-semibold text-blue-700" onClick={() => setSelectedColumns(selectedColumns === null || selectedColumns.length === availableColumns.length ? [] : null)}>{selectedColumns === null || selectedColumns.length === availableColumns.length ? 'Clear selection' : 'Select all'}</button></div>
            <p className="mb-2 text-[10px] text-slate-500">No selection exports every available column.</p>
            <div className="flex flex-wrap gap-2">{availableColumns.map((column) => <label key={column} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2 py-1.5 text-[11px] text-slate-600"><input type="checkbox" checked={selectedColumns === null || selectedColumns.includes(column)} onChange={() => toggleColumn(column)} className="accent-blue-600" />{formatColumn(column)}</label>)}</div>
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center gap-2"><FileSpreadsheet size={15} className="text-slate-500" /><h3 className="text-xs font-semibold text-slate-800">Download format</h3></div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setFormat('csv')} className={`${format === 'csv' ? buttonPrimary : buttonSecondary} !py-2`}><FileSpreadsheet size={16} /> CSV</button>
            <button onClick={() => setFormat('json')} className={`${format === 'json' ? buttonPrimary : buttonSecondary} !py-2`}><FileJson2 size={16} /> JSON</button>
            <button onClick={runExport} disabled={loading || exporting || !rowsToExport.length || selectedColumns?.length === 0} className={`${buttonPrimary} ml-auto`}>{exporting ? 'Preparing…' : <><Archive size={16} /> Export {format.toUpperCase()}</>}</button>
          </div>
          <p className="mt-2 text-[10px] text-slate-400">Files are generated in your browser. XLSX is not enabled in this installation.</p>
        </div>
      </div>
    </section>
  )
}
