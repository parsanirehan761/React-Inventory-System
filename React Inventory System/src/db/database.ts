import Dexie, { type EntityTable } from 'dexie'
import type {
  Category,
  Customer,
  ImportExportActivity,
  Product,
  StockMovement,
  Supplier,
  TransactionRecord,
} from '../types/inventory'

export class InventoryDatabase extends Dexie {
  products!: EntityTable<Product, 'id'>
  categories!: EntityTable<Category, 'id'>
  suppliers!: EntityTable<Supplier, 'id'>
  customers!: EntityTable<Customer, 'id'>
  movements!: EntityTable<StockMovement, 'id'>
  purchases!: EntityTable<TransactionRecord, 'id'>
  sales!: EntityTable<TransactionRecord, 'id'>
  importExportActivities!: EntityTable<ImportExportActivity, 'id'>

  constructor() {
    super('InventoryPro')
    this.version(1).stores({
      products: 'id, &sku, &barcode, name, categoryId, supplierId, status, updatedAt',
      categories: 'id, &name, archived, updatedAt',
      suppliers: 'id, name, companyName, email, phone, status, updatedAt',
      customers: 'id, fullName, email, phone, updatedAt',
      movements: 'id, productId, sku, type, date, reference',
      purchases: 'id, supplierId, date, invoiceNumber',
      sales: 'id, customerId, date, invoiceNumber',
      importExportActivities: 'id, operation, dataType, createdAt, status',
    })
  }
}

export const db = new InventoryDatabase()
