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
import { number } from '../../lib/format'
import { C, axisProps, compactMoney, gridProps, TooltipShell } from './chartTheme'

function byCategory(rows: Row[]) {
  const map = new Map<string, number>()
  for (const r of rows) map.set(r.Product, (map.get(r.Product) ?? 0) + r.TotalPrice)
  return [...map.entries()]
    .map(([product, revenue]) => ({ product, revenue }))
    .sort((a, b) => a.revenue - b.revenue)
}

export function CategoryBar({ rows }: { rows: Row[] }) {
  const data = useMemo(() => byCategory(rows), [rows])
  const total = data.reduce((s, d) => s + d.revenue, 0)
  const top = data.length ? data[data.length - 1] : null

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[12px] font-semibold text-ink">Revenue by product</p>
        {top && (
          <p className="text-[12px] font-medium text-ink-soft">
            Top: <span className="font-semibold text-primary">{top.product}</span>
          </p>
        )}
      </div>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 10, bottom: 0, left: 0 }}>
            <CartesianGrid {...gridProps} horizontal={false} />
            <XAxis type="number" tickFormatter={compactMoney} {...axisProps} />
            <YAxis type="category" dataKey="product" width={62} {...axisProps} />
            <Tooltip
              cursor={{ fill: C.primarySoft }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload as { product: string; revenue: number }
                const share = total ? (d.revenue / total) * 100 : 0
                return (
                  <TooltipShell title={d.product}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                      <span style={{ color: C.inkSoft }}>Revenue</span>
                      <span style={{ fontWeight: 600 }}>${d.revenue.toLocaleString('en-US')}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                      <span style={{ color: C.inkSoft }}>Share</span>
                      <span style={{ fontWeight: 600 }}>{share.toFixed(1)}%</span>
                    </div>
                  </TooltipShell>
                )
              }}
            />
            <Bar dataKey="revenue" barSize={14} radius={[0, 6, 6, 0]}>
              {data.map((d, i) => (
                <Cell key={d.product} fill={i === data.length - 1 ? C.warning : C.primary} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-right text-[11.5px] text-ink-faint">{number(data.length)} products tracked</p>
    </div>
  )
}
