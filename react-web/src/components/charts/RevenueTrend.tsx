import { useMemo } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Row } from '../../lib/data'
import { monthLabel } from '../../lib/format'
import { C, SERIES, axisProps, compactMoney, gridProps, LegendChip, TooltipShell } from './chartTheme'

export type TrendGroup = 'Location' | 'Product'

const GROUP_ORDER: Record<TrendGroup, string[]> = {
  Location: ['Store A', 'Store B', 'Store C', 'Store D'],
  Product: ['Monitor', 'Phone', 'Printer', 'Chair', 'Tablet', 'Desk', 'Laptop'],
}

function groupRevenue(rows: Row[], groupBy: TrendGroup) {
  const map = new Map<string, Map<string, number>>()
  for (const r of rows) {
    const key = groupBy === 'Location' ? r.Location : r.Product
    let bucket = map.get(r.YearMonth)
    if (!bucket) {
      bucket = new Map()
      map.set(r.YearMonth, bucket)
    }
    bucket.set(key, (bucket.get(key) ?? 0) + r.TotalPrice)
  }
  const months = [...map.keys()].sort()
  return months.map((ym) => {
    const bucket = map.get(ym)!
    const point: Record<string, number | string> = { ym }
    for (const key of GROUP_ORDER[groupBy]) point[key] = bucket.get(key) ?? 0
    return point
  })
}

export function RevenueTrend({
  rows,
  groupBy,
  onGroupBy,
}: {
  rows: Row[]
  groupBy: TrendGroup
  onGroupBy: (g: TrendGroup) => void
}) {
  const data = useMemo(() => groupRevenue(rows, groupBy), [rows, groupBy])
  const keys = GROUP_ORDER[groupBy]

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {keys.map((key, i) => (
            <LegendChip key={key} color={SERIES[i % SERIES.length]} label={key} />
          ))}
        </div>
        <div className="segment">
          {(['Location', 'Product'] as const).map((g) => (
            <button key={g} aria-pressed={g === groupBy} onClick={() => onGroupBy(g)}>
              {g}
            </button>
          ))}
        </div>
      </div>
      <div className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 18, right: 8, bottom: 0, left: -6 }}>
            <CartesianGrid {...gridProps} />
            <XAxis
              dataKey="ym"
              tickFormatter={monthLabel}
              {...axisProps}
              interval="preserveStartEnd"
              minTickGap={32}
            />
            <YAxis tickFormatter={compactMoney} {...axisProps} width={56} domain={[0, 'auto']} />
            <Tooltip
              cursor={{ stroke: C.inkFaint, strokeDasharray: '4 4' }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null
                return (
                  <TooltipShell title={monthLabel(String(label))}>
                    {payload.map((p) => (
                      <div key={String(p.dataKey)} style={{ display: 'flex', gap: 10 }}>
                        <span style={{ color: p.color }}>●</span>
                        <span style={{ flex: 1, color: C.inkSoft }}>{String(p.dataKey)}</span>
                        <span style={{ fontWeight: 600 }}>${Number(p.value).toLocaleString('en-US')}</span>
                      </div>
                    ))}
                  </TooltipShell>
                )
              }}
            />
            {keys.map((key, i) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                stroke={SERIES[i % SERIES.length]}
                strokeWidth={2.25}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
