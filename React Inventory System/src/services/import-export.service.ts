import Papa from 'papaparse'
import { db } from '../db/database'
import type {
  Category,
  Customer,
  DataType,
  ImportExportActivity,
  Product,
  StockMovement,
  Supplier,
  TransactionRecord,
} from '../types/inventory'

export type ImportRecord = Record<string, unknown>
export type ImportField = {
  key: string
  label: string
  required?: boolean
  aliases?: string[]
}
export interface ParsedImportFile {
  headers: string[]
  rows: ImportRecord[]
  format: 'csv' | 'json'
}
export interface ValidatedImportRow {
  rowNumber: number
  data: ImportRecord
  errors: string[]
  duplicate: boolean
  existingId?: string
}
export interface ImportResult {
  successful: number
  updated: number
  skipped: number
  failed: number
}

export const importFields: Record<DataType, ImportField[]> = {
  products: [
    { key: 'sku', label: 'SKU', required: true, aliases: ['product sku', 'stock keeping unit'] },
    { key: 'name', label: 'Product name', required: true, aliases: ['product', 'product name', 'title'] },
    { key: 'barcode', label: 'Barcode', aliases: ['barcode number', 'upc', 'ean'] },
    { key: 'description', label: 'Description' },
    { key: 'categoryName', label: 'Category', aliases: ['category name', 'categoryid'] },
    { key: 'brand', label: 'Brand' },
    { key: 'supplierName', label: 'Supplier', aliases: ['supplier name', 'supplierid'] },
    { key: 'purchasePrice', label: 'Purchase price (₹)', aliases: ['purchase price', 'cost price', 'purchasepricepaise'] },
    { key: 'sellingPrice', label: 'Selling price (₹)', aliases: ['selling price', 'sale price', 'sellingpricepaise'] },
    { key: 'minimumStock', label: 'Reorder level', aliases: ['minimum stock', 'reorder level', 'minimumstock'] },
    { key: 'maximumStock', label: 'Maximum stock', aliases: ['maximum stock', 'maximumstock'] },
    { key: 'unit', label: 'Unit' },
    { key: 'status', label: 'Status' },
  ],
  categories: [
    { key: 'name', label: 'Category name', required: true, aliases: ['category', 'category name'] },
    { key: 'description', label: 'Description' },
    { key: 'archived', label: 'Archived' },
  ],
  suppliers: [
    { key: 'name', label: 'Supplier name', required: true, aliases: ['supplier', 'supplier name', 'name'] },
    { key: 'companyName', label: 'Company name', aliases: ['company', 'company name'] },
    { key: 'contactPerson', label: 'Contact person' },
    { key: 'email', label: 'Email', aliases: ['e-mail'] },
    { key: 'phone', label: 'Phone', aliases: ['telephone', 'mobile'] },
    { key: 'address', label: 'Address' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'gstin', label: 'GSTIN', aliases: ['gst number'] },
    { key: 'notes', label: 'Notes' },
    { key: 'status', label: 'Status' },
  ],
  customers: [
    { key: 'fullName', label: 'Full name', required: true, aliases: ['name', 'customer', 'customer name', 'full name'] },
    { key: 'phone', label: 'Phone', aliases: ['telephone', 'mobile'] },
    { key: 'email', label: 'Email', aliases: ['e-mail'] },
    { key: 'address', label: 'Address' },
    { key: 'city', label: 'City' },
    { key: 'gstin', label: 'GSTIN', aliases: ['gst number'] },
    { key: 'notes', label: 'Notes' },
  ],
  movements: [
    { key: 'id', label: 'Movement ID', aliases: ['id', 'movement id'] },
    { key: 'sku', label: 'Product SKU', required: true, aliases: ['sku', 'product'] },
    { key: 'type', label: 'Movement type', required: true, aliases: ['type', 'movement type'] },
    { key: 'quantity', label: 'Quantity', required: true },
    { key: 'reason', label: 'Reason', required: true },
    { key: 'reference', label: 'Reference' },
    { key: 'date', label: 'Date' },
  ],
  purchases: [
    { key: 'id', label: 'Purchase ID', aliases: ['id', 'purchase id'] },
    { key: 'date', label: 'Purchase date', required: true, aliases: ['date'] },
    { key: 'invoiceNumber', label: 'Invoice number', aliases: ['invoice', 'invoice number'] },
    { key: 'supplierId', label: 'Supplier ID', aliases: ['supplier', 'supplier id'] },
    { key: 'totalPaise', label: 'Total amount (paise)', required: true, aliases: ['total', 'total amount'] },
    { key: 'status', label: 'Payment status', aliases: ['status', 'payment status'] },
  ],
  sales: [
    { key: 'id', label: 'Sale ID', aliases: ['id', 'sale id'] },
    { key: 'date', label: 'Sale date', required: true, aliases: ['date'] },
    { key: 'invoiceNumber', label: 'Invoice number', aliases: ['invoice', 'invoice number'] },
    { key: 'customerId', label: 'Customer ID', aliases: ['customer', 'customer id'] },
    { key: 'totalPaise', label: 'Total amount (paise)', required: true, aliases: ['total', 'total amount'] },
    { key: 'status', label: 'Payment status', aliases: ['status', 'payment status'] },
  ],
}

const fieldName = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')
const now = () => new Date().toISOString()
const makeId = () => crypto.randomUUID()
const asText = (value: unknown) => String(value ?? '').trim()
const sameText = (left: unknown, right: unknown) => asText(left).toLowerCase() === asText(right).toLowerCase()

export async function parseImportFile(file: File): Promise<ParsedImportFile> {
  if (!file.size) throw new Error('The selected file is empty.')
  if (file.size > 20 * 1024 * 1024) throw new Error('Files larger than 20 MB are not supported.')
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (extension !== 'csv' && extension !== 'json') {
    throw new Error('Unsupported file type. Choose a CSV or JSON file.')
  }

  const text = await file.text()
  if (!text.trim()) throw new Error('The selected file contains no data.')
  if (extension === 'csv') {
    const parsed = Papa.parse<ImportRecord>(text, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim(),
    })
    if (parsed.errors.length) {
      throw new Error(`Could not read CSV: ${parsed.errors[0]?.message ?? 'invalid CSV format'}`)
    }
    const rows = parsed.data.filter((row) => Object.values(row).some((value) => asText(value)))
    const headers = parsed.meta.fields ?? []
    if (!headers.length) throw new Error('No column headings were found in the CSV file.')
    if (!rows.length) throw new Error('No data rows were found in the CSV file.')
    return { headers, rows, format: 'csv' }
  }

  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('The JSON file is invalid or corrupted.')
  }
  const payload = Array.isArray(json)
    ? json
    : json && typeof json === 'object'
      ? Object.values(json).find(Array.isArray)
      : undefined
  if (!Array.isArray(payload) || !payload.length || !payload.every((row) => row && typeof row === 'object' && !Array.isArray(row))) {
    throw new Error('JSON must contain a non-empty array of records.')
  }
  const rows = payload as ImportRecord[]
  return { headers: [...new Set(rows.flatMap((row) => Object.keys(row)))], rows, format: 'json' }
}

export function suggestColumnMapping(type: DataType, headers: string[]): Record<string, string> {
  const normalizedHeaders = headers.map((header) => [fieldName(header), header] as const)
  return Object.fromEntries(
    importFields[type].flatMap((field) => {
      const canonical = normalizedHeaders.find(([normalized]) => normalized === fieldName(field.key))
      const names = [field.label, ...(field.aliases ?? [])].map(fieldName)
      const match = canonical ?? normalizedHeaders.find(([normalized]) => names.includes(normalized))
      return match ? [[field.key, match[1]]] : []
    }),
  )
}

function numberValue(value: unknown, paise = false): number | undefined {
  const parsed = Number(asText(value).replace(/[₹,\s]/g, ''))
  if (!Number.isFinite(parsed) || asText(value) === '') return undefined
  return Math.round(paise ? parsed : parsed * 100)
}

function asImportRecords<T extends object>(records: T[]): ImportRecord[] {
  return records.map((record) => {
    const output: ImportRecord = {}
    for (const [key, value] of Object.entries(record)) output[key] = value
    return output
  })
}

function duplicateLookup(type: DataType, record: ImportRecord, existing: ImportRecord[]): string | undefined {
  const same = (left: unknown, right: unknown) => asText(left).toLowerCase() === asText(right).toLowerCase()
  if (type === 'products') return existing.find((item) => same(item.sku, record.sku))?.id as string | undefined
  if (type === 'categories') return existing.find((item) => same(item.name, record.name))?.id as string | undefined
  if (type === 'suppliers') return existing.find((item) => asText(record.email)
    ? same(item.email, record.email)
    : same(item.name, record.name))?.id as string | undefined
  if (type === 'customers') return existing.find((item) => asText(record.email)
    ? same(item.email, record.email)
    : asText(record.phone) ? same(item.phone, record.phone) : false)?.id as string | undefined
  if (type === 'movements') {
    const movementType = asText(record.type).toLowerCase().replace(/\s/g, '-')
    const quantity = Number(record.quantity)
    const storedQuantity = movementType === 'adjustment' ? quantity : Math.abs(quantity)
    const found = existing.find((item) => asText(record.id)
      ? same(item.id, record.id)
      : same(item.sku, record.sku) && same(item.type, movementType)
        && same(item.reference, record.reference) && Number(item.quantity) === storedQuantity)
    return found?.id as string | undefined
  }
  if (type === 'purchases' || type === 'sales') {
    return existing.find((item) => asText(record.id)
      ? same(item.id, record.id)
      : asText(record.invoiceNumber) && same(item.invoiceNumber, record.invoiceNumber))?.id as string | undefined
  }
  return undefined
}

export async function validateImportRows(
  type: DataType,
  rows: ImportRecord[],
  mapping: Record<string, string>,
): Promise<ValidatedImportRow[]> {
  const seen = new Set<string>()
  const seenBarcodes = new Set<string>()
  const existing = type === 'products' ? asImportRecords(await db.products.toArray())
    : type === 'categories' ? asImportRecords(await db.categories.toArray())
      : type === 'suppliers' ? asImportRecords(await db.suppliers.toArray())
        : type === 'customers' ? asImportRecords(await db.customers.toArray())
          : type === 'movements' ? asImportRecords(await db.movements.toArray())
            : type === 'purchases' ? asImportRecords(await db.purchases.toArray())
              : asImportRecords(await db.sales.toArray())
  const productReferences = type === 'products' || type === 'movements' ? await db.products.toArray() : []
  const categoryReferences = type === 'products' ? await db.categories.toArray() : []
  const supplierReferences = type === 'products' ? await db.suppliers.toArray() : []
  const result: ValidatedImportRow[] = []
  for (const [index, raw] of rows.entries()) {
    const data = Object.fromEntries(
      Object.entries(mapping).filter(([, source]) => source).map(([key, source]) => [key, raw[source]]),
    ) as ImportRecord
    const errors: string[] = []
    for (const field of importFields[type]) {
      if (field.required && !asText(data[field.key])) errors.push(`${field.label} is required`)
    }

    const email = asText(data.email)
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Email address is invalid')
    const phone = asText(data.phone)
    if (phone && !/^\+?[0-9\s().-]{7,20}$/.test(phone)) errors.push('Phone number is invalid')

    if (type === 'products') {
      for (const key of ['purchasePrice', 'sellingPrice', 'minimumStock', 'maximumStock']) {
        if (asText(data[key]) && (numberValue(data[key]) === undefined || Number(asText(data[key]).replace(/[₹,\s]/g, '')) < 0)) errors.push(`${importFields[type].find((field) => field.key === key)?.label} must be a non-negative number`)
      }
      for (const key of ['purchasePrice', 'sellingPrice']) {
        const sourceColumn = fieldName(mapping[key] ?? '')
        const rawAmount = asText(data[key]).replace(/[₹,\s]/g, '')
        if (rawAmount && sourceColumn.includes('paise') && !Number.isInteger(Number(rawAmount))) errors.push(`${importFields[type].find((field) => field.key === key)?.label} must be a whole paise amount`)
        if (rawAmount && !sourceColumn.includes('paise') && (rawAmount.split('.')[1]?.length ?? 0) > 2) errors.push(`${importFields[type].find((field) => field.key === key)?.label} supports at most two decimal places`)
      }
      for (const key of ['minimumStock', 'maximumStock']) {
        if (asText(data[key]) && !Number.isInteger(Number(asText(data[key])))) errors.push(`${importFields[type].find((field) => field.key === key)?.label} must be a whole number`)
      }
      if (asText(data.barcode) && !/^[A-Za-z0-9-]{4,32}$/.test(asText(data.barcode))) errors.push('Barcode must be 4–32 letters, numbers or hyphens')
      if (asText(data.barcode)) {
        const barcode = asText(data.barcode).toLowerCase()
        if (seenBarcodes.has(barcode) || productReferences.some((product) => sameText(product.barcode, barcode) && !sameText(product.sku, data.sku))) errors.push('Barcode is already assigned to another product')
        seenBarcodes.add(barcode)
      }
      if (asText(data.categoryName)) {
        const category = categoryReferences.find((item) => item.id === asText(data.categoryName) || sameText(item.name, data.categoryName))
        if (!category) errors.push('Category reference was not found')
      }
      if (asText(data.supplierName)) {
        const supplier = supplierReferences.find((item) => item.id === asText(data.supplierName) || sameText(item.name, data.supplierName))
        if (!supplier) errors.push('Supplier reference was not found')
      }
    }
    if (type === 'movements') {
      const movementType = asText(data.type).toLowerCase().replace(/\s/g, '-')
      if (!['stock-in', 'stock-out', 'adjustment'].includes(movementType)) errors.push('Movement type must be stock-in, stock-out or adjustment')
      const quantity = Number(data.quantity)
      if (!Number.isInteger(quantity) || quantity === 0) errors.push('Quantity must be a non-zero whole number')
      else if (movementType !== 'adjustment' && quantity < 0) errors.push('Stock in/out quantity must be positive')
      if (!asText(data.id) && !asText(data.reference)) errors.push('A reference is required to prevent duplicate movement imports')
      if (!productReferences.some((product) => sameText(product.sku, data.sku))) errors.push('Product SKU reference was not found')
    }
    if (['purchases', 'sales'].includes(type) && (numberValue(data.totalPaise, true) === undefined || !Number.isInteger(Number(data.totalPaise)))) errors.push('Total amount must be a whole paise amount')
    if (asText(data.date) && Number.isNaN(Date.parse(asText(data.date)))) errors.push('Date is invalid')

    const identity = type === 'products' ? asText(data.sku).toLowerCase()
      : type === 'categories' ? asText(data.name).toLowerCase()
        : type === 'suppliers' ? (email || asText(data.name)).toLowerCase()
          : type === 'customers' ? (email || phone || asText(data.fullName)).toLowerCase()
            : type === 'movements' ? asText(data.id) || [asText(data.sku).toLowerCase(), asText(data.type).toLowerCase().replace(/\s/g, '-'), Number(data.quantity), asText(data.reference).toLowerCase()].join('|')
              : ['purchases', 'sales'].includes(type) ? asText(data.id) || asText(data.invoiceNumber).toLowerCase()
                : asText(data.id)
    const fileDuplicate = Boolean(identity && seen.has(identity))
    if (identity) seen.add(identity)
    const existingId = duplicateLookup(type, data, existing)
    const duplicate = Boolean(existingId || fileDuplicate)
    if (fileDuplicate) errors.push('Duplicate record in this file')
    else if (existingId && !errors.some((error) => error.startsWith('Duplicate'))) errors.push('Duplicate record already exists')
    data.__identity = identity
    data.__fileDuplicate = fileDuplicate
    data.purchasePriceIsPaise = Boolean(mapping.purchasePrice && fieldName(mapping.purchasePrice).includes('paise'))
    data.sellingPriceIsPaise = Boolean(mapping.sellingPrice && fieldName(mapping.sellingPrice).includes('paise'))
    result.push({ rowNumber: index + 2, data, errors, duplicate, existingId })
  }
  return result
}

async function resolveCategory(value: unknown): Promise<Category | undefined> {
  const reference = asText(value)
  if (!reference) return undefined
  return (await db.categories.get(reference)) ?? (await db.categories.toArray()).find((category) => sameText(category.name, reference))
}

async function resolveSupplier(value: unknown): Promise<Supplier | undefined> {
  const reference = asText(value)
  if (!reference) return undefined
  return (await db.suppliers.get(reference)) ?? (await db.suppliers.toArray()).find((supplier) => sameText(supplier.name, reference))
}

export async function importValidatedRecords(
  type: DataType,
  rows: ValidatedImportRow[],
  options: { updateExisting: boolean; skipDuplicates: boolean },
): Promise<ImportResult> {
  const valid = rows.filter((row) => !row.errors.some((error) => !error.startsWith('Duplicate')))
  const duplicates = valid.filter((row) => row.duplicate)
  if (duplicates.length && !options.skipDuplicates && !options.updateExisting) {
    throw new Error('Choose whether to skip duplicate records or explicitly update existing records.')
  }
  const skipped = duplicates.filter((row) => type === 'movements' || !options.updateExisting || !row.existingId || row.data.__fileDuplicate).length
  const candidates = valid.filter((row) => !row.duplicate || (type !== 'movements' && options.updateExisting && row.existingId && !row.data.__fileDuplicate))
  const stamp = now()
  let successful = 0
  let updated = 0

  try {
    await db.transaction('rw', [db.products, db.categories, db.suppliers, db.customers, db.movements, db.purchases, db.sales], async () => {
      const productsBySku = type === 'movements'
        ? new Map((await db.products.toArray()).map((product) => [product.sku.toLowerCase(), product]))
        : new Map<string, Product>()
      for (const row of candidates) {
        const source = row.data
        const id = row.existingId ?? (asText(source.id) || makeId())
        if (type === 'products') {
          const previous = row.existingId ? await db.products.get(row.existingId) : undefined
          const category = await resolveCategory(source.categoryName)
          const supplier = await resolveSupplier(source.supplierName)
          const product: Product = {
            id,
            sku: asText(source.sku),
            barcode: asText(source.barcode) || undefined,
            name: asText(source.name),
            description: asText(source.description) || undefined,
            categoryId: category?.id,
            categoryName: category?.name,
            brand: asText(source.brand) || undefined,
            supplierId: supplier?.id,
            supplierName: supplier?.name,
            purchasePricePaise: numberValue(source.purchasePrice, Boolean(source.purchasePriceIsPaise)) ?? 0,
            sellingPricePaise: numberValue(source.sellingPrice, Boolean(source.sellingPriceIsPaise)) ?? 0,
            stockQuantity: previous?.stockQuantity ?? 0,
            minimumStock: Math.max(0, Math.floor(Number(source.minimumStock) || 0)),
            maximumStock: asText(source.maximumStock) ? Math.max(0, Math.floor(Number(source.maximumStock))) : undefined,
            unit: asText(source.unit) || 'pcs',
            status: asText(source.status).toLowerCase() === 'archived' ? 'archived' : 'active',
            archived: asText(source.status).toLowerCase() === 'archived',
            createdAt: previous?.createdAt ?? stamp,
            updatedAt: stamp,
          }
          await db.products.put(product)
        } else if (type === 'categories') {
          const previous = row.existingId ? await db.categories.get(row.existingId) : undefined
          const category: Category = { id, name: asText(source.name), description: asText(source.description), archived: asText(source.archived).toLowerCase() === 'true', createdAt: previous?.createdAt ?? stamp, updatedAt: stamp }
          await db.categories.put(category)
        } else if (type === 'suppliers') {
          const previous = row.existingId ? await db.suppliers.get(row.existingId) : undefined
          const supplier: Supplier = {
            id, name: asText(source.name), companyName: asText(source.companyName) || undefined, contactPerson: asText(source.contactPerson) || undefined,
            email: asText(source.email) || undefined, phone: asText(source.phone) || undefined, address: asText(source.address) || undefined,
            city: asText(source.city) || undefined, state: asText(source.state) || undefined, gstin: asText(source.gstin) || undefined,
            notes: asText(source.notes) || undefined, status: asText(source.status).toLowerCase() === 'archived' ? 'archived' : 'active',
            createdAt: previous?.createdAt ?? stamp, updatedAt: stamp,
          }
          await db.suppliers.put(supplier)
        } else if (type === 'customers') {
          const previous = row.existingId ? await db.customers.get(row.existingId) : undefined
          const customer: Customer = {
            id, fullName: asText(source.fullName), phone: asText(source.phone) || undefined, email: asText(source.email) || undefined,
            address: asText(source.address) || undefined, city: asText(source.city) || undefined, gstin: asText(source.gstin) || undefined,
            notes: asText(source.notes) || undefined, createdAt: previous?.createdAt ?? stamp, updatedAt: stamp,
          }
          await db.customers.put(customer)
        } else if (type === 'movements') {
          const sku = asText(source.sku)
          const product = productsBySku.get(sku.toLowerCase())
          if (!product) throw new Error(`Product SKU "${sku}" was not found; no movements were imported.`)
          const movementType = asText(source.type).toLowerCase().replace(/\s/g, '-') as StockMovement['type']
          if (!['stock-in', 'stock-out', 'adjustment'].includes(movementType)) throw new Error(`Invalid movement type for row ${row.rowNumber}.`)
          const quantity = Math.trunc(Number(source.quantity))
          const previousStock = product.stockQuantity
          const newStock = movementType === 'stock-in' ? previousStock + Math.abs(quantity)
            : movementType === 'stock-out' ? previousStock - Math.abs(quantity)
              : previousStock + quantity
          if (newStock < 0) throw new Error(`Movement on row ${row.rowNumber} would make ${sku} stock negative; no movements were imported.`)
          const movement: StockMovement = {
            id, productId: product.id, productName: product.name, sku: product.sku, type: movementType, quantity: movementType === 'adjustment' ? quantity : Math.abs(quantity),
            previousStock, newStock, reason: asText(source.reason), reference: asText(source.reference) || undefined,
            date: asText(source.date) ? new Date(asText(source.date)).toISOString() : stamp, createdAt: stamp,
          }
          await db.movements.add(movement)
          await db.products.update(product.id, { stockQuantity: newStock, updatedAt: stamp })
          productsBySku.set(product.sku.toLowerCase(), { ...product, stockQuantity: newStock, updatedAt: stamp })
        } else {
          const table = type === 'purchases' ? db.purchases : db.sales
          const record: TransactionRecord = {
            ...source,
            id,
            date: new Date(asText(source.date)).toISOString(),
            invoiceNumber: asText(source.invoiceNumber) || undefined,
            totalPaise: numberValue(source.totalPaise, true) ?? 0,
            status: asText(source.status) || undefined,
            createdAt: stamp,
          }
          await table.put(record)
        }
        if (row.existingId) updated += 1
        else successful += 1
      }
    })
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'The database rejected the import. No records were changed.')
  }
  return { successful, updated, skipped, failed: rows.filter((row) => row.errors.some((error) => !error.startsWith('Duplicate'))).length }
}

export async function getExportRecords(type: DataType | 'complete-report'): Promise<ImportRecord[]> {
  if (type === 'complete-report') {
    const [products, categories, suppliers, customers, movements, purchases, sales] = await Promise.all([
      db.products.toArray(), db.categories.toArray(), db.suppliers.toArray(), db.customers.toArray(), db.movements.toArray(), db.purchases.toArray(), db.sales.toArray(),
    ])
    return [
      ...products.map((record) => ({ recordType: 'product', ...record })),
      ...categories.map((record) => ({ recordType: 'category', ...record })),
      ...suppliers.map((record) => ({ recordType: 'supplier', ...record })),
      ...customers.map((record) => ({ recordType: 'customer', ...record })),
      ...movements.map((record) => ({ recordType: 'movement', ...record })),
      ...purchases.map((record) => ({ recordType: 'purchase', ...record })),
      ...sales.map((record) => ({ recordType: 'sale', ...record })),
    ]
  }
  switch (type) {
    case 'products': return (await db.products.toArray()).map((record) => ({ ...record }))
    case 'categories': return (await db.categories.toArray()).map((record) => ({ ...record }))
    case 'suppliers': return (await db.suppliers.toArray()).map((record) => ({ ...record }))
    case 'customers': return (await db.customers.toArray()).map((record) => ({ ...record }))
    case 'movements': return (await db.movements.toArray()).map((record) => ({ ...record }))
    case 'purchases': return (await db.purchases.toArray()).map((record) => ({ ...record }))
    case 'sales': return (await db.sales.toArray()).map((record) => ({ ...record }))
  }
}

export async function generateImportTemplate(type: 'products' | 'categories' | 'suppliers' | 'customers') {
  const samples: Record<typeof type, ImportRecord> = {
    products: { sku: 'SKU-1001', name: 'Sample product', barcode: '8901234567890', description: 'Optional description', categoryName: 'Accessories', brand: 'Example', supplierName: '', purchasePrice: '125.00', sellingPrice: '199.00', minimumStock: 5, maximumStock: 100, unit: 'pcs', status: 'active' },
    categories: { name: 'Accessories', description: 'Optional category description', archived: false },
    suppliers: { name: 'Sample supplier', companyName: 'Example Trading Co.', contactPerson: 'A. Kumar', email: 'supplier@example.com', phone: '+91 98765 43210', address: '12 Market Road', city: 'Mumbai', state: 'Maharashtra', gstin: '', notes: '', status: 'active' },
    customers: { fullName: 'Sample customer', phone: '+91 98765 43210', email: 'customer@example.com', address: '12 Market Road', city: 'Mumbai', gstin: '', notes: '' },
  }
  const headers = importFields[type].map((field) => field.key)
  const csv = Papa.unparse({ fields: headers, data: [samples[type]] })
  return new Blob([csv], { type: 'text/csv;charset=utf-8' })
}

export async function recordActivity(activity: Omit<ImportExportActivity, 'id' | 'createdAt'>) {
  await db.importExportActivities.add({ ...activity, id: makeId(), createdAt: now() })
}

export const getActivities = () => db.importExportActivities.orderBy('createdAt').reverse().toArray()

export function createErrorReport(rows: ValidatedImportRow[]) {
  const report = rows.filter((row) => row.errors.length).map((row) => ({
    row: row.rowNumber,
    errors: row.errors.join('; '),
    ...Object.fromEntries(Object.entries(row.data).filter(([key]) => !key.startsWith('__') && key !== 'purchasePriceIsPaise' && key !== 'sellingPriceIsPaise')),
  }))
  return new Blob([Papa.unparse(report)], { type: 'text/csv;charset=utf-8' })
}

export function createExportBlob(rows: ImportRecord[], format: 'csv' | 'json', columns: string[]) {
  const selected = columns.length ? rows.map((row) => Object.fromEntries(columns.filter((key) => key in row).map((key) => [key, row[key]]))) : rows
  return format === 'json'
    ? new Blob([JSON.stringify(selected, null, 2)], { type: 'application/json' })
    : new Blob([Papa.unparse(selected)], { type: 'text/csv;charset=utf-8' })
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function displayName(type: DataType | 'complete-report') {
  return ({
    products: 'Products', categories: 'Categories', suppliers: 'Suppliers', customers: 'Customers',
    movements: 'Stock movements', purchases: 'Purchases', sales: 'Sales', 'complete-report': 'Complete inventory report',
  })[type]
}

export function currencyToPaise(value: unknown) {
  return numberValue(value) ?? 0
}
