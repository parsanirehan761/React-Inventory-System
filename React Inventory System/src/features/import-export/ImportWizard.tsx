import { useMemo, useState } from 'react'
import { AlertCircle, ArrowDownToLine, ArrowLeft, ArrowRight, Check, CheckCircle2, CircleAlert, FileJson2, FileSpreadsheet, FileText, LoaderCircle, Trash2, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  createErrorReport,
  displayName,
  downloadBlob,
  importFields,
  importValidatedRecords,
  parseImportFile,
  recordActivity,
  suggestColumnMapping,
  validateImportRows,
  type ImportResult,
  type ParsedImportFile,
  type ValidatedImportRow,
} from '../../services/import-export.service'
import type { DataType } from '../../types/inventory'

const types: DataType[] = ['products', 'categories', 'suppliers', 'customers', 'movements']
const steps = ['Data type', 'Preview', 'Map columns', 'Validate', 'Options', 'Import']
const panelClass = 'rounded-xl border border-slate-200 bg-white shadow-sm'
const buttonPrimary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50'
const buttonSecondary = 'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'

export function ImportWizard() {
  const [file, setFile] = useState<File>()
  const [parsed, setParsed] = useState<ParsedImportFile>()
  const [dataType, setDataType] = useState<DataType>('products')
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [validated, setValidated] = useState<ValidatedImportRow[]>()
  const [step, setStep] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const [updateExisting, setUpdateExisting] = useState(false)
  const [onlyValid, setOnlyValid] = useState(true)
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<ImportResult>()
  const [reportBlob, setReportBlob] = useState<Blob>()

  const validCount = validated?.filter((row) => !row.errors.some((error) => !error.startsWith('Duplicate')) && !row.duplicate).length ?? 0
  const invalidCount = validated?.filter((row) => row.errors.some((error) => !error.startsWith('Duplicate'))).length ?? 0
  const duplicateCount = validated?.filter((row) => row.duplicate).length ?? 0

  const previewHeaders = useMemo(() => parsed?.headers.slice(0, 6) ?? [], [parsed])

  const loadFile = async (selected: File) => {
    setReading(true)
    try {
      const next = await parseImportFile(selected)
      setFile(selected)
      setParsed(next)
      setMapping(suggestColumnMapping(dataType, next.headers))
      setValidated(undefined)
      setResult(undefined)
      setReportBlob(undefined)
      setStep(0)
      toast.success(`${selected.name} is ready to import`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not read the selected file.')
    } finally {
      setReading(false)
    }
  }

  const selectType = (type: DataType) => {
    setDataType(type)
    if (parsed) setMapping(suggestColumnMapping(type, parsed.headers))
    setValidated(undefined)
  }

  const runValidation = async () => {
    if (!parsed) return
    try {
      const missingRequired = importFields[dataType].filter((field) => field.required && !mapping[field.key])
      if (missingRequired.length) {
        toast.error(`Map required columns: ${missingRequired.map((field) => field.label).join(', ')}`)
        setStep(2)
        return
      }
      const report = await validateImportRows(dataType, parsed.rows, mapping)
      setValidated(report)
      setReportBlob(createErrorReport(report))
      setStep(3)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Validation could not be completed.')
    }
  }

  const executeImport = async () => {
    if (!validated || !file) return
    if (invalidCount > 0 && !onlyValid) {
      toast.error('Resolve invalid rows or select “Import only valid records” to continue safely.')
      return
    }
    setImporting(true)
    setStep(5)
    setProgress(8)
    const timer = window.setInterval(() => setProgress((value) => Math.min(value + 12, 90)), 140)
    try {
      const imported = await importValidatedRecords(dataType, validated, { skipDuplicates, updateExisting })
      const completed: ImportResult = imported
      const errorRows = validated.filter((row) => row.errors.length || (row.duplicate && !updateExisting))
      const errorsBlob = createErrorReport(errorRows)
      setReportBlob(errorsBlob)
      setResult(completed)
      try {
        await recordActivity({
          operation: 'import',
          dataType,
          fileName: file.name,
          totalRecords: validated.length,
          successfulRecords: completed.successful,
          updatedRecords: completed.updated,
          skippedRecords: completed.skipped,
          failedRecords: completed.failed,
          status: completed.failed ? (completed.successful || completed.updated ? 'Completed with errors' : 'Failed') : 'Completed',
          errorRows: completed.failed || completed.skipped ? await errorsBlob.text() : undefined,
        })
      } catch {
        toast.error('The import completed, but its activity record could not be saved.')
      }
      setProgress(100)
      setStep(5)
      toast.success('Import finished. Your local data is up to date.')
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'The import failed. No records were changed.'
      const failedResult = { successful: 0, updated: 0, skipped: 0, failed: validated.length }
      const failureRows = validated.map((row) => ({ ...row, errors: [...row.errors, reason] }))
      const errorsBlob = createErrorReport(failureRows)
      setReportBlob(errorsBlob)
      setResult(failedResult)
      try {
        await recordActivity({
          operation: 'import',
          dataType,
          fileName: file.name,
          totalRecords: validated.length,
          successfulRecords: 0,
          updatedRecords: 0,
          skippedRecords: 0,
          failedRecords: validated.length,
          status: 'Failed',
          errorRows: await errorsBlob.text(),
        })
      } catch {
        toast.error('The import failed and its activity record could not be saved.')
      }
      toast.error(reason)
      setStep(5)
    } finally {
      window.clearInterval(timer)
      setProgress(100)
      setImporting(false)
    }
  }

  const reset = () => {
    setFile(undefined)
    setParsed(undefined)
    setValidated(undefined)
    setResult(undefined)
    setReportBlob(undefined)
    setStep(0)
    setProgress(0)
  }

  const goNext = () => {
    if (step === 3) setStep(4)
    else if (step === 4) void executeImport()
    else if (step === 2) void runValidation()
    else if (step < 2) setStep(step + 1)
  }

  return (
    <section className={`${panelClass} overflow-hidden`}>
      <div className="border-b border-slate-100 px-5 py-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Upload size={19} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Import data</h2>
            <p className="mt-0.5 text-xs text-slate-500">Upload, map, validate and safely import records</p>
          </div>
          {file && <button onClick={reset} disabled={importing} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40" aria-label="Remove selected file"><X size={18} /></button>}
        </div>
      </div>

      <div className="px-5 pt-5 md:px-6">
        <ol className="mb-6 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {steps.map((label, index) => (
            <li key={label} className="flex items-center gap-2">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${index === step ? 'bg-blue-600 text-white' : index < step ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                {index < step ? <Check size={14} /> : index + 1}
              </span>
              <span className={`hidden truncate text-[11px] font-medium sm:block ${index === step ? 'text-blue-700' : 'text-slate-500'}`}>{label}</span>
            </li>
          ))}
        </ol>

        {!file && (
          <div
            onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { event.preventDefault(); setDragging(false); const selected = event.dataTransfer.files[0]; if (selected) void loadFile(selected) }}
            className={`rounded-xl border-2 border-dashed px-5 py-10 text-center transition ${dragging ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-slate-50/60 hover:border-blue-300'}`}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm">
              {reading ? <LoaderCircle className="animate-spin" size={22} /> : <Upload size={22} />}
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-800">Drag and drop your file here</p>
            <p className="mt-1 text-xs text-slate-500">CSV or JSON · up to 20 MB</p>
            <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              <FileText size={16} /> Browse files
              <input className="sr-only" type="file" accept=".csv,.json,text/csv,application/json" onChange={(event) => { const selected = event.target.files?.[0]; if (selected) void loadFile(selected); event.currentTarget.value = '' }} />
            </label>
          </div>
        )}

        {file && parsed && (
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
              {parsed.format === 'json' ? <FileJson2 size={19} /> : <FileSpreadsheet size={19} />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB · {parsed.format.toUpperCase()} · {parsed.rows.length.toLocaleString()} records</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"><CheckCircle2 size={13} /> Ready</span>
            <button onClick={reset} disabled={importing} className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-red-600 disabled:opacity-40" aria-label="Remove file"><Trash2 size={16} /></button>
          </div>
        )}

        {file && parsed && step === 0 && (
          <div className="pb-6">
            <h3 className="text-sm font-semibold text-slate-800">What type of data are you importing?</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {types.map((type) => (
                <button key={type} onClick={() => selectType(type)} className={`rounded-lg border px-3 py-3 text-left text-xs font-semibold transition ${dataType === type ? 'border-blue-300 bg-blue-50 text-blue-700 ring-2 ring-blue-100' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}>
                  {displayName(type)}
                </button>
              ))}
            </div>
          </div>
        )}

        {file && parsed && step === 1 && (
          <div className="pb-5">
            <div className="mb-3 flex items-center justify-between">
              <div><h3 className="text-sm font-semibold text-slate-800">File preview</h3><p className="mt-1 text-xs text-slate-500">Showing first {Math.min(10, parsed.rows.length)} of {parsed.rows.length.toLocaleString()} rows</p></div>
              <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{displayName(dataType)}</span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr>{previewHeaders.map((header) => <th className="px-3 py-2.5 font-semibold" key={header}>{header}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {parsed.rows.slice(0, 10).map((row, index) => <tr key={index} className="text-slate-600">{previewHeaders.map((header) => <td key={header} className="max-w-[220px] truncate px-3 py-2.5">{String(row[header] ?? '—')}</td>)}</tr>)}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {file && parsed && step === 2 && (
          <div className="pb-5">
            <div className="mb-3"><h3 className="text-sm font-semibold text-slate-800">Match file columns</h3><p className="mt-1 text-xs text-slate-500">We matched what we could. Select a source column for any unmatched field.</p></div>
            <div className="max-h-[340px] overflow-y-auto rounded-lg border border-slate-200">
              {importFields[dataType].map((field) => (
                <div key={field.key} className="grid grid-cols-1 items-center gap-2 border-b border-slate-100 px-3 py-2.5 last:border-0 sm:grid-cols-[1fr_24px_1.2fr]">
                  <label className="text-xs font-medium text-slate-700">{field.label}{field.required && <span className="ml-1 text-red-500">*</span>}</label>
                  <ArrowRight className="hidden text-slate-300 sm:block" size={15} />
                  <select value={mapping[field.key] ?? ''} onChange={(event) => setMapping((current) => ({ ...current, [field.key]: event.target.value }))} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-400">
                    <option value="">Do not import</option>
                    {parsed.headers.map((header) => <option key={header} value={header}>{header}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {file && parsed && step === 3 && validated && (
          <div className="pb-5">
            <div className="mb-4"><h3 className="text-sm font-semibold text-slate-800">Validation results</h3><p className="mt-1 text-xs text-slate-500">Review errors and duplicates before committing records.</p></div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Total records', validated.length, 'text-slate-900 bg-slate-50'],
                ['Valid records', validCount, 'text-emerald-700 bg-emerald-50'],
                ['Invalid records', invalidCount, 'text-red-700 bg-red-50'],
                ['Duplicates', duplicateCount, 'text-amber-700 bg-amber-50'],
              ].map(([label, count, tone]) => <div key={String(label)} className={`rounded-lg p-3 ${tone}`}><p className="text-[11px] font-medium opacity-80">{label}</p><p className="mt-1 text-xl font-bold">{count}</p></div>)}
            </div>
            {(invalidCount > 0 || duplicateCount > 0) && (
              <div className="mt-4 max-h-48 overflow-y-auto rounded-lg border border-amber-200 bg-amber-50/60">
                {validated.filter((row) => row.errors.length).slice(0, 30).map((row) => <div key={row.rowNumber} className="flex gap-2 border-b border-amber-100 px-3 py-2 text-xs last:border-0"><CircleAlert className="mt-0.5 shrink-0 text-amber-600" size={14} /><span className="font-semibold text-slate-700">Row {row.rowNumber}:</span><span className="text-slate-600">{row.errors.join(' · ')}</span></div>)}
                {validated.filter((row) => row.errors.length).length > 30 && <p className="px-3 py-2 text-xs text-slate-500">Showing first 30 issues. Download the full error report.</p>}
              </div>
            )}
            {invalidCount + duplicateCount > 0 && reportBlob && <button className={`${buttonSecondary} mt-3`} onClick={() => downloadBlob(reportBlob, `${file.name.replace(/\.[^.]+$/, '')}-errors.csv`)}><ArrowDownToLine size={15} /> Download error report</button>}
          </div>
        )}

        {file && parsed && step === 4 && (
          <div className="pb-5">
            <h3 className="text-sm font-semibold text-slate-800">Import options</h3>
            <p className="mt-1 text-xs text-slate-500">Products will never import or overwrite current stock. Inventory changes must be recorded as stock movements.</p>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3">
                <input type="checkbox" checked={skipDuplicates} disabled={updateExisting || dataType === 'movements'} onChange={(event) => { setSkipDuplicates(event.target.checked); if (!event.target.checked) setUpdateExisting(true) }} className="mt-0.5 accent-blue-600" />
                <span><span className="block text-xs font-semibold text-slate-800">Skip duplicate records</span><span className="mt-0.5 block text-[11px] text-slate-500">Leave existing records unchanged.</span></span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3">
                <input type="checkbox" checked={updateExisting} disabled={dataType === 'movements'} onChange={(event) => { setUpdateExisting(event.target.checked); setSkipDuplicates(!event.target.checked) }} className="mt-0.5 accent-blue-600" />
                <span><span className="block text-xs font-semibold text-slate-800">Update existing records</span><span className="mt-0.5 block text-[11px] text-slate-500">{dataType === 'movements' ? 'Movement history is immutable; duplicate movements are always skipped.' : 'Explicitly update matching records. Existing product stock is preserved.'}</span></span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3">
                <input type="checkbox" checked={onlyValid} onChange={(event) => setOnlyValid(event.target.checked)} className="mt-0.5 accent-blue-600" />
                <span><span className="block text-xs font-semibold text-slate-800">Import only valid records</span><span className="mt-0.5 block text-[11px] text-slate-500">Invalid rows are excluded and included in the downloadable error report.</span></span>
              </label>
            </div>
            {invalidCount > 0 && !onlyValid && <div className="mt-3 flex gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800"><AlertCircle size={16} className="shrink-0" />Import is blocked while invalid rows are included. Fix the file or choose import only valid records.</div>}
          </div>
        )}

        {file && parsed && step === 5 && (
          <div className="pb-5">
            {importing ? (
              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-6 text-center">
                <LoaderCircle className="mx-auto animate-spin text-blue-600" size={26} />
                <p className="mt-3 text-sm font-semibold text-slate-800">Importing your records</p>
                <div className="mx-auto mt-4 h-2 max-w-md overflow-hidden rounded-full bg-blue-100"><div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} /></div>
                <p className="mt-2 text-xs text-slate-500">{progress}% · Processing records in a database transaction</p>
              </div>
            ) : result ? (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-5">
                <CheckCircle2 className="text-emerald-600" size={24} />
                <h3 className="mt-2 text-sm font-semibold text-slate-900">Import complete</h3>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[['Imported', result.successful, 'text-emerald-700'], ['Updated', result.updated, 'text-blue-700'], ['Skipped', result.skipped, 'text-amber-700'], ['Failed', result.failed, 'text-red-700']].map(([label, count, color]) => <div key={String(label)} className="rounded-lg bg-white p-3"><p className="text-[11px] text-slate-500">{label}</p><p className={`mt-1 text-lg font-bold ${color}`}>{count}</p></div>)}
                </div>
                {result.failed > 0 && reportBlob && <button className={`${buttonSecondary} mt-4`} onClick={() => downloadBlob(reportBlob, `${file.name.replace(/\.[^.]+$/, '')}-errors.csv`)}><ArrowDownToLine size={15} /> Download error report</button>}
              </div>
            ) : null}
          </div>
        )}

        {file && parsed && (
          <div className="flex items-center justify-between border-t border-slate-100 py-4">
            <button onClick={() => step > 0 && step < 5 ? setStep(step - 1) : reset()} className={buttonSecondary} disabled={importing}>
              <ArrowLeft size={15} /> {step === 0 || step === 5 ? 'Choose another file' : 'Back'}
            </button>
            {step < 3 && <button onClick={goNext} className={buttonPrimary}>{step === 2 ? 'Validate data' : 'Continue'} <ArrowRight size={15} /></button>}
            {step === 3 && <button onClick={goNext} className={buttonPrimary}>Review import options <ArrowRight size={15} /></button>}
            {step === 4 && <button onClick={goNext} className={buttonPrimary} disabled={importing || (invalidCount > 0 && !onlyValid)}>{importing ? 'Importing…' : 'Start import'} <ArrowRight size={15} /></button>}
            {step === 5 && !importing && <button onClick={reset} className={buttonPrimary}>Import another file</button>}
          </div>
        )}
      </div>
    </section>
  )
}
