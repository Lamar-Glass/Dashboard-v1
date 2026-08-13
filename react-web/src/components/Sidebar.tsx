import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { type Filters } from '../lib/data'
import { timeLabel } from '../lib/format'

export const REFRESH_OPTIONS = [
  { label: 'Off', ms: 0 },
  { label: '1m', ms: 60_000 },
  { label: '5m', ms: 300_000 },
  { label: '15m', ms: 900_000 },
  { label: '30m', ms: 1_800_000 },
  { label: '1h', ms: 3_600_000 },
]

const NAV = [
  { label: 'Overview', id: 'overview' },
  { label: 'Revenue', id: 'revenue' },
  { label: 'Products', id: 'products' },
  { label: 'Payments', id: 'payments' },
  { label: 'Stores', id: 'stores' },
  { label: 'Traffic', id: 'traffic' },
  { label: 'Ledger', id: 'ledger' },
]

interface SidebarProps {
  filters: Filters
  onFilters: (f: Filters) => void
  bounds: { min: string; max: string }
  intervalMs: number
  lastUpdated: Date | null
  loading: boolean
  onRefresh: () => void
  open: boolean
  onClose: () => void
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className="chip">
      {children}
    </button>
  )
}

function ChipGroup({
  label,
  values,
  selected,
  onToggle,
}: {
  label: string
  values: readonly string[]
  selected: string[]
  onToggle: (v: string) => void
}) {
  const allSelected = values.length > 0 && values.every((v) => selected.includes(v))
  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{label}</p>
        <button
          type="button"
          onClick={() => {
            if (allSelected) {
              for (const v of values) if (selected.includes(v)) onToggle(v)
            } else {
              for (const v of values) if (!selected.includes(v)) onToggle(v)
            }
          }}
          className="text-[11.5px] font-semibold text-primary hover:text-primary-strong"
        >
          {allSelected ? 'clear' : 'all'}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {values.map((v) => (
          <Chip key={v} active={selected.includes(v)} onClick={() => onToggle(v)}>
            {v}
          </Chip>
        ))}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{label}</p>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}

export function Sidebar(props: SidebarProps) {
  const {
    filters,
    onFilters,
    bounds,
    intervalMs,
    lastUpdated,
    loading,
    onRefresh,
    open,
    onClose,
  } = props

  const [draft, setDraft] = useState(filters)
  const [activeNav, setActiveNav] = useState('overview')

  useEffect(() => setDraft(filters), [filters])

  const dirty = useMemo(
    () =>
      draft.start !== filters.start ||
      draft.end !== filters.end ||
      draft.locations.length !== filters.locations.length ||
      draft.store_ids.length !== filters.store_ids.length ||
      draft.products.length !== filters.products.length ||
      draft.payments.length !== filters.payments.length,
    [draft, filters],
  )

  const goTo = (id: string) => {
    setActiveNav(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <aside
      className={`sidebar fixed inset-y-0 left-0 z-40 flex w-[280px] -translate-x-full flex-col overflow-y-auto lg:static lg:z-auto lg:translate-x-0 lg:transition-none ${
        open ? 'translate-x-0' : ''
      }`}
    >
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-rule px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[13px] font-extrabold text-white"
            style={{ background: 'linear-gradient(135deg, #4F46E5, #8B5CF6)' }}
          >
            RL
          </div>
          <div>
            <p className="text-[15px] font-bold leading-tight tracking-tight text-ink">Retail Ledger</p>
            <p className="text-[11px] text-ink-faint">Executive dashboard</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="btn btn-ghost px-2 py-1 text-[12px] lg:hidden"
          aria-label="Close filters"
        >
          ✕
        </button>
      </div>

      {/* Navigation */}
      <nav className="space-y-0.5 border-b border-rule px-3 py-4" aria-label="Sections">
        {NAV.map((item) => (
          <button key={item.id} className="nav-item" aria-current={activeNav === item.id} onClick={() => goTo(item.id)}>
            {item.label}
          </button>
        ))}
      </nav>

      {/* Source status */}
      <div className="border-b border-rule px-5 py-4">
        <div className="flex items-center gap-2">
          <span className={`live-dot ${intervalMs === 0 ? 'off' : ''}`} />
          <p className="text-[12.5px] font-semibold text-ink">
            {intervalMs === 0 ? 'Manual refresh' : `Auto-refresh · ${(intervalMs / 60000).toFixed(0)}m`}
          </p>
        </div>
        <div className="mt-2.5 space-y-1.5 text-[12px]">
          <div className="flex items-center justify-between">
            <span className="text-ink-soft">Source</span>
            <span className="font-semibold text-ink">Google Sheets</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-soft">Last sync</span>
            <span className="tabular-nums font-semibold text-ink">{lastUpdated ? timeLabel(lastUpdated) : '…'}</span>
          </div>
        </div>
        <button onClick={onRefresh} disabled={loading} className="btn btn-primary mt-3 w-full">
          {loading ? 'Syncing…' : 'Sync now'}
        </button>
      </div>

      {/* Filters */}
      <div className="flex-1 space-y-5 px-5 py-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink">Filters</p>
          <div className="mt-3 space-y-4">
            <Field label="From">
              <input
                type="date"
                value={draft.start}
                min={bounds.min}
                max={bounds.max}
                onChange={(e) => setDraft((d) => ({ ...d, start: e.target.value }))}
                className="input"
              />
            </Field>
            <Field label="To">
              <input
                type="date"
                value={draft.end}
                min={bounds.min}
                max={bounds.max}
                onChange={(e) => setDraft((d) => ({ ...d, end: e.target.value }))}
                className="input"
              />
            </Field>
          </div>
        </div>

        <ChipGroup
          label="Location"
          values={['Store A', 'Store B', 'Store C', 'Store D']}
          selected={draft.locations}
          onToggle={(v) => setDraft((d) => ({ ...d, locations: d.locations.includes(v) ? d.locations.filter((x) => x !== v) : [...d.locations, v] }))}
        />
        <ChipGroup
          label="Store ID"
          values={Array.from({ length: 10 }, (_, i) => `S${i + 1}`)}
          selected={draft.store_ids}
          onToggle={(v) => setDraft((d) => ({ ...d, store_ids: d.store_ids.includes(v) ? d.store_ids.filter((x) => x !== v) : [...d.store_ids, v] }))}
        />
        <ChipGroup
          label="Product"
          values={['Monitor', 'Phone', 'Printer', 'Chair', 'Tablet', 'Desk', 'Laptop']}
          selected={draft.products}
          onToggle={(v) => setDraft((d) => ({ ...d, products: d.products.includes(v) ? d.products.filter((x) => x !== v) : [...d.products, v] }))}
        />
        <ChipGroup
          label="Payment"
          values={['Debit Card', 'Credit Card', 'Online', 'Cash', 'Gift Card']}
          selected={draft.payments}
          onToggle={(v) => setDraft((d) => ({ ...d, payments: d.payments.includes(v) ? d.payments.filter((x) => x !== v) : [...d.payments, v] }))}
        />

        <div className="flex gap-2 pt-1">
          <button type="button" onClick={() => onFilters(draft)} disabled={!dirty} className="btn btn-primary flex-1">
            Apply
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft(filters)
              onFilters(filters)
            }}
            className="btn btn-ghost flex-1"
          >
            Revert
          </button>
        </div>
      </div>
    </aside>
  )
}
