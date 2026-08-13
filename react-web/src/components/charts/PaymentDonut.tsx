import { useMemo } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { Row } from '../../lib/data'
import { money } from '../../lib/format'
import { C, SERIES, TooltipShell } from './chartTheme'

const PAYMENT_ORDER = ['Debit Card', 'Credit Card', 'Online', 'Cash', 'Gift Card']

function byPayment(rows: Row[]) {
  const map = new Map<string, number>()
  for (const r of rows) map.set(r.PaymentType, (map.get(r.PaymentType) ?? 0) + r.TotalPrice)
  const order = new Map(PAYMENT_ORDER.map((p, i) => [p, i]))
  return [...map.entries()]
    .map(([name, revenue]) => ({ name, revenue }))
    .sort((a, b) => (order.get(a.name) ?? 99) - (order.get(b.name) ?? 99))
}

export function PaymentDonut({ rows }: { rows: Row[] }) {
  const data = useMemo(() => byPayment(rows), [rows])
  const total = data.reduce((s, d) => s + d.revenue, 0)

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:gap-5">
        <div className="relative mx-auto h-[190px] w-[190px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const d = payload[0].payload as { name: string; revenue: number }
                  const share = total ? (d.revenue / total) * 100 : 0
                  return (
                    <TooltipShell title={d.name}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                        <span style={{ color: C.inkSoft }}>Revenue</span>
                        <span style={{ fontWeight: 600 }}>{money(d.revenue)}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                        <span style={{ color: C.inkSoft }}>Share</span>
                        <span style={{ fontWeight: 600 }}>{share.toFixed(1)}%</span>
                      </div>
                    </TooltipShell>
                  )
                }}
              />
              <Pie
                data={data}
                dataKey="revenue"
                nameKey="name"
                innerRadius={62}
                outerRadius={90}
                paddingAngle={3}
                stroke={C.surface}
                strokeWidth={2}
                cornerRadius={4}
              >
                {data.map((d, i) => (
                  <Cell key={d.name} fill={SERIES[i % SERIES.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
            style={{ pointerEvents: 'none' }}
          >
            <span className="text-[20px] font-bold leading-none text-ink">
              {money(total, { compact: true })}
            </span>
            <span className="mt-1 text-[10.5px] font-medium uppercase tracking-wide text-ink-faint">
              Total
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-center gap-[7px]">
          {data.map((d, i) => {
            const share = total ? (d.revenue / total) * 100 : 0
            return (
              <div key={d.name} className="flex items-center gap-2.5 text-[12.5px]">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SERIES[i % SERIES.length] }} />
                <span className="flex-1 font-medium text-ink">{d.name}</span>
                <span className="font-medium text-ink-soft">{share.toFixed(1)}%</span>
                <span className="w-[70px] text-right font-semibold tabular-nums text-ink">
                  {money(d.revenue, { compact: true })}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
