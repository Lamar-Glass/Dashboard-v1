import { type ReactNode } from 'react'

// Shared palette for every chart. Colors reference the design tokens so
// charts re-theme automatically in dark mode.
export const C = {
  ink: 'var(--color-ink)',
  inkSoft: 'var(--color-ink-soft)',
  inkFaint: 'var(--color-ink-faint)',
  rule: 'var(--color-rule)',
  surface: 'var(--color-surface)',
  surface2: 'var(--color-surface-2)',
  primary: 'var(--color-primary)',
  primaryStrong: 'var(--color-primary-strong)',
  primarySoft: 'var(--color-primary-soft)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  danger: 'var(--color-danger)',
}

export const SERIES = [
  '#4F46E5', // indigo
  '#7C3AED', // violet
  '#0EA5E9', // sky
  '#10B981', // emerald
  '#F59E0B', // amber
  '#EF4444', // red
  '#8B5CF6', // violet light
  '#06B6D4', // cyan
  '#EC4899', // pink
  '#84CC16', // lime
]

export const heatRamp = ['#EEF2FF', '#C7D2FE', '#A5B4FC', '#818CF8', '#6366F1', '#4F46E5']

/** Linear interpolation between two hex colours (t in 0..1). */
export function lerp(hexA: string, hexB: string, t: number): string {
  const pa = parseInt(hexA.slice(1), 16)
  const pb = parseInt(hexB.slice(1), 16)
  const ar = pa >> 16,
    ag = (pa >> 8) & 255,
    ab = pa & 255
  const br = pb >> 16,
    bg = (pb >> 8) & 255,
    bb = pb & 255
  const r = Math.round(ar + (br - ar) * t)
  const g = Math.round(ag + (bg - ag) * t)
  const blue = Math.round(ab + (bb - ab) * t)
  return `#${((r << 16) | (g << 8) | blue).toString(16).padStart(6, '0')}`
}

export function heatColor(value: number, max: number): string {
  if (max <= 0) return heatRamp[0]
  const t = Math.min(value / max, 1)
  const idx = t * (heatRamp.length - 1)
  const lo = Math.floor(idx)
  const hi = Math.min(lo + 1, heatRamp.length - 1)
  return lerp(heatRamp[lo], heatRamp[hi], idx - lo)
}

export const compactMoney = (v: number) =>
  `$${v >= 1_000_000 ? (v / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M' : v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(v)}`

// Shared tick / axis props for Recharts.
export const tickStyle = {
  fontFamily: "'Inter', sans-serif",
  fontSize: 11,
  fill: C.inkFaint,
  fontWeight: 500,
}

export const axisProps = {
  tick: tickStyle,
  tickLine: false as const,
  axisLine: { stroke: C.rule },
}

export const gridProps = {
  vertical: false as const,
  stroke: C.rule,
}

/** Light admin-style tooltip shell shared by every chart. */
export function TooltipShell({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="tip pointer-events-none">
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: C.inkSoft,
          marginBottom: 6,
        }}
      >
        {title}
      </div>
      <div style={{ fontSize: 12.5, lineHeight: 1.8, color: C.ink }}>{children}</div>
    </div>
  )
}

/** Small coloured legend chip used above charts. */
export function LegendChip({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-sans text-[12px] font-medium text-ink-soft">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}
