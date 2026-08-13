// Data layer — fetch the live Google Sheet, parse + derive, filter, and
// compute metrics.

export type PaymentType = 'Debit Card' | 'Credit Card' | 'Online' | 'Cash' | 'Gift Card'

export interface Transaction {
  Date: string // ISO yyyy-mm-dd
  Time: string
  StoreID: string
  Location: string
  Product: string
  Quantity: number
  UnitPrice: number
  PaymentType: PaymentType
  TransactionID: string
  Cashier: string
  StoreManager: string
  TimeOfDay: string
  DayOfWeek: string
  TotalPrice: number
}

export interface Row extends Transaction {
  Year: number
  Month: number
  YearMonth: string // yyyy-mm
  Quarter: string // e.g. 2023Q1
}

export interface Filters {
  start: string
  end: string
  locations: string[]
  store_ids: string[]
  products: string[]
  payments: string[]
}

export interface Metrics {
  revenue: number
  transactions: number
  units: number
  avg_transaction: number
  avg_basket: number
}

export const SHEET_ID = '1lMlVukBtgsWiUa9FLA2Mzg7v7gALKFlHYWmMrpMowHI'
export const SHEET_CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=0`

export const LOCATIONS = ['Store A', 'Store B', 'Store C', 'Store D']
export const STORE_IDS = Array.from({ length: 10 }, (_, i) => `S${i + 1}`)
export const PRODUCTS = ['Monitor', 'Phone', 'Printer', 'Chair', 'Tablet', 'Desk', 'Laptop']
export const PAYMENTS: PaymentType[] = ['Debit Card', 'Credit Card', 'Online', 'Cash', 'Gift Card']
export const TIME_OF_DAY = ['Morning', 'Afternoon', 'Evening']
export const DAY_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

const HEADERS = [
  'Date',
  'Time',
  'StoreID',
  'Location',
  'Product',
  'Quantity',
  'UnitPrice',
  'PaymentType',
  'TransactionID',
  'Cashier',
  'StoreManager',
  'TimeOfDay',
  'DayOfWeek',
  'TotalPrice',
]

/** Minimal RFC-4180 CSV parser (handles quoted fields). */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += c
      }
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (c !== '\r') {
      field += c
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

function quarterOf(iso: string): string {
  const m = Number(iso.slice(5, 7))
  return `${iso.slice(0, 4)}Q${Math.ceil(m / 3)}`
}

function toRow(raw: string[]): Row {
  const date = raw[0]
  const qty = Number(raw[5])
  const unit = Number(raw[6])
  return {
    Date: date,
    Time: raw[1],
    StoreID: raw[2],
    Location: raw[3],
    Product: raw[4],
    Quantity: qty,
    UnitPrice: unit,
    PaymentType: raw[7] as PaymentType,
    TransactionID: raw[8],
    Cashier: raw[9],
    StoreManager: raw[10],
    TimeOfDay: raw[11],
    DayOfWeek: raw[12],
    TotalPrice: Number(raw[13]),
    Year: Number(date.slice(0, 4)),
    Month: Number(date.slice(5, 7)),
    YearMonth: date.slice(0, 7),
    Quarter: quarterOf(date),
  }
}

export function parseRows(csvText: string): Row[] {
  const rows = parseCSV(csvText)
  const headerIdx = rows.findIndex((r) => r[0] === HEADERS[0])
  if (headerIdx === -1) throw new Error('Unrecognised CSV header')
  return rows.slice(headerIdx + 1).map(toRow)
}

export interface LoadResult {
  rows: Row[]
}

/** Fetch the transactions from the live Google Sheet. */
export async function fetchTransactions(): Promise<LoadResult> {
  const res = await fetch(SHEET_CSV_URL, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Sheet HTTP ${res.status}`)
  const text = await res.text()
  if (!text.trim())
    throw new Error('The sheet returned an empty CSV — make sure it is shared with "Anyone with the link" and contains data.')
  return { rows: parseRows(text) }
}

/** Apply the global filters to the row set. ISO dates compare lexicographically. */
export function applyFilters(rows: Row[], f: Filters): Row[] {
  return rows.filter((r) => {
    if (r.Date < f.start || r.Date > f.end) return false
    if (!f.locations.includes(r.Location)) return false
    if (!f.store_ids.includes(r.StoreID)) return false
    if (!f.products.includes(r.Product)) return false
    if (!f.payments.includes(r.PaymentType)) return false
    return true
  })
}

export function computeMetrics(rows: Row[]): Metrics {
  const revenue = rows.reduce((s, r) => s + r.TotalPrice, 0)
  const transactions = rows.length
  const units = rows.reduce((s, r) => s + r.Quantity, 0)
  return {
    revenue,
    transactions,
    units,
    avg_transaction: transactions ? revenue / transactions : 0,
    avg_basket: transactions ? units / transactions : 0,
  }
}

/**
 * Compute the same KPIs for the window immediately preceding the selection.
 * Returns null when there is not enough history on the dataset.
 */
export function priorMetrics(
  all: Row[],
  f: Filters,
): { metrics: Metrics; nDays: number } | null {
  if (!all.length || !f.start || !f.end) return null
  const start = new Date(f.start + 'T00:00:00')
  const end = new Date(f.end + 'T00:00:00')
  const nDays = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1

  const priorEnd = new Date(start.getTime() - 86_400_000)
  const priorStart = new Date(priorEnd.getTime() - (nDays - 1) * 86_400_000)
  const dataMin = all.reduce((m, r) => (r.Date < m ? r.Date : m), all[0].Date)

  if (priorStart.toISOString().slice(0, 10) < dataMin) return null

  const iso = (d: Date) => d.toISOString().slice(0, 10)
  const prior = all.filter((r) => {
    if (r.Date < iso(priorStart) || r.Date > iso(priorEnd)) return false
    if (!f.locations.includes(r.Location)) return false
    if (!f.store_ids.includes(r.StoreID)) return false
    if (!f.products.includes(r.Product)) return false
    if (!f.payments.includes(r.PaymentType)) return false
    return true
  })
  return { metrics: computeMetrics(prior), nDays }
}
