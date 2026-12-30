import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/database'
import {
  createExportBlob,
  getExportRecords,
  importValidatedRecords,
  parseImportFile,
  suggestColumnMapping,
  validateImportRows,
} from './import-export.service'
import type { DataType, Product } from '../types/inventory'

const csvFile = (contents: string, name = 'import.csv') => new File([contents], name, { type: 'text/csv' })

describe('import/export data services', () => {
  beforeEach(async () => {
    await Promise.all([
      db.products.clear(), db.categories.clear(), db.suppliers.clear(), db.customers.clear(),
      db.movements.clear(), db.purchases.clear(), db.sales.clear(), db.importExportActivities.clear(),
    ])
  })

  it('imports CSV products into IndexedDB without importing initial stock', async () => {
    const parsed = await parseImportFile(csvFile('sku,name,purchasePrice,sellingPrice,minimumStock,stockQuantity\nSKU-1,Desk lamp,12.50,19.99,4,900'))
    const mapping = suggestColumnMapping('products', parsed.headers)
    const validation = await validateImportRows('products', parsed.rows, mapping)

    expect(validation[0]?.errors).toEqual([])
    const result = await importValidatedRecords('products', validation, { skipDuplicates: true, updateExisting: false })
    const product = await db.products.where('sku').equals('SKU-1').first()

    expect(result).toMatchObject({ successful: 1, updated: 0, skipped: 0, failed: 0 })
    expect(product).toMatchObject({ purchasePricePaise: 1250, sellingPricePaise: 1999, stockQuantity: 0 })
  })

  it('marks duplicate SKUs in a file and preserves existing stock on explicit update', async () => {
    const now = new Date().toISOString()
    const existing: Product = {
      id: 'product-1', sku: 'SKU-1', name: 'Existing lamp', purchasePricePaise: 1000, sellingPricePaise: 1500,
      stockQuantity: 23, minimumStock: 2, unit: 'pcs', status: 'active', archived: false, createdAt: now, updatedAt: now,
    }
    await db.products.add(existing)
    const parsed = await parseImportFile(csvFile('sku,name,purchasePrice,sellingPrice,stockQuantity\nSKU-1,Updated lamp,20,30,900\nSKU-1,Second row,22,32,901'))
    const validation = await validateImportRows('products', parsed.rows, suggestColumnMapping('products', parsed.headers))

    expect(validation.map((row) => row.duplicate)).toEqual([true, true])
    expect(validation[1]?.errors).toContain('Duplicate record in this file')
    const result = await importValidatedRecords('products', validation, { skipDuplicates: false, updateExisting: true })
    const reloaded = await db.products.get('product-1')

    expect(result).toMatchObject({ successful: 0, updated: 1, skipped: 1, failed: 0 })
    expect(reloaded).toMatchObject({ name: 'Updated lamp', stockQuantity: 23 })
  })

  it('round-trips JSON records and generates valid CSV exports', async () => {
    const json = new Blob([JSON.stringify([{ name: 'Office', description: 'Office equipment', archived: false }])], { type: 'application/json' })
    const parsedJson = await parseImportFile(new File([json], 'categories.json', { type: 'application/json' }))
    expect(parsedJson.rows[0]).toMatchObject({ name: 'Office', archived: false })
    const mapping = suggestColumnMapping('categories', parsedJson.headers)
    const validation = await validateImportRows('categories', parsedJson.rows, mapping)
    const imported = await importValidatedRecords('categories', validation, { skipDuplicates: true, updateExisting: false })
    expect(imported.successful).toBe(1)

    const rows = await getExportRecords('categories')
    const csv = createExportBlob(rows, 'csv', ['id', 'name'])
    const parsedCsv = await parseImportFile(new File([await csv.text()], 'export.csv', { type: 'text/csv' }))
    expect(parsedCsv.rows[0]).toMatchObject({ name: 'Office' })
  })

  it('rejects invalid references, invalid barcodes, and barcode conflicts before writing', async () => {
    const now = new Date().toISOString()
    await db.products.add({
      id: 'product-1', sku: 'SKU-EXISTING', name: 'Existing lamp', barcode: '8901234567890',
      purchasePricePaise: 500, sellingPricePaise: 1000, stockQuantity: 1, minimumStock: 0, unit: 'pcs',
      status: 'active', archived: false, createdAt: now, updatedAt: now,
    })
    const csv = 'sku,name,barcode,categoryName\nSKU-1,Lamp,12,Missing category\nSKU-2,Desk lamp,8901234567890,'
    const parsed = await parseImportFile(csvFile(csv))
    const rows = await validateImportRows('products', parsed.rows, suggestColumnMapping('products', parsed.headers))

    expect(rows[0]?.errors).toContain('Barcode must be 4–32 letters, numbers or hyphens')
    expect(rows[0]?.errors).toContain('Category reference was not found')
    expect(rows[1]?.errors).toContain('Barcode is already assigned to another product')
    expect(await db.products.count()).toBe(1)
  })

  it('rolls back an imported movement that would cause negative inventory', async () => {
    const now = new Date().toISOString()
    await db.products.add({
      id: 'product-1', sku: 'SKU-1', name: 'Lamp', purchasePricePaise: 500, sellingPricePaise: 1000,
      stockQuantity: 2, minimumStock: 0, unit: 'pcs', status: 'active', archived: false, createdAt: now, updatedAt: now,
    })
    const parsed = await parseImportFile(csvFile('sku,type,quantity,reason,reference\nSKU-1,stock-out,3,Sale,SO-1', 'movements.csv'))
    const type: DataType = 'movements'
    const validation = await validateImportRows(type, parsed.rows, suggestColumnMapping(type, parsed.headers))

    await expect(importValidatedRecords(type, validation, { skipDuplicates: true, updateExisting: false })).rejects.toThrow('would make SKU-1 stock negative')
    expect((await db.products.get('product-1'))?.stockQuantity).toBe(2)
    expect(await db.movements.count()).toBe(0)
  })

  it('records stock movement imports and skips the same reference on a repeat import', async () => {
    const now = new Date().toISOString()
    await db.products.add({
      id: 'product-1', sku: 'SKU-1', name: 'Lamp', purchasePricePaise: 500, sellingPricePaise: 1000,
      stockQuantity: 2, minimumStock: 0, unit: 'pcs', status: 'active', archived: false, createdAt: now, updatedAt: now,
    })
    const file = csvFile('sku,type,quantity,reason,reference\nSKU-1,stock-in,3,Purchase,PO-100', 'movements.csv')
    const parsed = await parseImportFile(file)
    const type: DataType = 'movements'
    const mapping = suggestColumnMapping(type, parsed.headers)
    const firstValidation = await validateImportRows(type, parsed.rows, mapping)

    expect(firstValidation[0]?.errors).toEqual([])
    await importValidatedRecords(type, firstValidation, { skipDuplicates: true, updateExisting: false })
    const repeatValidation = await validateImportRows(type, parsed.rows, mapping)
    expect(repeatValidation[0]?.duplicate).toBe(true)
    const repeat = await importValidatedRecords(type, repeatValidation, { skipDuplicates: true, updateExisting: false })

    expect(repeat).toMatchObject({ successful: 0, skipped: 1 })
    expect((await db.products.get('product-1'))?.stockQuantity).toBe(5)
    expect(await db.movements.count()).toBe(1)
  })
})
