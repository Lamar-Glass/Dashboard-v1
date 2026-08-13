import type { ReactNode } from 'react'
import type { Metrics } from '../lib/data'
import { useCountUp } from '../hooks/useCountUp'

type KpiSpec = {
  key: keyof Metrics
  label: string
  prefix: string
  decimals: number
  chipVar: string
  icon: ReactNode
}

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  width: 19,
  height: 19,
}

const SPECS: KpiSpec[] = [
  {
    key: 'revenue',
    label: 'Total Revenue',
    prefix: '$',
    decimals: 0,
    chipVar: '--chip-revenue',
    icon: (
      <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
  {
    key: 'transactions',
    label: 'Transactions',
    prefix: '',
    decimals: 0,
    chipVar: '--chip-transactions',
    icon: (
      <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18M16 10a4 4 0 0 1-8 0" />
      </svg>
    ),
  },
  {
    key: 'units',
    label: 'Units Sold',
    prefix: '',
    decimals: 0,
    chipVar: '--chip-units',
    icon: (
      <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
      </svg>
    ),
  },
  {
    key: 'avg_transaction',
    label: 'Avg Transaction',
    prefix: '$',
    decimals: 2,
    chipVar: '--chip-avg',
    icon: (
      <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
      </svg>
    ),
  },
  {
    key: 'avg_basket',
    label: 'Avg Basket Size',
    prefix: '',
    decimals: 2,
    chipVar: '--chip-basket',
    icon: (
      <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18M16 10a4 4 0 0 1-8 0" />
      </svg>
    ),
  },
]

function Delta({ current, prior }: { current: number; prior: number }) {
  if (!Number.isFinite(prior) || prior === 0)
    return <span className="trend-badge flat">—</span>
  const change = ((current - prior) / Math.abs(prior)) * 100
  const up = change >= 0
  return (
    <span className={`trend-badge ${up ? 'up' : 'down'}`}>
      {up ? '▲' : '▼'} {Math.abs(change).toFixed(1)}%
    </span>
  )
}

function KpiStub({
  spec,
  value,
  prior,
  nDays,
  index,
}: {
  spec: KpiSpec
  value: number
  prior: Metrics | null
  nDays: number
  index: number
}) {
  const count = useCountUp(value, 900, spec.decimals)
  const prev = prior ? (prior[spec.key] as number) : null
  return (
    <div className="card reveal p-[18px]" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="flex items-start justify-between">
        <span
          className="icon-chip"
          style={{
            background: `color-mix(in srgb, var(${spec.chipVar}) 16%, transparent)`,
            color: `var(${spec.chipVar})`,
          }}
        >
          {spec.icon}
        </span>
        {prev != null ? (
          <Delta current={value} prior={prev} />
        ) : (
          <span className="trend-badge flat">—</span>
        )}
      </div>
      <p className="mt-4 text-[13px] font-medium text-ink-soft">{spec.label}</p>
      <p className="tabular mt-1 text-[26px] font-bold leading-none tracking-tight text-ink">
        {spec.prefix}
        {count}
      </p>
      <p className="mt-2 text-[11.5px] text-ink-faint">
        {nDays > 0 ? `vs prior ${nDays}-day window` : 'All-time window'}
      </p>
    </div>
  )
}

export function KpiGrid({
  metrics,
  prior,
  nDays,
}: {
  metrics: Metrics
  prior: Metrics | null
  nDays: number
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {SPECS.map((spec, i) => (
        <KpiStub
          key={spec.key}
          spec={spec}
          value={metrics[spec.key] as number}
          prior={prior}
          nDays={nDays}
          index={i}
        />
      ))}
    </div>
  )
}
