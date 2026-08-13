import { useMemo } from 'react'
import type { Row } from '../../lib/data'
import { number } from '../../lib/format'
import { heatColor, heatRamp } from './chartTheme'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const HOURS = ['Morning', 'Afternoon', 'Evening']

/** Heatmap of transaction volume by time-of-day × weekday. */
export function VolumeHeatmap({ rows }: { rows: Row[] }) {
  const { grid, max } = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of rows) {
      const key = `${r.TimeOfDay}|${r.DayOfWeek}`
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    let max = 0
    for (const v of map.values()) max = Math.max(max, v)
    const grid = HOURS.map((hour) =>
      DAYS.map((day) => ({ hour, day, value: map.get(`${hour}|${day}`) ?? 0 })),
    )
    return { grid, max }
  }, [rows])

  const byDay = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of rows) map.set(r.DayOfWeek, (map.get(r.DayOfWeek) ?? 0) + 1)
    return map
  }, [rows])

  const byHour = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of rows) map.set(r.TimeOfDay, (map.get(r.TimeOfDay) ?? 0) + 1)
    return map
  }, [rows])

  return (
    <div>
      <p className="text-[12px] font-semibold text-ink">Transaction volume by time × day</p>
      <div className="mt-3 overflow-x-auto pb-1">
        <div className="inline-grid gap-[4px]" style={{ gridTemplateColumns: `92px repeat(${DAYS.length}, 1fr)` }}>
          <div />
          {DAYS.map((day) => (
            <div
              key={day}
              className="pb-1 text-center text-[11px] font-semibold text-ink-soft"
            >
              {day.slice(0, 3)}
              <span className="block text-[10px] font-medium text-ink-faint">
                {number(byDay.get(day) ?? 0)}
              </span>
            </div>
          ))}
          {grid.flatMap((row) => [
            <div
              key={`label-${row[0].hour}`}
              className="flex items-center pr-2 text-right text-[11px] font-semibold text-ink-soft"
            >
              <span className="flex-1">{row[0].hour}</span>
              <span className="text-[10px] font-medium text-ink-faint">
                {number(byHour.get(row[0].hour) ?? 0)}
              </span>
            </div>,
            ...row.map((cell) => (
              <div
                key={`${cell.hour}-${cell.day}`}
                title={`${cell.hour} · ${cell.day} — ${cell.value} transactions`}
                className="grid aspect-[7/5] place-items-center rounded-[7px] transition-transform hover:scale-[1.04]"
                style={{
                  background: heatColor(cell.value, max),
                  color: cell.value / Math.max(max, 1) > 0.5 ? '#FFFFFF' : '#0F172A',
                }}
              >
                <span className="text-[11.5px] font-semibold tabular-nums">{cell.value || '·'}</span>
              </div>
            )),
          ])}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2 text-[11px] font-medium text-ink-faint">
        <span>Low</span>
        {heatRamp.map((c) => (
          <span key={c} className="h-2.5 w-6 rounded-[4px]" style={{ background: c }} />
        ))}
        <span>High</span>
      </div>
    </div>
  )
}
