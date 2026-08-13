import { useEffect, useMemo, useState } from 'react'
import {
  applyFilters,
  computeMetrics,
  priorMetrics,
  LOCATIONS,
  STORE_IDS,
  PRODUCTS,
  PAYMENTS,
  type Filters,
} from './lib/data'
import { useRetailData } from './hooks/useRetailData'
import { Sidebar } from './components/Sidebar'
import { Topbar } from './components/Topbar'
import { Section } from './components/Section'
import { KpiGrid } from './components/KpiGrid'
import { RevenueTrend, type TrendGroup } from './components/charts/RevenueTrend'
import { CategoryBar } from './components/charts/CategoryBar'
import { PaymentDonut } from './components/charts/PaymentDonut'
import { StorePerformance, type StoreGroup } from './components/charts/StorePerformance'
import { VolumeHeatmap } from './components/charts/VolumeHeatmap'
import { DataTable } from './components/DataTable'
import { dateLabel } from './lib/format'

const DEFAULT_FILTERS: Filters = {
  start: '',
  end: '',
  locations: [...LOCATIONS],
  store_ids: [...STORE_IDS],
  products: [...PRODUCTS],
  payments: [...PAYMENTS],
}

function Loading() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5" aria-busy="true" aria-label="Loading ledger">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="card animate-pulse p-5">
          <div className="h-3 w-24 rounded bg-surface-2" />
          <div className="mt-4 h-8 w-32 rounded bg-surface-2" />
          <div className="mt-4 h-3 w-20 rounded bg-surface-2" />
        </div>
      ))}
    </div>
  )
}

function App() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [intervalMs, setIntervalMs] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [trendGroup, setTrendGroup] = useState<TrendGroup>('Location')
  const [storeGroup, setStoreGroup] = useState<StoreGroup>('Location')

  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem('rl-theme')
    if (stored) return stored === 'dark'
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const [glass, setGlass] = useState(() => localStorage.getItem('rl-glass') === 'on')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('rl-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    document.documentElement.classList.toggle('glass', glass)
    localStorage.setItem('rl-glass', glass ? 'on' : 'off')
  }, [glass])

  const { rows, lastUpdated, loading, error, refresh } = useRetailData(intervalMs)

  const bounds = useMemo(() => {
    if (!rows.length) return { min: '', max: '' }
    const dates = rows.map((r) => r.Date)
    return { min: dates.reduce((a, b) => (a < b ? a : b)), max: dates.reduce((a, b) => (a > b ? a : b)) }
  }, [rows])

  const effectiveFilters = useMemo(() => {
    if (filters.start && filters.end) return filters
    if (!rows.length) return filters
    return { ...filters, start: bounds.min, end: bounds.max }
  }, [filters, rows, bounds])

  const filtered = useMemo(() => applyFilters(rows, effectiveFilters), [rows, effectiveFilters])
  const metrics = useMemo(() => computeMetrics(filtered), [filtered])
  const prior = useMemo(() => priorMetrics(rows, effectiveFilters), [rows, effectiveFilters])
  const nDays = prior?.nDays ?? 0

  const periodLabel = useMemo(() => {
    if (!rows.length) return '—'
    return `${dateLabel(effectiveFilters.start)} — ${dateLabel(effectiveFilters.end)}`
  }, [rows, effectiveFilters])

  const activeFilters = useMemo(() => {
    let n = 0
    if (filters.start && filters.end && bounds.min) {
      if (filters.start > bounds.min || filters.end < bounds.max) n += 1
    }
    if (effectiveFilters.locations.length < LOCATIONS.length) n += 1
    if (effectiveFilters.store_ids.length < STORE_IDS.length) n += 1
    if (effectiveFilters.products.length < PRODUCTS.length) n += 1
    if (effectiveFilters.payments.length < PAYMENTS.length) n += 1
    return n
  }, [filters, effectiveFilters, bounds])

  if (error && !rows.length) {
    return (
      <div className="flex min-h-screen items-center justify-center px-5">
        <div className="card max-w-md p-6 text-center">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-danger">Connection issue</p>
          <p className="mt-2 text-[13px] text-ink">{error}</p>
          <button type="button" onClick={() => void refresh()} className="btn btn-primary mt-4">
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar
        filters={effectiveFilters}
        onFilters={setFilters}
        bounds={bounds}
        intervalMs={intervalMs}
        lastUpdated={lastUpdated}
        loading={loading}
        onRefresh={() => void refresh()}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <main className="min-w-0 flex-1">
        <Topbar
          openSidebar={() => setSidebarOpen(true)}
          period={periodLabel}
          records={filtered.length}
          lastUpdated={lastUpdated}
          loading={loading}
          intervalMs={intervalMs}
          onInterval={setIntervalMs}
          onRefresh={() => void refresh()}
          activeFilters={activeFilters}
          dark={dark}
          onDark={setDark}
          glass={glass}
          onGlass={setGlass}
        />

        <div className="mx-auto max-w-[1400px] px-5 pb-16">
          {loading && !rows.length ? (
            <Loading />
          ) : (
            <>
              <Section id="overview" title="Performance" sub="Key metrics for the selected period">
                <KpiGrid metrics={metrics} prior={prior?.metrics ?? null} nDays={nDays} />
              </Section>

              <Section
                id="revenue"
                title="Revenue over time"
                sub={trendGroup === 'Location' ? 'Per location' : 'Per product line'}
              >
                <div className="card p-5">
                  <RevenueTrend rows={filtered} groupBy={trendGroup} onGroupBy={setTrendGroup} />
                </div>
              </Section>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <Section id="products" title="Share of revenue">
                  <div className="card p-5">
                    <CategoryBar rows={filtered} />
                  </div>
                </Section>
                <Section id="payments" title="How customers pay">
                  <div className="card p-5">
                    <PaymentDonut rows={filtered} />
                  </div>
                </Section>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <Section
                  id="stores"
                  title="Store performance"
                  sub={storeGroup === 'Location' ? 'By location' : 'By store ID'}
                >
                  <div className="card p-5">
                    <StorePerformance rows={filtered} groupBy={storeGroup} onGroupBy={setStoreGroup} />
                  </div>
                </Section>
                <Section id="traffic" title="Foot traffic patterns">
                  <div className="card p-5">
                    <VolumeHeatmap rows={filtered} />
                  </div>
                </Section>
              </div>

              <Section id="ledger" title="Transaction ledger" sub="Latest 100 matching transactions, searchable and sortable">
                <DataTable rows={filtered} />
              </Section>

              <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-4 text-[11px] text-ink-faint">
                <p>Retail Ledger · live from Google Sheets</p>
                <p>
                  {nDays > 0 ? `${nDays}-day window` : 'all-time'} · figures in USD
                </p>
              </footer>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
