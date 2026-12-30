export type DataType = 'products' | 'categories' | 'suppliers' | 'customers' | 'movements' | 'purchases' | 'sales'

export interface Product {
  id: string
  sku: string
  barcode?: string
  name: string
  description?: string
  categoryId?: string
  categoryName?: string
  brand?: string
  supplierId?: string
  supplierName?: string
  purchasePricePaise: number
  sellingPricePaise: number
  stockQuantity: number
  minimumStock: number
  maximumStock?: number
  unit: string
  status: 'active' | 'archived'
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  name: string
  description?: string
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface Supplier {
  id: string
  name: string
  companyName?: string
  contactPerson?: string
  email?: string
  phone?: string
  address?: string
  city?: string
  state?: string
  gstin?: string
  notes?: string
  status: 'active' | 'archived'
  createdAt: string
  updatedAt: string
}

export interface Customer {
  id: string
  fullName: string
  phone?: string
  email?: string
  address?: string
  city?: string
  gstin?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface StockMovement {
  id: string
  productId: string
  productName: string
  sku: string
  type: 'stock-in' | 'stock-out' | 'adjustment'
  quantity: number
  previousStock: number
  newStock: number
  reason: string
  reference?: string
  date: string
  createdAt: string
}

export interface TransactionRecord {
  id: string
  supplierId?: string
  customerId?: string
  date: string
  invoiceNumber?: string
  totalPaise: number
  status?: string
  notes?: string
  createdAt: string
  [key: string]: unknown
}

export interface ImportExportActivity {
  id: string
  operation: 'import' | 'export'
  dataType: DataType | 'complete-report'
  fileName: string
  totalRecords: number
  successfulRecords: number
  updatedRecords: number
  skippedRecords: number
  failedRecords: number
  createdAt: string
  status: 'Completed' | 'Completed with errors' | 'Failed'
  errorRows?: string
}
