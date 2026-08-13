import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Row } from '../../lib/data'
import { money, number } from '../../lib/format'
import { C, axisProps, compactMoney, gridProps, TooltipShell } from './chartTheme'

export type StoreGroup = 'Location' | 'StoreID'

const GROUP_ORDER: Record<StoreGroup, string[]> = {
  Location: ['Store A', 'Store B', 'Store C', 'Store D'],
  StoreID: Array.from({ length: 10 }, (_, i) => `S${i + 1}`),
}

function byEntity(rows: Row[], groupBy: StoreGroup) {
  const map = new Map<string, { revenue: number; transactions: number; units: number }>()
  for (const r of rows) {
    const key = groupBy === 'Location' ? r.Location : r.StoreID
    const agg = map.get(key) ?? { revenue: 0, transactions: 0, units: 0 }
    agg.revenue += r.TotalPrice
    agg.transactions += 1
    agg.units += r.Quantity
    map.set(key, agg)
  }
  const order = new Map(GROUP_ORDER[groupBy].map((k, i) => [k, i]))
  return [...map.entries()]
    .map(([name, agg]) => ({ name, ...agg }))
    .sort((a, b) => (order.get(a.name) ?? 99) - (order.get(b.name) ?? 99))
}

export function StorePerformance({
  rows,
  groupBy,
  onGroupBy,
}: {
  rows: Row[]
  groupBy: StoreGroup
  onGroupBy: (g: StoreGroup) => void
}) {
  const data = useMemo(() => byEntity(rows, groupBy), [rows, groupBy])
  const max = data.length ? Math.max(...data.map((d) => d.revenue)) : 0

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] font-semibold text-ink">
          {groupBy === 'Location' ? 'Revenue by store' : 'Revenue by store ID'}
        </p>
        <div className="segment">
          {(['Location', 'StoreID'] as const).map((g) => (
            <button key={g} aria-pressed={g === groupBy} onClick={() => onGroupBy(g)}>
              {g === 'StoreID' ? 'Store ID' : g}
            </button>
          ))}
        </div>
      </div>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -6 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="name" {...axisProps} interval={0} />
            <YAxis tickFormatter={compactMoney} {...axisProps} width={56} domain={[0, 'auto']} />
            <Tooltip
              cursor={{ fill: C.primarySoft }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload as {
                  name: string
                  revenue: number
                  transactions: number
                  units: number
                }
                return (
                  <TooltipShell title={d.name}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                      <span style={{ color: C.inkSoft }}>Revenue</span>
                      <span style={{ fontWeight: 600 }}>{money(d.revenue)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                      <span style={{ color: C.inkSoft }}>Transactions</span>
                      <span style={{ fontWeight: 600 }}>{number(d.transactions)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                      <span style={{ color: C.inkSoft }}>Units</span>
                      <span style={{ fontWeight: 600 }}>{number(d.units)}</span>
                    </div>
                  </TooltipShell>
                )
              }}
            />
            <Bar dataKey="revenue" barSize={groupBy === 'Location' ? 34 : 18} radius={[6, 6, 0, 0]}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.revenue === max ? C.primary : '#A5B4FC'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
