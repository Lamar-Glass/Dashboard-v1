import { useMemo, useState } from 'react'
import type { Row } from '../lib/data'
import { money, number } from '../lib/format'

export function DataTable({ rows }: { rows: Row[] }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: keyof Row; dir: 1 | -1 }>({
    key: 'Date',
    dir: -1,
  })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = q
      ? rows.filter((r) =>
          [r.Date, r.Time, r.StoreID, r.Location, r.Product, r.PaymentType, r.TimeOfDay, r.DayOfWeek]
            .some((v) => v.toLowerCase().includes(q)),
        )
      : rows
    const sorted = [...base].sort((a, b) => {
      const av = a[sort.key]
      const bv = b[sort.key]
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv))
      return cmp * sort.dir
    })
    return sorted
  }, [rows, query, sort])

  const exportCsv = () => {
    const header = Object.keys(rows[0] ?? {}).join(',')
    const body = filtered.map((r) =>
      (Object.values(r) as (string | number)[]).map((v) => `"${String(v)}"`).join(','),
    )
    const blob = new Blob([[header, ...body].join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'retail-ledger.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const toggleSort = (key: keyof Row) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: -1 }))

  const header = (key: keyof Row, label: string) => (
    <button
      type="button"
      onClick={() => toggleSort(key)}
      className="flex items-center gap-1 text-[12px] font-semibold text-ink-soft transition-colors hover:text-ink"
    >
      {label}
      {sort.key === key && <span className="text-primary">{sort.dir === 1 ? '↑' : '↓'}</span>}
    </button>
  )

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search ledger…"
          className="input w-full sm:max-w-sm"
        />
        <div className="flex items-center gap-3">
          <span className="text-[12.5px] text-ink-soft">
            {number(filtered.length)} of {number(rows.length)} rows
          </span>
          <button
            type="button"
            onClick={exportCsv}
            className="btn btn-primary"
          >
            <svg
              width={14}
              height={14}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="M7 10l5 5 5-5" />
              <path d="M12 15V3" />
            </svg>
            Export CSV
          </button>
        </div>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="ledger-rows w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-rule bg-surface-2">
                <th className="px-4 py-2.5">{header('Date', 'Date')}</th>
                <th className="px-4 py-2.5">{header('Time', 'Time')}</th>
                <th className="px-4 py-2.5">{header('StoreID', 'Store')}</th>
                <th className="px-4 py-2.5">{header('Location', 'Location')}</th>
                <th className="px-4 py-2.5">{header('Product', 'Product')}</th>
                <th className="px-4 py-2.5 text-right">{header('Quantity', 'Qty')}</th>
                <th className="px-4 py-2.5 text-right">{header('UnitPrice', 'Unit')}</th>
                <th className="px-4 py-2.5 text-right">{header('TotalPrice', 'Total')}</th>
                <th className="px-4 py-2.5">{header('PaymentType', 'Payment')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 100).map((r) => (
                <tr key={r.TransactionID} className="border-b border-rule/60 transition-colors hover:bg-surface-2/60">
                  <td className="tabular whitespace-nowrap px-4 py-2">{r.Date}</td>
                  <td className="tabular whitespace-nowrap px-4 py-2 text-ink-soft">{r.Time}</td>
                  <td className="whitespace-nowrap px-4 py-2">{r.StoreID}</td>
                  <td className="whitespace-nowrap px-4 py-2">{r.Location}</td>
                  <td className="whitespace-nowrap px-4 py-2">{r.Product}</td>
                  <td className="tabular whitespace-nowrap px-4 py-2 text-right">{r.Quantity}</td>
                  <td className="tabular whitespace-nowrap px-4 py-2 text-right">{money(r.UnitPrice, { decimals: 2 })}</td>
                  <td className="tabular whitespace-nowrap px-4 py-2 text-right font-semibold text-ink">
                    {money(r.TotalPrice, { decimals: 2 })}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-ink-soft">{r.PaymentType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length > 100 && (
          <p className="border-t border-rule bg-surface-2/50 px-4 py-2 text-[12.5px] text-ink-soft">
            Showing first 100 of {number(filtered.length)} rows — refine the search to narrow.
          </p>
        )}
        {filtered.length === 0 && (
          <p className="px-4 py-8 text-center text-[13px] text-ink-soft">No rows match this filter.</p>
        )}
      </div>
    </div>
  )
}
